// NPC 人物造型 + 程序骨骼 + 动作库 (hark2, NPC 正式版 一期, 2026-12-19).
// Everything is built in code: a THREE.Skeleton of 18 bones made here, one merged SkinnedMesh per figure (one draw call), and one
// Canvas atlas per costume (袍 / 褂 / 脸 / 帽 / 饰 drawn procedurally: 龙纹, 凤纹, 云纹, 海水江崖, 团花). No external model or image.
// Proportions, colours and patterns are simplified and est. (AI/程序生成, not measured from any garment).
// Coordinates: figure faces +z, its left hand is +x, feet at y = 0, about 1.72 m tall (women ~1.62 m + 旗头).
const THREE = window.THREE;

// ------------------------------------------------------------------------------------------------ skeleton (rest pose)
export const BONES = [
  ["root", -1, 0, 0, 0], ["hips", 0, 0, 0.95, 0], ["spine", 1, 0, 1.12, 0], ["chest", 2, 0, 1.3, 0], ["neck", 3, 0, 1.47, 0], ["head", 4, 0, 1.55, 0],
  ["armL", 3, 0.19, 1.42, 0], ["foreL", 6, 0.215, 1.15, 0], ["handL", 7, 0.225, 0.9, 0.01],
  ["armR", 3, -0.19, 1.42, 0], ["foreR", 9, -0.215, 1.15, 0], ["handR", 10, -0.225, 0.9, 0.01],
  ["thighL", 1, 0.095, 0.92, 0], ["shinL", 12, 0.095, 0.5, 0], ["footL", 13, 0.095, 0.08, 0],
  ["thighR", 1, -0.095, 0.92, 0], ["shinR", 15, -0.095, 0.5, 0], ["footR", 16, -0.095, 0.08, 0],
];
export const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const LEG = 0.84;   // hip joint to ankle

// ------------------------------------------------------------------------------------------------ atlas (512²) regions
const AT = 512;
const RG = { robe: [0, 0, 256, 512], coat: [256, 0, 256, 256], face: [256, 256, 128, 128], hat: [384, 256, 128, 64], trim: [384, 320, 128, 64] };
const SW = ["shoe", "sole", "hair", "belt", "bead", "tassel", "fur", "skin", "metal", "white", "jewel", "flower", "wood", "inner", "dark", "accent"];
SW.forEach((k, i) => (RG[k] = [256 + (i % 8) * 32, 384 + Math.floor(i / 8) * 32, 32, 32]));

function rngf(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
function shade(n, f) { const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, c = (v) => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)))); return (c(r) << 16) | (c(g) << 8) | c(b); }

// ---- motifs (drawn into a 2D context; x, y = centre, s = size in px)
function cloud(c, x, y, s, col) {   // 如意云: three curls on a short tail
  c.strokeStyle = col; c.lineWidth = Math.max(1.2, s * 0.13); c.lineCap = "round";
  for (const [dx, dy, r] of [[-0.32, 0.05, 0.26], [0.32, 0.05, 0.26], [0, -0.22, 0.3]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, Math.PI * 0.15, Math.PI * 1.85); c.stroke(); }
  c.beginPath(); c.moveTo(x - 0.1 * s, y + 0.3 * s); c.quadraticCurveTo(x + 0.15 * s, y + 0.7 * s, x + 0.55 * s, y + 0.62 * s); c.stroke();
}
function dragonM(c, x, y, s, body, accent, flip) {   // 团龙 (simplified): S-coiled scaly body with dorsal fins, head with horns + whiskers, four claws, flaming pearl
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  const pts = []; for (let k = 0; k <= 80; k++) { const t = k / 80, a = t * Math.PI * 2.1 + 0.9, r = s * (0.44 - 0.2 * t); pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.92]); }
  const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts) c.lineTo(q[0], q[1]); };
  c.lineCap = "round"; c.lineJoin = "round";
  c.strokeStyle = accent; c.lineWidth = s * 0.27; path(); c.stroke();   // outline
  c.strokeStyle = body; c.lineWidth = s * 0.2; path(); c.stroke();
  c.strokeStyle = accent; c.lineWidth = Math.max(1, s * 0.025);   // scales
  for (let k = 3; k < pts.length - 3; k += 3) { const [px, py] = pts[k]; c.beginPath(); c.arc(px, py, s * 0.05, 0.3, 2.8); c.stroke(); }
  c.fillStyle = accent; for (let k = 6; k < pts.length - 8; k += 5) { const [px, py] = pts[k], [qx, qy] = pts[k + 1], nx = (qy - py), ny = -(qx - px), l = Math.hypot(nx, ny) || 1; c.beginPath(); c.moveTo(px + nx / l * s * 0.09, py + ny / l * s * 0.09); c.lineTo(px + nx / l * s * 0.2, py + ny / l * s * 0.2); c.lineTo(qx + nx / l * s * 0.09, qy + ny / l * s * 0.09); c.fill(); }   // fins
  for (const k of [18, 50]) { const [px, py] = pts[k]; c.strokeStyle = body; c.lineWidth = s * 0.06; c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * 0.12, py + s * 0.18); c.stroke(); c.strokeStyle = accent; c.lineWidth = s * 0.025; for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(px + s * 0.12, py + s * 0.18); c.lineTo(px + s * (0.12 + j * 0.06), py + s * 0.27); c.stroke(); } }
  const [hx, hy] = pts[0]; c.fillStyle = accent; c.beginPath(); c.ellipse(hx, hy, s * 0.2, s * 0.15, 0.2, 0, 7); c.fill(); c.fillStyle = body; c.beginPath(); c.ellipse(hx, hy, s * 0.17, s * 0.12, 0.2, 0, 7); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(hx + s * 0.05, hy - s * 0.03, s * 0.04, 0, 7); c.fill(); c.fillStyle = "#222"; c.beginPath(); c.arc(hx + s * 0.06, hy - s * 0.03, s * 0.02, 0, 7); c.fill();
  c.strokeStyle = accent; c.lineWidth = s * 0.04; c.beginPath(); c.moveTo(hx - s * 0.04, hy - s * 0.1); c.lineTo(hx - s * 0.18, hy - s * 0.32); c.moveTo(hx + s * 0.04, hy - s * 0.11); c.lineTo(hx - s * 0.02, hy - s * 0.34); c.stroke();
  c.lineWidth = s * 0.022; c.beginPath(); c.moveTo(hx + s * 0.15, hy + s * 0.03); c.bezierCurveTo(hx + s * 0.35, hy, hx + s * 0.3, hy + s * 0.25, hx + s * 0.45, hy + s * 0.22); c.stroke();
  c.beginPath(); c.moveTo(hx + s * 0.14, hy + s * 0.07); c.bezierCurveTo(hx + s * 0.25, hy + s * 0.2, hx + s * 0.12, hy + s * 0.3, hx + s * 0.24, hy + s * 0.38); c.stroke();
  c.fillStyle = "#e84a2a"; c.beginPath(); c.arc(s * 0.02, s * 0.02, s * 0.09, 0, 7); c.fill(); c.strokeStyle = "#f6b02a"; c.lineWidth = s * 0.025; for (let k = 0; k < 7; k++) { const a = k * 0.9; c.beginPath(); c.moveTo(s * 0.02 + Math.cos(a) * s * 0.1, s * 0.02 + Math.sin(a) * s * 0.1); c.quadraticCurveTo(s * 0.02 + Math.cos(a + 0.3) * s * 0.16, s * 0.02 + Math.sin(a + 0.3) * s * 0.16, s * 0.02 + Math.cos(a + 0.6) * s * 0.19, s * 0.02 + Math.sin(a + 0.6) * s * 0.19); c.stroke(); }
  c.restore();
}
function phoenixM(c, x, y, s, body, tail, flip) {   // 凤: small head, arched neck, spread wings, three long curling tail plumes
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, s * 0.18, s * 0.11, -0.4, 0, 7); c.fill();
  c.beginPath(); c.moveTo(s * 0.12, -s * 0.06); c.quadraticCurveTo(s * 0.3, -s * 0.3, s * 0.18, -s * 0.38); c.lineWidth = s * 0.05; c.strokeStyle = body; c.stroke();
  c.beginPath(); c.arc(s * 0.18, -s * 0.4, s * 0.055, 0, 7); c.fill(); c.fillStyle = "#c8282a"; c.beginPath(); c.arc(s * 0.2, -s * 0.47, s * 0.03, 0, 7); c.fill();
  c.fillStyle = tail; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(-s * 0.02 + k * s * 0.04, -s * 0.12 - k * s * 0.02, s * 0.2, s * 0.045, -1.1 - k * 0.18, 0, 7); c.fill(); }
  c.strokeStyle = tail; c.lineCap = "round";
  for (let k = 0; k < 3; k++) { c.lineWidth = s * (0.05 - k * 0.01); c.beginPath(); c.moveTo(-s * 0.15, s * 0.05); c.bezierCurveTo(-s * 0.45, s * (0.15 + k * 0.12), -s * 0.3, s * (0.45 + k * 0.08), -s * (0.55 + k * 0.05), s * (0.38 + k * 0.1)); c.stroke();
    c.beginPath(); c.arc(-s * (0.55 + k * 0.05), s * (0.32 + k * 0.1), s * 0.05, 0, 5); c.stroke(); }
  c.restore();
}
function flowerM(c, x, y, s, petal, heart) { c.fillStyle = petal; for (let k = 0; k < 5; k++) { const a = k * 1.2566; c.beginPath(); c.ellipse(x + Math.cos(a) * s * 0.45, y + Math.sin(a) * s * 0.45, s * 0.36, s * 0.24, a, 0, 7); c.fill(); } c.fillStyle = heart; c.beginPath(); c.arc(x, y, s * 0.2, 0, 7); c.fill(); }
function haishui(c, x0, y0, w, h, cols) {   // 海水江崖 hem: diagonal 立水 stripes + a wave band + 三山
  const n = cols.length, sw = 7;
  for (let i = -h; i < w + h; i += sw) { c.fillStyle = cols[Math.floor(i / sw + 1000) % n]; c.beginPath(); c.moveTo(x0 + i, y0 + h); c.lineTo(x0 + i + sw, y0 + h); c.lineTo(x0 + i + sw + h * 0.5, y0 + h * 0.42); c.lineTo(x0 + i + h * 0.5, y0 + h * 0.42); c.fill(); }
  c.fillStyle = cols[0]; c.fillRect(x0, y0 + h * 0.3, w, h * 0.14);
  c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1.4;
  for (let i = 0; i < w; i += 14) { c.beginPath(); c.arc(x0 + i + 7, y0 + h * 0.3, 6, Math.PI, 0); c.stroke(); }
  c.fillStyle = cols[1 % n]; for (const f of [0.125, 0.375, 0.625, 0.875]) { const px = x0 + w * f; c.beginPath(); c.moveTo(px - 12, y0 + h * 0.34); c.lineTo(px, y0); c.lineTo(px + 12, y0 + h * 0.34); c.fill(); }
}

