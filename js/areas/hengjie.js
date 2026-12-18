// area: 乾清门广场 (横街) — 2026-12-17. Outer walls x ±111.5 continued north, the 乾清门 line wall (z −622), the 乾清门 须弥座 and its
// stairs. 景运门 / 隆宗门 / 内左门 / 内右门 and the 八字影壁 are not modelled (closed wall). Sizes est.; positions from the ledger anchors.
import { makeArea, finish } from "./common.js";
import { platform, rectPoly, stair, gongqiang } from "../parts.js";
export function build(ctx) {
  const A = makeArea(ctx, "hengjie"), { K, cols } = A;
  // 乾清门 须弥座 1.5 m (est.), x ±19.5, z −631.5…−612.5
  platform(K, rectPoly(-19.5, -631.5, 19.5, -612.5), 0, 1.5, { colliders: cols });
  stair(K, { head: [0, -612.5], out: [0, 1], w: 7.0, y0: 0, y1: 1.5, n: 9, tread: 0.32, yulu: 2.2, cw: 0.5 }, cols);
  for (const s of [-1, 1]) {
    stair(K, { head: [s * 12.5, -612.5], out: [0, 1], w: 4.0, y0: 0, y1: 1.5, n: 9, tread: 0.32, cw: 0.5 }, cols);
    stair(K, { head: [s * 12.5, -631.5], out: [0, -1], w: 4.5, y0: 0, y1: 1.5, n: 9, tread: 0.32, cw: 0.5 }, cols);
    // 横街 east / west walls, open at 景运门 (east, ledger x 105.7, z −580.8) / 隆宗门 (west, x −110.5, z −580.3)
    const gx = s > 0 ? 105.7 : -110.5, gz = s > 0 ? -580.8 : -580.3;
    gongqiang(K, [s * 111.5, -538.0], [s * 111.5, gz + 11.0], { h: 7.5, t: 1.0 }, cols);
    gongqiang(K, [s * 111.5, gz - 11.0], [s * 111.5, -622.0], { h: 7.5, t: 1.0 }, cols);
    for (const dz of [11.0, -11.0]) gongqiang(K, [gx + s * 5.4, gz + dz], [s * 111.5, gz + dz], { h: 6.5, t: 1.0 }, cols);
    // gate 台基 0.6 m (est.), 礓礤 / steps both sides
    platform(K, rectPoly(gx - 6.0, gz - 10.9, gx + 6.0, gz + 10.9), 0, 0.6, { colliders: cols, simple: true });
    for (const o of [-1, 1]) stair(K, { head: [gx + o * 6.0, gz], out: [o, 0], w: 6.0, y0: 0, y1: 0.6, n: 4, tread: 0.32, cw: 0.4 }, cols);
    gongqiang(K, [s * 19.6, -622.0], [s * 111.5, -622.0], { h: 7.5, t: 1.2 }, cols);    // 乾清门 line
  }
  // 御路 strip from the 三台 north stair to 乾清门
  K.box(K.M.paveStone, -3.0, 0, -612.5 + 5.0, 3.0, 0.012, -561.1 - 4.0, false, K.boxUV(2.0));
  return finish(A);
}
