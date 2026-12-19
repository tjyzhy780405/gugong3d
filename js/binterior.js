// 殿内陈设细化 (hark2, 2026-12-18 内景细化 样板: 太和殿). Replaces the box-built 宝座 / 屏风 / 仙鹤 / 香炉 of js/interior.js with
// shaped, procedurally textured pieces; 金柱 / 金砖 / 藻井 / 地平床 stay exactly as js/interior.js builds them. Nothing in interior.js is
// edited: world.js (append-only) calls installBInterior(Streamer), which wraps buildOne — for a hall in REFINE it builds the stock
// interior unmerged with the 屏风 / 陈设 switched off, drops the stock 宝座, adds the refined set, then merges every part by material.
// Colliders are untouched (computed at startup from the same data). All textures are drawn on Canvas here (龙纹 / 云纹 / 山水 /
// 铜锈); no external image or model. Sizes and shapes est. — reference: 全景故宫 (pano.dpm.org.cn) 太和殿 殿内, dpm 太和殿 pages.
import { INTERIORS } from "../data/interiors.js";
import { dragon, rng } from "./areas/bjiulong.js";
const THREE = window.THREE;
const REFINE = { taihedian: true };
// 陈设 layout after 全景故宫 太和殿宝座 (pano.dpm.org.cn, viewed 2026-12-18): 地平床 carries only the 宝座 + 屏风 (+ 脚踏); 仙鹤 ×2 stand on
// the floor at the outer ends of the carpet in front of the 地平床, 香亭 ×2 by the stair openings, 三足鼎 ×3 in a row further south.
// (宝象 ×2 / 甪端 ×2 are in the panorama too — not in this sample.) Positions est.; hall-local x east, z south (front).
const LAYOUT = {
  taihedian: [["crane", -4.9, -4.2], ["crane", 4.9, -4.2], ["xiangting", -2.05, -4.0], ["xiangting", 2.05, -4.0],
              ["censer", -3.3, -1.7], ["censer", 0, -1.5], ["censer", 3.3, -1.7]],
};
if (!/[?&]nobint\b/.test(location.search)) for (const k in LAYOUT) if (INTERIORS[k]) INTERIORS[k].decor = LAYOUT[k];

