// 殿内陈设细化 (hark2, 2026-12-18 内景细化 样板: 太和殿). Replaces the box-built 宝座 / 屏风 / 仙鹤 / 香炉 of js/interior.js with
// shaped, procedurally textured pieces; 金柱 / 金砖 / 藻井 / 地平床 stay exactly as js/interior.js builds them. Nothing in interior.js is
// edited: world.js (append-only) calls installBInterior(Streamer), which wraps buildOne — for a hall in REFINE it builds the stock
// interior unmerged with the 屏风 / 陈设 switched off, drops the stock 宝座, adds the refined set, then merges every part by material.
// Colliders are untouched (computed at startup from the same data). All textures are drawn on Canvas here (龙纹 / 云纹 / 山水 /
// 铜锈); no external image or model. Sizes and shapes est. — reference: 全景故宫 (pano.dpm.org.cn) 太和殿 殿内, dpm 太和殿 pages.
import { INTERIORS } from "../data/interiors.js";
import { dragon, rng } from "./areas/bjiulong.js";
import { B_SPECS } from "../data/zone-b.js";
const THREE = window.THREE;
const REFINE = { taihedian: true };
// 陈设 layout after 全景故宫 太和殿宝座 (pano.dpm.org.cn, viewed 2026-12-18): 地平床 carries only the 宝座 + 屏风 (+ 脚踏); 仙鹤 ×2 stand on
// the floor at the outer ends of the carpet in front of the 地平床, 香亭 ×2 by the stair openings, 三足鼎 ×3 in a row further south.
// (宝象 ×2 / 甪端 ×2 are in the panorama too — not in this sample.) Positions est.; hall-local x east, z south (front).
const LAYOUT = {
  taihedian: [["crane", -4.9, -4.2], ["crane", 4.9, -4.2], ["xiangting", -2.05, -4.0], ["xiangting", 2.05, -4.0],
              ["censer", -3.5, -1.7], ["censer", 3.5, -1.7],   // NPC 一期顺手小修 (2026-12-19, user bcfa92cb): 中间一只鼎 (x 0) 挡宝座正面，撤去，两侧外移 0.2 m
              // 第八轮 (2026-12-18, user e9b7bd4b): 宝象 ×2 beside the 宝座, 甪端 ×2 in front of it, on the 地平床 (positions est.)
              ["baoxiang", -2.75, -10.15, true], ["baoxiang", 2.75, -10.15, true], ["luduan", -1.85, -8.75, true, 1, 0.25], ["luduan", 1.85, -8.75, true, 1, -0.25]],
};
// 第八轮推广 (2026-12-18, user e9b7bd4b): 后三宫, 养心殿, 东西六宫正殿, 皇极殿, 慈宁宫 — see the section 「推广」 below.
if (!/[?&]nobint\b/.test(location.search)) { promote(); for (const k in LAYOUT) if (INTERIORS[k]) INTERIORS[k].decor = LAYOUT[k]; }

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
function carveMatte() {   // carved gold for large flat parts (dais bands, rails, steps): rougher, less env, so broad faces do not mirror the doorway
  if (TX.gm) return TX.gm; const G = carveGold();
  return (TX.gm = new THREE.MeshStandardMaterial({ map: G.map, normalMap: G.normalMap, normalScale: G.normalScale, roughness: 0.62, metalness: 0.6, emissive: GOLD.emissive, envMapIntensity: 0.35, name: "bint_carvegold_m" }));
}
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
      if (key !== "taihedian") { o.material = lacquer(); return; }   // other halls: 暗红 (user e9b7bd4b)
      if (!colMat) colMat = dragonColumn(P.height, P.radiusTop);
      o.material = colMat;
      // the texture's dragon head sits at u = 0.5 (θ = π); turn each column so the head faces the 宝座
      const dx = 0 - o.position.x, dz = zt - o.position.z, th = Math.atan2(dx, dz);
      o.rotation.y = th - Math.PI;
    } else if (o.geometry.type === "BoxGeometry" && P && Math.max(P.width, P.height, P.depth) > 0.4) {   // 第八轮: dais bands / rails / steps carved, world-scaled UVs
      const uv = o.geometry.attributes.uv, nn = o.geometry.attributes.normal, pp = o.geometry.attributes.position;
      for (let i = 0; i < uv.count; i++) { const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)); uv.setXY(i, (ax > 0.5 ? pp.getZ(i) : pp.getX(i)) / 0.38, (ay > 0.5 ? pp.getZ(i) : pp.getY(i)) / 0.38); }
      uv.needsUpdate = true; o.material = carveMatte();
    } else o.material = n === "int_giltd" ? plainD : plainG;
  });
}

