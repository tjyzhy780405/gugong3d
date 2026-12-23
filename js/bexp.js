// hark2 实验 (2026-12-22, 分支 B-hark2-bake): 做旧烘焙 (js/bbake.js) + 渲染优化试点 — 院落遮挡剔除 + 远景简模 (HLOD), 试点 西六宫.
// Installed from an append at the end of js/main.js; patches the Streamer instance and wraps renderer.render (originals untouched).
//   split   : the 西六宫 area is one merged mesh per material over all six courts; after it builds, each mesh is cut by triangle
//             centroid into per-court pieces ("cells", same materials) + the rest (streets), so a court can be hidden as a whole.
//   occlusion (院墙高，院内看不到院外的不画): while the eye is inside a court (below its coping), a horizon is built over 720
//             azimuth bins from the court's four walls (wall top 5.5 m, est. conservative; gate openings and open sides = no
//             occluder). Any object whose world box lies outside the court and whose top stays under the horizon across its whole
//             azimuth span is skipped for that frame (all scene objects: other cells, kit halls, far massing, NPCs, other areas…).
//   HLOD    : each court also gets one vertex-coloured low mesh (walls + 琉璃门 + 影壁 + 配殿 / 后殿 / 后院配殿 as boxes with gable
//             roofs + the 正殿's own far massing) on the shared massing material. A court farther than hlodDist is drawn as that one
//             mesh (its cell, its kit 正殿 and its gate leaves hidden); with the area unloaded, all six are drawn as one merged mesh
//             instead of six separate 正殿 massing meshes (and the walls, which used to vanish, stay).
// URL: ?nobake ?noocc ?nohlod ?nosplit switch parts off (for before / after). window.__bocc / __bbake expose counters for the tests.
import { B_COURTS } from "../data/zone-b.js";
import { bakeArea, bakeEnabled, BAKE_AREAS, updateFill, preloadBake } from "./bbake.js";

const PILOT = { area: "xiliugong", side: "west" };
const WALL_TOP = 5.5;   // m: 院墙 4.8 + coping (to 5.66), taken a little low so the test stays conservative

