await labDoorsOpen(L);
const out = {};
for (const [name, wps, o] of JOBS) {
  let pts = [], y = wps[0][2] || 0, cur = [wps[0][0], wps[0][1], y], fail = null, n = 0;
  for (let k = 1; k < wps.length; k++) {
    const r = labPlan(L, cur, wps[k], Object.assign({}, o || {}, wps[k][3] || {}));
    if (r.fail) { fail = { at: k, from: cur, to: wps[k], n: r.n }; break; }
    n += r.n; const pp = labPull(L, r.pts); if (pts.length) pp.shift(); pts.push(...pp); cur = pts[pts.length - 1];
  }
  const nodes = pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2), +p[2].toFixed(2)]);
  let len = 0; for (let k = 1; k < nodes.length; k++) len += Math.hypot(nodes[k][0] - nodes[k - 1][0], nodes[k][1] - nodes[k - 1][1]);
  out[name] = { fail, n, len: +len.toFixed(1), nodes };
}
return out;
