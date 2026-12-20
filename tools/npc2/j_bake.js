// stage A: bake each leg's y profile (uniform 0.25 m) with the step rule, count blocks / drops at R 0.3 and R 0.45
await labDoorsOpen(L);
const out = {};
for (const [name, nodes] of Object.entries(LEGS)) {
  const cum = [0]; for (let i = 1; i < nodes.length; i++) cum.push(cum[i - 1] + Math.hypot(nodes[i][0] - nodes[i - 1][0], nodes[i][1] - nodes[i - 1][1]));
  const len = cum[cum.length - 1], n = Math.floor(len / 0.25) + 1, ys = []; let y = nodes[0][2], seg = 1, blk = 0, blk45 = 0, drop = 0, bad = [];
  for (let k = 0; k < n + 1; k++) {
    const s = Math.min(len, k * 0.25); while (seg < cum.length - 1 && cum[seg] < s) seg++;
    const p = nodes[seg - 1], q = nodes[seg], l = cum[seg] - cum[seg - 1], t = l > 0 ? (s - cum[seg - 1]) / l : 0, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
    const f = L.floorAt(x, z, y); if (f < y - 0.45) { drop++; bad.push(["drop", +x.toFixed(2), +z.toFixed(2), y, f]); } y = f; ys.push(+y.toFixed(2));
    if (L.blocked(x, z, y, 0.3)) { blk++; if (bad.length < 12) bad.push(["blk", +x.toFixed(2), +z.toFixed(2), y]); }
    if (L.blocked(x, z, y, 0.45)) blk45++;
  }
  out[name] = { len: +len.toFixed(2), n: ys.length, blk, blk45, drop, bad: bad.slice(0, 12), ys };
}
return out;
