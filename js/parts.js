// Site components for v2 (our own code): ground, 须弥座 platforms (rectangles and rectilinear polygons such as the 三台),
// 垂带踏跺 with 御路, 礓礤 ramps, 汉白玉栏杆 (instanced 望柱 + 栏板), 宫墙, 午门城台 with arched tunnels, 内金水河 + bridges,
// 庑房 rows (one bay module instanced along each run), far-LOD massing. Every builder writes into a KIT.ctx ("K": shared
// materials with weathering + merged batches) and pushes AABB colliders [x0, y0, z0, x1, y1, z1] in page coordinates.
import { envMaterial } from "./env.js";
const THREE = window.THREE;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- collider helpers
export function boxC(out, x0, y0, z0, x1, y1, z1) { out.push([Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)]); }
// rotate a list of local boxes by a multiple of π/2 about Y and translate (kit colliders are axis-aligned in a building frame)
export function placeBoxes(list, X, Y, Z, rot) {
  const c = Math.round(Math.cos(rot)), s = Math.round(Math.sin(rot)), out = [];
  for (const b of list) {
    const xs = [], zs = [];
    for (const x of [b[0], b[3]]) for (const z of [b[2], b[5]]) { xs.push(X + x * c + z * s); zs.push(Z - x * s + z * c); }
    out.push([Math.min(...xs), Y + b[1], Math.min(...zs), Math.max(...xs), Y + b[4], Math.max(...zs)]);
  }
  return out;
}
export function pointInPoly(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
// rectilinear polygon → boxes (row strips merged), for colliders
export function polyBoxes(P, y0, y1, out) {
  const xs = [...new Set(P.map((p) => p[0]))].sort((a, b) => a - b), zs = [...new Set(P.map((p) => p[1]))].sort((a, b) => a - b);
  for (let j = 0; j < zs.length - 1; j++) {
    let run = null;
    for (let i = 0; i < xs.length - 1; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2, ins = pointInPoly(cx, cz, P);
      if (ins && !run) run = [xs[i], xs[i + 1]]; else if (ins) run[1] = xs[i + 1];
      else if (run) { boxC(out, run[0], y0, zs[j], run[1], y1, zs[j + 1]); run = null; }
    }
    if (run) boxC(out, run[0], y0, zs[j], run[1], y1, zs[j + 1]);
  }
}
// miter offset of a closed polygon (outward positive for a polygon with outward normals computed from the winding)
function offsetPoly(P, d) {
  const n = P.length; let area = 0;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  // 2026-12-16 fix: the sign was inverted (d > 0 moved the edges inward, so every rails.poly "inset" put the balustrade
  // 0.35 m OUTSIDE the platform edge, the 束腰 stood proud instead of recessed and the 阶条石 border hole was outside)
  const sgn = area > 0 ? 1 : -1;   // outward normal = sgn·(dz, −dx)
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]];
    const l1 = Math.hypot(...e1), l2 = Math.hypot(...e2);
    const n1 = [sgn * e1[1] / l1, -sgn * e1[0] / l1], n2 = [sgn * e2[1] / l2, -sgn * e2[0] / l2];
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const dot = mx * n1[0] + mz * n1[1];
    mx /= dot || 1; mz /= dot || 1;
    out.push([b[0] + mx * d, b[1] + mz * d]);
  }
  return out;
}

// ---------------------------------------------------------------- shared extra materials (per area ctx)
export function siteMaterials(K) {
  const M = K.M;
  if (M._site) return M;
  M._site = true;
  // 2026-12-17: 方砖墁地 (the kit's square floor-tile texture) on platform / 城台 tops; it was the running-bond wall brick, which read
  // as black brick once the 阶条石 border hole was fixed (the border used to cover the whole top)
  M.pave = envMaterial(new THREE.MeshStandardMaterial({ map: K.tex("floor_fangzhuan_d.jpg"), normalMap: K.tex("floor_fangzhuan_n.jpg", null, false), normalScale: new THREE.Vector2(0.6, 0.6), color: 0xe2ddd3, roughness: 0.9, envMapIntensity: 0.35, name: "v2_pave" }), "ground");
  M.paveStone = envMaterial(new THREE.MeshStandardMaterial({ map: K.tex("marble_white_d.jpg"), normalMap: K.tex("marble_white_n.jpg", null, false), color: 0xcfcbc2, roughness: 0.8, envMapIntensity: 0.35, name: "v2_pavestone" }), "ground");
  M.gq = envMaterial(new THREE.MeshStandardMaterial({ map: K.tex("gq_face_1k.jpg"), color: 0xffffff, roughness: 0.85, envMapIntensity: 0.35, name: "v2_gq" }), "wall");
  M.gqTop = envMaterial(new THREE.MeshStandardMaterial({ map: K.tex("gq_top_1k.jpg"), color: 0xffffff, roughness: 0.6, envMapIntensity: 0.25, name: "v2_gqtop" }), "tile");
  M.water = new THREE.MeshStandardMaterial({ color: 0x1d3a3a, roughness: 0.08, metalness: 0.0, envMapIntensity: 1.0, transparent: true, opacity: 0.92, name: "v2_water" });
  M.qing = K.mat({ color: new THREE.Color(0x284a86).convertSRGBToLinear(), roughness: 0.75, name: "v2_qing" });
  M.lv = K.mat({ color: new THREE.Color(0x2c7259).convertSRGBToLinear(), roughness: 0.75, name: "v2_lv" });
  M.channel = K.mat({ color: 0x5e5a52, roughness: 0.95, name: "v2_channel" });
  return M;
}

// ---------------------------------------------------------------- ground (rectangles, optional holes) at y
export function ground(K, rect, y, opts = {}) {
  const M = siteMaterials(K);
  const [x0, z0, x1, z1] = rect;
  const sh = new THREE.Shape([[x0, -z0], [x1, -z0], [x1, -z1], [x0, -z1]].map((p) => new THREE.Vector2(p[0], p[1])));
  for (const h of opts.holes || []) sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1]))));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  const s = opts.tile || 4.0;
  K.addGeo(opts.mat || M.pave, g, null, false, (p) => [p.x / s, p.z / s]); g.dispose();
}

