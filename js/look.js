// 写实化: Canvas-drawn procedural textures (colour, roughness, normal) and their application to the sample buildings (data/look.js)
const THREE = window.THREE;
import { LOOK } from "../data/look.js";
// ---- noise
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s, P) {   // tileable value noise, period P
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const m = (v) => ((v % P) + P) % P;
  const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s), c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x, y, s, P, oct = 5) { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += a * vnoise(x * f, y * f, s + i * 17, P * f); a *= 0.5; f *= 2; } return v / (1 - Math.pow(0.5, oct)); }
const C = (hex) => { const c = new THREE.Color(hex); return [c.r * 255, c.g * 255, c.b * 255]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function canvas(N) { const c = document.createElement("canvas"); c.width = c.height = N; return c; }
// draw colour + height + roughness arrays with f(u, v) → [rgb, height 0..1, rough 0..1]; returns three canvases
function paint(N, f) {
  const cc = canvas(N), rc = canvas(N), nc = canvas(N), H = new Float32Array(N * N);
  const ci = cc.getContext("2d").createImageData(N, N), ri = rc.getContext("2d").createImageData(N, N), ni = nc.getContext("2d").createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [rgb, h, r] = f(x / N, y / N), i = y * N + x, k = i * 4;
    ci.data[k] = rgb[0]; ci.data[k + 1] = rgb[1]; ci.data[k + 2] = rgb[2]; ci.data[k + 3] = 255;
    const rr = Math.max(0, Math.min(255, r * 255)); ri.data[k] = ri.data[k + 1] = ri.data[k + 2] = rr; ri.data[k + 3] = 255;   // roughness reads G
    H[i] = h;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {   // normal from the height (tileable wrap)
    const i = y * N + x, k = i * 4, l = H[y * N + ((x + N - 1) % N)], r = H[y * N + ((x + 1) % N)], u = H[((y + N - 1) % N) * N + x], d = H[((y + 1) % N) * N + x];
    let nx = (l - r) * 4, ny = (u - d) * 4, nz = 1; const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
    ni.data[k] = (nx * 0.5 + 0.5) * 255; ni.data[k + 1] = (ny * 0.5 + 0.5) * 255; ni.data[k + 2] = (nz * 0.5 + 0.5) * 255; ni.data[k + 3] = 255;
  }
  cc.getContext("2d").putImageData(ci, 0, 0); rc.getContext("2d").putImageData(ri, 0, 0); nc.getContext("2d").putImageData(ni, 0, 0);
  return { color: cc, rough: rc, normal: nc };
}
const G = {
  glaze(N, L) {
    const B = C(L.base), Li = C(L.light), D = C(L.dark), Dt = C(L.dirt);
    return paint(N, (u, v) => {
      const n = fbm(u * 6, v * 6, 3, 6), m = fbm(u * 24, v * 24, 5, 24, 3), streak = fbm(u * 40, v * 3, 9, 40, 3);
      let c = n > 0.5 ? mix(B, Li, (n - 0.5) * 1.6) : mix(D, B, n * 2);
      c = mix(c, Dt, L.dirtAmt * Math.max(0, streak - 0.45) * 2.2 * (0.4 + 0.6 * v));
      c = mix(c, [255, 240, 200], Math.max(0, m - 0.82) * 1.2);   // glints
      const r = L.roughness + L.roughVar * Math.max(0, streak - 0.4) * 1.6;
      return [c, 0.6 * n + 0.4 * m, r];
    });
  },
  banwa(N, L) {
    const B = C(L.base), J = C(L.joint);
    return paint(N, (u, v) => {
      const row = v * L.rows, fr = row - Math.floor(row), seam = Math.min(fr, 1 - fr), n = fbm(u * 8, v * 8, 4, 8);
      const j = seam < 0.04 ? 1 - seam / 0.04 : 0;
      let c = mix(mix(B, [B[0] * 0.75, B[1] * 0.72, B[2] * 0.7], n), J, j * 0.8);
      return [c, (1 - j) * (0.7 + 0.3 * Math.sin(fr * Math.PI)) * (0.9 + 0.1 * n), L.roughness + L.roughVar * (j + n * 0.4)];
    });
  },
  wall(N, L) {
    const B = C(L.base), Li = C(L.light), D = C(L.dark);
    return paint(N, (u, v) => {
      const n = fbm(u * 5, v * 5, 21, 5), f = fbm(u * 30, v * 30, 23, 30, 3), s = fbm(u * 60, v * 2, 27, 60, 3);
      let c = n > 0.5 ? mix(B, Li, (n - 0.5) * 1.2) : mix(D, B, 0.4 + n * 1.2);
      c = mix(c, D, L.streak * Math.max(0, s - 0.5) * 2.5);
      c = mix(c, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8], f * 0.5);
      const fl = fbm(u * 14, v * 14, 29, 14, 4), flake = fl > 0.68 ? Math.min(1, (fl - 0.68) * 8) : 0;   // 斑驳: plaster showing through
      c = mix(c, [196, 150, 120], flake * L.flake * 2.2);
      return [c, 0.35 * n + 0.45 * f - 0.35 * flake, L.roughness + L.roughVar * f];
    });
  },
  lacquer(N, L) {
    const B = C(L.base), Li = C(L.light), D = C(L.dark), K = C(L.crack);
    return paint(N, (u, v) => {
      const n = fbm(u * 4, v * 4, 51, 4), g = fbm(u * 64, v * 4, 53, 64, 3), w = fbm(u * 9, v * 9, 55, 9, 4);
      const cr = fbm(u * 18 + n, v * 10, 57, 18, 3), crack = Math.max(0, 1 - Math.abs(cr - 0.5) * 40);   // 断纹 lines
      let c = mix(D, B, 0.55 + 0.45 * n); c = mix(c, Li, L.wear * Math.max(0, w - 0.6) * 2.5);
      c = mix(c, [c[0] * 0.88, c[1] * 0.88, c[2] * 0.88], g * 0.5); c = mix(c, K, crack * L.crackAmt);
      return [c, 0.6 - crack * 0.5 + 0.2 * g, L.roughness + L.roughVar * (w + crack)];
    });
  },
  jinzhuan(N, L) {   // 金砖: 4 × 4 dark polished squares per tile, faint mottling, fine joints
    const B = C(L.base), Li = C(L.light), J = C(L.joint);
    return paint(N, (u, v) => {
      const gu = (u * 4) % 1, gv = (v * 4) % 1, e = Math.min(gu, 1 - gu, gv, 1 - gv), cell = Math.floor(u * 4) * 7 + Math.floor(v * 4) * 13;
      const n = fbm(u * 6 + cell * 0.37, v * 6, 61, 6, 4), w = fbm(u * 24, v * 24, 63, 24, 3);
      let c = mix(B, Li, 0.25 + 0.35 * n + 0.1 * ((cell * 0.618) % 1)), h = 0.5 + 0.1 * w, r = L.roughness + L.roughVar * w;
      if (e < 0.006) { c = J; h = 0.2; r = 0.9; }
      return [c, h, r];
    });
  },
  marble(N, L, joints) {
    const B = C(L.base), V = C(L.vein), Gr = C(L.grime), J = C(L.joint);
    return paint(N, (u, v) => {
      const w = fbm(u * 3, v * 3, 41, 3), vein = Math.abs(Math.sin((u * 3 + v * 1.4 + w * 2.6) * Math.PI * 2)), n = fbm(u * 12, v * 12, 43, 12, 4);
      let c = mix(B, V, Math.pow(1 - vein, 10) * 0.7);
      c = mix(c, Gr, L.grimeAmt * Math.max(0, n - 0.5) * 2);
      let h = 0.5 + 0.3 * n, r = L.roughness + L.roughVar * n;
      if (joints) {
        const gu = (u * 2) % 1, gv = (v * 2) % 1, ju = Math.min(gu, 1 - gu), jv = Math.min(gv, 1 - gv), e = Math.min(ju, jv);
        if (e < 0.008) { c = mix(c, J, 0.85); h = 0; r = 0.95; }
        else if (e < 0.02) { h *= 0.8; c = mix(c, Gr, 0.12); }
      }
      return [c, h, r];
    });
  },
};
const cache = {};
function texSet(kind, q) {
  const N = LOOK.texSize[q] || 1024, key = kind + N;
  if (cache[key]) return cache[key];
  const L = kind === "step" ? LOOK.marble : LOOK[kind];
  const p = kind === "step" ? G.marble(N, L, true) : G[kind](N, L, false);
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; t.userData.shared = true; return t; };
  return (cache[key] = { map: mk(p.color, true), roughnessMap: mk(p.rough, false), normalMap: mk(p.normal, false) });
}
// which kit / site material names take which look
const BY_NAME = [[/_lacquer(_d)?$/, "lacquer"], [/_glaze$/, "glaze"], [/_banwa$/, "banwa"], [/_wall$/, "wall"], [/_marble$/, "marble"], [/_step$/, "step"], [/_jinzhuan$/, "jinzhuan"]];
export function applyLook(group, q) {
  const done = new Set(); let n = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || done.has(m) || !m.name) continue;
      const hit = BY_NAME.find(([re]) => re.test(m.name)); if (!hit) continue;
      done.add(m); const kind = hit[1], L = kind === "step" ? LOOK.marble : LOOK[kind], T = texSet(kind, q);
      m.map = T.map; m.roughnessMap = T.roughnessMap; m.normalMap = T.normalMap;
      const ns = LOOK.normalScale[kind === "step" ? "marble" : kind] || 0.5; m.normalScale = new THREE.Vector2(ns, ns);
      m.color.set(0xffffff); m.roughness = 1.0; m.envMapIntensity = L.envMapIntensity; m.userData.look = kind; m.needsUpdate = true; n++;
    }
  });
  return n;
}
export { LOOK };
