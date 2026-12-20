// 自测 T1: every member of every line through a whole game day, sampled every ≤0.25 m of movement, against the collision ledger
await labDoorsOpen(L);
L.W.add([[-1.4, 1.8, -621.3, 1.4, 2.1, -619.5], [-0.6, 2.1, -621.12, 0.6, 3.45, -620.3]], "npcprop");   // 乾清门 听政 prop (as js/npc.js)
const D = await import("/js/npcday.js"), R = await import("/js/npcroutes.js");
const res = {};
for (const Ld of D.LINES) {
  const B = D.buildLine(Ld, R.ROUTES), seats = [];
  for (const st of Ld.steps) for (const k in st.pins || {}) if (st.pins[k].seat) { const v = st.pins[k].via; seats.push([v[v.length - 2], v[v.length - 1]]); }
  const r = { samples: 0, metres: 0, blk: 0, sink: 0, float: 0, seatSkip: 0, maxSink: 0, maxFloat: 0, bad: [] };
  for (let k = 0; k < Ld.members.length; k++) {
    let prev = null;
    for (let t = 0; t < 1440; t += 0.05) {
      const m = D.memberAt(B, k, t); if (m.seated) continue;
      if (prev) { const d = Math.hypot(m.x - prev.x, m.z - prev.z); if (d < 0.2 && !(m.moving && d > 0)) { continue; } r.metres += d; }
      prev = m;
      // last leg onto a throne (inside the throne's own collider by definition): skipped, counted
      const onSeatLeg = seats.some(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((m.x - a[0]) * dx + (m.z - a[1]) * dz) / l2)); return Math.hypot(m.x - a[0] - u * dx, m.z - a[1] - u * dz) < 0.03 && u > 0.001; });
      if (m.moving && onSeatLeg) { r.seatSkip++; continue; }
      r.samples++;
      const f = L.floorAt(m.x, m.z, m.y + 0.01);
      r.maxSink = Math.max(r.maxSink, +(f - m.y).toFixed(3)); r.maxFloat = Math.max(r.maxFloat, +(m.y - L.floorAt(m.x, m.z, m.y)).toFixed(3));
      if (f - m.y > 0.02) { r.sink++; if (r.bad.length < 10) r.bad.push(["sink", k, D.fmt(t), +m.x.toFixed(2), +m.z.toFixed(2), +m.y.toFixed(2), +f.toFixed(2)]); }
      if (m.y - L.floorAt(m.x, m.z, m.y) > 0.35) { r.float++; if (r.bad.length < 10) r.bad.push(["float", k, D.fmt(t), +m.x.toFixed(2), +m.z.toFixed(2), +m.y.toFixed(2)]); }
      const b = L.blocked(m.x, m.z, m.y, 0.3); if (b) { r.blk++; if (r.bad.length < 10) r.bad.push(["blk", k, D.fmt(t), +m.x.toFixed(2), +m.z.toFixed(2), +m.y.toFixed(2), b.map((v) => +v.toFixed(2))]); }
    }
  }
  r.metres = Math.round(r.metres); res[Ld.id] = r;
}
return res;
