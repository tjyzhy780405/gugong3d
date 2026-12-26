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
      jade: M({ color: C(0x7fa88a), roughness: 0.35, name: "bf_court_jade" }),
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
  return {
    // 佛龛一座: 龛柜+佛像(坐像示意: 莲座/身/头/背光)+供案香炉
    niche(x, z, s = 1, m = F.gilt) {
      B.box(F.red, x, 1.3 * s, z, 1.5 * s, 2.6 * s, 0.6 * s);
      B.box(F.goldD, x, 2.68 * s, z, 1.7 * s, 0.16 * s, 0.75 * s);
      B.box(F.wood, x, 1.35 * s, z + 0.32 * s, 1.15 * s, 2.2 * s, 0.05);
      B.cyl(F.gilt, x, 0.55 * s, z + 0.38 * s, 0.34 * s, 0.42 * s, 0.22 * s, 10);        // 莲座
      B.ell(m, x, 1.05 * s, z + 0.38 * s, 0.3 * s, 0.42 * s, 0.24 * s, 10, 8);            // 身
      B.ell(m, x, 1.62 * s, z + 0.38 * s, 0.17 * s, 0.2 * s, 0.17 * s, 10, 8);            // 头
      B.ell(m, x, 1.86 * s, z + 0.38 * s, 0.09 * s, 0.09 * s, 0.09 * s, 8, 6);            // 肉髻
      B.tor(F.gilt, x, 1.45 * s, z + 0.3 * s, 0.52 * s, 0.035 * s, Math.PI * 2, 0, 0, 0, 18); // 背光
      P.table(x, z + 1.15 * s, 1.5 * s, 0.55, 0.82, F.red); P.censer(x, 0.82, z + 1.15 * s, 0.7);
    },
    // 神像立像 (天将/真君示意)
    statue(x, z, s = 1, m = F.bronze) {
      B.box(F.wood, x, 0.25 * s, z, 0.8 * s, 0.5 * s, 0.8 * s);
      B.cyl(m, x, 1.15 * s, z, 0.3 * s, 0.4 * s, 1.3 * s, 9);
      B.ell(m, x, 1.98 * s, z, 0.19 * s, 0.22 * s, 0.19 * s, 9, 7);
      B.cyl(m, x, 2.24 * s, z, 0.13 * s, 0.16 * s, 0.14 * s, 8);
      for (const sx of [-1, 1]) B.limb(m, [x + sx * 0.3 * s, 1.6 * s, z], [x + sx * 0.48 * s, 1.05 * s, z + 0.12 * s], 0.09 * s, 0.07 * s, 7);
    },
    // 玉山 (大禹治水图玉山/丹台春晓示意: 木座+青玉山体)
    jadeMountain(x, z, s = 1) {
      B.box(F.wood, x, 0.35 * s, z, 2.2 * s, 0.7 * s, 1.3 * s);
      B.box(F.goldD, x, 0.75 * s, z, 2.35 * s, 0.1 * s, 1.45 * s);
      B.ell(F.jade, x, 1.55 * s, z, 0.95 * s, 0.8 * s, 0.55 * s, 11, 8);
      B.ell(F.jade, x - 0.55 * s, 1.25 * s, z + 0.15 * s, 0.5 * s, 0.5 * s, 0.4 * s, 9, 7);
      B.ell(F.jade, x + 0.6 * s, 1.35 * s, z - 0.1 * s, 0.45 * s, 0.6 * s, 0.38 * s, 9, 7);
      B.ell(F.jade, x + 0.1 * s, 2.15 * s, z, 0.42 * s, 0.45 * s, 0.34 * s, 9, 7);
    },
    // 戏台: 台面+台柱+后台隔断+桌椅道具
    stage(x, z, w, d) {
      B.box(F.wood, x, 0.55, z, w, 1.1, d); B.box(F.red, x, 1.13, z, w - 0.3, 0.06, d - 0.3);
      for (const sx of [-1, 1]) { B.cyl(F.red, x + sx * (w / 2 - 0.3), 2.2, z + d / 2 - 0.3, 0.11, 0.11, 4.4, 9); B.cyl(F.red, x + sx * (w / 2 - 0.3), 2.2, z - d / 2 + 0.3, 0.11, 0.11, 4.4, 9); }
      B.box(F.wood, x, 2.6, z - d / 2 + 0.55, w - 0.6, 3.0, 0.08);                       // 后台隔断 (出将入相)
      B.box(F.paper, x, 2.6, z - d / 2 + 0.6, w - 1.2, 2.4, 0.03);
      P.table(x - w * 0.22, z + 0.4, 1.3, 0.55, 1.95); P.chair(x + w * 0.2, z + 0.4, Math.PI);
      B.box(F.carpet, x, 1.18, z + d / 2 - 0.8, w * 0.5, 0.03, 1.0);
    },
    // 库房架柜一排 (缎库/银库/藏珍: 木架+箱匣卷轴)
    racks(x, z, w, rows = 2, kind = "box") {
      for (let r = 0; r < rows; r++) {
        const zz = z + r * 2.2;
        for (let i = 0; i < Math.floor(w / 3); i++) {
          const xx = x - w / 2 + 1.6 + i * 3;
          B.box(F.wood, xx, 1.05, zz, 2.7, 2.1, 0.7);
          for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 3; k++) {
            const m = kind === "silk" ? [F.silk, F.yellow, F.blue, F.red][(i + lv + k) % 4] : kind === "book" ? (k % 2 ? F.book : F.bookY) : F.huali;
            B.box(m, xx - 0.8 + k * 0.8, 0.45 + lv * 0.62, zz + 0.42, 0.68, 0.42, 0.3);
          }
        }
      }
    },
    // 药柜 (百眼柜示意)
    herbCabinet(x, z, w) {
      B.box(F.huali, x, 1.15, z, w, 2.3, 0.55);
      const n = Math.floor(w / 0.42);
      for (let i = 0; i < n; i++) for (let lv = 0; lv < 5; lv++)
        B.box(F.wood, x - w / 2 + 0.24 + i * 0.42, 0.32 + lv * 0.42, z + 0.3, 0.36, 0.34, 0.04);
    },
    // 炕 (通炕+炕桌+被褥)
    kang(x, z, w, d) {
      B.box(F.marbleD, x, 0.28, z, w, 0.56, d); B.box(F.silk, x, 0.6, z, w - 0.15, 0.09, d - 0.15);
      B.box(F.cloth, x - w / 2 + 0.55, 0.72, z, 0.8, 0.16, d - 0.5);
      P.table(x + 0.3, z, 0.95, 0.6, 0.95);
    },
    // 仙楼龛 (两层楼阁式佛龛示意)
    xianlou(x, z, s = 1) {
      B.box(F.red, x, 0.9 * s, z, 2.4 * s, 1.8 * s, 0.9 * s);
      B.box(F.goldD, x, 1.9 * s, z, 2.7 * s, 0.18 * s, 1.1 * s);
      B.box(F.red, x, 2.45 * s, z, 1.7 * s, 0.95 * s, 0.75 * s);
      B.box(F.goldD, x, 3.05 * s, z, 2.1 * s, 0.3 * s, 0.95 * s, 0, 0, 0);
      B.ell(F.gilt, x, 1.15 * s, z + 0.5 * s, 0.34 * s, 0.48 * s, 0.26 * s, 10, 8);
      B.ell(F.gilt, x, 1.78 * s, z + 0.5 * s, 0.19 * s, 0.22 * s, 0.19 * s, 9, 7);
      B.ell(F.gilt, x, 2.5 * s, z + 0.42 * s, 0.2 * s, 0.3 * s, 0.18 * s, 9, 7);
      P.table(x, z + 1.35 * s, 2.0 * s, 0.55, 0.82, F.red); P.censer(x, 0.82, z + 1.35 * s, 0.8);
    },
  };
}
// 通用布局: type 决定格局, w/d 为殿身面阔/进深 (内空按 w-3, d-2.6 估计)
function furnishHall(K, cols, cx, cz, w, d, rot, floorY, type, sig) {
  const B = courtBuilderR(K, cx, floorY, cz, rot), P = pieces(B), F = B.F, E = extras(B, P);
  const W = Math.max(4, w - 3.2), D = Math.max(3, d - 2.8), nz = -D / 2;   // 北墙内面 z
  const chairsRow = (z, n, spread) => { for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : -spread / 2 + spread * i / (n - 1); P.chair(x, z, Math.PI); } };
  if (type === "throne") {           // 宝座正殿: 屏风宝座+供案/书案+两侧椅几+宫灯+地毯
    B.box(F.carpet, 0, 0.02, 0.4, Math.min(4.4, W * 0.4), 0.035, D * 0.8);
    P.screen(0, nz + 0.55, Math.min(6.4, W * 0.55), 3.1); P.throne(0, nz + 1.9, Math.min(1.35, W / 8));
    if (W > 16) for (const sx of [-1, 1]) { P.screen(sx * W * 0.3, nz + 3.4, 4.6, 2.7); P.chair(sx * W * 0.3 - 1.4, nz + 5.2, Math.PI); P.chair(sx * W * 0.3 + 1.4, nz + 5.2, Math.PI); P.table(sx * W * 0.3, nz + 5.2, 0.8, 0.5, 0.72); }
    P.table(0, nz + 3.6, Math.min(3.6, W * 0.4), 0.8, 0.9, F.red); P.censer(0, 0.9, nz + 3.6, 0.9);
    for (const sx of [-1, 1]) {
      P.lampStand(sx * Math.min(3.2, W * 0.3), nz + 2.4, 1.7);
      if (W > 11) { P.chair(sx * (W / 2 - 1.6), nz + 3.4, Math.PI); P.chair(sx * (W / 2 - 1.6), nz + 5.0, Math.PI); P.table(sx * (W / 2 - 1.6), nz + 4.2, 0.75, 0.5, 0.72); }
      if (W > 17) { P.shelf(sx * (W / 2 - 2.6), nz + 0.45, 3.2); P.qiaotou(sx * (W / 2 - 5.6), nz + 1.1, 2.0); P.vase(sx * (W / 2 - 5.9), 0.88, nz + 1.1, 0.45, F.blue); }
    }
  } else if (type === "living") {    // 起居: 罗汉床+书案+书架+架子床(宽殿)+椅几
    P.luohan(0, nz + 1.1); P.qiaotou(0, nz + 0.35, Math.min(2.6, W * 0.4)); P.screen(0, D / 2 - 0.7, Math.min(3.6, W * 0.5), 2.3);
    P.table(0, nz + 2.6, 1.5, 0.7, 0.8); P.chair(0, nz + 3.6, Math.PI); P.booksRow(-0.25, 0.8, nz + 2.6, 0.8);
    for (const sx of [-1, 1]) {
      if (W > 10) P.shelf(sx * (W / 2 - 1.9), nz + 0.45, 3.0);
      P.lampStand(sx * Math.min(2.6, W * 0.32), nz + 1.8, 1.55);
      if (W > 15) { P.chair(sx * (W / 2 - 2.2), nz + 3.2, Math.PI); P.table(sx * (W / 2 - 2.2), nz + 2.4, 0.75, 0.5, 0.72); }
    }
    if (W > 19) { P.bed(-W / 2 + 2.6, nz + 4.6, 2.0, 1.3); P.table(W / 2 - 2.4, nz + 4.4, 1.3, 0.5, 0.82); B.box(F.bronze, W / 2 - 2.4, 1.25, nz + 4.28, 0.55, 0.7, 0.04); }
  } else if (type === "bedroom") {   // 寝殿: 架子床+梳妆台+罗汉床+书架
    P.bed(-Math.min(W * 0.26, 4.6), nz + 1.6, 2.1, 1.35);
    P.table(-Math.min(W * 0.26, 4.6) - 2.6, nz + 0.75, 1.3, 0.5, 0.82); B.box(F.bronze, -Math.min(W * 0.26, 4.6) - 2.6, 1.25, nz + 0.63, 0.55, 0.7, 0.04);
    P.luohan(Math.min(W * 0.26, 4.6), nz + 1.2); P.qiaotou(Math.min(W * 0.26, 4.6), nz + 0.4, 2.2);
    P.screen(0, D / 2 - 0.7, Math.min(3.4, W * 0.45), 2.3);
    for (const sx of [-1, 1]) { P.lampStand(sx * 1.9, nz + 2.6, 1.55); if (W > 14) P.shelf(sx * (W / 2 - 1.9), nz + 0.45, 2.8); }
  } else if (type === "study") {     // 书房/藏书: 书架满墙+书案+椅
    const n = Math.max(2, Math.floor(W / 3.6));
    for (let i = 0; i < n; i++) P.shelf(-W / 2 + 1.9 + i * 3.6, nz + 0.45, 3.3);
    P.table(0, nz + 2.9, 2.2, 0.9, 0.82); P.chair(0, nz + 3.9, Math.PI); P.booksRow(-0.45, 0.82, nz + 2.9, 0.95);
    B.box(F.paper, 0.5, 0.84, nz + 2.85, 0.6, 0.02, 0.42);
    for (const sx of [-1, 1]) { P.lampStand(sx * 2.2, nz + 2.9, 1.55); if (W > 13) { P.chair(sx * (W / 2 - 1.7), nz + 3.0, Math.PI); P.table(sx * (W / 2 - 1.7), nz + 2.2, 0.75, 0.5, 0.72); } }
  } else if (type === "shrine") {    // 佛堂/道观: 佛龛列+供案+香炉+蒲团
    const n = Math.max(1, Math.min(7, Math.floor(W / 3.4)));
    for (let i = 0; i < n; i++) E.niche(n === 1 ? 0 : -W / 2 + 2.2 + i * (W - 4.4) / Math.max(1, n - 1), nz + 0.75, Math.min(1.15, D / 6));
    P.censer(0, 0, nz + 3.4, 1.5);
    for (const sx of [-1, 1]) { P.lampStand(sx * Math.min(3.4, W * 0.34), nz + 3.2, 1.7); B.cyl(F.yellow, sx * 1.1, 0.09, nz + 4.3, 0.34, 0.38, 0.18, 12); }
  } else if (type === "office") {    // 值房/办公: 书案列+椅+书架+炕
    const n = Math.max(2, Math.floor(W / 3.4));
    for (let i = 0; i < n; i++) { const x = -W / 2 + 1.9 + i * 3.4; P.table(x, nz + 1.7, 1.9, 0.85, 0.8); P.chair(x, nz + 2.7, Math.PI); P.booksRow(x - 0.35, 0.8, nz + 1.7, 0.8); }
    if (W > 9) P.shelf(W / 2 - 1.9, nz + 0.45, 3.0);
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
  if (sig && typeof sig === "function") sig(B, P, E, W, D, nz);
  // 碰撞: 北侧陈设带一盒 (留明间通道)
  const c = Math.cos(rot), s = Math.sin(rot);
  const lx = 0, lz = nz + 1.6, wx = cx + lx * c + lz * s, wz = cz - lx * s + lz * c;
  const ex = Math.abs((W / 2) * c) + Math.abs(1.7 * s), ez = Math.abs((W / 2) * s) + Math.abs(1.7 * c);
  if (type !== "empty") cols.push([wx - ex, floorY, wz - ez, wx + ex, floorY + 2.6, wz + ez]);
}
// [areaId, 殿名, cx, cz, w, d, rot, floorY, type, sig]
const HALLS = [
  // ---- A级大殿 (原状/老照片)
  ["b_ningshou", "乐寿堂A", 293.4, -841.95, 36.15, 23.2, 0, 0.9, "throne", (B, P, E, W, D, nz) => { E.jadeMountain(-W * 0.28, nz + 6.6, 1.15); E.jadeMountain(W * 0.28, nz + 6.6, 0.9); P.luohan(W / 2 - 3.2, nz + 5.4); }], // 南厅宝座/北厅大禹治水玉山/丹台春晓
  ["b_ningshou", "养性殿A", 293.8, -792.95, 37.9, 23.3, 0, 0.9, "throne", (B, P, E, W, D, nz) => { E.xianlou(-W / 2 + 3.6, nz + 1.2, 1.05); P.bed(W / 2 - 3.4, nz + 4.8, 2.0, 1.3); P.shelf(W / 2 - 3.2, nz + 0.45, 3.0); }], // 西佛堂仙楼/东随安室
  ["b_ningshou", "颐和轩A", 293.7, -877.45, 34.1, 22.9, 0, 0.9, "throne", (B, P, E, W, D, nz) => { P.luohan(-W / 2 + 3.4, nz + 4.6); P.bed(W / 2 - 3.4, nz + 4.8, 2.0, 1.3); }],
  ["b_cining", "寿康宫A", -289.2, -637.65, 26.9, 17.4, 0, 0.9, "throne", (B, P, E, W, D, nz) => { E.niche(-W / 2 + 2.6, nz + 0.8, 1.0); E.xianlou(W / 2 - 3.0, nz + 1.1, 0.9); }], // 东暖阁佛堂/西暖阁仙楼
  ["b_cining", "寿康宫后殿A", -288.8, -666.75, 24.7, 12.1, 0, 0.5, "bedroom", null],
  ["b_xuanqiong", "玄穹宝殿A", 196, -840, 20, 12, 0, 0.9, "shrine", (B, P, E, W, D, nz) => { for (let i = 0; i < 7; i++) { E.statue(-W / 2 + 0.9, nz + 1.2 + i * 1.15, 0.85); E.statue(W / 2 - 0.9, nz + 1.2 + i * 1.15, 0.85); } }], // 真君天将14尊
  ["b_xuanqiong", "雷神殿A", 207.5, -820, 10, 7.5, -Math.PI / 2, 0.5, "shrine", null],
  ["b_xuanqiong", "火神殿A", 184.5, -820, 10, 7.5, Math.PI / 2, 0.5, "shrine", null],
  ["b_qianqing_xiao", "昭仁殿A", 37.5, -716, 13, 9, 0, 0.9, "study", null],           // 天禄琳琅列架善本
  ["b_jianfu", "重华宫A", -118.9, -904.95, 21.5, 8.6, 0, 0.9, "throne", (B, P, E, W, D, nz) => { E.kang(-W / 2 + 2.8, nz + 1.5, 4.6, 1.9); }],
  ["b_jianfu", "漱芳斋A", -80.2, -899, 17, 10, 0, 0.9, "living", null],
  ["b_jianfu", "漱芳斋戏台A", -80.2, -880, 9, 9, 0, 0.5, "stage", null],
  ["b_jianfu", "金昭玉粹A", -80.2, -919, 17, 8, 0, 0.5, "stage", null],
  ["b_shouan", "英华殿A", -276.6, -896.55, 32.7, 18.2, 0, 0.9, "shrine", null],        // 三面佛龛7座 (shrine列)
  ["b_shouan", "英华殿东耳殿A", -256.5, -894, 8, 7, 0, 0.5, "shrine", null],
  ["b_shouan", "英华殿西耳殿A", -296.7, -894, 8, 7, 0, 0.5, "shrine", null],
  ["b_nansan", "箭亭A", 154.7, -485.45, 31.5, 17.6, 0, 0.9, "empty", null],            // 宝座+卧碣+碑, 空敞
  // ---- 次级A
  ["b_wenhua", "文渊阁A", 186.5, -273.85, 40.5, 17.9, 0, 0.5, "study", (B, P, E, W, D, nz) => { P.throne(0, nz + 5.6, 0.95); }], // 原状陈列架+宝座御榻
  ["b_ningshou", "倦勤斋A", 252.6, -920.25, 31.5, 8.8, 0, 0.5, "living", (B, P, E, W, D, nz) => { E.stage(W / 2 - 4.2, nz + 2.2, 5.5, 3.6); }], // 竹亭小戏台
  ["b_ningshou", "符望阁A", 259.1, -891.25, 23.1, 22.5, 0, 0.5, "living", (B, P, E, W, D, nz) => { P.throne(0, nz + 4.6, 0.95); }],
  ["b_ningshou", "畅音阁A", 336.6, -772.15, 15.5, 14.7, 0, 0.5, "stage", null],
  ["b_ningshou", "阅是楼A", 334.5, -796.75, 18.4, 10.2, 0, 0.5, "throne", null],       // 按陈设档复原宝座间
  ["b_ningshou", "景祺阁A", 293.3, -903.45, 31, 11.2, 0, 0.5, "stage", null],           // 小戏台
  ["b_zhongzheng", "雨花阁A", -213.5, -730, 14, 14, 0, 0.5, "shrine", (B, P, E, W, D, nz) => { E.niche(0, nz + 3.2, 1.25); }],
  ["b_zhongzheng", "宝华殿A", -213.5, -775, 16, 10, 0, 0.5, "shrine", null],
  ["b_cining", "咸若馆A", -258.6, -514.45, 26.7, 20.6, 0, 0.5, "shrine", null],        // 原状展1050件
  ["b_cining", "宝相楼A", -237.3, -523.25, 29.7, 9.4, -Math.PI / 2, 0.5, "shrine", null],
  ["b_cining", "吉云楼A", -280.1, -523.35, 29.7, 12, Math.PI / 2, 0.5, "shrine", null],
  ["b_junji", "军机处A", -88.6, -605.45, 16, 6, 0, 0.5, "office", null],               // 大臣值房原状陈列
  ["b_ningshou", "古华轩A", 253.9, -794.05, 14.3, 8.7, 0, 0.5, "living", null],
  ["b_ningshou", "延趣楼A", 242.9, -845.75, 14, 9.8, -Math.PI / 2, 0.5, "living", null],
  ["b_ningshou", "萃赏楼A", 260.7, -862.95, 20.5, 10.9, 0, 0.5, "living", null],
  // ---- B级大殿 (档案复原)
  ["b_nanxun", "南薰殿B", -289.6, -90.95, 23.3, 13.4, 0, 0.9, "empty", (B, P, E, W, D, nz) => { for (let i = -1; i <= 1; i++) { B.box(P && B.F.red, i * 4.2, 1.9, nz + 1.6, 2.6, 3.8, 1.1); B.box(B.F.yellow, i * 4.2, 2.2, nz + 2.2, 1.7, 2.4, 0.06); } }], // 朱红五层木阁奉帝像(黄云缎套)
  ["b_wenhua", "文华殿B", 186.4, -207.65, 30.8, 17, 0, 0.9, "throne", (B, P, E, W, D, nz) => { P.table(0, nz + 6.2, 3.2, 0.9, 0.85); P.chair(0, nz + 7.4, Math.PI); }], // 经筵讲案
  ["court", "体仁阁B", 108, -298.7, 26, 14, -Math.PI / 2, 0.9, "storage", "silk"],      // 缎库木架143座(示意列)
  ["court", "弘义阁B", -107.75, -298.7, 26, 14, Math.PI / 2, 0.9, "storage", "box"],    // 银库
  ["b_ningshou", "宁寿宫B", 294.5, -725.75, 48.8, 19.7, 0, 0.9, "living", (B, P, E, W, D, nz) => { E.kang(-W / 2 + 5.5, nz + 2.6, 9, 3.2); E.niche(-W / 2 + 5.5, nz + 0.7, 0.9); P.bed(W / 2 - 4.2, nz + 3.4, 2.1, 1.35); B.cyl(B.F.bronze, 0, 0.55, nz + 5.6, 0.55, 0.45, 1.1, 12); }], // 仿坤宁宫大炕萨满神位/卧室/煮肉锅
  ["b_qianqing_xiao", "弘德殿B", -37.5, -716, 13, 9, 0, 0.9, "study", (B, P, E, W, D, nz) => { P.throne(0, nz + 4.4, 0.85); }],
  // ---- 次级B
  ["b_cining", "大佛堂B", -221.9, -647.75, 45.7, 16.2, 0, 0.5, "shrine", null],
  ["b_cining", "慈荫楼B", -258.5, -534.75, 24.2, 11.8, 0, 0.5, "shrine", null],          // 通壁经龛
  ["b_neiwu", "造办处南排B", -188, -485, 46, 7, 0, 0.5, "office", null],
  ["b_neiwu", "造办处中排B", -188, -507, 46, 7, 0, 0.5, "office", null],
  ["b_neiwu", "造办处北排B", -188, -530, 46, 7, 0, 0.5, "office", null],
  ["b_yushan", "御药房B", 351, -492, 16, 6, -Math.PI / 2, 0.5, "office", (B, P, E, W, D, nz) => { E.herbCabinet(0, nz + 0.5, Math.min(W, 11)); }],
  ["b_nanshufang", "上书房B", 36, -627.3, 30, 7.4, Math.PI, 0.5, "study", null],
  ["b_jianfu", "延春阁B", -216, -892.15, 23.5, 24.3, 0, 0.5, "storage", "box"],        // 柜架藏珍宝
  ["b_neige", "内阁大堂B", 160, -90, 16, 10, 0, 0.5, "office", null],
  ["b_yushan", "御茶膳房西排B", 203, -470, 70, 7, Math.PI / 2, 0.5, "office", null],
  ["b_yushan", "御茶膳房东排B", 221, -470, 70, 7, -Math.PI / 2, 0.5, "office", null],
  ["b_cining", "含清斋B", -238.6, -489.05, 11.4, 5.9, 0, 0.5, "living", null],
  ["b_cining", "延寿堂B", -280.3, -489.75, 11, 6, 0, 0.5, "living", null],
  ["b_ningshou", "遂初堂B", 253.1, -828.75, 17.1, 10.1, 0, 0.5, "living", null],
  ["b_wenhua", "主敬殿B", 186.4, -239.65, 26, 12, 0, 0.5, "throne", null],
  ["b_wenhua", "本仁殿B", 212.2, -182.45, 26.7, 10.3, -Math.PI / 2, 0.5, "study", null],
  ["b_wenhua", "集义殿B", 159.6, -183.15, 26.6, 11.6, Math.PI / 2, 0.5, "study", null],
  ["b_ningshou", "寻沿书屋B", 334.5, -830.35, 17.6, 10.7, 0, 0.5, "study", null],
  ["b_ningshou", "庆寿堂B", 334.8, -846.25, 17, 9.8, 0, 0.5, "living", null],
  ["b_ningshou", "景福宫B", 338.5, -898.85, 19.7, 19.7, 0, 0.5, "throne", null],
  ["b_ningshou", "梵华楼B", 334, -917.7, 25.8, 8.6, 0, 0.5, "shrine", null],
  ["b_ningshou", "佛日楼B", 319.8, -919.95, 11.5, 8.9, 0, 0.5, "shrine", null],
  ["b_zhongzheng", "梵宗楼B", -237, -746, 10, 7, 0, 0.5, "shrine", null],
  ["b_zhongzheng", "雨花阁东配楼B", -197.5, -730, 12, 6, -Math.PI / 2, 0.5, "shrine", null],
  ["b_zhongzheng", "雨花阁西配楼B", -229.5, -730, 12, 6, Math.PI / 2, 0.5, "shrine", null],
  // ---- C级 (功能示意, 推测)
  ["b_wuying", "武英殿C", -219.5, -207.45, 31.8, 16.8, 0, 0.9, "office", (B, P, E, W, D, nz) => { E.racks(0, nz + 5.4, W * 0.8, 1, "book"); }], // 修书处书局, 非宝座朝殿
  ["b_wuying", "敬思殿C", -219.5, -241.25, 28, 12, 0, 0.5, "storage", "book"],
  ["b_wuying", "凝道殿C", -192.2, -177.95, 27.4, 12.3, -Math.PI / 2, 0.5, "office", null],
  ["b_wuying", "焕章殿C", -250.6, -177.75, 26.7, 10.2, Math.PI / 2, 0.5, "office", null],
  ["b_wuying", "浴德堂C", -246, -229.45, 12.7, 8.2, 0, 0.5, "living", (B, P, E, W, D, nz) => { B.cyl(B.F.marble, 0, 0.45, nz + 3.4, 1.5, 1.7, 0.9, 14); }], // 浴池示意
  ["b_shouan", "寿安宫C", -276.9, -792.25, 27.3, 18.1, 0, 0.9, "living", null],
  ["b_shouan", "萱寿堂C", -276.9, -837.21, 27.3, 9.64, 0, 0.5, "bedroom", null],
  ["b_shouan", "春禧殿C", -276.9, -776.2, 20, 6.4, 0, 0.5, "living", null],
  ["b_zhongzheng", "中正殿C", -213.5, -794.5, 20, 12, 0, 0.9, "shrine", null],          // 原状无载, 佛堂功能示意
  ["b_zhongzheng", "中正殿东配殿C", -194, -791, 10, 6, -Math.PI / 2, 0.5, "shrine", null],
  ["b_zhongzheng", "中正殿西配殿C", -233, -791, 10, 6, Math.PI / 2, 0.5, "shrine", null],
  ["b_nansan", "南三所西前C", 251.8, -445.65, 15.4, 10.6, 0, 0.5, "living", null],
  ["b_nansan", "南三所西后C", 251.8, -475.55, 19, 10.3, 0, 0.5, "bedroom", null],
  ["b_nansan", "南三所中前C", 285.4, -445.65, 15.4, 10.6, 0, 0.5, "living", null],
  ["b_nansan", "撷芳殿C", 285.1, -475.55, 19, 10.3, 0, 0.5, "bedroom", null],
  ["b_nansan", "南三所东前C", 317.4, -445.65, 15.4, 10.6, 0, 0.5, "living", null],
  ["b_nansan", "南三所东后C", 317, -475.55, 19, 10.3, 0, 0.5, "bedroom", null],
  ["b_nanshufang", "南书房C", -36, -627.3, 30, 7.4, Math.PI, 0.5, "study", null],
  ["b_yushan", "太医院值房C", 351, -452, 16, 6, -Math.PI / 2, 0.5, "office", null],
  ["b_neiwu", "内务府大堂C", -210, -338, 20, 10, 0, 0.5, "office", null],
  ["b_neiwu", "内务府后排C", -210, -378, 40, 7, 0, 0.5, "office", null],
  ["b_neiwu", "内务府西排C", -241, -350, 30, 6, Math.PI / 2, 0.5, "storage", "box"],
  ["b_neiwu", "内务府东排C", -179, -350, 30, 6, -Math.PI / 2, 0.5, "storage", "box"],
  ["b_neige", "内阁东厢C", 173.5, -78, 12, 6, -Math.PI / 2, 0.5, "office", null],
  ["b_neige", "内阁西厢C", 146.5, -78, 12, 6, Math.PI / 2, 0.5, "office", null],
  ["b_nanku", "南库C", 304, -41, 56, 8, Math.PI, 0.5, "storage", "box"],
  ["b_qiandong", "乾东头所C", 83.7, -908.25, 18.9, 7.2, 0, 0.5, "living", null],
  ["b_qiandong", "乾东二所C", 112.2, -908.25, 18.9, 7.2, 0, 0.5, "living", null],
  ["b_qiandong", "乾东三所C", 142.2, -908.25, 18.9, 7.2, 0, 0.5, "living", null],
  ["b_qiandong", "乾东四所C", 170.8, -908.25, 18.9, 7.2, 0, 0.5, "living", null],
  ["b_qiandong", "乾东五所C", 199.5, -908.25, 18.9, 7.2, 0, 0.5, "living", null],
  ["b_qianqing_xiao", "坤宁西暖殿C", -31, -800, 9, 7, 0, 0.5, "bedroom", null],
  ["b_qianqing_xiao", "坤宁东暖殿C", 31, -800, 9, 7, 0, 0.5, "bedroom", null],
  ["b_cining", "慈宁后院西房C", -199.2, -683.15, 14.4, 11.3, 0, 0.5, "living", null],
  ["b_cining", "慈宁后院中房C", -223.1, -683.15, 14.4, 11.3, 0, 0.5, "living", null],
  ["b_cining", "慈宁后院东房C", -245.9, -683.15, 12.6, 11.3, 0, 0.5, "living", null],
];
export function furnishArea(K, cols, id) {
  const groups = [];
  for (const [area, name, cx, cz, w, d, rot, fy, type, sig] of HALLS)
    if (area === id) {
      const r = Math.hypot(w, d) / 2 + 20;   // 进院/近门即显 (院墙内一般 <30m), 远离隐藏
      groups.push(captureFurnish(K, name, cx, cz, r, () => furnishHall(K, cols, cx, cz, w, d, rot, fy, type, sig)));
    }
  return groups;
}
