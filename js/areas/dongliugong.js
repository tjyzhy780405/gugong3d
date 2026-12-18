// area: B 东六宫 (hark2). 六宫 宫院 from data/zone-b.js (B_COURTS, side east) via the shared court builder; the 正殿 are kit
// buildings (world.js). Parts from lib/kit.js (B-zone parts). All sizes est.
import { makeArea, finish } from "./common.js";
import { B_COURTS, B_STREETS, B_WALL } from "../../data/zone-b.js";
import { buildCourt, buildStreets, gateSteps } from "./bcourt.js";
import { flushLeaves } from "../bdoors.js";
export function build(ctx) {
  const A = makeArea(ctx, "dongliugong"), { K, cols } = A, KIT = ctx.KIT, BM = KIT.bMaterials(K);
  const wall = { h: B_WALL.h, t: B_WALL.t, xiajian: B_WALL.xiajian };
  buildStreets(K, BM, B_STREETS.filter((s) => s.side === "east"));
  for (const c of B_COURTS) if (c.side === "east") buildCourt(K, KIT, BM, c, wall, cols, A);
  // 第四轮: 日精门 gate (后三宫 庑 platform 0.6 m) now opens onto the 长街 — steps down on the street side (est.)
  gateSteps(K, BM, cols, 1, -656.2);
  flushLeaves(A);
  return finish(A);
}