// ------------------------------------------------------------------------------------------------ 第八轮 陈设 pieces (all est.)
// 掐丝珐琅 (cloisonné) body: muted 蓝 with gold 掐丝 cloud lines (Canvas)
function enamel() {
  if (TX.en) return TX.en;
  const W = 256, C = document.createElement("canvas"), Hc = document.createElement("canvas"); C.width = Hc.width = W; C.height = Hc.height = W;
  const c = C.getContext("2d"), h = Hc.getContext("2d"), R = rng(17);
  c.fillStyle = "#1e3646"; c.fillRect(0, 0, W, W); h.fillStyle = "#404040"; h.fillRect(0, 0, W, W);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${R() < 0.5 ? "30,70,80" : "20,40,62"},${0.2 + R() * 0.3})`; c.beginPath(); c.arc(R() * W, R() * W, 3 + R() * 9, 0, 6.28); c.fill(); }
  for (let i = 0; i < 16; i++) cloudCurl(c, h, R() * W, R() * W, 18 + R() * 14, "#a8874a", "#d0d0d0");
  const m = new THREE.MeshStandardMaterial({ map: tex(C, true), normalMap: tex(nrmFrom(blurred(Hc, 1), 3), false), normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.45, metalness: 0.2, envMapIntensity: 0.5, name: "bint_enamel" });
  return (TX.en = m);
}
const ivory = () => plain("ivory", { color: 0xd8d0bc, roughness: 0.45, name: "bint_ivory" });
const silk = () => plain("silk", { color: 0x6a5020, roughness: 0.95, envMapIntensity: 0.3, side: THREE.DoubleSide, name: "bint_silk" });   // 黄 缎 (muted)
const paper = () => plain("paper", { color: 0x9a8450, roughness: 0.95, emissive: 0x2a1c06, envMapIntensity: 0.3, side: THREE.DoubleSide, name: "bint_lampshade" });
const gauze = () => plain("gauze", { color: 0xc9a84a, roughness: 0.9, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide, name: "bint_gauze" });
const redCloth = () => plain("redc", { color: 0x480a06, roughness: 0.95, envMapIntensity: 0.3, side: THREE.DoubleSide, name: "bint_redcloth" });
const ironBlack = () => plain("iron", { color: 0x1b1a18, roughness: 0.6, metalness: 0.5, name: "bint_iron" });
const brick = () => plain("brick", { color: 0x2a2724, roughness: 0.95, envMapIntensity: 0.3, name: "bint_zao" });
function grp(g, x, z, yb, ang = 0, s = 1) { const c = new THREE.Group(); c.position.set(x, yb, z); c.rotation.y = ang; c.scale.setScalar(s); g.add(c); return c; }
// 甪端 (~1.1 m with base): squatting beast, one horn, 掐丝珐琅 body, gilt 须弥座 / mane / horn
function luduan(g, x, z, yb, ang, s) {
  const c = grp(g, x, z, yb, ang, s * 1.1), E = enamel(), G = carveGold();
  add(c, lathe([[0, 0], [0.34, 0], [0.34, 0.06], [0.26, 0.1], [0.24, 0.24], [0.32, 0.3], [0.32, 0.34], [0, 0.34]], 8), G);
  const body = new THREE.SphereGeometry(0.22, 18, 12); body.scale(0.85, 1.25, 1.05); body.rotateX(-0.35); body.translate(0, 0.62, -0.02); add(c, body, E);
  const haunch = new THREE.SphereGeometry(0.2, 14, 10); haunch.scale(1.1, 0.7, 1.1); haunch.translate(0, 0.46, -0.1); add(c, haunch, E);
  for (const sx of [-1, 1]) { add(c, tube([[sx * 0.1, 0.66, 0.1], [sx * 0.11, 0.52, 0.16], [sx * 0.11, 0.36, 0.17]], 0.045, 8, 6), E);
    const paw = new THREE.SphereGeometry(0.06, 8, 6); paw.scale(1, 0.6, 1.3); paw.translate(sx * 0.11, 0.36, 0.2); add(c, paw, G); }
  const head = new THREE.SphereGeometry(0.15, 16, 12); head.scale(1, 0.95, 1.1); head.translate(0, 0.98, 0.08); add(c, head, E);
  const snout = new THREE.SphereGeometry(0.08, 10, 8); snout.scale(1.1, 0.8, 1.1); snout.translate(0, 0.93, 0.21); add(c, snout, G);
  for (const sx of [-1, 1]) { const eye = new THREE.SphereGeometry(0.03, 8, 6); eye.translate(sx * 0.07, 1.02, 0.19); add(c, eye, G); }
  const horn = new THREE.ConeGeometry(0.03, 0.2, 8); horn.rotateX(-0.5); horn.translate(0, 1.18, 0.07); add(c, horn, G);
  const mane = new THREE.TorusGeometry(0.15, 0.045, 6, 14, Math.PI); mane.rotateY(Math.PI / 2); mane.rotateZ(Math.PI / 2); mane.translate(0, 0.98, -0.02); add(c, mane, G);
  add(c, tube([[0, 0.5, -0.28], [0, 0.72, -0.42], [0, 0.9, -0.34], [0, 0.86, -0.24]], 0.04, 12, 6), G);   // tail curl
  return c;
}
// 宝象 (~1.6 m with base): elephant, 珐琅 body, gilt 鞍 / 宝瓶, ivory tusks
function baoxiang(g, x, z, yb, ang, s) {
  const c = grp(g, x, z, yb, ang, s * 1.15), E = enamel(), G = carveGold(), L = lacquer();
  boxUV(c, G, -0.32, 0, -0.5, 0.32, 0.12, 0.5, 0.5); boxUV(c, L, -0.28, 0.12, -0.46, 0.28, 0.2, 0.46, 0.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lg = new THREE.CylinderGeometry(0.075, 0.085, 0.42, 10); lg.translate(sx * 0.14, 0.41, sz * 0.25); add(c, lg, E); }
  const body = new THREE.SphereGeometry(0.3, 18, 12); body.scale(0.85, 0.8, 1.3); body.translate(0, 0.78, 0); add(c, body, E);
  const head = new THREE.SphereGeometry(0.18, 14, 10); head.scale(0.95, 1.05, 0.9); head.translate(0, 0.92, 0.42); add(c, head, E);
  for (const sx of [-1, 1]) { const ear = new THREE.CircleGeometry(0.15, 12); ear.scale(0.8, 1, 1); ear.rotateY(sx * 1.2); ear.translate(sx * 0.15, 0.92, 0.36); add(c, ear, E, false);
    add(c, tube([[sx * 0.07, 0.84, 0.52], [sx * 0.1, 0.76, 0.62], [sx * 0.08, 0.78, 0.72]], 0.02, 6, 5), ivory()); }
  add(c, tube([[0, 0.86, 0.56], [0, 0.66, 0.64], [0, 0.46, 0.62], [0, 0.4, 0.55]], 0.045, 12, 8), E);   // trunk
  boxUV(c, G, -0.27, 0.98, -0.26, 0.27, 1.04, 0.22, 0.4);   // 鞍 / 鞍鞯
  for (const sx of [-1, 1]) boxUV(c, G, sx * 0.27 - 0.01, 0.72, -0.22, sx * 0.27 + 0.01, 1.0, 0.18, 0.4);
  add(c, lathe([[0, 1.04], [0.12, 1.04], [0.16, 1.12], [0.12, 1.28], [0.06, 1.36], [0.08, 1.44], [0.05, 1.5], [0, 1.52]], 16), G);   // 宝瓶
  return c;
}
// 掌扇 (仪仗扇, ~2.6 m): gilt pole, oval 缎 fan with a gilt rim
function zhangshan(g, x, z, yb, ang, s) {
  const c = grp(g, x, z, yb, ang, s), G = carveGold();
  add(c, lathe([[0, 0], [0.16, 0], [0.16, 0.06], [0.06, 0.12], [0, 0.12]], 10), G);
  const pole = new THREE.CylinderGeometry(0.025, 0.03, 1.9, 8); pole.translate(0, 1.07, 0); add(c, pole, G);
  const fan = new THREE.CircleGeometry(0.42, 28); fan.scale(0.8, 1, 1); fan.translate(0, 2.4, 0); add(c, fan, silk(), false);
  const rim = new THREE.TorusGeometry(0.42, 0.025, 6, 28); rim.scale(0.8, 1, 1); rim.translate(0, 2.4, 0); add(c, rim, G);
  const rib = new THREE.CylinderGeometry(0.012, 0.012, 0.84, 6); rib.translate(0, 2.4, 0.005); add(c, rib, G);
  return c;
}
// 宫灯 on a stand (~2.3 m): gilt-lacquer post, hexagonal lantern with paper panels
function lamp(g, x, z, yb, ang, s) {
  const c = grp(g, x, z, yb, ang, s), G = carveGold(), L = lacquer();
  add(c, lathe([[0, 0], [0.28, 0], [0.26, 0.08], [0.08, 0.16], [0, 0.16]], 8), L);
  const post = new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8); post.translate(0, 0.9, 0); add(c, post, L);
  const sh = new THREE.CylinderGeometry(0.24, 0.24, 0.5, 6, 1, true); sh.translate(0, 1.9, 0); add(c, sh, paper(), false);
  add(c, lathe([[0, 1.62], [0.28, 1.62], [0.28, 1.66], [0, 1.66]], 6), G);
  add(c, lathe([[0.3, 2.15], [0.26, 2.22], [0.1, 2.3], [0.04, 2.38], [0, 2.4]], 6), G);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, st = new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4); st.translate(Math.cos(a) * 0.24, 1.9, Math.sin(a) * 0.24); add(c, st, G); }
  return c;
}
// 御案 (desk, on the 地平 in front of the 宝座)
function desk(g, x, z, yb) {
  const c = grp(g, x, z, yb), G = carveGold();
  boxUV(c, G, -0.8, 0.72, -0.3, 0.8, 0.8, 0.3, 0.5); boxUV(c, G, -0.74, 0.5, -0.26, 0.74, 0.72, 0.26, 0.45);
  for (const sx of [-1, 1]) boxUV(c, G, sx * 0.7 - 0.06, 0, -0.26, sx * 0.7 + 0.06, 0.5, 0.26, 0.45);
  return c;
}
// small 宝座 (东暖阁, no 地平), facing south
function throneS(g, x, z, yb) {
  const c = grp(g, x, z, yb); throne(c, { w: 1.2, d: 0.8, h: 1.2 }, 0.12, 0); boxUV(c, lacquer(), -0.9, 0, -0.6, 0.9, 0.12, 0.75, 0.6); return c;
}
// 落地罩 across the hall at x (from z0 back to z1 front): two side 隔扇 panels, 横披 and a carved arched 罩 between, est.
function lattice() {
  if (TX.lat) return TX.lat;
  const W = 128, C = document.createElement("canvas"); C.width = W; C.height = W * 2; const c = C.getContext("2d");
  c.fillStyle = "#2a0f08"; c.fillRect(0, 0, W, W * 2); c.strokeStyle = "#6a3a1c"; c.lineWidth = 6;
  for (let k = -W * 2; k < W * 3; k += 22) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + W * 2, W * 2); c.stroke(); c.beginPath(); c.moveTo(k + W * 2, 0); c.lineTo(k, W * 2); c.stroke(); }
  c.strokeStyle = "#8c6a2e"; c.lineWidth = 4; c.strokeRect(6, 6, W - 12, W * 2 - 12);
  const t = tex(C, true); return (TX.lat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide, alphaTest: 0, name: "bint_lattice" }));
}
function zhao(g, x, z0, z1, y0, top, cols) {
  const L = lacquer(), Lt = lattice(), G = carveGold(), pw = Math.min(1.3, (z1 - z0) * 0.2), t = 0.09;
  for (const [a, b] of [[z0, z0 + pw], [z1 - pw, z1]]) {
    boxUV(g, L, x - t, y0, a, x + t, y0 + 0.7, b, 0.6);
    const p = new THREE.PlaneGeometry(b - a, top - y0 - 0.75), u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (b - a) / 0.9, u.getY(i) * (top - y0 - 0.75) / 1.8);
    p.rotateY(Math.PI / 2); p.translate(x, y0 + 0.7 + (top - y0 - 0.75) / 2, (a + b) / 2); add(g, p, Lt, false);
    for (const zz of [a, b]) boxUV(g, L, x - t, y0, zz - 0.05, x + t, top, zz + 0.05, 0.6);
    cols.push([x - 0.1, y0, a, x + 0.1, top, b]);
  }
  boxUV(g, L, x - t, top - 0.08, z0, x + t, top + 0.08, z1, 0.6);   // 上槛
  // 横披 band with the carved arched 罩 (gilt-edged 缠枝), open below
  const zc = (z0 + z1) / 2, half = (z1 - z0) / 2 - pw, sh = new THREE.Shape(), hb = 0.55;
  sh.moveTo(-half, 0); sh.lineTo(-half, -0.9); sh.quadraticCurveTo(-half + 0.15, -0.35, -half * 0.55, -0.22); sh.quadraticCurveTo(0, -0.12, half * 0.55, -0.22);
  sh.quadraticCurveTo(half - 0.15, -0.35, half, -0.9); sh.lineTo(half, 0); sh.lineTo(half, hb); sh.lineTo(-half, hb); sh.closePath();
  const ge = scaleUV(extrude(sh, 0.12, 0.01), 0.6); ge.rotateY(Math.PI / 2); ge.translate(x - 0.06, top - hb, zc); add(g, ge, L);
  const rim = new THREE.Shape(); rim.moveTo(-half, -0.9); rim.quadraticCurveTo(-half + 0.15, -0.35, -half * 0.55, -0.22); rim.quadraticCurveTo(0, -0.12, half * 0.55, -0.22); rim.quadraticCurveTo(half - 0.15, -0.35, half, -0.9);
  rim.lineTo(half - 0.06, -0.9); rim.quadraticCurveTo(half - 0.2, -0.4, half * 0.55, -0.3); rim.quadraticCurveTo(0, -0.2, -half * 0.55, -0.3); rim.quadraticCurveTo(-half + 0.2, -0.4, -half + 0.06, -0.9); rim.closePath();
  for (const sx of [-1, 1]) { const rg = scaleUV(extrude(rim, 0.02, 0), 0.5); rg.rotateY(Math.PI / 2); rg.translate(x + sx * 0.075 - (sx > 0 ? 0 : 0.02), top - hb, zc); add(g, rg, G); }
}
// 殿内匾: 黑底金字, gilt frame, characters right → left (Canvas)
const TRAD_I = { 赞: "讚", 闱: "闈", 宫: "宮", 顺: "順", 温: "溫", 仪: "儀", 寿: "壽", 内: "內", 职: "職", 钦: "欽", 则: "則", 敬: "敬", 勋: "勳", 襄: "襄", 无: "無", 为: "為", 懿: "懿", 嫕: "嫕" };
function innerPlaque(g, P, y, cols) {
  P = Object.assign({}, P, { text: [...P.text].map((c) => TRAD_I[c] || c).join("") });
  const cv = document.createElement("canvas"), W = 1024, H = Math.round(W * P.h / P.w); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  const fr = Math.round(H * 0.12); c.fillStyle = "#7c5e2c"; c.fillRect(0, 0, W, H); c.fillStyle = "#957338"; c.fillRect(4, 4, W - 8, H - 8);
  c.strokeStyle = "#4a3410"; c.lineWidth = 3; for (let x = fr; x < W - fr; x += fr * 1.2) for (const yy of [fr / 2, H - fr / 2]) { c.beginPath(); c.arc(x, yy, fr * 0.3, 0.3, 5.4); c.stroke(); }
  for (let yy = fr; yy < H - fr; yy += fr * 1.2) for (const x of [fr / 2, W - fr / 2]) { c.beginPath(); c.arc(x, yy, fr * 0.3, 0.3, 5.4); c.stroke(); }
  c.fillStyle = "#14110e"; c.fillRect(fr, fr, W - 2 * fr, H - 2 * fr); c.strokeStyle = "#a8874a"; c.lineWidth = 3; c.strokeRect(fr + 6, fr + 6, W - 2 * fr - 12, H - 2 * fr - 12);
  const ch = [...P.text], n = ch.length, fh = H - 2 * fr, cell = Math.min(fh * 0.86, (W - 2 * fr - fh * 0.2) / n), fs = Math.floor(cell * 0.88);
  c.font = `bold ${fs}px 'Noto Serif CJK TC','Noto Serif CJK SC','Songti TC','STSong','SimSun',serif`; c.textAlign = "center"; c.textBaseline = "middle";
  const xs = W / 2 + (cell * n) / 2 - cell / 2;
  for (let i = 0; i < n; i++) { c.fillStyle = "#2a1c06"; c.fillText(ch[i], xs - i * cell + 2, H / 2 + 3); c.fillStyle = "#c9a556"; c.fillText(ch[i], xs - i * cell, H / 2); }
  const t = tex(cv, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const geo = new THREE.BoxGeometry(P.w, P.h, 0.1), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) if (Math.floor(k / 4) !== 4) uv.setXY(k, 0.01, 0.99);
  geo.rotateX(0.08); geo.translate(0, y, P.z + 0.06);
  const me = add(g, geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.1, name: "bint_plaque_" + P.text }), false); me.userData.noMerge = true;
}
// 坤宁宫: 东暖阁 喜床 (red lacquer, gilt, red curtains); 西 祭神 灶台 with 三口 锅 along the north wall (simplified, est.)
function kunning(ig, F, I, y0) {
  const g = new THREE.Group(); g.name = "bint_refined"; ig.add(g);
  ig.traverse((o) => { if (o.isMesh && o.material && o.material.name === "int_kang") o.material = lacquer(); else if (o.isMesh && o.material && o.material.name === "int_felt") o.material = redCloth(); });   // stock 炕: dark lacquer, deep red 毡
  const L = lacquer(), G = carveGold(), K = (I.kang || []).find((k) => k[0] > 0) || [8.0, -4.9, 16.4, -2.9], yk = y0 + 0.62;
  { const x1 = K[2] - 0.6, x0 = x1 - 3.0, z0 = K[1] + 0.1, z1 = K[3] - 0.05;   // 喜床: canopy (帐架) + red bedding + curtains on the east 暖阁 炕, est.
    const cb = new THREE.BoxGeometry(x1 - x0 - 0.2, 0.12, z1 - z0 - 0.2); cb.translate((x0 + x1) / 2, yk + 0.06, (z0 + z1) / 2); add(g, cb, redCloth());
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) boxUV(g, L, x - 0.06, yk, z - 0.06, x + 0.06, yk + 2.3, z + 0.06, 0.6);
    boxUV(g, G, x0 - 0.1, yk + 2.2, z0 - 0.1, x1 + 0.1, yk + 2.45, z1 + 0.1, 0.5);
    const cur = new THREE.PlaneGeometry(x1 - x0, 1.7); cur.translate((x0 + x1) / 2, yk + 1.35, z1 + 0.02); add(g, cur, redCloth(), false);
    for (const x of [x0, x1]) { const sc = new THREE.PlaneGeometry(z1 - z0, 1.7); sc.rotateY(Math.PI / 2); sc.translate(x, yk + 1.35, (z0 + z1) / 2); add(g, sc, redCloth(), false); } }
  const zs = -2.4, xa = -12.4, xb = -6.2;   // 祭神 灶台 + 三口锅 in the west room, in front of the north 炕 (simplified, est.)
  boxUV(g, brick(), xa, y0, zs - 0.6, xb, y0 + 0.75, zs + 0.6, 0.6);
  for (const x of [xa + 1.0, (xa + xb) / 2, xb - 1.0]) { const pot = new THREE.SphereGeometry(0.55, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); pot.translate(x, y0 + 0.8, zs); add(g, pot, ironBlack());
    const rim = new THREE.TorusGeometry(0.55, 0.04, 6, 24); rim.rotateX(Math.PI / 2); rim.translate(x, y0 + 0.8, zs); add(g, rim, ironBlack()); }
  return [[xa, y0, zs - 0.6, xb, y0 + 0.8, zs + 0.6]];
}

// ================================================================================================ 推广 (第八轮, 2026-12-18)
// User e9b7bd4b: the 太和殿 sample (accepted) rolled out to 后三宫 (乾清宫 / 交泰殿 / 坤宁宫), 养心殿, 东西六宫正殿, 皇极殿, 慈宁宫, at the same
// standard: carved 暗金 宝座 / 屏风 (one 古金 palette), bronze / enamel 陈设, 黑底金字 殿内匾; 金龙柱 only in 太和殿 — every other hall's
// columns stay 暗红. Layouts follow the 全景故宫 (pano.dpm.org.cn) / dpm descriptions of each hall: 宝座 + 屏风 on a low 地平 in the 明间,
// in front of the back 金柱 row; 后妃正殿 add 掌扇 ×2, 香筒 ×2, 宫灯 ×2 and 落地罩 between 明间 and 次间; 皇极殿 / 乾清宫 take the
// 太和殿 set (仙鹤, 香亭, 鼎, 甪端, 宝象); 养心殿 adds the 东暖阁 垂帘 (two 宝座 with a yellow gauze screen between). 延禧宫 has no 正殿
// (灵沼轩 遗构) and is left out. Every position / size is an estimate (估计); nothing was measured.
// Halls of zone A (后三宫) keep hark1's data/interiors.js entries; only their 陈设 list / 殿内匾 are overridden here at load.
// ------------------------------------------------------------------------------------------------ 2026-12-19: 天花 + 钦安殿
// 井口天花 (1.6 m 井口, est.): 青绿 ground, gilt frame line, blue 圆光 with a 沥粉贴金 正面龙, 岔角 clouds in the corners. One tile per 井口,
// mapped in hall-local metres so the tiles sit between the stock gilt 支条 grid (which is laid on multiples of 1.6 m).
function frontDragon(c, cx, cy, R, gold, dark) {   // 正面龙: the head faces the viewer, body coiled round the 圆光, four claws, 火珠 below
  c.lineCap = "round"; c.lineJoin = "round";
  const pts = []; for (let k = 0; k <= 60; k++) { const t = k / 60, a = -Math.PI / 2 + 0.5 + t * Math.PI * 1.75; pts.push([cx + Math.cos(a) * R * (0.62 - 0.1 * t), cy + Math.sin(a) * R * (0.62 - 0.1 * t)]); }
  const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts) c.lineTo(q[0], q[1]); };
  c.strokeStyle = dark; c.lineWidth = R * 0.2; path(); c.stroke(); c.strokeStyle = gold; c.lineWidth = R * 0.14; path(); c.stroke();
  c.strokeStyle = dark; c.lineWidth = 1; for (let k = 2; k < pts.length - 2; k += 2) { c.beginPath(); c.arc(pts[k][0], pts[k][1], R * 0.04, 0, 3); c.stroke(); }
  for (const k of [8, 24, 38, 52]) { const [x, y] = pts[k], dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy); c.strokeStyle = gold; c.lineWidth = R * 0.05;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx / l * R * 0.2, y + dy / l * R * 0.2); c.stroke();
    for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(x + dx / l * R * 0.2, y + dy / l * R * 0.2); c.lineTo(x + dx / l * R * 0.28 + j * R * 0.05, y + dy / l * R * 0.28 - j * R * 0.03); c.stroke(); } }
  const hx = cx, hy = cy - R * 0.08;   // frontal head
  c.fillStyle = dark; c.beginPath(); c.ellipse(hx, hy, R * 0.25, R * 0.22, 0, 0, 7); c.fill(); c.fillStyle = gold; c.beginPath(); c.ellipse(hx, hy, R * 0.22, R * 0.19, 0, 0, 7); c.fill();
  c.strokeStyle = gold; c.lineWidth = R * 0.05; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(hx + s * R * 0.08, hy - R * 0.16); c.quadraticCurveTo(hx + s * R * 0.2, hy - R * 0.36, hx + s * R * 0.32, hy - R * 0.4); c.stroke();   // horns
    c.lineWidth = R * 0.025; c.beginPath(); c.moveTo(hx + s * R * 0.12, hy + R * 0.08); c.bezierCurveTo(hx + s * R * 0.35, hy + R * 0.05, hx + s * R * 0.32, hy + R * 0.3, hx + s * R * 0.48, hy + R * 0.32); c.stroke();   // whiskers
    for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(hx + s * R * 0.2, hy - R * 0.05 + j * R * 0.06); c.lineTo(hx + s * R * (0.34 + j * 0.02), hy - R * 0.12 + j * R * 0.09); c.stroke(); } }   // mane
  c.fillStyle = "#f2efe4"; for (const s of [-1, 1]) { c.beginPath(); c.arc(hx + s * R * 0.08, hy - R * 0.05, R * 0.045, 0, 7); c.fill(); }
  c.fillStyle = dark; for (const s of [-1, 1]) { c.beginPath(); c.arc(hx + s * R * 0.08, hy - R * 0.05, R * 0.022, 0, 7); c.fill(); }
  c.beginPath(); c.ellipse(hx, hy + R * 0.1, R * 0.1, R * 0.04, 0, 0, 7); c.fill();
  c.fillStyle = "#c8503a"; c.beginPath(); c.arc(cx, cy + R * 0.42, R * 0.08, 0, 7); c.fill();   // 火珠
}
// 天花 palettes after research/tianhua.md (2026-12-19): 太和殿 正面龙 close-up (澎湃新闻 周乾书摘 photo, aged-photo medians):
// 方光 蓝灰 #5C6769, 圆光 近黑深靛 #333135, 沥粉贴金 #E1D3A3 (toned down here), 岔角 红/粉/绿/墨 攒退 with white lines, 支条 深绿 #424941,
// 燕尾 金卷云 with a dark dot. Other motifs per hall from the same research (dpm pages, 院刊 papers); colours of those motifs est.
const TH = { zhi: "#424941", fang: "#5C6769", yuan: "#333135", gold: "#c8b27c", goldD: "#3a2c10", cha: ["#9F4B46", "#c98f86", "#4f7a5a", "#2a2a2a"] };
function crane2(c, x, y, s, flip, col, h) {   // flying crane, side view (双鹤)
  c.save(); c.translate(x, y); c.scale(flip, 1); c.lineCap = "round";
  c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * 0.32, s * 0.12, -0.2, 0, 7); c.fill();
  c.strokeStyle = col; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.28, -s * 0.06); c.quadraticCurveTo(s * 0.5, -s * 0.2, s * 0.62, -s * 0.12); c.stroke();
  c.fillStyle = h ? col : "#b0302a"; c.beginPath(); c.arc(s * 0.62, -s * 0.14, s * 0.035, 0, 7); c.fill();
  c.strokeStyle = col; c.lineWidth = s * 0.025; c.beginPath(); c.moveTo(s * 0.64, -s * 0.12); c.lineTo(s * 0.78, -s * 0.08); c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(-s * 0.05, -s * 0.05); c.quadraticCurveTo(-s * 0.1, -s * 0.55, s * 0.18, -s * 0.62); c.quadraticCurveTo(s * 0.12, -s * 0.3, s * 0.12, -s * 0.05); c.fill();
  if (!h) { c.fillStyle = "#1c1c1c"; c.beginPath(); c.moveTo(s * 0.08, -s * 0.5); c.quadraticCurveTo(s * 0.12, -s * 0.6, s * 0.18, -s * 0.62); c.lineTo(s * 0.13, -s * 0.42); c.fill(); }
  c.strokeStyle = col; c.lineWidth = s * 0.02; c.beginPath(); c.moveTo(-s * 0.3, s * 0.03); c.lineTo(-s * 0.62, s * 0.14); c.moveTo(-s * 0.3, s * 0.05); c.lineTo(-s * 0.6, s * 0.2); c.stroke();
  c.restore();
}
function phoenix(c, x, y, s, flip, col, tail, h) {   // 鸾凤: body, raised wing, three long tail plumes
  c.save(); c.translate(x, y); c.scale(flip, 1); c.lineCap = "round";
  c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * 0.22, s * 0.1, 0.3, 0, 7); c.fill();
  c.strokeStyle = col; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.18, s * 0.04); c.quadraticCurveTo(s * 0.34, -s * 0.08, s * 0.32, -s * 0.24); c.stroke();
  c.beginPath(); c.arc(s * 0.32, -s * 0.26, s * 0.045, 0, 7); c.fill();
  c.beginPath(); c.moveTo(-s * 0.02, -s * 0.04); c.quadraticCurveTo(s * 0.05, -s * 0.45, -s * 0.22, -s * 0.5); c.quadraticCurveTo(-s * 0.1, -s * 0.25, -s * 0.12, -s * 0.02); c.fill();
  for (const [k, w] of [[0, 0.04], [1, 0.03], [2, 0.03]]) { c.strokeStyle = h ? col : tail[k]; c.lineWidth = s * w; c.beginPath(); c.moveTo(-s * 0.18, s * 0.04);
    c.bezierCurveTo(-s * 0.45, s * (0.1 + k * 0.1), -s * 0.4, s * (0.4 + k * 0.08), -s * (0.65 - k * 0.05), s * (0.3 + k * 0.12)); c.stroke(); }
  c.restore();
}
function bat(c, x, y, s, a, col) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, -s * 0.15);
  c.quadraticCurveTo(s * 0.35, -s * 0.45, s * 0.6, -s * 0.1); c.quadraticCurveTo(s * 0.4, -s * 0.05, s * 0.35, s * 0.12); c.quadraticCurveTo(s * 0.15, 0, 0, s * 0.2);
  c.quadraticCurveTo(-s * 0.15, 0, -s * 0.35, s * 0.12); c.quadraticCurveTo(-s * 0.4, -s * 0.05, -s * 0.6, -s * 0.1); c.quadraticCurveTo(-s * 0.35, -s * 0.45, 0, -s * 0.15); c.fill(); c.restore(); }
function tianhua(motif) {
  TX.th = TX.th || {}; if (TX.th[motif]) return TX.th[motif];
  const W = 512, C = document.createElement("canvas"), Hc = document.createElement("canvas"); C.width = Hc.width = W; C.height = Hc.height = W;
  const c = C.getContext("2d"), h = Hc.getContext("2d"), R = rng(77), m = W / 2;
  h.fillStyle = "#202020"; h.fillRect(0, 0, W, W);
  if (motif === "shou") {   // 太极殿: 板条抹灰 plaster ceiling, 石膏堆塑 五福捧寿 (relief, est. layout)
    c.fillStyle = "#e2dccd"; c.fillRect(0, 0, W, W);
    for (const ctx of [c, h]) { ctx.strokeStyle = ctx === c ? "#cfc7b4" : "#9a9a9a"; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(m, m, W * 0.22, 0, 7); ctx.stroke(); }
    c.font = `bold ${W * 0.2}px 'Noto Serif CJK TC','Noto Serif CJK SC',serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#c9c0aa"; c.fillText("壽", m, m + 4);
    h.font = c.font; h.textAlign = "center"; h.textBaseline = "middle"; h.fillStyle = "#d0d0d0"; h.fillText("壽", m, m + 4);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5, x = m + Math.cos(a) * W * 0.34, y = m + Math.sin(a) * W * 0.34; bat(c, x, y, W * 0.14, a + Math.PI / 2, "#cfc6b0"); bat(h, x, y, W * 0.14, a + Math.PI / 2, "#c8c8c8"); }
  } else if (motif === "paper") {   // 永和宫: 白樘箅子 顶棚 (white paper over a lattice; faint lattice lines, est.)
    c.fillStyle = "#e9e4d6"; c.fillRect(0, 0, W, W); c.strokeStyle = "#d6cfbd"; c.lineWidth = 3; for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(k * W / 4, 0); c.lineTo(k * W / 4, W); c.moveTo(0, k * W / 4); c.lineTo(W, k * W / 4); c.stroke(); }
  } else {
    const B = 34;
    c.fillStyle = TH.zhi; c.fillRect(0, 0, W, W);
    c.fillStyle = TH.fang; c.fillRect(B, B, W - 2 * B, W - 2 * B);
    for (const [x, y] of [[0, 0], [W, 0], [0, W], [W, W]]) {   // 燕尾 / 轱辘 at the 支条 crossings (tile corners)
      c.fillStyle = "#a8925e"; c.beginPath(); c.arc(x, y, 52, 0, 7); c.fill(); c.fillStyle = "#1e1e1a"; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill();
      h.fillStyle = "#8a8a8a"; h.beginPath(); h.arc(x, y, 52, 0, 7); h.fill();
      cloudCurl(c, h, x + (x ? -70 : 70), y + (y ? -18 : 18), 22, "#a8925e", "#7a7a7a"); cloudCurl(c, h, x + (x ? -18 : 18), y + (y ? -70 : 70), 22, "#a8925e", "#7a7a7a"); }
    c.strokeStyle = TH.gold; c.lineWidth = 5; c.strokeRect(B + 10, B + 10, W - 2 * B - 20, W - 2 * B - 20); h.strokeStyle = "#b0b0b0"; h.lineWidth = 7; h.strokeRect(B + 10, B + 10, W - 2 * B - 20, W - 2 * B - 20);   // 方光 line
    TH.cha.forEach((col, i) => { const [x, y] = [[B + 62, B + 62], [W - B - 62, B + 62], [B + 62, W - B - 62], [W - B - 62, W - B - 62]][i];   // 岔角 攒退 clouds
      for (const [cc, r] of [[col, 34], ["#e8e2d0", 20], [col, 14]]) { c.fillStyle = cc; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      cloudCurl(c, h, x, y, 40, "#f0ebdc", "#8a8a8a"); });
    c.fillStyle = TH.yuan; c.beginPath(); c.arc(m, m, W * 0.32, 0, 7); c.fill();   // 圆光
    c.strokeStyle = TH.gold; c.lineWidth = 6; c.stroke(); h.strokeStyle = "#c0c0c0"; h.lineWidth = 8; h.beginPath(); h.arc(m, m, W * 0.32, 0, 7); h.stroke();
    const P = [TH.gold, TH.goldD], PH = ["#b8b8b8", "#606060"];
    if (motif === "zhengmian") { frontDragon(c, m, m, W * 0.28, TH.gold, TH.goldD); frontDragon(h, m, m, W * 0.28, "#b0b0b0", "#606060"); }
    else if (motif === "shengjiang") { dragon(c, h, m, m, 270, 270, P, 1, 0.9, R, false); }
    else if (motif === "erlong") { for (const d of [-1, 1]) dragon(c, h, m + d * 52, m + d * 30, 170, 190, P, d, 0.3 + d, R, false);
      c.fillStyle = "#b8463a"; c.beginPath(); c.arc(m, m, 15, 0, 7); c.fill(); }
    else if (motif === "he") { crane2(c, m - 30, m - 40, 190, 1, "#e8e4da"); crane2(c, m + 40, m + 55, 170, -1, "#e8e4da"); crane2(h, m - 30, m - 40, 190, 1, "#b0b0b0", true); crane2(h, m + 40, m + 55, 170, -1, "#b0b0b0", true); }
    else if (motif === "fengluan") { const T = ["#b8463a", "#4f7a5a", "#c8b27c"]; phoenix(c, m + 20, m - 40, 210, 1, TH.gold, T); phoenix(c, m - 20, m + 60, 180, -1, TH.gold, T);
      phoenix(h, m + 20, m - 40, 210, 1, "#b0b0b0", T, true); phoenix(h, m - 20, m + 60, 180, -1, "#b0b0b0", T, true); }
  }
  const mt = new THREE.MeshStandardMaterial({ map: tex(C, true), normalMap: tex(nrmFrom(blurred(Hc, 1.5), 5), false), normalScale: new THREE.Vector2(1, 1),
    roughness: motif === "shou" || motif === "paper" ? 0.9 : 0.72, metalness: motif === "shou" || motif === "paper" ? 0 : 0.12, envMapIntensity: 0.5, emissive: 0x050505, name: "bint_tianhua_" + motif, side: THREE.DoubleSide });
  return (TX.th[motif] = mt);
}
function zaojingUp(ig, Z, yc) {   // stock 藻井 (square → octagon → round, ball) re-faced: carved gold tiers, 蟠龙 disc at the top, bright 轩辕镜
  const G = carveGold();
  if (!TX.pan) { const W = 512, C = document.createElement("canvas"); C.width = C.height = W; const c = C.getContext("2d");
    c.fillStyle = "#6c5126"; c.fillRect(0, 0, W, W); for (let i = 0; i < 10; i++) cloudCurl(c, null, W / 2 + Math.cos(i * 0.63) * W * 0.38, W / 2 + Math.sin(i * 0.63) * W * 0.38, 40, "#4a3410");
    frontDragon(c, W / 2, W / 2, W * 0.42, "#b8924a", "#3a2a0c");
    TX.pan = new THREE.MeshStandardMaterial({ map: tex(C, true), roughness: 0.45, metalness: 0.7, emissive: 0x070401, envMapIntensity: 0.7, side: THREE.DoubleSide, name: "bint_panlong" }); }
  ig.traverse((o) => {
    if (!o.isMesh || Math.hypot(o.position.x - Z.x, o.position.z - Z.z) > 0.05 || o.position.y < yc - 0.2) return;
    const t = o.geometry.type;
    if (t === "CylinderGeometry" || t === "RingGeometry") { o.material = G; o.material.side = THREE.DoubleSide; }
    else if (t === "CircleGeometry") o.material = TX.pan;
  });
}
function tianhuaOn(ig, motif) {
  const M = tianhua(motif), P = 1.6, flat = motif === "shou", paper = motif === "paper";
  const zhi = plain("zhitiao", { color: 0x3a4038, roughness: 0.75, envMapIntensity: 0.4, name: "bint_zhitiao" }), paperG = plain("paperG", { color: 0xd6cfbd, roughness: 0.9, name: "bint_paper_grid" });
  const drop = [];
  ig.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (o.material.name === "int_grid") { if (flat) drop.push(o); else o.material = paper ? paperG : zhi; return; }   // 支条: 深绿 (plaster ceiling: none)
    if (o.material.name !== "int_ceiling" || o.geometry.type !== "BoxGeometry") return;
    const geo = o.geometry, uv = geo.attributes.uv, p = geo.attributes.position, n = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const x = p.getX(i) + o.position.x, z = p.getZ(i) + o.position.z; if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x / P, -z / P); else uv.setXY(i, 0.5, 0.5); }
    uv.needsUpdate = true; o.material = M;
  });
  for (const o of drop) { o.parent.remove(o); o.geometry.dispose(); }
}
// 钦安殿: the stock 神台 (须弥座 altar, canopy, block figure, 供桌 + 五供) is replaced by the refined set. The stock altar / 供桌 colliders
// (computed at startup) stay as they were; the new pieces sit on the same footprints, the side 龛 get colliders of their own (extra).
function clothM(key, col) { return plain(key, { color: col, roughness: 0.92, envMapIntensity: 0.3, side: THREE.DoubleSide, name: "bint_cloth_" + key }); }
function tablet(text, w, h) {   // 神牌: red field, gilt frame, gilt vertical text
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = Math.round(256 * h / w); const c = cv.getContext("2d"), H = cv.height;
  c.fillStyle = "#8a6a30"; c.fillRect(0, 0, 256, H); c.fillStyle = "#7a1810"; c.fillRect(18, 18, 220, H - 36);
  const ch = [...text], fs = Math.min(150, (H - 60) / ch.length * 0.92); c.font = `bold ${fs}px 'Noto Serif CJK TC','Noto Serif CJK SC','Songti TC','SimSun',serif`; c.textAlign = "center"; c.textBaseline = "middle";
  ch.forEach((t, i) => { c.fillStyle = "#e0bc5a"; c.fillText(t, 128, 30 + fs * 0.55 + i * ((H - 60) / ch.length)); });
  return new THREE.MeshStandardMaterial({ map: tex(cv, true), roughness: 0.5, metalness: 0.2, name: "bint_tablet_" + text });
}
function zhenwu(g, x, z, yb, s) {   // 玄天上帝 seated (铜鎏金, simplified): 披发, 跣足 on 龟蛇, 剑 in the right hand; ~1.7 m seated incl. seat × s
  const G = plain("gilt2", { color: 0x7a5a26, roughness: 0.38, metalness: 0.75, emissive: 0x050301, envMapIntensity: 0.7, name: "bint_gilt_statue" }), K = bronze(), D = plain("hairD", { color: 0x2a2016, roughness: 0.6, metalness: 0.3, name: "bint_statue_hair" });
  const c = grp(g, x, z, yb, 0, s), Cl = clothM("robeBlue", 0x161c30);
  boxUV(c, carveGold(), -0.55, 0, -0.45, 0.55, 0.55, 0.35, 0.5);   // seat
  add(c, lathe([[0, 0.55], [0.34, 0.55], [0.36, 0.75], [0.3, 1.05], [0.26, 1.25], [0.2, 1.38], [0, 1.42]], 24), G);   // torso (铠甲 under the robe)
  const robe = lathe([[0.0, 0.5], [0.42, 0.5], [0.4, 0.62], [0.35, 0.85], [0.3, 1.1], [0.26, 1.32], [0.0, 1.36]], 24); robe.scale(1.0, 1, 0.75); add(c, robe, Cl);   // 青缎绣金龙袍 (draped)
  for (const sx of [-1, 1]) {
    const lap = new THREE.BoxGeometry(0.22, 0.2, 0.55); lap.translate(sx * 0.17, 0.65, 0.22); add(c, lap, Cl);
    add(c, tube([[sx * 0.17, 0.6, 0.48], [sx * 0.19, 0.3, 0.52], [sx * 0.2, 0.1, 0.58]], 0.075, 6, 8), G);   // shins
    const ft = new THREE.BoxGeometry(0.11, 0.06, 0.24); ft.translate(sx * 0.2, 0.06, 0.66); add(c, ft, G);   // 跣足
    add(c, tube([[sx * 0.3, 1.25, 0.0], [sx * 0.4, 1.0, 0.08], [sx * 0.32, 0.8, 0.3]], 0.085, 8, 8), Cl);   // arms
    const hd = new THREE.SphereGeometry(0.07, 10, 8); hd.translate(sx * 0.3, 0.78, 0.36); add(c, hd, G);
  }
  add(c, tube([[0.3, 0.8, 0.38], [0.34, 1.5, 0.3], [0.36, 1.95, 0.26]], 0.025, 6, 6), plain("blade", { color: 0xb8b8b0, roughness: 0.25, metalness: 0.9, name: "bint_blade" }));   // 剑
  const head = new THREE.SphereGeometry(0.16, 18, 14); head.scale(0.9, 1.1, 0.95); head.translate(0, 1.6, 0.02); add(c, head, G);
  const hair = new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62); hair.scale(0.95, 1.1, 1); hair.translate(0, 1.62, -0.02); add(c, hair, D);
  add(c, tube([[-0.12, 1.55, -0.12], [-0.2, 1.3, -0.15], [-0.22, 1.05, -0.12]], 0.06, 8, 6), D); add(c, tube([[0.12, 1.55, -0.12], [0.2, 1.3, -0.15], [0.22, 1.05, -0.12]], 0.06, 8, 6), D);   // 披发
  add(c, tube([[0, 1.48, 0.15], [0, 1.36, 0.17], [0, 1.24, 0.14]], 0.03, 6, 6), D);   // 长须
  // 龟蛇 under the feet
  const tt = new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); tt.scale(1.3, 0.5, 1); tt.translate(-0.12, 0.0, 0.85); add(c, tt, K);
  add(c, tube([[0.1, 0.05, 0.75], [0.3, 0.1, 0.85], [0.2, 0.06, 1.0], [0.0, 0.12, 0.95], [-0.1, 0.18, 1.02]], 0.035, 16, 6), K);
  return c;
}
function niche(g, x, z, yb, w, d, h) {   // 神龛: lacquer posts, gilt carved 龛檐 + crest, 绣金龙帐幔 (blue-black with gold) tied back at the sides
  const L = lacquer(), G = carveGold(), Cl = clothM("zhangman", 0x141a2c);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxUV(g, L, x + sx * w / 2 - 0.07, yb, z + sz * d / 2 - 0.07, x + sx * w / 2 + 0.07, yb + h, z + sz * d / 2 + 0.07, 0.5);
  boxUV(g, L, x - w / 2, yb, z - d / 2, x + w / 2, yb + h, z - d / 2 + 0.05, 0.6);   // back board
  boxUV(g, G, x - w / 2 - 0.2, yb + h, z - d / 2 - 0.1, x + w / 2 + 0.2, yb + h + 0.32, z + d / 2 + 0.2, 0.5);   // 龛檐
  const cr = new THREE.Shape(); cr.moveTo(-w / 2 - 0.1, 0); cr.lineTo(w / 2 + 0.1, 0); cr.lineTo(w / 2 - 0.15, 0.32); cr.quadraticCurveTo(0, 0.62, -w / 2 + 0.15, 0.32); cr.closePath();
  const cg = scaleUV(extrude(cr, 0.06, 0.01), 0.5); cg.translate(x, yb + h + 0.32, z + d / 2 + 0.12); add(g, cg, G);   // carved crest
  for (const sx of [-1, 1]) { const cu = new THREE.PlaneGeometry(0.35, h * 0.85); cu.translate(x + sx * (w / 2 - 0.2), yb + h * 0.55, z + d / 2 + 0.1); add(g, cu, Cl, false);
    const tie = new THREE.TorusGeometry(0.1, 0.02, 6, 12); tie.translate(x + sx * (w / 2 - 0.2), yb + h * 0.5, z + d / 2 + 0.12); add(g, tie, G); }
  const val = new THREE.PlaneGeometry(w, 0.35); val.translate(x, yb + h - 0.2, z + d / 2 + 0.11); add(g, val, Cl, false);   // 帐檐
}
function wugong(g, x, z, yt) {   // 古铜五供: 香炉 + 蜡扦 ×2 (red candles) + 花瓶 ×2
  const K = bronze(), R = crownRed();
  add(g, lathe([[0, 0], [0.16, 0], [0.2, 0.08], [0.21, 0.2], [0.16, 0.28], [0, 0.28]], 18).translate(x, yt, z), K);
  for (const sx of [-1, 1]) { add(g, lathe([[0, 0], [0.1, 0], [0.04, 0.05], [0.03, 0.38], [0.1, 0.42], [0, 0.44]], 12).translate(x + sx * 0.45, yt, z), K);
    add(g, new THREE.CylinderGeometry(0.028, 0.032, 0.26, 8).translate(x + sx * 0.45, yt + 0.57, z), R);
    add(g, lathe([[0, 0], [0.08, 0], [0.12, 0.12], [0.06, 0.28], [0.05, 0.34], [0.09, 0.4], [0, 0.4]], 14).translate(x + sx * 0.85, yt, z), K); }
}
function haideng(g, x, z, y0) {   // 铜丝罩海灯 on a red lacquer 香几 (est.)
  const K = bronze(), L = lacquer(), G = carveGold();
  boxUV(g, L, x - 0.35, y0, z - 0.35, x + 0.35, y0 + 0.75, z + 0.35, 0.5); boxUV(g, G, x - 0.4, y0 + 0.75, z - 0.4, x + 0.4, y0 + 0.82, z + 0.4, 0.4);
  const yt = y0 + 0.82; add(g, new THREE.CylinderGeometry(0.06, 0.12, 0.5, 10).translate(x, yt + 0.25, z), K);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.55, 4).translate(x + Math.cos(a) * 0.28, yt + 0.78, z + Math.sin(a) * 0.28), K); }
  for (const yy of [0.5, 0.78, 1.05]) add(g, new THREE.TorusGeometry(0.28, 0.012, 4, 24).rotateX(Math.PI / 2).translate(x, yt + yy, z), K);
  add(g, new THREE.SphereGeometry(0.1, 10, 8).translate(x, yt + 0.62, z), plain("flame", { color: 0xffb050, emissive: 0xc06010, roughness: 0.5, name: "bint_flame" }));
}
function fan(g, x, z, top, len, col) {   // 神旛: long hanging banner, colour body with a red border and a gilt head (est.)
  const G = carveGold(); boxUV(g, G, x - 0.19, top - 0.1, z - 0.03, x + 0.19, top, z + 0.03, 0.3);
  const b = new THREE.PlaneGeometry(0.3, len); b.translate(x, top - 0.1 - len / 2, z); add(g, b, clothM("fan" + col, col), false);
  const e = new THREE.PlaneGeometry(0.36, 0.1); e.translate(x, top - 0.16 - len, z + 0.005); add(g, e, crownRed(), false);
}
function qinan(ig, F, I, y0, ceilY) {
  const A = I.altar, extra = [];
  // drop the stock 神台 pieces (canopy, figure, 供桌 + 五供) — everything centred on the altar / 供桌 footprints above the floor
  const kill = [], bb = new THREE.Box3(), cc = new THREE.Vector3(); ig.updateMatrixWorld(true);
  for (const o of ig.children) { if (!o.isMesh) continue; o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); bb.getCenter(cc);
    if (Math.abs(cc.x) < A.w / 2 + 0.35 && cc.z > A.z - A.d / 2 - 0.3 && cc.z < A.z + A.d / 2 + 1.3 && cc.y > y0 + 0.02 && cc.y < y0 + A.h + (A.nh || 3) + 0.8) kill.push(o); }
  for (const o of kill) { ig.remove(o); o.geometry.dispose(); }
  const g = new THREE.Group(); g.name = "bint_refined"; ig.add(g);
  const L = lacquer(), G = carveGold(), z = A.z, yb = y0 + A.h, nh = Math.min(A.nh || 2.8, ceilY - yb - 0.9);
  // 须弥座 altar (same footprint as the stock one)
  boxUV(g, G, -A.w / 2 - 0.05, y0, z - A.d / 2 - 0.05, A.w / 2 + 0.05, y0 + 0.14, z + A.d / 2 + 0.05, 0.5);
  boxUV(g, L, -A.w / 2 + 0.08, y0 + 0.14, z - A.d / 2 + 0.08, A.w / 2 - 0.08, yb - 0.16, z + A.d / 2 - 0.08, 0.6);
  boxUV(g, G, -A.w / 2 + 0.03, y0 + 0.35, z - A.d / 2 + 0.03, A.w / 2 - 0.03, y0 + 0.5, z + A.d / 2 - 0.03, 0.4);
  boxUV(g, G, -A.w / 2 - 0.05, yb - 0.16, z - A.d / 2 - 0.05, A.w / 2 + 0.05, yb, z + A.d / 2 + 0.05, 0.5);
  // 正龛 + 玄天上帝 + 神牌
  niche(g, 0, z - 0.05, yb, A.w * 0.72, A.d * 0.85, nh);
  zhenwu(g, 0, z - 0.35, yb, Math.min(1, (nh - 0.25) / 2.05));
  { const tg = new THREE.BoxGeometry(0.32, 0.95, 0.06), uv = tg.attributes.uv; for (let k = 0; k < uv.count; k++) if (Math.floor(k / 4) !== 4) uv.setXY(k, 0.02, 0.02);
    tg.translate(0, yb + 0.5, z + A.d / 2 - 0.15); add(g, tg, tablet("玄天上帝", 0.32, 0.95)); boxUV(g, G, -0.24, yb, z + A.d / 2 - 0.25, 0.24, yb + 0.06, z + A.d / 2 - 0.05, 0.3); }
  // 红漆描金大案 + 五供 (on the stock 供桌 footprint), 海灯 before it, 太平有象 ×1 对, 香炉 ×2
  const tz = z + A.d / 2 + 0.8;
  boxUV(g, L, -1.15, y0, tz - 0.38, 1.15, y0 + 0.84, tz + 0.38, 0.6); boxUV(g, G, -1.25, y0 + 0.84, tz - 0.44, 1.25, y0 + 0.92, tz + 0.44, 0.4);
  for (const sx of [-1, 1]) { const sc = new THREE.CylinderGeometry(0.09, 0.09, 0.5, 10, 1, false, 0, Math.PI); sc.rotateZ(Math.PI / 2); sc.translate(sx * 1.25, y0 + 0.96, tz); add(g, sc, G); }   // 卷书 ends
  wugong(g, 0, tz, y0 + 0.92);
  haideng(g, 0, tz + 1.3, y0);
  baoxiang(g, -1.9, tz + 0.2, y0, 0, 0.75); baoxiang(g, 1.9, tz + 0.2, y0, 0, 0.75);
  { const c1 = censer(g, -2.6, tz + 2.0, y0); c1.scale.setScalar(0.75); const c2 = censer(g, 2.6, tz + 2.0, y0); c2.scale.setScalar(0.75); }
  // 东西大龛 (smaller seated figures on lower altars), colliders added
  for (const sx of [-1, 1]) {
    const x = sx * (A.w / 2 + 1.35), w = 1.7, d = 1.2, h = 0.8, zz = z + 0.1;
    boxUV(g, L, x - w / 2, y0, zz - d / 2, x + w / 2, y0 + h, zz + d / 2, 0.6); boxUV(g, G, x - w / 2 - 0.04, y0 + h - 0.1, zz - d / 2 - 0.04, x + w / 2 + 0.04, y0 + h, zz + d / 2 + 0.04, 0.4);
    niche(g, x, zz - 0.05, y0 + h, w * 0.85, d * 0.8, Math.min(2.2, ceilY - y0 - h - 0.9)); zhenwu(g, x, zz - 0.25, y0 + h, 0.7);
    boxUV(g, L, x - 0.7, y0, zz + d / 2 + 0.25, x + 0.7, y0 + 0.82, zz + d / 2 + 0.85, 0.6); wugong(g, x, zz + d / 2 + 0.55, y0 + 0.82);   // 大案 + 五供 (shorter)
    extra.push([x - w / 2, y0, zz - d / 2, x + w / 2, y0 + h + 2.4, zz + d / 2], [x - 0.7, y0, zz + d / 2 + 0.25, x + 0.7, y0 + 0.82, zz + d / 2 + 0.85]);
  }
  // 神旛 ×4 hanging in front of the altar, 匾「统握元枢」 above the 正龛
  for (const [x, col] of [[-2.55, 0x8a6618], [2.55, 0x8a6618], [-2.95, 0x1a2850], [2.95, 0x1a2850]]) fan(g, x, z + A.d / 2 + 0.5, ceilY - 0.35, Math.min(2.0, ceilY - y0 - 3.2), col);   // 神旛 at the altar's flanks, clear of the 正龛
  innerPlaque(g, { text: "统握元枢", w: 2.6, h: 0.9, z: z - A.d / 2 - 0.1 }, Math.min(yb + nh + 1.25, ceilY - 0.85), extra);
  return extra;
}