// ---------------------------------------------------------------- 须弥座 platform on a rectilinear polygon
// bands (from the bottom, fractions of h): 圭角 / 下枋 / 下枭 / 束腰 / 上枭 / 上枋, insets in metres
const XMZ = [[0.00, 0.10, 0.06], [0.10, 0.26, 0.0], [0.26, 0.34, -0.10], [0.34, 0.62, -0.18], [0.62, 0.72, -0.10], [0.72, 1.0, 0.0]];
export function platform(K, P, y0, y1, opts = {}) {
  const M = siteMaterials(K), h = y1 - y0, simple = opts.simple || h < 0.8;
  const bands = simple ? [[0, 1, 0]] : XMZ;
  for (const [a, b, inset] of bands) {
    const Q = offsetPoly(P, inset);
    const ya = y0 + a * h, yb = y0 + b * h;
    const pos = [], nor = [], uv = [];
    for (let i = 0; i < Q.length; i++) {
      const p = Q[i], q = Q[(i + 1) % Q.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const nP = P[i], nQ = P[(i + 1) % P.length];
      // outward normal from the base polygon edge
      const c = offsetPoly([nP, nQ, [nQ[0] + (nQ[1] - nP[1]), nQ[1] - (nQ[0] - nP[0])]], 0);
      const ex = q[0] - p[0], ez = q[1] - p[1];
      let nx = ez / L, nz = -ex / L;
      // decide outward: test a point slightly along the normal
      const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      if (pointInPoly(mx + nx * 0.5, mz + nz * 0.5, P)) { nx = -nx; nz = -nz; }
      void c;
      const A = [p[0], ya, p[1]], B = [q[0], ya, q[1]], C = [q[0], yb, q[1]], D = [p[0], yb, p[1]];
      // winding from the actual triangle normal of A, B, C vs the outward normal (the old sign test faced some bands inward)
      const wx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), wz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      const order = wx * nx + wz * nz > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C];
      for (const v of order) { pos.push(...v); nor.push(nx, 0, nz); }
      const u0 = 0, u1 = L / 2.8, v0 = ya / 1.0, v1 = yb / 1.0;
      const uvs = { A: [u0, v0], B: [u1, v0], C: [u1, v1], D: [u0, v1] };
      for (const v of order) uv.push(...(v === A ? uvs.A : v === B ? uvs.B : v === C ? uvs.C : uvs.D));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    K.addGeo(opts.sideMat || K.M.step || M.marble, g, null, false); g.dispose();
    // ledge tops where a band steps out over the one above (a band wider than the next)
  }
  // top surface
  const sh = new THREE.Shape(P.map((p) => new THREE.Vector2(p[0], -p[1])));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y1, 0);
  K.addGeo(opts.topMat || M.pave, g, null, false, (p) => [p.x / (opts.tile || 3.2), p.z / (opts.tile || 3.2)]); g.dispose();
  // 阶条石 border on top
  if (!opts.noBorder) {
    const Q = offsetPoly(P, -0.45);
    const shb = new THREE.Shape(P.map((p) => new THREE.Vector2(p[0], -p[1]))); shb.holes.push(new THREE.Path(Q.map((p) => new THREE.Vector2(p[0], -p[1]))));
    const gb = new THREE.ShapeGeometry(shb); gb.rotateX(-Math.PI / 2); gb.translate(0, y1 + 0.006, 0);
    K.addGeo(M.paveStone, gb, null, false, (p) => [p.x / 2, p.z / 2]); gb.dispose();
  }
  if (opts.colliders) polyBoxes(P, y0, y1, opts.colliders);
}
// flip triangles of a convex solid (flat position array) so every face points away from the solid's centroid
export function orientConvex(pos) {
  let cx = 0, cy = 0, cz = 0; const N = pos.length / 3;
  for (let i = 0; i < pos.length; i += 3) { cx += pos[i] / N; cy += pos[i + 1] / N; cz += pos[i + 2] / N; }
  for (let i = 0; i < pos.length; i += 9) {
    const ax = pos[i], ay = pos[i + 1], az = pos[i + 2], ux = pos[i + 3] - ax, uy = pos[i + 4] - ay, uz = pos[i + 5] - az, vx = pos[i + 6] - ax, vy = pos[i + 7] - ay, vz = pos[i + 8] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const mx = (ax + pos[i + 3] + pos[i + 6]) / 3 - cx, my = (ay + pos[i + 4] + pos[i + 7]) / 3 - cy, mz = (az + pos[i + 5] + pos[i + 8]) / 3 - cz;
    if (nx * mx + ny * my + nz * mz < 0) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
  }
  return pos;
}
// dressed-stone UVs for K.M.step on boxes / walls (1.4 m slabs, 0.5 m courses): tops in plan, sides along the face
export const stoneUV = (p, n) => Math.abs(n.y) > 0.5 ? [p.x / 2.8, p.z / 2.8] : [(Math.abs(n.x) > Math.abs(n.z) ? p.z : p.x) / 2.8, p.y / 1.0];
export const rectPoly = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// ---------------------------------------------------------------- dressed-stone UVs (K.M.step: 1 texture unit = 2 slabs × 2 courses)
// LOC(p) → [u across the flight, v outward]; tread: one course per tread (1.4 m slabs, staggered); riser: one course per rise;
// side faces (象眼 / 垂带 sides): 0.5 m courses along the flight
function stepUV(LOC, i, v0, tread, yTop, rise) {
  return (p, n) => {
    const q = LOC(p), ny = Math.abs(n.y);
    if (ny > 0.5) return [q[0] / 2.8 + (i % 2) * 0.25, 0.5 * (q[1] - v0) / tread + (i % 2) * 0.5];
    const nh = Math.hypot(n.x, n.z) || 1, along = Math.abs(q[1] - LOC({ x: p.x + n.x / nh, y: 0, z: p.z + n.z / nh })[1]);   // |n · out|
    if (along < 0.5) return [q[1] / 2.4, p.y / 1.0];
    return [q[0] / 2.8 + (i % 2) * 0.25, 0.5 * (p.y - (yTop - rise)) / rise + (i % 2) * 0.5];
  };
}
function chuidaiUV(LOC, run, y0, y1) {
  const len = Math.hypot(run, y1 - y0);
  return (p, n) => {
    const q = LOC(p), nh = Math.hypot(n.x, n.z);
    if (nh > 0.5) { const qa = LOC({ x: p.x + n.x / nh, y: 0, z: p.z + n.z / nh }); if (Math.abs(qa[0] - q[0]) > 0.5) return [q[1] / 2.4, p.y / 1.0]; return [q[0] / 1.1, p.y / 1.0]; }
    return [q[0] / 1.1, (1 - q[1] / run) * len / 2.6];
  };
}

