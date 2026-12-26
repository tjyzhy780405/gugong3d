// v2 entry: renderer + adaptive quality, environment (real-time Beijing sun, seasons, weather), player, streaming world, UI.
import { Environment, PRESETS } from "./env.js";
import { World, Player, EYE } from "./player.js";
import { Streamer } from "./world.js";
import { BUILDINGS } from "../data/buildings.js";
import { beijingParts } from "./sun.js";
import { LOOK } from "./look.js";
import { B_TP } from "../data/zone-b.js";   // B 区 东六宫 (hark2)
const THREE = window.THREE;
const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);

// ---------------------------------------------------------------- quality profiles
const PROFILES = {
  high: { name: "高", pr: 2, shadows: 2048, shadowRange: 120, particles: 6000, lite: false, nearScale: 0.7, kitBuild: 130, areaLoad: 230, areaUnload: 300, aniso: 8, buildEvery: 2, disposeBudget: 40 },
  mid: { name: "中", pr: 1.5, shadows: 1024, shadowRange: 90, particles: 3000, lite: true, nearScale: 0.5, kitBuild: 100, areaLoad: 170, areaUnload: 230, aniso: 4, buildEvery: 4, disposeBudget: 25 },
  low: { name: "低", pr: 1, shadows: 0, shadowRange: 70, particles: 1200, lite: true, nearScale: 0.35, kitBuild: 75, areaLoad: 130, areaUnload: 190, aniso: 2, buildEvery: 6, disposeBudget: 15 },
};
const small = Math.min(innerWidth, innerHeight) < 600, coarse = matchMedia("(pointer: coarse)").matches;
const mem = navigator.deviceMemory || 8;
let profKey = Q.get("q") || (mem <= 3 ? "low" : small || coarse ? "mid" : "high");
if (!PROFILES[profKey]) profKey = "mid";
const q = Object.assign({}, PROFILES[profKey]);

// ---------------------------------------------------------------- renderer / scene
const canvas = $("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: profKey !== "low", powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.65;
renderer.physicallyCorrectLights = true;
renderer.shadowMap.enabled = q.shadows > 0;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
{
  const _s = new THREE.Sphere(), orig = THREE.Frustum.prototype.intersectsObject;
  THREE.Frustum.prototype.intersectsObject = function (o) { if (o.isInstancedMesh && o.userData.bs) { _s.copy(o.userData.bs).applyMatrix4(o.matrixWorld); return this.intersectsSphere(_s); } return orig.call(this, o); };
}
const scene = new THREE.Scene();
// portrait phones: widen the vertical FOV so heads/plates are not cropped at the top (2026-12-24); landscape stays 70
const camFov = () => { const a = innerWidth / innerHeight; return a >= 1 ? 70 : Math.min(85, 70 + (1 - a) * 26); };
const camera = new THREE.PerspectiveCamera(camFov(), innerWidth / innerHeight, 0.1, 2400);
camera.rotation.order = "YXZ";
addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camFov(); camera.updateProjectionMatrix(); });

// global paving ground (the whole slice), its own env-hooked material
const env = new Environment(renderer, scene, camera, q);
{
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
  x.fillStyle = "#9a9893"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const d = Math.floor(Math.random() * 9) - 4; x.fillStyle = `rgb(${150 + d},${147 + d},${141 + d})`; x.fillRect(i * 64 + ((j & 1) * 32) + 1, j * 32 + 1, 62, 30); }
  x.strokeStyle = "#86847f"; x.lineWidth = 2;
  for (let j = 0; j <= 8; j++) { x.beginPath(); x.moveTo(0, j * 32); x.lineTo(256, j * 32); x.stroke(); }
  for (let j = 0; j < 8; j++) for (let i = 0; i <= 4; i++) { const xx = i * 64 + ((j & 1) * 32); x.beginPath(); x.moveTo(xx, j * 32); x.lineTo(xx, j * 32 + 32); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(300, 300); t.encoding = THREE.sRGBEncoding; t.anisotropy = q.aniso;
  const m = new THREE.MeshStandardMaterial({ map: t, color: 0xf4e9dc, roughness: 0.93, envMapIntensity: 0.35 });
  m.userData.shared = true;
  (await import("./env.js")).envMaterial(m, "ground");
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1500), m); g.rotation.x = -Math.PI / 2; g.position.set(0, -0.005, -420); g.receiveShadow = true; g.name = "ground";
  scene.add(g);
}
const world = new World(8);
const player = new Player(camera, world, canvas);
const streamer = new Streamer(scene, world, q, { base: "tex/" });

