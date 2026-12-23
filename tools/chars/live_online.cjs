// live.cjs for the online site: env BASE (e.g. https://…github.io/gugong3d), PROXY (http://user:pass@host:port)
// NPC 二期 live tests: load the game, run JOB (async fn body, receives nothing, uses window.__dbg / __npc), print JSON. env: URLQ, JOB, VW, VH, OUTJ, SHOTS(dir)
const { chromium } = require("/tmp/pw/node_modules/playwright");
const fs = require("fs");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.PROXY ? { proxy: (() => { const u = new URL(process.env.PROXY); return { server: u.protocol + "//" + u.host, username: decodeURIComponent(u.username), password: decodeURIComponent(u.password) }; })() } : {}) });
  const p = await b.newPage({ viewport: { width: +(process.env.VW || 320), height: +(process.env.VH || 200) } });
  const errs = []; p.on("pageerror", (e) => errs.push("PAGEERR " + e.message)); p.on("console", (m) => { if ((m.type() === "error" || /^npc/.test(m.text())) && !/open-meteo|Failed to fetch|Failed to load resource/.test(m.text())) errs.push(m.type() + ": " + m.text().slice(0, 200)); });
  { const h = +(process.env.BJ_HOUR || 10.5), now = Date.now(), bj = new Date(now + 8 * 3600000), tgt = Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate()) - 8 * 3600000 + h * 3600000;
    await p.addInitScript((off) => { const D = Date; class FD extends D { constructor(...a) { if (a.length === 0) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } } window.Date = FD; }, tgt - now); }
  if (process.env.SHOTS) await p.exposeFunction("__pshot", async (name) => { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await p.screenshot({ path: `${process.env.SHOTS}/${name}.jpg`, type: "jpeg", quality: 86, timeout: 240000 }); return true; });   // whole page (canvas + caption bar / panel)
  await p.goto(`${process.env.BASE || "http://localhost:" + (process.env.PORT || 8765)}/index.html?q=${process.env.Q || "low"}${process.env.URLQ || ""}`, { waitUntil: "load", timeout: 240000 });
  await p.waitForFunction(() => window.__dbg && (window.__npc || /nonpc/.test(location.search)) && window.__frames > 2, null, { timeout: 90000 });
  const job = fs.readFileSync(process.env.JOB, "utf8");
  const r = await p.evaluate(`(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const frames = (n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }); ${job} })()`);
  if (r && r.shots && process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); for (const [n, u] of Object.entries(r.shots)) fs.writeFileSync(`${process.env.SHOTS}/${n}.jpg`, Buffer.from(u.split(",")[1], "base64")); r.shots = Object.keys(r.shots); }
  if (r && r.pshot && process.env.SHOTS) { await p.screenshot({ path: `${process.env.SHOTS}/${r.pshot}.jpg`, type: "jpeg", quality: 88 }); }
  if (process.env.OUTJ) fs.writeFileSync(process.env.OUTJ, JSON.stringify(r, null, 1));
  console.log(JSON.stringify(r).slice(0, 5000));
  console.log("ERRS", JSON.stringify(errs.filter((e) => !/toNonIndexed/.test(e)).slice(0, 10)));
  await b.close();
})().catch((e) => { console.log("ERR", e.message.slice(0, 800)); process.exit(1); });