// ---------------------------------------------------------------- 垂带踏跺 (+ 御路) from (hx, hz) on an edge, going out along (ox, oz)
export function stair(K, st, cols) {
  const M = siteMaterials(K);
  const { head, out, w, y0, y1 } = st;
  const n = st.n || Math.max(2, Math.round((y1 - y0) / 0.16)), rise = (y1 - y0) / n, tread = st.tread || 0.35, run = n * tread;
  const [ox, oz] = out, ux = -oz, uz = ox;   // u across the flight
  const P = (u, v, y) => [head[0] + ux * u + ox * v, y, head[1] + uz * u + oz * v];
  const bx = (m, u0, u1, v0, v1, ya, yb, uvs) => { const a = P(u0, v0, ya), b = P(u1, v1, yb); K.box(m, a[0], a[1], a[2], b[0], b[1], b[2], false, uvs || K.boxUV(1.5)); };
  const hw = w / 2, cw = st.cw != null ? st.cw : 0.55, yl = st.yulu || 0;
  // 2026-12-16: dressed stone (K.M.step, joints) with one slab course per tread / riser instead of the plain marble at 1.5 m
  const LOC = (p) => { const dx = p.x - head[0], dz = p.z - head[1]; return [dx * ux + dz * uz, dx * ox + dz * oz]; };
  const SM = K.M.step || M.marble;
  for (let i = 0; i < n; i++) {
    const y = y1 - i * rise, v0 = i * tread, v1 = (i + 1) * tread + 0.02;   // step i from the top
    const uvS = stepUV(LOC, i, v0, tread, y - rise, rise);
    if (yl) { bx(SM, -hw, -yl / 2, v0, v1, y0, y - rise, uvS); bx(SM, yl / 2, hw, v0, v1, y0, y - rise, uvS); }
    else bx(SM, -hw, hw, v0, v1, y0, y - rise, uvS);
    if (cols) {
      const a = P(-hw - cw, v0, 0), b = P(hw + cw, v0 + tread, 0);
      boxC(cols, a[0], y0, a[2], b[0], y - rise, b[2]);
    }
  }
  if (yl) {   // 御路 slab: sloped relief plane, solid wedge under it
    const len = Math.hypot(run, y1 - y0), g = new THREE.PlaneGeometry(yl, len);
    const ang = Math.atan2(y1 - y0, run);
    const mt = new THREE.Matrix4().makeRotationY(Math.atan2(ox, oz)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + ang));
    const c = P(0, run / 2, (y0 + y1) / 2 + 0.03); mt.setPosition(c[0], c[1], c[2]);
    K.addGeo(M.yulu, g, mt, false, (p, nn, u, v) => [u, (v * len) / yl]); g.dispose();
    // wedge (two triangles each side + base) approximated by stacked boxes under the slab
    for (let i = 0; i < n; i++) { const y = y1 - (i + 1) * rise; bx(SM, -yl / 2 + 0.01, yl / 2 - 0.01, i * tread, (i + 1) * tread, y0, y, stepUV(LOC, i, i * tread, tread, y, rise)); }
  }
  for (const s of [-1, 1]) {   // 垂带
    const u0 = s * hw, u1 = s * (hw + cw);
    const A = (u, v, y) => P(u, v, y);
    // solid prism down to the ground (象眼 closed: it was a hollow sloped slab, dark underneath when seen from the side)
    const vtx = [A(u0, run, y0), A(u1, run, y0), A(u0, 0, y1), A(u1, 0, y1), A(u0, 0, y1 + 0.02), A(u1, 0, y1 + 0.02), A(u0, run, y0 + 0.22), A(u1, run, y0 + 0.22), A(u0, 0, y0), A(u1, 0, y0)];
    const faces = [[6, 7, 4], [4, 7, 5], [0, 8, 1], [1, 8, 9], [0, 6, 8], [8, 6, 4], [8, 4, 2], [1, 9, 7], [9, 3, 7], [7, 3, 5], [0, 1, 6], [6, 1, 7], [8, 2, 9], [9, 2, 3]];
    const pos = []; for (const f of faces) for (const k of f) pos.push(...vtx[k]);
    orientConvex(pos);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    K.addGeo(SM, g, null, false, chuidaiUV(LOC, run, y0, y1)); g.dispose();
  }
  return { run, n, rise };
}
// 礓礤 ramp (sloped stone with ribs), as a solid wedge; collider as small steps
export function ramp(K, st, cols) {
  const M = siteMaterials(K);
  const { head, out, w, y0, y1 } = st, run = st.run;
  const [ox, oz] = out, ux = -oz, uz = ox, hw = w / 2;
  const P = (u, v, y) => [head[0] + ux * u + ox * v, y, head[1] + uz * u + oz * v];
  const vtx = [P(-hw, run, y0), P(hw, run, y0), P(-hw, 0, y1), P(hw, 0, y1), P(-hw, 0, y0), P(hw, 0, y0)];
  const faces = [[0, 1, 2], [2, 1, 3], [0, 2, 4], [1, 5, 3], [4, 2, 3], [4, 3, 5], [0, 4, 1], [1, 4, 5]];
  const pos = []; for (const f of faces) for (const k of f) pos.push(...vtx[k]);
  orientConvex(pos);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  // dressed stone: slope = slabs across, courses (礓礤 ribs) every ~0.25 m along; sides = 0.5 m courses along the run
  const LOC = (p) => { const dx = p.x - head[0], dz = p.z - head[1]; return [dx * ux + dz * uz, dx * ox + dz * oz]; };
  const slen = Math.hypot(run, y1 - y0);
  K.addGeo(K.M.step || M.paveStone, g, null, false, (p, n) => { const q = LOC(p); if (n.y > 0.3) return [q[0] / 2.8, (q[1] / run) * slen / 0.5]; const nu = Math.abs(n.x * ux + n.z * uz); return nu > 0.5 ? [q[1] / 2.8, p.y / 1.0] : [q[0] / 2.8, p.y / 1.0]; }); g.dispose();
  if (cols) { const N = Math.ceil(run / 0.25); for (let i = 0; i < N; i++) { const v0 = i * run / N, v1 = (i + 1) * run / N, y = y1 - (y1 - y0) * (i / N); const a = P(-hw, v0, 0), b = P(hw, v1, 0); boxC(cols, a[0], y0, a[2], b[0], y, b[2]); } }
}

// instanced LOD by 40 m chunks (2026-12-26 帧率修复: 盘龙望柱头 2268 面/根 x 全城数千根 = 数百万面, 手机掉到 19 帧;
// 近处 (<45 m 到块中心) 用精细版, 远处用简版轮廓, 哨兵网格每帧按相机距离切换; 不投阴影省 shadow pass)
export function instLOD(K, geoD, geoS, mat, mats, dist = 45) {
  if (!mats.length) return;
  const chunks = new Map();
  for (const m of mats) {
    const e = m.elements, key = Math.floor(e[12] / 40) + "," + Math.floor(e[14] / 40);
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key).push(m);
  }
  const pairs = [];
  for (const list of chunks.values()) {
    let cx = 0, cz = 0;
    for (const m of list) { cx += m.elements[12]; cz += m.elements[14]; }
    const d = K.inst(geoD, mat, list, { far: true }), sm = K.inst(geoS, mat, list, { far: true });
    d.visible = false;
    pairs.push({ d, sm, cx: cx / list.length, cz: cz / list.length });
  }
  const sentinel = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
  sentinel.frustumCulled = false; sentinel.name = "instLOD";
  sentinel.onBeforeRender = (r, sc, cam) => {
    for (const q of pairs) {
      const near = Math.hypot(cam.position.x - q.cx, cam.position.z - q.cz) < dist;
      q.d.visible = near; q.sm.visible = !near;
    }
  };
  K.group.add(sentinel);
}

