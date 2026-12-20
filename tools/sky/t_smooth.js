// ×60 run: the sky follows the palace clock smoothly. Per frame: palace minute, sun elevation, night, exposure, sun intensity; checks for
// jumps (sun elevation change per palace minute above the steepest legal rate, exposure / intensity steps), PMREM bakes, console errors.
const d = window.__dbg, n = window.__npc, S = window.__sky; window.__noAdapt = true;
await d.tpGo({ n: "s", p: [0, 0, -300], yaw: 0, pitch: 0 }); d.player.place(0, 0, -300, Math.PI, 0.25);
n.setAbs(3 * 1440 + 0); n.setRate(60); await frames(5);
const rec = []; let prev = null; const t0 = performance.now(), b0 = S.pmrem, k0 = S.pmremSkipped;
while (performance.now() - t0 < (typeof SECS !== "undefined" ? SECS : 60) * 1000) {
  await frames(1);
  const i = d.env.info, m = n.abs(), e = { m, el: i.el, ex: d.renderer.toneMappingExposure, si: d.env.sun.intensity, hemi: d.env.hemi.intensity };
  if (prev && m > prev.m) { e.dm = m - prev.m; e.rate = Math.abs(e.el - prev.el) / e.dm; e.dex = Math.abs(e.ex - prev.ex); e.dsi = Math.abs(e.si - prev.si); }
  rec.push(e); prev = e;
}
const st = rec.filter((e) => e.dm);
const maxRate = Math.max(...st.map((e) => e.rate)), maxDm = Math.max(...st.map((e) => e.dm));
// the steepest the sun can move: 0.25°/min × (1 + max slope of the dawn offset ≈ 1.25) ≈ 0.57 °/palace-min (估计 bound, plus margin)
const jumps = st.filter((e) => e.rate > 0.7).length;
return { frames: rec.length, secs: (performance.now() - t0) / 1000, palaceMin: +(rec[rec.length - 1].m - rec[0].m).toFixed(1), meanDm: +(st.reduce((a, e) => a + e.dm, 0) / st.length).toFixed(2), maxDm: +maxDm.toFixed(2),
  maxElPerMin: +maxRate.toFixed(3), jumps, maxDExposurePerFrame: +Math.max(...st.map((e) => e.dex)).toFixed(3), maxDSunIPerFrame: +Math.max(...st.map((e) => e.dsi)).toFixed(3),
  pmremBakes: S.pmrem - b0, pmremHeld: S.pmremSkipped - k0, elRange: [+Math.min(...rec.map((e) => e.el)).toFixed(1), +Math.max(...rec.map((e) => e.el)).toFixed(1)], npcErr: n.err || null };
