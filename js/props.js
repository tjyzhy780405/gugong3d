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
// ---- 陈设按殿分组近显远隐 (2026-12-27 Muse, Ethan): 每殿陈设单独成组, 玩家进院/近门显示、远离隐藏,
// 为将来逐殿精细化留余量 (远处不绘制). K.capture 把该殿几何从 area 批次里单独捕获成组.
export const FURNISH = [];   // {name, cx, cz, rShow, rHide, group}
export function captureFurnish(K, name, cx, cz, rShow, fn) {
  const batches = K.capture(fn);
  const g = new THREE.Group(); g.name = "furnish_" + name; g.visible = false;
  let tris = 0;
  for (const b of batches.values()) {
    if (!b.P.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(b.P, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(b.N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(b.U, 2));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, b.m); m.castShadow = false; m.receiveShadow = true;
    g.add(m); tris += b.P.length / 9;
  }
  const e = { name, cx, cz, rShow, rHide: rShow + 12, group: g, tris: Math.round(tris) };
  FURNISH.push(e);
  return g;
}
const inScene = (o) => { while (o) { if (o.isScene) return true; o = o.parent; } return false; };
// 每 ~150ms 由 main.js 调用; 传送落点先 force 一次 (遮罩下预显, 避免闪现)
export function furnishTick(x, z) {
  let shown = 0, tris = 0;
  for (let i = FURNISH.length - 1; i >= 0; i--) {
    const e = FURNISH[i];
    if (!inScene(e.group)) { e.group.visible = false; if (e.seen) FURNISH.splice(i, 1); continue; }   // area 已卸载: 摘除注册 (重建时重新注册)
    e.seen = true;
    const d = Math.hypot(x - e.cx, z - e.cz);
    if (!e.group.visible && d < e.rShow) e.group.visible = true;
    else if (e.group.visible && d > e.rHide) e.group.visible = false;
    if (e.group.visible) { shown++; tris += e.tris; }
  }
  return { total: FURNISH.length, shown, tris };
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
    // ---- 程序纹理 (canvas, 无外部资源): 锦纹 / 地毯 / 山水挂屏 / 匾额金字示意 / 对联
    const cv = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding; else t.colorSpace = THREE.SRGBColorSpace; return t; };
    let sd = 7; const R = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
    const brocade = cv(128, 128, (g) => {           // 锦纹: 菱格+团花点 (灰阶, 靠材质色染色)
      g.fillStyle = "#b8b8b8"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#8a8a8a"; g.lineWidth = 2;
      for (let i = -4; i < 9; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 128, 128); g.stroke();
        g.beginPath(); g.moveTo(i * 32 + 128, 0); g.lineTo(i * 32, 128); g.stroke(); }
      g.fillStyle = "#d8d8d8";
      for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { g.beginPath(); g.arc(16 + x * 32, 16 + y * 32, 5, 0, 7); g.fill();
        g.beginPath(); g.arc(16 + x * 32, 16 + y * 32, 9, 0, 7); g.stroke(); }
    });
    const carpetT = cv(128, 128, (g) => {           // 地毯: 回纹小花
      g.fillStyle = "#a8a8a8"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#6e6e6e"; g.lineWidth = 3;
      for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { const cx = 32 + x * 64, cy = 32 + y * 64;
        g.strokeRect(cx - 20, cy - 20, 40, 40); g.strokeRect(cx - 11, cy - 11, 22, 22);
        g.fillStyle = "#cfcfcf"; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); }
    });
    const landscape = (g, w, h) => {                // 山水绢面: 远山/松/亭/水 (示意画意, 非摹作)
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#e9e0c8"); gr.addColorStop(0.7, "#e2d5b4"); gr.addColorStop(1, "#d8c9a4");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const ridge = (base, amp, col, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) g.lineTo(x, base - Math.abs(Math.sin(x * 0.011 + seed)) * amp - Math.sin(x * 0.05 + seed * 2) * amp * 0.18);
        g.lineTo(w, h); g.closePath(); g.fill(); };
      ridge(h * 0.62, h * 0.34, "rgba(96,110,104,0.55)", 1.7);
      ridge(h * 0.78, h * 0.30, "rgba(70,84,76,0.75)", 4.2);
      ridge(h * 0.94, h * 0.22, "rgba(52,64,54,0.9)", 8.9);
      g.strokeStyle = "rgba(60,70,80,0.35)"; g.lineWidth = 2;   // 水纹
      for (let i = 0; i < 7; i++) { const y = h * 0.86 + i * h * 0.018; g.beginPath(); g.moveTo(w * (0.08 + R() * 0.2), y); g.lineTo(w * (0.5 + R() * 0.4), y); g.stroke(); }
      const pine = (x, y, s) => { g.strokeStyle = "#3c3428"; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + 8 * s, y - 26 * s, x + 20 * s, y - 44 * s); g.stroke();
        g.fillStyle = "rgba(46,74,52,0.9)";
        for (const [dx, dy, r] of [[20, -48, 20], [2, -38, 15], [36, -40, 14], [18, -60, 13]]) { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, r * s, r * 0.42 * s, 0, 0, 7); g.fill(); } };
      pine(w * 0.16, h * 0.9, h / 220); pine(w * 0.82, h * 0.94, h / 300);
      g.fillStyle = "#4a3a28"; g.fillRect(w * 0.60, h * 0.66, w * 0.07, h * 0.09);          // 亭
      g.beginPath(); g.moveTo(w * 0.585, h * 0.66); g.lineTo(w * 0.635, h * 0.60); g.lineTo(w * 0.685, h * 0.66); g.closePath(); g.fill();
      g.fillStyle = "rgba(160,44,32,0.85)"; g.fillRect(w * 0.93, h * 0.84, w * 0.035, w * 0.035);  // 印章
    };
    const landT = cv(512, 320, landscape);
    const glyph = (g, cx, cy, s, col = "#e8c25a") => {   // 金字示意: 笔画簇 (不构成具体文字, 不编造匾文)
      g.strokeStyle = col; g.lineCap = "round";
      const n = 5 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) { g.lineWidth = s * (0.09 + R() * 0.07); g.beginPath();
        const t = R();
        if (t < 0.4) { const y = cy - s / 2 + R() * s; g.moveTo(cx - s * (0.28 + R() * 0.2), y); g.lineTo(cx + s * (0.28 + R() * 0.2), y + (R() - 0.5) * s * 0.08); }
        else if (t < 0.7) { const x = cx - s / 2 + R() * s; g.moveTo(x, cy - s * (0.3 + R() * 0.2)); g.lineTo(x + (R() - 0.5) * s * 0.1, cy + s * (0.3 + R() * 0.2)); }
        else { const x = cx + (R() - 0.5) * s * 0.7, y = cy - s * 0.35 + R() * s * 0.3;
          g.moveTo(x, y); g.quadraticCurveTo(x + (R() - 0.5) * s, y + s * 0.4, x + (R() > 0.5 ? 1 : -1) * s * 0.42, y + s * 0.62); }
        g.stroke(); }
    };
    const plaqueT = cv(512, 160, (g, w, h) => { g.fillStyle = "#16283e"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#c9a04a"; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
      });   // 空匾底 (无据不写假字)
    const coupletT = cv(128, 640, (g, w, h) => { g.fillStyle = "#5e1a12"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#c9a04a"; g.lineWidth = 4; g.strokeRect(7, 7, w - 14, h - 14);
      });   // 素联底 (联文无据不写假字)
    // ---- 批次2纹理: 龟背纹夹纱 / 唐卡 / 海屋添筹 / 通景竹画 / 碑面 (皆示意画意, 非摹作)
    const tortoiseT = cv(256, 256, (g, w, h) => {   // 龟背纹: 六角锦格夹纱
      g.fillStyle = "#e6dcc2"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a5c34"; g.lineWidth = 3;
      const r = 26, dx = r * 1.74, dy = r * 1.5;
      for (let row = -1; row < 8; row++) for (let col = -1; col < 7; col++) {
        const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy;
        g.beginPath();
        for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6;
          const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? g.lineTo(px, py) : g.moveTo(px, py); }
        g.closePath(); g.stroke();
        g.fillStyle = "rgba(160,44,32,0.5)"; g.beginPath(); g.arc(cx, cy, 3.5, 0, 7); g.fill();
      }
    });
    const thangkaT = cv(256, 384, (g, w, h) => {    // 唐卡: 锦边+蓝天青山+中央坐像背光 (不指具体尊像)
      g.fillStyle = "#8a2018"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#c9a04a"; g.lineWidth = 4; g.strokeRect(12, 12, w - 24, h - 24);
      g.fillStyle = "#c9a04a";
      for (let x = 24; x < w - 16; x += 24) { g.beginPath(); g.arc(x, 24, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x, h - 24, 4, 0, 7); g.fill(); }
      const gr = g.createLinearGradient(0, 30, 0, h - 30);
      gr.addColorStop(0, "#2e4a7a"); gr.addColorStop(0.55, "#5d7a6c"); gr.addColorStop(1, "#3c5a44");
      g.fillStyle = gr; g.fillRect(30, 30, w - 60, h - 60);
      g.fillStyle = "rgba(240,240,230,0.85)";        // 祥云
      for (const [cx, cy, s] of [[64, 70, 22], [196, 58, 18], [52, 130, 15], [208, 140, 16]])
        for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(cx + i * s * 0.5, cy + Math.sin(i * 2) * 4, s * 0.55, s * 0.3, 0, 0, 7); g.fill(); }
      g.fillStyle = "#e8c25a"; g.beginPath(); g.arc(w / 2, h * 0.44, 62, 0, 7); g.fill();   // 背光
      g.fillStyle = "#b03a28"; g.beginPath(); g.arc(w / 2, h * 0.44, 52, 0, 7); g.fill();
      g.fillStyle = "#d8a820";                        // 坐像示意: 头/身/莲座
      g.beginPath(); g.arc(w / 2, h * 0.36, 17, 0, 7); g.fill();
      g.beginPath(); g.moveTo(w / 2 - 34, h * 0.62); g.quadraticCurveTo(w / 2, h * 0.38, w / 2 + 34, h * 0.62); g.closePath(); g.fill();
      g.fillStyle = "#8a2018"; g.beginPath(); g.moveTo(w / 2 - 20, h * 0.47); g.lineTo(w / 2 + 24, h * 0.62); g.lineTo(w / 2 - 4, h * 0.62); g.closePath(); g.fill();
      for (let i = -3; i <= 3; i++) { g.fillStyle = i % 2 ? "#e8a8b8" : "#d8708a";
        g.beginPath(); g.ellipse(w / 2 + i * 15, h * 0.665, 10, 15, i * 0.22, 0, 7); g.fill(); }  // 莲瓣
      g.fillStyle = "#c9a04a"; g.fillRect(w / 2 - 58, h * 0.70, 116, 10);
      g.fillStyle = "rgba(240,230,200,0.9)";          // 下方供品点景
      for (const dx of [-44, 0, 44]) { g.beginPath(); g.arc(w / 2 + dx, h * 0.80, 9, 0, 7); g.fill(); }
      g.strokeStyle = "rgba(230,220,190,0.55)"; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(44, h * 0.86 + i * 9); g.lineTo(w - 44, h * 0.86 + i * 9); g.stroke(); }
    });
    const haiwuT = cv(512, 320, (g, w, h) => {      // 海屋添筹屏风画意: 海涛/松/鹤/仙山楼阁 (寿康宫)
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#e9dfc4"); gr.addColorStop(0.6, "#dcd2ae"); gr.addColorStop(1, "#b8c4b2");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "#e8c25a"; g.beginPath(); g.arc(w * 0.80, h * 0.20, 30, 0, 7); g.fill();  // 日
      g.fillStyle = "rgba(90,110,100,0.6)";          // 远山仙岛
      g.beginPath(); g.moveTo(0, h * 0.62);
      for (let x = 0; x <= w; x += 10) g.lineTo(x, h * 0.62 - Math.abs(Math.sin(x * 0.008 + 2)) * h * 0.30);
      g.lineTo(w, h * 0.62); g.closePath(); g.fill();
      g.fillStyle = "#4a3a28"; g.fillRect(w * 0.44, h * 0.30, w * 0.09, h * 0.16);           // 海屋楼阁
      g.beginPath(); g.moveTo(w * 0.425, h * 0.30); g.lineTo(w * 0.485, h * 0.21); g.lineTo(w * 0.545, h * 0.30); g.closePath(); g.fill();
      g.fillRect(w * 0.46, h * 0.36, w * 0.05, h * 0.05);
      const pine = (x, y, s) => { g.strokeStyle = "#3c3428"; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + 14 * s, y - 40 * s, x + 34 * s, y - 66 * s); g.stroke();
        g.fillStyle = "rgba(42,80,52,0.92)";
        for (const [dx, dy, r] of [[34, -72, 30], [4, -56, 22], [58, -58, 20], [30, -90, 19]]) {
          g.beginPath(); g.ellipse(x + dx * s, y + dy * s, r * s, r * 0.4 * s, 0, 0, 7); g.fill(); } };
      pine(w * 0.13, h * 0.78, 1.15); pine(w * 0.66, h * 0.72, 0.8);
      const crane = (x, y, s) => { g.strokeStyle = "#f2eee2"; g.lineWidth = 5 * s; g.lineCap = "round";
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22 * s, y - 12 * s, x + 40 * s, y - 4 * s); g.stroke();   // 身颈
        g.beginPath(); g.moveTo(x + 8 * s, y - 4 * s); g.quadraticCurveTo(x - 14 * s, y - 26 * s, x - 34 * s, y - 20 * s); g.stroke();  // 翅
        g.fillStyle = "#c03a28"; g.beginPath(); g.arc(x + 42 * s, y - 5 * s, 4 * s, 0, 7); g.fill(); };               // 丹顶
      crane(w * 0.30, h * 0.30, 1); crane(w * 0.58, h * 0.18, 0.75); crane(w * 0.20, h * 0.46, 0.6);
      g.strokeStyle = "rgba(52,84,96,0.75)"; g.lineWidth = 3;   // 海涛
      for (let r2 = 0; r2 < 6; r2++) { const y = h * 0.72 + r2 * h * 0.045; g.beginPath();
        for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.05 + r2 * 1.7) * 4); g.stroke(); }
      g.fillStyle = "rgba(160,44,32,0.85)"; g.fillRect(w * 0.93, h * 0.84, w * 0.035, w * 0.035);
    });
    const tongjingT = cv(512, 320, (g, w, h) => {   // 通景画画意: 竹林/亭/远山 (倦勤斋)
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#e7dec6"); gr.addColorStop(1, "#cfc8a4");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(96,112,100,0.5)";
      g.beginPath(); g.moveTo(0, h * 0.55);
      for (let x = 0; x <= w; x += 10) g.lineTo(x, h * 0.55 - Math.abs(Math.sin(x * 0.01 + 1)) * h * 0.26);
      g.lineTo(w, h * 0.55); g.closePath(); g.fill();
      g.fillStyle = "#4a3a28"; g.fillRect(w * 0.56, h * 0.52, w * 0.08, h * 0.14);           // 竹亭
      g.beginPath(); g.moveTo(w * 0.545, h * 0.52); g.lineTo(w * 0.60, h * 0.43); g.lineTo(w * 0.655, h * 0.52); g.closePath(); g.fill();
      const bamboo = (x, s, col) => { g.strokeStyle = col; g.lineWidth = 5 * s;
        g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 10 * s, h * 0.5, x + 22 * s, h * 0.06); g.stroke();
        g.lineWidth = 2;
        for (let i = 1; i < 6; i++) { const y = h * (1 - i * 0.16); g.beginPath(); g.moveTo(x + i * 3.4 * s - 4, y); g.lineTo(x + i * 3.4 * s + 4, y); g.stroke(); }
        g.fillStyle = col;
        for (let i = 0; i < 16; i++) { const y = h * (0.08 + R() * 0.5), lx = x + 14 * s + (R() - 0.5) * 90 * s;
          g.beginPath(); g.ellipse(lx, y, 20 * s, 4.5 * s, (R() - 0.5) * 1.4, 0, 7); g.fill(); } };
      for (const [x, s, c] of [[0.06, 1.1, "rgba(46,90,56,0.95)"], [0.16, 0.85, "rgba(64,110,70,0.9)"],
          [0.34, 1.0, "rgba(46,90,56,0.92)"], [0.74, 0.9, "rgba(64,110,70,0.9)"], [0.88, 1.15, "rgba(40,82,50,0.95)"],
          [0.47, 0.65, "rgba(90,130,92,0.75)"]]) bamboo(w * x, s, c);
      g.fillStyle = "rgba(120,104,74,0.8)"; g.fillRect(0, h * 0.9, w, h * 0.1);               // 地面小径
      g.fillStyle = "rgba(160,44,32,0.85)"; g.fillRect(w * 0.93, h * 0.84, w * 0.035, w * 0.035);
    });
    const steleT = cv(256, 384, (g, w, h) => {      // 碑面: 石青灰+竖列字痕示意 (不构成具体碑文)
      g.fillStyle = "#9aa0a2"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#6e7476"; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
      for (let col = 0; col < 6; col++) for (let row = 0; row < 11; row++)
        glyph(g, w - 42 - col * 36, 44 + row * 31, 24, "rgba(52,58,60,0.75)");
    });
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
      bookY: M({ color: C(0x86703f), roughness: 0.85, name: "bf_court_book_y" }),
      carpet: M({ map: carpetT, color: C(0x9a3030), roughness: 0.98, name: "bf_court_carpet" }),
      jade: M({ color: C(0x5d8a6c), roughness: 0.38, name: "bf_court_jade" }),
      // 精细化新增 (2026-12-27 批次1)
      brocadeR: M({ map: brocade, color: C(0xa8322a), roughness: 0.88, name: "bf_court_brocade_r" }),
      brocadeY: M({ map: brocade, color: C(0xe0b030), roughness: 0.88, name: "bf_court_brocade_y" }),
      brocadeB: M({ map: brocade, color: C(0x3a5a8a), roughness: 0.88, name: "bf_court_brocade_b" }),
      brocadeG: M({ map: brocade, color: C(0x4a7a5c), roughness: 0.88, name: "bf_court_brocade_g" }),
      land: M({ map: landT, roughness: 0.92, name: "bf_court_landscape" }),
      plaque: M({ map: plaqueT, roughness: 0.6, name: "bf_court_plaque" }),
      couplet: M({ map: coupletT, roughness: 0.7, name: "bf_court_couplet" }),
      lampPaper: M({ color: C(0xf2dcae), roughness: 0.9, emissive: 0xcf7a26, emissiveIntensity: 0.5, name: "bf_court_lamp_paper" }),
      cloisonne: M({ color: C(0x2a7a7e), roughness: 0.32, metalness: 0.25, name: "bf_court_cloisonne" }),
      pine: M({ color: C(0x2e5238), roughness: 0.95, name: "bf_court_pine" }),
      blossom: M({ color: C(0xe8a8b8), roughness: 0.9, name: "bf_court_blossom" }),
      ivory: M({ color: C(0xeee4c8), roughness: 0.45, name: "bf_court_ivory" }),
      ash: M({ color: C(0x9a958c), roughness: 1, name: "bf_court_ash" }),
      ink: M({ color: C(0x1c2430), roughness: 0.7, name: "bf_court_ink" }),
      // 批次2
      tortoise: M({ map: tortoiseT, roughness: 0.9, name: "bf_court_tortoise" }),
      thangka: M({ map: thangkaT, roughness: 0.92, name: "bf_court_thangka" }),
      haiwu: M({ map: haiwuT, roughness: 0.92, name: "bf_court_haiwu" }),
      tongjing: M({ map: tongjingT, roughness: 0.92, name: "bf_court_tongjing" }),
      stele: M({ map: steleT, roughness: 0.85, name: "bf_court_stele" }),
      bamboo: M({ color: C(0x5d8a4a), roughness: 0.7, name: "bf_court_bamboo" }),
      gauze: M({ color: C(0xd9c9a8), roughness: 0.95, name: "bf_court_gauze" }),
    });
    // 真字匾额材质 (仅已知匾文/殿名, 调用处负责有据): 石青地金字, 按文缓存
    const tpCache = {};
    F.textPlaque = (text) => {
      if (tpCache[text]) return tpCache[text];
      const t = cv(512, 160, (g, w, h) => { g.fillStyle = "#16283e"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "#c9a04a"; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
        g.fillStyle = "#e8c25a"; g.textAlign = "center"; g.textBaseline = "middle";
        const n = [...text].length, fs = Math.min(h * 0.68, (w * 0.84) / Math.max(1, n) * 0.92);   // 字号不超字距, 防四五字匾叠字 (2026-12-28 敬事房前殿)
        g.font = `bold ${fs}px "KaiTi","STKaiti","Noto Serif CJK SC",serif`;
        [...text].forEach((ch, i) => g.fillText(ch, w * (0.5 + (i - (n - 1) / 2) * (0.84 / Math.max(n, 2.2))), h / 2 + fs * 0.04));
      });
      return (tpCache[text] = M({ map: t, roughness: 0.6, name: "bf_court_plaque_" + text }));
    };
  }
  return F;
}
// generic pieces in a builder frame (local +z = front/south). 2026-12-27 批次1 精细化:
// 真实形制 (须弥座/翘头/束腰牙板/官帽椅搭脑/架子床围栏帐幔/宫灯流苏/五供/匾联挂屏),
// 近显才画故面数放宽, 单件控制在数百~两三千面. 签名兼容旧调用, 新增可选参在末尾.
function pieces(B) {
  const F = B.F;
  // 旋转坐标系: pt 局部->世界, bx/el 带 ryr 对齐 (rot 任意角)
  const frame = (x, z, rot = 0) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const pt = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    return { pt,
      bx: (m, lx, y, lz, sx, sy, sz) => { const [wx, wz] = pt(lx, lz); B.box(m, wx, y, wz, sx, sy, sz, 0, rot, 0); },
      el: (m, lx, y, lz, rx, ry, rz, w = 10, h = 8) => { const [wx, wz] = pt(lx, lz); B.ell(m, wx, y, wz, rx, ry, rz, w, h, 0, rot, 0); },
      cy: (m, lx, y, lz, r0, r1, len, seg = 10) => { const [wx, wz] = pt(lx, lz); B.cyl(m, wx, y, wz, r0, r1, len, seg); },
    };
  };
  // 贴面平面 (匾额/对联/挂屏/屏风绢面): 自带 0-1 UV, 不走 boxUV 缩放
  const face = (m, x, y, z, w, h, rot = 0) => {
    const g = new THREE.PlaneGeometry(w, h); if (rot) g.rotateY(rot); g.translate(x, y, z); B.add(m, g);
  };
  // 条案/供案/书案: 冰盘沿面板+束腰+牙板(垂牙)+四腿马蹄足+管脚枨; 宽案带抽屉
  const table = (x, z, w, d, h, m = F.wood, y0 = 0) => {
    B.box(m, x, y0 + h - 0.025, z, w, 0.05, d);                                   // 面板
    B.box(m, x, y0 + h - 0.075, z, w - 0.07, 0.05, d - 0.07);                     // 冰盘沿下收
    const ay = y0 + h - 0.17;                                                     // 束腰牙板带
    B.box(m, x, ay, z + d / 2 - 0.055, w - 0.16, 0.14, 0.035);
    B.box(m, x, ay, z - d / 2 + 0.055, w - 0.16, 0.14, 0.035);
    for (const sx of [-1, 1]) B.box(m, x + sx * (w / 2 - 0.055), ay, z, 0.035, 0.14, d - 0.16);
    B.ell(m, x, ay - 0.09, z + d / 2 - 0.055, 0.09, 0.055, 0.025, 9, 7);          // 牙板垂牙 (如意头示意)
    if (w > 2.2) for (const sx of [-1, 1]) B.ell(m, x + sx * w * 0.28, ay - 0.08, z + d / 2 - 0.055, 0.07, 0.045, 0.022, 8, 6);
    if (m !== F.red && w >= 1.4 && d >= 0.68) for (const sx of [-1, 1]) {         // 书案抽屉+铜环
      B.box(m, x + sx * w * 0.24, ay, z + d / 2 - 0.03, w * 0.4, 0.125, 0.025);
      B.tor(F.bronze, x + sx * w * 0.24, ay - 0.015, z + d / 2 - 0.005, 0.032, 0.007, Math.PI * 2, 0, 0, 0, 10);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(m, x + sx * (w / 2 - 0.08), y0 + (h - 0.1) / 2, z + sz * (d / 2 - 0.08), 0.075, h - 0.1, 0.075);
      B.box(m, x + sx * (w / 2 - 0.08), y0 + 0.035, z + sz * (d / 2 - 0.08), 0.105, 0.07, 0.105);   // 马蹄足
    }
    B.box(m, x, y0 + 0.16, z + d / 2 - 0.08, w - 0.16, 0.045, 0.035);             // 管脚枨
    B.box(m, x, y0 + 0.16, z - d / 2 + 0.08, w - 0.16, 0.045, 0.035);
    for (const sx of [-1, 1]) B.box(m, x + sx * (w / 2 - 0.08), y0 + 0.24, z, 0.035, 0.04, d - 0.16);
  };
  const qiaotou = (x, z, w) => {   // 翘头案: 两端翘头 (立板+卷云头)
    table(x, z, w, 0.46, 0.88);
    for (const sx of [-1, 1]) {
      B.box(F.wood, x + sx * (w / 2 - 0.035), 0.93, z, 0.07, 0.11, 0.46);
      B.box(F.wood, x + sx * (w / 2 - 0.01), 0.99, z, 0.05, 0.05, 0.46, 0, 0, sx * -0.5);
      B.ell(F.wood, x + sx * (w / 2 - 0.035), 0.93, z + 0.2, 0.045, 0.05, 0.05, 8, 6);
      B.ell(F.wood, x + sx * (w / 2 - 0.035), 0.93, z - 0.2, 0.045, 0.05, 0.05, 8, 6);
    }
    B.box(F.gilt, x, 0.845, z + 0.235, w - 0.1, 0.018, 0.012);                    // 面板边线描金
  };
  // 官帽椅: 搭脑出头/靠背板开光/扶手联帮棍/踏脚枨/薄垫 (rot 0 面朝南)
  const chair = (x, z, rot = 0, m = F.huali, y0 = 0) => {
    const G = frame(x, z, rot), bx = (mm, lx, y, lz, sx, sy, sz) => G.bx(mm, lx, y0 + y, lz, sx, sy, sz);
    bx(m, 0, 0.5, 0, 0.58, 0.045, 0.46);                                          // 座框
    bx(F.brocadeB, 0, 0.545, 0.01, 0.5, 0.04, 0.38);                             // 椅垫
    for (const sx of [-1, 1]) {
      bx(m, sx * 0.25, 0.25, 0.19, 0.05, 0.5, 0.05);                             // 前腿
      bx(m, sx * 0.25, 0.53, -0.19, 0.05, 1.06, 0.05);                           // 后腿通靠背柱
      bx(m, sx * 0.27, 0.73, -0.01, 0.045, 0.04, 0.44);                          // 扶手
      bx(m, sx * 0.27, 0.62, 0.17, 0.04, 0.2, 0.04);                             // 联帮棍
      G.el(m, sx * 0.27, y0 + 0.74, 0.22, 0.035, 0.03, 0.05, 8, 6);              // 扶手头
      bx(m, sx * 0.25, 0.18, 0, 0.035, 0.04, 0.36);                              // 侧枨
    }
    bx(m, 0, 1.045, -0.19, 0.66, 0.065, 0.055);                                   // 搭脑 (出头)
    G.el(m, -0.34, y0 + 1.045, -0.19, 0.04, 0.035, 0.035, 8, 6);
    G.el(m, 0.34, y0 + 1.045, -0.19, 0.04, 0.035, 0.035, 8, 6);
    bx(m, 0, 0.8, -0.19, 0.17, 0.42, 0.03);                                       // 靠背板
    G.el(F.gilt, 0, y0 + 0.83, -0.165, 0.055, 0.075, 0.015, 9, 7);               // 背板开光描金
    bx(m, 0, 0.575, -0.19, 0.5, 0.045, 0.04);                                     // 后腰枨
    bx(m, 0, 0.17, 0.19, 0.5, 0.04, 0.035);                                       // 踏脚枨
    bx(m, 0, 0.145, 0.21, 0.44, 0.02, 0.07);                                      // 踏脚板
  };
  // 宝座: 须弥座地平+圈椅式靠背扶手龙头+黄锦垫+脚踏 (s 缩放)
  const throne = (x, z, s = 1, m = F.gilt) => {
    const u = (v) => v * s;
    B.box(F.goldD, x, u(0.07), z, u(1.85), u(0.14), u(1.3));                     // 地平下枋
    B.box(m, x, u(0.2), z, u(1.66), u(0.12), u(1.14));                           // 束腰
    for (let i = -3; i <= 3; i++) B.ell(F.goldD, x + u(i * 0.22), u(0.2), z + u(0.575), u(0.07), u(0.045), u(0.025), 8, 6);  // 束腰莲瓣
    B.box(m, x, u(0.31), z, u(1.78), u(0.1), u(1.24));                           // 上枋
    B.box(F.red, x, u(0.42), z + u(0.03), u(1.5), u(0.13), u(1.02));             // 座框
    B.box(F.brocadeY, x, u(0.545), z + u(0.05), u(1.32), u(0.13), u(0.88));      // 黄锦垫
    B.cyl(F.brocadeY, x, u(0.56), z + u(0.47), u(0.07), u(0.07), u(1.24), 10, 0, 0, Math.PI / 2);  // 垫前滚边
    for (const sx of [-1, 1]) {                                                   // 靠背柱+扶手
      B.box(m, x + sx * u(0.72), u(1.18), z - u(0.5), u(0.11), u(1.55), u(0.11));
      B.ell(m, x + sx * u(0.72), u(2.0), z - u(0.5), u(0.085), u(0.09), u(0.085), 9, 7);   // 柱头宝珠
      B.box(m, x + sx * u(0.72), u(0.98), z - u(0.02), u(0.1), u(0.09), u(1.02));          // 扶手横梁
      B.box(F.red, x + sx * u(0.72), u(0.72), z - u(0.08), u(0.055), u(0.44), u(0.78));    // 扶手下绦环板
      B.ell(F.gilt, x + sx * u(0.72), u(0.74), z - u(0.08), u(0.02), u(0.13), u(0.2), 8, 6);
      B.box(m, x + sx * u(0.72), u(0.72), z + u(0.42), u(0.09), u(0.52), u(0.09));          // 扶手前柱
      // 扶手龙头: 头/吻/角/眼
      B.ell(m, x + sx * u(0.72), u(1.06), z + u(0.52), u(0.1), u(0.095), u(0.13), 10, 8);
      B.box(m, x + sx * u(0.72), u(1.0), z + u(0.64), u(0.11), u(0.07), u(0.1));
      B.cone(m, x + sx * u(0.72), u(1.19), z + u(0.44), u(0.032), u(0.17), 6, -0.7);
      for (const ex of [-1, 1]) B.ell(F.dark, x + sx * u(0.72) + ex * u(0.055), u(1.1), z + u(0.6), u(0.018), u(0.018), u(0.014), 7, 5);
    }
    B.box(m, x, u(1.92), z - u(0.5), u(1.58), u(0.13), u(0.12));                 // 靠背上枋
    B.ell(m, x, u(2.06), z - u(0.5), u(0.14), u(0.11), u(0.09), 10, 8);          // 中央龙头
    for (const sx of [-1, 1]) B.cone(m, x + sx * u(0.1), u(2.16), z - u(0.54), u(0.03), u(0.16), 6, -0.5, 0, sx * -0.5);
    B.box(F.brocadeR, x, u(1.24), z - u(0.47), u(1.34), u(1.24), u(0.055));      // 靠背锦面
    B.box(m, x, u(1.24), z - u(0.52), u(1.44), u(1.34), u(0.04));                // 背板框 (后)
    for (let i = -2; i <= 2; i++) B.ell(F.gilt, x + u(i * 0.27), u(1.52), z - u(0.43), u(0.095), u(0.12), u(0.03), 9, 7);  // 五龙团
    for (let i = -1; i <= 1; i++) B.ell(F.gilt, x + u(i * 0.4), u(0.98), z - u(0.43), u(0.11), u(0.07), u(0.028), 9, 7);    // 祥云
    B.box(F.wood, x, u(0.1), z + u(0.92), u(0.95), u(0.2), u(0.38));             // 脚踏
    B.box(F.brocadeY, x, u(0.23), z + u(0.92), u(0.85), u(0.07), u(0.3));
    for (const sx of [-1, 1]) B.box(F.wood, x + sx * u(0.42), u(0.05), z + u(1.06), u(0.08), u(0.1), u(0.08));
  };
  // 座屏: 框+三扇绢面山水+抱鼓墩座+顶饰
  const screen = (x, z, w, h, m = F.wood, faceMat = null) => {
    B.box(m, x, h / 2, z - 0.03, w, h, 0.05);                                    // 背板
    face(faceMat || F.land, x, h / 2, z + 0.005, w - 0.3, h - 0.34);             // 绢面
    for (const sx of [-1, 1]) B.box(m, x + sx * (w / 2 - 0.06), h / 2, z, 0.12, h, 0.09);
    B.box(m, x, h - 0.07, z, w, 0.14, 0.09); B.box(m, x, 0.16, z, w, 0.2, 0.09);
    B.box(F.gilt, x, h - 0.16, z + 0.03, w - 0.16, 0.035, 0.03);
    B.box(F.gilt, x, 0.28, z + 0.03, w - 0.16, 0.035, 0.03);
    for (const sx of [-1, 1]) B.box(m, x + sx * w / 6, h / 2, z + 0.01, 0.05, h - 0.3, 0.04);  // 分扇竖框
    for (const sx of [-1, 1]) {                                                   // 抱鼓墩座
      B.box(m, x + sx * (w / 2 - 0.35), 0.07, z, 0.16, 0.14, 0.62);
      B.ell(m, x + sx * (w / 2 - 0.35), 0.17, z + 0.24, 0.09, 0.11, 0.09, 9, 7);
      B.ell(m, x + sx * (w / 2 - 0.35), 0.17, z - 0.24, 0.09, 0.11, 0.09, 9, 7);
    }
    B.ell(F.gilt, x, h + 0.06, z, 0.13, 0.09, 0.06, 9, 7);                       // 顶中饰
    for (const sx of [-1, 1]) B.cone(F.gilt, x + sx * (w / 2 - 0.06), h + 0.07, z, 0.045, 0.16, 7);
  };
  // 宫灯: 底座+杆(节瘤)+六角灯罩(暖纸面/框柱/檐盖/宝顶)+四角流苏
  const lampStand = (x, z, h = 1.5) => {
    B.cyl(F.bronze, x, 0.05, z, 0.2, 0.14, 0.1, 12);
    B.cyl(F.wood, x, 0.14, z, 0.11, 0.14, 0.09, 10);
    B.cyl(F.wood, x, h / 2 + 0.1, z, 0.028, 0.034, h, 9);
    B.ell(F.gilt, x, h * 0.45, z, 0.055, 0.07, 0.055, 9, 7);                     // 杆节瘤
    B.cyl(F.gilt, x, h + 0.12, z, 0.09, 0.05, 0.07, 10);                         // 灯座托
    const ly = h + 0.38;                                                          // 灯罩中心
    B.box(F.lampPaper, x, ly, z, 0.34, 0.44, 0.34);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(F.wood, x + sx * 0.175, ly, z + sz * 0.175, 0.035, 0.5, 0.035);       // 灯框柱
      B.cyl(F.red, x + sx * 0.19, ly - 0.36, z + sz * 0.19, 0.012, 0.012, 0.16, 6);  // 流苏绳
      B.cone(F.brocadeR, x + sx * 0.19, ly - 0.5, z + sz * 0.19, 0.035, 0.14, 8, Math.PI);  // 流苏穗
    }
    B.box(F.wood, x, ly + 0.26, z, 0.42, 0.05, 0.42);                            // 灯檐
    B.box(F.wood, x, ly - 0.26, z, 0.42, 0.05, 0.42);
    B.cone(F.gilt, x, ly + 0.36, z, 0.24, 0.16, 4, 0, Math.PI / 4, 0);           // 盖顶
    B.ell(F.gilt, x, ly + 0.48, z, 0.04, 0.05, 0.04, 8, 6);                      // 宝顶
    B.box(F.gilt, x, ly, z + 0.175, 0.2, 0.26, 0.012);                           // 灯面描金框
  };
  // 香炉: 鼓腹+口沿+盖钮+双耳+三足+底盘
  const censer = (x, y, z, s = 1) => {
    const u = (v) => v * s;
    B.cyl(F.bronze, x, y + u(0.02), z, u(0.3), u(0.32), u(0.04), 14);            // 底盘
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5;
      B.cyl(F.bronze, x + Math.cos(a) * u(0.16), y + u(0.1), z + Math.sin(a) * u(0.16), u(0.032), u(0.042), u(0.16), 7);
      B.ell(F.bronze, x + Math.cos(a) * u(0.17), y + u(0.045), z + Math.sin(a) * u(0.17), u(0.05), u(0.035), u(0.05), 8, 6); }
    B.ell(F.bronze, x, y + u(0.28), z, u(0.26), u(0.19), u(0.26), 14, 10);       // 鼓腹
    B.tor(F.gilt, x, y + u(0.3), z, u(0.255), u(0.014), Math.PI * 2, Math.PI / 2, 0, 0, 18);  // 腹部弦纹
    B.cyl(F.bronze, x, y + u(0.46), z, u(0.21), u(0.24), u(0.08), 14);           // 口沿
    B.ell(F.cloisonne, x, y + u(0.53), z, u(0.19), u(0.1), u(0.19), 12, 8);      // 盖
    B.ell(F.gilt, x, y + u(0.65), z, u(0.05), u(0.055), u(0.05), 9, 7);          // 盖钮
    for (const sx of [-1, 1]) B.tor(F.bronze, x + sx * u(0.27), y + u(0.48), z, u(0.075), u(0.018), Math.PI, 0, Math.PI / 2, 0, 12);  // 双耳
  };
  // 花瓶: 圈足+腹+肩+颈+口沿+青花纹带; 高瓶插梅枝
  const vase = (x, y, z, h = 0.5, m = F.blue) => {
    B.cyl(m, x, y + h * 0.04, z, h * 0.17, h * 0.19, h * 0.08, 12);              // 圈足
    B.ell(m, x, y + h * 0.34, z, h * 0.26, h * 0.3, h * 0.26, 13, 10);           // 腹
    B.cyl(m, x, y + h * 0.72, z, h * 0.1, h * 0.17, h * 0.34, 11);               // 肩颈
    B.cyl(m, x, y + h * 0.93, z, h * 0.15, h * 0.1, h * 0.14, 11);               // 口沿
    const band = m === F.blue ? F.porc : F.blue;
    B.tor(band, x, y + h * 0.34, z, h * 0.255, h * 0.02, Math.PI * 2, Math.PI / 2, 0, 0, 16);
    B.tor(band, x, y + h * 0.58, z, h * 0.185, h * 0.016, Math.PI * 2, Math.PI / 2, 0, 0, 14);
    if (h >= 0.42 && m !== F.bronze) {                                            // 梅枝瓶花
      const bx0 = x, by0 = y + h * 0.95;
      B.limb(F.wood, [bx0, by0, z], [bx0 + h * 0.22, by0 + h * 0.42, z + h * 0.05], 0.014, 0.008, 6);
      B.limb(F.wood, [bx0, by0, z], [bx0 - h * 0.3, by0 + h * 0.3, z - h * 0.04], 0.012, 0.007, 6);
      B.limb(F.wood, [bx0 + h * 0.12, by0 + h * 0.24, z + h * 0.03], [bx0 + h * 0.34, by0 + h * 0.34, z + h * 0.12], 0.008, 0.005, 5);
      for (let i = 0; i < 9; i++) { const t = i / 8;
        B.ell(i % 3 ? F.blossom : F.porc, bx0 + h * (-0.3 + t * 0.64), by0 + h * (0.3 + Math.sin(t * 2.6) * 0.14), z + h * (t - 0.5) * 0.12, 0.028, 0.024, 0.028, 7, 5); }
    }
  };
  // 烛台 (五供用)
  const candlestick = (x, y, z, s = 1) => {
    B.cyl(F.bronze, x, y + 0.03 * s, z, 0.09 * s, 0.06 * s, 0.06 * s, 10);
    B.cyl(F.bronze, x, y + 0.2 * s, z, 0.02 * s, 0.028 * s, 0.3 * s, 8);
    B.ell(F.bronze, x, y + 0.22 * s, z, 0.045 * s, 0.06 * s, 0.045 * s, 8, 6);
    B.cyl(F.bronze, x, y + 0.38 * s, z, 0.055 * s, 0.035 * s, 0.05 * s, 10);     // 烛盘
    B.cyl(F.red, x, y + 0.52 * s, z, 0.026 * s, 0.026 * s, 0.24 * s, 9);         // 红烛
    B.cone(F.lampPaper, x, y + 0.68 * s, z, 0.016 * s, 0.055 * s, 7);             // 烛焰
  };
  // 五供: 香炉居中, 烛台/花瓶成对 (w 为供案宽)
  const wugong = (x, y, z, w) => {
    censer(x, y, z, Math.min(1.05, w * 0.3));
    const sc = Math.min(1, w * 0.58);
    for (const sx of [-1, 1]) { candlestick(x + sx * w * 0.27, y, z, sc); vase(x + sx * w * 0.42, y, z, 0.5 * sc, F.blue); }
  };
  const booksRow = (x, y, z, w, rot = 0) => {   // 线装书一排: 书脊+签条+书口
    const G = frame(x, z, rot); let cx = -w / 2;
    for (let i = 0; cx < w / 2 - 0.04 && i < 18; i++) {
      const bw = 0.04 + ((i * 29) % 4) * 0.011, bh = 0.24 + ((i * 17) % 3) * 0.02;
      G.bx(i % 3 ? F.book : F.bookY, cx + bw / 2, y + bh / 2, 0, bw, bh, 0.17);
      G.bx(F.paper, cx + bw / 2, y + bh - 0.045, 0.088, bw * 0.55, 0.07, 0.006);  // 书签
      cx += bw + 0.01;
    }
  };
  // 书架/多宝格: 顶柜帽+格架+函套书函+瓷器摆件+下柜门 (rot 0 背靠北墙面朝南)
  const shelf = (x, z, w, rot = 0) => {
    const G = frame(x, z, rot);
    G.bx(F.wood, 0, 1.0, -0.16, w - 0.04, 2.0, 0.04);                            // 背板
    for (const sx of [-1, 1]) G.bx(F.wood, sx * (w / 2 - 0.035), 1.0, 0, 0.07, 2.0, 0.36);
    G.bx(F.wood, 0, 2.04, 0, w + 0.1, 0.09, 0.44);                               // 顶柜帽
    G.bx(F.gilt, 0, 1.97, 0.19, w - 0.06, 0.03, 0.02);
    G.bx(F.wood, 0, 0.07, 0, w, 0.14, 0.4);                                      // 底座
    G.bx(F.wood, 0, 0.62, 0, w - 0.07, 0.05, 0.34);                              // 格板
    G.bx(F.wood, 0, 1.12, 0, w - 0.07, 0.05, 0.34);
    G.bx(F.wood, 0, 1.6, 0, w - 0.07, 0.05, 0.34);
    G.bx(F.wood, 0, 1.36, 0, 0.05, 0.95, 0.32);                                  // 中竖隔 (上两格)
    for (const sx of [-1, 1]) {                                                   // 下柜门+铜环
      G.bx(F.huali, sx * w * 0.25, 0.36, 0.185, w * 0.44, 0.44, 0.03);
      const [wx, wz] = G.pt(sx * 0.09, 0.21);
      B.tor(F.bronze, wx, 0.36, wz, 0.035, 0.008, Math.PI * 2, 0, rot, 0, 10);
    }
    // 函套: 一函多册, 函面签条+扎带
    const cases = (y, x0, x1) => { let cx = x0;
      for (let i = 0; cx < x1 - 0.14 && i < 8; i++) { const cw = 0.24 + ((i * 23) % 3) * 0.05;
        G.bx(i % 2 ? F.book : F.bookY, cx + cw / 2, y + 0.15, 0.0, cw, 0.3, 0.24);
        G.bx(F.paper, cx + cw * 0.3, y + 0.21, 0.125, cw * 0.34, 0.1, 0.008);
        G.bx(F.silk, cx + cw * 0.72, y + 0.15, 0.125, 0.022, 0.3, 0.008);
        cx += cw + 0.025; } };
    cases(0.645, -w / 2 + 0.09, w / 2 - 0.09);
    cases(1.625, -w / 2 + 0.09, -0.06);
    // 上右格: 瓷瓶+玉摆件+卧书
    const [vx, vz] = G.pt(w * 0.26, 0); vase(vx, 1.625, vz, 0.32, F.porc);
    G.el(F.jade, w * 0.42, 1.72, 0, 0.09, 0.1, 0.07, 9, 7);
    G.bx(F.wood, w * 0.42, 1.645, 0, 0.2, 0.04, 0.14);
    cases(1.145, 0.06, w / 2 - 0.09);
    const [bx2, bz2] = G.pt(-w * 0.3, 0); booksRow(bx2, 1.145, bz2, w * 0.34, rot);
  };
  // 架子床: 床身牙板+被褥枕+四柱顶架门罩+三面围栏+帐幔束帘+脚踏
  const bed = (x, z, w = 1.9, d = 1.25) => {
    B.box(F.wood, x, 0.3, z, w, 0.32, d);                                        // 床身
    B.box(F.huali, x, 0.34, z + d / 2 + 0.012, w - 0.24, 0.2, 0.025);            // 前牙板
    for (const sx of [-1, 1]) B.box(F.wood, x + sx * (w / 2 - 0.09), 0.07, z + d / 2 - 0.09, 0.12, 0.14, 0.12);
    B.box(F.cloth, x, 0.52, z, w - 0.08, 0.13, d - 0.08);                        // 褥
    B.box(F.brocadeR, x + 0.18, 0.62, z + 0.04, w - 0.62, 0.1, d - 0.3);         // 锦被
    B.cyl(F.brocadeR, x - w / 2 + 0.62, 0.64, z + 0.04, 0.075, 0.075, d - 0.32, 10, Math.PI / 2);  // 被头卷折
    B.box(F.brocadeB, x - w / 2 + 0.34, 0.65, z, 0.44, 0.15, 0.62);              // 枕
    for (const sz of [-1, 1]) B.ell(F.brocadeB, x - w / 2 + 0.34, 0.65, z + sz * 0.32, 0.2, 0.07, 0.045, 9, 7);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(F.wood, x + sx * (w / 2 - 0.05), 1.18, z + sz * (d / 2 - 0.05), 0.085, 2.36, 0.085);
      B.ell(F.gilt, x + sx * (w / 2 - 0.05), 2.42, z + sz * (d / 2 - 0.05), 0.055, 0.06, 0.055, 8, 6);
    }
    B.box(F.wood, x, 2.34, z + d / 2 - 0.05, w, 0.11, 0.07);                     // 顶架前楣
    B.box(F.wood, x, 2.34, z - d / 2 + 0.05, w, 0.11, 0.07);
    for (const sx of [-1, 1]) B.box(F.wood, x + sx * (w / 2 - 0.05), 2.34, z, 0.07, 0.11, d);
    B.box(F.huali, x, 2.14, z + d / 2 - 0.045, w - 0.18, 0.3, 0.04);             // 门罩雕板
    B.box(F.gilt, x, 2.0, z + d / 2 - 0.03, w - 0.3, 0.03, 0.02);
    for (let i = -2; i <= 2; i++) B.ell(F.gilt, x + i * w * 0.17, 2.14, z + d / 2 - 0.015, 0.07, 0.09, 0.02, 8, 6);
    // 三面围栏: 上下横杆+竖棂
    const rail = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(3, Math.round(len / 0.19));
      B.limb(F.wood, [x0, 0.98, z0], [x1, 0.98, z1], 0.028, 0.028, 7);
      B.limb(F.wood, [x0, 0.62, z0], [x1, 0.62, z1], 0.024, 0.024, 7);
      for (let i = 1; i < n; i++) { const t = i / n;
        B.box(F.huali, x0 + (x1 - x0) * t, 0.8, z0 + (z1 - z0) * t, 0.032, 0.36, 0.032); }
    };
    rail(x - w / 2 + 0.06, z - d / 2 + 0.06, x + w / 2 - 0.06, z - d / 2 + 0.06);
    rail(x - w / 2 + 0.06, z - d / 2 + 0.06, x - w / 2 + 0.06, z + d / 2 - 0.06);
    rail(x + w / 2 - 0.06, z - d / 2 + 0.06, x + w / 2 - 0.06, z + d / 2 - 0.06);
    for (const sx of [-1, 1]) {                                                   // 帐幔束帘 (前柱内侧)
      B.ell(F.silk, x + sx * (w / 2 - 0.17), 1.55, z + d / 2 - 0.1, 0.13, 0.62, 0.09, 9, 8);
      B.tor(F.gilt, x + sx * (w / 2 - 0.17), 1.28, z + d / 2 - 0.1, 0.1, 0.018, Math.PI * 2, Math.PI / 2, 0, 0, 12);
      B.cone(F.brocadeR, x + sx * (w / 2 - 0.17), 1.12, z + d / 2 - 0.1, 0.045, 0.16, 8, Math.PI);
    }
    B.box(F.wood, x, 0.11, z + d / 2 + 0.24, w - 0.35, 0.22, 0.32);              // 脚踏
    B.box(F.brocadeB, x, 0.245, z + d / 2 + 0.24, w - 0.45, 0.05, 0.24);
  };
  // 罗汉床: 床身+三面围子(框+棂)+锦垫+靠枕+炕几
  const luohan = (x, z, rot = 0) => {
    const G = frame(x, z, rot);
    G.bx(F.huali, 0, 0.28, 0, 1.98, 0.36, 0.94);
    G.bx(F.wood, 0, 0.32, 0.485, 1.7, 0.2, 0.025);                               // 前牙板
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) G.bx(F.huali, sx * 0.9, 0.06, sz * 0.38, 0.11, 0.12, 0.11);
    G.bx(F.brocadeR, 0, 0.51, 0, 1.88, 0.1, 0.86);                               // 锦垫
    const panel = (lx, lz, len, along) => {                                       // 围子: 框+竖棂
      const put = (off, y, sx, sy, sz) => along === "x" ? G.bx(F.huali, lx + off, y, lz, sx, sy, sz) : G.bx(F.huali, lx, y, lz + off, sx, sy, sz);
      put(0, 0.92, along === "x" ? len : 0.06, 0.07, along === "x" ? 0.06 : len);
      put(0, 0.6, along === "x" ? len : 0.05, 0.05, along === "x" ? 0.05 : len);
      const n = Math.round(len / 0.24);
      for (let i = 0; i <= n; i++) put(-len / 2 + len * i / n, 0.76, 0.04, 0.34, 0.04);
    };
    panel(0, -0.44, 1.98, "x"); panel(-0.96, 0, 0.94, "z"); panel(0.96, 0, 0.94, "z");
    for (const sx of [-1, 1]) {                                                   // 靠枕
      const [ax, az] = G.pt(sx * 0.68 - 0.26, -0.24), [bx3, bz3] = G.pt(sx * 0.68 + 0.26, -0.24);
      B.limb(F.brocadeB, [ax, 0.66, az], [bx3, 0.66, bz3], 0.11, 0.11, 10);
      G.bx(F.brocadeG, sx * 0.68, 0.62, 0.08, 0.42, 0.13, 0.3);
    }
    G.bx(F.wood, 0, 0.62, -0.05, 0.62, 0.05, 0.4);                               // 炕几
    for (const sx of [-1, 1]) G.bx(F.wood, sx * 0.26, 0.575, -0.05, 0.05, 0.05, 0.34);
    const [vx, vz] = G.pt(-0.16, -0.05); vase(vx, 0.645, vz, 0.3, F.cloisonne);
    G.bx(F.book, 0.16, 0.665, -0.05, 0.24, 0.045, 0.17);
    G.bx(F.paper, 0.16, 0.69, -0.05, 0.2, 0.008, 0.14);
  };
  // 匾额 (北墙, y=中心高): 石青地金字示意+描金框; 不编造具体匾文
  const plaque = (x, y, z, w, rot = 0) => {
    const h = w * 0.31, G = frame(x, z, rot);
    G.bx(F.wood, 0, y, -0.035, w + 0.14, h + 0.14, 0.06);
    const [fx, fz] = G.pt(0, 0.005); face(F.plaque, fx, y, fz, w, h, rot);
    G.bx(F.gilt, 0, y + h / 2 + 0.045, -0.01, w + 0.14, 0.045, 0.05);
    G.bx(F.gilt, 0, y - h / 2 - 0.045, -0.01, w + 0.14, 0.045, 0.05);
  };
  // 对联 (柱联示意): 朱红地金字
  const couplet = (x, y, z, h = 2.2, rot = 0) => {
    const G = frame(x, z, rot);
    G.bx(F.wood, 0, y, -0.03, 0.4, h + 0.1, 0.05);
    const [fx, fz] = G.pt(0, 0.0); face(F.couplet, fx, y, fz, 0.32, h, rot);
  };
  // 挂屏: 紫檀框+山水绢面
  const hangScreen = (x, y, z, w = 1.7, h = 1.05, rot = 0) => {
    const G = frame(x, z, rot);
    G.bx(F.wood, 0, y, -0.03, w + 0.12, h + 0.12, 0.05);
    const [fx, fz] = G.pt(0, 0.005); face(F.land, fx, y, fz, w, h, rot);
    G.bx(F.gilt, 0, y + h / 2 + 0.03, -0.005, w + 0.12, 0.035, 0.04);
    G.bx(F.gilt, 0, y - h / 2 - 0.03, -0.005, w + 0.12, 0.035, 0.04);
    for (const sx of [-1, 1]) G.bx(F.gilt, sx * (w / 2 + 0.03), y, -0.005, 0.035, h + 0.12, 0.04);
  };
  // 真字匾额 (已知匾文/殿名才用, 无据仍用 plaque 金字示意)
  const plaqueText = (x, y, z, w, text, rot = 0) => {
    const h = w * 0.31, G = frame(x, z, rot);
    G.bx(F.wood, 0, y, -0.035, w + 0.14, h + 0.14, 0.06);
    const [fx, fz] = G.pt(0, 0.005); face(F.textPlaque(text), fx, y, fz, w, h, rot);
    G.bx(F.gilt, 0, y + h / 2 + 0.045, -0.01, w + 0.14, 0.045, 0.05);
    G.bx(F.gilt, 0, y - h / 2 - 0.045, -0.01, w + 0.14, 0.045, 0.05);
  };
  return { table, qiaotou, chair, throne, screen, lampStand, censer, vase, booksRow, shelf, bed, luohan,
           plaque, plaqueText, couplet, hangScreen, wugong, candlestick, frame, face };
}
const courtBuilder = (K, x, y, z) => { const B = builder(K, placeM(x, y, z)); B.F = courtMats(K); return B; };

