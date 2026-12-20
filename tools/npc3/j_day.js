// 自测: every person's whole day from the shipped tables (js/npcroutes.js ROUTES + LEGS, built by js/npcday.js exactly as the game does),
// every 0.25 m of every walk and every standing place, against the collision ledger (all areas, doors open, NPC props in):
// blocked (radius 0.3, player rule), sunk into a step (ledger floor > 2 cm above the feet), floating (> 0.35 m). Furniture steps (onto a
// seat / bed / 炕) and seated / lying stays are counted apart (the person is on the furniture's own collider by definition).
await labDoorsOpen(L);
const CAST = await import("/js/npccast.js"), D = await import("/js/npcday.js"), R = await import("/js/npcroutes.js");
L.W.remove("npcprops"); L.W.add([...CAST.PROPS.qqm, ...CAST.PROPS.chairs, ...CAST.PROPS.bed], "npcprops");
const built = D.buildAll(CAST.GROUPS, R.ROUTES, D.tableLeg(R.LEGS));
const tot = { people: 0, points: 0, metres: 0, blk: 0, sink: 0, float: 0, furniture: 0, seatedStays: 0, stays: 0, miss: 0 }, per = {}, bad = [];
const chk = (who, x, z, y, what) => {
  tot.points++;
  const f = L.floorAt(x, z, y + 0.01), b = L.blocked(x, z, y, 0.3);
  if (b) { tot.blk++; if (bad.length < 30) bad.push(["blk", who, what, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2), b.map((v) => +v.toFixed(2))]); }
  if (f - y > 0.02) { tot.sink++; if (bad.length < 30) bad.push(["sink", who, what, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2), +f.toFixed(2)]); }
  if (y - L.floorAt(x, z, y) > 0.35) { tot.float++; if (bad.length < 30) bad.push(["float", who, what, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2)]); }
};
for (const B of built) {
  const pg = per[B.g.id] = { people: B.N, points: 0, metres: 0, blk: 0 };
  B.tr.forEach((tr, k) => {
    tot.people++; const who = B.g.id + "." + k;
    for (const s of tr) {
      const p0 = tot.points, b0 = tot.blk;
      if (s.kind === "stay") { tot.stays++; if (s.seat) { tot.seatedStays++; continue; } chk(who, s.p[0], s.p[1], s.p[2], "stay " + D.fmt(s.t0)); }
      else {
        if (s.P.miss) tot.miss++;
        for (let a = s.a0; a <= s.a1 + 1e-6; a += 0.25) { if (D.inLin(s.P, a)) { tot.furniture++; continue; } const e = D.pathAt(s.P, Math.min(a, s.a1)); chk(who, e[0], e[1], e[3], "walk " + D.fmt(s.t0 + (a - s.a0) / s.v)); }
        tot.metres += s.a1 - s.a0; pg.metres += s.a1 - s.a0;
      }
      pg.points += tot.points - p0; pg.blk += tot.blk - b0;
    }
  });
  pg.metres = Math.round(pg.metres);
}
tot.metres = Math.round(tot.metres);
const warn = built.flatMap((B) => B.warn);
return { tot, per, bad, warn };