function hallGeom(key) {   // interior bounds of a B kit hall, hall-local: back 金柱 row, back wall face, front wall line, 明间 width
  const S = B_SPECS[key], KIT = window.GGKit; if (!S || !KIT) return null;
  const F = KIT.hallFrame(Object.assign({}, S, { page: { x: 0, y: 0, z: 0, rot: 0 } })), nz = F.nz, nx = F.nx, wt = (S.wallT || 1.0) / 2 + 0.05;
  const mi = Math.floor((nx - 1) / 2), mid = F.AX[mi + 1] - F.AX[mi];
  return { S, F, back: F.RW[nz - 2], wall: F.RW[nz - 1] + wt, front: S.double || S.frontCols === "jin" ? F.RW[1] : F.RW[0], mid, AX: F.AX,
    room: (S.double ? F.y0L - 0.45 : F.y0L - 0.3) - F.yt, five: nx - 1 >= 5 };
}
function promote() {
  // ---- 东西六宫正殿 (后妃): 乾隆十二宫匾 (乾隆六年 / 1741 for the 东西十二宫; text after the published list, not checked panel by panel)
  const FEI = { jingrengong: "赞德宫闱", chengqiangong: "德成柔顺", zhongcuigong: "淑慎温和", yonghegong: "仪昭淑慎", jingyanggong: "柔嘉肃敬",
    yongshougong: "令仪淑德", yikungong: "懿恭婉顺", chuxiugong: "茂修内治", taijidian: "勤襄内政", changchungong: "敬修内则", xianfugong: "内职钦承" };
  for (const key in FEI) {
    const H = hallGeom(key); if (!H) continue;
    const d = 2.4, h = 0.36, w = Math.min(H.mid - 0.9, 4.6), z = H.back + 0.32 + d / 2, sw = Math.min(H.mid - 1.0, 3.8);
    const zf = z + d / 2 + 2 * 0.3;   // front of the 踏跺
    INTERIORS[key] = {
      ceil: H.room - 0.1, dais: { z, w, d, h, steps: 2, stairW: 1.6 }, throne: { w: 1.25, d: 0.85, h: 1.3 }, screen: { panels: 3, w: sw, h: 2.5, t: 0.16 },
      gilt: [], cols: [],
      decor: [["zhangshan", -(sw / 2 - 0.25), z - d / 2 + 0.75, true], ["zhangshan", sw / 2 - 0.25, z - d / 2 + 0.75, true],
              ["xiangting", -(w / 2 + 0.55), z + 0.2, false, 0.72], ["xiangting", w / 2 + 0.55, z + 0.2, false, 0.72],
              ["lamp", -(H.mid / 2 - 0.6), zf + 1.4], ["lamp", H.mid / 2 - 0.6, zf + 1.4]],
      bPlaque: { text: FEI[key], w: Math.min(H.mid * 0.7, 3.2), h: 0.9, z: H.back + 0.12 }, bZhao: H.five ? [-H.mid / 2, H.mid / 2] : [], bRoom: [H.back, H.front],
      tp: 3.0,
    };
    REFINE[key] = true;
  }
  // ---- 养心殿: 明间 宝座 / 屏风 / 御案 with「中正仁和」; 东暖阁 垂帘 (宝座 front and back, yellow gauze between); 落地罩 at the 明间 lines
  { const key = "yangxindian", H = hallGeom(key);
    if (H) {
      const d = 2.6, z = H.back + 0.32 + d / 2, w = Math.min(H.mid - 0.8, 4.8), sw = Math.min(H.mid - 0.9, 4.4), zf = z + d / 2 + 3 * 0.3;
      const ex = H.AX[H.AX.length - 3] + 0.2;   // 东暖阁 centre (east 次间 / 梢间 line), est.
      INTERIORS[key] = {
        ceil: H.room - 0.1, dais: { z, w, d, h: 0.5, steps: 3, stairW: 1.8 }, throne: { w: 1.5, d: 1.0, h: 1.5 }, screen: { panels: 5, w: sw, h: 2.8, t: 0.18 },
        gilt: [], cols: [],
        decor: [["desk", 0, z + d / 2 - 0.45, true], ["xiangting", -(w / 2 + 0.6), z + 0.3, false, 0.8], ["xiangting", w / 2 + 0.6, z + 0.3, false, 0.8],
                ["lamp", -(H.mid / 2 - 0.6), zf + 1.2], ["lamp", H.mid / 2 - 0.6, zf + 1.2],
                ["throneS", ex, H.back + 0.9, false], ["throneS", ex, H.back + 3.1, false]],
        bPlaque: { text: "中正仁和", w: Math.min(H.mid * 0.72, 3.4), h: 1.0, z: H.back + 0.12 }, bZhao: [-H.mid / 2, H.mid / 2], bRoom: [H.back, H.front],
        bCurtain: { x: ex, z: H.back + 2.0, w: 3.0 }, tp: 3.2,
      };
      REFINE[key] = true;
    }
  }
  // ---- 皇极殿 (宁寿宫 前殿, 太和殿 形制) and 慈宁宫: 地平床 with 宝座 / 屏风 / 甪端 / 宝象; 仙鹤, 香亭, 鼎 on the floor; columns 暗红
  for (const [key, o] of [["huangjidian", { d: 3.6, h: 1.0, steps: 4, w: 7.4, sw: 7.0, panels: 7, sh: 3.4, beasts: true, dings: 3 }],
                          ["cininggong", { d: 3.2, h: 0.8, steps: 4, w: 6.2, sw: 5.8, panels: 5, sh: 3.0, beasts: false, dings: 2 }]]) {
    const H = hallGeom(key); if (!H) continue;
    const z = H.back + 0.4 + o.d / 2, zf = z + o.d / 2 + o.steps * 0.3, hw = o.w / 2;
    const decor = [["crane", -(hw + 1.3), zf + 0.9], ["crane", hw + 1.3, zf + 0.9], ["xiangting", -2.0, zf + 0.8], ["xiangting", 2.0, zf + 0.8]];
    if (o.dings === 3) decor.push(["censer", -3.4, zf + 3.2], ["censer", 0, zf + 3.6], ["censer", 3.4, zf + 3.2]); else decor.push(["censer", -3.0, zf + 3.0], ["censer", 3.0, zf + 3.0]);
    if (o.beasts) decor.push(["baoxiang", -(hw - 0.75), z - 0.5, true], ["baoxiang", hw - 0.75, z - 0.5, true], ["luduan", -1.8, z + o.d / 2 - 0.45, true, 1, 0.25], ["luduan", 1.8, z + o.d / 2 - 0.45, true, 1, -0.25]);
    else decor.push(["zhangshan", -(o.sw / 2 - 0.3), z - o.d / 2 + 0.8, true], ["zhangshan", o.sw / 2 - 0.3, z - o.d / 2 + 0.8, true]);
    INTERIORS[key] = {
      ceil: H.room - 0.1, dais: { z, w: o.w, d: o.d, h: o.h, steps: o.steps, stairW: 2.2, side: false }, throne: { w: 1.7, d: 1.1, h: 1.6 },
      screen: { panels: o.panels, w: o.sw, h: o.sh, t: 0.22 }, gilt: [], cols: [], decor, bRoom: [H.back, H.front], tp: 4.0,
    };
    REFINE[key] = true;
  }
  // ---- 后三宫 (zone A data, hark1): 乾清宫 — 太和殿 set + 「正大光明」 (re-faced 黑底金字, right → left); 交泰殿 —「无为」; 坤宁宫 — 东暖阁 喜床,
  //      西 祭神 灶 / 锅 (no 宝座 in 坤宁宫)
  if (INTERIORS.qianqinggong) {
    const I = INTERIORS.qianqinggong, D = I.dais, zf = D.z + D.d / 2 + D.steps * 0.3, hw = D.w / 2;
    I.decor = [["luduan", -1.6, D.z + D.d / 2 - 0.4, true, 0.9, 0.25], ["luduan", 1.6, D.z + D.d / 2 - 0.4, true, 0.9, -0.25],
               ["baoxiang", -(hw - 0.6), D.z - 0.3, true, 0.9], ["baoxiang", hw - 0.6, D.z - 0.3, true, 0.9],
               ["crane", -(hw + 1.2), zf + 0.6], ["crane", hw + 1.2, zf + 0.6], ["xiangting", -2.0, zf + 0.6], ["xiangting", 2.0, zf + 0.6],
               ["censer", -3.2, zf + 2.8], ["censer", 3.2, zf + 2.8]];
    I.bPlaque = { text: "正大光明", w: I.plaque ? I.plaque.w : 4.4, h: I.plaque ? I.plaque.h : 1.4, z: I.plaque ? I.plaque.z : D.z - D.d / 2 - 0.4, y: I.plaque ? I.plaque.y : 7.9 };
    REFINE.qianqinggong = true;
  }
  if (INTERIORS.jiaotaidian) {
    const I = INTERIORS.jiaotaidian, D = I.dais;
    I.decor = [["zhangshan", -1.3, D.z - D.d / 2 + 0.6, true, 0.85], ["zhangshan", 1.3, D.z - D.d / 2 + 0.6, true, 0.85]];
    I.bPlaque = { text: "无为", w: 2.0, h: 0.9, z: D.z - D.d / 2 - 0.25 };
    REFINE.jiaotaidian = true;
  }
  if (INTERIORS.kunninggong) { INTERIORS.kunninggong.bKun = true; REFINE.kunninggong = true; }
  // ---- 2026-12-19 (user b0117c9e): 中和殿, 保和殿, 钦安殿 to the 太和殿 sample standard. References: dpm.org.cn 中和殿 / 保和殿 / 钦安殿 pages
  //      (天花 沥粉贴金正面龙, 金砖, 地屏宝座; 保和殿 雕镂金漆宝座), 清宫史续编 (匾「允执厥中」「皇建有极」), 人民画报 2025-10 中和殿内景
  //      (宝座前左右金质独角兽 = 甪端), 钦安殿陈设档 / 钦安殿综述 (正龛 玄天上帝铜像 披发跣足 仗剑 踏龟蛇, 帐幔, 神牌, 大案 五供, 海灯,
  //      东西大龛, 神旛, 太平有象 1 对, 匾「统握元枢」, 藻井). Layout and sizes est.; 中和殿 / 保和殿 have 天花 only (no 藻井 in the sources).
  if (INTERIORS.zhonghedian) {
    const I = INTERIORS.zhonghedian, D = I.dais, zf = D.z + D.d / 2 + D.steps * 0.3;
    I.decor = [["luduan", -1.45, D.z + D.d / 2 - 0.4, true, 0.8, 0.25], ["luduan", 1.45, D.z + D.d / 2 - 0.4, true, 0.8, -0.25],
               ["crane", -1.75, zf + 0.5, false, 0.85], ["crane", 1.75, zf + 0.5, false, 0.85], ["censer", -2.0, zf + 2.4, false, 0.85], ["censer", 2.0, zf + 2.4, false, 0.85]];
    I.bPlaque = { text: "允执厥中", w: 2.6, h: 0.95, z: D.z - D.d / 2 - 0.3 };
    I.bTianhua = true; REFINE.zhonghedian = true;
  }
  if (INTERIORS.baohedian) {
    const I = INTERIORS.baohedian, D = I.dais, zf = D.z + D.d / 2 + D.steps * 0.3, hw = D.w / 2;
    I.decor = [["luduan", -1.8, D.z + D.d / 2 - 0.45, true, 1, 0.25], ["luduan", 1.8, D.z + D.d / 2 - 0.45, true, 1, -0.25],
               ["crane", -(hw + 1.2), zf + 0.4], ["crane", hw + 1.2, zf + 0.4], ["xiangting", -2.0, zf + 0.7], ["xiangting", 2.0, zf + 0.7],
               ["censer", -3.6, zf + 2.6], ["censer", 3.6, zf + 2.6]];
    I.bPlaque = { text: "皇建有极", w: 4.0, h: 1.3, z: D.z - D.d / 2 - 0.35 };
    I.bTianhua = true; REFINE.baohedian = true;
  }
  if (INTERIORS.qinandian) {
    const I = INTERIORS.qinandian, A = I.altar;
    I.zaojing = { x: 0, z: A.z + A.d / 2 + 0.8, r: 1.7, depth: 1.3 };   // 藻井 over the 供案 (position est.)
    I.bQin = true; I.bTianhua = true; REFINE.qinandian = true;
  }
  // ---- 2026-12-19 天花 per hall (research/tianhua.md). 已核实: 太和 / 中和 / 保和 正面龙, 养心殿明间 / 永寿宫 升降龙, 景仁宫 二龙戏珠,
  //      景阳宫 双鹤, 承乾宫 鸾凤, 太极殿 石膏 五福捧寿, 永和宫 白樘箅子. 推断 (纹样未查到, 按殿等级用正面龙): 乾清宫, 交泰殿, 皇极殿, 钦安殿, 慈宁宫.
  //      未查到 → 原样不动: 钟粹宫, 长春宫, 咸福宫, 翊坤宫, 储秀宫, 坤宁宫 (东暖阁 白纸裱糊 双喜, 另做).
  const MOTIF = { taihedian: "zhengmian", zhonghedian: "zhengmian", baohedian: "zhengmian", qianqinggong: "zhengmian", jiaotaidian: "zhengmian",
    huangjidian: "zhengmian", qinandian: "zhengmian", cininggong: "zhengmian", yangxindian: "shengjiang", yongshougong: "shengjiang",
    jingrengong: "erlong", jingyanggong: "he", chengqiangong: "fengluan", taijidian: "shou", yonghegong: "paper" };
  for (const k in MOTIF) if (INTERIORS[k]) INTERIORS[k].bTianhua = MOTIF[k];
  // 藻井 (已核实): 养心殿明间 斗八混金蟠龙 over the 宝座 (size / position est.)
  if (INTERIORS.yangxindian && INTERIORS.yangxindian.dais) { const D = INTERIORS.yangxindian.dais; INTERIORS.yangxindian.zaojing = { x: 0, z: D.z + 0.3, r: 1.5, depth: 1.2 }; }
  // 皇极殿 八角浑金蟠龙藻井 (已核实) not built: the 皇极殿 kit's own 天花 / 梁架 sits 0.13 m above the interior 天花, so a recessed 藻井 renders as a black hole. Needs a hole in the kit (todo).
}


