// B 区 (hark2, 第七轮内景细化追加): 九龙壁 — 宁寿宫区 皇极门外 单面琉璃影壁. North face (toward 皇极门) decorated, back against the 宫墙.
// Size (user spec, 2026-12-18): 长 29.47 m, 高 3.59 m, 厚 0.46 m. Split of the height (估计): 汉白玉须弥座 0.80, 壁身 2.02,
// 仿木斗栱 band 0.24, 黄琉璃庑殿顶 0.53. Wall face: one procedural canvas (no external image): 蓝绿云水底纹, 9 条蟠龙戏珠
// (正中黄龙, 两侧由内向外 蓝 白 紫 黄), 4 道山崖奇石纵贯 → 5 个空间 (2 + 2 + 1 + 2 + 2), 海水江崖收底. Relief: the same drawing's
// height field → normal map + a displaced grid (≤ 9 cm, 高浮雕), so the dragons stand out at grazing angles. All est. / procedural.
const L = 29.47, H = 3.59, T = 0.46, BASE = 0.8, BODY = 2.02, DG = 0.24;
const TW = 4096, TH = 288;   // texture: 29.47 m × 2.02 m → ~7 mm / px both ways

export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ------------------------------------------------------------------------------------------------ drawing (colour + height)
function paint() {
  const C = document.createElement("canvas"), Hc = document.createElement("canvas");
  C.width = Hc.width = TW; C.height = Hc.height = TH;
  const c = C.getContext("2d"), h = Hc.getContext("2d"), R = rng(9);
  // 1) 蓝绿云水底纹
  const bg = c.createLinearGradient(0, 0, 0, TH); bg.addColorStop(0, "#2f7f86"); bg.addColorStop(0.6, "#1f6a73"); bg.addColorStop(1, "#1a5a63");
  c.fillStyle = bg; c.fillRect(0, 0, TW, TH); h.fillStyle = "#101010"; h.fillRect(0, 0, TW, TH);
  c.lineCap = h.lineCap = "round";
  for (let i = 0; i < 260; i++) {   // swirling water lines
    const x = R() * TW, y = R() * TH * 0.85, r = 8 + R() * 22, a0 = R() * 6.28;
    c.strokeStyle = R() < 0.5 ? "rgba(120,200,200,0.35)" : "rgba(20,70,80,0.45)"; c.lineWidth = 2 + R() * 2;
    c.beginPath(); c.arc(x, y, r, a0, a0 + 3.5); c.stroke();
    h.strokeStyle = "rgba(60,60,60,0.6)"; h.lineWidth = 3; h.beginPath(); h.arc(x, y, r, a0, a0 + 3.5); h.stroke();
  }
  // 祥云 (cloud scrolls): clusters of curls, pale glaze colours
  const cloud = (x, y, s) => {
    const cols = ["#e9efe6", "#b9dcd6", "#f1e2a6"], col = cols[Math.floor(R() * 3)];
    for (let k = 0; k < 5; k++) {
      const px = x + (k - 2) * s * 0.55, py = y + Math.sin(k * 1.7) * s * 0.25, rr = s * (0.32 + 0.1 * Math.sin(k));
      c.fillStyle = col; c.beginPath(); c.arc(px, py, rr, 0, 6.28); c.fill();
      c.strokeStyle = "rgba(40,90,100,0.8)"; c.lineWidth = 2; c.beginPath(); c.arc(px, py, rr * 0.6, 0.5, 4.8); c.stroke();
      const g = h.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, "#7a7a7a"); g.addColorStop(1, "#2a2a2a");
      h.fillStyle = g; h.beginPath(); h.arc(px, py, rr, 0, 6.28); h.fill();
    }
  };
  for (let i = 0; i < 70; i++) cloud(R() * TW, 20 + R() * TH * 0.55, 16 + R() * 18);
  // 2) layout: 4 rocks split 5 spaces 2+2+1+2+2 dragons; widths in px
  const unit = TW / 9, rockW = unit * 0.2;
  const rocksX = [2, 4, 5, 7].map((k) => k * unit);   // boundaries after dragons 2, 4, 5, 7
  // 3) 海水江崖 at the bottom (drawn before rocks/dragons so they stand on it)
  const seaTop = TH * 0.78;
  const bands = ["#f3f0e4", "#3f9fb0", "#e8c45a", "#2a7f8e", "#ffffff", "#5ab4a0", "#d7a640"];
  for (let b = 0; b < 9; b++) {
    const y0 = seaTop + b * (TH - seaTop) / 9;
    c.fillStyle = bands[b % bands.length]; h.fillStyle = b % 2 ? "#505050" : "#707070";
    c.beginPath(); h.beginPath(); c.moveTo(0, TH); h.moveTo(0, TH);
    for (let x = 0; x <= TW; x += 16) { const y = y0 + Math.sin(x / 38 + b) * 4; c.lineTo(x, y); h.lineTo(x, y); }
    c.lineTo(TW, TH); h.lineTo(TW, TH); c.fill(); h.fill();
  }
  for (let i = 0; i < 46; i++) {   // 浪花 crests
    const x = (i + 0.5) * TW / 46, y = seaTop - 6 + R() * 8, r = 16 + R() * 10;
    for (let k = 0; k < 3; k++) { c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r - k * 5, 3.3, 6.0); c.stroke(); h.strokeStyle = "#9a9a9a"; h.lineWidth = 5; h.beginPath(); h.arc(x, y, r - k * 5, 3.3, 6.0); h.stroke(); }
  }
  for (let i = 0; i < 12; i++) {   // 江崖 (pointed rocks in the sea)
    const x = (i + 0.5) * TW / 12 + (R() - 0.5) * 80, w = 40 + R() * 30, top = seaTop - 30 - R() * 22;
    rock(c, h, x, top, w, TH, R, ["#c9a55a", "#7fa86a", "#b98a4a"]);
  }
  // 4) 山崖奇石 columns (full height) between the spaces
  for (const x of rocksX) rock(c, h, x, -4, rockW, TH, R, ["#d0b27a", "#8fb07a", "#a7865a", "#e0cf9a"]);
  // 5) dragons: space centres; colour order from the middle outwards: 黄(中) 蓝 白 紫 黄
  const centres = [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5].map((k) => k * unit);
  const colour = ["yellow", "purple", "white", "blue", "yellowC", "blue", "white", "purple", "yellow"];
  const pal = { yellowC: ["#f7c531", "#b8860b"], yellow: ["#f2c437", "#a87a10"], blue: ["#3f7fd0", "#1d4a8a"], white: ["#f4f1e8", "#a9b2b0"], purple: ["#8a5aa8", "#4d2c66"] };
  for (let i = 0; i < 9; i++) {
    const dir = i < 4 ? 1 : i > 4 ? -1 : (R() < 0.5 ? 1 : -1);   // dragons face the middle
    dragon(c, h, centres[i], TH * 0.44, unit * (i === 4 ? 1.05 : 0.95), TH * 0.66, pal[colour[i]], dir, i * 1.3, R, i === 4);
  }
  // soft blur of the height field (relief, not cut-outs)
  const H2 = document.createElement("canvas"); H2.width = TW; H2.height = TH; const h2 = H2.getContext("2d");
  h2.filter = "blur(2px)"; h2.drawImage(Hc, 0, 0);
  return { color: C, height: H2.getContext("2d").getImageData(0, 0, TW, TH) };
}
export function rock(c, h, x, top, w, bottom, R, cols) {   // 山崖奇石 / 江崖: a column of stacked, overlapping rounded lumps with 皴 lines
  const n = Math.max(3, Math.round((bottom - top) / (w * 0.42)));
  for (let k = 0; k < n; k++) {
    const y = top + (bottom - top) * (k + 0.5) / n, rw = w * (0.38 + R() * 0.3), rh = (bottom - top) / n * (0.7 + R() * 0.4), ox = x + (R() - 0.5) * w * 0.45;
    const col = cols[Math.floor(R() * cols.length)];
    const g = c.createRadialGradient(ox - rw * 0.3, y - rh * 0.3, 2, ox, y, Math.max(rw, rh)); g.addColorStop(0, cols[3] || "#eadbb0"); g.addColorStop(0.6, col); g.addColorStop(1, "#6b5434");
    c.fillStyle = g; c.beginPath();
    for (let q = 0; q <= 16; q++) { const a = q / 16 * 6.283, rr = 1 + (R() - 0.5) * 0.35; const px = ox + Math.cos(a) * rw * rr, py = y + Math.sin(a) * rh * rr; q ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.closePath(); c.fill();
    c.strokeStyle = "rgba(70,50,25,0.65)"; c.lineWidth = 2;
    for (let q = 0; q < 3; q++) { c.beginPath(); c.moveTo(ox - rw * 0.6, y + (R() - 0.5) * rh); c.quadraticCurveTo(ox, y + (R() - 0.5) * rh * 1.2, ox + rw * 0.6, y + (R() - 0.5) * rh); c.stroke(); }
    const hg = h.createRadialGradient(ox, y, 0, ox, y, Math.max(rw, rh)); hg.addColorStop(0, "#d8d8d8"); hg.addColorStop(1, "#505050");
    h.fillStyle = hg; h.beginPath(); h.ellipse(ox, y, rw, rh, 0, 0, 6.283); h.fill();
  }
}
// one 蟠龙: S-coiled body (tube of shaded discs, head at t = 0), scales, dorsal fins, four legs with claws, head with horns /
// whiskers / eye, and the 火珠 it plays with.
export function dragon(c, h, cx, cy, W, Hh, P, dir, ph, R, big) {
  const N = 320, pts = [], r0 = big ? 30 : 26;
  for (let k = 0; k <= N; k++) {
    const t = k / N, a = Math.PI * 2 * 1.35 * t + ph;
    const x = cx + dir * (0.42 - 0.84 * t) * W * 0.5 + Math.sin(a) * W * 0.2;
    const y = cy + Math.cos(a) * Hh * 0.36 + Math.sin(t * 7 + ph) * Hh * 0.04;
    pts.push([x, y, r0 * (1 - 0.7 * Math.pow(t, 1.3)) + 3]);
  }
  // body (tail first so the head is on top)
  for (let k = N; k >= 0; k--) {
    const [x, y, r] = pts[k];
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, P[0]); g.addColorStop(1, P[1]);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.28); c.fill();
    const hg = h.createRadialGradient(x, y, 0, x, y, r); hg.addColorStop(0, "#ffffff"); hg.addColorStop(0.7, "#d0d0d0"); hg.addColorStop(1, "#808080");
    h.fillStyle = hg; h.beginPath(); h.arc(x, y, r, 0, 6.28); h.fill();
    if (k % 3 === 0 && k > 8) { c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * 0.8, 0.4, 2.7); c.stroke(); c.beginPath(); c.arc(x, y, r * 0.45, 0.6, 2.5); c.stroke(); }   // scales
  }
  for (let k = 14; k < N - 10; k += 8) {   // dorsal fins (red-orange spikes)
    const [x, y, r] = pts[k], [x2, y2] = pts[k + 2], nx = -(y2 - y), ny = x2 - x, l = Math.hypot(nx, ny) || 1;
    c.fillStyle = "#d9542b"; c.beginPath(); c.moveTo(x + (nx / l) * r * 0.8, y + (ny / l) * r * 0.8); c.lineTo(x + (nx / l) * (r + 14), y + (ny / l) * (r + 14)); c.lineTo(x2 + (nx / l) * r * 0.8, y2 + (ny / l) * r * 0.8); c.fill();
  }
  for (const tl of [0.18, 0.36, 0.58, 0.76]) {   // legs + claws
    const [x, y, r] = pts[Math.floor(tl * N)], a = (R() - 0.5) * 2.2 + (tl < 0.5 ? 1.2 : -1.2), lx = x + Math.cos(a) * (r + 26), ly = y + Math.sin(a) * (r + 22);
    c.strokeStyle = P[1]; c.lineWidth = r * 0.55; c.beginPath(); c.moveTo(x, y); c.lineTo(lx, ly); c.stroke();
    h.strokeStyle = "#c8c8c8"; h.lineWidth = r * 0.55; h.beginPath(); h.moveTo(x, y); h.lineTo(lx, ly); h.stroke();
    c.strokeStyle = "#f6e7b0"; c.lineWidth = 2; for (let q = -1; q <= 1; q++) { c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a + q * 0.5) * 7, ly + Math.sin(a + q * 0.5) * 7); c.stroke(); }
  }
  // head
  const [hx, hy, hr] = pts[0], fx = hx + dir * hr * 1.1, fy = hy - hr * 0.2;
  c.fillStyle = P[0]; c.beginPath(); c.ellipse(fx, fy, hr * 1.6, hr * 1.05, 0, 0, 6.28); c.fill();
  const hh = h.createRadialGradient(fx, fy, 0, fx, fy, hr * 1.6); hh.addColorStop(0, "#ffffff"); hh.addColorStop(1, "#909090"); h.fillStyle = hh; h.beginPath(); h.ellipse(fx, fy, hr * 1.6, hr * 1.05, 0, 0, 6.28); h.fill();
  c.fillStyle = P[1]; c.beginPath(); c.ellipse(fx + dir * hr * 1.3, fy + hr * 0.35, hr * 0.8, hr * 0.38, 0, 0, 6.28); c.fill();   // jaw
  c.fillStyle = "#ffffff"; c.beginPath(); c.arc(fx + dir * hr * 0.4, fy - hr * 0.35, hr * 0.32, 0, 6.28); c.fill();
  c.fillStyle = "#111111"; c.beginPath(); c.arc(fx + dir * hr * 0.48, fy - hr * 0.35, hr * 0.15, 0, 6.28); c.fill();
  c.strokeStyle = "#f2e2a0"; c.lineWidth = 3;   // horns
  for (const s of [0, 1]) { c.beginPath(); c.moveTo(fx - dir * hr * 0.3, fy - hr * 0.8); c.quadraticCurveTo(fx - dir * hr * (1.4 + s * 0.4), fy - hr * (2.0 + s * 0.3), fx - dir * hr * (2.2 + s * 0.3), fy - hr * (1.4 + s * 0.5)); c.stroke(); }
  c.strokeStyle = "#ffffff"; c.lineWidth = 2;   // whiskers
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(fx + dir * hr * 1.6, fy); c.bezierCurveTo(fx + dir * hr * 2.6, fy + s * hr * 1.2, fx + dir * hr * 3.0, fy - s * hr * 0.6, fx + dir * hr * 3.6, fy + s * hr * 0.8); c.stroke(); }
  c.fillStyle = "#e8e0d0"; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(fx - dir * hr * (0.6 + k * 0.35), fy - hr * 0.9 - k * 2, hr * 0.28, 0, 6.28); c.fill(); }   // mane
  // 火珠 in front of the mouth, with flame tongues
  const px = fx + dir * hr * 4.4, py = fy - hr * 0.4, pr = hr * 0.75;
  c.fillStyle = "#ff7a2a"; for (let k = 0; k < 7; k++) { const a = k * 0.9; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * pr * 2.0, py + Math.sin(a) * pr * 2.0); c.lineTo(px + Math.cos(a + 0.4) * pr, py + Math.sin(a + 0.4) * pr); c.fill(); }
  const pg = c.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 1, px, py, pr); pg.addColorStop(0, "#fff7d0"); pg.addColorStop(1, "#e2452a");
  c.fillStyle = pg; c.beginPath(); c.arc(px, py, pr, 0, 6.28); c.fill();
  const pgh = h.createRadialGradient(px, py, 0, px, py, pr); pgh.addColorStop(0, "#ffffff"); pgh.addColorStop(1, "#909090"); h.fillStyle = pgh; h.beginPath(); h.arc(px, py, pr, 0, 6.28); h.fill();
}