// 奉先殿: 前殿中心 (182.3,-660) 台明高1.4; 后殿中心 (182.5,-690) 台基0.5 (估计)
export function fengxianInterior(K, cols) { return [captureFurnish(K, "fengxianInterior", 182.4, -675, 48, () => fengxianBody(K, cols))]; }
function fengxianBody(K, cols) {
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
export function yuqingInterior(K, cols) { return [captureFurnish(K, "yuqingInterior", 133.8, -666, 38, () => yuqingBody(K, cols))]; }
function yuqingBody(K, cols) {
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
export function zhaigongInterior(K, cols) { return [captureFurnish(K, "zhaigongInterior", 93, -665, 38, () => zhaigongBody(K, cols))]; }
function zhaigongBody(K, cols) {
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

// ---------------------------------------------------------------- 空殿陈设补全 (2026-12-27 Muse, Ethan: 按ABC级全部补充)
// A=原状/老照片可照做, B=档案文字复原(格局有据细节估计), C=功能示意(推测, 不编造原状). 宁寿宫区取乾隆层.
// 几何进 area K 批次按材质合并, 低段数, 不投阴影. 坐标/尺寸取 data/zone-b-inner.js 台账 (kit殿台明0.9, simple殿0.5).
const courtBuilderR = (K, x, y, z, rot = 0) => { const B = builder(K, placeM(x, y, z, rot)); B.F = courtMats(K); return B; };
function extras(B, P) {
  const F = B.F;
  // 重檐龛顶: 两层檐 (檐板+斜坡+翘角+脊饰), 中心 (x,z), 底高 y, 宽 w
  const eaves = (x, y, z, w, s = 1) => {
    for (let t = 0; t < 2; t++) {
      const ww = w * (1 - t * 0.24), yy = y + t * 0.34 * s;
      B.box(F.goldD, x, yy, z, ww, 0.07 * s, 0.92 * s);                          // 檐板
      B.box(F.red, x, yy + 0.1 * s, z + 0.1 * s, ww * 0.92, 0.05 * s, 0.55 * s, 0.5);   // 前坡
      B.box(F.red, x, yy + 0.1 * s, z - 0.1 * s, ww * 0.92, 0.05 * s, 0.55 * s, -0.5);  // 后坡
      for (const sx of [-1, 1]) B.cone(F.gilt, x + sx * ww / 2, yy + 0.1 * s, z + 0.38 * s, 0.05 * s, 0.2 * s, 6, 0.7, 0, sx * -0.6);  // 翘角
    }
    B.box(F.gilt, x, y + 0.82 * s, z, w * 0.5, 0.07 * s, 0.12 * s);              // 脊
    B.ell(F.gilt, x, y + 0.93 * s, z, 0.07 * s, 0.09 * s, 0.07 * s, 8, 6);       // 脊饰宝珠
  };
  // 坐佛: 莲座(仰覆莲瓣)+结跏趺+袈裟身+手印+头髻耳+背光 (底高 y)
  const buddha = (x, y, z, s = 1, m = F.gilt) => {
    B.cyl(F.goldD, x, y + 0.06 * s, z, 0.4 * s, 0.34 * s, 0.12 * s, 14);         // 覆莲座
    B.cyl(m, x, y + 0.17 * s, z, 0.33 * s, 0.4 * s, 0.11 * s, 14);               // 仰莲座
    for (let i = 0; i < 9; i++) { const a = (i / 9 - 0.5) * Math.PI * 1.1;
      B.ell(m, x + Math.sin(a) * 0.37 * s, y + 0.17 * s, z + Math.cos(a) * 0.37 * s, 0.055 * s, 0.075 * s, 0.03 * s, 7, 5, 0.35, a, 0); }
    B.ell(m, x, y + 0.3 * s, z + 0.03 * s, 0.36 * s, 0.14 * s, 0.27 * s, 12, 8); // 结跏趺
    B.ell(m, x, y + 0.62 * s, z, 0.27 * s, 0.36 * s, 0.21 * s, 12, 9);           // 身
    B.box(F.red, x - 0.05 * s, y + 0.68 * s, z + 0.17 * s, 0.3 * s, 0.42 * s, 0.05 * s, 0, 0, 0.5);  // 袈裟斜披
    B.ell(m, x, y + 0.42 * s, z + 0.2 * s, 0.13 * s, 0.07 * s, 0.09 * s, 9, 7);  // 禅定手
    for (const sx of [-1, 1]) {
      B.limb(m, [x + sx * 0.24 * s, y + 0.82 * s, z], [x + sx * 0.16 * s, y + 0.46 * s, z + 0.14 * s], 0.075 * s, 0.06 * s, 8);  // 臂
      B.ell(m, x + sx * 0.17 * s, y + 1.06 * s, z, 0.035 * s, 0.09 * s, 0.04 * s, 7, 5);   // 长耳
    }
    B.ell(m, x, y + 1.08 * s, z, 0.165 * s, 0.19 * s, 0.165 * s, 12, 9);         // 头
    B.ell(m, x, y + 1.28 * s, z, 0.085 * s, 0.085 * s, 0.085 * s, 9, 7);         // 肉髻
    B.ell(F.red, x, y + 1.13 * s, z + 0.16 * s, 0.02 * s, 0.02 * s, 0.012 * s, 7, 5);  // 白毫
    B.cyl(F.brocadeR, x, y + 0.78 * s, z - 0.17 * s, 0.52 * s, 0.52 * s, 0.035 * s, 20, Math.PI / 2);  // 背光盘
    B.tor(F.gilt, x, y + 0.78 * s, z - 0.14 * s, 0.52 * s, 0.03 * s, Math.PI * 2, 0, 0, 0, 20);
    B.cone(F.gilt, x, y + 1.42 * s, z - 0.15 * s, 0.06 * s, 0.16 * s, 7);        // 背光火焰尖
  };
  return {
    // 佛龛: 须弥座+龛柱+重檐龛顶+莲座佛像背光+供案五供
    niche(x, z, s = 1, m = F.gilt) { s *= 0.92;
      B.box(F.goldD, x, 0.09 * s, z, 1.7 * s, 0.18 * s, 0.85 * s);               // 须弥座下枋
      B.box(F.red, x, 0.26 * s, z, 1.5 * s, 0.16 * s, 0.72 * s);                 // 束腰
      B.box(F.goldD, x, 0.4 * s, z, 1.64 * s, 0.13 * s, 0.82 * s);               // 上枋
      B.box(F.brocadeR, x, 1.45 * s, z - 0.3 * s, 1.44 * s, 2.0 * s, 0.07 * s);  // 龛背锦面
      for (const sx of [-1, 1]) {
        B.cyl(F.red, x + sx * 0.68 * s, 1.45 * s, z + 0.24 * s, 0.075 * s, 0.085 * s, 2.0 * s, 10);  // 龛柱
        B.box(F.gilt, x + sx * 0.68 * s, 2.5 * s, z + 0.24 * s, 0.2 * s, 0.12 * s, 0.2 * s);          // 柱头
        B.box(F.gilt, x + sx * 0.68 * s, 0.52 * s, z + 0.24 * s, 0.2 * s, 0.1 * s, 0.2 * s);
        B.ell(F.silk, x + sx * 0.56 * s, 2.05 * s, z + 0.26 * s, 0.09 * s, 0.42 * s, 0.06 * s, 8, 7);  // 龛帘束起
      }
      B.box(F.red, x, 2.42 * s, z + 0.05 * s, 1.56 * s, 0.16 * s, 0.66 * s);     // 龛额枋
      B.box(F.gilt, x, 2.31 * s, z + 0.3 * s, 1.3 * s, 0.05 * s, 0.03);          // 额枋描金
      eaves(x, 2.56 * s, z, 1.95 * s, s);                                        // 重檐龛顶
      buddha(x, 0.47 * s, z + 0.02 * s, s, m);
      P.table(x, z + 1.2 * s, 1.7 * s, 0.55, 0.82, F.red);                        // 供案
      P.wugong(x, 0.82, z + 1.2 * s, 1.7 * s);                                   // 五供
    },
    // 天将/真君立像: 台座+甲胄(胸甲/肩吞/战裙)+兜鍪+持戟示意
    statue(x, z, s = 1, m = F.bronze) {
      B.box(F.wood, x, 0.14 * s, z, 0.85 * s, 0.28 * s, 0.85 * s);
      B.box(F.goldD, x, 0.33 * s, z, 0.7 * s, 0.1 * s, 0.7 * s);
      for (const sx of [-1, 1]) {
        B.limb(m, [x + sx * 0.14 * s, 1.05 * s, z], [x + sx * 0.2 * s, 0.42 * s, z + 0.05 * s], 0.1 * s, 0.085 * s, 8);  // 腿
        B.box(m, x + sx * 0.21 * s, 0.4 * s, z + 0.12 * s, 0.13 * s, 0.07 * s, 0.26 * s);   // 战靴
        B.ell(m, x + sx * 0.3 * s, 1.72 * s, z, 0.14 * s, 0.16 * s, 0.15 * s, 9, 7);        // 肩吞
      }
      B.cyl(m, x, 1.18 * s, z, 0.34 * s, 0.26 * s, 0.42 * s, 11);                // 战裙甲片
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * Math.PI * 1.15;
        B.box(F.goldD, x + Math.sin(a) * 0.33 * s, 1.1 * s, z + Math.cos(a) * 0.33 * s, 0.13 * s, 0.3 * s, 0.03 * s, 0.12, a, 0); }
      B.cyl(m, x, 1.58 * s, z, 0.26 * s, 0.3 * s, 0.44 * s, 11);                 // 躯干甲
      B.ell(F.gilt, x, 1.66 * s, z + 0.24 * s, 0.17 * s, 0.2 * s, 0.08 * s, 10, 8);  // 胸甲护心镜面
      B.tor(F.red, x, 1.4 * s, z, 0.29 * s, 0.035 * s, Math.PI * 2, Math.PI / 2, 0, 0, 14);  // 束带
      B.limb(m, [x - 0.32 * s, 1.66 * s, z], [x - 0.46 * s, 1.18 * s, z + 0.14 * s], 0.085 * s, 0.07 * s, 8);  // 左臂下垂
      B.ell(m, x - 0.47 * s, 1.12 * s, z + 0.16 * s, 0.07 * s, 0.09 * s, 0.07 * s, 8, 6);
      B.limb(m, [x + 0.32 * s, 1.66 * s, z], [x + 0.44 * s, 1.34 * s, z + 0.1 * s], 0.085 * s, 0.07 * s, 8);   // 右臂持戟
      B.limb(F.wood, [x + 0.46 * s, 0.42 * s, z + 0.12 * s], [x + 0.46 * s, 2.5 * s, z + 0.12 * s], 0.028 * s, 0.024 * s, 7);  // 戟杆
      B.cone(F.gilt, x + 0.46 * s, 2.66 * s, z + 0.12 * s, 0.05 * s, 0.34 * s, 7);          // 戟尖
      B.box(F.gilt, x + 0.36 * s, 2.42 * s, z + 0.12 * s, 0.2 * s, 0.05 * s, 0.02 * s, 0, 0, 0.35);  // 戟枝
      B.cone(F.brocadeR, x + 0.46 * s, 2.28 * s, z + 0.12 * s, 0.07 * s, 0.2 * s, 8, Math.PI);       // 戟缨
      B.ell(m, x, 1.98 * s, z, 0.175 * s, 0.2 * s, 0.175 * s, 11, 9);            // 头
      B.cone(F.dark, x, 1.76 * s, z + 0.12 * s, 0.09 * s, 0.3 * s, 8, Math.PI - 0.25);      // 须髯
      B.cyl(m, x, 2.16 * s, z, 0.14 * s, 0.19 * s, 0.16 * s, 11);                // 兜鍪
      B.cone(F.gilt, x, 2.34 * s, z, 0.05 * s, 0.2 * s, 7);
      for (const sx of [-1, 1]) B.box(m, x + sx * 0.2 * s, 2.12 * s, z - 0.04 * s, 0.04 * s, 0.22 * s, 0.16 * s, 0, 0, sx * 0.35);  // 盔翅
    },
    // 玉山: 雕花木座+青玉多峰山体+松亭人物示意+瀑布
    jadeMountain(x, z, s = 1) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1])
        B.box(F.wood, x + sx * 0.98 * s, 0.3 * s, z + sz * 0.52 * s, 0.12 * s, 0.6 * s, 0.12 * s);
      B.box(F.wood, x, 0.52 * s, z + 0.56 * s, 2.05 * s, 0.24 * s, 0.06 * s);    // 座前牙板
      B.box(F.huali, x, 0.52 * s, z + 0.6 * s, 1.7 * s, 0.15 * s, 0.025 * s);
      for (let i = -2; i <= 2; i++) B.ell(F.gilt, x + i * 0.38 * s, 0.52 * s, z + 0.62 * s, 0.09 * s, 0.06 * s, 0.02 * s, 8, 6);
      B.box(F.wood, x, 0.68 * s, z, 2.3 * s, 0.1 * s, 1.35 * s);                 // 座面
      B.box(F.goldD, x, 0.76 * s, z, 2.4 * s, 0.06 * s, 1.45 * s);
      const peak = (px, py, pz, rx, ry, rz) => B.ell(F.jade, x + px * s, py * s, z + pz * s, rx * s, ry * s, rz * s, 8, 6);  // 低段数切面感
      peak(0, 1.5, -0.05, 0.95, 0.78, 0.55); peak(-0.62, 1.22, 0.14, 0.52, 0.52, 0.42);
      peak(0.66, 1.3, -0.12, 0.48, 0.62, 0.4); peak(0.08, 2.12, -0.08, 0.44, 0.5, 0.36);
      peak(-0.3, 1.85, 0.1, 0.36, 0.42, 0.3); peak(0.45, 1.9, 0.16, 0.3, 0.36, 0.26);
      peak(-0.85, 0.98, -0.2, 0.34, 0.3, 0.3); peak(0.9, 1.0, 0.22, 0.32, 0.28, 0.28);
      B.limb(F.jade, [x - 0.5 * s, 1.7 * s, z + 0.3 * s], [x + 0.3 * s, 2.0 * s, z + 0.22 * s], 0.13 * s, 0.09 * s, 8);  // 山脊
      B.box(F.porc, x + 0.18 * s, 1.35 * s, z + 0.52 * s, 0.14 * s, 0.95 * s, 0.04 * s, 0.18);   // 瀑布
      const pine = (px, py, pz, ps) => {
        B.limb(F.wood, [x + px * s, py * s, z + pz * s], [x + (px + 0.08) * s, (py + 0.3 * ps) * s, z + pz * s], 0.03 * s, 0.02 * s, 6);
        B.ell(F.pine, x + (px + 0.1) * s, (py + 0.38 * ps) * s, z + pz * s, 0.2 * ps * s, 0.09 * ps * s, 0.16 * ps * s, 9, 7);
        B.ell(F.pine, x + (px - 0.08) * s, (py + 0.28 * ps) * s, z + pz * s, 0.15 * ps * s, 0.07 * ps * s, 0.12 * ps * s, 8, 6);
      };
      pine(-0.55, 1.55, 0.34, 1); pine(0.62, 1.7, 0.3, 0.8); pine(-0.05, 2.3, 0.18, 0.7); pine(0.88, 1.18, 0.4, 0.65);
      // 山腰小亭 + 人物点景
      B.box(F.red, x - 0.28 * s, 1.62 * s, z + 0.44 * s, 0.2 * s, 0.16 * s, 0.18 * s);
      B.cone(F.goldD, x - 0.28 * s, 1.78 * s, z + 0.44 * s, 0.19 * s, 0.13 * s, 4, 0, Math.PI / 4, 0);
      for (const [px, py, pz, mm] of [[0.3, 1.06, 0.5, F.red], [0.42, 1.02, 0.52, F.blue], [-0.6, 0.95, 0.42, F.yellow]])
        B.cyl(mm, x + px * s, py * s, z + pz * s, 0.05 * s, 0.035 * s, 0.16 * s, 7);
    },
    // 戏台: 台基前牙板+台柱额枋+出将入相门帘+守旧山水+台上桌椅+台口栏杆
    stage(x, z, w, d) {
      B.box(F.wood, x, 0.55, z, w, 1.1, d);
      B.box(F.red, x, 0.62, z + d / 2 + 0.02, w - 0.5, 0.85, 0.05);              // 台基前脸
      for (let i = 0; i < Math.floor(w / 1.1); i++)
        B.ell(F.gilt, x - w / 2 + 0.7 + i * 1.1, 0.62, z + d / 2 + 0.055, 0.16, 0.2, 0.025, 8, 6);
      B.box(F.carpet, x, 1.13, z, w - 0.25, 0.06, d - 0.25);                     // 台面毯
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        B.cyl(F.red, x + sx * (w / 2 - 0.32), 2.55, z + sz * (d / 2 - 0.32), 0.11, 0.12, 2.9, 11);  // 台柱
        B.box(F.gilt, x + sx * (w / 2 - 0.32), 4.06, z + sz * (d / 2 - 0.32), 0.3, 0.14, 0.3);      // 柱头斗
        B.cyl(F.goldD, x + sx * (w / 2 - 0.32), 1.2, z + sz * (d / 2 - 0.32), 0.16, 0.18, 0.1, 10);
      }
      B.box(F.red, x, 4.22, z + d / 2 - 0.32, w - 0.3, 0.24, 0.16);              // 前额枋
      B.box(F.gilt, x, 4.22, z + d / 2 - 0.23, w - 0.7, 0.13, 0.03);
      for (let i = 0; i < Math.floor(w / 1.3); i++)
        B.ell(F.wood, x - w / 2 + 0.85 + i * 1.3, 4.22, z + d / 2 - 0.2, 0.14, 0.07, 0.02, 8, 6);
      B.box(F.brocadeR, x, 3.95, z + d / 2 - 0.34, w - 0.9, 0.3, 0.04);          // 台口幔帐
      for (let i = 0; i < Math.floor(w / 0.55); i++)
        B.cone(F.brocadeY, x - w / 2 + 0.6 + i * 0.55, 3.72, z + d / 2 - 0.34, 0.05, 0.16, 7, Math.PI);
      // 后台隔断: 守旧 (山水) + 出将/入相两门帘
      const bz = z - d / 2 + 0.85;
      B.box(F.wood, x, 2.55, bz - 0.04, w - 0.7, 2.9, 0.07);
      P.face(F.land, x, 2.6, bz + 0.005, w * 0.42, 2.3);
      for (const sx of [-1, 1]) {
        B.box(F.ink, x + sx * w * 0.34, 2.35, bz + 0.01, 0.95, 2.5, 0.04);       // 门洞
        B.box(F.brocadeG, x + sx * w * 0.34 - sx * 0.24, 2.42, bz + 0.06, 0.48, 2.3, 0.035, 0, sx * 0.18, 0);  // 门帘半掩
        B.box(F.gilt, x + sx * w * 0.34, 3.72, bz + 0.04, 1.05, 0.16, 0.04);     // 门额 (出将/入相示意, 无字)
        P.lampStand(x + sx * (w / 2 - 0.35), z + d / 2 + 0.6, 1.45);              // 台口宫灯 (台前地面)
      }
      P.table(x - w * 0.18, z + 0.3, 1.35, 0.55, 0.85, F.huali, 1.16);           // 台上桌 (一桌二椅)
      P.chair(x + w * 0.14, z + 0.3, -Math.PI / 2, F.huali, 1.16);
      P.chair(x - w * 0.18, z - 0.55, 0, F.huali, 1.16);
      P.vase(x - w * 0.18 - 0.4, 2.01, z + 0.3, 0.34, F.blue);
      // 台口两侧栏杆
      for (const sx of [-1, 1]) {
        B.limb(F.red, [x + sx * (w / 2 - 0.32), 1.95, z + d / 2 - 0.32], [x + sx * (w / 2 - 0.32), 1.95, z + d / 2 - 1.7], 0.035, 0.035, 7);
        for (let i = 0; i < 4; i++) B.box(F.red, x + sx * (w / 2 - 0.32), 1.55, z + d / 2 - 0.55 - i * 0.38, 0.045, 0.8, 0.045);
      }
      // 登台阶梯 (东侧)
      for (let i = 0; i < 4; i++) B.box(F.wood, x + w / 2 + 0.28, 0.14 + i * 0.27, z + d / 2 - 0.9 - i * 0.0, 0.56, 0.28, 0.9 - i * 0.12);
    },
    // 库房架柜: 木架格架+箱匣/缎匹卷/函套 (kind=box/silk/book)
    racks(x, z, w, rows = 2, kind = "box") {
      for (let r = 0; r < rows; r++) {
        const zz = z + r * 2.3;
        for (let i = 0; i < Math.floor(w / 3); i++) {
          const xx = x - w / 2 + 1.6 + i * 3;
          for (const sx of [-1, 1]) B.box(F.wood, xx + sx * 1.32, 1.1, zz, 0.09, 2.2, 0.72);
          B.box(F.wood, xx, 2.24, zz, 2.78, 0.09, 0.8);
          B.box(F.wood, xx, 0.1, zz, 2.78, 0.2, 0.78);
          B.box(F.wood, xx, 1.1, zz - 0.34, 2.7, 2.2, 0.05);                     // 背板
          for (let lv = 0; lv < 3; lv++) {
            const y = 0.24 + lv * 0.66;
            B.box(F.wood, xx, y, zz, 2.66, 0.05, 0.7);                           // 层板
            for (let k = 0; k < 3; k++) {
              const cx = xx - 0.86 + k * 0.86;
              if (kind === "silk") {                                             // 缎匹: 横卷+叠匹
                const mm = [F.brocadeR, F.brocadeY, F.brocadeB, F.brocadeG][(i + lv + k) % 4];
                B.cyl(mm, cx, y + 0.17, zz + 0.05, 0.13, 0.13, 0.72, 10, 0, 0, Math.PI / 2);
                B.cyl([F.silk, F.yellow, F.blue, F.red][(i + lv + k + 1) % 4], cx, y + 0.42, zz + 0.05, 0.11, 0.11, 0.66, 10, 0, 0, Math.PI / 2);
              } else if (kind === "book") {                                      // 函套列
                B.box(k % 2 ? F.book : F.bookY, cx, y + 0.26, zz + 0.02, 0.74, 0.46, 0.5);
                B.box(F.paper, cx - 0.16, y + 0.34, zz + 0.28, 0.22, 0.14, 0.01);
                B.box(F.silk, cx + 0.2, y + 0.26, zz + 0.28, 0.03, 0.46, 0.01);
              } else {                                                           // 箱匣: 箱体+盖+签+锁扣
                B.box(F.huali, cx, y + 0.22, zz + 0.02, 0.76, 0.4, 0.54);
                B.box(F.wood, cx, y + 0.45, zz + 0.02, 0.8, 0.07, 0.58);
                B.box(F.paper, cx - 0.18, y + 0.24, zz + 0.3, 0.2, 0.24, 0.01);
                B.box(F.bronze, cx + 0.12, y + 0.34, zz + 0.3, 0.09, 0.13, 0.025);
              }
            }
          }
        }
      }
    },
    // 药柜百眼: 柜体+抽屉格(面/签/铜环)+顶柜帽+柜台前药碾示意
    herbCabinet(x, z, w) {
      B.box(F.huali, x, 1.2, z - 0.06, w, 2.4, 0.5);
      B.box(F.wood, x, 2.46, z, w + 0.16, 0.12, 0.66);
      B.box(F.wood, x, 0.09, z, w + 0.1, 0.18, 0.62);
      const n = Math.floor(w / 0.44);
      for (let i = 0; i < n; i++) for (let lv = 0; lv < 5; lv++) {
        const dx = x - w / 2 + 0.26 + i * 0.44, dy = 0.42 + lv * 0.42;
        B.box(F.wood, dx, dy, z + 0.21, 0.38, 0.36, 0.035);
        B.box(F.paper, dx, dy + 0.07, z + 0.232, 0.16, 0.1, 0.008);              // 药签
        B.tor(F.bronze, dx, dy - 0.08, z + 0.24, 0.032, 0.007, Math.PI * 2, 0, 0, 0, 9);  // 拉环
      }
    },
    // 炕: 炕身+木炕沿+炕席+被褥枕+炕桌茶具+靠垫
    kang(x, z, w, d) {
      B.box(F.marbleD, x, 0.27, z, w, 0.54, d);                                  // 炕身
      B.box(F.wood, x, 0.56, z + d / 2 - 0.05, w, 0.09, 0.14);                  // 炕沿
      B.box(F.brocadeG, x, 0.58, z - 0.05, w - 0.12, 0.045, d - 0.2);           // 炕席
      B.box(F.brocadeR, x - w / 2 + 0.75, 0.72, z - 0.1, 1.25, 0.24, d - 0.55); // 叠被
      B.box(F.cloth, x - w / 2 + 0.75, 0.88, z - 0.1, 1.05, 0.1, d - 0.75);
      B.box(F.brocadeB, x - w / 2 + 0.42, 0.68, z + d / 2 - 0.42, 0.62, 0.16, 0.4);  // 枕
      for (let i = 0; i < Math.max(2, Math.floor(w / 1.5)); i++)                 // 沿墙靠垫
        B.box(i % 2 ? F.brocadeB : F.brocadeR, x - w / 2 + 1.7 + i * 1.45, 0.85, z - d / 2 + 0.24, 0.95, 0.55, 0.16, -0.16);
      P.table(x + 0.45, z + 0.05, 1.0, 0.62, 0.34, F.huali, 0.6);                // 炕桌
      B.ell(F.cloisonne, x + 0.3, 1.02, z + 0.05, 0.11, 0.09, 0.11, 10, 8);     // 茶壶
      B.limb(F.cloisonne, [x + 0.39, 1.04, z + 0.05], [x + 0.5, 1.1, z + 0.05], 0.025, 0.014, 6);
      for (const sx of [-1, 1]) B.cyl(F.porc, x + 0.62, 0.97, z + 0.05 + sx * 0.14, 0.045, 0.032, 0.055, 10);  // 茶杯
      P.booksRow(x + 0.8, 0.94, z + 0.05, 0.3);
    },
    // 仙楼龛: 两层楼阁 (下层佛堂+上层小阁, 重檐翘角/栏杆/格门)+供案五供
    xianlou(x, z, s = 1) { s *= 0.8;
      B.box(F.goldD, x, 0.1 * s, z, 2.7 * s, 0.2 * s, 1.1 * s);                  // 须弥座
      B.box(F.red, x, 0.3 * s, z, 2.45 * s, 0.2 * s, 0.95 * s);
      B.box(F.brocadeR, x, 1.25 * s, z - 0.38 * s, 2.3 * s, 1.75 * s, 0.07 * s); // 下层背屏
      for (const sx of [-1, 1]) {
        B.cyl(F.red, x + sx * 1.08 * s, 1.28 * s, z + 0.34 * s, 0.08 * s, 0.09 * s, 1.8 * s, 10);
        B.box(F.huali, x + sx * 0.82 * s, 1.22 * s, z + 0.36 * s, 0.42 * s, 1.6 * s, 0.04 * s);  // 格门
        for (let i = 0; i < 4; i++) B.box(F.gilt, x + sx * 0.82 * s, (0.68 + i * 0.38) * s, z + 0.39 * s, 0.34 * s, 0.03 * s, 0.015);
      }
      buddha(x, 0.4 * s, z + 0.05 * s, 1.05 * s);
      B.box(F.red, x, 2.24 * s, z + 0.1 * s, 2.5 * s, 0.16 * s, 0.85 * s);       // 下层额枋
      eaves(x, 2.38 * s, z, 2.95 * s, 1.12 * s);                                 // 一层檐
      // 上层小阁
      B.box(F.wood, x, 2.98 * s, z, 1.9 * s, 0.1 * s, 0.95 * s);                 // 阁底平台
      for (let i = 0; i < 7; i++) B.box(F.red, x - 0.84 * s + i * 0.28 * s, 3.2 * s, z + 0.44 * s, 0.04 * s, 0.34 * s, 0.04 * s);  // 栏杆
      B.limb(F.red, [x - 0.9 * s, 3.4 * s, z + 0.44 * s], [x + 0.9 * s, 3.4 * s, z + 0.44 * s], 0.032 * s, 0.032 * s, 7);
      B.box(F.brocadeB, x, 3.55 * s, z - 0.3 * s, 1.5 * s, 1.05 * s, 0.06 * s);
      for (const sx of [-1, 1]) B.cyl(F.red, x + sx * 0.68 * s, 3.58 * s, z + 0.26 * s, 0.06 * s, 0.07 * s, 1.1 * s, 9);
      buddha(x, 3.03 * s, z + 0.02 * s, 0.62 * s);
      B.box(F.red, x, 4.18 * s, z + 0.05 * s, 1.62 * s, 0.13 * s, 0.7 * s);
      eaves(x, 4.3 * s, z, 2.05 * s, 0.92 * s);                                  // 二层檐
      for (const sx of [-1, 1]) {                                                // 檐下小宫灯
        B.cyl(F.dark, x + sx * 1.25 * s, 2.2 * s, z + 0.42 * s, 0.01, 0.01, 0.3 * s, 5);
        B.box(F.lampPaper, x + sx * 1.25 * s, 1.92 * s, z + 0.42 * s, 0.2 * s, 0.26 * s, 0.2 * s);
        B.box(F.wood, x + sx * 1.25 * s, 2.08 * s, z + 0.42 * s, 0.26 * s, 0.04 * s, 0.26 * s);
        B.cone(F.brocadeR, x + sx * 1.25 * s, 1.68 * s, z + 0.42 * s, 0.045 * s, 0.16 * s, 7, Math.PI);
      }
      P.table(x, z + 1.45 * s, 2.1 * s, 0.55, 0.82, F.red);
      P.wugong(x, 0.82, z + 1.45 * s, 2.1 * s);
    },
    // ---- 批次2新增件
    // 落地罩/槅扇隔断: 横披山水+棂格扇+下裙板+中开门洞垂幔束帘 (open=门洞宽, 0=满棂)
    partition(x, z, w, h = 3.2, open = 2.2) {
      B.box(F.wood, x, h - 0.09, z, w, 0.18, 0.12);                              // 上枋
      B.box(F.wood, x, h - 0.52, z - 0.02, w - 0.2, 0.68, 0.05);                 // 横披背板
      P.face(F.land, x, h - 0.52, z + 0.012, w - 0.5, 0.56);
      P.face(F.land, x, h - 0.52, z - 0.052, w - 0.5, 0.56, Math.PI);            // 横披背面同画
      B.box(F.gilt, x, h - 0.9, z + 0.02, w - 0.2, 0.045, 0.06);                 // 横披下沿描金
      const seg = (x0, x1) => {                                                  // 棂格扇段
        const sw = x1 - x0; if (sw < 0.3) return; const cx = (x0 + x1) / 2, top = h - 0.92;
        B.box(F.huali, cx, 0.42, z, sw - 0.08, 0.84, 0.055);                     // 下裙板
        B.ell(F.gilt, cx, 0.45, z + 0.04, Math.min(0.3, sw * 0.22), 0.2, 0.02, 9, 7);
        B.box(F.wood, cx, 0.88, z, sw, 0.08, 0.09);                              // 中枨
        B.box(F.wood, cx, top, z, sw, 0.08, 0.09);
        const n = Math.max(2, Math.round(sw / 0.3));
        B.box(F.gauze, cx, (0.92 + top) / 2, z, sw - 0.1, top - 0.98, 0.015);    // 夹纱面 (居中)
        for (const fz of [-0.04, 0.04]) {                                        // 双面棂格
          for (let i = 0; i <= n; i++) B.box(F.wood, x0 + sw * i / n, (0.92 + top) / 2, z + fz, 0.04, top - 0.92, 0.04);
          for (let i = 1; i < 3; i++) B.box(F.wood, cx, 0.92 + (top - 0.92) * i / 3, z + fz, sw - 0.06, 0.035, 0.04);
        }
      };
      if (open > 0) { seg(x - w / 2, x - open / 2); seg(x + open / 2, x + w / 2); }
      else seg(x - w / 2, x + w / 2);
      for (const sx of [-1, 1]) {
        B.box(F.wood, x + sx * (w / 2 - 0.07), h / 2, z, 0.14, h, 0.14);          // 边柱
        if (open > 0) {
          B.box(F.wood, x + sx * open / 2, (h - 0.9) / 2, z, 0.11, h - 0.9, 0.12);  // 门框柱
          B.ell(F.silk, x + sx * (open / 2 - 0.1), h - 1.55, z + 0.03, 0.11, 0.62, 0.07, 8, 7);  // 束帘
          B.tor(F.gilt, x + sx * (open / 2 - 0.1), h - 1.78, z + 0.03, 0.09, 0.016, Math.PI * 2, Math.PI / 2, 0, 0, 11);
        }
      }
      if (open > 0) {                                                            // 门洞垂幔
        B.box(F.brocadeR, x, h - 1.08, z + 0.02, open + 0.15, 0.34, 0.04);
        const n = Math.max(3, Math.round(open / 0.42));
        for (let i = 0; i < n; i++) B.cone(F.brocadeY, x - open / 2 + open * (i + 0.5) / n, h - 1.33, z + 0.02, 0.045, 0.15, 7, Math.PI);
      }
    },
    // 龟背纹夹纱背屏 (颐和轩宝座后): 木框+龟背锦格纱面+抱鼓墩
    backScreen(x, z, w, h) {
      B.box(F.brocadeB, x, h / 2, z - 0.035, w, h, 0.045);                       // 背衬
      P.face(F.tortoise, x, h / 2, z + 0.005, w - 0.34, h - 0.4);
      for (const sx of [-1, 1]) B.box(F.wood, x + sx * (w / 2 - 0.07), h / 2, z, 0.14, h, 0.1);
      B.box(F.wood, x, h - 0.08, z, w, 0.16, 0.1); B.box(F.wood, x, 0.18, z, w, 0.22, 0.1);
      B.box(F.gilt, x, h - 0.2, z + 0.035, w - 0.2, 0.035, 0.03);
      B.box(F.gilt, x, 0.33, z + 0.035, w - 0.2, 0.035, 0.03);
      for (let i = -1; i <= 1; i++) B.box(F.wood, x + i * w / 4, h / 2, z + 0.015, 0.05, h - 0.36, 0.04);
      for (const sx of [-1, 1]) {
        B.box(F.wood, x + sx * (w / 2 - 0.4), 0.08, z, 0.18, 0.16, 0.7);
        B.ell(F.wood, x + sx * (w / 2 - 0.4), 0.2, z + 0.28, 0.1, 0.12, 0.1, 9, 7);
        B.ell(F.wood, x + sx * (w / 2 - 0.4), 0.2, z - 0.28, 0.1, 0.12, 0.1, 9, 7);
      }
      B.ell(F.gilt, x, h + 0.07, z, 0.14, 0.09, 0.06, 9, 7);
    },
    // 唐卡挂轴: 锦边画心+上幔+下轴杆
    thangka(x, y, z, w = 1.25, h = 1.85) {
      B.box(F.wood, x, y, z - 0.025, w + 0.1, h + 0.1, 0.04);
      P.face(F.thangka, x, y, z + 0.005, w, h);
      B.box(F.brocadeR, x, y + h / 2 + 0.1, z + 0.01, w + 0.16, 0.16, 0.045);    // 上幔
      for (const sx of [-1, 1]) B.cone(F.brocadeY, x + sx * (w / 2 - 0.08), y + h / 2 - 0.04, z + 0.01, 0.04, 0.14, 7, Math.PI);
      B.cyl(F.wood, x, y - h / 2 - 0.07, z + 0.01, 0.032, 0.032, w + 0.24, 9, 0, 0, Math.PI / 2);  // 轴杆
      for (const sx of [-1, 1]) B.ell(F.gilt, x + sx * (w / 2 + 0.13), y - h / 2 - 0.07, z + 0.01, 0.045, 0.045, 0.045, 8, 6);
    },
    // 坛城: 四级方坛彩带+四角小塔+顶层坐佛背光+前阶供碗 (雨花阁逐层示意)
    mandala(x, z, s = 1) {
      const tiers = [[4.7, F.red], [3.95, F.gilt], [3.2, F.brocadeB], [2.45, F.brocadeG]];
      tiers.forEach(([tw, mm], i) => {
        const y = (0.19 + i * 0.38) * s;
        B.box(mm, x, y, z, tw * s, 0.38 * s, tw * s);
        B.box(F.goldD, x, y + 0.21 * s, z, (tw + 0.14) * s, 0.06 * s, (tw + 0.14) * s);
        const n = Math.floor(tw / 0.62);
        for (let k = 0; k < n; k++) {                                            // 坛壁小龛点景 (正面)
          const px = x + (-tw / 2 + 0.42 + k * 0.62) * s;
          B.box(F.brocadeR, px, y, z + (tw / 2 + 0.015) * s, 0.34 * s, 0.26 * s, 0.03);
          B.ell(F.gilt, px, y + 0.01 * s, z + (tw / 2 + 0.04) * s, 0.07 * s, 0.09 * s, 0.03, 7, 5);
        }
      });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                      // 四角小塔
        const px = x + sx * 1.95 * s, pz = z + sz * 1.95 * s;
        B.cyl(F.porc, px, 1.62 * s, pz, 0.17 * s, 0.21 * s, 0.22 * s, 11);
        B.ell(F.porc, px, 1.86 * s, pz, 0.2 * s, 0.2 * s, 0.2 * s, 11, 8);
        B.cone(F.gilt, px, 2.2 * s, pz, 0.11 * s, 0.42 * s, 9);
        B.ell(F.gilt, px, 2.46 * s, pz, 0.045 * s, 0.06 * s, 0.045 * s, 8, 6);
      }
      B.box(F.red, x, 1.72 * s, z - 0.55 * s, 1.7 * s, 0.5 * s, 0.5 * s);        // 顶层佛座台
      buddha(x, 1.95 * s, z - 0.45 * s, 1.05 * s);
      for (let i = 0; i < 3; i++) B.box(F.marbleD, x, (0.1 + i * 0.24) * s, z + (2.62 - i * 0.3) * s, 1.3 * s, 0.2 * s, 0.42 * s);  // 前阶
      for (let i = -2; i <= 2; i++) {                                            // 供碗列
        B.cyl(F.cloisonne, x + i * 0.52 * s, 0.46 * s, z + 2.05 * s, 0.13 * s, 0.08 * s, 0.12 * s, 10);
        B.ell(F.yellow, x + i * 0.52 * s, 0.55 * s, z + 2.05 * s, 0.1 * s, 0.05 * s, 0.1 * s, 8, 6);
      }
      for (const sx of [-1, 1]) P.candlestick(x + sx * 1.55 * s, 0.38 * s, z + 2.2 * s, 1.15 * s);
    },
    // 三层戏台形制 (畅音阁 福/禄/寿三台, 单层建筑内压缩逐层退台示意, 天井以暗口示意)
    stage3(x, z, w, d) {
      const tier = (y0, tw, td, ph, name) => {                                   // 一层台: 台面/柱/额枋/幔/守旧门帘/匾
        const bz = z - td / 2 + 0.55;
        B.box(F.wood, x, y0 + 0.05, z, tw, 0.1, td);
        B.box(F.carpet, x, y0 + 0.12, z + 0.15, tw - 0.3, 0.05, td - 0.5);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          B.cyl(F.red, x + sx * (tw / 2 - 0.3), y0 + ph / 2 + 0.1, z + sz * (td / 2 - 0.3), 0.1, 0.11, ph, 10);
          B.box(F.gilt, x + sx * (tw / 2 - 0.3), y0 + ph + 0.16, z + sz * (td / 2 - 0.3), 0.28, 0.13, 0.28);
        }
        B.box(F.red, x, y0 + ph + 0.3, z + td / 2 - 0.3, tw - 0.25, 0.24, 0.16); // 前额枋
        B.box(F.gilt, x, y0 + ph + 0.3, z + td / 2 - 0.21, tw - 0.8, 0.12, 0.03);
        P.plaqueText(x, y0 + ph + 0.3, z + td / 2 - 0.16, 1.15, name);           // 福/禄/寿台匾 (已知)
        B.box(F.brocadeR, x, y0 + ph + 0.02, z + td / 2 - 0.32, tw - 0.9, 0.3, 0.04);  // 台口幔
        const n = Math.max(3, Math.floor(tw / 0.6));
        for (let i = 0; i < n; i++) B.cone(F.brocadeY, x - tw / 2 + 0.6 + i * 0.6, y0 + ph - 0.2, z + td / 2 - 0.32, 0.05, 0.15, 7, Math.PI);
        B.box(F.wood, x, y0 + ph / 2 + 0.1, bz - 0.04, tw - 0.7, ph, 0.07);      // 守旧隔断
        P.face(F.land, x, y0 + ph / 2 + 0.12, bz + 0.005, tw * 0.4, ph - 0.35);
        for (const sx of [-1, 1]) {
          B.box(F.ink, x + sx * tw * 0.33, y0 + ph / 2, bz + 0.01, 0.85, ph - 0.25, 0.04);  // 出将入相门洞
          B.box(F.brocadeG, x + sx * tw * 0.33 - sx * 0.21, y0 + ph / 2 + 0.05, bz + 0.06, 0.42, ph - 0.4, 0.035, 0, sx * 0.18, 0);
        }
        for (const sx of [-1, 1]) {                                              // 台口侧栏
          B.limb(F.red, [x + sx * (tw / 2 - 0.3), y0 + 0.95, z + td / 2 - 0.3], [x + sx * (tw / 2 - 0.3), y0 + 0.95, z + td / 2 - 1.55], 0.033, 0.033, 7);
          for (let i = 0; i < 4; i++) B.box(F.red, x + sx * (tw / 2 - 0.3), y0 + 0.55, z + td / 2 - 0.52 - i * 0.35, 0.045, 0.85, 0.045);
        }
      };
      B.box(F.wood, x, 0.42, z, w, 0.84, d);                                     // 寿台台基
      B.box(F.red, x, 0.46, z + d / 2 + 0.02, w - 0.5, 0.72, 0.05);
      for (let i = 0; i < Math.floor(w / 1.15); i++)
        B.ell(F.gilt, x - w / 2 + 0.75 + i * 1.15, 0.46, z + d / 2 + 0.055, 0.17, 0.21, 0.025, 8, 6);
      tier(0.84, w, d, 1.85, "寿");                                              // 下层寿台
      P.table(x - w * 0.17, z + 0.55, 1.3, 0.55, 0.85, F.huali, 0.98);           // 台上一桌二椅
      P.chair(x + w * 0.15, z + 0.55, -Math.PI / 2, F.huali, 0.98);
      P.chair(x - w * 0.17, z - 0.35, 0, F.huali, 0.98);
      B.box(F.ink, x, 2.98, z - d / 2 + 1.15, w * 0.52, 0.06, 1.5);              // 天井暗口 (禄台前)
      B.box(F.wood, x, 3.02, z - d / 2 + 1.15, w * 0.58, 0.07, 0.14);
      tier(3.06, w * 0.68, 2.5, 1.02, "禄");                                     // 中层禄台 (退台)
      B.box(F.ink, x, 4.42, z - d / 2 + 0.95, w * 0.34, 0.05, 1.0);              // 天井暗口 (福台前)
      tier(4.48, w * 0.42, 1.9, 0.62, "福");                                     // 上层福台
      for (let i = 0; i < 4; i++) B.box(F.wood, x + w / 2 + 0.28, 0.12 + i * 0.22, z + d / 2 - 0.85, 0.56, 0.24, 0.9 - i * 0.1);  // 登台阶
      for (const sx of [-1, 1]) P.lampStand(x + sx * (w / 2 - 0.35), z + d / 2 + 0.65, 1.5);
    },
    // 碑碣: 立碑(龟趺+碑身碑面+螭首) / 卧碣(低座+斜面碑面)
    stele(x, z, lying = false) {
      if (lying) {
        B.box(F.marbleD, x, 0.16, z, 2.5, 0.32, 1.35);
        B.box(F.marble, x, 0.42, z, 2.3, 0.22, 1.18, -0.16);
        { const g = new THREE.PlaneGeometry(1.9, 0.98); g.rotateX(-Math.PI / 2 + 0.16); g.translate(x, 0.545, z + 0.02); B.add(F.stele, g); }  // 卧碣斜面碑面
        for (const sx of [-1, 1]) B.ell(F.marbleD, x + sx * 1.05, 0.3, z + 0.55, 0.14, 0.12, 0.14, 8, 6);
      } else {
        B.ell(F.marbleD, x, 0.3, z, 0.72, 0.32, 0.95, 12, 9);                    // 龟趺身
        B.ell(F.marbleD, x, 0.34, z + 0.92, 0.24, 0.2, 0.3, 10, 8);              // 龟首
        for (const sx of [-1, 1]) for (const sz of [-1, 1])
          B.ell(F.marbleD, x + sx * 0.62, 0.14, z + sz * 0.62, 0.17, 0.15, 0.24, 9, 7);  // 龟足
        B.box(F.marbleD, x, 0.62, z, 1.25, 0.16, 0.62);                          // 碑座
        B.box(F.marble, x, 1.72, z, 1.08, 2.05, 0.3);                            // 碑身
        P.face(F.stele, x, 1.72, z + 0.16, 0.92, 1.85);
        B.box(F.marbleD, x, 2.86, z, 1.3, 0.24, 0.48);                           // 螭首额
        for (const sx of [-1, 1]) {
          B.ell(F.marbleD, x + sx * 0.42, 2.9, z + 0.16, 0.15, 0.17, 0.13, 9, 7);
          B.cone(F.marbleD, x + sx * 0.55, 3.06, z, 0.06, 0.24, 7, 0, 0, sx * -0.5);
        }
        B.ell(F.marbleD, x, 3.04, z, 0.16, 0.13, 0.14, 9, 7);
      }
    },

    // ---- 批次3新增件 (B/C级功能件, 形制真实/功能示意, 不编造原状)
    // 立柜: 柜身+柜帽+门扇铜环+顶置箱匣签条 (册宝柜/银箱柜/档案柜)
    cabinet(x, z, w = 1.7, h = 2.15) {
      B.box(F.wood, x, h / 2, z, w, h, 0.55);
      B.box(F.wood, x, h + 0.05, z, w + 0.14, 0.1, 0.68);
      B.box(F.gilt, x, h - 0.06, z + 0.29, w - 0.1, 0.035, 0.02);
      B.box(F.wood, x, 0.08, z, w + 0.08, 0.16, 0.62);
      const n = Math.max(2, Math.round(w / 0.82));
      for (let i = 0; i < n; i++) {
        const dx = x - w / 2 + w * (i + 0.5) / n;
        B.box(F.huali, dx, h * 0.52, z + 0.285, w / n - 0.09, h * 0.78, 0.03);
        B.box(F.wood, dx, h * 0.52, z + 0.305, w / n - 0.3, h * 0.6, 0.015);
        B.tor(F.bronze, dx + (i % 2 ? -1 : 1) * w / n * 0.32, h * 0.52, z + 0.33, 0.038, 0.008, Math.PI * 2, 0, 0, 0, 10);
      }
      B.box(F.huali, x - w * 0.22, h + 0.26, z, 0.72, 0.32, 0.46);              // 顶置箱匣
      B.box(F.wood, x - w * 0.22, h + 0.45, z, 0.76, 0.07, 0.5);
      B.box(F.paper, x - w * 0.22, h + 0.27, z + 0.24, 0.2, 0.2, 0.01);
      B.box(F.bookY, x + w * 0.26, h + 0.24, z, 0.56, 0.28, 0.4);               // 函套
      B.box(F.paper, x + w * 0.26, h + 0.3, z + 0.21, 0.16, 0.12, 0.01);
    },
    // 朱红五层木阁 (南薰殿奉帝/后像): 逐层收分+层层檐+黄云缎套面+宝珠顶
    portraitTower(x, z, s = 1) {
      B.box(F.goldD, x, 0.1 * s, z, 2.9 * s, 0.2 * s, 1.25 * s);
      B.box(F.red, x, 0.3 * s, z, 2.65 * s, 0.22 * s, 1.1 * s);
      for (let t = 0; t < 5; t++) {
        const tw = (2.45 - t * 0.34) * s, ty = (0.72 + t * 0.6) * s;
        B.box(F.red, x, ty, z, tw, 0.5 * s, 0.92 * s);                           // 阁身
        B.box(F.brocadeY, x, ty, z + 0.47 * s, tw * 0.66, 0.42 * s, 0.03);       // 黄云缎套面
        B.box(F.yellow, x, ty, z + 0.49 * s, tw * 0.5, 0.34 * s, 0.015);
        for (const sx of [-1, 1]) B.cyl(F.gilt, x + sx * (tw / 2 - 0.05 * s), ty, z + 0.44 * s, 0.04 * s, 0.04 * s, 0.5 * s, 8);
        B.box(F.goldD, x, ty + 0.29 * s, z, tw + 0.3 * s, 0.08 * s, 1.14 * s);   // 层檐
        B.box(F.red, x, ty + 0.37 * s, z + 0.08 * s, tw + 0.12 * s, 0.05 * s, 0.7 * s, 0.42);
        for (const sx of [-1, 1]) B.cone(F.gilt, x + sx * (tw / 2 + 0.13 * s), ty + 0.38 * s, z + 0.5 * s, 0.045 * s, 0.18 * s, 6, 0.7, 0, sx * -0.6);
      }
      B.ell(F.gilt, x, 3.85 * s, z, 0.11 * s, 0.14 * s, 0.11 * s, 9, 7);         // 宝珠顶
      B.cone(F.gilt, x, 4.05 * s, z, 0.05 * s, 0.2 * s, 7);
    },
    // 萨满神位 (宁寿宫/坤宁宫式): 神龛框+黄神位+鹿角+铃鼓+神杆彩带 (法器示意)
    shaman(x, z) {
      B.box(F.brocadeR, x, 1.35, z - 0.28, 1.7, 2.3, 0.07);
      for (const sx of [-1, 1]) {
        B.cyl(F.red, x + sx * 0.78, 1.35, z + 0.05, 0.07, 0.08, 2.3, 9);
        B.limb(F.bronze, [x + sx * 0.55, 2.45, z], [x + sx * 0.95, 3.05, z], 0.035, 0.02, 7);   // 鹿角主枝
        B.limb(F.bronze, [x + sx * 0.72, 2.72, z], [x + sx * 0.68, 3.12, z], 0.022, 0.012, 6);
        B.limb(F.bronze, [x + sx * 0.86, 2.92, z], [x + sx * 1.08, 3.2, z], 0.02, 0.01, 6);
        B.box(F.brocadeY, x + sx * 0.62, 2.05, z + 0.12, 0.09, 0.75, 0.02, 0, 0, sx * 0.12);   // 彩带
        B.box(F.brocadeB, x + sx * 0.5, 1.95, z + 0.12, 0.08, 0.6, 0.02, 0, 0, sx * -0.1);
      }
      B.box(F.red, x, 2.56, z, 1.85, 0.16, 0.55);
      B.box(F.goldD, x, 2.7, z, 2.0, 0.09, 0.68);
      B.box(F.wood, x, 0.25, z, 1.8, 0.5, 0.7);                                  // 神位座
      B.box(F.gilt, x, 0.62, z + 0.1, 0.66, 0.26, 0.4);
      B.box(F.yellow, x, 1.42, z + 0.02, 0.52, 1.35, 0.06);                      // 神位牌 (黄绫面, 无字)
      B.box(F.wood, x, 2.16, z + 0.02, 0.6, 0.13, 0.09);
      B.cyl(F.red, x - 1.15, 0.95, z + 0.35, 0.34, 0.34, 0.16, 14, Math.PI / 2); // 铃鼓
      B.cyl(F.cloth, x - 1.15, 0.95, z + 0.44, 0.3, 0.3, 0.02, 14, Math.PI / 2);
      B.box(F.wood, x - 1.15, 0.35, z + 0.35, 0.09, 0.7, 0.09);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2;
        B.ell(F.gilt, x - 1.15 + Math.cos(a) * 0.36, 0.95 + Math.sin(a) * 0.36, z + 0.35, 0.035, 0.045, 0.035, 7, 5); }  // 鼓铃
      B.cyl(F.wood, x + 1.18, 1.45, z + 0.3, 0.035, 0.045, 2.9, 8);              // 神杆
      B.box(F.brocadeR, x + 1.18, 2.55, z + 0.3, 0.3, 0.55, 0.025);
      B.cone(F.gilt, x + 1.18, 3.02, z + 0.3, 0.06, 0.24, 7);
    },
    // 煮肉锅 (迎门灶): 砖灶+大铜锅+锅盖斜置+长柄勺+柴薪
    cauldron(x, z) {
      B.box(F.marbleD, x, 0.36, z, 1.65, 0.72, 1.4);
      B.box(F.dark, x, 0.3, z + 0.71, 0.62, 0.42, 0.03);                         // 灶口
      B.ell(F.red, x, 0.22, z + 0.68, 0.2, 0.12, 0.05, 8, 6);                    // 灶火示意
      B.cyl(F.bronze, x, 0.82, z, 0.62, 0.5, 0.34, 16);                          // 锅身
      B.tor(F.bronze, x, 0.99, z, 0.62, 0.035, Math.PI * 2, Math.PI / 2, 0, 0, 18);
      B.ell(F.cloth, x, 0.97, z, 0.55, 0.09, 0.55, 13, 8);                       // 汤面
      B.ell(F.bronze, x + 0.78, 0.78, z - 0.3, 0.5, 0.14, 0.5, 13, 8, 0, 0, 0.5); // 锅盖斜置
      B.limb(F.wood, [x - 0.25, 1.0, z + 0.15], [x - 0.85, 1.45, z + 0.55], 0.028, 0.022, 7);  // 长柄勺
      B.ell(F.bronze, x - 0.2, 0.98, z + 0.12, 0.11, 0.05, 0.11, 9, 7);
      for (let i = 0; i < 4; i++) B.cyl(F.wood, x + 1.05, 0.12 + (i > 1 ? 0.16 : 0), z + 0.45 + (i % 2) * 0.2, 0.07, 0.07, 0.85, 8, 0, 0, Math.PI / 2);  // 柴薪
      B.cyl(F.blue, x - 1.1, 0.4, z - 0.25, 0.34, 0.27, 0.8, 13);                // 水缸
      B.tor(F.porc, x - 1.1, 0.8, z - 0.25, 0.34, 0.025, Math.PI * 2, Math.PI / 2, 0, 0, 15);
    },
    // 煎药器组: 小炉砂锅+药碾+铜壶+药包 (御药房/太医院)
    herbTools(x, z) {
      B.cyl(F.bronze, x - 0.55, 0.3, z, 0.3, 0.24, 0.6, 12);                     // 药炉
      B.ell(F.dark, x - 0.55, 0.72, z, 0.3, 0.2, 0.3, 12, 9);                    // 砂锅
      B.ell(F.marbleD, x - 0.55, 0.9, z, 0.24, 0.09, 0.24, 11, 7);
      B.ell(F.gilt, x - 0.55, 1.0, z, 0.05, 0.05, 0.05, 8, 6);
      B.box(F.marbleD, x + 0.55, 0.22, z, 0.95, 0.18, 0.42);                     // 药碾槽
      B.box(F.marble, x + 0.55, 0.34, z, 0.85, 0.08, 0.3);
      B.cyl(F.bronze, x + 0.55, 0.55, z, 0.3, 0.3, 0.09, 16, 0, 0, Math.PI / 2); // 碾轮
      B.limb(F.wood, [x + 0.55, 0.55, z], [x + 1.15, 0.95, z], 0.03, 0.025, 7);
      B.ell(F.bronze, x + 0.1, 0.32, z + 0.62, 0.2, 0.24, 0.2, 11, 9);           // 铜壶
      B.cyl(F.bronze, x + 0.1, 0.6, z + 0.62, 0.07, 0.1, 0.14, 9);
      B.limb(F.bronze, [x + 0.26, 0.42, z + 0.62], [x + 0.48, 0.62, z + 0.62], 0.035, 0.02, 7);
      for (let i = 0; i < 3; i++) { B.box(F.paper, x - 0.85 + i * 0.34, 0.14, z + 0.62, 0.28, 0.28, 0.24);
        B.box(F.red, x - 0.85 + i * 0.34, 0.3, z + 0.62, 0.29, 0.04, 0.25); }    // 药包
    },
    // 御膳灶台: 砖灶双锅+蒸笼叠+水缸 (御茶膳房功能示意)
    stove(x, z) {
      B.box(F.marbleD, x, 0.38, z, 2.3, 0.76, 1.15);
      B.box(F.wood, x, 0.79, z, 2.4, 0.07, 1.25);
      for (const sx of [-1, 1]) {
        B.box(F.dark, x + sx * 0.58, 0.3, z + 0.59, 0.5, 0.4, 0.03);
        B.ell(F.red, x + sx * 0.58, 0.2, z + 0.56, 0.16, 0.1, 0.04, 8, 6);
      }
      B.cyl(F.bronze, x - 0.58, 0.92, z, 0.44, 0.36, 0.26, 15);                  // 炒锅
      B.ell(F.bronze, x - 0.58, 1.08, z, 0.42, 0.1, 0.42, 13, 8);
      for (let i = 0; i < 3; i++) B.cyl(F.bambooD, x + 0.58, 0.98 + i * 0.24, z, 0.42, 0.42, 0.22, 15);  // 蒸笼
      B.cone(F.bambooD, x + 0.58, 1.82, z, 0.44, 0.22, 15);
      B.cyl(F.blue, x + 1.55, 0.42, z + 0.1, 0.36, 0.29, 0.84, 13);              // 水缸
      B.tor(F.porc, x + 1.55, 0.84, z + 0.1, 0.36, 0.025, Math.PI * 2, Math.PI / 2, 0, 0, 15);
      B.box(F.huali, x - 1.5, 0.86, z, 0.7, 0.06, 0.5);                          // 案板
      B.box(F.bronze, x - 1.42, 0.92, z + 0.05, 0.3, 0.03, 0.12, 0, 0.4, 0);     // 菜刀示意
    },
    // 作台 (造办处): 厚台面+工具+木料/坯件+方凳
    workbench(x, z,瓷 = false) {
      B.box(F.huali, x, 0.84, z, 2.3, 0.13, 0.95);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(F.wood, x + sx * 1.02, 0.39, z + sz * 0.36, 0.11, 0.78, 0.11);
      B.box(F.wood, x, 0.18, z + 0.36, 2.05, 0.07, 0.06);
      B.box(F.bronze, x - 0.55, 0.93, z + 0.1, 0.62, 0.025, 0.14, 0, 0.35, 0);   // 锯条
      B.box(F.wood, x - 0.88, 0.95, z - 0.02, 0.2, 0.09, 0.07, 0, 0.35, 0);
      B.box(F.wood, x + 0.15, 0.96, z - 0.15, 0.34, 0.11, 0.14);                 // 刨子
      B.box(F.huali, x + 0.72, 0.98, z + 0.12, 0.62, 0.15, 0.3);                 // 木料
      B.box(F.huali, x + 0.72, 1.13, z + 0.12, 0.54, 0.13, 0.26, 0, 0.18, 0);
      if (瓷) { P.vase(x - 0.15, 0.91, z + 0.22, 0.42, F.porc); P.vase(x + 0.42, 0.91, z - 0.28, 0.34, F.porc); }
      else B.box(F.paper, x - 0.1, 0.92, z - 0.22, 0.55, 0.02, 0.4);             // 图样
      B.box(F.huali, x - 0.3, 0.48, z + 0.95, 0.44, 0.07, 0.44);                 // 方凳
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(F.wood, x - 0.3 + sx * 0.17, 0.22, z + 0.95 + sz * 0.17, 0.055, 0.45, 0.055);
    },
    // 通壁经龛 (慈荫楼): 格龛满墙+函套经卷+签条
    scriptureWall(x, z, w) {
      B.box(F.wood, x, 1.45, z, w, 2.9, 0.42);
      B.box(F.goldD, x, 2.97, z, w + 0.2, 0.14, 0.58);
      B.box(F.wood, x, 0.1, z, w + 0.12, 0.2, 0.54);
      const n = Math.floor(w / 0.56);
      for (let i = 0; i < n; i++) for (let lv = 0; lv < 4; lv++) {
        const dx = x - w / 2 + 0.32 + i * 0.56, dy = 0.55 + lv * 0.62;
        B.box(F.huali, dx, dy, z + 0.22, 0.48, 0.54, 0.03);
        B.box((i + lv) % 3 ? F.bookY : F.book, dx, dy, z + 0.245, 0.38, 0.44, 0.02);
        B.box(F.paper, dx - 0.07, dy + 0.1, z + 0.26, 0.13, 0.16, 0.008);
      }
    },
    // 浴池 (浴德堂功能示意): 汉白玉池沿+水面+踏步+铜龙头
    bathPool(x, z) {
      B.box(F.marble, x, 0.38, z, 3.6, 0.76, 2.3);
      B.box(F.marbleD, x, 0.8, z, 3.8, 0.1, 2.5);
      B.box(F.blue, x, 0.72, z, 3.15, 0.08, 1.85);                               // 水面
      for (let i = 0; i < 3; i++) B.box(F.marble, x, 0.14 + i * 0.24, z + 1.45 + i * 0.05, 1.3 - i * 0.22, 0.26, 0.5 - i * 0.08);
      B.cyl(F.bronze, x, 1.15, z - 1.12, 0.07, 0.09, 0.75, 10);                  // 铜管
      B.limb(F.bronze, [x, 1.5, z - 1.12], [x, 1.42, z - 0.72], 0.05, 0.04, 8);
      B.ell(F.bronze, x, 1.4, z - 0.68, 0.09, 0.1, 0.13, 9, 7);                  // 龙头
      for (const sx of [-1, 1]) { B.cyl(F.blue, x + sx * 2.25, 0.4, z + 0.5, 0.36, 0.29, 0.8, 13);
        B.tor(F.porc, x + sx * 2.25, 0.8, z + 0.5, 0.36, 0.025, Math.PI * 2, Math.PI / 2, 0, 0, 15); }
    },
    // 书画架: A字架+挂轴山水+轴杆
    scrollRack(x, z) {
      for (const sx of [-1, 1]) {
        B.limb(F.wood, [x + sx * 0.62, 0, z + 0.34], [x + sx * 0.62, 2.05, z - 0.05], 0.04, 0.035, 8);
        B.limb(F.wood, [x + sx * 0.62, 0, z - 0.42], [x + sx * 0.62, 2.05, z - 0.05], 0.04, 0.035, 8);
      }
      B.cyl(F.wood, x, 2.02, z - 0.05, 0.035, 0.035, 1.45, 8, 0, 0, Math.PI / 2);
      B.box(F.paper, x, 1.22, z + 0.06, 1.0, 1.5, 0.025);
      P.face(F.land, x, 1.28, z + 0.08, 0.84, 1.3);
      B.cyl(F.wood, x, 0.45, z + 0.06, 0.035, 0.035, 1.14, 8, 0, 0, Math.PI / 2);
      B.box(F.brocadeR, x, 1.98, z + 0.06, 1.04, 0.12, 0.03);
    },
    // 银秤 (弘义阁银库): 立柱横梁+双秤盘+银锭箱
    scaleBeam(x, z) {
      B.box(F.wood, x, 0.45, z, 0.5, 0.9, 0.5);
      B.cyl(F.wood, x, 1.45, z, 0.045, 0.055, 1.15, 9);
      B.cyl(F.bronze, x, 2.02, z, 0.028, 0.028, 1.9, 8, 0, 0, Math.PI / 2);
      for (const sx of [-1, 1]) {
        for (const dz of [-0.16, 0.16]) B.limb(F.dark, [x + sx * 0.88, 2.02, z], [x + sx * 0.88, 1.5, z + dz], 0.008, 0.008, 5);
        B.cyl(F.bronze, x + sx * 0.88, 1.46, z, 0.3, 0.22, 0.07, 14);
      }
      for (let i = 0; i < 3; i++) B.ell(F.ivory, x - 0.88 + (i - 1) * 0.16, 1.56, z, 0.09, 0.06, 0.07, 8, 6);  // 银锭示意
      B.box(F.huali, x + 0.95, 0.3, z + 0.55, 0.85, 0.6, 0.6);
      B.box(F.wood, x + 0.95, 0.64, z + 0.55, 0.9, 0.09, 0.65);
      B.box(F.paper, x + 0.95, 0.32, z + 0.86, 0.24, 0.28, 0.01);
      B.box(F.bronze, x + 0.95, 0.5, z + 0.86, 0.1, 0.14, 0.03);
    },
    stool(x, z) {
      B.box(F.huali, x, 0.48, z, 0.44, 0.07, 0.44);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(F.wood, x + sx * 0.17, 0.22, z + sz * 0.17, 0.055, 0.45, 0.055);
      B.box(F.wood, x, 0.16, z + 0.17, 0.36, 0.04, 0.04);
    },
    // 蒲团
    cushion(x, z) {
      B.cyl(F.yellow, x, 0.08, z, 0.34, 0.39, 0.16, 13);
      B.cyl(F.brocadeR, x, 0.17, z, 0.3, 0.34, 0.05, 13);
    },
    // 书案一组: 案+椅(南向北坐)+书函+纸+瓶
    deskSet(x, z, w = 1.95) {
      P.table(x, z, w, 0.85, 0.8); P.chair(x, z + 0.95, Math.PI);
      P.booksRow(x - w * 0.26, 0.8, z, 0.8);
      B.box(F.paper, x + w * 0.14, 0.815, z + 0.05, 0.55, 0.018, 0.4);
      B.box(F.ink, x + w * 0.14, 0.83, z + 0.05, 0.3, 0.012, 0.2);
      P.vase(x + w / 2 - 0.22, 0.8, z - 0.12, 0.4, F.blue);
    },
    // 两椅一几 (面北, z 为椅位)
    chairPair(x, z, spread = 1.55) {
      P.chair(x - spread / 2, z, Math.PI); P.chair(x + spread / 2, z, Math.PI);
      P.table(x, z, 0.72, 0.5, 0.72); P.vase(x, 0.72, z, 0.38, F.porc);
    },
  };
}
// 通用布局: type 决定格局, w/d 为殿身面阔/进深 (内空按 w-3, d-2.6 估计)
// 匾文表 (2026-12-27 去金字示意): 有据匾文优先 (重华宫崇敬殿明间"乐善堂"乾隆亲笔/寿安宫正殿额"长乐春晖"/
  // 漱芳斋戏台"昇平庆"乾隆题, 皆见故宫资料); 其余有名殿宇用殿名匾 (殿名本身有据, 同文华殿/武英殿既有做法);
  // 无专名子单元 (配殿/耳殿/排房/各所前後殿/暖殿等) 查无专匾 -> 撤匾, 不编造. 南三所: 故宫资料载三所形制相同
  // 前殿3间中後殿5间, 无各所专名匾, 整组嘉庆后以"撷芳殿"代称, 故仅撷芳殿挂匾, 其余五殿撤匾.