// 2026-12-23 大观园家具补齐 (reference https://github.com/yudiedeng/daguanyuan-new, thanks to yudiedeng;
// borrowed component copyright belongs to the original author): side-bay 多宝格/书架/挂画/纱灯/绣墩 for
// five-bay B halls. 匾额 and palace-specific pieces are untouched. Colliders appended via extra[].
function dgySide(g, key, I, y0, ceilY, extra) {
  const H = hallGeom(key); if (!H || !H.five || !I.bRoom) return;
  const wood = plain("dgywood", { color: 0x3a1e16, roughness: 0.5, name: "bint_dgy_wood" });
  const huali = plain("dgyhuali", { color: 0x9a6a3a, roughness: 0.55, name: "bint_dgy_huali" });
  const gilt = plain("dgygilt", { color: 0xc9a04a, roughness: 0.4, metalness: 0.6, name: "bint_dgy_gilt" });
  const porc = plain("dgyporc", { color: 0x9fb8a8, roughness: 0.3, name: "bint_dgy_celadon" });
  const blue = plain("dgyblue", { color: 0x2f4f8a, roughness: 0.3, name: "bint_dgy_bluewhite" });
  const book = plain("dgybook", { color: 0x2e3f5c, roughness: 0.85, name: "bint_dgy_book" });
  const paper = plain("dgypaper", { color: 0xe8dcbf, roughness: 0.9, emissive: 0x332211, name: "bint_dgy_paper" });
  const screenM = plain("dgyscreen", { color: 0xd9ccaa, roughness: 0.85, name: "bint_dgy_screen" });
  const B = (m, x0, a, z0, x1, b, z1) => boxUV(g, m, x0, y0 + a, z0, x1, y0 + b, z1, 1);
  const zb = I.bRoom[0] + 0.18;
  for (const side of [-1, 1]) {
    // NPC 寝床所在次间不放这组家具, 否则多宝格/案正挡床前, 玩家走不到床边 (翊坤宫华妃东次间, 养心殿龙床西次间; 2026-12-25 用户抽查)
    if ((key === "yikungong" && side > 0) || (key === "yangxindian" && side < 0)) continue;
    const cx = side < 0 ? (H.AX[0] + H.AX[1]) / 2 : (H.AX[H.AX.length - 2] + H.AX[H.AX.length - 1]) / 2;
    const w = Math.min(1.7, Math.abs(H.AX[1] - H.AX[0]) - 0.7); if (w < 0.8) continue;
    // 多宝格 against back wall of the side bay
    B(wood, cx - w / 2, 0, zb, cx + w / 2, 0.1, zb + 0.5);
    B(wood, cx - w / 2, 2.24, zb, cx + w / 2, 2.3, zb + 0.5);
    for (const sx of [-1, 1]) B(wood, sx > 0 ? cx + w / 2 - 0.03 : cx - w / 2, 0, zb, sx > 0 ? cx + w / 2 : cx - w / 2 + 0.03, 2.3, zb + 0.5);
    B(wood, cx - w / 2, 0.1, zb, cx + w / 2, 2.24, zb + 0.02);
    for (let r = 1; r < 4; r++) B(wood, cx - w / 2, 0.1 + r * 0.54, zb, cx + w / 2, 0.13 + r * 0.54, zb + 0.5);
    B(wood, cx - 0.015, 0.1, zb, cx + 0.015, 2.24, zb + 0.5);
    for (let r = 0; r < 4; r++) for (const sx of [-1, 1]) {
      const px = cx + sx * w / 4, py = 0.13 + r * 0.54, pick = (r + (sx > 0 ? 1 : 0)) % 3;
      if (pick === 0) { const v = lathe([[0.001, 0], [0.07, 0], [0.1, 0.14], [0.055, 0.32], [0.045, 0.4], [0.07, 0.46], [0.001, 0.46]], 14); v.translate(px, y0 + py, zb + 0.25); add(g, v, sx > 0 ? blue : porc); }
      else if (pick === 1) { for (let k = 0; k < 3; k++) B(k % 2 ? gilt : book, px - 0.16, py + k * 0.05, zb + 0.14, px + 0.16, py + k * 0.05 + 0.045, zb + 0.36); }
      else { const v = lathe([[0.04, 0], [0.1, 0.03], [0.11, 0.07], [0.001, 0.07]], 14); v.translate(px, y0 + py, zb + 0.25); add(g, v, blue); }
    }
    extra.push([cx - w / 2, y0, zb, cx + w / 2, y0 + 2.3, zb + 0.5]);
    // 挂画 + 纱灯 + 绣墩 in front of it
    B(screenM, cx - 0.34, 1.15, zb + 0.56, cx + 0.34, 2.3, zb + 0.58);
    B(book, cx - 0.38, 2.3, zb + 0.55, cx + 0.38, 2.46, zb + 0.59);
    const topY = Math.min(ceilY - 0.15, y0 + 3.4);
    const lg = new THREE.CylinderGeometry(0.2, 0.2, 0.42, 6); lg.translate(cx, topY - 0.6, zb + 1.7); add(g, lg, paper, false);
    const rod = new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8); rod.translate(cx, topY - 0.2, zb + 1.7); add(g, rod, gilt, false);
    const st = lathe([[0.152, 0], [0.19, 0.14], [0.194, 0.23], [0.19, 0.32], [0.152, 0.46], [0.001, 0.46]], 16); st.translate(cx + side * 0.75, y0, zb + 1.55); add(g, st, side > 0 ? porc : blue);
    // 官帽椅 pair flanking a small 翘头案 look:案 + chairs simplified to huali forms
    B(huali, cx - 0.65, 0.83, zb + 1.05, cx + 0.65, 0.88, zb + 1.45);
    for (const sx of [-1, 1]) { B(huali, cx + sx * 0.5 - 0.03, 0, zb + 1.1, cx + sx * 0.5 + 0.03, 0.83, zb + 1.16); B(huali, cx + sx * 0.5 - 0.03, 0, zb + 1.34, cx + sx * 0.5 + 0.03, 0.83, zb + 1.4); }
    extra.push([cx - 0.65, y0, zb + 1.05, cx + 0.65, y0 + 0.88, zb + 1.45]);
  }
}

