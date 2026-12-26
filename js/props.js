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

// ---------------------------------------------------------------- 奉先殿 / 毓庆宫 / 斋宫 内部陈设 (2026-12-26 Muse)
// 用户实机确认三院内部为空后补。奉先殿原状无照片, 按故宫文字记载复原 (前殿列圣列后龙凤神宝座/笾豆案/香帛案/祝案/尊案,
// 后殿九室神龛/神牌/宝床/宝椅/楎椸/供案/灯檠), 尺寸位置估计; 毓庆宫按皇子居所 (惇本殿受礼/毓庆宫书房寝殿/继德堂起居),
// 斋宫按皇帝斋戒居所 (正殿宝座/诚肃殿寝殿/书案/铜人斋戒牌). 家具形制同大观园移植 (翘头案/官帽椅/架子床/多宝格/书架).
// 全部几何进 area K 批次按材质合并 (draw calls 只增材质数), 低段数, 不投阴影 (addGeo shadow=false).
function courtMats(K) {
  const F = mats(K);
  if (!F.wood) {
    const C = (h) => new THREE.Color(h).convertSRGBToLinear();
    const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.65, metalness: 0, envMapIntensity: 0.35 }, o));
    Object.assign(F, {
      wood: M({ color: C(0x3a1e16), roughness: 0.5, name: "bf_court_zitan" }),
      huali: M({ color: C(0x9a6a3a), roughness: 0.55, name: "bf_court_huali" }),
      gilt: M({ color: C(0xc9a04a), roughness: 0.42, metalness: 0.55, name: "bf_court_gilt" }),
      goldD: M({ color: C(0x8a6a2a), roughness: 0.5, metalness: 0.4, name: "bf_court_gold_d" }),
      red: M({ color: C(0x8a2018), roughness: 0.6, name: "bf_court_red" }),
      yellow: M({ color: C(0xd8a820), roughness: 0.85, name: "bf_court_yellow_silk" }),
      silk: M({ color: C(0xc98a8a), roughness: 0.9, name: "bf_court_silk" }),
      cloth: M({ color: C(0xe8e2d2), roughness: 0.95, name: "bf_court_cloth" }),
      paper: M({ color: C(0xe9dfc6), roughness: 0.9, name: "bf_court_paper" }),
      bronze: M({ color: C(0x6b6a52), roughness: 0.38, metalness: 0.7, name: "bf_court_bronze" }),
      book: M({ color: C(0x2e3f5c), roughness: 0.85, name: "bf_court_book" }),
      bookY: M({ color: C(0x9a7a3a), roughness: 0.85, name: "bf_court_book_y" }),
      carpet: M({ color: C(0x7a1e1e), roughness: 0.98, name: "bf_court_carpet" }),
      jade: M({ color: C(0xcfe0c8), roughness: 0.35, name: "bf_court_jade" }),
    });
  }
  return F;
}
// generic pieces in a builder frame (local +z = front/south)
function pieces(B) {
  const F = B.F;
  const table = (x, z, w, d, h, m = F.wood) => {   // 条案/供案: 面板+牙板+四腿+横枨
    B.box(m, x, h - 0.03, z, w, 0.06, d); B.box(m, x, h - 0.11, z + d / 2 - 0.03, w - 0.1, 0.1, 0.04);
    B.box(m, x, h - 0.11, z - d / 2 + 0.03, w - 0.1, 0.1, 0.04);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(m, x + sx * (w / 2 - 0.07), (h - 0.06) / 2, z + sz * (d / 2 - 0.07), 0.07, h - 0.06, 0.07);
    B.box(m, x, 0.14, z + d / 2 - 0.07, w - 0.14, 0.04, 0.03); B.box(m, x, 0.14, z - d / 2 + 0.07, w - 0.14, 0.04, 0.03);
  };
  const qiaotou = (x, z, w) => { table(x, z, w, 0.45, 0.88); for (const sx of [-1, 1]) { B.box(F.wood, x + sx * (w / 2 - 0.04), 0.92, z, 0.08, 0.09, 0.45); } };
  const chair = (x, z, rot = 0, m = F.huali) => {  // 官帽椅 (rot 0 面朝南)
    const c = Math.cos(rot), s = Math.sin(rot), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const bx = (lx, y, lz, sx, sy, sz) => { const [wx, wz] = L(lx, lz); B.box(m, wx, y, wz, Math.abs(sx * c) + Math.abs(sz * s), sy, Math.abs(sx * s) + Math.abs(sz * c)); };
    bx(0, 0.5, 0, 0.58, 0.05, 0.46);
    for (const sx of [-1, 1]) { bx(sx * 0.25, 0.25, 0.19, 0.05, 0.5, 0.05); bx(sx * 0.25, 0.52, -0.19, 0.05, 1.04, 0.05); bx(sx * 0.25, 0.72, 0, 0.045, 0.04, 0.42); }
    bx(0, 1.02, -0.19, 0.62, 0.07, 0.05); bx(0, 0.78, -0.19, 0.16, 0.34, 0.03); bx(0, 0.16, 0.19, 0.5, 0.04, 0.03);
  };
  const throne = (x, z, s = 1, m = F.gilt) => {   // 宝座: 须弥座+座面黄垫+屏风式靠背+扶手龙头
    B.box(F.goldD, x, 0.14 * s, z, 1.7 * s, 0.28 * s, 1.15 * s); B.box(m, x, 0.34 * s, z, 1.5 * s, 0.14 * s, 1.0 * s);
    B.box(F.yellow, x, 0.47 * s, z + 0.05 * s, 1.25 * s, 0.13 * s, 0.85 * s);
    B.box(m, x, 1.15 * s, z - 0.48 * s, 1.45 * s, 1.5 * s, 0.1 * s);
    B.box(F.red, x, 1.18 * s, z - 0.42 * s, 1.2 * s, 1.24 * s, 0.04 * s);
    for (let i = -2; i <= 2; i++) B.ell(F.gilt, x + i * 0.26 * s, 1.55 * s, z - 0.39 * s, 0.09 * s, 0.11 * s, 0.03 * s, 8, 6);
    B.box(m, x, 1.95 * s, z - 0.48 * s, 1.6 * s, 0.12 * s, 0.14 * s);
    for (const sx of [-1, 1]) {
      B.box(m, x + sx * 0.68 * s, 0.72 * s, z, 0.12 * s, 0.5 * s, 0.95 * s);
      B.ell(m, x + sx * 0.68 * s, 1.02 * s, z + 0.5 * s, 0.11 * s, 0.1 * s, 0.16 * s, 8, 6);   // 扶手龙头
      B.cone(m, x + sx * 0.68 * s, 1.14 * s, z + 0.42 * s, 0.035 * s, 0.16 * s, 6, -0.6);
    }
    B.box(F.wood, x, 0.09 * s, z + 0.85 * s, 0.9 * s, 0.18 * s, 0.35 * s);   // 脚踏
  };
  const screen = (x, z, w, h, m = F.wood) => {
    B.box(m, x, h / 2, z, w, h, 0.07); B.box(F.paper, x, h / 2, z + 0.045, w - 0.24, h - 0.24, 0.02);
    B.box(F.gilt, x, h - 0.05, z + 0.05, w - 0.1, 0.05, 0.02);
    for (const sx of [-1, 1]) B.box(m, x + sx * (w / 2 - 0.2), 0.06, z, 0.1, 0.12, 0.5);
  };
  const lampStand = (x, z, h = 1.5) => {   // 灯檠/宫灯架
    B.cyl(F.bronze, x, 0.04, z, 0.16, 0.2, 0.08, 10); B.cyl(F.bronze, x, h / 2, z, 0.025, 0.025, h, 8);
    B.box(F.paper, x, h + 0.16, z, 0.3, 0.34, 0.3); B.box(F.wood, x, h + 0.35, z, 0.36, 0.04, 0.36); B.box(F.wood, x, h - 0.03, z, 0.36, 0.04, 0.36);
  };
  const censer = (x, y, z, s = 1) => {     // 香炉鼎
    B.ell(F.bronze, x, y + 0.22 * s, z, 0.24 * s, 0.17 * s, 0.24 * s, 12, 8);
    B.cyl(F.bronze, x, y + 0.4 * s, z, 0.2 * s, 0.23 * s, 0.07 * s, 12);
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; B.cyl(F.bronze, x + Math.cos(a) * 0.15 * s, y + 0.07 * s, z + Math.sin(a) * 0.15 * s, 0.03 * s, 0.04 * s, 0.15 * s, 7); }
    for (const sx of [-1, 1]) B.tor(F.bronze, x + sx * 0.25 * s, y + 0.42 * s, z, 0.07 * s, 0.018 * s, Math.PI, 0, Math.PI / 2, 0, 12);
  };
  const vase = (x, y, z, h = 0.5, m = F.blue) => {
    B.ell(m, x, y + h * 0.32, z, h * 0.24, h * 0.32, h * 0.24, 11, 8);
    B.cyl(m, x, y + h * 0.78, z, h * 0.11, h * 0.16, h * 0.45, 10);
  };
  const booksRow = (x, y, z, w) => { let cx = x - w / 2; for (let i = 0; cx < x + w / 2 - 0.05 && i < 16; i++) { const bw = 0.045 + ((i * 29) % 4) * 0.012; B.box(i % 3 ? F.book : F.bookY, cx + bw / 2, y + 0.13, z, bw, 0.26, 0.17); cx += bw + 0.012; } };
  const shelf = (x, z, w, rot = 0) => {    // 书架/多宝格 (rot 0 背靠北墙面朝南)
    const c = Math.cos(rot), s = Math.sin(rot), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const bx = (lx, y, lz, sx, sy, sz, m = F.wood) => { const [wx, wz] = L(lx, lz); B.box(m, wx, y, wz, Math.abs(sx * c) + Math.abs(sz * s), sy, Math.abs(sx * s) + Math.abs(sz * c)); };
    for (const sx of [-1, 1]) bx(sx * (w / 2 - 0.03), 0.95, 0, 0.06, 1.9, 0.34);
    bx(0, 1.92, 0, w, 0.06, 0.38); bx(0, 0.06, 0, w, 0.12, 0.36);
    for (let r = 0; r < 3; r++) { const y = 0.55 + r * 0.45; bx(0, y, 0, w - 0.06, 0.04, 0.32); }
    for (let r = 0; r < 4; r++) { const y = 0.12 + r * 0.45; const [wx, wz] = L(0, 0.02); if (r % 2) { vase(wx - w * 0.28 * c, y, wz + w * 0.28 * s, 0.34, r === 1 ? F.blue : F.porc); } else booksRow(wx, y, wz, w - 0.3); }
  };
  const bed = (x, z, w = 1.9, d = 1.25) => {   // 架子床: 床身+被褥枕+四柱+顶架+帐幔(两侧垂帘)
    B.box(F.wood, x, 0.28, z, w, 0.34, d); B.box(F.cloth, x, 0.5, z, w - 0.1, 0.12, d - 0.1);
    B.box(F.silk, x + 0.15, 0.58, z + 0.05, w - 0.55, 0.09, d - 0.28);            // 被
    B.box(F.cloth, x - w / 2 + 0.32, 0.6, z, 0.42, 0.13, 0.6);                    // 枕
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(F.wood, x + sx * (w / 2 - 0.05), 1.15, z + sz * (d / 2 - 0.05), 0.08, 2.3, 0.08);
    B.box(F.wood, x, 2.32, z + d / 2 - 0.05, w, 0.1, 0.07); B.box(F.wood, x, 2.32, z - d / 2 + 0.05, w, 0.1, 0.07);
    B.box(F.wood, x, 2.05, z - d / 2 + 0.04, w - 0.1, 0.42, 0.04);                 // 后围板
    for (const sx of [-1, 1]) B.box(F.silk, x + sx * (w / 2 - 0.16), 1.5, z + d / 2 - 0.06, 0.3, 1.6, 0.035);  // 帐幔垂帘
    B.box(F.wood, x, 0.1, z + d / 2 + 0.22, w - 0.3, 0.2, 0.3);                   // 脚踏
  };
  const luohan = (x, z, rot = 0) => {      // 罗汉床
    const c = Math.cos(rot), s = Math.sin(rot), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const bx = (lx, y, lz, sx, sy, sz, m = F.huali) => { const [wx, wz] = L(lx, lz); B.box(m, wx, y, wz, Math.abs(sx * c) + Math.abs(sz * s), sy, Math.abs(sx * s) + Math.abs(sz * c)); };
    bx(0, 0.3, 0, 1.95, 0.42, 0.92); bx(0, 0.55, 0, 1.85, 0.1, 0.84, F.silk);
    bx(0, 0.85, -0.42, 1.95, 0.62, 0.07); for (const sx of [-1, 1]) bx(sx * 0.93, 0.78, 0, 0.07, 0.5, 0.92);
    bx(-0.55, 0.68, -0.2, 0.5, 0.16, 0.34, F.cloth);
  };
  return { table, qiaotou, chair, throne, screen, lampStand, censer, vase, booksRow, shelf, bed, luohan };
}
const courtBuilder = (K, x, y, z) => { const B = builder(K, placeM(x, y, z)); B.F = courtMats(K); return B; };