// ---------------------------------------------------------------- 快速定位
// f = façade foot [x, z], side = where the viewer stands (S / N / E / W of it), hw = half width, h = height above y, d = [min, max]
const TP = [
  { g: "午门", n: "午门内（起点）", p: [0, 0, -46], yaw: Math.PI, pitch: 0.12, sub: "望午门北立面" },
  { g: "午门", n: "午门城台", sub: "正楼前 · 望太和门", p: [8.5, 12, -36.2], yaw: 0, pitch: 0.02 },
  { g: "午门", n: "午门正楼", sub: "城台上 · 东北角", p: [36, 12, -36.0], yaw: Math.PI * 0.82, pitch: 0.18 },
  { g: "午门", n: "雁翅楼", sub: "城台上 · 东翼", p: [44.5, 12, 50], yaw: 0.0, pitch: 0.1 },
  { g: "太和门广场", n: "内金水桥", p: [0, 0, -72], yaw: 0, pitch: 0.06 },
  { g: "太和门广场", n: "太和门", f: [0, -177.8], side: "S", hw: 24, h: 23.8, y: 0, d: [25, 70] },
  { g: "太和门广场", n: "贞度门", f: [-63.3, -184.1], side: "S", hw: 11.5, h: 16, y: 0, d: [16, 40] },
  { g: "太和门广场", n: "昭德门", f: [63.3, -184.1], side: "S", hw: 11.5, h: 16, y: 0, d: [16, 40] },
  { g: "太和门广场", n: "熙和门", f: [-98.6, -115.1], side: "E", hw: 13, h: 14, y: 0, d: [18, 40] },
  { g: "太和门广场", n: "协和门", f: [98.6, -115.1], side: "W", hw: 13, h: 14, y: 0, d: [18, 40] },
  { g: "太和殿广场", n: "太和门（北面）", f: [0, -208.2], side: "N", hw: 24, h: 23.8, y: 0, d: [25, 70] },
  { g: "太和殿广场", n: "太和殿", sub: "广场上", f: [0, -323.6], side: "S", hw: 30, h: 35, y: 0, d: [18, 80] },
  { g: "太和殿广场", n: "太和殿 · 写实样板", sub: "黄昏 · 程序纹理", p: [-26, 8.13, -374], yaw: 0.1, pitch: 0.3, look: true },
  { g: "太和殿广场", n: "太和殿月台", sub: "三台之上", f: [0, -387.9], side: "S", hw: 27, h: 27, y: 8.13, d: [10, 30] },
  { g: "太和殿广场", n: "体仁阁", f: [89.2, -298.7], side: "W", hw: 22, h: 24, y: 0, d: [25, 58] },
  { g: "太和殿广场", n: "弘义阁", f: [-88.9, -298.7], side: "E", hw: 22, h: 24, y: 0, d: [25, 58] },
  { g: "太和殿广场", n: "左翼门", f: [99.0, -354.9], side: "W", hw: 12, h: 13, y: 0, d: [14, 40] },
  { g: "太和殿广场", n: "右翼门", f: [-99.0, -354.9], side: "E", hw: 12, h: 13, y: 0, d: [14, 40] },
  { g: "太和殿广场", n: "中左门", f: [77.0, -387.0], side: "S", hw: 12, h: 11, y: 0, d: [12, 34] },
  { g: "太和殿广场", n: "中右门", f: [-77.0, -387.0], side: "S", hw: 12, h: 11, y: 0, d: [12, 34] },
  { g: "太和殿广场", n: "东南崇楼", sub: "院内", f: [105.95, -202.9], side: "N", hw: 9, h: 19, y: 0, d: [18, 40] },
  { g: "三台", n: "中和殿", f: [0, -452.5], side: "S", hw: 13, h: 19.7, y: 8.13, d: [6, 30] },
  { g: "三台", n: "保和殿", f: [0, -516.9], side: "S", hw: 25, h: 22.9, y: 8.13, d: [6, 40] },
  { g: "殿内", n: "太和殿 · 殿内", sub: "南侧望宝座", p: [0, 9.09, -396.05], yaw: 0, pitch: 0.1 },
  { g: "殿内", n: "中和殿 · 殿内", sub: "南侧望宝座", p: [0, 9.54, -458.75], yaw: 0, pitch: 0.06 },
  { g: "殿内", n: "保和殿 · 殿内", sub: "南侧望宝座", p: [0, 9.44, -523.75], yaw: 0, pitch: 0.08 },
  { g: "殿内", n: "乾清宫 · 殿内", sub: "南侧望宝座", p: [0, 2.4, -717.9], yaw: 0, pitch: 0.1 },
  { g: "殿内", n: "交泰殿 · 殿内", sub: "南侧望宝座", p: [0, 2.4, -756.2], yaw: 0, pitch: 0.08 },
  { g: "殿内", n: "坤宁宫 · 殿内", sub: "明间望隔断", p: [0, 2.4, -792.5], yaw: -Math.PI / 2, pitch: 0.02 },
  { g: "殿内", n: "钦安殿 · 殿内", sub: "南侧望神台", p: [0, 1.7, -897.4], yaw: 0, pitch: 0.1 },
  { g: "三台", n: "后左门", f: [75.0, -522.0], side: "S", hw: 12, h: 11, y: 0, d: [12, 34] },
  { g: "三台", n: "后右门", f: [-75.0, -522.0], side: "S", hw: 12, h: 11, y: 0, d: [12, 34] },
  { g: "三台", n: "东北崇楼", f: [107.98, -518.9], side: "S", hw: 9, h: 18, y: 0, d: [18, 40] },
  { g: "后三宫", n: "景运门", sub: "横街东", f: [99.7, -580.8], side: "W", hw: 11, h: 12, y: 0, d: [14, 40] },
  { g: "后三宫", n: "隆宗门", sub: "横街西", f: [-104.5, -580.3], side: "E", hw: 11, h: 12, y: 0, d: [14, 40] },
  { g: "后三宫", n: "乾清门广场", sub: "保和殿北 · 望乾清门", p: [0, 0, -570], yaw: 0, pitch: 0.06 },
  { g: "后三宫", n: "乾清门", f: [0, -612.5], side: "S", hw: 19, h: 16, y: 0, d: [14, 40] },
  { g: "后三宫", n: "内左门", p: [62.4, 0, -612], yaw: 0, pitch: 0.12 },
  { g: "后三宫", n: "内右门", p: [-65.4, 0, -612], yaw: 0, pitch: 0.12 },
  { g: "后三宫", n: "日精门", sub: "东庑", p: [40, 0, -656.2], yaw: -Math.PI / 2, pitch: 0.1 },
  { g: "后三宫", n: "月华门", sub: "西庑", p: [-40, 0, -655.8], yaw: Math.PI / 2, pitch: 0.1 },
  { g: "后三宫", n: "乾清宫", sub: "甬路上", p: [0, 1.5, -662], yaw: 0, pitch: 0.12 },
  { g: "后三宫", n: "交泰殿", sub: "台基东侧", p: [34, 0, -760.8], yaw: Math.PI / 2, pitch: 0.14 },
  { g: "后三宫", n: "坤宁宫", sub: "北面 · 坤宁门内", p: [0, 0, -818], yaw: Math.PI, pitch: 0.2 },
  { g: "御花园", n: "坤宁门", sub: "北面", p: [0, 0, -852], yaw: Math.PI, pitch: 0.08 },
  { g: "御花园", n: "御花园", sub: "望钦安殿", p: [0, 0, -846], yaw: 0, pitch: 0.06 },
  { g: "御花园", n: "天一门", p: [0, 0, -858], yaw: 0, pitch: 0.06 },
  { g: "御花园", n: "钦安殿", sub: "天一门内", p: [0, 0, -877], yaw: 0, pitch: 0.14 },
  { g: "御花园", n: "万春亭", f: [52.5, -869.4], side: "S", hw: 7, h: 12, y: 0, d: [10, 26] },
  { g: "御花园", n: "千秋亭", f: [-54.6, -868.6], side: "S", hw: 7, h: 12, y: 0, d: [10, 26] },
  { g: "御花园", n: "浮碧亭", f: [53.4, -899.9], side: "S", hw: 5, h: 8, y: 0, d: [8, 20] },
  { g: "御花园", n: "澄瑞亭", f: [-53.5, -899.5], side: "S", hw: 5, h: 8, y: 0, d: [8, 20] },
  { g: "御花园", n: "堆秀山", p: [29, 0, -893], yaw: 0, pitch: 0.18 },
  { g: "御花园", n: "御景亭", sub: "堆秀山顶 · 蹬道南口望亭", p: [36, 0, -902], yaw: 0.5, pitch: 0.3 },
  { g: "御花园", n: "御景亭顶", sub: "山顶平台 · 望神武门", p: [29.1, 9.05, -908.5], yaw: 0, pitch: 0.05 },
  { g: "御花园", n: "绛雪轩", p: [46, 0, -851.8], yaw: -Math.PI / 2, pitch: 0.08 },
  { g: "御花园", n: "养性斋", p: [-46, 0, -850.6], yaw: Math.PI / 2, pitch: 0.1 },
  { g: "御花园", n: "承光门", sub: "钦安殿后", p: [0, 0, -909.6], yaw: 0, pitch: 0.12 },
  { g: "御花园", n: "顺贞门", p: [-1, 0, -915.6], yaw: 0, pitch: 0.1 },
  { g: "御花园", n: "神武门", sub: "顺贞门内 · 望城台与城楼", p: [0, 0, -915.2], yaw: 0, pitch: 0.42 },
  { g: "御花园", n: "神武门城楼", sub: "城台上南台面", p: [20, 9.05, -932], yaw: 1.05, pitch: 0.2 },
  { g: "御花园", n: "神武门 · 西墙顶", sub: "北宫墙顶 · 东望城楼全貌", p: [-48, 9.2, -937.5], yaw: -Math.PI / 2, pitch: 0.12 },   // hark1 2026-12-17: ground lanes cannot show the whole 城楼
];
TP.push(...B_TP);   // B 区 东六宫 快速定位 (hark2)
const TP_SIDE = { S: [0, 1, 0], N: [0, -1, Math.PI], E: [1, 0, Math.PI / 2], W: [-1, 0, -Math.PI / 2] };
async function loadAround(x, z) {
  const jobs = [];
  for (const a of streamer.areas) {
    const b = a.box, d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
    if (a.state === "off" && d < q.areaLoad) jobs.push(streamer.ensureArea(a));
    else if (a.state === "loading") jobs.push(new Promise((r) => { const t0 = Date.now(); const t = setInterval(() => { if (a.state === "on" || Date.now() - t0 > 6000) { clearInterval(t); r(); } }, 50); })); // Muse 2026-12-23: never wait forever on a slow area; streamer keeps loading after arrival
  }
  await Promise.all(jobs);
}
function tpSpot(e) {
  const ok = (x, z, y0) => { const y = world.floorAt(x, z, y0 + 0.05); return Math.abs(y - y0) < 0.35 && !world.blocked(x, z, y) ? y : null; };
  if (e.p) { const y = ok(e.p[0], e.p[2], e.p[1]); return { p: [e.p[0], y == null ? e.p[1] : y, e.p[2]], yaw: e.yaw, pitch: e.pitch || 0 }; }
  const [sx, sz, yaw] = TP_SIDE[e.side];
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), th = tv * camera.aspect;
  const want = 1.08 * Math.max((e.hw + 2.5) / th, (e.h - EYE) / tv);
  const d0 = Math.max(e.d[0], Math.min(e.d[1], want));
  const tries = [d0]; for (let s = 0.5; s <= e.d[1] - e.d[0] + 0.5; s += 0.5) { if (d0 - s >= e.d[0]) tries.push(d0 - s); if (d0 + s <= e.d[1]) tries.push(d0 + s); }
  for (const d of tries) {
    const x = e.f[0] + sx * d, z = e.f[1] + sz * d, y = ok(x, z, e.y);
    if (y == null) continue;
    return { p: [x, y, z], yaw, pitch: Math.max(0, Math.min(0.3, Math.atan2(e.h * 0.4 + e.y - (y + EYE), d))) };
  }
  return null;
}
// 写实化 sample light (data/look.js): on at the sample spot / ?look=1, off when another spot or a time preset is picked
function setLook(on) {
  env.look = on ? LOOK : null;
  if (on) { env.mode = "manual"; env.manualMin = LOOK.dusk.minute; if (typeof syncEnvUi === "function") syncEnvUi(); }
  const sh = env.sun.shadow, want = on && q.shadows ? Math.max(q.shadows, LOOK.shadow.mapSize) : q.shadows;
  if (q.shadows && sh.mapSize.x !== want) { sh.mapSize.set(want, want); if (sh.map) { sh.map.dispose(); sh.map = null; } }
  sh.bias = on ? LOOK.shadow.bias : -0.0005; sh.normalBias = on ? LOOK.shadow.normalBias : 0.05;
}
async function tpGo(e) {
  setLook(!!e.look);
  const c = e.p ? [e.p[0], e.p[2]] : [e.f[0], e.f[1]];
  await loadAround(c[0], c[1]);
  const s = tpSpot(e);
  if (!s) { toast("此处暂时无法到达"); return; }
  player.place(s.p[0], s.p[1], s.p[2], s.yaw, s.pitch);
  closePanels();
}
function buildTp() {
  const body = $("tpBody"); let grp = null, grid = null;
  for (const e of TP) {
    if (e.g !== grp) { grp = e.g; const h = document.createElement("p"); h.className = "grp"; h.textContent = grp; body.appendChild(h); grid = document.createElement("div"); grid.className = "grid"; body.appendChild(grid); }
    const b = document.createElement("button"); b.type = "button"; b.textContent = e.n;
    if (e.sub) { const s = document.createElement("small"); s.textContent = e.sub; b.appendChild(s); }
    b.addEventListener("click", (ev) => { ev.stopPropagation(); tpGo(e); });
    grid.appendChild(b);
  }
}

