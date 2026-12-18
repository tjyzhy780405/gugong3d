// first visit, empty cache: in-page timings (performance.now from navigation start).
//  tHidden = main.js hides #load (start areas built); imgsDone = last image response end; enter = max of both (first textured view)
const { chromium } = require("/tmp/pw/node_modules/playwright");
const URL = process.env.URL || "http://localhost:8766/";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 1000, height: 640 } });
  await ctx.addInitScript(() => { const iv = setInterval(() => { const l = document.getElementById("load"); if (l && l.hidden) { window.__tHidden = performance.now(); clearInterval(iv); } }, 20); });
  const p = await ctx.newPage();
  if (process.env.KBPS) { const cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable"); await cdp.send("Network.setCacheDisabled", { cacheDisabled: true }); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: +(process.env.RTT || 100), downloadThroughput: +process.env.KBPS * 1024 / 8, uploadThroughput: 1024 * 1024 / 8 }); }
  await p.goto(URL + (process.env.Q || ""), { waitUntil: "commit", timeout: 100000 });
  if (process.env.SHOT) { await p.waitForTimeout(+(process.env.SHOTMS || 2500)); await p.screenshot({ path: process.env.SHOT }); }
  await p.waitForFunction(() => window.__tHidden && performance.getEntriesByType("resource").filter((e) => /\.(jpg|webp)$/.test(e.name.split("?")[0])).length >= 34, null, { timeout: 170000, polling: 200 });
  await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const res = performance.getEntriesByType("resource"), img = res.filter((e) => /\.(jpg|webp|png)$/.test(e.name.split("?")[0])), js = res.filter((e) => /\.js$/.test(e.name.split("?")[0]));
    const kb = (a) => Math.round(a.reduce((s, e) => s + (e.encodedBodySize || e.transferSize || 0), 0) / 1024);
    const imgsDone = Math.max(...img.map((e) => e.responseEnd)), jsDone = Math.max(...js.map((e) => e.responseEnd));
    return { tHidden: +(window.__tHidden / 1000).toFixed(2), imgsDone: +(imgsDone / 1000).toFixed(2), jsDone: +(jsDone / 1000).toFixed(2), enter: +(Math.max(window.__tHidden, imgsDone) / 1000).toFixed(2),
      bloadDone: window.__bloadTex || null, nImg: img.length, imgKB: kb(img), nJs: js.length, jsKB: kb(js), webp: window.__bload ? window.__bload.webp : false };
  });
  console.log(JSON.stringify({ q: process.env.Q || "new", kbps: process.env.KBPS || "local", rtt: process.env.RTT || 0, ...r }));
  await b.close();
})();