const PLAQUE_SPEC = { "重华宫": "乐善堂", "寿安宫": "长乐春晖", "漱芳斋戏台": "昇平庆",
  "造办处南排": "造办处", "造办处中排": "造办处", "造办处北排": "造办处",
  "御茶膳房西排": "御茶膳房", "御茶膳房东排": "御茶膳房", "太医院值房": "太医院",
  "内务府大堂": "内务府", "内阁大堂": "内阁", "南库东排": "南库", "御茶膳房南排": "御茶膳房" };
const PLAQUE_NONE = new Set(["寿康宫后殿", "英华殿东耳殿", "英华殿西耳殿", "雨花阁东配楼", "雨花阁西配楼",
  "中正殿东配殿", "中正殿西配殿", "南三所西前", "南三所西后", "南三所中前", "南三所东前", "南三所东后",
  "内务府后排", "内务府西排", "内务府东排", "内阁东厢", "内阁西厢",
  "乾东头所", "乾东二所", "乾东三所", "乾东四所", "乾东五所",
  "坤宁西暖殿", "坤宁东暖殿", "慈宁后院西房", "慈宁后院中房", "慈宁后院东房"]);
const plaqueFor = (name) => { const n = (name || "").replace(/[ABC]$/, "");
  if (PLAQUE_NONE.has(n)) return null; return PLAQUE_SPEC[n] || n || null; };
