// shared helpers for the area modules
import { siteMaterials, Rails, Rows } from "../parts.js";
export function makeArea(ctx, name) {
  const K = ctx.KIT.ctx(ctx.THREE, { name: "v2_" + name, base: ctx.base, env: 0.35, anisotropy: ctx.quality.aniso, lite: ctx.quality.lite, weather: { base: 0, eaves: [], aoLen: 2.0 } });
  siteMaterials(K);
  return { K, cols: [], rails: new Rails(K), rows: new Rows(K) };
}
export function finish(A) {
  A.rails.flush(); A.rows.flush();
  const g = A.K.flush(1e7);
  for (const x of A.extra || []) g.add(x);
  return { group: g, cols: A.cols, stats: g.userData.stats };
}
