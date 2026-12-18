// area: B 东六宫 (hark2, 2026-12-17). 六宫 院墙 with their 随墙琉璃门 (only 景仁门 open; the other five closed until their palaces are
// built), the 东一长街 / 东二长街 / 横巷 stone strips, and 景仁宫: 门内石影壁, 东西配殿, 后殿 (硬山), 前后院隔墙, 甬道. The 景仁宫 正殿 is
// a kit building (world.js). Parts from lib/kit.js (B-zone parts); data from data/zone-b.js. All sizes est.
import { makeArea, finish } from "./common.js";
import { platform, rectPoly, ground } from "../parts.js";
import { B_PALACES, B_STREETS, B_JINGREN, B_WALL } from "../../data/zone-b.js";
export function build(ctx) {
  const A = makeArea(ctx, "dongliugong"), { K, cols } = A, KIT = ctx.KIT, BM = KIT.bMaterials(K);
  const wall = { h: B_WALL.h, t: B_WALL.t, xiajian: B_WALL.xiajian };
  const GATE_W = 5.4;
  // streets: dressed-stone strips (the slice's paving ground is under everything)
  for (const s of B_STREETS) ground(K, s.box, 0.008, { mat: BM.pave, tile: 2.8 });
  // 院墙 + 宫门 for all six 院 (layout); a gap the width of the gate in the south wall
  for (const p of B_PALACES) {
    KIT.yuanqiangBox(K, p.box, [{ side: "S", at: p.gateAt[0], w: GATE_W }], wall, cols);
    KIT.liulimen(K, { x: p.gateAt[0], y: 0, z: p.gateAt[1], rot: 0, leaves: p.id === "jingren" ? "open" : "closed" }, cols);
  }
  // 景仁宫
  const J = B_JINGREN;
  KIT.yingbi(K, { x: J.yingbi.x, y: 0, z: J.yingbi.z, rot: J.yingbi.rot, w: J.yingbi.w, h: J.yingbi.h, style: J.yingbi.style }, cols);
  for (const d of J.peidian) KIT.yingshanHall(K, { x: d.x, y: 0, z: d.z, rot: d.rot, bays: d.bays, depth: d.depth, colH: 3.6, lang: 1.4, taiH: 0.45 }, cols);
  const H = J.houdian;
  KIT.yingshanHall(K, { x: H.x, y: 0, z: H.z, rot: H.rot, bays: H.bays, depth: H.depth, colH: 4.0, lang: 1.6, taiH: 0.5, stairs: [3.0] }, cols);
  // 前后院隔墙: from the side walls to the 正殿 台明 ends (x 79.4 / 107.4), a door-width opening in each run
  const jr = B_PALACES.find((p) => p.id === "jingren"), [x0, , x1] = jr.box, gz = J.gewall.z, ow = J.gewall.openW, gw = { h: J.gewall.h, t: 0.8, xiajian: 0.9 };
  const hallX0 = 79.2, hallX1 = 107.6, mW = (x0 + hallX0) / 2, mE = (hallX1 + x1) / 2;
  KIT.yuanqiang(K, [x0 + 0.5, gz], [mW - ow / 2, gz], gw, cols); KIT.yuanqiang(K, [mW + ow / 2, gz], [hallX0, gz], gw, cols);
  KIT.yuanqiang(K, [hallX1, gz], [mE - ow / 2, gz], gw, cols); KIT.yuanqiang(K, [mE + ow / 2, gz], [x1 - 0.5, gz], gw, cols);
  // 甬道: raised stone walks (0.12 m)
  for (const [cx, zs, w, len] of J.yongdao) platform(K, rectPoly(cx - w / 2, zs - len, cx + w / 2, zs), 0, 0.12, { simple: true, noBorder: true, topMat: BM.step, sideMat: BM.step, colliders: cols });
  return finish(A);
}
