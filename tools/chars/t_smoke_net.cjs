// 冒烟 + 网络: load the game (?q=low), log every request and every console error / page error (nothing filtered), wait for the loading screen
// and the 皇帝 model, then use 人物定位 (goPerson) to go to 甄嬛 / 华妃 / 苏培盛 / 皇后: their model must load on demand and show (皇后: none yet).
// Reports open-meteo requests (must be 0), model requests (start relative to the loading screen), errors. env PORT, SHOTS, VW, VH, URLQ, BJ_HOUR
const { chromium } = require("/tmp/pw/node_modules/playwright"); const fs = require("fs");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.PROXY ? { proxy: (() => { const u = new URL(process.env.PROXY); return { server: u.protocol + "//" + u.host, username: decodeURIComponent(u.username), password: decodeURIComponent(u.password) }; })() } : {}) });
  const p = await b.newPage({ viewport: { width: +(process.env.VW || 1000), height: +(process.env.VH || 640) } });
  { const h = +(process.env.BJ_HOUR || 10.5), now = Date.now(), bj = new Date(now + 8 * 3600000), tgt = Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate()) - 8 * 3600000 + h * 3600000;
    await p.addInitScript((off) => { const D = Date; class FD extends D { constructor(...a) { if (a.length === 0) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } } window.Date = FD; }, tgt - now); }
  if (process.env.KBPS) { const c = await p.context().newCDPSession(p); await c.send("Network.enable"); await c.send("Network.setCacheDisabled", { cacheDisabled: true });
    await c.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: +process.env.KBPS * 1024 / 8, uploadThroughput: 1024 * 1024 / 8 }); }   // KBPS=4096 → 4 Mbps, empty cache
  const reqs = [], errs = [], failed = [];
  p.on("request", (r) => reqs.push({ u: r.url(), t: Date.now() })); p.on("requestfailed", (r) => failed.push(r.url() + " " + (r.failure() || {}).errorText));
  p.on("pageerror", (e) => errs.push("PAGEERR " + e.message)); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning" && /npc/.test(m.text())) errs.push(m.type() + " " + m.text().slice(0, 200)); });
  const base = process.env.BASE || `http://localhost:${process.env.PORT}`, t0 = Date.now();
  await p.goto(`${base}/index.html?q=low${process.env.URLQ || ""}`, { waitUntil: "load", timeout: 180000 });
  await p.waitForFunction(() => window.__dbg && window.__npc && window.__frames > 2, null, { timeout: 180000 });
  await p.waitForFunction(() => window.__bloadDone, null, { timeout: 400000 }); const tDone = Date.now();
  const kbAtDone = await p.evaluate(() => Math.round(performance.getEntriesByType("resource").reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0) / 1024));
  await p.waitForFunction(() => ["ready", "failed"].includes(window.__npc.GLB.state), null, { timeout: 180000 });
  const people = [];
  for (const nm of (process.env.PEOPLE || "甄嬛,华妃,苏培盛,皇后").split(",")) {
    const r = await p.evaluate(async (nm) => { const n = window.__npc, a = n.actors.find((x) => x.name === nm); if (!a) return { nm, missing: true };
      const res = await n.goPerson(nm); const st = n.GLBS[a.kind]; const t1 = performance.now();
      while (st && !["ready", "failed"].includes(st.state) && performance.now() - t1 < 120000) await new Promise((r) => setTimeout(r, 250));
      for (let i = 0; i < 30; i++) await new Promise((r) => requestAnimationFrame(r));
      const d = Math.hypot(window.__dbg.camera.position.x - a.root.position.x, window.__dbg.camera.position.z - a.root.position.z);
      return { nm, went: !!res, dist: +d.toFixed(1), act: a.anim.act, model: st ? st.state : "none", ms: st ? st.ms : null, bytes: st ? st.bytes : null, shown: !!(a.gfig && a.gfig.mesh.visible), proc: a.fig.mesh.visible };
    }, nm);
    people.push(r); if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await p.screenshot({ path: `${process.env.SHOTS}/go_${nm}.jpg`, type: "jpeg", quality: 84, timeout: 240000 }); }
  }
  const glbs = reqs.filter((r) => /\.glb/.test(r.u)).map((r) => ({ u: r.u.replace(/^.*\/assets/, "assets"), afterDone_s: +((r.t - tDone) / 1000).toFixed(1) }));
  const om = reqs.filter((r) => /open-meteo/i.test(r.u)).map((r) => r.u);
  const kb = await p.evaluate(() => Math.round(performance.getEntriesByType("resource").reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0) / 1024));
  const out = { kbAtDone, kbAll: kb, bloadDone_s: +((tDone - t0) / 1000).toFixed(1), requests: reqs.length, openMeteo: om.length, om, glbs, people, failed, errs };
  console.log(JSON.stringify(out, null, 1)); if (process.env.OUTJ) fs.writeFileSync(process.env.OUTJ, JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.log("ERR", e.message.slice(0, 600)); process.exit(1); });
