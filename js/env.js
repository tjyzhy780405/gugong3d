// Environment: page-wide shader hooks (snow cover, wet paving, season tint), sky dome with sun / moon / stars, lights and fog
// driven by the real (or chosen) Beijing time, seasons and weather (rain / snow particles). Our own code; the daylight part of
// the sky shader follows the Preetham model as written in three.js examples/js/objects/Sky.js (MIT, © three.js authors).
import { sunPosition, moonPosition, dirFromAngles, beijingParts, beijingAt, seasonFromDate } from "./sun.js";
const THREE = window.THREE;

// ---------------------------------------------------------------- page-wide uniforms + injection into every lit material
const U = {
  uSnow: { value: 0 }, uWet: { value: 0 }, uEnvTime: { value: 0 },
  uGroundTint: { value: new THREE.Color(1, 1, 1) }, uRoofTint: { value: new THREE.Color(1, 1, 1) },
  // shelter map (2026-12-17): top-down height of the highest surface round the player (RG = 16-bit height, -10…54 m),
  // centre / half-size in uOccC (x, z, R). Rain / snow particles below it are hidden, and floors more than ~2 m under it
  // (hall interiors, gate passages, 城台 tunnels, 廊, under the eaves) stay dry and free of snow.
  uOcc: { value: null }, uOccC: { value: new THREE.Vector3(0, 0, 1) },
};
{ const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; U.uOcc.value = t; }
const OCC_GLSL = `uniform sampler2D uOcc; uniform vec3 uOccC;
  float occH(vec2 xz) { vec2 uv = (xz - uOccC.xy) / (2.0 * uOccC.z) + 0.5; uv.y = 1.0 - uv.y;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -10.0;
    vec4 c = texture2D(uOcc, uv); return (c.r * 255.0 * 256.0 + c.g * 255.0) / 65535.0 * 64.0 - 10.0; }`;
const NOISE = `
  float envH(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
  float envN(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(envH(i), envH(i + vec2(1.0, 0.0)), u.x), mix(envH(i + vec2(0.0, 1.0)), envH(i + vec2(1.0, 1.0)), u.x), u.y); }`;
function inject(sh, kind) {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vEnvW; varying vec3 vEnvN;\nvoid main() {")
    .replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 ew = vec4(transformed, 1.0); vec3 en = objectNormal;
        #ifdef USE_INSTANCING
          ew = instanceMatrix * ew; en = mat3(instanceMatrix) * en;
        #endif
        vEnvW = (modelMatrix * ew).xyz; vEnvN = normalize(mat3(modelMatrix) * en); }`);
  const isTile = kind === "tile", isGround = kind === "ground";
  sh.fragmentShader = sh.fragmentShader.replace("void main() {", `uniform float uSnow; uniform float uWet; uniform vec3 uGroundTint; uniform vec3 uRoofTint;
    varying vec3 vEnvW; varying vec3 vEnvN;${NOISE}
    ${OCC_GLSL}
    float envUp; float envPuddle; float envSh;
    void main() {`)
    .replace("#include <color_fragment>", `#include <color_fragment>
      envSh = (uWet + uSnow > 0.001) ? 1.0 - smoothstep(1.4, 2.4, occH(vEnvW.xz) - vEnvW.y) : 1.0;   // 0 = sheltered
      envUp = smoothstep(0.30, 0.80, vEnvN.y);
      ${isTile ? "diffuseColor.rgb *= uRoofTint;" : ""}${isGround ? "diffuseColor.rgb *= uGroundTint;" : ""}
      { float n1 = envN(vEnvW.xz * 0.55 + vEnvW.y * 0.3), n2 = envN(vEnvW.xz * 3.1);
        envPuddle = smoothstep(0.52, 0.72, envN(vEnvW.xz * 0.23)) * envUp;
        // wet: darker everywhere the rain reaches, darkest on up-facing stone and in the low spots
        diffuseColor.rgb *= 1.0 - uWet * envSh * (0.22 + 0.25 * envUp + 0.15 * envPuddle);
        // snow: settles on up-facing faces first (roof rows, terraces, paving), patchy while thin
        float cover = clamp(uSnow * 1.35 - (1.0 - envUp) * 1.2 - (0.55 - 0.45 * n1 - 0.25 * n2) * (1.0 - uSnow), 0.0, 1.0) * envUp * envSh;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.885, 0.92) * (0.93 + 0.07 * n2), cover); }`);
  if (sh.fragmentShader.includes("#include <roughnessmap_fragment>"))
    sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.10, uWet * envSh * envUp * (0.35 + 0.65 * envPuddle));
      roughnessFactor = mix(roughnessFactor, 0.9, clamp(uSnow * envUp * envSh, 0.0, 1.0) * 0.8);`);
}
window.GGENV = { U, inject };
// our own materials get the same hook (and the right program cache key)
export function envMaterial(m, kind) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); inject(sh, kind || "wall"); };
  const k0 = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => "";
  m.customProgramCacheKey = () => "env_" + (kind || "wall") + "_" + k0();
  return m;
}