// ------------------------------------------------------------------------------------------------ textures
function nrmFrom(hc, S) {   // height canvas → normal-map canvas
  const W = hc.width, H = hc.height, d = hc.getContext("2d").getImageData(0, 0, W, H).data, out = document.createElement("canvas");
  out.width = W; out.height = H; const oc = out.getContext("2d"), im = oc.createImageData(W, H), hv = (x, y) => d[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (hv(x + 1, y) - hv(x - 1, y)) * S, dy = (hv(x, y + 1) - hv(x, y - 1)) * S, l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    im.data[i] = (-dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  oc.putImageData(im, 0, 0); return out;
}
function tex(cv, srgb, rep) {
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) { if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding; else t.colorSpace = THREE.SRGBColorSpace; }
  if (rep) t.repeat.set(rep[0], rep[1]); return t;
}
function blurred(hc, px) { const o = document.createElement("canvas"); o.width = hc.width; o.height = hc.height; const c = o.getContext("2d"); c.filter = `blur(${px}px)`; c.drawImage(hc, 0, 0); return o; }
function cloudCurl(c, h, x, y, s, col, hcol) {   // 如意 / 祥云 curl cluster
  for (let k = 0; k < 4; k++) {
    const px = x + (k - 1.5) * s * 0.5, py = y + Math.sin(k * 2.1) * s * 0.2, r = s * (0.3 + 0.06 * (k % 2));
    if (c) { c.strokeStyle = col; c.lineWidth = Math.max(2, s * 0.09); c.beginPath(); c.arc(px, py, r, 0.2, 5.6); c.stroke(); c.beginPath(); c.arc(px + r * 0.25, py - r * 0.1, r * 0.45, 3.0, 8.5); c.stroke(); }
    if (h) { h.strokeStyle = hcol || "#e0e0e0"; h.lineWidth = Math.max(3, s * 0.12); h.beginPath(); h.arc(px, py, r, 0.2, 5.6); h.stroke(); }
  }
}
// 古金 / 暗金 (2026-12-18 user feedback: the sample's gold was too 明黄 and glaring): desaturated, darker gold with a metal sheen.
// One palette for every gilt surface of a refined hall — carved gold, the 屏风 picture, the 包金柱 and the stock gilt bands / rails.
const GOLD = { g0: "#7c5e2c", g1: "#957338", g2: "#6c5126", line: "rgba(48,32,10,0.85)", dragon: ["#a9884a", "#4a3410"],
  plain: 0x7a5c2c, plainD: 0x6a4f25, emissive: 0x070401, metal: 0.72, rough: 0.42, env: 0.75 };
const TX = {};
// 金漆 雕龙云纹 (宝座, 屏帽, 脚踏): gold ground, coiled dragon + cloud curls in relief. 512², tiles.
function carveGold() {
  if (TX.gold) return TX.gold;
  const W = 512, C = document.createElement("canvas"), Hc = document.createElement("canvas"); C.width = Hc.width = W; C.height = Hc.height = W;
  const c = C.getContext("2d"), h = Hc.getContext("2d"), R = rng(31);
  const g = c.createLinearGradient(0, 0, W, W); g.addColorStop(0, GOLD.g0); g.addColorStop(0.5, GOLD.g1); g.addColorStop(1, GOLD.g2);
  c.fillStyle = g; c.fillRect(0, 0, W, W); h.fillStyle = "#202020"; h.fillRect(0, 0, W, W);
  for (let i = 0; i < 26; i++) cloudCurl(c, h, R() * W, R() * W, 30 + R() * 26, GOLD.line, "#9a9a9a");
  for (const [x, y, d, ph] of [[150, 170, 1, 0.3], [370, 360, -1, 2.1]]) dragon(c, h, x, y, 300, 260, GOLD.dragon, d, ph, R, false);
  // engraved 回纹 border band top + bottom (tiles vertically as a frieze)
  c.strokeStyle = GOLD.line; c.lineWidth = 3; h.strokeStyle = "#cfcfcf"; h.lineWidth = 4;
  for (const y0 of [6, W - 30]) for (let x = 0; x < W; x += 32) for (const ctx of [c, h]) { ctx.beginPath(); ctx.moveTo(x + 4, y0 + 22); ctx.lineTo(x + 4, y0 + 4); ctx.lineTo(x + 26, y0 + 4); ctx.lineTo(x + 26, y0 + 18); ctx.lineTo(x + 12, y0 + 18); ctx.lineTo(x + 12, y0 + 10); ctx.lineTo(x + 20, y0 + 10); ctx.stroke(); }
  const m = new THREE.MeshStandardMaterial({ map: tex(C, true), normalMap: tex(nrmFrom(blurred(Hc, 1.5), 6), false), normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: GOLD.rough, metalness: GOLD.metal, emissive: GOLD.emissive, envMapIntensity: GOLD.env, name: "bint_carvegold" });
  return (TX.gold = m);
}
// 屏风 心: 金地 青绿山水 + 祥云 (one picture over all panels; each panel takes its slice by UV). 2048 × 1024.
function shanshui() {
  if (TX.ss) return TX.ss;
  const W = 2048, H = 1024, C = document.createElement("canvas"), Hc = document.createElement("canvas"); C.width = Hc.width = W; C.height = Hc.height = H;
  const c = C.getContext("2d"), h = Hc.getContext("2d"), R = rng(77);
  const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, GOLD.g0); sky.addColorStop(0.55, GOLD.g1); sky.addColorStop(1, GOLD.g2);
  c.fillStyle = sky; c.fillRect(0, 0, W, H); h.fillStyle = "#303030"; h.fillRect(0, 0, W, H);
  // ridges: far blue, middle green, near dark green with 皴 strokes
  const ridge = (base, amp, col, edge, hv, seed) => {
    const r = rng(seed); c.fillStyle = col; h.fillStyle = hv; c.beginPath(); h.beginPath(); c.moveTo(0, H); h.moveTo(0, H);
    let y = base; const pts = [];
    for (let x = 0; x <= W; x += 8) { y = base - amp * (0.5 + 0.5 * Math.sin(x / 210 + seed) * Math.sin(x / 77 + seed * 2)) - amp * 0.35 * r(); pts.push([x, y]); c.lineTo(x, y); h.lineTo(x, y); }
    c.lineTo(W, H); h.lineTo(W, H); c.fill(); h.fill();
    c.strokeStyle = edge; c.lineWidth = 2; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke();
    for (let k = 0; k < 140; k++) { const [a, b] = pts[Math.floor(r() * pts.length)]; c.beginPath(); c.moveTo(a, b + 6); c.lineTo(a - 10 - r() * 20, b + 40 + r() * 60); c.stroke(); }   // 皴
  };
  ridge(H * 0.48, 260, "#86652f", "#3e2a0e", "#707070", 1.3);
  ridge(H * 0.66, 230, "#957238", "#3a270c", "#9a9a9a", 2.7);
  ridge(H * 0.86, 170, "#a58040", "#33220a", "#c4c4c4", 4.1);
  // water + bridge band at the bottom
  c.fillStyle = "#86662f"; c.fillRect(0, H * 0.9, W, H * 0.1); c.strokeStyle = GOLD.line; c.lineWidth = 2;
  for (let k = 0; k < 60; k++) { const x = R() * W, y = H * 0.91 + R() * H * 0.08; c.beginPath(); c.arc(x, y, 10, 3.5, 5.9); c.stroke(); }
  // pines on the near ridge
  for (let k = 0; k < 40; k++) {
    const x = R() * W, y = H * 0.62 + R() * H * 0.22, s = 18 + R() * 20;
    c.strokeStyle = "#3e2a0e"; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y + s * 1.6); c.lineTo(x + 4, y); c.stroke();
    c.fillStyle = "#6b5024"; for (let q = 0; q < 3; q++) { c.beginPath(); c.ellipse(x + (q - 1) * s * 0.6, y - q * s * 0.3, s * 0.7, s * 0.28, 0, 0, 6.28); c.fill(); }
    h.fillStyle = "#c8c8c8"; h.beginPath(); h.ellipse(x, y, s, s * 0.6, 0, 0, 6.28); h.fill();
  }
  // golden 祥云 bands floating over the mountains (raised)
  for (let k = 0; k < 34; k++) { const x = R() * W, y = H * (0.12 + R() * 0.45); c.fillStyle = "rgba(176,142,78,0.95)"; c.beginPath(); c.ellipse(x, y, 70 + R() * 40, 16, 0, 0, 6.28); c.fill(); cloudCurl(c, h, x, y, 44 + R() * 20, GOLD.line, "#ffffff"); }
  // 正龙 in the sky of the centre panel, plus two 升龙 on the next panels (gold, raised)
  dragon(c, h, W * 0.5, H * 0.3, 360, 380, GOLD.dragon, 1, 0.4, R, true);
  for (const [x, d] of [[W * 0.33, 1], [W * 0.67, -1]]) dragon(c, h, x, H * 0.26, 240, 300, GOLD.dragon, d, 1.7, R, false);
  const m = new THREE.MeshStandardMaterial({ map: tex(C, true), normalMap: tex(nrmFrom(blurred(Hc, 2), 7), false), normalScale: new THREE.Vector2(1.3, 1.3),
    roughness: GOLD.rough + 0.04, metalness: GOLD.metal - 0.1, emissive: GOLD.emissive, envMapIntensity: GOLD.env, name: "bint_screen" });
  m.map.wrapS = m.map.wrapT = m.normalMap.wrapS = m.normalMap.wrapT = THREE.ClampToEdgeWrapping;
  return (TX.ss = m);
}
// 铜 (bronze): dark bronze with green-grey 锈 mottling and fine casting relief. 512², tiles.
function bronze() {
  if (TX.br) return TX.br;
  const W = 512, C = document.createElement("canvas"), Hc = document.createElement("canvas"); C.width = Hc.width = W; C.height = Hc.height = W;
  const c = C.getContext("2d"), h = Hc.getContext("2d"), R = rng(5);
  c.fillStyle = "#4b3a26"; c.fillRect(0, 0, W, W); h.fillStyle = "#808080"; h.fillRect(0, 0, W, W);
  for (let i = 0; i < 900; i++) { const x = R() * W, y = R() * W, r = 2 + R() * 14; c.fillStyle = R() < 0.6 ? `rgba(70,96,78,${0.15 + R() * 0.25})` : `rgba(110,82,48,${0.2 + R() * 0.3})`; c.beginPath(); c.arc(x, y, r, 0, 6.28); c.fill(); }
  for (let i = 0; i < 18; i++) cloudCurl(c, h, R() * W, R() * W, 26 + R() * 20, "rgba(40,28,16,0.7)", "#bdbdbd");   // cast 云雷纹
  const m = new THREE.MeshStandardMaterial({ map: tex(C, true), normalMap: tex(nrmFrom(blurred(Hc, 1.2), 4), false), normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.42, metalness: 0.72, envMapIntensity: 1.0, name: "bint_bronze" });
  return (TX.br = m);
}
const PLAIN = {};
function plain(key, o) { return PLAIN[key] || (PLAIN[key] = new THREE.MeshStandardMaterial(o)); }
const lacquer = () => plain("lac", { color: 0x4a0d08, roughness: 0.75, metalness: 0.0, envMapIntensity: 0.4, name: "bint_lacquer_red" });
const crownRed = () => plain("crown", { color: 0xb3150f, roughness: 0.4, name: "bint_crown" });
const cushion = () => plain("cush", { color: 0xa8842e, roughness: 0.9, name: "bint_cushion" });   // 明黄 cushion (muted under the hall light)

