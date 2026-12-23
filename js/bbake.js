// hark2 实验 (2026-12-22, 分支 B-hark2-bake): 宫墙 / 宫门 做旧 — 试点 西六宫 (area xiliugong).
// Idea borrowed (no code) from yudiedeng/daguanyuan-new blender/README.md: material = base colour × grey photo (world-space tri-planar)
// × a baked weathering layer × a darkening gain. Their weathering layer is a Cycles bake into vertex colours; our walls are low-poly
// boxes (a 40 m wall face has 4 vertices), so vertex colours cannot carry streaks or a damp line. Instead:
//   · bake (at area load, ~ms, no download): the area's collider ledger is rasterised into a small map (0.25 m texels) —
//     R = height of the top / overhang above each spot (where a wall's coping or a gate's roof is), G = blurred footprint (contact
//     shadow on the ground next to walls), B = gate passage (门洞) mask;
//   · shader (same materials, patched in place — no new draw calls): the map + world-space procedural terms give
//     墙根返潮 (dark damp band with a ragged tide line, a faint salt bloom on it), 竖向雨痕 (streaks hanging from the coping, longest
//     where the noise says), 墙帽下滴水痕 (the drip band right under the coping), 斑驳 (photo + low-frequency patches), 门洞 AO;
//     door leaves get 门钉 contact shadows and 门缝 / frame AO from their face UVs (two extra materials, on meshes that were already
//     separate draws), the studs a darker underside.
// Photo: tex/bk_grey.jpg (512², 3 grey channels: R red_plaster_weathered, G dark_brick_wall, B worn_plaster_wall, all PolyHaven CC0,
// high-passed so each channel averages 1) — see docs/zone-b/bake-hlod.md. ?nobake turns all of this off.
const THREE = window.THREE;
const Q = new URLSearchParams(location.search);
export const BAKE_AREAS = ["xiliugong"];
const RES = 0.25;          // map texel (m)
const HMAX = 20;           // R channel: top height 0..HMAX m

