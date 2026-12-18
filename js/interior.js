// 殿内陈设 builder (2026-12-17 v2d): 金砖 floor, 天花 (+ 藻井 where listed), 地平床 / 须弥座 with steps, 宝座, 屏风, 贴金 column sleeves,
// added 金柱, 香炉 / 仙鹤 (parametric, simplified). Hall-local frame (+z front); y from the page level, floor at F.yt.
// Material names end in _lacquer / _marble / _jinzhuan / _gilt so js/look.js gives them the shared 写实 textures. Sizes est.
import { INTERIORS } from "../data/interiors.js";
const THREE = window.THREE;
const MAT = {};
function mats() {
  if (MAT.ok) return MAT;
  const M = (o) => new THREE.MeshStandardMaterial(o);
  MAT.floor = M({ color: 0x3a3a3c, roughness: 0.35, metalness: 0.0, name: "int_jinzhuan" });
  MAT.red = M({ color: 0x8e2217, roughness: 0.7, name: "int_lacquer" });
  MAT.gilt = M({ color: 0xb07a22, roughness: 0.32, metalness: 0.55, emissive: 0x2a1804, name: "int_gilt" });
  MAT.giltD = M({ color: 0xa8741e, roughness: 0.4, metalness: 0.4, emissive: 0x3a2204, name: "int_giltd" });
  MAT.ceil = M({ color: 0x24443a, roughness: 0.85, emissive: 0x0c1812, name: "int_ceiling" });
  MAT.grid = M({ color: 0xc89a40, roughness: 0.5, metalness: 0.5, name: "int_grid" });
  MAT.bronze = M({ color: 0x5a4a34, roughness: 0.45, metalness: 0.7, name: "int_bronze" });
  MAT.white = M({ color: 0xe8e4da, roughness: 0.6, name: "int_crane" });
  MAT.wall = M({ color: 0x8a5a3a, roughness: 0.9, name: "int_kang" });
  MAT.felt = M({ color: 0xa8201c, roughness: 0.95, name: "int_felt" });
  MAT.ok = true; for (const k in MAT) if (MAT[k].isMaterial) MAT[k].userData.shared = true;
  return MAT;
}
// box helper → mesh + collider (hall-local, collider y relative to the page level)
function B(g, cols, m, x0, y0, z0, x1, y1, z1, col = true, cast = true) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
  me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); me.castShadow = cast; me.receiveShadow = true; if (g) g.add(me);
  if (col && cols) cols.push([Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1)]);
  return me;
}
function C(g, m, r0, r1, h, x, y, z, seg = 14) { const me = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); me.position.set(x, y + h / 2, z); me.castShadow = true; me.receiveShadow = true; g && g.add(me); return me; }
// layout → colliders only (cheap, used at startup) or meshes + colliders
export function interiorLayout(key, F, S, g) {
  const cols = layoutRaw(key, F, S, g);
  if (g && !window.__noMerge) mergeByMaterial(g);
  return cols;
}
function layoutRaw(key, F, S, g) {
  const I = INTERIORS[key]; if (!I) return [];
  const M = mats(), cols = [], y0 = F.yt, D = I.dais;
  // inner span (inside the walls): 金柱 lines when the front is on the 金柱 line, else the 檐柱 lines
  const xi = F.AX[S.double || S.frontCols === "jin" ? 1 : 0], xa = F.AX[F.nx - 1 - (S.double || S.frontCols === "jin" ? 1 : 0)];
  const zf = F.RW[S.double || S.coreFront ? 1 : 0], zb = F.RW[F.nz - 1 - (S.double || S.coreFront ? 1 : 0)];
  const wt = (S.wallT || 1.0) / 2 + 0.05;
  if (g) {
    // 金砖 floor (0.64 m squares via the look texture), slightly above the 台明 top
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(xa - xi - 0.2, zf - zb - 0.2).rotateX(-Math.PI / 2), M.floor);
    fl.position.set((xi + xa) / 2, y0 + 0.015, (zf + zb) / 2); fl.receiveShadow = true; g.add(fl);
    const uv = fl.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (xa - xi) / 2.56, uv.getY(i) * (zf - zb) / 2.56);
    // 天花: flat board with a gilt 井口 grid; a hole for the 藻井
    const yc = (F.ceil != null ? F.ceil - 0.13 : y0 + I.ceil), Z = I.zaojing, x0 = xi + wt, x1 = xa - wt, z0 = zb + wt, z1 = zf - 0.3;
    const rects = Z ? [[x0, z0, x1, Z.z - Z.r], [x0, Z.z + Z.r, x1, z1], [x0, Z.z - Z.r, Z.x - Z.r, Z.z + Z.r], [Z.x + Z.r, Z.z - Z.r, x1, Z.z + Z.r]] : [[x0, z0, x1, z1]];
    for (const [a, b, c, d] of rects) B(g, null, M.ceil, a, yc, b, c, yc + 0.12, d, false, false);
    for (let x = Math.ceil(x0 / 1.6) * 1.6; x < x1; x += 1.6) if (!Z || Math.abs(x - Z.x) > Z.r) B(g, null, M.grid, x - 0.05, yc - 0.06, z0, x + 0.05, yc, z1, false, false);
    for (let z = Math.ceil(z0 / 1.6) * 1.6; z < z1; z += 1.6) if (!Z || Math.abs(z - Z.z) > Z.r) B(g, null, M.grid, x0, yc - 0.06, z - 0.05, x1, yc, z + 0.05, false, false);
    if (Z) {   // 藻井: square well → octagon → round dome, stepping up, gilt, a 轩辕镜 ball at the centre
      const st = [[Z.r, 4, 0.0], [Z.r * 0.78, 8, Z.depth * 0.35], [Z.r * 0.55, 32, Z.depth * 0.7]];
      for (const [r, n, dy] of st) {
        const cy = new THREE.Mesh(new THREE.CylinderGeometry(r * (n === 4 ? Math.SQRT2 : 1), r * (n === 4 ? Math.SQRT2 : 1), Z.depth * 0.35, n, 1, true), M.giltD);
        cy.material.side = THREE.DoubleSide; cy.rotation.y = n === 4 ? Math.PI / 4 : 0; cy.position.set(Z.x, yc + dy + Z.depth * 0.175, Z.z); g.add(cy);
        const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.78 * (n === 4 ? 1.0 : 0.9), r * (n === 4 ? Math.SQRT2 : 1), n, 1).rotateX(Math.PI / 2), M.gilt);
        ring.rotation.y = n === 4 ? Math.PI / 4 : 0; ring.position.set(Z.x, yc + dy + Z.depth * 0.35, Z.z); ring.material.side = THREE.DoubleSide; g.add(ring);
      }
      const cap = new THREE.Mesh(new THREE.CircleGeometry(Z.r * 0.55, 32).rotateX(Math.PI / 2), M.ceil); cap.position.set(Z.x, yc + Z.depth * 1.05, Z.z); g.add(cap);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), M.gilt); ball.position.set(Z.x, yc + Z.depth * 0.6, Z.z); g.add(ball);
      B(g, null, M.gilt, Z.x - 0.02, yc + Z.depth * 0.6, Z.z - 0.02, Z.x + 0.02, yc + Z.depth * 1.05, Z.z + 0.02, false, false);
    }
  }
  // 地平床 / 须弥座: red lacquer base, gilt top band and edge, 七级 (or fewer) front steps, side steps where listed
  let yt = y0, zs = 0;
  if (D) {
  const dz0 = D.z - D.d / 2, dz1 = D.z + D.d / 2, dh = D.h, hw = D.w / 2;
  B(g, cols, M.red, -hw, y0, dz0, hw, y0 + dh - 0.12, dz1);
  if (g) { B(g, null, M.gilt, -hw - 0.06, y0 + dh - 0.12, dz0 - 0.06, hw + 0.06, y0 + dh, dz1 + 0.06, false); B(g, null, M.giltD, -hw - 0.04, y0, dz0 - 0.04, hw + 0.04, y0 + 0.16, dz1 + 0.04, false); }
  const n = D.steps, rise = dh / n, tr = 0.3;
  for (let i = 0; i < n; i++) B(g, cols, i === n - 1 ? M.gilt : M.red, -D.stairW / 2, y0, dz1, D.stairW / 2, y0 + rise * (i + 1), dz1 + tr * (n - i));
  if (D.side) for (const s of [-1, 1]) for (let i = 0; i < n; i++) B(g, cols, M.red, s * hw, y0, D.z - 0.9, s * (hw + tr * (n - i)), y0 + rise * (i + 1), D.z + 0.9);
  // dais rails (low gilt balustrade) along the back and sides, leaving the steps open
  if (g) for (const s of [-1, 1]) {
    B(g, null, M.gilt, s * hw - 0.05, y0 + dh, dz0, s * hw + 0.05, y0 + dh + 0.7, D.side ? D.z - 0.9 : dz1, false);
    if (D.side) B(g, null, M.gilt, s * hw - 0.05, y0 + dh, D.z + 0.9, s * hw + 0.05, y0 + dh + 0.7, dz1, false);
    B(g, null, M.gilt, s * D.stairW / 2, y0 + dh, dz1 - 0.05, s * hw, y0 + dh + 0.7, dz1 + 0.05, false);
  }
  yt = y0 + dh;
  // 屏风 (several panels, slight 八字 fold), behind the 宝座
  const sc = I.screen; zs = dz0 + 0.5; const pw = sc.w / sc.panels;
  for (let i = 0; i < sc.panels; i++) {
    const x = -sc.w / 2 + pw * (i + 0.5), k = Math.abs(i - (sc.panels - 1) / 2), h = sc.h - k * 0.22, fold = k > (sc.panels - 3) / 2 ? 0.35 : 0;
    const p = B(g, null, M.gilt, -pw / 2 + 0.03, 0, -sc.t / 2, pw / 2 - 0.03, h, sc.t / 2, false);
    if (p) { p.position.set(x, yt + h / 2, zs + fold * Math.sign(1) * (k > 0 ? 0.25 : 0)); p.rotation.y = fold * Math.sign(x); }
    if (g) { const fr = B(g, null, M.red, -pw / 2, 0, -sc.t / 2 - 0.02, pw / 2, 0.25, sc.t / 2 + 0.02, false); fr.position.set(x, yt + h + 0.05, zs + (k > 0 ? 0.25 * fold : 0)); fr.rotation.y = fold * Math.sign(x); }
  }
  cols.push([-sc.w / 2, yt, zs - 0.4, sc.w / 2, yt + sc.h, zs + 0.4]);
  // 宝座: seat, back with a raised 搭脑, arms, footstool
  const T = I.throne, zt = zs + 0.6 + T.d / 2;
  B(g, cols, M.gilt, -T.w / 2, yt, zt - T.d / 2, T.w / 2, yt + 0.55, zt + T.d / 2);
  if (g) {
    B(g, null, M.giltD, -T.w / 2, yt + 0.55, zt - T.d / 2, T.w / 2, yt + T.h, zt - T.d / 2 + 0.18, false);
    B(g, null, M.gilt, -T.w / 2 - 0.1, yt + T.h - 0.05, zt - T.d / 2 - 0.02, T.w / 2 + 0.1, yt + T.h + 0.18, zt - T.d / 2 + 0.2, false);
    for (const s of [-1, 1]) B(g, null, M.giltD, s * T.w / 2 - 0.12, yt + 0.55, zt - T.d / 2, s * T.w / 2 + 0.0 * s, yt + 1.0, zt + T.d / 2 - 0.1, false);
    B(g, null, M.red, -T.w * 0.3, yt + 0.55, zt - T.d / 2 + 0.2, T.w * 0.3, yt + 0.62, zt + T.d / 2 - 0.15, false);   // cushion
    B(g, null, M.giltD, -T.w * 0.35, yt, zt + T.d / 2 + 0.1, T.w * 0.35, yt + 0.22, zt + T.d / 2 + 0.55, false);   // 脚踏
  }
  }
  // 贴金 sleeves on listed 金柱; added 金柱 (red, with colliders)
  const jr = (S.jinD || S.colD) / 2, jh = (F.ceil != null ? F.ceil - y0 : I.ceil) + 0.05;
  I._ceil = F.ceil != null ? F.ceil - y0 : I.ceil;
  extras(I, M, g, cols, y0, yt, xi, xa, zf, zb, wt);
  if (g) for (const [x, z] of I.gilt || []) C(g, M.gilt, jr + 0.035, jr + 0.035, jh, x, y0, z, 20);
  for (const [x, z] of I.cols || []) { if (g) C(g, M.red, jr, jr * 1.04, jh, x, y0, z, 16); cols.push([x - jr, y0, z - jr, x + jr, y0 + jh, z + jr]); }
  // 香炉 (tripod, bronze) / 仙鹤 (gilt-white crane, on a base)
  for (const [kind, x, z, onDais] of I.decor || []) {
    const yb = onDais ? yt : y0;
    if (kind === "censer") {
      if (g) {
        C(g, M.bronze, 0.32, 0.32, 0.5, x, yb, z, 8);
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), M.bronze); body.rotation.x = Math.PI; body.position.set(x, yb + 1.0, z); g.add(body);
        for (let k = 0; k < 3; k++) { const a = k * 2.094; C(g, M.bronze, 0.04, 0.05, 0.55, x + Math.sin(a) * 0.3, yb + 0.5, z + Math.cos(a) * 0.3, 6); }
        C(g, M.bronze, 0.2, 0.36, 0.28, x, yb + 1.0, z, 12); C(g, M.giltD, 0.05, 0.12, 0.25, x, yb + 1.28, z, 8);
      }
      cols.push([x - 0.45, yb, z - 0.45, x + 0.45, yb + 1.5, z + 0.45]);
    } else {
      if (g) {
        C(g, M.bronze, 0.3, 0.34, 0.25, x, yb, z, 10);
        for (const s of [-1, 1]) C(g, M.giltD, 0.025, 0.03, 0.8, x + s * 0.08, yb + 0.25, z, 6);
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), M.white); body.scale.set(0.8, 0.75, 1.4); body.position.set(x, yb + 1.25, z); g.add(body);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.8, 8), M.white); neck.position.set(x, yb + 1.65, z + 0.28); neck.rotation.x = 0.35; g.add(neck);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), M.white); head.position.set(x, yb + 2.03, z + 0.42); g.add(head);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb01010, roughness: 0.5 })); cap.position.set(x, yb + 2.11, z + 0.42); g.add(cap);
        C(g, M.giltD, 0.012, 0.02, 0.24, x, yb + 1.92, z + 0.55, 5).rotation.x = 1.5;
      }
      cols.push([x - 0.35, yb, z - 0.5, x + 0.35, yb + 2.1, z + 0.5]);
    }
  }
  return cols;
}

