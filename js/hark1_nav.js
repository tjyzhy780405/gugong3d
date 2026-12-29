// hark1 (A 区), 2026-12-18: 平面总览小地图 + 脱困 + 活动范围修正. Installed from one append at the end of js/main.js.
//  · minimap: top-right, north up, the palace plan drawn procedurally on a Canvas (宫城城墙、护城河、中轴线、院落范围、殿宇平面、名称),
//    the player's position and heading live; tap / click it to open the full plan; on the full plan, tap anywhere to go there
//    (the target zone loads first behind the loading notice, then the player is placed on the nearest free ground spot);
//    the 「地图」 button (key M) shows / hides it. The canvas takes its own touches, so the look-drag on the scene is untouched.
//  · 脱困: the 「脱困」 button or key R sends the player to the nearest 快速定位 spot. When the player keeps pushing but has not
//    moved for 3 s, a hint names the key / button.
//  · 活动范围: the player's walk bounds were the v2 slice (|x| ≤ 132, z −944…80); every B 区 courtyard beyond |x| 132 and the
//    outer ring (东华门、西华门、角楼、神武门外) sat outside them, so a player teleported there could not move at all. The bounds now
//    cover every area box (the union), and a player outside the bounds may still move back toward them.
// Plan geometry: palace wall from data/zone-b-outer.js (OW, measured 752.54 m east–west); hall footprints are the kit halls' far-massing
// boxes read at run time; courtyard outlines are the streamer's area boxes (estimates, as the areas themselves). Labels sit on the
// 快速定位 points or building positions of the same name.
import { OW } from "../data/zone-b-outer.js";
// 2026-12-18 第二版（实景底图 + 安全落点）: the minimap / full map show a pre-rendered top view of the whole palace
// (assets/hark1_map.jpg: orthographic camera straight down, dusk sun 15:40 Beijing time in December, shadows, every zone loaded;
// baked offline tile by tile with tools in the work folder, not at run time), so zones that are not loaded still show.
// assets/hark1_height.png is the same top view as a height map (grey = top surface height, 0.25 m per level, 0…63.75 m).
// The tap-to-go landing uses it: a spot is safe only when the top surface seen from the sky is the walkable floor there (open
// ground: no roof, stair, platform side, wall or tree over it) in a 1.2 m circle, the colliders agree, and the player can
// walk away from it in at least 3 of 8 directions. The vector plan below stays as the fallback while the image loads or fails.
const MAPIMG = { url: new URL("../assets/hark1_map.jpg", import.meta.url).href, hurl: new URL("../assets/hark1_height.png", import.meta.url).href,
  X0: -470, Z0: -1030, PPM: 2, HPPM: 2, HSTEP: 0.25 };
import { zoneAt, ZONES } from "./zones.js";
import JS from "../data/jinshui.js";

const LABELS = [
  // [text, x, z, size class] — size 0 big (groups), 1 main halls, 2 small
  ["中轴线", 0, 40, 0], ["东六宫", 115, -785, 0], ["西六宫", -118, -785, 0], ["御花园", 30, -885, 1],
  // 2026-12-18: the axis labels sit on the halls themselves now (the plan is a photo of the roofs; the old offsets read as wrong halls)
  ["午门", 0, -19, 1], ["太和门", 0, -193, 1], ["太和殿", 0, -406.65, 1], ["中和殿", 0, -464.6, 2], ["保和殿", 0, -529.35, 1],
  ["乾清门", 0, -622, 2], ["乾清宫", 0, -723.5, 1], ["交泰殿", 0, -760.8, 2], ["坤宁宫", 0, -792.8, 1], ["神武门", 0, -952, 1],
  ["东华门", 376, -150, 1], ["西华门", -376, -146, 1], ["文华殿", 186, -195, 1], ["武英殿", -220, -195, 1],
  ["宁寿宫", 294, -640, 1], ["慈宁宫", -222, -585, 1], ["养心殿", -109, -672, 2], ["斋宫", 93, -650, 2], ["奉先殿", 182, -630, 2],
  ["寿安宫", -277, -790, 2], ["建福宫", -185, -840, 2], ["乾东五所", 142, -892, 2], ["南三所", 285, -450, 2], ["箭亭", 155, -475, 2],
];