// kit 正殿/ge 阁 (外檐已有 bplaque 殿名匾, 立面在檐柱线); 其余 simple 殿外无名, 匾移檐下
const KIT_HALLS = new Set(["乐寿堂", "养性殿", "颐和轩", "寿康宫", "玄穹宝殿", "昭仁殿", "重华宫", "漱芳斋",
  "英华殿", "箭亭", "南薰殿", "文华殿", "宁寿宫", "弘德殿", "武英殿", "寿安宫", "中正殿", "体仁阁", "弘义阁"]);
function furnishHall(K, cols, cx, cz, w, d, rot, floorY, type, sig, hallName) {
  const hallM = placeM(cx, floorY, cz, rot);
  const W = Math.max(4, w - 3.2), D = Math.max(3, d - 3.4), nz = -D / 2;   // 布局坐标 (台账估计内空)
  // 2026-12-27 穿帮修复: 布局内空大于实际内空 (simple 殿金柱线在 D/2-1.3, 59/80 殿陈设越立面到廊下,
  // 14 殿出檐柱), 把布局坐标仿射映射到实际内空: x/z 缩放+平移, 家具形制不变只压缩间距.
  const baseName = (hallName || "").replace(/[ABC]$/, ""), isKit = KIT_HALLS.has(baseName);
  let xIn, zN, zS, ze, colH;   // 实际内空: x 半宽, 北界, 南界(立面内), 檐柱线, 柱高(simple)
  if (isKit) {   // genSpec: rows 合计 d-1.9, 立面在檐柱线 ze=(d-1.9)/2, 侧墙内面 (w-5.6)/2
    ze = (d - 1.9) / 2; xIn = (w - 5.6) / 2 - 0.25; zN = -ze + 0.55; zS = ze - 0.45;
  } else {       // bodyOf+yingshanHall: 本体 Db=d-3.2, 檐柱 ze=Db/2, 金柱 zf=ze-lang, 侧墙内面 (w-2.7)/2
    const Db = Math.max(3.2, d - 3.2), lang = Db > 7 ? 1.4 : 1.0;
    ze = Db / 2; colH = Math.min(5.2, Math.max(3.4, 3.0 + Db * 0.2));
    xIn = (w - 2.7) / 2 - 0.2; zN = -ze + 0.5; zS = ze - lang - 0.18;
  }
  const sx = Math.min(1.05, (2 * xIn) / W), sz = (zS - zN) / D, zOff = (zS + zN) / 2;
  const remap = new THREE.Matrix4().makeScale(sx, 1, sz); remap.setPosition(0, 0, zOff);
  const layM = new THREE.Matrix4().multiplyMatrices(hallM, remap);
  const B = builder(K, layM); B.F = courtMats(K);
  const P = pieces(B), F = B.F, E = extras(B, P);
  const Bout = builder(K, hallM); Bout.F = courtMats(K);   // 未映射 (外匾/内墙衬里按实际坐标)
  const Pout = pieces(Bout);
  // 内墙裙墙衬里: 侧/后墙下碱砖面在室内露馅 (圈帮穿帮), 贴纸面衬里+木压条盖住, 外墙下碱不动
  { const lh = 1.08;
    Bout.box(F.paper, 0, lh / 2, zN - 0.03, 2 * xIn, lh, 0.05);
    Bout.box(F.huali, 0, lh + 0.03, zN - 0.03, 2 * xIn, 0.06, 0.07);
    for (const s of [-1, 1]) {
      Bout.box(F.paper, s * (xIn + 0.03), lh / 2, (zN + zS) / 2, 0.05, lh, zS - zN);
      Bout.box(F.huali, s * (xIn + 0.03), lh + 0.03, (zN + zS) / 2, 0.07, 0.06, zS - zN);
    } }
  // 批次2: H.sub 旋转子坐标系 (侧墙龛列/地坪升座), H.collide 本地坐标碰撞盒 (留明间通道由布局负责)
  const H = {
    sub(x, z, r = 0, y = 0) { const B2 = builder(K, new THREE.Matrix4().multiplyMatrices(layM, placeM(x, y, z, r)));
      B2.F = courtMats(K); const P2 = pieces(B2); return { B: B2, P: P2, E: extras(B2, P2) }; },
    collide(x, z, hx, hz, h = 2.6) {
      // 2026-12-28 浅殿堵门修复: 碰撞盒横跨明间中道(|x|<0.95)且伸到南半, 拆成左右两段留进门通道
      // (通用北带盒在 d<=7 殿南缘越过立面线堵门; 柜台类布局已同步留中道)
      if (x - hx < 0.94 && x + hx > -0.94 && z + hz > D / 2 - 1.1 && hx > 1.2) {
        const lw = (x + hx) - 0.95, rw = -0.95 - (x - hx);
        if (lw > 0.25) this.collide(0.95 + lw / 2, z, lw / 2, hz, h);
        if (rw > 0.25) this.collide(-0.95 - rw / 2, z, rw / 2, hz, h);
        return;
      }
      const c = Math.cos(rot), s = Math.sin(rot);
      const lx = x * sx, lz = z * sz + zOff;
      const wx = cx + lx * c + lz * s, wz = cz - lx * s + lz * c;
      const ex = Math.abs(hx * sx * c) + Math.abs(hz * sz * s), ez = Math.abs(hx * sx * s) + Math.abs(hz * sz * c);
      cols.push([wx - ex, floorY, wz - ez, wx + ex, floorY + h, wz + ez]); },
  };
  const chairsRow = (z, n, spread) => { for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : -spread / 2 + spread * i / (n - 1); P.chair(x, z, Math.PI); } };
  if (!(sig && sig.custom)) {
  if (type === "throne") {           // 宝座正殿: 屏风宝座+供案/书案+两侧椅几+宫灯+地毯
    B.box(F.carpet, 0, 0.02, 0.4, Math.min(4.4, W * 0.4), 0.035, D * 0.8);
    P.screen(0, nz + 0.55, Math.min(6.4, W * 0.55), 3.1); P.throne(0, nz + 1.9, Math.min(1.35, W / 8));
    if (W > 16) for (const sx of [-1, 1]) { P.screen(sx * W * 0.3, nz + 3.4, 4.6, 2.7); P.chair(sx * W * 0.3 - 1.4, nz + 5.2, Math.PI); P.chair(sx * W * 0.3 + 1.4, nz + 5.2, Math.PI); P.table(sx * W * 0.3, nz + 5.2, 0.8, 0.5, 0.72); }
    P.table(0, nz + 3.6, Math.min(3.6, W * 0.4), 0.8, 0.9, F.red); P.wugong(0, 0.9, nz + 3.6, Math.min(3.6, W * 0.4));
    for (const sx of [-1, 1]) {
      P.lampStand(sx * Math.min(3.2, W * 0.3), nz + 2.4, 1.7);
      if (W > 11) { P.chair(sx * (W / 2 - 1.6), nz + 3.4, Math.PI); P.chair(sx * (W / 2 - 1.6), nz + 5.0, Math.PI); P.table(sx * (W / 2 - 1.6), nz + 4.2, 0.75, 0.5, 0.72); }
      if (W > 17) { P.shelf(sx * (W / 2 - 2.6), nz + 0.62, 3.2); P.qiaotou(sx * (W / 2 - 5.6), nz + 1.1, 2.0); P.vase(sx * (W / 2 - 5.9), 0.88, nz + 1.1, 0.45, F.blue); }
    }
  } else if (type === "living") {    // 起居: 罗汉床+书案+书架+架子床(宽殿)+椅几
    P.luohan(0, nz + 1.1); P.qiaotou(0, nz + 0.35, Math.min(2.6, W * 0.4)); P.screen(0, D / 2 - 0.7, Math.min(3.6, W * 0.5), 2.3);
    P.table(0, nz + 2.6, 1.5, 0.7, 0.8); P.chair(0, nz + 3.6, Math.PI); P.booksRow(-0.25, 0.8, nz + 2.6, 0.8);
    for (const sx of [-1, 1]) {
      if (W > 10) P.shelf(sx * (W / 2 - 1.9), nz + 0.62, 3.0);
      P.lampStand(sx * Math.min(2.6, W * 0.32), nz + 1.8, 1.55);
      if (W > 15) { P.chair(sx * (W / 2 - 2.2), nz + 3.2, Math.PI); P.table(sx * (W / 2 - 2.2), nz + 2.4, 0.75, 0.5, 0.72); }
    }
    if (W > 19) { P.bed(-W / 2 + 2.6, nz + 4.6, 2.0, 1.3); P.table(W / 2 - 2.4, nz + 4.4, 1.3, 0.5, 0.82); B.box(F.bronze, W / 2 - 2.4, 1.25, nz + 4.28, 0.55, 0.7, 0.04); }
  } else if (type === "bedroom") {   // 寝殿: 架子床+梳妆台+罗汉床+书架
    P.bed(-Math.min(W * 0.26, 4.6), nz + 1.6, 2.1, 1.35);
    P.table(-Math.min(W * 0.26, 4.6) - 2.6, nz + 0.75, 1.3, 0.5, 0.82); B.box(F.bronze, -Math.min(W * 0.26, 4.6) - 2.6, 1.25, nz + 0.63, 0.55, 0.7, 0.04);
    P.luohan(Math.min(W * 0.26, 4.6), nz + 1.2); P.qiaotou(Math.min(W * 0.26, 4.6), nz + 0.4, 2.2);
    P.screen(0, D / 2 - 0.7, Math.min(3.4, W * 0.45), 2.3);
    for (const sx of [-1, 1]) { P.lampStand(sx * 1.9, nz + 2.6, 1.55); if (W > 14) P.shelf(sx * (W / 2 - 1.9), nz + 0.62, 2.8); }
  } else if (type === "study") {     // 书房/藏书: 书架满墙+书案+椅
    const n = Math.max(2, Math.floor(W / 3.6));
    for (let i = 0; i < n; i++) P.shelf(-W / 2 + 1.9 + i * 3.6, nz + 0.62, 3.3);
    P.table(0, nz + 2.9, 2.2, 0.9, 0.82); P.chair(0, nz + 3.9, Math.PI); P.booksRow(-0.45, 0.82, nz + 2.9, 0.95);
    B.box(F.paper, 0.5, 0.84, nz + 2.85, 0.6, 0.02, 0.42);
    for (const sx of [-1, 1]) { P.lampStand(sx * 2.2, nz + 2.9, 1.55); if (W > 13) { P.chair(sx * (W / 2 - 1.7), nz + 3.0, Math.PI); P.table(sx * (W / 2 - 1.7), nz + 2.2, 0.75, 0.5, 0.72); } }
  } else if (type === "shrine") {    // 佛堂/道观: 佛龛列+供案+香炉+蒲团
    const n = Math.max(1, Math.min(7, Math.floor(W / 3.4)));
    for (let i = 0; i < n; i++) E.niche(n === 1 ? 0 : -W / 2 + 2.2 + i * (W - 4.4) / Math.max(1, n - 1), nz + 0.75, Math.min(1.15, D / 6));
    P.censer(0, 0, nz + 3.4, 1.5);
    for (const sx of [-1, 1]) { P.lampStand(sx * Math.min(3.4, W * 0.34), nz + 3.2, 1.7); B.cyl(F.yellow, sx * 1.1, 0.09, Math.min(nz + 4.3, D / 2 - 0.55), 0.34, 0.38, 0.18, 12); }
  } else if (type === "office") {    // 值房/办公: 书案列+椅+书架+炕
    const n = Math.max(2, Math.floor(W / 3.4));
    for (let i = 0; i < n; i++) { const x = -W / 2 + 1.9 + i * 3.4; P.table(x, nz + 1.7, 1.9, 0.85, 0.8); P.chair(x, nz + 2.7, Math.PI); P.booksRow(x - 0.35, 0.8, nz + 1.7, 0.8); }
    if (W > 9) P.shelf(W / 2 - 1.9, nz + 0.62, 3.0);
    if (D > 5.5) E.kang(-W / 2 + 2.4, D / 2 - 1.1, 4.2, 1.7);
    P.lampStand(0, nz + 3.4, 1.5);
  } else if (type === "storage") {   // 库房: 架柜列+箱匣
    E.racks(0, nz + 0.9, W, Math.max(1, Math.floor(D / 2.6)), sig || "box");
  } else if (type === "stage") {     // 戏台殿: 台+看座
    E.stage(0, nz + Math.min(3.2, D * 0.36), Math.min(W * 0.62, 9), Math.min(D * 0.55, 6));
    chairsRow(D / 2 - 1.2, Math.max(2, Math.floor(W / 2.2)), W * 0.7);
  } else if (type === "empty") {     // 空敞大殿 (箭亭): 宝座+碑碣, 余空
    P.throne(0, nz + 1.8, 1.05);
    B.box(F.marbleD, -3.4, 0.5, nz + 2.2, 1.7, 1.0, 0.9);        // 卧碣
    B.box(F.marble, 3.4, 1.15, nz + 1.6, 1.1, 2.3, 0.35);        // 碑
    B.box(F.marbleD, 3.4, 0.22, nz + 1.6, 1.4, 0.44, 0.8);
  }
  }
  // 匾额/对联/挂屏 (北墙): 匾居中, 联 flanking 明间, 宽殿两侧挂屏 (金字示意, 不编造匾文)
  // 批次2自定义殿: 只挂匾 (已知匾文用真字, 位置可由 sig.plaqueY/plaqueZ 定), 联/挂屏由布局自放
  const pText = (sig && sig.plaqueText) || plaqueFor(hallName);   // 真字匾文/殿名匾; null=撤匾
  // 2026-12-27: simple 殿外边没有名字, 匾从门内北墙挪到门外檐下 (檐柱线外 0.45, 额枋前, 不被门框挡);
  // kit 正殿外檐已有 bplaque 殿名匾, 内匾保留. 外匾宽封顶防压明间柱, 高随宽收防穿廊天花.
  const plaqueOut = () => {
    const pw = Math.min([...pText].length >= 4 ? 3.0 : 2.6, W * 0.34);
    Pout.plaqueText(0, colH - 0.42 - (pw > 2.6 ? 0.07 : 0), ze + 0.45, pw, [...pText].reverse().join(""));   // 外匾右读同 kit 殿匾
  };
  if (sig && sig.custom) {
    if (!sig.noPlaque && pText) {
      if (!isKit) plaqueOut();
      else { const py = sig.plaqueY || 3.55, pz = sig.plaqueZ !== undefined ? sig.plaqueZ : nz + 0.45;
        P.plaqueText(0, py, pz, Math.min(3.6, W * 0.34), pText); }
    }
  } else if (type === "storage") { if (pText) { if (!isKit) plaqueOut(); else P.plaqueText(0, 3.15, nz + 0.45, Math.min(2.6, W * 0.3), pText); } }
  else {
    if (pText) { if (!isKit) plaqueOut();
      else P.plaqueText(0, (type === "throne" || type === "shrine" || type === "stage") ? 3.55 : 3.2, nz + 0.45, Math.min(3.4, W * 0.34), pText); }
    if (W > 8) { const cxo = Math.min(W / 2 - 0.7, Math.max(2.7, W * 0.21));
      for (const sx of [-1, 1]) P.couplet(sx * cxo, 1.9, nz + 0.45, 2.25); }
    if (W > 15 && type !== "office" && type !== "empty" && type !== "shrine" && type !== "stage")
      for (const sx of [-1, 1]) P.hangScreen(sx * (W / 2 - 2.3), 2.9, nz + 0.45, 1.8, 1.1);
  }
  if (sig && typeof sig === "function") sig(B, P, E, W, D, nz, H);
  // 碰撞: 通用殿北侧陈设带一盒 (留明间通道); 自定义殿由布局 H.collide 自报
  if (!(sig && sig.custom) && type !== "empty") H.collide(0, nz + 1.6, W / 2, 1.7);
}
// [areaId, 殿名, cx, cz, w, d, rot, floorY, type, sig]
const C = (fn, opts = {}) => Object.assign(fn, { custom: true }, opts);   // 批次2自定义殿标记

