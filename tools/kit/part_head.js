/* 故宫 code-built halls kit (patch19, 2026-12-15). Our own code (Three.js r147, global THREE).
 * A parametric component kit refactored from the patch18 体仁阁 pilot: materials with weathering, merged batches + instancing,
 * 台明 / 踏跺 / 御路, 柱 + 柱础, 额枋 with rule-laid 和玺彩画 (atlas strips per span), 平板枋, 斗拱 of any 踩 (翘 / 昂 tiers:
 * 坐斗, 正心瓜拱 / 万拱, 单才瓜拱 / 万拱, 厢拱, 十八斗, 三才升, 昂 with 昂嘴, 蚂蚱头, 撑头木, 正心枋 / 拽枋 / 挑檐枋, 角科 斜昂),
 * 隔扇 (五抹 / 四抹, 三交六椀 / 斜方格 棂心, 云龙 裙板, 看叶), 槛窗 + 槛墙, 板门, roofs (庑殿 with 推山, 歇山 with 收山 + 山花 +
 * 博脊, 四角攒尖 + 宝顶, 重檐 lower ring roofs), 筒瓦 / 板瓦 / 勾头 / 滴水, 檐椽 + 飞椽, 角梁 + 套兽, 正脊 + 正吻, 垂脊 / 戗脊 / 角脊
 * with 垂兽 and 仙人 + 走兽 in their fixed order (龙 凤 狮子 天马 海马 狻猊 押鱼 獬豸 斗牛 行什), 匾额.
 * Buildings are parameter objects (GGKit.SPECS) with cited dimensions; sources and estimates: codehalls/NOTES.md.
 * Frames: each building is built in its own local frame (front = +Z, X along the front, Y up from its base) and placed by
 * spec.page {x, y, z, rot}; colliders come back in page coordinates. */
(function () {
  "use strict";
  const KIT = {};
  // monotone cubic through (xs, ys)
  function mono(xs, ys) {
    const n = xs.length, m = new Array(n), d = [];
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    return (x) => {
      if (x <= xs[0]) return ys[0] + m[0] * (x - xs[0]);
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }
  const eaveH = (E) => (d) => (d >= -E.yan ? E.sYan * d : -E.sYan * E.yan + E.sFei * (d + E.yan));
  // 举架 profile: 步架 widths + 举 ratios → cumulative (distance, height) and a smooth monotone curve
  function juProfile(steps, ju) {
    const D = [0], H = [0];
    for (let i = 0; i < steps.length; i++) { D.push(D[i] + steps[i]); H.push(H[i] + steps[i] * ju[i]); }
    return { D, H, f: mono(D, H) };
  }
  // ---------- roof definition (shared by surfaces, tiles, ridges, rafters, colliders) ----------
  // o: hx, hz (正心桁 half sizes), O (出檐), hf / hs (height of the front / side face at inward distance d), y0, L (起翘),
  //    J (冲出), c (翼角 curve length), dzMax / dxMax (inner limits), cx / cz (centre), gable (歇山: side face ends at dxMax, the
  //    front face runs to the ridge for |x| ≤ hx − dxMax, a 山花 closes it)
  function makeRoof(o) {
    const R = Object.assign({ cx: 0, cz: 0 }, o);
    const sm = (t, c) => (t >= c ? 0 : (1 - t / c) * (1 - t / c));
    R.k = (u, v) => sm(Math.max(0, u), R.c) * sm(Math.max(0, v), R.c);
    R.Xd = R.hx + R.O; R.Zd = R.hz + R.O;
    R.solve = (f, target, lo, hi) => { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) < target) lo = m; else hi = m; } return (lo + hi) / 2; };
    R.dzEnd = (dx) => ((R.gable && dx >= R.dxMax - 1e-6) || R.hs(dx) >= R.hf(R.dzMax) ? R.dzMax : R.solve(R.hf, R.hs(dx), -R.O, R.dzMax));
    R.dxEnd = (dz) => (R.hf(dz) >= R.hs(R.dxMax) ? R.dxMax : R.solve(R.hs, R.hf(dz), -R.O, R.dxMax));
    R.pt = (face, s, a, d, off) => {
      let x, z, u, v;
      if (face === "F") { x = a; z = s * (R.hz - d); u = d + R.O; v = R.Xd - Math.abs(a); }
      else { z = a; x = s * (R.hx - d); u = d + R.O; v = R.Zd - Math.abs(a); }
      const h = face === "F" ? R.hf(d) : R.hs(d);
      const k = R.k(u, v);
      const y = R.y0 + h + R.L * k + (off || 0);
      x += Math.sign(x || 1) * R.J * k; z += Math.sign(z || 1) * R.J * k;
      return [x + R.cx, y, z + R.cz];
    };
    return R;
  }
  KIT.mono = mono; KIT.eaveH = eaveH; KIT.makeRoof = makeRoof; KIT.juProfile = juProfile;
  function mergeGeos(THREE, geos) {
    const P = [], N = [], U = [];
    for (const g0 of geos) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
      if (g !== g0) g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    out.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    return out;
  }
  KIT.mergeGeos = mergeGeos;