// ---------------------------------------------------------------- sky dome
const SKY_VS = `
  uniform vec3 sunPosition; uniform float rayleigh; uniform float turbidity; uniform float mieCoefficient;
  varying vec3 vWorldPosition; varying vec3 vSunDirection; varying float vSunfade; varying vec3 vBetaR; varying vec3 vBetaM; varying float vSunE;
  const float e = 2.718281828459045; const vec3 up = vec3(0.0, 1.0, 0.0);
  const vec3 totalRayleigh = vec3(5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5);
  const vec3 MieConst = vec3(1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14);
  const float cutoffAngle = 1.6110731556870734; const float steepness = 1.5; const float EE = 1000.0;
  float sunIntensity(float zc) { zc = clamp(zc, -1.0, 1.0); return EE * max(0.0, 1.0 - pow(e, -((cutoffAngle - acos(zc)) / steepness))); }
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0); vWorldPosition = wp.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w;
    vSunDirection = normalize(sunPosition); vSunE = sunIntensity(dot(vSunDirection, up));
    vSunfade = 1.0 - clamp(1.0 - exp(sunPosition.y / 450000.0), 0.0, 1.0);
    vBetaR = totalRayleigh * (rayleigh - (1.0 - vSunfade));
    vBetaM = 0.434 * (0.2 * turbidity) * 10E-18 * MieConst * mieCoefficient;
  }`;