export function installBExp({ THREE, renderer, scene, camera, streamer, world, Q, base }) {
  const on = { bake: bakeEnabled(), occ: !Q.has("noocc"), hlod: !Q.has("nohlod"), split: !Q.has("nosplit") };
  if (!on.split) on.occ = on.occ && false;   // occlusion of the pilot's own courts needs the split; other objects still could, but keep the A/B clean
  const courts = B_COURTS.filter((c) => c.side === PILOT.side);
  const st = { on, culled: 0, tested: 0, inCourt: null, hlodShown: [], bake: null, split: null, ms: 0 };
  window.__bocc = { info: () => ({ on, culled: st.culled, tested: st.tested, inCourt: st.inCourt, hlod: st.hlodShown, full: st.full, runs: st.runs, split: st.split, ms: +st.ms.toFixed(2) }) };
  window.__bbake = { info: () => st.bake };

  // ------------------------------------------------------------ area hook: bake + split when the pilot area comes in
  const ensure0 = streamer.ensureArea.bind(streamer), drop0 = streamer.dropArea.bind(streamer);
  const onArea = (a) => {
    if (!a.group || a.__bx) return; a.__bx = true;
    if (on.bake && BAKE_AREAS.includes(a.id)) {
      const gates = []; for (const c of B_COURTS) if (c.gateAt && inBox(a.box, c.gateAt[0], c.gateAt[1])) gates.push(c.gateAt);
      try { st.bake = bakeArea(a, world, { gates, base }); console.log("bbake", JSON.stringify(st.bake)); } catch (e) { console.error("bbake failed", e); }
    }
    if (a.id === PILOT.area && on.split) { st.split = splitArea(THREE, a, courts); console.log("bexp split", JSON.stringify(st.split)); }
  };
  streamer.ensureArea = function (a) { return Promise.resolve(ensure0(a)).then((r) => { onArea(a); return r; }); };
  streamer.dropArea = function (a) {
    const bk = a.bake; const r = drop0(a);
    if (a.state !== "on") { a.__bx = false; a.cells = null; if (bk) { bk.B.tex.dispose(); a.bake = null; } }
    return r;
  };
  for (const a of streamer.areas) if (a.state === "on") onArea(a);
  if (on.bake) { const pre = () => { try { preloadBake(base); } catch (e) {} }; if (window.requestIdleCallback) requestIdleCallback(pre, { timeout: 8000 }); else setTimeout(pre, 3000); } // Muse: idle preload

  // ------------------------------------------------------------ HLOD meshes (built once, cheap)
  const massMat = streamer.massMat, hl = { court: new Map(), zone: null, group: new THREE.Group() };
  hl.group.name = "bexp_hlod"; scene.add(hl.group);
  const hallEntry = (c) => streamer.bld.find((e) => e.b.id === (c.hall && c.hall.kit));
  if (on.hlod) {
    const all = [];
    for (const c of courts) {
      const g = hlodGeo(THREE, c, hallEntry(c));
      const m = new THREE.Mesh(g, massMat); m.name = "hlod_" + c.id; m.visible = false; m.castShadow = true; m.receiveShadow = true;
      hl.court.set(c.id, m); hl.group.add(m); all.push(g);
    }
    const zg = mergeColored(THREE, all); hl.zone = new THREE.Mesh(zg, massMat); hl.zone.name = "hlod_zone_west"; hl.zone.visible = false; hl.zone.castShadow = true; hl.group.add(hl.zone);
  }
  const hlodDist = { high: 150, mid: 120, low: 90 };

  // ------------------------------------------------------------ per-frame: HLOD switch, then the occlusion pass around each render
  const hidden = [], shown = [], runs = [];
  const chainVis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const r0 = renderer.render.bind(renderer);
  renderer.render = function (sc, cam) {
    if (sc !== scene) return r0(sc, cam);
    const t0 = performance.now();
    if (on.bake) updateFill(scene);   // 补光 follows the page's sun / sky (patched materials only)
    const ex = cam.position.x, ez = cam.position.z, ey = cam.position.y;
    const area = streamer.areas.find((a) => a.id === PILOT.area);
    st.hlodShown = [];
    if (on.hlod) {
      const kitHere = courts.some((c) => { const e = hallEntry(c); return e && e.group; });
      const areaOn = area && area.state === "on";
      hl.zone.visible = !areaOn && !kitHere;
      if (hl.zone.visible) { st.hlodShown.push("zone"); for (const c of courts) { const e = hallEntry(c); if (e) hideTmp(e.mass); } }
      for (const c of courts) {
        const m = hl.court.get(c.id); m.visible = false;
        if (!areaOn || !area.cells) continue;
        const d = distBox(c.box, ex, ez), far = d > (hlodDist[streamer.q.name === "高" ? "high" : streamer.q.name === "低" ? "low" : "mid"] || 120);
        if (!far) continue;
        m.visible = true; st.hlodShown.push(c.id);
        const cell = area.cells.get(c.id); if (cell) hideTmp(cell);
        const e = hallEntry(c); if (e) { if (e.group) hideTmp(e.group); hideTmp(e.mass); }
        for (const dr of area.doorsByCourt ? area.doorsByCourt.get(c.id) || [] : []) hideTmp(dr);
      }
    }
    st.culled = 0; st.tested = 0; st.inCourt = null;
    if (on.occ) {
      const c = courts.find((k) => inBox(shrink(k.box, 0.6), ex, ez));
      if (c && ey < WALL_TOP - 0.15) {
        st.inCourt = c.id;
        const hz = horizon(c, ex, ez, ey);
        const self = area && area.cells ? area.cells.get(c.id) : null;
        for (const top of scene.children) visit(top, hz, c, self, ex, ey, ez);
      }
    }
    // nothing of the pilot's cells hidden this frame → draw the merged (full) meshes instead of the cells (fewer draws on the streets)
    st.full = false; st.runs = 0;
    if (area && area.bxFulls && area.state === "on") {
      const cellHidden = hidden.some((o) => o.userData.cell !== undefined || o.name.startsWith("bcell_") || o.userData.bxCellOf);
      if (!cellHidden) {
        st.full = true;
        for (const o of area.bxCellMeshes) hideTmp(o);
        for (const o of area.bxFulls) { o.visible = true; shown.push(o); }
      } else {
        // some cells hidden: each run of neighbouring visible cells in a merged buffer is drawn as one range (its first cell's mesh with the
        // run's draw range and bounds), so hiding one court does not turn every material into 7 draws
        for (const f of area.bxFulls) {
          const Lc = f.userData.bxCells; let i = 0;
          while (i < Lc.length) {
            if (!chainVis(Lc[i].m)) { i++; continue; }
            let j = i; while (j + 1 < Lc.length && chainVis(Lc[j + 1].m)) j++;
            if (j > i) {
              const g = Lc[i].m.geometry, key = i + "-" + j, U = f.userData.bxRun || (f.userData.bxRun = {});
              if (!U[key]) { const bb = new THREE.Box3(); for (let k = i; k <= j; k++) bb.union(Lc[k].m.geometry.boundingBox); U[key] = bb.getBoundingSphere(new THREE.Sphere()); }
              runs.push([g, g.drawRange.count, g.boundingSphere]);
              g.drawRange.count = Lc[j].start + Lc[j].count - Lc[i].start; g.boundingSphere = U[key];
              for (let k = i + 1; k <= j; k++) hideTmp(Lc[k].m);
              st.runs++;
            }
            i = j + 1;
          }
        }
      }
    }
    st.ms = st.ms * 0.9 + (performance.now() - t0) * 0.1;
    try { return r0(sc, cam); } finally { for (const o of hidden) o.visible = true; hidden.length = 0; for (const o of shown) o.visible = false; shown.length = 0; for (const [g, c, bs] of runs) { g.drawRange.count = c; g.boundingSphere = bs; } runs.length = 0; }
  };
  function hideTmp(o) { if (o && o.visible) { o.visible = false; hidden.push(o); } }

  // ------------------------------------------------------------ occlusion helpers
  const BINS = 720, hzBuf = new Float32Array(BINS), _b = new THREE.Box3();
  function horizon(c, ex, ez, ey) {
    const [x0, z0, x1, z1] = c.box, T = 0.5, gaps = [];
    if (c.gateAt) gaps.push(["S", c.gateAt[0], 1.6]);   // opening 2.3 m (+ margin)
    for (const sd of c.open) gaps.push([sd, null, 1e9]);
    const ix0 = x0 + T, ix1 = x1 - T, iz0 = z0 + T, iz1 = z1 - T, dh = WALL_TOP - ey;
    for (let i = 0; i < BINS; i++) {
      const th = ((i + 0.5) / BINS) * Math.PI * 2, dx = Math.sin(th), dz = -Math.cos(th);
      let t = 1e9, side = null;
      if (dx > 1e-6) { const tt = (ix1 - ex) / dx; if (tt < t) { t = tt; side = "E"; } } else if (dx < -1e-6) { const tt = (ix0 - ex) / dx; if (tt < t) { t = tt; side = "W"; } }
      if (dz > 1e-6) { const tt = (iz1 - ez) / dz; if (tt < t) { t = tt; side = "S"; } } else if (dz < -1e-6) { const tt = (iz0 - ez) / dz; if (tt < t) { t = tt; side = "N"; } }
      const hx = ex + dx * t, hzz = ez + dz * t;
      let open = false;
      for (const [sd, at, w] of gaps) if (sd === side && (at == null || Math.abs((sd === "S" || sd === "N" ? hx : hzz) - at) < w)) open = true;
      hzBuf[i] = open ? -1e9 : dh / Math.max(t, 0.3);
    }
    return hzBuf;
  }
  // true = hidden behind the walls for this eye
  function occluded(b, hz, c, ex, ey, ez) {
    const [x0, z0, x1, z1] = c.box;
    if (b.max.x > x0 - 0.2 && b.min.x < x1 + 0.2 && b.max.z > z0 - 0.2 && b.min.z < z1 + 0.2) return false;   // touches the court
    const dmin = Math.hypot(Math.max(b.min.x - ex, 0, ex - b.max.x), Math.max(b.min.z - ez, 0, ez - b.max.z));
    if (dmin < 0.5) return false;
    const tmax = (b.max.y - ey) / dmin;
    const tc = Math.atan2((b.min.x + b.max.x) / 2 - ex, -((b.min.z + b.max.z) / 2 - ez));
    let lo = 0, hi = 0;
    for (const [x, z] of [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.max.z]]) {
      let a = Math.atan2(x - ex, -(z - ez)) - tc; a = Math.atan2(Math.sin(a), Math.cos(a)); if (a < lo) lo = a; if (a > hi) hi = a;
    }
    if (hi - lo > Math.PI * 0.95) return false;
    const i0 = Math.floor(((tc + lo) / (Math.PI * 2)) * BINS) - 1, i1 = Math.ceil(((tc + hi) / (Math.PI * 2)) * BINS) + 1;
    for (let i = i0; i <= i1; i++) { const h = hz[((i % BINS) + BINS) % BINS]; if (!(tmax < h - 0.004)) return false; }
    return true;
  }
  function boxOf(o) {
    const u = o.userData;
    const dyn = o.isSkinnedMesh;
    if (!dyn && u.__bxBox && u.__bxN === o.children.length && u.__bxV === o.matrixWorld.elements[12] + o.matrixWorld.elements[14]) return u.__bxBox;
    o.updateWorldMatrix(true, false);
    const b = (u.__bxBox || (u.__bxBox = new THREE.Box3()));
    if (o.isSkinnedMesh) { const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); b.min.set(p.x - 1.5, p.y - 0.5, p.z - 1.5); b.max.set(p.x + 1.5, p.y + 3, p.z + 1.5); }
    else b.setFromObject(o, false);
    if (o.isInstancedMesh && u.bs) { const s = u.bs.clone().applyMatrix4(o.matrixWorld); s.getBoundingBox(b); }
    u.__bxN = o.children.length; u.__bxV = o.matrixWorld.elements[12] + o.matrixWorld.elements[14];
    return b;
  }
  function isDyn(o) {
    const u = o.userData; if (u.__bxDynK === o.children.length) return u.__bxDyn;
    let d = false; o.traverse((k) => { if (k.isSkinnedMesh || /npc|fig|bdoor|roomdoor/i.test(k.name)) d = true; });
    u.__bxDyn = d; u.__bxDynK = o.children.length; return d;
  }
  function visit(o, hz, c, self, ex, ey, ez) {
    if (!o.visible || o === self || o.isLight || o.isCamera) return;
    if (o.name === "sky" || o === camera) return;
    const isLeaf = o.isMesh || o.isPoints || o.isLine || o.isSprite;
    if (!isLeaf && !o.children.length) return;
    // never cull what opted out of frustum culling (camera-following rain / snow) or an InstancedMesh without instance bounds
    // (r147's Box3.setFromObject only sees its base geometry at the origin — the 配殿 room-door leaves b_roomdoor_* were dropped)
    if (o.frustumCulled === false || (o.isInstancedMesh && !o.userData.bs)) return;
    if (!isLeaf && isDyn(o)) { for (const k of o.children) visit(k, hz, c, self, ex, ey, ez); return; }   // moving children (NPCs): test each
    const b = boxOf(o);
    if (b.isEmpty() || !isFinite(b.min.x) || b.max.x - b.min.x > 400) { for (const k of o.children) visit(k, hz, c, self, ex, ey, ez); return; }
    st.tested++;
    if (occluded(b, hz, c, ex, ey, ez)) { hideTmp(o); st.culled++; return; }
    if (!isLeaf || o.children.length) for (const k of o.children) visit(k, hz, c, self, ex, ey, ez);
  }
}