// ---------------------------------------------------------------- UI: panels, time / season / weather controls
const toastEl = $("toast"); let toastT = 0;
function toast(t) { toastEl.textContent = t; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (toastEl.hidden = true), 2200); }
function closePanels() { for (const id of ["tp", "env", "info"]) $(id).hidden = true; }
for (const [btn, id] of [["btnTp", "tp"], ["btnEnv", "env"], ["btnInfo", "info"]]) $(btn).addEventListener("click", (e) => { e.stopPropagation(); const open = $(id).hidden; closePanels(); $(id).hidden = !open; if (document.pointerLockElement) document.exitPointerLock(); });
for (const el of document.querySelectorAll("[data-close]")) el.addEventListener("click", closePanels);
for (const el of document.querySelectorAll(".panel")) el.addEventListener("click", (e) => e.stopPropagation());
const setSeg = (name, val) => { for (const b of document.querySelectorAll(`[data-${name}]`)) b.classList.toggle("on", b.dataset[name] === val); };
for (const b of document.querySelectorAll("[data-time]")) b.addEventListener("click", () => {
  const v = b.dataset.time;
  if (env.look) setLook(false);
  if (v === "real") env.mode = "real"; else { env.mode = "manual"; env.manualMin = PRESETS[v]; $("timeSlider").value = env.manualMin; }
  syncEnvUi();
});
$("timeSlider").addEventListener("input", (e) => { env.mode = "manual"; env.manualMin = +e.target.value; syncEnvUi(); });
for (const b of document.querySelectorAll("[data-season]")) b.addEventListener("click", () => { env.seasonMode = b.dataset.season; syncEnvUi(); });
for (const b of document.querySelectorAll("[data-weather]")) b.addEventListener("click", () => { env.weather = b.dataset.weather; syncEnvUi(); });
$("partToggle").addEventListener("change", (e) => env.setParticles(e.target.checked));
function syncEnvUi() {
  const t = env.mode === "real" ? "real" : Object.keys(PRESETS).find((k) => PRESETS[k] === env.manualMin) || "";
  setSeg("time", t); setSeg("season", env.seasonMode); setSeg("weather", env.weather);
  $("timeSlider").classList.toggle("dim", env.mode === "real");
}
const pad = (n) => String(n).padStart(2, "0");
const SEASON_ZH = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" };
function envText(i) {
  const now = beijingParts(new Date());
  $("bjNow").textContent = `${now.y}年${now.mo}月${now.d}日 ${pad(now.h)}:${pad(now.mi)}:${pad(now.s)}`;
  $("envNow").textContent = `场景时间 ${pad(i.bj.h)}:${pad(i.bj.mi)}（北京）· 太阳高度 ${i.el.toFixed(1)}° 方位 ${i.az.toFixed(1)}° · 月亮 ${i.moonEl.toFixed(0)}°（亮面 ${(i.moonIllum * 100).toFixed(0)}%）· ${SEASON_ZH[i.season]}${env.seasonMode === "auto" ? "（自动）" : ""}`;
  $("infoTime").textContent = $("bjNow").textContent;
  const L = env.live, WZ = { clear: "晴", cloudy: "阴", fog: "雾", rain: "雨", snow: "雪" };
  const lv = L.state === "ok" ? `${L.wx.zh} ${L.temp != null ? L.temp.toFixed(1) + "°C" : ""}（北京 ${L.at} 观测）` : L.state === "failed" ? "暂时获取不到，按季节默认显示" : "获取中……";
  $("infoWx").textContent = lv;
  $("envLive").textContent = `北京实况：${lv}` + (env.weather === "live" ? ` · 场景按实况显示「${WZ[i.wx.w] || i.wx.w}」` : ` · 场景为手动「${WZ[env.weather]}」`);
}