// ------------------------------------------------------------------------------------------------ refine one hall's interior
function refine(key, g) {
  const ig = g.getObjectByName("interior"), F = g.userData.frame, I = INTERIORS[key], extra = [];
  if (!ig || !F || !I) return extra;
  const ceilY = F.ceil != null ? F.ceil - 0.13 : F.yt + (I.ceil || 6);
  if (I.bTianhua) tianhuaOn(ig, I.bTianhua === true ? "zhengmian" : I.bTianhua);
  if (I.bTianhua && I.zaojing) zaojingUp(ig, I.zaojing, (F.ceil != null ? F.ceil - 0.13 : F.yt + I.ceil));
  if (I.bQin) { extra.push(...qinan(ig, F, I, F.yt, ceilY)); regild(ig, key, I.altar.z); if (!window.__noMerge) mergeByMaterial(ig); g.userData.bInteriorRefined = { qin: true }; return extra; }
  if (I.bKun) { extra.push(...kunning(ig, F, I, F.yt)); regild(ig, key, 0); if (!window.__noMerge) mergeByMaterial(ig); g.userData.bInteriorRefined = { kun: true }; return extra; }
  if (!I.dais) return extra;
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
  try { g.updateWorldMatrix(true, true); const v = new THREE.Vector3(0, yt + 0.65, zt); add2.localToWorld(v); const f = new THREE.Vector3(0, y0, zt + T.d / 2 + 0.6); add2.localToWorld(f); (window.__bThrone || (window.__bThrone = {}))[key] = { seat: v.toArray().map((a) => +a.toFixed(3)), front: f.toArray().map((a) => +a.toFixed(3)), dais: [+(D.z - D.d / 2).toFixed(3), +(D.z + D.d / 2).toFixed(3), D.w, D.h, y0], zt }; } catch (e) {}   // NPC 三期: seat (cushion top) / dais front, page frame
  screen(add2, I.screen, yt, zs);
  for (const [kind, x, z, onDais, sc = 1, ang] of I.decor || []) {
    const yb = onDais ? yt : y0, face = ang != null ? ang : 0;
    let o = null;
    if (kind === "censer") o = censer(add2, x, z, yb);
    else if (kind === "xiangting") o = xiangting(add2, x, z, yb);
    else if (kind === "luduan") o = luduan(add2, x, z, yb, face, sc);
    else if (kind === "baoxiang") o = baoxiang(add2, x, z, yb, face, sc);
    else if (kind === "zhangshan") o = zhangshan(add2, x, z, yb, face, sc);
    else if (kind === "lamp") o = lamp(add2, x, z, yb, face, sc);
    else if (kind === "desk") o = desk(add2, x, z, yb);
    else if (kind === "throneS") o = throneS(add2, x, z, yb);
    else o = crane(add2, x, z, yb, Math.atan2(-x, zt - z));   // cranes turn toward the 宝座 (斜立)
    if (o && sc !== 1 && (kind === "censer" || kind === "xiangting" || kind === "crane")) o.scale.setScalar(sc);
  }
  // 第八轮: 殿内匾 (黑底金字), 落地罩, 东暖阁 垂帘
  if (I.bPlaque) { const P = I.bPlaque, py = Math.min(P.y != null ? y0 + P.y : 99, ceilY - P.h / 2 - 0.35); innerPlaque(add2, P, py, extra); }
  for (const x of I.bZhao || []) zhao(add2, x, I.bRoom[0] + 0.25, I.bRoom[1] - 0.15, y0, Math.min(ceilY - 0.6, y0 + 4.2), extra);
  if (I.bCurtain) { const C = I.bCurtain, cg = new THREE.PlaneGeometry(C.w, Math.min(2.6, ceilY - y0 - 0.6)); cg.translate(C.x, y0 + Math.min(2.6, ceilY - y0 - 0.6) / 2 + 0.3, C.z); add(add2, cg, gauze(), false);
    const rod = new THREE.CylinderGeometry(0.03, 0.03, C.w + 0.3, 8); rod.rotateZ(Math.PI / 2); rod.translate(C.x, y0 + Math.min(2.6, ceilY - y0 - 0.6) + 0.32, C.z); add(add2, rod, carveGold()); }
  try { dgySide(add2, key, I, y0, ceilY, extra); } catch (e) { console.warn("[dgySide]", key, e); }
  // 皇极殿 八角浑金蟠龙藻井 (2026-12-24 Muse): kit 天花 sits 0.13 m above interior 天花, so a recessed
  // well reads as a black hole; instead a shallow octagonal gilt caisson panel is mounted just under
  // the ceiling over the throne (two stepped octagon tiers + 蟠龙 disc + 轩辕镜 ball), no hole needed.
  if (key === "huangjidian") try {
    const G = carveGold();
    const tier = (r, y, h, m) => { const geo = new THREE.CylinderGeometry(r, r, h, 8); geo.translate(0, y, zt); add(add2, geo, m, false); };
    tier(2.1, ceilY - 0.09, 0.18, G); tier(1.65, ceilY - 0.24, 0.14, G); tier(1.2, ceilY - 0.36, 0.12, G);
    const disc = new THREE.CircleGeometry(1.05, 32); disc.rotateX(Math.PI / 2); disc.translate(0, ceilY - 0.43, zt);
    add(add2, disc, plain("hjpan", { color: 0x8a6a30, roughness: 0.45, metalness: 0.6, emissive: 0x070401, side: THREE.DoubleSide, name: "bint_hj_panlong" }), false);
    const ball = new THREE.SphereGeometry(0.32, 18, 12); ball.translate(0, ceilY - 0.55, zt); add(add2, ball, G, false);
  } catch (e) { console.warn("[hjzaojing]", e); }
  regild(ig, key, zt);
  if (!window.__noMerge) mergeByMaterial(ig);
  g.userData.bInteriorRefined = { removed: kill.length };
  return extra;
}