// 奉先殿: 前殿中心 (182.3,-660) 台明高1.4; 后殿中心 (182.5,-690) 台基0.5 (估计)
export function fengxianInterior(K, cols) {
  { // 前殿: 北侧一列神宝座 (九间, 列圣列后), 前设笾豆案/香帛案/祝案/尊案, 中央红毯
    const B = courtBuilder(K, 182.3, 1.4, -660), P = pieces(B), F = B.F;
    B.box(F.carpet, 0, 0.02, 2.5, 4.2, 0.035, 17);
    B.box(F.wood, 0, 0.16, -8.6, 40, 0.32, 3.4);                       // 宝座台基 (地平)
    for (let i = -4; i <= 4; i++) { P.throne(i * 4.4, -8.7, i === 0 ? 1.18 : 1.0); }
    cols.push([162.3, 1.4, -670.6, 202.3, 3.4, -667.2]);
    P.table(0, -4.6, 7.5, 0.9, 0.95, F.red);                            // 香帛案
    P.censer(-1.6, 0.95, -4.6, 1.15); P.censer(1.6, 0.95, -4.6, 1.15);
    for (const sx of [-1, 1]) { P.vase(sx * 3.1, 0.95, -4.6, 0.62, F.blue); B.cyl(F.bronze, sx * 0.55, 1.12, -4.6, 0.05, 0.09, 0.34, 9); }
    cols.push([178.4, 1.4, -665.1, 186.2, 2.6, -664.1]);
    for (const sx of [-1, 1]) {                                          // 笾豆案 (祭器) / 尊案
      P.table(sx * 8.5, -4.6, 4.6, 0.8, 0.9, F.red);
      for (let i = -2; i <= 2; i++) { B.cyl(F.bronze, sx * 8.5 + i * 0.85, 1.02, -4.6, 0.13, 0.07, 0.24, 9); B.ell(F.cloth, sx * 8.5 + i * 0.85, 1.18, -4.6, 0.12, 0.07, 0.12, 8, 6); }
      P.table(sx * 14.5, -4.6, 3.4, 0.8, 0.9, F.red);
      for (let i = -1; i <= 1; i++) P.vase(sx * 14.5 + i * 1.0, 0.9, -4.6, 0.55, F.bronze);
      P.lampStand(sx * 5.6, -2.2, 1.7); P.lampStand(sx * 12, -2.2, 1.7);
    }
    P.table(0, 1.5, 3.2, 0.8, 0.9, F.red);                              // 祝案
    B.box(F.yellow, 0, 0.94, 1.5, 0.7, 0.05, 0.42);
    cols.push([180.6, 1.4, -659.0, 184.0, 2.4, -658.0]);
    for (const sx of [-1, 1]) P.censer(sx * 3.4, 0, 1.5, 1.5);
  }
  { // 后殿九室: 隔断分九室, 每室神龛(龛内神牌)+宝床+宝椅+供案+灯檠
    const B = courtBuilder(K, 182.5, 0.5, -690), P = pieces(B), F = B.F;
    for (let i = 0; i <= 9; i++) B.box(F.wood, -22.5 + i * 5, 1.7, -4.6, 0.14, 3.4, 6.4);   // 九室隔断
    B.box(F.wood, 0, 3.35, -4.6, 45.4, 0.16, 6.4);
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 5;
      B.box(F.red, x, 1.55, -7.15, 2.6, 3.1, 0.55);                    // 神龛柜身
      B.box(F.goldD, x, 3.18, -7.1, 2.9, 0.18, 0.75);                  // 龛顶
      B.box(F.wood, x, 1.62, -6.85, 1.9, 2.5, 0.06);                   // 龛门框面
      for (const sx of [-1, 1]) {                                       // 神牌 (帝/后各一, 黄绫面)
        B.box(F.gilt, x + sx * 0.48, 0.95, -6.78, 0.52, 0.5, 0.3);
        B.box(F.yellow, x + sx * 0.48, 1.85, -6.8, 0.4, 1.35, 0.07);
        B.box(F.wood, x + sx * 0.48, 2.58, -6.8, 0.46, 0.12, 0.1);
      }
      B.box(F.yellow, x, 0.62, -5.9, 2.3, 0.5, 1.1);                   // 宝床 (黄褥)
      B.box(F.wood, x, 0.3, -5.9, 2.5, 0.28, 1.3);
      P.chair(x + 1.75, -5.7, 0, F.gilt);                              // 宝椅
      P.table(x, -3.9, 2.6, 0.65, 0.88, F.red);                        // 供案
      P.censer(x, 0.88, -3.9, 0.8);
      for (const sx of [-1, 1]) { B.cyl(F.bronze, x + sx * 0.85, 1.05, -3.9, 0.04, 0.07, 0.34, 8); P.vase(x + sx * 1.15, 0.88, -3.9, 0.42, F.blue); }
      P.lampStand(x - 1.95, -3.4, 1.45);                               // 灯檠
      B.box(F.wood, x + 2.05, 1.1, -6.9, 0.09, 2.2, 0.09);             // 楎椸 (衣架杆)
      B.box(F.wood, x + 2.05, 2.05, -6.9, 0.7, 0.07, 0.07);
      B.box(F.yellow, x + 2.05, 1.55, -6.9, 0.62, 0.95, 0.05);         // 悬衣 (估计)
    }
    cols.push([159.5, 0.5, -697.6, 205.5, 3.9, -693.2]);
  }
}