// ---------------------------------------------------------------- loop, adaptive quality
let last = performance.now(), frames = 0, fpsT = 0, fpsN = 0, fps = 60, lowFor = 0, uiT = 0;
window.__frames = 0;
const ease = (t) => t * t * (3 - 2 * t);
function dropQuality() {
  if (profKey === "high") profKey = "mid"; else if (profKey === "mid") profKey = "low"; else return;
  Object.assign(q, PROFILES[profKey]);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr));
  renderer.shadowMap.enabled = q.shadows > 0; env.sun.castShadow = q.shadows > 0;
  if (q.shadows > 0) { env.sun.shadow.map && env.sun.shadow.map.dispose(); env.sun.shadow.map = null; env.sun.shadow.mapSize.set(q.shadows, q.shadows); }
  scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => (m.needsUpdate = true)); } });
  console.log("v2 quality dropped to", profKey); toast("画质已自动降为「" + q.name + "」以保持流畅");
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  player.update(dt);
  streamer.update(dt, player.pos, ease);
  const info = env.update(dt);
  env.sky.position.copy(camera.position);   // the sky box (±900 m) follows the camera: the axis now runs to z −961
  renderer.render(scene, camera);
  window.__frames = ++frames;
  fpsT += dt; fpsN++;
  if (fpsT > 2) { fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (!Q.get("q") && !window.__noAdapt) { if (fps < (profKey === "high" ? 32 : 24)) lowFor++; else lowFor = 0; if (lowFor >= 2) { dropQuality(); lowFor = 0; } } }
  uiT += dt;
  if (uiT > 0.5) { uiT = 0; envText(info); $("pos").textContent = `${player.pos.x.toFixed(1)}, ${player.pos.y.toFixed(1)}, ${player.pos.z.toFixed(1)} · ${q.name} · ${fps.toFixed(0)} fps`; }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- start
