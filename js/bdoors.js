// B 区 (hark2, 第七轮 2026-12-18): 宫门 / 院门 open on approach, the same rule as the kit gates in world.js (open within 8 m of the door
// plane and 2.5 m past the opening, close beyond 12 m / 6 m; 1.6 s swing, eased; colliders only when fully closed or fully open).
// Leaves are separate meshes (so they can turn) built here; the B gate builders (binner.js, bcourt.js) call liulimenAuto / hallLeaves.
// The Streamer is patched like js/zones.js and js/bhooks.js (wraps ensureArea / dropArea / update; originals untouched).
// Closing never pinches: a door only closes once the player is ≥ 12 m from its plane, far outside the leaf sweep (leaf ≤ 1.9 m).

import { placeBoxes } from "./parts.js";   // NPC 二期: kit door boxes after an NPC opens a kit door
const LT = 0.09;   // leaf thickness
// 随墙琉璃门 (KIT.liulimen) with its built-in leaves left out and animated leaves added. Same call as KIT.liulimen, plus A (area record).
export function liulimenAuto(KIT, K, cols, p, A) {
  const M = KIT.bMaterials(K), ow = (p.open && p.open.w) || 2.3, oh = (p.open && p.open.h) || 3.2;
  const add = K.addGeo, tmp = [];
  K.addGeo = function (m, g) {   // drop the static leaves (lacquer slabs 0.09 m thick) and their 门钉 (gilt)
    if (m === M.gilt) return;
    if (m === M.lacquer) { g.computeBoundingBox(); const b = g.boundingBox; if (b.max.z - b.min.z < 0.1 && b.max.y - b.min.y > 2) return; }
    return add.apply(this, arguments);
  };
  try { KIT.liulimen(K, Object.assign({}, p, { leaves: "closed" }), tmp); } finally { K.addGeo = add; }
  // drop the closed-leaf colliders (|local z| ≤ LT across the opening); keep the rest
  const D = door(K.THREE, M, p, ow, oh, 0.16);
  const halves = [-1, 1].map((sx) => aabb(p, sx < 0 ? -ow / 2 : 0, 0, -LT, sx < 0 ? 0 : ow / 2, oh, LT));
  const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 2e-3);
  for (const c of tmp) if (!halves.some((h) => same(h, c))) cols.push(c);
  (A.extra = A.extra || []).push(D.obj);
  // 2026-12-24: 抱鼓石 pair + raised 门槛 + 门簪 on the lintel (real 宫门 dressings; colliders for the stones only,
  // threshold stays step-over low). Plaques untouched.
  { const THREE = K.THREE, rot = p.rot || 0, c = Math.cos(rot), sn = Math.sin(rot);
    const grp = new THREE.Group(); grp.name = "bgate_dress"; grp.position.set(p.x || 0, p.y || 0, p.z || 0); grp.rotation.y = rot;
    const addB = (m, x, y, z, w2, h2, d2) => { const g = new THREE.BoxGeometry(w2, h2, d2); g.translate(x, y, z); const mm = new THREE.Mesh(g, m); mm.castShadow = true; mm.receiveShadow = true; grp.add(mm); };
    for (const sx of [-1, 1]) {   // 抱鼓石: drum on a plinth, outside face
      addB(M.marble, sx * (ow / 2 + 0.48), 0.14, 1.18, 0.52, 0.28, 0.72);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.34, 18), M.marble);
      drum.rotation.z = Math.PI / 2; drum.position.set(sx * (ow / 2 + 0.48), 0.58, 1.18); drum.castShadow = true; grp.add(drum);
      addB(M.marble, sx * (ow / 2 + 0.48), 0.92, 1.18, 0.4, 0.14, 0.5);
      cols.push(aabb(p, sx * (ow / 2 + 0.48) - 0.28, 0, 0.82, sx * (ow / 2 + 0.48) + 0.28, 1.0, 1.54));   // 2026-12-24: stones pushed outward, proud of the gate face
    }
    addB(M.lacquerD || M.lacquer, 0, 0.09, 0, ow + 0.1, 0.18, 0.34);            // 门槛
    for (const fx of [-0.36, -0.12, 0.12, 0.36]) {                              // 门簪 (gilt, on lintel face)
      const z2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.16, 10), M.gilt);
      z2.rotation.x = Math.PI / 2; z2.position.set(fx * ow, oh + 0.32, 1.02); grp.add(z2);
    }
    (A.extra = A.extra || []).push(grp); }
}
// leaves only, for a 门殿 (through hall): a pair on the hall's centre line in the middle bay. p: x, z, rot, y (floor), w (opening), h
export function hallLeaves(KIT, K, p, A) {
  const M = KIT.bMaterials(K), D = door(K.THREE, M, p, p.w, p.h, 0);
  (A.extra = A.extra || []).push(D.obj);
}