// 毓庆宫: 惇本殿 (133.8,-650, 台0.5) 受礼; 毓庆宫正殿 (133.8,-663.3, 台明0.9) 书房+寝殿; 继德堂 (133.8,-683.5, 台0.5) 起居
export function yuqingInterior(K, cols) {
  { const B = courtBuilder(K, 133.8, 0.5, -650), P = pieces(B), F = B.F;
    B.box(F.carpet, 0, 0.02, 0.4, 3.4, 0.035, 3.6);
    P.screen(0, -1.55, 3.6, 2.3); P.throne(0, -0.75, 0.95);
    for (const sx of [-1, 1]) { P.chair(sx * 3.4, 0.7, Math.PI); P.chair(sx * 5.2, 0.7, Math.PI); P.table(sx * 4.3, 0.7, 0.8, 0.5, 0.72); P.vase(sx * 4.3, 0.72, 0.7, 0.4, F.blue); P.lampStand(sx * 2.3, -0.6, 1.5); }
    cols.push([132.6, 0.5, -652.2, 135.0, 2.6, -650.2]);
  }
  { const B = courtBuilder(K, 133.8, 0.9, -663.25), P = pieces(B), F = B.F;
    // 明间: 书案+官帽椅+多宝格; 东次间书房书架; 西次间寝殿架子床+梳妆台
    P.qiaotou(0, -1.6, 2.6); P.chair(0, -0.55, Math.PI); P.screen(0, -2.9, 3.4, 2.4);
    P.booksRow(-0.5, 0.88, -1.6, 0.8); B.box(F.paper, 0.45, 0.9, -1.55, 0.55, 0.02, 0.4); P.vase(1.05, 0.88, -1.6, 0.38, F.blue);
    for (const sx of [-1, 1]) P.lampStand(sx * 2.2, -1.2, 1.55);
    P.shelf(5.6, -2.75, 3.4); P.shelf(9.2, -2.75, 3.4);
    P.table(7.4, -0.4, 1.9, 0.85, 0.8); P.chair(7.4, 0.55, Math.PI); P.booksRow(7.0, 0.8, -0.4, 0.9);
    P.luohan(10.6, 1.2, -Math.PI / 2);
    P.bed(-6.8, -1.7, 2.1, 1.35);
    P.table(-10.3, -2.5, 1.3, 0.5, 0.82);                              // 梳妆台
    B.box(F.bronze, -10.3, 1.25, -2.62, 0.55, 0.7, 0.04);             // 镜
    P.chair(-10.3, -1.75, Math.PI);
    P.shelf(-10.6, 0.8, 2.6, Math.PI / 2);
    P.qiaotou(-4.6, 1.6, 1.9); P.vase(-5.2, 0.88, 1.6, 0.45, F.porc);
    cols.push([127.6, 0.9, -665.6, 130.0, 3.2, -663.9], [131.9, 0.9, -666.4, 135.7, 3.4, -665.6]);
  }
  { const B = courtBuilder(K, 133.8, 0.5, -683.5), P = pieces(B), F = B.F;
    P.luohan(0, -1.9); P.qiaotou(0, -3.1, 2.4); P.screen(0, 1.9, 3.2, 2.2);
    for (const sx of [-1, 1]) { P.chair(sx * 3.6, -0.4, Math.PI); P.chair(sx * 5.4, -0.4, Math.PI); P.table(sx * 4.5, -0.4, 0.8, 0.5, 0.72); P.lampStand(sx * 2.4, -1.6, 1.5); }
    P.bed(7.6, -2.2, 1.9, 1.25); P.shelf(-7.8, -2.9, 3.0);
    P.table(-7.8, -0.6, 1.7, 0.8, 0.8); P.chair(-7.8, 0.35, Math.PI); P.booksRow(-8.1, 0.8, -0.6, 0.8);
  }
}