// ---------------------------------------------------------------- 汉白玉栏杆: instanced 望柱 and 栏板 along polylines
export class Rails {
  constructor(K) {
    this.K = K; this.posts = []; this.panels = [];
    const M = siteMaterials(K);
    // 望柱: shaft + 云龙望柱头 (盘龙: coiled body, raised dragon head facing +x along the rail, horns/mane/whiskers; 2026-12-25 Muse)
    const shaft = new THREE.BoxGeometry(0.24, 1.20, 0.24); shaft.translate(0, 0.52, 0);   // foot 8 cm below the surface (seated)
    const neck = new THREE.BoxGeometry(0.27, 0.06, 0.27); neck.translate(0, 1.15, 0);
    const hp = [shaft, neck];
    const ell = (x, y, z, rx, ry, rz) => { const g = new THREE.SphereGeometry(1, 7, 5); g.scale(rx, ry, rz); g.translate(x, y, z); hp.push(g); };
    const cone = (x, y, z, r, len, rz2, rx2 = 0) => { const g = new THREE.CylinderGeometry(0.001, r, len, 5); if (rx2) g.rotateX(rx2); g.rotateZ(rz2); g.translate(x, y, z); hp.push(g); };
    const tor = (x, y, z, R, r, arc, rx2, rz2) => { const g = new THREE.TorusGeometry(R, r, 5, 12, arc); g.rotateX(rx2); g.rotateZ(rz2); g.translate(x, y, z); hp.push(g); };
    tor(0, 1.24, 0, 0.105, 0.045, Math.PI * 2, Math.PI / 2, 0);            // 盘绕龙身下圈
    tor(0.01, 1.33, 0, 0.085, 0.040, Math.PI * 1.7, Math.PI / 2, 0.6);     // 上圈
    cone(-0.13, 1.30, 0, 0.035, 0.16, 1.15);                               // 尾尖上翘
    ell(0.07, 1.42, 0, 0.085, 0.075, 0.070);                               // 龙首
    ell(0.145, 1.395, 0, 0.060, 0.042, 0.052);                             // 吻
    ell(0.13, 1.345, 0, 0.050, 0.028, 0.045);                              // 下颌(张口)
    ell(0.185, 1.425, 0, 0.030, 0.026, 0.034);                             // 鼻
    for (const sz of [-1, 1]) {
      ell(0.105, 1.465, sz * 0.048, 0.026, 0.026, 0.022);                  // 眼
      cone(0.015, 1.52, sz * 0.045, 0.020, 0.13, 0.85, sz * 0.35);         // 角后掠
      cone(-0.015, 1.47, sz * 0.075, 0.016, 0.09, 1.25, sz * 0.5);         // 耳鳍
      cone(0.19, 1.36, sz * 0.055, 0.007, 0.13, 1.85, sz * 0.55);          // 须
      cone(0.175, 1.375, sz * 0.030, 0.011, 0.045, Math.PI);               // 獠牙
      ell(0.10, 1.30, sz * 0.10, 0.035, 0.030, 0.030);                     // 前爪盘柱
    }
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ell(0.02 + Math.cos(a) * 0.075, 1.44 + Math.sin(a) * 0.065, Math.sin(a * 2) * 0.055, 0.030, 0.030, 0.028); } // 鬃卷
    cone(0.05, 1.53, 0, 0.018, 0.09, 0.35);                                // 额顶鬃尖
    this.gPost = K.mergeGeos(hp); hp.forEach((g) => g.dispose());
    // 远版望柱: 柱身 + 盘圈 + 龙首轮廓 (~180 面, 45 m 外看不出差别)
    const sp = [];
    const sbox = (sx, sy, sz, y) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(0, y, 0); sp.push(g); };
    sbox(0.24, 1.20, 0.24, 0.52); sbox(0.27, 0.06, 0.27, 1.15);
    const coil = new THREE.TorusGeometry(0.10, 0.045, 4, 10, Math.PI * 2); coil.rotateX(Math.PI / 2); coil.translate(0, 1.27, 0); sp.push(coil);
    const shead = new THREE.SphereGeometry(1, 6, 4); shead.scale(0.09, 0.09, 0.075); shead.translate(0.05, 1.42, 0); sp.push(shead);
    this.gPostSimple = K.mergeGeos(sp); sp.forEach((g) => g.dispose());
    // 栏板 for a unit length (x 0..1): 地栿, 华板 with a recessed 盒子, 寻杖 bar on 净瓶 — scaled in x per panel
    const parts = [];
    const b = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); parts.push(g); };
    b(0, -0.08, -0.14, 1, 0.12, 0.14);          // 地栿 (8 cm below the surface: no floating edge on curved / sloped seats)
    b(0, 0.12, -0.07, 1, 0.48, 0.07);           // 华板
    b(0.08, 0.18, -0.085, 0.92, 0.42, 0.085);   // 盒子 panel face (slightly proud)
    b(0, 0.48, -0.06, 1, 0.56, 0.06);           // 禅杖 band
    for (const x of [0.28, 0.72]) b(x - 0.04, 0.56, -0.05, x + 0.04, 0.80, 0.05);   // 净瓶
    b(0, 0.80, -0.065, 1, 0.92, 0.065);         // 寻杖
    this.gPanel = K.mergeGeos(parts);
    this.mat = M.marble;
  }
  // line from a to b (xz) at height y; posts every ~spacing, panels between; gaps: list of [t0, t1] (metres along the line) left open
  line(a, b, y, spacing = 1.75, cols, opts = {}) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, rot = Math.atan2(-uz, ux);
    const yAt = opts.yAt || (() => y);
    const segs = []; let t = 0; const gaps = (opts.gaps || []).slice().sort((p, q) => p[0] - q[0]);
    for (const [g0, g1] of gaps) { if (g0 > t) segs.push([t, Math.min(g0, L)]); t = Math.max(t, g1); }
    if (t < L) segs.push([t, L]);
    for (const [s0, s1] of segs) {
      const len = s1 - s0; if (len < 0.4) continue;
      const n = Math.max(1, Math.round(len / spacing)), d = len / n;
      for (let i = 0; i <= n; i++) {
        const s = s0 + i * d, x = a[0] + ux * s, z = a[1] + uz * s;
        this.posts.push(new THREE.Matrix4().makeRotationY(rot).setPosition(x, yAt(s, x, z), z));
        if (i < n) {
          const s2 = s + 0.07, x2 = a[0] + ux * s2, z2 = a[1] + uz * s2, y2 = yAt(s + d / 2, x2, z2);
          const m = new THREE.Matrix4().makeRotationY(rot);
          const yA = yAt(s, x, z), yB = yAt(s + d, x + ux * d, z + uz * d), slope = Math.atan2(yB - yA, d);
          if (Math.abs(slope) > 1e-3) m.multiply(new THREE.Matrix4().makeRotationZ(slope));
          m.multiply(new THREE.Matrix4().makeScale((d - 0.14) / Math.cos(slope), 1, 1));   // 5 cm into each post
          m.setPosition(x2, yA + (yB - yA) * (0.07 / d), z2); void y2;
          this.panels.push(m);
        }
      }
      if (cols) {   // one thin box per straight run (sloped runs: per post interval)
        const x0 = a[0] + ux * s0, z0 = a[1] + uz * s0, x1 = a[0] + ux * s1, z1 = a[1] + uz * s1, r = 0.16;
        if (!opts.yAt) boxC(cols, Math.min(x0, x1) - r, y, Math.min(z0, z1) - r, Math.max(x0, x1) + r, y + 1.1, Math.max(z0, z1) + r);
        else for (let i = 0; i < n; i++) { const sA = s0 + i * d, xa = a[0] + ux * sA, za = a[1] + uz * sA, xb = xa + ux * d, zb = za + uz * d, ya = Math.min(yAt(sA, xa, za), yAt(sA + d, xb, zb)); boxC(cols, Math.min(xa, xb) - r, ya, Math.min(za, zb) - r, Math.max(xa, xb) + r, ya + 1.1 + Math.abs(yAt(sA + d, xb, zb) - yAt(sA, xa, za)), Math.max(za, zb) + r); }
      }
    }
  }
  // closed polygon edge rails, inset from the edge by `inset`, with gaps where stair heads cut the edge
  poly(P, y, inset, stairs, cols) {
    const Q = offsetPoly(P, -inset);
    for (let i = 0; i < Q.length; i++) {
      const a = Q[i], b = Q[(i + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, gaps = [];
      for (const st of stairs || []) {
        // a stair head on this edge: its centre projects onto the segment and lies on the line (within 1 m)
        const dx = st.head[0] - a[0], dz = st.head[1] - a[1], t = dx * ux + dz * uz, off = Math.abs(dx * uz - dz * ux);
        if (off < inset + 1.0 && t > -1 && t < L + 1) gaps.push([t - st.w / 2 - 0.6, t + st.w / 2 + 0.6]);
      }
      this.line(a, b, y, 1.75, cols, { gaps });
    }
  }
  flush() {
    const K = this.K;
    instLOD(K, this.gPost, this.gPostSimple, this.mat, this.posts);
    if (this.panels.length) K.inst(this.gPanel, this.mat, this.panels, { cast: true, far: true });
    this.posts = []; this.panels = [];
  }
}

// ---------------------------------------------------------------- 宫墙: red wall with 下碱 (in the texture), yellow-glazed coping
export function gongqiang(K, a, b, opts, cols) {
  const M = siteMaterials(K);
  const H = opts.h || 7.0, T = opts.t || 1.6, y0 = opts.y0 || 0;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return;
  const rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
  const body = H - 0.9;
  // body: u along the wall (texture repeat by height, the texture's own aspect is 1:1 for the full face), v = 0…1 bottom → top
  const g = new THREE.BoxGeometry(L, body, T); const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition(cx, y0 + body / 2, cz);
  K.addGeo(M.gq, g, mt, false, (p, n, u, v) => {
    if (Math.abs(n.y) > 0.5) return [0.5, 0.5];
    const along = (p.x - cx) * Math.cos(rot) - (p.z - cz) * Math.sin(rot), across = (p.x - cx) * Math.sin(rot) + (p.z - cz) * Math.cos(rot);
    const s = Math.abs(n.x * Math.cos(rot) - n.z * Math.sin(rot)) > 0.5 ? across : along;
    return [s / body, (p.y - y0) / body];
  }); g.dispose();
  // coping: two glazed slopes + ridge
  const yc = y0 + body, ov = 0.35, rise = 0.55;
  for (const s of [-1, 1]) {
    const w = T / 2 + ov, sl = Math.hypot(w, rise), gp = new THREE.PlaneGeometry(L + 0.2, sl);
    const m = new THREE.Matrix4().makeRotationY(rot).multiply(new THREE.Matrix4().makeTranslation(0, yc + rise / 2 + 0.25, s * w / 2)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + s * Math.atan2(rise, w) * -1 + (s < 0 ? Math.PI : 0)));
    m.premultiply(new THREE.Matrix4().makeTranslation(cx, 0, cz));
    K.addGeo(M.gqTop, gp, m, false, (p, n, u, v) => [u * (L + 0.2) / 2.0, v]); gp.dispose();
  }
  K.boxR(M.glaze, cx, yc + 0.12, cz, L + 0.2, 0.25, T + 2 * ov - 0.1, rot, false);   // 檐 under the slopes (closes the underside)
  K.boxR(M.glaze, cx, yc + 0.25 + rise + 0.12, cz, L + 0.25, 0.26, 0.34, rot, false);  // ridge
  if (cols) {
    const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot)), hx = (L * c + T * s) / 2, hz = (L * s + T * c) / 2;
    boxC(cols, cx - hx, y0, cz - hz, cx + hx, y0 + H, cz + hz);
  }
}