buildTp(); syncEnvUi();
$("partToggle").checked = q.particles > 0; $("partToggle").disabled = q.particles <= 0;
player.place(0, 0, -46, 0, 0.06);
await loadAround(0, -46);
$("load").hidden = true;
requestAnimationFrame(frame);
// debug hooks for the headless tests
if (Q.get("look") === "1") setTimeout(() => tpGo(TP.find((e) => e.look)), 300);
window.__dbg = {
  setLook,
  THREE, renderer, scene, camera, player, world, streamer, env, q, keys: player.keys, BUILDINGS, tpGo, TP, loadAround, PROFILES,
  setProfile(k) { profKey = k; Object.assign(q, PROFILES[k]); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr)); },
  snap(qual) { const t = performance.now(); env.sky.position.copy(camera.position); renderer.render(scene, camera); return { u: renderer.domElement.toDataURL("image/jpeg", qual || 0.9), ms: performance.now() - t }; },
  info() { return { render: renderer.info.render, memory: renderer.info.memory, programs: renderer.info.programs.length, fps, profile: profKey, world: world.n, stream: streamer.summary(), env: env.info }; },
};

// ---- B 区 (hark2, append-only): 分区流式加载 — a teleport loads its target zone first (areas, then the kit halls around the
// landing, one per frame) behind a loading notice, then hands over to the original tpGo, which finds everything built and places.
import { zoneAt, zoneOfBuilding, ZONES, showLoading, hideLoading, nextFrame } from "./zones.js";
{
  const tpGo0 = tpGo;
  tpGo = async function (e) {
    const c = e.p ? [e.p[0], e.p[2]] : [e.f[0], e.f[1]], zn = zoneAt(streamer.areas, c[0], c[1]), nm = ZONES[zn].name;
    streamer.forceZone = zn;
    showLoading(`正在加载${nm}……`); await nextFrame(); await nextFrame();
    try {
      await loadAround(c[0], c[1]);
      const R = q.kitBuild * 0.7, near = streamer.bld.filter((b) => !b.group && streamer.zoneAllowed(zoneOfBuilding(b)) && Math.hypot(b.S.page.x - c[0], b.S.page.z - c[1]) < R)
        .sort((a, b) => Math.hypot(a.S.page.x - c[0], a.S.page.z - c[1]) - Math.hypot(b.S.page.x - c[0], b.S.page.z - c[1]));
      const tNear = performance.now(); for (let i = 0; i < near.length; i++) { if (i > 2 && performance.now() - tNear > 900) break; showLoading(`正在加载${nm}…… ${i + 1}/${near.length}`); await nextFrame(); streamer.buildOne(near[i]); } // Muse: cap pre-build; rest stream in after arrival
    } finally { hideLoading(); }
    return tpGo0(e);
  };
  window.__dbg.tpGo = tpGo;
}

