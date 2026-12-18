  // ======================================================================================================================
  // KIT.ctx: one building's materials, batches and component builders. opt: base (texture dir), env, anisotropy, DK (斗口),
  // rects (和玺 atlas rects), atlas ("caihua_2k.jpg" | "caihua_halls_2k.jpg"), weather {base, eaves:[y…]} in WORLD y,
  // name (prefix), tile {r, pitch, segs}
  KIT.ctx = function (THREE, opt) {
    opt = opt || {};
    const K = {};
    const base = opt.base || "codehalls/";
    const ENV = opt.env != null ? opt.env : 0.35;
    const aniso = opt.anisotropy || 4;
    const PFX = opt.name || "cb";
    const DK = opt.DK || 0.075;
    const group = new THREE.Group(); group.name = PFX + "_code";
    const near = new THREE.Group(); near.name = PFX + "_near"; group.add(near);
    const stats = { tris: 0, inst: 0, draws: 0 };
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const loader = new THREE.TextureLoader();
    const texCache = KIT._tex || (KIT._tex = {});   // textures shared by every building on the page
    function tex(name, rep, srgb = true) {
      const k = base + name + (rep ? rep.join(",") : "") + (srgb ? "" : "|lin");
      if (texCache[k]) return texCache[k];
      const t = loader.load(base + name);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
      if (srgb) t.encoding = THREE.sRGBEncoding;
      if (rep) t.repeat.set(rep[0], rep[1]);
      return (texCache[k] = t);
    }
    // ---------- weathering (world-space, shader): AO under each eave, rain streaks, splash grime at the foot, tile mottling ----
    const W = Object.assign({ base: 0, eaves: [], ao: 0.42, aoLen: 2.2, streak: 0.16, foot: 0.14 }, opt.weather || {});
    const NOISE = `
      float ggH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ggN(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(ggH(i), ggH(i + vec2(1.0, 0.0)), u.x), mix(ggH(i + vec2(0.0, 1.0)), ggH(i + vec2(1.0, 1.0)), u.x), u.y); }`;
    function weather(m, kind, wo) {   // wo: per-material overrides {ao, streak, foot} (patch20: the reds weather lightly)
      const e = W.eaves.slice(0, 3); while (e.length < 3) e.push(-1e4);
      const Wm = Object.assign({}, W, wo || {});
      const U = { ggE: { value: new THREE.Vector3(e[0], e[1], e[2]) }, ggB: { value: W.base }, ggP: { value: new THREE.Vector4(Wm.ao, Wm.aoLen, Wm.streak, Wm.foot) } };
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vGgW;\nvoid main() {")
          .replace("#include <project_vertex>", `#include <project_vertex>
            { vec4 gw = vec4(transformed, 1.0);
              #ifdef USE_INSTANCING
                gw = instanceMatrix * gw;
              #endif
              vGgW = (modelMatrix * gw).xyz; }`);
        let body;
        if (kind === "tile") body = `
            { float t1 = ggH(floor(vec2(vGgW.x * 2.6 + vGgW.z * 0.7, vGgW.z * 2.6 + vGgW.y * 2.9)));
              float big = ggN(vec2(vGgW.x * 0.35, vGgW.z * 0.35 + vGgW.y * 0.2));
              float st = ggN(vec2((vGgW.x + vGgW.z) * 1.7, vGgW.y * 0.25));
              diffuseColor.rgb *= (0.86 + 0.24 * t1) * (0.80 + 0.32 * big) * (1.0 - 0.18 * smoothstep(0.55, 0.9, st)); }`;
        else body = `
            { float ao = 0.0;
              for (int i = 0; i < 3; i++) { float ey = ggE[i]; float dy = ey - vGgW.y;
                if (dy > -0.3) ao = max(ao, 1.0 - smoothstep(0.0, ggP.y, dy)); }
              float st = ggN(vec2((vGgW.x + vGgW.z) * 2.3, vGgW.y * 0.08)) * ggN(vec2((vGgW.x - vGgW.z) * 0.9, vGgW.y * 0.31));
              float foot = 1.0 - smoothstep(0.0, 0.9, vGgW.y - ggB);
              float blot = ggN(vec2(vGgW.x * 1.3 + vGgW.z * 1.1, vGgW.y * 1.3));
              diffuseColor.rgb *= (1.0 - ggP.x * ao) * (1.0 - ggP.z * smoothstep(0.25, 0.65, st))
                                 * (1.0 - ggP.w * foot) * (0.93 + 0.1 * blot); }`;
        sh.fragmentShader = sh.fragmentShader.replace("void main() {", "uniform vec3 ggE; uniform float ggB; uniform vec4 ggP; varying vec3 vGgW;\n" + NOISE + "\nvoid main() {")
          .replace("#include <color_fragment>", "#include <color_fragment>" + body);
        if (m.userData.ggExtra) m.userData.ggExtra(sh);
      };
      m.customProgramCacheKey = () => "gg_w19_" + kind + (m.userData.ggExtra ? "_dg" : "");   // one program per kind, shared by every building
      return m;
    }
    function mat(o, wk, wo) {
      const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8, metalness: 0 }, o));
      m.envMapIntensity = o.envMapIntensity != null ? o.envMapIntensity : ENV;
      if (wk !== false) weather(m, wk || "wall", wo);
      return m;
    }
    const atlasName = opt.atlas || "caihua_2k.jpg";
    // ---------- materials (glaze matched to the neighbouring 庑房 ochre) ----------
    // patch20: the reds follow the page's own 宫墙 (GongqiangFace: gq_face texture, colour white, roughness 0.85, sky share
    // ENV_SITE 0.35 as measured on the page): walls take the same plaster pixels (wall_gq_d.jpg, cut from gq_face_2k), untinted;
    // lacquer / board / soffit are the same 正红 hue (h ≈ 6°), lacquer a little deeper, and matte (roughness ≥ 0.8: a glossier
    // lacquer caught the sky and read pink-salmon in the page render); all reds weather only lightly.
    const ENV_RED = 0.35, WRED = { ao: 0.30, streak: 0.04, foot: 0.08 };
    // (hex values are sRGB: converted to linear like the page's own colours; r147's legacy colour mode would read them as linear,
    // which is what made the patch19 lacquer render light and salmon)
    const RED = (hex, rough, nm) => mat({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness: rough, envMapIntensity: ENV_RED, name: PFX + nm }, "wall", WRED);
    const M = {
      wall: mat({ map: tex("wall_gq_d.jpg"), normalMap: tex("wall_red_n.jpg", null, false), normalScale: new THREE.Vector2(0.5, 0.5), color: 0xffffff, roughness: 0.85, envMapIntensity: ENV_RED, name: PFX + "_wall" }, "wall", WRED),
      brick: mat({ map: tex("brick_grey_d.jpg"), normalMap: tex("brick_grey_n.jpg", null, false), color: 0xbdbab4, roughness: 0.95, name: PFX + "_brick" }),
      floor: mat({ map: tex("floor_fangzhuan_d.jpg"), normalMap: tex("floor_fangzhuan_n.jpg", null, false), normalScale: new THREE.Vector2(0.6, 0.6), color: 0xf0f0f0, roughness: 0.9, name: PFX + "_floor" }),
      marble: mat({ map: tex("marble_white_d.jpg"), normalMap: tex("marble_white_n.jpg", null, false), color: 0xe4dfd2, roughness: 0.72, name: PFX + "_marble" }),
      yulu: mat({ map: tex("yulu_d.jpg"), normalMap: tex("yulu_n.jpg", null, false), color: 0xeae5d8, roughness: 0.7, name: PFX + "_yulu" }),
      lacquer: RED(0x8e2217, 0.8, "_lacquer"),
      lacquerD: RED(0x7a1c13, 0.82, "_lacquer_d"),
      board: RED(0x96261a, 0.85, "_board"),
      gold: mat({ color: 0xb58a3c, roughness: 0.42, metalness: 0.55, name: PFX + "_gold" }),
      gilt: mat({ color: 0xd2a24a, roughness: 0.28, metalness: 0.85, envMapIntensity: 0.6, name: PFX + "_gilt" }, false),   // 鎏金宝顶
      caihua: mat({ map: tex(atlasName), roughness: 0.75, name: PFX + "_caihua" }),
      diangong: mat({ map: tex("diangong.jpg"), roughness: 0.75, name: PFX + "_diangong" }),
      pzband: mat({ map: tex("pingzuo_band.jpg"), roughness: 0.75, name: PFX + "_pzband" }),
      guaban: mat({ map: tex("guaban.jpg"), roughness: 0.35, name: PFX + "_guaban" }),
      queti: mat({ map: tex("queti.jpg"), roughness: 0.65, name: PFX + "_queti" }),
      lattice: mat({ map: tex("lattice_d.jpg"), normalMap: tex("lattice_n.jpg", null, false), roughness: 0.65, name: PFX + "_lattice" }),
      sanjiao: mat({ map: tex("sanjiao_d.jpg"), normalMap: tex("sanjiao_n.jpg", null, false), roughness: 0.85, envMapIntensity: ENV_RED, side: THREE.DoubleSide, name: PFX + "_sanjiao" }, "wall", WRED),
      qunban: mat({ map: tex("qunban_d.jpg"), normalMap: tex("qunban_n.jpg", null, false), roughness: 0.5, metalness: 0.2, name: PFX + "_qunban" }),
      zhiling: mat({ map: tex("zhiling_d.jpg"), normalMap: tex("zhiling_n.jpg", null, false), roughness: 0.65, name: PFX + "_zhiling" }),
      paibian: mat({ map: tex(opt.plaque || "pb_tirenge.jpg"), roughness: 0.5, metalness: 0.1, name: PFX + "_paibian" }),
      tile: mat({ map: tex("banwa_d.jpg"), normalMap: tex("banwa_n.jpg", null, false), color: 0x7f6a4a, roughness: 0.55, envMapIntensity: 0.2, name: PFX + "_banwa" }, "tile"),
      glaze: mat({ color: 0x844f16, normalMap: tex("glaze_n.jpg", null, false), roughness: 0.48, envMapIntensity: 0.2, name: PFX + "_glaze" }, "tile"),
      glazeG: mat({ color: 0x2a6448, roughness: 0.35, name: PFX + "_glaze_g" }),
      soffit: RED(0x801f15, 0.88, "_soffit"),
      rafter: mat({ color: 0x245a42, roughness: 0.75, name: PFX + "_rafter" }),
      chuantou: mat({ map: tex("chuantou.jpg"), roughness: 0.65, name: PFX + "_chuantou" }),
      dark: mat({ color: 0x15100c, roughness: 0.95, name: PFX + "_dark" }, false),
      iron: mat({ color: 0x3a2f26, roughness: 0.5, metalness: 0.7, name: PFX + "_iron" }),
      jingping: mat({ color: 0xd8d2c2, roughness: 0.6, name: PFX + "_jingping" }),
    };
    M.fang = M.caihua; M.ping = M.caihua;
    // ---------- geometry batches (merged per material) ----------
    let batches = new Map();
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
    const boxUV = (s) => (p, n) => {
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      if (ay >= ax && ay >= az) return [p.x / s, p.z / s];
      if (ax >= az) return [p.z / s, p.y / s];
      return [p.x / s, p.y / s];
    };
    function box(m, x0, y0, z0, x1, y1, z1, isNear, uvFn) {
      if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0]; if (z1 < z0) [z0, z1] = [z1, z0];
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
      const mt = new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      addGeo(m, g, mt, isNear, uvFn); g.dispose();
    }
    // box in a rotated frame: (u along, v up, w across) about centre c with rotY
    function boxR(m, cx, cy, cz, L, H, D, rot, isNear, uvFn) {
      const g = new THREE.BoxGeometry(L, H, D); const mt = new THREE.Matrix4().makeRotationY(rot || 0); mt.setPosition(cx, cy, cz);
      addGeo(m, g, mt, isNear, uvFn); g.dispose();
    }
    function gridMesh(m, Pg, Ug, isNear, want) {
      const b = bat(m, isNear), R = Pg.length, C = Pg[0].length;
      const nrm = [];
      for (let i = 0; i < R; i++) { nrm.push([]); for (let j = 0; j < C; j++) {
        const a = Pg[Math.min(R - 1, i + 1)][j], bq = Pg[Math.max(0, i - 1)][j], c = Pg[i][Math.min(C - 1, j + 1)], d = Pg[i][Math.max(0, j - 1)];
        const t1 = V3(a[0] - bq[0], a[1] - bq[1], a[2] - bq[2]), t2 = V3(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
        const nn = new THREE.Vector3().crossVectors(t1, t2); if (nn.lengthSq() < 1e-12) nn.set(0, 1, 0); nrm[i].push(nn.normalize());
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
    function sweep(m, path, prof, isNear, uScale, closed) {
      const b = bat(m, isNear); const n = path.length; const frames = [];
      for (let i = 0; i < n; i++) {
        const p = path[i], a = path[Math.max(0, i - 1)], c = path[Math.min(n - 1, i + 1)];
        const T = V3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize();
        let up = V3(0, 1, 0); if (Math.abs(T.y) > 0.98) up = V3(1, 0, 0);
        const S = new THREE.Vector3().crossVectors(T, up).normalize(); up = new THREE.Vector3().crossVectors(S, T).normalize();
        frames.push({ p: V3(p[0], p[1], p[2]), S, U: up });
      }
      let len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + frames[i].p.distanceTo(frames[i - 1].p));
      const Kp = prof.length;
      const at = (i, k) => { const f = frames[i], q = prof[k]; return f.p.clone().addScaledVector(f.S, q[0]).addScaledVector(f.U, q[1]); };
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < Kp - (closed ? 0 : 1); k++) {
        const k2 = (k + 1) % Kp;
        const A = at(i, k), B = at(i + 1, k), C = at(i, k2), D = at(i + 1, k2);
        const nn = new THREE.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize();
        const u0 = len[i] / (uScale || 1), u1 = len[i + 1] / (uScale || 1), v0 = k / Kp, v1 = (k + 1) / Kp;
        for (const [q, uu, vv] of [[A, u0, v0], [C, u0, v1], [B, u1, v0], [B, u1, v0], [C, u0, v1], [D, u1, v1]]) {
          b.P.push(q.x, q.y, q.z); b.N.push(-nn.x, -nn.y, -nn.z); b.U.push(uu, vv);
        }
      }
    }
    function inst(geo, m, list, opts) {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach((mx, i) => im.setMatrixAt(i, mx.m || mx));
      if (list[0].c) { list.forEach((mx, i) => im.setColorAt(i, mx.c)); im.instanceColor.needsUpdate = true; }
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = !!(opts && opts.cast); im.receiveShadow = true;
      im.name = PFX + "_inst_" + (m.name || "");
      im.computeBoundingSphere && im.computeBoundingSphere();
      (opts && opts.far ? group : near).add(im);
      stats.inst += list.length; stats.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * list.length; stats.draws++;
      return im;
    }
    const Mx = (pos, rotY, sc) => { const m = new THREE.Matrix4().makeRotationY(rotY || 0); if (sc) m.scale(sc); m.setPosition(pos); return m; };
    const basisM = (pos, X, Y, Z, s) => { const m = new THREE.Matrix4().makeBasis(X, Y, Z); if (s) m.scale(s); m.setPosition(pos); return m; };
    // patch20: run fn with its geometry going to a fresh batch set instead of the building's (opening door leaves)
    K.capture = function (fn) { const saved = batches; batches = new Map(); try { fn(); return batches; } finally { batches = saved; } };
    Object.assign(K, { THREE, DK, M, V3, tex, mat, weather, bat, addGeo, boxUV, box, boxR, gridMesh, sweep, inst, Mx, basisM, group, near, stats, mergeGeos: (g) => mergeGeos(THREE, g) });

    // ================================= 和玺 额枋 (atlas strips) =================================
    const R = opt.rects || {};
    K.R = R;
    function paintedBeam(x0, z0, x1, z1, y0, y1, depth, key) {
      const L = Math.hypot(x1 - x0, z1 - z0), rot = Math.atan2(-(z1 - z0), x1 - x0);
      const g = new THREE.BoxGeometry(L, y1 - y0, depth);
      const uvs = g.attributes.uv; const r = R[key];
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
        const i = f * 4 + k; let u = uvs.getX(i), v = uvs.getY(i);
        if (f >= 4 && r) { if (f === 5) u = 1 - u; uvs.setXY(i, r[0] + u * (r[2] - r[0]), 1 - (r[1] + (1 - v) * (r[3] - r[1]))); }
        else if (r) uvs.setXY(i, r[0] + 0.004, 1 - (r[1] + 0.5 * (r[3] - r[1])));
      }
      const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      addGeo(M.caihua, g, mt, false); g.dispose();
    }
    // hall atlas: strips keyed "<len>.toFixed(2)<A|B>_<da|dian|xiao>"; pick the nearest length with the wanted 青绿 variant
    function hallKey(L, idx) {
      const want = idx % 2 ? "B" : "A"; let best = null, bd = 1e9;
      for (const k in R) {
        const m = /^([\d.]+)([AB])_da$/.exec(k); if (!m) continue;
        const d = Math.abs(Math.log(+m[1] / L)) + (m[2] === want ? 0 : 0.12);
        if (d < bd) { bd = d; best = m[1] + m[2]; }
      }
      return best;
    }
    // ring of painted 额枋 between consecutive column positions (xs along front/back at zs[0]/zs[last], zs along the sides)
    function beamRing(xs, zs, Ys, depth, keyFn) {
      const draw = (pa, pb, idx) => {
        const L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]); const k = keyFn(L, idx);
        for (const t of ["da", "dian", "xiao"]) if (Ys[t]) paintedBeam(pa[0], pa[1], pb[0], pb[1], Ys[t][0], Ys[t][1], t === "dian" ? depth * 0.5 : depth, k + "_" + t);
      };
      const midI = (n) => (n - 2) / 2;
      for (const z of [zs[0], zs[zs.length - 1]]) for (let i = 0; i < xs.length - 1; i++) draw([xs[i], z], [xs[i + 1], z], Math.round(Math.abs(i - midI(xs.length))));
      for (const x of [xs[0], xs[xs.length - 1]]) for (let j = 0; j < zs.length - 1; j++) draw([x, zs[j]], [x, zs[j + 1]], Math.round(Math.abs(j - midI(zs.length))));
    }
    function pingban(xs, zs, y0, y1, w) {
      const r = R.pingban || [0, 0, 1, 1];
      const segs = [[xs[0], zs[0], xs[xs.length - 1], zs[0]], [xs[0], zs[zs.length - 1], xs[xs.length - 1], zs[zs.length - 1]], [xs[0], zs[0], xs[0], zs[zs.length - 1]], [xs[xs.length - 1], zs[0], xs[xs.length - 1], zs[zs.length - 1]]];
      for (const [a, b2, c, d] of segs) {
        const L = Math.hypot(c - a, d - b2) + w; const rot = Math.atan2(-(d - b2), c - a);
        const g = new THREE.BoxGeometry(L, y1 - y0, w);
        const n = Math.max(1, Math.round(L / 1.6)); const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, uv.getY(i));
        const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition((a + c) / 2, (y0 + y1) / 2, (b2 + d) / 2);
        addGeo(M.caihua, g, mt, false, (p, nn, u, v) => [r[0] + (u - Math.floor(u)) * (r[2] - r[0]) * 0.999, 1 - (r[1] + (1 - v) * (r[3] - r[1]))]);
        g.dispose();
      }
    }
    Object.assign(K, { paintedBeam, hallKey, beamRing, pingban });

    // ================================= 斗拱 (instanced pieces, any 踩) =================================
    const QINGc = new THREE.Color(0x284a86).convertSRGBToLinear(), LVc = new THREE.Color(0x2c7259).convertSRGBToLinear();
    const dgMat = mat({ color: 0xffffff, roughness: 0.7, name: PFX + "_dougong" });
    dgMat.userData.ggExtra = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        { vec2 q = min(vDgUv, 1.0 - vDgUv); float e = 1.0 - smoothstep(0.035, 0.07, min(q.x, q.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.45, 0.17), e); }`).replace("void main() {", "varying vec2 vDgUv;\nvoid main() {");
      sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec2 vDgUv;\nvoid main() {\n vDgUv = uv;");
    };
    function boxD(w, h, d) { return new THREE.BoxGeometry(w * DK, h * DK, d * DK, 1, 1, 1); }
    function gong(len, h, thick) {
      const g = new THREE.BoxGeometry(len * DK, h * DK, thick * DK, opt.lite ? 3 : 5, 1, 1); const p = g.attributes.position; const hl = len * DK / 2, hh = h * DK / 2;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i); const t = (Math.abs(x) - (hl - 1.2 * DK)) / (1.2 * DK);
        if (t > 0 && y < 0) p.setY(i, y + (1 - Math.cos(Math.min(1, t) * Math.PI / 2)) * 0.9 * hh * (y < -hh * 0.99 ? 1 : 0.5));
      }
      g.computeVertexNormals(); return g;
    }
    function dou(w, d, h) {
      const g = new THREE.BoxGeometry(w * DK, h * DK, d * DK, 1, 1, 1); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -h * DK / 2 + 1e-6) { p.setX(i, p.getX(i) * 0.78); p.setZ(i, p.getZ(i) * 0.78); }
      g.computeVertexNormals(); g.translate(0, h * DK / 2, 0); return g;
    }
    function ang(len, h, thick, drop) {
      const g = new THREE.BoxGeometry(thick * DK, h * DK, len * DK, 1, 1, 5); const p = g.attributes.position; const hl = len * DK / 2;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i); const t = (z - (hl - 4.5 * DK)) / (4.5 * DK);
        if (t > 0) { p.setY(i, p.getY(i) - drop * DK * t); if (p.getY(i) > 0 && t > 0.8) p.setY(i, p.getY(i) - 0.6 * h * DK * (t - 0.8) * 5); }
      }
      g.computeVertexNormals(); return g;
    }
    function qiao(len, h, thick) { const g = gong(len, h, thick); g.rotateY(Math.PI / 2); return g; }   // 翘: a 拱 turned to run outward
    function mazha(len, h, thick) {
      const g = new THREE.BoxGeometry(thick * DK, h * DK, len * DK, 1, 1, 3); const p = g.attributes.position; const hl = len * DK / 2;
      for (let i = 0; i < p.count; i++) { const z = p.getZ(i); const t = (z - (hl - 1.5 * DK)) / (1.5 * DK); if (t > 0) p.setY(i, p.getY(i) * (1 - 0.55 * t) - 0.2 * h * DK * t); }
      g.computeVertexNormals(); return g;
    }
    const PG = { zuodou: dou(3, 3, 2), sancai: dou(1.4, 1.5, 1), shiba: dou(1.8, 1.5, 1),
      zxGua: gong(6.2, 2, 1.24), zxWan: gong(9.2, 2, 1.24), gua: gong(6.2, 1.4, 1), wan: gong(9.2, 1.4, 1), xiang: gong(7.2, 1.4, 1), cheng: boxD(1, 2, 16) };
    const dgInst = {}; for (const k in PG) dgInst[k] = [];
    const dgPanels = [];
    const tierGeo = {};
    function tierPiece(type, i) {   // tier i (1-based) outward member: 翘 (拱 shape) or 昂 (with 昂嘴), length grows with the step
      const key = type + i; if (tierGeo[key]) return key;
      if (type === "q") { const L = 6 * i + 1.6; const g = qiao(L, 2, 1); g.translate(0, 0, 0); tierGeo[key] = { g, z: 0 }; }
      else { const tip = 3 * i + 6, st = -1 - i, L = tip - st; tierGeo[key] = { g: ang(L, 2, 1, 1.5), z: (tip + st) / 2 }; }
      PG[key] = tierGeo[key].g; dgInst[key] = []; return key;
    }
    // set spec: { tiers: ["q","a","a"] } (单翘重昂 = 7踩). k = tiers.length; 踩 = 2k + 1. heights in 斗口 above the 平板枋.
    function setHeight(spec) { return 4.2 + 2 * spec.tiers.length; }            // to the 正心枋 top (正心桁 seat)
    function placeSet(spec, pos, rotY, colorA) {
      const k = spec.tiers.length;
      const m0 = new THREE.Matrix4().makeRotationY(rotY); m0.setPosition(pos);
      const cA = colorA ? QINGc : LVc, cB = colorA ? LVc : QINGc;
      const put = (key, x, y, z, c) => { const m = new THREE.Matrix4(); m.setPosition(x * DK, y * DK, z * DK); dgInst[key].push({ m: m0.clone().multiply(m), c }); };
      put("zuodou", 0, 0, 0, cA);
      put("zxGua", 0, 2.2, 0, cB); put("zxWan", 0, 4.2, 0, cB);
      for (const sx of [-1, 1]) { put("sancai", sx * 2.6, 3.2, 0, cA); put("sancai", sx * 4.1, 5.2, 0, cA); }
      for (let i = 1; i <= k; i++) {
        const yi = 2.2 + 2 * (i - 1), key = tierPiece(spec.tiers[i - 1], i);
        put(key, 0, yi, tierGeo[key].z, cB);
        put("shiba", 0, yi + 0.4, 3 * i, cA);
        if (i < k) { put("gua", 0, yi + 1.4, 3 * i, cB); put("wan", 0, yi + 2.8, 3 * i, cB); for (const sx of [-1, 1]) { put("sancai", sx * 2.6, yi + 2.1, 3 * i, cA); put("sancai", sx * 4.1, yi + 3.5, 3 * i, cA); } }
        else { put("xiang", 0, yi + 1.4, 3 * i, cB); for (const sx of [-1, 1]) put("sancai", sx * 3.1, yi + 2.1, 3 * i, cA); }
      }
      const mzKey = "mazha" + k; if (!PG[mzKey]) { PG[mzKey] = mazha(3 * k + 8, 2, 1); dgInst[mzKey] = []; }
      put(mzKey, 0, 2.2 + 2 * k, (3 * k + 8) / 2 - 2, cB); put("cheng", 0, 2.2 + 2 * k + 1.4, 1, cA);
    }
    // ring of sets on a rectangle of column lines (xs, zs): 柱头科 at columns, 平身科 at ~11 斗口 攒当, 角科 at the corners
    function dgRing(spec, xs, zs, y, cx, cz, opts) {
      opts = opts || {};
      const k = spec.tiers.length;
      const sides = [
        { a: xs, fixed: zs[0], rot: 0, along: "x" }, { a: xs, fixed: zs[zs.length - 1], rot: Math.PI, along: "x" },
        { a: zs, fixed: xs[xs.length - 1], rot: Math.PI / 2, along: "z" }, { a: zs, fixed: xs[0], rot: -Math.PI / 2, along: "z" },
      ];
      let idx = 0; const pitch = (opts.cuandang || 11) * DK;
      for (const s of sides) {
        const pts = [];
        for (let i = 0; i < s.a.length - 1; i++) {
          const a = s.a[i], b2 = s.a[i + 1], L = Math.abs(b2 - a), n = Math.max(1, Math.round(L / pitch));
          for (let q = 0; q < n; q++) pts.push(a + (b2 - a) * (q / n));
        }
        pts.push(s.a[s.a.length - 1]);
        pts.forEach((t, q) => {
          const p = s.along === "x" ? V3(t, y, s.fixed) : V3(s.fixed, y, t);
          const corner = q === 0 || q === pts.length - 1;
          placeSet(spec, p, s.rot, (idx++ % 2) === 0);
          if (corner) {
            const sgx = Math.sign(p.x - cx), sgz = Math.sign(p.z - cz);
            const m0 = new THREE.Matrix4().makeRotationY(Math.atan2(sgx, sgz)); m0.setPosition(p);
            for (let i = 1; i <= k; i++) {
              const key = tierPiece(spec.tiers[i - 1] === "q" ? "q" : "a", i);
              const m = new THREE.Matrix4().makeScale(1.414, 1, 1.414).setPosition(0, (2.2 + 2 * (i - 1)) * DK, tierGeo[key].z * DK * 1.414);
              dgInst[key].push({ m: m0.clone().multiply(m), c: QINGc });
            }
          }
          if (q < pts.length - 1) {
            const t2 = pts[q + 1];
            const a0 = t + 1.6 * DK * Math.sign(t2 - t), a1 = t2 - 1.6 * DK * Math.sign(t2 - t);
            dgPanels.push(s.along === "x" ? [a0, s.fixed, a1, s.fixed, y + 1.2 * DK, y + (2.2 + 2 * k) * DK] : [s.fixed, a0, s.fixed, a1, y + 1.2 * DK, y + (2.2 + 2 * k) * DK]);
          }
        });
      }
      // 正心枋 (stacked to the 桁 seat), 拽枋 at the inner steps, 挑檐枋 at the outermost step
      const fangs = [[0, 5.2, 4.2 + 2 * k, 1.24]];
      for (let i = 1; i < k; i++) fangs.push([3 * i, 2.2 + 2 * (i - 1) + 4.2, 2.2 + 2 * (i - 1) + 5.6, 1]);
      fangs.push([3 * k, 2.2 + 2 * (k - 1) + 2.8, 2.2 + 2 * (k - 1) + 4.2, 1]);
      const rq = R.fangQ || [0, 0, 1, 1];
      for (const [off, ya, yb, th] of fangs) {
        for (const s of sides) {
          const o = off * DK; const a0 = s.a[0] - o, a1 = s.a[s.a.length - 1] + o;
          const fix = s.fixed + (s.along === "x" ? (s.rot === 0 ? o : -o) : (s.rot > 0 ? o : -o));
          const L = Math.abs(a1 - a0);
          const g = new THREE.BoxGeometry(s.along === "x" ? L : th * DK, (yb - ya) * DK, s.along === "x" ? th * DK : L);
          const mt = new THREE.Matrix4().makeTranslation(s.along === "x" ? (a0 + a1) / 2 : fix, y + (ya + yb) / 2 * DK, s.along === "x" ? fix : (a0 + a1) / 2);
          addGeo(M.caihua, g, mt, false, (p, n, u, v) => { const w = (s.along === "x" ? p.x : p.z) / 1.6; return [rq[0] + (w - Math.floor(w)) * (rq[2] - rq[0]) * 0.999, 1 - (rq[1] + (1 - v) * (rq[3] - rq[1]))]; });
          g.dispose();
        }
      }
      return setHeight(spec) * DK;
    }
    function dgFlush() {
      for (const key in PG) inst(PG[key], dgMat, dgInst[key], {});
      for (const [x0, z0, x1, z1, y0, y1] of dgPanels) {
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue;
        const g = new THREE.PlaneGeometry(L, y1 - y0); const mt = new THREE.Matrix4().makeRotationY(Math.atan2(-(z1 - z0), x1 - x0));
        mt.setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        addGeo(M.diangong, g, mt, true); g.dispose();
        const g2 = new THREE.PlaneGeometry(L, y1 - y0); const mt2 = mt.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI));
        addGeo(M.diangong, g2, mt2, true); g2.dispose();
      }
    }
    Object.assign(K, { dgMat, PG, dgInst, placeSet, dgRing, dgFlush, setHeight, QINGc, LVc });

    // ================================= roofs: surfaces, soffits, tiles, ridges, rafters =================================
    const TILE = Object.assign({ r: 0.072, pitch: 0.30, segs: 4, len: 0.33 }, opt.tile || {});
    if (opt.lite) { TILE.segs = Math.min(TILE.segs, 3); TILE.len = Math.max(TILE.len, 0.66); }
    function roofFaces(RF, mTile, opts) {
      const rows = [];
      const stepA = TILE.pitch;
      const Kr = opts.K || 18;
      for (const face of ["F", "S"]) for (const s of [-1, 1]) {
        if (opts.faces && !opts.faces.includes(face)) continue;
        const half = face === "F" ? RF.Xd : RF.Zd;
        const all = []; for (let a = -half; a <= half + 1e-6; a += stepA / 2) all.push(Math.min(a, half));
        // 歇山 front face: three separate column groups so no sheet is stretched up the 山花 plane at x = ±(hx − 收山)
        let groups = [all];
        if (RF.gable && face === "F") {
          const xg = RF.hx - RF.dxMax, e = 0.001;
          groups = [all.filter((a) => a < -xg).concat([-xg - e]), [-xg + e].concat(all.filter((a) => a > -xg && a < xg), [xg - e]), [xg + e].concat(all.filter((a) => a > xg))];
        }
        for (const as of groups) {
        if (as.length < 2) continue;
        const Pg = [], Ug = [], Sg = [], SUg = [];
        for (let k = 0; k <= Kr; k++) {
          const t = k / Kr; const rowP = [], rowU = [], rowS = [], rowSU = [];
          for (const a of as) {
            const other = (face === "F" ? RF.hx : RF.hz) - Math.abs(a);
            let dEnd = face === "F" ? RF.dzEnd(other) : RF.dxEnd(other);
            dEnd = Math.min(dEnd, face === "F" ? RF.dzMax : RF.dxMax);
            const d = -RF.O + (dEnd + RF.O) * (opts.ease ? Math.pow(t, 1.15) : t);
            rowP.push(RF.pt(face, s, a, d, 0));
            rowU.push([a / stepA, (d + RF.O) / (2 * TILE.pitch)]);
            rowS.push(RF.pt(face, s, a, Math.max(-RF.O + 0.02, Math.min(d, opts.soffitEnd)), -opts.soffit)); rowSU.push([0, 0]);
          }
          Pg.push(rowP); Ug.push(rowU); Sg.push(rowS); SUg.push(rowSU);
        }
        const out = face === "F" ? V3(0, 0, s) : V3(s, 0, 0);
        gridMesh(mTile, Pg, Ug, false, V3(0, 1, 0));
        gridMesh(M.soffit, Sg, SUg, false, V3(0, -1, 0));
        const top = Pg[0], fas = [top.map((p) => [p[0], p[1] - 0.01, p[2]]), top.map((p) => [p[0], p[1] - opts.soffit - 0.03, p[2]])];
        gridMesh(M.soffit, fas, fas.map((r) => r.map(() => [0, 0])), false, out);
        }
        for (let a = -half + stepA / 2; a < half - stepA / 3; a += stepA) rows.push({ face, s, a });
      }
      return rows;
    }
    function tilesOn(RF, rows, opts) {
      const b = bat(M.glaze, true); const r0 = TILE.r, segs = TILE.segs;
      const gt = [], ds = [];
      for (const row of rows) {
        const other = (row.face === "F" ? RF.hx : RF.hz) - Math.abs(row.a);
        let dEnd = row.face === "F" ? RF.dzEnd(other) : RF.dxEnd(other);
        dEnd = Math.min(dEnd, row.face === "F" ? RF.dzMax : RF.dxMax);
        const atRidge = dEnd >= (row.face === "F" ? RF.dzMax : RF.dxMax) - 1e-3;
        dEnd -= atRidge ? opts.ridgeInset : opts.hipInset;
        if (dEnd < -RF.O + 0.3) continue;
        const pts = []; const L = dEnd + RF.O; const n = Math.max(3, Math.ceil(L / TILE.len));
        for (let i = 0; i <= n; i++) { const d = -RF.O + 0.03 + (L - 0.03) * (i / n); const p = RF.pt(row.face, row.s, row.a, d, 0.02); pts.push(V3(p[0], p[1], p[2])); }
        for (let i = 0; i < pts.length - 1; i++) {
          const A = pts[i], B = pts[i + 1]; const Tn = B.clone().sub(A).normalize();
          const side = row.face === "F" ? V3(1, 0, 0) : V3(0, 0, 1);
          const up = new THREE.Vector3().crossVectors(Tn, side).normalize(); if (up.y < 0) up.negate();
          const S2 = new THREE.Vector3().crossVectors(up, Tn).normalize();
          for (let q = 0; q < segs; q++) {
            const a1 = Math.PI * q / segs, a2 = Math.PI * (q + 1) / segs;
            const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2);
            const rA = r0, rB = r0 * 0.93;
            const qq = (C, r, c, sn) => C.clone().addScaledVector(S2, c * r).addScaledVector(up, sn * r);
            const p1 = qq(A, rA, c1, s1), p2 = qq(A, rA, c2, s2), p3 = qq(B, rB, c1, s1), p4 = qq(B, rB, c2, s2);
            const nn1 = S2.clone().multiplyScalar(c1).addScaledVector(up, s1), nn2 = S2.clone().multiplyScalar(c2).addScaledVector(up, s2);
            for (const [pp, nn] of [[p1, nn1], [p3, nn1], [p2, nn2], [p2, nn2], [p3, nn1], [p4, nn2]]) { b.P.push(pp.x, pp.y, pp.z); b.N.push(nn.x, nn.y, nn.z); b.U.push(0, 0); }
          }
        }
        const A = pts[0], B = pts[1]; const Tn = A.clone().sub(B).normalize();
        const X = row.face === "F" ? V3(1, 0, 0) : V3(0, 0, 1); const Yv = new THREE.Vector3().crossVectors(Tn, X).normalize(); if (Yv.y < 0) Yv.negate();
        const Xv = new THREE.Vector3().crossVectors(Yv, Tn).normalize();
        gt.push(basisM(A.clone().addScaledVector(Tn, 0.02), Xv, Yv, Tn));
        const pd = RF.pt(row.face, row.s, row.a - TILE.pitch / 2, -RF.O + 0.02, -0.02);
        ds.push(basisM(V3(pd[0], pd[1], pd[2]).addScaledVector(Tn, 0.03), Xv, Yv, Tn));
      }
      const sc = r0 / 0.072;
      const gtG = new THREE.CylinderGeometry(r0 + 0.01, r0 + 0.01, 0.05, 6, 1, false, -Math.PI / 2, Math.PI); gtG.rotateX(Math.PI / 2);
      const dsS = new THREE.Shape(); dsS.moveTo(-0.14 * sc, 0); dsS.lineTo(0.14 * sc, 0); dsS.quadraticCurveTo(0.12 * sc, -0.08 * sc, 0.0, -0.13 * sc); dsS.quadraticCurveTo(-0.12 * sc, -0.08 * sc, -0.14 * sc, 0);
      const dsG = new THREE.ExtrudeGeometry(dsS, { depth: 0.03, bevelEnabled: false });
      inst(gtG, M.glaze, gt, {}); inst(dsG, M.glaze, ds, {});
    }
    // ---------- ridge profiles (正脊 / 垂脊), hips, beasts ----------
    const zjProf = [[-0.26, -0.05], [0.26, -0.05], [0.26, 0.10], [0.22, 0.16], [0.22, 0.24], [0.19, 0.26], [0.19, 0.74], [0.23, 0.78], [0.23, 0.86], [0.0, 0.93], [-0.23, 0.86], [-0.23, 0.78], [-0.19, 0.74], [-0.19, 0.26], [-0.22, 0.24], [-0.22, 0.16], [-0.26, 0.10]];
    const cjProf = [[-0.2, -0.06], [0.2, -0.06], [0.2, 0.08], [0.16, 0.12], [0.16, 0.40], [0.18, 0.43], [0.0, 0.50], [-0.18, 0.43], [-0.16, 0.40], [-0.16, 0.12], [-0.2, 0.08]];
    const cjLow = cjProf.map(([x, y]) => [x * 0.85, y * 0.6]);
    function mainRidge(x0, x1, y, z, scale) {
      const path = []; for (let i = 0; i <= 2; i++) path.push([x0 + (x1 - x0) * (i / 2), y - 0.02, z]);
      sweep(M.glaze, path, zjProf.map(([a, b2]) => [a * scale, b2 * scale]).reverse(), false, 1, true);
    }
    function hipPath(RF, sx, sz, n, upto, from) {
      const out = []; const d0 = from != null ? from : RF.dxMax;
      for (let i = 0; i <= n; i++) {
        const dx = d0 - (d0 + RF.O - (upto || 0)) * (i / n);
        const dz = RF.dzEnd(Math.min(dx, RF.dxMax - 1e-4));
        const p = RF.pt("F", sz, sx * (RF.hx - dx), dz, 0);
        out.push([p[0], p[1], p[2], dx]);
      }
      return out;
    }
    const beasts = { xianren: [], long: [], feng: [], shizi: [], tianma: [], haima: [], suanni: [], yayu: [], xiezhi: [], douniu: [], hangshi: [], chuishou: [], taoshou: [] };
    const SEQ = ["long", "feng", "shizi", "tianma", "haima", "suanni", "yayu", "xiezhi", "douniu", "hangshi"];   // fixed order after the 仙人
    function placeB(list, p, d, s, lift) {
      const Z = d.clone(); const Yv = V3(0, 1, 0); const X = new THREE.Vector3().crossVectors(Yv, Z).normalize();
      list.push(basisM(V3(p[0], p[1] + lift, p[2]), X, Yv, Z, V3(s, s, s)));
    }
    // hips of a roof; nBeasts 走兽 after the 仙人; lowSplitDx: inward distance of the 垂兽 / 戗兽 (split hi / lo profile)
    function hips(RF, nBeasts, scale, lowSplitDx, opts) {
      opts = opts || {};
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const path = hipPath(RF, sx, sz, opts.n || 44, 0.15, opts.from);
        const hi = path.filter((p) => p[3] >= lowSplitDx).map((p) => p.slice(0, 3));
        const lo = path.filter((p) => p[3] <= lowSplitDx + 0.05).map((p) => p.slice(0, 3));
        if (hi.length > 1) sweep(M.glaze, hi, cjProf.map(([x, y]) => [x * scale, y * scale]).reverse(), false, 1, true);
        if (lo.length > 1) sweep(M.glaze, lo, cjLow.map(([x, y]) => [x * scale, y * scale]).reverse(), false, 1, true);
        const dirOut = (i, arr) => { const a = arr[Math.max(0, i - 1)], b2 = arr[Math.min(arr.length - 1, i + 1)]; return V3(b2[0] - a[0], 0, b2[2] - a[2]).normalize(); };
        if (lo.length > 2) {
          placeB(beasts.chuishou, lo[0], dirOut(0, lo), scale, 0.30 * scale);
          const m = lo.length - 1;
          const span = opts.beastSpan || 0.8;
          for (let k2 = 0; k2 <= nBeasts; k2++) {
            const kind = k2 === 0 ? "xianren" : SEQ[k2 - 1];
            const ii = Math.min(m - 1, Math.round((0.12 + span * (k2 / (nBeasts + 0.4))) * m));
            placeB(beasts[kind], lo[m - ii], dirOut(m - ii, lo), scale * (opts.beastScale || 0.9), 0.18 * scale);
          }
          const tip = lo[m]; placeB(beasts.taoshou, [tip[0], tip[1] - 0.45 * scale, tip[2]], dirOut(m, lo), scale * 0.9, 0);
        }
      }
    }
    function sil(pts, thick, bevel) {
      const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: bevel || thick * 0.2, bevelSize: bevel || thick * 0.2, bevelSegments: 2, curveSegments: 4 });
      g.translate(0, 0, -thick / 2); g.rotateY(-Math.PI / 2);
      return g;
    }
    const wenPts = [[0.55, 0], [-0.75, 0], [-0.78, 0.35], [-0.70, 0.6], [-0.82, 0.9], [-0.72, 1.2], [-0.62, 1.45], [-0.58, 1.75], [-0.45, 1.98], [-0.2, 2.08], [0.05, 2.0], [0.15, 1.82], [0.05, 1.70], [-0.1, 1.72], [-0.18, 1.62], [-0.08, 1.50], [0.18, 1.45], [0.35, 1.30], [0.55, 1.15], [0.62, 0.98], [0.45, 0.92], [0.30, 0.85], [0.42, 0.70], [0.52, 0.55], [0.48, 0.35], [0.6, 0.15]];
    const wens = [];
    // 正吻 of height h (published for 太和殿 3.40 m) at the ridge ends, mouth on the ridge
    function wen(x, y, z, sx, h) { const s = h / 2.08; const m = new THREE.Matrix4().makeRotationY(sx > 0 ? -Math.PI / 2 : Math.PI / 2); m.scale(V3(s, s, s)); m.setPosition(x, y + 0.05, z); wens.push(m); }
    const S_ = (pts, sc) => pts.map(([x, y]) => [x * sc, y * sc]);
    const SIL = {
      xianren: S_([[-0.5, 0], [0.55, 0], [0.62, 0.18], [0.78, 0.32], [0.62, 0.36], [0.45, 0.3], [0.32, 0.45], [0.18, 0.5], [0.22, 0.85], [0.12, 1.02], [0.16, 1.1], [-0.12, 1.1], [-0.08, 1.02], [-0.18, 0.85], [-0.12, 0.5], [-0.4, 0.42], [-0.62, 0.55], [-0.56, 0.3]], 0.36),
      long: S_([[-0.45, 0], [0.4, 0], [0.42, 0.3], [0.62, 0.56], [0.78, 0.6], [0.62, 0.74], [0.42, 0.95], [0.32, 1.12], [0.2, 0.96], [0.1, 0.9], [-0.05, 0.55], [-0.3, 0.5], [-0.42, 0.75], [-0.55, 0.45]], 0.32),
      feng: S_([[-0.4, 0], [0.4, 0], [0.4, 0.35], [0.55, 0.7], [0.72, 0.78], [0.55, 0.86], [0.38, 1.0], [0.25, 0.8], [0.05, 0.62], [-0.3, 0.68], [-0.62, 0.95], [-0.5, 0.55], [-0.45, 0.3]], 0.32),
      shizi: S_([[-0.45, 0], [0.42, 0], [0.42, 0.3], [0.6, 0.55], [0.68, 0.72], [0.55, 0.92], [0.42, 1.0], [0.25, 0.96], [0.12, 0.8], [-0.05, 0.55], [-0.38, 0.52], [-0.5, 0.7], [-0.52, 0.42]], 0.32),
      tianma: S_([[-0.45, 0], [0.4, 0], [0.4, 0.32], [0.58, 0.62], [0.74, 0.7], [0.62, 0.86], [0.46, 0.98], [0.3, 1.05], [0.24, 0.88], [0.1, 0.72], [-0.1, 0.78], [-0.38, 0.95], [-0.3, 0.6], [-0.5, 0.45]], 0.32),
      haima: S_([[-0.45, 0], [0.4, 0], [0.42, 0.34], [0.6, 0.6], [0.8, 0.66], [0.64, 0.82], [0.44, 0.96], [0.3, 0.92], [0.12, 0.72], [-0.2, 0.58], [-0.42, 0.62], [-0.55, 0.4]], 0.32),
      suanni: S_([[-0.45, 0], [0.42, 0], [0.44, 0.3], [0.6, 0.5], [0.66, 0.7], [0.5, 0.9], [0.3, 0.96], [0.36, 1.08], [0.18, 1.0], [0.08, 0.78], [-0.1, 0.56], [-0.42, 0.5], [-0.58, 0.68], [-0.52, 0.38]], 0.32),
      yayu: S_([[-0.45, 0], [0.4, 0], [0.45, 0.28], [0.62, 0.5], [0.74, 0.56], [0.56, 0.72], [0.36, 0.86], [0.2, 0.78], [0.0, 0.6], [-0.3, 0.62], [-0.52, 0.9], [-0.62, 0.62], [-0.45, 0.45], [-0.6, 0.3]], 0.32),
      // 獬豸 (single horn), 斗牛 (horned, fish tail), 行什 (winged monkey-like figure, upright, holding a 金刚杵) — 太和殿 only
      xiezhi: S_([[-0.45, 0], [0.42, 0], [0.44, 0.32], [0.6, 0.56], [0.7, 0.72], [0.58, 0.86], [0.66, 1.18], [0.5, 0.92], [0.3, 0.96], [0.14, 0.78], [-0.1, 0.56], [-0.42, 0.52], [-0.56, 0.4]], 0.32),
      douniu: S_([[-0.45, 0], [0.42, 0], [0.42, 0.3], [0.6, 0.52], [0.7, 0.7], [0.62, 0.96], [0.52, 0.8], [0.38, 1.02], [0.34, 0.82], [0.12, 0.74], [-0.15, 0.56], [-0.4, 0.62], [-0.62, 0.86], [-0.6, 0.5], [-0.5, 0.36]], 0.32),
      hangshi: S_([[-0.32, 0], [0.32, 0], [0.3, 0.3], [0.42, 0.5], [0.62, 0.62], [0.44, 0.66], [0.3, 0.78], [0.22, 1.04], [0.1, 1.18], [-0.1, 1.18], [-0.22, 1.04], [-0.3, 0.78], [-0.5, 0.86], [-0.68, 0.62], [-0.4, 0.5], [-0.3, 0.3]], 0.34),
      chuishou: S_([[-0.5, 0], [0.5, 0], [0.5, 0.25], [0.68, 0.45], [0.72, 0.68], [0.55, 0.9], [0.62, 1.05], [0.42, 1.0], [0.25, 1.1], [0.1, 0.92], [-0.1, 0.7], [-0.5, 0.62]], 0.75),
      taoshou: S_([[-0.3, -0.25], [0.3, -0.3], [0.5, -0.1], [0.55, 0.12], [0.38, 0.3], [0.15, 0.34], [0.1, 0.5], [-0.05, 0.36], [-0.3, 0.3]], 0.55),
    };
    function beastsFlush() {
      for (const k in SIL) {
        const th = k === "chuishou" ? 0.26 : k === "taoshou" ? 0.3 : 0.12;
        inst(sil(SIL[k], th, th * 0.25), M.glaze, beasts[k], { cast: false });
      }
      if (wens.length) {
        const wenG = sil(wenPts, 0.38, 0.05); const jianG = new THREE.BoxGeometry(0.07, 0.6, 0.16); jianG.translate(0, 2.05, -0.45);
        inst(mergeGeos(THREE, [wenG, jianG]), M.glaze, wens, { cast: true, far: true });
      }
    }
    function jiaoliang(RF, w, h) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const a = RF.pt("F", sz, sx * RF.hx, 0, -0.45), b2 = RF.pt("F", sz, sx * RF.Xd, -RF.O + 0.05, -0.32);
        const A = V3(a[0], a[1], a[2]), B = V3(b2[0], b2[1], b2[2]);
        const L = A.distanceTo(B), Z = B.clone().sub(A).normalize(); const Xv = new THREE.Vector3().crossVectors(V3(0, 1, 0), Z).normalize(); const Yv = new THREE.Vector3().crossVectors(Z, Xv);
        const g = new THREE.BoxGeometry(w || 0.28, h || 0.36, L); addGeo(M.rafter, g, basisM(A.clone().lerp(B, 0.5), Xv, Yv, Z), false); g.dispose();
      }
    }
    function rafters(RF, E, dia, pitch, opts) {
      opts = opts || {};
      const yan = [], fei = [], yanH = [], feiH = [];
      for (const face of ["F", "S"]) for (const s of [-1, 1]) {
        const half = face === "F" ? RF.Xd : RF.Zd;
        for (let a = -half + 0.5; a <= half - 0.5 + 1e-6; a += pitch) {
          const v = half - Math.abs(a); if (v < 0.9) continue;
          const w = Math.max(0, 1 - v / RF.c); const fan = w * w * 0.45;
          const shift = Math.sign(a) * fan;
          const seg = (d0, d1, off) => {
            const p0 = RF.pt(face, s, a, d0, off), p1 = RF.pt(face, s, a + shift * (d0 - d1) / RF.O, d1, off);
            return [V3(p0[0], p0[1], p0[2]), V3(p1[0], p1[1], p1[2])];
          };
          const lo = opts.drop || 0.36;
          const yA = seg(0.2, -E.yan, -lo), fA = seg(-E.yan + 0.25, -RF.O + 0.06, -lo * 0.67);
          for (const [list, hl, [A, B]] of [[yan, yanH, yA], [fei, feiH, fA]]) {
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
    Object.assign(K, { TILE, roofFaces, tilesOn, mainRidge, hipPath, hips, beasts, SEQ, placeB, sil, SIL, wen, beastsFlush, jiaoliang, rafters, zjProf, cjProf, cjLow });

    // ---------- flush: merged batches → meshes; near group (small detail) shown within nearDist ----------
    K.flush = function (nearDist) {
      dgFlush(); beastsFlush();
      for (const b of batches.values()) {
        if (!b.P.length) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(b.P, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(b.N, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(b.U, 2));
        g.computeBoundingSphere();
        const m = new THREE.Mesh(g, b.m); m.name = PFX + "_" + b.m.name + (b.near ? "_near" : "");
        m.castShadow = !b.near; m.receiveShadow = true;
        (b.near ? near : group).add(m);
        stats.tris += b.P.length / 9; stats.draws++;
      }
      batches.clear();
      const ND = nearDist || 120;
      const sentinel = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
      sentinel.frustumCulled = false; sentinel.name = PFX + "_lod";
      const wp = new THREE.Vector3();
      sentinel.onBeforeRender = (r, sc, cam) => { near.getWorldPosition(wp); wp.add(K.lodCentre || V3(0, 0, 0)); near.visible = cam.position.distanceTo(wp) < ND; };
      group.add(sentinel);
      stats.tris = Math.round(stats.tris);
      group.userData.stats = stats; group.userData.near = near;
      return group;
    };
    return K;
  };