// ------------------------------------------------------------------------------------------------ geometry helpers (hall-local)
const add = (g, geo, m, cast = true) => { const me = new THREE.Mesh(geo, m); me.castShadow = cast; me.receiveShadow = true; g.add(me); return me; };
function boxUV(g, m, x0, y0, z0, x1, y1, z1, s = 1) {   // box with world-scaled UVs (so carving keeps its size)
  const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), uv = geo.attributes.uv, n = geo.attributes.normal, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const u = ax > 0.5 ? p.getZ(i) : p.getX(i), v = ay > 0.5 ? p.getZ(i) : p.getY(i); uv.setXY(i, u / s, v / s); }
  geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return add(g, geo, m);
}
function extrude(shape, depth, bevel) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 2, curveSegments: 10 });
  return geo;
}
function scaleUV(geo, s) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / s, uv.getY(i) / s); return geo; }
function lathe(profile, seg = 28) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
function tube(points, r, seg = 24, rs = 8) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, rs, false); }

// ------------------------------------------------------------------------------------------------ 宝座 (髹金漆云龙纹宝座, est.)
function throne(g, T, yt, zt) {
  const G = carveGold(), hw = T.w / 2, hd = T.d / 2, zb = zt - hd, zf = zt + hd, ys = yt + 0.55;
  // 须弥座-style seat base: 圭脚, 下枋, 束腰 (recessed), 上枋; 0.55 m
  boxUV(g, G, -hw - 0.06, yt, zb - 0.06, hw + 0.06, yt + 0.08, zf + 0.06, 0.6);
  boxUV(g, G, -hw - 0.02, yt + 0.08, zb - 0.02, hw + 0.02, yt + 0.18, zf + 0.02, 0.6);
  boxUV(g, G, -hw + 0.08, yt + 0.18, zb + 0.08, hw - 0.08, yt + 0.4, zf - 0.08, 0.5);
  boxUV(g, G, -hw - 0.03, yt + 0.4, zb - 0.03, hw + 0.03, ys, zf + 0.03, 0.6);
  // seat 坐垫 (明黄)
  const cg = new THREE.BoxGeometry(T.w * 0.72, 0.1, T.d * 0.72, 1, 1, 1); cg.translate(0, ys + 0.05, zt + 0.05); add(g, cg, cushion());
  // 靠背 + 围子 (U-shaped, after 全景故宫): three carved back panels, the centre one tallest with a scrolled, pointed 搭脑, the two
  // side ones lower; each side a 围子 panel running forward and stepping down into the arm.
  const bh = T.h - 0.55;
  const crest = (w, hh, peak) => {   // panel outline with a cloud-scroll top
    const s2 = new THREE.Shape(), w2 = w / 2; s2.moveTo(-w2, 0); s2.lineTo(-w2, hh * 0.86);
    s2.quadraticCurveTo(-w2 - 0.06, hh * 0.98, -w2 + 0.1, hh * 1.0);
    s2.quadraticCurveTo(-w2 * 0.4, hh * (peak ? 0.94 : 0.98), -0.12, hh * (peak ? 1.06 : 1.02));
    s2.quadraticCurveTo(0, hh * (peak ? 1.2 : 1.08), 0.12, hh * (peak ? 1.06 : 1.02));
    s2.quadraticCurveTo(w2 * 0.4, hh * (peak ? 0.94 : 0.98), w2 - 0.1, hh * 1.0);
    s2.quadraticCurveTo(w2 + 0.06, hh * 0.98, w2, hh * 0.86); s2.lineTo(w2, 0); s2.closePath(); return s2;
  };
  const cw = T.w * 0.46, sw = (T.w - cw) / 2;
  { const geo = scaleUV(extrude(crest(cw, bh, true), 0.1, 0.02), 0.6); geo.translate(0, ys, zb + 0.02); add(g, geo, G); }
  for (const sx of [-1, 1]) { const geo = scaleUV(extrude(crest(sw, bh * 0.8, false), 0.1, 0.02), 0.6); geo.translate(sx * (cw / 2 + sw / 2), ys, zb + 0.04); add(g, geo, G); }
  // 围子 + 扶手 (y / z profile, extruded in x): high at the back, stepping down, a 龙首 at the front end
  for (const sx of [-1, 1]) {
    const a = new THREE.Shape(), L = T.d - 0.12;
    a.moveTo(0, 0); a.lineTo(L, 0); a.lineTo(L, 0.32); a.quadraticCurveTo(L * 0.62, 0.36, L * 0.5, bh * 0.45); a.quadraticCurveTo(L * 0.25, bh * 0.62, 0.06, bh * 0.66); a.lineTo(0, bh * 0.66); a.closePath();
    const ag = scaleUV(extrude(a, 0.08, 0.015), 0.6); ag.rotateY(-Math.PI / 2); ag.translate(sx * (hw - 0.02) + (sx > 0 ? 0 : 0.08), ys, zb + 0.12); add(g, ag, G);
    // 龙首 at the arm's front end, projecting forward and out
    const head = new THREE.SphereGeometry(0.075, 12, 8); head.scale(0.8, 0.8, 1.4); head.translate(sx * (hw - 0.02), ys + 0.36, zb + 0.12 + L + 0.06); add(g, head, G);
    const snout = new THREE.ConeGeometry(0.045, 0.12, 8); snout.rotateX(Math.PI / 2); snout.translate(sx * (hw + 0.0), ys + 0.35, zb + 0.12 + L + 0.17); add(g, snout, G);
    for (const hx of [-0.03, 0.03]) { const horn = new THREE.ConeGeometry(0.012, 0.1, 5); horn.rotateX(-0.6); horn.translate(sx * (hw - 0.02) + hx, ys + 0.43, zb + 0.12 + L + 0.0); add(g, horn, G); }
  }
  // 蟠龙柱 under the arms' front ends (front corners of the seat), each with a 火焰珠 finial
  for (const sx of [-1, 1]) {
    const px = sx * (hw - 0.06), pz = zf - 0.08, y0p = yt + 0.18, top = ys + 0.5;
    const pg = new THREE.CylinderGeometry(0.05, 0.06, top - y0p, 12); pg.translate(px, (y0p + top) / 2, pz); add(g, pg, G);
    const helix = []; for (let k = 0; k <= 24; k++) { const t = k / 24, a = t * Math.PI * 5; helix.push([px + Math.cos(a) * 0.075, y0p + 0.05 + t * (top - y0p - 0.1), pz + Math.sin(a) * 0.075]); }
    add(g, tube(helix, 0.028, 60, 6), G);
    const fin = lathe([[0, 0], [0.05, 0.03], [0.07, 0.09], [0.045, 0.15], [0.018, 0.21], [0, 0.24]], 12); fin.translate(px, top, pz); add(g, fin, G);
  }
  // 脚踏 (footstool) in front, carved
  boxUV(g, G, -hw * 0.75, yt, zf + 0.1, hw * 0.75, yt + 0.2, zf + 0.55, 0.5);
}