function aabb(p, x0, y0, z0, x1, y1, z1) {
  const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), xs = [], zs = [];
  for (const x of [x0, x1]) for (const z of [z0, z1]) { xs.push((p.x || 0) + x * c + z * s); zs.push((p.z || 0) - x * s + z * c); }
  return [Math.min(...xs), (p.y || 0) + y0, Math.min(...zs), Math.max(...xs), (p.y || 0) + y1, Math.max(...zs)].map((v) => +v.toFixed(4));
}
// one door: two leaves hinged at the jambs (local x = ±w/2, z = 0), swinging inward (local −z) like the static "open" leaves did
function door(THREE, M, p, w, h, sill) {
  const lw = w / 2, lh = h - sill - 0.05, rot = p.rot || 0, y0 = (p.y || 0) + sill;
  // 2026-12-24 fix (琼苑西门/卡墙小门): hinge inset from the jamb by half the leaf thickness + clearance,
  // so an open leaf lies clear of the pier/wall instead of half-buried in it; leaf shortened by the inset
  // so the meeting edges still meet at the centre and the door closes flush.
  const hi = LT / 2 + 0.03, leafW = lw - hi;
  const obj = new THREE.Group(); obj.name = "bdoor";
  const leafG = new THREE.BoxGeometry(leafW - 0.01, lh, LT);
  const studs = [], sg = new THREE.SphereGeometry(0.045, 5, 3);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { const g = sg.clone(); g.translate(-leafW / 2 + 0.12 + c * ((leafW - 0.24) / 4), -lh / 2 + 0.4 + r * ((lh - 0.8) / 6), LT / 2 + 0.02); studs.push(g); }
  const studG = mergeGeos(THREE, studs); studs.forEach((g) => g.dispose()); sg.dispose();
  const leaves = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(), c = Math.cos(rot), s = Math.sin(rot), hx = sx * (lw - hi);
    piv.position.set((p.x || 0) + hx * c, y0, (p.z || 0) - hx * s); piv.rotation.y = rot;
    const body = new THREE.Group(); body.position.set(-sx * leafW / 2, lh / 2, 0);   // leaf centre, from the hinge toward the middle
    const m1 = new THREE.Mesh(leafG, M.lacquer), m2 = new THREE.Mesh(studG, M.gilt);
    m1.castShadow = true; m1.receiveShadow = true; body.add(m1, m2);
    // 2026-12-24 院门形制 (real Forbidden City 板门, parametric): 边梃/抹头 frame proud of both faces,
    // 穿带 braces on the back, 铺首衔环 by the meeting stile. Same hinge/collider/open-close logic.
    const fm = M.lacquerD || M.lacquer, rail = (x, y, w2, h2, z) => { const g = new THREE.BoxGeometry(w2, h2, 0.035); g.translate(x, y, z); return g; };
    const fr = [];
    for (const f of [1, -1]) { const z = f * (LT / 2 + 0.012);
      fr.push(rail(-leafW / 2 + 0.07, 0, 0.14, lh - 0.06, z), rail(leafW / 2 - 0.07, 0, 0.14, lh - 0.06, z));
      for (const yy of [lh / 2 - 0.16, lh * 0.18, -lh * 0.18, -lh / 2 + 0.2]) fr.push(rail(0, yy, leafW - 0.04, 0.17, z)); }
    for (const yy of [lh * 0.32, 0, -lh * 0.32]) fr.push(rail(0, yy, leafW - 0.1, 0.13, -(LT / 2 + 0.05)));   // 穿带 (back)
    const frG = mergeGeos(THREE, fr); fr.forEach((g) => g.dispose());
    const m3 = new THREE.Mesh(frG, fm); m3.castShadow = true; m3.receiveShadow = true; body.add(m3);
    // 铺首衔环: gilt boss + hanging ring near the meeting stile. Body centre is -sx*lw/2 from hinge, so the
    // meeting edge is local -sx*(lw/2); boss/ring sit just inside it (2026-12-24 fix: leaves were mirrored).
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 12), M.gilt);
    boss.rotation.x = Math.PI / 2; boss.position.set(-sx * (leafW / 2 - 0.24), lh * 0.06, LT / 2 + 0.045);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 20), M.gilt);
    ring.position.set(-sx * (leafW / 2 - 0.24), lh * 0.06 - 0.13, LT / 2 + 0.075);
    body.add(boss, ring);
    piv.add(body); obj.add(piv);
    leaves.push({ piv, sx });
  }
  const P = Object.assign({}, p, { y: y0 });
  const closedBoxes = [aabb(P, -w / 2, 0, -0.1, w / 2, lh, 0.1)];
  const openBoxes = [-1, 1].map((sx) => aabb(P, sx * lw - 0.06, 0, -lw - 0.06, sx * lw + 0.06, lh, 0.06));
  const c = Math.cos(rot), s = Math.sin(rot);
  obj.userData.bdoor = { leaves, rot, cx: p.x || 0, cz: p.z || 0, w: [s, c], u: [c, -s], half: lw, y0, p: 0, open: false, closedBoxes, openBoxes };
  return { obj, closedBoxes: closedBoxes.concat(), openBoxes };
}
function mergeGeos(THREE, gs) {
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = []; let o = 0;
  for (const g of gs) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.index) for (const i of g.index.array) idx.push(i + o); else for (let i = 0; i < g.attributes.position.count; i++) idx.push(i + o);
    o += g.attributes.position.count;
  }
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.BufferAttribute(pos, 3)); m.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); m.setIndex(idx);
  return m;
}