let photo = null, hyP = null, hyB = null;
// hypbr (MIT, github.com/wrong-nebula/hypbr) 512² maps, --weather-preset aged: RG = tangent normal (OpenGL +Y), B = AO.
// bk_hy_plaster.webp ← earthen_clay_plaster (tile 2 m), bk_hy_brick.webp ← gray_thin_brick_veneer (tile 1.3 m ≈ 10 courses, est.)
function hyTex(base, f) { const t = new THREE.TextureLoader().load((base || "tex/") + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.userData = { shared: true }; return t; }
// 补光 (fill): the page lights a vertical red wall in shade with a 0.5 hemisphere only (sun 2.5) — with ACES at 0.65 exposure and an albedo
// whose green / blue are ≈ 0.02 linear, shaded walls go near black. Real walls in shade get sky + light bounced off the sunlit paving
// (≈ 20–30 % of the sun on a vertical face). bkFill = that irradiance, recomputed each frame from the page's sun / hemisphere (updateFill),
// applied only to the patched materials, scaled by the face's view of the ground / sky (vertical ≈ 0.5) and by the hypbr AO.
export const FILL = { bkFill: { value: new THREE.Color(0, 0, 0) }, bkFillSky: { value: new THREE.Color(0, 0, 0) } };
const FK = { sky: +(Q.get("bkfs") || 0.8), ground: +(Q.get("bkfg") || 1.5), hemi: +(Q.get("bkfh") || 1.2),   // tuned by eye 2026-12-22 (tools/bake/t_tune.js)
  alb: new THREE.Color(0.34, 0.31, 0.27) };
let LT = null; const _v = new THREE.Vector3(); window.__bkFK = FK;   // tests tune the fill live
export function updateFill(scene) {
  if (!LT || !LT.sun.parent) { LT = { sun: null, hemi: null }; scene.traverse((o) => { if (o.isDirectionalLight && !LT.sun) LT.sun = o; if (o.isHemisphereLight && !LT.hemi) LT.hemi = o; }); if (!LT.sun) { LT = null; return; } }
  const s = LT.sun, up = Math.max(0, _v.subVectors(s.position, s.target.position).normalize().y), I = s.intensity;
  // ground bounce: sun on the paving × paving albedo; sky: a share of the sun's own strength in the sky colour (cool)
  FILL.bkFill.value.copy(s.color).multiply(FK.alb).multiplyScalar(I * up * FK.ground);
  const hc = LT.hemi ? LT.hemi.color : s.color;
  FILL.bkFillSky.value.copy(hc).multiplyScalar(I * FK.sky * (0.35 + 0.65 * Math.min(1, up * 3)));
  if (LT.hemi) { const k = LT.hemi.intensity * FK.hemi, c = LT.hemi.color, f = FILL.bkFillSky.value; f.r += c.r * k; f.g += c.g * k; f.b += c.b * k; }   // twilight / overcast: the sky dome itself
}
function photoTex(base) {
  if (photo) return photo;
  photo = new THREE.TextureLoader().load((base || "tex/") + "bk_grey.jpg");
  photo.wrapS = photo.wrapT = THREE.RepeatWrapping; photo.anisotropy = 4;   // linear data (factors), not sRGB
  photo.userData = { shared: true };
  return photo;
}

// ---------------------------------------------------------------- bake: collider ledger → RGBA map over the area box
export function bakeMap(world, box, gates) {
  const [x0, z0, x1, z1] = box, W = Math.ceil((x1 - x0) / RES), H = Math.ceil((z1 - z0) / RES);
  const top = new Float32Array(W * H), occ = new Float32Array(W * H), gm = new Float32Array(W * H);
  const seen = new Set(), t0 = performance.now();
  for (const a of world.grid.values()) for (const e of a) {
    if (seen.has(e)) continue; seen.add(e);
    const b = e.b; if (b[3] < x0 || b[0] > x1 || b[5] < z0 || b[2] > z1) continue;
    if (b[4] - b[1] < 0.5 && b[4] < 1.0) continue;   // steps / sills / 台明 are not overhangs
    const i0 = Math.max(0, Math.floor((b[0] - x0) / RES)), i1 = Math.min(W - 1, Math.floor((b[3] - x0) / RES));
    const j0 = Math.max(0, Math.floor((b[2] - z0) / RES)), j1 = Math.min(H - 1, Math.floor((b[5] - z0) / RES));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W + i; if (b[4] > top[k]) top[k] = b[4]; if (b[1] < 0.3 && b[4] > 1.5) occ[k] = 1; }
  }
  for (const g of gates || []) {   // 门洞: opening 2.3 m × wall depth, a little longer than the gate (est.)
    const i0 = Math.max(0, Math.floor((g[0] - 1.25 - x0) / RES)), i1 = Math.min(W - 1, Math.floor((g[0] + 1.25 - x0) / RES));
    const j0 = Math.max(0, Math.floor((g[1] - 1.3 - z0) / RES)), j1 = Math.min(H - 1, Math.floor((g[1] + 1.3 - z0) / RES));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) gm[j * W + i] = 1;
  }
  const dil = maxFilter(top, W, H, 2);          // faces sit on the collider edge: the coping overhang reaches 0.28 m past it
  const ob = blur(blur(occ, W, H, 5), W, H, 5);  // ~1.2 m soft footprint
  const gb = blur(gm, W, H, 3);
  const data = new Uint8Array(W * H * 4);
  for (let k = 0; k < W * H; k++) {
    data[k * 4] = Math.min(255, Math.round((dil[k] / HMAX) * 255));
    data[k * 4 + 1] = Math.min(255, Math.round(ob[k] * 255));
    data[k * 4 + 2] = Math.min(255, Math.round(gb[k] * 255));
    data[k * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return { tex, W, H, box, ms: Math.round(performance.now() - t0), boxes: seen.size };
}
function maxFilter(a, W, H, r) {
  const o = new Float32Array(a.length), t = new Float32Array(a.length);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let m = 0; for (let d = -r; d <= r; d++) { const ii = i + d; if (ii >= 0 && ii < W && a[j * W + ii] > m) m = a[j * W + ii]; } t[j * W + i] = m; }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let m = 0; for (let d = -r; d <= r; d++) { const jj = j + d; if (jj >= 0 && jj < H && t[jj * W + i] > m) m = t[jj * W + i]; } o[j * W + i] = m; }
  return o;
}
function blur(a, W, H, r) {   // box blur, separable
  const t = new Float32Array(a.length), o = new Float32Array(a.length), n = 2 * r + 1;
  for (let j = 0; j < H; j++) { let s = 0; for (let d = -r; d <= r; d++) s += a[j * W + Math.min(W - 1, Math.max(0, d))];
    for (let i = 0; i < W; i++) { t[j * W + i] = s / n; s += a[j * W + Math.min(W - 1, i + r + 1)] - a[j * W + Math.max(0, i - r)]; } }
  for (let i = 0; i < W; i++) { let s = 0; for (let d = -r; d <= r; d++) s += t[Math.min(H - 1, Math.max(0, d)) * W + i];
    for (let j = 0; j < H; j++) { o[j * W + i] = s / n; s += t[Math.min(H - 1, j + r + 1) * W + i] - t[Math.max(0, j - r) * W + i]; } }
  return o;
}