// ---------------------------------------------------------------- 午门 城台 (U plan, 12 m, three arched tunnels through the front block)
// 故宫学刊 2013: 城台长 127.27 m, 中段进深 36.80 m; 曹璞琳等 2022: 南北 115 m; dpm: 墩台高 12.00 m; centre gate 8.82 × 5.52, side
// gates 8.38 × 5.04 (user's figures, 2026-11-26). Wings 22.5 m wide (OSM estimate). 掖门 not modelled (walls closed there).
export const WM = { XO: 63.635, XI: 41.135, ZN: -38, ZC: -1.2, ZE: 77.0, H: 12, gates: [{ c: 0, w: 5.52, h: 8.82 }, { c: -12.0, w: 5.04, h: 8.38 }, { c: 12.0, w: 5.04, h: 8.38 }] };
export function chengtai(K, cols) {
  const M = siteMaterials(K);
  const arch = (path, g) => { const r = g.w / 2, sp = g.h - r; path.moveTo(g.c - r, 0.0); path.lineTo(g.c + r, 0.0); path.lineTo(g.c + r, sp); path.absarc(g.c, sp, r, 0, Math.PI, false); path.lineTo(g.c - r, 0.0); };
  // front block: x ±XO, y 0…12, extruded from z ZN to ZC, with the tunnels as holes
  const sh = new THREE.Shape(); sh.moveTo(-WM.XO, 0); sh.lineTo(WM.XO, 0); sh.lineTo(WM.XO, WM.H); sh.lineTo(-WM.XO, WM.H); sh.lineTo(-WM.XO, 0);
  // holes must not touch the outline: start the tunnel holes 1 mm above the ground and close them with the floor strip
  for (const g of WM.gates) { const p = new THREE.Path(); const r = g.w / 2, sp = g.h - r; p.moveTo(g.c - r, 0.001); p.lineTo(g.c - r, sp); p.absarc(g.c, sp, r, Math.PI, 0, true); p.lineTo(g.c + r, 0.001); p.lineTo(g.c - r, 0.001); sh.holes.push(p); }
  void arch;
  const D = WM.ZC - WM.ZN, eg = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 14 });
  eg.translate(0, 0, WM.ZN);
  {
    const eg2 = eg.toNonIndexed(), P = eg2.attributes.position, keepIn = [], keepOut = [];
    const inTunnel = (x, y, z) => z > WM.ZN + 0.01 && z < WM.ZC - 0.01 && WM.gates.some((g) => Math.abs(x - g.c) <= g.w / 2 + 0.02 && y <= g.h + 0.02);
    for (let i = 0; i < P.count; i += 3) {
      let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += P.getX(i + k) / 3; cy += P.getY(i + k) / 3; cz += P.getZ(i + k) / 3; }
      (inTunnel(cx, cy, cz) ? keepIn : keepOut).push(i);
    }
    const sub = (list) => { const g = new THREE.BufferGeometry(), pos = [], nor = []; const N = eg2.attributes.normal;
      for (const i of list) for (let k = 0; k < 3; k++) { pos.push(P.getX(i + k), P.getY(i + k), P.getZ(i + k)); nor.push(N.getX(i + k), N.getY(i + k), N.getZ(i + k)); }
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2)); return g; };
    if (!M.tunnel) M.tunnel = K.mat({ map: K.tex("wall_gq_d.jpg"), color: 0x5a5450, roughness: 0.9, envMapIntensity: 0.12, name: "v2_tunnel" });
    K.addGeo(M.wall, sub(keepOut), null, false, K.boxUV(2.4)); K.addGeo(M.tunnel, sub(keepIn), null, false, K.boxUV(2.4)); eg2.dispose();
  }
  eg.dispose();
  // wings (solid)
  for (const s of [-1, 1]) K.box(M.wall, s * WM.XI, 0, WM.ZC, s * WM.XO, WM.H, WM.ZE, false, K.boxUV(2.4));
  // 须弥座 band 1.5 m round the foot (outset 0.15), broken at the tunnel mouths
  const band = (x0, z0, x1, z1) => K.box(K.M.step || M.marble, x0, 0, z0, x1, 1.5, z1, false, stoneUV);
  const cuts = WM.gates.map((g) => [g.c - g.w / 2, g.c + g.w / 2]).sort((a, b) => a[0] - b[0]);
  for (const zf of [WM.ZN - 0.15]) { let x = -WM.XO - 0.15; for (const [a, b] of cuts) { band(x, zf, a, zf + 0.15); x = b; } band(x, zf, WM.XO + 0.15, zf + 0.15); }
  { let x = -WM.XI + 0.15; for (const [a, b] of cuts) { band(x, WM.ZC, a, WM.ZC + 0.15); x = b; } band(x, WM.ZC, WM.XI - 0.15, WM.ZC + 0.15); }
  for (const s of [-1, 1]) {
    band(s * (WM.XO + 0.15), WM.ZN - 0.15, s * WM.XO, WM.ZE + 0.15);
    band(s * WM.XI, WM.ZC, s * (WM.XI - 0.15), WM.ZE + 0.15);
    band(s * WM.XI, WM.ZE, s * (WM.XO + 0.15), WM.ZE + 0.15);
  }
  // top paving + tunnel floors
  K.box(M.pave, -WM.XO + 0.02, WM.H, WM.ZN + 0.02, WM.XO - 0.02, WM.H + 0.03, WM.ZC - 0.02, false, K.boxUV(3.2));
  for (const s of [-1, 1]) K.box(M.pave, s * (WM.XI + 0.02), WM.H, WM.ZC - 0.02, s * (WM.XO - 0.02), WM.H + 0.03, WM.ZE - 0.02, false, K.boxUV(3.2));
  for (const g of WM.gates) K.box(M.paveStone, g.c - g.w / 2, -0.02, WM.ZN, g.c + g.w / 2, 0.01, WM.ZC, false, K.boxUV(2));
  // studded doors stand open against the tunnel walls (both leaves folded back at the north mouth)
  if (cols) {
    const BX = (x0, x1, z0, z1) => boxC(cols, x0, 0, z0, x1, WM.H + 0.03, z1);
    let x = -WM.XO; for (const [a, b] of cuts) { BX(x, a, WM.ZN, WM.ZC); x = b; } BX(x, WM.XO, WM.ZN, WM.ZC);
    for (const s of [-1, 1]) BX(Math.min(s * WM.XI, s * WM.XO), Math.max(s * WM.XI, s * WM.XO), WM.ZC, WM.ZE);
    // vault: strips across each tunnel, solid from the arch up to the top (head clearance)
    for (const g of WM.gates) { const r = g.w / 2, sp = g.h - r, N = 10; for (let i = 0; i < N; i++) { const a = g.c - r + (2 * r * i) / N, b = a + (2 * r) / N, m = Math.max(Math.abs(a - g.c), Math.abs(b - g.c)); const y = sp + Math.sqrt(Math.max(0, r * r - m * m)); boxC(cols, a, y, WM.ZN, b, WM.H + 0.03, WM.ZC); } }
  }
}