// ------------------------------------------------------------------------------------------------ 第七轮补: 房门 (KIT.yingshanHall)
// 配殿 / 后殿 / 厢房 / 值房 etc. (KIT.yingshanHall, closed box inside) made walkable: the dark interior filler and its collider are left out,
// a 天花 goes over the room, the back wall / 槛墙 bays / door jambs get their own colliders, and each "door" bay (隔扇, the 明间 by default)
// gets two opening leaves. 槛窗 / 槛墙 bays are not doors and are not touched. 穿堂 halls (p.through) keep their open passage.
// Leaves of one area are two InstancedMeshes (frame + 棂心), so a court with a dozen rooms costs two draw calls.
export function yingshanEnter(KIT, K, cols, p, A) {
  if (p.through) return KIT.yingshanHall(K, p, cols);
  const M = KIT.bMaterials(K), THREE = K.THREE;
  const bays = p.bays || [3.4, 3.4, 3.4], L = bays.reduce((a, c) => a + c, 0), hx = L / 2;
  const D = p.depth || 6.6, hz = D / 2, colH = p.colH || 3.8, lang = p.lang != null ? p.lang : 1.5, taiH = p.taiH != null ? p.taiH : 0.45, wt = p.wallT || 0.9;
  const nb = bays.length, mid = Math.floor(nb / 2), front = p.front || bays.map((_, i) => (i === mid ? "door" : "window"));
  const AX = [-hx]; for (const b of bays) AX.push(AX[AX.length - 1] + b);
  const y0 = taiH, yB = y0 + colH, zf = hz - lang, top = yB - 0.5;
  const doorBays = []; for (let i = 0; i < nb; i++) if (front[i] === "door") doorBays.push(i);
  const add = K.addGeo, tmp = [];
  K.addGeo = function (m, g) {
    if (m === M.dark) return;   // the closed interior filler
    if (m === M.sanjiao || m === M.lacquer) {
      g.computeBoundingBox(); const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2;
      for (let i = 0; i < nb; i++) {
        const xc = (AX[i] + AX[i + 1]) / 2;
        if (Math.abs(cx - xc) > 0.05) continue;
        if (m === M.sanjiao && Math.abs(b.min.z - (zf + 0.05)) < 0.02) return;                              // fixed door/window panel (leaves below)
        if (front[i] === "door" && m === M.lacquer && b.max.x - b.min.x < 0.12 && b.max.y - b.min.y > 1.5 && Math.abs(b.min.z - (zf - 0.06)) < 0.02) return;   // 中缝 post
      }
    }
    return add.apply(this, arguments);
  };
  try { KIT.yingshanHall(K, p, tmp); } finally { K.addGeo = add; }
  const inner = aabb(p, -hx - wt, y0, -hz - wt * 0.5, hx + wt, yB + 2, zf + 0.15);
  const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 2e-3);
  for (const c of tmp) if (!same(c, inner)) cols.push(c);
  cols.push(aabb(p, -hx - wt, y0, -hz - wt / 2, hx + wt, yB + 2, -hz + wt / 2));   // back wall
  for (let i = 0; i < nb; i++) {
    if (front[i] !== "door") cols.push(aabb(p, AX[i], y0, zf - 0.3, AX[i + 1], yB + 2, zf + 0.15));   // 槛墙 + 槛窗 bay
    else { cols.push(aabb(p, AX[i], y0, zf - 0.3, AX[i] + 0.34, yB + 2, zf + 0.15)); cols.push(aabb(p, AX[i + 1] - 0.34, y0, zf - 0.3, AX[i + 1], yB + 2, zf + 0.15)); }
  }
  // 天花 over the room (it was hidden by the filler)
  const mt = new THREE.Matrix4().makeRotationY(p.rot || 0); mt.setPosition(p.x || 0, p.y || 0, p.z || 0);
  { const g = new THREE.BoxGeometry(L, 0.06, zf + hz - wt / 2); g.translate(0, yB + 0.45, (zf + (-hz + wt / 2)) / 2); add.call(K, M.soffit || M.board, g, mt, false, K.boxUV(2.0)); g.dispose(); }
  // leaves
  const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), toW = (x, z) => [(p.x || 0) + x * c + z * s, (p.z || 0) - x * s + z * c];
  for (const i of doorBays) {
    const x0 = AX[i] + 0.34, x1 = AX[i + 1] - 0.34, w = x1 - x0, xc = (x0 + x1) / 2, [cx, cz] = toW(xc, zf);
    // 2026-12-24: 门槛石 under each 辅房 door bay (step-over low, no collider change)
    { const g = new THREE.BoxGeometry(w + 0.15, 0.13, 0.42); g.translate(xc, y0 + 0.065, zf);
      add.call(K, M.marble, g, mt, false, K.boxUV ? K.boxUV(1.0) : undefined); g.dispose(); }
    instDoor(THREE, A, M, { x: cx, z: cz, rot: p.rot || 0, y: (p.y || 0) + y0 }, w, top - 0.1 - y0);
  }
  // 2026-12-28 窗扇可开: 槛窗 bay 槛墙以上两扇棂心窗, 走近开启 (同门扇实例化)
  for (let i = 0; i < nb; i++) {
    if (front[i] === "door") continue;
    const x0 = AX[i] + 0.34, x1 = AX[i + 1] - 0.34, w = x1 - x0, xc = (x0 + x1) / 2, [cx, cz] = toW(xc, zf);
    const yb = y0 + 0.97;
    if (w > 0.8 && top - 0.1 - yb > 0.6) instDoor(THREE, A, M, { x: cx, z: cz, rot: p.rot || 0, y: (p.y || 0) + yb }, w, top - 0.1 - yb);
  }
}
function instDoor(THREE, A, M, P, w, lh) {
  const lw = w / 2, rot = P.rot, c = Math.cos(rot), s = Math.sin(rot);
  const B = A.__bLeaves || (A.__bLeaves = { THREE, M, doors: [] });
  const leaves = [-1, 1].map((sx) => ({ sx, hinge: [P.x + sx * (lw - 0.075) * c, P.y, P.z - sx * (lw - 0.075) * s] }));   // hinge inset: open leaf clears the jamb (2026-12-24)
  const rec = { leaves, rot, cx: P.x, cz: P.z, w: [s, c], u: [c, -s], half: lw, y0: P.y, p: 0, open: false, lw, lh, inst: true,
    closedBoxes: [aabb(P, -w / 2, 0, -0.1, w / 2, lh, 0.1)], openBoxes: [-1, 1].map((sx) => aabb(P, sx * lw - 0.06, 0, -lw - 0.06, sx * lw + 0.06, lh, 0.06)) };
  B.doors.push(rec);
}
// call before finish(A): turns the area's room leaves into two InstancedMeshes and parks the door records on them
export function flushLeaves(A) {
  const B = A.__bLeaves; if (!B || !B.doors.length) return;
  const { THREE, M } = B, n = B.doors.length * 2;
  const box = new THREE.BoxGeometry(1, 1, 1), pl = new THREE.PlaneGeometry(1, 1);
  const uv = pl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.4, uv.getY(i) * 5.0);
  const im1 = new THREE.InstancedMesh(box, M.lacquer, n), im2 = new THREE.InstancedMesh(pl, M.sanjiao, n * 2);
  // 2026-12-24 辅房格扇门形制 (real 配殿/后殿/耳房 door): upper 棂心, lower 裙板, 绦环板/抹头/边梃 rails
  // (im3, dark lacquer boxes), 拉环 + boss by the meeting stile (im4 torus / im5 box, gilt). Still instanced:
  // five draw calls per area however many rooms. Hinge/collider/open-close logic unchanged.
  const im3 = new THREE.InstancedMesh(box, M.lacquerD || M.lacquer, n * 6);
  const im4 = new THREE.InstancedMesh(new THREE.TorusGeometry(0.07, 0.014, 8, 20), M.gilt, n);
  const im5 = new THREE.InstancedMesh(box, M.gilt, n);
  im1.name = "b_roomdoor_frame"; im2.name = "b_roomdoor_ling"; im3.name = "b_roomdoor_skirt"; im4.name = "b_roomdoor_ring"; im5.name = "b_roomdoor_boss";
  for (const im of [im1, im2, im3, im4, im5]) { im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; }
  let k = 0;
  for (const d of B.doors) { for (const L of d.leaves) L.idx = k++; d.im = [im1, im2, im3, im4, im5]; d.M4 = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()]; poseInst(d, 0); }
  const holder = new THREE.Group(); holder.name = "b_roomdoors"; holder.add(im1, im2, im3, im4, im5);
  holder.userData.bdoorList = B.doors;
  (A.extra = A.extra || []).push(holder);
  A.__bLeaves = null;
}
function poseInst(d, ang) {
  const [im1, im2, im3, im4, im5] = d.im, [R, T, S] = d.M4, lw = d.lw, lh = d.lh;
  for (const L of d.leaves) {
    const sx = L.sx, leafW = lw - 0.075, cx = -sx * leafW / 2;   // leaf centre x from hinge (inset hinge, 2026-12-24)
    const put = (im, idx, x, y, z, w2, h2, d2) => {
      R.makeRotationY(d.rot - sx * ang).setPosition(L.hinge[0], L.hinge[1], L.hinge[2]);
      T.makeTranslation(x, y, z); S.makeScale(w2, h2, d2); R.multiply(T).multiply(S); im.setMatrixAt(idx, R);
    };
    put(im1, L.idx, cx, lh / 2, 0, leafW - 0.01, lh, LT);                                   // leaf body
    for (const f of [0, 1])                                                              // 棂心: upper lattice only
      put(im2, L.idx * 2 + f, cx, lh * 0.69, f ? -(LT / 2 + 0.006) : LT / 2 + 0.006, leafW - 0.24, lh * 0.54, 1);
    const b6 = L.idx * 6;
    put(im3, b6, cx, lh * 0.165, 0, leafW - 0.18, lh * 0.27, LT + 0.035);                  // 裙板 (solid lower panel)
    put(im3, b6 + 1, cx, lh - 0.1, 0, leafW - 0.02, 0.2, LT + 0.04);                       // 上抹头
    put(im3, b6 + 2, cx, lh * 0.365, 0, leafW - 0.02, 0.17, LT + 0.04);                    // 绦环板
    put(im3, b6 + 3, cx, 0.13, 0, leafW - 0.02, 0.26, LT + 0.04);                          // 下抹头
    put(im3, b6 + 4, -sx * 0.075, lh / 2, 0, 0.15, lh - 0.04, LT + 0.04);               // 边梃 (hinge side)
    put(im3, b6 + 5, -sx * (leafW - 0.075), lh / 2, 0, 0.15, lh - 0.04, LT + 0.04);        // 边梃 (meeting side)
    const rx = -sx * (leafW - 0.3);                                                         // 拉环 by meeting stile
    put(im5, L.idx, rx, lh * 0.46, LT / 2 + 0.03, 0.13, 0.13, 0.04);                    // boss plate
    put(im4, L.idx, rx, lh * 0.46 - 0.1, LT / 2 + 0.06, 1, 1, 1);                       // hanging ring
  }
  for (const im of d.im) im.instanceMatrix.needsUpdate = true;
}

