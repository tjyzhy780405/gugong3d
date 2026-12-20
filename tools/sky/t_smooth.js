// ×60 run: the sky follows the palace clock smoothly. Per frame: palace minute, sun elevation, night, exposure, sun intensity; checks for
// jumps (sun elevation change per palace minute above the steepest legal rate, exposure / intensity steps), PMREM bakes, console errors.
const d = window.__dbg, n = window.__npc, S = window.__sky; window.__noAdapt = true;
const { sunPosition } = await import("/js/sun.js");   // the same module instance the page uses
await d.tpGo({ n: "s", p: [0, 0, -300], yaw: 0, pitch: 0 }); d.player.place(0, 0, -300, Math.PI, 0.25);
n.setAbs(3 * 1440 + 0); n.setRate(60); await frames(5);
const rec = []; let prev = null; const t0 = performance.now(), b0 = S.pmrem, k0 = S.pmremSkipped;
while (performance.now() - t0 < (typeof SECS !== "undefined" ? SECS : 60) * 1000) {
  await frames(1);
  const i = d.env.info, m = n.abs(), e = { m, el: i.el, ec: sunPosition(S.date()).elevation, ex: d.renderer.toneMappingExposure, si: d.env.sun.intensity, hemi: d.env.hemi.intensity };
  if (prev && m > prev.m) { e.dm = m - prev.m; e.rate = Math.abs(e.el - prev.el) / e.dm; e.dex = Math.abs(e.ex - prev.ex); e.dsi = Math.abs(e.si - prev.si); }
  if (prev) { e.dEl = Math.abs(e.el - prev.el); e.dEc = Math.abs(e.ec - prev.ec); }
  rec.push(e); prev = e;
}
const st = rec.filter((e) => e.dm);
const maxRate = Math.max(...st.map((e) => e.rate)), maxDm = Math.max(...st.map((e) => e.dm));
// the steepest the sun can move: 0.25°/min × (1 + max slope of the dawn offset ≈ 1.25) ≈ 0.57 °/palace-min (估计 bound, plus margin)
const jumps = st.filter((e) => e.rate > 0.7).length;   // old crude check (palace minute vs the sky's el, which can lag a frame)
// discontinuity check: the shown sun elevation (env.info, updated before or after the NPC clock in a frame) must follow the clock's own sun —
// per frame its step may not exceed the larger of the clock's step this frame / last frame (1-frame lag) by more than 20 % + 0.2°.
let disc = 0, maxLagDeg = 0; for (let j = 2; j < rec.length; j++) { const e = rec[j], lim = Math.max(e.dEc, rec[j - 1].dEc) * 1.2 + 0.2; if (e.dEl > lim) disc++;
  maxLagDeg = Math.max(maxLagDeg, Math.min(Math.abs(e.el - e.ec), Math.abs(e.el - rec[j - 1].ec))); }
return { frames: rec.length, secs: (performance.now() - t0) / 1000, palaceMin: +(rec[rec.length - 1].m - rec[0].m).toFixed(1), meanDm: +(st.reduce((a, e) => a + e.dm, 0) / st.length).toFixed(2), maxDm: +maxDm.toFixed(2),
  maxElPerMin: +maxRate.toFixed(3), jumps, discontinuities: disc, maxLagDeg: +maxLagDeg.toFixed(2), maxSkyStepDeg: +Math.max(...rec.slice(1).map((e) => e.dEl)).toFixed(2), maxDExposurePerFrame: +Math.max(...st.map((e) => e.dex)).toFixed(3), maxDSunIPerFrame: +Math.max(...st.map((e) => e.dsi)).toFixed(3),
  pmremBakes: S.pmrem - b0, pmremHeld: S.pmremSkipped - k0, elRange: [+Math.min(...rec.map((e) => e.el)).toFixed(1), +Math.max(...rec.map((e) => e.el)).toFixed(1)], npcErr: n.err || null };