// 匾额 texture (Canvas, procedural): dark blue field, gilt frame and characters
const PLQ = {};
export function plaqueMat(text) {
  if (PLQ[text]) return PLQ[text];
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 320; const c = cv.getContext("2d");
  c.fillStyle = "#c8902c"; c.fillRect(0, 0, 1024, 320); c.fillStyle = "#14285a"; c.fillRect(26, 26, 972, 268);
  c.fillStyle = "#e0b050"; c.font = "bold 190px 'Noto Serif CJK SC','Songti SC','SimSun',serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, 512, 170);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
  return (PLQ[text] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0x111111, name: "int_plaque" }));
}
// stage-3 extras: 匾额, 隔断 (partitions with a doorway), 炕, 神台 / 神龛 / 神像 / 五供, 宝玺 cases, 铜壶滴漏, 自鸣钟
function extras(I, M, g, cols, y0, yt, xi, xa, zf, zb, wt) {
  if (I.plaque && g) { const P = I.plaque, me = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.h), plaqueMat(P.text)); const py = Math.min(P.y, (I._ceil || 99) - P.h / 2 - 0.4); me.position.set(0, y0 + py, P.z); me.rotation.x = -0.12; g.add(me);
    B(g, null, M.gilt, -P.w / 2 - 0.08, y0 + py - P.h / 2 - 0.08, P.z - 0.12, P.w / 2 + 0.08, y0 + py + P.h / 2 + 0.08, P.z - 0.04, false); }
  for (const p of I.partitions || []) {   // {x, door: [z0, z1], h}: a 格扇 partition across the hall at x, open between z0 and z1
    const h = p.h || 3.4, z0 = zb + wt, z1 = zf - 0.1, yb = y0 + 0.9;   // 裙板 0.9 m, 格心 above
    for (const [a, b] of [[z0, p.door[0]], [p.door[1], z1]]) {
      cols.push([p.x - 0.08, y0, Math.min(a, b), p.x + 0.08, y0 + h, Math.max(a, b)]);
      if (!g) continue;
      B(g, null, M.red, p.x - 0.08, y0, a, p.x + 0.08, yb, b, false);   // 裙板
      for (const sx of [-1, 1]) {   // 格心: 糊纸 + 菱花 lattice (Canvas texture), both faces, ~1.05 m per 扇
        const w = b - a, hh = y0 + h - yb, gm = new THREE.PlaneGeometry(w, hh), u = gm.attributes.uv;
        for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 1.05, u.getY(i) * hh / 1.6);
        const me = new THREE.Mesh(gm, gexinMat()); me.rotation.y = sx * Math.PI / 2; me.position.set(p.x + sx * 0.075, yb + hh / 2, (a + b) / 2); me.receiveShadow = true; g.add(me);
      }
      const nv = Math.max(1, Math.round((b - a) / 1.05));   // one 扇 per ~1.05 m
      for (let i = 0; i <= nv; i++) { const z = a + ((b - a) * i) / nv; B(g, null, M.giltD, p.x - 0.11, yb, z - 0.035, p.x + 0.11, y0 + h, z + 0.035, false); }
      B(g, null, M.giltD, p.x - 0.1, y0 + h, a, p.x + 0.1, y0 + h + 0.15, b, false);   // 上槛
      B(g, null, M.giltD, p.x - 0.1, yb - 0.06, a, p.x + 0.1, yb, b, false);   // 中槛
    }
    if (g) B(g, null, M.red, p.x - 0.08, y0 + 2.4, p.door[0], p.x + 0.08, y0 + h, p.door[1], false);   // 门上方 横披
  }
  for (const k of I.kang || []) {   // [x0, z0, x1, z1]: 炕 0.62 m with a red felt top
    B(g, cols, M.wall || M.red, k[0], y0, k[1], k[2], y0 + 0.55, k[3]);
    if (g) B(g, null, M.felt || M.red, k[0] + 0.05, y0 + 0.55, k[1] + 0.05, k[2] - 0.05, y0 + 0.62, k[3] - 0.05, false);
  }
  if (I.altar) {   // 神台: 须弥座 altar, 神龛 canopy, seated figure (simplified), 供桌 with 五供
    const A = I.altar, z = A.z;
    B(g, cols, M.red, -A.w / 2, y0, z - A.d / 2, A.w / 2, y0 + A.h, z + A.d / 2);
    if (g) {
      B(g, null, M.gilt, -A.w / 2 - 0.05, y0 + A.h - 0.1, z - A.d / 2 - 0.05, A.w / 2 + 0.05, y0 + A.h, z + A.d / 2 + 0.05, false);
      const yb = y0 + A.h, nw = A.w * 0.7, nh = A.nh || 3.0;
      for (const s of [-1, 1]) B(g, null, M.giltD, s * nw / 2 - 0.12, yb, z - A.d / 2 + 0.05, s * nw / 2 + 0.12, yb + nh, z - A.d / 2 + 0.3, false);
      B(g, null, M.gilt, -nw / 2 - 0.25, yb + nh, z - A.d / 2, nw / 2 + 0.25, yb + nh + 0.45, z + 0.2, false);
      B(g, null, M.red, -nw / 2, yb, z - A.d / 2, nw / 2, yb + nh, z - A.d / 2 + 0.06, false);
      const fz = z - 0.1; C(g, M.giltD, 0.55, 0.6, 0.35, 0, yb, fz, 16); C(g, M.gilt, 0.42, 0.5, 0.95, 0, yb + 0.35, fz, 14);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), M.gilt); hd.position.set(0, yb + 1.55, fz); g.add(hd);
      for (const s of [-1, 1]) B(g, null, M.gilt, s * 0.5 - 0.15, yb + 0.35, fz, s * 0.5 + 0.15, yb + 0.55, fz + 0.5, false);
      // 供桌 with 五供 (censer, two candlesticks, two vases)
      const tz = z + A.d / 2 + 0.8; B(g, cols, M.red, -1.2, y0, tz - 0.4, 1.2, y0 + 0.9, tz + 0.4);
      C(g, M.bronze, 0.16, 0.2, 0.25, 0, y0 + 0.9, tz, 10);
      for (const [x, h] of [[-0.6, 0.55], [0.6, 0.55], [-1.0, 0.4], [1.0, 0.4]]) C(g, M.bronze, 0.05, 0.1, h, x, y0 + 0.9, tz, 8);
    } else cols.push([-1.2, y0, z + A.d / 2 + 0.4, 1.2, y0 + 0.9, z + A.d / 2 + 1.2]);
  }
  for (const [kind, x, z] of I.objs || []) {
    if (kind === "cases") {   // 宝玺 cases on a long table
      B(g, cols, M.red, x - 1.4, y0, z - 0.45, x + 1.4, y0 + 0.85, z + 0.45);
      if (g) for (let i = 0; i < 5; i++) B(g, null, M.gilt, x - 1.2 + i * 0.6 - 0.2, y0 + 0.85, z - 0.2, x - 1.2 + i * 0.6 + 0.2, y0 + 1.25, z + 0.2, false);
    } else if (kind === "clepsydra") {   // 铜壶滴漏: stepped stand with four vessels
      B(g, cols, M.red, x - 0.9, y0, z - 0.9, x + 0.9, y0 + 0.6, z + 0.9);
      if (g) for (let i = 0; i < 4; i++) { B(g, null, M.red, x - 0.6 + i * 0.1, y0 + 0.6, z - 0.5 + i * 0.25, x + 0.6 - i * 0.1, y0 + 0.6 + (3 - i) * 0.7, z - 0.3 + i * 0.25, false); C(g, M.bronze, 0.28 - i * 0.03, 0.3 - i * 0.03, 0.5, x, y0 + 0.6 + (3 - i) * 0.7, z - 0.4 + i * 0.25, 12); }
    } else if (kind === "clock") {   // 大自鸣钟: tall case with a dial
      B(g, cols, M.red, x - 0.8, y0, z - 0.6, x + 0.8, y0 + 4.6, z + 0.6);
      if (g) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), M.white); d.position.set(x + (x < 0 ? 0.81 : -0.81), y0 + 3.6, z); d.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(d); B(g, null, M.gilt, x - 0.9, y0 + 4.6, z - 0.7, x + 0.9, y0 + 5.0, z + 0.7, false); }
    }
  }
}