export function installNav(ctx) {
  const { THREE, player, world, streamer, TP, getTpGo, camera, toast } = ctx;

  // ------------------------------------------------------------------ walk bounds = union of the area boxes (+ margin)
  let bx0 = -132, bx1 = 132, bz0 = -944, bz1 = 80;
  for (const a of streamer.areas) { const b = a.box; bx0 = Math.min(bx0, b[0]); bz0 = Math.min(bz0, b[1]); bx1 = Math.max(bx1, b[2]); bz1 = Math.max(bz1, b[3]); }
  player.bounds = { x0: bx0 - 2, x1: bx1 + 2, z0: bz0 - 2, z1: bz1 + 2 };
  const B = player.bounds, outside = (x, z) => Math.max(B.x0 - x, x - B.x1, B.z0 - z, z - B.z1, 0);
  // a player placed outside may still move back in: widen the bounds to the current position for this frame only
  const upd = player.update.bind(player);
  player.update = function (dt) {
    const o = outside(this.pos.x, this.pos.z);
    if (o > 0) { const s = { ...B }; B.x0 = Math.min(B.x0, this.pos.x - 0.01); B.x1 = Math.max(B.x1, this.pos.x + 0.01); B.z0 = Math.min(B.z0, this.pos.z - 0.01); B.z1 = Math.max(B.z1, this.pos.z + 0.01); upd(dt); Object.assign(B, s); }
    else upd(dt);
  };

  // ------------------------------------------------------------------ teleport helpers
  const tpPoint = (e) => (e.p ? [e.p[0], e.p[2]] : [e.f[0], e.f[1]]);
  const freeAt = (x, z) => { const y = world.floorAt(x, z, 0.05); return y < 0.35 && !world.blocked(x, z, y) ? y : null; };
  // height map (top surface seen from straight above), filled when assets/hark1_height.png has loaded
  let HM = null;
  const hAt = (x, z) => { const u = Math.round((x - MAPIMG.X0) * MAPIMG.HPPM), v = Math.round((z - MAPIMG.Z0) * MAPIMG.HPPM);
    if (!HM || u < 0 || v < 0 || u >= HM.w || v >= HM.h) return null; return HM.d[v * HM.w + u] * MAPIMG.HSTEP; };
  // 城墙 top and the 护城河 are not landing spots (the wall walk is reached by its own 快速定位 points)
  const onWallOrMoat = (x, z) => {
    const ax = Math.abs(x), out = OW.xo + OW.moatIn + OW.moatW, zsO = OW.zs + OW.moatIn + OW.moatW, znO = OW.zn - OW.moatIn - OW.moatW;
    const inWall = ax < OW.xo && z < OW.zs && z > OW.zn, inInner = ax < OW.xo - OW.t && z < OW.zs - OW.t && z > OW.zn + OW.t;
    if (inWall && !inInner && !(ax < 66 && (z > OW.zs - 40 || z < OW.zn + 40))) return true;   // wall band (午门 / 神武门 城台 excepted)
    const inMoatOut = ax < out && z < zsO && z > znO, inMoatIn = ax < OW.xo + OW.moatIn && z < OW.zs + OW.moatIn && z > OW.zn - OW.moatIn;
    return inMoatOut && !inMoatIn && !(ax < 60);   // moat band (the bridges on the axis excepted)
  };
  // 内金水河 channel (its water is 2.2 m down; the colliders have no floor over it)
  const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const inRiver = (x, z) => z < -85 && z > -142 && Math.abs(x) < 101 && inPoly(JS.hole, x, z);
  const RING = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]);
  // can the player walk 1.2 m away from (x, y, z)? same rules as Player.update (STEP 0.45, no drop of more than 0.6 m)
  function walkDirs(x, y, z) {
    let ok = 0;
    for (const [cx, cz] of RING) {
      let yy = y, good = true;
      for (let d = 0.15; d <= 1.2 + 1e-6; d += 0.15) {
        const nx = x + cx * d, nz = z + cz * d;
        if (outside(nx, nz) > 0 || world.blocked(nx, nz, yy)) { good = false; break; }
        const f = world.floorAt(nx, nz, yy); if (f > yy + 0.45 || f < yy - 0.6) { good = false; break; }
        yy = Math.max(f, yy - 0.6);
      }
      if (good) ok++;
    }
    return ok;
  }
  // a safe landing at (x, z): returns the floor y, or null
  function safeAt(x, z) {
    if (outside(x, z) > 0 || onWallOrMoat(x, z) || inRiver(x, z)) return null;
    if (!HM) return freeAt(x, z) != null && walkDirs(x, freeAt(x, z), z) >= 3 ? freeAt(x, z) : null;   // before the height map loads
    const h = hAt(x, z); if (h == null) return null;
    const fy = world.floorAt(x, z, h + 0.3);
    if (Math.abs(h - fy) > 0.45 || world.blocked(x, z, fy)) return null;
    // ground level only (paving, 甬路, 台基 / 月台 up to 2.6 m), except on the 三台 (8.13 m): many hall bodies have one solid
    // collider box up to the eaves, whose flat top would otherwise pass as open ground seen from the sky
    if (fy > (Math.abs(x) < 68 && z < -340 && z > -572 ? 8.6 : 2.6)) return null;
    for (const [cx, cz] of RING) {
      const qx = x + cx * 1.2, qz = z + cz * 1.2, qh = hAt(qx, qz);
      if (inRiver(qx, qz)) return null;
      if (qh == null || qh > fy + 0.5) return null;                       // something overhead or a step / wall face next to it
      if (Math.abs(world.floorAt(qx, qz, fy + 0.3) - fy) > 0.35) return null;   // the floor around is level
    }
    return walkDirs(x, fy, z) >= 3 ? fy : null;
  }
  // nearest safe spot to (x, z) on a spiral, 0.75 m steps, up to r m; skip = [x, z, radius] to leave out
  function freeSpot(x, z, r = 80, skip) {
    const ok = (px, pz) => !(skip && Math.hypot(px - skip[0], pz - skip[1]) < skip[2]);
    if (ok(x, z)) { const y0 = safeAt(x, z); if (y0 != null) return [x, y0, z]; }
    for (let d = 0.75; d <= r; d += 0.75) {
      const n = Math.max(8, Math.ceil((2 * Math.PI * d) / 0.75));
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!ok(px, pz)) continue; const y = safeAt(px, pz); if (y != null) return [px, y, pz]; }
    }
    return null;
  }
  let busy = false, lastLanding = null;
  async function goPoint(x, z) {
    if (busy) return; busy = true;
    try {
      x = Math.max(B.x0 + 1, Math.min(B.x1 - 1, x)); z = Math.max(B.z0 + 1, Math.min(B.z1 - 1, z));
      const yaw = player.yaw;
      await getTpGo()({ p: [x, 0, z], yaw, pitch: 0.05 });   // loads the zone (B 区 wrapper) and the areas around, then places
      // the streamer keeps adding kit halls (and their colliders) for a few frames after a teleport: let them land, then pick the spot
      for (let i = 0; i < 10; i++) await new Promise((r) => requestAnimationFrame(r));
      // pick the nearest safe spot, place, let two frames of physics run, and keep it only when the player stands on the floor
      // there (did not fall, was not pushed); otherwise try the next spot further out (up to 4 tries)
      let s = null, skip = null; lastLanding = null;
      for (let k = 0; k < 4; k++) {
        s = freeSpot(x, z, 80, skip); if (!s) break;
        player.place(s[0], s[1], s[2], yaw, 0.05);
        for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
        const p = player.pos;
        if (Math.abs(p.y - s[1]) < 0.3 && Math.hypot(p.x - s[0], p.z - s[2]) < 0.5 && walkDirs(p.x, p.y, p.z) >= 3) { lastLanding = { target: [x, z], spot: s, tries: k + 1 }; break; }
        skip = [s[0], s[2], 3]; s = null;
      }
      if (!s) toast("附近没有找到可以站的空地，换个位置再点");
    } finally { busy = false; }
  }
  async function rescue() {
    if (busy) return;
    const px = player.pos.x, pz = player.pos.z, zn = zoneAt(streamer.areas, px, pz);
    let best = null, bd = 1e9;
    for (const e of TP) {
      if (e.look) continue;
      const [x, z] = tpPoint(e), d = Math.hypot(x - px, z - pz) + (zoneAt(streamer.areas, x, z) === zn ? 0 : 30);
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) return;
    busy = true;
    try { await getTpGo()(best); toast(`已回到「${best.n}」`); } finally { busy = false; }
  }

  // ------------------------------------------------------------------ UI
  const css = document.createElement("style");
  css.textContent = `
  #mmWrap { position: fixed; top: max(8px, env(safe-area-inset-top)); right: 8px; z-index: 5; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
  #mmWrap button { font: inherit; font-size: 13px; color: #f7f0e3; background: rgba(40, 24, 16, 0.72); border: 1px solid rgba(214, 178, 110, 0.55); border-radius: 8px; padding: 6px 10px; }
  #mmWrap .row { display: flex; gap: 6px; }
  #mm { width: 168px; height: 168px; border-radius: 10px; border: 1px solid rgba(214, 178, 110, 0.6); background: #2a221b; touch-action: none; cursor: pointer; }
  @media (max-width: 560px), (pointer: coarse) { #mm { width: 104px; height: 104px; } #mmWrap button { padding: 5px 8px; font-size: 12px; } }
  .bar { right: 150px !important; }
  @media (max-width: 560px), (pointer: coarse) { .bar { right: 112px !important; } }
  #mmFull { position: fixed; inset: 0; z-index: 8; background: rgba(16, 12, 9, 0.9); display: flex; flex-direction: column; align-items: center; justify-content: center; }
  #mmFull canvas { touch-action: none; border-radius: 8px; border: 1px solid rgba(214, 178, 110, 0.6); cursor: crosshair; }
  #mmFull .t { color: #e8c987; font-size: 14px; margin: 6px 0; text-align: center; padding: 0 10px; }
  #mmFull button { font: inherit; color: #f7f0e3; background: rgba(40, 24, 16, 0.85); border: 1px solid rgba(214, 178, 110, 0.55); border-radius: 8px; padding: 7px 14px; margin-top: 6px; }
  `;
  document.head.appendChild(css);
  const wrap = document.createElement("div"); wrap.id = "mmWrap";
  wrap.innerHTML = `<div class="row"><button id="btnRescue" type="button" title="回到最近的快速定位点（R）">脱困</button><button id="btnMap" type="button" title="显示 / 收起小地图（M）">地图</button></div><canvas id="mm"></canvas>`;
  document.body.appendChild(wrap);
  const full = document.createElement("div"); full.id = "mmFull"; full.hidden = true;
  full.innerHTML = `<div class="t">点地图上任意位置即可前往 · 红色箭头为当前位置（示意图，位置为近似）· 图源：用户提供</div><canvas id="mmBig"></canvas><button id="mmClose" type="button">关闭</button>`;
  document.body.appendChild(full);
  const mm = wrap.querySelector("#mm"), big = full.querySelector("#mmBig");
  for (const el of [wrap, full]) for (const ev of ["touchstart", "touchmove", "touchend", "mousedown", "click"]) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });

  // ------------------------------------------------------------------ the plan (offscreen, drawn once, redrawn when kit halls appear)
  let X0 = B.x0 - 8, X1 = B.x1 + 8, Z0 = B.z0 - 8, Z1 = B.z1 + 8, PPM = 1.2;   // page metres → plan pixels (vector fallback)
  let plan = document.createElement("canvas"); plan.width = Math.ceil((X1 - X0) * PPM); plan.height = Math.ceil((Z1 - Z0) * PPM);
  let photo = false;   // true once the baked top view is the plan
  const px = (x) => (x - X0) * PPM, pz = (z) => (z - Z0) * PPM;
  const halls = [];
  function hallBoxes() {
    const bb = new THREE.Box3(); halls.length = 0;
    for (const e of streamer.bld) { const m = e.mass; if (!m) continue; m.updateWorldMatrix(true, true); bb.setFromObject(m); if (isFinite(bb.min.x) && bb.max.x - bb.min.x < 200) halls.push([bb.min.x, bb.min.z, bb.max.x, bb.max.z]); }
  }
  function drawPlan() {
    if (photo) return;
    hallBoxes();
    const g = plan.getContext("2d"), W = plan.width, H = plan.height;
    g.fillStyle = "#3b4a3a"; g.fillRect(0, 0, W, H);                                  // outside the palace
    const xo = OW.xo, zs = OW.zs, zn = OW.zn, mi = OW.moatIn, mw = OW.moatW;
    g.fillStyle = "#3d6a7d"; g.fillRect(px(-xo - mi - mw), pz(zn - mi - mw), (2 * (xo + mi + mw)) * PPM, (zs + mi + mw - (zn - mi - mw)) * PPM);   // 护城河
    g.fillStyle = "#4a4740"; g.fillRect(px(-xo - mi), pz(zn - mi), 2 * (xo + mi) * PPM, (zs + mi - (zn - mi)) * PPM);
    g.fillStyle = "#8f3a2c"; g.fillRect(px(-xo), pz(zn), 2 * xo * PPM, (zs - zn) * PPM);                     // 城墙
    g.fillStyle = "#6f675b"; g.fillRect(px(-xo + OW.t), pz(zn + OW.t), 2 * (xo - OW.t) * PPM, (zs - zn - 2 * OW.t) * PPM);   // 宫城内地面
    // 午门前 (south of the wall, the 午门 area)
    g.fillStyle = "#6f675b"; g.fillRect(px(-100), pz(zs), 200 * PPM, (80 - zs) * PPM);
    // courtyards (area boxes)
    g.strokeStyle = "rgba(240, 220, 180, 0.28)"; g.lineWidth = 1;
    for (const a of streamer.areas) { const b = a.box; if (b[2] - b[0] > 300 || /waiwei/.test(a.id)) continue; g.strokeRect(px(b[0]), pz(b[1]), (b[2] - b[0]) * PPM, (b[3] - b[1]) * PPM); }
    // 中轴线
    g.strokeStyle = "rgba(232, 201, 135, 0.55)"; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(px(0), pz(80)); g.lineTo(px(0), pz(-1010)); g.stroke(); g.setLineDash([]);
    // halls
    g.fillStyle = "#c9a54a"; g.strokeStyle = "#7a2a1e"; g.lineWidth = 1;
    for (const h of halls) { g.fillRect(px(h[0]), pz(h[1]), Math.max(1.5, (h[2] - h[0]) * PPM), Math.max(1.5, (h[3] - h[1]) * PPM)); }
    planN = halls.length;
  }
  let planN = -1, planT = 0;
  drawPlan();
  // the baked top view replaces the vector plan (same page frame, its own origin and scale)
  { const im = new Image(); im.decoding = "async";
    im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
      X0 = MAPIMG.X0; Z0 = MAPIMG.Z0; PPM = MAPIMG.PPM; plan = c; photo = true; if (!full.hidden) drawBig(); };
    im.src = MAPIMG.url;
    const hm = new Image();
    hm.onload = () => { const c = document.createElement("canvas"); c.width = hm.naturalWidth; c.height = hm.naturalHeight; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(hm, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data, d = new Uint8Array(c.width * c.height); for (let i = 0; i < d.length; i++) d[i] = px[i * 4];
      HM = { w: c.width, h: c.height, d }; };
    hm.src = MAPIMG.hurl; }
  // 2026-12-28 (Muse 内景区): 大地图换用用户提供的故宫平面示意图 (assets/bigmap-user.jpg, 图源用户提供);
  // 右上角小地图仍用烘焙俯视图. 示意图比例压缩, 玩家标记与点选前往用锚点分段线性校准 (神武门/坤宁宫/乾清宫/乾清门/
  // 保和殿/太和殿/太和门/午门, 东/西华门), 位置为近似; 图未加载时大地图回退烘焙图.
  let bigImg = null;
  { const im = new Image(); im.decoding = "async";
    im.onload = () => { bigImg = im; if (!full.hidden) drawBig(); };
    im.src = new URL("../assets/bigmap-user.jpg", import.meta.url).href; }
  const BIGX = [[-470, 0.01], [-376, 0.059], [0, 0.5], [186, 0.70], [294, 0.86], [376, 0.945], [470, 0.99]];
  const BIGZ = [[-1030, 0.005], [-952, 0.030], [-793, 0.193], [-723, 0.250], [-622, 0.337], [-529, 0.483], [-407, 0.577], [-193, 0.757], [-19, 0.910], [80, 0.970]];
  const interp = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const [a, fa] = T[i - 1], [b, fb] = T[i]; return fa + (fb - fa) * (v - a) / (b - a); } return T[T.length - 1][1]; };
  const interpInv = (T, f) => { if (f <= T[0][1]) return T[0][0]; for (let i = 1; i < T.length; i++) if (f <= T[i][1]) { const [a, fa] = T[i - 1], [b, fb] = T[i]; return a + (b - a) * (f - fa) / (fb - fa); } return T[T.length - 1][0]; };

  // labels at screen size: map(x, z) → canvas pixels; min = smallest size class shown
  function labels(g, map, dpr, min, clip) {
    g.textAlign = "center"; g.textBaseline = "middle";
    for (const [t, x, z, sc] of LABELS) {
      if (sc > min) continue;
      let [u, v] = map(x, z); if (clip && (u < 0 || v < -8 * dpr || u > clip[0] || v > clip[1])) continue;   // centre off-map: skip, no clipped fragments at the edges
      // 2026-12-29: at the spawn point (0,-46) the 太和门 label (z=-193, VIEW 300 m) lands ~2 px from the minimap's
      // top edge, clipped by the border and under the 北 marker. Nudge near-edge labels fully into view.
      if (clip && v < 13 * dpr && v > -8 * dpr) v = 13 * dpr;
      g.font = `${sc === 0 ? "bold " + 14 * dpr : sc === 1 ? "bold " + 12 * dpr : 11 * dpr}px "PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif`;
      g.lineWidth = 3 * dpr; g.strokeStyle = "rgba(20, 14, 10, 0.9)"; g.strokeText(t, u, v); g.fillStyle = sc === 0 ? "#f3d98f" : "#fbf3e3"; g.fillText(t, u, v);
    }
  }
  function marker(g, x, y, yaw, r) {
    // forward is −Z rotated by yaw: page (−sin yaw, −cos yaw) → plan (dx, dz) same sign
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    g.save(); g.translate(x, y);
    g.fillStyle = "rgba(255, 70, 50, 0.22)"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 3.2, Math.atan2(fz, fx) - 0.5, Math.atan2(fz, fx) + 0.5); g.closePath(); g.fill();
    g.fillStyle = "#ff4632"; g.strokeStyle = "#fff"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(fx * r * 1.8, fz * r * 1.8); g.lineTo(-fz * r * 0.9 - fx * r * 0.7, fx * r * 0.9 - fz * r * 0.7); g.lineTo(fz * r * 0.9 - fx * r * 0.7, -fx * r * 0.9 - fz * r * 0.7); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  // minimap view: 260 m across, centred on the player
  const VIEW = 300;
  function drawMini() {
    const dpr = Math.min(2, devicePixelRatio || 1), cw = mm.clientWidth, ch = mm.clientHeight;
    if (!cw) return;
    if (mm.width !== Math.round(cw * dpr)) { mm.width = Math.round(cw * dpr); mm.height = Math.round(ch * dpr); }
    const g = mm.getContext("2d"), W = mm.width, H = mm.height, s = W / (VIEW * PPM);
    g.fillStyle = "#2a221b"; g.fillRect(0, 0, W, H);
    const cx = px(player.pos.x), cz = pz(player.pos.z);
    g.save(); g.scale(s, s); g.translate(W / (2 * s) - cx, H / (2 * s) - cz); g.drawImage(plan, 0, 0); g.restore();
    labels(g, (x, z) => [W / 2 + (px(x) - cx) * s, H / 2 + (pz(z) - cz) * s], dpr * 0.85, 1, [W, H]);
    marker(g, W / 2, H / 2, player.yaw, 6 * dpr);
    // 北 marker in the top-right corner (was top-centre, where axis labels like 太和门 at spawn ran into it;
    // top-left is under the clock bar on phones)
    g.fillStyle = "#f3d98f"; g.font = `bold ${11 * dpr}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 3 * dpr; g.strokeStyle = "rgba(20, 14, 10, 0.9)"; g.strokeText("北", W - 11 * dpr, 11 * dpr); g.fillText("北", W - 11 * dpr, 11 * dpr);
  }
  let bigFit = null;
  function drawBig() {
    const dpr = Math.min(2, devicePixelRatio || 1), maxW = innerWidth * 0.94, maxH = innerHeight - 110;
    const src = bigImg || plan, sw = bigImg ? bigImg.naturalWidth : plan.width, sh = bigImg ? bigImg.naturalHeight : plan.height;
    const sc = Math.min(maxW / sw, maxH / sh), cw = sw * sc, ch = sh * sc;
    big.style.width = cw + "px"; big.style.height = ch + "px"; big.width = Math.round(cw * dpr); big.height = Math.round(ch * dpr);
    const g = big.getContext("2d"); g.drawImage(src, 0, 0, big.width, big.height);
    if (bigImg) {
      marker(g, interp(BIGX, player.pos.x) * big.width, interp(BIGZ, player.pos.z) * big.height, player.yaw, 7 * dpr);
    } else {
      const k = big.width / plan.width;
      labels(g, (x, z) => [px(x) * k, pz(z) * k], dpr, cw > 520 ? 2 : 1, null);
      marker(g, px(player.pos.x) * k, pz(player.pos.z) * k, player.yaw, 6 * dpr);
    }
    bigFit = { cw, ch };
  }
  let shown = !(matchMedia("(pointer: coarse)").matches && innerWidth < 380);   // very narrow phones start collapsed
  const setShown = (v) => { shown = v; mm.hidden = !v; };
  setShown(shown);
  const openFull = () => { if (planT > 0 || streamer.bld.filter((e) => e.mass).length !== planN) drawPlan(); full.hidden = false; drawBig(); };
  mm.addEventListener("click", openFull);
  wrap.querySelector("#btnMap").addEventListener("click", () => setShown(!shown));
  wrap.querySelector("#btnRescue").addEventListener("click", rescue);
  full.querySelector("#mmClose").addEventListener("click", () => (full.hidden = true));
  big.addEventListener("click", (ev) => {
    const r = big.getBoundingClientRect(), u = (ev.clientX - r.left) / r.width, v = (ev.clientY - r.top) / r.height;
    const x = bigImg ? interpInv(BIGX, u) : X0 + (u * plan.width) / PPM;
    const z = bigImg ? interpInv(BIGZ, v) : Z0 + (v * plan.height) / PPM;
    full.hidden = true; goPoint(x, z);
  });
  addEventListener("keydown", (e) => {
    if (e.target && e.target.tagName === "INPUT") return;
    if (e.code === "KeyR" && !e.repeat) rescue();
    if (e.code === "KeyM" && !e.repeat) { if (!full.hidden) full.hidden = true; else setShown(!shown); }
    if (e.code === "Escape") full.hidden = true;
  });
  addEventListener("resize", () => { if (!full.hidden) drawBig(); });

  // ------------------------------------------------------------------ per-frame: minimap, stuck hint
  let t = 0, still = 0, lastX = 0, lastZ = 0, hinted = 0;
  function tick(dt) {
    t += dt;
    if (t > 0.1) {
      if (shown) drawMini();
      if (!full.hidden) drawBig();
      const k = player.keys, pushing = k.KeyW || k.KeyA || k.KeyS || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight || Math.hypot(player.move.x, player.move.y) > 0.3;
      const moved = Math.hypot(player.pos.x - lastX, player.pos.z - lastZ); lastX = player.pos.x; lastZ = player.pos.z;
      still = pushing && moved < 0.02 ? still + t : 0;
      if (still > 3 && performance.now() - hinted > 15000) { hinted = performance.now(); toast(matchMedia("(pointer: coarse)").matches ? "走不动了？点右上角「脱困」回到最近的快速定位点" : "走不动了？按 R 或点右上角「脱困」回到最近的快速定位点"); }
      t = 0;
    }
  }
  // the plan redraws (cheaply, every 4 s at most) when new kit halls have been registered
  setInterval(() => { if (photo) return; const n = streamer.bld.filter((e) => e.mass).length; if (n !== planN) drawPlan(); }, 4000);
  return { tick, rescue, goPoint, freeSpot, safeAt, hAt, drawPlan, plan: () => plan, view: () => ({ X0, Z0, PPM, B, photo, hm: !!HM }), landing: () => lastLanding };
}