const SKY_FS = `
  varying vec3 vWorldPosition; varying vec3 vSunDirection; varying float vSunfade; varying vec3 vBetaR; varying vec3 vBetaM; varying float vSunE;
  uniform float mieDirectionalG; uniform vec3 moonDir; uniform float moonIllum; uniform float night; uniform float cloud; uniform vec3 cloudColor;
  uniform float starK; uniform float uTime; uniform float uWarm; uniform vec3 uWH; uniform vec3 uWM; uniform vec3 uWZ; uniform vec3 uWG; uniform vec3 uWB;
  const vec3 up = vec3(0.0, 1.0, 0.0); const float pi = 3.141592653589793;
  float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  void main() {
    vec3 dir = normalize(vWorldPosition - cameraPosition);
    float zen = acos(max(0.0, dot(up, dir)));
    float inv = 1.0 / (cos(zen) + 0.15 * pow(93.885 - (zen * 180.0) / pi, -1.253));
    vec3 Fex = exp(-(vBetaR * 8.4E3 * inv + vBetaM * 1.25E3 * inv));
    float ct = dot(dir, vSunDirection);
    vec3 bRT = vBetaR * (0.05968310365946075 * (1.0 + pow(ct * 0.5 + 0.5, 2.0)));
    float g2 = mieDirectionalG * mieDirectionalG;
    vec3 bMT = vBetaM * (0.07957747154594767 * ((1.0 - g2) / pow(1.0 - 2.0 * mieDirectionalG * ct + g2, 1.5)));
    vec3 Lin = pow(vSunE * ((bRT + bMT) / (vBetaR + vBetaM)) * (1.0 - Fex), vec3(1.5));
    Lin *= mix(vec3(1.0), pow(vSunE * ((bRT + bMT) / (vBetaR + vBetaM)) * Fex, vec3(0.5)), clamp(pow(1.0 - dot(up, vSunDirection), 5.0), 0.0, 1.0));
    vec3 L0 = vec3(0.1) * Fex;
    float sd = smoothstep(0.99995, 0.99997, ct) * (1.0 - cloud);
    L0 += (vSunE * 19000.0 * Fex) * sd;
    vec3 col = (Lin + L0) * 0.04 + vec3(0.0, 0.0003, 0.00075);
    col = pow(col, vec3(1.0 / (1.2 + 1.2 * vSunfade)));
    // 写实 sample dusk: warm gradient horizon → zenith, glow round the low sun (data/look.js sky)
    if (uWarm > 0.0) { float e = max(dir.y, 0.0); vec3 gr = mix(uWH, uWM, smoothstep(0.0, uWB.x, e)); gr = mix(gr, uWZ, smoothstep(uWB.y, uWB.z, e));
      gr += uWG * (pow(max(ct, 0.0), 5.0) * 0.8 + pow(max(ct, 0.0), 40.0) * 1.2 + pow(max(ct, 0.0), 300.0) * 2.5) * smoothstep(-0.1, 0.05, dir.y);
      col = mix(col, gr + L0 * 0.04, uWarm); }
    // night: deep blue gradient, stars, moon disc (lit fraction as brightness) and its glow
    float hz = max(dir.y, 0.0);
    vec3 nightC = mix(vec3(0.020, 0.030, 0.060), vec3(0.004, 0.008, 0.022), pow(hz, 0.5));
    vec3 sp = dir * 420.0; float st = h3(floor(sp));
    float star = step(0.9975, st) * smoothstep(0.0, 0.2, dir.y) * (0.6 + 0.4 * sin(uTime * 2.0 + st * 80.0));
    nightC += vec3(0.85, 0.9, 1.0) * star * starK;
    float mc = dot(dir, moonDir);
    float mdisc = smoothstep(0.99985, 0.99992, mc);
    nightC += vec3(0.9, 0.9, 0.82) * mdisc * (0.25 + 1.5 * moonIllum) + vec3(0.10, 0.12, 0.16) * pow(max(mc, 0.0), 60.0) * moonIllum;
    col = mix(col, max(col, nightC), night);
    // overcast: clouds hide the sun and stars and grey the dome; low-frequency cloud texture
    float cn = n3(dir / max(dir.y + 0.15, 0.08) * 1.6 + vec3(uTime * 0.01, 0.0, 0.0));
    vec3 ov = cloudColor * (0.82 + 0.25 * cn) * (0.75 + 0.25 * hz);
    col = mix(col, ov, cloud * (0.75 + 0.25 * smoothstep(-0.05, 0.2, dir.y)));
    // below the horizon: the haze colour
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`;
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    name: "v2Sky", vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      turbidity: { value: 6 }, rayleigh: { value: 1.5 }, mieCoefficient: { value: 0.005 }, mieDirectionalG: { value: 0.8 },
      sunPosition: { value: new THREE.Vector3(0, 1, 0) }, moonDir: { value: new THREE.Vector3(0, -1, 0) }, moonIllum: { value: 0.5 },
      night: { value: 0 }, cloud: { value: 0 }, cloudColor: { value: new THREE.Color(0.6, 0.62, 0.65) }, starK: { value: 1 }, uTime: { value: 0 }, uWarm: { value: 0 }, uWH: { value: new THREE.Color() }, uWM: { value: new THREE.Color() }, uWZ: { value: new THREE.Color() }, uWG: { value: new THREE.Color() }, uWB: { value: new THREE.Vector3(0.18, 0.12, 0.7) },
    },
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  m.scale.setScalar(1800); m.frustumCulled = false; m.renderOrder = -1;
  return m;
}