// draw-call merge (2026-12-17, hark1): the small 陈设 pieces are one Mesh each; fold every plain Mesh of the group into one mesh
// per material (positions / normals / uvs baked into the group frame). Shadows: a merged mesh casts when any of its parts did.
function mergeByMaterial(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = new Map(), drop = [];
  g.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.noMerge) return;
    const ga = o.geometry.attributes; if (!ga.position || !ga.normal || !ga.uv) return;
    let b = buckets.get(o.material); if (!b) buckets.set(o.material, (b = { list: [], cast: false, recv: false }));
    b.list.push(o); b.cast = b.cast || o.castShadow; b.recv = b.recv || o.receiveShadow;
  });
  const m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3();
  for (const [mat, b] of buckets) {
    if (b.list.length < 2) continue;
    let n = 0; const parts = [];
    for (const o of b.list) { const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); m4.multiplyMatrices(inv, o.matrixWorld); geo.applyMatrix4(m4); parts.push(geo); n += geo.attributes.position.count; drop.push(o); }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let k = 0;
    for (const geo of parts) { const a = geo.attributes; P.set(a.position.array, k * 3); N.set(a.normal.array, k * 3); U.set(a.uv.array, k * 2); k += a.position.count; geo.dispose(); }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute("position", new THREE.BufferAttribute(P, 3)); mg.setAttribute("normal", new THREE.BufferAttribute(N, 3)); mg.setAttribute("uv", new THREE.BufferAttribute(U, 2));
    mg.computeBoundingSphere(); mg.computeBoundingBox();
    const me = new THREE.Mesh(mg, mat); me.name = "int_merged_" + (mat.name || "m"); me.castShadow = b.cast; me.receiveShadow = b.recv; g.add(me);
  }
  for (const o of drop) { o.parent.remove(o); o.geometry.dispose(); }
}

