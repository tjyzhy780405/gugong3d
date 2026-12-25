// 院落摆设 (2026-12-25 Muse): 石狮 / 太湖石 / 鸟笼 — 精细参数化建模, 几何按材质合并进 area 的 K 批次 (draw calls 不增).
// 材质名 bf_* : bbake 做旧跳过 (同室内家具), 不误伤. 位置为估计 (按故宫通例: 宫门/殿前石狮成对左雄右雌, 御花园太湖石, 廊下/院中鸟笼).
const THREE = window.THREE;
let MAT = null;
function mats(K) {
  if (MAT) return MAT;
  const C = (h) => new THREE.Color(h).convertSRGBToLinear();
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8, metalness: 0, envMapIntensity: 0.35 }, o));
  MAT = {
    marble: M({ map: K.tex("marble_white_d.jpg"), normalMap: K.tex("marble_white_n.jpg", null, false), normalScale: new THREE.Vector2(0.5, 0.5), color: 0xe8e2d4, roughness: 0.72, name: "bf_prop_marble" }),
    marbleD: M({ map: K.tex("marble_white_d.jpg"), color: 0xcfc8b8, roughness: 0.8, name: "bf_prop_marble_d" }),
    rock: M({ color: C(0x8d867a), roughness: 0.96, name: "bf_prop_rock" }),
    rockD: M({ color: C(0x5d574e), roughness: 1.0, name: "bf_prop_rock_d" }),
    bamboo: M({ color: C(0xb08d4f), roughness: 0.65, name: "bf_prop_bamboo" }),
    bambooD: M({ color: C(0x7d5f33), roughness: 0.7, name: "bf_prop_bamboo_d" }),
    lac: M({ color: C(0x6e1a10), roughness: 0.55, name: "bf_prop_lacquer" }),
    porc: M({ color: C(0xeef0ea), roughness: 0.25, name: "bf_prop_porc" }),
    blue: M({ color: C(0x2f4f8a), roughness: 0.3, name: "bf_prop_blue" }),
    dark: M({ color: C(0x241d16), roughness: 0.9, name: "bf_prop_dark" }),
    bird: M({ color: C(0x3e7a4a), roughness: 0.85, name: "bf_prop_bird" }),
    birdB: M({ color: C(0xe8c84a), roughness: 0.85, name: "bf_prop_bird_belly" }),
    birdW: M({ color: C(0x2c5a8a), roughness: 0.85, name: "bf_prop_bird_wing" }),
    beak: M({ color: C(0xd86a3a), roughness: 0.6, name: "bf_prop_beak" }),
  };
  return MAT;
}
// local-frame builder: geometries placed in local coords, then transformed by placement matrix into K batches
function builder(K, place) {
  const F = mats(K), uv = K.boxUV(1.2);
  const add = (m, g, u) => { K.addGeo(m, g, place, false, u ? uv : null); g.dispose(); };
  const ell = (m, x, y, z, rx, ry, rz, w = 12, h = 9, rxr = 0, ryr = 0, rzr = 0) => {
    const g = new THREE.SphereGeometry(1, Math.max(7, w - 4), Math.max(5, h - 3)); g.scale(rx, ry, rz);
    if (rxr) g.rotateX(rxr); if (ryr) g.rotateY(ryr); if (rzr) g.rotateZ(rzr);
    g.translate(x, y, z); add(m, g, true);
  };
  const box = (m, x, y, z, sx, sy, sz, rxr = 0, ryr = 0, rzr = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rxr) g.rotateX(rxr); if (ryr) g.rotateY(ryr); if (rzr) g.rotateZ(rzr);
    g.translate(x, y, z); add(m, g, true);
  };
  const cyl = (m, x, y, z, r0, r1, len, seg = 10, rxr = 0, ryr = 0, rzr = 0) => {
    const g = new THREE.CylinderGeometry(r1, r0, len, seg);
    if (rxr) g.rotateX(rxr); if (ryr) g.rotateY(ryr); if (rzr) g.rotateZ(rzr);
    g.translate(x, y, z); add(m, g, true);
  };
  // tapered limb/segment between two points
  const limb = (m, a, b, r0, r1, seg = 9) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, seg);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.applyQuaternion(q); const mid = A.add(B).multiplyScalar(0.5); g.translate(mid.x, mid.y, mid.z); add(m, g, true);
  };
  const cone = (m, x, y, z, r, len, seg = 8, rxr = 0, ryr = 0, rzr = 0) => cyl(m, x, y, z, r, 0.001, len, seg, rxr, ryr, rzr);
  const tor = (m, x, y, z, R, r, arc = Math.PI * 2, rxr = 0, ryr = 0, rzr = 0, seg = 20) => {
    const g = new THREE.TorusGeometry(R, r, 5, Math.min(seg, 18), arc);
    if (rxr) g.rotateX(rxr); if (ryr) g.rotateY(ryr); if (rzr) g.rotateZ(rzr);
    g.translate(x, y, z); add(m, g, true);
  };
  return { F, add, ell, box, cyl, limb, cone, tor };
}
const placeM = (x, y, z, rot = 0, s = 1) => {
  const m = new THREE.Matrix4().makeRotationY(rot); if (s !== 1) m.scale(new THREE.Vector3(s, s, s));
  m.setPosition(x, y, z); return m;
};
function collider(cols, x, y, z, hx, h, hz, rot = 0) {
  const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot));
  const ex = hx * c + hz * s, ez = hx * s + hz * c;
  cols.push([x - ex, y, z - ez, x + ex, y + h, z + ez]);
}