// ------------------------------------------------------------------------------------------------ 屏风 (七扇 金漆, 山水 / 祥云 心, 云纹屏帽)
function screen(g, sc, yt, zs) {
  const G = carveGold(), SS = shanshui(), L = lacquer(), n = sc.panels, mid = (n - 1) / 2, unit = sc.w / (n - 1 + 1.4);   // 中扇 1.4 × wider
  const W_ = (i) => (i === mid ? 1.4 : 1) * unit, X_ = (i) => { let x = -sc.w / 2; for (let q = 0; q < i; q++) x += W_(q); return x; };
  for (let i = 0; i < n; i++) {
    const pw = W_(i), k = Math.abs(i - mid), h = sc.h - k * 0.3 + (k === 0 ? 0.25 : 0), outer = k > (n - 3) / 2, ang = outer ? 0.35 * Math.sign(i - mid) : 0;
    const pg = new THREE.Group(); pg.position.set(X_(i) + pw / 2, yt, zs + (outer ? 0.25 * 0.35 : 0)); pg.rotation.y = -ang; g.add(pg);
    const x0 = -pw / 2 + 0.02, x1 = pw / 2 - 0.02, t = sc.t / 2;
    // 屏座 (base) + 边框 (gold frame) + 心 (山水 picture, one slice per panel) + 绦环板 (carved lower band)
    boxUV(pg, L, x0, 0, -t - 0.05, x1, 0.22, t + 0.05, 0.6);
    boxUV(pg, G, x0, 0.22, -t, x1, 0.32, t, 0.5); boxUV(pg, G, x0, h - 0.1, -t, x1, h, t, 0.5);
    boxUV(pg, G, x0, 0.22, -t, x0 + 0.1, h, t, 0.5); boxUV(pg, G, x1 - 0.1, 0.22, -t, x1, h, t, 0.5);
    boxUV(pg, G, x0 + 0.1, 0.32, -t * 0.6, x1 - 0.1, 0.9, t * 0.6, 0.45);   // 裙板 (carved dragon / cloud)
    boxUV(pg, L, x0 + 0.1, 0.9, -t * 0.6, x1 - 0.1, 0.96, t * 0.6, 0.6);
    const ph = h - 0.1 - 0.96, pp = new THREE.PlaneGeometry(pw - 0.24, ph), uv = pp.attributes.uv;
    const u0 = (X_(i) + sc.w / 2 + 0.12) / sc.w, u1 = (X_(i) + pw + sc.w / 2 - 0.12) / sc.w, vTop = ph / (sc.h + 0.25 - 1.06);   // slice of the one picture
    for (let q = 0; q < uv.count; q++) uv.setXY(q, u0 + uv.getX(q) * (u1 - u0), uv.getY(q) * Math.min(1, vTop));
    pp.translate(0, 0.96 + ph / 2, t * 0.6 + 0.004); add(pg, pp, SS, false);
    const back = new THREE.PlaneGeometry(pw - 0.24, ph); back.rotateY(Math.PI); back.translate(0, 0.96 + ph / 2, -t * 0.6 - 0.004); add(pg, back, L, false);
    boxUV(pg, L, x0 + 0.1, 0.96, -t * 0.55, x1 - 0.1, h - 0.1, t * 0.55, 0.6);   // core board between the faces
    // 屏帽: carved cloud crest; the centre panel gets the tallest, arched crest
    const cr = new THREE.Shape(), ch = i === mid ? 0.7 : 0.42 - k * 0.03, w2 = pw / 2;
    cr.moveTo(-w2, 0); cr.lineTo(-w2, ch * 0.35);
    for (let q = 0; q < 3; q++) { const xa = -w2 + (q + 0.5) * (pw / 3); cr.quadraticCurveTo(xa - pw / 6, ch * (q === 1 ? 1.05 : 0.75), xa, ch * (q === 1 ? 0.95 : 0.62)); cr.quadraticCurveTo(xa + pw / 6, ch * (q === 1 ? 1.05 : 0.75), -w2 + (q + 1) * (pw / 3), ch * 0.35); }
    cr.lineTo(w2, 0); cr.closePath();
    const cg = scaleUV(extrude(cr, sc.t * 0.7, 0.01), 0.5); cg.translate(0, h, -sc.t * 0.35); add(pg, cg, G);
  }
}

