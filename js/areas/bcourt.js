// B 区 shared court builder (hark2): one 宫院 from a fitted court record (data/zone-b.js B_COURTS) using the B-zone kit parts.
// 院墙 + 宫门 + 影壁 + 配殿 + 后殿 + 后院配殿 + 卡墙 + 甬道; 延禧宫 builds 灵沼轩 (遗构现状) instead of a 正殿. Sizes est.
import { platform, rectPoly, ground } from "../parts.js";
import { liulimenAuto, yingshanEnter, smallGate } from "../bdoors.js";   // 第七轮: 宫门 open on approach
import { furnish } from "../bfurnish.js";   // 2026-12-19: 配殿 / 后殿 / 后院配殿 陈设

export function buildStreets(K, BM, streets) {
  for (const s of streets) ground(K, s.box, 0.008, { mat: BM.pave, tile: 2.8 });
}

export function buildCourt(K, KIT, BM, c, wall, cols, A) {
  const [x0, z0, x1, z1] = c.box, T = wall.t, inX0 = x0 + T / 2, inX1 = x1 - T / 2;
  // 院墙: gate gap in the south wall; open sides left out (connected courts); link walls
  const gaps = [];
  if (c.gate) gaps.push({ side: "S", at: c.gateAt[0], w: 5.4 });
  for (const sd of c.open) gaps.push({ side: sd, at: sd === "S" || sd === "N" ? (x0 + x1) / 2 : (z0 + z1) / 2, w: (sd === "S" || sd === "N" ? x1 - x0 : z1 - z0) + T + 0.2 });
  KIT.yuanqiangBox(K, c.box, gaps, wall, cols);
  for (const [a, b] of c.link) KIT.yuanqiang(K, a, b, wall, cols);
  if (c.gate) {
    if (A) liulimenAuto(KIT, K, cols, { x: c.gateAt[0], y: 0, z: c.gateAt[1], rot: 0 }, A);
    else KIT.liulimen(K, { x: c.gateAt[0], y: 0, z: c.gateAt[1], rot: 0, leaves: "open" }, cols);
    KIT.yingbi(K, { x: c.yingbi.x, y: 0, z: c.yingbi.z, rot: 0, style: c.yingbi.style }, cols);
  }
  const YH0 = (q) => (A ? yingshanEnter(KIT, K, cols, q, A) : KIT.yingshanHall(K, q, cols));   // 第七轮补: 房门走近自动开
  const YH = (q, kind) => { YH0(q); if (A && kind && !/[?&]nofurn\b/.test(location.search)) furnish(K, kind, q, cols); };
  for (const d of c.pei) YH({ x: d.x, y: 0, z: d.z, rot: d.rot, bays: d.bays, depth: d.depth, colH: 3.6, lang: 1.4, taiH: 0.45 }, "pei");
  for (const d of c.wings) YH({ x: d.x, y: 0, z: d.z, rot: d.rot, bays: d.bays, depth: d.depth, colH: 3.2, lang: 1.0, taiH: 0.4, stairs: [2.2] }, "wing");
  const H = c.hou;
  YH({ x: H.x, y: 0, z: H.z, rot: 0, bays: H.bays, depth: H.depth, colH: 4.0, lang: 1.6, taiH: 0.5, stairs: [3.0], roof: H.roof === "xieshan" ? "xieshan" : "yingshan", through: H.through }, "hou");
  // 卡墙 on the 正殿 back line, a 1.8 m opening in each run
  if (c.kaqiang) {
    const { z, h, openW } = c.kaqiang, gw = { h, t: 0.8, xiajian: 0.9 }, hx0 = c.hall.x0 - 0.2, hx1 = c.hall.x1 + 0.2;
    // opening next to the 正殿 山墙 (clear of the 后院配殿 along the side walls)
    for (const [a, b, o0] of [[inX0 + 0.4, hx0, hx0 - 0.4 - openW], [hx1, inX1 - 0.4, hx1 + 0.4]]) {
      if (o0 - a > 0.3) KIT.yuanqiang(K, [a, z], [o0, z], gw, cols);
      if (b - (o0 + openW) > 0.3) KIT.yuanqiang(K, [o0 + openW, z], [b, z], gw, cols);
      if (A) smallGate(KIT, K, cols, { x: o0 + openW / 2, y: 0, z, rot: 0, w: openW, h: Math.min(2.7, h - 0.5) }, A);   // 2026-12-24 卡墙小门门扇
    }
  }
  // 穿堂 卡墙: walls from the 后殿 山墙 to the side walls (the hall is the way through)
  if (c.chuanKa) {
    const hx = H.L / 2 + 0.9, gw = { h: c.chuanKa.h, t: 0.8, xiajian: 0.9 };
    KIT.yuanqiang(K, [inX0 + 0.4, c.chuanKa.z], [H.x - hx, c.chuanKa.z], gw, cols);
    KIT.yuanqiang(K, [H.x + hx, c.chuanKa.z], [inX1 - 0.4, c.chuanKa.z], gw, cols);
  }
  for (const [cx, zs, w, len] of c.yongdao) platform(K, rectPoly(cx - w / 2, zs - len, cx + w / 2, zs), 0, 0.12, { simple: true, noBorder: true, topMat: BM.step, sideMat: BM.step, colliders: cols });
  if (c.ruin) lingzhaoxuan(K, BM, c.ruin, cols);
}

