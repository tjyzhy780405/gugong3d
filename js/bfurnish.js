// 东西六宫 配殿 / 后殿 / 后院配殿 interiors — 家具形制 2026-12-23 按大观园项目构件库移植重做。
// Reference: https://github.com/yudiedeng/daguanyuan-new (blender/scripts/interiors/kit.py),
// thanks to author yudiedeng; borrowed furniture/interior component copyright belongs to the original author.
// Ported by reading dimensions/forms only (no code from that repo is run or copied verbatim): 官帽椅/圈椅, 绣墩,
// 罗汉床, 架子床整套(被褥/叠被/枕/褶皱帐幔), 翘头案, 多宝格(替顶箱柜), 书架书函, 挂画, 纱灯, 梅瓶/鼎/盆景小摆件.
// Layouts, colliders and NPC sleep registry (window.__bfSleep) keep the previous positions/sizes; only forms change.
// Hall-local frame as before (x along front, +z = front, y from page level; floor at taiH).
let MAT = null;
function mats(THREE) {
  if (MAT) return MAT;
  const C = (h) => new THREE.Color(h).convertSRGBToLinear(), M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0, envMapIntensity: 0.35 }, o));
  MAT = {
    wood: M({ color: C(0x3a1e16), roughness: 0.5, name: "bf_zitan" }),
    huali: M({ color: C(0x9a6a3a), roughness: 0.55, name: "bf_huanghuali" }),
    lac: M({ color: C(0x6e1a10), roughness: 0.55, name: "bf_lacquer" }),
    gilt: M({ color: C(0xc9a04a), roughness: 0.4, metalness: 0.6, name: "bf_gilt" }),
    felt: M({ color: C(0x9a2a2a), roughness: 0.95, envMapIntensity: 0.25, name: "bf_felt" }),
    silk: M({ color: C(0xc98a8a), roughness: 0.9, envMapIntensity: 0.25, side: THREE.DoubleSide, name: "bf_silk" }),
    silkY: M({ color: C(0xc8a040), roughness: 0.9, envMapIntensity: 0.25, side: THREE.DoubleSide, name: "bf_silk_yellow" }),
    cloth: M({ color: C(0xe8e2d2), roughness: 0.95, name: "bf_cloth" }),
    screen: M({ color: C(0xd9ccaa), roughness: 0.85, name: "bf_screen" }),
    paper: M({ color: C(0xe8dcbf), roughness: 0.9, emissive: C(0x332211), name: "bf_paper" }),
    bronze: M({ color: C(0x6b6a52), roughness: 0.35, metalness: 0.8, name: "bf_bronze" }),
    porc: M({ color: C(0xefeee8), roughness: 0.25, name: "bf_porcelain" }),
    blue: M({ color: C(0x2f4f8a), roughness: 0.3, name: "bf_bluewhite" }),
    celadon: M({ color: C(0x9fb8a8), roughness: 0.3, name: "bf_celadon" }),
    book: M({ color: C(0x2e3f5c), roughness: 0.85, name: "bf_book" }),
    bookY: M({ color: C(0x9a7a3a), roughness: 0.85, name: "bf_book_yellow" }),
    page: M({ color: C(0xe9dfc6), roughness: 0.9, name: "bf_page" }),
    jade: M({ color: C(0xcfe0c8), roughness: 0.35, name: "bf_jade" }),
    leaf: M({ color: C(0x527f3c), roughness: 0.9, name: "bf_leaf" }),
    bamboo: M({ color: C(0xa8894e), roughness: 0.7, name: "bf_bamboo" }),
    brick: M({ color: C(0x5a3a30), roughness: 0.9, name: "bf_kang" }),
  };
  return MAT;
}
function aabb(p, x0, y0, z0, x1, y1, z1) {
  const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), xs = [], zs = [];
  for (const x of [x0, x1]) for (const z of [z0, z1]) { xs.push((p.x || 0) + x * c + z * s); zs.push((p.z || 0) - x * s + z * c); }
  return [Math.min(...xs), (p.y || 0) + y0, Math.min(...zs), Math.max(...xs), (p.y || 0) + y1, Math.max(...zs)].map((v) => +v.toFixed(4));
}
export function furnish(K, kind, p, cols) {
  if (p.through) return;
  const THREE = K.THREE, F = mats(THREE);
  const mt = new THREE.Matrix4().makeRotationY(p.rot || 0); mt.setPosition(p.x || 0, p.y || 0, p.z || 0);
  const bays = p.bays || [3.4, 3.4, 3.4], L = bays.reduce((a, c) => a + c, 0), hx = L / 2, D = p.depth || 6.6, hz = D / 2;
  const lang = p.lang != null ? p.lang : 1.5, y0 = p.taiH != null ? p.taiH : 0.45, wt = p.wallT || 0.9;
  const AX = [-hx]; for (const b of bays) AX.push(AX[AX.length - 1] + b);
  const zb = -hz + wt / 2 + 0.05, zf = hz - lang - 0.35, nb = bays.length, mid = Math.floor(nb / 2), cx = (i) => (AX[i] + AX[i + 1]) / 2;
  const uv = K.boxUV ? K.boxUV(1.0) : null;
  const box = (m, x0, a, z0, x1, b, z1, col) => {
    const g = new THREE.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, b - a), Math.max(1e-3, z1 - z0));
    g.translate((x0 + x1) / 2, y0 + (a + b) / 2, (z0 + z1) / 2);
    K.addGeo(m, g, mt, false, uv); g.dispose(); if (col) cols.push(aabb(p, x0, y0 + a, z0, x1, y0 + b, z1));
  };
  const geo = (m, g) => { g.translate(0, y0, 0); K.addGeo(m, g, mt, false, null); g.dispose(); };
  const cyl = (m, x, y, z, r, h, seg = 12, axis = "y") => {
    const g = new THREE.CylinderGeometry(r, r, h, seg);
    if (axis === "x") g.rotateZ(Math.PI / 2); if (axis === "z") g.rotateX(Math.PI / 2);
    geo(m, g.translate(x, y, z));
  };
  const rod = (m, a, b, r) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, 8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const midp = A.add(B).multiplyScalar(0.5); geo(m, g.translate(midp.x, midp.y, midp.z));
  };
  const lathe = (m, x, y, z, prof, seg = 16) => geo(m, new THREE.LatheGeometry(prof.map(([r, yy]) => new THREE.Vector2(r, yy)), seg).translate(x, y, z));
  const sph = (m, x, y, z, r) => geo(m, new THREE.SphereGeometry(r, 10, 8).translate(x, y, z));
  const vase = (x, y, z, h, m = F.celadon) => {
    lathe(m, x, y, z, [[0.001, 0], [h * 0.16, 0], [h * 0.24, h * 0.3], [h * 0.13, h * 0.72], [h * 0.1, h * 0.88], [h * 0.16, h], [0.001, h]], 14);
    for (let i = 0; i < 5; i++) { const a = i * 1.26; rod(F.leaf, [x, y + h * 0.95, z], [x + Math.cos(a) * h * 0.28, y + h * 1.35, z + Math.sin(a) * h * 0.28], 0.008); sph(i % 2 ? F.felt : F.silkY, x + Math.cos(a) * h * 0.3, y + h * 1.38, z + Math.sin(a) * h * 0.3, h * 0.07); }
  };
  const books = (x0, x1, y, z, rows = 1) => {
    let x = x0;
    for (let i = 0; x < x1 - 0.16 && i < 14; i++) {
      const bw = 0.16 + ((i * 37) % 9) / 100, n = 1 + (i % 3);
      for (let k = 0; k < n; k++) { box(k % 2 ? F.bookY : F.book, x, y + k * 0.045, z - 0.11, x + bw, y + k * 0.045 + 0.04, z + 0.11); box(F.page, x + 0.005, y + k * 0.045 + 0.006, z + 0.11, x + bw - 0.005, y + k * 0.045 + 0.034, z + 0.116); }
      x += bw + 0.04;
    }
  };
  // ---- pieces (positions/footprints unchanged from the previous simple-model layout)
  const table = (x, z, w, d, h, m = F.wood, col = true) => {
    box(m, x - w / 2, h - 0.04, z - d / 2, x + w / 2, h, z + d / 2, col);
    box(m, x - w / 2 + 0.02, h - 0.065, z - d / 2 + 0.02, x + w / 2 - 0.02, h - 0.04, z + d / 2 - 0.02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const lx = x + sx * (w / 2 - 0.055), lz = z + sz * (d / 2 - 0.055);
      box(m, lx - 0.025, 0, lz - 0.025, lx + 0.025, h - 0.04, lz + 0.025);
      box(m, lx - 0.031, 0, lz - 0.031, lx + 0.031, 0.05, lz + 0.031);
    }
    for (const sz of [-1, 1]) box(m, x - w / 2 + 0.03, h - 0.16, z + sz * (d / 2 - 0.04) - 0.01, x + w / 2 - 0.03, h - 0.065, z + sz * (d / 2 - 0.04) + 0.01);
    for (const sx of [-1, 1]) box(m, x + sx * (w / 2 - 0.04) - 0.01, h - 0.16, z - d / 2 + 0.03, x + sx * (w / 2 - 0.04) + 0.01, h - 0.065, z + d / 2 - 0.03);
    for (const sz of [-1, 1]) box(m, x - w / 2 + 0.055, 0.12, z + sz * (d / 2 - 0.055) - 0.012, x + w / 2 - 0.055, 0.15, z + sz * (d / 2 - 0.055) + 0.012);
  };
  const tiaoan = (x, z, w) => {
    const h = 0.88, d = 0.42;
    box(F.wood, x - w / 2, h - 0.05, z - d / 2, x + w / 2, h, z + d / 2, true);
    for (const sx of [-1, 1]) {
      box(F.wood, sx > 0 ? x + w / 2 - 0.12 : x - w / 2, h, z - d / 2, sx > 0 ? x + w / 2 : x - w / 2 + 0.12, h + 0.03, z + d / 2);
      box(F.wood, sx > 0 ? x + w / 2 - 0.05 : x - w / 2, h + 0.03, z - d / 2, sx > 0 ? x + w / 2 : x - w / 2 + 0.05, h + 0.07, z + d / 2);
      const lx = x + sx * (w / 2 - 0.22);
      for (const sz of [-1, 1]) box(F.wood, lx - 0.03, 0, z + sz * (d / 2 - 0.06) - 0.025, lx + 0.03, h - 0.05, z + sz * (d / 2 - 0.06) + 0.025);
      box(F.wood, lx - 0.02, 0.03, z - d / 2 + 0.06, lx + 0.02, 0.22, z + d / 2 - 0.06);
      box(F.wood, lx - 0.015, 0.22, z - d / 2 + 0.08, lx + 0.015, h - 0.12, z + d / 2 - 0.08);
    }
    for (const sz of [-1, 1]) box(F.wood, x - w / 2 + 0.12, h - 0.15, z + sz * (d / 2 - 0.05) - 0.012, x + w / 2 - 0.12, h - 0.05, z + sz * (d / 2 - 0.05) + 0.012);
    vase(x - w * 0.32, h, z, 0.42, F.blue);
    box(F.wood, x + w * 0.22 - 0.22, h, z - 0.05, x + w * 0.22 + 0.22, h + 0.06, z + 0.05);
    box(F.screen, x + w * 0.22 - 0.18, h + 0.06, z - 0.015, x + w * 0.22 + 0.18, h + 0.4, z + 0.015);
    books(x - 0.15, x + 0.18, h, z);
  };
  const chair = (x, z, face) => {
    sleep("chair", x - 0.28, z - 0.28, x + 0.28, z + 0.28, 0.51); window.__bfSleep[window.__bfSleep.length - 1].face = face;
    const quan = Math.abs(Math.round(x * 3 + z)) % 2 === 0, W = 0.58, Dd = 0.46, S = 0.5, lg = 0.035, bz = z - face * (Dd / 2 - lg), fz = z + face * (Dd / 2 - lg);
    for (const sx of [-1, 1]) {
      box(F.huali, x + sx * (W / 2 - lg) - lg / 2, 0, bz - lg / 2, x + sx * (W / 2 - lg) + lg / 2, S + (quan ? 0.42 : 0.55), bz + lg / 2);
      box(F.huali, x + sx * (W / 2 - lg) - lg / 2, 0, fz - lg / 2, x + sx * (W / 2 - lg) + lg / 2, S + (quan ? 0.3 : 0.26), fz + lg / 2);
      box(F.huali, x + sx * (W / 2 - lg) - 0.012, 0.13, Math.min(bz, fz), x + sx * (W / 2 - lg) + 0.012, 0.16, Math.max(bz, fz));
    }
    box(F.huali, x - W / 2, S - 0.035, z - Dd / 2, x + W / 2, S, z + Dd / 2);
    box(F.huali, x - W / 2 + 0.03, S - 0.11, fz - face * 0.02 - 0.012, x + W / 2 - 0.03, S - 0.035, fz - face * 0.02 + 0.012);
    for (const zz of [bz, fz]) box(F.huali, x - W / 2 + lg, 0.1, zz - 0.012, x + W / 2 - lg, 0.13, zz + 0.012);
    box(F.huali, x - 0.08, S, bz - 0.01, x + 0.08, S + (quan ? 0.4 : 0.52), bz + 0.01);
    if (!quan) {
      box(F.huali, x - W / 2 - 0.04, S + 0.54, bz - 0.02, x + W / 2 + 0.04, S + 0.58, bz + 0.02);
      for (const sx of [-1, 1]) rod(F.huali, [x + sx * (W / 2 - lg), S + 0.26, bz], [x + sx * (W / 2 + 0.02), S + 0.26, fz - face * 0.03], 0.016);
    } else {
      let prev = [x - W / 2 - 0.03, S + 0.3, fz];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * i / 12, pt = [x - Math.cos(a) * (W / 2 - lg) * 1.05, S + 0.3 + 0.12 * Math.sin(a), bz + face * (Dd - 2 * lg) * (1 - Math.sin(a)) * 0.9];
        rod(F.huali, prev, pt, 0.018); prev = pt;
      }
      rod(F.huali, prev, [x + W / 2 + 0.03, S + 0.3, fz], 0.018);
    }
    box(F.felt, x - W / 2 + 0.03, S, z - Dd / 2 + 0.03, x + W / 2 - 0.03, S + 0.04, z + Dd / 2 - 0.05);
  };
  const stool = (x, z, m = F.blue) => {
    lathe(m, x, 0, z, [[0.152, 0], [0.175, 0.04], [0.19, 0.14], [0.194, 0.23], [0.19, 0.32], [0.175, 0.42], [0.152, 0.46], [0.001, 0.46]], 16);
    for (const yy of [0.05, 0.41]) for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; sph(F.gilt, x + Math.cos(a) * 0.18, yy, z + Math.sin(a) * 0.18, 0.012); }
  };
  const zuoping = (x, z, w, h) => {
    box(F.wood, x - w / 2, 0, z - 0.25, x + w / 2, 0.12, z + 0.25, true);
    box(F.wood, x - w / 2 + 0.08, 0.12, z - 0.18, x + w / 2 - 0.08, 0.22, z + 0.18);
    const pw = w / 3;
    for (let k = 0; k < 3; k++) {
      const a = x - w / 2 + k * pw, hh = k === 1 ? h : h * 0.86;
      box(F.wood, a + 0.01, 0.22, z - 0.04, a + 0.06, 0.22 + hh, z + 0.04);
      box(F.wood, a + pw - 0.06, 0.22, z - 0.04, a + pw - 0.01, 0.22 + hh, z + 0.04);
      box(F.wood, a + 0.01, 0.22 + hh - 0.06, z - 0.04, a + pw - 0.01, 0.22 + hh, z + 0.04);
      box(F.screen, a + 0.07, 0.3, z - 0.015, a + pw - 0.07, 0.14 + hh, z + 0.015);
      for (let i = 1; i < 4; i++) box(F.gilt, a + pw * i / 4 - 0.006, 0.3, z + 0.016, a + pw * i / 4 + 0.006, 0.14 + hh, z + 0.022);
    }
    box(F.gilt, x - pw / 2, h + 0.22, z - 0.06, x + pw / 2, h + 0.3, z + 0.06);
    sph(F.gilt, x, h + 0.36, z, 0.06);
  };
  const kang = (x0, z0, x1, z1, end) => {
    sleep("kang", x0, z0, x1, z1, 0.56);
    box(F.brick, x0, 0, z0, x1, 0.5, z1, true);
    box(F.lac, x0 - 0.03, 0.44, z1 - 0.06, x1 + 0.03, 0.56, z1 + 0.03);
    box(F.felt, x0 + 0.03, 0.5, z0 + 0.03, x1 - 0.03, 0.56, z1 - 0.08);
    box(F.cloth, x0 + 0.12, 0.56, z0 + 0.12, x1 - 0.12, 0.59, z1 - 0.2);
    const kx = end === "x0" ? x0 + 0.6 : end === "x1" ? x1 - 0.6 : (x0 + x1) / 2, kz = (z0 + z1) / 2;
    table(kx, kz, 0.9, 0.6, 0.86, F.huali, false); box(F.huali, kx - 0.5, 0.86, kz - 0.34, kx + 0.5, 0.9, kz + 0.34);
    cyl(F.porc, kx - 0.25, 0.94, kz, 0.05, 0.08, 12); cyl(F.blue, kx + 0.22, 0.93, kz + 0.1, 0.04, 0.06, 12);
    for (const sx of [-1, 1]) cyl(F.silkY, kx + sx * 0.85, 0.68, z0 + 0.25, 0.12, 0.55, 12, "x");
    box(F.felt, x0 + 0.15, 0.59, z0 + 0.15, x0 + 0.95, 0.66, z0 + 0.55);
    box(F.silkY, x0 + 0.18, 0.66, z0 + 0.18, x0 + 0.92, 0.72, z0 + 0.52);
  };
  const sleep = (k, x0, z0, x1, z1, top) => { const Ls = window.__bfSleep || (window.__bfSleep = []), b = aabb(p, x0, 0, z0, x1, 0, z1), c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), ccx = (x0 + x1) / 2, ccz = (z0 + z1) / 2;
    Ls.push({ k, hall: kind, c: [+((p.x || 0) + ccx * c + ccz * s).toFixed(3), +((p.z || 0) - ccx * s + ccz * c).toFixed(3)], rot: p.rot || 0, w: +(x1 - x0).toFixed(3), d: +(z1 - z0).toFixed(3), top: +((p.y || 0) + y0 + top).toFixed(3), box: [b[0], b[2], b[3], b[5]], hx: p.x || 0, hz: p.z || 0, front: +(z1).toFixed(3) }); };
  const curtain = (x0, x1, z, ya, yb, gathered) => {
    const n = Math.max(4, Math.round(Math.abs(x1 - x0) / 0.08)), ccx = (x0 + x1) / 2;
    for (let i = 0; i < n; i++) {
      const f0 = i / n, f1 = (i + 1) / n, zz = z + (i % 2 ? 0.03 : -0.03);
      let a0 = x0 + (x1 - x0) * f0, a1 = x0 + (x1 - x0) * f1;
      if (gathered) { a0 = ccx + (a0 - ccx) * 0.55; a1 = ccx + (a1 - ccx) * 0.55; }
      box(F.silk, Math.min(a0, a1), ya, zz - 0.012, Math.max(a0, a1), yb, zz + 0.012);
    }
    if (gathered) box(F.gilt, ccx - 0.06, ya + 0.35, z - 0.04, ccx + 0.06, ya + 0.39, z + 0.04);
  };
  const bed = (x, z0, w, d) => {
    const z1 = z0 + d, H = 2.25, hb = 0.5; sleep("bed", x - w / 2, z0, x + w / 2, z1, 0.62);
    box(F.lac, x - w / 2, 0, z0, x + w / 2, hb, z1, true);
    box(F.lac, x - w / 2 + 0.03, hb - 0.1, z1 - 0.03, x + w / 2 - 0.03, hb, z1 + 0.01);
    for (const sx of [-1, 1]) for (const zz of [z0 + 0.04, z1 - 0.04]) box(F.huali, x + sx * (w / 2 - 0.04) - 0.035, hb, zz - 0.035, x + sx * (w / 2 - 0.04) + 0.035, H, zz + 0.035);
    for (const sx of [-0.3, 0.3]) box(F.huali, x + sx * w - 0.03, hb, z1 - 0.07, x + sx * w + 0.03, H, z1 - 0.01);
    box(F.huali, x - w / 2, H - 0.05, z0, x + w / 2, H, z1);
    for (const zz of [z0 + 0.02, z1 - 0.02]) {
      box(F.gilt, x - w / 2, H - 0.32, zz - 0.02, x + w / 2, H - 0.28, zz + 0.02);
      const n = Math.max(6, Math.round(w / 0.07));
      for (let i = 0; i <= n; i++) { const xx = x - w / 2 + 0.04 + i * (w - 0.08) / n; box(F.huali, xx - 0.007, H - 0.28, zz - 0.012, xx + 0.007, H - 0.05, zz + 0.012); }
      for (let i = 0; i < Math.floor(w / 0.25); i++) sph(F.gilt, x - w / 2 + 0.12 + i * 0.25, H - 0.17, zz, 0.045);
    }
    box(F.huali, x - w / 2 + 0.04, hb, z0 + 0.02, x + w / 2 - 0.04, hb + 0.9, z0 + 0.05);
    for (const sx of [-1, 1]) {
      const xx = x + sx * (w / 2 - 0.04);
      for (let i = 0; i < 9; i++) { const zz = z0 + 0.1 + i * (d - 0.2) / 8; box(F.huali, xx - 0.01, hb, zz - 0.008, xx + 0.01, hb + 0.5, zz + 0.008); }
      box(F.huali, xx - 0.02, hb + 0.48, z0 + 0.05, xx + 0.02, hb + 0.52, z1 - 0.05);
      const gx0 = x + sx * 0.3 * w, gx1 = x + sx * (w / 2 - 0.04);
      for (let i = 1; i < 6; i++) { const xx2 = gx0 + (gx1 - gx0) * i / 6; box(F.gilt, xx2 - 0.008, hb, z1 - 0.05, xx2 + 0.008, H - 0.32, z1 - 0.02); }
      box(F.gilt, Math.min(gx0, gx1), hb + 1.0, z1 - 0.05, Math.max(gx0, gx1), hb + 1.04, z1 - 0.02);
    }
    box(F.felt, x - w / 2 + 0.08, hb, z0 + 0.08, x + w / 2 - 0.08, hb + 0.1, z1 - 0.1);
    box(F.cloth, x - w / 2 + 0.1, hb + 0.1, z0 + 0.1, x + w / 2 - 0.1, hb + 0.13, z1 - 0.12);
    for (let k = 0; k < 3; k++) box(k === 1 ? F.silkY : F.felt, x - 0.55, hb + 0.13 + k * 0.07, z0 + 0.12, x + 0.55, hb + 0.2 + k * 0.07, z0 + 0.48);
    box(F.silkY, x - w / 2 + 0.12, hb + 0.13, z0 + 0.55, x - w / 2 + 0.72, hb + 0.26, z0 + 0.85);
    curtain(x - w / 2 + 0.06, x + w / 2 - 0.06, z0 + 0.08, hb + 0.9, H - 0.32, false);
    for (const sx of [-1, 1]) curtain(x + sx * (w / 2 - 0.45), x + sx * (w / 2 - 0.08), z1 - 0.08, hb + 0.2, H - 0.32, true);
  };
  const dresser = (x, z) => {
    table(x, z, 0.9, 0.5, 0.8, F.huali, true);
    box(F.huali, x - 0.24, 0.8, z - 0.18, x + 0.24, 0.9, z + 0.1);
    for (const sx of [-1, 1]) box(F.huali, x + sx * 0.2 - 0.02, 0.9, z - 0.14, x + sx * 0.2 + 0.02, 1.42, z - 0.1);
    box(F.huali, x - 0.24, 1.4, z - 0.14, x + 0.24, 1.46, z - 0.1);
    geo(F.bronze, new THREE.CylinderGeometry(0.18, 0.18, 0.02, 24).rotateX(Math.PI / 2).translate(x, 1.2, z - 0.11));
    geo(F.porc, new THREE.TorusGeometry(0.18, 0.015, 8, 24).translate(x, 1.2, z - 0.1));
    box(F.lac, x + 0.26, 0.8, z - 0.12, x + 0.42, 0.92, z + 0.05); box(F.gilt, x + 0.32, 0.92, z - 0.04, x + 0.36, 0.96, z + 0.01);
    box(F.lac, x - 0.42, 0.8, z - 0.1, x - 0.28, 0.88, z + 0.05);
    vase(x - 0.34, 0.8, z + 0.14, 0.26, F.celadon);
  };
  const duobaoge = (x, z0, w) => {
    const d = 0.55, h = 2.35, z1 = z0 + d, t = 0.025;
    box(F.wood, x - w / 2, 0, z0, x + w / 2, 0.1, z1, true);
    box(F.wood, x - w / 2, h - 0.06, z0, x + w / 2, h, z1);
    for (const sx of [-1, 1]) box(F.wood, sx > 0 ? x + w / 2 - t : x - w / 2, 0, z0, sx > 0 ? x + w / 2 : x - w / 2 + t, h, z1);
    box(F.wood, x - w / 2, 0.1, z0, x + w / 2, h - 0.06, z0 + 0.015);
    box(F.gilt, x - w / 2, 0.08, z1 - 0.004, x + w / 2, 0.1, z1 + 0.002);
    box(F.gilt, x - w / 2, h - 0.06, z1 - 0.004, x + w / 2, h - 0.04, z1 + 0.002);
    const rows = [0.1, 0.72, 1.28, 1.78, h - 0.06];
    for (let r = 0; r < rows.length - 1; r++) {
      const ya = rows[r], yb = rows[r + 1], splitx = x + (r % 2 ? -0.12 : 0.14);
      if (r > 0) box(F.wood, x - w / 2, ya - t / 2, z0, x + w / 2, ya + t / 2, z1);
      box(F.wood, splitx - t / 2, ya, z0, splitx + t / 2, yb, z1);
      const cells = [[x - w / 2 + t, splitx - t / 2], [splitx + t / 2, x + w / 2 - t]];
      cells.forEach(([a, b], ci) => {
        const ccx = (a + b) / 2, pick = (r * 2 + ci) % 5;
        if (pick === 0) vase(ccx, ya + 0.02, z0 + d / 2, Math.min((yb - ya) * 0.78, 0.44), ci ? F.blue : F.celadon);
        else if (pick === 1) { lathe(F.bronze, ccx, ya + 0.08, z0 + d / 2, [[0.001, 0], [0.09, 0.02], [0.11, 0.1], [0.08, 0.16], [0.1, 0.18]], 14); for (const sx of [-1, 1]) cyl(F.bronze, ccx + sx * 0.07, ya + 0.04, z0 + d / 2, 0.015, 0.08, 8); }
        else if (pick === 2) books(a + 0.02, b - 0.02, ya + 0.02, z0 + d / 2);
        else if (pick === 3) { box(F.brick, ccx - 0.14, ya + 0.02, z0 + d / 2 - 0.09, ccx + 0.14, ya + 0.1, z0 + d / 2 + 0.09); rod(F.wood, [ccx, ya + 0.1, z0 + d / 2], [ccx + 0.08, ya + 0.34, z0 + d / 2], 0.02); sph(F.leaf, ccx + 0.1, ya + 0.4, z0 + d / 2, 0.11); sph(F.leaf, ccx - 0.04, ya + 0.32, z0 + d / 2 + 0.05, 0.08); }
        else { lathe(F.blue, ccx, ya + 0.02, z0 + d / 2, [[0.04, 0], [0.1, 0.03], [0.11, 0.07], [0.001, 0.07]], 14); box(F.jade, ccx - 0.12, ya + 0.12, z0 + d / 2 - 0.02, ccx + 0.1, ya + 0.15, z0 + d / 2 + 0.02); sph(F.jade, ccx + 0.12, ya + 0.16, z0 + d / 2, 0.04); }
      });
    }
  };
  const shelf = (x, z0, w) => {
    const d = 0.34, h = 1.95, z1 = z0 + d, t = 0.025;
    for (const sx of [-1, 1]) box(F.bamboo, sx > 0 ? x + w / 2 - t : x - w / 2, 0, z0, sx > 0 ? x + w / 2 : x - w / 2 + t, h, z1, true);
    box(F.bamboo, x - w / 2, h - t, z0, x + w / 2, h, z1); box(F.bamboo, x - w / 2, 0, z0, x + w / 2, 0.08, z1);
    box(F.bamboo, x - w / 2, 0.08, z0, x + w / 2, h, z0 + 0.012);
    for (let r = 1; r < 4; r++) { const yy = 0.08 + (h - 0.1) * r / 4; box(F.bamboo, x - w / 2, yy - t / 2, z0, x + w / 2, yy + t / 2, z1); }
    for (let r = 0; r < 4; r++) books(x - w / 2 + 0.04, x + w / 2 - 0.04, 0.1 + (h - 0.1) * r / 4, z0 + d / 2);
  };
  const scroll = (x, z) => {
    box(F.screen, x - 0.34, 1.05, z, x + 0.34, 2.25, z + 0.02);
    box(F.book, x - 0.38, 2.25, z - 0.005, x + 0.38, 2.42, z + 0.025);
    box(F.book, x - 0.38, 0.88, z - 0.005, x + 0.38, 1.05, z + 0.025);
    cyl(F.wood, x, 0.86, z + 0.01, 0.025, 0.84, 10, "x");
    for (let i = 0; i < 4; i++) rod(F.leaf, [x - 0.2 + i * 0.05, 1.15, z + 0.03], [x - 0.05 + i * 0.08, 1.95, z + 0.03], 0.008);
  };
  const lantern = (x, z, topY = 3.1) => {
    cyl(F.gilt, x, topY - 0.18, z, 0.012, 0.36, 8);
    geo(F.paper, new THREE.CylinderGeometry(0.2, 0.2, 0.42, 6).translate(x, topY - 0.58, z));
    geo(F.gilt, new THREE.CylinderGeometry(0.23, 0.16, 0.07, 6).translate(x, topY - 0.34, z));
    geo(F.gilt, new THREE.CylinderGeometry(0.16, 0.23, 0.07, 6).translate(x, topY - 0.82, z));
    cyl(F.felt, x, topY - 0.98, z, 0.03, 0.24, 8);
  };
  const luohan = (x, z, w = 1.9) => {
    const d = 0.85, h = 0.45;
    table(x, z, w, d, h, F.huali, true);
    box(F.felt, x - w / 2 + 0.05, h, z - d / 2 + 0.05, x + w / 2 - 0.05, h + 0.06, z + d / 2 - 0.12);
    box(F.huali, x - w / 2, h, z - d / 2, x + w / 2, h + 0.4, z - d / 2 + 0.05);
    for (const sx of [-1, 1]) box(F.huali, sx > 0 ? x + w / 2 - 0.05 : x - w / 2, h, z - d / 2 + 0.05, sx > 0 ? x + w / 2 : x - w / 2 + 0.05, h + 0.3, z + d / 2);
    for (let i = 1; i < 8; i++) box(F.gilt, x - w / 2 + i * w / 8 - 0.008, h + 0.04, z - d / 2 + 0.045, x - w / 2 + i * w / 8 + 0.008, h + 0.36, z - d / 2 + 0.055);
    table(x, z + 0.02, 0.8, 0.5, h + 0.36, F.huali, false);
    for (const sx of [-1, 1]) cyl(F.silkY, x + sx * (w / 2 - 0.25), h + 0.16, z - d / 2 + 0.18, 0.09, 0.36, 12, "x");
  };
  const desk = (x, z, w) => {
    table(x, z, w, 0.65, 0.82, F.huali, true);
    books(x - w / 2 + 0.05, x - 0.05, 0.82, z - 0.12);
    box(F.page, x - 0.05, 0.82, z - 0.16, x + 0.32, 0.845, z + 0.14);
    cyl(F.blue, x + w * 0.34, 0.9, z - 0.12, 0.055, 0.16, 14);
    for (let i = 0; i < 4; i++) rod(F.wood, [x + w * 0.34, 0.95, z - 0.12], [x + w * 0.34 + (i - 1.5) * 0.025, 1.18, z - 0.12 + (i % 2) * 0.03], 0.006);
    box(F.brick, x + 0.38, 0.82, z + 0.08, x + 0.5, 0.87, z + 0.2);
    chair(x, z - 0.75, 1);
  };
  if (window.__bintRoom) {
    const W = (x, y, z) => { const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0); return [(p.x || 0) + x * c + z * s, (p.y || 0) + y, (p.z || 0) - x * s + z * c]; };
    const yl = y0 + Math.min(2.4, (p.colH || 3.6) * 0.62), pts = [W(cx(mid), yl, zb + 1.8)];
    if (nb >= 3) pts.push(W(cx(mid + 1), yl, zb + 1.4), W(cx(mid - 1), yl, zb + 1.6));
    window.__bintRoom(`${kind}@${(p.x || 0).toFixed(1)},${(p.z || 0).toFixed(1)}`, aabb(p, -hx, y0 - 0.3, zb - 0.1, hx, y0 + (p.colH || 3.6) + 0.6, zf + 0.45), pts);
  }
  const deep = zf - zb, bw = (i) => bays[i], ceilTop = Math.min(3.3, (p.colH || 3.6) - 0.25);
  if (kind === "hou") {
    const i = mid, x = cx(i);
    zuoping(x, zb + 0.35, Math.min(bw(i) - 0.6, 3.0), 1.9);
    table(x, zb + 1.35, 0.95, 0.95, 0.86); chair(x - 0.85, zb + 1.35, 1); chair(x + 0.85, zb + 1.35, 1);
    stool(x - 0.75, zb + 2.15); stool(x + 0.75, zb + 2.15, F.celadon);
    lantern(x, zb + 1.35, ceilTop);
    if (nb >= 3) {
      const e = mid + 1, w = mid - 1, bwid = Math.min(bw(e) - 0.5, 2.1);
      bed(cx(e), zb + 0.05, bwid, Math.min(1.5, deep * 0.35)); dresser(cx(e) + bw(e) * 0.2, zf - 0.55);
      duobaoge(cx(w) - Math.min(0.65, bw(w) * 0.2), zb + 0.05, 1.0); shelf(cx(w) + Math.min(0.65, bw(w) * 0.2), zb + 0.05, 1.0); desk(cx(w), zb + 2.1, 1.3);
      scroll(cx(e) - bw(e) * 0.32, zb + 0.06); lantern(cx(e), zb + 1.5, ceilTop); lantern(cx(w), zb + 1.5, ceilTop);
    }
    if (nb >= 5) { kang(AX[0] + 0.1, zb, AX[1] - 0.1, zb + Math.min(1.9, deep * 0.45), "x0"); kang(AX[nb - 1] + 0.1, zb, AX[nb] - 0.1, zb + Math.min(1.9, deep * 0.45), "x0"); }
  } else if (kind === "pei") {
    const i = mid, x = cx(i);
    tiaoan(x, zb + 0.3, Math.min(bw(i) - 0.6, 2.4)); table(x, zb + 1.2, 0.9, 0.9, 0.86); chair(x - 0.8, zb + 1.2, 1); chair(x + 0.8, zb + 1.2, 1);
    stool(x - 0.7, zb + 1.95, F.celadon); stool(x + 0.7, zb + 1.95);
    lantern(x, zb + 1.2, ceilTop); scroll(x - bw(i) * 0.38, zb + 0.06);
    if (nb >= 3) { kang(AX[nb - 1] + 0.1, zb, AX[nb] - 0.1, zb + Math.min(1.8, deep * 0.5), "x1"); duobaoge(cx(0) - 0.55, zb + 0.05, 0.95); shelf(cx(0) + 0.55, zb + 0.05, 0.95); luohan(cx(0), zb + 2.2, Math.min(bw(0) - 0.7, 1.9)); }
  } else {
    const i = mid, x = cx(i);
    table(x, zb + 0.9, 0.8, 0.8, 0.84); chair(x - 0.7, zb + 0.9, 1); chair(x + 0.7, zb + 0.9, 1);
    stool(x, zb + 1.65); lantern(x, zb + 0.9, ceilTop); scroll(x - bw(i) * 0.36, zb + 0.06);
    if (nb >= 3) { kang(AX[nb - 1] + 0.1, zb, AX[nb] - 0.1, zb + Math.min(1.6, deep * 0.55)); duobaoge(cx(0), zb + 0.05, 0.95); }
  }
}
