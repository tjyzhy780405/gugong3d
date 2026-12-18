// B 区 外围 shared builders (hark2, 阶段三): 城墙 segments (grey 城砖 body, walkway, outer 垛墙 with 品字 垛口, inner 宇墙 with a yellow
// glaze cap), 角楼城台, 东/西华门 城台 (red, 白玉须弥座, three 券门), 护城河 (water, bank 矮墙, bridges). Data: data/zone-b-outer.js. est.
import { boxC, siteMaterials } from "../parts.js";
import { OW, GATE_HOLES } from "../../data/zone-b-outer.js";

// u runs along the wall, v across it; along "x": (u, v) = (x, z); along "z": (u, v) = (z, x)
function UV(K, cols, along) {
  const map = (u0, v0, u1, v1) => (along === "x" ? [u0, v0, u1, v1] : [v0, u0, v1, u1]);
  return {
    box(m, u0, y0, v0, u1, y1, v1, uv = 2.0) { const [x0, z0, x1, z1] = map(u0, v0, u1, v1); K.box(m, Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), false, K.boxUV(uv)); },
    col(u0, y0, v0, u1, y1, v1) { const [x0, z0, x1, z1] = map(u0, v0, u1, v1); boxC(cols, x0, y0, z0, x1, y1, z1); },
  };
}
// a straight wall: u0…u1 along the wall, vIn / vOut its inner / outer faces
export function wallRun(K, cols, along, u0, u1, vIn, vOut, opts = {}) {
  const M = K.M, T = UV(K, cols, along), s = Math.sign(vOut - vIn), pt = OW.parapetT, a = Math.min(u0, u1), b = Math.max(u0, u1);
  const brick = opts.mat || M.brick;
  T.box(brick, a, 0, vIn, b, OW.walk, vOut, 2.0);
  T.col(a, 0, vIn, b, OW.duoTop, vOut);
  parapets(K, T, a, b, vIn, vOut, s, pt, brick, opts);
}
function parapets(K, T, a, b, vIn, vOut, s, pt, brick, opts = {}) {
  const M = K.M, low = OW.duoTop - OW.crenelH;
  // outer 垛墙 + 垛口 (merlons on a continuous lower course)
  T.box(brick, a, OW.walk, vOut - s * pt, b, low, vOut, 2.0);
  const step = OW.merlon + OW.crenel, n = Math.max(1, Math.floor((b - a + OW.crenel) / step)), off = (b - a - (n * step - OW.crenel)) / 2;
  for (let i = 0; i < n; i++) { const m0 = a + off + i * step; T.box(brick, m0, low, vOut - s * pt, m0 + OW.merlon, OW.duoTop, vOut, 2.0); }
  // inner 宇墙 with a yellow glaze 扣脊 cap
  if (!opts.noInner) {
    T.box(brick, a, OW.walk, vIn, b, OW.yuTop - 0.12, vIn + s * pt, 2.0);
    T.box(M.glaze, a, OW.yuTop - 0.12, vIn - s * 0.04, b, OW.yuTop, vIn + s * (pt + 0.04), 1.0);
  }
}
// 角楼城台: square, parapets on its two outer sides (垛墙) and two inner sides (宇墙); the 角楼 itself is a kit building
export function cornerPlatform(K, cols, cx, cz, outX, outZ) {
  const M = K.M, h = OW.corner / 2, x0 = cx - h, x1 = cx + h, z0 = cz - h, z1 = cz + h;
  K.box(M.brick, x0, 0, z0, x1, OW.walk, z1, false, K.boxUV(2.0)); boxC(cols, x0, 0, z0, x1, OW.walk, z1);
  const TX = UV(K, cols, "x"), TZ = UV(K, cols, "z");
  // outer sides: x = cx + outX·h (along z), z = cz + outZ·h (along x)
  const vx = cx + outX * h, vz = cz + outZ * h;
  parapets(K, TZ, z0, z1, vx - outX * 1.0, vx, outX, OW.parapetT, M.brick, { noInner: true });
  parapets(K, TX, x0, x1, vz - outZ * 1.0, vz, outZ, OW.parapetT, M.brick, { noInner: true });
  TZ.col(z0, 0, vx - outX * OW.parapetT, z1, OW.duoTop, vx); TX.col(x0, 0, vz - outZ * OW.parapetT, x1, OW.duoTop, vz);
}
// 东/西华门 城台: L along the wall (z) × D across (x), red plaster over a 白玉须弥座 band, three 券门 through it (along x)
export function gateChengtai(K, cols, g, BM) {
  const T3 = K.THREE, SM = siteMaterials(K), M = BM || K.M, H = OW.walk, hl = g.L / 2, hd = g.D / 2, outS = g.side === "E" ? 1 : -1;
  const holes = GATE_HOLES.slice().sort((p, q) => p[0] - q[0]);
  const sh = new T3.Shape(); sh.moveTo(-hl, 0);
  for (const [u, w, hh] of holes) { const r = w / 2, ys = hh - r; sh.lineTo(u - r, 0); sh.lineTo(u - r, ys); sh.absarc(u, ys, r, Math.PI, 0, true); sh.lineTo(u + r, 0); }
  sh.lineTo(hl, 0); sh.lineTo(hl, H); sh.lineTo(-hl, H); sh.lineTo(-hl, 0);
  const eg = new T3.ExtrudeGeometry(sh, { depth: g.D, bevelEnabled: false, curveSegments: 10 });
  eg.translate(0, 0, -hd); eg.rotateY(Math.PI / 2);   // (u, y, v) → (v, y, −u)
  const mt = new T3.Matrix4().makeTranslation(g.x, 0, g.z);
  K.addGeo(M.wall || SM.gq, eg, mt, false, (p, n) => (Math.abs(n.x) > 0.5 ? [p.z / 6, p.y / 6] : [p.x / 6, p.y / 6])); eg.dispose();
  // 须弥座 band (1.3 m) on both long faces, split at the passages
  const cuts = [-hl - 0.3]; for (const [u, w] of holes) cuts.push(u - w / 2, u + w / 2); cuts.push(hl + 0.3);
  for (let i = 0; i < cuts.length; i += 2) for (const sx of [-1, 1]) {
    const za = g.z - cuts[i + 1], zb = g.z - cuts[i], xa = g.x + sx * hd, xb = xa + sx * 0.25;
    K.box(M.marble, Math.min(xa, xb), 0, Math.min(za, zb), Math.max(xa, xb), 1.3, Math.max(za, zb), false, K.boxUV(1.5));
  }
  // top: paving, outer 垛墙 with 垛口, inner 宇墙
  K.box(SM.pave || M.step, g.x - hd, H, g.z - hl, g.x + hd, H + 0.04, g.z + hl, false, K.boxUV(3.0));
  const TZ = UV(K, cols, "z");
  parapets(K, TZ, g.z - hl, g.z + hl, g.x - outS * hd, g.x + outS * hd, outS, OW.parapetT, M.wall || SM.gq);
  // colliders: the piers between passages, the mass above the passages, the parapets
  for (let i = 0; i < cuts.length; i += 2) boxC(cols, g.x - hd, 0, g.z - cuts[i + 1], g.x + hd, H, g.z - cuts[i]);
  for (const [u, w, hh] of holes) boxC(cols, g.x - hd, hh - 0.4, g.z - u - w / 2, g.x + hd, H, g.z - u + w / 2);
  TZ.col(g.z - hl, H, g.x + outS * (hd - OW.parapetT), g.z + hl, OW.duoTop, g.x + outS * hd);
  TZ.col(g.z - hl, H, g.x - outS * hd, g.z + hl, OW.yuTop, g.x - outS * (hd - OW.parapetT));
}
// 护城河: water planes + 矮墙 along the banks (gaps where bridges cross) + bridges
export function moat(K, cols, BM, waters, banks, bridges) {
  const T3 = K.THREE, C = (h) => new T3.Color(h).convertSRGBToLinear();
  const water = K.M._Bmoat || (K.M._Bmoat = K.mat({ color: C(0x46604f), roughness: 0.08, metalness: 0.15, envMapIntensity: 0.9, name: "b_moat" }));
  for (const [x0, z0, x1, z1] of waters) K.box(water, x0, 0.0, z0, x1, 0.03, z1, false, K.boxUV(8));
  for (const [ax, az, bx, bz] of banks) {   // 矮墙 0.9 m × 0.5 m, grey stone
    const x0 = Math.min(ax, bx) - (ax === bx ? 0.25 : 0), x1 = Math.max(ax, bx) + (ax === bx ? 0.25 : 0), z0 = Math.min(az, bz) - (az === bz ? 0.25 : 0), z1 = Math.max(az, bz) + (az === bz ? 0.25 : 0);
    K.box(BM.step, x0, 0, z0, x1, 0.9, z1, false, K.boxUV(1.5)); boxC(cols, x0, 0, z0, x1, 1.0, z1);
  }
  for (const b of bridges) {   // flat stone bridge, deck 0.3 m, 石栏 1.0 m
    const hw = b.w / 2, a = Math.min(b.from, b.to) - 0.5, e = Math.max(b.from, b.to) + 0.5;
    const BX = (x0, y0, z0, x1, y1, z1, m, col) => { const r = b.axis === "x" ? [x0, z0, x1, z1] : [z0, x0, z1, x1]; K.box(m, r[0], y0, r[1], r[2], y1, r[3], false, K.boxUV(1.5)); if (col) boxC(cols, r[0], y0, r[1], r[2], y1, r[3]); };
    BX(a, 0, b.c - hw, e, 0.3, b.c + hw, BM.step, true);
    for (const s of [-1, 1]) BX(a, 0.3, b.c + s * hw - (s > 0 ? 0.3 : 0), e, 1.3, b.c + s * hw + (s < 0 ? 0.3 : 0), K.M.marble, true);
  }
}
// bank lines with gaps for the bridges crossing them: a run from a to b along one axis at a fixed line, minus [c ± w/2] gaps
export function bankRun(along, line, a, b, gaps) {
  const out = [], lo = Math.min(a, b), hi = Math.max(a, b), gs = gaps.filter((g) => g.c > lo && g.c < hi).sort((p, q) => p.c - q.c);
  let s = lo;
  for (const g of gs) { if (g.c - g.w / 2 - s > 0.2) out.push(s, g.c - g.w / 2); s = g.c + g.w / 2; }
  if (hi - s > 0.2) out.push(s, hi);
  const r = [];
  for (let i = 0; i < out.length; i += 2) r.push(along === "x" ? [out[i], line, out[i + 1], line] : [line, out[i], line, out[i + 1]]);
  return r;
}