// ---- 批次3 B/C级功能组布局 (逐殿调用, 参数随殿身; 落地罩分间/椅几书案架柜按功能, 碰撞留明间通道)
const gChairRows = (E, W, zs, H, maxX = 99) => {
  for (const z of zs) for (const sx of [-1, 1]) {
    let last = 0;
    for (let x = 3.4; x < Math.min(W / 2 - 1.5, maxX); x += 3.1) { E.chairPair(sx * x, z); last = x; }
    if (last) H.collide(sx * (last / 2 + 1.7), z, last / 2 + 0.9, 0.75);
  }
};
const gPartitionZ = (E, H, px, zc, len) => {   // 纵向落地罩 (门洞居中, 碰撞两段留门)
  H.sub(px, zc, Math.PI / 2).E.partition(0, 0, len, 3.15, 1.9);
  const seg = len / 2 - 0.95;
  if (seg > 0.3) { H.collide(px, zc - 0.95 - seg / 2, 0.35, seg / 2); H.collide(px, zc + 0.95 + seg / 2, 0.35, seg / 2); }
};
function gThrone(B, P, E, W, D, nz, H, o = {}) {
  const F = B.F;
  B.box(F.carpet, 0, 0.02, nz + D * 0.42, Math.min(4.4, W * 0.34), 0.035, D * 0.72);
  P.screen(0, nz + 0.55, Math.min(6.6, W * 0.5), 3.1); P.throne(0, nz + 1.95, Math.min(1.3, W / 9));
  P.table(0, nz + 3.85, Math.min(3.6, W * 0.36), 0.8, 0.9, F.red); P.wugong(0, 0.9, nz + 3.85, Math.min(3.6, W * 0.36));
  for (const sx of [-1, 1]) {
    P.lampStand(sx * Math.min(3.2, W * 0.28), nz + 2.6, 1.7);
    if (W > 12) P.couplet(sx * Math.min(4.2, W * 0.3), 1.95, nz + 0.45, 2.3);
    if (W > 17) { P.shelf(sx * (W / 2 - 1.9), nz + 0.62, 3.1); P.qiaotou(sx * (W / 2 - 4.7), nz + 1.05, 2.3);
      P.vase(sx * (W / 2 - 5.3), 0.88, nz + 1.05, 0.46, F.blue); P.hangScreen(sx * W * 0.31, 2.95, nz + 0.42, 1.9, 1.15); }
    if (W > 19 && D > 8 && !o.noPartition) gPartitionZ(E, H, sx * W * 0.31, nz + Math.min(D * 0.36, 4.2), Math.min(D * 0.68, 8.4));
  }
  const zs = [D / 2 - 1.7]; if (D > 10.5) zs.push(D / 2 - 4.35);
  gChairRows(E, W, zs, H, 13.5);
  H.collide(0, nz + 2.2, 3.6, 2.3);
}
function gLiving(B, P, E, W, D, nz, H, o = {}) {
  const F = B.F;
  B.box(F.carpet, 0, 0.02, nz + D * 0.45, Math.min(3.8, W * 0.36), 0.035, D * 0.66);
  P.luohan(0, nz + 1.2); P.qiaotou(0, nz + 0.38, Math.min(2.6, W * 0.34));
  P.vase(-0.55, 0.88, nz + 0.38, 0.46, F.blue); P.booksRow(0.5, 0.88, nz + 0.38, 0.75);
  for (const sx of [-1, 1]) {
    P.lampStand(sx * Math.min(2.7, W * 0.3), nz + 2.1, 1.6);
    if (W > 13) P.shelf(sx * (W / 2 - 1.9), nz + 0.62, 3.0);
    if (W > 15) P.hangScreen(sx * W * 0.3, 2.9, nz + 0.42, 1.85, 1.12);
  }
  if (W > 12) E.deskSet(W / 2 - 2.9, nz + 2.5, 1.95); else E.deskSet(0, nz + 3.3, 1.95);
  if (o.kang && W > 13) E.kang(-W / 2 + 3.2, D / 2 - 1.75, 5.0, 2.0);
  else if (W > 15 && D > 6.2) P.bed(-W / 2 + 2.75, nz + 3.7, 2.05, 1.32);
  if (W > 14 && D > 6 && !o.noPartition) gPartitionZ(E, H, -W * 0.28, nz + D * 0.32, Math.min(D * 0.6, 6.5));
  const zs = [D / 2 - 1.7]; if (D > 10.5) zs.push(D / 2 - 4.35);
  gChairRows(E, W, zs, H, 13.5);
  H.sub(-W * 0.24, D / 2 - 0.4, Math.PI).P.hangScreen(0, 2.7, 0, 1.9, 1.15);
  H.collide(0, nz + 1.1, 2.2, 1.15);
  if (W > 12) H.collide(W / 2 - 2.9, nz + 2.6, 1.5, 1.15);
}
function gBedroom(B, P, E, W, D, nz, H, o = {}) {
  const F = B.F, bx = -Math.min(W * 0.27, 5.2);
  P.bed(bx, nz + 1.75, 2.1, 1.35);
  P.table(bx - 2.55, nz + 0.8, 1.3, 0.5, 0.82); B.box(F.bronze, bx - 2.55, 1.25, nz + 0.68, 0.55, 0.7, 0.04);
  P.chair(bx - 2.55, nz + 1.6, Math.PI);
  const lx = Math.min(W * 0.27, 5.2);
  P.luohan(lx, nz + 1.3); P.qiaotou(lx, nz + 0.42, 2.3); P.vase(lx - 0.55, 0.88, nz + 0.42, 0.46, F.porc);
  for (const sx of [-1, 1]) {
    P.lampStand(sx * 1.95, nz + 2.5, 1.55);
    if (W > 15) P.shelf(sx * (W / 2 - 1.9), nz + 0.62, 2.9);
  }
  if (o.kang || W > 17) E.kang(W / 2 - 3.1, D / 2 - 1.7, 4.9, 1.95);
  if (D > 6 && !o.noPartition) { E.partition(0, 0.35, W * 0.72, 3.05, 2.2);
    for (const sx of [-1, 1]) H.collide(sx * (W * 0.18 + 1.1), 0.35, W * 0.18, 0.35); }
  gChairRows(E, W, [D / 2 - 1.65], H, 13.5);
  H.collide(bx - 0.8, nz + 1.5, 2.6, 1.35); H.collide(lx, nz + 1.15, 1.9, 1.1);
}
function gStudy(B, P, E, W, D, nz, H, o = {}) {
  const F = B.F;
  const n = Math.max(2, Math.min(9, Math.floor(W / 3.6)));
  for (let i = 0; i < n; i++) P.shelf(-(n - 1) * 1.8 + i * 3.6, nz + 0.62, 3.3);
  H.collide(0, nz + 0.62, n * 1.8, 0.55);
  if (D < 5) {   // 窄进深书房 (上/南书房): 书案列+南长凳柜
    for (let x = -W / 2 + 2.6; x < W / 2 - 1.8; x += 3.6) E.deskSet(x, nz + 2.15, 2.0);
    for (let x = -W / 2 + 4.4; x < W / 2 - 2.5; x += 7.2) H.sub(x, D / 2 - 0.55, Math.PI).E.cabinet(0, 0, 1.8);
    H.collide(0, nz + 2.3, W / 2 - 1.2, 1.0);
    return;
  }
  for (const sx of [-1, 1]) {
    E.deskSet(sx * 3.8, nz + 3.3, 2.05);
    if (W > 17) E.deskSet(sx * 7.7, nz + 3.3, 2.05);
    P.lampStand(sx * 1.9, nz + 3.2, 1.55);
    H.sub(sx * (W / 2 - 0.62), nz + 3.4, sx * -Math.PI / 2).P.shelf(0, 0, 3.0);
    if (W > 15) E.scrollRack(sx * (W / 2 - 2.2), nz + 5.6);
  }
  gChairRows(E, W, [D / 2 - 1.7], H, 13.5);
  H.collide(0, nz + 3.45, Math.min(W / 2 - 1, 9.5), 1.1);
}
function gShrine(B, P, E, W, D, nz, H, o = {}) {
  const F = B.F, n = o.n || Math.max(1, Math.min(7, Math.floor(W / 4.6)));
  B.box(F.carpet, 0, 0.02, nz + D * 0.48, Math.min(4.2, W * 0.4), 0.035, D * 0.7);
  const xs = [];
  for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : -W / 2 + W * (i + 0.5) / n; xs.push(x); E.niche(x, nz + 0.9, Math.min(1.12, W / n / 3.4)); }
  if (n > 1 && W > 14) for (let i = 0; i < n - 1; i++) E.thangka((xs[i] + xs[i + 1]) / 2, 2.9, nz + 0.34, 1.2, 1.8);
  for (const sx of [-1, 1]) {
    if (D > 5) H.sub(sx * (W / 2 - 0.35), nz + 3.6, sx * -Math.PI / 2).E.thangka(0, 2.6, 0, 1.2, 1.8);
    P.lampStand(sx * Math.min(3.4, W * 0.32), Math.min(nz + 3.9, D / 2 - 0.55), 1.7);
  }
  if (D > 4.2) { P.censer(0, 0, nz + 4.15, 1.5);
    for (const cx of [-2.3, 0, 2.3]) if (Math.abs(cx) < W / 2 - 0.8) E.cushion(cx, Math.min(nz + 5.35, D / 2 - 0.55));
    if (D > 9.5) for (const cx of [-2.3, 0, 2.3]) E.cushion(cx, Math.min(nz + 6.75, D / 2 - 0.55)); }
  else for (const sx of [-1, 1]) E.cushion(sx * 1.15, D / 2 - 0.75);
  if (D > 7) gChairRows(E, W, [D / 2 - 1.7], H, 11.5);
  H.collide(0, nz + 1.55, W / 2 - 0.6, 1.55);
  if (D > 4.2) H.collide(0, nz + 4.15, 0.85, 0.85);
}
function gOffice(B, P, E, W, D, nz, H, o = {}) {
  const F = B.F;
  for (let x = -W / 2 + 2.5; x < W / 2 - 1.7; x += 3.6) E.deskSet(x, nz + 1.6, 2.05);
  for (let x = -W / 2 + 4.3; x < W / 2 - 2.4; x += 7.2) {
    H.sub(x, D / 2 - 0.55, Math.PI).E.cabinet(0, 0, 1.85);
    P.hangScreen(x - 1.8, 2.85, nz + 0.42, 1.75, 1.08);
  }
  for (const sx of [-1, 1]) { E.stool(sx * 2.6, D / 2 - 1.55); P.lampStand(sx * Math.min(4.6, W * 0.3), nz + 3.3, 1.5); }
  if (W > 21 && D > 5.5) for (const px of [-W * 0.25, W * 0.25]) gPartitionZ(E, H, px, 0, Math.min(D * 0.72, 6.2));
  if (D > 7.5) gChairRows(E, W, [D / 2 - 1.75], H, 11.5);
  H.collide(0, nz + 1.75, W / 2 - 1.0, 1.1);
}
function gStorage(B, P, E, W, D, nz, H, kind = "box") {
  const F = B.F, rows = Math.max(1, Math.min(4, Math.floor((D - 0.4) / 2.55)));
  E.racks(0, nz + 0.95, W, rows, kind);
  H.collide(0, nz + 0.95 + (rows - 1) * 1.15, W / 2 - 0.8, rows * 1.15);
  if (D > 13) {   // 深殿 (延春阁) 南排架柜+中厅椅几
    H.sub(0, D / 2 - 0.95, Math.PI).E.racks(0, 0, W * 0.9, 1, kind);
    H.collide(0, D / 2 - 0.95, W * 0.45, 0.55);
    gChairRows(E, W, [0.4], H, 11.5);
    E.deskSet(0, -2.6, 2.1); H.collide(0, -2.45, 1.6, 1.1);
    return;
  }
  if (D > 4.4) {
    const cz = D / 2 - 1.2;
    P.table(0, cz, 3.5, 0.88, 0.86, F.huali);
    if (kind === "silk") for (let i = -2; i <= 2; i++)
      B.cyl([F.brocadeR, F.brocadeY, F.brocadeB, F.brocadeG, F.silk][i + 2], i * 0.62, 1.02, cz, 0.14, 0.14, 0.72, 10, Math.PI / 2);
    else if (kind === "book") { P.booksRow(-0.7, 0.86, cz, 1.3); B.box(F.bookY, 0.85, 1.08, cz, 0.7, 0.44, 0.5); }
    else for (const sx of [-1, 1]) { B.box(F.huali, sx * 0.85, 1.08, cz, 0.85, 0.44, 0.58);
      B.box(F.wood, sx * 0.85, 1.34, cz, 0.9, 0.08, 0.62); B.box(F.paper, sx * 0.85, 1.1, cz + 0.3, 0.22, 0.26, 0.01); }
    H.collide(0, cz, 1.95, 0.65);
    for (const sx of [-1, 1]) {
      H.sub(sx * (W / 2 - 2.1), D / 2 - 0.55, Math.PI).E.cabinet(0, 0, 1.85);
      if (W > 19) E.deskSet(sx * (W / 2 - 5.2), cz, 1.95);
      P.lampStand(sx * 2.7, cz - 0.4, 1.5);
    }
  } else {
    for (const sx of [-1, 1]) { H.sub(sx * (W / 2 - 1.6), D / 2 - 0.5, Math.PI).E.cabinet(0, 0, 1.7);
      E.stool(sx * W * 0.22, D / 2 - 0.85); }
  }
}
function gRow(B, P, E, W, D, nz, H, kind) {   // 窄进深长排房: 北列功能台+南柜凳+落地罩分间
  const F = B.F, step = kind === "stove" ? 6.4 : kind === "work" || kind === "work2" ? 4.6 : 3.8;
  let i = 0;
  for (let x = -W / 2 + step / 2 + 0.6; x < W / 2 - 1.4; x += step, i++) {
    if (kind === "stove") { E.stove(x, nz + 0.95); P.table(x + 2.35, nz + 0.85, 1.7, 0.75, 0.84, F.huali);
      B.box(F.paper, x + 2.35, 0.87, nz + 0.85, 0.6, 0.02, 0.42); }
    else if (kind === "work" || kind === "work2") E.workbench(x, nz + 0.85, kind === "work2" && i % 2 === 0);
    else E.deskSet(x, nz + 1.0, 2.0);
  }
  for (let x = -W / 2 + 5.2; x < W / 2 - 2.6; x += 9.2) H.sub(x, D / 2 - 0.52, Math.PI).E.cabinet(0, 0, 1.85);
  for (let x = -W / 2 + 3.4; x < W / 2 - 2; x += 6.8) E.stool(x, D / 2 - 1.25);
  for (let x = -W / 2 + 4.6; x < W / 2 - 3; x += 9.2) P.hangScreen(x, 2.8, nz + 0.4, 1.7, 1.05);
  if (W > 24) for (let px = -W / 2 + 13; px < W / 2 - 6; px += 13) gPartitionZ(E, H, px, 0, D - 0.5);
  H.collide(0, nz + 0.95, W / 2 - 1.0, 0.85);
}
function gNarrowLiving(B, P, E, W, D, nz, H, o = {}) {
  const F = B.F;
  if (W > 12) {   // 乾东五所/春禧殿式: 炕或床西+罗汉床中+书案东+南架椅
    if (o.bed) P.bed(-W / 2 + 2.6, nz + 1.35, 2.05, 1.32); else E.kang(-W / 2 + 3.1, 0.15, 4.7, 1.95);
    P.luohan(0.4, nz + 0.9); P.qiaotou(0.4, nz + 0.32, 2.3); P.vase(-0.15, 0.88, nz + 0.32, 0.44, F.blue);
    E.deskSet(W / 2 - 2.7, nz + 1.25, 1.95);
    H.sub(-1.6, D / 2 - 0.55, Math.PI).P.shelf(0, 0, 2.7);
    E.chairPair(2.9, D / 2 - 1.05, 1.45); P.lampStand(-2.9, 0.5, 1.5);
    H.collide(-W / 2 + 2.9, 0.1, 2.6, 1.05); H.collide(0.4, nz + 0.85, 1.7, 0.85); H.collide(W / 2 - 2.7, nz + 1.4, 1.5, 1.1);
    return;
  }
  P.luohan(-1.9, nz + 0.85); P.qiaotou(-1.9, nz + 0.3, 2.2); P.vase(-2.4, 0.88, nz + 0.3, 0.42, F.blue);
  E.deskSet(2.35, nz + 1.05, 1.8);
  H.sub(-2.5, D / 2 - 0.55, Math.PI).P.shelf(0, 0, 2.3);
  E.chairPair(1.95, D / 2 - 0.95, 1.35); P.lampStand(0.1, 0.35, 1.5);
  H.collide(-1.9, nz + 0.8, 1.6, 0.8); H.collide(2.35, nz + 1.2, 1.35, 1.05);
}
const HALLS = [
  // ---- A级大殿 (原状/老照片) 批次2逐殿精细布局: C()=自定义格局 (不用通用type), 真字匾仅已知匾文/殿名
  ["b_ningshou", "乐寿堂A", 293.4, -841.95, 36.15, 23.2, 0, 0.9, "throne", C((B, P, E, W, D, nz, H) => {
    // 南厅宝座 (隔断前) / 北厅玉山丹台春晓+楠木仙楼; 两端留通北厅道
    B.box(B.F.carpet, 0, 0.02, 5.6, 4.4, 0.035, 8.6);
    for (const sx of [-1, 1]) E.partition(sx * W * 0.27, 0.2, W * 0.42, 3.25, 0);
    P.screen(0, 0.62, 6.4, 3.05); P.throne(0, 1.95, 1.3);
    P.table(0, 4.15, 3.6, 0.8, 0.9, B.F.red); P.wugong(0, 0.9, 4.15, 3.6);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 3.2, 2.7, 1.7); P.couplet(sx * 3.6, 1.95, 0.52, 2.3);
      E.chairPair(sx * 6.8, 5.4); E.chairPair(sx * 9.9, 5.4); E.chairPair(sx * 13.0, 5.4);
      E.chairPair(sx * 6.8, 8.0); E.chairPair(sx * 9.9, 8.0); E.chairPair(sx * 13.0, 8.0);
      H.sub(sx * (W / 2 - 1.15), 2.6, sx * -Math.PI / 2).P.luohan(0, 0);
      H.sub(sx * (W / 2 - 0.62), 7.6, sx * -Math.PI / 2).P.shelf(0, 0, 3.3);
      P.hangScreen(sx * 8.6, 3.0, nz + 0.45, 2.0, 1.2);
      P.shelf(sx * 14.4, nz + 0.62, 3.2); P.luohan(sx * 11.2, nz + 4.9);
      P.qiaotou(sx * 11.2, nz + 1.15, 2.4); P.vase(sx * 10.6, 0.88, nz + 1.15, 0.48, B.F.blue);
      E.chairPair(sx * 5.2, -1.7); P.lampStand(sx * 3.6, nz + 4.5, 1.6);
      H.collide(sx * W * 0.27, 0.2, W * 0.21, 0.4); H.collide(sx * 9.9, 5.4, 4.7, 0.75);
      H.collide(sx * 12.6, nz + 3.0, 3.6, 2.6); H.collide(sx * 6.8, nz + 4.6, 1.7, 1.05);
    }
    E.xianlou(0, nz + 1.35, 1.18);                                     // 楠木仙楼 (北厅正中)
    E.jadeMountain(-6.8, nz + 4.6, 1.28);                              // 大禹治水玉山
    E.jadeMountain(6.8, nz + 4.6, 0.95);                               // 丹台春晓玉山
    H.collide(0, 1.5, 3.5, 1.5); H.collide(0, nz + 1.6, 2.0, 1.5);
  }, { plaqueText: "乐寿堂", plaqueY: 3.95, plaqueZ: 0.55 })],
  ["b_ningshou", "养性殿A", 293.8, -792.95, 37.9, 23.3, 0, 0.9, "throne", C((B, P, E, W, D, nz, H) => {
    // 明间宝座 / 西佛堂仙楼 / 东随安室寝+长春书屋; 落地罩分间
    B.box(B.F.carpet, 0, 0.02, nz + 6.2, 4.4, 0.035, 9.5);
    P.screen(0, nz + 0.55, 6.6, 3.15); P.throne(0, nz + 1.95, 1.32);
    P.table(0, nz + 3.85, 3.6, 0.8, 0.9, B.F.red); P.wugong(0, 0.9, nz + 3.85, 3.6);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 3.3, nz + 2.6, 1.7); P.couplet(sx * 3.05, 1.95, nz + 0.45, 2.3);
      H.sub(sx * 6.4, nz + 4.4, Math.PI / 2).E.partition(0, 0, 8.4, 3.2, 2.0);
      E.chairPair(sx * 4.6, 4.9); E.chairPair(sx * 7.8, 4.9); E.chairPair(sx * 4.6, 7.6); E.chairPair(sx * 7.8, 7.6);
      H.collide(sx * 6.4, nz + 4.4, 0.4, 4.2); H.collide(sx * 6.2, 4.9, 3.4, 0.75);
    }
    E.xianlou(-11.9, nz + 1.3, 1.12);                                  // 西佛堂仙楼
    E.niche(-15.7, nz + 0.85, 0.95); E.niche(-8.1, nz + 0.85, 0.95);
    P.censer(-11.9, 0, nz + 4.7, 1.35); E.cushion(-12.9, nz + 5.8); E.cushion(-10.9, nz + 5.8);
    H.sub(-W / 2 + 0.35, nz + 5.2, Math.PI / 2).E.thangka(0, 2.45, 0, 1.25, 1.85);
    P.luohan(-11.9, 3.4); P.qiaotou(-11.9, 1.9, 2.6); P.vase(-12.6, 0.88, 1.9, 0.48, B.F.porc);
    H.sub(-W / 2 + 0.62, 7.4, Math.PI / 2).P.shelf(0, 0, 3.3);
    P.bed(12.6, nz + 2.0, 2.05, 1.32);                                 // 东随安室
    P.table(15.9, nz + 4.9, 1.3, 0.5, 0.82); B.box(B.F.bronze, 15.9, 1.25, nz + 4.78, 0.55, 0.7, 0.04); P.chair(15.9, nz + 5.75, Math.PI);
    P.luohan(9.4, nz + 5.2); P.qiaotou(9.4, nz + 0.95, 2.3); P.booksRow(9.1, 0.88, nz + 0.95, 0.8);
    H.sub(W / 2 - 0.62, 1.6, -Math.PI / 2).P.shelf(0, 0, 3.4);         // 长春书屋列架
    H.sub(W / 2 - 0.62, 5.3, -Math.PI / 2).P.shelf(0, 0, 3.4);
    E.deskSet(12.9, 3.6, 2.1); E.chairPair(10.6, 7.3);
    H.collide(0, nz + 2.2, 3.6, 2.2); H.collide(-11.9, nz + 2.2, 5.2, 2.4);
    H.collide(12.6, nz + 2.6, 4.6, 2.8); H.collide(-11.9, 2.8, 2.6, 1.6); H.collide(13.4, 3.6, 3.4, 2.6);
  }, { plaqueText: "养性殿", plaqueY: 3.8 })],
  ["b_ningshou", "颐和轩A", 293.7, -877.45, 34.1, 22.9, 0, 0.9, "throne", C((B, P, E, W, D, nz, H) => {
    // 地坪宝座+龟背纹夹纱背屏 / 东西暖阁 (炕/床) / 南厅椅几
    B.box(B.F.carpet, 0, 0.02, nz + 7.6, 4.4, 0.035, 8.5);
    E.backScreen(0, nz + 0.8, 7.0, 3.25);                              // 龟背纹夹纱背屏
    B.box(B.F.wood, 0, 0.18, nz + 2.5, 7.8, 0.36, 3.9);                // 地坪
    B.box(B.F.huali, 0, 0.37, nz + 2.5, 7.4, 0.05, 3.55);
    B.box(B.F.wood, 0, 0.09, nz + 4.75, 2.4, 0.18, 0.55);              // 地坪踏步
    H.sub(0, nz + 2.35, 0, 0.4).P.throne(0, 0, 1.28);
    P.table(0, nz + 5.7, 3.4, 0.8, 0.9, B.F.red); P.wugong(0, 0.9, nz + 5.7, 3.4);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 3.5, nz + 3.6, 1.75); P.couplet(sx * 4.1, 1.95, nz + 0.45, 2.3);
      H.sub(sx * 8.8, nz + 4.2, Math.PI / 2).E.partition(0, 0, 7.6, 3.2, 1.9);
      P.luohan(sx * 11.6, nz + 5.6); P.qiaotou(sx * 11.6, nz + 1.1, 2.5);
      P.vase(sx * 11.0, 0.88, nz + 1.1, 0.48, B.F.blue); P.shelf(sx * 14.2, nz + 0.62, 2.7);
      E.chairPair(sx * 5.0, 5.6); E.chairPair(sx * 8.1, 5.6); E.chairPair(sx * 5.0, 8.1); E.chairPair(sx * 8.1, 8.1);
      H.sub(sx * (W / 2 - 0.62), 6.4, sx * -Math.PI / 2).P.shelf(0, 0, 3.3);
      H.collide(sx * 8.8, nz + 4.2, 0.4, 3.8); H.collide(sx * 12.2, nz + 3.4, 3.4, 3.2);
      H.collide(sx * 6.55, 5.6, 3.3, 0.75);
    }
    E.kang(-12.3, 2.9, 5.0, 2.0);                                      // 西暖阁炕
    P.bed(12.5, 2.7, 2.05, 1.32);                                      // 东暖阁床
    E.deskSet(-6.2, 8.2, 2.0); E.chairPair(6.4, 8.3);
    H.collide(0, nz + 3.1, 4.0, 2.9); H.collide(-12.3, 2.9, 2.6, 1.15); H.collide(12.5, 2.7, 1.35, 1.1);
  }, { plaqueText: "颐和轩", plaqueY: 3.85 })],
  ["b_cining", "寿康宫A", -289.2, -637.65, 26.9, 17.4, 0, 0.9, "throne", C((B, P, E, W, D, nz, H) => {
    // 海屋添筹屏风宝座 / 东佛堂 / 西仙楼
    B.box(B.F.carpet, 0, 0.02, nz + 5.4, 4.2, 0.035, 8.2);
    P.screen(0, nz + 0.6, 6.8, 3.25, B.F.wood, B.F.haiwu);             // 海屋添筹屏风
    P.throne(0, nz + 2.05, 1.22);
    P.table(0, nz + 3.9, 3.4, 0.8, 0.9, B.F.red); P.wugong(0, 0.9, nz + 3.9, 3.4);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 3.1, nz + 2.7, 1.7); P.couplet(sx * 3.9, 1.95, nz + 0.45, 2.3);
      H.sub(sx * 6.3, nz + 3.9, Math.PI / 2).E.partition(0, 0, 7.2, 3.15, 1.9);
      E.chairPair(sx * 3.9, 4.6); E.chairPair(sx * 6.9, 4.6);
      H.sub(sx * (W / 2 - 0.62), 5.3, sx * -Math.PI / 2).P.shelf(0, 0, 3.1);
      H.collide(sx * 6.3, nz + 3.9, 0.4, 3.6); H.collide(sx * 5.4, 4.6, 3.2, 0.75);
    }
    E.niche(8.9, nz + 0.9, 1.05);                                      // 东暖阁佛堂
    P.censer(8.9, 0, nz + 3.6, 1.25); E.cushion(8.9, nz + 4.7);
    H.sub(W / 2 - 0.35, nz + 5.6, -Math.PI / 2).E.thangka(0, 2.45, 0, 1.2, 1.8);
    E.xianlou(-8.9, nz + 1.25, 1.02);                                  // 西暖阁仙楼
    P.luohan(-8.9, nz + 5.3); P.qiaotou(-8.9, nz + 6.6, 2.3);
    H.collide(0, nz + 2.4, 3.7, 2.3); H.collide(8.9, nz + 2.2, 2.4, 2.4); H.collide(-8.9, nz + 3.4, 2.4, 3.4);
  }, { plaqueText: "慈寿凝禧", plaqueY: 3.9 })],
  ["b_cining", "寿康宫后殿A", -288.8, -666.75, 24.7, 12.1, 0, 0.5, "bedroom", (B, P, E, W, D, nz, H) => {
    E.kang(-W / 2 + 3.1, 2.2, 5.4, 2.0); E.chairPair(4.6, 2.6); E.chairPair(7.7, 2.6);
    H.sub(0, 0.9, 0).E.partition(0, 0, 7.5, 3.05, 2.0); P.lampStand(-3.4, 2.4, 1.55); P.lampStand(3.4, -0.4, 1.55);
  }],
  ["b_xuanqiong", "玄穹宝殿A", 196, -840, 20, 12, 0, 0.9, "shrine", C((B, P, E, W, D, nz, H) => {
    // 玉皇仙楼龛居中 / 两侧真君天将14尊面中列队
    B.box(B.F.carpet, 0, 0.02, nz + 4.6, 3.6, 0.035, 6.4);
    E.xianlou(0, nz + 1.45, 1.28);                                     // 玉皇龛 (仙楼式)
    for (let i = 0; i < 7; i++) for (const sx of [-1, 1])
      H.sub(sx * 6.25, nz + 1.35 + i * 1.08, sx * -Math.PI / 2).E.statue(0, 0, 0.92);
    P.censer(0, 0, nz + 4.9, 1.6); E.cushion(-1.15, nz + 6.1); E.cushion(1.15, nz + 6.1);
    for (const sx of [-1, 1]) { P.lampStand(sx * 2.7, nz + 3.7, 1.7); P.hangScreen(sx * 4.7, 3.05, nz + 0.45, 1.9, 1.15);
      H.collide(sx * 6.25, nz + 4.6, 0.85, 3.9); }
    H.collide(0, nz + 1.9, 2.1, 1.9); H.collide(0, nz + 4.9, 0.85, 0.85);
  }, { noPlaque: true })],
  ["b_xuanqiong", "雷神殿A", 207.5, -820, 10, 7.5, -Math.PI / 2, 0.5, "shrine", C((B, P, E, W, D, nz, H) => {
    E.statue(0, nz + 1.2, 1.18);                                       // 雷神主像 (甲胄持戟示意)
    for (const sx of [-1, 1]) { E.statue(sx * 2.35, nz + 1.05, 0.8); P.lampStand(sx * 2.85, nz + 2.7, 1.5); P.couplet(sx * 3.05, 1.85, nz + 0.4, 2.1); }
    P.table(0, nz + 2.75, 2.7, 0.6, 0.85, B.F.red); P.wugong(0, 0.85, nz + 2.75, 2.7);
    H.collide(0, nz + 1.6, 3.3, 1.5);
  }, { plaqueY: 3.25 })],
  ["b_xuanqiong", "火神殿A", 184.5, -820, 10, 7.5, Math.PI / 2, 0.5, "shrine", C((B, P, E, W, D, nz, H) => {
    E.statue(0, nz + 1.2, 1.18);                                       // 火神主像 (甲胄持戟示意)
    for (const sx of [-1, 1]) { E.statue(sx * 2.35, nz + 1.05, 0.8); P.lampStand(sx * 2.85, nz + 2.7, 1.5); P.couplet(sx * 3.05, 1.85, nz + 0.4, 2.1); }
    P.table(0, nz + 2.75, 2.7, 0.6, 0.85, B.F.red); P.wugong(0, 0.85, nz + 2.75, 2.7);
    H.collide(0, nz + 1.6, 3.3, 1.5);
  }, { plaqueY: 3.25 })],
  ["b_qianqing_xiao", "昭仁殿A", 37.5, -716, 13, 9, 0, 0.9, "study", C((B, P, E, W, D, nz, H) => {
    // 天禄琳琅善本列架 (西/北) + 五经萃室书房 (东, 落地罩分间)
    P.shelf(-3.25, nz + 0.62, 3.1); P.shelf(0.05, nz + 0.62, 3.1);
    H.sub(-W / 2 + 0.62, 0.9, Math.PI / 2).P.shelf(0, 0, 3.2);
    E.racks(-3.0, nz + 2.75, 3.2, 1, "book"); E.racks(0.25, nz + 2.75, 3.2, 1, "book");
    H.sub(2.05, -0.1, Math.PI / 2).E.partition(0, 0, 4.9, 3.0, 1.6);
    E.deskSet(3.65, nz + 1.95, 1.85);                                  // 五经萃室书案
    H.sub(W / 2 - 0.62, 1.35, -Math.PI / 2).P.shelf(0, 0, 2.7);
    P.luohan(3.55, 1.85, Math.PI); P.lampStand(-1.5, 2.0, 1.5); E.chairPair(-3.3, 2.05, 1.45);
    H.collide(-1.6, nz + 1.5, 3.3, 1.9); H.collide(3.6, nz + 1.6, 1.35, 1.7); H.collide(2.05, -0.1, 0.35, 2.45);
  }, { plaqueText: "天禄琳琅", plaqueY: 3.35 })],
  ["b_jianfu", "重华宫A", -118.9, -904.95, 21.5, 8.6, 0, 0.9, "throne", C((B, P, E, W, D, nz, H) => {
    // 乐善堂宝座居中 / 芝兰室通炕 (西) / 翠云馆起居 (东)
    B.box(B.F.carpet, 0, 0.02, 0.7, 3.8, 0.035, 3.4);
    P.screen(0, nz + 0.5, 5.4, 2.85); P.throne(0, nz + 1.65, 0.98);
    P.table(0, nz + 3.45, 2.3, 0.6, 0.85); P.booksRow(-0.3, 0.85, nz + 3.45, 0.75); P.vase(0.75, 0.85, nz + 3.45, 0.4, B.F.blue);
    for (const sx of [-1, 1]) { P.lampStand(sx * 2.55, nz + 2.0, 1.6); P.couplet(sx * 3.15, 1.85, nz + 0.42, 2.15);
      H.sub(sx * 4.7, -0.1, Math.PI / 2).E.partition(0, 0, 4.7, 3.0, 1.7); H.collide(sx * 4.7, -0.1, 0.35, 2.35); }
    E.kang(-7.15, nz + 1.65, 3.7, 2.0);                                // 芝兰室通炕
    E.deskSet(-7.0, 1.45, 1.8); H.sub(-W / 2 + 0.62, 1.5, Math.PI / 2).P.shelf(0, 0, 2.4);
    P.luohan(7.05, nz + 1.55); P.qiaotou(7.05, nz + 0.45, 2.3);        // 翠云馆
    P.vase(6.5, 0.88, nz + 0.45, 0.45, B.F.porc); E.chairPair(6.9, 1.65, 1.5);
    H.sub(W / 2 - 0.62, 1.5, -Math.PI / 2).P.shelf(0, 0, 2.4);
    H.collide(0, nz + 1.9, 3.0, 1.9); H.collide(-7.1, nz + 1.65, 1.95, 1.1); H.collide(7.05, nz + 1.5, 1.9, 1.5);
  }, { plaqueY: 3.45 })],
  ["b_jianfu", "漱芳斋A", -80.2, -899, 17, 10, 0, 0.9, "living", C((B, P, E, W, D, nz, H) => {
    // 落地罩分南北: 北静憩轩罗汉床书案 / 南厅椅几列
    B.box(B.F.carpet, 0, 0.02, 1.7, 3.6, 0.035, 3.2);
    E.partition(0, -0.45, W * 0.95, 3.2, 2.5);                         // 落地罩
    P.luohan(3.7, nz + 1.25); P.qiaotou(3.7, nz + 0.42, 2.5);          // 静憩轩
    P.vase(3.05, 0.88, nz + 0.42, 0.46, B.F.blue); P.booksRow(4.15, 0.88, nz + 0.42, 0.7);
    E.deskSet(-3.9, nz + 1.55, 1.95); P.shelf(-6.05, nz + 0.62, 1.9);
    E.kang(6.15, nz + 1.5, 1.9, 1.7);
    for (const sx of [-1, 1]) {
      P.hangScreen(sx * 3.8, 2.95, nz + 0.42, 1.9, 1.15);
      E.chairPair(sx * 3.0, 1.95); E.chairPair(sx * 5.6, 1.95);
      H.sub(sx * (W / 2 - 0.62), 2.3, sx * -Math.PI / 2).P.shelf(0, 0, 2.2);
      P.lampStand(sx * 1.85, 0.55, 1.55);
      H.collide(sx * 4.3, 1.95, 2.9, 0.75); H.collide(sx * (W * 0.2375 + 1.25), -0.45, W * 0.2375, 0.4);
    }
    H.collide(3.7, nz + 1.1, 2.2, 1.15); H.collide(-4.4, nz + 1.3, 2.3, 1.2);
  }, { plaqueText: "漱芳斋", plaqueY: 3.62, plaqueZ: -0.12 })],
  ["b_jianfu", "漱芳斋戏台A", -80.2, -880, 9, 9, 0, 0.5, "stage", (B, P, E, W, D, nz, H) => {
    for (const sx of [-1, 1]) { P.lampStand(sx * (W / 2 - 0.55), 1.6, 1.5); P.chair(sx * (W / 2 - 0.75), 0.2, sx * -Math.PI / 2); }
  }],
  ["b_jianfu", "金昭玉粹A", -80.2, -919, 17, 8, 0, 0.5, "stage", (B, P, E, W, D, nz, H) => {
    for (const sx of [-1, 1]) { P.lampStand(sx * 5.6, 1.15, 1.55); E.chairPair(sx * 5.9, -0.5, 1.4);
      P.hangScreen(sx * 5.9, 2.9, nz + 0.42, 1.8, 1.1); }
  }],
  ["b_shouan", "英华殿A", -276.6, -896.55, 32.7, 18.2, 0, 0.9, "shrine", C((B, P, E, W, D, nz, H) => {
    // 三面7佛龛: 北3 + 东西各2 / 唐卡间挂 / 中央供案香炉蒲团
    B.box(B.F.carpet, 0, 0.02, nz + 6.4, 4.2, 0.035, 8.6);
    for (const nx of [-7.2, 0, 7.2]) E.niche(nx, nz + 0.9, 1.16);
    for (const sx of [-1, 1]) {
      for (const zz of [nz + 4.3, nz + 8.1]) H.sub(sx * (W / 2 - 1.0), zz, sx * -Math.PI / 2).E.niche(0, 0, 1.06);
      E.thangka(sx * 3.6, 2.85, nz + 0.32, 1.35, 1.95);
      H.sub(sx * (W / 2 - 0.35), nz + 6.2, sx * -Math.PI / 2).E.thangka(0, 2.8, 0, 1.3, 1.9);
      P.lampStand(sx * 3.4, nz + 4.7, 1.75);
      P.chair(sx * 10.8, 4.9, sx * -Math.PI / 2); P.chair(sx * 10.8, 6.6, sx * -Math.PI / 2);
      P.table(sx * 10.8, 5.75, 0.72, 0.5, 0.72); P.vase(sx * 10.8, 0.72, 5.75, 0.4, B.F.blue);
      H.collide(sx * (W / 2 - 1.0), nz + 6.2, 1.05, 4.6); H.collide(sx * 10.8, 5.75, 0.75, 1.6);
    }
    P.table(0, nz + 3.9, 3.5, 0.8, 0.9, B.F.red); P.wugong(0, 0.9, nz + 3.9, 3.5);
    P.censer(0, 0, nz + 5.6, 1.65);
    for (const zz of [nz + 7.1, nz + 8.5]) for (const cx of [-2.3, 0, 2.3]) E.cushion(cx, zz);
    E.chairPair(-6.4, 6.1); E.chairPair(6.4, 6.1);
    H.collide(0, nz + 1.5, 9.6, 1.6); H.collide(0, nz + 4.7, 1.95, 1.9);
  }, { plaqueY: 4.15 })],
  ["b_shouan", "英华殿东耳殿A", -256.5, -894, 8, 7, 0, 0.5, "shrine", (B, P, E, W, D, nz, H) => {
    for (const sx of [-1, 1]) H.sub(sx * (W / 2 - 0.32), nz + 1.9, sx * -Math.PI / 2).E.thangka(0, 2.35, 0, 1.05, 1.55);
    E.cushion(-0.85, nz + 3.15); E.cushion(0.85, nz + 3.15);
  }],
  ["b_shouan", "英华殿西耳殿A", -296.7, -894, 8, 7, 0, 0.5, "shrine", (B, P, E, W, D, nz, H) => {
    for (const sx of [-1, 1]) H.sub(sx * (W / 2 - 0.32), nz + 1.9, sx * -Math.PI / 2).E.thangka(0, 2.35, 0, 1.05, 1.55);
    E.cushion(-0.85, nz + 3.15); E.cushion(0.85, nz + 3.15);
  }],
  ["b_nansan", "箭亭A", 154.7, -485.45, 31.5, 17.6, 0, 0.9, "empty", C((B, P, E, W, D, nz, H) => {
    // 空敞大殿勿堆: 宝座屏风居中 / 卧碣西 / 龟趺碑东 / 余空
    B.box(B.F.carpet, 0, 0.02, nz + 5.2, 3.8, 0.035, 7.5);
    P.screen(0, nz + 0.55, 5.8, 2.95); P.throne(0, nz + 1.95, 1.12);
    E.stele(-5.6, nz + 2.7, true); E.stele(5.6, nz + 2.3, false);
    for (const sx of [-1, 1]) { P.lampStand(sx * 2.9, nz + 2.7, 1.7); P.couplet(sx * 3.35, 1.95, nz + 0.45, 2.3); }
    H.collide(0, nz + 1.9, 3.2, 1.7); H.collide(-5.6, nz + 2.7, 1.45, 0.95); H.collide(5.6, nz + 2.5, 1.0, 1.25);
  }, { plaqueY: 3.7 })],
  // ---- 次级A
  ["b_wenhua", "文渊阁A", 186.5, -273.85, 40.5, 17.9, 0, 0.5, "study", C((B, P, E, W, D, nz, H) => {
    // 逐层列架 (三排书架, 中留甬道) / 南厅宝座御榻书案
    for (let i = 0; i < 10; i++) P.shelf(-16.2 + i * 3.6, nz + 0.62, 3.3);
    for (const zz of [nz + 3.35, nz + 6.05]) for (const sx of [-1, 1])
      for (let i = 0; i < 4; i++) P.shelf(sx * (4.35 + i * 3.6), zz, 3.3);
    B.box(B.F.carpet, 0, 0.02, nz + 9.6, 4.0, 0.035, 8.6);
    P.screen(0, nz + 7.85, 5.6, 2.95); P.throne(0, nz + 9.25, 1.06);
    P.luohan(5.4, nz + 9.9); E.deskSet(-5.4, nz + 9.6, 2.1);          // 御榻 / 书案
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 2.8, nz + 10.1, 1.65); P.couplet(sx * 3.3, 1.95, nz + 7.6, 2.3);
      E.chairPair(sx * 8.8, nz + 11.6); E.chairPair(sx * 12.0, nz + 11.6);
      P.qiaotou(sx * 15.6, nz + 9.3, 2.4); P.vase(sx * 15.0, 0.88, nz + 9.3, 0.48, B.F.blue);
      H.sub(sx * (W / 2 - 0.62), nz + 11.4, sx * -Math.PI / 2).P.shelf(0, 0, 3.3);
      H.collide(sx * 9.75, nz + 4.7, 7.6, 1.95); H.collide(sx * 10.4, nz + 11.6, 3.3, 0.75);
    }
    H.collide(0, nz + 0.62, W / 2 - 0.4, 0.55); H.collide(0, nz + 8.9, 3.1, 1.6);
  }, { plaqueText: "文渊阁", plaqueY: 3.65 })],
  ["b_ningshou", "倦勤斋A", 252.6, -920.25, 31.5, 8.8, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => {
    // 通景画满北墙 / 东竹亭小戏台 / 西仙楼 / 宝座床
    B.box(B.F.wood, -2.2, 2.15, nz + 0.52, 19.5, 3.7, 0.08);
    P.face(B.F.tongjing, -2.2, 2.15, nz + 0.58, 19.1, 3.35);          // 通景画
    B.box(B.F.gilt, -2.2, 4.03, nz + 0.56, 19.5, 0.07, 0.1);
    E.xianlou(-W / 2 + 2.95, nz + 1.2, 0.98);                          // 西仙楼
    P.bed(-6.4, nz + 1.95, 2.2, 1.42);                                 // 宝座床
    P.throne(-1.6, nz + 1.75, 0.94);
    E.deskSet(3.1, nz + 1.95, 2.0); P.luohan(7.2, nz + 1.6);
    E.stage(W / 2 - 3.6, nz + 2.05, 5.7, 3.5);                         // 竹亭小戏台
    for (const sx of [-1, 1]) {                                        // 竹亭架: 竹柱+横梁+藤蔓
      const px = W / 2 - 3.6 + sx * 3.05;
      B.cyl(B.F.bamboo, px, 2.3, nz + 3.95, 0.055, 0.065, 4.6, 9);
      B.cyl(B.F.bamboo, px, 2.3, nz + 0.35, 0.055, 0.065, 4.6, 9);
      for (let i = 0; i < 5; i++) B.ell(B.F.pine, px + (i % 2 ? 0.16 : -0.16), 4.35 - i * 0.32, nz + 3.95, 0.2, 0.13, 0.16, 8, 6);
    }
    B.cyl(B.F.bamboo, W / 2 - 3.6, 4.62, nz + 3.95, 0.05, 0.05, 6.3, 9, 0, 0, Math.PI / 2);
    B.cyl(B.F.bamboo, W / 2 - 3.6, 4.62, nz + 0.35, 0.05, 0.05, 6.3, 9, 0, 0, Math.PI / 2);
    for (let i = 0; i < 7; i++) B.ell(B.F.pine, W / 2 - 6.4 + i * 0.95, 4.55, nz + 3.95, 0.34, 0.15, 0.2, 8, 6);
    B.box(B.F.carpet, -2.5, 0.02, 1.55, 9.5, 0.035, 2.1);
    E.chairPair(-9.6, 1.85); E.chairPair(-6.5, 1.85); E.chairPair(3.4, 1.85); E.chairPair(6.6, 1.85);
    P.lampStand(-3.9, 0.7, 1.55); P.lampStand(0.6, 0.7, 1.55);
    H.collide(-W / 2 + 2.95, nz + 1.6, 1.9, 1.7); H.collide(-4.2, nz + 1.9, 4.3, 1.35);
    H.collide(5.2, nz + 1.8, 3.2, 1.3); H.collide(W / 2 - 3.6, nz + 2.05, 3.1, 1.95);
    H.collide(-8.05, 1.85, 3.2, 0.75); H.collide(5.0, 1.85, 3.2, 0.75);
  }, { plaqueText: "倦勤斋", plaqueY: 4.42 })],
  ["b_ningshou", "符望阁A", 259.1, -891.25, 23.1, 22.5, 0, 0.5, "living", (B, P, E, W, D, nz, H) => {
    P.throne(0, nz + 4.9, 0.98); E.partition(0, 0.6, W * 0.9, 3.2, 2.5);
    for (const sx of [-1, 1]) { E.chairPair(sx * 4.2, 3.4); E.chairPair(sx * 7.3, 3.4);
      H.sub(sx * (W / 2 - 0.62), 5.6, sx * -Math.PI / 2).P.shelf(0, 0, 3.3);
      P.luohan(sx * 6.9, 7.6); P.lampStand(sx * 2.7, 1.9, 1.6); H.collide(sx * 5.75, 3.4, 3.2, 0.75); }
    E.deskSet(0, 7.9, 2.1); H.collide(0, 0.6, W * 0.45, 0.4);
  }],
  ["b_ningshou", "畅音阁A", 336.6, -772.15, 15.5, 14.7, Math.PI, 0.5, "stage", C((B, P, E, W, D, nz, H) => {
    // 三层戏台 (福禄寿) 北 / 看座南
    E.stage3(0, nz + 3.1, 9.8, 5.4);
    B.box(B.F.carpet, 0, 0.02, 3.1, 4.0, 0.035, 5.6);
    for (const zz of [2.5, 4.3]) for (const sx of [-1, 1]) E.chairPair(sx * 3.1, zz, 1.7);
    for (const sx of [-1, 1]) {
      H.sub(sx * (W / 2 - 0.35), 3.4, sx * -Math.PI / 2).P.hangScreen(0, 2.9, 0, 2.0, 1.2);
      P.lampStand(sx * 5.3, 1.2, 1.6); H.collide(sx * 3.1, 3.4, 1.85, 1.7);
    }
    H.collide(0, nz + 3.1, 5.15, 2.95);
  }, { noPlaque: true })],
  ["b_ningshou", "阅是楼A", 334.5, -796.75, 18.4, 10.2, 0, 0.5, "throne", (B, P, E, W, D, nz, H) => {
    for (const sx of [-1, 1]) { E.chairPair(sx * 4.7, 2.2); P.luohan(sx * 6.2, -0.6);
      H.sub(sx * (W / 2 - 0.62), 2.0, sx * -Math.PI / 2).P.shelf(0, 0, 2.6); H.collide(sx * 4.7, 2.2, 1.7, 0.75); }
  }],
  ["b_ningshou", "景祺阁A", 293.3, -903.45, 31, 11.2, 0, 0.5, "stage", (B, P, E, W, D, nz, H) => {
    for (const sx of [-1, 1]) { E.chairPair(sx * 8.6, 2.3); E.chairPair(sx * 11.7, 2.3);
      P.lampStand(sx * 7.0, 0.6, 1.6); P.qiaotou(sx * 11.9, nz + 1.0, 2.5);
      P.vase(sx * 11.3, 0.88, nz + 1.0, 0.48, B.F.blue); P.shelf(sx * 12.6, nz + 0.62, 2.6);
      H.collide(sx * 10.15, 2.3, 3.2, 0.75); }
  }],
  ["b_zhongzheng", "雨花阁A", -213.5, -730, 14, 14, 0, 0.5, "shrine", C((B, P, E, W, D, nz, H) => {
    // 坛城居中逐层 / 北龛唐卡 / 两壁唐卡列
    E.mandala(0, nz + 3.9, 1.12);
    for (const sx of [-1, 1]) {
      E.niche(sx * 4.05, nz + 0.85, 0.92);
      for (const zz of [nz + 2.6, nz + 5.9]) H.sub(sx * (W / 2 - 0.35), zz, sx * -Math.PI / 2).E.thangka(0, 2.6, 0, 1.25, 1.85);
      P.lampStand(sx * 3.5, 3.1, 1.65); H.collide(sx * 4.05, nz + 1.2, 1.25, 1.35);
    }
    E.thangka(0, 3.35, nz + 0.35, 1.55, 2.25);
    P.censer(0, 0, 3.3, 1.45); E.cushion(-1.25, 4.45); E.cushion(1.25, 4.45);
    B.box(B.F.carpet, 0, 0.02, 3.9, 3.6, 0.035, 3.4);
    H.collide(0, nz + 3.9, 2.85, 3.1);
  }, { noPlaque: true })],
  ["b_zhongzheng", "宝华殿A", -213.5, -775, 16, 10, 0, 0.5, "shrine", (B, P, E, W, D, nz, H) => {
    for (const sx of [-1, 1]) { E.thangka(sx * 2.15, 2.8, nz + 0.32, 1.2, 1.8);
      H.sub(sx * (W / 2 - 0.35), nz + 3.6, sx * -Math.PI / 2).E.thangka(0, 2.55, 0, 1.2, 1.8); }
    for (const cx of [-2.2, 0, 2.2]) E.cushion(cx, nz + 5.5);
  }],
  ["b_cining", "咸若馆A", -258.6, -514.45, 26.7, 20.6, 0, 0.5, "shrine", C((B, P, E, W, D, nz, H) => {
    // 佛龛列: 北5+东西各2 (单殿<8万面) / 唐卡间挂 / 中央供案香炉蒲团
    B.box(B.F.carpet, 0, 0.02, nz + 7.4, 4.2, 0.035, 10.5);
    for (const nx of [-8.8, -4.4, 0, 4.4, 8.8]) E.niche(nx, nz + 0.9, 1.1);
    for (const sx of [-1, 1]) {
      for (const zz of [nz + 5.2, nz + 10.6]) H.sub(sx * (W / 2 - 1.0), zz, sx * -Math.PI / 2).E.niche(0, 0, 1.02);
      for (const tx of [2.2, 6.6]) E.thangka(sx * tx, 2.9, nz + 0.32, 1.25, 1.85);
      for (const zz of [nz + 2.7, nz + 7.9, nz + 13.2]) H.sub(sx * (W / 2 - 0.35), zz, sx * -Math.PI / 2).E.thangka(0, 2.8, 0, 1.2, 1.8);
      P.lampStand(sx * 3.5, nz + 5.4, 1.75);
      P.chair(sx * 8.6, 6.3, sx * -Math.PI / 2); P.chair(sx * 8.6, 8.0, sx * -Math.PI / 2);
      P.table(sx * 8.6, 7.15, 0.72, 0.5, 0.72); P.vase(sx * 8.6, 0.72, 7.15, 0.4, B.F.blue);
      P.qiaotou(sx * 5.8, 7.6, 2.4); P.vase(sx * 5.2, 0.88, 7.6, 0.46, B.F.porc);
      H.collide(sx * (W / 2 - 1.0), nz + 8.0, 1.05, 5.6); H.collide(sx * 7.2, 7.3, 2.6, 1.5);
    }
    P.table(0, nz + 4.1, 3.5, 0.8, 0.9, B.F.red); P.wugong(0, 0.9, nz + 4.1, 3.5);
    P.censer(0, 0, nz + 5.9, 1.65);
    for (const zz of [nz + 7.5, nz + 8.9]) for (const cx of [-2.3, 0, 2.3]) E.cushion(cx, zz);
    H.collide(0, nz + 1.5, 10.6, 1.6); H.collide(0, nz + 5.0, 1.95, 1.9);
  }, { plaqueY: 4.1 })],
  ["b_cining", "宝相楼A", -237.3, -523.25, 29.7, 9.4, -Math.PI / 2, 0.5, "shrine", (B, P, E, W, D, nz, H) => {
    for (let i = 0; i < 6; i++) E.thangka(-W / 2 + 4.05 + i * 3.68, 2.85, nz + 0.32, 1.15, 1.75);
    for (const cx of [-4.4, 0, 4.4]) E.cushion(cx, nz + 4.6);
  }],
  ["b_cining", "吉云楼A", -280.1, -523.35, 29.7, 12, Math.PI / 2, 0.5, "shrine", (B, P, E, W, D, nz, H) => {
    for (let i = 0; i < 6; i++) E.thangka(-W / 2 + 4.05 + i * 3.68, 2.9, nz + 0.32, 1.1, 1.7);
    for (const cx of [-4.4, 0, 4.4]) { E.cushion(cx, nz + 5.6); E.cushion(cx, nz + 6.9); }
  }],
  ["b_junji", "军机处A", -88.6, -605.45, 16, 6, 0, 0.5, "office", C((B, P, E, W, D, nz, H) => {
    // 极简值房: 北墙长案三席+东书架+西炕, 不堆陈设
    for (const dx of [-3.6, 0, 3.6]) E.deskSet(dx, nz + 0.95, 2.2);
    P.shelf(W / 2 - 1.75, nz + 0.62, 3.1);
    E.kang(-W / 2 + 1.85, nz + 1.05, 3.3, 1.75);
    P.lampStand(1.85, nz + 2.15, 1.45); P.hangScreen(-3.6, 2.75, nz + 0.42, 1.8, 1.1);
    H.collide(0.6, nz + 1.15, 5.6, 1.05); H.collide(-W / 2 + 1.85, nz + 1.05, 1.75, 0.95);
  }, { plaqueY: 3.05 })],
  ["b_ningshou", "古华轩A", 253.9, -794.05, 14.3, 8.7, 0, 0.5, "living", (B, P, E, W, D, nz, H) => {
    E.partition(0, 0.7, W * 0.92, 3.1, 2.2); E.deskSet(-3.4, 1.55, 1.9); E.chairPair(3.6, 1.9);
    P.lampStand(0, 1.7, 1.55); H.collide(0, 0.7, W * 0.46, 0.4);
  }],
  ["b_ningshou", "延趣楼A", 242.9, -845.75, 14, 9.8, -Math.PI / 2, 0.5, "living", (B, P, E, W, D, nz, H) => {
    E.partition(0, 0.8, W * 0.92, 3.1, 2.2); E.kang(-3.2, 2.35, 4.2, 1.8); E.chairPair(3.5, 2.4);
    H.collide(0, 0.8, W * 0.46, 0.4);
  }],
  ["b_ningshou", "萃赏楼A", 260.7, -862.95, 20.5, 10.9, 0, 0.5, "living", (B, P, E, W, D, nz, H) => {
    E.partition(0, 0.5, W * 0.92, 3.15, 2.4);
    for (const sx of [-1, 1]) { E.chairPair(sx * 4.4, 2.2); P.luohan(sx * 7.1, 1.9);
      H.sub(sx * (W / 2 - 0.62), 2.3, sx * -Math.PI / 2).P.shelf(0, 0, 2.4); H.collide(sx * 5.7, 2.45, 3.4, 0.85); }
    E.deskSet(0, 2.3, 2.0); H.collide(0, 0.5, W * 0.46, 0.4);
  }],
  // ---- B级大殿 (档案复原) 批次3逐殿精细布局
  ["b_nanxun", "南薰殿B", -289.6, -90.95, 23.3, 13.4, 0, 0.9, "empty", C((B, P, E, W, D, nz, H) => {
    // 朱红五层木阁奉帝像居中 (黄云缎套/楠木匣) / 东后像 / 西柜册宝 / 卧碣
    B.box(B.F.carpet, 0, 0.02, nz + 5.4, 4.2, 0.035, 8.4);
    E.portraitTower(0, nz + 1.55, 1.18);                               // 帝像木阁
    E.portraitTower(6.6, nz + 1.4, 0.95);                              // 东后像
    E.cabinet(-6.3, nz + 0.72, 2.7, 2.3); E.cabinet(-9.5, nz + 0.72, 2.3, 2.3);  // 西柜册宝
    P.table(0, nz + 3.95, 3.6, 0.8, 0.9, B.F.red); P.wugong(0, 0.9, nz + 3.95, 3.6);
    B.box(B.F.huali, 2.35, 1.1, nz + 3.95, 0.78, 0.4, 0.52);           // 楠木匣 (供案侧)
    B.box(B.F.wood, 2.35, 1.34, nz + 3.95, 0.82, 0.08, 0.56);
    for (const sx of [-1, 1]) { P.lampStand(sx * 3.15, nz + 2.7, 1.7); P.couplet(sx * 3.75, 1.95, nz + 0.45, 2.3);
      H.sub(sx * (W / 2 - 0.62), 2.9, sx * -Math.PI / 2).P.shelf(0, 0, 3.0); }
    E.stele(-7.6, 1.15, true);                                         // 卧碣
    E.cushion(-1.15, nz + 5.6); E.cushion(1.15, nz + 5.6);
    gChairRows(E, W, [D / 2 - 1.7], H, 8.5);
    H.collide(0, nz + 2.0, 5.6, 1.85); H.collide(-7.9, nz + 0.8, 2.6, 0.75); H.collide(-7.6, 1.15, 1.45, 0.85);
  }, { noPlaque: true })],  // 木阁高逾匾位, 不挂匾免遮挡
  ["b_wenhua", "文华殿B", 186.4, -207.65, 30.8, 17, 0, 0.9, "throne", C((B, P, E, W, D, nz, H) => {
    // 经筵: 宝座+御案 / 讲案居中南向 / 讲官椅列 / 落地罩分间+南厅椅几
    B.box(B.F.carpet, 0, 0.02, nz + 6.4, 4.4, 0.035, 10.5);
    P.screen(0, nz + 0.55, 6.6, 3.15); P.throne(0, nz + 1.95, 1.3);
    P.table(0, nz + 3.8, 3.4, 0.9, 0.88, B.F.red);                     // 御案
    P.booksRow(-0.75, 0.88, nz + 3.8, 1.1); B.box(B.F.paper, 0.55, 0.9, nz + 3.85, 0.7, 0.02, 0.45);
    P.vase(1.35, 0.88, nz + 3.7, 0.44, B.F.blue);
    P.table(0, nz + 6.15, 2.7, 0.88, 0.86);                            // 讲案
    P.chair(0, nz + 7.2, Math.PI); P.booksRow(-0.4, 0.86, nz + 6.15, 1.0);
    B.box(B.F.paper, 0.62, 0.88, nz + 6.2, 0.6, 0.02, 0.42);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 3.25, nz + 2.6, 1.7); P.couplet(sx * 3.9, 1.95, nz + 0.45, 2.3);
      P.chair(sx * 3.5, nz + 5.35, sx * -Math.PI / 2); P.chair(sx * 3.5, nz + 6.95, sx * -Math.PI / 2);  // 讲官椅
      P.table(sx * 3.5, nz + 6.15, 0.72, 0.5, 0.72); P.vase(sx * 3.5, 0.72, nz + 6.15, 0.38, B.F.porc);
      P.shelf(sx * (W / 2 - 1.9), nz + 0.62, 3.1); P.hangScreen(sx * W * 0.31, 2.95, nz + 0.42, 1.9, 1.15);
      gPartitionZ(E, H, sx * W * 0.31, nz + 4.4, 8.6);
      E.deskSet(sx * 10.6, nz + 3.6, 2.0);
      H.collide(sx * 3.5, nz + 6.15, 0.75, 1.65); H.collide(sx * 10.6, nz + 3.75, 1.55, 1.15);
    }
    gChairRows(E, W, [D / 2 - 1.7, D / 2 - 4.35], H, 13.5);
    H.collide(0, nz + 2.3, 3.6, 2.35); H.collide(0, nz + 6.5, 1.7, 1.25);
  }, { plaqueText: "文华殿", plaqueY: 3.9 })],
  ["court", "体仁阁B", 108, -298.7, 26, 14, -Math.PI / 2, 0.9, "storage", C((B, P, E, W, D, nz, H) => {
    gStorage(B, P, E, W, D, nz, H, "silk");                            // 缎库木架143座示意列+南柜台缎匹
  }, { plaqueText: "体仁阁", plaqueY: 3.6 })],
  ["court", "弘义阁B", -107.75, -298.7, 26, 14, Math.PI / 2, 0.9, "storage", C((B, P, E, W, D, nz, H) => {
    gStorage(B, P, E, W, D, nz, H, "box");                             // 银库箱匣列
    E.scaleBeam(4.6, D / 2 - 2.6); H.collide(4.6, D / 2 - 2.6, 1.35, 0.85);
  }, { plaqueText: "弘义阁", plaqueY: 3.6 })],
  ["b_ningshou", "宁寿宫B", 294.5, -725.75, 48.8, 19.7, 0, 0.9, "living", C((B, P, E, W, D, nz, H) => {
    // 仿坤宁宫: 西大炕萨满神位跳神法器+迎门煮肉锅 / 明间宝座 / 东卧室仙楼
    B.box(B.F.carpet, 0, 0.02, nz + 7.2, 4.6, 0.035, 11.5);
    P.screen(0, nz + 0.6, 7.0, 3.25); P.throne(0, nz + 2.1, 1.32);
    P.table(0, nz + 4.05, 3.7, 0.82, 0.9, B.F.red); P.wugong(0, 0.9, nz + 4.05, 3.7);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 3.4, nz + 2.75, 1.75); P.couplet(sx * 4.15, 1.95, nz + 0.45, 2.3);
      gPartitionZ(E, H, sx * 13.2, nz + 5.4, 10.6);
      P.hangScreen(sx * 8.8, 3.0, nz + 0.42, 2.0, 1.2); P.shelf(sx * 11.2, nz + 0.62, 2.7);
      E.chairPair(sx * 6.2, nz + 6.6); E.chairPair(sx * 9.4, nz + 6.6);
      H.collide(sx * 7.8, nz + 6.6, 3.3, 0.75);
    }
    E.kang(-18.6, nz + 3.1, 8.6, 3.1);                                 // 西大炕
    E.shaman(-18.6, nz + 0.85);                                        // 萨满神位+法器
    E.cauldron(-14.9, nz + 7.6);                                       // 迎门煮肉锅
    P.luohan(-19.2, nz + 8.6); P.qiaotou(-19.2, nz + 6.9, 2.5);
    H.sub(-W / 2 + 0.62, nz + 11.6, Math.PI / 2).P.shelf(0, 0, 3.2);
    E.cushion(-16.9, nz + 5.9); E.cushion(-20.3, nz + 5.9);
    E.xianlou(18.7, nz + 1.45, 1.1);                                   // 东仙楼
    P.bed(15.6, nz + 5.6, 2.1, 1.35);                                  // 东卧室
    P.table(20.9, nz + 5.2, 1.3, 0.5, 0.82); B.box(B.F.bronze, 20.9, 1.25, nz + 5.08, 0.55, 0.7, 0.04);
    P.chair(20.9, nz + 5.95, Math.PI);
    P.luohan(18.7, nz + 8.8); P.qiaotou(18.7, nz + 7.1, 2.5);
    H.sub(W / 2 - 0.62, nz + 11.6, -Math.PI / 2).P.shelf(0, 0, 3.2);
    gChairRows(E, W, [D / 2 - 1.8, D / 2 - 4.6], H, 12.5);
    H.collide(0, nz + 2.4, 3.8, 2.4); H.collide(-18.6, nz + 2.2, 4.6, 2.3);
    H.collide(-14.9, nz + 7.6, 1.25, 1.0); H.collide(18.7, nz + 2.0, 2.4, 2.1);
    H.collide(17.6, nz + 6.2, 3.9, 1.9); H.collide(-18.6, nz + 8.0, 2.6, 1.6);
  }, { plaqueText: "宁寿宫", plaqueY: 4.0 })],
  ["b_qianqing_xiao", "弘德殿B", -37.5, -716, 13, 9, 0, 0.9, "study", C((B, P, E, W, D, nz, H) => {
    // 奉三无私匾下御座 / 太古心殿书架列 / 书案罗汉床椅几
    B.box(B.F.carpet, 0, 0.02, nz + 3.2, 3.4, 0.035, 4.6);
    P.screen(0, nz + 0.5, 4.6, 2.8); P.throne(0, nz + 1.7, 0.98);
    E.deskSet(0, nz + 3.85, 2.05);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 2.45, nz + 2.15, 1.6); P.couplet(sx * 2.85, 1.85, nz + 0.42, 2.15);
      H.sub(sx * (W / 2 - 0.62), nz + 1.7, sx * -Math.PI / 2).P.shelf(0, 0, 2.7);   // 书架列
      E.chairPair(sx * 2.85, D / 2 - 1.05, 1.45);
      H.collide(sx * 2.85, D / 2 - 1.05, 1.6, 0.7);
    }
    P.luohan(-3.15, nz + 3.6, Math.PI / 2);
    H.collide(0, nz + 1.85, 2.7, 1.85); H.collide(0, nz + 4.0, 1.55, 1.1); H.collide(-3.15, nz + 3.6, 0.75, 1.45);
  }, { plaqueText: "奉三无私", plaqueY: 3.5 })],
  // ---- 次级B (功能组加密, 治南半空敞)
  ["b_cining", "大佛堂B", -221.9, -647.75, 45.7, 16.2, 0, 0.5, "shrine", C((B, P, E, W, D, nz, H) => {
    gShrine(B, P, E, W, D, nz, H, { n: 7 });
    for (const sx of [-1, 1]) { P.luohan(sx * 15.8, D / 2 - 1.9); P.qiaotou(sx * 15.8, D / 2 - 3.3, 2.4);
      H.collide(sx * 15.8, D / 2 - 2.4, 1.7, 1.35); }
  }, { plaqueY: 3.9 })],
  ["b_cining", "慈荫楼B", -258.5, -534.75, 24.2, 11.8, 0, 0.5, "shrine", C((B, P, E, W, D, nz, H) => {
    E.scriptureWall(0, nz + 0.5, W - 2.4);                             // 通壁经龛
    E.niche(0, nz + 1.75, 1.05);
    for (const sx of [-1, 1]) { E.niche(sx * 6.8, nz + 1.6, 0.92);
      H.sub(sx * (W / 2 - 0.35), nz + 4.2, sx * -Math.PI / 2).E.thangka(0, 2.6, 0, 1.2, 1.8);
      P.lampStand(sx * 3.4, nz + 4.4, 1.7); }
    P.censer(0, 0, nz + 4.6, 1.45);
    for (const cx of [-2.3, 0, 2.3]) E.cushion(cx, nz + 5.8);
    gChairRows(E, W, [D / 2 - 1.7], H, 11.5);
    H.collide(0, nz + 1.7, W / 2 - 1.2, 1.7); H.collide(0, nz + 4.6, 0.85, 0.85);
  }, { plaqueY: 3.85 })],
  ["b_yushan", "御药房B", 352.5, -490, 26, 8.5, -Math.PI / 2, 0.5, "office", C((B, P, E, W, D, nz, H) => {
    // 百眼药柜满北墙 / 柜台 / 煎药器东西 / 南书架
    E.herbCabinet(0, nz + 0.5, Math.min(W - 1.2, 11.4));
    for (const sx of [-1, 1]) P.table(sx * 2.05, nz + 1.8, 2.7, 0.72, 0.88, B.F.huali);   // 柜台两段留明间中道
    P.booksRow(-1.7, 0.88, nz + 1.8, 1.2); B.box(B.F.paper, 0.4, 0.9, nz + 1.85, 0.65, 0.02, 0.42);
    P.vase(2.25, 0.88, nz + 1.72, 0.4, B.F.blue);
    E.herbTools(-4.7, 0.55); E.herbTools(4.7, 0.55);                   // 煎药器
    for (const sx of [-1, 1]) { E.stool(sx * 1.8, D / 2 - 0.75);
      H.sub(sx * 4.55, D / 2 - 0.55, Math.PI).P.shelf(0, 0, 2.5); }
    H.collide(0, nz + 0.5, 5.9, 0.55);
    for (const sx of [-1, 1]) { H.collide(sx * 2.05, nz + 1.8, 1.35, 0.55); H.collide(sx * 4.7, 0.55, 1.35, 0.8); }
  }, { plaqueText: "御药房", plaqueY: 3.3 })],
  ["b_nanshufang", "上书房B", 36, -627.3, 30, 7.4, Math.PI, 0.5, "study", C((B, P, E, W, D, nz, H) => {
    gStudy(B, P, E, W, D, nz, H); E.scrollRack(-W / 2 + 1.6, nz + 2.2);
  }, { plaqueText: "上书房", plaqueY: 3.3 })],
  ["b_jianfu", "延春阁B", -216, -892.15, 23.5, 24.3, 0, 0.5, "storage", C((B, P, E, W, D, nz, H) => {
    gStorage(B, P, E, W, D, nz, H, "box");                             // 柜架藏珍宝 (南北架列+中厅)
  }, { plaqueY: 3.7 })],
  ["b_neige", "内阁大堂B", 160, -90, 16, 10, 0, 0.5, "office", C((B, P, E, W, D, nz, H) => {
    gOffice(B, P, E, W, D, nz, H);
    P.table(0, 1.15, 4.4, 1.0, 0.85);                                  // 大堂长案
    P.booksRow(-1.2, 0.85, 1.15, 1.4); B.box(B.F.paper, 0.7, 0.87, 1.2, 0.8, 0.02, 0.5);
    for (const sx of [-1, 1]) { P.chair(sx * 1.5, 2.25, Math.PI); P.chair(sx * 1.5, 0.05, 0); }
    H.collide(0, 1.15, 2.4, 0.95);
  }, { plaqueY: 3.45 })],
  ["b_yushan", "御茶膳房西排B", 200, -475, 60, 7, Math.PI / 2, 0.5, "office", C((B, P, E, W, D, nz, H) => gRow(B, P, E, W, D, nz, H, "stove"), { plaqueY: 3.15 })],
  ["b_yushan", "御茶膳房东排B", 224, -475, 60, 7, -Math.PI / 2, 0.5, "office", C((B, P, E, W, D, nz, H) => gRow(B, P, E, W, D, nz, H, "stove"), { plaqueY: 3.15 })],
  ["b_cining", "含清斋B", -238.6, -489.05, 11.4, 5.9, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueY: 3.15 })],
  ["b_cining", "延寿堂B", -280.3, -489.75, 11, 6, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueY: 3.15 })],
  ["b_ningshou", "遂初堂B", 253.1, -828.75, 17.1, 10.1, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gLiving(B, P, E, W, D, nz, H, { kang: true }), { plaqueY: 3.45 })],
  ["b_wenhua", "主敬殿B", 186.4, -239.65, 26, 12, 0, 0.5, "throne", C((B, P, E, W, D, nz, H) => gThrone(B, P, E, W, D, nz, H), { plaqueY: 3.6 })],
  ["b_wenhua", "本仁殿B", 212.2, -182.45, 26.7, 10.3, -Math.PI / 2, 0.5, "study", C((B, P, E, W, D, nz, H) => gStudy(B, P, E, W, D, nz, H), { plaqueY: 3.45 })],
  ["b_wenhua", "集义殿B", 159.6, -183.15, 26.6, 11.6, Math.PI / 2, 0.5, "study", C((B, P, E, W, D, nz, H) => gStudy(B, P, E, W, D, nz, H), { plaqueY: 3.45 })],
  ["b_ningshou", "寻沿书屋B", 334.5, -830.35, 17.6, 10.7, 0, 0.5, "study", C((B, P, E, W, D, nz, H) => gStudy(B, P, E, W, D, nz, H), { plaqueY: 3.45 })],
  ["b_ningshou", "庆寿堂B", 334.8, -846.25, 17, 9.8, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gLiving(B, P, E, W, D, nz, H), { plaqueY: 3.45 })],
  ["b_ningshou", "景福宫B", 338.5, -898.85, 19.7, 19.7, 0, 0.5, "throne", C((B, P, E, W, D, nz, H) => {
    gThrone(B, P, E, W, D, nz, H);
    E.deskSet(-5.6, D / 2 - 4.5, 2.0); P.luohan(5.7, D / 2 - 4.4);
    H.collide(-5.6, D / 2 - 4.35, 1.55, 1.1); H.collide(5.7, D / 2 - 4.4, 1.6, 0.85);
  }, { plaqueY: 3.7 })],
  ["b_ningshou", "梵华楼B", 334, -917.7, 25.8, 8.6, 0, 0.5, "shrine", C((B, P, E, W, D, nz, H) => gShrine(B, P, E, W, D, nz, H, { n: 5 }), { plaqueY: 3.55 })],
  ["b_ningshou", "佛日楼B", 319.8, -919.95, 11.5, 8.9, 0, 0.5, "shrine", C((B, P, E, W, D, nz, H) => gShrine(B, P, E, W, D, nz, H, { n: 3 }), { plaqueY: 3.4 })],
  ["b_zhongzheng", "梵宗楼B", -237, -746, 10, 7, 0, 0.5, "shrine", C((B, P, E, W, D, nz, H) => gShrine(B, P, E, W, D, nz, H, { n: 1 }), { plaqueY: 3.3 })],
  ["b_zhongzheng", "雨花阁东配楼B", -197.5, -730, 12, 6, -Math.PI / 2, 0.5, "shrine", C((B, P, E, W, D, nz, H) => gShrine(B, P, E, W, D, nz, H, { n: 1 }), { plaqueY: 3.2 })],
  ["b_zhongzheng", "雨花阁西配楼B", -229.5, -730, 12, 6, Math.PI / 2, 0.5, "shrine", C((B, P, E, W, D, nz, H) => gShrine(B, P, E, W, D, nz, H, { n: 1 }), { plaqueY: 3.2 })],
  // ---- C级 (功能示意形制真实, 不编造原状) 批次3逐殿/功能组加密
  ["b_wuying", "武英殿C", -219.5, -207.45, 31.8, 16.8, 0, 0.9, "office", C((B, P, E, W, D, nz, H) => {
    // 修书处书局 (非宝座朝殿): 北列书架+修书案列+南函套架+书画架
    for (let i = 0; i < 7; i++) P.shelf(-10.8 + i * 3.6, nz + 0.62, 3.3);
    H.collide(0, nz + 0.62, 12.6, 0.55);
    for (const sx of [-1, 1]) {
      for (const dx of [3.8, 7.7, 11.6]) E.deskSet(sx * dx, nz + 3.5, 2.05);
      E.scrollRack(sx * 13.4, nz + 3.5); P.lampStand(sx * 1.9, nz + 3.4, 1.6);
      gPartitionZ(E, H, sx * W * 0.34, nz + 3.6, 6.4);
      H.collide(sx * 7.7, nz + 3.65, 5.9, 1.1);
    }
    gChairRows(E, W, [nz + 6.6], H, 11.5);
    H.sub(0, D / 2 - 0.95, Math.PI).E.racks(0, 0, W * 0.86, 1, "book");   // 南函套架列
    H.collide(0, D / 2 - 0.95, W * 0.43, 0.55);
  }, { plaqueText: "武英殿", plaqueY: 3.85 })],
  ["b_wuying", "敬思殿C", -219.5, -241.25, 28, 12, 0, 0.5, "storage", C((B, P, E, W, D, nz, H) => gStorage(B, P, E, W, D, nz, H, "book"), { plaqueY: 3.5 })],
  ["b_wuying", "凝道殿C", -192.2, -177.95, 27.4, 12.3, -Math.PI / 2, 0.5, "office", C((B, P, E, W, D, nz, H) => gOffice(B, P, E, W, D, nz, H), { plaqueY: 3.5 })],
  ["b_wuying", "焕章殿C", -250.6, -177.75, 26.7, 10.2, Math.PI / 2, 0.5, "office", C((B, P, E, W, D, nz, H) => gStudy(B, P, E, W, D, nz, H), { plaqueY: 3.5 })],
  ["b_wuying", "浴德堂C", -246, -229.45, 12.7, 8.2, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => {
    P.screen(0, nz + 0.5, 4.8, 2.8); E.bathPool(0, nz + 2.7);           // 浴池示意
    P.luohan(3.55, nz + 1.35, -Math.PI / 2);
    P.table(-3.7, nz + 0.85, 1.3, 0.5, 0.82); B.box(B.F.bronze, -3.7, 1.25, nz + 0.73, 0.55, 0.7, 0.04);
    P.chair(-3.7, nz + 1.65, Math.PI);
    for (const sx of [-1, 1]) { P.lampStand(sx * 2.7, nz + 4.6, 1.55); E.chairPair(sx * 2.85, D / 2 - 1.05, 1.45);
      H.collide(sx * 2.85, D / 2 - 1.05, 1.6, 0.7); }
    H.collide(0, nz + 2.9, 2.15, 1.75); H.collide(3.55, nz + 1.35, 0.8, 1.45);
  }, { plaqueY: 3.35 })],
  ["b_shouan", "寿安宫C", -276.9, -792.25, 27.3, 18.1, 0, 0.9, "living", C((B, P, E, W, D, nz, H) => {
    // 正殿宝座 / 东佛堂 / 西卧室 / 南厅椅几 (功能示意)
    B.box(B.F.carpet, 0, 0.02, nz + 6.6, 4.4, 0.035, 10);
    P.screen(0, nz + 0.6, 6.4, 3.15); P.throne(0, nz + 2.05, 1.24);
    P.table(0, nz + 3.95, 3.5, 0.8, 0.9, B.F.red); P.wugong(0, 0.9, nz + 3.95, 3.5);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * 3.15, nz + 2.7, 1.7); P.couplet(sx * 3.9, 1.95, nz + 0.45, 2.3);
      gPartitionZ(E, H, sx * 6.4, nz + 4.6, 9.0);
      P.shelf(sx * 11.0, nz + 0.62, 2.6); P.hangScreen(sx * 9.2, 2.95, nz + 0.42, 1.9, 1.15);
    }
    E.niche(9.0, nz + 2.6, 1.0); P.censer(9.0, 0, nz + 5.2, 1.25); E.cushion(9.0, nz + 6.3);   // 东佛堂
    P.bed(-9.0, nz + 2.9, 2.1, 1.35);                                  // 西卧室
    P.table(-11.2, nz + 5.6, 1.3, 0.5, 0.82); B.box(B.F.bronze, -11.2, 1.25, nz + 5.48, 0.55, 0.7, 0.04);
    P.chair(-11.2, nz + 6.35, Math.PI); P.luohan(-8.2, nz + 6.4);
    gChairRows(E, W, [D / 2 - 1.8, D / 2 - 4.6], H, 12.5);
    H.collide(0, nz + 2.35, 3.7, 2.35); H.collide(9.0, nz + 3.4, 1.7, 2.2); H.collide(-9.3, nz + 4.4, 2.9, 2.6);
  }, { plaqueText: "长乐春晖", plaqueY: 3.9 })],
  ["b_shouan", "萱寿堂C", -276.9, -837.21, 27.3, 9.64, 0, 0.5, "bedroom", C((B, P, E, W, D, nz, H) => gBedroom(B, P, E, W, D, nz, H, { kang: true }), { plaqueY: 3.45 })],
  ["b_shouan", "春禧殿C", -276.9, -776.2, 20, 6.4, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueY: 3.3 })],
  ["b_zhongzheng", "中正殿C", -213.5, -794.5, 20, 12, 0, 0.9, "shrine", C((B, P, E, W, D, nz, H) => gShrine(B, P, E, W, D, nz, H, { n: 5 }), { plaqueText: "中正殿", plaqueY: 3.75 })],
  ["b_zhongzheng", "中正殿东配殿C", -194, -791, 10, 6, -Math.PI / 2, 0.5, "shrine", C((B, P, E, W, D, nz, H) => gShrine(B, P, E, W, D, nz, H, { n: 1 }), { plaqueY: 3.2 })],
  ["b_zhongzheng", "中正殿西配殿C", -233, -791, 10, 6, Math.PI / 2, 0.5, "shrine", C((B, P, E, W, D, nz, H) => gShrine(B, P, E, W, D, nz, H, { n: 1 }), { plaqueY: 3.2 })],
  ["b_nansan", "南三所西前C", 251.8, -445.65, 15.4, 10.6, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gLiving(B, P, E, W, D, nz, H, { kang: true }), { plaqueY: 3.4 })],
  ["b_nansan", "南三所西后C", 251.8, -475.55, 19, 10.3, 0, 0.5, "bedroom", C((B, P, E, W, D, nz, H) => gBedroom(B, P, E, W, D, nz, H), { plaqueY: 3.4 })],
  ["b_nansan", "南三所中前C", 285.4, -445.65, 15.4, 10.6, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gLiving(B, P, E, W, D, nz, H), { plaqueY: 3.4 })],
  ["b_nansan", "撷芳殿C", 285.1, -475.55, 19, 10.3, 0, 0.5, "bedroom", C((B, P, E, W, D, nz, H) => gBedroom(B, P, E, W, D, nz, H, { kang: true }), { plaqueText: "撷芳殿", plaqueY: 3.4 })],
  ["b_nansan", "南三所东前C", 317.4, -445.65, 15.4, 10.6, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gLiving(B, P, E, W, D, nz, H, { kang: true }), { plaqueY: 3.4 })],
  ["b_nansan", "南三所东后C", 317, -475.55, 19, 10.3, 0, 0.5, "bedroom", C((B, P, E, W, D, nz, H) => gBedroom(B, P, E, W, D, nz, H), { plaqueY: 3.4 })],
  ["b_nanshufang", "南书房C", -36, -627.3, 30, 7.4, Math.PI, 0.5, "study", C((B, P, E, W, D, nz, H) => {
    gStudy(B, P, E, W, D, nz, H); E.scrollRack(W / 2 - 1.6, nz + 2.2);
  }, { plaqueText: "南书房", plaqueY: 3.3 })],
  ["b_yushan", "太医院值房C", 352.5, -458, 26, 8.5, -Math.PI / 2, 0.5, "office", C((B, P, E, W, D, nz, H) => {
    E.herbCabinet(-2.2, nz + 0.5, 8.2);                                // 百眼药柜
    E.deskSet(4.9, nz + 1.15, 1.95);                                   // 值房书案
    for (const sx of [-1, 1]) P.table(sx * 2.05, nz + 1.8, 2.7, 0.72, 0.88, B.F.huali);   // 柜台两段留明间中道
    P.booksRow(-3.2, 0.88, nz + 1.8, 1.1); P.vase(-0.6, 0.88, nz + 1.72, 0.4, B.F.blue);
    E.herbTools(-4.9, 0.6); E.stool(-3.4, D / 2 - 0.75); E.stool(3.4, D / 2 - 0.75);
    H.sub(4.9, D / 2 - 0.55, Math.PI).P.shelf(0, 0, 2.5);
    H.collide(-2.2, nz + 0.5, 4.3, 0.55); for (const sx of [-1, 1]) H.collide(sx * 2.05, nz + 1.8, 1.35, 0.55);
    H.collide(4.9, nz + 1.3, 1.5, 1.1); H.collide(-4.9, 0.6, 1.35, 0.8);
  }, { plaqueY: 3.3 })],
  ["b_neiwu", "内务府大堂C", -210, -338, 20, 10, 0, 0.5, "office", C((B, P, E, W, D, nz, H) => {
    gOffice(B, P, E, W, D, nz, H);
    P.table(0, 0.9, 4.4, 1.0, 0.85); P.booksRow(-1.2, 0.85, 0.9, 1.4);
    for (const sx of [-1, 1]) { P.chair(sx * 1.5, 2.0, Math.PI); P.chair(sx * 1.5, -0.2, 0); }
    H.collide(0, 0.9, 2.4, 0.95);
  }, { plaqueY: 3.45 })],
  ["b_neiwu", "内务府后排C", -210, -378, 40, 7, 0, 0.5, "office", C((B, P, E, W, D, nz, H) => gRow(B, P, E, W, D, nz, H, "officeRow"), { plaqueY: 3.15 })],
  ["b_neiwu", "内务府西排C", -241, -350, 30, 6, Math.PI / 2, 0.5, "storage", C((B, P, E, W, D, nz, H) => gStorage(B, P, E, W, D, nz, H, "box"), { plaqueY: 3.15 })],
  ["b_neiwu", "内务府东排C", -179, -350, 30, 6, -Math.PI / 2, 0.5, "storage", C((B, P, E, W, D, nz, H) => gStorage(B, P, E, W, D, nz, H, "box"), { plaqueY: 3.15 })],
  ["b_neige", "内阁东厢C", 173.5, -78, 12, 6, -Math.PI / 2, 0.5, "office", C((B, P, E, W, D, nz, H) => gRow(B, P, E, W, D, nz, H, "officeRow"), { plaqueY: 3.15 })],
  ["b_neige", "内阁西厢C", 146.5, -78, 12, 6, Math.PI / 2, 0.5, "office", C((B, P, E, W, D, nz, H) => gRow(B, P, E, W, D, nz, H, "officeRow"), { plaqueY: 3.15 })],
  ["b_nanku", "南库C", 312, -30.5, 56, 8, Math.PI, 0.5, "storage", C((B, P, E, W, D, nz, H) => gStorage(B, P, E, W, D, nz, H, "box"), { plaqueY: 3.3 })],
  ["b_qiandong", "如意馆后殿C", 83.7, -908.25, 18.9, 7.2, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueText: "如意馆", plaqueY: 3.25 })],
  ["b_qiandong", "寿药房后殿C", 112.2, -908.25, 18.9, 7.2, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H, { bed: true }), { plaqueText: "寿药房", plaqueY: 3.25 })],
  ["b_qiandong", "敬事房后殿C", 142.2, -908.25, 18.9, 7.2, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueText: "敬事房", plaqueY: 3.25 })],
  ["b_qiandong", "四执库后殿C", 170.8, -908.25, 18.9, 7.2, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H, { bed: true }), { plaqueText: "四执库", plaqueY: 3.25 })],
  ["b_qiandong", "古董房后殿C", 199.5, -908.25, 18.9, 7.2, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueText: "古董房", plaqueY: 3.25 })],
  ["b_qiandong", "如意馆前殿C", 83.7, -886, 16, 7, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueY: 3.25 })],
  ["b_qiandong", "寿药房前殿C", 112.2, -886, 16, 7, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueY: 3.25 })],
  ["b_qiandong", "敬事房前殿C", 142.2, -886, 16, 7, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueY: 3.25 })],
  ["b_qiandong", "四执库前殿C", 170.8, -886, 16, 7, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueY: 3.25 })],
  ["b_qiandong", "古董房前殿C", 199.5, -886, 16, 7, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gNarrowLiving(B, P, E, W, D, nz, H), { plaqueY: 3.25 })],
  ["b_qianqing_xiao", "坤宁西暖殿C", -31, -800, 9, 7, 0, 0.5, "bedroom", C((B, P, E, W, D, nz, H) => {
    P.bed(-1.45, nz + 1.2, 1.95, 1.28);
    P.table(1.85, nz + 0.75, 1.25, 0.5, 0.82); B.box(B.F.bronze, 1.85, 1.25, nz + 0.63, 0.52, 0.68, 0.04);
    P.chair(1.85, nz + 1.55, Math.PI); P.lampStand(0.15, nz + 2.3, 1.5);
    H.sub(W / 2 - 0.62, 0.9, -Math.PI / 2).P.shelf(0, 0, 2.1);
    E.chairPair(-0.9, D / 2 - 0.95, 1.35);
    H.collide(-1.45, nz + 1.2, 1.35, 1.0); H.collide(1.85, nz + 1.05, 1.0, 0.95); H.collide(-0.9, D / 2 - 0.95, 1.45, 0.65);
  }, { plaqueY: 3.2 })],
  ["b_qianqing_xiao", "坤宁东暖殿C", 31, -800, 9, 7, 0, 0.5, "bedroom", C((B, P, E, W, D, nz, H) => {
    E.kang(1.35, nz + 1.35, 3.1, 1.95);
    P.luohan(-1.7, nz + 1.05); P.qiaotou(-1.7, nz + 0.35, 2.0); P.vase(-2.15, 0.88, nz + 0.35, 0.42, B.F.blue);
    P.lampStand(0.1, nz + 2.5, 1.5);
    H.sub(-W / 2 + 0.62, 0.9, Math.PI / 2).P.shelf(0, 0, 2.1);
    E.chairPair(0.9, D / 2 - 0.95, 1.35);
    H.collide(1.35, nz + 1.35, 1.7, 1.1); H.collide(-1.7, nz + 0.95, 1.45, 0.85); H.collide(0.9, D / 2 - 0.95, 1.45, 0.65);
  }, { plaqueY: 3.2 })],
  ["b_cining", "慈宁后院西房C", -199.2, -683.15, 14.4, 11.3, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gLiving(B, P, E, W, D, nz, H, { kang: true }), { plaqueY: 3.35 })],
  ["b_cining", "慈宁后院中房C", -223.1, -683.15, 14.4, 11.3, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gBedroom(B, P, E, W, D, nz, H), { plaqueY: 3.35 })],
  ["b_cining", "慈宁后院东房C", -245.9, -683.15, 12.6, 11.3, 0, 0.5, "living", C((B, P, E, W, D, nz, H) => gLiving(B, P, E, W, D, nz, H), { plaqueY: 3.35 })],
];