export function installBDoors(Streamer) {
  const P = Streamer.prototype;
  if (P.__bDoors) return; P.__bDoors = true;
  const ensureArea = P.ensureArea, dropArea = P.dropArea, update = P.update;
  P.ensureArea = function (a) {
    return Promise.resolve(ensureArea.apply(this, arguments)).then((r) => {
      if (a.group) {
        const list = []; a.group.traverse((o) => { if (o.userData && o.userData.bdoor) list.push(o.userData.bdoor); if (o.userData && o.userData.bdoorList) list.push(...o.userData.bdoorList); });
        if (list.length) { (this.bDoors = this.bDoors || new Map()).set(a.id, list); this.bDoorsDirty = true; }
      }
      return r;
    });
  };
  // 2026-12-19 fix (景和门 stayed shut): the 中轴线 areas are resident — js/zones.js refuses to drop them — but this wrapper used to
  // forget their doors first, so after one unload attempt the 后三宫庑门 etc. never opened again. Forget only what really unloaded.
  P.dropArea = function (a) {
    const r = dropArea.apply(this, arguments);
    if (a.state !== "on" && this.bDoors && this.bDoors.delete(a.id)) this.bDoorsDirty = true;
    return r;
  };
  // NPC 二期 (2026-12-19): NPCs open doors too. js/npc.js publishes the walkers near the player in window.__npcOpeners ([x, y, z]);
  // a door opens when the player or any NPC comes within the usual reach (8 m of the plane, 2.5 m past the opening, same level) and
  // closes when the player and every moving NPC are beyond the closing distance (8 m / 4 m), so it never shuts on a column still passing.
  // An NPC-driven swing keeps pace with the 宫中 clock rate (window.__npcRate), so a sped-up column still finds the door open.
  // The kit doors (js/world.js, not ours) are handled by re-applying the same rule after world.js has run its player-only rule.
  const reach = (op, d, half, wasOpen) => {
    for (const o of op) {
      const rx = o[0] - d.cx, rz = o[2] - d.cz, dn = Math.abs(rx * d.w[0] + rz * d.w[1]), du = Math.abs(rx * d.u[0] + rz * d.u[1]);
      if (!(o[1] > d.y0 - 1.6 && o[1] < d.y0 + 3)) continue;
      // 2026-12-23 fix: only a moving NPC opens/holds a door (o[3]); a stationary resident indoors held every nearby door open all night.
      // A stationary NPC standing in the doorway itself still blocks closing (never pinch).
      if (o[3]) { if (dn < 6 && du < half + 2) return true; if (wasOpen && dn <= 8 && du <= half + 4) return true; }
      else if (wasOpen && dn < 2 && du < half + 0.5) return true;
    }
    return false;
  };
  P.update = function (dt, pos, ease) {
    const op = (typeof window !== "undefined" && window.__npcOpeners) || null, rate = (typeof window !== "undefined" && window.__npcRate) || 1, E = ease || ((t) => t);
    const snap = op && op.length && this.doors ? new Map(this.doors.map((d) => [d, [d.open, d.p]])) : null;
    const r = update.apply(this, arguments);
    if (typeof window !== "undefined") window.__bdoorsOf = this;
    const W = this.world; if (!W) return r;
    if (snap) {   // kit doors: an NPC within reach keeps / swings the door open
      let kc = false; const KIT = window.GGKit;
      for (const d of this.doors) { const s0 = snap.get(d); if (!s0) continue;
        if (!reach(op, d, d.bay.half, s0[0])) continue;
        d.open = true; d.npc = true; const np = Math.min(1, s0[1] + (dt * Math.max(1, rate)) / 1.6);
        if (np !== d.p || s0[1] !== d.p) { d.p = np; KIT.doorPose(d.bay, (Math.PI / 2) * E(np)); kc = true; } }
      if (kc) { const out = []; for (const d of this.doors) { if (d.p !== 0 && d.p !== 1) continue; const S = d.e.S; out.push(...placeBoxes(KIT.doorBoxes(d.bay, d.p === 1), S.page.x, S.page.y, S.page.z, S.page.rot || 0)); } W.dyn = out; }
    }
    if (W.dyn !== this.__bLastDyn) this.__kitDyn = W.dyn || [];   // world.js (or the NPC pass above) replaced its kit-door boxes this frame
    let changed = !!this.bDoorsDirty || W.dyn !== this.__bLastDyn; this.bDoorsDirty = false;
    if (this.bDoors) for (const list of this.bDoors.values()) for (const d of list) {
      const rx = pos.x - d.cx, rz = pos.z - d.cz, dn = Math.abs(rx * d.w[0] + rz * d.w[1]), du = Math.abs(rx * d.u[0] + rz * d.u[1]);
      const level = pos.y > d.y0 - 1.6 && pos.y < d.y0 + 3;
      const pNear = level && dn < 6 && du < d.half + 2, pFar = !level || dn > 8 || du > d.half + 4;   // 2026-12-23: close behind player/NPC instead of staying open across the courtyard
      const nNear = op && op.length ? reach(op, d, d.half, false) : false, nKeep = op && op.length && d.open ? reach(op, d, d.half, true) : false;
      if (typeof window !== "undefined" && window.__bDoorsTestOpen) d.open = true;   // static path checks (tools) only
      else if (!d.open && (pNear || nNear)) { d.open = true; d.npc = !pNear; }
      else if (d.open && pFar && !nKeep) d.open = false;
      const tgt = d.open ? 1 : 0;
      if (d.p !== tgt) {
        const sp = d.npc ? Math.max(1, rate) : 1;
        d.p = tgt > d.p ? Math.min(1, d.p + (dt * sp) / 1.6) : Math.max(0, d.p - dt / 1.6);
        const ang = (Math.PI / 2) * E(d.p);
        if (d.inst) poseInst(d, ang); else for (const L of d.leaves) L.piv.rotation.y = d.rot - L.sx * ang;
        if (d.p === 0 || d.p === 1 || (d.p > 0 && d.p < 1 && (d.__lastFull !== false))) changed = true;
        d.__lastFull = d.p === 0 || d.p === 1;
      }
    }
    if (changed) {
      const out = (this.__kitDyn || []).slice();
      if (this.bDoors) for (const list of this.bDoors.values()) for (const d of list) {
        if (d.p === 0) out.push(...d.closedBoxes); else if (d.p === 1) out.push(...d.openBoxes);
      }
      W.dyn = out; this.__bLastDyn = out;
    }
    return r;
  };
}

