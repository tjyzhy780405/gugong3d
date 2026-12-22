// 天气接口停用: load the game, log every request, open the 环境 panel, screenshot it; count open-meteo requests (must be 0). env PORT, SHOTS, VW, VH, WAIT (ms)
const { chromium } = require("/tmp/pw/node_modules/playwright"); const fs = require("fs");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: +(process.env.VW || 1000), height: +(process.env.VH || 700) } });
  const reqs = [], errs = [];
  p.on("request", (r) => reqs.push(r.url())); p.on("pageerror", (e) => errs.push("PAGEERR " + e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push("console.error " + m.text().slice(0, 200)); });
  await p.goto(`http://localhost:${process.env.PORT}/index.html?q=low`, { waitUntil: "load" });
  await p.waitForFunction(() => window.__dbg && window.__frames > 2, null, { timeout: 120000 });
  await p.waitForFunction(() => window.__bloadDone, null, { timeout: 300000 }); await p.waitForTimeout(+(process.env.WAIT || 20000));
  const st = await p.evaluate(() => { const e = window.__dbg.env; return { noLive: e.noLive, weather: e.weather, liveState: e.live && e.live.state, wx: e.info && e.info.wx }; });
  await p.evaluate(() => document.getElementById("btnEnv").click()); await p.waitForTimeout(800);
  fs.mkdirSync(process.env.SHOTS, { recursive: true }); await p.screenshot({ path: process.env.SHOTS + "/env_panel.jpg", type: "jpeg", quality: 88, timeout: 240000 });
  const vis = await p.evaluate(() => ({ liveBtnHidden: document.querySelector('[data-weather="live"]').hidden, envLiveHidden: document.getElementById("envLive").hidden, on: [...document.querySelectorAll("[data-weather].on")].map((x) => x.dataset.weather) }));
  const om = reqs.filter((u) => /open-meteo/i.test(u));
  const out = { requests: reqs.length, openMeteo: om.length, om, st, vis, errs };
  console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.log("ERR", e.message); process.exit(1); });