// ---- B 区 (hark2, append-only): 护城河 trench — cut the moat out of the ground plane above, add water and 驳岸 (js/bground.js)
import { installMoat } from "./bground.js";
installMoat(THREE, scene);

// ---- A 区 (hark1, append-only, 2026-12-18): 小地图 + 脱困 + 活动范围修正 (js/hark1_nav.js)
import { installNav } from "./hark1_nav.js";
import { installSeals } from "./hark1_seal.js";
installSeals(world);   // 卡死点封堵（见 js/hark1_seal.js 的坐标与原因）
{
  const nav = installNav({ THREE, player, world, streamer, TP, getTpGo: () => tpGo, camera, toast });
  let navLast = performance.now();
  const navFrame = (now) => { nav.tick(Math.min(0.1, (now - navLast) / 1000)); navLast = now; requestAnimationFrame(navFrame); };
  requestAnimationFrame(navFrame);
  window.__dbg.nav = nav;
}
// ---- A 区 (hark1, append-only, 2026-12-18 最终轮): 天一门前后补石阶（门核对发现走不过去，见 js/hark1_doors.js）
import { installDoorSteps } from "./hark1_doors.js";
installDoorSteps(THREE, scene, world);
// ---- A 区 (hark1, append-only, 2026-12-18): 内金水河露出水面（地面挖开河道）并换成护城河同款水面 (js/hark1_water.js)
import { installJinshuiWater } from "./hark1_water.js";
installJinshuiWater(THREE, scene);

// ---- NPC 样板 (Muse)
import { installNPC } from "./npc.js";
installNPC(THREE, scene);

