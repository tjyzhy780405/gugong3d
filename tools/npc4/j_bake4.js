// NPC 三期 bake: routes (y every 0.05 m, collision every 0.25 m) + every leg the day engine asks for (A* + seat steps), with the props' colliders in the world.
// in: ROUTEN {id: nodes}, LEGC {key: leg} (cache), BUDGET ms. out: { routes, legs (used in the shipped pass), newLegs, warn, fails, incomplete }
await labDoorsOpen(L);
const CAST = await import("/js/npccast.js"), D = await import("/js/npcday.js"), EV = await import("/js/npcevents.js");
L.W.remove("npcprops"); L.W.add([...CAST.PROPS.qqm, ...CAST.PROPS.chairs, ...CAST.PROPS.bed, ...EV.evBoxes().filter((b) => !b.win).map((b) => b.box)], "npcprops");   // windowed props (event chairs): checked by time in j_day4
const t0 = performance.now(), STEP = 0.45;
function bakeYs(pts, y0, lin) {   // floor under the path every 0.25 m with the step rule; linear inside lin ranges
  const P = D.mkPath(pts, null, lin), n = Math.floor(P.len / D.DS) + 1, ys = []; let y = y0, drop = 0, blk = 0, bad = [];
  for (let k = 0; k <= n; k++) {
    const s = Math.min(P.len, k * D.DS), e = D.pathAt(P, s);
    if (D.inLin(P, s)) { y = e[3]; ys.push(+y.toFixed(2)); continue; }
    const f = L.floorAt(e[0], e[1], y); if (f < y - STEP) { drop++; bad.push(["drop", +e[0].toFixed(2), +e[1].toFixed(2)]); }
    y = f; ys.push(+y.toFixed(2)); if (k % 5 === 0 && L.blocked(e[0], e[1], y, 0.3)) { blk++; if (bad.length < 6) bad.push(["blk", +e[0].toFixed(2), +e[1].toFixed(2), +y.toFixed(2)]); }
  }
  return { ys, drop, blk, bad, len: P.len };
}
const routes = {}, ROUTES = {};
for (const [id, nodes0] of Object.entries(ROUTEN)) {
  const b = bakeYs(nodes0, nodes0[0][2] || 0, []);
  const nodes = nodes0.map((p) => [p[0], p[1], p[2]]);
  routes[id] = { len: +b.len.toFixed(2), n: nodes, ys: b.ys, blk: b.blk, drop: b.drop, bad: b.bad };
  ROUTES[id] = { n: nodes, P: D.mkPath(nodes, Float32Array.from(b.ys)) };
}
let legs = {}; const newLegs = {}, fails = []; let incomplete = false;
function plan(a, b, dense) {   // A* with a 0.34 m clearance, string-pulled at 0.34 (the bake then checks at 0.3); dense = the raw grid path
  for (const o of [{ g: 0.25, rH: 0.34, pad: 12 }, { g: 0.25, rH: 0.34, pad: 32 }, { g: 0.2, rH: 0.3, pad: 32 }, { g: 0.2, rH: 0.26, pad: 32 }]) {
    const r = labPlan(L, a, b, Object.assign({ max: 600000 }, o)); if (!r.fail) return dense ? r.pts : labPull(L, r.pts, o.rH);
  }
  return null;
}
function legFn(from, fromSpot, to) {
  const key = D.legKey(from, fromSpot, to);
  let L0 = LEGC[key] || newLegs[key];
  if (!L0) {
    if (performance.now() - t0 > BUDGET) { incomplete = true; return D.tableLeg({})(from, fromSpot, to); }
    let L1 = null;
    for (const dense of [false, true]) {
      const pts = [[from[0], from[1], from[2]]], lin = []; let cur = pts[0];
      const cum = () => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
      if (fromSpot && fromSpot.seat) { const y = L.floorAt(fromSpot.app[0], fromSpot.app[1], from[2]); pts.push([fromSpot.app[0], fromSpot.app[1], y]); lin.push([0, cum()]); cur = pts[pts.length - 1]; }
      const targets = [...(to.via || []), to.seat ? to.app : to.p];
      let failed = false;
      for (const tg of targets) {
        if (Math.hypot(tg[0] - cur[0], tg[1] - cur[1]) < 0.05) continue;
        const pp = plan(cur, tg, dense);
        if (!pp) { failed = true; pts.push([tg[0], tg[1], cur[2]]); }
        else { pp.shift(); pts.push(...pp.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2), +p[2].toFixed(2)])); }
        pts[pts.length - 1] = [tg[0], tg[1], pts[pts.length - 1][2]]; cur = pts[pts.length - 1];
      }
      if (to.seat) { const s0 = cum(); pts.push([to.p[0], to.p[1], to.p[2]]); lin.push([s0, cum()]); }
      const b = bakeYs(pts, from[2], lin);
      let s = 0; for (let i = 0; i < pts.length; i++) { if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (!(to.seat && i === pts.length - 1) && !(i === 0 && fromSpot && fromSpot.seat)) pts[i][2] = b.ys[Math.min(b.ys.length - 1, Math.round(s / D.DS))]; }
      L1 = { n: pts, ys: b.ys, s: lin.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]), blk: b.blk, drop: b.drop, bad: b.bad, dense, ds: D.DS };
      if (failed) fails.push([key]);
      if (!b.blk && !b.drop) break;
    }
    L0 = L1;
    newLegs[key] = L0;
  }
  legs[key] = L0;
  return D.mkPath(L0.n, Float32Array.from(L0.ys), L0.s);
}
// 四期: every group's base day and its 10 episode days (js/npcday.js buildDays, exactly as the game builds them); every leg used is shipped
legs = {}; const warn = [];
const BD = D.buildDays(EV.ALL_GROUPS, EV.daySteps, ROUTES, legFn);
for (const GB of BD) for (const B of GB.days || [GB.base]) warn.push(...B.warn);
const used = legs, passFails = fails.filter((f) => used[f[0]]);
return { routes, legs: used, newLegs, warn, fails: passFails, incomplete, ms: Math.round(performance.now() - t0) };
