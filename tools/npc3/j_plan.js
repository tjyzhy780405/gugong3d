// plan routes (A* between anchors, string-pulled) for the jobs not yet in the cache; time-boxed
await labDoorsOpen(L);
const out = {}, t0 = performance.now();
for (const [name, wps, o] of JOBS) {
  if (performance.now() - t0 > (BUDGET || 60000)) { out[name] = { skipped: true }; continue; }
  let pts = [], y = wps[0][2] || 0, cur = [wps[0][0], wps[0][1], y], fail = null, n = 0;
  for (let k = 1; k < wps.length; k++) {
    const w = wps[k], opt = Object.assign({}, o || {}, w[3] || {});
    if (opt.direct) { const s = labSeg(L, cur, w, cur[2], 0.3, 0.2); const p2 = [w[0], w[1], s.y]; pts.push(...(pts.length ? [] : [cur]), p2); cur = p2; continue; }
    const r = labPlan(L, cur, w, opt);
    if (r.fail) { fail = { at: k, from: cur, to: w, n: r.n }; break; }
    n += r.n; const pp = labPull(L, r.pts); if (pts.length) pp.shift(); pts.push(...pp); cur = pts[pts.length - 1];
  }
  const nodes = pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2), +p[2].toFixed(2)]);
  let len = 0; for (let k = 1; k < nodes.length; k++) len += Math.hypot(nodes[k][0] - nodes[k - 1][0], nodes[k][1] - nodes[k - 1][1]);
  out[name] = { fail, n, len: +len.toFixed(1), nodes, key: JSON.stringify([wps, o || null]) };
}
return out;