// ------------------------------------------------------------------------------------------------ 仙鹤 (铜鹤, est. ~2.2 m incl. base)
function silverBronze() {
  if (TX.sb) return TX.sb; const b = bronze();
  return (TX.sb = new THREE.MeshStandardMaterial({ normalMap: b.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), color: 0xcfc9b8, roughness: 0.3, metalness: 0.8, envMapIntensity: 1.2, name: "bint_crane" }));
}
function crane(g, x, z, yb, ang = 0) {
  const B = silverBronze(), K = bronze(), c = new THREE.Group(); c.position.set(x, yb, z); c.rotation.y = ang; g.add(c);
  // base: round bronze stand with a lotus / 山石 top
  // rectangular 须弥座 base (海水江崖 cast on the sides), knee-high, then a 山石 lump the crane stands on
  boxUV(c, K, -0.36, 0, -0.42, 0.36, 0.1, 0.42, 0.4); boxUV(c, K, -0.3, 0.1, -0.36, 0.3, 0.38, 0.36, 0.3); boxUV(c, K, -0.36, 0.38, -0.42, 0.36, 0.48, 0.42, 0.4);
  const rk = new THREE.DodecahedronGeometry(0.2, 0); rk.scale(1.1, 0.5, 1.3); rk.translate(0, 0.52, 0); add(c, rk, K);
  const bird = new THREE.Group(); bird.position.y = 0.3; c.add(bird); const c0 = c; { const c = bird;
  // legs: thigh → backward knee → shank; feet splayed
  for (const s of [-1, 1]) {
    add(c, tube([[s * 0.07, 0.3, 0.02], [s * 0.075, 0.65, 0.04], [s * 0.08, 0.92, -0.06], [s * 0.08, 1.1, 0.0]], 0.022, 16, 6), B);
    for (const a of [-0.5, 0, 0.5]) add(c, tube([[s * 0.07, 0.31, 0.02], [s * 0.07 + Math.sin(a) * 0.12, 0.31, 0.02 + Math.cos(a) * 0.14]], 0.012, 2, 4), B);
  }
  // body: elongated teardrop along z (breast forward), slightly tilted up at the breast
  const body = lathe([[0, -0.42], [0.1, -0.36], [0.19, -0.2], [0.23, 0.0], [0.21, 0.16], [0.15, 0.3], [0.07, 0.38], [0, 0.4]], 24);
  body.rotateX(Math.PI / 2); body.rotateX(-0.18); body.scale(0.85, 0.95, 1); body.translate(0, 1.27, -0.02); add(c, body, B);
  // folded wings: feather-edged blades on each side, tips crossing over the tail
  for (const s of [-1, 1]) {
    const w = new THREE.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(0.2, 0.14, 0.56, 0.06);
    for (let q = 0; q < 5; q++) w.lineTo(0.56 - q * 0.1, -0.02 - (q % 2) * 0.05);
    w.quadraticCurveTo(0.1, -0.1, 0, 0);
    const wg = extrude(w, 0.03, 0.01); wg.rotateY(Math.PI / 2); wg.rotateX(0.12); wg.translate(s * 0.2 - (s > 0 ? 0.03 : 0), 1.33, 0.26); add(c, wg, B);
  }
  // tail plumes (drooping)
  for (const s of [-1, 0, 1]) add(c, tube([[0, 1.25, -0.36], [s * 0.05, 1.18, -0.5], [s * 0.08, 1.06, -0.58]], 0.03, 8, 5), B);
  // neck: long S-curve, thick at the base, thin at the head (two tubes)
  // 伸颈唳天: the neck rises almost straight, head raised, beak tilted up
  add(c, tube([[0, 1.36, 0.27], [0, 1.55, 0.32], [0, 1.75, 0.3]], 0.058, 12, 8), B);
  add(c, tube([[0, 1.75, 0.3], [0, 1.95, 0.27], [0, 2.12, 0.29], [0, 2.22, 0.33]], 0.038, 14, 8), B);
  const hd = new THREE.SphereGeometry(0.065, 14, 10); hd.scale(0.85, 0.85, 1.25); hd.rotateX(-0.5); hd.translate(0, 2.25, 0.35); add(c, hd, B);
  const bk = new THREE.ConeGeometry(0.022, 0.26, 8); bk.rotateX(Math.PI / 2 - 0.75); bk.translate(0, 2.33, 0.47); add(c, bk, B);
  const cr = new THREE.SphereGeometry(0.032, 8, 6); cr.translate(0, 2.31, 0.33); add(c, cr, crownRed());
  } return c0;
}