// ---------------------------------------------------------------- shader patch
const GLSL_NOISE = `
  float bkH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bkN(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(bkH(i), bkH(i + vec2(1.0, 0.0)), u.x), mix(bkH(i + vec2(0.0, 1.0)), bkH(i + vec2(1.0, 1.0)), u.x), u.y); }
  float bkF(vec2 p){ return 0.55 * bkN(p) + 0.3 * bkN(p * 2.07 + 13.1) + 0.15 * bkN(p * 4.3 + 7.7); }`;
// kind: wall (红墙 plaster) | brick (下碱) | tile (墙帽 瓦 / 琉璃) | lacquer (门框 / 柱) | ground | leaf (门扇) | stud (门钉)
const KIND_ID = { wall: 0, brick: 1, tile: 2, lacquer: 3, ground: 4, leaf: 5, stud: 6 };
function fragBody(kind) {
  const common = `
    vec3 bkNw = normalize(vBkN); vec3 bkW = vBkW;
    vec2 bkUvM = (bkW.xz - bkMapO) * bkMapS;
    vec4 bkM = (bkUvM.x > 0.0 && bkUvM.x < 1.0 && bkUvM.y > 0.0 && bkUvM.y < 1.0) ? texture2D(bkMap, bkUvM) : vec4(0.0);
    float bkTop = bkM.r * ${HMAX.toFixed(1)}, bkOcc = bkM.g, bkGate = bkM.b;
    vec3 bkA = pow(abs(bkNw), vec3(4.0)); bkA /= (bkA.x + bkA.y + bkA.z);
    vec3 bkTx = texture2D(bkPhoto, bkW.zy * bkPS.x).rgb, bkTz = texture2D(bkPhoto, bkW.xy * bkPS.x).rgb, bkTy = texture2D(bkPhoto, bkW.xz * bkPS.x).rgb;
    vec3 bkP = (bkTx * bkA.x + bkTy * bkA.y + bkTz * bkA.z) * 2.0;   // mean 1 per channel
    vec3 bkTxB = texture2D(bkPhoto, bkW.zy * bkPS.y).rgb, bkTzB = texture2D(bkPhoto, bkW.xy * bkPS.y).rgb;
    float bkBrick = (bkTxB.g * bkA.x + bkTzB.g * bkA.z + bkTy.g * bkA.y) * 2.0;
    float bkVert = 1.0 - smoothstep(0.35, 0.7, abs(bkNw.y));
    vec2 bkTg = normalize(vec2(-bkNw.z, bkNw.x) + 1e-4); float bkU = dot(bkW.xz, bkTg);
    float bkY = bkW.y - bkBase, bkDT = max(bkTop - 0.92 - bkW.y, 0.0);   // collider top = coping top (wall face top + 0.9 m)
    float bkD = length(bkW - cameraPosition), bkHF = 1.0 - smoothstep(18.0, 55.0, bkD), bkNear = 1.0 - smoothstep(6.0, 16.0, bkD);   // fade fine terms with distance (no shimmer)
    vec3 bkC = diffuseColor.rgb; bkFK = ${kind === "ground" ? "0.0" : "1.0"}; bkYg = bkW.y - bkBase;
    vec2 bkTU = vec2(-bkU, bkW.y);   // along T = (n.z, 0, −n.x), B = up (right-handed with the face normal)`;
  const weatherVert = `
    // 竖向雨痕: streaks hanging from the top / overhang, length varies along the wall
    float s1 = bkN(vec2(bkU * 1.7, bkW.y * 0.09)), s2 = mix(0.5, bkN(vec2(bkU * 3.2, bkW.y * 0.2 + bkU * 0.21)), bkHF);   // broader, fewer streaks (6.3/m read as ribbing)
    float sl = 1.4 + 4.2 * bkN(vec2(bkU * 0.9, 4.0));
    float streak = smoothstep(0.42, 0.76, 0.55 * s1 + 0.55 * s2) * exp(-bkDT / sl) * step(0.05, bkTop - 0.3 - bkBase);
    // 墙帽下滴水痕: a dark ragged band right under the coping / roof
    float tongue = 0.22 + 0.8 * bkN(vec2(bkU * 4.1, 2.0)) * bkN(vec2(bkU * 11.0, 5.0));
    float drip = (1.0 - smoothstep(0.02, tongue + 0.05, bkDT)) * step(0.05, bkTop - 0.3 - bkBase);
    // 墙根返潮: damp up to a ragged tide line, a faint salt bloom on it
    float tide = 0.95 + 0.6 * bkF(vec2(bkU * 0.35, 1.7)) + bkHF * (0.2 * bkN(vec2(bkU * 2.6, 5.0)) + 0.08 * bkN(vec2(bkU * 9.0, 3.0)));
    float damp = 1.0 - smoothstep(tide - 0.45, tide + 0.06, bkY);
    float salt = bkNear * exp(-pow((bkY - tide + 0.02) / 0.11, 2.0)) * smoothstep(0.45, 0.8, bkF(vec2(bkU * 1.3, bkY * 2.0 + 9.0)));   // faint, broad, near only
    float mott = bkF(vec2(bkU * 0.35 + bkW.y * 0.05, bkW.y * 0.33));`;
  const dbg = Q.has("bkdebug") ? `
    bkC = vec3(streak, drip, damp) * 0.6 + vec3(salt * 0.4);` : "";   // ?bkdebug: R 雨痕 G 滴水 B 返潮, grey 盐霜
  if (kind === "wall") return common + weatherVert + `
    float flake = smoothstep(0.68, 0.86, bkF(vec2(bkU * 0.55, bkW.y * 0.6))) * smoothstep(0.75, 0.45, bkP.b * 0.5);
    vec4 hy = texture2D(bkHyP, bkTU * 0.5);                                                  // hypbr aged plaster (2 m tile)
    bkNT = (hy.rg * 2.0 - 1.0) * 1.3 * bkVert * mix(0.3, 1.0, bkHF); bkAOx = mix(1.0, hy.b, bkVert);
    bkC *= vec3(1.12, 1.75, 2.1);                                                            // 褪色: sun-faded iron-oxide red (less saturated than new paint)
    bkC *= mix(1.0, bkP.r, 1.0) * (0.78 + 0.44 * mott);
    bkC = mix(bkC, vec3(0.50, 0.27, 0.21) * bkC.r * 1.6, 0.35 * flake * bkVert);          // 斑驳: lighter, pinker under-layer (kept soft: no blotches)
    bkC = mix(bkC, bkC * vec3(0.50, 0.48, 0.50), (0.7 * streak + 0.6 * drip) * bkVert);     // rain streaks / drip band, grey-brown
    bkC = mix(bkC, bkC * vec3(0.55, 0.5, 0.47), 0.62 * damp * bkVert);                   // damp
    bkC += vec3(0.022, 0.02, 0.018) * salt * bkVert;` + dbg;
  if (kind === "brick") return common + weatherVert + `
    vec4 hy = texture2D(bkHyB, bkTU / 1.3);                                                  // hypbr grey brick (1.3 m ≈ 10 courses)
    bkNT = (hy.rg * 2.0 - 1.0) * 1.0 * bkVert * mix(0.25, 1.0, bkHF); bkAOx = mix(1.0, hy.b, bkVert * mix(0.4, 1.0, bkHF));
    bkC *= 1.22;                                                                             // 城砖 is a light grey (the page's 0x7b7a76 reads charcoal)
    bkC *= mix(1.0, clamp(bkBrick, 0.55, 1.4), 0.5) * (0.88 + 0.24 * mott);
    bkC = mix(bkC, bkC * vec3(0.62, 0.62, 0.6), 0.7 * damp * bkVert);
    bkC += vec3(0.015) * salt * bkVert;
    bkC = mix(bkC, bkC * 0.7, 0.35 * streak * bkVert);
    bkC *= 1.0 - 0.6 * smoothstep(0.6, 0.9, bkNw.y) * step(0.4, bkY);   // 下碱 top ledge (3 cm): was a sun-lit sub-pixel strip → dashed line`;
  if (kind === "tile") return common + `
    float m1 = bkF(vec2(bkW.x * 0.6 + bkW.z * 0.4, bkW.z * 0.6 - bkW.x * 0.3)), m2 = bkN(vec2(bkU * 3.0, bkW.y * 6.0));
    bkC *= (0.82 + 0.3 * m1) * mix(1.0, bkP.r, 0.5);
    float moss = smoothstep(0.62, 0.85, m1) * (1.0 - bkVert * 0.6);                        // 青苔 / 尘土 in the tile valleys
    bkC = mix(bkC, vec3(0.12, 0.13, 0.07) * (0.7 + 0.6 * m2), 0.38 * moss);
    bkC *= 1.0 - 0.25 * bkVert * smoothstep(0.4, 0.8, m2);`;
  if (kind === "lacquer") return common + weatherVert + `
    bkC *= mix(1.0, bkP.r, 0.5) * (0.92 + 0.14 * mott);
    bkC = mix(bkC, bkC * vec3(0.6, 0.56, 0.55), 0.5 * damp * bkVert);
    bkC = mix(bkC, bkC * 0.6, 0.35 * drip * bkVert);`;
  if (kind === "ground") return common + `
    bkC *= mix(1.0, bkP.r, 0.35);
    bkC *= 1.0 - 0.38 * bkOcc * (1.0 - bkVert);                                               // contact shadow at the wall foot`;
  if (kind === "leaf") return common + `
    // leaf local frame: x across (−L/2..L/2), y up (−lh/2..lh/2) from the box face UVs; studs on the +z face
    vec2 lp = (vBkUv - 0.5) * bkLeaf.xy; float front = step(0.5, vBkLN.z);
    float lw = bkLeaf.x + 0.01, lh = bkLeaf.y, dx = (lw - 0.24) / 4.0, dy = (lh - 0.8) / 6.0;
    vec2 g0 = vec2(-lw * 0.5 + 0.12, -lh * 0.5 + 0.4);
    vec2 ci = clamp(floor((lp - g0) / vec2(dx, dy) + 0.5), vec2(0.0), vec2(4.0, 6.0));
    vec2 dd = lp - (g0 + ci * vec2(dx, dy)) + vec2(0.0, 0.012);                             // shadow falls a little below the stud
    float r = length(dd), stud = front * smoothstep(0.11, 0.05, r) * (1.0 - smoothstep(0.035, 0.05, r) * 0.0);
    float edge = min(bkLeaf.x * 0.5 - abs(lp.x), lh * 0.5 - abs(lp.y));
    float seam = 1.0 - smoothstep(0.0, 0.09, edge) * (1.0 - step(0.9, abs(vBkLN.x) + abs(vBkLN.y)));
    float grime = 1.0 - smoothstep(0.0, 0.7, lp.y + lh * 0.5);
    float wear = bkF(vec2(lp.x * 3.0, lp.y * 0.8)) ;
    bkC *= (1.0 - 0.42 * stud) * (1.0 - 0.38 * seam) * (1.0 - 0.3 * grime) * (0.9 + 0.18 * wear) * mix(1.0, bkP.r, 0.45);
    bkC *= 1.0 - 0.35 * bkGate;`;
  if (kind === "stud") return common + `
    bkC *= mix(0.55, 1.0, smoothstep(-0.6, 0.4, bkNw.y)) * (0.8 + 0.3 * bkN(bkW.xy * 23.0));
    bkC *= 1.0 - 0.3 * bkGate;`;
  return common;
}
function tail(kind) {
  const gate = kind === "leaf" || kind === "stud" ? "" : `
    bkC *= 1.0 - bkGateK * bkGate * (1.0 - 0.45 * smoothstep(1.0, 4.4, bkY));   // 门洞 AO`;
  return gate + `
    diffuseColor.rgb = bkC * bkGain; }`;
}

