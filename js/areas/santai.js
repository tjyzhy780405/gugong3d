// area: 三台 (土字形 three tiers, 须弥座, 汉白玉栏杆, 踏跺 with 御路) + the 卡墙 on its tiers. Halls are kit buildings (world.js).
import { makeArea, finish } from "./common.js";
import { platform, stair, gongqiang, instLOD } from "../parts.js";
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
  // 螭首排水口 (2026-12-25 Muse): 三层台基束腰边缘一圈龙头螭首, 头伸出栏杆外张口排水.
  // 数量按 data/santai.js 源模型计数 chishou 1184 分摊三层 (间距约 1.8 m, 与栏板节间对应, 估计); 楼梯口跳过. 无碰撞.
  {
    const T = ctx.THREE, pieces = [];
    const ell = (x, y, z, rx, ry, rz) => { const g = new T.SphereGeometry(1, 7, 5); g.scale(rx, ry, rz); g.translate(x, y, z); pieces.push(g); };
    const cone = (x, y, z, r, len, rz2, rx2 = 0) => { const g = new T.CylinderGeometry(0.001, r, len, 5); if (rx2) g.rotateX(rx2); g.rotateZ(rz2); g.translate(x, y, z); pieces.push(g); };
    const tor = (x, y, z, R, r, arc, rx2, rz2) => { const g = new T.TorusGeometry(R, r, 5, 12, arc); g.rotateX(rx2); g.rotateZ(rz2); g.translate(x, y, z); pieces.push(g); };
    const box = (x, y, z, sx, sy, sz) => { const g = new T.BoxGeometry(sx, sy, sz); g.translate(x, y, z); pieces.push(g); };
    // local: +x = 向外排水方向, 原点在台基边缘面
    box(-0.18, 0, 0, 0.42, 0.34, 0.40);                       // 颈根入墙
    ell(0.10, 0.02, 0, 0.24, 0.20, 0.19);                     // 龙首
    ell(0.30, -0.02, 0, 0.16, 0.11, 0.14);                    // 吻
    ell(0.28, -0.16, 0, 0.13, 0.06, 0.12);                    // 下颌张口
    ell(0.42, 0.05, 0, 0.07, 0.06, 0.08);                     // 鼻
    for (const sz of [-1, 1]) {
      ell(0.20, 0.13, sz * 0.11, 0.055, 0.055, 0.045);        // 眼
      cone(-0.02, 0.24, sz * 0.10, 0.045, 0.30, 0.95, sz * 0.4);   // 角后掠
      cone(0.02, 0.16, sz * 0.19, 0.035, 0.20, 1.3, sz * 0.6);     // 耳鳍
      cone(0.44, -0.10, sz * 0.09, 0.016, 0.26, 1.9, sz * 0.5);    // 须
      cone(0.40, -0.08, sz * 0.07, 0.026, 0.11, Math.PI);          // 獠牙
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ell(-0.04 + Math.cos(a) * 0.10, 0.10 + Math.sin(a) * 0.13, Math.sin(a * 2) * 0.12, 0.065, 0.065, 0.06); } // 鬃卷
    cone(0.06, 0.30, 0, 0.04, 0.18, 0.4);                     // 额顶鬃
    tor(-0.16, 0, 0, 0.20, 0.045, Math.PI * 2, 0, Math.PI / 2);    // 颈环
    const geo = K.mergeGeos(pieces); pieces.forEach((g) => g.dispose());
    // 远版螭首: 颈根 + 龙首/吻轮廓 (~90 面; 精细版 1692->约1030 面, 1170 只全精细是帧率大头, 2026-12-26)
    const sp = [];
    const sbox = new T.BoxGeometry(0.42, 0.34, 0.40); sbox.translate(-0.18, 0, 0); sp.push(sbox);
    const shead = new T.SphereGeometry(1, 6, 4); shead.scale(0.26, 0.21, 0.19); shead.translate(0.14, 0, 0); sp.push(shead);
    const smuz = new T.SphereGeometry(1, 6, 4); smuz.scale(0.16, 0.10, 0.13); smuz.translate(0.34, -0.06, 0); sp.push(smuz);
    const geoSimple = K.mergeGeos(sp); sp.forEach((g) => g.dispose());
    const mats = [];
    for (const t of tiers) {
      const P2 = t.P, cx = 0, cz = P2.reduce((a, q) => a + q[1], 0) / P2.length;
      for (let i = 0; i < P2.length; i++) {
        const a = P2[i], b = P2[(i + 1) % P2.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 2) continue;
        const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
        let nx = uz, nz = -ux;                                 // outward normal (away from centroid)
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
        const rot = Math.atan2(-nz, nx);
        const n = Math.max(1, Math.round(L / 1.78));
        for (let k = 0; k < n; k++) {
          const d = (k + 0.5) / n * L, x = a[0] + ux * d, z = a[1] + uz * d;
          if (stairs.some((st) => st.tier === t.k && Math.hypot(x - st.head[0], z - st.head[1]) < st.width / 2 + 0.8)) continue;
          const m = new T.Matrix4().makeRotationY(rot);
          m.setPosition(x + nx * 0.05, t.top_y - 0.62, z + nz * 0.05);
          mats.push(m);
        }
      }
    }
    instLOD(K, geo, geoSimple, K.M.marble, mats);
    A.chishou = mats.length;
  }
  // 卡墙 on the tiers (page: z −396.56…−393.75 beside 太和殿, z −529.89…−527.11 beside 保和殿)
  for (const s of [-1, 1]) {
    for (const [z, segs] of [[-395.15, [[32.0, 53.75, 8.13], [53.75, 58.95, 6.254], [58.95, 63.74, 4.378]]], [-528.5, [[24.8, 53.75, 8.13], [53.75, 58.95, 6.254], [58.95, 61.75, 4.378]]]])
      for (const [a, b, y0] of segs) gongqiang(K, [s * a, z], [s * b, z], { h: 5.14, t: 2.8, y0 }, cols);
  }
  return finish(A);
}