// ---------------------------------------------------------------- 石狮 (蹲狮, 面朝 +Z; male=张口戏绣球, female=闭口抚幼狮)
export function stoneLion(K, cols, x, y, z, rot, male, s = 1) {
  const B = builder(K, placeM(x, y, z, rot, s)), { F } = B, M = F.marble, D = F.marbleD;
  // 须弥座: 底枋 / 束腰(内收) / 上枋 + 枋面雕饰带 + 四角兽足
  B.box(D, 0, 0.07, 0, 1.06, 0.14, 1.30);
  B.box(M, 0, 0.20, 0, 0.92, 0.12, 1.16);
  B.box(D, 0, 0.30, 0, 0.80, 0.10, 1.02);                       // 束腰
  for (let i = -2; i <= 2; i++) B.ell(D, i * 0.16, 0.30, 0.52, 0.055, 0.04, 0.02, 8, 6);  // 束腰莲瓣浮雕(前)
  B.box(M, 0, 0.40, 0, 0.98, 0.10, 1.22);
  B.box(M, 0, 0.48, 0, 1.02, 0.06, 1.26);                       // 座面
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.ell(D, sx * 0.44, 0.05, sz * 0.56, 0.09, 0.06, 0.09, 8, 6);
  const y0 = 0.51;
  // 蹲坐身: 后臀丰满、前胸挺起、背脊斜收
  B.ell(M, 0, y0 + 0.34, -0.30, 0.36, 0.36, 0.38, 16, 12);     // 臀
  B.ell(M, 0, y0 + 0.52, -0.02, 0.33, 0.44, 0.34, 16, 12);     // 躯干
  B.ell(M, 0, y0 + 0.66, 0.16, 0.30, 0.36, 0.26, 16, 12);      // 胸
  for (const sx of [-1, 1]) {
    B.ell(M, sx * 0.30, y0 + 0.30, -0.34, 0.20, 0.32, 0.34, 14, 10);          // 后腿大腿
    B.ell(M, sx * 0.34, y0 + 0.09, -0.02, 0.13, 0.09, 0.30, 12, 8);           // 后爪前伸
    for (let i = -1; i <= 1; i++) B.cone(M, sx * 0.34 + i * 0.07, y0 + 0.05, 0.30, 0.028, 0.09, 6, Math.PI / 2.3);
    B.limb(M, [sx * 0.21, y0 + 0.72, 0.24], [sx * 0.23, y0 + 0.14, 0.34], 0.115, 0.095, 12);  // 前腿直立
    B.ell(M, sx * 0.23, y0 + 0.07, 0.42, 0.12, 0.075, 0.17, 12, 8);           // 前爪
    for (let i = -1; i <= 1; i++) B.cone(M, sx * 0.23 + i * 0.07, y0 + 0.045, 0.60, 0.026, 0.085, 6, Math.PI / 2.3);
    B.tor(D, sx * 0.225, y0 + 0.30, 0.315, 0.105, 0.022, Math.PI * 2, Math.PI / 2 - 0.18, 0, 0, 16); // 腿环纹
  }
  // 尾巴: 自臀侧盘绕至后爪旁, 尾尖簇毛
  const tail = [[0.30, y0 + 0.55, -0.58], [0.44, y0 + 0.34, -0.52], [0.47, y0 + 0.16, -0.30], [0.44, y0 + 0.08, -0.05]];
  for (let i = 0; i < tail.length - 1; i++) B.limb(M, tail[i], tail[i + 1], 0.055, 0.045, 8);
  B.ell(M, 0.43, y0 + 0.10, 0.02, 0.085, 0.11, 0.085, 10, 8);
  // 头: 圆颅、阔口、鼻梁、眉弓、圆眼、耳、鬃毛卷、须
  const hy = y0 + 1.06, hz = 0.20;
  B.ell(M, 0, hy, hz, 0.27, 0.27, 0.26, 18, 14);               // 颅
  B.ell(M, 0, hy - 0.10, hz + 0.20, 0.20, 0.15, 0.16, 14, 10); // 吻部
  B.box(M, 0, hy + 0.08, hz + 0.24, 0.15, 0.10, 0.12);         // 鼻梁
  B.ell(D, 0, hy + 0.10, hz + 0.31, 0.085, 0.05, 0.045, 10, 8);// 鼻头
  for (const sx of [-1, 1]) {
    B.ell(D, sx * 0.045, hy + 0.075, hz + 0.35, 0.022, 0.018, 0.015, 8, 6);   // 鼻孔
    B.ell(M, sx * 0.13, hy + 0.13, hz + 0.20, 0.085, 0.045, 0.06, 10, 8, 0, 0, sx * -0.35); // 眉弓
    B.ell(M, sx * 0.125, hy + 0.055, hz + 0.235, 0.052, 0.052, 0.04, 12, 9);  // 眼球
    B.ell(F.dark, sx * 0.125, hy + 0.055, hz + 0.272, 0.020, 0.020, 0.012, 8, 6); // 瞳
    B.ell(M, sx * 0.24, hy + 0.17, hz - 0.02, 0.075, 0.10, 0.045, 10, 8, 0, 0, sx * 0.4); // 耳
    B.ell(D, sx * 0.255, hy + 0.17, hz - 0.01, 0.04, 0.06, 0.02, 8, 6, 0, 0, sx * 0.4);
    // 须: 三缕自吻侧下垂
    for (let i = 0; i < 3; i++) B.limb(M, [sx * (0.15 + i * 0.03), hy - 0.12 - i * 0.02, hz + 0.26], [sx * (0.20 + i * 0.045), hy - 0.34 - i * 0.03, hz + 0.20], 0.020, 0.008, 6);
  }
  if (male) {  // 张口: 口腔暗洞 + 上下獠牙 + 舌
    B.ell(F.dark, 0, hy - 0.16, hz + 0.30, 0.125, 0.075, 0.07, 12, 8);
    B.ell(M, 0, hy - 0.24, hz + 0.26, 0.16, 0.07, 0.14, 12, 8);              // 下颌
    B.ell(D, 0, hy - 0.20, hz + 0.32, 0.07, 0.025, 0.07, 10, 7);             // 舌
    for (const sx of [-1, 1]) {
      B.cone(M, sx * 0.10, hy - 0.13, hz + 0.34, 0.024, 0.10, 6, Math.PI);   // 上獠牙
      B.cone(M, sx * 0.085, hy - 0.20, hz + 0.34, 0.020, 0.07, 6);           // 下獠牙
    }
    for (let i = -2; i <= 2; i++) B.box(M, i * 0.045, hy - 0.095, hz + 0.345, 0.038, 0.05, 0.02); // 门齿
  } else {     // 闭口: 口线 + 下颌
    B.tor(D, 0, hy - 0.155, hz + 0.335, 0.11, 0.014, Math.PI, 0, 0, Math.PI, 16);
    B.ell(M, 0, hy - 0.21, hz + 0.24, 0.155, 0.075, 0.13, 12, 8);
    for (const sx of [-1, 1]) B.cone(M, sx * 0.10, hy - 0.17, hz + 0.33, 0.020, 0.06, 6, Math.PI);
  }
  // 鬃毛卷: 三层环绕头后与颈侧的螺旋卷 (小球+环), 额顶一簇
  const curl = (x, y, z, r) => { B.ell(M, x, y, z, r, r, r * 0.8, 9, 7); B.tor(D, x, y, z + r * 0.55, r * 0.55, r * 0.20, Math.PI * 1.6, 0, 0, 0.6, 12); };
  for (let ring = 0; ring < 3; ring++) {
    const R = 0.30 + ring * 0.055, n = 9 + ring * 2, cy = hy - ring * 0.17;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.35;
      const x = Math.sin(a) * R, zz = hz - 0.06 + Math.cos(a) * R * 0.72;
      if (zz > hz + 0.16 && Math.abs(x) < 0.24) continue;       // 脸前不长鬃
      curl(x, cy + Math.cos(a * 2) * 0.02, zz, 0.062 - ring * 0.006);
    }
  }
  for (let i = -2; i <= 2; i++) curl(i * 0.09, hy + 0.27 - Math.abs(i) * 0.025, hz - 0.02, 0.058);
  B.ell(M, 0, hy + 0.33, hz - 0.02, 0.07, 0.06, 0.07, 10, 8);  // 额顶肉髻
  // 项圈 + 铃铛
  B.tor(D, 0, y0 + 0.82, 0.14, 0.27, 0.030, Math.PI * 2, Math.PI / 2 - 0.35, 0, 0, 22);
  B.ell(M, 0, y0 + 0.60, 0.40, 0.055, 0.065, 0.055, 12, 9);
  B.box(F.dark, 0, y0 + 0.565, 0.45, 0.07, 0.012, 0.02);
  if (male) {  // 绣球: 右前爪下, 球面锦纹凸起 + 飘带
    const bx = -0.23, by = y0 + 0.16, bz = 0.52;
    B.ell(M, bx, by, bz, 0.155, 0.155, 0.155, 16, 12);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; B.ell(D, bx + Math.cos(a) * 0.13, by + Math.sin(a) * 0.10, bz + 0.09, 0.035, 0.035, 0.025, 8, 6); }
    B.tor(D, bx, by, bz, 0.155, 0.018, Math.PI * 2, Math.PI / 2, 0, 0.5, 22);
    B.tor(D, bx, by, bz, 0.155, 0.018, Math.PI * 2, 0, 0.5, 0, 22);
    B.box(M, bx - 0.16, by + 0.10, bz - 0.05, 0.05, 0.22, 0.015, 0.3, 0, 0.5);  // 飘带
    B.box(M, bx + 0.05, by + 0.20, bz - 0.10, 0.05, 0.18, 0.015, -0.2, 0, -0.4);
  } else {     // 幼狮: 左前爪下仰卧小狮
    const cx = 0.30, cy = y0 + 0.10, cz = 0.50;
    B.ell(M, cx, cy, cz, 0.11, 0.09, 0.16, 12, 9, 0.5);
    B.ell(M, cx - 0.02, cy + 0.10, cz + 0.13, 0.085, 0.085, 0.085, 12, 9);
    for (const sx of [-1, 1]) {
      B.ell(M, cx + sx * 0.07, cy + 0.17, cz + 0.10, 0.03, 0.04, 0.02, 8, 6);
      B.limb(M, [cx + sx * 0.08, cy + 0.04, cz + 0.08], [cx + sx * 0.13, cy + 0.16, cz + 0.16], 0.035, 0.028, 8);
      B.limb(M, [cx + sx * 0.09, cy - 0.02, cz - 0.10], [cx + sx * 0.14, cy + 0.06, cz - 0.16], 0.04, 0.03, 8);
    }
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; B.ell(M, cx - 0.02 + Math.sin(a) * 0.095, cy + 0.10 + Math.cos(a) * 0.07, cz + 0.09, 0.032, 0.032, 0.028, 8, 6); }
    B.limb(M, [cx, cy, cz - 0.15], [cx + 0.10, cy + 0.08, cz - 0.22], 0.025, 0.015, 7);
  }
  if (cols) collider(cols, x, y, z, 0.56 * s, 2.05 * s, 0.68 * s, rot);
}
export function lionPair(K, cols, x, y, z, rot, spread, s = 1) {
  // 左雄右雌 (面朝 +Z 时东为左): rot 旋转后左手侧
  const dx = Math.cos(rot) * spread, dz = -Math.sin(rot) * spread;
  stoneLion(K, cols, x + dx, y, z + dz, rot, true, s);
  stoneLion(K, cols, x - dx, y, z - dz, rot, false, s);
}

