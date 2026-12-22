// first visit, empty cache, throttled (KBPS, RTT): when the loading screen is done (js/bload.js __bloadReady / __bloadDone), bytes fetched
// before it, and when the 皇帝 model is fetched (must start after __bloadDone) and ready. URL, Q, KBPS, RTT, AFTER (ms to keep watching)
const { chromium } = require("/tmp/pw/node_modules/playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 1000, height: 640 } }), p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/open-meteo|Failed to fetch/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  const cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable"); await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (process.env.KBPS) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: +(process.env.RTT || 100), downloadThroughput: +process.env.KBPS * 1024 / 8, uploadThroughput: 1024 * 1024 / 8 });
  await p.goto((process.env.URL || "http://localhost:8794/index.html") + (process.env.Q || ""), { waitUntil: "commit", timeout: 100000 });
  await p.waitForFunction(() => window.__bloadDone, null, { timeout: 300000, polling: 200 });
  await p.waitForTimeout(+(process.env.AFTER || 20000));
  const r = await p.evaluate(() => {
    const res = performance.getEntriesByType("resource"), T = window.__bloadDone * 1000, kb = (a) => Math.round(a.reduce((s, e) => s + (e.encodedBodySize || e.transferSize || 0), 0) / 1024);
    const g = res.find((e) => /emperor_web\.glb/.test(e.name)), N = window.__npc && window.__npc.GLB;
    return { bloadReady: window.__bloadReady, bloadDone: window.__bloadDone, kbBeforeDone: kb(res.filter((e) => e.responseEnd <= T + 1)), nBeforeDone: res.filter((e) => e.responseEnd <= T + 1).length,
      glb: g ? { start: +(g.startTime / 1000).toFixed(2), end: +(g.responseEnd / 1000).toFixed(2), kb: Math.round((g.encodedBodySize || g.transferSize) / 1024) } : null, state: N ? N.state : "n/a", ms: N ? N.ms : null, err: N ? N.err : null,
      withModel: window.__npc && window.__npc.actors ? window.__npc.actors.filter((a) => a.gfig).map((a) => a.name) : [] };
  });
  console.log(JSON.stringify({ url: process.env.URL, q: process.env.Q || "", kbps: process.env.KBPS || "local", ...r, errs }));
  await b.close();
})().catch((e) => { console.log("ERR", e.message.slice(0, 400)); process.exit(1); });