// ------------------------------------------------------------------------------------------------ 香炉 (三足鼎, 铜, est. ~1.6 m incl. stand)
function censer(g, x, z, yb) {
  const B = bronze(), L = lacquer(), c = new THREE.Group(); c.position.set(x, yb, z); g.add(c);
  // 镂空雕花 round high stand (waist height): red lacquer body, carved gilt rims and waist
  const G = carveGold();
  add(c, lathe([[0, 0], [0.44, 0], [0.44, 0.07], [0.34, 0.12], [0, 0.12]], 24), G);
  add(c, lathe([[0, 0.12], [0.3, 0.12], [0.22, 0.3], [0.2, 0.52], [0.26, 0.66], [0.38, 0.74], [0, 0.74]], 24), L);
  add(c, lathe([[0, 0.74], [0.46, 0.74], [0.48, 0.8], [0.44, 0.86], [0, 0.86]], 24), G);
  const up = new THREE.Group(); up.position.y = 0.56; c.add(up); const c0 = c; { const c = up;
  // three legs: 兽足, bowing outward
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 + 0.5, cx = Math.sin(a), cz = Math.cos(a);
    add(c, tube([[cx * 0.22, 0.86, cz * 0.22], [cx * 0.3, 0.62, cz * 0.3], [cx * 0.27, 0.42, cz * 0.27], [cx * 0.31, 0.3, cz * 0.31]], 0.045, 14, 8), B);
    const ft = new THREE.SphereGeometry(0.06, 10, 8); ft.scale(1, 0.6, 1.2); ft.translate(cx * 0.32, 0.32, cz * 0.32); add(c, ft, B);
  }
  // body: round belly, waisted neck, flared lip
  add(c, lathe([[0, 0.74], [0.18, 0.75], [0.33, 0.84], [0.4, 0.98], [0.38, 1.1], [0.3, 1.17], [0.3, 1.22], [0.36, 1.26], [0.35, 1.28], [0.28, 1.27], [0.27, 1.2]], 30), B);
  // two upright 耳 (handles) on the rim
  for (const s of [-1, 1]) { const ear = new THREE.TorusGeometry(0.1, 0.022, 6, 14, Math.PI); ear.translate(s * 0.31, 1.27, 0); add(c, ear, B); }
  // lid: domed with a pierced cloud band (as relief by the texture), 宝顶 knob
  add(c, lathe([[0.31, 1.28], [0.3, 1.34], [0.24, 1.44], [0.13, 1.5], [0.06, 1.52], [0.05, 1.56], [0.08, 1.6], [0.06, 1.66], [0, 1.7]], 26), B);
  } return c0;
}

// ------------------------------------------------------------------------------------------------ 香亭 (亭式香筒, 鎏金铜, est. ~2.4 m)
function xiangting(g, x, z, yb) {
  const G = carveGold(), B = bronze(), c = new THREE.Group(); c.position.set(x, yb, z); g.add(c);
  add(c, lathe([[0, 0], [0.4, 0], [0.4, 0.08], [0.3, 0.14], [0.26, 0.42], [0.34, 0.5], [0, 0.5]], 6), G);   // 六角须弥座
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; const pg = new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6); pg.translate(Math.cos(a) * 0.24, 1.02, Math.sin(a) * 0.24); add(c, pg, G); }   // 亭柱
  const bd = new THREE.CylinderGeometry(0.17, 0.19, 1.0, 6, 1); bd.translate(0, 1.0, 0); add(c, bd, B);   // 香筒 (pierced body, by the texture)
  add(c, lathe([[0.34, 1.55], [0.36, 1.58], [0.3, 1.62], [0.2, 1.74], [0.1, 1.9], [0.06, 2.02], [0, 2.05]], 6), G);   // 亭顶 (flared six-sided roof)
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; add(c, tube([[Math.cos(a) * 0.3, 1.6, Math.sin(a) * 0.3], [Math.cos(a) * 0.4, 1.6, Math.sin(a) * 0.4], [Math.cos(a) * 0.44, 1.68, Math.sin(a) * 0.44]], 0.014, 6, 4), G); }   // 翘角
  add(c, lathe([[0, 2.05], [0.07, 2.1], [0.09, 2.2], [0.05, 2.3], [0.07, 2.36], [0, 2.44]], 12), G);   // 宝顶
  return c;
}

// ------------------------------------------------------------------------------------------------ merge (same rule as interior.js: one mesh per material)
function mergeByMaterial(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = new Map(), drop = [];
  g.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.noMerge) return;
    const ga = o.geometry.attributes; if (!ga.position || !ga.normal || !ga.uv) return;
    let b = buckets.get(o.material); if (!b) buckets.set(o.material, (b = { list: [], cast: false }));
    b.list.push(o); b.cast = b.cast || o.castShadow;
  });
  const m4 = new THREE.Matrix4();
  for (const [mat, b] of buckets) {
    if (b.list.length < 2) continue;
    let n = 0; const parts = [];
    for (const o of b.list) { const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); m4.multiplyMatrices(inv, o.matrixWorld); geo.applyMatrix4(m4); parts.push(geo); n += geo.attributes.position.count; drop.push(o); }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let k = 0;
    for (const geo of parts) { const a = geo.attributes; P.set(a.position.array, k * 3); N.set(a.normal.array, k * 3); U.set(a.uv.array, k * 2); k += a.position.count; geo.dispose(); }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute("position", new THREE.BufferAttribute(P, 3)); mg.setAttribute("normal", new THREE.BufferAttribute(N, 3)); mg.setAttribute("uv", new THREE.BufferAttribute(U, 2));
    mg.computeBoundingSphere(); mg.computeBoundingBox();
    const me = new THREE.Mesh(mg, mat); me.name = "int_merged_" + (mat.name || "m"); me.castShadow = b.cast; me.receiveShadow = true; g.add(me);
  }
  for (const o of drop) { o.parent.remove(o); o.geometry.dispose(); }
  // drop now-empty sub-groups
  const empty = []; g.traverse((o) => { if (o !== g && o.isGroup && o.children.length === 0) empty.push(o); }); for (const o of empty) o.parent && o.parent.remove(o);
}