// ---------------------------------------------------------------- 太湖石 (瘦皱漏透: 噪声多面体 + 孔洞凹陷 + 底座)
export function taihuRock(K, cols, x, y, z, rot, s = 1, seed = 3) {
  const B = builder(K, placeM(x, y, z, rot, s)), { F } = B;
  B.box(F.rockD, 0, 0.10, 0, 1.15, 0.20, 0.95);                 // 石座
  B.box(F.marbleD, 0, 0.24, 0, 1.02, 0.09, 0.84);
  let sd = seed >>> 0; const R = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const blob = (cx, cy, cz, rx, ry, rz, detail) => {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, ph = R() * 9;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const n = 1 + 0.20 * Math.sin(3.7 * vx + ph) * Math.cos(3.1 * vz - ph) + 0.13 * Math.sin(5.3 * vy + 2.2 * vx) + 0.08 * Math.sin(9.0 * vz + ph * 2);
      p.setXYZ(i, vx * n * rx, vy * n * ry, vz * n * rz);
    }
    const ng = g.toNonIndexed(); ng.computeVertexNormals(); ng.translate(cx, cy, cz);
    B.add(F.rock, ng); g.dispose();
  };
  blob(0, 1.25, 0, 0.52, 1.05, 0.44, 3);                        // 主峰瘦高
  blob(-0.34, 0.85, 0.10, 0.34, 0.62, 0.32, 2);
  blob(0.36, 0.72, -0.06, 0.30, 0.52, 0.30, 2);
  blob(0.08, 2.05, -0.05, 0.30, 0.42, 0.27, 2);                 // 峰头
  blob(-0.18, 0.45, 0.30, 0.28, 0.34, 0.24, 2);
  // 孔洞 (漏): 深色凹洞 + 洞口石环, 正背面错落
  const holes = [[0.10, 1.55, 0.40, 0.13], [-0.22, 1.05, 0.38, 0.10], [0.28, 0.85, 0.34, 0.085], [-0.05, 0.62, 0.42, 0.09],
                 [-0.12, 1.80, -0.36, 0.11], [0.20, 1.20, -0.38, 0.09], [0.42, 1.45, 0.10, 0.08], [-0.45, 1.30, -0.05, 0.075]];
  for (const [hx, hy, hz, hr] of holes) {
    const side = Math.abs(hz) > Math.abs(hx);
    B.ell(F.rockD, hx, hy, hz, side ? hr : hr * 0.5, hr * 1.25, side ? hr * 0.5 : hr, 10, 8);
    B.tor(F.rock, hx, hy, hz + (hz > 0 ? 0.03 : -0.03), hr * 1.05, hr * 0.30, Math.PI * 2, side ? 0 : Math.PI / 2, side ? 0 : Math.PI / 2, 0.4, 14);
  }
  // 皱纹: 斜向石棱
  for (let i = 0; i < 7; i++) {
    const a = R() * Math.PI * 2, yy = 0.6 + R() * 1.5;
    B.limb(F.rock, [Math.sin(a) * 0.42, yy, Math.cos(a) * 0.36], [Math.sin(a + 0.7) * 0.36, yy + 0.35, Math.cos(a + 0.7) * 0.30], 0.045, 0.03, 6);
  }
  if (cols) collider(cols, x, y, z, 0.62 * s, 2.5 * s, 0.55 * s, rot);
}