// ---- B 区 (hark2, append-only, 2026-12-19 NPC 一期 顺手小修): 传送掉帧. After the zone loader above places the player, the halls between
// 0.7× and 1× of their build radius were still built one per frame after arrival (1–4 halls, up to ~110 ms each, measured headless) and the
// new materials compiled their shaders on the first frames. Now, behind the same loading notice: build the halls the streamer would
// build at the landing (nearest first, capped at ~1.2 s of JS work), compile the scene's shaders for the landing camera and upload its textures, then hide the notice.
import { holdLoading } from "./zones.js";
{
  const tpGo2 = tpGo;
  tpGo = async function (e) {
    holdLoading(true);
    try {
      await tpGo2(e);
      const p = player.pos, R = (b) => Math.hypot(p.x - b.S.page.x, p.z - b.S.page.z), todo = streamer.bld.filter((b) => b.state === "far" && streamer.zoneAllowed(zoneOfBuilding(b)) &&
        R(b) < q.kitBuild + Math.max(0, (b.S.nearDist || 100) - 100) * 1.2 + 20).sort((a, b) => R(a) - R(b));
      showLoading("正在准备画面……"); await nextFrame();
      const t0 = performance.now(); let n = 0;   // nearest first, at most ~1.2 s of building here; the streamer builds the rest as before
      for (const b of todo) { if (performance.now() - t0 > 350) break; if (b.state === "far") { streamer.buildOne(b); n++; } }   // ≤ ~1.2 s of JS work, no frame waits between halls
      await nextFrame();
      const t1 = performance.now();
      env.sky.position.copy(camera.position); camera.updateMatrixWorld();
      // Muse 2026-12-23: renderer.compile(scene)+initTexture(all visible) behind the notice was the long stall
      // (bake-patched shaders are heavy). Defer to idle time after arrival; first frames compile on demand.
      const seen = new Set();
      const warm = () => { try { renderer.compile(scene, camera); scene.traverseVisible((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ["map", "normalMap", "roughnessMap", "aoMap", "emissiveMap"]) { const t = m[k]; if (t && !seen.has(t)) { seen.add(t); renderer.initTexture(t); } } }); } catch (e) {} };
      if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 3000 }); else setTimeout(warm, 600);
      window.__tpWarm = { built: n, left: todo.length - n, buildMs: Math.round(t1 - t0), warmMs: Math.round(performance.now() - t1), textures: seen.size };
    } finally { holdLoading(false); hideLoading(); }
  };
  window.__dbg.tpGo = tpGo;
}

// ---- B 区 (hark2, append-only, 2026-12-20): js/skyclock.js — sky stays on real Beijing time by default, presets / slider as before (sky only;
// the NPC 宫中 clock stays independent); night / twilight brightness floors; ?hour=HH:MM / ?time=HH:MM opens with that manual sky time;
// opt-in ?sky=palace puts the sky on the NPC 宫中 clock (?sky=astro: same, without the 「日出于卯」 morning offset).
import { installSkyClock } from "./skyclock.js";
window.__dbg.sky = installSkyClock({ THREE, env, Q });

// ---- hark2 (append-only, 2026-12-22): 天气接口（Open-Meteo）停用. index.html sets window.__noLive before this module, so js/env.js never
// fetches (its 15-min fetch is gated on !noLive); the scene weather starts on the season default 晴 instead of 「实况」, the 「实况」 button and
// the 「北京实况」 lines are hidden, and the notes no longer promise live weather.
{
  env.noLive = true; if (env.weather === "live") env.weather = "clear";
  for (const b of document.querySelectorAll('[data-weather="live"]')) b.hidden = true;
  $("envLive").hidden = true;
  const wx = $("infoWx"); if (wx && wx.parentElement) wx.parentElement.hidden = true;
  for (const p of document.querySelectorAll("#env p.note")) {
    if (p.textContent.startsWith("「实况」")) p.textContent = "天气默认为「晴」（实况天气接口已停用）。「晴 / 雨 / 雪」为手动。「自动」按北京日期取季节（3–5月春、6–8月夏、9–11月秋、12–2月冬）。冬季只有在下雪（手动「雪」）时才有积雪；下雪时积雪逐渐加厚，雨天地面逐渐变湿发暗并有反光。殿内、门洞、城台门洞、廊下和檐下不落雨雪，也不湿、不积雪。粒子数量随画质档位自动减少，可关闭。";
    else if (/Open-Meteo/.test(p.textContent)) p.hidden = true;
  }
  for (const li of document.querySelectorAll("li")) if (/^实况天气：/.test(li.textContent)) li.textContent += "（本版已停用，不再请求天气接口）";
  syncEnvUi();
}

