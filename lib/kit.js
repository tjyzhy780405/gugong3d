/* v2 kit: assembled by v2/kit/assemble_v2.py from the p19 kit parts (our own code) + v2 patches */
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
      const GE_ = (typeof window !== 'undefined' && window.GGENV) || null;
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U); if (GE_) GE_.inject(sh, kind);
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
      step: mat({ map: tex("stone_step_d.jpg"), normalMap: tex("stone_step_n.jpg", null, false), normalScale: new THREE.Vector2(0.8, 0.8), color: 0xe4dfd2, roughness: 0.74, name: PFX + "_step" }),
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
      tile: mat({ map: tex("banwa_d.jpg"), normalMap: tex("banwa_n.jpg", null, false), color: 0x7f6a4a, roughness: 0.55, envMapIntensity: 0.2, name: PFX + "_banwa", side: THREE.DoubleSide }, "tile"),
      glaze: mat({ color: 0x844f16, normalMap: tex("glaze_n.jpg", null, false), roughness: 0.48, envMapIntensity: 0.2, name: PFX + "_glaze" }, "tile"),
      glazeG: mat({ color: 0x2a6448, roughness: 0.35, name: PFX + "_glaze_g" }),
      soffit: (() => { const m = RED(0x801f15, 0.88, "_soffit"); m.side = THREE.DoubleSide; return m; })(),
      rafter: mat({ color: 0x245a42, roughness: 0.75, name: PFX + "_rafter" }),
      chuantou: mat({ map: tex("chuantou.jpg"), roughness: 0.65, name: PFX + "_chuantou" }),
      dark: mat({ color: 0x15100c, roughness: 0.95, name: PFX + "_dark" }, false),
      iron: mat({ color: 0x3a2f26, roughness: 0.5, metalness: 0.7, name: PFX + "_iron" }),
      jingping: mat({ color: 0xd8d2c2, roughness: 0.6, name: PFX + "_jingping" }),
      doorleaf: mat({ map: tex("taihemen_door_leaf.jpg"), roughness: 0.75, envMapIntensity: ENV_RED, side: THREE.DoubleSide, name: PFX + "_doorleaf" }, "wall", WRED),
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
        const nn = new THREE.Vector3().crossVectors(t1, t2); nn.userData0 = nn.lengthSq() < 1e-12; if (nn.userData0) nn.set(0, 1, 0); nrm[i].push(nn.normalize());
      } }
      // patch21 (ported): winding from a vote over every non-degenerate vertex
      let vote = 0;
      if (want) for (const row of nrm) for (const n of row) if (!n.userData0) vote += n.dot(want);
      const flip = want ? vote < 0 : false;
      if (flip) for (const row of nrm) for (const n of row) n.negate();
      if (want) for (const row of nrm) for (const n of row) if (n.userData0) n.copy(want).normalize();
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
  // ======================================================================================================================
  // 阁 builder (体仁阁 / 弘义阁): the patch18 assembly, now one parameterised type on the kit. Dimensions: survey of 弘义阁
  // (斗口 7.5 cm, column grid), 1646 台明, 《工程做法》 roof rules — see NOTES.md. S: { key, plaque, page {x, y, z, rot} }.
  const GE = {};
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
  GE.AX = AX; GE.RW = RW; GE.P = P; GE.ZC = ZC;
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
  GE.dims = { BU, HF, DF, DS, RIDGE, HXU, HZU, OU, OL };
  const upF = mono(DF, HF), upS = mono(DS, HF), eU = eaveH(EAVE_U), eL = eaveH(EAVE_L);
  const hUF = (d) => (d < 0 ? eU(d) : upF(d)), hUS = (d) => (d < 0 ? eU(d) : upS(d));
  const hL = (d) => (d < 0 ? eL(d) : EAVE_L.sYan * d * 1.6);      // 腰檐 under the 平座 keeps rising (hidden)
  const ROOF_U = makeRoof({ cz: ZC, hx: HXU, hz: HZU, O: OU, hf: hUF, hs: hUS, y0: P.zxU + P.roofS0, L: 0.78, J: 0.55, c: 6.5, dzMax: DF[4], dxMax: DS[4] });
  const ROOF_L = makeRoof({ cz: ZC, hx: AX[11], hz: RW[0], O: OL, hf: hL, hs: hL, y0: P.yaoS0, L: 0.42, J: 0.35, c: 4.0, dzMax: -P.pzFace + 0.05, dxMax: -P.pzFace + 0.05 });
  GE.ROOF_U = ROOF_U; GE.ROOF_L = ROOF_L;
  KIT.GE = GE;
  KIT.buildGe = function (THREE, S, opt) {
    opt = opt || {};
    const K = KIT.ctx(THREE, Object.assign({ name: S.key, DK, atlas: "caihua_2k.jpg", rects: opt.geRects || KIT.RECTS_GE, plaque: S.plaque,
      weather: { base: S.page.y + 3.7, eaves: [S.page.y + P.yaoS0 - 0.35, S.page.y + P.zxU - 0.2], aoLen: 1.8 } }, opt));
    const { M, V3, box, addGeo, boxUV, gridMesh, sweep, inst, Mx, basisM, paintedBeam, pingban, roofFaces, tilesOn, hips, rafters, near, group } = K;
    const mergeGeos = (T_, g) => K.mergeGeos(g);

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
    const spanKey = (L, i, storey) => {
      // 青绿 alternation by bay index from the 明间 (rule: adjacent bays swap); span length picks the strip
      const near_ = (a) => Math.abs(L - a) < 0.05;
      if (near_(6.419)) return "mA"; if (near_(4.768)) return i % 2 ? "cB" : "cA"; if (near_(3.28)) return "sB";
      if (near_(2.24)) return "suB"; if (near_(8.064)) return "jA"; if (near_(3.216)) return "eB"; if (near_(2.176)) return "euB";
      return "cA";
    };
    function beamRingGe(cols, xs, zs, Ys, depth) {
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
    beamRingGe(colsL, lowerX, lowerZ, { da: P.laoDa, dian: P.laoDian, xiao: P.laoXiao }, 0.42);
    const upperX = []; for (let i = 1; i <= 10; i++) upperX.push(AX[i]);
    const upperZ = [RW[1], RW[2], RW[3], RW[4]].map((z) => z + ZC);
    beamRingGe(colsU, upperX, upperZ, { da: P.upDa, dian: P.upDian, xiao: P.upXiao }, 0.36);
    pingban(lowerX, lowerZ, P.pingL[0], P.pingL[1], 0.52);
    pingban(upperX, upperZ, P.pingU[0], P.pingU[1], 0.44);

    // ================================= 斗拱 (kit: 下檐 单昂三踩, 上檐 重昂五踩) =================================
    K.dgRing({ tiers: ["a"] }, lowerX, lowerZ, P.pingL[1], 0, ZC);
    K.dgRing({ tiers: ["a", "a"] }, upperX, upperZ, P.pingU[1], 0, ZC);

    // ================================= roofs: surfaces, soffits, tiles, ridges =================================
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
    for (const sx of [-1, 1]) K.wen(sx * (RIDGE + 0.1), ridgeY, ZC, sx, 2.08);
    K.jiaoliang(ROOF_U); K.jiaoliang(ROOF_L);
    // ---------- 檐椽 (round) + 飞椽 (square) with painted heads ----------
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
      inst(jg, M.jingping, jl, {});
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

    const grp = K.flush(opt.nearDist || 120);
    grp.position.set(S.page.x, S.page.y, S.page.z); grp.rotation.y = S.page.rot;
    return grp;
  };
  KIT.collidersGe = function (S) {
    const X0 = S.page.x, Z0 = S.page.z, sn = Math.sin(S.page.rot), cs = Math.cos(S.page.rot);
    const { P, AX, RW, ZC } = GE;
    const out = [];
    const L = (x0, y0, z0, x1, y1, z1) => {   // page = R(rot) · local + (X0, Z0): x' = X0 + x cos + z sin, z' = Z0 − x sin + z cos
      const xs = [], zs = []; for (const x of [x0, x1]) for (const z of [z0, z1]) { xs.push(X0 + x * cs + z * sn); zs.push(Z0 - x * sn + z * cs); }
      out.push([+Math.min(...xs).toFixed(3), +y0.toFixed(3), +Math.min(...zs).toFixed(3), +Math.max(...xs).toFixed(3), +y1.toFixed(3), +Math.max(...zs).toFixed(3)]);
    };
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
  // ======================================================================================================================
  // KIT.buildHall: a 殿 from a parameter object (see KIT.SPECS.taihedian / zhonghedian / baohedian).
  // Local frame: column-grid centre at (0, 0), y = 0 on the 三台 top, front = +Z.
  KIT.hallFrame = function (S) {
    const F = {};
    const ax = [0]; for (const b of S.bays) ax.push(ax[ax.length - 1] + b);
    const L = ax[ax.length - 1]; F.AX = ax.map((v) => v - L / 2);
    const rw = [0]; for (const b of S.rows) rw.push(rw[rw.length - 1] + b);
    const D = rw[rw.length - 1]; F.RW = rw.map((v) => D / 2 - v);          // RW[0] = front (+z)
    F.nx = F.AX.length; F.nz = F.RW.length;
    F.yt = S.taiming.h;                                                   // floor (台明 top)
    F.DK = S.DK;
    F.eTop = F.yt + S.colH;                                               // 檐柱 top
    F.pb = 2.5 * S.DK;                                                    // 平板枋 height
    F.zxL = F.eTop + F.pb + (4.2 + 2 * S.lowerSet.tiers.length) * S.DK + 2 * S.DK;   // lower 正心桁 centre
    F.roofS0 = 7.5 * S.DK;
    F.y0L = F.zxL + F.roofS0;
    const kL = S.lowerSet.tiers.length;
    F.EL = { yan: (14 + 3 * kL) * S.DK, fei: 7 * S.DK, sYan: 0.5, sFei: 0.3 };
    F.OL = F.EL.yan + F.EL.fei;
    if (S.double) {
      F.jTop = F.yt + S.jinH;
      const kU = S.upperSet.tiers.length;
      F.zxU = F.jTop + F.pb + (4.2 + 2 * kU) * S.DK + 2 * S.DK;
      F.y0U = F.zxU + F.roofS0;
      F.EU = { yan: (14 + 3 * kU) * S.DK, fei: 7 * S.DK, sYan: 0.5, sFei: 0.3 };
      F.OU = F.EU.yan + F.EU.fei;
      F.lang = S.rows[0];                                                 // 廊 depth = outer bay
    }
    const B = S.beam; F.beamsL = { da: [F.eTop - B.da, F.eTop], dian: [F.eTop - B.da - B.dian, F.eTop - B.da], xiao: [F.eTop - B.da - B.dian - B.xiao, F.eTop - B.da - B.dian] };
    if (S.double) F.beamsU = { da: [F.jTop - B.da, F.jTop], dian: [F.jTop - B.da - B.dian, F.jTop - B.da], xiao: [F.jTop - B.da - B.dian - B.xiao, F.jTop - B.da - B.dian] };
    // main roof: on the 金柱 ring (重檐) or the 檐柱 ring (单檐)
    const R0 = S.roof;
    const ring = S.double ? { hx: F.AX[F.nx - 2], hz: F.RW[1] } : { hx: F.AX[F.nx - 1], hz: F.RW[0] };
    const E = S.double ? F.EU : F.EL, O = S.double ? F.OU : F.OL, y0 = S.double ? F.y0U : F.y0L;
    const pf = juProfile(R0.steps, R0.ju);
    const eave = eaveH(E);
    F.rise = pf.H[pf.H.length - 1];   // (盝顶 overrides below)
    const corner = { L: 0.36 * O * (R0.qiao || 1), J: 0.26 * O, c: 3.1 * O };
    if (R0.type === "wudian") {
      // 推山: side 步架 after the 檐步 each shortened by (1 − tuishan) on the previous
      const sd = [R0.steps[0]]; let f = 1; for (let i = 1; i < R0.steps.length; i++) { f *= R0.tuishan; sd.push(R0.steps[i] * f); }
      const ps = juProfile(sd, R0.ju); ps.f = mono(ps.D, pf.H);   // 推山 shortens the side 步架 only: each 桁 keeps its height
      const hf = (d) => (d < 0 ? eave(d) : pf.f(d)), hs = (d) => (d < 0 ? eave(d) : ps.f(d));
      F.roof = makeRoof(Object.assign({ hx: ring.hx, hz: ring.hz, O, hf, hs, y0, dzMax: pf.D[pf.D.length - 1], dxMax: ps.D[ps.D.length - 1] }, corner));
      F.ridgeHalf = ring.hx - ps.D[ps.D.length - 1];
    } else if (R0.type === "xieshan") {
      const hf = (d) => (d < 0 ? eave(d) : pf.f(d)), hs = (d) => (d < 0 ? eave(d) : E.sYan * d * 1.2);
      F.roof = makeRoof(Object.assign({ hx: ring.hx, hz: ring.hz, O, hf, hs, y0, dzMax: pf.D[pf.D.length - 1], dxMax: R0.shoushan, gable: true }, corner));
      F.ridgeHalf = ring.hx - R0.shoushan;
    } else if (R0.type === "luding") {   // 盝顶 (2026-12-17): four slopes stopping at a flat top (R0.topX / R0.topZ half sizes), 围脊 round it
      const dm = Math.min(ring.hx - R0.topX, ring.hz - R0.topZ), sum = R0.steps.reduce((a, c) => a + c, 0);
      const pl = juProfile(R0.steps.map((v) => (v * dm) / sum), R0.ju), hf = (d) => (d < 0 ? eave(d) : pl.f(Math.min(d, dm)));
      F.roof = makeRoof(Object.assign({ hx: ring.hx, hz: ring.hz, O, hf, hs: hf, y0, dzMax: ring.hz - R0.topZ, dxMax: ring.hx - R0.topX }, corner));
      F.rise = pl.H[pl.H.length - 1]; F.ridgeHalf = 0; F.ludingTop = { hx: R0.topX, hz: R0.topZ };
    } else {   // cuanjian (四角攒尖): square, apex at the centre
      const hf = (d) => (d < 0 ? eave(d) : pf.f(d));
      F.roof = makeRoof(Object.assign({ hx: ring.hx, hz: ring.hz, O, hf, hs: hf, y0, dzMax: ring.hz, dxMax: ring.hx }, corner));
      F.ridgeHalf = 0;
    }
    F.ridgeY = y0 + F.rise;
    if (S.double) {   // lower ring roof (重檐 下檐) from the 檐柱 line up to the 承椽枋 on the 金柱 line
      const ju = S.lowerJu || 0.5, lim = F.lang - 0.3;
      const h = (d) => (d < 0 ? eaveH(F.EL)(d) : ju * d);
      F.roofL = makeRoof({ hx: F.AX[F.nx - 1], hz: F.RW[0], O: F.OL, hf: h, hs: h, y0: F.y0L, L: 0.34 * F.OL, J: 0.24 * F.OL, c: 2.8 * F.OL, dzMax: lim, dxMax: lim });
      F.weijiY = F.y0L + ju * lim;
    }
    return F;
  };

  // 2026-12-16: dressed-stone UVs for 踏跺 (M.step: 1 texture unit = 2 slabs x 2 courses). LOC(p) -> [u across, v outward].
  // tread top: one course per tread, 1.4 m slabs staggered by step; riser: one course per rise; sides (象眼): 0.5 m courses
  KIT.stepUV = function (LOC, alongX, i, v0, tread, yTop, rise) {
    return (p, n) => {
      const q = LOC(p), u = q[0], v = q[1], ny = Math.abs(n.y), nu = alongX ? Math.abs(n.x) : Math.abs(n.z);
      if (ny > 0.5) return [u / 2.8 + (i % 2) * 0.25, 0.5 * (v - v0) / tread + (i % 2) * 0.5];
      if (nu > 0.5) return [v / 2.4, p.y / 1.0];
      return [u / 2.8 + (i % 2) * 0.25, 0.5 * (p.y - (yTop - rise)) / rise + (i % 2) * 0.5];
    };
  };
  KIT.orientConvex = function (pos) {
    let cx = 0, cy = 0, cz = 0; const N = pos.length / 3;
    for (let i = 0; i < pos.length; i += 3) { cx += pos[i] / N; cy += pos[i + 1] / N; cz += pos[i + 2] / N; }
    for (let i = 0; i < pos.length; i += 9) {
      const ax = pos[i], ay = pos[i + 1], az = pos[i + 2], ux = pos[i + 3] - ax, uy = pos[i + 4] - ay, uz = pos[i + 5] - az, vx = pos[i + 6] - ax, vy = pos[i + 7] - ay, vz = pos[i + 8] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (ax + pos[i + 3] + pos[i + 6]) / 3 - cx, my = (ay + pos[i + 4] + pos[i + 7]) / 3 - cy, mz = (az + pos[i + 5] + pos[i + 8]) / 3 - cz;
      if (nx * mx + ny * my + nz * mz < 0) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
    }
    return pos;
  };
  KIT.chuidaiUV = function (LOC, alongX, run, h) {
    const len = Math.hypot(run, h);
    return (p, n) => {
      const q = LOC(p), u = q[0], v = q[1], ny = Math.abs(n.y), nu = alongX ? Math.abs(n.x) : Math.abs(n.z);
      if (nu > 0.5) return [v / 2.4, p.y / 1.0];
      if (ny > 0.3) return [u / 1.1, (1 - v / run) * len / 2.6];
      return [u / 1.1, p.y / 1.0];
    };
  };
  KIT.buildHall = function (THREE, S, opt) {
    opt = opt || {};
    KIT._THREE = THREE;
    const F = KIT.hallFrame(S);
    const pageY = S.page.y;
    const eaves = [pageY + F.zxL - 0.2]; if (S.double) eaves.push(pageY + F.zxU - 0.2);
    const K = KIT.ctx(THREE, Object.assign({ name: S.key, DK: S.DK, atlas: "caihua_halls_2k.jpg", rects: opt.hallRects || KIT.RECTS_HALLS, plaque: S.plaque,
      weather: { base: pageY + F.yt, eaves, aoLen: 2.6 }, tile: S.tile }, opt));
    const { M, V3, box, boxR, addGeo, boxUV, inst, Mx, sweep } = K;
    const { AX, RW, nx, nz, yt } = F;
    const xa = AX[0], xb = AX[nx - 1], zf = RW[0], zb = RW[nz - 1];
    // ================================= 台明 (阶条石 / 陡板 / 土衬, 方砖 / 金砖 floor) =================================
    const TM = S.taiming, thx = TM.hx, thz = TM.hz;
    {
      box(M.marble, -thx - 0.05, 0, -thz - 0.05, thx + 0.05, 0.10, thz + 0.05, false, boxUV(2));          // 土衬
      box(M.marble, -thx, 0.10, -thz, thx, yt - 0.18, thz, false, boxUV(2.4));                            // 陡板
      box(M.marble, -thx - 0.02, yt - 0.18, -thz - 0.02, thx + 0.02, yt - 0.01, thz + 0.02, false, boxUV(2));  // 阶条石
      box(M.floor, -thx + 0.55, yt - 0.03, -thz + 0.55, thx - 0.55, yt + 0.004, thz - 0.55, false, boxUV(3.2));
      for (const [a, b2, c, d] of [[-thx, thx, -thz, -thz + 0.55], [-thx, thx, thz - 0.55, thz], [-thx, -thx + 0.55, -thz, thz], [thx - 0.55, thx, -thz, thz]])
        box(M.marble, a, yt - 0.03, c, b2, yt + 0.004, d, false, boxUV(2));
      // 角柱石 at the four corners
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.marble, sx * thx - 0.3, 0.1, sz * thz - 0.3, sx * thx + 0.02 * sx, yt - 0.18, sz * thz + 0.02 * sz, false, boxUV(1.5));
    }
    // ================================= 踏跺 (垂带踏跺, 御路) from the 台明 down to the 三台 top =================================
    const flights = [];
    for (const st of S.stairs) {
      const n = st.n || Math.max(3, Math.round(yt / 0.155)), rise = yt / n, tread = st.tread || 0.33, run = n * tread;
      // side: S (+z), N (−z), E (+x), W (−x); c: centre along the side; w: width between the 垂带; yulu: 御路 width
      const out = st.side === "S" || st.side === "E" ? 1 : -1, alongX = st.side === "S" || st.side === "N";
      const edge = alongX ? thz : thx;
      const P = (u, v, y) => (alongX ? [st.c + u, y, out * (edge + v)] : [out * (edge + v), y, st.c + u]);
      const bx = (m, u0, u1, v0, v1, y0, y1, uv) => { const p0 = P(u0, v0, y0), p1 = P(u1, v1, y1); box(m, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], false, uv || boxUV(1.5)); };
      const hw = st.w / 2, cw = 0.5;
      const LOC = (p) => alongX ? [p.x - st.c, out * p.z - edge] : [p.z - st.c, out * p.x - edge];
      for (let i = 0; i < n; i++) {   // step i: top at (i+1)·rise, outer edge at (n−1−i)·tread … (n−i)·tread
        const y = (i + 1) * rise, v0 = (n - 1 - i) * tread, v1 = (n - i) * tread + 0.02;
        const uvS = KIT.stepUV(LOC, alongX, i, v0, tread, y, rise);
        if (st.yulu) { bx(M.step, -hw, -st.yulu / 2, v0, v1, 0, y, uvS); bx(M.step, st.yulu / 2, hw, v0, v1, 0, y, uvS); }
        else bx(M.step, -hw, hw, v0, v1, 0, y, uvS);
      }
      if (st.yulu) {   // 御路 slab: sloped plane with the 云龙 / 海水江崖 relief, solid wedge below
        const len = Math.hypot(run, yt), g = new THREE.PlaneGeometry(st.yulu, len, 1, 1);
        const mt = new THREE.Matrix4();
        if (alongX) { mt.makeRotationX(-Math.PI / 2 + out * Math.atan2(yt, run)); if (out < 0) mt.premultiply(new THREE.Matrix4().makeRotationY(Math.PI)); }
        else { mt.makeRotationX(-Math.PI / 2 + Math.atan2(yt, run)); mt.premultiply(new THREE.Matrix4().makeRotationY(out > 0 ? Math.PI / 2 : -Math.PI / 2)); }
        const c = P(0, run / 2, yt / 2 + 0.02); mt.setPosition(c[0], c[1], c[2]);
        addGeo(M.yulu, g, mt, false, (p, nn, u, v) => [u, v * len / st.yulu]); g.dispose();
        bx(M.marble, -st.yulu / 2 + 0.02, st.yulu / 2 - 0.02, 0, run * 0.8, 0, yt * 0.2);
      }
      for (const s of [-1, 1]) {   // 垂带: sloped side stones
        const u0 = s * hw, u1 = s * (hw + cw);
        const A = (u, v, y) => P(u, v, y);
        const vtx = [A(u0, run, 0), A(u1, run, 0), A(u0, 0, yt), A(u1, 0, yt), A(u0, 0, yt + 0.02), A(u1, 0, yt + 0.02), A(u0, run, 0.25), A(u1, run, 0.25)];
        vtx.push(A(u0, 0, 0), A(u1, 0, 0));   // 8, 9: ground at the head (solid prism, 象眼 closed)
        const tri = (a, b2, c) => [vtx[a], vtx[b2], vtx[c]];
        const faces = [tri(6, 7, 4), tri(4, 7, 5), tri(0, 8, 1), tri(1, 8, 9), tri(0, 6, 8), tri(8, 6, 4), tri(8, 4, 2), tri(1, 9, 7), tri(9, 3, 7), tri(7, 3, 5), tri(0, 1, 6), tri(6, 1, 7), tri(8, 2, 9), tri(9, 2, 3)];
        const pos = []; faces.forEach((f) => f.forEach((p) => pos.push(...p))); KIT.orientConvex(pos);
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
        g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
        addGeo(M.step, g, null, false, KIT.chuidaiUV(LOC, alongX, run, yt)); g.dispose();
      }
      flights.push({ st, n, rise, tread, run, out, alongX, edge, hw, cw });
    }
    F.flights = flights;
    // ================================= columns + 柱础 =================================
    const DE = S.colD, DJ = S.jinD || S.colD;
    const ring = (xs, zs) => { const out = []; for (let i = 0; i < xs.length; i++) for (const z of [zs[0], zs[zs.length - 1]]) out.push([xs[i], z]); for (let j = 1; j < zs.length - 1; j++) for (const x of [xs[0], xs[xs.length - 1]]) out.push([x, zs[j]]); return out; };
    const colsE = ring(AX, RW);
    const colsJ = ring(AX.slice(1, nx - 1), RW.slice(1, nz - 1));
    if (S.doorRow != null) { const zr = RW[S.doorRow]; for (const x of AX) if (!colsE.concat(colsJ).some((c) => Math.abs(c[0] - x) < 1e-6 && Math.abs(c[1] - zr) < 1e-6)) colsJ.push([x, zr]); }
    const colGeo = (d, h) => { const g = new THREE.CylinderGeometry(Math.max(0.05, d / 2 - 0.007 * h), d / 2, h, 24, 1, false); g.translate(0, h / 2, 0); return g; };   // 收分 14/1000
    inst(colGeo(DE, S.colH), M.lacquer, colsE.map(([x, z]) => Mx(V3(x, yt, z))), { cast: true, far: true });
    const jinTop = S.double ? F.jTop : F.eTop;
    // 金柱: visible in the 廊 (front, or all round for 中和殿) and, for 重檐, above the lower roof
    inst(colGeo(DJ, jinTop - yt), M.lacquer, colsJ.map(([x, z]) => Mx(V3(x, yt, z))), { cast: true, far: true });
    {
      const gj = (r) => [[0, 0], [r, 0], [r, 0.03], [r * 0.92, 0.08], [r * 0.75, 0.12], [r * 0.69, 0.13], [0, 0.13]].map((q) => new THREE.Vector2(q[0], q[1]));
      for (const [list, d] of [[colsE, DE], [colsJ, DJ]]) {
        const guj = new THREE.LatheGeometry(gj(d * 0.85), 24); const ding = new THREE.BoxGeometry(d * 2, 0.04, d * 2); ding.translate(0, -0.02, 0);
        inst(K.mergeGeos([guj, ding]), M.marble, list.map(([x, z]) => Mx(V3(x, yt + 0.005, z))), { far: true });
      }
    }
    // ================================= 额枋 (金龙和玺), 平板枋, 雀替 =================================
    const keyFn = (L, idx) => K.hallKey(L, idx);
    K.beamRing(AX, RW, F.beamsL, S.beam.depth, keyFn);
    K.pingban(AX, RW, F.eTop, F.eTop + F.pb, S.beam.depth * 1.2);
    if (S.double) {
      const xs = AX.slice(1, nx - 1), zs = RW.slice(1, nz - 1);
      K.beamRing(xs, zs, F.beamsU, S.beam.depth * 0.95, keyFn);
      K.pingban(xs, zs, F.jTop, F.jTop + F.pb, S.beam.depth * 1.1);
    }
    {   // 雀替 under the 小额枋 at each 檐柱, both sides along the eave line
      const ql = S.queti || [1.3, 0.55];
      const qs = new THREE.Shape(); const [qw, qh] = ql;
      qs.moveTo(0, 0); qs.lineTo(qw, 0); qs.quadraticCurveTo(qw * 0.95, -qh * 0.19, qw * 0.86, -qh * 0.24); qs.quadraticCurveTo(qw * 0.68, -qh * 0.29, qw * 0.6, -qh * 0.48);
      qs.quadraticCurveTo(qw * 0.46, -qh * 0.71, qw * 0.31, -qh * 0.71); qs.quadraticCurveTo(qw * 0.16, -qh * 0.76, qw * 0.11, -qh); qs.lineTo(0, -qh); qs.lineTo(0, 0);
      const qg = new THREE.ExtrudeGeometry(qs, { depth: 0.16, bevelEnabled: false, curveSegments: 6 }); qg.translate(0, 0, -0.08);
      const quv = qg.attributes.uv; for (let i = 0; i < quv.count; i++) quv.setXY(i, quv.getX(i) / qw, 1 + quv.getY(i) / qh);
      const yq = F.beamsL.xiao[0], ql2 = [];
      for (const z of [zf, zb]) for (let i = 0; i < nx; i++) for (const sd of [-1, 1]) {
        if ((i === 0 && sd < 0) || (i === nx - 1 && sd > 0)) continue;
        if (z === zb && S.backWall) continue;
        ql2.push(Mx(V3(AX[i], yq, z), sd > 0 ? 0 : Math.PI));
      }
      if (!S.sideWall) for (const x of [xa, xb]) for (let j = 0; j < nz; j++) for (const sd of [-1, 1]) {
        if ((j === 0 && sd < 0) || (j === nz - 1 && sd > 0)) continue;
        ql2.push(Mx(V3(x, yq, RW[j]), sd > 0 ? Math.PI / 2 : -Math.PI / 2));
      }
      inst(qg, M.queti, ql2, {});
    }
    // ================================= 斗拱 =================================
    const hL = K.dgRing(S.lowerSet, AX, RW, F.eTop + F.pb, 0, 0, { cuandang: S.cuandang });
    if (S.double) K.dgRing(S.upperSet, AX.slice(1, nx - 1), RW.slice(1, nz - 1), F.jTop + F.pb, 0, 0, { cuandang: S.cuandang });
    // ================================= walls, 槛墙, dark interior =================================
    const wt = S.wallT || 1.2;      // 太和殿 山墙 / 后檐墙 1.45 m (周乾)
    const wTop = F.beamsL.xiao[0] - 0.02;
    const wUV = boxUV(2.4);
    const wallSeg = (x0, z0, x1, z1, y0, y1) => {   // a wall between two points, centred on the line, with a stone 下碱
      const L = Math.hypot(x1 - x0, z1 - z0), rot = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const jian = S.xiajian || 1.1;
      boxR(M.brick, cx, y0 + jian / 2, cz, L, jian, wt + 0.04, rot, false, boxUV(1.6));
      boxR(M.wall, cx, (y0 + jian + y1) / 2, cz, L, y1 - y0 - jian, wt, rot, false, wUV);
      boxR(M.lacquerD, cx, y1 - 0.04, cz, L, 0.08, wt + 0.06, rot, false);   // 签尖 under the 额枋
    };
    const DOORS = { types: new Map(), bays: [] };   // patch20: opening 隔扇 (S.enter), instanced per leaf shape
    const rearCuts = S.enter && S.backWall ? (S.rearDoors || []).map((rd) => [AX[rd] + 0.3, AX[rd + 1] - 0.3]).sort((p, q) => p[0] - q[0]) : [];
    const rearTop = Math.min(S.bayTop || (yt + S.colH - 0.9), wTop - 0.3);
    if (S.backWall && rearCuts.length) {   // patch20: the 后檐墙 is cut through at the rear door bays, wall over each door
      let x = xa - wt / 2;
      for (const [c0, c1] of rearCuts) { wallSeg(x, zb, c0, zb, yt, wTop); x = c1; }
      wallSeg(x, zb, xb + wt / 2, zb, yt, wTop);
      for (const [c0, c1] of rearCuts) { boxR(M.wall, (c0 + c1) / 2, (rearTop + wTop) / 2, zb, c1 - c0, wTop - rearTop, wt, 0, false, wUV); boxR(M.lacquerD, (c0 + c1) / 2, wTop - 0.04, zb, c1 - c0, 0.08, wt + 0.06, 0, false); }
    } else if (S.backWall) wallSeg(xa - wt / 2, zb, xb + wt / 2, zb, yt, wTop);
    if (S.sideWall) { wallSeg(xa, zb, xa, zf + (S.closeLangEnds ? wt / 2 : -F.lang), yt, wTop); wallSeg(xb, zb, xb, zf + (S.closeLangEnds ? wt / 2 : -F.lang), yt, wTop); }
    // ================================= 槛框 bays: 隔扇 / 槛窗 =================================
    // bay along (pa → pb), facing w = (−dz, dx); y0 floor, yH top of the 槛框 (上槛); kind "door" | "window"
    function bayFrame(pa, pb, y0, yH, kind, nLeaves, o) {
      o = o || {};
      const dx = pb[0] - pa[0], dz = pb[1] - pa[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, rot = Math.atan2(-uz, ux), wx = -uz, wz = ux;
      const at = (u, w) => [pa[0] + ux * u + wx * w, pa[1] + uz * u + wz * w];
      const pnl = (m, u0, u1, v0, v1, w0, w1, isNear) => { const c = at((u0 + u1) / 2, (w0 + w1) / 2); boxR(m, c[0], (v0 + v1) / 2, c[1], u1 - u0, v1 - v0, w1 - w0, rot, isNear); };
      const plane = (m, u0, u1, v0, v1, w, tile, mir) => {
        const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0); const c = at((u0 + u1) / 2, w);
        if (mir) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
        const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition(c[0], (v0 + v1) / 2, c[1]);
        addGeo(m, g, mt, false, tile ? (p, n, u, v) => [u * (u1 - u0) / tile, v * (v1 - v0) / tile] : null); g.dispose();
      };
      const fw = S.frame || 0.14, ft = 0.16;
      const e0 = Math.min(0.3, Math.min(S.colD, S.jinD || S.colD) / 2 - 0.007 * S.colH - 0.025), e1 = L - e0;   // 抱框 tight to the columns
      pnl(M.lacquer, e0, e0 + fw, y0, yH, -ft / 2, ft / 2); pnl(M.lacquer, e1 - fw, e1, y0, yH, -ft / 2, ft / 2);
      pnl(M.lacquer, e0, e1, yH - fw, yH, -ft / 2, ft / 2);                     // 上槛
      const hpH = o.hengpi != null ? o.hengpi : Math.min(1.2, (yH - y0) * 0.16);   // 横披
      const yM = yH - fw - hpH;                                                  // 中槛 top … leaves below
      pnl(M.lacquer, e0, e1, yM - fw, yM, -ft / 2, ft / 2);
      // 横披窗: three panes of the 棂心 between 间柱
      const lm = o.ling || M.sanjiao, tileS = o.lingTile || 0.6;
      { const n3 = 3, w3 = (e1 - e0 - 2 * fw) / n3;
        for (let i = 0; i < n3; i++) { const a = e0 + fw + i * w3; plane(lm, a + 0.05, a + w3 - 0.05, yM + 0.05, yH - fw - 0.05, 0.0, tileS);
          if (i) pnl(M.lacquer, a - 0.04, a + 0.04, yM, yH - fw, -ft / 2, ft / 2); }
      }
      let yb = y0;
      if (kind === "window") {   // 槛墙 + 榻板 + 风槛
        const kh = o.kanqiang || 1.0;
        const c = at(L / 2, -0.15); boxR(M.brick, c[0], y0 + kh / 2, c[1], e1 - e0 - 2 * fw, kh, 0.55, rot, false, boxUV(1.2));
        const c2 = at(L / 2, -0.12); boxR(M.marble, c2[0], y0 + kh + 0.05, c2[1], e1 - e0 - 2 * fw + 0.1, 0.1, 0.65, rot, false, boxUV(2));
        yb = y0 + kh + 0.1; pnl(M.lacquer, e0, e1, yb, yb + fw * 0.8, -ft / 2, ft / 2); yb += fw * 0.8;
      } else { pnl(M.lacquer, e0, e1, y0, y0 + fw * 1.2, -ft / 2, ft / 2); yb = y0 + fw * 1.2; }   // 下槛
      // leaves
      const lw = (e1 - e0 - 2 * fw) / nLeaves, top = yM - fw, H = top - yb, bt = Math.min(0.11, lw * 0.09), lt = 0.09;
      const leaf = (a, b2, mir) => {
        if (o.solid) { a -= 0.015; b2 += 0.015; pnl(M.lacquerD, a, b2, yb - 0.01, top + 0.015, -lt / 2, lt / 2); plane(M.doorleaf, a + 0.01, b2 - 0.01, yb + 0.01, top - 0.01, lt / 2 + 0.006, 0, !!mir); plane(M.doorleaf, a + 0.01, b2 - 0.01, yb + 0.01, top - 0.01, -lt / 2 - 0.006, 0, !!mir); return; }
        pnl(M.lacquer, a, a + bt, yb, top, -lt / 2, lt / 2); pnl(M.lacquer, b2 - bt, b2, yb, top, -lt / 2, lt / 2);   // 边梃
        // 抹头 heights: 五抹 (door): 下绦环 · 裙板 · 中绦环 · 棂心 · 上绦环; 四抹 (door): 裙板 · 绦环 · 棂心; window: 绦环 · 棂心 · 绦环
        let zones;
        if (kind === "window") zones = [["tao", 0.12], ["ling", 0.76], ["tao", 0.12]];
        else if ((o.mo || 5) === 5) zones = [["tao", 0.07], ["qun", 0.24], ["tao", 0.07], ["ling", 0.54], ["tao", 0.08]];
        else zones = [["qun", 0.3], ["tao", 0.08], ["ling", 0.62]];
        let y = yb;
        pnl(M.lacquer, a, b2, y, y + bt, -lt / 2, lt / 2); y += bt;
        const avail = H - bt * (zones.length + 1);
        for (const [z, fr] of zones) {
          const h = avail * fr;
          if (z === "ling") plane(lm, a + bt, b2 - bt, y, y + h, 0.0, tileS);
          else if (z === "qun") { pnl(M.lacquerD, a + bt, b2 - bt, y, y + h, -0.02, 0.02); if (o.qunban !== false) plane(M.qunban, a + bt + 0.03, b2 - bt - 0.03, y + 0.03, y + h - 0.03, 0.025, 0); }
          else { pnl(M.lacquerD, a + bt, b2 - bt, y, y + h, -0.02, 0.02); plane(M.gold, a + bt + 0.06, b2 - bt - 0.06, y + h * 0.45, y + h * 0.55, 0.025, 0); }
          y += h; pnl(M.lacquer, a, b2, y, y + bt, -lt / 2, lt / 2); y += bt;
        }
        // 看叶 / 角叶 (鎏金 铜叶) at the 边梃–抹头 joints, thin gilt plates
        let yy = yb;
        for (const [, fr] of [[0, 0]].concat(zones)) { yy += fr ? avail * fr + bt : bt / 2; for (const u of [a + bt / 2, b2 - bt / 2]) pnl(M.gold, u - bt * 0.9, u + bt * 0.9, yy - bt * 0.95, yy + bt * 0.05, lt / 2, lt / 2 + 0.012, true); }
      };
      if (o.open && kind === "door") {
        // patch20: each leaf on its own hinge (two at the left jamb side, two at the right, like the Hunyuan halls' doors);
        // one geometry per leaf shape in the leaf frame (hinge at the origin, x along the bay, z outward), instanced
        const key = [lw.toFixed(3), yb.toFixed(3), top.toFixed(3), o.mo || 5, o.qunban !== false, !!o.solid].join("|");
        const mkT = (key, mir) => { let T = DOORS.types.get(key);
        if (!T) {
          const a0 = e0 + fw, h0 = at(a0, 0);
          const inv = new THREE.Matrix4().makeRotationY(rot).setPosition(h0[0], 0, h0[1]).invert();
          const got = K.capture(() => leaf(a0, a0 + lw, mir));
          T = { key, lw, parts: [], n: 0, meshes: [] };
          for (const b of got.values()) {
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(b.N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(b.U, 2));
            g.applyMatrix4(inv); T.parts.push({ m: b.m, g });
          }
          DOORS.types.set(key, T);
        }
        return T; };
        const TL = mkT(key, false), TR = o.solid ? mkT(key + "|R", true) : TL;
        const c = at(L / 2, 0);
        const bay = { c, u: [ux, uz], w: [wx, wz], half: L / 2 - e0, y0, top, rot, leaves: [], p: 0, open: false };
        for (let k = 0; k < nLeaves; k++) {
          const a = e0 + fw + k * lw, dir = k < nLeaves / 2 ? 1 : -1;
          const T = dir > 0 ? TL : TR; bay.leaves.push({ T, idx: T.n++, hinge: at(dir > 0 ? a : a + lw, 0), dir, lw });
        }
        DOORS.bays.push(bay);
      } else for (let k = 0; k < nLeaves; k++) leaf(e0 + fw + k * lw, e0 + fw + (k + 1) * lw, k >= nLeaves / 2);
    }
    const fz = S.doorRow != null ? RW[S.doorRow] : S.double ? RW[1] : (S.coreFront != null ? RW[1] : zf);    // the front wall line (金柱 line behind the 廊)
    const bayTop = S.bayTop || (yt + S.colH - 0.9);
    // front (+z) bays on the 金柱 line
    {
      const xs = S.frontCols === "jin" ? AX.slice(1, nx - 1) : AX;
      const nb = xs.length - 1;
      for (let i = 0; i < nb; i++) {
        const kind = S.front[i] || "door";
        if (kind === "wall") { wallSeg(xs[i], fz, xs[i + 1], fz, yt, bayTop + 0.2); continue; }
        bayFrame([xs[i], fz], [xs[i + 1], fz], yt, bayTop, kind, S.leaves || 4, { mo: S.mo, qunban: S.qunbanDragon !== false, solid: !!S.solidDoor, open: !!S.enter });
      }
      // the two 尽间 behind the 廊 ends are closed by wall on the 金柱 line (the 山墙 returns)
      if (S.frontCols === "jin" && S.closeLangEnds) { wallSeg(AX[0] - wt / 2, fz, AX[1], fz, yt, wTop); wallSeg(AX[nx - 2], fz, AX[nx - 1] + wt / 2, fz, yt, wTop); }
      // 走马板 / 垫板 above the 槛框 up to the roof soffit (or the 承椽枋) on the front line
      const yUp = S.double ? F.weijiY - 0.1 : F.y0L - 0.2;
      box(M.board, xs[0], bayTop, fz - 0.1, xs[nb], yUp, fz + 0.1, false);
      // 廊 beams (穿插枋) from each front 檐柱 to its 金柱, painted
      if (fz !== zf) for (let i = 1; i < nx - 1; i++) K.paintedBeam(AX[i], zf, AX[i], fz, F.beamsL.xiao[0] - 0.55, F.beamsL.xiao[0] - 0.05, S.beam.depth * 0.7, K.hallKey(zf - fz, 1) + "_xiao");
    }
    // other sides (中和殿: 4 sides of the core; 太和殿 / 保和殿: rear wall doors)
    for (const sd of S.sides || []) {
      const xs = sd.cols;   // list of [x, z] points along the wall, in order, facing outward
      for (let i = 0; i < xs.length - 1; i++) {
        const kind = sd.bays[i];
        if (kind === "wall") continue;
        bayFrame(xs[i], xs[i + 1], yt, bayTop, kind, S.leaves || 4, { mo: S.mo, qunban: S.qunbanDragon !== false, solid: !!S.solidDoor, kanqiang: sd.kanqiang, open: !!S.enter });
      }
      if (sd.upper) { const a = xs[0], b2 = xs[xs.length - 1], yU = S.double ? F.weijiY - 0.1 : F.y0L - 0.2; box(M.board, Math.min(a[0], b2[0]) - 0.1, bayTop, Math.min(a[1], b2[1]) - 0.1, Math.max(a[0], b2[0]) + 0.1, yU, Math.max(a[1], b2[1]) + 0.1, false); }
    }
    // rear-wall doors cut into the 后檐墙 (太和殿 / 保和殿): doors drawn proud of the wall face
    for (const rd of S.rearDoors || []) {
      const x0 = AX[rd], x1 = AX[rd + 1];
      if (rearCuts.length) bayFrame([x1, zb], [x0, zb], yt, rearTop, "door", S.leaves || 4, { mo: S.mo, qunban: S.qunbanDragon !== false, solid: !!S.solidDoor, open: true });   // patch20: in the wall opening
      else bayFrame([x1, zb - wt / 2 - 0.02], [x0, zb - wt / 2 - 0.02], yt, Math.min(bayTop, wTop - 0.3), "door", S.leaves || 4, { mo: S.mo, qunban: S.qunbanDragon !== false, solid: !!S.solidDoor });
    }
    if (S.enter) {   // patch20: walkable interior — 金砖 floor (the 台明 floor runs through), dark 天花, dark lining above the wall tops, inner columns
      const hc = S.double ? F.y0L - 0.45 : F.y0L - 0.3;
      F.ceil = hc;
      const ZH = S.zjHole, boxH = (m, x0, y0, z0, x1, y1, z1) => {
        if (!ZH) return box(m, x0, y0, z0, x1, y1, z1, false);
        const [hx, hz, hr] = ZH, a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1);
        if (hx - hr <= a || hx + hr >= b || hz - hr <= c || hz + hr >= d) return box(m, x0, y0, z0, x1, y1, z1, false);
        box(m, a, y0, c, b, y1, hz - hr, false); box(m, a, y0, hz + hr, b, y1, d, false);
        box(m, a, y0, hz - hr, hx - hr, y1, hz + hr, false); box(m, hx + hr, y0, hz - hr, b, y1, hz + hr, false);
      };
      if (S.backWall) {
        const xi0 = xa + wt / 2, xi1 = xb - wt / 2, zi0 = zb + wt / 2;
        boxH(M.dark, xi0 - 0.02, hc, zi0 - 0.02, xi1 + 0.02, hc + 0.3, fz - 0.05);                    // 天花
        box(M.dark, xi0 - 0.02, wTop - 0.06, zi0 - 0.02, xi1 + 0.02, hc, zi0 + 0.06, false);                // lining, rear
        box(M.dark, xi0 - 0.02, wTop - 0.06, zi0, xi0 + 0.06, hc, fz, false);                                // lining, 山墙
        box(M.dark, xi1 - 0.06, wTop - 0.06, zi0, xi1 + 0.02, hc, fz, false);
        if (S.closeLangEnds) { box(M.dark, xi0, wTop - 0.06, fz - wt / 2 - 0.06, AX[1] + 0.1, hc, fz - wt / 2 + 0.02, false); box(M.dark, AX[nx - 2] - 0.1, wTop - 0.06, fz - wt / 2 - 0.06, xi1, hc, fz - wt / 2 + 0.02, false); }
        if (S.double) boxH(M.dark, AX[1] + 0.3, F.y0L - 0.45, RW[nz - 2] + 0.3, AX[nx - 2] - 0.3, F.y0U - 0.3, RW[1] - 0.3);   // between the eaves (as before)
      } else boxH(M.dark, AX[1] + 0.1, hc, RW[nz - 2] + 0.1, AX[nx - 2] - 0.1, hc + 0.3, RW[1] - 0.1);
      if (S.innerCols) {
        const ic = []; for (let i = 2; i < nx - 2; i++) for (let j = 2; j < nz - 2; j++) ic.push([AX[i], RW[j]]);
        inst(colGeo(DJ, hc - yt + 0.05), M.lacquer, ic.map(([x, z]) => Mx(V3(x, yt, z))), { cast: true, far: true });
        F.innerCols = ic;
      }
    } else {   // dark interior volume (doors closed; nothing reads through gaps)
      const cx0 = S.double || S.coreFront != null ? AX[1] : xa, cx1 = S.double || S.coreFront != null ? AX[nx - 2] : xb;
      const z0i = S.double || S.coreFront != null ? RW[nz - 2] : zb, z1i = fz;
      if (S.double) {   // below the lower roof: the whole interior; between the eaves: only inside the 金柱 ring
        box(M.dark, xa + 0.4, yt, zb + 0.4, xb - 0.4, F.y0L - 0.4, z1i - 0.25, false);
        box(M.dark, AX[1] + 0.3, F.y0L - 0.45, RW[nz - 2] + 0.3, AX[nx - 2] - 0.3, F.y0U - 0.3, RW[1] - 0.3, false);
      } else box(M.dark, (S.backWall ? xa : cx0) + 0.4, yt, (S.backWall ? zb : z0i) + 0.4, (S.backWall ? xb : cx1) - 0.4, F.y0L - 0.3, z1i - 0.25, false);
    }
    // ================================= roofs =================================
    const RF = F.roof;
    const rows = K.roofFaces(RF, M.tile, { K: 26, soffit: 0.36, soffitEnd: S.double ? 0.5 : F.lang || 3.0, ease: true });
    K.tilesOn(RF, rows, { ridgeInset: 0.35 * S.ridgeScale, hipInset: 0.25 * S.ridgeScale });
    K.rafters(RF, S.double ? F.EU : F.EL, S.rafterD, S.rafterP, { drop: S.roofDrop || 0.42 });
    K.jiaoliang(RF, S.rafterD * 2.6, S.rafterD * 3.2);
    const nb = S.beasts;
    if (S.roof.type === "wudian") {
      K.mainRidge(-F.ridgeHalf, F.ridgeHalf, F.ridgeY, 0, S.ridgeScale);
      K.hips(RF, nb, S.hipScale, 0.0, { beastSpan: 0.78 });
      for (const sx of [-1, 1]) K.wen(sx * (F.ridgeHalf + 0.15 * S.ridgeScale), F.ridgeY, 0, sx, S.wenH);
    } else if (S.roof.type === "xieshan") {
      const xg = F.ridgeHalf;
      K.mainRidge(-xg - 0.2, xg + 0.2, F.ridgeY, 0, S.ridgeScale);
      for (const sx of [-1, 1]) K.wen(sx * (xg + 0.3), F.ridgeY, 0, sx, S.wenH);
      K.hips(RF, nb, S.hipScale, -0.3, { beastSpan: 0.78 });   // 戗脊 with 戗兽 + 走兽
      const dJ = RF.solve(RF.hf, RF.hs(RF.dxMax), -RF.O, RF.dzMax), yB = RF.pt("F", 1, xg, dJ, 0)[1];   // 博脊 level: where the front slope meets the 撒头 top
      for (const sx of [-1, 1]) {
        // 垂脊 down each gable edge, 博缝板 just outside it, 山花 (red, gold 绶带 band) closing the gable, 博脊 at its foot
        for (const sz of [-1, 1]) {
          const path = []; for (let i = 0; i <= 24; i++) { const d = RF.dzMax - (RF.dzMax - dJ) * (i / 24); const p = RF.pt("F", sz, sx * xg, d, 0); path.push([p[0] + sx * 0.12, p[1], p[2]]); }
          sweep(M.glaze, path, K.cjProf.map(([x, y]) => [x * S.hipScale, y * S.hipScale]).reverse(), false, 1, true);
          const bf = path.map((p) => [p[0] + sx * 0.05, p[1] - 0.55, p[2]]);
          sweep(M.lacquer, bf, [[-0.06, -0.45], [0.06, -0.45], [0.06, 0.3], [-0.06, 0.3]], false, 1, true);
        }
        const sh = new THREE.Shape(); const N = 20;
        for (let i = 0; i <= N; i++) { const d = dJ + (RF.dzMax - dJ) * (i / N); const p = RF.pt("F", 1, xg, d, -0.25); i ? sh.lineTo(p[2], p[1]) : sh.moveTo(p[2], p[1]); }
        for (let i = N; i >= 0; i--) { const d = dJ + (RF.dzMax - dJ) * (i / N); const p = RF.pt("F", -1, xg, d, -0.25); sh.lineTo(p[2], p[1]); }
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false, curveSegments: 2 }); g.translate(0, 0, -0.07); g.rotateY(Math.PI / 2);   // (z, y) plane → a thin solid 山花 board
        const mt = new THREE.Matrix4().makeTranslation(sx * (xg - 0.05), 0, 0);
        addGeo(M.board, g, mt, false); g.dispose();
        box(M.gold, sx * (xg - 0.02), yB + 0.5, -0.12, sx * (xg + 0.0), F.ridgeY - 0.8, 0.12, false);   // 绶带 (simplified vertical gold band)
        box(M.glaze, sx * xg - 0.25, yB - 0.1, -RF.hz + dJ + 0.2, sx * xg + 0.25, yB + 0.45, RF.hz - dJ - 0.2, false);   // 博脊
      }
    } else if (S.roof.type === "luding") {   // 盝顶: hips to the top, flat tiled top, 围脊 round it, 宝顶 in the middle
      K.hips(RF, nb, S.hipScale, -0.85 * RF.O / 2.2, { beastSpan: 0.78 });
      const T = F.ludingTop, yT = F.ridgeY, w = 0.32 * S.ridgeScale;
      box(M.tile, -T.hx - 0.3, yT - 0.25, -T.hz - 0.3, T.hx + 0.3, yT + 0.05, T.hz + 0.3, false, boxUV(1.2));
      for (const s of [-1, 1]) {
        box(M.glaze, -T.hx - w, yT - 0.1, s * T.hz - w, T.hx + w, yT + 0.75 * S.ridgeScale, s * T.hz + w, false);
        box(M.glaze, s * T.hx - w, yT - 0.1, -T.hz - w, s * T.hx + w, yT + 0.75 * S.ridgeScale, T.hz + w, false);
      }
      const pts = [[0, 0], [0.9, 0], [0.9, 0.2], [0.7, 0.4], [0.55, 0.7], [0.6, 0.85], [0.3, 1.0], [0, 1.0]].map((q) => new THREE.Vector2(q[0], q[1]));
      const lg = new THREE.LatheGeometry(pts, 24); const sp = new THREE.SphereGeometry(0.6, 24, 16); sp.translate(0, 1.55, 0);
      const bd = S.baoding || 1; const mt = new THREE.Matrix4().makeScale(bd, bd, bd); mt.setPosition(0, yT, 0);
      if (S.baoding !== 0) addGeo(M.gilt, K.mergeGeos([lg, sp]), mt, false);
    } else {
      K.hips(RF, nb, S.hipScale, S.splitDx || 2.2, { beastSpan: 0.7 });
      // 宝顶: 铜胎鎏金, 宝顶座 + 宝珠 (photo-scaled: ball ≈ 1.4 m)
      const pts = [[0, 0], [1.05, 0], [1.05, 0.18], [0.9, 0.26], [0.72, 0.42], [0.62, 0.62], [0.55, 0.85], [0.66, 0.95], [0.66, 1.05], [0.36, 1.12], [0.3, 1.2], [0, 1.2]].map((q) => new THREE.Vector2(q[0], q[1]));
      const lg = new THREE.LatheGeometry(pts, 32); const sp = new THREE.SphereGeometry(0.72, 32, 20); sp.translate(0, 1.85, 0);
      const bd = S.baoding || 1; const mt = new THREE.Matrix4().makeScale(bd, bd, bd); mt.setPosition(0, F.ridgeY - 0.15, 0);
      addGeo(M.gilt, K.mergeGeos([lg, sp]), mt, false);
    }
    if (S.double) {   // lower ring roof + 围脊 + 角脊 beasts
      const RL = F.roofL;
      const rowsL = K.roofFaces(RL, M.tile, { K: 9, soffit: 0.34, soffitEnd: RL.dzMax });
      K.tilesOn(RL, rowsL, { ridgeInset: 0.15, hipInset: 0.22 * S.ridgeScale });
      K.rafters(RL, F.EL, S.rafterD, S.rafterP, { drop: S.roofDrop || 0.42 });
      K.jiaoliang(RL, S.rafterD * 2.6, S.rafterD * 3.2);
      K.hips(RL, nb, S.hipScale * 0.85, -0.85 * F.OL / 2.2, { beastSpan: 0.82 });
      // 围脊: a ridge profile swept round the 金柱 ring where the lower roof meets the 围脊板
      const zw = RW[1] + 0.25, zw2 = RW[nz - 2] - 0.25, xw = AX[1] - 0.25, xw2 = AX[nx - 2] + 0.25, y = F.weijiY - 0.1, sc = 0.9 * S.hipScale;
      for (const [a, b2] of [[[xw - 0.3, zw], [xw2 + 0.3, zw]], [[xw2 + 0.3, zw2], [xw - 0.3, zw2]], [[xw, zw2 - 0.3], [xw, zw + 0.3]], [[xw2, zw + 0.3], [xw2, zw2 - 0.3]]])
        sweep(M.glaze, [[a[0], y, a[1]], [(a[0] + b2[0]) / 2, y, (a[1] + b2[1]) / 2], [b2[0], y, b2[1]]], K.cjProf.map(([x2, y2]) => [x2 * sc * 1.2, y2 * sc * 1.1]).reverse(), false, 1, true);
      // 金柱 between the eaves: red board walls (围脊板 / 走马板) from the 围脊 to the upper 小额枋
      const xs = AX.slice(1, nx - 1), zs = RW.slice(1, nz - 1), y0 = F.weijiY - 0.3, y1 = F.beamsU.xiao[0];
      for (const [a, b2] of [[[xs[0], zs[0]], [xs[xs.length - 1], zs[0]]], [[xs[0], zs[zs.length - 1]], [xs[xs.length - 1], zs[zs.length - 1]]], [[xs[0], zs[0]], [xs[0], zs[zs.length - 1]]], [[xs[xs.length - 1], zs[0]], [xs[xs.length - 1], zs[zs.length - 1]]]]) {
        const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]), rot = Math.atan2(-(b2[1] - a[1]), b2[0] - a[0]);
        boxR(M.board, (a[0] + b2[0]) / 2, (y0 + y1) / 2, (a[1] + b2[1]) / 2, L, y1 - y0, 0.3, rot, false);
      }
    }
    // ================================= 匾额 =================================
    if (S.plaqueAt) {
      const P = S.plaqueAt;   // {y, z, w, h, tilt}
      const g = new THREE.BoxGeometry(P.w, P.h, 0.16); const uv = g.attributes.uv;
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f !== 4) uv.setXY(i, 0.02, 0.02); }
      const mt = new THREE.Matrix4().makeRotationX(-(P.tilt || 0.12)); mt.setPosition(0, P.y, P.z);
      addGeo(M.paibian, g, mt, false); g.dispose();
    }
    const grp = K.flush(opt.nearDist || S.nearDist || 160);
    for (const T of DOORS.types.values()) for (const pt of T.parts) {   // patch20: one InstancedMesh per leaf shape and material
      const im = new THREE.InstancedMesh(pt.g, pt.m, T.n); im.name = S.key + "_leaf_" + pt.m.name;
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;   // r147 culls instanced meshes by the base geometry only
      T.meshes.push(im); grp.add(im); K.stats.draws++; K.stats.tris += pt.g.attributes.position.count / 3 * T.n;
    }
    for (const bay of DOORS.bays) KIT.doorPose(bay, 0);
    grp.userData.doors = DOORS.bays;
    grp.position.set(S.page.x, S.page.y, S.page.z); grp.rotation.y = S.page.rot || 0;
    grp.userData.frame = F;
    return grp;
  };
  // patch20: pose one opening bay: ang 0 = closed, π/2 = open (each free edge swings to −w, into the hall)
  KIT.doorPose = function (bay, ang) {
    const THREE = KIT._THREE, m = KIT._m || (KIT._m = new THREE.Matrix4()), r = KIT._r || (KIT._r = new THREE.Matrix4()), t = KIT._t || (KIT._t = new THREE.Matrix4());
    for (const lf of bay.leaves) {
      m.makeRotationY(bay.rot + lf.dir * ang).setPosition(lf.hinge[0], 0, lf.hinge[1]);
      if (lf.dir < 0) m.multiply(t.makeTranslation(-lf.lw, 0, 0));
      for (const im of lf.T.meshes) { im.setMatrixAt(lf.idx, m); im.instanceMatrix.needsUpdate = true; }
    }
  };
  // patch20: a bay's door colliders in hall-local x/z: closed = across the bay; open = one thin box along each leaf
  KIT.doorBoxes = function (bay, open) {
    const out = [], [ux, uz] = bay.u, [wx, wz] = bay.w, c = bay.c;
    const pt = (u, w) => [c[0] + ux * u + wx * w, c[1] + uz * u + wz * w];
    const bb = (p, q, r) => { const x0 = Math.min(p[0], q[0]) - r, x1 = Math.max(p[0], q[0]) + r, z0 = Math.min(p[1], q[1]) - r, z1 = Math.max(p[1], q[1]) + r; return [x0, bay.y0, z0, x1, bay.top, z1]; };
    if (!open) out.push(bb(pt(-bay.half, 0), pt(bay.half, 0), 0.12));
    else for (const lf of bay.leaves) { const h = lf.hinge; out.push(bb(h, [h[0] - wx * lf.lw, h[1] - wz * lf.lw], 0.06)); }
    return out;
  };
  // colliders in page coordinates for a hall (front 廊 walkable between the 檐柱, doors closed)
  KIT.collidersHall = function (S) {
    const F = KIT.hallFrame(S), out = [], X0 = S.page.x, Y0 = S.page.y, Z0 = S.page.z;
    const L = (x0, y0, z0, x1, y1, z1) => out.push([+(X0 + Math.min(x0, x1)).toFixed(3), +(Y0 + Math.min(y0, y1)).toFixed(3), +(Z0 + Math.min(z0, z1)).toFixed(3),
      +(X0 + Math.max(x0, x1)).toFixed(3), +(Y0 + Math.max(y0, y1)).toFixed(3), +(Z0 + Math.max(z0, z1)).toFixed(3)]);
    const { AX, RW, nx, nz, yt } = F, TM = S.taiming;
    L(-TM.hx, 0, -TM.hz, TM.hx, yt, TM.hz);
    for (const st of S.stairs) {
      const n = st.n || Math.max(3, Math.round(yt / 0.155)), rise = yt / n, tread = st.tread || 0.33;
      const out_ = st.side === "S" || st.side === "E" ? 1 : -1, alongX = st.side === "S" || st.side === "N", edge = alongX ? TM.hz : TM.hx;
      const hw = st.w / 2 + 0.5;
      for (let i = 0; i < n; i++) {
        const y = (i + 1) * rise, v0 = (n - 1 - i) * tread, v1 = (n - i) * tread;
        if (alongX) L(st.c - hw, 0, out_ * (edge + v0), st.c + hw, y, out_ * (edge + v1)); else L(out_ * (edge + v0), 0, st.c - hw, out_ * (edge + v1), y, st.c + hw);
      }
    }
    const top = F.ridgeY + 1;
    const wt = S.wallT || 1.2;
    const fz = S.doorRow != null ? RW[S.doorRow] : S.double || S.coreFront != null ? RW[1] : RW[0];
    if (S.enter) {   // patch20: walls, closed bays and columns only; the door bays are the page's (KIT.doorBoxes)
      const xa = AX[0], xb = AX[nx - 1], zb = RW[nz - 1], hc = F.yt + 20;
      if (S.backWall) {
        const cuts = (S.rearDoors || []).map((rd) => [AX[rd] + 0.3, AX[rd + 1] - 0.3]).sort((p, q) => p[0] - q[0]);
        let x = xa - wt / 2; for (const [c0, c1] of cuts) { L(x, 0, zb - wt / 2, c0, top, zb + wt / 2); x = c1; } L(x, 0, zb - wt / 2, xb + wt / 2, top, zb + wt / 2);
        for (const xw of [xa, xb]) L(xw - wt / 2, 0, zb - wt / 2, xw + wt / 2, top, S.closeLangEnds ? RW[0] + wt / 2 : fz);
        if (S.closeLangEnds) { L(xa - wt / 2, 0, fz - wt / 2, AX[1] + 0.3, top, fz + wt / 2); L(AX[nx - 2] - 0.3, 0, fz - wt / 2, xb + wt / 2, top, fz + wt / 2); }
      }
      const xs = S.frontCols === "jin" ? AX.slice(1, nx - 1) : AX;
      for (let i = 0; i < xs.length - 1; i++) if ((S.front[i] || "door") !== "door") L(xs[i], 0, fz - 0.45, xs[i + 1], top, fz + 0.3);
      for (const sd of S.sides || []) for (let i = 0; i < sd.cols.length - 1; i++) {
        if (sd.bays[i] === "door") continue;
        const a = sd.cols[i], b = sd.cols[i + 1];
        L(Math.min(a[0], b[0]) - 0.35, 0, Math.min(a[1], b[1]) - 0.35, Math.max(a[0], b[0]) + 0.35, top, Math.max(a[1], b[1]) + 0.35);
      }
      const cols = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const ring0 = i === 0 || i === nx - 1 || j === 0 || j === nz - 1, ring1 = !ring0 && (i === 1 || i === nx - 2 || j === 1 || j === nz - 2);
        if (ring0) cols.push([AX[i], RW[j], S.colD]);
        else if (ring1) cols.push([AX[i], RW[j], S.jinD || S.colD]);
        else if (S.innerCols || (S.doorRow != null && j === S.doorRow)) cols.push([AX[i], RW[j], S.jinD || S.colD]);
      }
      for (const [x, z, d] of cols) { const r = d / 2 + 0.05; L(x - r, 0, z - r, x + r, F.yt + 12, z + r); }
      return out;
    }
    if (S.backWall) {   // body from the front wall line back to the 后檐墙 outer face, full width (山墙 outer faces)
      L(AX[0] - wt / 2, 0, RW[nz - 1] - wt / 2, AX[nx - 1] + wt / 2, top, fz + 0.15);
      if (S.sideWall) for (const x of [AX[0], AX[nx - 1]]) L(x - wt / 2, 0, fz, x + wt / 2, top, RW[0] + (S.closeLangEnds ? wt / 2 : -F.lang + 0.2));
    } else {           // 中和殿: closed core, 廊 all round
      L(AX[1] - 0.25, 0, RW[nz - 2] - 0.25, AX[nx - 2] + 0.25, top, RW[1] + 0.25);
    }
    // 檐柱 not inside walls: one box each
    const r = S.colD / 2 + 0.05;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const edgeCol = i === 0 || i === nx - 1 || j === 0 || j === nz - 1; if (!edgeCol) continue;
      const x = AX[i], z = RW[j];
      if (S.backWall && (z <= fz + 0.01)) continue;   // inside / behind the body box
      L(x - r, 0, z - r, x + r, F.eTop + 1, z + r);
    }
    return out;
  };
  KIT.footprintHall = function (S) {
    const TM = S.taiming, run = Math.max(...S.stairs.map((st) => (st.n || Math.max(3, Math.round(TM.h / 0.155))) * (st.tread || 0.33))), m = run + 0.6;
    return [S.page.x - TM.hx - m, S.page.z - TM.hz - m, S.page.x + TM.hx + m, S.page.z + TM.hz + m];
  };
  KIT.RECTS_GE = {"mA_da":[0,0.0,0.56396484375,0.05078125],"mA_dian":[0,0.0517578125,0.56396484375,0.0712890625],"mA_xiao":[0,0.072265625,0.56396484375,0.109375],"cB_da":[0,0.1103515625,0.4189453125,0.1611328125],"cB_dian":[0,0.162109375,0.4189453125,0.181640625],"cB_xiao":[0,0.1826171875,0.4189453125,0.2197265625],"cA_da":[0,0.220703125,0.4189453125,0.271484375],"cA_dian":[0,0.2724609375,0.4189453125,0.2919921875],"cA_xiao":[0,0.29296875,0.4189453125,0.330078125],"sB_da":[0,0.3310546875,0.2880859375,0.3818359375],"sB_dian":[0,0.3828125,0.2880859375,0.40234375],"sB_xiao":[0,0.4033203125,0.2880859375,0.4404296875],"suB_da":[0,0.44140625,0.19677734375,0.4921875],"suB_dian":[0,0.4931640625,0.19677734375,0.5126953125],"suB_xiao":[0,0.513671875,0.19677734375,0.55078125],"jA_da":[0,0.5517578125,0.708984375,0.6025390625],"jA_dian":[0,0.603515625,0.708984375,0.623046875],"jA_xiao":[0,0.6240234375,0.708984375,0.6611328125],"eB_da":[0,0.662109375,0.28271484375,0.712890625],"eB_dian":[0,0.7138671875,0.28271484375,0.7333984375],"eB_xiao":[0,0.734375,0.28271484375,0.771484375],"euB_da":[0,0.7724609375,0.19140625,0.8232421875],"euB_dian":[0,0.82421875,0.19140625,0.84375],"euB_xiao":[0,0.8447265625,0.19140625,0.8818359375],"pingban":[0.78125,0.0,1.0,0.0390625],"fangQ":[0.78125,0.041015625,1.0,0.072265625],"fangL":[0.78125,0.07421875,1.0,0.10546875]};
  KIT.RECTS_HALLS = {"11.18A_da":[0,0.0,0.6005859375,0.04296875],"11.18A_dian":[0,0.0439453125,0.6005859375,0.06005859375],"11.18A_xiao":[0,0.06103515625,0.6005859375,0.09521484375],"8.47A_da":[0,0.09619140625,0.455078125,0.13916015625],"8.47A_dian":[0,0.14013671875,0.455078125,0.15625],"8.47A_xiao":[0,0.1572265625,0.455078125,0.19140625],"7.46B_da":[0,0.1923828125,0.40087890625,0.2353515625],"7.46B_dian":[0,0.236328125,0.40087890625,0.25244140625],"7.46B_xiao":[0,0.25341796875,0.40087890625,0.28759765625],"6.40A_da":[0,0.28857421875,0.34375,0.33154296875],"6.40A_dian":[0,0.33251953125,0.34375,0.3486328125],"6.40A_xiao":[0,0.349609375,0.34375,0.3837890625],"5.55A_da":[0,0.384765625,0.2978515625,0.427734375],"5.55A_dian":[0,0.4287109375,0.2978515625,0.44482421875],"5.55A_xiao":[0,0.44580078125,0.2978515625,0.47998046875],"5.55B_da":[0,0.48095703125,0.2978515625,0.52392578125],"5.55B_dian":[0,0.52490234375,0.2978515625,0.541015625],"5.55B_xiao":[0,0.5419921875,0.2978515625,0.576171875],"4.75A_da":[0,0.5771484375,0.2548828125,0.6201171875],"4.75A_dian":[0,0.62109375,0.2548828125,0.63720703125],"4.75A_xiao":[0,0.63818359375,0.2548828125,0.67236328125],"4.75B_da":[0,0.67333984375,0.2548828125,0.71630859375],"4.75B_dian":[0,0.71728515625,0.2548828125,0.7333984375],"4.75B_xiao":[0,0.734375,0.2548828125,0.7685546875],"3.60B_da":[0,0.76953125,0.193359375,0.8125],"3.60B_dian":[0,0.8134765625,0.193359375,0.82958984375],"3.60B_xiao":[0,0.83056640625,0.193359375,0.86474609375],"3.10B_da":[0,0.86572265625,0.16650390625,0.90869140625],"3.10B_dian":[0,0.90966796875,0.16650390625,0.92578125],"3.10B_xiao":[0,0.9267578125,0.16650390625,0.9609375],"pingban":[0.703125,0.0,0.99609375,0.048828125],"fangQ":[0.703125,0.05078125,0.99609375,0.08984375],"fangL":[0.703125,0.091796875,0.99609375,0.130859375]};
  // ======================================================================================================================
  // building parameter objects. Every figure: source or "est." (estimate) — full table in codehalls/NOTES.md
  KIT.SPECS = {
    tirenge: { type: "ge", key: "tirenge", name: "体仁阁", plaque: "pb_tirenge.jpg", page: { x: 108, y: 0, z: -298.7, rot: -Math.PI / 2 } },
    // 弘义阁: the west twin (体仁阁 was rebuilt in 1783 to 弘义阁's form; the survey is of 弘义阁), facing east; x from the
    // Hunyuan instance's footprint (−126.75 … −89.0, mirror of 体仁阁's 89.25 … 127.0)
    hongyige: { type: "ge", key: "hongyige", name: "弘义阁", plaque: "pb_hongyige.jpg", page: { x: -107.75, y: 0, z: -298.7, rot: Math.PI / 2 } },
    taihedian: {
      type: "hall", key: "taihedian", name: "太和殿", plaque: "pb_taihedian.jpg", page: { x: 0, y: 8.13, z: -406.65, rot: 0 },
      // 柱根 实测: 明间 8.47, 次间 5.55 (四次间 5.56), 梢间 3.62 → 60.13; 进深 11.18 / 7.465 / 3.62 → 33.35 (360kuai summary of the
      // 太和殿 survey; 《太和殿纪事》 26.35 / 17.3 / 11.1 尺 agree)
      bays: [3.62, 5.56, 5.55, 5.55, 5.55, 8.47, 5.55, 5.55, 5.55, 5.56, 3.62], rows: [3.62, 7.465, 11.18, 7.465, 3.62],
      taiming: { hx: 32.0, hz: 18.605, h: 0.96 },          // 台基 64.00 × 37.21 × 0.96 m露明 (周乾, 实测)
      DK: 0.09,                                           // 斗口 0.09 m (周乾)
      colH: 7.36, colD: 0.78, jinH: 12.64, jinD: 1.06,    // 檐柱 二丈三尺 (纪事), 径 0.78; 金柱 三丈九尺五寸 = 12.64, 径 1.06 (周乾)
      double: true,
      lowerSet: { tiers: ["q", "a", "a"] },               // 下檐 单翘重昂七踩 (溜金)
      upperSet: { tiers: ["q", "a", "a", "a"] },          // 上檐 单翘三昂九踩
      beam: { da: 0.80, dian: 0.30, xiao: 0.64, depth: 0.55 },   // 大额枋 高二尺五寸, 小额枋 高二尺 (纪事); 垫板 est.
      // 上檐 measured 步架 3.205 / 2.15 / 2.10 / 1.885 / 1.85 / 1.87 m, 举高 1.54 / 1.23 / 1.45 / 1.35 / 1.64 / 1.95 m; 推山 10 % est.
      roof: { type: "wudian", steps: [3.205, 2.15, 2.10, 1.885, 1.85, 1.87], ju: [0.480, 0.572, 0.690, 0.716, 0.886, 1.043], tuishan: 0.9, qiao: 1.0 },
      lowerJu: 0.5,                                       // 下檐 五举 (est.)
      beasts: 10, wenH: 3.40,                             // 10 走兽 incl. 行什; 大吻 3.40 m (dpm)
      ridgeScale: 1.7, hipScale: 1.35, tile: { r: 0.10, pitch: 0.42, segs: 3, len: 0.80 },   // 二样瓦 (纪事); tile size est.
      rafterD: 0.135, rafterP: 0.30,
      frontCols: "jin", front: ["door", "door", "door", "door", "door", "door", "door", "door", "door"],   // 菱花隔扇 all 9 金柱 bays (photo)
      leaves: 4, mo: 5, bayTop: 6.4,
      backWall: true, sideWall: true, closeLangEnds: true, wallT: 1.45, xiajian: 1.2,   // 山面 / 后檐墙 1.45 m (周乾)
      rearDoors: [4, 5, 6],                               // est.
      enter: true, innerCols: true,                       // patch20: doors open, walkable interior (16 inner 金柱: 72 columns in all)
      stairs: [{ side: "S", c: 0, w: 6.0, yulu: 2.4 }, { side: "S", c: -7.01, w: 3.6 }, { side: "S", c: 7.01, w: 3.6 }, { side: "N", c: 0, w: 5.0 }],   // est.
      plaqueAt: { y: 13.25, z: 13.62, w: 1.85, h: 2.8, tilt: 0.14 }, queti: [1.5, 0.62], nearDist: 190,
    },
    zhonghedian: {
      type: "hall", key: "zhonghedian", name: "中和殿", plaque: "pb_zhonghedian.jpg", page: { x: 0, y: 8.13, z: -464.55, rot: 0 },
      // 连廊五间 宽六丈五尺七寸 (21.02 m) 四面俱同 (清世祖实录); split 廊 3.06 / 次间 4.70 / 明间 5.50 est.
      bays: [3.06, 4.70, 5.50, 4.70, 3.06], rows: [3.06, 4.70, 5.50, 4.70, 3.06],
      taiming: { hx: 12.075, hz: 12.075, h: 1.41 },        // 台明 24.15 m square (secondary sources, ≈ dpm 580 m²); height est.
      DK: 0.08, colH: 5.5, colD: 0.62, jinD: 0.62,         // est. (photo proportions, overall 19 m)
      double: false, lowerSet: { tiers: ["q", "a"] },      // 单翘单昂五踩 est.
      beam: { da: 0.62, dian: 0.24, xiao: 0.50, depth: 0.46 },
      roof: { type: "cuanjian", steps: [2.70, 2.60, 2.60, 2.61], ju: [0.5, 0.65, 0.8, 1.0] },   // est.
      beasts: 7, ridgeScale: 1.1, hipScale: 1.05, splitDx: 2.4, tile: { r: 0.085, pitch: 0.36, segs: 3, len: 0.70 }, rafterD: 0.12, rafterP: 0.27,
      coreFront: true, frontCols: "jin", front: ["door", "door", "door"],     // 正面 三交六椀槅扇门 12 扇 (dpm)
      leaves: 4, mo: 4, enter: true,                       // patch20: doors open, walkable interior
      sides: [   // 东 / 北 / 西: 明间 槅扇门 4 扇, 次间 青砖槛墙 + 琐窗 (dpm)
        { cols: [[7.45, 7.45], [7.45, 2.75], [7.45, -2.75], [7.45, -7.45]], bays: ["window", "door", "window"], kanqiang: 1.0, upper: true },
        { cols: [[7.45, -7.45], [2.75, -7.45], [-2.75, -7.45], [-7.45, -7.45]], bays: ["window", "door", "window"], kanqiang: 1.0, upper: true },
        { cols: [[-7.45, -7.45], [-7.45, -2.75], [-7.45, 2.75], [-7.45, 7.45]], bays: ["window", "door", "window"], kanqiang: 1.0, upper: true },
      ],
      stairs: [{ side: "S", c: 0, w: 5.0, yulu: 2.0 }, { side: "S", c: -7.4, w: 3.0 }, { side: "S", c: 7.4, w: 3.0 },
               { side: "N", c: 0, w: 5.0, yulu: 2.0 }, { side: "N", c: -7.4, w: 3.0 }, { side: "N", c: 7.4, w: 3.0 },
               { side: "E", c: 0, w: 4.0 }, { side: "W", c: 0, w: 4.0 }],   // 南北各三出 东西各一出, 御路 (dpm); widths est.
      plaqueAt: { y: 7.55, z: 11.0, w: 1.15, h: 1.65, tilt: 0.25 }, queti: [1.1, 0.45], baoding: 1.0, nearDist: 140,
    },
    baohedian: {
      type: "hall", key: "baohedian", name: "保和殿", plaque: "pb_baohedian.jpg", page: { x: 0, y: 8.13, z: -529.35, rot: 0 },
      // 连廊九间 长十四丈一尺 宽六丈六尺 (45.12 × 21.12 m, 清世祖实录); bay split est. (廊 3.36, 明间 6.40, others 5.333)
      bays: [3.36, 5.333, 5.333, 5.334, 6.40, 5.334, 5.333, 5.333, 3.36], rows: [3.36, 4.80, 4.80, 4.80, 3.36],
      taiming: { hx: 24.84, hz: 12.485, h: 1.31 },         // 台明 49.68 × 24.97 m (= dpm 1240 m²); height est.
      DK: 0.08, colH: 7.2, colD: 0.66, jinH: 11.5, jinD: 0.8,   // est., heights fitted to 29.5 m (庭院地平 → 屋脊, dpm)
      double: true,
      lowerSet: { tiers: ["a", "a"] },                    // 下檐 重昂五踩 (dpm)
      upperSet: { tiers: ["q", "a", "a"] },               // 上檐 单翘重昂七踩 (dpm)
      beam: { da: 0.70, dian: 0.27, xiao: 0.56, depth: 0.50 },
      roof: { type: "xieshan", steps: [2.0, 1.8, 1.7, 1.7], ju: [0.55, 0.7, 0.85, 1.1], shoushan: 0.6 },   // 收山 一檩径 est.
      lowerJu: 0.5, beasts: 9, wenH: 2.9,                 // 上下檐角 9 小兽 (dpm); 吻 est.
      ridgeScale: 1.35, hipScale: 1.15, tile: { r: 0.09, pitch: 0.38, segs: 3, len: 0.74 }, rafterD: 0.12, rafterP: 0.28,
      frontCols: "jin", front: ["window", "window", "door", "door", "door", "window", "window"], leaves: 4, mo: 5, bayTop: 6.2,   // est.
      backWall: true, sideWall: true, closeLangEnds: true, wallT: 1.2, xiajian: 1.1, rearDoors: [3, 4, 5],
      enter: true,                                        // patch20: doors open, walkable interior (减柱造 interior not modelled)
      stairs: [{ side: "S", c: 0, w: 6.0, yulu: 2.6 }, { side: "S", c: -11.5, w: 3.4 }, { side: "S", c: 11.5, w: 3.4 }, { side: "N", c: 0, w: 6.0 }],   // est.
      plaqueAt: { y: 12.35, z: 7.75, w: 1.7, h: 2.5, tilt: 0.14 }, queti: [1.3, 0.55], nearDist: 170,
    },
  };

  KIT.build = function (THREE, key, opt) { const S = KIT.SPECS[key]; return S.type === "ge" ? KIT.buildGe(THREE, S, opt) : KIT.buildHall(THREE, S, opt); };
  KIT.footprint = function (key) { return KIT.footprintHall(KIT.SPECS[key]); };
  KIT.colliders = function (key) { const S = KIT.SPECS[key]; return S.type === "ge" ? KIT.collidersGe(S) : KIT.collidersHall(S); };
  KIT.version = "codehalls-20+b1";   // +b1: B-zone parts (硬山殿 / 琉璃门 / 影壁 / 院墙), hark2 2026-12-17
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
  window.GGKit = KIT;
})();

