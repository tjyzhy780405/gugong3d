// NPC 二期 lab: load the game headless, stop drawing, freeze streaming, force-load the areas a job needs, run a job file in the page.
// env: JOB=file.js (body of an async function (L) returning JSON), AREAS=all|id,id  PORT=8765
const { chromium } = require("/tmp/pw/node_modules/playwright");
const fs = require("fs");
(async () => {
  const t0 = Date.now();
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  const errs = []; p.on("pageerror", (e) => errs.push("PAGEERR " + e.message)); p.on("console", (m) => { if (m.type() === "error" && !/open-meteo|Failed to fetch|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); if (/^LAB/.test(m.text())) console.log(m.text()); });
  await p.goto(`http://localhost:${process.env.PORT || 8765}/index.html?q=low${process.env.URLQ || ""}`, { waitUntil: "load" });
  await p.waitForFunction(() => window.__dbg && window.__dbg.streamer, null, { timeout: 90000 });
  const t1 = Date.now();
  await p.evaluate(async (want) => {
    const d = window.__dbg, S = d.streamer;
    d.renderer.render = () => {}; S.update = function () {};   // lab: no drawing, no streaming
    S.allowed = null; S.forceZone = null;
    const proto = Object.getPrototypeOf(S);
    const ids = want === "all" ? S.areas.map((a) => a.id) : want.split(",");
    const jobs = []; for (const a of S.areas) if (ids.includes(a.id) && a.state === "off") jobs.push(proto.ensureArea.call(S, a));
    await Promise.all(jobs);
  }, process.env.AREAS || "all");
  const t2 = Date.now();
  const job = fs.readFileSync(process.env.JOB, "utf8");
  const helpers = fs.readFileSync(__dirname + "/labhelp.js", "utf8");
  const r = await p.evaluate(`(async () => { ${helpers}\n const L = labHelpers(); ${job} })()`);
  const outf = process.env.OUTJ; const s = JSON.stringify(r);
  if (outf) fs.writeFileSync(outf, s); else console.log(s.slice(0, 6000));
  console.log("TIMING load", t1 - t0, "areas", t2 - t1, "job", Date.now() - t2, "ERRS", JSON.stringify(errs.slice(0, 8)));
  await b.close();
})().catch((e) => { console.log("ERR", e.message.slice(0, 1500)); process.exit(1); });
