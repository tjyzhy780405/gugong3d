// relative render cost (headless SwiftShader): same view, ×60, the sky modes in one page — real-time sky (default, the old behaviour),
// ?hour-style manual sky at 20:00 (night floors on), palace sky with the 250 ms PMREM cap (this round), palace sky uncapped. Frame time = whole rAF frame; render ms = renderer.render wrapped.
const d = window.__dbg, n = window.__npc, S = window.__sky, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
await d.tpGo({ n: "s", p: [0, 0, -300], yaw: 0, pitch: 0 }); d.player.place(0, 0, -300, Math.PI, 0.25);
let rs = 0, rn = 0; R.render = (a, b) => { const t = performance.now(); r0(a, b); rs += performance.now() - t; rn++; };
const out = {};
for (const [name, mode, gap] of [["realsky", "real", 250], ["hour_2000", "manual", 250], ["palace_cap250", "palace", 250], ["palace_nocap", "palace", 0], ["realsky_again", "real", 250]]) {
  d.env.mode = mode; if (mode === "manual") d.env.manualMin = 20 * 60; S.minGapMs = gap; n.setAbs(3 * 1440 + 6 * 60); n.setRate(60); await frames(10);
  rs = 0; rn = 0; const b0 = S.pmrem, f0 = window.__frames, t0 = performance.now();
  while (performance.now() - t0 < (typeof SECS !== "undefined" ? SECS : 20) * 1000) await frames(1);
  const T = (performance.now() - t0) / 1000, F = window.__frames - f0;
  out[name] = { fps: +(F / T).toFixed(2), frameMs: +((T * 1000) / F).toFixed(1), renderMs: +(rs / rn).toFixed(1), pmremBakes: S.pmrem - b0, bakesPerSec: +((S.pmrem - b0) / T).toFixed(2), calls: R.info.render.calls, tris: R.info.render.triangles };
}
d.env.mode = "palace"; S.minGapMs = 250; R.render = r0;
return out;