// 斋宫: 正殿 (93,-662.45, 台明0.9) 宝座斋戒; 诚肃殿 (93,-682, 台0.5) 寝殿; 东西配殿书房/侍从房 (估计)
export function zhaigongInterior(K, cols) {
  { const B = courtBuilder(K, 93, 0.9, -662.45), P = pieces(B), F = B.F;
    B.box(F.carpet, 0, 0.02, 1.2, 3.6, 0.035, 8);
    P.screen(0, -3.4, 4.2, 2.7); P.throne(0, -2.4, 1.05);
    P.table(0, 0.6, 3.4, 0.8, 0.9, F.red);                            // 斋戒供案
    P.censer(0, 0.9, 0.6, 1.0);
    for (const sx of [-1, 1]) { P.vase(sx * 1.25, 0.9, 0.6, 0.5, F.blue); P.lampStand(sx * 2.6, -1.4, 1.65); P.lampStand(sx * 2.6, 1.8, 1.65); }
    // 铜人 (斋戒铜人, 持斋戒牌): 台座+身躯+头+双手捧牌
    const cx = 3.6, cz = 0.6;
    B.box(F.wood, cx, 0.25, cz, 0.7, 0.5, 0.7); B.box(F.red, cx, 0.55, cz, 0.55, 0.12, 0.55);
    B.cyl(F.bronze, cx, 1.05, cz, 0.16, 0.21, 0.9, 10);               // 袍身
    B.ell(F.bronze, cx, 1.62, cz, 0.13, 0.15, 0.13, 10, 8);           // 头
    B.cyl(F.bronze, cx, 1.8, cz, 0.09, 0.11, 0.1, 9);                 // 冠
    for (const sx of [-1, 1]) B.limb(F.bronze, [cx + sx * 0.17, 1.38, cz], [cx + sx * 0.1, 1.18, cz + 0.24], 0.045, 0.04, 7);
    B.box(F.yellow, cx, 1.22, cz + 0.27, 0.34, 0.44, 0.03);           // 斋戒牌
    B.box(F.wood, cx, 1.22, cz + 0.29, 0.26, 0.36, 0.012);
    // 斋戒牌架 (西侧)
    P.table(-3.6, 0.6, 1.1, 0.5, 0.85);
    B.box(F.yellow, -3.6, 1.18, 0.52, 0.4, 0.55, 0.03, -0.18);
    for (const sx of [-1, 1]) { P.chair(sx * 5.6, -1.2, Math.PI); P.qiaotou(sx * 7.6, -2.6, 2.0); P.booksRow(sx * 7.4, 0.88, -2.6, 0.9); }
    cols.push([91.6, 0.9, -665.6, 94.4, 3.1, -664.2], [91.2, 0.9, -662.3, 94.8, 2.0, -661.4]);
  }
  { const B = courtBuilder(K, 93, 0.5, -682), P = pieces(B), F = B.F;   // 诚肃殿寝殿
    P.bed(-4.6, -1.6, 2.1, 1.35); P.luohan(3.8, -2.2); P.qiaotou(3.8, -3.35, 2.2);
    P.screen(0, 1.6, 3.4, 2.3);
    P.table(-8.6, -2.6, 1.3, 0.5, 0.82); B.box(F.bronze, -8.6, 1.25, -2.72, 0.55, 0.7, 0.04); P.chair(-8.6, -1.85, Math.PI);
    P.shelf(8.4, -3.0, 3.0); P.table(8.4, -0.9, 1.7, 0.8, 0.8); P.chair(8.4, 0.05, Math.PI); P.booksRow(8.1, 0.8, -0.9, 0.8);
    for (const sx of [-1, 1]) P.lampStand(sx * 1.8, -0.8, 1.55);
  }
  for (const sx of [-1, 1]) {   // 东西配殿 (108.6/-646.5 与 77.6, rot 朝院内): 书案书架椅凳
    const B = courtBuilder(K, sx > 0 ? 108.6 : 77.6, 0.5, -646.5), P = pieces(B), F = B.F;
    const r = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    P.shelf(sx * 1.9, 0, 3.2, r); P.table(0, -1.8, 1.8, 0.8, 0.8); P.chair(0, -0.85, Math.PI);
    P.booksRow(-0.3, 0.8, -1.8, 0.9); P.luohan(0, 1.9); P.lampStand(-sx * 1.6, 0.4, 1.5);
  }
}
