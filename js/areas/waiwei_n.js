// area: B 外围北 (hark2, 阶段三). 北城墙 from |x| = 132 (the garden area's wall ends there) to the 角楼城台, the north moat between the
// corner reaches, its banks and the 神武门 bridge. est.
import { makeArea, finish } from "./common.js";
import { OW, OUT_BRIDGES } from "../../data/zone-b-outer.js";
import { wallRun, moat, bankRun } from "./bouter.js";
export function build(ctx) {
  const A = makeArea(ctx, "waiwei_n"), { K, cols } = A, BM = ctx.KIT.bMaterials(K);
  const xc = OW.xo - OW.corner, zo = OW.zn, zi = OW.zn + OW.t;
  for (const s of [-1, 1]) wallRun(K, cols, "x", s * OW.join, s * xc, zi, zo);
  const n0 = OW.zn - OW.moatIn - OW.moatW, n1 = OW.zn - OW.moatIn, xm = OW.xo + OW.moatIn;
  const br = OUT_BRIDGES.filter((b) => b.axis === "z").map((b) => ({ c: b.c, w: b.w }));
  moat(K, cols, BM, [[-xm, n0, xm, n1]], [...bankRun("x", n1, -340, 340, br), ...bankRun("x", n0, -340, 340, br)], OUT_BRIDGES.filter((b) => b.axis === "z"));
  return finish(A);
}
