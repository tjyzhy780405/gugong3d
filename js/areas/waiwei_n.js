// area: B 外围北 (hark2, 阶段三). 北城墙 from |x| = 132 (the garden area's wall ends there) to the 角楼城台, the north moat between the
// corner reaches, its banks and the 神武门 bridge. est.
import { makeArea, finish } from "./common.js";
import { OW, OUT_BRIDGES } from "../../data/zone-b-outer.js";
import { wallRun, moat, bankRun } from "./bouter.js";
import { ramp } from "../parts.js";
import { CT } from "./garden.js";
export function build(ctx) {
  const A = makeArea(ctx, "waiwei_n"), { K, cols } = A, BM = ctx.KIT.bMaterials(K);
  const xc = OW.xo - OW.corner, zo = OW.zn, zi = OW.zn + OW.t;
  for (const s of [-1, 1]) wallRun(K, cols, "x", s * OW.join, s * xc, zi, zo);
  // grey 城砖 over the garden area's red north-wall boxes (|x| CT.hx…132, z −942…−933, 9.0 m; that file is left untouched): the same
  // wall section 3 cm proud all round, walkway at 9.02 m on top of theirs, and a short slope on our wall top from 8.56 up to it
  const WN = 9.02;
  for (const s of [-1, 1]) {
    wallRun(K, cols, "x", s * CT.hx, s * OW.join, -933, -942, { walk: WN, expand: 0.03 });
    ramp(K, { head: [s * (OW.join + 0.01), (zi + zo) / 2], out: [s, 0], w: OW.t - 2 * OW.parapetT - 0.1, y0: OW.walk, y1: WN + 0.02, run: 3.5 }, cols);
  }
  const n0 = OW.zn - OW.moatIn - OW.moatW, n1 = OW.zn - OW.moatIn, xm = OW.xo + OW.moatIn;
  const br = OUT_BRIDGES.filter((b) => b.axis === "z").map((b) => ({ c: b.c, w: b.w }));
  moat(K, cols, BM, [[-xm, n0, xm, n1]], [...bankRun("x", n1, -340, 340, br), ...bankRun("x", n0, -340, 340, br)], OUT_BRIDGES.filter((b) => b.axis === "z"));
  return finish(A);
}