// 2026-12-24: 院墙小门 (卡墙 opening etc.): lacquer frame + the same detailed 板门 leaves, auto open/close.
// p: x, z, rot, y; w opening width, h opening height. Frame colliders pushed to cols.
export function smallGate(KIT, K, cols, p, A) {
  const M = KIT.bMaterials(K), THREE = K.THREE, w = p.w || 1.8, h = p.h || 2.6, rot = p.rot || 0;
  const grp = new THREE.Group(); grp.name = "bsmallgate"; grp.position.set(p.x || 0, p.y || 0, p.z || 0); grp.rotation.y = rot;
  const fm = M.lacquerD || M.lacquer;
  const addB = (m, x, y, z, w2, h2, d2) => { const g = new THREE.BoxGeometry(w2, h2, d2); g.translate(x, y, z); const mm = new THREE.Mesh(g, m); mm.castShadow = true; mm.receiveShadow = true; grp.add(mm); };
  for (const sx of [-1, 1]) { addB(fm, sx * (w / 2 + 0.09), h / 2, 0, 0.18, h, 0.3); cols.push(aabb(p, sx * (w / 2 + 0.09) - 0.1, 0, -0.16, sx * (w / 2 + 0.09) + 0.1, h, 0.16)); }
  addB(fm, 0, h + 0.11, 0, w + 0.5, 0.22, 0.32);                                // 上槛
  addB(M.marble, 0, 0.07, 0, w + 0.2, 0.14, 0.4);                              // 门槛石
  for (const fx of [-0.25, 0.25]) { const z2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.14, 10), M.gilt);
    z2.rotation.x = Math.PI / 2; z2.position.set(fx * w, h + 0.11, 0.2); grp.add(z2); }   // 门簪
  (A.extra = A.extra || []).push(grp);
  const D = door(THREE, M, p, w, h, 0.14);
  (A.extra = A.extra || []).push(D.obj);
}