const inBox = (b, x, z) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3];
const shrink = (b, d) => [b[0] + d, b[1] + d, b[2] - d, b[3] - d];
const distBox = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

// ---------------------------------------------------------------- split the pilot area's merged meshes into per-court cells
function splitArea(THREE, a, courts) {
  const t0 = performance.now(), g = a.group, cells = new Map(), pad = 1.4;
  const boxes = courts.map((c) => [c.id, [c.box[0] - pad, c.box[1] - pad, c.box[2] + pad, c.box[3] + pad]]);
  const cellOf = (x, z) => { for (const [id, b] of boxes) if (inBox(b, x, z)) return id; return "rest"; };
  const mk = (id) => { if (!cells.has(id)) { const cg = new THREE.Group(); cg.name = "bcell_" + id; cg.userData.cell = id; cells.set(id, cg); g.add(cg); } return cells.get(id); };
  let before = 0, after = 0;
  const work = [];
  g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position && !o.geometry.index && o.geometry.attributes.position.count >= 3 && (o.parent === g || o.parent === g.userData.near)) work.push(o); });
  // 2026-12-22 v2: the cells share the merged mesh's vertex buffers. Each merged mesh's triangles are re-ordered by cell (one buffer, same
  // GPU memory as before) and stays as the "full" mesh; every cell is a mesh on a geometry that shares those attributes with its own
  // draw range and bounds. A frame where no cell is hidden draws the full meshes (as many draws as before the split); a frame that hides
  // cells (occlusion / HLOD) draws the remaining cells instead.
  const fulls = [], cellMeshes = [];
  for (const o of work) {
    before++;
    const G = o.geometry, A = G.attributes, n = A.position.count / 3;
    const ids = new Array(n), order = [];
    const P = A.position.array;
    for (let t = 0; t < n; t++) { const k = t * 9; ids[t] = cellOf((P[k] + P[k + 3] + P[k + 6]) / 3, (P[k + 2] + P[k + 5] + P[k + 8]) / 3); }
    const keys = [...new Set(ids)];
    if (keys.length <= 1) { if (o.parent === g) mk(keys[0]).add(o); continue; }
    for (const id of keys) for (let t = 0; t < n; t++) if (ids[t] === id) order.push(t);
    const ng = new THREE.BufferGeometry();
    for (const nm of Object.keys(A)) {
      const src = A[nm].array, w = A[nm].itemSize * 3, dst = new src.constructor(src.length);
      order.forEach((t, i) => dst.set(src.subarray(t * w, t * w + w), i * w));
      ng.setAttribute(nm, new THREE.BufferAttribute(dst, A[nm].itemSize, A[nm].normalized));
    }
    ng.computeBoundingSphere(); ng.computeBoundingBox();
    o.geometry = ng; G.dispose(); o.userData.bxFull = true; o.visible = false; fulls.push(o);
    const near = o.parent !== g; let start = 0; o.userData.bxCells = [];
    for (const id of keys) {
      let cnt = 0; for (let t = 0; t < n; t++) if (ids[t] === id) cnt++;
      const cg = new THREE.BufferGeometry(); for (const nm of Object.keys(ng.attributes)) cg.setAttribute(nm, ng.attributes[nm]);
      cg.setDrawRange(start * 3, cnt * 3);
      const bb = new THREE.Box3(), v = new THREE.Vector3(), pa = ng.attributes.position;
      for (let i = start * 3; i < (start + cnt) * 3; i++) bb.expandByPoint(v.fromBufferAttribute(pa, i));
      cg.boundingBox = bb; cg.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(cg, o.material); m.name = o.name + "@" + id; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.userData.bxCellOf = o;
      if (near) { m.userData.cell = id; o.parent.add(m); } else mk(id).add(m);
      cellMeshes.push(m); o.userData.bxCells.push({ m, start: start * 3, count: cnt * 3 }); after++; start += cnt;
    }
  }
  a.bxFulls = fulls; a.bxCellMeshes = cellMeshes;
  // gate leaves (bdoor groups) by position, so HLOD can hide a far court's leaves
  const doors = new Map();
  for (const k of g.children) if (k.name === "bdoor" && k.userData.bdoor) { const d = k.userData.bdoor, id = cellOf(d.cx, d.cz); if (!doors.has(id)) doors.set(id, []); doors.get(id).push(k); }
  a.cells = cells; a.doorsByCourt = doors;
  return { meshesBefore: before, meshesAfter: after, cells: [...cells.keys()], ms: Math.round(performance.now() - t0) };
}