// 灵沼轩 (延禧宫, 1909–1911 未完工): stone lower storey in a pool, the iron frame of the upper storey left exposed — built as the ruin
// stands today. Footprint from the ledger (16.3 × 11.7 m, model-fit); every height, opening and the pool size est.
function lingzhaoxuan(K, BM, r, cols) {
  const THREE = K.THREE, C = (h) => new THREE.Color(h).convertSRGBToLinear();
  const iron = K.M._Biron || (K.M._Biron = K.mat({ color: C(0x2e2c2a), roughness: 0.55, metalness: 0.6, name: "b_iron" }));
  const stone = K.M._Bstone || (K.M._Bstone = K.mat({ color: C(0xc2bcae), roughness: 0.82, name: "b_stone_old" }));
  const water = K.M._Bwater || (K.M._Bwater = K.mat({ color: C(0x3d5650), roughness: 0.12, metalness: 0.1, name: "b_water" }));
  const [cx, cz] = r.at, hx = r.w / 2, hz = r.d / 2, P = 1.6;   // pool margin, est.
  const B = (m, a, b, c, d, e, f, uv) => K.box(m, cx + a, b, cz + c, cx + d, e, cz + f, false, uv ? K.boxUV(uv) : null);
  const Col = (a, b, c, d, e, f) => cols && cols.push([cx + a, b, cz + c, cx + d, e, cz + f]);
  // pool: rim (marble parapet) + water plane
  B(water, -hx - P, 0, -hz - P, hx + P, 0.25, hz + P, 2);
  for (const [a, c, d, f] of [[-hx - P - 0.5, -hz - P - 0.5, hx + P + 0.5, -hz - P], [-hx - P - 0.5, hz + P, hx + P + 0.5, hz + P + 0.5], [-hx - P - 0.5, -hz - P, -hx - P, hz + P], [hx + P, -hz - P, hx + P + 0.5, hz + P]]) {
    B(stone, a, 0, c, d, 0.75, f, 1.6); Col(a, 0, c, d, 0.75, f);
  }
  Col(-hx - P, 0, -hz - P, hx + P, 1.2, hz + P);   // the pool is not walkable
  // lower storey: stone podium, piers with openings, cornice
  B(stone, -hx, 0, -hz, hx, 1.0, hz, 2);
  const nx = 5, nz = 3, H1 = 5.2;
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) { const x = -hx + (i * r.w) / nx; B(stone, x - 0.45, 1.0, s * hz - 0.45, x + 0.45, 1.0 + H1, s * hz + 0.45, 1.6); }
  for (let j = 0; j <= nz; j++) for (const s of [-1, 1]) { const z = -hz + (j * r.d) / nz; B(stone, s * hx - 0.45, 1.0, z - 0.45, s * hx + 0.45, 1.0 + H1, z + 0.45, 1.6); }
  for (let i = 0; i < nx; i++) for (const s of [-1, 1]) { const xa = -hx + (i * r.w) / nx + 0.45, xb = -hx + ((i + 1) * r.w) / nx - 0.45;
    B(stone, xa, 1.0, s * hz - 0.3, xb, 1.9, s * hz + 0.3, 1.6); B(stone, xa, 1.0 + H1 - 1.4, s * hz - 0.3, xb, 1.0 + H1, s * hz + 0.3, 1.6);
    B(K.M.dark, xa + 0.05, 1.9, s * hz - 0.05, xb - 0.05, 1.0 + H1 - 1.4, s * hz + 0.05, false); }
  for (let j = 0; j < nz; j++) for (const s of [-1, 1]) { const za = -hz + (j * r.d) / nz + 0.45, zb = -hz + ((j + 1) * r.d) / nz - 0.45;
    B(stone, s * hx - 0.3, 1.0, za, s * hx + 0.3, 1.9, zb, 1.6); B(stone, s * hx - 0.3, 1.0 + H1 - 1.4, za, s * hx + 0.3, 1.0 + H1, zb, 1.6);
    B(K.M.dark, s * hx - 0.05, 1.9, za + 0.05, s * hx + 0.05, 1.0 + H1 - 1.4, zb - 0.05, false); }
  B(stone, -hx - 0.4, 1.0 + H1, -hz - 0.4, hx + 0.4, 1.0 + H1 + 0.45, hz + 0.4, 2);   // 腰檐 / floor slab
  // upper storey: exposed iron frame + railing (unfinished)
  const y2 = 1.0 + H1 + 0.45, H2 = 4.2;
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) { const x = -hx + 0.3 + (i * (r.w - 0.6)) / nx; B(iron, x - 0.12, y2, s * (hz - 0.3) - 0.12, x + 0.12, y2 + H2, s * (hz - 0.3) + 0.12, false); }
  for (let j = 1; j < nz; j++) for (const s of [-1, 1]) { const z = -hz + 0.3 + (j * (r.d - 0.6)) / nz; B(iron, s * (hx - 0.3) - 0.12, y2, z - 0.12, s * (hx - 0.3) + 0.12, y2 + H2, z + 0.12, false); }
  for (const y of [y2 + H2 - 0.2, y2 + H2 * 0.5]) {
    for (const s of [-1, 1]) { B(iron, -hx + 0.2, y, s * (hz - 0.3) - 0.08, hx - 0.2, y + 0.2, s * (hz - 0.3) + 0.08, false); B(iron, s * (hx - 0.3) - 0.08, y, -hz + 0.2, s * (hx - 0.3) + 0.08, y + 0.2, hz - 0.2, false); }
  }
  for (let i = 1; i < nx; i++) { const x = -hx + 0.3 + (i * (r.w - 0.6)) / nx; B(iron, x - 0.07, y2 + H2 - 0.2, -hz + 0.3, x + 0.07, y2 + H2, hz - 0.3, false); }
  for (const s of [-1, 1]) { B(iron, -hx - 0.3, y2 + 0.9, s * (hz + 0.3) - 0.04, hx + 0.3, y2 + 1.0, s * (hz + 0.3) + 0.04, false); B(iron, s * (hx + 0.3) - 0.04, y2 + 0.9, -hz - 0.3, s * (hx + 0.3) + 0.04, y2 + 1.0, hz + 0.3, false); }
}
// 第四轮: steps from the 日精门 / 月华门 台 (0.6 m, the 后三宫 庑 platform; the gate kit reaches x ±60.6) down to the 长街, 3 × 0.2 m, 6 m wide. est.
export function gateSteps(K, BM, cols, s, z) {
  for (let i = 0; i < 3; i++) {
    const x0 = s * (60.5 + i * 0.4), x1 = s * (60.5 + (i + 1) * 0.4), y = 0.6 - (i + 1) * 0.2 + 0.2;
    K.box(BM.step, Math.min(x0, x1), 0, z - 3.0, Math.max(x0, x1), y, z + 3.0, false, K.boxUV(1.2));
    cols.push([Math.min(x0, x1), 0, z - 3.0, Math.max(x0, x1), y, z + 3.0]);
  }
}