// patch one material in place; U = shared uniforms of the area's bake
export function patchMaterial(m, kind, U, extra) {
  if (!m || m.userData.bkKind) return m;
  m.userData.bkKind = kind;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey && m.customProgramCacheKey.bind(m);
  m.__bkOrig = [prev, m.customProgramCacheKey];
  const Uk = Object.assign({}, U, extra || {});
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    Object.assign(sh.uniforms, Uk);
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vBkW; varying vec3 vBkN; varying vec2 vBkUv; varying vec3 vBkLN;\nvoid main() {")
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 bw = vec4(transformed, 1.0); vec3 bn = objectNormal;
          #ifdef USE_INSTANCING
            bw = instanceMatrix * bw; bn = mat3(instanceMatrix) * bn;
          #endif
          vBkW = (modelMatrix * bw).xyz; vBkN = normalize(mat3(modelMatrix) * bn); vBkUv = uv; vBkLN = normalize(objectNormal); }`);
    sh.fragmentShader = sh.fragmentShader.replace("void main() {",
      "uniform sampler2D bkMap; uniform sampler2D bkPhoto; uniform vec2 bkMapO; uniform vec2 bkMapS; uniform vec2 bkPS; uniform float bkBase; uniform float bkGain; uniform float bkGateK; uniform vec2 bkLeaf;\n" +
      "uniform sampler2D bkHyP; uniform sampler2D bkHyB; uniform vec3 bkFill; uniform vec3 bkFillSky;\n" +
      "varying vec3 vBkW; varying vec3 vBkN; varying vec2 vBkUv; varying vec3 vBkLN;\n" + GLSL_NOISE + "\nvoid main() {\n  vec2 bkNT = vec2(0.0); float bkAOx = 1.0; float bkFK = 0.0; float bkYg = 0.0;")
      .replace("#include <color_fragment>", "#include <color_fragment>\n  {" + fragBody(kind) + tail(kind))
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        if (bkNT.x != 0.0 || bkNT.y != 0.0) { vec3 nW = normalize(vBkN); vec3 bT = normalize(vec3(nW.z, 0.0, -nW.x) + 1e-5);
          vec3 nP = normalize(nW + bT * bkNT.x + vec3(0.0, 1.0, 0.0) * bkNT.y);
          normal = normalize(normal + (viewMatrix * vec4(nP, 0.0)).xyz - (viewMatrix * vec4(nW, 0.0)).xyz); }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        if (bkFK > 0.0) { vec3 nW = normalize(vBkN); float gv = 0.5 * (1.0 - nW.y), sv = 0.5 * (1.0 + nW.y);
          vec3 bkE = bkFill * gv * (1.0 - 0.4 * smoothstep(0.0, 6.0, bkYg)) + bkFillSky * sv;   // 补光: paving bounce (strongest low) + sky
          reflectedLight.indirectDiffuse = (reflectedLight.indirectDiffuse + bkE * BRDF_Lambert(material.diffuseColor) * bkFK) * mix(1.0, bkAOx, bkFK); }`);
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() : "") + "_bk" + KIND_ID[kind];
  m.needsUpdate = true;
  return m;
}

