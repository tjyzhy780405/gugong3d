// area: 三台 (土字形 three tiers, 须弥座, 汉白玉栏杆, 踏跺 with 御路) + the 卡墙 on its tiers. Halls are kit buildings (world.js).
import { makeArea, finish } from "./common.js";
import { platform, stair, gongqiang } from "../parts.js";
import L from "../../data/santai.js";
const DZ = -446;   // layout z (+south) → page z
export function build(ctx) {
  const A = makeArea(ctx, "santai"), { K, cols, rails } = A;
  const P = (pts) => pts.map(([x, z]) => [x, z + DZ]);
  const tiers = L.tiers.map((t) => ({ ...t, P: P(t.outline_xz) }));
  const stairs = L.stairs.map((s) => ({ ...s, head: [s.head_xz[0], s.head_xz[1] + DZ], out: s.out_xz }));
  for (const t of tiers) platform(K, t.P, t.bottom_y, t.top_y, { colliders: cols });
  for (const s of stairs) {
    const t = tiers[s.tier - 1];
    const base = { out: s.out, y0: t.bottom_y, y1: t.top_y, n: s.steps, tread: s.tread };
    const ux = -s.out[1], uz = s.out[0];
    // flights from the layout parts: "fl" flights, "yl" 御路 with its "pl" side strips as one flight, "cb" = the 垂带 between
    const parts = s.parts || [[-s.width / 2, s.width / 2, "fl"]];
    const yl = parts.find((p) => p[2] === "yl");
    for (const [a, b, kind] of parts) {
      if (kind !== "fl") continue;
      const c = (a + b) / 2; stair(K, { ...base, head: [s.head[0] + ux * c, s.head[1] + uz * c], w: b - a, cw: 0.5 }, cols);
    }
    if (yl) { const pl = parts.filter((p) => p[2] === "pl"); const a = Math.min(...pl.map((p) => p[0])), b = Math.max(...pl.map((p) => p[1])); stair(K, { ...base, head: s.head, w: b - a, cw: 0.5, yulu: yl[1] - yl[0] }, cols); }
  }
  // balustrades on each tier top, open at that tier's stair heads and where the upper tier's flights land
  for (const t of tiers) {
    const st = stairs.filter((s) => s.tier === t.k).map((s) => ({ head: s.head, w: s.width }));
    rails.poly(t.P, t.top_y, 0.35, st, cols);
  }
  // 卡墙 on the tiers (page: z −396.56…−393.75 beside 太和殿, z −529.89…−527.11 beside 保和殿)
  for (const s of [-1, 1]) {
    for (const [z, segs] of [[-395.15, [[32.0, 53.75, 8.13], [53.75, 58.95, 6.254], [58.95, 63.74, 4.378]]], [-528.5, [[24.8, 53.75, 8.13], [53.75, 58.95, 6.254], [58.95, 61.75, 4.378]]]])
      for (const [a, b, y0] of segs) gongqiang(K, [s * a, z], [s * b, z], { h: 5.14, t: 2.8, y0 }, cols);
  }
  return finish(A);
}
