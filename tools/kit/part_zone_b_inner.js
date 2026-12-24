  // ================================================================================================================================
  // B-zone parts (hark2, 2026-12-17): 硬山殿 · 随墙琉璃门 · 影壁 · 院墙 — area-level builders on a KIT.ctx (the area's K), in page
  // coordinates. Generic names and parameters so 西六宫 (and any zone) can reuse them. Every default dimension is an estimate unless
  // noted. Each builder: (K, p, cols) — p = parameters incl. placement {x, y, z, rot} (rot as GGKit page rot: local front +Z;
  // 0 = faces south, π/2 = east, −π/2 = west, π = north); cols = collider list ([x0, y0, z0, x1, y1, z1] page boxes) or null.
  // ================================================================================================================================
  (function () {
    // plain (map-free) materials for the B-zone parts: the kit's image textures are optional (tex/ is not shipped), so these parts
    // take flat colours of the same hues; 写实 materials are applied separately (data/look.js) to the main halls only
    function bmats(K) {
      if (K.M._B) return K.M._B;
      const THREE = K.THREE, C = (h) => new THREE.Color(h).convertSRGBToLinear();
      const B = Object.create(K.M);
      B.wall = K.mat({ color: C(0x9b2c1d), roughness: 0.88, envMapIntensity: 0.35, name: "b_wall" }, "wall", { ao: 0.3, streak: 0.05, foot: 0.1 });
      B.brick = K.mat({ color: C(0x7b7a76), roughness: 0.95, name: "b_brick" });
      B.tile = K.mat({ color: C(0x9a7330), roughness: 0.6, envMapIntensity: 0.2, side: THREE.DoubleSide, name: "b_tile" }, "tile");
      B.marble = K.mat({ color: C(0xdcd7cb), roughness: 0.72, name: "b_marble" });
      B.step = K.mat({ color: C(0xcfcabd), roughness: 0.75, name: "b_step" });
      B.pave = K.mat({ color: C(0xa29f98), roughness: 0.85, name: "b_pave" });
      B.lattice = K.mat({ color: C(0x6e2216), roughness: 0.8, side: THREE.DoubleSide, name: "b_lattice" }, "wall", { ao: 0.3, streak: 0.04, foot: 0.08 });
      B.sanjiao = B.lattice;
      return (K.M._B = B);
    }
    KIT.bMaterials = bmats;
    // local → page helpers for one placement
    function frame(K, p) {
      const THREE = K.THREE, mt = new THREE.Matrix4().makeRotationY(p.rot || 0); mt.setPosition(p.x || 0, p.y || 0, p.z || 0);
      const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0);
      const toW = (x, y, z) => [(p.x || 0) + x * c + z * s, (p.y || 0) + y, (p.z || 0) - x * s + z * c];
      const B = (m, x0, y0, z0, x1, y1, z1, uvs) => {   // local axis-aligned box
        const g = new THREE.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0), Math.max(1e-3, z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        K.addGeo(m, g, mt, false, uvs === false ? null : K.boxUV(uvs || 1.6)); g.dispose();
      };
      const G = (m, g, uvFn) => { K.addGeo(m, g, mt, false, uvFn || null); g.dispose(); };
      const C = (cols, x0, y0, z0, x1, y1, z1) => {   // local box → page AABB collider
        if (!cols) return; const xs = [], zs = [];
        for (const x of [x0, x1]) for (const z of [z0, z1]) { const w = toW(x, 0, z); xs.push(w[0]); zs.push(w[2]); }
        cols.push([Math.min(...xs), (p.y || 0) + y0, Math.min(...zs), Math.max(...xs), (p.y || 0) + y1, Math.max(...zs)]);
      };
      return { mt, toW, B, G, C, THREE };
    }
    // two-slope 举架 profile across the depth: d = inward distance from the eave purlin line (−O … hz), height above the eave line
    function slopeProfile(hz, O, rise, n) {
      const pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, d = -O + (hz + O) * t; pts.push([d, d < 0 ? 0.42 * d : rise * Math.pow(d / hz, 1.35)]); }
      return pts;
    }
    // glazed tile roof for a straight two-slope run: board (M.tile) + 筒瓦 tubes (M.glaze) + 勾头 row + closed soffit; along local x
    function twoSlope(F, M, xa, xb, hz, O, yE, rise, opts) {
      const THREE = F.THREE, prof = slopeProfile(hz, O, rise, 10), L = xb - xa, tr = opts.tileR || 0.08, pitch = opts.tilePitch || 0.34;
      for (const s of [1, -1]) {
        const pos = [], uv = [], idx = [], zc = (d) => s * (hz - d);
        for (let i = 0; i < prof.length; i++) for (let j = 0; j <= 1; j++) { const [d, y] = prof[i]; pos.push(xa + j * L, yE + y, zc(d)); uv.push((j * L) / 0.8, i * 0.6); }
        for (let i = 0; i < prof.length - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, dd = a + 3; if (s > 0) idx.push(a, c, b, b, c, dd); else idx.push(a, b, c, b, dd, c); }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
        F.G(M.tile, g.toNonIndexed()); g.dispose();
        const tubes = [], n = Math.max(2, Math.round(L / pitch));
        for (let k = 0; k < n; k++) {
          const x = xa + ((k + 0.5) * L) / n, path = new THREE.CatmullRomCurve3(prof.map(([d, y]) => new THREE.Vector3(x, yE + y + tr * 0.6, zc(d))));
          tubes.push(new THREE.TubeGeometry(path, 8, tr, 4, false));
        }
        F.G(M.glaze, mergeGeos(THREE, tubes)); tubes.forEach((t) => t.dispose());
        const [de, ye] = prof[0];
        F.B(M.glaze, xa, yE + ye - 0.16, Math.min(zc(de), zc(de) - 0.1 * s), xb, yE + ye + 0.05, Math.max(zc(de), zc(de) - 0.1 * s));   // 勾头 / 滴水
        const sg = new THREE.PlaneGeometry(L, O + 0.2); sg.rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2); sg.translate((xa + xb) / 2, yE + ye - 0.17, zc(de / 2 - 0.05));
        F.G(M.soffit, sg);
      }
      const ridgeY = yE + rise;
      return { prof, ridgeY };
    }
    // ridge ends (吻): a compact glazed block stack (est.; the kit's 正吻 instancer only faces ±x)
    function wenBlock(F, M, x, y, sx, h) {
      F.B(M.glaze, x - 0.28, y, -0.3, x + 0.28, y + h * 0.65, 0.3, false);
      F.B(M.glaze, x - 0.2 - sx * 0.12, y + h * 0.65, -0.24, x + 0.2 - sx * 0.12, y + h, 0.24, false);
    }

    // -------------------------------------------------------------------------------------------- 硬山殿 (hard-gable hall)
    // p: x, y, z, rot; bays [m] (面阔 per 间, along local x); depth (前后檐柱 distance); colH; lang (前廊 depth, 0 = none);
    //    taiH (台明 height), taiOut (台明 beyond the columns), O (出檐), rise (举高 ridge above the eave line, default 0.62 × half depth),
    //    front: per-bay "door" | "window" (default door in the 明间), wallT (山墙 / back wall), xiajian (下碱 height), stairs: [w, …] (front);
    //    roof: "yingshan" (default) | "xieshan" (歇山 variant for small halls); through: true = 穿堂 (passage through the 明间, back door + 踏跺).
    KIT.yingshanHall = function (K, p, cols) {
      const F = frame(K, p), M = bmats(K), THREE = F.THREE;
      const bays = p.bays || [3.4, 3.4, 3.4], L = bays.reduce((a, c) => a + c, 0), hx = L / 2;
      const D = p.depth || 6.6, hz = D / 2, colH = p.colH || 3.8, lang = p.lang != null ? p.lang : 1.5, taiH = p.taiH != null ? p.taiH : 0.45;
      const tOut = p.taiOut != null ? p.taiOut : 0.9, O = p.O || 1.2, wt = p.wallT || 0.9, xj = p.xiajian || 1.0, rise = p.rise || hz * 0.62 * 1.2;
      const nb = bays.length, mid = Math.floor(nb / 2), front = p.front || bays.map((_, i) => (i === mid ? "door" : "window"));
      const AX = [-hx]; for (const b of bays) AX.push(AX[AX.length - 1] + b);
      // 台明
      F.B(M.marble, -hx - wt - tOut * 0.5, 0, -hz - tOut, hx + wt + tOut * 0.5, taiH, hz + tOut, 2.4);
      F.C(cols, -hx - wt - tOut * 0.5, 0, -hz - tOut, hx + wt + tOut * 0.5, taiH, hz + tOut);
      const y0 = taiH, yB = y0 + colH;
      // 踏跺 in front of the 明间 (and any listed)
      for (const st of p.stairs || [Math.min(bays[mid], 3.2)]) {
        const n = Math.max(2, Math.round(taiH / 0.15)), r = taiH / n, tr = 0.32;
        for (let i = 0; i < n; i++) { const z0 = hz + tOut + i * tr, yt = taiH - i * r; F.B(M.step || M.marble, -st / 2, 0, z0, st / 2, yt, z0 + tr + 0.02, 1.5); F.C(cols, -st / 2, 0, z0, st / 2, yt, z0 + tr); }
      }
      // columns: 檐柱 front (and back), red lacquer
      const colGeo = new THREE.CylinderGeometry(0.19, 0.21, colH, 12); colGeo.translate(0, y0 + colH / 2, 0);
      const cg = [];
      for (const x of AX) for (const z of [hz, -hz]) { const g = colGeo.clone(); g.translate(x, 0, z); cg.push(g); F.C(cols, x - 0.22, y0, z - 0.22, x + 0.22, yB, z + 0.22); }
      F.G(M.lacquer, mergeGeos(THREE, cg)); cg.forEach((g) => g.dispose()); colGeo.dispose();
      // 额枋 (旋子彩画 stand-in: green / blue bands) round the front and back
      for (const z of [hz, -hz]) { F.B(M.rafter, -hx, yB - 0.46, z - 0.17, hx, yB - 0.24, z + 0.17, false); F.B(M.glazeG, -hx, yB - 0.24, z - 0.17, hx, yB, z + 0.17, false); }
      // facade on the 金 line (behind the 前廊): 槛墙 + 槛窗 / 隔扇 per bay, 走马板 above
      const zf = hz - lang, kq = 0.9;
      for (let i = 0; i < nb; i++) {
        const x0 = AX[i] + 0.2, x1 = AX[i + 1] - 0.2, door = front[i] === "door", top = yB - 0.5;
        if (!door) { F.B(M.brick, x0, y0, zf - 0.25, x1, y0 + kq, zf + 0.25, 1.2); F.B(M.marble, x0 - 0.04, y0 + kq, zf - 0.28, x1 + 0.04, y0 + kq + 0.07, zf + 0.28, 2); }
        const yb = door ? y0 : y0 + kq + 0.07;
        if (!(p.through && i === mid)) {
          const gp = new THREE.PlaneGeometry(x1 - x0 - 0.2, top - yb - 0.1); gp.translate((x0 + x1) / 2, (yb + top) / 2, zf + 0.05);
          F.G(M.sanjiao, gp, (q, n, u, v) => [(u * (x1 - x0)) / 0.6, (v * (top - yb)) / 0.6]);
        }
        F.B(M.lacquer, x0, yb, zf - 0.06, x0 + 0.12, top, zf + 0.06, false); F.B(M.lacquer, x1 - 0.12, yb, zf - 0.06, x1, top, zf + 0.06, false);
        F.B(M.lacquer, x0, top - 0.1, zf - 0.07, x1, top, zf + 0.07, false);
        if (door && !(p.through && i === mid)) F.B(M.lacquer, (x0 + x1) / 2 - 0.05, yb, zf - 0.06, (x0 + x1) / 2 + 0.05, top, zf + 0.06, false);
      }
      // 2026-12-24 fix: bay facade segments stop 0.2 m short of each bay line, leaving a 0.4 m vertical slit
      // between neighbouring wall segments (visible through to the room once the dark filler is removed for
      // walkable rooms). Connect the segments on the facade line itself (zf, behind the eave columns):
      // brick 下碱 + lacquer post strip at every bay line, half strips at the ends meeting the 山墙.
      for (let i = 0; i <= nb; i++) {
        const xa = i === 0 ? AX[i] : AX[i] - 0.2, xb = i === nb ? AX[i] : AX[i] + 0.2, top = yB - 0.5;
        F.B(M.brick, xa, y0, zf - 0.25, xb, y0 + kq, zf + 0.25, 1.2);
        F.B(M.lacquer, xa, y0 + kq, zf - 0.13, xb, top, zf + 0.13, false);
      }
      F.B(M.board, -hx, yB - 0.5, zf - 0.08, hx, yB + 0.55, zf + 0.08, false);
      // closed interior; p.through (穿堂): a passage through the 明间 from the front door to a back door, with 踏跺 at the back too
      const pw = p.through ? bays[mid] - 0.5 : 0, px0 = AX[mid] + 0.25, px1 = AX[mid + 1] - 0.25;
      const spans = p.through ? [[-hx, px0], [px1, hx]] : [[-hx, hx]];
      for (const [a, b] of spans) {
        F.B(M.dark, Math.max(a, -hx + wt * 0.5), y0 + 0.02, -hz + wt * 0.5, Math.min(b, hx - wt * 0.5), yB + 0.5, zf - 0.3, false);
        F.C(cols, a === -hx ? -hx - wt : a, y0, -hz - wt * 0.5, b === hx ? hx + wt : b, yB + 2, zf + 0.15);
        // back wall (红墙 body over a grey 下碱)
        F.B(M.brick, a, y0, -hz - wt / 2, b, y0 + xj, -hz + wt / 2, 1.2);
        F.B(M.wall, a, y0 + xj, -hz - wt / 2, b, yB + 0.4, -hz + wt / 2, 2.4);
      }
      if (p.through) {
        const dh = yB - 0.6;
        F.B(M.wall, px0, dh, -hz - wt / 2, px1, yB + 0.4, -hz + wt / 2, 2.4); F.C(cols, px0, dh, -hz - wt * 0.5, px1, yB + 2, zf + 0.15);
        F.B(M.soffit, px0, dh - 0.02, -hz + wt * 0.5, px1, dh, zf, false);
        F.B(M.lacquer, px0, y0, -hz - 0.1, px0 + 0.14, dh, -hz + 0.1, false); F.B(M.lacquer, px1 - 0.14, y0, -hz - 0.1, px1, dh, -hz + 0.1, false);
        F.B(M.board, px0, y0, -hz + wt * 0.5, px0 + 0.05, dh, zf, false); F.B(M.board, px1 - 0.05, y0, -hz + wt * 0.5, px1, dh, zf, false);
        const n = Math.max(2, Math.round(taiH / 0.15)), r = taiH / n, tr = 0.32, sw = Math.min(bays[mid], 3.2);
        for (let i = 0; i < n; i++) { const z1 = -hz - tOut - i * tr, yt = taiH - i * r; F.B(M.step || M.marble, -sw / 2, 0, z1 - tr - 0.02, sw / 2, yt, z1, 1.5); F.C(cols, -sw / 2, 0, z1 - tr, sw / 2, yt, z1); }
      }
      // 廊 ceiling
      if (lang > 0) F.B(M.soffit, -hx, yB + 0.5, zf, hx, yB + 0.56, hz + 0.3, false);
      // roof (runs out over the 山墙)
      const yE = yB + 0.75, xr = hx + wt;
      if (p.roof === "xieshan") {   // 歇山 variant: side walls to the eave, core two-slope pulled in by the 收山, hip skirts + 山花 at the ends
        const xc = hx + wt - hz * 0.55, R = twoSlope(F, M, -xc, xc, hz, O, yE, rise, p), y1 = yE + rise * 0.5;
        for (const sx of [-1, 1]) {
          const xa = sx > 0 ? hx : -hx - wt;
          F.B(M.brick, xa, y0, -hz - wt / 2, xa + wt, y0 + xj, hz + wt / 2 - lang, 1.2); F.B(M.wall, xa, y0 + xj, -hz - wt / 2, xa + wt, yB + 0.4, hz + wt / 2 - lang, 2.4);
          F.C(cols, xa, y0, -hz - wt / 2, xa + wt, yB + 2, hz + wt / 2 - lang);
          const xe = sx * (hx + wt + O * 0.8), ye = yE - 0.42 * O, zt = hz * 0.62, sl = new THREE.BufferGeometry();
          const v = [xe, ye, -hz - O, xe, ye, hz + O, sx * xc, y1, zt, xe, ye, -hz - O, sx * xc, y1, zt, sx * xc, y1, -zt];
          sl.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); sl.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 4, 0, 4, 2, 0, 0, 4, 2, 0, 2], 2));
          if (sx < 0) { const a = sl.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } }
          sl.computeVertexNormals(); F.G(M.tile, sl);
          const shp = new THREE.Shape([[-zt, 0], [zt, 0], [0, R.ridgeY - y1]].map((q) => new THREE.Vector2(q[0], q[1])));
          const gs = new THREE.ExtrudeGeometry(shp, { depth: 0.12, bevelEnabled: false }); gs.rotateY(Math.PI / 2); gs.translate(sx * xc - 0.06, y1, 0);
          F.G(M.wall, gs, K.boxUV(2.4));
          for (const s of [1, -1]) { const a = F.toW(sx * xc, R.ridgeY + 0.1, 0), b = F.toW(sx * xc, y1 + 0.1, s * zt), c = F.toW(xe * 0.98, ye + 0.2, s * (hz + O * 0.9));
            K.sweep(M.glaze, [a, b], [[-0.16, -0.1], [0.16, -0.1], [0.13, 0.16], [-0.13, 0.16]], false, 1, true);
            K.sweep(M.glaze, [b, c], [[-0.16, -0.1], [0.16, -0.1], [0.13, 0.16], [-0.13, 0.16]], false, 1, true); }
        }
        F.B(M.glaze, -xc - 0.1, R.ridgeY - 0.05, -0.22, xc + 0.1, R.ridgeY + 0.5, 0.22, false);
        for (const sx of [-1, 1]) wenBlock(F, M, sx * (xc - 0.1), R.ridgeY + 0.45, sx, p.wenH || 1.1);
        return { ridgeY: (p.y || 0) + R.ridgeY, hx: hx + wt + O, hz: hz + O };
      }
      const R = twoSlope(F, M, -xr, xr, hz, O, yE, rise, p);
      // 山墙 to the roof line: extruded gable (red), 下碱 band, 墀头 at the front / back
      for (const sx of [-1, 1]) {
        const sh = new THREE.Shape(), pr = R.prof, ze = hz + O * 0.55;
        const pts = [[-ze, 0], [ze, 0], [ze, yE - y0 - 0.25]];
        for (const [d, y] of pr) if (d > -O * 0.55) pts.push([hz - d, yE - y0 + y - 0.02]);
        for (let i = pr.length - 1; i >= 0; i--) { const [d, y] = pr[i]; if (d > -O * 0.55) pts.push([-(hz - d), yE - y0 + y - 0.02]); }
        pts.push([-ze, yE - y0 - 0.25]);
        sh.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) sh.lineTo(q[0], q[1]);
        const g = new THREE.ExtrudeGeometry(sh, { depth: wt, bevelEnabled: false, curveSegments: 1 });
        g.rotateY(Math.PI / 2); g.translate(sx > 0 ? hx : -hx - wt, y0, 0);   // shape (z, y) → extruded along +x
        F.G(M.wall, g, K.boxUV(2.4));
        F.B(M.brick, sx > 0 ? hx : -hx - wt, y0, -ze - 0.02, sx > 0 ? hx + wt + 0.02 : -hx + 0.02, y0 + xj, ze + 0.02, 1.2);
        F.C(cols, sx > 0 ? hx : -hx - wt, y0, -ze, sx > 0 ? hx + wt : -hx, R.ridgeY, ze);
        // 垂脊 along the gable top (glazed, a little proud of the slope)
        for (const s of [1, -1]) {
          const path = R.prof.filter(([d]) => d > -O * 0.6).map(([d, y]) => { const w = F.toW(sx * (hx + wt * 0.5), yE + y + 0.16, s * (hz - d)); return [w[0], w[1], w[2]]; });
          K.sweep(M.glaze, path, [[-0.2, -0.12], [0.2, -0.12], [0.16, 0.2], [-0.16, 0.2]], false, 1, true);
        }
      }
      // 正脊 + 吻
      F.B(M.glaze, -xr - 0.1, R.ridgeY - 0.05, -0.22, xr + 0.1, R.ridgeY + 0.5, 0.22, false);
      for (const sx of [-1, 1]) wenBlock(F, M, sx * (xr - 0.1), R.ridgeY + 0.45, sx, p.wenH || 1.1);
      return { ridgeY: (p.y || 0) + R.ridgeY, hx: xr, hz: hz + O };
    };

    // -------------------------------------------------------------------------------------------- 随墙琉璃门 (glazed wall gate)
    // Defaults from 启祥门 (建筑史学刊 2022, 祝萌 等, 表7): 5.399 × 2.091 m, 檐高 4.422 m, 须弥座 ≈ 0.93 m; 通高 5.92 m. Opening,
    // 斗拱 band and roof detail est. p: x, y, z, rot; w, d, eaveH, baseH, open: {w, h}, leaves: "open" | "closed", roof: "xieshan" | "wudian".
    KIT.liulimen = function (K, p, cols) {
      const F = frame(K, p), M = bmats(K), THREE = F.THREE;
      const w = p.w || 5.4, d = p.d || 2.1, hx = w / 2, hz = d / 2, eH = p.eaveH || 4.42, bH = p.baseH || 0.93, ow = (p.open && p.open.w) || 2.3, oh = (p.open && p.open.h) || 3.2;
      const glazeG = M.glazeG, gold = M.glaze;
      // 琉璃须弥座 (yellow / green bands) on both piers
      for (const sx of [-1, 1]) {
        const x0 = sx < 0 ? -hx : ow / 2, x1 = sx < 0 ? -ow / 2 : hx;
        F.B(M.marble, x0 - 0.06, 0, -hz - 0.06, x1 + (sx < 0 ? 0 : 0.06), 0.18, hz + 0.06, 1.2);
        F.B(gold, x0, 0.18, -hz, x1, 0.36, hz, false); F.B(glazeG, x0 + 0.06, 0.36, -hz + 0.06, x1 - 0.06, bH - 0.2, hz - 0.06, false); F.B(gold, x0, bH - 0.2, -hz, x1, bH, hz, false);
        F.B(M.wall, x0, bH, -hz, x1, eH - 0.9, hz, 2.4);                                   // 红墙 piers
        F.C(cols, x0, 0, -hz, x1, eH, hz);
        // 琉璃 corner panel (盒子) on each face, est.
        for (const zs of [1, -1]) F.B(glazeG, x0 + 0.35, bH + 0.7, zs * hz - 0.02, x1 - 0.35, bH + 1.7, zs * hz + 0.02 * zs, false);
      }
      // lintel over the opening, 额枋 / 垫板 band (green + yellow glaze), 平身科 stand-in
      F.B(M.wall, -ow / 2, oh, -hz, ow / 2, eH - 0.9, hz, 2.4);
      F.B(glazeG, -hx - 0.05, eH - 0.9, -hz - 0.05, hx + 0.05, eH - 0.6, hz + 0.05, false);
      F.B(gold, -hx - 0.1, eH - 0.6, -hz - 0.1, hx + 0.1, eH - 0.48, hz + 0.1, false);
      for (let i = 0; i < 7; i++) { const x = -hx + (i + 0.5) * (w / 7); for (const zs of [1, -1]) F.B(glazeG, x - 0.14, eH - 0.48, zs * (hz + 0.05) - 0.16, x + 0.14, eH - 0.18, zs * (hz + 0.05) + 0.16, false); }
      F.C(cols, -ow / 2, oh, -hz, ow / 2, eH, hz);
      // door frame + two 板门 leaves with 门钉 (red, studded); "open" swings them in (toward local −z) along the jambs
      F.B(M.lacquerD || M.lacquer, -ow / 2 - 0.12, 0, -0.18, -ow / 2, oh, 0.18, false); F.B(M.lacquerD || M.lacquer, ow / 2, 0, -0.18, ow / 2 + 0.12, oh, 0.18, false);
      F.B(M.marble, -ow / 2 - 0.2, 0, -hz, ow / 2 + 0.2, 0.16, hz, 1.2);   // 门枕石 / 下槛 sill (flush)
      const lw = ow / 2, open = p.leaves !== "closed";
      for (const sx of [-1, 1]) {
        const hingeX = sx * ow / 2, t = 0.09;
        if (open) F.B(M.lacquer, hingeX - (sx > 0 ? t : 0) - (sx < 0 ? 0 : 0), 0.16, -lw - 0.05, hingeX + (sx < 0 ? t : 0), oh - 0.05, -0.05, false);
        else F.B(M.lacquer, sx < 0 ? -ow / 2 : 0, 0.16, -t / 2, sx < 0 ? 0 : ow / 2, oh - 0.05, t / 2, false);
        // 门钉 rows (gilt studs, est. 7 × 5) on the outward face
        const studs = [], sg = new THREE.SphereGeometry(0.045, 6, 4);
        for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
          const v = 0.4 + r * ((oh - 0.8) / 6), u = 0.12 + c * ((lw - 0.24) / 4), g = sg.clone();
          if (open) g.translate(hingeX + (sx > 0 ? -t - 0.02 : t + 0.02), 0.16 + v, -0.05 - u - 0.02);
          else g.translate(sx < 0 ? -ow / 2 + u : u, 0.16 + v, t / 2 + 0.02);
          studs.push(g);
        }
        F.G(M.gilt, mergeGeos(THREE, studs)); studs.forEach((g) => g.dispose()); sg.dispose();
        if (!open) F.C(cols, sx < 0 ? -ow / 2 : 0, 0, -t, sx < 0 ? 0 : ow / 2, oh, t);
        else F.C(cols, hingeX - 0.1, 0, -lw - 0.1, hingeX + 0.1, oh, 0);
      }
      // roof: small hip / 歇山 cap on a two-slope core, 正脊 + 吻 (est.)
      const O = 0.75, yE = eH - 0.18, rise = p.rise || 1.15;
      const R = twoSlope(F, M, -hx - O * 0.6, hx + O * 0.6, hz, O, yE, rise, { tileR: 0.065, tilePitch: 0.3 });
      for (const sx of [-1, 1]) {   // 撒头 / hip ends: sloped tile planes closing the gable, 山花 (red) for 歇山
        const x0 = sx * (hx + O * 0.6), sl = new THREE.BufferGeometry(), y1 = yE + rise * 0.55, yl = yE - 0.3;
        const v = [x0, yl, -hz - O, x0, yl, hz + O, sx * (hx - 0.2), y1, hz * 0.6, x0, yl, -hz - O, sx * (hx - 0.2), y1, hz * 0.6, sx * (hx - 0.2), y1, -hz * 0.6];
        sl.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); sl.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
        if (sx < 0) { const a = sl.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } }
        sl.computeVertexNormals(); F.G(M.tile, sl);
        const shp = new THREE.Shape([[-hz * 0.6, 0], [hz * 0.6, 0], [0, rise * 0.45]].map((q) => new THREE.Vector2(q[0], q[1])));
        const gs = new THREE.ExtrudeGeometry(shp, { depth: 0.08, bevelEnabled: false }); gs.rotateY(Math.PI / 2); gs.translate(sx * (hx - 0.2) - 0.04, y1, 0);
        F.G(p.roof === "wudian" ? M.tile : M.board, gs);
      }
      F.B(gold, -hx + 0.1, R.ridgeY - 0.05, -0.16, hx - 0.1, R.ridgeY + 0.38, 0.16, false);
      for (const sx of [-1, 1]) wenBlock(F, M, sx * (hx - 0.2), R.ridgeY + 0.33, sx, 0.75);
      return { top: (p.y || 0) + R.ridgeY + 0.5 };
    };

    // -------------------------------------------------------------------------------------------- 影壁 (screen wall)
    // style "stone" (汉白玉: 须弥座, framed panel, stone cap), "glaze" (红墙 body, 琉璃 frame / 盒子, tiled roof) or "pingmen" (木屏门). Sizes est.
    // p: x, y, z, rot; w, t (thickness), h (to the top of the body), baseH, style.
    KIT.yingbi = function (K, p, cols) {
      const F = frame(K, p), M = bmats(K), THREE = F.THREE;
      const w = p.w || 5.6, t = p.t || 0.9, h = p.h || 3.6, bH = p.baseH || 0.8, hx = w / 2, ht = t / 2, stone = (p.style || "stone") === "stone";
      if (p.style === "pingmen") {   // 木屏门影壁: 4 leaves (green 屏门 in a red frame) between two posts on stone 抱鼓 bases, est.
        const pw = p.w || 4.8, ph = p.h || 3.2, px = pw / 2;
        for (const sx of [-1, 1]) { F.B(M.marble, sx * px - 0.35, 0, -0.45, sx * px + 0.35, 0.7, 0.45, 1.2); F.B(M.lacquer, sx * px - 0.14, 0, -0.14, sx * px + 0.14, ph + 0.3, 0.14, false); }
        F.B(M.lacquer, -px, ph - 0.05, -0.1, px, ph + 0.18, 0.1, false); F.B(M.lacquer, -px, 0.05, -0.08, px, 0.2, 0.08, false);
        const lw = (pw - 0.28) / 4;
        for (let i = 0; i < 4; i++) { const x0 = -px + 0.14 + i * lw; F.B(M.rafter, x0 + 0.02, 0.2, -0.04, x0 + lw - 0.02, ph - 0.05, 0.04, false); F.B(M.lacquer, x0 + lw - 0.03, 0.2, -0.05, x0 + lw, ph - 0.05, 0.05, false); }
        F.C(cols, -px - 0.35, 0, -0.45, px + 0.35, ph + 0.3, 0.45);
        return {};
      }
      F.B(M.marble, -hx - 0.2, 0, -ht - 0.2, hx + 0.2, bH * 0.3, ht + 0.2, 1.6);
      F.B(M.marble, -hx - 0.05, bH * 0.3, -ht - 0.05, hx + 0.05, bH * 0.45, ht + 0.05, 1.6);
      F.B(M.marble, -hx + 0.12, bH * 0.45, -ht + 0.08, hx - 0.12, bH * 0.8, ht - 0.08, 1.6);   // 束腰
      F.B(M.marble, -hx - 0.08, bH * 0.8, -ht - 0.08, hx + 0.08, bH, ht + 0.08, 1.6);
      const body = stone ? M.marble : M.wall;
      F.B(body, -hx, bH, -ht, hx, h, ht, stone ? 1.6 : 2.4);
      for (const zs of [1, -1]) {   // frame + centre panel on both faces
        const z = zs * (ht + 0.03), fm = stone ? M.marble : M.glazeG;
        F.B(fm, -hx + 0.15, bH + 0.15, z - 0.04, hx - 0.15, bH + 0.3, z + 0.04, 1.2); F.B(fm, -hx + 0.15, h - 0.3, z - 0.04, hx - 0.15, h - 0.15, z + 0.04, 1.2);
        F.B(fm, -hx + 0.15, bH + 0.15, z - 0.04, -hx + 0.3, h - 0.15, z + 0.04, 1.2); F.B(fm, hx - 0.3, bH + 0.15, z - 0.04, hx - 0.15, h - 0.15, z + 0.04, 1.2);
        const cw = Math.min(1.8, w * 0.32), ch = Math.min(1.4, (h - bH) * 0.45), cy = (bH + h) / 2;
        F.B(stone ? M.step || M.marble : M.glazeG, -cw / 2, cy - ch / 2, z - 0.05, cw / 2, cy + ch / 2, z + 0.05, 0.8);   // 盒子 (carved / glazed centre)
      }
      if (stone) {   // stone cap: two shallow slopes + ridge in marble
        F.B(M.marble, -hx - 0.25, h, -ht - 0.25, hx + 0.25, h + 0.16, ht + 0.25, 1.6);
        F.B(M.marble, -hx - 0.1, h + 0.16, -ht - 0.05, hx + 0.1, h + 0.42, ht + 0.05, 1.6);
        F.B(M.marble, -hx, h + 0.42, -0.14, hx, h + 0.62, 0.14, 1.6);
      } else {
        const R = twoSlope(F, M, -hx - 0.3, hx + 0.3, ht, 0.5, h + 0.2, 0.55, { tileR: 0.06, tilePitch: 0.28 });
        F.B(M.glaze, -hx - 0.3, R.ridgeY - 0.05, -0.14, hx + 0.3, R.ridgeY + 0.3, 0.14, false);
      }
      F.C(cols, -hx - 0.2, 0, -ht - 0.2, hx + 0.2, h + 0.6, ht + 0.2);
      return {};
    };

    // -------------------------------------------------------------------------------------------- 院墙 (courtyard wall)
    // One straight run a → b ([x, z] page) with a grey brick 下碱, red body and a glazed two-slope coping. opts: h (to the coping
    // foot), t, y0, xiajian. Sizes est. (内廷 院墙 ≈ 4.6–6 m).
    KIT.yuanqiang = function (K, a, b, opts, cols) {
      const o = opts || {}, M = bmats(K), THREE = K.THREE;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return;
      const rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);   // local +x along a → b
      const F = frame(K, { x: (a[0] + b[0]) / 2, y: o.y0 || 0, z: (a[1] + b[1]) / 2, rot });
      const H = o.h || 4.8, T = o.t || 1.0, xj = o.xiajian || 1.1, hx = L / 2, ht = T / 2;
      F.B(M.brick, -hx, 0, -ht - 0.03, hx, xj, ht + 0.03, 1.2);
      F.B(M.wall, -hx, xj, -ht, hx, H, ht, 2.4);
      // coping: 檐 course + two tile slopes + ridge (glazed)
      F.B(M.glaze, -hx - 0.05, H, -ht - 0.28, hx + 0.05, H + 0.16, ht + 0.28, false);
      for (const s of [1, -1]) {
        const sl = new THREE.PlaneGeometry(L + 0.1, Math.hypot(ht + 0.3, 0.5)); sl.rotateX(-Math.PI / 2 + s * Math.atan2(0.5, ht + 0.3));
        sl.translate(0, H + 0.16 + 0.25, s * (ht + 0.3) / 2);
        F.G(M.tile, sl, (q, n, u, v) => [u * (L + 0.1) / 0.8, v]);
      }
      F.B(M.glaze, -hx - 0.05, H + 0.6, -0.17, hx + 0.05, H + 0.86, 0.17, false);
      F.C(cols, -hx, 0, -ht, hx, H + 0.9, ht);
    };
    // a closed 院 on an axis-aligned page box [xmin, zmin, xmax, zmax]; gaps: [{side: "S" | "N" | "E" | "W", at, w}] (at = x on S / N,
    // z on E / W), the wall line runs on the box edge.
    KIT.yuanqiangBox = function (K, box, gaps, opts, cols) {
      const [x0, z0, x1, z1] = box, sides = { S: [[x0, z1], [x1, z1], 0], N: [[x0, z0], [x1, z0], 0], W: [[x0, z0], [x0, z1], 1], E: [[x1, z0], [x1, z1], 1] };
      const T = (opts && opts.t) || 1.0;
      for (const k of ["S", "N", "W", "E"]) {
        const [a, b, ax] = sides[k], g = (gaps || []).filter((q) => q.side === k).sort((p, q) => p.at - q.at);
        let cur = ax ? a[1] : a[0]; const end = ax ? b[1] : b[0], pt = (v) => (ax ? [a[0], v] : [v, a[1]]);
        const ext = k === "S" || k === "N" ? T / 2 : 0;   // the S / N runs cover the corners
        cur -= ext;
        for (const q of g) { const s = q.at - q.w / 2, e = q.at + q.w / 2; if (s > cur + 0.05) KIT.yuanqiang(K, pt(cur), pt(s), opts, cols); cur = e; }
        if (end + ext > cur + 0.05) KIT.yuanqiang(K, pt(cur), pt(end + ext), opts, cols);
      }
    };
  })();