/* ---- B 区 (hark2, 2026-12-17, append-only): 十字脊屋顶构件 GGKit.crossRidgeRoof — a generic parametric 十字脊歇山 top roof
 * (two 歇山 roofs crossing at right angles over a square plan: 檐口 skirt on four sides, two crossing gable prisms with 山花 on
 * all four sides, 正脊 crossing at a 宝顶, 垂脊 along the rakes, 戗脊 on the skirt hips). Built into an existing kit group in its
 * own frame (+z front, y from the page level), standing on y0 (e.g. a 盝顶 flat top, F.ridgeY). All proportions are parameters:
 *   y0, drum (short 墙身 under the eave, 0 for none), half (墙身 half size), eave (檐出), skirt (rise of the skirt slope),
 *   shoulder (half size where the gables start, ≤ half + eave), gable (rise of the gables above the skirt), ridge (正脊 size),
 *   baoding (宝顶 height, 0 for none), hx / hz (optional unequal halves for an oblong plan). Used by the 角楼 (data/zone-b-outer.js). */
(function () {
  const KIT = window.GGKit; let THREE = null;
  if (!KIT) return;
  function mats(g) {
    const m = {};
    g.traverse((o) => { if (!o.isMesh) return; for (const x of [].concat(o.material)) if (x && x.name) { const k = x.name.split("_").slice(-1)[0]; m[k] = m[k] || x; } });
    m.glaze = m.glaze || new THREE.MeshStandardMaterial({ color: 0x9a6a22, roughness: 0.45, name: "xr_glaze" });
    m.lacquer = m.lacquer || new THREE.MeshStandardMaterial({ color: 0x8e2217, roughness: 0.8, name: "xr_lacquer" });
    m.caihua = m.caihua || m.lacquer;
    m.gilt = m.gilt || new THREE.MeshStandardMaterial({ color: 0xd2a24a, roughness: 0.28, metalness: 0.85, name: "xr_gilt" });
    m.dark = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.95, name: "xr_dark" });
    return m;
  }
  function mesh(g, pos, mat, uvScale) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const uv = []; const n = geo.attributes.normal;
    for (let i = 0; i < pos.length / 3; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i)); uv.push((ax > az ? z : x) / uvScale, (Math.abs(n.getY(i)) > 0.9 ? (ax > az ? x : z) : y) / uvScale); }
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const me = new THREE.Mesh(geo, mat); me.castShadow = true; me.receiveShadow = true; me.name = "xr_part"; g.add(me); return me;
  }
  const quad = (P, a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  const tri = (P, a, b, c) => P.push(...a, ...b, ...c);
  function bar(g, mat, a, b, w) {   // a thin box from point a to point b (ridge / rake / hip)
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length();
    const geo = new THREE.BoxGeometry(w, w * 1.15, L); const me = new THREE.Mesh(geo, mat);
    me.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + w * 0.3, (a[2] + b[2]) / 2); me.lookAt(me.position.x + v.x, me.position.y + v.y, me.position.z + v.z);
    me.castShadow = true; me.name = "xr_ridge"; g.add(me); return me;
  }
  KIT.crossRidgeRoof = function (g, o) {
    THREE = window.THREE;
    const M = mats(g), y0 = o.y0, dh = o.drum || 0, hx = o.hx || o.half, hz = o.hz || o.half, ev = o.eave || 1.2;
    const y1 = y0 + dh, ex = hx + ev, ez = hz + ev, sk = o.skirt || 1.0, y2 = y1 + sk;
    const kx = Math.min(o.shoulderX || o.shoulder || hx * 0.85, ex - 0.2), kz = Math.min(o.shoulderZ || o.shoulder || hz * 0.85, ez - 0.2), y3 = y2 + (o.gable || 2.2), rw = o.ridge || 0.32;
    const grp = new THREE.Group(); grp.name = "crossRidgeRoof"; g.add(grp);
    // 墙身 drum with a 彩画 band under the eave
    if (dh > 0) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, dh, hz * 2), M.lacquer); d.position.set(0, y0 + dh / 2, 0); d.castShadow = true; grp.add(d);
      const b = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.1, Math.min(0.5, dh * 0.4), hz * 2 + 0.1), M.caihua); b.position.set(0, y1 - Math.min(0.25, dh * 0.2), 0); grp.add(b);
    }
    // skirt (檐口 on four sides): eave rectangle at y1 up to the shoulder rectangle at y2
    const S = [];
    const E = (sx, sz) => [sx * ex, y1, sz * ez], K = (sx, sz) => [sx * kx, y2, sz * kz];
    quad(S, E(-1, 1), E(1, 1), K(1, 1), K(-1, 1)); quad(S, E(1, -1), E(-1, -1), K(-1, -1), K(1, -1));
    quad(S, E(1, 1), E(1, -1), K(1, -1), K(1, 1)); quad(S, E(-1, -1), E(-1, 1), K(-1, 1), K(-1, -1));
    mesh(grp, S, M.glaze, 1.2);
    const soff = []; quad(soff, E(-1, 1), E(-1, -1), E(1, -1), E(1, 1)); mesh(grp, soff, M.dark, 4);   // soffit
    // the two crossing gable prisms: ridge along x (slopes to ±z) and ridge along z (slopes to ±x), each with its 山花 at both ends
    const G = [], H = [];
    quad(G, [-kx, y2, kz], [kx, y2, kz], [kx, y3, 0], [-kx, y3, 0]); quad(G, [kx, y2, -kz], [-kx, y2, -kz], [-kx, y3, 0], [kx, y3, 0]);
    quad(G, [kx, y2, kz], [kx, y2, -kz], [0, y3, -kz], [0, y3, kz]); quad(G, [-kx, y2, -kz], [-kx, y2, kz], [0, y3, kz], [0, y3, -kz]);
    mesh(grp, G, M.glaze, 1.2);
    const ins = 0.08;   // 山花 set a little inside the rakes
    for (const s of [-1, 1]) {
      tri(H, [s * (kx - ins), y2, -kz + 0.05], [s * (kx - ins), y2, kz - 0.05], [s * (kx - ins), y3 - 0.05, 0]);
      tri(H, [-kx + 0.05, y2, s * (kz - ins)], [kx - 0.05, y2, s * (kz - ins)], [0, y3 - 0.05, s * (kz - ins)]);
    }
    const hm = mesh(grp, H, M.lacquer, 2.0); hm.material = hm.material.clone(); hm.material.side = THREE.DoubleSide;   // 山花: red, as on the 角楼
    // 正脊 ×2 crossing, 垂脊 on the eight rakes, 戗脊 on the four skirt hips
    bar(grp, M.glaze, [-kx - 0.1, y3, 0], [kx + 0.1, y3, 0], rw); bar(grp, M.glaze, [0, y3, -kz - 0.1], [0, y3, kz + 0.1], rw);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      bar(grp, M.glaze, [s * kx, y3, 0], [s * kx, y2, t * kz], rw * 0.75); bar(grp, M.glaze, [0, y3, s * kz], [t * kx, y2, s * kz], rw * 0.75);
      bar(grp, M.glaze, [s * kx, y2, t * kz], [s * (ex + 0.25), y1 + 0.25, t * (ez + 0.25)], rw * 0.7);   // 戗脊, tip lifted (翼角 simplified)
    }
    if (o.baoding !== 0) {   // 鎏金宝顶 at the crossing
      const bh = o.baoding || 1.0;
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.42, bh * 0.4, 12), M.gilt); s1.position.set(0, y3 + rw + bh * 0.2, 0); grp.add(s1);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(bh * 0.32, 14, 10), M.gilt); s2.position.set(0, y3 + rw + bh * 0.62, 0); grp.add(s2);
    }
    return { top: y3 + rw + (o.baoding || 0), eaveY: y1, shoulderY: y2 };
  };
})();