// ---------------------------------------------------------------- HLOD geometry (vertex colours, page coordinates)
const COL = { wall: 0x8a2418, foot: 0x77746e, roof: 0x9a6a22, base: 0xc9c4b8, dark: 0x2a1d16 };
function hlodGeo(THREE, c, hall) {
  const pos = [], col = [], C = {}; for (const k in COL) C[k] = new THREE.Color(COL[k]).convertSRGBToLinear();
  const push = (g, mt, cc) => { g = g.index ? g.toNonIndexed() : g; if (mt) g.applyMatrix4(mt); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(cc.r, cc.g, cc.b); } };
  const box = (x0, y0, z0, x1, y1, z1, cc, mt) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); push(g, mt, cc); };
  const prism = (hx, hz, y0, rise, cc, mt, over) => {   // two-slope roof along local x
    const o = over || 0.6, A = [-hx - o, y0, hz + o], B = [hx + o, y0, hz + o], Cc = [hx + o, y0, -hz - o], D = [-hx - o, y0, -hz - o], R1 = [-hx - o, y0 + rise, 0], R2 = [hx + o, y0 + rise, 0];
    const v = [...A, ...B, ...R2, ...A, ...R2, ...R1, ...Cc, ...D, ...R1, ...Cc, ...R1, ...R2, ...D, ...A, ...R1, ...B, ...Cc, ...R2];
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); push(g, mt, cc);
  };
  const M = (x, z, rot) => { const m = new THREE.Matrix4().makeRotationY(rot || 0); m.setPosition(x, 0, z); return m; };
  // walls (ring on the box edge, t = 1 m); the gate gap is filled by the gate block
  const [x0, z0, x1, z1] = c.box, T = 0.5, H = 4.8;
  const ring = [[x0 - T, z0 - T, x1 + T, z0 + T, "N"], [x0 - T, z1 - T, x1 + T, z1 + T, "S"], [x0 - T, z0, x0 + T, z1, "W"], [x1 - T, z0, x1 + T, z1, "E"]];
  for (const [a0, b0, a1, b1, sd] of ring) {
    if (c.open.includes(sd)) continue;
    box(a0, 0, b0, a1, 1.1, b1, C.foot); box(a0, 1.1, b0, a1, H, b1, C.wall);
    const ax = a1 - a0 > b1 - b0; prism(ax ? (a1 - a0) / 2 : (b1 - b0) / 2, 0.5, H, 0.75, C.roof, M((a0 + a1) / 2, (b0 + b1) / 2, ax ? 0 : Math.PI / 2), 0.25);
  }
  if (c.gate) { const [gx, gz] = c.gateAt; box(gx - 2.7, 0, gz - 1.05, gx + 2.7, 4.4, gz + 1.05, C.wall); box(gx - 1.15, 0, gz - 1.06, gx + 1.15, 3.2, gz + 1.06, C.dark); prism(2.7, 1.05, 4.3, 1.2, C.roof, M(gx, gz, 0), 0.7);
    box(c.yingbi.x - 2.4, 0, c.yingbi.z - 0.3, c.yingbi.x + 2.4, 3.3, c.yingbi.z + 0.3, C.wall); }
  const hallB = (d, colH, taiH) => {   // 硬山 hall: 台明 + body + roof
    const L = d.bays.reduce((s, v) => s + v, 0), hx = L / 2 + 0.9, hz = d.depth / 2, mt = M(d.x, d.z, d.rot), yB = taiH + colH + 0.75;
    box(-hx - 0.4, 0, -hz - 0.9, hx + 0.4, taiH, hz + 0.9, C.base, mt); box(-hx, taiH, -hz, hx, yB, hz, C.wall, mt);
    prism(hx, hz, yB, hz * 0.62 * 1.2, C.roof, mt, 1.0);
  };
  for (const d of c.pei) hallB(d, 3.6, 0.45);
  for (const d of c.wings) hallB(d, 3.2, 0.4);
  if (c.hou) hallB(c.hou, 4.0, 0.5);
  if (hall && hall.mass) {   // the 正殿: its own far massing (vertex colours) placed like the massing mesh
    hall.mass.updateMatrix(); const g = hall.mass.geometry.clone().applyMatrix4(hall.mass.matrix), p = g.attributes.position, cc = g.attributes.color;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(cc.getX(i), cc.getY(i), cc.getZ(i)); }
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
function mergeColored(THREE, gs) {
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { p.set(g.attributes.position.array, o * 3); nn.set(g.attributes.normal.array, o * 3); c.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.BufferAttribute(p, 3)); m.setAttribute("normal", new THREE.BufferAttribute(nn, 3)); m.setAttribute("color", new THREE.BufferAttribute(c, 3));
  m.computeBoundingSphere(); return m;
}