// a clone that carries the source's original (pre-bake) shader hooks, not its bake patch
function cloneRaw(src, suffix) {
  const c = src.clone(), o = src.__bkOrig || [src.onBeforeCompile, src.customProgramCacheKey];
  delete c.userData.bkKind; c.name = (src.name || "m") + suffix;
  if (o[0]) c.onBeforeCompile = o[0]; if (o[1]) c.customProgramCacheKey = o[1];
  return c;
}
// material name → kind (area materials of the pilot): the B-zone part materials (b_*) and the area kit materials (v2_<area>_*)
function kindOf(m) {
  const n = m.name || "";
  // 室内家具 (js/bfurnish.js bf_*) is one material set shared by every palace interior: never patch it (no rain / damp indoors, and the
  // patch would reach the furniture of every court, not only the pilot area)
  if (/^bf_/.test(n)) return null;
  if (/b_wall$|_wall$|_gq$/.test(n)) return "wall";
  if (/b_brick$|_brick$/.test(n)) return "brick";
  if (/b_tile$|_banwa$|_glaze$|_gqtop$/.test(n)) return "tile";
  if (/_lacquer(_d)?$|_board$/.test(n)) return "lacquer";
  if (/b_pave$|_pave$|_pavestone$|b_step$|_step$/.test(n)) return "ground";
  return null;
}