// ---------------------------------------------------------------- 庑房 / 明廊 rows: one bay module, instanced along the run
// module frame: bay along x 0…W0 (scaled per run), front = +z, floor y 0. variant "wu" (庑房: front 廊, 槛窗 front wall, back wall)
// or "lang" (明廊: open both sides). 硬山 roof with 举架 (est.), 筒瓦 rows, closed soffit, 廊 ceiling.
const W0 = 4.8;
function bayModule(K, v) {
  const M = siteMaterials(K), parts = new Map();
  const add = (m, g) => { if (!parts.has(m)) parts.set(m, []); parts.get(m).push(g); };
  const B = (m, x0, y0, z0, x1, y1, z1, uvs) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (uvs) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const q = uvs(V3(p.getX(i), p.getY(i), p.getZ(i)), V3(n.getX(i), n.getY(i), n.getZ(i))); uv.setXY(i, q[0], q[1]); } }
    add(m, g);
  };
  const D = v.depth, hz = D / 2, colH = v.colH, lang = v.lang || 0, O = v.eave || 1.3;
  const yB = colH, beamH = 0.42;
  // 额枋 front (and back for lang): qing / lv bands as 旋子彩画 stand-ins
  for (const z of v.open ? [hz, -hz] : [hz]) {
    B(M.qing, 0, yB - beamH, z - 0.18, W0, yB - beamH / 2, z + 0.18);
    B(M.lv, 0, yB - beamH / 2, z - 0.18, W0, yB, z + 0.18);
  }
  // front wall line: 槛墙 (brick) + 槛窗 lattice + 横披 (wu)
  if (!v.open) {
    const zf = hz - lang, kq = 0.95;
    B(M.brick, 0.2, 0, zf - 0.28, W0 - 0.2, kq, zf + 0.28, K.boxUV(1.2));
    B(M.marble, 0.15, kq, zf - 0.32, W0 - 0.15, kq + 0.08, zf + 0.32, K.boxUV(2));
    const top = yB - beamH - 0.05;
    const gp = new THREE.PlaneGeometry(W0 - 0.5, top - kq - 0.25); gp.translate(W0 / 2, (kq + 0.15 + top - 0.1) / 2, zf + 0.06);
    const uv = gp.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (W0 - 0.5) / 0.6, uv.getY(i) * (top - kq - 0.25) / 0.6);
    add(M.sanjiao, gp);
    B(M.lacquer, 0.15, kq + 0.08, zf - 0.05, 0.3, top, zf + 0.05); B(M.lacquer, W0 - 0.3, kq + 0.08, zf - 0.05, W0 - 0.15, top, zf + 0.05);
    B(M.lacquer, 0.15, top - 0.12, zf - 0.06, W0 - 0.15, top, zf + 0.06);
    B(M.board, 0, top, zf - 0.1, W0, colH + 0.6, zf + 0.1);   // 走马板 up to the ceiling
    // back wall (宫墙 texture body)
    B(M.wall, 0, 0, -hz - 0.5, W0, colH + 0.5, -hz + 0.5, K.boxUV(2.4));
    // dark interior between front wall and back wall
    B(M.dark, 0.02, 0.02, -hz + 0.5, W0 - 0.02, colH + 0.55, zf - 0.3);
  }
  // 廊 ceiling / full ceiling (dark red boards) closes the inside of the roof
  const ceilY = colH + 0.6;
  B(M.soffit, 0, ceilY, v.open ? -hz - 0.2 : hz - lang - 0.1, W0, ceilY + 0.06, hz + 0.25);
  // roof: 硬山 two slopes, 举架 0.5 at the eave → 0.75 at the ridge (est.)
  const ridgeY = ceilY + 0.35 + hz * 0.62, NR = 12, tileP = W0 / NR;
  const prof = []; const NP = 9;
  for (let i = 0; i <= NP; i++) { const t = i / NP, d = -O + (hz + O) * t; const y = ceilY + 0.35 + (d < 0 ? 0.42 * d : hz * 0.62 * Math.pow(d / hz, 1.35)); prof.push([d, y]); }
  for (const s of [1, -1]) {
    // board (tile bed) as a grid: rows along x, profile across z
    const pos = [], uv = [], idx = [];
    const zc = (d) => s * (hz - d);
    for (let i = 0; i <= NP; i++) for (let j = 0; j <= 1; j++) { const [d, y] = prof[i]; pos.push(j * W0, y, zc(d)); uv.push(j * W0 / 0.8, i * 0.6); }
    for (let i = 0; i < NP; i++) { const a = i * 2, b = a + 1, c = a + 2, dd = a + 3; if (s > 0) idx.push(a, c, b, b, c, dd); else idx.push(a, b, c, b, dd, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    add(M.tile, g.toNonIndexed()); g.dispose();
    // 筒瓦: half-round rows following the profile
    for (let k = 0; k < NR; k++) {
      const x = (k + 0.5) * tileP, path = new THREE.CatmullRomCurve3(prof.map(([d, y]) => V3(x, y + 0.05, zc(d))));
      const tg = new THREE.TubeGeometry(path, 6, 0.085, 3, false); add(M.glaze, tg);
    }
    // 勾头 / 滴水 row + rafter ends (飞椽 heads) under the eave, soffit closing the underside
    const [de, ye] = prof[0];
    B(M.glaze, 0, ye - 0.14, zc(de) - 0.08 * s, W0, ye + 0.06, zc(de) + 0.06 * s);
    const sg = new THREE.PlaneGeometry(W0, O + 0.15); sg.rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2); sg.translate(W0 / 2, ye - 0.16, zc(de / 2 - 0.05));
    add(M.soffit, sg);
    for (let k = 0; k < Math.round(W0 / 0.32); k++) { const x = (k + 0.5) * W0 / Math.round(W0 / 0.32); B(M.rafter, x - 0.06, ye - 0.3, zc(de) - 0.1 * s - 0.0, x + 0.06, ye - 0.16, zc(de + 0.45)); }
    // 檐檩 / 垫板 line between the beams and the eave
    B(M.qing, 0, yB, s * hz - 0.2, W0, ceilY + 0.1, s * hz + 0.2);
  }
  B(M.glaze, 0, ridgeY + 0.0, -0.22, W0, ridgeY + 0.42, 0.22);   // 正脊
  const out = [];
  for (const [m, gs] of parts) { const g = K.mergeGeos(gs); gs.forEach((x) => x.dispose()); out.push([m, g]); }
  return { parts: out, ridgeY, prof };
}
export class Rows {
  constructor(K) { this.K = K; this.mods = {}; this.inst = {}; this.cols = []; this.ends = []; }
  // run along the line a → b (xz), front facing `face` (+1: left of a→b, −1: right), variant v {depth, colH, lang, open, base}
  run(key, v, a, b, nBays, face, y0, cols) {
    const K = this.K;
    if (!this.mods[key]) this.mods[key] = bayModule(K, v);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    // module +z (front) must map to the face side: left of a→b is (uz, −ux)·(−1)… pick the rotation by testing
    const W = L / nBays, rot0 = Math.atan2(-uz, ux);   // module x → (ux, uz)
    const fz = [-Math.sin(rot0 + Math.PI / 2) * 0, 0];   // (unused)
    void fz;
    const zx = Math.sin(rot0), zz = Math.cos(rot0);   // where module +z goes
    const flip = (zx * -uz + zz * ux) * face < 0;   // compare with the left normal (−uz, ux)
    const list = this.inst[key] || (this.inst[key] = []);
    for (let i = 0; i < nBays; i++) {
      const m = new THREE.Matrix4();
      if (!flip) { m.makeRotationY(rot0); m.scale(V3(W / W0, 1, 1)); m.setPosition(a[0] + ux * W * i, y0, a[1] + uz * W * i); }
      else { m.makeRotationY(rot0 + Math.PI); m.scale(V3(W / W0, 1, 1)); m.setPosition(a[0] + ux * W * (i + 1), y0, a[1] + uz * W * (i + 1)); }
      list.push(m);
    }
    // columns (not scaled): front 檐柱 at every bay line (both sides for the open 廊)
    const nx = (flip ? -1 : 1) * zx, nz = (flip ? -1 : 1) * zz, hz = v.depth / 2;
    for (let i = 0; i <= nBays; i++) {
      const x = a[0] + ux * W * i, z = a[1] + uz * W * i;
      for (const sd of v.open ? [1, -1] : [1]) this.cols.push({ x: x + nx * hz * sd, z: z + nz * hz * sd, y: y0, h: v.colH, d: v.colD || 0.36 });
    }
    // 山墙 at both ends (硬山), closing the roof profile
    const prof = this.mods[key].prof;
    for (const [px, pz, sgn] of [[a[0], a[1], -1], [b[0], b[1], 1]]) this.ends.push({ x: px + ux * sgn * 0.0, z: pz + uz * sgn * 0.0, ux, uz, nx, nz, v, y0, prof, sgn, ridgeY: this.mods[key].ridgeY });
    if (cols) {   // the row body is solid except the front 廊 (walkable for "wu"); "lang" walkable through
      const hzx = v.depth / 2, lang = v.open ? 0 : v.lang || 0;
      const P = [];
      for (const [s, d] of [[0, -hzx - 0.5], [L, -hzx - 0.5], [L, hzx - lang + 0.3], [0, hzx - lang + 0.3]]) P.push([a[0] + ux * s + nx * d, a[1] + uz * s + nz * d]);
      if (!v.open) { const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]); boxC(cols, Math.min(...xs), y0, Math.min(...zs), Math.max(...xs), y0 + 12, Math.max(...zs)); }
      for (const c of this.cols.slice(-(nBays + 1) * (v.open ? 2 : 1))) boxC(cols, c.x - 0.25, y0, c.z - 0.25, c.x + 0.25, y0 + v.colH, c.z + 0.25);
      // gable walls
      for (const e of this.ends.slice(-2)) { const xs = [], zs = []; for (const d of [-hzx - 0.6, hzx + 0.2]) for (const t of [0, 0.7 * e.sgn]) { xs.push(e.x + nx * d + ux * t); zs.push(e.z + nz * d + uz * t); } boxC(cols, Math.min(...xs), y0, Math.min(...zs), Math.max(...xs), y0 + 12, Math.max(...zs)); }
    }
  }
  flush() {
    const K = this.K, M = siteMaterials(K);
    for (const key in this.inst) for (const [m, g] of this.mods[key].parts) K.inst(g, m, this.inst[key], { cast: true, far: true });
    if (this.cols.length) {
      const g = new THREE.CylinderGeometry(1, 1, 1, 12); g.translate(0, 0.5, 0);
      K.inst(g, M.lacquer, this.cols.map((c) => new THREE.Matrix4().makeScale(c.d / 2, c.h, c.d / 2).setPosition(c.x, c.y, c.z)), { cast: true, far: true });
      const gb = new THREE.CylinderGeometry(0.3, 0.34, 0.14, 12); gb.translate(0, 0.07, 0);
      K.inst(gb, M.marble, this.cols.map((c) => new THREE.Matrix4().setPosition(c.x, c.y, c.z)), { far: true });
    }
    // gable walls: extruded profile (red body, brick 下碱 band, glazed 博缝 edge)
    for (const e of this.ends) {
      const sh = new THREE.Shape(), hz = e.v.depth / 2, pr = e.prof;
      const pts = [[-(hz + 0.6), 0], [hz + 0.25, 0]];
      for (let i = 0; i < pr.length; i++) { const [d, y] = pr[i]; if (d < -0.3) continue; pts.push([hz - d, y + 0.12]); }
      for (let i = pr.length - 1; i >= 0; i--) { const [d, y] = pr[i]; if (d < -0.3) continue; pts.push([-(hz - d), y + 0.12]); }
      sh.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) sh.lineTo(p[0], p[1]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false });
      // shape (u across the depth along n, v up) extruded along the run axis outward (sgn)
      const m = new THREE.Matrix4().makeBasis(V3(e.nx, 0, e.nz), V3(0, 1, 0), V3(e.ux * e.sgn, 0, e.uz * e.sgn));
      if (m.determinant() < 0) m.makeBasis(V3(-e.nx, 0, -e.nz), V3(0, 1, 0), V3(e.ux * e.sgn, 0, e.uz * e.sgn)).multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
      m.setPosition(e.x - e.ux * e.sgn * 0.0, e.y0, e.z - e.uz * e.sgn * 0.0);
      K.addGeo(M.wall, g, m, false, K.boxUV(2.4)); g.dispose();
      const gb = new THREE.BoxGeometry(e.v.depth + 0.9, 1.0, 0.74); const mb = new THREE.Matrix4().makeBasis(V3(e.nx, 0, e.nz), V3(0, 1, 0), V3(e.ux, 0, e.uz)); if (mb.determinant() < 0) mb.makeBasis(V3(-e.nx, 0, -e.nz), V3(0, 1, 0), V3(e.ux, 0, e.uz));
      mb.setPosition(e.x + e.ux * e.sgn * 0.35 - e.nx * 0.17, e.y0 + 0.5, e.z + e.uz * e.sgn * 0.35 - e.nz * 0.17);
      K.addGeo(M.brick, gb, mb, false, K.boxUV(1.2)); gb.dispose();
    }
  }
}

