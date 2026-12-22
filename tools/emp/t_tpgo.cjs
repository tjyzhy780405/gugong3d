// 快速定位 选项卡: a real click on a spot in a chosen tab (desktop) still teleports (old tpGo): wait up to 5 min for the zone load. env PORT, SHOTS, TAB
const { chromium } = require("/tmp/pw/node_modules/playwright"); const fs = require("fs");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errs = [];
  p.on("pageerror", (e) => errs.push("PAGEERR " + e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push("console.error " + m.text().slice(0, 200)); });
  await p.goto(`http://localhost:${process.env.PORT}/index.html?q=low`, { waitUntil: "load" });
  await p.waitForFunction(() => window.__dbg && window.__frames > 2 && window.__dbg.tpTabs, null, { timeout: 180000 }); await p.waitForFunction(() => window.__bloadDone, null, { timeout: 300000 });
  await p.click("#btnTp"); await p.waitForTimeout(700); const tab = process.env.TAB || "西六宫";
  await p.click(`#tp .tpTabs button[data-g="${tab}"]`); await p.waitForTimeout(500);
  const before = await p.evaluate(() => window.__dbg.player.pos.toArray()); const name = await p.evaluate(() => document.querySelector("#tp .tpPane button").firstChild.textContent);
  const t0 = Date.now(); await p.click("#tp .tpPane button");
  await p.waitForFunction((b0) => { const q = window.__dbg.player.pos; return Math.hypot(q.x - b0[0], q.z - b0[2]) > 1; }, before, { timeout: 300000, polling: 500 }).catch(() => {});
  await p.waitForTimeout(3000);
  const r = await p.evaluate((b0) => { const q = window.__dbg.player.pos; return { moved: Math.hypot(q.x - b0[0], q.z - b0[2]) > 1, panelClosed: document.getElementById("tp").hidden, pos: q.toArray().map((v) => +v.toFixed(2)) }; }, before);
  r.ms = Date.now() - t0; r.spot = name; r.tab = tab; fs.mkdirSync(process.env.SHOTS, { recursive: true }); await p.screenshot({ path: `${process.env.SHOTS}/tpgo_${tab}.jpg`, type: "jpeg", quality: 86, timeout: 240000 });
  r.errs = errs; console.log(JSON.stringify(r)); await b.close();
})().catch((e) => { console.log("ERR", e.message); process.exit(1); });
