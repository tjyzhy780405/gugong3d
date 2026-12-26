// area: 御花园 + 神武门 城台 — 2026-12-17. Garden walls (x ±67.5, z −831…−922, est. from the ledger's 135 × 89 m), 钦安殿 汉白玉台基,
// 堆秀山 (procedural rock pile, not climbable), ancient trees (procedural 柏, est. positions), the lane behind the garden, the 神武门 城台
// (three passages, rectangular-arched, est.) and the north palace wall. 天一门 / 承光门 / 顺贞门, the four pavilions and 御景亭 are not modelled.
import { makeArea, finish } from "./common.js";
import { platform, rectPoly, stair, gongqiang, boxC } from "../parts.js";
import { ROW_VARIANTS } from "../../data/buildings.js";
import { baosha } from "../pavilion.js";
import { plaqueMat } from "../interior.js";
import { lionPair, birdCage, taihuRock } from "../props.js";
// smooth lumpy deformation: a function of the vertex direction, so the triangles that share a corner stay joined
function lump(p, a, ph, sx, sy, sz) {
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    const f = 1 + a * (Math.sin(3.1 * x + ph) * Math.cos(2.7 * z - ph) + Math.sin(2.3 * y + 1.7 * x + ph * 0.5));
    p.setXYZ(k, x * f * sx, y * f * sy, z * f * sz);
  }
}
// small deterministic RNG
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const PAV = [[52.5, -878.8], [-54.6, -878.0], [53.4, -908.7], [-53.5, -908.3]];
// [x, z, h, x half, z south, z north, stairs]: 万春亭 / 千秋亭 cross-plan 台基 reaching the 抱厦 ends; 浮碧亭 / 澄瑞亭 bridge over the pond
const PAVB = [[52.5, -878.8, 1.3, 7.4, 7.4, 7.4, "nsew"], [-54.6, -878.0, 1.3, 7.4, 7.4, 7.4, "nsew"], [53.4, -908.7, 1.05, 4.0, 6.8, 4.0, "ns"], [-53.5, -908.3, 1.05, 4.0, 6.8, 4.0, "ns"]];   // h = 台基 incl. the kit 台明 (floor level)
// ponds under 浮碧亭 / 澄瑞亭 (E–W pools crossed by the pavilion bridge; size est.): [x, z, half x, half z]
const PONDS = [[53.4, -908.7, 11.0, 3.6], [-53.5, -908.3, 11.0, 3.6]];
// 2026-12-25 Muse: 城台按 dpm 2019 实测 50.18 × 26.46 m (was est. 80 × 18, 太宽太浅: 城楼台基几乎占满台顶、前后无路, 南面巷道只剩 3.6 m).
// Centre shifted 6 m north of the ledger anchor so the south face leaves a 5.4 m lane behind 顺贞门 and the north face leaves 5.2 m to the moat bank.
export const CT = { z0: -956.8, z1: -930.4, hx: 25.09, h: 9.0, holes: [[0, 5.4, 7.4], [-12.5, 4.4, 6.4], [12.5, 4.4, 6.4]] };
export function build(ctx) {
  const A = makeArea(ctx, "garden"), { K, cols } = A, T = ctx.THREE, M = K.M;
  // ---- walls
  for (const s of [-1, 1]) {
    // 2026-12-18 hark2 (协调方第六轮授权): 琼苑东 / 西门 opening (5.2 m at z −836.35) in this wall and 长康左 / 右门 opening (5.2 m at
    // x 64.0 / −63.7) in the short wall below; the 随墙门 are built by the B 区 (data/zone-b-inner.js b_wumen). Nothing else changed.
    gongqiang(K, [s * 67.5, -831.0], [s * 67.5, -833.75], { h: 6.5, t: 1.0 }, cols);
    gongqiang(K, [s * 67.5, -838.95], [s * 67.5, -925.0], { h: 6.5, t: 1.0 }, cols);
    { const cx = s > 0 ? 64.0 : -63.7; gongqiang(K, [s * 59.5, -831.0], [cx - s * 2.6, -831.0], { h: 6.5, t: 1.0 }, cols); gongqiang(K, [cx + s * 2.6, -831.0], [s * 67.5, -831.0], { h: 6.5, t: 1.0 }, cols); }
    // 顺贞门: centre gate x −0.5 (column lines ±1.9), side gates at x 6.5 / −7.5 (±1.6); wall pieces between (est.)
    const c = -0.5, e = s > 0 ? 6.5 : -7.5;
    gongqiang(K, [c + s * 2.0, -925.0], [e - s * 1.7, -925.0], { h: 6.5, t: 1.0 }, cols);
    gongqiang(K, [e + s * 1.7, -925.0], [s * 67.5, -925.0], { h: 6.5, t: 1.0 }, cols);
    gongqiang(K, [s * 67.5, -925.0], [s * 67.5, -933.0], { h: 6.5, t: 1.0 }, cols);   // close the lane ends (to the north wall inner face)
  }
  // ---- 钦安殿 台基 1.4 m (est.)
  platform(K, rectPoly(-13.0, -907.3, 13.0, -892.3), 0, 1.4, { colliders: cols });
  stair(K, { head: [0, -892.3], out: [0, 1], w: 5.0, y0: 0, y1: 1.4, n: 8, tread: 0.32, yulu: 1.6, cw: 0.5 }, cols);
  // garden paths (stone)
  K.box(M.paveStone, -2.0, 0, -885.0, 2.0, 0.012, -836.0, false, K.boxUV(2.0));
  for (const s of [-1, 1]) K.box(M.paveStone, Math.min(s * 20, s * 60), 0, -887.0, Math.max(s * 20, s * 60), 0.012, -884.0, false, K.boxUV(2.0));
  // 钦安殿 院 wall (est.), 天一门 in its south side (kit)
  for (const s of [-1, 1]) {
    gongqiang(K, [s * 5.0, -871.6], [s * 19.0, -871.6], { h: 4.5, t: 0.8 }, cols);
    gongqiang(K, [s * 19.0, -871.6], [s * 19.0, -914.2], { h: 4.5, t: 0.8 }, cols);
  }
  // 院 north side on the 承光门 line (ledger 承光门 anchor z −914.2; was −918 est.); 承光门 (kit, x −0.2, column lines ±1.9) in it
  gongqiang(K, [-19.0, -914.2], [-2.2, -914.2], { h: 4.5, t: 0.8 }, cols);
  gongqiang(K, [1.8, -914.2], [19.0, -914.2], { h: 4.5, t: 0.8 }, cols);
  // pavilion 台基 (est.): 万春亭 / 千秋亭 1.0 m, 浮碧亭 / 澄瑞亭 0.8 m, steps south and north
  for (const [x, z, h, r, zs, zn, st] of PAVB) {
    if (st === "nsew") {   // 十字: two crossing arms 4.6 m wide plus the square core
      platform(K, rectPoly(x - 4.6, z - 4.6, x + 4.6, z + 4.6), 0, h, { colliders: cols, simple: true });
      platform(K, rectPoly(x - r, z - 2.4, x + r, z + 2.4), 0, h, { colliders: cols, simple: true });
      platform(K, rectPoly(x - 2.4, z - r, x + 2.4, z + r), 0, h, { colliders: cols, simple: true });
    } else platform(K, rectPoly(x - r, z - zn, x + r, z + zs), 0, h, { colliders: cols, simple: true });
    if (st.includes("s")) stair(K, { head: [x, z + zs], out: [0, 1], w: 3.0, y0: 0, y1: h, n: Math.round(h / 0.15), tread: 0.3, cw: 0.4 }, cols);
    if (st.includes("n")) stair(K, { head: [x, z - zn], out: [0, -1], w: 3.0, y0: 0, y1: h, n: Math.round(h / 0.15), tread: 0.3, cw: 0.4 }, cols);
    if (st.includes("e")) stair(K, { head: [x + r, z], out: [1, 0], w: 3.0, y0: 0, y1: h, n: Math.round(h / 0.15), tread: 0.3, cw: 0.4 }, cols);
    if (st.includes("w")) stair(K, { head: [x - r, z], out: [-1, 0], w: 3.0, y0: 0, y1: h, n: Math.round(h / 0.15), tread: 0.3, cw: 0.4 }, cols);
  }
  // ponds: water surface, 汉白玉 curb round each half (the bridge platform splits it), invisible 1.1 m colliders on the curb
  const water = K.mat({ color: new T.Color(0x14302b).convertSRGBToLinear(), roughness: 0.12, metalness: 0.0, envMapIntensity: 0.55, name: "v2_water" });
  for (const [x, z, hx, hz] of PONDS) for (const s of [-1, 1]) {
    const a = x + s * 4.0, b = x + s * hx, x0 = Math.min(a, b), x1 = Math.max(a, b);
    K.box(water, x0, 0.0, z - hz, x1, 0.18, z + hz, false);
    for (const [u0, v0, u1, v1] of [[x0, z - hz - 0.4, x1, z - hz], [x0, z + hz, x1, z + hz + 0.4], s > 0 ? [x1, z - hz - 0.4, x1 + 0.4, z + hz + 0.4] : [x0 - 0.4, z - hz - 0.4, x0, z + hz + 0.4]]) {
      K.box(M.marble || M.paveStone, u0, 0, v0, u1, 0.45, v1, false, K.boxUV(1.5)); boxC(cols, u0, 0, v0, u1, 1.1, v1);
    }
  }
  // ---- 绛雪轩 (east, faces west): 五间 硬山 body (row module) + 卷棚歇山 抱厦 to the west (gable simplified); ledger anchor x 60.1, z −851.8
  platform(K, rectPoly(53.0, -861.0, 65.5, -842.6), 0, 0.6, { colliders: cols, simple: true });
  A.rows.run("jxx", ROW_VARIANTS.jxx, [61.5, -842.9], [61.5, -860.7], 5, -1, 0.6, cols);
  stair(K, { head: [53.0, -851.8], out: [-1, 0], w: 4.0, y0: 0, y1: 0.6, n: 4, tread: 0.32, cw: 0.4 }, cols);
  { const g = new T.Group(); g.position.set(58.0, 0.6, -851.8); g.rotation.y = -Math.PI / 2; A.extra = (A.extra || []).concat([g]);
    baosha(g, { yt: 0, eTop: 3.9 }, { dir: 0, d0: 0, d1: 4.6, w: 6.4, rise: 1.4, M }); }
  // ---- 养性斋 (west, faces east): 凹形 — main N–S row 7 bays + two 2-bay wings east (two storeys simplified to one tall storey); anchor −62.0, −850.6
  platform(K, rectPoly(-67.0, -863.2, -51.5, -838.0), 0, 0.6, { colliders: cols, simple: true });
  A.rows.run("yxz", ROW_VARIANTS.yxz, [-63.5, -838.0], [-63.5, -863.2], 7, 1, 0.6, cols);
  A.rows.run("yxz", ROW_VARIANTS.yxz, [-60.0, -841.5], [-51.5, -841.5], 2, 1, 0.6, cols);
  A.rows.run("yxz", ROW_VARIANTS.yxz, [-60.0, -859.7], [-51.5, -859.7], 2, -1, 0.6, cols);
  stair(K, { head: [-51.5, -850.6], out: [1, 0], w: 4.0, y0: 0, y1: 0.6, n: 4, tread: 0.32, cw: 0.4 }, cols);
  // ---- 堆秀山: rock pile at x 29.1, z −915.8 (ledger 19.3 × 15.1 m), up to ~11 m (est.)
  const rock = K.mat({ color: new T.Color(0x8a8378).convertSRGBToLinear(), roughness: 0.95, name: "v2_rock" });
  const R = rng(7), cx = 29.1, cz = -914.5, hx = 9.6, hz = 6.8;
  for (let i = 0; i < 70; i++) {
    const u = R() * 2 - 1, v = R() * 2 - 1; if (u * u + v * v > 1) { i--; continue; }
    const rr = 1 - Math.sqrt(u * u + v * v), y = rr * 9.0 * (0.6 + 0.4 * R()), sz = 1.4 + R() * 2.6;
    if (cz + v * hz > -907.5 && cx + u * hx > 17 && cx + u * hx < 39 && y < 8.2) continue;   // 御景亭蹬道走廊留空
    const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position;
    const sx = 1 + R() * 0.6, sy = 0.55 + R() * 0.4, ph = R() * 6.28; lump(p, 0.16, ph, sx, sy, 1);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new T.Matrix4().compose(new T.Vector3(cx + u * hx, y, cz + v * hz), new T.Quaternion().setFromEuler(new T.Euler(R() * 3, R() * 3, R() * 3)), new T.Vector3(sz, sz, sz));
    K.addGeo(rock, ng, m, false); g.dispose(); ng.dispose();
  }
  // 堆秀山碰撞: 主体 + 南侧蹬道走廊两侧 (走廊内由台阶碰撞承托)
  boxC(cols, cx - hx - 1.5, 0, cz - hz - 1.5, cx + hx + 1.5, 9.0, -906.4);
  boxC(cols, cx - hx - 1.5, 0, -906.4, 18.6, 9.0, cz + hz + 1.5);
  boxC(cols, 37.4, 0, -906.4, cx + hx + 1.5, 9.0, cz + hz + 1.5);
  // ---- 御景亭小路 + 蹬道 (2026-12-25 Muse): 石板路自东西主路 (z -885.5) 南行至山脚, 沿南面西上 50 级至亭台
  {
    const slab = M.paveStone;
    for (let z = -887.5; z > -904.5; z -= 1.05) K.box(slab, 35.1, 0, z - 0.48, 36.9, 0.07, z + 0.48, false, K.boxUV(1.2));
    for (let x = 35.5; x < 37.6; x += 1.05) K.box(slab, x - 0.48, 0, -905.9, x + 0.48, 0.07, -904.1, false, K.boxUV(1.2));
    const N = 50, xTop = 20.4, zSt = -905.2, rise = 9.0 / N, tread = (36.4 - xTop) / N;
    for (let i = 0; i < N; i++) {
      const x1 = 36.4 - i * tread, x0 = x1 - tread, yT = (i + 1) * rise;
      K.box(M.step || slab, x0, 0, zSt - 0.85, x1 + 0.03, yT, zSt + 0.85, false, K.boxUV(1.0));   // 2026-12-26 台阶做实心石基, 不再悬空薄板
      boxC(cols, x0, 0, zSt - 0.85, x1 + 0.03, yT, zSt + 0.85);
      if (i % 4 === 0) {  // 栏杆望柱 (汉白玉, 龙头柱头同全城栏杆形制简化为柱身+圆头座)
        K.box(M.marble || slab, x0 + 0.05, yT, zSt + 0.72, x0 + 0.27, yT + 0.92, zSt + 0.94, false, K.boxUV(0.6));
        boxC(cols, x0 + 0.05, yT, zSt + 0.72, x0 + 0.27, yT + 0.92, zSt + 0.94);
      }
    }
    // 扶手斜梁
    { const g = new T.CylinderGeometry(0.055, 0.055, Math.hypot(36.4 - xTop, 9.0), 8);
      g.rotateZ(Math.atan2(36.4 - xTop, 9.0));
      const mt = new T.Matrix4().makeTranslation((36.4 + xTop) / 2, 4.5 + 0.95, zSt + 0.83);
      K.addGeo(M.marble || slab, g, mt, false); g.dispose(); }
    // 山顶平台 (2026-12-26 改线): 蹬道顶西端落台 → 沿西侧北行 → 北侧东行至御景亭南.
    // 原 L 形平台东伸压在蹬道上方, 爬到 x~25 头顶撞平台底板 (净高不足) 上不去; 平台不再压蹬道.
    K.box(slab, 19.6, 8.55, -906.1, 23.0, 9.02, -904.3, false, K.boxUV(1.2));          // 落台
    K.box(slab, 19.6, 8.55, -911.2, 23.0, 9.02, -906.1, false, K.boxUV(1.2));          // 西侧北行
    K.box(slab, 23.0, 8.55, -911.2, 30.8, 9.02, -908.6, false, K.boxUV(1.2));          // 北侧东行至亭南
    boxC(cols, 19.6, 8.4, -906.1, 20.9, 9.02, -904.3);   // 落台碰撞只在蹬道顶端, 免得压住最后几级净高
    boxC(cols, 19.6, 8.4, -911.2, 23.0, 9.02, -906.1);
    boxC(cols, 23.0, 8.4, -911.2, 30.8, 9.02, -908.6);
    // 落台南缘石裙垂到蹬道坡面 (视觉承托, 不悬空)
    for (let x = 20.0; x < 22.8; x += 1.05) { const yS = Math.max(0.4, (36.4 - x) / 16 * 9.0); K.box(slab, x, yS - 0.4, -904.62, x + 1.02, 8.58, -904.3, false, K.boxUV(1.0)); }
    for (let x = 20.2; x < 22.8; x += 1.7) { K.box(M.marble || slab, x, 9.02, -904.55, x + 0.22, 9.94, -904.33, false, K.boxUV(0.6)); boxC(cols, x, 9.02, -904.55, x + 0.22, 9.94, -904.33); }
    for (let z = -905.2; z > -910.8; z -= 1.7) { K.box(M.marble || slab, 19.68, 9.02, z - 0.22, 19.9, 9.94, z, false, K.boxUV(0.6)); }   // 落台/西行道西缘栏杆
    boxC(cols, 19.6, 9.02, -911.2, 19.9, 9.94, -904.3);
  }
  // ---- 院落摆设 (2026-12-25 Muse, 位置估计): 钦安殿前石狮, 太湖石散置, 万春/千秋亭廊下挂鸟笼
  lionPair(K, cols, 0, 0, -889.6, 0, 4.6, 1.0);
  taihuRock(K, cols, -24.5, 0, -895.5, 0.7, 1.15, 21);
  taihuRock(K, cols, 24.0, 0, -876.5, 2.2, 0.95, 37);
  taihuRock(K, cols, -38.5, 0, -913.5, 4.0, 1.05, 53);
  taihuRock(K, cols, 44.5, 0, -918.5, 1.1, 0.9, 71);
  birdCage(K, cols, 48.6, 2.55, -872.6, 0.3, 1, false);
  birdCage(K, cols, -50.7, 2.55, -871.8, -0.3, 1, false);
  birdCage(K, cols, 55.2, 0, -866.5, -0.6, 1, true);
  // ---- ancient trees (柏): trunk + clumped crowns, est. positions (the garden is full of old cypresses / pines)
  const bark = K.mat({ color: new T.Color(0x5b4a3c).convertSRGBToLinear(), roughness: 0.95, name: "v2_bark" });
  const leaf = K.mat({ color: new T.Color(0x34492c).convertSRGBToLinear(), roughness: 0.9, name: "v2_leaf" });
  const TR = rng(11), spots = [];
  for (const s of [-1, 1]) for (const z of [-842, -852, -862, -874, -896, -906]) for (const x of [28, 40, 56]) spots.push([s * x + (TR() - 0.5) * 4, z + (TR() - 0.5) * 3]);
  spots.push([-3.5, -868.5], [3.5, -868.5]);   // pair in front of 天一门 (连理柏, position est.)
  for (const [x, z] of spots) {
    if (Math.abs(x - cx) < hx + 3 && Math.abs(z - cz) < hz + 3) continue;
    if (PAV.some(([px, pz]) => Math.hypot(x - px, z - pz) < 14)) continue;
    if ((x > 51 && x < 67 && z < -840 && z > -863) || (x < -50 && x > -68 && z < -836 && z > -865)) continue;   // 绛雪轩 / 养性斋
    const h = 4.0 + TR() * 3.0, r = 0.3 + TR() * 0.3, lean = (TR() - 0.5) * 0.25;
    const tg = new T.CylinderGeometry(r * 0.7, r, h, 7, 1), mt = new T.Matrix4().makeRotationZ(lean); mt.setPosition(x + Math.sin(-lean) * h / 2, h / 2, z);
    K.addGeo(bark, tg, mt, false); tg.dispose();
    boxC(cols, x - r - 0.1, 0, z - r - 0.1, x + r + 0.1, h, z + r + 0.1);
    const top = [x + Math.sin(-lean) * h, h, z], n = 5 + Math.floor(TR() * 4);
    for (let k = 0; k < n; k++) {
      const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position;
      lump(p, 0.12, TR() * 6.28, 1, 1, 1);
      const ng = g.toNonIndexed(); ng.computeVertexNormals();
      const sc = 1.6 + TR() * 1.6, a = TR() * 6.28, d = TR() * 2.2;
      const m = new T.Matrix4().compose(new T.Vector3(top[0] + Math.cos(a) * d, top[1] - 0.5 + TR() * 3.2, top[2] + Math.sin(a) * d), new T.Quaternion(), new T.Vector3(sc, sc * 0.85, sc));
      K.addGeo(leaf, ng, m, false); g.dispose(); ng.dispose();
    }
  }
  // ---- 神武门 城台 (50.18 × 26.4 × 9 m, dpm 2019) with three passages, red plaster; top paved, ~3.3 m terrace round the 城楼台基
  const { z0, z1, hx: W, h: Hc, holes } = CT;
  const sh = new T.Shape(); sh.moveTo(-W, 0);
  for (const [x, w, hh] of holes.slice().sort((p, q) => p[0] - q[0])) {   // passages as notches in the outline (no holes on the edge)
    const r = w / 2, ys = hh - r; sh.lineTo(x - r, 0); sh.lineTo(x - r, ys); sh.absarc(x, ys, r, Math.PI, 0, true); sh.lineTo(x + r, 0);
  }
  sh.lineTo(W, 0); sh.lineTo(W, Hc); sh.lineTo(-W, Hc); sh.lineTo(-W, 0);
  const eg = new T.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false, curveSegments: 10 });
  const em = new T.Matrix4().makeTranslation(0, 0, z0);
  K.addGeo(M.gq, eg, em, false, (p, n) => (Math.abs(n.z) > 0.5 ? [p.x / 6, p.y / 6] : [p.z / 6, p.y / 6])); eg.dispose();
  K.box(M.pave, -W, Hc, z0, W, Hc + 0.05, z1, false, K.boxUV(3.0));
  for (const [x0, x1] of [[-W, -14.7], [-10.3, -2.7], [2.7, 10.3], [14.7, W]]) boxC(cols, x0, 0, z0, x1, Hc, z1);
  for (const [x, w, hh] of holes) boxC(cols, x - w / 2, hh - 0.6, z0, x + w / 2, Hc, z1);
  // 城台 top parapets (low, est.)
  for (const [zz] of [[z0 + 0.4], [z1 - 0.4]]) { K.box(M.brick, -W, Hc, zz - 0.4, W, Hc + 1.1, zz + 0.4, false, K.boxUV(3.0)); boxC(cols, -W, Hc, zz - 0.4, W, Hc + 1.1, zz + 0.4); }
  // north palace wall either side of the 城台 (10 m, est.)
  // 2026-12-17 hark2 (协调方授权): grey 城砖 like the rest of the 宫城城墙 (was M.gq red)
  for (const s of [-1, 1]) { const a = Math.min(s * W, s * 132), b = Math.max(s * W, s * 132); K.box(M.brick, a, 0, -942, b, 9.0, -933, false, K.boxUV(2.0)); boxC(cols, a, 0, -942, b, 9.0, -933); }
  // 顺贞门 匾额 (Canvas text; the 随墙门 kit carries none): centre gate x −0.5, south face
  { const me = new T.Mesh(new T.PlaneGeometry(1.5, 0.46), plaqueMat("顺贞门")); me.position.set(-0.5, 3.5, -923.02); me.rotation.x = -0.1; (A.extra = A.extra || []).push(me); }
  return finish(A);
}