// ---------------------------------------------------------------- season / weather presets (our own numbers)
// season: sky turbidity (spring dust), haze tint, ground / roof tint
const SEASON = {
  spring: { turb: 7.5, haze: [0.93, 0.92, 0.86], ground: [1.0, 0.99, 0.96], roof: [1, 1, 1], snow: 0 },
  summer: { turb: 5.5, haze: [0.86, 0.9, 0.95], ground: [0.98, 0.99, 0.99], roof: [1.02, 1.01, 0.98], snow: 0 },
  autumn: { turb: 3.5, haze: [0.9, 0.92, 0.96], ground: [1.02, 0.99, 0.95], roof: [1.03, 1.0, 0.95], snow: 0 },
  winter: { turb: 4.0, haze: [0.86, 0.88, 0.92], ground: [0.96, 0.97, 1.0], roof: [0.97, 0.97, 0.99], snow: 0 },   // lying snow only from 雪 / live snow
};
const WEATHER = {
  clear: { cloud: 0.0, sunK: 1.0, hemiK: 1.0, fogNear: 150, fogFar: 1100, rain: 0, snow: 0 },
  rain: { cloud: 0.92, sunK: 0.18, hemiK: 0.7, fogNear: 30, fogFar: 520, rain: 1, snow: 0 },
  snow: { cloud: 0.85, sunK: 0.25, hemiK: 0.85, fogNear: 25, fogFar: 460, rain: 0, snow: 1 },
  cloudy: { cloud: 0.8, sunK: 0.35, hemiK: 0.85, fogNear: 90, fogFar: 800, rain: 0, snow: 0 },
  fog: { cloud: 0.9, sunK: 0.2, hemiK: 0.8, fogNear: 5, fogFar: 180, rain: 0, snow: 0 },
};
// ---------------------------------------------------------------- 实况: Beijing's current weather (Open-Meteo, CC BY 4.0, no key)
export const LIVE_URL = "https://api.open-meteo.com/v1/forecast?latitude=39.916&longitude=116.397&current=weather_code,temperature_2m,precipitation,rain,snowfall,cloud_cover&daily=snowfall_sum&past_days=1&forecast_days=1&timezone=Asia%2FShanghai";
// WMO weather code → scene weather { w, k (precipitation strength 0…1), zh }
export function wmoToScene(code, cloudPct) {
  const c = +code, cl = cloudPct == null ? null : cloudPct / 100;
  const T = (w, k, zh) => ({ w, k, zh });
  if (c === 0) return T("clear", 0, "晴");
  if (c === 1) return T("clear", 0, "晴间少云");
  if (c === 2) return T("clear", 0, "多云");
  if (c === 3) return T("cloudy", 0, "阴");
  if (c === 45 || c === 48) return T("fog", 0, c === 48 ? "雾凇雾" : "雾");
  if (c >= 51 && c <= 55) return T("rain", 0.35 + 0.1 * (c - 51) / 2, "毛毛雨");
  if (c === 56 || c === 57) return T("rain", 0.45, "冻毛毛雨");
  if (c === 61) return T("rain", 0.5, "小雨"); if (c === 63) return T("rain", 0.8, "中雨"); if (c === 65) return T("rain", 1, "大雨");
  if (c === 66 || c === 67) return T("rain", c === 66 ? 0.5 : 0.9, "冻雨");
  if (c === 71) return T("snow", 0.5, "小雪"); if (c === 73) return T("snow", 0.8, "中雪"); if (c === 75) return T("snow", 1, "大雪");
  if (c === 77) return T("snow", 0.35, "米雪");
  if (c >= 80 && c <= 82) return T("rain", [0.55, 0.8, 1][c - 80], c === 80 ? "小阵雨" : c === 81 ? "阵雨" : "强阵雨");
  if (c === 85 || c === 86) return T("snow", c === 85 ? 0.55 : 0.95, "阵雪");
  if (c >= 95) return T("rain", 1, c === 95 ? "雷阵雨" : "雷阵雨伴冰雹");
  void cl; return T("clear", 0, "未知（" + c + "）");
}
export const PRESETS = { dawn: 7 * 60 + 30, noon: 12 * 60, dusk: 17 * 60 + 30, night: 22 * 60 };

