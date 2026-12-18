// area: B 外围南 (hark2, 阶段三). 南城墙 from |x| = 132 (the 午门 area's wall ends there) to the 角楼城台, the south moat from the corner
// reaches to |x| = 100 (午门 front, est.), its banks and end walls. est.
import { makeArea, finish } from "./common.js";
import { OW } from "../../data/zone-b-outer.js";
import { wallRun, moat } from "./bouter.js";
export function build(ctx) {
  const A = makeArea(ctx, "waiwei_s"), { K, cols } = A, BM = ctx.KIT.bMaterials(K);
  const xc = OW.xo - OW.corner, zo = OW.zs, zi = OW.zs - OW.t;
  for (const s of [-1, 1]) wallRun(K, cols, "x", s * OW.join, s * xc, zi, zo);
  const s0 = OW.zs + OW.moatIn, s1 = s0 + OW.moatW, xm = OW.xo + OW.moatIn, e = OW.moatSouthEnd;
  const waters = [[-xm, s0, -e, s1], [e, s0, xm, s1]], banks = [];
  for (const s of [-1, 1]) banks.push([s * e, s0, s * 340, s0], [s * e, s1, s * 340, s1], [s * e, s0, s * e, s1]);
  moat(K, cols, BM, waters, banks, []);
  return finish(A);
}
