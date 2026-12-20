// ×60 跑满 10 天 (+1 h): drawing off (the clock, the tracks, the captions, the doors and the props all run as in play), from day 1 00:00.
// Counts frames, days and scenes seen, NaN positions, script errors; which steps of which day were reached (steps shorter than one frame
// at ×60 can be stepped over: listed with their length); and that day 11 = day 1 again (皇帝 复位).
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); R.render = () => {};
n.setAbs(0); n.setRate(60); await frames(2);
const A0 = n.abs(), seen = [], days = [], hitB = new Map(); let fr = 0, nan = 0, capScenes = new Set(); const t0 = performance.now();
const cam = d.camera;
while (n.abs() - A0 < 14400 + 60 && performance.now() - t0 < 1300000 && !n.err) {
  await frames(1); fr++;
  const S = n.scene(); if (S && seen[seen.length - 1] !== S.id) seen.push(S.id);
  const di = n.dayIdx(); if (days[days.length - 1] !== di) days.push(di);
  if (S && fr % 5 === 0) { cam.position.set(S.at[0], 1.7, S.at[1] + 5); cam.updateMatrixWorld(); const c = n.captionAt(performance.now()); if (c && c.scene) capScenes.add(c.scene); }
  for (const a of n.actors) { const p = a.root.position; if (!isFinite(p.x + p.y + p.z)) nan++; if (a.m && a.m.B && a.k === 0) { let h = hitB.get(a.m.B); if (!h) hitB.set(a.m.B, (h = new Set())); h.add(a.m.step); } }
}
const ms = performance.now() - t0, endA = n.abs();
// steps that exist vs reached (member 0's step index)
let total = 0, got = 0; const missed = [];
for (const o of n.groups) { const L = o.GB.days ? o.GB.days.map((B, di) => [B, di]) : [[o.GB.base, "b"]];
  for (const [B, di] of L) { const h = hitB.get(B) || new Set();   // every day's own track (B), the steps its leader went through
    const dur = {}; for (const s of B.tr[0]) dur[s.step] = (dur[s.step] || 0) + (s.t1 - s.t0);
    B.g.steps.forEach((st, si) => { total++; if (h.has(si)) got++; else missed.push(o.g.id + " d" + di + " #" + si + " " + (dur[si] || 0).toFixed(2) + "min"); }); } }
// loop: day 11 06:10 — the 皇帝 is back (复位) on day 1's track
n.setRate(0); n.setAbs(10 * 1440 + 6 * 60 + 10); await frames(3);
const em = n.actors.find((a) => a.name === "皇帝");
R.render = r0;
return { frames: fr, ms: Math.round(ms), gameMin: +(endA - A0).toFixed(1), days, scenes: seen, captionScenes: [...capScenes], nan, err: n.err || null, steps: { total, reached: got, missedShort: missed.filter((m) => parseFloat(m.split(" ").pop()) < 1.5).length, missedLong: missed.filter((m) => parseFloat(m.split(" ").pop()) >= 1.5) },
  loop: { day: n.dayIdx() + 1, clock: n.clock.min, emperorVisible: em.root.visible, emperorAct: em.m && em.m.act, emperorAt: [em.m.x.toFixed(1), em.m.z.toFixed(1)] } };
