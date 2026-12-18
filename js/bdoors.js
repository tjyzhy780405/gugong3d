// B 区 (hark2, 第七轮 2026-12-18): 宫门 / 院门 open on approach, the same rule as the kit gates in world.js (open within 8 m of the door
// plane and 2.5 m past the opening, close beyond 12 m / 6 m; 1.6 s swing, eased; colliders only when fully closed or fully open).
// Leaves are separate meshes (so they can turn) built here; the B gate builders (binner.js, bcourt.js) call liulimenAuto / hallLeaves.
// The Streamer is patched like js/zones.js and js/bhooks.js (wraps ensureArea / dropArea / update; originals untouched).
// Closing never pinches: a door only closes once the player is ≥ 12 m from its plane, far outside the leaf sweep (leaf ≤ 1.9 m).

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
  const obj = new THREE.Group(); obj.name = "bdoor";
  const leafG = new THREE.BoxGeometry(lw - 0.01, lh, LT);
  const studs = [], sg = new THREE.SphereGeometry(0.045, 5, 3);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { const g = sg.clone(); g.translate(-lw / 2 + 0.12 + c * ((lw - 0.24) / 4), -lh / 2 + 0.4 + r * ((lh - 0.8) / 6), LT / 2 + 0.02); studs.push(g); }
  const studG = mergeGeos(THREE, studs); studs.forEach((g) => g.dispose()); sg.dispose();
  const leaves = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(), c = Math.cos(rot), s = Math.sin(rot), hx = sx * lw;
    piv.position.set((p.x || 0) + hx * c, y0, (p.z || 0) - hx * s); piv.rotation.y = rot;
    const body = new THREE.Group(); body.position.set(-sx * lw / 2, lh / 2, 0);   // leaf centre, from the hinge toward the middle
    const m1 = new THREE.Mesh(leafG, M.lacquer), m2 = new THREE.Mesh(studG, M.gilt);
    m1.castShadow = true; m1.receiveShadow = true; body.add(m1, m2); piv.add(body); obj.add(piv);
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

export function installBDoors(Streamer) {
  const P = Streamer.prototype;
  if (P.__bDoors) return; P.__bDoors = true;
  const ensureArea = P.ensureArea, dropArea = P.dropArea, update = P.update;
  P.ensureArea = function (a) {
    return Promise.resolve(ensureArea.apply(this, arguments)).then((r) => {
      if (a.group) {
        const list = []; a.group.traverse((o) => { if (o.userData && o.userData.bdoor) list.push(o.userData.bdoor); });
        if (list.length) { (this.bDoors = this.bDoors || new Map()).set(a.id, list); this.bDoorsDirty = true; }
      }
      return r;
    });
  };
  P.dropArea = function (a) {
    if (this.bDoors && this.bDoors.delete(a.id)) this.bDoorsDirty = true;
    return dropArea.apply(this, arguments);
  };
  P.update = function (dt, pos, ease) {
    const r = update.apply(this, arguments);
    if (typeof window !== "undefined") window.__bdoorsOf = this;
    const W = this.world; if (!W) return r;
    if (W.dyn !== this.__bLastDyn) this.__kitDyn = W.dyn || [];   // world.js replaced its kit-door boxes this frame
    let changed = !!this.bDoorsDirty || W.dyn !== this.__bLastDyn; this.bDoorsDirty = false;
    const E = ease || ((t) => t);
    if (this.bDoors) for (const list of this.bDoors.values()) for (const d of list) {
      const rx = pos.x - d.cx, rz = pos.z - d.cz, dn = Math.abs(rx * d.w[0] + rz * d.w[1]), du = Math.abs(rx * d.u[0] + rz * d.u[1]);
      const level = pos.y > d.y0 - 1.6 && pos.y < d.y0 + 3;
      if (typeof window !== "undefined" && window.__bDoorsTestOpen) d.open = true;   // static path checks (tools) only
      else if (!d.open && level && dn < 8 && du < d.half + 2.5) d.open = true;
      else if (d.open && (!level || dn > 12 || du > d.half + 6)) d.open = false;
      const tgt = d.open ? 1 : 0;
      if (d.p !== tgt) {
        d.p = tgt > d.p ? Math.min(1, d.p + dt / 1.6) : Math.max(0, d.p - dt / 1.6);
        const ang = (Math.PI / 2) * E(d.p);
        for (const L of d.leaves) L.piv.rotation.y = d.rot - L.sx * ang;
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