// ---- costumes: colours + pattern kind per figure type
export const COSTUMES = {
  emperor: { sex: "m", robe: 0xf0c12c, robeP: "dragon", motif: 0xd9922a, acc: 0x2e5aa8, coat: null, cuff: 0x1f2e4a, collar: 0x1f2e4a, collarGold: true,
    hat: "nuanmao", hatTop: 0xf2d35a, belt: 0xf2c94a, beads: 0xd9a23a, shoe: 0x1a1a1a, sole: 0xf2f2ee, hem: [0x2e5aa8, 0xf0f0f0, 0x3a8a6a, 0xd84a3a, 0x7a4aa8] },
  empress: { sex: "f", robe: 0xc3232b, robeP: "phoenix", motif: 0xf2c24a, acc: 0x2a8a7a, coat: 0x1c2740, coatLen: 0.36, coatP: "tuan", coatTrim: 0xe8b84a, cuff: 0x1c2740,
    head: "dianzi", headCol: 0x15171c, jewel: 0x3aa8c8, flower: 0xe85a6a, shoe: 0xf2efe6, sole: 0xf2efe6, hem: [0x2a6aa8, 0xf0f0f0, 0x2a8a6a, 0xe8b84a] },
  huafei: { sex: "f", robe: 0x6a2a7a, robeP: "flower", motif: 0xf2c24a, acc: 0xe86a8a, coat: 0xb8202e, coatLen: 0.4, coatP: "flower", coatTrim: 0xf0c64a, cuff: 0xb8202e,
    head: "dianzi", headCol: 0x15171c, jewel: 0xe8c04a, flower: 0xf0a0c0, shoe: 0xb8202e, sole: 0xf2efe6, hem: [0xb8202e, 0xf2c24a, 0x6a2a7a] },
  zhenhuan: { sex: "f", robe: 0xa9cdb0, robeP: "flower", motif: 0xf4f4ea, acc: 0x6a9a7a, coat: 0xe8ede2, coatLen: 0.46, coatP: "plain", coatTrim: 0x5a8a76, cuff: 0xe8ede2,
    head: "laci", headCol: 0x15171c, jewel: 0xe8eef0, flower: 0xe07a96, shoe: 0xa9cdb0, sole: 0xf2efe6, hem: null },
  supeisheng: { sex: "m", robe: 0x2e4f74, robeP: "cloud", motif: 0x3e628a, acc: 0x3e628a, coat: 0x1d2433, coatLen: 0.55, coatP: "plain", coatTrim: 0x1d2433, cuff: 0x2e4f74,
    hat: "nuanmao", hatTop: 0x2a5ad0, belt: 0x2a2f3a, shoe: 0x141414, sole: 0xf2f2ee, prop: "fuchen", hem: null },
  // NPC 三期 (2026-12-19): the rest of the cast — colours after docs/npc-script.md 人物表 (淡紫 / 浅粉 / 深蓝 / 素色 / 桃红), 宫女 / 太监 / 大臣 / 打更 by 服色 (est.)
  meizhuang: { sex: "f", robe: 0xb7a6d2, robeP: "flower", motif: 0xf2eefa, acc: 0x7a6aa0, coat: 0xe6e0f0, coatLen: 0.46, coatP: "plain", coatTrim: 0x6a5a90, cuff: 0xe6e0f0,
    head: "laci", headCol: 0x15171c, jewel: 0xd8d0f0, flower: 0xb07ad0, shoe: 0xb7a6d2, sole: 0xf2efe6, hem: null },
  lingrong: { sex: "f", robe: 0xf2c3cc, robeP: "flower", motif: 0xfff4f4, acc: 0xd87a90, coat: 0xf8ecee, coatLen: 0.46, coatP: "plain", coatTrim: 0xd87a90, cuff: 0xf8ecee,
    head: "laci", headCol: 0x15171c, jewel: 0xf0e0e8, flower: 0xf08aa0, shoe: 0xf2c3cc, sole: 0xf2efe6, hem: null },
  jingfei: { sex: "f", robe: 0x2c3c6c, robeP: "flower", motif: 0xd8c27a, acc: 0x4a6ab0, coat: 0x1c2442, coatLen: 0.4, coatP: "tuan", coatTrim: 0xd8b860, cuff: 0x1c2442,
    head: "dianzi", headCol: 0x15171c, jewel: 0x7ab0e0, flower: 0xe0c070, shoe: 0x2c3c6c, sole: 0xf2efe6, hem: [0x2c3c6c, 0xf0f0f0, 0xd8b860] },
  duanfei: { sex: "f", robe: 0xd9d3c4, robeP: "plain", motif: 0xe8e2d4, acc: 0x9a9280, coat: 0xb9b2a2, coatLen: 0.46, coatP: "plain", coatTrim: 0x8a8270, cuff: 0xb9b2a2,
    head: "laci", headCol: 0x15171c, jewel: 0xe0e0e0, flower: 0xc8c0b0, shoe: 0xb9b2a2, sole: 0xf2efe6, hem: null },
  qifei: { sex: "f", robe: 0xe2607c, robeP: "flower", motif: 0xf8d070, acc: 0xc83a5a, coat: 0xc4405a, coatLen: 0.4, coatP: "flower", coatTrim: 0xf0c64a, cuff: 0xc4405a,
    head: "dianzi", headCol: 0x15171c, jewel: 0xf0c04a, flower: 0xf8a0b0, shoe: 0xc4405a, sole: 0xf2efe6, hem: [0xc4405a, 0xf2c24a] },
  maid: { sex: "f", robe: 0x6a8aa0, robeP: "plain", motif: 0x7a9ab0, acc: 0x4a6a80, coat: null, cuff: 0x4a6a80,
    head: "laci", headCol: 0x15171c, jewel: 0xd8d8d8, flower: 0xd88a9a, shoe: 0x3a3a3a, sole: 0xf2efe6, hem: null },
  eunuch: { sex: "m", robe: 0x3a4656, robeP: "plain", motif: 0x44526a, acc: 0x44526a, coat: 0x252a33, coatLen: 0.58, coatP: "plain", coatTrim: 0x252a33, cuff: 0x3a4656,
    hat: "nuanmao", hatTop: 0x8a8a8a, belt: 0x2a2f3a, shoe: 0x141414, sole: 0xf2f2ee, hem: null },
  minister: { sex: "m", robe: 0x2a3550, robeP: "cloud", motif: 0x334166, acc: 0x334166, coat: 0x1b2236, coatLen: 0.75, coatP: "tuan", coatTrim: 0x1b2236, cuff: 0x2a3550,
    hat: "nuanmao", hatTop: 0xc8302a, belt: 0x2a2f3a, beads: 0x6a3a2a, shoe: 0x141414, sole: 0xf2f2ee, hem: null },
  guard: { sex: "m", robe: 0x2c4466, robeP: "plain", motif: 0x34507a, acc: 0x34507a, coat: 0xeab72c, coatLen: 0.82, coatP: "plain", coatTrim: 0x16181e, cuff: 0x2c4466,
    hat: "nuanmao", hatTop: 0x5a8ae0, feather: true, belt: 0x2a2a2a, shoe: 0x141414, sole: 0xf2f2ee, prop: "sword", hem: null },
};