// ---------------------------------------------------------------- far LOD: low-poly massing (shared by the whole slice)
// spec: { x, y, z, rot, w, d (body), h (eave height above y), roof: "wudian" | "xieshan" | "cuanjian" | "yingshan", rh (roof rise),
//         ov (overhang), base: { w, d, h }, upper: { w, d, h, rh } (重檐 upper part) }
export function massing(K, s) {
  const M = siteMaterials(K);
  const g = new THREE.Group();
  const T = new THREE.Matrix4().makeRotationY(s.rot || 0).setPosition(s.x, s.y, s.z);
  const add = (m, geo) => { K.addGeo(m, geo, T, false, K.boxUV(3)); geo.dispose(); };
  const bx = (m, x0, y0, z0, x1, y1, z1) => { const gg = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); gg.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(m, gg); };
  let y = 0;
  if (s.base) { bx(M.marble, -s.base.w / 2, 0, -s.base.d / 2, s.base.w / 2, s.base.h, s.base.d / 2); y = s.base.h; }
  bx(M.wall, -s.w / 2, y, -s.d / 2, s.w / 2, y + s.h, s.d / 2);
  const roof = (y0, w, d, rh, type, ov) => {
    const hx = w / 2 + ov, hz = d / 2 + ov, rx = type === "cuanjian" ? 0 : type === "wudian" ? Math.max(0, hx - hz) : type === "xieshan" ? hx - Math.min(hz, hx) * 0.45 : hx;
    const pos = [];
    const A = [-hx, y0, hz], B = [hx, y0, hz], C = [hx, y0, -hz], D = [-hx, y0, -hz], R1 = [-rx, y0 + rh, 0], R2 = [rx, y0 + rh, 0];
    const tri = (...p) => p.forEach((q) => pos.push(...q));
    tri(A, B, R2); tri(A, R2, R1); tri(C, D, R1); tri(C, R1, R2);
    if (type === "yingshan") { tri(B, C, R2); tri(D, A, R1); }
    else { tri(B, C, R2); tri(D, A, R1); }
    tri(A, D, C); tri(A, C, B);   // underside (closed)
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals();
    gg.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    add(M.glaze, gg);
  };
  roof(y + s.h, s.w, s.d, s.upper ? s.rh * 0.35 : s.rh, s.upper ? "wudian" : s.roof, s.ov || 1.5);
  if (s.upper) { const u = s.upper; bx(M.wall, -u.w / 2, y + s.h, -u.d / 2, u.w / 2, y + s.h + u.h, u.d / 2); roof(y + s.h + u.h, u.w, u.d, u.rh, s.roof, s.ov || 1.5); }
  return g;
}