export function installBInterior(Streamer) {
  const P = Streamer.prototype, orig = P.buildOne;
  if (!orig || orig.__bint) return;
  P.buildOne = function (e) {
    const key = e && e.b && e.b.id;
    if (!REFINE[key] || !INTERIORS[key] || /[?&]nobint\b/.test(location.search)) return orig.call(this, e);   // ?nobint = stock interior (before / after shots)
    const I = INTERIORS[key], keep = { decor: I.decor, panels: I.screen && I.screen.panels, nm: window.__noMerge, plaque: I.plaque };
    I.decor = []; if (I.screen) I.screen.panels = 0; if (I.bPlaque) I.plaque = null; window.__noMerge = true;
    let r;
    try { r = orig.call(this, e); } finally { I.decor = keep.decor; if (I.screen) I.screen.panels = keep.panels; I.plaque = keep.plaque; window.__noMerge = keep.nm; }
    try {
      const extra = e.group ? refine(key, e.group) : [];
      if (e.group) lightReg(key, e.group);
      // colliders for the added 落地罩 panels / 灶台 (once; the stock interior colliders are registered at startup)
      if (extra && extra.length && this.world && !(this.__bintCols || (this.__bintCols = {}))[key]) {
        this.__bintCols[key] = true; const S = e.S, rot = S.page.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
        const out = extra.map(([x0, y0, z0, x1, y1, z1]) => {
          const pts = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => [S.page.x + x * c + z * s, S.page.z - x * s + z * c]);
          return [Math.min(...pts.map((p) => p[0])), S.page.y + y0, Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), S.page.y + y1, Math.max(...pts.map((p) => p[1]))];
        });
        this.world.add(out, "bint:" + key);
      }
    } catch (err) { console.warn("[binterior]", key, err); }
    return r;
  };
  P.buildOne.__bint = true;
}