// 沥粉贴金云龙柱 texture: unwrapped column (u around, v up), 深金 ground with 沥粉 cloud outlines in a mid gold, one 蟠龙 in 浅金
// coiling up ~1.6 turns, head near the top at u = 0.5, 火珠 before it; height field → normal map (raised 沥粉 and dragon body).
function dragonColumn(height, radius) {
  const circ = 2 * Math.PI * radius, W = 512, H = Math.min(2048, Math.round(W * height / circ / 4) * 4);
  const C = document.createElement("canvas"), Hc = document.createElement("canvas"); C.width = Hc.width = W; C.height = Hc.height = H;
  const c = C.getContext("2d"), h = Hc.getContext("2d"), R = rng(61);
  const DEEP = "#5f4522", MID = "#86652f", PALE = "#ae8c4c", LINE = "rgba(36,24,8,0.8)";
  c.fillStyle = DEEP; c.fillRect(0, 0, W, H); h.fillStyle = "#202020"; h.fillRect(0, 0, W, H);
  const wrap = (fn) => { for (const o of [-W, 0, W]) { c.save(); h.save(); c.translate(o, 0); h.translate(o, 0); fn(); c.restore(); h.restore(); } };
  // 沥粉 clouds (mid gold outline curls, raised)
  for (let i = 0; i < Math.round(H / 40); i++) { const x = R() * W, y = R() * H, sz = 26 + R() * 22; wrap(() => cloudCurl(c, h, x, y, sz, MID, "#a0a0a0")); }
  // dragon body: helix, bottom (tail) → top (head); u advances 1.6 turns
  const N = 900, turns = 1.5, yTop = H * 0.16, yBot = H * 0.95, pts = [];
  for (let k = 0; k <= N; k++) { const t = k / N; pts.push([((0.5 - turns * (1 - t)) % 1 + 1) % 1 * W, yBot + (yTop - yBot) * t, 16 + 44 * Math.min(1, t * 2.2) * (1 - 0.2 * t)]); }
  for (let k = 0; k <= N; k++) {
    const [x, y, r] = pts[k];
    wrap(() => {
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, PALE); g.addColorStop(1, MID);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
      const hg = h.createRadialGradient(x, y, 0, x, y, r); hg.addColorStop(0, "#ffffff"); hg.addColorStop(1, "#7a7a7a"); h.fillStyle = hg; h.beginPath(); h.arc(x, y, r, 0, 6.283); h.fill();
      if (k % 6 === 0) { c.strokeStyle = LINE; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r * 0.72, 0.4, 2.7); c.stroke(); }
    });
  }
  for (let k = 30; k < N - 20; k += 22) {   // dorsal fins + four legs with claws
    const [x, y, r] = pts[k];
    wrap(() => { c.fillStyle = MID; c.beginPath(); c.moveTo(x - r * 0.5, y - r * 0.8); c.lineTo(x, y - r - 11); c.lineTo(x + r * 0.5, y - r * 0.8); c.fill(); });
  }
  for (const tl of [0.3, 0.5, 0.7, 0.86]) {
    const [x, y, r] = pts[Math.floor(tl * N)], a = tl < 0.6 ? 2.4 : 0.7, lx = x + Math.cos(a) * (r + 26), ly = y + Math.sin(a) * (r + 18);
    wrap(() => { c.strokeStyle = PALE; c.lineWidth = r * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(lx, ly); c.stroke(); h.strokeStyle = "#c8c8c8"; h.lineWidth = r * 0.5; h.beginPath(); h.moveTo(x, y); h.lineTo(lx, ly); h.stroke();
      c.strokeStyle = PALE; c.lineWidth = 3; for (let q = -1; q <= 1; q++) { c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a + q * 0.6) * 10, ly + Math.sin(a + q * 0.6) * 10); c.stroke(); } });
  }
  // head at the top, frontal (faces outward at u = 0.5), with horns, eyes, whiskers, mane; 火珠 below the chin
  const hx = W * 0.5, hy = yTop + 10, hr = 62;
  c.fillStyle = PALE; c.beginPath(); c.ellipse(hx, hy, hr * 1.1, hr * 0.95, 0, 0, 6.283); c.fill();
  const hh = h.createRadialGradient(hx, hy, 0, hx, hy, hr * 1.1); hh.addColorStop(0, "#ffffff"); hh.addColorStop(1, "#8a8a8a"); h.fillStyle = hh; h.beginPath(); h.ellipse(hx, hy, hr * 1.1, hr * 0.95, 0, 0, 6.283); h.fill();
  c.fillStyle = MID; c.beginPath(); c.ellipse(hx, hy + hr * 0.45, hr * 0.7, hr * 0.38, 0, 0, 6.283); c.fill();   // muzzle
  for (const sx of [-1, 1]) {
    c.fillStyle = "#e6d3a0"; c.beginPath(); c.arc(hx + sx * hr * 0.42, hy - hr * 0.15, hr * 0.17, 0, 6.283); c.fill();
    c.fillStyle = "#1a1206"; c.beginPath(); c.arc(hx + sx * hr * 0.42, hy - hr * 0.15, hr * 0.08, 0, 6.283); c.fill();
    c.strokeStyle = PALE; c.lineWidth = 5; c.beginPath(); c.moveTo(hx + sx * hr * 0.3, hy - hr * 0.7); c.quadraticCurveTo(hx + sx * hr * 0.8, hy - hr * 1.6, hx + sx * hr * 1.3, hy - hr * 1.5); c.stroke();   // horns
    c.strokeStyle = MID; c.lineWidth = 2.5; c.beginPath(); c.moveTo(hx + sx * hr * 0.5, hy + hr * 0.4); c.bezierCurveTo(hx + sx * hr * 1.4, hy + hr * 0.6, hx + sx * hr * 1.2, hy + hr * 1.4, hx + sx * hr * 1.9, hy + hr * 1.2); c.stroke();   // whiskers
    for (let k = 0; k < 4; k++) { c.fillStyle = MID; c.beginPath(); c.arc(hx + sx * hr * (1.0 + k * 0.12), hy - hr * 0.1 + k * hr * 0.25, hr * 0.22, 0, 6.283); c.fill(); }   // mane
  }
  const px = hx, py = hy + hr * 2.0, pr = 16;
  c.fillStyle = "#9a5a2a"; for (let k = 0; k < 8; k++) { const a = k * 0.785; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * pr * 2, py + Math.sin(a) * pr * 2); c.lineTo(px + Math.cos(a + 0.35) * pr, py + Math.sin(a + 0.35) * pr); c.fill(); }
  const pg = c.createRadialGradient(px - 4, py - 4, 1, px, py, pr); pg.addColorStop(0, "#d8b878"); pg.addColorStop(1, "#8a5a24"); c.fillStyle = pg; c.beginPath(); c.arc(px, py, pr, 0, 6.283); c.fill();
  h.fillStyle = "#e0e0e0"; h.beginPath(); h.arc(px, py, pr, 0, 6.283); h.fill();
  const map = tex(C, true), nmap = tex(nrmFrom(blurred(Hc, 1.2), 6), false);
  for (const t of [map, nmap]) { t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1); }
  return new THREE.MeshStandardMaterial({ map, normalMap: nmap, normalScale: new THREE.Vector2(1.3, 1.3), roughness: GOLD.rough, metalness: GOLD.metal, emissive: GOLD.emissive, envMapIntensity: GOLD.env, name: "bint_gilt_dragoncol" });
}

