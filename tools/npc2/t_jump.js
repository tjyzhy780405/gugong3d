// 跳时辰: jump to several 时辰 (clock running ×1), wait a few frames, check every NPC stands where the schedule puts it at the new time
const d = window.__dbg, n = window.__npc; d.renderer.render = () => {}; window.__noAdapt = true; n.setRate(1);
const out = [];
for (const sc of ["卯", "辰", "午", "未", "申", "酉", "子", "寅"]) {
  n.setShichen(sc); await frames(3);
  const t = n.clock.min; let maxErr = 0, rows = [];
  for (const o of n.lines) for (const a of o.ms) { const m = n.at(o.L.id, a.k, t), p = a.root.position; const e = Math.hypot(p.x - m.x, p.z - m.z); maxErr = Math.max(maxErr, e); if (a.k === 0) rows.push([o.L.id, +p.x.toFixed(1), +p.z.toFixed(1), +p.y.toFixed(2), m.act, a.root.visible]); }
  out.push({ sc, clock: +t.toFixed(2), label: n.caption && n.caption.text, maxErrM: +maxErr.toFixed(3), heads: rows, events: n.lines.map((o) => { const m = n.at(o.L.id, 0, t); return m.e.st.text.slice(0, 22); }) });
}
// clock rate and the panel: ×15 for 2 s real, the clock must advance ≈ 30 game min (frame dt capped at 0.1 s)
n.setTime(600); n.setRate(15); const c0 = n.clock.min, r0 = performance.now(); let fr = 0; while (performance.now() - r0 < 2000) { await frames(1); fr++; }
return { out, rate: { frames: fr, gameMin: +(n.clock.min - c0).toFixed(2), realS: +((performance.now() - r0) / 1000).toFixed(2) }, panel: [...document.querySelectorAll("span")].map((s) => s.textContent).filter((t) => /宫中/.test(t)) };
