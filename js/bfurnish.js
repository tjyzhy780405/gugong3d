// B 区 (hark2, 2026-12-19, user 443d7002): 东西六宫 配殿 / 后殿 / 后院配殿 interiors — 床, 炕, 桌椅, 屏风, 梳妆台, 柜, 条案.
// Low-poly boxes and a few lathes, merged into the court's kit meshes (K.addGeo), so a whole court adds a handful of materials
// rather than one mesh per piece. Layout follows the usual Qing 后妃 寝宫 / 配殿 arrangement (明间 待客: 条案 / 方桌 / 扶手椅 / 座屏;
// 次间 起居: 架子床 or 炕 against the back wall, 梳妆台 by the window; 书桌, 顶箱柜). Per-hall layouts were not checked against each
// 全景故宫 room one by one; every size and position is an estimate. Hall-local frame as in KIT.yingshanHall (x along the front,
// +z = front, y from the page level; floor at taiH). Colliders only for the large pieces (beds, 炕, tables, cabinets, screens).
let MAT = null;
function mats(THREE) {
  if (MAT) return MAT;
  const C = (h) => new THREE.Color(h).convertSRGBToLinear(), M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0, envMapIntensity: 0.35 }, o));
  MAT = {
    wood: M({ color: C(0x3b2418), roughness: 0.5, name: "bf_zitan" }),            // 紫檀 / 红木
    lac: M({ color: C(0x6e1a10), roughness: 0.55, name: "bf_lacquer" }),         // 红漆
    gilt: M({ color: C(0x9a7a3c), roughness: 0.4, metalness: 0.6, name: "bf_gilt" }),
    felt: M({ color: C(0x8a2a1c), roughness: 0.95, envMapIntensity: 0.25, name: "bf_felt" }),   // 炕毡 / 坐褥
    silk: M({ color: C(0xb08a3a), roughness: 0.9, envMapIntensity: 0.25, side: THREE.DoubleSide, name: "bf_silk" }),   // 帐幔 (明黄, muted)
    screen: M({ color: C(0xc9b78e), roughness: 0.85, name: "bf_screen" }),       // 屏心 (绢)
    bronze: M({ color: C(0x7a6a50), roughness: 0.35, metalness: 0.8, name: "bf_bronze" }),
    porc: M({ color: C(0xe8e6de), roughness: 0.25, name: "bf_porcelain" }),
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
    const g = new THREE.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, b - a), Math.max(1e-3, z1 - z0)); g.translate((x0 + x1) / 2, y0 + (a + b) / 2, (z0 + z1) / 2);
    K.addGeo(m, g, mt, false, uv); g.dispose(); if (col) cols.push(aabb(p, x0, y0 + a, z0, x1, y0 + b, z1));
  };
  const geo = (m, g) => { g.translate(0, y0, 0); K.addGeo(m, g, mt, false, null); g.dispose(); };
  // ---- pieces (x, z = centre; rot about y in quarter turns via sw (swap w/d) where needed)
  const table = (x, z, w, d, h, m = F.wood, col = true) => {
    box(m, x - w / 2, h - 0.04, z - d / 2, x + w / 2, h, z + d / 2, col);
    box(m, x - w / 2 + 0.03, h - 0.12, z - d / 2 + 0.03, x + w / 2 - 0.03, h - 0.04, z + d / 2 - 0.03);   // 牙板
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(m, x + sx * (w / 2 - 0.06) - 0.03, 0, z + sz * (d / 2 - 0.06) - 0.03, x + sx * (w / 2 - 0.06) + 0.03, h - 0.04, z + sz * (d / 2 - 0.06) + 0.03);
  };
  const tiaoan = (x, z, w) => {   // 条案: long narrow table with 翘头, a 瓷瓶 and a 插屏 on it
    table(x, z, w, 0.42, 0.88);
    for (const sx of [-1, 1]) box(F.wood, x + sx * (w / 2 - 0.02) - 0.03, 0.88, z - 0.21, x + sx * (w / 2 - 0.02) + 0.03, 0.95, z + 0.21);
    geo(F.porc, new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.12, 0.12], [0.07, 0.26], [0.05, 0.32], [0.08, 0.38], [0, 0.38]].map(([r, y]) => new THREE.Vector2(r, y)), 10).translate(x - w * 0.3, 0.88, z));
    box(F.wood, x + w * 0.25 - 0.22, 0.88, z - 0.05, x + w * 0.25 + 0.22, 0.94, z + 0.05); box(F.screen, x + w * 0.25 - 0.18, 0.94, z - 0.015, x + w * 0.25 + 0.18, 1.28, z + 0.015);
  };
  const chair = (x, z, face) => {   // 扶手椅 facing +z (face 1) or −z (−1)
    sleep("chair", x - 0.28, z - 0.28, x + 0.28, z + 0.28, 0.51); window.__bfSleep[window.__bfSleep.length - 1].face = face;
    const s = 0.56; box(F.wood, x - s / 2, 0.42, z - s / 2, x + s / 2, 0.47, z + s / 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(F.wood, x + sx * (s / 2 - 0.04) - 0.025, 0, z + sz * (s / 2 - 0.04) - 0.025, x + sx * (s / 2 - 0.04) + 0.025, 0.42, z + sz * (s / 2 - 0.04) + 0.025);
    const bz = z - face * (s / 2 - 0.03); box(F.wood, x - s / 2, 0.47, bz - 0.025, x + s / 2, 1.05, bz + 0.025);
    for (const sx of [-1, 1]) box(F.wood, x + sx * (s / 2 - 0.02) - 0.02, 0.47, z - s / 2, x + sx * (s / 2 - 0.02) + 0.02, 0.72, z + s / 2);
    box(F.felt, x - s / 2 + 0.04, 0.47, z - s / 2 + 0.04, x + s / 2 - 0.04, 0.51, z + s / 2 - 0.04);
  };
  const zuoping = (x, z, w, h) => {   // 座屏 (three panels on a 须弥座 base)
    box(F.wood, x - w / 2, 0, z - 0.25, x + w / 2, 0.22, z + 0.25, true);
    const pw = w / 3; for (let k = 0; k < 3; k++) { const a = x - w / 2 + k * pw, hh = k === 1 ? h : h * 0.86;
      box(F.wood, a + 0.01, 0.22, z - 0.05, a + pw - 0.01, 0.22 + hh, z + 0.05); box(F.screen, a + 0.07, 0.3, z + 0.05, a + pw - 0.07, 0.15 + hh, z + 0.06); }
    box(F.gilt, x - pw / 2, h + 0.22, z - 0.06, x + pw / 2, h + 0.34, z + 0.06);
  };
  const kang = (x0, z0, x1, z1, end) => {   // 炕 (砖砌, 炕沿 lacquer) with 毡 and a 炕桌 + 引枕; end: the 炕桌 at that end ("x0" / "x1") so a person can lie on the rest (NPC 三期)
    sleep("kang", x0, z0, x1, z1, 0.56);
    box(F.brick, x0, 0, z0, x1, 0.5, z1, true); box(F.lac, x0 - 0.03, 0.44, z1 - 0.06, x1 + 0.03, 0.56, z1 + 0.03); box(F.felt, x0 + 0.03, 0.5, z0 + 0.03, x1 - 0.03, 0.56, z1 - 0.08);
    const kx = end === "x0" ? x0 + 0.6 : end === "x1" ? x1 - 0.6 : (x0 + x1) / 2, kz = (z0 + z1) / 2; box(F.wood, kx - 0.45, 0.56, kz - 0.3, kx + 0.45, 0.86, kz + 0.3); box(F.wood, kx - 0.5, 0.86, kz - 0.34, kx + 0.5, 0.9, kz + 0.34);
    for (const sx of [-1, 1]) geo(F.silk, new THREE.CylinderGeometry(0.12, 0.12, 0.55, 10).rotateZ(Math.PI / 2).translate(kx + sx * 0.85, 0.68, z0 + 0.25));
  };
  // NPC 三期 (2026-12-19): beds / 炕 are listed (page frame) for the NPC 安寝 spots — window.__bfSleep [{ kind, c: [x, z], rot, w, d, top }]
  const sleep = (k, x0, z0, x1, z1, top) => { const L = window.__bfSleep || (window.__bfSleep = []), b = aabb(p, x0, 0, z0, x1, 0, z1), c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    L.push({ k, hall: kind, c: [+((p.x || 0) + cx * c + cz * s).toFixed(3), +((p.z || 0) - cx * s + cz * c).toFixed(3)], rot: p.rot || 0, w: +(x1 - x0).toFixed(3), d: +(z1 - z0).toFixed(3), top: +((p.y || 0) + y0 + top).toFixed(3), box: [b[0], b[2], b[3], b[5]], hx: p.x || 0, hz: p.z || 0, front: +(z1).toFixed(3) }); };
  const bed = (x, z0, w, d) => {   // 架子床 against the back wall: base, posts, 顶架, 帐幔 on back and sides, front 帐 tied open
    const z1 = z0 + d, H = 2.25; sleep("bed", x - w / 2, z0, x + w / 2, z1, 0.62);
    box(F.lac, x - w / 2, 0, z0, x + w / 2, 0.5, z1, true); box(F.felt, x - w / 2 + 0.05, 0.5, z0 + 0.05, x + w / 2 - 0.05, 0.62, z1 - 0.05);
    for (const sx of [-1, 1]) for (const zz of [z0 + 0.04, z1 - 0.04]) box(F.lac, x + sx * (w / 2 - 0.04) - 0.04, 0.5, zz - 0.04, x + sx * (w / 2 - 0.04) + 0.04, H, zz + 0.04);
    box(F.gilt, x - w / 2 - 0.04, H, z0 - 0.04, x + w / 2 + 0.04, H + 0.16, z1 + 0.04);
    box(F.silk, x - w / 2 + 0.06, 0.62, z0 + 0.05, x + w / 2 - 0.06, H, z0 + 0.07);
    for (const sx of [-1, 1]) box(F.silk, x + sx * (w / 2 - 0.07) - 0.01, 0.62, z0 + 0.07, x + sx * (w / 2 - 0.07) + 0.01, H, z1 - 0.06);
    for (const sx of [-1, 1]) box(F.silk, x + sx * (w / 2 - 0.3) - 0.2, 0.75, z1 - 0.08, x + sx * (w / 2 - 0.3) + 0.2, H, z1 - 0.06);   // front 帐, gathered
    box(F.silk, x - w / 2, H - 0.35, z1 - 0.07, x + w / 2, H, z1 - 0.05);   // 帐檐
    box(F.felt, x - w / 2 + 0.2, 0.62, z0 + 0.15, x + w / 2 - 0.2, 0.75, z0 + 0.55);   // 被褥 (folded)
  };
  const dresser = (x, z) => {   // 梳妆台: small table, 镜台 with a round 铜镜, 妆奁 boxes
    table(x, z, 0.9, 0.5, 0.8, F.wood, true);
    box(F.wood, x - 0.22, 0.8, z - 0.18, x + 0.22, 0.92, z + 0.12);
    box(F.wood, x - 0.02, 0.92, z - 0.12, x + 0.02, 1.28, z - 0.08);
    geo(F.bronze, new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20).rotateX(Math.PI / 2).translate(x, 1.18, z - 0.06));
    box(F.lac, x + 0.26, 0.8, z - 0.12, x + 0.42, 0.9, z + 0.05); box(F.lac, x - 0.42, 0.8, z - 0.1, x - 0.28, 0.86, z + 0.05);
  };
  const guizi = (x, z0, w) => {   // 顶箱柜 (立柜 + 顶箱), against the back wall, with 铜饰
    box(F.wood, x - w / 2, 0, z0, x + w / 2, 1.9, z0 + 0.55, true); box(F.wood, x - w / 2, 1.92, z0, x + w / 2, 2.45, z0 + 0.55);
    box(F.gilt, x - 0.12, 0.9, z0 + 0.55, x - 0.04, 1.1, z0 + 0.57); box(F.gilt, x + 0.04, 0.9, z0 + 0.55, x + 0.12, 1.1, z0 + 0.57);
    box(F.gilt, x - 0.08, 2.1, z0 + 0.55, x + 0.08, 2.2, z0 + 0.57);
  };
  const desk = (x, z, w) => { table(x, z, w, 0.65, 0.82); box(F.porc, x + w * 0.3 - 0.08, 0.82, z - 0.08, x + w * 0.3 + 0.08, 0.98, z + 0.08); box(F.screen, x - 0.25, 0.82, z - 0.15, x + 0.05, 0.84, z + 0.1); chair(x, z - 0.75, 1); };
  // 殿内灯光: register the room with js/binterior.js's light pool (lit only while the camera is inside; 烛光 at night)
  if (window.__bintRoom) {
    const W = (x, y, z) => { const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0); return [(p.x || 0) + x * c + z * s, (p.y || 0) + y, (p.z || 0) - x * s + z * c]; };
    const yl = y0 + Math.min(2.4, (p.colH || 3.6) * 0.62), pts = [W(cx(mid), yl, zb + 1.8)];
    if (nb >= 3) pts.push(W(cx(mid + 1), yl, zb + 1.4), W(cx(mid - 1), yl, zb + 1.6));
    window.__bintRoom(`${kind}@${(p.x || 0).toFixed(1)},${(p.z || 0).toFixed(1)}`, aabb(p, -hx, y0 - 0.3, zb - 0.1, hx, y0 + (p.colH || 3.6) + 0.6, zf + 0.45), pts);
  }
  // ---- layouts (front 1.4 m of the door bay kept clear)
  const deep = zf - zb, bw = (i) => bays[i];
  if (kind === "hou") {
    const i = mid, x = cx(i);
    zuoping(x, zb + 0.35, Math.min(bw(i) - 0.6, 3.0), 1.9);
    table(x, zb + 1.35, 0.95, 0.95, 0.86); chair(x - 0.85, zb + 1.35, 1); chair(x + 0.85, zb + 1.35, 1);
    if (nb >= 3) {   // east 次间: 架子床 + 梳妆台; west 次间: 书桌 + 顶箱柜 ×2
      const e = mid + 1, w = mid - 1, bwid = Math.min(bw(e) - 0.5, 2.1);
      bed(cx(e), zb + 0.05, bwid, Math.min(1.5, deep * 0.35)); dresser(cx(e) + bw(e) * 0.2, zf - 0.55);
      guizi(cx(w) - Math.min(0.65, bw(w) * 0.2), zb + 0.05, 1.0); guizi(cx(w) + Math.min(0.65, bw(w) * 0.2), zb + 0.05, 1.0); desk(cx(w), zb + 2.1, 1.3);
    }
    if (nb >= 5) { kang(AX[0] + 0.1, zb, AX[1] - 0.1, zb + Math.min(1.9, deep * 0.45), "x0"); kang(AX[nb - 1] + 0.1, zb, AX[nb] - 0.1, zb + Math.min(1.9, deep * 0.45), "x0"); }
  } else if (kind === "pei") {
    const i = mid, x = cx(i);
    tiaoan(x, zb + 0.3, Math.min(bw(i) - 0.6, 2.4)); table(x, zb + 1.2, 0.9, 0.9, 0.86); chair(x - 0.8, zb + 1.2, 1); chair(x + 0.8, zb + 1.2, 1);
    if (nb >= 3) { kang(AX[nb - 1] + 0.1, zb, AX[nb] - 0.1, zb + Math.min(1.8, deep * 0.5), "x1"); guizi(cx(0) - 0.55, zb + 0.05, 0.95); guizi(cx(0) + 0.55, zb + 0.05, 0.95); }
  } else {   // 后院配殿 / 耳房 (small): 炕 one side, 方桌 + 椅 in the middle, 柜 the other side
    const i = mid, x = cx(i);
    table(x, zb + 0.9, 0.8, 0.8, 0.84); chair(x - 0.7, zb + 0.9, 1); chair(x + 0.7, zb + 0.9, 1);
    if (nb >= 3) { kang(AX[nb - 1] + 0.1, zb, AX[nb] - 0.1, zb + Math.min(1.6, deep * 0.55)); guizi(cx(0), zb + 0.05, 0.95); }
  }
}
