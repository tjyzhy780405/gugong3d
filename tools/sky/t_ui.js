// UI / default behaviour (final, 2026-12-20): default sky = real Beijing time (env mode "real"); ?hour=HH:MM → manual sky time only;
// presets and slider set the sky only — the NPC 宫中 clock keeps its own time and rate (never jumps with them).
const d = window.__dbg, n = window.__npc, env = d.env, r = {}; await frames(3);
r.start = { mode: env.mode, manualMin: env.manualMin, npcMin: +n.clock.min.toFixed(1), rate: n.clock.rate, startMin: window.__sky.startMin ?? null };
n.setRate(4);
for (const v of ["night", "dawn", "noon", "dusk"]) { const m0 = n.clock.min; document.querySelector(`[data-time="${v}"]`).click(); await frames(2);
  r["preset_" + v] = { mode: env.mode, manualMin: env.manualMin, npcJump: +(n.clock.min - m0).toFixed(2), on: document.querySelector(`[data-time="${v}"]`).classList.contains("on"), rateKept: n.clock.rate === 4 }; }
const sl = document.getElementById("timeSlider"), m1 = n.clock.min; sl.value = 1191; sl.dispatchEvent(new Event("input")); await frames(2);
r.slider_1951 = { mode: env.mode, manualMin: env.manualMin, npcJump: +(n.clock.min - m1).toFixed(2), el: +env.info.el.toFixed(1), floor: window.__sky.lastFloor };
document.querySelector('[data-time="real"]').click(); await frames(3); r.realBtn = { mode: env.mode };
r.palaceButtonPresent = !!document.querySelector('[data-sky="palace"]');
return r;
