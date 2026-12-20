function labHelpers() {
  const d = window.__dbg, W = d.world;
  const STEP = 0.45, HEAD = 1.75;
  function floorAt(x, z, y, R = 0.3) { let best = 0; W.near(x, z, R, (b) => { if (x + R * 0.7 < b[0] || x - R * 0.7 > b[3] || z + R * 0.7 < b[2] || z - R * 0.7 > b[5]) return; if (b[4] <= y + STEP && b[4] > best) best = b[4]; }); return best; }
  function blocked(x, z, y, R = 0.3) { let hit = null; W.near(x, z, R, (b) => { if (hit) return; if (x + R <= b[0] || x - R >= b[3] || z + R <= b[2] || z - R >= b[5]) return; if (b[4] > y + STEP && b[1] < y + HEAD) hit = b; }); return hit; }
  return { d, W, floorAt, blocked, STEP };
}
// door boxes (all doors open) into the world grid, so path checks see open leaves at the jambs
async function labDoorsOpen(L) {
  const S = L.d.streamer, KIT = window.GGKit, { placeBoxes } = await import("/js/parts.js");
  for (const e of S.bld) if (!e.group) S.buildOne(e);
  const out = [], recs = [];
  for (const d of S.doors) { const S2 = d.e.S; out.push(...placeBoxes(KIT.doorBoxes(d.bay, true), S2.page.x, S2.page.y, S2.page.z, S2.page.rot || 0)); recs.push({ k: "kit", name: d.e.b.name, c: [d.cx, d.cz], n: d.w, half: d.bay.half, y0: d.y0 }); }
  for (const a of S.areas) if (a.group) a.group.traverse((o) => { const l = []; if (o.userData.bdoor) l.push(o.userData.bdoor); if (o.userData.bdoorList) l.push(...o.userData.bdoorList); for (const d of l) { out.push(...d.openBoxes); recs.push({ k: "b", area: a.id, c: [d.cx, d.cz], n: d.w, half: d.half, y0: d.y0 }); } });
  L.W.remove("labdoors"); L.W.add(out, "labdoors"); L.doors = recs; return recs.length;
}
// raster map: ground level (y from 0) — red = blocked, grey = floor height, blue = door centres
function labMap(L, x0, z0, x1, z1, res, y0 = 0) {
  const w = Math.round((x1 - x0) / res), h = Math.round((z1 - z0) / res), cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d"), im = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + (i + 0.5) * res, z = z0 + (j + 0.5) * res, f = L.floorAt(x, z, y0), b = L.blocked(x, z, f), k = (j * w + i) * 4;
    if (b) { im.data[k] = 200; im.data[k + 1] = 40; im.data[k + 2] = 40; } else { const v = Math.max(40, 235 - f * 18); im.data[k] = v; im.data[k + 1] = v; im.data[k + 2] = v; }
    im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  g.fillStyle = "#06f"; for (const d of L.doors || []) { const i = (d.c[0] - x0) / res, j = (d.c[1] - z0) / res; if (i > 0 && j > 0 && i < w && j < h) g.fillRect(i - 2, j - 2, 4, 4); }
  g.fillStyle = "#000"; g.font = "10px sans-serif"; for (let x = Math.ceil(x0 / 20) * 20; x < x1; x += 20) { g.fillRect((x - x0) / res, 0, 1, 6); g.fillText(x, (x - x0) / res + 1, 14); }
  for (let z = Math.ceil(z0 / 20) * 20; z < z1; z += 20) { g.fillRect(0, (z - z0) / res, 6, 1); g.fillText(z, 7, (z - z0) / res + 4); }
  return cv.toDataURL("image/png");
}
// ---- A* planner on the collision ledger (all areas loaded, all doors open). a = [x, z, y], b = [x, z]. Returns [[x, z, y], ...]
function labPlan(L, a, b, o = {}) {
  const g = o.g || 0.5, rH = o.rH || 0.45, pad = o.pad || 40;
  const bx = o.box || [Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad];
  const ni = Math.ceil((bx[2] - bx[0]) / g), nj = Math.ceil((bx[3] - bx[1]) / g);
  const X = (i) => bx[0] + i * g, Z = (j) => bx[1] + j * g;
  const fc = new Map(), bc = new Map();
  const yq = (y) => Math.round(y * 20);
  const F = (i, j, y) => { const k = (i * nj + j) * 1000 + yq(y) + 300; let v = fc.get(k); if (v === undefined) { v = L.floorAt(X(i), Z(j), y); fc.set(k, v); } return v; };
  const pen = (i, j, y) => { const k = (i * nj + j) * 1000 + yq(y) + 300; let v = bc.get(k); if (v === undefined) { v = L.blocked(X(i), Z(j), y, rH) ? -1 : L.blocked(X(i), Z(j), y, 0.9) ? 1.5 : L.blocked(X(i), Z(j), y, 1.4) ? 0.4 : 0; bc.set(k, v); } return v; };
  const si = Math.round((a[0] - bx[0]) / g), sj = Math.round((a[1] - bx[1]) / g), ti = Math.round((b[0] - bx[0]) / g), tj = Math.round((b[1] - bx[1]) / g);
  const y0 = L.floorAt(a[0], a[1], a[2] || 0);
  const key = (i, j, y) => (i * nj + j) * 1000 + yq(y) + 300;
  const open = [], gS = new Map(), par = new Map(), Y = new Map();
  const H = (i, j) => Math.hypot(i - ti, j - tj) * g;
  const push = (n) => { open.push(n); let c = open.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (open[p][0] <= open[c][0]) break; [open[p], open[c]] = [open[c], open[p]]; c = p; } };
  const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === c) break; [open[m], open[c]] = [open[c], open[m]]; c = m; } } return top; };
  const k0 = key(si, sj, y0); gS.set(k0, 0); Y.set(k0, [si, sj, y0]); push([H(si, sj), k0]);
  let n = 0, goal = null; const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (open.length && n < (o.max || 1500000)) {
    const [, k] = pop(); const [i, j, y] = Y.get(k); n++;
    if (i === ti && j === tj && (o.ty == null || Math.abs(y - o.ty) < 0.3)) { goal = k; break; }
    const gk = gS.get(k);
    for (const [di, dj] of D8) {
      const a2 = i + di, b2 = j + dj; if (a2 < 0 || b2 < 0 || a2 >= ni || b2 >= nj) continue;
      const y1 = F(a2, b2, y); if (y1 < y - 0.45) continue;
      const p = pen(a2, b2, y1); if (p < 0) continue;
      if (di && dj) { if (pen(i + di, j, F(i + di, j, y)) < 0 || pen(i, j + dj, F(i, j + dj, y)) < 0) continue; }
      const k2 = key(a2, b2, y1), c = gk + Math.hypot(di, dj) * g * (1 + p) + Math.abs(y1 - y) * 0.5;
      if (c < (gS.get(k2) ?? 1e18)) { gS.set(k2, c); par.set(k2, k); Y.set(k2, [a2, b2, y1]); push([c + H(a2, b2), k2]); }
    }
  }
  if (goal == null) return { fail: true, n, a, b };
  const pts = []; for (let k = goal; k != null; k = par.get(k)) { const [i, j, y] = Y.get(k); pts.push([X(i), Z(j), y]); }
  pts.reverse(); pts[0] = [a[0], a[1], y0]; pts[pts.length - 1] = [b[0], b[1], pts[pts.length - 1][2]];
  return { pts, n };
}
// segment check with the step rule, sampled every ds; returns stats + the y profile
function labSeg(L, p, q, y, R = 0.3, ds = 0.25) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(l / ds)), ys = []; let blk = 0, drop = 0, firstBad = null;
  for (let k = 1; k <= n; k++) {
    const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n, f = L.floorAt(x, z, y);
    if (f < y - 0.45) { drop++; firstBad = firstBad || [x, z, "drop", y, f]; }
    y = f; ys.push(+y.toFixed(3));
    if (L.blocked(x, z, y, R)) { blk++; firstBad = firstBad || [x, z, "blk", y]; }
  }
  return { n, blk, drop, y, ys, firstBad };
}
// string pulling: keep a node only where the straight line to a later one fails the clearance check
function labPull(L, pts, R = 0.45) {
  const out = [pts[0]]; let i = 0;
  while (i < pts.length - 1) {
    let j = Math.min(pts.length - 1, i + 160);
    for (; j > i + 1; j--) { const s = labSeg(L, pts[i], pts[j], pts[i][2], R, 0.2); if (!s.blk && !s.drop && Math.abs(s.y - pts[j][2]) < 0.05) break; }
    out.push(pts[j]); i = j;
  }
  return out;
}