// ---------------------------------------------------------------- 内金水河 (channel, water, bank rails) + five bridges
export function jinshui(K, J, rails, cols) {
  const M = siteMaterials(K);
  const xs = J.course.x, zc = J.course.zc, hw = J.course.hw;
  const X = [...xs.slice(1).map((x) => -x).reverse(), ...xs], ZC = [...zc.slice(1).reverse(), ...zc], HW = [...hw.slice(1).reverse(), ...hw];
  const N = X.length, FY = J.floor_y, WY = J.water_y;
  const north = X.map((x, i) => [x, ZC[i] - HW[i]]), south = X.map((x, i) => [x, ZC[i] + HW[i]]);
  // walls (stone) from 0 down to the floor, both banks; floor; water
  const wallStrip = (E, sgn) => {
    const pos = [], uv = []; let u = 0;
    for (let i = 0; i < N - 1; i++) {
      const a = E[i], b = E[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const A = [a[0], 0.02, a[1]], B = [b[0], 0.02, b[1]], C = [b[0], FY, b[1]], D = [a[0], FY, a[1]];
      const q = sgn > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C];
      for (const v of q) { pos.push(...v); }
      const uu = [[u, 1], [u + L / 3, 1], [u + L / 3, 0], [u, 1], [u + L / 3, 0], [u, 0]];
      for (const k of (sgn > 0 ? [0, 1, 2, 3, 4, 5] : [0, 2, 1, 3, 5, 4])) uv.push(...uu[k]);
      u += L / 3;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    K.addGeo(M.marble, g, null, false); g.dispose();
  };
  wallStrip(north, -1); wallStrip(south, 1);
  const chan = [...north, ...south.slice().reverse()];
  const sh = new THREE.Shape(chan.map((p) => new THREE.Vector2(p[0], -p[1])));
  const gf = new THREE.ShapeGeometry(sh); gf.rotateX(-Math.PI / 2); gf.translate(0, FY, 0); K.addGeo(M.channel, gf, null, false, (p) => [p.x / 3, p.z / 3]); gf.dispose();
  const gw = new THREE.ShapeGeometry(sh); gw.rotateX(-Math.PI / 2); gw.translate(0, WY, 0);
  const water = new THREE.Mesh(gw, M.water); water.name = "jinshui_water"; water.receiveShadow = true;
  K.group.add(water);
  // coping stones along both banks
  for (const E of [north, south]) for (let i = 0; i < N - 1; i++) {
    const a = E[i], b = E[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    K.boxR(M.paveStone, (a[0] + b[0]) / 2, 0.06, (a[1] + b[1]) / 2, L + 0.02, 0.12, 0.9, rot, false);
  }
  // bridges
  const deck = J.deck, decks = [];
  const hAt = (B, z) => { const u = (z - B.zc) / B.sx; const k = (u - deck.u0) / deck.du; const i = Math.max(0, Math.min(deck.h.length - 2, Math.floor(k))), f = Math.max(0, Math.min(1, k - i)); return (deck.h[i] * (1 - f) + deck.h[i + 1] * f) * B.sy; };
  for (const B of J.bridges) {
    const z0 = B.zc - B.hl, z1 = B.zc + B.hl, NS = 40;
    // side elevation shape in (z, y): deck top, down to ground at the ends, arch over the channel
    const zN = B.zc - (HW[Math.round((B.cx + 100) / 2)] || 4.8) - 0.1, zS = B.zc + (HW[Math.round((B.cx + 100) / 2)] || 4.8) + 0.1;
    const sh2 = new THREE.Shape(); sh2.moveTo(z0, -0.2);
    for (let i = 0; i <= NS; i++) { const z = z0 + (z1 - z0) * (i / NS); sh2.lineTo(z, hAt(B, z) - 0.02); }
    sh2.lineTo(z1, -0.2); sh2.lineTo(zS, -0.2); sh2.lineTo(zS, FY + 0.6);
    const ac = (zN + zS) / 2, ar = (zS - zN) / 2;
    for (let i = 0; i <= 16; i++) { const t = Math.PI * (i / 16); sh2.lineTo(ac + ar * Math.cos(t), FY + 0.6 + Math.sin(t) * Math.min(ar, 1.4 + hAt(B, ac) - 0.7 - (FY + 0.6) - 0.1 + 1.6)); }
    sh2.lineTo(zN, -0.2); sh2.lineTo(z0, -0.2);
    const eg = new THREE.ExtrudeGeometry(sh2, { depth: B.W, bevelEnabled: false, curveSegments: 4 });
    const m = new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0)).setPosition(B.cx + B.W / 2, 0, 0);
    K.addGeo(M.marble, eg, m, false, K.boxUV(2)); eg.dispose();
    // deck rails
    for (const s of [-1, 1]) {
      const x = B.cx + s * (B.inner + 0.2);
      rails.line([x, z0 + 0.6], [x, z1 - 0.6], 0, 1.6, null, { yAt: (t, xx, zz) => hAt(B, zz) - 0.02 });
    }
    if (cols) {
      for (let i = 0; i < NS; i++) { const za = z0 + (z1 - z0) * (i / NS), zb = z0 + (z1 - z0) * ((i + 1) / NS); boxC(cols, B.cx - B.inner, -3, za, B.cx + B.inner, Math.min(hAt(B, za), hAt(B, zb)) - 0.005, zb); }
    }
    decks.push({ B, z0, z1 });
  }
  if (cols) for (const r of J.rails) cols.push(r.slice());
  // bank rails with gaps at the bridges
  const along = (E) => { const s = [0]; for (let i = 1; i < N; i++) s.push(s[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1])); return s; };
  for (const E of [north, south]) {
    const S = along(E);
    for (let i = 0; i < N - 1; i++) {
      const a = E[i], b = E[i + 1];
      const gaps = [];
      for (const d of decks) { const lo = d.B.cx - d.B.outer - 0.2, hi = d.B.cx + d.B.outer + 0.2; const t0 = (lo - a[0]) / (b[0] - a[0]), t1 = (hi - a[0]) / (b[0] - a[0]); const L = S[i + 1] - S[i]; if (Math.max(t0, t1) > 0 && Math.min(t0, t1) < 1) gaps.push([Math.min(t0, t1) * L, Math.max(t0, t1) * L]); }
      rails.line(a, b, 0.12, 1.7, cols, { gaps });
    }
  }
  // the river channel must not be entered (bank rails), and the ground collider has a floor at the channel bottom
  if (cols) for (let i = 0; i < N - 1; i++) { const x0 = X[i], x1 = X[i + 1]; boxC(cols, x0, FY - 1, Math.min(north[i][1], north[i + 1][1]), x1, FY, Math.max(south[i][1], south[i + 1][1])); }
  return { channel: chan, north, south };
}