// ---------------------------------------------------------------- precipitation (one draw call each, moved in the vertex shader)
function makeRain(n) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 6), S = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = Math.random(), y = Math.random(), z = Math.random(), s = 0.8 + Math.random() * 0.4;
    P.set([x, y, z, x, y, z], i * 6); S[i * 2] = 0; S[i * 2 + 1] = s;
  }
  // end flag in .w via attribute: 0 = head, s = tail length factor
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aEnd", new THREE.BufferAttribute(S, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uCol: { value: new THREE.Color(0.75, 0.78, 0.82) }, uOcc: U.uOcc, uOccC: U.uOccC },
    vertexShader: `attribute float aEnd; uniform float uT; uniform vec3 uC; varying float vA; ${OCC_GLSL}
      void main() { const vec3 B = vec3(50.0, 34.0, 50.0);
        vec3 p = position * B; p.y = mod(p.y - uT * 15.0 - uC.y, B.y);
        p.x = mod(p.x - uC.x + uT * 1.2, B.x); p.z = mod(p.z - uC.z, B.z);
        p += uC - vec3(B.x * 0.5, B.y * 0.35, B.z * 0.5); p.y += aEnd * 0.85; p.x -= aEnd * 0.07;
        vA = (1.0 - smoothstep(14.0, 25.0, length(p - uC))) * step(occH(p.xz) + 0.05, p.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uA; uniform vec3 uCol; varying float vA; void main() { gl_FragColor = vec4(uCol, 0.42 * uA * vA); }`,
  });
  const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 10; return l;
}
function makeSnow(n) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) P[i] = Math.random();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uPx: { value: 1 }, uOcc: U.uOcc, uOccC: U.uOccC },
    vertexShader: `uniform float uT; uniform vec3 uC; uniform float uPx; varying float vA; ${OCC_GLSL}
      void main() { const vec3 B = vec3(44.0, 26.0, 44.0); vec3 q = position;
        vec3 p = q * B; float ph = q.x * 37.0 + q.z * 11.0;
        p.y = mod(p.y - uT * 1.3 - uC.y, B.y); p.x = mod(p.x - uC.x + sin(uT * 0.7 + ph) * 0.9 + uT * 0.4, B.x); p.z = mod(p.z - uC.z + cos(uT * 0.5 + ph) * 0.9, B.z);
        p += uC - vec3(B.x * 0.5, B.y * 0.35, B.z * 0.5);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float d = -mv.z; vA = (1.0 - smoothstep(12.0, 21.0, d)) * step(occH(p.xz) + 0.05, p.y);
        gl_PointSize = clamp(uPx * 60.0 * (0.7 + 0.6 * fract(ph)) / max(d, 0.5), 1.0, 9.0); }`,
    fragmentShader: `uniform float uA; varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float r = dot(c, c);
      if (r > 0.25) discard; gl_FragColor = vec4(0.97, 0.98, 1.0, (1.0 - r * 4.0) * 0.9 * uA * vA); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 10; return p;
}

// ---------------------------------------------------------------- the environment controller
export class Environment {
  constructor(renderer, scene, camera, quality) {
    this.r = renderer; this.scene = scene; this.camera = camera; this.q = quality;
    this.sky = makeSky(); scene.add(this.sky);
    this.envSky = makeSky(); this.envScene = new THREE.Scene(); this.envScene.add(this.envSky);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.hemi = new THREE.HemisphereLight(0xbfd9ff, 0xa89c88, 0.5); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff1e0, 2.5); scene.add(this.sun); scene.add(this.sun.target);
    this.sun.castShadow = quality.shadows > 0;
    if (quality.shadows > 0) {
      this.sun.shadow.mapSize.set(quality.shadows, quality.shadows);
      const sc = this.sun.shadow.camera; const R = quality.shadowRange;
      sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 10; sc.far = 500;
      this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.05;
    }
    scene.fog = new THREE.Fog(0xe0e7ee, 150, 1100);
    this.mode = "real";              // "real" | "manual"
    this.manualMin = PRESETS.noon;   // Beijing minutes after midnight (manual mode)
    this.seasonMode = "auto";        // "auto" | spring | summer | autumn | winter
    this.weather = "live";           // "live" (实况, Beijing via Open-Meteo) | clear | rain | snow
    // live state: ok / loading / failed; wx = mapped scene weather; temp °C; at = Beijing time string of the reading
    this.live = { state: "idle", wx: null, temp: null, code: null, at: "", recentSnow: 0, tFetch: -1e9, err: "" };
    this.occ = null; this.occAt = { x: 1e9, z: 1e9, t: -1e9 }; this.noLive = !!window.__noLive;
    this.particles = quality.particles > 0;
    this.cur = { cloud: 0, sunK: 1, hemiK: 1, fogNear: 150, fogFar: 1100, rain: 0, snowFall: 0, wet: 0, snowCover: 0 };
    this.t = 0; this.lastEnv = { el: 999, az: 999, cloud: -1, t: -1e9 };
    this.rain = null; this.snow = null;
    this.info = {};
  }
  now() { return this.mode === "real" ? new Date() : beijingAt(new Date(), this.manualMin); }
  season() { return this.seasonMode === "auto" ? seasonFromDate(new Date()) : this.seasonMode; }
  // effective scene weather: { w, k } (manual buttons = full strength; live = mapped; live failed / not yet = season default 晴)
  wx() {
    if (this.weather !== "live") return { w: this.weather, k: 1 };
    return this.live.wx && this.live.state === "ok" ? this.live.wx : { w: "clear", k: 0 };
  }
  applyLive(j) {   // Open-Meteo JSON (also the headless tests' mock hook)
    const c = j && j.current; if (!c || c.weather_code == null) throw new Error("no current weather");
    const L = this.live;
    L.code = c.weather_code; L.temp = c.temperature_2m; L.cloud = c.cloud_cover; L.at = (c.time || "").slice(11, 16);
    L.wx = wmoToScene(c.weather_code, c.cloud_cover);
    // lying snow: snowing now, or snow fell in the last day and a half and it is still near freezing
    const sf = (j.daily && j.daily.snowfall_sum || []).reduce((a, b) => a + (+b || 0), 0) + (+c.snowfall || 0);
    L.recentSnow = sf >= 0.5 && (c.temperature_2m == null || c.temperature_2m < 3) ? Math.min(1, 0.35 + sf / 5) : 0;
    L.wetNow = (+c.rain || 0) > 0 || (+c.precipitation || 0) > 0;
    L.state = "ok"; L.err = "";
  }
  async fetchLive() {
    const L = this.live; L.tFetch = this.t; if (L.state !== "ok") L.state = "loading";
    try {
      const ctl = typeof AbortController !== "undefined" ? new AbortController() : null, to = setTimeout(() => ctl && ctl.abort(), 12000);
      const r = await fetch(LIVE_URL, { signal: ctl ? ctl.signal : undefined, cache: "no-store" }); clearTimeout(to);
      if (!r.ok) throw new Error("HTTP " + r.status);
      this.applyLive(await r.json());
    } catch (e) { L.state = "failed"; L.err = String(e && e.message || e).slice(0, 80); L.tFetch = this.t - 15 * 60 + 120; console.log("v2 live weather unavailable:", L.err); }
  }
  // shelter map: render the highest surface round the player from above into a 256² RGBA8 target (height packed in RG)
  updateOcc(force) {
    const cp = this.camera.position, A = this.occAt, R = 64, N = 256;
    if (!force && Math.hypot(cp.x - A.x, cp.z - A.z) < 10 && this.t - A.t < 4) return;
    if (!this.occ) {
      this.occ = new THREE.WebGLRenderTarget(N, N, { depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.occCam = new THREE.OrthographicCamera(-R, R, R, -R, 1, 80);
      this.occMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false,
        vertexShader: `varying float vY; void main() { vec4 p = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            p = instanceMatrix * p;
          #endif
          vec4 w = modelMatrix * p; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `varying float vY; void main() { float t = clamp((vY + 10.0) / 64.0, 0.0, 1.0) * 65535.0;
          float hi = floor(t / 256.0); gl_FragColor = vec4(hi / 255.0, (t - hi * 256.0) / 255.0, 0.0, 1.0); }` });
    }
    const x = Math.round(cp.x / 2) * 2, z = Math.round(cp.z / 2) * 2, cam = this.occCam;
    cam.position.set(x, 60, z); cam.up.set(0, 0, -1); cam.lookAt(x, 0, z); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const r = this.r, sc = this.scene, prevT = r.getRenderTarget(), prevAU = r.shadowMap.autoUpdate, prevC = r.getClearColor(new THREE.Color()), prevA = r.getClearAlpha();
    const hide = [this.sky, this.rain, this.snow].filter(Boolean), vis = hide.map((o) => o.visible), fog = sc.fog, bg = sc.background;
    hide.forEach((o) => (o.visible = false)); sc.overrideMaterial = this.occMat; sc.fog = null; sc.background = null; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.occ); r.setClearColor(0x000000, 1); r.clear(true, true, false); r.render(sc, cam);
    r.setRenderTarget(prevT); r.setClearColor(prevC, prevA); r.shadowMap.autoUpdate = prevAU; sc.overrideMaterial = null; sc.fog = fog; sc.background = bg;
    hide.forEach((o, i) => (o.visible = vis[i]));
    U.uOcc.value = this.occ.texture; U.uOccC.value.set(x, z, R);
    Object.assign(A, { x, z, t: this.t });
  }
  setParticles(on) { this.particles = on && this.q.particles > 0; }
  ensurePrecip() {
    if (!this.rain && this.q.particles > 0) { this.rain = makeRain(Math.round(this.q.particles * 1.2)); this.snow = makeSnow(this.q.particles); this.scene.add(this.rain, this.snow); }
  }
  update(dt) {
    this.t += dt;
    if (this.weather === "live" && !this.noLive && this.t - this.live.tFetch > 15 * 60) this.fetchLive();
    const date = this.now(), s = sunPosition(date), mo = moonPosition(date), sea = SEASON[this.season()], X = this.wx(), W = WEATHER[X.w] || WEATHER.clear;
    const K = X.w === "rain" || X.w === "snow" ? 0.35 + 0.65 * X.k : 1;   // light rain / snow: thinner cloud, fewer particles
    // ease toward the weather targets (snow cover builds over ~90 s, wet over ~25 s; drying is slower)
    const c = this.cur, k = 1 - Math.exp(-dt / 2.5);
    for (const key of ["cloud", "sunK", "hemiK", "fogNear", "fogFar"]) { const tgt = WEATHER.clear[key] + (W[key] - WEATHER.clear[key]) * K; c[key] += (tgt - c[key]) * k; }
    c.rain += ((W.rain && this.particles ? X.k : 0) - c.rain) * k;
    c.snowFall += ((W.snow && this.particles ? X.k : 0) - c.snowFall) * k;
    const liveOn = this.weather === "live" && this.live.state === "ok";
    const wetT = W.rain ? 0.6 + 0.4 * X.k : liveOn && this.live.wetNow ? 0.5 : 0;
    const coverT = W.snow ? 0.6 + 0.4 * X.k : liveOn ? Math.max(this.live.recentSnow, sea.snow) : sea.snow;
    c.wet += (wetT - c.wet) * (1 - Math.exp(-dt / (wetT > c.wet ? 25 : 70)));
    c.snowCover += (coverT - c.snowCover) * (1 - Math.exp(-dt / (coverT > c.snowCover ? 90 : 60)));
    U.uWet.value = c.wet; U.uSnow.value = c.snowCover; U.uEnvTime.value = this.t;
    U.uGroundTint.value.setRGB(...sea.ground); U.uRoofTint.value.setRGB(...sea.roof);
    // sun / moon
    const el = s.elevation, day = THREE.MathUtils.smoothstep(el, -6, 6), night = 1 - THREE.MathUtils.smoothstep(el, -12, -2);
    const sd = dirFromAngles(el, s.azimuth, new THREE.Vector3()), md = dirFromAngles(mo.elevation, mo.azimuth, new THREE.Vector3());
    const u = this.sky.material.uniforms;
    u.sunPosition.value.copy(sd).multiplyScalar(450000);
    u.moonDir.value.copy(md); u.moonIllum.value = mo.illum; u.night.value = night; u.uTime.value = this.t;
    u.turbidity.value = sea.turb + c.cloud * 4; u.cloud.value = c.cloud; u.starK.value = 1 - c.cloud;
    const dusk = 1 - THREE.MathUtils.smoothstep(el, 2, 18);   // warm light near the horizon
    u.cloudColor.value.setRGB(0.62, 0.64, 0.67).multiplyScalar(0.12 + 0.88 * day).lerp(new THREE.Color(0.75, 0.55, 0.42), 0.25 * dusk * day);
    // light: the sun above the horizon, else the moon (weak, bluish)
    const useMoon = el < -2 && mo.elevation > 0;
    const ld = useMoon ? md : sd;
    const sunI = 2.5 * THREE.MathUtils.smoothstep(el, -1.5, 10) * (0.55 + 0.45 * THREE.MathUtils.smoothstep(el, 10, 40)) * c.sunK;
    const moonI = useMoon ? 0.25 * mo.illum * THREE.MathUtils.smoothstep(mo.elevation, 0, 15) * (1 - 0.8 * c.cloud) : 0;
    this.sun.intensity = useMoon ? moonI : sunI;
    this.sun.color.setRGB(1, 0.94, 0.86).lerp(new THREE.Color(1, 0.62, 0.36), dusk * day);
    if (useMoon) this.sun.color.setRGB(0.62, 0.7, 0.9);
    this.hemi.intensity = (0.08 + 0.42 * day) * c.hemiK + 0.06 * night;
    this.hemi.color.setRGB(0.75, 0.85, 1).lerp(new THREE.Color(1, 0.75, 0.6), 0.4 * dusk * day).lerp(new THREE.Color(0.35, 0.42, 0.6), night);
    this.hemi.groundColor.setRGB(0.66, 0.61, 0.53).multiplyScalar(0.3 + 0.7 * day);
    // shadow camera follows the player, light from the sun direction
    const cp = this.camera.position;
    this.sun.target.position.set(Math.round(cp.x / 8) * 8, 0, Math.round(cp.z / 8) * 8);
    this.sun.position.copy(this.sun.target.position).addScaledVector(ld, 250);
    this.sun.castShadow = this.q.shadows > 0 && this.sun.intensity > 0.15;
    // exposure: brighter at night so the moonlit courtyard still reads
    this.r.toneMappingExposure = THREE.MathUtils.lerp(0.65, 1.6, night) * (1 + 0.25 * c.cloud * day);
    // fog: the horizon colour of the dome (estimated), thicker in rain / snow
    const haze = new THREE.Color(...sea.haze).multiplyScalar(0.12 + 0.88 * day);
    haze.lerp(new THREE.Color(0.95, 0.72, 0.55), 0.45 * dusk * day).lerp(new THREE.Color(0.025, 0.035, 0.06), night);
    haze.lerp(new THREE.Color(0.6, 0.62, 0.65).multiplyScalar(0.15 + 0.85 * day), c.cloud * 0.85);
    this.scene.fog.color.copy(haze); this.scene.fog.near = c.fogNear; this.scene.fog.far = c.fogFar * (1 - 0.35 * night);
    // 写实化 sample light (data/look.js): warmer, lower dusk sun, thicker warm haze, a touch more exposure
    u.uWarm.value = 0;
    if (this.look) {
      const L = this.look, k = day;
      this.r.toneMappingExposure *= L.tone.exposureK;
      const K2 = L.sky; u.uWarm.value = K2.amt * day; u.uWH.value.set(K2.horizon); u.uWM.value.set(K2.mid); u.uWZ.value.set(K2.zenith); u.uWG.value.set(K2.glow).multiplyScalar(K2.glowK); if (K2.band) u.uWB.value.fromArray(K2.band);
      this.sun.intensity *= 1 + (L.dusk.sunK - 1) * k; this.sun.color.lerp(new THREE.Color(L.dusk.sunColor), 0.6 * k);
      this.hemi.intensity *= L.dusk.hemiK; this.hemi.color.lerp(new THREE.Color(L.dusk.hemiWarm), 0.35 * k);
      this.scene.fog.near *= L.fog.nearK; this.scene.fog.far *= L.fog.farK; this.scene.fog.color.lerp(new THREE.Color(L.fog.warm), L.fog.warmAmt * k);
    }
    // image-based light: re-render the sky into the PMREM when the sun moved > 1.5° or the cloud cover changed
    const lv = this.lastEnv;
    if (Math.abs(lv.el - el) > 1.5 || Math.abs(lv.az - s.azimuth) > 3 || Math.abs(lv.cloud - c.cloud) > 0.08 || Math.abs(lv.night - night) > 0.1) {
      const eu = this.envSky.material.uniforms;
      for (const kk in u) if (eu[kk] && u[kk].value && u[kk].value.copy) eu[kk].value.copy(u[kk].value); else if (eu[kk]) eu[kk].value = u[kk].value;
      const old = this.scene.environment; this.scene.environment = this.pmrem.fromScene(this.envScene, 0, 1, 2000).texture; if (old) old.dispose();
      Object.assign(lv, { el, az: s.azimuth, cloud: c.cloud, night });
    }
    // precipitation (+ the shelter map whenever rain / snow / wet / snow cover is showing)
    if (c.rain > 0.01 || c.snowFall > 0.01) this.ensurePrecip();
    if (c.rain > 0.01 || c.snowFall > 0.01 || c.wet > 0.01 || c.snowCover > 0.01) this.updateOcc(false);
    if (this.rain) {
      const camP = this.camera.position;
      for (const o of [this.rain, this.snow]) { o.material.uniforms.uT.value = this.t; o.material.uniforms.uC.value.copy(camP); }
      this.rain.material.uniforms.uA.value = c.rain; this.snow.material.uniforms.uA.value = c.snowFall;
      this.rain.visible = c.rain > 0.01; this.snow.visible = c.snowFall > 0.01;
      this.snow.material.uniforms.uPx.value = this.r.getPixelRatio() * (this.r.domElement.height / this.r.getPixelRatio()) / 900;
    }
    const bj = beijingParts(date);
    this.info = { el, az: s.azimuth, moonEl: mo.elevation, moonIllum: mo.illum, bj, season: this.season(), weather: this.weather, mode: this.mode, wx: X, live: this.live };
    return this.info;
  }
}