// ---- 2026-12-28 平面图补房陈设: 新增建筑全部配陈设, 无专名 noPlaque 不编造匾文
const NP = Math.PI, EP = Math.PI / 2;
HALLS.push(...[
  ["b_wenhua","治牲所C",231.5,-169,19,9,NP,"office",null],["b_wenhua","传心殿C",231.5,-210,19,10,0,"shrine",null],
  ["b_wenhua","祝版房C",225.5,-229,9,7,0,"storage","book"],["b_wenhua","神厨C",237.5,-229,9,7,0,"office","stove"],
  ["b_wenhua","传心殿值房C",231.5,-248,19,8,0,"office",null],["b_wenhua","大庖井亭C",240.5,-193,3.6,3.6,0,"shrine",null],
  ["b_wuying","武英北廊北C",-220,-290,64,6,0,"office",null],["b_wuying","武英北廊南C",-220,-274,64,6,0,"office",null],
  ["b_wuying","武英北连西C",-250,-282,10,5,EP,"living",null],["b_wuying","武英北连东C",-190,-282,10,5,-EP,"living",null],
  ["b_cining","慈宁东列南C",-167.5,-586,16,9,0,"living",null],["b_cining","慈宁东列中南C",-167.5,-611,16,9,0,"living",null],
  ["b_cining","慈宁东列中北C",-167.5,-638,16,9,0,"living",null],["b_cining","慈宁东列北C",-167.5,-675,16,9,0,"living",null],
  ["b_zhaiyu","斋宫后东配C",108.6,-695,11.2,7,-EP,"living",null],["b_zhaiyu","斋宫后西配C",77.6,-695,11.2,7,EP,"living",null],
  ["b_jianfu","重华中殿C",-118.9,-889,20,8,0,"living",null],["b_jianfu","重华前殿C",-118.9,-875.5,20,8,0,"living",null],
  ["b_jianfu","重华西配北C",-138.5,-889,11,6,EP,"living",null],["b_jianfu","重华东配北C",-99.3,-889,11,6,-EP,"living",null],
  ["b_jianfu","重华西配南C",-138.5,-875.5,11,6,EP,"living",null],["b_jianfu","重华东配南C",-99.3,-875.5,11,6,-EP,"living",null],
  ["b_jianfu","延春北西C",-231,-915.5,15,7,0,"living",null],["b_jianfu","延春北东C",-201,-915.5,15,7,0,"living",null],
  ["b_jianfu","延春东配北C",-188,-898,12,7,-EP,"living",null],["b_jianfu","延春东配南C",-188,-884,12,7,-EP,"living",null],
  ["b_jianfu","建福西南轩C",-233,-852,16,8,0,"living",null],["b_jianfu","建福东南北C",-190,-855,10,6,-EP,"living",null],
  ["b_jianfu","建福东南南C",-190,-838,10,6,-EP,"living",null],["b_jianfu","建福中亭C",-216,-862,6,6,0,"living",null],
  ["b_jianfu","建福东亭C",-198,-866,5,5,0,"living",null],
  ["b_jianfu","漱芳西配C",-88.2,-888.5,8,4.6,EP,"living",null],["b_jianfu","漱芳东配C",-72.2,-888.5,8,4.6,-EP,"living",null],
  ["b_jianfu","漱芳西南房C",-87,-871,8,6,NP,"living",null],["b_jianfu","漱芳东南房C",-73.4,-871,8,6,NP,"living",null],
  ["b_neiwu","造办西列南C",-203,-486,16,7,0,"office","work"],["b_neiwu","造办西列中南C",-203,-500,16,7,0,"office","work2"],
  ["b_neiwu","造办西列中北C",-203,-514,16,7,0,"office","work"],["b_neiwu","造办西北院C",-203,-532,16,8,0,"office","officeRow"],
  ["b_neiwu","造办东纵排C",-173,-507,28,6,-EP,"office","work2"],["b_neiwu","造办东北院C",-173,-532,18,8,0,"office","officeRow"],
  ["b_neiwu","造办东南房C",-173,-486,18,6,0,"office","work"],
  ["b_neiwu","内务南西C",-232,-316,16,6,0,"office",null],["b_neiwu","内务南东C",-188,-316,16,6,0,"office",null],
  ["b_neiwu","内务北西C",-232,-394,16,6,0,"storage","box"],["b_neiwu","内务北东C",-188,-394,16,6,0,"storage","box"],
  ["b_neiwu","内务西院长南C",-282,-380,40,7,0,"office",null],["b_neiwu","内务西院长北C",-282,-396,40,7,0,"storage","box"],
  ["b_neiwu","内务西院纵C",-302,-348,28,6,EP,"office",null],["b_neiwu","内务西院南厅C",-282,-316,18,6,0,"living",null],
  ["b_yushan","御茶膳房南排C",206,-435,20,7,NP,"office","stove"],
  ["b_nanxun","南薰香亭C",-289.6,-72,7,7,0,"shrine",null],
  ["b_nanxun","南薰东长西C",-223,-68,54,6,0,"storage","box"],["b_nanxun","南薰东长东C",-167,-68,54,6,0,"storage","box"],
  ["b_nanxun","南薰折南C",-143,-48,34,6,-EP,"storage","box"],
  ["b_nanxun","南薰南长西C",-253,-38,54,7,0,"storage","box"],["b_nanxun","南薰南长东C",-197,-38,54,7,0,"storage","box"],
  ["b_neige","满本堂C",146.5,-60,12,6,0,"office",null],["b_neige","汉本堂C",173.5,-60,12,6,0,"office",null],
  ["b_neige","红本库C",208,-96,30,12,NP,"storage","book"],["b_neige","实录库C",242,-96,30,12,NP,"storage","book"],
  ["b_neige","户部内库C",225,-52,64,10,NP,"storage","box"],
  ["b_xuanqiong","玄穹南排西C",186.5,-809.5,13,5,NP,"office",null],["b_xuanqiong","玄穹南排东C",205.5,-809.5,13,5,NP,"office",null],
  ["b_xuanqiong","玄穹北排C",196,-858,24,7,0,"office",null],
  ["b_nanku","南库东排C",363,-82,30,8,-EP,"storage","box"],["b_nanku","南库随门房C",312,-58,36,7,0,"office",null],
  ["b_ningshou","皇极西庑南C",261.8,-651.25,35.5,6.5,EP,"office",null],["b_ningshou","皇极西庑中C",261.8,-683.15,17.7,6.5,EP,"office",null],
  ["b_ningshou","皇极西庑北C",261.8,-710.1,26.8,6.5,EP,"office",null],
  ["b_ningshou","皇极东庑南C",324.2,-651.25,35.5,6.5,-EP,"office",null],["b_ningshou","皇极东庑中C",324.2,-683.15,17.7,6.5,-EP,"office",null],
  ["b_ningshou","皇极东庑北C",324.2,-710.1,26.8,6.5,-EP,"office",null],
  ["b_ningshou","养性西配C",278.55,-773.5,13,6,EP,"living",null],["b_ningshou","养性东配C",311.45,-773.5,13,6,-EP,"living",null],
  ["b_ningshou","乐寿西廊C",278.8,-817.5,18,6.5,EP,"living",null],["b_ningshou","乐寿东廊C",311.2,-817.5,18,6.5,-EP,"living",null],
  ["b_ningshou","景祺东敞厅C",311.9,-903.2,10.5,5.2,-EP,"living",null],["b_ningshou","怀远堂C",293.3,-918,20,7,0,"living",null],
  ["b_ningshou","东路西排南C",318.8,-783,34,6.5,EP,"office",null],["b_ningshou","东路西排中南C",318.8,-816.5,21,6.5,EP,"office",null],
  ["b_ningshou","东路西排中北C",318.8,-842.5,19,6.5,EP,"office",null],["b_ningshou","东路西排北C",318.8,-872,28,6.5,EP,"office",null],
  ["b_ningshou","东路东排南C",350.2,-783,34,6.5,-EP,"office",null],["b_ningshou","东路东排中C",350.2,-829,46,6.5,-EP,"office",null],
  ["b_ningshou","东路东排北C",350.2,-872,28,6.5,-EP,"office",null],
  ["b_ningshou","扮戏楼C",336.6,-755,17.6,9,NP,"living",null],
  ["b_ningshou","宁寿西群房C",237,-595,60,6.5,EP,"office",null],["b_ningshou","宁寿东群房C",350.2,-595,60,6.5,-EP,"office",null],
].map(([area, name, cx, cz, w, d, rot, type, sig]) => {
  const named = /^(治牲所|传心殿|祝版房|神厨|满本堂|汉本堂|红本库|实录库|户部内库|扮戏楼|怀远堂|南库东排|御茶膳房南排)/.test(name);
  const fn = sig ? (B, P, E, W, D, nz, H) => (type === "storage" ? gStorage(B, P, E, W, D, nz, H, sig) : gRow(B, P, E, W, D, nz, H, sig)) : null;
  return [area, name, cx, cz, w, d, rot, 0.5, type, fn ? C(fn, named ? {} : { noPlaque: true }) : C((B, P, E, W, D, nz, H) => {
    if (type === "living") (W < 13 ? gNarrowLiving : gLiving)(B, P, E, W, D, nz, H);
    else if (type === "shrine") gShrine(B, P, E, W, D, nz, H, { n: 1 });
    else gOffice(B, P, E, W, D, nz, H);
  }, named ? {} : { noPlaque: true })];
}));
export function furnishArea(K, cols, id) {
  const groups = [];
  for (const [area, name, cx, cz, w, d, rot, fy, type, sig] of HALLS)
    if (area === id) {
      const r = Math.hypot(w, d) / 2 + 28;   // 进院/近门即显 (外匾在院门外可见), 远离隐藏
      groups.push(captureFurnish(K, name, cx, cz, r, () => furnishHall(K, cols, cx, cz, w, d, rot, fy, type, sig, name)));
    }
  return groups;
}