const atlasCache = new Map();
function atlas(key, C) {
  if (atlasCache.has(key)) return atlasCache.get(key);
  const cv = document.createElement("canvas"); cv.width = cv.height = AT; const c = cv.getContext("2d"), R = rngf(key.length * 977 + 13);
  const rect = (k, col) => { const [x, y, w, h] = RG[k]; c.fillStyle = typeof col === "number" ? hex(col) : col; c.fillRect(x, y, w, h); };
  const fem = C.sex === "f";
  // ---- 袍 (robe): canvas top = shoulder line, bottom = hem; u 0.5 = front centre, 0 / 1 = back centre
  { const [x0, y0, w, h] = RG.robe; rect("robe", C.robe);
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${R() < 0.5 ? "255,255,255" : "0,0,0"},${0.03 + R() * 0.03})`; c.fillRect(x0 + R() * w, y0 + R() * h, 1 + R() * 2, 1); }   // weave
    const m = hex(C.motif), a = hex(C.acc), hemH = C.hem ? h * 0.15 : 0;
    if (C.robeP === "dragon") {
      for (const [u, v, s, f] of [[0.5, 0.16, 62, 0], [0.0, 0.16, 62, 1], [1.0, 0.16, 62, 1], [0.5, 0.58, 66, 1], [0.0, 0.58, 66, 0], [1, 0.58, 66, 0], [0.22, 0.36, 34, 0], [0.78, 0.36, 34, 1]]) dragonM(c, x0 + u * w, y0 + v * h, s, m, hex(shade(C.motif, -0.45)), f);
      for (let i = 0; i < 16; i++) cloud(c, x0 + R() * w, y0 + 0.05 * h + R() * (h * 0.75), 8 + R() * 4, R() < 0.5 ? a : "#c8382a");
    } else if (C.robeP === "phoenix") {
      for (const [u, v, s, f] of [[0.5, 0.2, 58, 0], [0, 0.2, 58, 1], [1, 0.2, 58, 1], [0.5, 0.62, 50, 1], [0, 0.62, 50, 0], [1, 0.62, 50, 0]]) phoenixM(c, x0 + u * w, y0 + v * h, s, m, hex(shade(C.motif, -0.15)), f);
      for (let i = 0; i < 20; i++) cloud(c, x0 + R() * w, y0 + 0.05 * h + R() * (h * 0.7), 8 + R() * 4, a);
    } else if (C.robeP === "flower") {
      for (let i = 0; i < 46; i++) flowerM(c, x0 + R() * w, y0 + R() * (h - hemH), 6 + R() * 5, R() < 0.6 ? m : a, hex(shade(C.robe, -0.3)));
      c.strokeStyle = hex(shade(C.robe, -0.18)); c.lineWidth = 1.2; for (let i = 0; i < 30; i++) { const x = x0 + R() * w, y = y0 + R() * h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 10, x + 16, y - 4); c.stroke(); }
    } else if (C.robeP === "cloud") { for (let i = 0; i < 30; i++) cloud(c, x0 + R() * w, y0 + R() * h, 8 + R() * 4, m); }
    if (C.hem) haishui(c, x0, y0 + h - hemH, w, hemH, C.hem.map(hex));
    c.fillStyle = hex(shade(C.robe, -0.35)); c.fillRect(x0, y0 + h - 4, w, 4);
    if (fem) { c.fillStyle = hex(C.coatTrim || shade(C.robe, -0.3)); c.fillRect(x0, y0 + h - 12, w, 7); }   // 女袍 hem band
    c.restore(); }
  // ---- 褂 / 坎肩 / 马褂 (coat): top = shoulder line, bottom = coat hem; front opening line at u 0.5 (对襟) or a 大襟 curve (women)
  if (C.coat != null) { const [x0, y0, w, h] = RG.coat; rect("coat", C.coat);
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(${R() < 0.5 ? "255,255,255" : "0,0,0"},${0.025 + R() * 0.03})`; c.fillRect(x0 + R() * w, y0 + R() * h, 1 + R() * 2, 1); }
    const tr = hex(C.coatTrim);
    if (C.coatP === "tuan") for (const [u, v] of [[0.5, 0.28], [0, 0.28], [1, 0.28], [0.25, 0.3], [0.75, 0.3], [0.5, 0.72], [0, 0.72], [1, 0.72]]) {   // 团花 roundels (石青 褂)
      c.strokeStyle = tr; c.lineWidth = 2; c.beginPath(); c.arc(x0 + u * w, y0 + v * h, 20, 0, 7); c.stroke(); phoenixM(c, x0 + u * w, y0 + v * h + 2, 26, tr, hex(shade(C.coatTrim, -0.2)), u > 0.5); }
    else if (C.coatP === "flower") for (let i = 0; i < 26; i++) flowerM(c, x0 + R() * w, y0 + R() * h * 0.9, 5 + R() * 4, R() < 0.5 ? tr : hex(C.flower || 0xffffff), hex(shade(C.coat, -0.3)));
    c.fillStyle = tr; c.fillRect(x0, y0 + h - 14, w, 14);   // hem band
    if (fem) { c.lineWidth = 9; c.strokeStyle = tr; c.beginPath(); c.moveTo(x0 + w * 0.5, y0); c.quadraticCurveTo(x0 + w * 0.5, y0 + h * 0.16, x0 + w * 0.38, y0 + h * 0.2); c.lineTo(x0 + w * 0.38, y0 + h); c.stroke();
      c.strokeStyle = hex(C.jewel || 0xffffff); c.lineWidth = 2; c.stroke(); }
    else { c.fillRect(x0 + w * 0.5 - 5, y0, 10, h); c.fillStyle = hex(shade(C.coatTrim, 0.4)); for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x0 + w * 0.5, y0 + 18 + k * (h * 0.7) / 5, 3.2, 0, 7); c.fill(); } }
    c.fillStyle = tr; c.fillRect(x0, y0, w, 10);
    c.restore(); }
  // ---- 面 (face): a sphere's front sits at u 0.25 — brows, eyes, nose shade, mouth on skin
  { const [x0, y0, w, h] = RG.face, sk = fem ? 0xf1d2b6 : 0xe2b88f; rect("face", sk);
    const g = c.createRadialGradient(x0 + w * 0.25, y0 + h * 0.5, 4, x0 + w * 0.25, y0 + h * 0.5, w * 0.5); g.addColorStop(0, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(0,0,0,.12)"); c.fillStyle = g; c.fillRect(x0, y0, w, h);
    const fx = x0 + w * 0.25, fy = y0 + h * 0.5;
    c.fillStyle = "#2a1c14"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(fx + s * 7.5, fy - 4, fem ? 3 : 3.4, fem ? 1.7 : 2, 0, 0, 7); c.fill(); }
    c.strokeStyle = "#2a1c14"; c.lineWidth = fem ? 1.3 : 2.2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(fx + s * 3.5, fy - 9); c.quadraticCurveTo(fx + s * 8, fy - (fem ? 12 : 11), fx + s * 12.5, fy - 9); c.stroke(); }
    c.strokeStyle = "rgba(120,70,50,.5)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(fx, fy - 3); c.lineTo(fx - 1, fy + 5); c.lineTo(fx + 1.5, fy + 6); c.stroke();
    c.fillStyle = fem ? "#c4404a" : "#9a5a4a"; c.beginPath(); c.ellipse(fx, fy + 11, fem ? 2.6 : 3.4, 1.3, 0, 0, 7); c.fill();
    if (fem) { c.fillStyle = "rgba(230,120,120,.25)"; for (const s of [-1, 1]) { c.beginPath(); c.arc(fx + s * 9, fy + 5, 4, 0, 7); c.fill(); } }
    if (C.hat) { c.fillStyle = "rgba(90,90,100,.28)"; c.fillRect(x0, y0, w, h * 0.22); }   // 剃发 forehead under the hat brim
  }
  // ---- 帽 (hat crown = red 缨 on 暖帽), trim (cuffs / collar / belt band)
  { const [x0, y0, w, h] = RG.hat; rect("hat", 0xb4161c); c.strokeStyle = "rgba(255,90,80,.55)"; c.lineWidth = 1; for (let i = 0; i < w; i += 2) { c.beginPath(); c.moveTo(x0 + i, y0); c.lineTo(x0 + i + (R() - 0.5) * 4, y0 + h); c.stroke(); } }
  { const [x0, y0, w, h] = RG.trim; rect("trim", C.cuff); if (C.collarGold) { c.strokeStyle = "#e8bd4a"; c.lineWidth = 2; for (let i = 0; i < 6; i++) cloud(c, x0 + 12 + i * 20, y0 + h / 2, 7, "#e8bd4a"); }
    c.fillStyle = hex(C.coatTrim || C.motif); c.fillRect(x0, y0, w, 4); c.fillRect(x0, y0 + h - 4, w, 4); }
  // ---- swatches
  const sw = { shoe: C.shoe, sole: C.sole, hair: 0x101114, belt: C.belt || 0x333333, bead: C.beads || 0xb08040, tassel: 0xb4161c, fur: 0x2a2420, skin: fem ? 0xf1d2b6 : 0xe2b88f,
    metal: C.hatTop || 0xd8b04a, white: 0xf2f0ea, jewel: C.jewel || 0xffffff, flower: C.flower || 0xe86070, wood: 0x6a4020, inner: shade(C.robe, -0.25), dark: C.headCol || 0x15171c, accent: C.coatTrim || C.motif };
  for (const k in sw) rect(k, sw[k]);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.generateMipmaps = true;
  atlasCache.set(key, t); return t;
}

