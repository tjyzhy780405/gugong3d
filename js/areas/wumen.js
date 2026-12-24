// area: 午门 (城台, 马道, 城墙 east / west of it, 院墙 at the plaza's south corners). The buildings on the 城台 (正楼, 方亭, 雁翅楼)
// are kit buildings streamed by world.js; the 钟鼓亭 明廊 are rows built here.
import { makeArea, finish } from "./common.js";
import { chengtai, WM, ramp, gongqiang, boxC, rectPoly } from "../parts.js";
import { ROW_VARIANTS } from "../../data/buildings.js";
export function build(ctx) {
  const A = makeArea(ctx, "wumen"), { K, cols, rails, rows } = A, M = K.M;
  chengtai(K, cols);
  // 城台 top balustrade (inset 0.35 m) — the U outline, gaps where the 马道 arrive (x ±63.6, z −31.3…−25.8)
  const U = [[-WM.XO, WM.ZN], [WM.XO, WM.ZN], [WM.XO, WM.ZE], [WM.XI, WM.ZE], [WM.XI, WM.ZC], [-WM.XI, WM.ZC], [-WM.XI, WM.ZE], [-WM.XO, WM.ZE]];
  rails.poly(U, WM.H + 0.03, 0.35, [{ head: [WM.XO, -28.3], w: 5.0 }, { head: [-WM.XO, -28.3], w: 5.0 }], cols);   // on the paving (top +0.03)
  // 钟鼓亭 (三间明廊) between the 正楼 台基 and the 方亭
  for (const s of [-1, 1]) rows.run("lang", ROW_VARIANTS.lang, [s * 31.4, -19], [s * 44.0, -19], 3, 1, WM.H, cols);
  // 宫城南墙 east / west of 午门 (grey brick, 9.9 m to the 堞墙 top; dpm), walkway 8.56 m — simplified as a solid wall
  for (const s of [-1, 1]) {
    const x0 = s * WM.XO, x1 = s * 132;
    K.box(M.brick, x0, 0, -25.8, x1, 8.56, -17.2, false, K.boxUV(2.0));
    K.box(M.brick, x0, 8.56, -25.8, x1, 9.9, -25.2, false, K.boxUV(2.0));   // 宇墙 (inner parapet)
    K.box(M.brick, x0, 8.56, -17.8, x1, 9.9, -17.2, false, K.boxUV(2.0));   // 垛口墙 (outer)
    // 2026-12-24 fix: collider top = walkway 8.56 (was 9.9 parapet top across the whole width, so the
    // player hovered 1.34 m over the visible walkway — hidden step); parapets keep their own colliders.
    boxC(cols, Math.min(x0, x1), 0, -25.8, Math.max(x0, x1), 8.56, -17.2);
    boxC(cols, Math.min(x0, x1), 8.56, -25.8, Math.max(x0, x1), 9.9, -25.2);
    boxC(cols, Math.min(x0, x1), 8.56, -17.8, Math.max(x0, x1), 9.9, -17.2);
    // 马道 (est.): a ramp along the wall's inner face from the plaza corner up to the 城台 top
    // ramp z −30.8…−25.8: its north edge against the wall face (−25.8); rail 0.25 m in from the open edge, on the slope
    ramp(K, { head: [s * WM.XO, -28.3], out: [s, 0], w: 5.0, y0: 0, y1: WM.H + 0.03, run: 44 }, cols);
    rails.line([s * (WM.XO + 0.2), -30.55], [s * (WM.XO + 43.6), -30.55], 0, 1.75, cols, { yAt: (t) => (WM.H + 0.03) * (1 - (t + 0.2) / 44) - 0.02 });
    // 院墙 closing the plaza's south corners (page x ±109.3…±110.2, z −38…−46.9)
    gongqiang(K, [s * 109.75, -26.0], [s * 109.75, -46.9], { h: 7.0, t: 1.0 }, cols);
  }
  // 御路 stone strip on the axis through the centre tunnel and across the inner court
  K.box(M.paveStone, -3.0, 0, -38, 3.0, 0.012, 80, false, K.boxUV(2.0));
  void rectPoly;
  return finish(A);
}