// ---- hark2 (append-only, 2026-12-22): 快速定位 as tabs. The panel had every spot of every group in one long list; it is rebuilt here as a row
// of group tabs (TP entries' g, in their order, plus 「人物」 from js/npc.js; the row scrolls sideways on a phone) over the grid of the chosen
// group. 「宫城内院落」 is split by where its spots are (西路 / 东路 / 北路, by x / z; est. boundaries). The last tab used is kept (localStorage)
// and opened next time. A tap on a spot calls the same tpGo as before.
{
  const body = $("tpBody"), KEY = "gugong.tpTab";
  const st = document.createElement("style");
  st.textContent = "#tp .tpTabs{display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;white-space:nowrap;padding:2px 0 8px;margin:0 0 4px;touch-action:pan-x;-webkit-overflow-scrolling:touch;scrollbar-width:thin;border-bottom:1px solid rgba(214,178,110,.3)}"
    + "#tp .tpTabs button{flex:0 0 auto;pointer-events:auto;font:inherit;font-size:14px;color:#f7f0e3;background:rgba(40,24,16,.72);border:1px solid rgba(214,178,110,.55);border-radius:8px;padding:6px 11px}"
    + "#tp .tpTabs button.on{background:rgba(150,38,26,.92);border-color:#e8c987}#tp .tpTabs button small{font-size:11px;opacity:.7;margin-left:3px}#tp .tpPane{padding-top:4px}";
  document.head.appendChild(st);
  const inner = (e) => { const x = e.p ? e.p[0] : e.f[0], z = e.p ? e.p[2] : e.f[1]; return z < -830 ? "宫城内院落 · 北路" : x < 0 ? "宫城内院落 · 西路" : "宫城内院落 · 东路"; };
  const groupOf = (e) => (e.g === "宫城内院落" && TP.filter((t) => t.g === e.g).length > 14 ? inner(e) : e.g);
  const G = new Map(); for (const e of TP) { const g = groupOf(e); if (!G.has(g)) G.set(g, []); G.get(g).push(e); }
  const people = !!window.__npc && !!window.__npc.fillPeople;
  const names = (people ? ["人物"] : []).concat([...G.keys()]);
  body.textContent = "";
  const tabs = document.createElement("div"); tabs.className = "tpTabs"; tabs.setAttribute("role", "tablist");
  const pane = document.createElement("div"); pane.className = "tpPane";
  body.append(tabs, pane);
  let cur = null;
  function show(name) {
    if (!names.includes(name)) name = names.includes("午门") ? "午门" : names[0];
    cur = name; try { localStorage.setItem(KEY, name); } catch (e) {}
    for (const b of tabs.children) { const on = b.dataset.g === name; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); if (on && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    pane.textContent = ""; const grid = document.createElement("div"); grid.className = "grid"; pane.appendChild(grid);
    if (name === "人物") { grid.dataset.people = "1"; window.__npc.fillPeople(); return; }
    for (const e of G.get(name)) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = e.n;
      if (e.sub) { const s = document.createElement("small"); s.textContent = e.sub; b.appendChild(s); }
      b.addEventListener("click", (ev) => { ev.stopPropagation(); tpGo(e); });
      grid.appendChild(b);
    }
  }
  for (const n of names) {
    const b = document.createElement("button"); b.type = "button"; b.dataset.g = n; b.setAttribute("role", "tab"); b.textContent = n.replace("宫城内院落 · ", "院落·");
    const c = n === "人物" ? null : G.get(n).length; if (c) { const s = document.createElement("small"); s.textContent = c; b.appendChild(s); }
    b.addEventListener("click", (ev) => { ev.stopPropagation(); show(n); });
    tabs.appendChild(b);
  }
  let last = null; try { last = localStorage.getItem(KEY); } catch (e) {}
  show(last || "午门");
  $("btnTp").addEventListener("click", () => setTimeout(() => { if (cur === "人物") window.__npc.fillPeople(); const on = tabs.querySelector(".on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "nearest" }); }, 0));
  window.__dbg.tpTabs = { names, show, counts: Object.fromEntries([...G].map(([k, v]) => [k, v.length])) };
}

// ---- hark2 (append-only, 2026-12-22, 实验分支 B-hark2-bake): 西六宫 试点 — 宫墙 / 宫门 做旧 (js/bbake.js) + 院落遮挡剔除 + 远景简模 HLOD
// (js/bexp.js). ?nobake / ?noocc / ?nohlod / ?nosplit switch the parts off for before / after comparisons.
import { installBExp } from "./bexp.js";
installBExp({ THREE, renderer, scene, camera, streamer, world, Q, base: "tex/" });

// ---- Muse (append-only, 2026-12-27): 陈设按殿近显远隐 + 传送遮罩下预显目标殿陈设 (Ethan)
// js/props.js 的 99 处陈设 + 奉先殿/毓庆宫/斋宫已按殿成组; 每 150ms 按玩家位置显隐 (滞回防闪).
// 传送时在全屏加载遮罩 (js/zones.js showLoading) 下先把落点附近陈设显出来再揭遮罩, 不闪现.
import { furnishTick, FURNISH } from "./props.js";
{
  let lastT = 0;
  const tick = (now) => {
    if (now - lastT > 150) { lastT = now; furnishTick(player.pos.x, player.pos.z); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const tpGo3 = tpGo;
  tpGo = async function (e) {
    holdLoading(true);
    try {
      await tpGo3(e);
      showLoading("正在准备画面……");
      furnishTick(player.pos.x, player.pos.z);   // 落点陈设预显 (遮罩下)
      await nextFrame(); await nextFrame();      // 等一帧真正画出来
    } finally { holdLoading(false); hideLoading(); }
  };
  window.__dbg.tpGo = tpGo;
  window.__dbg.furnish = { FURNISH, furnishTick }; window.__dbg.showLoading = showLoading; window.__dbg.hideLoading = hideLoading;
}
