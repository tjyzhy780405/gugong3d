// area: 太和殿广场 sides — 东西庑 rows, 值房, platforms of 左翼门 / 右翼门, 中左门 / 中右门, 后左门 / 后右门, the outer back walls and
// the closing walls between buildings. Kit buildings (体仁阁, 弘义阁, gates, 北崇楼) are streamed by world.js.
import { makeArea, finish } from "./common.js";
import { platform, rectPoly, stair, ramp, gongqiang } from "../parts.js";
import { ROWS, ROW_VARIANTS } from "../../data/buildings.js";
import { furnishArea } from "../props.js";   // 体仁阁/弘义阁库房陈设
export function build(ctx) {
  const A = makeArea(ctx, "court"), { K, cols, rows } = A;
  for (const s of [-1, 1]) {
    const P = (a, b, c, d) => rectPoly(Math.min(s * a, s * b), c, Math.max(s * a, s * b), d);
    // 庑 platforms (0.9 m, est.) under the rows
    for (const [z0, z1] of [[-267.6, -202.4], [-339.3, -329.9], [-519.1, -370.5]]) platform(K, P(99.5, 110.5, z0, z1), 0, 0.9, { colliders: cols, simple: true });
    for (const zm of [-235.0, -445.0]) stair(K, { head: [s * 99.5, zm], out: [-s, 0], w: 3.0, y0: 0, y1: 0.9, n: 6, tread: 0.3 }, cols);
    // 翼门 台基 (page 99.0…114.99, z −370.6…−339.21, 1.0 m), 礓礤 both sides
    platform(K, P(99.0, 115.0, -370.6, -339.2), 0, 1.0, { colliders: cols, simple: true });
    ramp(K, { head: [s * 99.0, -354.9], out: [-s, 0], w: 6, y0: 0, y1: 1.0, run: 4 }, cols);
    ramp(K, { head: [s * 115.0, -354.9], out: [s, 0], w: 6, y0: 0, y1: 1.0, run: 4 }, cols);
    // 中左门 / 中右门 台基 (63.74…90.26, z −403.01…−387.0, 1.19 m); 后左门 / 后右门 (61.75…88.25, z −538.0…−521.99)
    for (const [x0, x1, z0, z1, zc, xc] of [[63.74, 90.26, -403.0, -387.0, -395.0, 77.0], [61.75, 88.25, -538.0, -522.0, -530.0, 75.0]]) {
      platform(K, P(x0, x1, z0, z1), 0, 1.19, { colliders: cols, simple: true });
      stair(K, { head: [s * xc, z1], out: [0, 1], w: 5.0, y0: 0, y1: 1.19, n: 7, tread: 0.32 }, cols);
      stair(K, { head: [s * xc, z0], out: [0, -1], w: 5.0, y0: 0, y1: 1.19, n: 7, tread: 0.32 }, cols);
      void zc;
    }
    // outer back wall (庑 backs) with gaps at 体仁阁 / 弘义阁 and 左翼门 / 右翼门
    for (const [z0, z1] of [[-183.1, -274.4], [-323.0, -339.2], [-370.6, -538.0]]) gongqiang(K, [s * 111.5, z0], [s * 111.5, z1], { h: 7.5, t: 1.0 }, cols);
    // closing walls: 庑 end → 阁, 阁 → 值房, 中门 → 庑, 后门 → 崇楼
    gongqiang(K, [s * 106.0, -267.6], [s * 106.0, -274.4], { h: 6.5, t: 1.0 }, cols);
    gongqiang(K, [s * 106.0, -323.0], [s * 106.0, -329.9], { h: 6.5, t: 1.0 }, cols);
    gongqiang(K, [s * 90.3, -395.0], [s * 99.5, -395.0], { h: 6.5, t: 1.2 }, cols);
    gongqiang(K, [s * 88.25, -528.5], [s * 98.4, -528.5], { h: 6.5, t: 1.2 }, cols);
  }
  for (const r of ROWS) if (r.area === "court") rows.run(r.v, ROW_VARIANTS[r.v], r.a, r.b, r.bays, r.face, r.y, cols);
  // 御路 stone strip from the 太和门 to the 三台 front stairs
  K.box(K.M.paveStone, -3.0, 0, -323.6, 3.0, 0.012, -208.2 - 5.6, false, K.boxUV(2.0));
  A.extra = (A.extra || []).concat(furnishArea(K, cols, "court"));   // 体仁/弘义阁陈设按殿成组近显远隐
  return finish(A);
}
