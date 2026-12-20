// 跳时辰: clock running ×1, jump to each of the 12 时辰 (plus a random minute in it); 3 frames later every person stands where the schedule puts it
const d = window.__dbg, n = window.__npc; d.renderer.render = () => {}; window.__noAdapt = true; n.setRate(1);
const out = [];
for (const sc of n.SHICHEN) {
  n.setShichen(sc); n.setTime(n.clock.min + Math.random() * 100); await frames(3);
  const t = n.clock.min; let maxErr = 0, moving = 0, lying = 0, hidden = 0;
  for (const o of n.groups) for (const a of o.ms) { const m = n.at(o.g.id, a.k, t), p = a.root.position; maxErr = Math.max(maxErr, Math.hypot(p.x - m.x, p.z - m.z)); if (m.moving) moving++; if (m.act === "lie") lying++; if (m.hidden) hidden++; }
  out.push({ sc, clock: +t.toFixed(1), maxErrM: +maxErr.toFixed(3), walking: moving, lying, hidden, panel: [...document.querySelectorAll("span")].map((s) => s.textContent).find((x) => /宫中/.test(x)) });
}
n.setTime(600); n.setRate(15); const c0 = n.clock.min, r0 = performance.now(); while (performance.now() - r0 < 2000) await frames(1);
return { out, rate15: { gameMin: +(n.clock.min - c0).toFixed(2), realS: +((performance.now() - r0) / 1000).toFixed(2) }, err: n.err || null };