// ------------------------------------------------------------------------------------------------ geometry
// part: { g: BufferGeometry (rest-pose world coords), uv: region key or [key, "cyl", y0, y1], w: fn(pos) → [[bone, weight]...] | bone index }
function uvRemap(g, key, mode, ya, yb) {
  const [rx, ry, rw, rh] = RG[key], P = g.attributes.position, n = P.count;
  let uv = g.attributes.uv; if (!uv) { uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2); g.setAttribute("uv", uv); }
  const pad = key.length > 4 && SW.includes(key) ? 0 : 0;
  for (let i = 0; i < n; i++) {
    let u, v;
    if (SW.includes(key)) { u = 0.5; v = 0.5; }
    else if (mode === "cyl") { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); u = Math.atan2(x, z) / (Math.PI * 2) + 0.5; v = (y - ya) / (yb - ya); v = Math.max(0.004, Math.min(0.996, v)); }
    else { u = uv.getX(i); v = uv.getY(i); }
    uv.setXY(i, (rx + u * rw) / AT, 1 - (ry + (1 - v) * rh) / AT + pad);
  }
  uv.needsUpdate = true;
}
function cyl(r0, r1, h, seg, hs, open) { return new THREE.CylinderGeometry(r1, r0, h, seg, hs || 1, !!open); }   // r0 bottom, r1 top
function at(g, x, y, z, rx, ry, rz, sx, sy, sz) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1)); g.applyMatrix4(m); return g; }
function seg(a, b, r0, r1, n) {   // cylinder from point a (radius r0) to point b (radius r1)
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const g = cyl(r0, r1, L, n || 10, 1, false); g.translate(0, L / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.applyQuaternion(q); g.translate(A.x, A.y, A.z); return g;
}
const sph = (r, x, y, z, sx, sy, sz, ws, hs) => at(new THREE.SphereGeometry(r, ws || 14, hs || 10), x, y, z, 0, 0, 0, sx, sy, sz);
const box = (w, h, d, x, y, z, rx, ry, rz) => at(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);

// skirt / coat skinning: upper part follows hips (and spine), lower part blends into the thighs on its side (robes swing with the legs)
function skirtW(yTop, yHem) {   // y in rest pose: the thighs take over from the hips down to the knee (y 0.5), the shins below it (so a seated robe drapes)
  return (x, y, z) => {
    const side = Math.max(0, Math.min(1, 0.5 + x / 0.36)), front = z > 0.02 ? 1 : z > -0.06 ? 0.6 : 0.3;   // the back panel mostly stays with the hips (sat on)
    const a = Math.pow(Math.max(0, Math.min(1, (yTop - y) / (yTop - 0.5))), 1.2) * 0.9 * front, sb = z > 0.02 ? Math.max(0, Math.min(1, (0.5 - y) / 0.3)) * 0.85 : 0;
    const th = a * (1 - sb), sh = a * sb;
    return [[BI.hips, 1 - a], [BI.thighL, th * side], [BI.thighR, th * (1 - side)], [BI.shinL, sh * side], [BI.shinR, sh * (1 - side)]].sort((p, q) => q[1] - p[1]);
  };
}
function torsoW(x, y) { if (y > 1.36) return [[BI.chest, 1]]; if (y > 1.2) { const t = (y - 1.2) / 0.16; return [[BI.chest, t], [BI.spine, 1 - t]]; } if (y > 1.02) { const t = (y - 1.02) / 0.18; return [[BI.spine, t], [BI.hips, 1 - t]]; } return [[BI.hips, 1]]; }

function buildParts(C) {
  const P = [], fem = C.sex === "f", add = (g, uv, w) => P.push({ g, uv, w });
  const H0 = 0.08, SH = 1.45;   // hem → shoulder line (robe texture span)
  // ---- legs / feet (mostly hidden by the robe; boots for men, 花盆底 for women)
  for (const s of [1, -1]) {
    const x = 0.095 * s, th = s > 0 ? BI.thighL : BI.thighR, sh = s > 0 ? BI.shinL : BI.shinR, ft = s > 0 ? BI.footL : BI.footR;
    add(seg([x, 0.92, 0], [x, 0.5, 0], 0.075, 0.062), "inner", th);
    add(seg([x, 0.5, 0], [x, 0.1, 0], fem ? 0.05 : 0.064, fem ? 0.045 : 0.058), fem ? "white" : "shoe", sh);
    if (fem) { add(box(0.085, 0.05, 0.2, x, 0.165, 0.035), "shoe", ft); add(box(0.06, 0.12, 0.07, x, 0.06, 0.02), "sole", ft); }   // 花盆底 pedestal (est.)
    else { add(box(0.095, 0.08, 0.25, x, 0.05, 0.04), "shoe", ft); add(box(0.1, 0.025, 0.26, x, 0.012, 0.04), "sole", ft); }
  }
  // ---- 袍 skirt (waist → hem) + bodice (waist → shoulder)
  { const yT = 1.0, rT = fem ? 0.165 : 0.18, rH = fem ? 0.27 : 0.32, g = cyl(rH, rT, yT - H0, 18, 7, true); at(g, 0, (yT + H0) / 2, 0, 0, 0, 0, 1, 1, 0.82); add(g, ["robe", "cyl", H0, SH], skirtW(yT, H0)); }
  { const g = new THREE.LatheGeometry([[0.12, 1.5], [0.18, 1.44], [fem ? 0.185 : 0.205, 1.36], [fem ? 0.17 : 0.19, 1.2], [fem ? 0.155 : 0.175, 1.04], [fem ? 0.162 : 0.178, 0.98]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
    at(g, 0, 0, 0, 0, 0, 0, 1, 1, 0.78); add(g, ["robe", "cyl", H0, SH], (x, y) => torsoW(x, y)); }
  // ---- 褂 / 坎肩 / 马褂 over it
  if (C.coat != null) {
    const yH = C.coatLen, g1 = new THREE.LatheGeometry([[0.13, 1.5], [0.192, 1.445], [fem ? 0.198 : 0.218, 1.36], [fem ? 0.182 : 0.205, 1.2], [fem ? 0.172 : 0.19, 1.02]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
    at(g1, 0, 0, 0, 0, 0, 0, 1, 1, 0.8); add(g1, ["coat", "cyl", yH, 1.5], (x, y) => torsoW(x, y));
    const rT = fem ? 0.178 : 0.196, rH = (fem ? 0.27 : 0.33) * (yH < 0.6 ? 1.02 : 0.68 + 0.4 * (1.02 - yH)), g2 = cyl(rH, rT, 1.02 - yH, 18, 6, true);
    at(g2, 0, (1.02 + yH) / 2, 0, 0, 0, 0, 1, 1, 0.84); add(g2, ["coat", "cyl", yH, 1.5], skirtW(1.02, yH));
  }
  // ---- arms: sleeves (coat sleeve for 褂/马褂, robe sleeve otherwise; women's 坎肩 is sleeveless) + 马蹄袖 cuff + hand
  const sleeve = C.coat != null && C.sex === "m" ? "coat" : "robe";
  for (const s of [1, -1]) {
    const a = s > 0 ? BI.armL : BI.armR, f = s > 0 ? BI.foreL : BI.foreR, h = s > 0 ? BI.handL : BI.handR;
    add(sph(0.078, 0.185 * s, 1.415, 0, 1, 0.9, 0.95, 10, 8), [sleeve, "cyl", sleeve === "coat" ? C.coatLen : H0, sleeve === "coat" ? 1.5 : SH], (x, y) => (Math.abs(x) > 0.2 ? [[a, 1]] : [[a, 0.5], [BI.chest, 0.5]]));   // shoulder cap
    add(seg([0.19 * s, 1.43, 0], [0.215 * s, 1.15, 0], 0.07, 0.064, 10), [sleeve, "cyl", sleeve === "coat" ? C.coatLen : H0, sleeve === "coat" ? 1.5 : SH], a);
    add(seg([0.215 * s, 1.15, 0], [0.222 * s, 0.95, 0.005], 0.064, fem ? 0.075 : 0.07, 10), [sleeve === "coat" ? "coat" : "robe", "cyl", sleeve === "coat" ? C.coatLen : H0, sleeve === "coat" ? 1.5 : SH], f);
    if (fem) add(seg([0.222 * s, 0.97, 0.005], [0.226 * s, 0.9, 0.008], 0.079, 0.082, 12), "trim", f);   // 挽袖 band
    else add(seg([0.222 * s, 0.96, 0.005], [0.226 * s, 0.875, 0.03], 0.074, 0.085, 12), "trim", f);   // 马蹄袖 (flared, hoof-shaped cuff, est.)
    add(box(0.05, 0.085, 0.07, 0.226 * s, 0.85, 0.02), "skin", h);
  }
  // ---- neck, collar, head, hair
  add(seg([0, 1.45, 0], [0, 1.58, 0], 0.048, 0.045, 10), "skin", (x, y) => (y > 1.53 ? [[BI.head, 1]] : [[BI.neck, 1]]));
  if (!fem) { const g = cyl(0.25, 0.1, 0.06, 20, 1, false); at(g, 0, 1.47, 0.005, 0, 0, 0, 1, 1, 0.82); add(g, "trim", BI.chest); }   // 披领 (est.)
  else { add(seg([0, 1.46, 0], [0, 1.53, 0], 0.07, 0.062, 14), "trim", BI.neck); }   // 立领
  add(sph(0.105, 0, 1.655, 0.005, 0.95, 1.13, 1.02, 18, 14), "face", BI.head);
  add(sph(0.02, 0.1, 1.655, 0.0, 0.6, 1, 1), "skin", BI.head); add(sph(0.02, -0.1, 1.655, 0.0, 0.6, 1, 1), "skin", BI.head);   // ears
  if (fem) {
    add(sph(0.116, 0, 1.69, -0.015, 0.98, 0.95, 1.0, 16, 10), "hair", BI.head);   // hair cap (back + top)
    add(sph(0.075, 0, 1.64, -0.11, 1.4, 0.7, 0.8), "hair", BI.head);   // 燕尾 (low back knot)
    if (C.head === "dianzi") {   // 钿子 outline: a forward-tilted frame (black) studded with jewels and flowers (est.)
      const g = cyl(0.17, 0.11, 0.2, 16, 1, false); at(g, 0, 1.84, -0.04, -0.35, 0, 0, 1, 1, 0.85); add(g, "dark", BI.head);
      for (let k = 0; k < 9; k++) { const a = -1.2 + k * 0.3; add(sph(0.022, Math.sin(a) * 0.17, 1.76 + Math.cos(a) * 0.02, 0.04 + Math.cos(a) * 0.07, 1, 1, 1, 8, 6), k % 2 ? "jewel" : "metal", BI.head); }
      for (let k = 0; k < 5; k++) add(sph(0.026, -0.12 + k * 0.06, 1.93, -0.02, 1, 1, 1, 8, 6), k === 2 ? "flower" : "jewel", BI.head);
    } else {   // 两把头 / 大拉翅 board (est.) with flowers and side tassels
      { const g = new THREE.CylinderGeometry(0.22, 0.15, 0.2, 4, 1, false, Math.PI / 4); at(g, 0, 1.86, -0.04, -0.15, 0, 0, 1, 1, 0.12); add(g, "dark", BI.head); }   // 大拉翅: flared fan board add(cyl(0.1, 0.08, 0.06, 14), "dark", BI.head); P[P.length - 1].g.translate(0, 1.77, -0.02);
      for (const [x, y, k] of [[-0.13, 1.88, "flower"], [-0.06, 1.85, "jewel"], [0.0, 1.9, "flower"], [0.08, 1.84, "jewel"], [0.14, 1.88, "flower"]]) add(sph(0.028, x, y, 0.0, 1, 1, 0.6, 8, 6), k, BI.head);
    }
    for (const s of [1, -1]) { add(seg([0.17 * s, 1.8, -0.02], [0.17 * s, 1.6, -0.02], 0.008, 0.008, 5), "jewel", BI.head); add(sph(0.014, 0.17 * s, 1.59, -0.02), "accent", BI.head); }   // 流苏
    add(sph(0.01, 0.105, 1.6, 0.01), "metal", BI.head); add(sph(0.01, -0.105, 1.6, 0.01), "metal", BI.head);   // earrings
  } else {
    add(seg([0, 1.62, -0.09], [0, 1.25, -0.115], 0.024, 0.016, 6), "hair", (x, y) => (y > 1.45 ? [[BI.head, 1]] : [[BI.chest, 1]]));   // 辫子
    add(sph(0.016, 0, 1.24, -0.115, 1, 2.5, 1, 6, 6), "tassel", BI.chest);
  }
  if (C.hat === "nuanmao") {   // 暖帽: up-turned fur brim, red 缨 crown, 顶戴 bead (est.)
    const brim = cyl(0.155, 0.142, 0.065, 22, 1, true); at(brim, 0, 1.745, 0); add(brim, "fur", BI.head);
    const cap = cyl(0.13, 0.11, 0.05, 22, 1, false); at(cap, 0, 1.75, 0); add(cap, "fur", BI.head);
    const cone = new THREE.ConeGeometry(0.135, 0.12, 22, 2, false); at(cone, 0, 1.835, 0); add(cone, ["hat"], BI.head);
    add(sph(0.022, 0, 1.905, 0), "metal", BI.head); add(seg([0, 1.88, 0], [0, 1.9, 0], 0.012, 0.012, 6), "metal", BI.head);
    if (C.feather) add(box(0.025, 0.24, 0.01, 0, 1.79, -0.16, 1.15), "jewel", BI.head);   // 花翎 (est.)
  }
  // ---- belt, 荷包, 朝珠, props
  if (!fem) {
    const b = new THREE.TorusGeometry(0.18, 0.016, 6, 24); at(b, 0, 1.0, 0, Math.PI / 2, 0, 0, 1, 0.84, 1); add(b, "belt", BI.hips);
    for (const s of [1, -1]) { add(box(0.05, 0.07, 0.02, 0.15 * s, 0.9, 0.09), "accent", BI.hips); add(seg([0.15 * s, 0.98, 0.09], [0.15 * s, 0.94, 0.09], 0.005, 0.005, 4), "accent", BI.hips); }
  }
  if (C.beads) {   // 朝珠: a hanging loop of beads on the chest + 背云 at the back (est.)
    for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2, x = Math.sin(a) * 0.15, yy = 1.43 - (1 - Math.cos(a)) * 0.17, zz = Math.max(0.152, 0.178 - 0.07 * Math.abs(Math.sin(a)));
      add(sph(0.014, x, yy, zz, 1, 1, 1, 6, 5), k % 9 === 0 ? "jewel" : "bead", (xx, y) => torsoW(xx, y)); }
    add(sph(0.025, 0, 1.25, 0.19, 1, 1.3, 0.7), "jewel", BI.chest);   // 佛头
    add(box(0.05, 0.07, 0.015, 0, 1.28, -0.17), "jewel", BI.chest);   // 背云
  }
  if (C.prop === "fuchen") {   // 拂尘 in the right hand: handle + horsetail
    add(seg([-0.226, 0.86, 0.06], [-0.226, 1.08, 0.12], 0.011, 0.011, 6), "wood", BI.handR);
    add(seg([-0.235, 0.85, 0.07], [-0.32, 0.5, 0.13], 0.026, 0.045, 8), "white", BI.handR);
  }
  if (C.prop === "sword") {   // 腰刀 on the left hip, hilt forward (est.)
    add(seg([0.29, 0.9, 0.14], [0.36, 0.3, -0.16], 0.022, 0.018, 6), "dark", BI.hips);
    add(seg([0.29, 0.9, 0.14], [0.28, 1.02, 0.2], 0.017, 0.017, 6), "metal", BI.hips); add(box(0.09, 0.015, 0.05, 0.29, 0.91, 0.14), "metal", BI.hips);
  }
  if (C.prop === "tray") {   // 捧盘 (送膳): tray + covered dish, rides the chest (both hands under it in the 捧 pose)
    add(cyl(0.2, 0.2, 0.025, 16), "wood", BI.chest); P[P.length - 1].g.translate(0, 1.16, 0.36);
    add(sph(0.11, 0, 1.18, 0.36, 1, 0.6, 1, 12, 6), "metal", BI.chest);
  }
  if (C.prop === "lantern") { add(seg([-0.226, 0.86, 0.05], [-0.226, 0.62, 0.28], 0.008, 0.008, 4), "wood", BI.handR); add(sph(0.09, -0.226, 0.52, 0.3, 1, 1.3, 1, 10, 8), "tassel", BI.handR); }
  return P;
}

function mergeSkinned(parts) {
  let n = 0; for (const p of parts) { p.g = p.g.index ? p.g.toNonIndexed() : p.g; n += p.g.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  let o = 0;
  for (const p of parts) {
    const g = p.g; if (!g.attributes.normal) g.computeVertexNormals();
    const [key, mode, ya, yb] = Array.isArray(p.uv) ? p.uv : [p.uv];
    uvRemap(g, key, mode, ya, yb);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++, o++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      pos.set([x, y, z], o * 3); nor.set([N.getX(i), N.getY(i), N.getZ(i)], o * 3); uv.set([U.getX(i), U.getY(i)], o * 2);
      let w = typeof p.w === "function" ? p.w(x, y, z) : [[p.w, 1]];
      w = w.filter((e) => e[1] > 0.001).slice(0, 4); const tot = w.reduce((s, e) => s + e[1], 0) || 1;
      for (let k = 0; k < 4; k++) { si[o * 4 + k] = w[k] ? w[k][0] : 0; sw[o * 4 + k] = w[k] ? w[k][1] / tot : 0; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  g.computeBoundingSphere(); g.boundingSphere.radius = 2.2; g.boundingSphere.center.set(0, 0.9, 0);   // poses (lying, kneeling) stay inside
  return g;
}

const geoCache = new Map(), matCache = new Map();
// spec: { costume key | object, tint? (hex robe override → new atlas), prop?, name? }
export function makeFigure(kind, over) {
  const C = Object.assign({}, COSTUMES[kind] || COSTUMES.supeisheng, over || {}), key = kind + JSON.stringify(over || {});
  let geo = geoCache.get(key); if (!geo) { geo = mergeSkinned(buildParts(C)); geoCache.set(key, geo); }
  let mat = matCache.get(key); if (!mat) { mat = new THREE.MeshStandardMaterial({ map: atlas(key, C), roughness: 0.78, metalness: 0.0, envMapIntensity: 0.4, side: THREE.DoubleSide }); matCache.set(key, mat); }
  const bones = BONES.map(([nm]) => { const b = new THREE.Bone(); b.name = nm; return b; });
  BONES.forEach(([, p, x, y, z], i) => { if (p < 0) bones[i].position.set(x, y, z); else { const q = BONES[p]; bones[i].position.set(x - q[2], y - q[3], z - q[4]); bones[p].add(bones[i]); } });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones)); mesh.castShadow = true; mesh.frustumCulled = true;
  const rest = bones.map((b) => b.position.clone());
  return { mesh, bones, rest, C, sex: C.sex, step: C.sex === "f" ? 0.27 : 0.33 };
}

// ------------------------------------------------------------------------------------------------ poses / actions
// A pose = { r: { bone: [x, y, z] }, dy: hips drop (m), rootX: whole-body pitch (lying) }. Euler radians; + x on a limb = swing back.
const POSES = {
  stand: (t, f) => ({ r: { chest: [Math.sin(t * 1.6) * 0.015, 0, 0], armL: [0.04, 0, -0.06], armR: [0.04, 0, 0.06], foreL: [-0.12, 0, 0], foreR: [-0.12, 0, 0], head: [0.04 + Math.sin(t * 0.37) * 0.03, Math.sin(t * 0.23) * 0.12, 0] }, dy: 0 }),
  wait: (t, f) => ({ r: { chest: [0.05, 0, 0], head: [0.28, 0, 0], armL: [0.04, 0, -0.06], armR: [0.04, 0, 0.06], foreL: [-0.12, 0, 0], foreR: [-0.12, 0, 0], handL: [0, 0, 0], handR: [0, 0, 0] }, dy: 0 }),   // 候场: head bowed, arms hanging at the sides (2026-12-23 user: idle hands must not fold at the chest)
  lowhead: (t, f) => ({ r: { chest: [0.08, 0, 0], neck: [0.15, 0, 0], head: [0.42, 0, 0], armL: [0.04, 0, -0.06], armR: [0.04, 0, 0.06], foreL: [-0.12, 0, 0], foreR: [-0.12, 0, 0] }, dy: 0 }),   // 低头垂手 (arms at the sides, as wait)
  // 跪 (直身跪, 2026-12-20 改): knees a little forward and apart, shins flat behind on the floor, hips lower, body leaning forward with the
  // head bowed and both hands folded in front — from afar it no longer reads as a short person standing (the robe below the knees follows
  // the shins and lies on the floor behind; est.)
  kneel: (t, f) => ({ r: { thighL: [-0.3, 0, 0.07], thighR: [-0.3, 0, -0.07], shinL: [1.87, 0, 0], shinR: [1.87, 0, 0], footL: [0.5, 0, 0], footR: [0.5, 0, 0], spine: [0.22, 0, 0], chest: [0.12 + Math.sin(t * 1.3) * 0.01, 0, 0], neck: [0.12, 0, 0], head: [0.3, 0, 0], armL: [-0.42, 0, 0.16], armR: [-0.42, 0, -0.16], foreL: [-1.05, -0.3, 0.15], foreR: [-1.05, 0.3, -0.15] }, dy: -0.4 }),
  kowtow: (t, f) => { const k = (Math.sin(t * 1.4) + 1) / 2; return { r: { thighL: [-0.35 - 0.5 * k, 0, 0], thighR: [-0.35 - 0.5 * k, 0, 0], shinL: [1.9 + 0.5 * k, 0, 0], shinR: [1.9 + 0.5 * k, 0, 0], footL: [0.35, 0, 0], footR: [0.35, 0, 0], spine: [0.35 + 0.45 * k, 0, 0], chest: [0.25 + 0.3 * k, 0, 0], head: [0.2, 0, 0], armL: [-0.9 - 0.6 * k, 0, -0.1], armR: [-0.9 - 0.6 * k, 0, 0.1], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] }, dy: -0.45 - 0.08 * k }; },
  qian: (t, f) => ({ r: { thighL: [-0.95, 0, 0.04], shinL: [0.95, 0, 0], footL: [0, 0, 0], thighR: [0.28, 0, -0.04], shinR: [1.38, 0, 0], footR: [0.4, 0, 0], spine: [0.18, 0, 0], chest: [0.12, 0, 0], head: [0.15, 0, 0],
    armL: [-0.55, 0, -0.05], foreL: [-0.6, 0, 0], armR: [-0.12, 0, 0.18], foreR: [-0.05, 0, 0] }, dy: -0.32 }),   // 打千: left leg forward, right knee down, right hand hangs
  wanfu: (t, f) => ({ r: { thighL: [-0.45, 0, 0.02], thighR: [-0.2, 0, -0.02], shinL: [0.85, 0, 0], shinR: [0.6, 0, 0], footL: [-0.35, 0, 0], footR: [-0.35, 0, 0], spine: [0.14, 0, 0], chest: [0.08, 0.18, 0], head: [0.3, 0.12, 0],
    armL: [-0.42, 0.2, -0.45], foreL: [-1.25, -0.6, 0.35], armR: [-0.12, 0, -0.18], foreR: [-0.95, -0.35, 0.25], handL: [0, 0, 0], handR: [0, 0, 0] }, dy: -0.17 }),   // 万福: both hands pressed together at the right hip, knees dipped, head bowed
  sit: (t, f) => ({ r: { thighL: [-1.52, 0, 0.06], thighR: [-1.52, 0, -0.06], shinL: [1.52, 0, 0], shinR: [1.52, 0, 0], chest: [Math.sin(t * 1.6) * 0.012, 0, 0], head: [0.06, Math.sin(t * 0.3) * 0.1, 0],
    armL: [-0.45, 0, -0.08], armR: [-0.45, 0, 0.08], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0] }, dy: -0.43 }),   // seat top ≈ 0.48 m
  write: (t, f) => ({ r: { thighL: [-1.52, 0, 0.06], thighR: [-1.52, 0, -0.06], shinL: [1.52, 0, 0], shinR: [1.52, 0, 0], spine: [0.12, 0, 0], chest: [0.08, 0, 0], head: [0.4, 0, 0],
    armL: [-0.75, 0, -0.1], foreL: [-0.9, 0, 0], armR: [-0.8 + Math.sin(t * 3) * 0.05, 0, 0.12 + Math.sin(t * 2.1) * 0.06], foreR: [-1.0, 0, 0] }, dy: -0.43 }),   // 批折
  lie: (t, f) => ({ r: { chest: [Math.sin(t * 1.2) * 0.02, 0, 0], armL: [0, 0, -0.12], armR: [0, 0, 0.12], foreL: [-0.4, 0, 0], foreR: [-0.4, 0, 0], head: [-0.15, 0, 0] }, dy: 0, rootX: -Math.PI / 2, lift: 0.12 }),   // on its back; lift = body thickness
  tray: (t, f) => ({ r: { armL: [-0.35, 0, -0.15], armR: [-0.35, 0, 0.15], foreL: [-1.25, 0, 0.25], foreR: [-1.25, 0, -0.25] }, dy: 0 }),
  lantern: (t, f) => ({ r: { armR: [-0.25, 0, 0.12], foreR: [-0.5, 0, 0], armL: [0.05, 0, -0.06], foreL: [-0.15, 0, 0] }, dy: 0 }),
  sweep: (t, f) => ({ r: { chest: [0.22, 0, 0], head: [0.18, 0, 0], armL: [-0.55, 0, -0.05], foreL: [-0.45, 0, 0.1], armR: [-0.35 + Math.sin(t * 2.4) * 0.18, 0, 0.12], foreR: [-0.35, 0, 0] }, dy: -0.02 }),   // 三期: 洒扫 (with a broom from js/npc.js)
  present: (t, f) => ({ r: { thighL: [0, 0, 0], thighR: [0, 0, 0], shinL: [1.57, 0, 0], shinR: [1.57, 0, 0], footL: [0.35, 0, 0], footR: [0.35, 0, 0], spine: [0.15, 0, 0], head: [0.3, 0, 0], armL: [-1.1, 0, -0.1], armR: [-1.1, 0, 0.1], foreL: [-0.5, 0, 0.1], foreR: [-0.5, 0, -0.1] }, dy: -0.36 }),   // 跪呈 (捧牌子)
  reach: (t, f) => ({ r: { armR: [-1.25, 0, 0.2], foreR: [-0.25, 0, 0], head: [-0.05, 0, 0] }, dy: 0 }),   // 伸手 (翻牌 / 挂小像)
  read: (t, f) => ({ r: { armL: [-0.7, 0, -0.18], armR: [-0.7, 0, 0.18], foreL: [-1.0, 0.2, -0.1], foreR: [-1.0, -0.2, 0.1], head: [0.32, 0, 0] }, dy: 0 }),   // 宣旨 (站读)
  swing: (t, f) => { const a = Math.sin(t * 1.9) * 0.35; return { r: { thighL: [-1.52, 0, 0.06], thighR: [-1.52, 0, -0.06], shinL: [1.3 - a * 0.6, 0, 0], shinR: [1.3 - a * 0.6, 0, 0], armL: [-2.55, 0, -0.18], armR: [-2.55, 0, 0.18], foreL: [-0.25, 0, 0], foreR: [-0.25, 0, 0], spine: [-a * 0.3, 0, 0] }, dy: -0.43, swingA: a }; },   // 荡秋千 (seat on ropes)
};
export const ACTIONS = Object.keys(POSES).concat(["walk", "flick"]);
const ALLB = BONES.map((b) => b[0]);

function walkPose(ph, A, t) {
  const s = Math.sin(ph), c = Math.cos(ph), knL = Math.max(0, c), knR = Math.max(0, -c);
  return { r: { thighL: [-A * s, 0, 0], thighR: [A * s, 0, 0], shinL: [0.08 + 0.75 * knL * knL, 0, 0], shinR: [0.08 + 0.75 * knR * knR, 0, 0], footL: [-0.12 * knL, 0, 0], footR: [-0.12 * knR, 0, 0],
    armL: [0.32 * s, 0, -0.05], armR: [-0.32 * s, 0, 0.05], foreL: [-0.18 - 0.12 * Math.max(0, -s), 0, 0], foreR: [-0.18 - 0.12 * Math.max(0, s), 0, 0],
    hips: [0, 0.06 * s, 0], spine: [0.03, -0.05 * s, 0], chest: [0.02, -0.04 * s, 0], head: [0.04, 0.06 * s, 0] }, dy: LEG * (Math.cos(A * s) - 1) - 0.01 };
}

// Animator: one per figure. set(action) cross-fades; walk is analytic and driven by distance (no foot sliding); flick is an overlay.
export class Animator {
  constructor(fig) { this.f = fig; this.act = "stand"; this.t = Math.random() * 10; this.ph = 0; this.wW = 0; this.cur = {}; this.dy = 0; this.rootX = 0; this.lift = 0; this.flickT = -1; for (const b of ALLB) this.cur[b] = [0, 0, 0]; this.A = Math.asin(Math.min(0.9, fig.step / LEG)); }
  set(a) { if (a === "flick") { this.flickT = 0; return; } this.act = a; }
  advance(dist) { this.ph += (dist / (4 * this.f.step)) * Math.PI * 2; }   // one gait cycle = two steps
  update(dt) {
    this.t += dt;
    const walking = this.act === "walk", base = POSES[walking ? "stand" : this.act] || POSES.stand, P = base(this.t), k = 1 - Math.exp(-dt * 6);
    this.wW += ((walking ? 1 : 0) - this.wW) * (1 - Math.exp(-dt * 9));
    for (const b of ALLB) { const tg = P.r[b] || [0, 0, 0], c = this.cur[b]; for (let i = 0; i < 3; i++) c[i] += (tg[i] - c[i]) * k; }
    this.dy += ((P.dy || 0) - this.dy) * k; this.rootX += ((P.rootX || 0) - this.rootX) * k; this.lift += ((P.lift || 0) - this.lift) * k;
    const W = this.wW > 0.01 ? walkPose(this.ph, this.A, this.t) : null, w = this.wW, B = this.f.bones, rest = this.f.rest;
    if (W && this.carry && POSES[this.carry]) { const C = POSES[this.carry](this.t).r; for (const b of ["armL", "armR", "foreL", "foreR"]) W.r[b] = C[b] || [0, 0, 0]; }   // 二期: carrying while walking (送膳 捧盘)
    for (let i = 0; i < ALLB.length; i++) { const nm = ALLB[i], c = this.cur[nm], wv = W && W.r[nm]; const e = B[i].rotation;
      if (wv) e.set(c[0] + (wv[0] - c[0]) * w, c[1] + (wv[1] - c[1]) * w, c[2] + (wv[2] - c[2]) * w); else e.set(c[0] * (W ? 1 - w : 1), c[1] * (W ? 1 - w : 1), c[2] * (W ? 1 - w : 1)); }
    // 拂袖: a quick outward sweep of the right sleeve, then back (overlay, ~0.9 s)
    if (this.flickT >= 0) { this.flickT += dt; const u = this.flickT / 0.9; if (u >= 1) this.flickT = -1; else { const e = Math.sin(Math.PI * u), s2 = Math.sin(Math.PI * Math.min(1, u * 1.6));
      B[BI.armR].rotation.x += -0.9 * s2; B[BI.armR].rotation.z += 0.95 * e; B[BI.foreR].rotation.x += -0.5 * e + 0.6 * (1 - s2) * e; B[BI.chest].rotation.y += -0.18 * e; } }
    const dy = this.dy * (1 - w) + (W ? W.dy * w : 0);
    B[BI.hips].position.y = rest[BI.hips].y + dy;
    B[0].rotation.x = this.rootX; B[0].position.y = this.lift + (this.rootX ? 0 : 0);
    if (this.rootX) { B[BI.hips].position.y = rest[BI.hips].y; B[0].position.set(0, this.lift, 0); }
  }
}

// ------------------------------------------------------------------------------------------------ name plate: 姓名 (large) + 身份 (small)
const plateCache = new Map();
export function namePlate(name, role) {
  const key = name + "|" + role; let mat = plateCache.get(key);
  if (!mat) {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 96; const c = cv.getContext("2d");
    c.font = "bold 40px 'Noto Serif SC','Songti SC','SimSun',serif"; const w1 = c.measureText(name).width; c.font = "22px 'Noto Sans SC','PingFang SC',sans-serif"; const w2 = c.measureText(role).width;
    const W = Math.min(250, Math.max(w1, w2) + 28), x0 = 128 - W / 2;
    c.fillStyle = "rgba(24,12,6,.62)"; c.beginPath(); c.roundRect ? c.roundRect(x0, 4, W, 86, 12) : c.rect(x0, 4, W, 86); c.fill();
    c.strokeStyle = "rgba(232,190,90,.7)"; c.lineWidth = 2; c.stroke();
    c.textAlign = "center"; c.fillStyle = "#ffe6a0"; c.font = "bold 40px 'Noto Serif SC','Songti SC','SimSun',serif"; c.fillText(name, 128, 48);
    c.fillStyle = "#e8d8b8"; c.font = "22px 'Noto Sans SC','PingFang SC',sans-serif"; c.fillText(role, 128, 78);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
    mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true, depthWrite: false }); plateCache.set(key, mat);
  }
  const sp = new THREE.Sprite(mat); sp.center.set(0.5, 0); sp.renderOrder = 5; sp.userData.base = [1.1, 0.41]; sp.scale.set(1.1, 0.41, 1); return sp;
}
