// area: 后三宫 — 2026-12-17. 高台甬路 from 乾清门, the 工字形 台基 under 乾清宫 / 交泰殿 / 坤宁宫 (one 2.0 m platform, est.), 东西庑,
// side walls x ±59.5 and the 坤宁门 line wall (z −831). Halls and 坤宁门 are kit buildings (world.js). All sizes est.
import { makeArea, finish } from "./common.js";
import { platform, rectPoly, stair, gongqiang } from "../parts.js";
import { ROWS, ROW_VARIANTS } from "../../data/buildings.js";
import { lionPair, birdCage } from "../props.js";
import { WU_GATES } from "../../data/zone-b-inner.js";   // 2026-12-18 hark2 (协调方第六轮授权): 东西庑 8 门的位置
const H = 2.0, YL = 1.5;
// 工字形 outline (x, z), counter-clockwise in (x, z) like the 三台 layout
const GONG = [[-19, -697], [-19, -711], [-25, -711], [-25, -736.5], [-9, -736.5], [-9, -749.5], [-11, -749.5], [-11, -772], [-9, -772], [-9, -782.3],
  [-24.5, -782.3], [-24.5, -803.5], [24.5, -803.5], [24.5, -782.3], [9, -782.3], [9, -772], [11, -772], [11, -749.5], [9, -749.5], [9, -736.5],
  [25, -736.5], [25, -711], [19, -711], [19, -697]];
export const GONG_POLY = GONG;
export function build(ctx) {
  const A = makeArea(ctx, "housan"), { K, cols, rows, rails } = A;
  let a2 = 0; for (let i = 0; i < GONG.length; i++) { const p = GONG[i], q = GONG[(i + 1) % GONG.length]; a2 += p[0] * q[1] - q[0] * p[1]; }
  const P = a2 > 0 ? GONG : GONG.slice().reverse();
  platform(K, P, 0, H, { colliders: cols });
  rails.poly(P, H, 0.35, [{ head: [0, -697], w: 9.4 }, { head: [-19, -704], w: 4.4 }, { head: [19, -704], w: 4.4 }, { head: [0, -803.5], w: 6.4 }, { head: [5.4, -782.3], w: 5.2 },
    { head: [-25, -723.5], w: 4.4 }, { head: [25, -723.5], w: 4.4 }, { head: [-24.5, -792.8], w: 4.4 }, { head: [24.5, -792.8], w: 4.4 }], cols);
  // 高台甬路 1.5 m, x ±4.5, from the 乾清门 须弥座 (z −631.5) to the 月台 (−697), steps up to the 月台
  platform(K, rectPoly(-4.5, -697, 4.5, -631.5), 0, YL, { colliders: cols, simple: true });
  stair(K, { head: [0, -697], out: [0, 1], w: 9.0, y0: YL, y1: H, n: 3, tread: 0.32, cw: 0.0 }, cols);
  for (const s of [-1, 1]) {
    stair(K, { head: [s * 19, -704], out: [s, 0], w: 4.0, y0: 0, y1: H, n: 12, tread: 0.3, cw: 0.5 }, cols);
    stair(K, { head: [s * 25, -723.5], out: [s, 0], w: 4.0, y0: 0, y1: H, n: 12, tread: 0.3, cw: 0.5 }, cols);
    stair(K, { head: [s * 24.5, -792.8], out: [s, 0], w: 4.0, y0: 0, y1: H, n: 12, tread: 0.3, cw: 0.5 }, cols);
    // 庑 platform 0.6 m under the rows
    platform(K, rectPoly(Math.min(s * 52, s * 58.5), -827.5, Math.max(s * 52, s * 58.5), -632.5), 0, 0.6, { colliders: cols, simple: true });
    // side wall split at 日精门 (east, z −656.2) / 月华门 (west, z −655.8); the gate (kit jingyunmen, half-width 10.2) fills the gap
    const gz = s > 0 ? -656.2 : -655.8;
    gongqiang(K, [s * 59.5, -622.6], [s * 59.5, gz + 10.2], { h: 7.0, t: 1.0 }, cols);
    // 2026-12-18 hark2 (协调方第六轮授权): this wall is cut at the 4 庑门 of this side (龙光 景和 永祥 基化 / 凤彩 隆福 增瑞 端则),
    // a 5.2 m opening at each ledger z; the 随墙门 and steps are built by the B 区 (data/zone-b-inner.js b_wumen). Nothing else changed.
    { let z0 = gz - 10.2; for (const g of WU_GATES.filter((q) => q.s === s).sort((p, q) => q.z - p.z)) { gongqiang(K, [s * 59.5, z0], [s * 59.5, g.z + 2.6], { h: 7.0, t: 1.0 }, cols); z0 = g.z - 2.6; }
      gongqiang(K, [s * 59.5, z0], [s * 59.5, -831.0], { h: 7.0, t: 1.0 }, cols); }
    // beyond the gate: 东 / 西一长街. The temporary closed vestibule was removed 2026-12-17 by hark2 (协调方第四轮指示「长街已通的拆掉」):
    // the B 区 builds the 长街 south ends, so 日精门 / 月华门 open onto them.
    gongqiang(K, [s * 10.6, -831.0], [s * 59.5, -831.0], { h: 6.5, t: 1.0 }, cols);
  }
  stair(K, { head: [0, -803.5], out: [0, -1], w: 6.0, y0: 0, y1: H, n: 12, tread: 0.3, cw: 0.5 }, cols);
  // 坤宁门 台基 0.6 m
  platform(K, rectPoly(-10.6, -835.0, 10.6, -823.6), 0, 0.6, { colliders: cols, simple: true });
  for (const z of [-823.6, -835.0]) stair(K, { head: [0, z], out: [0, z > -830 ? 1 : -1], w: 6.0, y0: 0, y1: 0.6, n: 4, tread: 0.32, cw: 0.4 }, cols);
  for (const r of ROWS) if (r.area === "housan") {
    // 2026-12-18 hark2 (协调方第六轮授权): the north 庑 runs leave a one-bay gap centred on each 庑门 (runs split there; bay counts
    // rounded so the bay size stays ~4.9 m)
    const gs = /^hs_wu_.*_N$/.test(r.id) ? WU_GATES.filter((g) => Math.sign(g.s) === Math.sign(r.a[0])).sort((p, q) => q.z - p.z) : [];
    if (!gs.length) { rows.run(r.v, ROW_VARIANTS[r.v], r.a, r.b, r.bays, r.face, r.y, cols); continue; }
    const bay = (r.a[1] - r.b[1]) / r.bays; let za = r.a[1];
    for (const g of gs) {
      const zb = g.z + bay / 2, k = Math.round((za - zb) / bay);
      if (k > 0) rows.run(r.v, ROW_VARIANTS[r.v], [r.a[0], za], [r.a[0], zb], k, r.face, r.y, cols);
      za = g.z - bay / 2;
    }
    const k = Math.round((za - r.b[1]) / bay); if (k > 0) rows.run(r.v, ROW_VARIANTS[r.v], [r.a[0], za], r.b, k, r.face, r.y, cols);
  }
  // 院落摆设 (2026-12-25 Muse, 位置估计): 坤宁宫前石狮成对 (避东次间门路), 乾清宫前鸟笼架
  lionPair(K, cols, 5.4, 0, -778.6, 0, 4.4, 1.0);
  birdCage(K, cols, -16.5, 2.0, -706.5, 0.6, 1, true);
  return finish(A);
}
