// 四期 自测: every person's base day and all 10 episode days from the shipped tables (js/npcroutes.js, built by js/npcday.js buildDays exactly
// as the game does), every 0.25 m of every walk and every standing place, against the collision ledger (all areas, doors open, NPC props in;
// the episode chairs only while they are out): blocked (R 0.3, player rule), sunk into a step (> 2 cm), floating (> 0.35 m). Seat / bed steps
// and seated stays are counted apart; hidden (off-stage) stays are not checked. DAYS = list of day indices to check (default all), ONLY = group ids.
await labDoorsOpen(L);
const CAST = await import("/js/npccast.js"), D = await import("/js/npcday.js"), R = await import("/js/npcroutes.js"), EV = await import("/js/npcevents.js");
const EB = EV.evBoxes();
L.W.remove("npcprops"); L.W.add([...CAST.PROPS.qqm, ...CAST.PROPS.chairs, ...CAST.PROPS.bed, ...EB.filter((b) => !b.win).map((b) => b.box)], "npcprops");
const WIN = EB.filter((b) => b.win), hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const BD = D.buildDays(EV.ALL_GROUPS, EV.daySteps, R.ROUTES, D.tableLeg(R.LEGS));
const want = typeof DAYS !== "undefined" ? DAYS : null, only = typeof ONLY !== "undefined" ? ONLY : null;
const tot = { tracks: 0, points: 0, metres: 0, blk: 0, blkWin: 0, sink: 0, float: 0, furniture: 0, seatedStays: 0, stays: 0, hiddenStays: 0, miss: 0 }, per = {}, bad = [];
const winHit = (x, z, y, d, t) => { for (const w of WIN) { const p = w.win; if (p.day !== d) continue; const tt = ((t % 1440) + 1440) % 1440; if (tt < hm(p.from) || tt >= hm(p.to)) continue; const b = w.box;
  if (x + 0.3 > b[0] && x - 0.3 < b[3] && z + 0.3 > b[2] && z - 0.3 < b[5] && b[4] > y + 0.45 && b[1] < y + 1.75) return w.k; } return null; };
const chk = (who, x, z, y, what, d, t) => {
  tot.points++;
  const f = L.floorAt(x, z, y + 0.01), b = L.blocked(x, z, y, 0.3), w = d != null ? winHit(x, z, y, d, t) : null;
  if (b) { tot.blk++; if (bad.length < 40) bad.push(["blk", who, what, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2), b.map((v) => +v.toFixed(2))]); }
  if (w) { tot.blkWin++; if (bad.length < 40) bad.push(["blkProp", who, what, +x.toFixed(2), +z.toFixed(2), w]); }
  if (f - y > 0.02) { tot.sink++; if (bad.length < 40) bad.push(["sink", who, what, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2), +f.toFixed(2)]); }
  if (y - L.floorAt(x, z, y) > 0.35) { tot.float++; if (bad.length < 40) bad.push(["float", who, what, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2)]); }
};
const t0 = performance.now();
for (const GB of BD) {
  if (only && !only.includes(GB.g.id)) continue;
  const list = GB.days ? GB.days.map((B, d) => [B, d]).filter(([, d]) => !want || want.includes(d)) : (want && !want.includes(-1) ? [] : [[GB.base, null]]);
  for (const [B, d] of list) {
    const pg = per[GB.g.id + (d == null ? "" : "#d" + (d + 1))] = { people: B.N, points: 0, metres: 0, blk: 0 };
    B.tr.forEach((tr, k) => {
      tot.tracks++; const who = GB.g.id + "." + k + (d == null ? "" : " d" + (d + 1));
      for (const s of tr) {
        const p0 = tot.points, b0 = tot.blk + tot.blkWin;
        if (s.kind === "stay") { tot.stays++; if (s.hide) { tot.hiddenStays++; continue; } if (s.seat) { tot.seatedStays++; continue; } chk(who, s.p[0], s.p[1], s.p[2], "stay " + D.fmt(s.t0), d, s.t0); }
        else {
          if (s.P.miss) tot.miss++;
          for (let a = s.a0; a <= s.a1 + 1e-6; a += 0.25) { if (D.inLin(s.P, a)) { tot.furniture++; continue; } const e = D.pathAt(s.P, Math.min(a, s.a1)), t = s.t0 + (a - s.a0) / s.v; chk(who, e[0], e[1], e[3], "walk " + D.fmt(t), d, t); }
          tot.metres += s.a1 - s.a0; pg.metres += s.a1 - s.a0;
        }
        pg.points += tot.points - p0; pg.blk += tot.blk + tot.blkWin - b0;
      }
    });
    pg.metres = Math.round(pg.metres);
  }
}
tot.metres = Math.round(tot.metres); tot.ms = Math.round(performance.now() - t0);
const warn = BD.flatMap((GB) => (GB.days || [GB.base]).flatMap((B) => B.warn));
return { tot, per, bad, warn };
