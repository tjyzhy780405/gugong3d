// B 区 外围 shared builders (hark2, 阶段三): 城墙 segments (grey 城砖 body, walkway, outer 垛墙 with 品字 垛口, inner 宇墙 with a yellow
// glaze cap), 角楼城台, 东/西华门 城台 (red, 白玉须弥座, three 券门), 护城河 (water, bank 矮墙, bridges). Data: data/zone-b-outer.js. est.
import { boxC, siteMaterials, ramp } from "../parts.js";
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
  const brick = opts.mat || M.brick, W = opts.walk || OW.walk, e = opts.expand || 0;
  T.box(brick, a, 0, vIn - s * e, b, W, vOut + s * e, 2.0);
  T.col(a, 0, vIn, b, W, vOut);                                   // walkable top (马道 lead up to it)
  parapets(K, T, a, b, vIn - s * e, vOut + s * e, s, pt, brick, Object.assign({ walk: W }, opts));
  T.col(a, W, vOut - s * pt, b, W + 1.45, vOut);                  // 垛墙
  if (!opts.noInner) T.col(a, W, vIn, b, W + 0.9, vIn + s * pt);  // 宇墙
}
function parapets(K, T, a, b, vIn, vOut, s, pt, brick, opts = {}) {
  const M = K.M, W = opts.walk || OW.walk, top = W + (OW.duoTop - OW.walk), low = top - OW.crenelH, yu = W + (OW.yuTop - OW.walk);
  // outer 垛墙 + 垛口 (merlons on a continuous lower course)
  T.box(brick, a, W, vOut - s * pt, b, low, vOut, 2.0);
  const step = OW.merlon + OW.crenel, n = Math.max(1, Math.floor((b - a + OW.crenel) / step)), off = (b - a - (n * step - OW.crenel)) / 2;
  for (let i = 0; i < n; i++) { const m0 = a + off + i * step; T.box(brick, m0, low, vOut - s * pt, m0 + OW.merlon, top, vOut, 2.0); }
  // inner 宇墙 with a yellow glaze 扣脊 cap
  if (!opts.noInner) {
    T.box(brick, a, W, vIn, b, yu - 0.12, vIn + s * pt, 2.0);
    T.box(M.glaze, a, yu - 0.12, vIn - s * 0.04, b, yu, vIn + s * (pt + 0.04), 1.0);
  }
}
// 宇墙 alone (inner edges of the 角楼城台), with its collider
export function yuqiang(K, cols, along, u0, u1, v, s) {
  if (Math.abs(u1 - u0) < 0.3) return;
  const T = UV(K, cols, along), a = Math.min(u0, u1), b = Math.max(u0, u1), pt = OW.parapetT;
  T.box(K.M.brick, a, OW.walk, v, b, OW.yuTop - 0.12, v + s * pt, 2.0);
  T.box(K.M.glaze, a, OW.yuTop - 0.12, v - s * 0.04, b, OW.yuTop, v + s * (pt + 0.04), 1.0);
  T.col(a, OW.walk, v, b, OW.walk + 0.9, v + s * pt);
}
// 马道: a straight ramp along the wall's inner face from the ground up to the walkway (head = top end centre, out = the way it
// descends), with a sloped 宇墙 along its open side. 礓礤 surface from parts.ramp.
export function madao(K, cols, head, out, w = 5.0, run = 44, side = 1) {
  const y1 = OW.walk + 0.04;
  ramp(K, { head, out, w, y0: 0, y1, run }, cols);
  const [ox, oz] = out, ux = -oz * side, uz = ox * side, rh = y1 + 0.9, rr = run * rh / y1;
  ramp(K, { head: [head[0] + ux * (w / 2 + 0.19), head[1] + uz * (w / 2 + 0.19)], out, w: 0.38, y0: 0, y1: rh, run: rr }, cols);
}
// steps up to the 角楼 须弥座 (taiming top OW.walk + h) on one side: dir 0 south, 1 east, 2 north, 3 west of the tower centre
export function taStairs(K, cols, cx, cz, dir, hx, h, w = 4.0) {
  const n = Math.ceil(h / 0.3), rise = h / n, tread = 0.36, dx = [0, 1, 0, -1][dir], dz = [1, 0, -1, 0][dir];
  for (let i = 0; i < n; i++) {
    const d0 = hx + (n - 1 - i) * tread, d1 = d0 + tread, y = OW.walk + rise * (i + 1);
    const x0 = dz !== 0 ? cx - w / 2 : cx + dx * d0, x1 = dz !== 0 ? cx + w / 2 : cx + dx * (d0 + tread);
    const z0 = dx !== 0 ? cz - w / 2 : cz + dz * d0, z1 = dx !== 0 ? cz + w / 2 : cz + dz * (d0 + tread);
    void d1;
    K.box(K.M.marble, Math.min(x0, x1), OW.walk, Math.min(z0, z1), Math.max(x0, x1), y, Math.max(z0, z1), false, K.boxUV(1.0));
    boxC(cols, x0, OW.walk, z0, x1, y, z1);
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
  // 券门门扇 (2026-12-24 Muse): closed red double leaves filling each arch (rectangular part + arch
  // top approximated by a narrower upper leaf), with door nails rows; collider so the leaves are solid.
  // 东/西华门平时关闭, 与其他装饰性城门一致.
  for (const [u, w, hh] of holes) {
    const cz = g.z - u, leafH = hh - w / 2;
    for (const sx of [-1, 1]) {
      K.box(SM.gq, g.x - 0.09, 0, cz + (sx < 0 ? -w / 2 + 0.04 : 0.02), g.x + 0.09, leafH, cz + (sx < 0 ? -0.02 : w / 2 - 0.04), false, K.boxUV(1.5));
      K.box(SM.gq, g.x - 0.09, leafH, cz + (sx < 0 ? -w * 0.36 : 0.02), g.x + 0.09, hh - 0.12, cz + (sx < 0 ? -0.02 : w * 0.36), false, K.boxUV(1.5));
    }
    for (let r = 0; r < 6; r++) for (let cI = 0; cI < 7; cI++)
      K.box(K.M.glaze, g.x + outS * 0.09, 0.8 + r * (leafH - 1.4) / 5, cz - w / 2 + 0.45 + cI * (w - 0.9) / 6 - 0.05,
            g.x + outS * 0.17, 0.9 + r * (leafH - 1.4) / 5, cz - w / 2 + 0.45 + cI * (w - 0.9) / 6 + 0.05, false, K.boxUV(0.5));
    boxC(cols, g.x - 0.12, 0, cz - w / 2, g.x + 0.12, hh - 0.1, cz + w / 2);
  }
  // colliders: the piers between passages, the mass above the passages, the parapets
  for (let i = 0; i < cuts.length; i += 2) boxC(cols, g.x - hd, 0, g.z - cuts[i + 1], g.x + hd, H, g.z - cuts[i]);
  for (const [u, w, hh] of holes) boxC(cols, g.x - hd, hh - 0.4, g.z - u - w / 2, g.x + hd, H, g.z - u + w / 2);
  TZ.col(g.z - hl, H, g.x + outS * (hd - OW.parapetT), g.z + hl, OW.duoTop, g.x + outS * hd);
  TZ.col(g.z - hl, H, g.x - outS * hd, g.z + hl, OW.yuTop, g.x - outS * (hd - OW.parapetT));
}
// 护城河 banks and bridges (the water, the 驳岸 and the trench in the ground are permanent: js/bground.js): 矮墙 along the banks
// (gaps where bridges cross), flat stone bridges (deck top 0.12 m, 0.7 m 桥面 beam, two piers in the water, 石栏 1.0 m)
export function moat(K, cols, BM, waters, banks, bridges) {
  void waters;
  for (const [ax, az, bx, bz] of banks) {   // 矮墙 0.9 m × 0.5 m, grey stone, on the land side of the bank line
    const x0 = Math.min(ax, bx) - (ax === bx ? 0.25 : 0), x1 = Math.max(ax, bx) + (ax === bx ? 0.25 : 0), z0 = Math.min(az, bz) - (az === bz ? 0.25 : 0), z1 = Math.max(az, bz) + (az === bz ? 0.25 : 0);
    K.box(BM.step, x0, 0, z0, x1, 0.9, z1, false, K.boxUV(1.5)); boxC(cols, x0, 0, z0, x1, 1.0, z1);
  }
  for (const b of bridges) {
    const hw = b.w / 2, a = Math.min(b.from, b.to) - 0.6, e = Math.max(b.from, b.to) + 0.6, top = 0.12;
    const BX = (x0, y0, z0, x1, y1, z1, m, col) => { const r = b.axis === "x" ? [x0, z0, x1, z1] : [z0, x0, z1, x1]; K.box(m, r[0], y0, r[1], r[2], y1, r[3], false, K.boxUV(1.5)); if (col) boxC(cols, r[0], y0, r[1], r[2], y1, r[3]); };
    BX(a, -0.7, b.c - hw, e, top, b.c + hw, BM.step, true);
    const L = Math.abs(b.to - b.from), lo = Math.min(b.from, b.to);
    for (const f of [1 / 3, 2 / 3]) BX(lo + L * f - 1.0, -2.6, b.c - hw + 0.4, lo + L * f + 1.0, -0.7, b.c + hw - 0.4, BM.step, false);   // piers
    for (const s of [-1, 1]) BX(a, top, b.c + s * hw - (s > 0 ? 0.3 : 0), e, top + 1.0, b.c + s * hw + (s < 0 ? 0.3 : 0), K.M.marble, true);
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