// stock gilt (int_gilt / int_giltd: 包金柱 sleeves, 地平床 bands and rails, 藻井) → 古金. The tall cylinders (包金柱) take the carved
// 龙云 gold at a real-size repeat; everything else a plain antique-gold metal. Only inside refined halls (the stock materials are shared).
function regild(ig, key, zt) {
  const G = carveGold();
  const plainG = plain("oldgold", { color: GOLD.plain, roughness: 0.55, metalness: GOLD.metal, emissive: GOLD.emissive, envMapIntensity: 0.35, side: THREE.DoubleSide, name: "bint_oldgold" });
  const plainD = plain("oldgoldD", { color: GOLD.plainD, roughness: 0.6, metalness: GOLD.metal - 0.1, emissive: GOLD.emissive, envMapIntensity: 0.35, side: THREE.DoubleSide, name: "bint_oldgold_d" });
  let colMat = null;
  ig.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    const n = o.material.name;
    if (n !== "int_gilt" && n !== "int_giltd") return;
    const P = o.geometry.parameters, isCol = o.geometry.type === "CylinderGeometry" && P && P.height > 5;
    if (isCol) {
      // 沥粉贴金云龙柱 — 太和殿 only (user, 2026-12-18: 金龙柱只许太和殿有, never copied to other halls when the sample is promoted).
      if (key !== "taihedian") { o.material = plainG; return; }
      if (!colMat) colMat = dragonColumn(P.height, P.radiusTop);
      o.material = colMat;
      // the texture's dragon head sits at u = 0.5 (θ = π); turn each column so the head faces the 宝座
      const dx = 0 - o.position.x, dz = zt - o.position.z, th = Math.atan2(dx, dz);
      o.rotation.y = th - Math.PI;
    } else o.material = n === "int_giltd" ? plainD : plainG;
  });
}

// ------------------------------------------------------------------------------------------------ refine one hall's interior
function refine(key, g) {
  const ig = g.getObjectByName("interior"), F = g.userData.frame, I = INTERIORS[key];
  if (!ig || !F || !I || !I.dais) return;
  const y0 = F.yt, D = I.dais, yt = y0 + D.h, dz0 = D.z - D.d / 2, zs = dz0 + 0.5, T = I.throne, zt = zs + 0.6 + T.d / 2;
  // drop the stock 宝座 (+ cushion, 脚踏): every mesh centred inside its footprint above the dais top
  const kill = []; const bb = new THREE.Box3(), cc = new THREE.Vector3();
  ig.updateMatrixWorld(true);
  for (const o of ig.children) {
    if (!o.isMesh) continue; o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); bb.getCenter(cc);
    if (Math.abs(cc.x) < T.w / 2 + 0.25 && cc.z > zt - T.d / 2 - 0.3 && cc.z < zt + T.d / 2 + 0.7 && cc.y > yt - 0.01 && cc.y < yt + T.h + 0.4) kill.push(o);
  }
  for (const o of kill) { ig.remove(o); o.geometry.dispose(); }
  const add2 = new THREE.Group(); add2.name = "bint_refined"; ig.add(add2);
  throne(add2, T, yt, zt);
  screen(add2, I.screen, yt, zs);
  for (const [kind, x, z, onDais] of I.decor || []) {
    const yb = onDais ? yt : y0;
    if (kind === "censer") censer(add2, x, z, yb); else if (kind === "xiangting") xiangting(add2, x, z, yb); else crane(add2, x, z, yb, Math.atan2(-x, zt - z));   // cranes turn toward the 宝座 (斜立)
  }
  regild(ig, key, zt);
  if (!window.__noMerge) mergeByMaterial(ig);
  g.userData.bInteriorRefined = { removed: kill.length };
}

export function installBInterior(Streamer) {
  const P = Streamer.prototype, orig = P.buildOne;
  if (!orig || orig.__bint) return;
  P.buildOne = function (e) {
    const key = e && e.b && e.b.id;
    if (!REFINE[key] || !INTERIORS[key] || /[?&]nobint\b/.test(location.search)) return orig.call(this, e);   // ?nobint = stock interior (before / after shots)
    const I = INTERIORS[key], keep = { decor: I.decor, panels: I.screen && I.screen.panels, nm: window.__noMerge };
    I.decor = []; if (I.screen) I.screen.panels = 0; window.__noMerge = true;
    let r;
    try { r = orig.call(this, e); } finally { I.decor = keep.decor; if (I.screen) I.screen.panels = keep.panels; window.__noMerge = keep.nm; }
    try { if (e.group) refine(key, e.group); } catch (err) { console.warn("[binterior]", key, err); }
    return r;
  };
  P.buildOne.__bint = true;
}