let CACHE = null;
function textures(THREE) {
  if (CACHE) return CACHE;
  const { color, height } = paint();
  const d = height.data, nrm = document.createElement("canvas"); nrm.width = TW; nrm.height = TH;
  const nc = nrm.getContext("2d"), im = nc.createImageData(TW, TH), hv = (x, y) => d[(Math.min(TH - 1, Math.max(0, y)) * TW + Math.min(TW - 1, Math.max(0, x))) * 4] / 255;
  const S = 7.0;   // relief strength in the normal map
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const dx = (hv(x + 1, y) - hv(x - 1, y)) * S, dy = (hv(x, y + 1) - hv(x, y - 1)) * S, l = Math.hypot(dx, dy, 1), i = (y * TW + x) * 4;
    im.data[i] = (-dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  nc.putImageData(im, 0, 0);
  const map = new THREE.CanvasTexture(color); if (THREE.sRGBEncoding !== undefined) map.encoding = THREE.sRGBEncoding; else map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const nmap = new THREE.CanvasTexture(nrm); nmap.anisotropy = 8;
  CACHE = { map, nmap, hv };
  return CACHE;
}

// p: x, z (centre of the wall's ground footprint), face: -1 = decorated face toward −z (north). cols: colliders. A: area (extra meshes).
export function jiulongbi(K, KIT, cols, p, A) {
  const THREE = K.THREE, M = KIT.bMaterials(K), x0 = p.x, z0 = p.z, hx = L / 2, ht = T / 2, f = p.face || -1;
  const B = (m, a, y0, b, c2, y1, d, uv) => K.box(m, x0 + a, y0, z0 + b, x0 + c2, y1, z0 + d, false, K.boxUV(uv || 1.6));
  // 汉白玉须弥座 (圭角, 下枋, 束腰, 上枋), 0.80 m
  B(M.marble, -hx - 0.18, 0, -ht - 0.18, hx + 0.18, 0.16, ht + 0.18);
  B(M.marble, -hx - 0.1, 0.16, -ht - 0.1, hx + 0.1, 0.34, ht + 0.1);
  B(M.marble, -hx + 0.05, 0.34, -ht + 0.04, hx - 0.05, 0.6, ht - 0.04);
  B(M.marble, -hx - 0.1, 0.6, -ht - 0.1, hx + 0.1, BASE, ht + 0.1);
  // 壁身: back + ends in red glaze body; decorated face is the textured relief grid below
  const y1 = BASE + BODY;
  B(M.wall, -hx, BASE, -ht + 0.06, hx, y1, ht - 0.06, 2.4);
  // 琉璃 frame round the panel (yellow), 0.12 m
  const fz = f * (ht - 0.02), fd = 0.08;
  for (const [a, b, c2, d] of [[-hx, BASE, hx, BASE + 0.12], [-hx, y1 - 0.12, hx, y1], [-hx, BASE, -hx + 0.12, y1], [hx - 0.12, BASE, hx, y1]]) B(M.glaze, a, b, Math.min(fz, fz + f * fd), c2, d, Math.max(fz, fz + f * fd), 1.0);
  // 仿木斗栱 band: 额枋 (green) + 斗栱 blocks (blue / green glaze) on both faces, 0.24 m
  B(M.glazeG, -hx - 0.04, y1, -ht - 0.04, hx + 0.04, y1 + 0.08, ht + 0.04, 1.0);
  const nDG = 58;
  for (let i = 0; i < nDG; i++) {
    const xx = -hx + (i + 0.5) * (L / nDG);
    for (const s of [-1, 1]) {
      B(M.glazeG, xx - 0.09, y1 + 0.08, s * (ht + 0.02) - 0.07, xx + 0.09, y1 + 0.16, s * (ht + 0.02) + 0.07, 0.8);
      B(M.glaze, xx - 0.16, y1 + 0.16, s * (ht + 0.06) - 0.07, xx + 0.16, y1 + DG, s * (ht + 0.06) + 0.07, 0.8);
    }
  }
  // 黄琉璃庑殿顶 (hip roof): eave 0.38 m out, ridge 0.53 m above the 斗栱
  const ye = y1 + DG, yr = H - 0.12, eo = 0.38, rx = hx - (ht + eo) * 0.9;
  const v = [], ix = [];
  const P = (a, b, c2) => { v.push(x0 + a, b, z0 + c2); return v.length / 3 - 1; };
  const e0 = P(-hx - eo, ye, -ht - eo), e1 = P(hx + eo, ye, -ht - eo), e2 = P(hx + eo, ye, ht + eo), e3 = P(-hx - eo, ye, ht + eo), r0 = P(-rx, yr, 0), r1 = P(rx, yr, 0);
  ix.push(e0, r0, e1, e1, r0, r1, e2, r1, e3, e3, r1, r0, e3, r0, e0, e1, r1, e2);   // north / south slopes, west / east hips
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); rg.setIndex(ix);
  const rgn = rg.toNonIndexed(); rgn.computeVertexNormals();
  { const pos = rgn.attributes.position, uv = []; for (let k = 0; k < pos.count; k++) uv.push(pos.getX(k) / 0.6, (pos.getY(k) + pos.getZ(k)) / 0.3); rgn.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); }
  const roof = new THREE.Mesh(rgn, M.tile); roof.castShadow = true; roof.receiveShadow = true; roof.name = "jiulongbi_roof";
  // 瓦垄 (tile ribs) as thin boxes down each long slope, 正脊 + 垂脊 + 吻
  for (let i = 0; i <= 74; i++) {
    const xx = -hx - eo + (i / 74) * (L + 2 * eo); if (Math.abs(xx) > rx + (ht + eo) * 0.85) continue;
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.05, 0.04, ht + eo + 0.02); g.rotateX(s * Math.atan2(yr - ye, ht + eo)); g.translate(x0 + xx, (ye + yr) / 2 + 0.02, z0 + s * (ht + eo) / 2); K.addGeo(M.glaze, g, new THREE.Matrix4(), false, K.boxUV(0.5)); g.dispose(); }
  }
  B(M.glaze, -rx - 0.1, yr - 0.02, -0.08, rx + 0.1, H, 0.08, 0.8);
  for (const s of [-1, 1]) B(M.glaze, s * rx - 0.11, yr, -0.1, s * rx + 0.11, H + 0.22, 0.1, 0.5);
  // relief panel: displaced grid on the decorated face
  const tx = textures(THREE), PW = L - 0.24, PH = BODY - 0.24, nx = 1024, ny = 64;
  const pg = new THREE.PlaneGeometry(PW, PH, nx, ny), pos = pg.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    const u = (pos.getX(k) + PW / 2) / PW, w = 1 - (pos.getY(k) + PH / 2) / PH;
    const hval = tx.hv(Math.round(u * (TW - 1)), Math.round(w * (TH - 1)));
    pos.setZ(k, Math.max(0, hval - 0.08) * 0.1);   // ≤ ~9 cm 高浮雕
  }
  pg.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: tx.map, normalMap: tx.nmap, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.32, metalness: 0.05, envMapIntensity: 0.9, name: "jiulongbi_relief" });
  const panel = new THREE.Mesh(pg, mat); panel.name = "jiulongbi_relief"; panel.receiveShadow = true; panel.castShadow = false;
  panel.position.set(x0, BASE + 0.12 + PH / 2, z0 + f * (ht - 0.055)); if (f < 0) panel.rotation.y = Math.PI;
  (A.extra = A.extra || []).push(roof, panel);
  cols.push([x0 - hx - 0.2, 0, z0 - ht - 0.2, x0 + hx + 0.2, H + 0.2, z0 + ht + 0.2]);
  return { L, H, T };
}