// ------------------------------------------------------------------------------------------------ 殿内灯光 (2026-12-19, user 443d7002)
// A fixed pool of 3 warm PointLights (no shadows) is moved each frame to the light anchors of the refined hall the camera is in; outside
// every hall they sit at intensity 0. The pool never changes size and never toggles visible, so no shader recompiles. Intensity follows
// the sun: night (sun below −2°) full 烛光, day a faint warm fill (does not compete with daylight). 宫灯 shades and 海灯 flames glow at
// night (emissive). Anchors per hall: either side of the 地平 front and one down the 明间 (or the 神台 / 灶 / 喜床 in 钦安殿 / 坤宁宫);
// heights est. Intensities are tuned by eye on the headless renderer (relative only).
const LT = { reg: [], pool: null, on: false, NIGHT: 40, DAY: 3, N: 3 };   // NIGHT 26 → 40 (2026-12-20, 夜景调亮)
function lightReg(key, g) {
  const I = INTERIORS[key], F = g.userData.frame, ig = g.getObjectByName("interior"); if (!I || !F || !ig) return;
  const ceil = (F.ceil != null ? F.ceil - F.yt : I.ceil || 6), y = F.yt + Math.min(3.2, ceil * 0.5), loc = [];
  if (I.dais) { const D = I.dais, zf = D.z + D.d / 2 + (D.steps || 0) * 0.3; loc.push([-(D.w / 2 + 0.8), y, zf + 0.6], [D.w / 2 + 0.8, y, zf + 0.6], [0, y + 0.4, zf + 4.5]); }
  else if (I.altar) { const A = I.altar; loc.push([-2.2, y, A.z + A.d / 2 + 1.2], [2.2, y, A.z + A.d / 2 + 1.2], [0, y + 0.4, A.z + A.d / 2 + 4.0]); }
  else if (I.bKun) loc.push([-9.0, y, 0], [11.5, y, -1.5], [0, y, 1]);
  else return;
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(ig); box.expandByScalar(0.3);
  LT.reg = LT.reg.filter((r) => r.g !== g && (!r.g || r.g.parent));
  LT.reg.push({ g, key, box, pts: loc.map(([x, yy, z]) => g.localToWorld(new THREE.Vector3(x, yy, z))) });
  if (!LT.on) { LT.on = true; requestAnimationFrame(lightTick); }
}
function lightTick(t) {
  requestAnimationFrame(lightTick);
  const d = window.__dbg; if (!d || !d.scene || !d.camera) return;
  if (!LT.pool) { LT.pool = []; for (let i = 0; i < LT.N; i++) { const l = new THREE.PointLight(0xffb066, 0, 13, 2); l.name = "bint_candle_" + i; l.castShadow = false; d.scene.add(l); LT.pool.push(l); } }
  const el = d.env && d.env.info && d.env.info.el != null ? d.env.info.el : 30, night = 1 - THREE.MathUtils.smoothstep(el, -10, 3);   // 2026-12-20: candles stay lit through dawn twilight (was −12 … −2°: dark at 黎明)
  const cam = d.camera.position, inside = LT.reg.find((r) => (!r.g || r.g.parent) && r.box.containsPoint(cam));
  const base = THREE.MathUtils.lerp(LT.DAY, LT.NIGHT, night);
  for (let i = 0; i < LT.N; i++) {
    const l = LT.pool[i], p = inside && inside.pts[i];
    if (p) { l.position.copy(p); l.intensity = base * (1 + 0.05 * Math.sin(t * 0.007 + i * 2.1) + 0.03 * Math.sin(t * 0.019 + i)); } else l.intensity = 0;
  }
  // night glow on 宫灯 shades / flames (shared materials)
  const sh = PLAIN.paper, fl = PLAIN.flame;
  if (sh) { sh.emissive.setRGB(0.16 + 0.95 * night, 0.11 + 0.56 * night, 0.03 + 0.14 * night); }   // 2026-12-20: night glow ×1.7
  if (fl) fl.emissiveIntensity = 0.6 + 2.8 * night;
  window.__bintLights = { night: +night.toFixed(2), inside: inside ? inside.key : null, I: +base.toFixed(1) };
}
// 六宫 配殿 / 后殿 rooms (js/bfurnish.js): page-space room box + up to 3 anchors, same pool (only lit while the camera is inside)
window.__bintRoom = function (key, box, pts) {
  LT.reg = LT.reg.filter((r) => r.key !== key);
  LT.reg.push({ g: null, key, box: new THREE.Box3(new THREE.Vector3(box[0], box[1], box[2]), new THREE.Vector3(box[3], box[4], box[5])), pts: pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])) });
  if (!LT.on) { LT.on = true; requestAnimationFrame(lightTick); }
};