export function bakeArea(a, world, opts) {
  const t0 = performance.now(), g = a.group; if (!g) return null;
  const pad = 2, box = [a.box[0] - pad, a.box[1] - pad, a.box[2] + pad, a.box[3] + pad];
  const B = bakeMap(world, box, opts.gates);
  const U = {
    bkHyP: { value: hyP || (hyP = hyTex(opts.base, "bk_hy_plaster.webp")) }, bkHyB: { value: hyB || (hyB = hyTex(opts.base, "bk_hy_brick.webp")) },
    bkFill: FILL.bkFill, bkFillSky: FILL.bkFillSky,
    bkMap: { value: B.tex }, bkPhoto: { value: photoTex(opts.base) },
    bkMapO: { value: new THREE.Vector2(box[0], box[1]) }, bkMapS: { value: new THREE.Vector2(1 / (B.W * RES), 1 / (B.H * RES)) },
    bkPS: { value: new THREE.Vector2(1 / 2.4, 1 / 1.45) },   // plaster tile 2.4 m, brick tile 1.45 m (≈ 12 courses, est.)
    bkBase: { value: 0 }, bkGain: { value: opts.gain != null ? opts.gain : 0.97 }, bkGateK: { value: 0.4 }, bkLeaf: { value: new THREE.Vector2(1.14, 2.99) },
  };
  const mats = new Map(), leafMats = new Map(); let leafN = 0, studN = 0;
  g.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    // gate leaves (js/bdoors.js door(): a BoxGeometry leaf + a merged stud mesh, both inside a "bdoor" group)
    let p = o.parent, inDoor = false; while (p && p !== g) { if (p.name === "bdoor") { inDoor = true; break; } p = p.parent; }
    if (inDoor) {
      const gp = o.geometry.parameters;
      if (o.geometry.type === "BoxGeometry" && gp) {
        const k = gp.width.toFixed(3) + "x" + gp.height.toFixed(3);
        if (!leafMats.has(k)) { const lm = cloneRaw(o.material, "_bkleaf");
          patchMaterial(lm, "leaf", U, { bkLeaf: { value: new THREE.Vector2(gp.width, gp.height) } }); leafMats.set(k, lm); }
        o.material = leafMats.get(k); leafN++;
      } else {
        if (!leafMats.has("stud")) { const sm = cloneRaw(o.material, "_bkstud");
          patchMaterial(sm, "stud", U); leafMats.set("stud", sm); }
        o.material = leafMats.get("stud"); studN++;
      }
      return;
    }
    const kind = kindOf(o.material); if (!kind) return;
    if (!mats.has(o.material)) { patchMaterial(o.material, kind, U); mats.set(o.material, kind); }
  });
  const info = { area: a.id, ms: Math.round(performance.now() - t0), bakeMs: B.ms, map: [B.W, B.H], boxes: B.boxes, materials: [...mats].map(([m, k]) => m.name + ":" + k), leafMeshes: leafN, studMeshes: studN, newMaterials: leafMats.size };
  a.bake = { B, U, info, extra: [...leafMats.values()] };
  return info;
}
export function bakeEnabled() { return !Q.has("nobake"); }

// Muse 2026-12-23: preload bake textures at idle time so a teleport into 西六宫 does not fetch them behind the loading notice
export function preloadBake(base) { photoTex(base); if (!hyP) hyP = hyTex(base, "bk_hy_plaster.webp"); if (!hyB) hyB = hyTex(base, "bk_hy_brick.webp"); }