// ---------------------------------------------------------------- 鸟笼 (竹篾笼 + 栖木小鸟; hangY = 笼顶挂点高, stand=true 带笼架)
export function birdCage(K, cols, x, y, z, rot, s = 1, stand = false) {
  const B = builder(K, placeM(x, y, z, rot, s)), { F } = B;
  const baseY = stand ? 1.55 : 0;
  if (stand) {  // 笼架: 立柱 + 弯钩 + 三足
    B.cyl(F.lac, 0, 0.85, 0, 0.035, 0.028, 1.7, 10);
    B.tor(F.lac, 0.16, 1.78, 0, 0.16, 0.022, Math.PI * 0.95, 0, 0, -0.2, 16);
    B.cyl(F.lac, 0.30, 1.66, 0, 0.014, 0.014, 0.16, 8);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; B.limb(F.lac, [0, 0.28, 0], [Math.cos(a) * 0.34, 0.02, Math.sin(a) * 0.34], 0.026, 0.018, 8); }
    B.tor(F.lac, 0, 0.30, 0, 0.16, 0.016, Math.PI * 2, Math.PI / 2, 0, 0, 18);
  }
  const cx = stand ? 0.30 : 0, cy = baseY;   // 笼底中心
  // 底盘: 青花瓷盘 + 竹圈
  B.cyl(F.porc, cx, cy + 0.035, 0, 0.235, 0.20, 0.07, 24);
  B.tor(F.blue, cx, cy + 0.055, 0, 0.225, 0.012, Math.PI * 2, Math.PI / 2, 0, 0, 28);
  B.tor(F.bambooD, cx, cy + 0.09, 0, 0.24, 0.018, Math.PI * 2, Math.PI / 2, 0, 0, 28);
  // 笼身竖篾: 下直上收, 两段微弯
  const NB = 30;
  for (let i = 0; i < NB; i++) {
    const a = i / NB * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    B.limb(F.bamboo, [cx + ca * 0.235, cy + 0.08, sa * 0.235], [cx + ca * 0.25, cy + 0.34, sa * 0.25], 0.006, 0.006, 5);
    B.limb(F.bamboo, [cx + ca * 0.25, cy + 0.34, sa * 0.25], [cx + ca * 0.205, cy + 0.56, sa * 0.205], 0.006, 0.005, 5);
    B.limb(F.bamboo, [cx + ca * 0.205, cy + 0.56, sa * 0.205], [cx + ca * 0.085, cy + 0.72, sa * 0.085], 0.005, 0.004, 5);
  }
  for (const [ry, rr] of [[0.20, 0.245], [0.34, 0.252], [0.47, 0.232], [0.56, 0.207], [0.66, 0.145]])
    B.tor(F.bambooD, cx, cy + ry, 0, rr, 0.009, Math.PI * 2, Math.PI / 2, 0, 0, 30);
  // 笼门 (正面小框 + 插销)
  B.box(F.bambooD, cx, cy + 0.30, 0.252, 0.16, 0.26, 0.012);
  B.box(F.bamboo, cx, cy + 0.30, 0.260, 0.13, 0.22, 0.006);
  B.cyl(F.lac, cx + 0.05, cy + 0.30, 0.268, 0.010, 0.010, 0.07, 8);
  // 笼顶: 提梁座 + 铜环 + 挂钩
  B.cyl(F.bambooD, cx, cy + 0.735, 0, 0.075, 0.055, 0.05, 16);
  B.tor(F.lac, cx, cy + 0.82, 0, 0.055, 0.011, Math.PI * 2, 0, 0, 0, 18);
  if (!stand) B.cyl(F.dark, cx, cy + 1.02, 0, 0.008, 0.008, 0.30, 6);   // 挂绳向上
  // 栖木 + 食水杯
  B.cyl(F.bambooD, cx, cy + 0.30, 0, 0.014, 0.014, 0.42, 8, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) {
    B.cyl(F.porc, cx + sx * 0.17, cy + 0.17, 0.10, 0.038, 0.045, 0.055, 14);
    B.tor(F.blue, cx + sx * 0.17, cy + 0.195, 0.10, 0.043, 0.006, Math.PI * 2, Math.PI / 2, 0, 0, 16);
  }
  // 小鸟 (绣眼): 身/腹/头/眼圈/喙/翅/尾/爪, 立栖木
  const bx = cx - 0.03, by = cy + 0.40;
  B.ell(F.bird, bx, by, 0, 0.055, 0.062, 0.085, 14, 10, -0.5);
  B.ell(F.birdB, bx, by - 0.035, 0.035, 0.045, 0.05, 0.06, 12, 9, -0.5);
  B.ell(F.bird, bx, by + 0.085, 0.055, 0.045, 0.045, 0.045, 14, 10);
  B.cone(F.beak, bx, by + 0.08, 0.115, 0.013, 0.05, 8, Math.PI / 2);
  for (const sx of [-1, 1]) {
    B.tor(F.porc, bx + sx * 0.040, by + 0.095, 0.075, 0.014, 0.004, Math.PI * 2, 0, Math.PI / 2, 0, 12); // 白眼圈
    B.ell(F.dark, bx + sx * 0.042, by + 0.095, 0.075, 0.008, 0.008, 0.008, 8, 6);
    B.ell(F.birdW, bx + sx * 0.052, by + 0.01, -0.01, 0.016, 0.045, 0.075, 10, 8, -0.45, 0, sx * 0.15);   // 翅
    B.limb(F.beak, [bx + sx * 0.02, by - 0.07, 0.01], [bx + sx * 0.025, cy + 0.315, 0.01], 0.005, 0.004, 5); // 腿
    for (let i = -1; i <= 1; i++) B.limb(F.beak, [bx + sx * 0.025, cy + 0.315, 0.01], [bx + sx * 0.025 + i * 0.014, cy + 0.305, 0.035], 0.003, 0.002, 4);
  }
  B.box(F.birdW, bx, by - 0.045, -0.115, 0.045, 0.012, 0.11, 0.55);   // 尾羽
  B.box(F.bird, bx, by - 0.035, -0.11, 0.03, 0.010, 0.10, 0.55);
  if (cols && stand) collider(cols, x, y, z, 0.42 * s, 2.3 * s, 0.42 * s, rot);
}
