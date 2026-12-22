// 天空默认「游戏时间」: (1) default load → env.mode palace, sky instant == palace clock mapping, panel 「游戏时间」 on; (2) ×60 for N s → sun
// elevation per frame (max step); (3) click 「实时」 → mode real, sky == real Beijing time, reload → still real (localStorage); (4) click
// 「游戏时间」, reload → palace; (5) ?sky=real → real. Panel screenshots. env PORT, SHOTS, BASE (url base, default localhost)
const { chromium } = require("/tmp/pw/node_modules/playwright"); const fs = require("fs");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 1000, height: 700 } }), p = await ctx.newPage();
  const errs = [], om = []; p.on("pageerror", (e) => errs.push("PAGEERR " + e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push("console.error " + m.text().slice(0, 200)); }); p.on("request", (r) => { if (/open-meteo/i.test(r.url())) om.push(r.url()); });
  const base = process.env.BASE || `http://localhost:${process.env.PORT}/index.html`;
  const ready = async () => { await p.waitForFunction(() => window.__dbg && window.__frames > 2 && window.__sky, null, { timeout: 180000 }); await p.waitForFunction(() => window.__bloadDone, null, { timeout: 300000 }); await p.waitForTimeout(1500); };
  const state = () => p.evaluate(() => { const e = window.__dbg.env, S = window.__sky, n = window.__npc, now = e.now(), sd = S.date();
    return { mode: e.mode, ls: localStorage.getItem("gugong.skyMode"), skyEqPalace: Math.abs(now - sd) < 1000, skyVsReal: Math.round((now - Date.now()) / 60000), palace: n.clock.day + "d " + n.clock.min.toFixed(1), rate: n.clock.rate,
      on: [...document.querySelectorAll("#env .seg button.on")].map((x) => x.textContent), note: (document.getElementById("skyClockNote") || {}).textContent }; });
  const shot = async (nm) => { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await p.evaluate(() => { const e = document.getElementById("env"); if (e.hidden) document.getElementById("btnEnv").click(); }); await p.waitForTimeout(900); await p.screenshot({ path: `${process.env.SHOTS}/${nm}.jpg`, type: "jpeg", quality: 88, timeout: 240000 }); };
  const out = {};
  await p.goto(base + "?q=low", { waitUntil: "load" }); await ready();
  out.default = await state(); await shot("sky_panel_default");
  // ×60: palace clock at 60 (宫中 1 min / real s), sample sun elevation every frame for 25 s across dusk
  out.x60 = await p.evaluate(async () => { const n = window.__npc, e = window.__dbg.env; n.setAbs(1 * 1440 + 16 * 60 + 20); n.setRate(60);
    const els = []; const t0 = performance.now(); await new Promise((res) => { const f = () => { const i = e.info; if (i) els.push([performance.now() - t0, i.el, n.clock.min]); if (performance.now() - t0 < 25000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    let mx = 0, mxGap = 0; for (let k = 1; k < els.length; k++) { mx = Math.max(mx, Math.abs(els[k][1] - els[k - 1][1])); mxGap = Math.max(mxGap, els[k][0] - els[k - 1][0]); }
    n.setRate(1); return { frames: els.length, elFrom: +els[0][1].toFixed(2), elTo: +els[els.length - 1][1].toFixed(2), palaceFrom: +els[0][2].toFixed(1), palaceTo: +els[els.length - 1][2].toFixed(1), maxElStepDeg: +mx.toFixed(3), maxFrameGapMs: Math.round(mxGap), pmrem: window.__sky.pmrem, skipped: window.__sky.pmremSkipped }; });
  await p.evaluate(() => { document.getElementById("btnEnv").click(); }); await p.waitForTimeout(400);
  await p.evaluate(() => { const e = document.getElementById("env"); if (e.hidden) document.getElementById("btnEnv").click(); document.querySelector('[data-time="real"]').click(); }); await p.waitForTimeout(800);
  out.afterRealClick = await state(); await shot("sky_panel_real");
  await p.reload({ waitUntil: "load" }); await ready(); out.reloadReal = await state();
  await p.evaluate(() => { document.getElementById("btnEnv").click(); document.querySelector('[data-skyp="palace"]').click(); }); await p.waitForTimeout(800); out.afterPalaceClick = await state();
  await p.reload({ waitUntil: "load" }); await ready(); out.reloadPalace = await state();
  await p.goto(base + "?q=low&sky=real", { waitUntil: "load" }); await ready(); out.queryReal = await state();
  out.errs = errs; out.openMeteo = om.length;
  console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.log("ERR", e.message); process.exit(1); });
