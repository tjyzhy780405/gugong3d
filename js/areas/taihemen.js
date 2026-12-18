// area: 太和门广场 — 内金水河 + five bridges, 太和门 须弥座 with stairs and balustrades, the 太和门 line platform (贞度门 / 昭德门,
// 东西庑, 崇楼 bases), 东西庑 platforms with 熙和门 / 协和门, back walls. Kit buildings (太和门, gates, 崇楼) are streamed by world.js.
import { makeArea, finish } from "./common.js";
import { jinshui, platform, rectPoly, stair, ramp, gongqiang } from "../parts.js";
import { ROWS, ROW_VARIANTS } from "../../data/buildings.js";
import J from "../../data/jinshui.js";
export function build(ctx) {
  const A = makeArea(ctx, "taihemen"), { K, cols, rails, rows } = A;
  jinshui(K, J, rails, cols);
  // ---- 太和门 须弥座: 58.8 × 30.4 m (secondary), top at 3.14 (+ the kit's 0.3 m 台明 = 3.44 m)
  const TH = rectPoly(-29.4, -208.2, 29.4, -177.8), yT = 3.14;
  platform(K, TH, 0, yT, { colliders: cols });
  const thStairs = [];
  for (const [zh, oz] of [[-177.8, 1], [-208.2, -1]]) for (const [c, w, yl] of [[0, 9.0, 3.0], [-13.0, 5.0, 0], [13.0, 5.0, 0]]) {
    const st = { head: [c, zh], out: [0, oz], w, y0: 0, y1: yT, n: 16, tread: 0.35, yulu: yl };
    stair(K, st, cols); thStairs.push(st);
  }
  rails.poly(TH, yT, 0.35, thStairs, cols);
  // ---- 太和门 line platform (庑 + 贞度门 / 昭德门 + 崇楼 bases), top 2.62
  const yL = 2.62;
  for (const s of [-1, 1]) {
    const P = (a, b, c, d) => rectPoly(Math.min(s * a, s * b), c, Math.max(s * a, s * b), d);
    const line = P(29.4, 115.6, -196.4, -189.6), zd = P(51.3, 75.3, -201.9, -184.1), cl = P(96.2, 115.6, -202.9, -183.1);
    for (const q of [line, zd, cl]) platform(K, q, 0, yL, { colliders: cols });
    // 贞度门 / 昭德门 礓礤 both sides; 崇楼 踏跺 on the courtyard side; steps up to the 庑 front (north) in the middle of each run
    ramp(K, { head: [s * 63.3, -184.1], out: [0, 1], w: 6, y0: 0, y1: yL, run: 8 }, cols);
    ramp(K, { head: [s * 63.3, -201.9], out: [0, -1], w: 6, y0: 0, y1: yL, run: 8 }, cols);
    stair(K, { head: [s * 103.5, -202.9], out: [0, -1], w: 3.2, y0: 0, y1: yL, n: 14, tread: 0.32 }, cols);
    for (const xm of [37.7, 85.8]) stair(K, { head: [s * xm, -196.4], out: [0, -1], w: 3.0, y0: 0, y1: yL, n: 14, tread: 0.32 }, cols);
    // 东西庑 platforms (page: 庑 x ±102.96…±109.08 on a 2.62 m 台基; inner face x ±100 per the river build), 熙和门 / 协和门 base
    const wS = P(100.0, 112.5, -103.7, -46.7), wN = P(100.0, 112.5, -183.1, -126.5), xh = P(98.6, 113.4, -128.2, -102.0);
    for (const q of [wS, wN, xh]) platform(K, q, 0, yL, { colliders: cols });
    for (const zm of [-75.2, -155.0]) stair(K, { head: [s * 100.0, zm], out: [-s, 0], w: 3.0, y0: 0, y1: yL, n: 14, tread: 0.32 }, cols);
    ramp(K, { head: [s * 98.6, -115.1], out: [-s, 0], w: 6.5, y0: 0, y1: yL, run: 8 }, cols);
    ramp(K, { head: [s * 113.4, -115.1], out: [s, 0], w: 6.5, y0: 0, y1: yL, run: 8 }, cols);
    // back walls behind the 东西庑 (closing the plaza; 熙和门 / 协和门 lead out through the gap)
    gongqiang(K, [s * 113.0, -46.9], [s * 113.0, -102.0], { h: 7.2, t: 1.0, y0: 0 }, cols);
    gongqiang(K, [s * 113.0, -128.2], [s * 113.0, -183.1], { h: 7.2, t: 1.0, y0: 0 }, cols);
    // the 院墙 from the corner to the 庑 platform end
    gongqiang(K, [s * 109.75, -46.7], [s * 113.0, -46.7], { h: 7.0, t: 1.0 }, cols);
  }
  for (const r of ROWS) if (r.area === "taihemen") rows.run(r.v, ROW_VARIANTS[r.v], r.a, r.b, r.bays, r.face, r.y, cols);
  // 御路 stone strip from the 午门 to the 太和门 steps
  K.box(K.M.paveStone, -3.0, 0, -177.8 + 5.6, 3.0, 0.012, -38, false, K.boxUV(2.0));
  return finish(A);
}
