// area: B 外围东 / 西 (hark2, 阶段三). 城墙 from the NE / NW to the SE / SW 角楼城台 with the 东华门 / 西华门 城台, the two 角楼城台, the
// side 护城河 (incl. the corner reaches), its banks and the gate bridge. 城楼 and 角楼 are kit buildings (world.js). est.
import { makeArea, finish } from "./common.js";
import { OW, OUT_GATES, OUT_CORNERS, OUT_BRIDGES } from "../../data/zone-b-outer.js";
import { wallRun, cornerPlatform, gateChengtai, moat, bankRun } from "./bouter.js";
export function buildSide(ctx, id, sx) {
  const A = makeArea(ctx, id), { K, cols } = A, BM = ctx.KIT.bMaterials(K);
  const g = OUT_GATES.find((q) => q.side === (sx > 0 ? "E" : "W")), xo = sx * OW.xo, xi = sx * (OW.xo - OW.t);
  const zN = OW.zn + OW.corner, zS = OW.zs - OW.corner, gN = g.z - g.L / 2, gS = g.z + g.L / 2;
  wallRun(K, cols, "z", zN, gN, xi, xo); wallRun(K, cols, "z", gS, zS, xi, xo);
  gateChengtai(K, cols, g, BM);
  for (const k of OUT_CORNERS.filter((c) => Math.sign(c.x) === sx)) cornerPlatform(K, cols, k.x, k.z, sx, k.z < -400 ? -1 : 1);
  // moat (side + corner reaches)
  const mi = sx * (OW.xo + OW.moatIn), mo = sx * (OW.xo + OW.moatIn + OW.moatW), n0 = OW.zn - OW.moatIn - OW.moatW, n1 = OW.zn - OW.moatIn, s0 = OW.zs + OW.moatIn, s1 = OW.zs + OW.moatIn + OW.moatW;
  const br = OUT_BRIDGES.filter((b) => b.axis === "x" && Math.sign(b.from) === sx).map((b) => ({ c: b.c, w: b.w }));
  const banks = [...bankRun("z", mi, n1, s0, br), ...bankRun("z", mo, n0, s1, br),
    [mi, n1, sx * 340, n1], [mi, s0, sx * 340, s0], [mo, n0, sx * 340, n0], [mo, s1, sx * 340, s1]];
  moat(K, cols, BM, [[Math.min(mi, mo), n0, Math.max(mi, mo), s1]], banks, OUT_BRIDGES.filter((b) => b.axis === "x" && Math.sign(b.from) === sx));
  return finish(A);
}
export function build(ctx) { return buildSide(ctx, "waiwei_e", 1); }