// 格心 texture (Canvas, procedural, 2026-12-17 hark1): cream 糊纸 behind a red-brown 菱花 (diagonal) lattice, gilt 仔边; 1 tile = 1 扇
let GX = null;
function gexinMat() {
  if (GX) return GX;
  const c = document.createElement("canvas"); c.width = 256; c.height = 384; const x = c.getContext("2d");
  x.fillStyle = "#e9dcbc"; x.fillRect(0, 0, 256, 384);
  x.strokeStyle = "#6e1f14"; x.lineWidth = 7;
  for (let k = -384; k < 640; k += 40) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 384, 384); x.stroke(); x.beginPath(); x.moveTo(k + 384, 0); x.lineTo(k, 384); x.stroke(); }
  x.lineWidth = 3; for (let k = 20; k < 256; k += 40) for (let j = 20; j < 384; j += 40) { x.beginPath(); x.arc(k, j, 6, 0, Math.PI * 2); x.stroke(); }
  x.strokeStyle = "#7a2316"; x.lineWidth = 22; x.strokeRect(11, 11, 234, 362);
  x.strokeStyle = "#b8862c"; x.lineWidth = 5; x.strokeRect(24, 24, 208, 336);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  GX = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, side: THREE.FrontSide, name: "int_gexin" }); GX.userData.shared = true;
  return GX;
}
