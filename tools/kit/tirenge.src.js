/* 体仁阁 — code-built pilot (patch18, 2026-12-15). Our own code (Three.js r147, global THREE).
 * Assembles the building from parametric components: 月台 + 汉白玉栏杆 + 御路踏跺, 台明, 柱 + 柱础, 额枋 with rule-laid
 * 龙草和玺彩画, 斗拱 (三踩单昂 lower, 五踩重昂 upper; 坐斗 / 拱 / 昂 / 升 / 耍头, instanced), 腰檐 + 平座 (挂落板), 擎檐柱 +
 * 寻杖栏杆 + 雀替, 槅扇 / 直棂窗 / 板门 + 门簪, 庑殿顶 with 举架 profile, 推山, 翼角起翘 / 冲出, 檐椽 + 飞椽 (painted heads),
 * 筒瓦 / 板瓦 / 勾头 / 滴水, 正脊 + 正吻, 垂脊 + 垂兽 + 仙人 + 7 走兽, 套兽, 牌匾, 铁缸. Dimensions: see tirenge/NOTES.md.
 * Local frame: X along the 9-bay front (page +Z = south), Y up from the plaza, front (west) = +Z; page: rotate −90° about Y,
 * translate (108, 0, −298.7). */
(function () {
  "use strict";
  const TC = {};
  const DK = 0.075;                 // 斗口 7.5 cm (故宫学刊 2006 survey of 弘义阁 / 体仁阁)
  // ---------- plan (survey of 弘义阁, 庑座层 plan: axes 1–12 / rows A–F, mm) ----------
  const AXI = [1.040, 2.240, 4.768, 4.768, 4.768, 6.419, 4.768, 4.768, 4.768, 2.240, 1.040];
  const ROWI = [1.040, 2.176, 8.064, 2.176, 1.040];
  const AX = [0]; for (const s of AXI) AX.push(AX[AX.length - 1] + s);
  const AXL = AX[AX.length - 1]; for (let i = 0; i < AX.length; i++) AX[i] -= AXL / 2;   // axis 1 → AX[0]
  const RW = [0]; for (const s of ROWI) RW.push(RW[RW.length - 1] + s);
  const RWL = RW[RW.length - 1]; for (let i = 0; i < RW.length; i++) RW[i] = RWL / 2 - RW[i]; // A (front, +z) → RW[0]
  const ZC = -1.5;                  // building centre on the 月台 (estimate: 台中央偏后)
  const P = {
    tai: { x0: -24.25, x1: 24.25, z0: -15.0, z1: 12.5, h: 3.70 },   // 月台: survey 63.3 × 27.5 × 3.7 m; N–S shortened to 48.5 m (see notes)
    y1: 4.00,                         // 台明 top (0.30 m above 月台, estimate)
    taiming: [21.92, 8.32],           // 台明 half sizes: 43.84 × 16.64 m (1646 record 长十三丈七尺 宽五丈二尺, 1 尺 = 0.32 m)
    // lower storey
    colL: 9.20, laoDa: [8.62, 9.20], laoDian: [8.40, 8.62], laoXiao: [7.98, 8.40], pingL: [9.20, 9.40], zxL: 10.00,
    // 腰檐 / 平座
    yaoS0: 10.59, pzFace: 0.20, weiji: [10.40, 10.75], pzBand: [10.75, 11.15], guaban: [11.15, 12.03], pzEdge: [12.03, 12.12], yp: 12.12,
    // upper storey
    colU: 15.80, upDa: [15.32, 15.80], upDian: [15.14, 15.32], upXiao: [14.78, 15.14], pingU: [15.80, 15.98], zxU: 16.92,
    qyTop: 16.55, qyFang: [16.20, 16.55],
    roofS0: 0.59,                     // tile surface above the 正心桁 centre (桁 r + 椽 + 望板 + 苫背 + 瓦)
  };
  TC.AX = AX; TC.RW = RW; TC.P = P; TC.ZC = ZC;
  // 举架 (九檩): 檐步 五举, 下金 六五举, 上金 七五举, 脊步 九举; 步架 = (进深 B–E)/8
  const BU = (RW[1] - RW[4]) / 8;            // 1.552
  const JU = [0, 0.5, 0.65, 0.75, 0.9];
  const HF = [0]; for (let i = 1; i <= 4; i++) HF.push(HF[i - 1] + JU[i] * BU);
  const DF = [0, BU, 2 * BU, 3 * BU, 4 * BU];
  // 推山: each side 步架 after the 檐步 shortened 10 % on the previous one
  const DS = [0]; { let b = BU; for (let i = 1; i <= 4; i++) { DS.push(DS[i - 1] + b); b *= 0.9; } }
  const HXU = (AX[10] - AX[1]) / 2, HZU = RW[1];      // upper 正心桁 half sizes (B/E × 2/11): 19.754, 6.208
  const RIDGE = HXU - DS[4];                         // ridge half length (推山)
  const EAVE_U = { yan: 1.5, fei: 0.53, sYan: 0.5, sFei: 0.3, tiao: 0.45 };   // 上檐出 21 斗口 + 五踩 出踩 6 斗口 = 2.03 m
  const EAVE_L = { yan: 1.3, fei: 0.5, sYan: 0.85, sFei: 0.5, tiao: 0.225 };   // 腰檐 is steep (≈ 1.8 m rise over 1.6 m in the photos)  // 腰檐: 三踩 出踩 3 斗口
  const OU = EAVE_U.yan + EAVE_U.fei, OL = EAVE_L.yan + EAVE_L.fei;
  TC.dims = { BU, HF, DF, DS, RIDGE, HXU, HZU, OU, OL };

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
  const upF = mono(DF, HF), upS = mono(DS, HF), eU = eaveH(EAVE_U), eL = eaveH(EAVE_L);
  const hUF = (d) => (d < 0 ? eU(d) : upF(d)), hUS = (d) => (d < 0 ? eU(d) : upS(d));
  const hL = (d) => (d < 0 ? eL(d) : EAVE_L.sYan * d * 1.6);      // 腰檐 under the 平座 keeps rising (hidden)

  // ---------- roof definition (shared by surfaces, tiles, ridges, rafters, colliders) ----------
  function makeRoof(o) {
    // o: hx, hz (正心桁 half sizes), O (出檐), hf, hs (height of inward distance), y0, L (起翘), J (冲出), c, dzMax, dxMax
    const R = Object.assign({}, o);
    const sm = (t, c) => (t >= c ? 0 : (1 - t / c) * (1 - t / c));
    // corner factor for a point given its inward distance from the drip (u) and distance from the corner along the eave (v)
    R.k = (u, v) => sm(Math.max(0, u), R.c) * sm(Math.max(0, v), R.c);
    R.Xd = R.hx + R.O; R.Zd = R.hz + R.O;
    // hip: for a front inward distance dz the side inward distance dx with equal height
    R.solve = (f, target, lo, hi) => { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) < target) lo = m; else hi = m; } return (lo + hi) / 2; };
    R.dzEnd = (dx) => (R.hs(dx) >= R.hf(R.dzMax) ? R.dzMax : R.solve(R.hf, R.hs(dx), -R.O, R.dzMax));
    R.dxEnd = (dz) => (R.hf(dz) >= R.hs(R.dxMax) ? R.dxMax : R.solve(R.hs, R.hf(dz), -R.O, R.dxMax));
    // point on face: face "F" (front/back, s = ±1 on z), param a = x (along), d = inward distance from 正心桁 line
    R.pt = (face, s, a, d, off) => {
      let x, z, u, v;
      if (face === "F") { x = a; z = s * (R.hz - d); u = d + R.O; v = R.Xd - Math.abs(a); }
      else { z = a; x = s * (R.hx - d); u = d + R.O; v = R.Zd - Math.abs(a); }
      const h = face === "F" ? R.hf(d) : R.hs(d);
      const k = R.k(u, v);
      const y = R.y0 + h + R.L * k + (off || 0);
      x += Math.sign(x || 1) * R.J * k; z += Math.sign(z || 1) * R.J * k;
      return [x, y, z];
    };
    return R;
  }
  const ROOF_U = makeRoof({ hx: HXU, hz: HZU, O: OU, hf: hUF, hs: hUS, y0: P.zxU + P.roofS0, L: 0.78, J: 0.55, c: 6.5, dzMax: DF[4], dxMax: DS[4] });
  const ROOF_L = makeRoof({ hx: AX[11], hz: RW[0], O: OL, hf: hL, hs: hL, y0: P.yaoS0, L: 0.42, J: 0.35, c: 4.0, dzMax: -P.pzFace + 0.05, dxMax: -P.pzFace + 0.05 });
  TC.ROOF_U = ROOF_U; TC.ROOF_L = ROOF_L;

  // ======================================================================================================================
  TC.build = function (THREE, opt) {
    opt = opt || {};
    const base = opt.base || "tirenge/";
    const ENV = opt.env != null ? opt.env : 0.35;
    const aniso = opt.anisotropy || 4;
    const group = new THREE.Group(); group.name = "tirenge_code";
    const near = new THREE.Group(); near.name = "tirenge_near"; group.add(near);
    const stats = { tris: 0, inst: 0, draws: 0 };
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const loader = new THREE.TextureLoader();
    const texCache = {};
    function tex(name, rep, srgb = true) {
      const k = name + (rep ? rep.join(",") : "");
      if (texCache[k]) return texCache[k];
      const t = loader.load(base + name);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
      if (srgb) t.encoding = THREE.sRGBEncoding;
      if (rep) t.repeat.set(rep[0], rep[1]);
      return (texCache[k] = t);
    }
    function mat(o) {
      const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8, metalness: 0 }, o));
      m.envMapIntensity = o.envMapIntensity != null ? o.envMapIntensity : ENV;
      return m;
    }
    // ---------- materials ----------
    const M = {
      wall: mat({ map: tex("wall_red_d.jpg"), normalMap: tex("wall_red_n.jpg", null, false), color: 0xffffff, roughness: 0.9, name: "tr_wall" }),
      brick: mat({ map: tex("brick_grey_d.jpg"), normalMap: tex("brick_grey_n.jpg", null, false), color: 0xc8c8c8, roughness: 0.95, name: "tr_brick" }),
      floor: mat({ map: tex("floor_fangzhuan_d.jpg"), normalMap: tex("floor_fangzhuan_n.jpg", null, false), normalScale: new THREE.Vector2(0.6, 0.6), color: 0xffffff, roughness: 0.9, name: "tr_floor" }),
      marble: mat({ map: tex("marble_white_d.jpg"), normalMap: tex("marble_white_n.jpg", null, false), color: 0xf2efe6, roughness: 0.7, name: "tr_marble" }),
      yulu: mat({ map: tex("yulu_d.jpg"), normalMap: tex("yulu_n.jpg", null, false), color: 0xffffff, roughness: 0.7, name: "tr_yulu" }),
      lacquer: mat({ color: 0x8e2418, roughness: 0.55, name: "tr_lacquer" }),          // 朱红 油饰 (柱, 槛框, 板门)
      lacquerD: mat({ color: 0x6a1a12, roughness: 0.6, name: "tr_lacquer_d" }),
      board: mat({ color: 0x84261a, roughness: 0.65, name: "tr_board" }),              // 板墙
      gold: mat({ color: 0xd8a640, roughness: 0.35, metalness: 0.6, name: "tr_gold" }),
      caihua: mat({ map: tex("caihua_2k.jpg"), roughness: 0.7, name: "tr_caihua" }),
      ping: mat({ map: tex("caihua_2k.jpg"), roughness: 0.7, name: "tr_ping" }),
      diangong: mat({ map: tex("diangong.jpg"), roughness: 0.7, name: "tr_diangong" }),
      pzband: mat({ map: tex("pingzuo_band.jpg"), roughness: 0.7, name: "tr_pzband" }),
      guaban: mat({ map: tex("guaban.jpg"), roughness: 0.3, name: "tr_guaban" }),
      queti: mat({ map: tex("queti.jpg"), roughness: 0.6, name: "tr_queti" }),
      lattice: mat({ map: tex("lattice_d.jpg"), normalMap: tex("lattice_n.jpg", null, false), roughness: 0.6, name: "tr_lattice" }),
      zhiling: mat({ map: tex("zhiling_d.jpg"), normalMap: tex("zhiling_n.jpg", null, false), roughness: 0.6, name: "tr_zhiling" }),
      paibian: mat({ map: tex("paibian.jpg"), roughness: 0.45, metalness: 0.1, name: "tr_paibian" }),
      tile: mat({ map: tex("banwa_d.jpg"), normalMap: tex("banwa_n.jpg", null, false), color: 0xffffff, roughness: 0.5, envMapIntensity: 0.22, name: "tr_banwa" }),
      glaze: mat({ color: 0xc27a10, normalMap: tex("glaze_n.jpg", null, false), roughness: 0.42, envMapIntensity: 0.22, name: "tr_glaze" }),     // 黄琉璃
      glazeG: mat({ color: 0x2a6e4a, roughness: 0.3, name: "tr_glaze_g" }),
      soffit: mat({ color: 0x7a2216, roughness: 0.8, name: "tr_soffit" }),               // 望板 (红)
      rafter: mat({ color: 0x2b6a4c, roughness: 0.7, name: "tr_rafter" }),               // 椽 (绿)
      chuantou: mat({ map: tex("chuantou.jpg"), roughness: 0.6, name: "tr_chuantou" }),
      fang: mat({ map: tex("caihua_2k.jpg"), roughness: 0.7, name: "tr_fang" }),
      dark: mat({ color: 0x1a1410, roughness: 0.9, name: "tr_dark" }),
      iron: mat({ color: 0x3a2f26, roughness: 0.5, metalness: 0.7, name: "tr_iron" }),
      jinshu: mat({ color: 0xc89a3c, roughness: 0.4, metalness: 0.7, name: "tr_jian" }),
    };
    M.wall.map.repeat.set(1, 1);
    // ---------- geometry batches (merged per material) ----------
    const batches = new Map();
    function bat(m, isNear) { const k = m.name + (isNear ? "|n" : ""); if (!batches.has(k)) batches.set(k, { m, near: isNear, P: [], N: [], U: [] }); return batches.get(k); }
    const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
    function addGeo(m, geo, mtx, isNear, uvFn) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      const b = bat(m, isNear), pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
      if (mtx) _nm.getNormalMatrix(mtx);
      for (let i = 0; i < pos.count; i++) {
        _v.fromBufferAttribute(pos, i); if (mtx) _v.applyMatrix4(mtx);
        _n.fromBufferAttribute(nor, i); if (mtx) _n.applyMatrix3(_nm).normalize();
        b.P.push(_v.x, _v.y, _v.z); b.N.push(_n.x, _n.y, _n.z);
        if (uvFn) { const q = uvFn(_v, _n, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); b.U.push(q[0], q[1]); }
        else b.U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      }
      if (g !== geo) g.dispose();
    }
    // world box-projected UV in metres / scale
    const boxUV = (s) => (p, n) => {
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      if (ay >= ax && ay >= az) return [p.x / s, p.z / s];
      if (ax >= az) return [p.z / s, p.y / s];
      return [p.x / s, p.y / s];
    };
    function box(m, x0, y0, z0, x1, y1, z1, isNear, uvFn) {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
      const mt = new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      addGeo(m, g, mt, isNear, uvFn); g.dispose();
    }
    // a quad strip mesh from a grid of points [rows][cols] -> triangles, with uv grid
    function gridMesh(m, Pg, Ug, isNear, want) {
      // want: desired facing (THREE.Vector3) checked at the grid centre; normals follow the triangle winding
      const b = bat(m, isNear), R = Pg.length, C = Pg[0].length;
      const nrm = [];
      for (let i = 0; i < R; i++) { nrm.push([]); for (let j = 0; j < C; j++) {
        const a = Pg[Math.min(R - 1, i + 1)][j], bq = Pg[Math.max(0, i - 1)][j], c = Pg[i][Math.min(C - 1, j + 1)], d = Pg[i][Math.max(0, j - 1)];
        const t1 = V3(a[0] - bq[0], a[1] - bq[1], a[2] - bq[2]), t2 = V3(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
        nrm[i].push(new THREE.Vector3().crossVectors(t1, t2).normalize());
      } }
      const ci = Math.floor(R / 2), cj = Math.floor(C / 2);
      const flip = want ? nrm[ci][cj].dot(want) < 0 : false;
      if (flip) for (const row of nrm) for (const n of row) n.negate();
      const push = (i, j) => { const p = Pg[i][j], n = nrm[i][j], u = Ug[i][j]; b.P.push(p[0], p[1], p[2]); b.N.push(n.x, n.y, n.z); b.U.push(u[0], u[1]); };
      for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) {
        if (!flip) { push(i, j); push(i + 1, j); push(i, j + 1); push(i, j + 1); push(i + 1, j); push(i + 1, j + 1); }
        else { push(i, j); push(i, j + 1); push(i + 1, j); push(i, j + 1); push(i + 1, j + 1); push(i + 1, j); }
      }
    }
    // extrude a 2D cross-section (in the plane normal to the path) along a 3D polyline
    function sweep(m, path, prof, isNear, uScale, closed) {
      const b = bat(m, isNear); const n = path.length; const frames = [];
      for (let i = 0; i < n; i++) {
        const p = path[i], a = path[Math.max(0, i - 1)], c = path[Math.min(n - 1, i + 1)];
        const T = V3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize();
        let up = V3(0, 1, 0); const S = new THREE.Vector3().crossVectors(T, up).normalize(); up = new THREE.Vector3().crossVectors(S, T).normalize();
        frames.push({ p: V3(p[0], p[1], p[2]), S, U: up });
      }
      let len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + frames[i].p.distanceTo(frames[i - 1].p));
      const K = prof.length;
      const at = (i, k) => { const f = frames[i], q = prof[k]; return f.p.clone().addScaledVector(f.S, q[0]).addScaledVector(f.U, q[1]); };
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < K - (closed ? 0 : 1); k++) {
        const k2 = (k + 1) % K;
        const A = at(i, k), B = at(i + 1, k), C = at(i, k2), D = at(i + 1, k2);
        const nn = new THREE.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize();
        const u0 = len[i] / (uScale || 1), u1 = len[i + 1] / (uScale || 1), v0 = k / K, v1 = (k + 1) / K;
        for (const [q, uu, vv] of [[A, u0, v0], [C, u0, v1], [B, u1, v0], [B, u1, v0], [C, u0, v1], [D, u1, v1]]) {
          b.P.push(q.x, q.y, q.z); b.N.push(-nn.x, -nn.y, -nn.z); b.U.push(uu, vv);
        }
      }
    }
    // instanced helper
    const instLists = [];
    function inst(geo, m, list, opts) {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach((mx, i) => im.setMatrixAt(i, mx.m || mx));
      if (list[0].c) { list.forEach((mx, i) => im.setColorAt(i, mx.c)); im.instanceColor.needsUpdate = true; }
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = !!(opts && opts.cast); im.receiveShadow = true;
      im.name = "tr_inst_" + (m.name || "");
      im.computeBoundingSphere && im.computeBoundingSphere();
      (opts && opts.far ? group : near).add(im);
      stats.inst += list.length; stats.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * list.length; stats.draws++;
      return im;
    }
    const Mx = (pos, rotY, sc) => { const m = new THREE.Matrix4().makeRotationY(rotY || 0); if (sc) m.scale(sc); m.setPosition(pos); return m; };
    const basisM = (pos, X, Y, Z, s) => { const m = new THREE.Matrix4().makeBasis(X, Y, Z); if (s) m.scale(s); m.setPosition(pos); return m; };

    const T = P.tai, Y0 = T.h, Y1 = P.y1;
    // ================================= 月台 =================================
    {
      const cap = 0.30;                                   // 阶条石 (汉白玉) course on the edge
      // 台帮: grey brick faces (box-projected 1.6 m tile ≈ 22 courses), 土衬 at the foot, 阶条 on top
      const bUV = boxUV(1.6);
      box(M.brick, T.x0 + 0.02, 0.12, T.z0 + 0.02, T.x1 - 0.02, Y0 - cap, T.z1 - 0.02, false, bUV);
      box(M.marble, T.x0 - 0.06, 0, T.z0 - 0.06, T.x1 + 0.06, 0.12, T.z1 + 0.06, false, boxUV(2));
      box(M.marble, T.x0, Y0 - cap, T.z0, T.x1, Y0 - 0.02, T.z1, false, boxUV(2));
      // top paving: 方砖 (0.64 m squares → 3.2 m texture tile holds 5 × 5)
      box(M.floor, T.x0 + 0.45, Y0 - 0.04, T.z0 + 0.45, T.x1 - 0.45, Y0, T.z1 - 0.45, false, boxUV(3.2));
      for (const [a, b2, c, d] of [[T.x0, T.x1, T.z0, T.z0 + 0.45], [T.x0, T.x1, T.z1 - 0.45, T.z1], [T.x0, T.x0 + 0.45, T.z0, T.z1], [T.x1 - 0.45, T.x1, T.z0, T.z1]])
        box(M.marble, a, Y0 - 0.04, c, b2, Y0, d, false, boxUV(2));
    }
    // ================================= 踏跺 + 御路 (front, centre) =================================
    const ST = { n: 32, w: 2.30, flight: 2.70, chui: 0.50, tread: 0.30 };   // survey: 御路 2.3 m, 条石踏跺 32 步 each side
    ST.rise = Y0 / ST.n; ST.run = ST.n * ST.tread; ST.half = ST.w / 2 + ST.flight + ST.chui;
    {
      const z1 = T.z1;
      for (const s of [-1, 1]) {
        const xa = s * ST.w / 2, xb = s * (ST.w / 2 + ST.flight);
        for (let i = 0; i < ST.n; i++) {    // step i: top at (i+1)*rise, from z1 + (n-1-i)*tread outward
          const zt = z1 + (ST.n - 1 - i) * ST.tread, y = (i + 1) * ST.rise;
          box(M.marble, Math.min(xa, xb), y - ST.rise - (i ? 0 : 0.0), zt, Math.max(xa, xb), y, zt + ST.tread + 0.02, false, boxUV(1.5));
        }
        // 垂带 (sloped side stones) carrying the stair rails
        const xc0 = s * (ST.w / 2 + ST.flight), xc1 = s * ST.half;
        const g = new THREE.BufferGeometry();
        const zA = z1, zB = z1 + ST.run, yA = Y0, t = 0.35;
        const vtx = [[xc0, 0, zB], [xc1, 0, zB], [xc0, yA, zA], [xc1, yA, zA], [xc0, yA + t, zA], [xc1, yA + t, zA], [xc0, t, zB], [xc1, t, zB]];
        const tri = (a, b2, c) => [vtx[a], vtx[b2], vtx[c]];
        const faces = [tri(6, 7, 4), tri(4, 7, 5), tri(0, 2, 1), tri(1, 2, 3), tri(0, 6, 2), tri(2, 6, 4), tri(1, 3, 7), tri(7, 3, 5), tri(0, 1, 6), tri(6, 1, 7)];
        const pos = []; faces.forEach((f) => f.forEach((p) => pos.push(...p)));
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
        g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
        addGeo(M.marble, g, null, false, boxUV(1.5)); g.dispose();
      }
      // 御路 slab: sloped, 海水江崖 / 云 relief texture
      const g = new THREE.PlaneGeometry(ST.w, Math.hypot(ST.run, Y0), 1, 1);
      const mt = new THREE.Matrix4().makeRotationX(-Math.PI / 2 + Math.atan2(Y0, ST.run));
      mt.setPosition(0, Y0 / 2 + 0.02, T.z1 + ST.run / 2);
      addGeo(M.yulu, g, mt, false, (p, n, u, v) => [u, v * Math.hypot(ST.run, Y0) / ST.w]);
      box(M.marble, -ST.w / 2, 0, T.z1, ST.w / 2, 0.02, T.z1 + ST.run, false, boxUV(2));
      // filler under the 御路 slab (solid wedge, hidden)
      box(M.marble, -ST.w / 2 + 0.02, 0, T.z1, ST.w / 2 - 0.02, 0.5, T.z1 + ST.run * 0.85, false, boxUV(2));
    }
    // ================================= 汉白玉栏杆 (月台 edges, stair 垂带) =================================
    const RAIL = { post: 0.22, postH: 1.10, head: 0.36, panelH: 0.88, thick: 0.16, dfH: 0.14, dfW: 0.28, pitch: 1.30 };
    {
      // 栏板 geometry: 寻杖 (top round rail) + 净瓶 (vase posts, one centre + two half) + 华板 (lower panel with 绦环 relief)
      const L = RAIL.pitch - RAIL.post, H = RAIL.panelH;
      const sh = new THREE.Shape();
      sh.moveTo(-L / 2, 0); sh.lineTo(L / 2, 0); sh.lineTo(L / 2, H); sh.lineTo(-L / 2, H); sh.lineTo(-L / 2, 0);
      const holes = [];
      // two openings between 寻杖 (top band 0.12) and 华板 (lower 0.45), each shaped around the 净瓶 (荷叶净瓶 cut)
      const yb = 0.52, yt = H - 0.14;
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? -L / 2 + 0.07 : 0.08, x1 = s < 0 ? -0.08 : L / 2 - 0.07;
        const hp = new THREE.Path();
        hp.moveTo(x0, yb); hp.lineTo(x1, yb);
        hp.bezierCurveTo(x1 + 0.0, yb + 0.06, x1 - 0.05, yb + 0.12, x1 - 0.02, yb + 0.18);
        hp.lineTo(x1, yt - 0.05); hp.quadraticCurveTo(x1, yt, x1 - 0.05, yt); hp.lineTo(x0 + 0.05, yt); hp.quadraticCurveTo(x0, yt, x0, yt - 0.05);
        hp.lineTo(x0 + 0.02, yb + 0.18); hp.bezierCurveTo(x0 + 0.05, yb + 0.12, x0, yb + 0.06, x0, yb);
        holes.push(hp);
      }
      sh.holes = holes;
      const pg = new THREE.ExtrudeGeometry(sh, { depth: RAIL.thick, bevelEnabled: false, curveSegments: 4 });
      pg.translate(0, 0, -RAIL.thick / 2);
      // 华板 relief: a raised 绦环 frame on both faces
      const ring = new THREE.Shape(); const rx = L / 2 - 0.1, ry0 = 0.08, ry1 = 0.44;
      ring.moveTo(-rx, ry0); ring.lineTo(rx, ry0); ring.lineTo(rx, ry1); ring.lineTo(-rx, ry1); ring.lineTo(-rx, ry0);
      const rin = new THREE.Path(); rin.moveTo(-rx + 0.05, ry0 + 0.05); rin.lineTo(-rx + 0.05, ry1 - 0.05); rin.lineTo(rx - 0.05, ry1 - 0.05); rin.lineTo(rx - 0.05, ry0 + 0.05); rin.lineTo(-rx + 0.05, ry0 + 0.05);
      ring.holes = [rin];
      const rg = new THREE.ExtrudeGeometry(ring, { depth: RAIL.thick + 0.03, bevelEnabled: false });
      rg.translate(0, 0, -(RAIL.thick + 0.03) / 2);
      // 寻杖 round bar and 净瓶 lathe (centre)
      const xz = new THREE.CylinderGeometry(0.055, 0.055, L, 8, 1, true); xz.rotateZ(Math.PI / 2); xz.translate(0, H - 0.07, 0);
      const vasePts = [[0.0, 0], [0.05, 0.0], [0.07, 0.04], [0.045, 0.10], [0.06, 0.17], [0.03, 0.22], [0.05, 0.27], [0.0, 0.29]].map((q) => new THREE.Vector2(q[0], q[1]));
      const vase = new THREE.LatheGeometry(vasePts, 8); vase.translate(0, yb + 0.02, 0);
      const pieces = [pg, rg, xz, vase];
      const panel = mergeGeos(THREE, pieces); pieces.forEach((g) => g.dispose());
      // 望柱 (shaft + 云龙望柱头: 盘龙 coiled body, raised head facing +x, horns/mane/whiskers; 2026-12-25 Muse)
      const post = new THREE.BoxGeometry(RAIL.post, RAIL.postH, RAIL.post); post.translate(0, RAIL.postH / 2, 0);
      const hp = [post], yBase = RAIL.postH;
      const ell = (x, y, z, rx, ry, rz) => { const g = new THREE.SphereGeometry(1, 9, 7); g.scale(rx, ry, rz); g.translate(x, yBase + y, z); hp.push(g); };
      const cone = (x, y, z, r, len, rz2, rx2 = 0) => { const g = new THREE.CylinderGeometry(0.001, r, len, 6); if (rx2) g.rotateX(rx2); g.rotateZ(rz2); g.translate(x, yBase + y, z); hp.push(g); };
      const tor = (x, y, z, R, r, arc, rx2, rz2) => { const g = new THREE.TorusGeometry(R, r, 6, 16, arc); g.rotateX(rx2); g.rotateZ(rz2); g.translate(x, yBase + y, z); hp.push(g); };
      tor(0, 0.07, 0, 0.105, 0.045, Math.PI * 2, Math.PI / 2, 0);
      tor(0.01, 0.16, 0, 0.085, 0.040, Math.PI * 1.7, Math.PI / 2, 0.6);
      cone(-0.13, 0.13, 0, 0.035, 0.16, 1.15);
      ell(0.07, 0.25, 0, 0.085, 0.075, 0.070); ell(0.145, 0.225, 0, 0.060, 0.042, 0.052);
      ell(0.13, 0.175, 0, 0.050, 0.028, 0.045); ell(0.185, 0.255, 0, 0.030, 0.026, 0.034);
      for (const sz of [-1, 1]) {
        ell(0.105, 0.295, sz * 0.048, 0.026, 0.026, 0.022);
        cone(0.015, 0.35, sz * 0.045, 0.020, 0.13, 0.85, sz * 0.35);
        cone(-0.015, 0.30, sz * 0.075, 0.016, 0.09, 1.25, sz * 0.5);
        cone(0.19, 0.19, sz * 0.055, 0.007, 0.13, 1.85, sz * 0.55);
        cone(0.175, 0.205, sz * 0.030, 0.011, 0.045, Math.PI);
        ell(0.10, 0.13, sz * 0.10, 0.035, 0.030, 0.030);
      }
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ell(0.02 + Math.cos(a) * 0.075, 0.27 + Math.sin(a) * 0.065, Math.sin(a * 2) * 0.055, 0.030, 0.030, 0.028); }
      cone(0.05, 0.36, 0, 0.018, 0.09, 0.35);
      const postG = mergeGeos(THREE, hp); hp.forEach((g) => g.dispose());
      const dfG = new THREE.BoxGeometry(1, RAIL.dfH, RAIL.dfW); dfG.translate(0, RAIL.dfH / 2, 0);
      const panels = [], posts = [], dfs = [];
      const run = (xa, za, xb, zb, yy, skip) => {   // straight run of rail between two points at height yy
        const len = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(len / RAIL.pitch));
        const dx = (xb - xa) / len, dz = (zb - za) / len, rot = Math.atan2(-dz, dx);
        for (let i = 0; i <= n; i++) {
          const t = (i / n) * len;
          posts.push(Mx(V3(xa + dx * t, yy + RAIL.dfH, za + dz * t), rot));
          if (i < n) {
            const tc = ((i + 0.5) / n) * len, sc = (len / n - RAIL.post) / L;
            panels.push(Mx(V3(xa + dx * tc, yy + RAIL.dfH, za + dz * tc), rot, V3(sc, 1, 1)));
          }
        }
        dfs.push(Mx(V3((xa + xb) / 2, yy, (za + zb) / 2), rot, V3(len + RAIL.post, 1, 1)));
      };
      const e = 0.22, yy = Y0;
      const fx = ST.half - 0.25;
      run(T.x0 + e, T.z1 - e, -fx, T.z1 - e, yy); run(fx, T.z1 - e, T.x1 - e, T.z1 - e, yy);
      run(T.x0 + e, T.z0 + e, T.x1 - e, T.z0 + e, yy);
      run(T.x0 + e, T.z0 + e, T.x0 + e, T.z1 - e, yy); run(T.x1 - e, T.z0 + e, T.x1 - e, T.z1 - e, yy);
      inst(panel, M.marble, panels, { cast: true }); inst(postG, M.marble, posts, { cast: true }); inst(dfG, M.marble, dfs, { cast: true });
      // stair rails on the 垂带 (sloped): panels sheared along the slope
      const slope = Y0 / ST.run, nS = 6;
      for (const s of [-1, 1]) {
        const x = s * (ST.half - ST.chui / 2);
        for (let i = 0; i <= nS; i++) {
          const t = i / nS, z = T.z1 + t * ST.run, y = Y0 + 0.35 - t * Y0;
          const pm = Mx(V3(x, y, z), 0); const m2 = new THREE.InstancedMesh(postG, M.marble, 1); m2.setMatrixAt(0, pm); m2.castShadow = true; near.add(m2);
          if (i < nS) {
            const zc = T.z1 + (t + 0.5 / nS) * ST.run, yc = Y0 + 0.35 - (t + 0.5 / nS) * Y0;
            const sc = (ST.run / nS - RAIL.post) / L;
            const m = new THREE.Matrix4().makeRotationY(Math.PI / 2);
            const S = new THREE.Matrix4().makeScale(sc, 1, 1);   // rotY(π/2): local +x → −z (up the stair) → y += slope · x
            const full = new THREE.Matrix4().makeTranslation(x, yc, zc).multiply(m).multiply(new THREE.Matrix4().set(1, 0, 0, 0, slope, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)).multiply(S);
            const m3 = new THREE.InstancedMesh(panel, M.marble, 1); m3.setMatrixAt(0, full); m3.castShadow = true; near.add(m3);
          }
        }
        // 抱鼓石 at the foot
        const drum = new THREE.Shape(); drum.moveTo(0, 0); drum.lineTo(0.95, 0); drum.lineTo(0.95, 0.25); drum.absarc(0.55, 0.62, 0.38, -0.9, Math.PI * 0.95, false); drum.lineTo(0, 0.9); drum.lineTo(0, 0);
        const dg = new THREE.ExtrudeGeometry(drum, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 12 });
        dg.translate(0, 0, -0.11);
        const md = new THREE.Matrix4().makeRotationY(-Math.PI / 2); md.setPosition(x, 0.0, T.z1 + ST.run - 0.15);
        addGeo(M.marble, dg, md, false, boxUV(1)); dg.dispose();
      }
    }
    // ================================= 台明 =================================
    {
      const [hx, hz] = P.taiming;
      box(M.marble, -hx, Y0, ZC - hz, hx, Y1 - 0.02, ZC + hz, false, boxUV(2));
      box(M.floor, -hx + 0.4, Y1 - 0.03, ZC - hz + 0.4, hx - 0.4, Y1 + 0.005, ZC + hz - 0.4, false, boxUV(3.2));
      // front 踏跺 of the 台明 at the 明间 (3 steps of 0.10 m)
      for (let i = 0; i < 3; i++) box(M.marble, -2.6, Y0, ZC + hz + (2 - i) * 0.3, 2.6, Y0 + (i + 1) * 0.1, ZC + hz + (3 - i) * 0.3, false, boxUV(2));
    }
    // ================================= columns + 柱础 =================================
    const colsL = [], colsU = [], colsQ = [];
    {
      const lowerAxes = [0, 2, 3, 4, 5, 6, 7, 8, 9, 11];
      for (const i of lowerAxes) for (const r of [0, 5]) colsL.push([AX[i], RW[r] + ZC]);
      for (const i of [0, 11]) for (const r of [2, 3]) colsL.push([AX[i], RW[r] + ZC]);
      for (let i = 1; i <= 10; i++) for (const r of [1, 4]) colsU.push([AX[i], RW[r] + ZC]);
      for (const i of [1, 10]) for (const r of [2, 3]) colsU.push([AX[i], RW[r] + ZC]);
      for (let i = 0; i <= 11; i++) for (const r of [0, 5]) colsQ.push([AX[i], RW[r] + ZC]);
      const DL = 0.56, DU = 0.46;   // 柱径 (estimate: about 7.5 / 6 斗口)
      const colGeo = (d, h) => { const g = new THREE.CylinderGeometry(d / 2 * 0.99, d / 2, h, 20, 1, false); g.translate(0, h / 2, 0); return g; };
      const gL = colGeo(DL, P.colL - Y1), gU = colGeo(DU, P.colU - P.yp);
      inst(gL, M.lacquer, colsL.map(([x, z]) => Mx(V3(x, Y1, z))), { cast: true, far: true });
      inst(gU, M.lacquer, colsU.map(([x, z]) => Mx(V3(x, P.yp, z))), { cast: true, far: true });
      const gQ = new THREE.BoxGeometry(0.24, P.qyTop - P.yp, 0.24); gQ.translate(0, (P.qyTop - P.yp) / 2, 0);
      inst(gQ, M.lacquer, colsQ.map(([x, z]) => Mx(V3(x, P.yp, z))), { cast: true, far: true });
      // 柱础: 柱顶石 (square) + 古镜 (lathe)
      const gj = [[0, 0], [0.48, 0], [0.48, 0.03], [0.44, 0.08], [0.36, 0.12], [0.33, 0.13], [0, 0.13]].map((q) => new THREE.Vector2(q[0], q[1]));
      const guj = new THREE.LatheGeometry(gj, 24);
      const ding = new THREE.BoxGeometry(1.1, 0.04, 1.1); ding.translate(0, -0.02, 0);
      const base = mergeGeos(THREE, [guj, ding]); guj.dispose(); ding.dispose();
      inst(base, M.marble, colsL.map(([x, z]) => Mx(V3(x, Y1 + 0.005, z))), { far: true });
    }
    // ================================= lower walls (山墙, 后檐墙, 稍间) =================================
    const wUV = boxUV(2.4);
    {
      const xa = AX[0], xb = AX[11], za = RW[0] + ZC, zb = RW[5] + ZC;
      const t0 = 0.55, t1 = 0.45;   // wall faces: outside the column centre / inside
      const top = P.laoXiao[0];
      box(M.wall, xa - t0, Y1, zb - t0, xb + t0, top, zb + t1, false, wUV);                    // 后檐墙 (back)
      box(M.wall, xa - t0, Y1, zb - t0, xa + t1, top, za + t0, false, wUV);                    // 山墙 N
      box(M.wall, xb - t1, Y1, zb - t0, xb + t0, top, za + t0, false, wUV);                    // 山墙 S
      box(M.wall, xa - t0, Y1, za - t1, AX[2] - 0.30, top, za + t0, false, wUV);               // 稍间 front walls
      box(M.wall, AX[9] + 0.30, Y1, za - t1, xb + t0, top, za + t0, false, wUV);
      // 签尖 under the 额枋 (thin top bevel strip, darker)
      box(M.lacquerD, xa - t0, top - 0.05, za + t0 - 0.02, AX[2] - 0.3, top, za + t0 + 0.02, false);
      box(M.lacquerD, AX[9] + 0.3, top - 0.05, za + t0 - 0.02, xb + t0, top, za + t0 + 0.02, false);
      // inside: dark volume so nothing reads through openings
      box(M.dark, xa + 0.5, Y1, zb + 0.5, xb - 0.5, top, za - 0.35, false);
    }
    // ================================= lower front: 板门 (明间) + 一码三箭直棂窗 (6 次间) =================================
    {
      const zf = RW[0] + ZC, yb = Y1, yt = P.laoXiao[0];
      const frame = (x0, x1) => {   // 抱框 + 上槛 + 下槛
        box(M.lacquer, x0, yb, zf - 0.08, x0 + 0.12, yt, zf + 0.08, false);
        box(M.lacquer, x1 - 0.12, yb, zf - 0.08, x1, yt, zf + 0.08, false);
        box(M.lacquer, x0, yt - 0.14, zf - 0.08, x1, yt, zf + 0.08, false);
      };
      for (let b = 2; b <= 8; b++) {
        const x0 = AX[b] + 0.28, x1 = AX[b + 1] - 0.28;
        frame(x0, x1);
        if (b === 5) {   // 明间: 余塞板 + 双扇板门 + 走马板 + 门簪
          const dw = 1.55, cx = (x0 + x1) / 2, ydt = Y1 + 3.10, ymz = ydt + 0.18;
          box(M.lacquer, x0, Y1, zf - 0.08, x1, Y1 + 0.16, zf + 0.08, false);            // 下槛
          box(M.lacquer, x0, ydt, zf - 0.08, x1, ymz, zf + 0.08, false);                 // 中槛
          box(M.lacquerD, x0 + 0.12, ymz, zf - 0.04, x1 - 0.12, yt - 0.14, zf + 0.04, false); // 走马板
          for (const s of [-1, 1]) {
            const ex = cx + s * dw;      // 门框 + 余塞板 with gold-line frames
            box(M.lacquer, Math.min(ex, ex + s * 0.12), Y1, zf - 0.08, Math.max(ex, ex + s * 0.12), ydt, zf + 0.08, false);
            const ya = Y1 + 0.16, yz = ydt;
            const xo = s < 0 ? x0 + 0.12 : ex + 0.12, xi = s < 0 ? ex - 0.12 : x1 - 0.12;
            box(M.lacquerD, xo, ya, zf - 0.03, xi, yz, zf + 0.03, false);
            for (const [q0, q1] of [[0.05, 0.42], [0.47, 0.53], [0.58, 0.95]]) {   // gold line panels (余塞板 分格)
              const y0 = ya + (yz - ya) * q0, y1 = ya + (yz - ya) * q1;
              box(M.gold, xo + 0.06, y0, zf + 0.03, xi - 0.06, y0 + 0.025, zf + 0.045, true); box(M.gold, xo + 0.06, y1 - 0.025, zf + 0.03, xi - 0.06, y1, zf + 0.045, true);
              box(M.gold, xo + 0.06, y0, zf + 0.03, xo + 0.085, y1, zf + 0.045, true); box(M.gold, xi - 0.085, y0, zf + 0.03, xi - 0.06, y1, zf + 0.045, true);
            }
            // door leaf (closed): plank leaf with gold edge line
            const lx0 = s < 0 ? cx - dw + 0.12 : cx, lx1 = s < 0 ? cx : cx + dw - 0.12;
            box(M.lacquer, lx0, Y1 + 0.16, zf - 0.06, lx1, ydt, zf + 0.02, false);
            box(M.gold, lx0 + 0.05, Y1 + 0.2, zf + 0.02, lx0 + 0.07, ydt - 0.04, zf + 0.03, true);
            box(M.gold, lx1 - 0.07, Y1 + 0.2, zf + 0.02, lx1 - 0.05, ydt - 0.04, zf + 0.03, true);
            box(M.iron, cx + s * 0.06 - 0.03, Y1 + 1.4, zf + 0.02, cx + s * 0.06 + 0.03, Y1 + 1.9, zf + 0.05, true); // 门环 plate
          }
          // 门簪 ×4 (hexagonal, gold-faced) on the 中槛
          const zg = new THREE.CylinderGeometry(0.11, 0.11, 0.22, 6); zg.rotateX(Math.PI / 2); zg.rotateZ(Math.PI / 6);
          const zl = [-0.95, -0.32, 0.32, 0.95].map((dx) => Mx(V3(cx + dx, ymz + 0.13, zf + 0.15)));
          inst(zg, M.gold, zl, {});
          continue;
        }
        // 次间: 槛墙 (0.9 m) + two 直棂 leaves (一码三箭: three horizontal battens at top / middle / bottom)
        const ys = Y1 + 0.90;
        box(M.wall, x0 + 0.12, Y1, zf - 0.3, x1 - 0.12, ys, zf + 0.12, false, wUV);
        box(M.marble, x0 + 0.1, ys - 0.06, zf - 0.32, x1 - 0.1, ys, zf + 0.16, false, boxUV(2));
        box(M.lacquer, x0, ys, zf - 0.08, x1, ys + 0.12, zf + 0.08, false);   // 风槛
        const mid = (x0 + x1) / 2;
        for (const [a, b2] of [[x0 + 0.12, mid], [mid, x1 - 0.12]]) {
          const ly0 = ys + 0.12, ly1 = yt - 0.14;
          // leaf frame (边梃 / 抹头) and the 直棂 field
          box(M.lacquer, a, ly0, zf - 0.05, a + 0.08, ly1, zf + 0.05, false); box(M.lacquer, b2 - 0.08, ly0, zf - 0.05, b2, ly1, zf + 0.05, false);
          box(M.lacquer, a, ly0, zf - 0.05, b2, ly0 + 0.08, zf + 0.05, false); box(M.lacquer, a, ly1 - 0.08, zf - 0.05, b2, ly1, zf + 0.05, false);
          box(M.gold, a + 0.08, ly0 + 0.08, zf + 0.05, a + 0.1, ly1 - 0.08, zf + 0.055, true); box(M.gold, b2 - 0.1, ly0 + 0.08, zf + 0.05, b2 - 0.08, ly1 - 0.08, zf + 0.055, true);
          const g = new THREE.PlaneGeometry(b2 - a - 0.16, ly1 - ly0 - 0.16);
          addGeo(M.zhiling, g, new THREE.Matrix4().makeTranslation((a + b2) / 2, (ly0 + ly1) / 2, zf), false, (p, n, u, v) => [u * (b2 - a) / 0.6, v * (ly1 - ly0) / 0.6]);
          g.dispose();
          for (const q of [0.12, 0.5, 0.88]) for (const dy of [-0.07, 0, 0.07]) {
            const yy = ly0 + (ly1 - ly0) * q + dy;
            box(M.lacquer, a + 0.08, yy - 0.015, zf, b2 - 0.08, yy + 0.015, zf + 0.04, true);
          }
        }
      }
    }
    // ================================= 额枋 with 和玺彩画 =================================
    const R = opt.rects || {};
    function beamUV(key, L, H) {  // atlas rect for key; u across length, v across height
      const r = R[key]; if (!r) return (p, n, u, v) => [u, v];
      return (p, n, u, v) => [r[0] + u * (r[2] - r[0]), 1 - (r[1] + (1 - v) * (r[3] - r[1]))];
    }
    function paintedBeam(x0, z0, x1, z1, y0, y1, depth, key) {
      // a beam between two column centres with the painted face front and back (box faces get the strip; ends plain)
      const L = Math.hypot(x1 - x0, z1 - z0), rot = Math.atan2(-(z1 - z0), x1 - x0);
      const g = new THREE.BoxGeometry(L, y1 - y0, depth);
      const uvs = g.attributes.uv;
      // BoxGeometry face order: +x, -x, +y, -y, +z, -z (4 verts each); keep uv on ±z (painted faces), shrink others to a 青 pixel
      const r = R[key];
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
        const i = f * 4 + k; let u = uvs.getX(i), v = uvs.getY(i);
        if (f >= 4 && r) { if (f === 5) u = 1 - u; uvs.setXY(i, r[0] + u * (r[2] - r[0]), 1 - (r[1] + (1 - v) * (r[3] - r[1]))); }
        else if (r) uvs.setXY(i, r[0] + 0.004, 1 - (r[1] + 0.5 * (r[3] - r[1])));
      }
      const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      addGeo(M.caihua, g, mt, false); g.dispose();
    }
    const spanKey = (L, i, storey) => {
      // 青绿 alternation by bay index from the 明间 (rule: adjacent bays swap); span length picks the strip
      const near_ = (a) => Math.abs(L - a) < 0.05;
      if (near_(6.419)) return "mA"; if (near_(4.768)) return i % 2 ? "cB" : "cA"; if (near_(3.28)) return "sB";
      if (near_(2.24)) return "suB"; if (near_(8.064)) return "jA"; if (near_(3.216)) return "eB"; if (near_(2.176)) return "euB";
      return "cA";
    };
    function beamRing(cols, xs, zs, Ys, depth) {
      // cols along front/back: xs list; sides: zs list. Ys = {da:[y0,y1], dian:[..], xiao:[..]}
      const draw = (pa, pb, idx) => {
        const L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]); const k = spanKey(L, idx);
        for (const t of ["da", "dian", "xiao"]) paintedBeam(pa[0], pa[1], pb[0], pb[1], Ys[t][0], Ys[t][1], t === "dian" ? depth * 0.5 : depth, k + "_" + t);
      };
      for (const z of [zs[0], zs[zs.length - 1]]) for (let i = 0; i < xs.length - 1; i++) {
        const mid = (xs.length - 2) / 2; draw([xs[i], z], [xs[i + 1], z], Math.abs(i - mid) | 0);
      }
      for (const x of [xs[0], xs[xs.length - 1]]) for (let j = 0; j < zs.length - 1; j++) draw([x, zs[j]], [x, zs[j + 1]], j === 1 ? 0 : 1);
    }
    const lowerX = [0, 2, 3, 4, 5, 6, 7, 8, 9, 11].map((i) => AX[i]);
    const lowerZ = [RW[0], RW[2], RW[3], RW[5]].map((z) => z + ZC);
    beamRing(colsL, lowerX, lowerZ, { da: P.laoDa, dian: P.laoDian, xiao: P.laoXiao }, 0.42);
    const upperX = []; for (let i = 1; i <= 10; i++) upperX.push(AX[i]);
    const upperZ = [RW[1], RW[2], RW[3], RW[4]].map((z) => z + ZC);
    beamRing(colsU, upperX, upperZ, { da: P.upDa, dian: P.upDian, xiao: P.upXiao }, 0.36);
    // 平板枋 (lower and upper): blue with gold 降魔云, repeat strip
    function pingban(xs, zs, y0, y1, w) {
      const r = R.pingban || [0, 0, 1, 1];
      const segs = [[xs[0], zs[0], xs[xs.length - 1], zs[0]], [xs[0], zs[zs.length - 1], xs[xs.length - 1], zs[zs.length - 1]], [xs[0], zs[0], xs[0], zs[zs.length - 1]], [xs[xs.length - 1], zs[0], xs[xs.length - 1], zs[zs.length - 1]]];
      for (const [a, b2, c, d] of segs) {
        const L = Math.hypot(c - a, d - b2) + w; const rot = Math.atan2(-(d - b2), c - a);
        const g = new THREE.BoxGeometry(L, y1 - y0, w);
        const n = Math.max(1, Math.round(L / 1.6)); const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, uv.getY(i));   // repeated → mapped in shader-free way below
        const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition((a + c) / 2, (y0 + y1) / 2, (b2 + d) / 2);
        addGeo(M.ping, g, mt, false, (p, nn, u, v) => [r[0] + (u - Math.floor(u)) * (r[2] - r[0]) * 0.999, 1 - (r[1] + (1 - v) * (r[3] - r[1]))]);
        g.dispose();
      }
    }
    pingban(lowerX, lowerZ, P.pingL[0], P.pingL[1], 0.52);
    pingban(upperX, upperZ, P.pingU[0], P.pingU[1], 0.44);

    // ================================= 斗拱 (instanced pieces) =================================
    const QINGc = new THREE.Color(0x1f4896).convertSRGBToLinear(), LVc = new THREE.Color(0x26805f).convertSRGBToLinear();
    const dgMat = mat({ color: 0xffffff, roughness: 0.65, name: "tr_dougong" });
    dgMat.onBeforeCompile = (sh) => {   // gold edge lines (沥粉贴金 线) on every face: from the face uv
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        { vec2 q = min(vDgUv, 1.0 - vDgUv); float e = 1.0 - smoothstep(0.035, 0.07, min(q.x, q.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.55, 0.16), e); }`).replace("void main() {", "varying vec2 vDgUv;\nvoid main() {");
      sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec2 vDgUv;\nvoid main() {\n vDgUv = uv;");
    };
    // the shader needs uv: provide it without a map (three only declares uv when a map is set) — we declare it ourselves
    dgMat.customProgramCacheKey = () => "tr_dougong_v1";
    // piece builders in 斗口 units, local frame: x along the face, y up, z outward (出踩 direction)
    function boxD(w, h, d, segX) { const g = new THREE.BoxGeometry(w * DK, h * DK, d * DK, segX || 1, 1, 1); return g; }
    function gong(len, h, thick) {  // 拱 with 卷杀 (lower ends rounded up)
      const g = new THREE.BoxGeometry(len * DK, h * DK, thick * DK, 8, 1, 1); const p = g.attributes.position; const hl = len * DK / 2, hh = h * DK / 2;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i); const t = (Math.abs(x) - (hl - 1.2 * DK)) / (1.2 * DK);
        if (t > 0 && y < 0) p.setY(i, y + (1 - Math.cos(Math.min(1, t) * Math.PI / 2)) * 0.9 * hh * (y < -hh * 0.99 ? 1 : 0.5));
      }
      g.computeVertexNormals(); return g;
    }
    function dou(w, d, h) {  // 斗 / 升: 斗耳 + 斗腰 + 斗底 (tapered bottom)
      const g = new THREE.BoxGeometry(w * DK, h * DK, d * DK, 1, 1, 1); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -h * DK / 2 + 1e-6) { p.setX(i, p.getX(i) * 0.78); p.setZ(i, p.getZ(i) * 0.78); }
      g.computeVertexNormals(); g.translate(0, h * DK / 2, 0); return g;
    }
    function ang(len, h, thick, drop) {  // 昂: body along z, the front 昂嘴 slopes down by `drop` (斗口)
      const g = new THREE.BoxGeometry(thick * DK, h * DK, len * DK, 1, 1, 5); const p = g.attributes.position; const hl = len * DK / 2;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i); const t = (z - (hl - 4.5 * DK)) / (4.5 * DK);
        if (t > 0) { p.setY(i, p.getY(i) - drop * DK * t); if (p.getY(i) > 0 && t > 0.8) p.setY(i, p.getY(i) - 0.6 * h * DK * (t - 0.8) * 5); }
      }
      g.computeVertexNormals(); return g;
    }
    function mazha(len, h, thick) {  // 蚂蚱头 (耍头): pointed nose
      const g = new THREE.BoxGeometry(thick * DK, h * DK, len * DK, 1, 1, 3); const p = g.attributes.position; const hl = len * DK / 2;
      for (let i = 0; i < p.count; i++) { const z = p.getZ(i); const t = (z - (hl - 1.5 * DK)) / (1.5 * DK); if (t > 0) p.setY(i, p.getY(i) * (1 - 0.55 * t) - 0.2 * h * DK * t); }
      g.computeVertexNormals(); return g;
    }
    const PG = {
      zuodou: dou(3, 3, 2), sancai: dou(1.4, 1.5, 1), shiba: dou(1.8, 1.5, 1),
      zxGua: gong(6.2, 2, 1.24), zxWan: gong(9.2, 2, 1.24), gua: gong(6.2, 1.4, 1), wan: gong(9.2, 1.4, 1), xiang: gong(7.2, 1.4, 1),
      ang1: ang(11, 2, 1, 1.5), ang2: ang(17, 2, 1, 1.5), ang1L: ang(10, 2, 1, 1.5), mazha: mazha(20, 2, 1), cheng: boxD(1, 2, 16),
    };
    const dgInst = {}; for (const k in PG) dgInst[k] = [];
    const panels = [];   // 垫拱板 rectangles between sets: [x0,z0,x1,z1,y0,y1]
    function placeSet(kind, pos, rotY, colorA, isCol) {
      // kind 5 (五踩重昂) or 3 (三踩单昂). pos: centre of 坐斗 bottom on the 平板枋 top. local z outward.
      const m0 = new THREE.Matrix4().makeRotationY(rotY); m0.setPosition(pos);
      const cA = colorA ? QINGc : LVc, cB = colorA ? LVc : QINGc;   // 斗 / 升 vs 拱 / 昂 colours swap set by set
      const put = (k, x, y, z, c, rotLocal) => {
        const m = new THREE.Matrix4(); if (rotLocal) m.makeRotationY(rotLocal);
        m.setPosition(x * DK, y * DK, z * DK); dgInst[k].push({ m: m0.clone().multiply(m), c });
      };
      put("zuodou", 0, 0, 0, cA);
      // 正心 (z = 0): 正心瓜拱 at 1.2–3.2, 正心万拱 3.2–5.2, then 正心枋 (continuous, built separately)
      put("zxGua", 0, 2.2, 0, cB); put("zxWan", 0, 4.2, 0, cB);
      for (const sx of [-1, 1]) { put("sancai", sx * 2.6, 3.2, 0, cA); put("sancai", sx * 4.1, 5.2, 0, cA); }
      const step = 3;
      if (kind === 5) {
        put("ang1", 0, 2.2, 5.5 - 1.0, cB); put("ang2", 0, 4.2, 8.5 - 2.0, cB);
        put("shiba", 0, 3.2 - 0.6, step, cA); put("shiba", 0, 5.2 - 0.6, 2 * step, cA);
        put("gua", 0, 3.6, step, cB); put("wan", 0, 5.0, step, cB);       // 踩1: 单才瓜拱 + 单才万拱
        for (const sx of [-1, 1]) { put("sancai", sx * 2.6, 4.3, step, cA); put("sancai", sx * 4.1, 5.7, step, cA); }
        put("xiang", 0, 5.6, 2 * step, cB); for (const sx of [-1, 1]) put("sancai", sx * 3.1, 6.3, 2 * step, cA);
        put("mazha", 0, 6.2, 6, cB); put("cheng", 0, 7.6, 1, cA);
      } else {
        put("ang1L", 0, 2.2, 4.0, cB); put("shiba", 0, 3.2 - 0.6, step, cA);
        put("xiang", 0, 3.6, step, cB); for (const sx of [-1, 1]) put("sancai", sx * 3.1, 4.3, step, cA);
        put("mazha", 0, 4.2, 4.5, cB); put("cheng", 0, 5.6, 1, cA);
      }
    }
    function dgRing(kind, xs, zs, y, colsX, colsZ) {
      // sets along each side of the ring: 柱头科 at columns, 平身科 evenly in each bay (攒当 ≈ 11 斗口), 角科 at the corners
      const H = kind === 5 ? 9.2 : 7.2;
      const sides = [
        { a: xs, fixed: zs[0], rot: 0, along: "x" }, { a: xs, fixed: zs[zs.length - 1], rot: Math.PI, along: "x" },
        { a: zs, fixed: xs[xs.length - 1], rot: Math.PI / 2, along: "z" }, { a: zs, fixed: xs[0], rot: -Math.PI / 2, along: "z" },
      ];
      let idx = 0;
      for (const s of sides) {
        const pts = [];
        for (let i = 0; i < s.a.length - 1; i++) {
          const a = s.a[i], b2 = s.a[i + 1], L = Math.abs(b2 - a), n = Math.max(1, Math.round(L / (11 * DK)));
          for (let k = 0; k < n; k++) pts.push(a + (b2 - a) * (k / n));
        }
        pts.push(s.a[s.a.length - 1]);
        pts.forEach((t, k) => {
          const p = s.along === "x" ? V3(t, y, s.fixed) : V3(s.fixed, y, t);
          const corner = k === 0 || k === pts.length - 1;
          placeSet(kind, p, s.rot, (idx++ % 2) === 0);
          if (corner) { // 角科: add the diagonal 斜昂 pair
            const sgx = Math.sign(p.x), sgz = Math.sign(p.z - ZC);
            const rot = Math.atan2(sgx, sgz);
            const m0 = new THREE.Matrix4().makeRotationY(rot); m0.setPosition(p);
            const add = (k2, yy, zz, c) => { const m = new THREE.Matrix4().makeScale(1.414, 1, 1.414).setPosition(0, yy * DK, zz * DK); dgInst[k2].push({ m: m0.clone().multiply(m), c }); };
            if (kind === 5) { add("ang1", 2.2, 5.0, QINGc); add("ang2", 4.2, 7.5, QINGc); } else add("ang1L", 2.2, 4.0, QINGc);
          }
          if (k < pts.length - 1) {
            const t2 = pts[k + 1];
            const a0 = t + (t2 - t) * 0.5 - (t2 - t) * 0.5 + 1.6 * DK * Math.sign(t2 - t), a1 = t2 - 1.6 * DK * Math.sign(t2 - t);
            panels.push(s.along === "x" ? [a0, s.fixed, a1, s.fixed, y + 1.2 * DK, y + (kind === 5 ? 6.2 : 4.2) * DK] : [s.fixed, a0, s.fixed, a1, y + 1.2 * DK, y + (kind === 5 ? 6.2 : 4.2) * DK]);
          }
        });
      }
      // 正心枋 / 拽枋 / 挑檐枋 (continuous beams of the 斗拱 layer, 青绿 painted strips)
      const fangs = kind === 5 ? [[0, 6.2, 8.2, 1.24], [3, 6.4, 7.8, 1], [6, 7.0, 8.4, 1]] : [[0, 4.2, 6.2, 1.24], [3, 5.0, 6.4, 1]];
      const rq = R.fangQ || [0, 0, 1, 1];
      for (const [off, ya, yb, th] of fangs) {
        for (const s of sides) {
          const o = off * DK; const a0 = s.a[0] - o, a1 = s.a[s.a.length - 1] + o;
          const fix = s.fixed + (s.along === "x" ? (s.rot === 0 ? o : -o) : (s.rot > 0 ? o : -o));
          const L = Math.abs(a1 - a0);
          const g = new THREE.BoxGeometry(s.along === "x" ? L : th * DK, (yb - ya) * DK, s.along === "x" ? th * DK : L);
          const mt = new THREE.Matrix4().makeTranslation(s.along === "x" ? (a0 + a1) / 2 : fix, y + (ya + yb) / 2 * DK, s.along === "x" ? fix : (a0 + a1) / 2);
          addGeo(M.fang, g, mt, false, (p, n, u, v) => { const w = (s.along === "x" ? p.x : p.z) / 1.6; return [rq[0] + (w - Math.floor(w)) * (rq[2] - rq[0]) * 0.999, 1 - (rq[1] + (1 - v) * (rq[3] - rq[1]))]; });
          g.dispose();
        }
      }
      return H;
    }
    dgRing(3, lowerX, lowerZ, P.pingL[1]);
    dgRing(5, upperX, upperZ, P.pingU[1]);
    for (const k in PG) inst(PG[k], dgMat, dgInst[k], {});
    // 垫拱板
    for (const [x0, z0, x1, z1, y0, y1] of panels) {
      const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue;
      const g = new THREE.PlaneGeometry(L, y1 - y0); const mt = new THREE.Matrix4().makeRotationY(Math.atan2(-(z1 - z0), x1 - x0));
      mt.setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      addGeo(M.diangong, g, mt, true); g.dispose();
      const g2 = new THREE.PlaneGeometry(L, y1 - y0); const mt2 = mt.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      addGeo(M.diangong, g2, mt2, true); g2.dispose();
    }

    // ================================= roofs: surfaces, soffits, tiles, ridges =================================
    function roofFaces(RF, mTile, opts) {
      const rows = [];   // tile rows: {face, s, a} for tubes
      const stepA = 0.30;
      const K = opts.K || 18;
      for (const face of ["F", "S"]) for (const s of [-1, 1]) {
        const half = face === "F" ? RF.Xd : RF.Zd;
        const as = []; for (let a = -half; a <= half + 1e-6; a += stepA / 2) as.push(Math.min(a, half));
        const Pg = [], Ug = [], Sg = [], SUg = [];
        // param rows by inward distance: from the drip (-O) to the hip / ridge / inner limit
        for (let k = 0; k <= K; k++) {
          const t = k / K; const rowP = [], rowU = [], rowS = [], rowSU = [];
          for (const a of as) {
            const other = (face === "F" ? RF.hx : RF.hz) - Math.abs(a);   // inward distance on the other face at this a
            let dEnd = face === "F" ? RF.dzEnd(other) : RF.dxEnd(other);
            dEnd = Math.min(dEnd, face === "F" ? RF.dzMax : RF.dxMax);
            const d = -RF.O + (dEnd + RF.O) * (opts.ease ? Math.pow(t, 1.15) : t);
            const p = RF.pt(face, s, face === "F" ? a : a + ZC * 0, d, 0);
            if (face === "S") { p[2] += 0; }
            rowP.push([p[0], p[1], p[2] + (face === "F" ? ZC : ZC)]);
            rowU.push([a / stepA, (d + RF.O) / 0.6]);
            const q = RF.pt(face, s, a, Math.max(-RF.O + 0.02, Math.min(d, opts.soffitEnd)), -opts.soffit);
            rowS.push([q[0], q[1], q[2] + ZC]); rowSU.push([0, 0]);
          }
          Pg.push(rowP); Ug.push(rowU); Sg.push(rowS); SUg.push(rowSU);
        }
        const out = face === "F" ? V3(0, 0, s) : V3(s, 0, 0);
        gridMesh(mTile, Pg, Ug, false, V3(0, 1, 0));
        gridMesh(M.soffit, Sg, SUg, false, V3(0, -1, 0));
        // eave edge fascia (连檐 / 瓦口): vertical strip under the drip line
        const top = Pg[0], fas = [top.map((p) => [p[0], p[1] - 0.01, p[2]]), top.map((p) => [p[0], p[1] - opts.soffit - 0.03, p[2]])];
        gridMesh(M.soffit, fas, fas.map((r) => r.map(() => [0, 0])), false, out);
        for (let a = -half + 0.15; a < half - 0.1; a += stepA) rows.push({ face, s, a });
      }
      return rows;
    }
    function tilesOn(RF, rows, opts) {
      // 筒瓦 half-tubes (merged, near tier), 勾头 + 滴水 (instanced)
      const b = bat(M.glaze, true); const r0 = 0.072, segs = 4;
      const gt = [], ds = [];
      const half = (face) => (face === "F" ? RF.Xd : RF.Zd);
      for (const row of rows) {
        const other = (row.face === "F" ? RF.hx : RF.hz) - Math.abs(row.a);
        let dEnd = row.face === "F" ? RF.dzEnd(other) : RF.dxEnd(other);
        const atRidge = dEnd >= (row.face === "F" ? RF.dzMax : RF.dxMax) - 1e-3;
        dEnd -= atRidge ? opts.ridgeInset : opts.hipInset;
        if (dEnd < -RF.O + 0.3) continue;
        const pts = []; const L = dEnd + RF.O; const n = Math.max(3, Math.ceil(L / 0.33));
        for (let i = 0; i <= n; i++) { const d = -RF.O + 0.03 + (L - 0.03) * (i / n); const p = RF.pt(row.face, row.s, row.a, d, 0.02); pts.push(V3(p[0], p[1], p[2] + ZC)); }
        // tube: around the path, upper half only (rest is embedded in the 板瓦 bed)
        for (let i = 0; i < pts.length - 1; i++) {
          const A = pts[i], B = pts[i + 1]; const Tn = B.clone().sub(A).normalize();
          const side = row.face === "F" ? V3(1, 0, 0) : V3(0, 0, 1);
          const up = new THREE.Vector3().crossVectors(Tn, side).normalize(); if (up.y < 0) up.negate();
          const S2 = new THREE.Vector3().crossVectors(up, Tn).normalize();
          // 熊头 joints: each 0.33 m segment slightly narrower at its upper end
          for (let k = 0; k < segs; k++) {
            const a1 = Math.PI * k / segs, a2 = Math.PI * (k + 1) / segs;
            const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2);
            const rA = r0, rB = r0 * 0.93;
            const q = (C, r, c, sn) => C.clone().addScaledVector(S2, c * r).addScaledVector(up, sn * r);
            const p1 = q(A, rA, c1, s1), p2 = q(A, rA, c2, s2), p3 = q(B, rB, c1, s1), p4 = q(B, rB, c2, s2);
            const nn1 = S2.clone().multiplyScalar(c1).addScaledVector(up, s1), nn2 = S2.clone().multiplyScalar(c2).addScaledVector(up, s2);
            for (const [pp, nn] of [[p1, nn1], [p3, nn1], [p2, nn2], [p2, nn2], [p3, nn1], [p4, nn2]]) { b.P.push(pp.x, pp.y, pp.z); b.N.push(nn.x, nn.y, nn.z); b.U.push(0, 0); }
          }
        }
        // 勾头 at the eave end, facing outward
        const A = pts[0], B = pts[1]; const Tn = A.clone().sub(B).normalize();
        const X = row.face === "F" ? V3(1, 0, 0) : V3(0, 0, 1); const Yv = new THREE.Vector3().crossVectors(Tn, X).normalize(); if (Yv.y < 0) Yv.negate();
        const Xv = new THREE.Vector3().crossVectors(Yv, Tn).normalize();
        gt.push(basisM(A.clone().addScaledVector(Tn, 0.02), Xv, Yv, Tn));
        // 滴水 in the 板瓦 channel next to it (−0.15 along a)
        const pd = RF.pt(row.face, row.s, row.a - 0.15, -RF.O + 0.02, -0.02);
        ds.push(basisM(V3(pd[0], pd[1], pd[2] + ZC).addScaledVector(Tn, 0.03), Xv, Yv, Tn));
      }
      // 勾头: disc with a raised rim (瓦当), 滴水: 如意-shaped hanging lip
      const gtG = new THREE.CylinderGeometry(r0 + 0.01, r0 + 0.01, 0.05, 6, 1, false, -Math.PI / 2, Math.PI); gtG.rotateX(Math.PI / 2);
      const dsS = new THREE.Shape(); dsS.moveTo(-0.14, 0); dsS.lineTo(0.14, 0); dsS.quadraticCurveTo(0.12, -0.08, 0.0, -0.13); dsS.quadraticCurveTo(-0.12, -0.08, -0.14, 0);
      const dsG = new THREE.ExtrudeGeometry(dsS, { depth: 0.03, bevelEnabled: false });
      inst(gtG, M.glaze, gt, {}); inst(dsG, M.glaze, ds, {});
    }
    // upper roof
    const rowsU = roofFaces(ROOF_U, M.tile, { K: 22, soffit: 0.32, soffitEnd: 0.4, ease: true });
    tilesOn(ROOF_U, rowsU, { ridgeInset: 0.25, hipInset: 0.22 });
    // 腰檐
    const rowsL = roofFaces(ROOF_L, M.tile, { K: 8, soffit: 0.30, soffitEnd: 0.0 });
    tilesOn(ROOF_L, rowsL, { ridgeInset: 0.12, hipInset: 0.18 });

    // ---------- ridges ----------
    const zjProf = [[-0.26, -0.05], [0.26, -0.05], [0.26, 0.10], [0.22, 0.16], [0.22, 0.24], [0.19, 0.26], [0.19, 0.74], [0.23, 0.78], [0.23, 0.86], [0.0, 0.93], [-0.23, 0.86], [-0.23, 0.78], [-0.19, 0.74], [-0.19, 0.26], [-0.22, 0.24], [-0.22, 0.16], [-0.26, 0.10]];
    const ridgeY = ROOF_U.y0 + HF[4];
    {
      const path = []; for (let i = 0; i <= 2; i++) path.push([-RIDGE + 2 * RIDGE * (i / 2), ridgeY - 0.02, ZC]);
      sweep(M.glaze, path, zjProf.slice().reverse(), false, 1, true);
    }
    // hip curve of a roof (from the ridge end / inner corner down to the eave corner), each of 4 corners
    function hipPath(RF, sx, sz, n, upto) {
      const out = [];
      for (let i = 0; i <= n; i++) {
        const dx = RF.dxMax - (RF.dxMax + RF.O - (upto || 0)) * (i / n);   // side inward distance
        const dz = RF.dzEnd(dx);
        const p = RF.pt("F", sz, sx * (RF.hx - dx), dz, 0);
        out.push([p[0], p[1], p[2] + ZC, dx]);
      }
      return out;
    }
    const cjProf = [[-0.2, -0.06], [0.2, -0.06], [0.2, 0.08], [0.16, 0.12], [0.16, 0.40], [0.18, 0.43], [0.0, 0.50], [-0.18, 0.43], [-0.16, 0.40], [-0.16, 0.12], [-0.2, 0.08]];
    const cjLow = cjProf.map(([x, y]) => [x * 0.85, y * 0.6]);
    const beasts = { xianren: [], long: [], feng: [], shizi: [], tianma: [], haima: [], suanni: [], yayu: [], chuishou: [], taoshou: [] };
    const SEQ = ["long", "feng", "shizi", "tianma", "haima", "suanni", "yayu"];   // 走兽 order after the 仙人 (7 for 体仁阁)
    function hips(RF, nBeasts, scale, lowSplitDx) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const path = hipPath(RF, sx, sz, 40, 0.15);
        const hi = path.filter((p) => p[3] >= lowSplitDx).map((p) => p.slice(0, 3));
        const lo = path.filter((p) => p[3] <= lowSplitDx + 0.05).map((p) => p.slice(0, 3));
        if (hi.length > 1) sweep(M.glaze, hi, cjProf.map(([x, y]) => [x * scale, y * scale]).reverse(), false, 1, true);
        if (lo.length > 1) sweep(M.glaze, lo, cjLow.map(([x, y]) => [x * scale, y * scale]).reverse(), false, 1, true);
        // 垂兽 at the split, beasts spaced on the lower part, 仙人 at the end
        const dirOut = (i, arr) => { const a = arr[Math.max(0, i - 1)], b2 = arr[Math.min(arr.length - 1, i + 1)]; return V3(b2[0] - a[0], 0, b2[2] - a[2]).normalize(); };
        const place = (list, p, d, s, lift) => {
          const Z = d.clone(); const Yv = V3(0, 1, 0); const X = new THREE.Vector3().crossVectors(Yv, Z).normalize();
          list.push(basisM(V3(p[0], p[1] + lift, p[2]), X, Yv, Z, V3(s, s, s)));
        };
        if (lo.length > 2) {
          place(beasts.chuishou, lo[0], dirOut(0, lo), scale, 0.30 * scale);
          const m = lo.length - 1;
          for (let k = 0; k <= nBeasts; k++) {
            const kind = k === 0 ? "xianren" : SEQ[k - 1];
            // first (outermost) is the 仙人, then 龙 … inward
            const ii = Math.min(m - 1, Math.round((0.18 + 0.8 * (k / (nBeasts + 0.4))) * m));
            place(beasts[kind], lo[m - ii], dirOut(m - ii, lo), scale * 0.9, 0.18 * scale);
          }
          const tip = lo[m]; place(beasts.taoshou, [tip[0], tip[1] - 0.45 * scale, tip[2]], dirOut(m, lo), scale * 0.9, 0);
        }
      }
    }
    hips(ROOF_U, 7, 1.0, 0.0);
    hips(ROOF_L, 5, 0.75, -0.55);      // 腰檐 岔脊: 5 走兽 (estimate; not legible in the photos)
    // 围脊 along the 平座 face (腰檐 top)
    {
      const zf = RW[0] + P.pzFace + ZC, zb = RW[5] - P.pzFace + ZC, xa = AX[0] - P.pzFace, xb = AX[11] + P.pzFace;
      const y = P.weiji[0];
      for (const [a, b2] of [[[xa, zf], [xb, zf]], [[xb, zb], [xa, zb]], [[xa, zb], [xa, zf]], [[xb, zf], [xb, zb]]]) {
        const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]), rot = Math.atan2(-(b2[1] - a[1]), b2[0] - a[0]);
        const g = new THREE.BoxGeometry(L + 0.3, P.weiji[1] - P.weiji[0], 0.36);
        const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition((a[0] + b2[0]) / 2, (P.weiji[0] + P.weiji[1]) / 2, (a[1] + b2[1]) / 2);
        addGeo(M.glaze, g, mt, false); g.dispose();
      }
    }
    // ---------- 正吻 / 垂兽 / 走兽 / 仙人 / 套兽: extruded silhouettes (thickness in local x) ----------
    function sil(pts, thick, bevel) {
      const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: bevel || thick * 0.2, bevelSize: bevel || thick * 0.2, bevelSegments: 2, curveSegments: 4 });
      g.translate(0, 0, -thick / 2); g.rotateY(-Math.PI / 2);   // silhouette in the (z, y) plane, facing ±x; z = forward
      return g;
    }
    // 正吻 (2.0 m): 吻座, 吻身 with the open mouth biting the ridge (facing inward), curled tail (卷尾) outward, 剑把, 背兽
    const wenPts = [[0.55, 0], [-0.75, 0], [-0.78, 0.35], [-0.70, 0.6], [-0.82, 0.9], [-0.72, 1.2], [-0.62, 1.45], [-0.58, 1.75], [-0.45, 1.98], [-0.2, 2.08], [0.05, 2.0], [0.15, 1.82], [0.05, 1.70], [-0.1, 1.72], [-0.18, 1.62], [-0.08, 1.50], [0.18, 1.45], [0.35, 1.30], [0.55, 1.15], [0.62, 0.98], [0.45, 0.92], [0.30, 0.85], [0.42, 0.70], [0.52, 0.55], [0.48, 0.35], [0.6, 0.15]];
    const wenG = sil(wenPts, 0.38, 0.05);
    const jianG = new THREE.BoxGeometry(0.07, 0.6, 0.16); jianG.translate(0, 2.05, -0.45);   // 剑把 on the outer side
    const wen = mergeGeos(THREE, [wenG, jianG]);
    const wens = [];
    for (const sx of [-1, 1]) {
      const m = new THREE.Matrix4().makeRotationY(sx > 0 ? -Math.PI / 2 : Math.PI / 2); m.setPosition(sx * (RIDGE + 0.1), ridgeY + 0.05, ZC);
      wens.push(m);
    }
    inst(wen, M.glaze, wens, { cast: true, far: true });
    // beasts: compact silhouettes (≈ 1 m reference size, scaled ~0.32 m for 走兽)
    const S = (pts, sc) => pts.map(([x, y]) => [x * sc, y * sc]);
    const SIL = {
      // 仙人骑凤: rider on a bird — seated figure with a hat, bird head forward
      xianren: S([[-0.5, 0], [0.55, 0], [0.62, 0.18], [0.78, 0.32], [0.62, 0.36], [0.45, 0.3], [0.32, 0.45], [0.18, 0.5], [0.22, 0.85], [0.12, 1.02], [0.16, 1.1], [-0.12, 1.1], [-0.08, 1.02], [-0.18, 0.85], [-0.12, 0.5], [-0.4, 0.42], [-0.62, 0.55], [-0.56, 0.3]], 0.36),
      long: S([[-0.45, 0], [0.4, 0], [0.42, 0.3], [0.62, 0.56], [0.78, 0.6], [0.62, 0.74], [0.42, 0.95], [0.32, 1.12], [0.2, 0.96], [0.1, 0.9], [-0.05, 0.55], [-0.3, 0.5], [-0.42, 0.75], [-0.55, 0.45]], 0.32),
      feng: S([[-0.4, 0], [0.4, 0], [0.4, 0.35], [0.55, 0.7], [0.72, 0.78], [0.55, 0.86], [0.38, 1.0], [0.25, 0.8], [0.05, 0.62], [-0.3, 0.68], [-0.62, 0.95], [-0.5, 0.55], [-0.45, 0.3]], 0.32),
      shizi: S([[-0.45, 0], [0.42, 0], [0.42, 0.3], [0.6, 0.55], [0.68, 0.72], [0.55, 0.92], [0.42, 1.0], [0.25, 0.96], [0.12, 0.8], [-0.05, 0.55], [-0.38, 0.52], [-0.5, 0.7], [-0.52, 0.42]], 0.32),
      tianma: S([[-0.45, 0], [0.4, 0], [0.4, 0.32], [0.58, 0.62], [0.74, 0.7], [0.62, 0.86], [0.46, 0.98], [0.3, 1.05], [0.24, 0.88], [0.1, 0.72], [-0.1, 0.78], [-0.38, 0.95], [-0.3, 0.6], [-0.5, 0.45]], 0.32),
      haima: S([[-0.45, 0], [0.4, 0], [0.42, 0.34], [0.6, 0.6], [0.8, 0.66], [0.64, 0.82], [0.44, 0.96], [0.3, 0.92], [0.12, 0.72], [-0.2, 0.58], [-0.42, 0.62], [-0.55, 0.4]], 0.32),
      suanni: S([[-0.45, 0], [0.42, 0], [0.44, 0.3], [0.6, 0.5], [0.66, 0.7], [0.5, 0.9], [0.3, 0.96], [0.36, 1.08], [0.18, 1.0], [0.08, 0.78], [-0.1, 0.56], [-0.42, 0.5], [-0.58, 0.68], [-0.52, 0.38]], 0.32),
      yayu: S([[-0.45, 0], [0.4, 0], [0.45, 0.28], [0.62, 0.5], [0.74, 0.56], [0.56, 0.72], [0.36, 0.86], [0.2, 0.78], [0.0, 0.6], [-0.3, 0.62], [-0.52, 0.9], [-0.62, 0.62], [-0.45, 0.45], [-0.6, 0.3]], 0.32),
      // 垂兽 (0.75 m) and 套兽 (a beast head on the 仔角梁 end)
      chuishou: S([[-0.5, 0], [0.5, 0], [0.5, 0.25], [0.68, 0.45], [0.72, 0.68], [0.55, 0.9], [0.62, 1.05], [0.42, 1.0], [0.25, 1.1], [0.1, 0.92], [-0.1, 0.7], [-0.5, 0.62]], 0.75),
      taoshou: S([[-0.3, -0.25], [0.3, -0.3], [0.5, -0.1], [0.55, 0.12], [0.38, 0.3], [0.15, 0.34], [0.1, 0.5], [-0.05, 0.36], [-0.3, 0.3]], 0.55),
    };
    for (const k in SIL) {
      const th = k === "chuishou" ? 0.26 : k === "taoshou" ? 0.3 : 0.12;
      inst(sil(SIL[k], th, th * 0.25), M.glaze, beasts[k], { cast: false });
    }
    // 老角梁 / 仔角梁 under each roof corner (green with gold edges via the 斗拱 material, blue)
    for (const RF of [ROOF_U, ROOF_L]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = RF.pt("F", sz, sx * RF.hx, 0, -0.45), b2 = RF.pt("F", sz, sx * (RF.Xd), -RF.O + 0.05, -0.32);
      const A = V3(a[0], a[1], a[2] + ZC), B = V3(b2[0], b2[1], b2[2] + ZC);
      const L = A.distanceTo(B), Z = B.clone().sub(A).normalize(); const Xv = new THREE.Vector3().crossVectors(V3(0, 1, 0), Z).normalize(); const Yv = new THREE.Vector3().crossVectors(Z, Xv);
      const g = new THREE.BoxGeometry(0.28, 0.36, L); const mt = basisM(A.clone().lerp(B, 0.5), Xv, Yv, Z);
      addGeo(M.rafter, g, mt, false); g.dispose();
    }
    // ---------- 檐椽 (round) + 飞椽 (square) with painted heads ----------
    function rafters(RF, E, dia, pitch) {
      const yan = [], fei = [], yanH = [], feiH = [];
      for (const face of ["F", "S"]) for (const s of [-1, 1]) {
        const half = face === "F" ? RF.Xd : RF.Zd, inner = face === "F" ? RF.hx : RF.hz;
        for (let a = -half + 0.5; a <= half - 0.5 + 1e-6; a += pitch) {
          const v = half - Math.abs(a); if (v < 0.9) continue;      // the last metre at the corner is the 角梁's
          const w = Math.max(0, 1 - v / RF.c); const fan = w * w * 0.45;   // 翼角 rafters fan out (kept under the tile bed)
          const shift = Math.sign(a) * fan;
          const seg = (d0, d1, off) => {
            const p0 = RF.pt(face, s, a, d0, off), p1 = RF.pt(face, s, a + shift * (d0 - d1) / RF.O, d1, off);
            return [V3(p0[0], p0[1], p0[2] + ZC), V3(p1[0], p1[1], p1[2] + ZC)];
          };
          const yA = seg(0.2, -E.yan, -0.36), fA = seg(-E.yan + 0.25, -RF.O + 0.06, -0.24);
          for (const [list, hl, [A, B], r] of [[yan, yanH, yA, dia / 2], [fei, feiH, fA, dia / 2]]) {
            const Z = B.clone().sub(A); const L = Z.length(); Z.normalize();
            const Xv = new THREE.Vector3().crossVectors(V3(0, 1, 0), Z).normalize(); const Yv = new THREE.Vector3().crossVectors(Z, Xv);
            list.push(basisM(A.clone().lerp(B, 0.5), Xv, Yv, Z, V3(1, 1, L)));
            hl.push(basisM(B.clone().addScaledVector(Z, 0.003), Xv, Yv, Z));
          }
        }
      }
      const yg = new THREE.CylinderGeometry(dia / 2, dia / 2, 1, 8, 1, true); yg.rotateX(Math.PI / 2);
      const fg = new THREE.BoxGeometry(dia, dia, 1);
      inst(yg, M.rafter, yan, {}); inst(fg, M.rafter, fei, {});
      const hy = new THREE.CircleGeometry(dia / 2, 12); const huv = hy.attributes.uv; for (let i = 0; i < huv.count; i++) huv.setX(i, huv.getX(i) * 0.5);
      const hf = new THREE.PlaneGeometry(dia, dia); const fuv = hf.attributes.uv; for (let i = 0; i < fuv.count; i++) fuv.setX(i, 0.5 + fuv.getX(i) * 0.5);
      inst(hy, M.chuantou, yanH, {}); inst(hf, M.chuantou, feiH, {});
    }
    rafters(ROOF_U, EAVE_U, 0.11, 0.225);
    rafters(ROOF_L, EAVE_L, 0.10, 0.21);

    // ================================= 平座: band, 挂落板, floor edge, floor =================================
    {
      const f = P.pzFace, zf = RW[0] + f + ZC, zb = RW[5] - f + ZC, xa = AX[0] - f, xb = AX[11] + f;
      const ring = (m, y0, y1, out, uvW) => {
        for (const [a, b2, nx, nz] of [[[xa, zf], [xb, zf], 0, 1], [[xb, zb], [xa, zb], 0, -1], [[xa, zb], [xa, zf], -1, 0], [[xb, zf], [xb, zb], 1, 0]]) {
          const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]) + 2 * out, rot = Math.atan2(-(b2[1] - a[1]), b2[0] - a[0]);
          const g = new THREE.PlaneGeometry(L, y1 - y0);
          const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition((a[0] + b2[0]) / 2 + nx * out, (y0 + y1) / 2, (a[1] + b2[1]) / 2 + nz * out);
          addGeo(m, g, mt, false, (p, n, u, v) => [u * L / uvW, v]); g.dispose();
        }
      };
      ring(M.pzband, P.pzBand[0], P.pzBand[1], 0.0, 1.6);
      ring(M.guaban, P.guaban[0], P.guaban[1], 0.06, 1.0);
      box(M.marble, xa - 0.08, P.pzEdge[0], zb - 0.08, xb + 0.08, P.pzEdge[1], zf + 0.08, false, boxUV(2));
      box(M.floor, xa, P.yp - 0.02, zb, xb, P.yp + 0.005, zf, false, boxUV(3.2));
      // soffit of the 平座 overhang under the 挂落板
      box(M.dark, xa + 0.05, P.pzBand[0], zb + 0.05, xb - 0.05, P.guaban[1], zf - 0.05, false);
    }
    // ================================= upper storey: 槅扇, 板墙, 擎檐枋 + 雀替, 寻杖栏杆 =================================
    {
      const zf = RW[1] + ZC, zbk = RW[4] + ZC, y0 = P.yp, yt = P.upXiao[0];
      // 板墙 (稍间 front, both gables, back)
      const t = 0.12;
      box(M.board, AX[1], y0, zbk - t, AX[10], yt, zbk + t, false);
      box(M.board, AX[1] - t, y0, zbk, AX[1] + t, yt, zf, false); box(M.board, AX[10] - t, y0, zbk, AX[10] + t, yt, zf, false);
      box(M.board, AX[1], y0, zf - t, AX[2], yt, zf + t, false); box(M.board, AX[9], y0, zf - t, AX[10], yt, zf + t, false);
      box(M.dark, AX[1] + 0.2, y0, zbk + 0.2, AX[10] - 0.2, yt, zf - 0.25, false);
      // board seams (立 板缝) as thin dark lines every 0.3 m on the board walls' outer faces: skipped at this LOD
      // 槅扇: 7 bays × 4 leaves (四抹斜方眼). Leaf: 边梃 0.07, 抹头 0.07, 裙板 lower ~0.35 of height, 绦环板, 棂心
      for (let bI = 2; bI <= 8; bI++) {
        const x0 = AX[bI] + 0.23, x1 = AX[bI + 1] - 0.23;
        box(M.lacquer, x0, y0, zf - 0.07, x0 + 0.1, yt, zf + 0.07, false); box(M.lacquer, x1 - 0.1, y0, zf - 0.07, x1, yt, zf + 0.07, false);
        box(M.lacquer, x0, y0, zf - 0.07, x1, y0 + 0.14, zf + 0.07, false); box(M.lacquer, x0, yt - 0.12, zf - 0.07, x1, yt, zf + 0.07, false);
        const lw = (x1 - x0 - 0.2) / 4, ly0 = y0 + 0.14, ly1 = yt - 0.12, H = ly1 - ly0;
        for (let k = 0; k < 4; k++) {
          const a = x0 + 0.1 + k * lw, b2 = a + lw;
          const yQ = ly0 + 0.07, yQ1 = ly0 + H * 0.30, yT0 = yQ1 + 0.07, yT1 = yT0 + H * 0.07, yL0 = yT1 + 0.07, yL1 = ly1 - 0.07;
          box(M.lacquer, a, ly0, zf - 0.045, a + 0.07, ly1, zf + 0.045, false); box(M.lacquer, b2 - 0.07, ly0, zf - 0.045, b2, ly1, zf + 0.045, false);
          for (const yy of [ly0, yQ1, yT1, yL1]) box(M.lacquer, a, yy, zf - 0.045, b2, yy + 0.07, zf + 0.045, false);
          box(M.lacquerD, a + 0.07, yQ, zf - 0.02, b2 - 0.07, yQ1, zf + 0.02, false);   // 裙板
          box(M.lacquerD, a + 0.07, yT0, zf - 0.02, b2 - 0.07, yT1, zf + 0.02, false);  // 绦环板
          box(M.gold, a + 0.12, yQ + 0.08, zf + 0.02, b2 - 0.12, yQ + 0.10, zf + 0.03, true); box(M.gold, a + 0.12, yQ1 - 0.10, zf + 0.02, b2 - 0.12, yQ1 - 0.08, zf + 0.03, true);
          box(M.gold, a + 0.065, ly0, zf + 0.045, a + 0.075, ly1, zf + 0.05, true);     // 金线 on the 边梃
          const g = new THREE.PlaneGeometry(b2 - a - 0.14, yL1 - yL0);
          addGeo(M.lattice, g, new THREE.Matrix4().makeTranslation((a + b2) / 2, (yL0 + yL1) / 2, zf), true, (p, n, u, v) => [u * (b2 - a) / 0.6, v * (yL1 - yL0) / 0.6]);
          g.dispose();
        }
      }
      // 擎檐枋 along the 擎檐柱 tops (rows A / F, ends at axes 1 / 12) with 雀替 under it at each 擎檐柱
      const zA = RW[0] + ZC, zF = RW[5] + ZC;
      for (const z of [zA, zF]) paintedBeam(AX[0], z, AX[11], z, P.qyFang[0], P.qyFang[1], 0.22, "cA_xiao");
      for (const x of [AX[0], AX[11]]) paintedBeam(x, zF, x, zA, P.qyFang[0], P.qyFang[1], 0.22, "jA_xiao");
      // 雀替: extruded scroll profile, 0.9 m each way from the column, 0.42 m tall, painted
      const qs = new THREE.Shape(); qs.moveTo(0, 0); qs.lineTo(0.9, 0); qs.quadraticCurveTo(0.86, -0.08, 0.78, -0.1); qs.quadraticCurveTo(0.62, -0.12, 0.55, -0.2);
      qs.quadraticCurveTo(0.42, -0.3, 0.28, -0.3); qs.quadraticCurveTo(0.14, -0.32, 0.1, -0.42); qs.lineTo(0, -0.42); qs.lineTo(0, 0);
      const qg = new THREE.ExtrudeGeometry(qs, { depth: 0.12, bevelEnabled: false, curveSegments: 6 }); qg.translate(0, 0, -0.06);
      const quv = qg.attributes.uv; for (let i = 0; i < quv.count; i++) quv.setXY(i, quv.getX(i) / 0.9, 1 + quv.getY(i) / 0.42);
      const qList = [];
      for (const z of [zA, zF]) for (let i = 0; i <= 11; i++) for (const sd of [-1, 1]) {
        if ((i === 0 && sd < 0) || (i === 11 && sd > 0)) continue;
        qList.push(Mx(V3(AX[i], P.qyFang[0], z), sd > 0 ? 0 : Math.PI));
      }
      for (const x of [AX[0], AX[11]]) for (const z of [zA, zF]) qList.push(Mx(V3(x, P.qyFang[0], z), z > ZC ? Math.PI / 2 : -Math.PI / 2));
      inst(qg, M.queti, qList, {});
      // 寻杖栏杆 (wood) between the 擎檐柱: 地栿, 下枋, 净瓶 (white), 寻杖
      const jp = [[0, 0], [0.04, 0], [0.05, 0.06], [0.03, 0.14], [0.05, 0.3], [0.03, 0.42], [0.06, 0.5], [0, 0.52]].map((q) => new THREE.Vector2(q[0], q[1]));
      const jg = new THREE.LatheGeometry(jp, 6);
      const jl = [];
      const railRun = (xa, za, xb, zb) => {
        const L = Math.hypot(xb - xa, zb - za), rot = Math.atan2(-(zb - za), xb - xa), cx = (xa + xb) / 2, cz = (za + zb) / 2;
        for (const [ya, yb, w, m] of [[0, 0.10, 0.14, M.lacquer], [0.10, 0.22, 0.10, M.lacquer], [0.74, 0.84, 0.10, M.lacquer], [0.84, 0.95, 0.09, M.lacquer]]) {
          const g = new THREE.BoxGeometry(L - 0.24, yb - ya, w); const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition(cx, P.yp + (ya + yb) / 2, cz);
          addGeo(m, g, mt, true); g.dispose();
        }
        const n = Math.max(1, Math.round(L / 0.62));
        for (let k = 0; k < n; k++) { const tt = (k + 0.5) / n; jl.push(Mx(V3(xa + (xb - xa) * tt, P.yp + 0.22, za + (zb - za) * tt), rot)); }
      };
      for (const z of [zA, zF]) for (let i = 0; i < 11; i++) railRun(AX[i], z, AX[i + 1], z);
      for (const x of [AX[0], AX[11]]) railRun(x, zF, x, zA);
      inst(jg, mat({ color: 0xe6e1d2, roughness: 0.6, name: "tr_jingping" }), jl, {});
    }
    // ================================= 牌匾 "體仁閣" (lower 明间, over the 额枋) =================================
    {
      const zf = RW[0] + ZC + 0.32, w = 1.30, hgt = 1.95, yc = (P.laoXiao[0] + P.laoDa[1]) / 2 + 0.05;
      const g = new THREE.BoxGeometry(w, hgt, 0.12); const uv = g.attributes.uv;
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f !== 4) uv.setXY(i, 0.02, 0.02); }
      const mt = new THREE.Matrix4().makeRotationX(-0.12); mt.setPosition(0, yc, zf);
      addGeo(M.paibian, g, mt, false); g.dispose();
    }
    // ================================= 铁缸 ×2 by the stair =================================
    {
      const pts = [[0, 0], [0.55, 0], [0.7, 0.15], [0.8, 0.55], [0.82, 0.9], [0.78, 1.08], [0.84, 1.12], [0.84, 1.16], [0.74, 1.16], [0.7, 1.1], [0.0, 1.1]].map((q) => new THREE.Vector2(q[0], q[1]));
      const g = new THREE.LatheGeometry(pts, 28);
      const bs = new THREE.CylinderGeometry(0.75, 0.8, 0.22, 20); bs.translate(0, -0.11, 0);
      const gg = mergeGeos(THREE, [g, bs]);
      inst(gg, M.iron, [-12.5, 12.5].map((x) => Mx(V3(x, 0.22, T.z1 + 1.6))), { cast: true, far: true });
    }

    // ---------- flush batches ----------
    for (const b of batches.values()) {
      if (!b.P.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.P, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.N, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(b.U, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, b.m); m.name = "tr_" + b.m.name + (b.near ? "_near" : "");
      m.castShadow = !b.near; m.receiveShadow = true;
      (b.near ? near : group).add(m);
      stats.tris += b.P.length / 9; stats.draws++;
    }
    // ---------- LOD: the near group (tiles, 斗拱, rafters, beasts, rails, lattice, small trims) only within NEAR_D ----------
    const NEAR_D = opt.nearDist || 120;
    const sentinel = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    sentinel.frustumCulled = false; sentinel.name = "tr_lod";
    const wp = new THREE.Vector3();
    sentinel.onBeforeRender = (r, sc, cam) => { group.getWorldPosition(wp); near.visible = cam.position.distanceTo(wp) < NEAR_D; };
    group.add(sentinel);
    group.userData.stats = stats;
    group.userData.near = near;
    return group;
  };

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

  // ======================================================================================================================
  // colliders in PAGE coordinates ([x0,y0,z0,x1,y1,z1]); local (x, z) → page (X0 − z, Z0 + x)
  TC.colliders = function (X0, Z0) {
    X0 = X0 == null ? 108 : X0; Z0 = Z0 == null ? -298.7 : Z0;
    const out = [];
    const L = (x0, y0, z0, x1, y1, z1) => out.push([+(X0 - Math.max(z0, z1)).toFixed(3), +y0.toFixed(3), +(Z0 + Math.min(x0, x1)).toFixed(3),
      +(X0 - Math.min(z0, z1)).toFixed(3), +y1.toFixed(3), +(Z0 + Math.max(x0, x1)).toFixed(3)]);
    const T = P.tai, Y0 = T.h;
    const ST = { n: 32, w: 2.30, flight: 2.70, chui: 0.50, tread: 0.30 }; ST.rise = Y0 / ST.n; ST.run = ST.n * ST.tread; ST.half = ST.w / 2 + ST.flight + ST.chui;
    L(T.x0, 0, T.z0, T.x1, Y0, T.z1);                                       // 月台 (walkable top)
    // stairs: each step a box (rise 0.116 m < page STEP 0.45), the 御路 too (walkable like the flights)
    for (let i = 0; i < ST.n; i++) {
      const zt = T.z1 + (ST.n - 1 - i) * ST.tread, y = (i + 1) * ST.rise;
      L(-(ST.w / 2 + ST.flight), 0, zt, ST.w / 2 + ST.flight, y, zt + ST.tread);
    }
    // stair side rails (垂带 + 栏杆), unjumpable
    for (const s of [-1, 1]) L(s * (ST.w / 2 + ST.flight), 0, T.z1 - 0.3, s * ST.half, Y0 + 1.5, T.z1 + ST.run);
    // 月台 edge rails (except the stair opening), 1.4 m above the top
    const e = 0.40, hr = Y0 + 1.4, fx = ST.w / 2 + ST.flight;
    L(T.x0, 0, T.z1 - e, -fx, hr, T.z1); L(fx, 0, T.z1 - e, T.x1, hr, T.z1);
    L(T.x0, 0, T.z0, T.x1, hr, T.z0 + e);
    L(T.x0, 0, T.z0, T.x0 + e, hr, T.z1); L(T.x1 - e, 0, T.z0, T.x1, hr, T.z1);
    // 台明 (walkable step 0.3 m) and the building body (lower walls / doors closed) up to the roof
    const [hx, hz] = P.taiming;
    L(-hx, 0, ZC - hz, hx, P.y1, ZC + hz);
    L(AX[0] - 0.55, 0, RW[5] + ZC - 0.55, AX[11] + 0.55, 23.0, RW[0] + ZC + 0.55);
    // 铁缸
    for (const x of [-12.5, 12.5]) L(x - 0.85, 0, T.z1 + 0.75, x + 0.85, 1.4, T.z1 + 2.45);
    return out;
  };
  TC.version = "tirenge-code-1";
  window.TirengeCode = TC;
})();
