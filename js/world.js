// Streaming world: area modules (site geometry: ground, platforms, rails, walls, rows) are imported and built when the player
// comes within their load radius and disposed past the unload radius; kit buildings have three tiers each — far massing
// (one small mesh), the kit build without its near tier (mid), and the full kit build (near tier shown within nearDist) — built
// one per frame slot and disposed (with a per-frame dispose budget) when far. Doors of kit halls / gates open on approach.
import { BUILDINGS as BUILDINGS_V2, V2_SPECS as SPECS_V2 } from "../data/buildings.js";
import { B_AREAS, B_BUILDINGS, B_SPECS } from "../data/zone-b.js";   // B 区 东六宫 (hark2)
import { placeBoxes, boxC } from "./parts.js";
import { envMaterial } from "./env.js";
import { applyLook, LOOK } from "./look.js";
import { roundTop, baosha } from "./pavilion.js";
import { interiorLayout } from "./interior.js";
import { INTERIORS } from "../data/interiors.js";
const THREE = window.THREE;
const KIT = window.GGKit;
// zone hook-ups: B 区 (hark2, 2026-12-17) — its kit specs share the v2 schema (举架 scaling below) and are merged into GGKit.SPECS
const BUILDINGS = [...BUILDINGS_V2, ...B_BUILDINGS];
const V2_SPECS = Object.assign({}, SPECS_V2, B_SPECS);
Object.assign(KIT.SPECS, B_SPECS);

export const AREAS = [
  { id: "wumen", mod: "./areas/wumen.js", box: [-132, -40, 132, 80] },
  { id: "taihemen", mod: "./areas/taihemen.js", box: [-132, -236, 132, -30] },
  { id: "santai", mod: "./areas/santai.js", box: [-66, -572, 66, -322] },
  { id: "court", mod: "./areas/court.js", box: [-132, -575, 132, -195] },
  { id: "hengjie", mod: "./areas/hengjie.js", box: [-112, -632, 112, -538] },
  { id: "housan", mod: "./areas/housan.js", box: [-60, -836, 60, -612] },
  { id: "garden", mod: "./areas/garden.js", box: [-132, -961, 132, -830] },
  ...B_AREAS.map(({ id, mod, box }) => ({ id, mod, box })),   // B 区 东六宫 (hark2)
];
// local bounding sphere of an InstancedMesh's instances (used by the frustum patch in main.js)
export function boundInstances(root) {
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), box = new THREE.Box3();
  root.traverse((o) => {
    if (!o.isInstancedMesh) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const r = o.geometry.boundingSphere.radius, c = o.geometry.boundingSphere.center; box.makeEmpty();
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.copy(c).applyMatrix4(m); box.expandByPoint(v); }
    const sc = Math.max(1, ...[0, 1, 2].map((k) => { o.getMatrixAt(0, m); return new THREE.Vector3().setFromMatrixColumn(m, k).length(); }));
    o.userData.bs = box.getBoundingSphere(new THREE.Sphere()); o.userData.bs.radius += r * sc + 0.5;
    if (o.frustumCulled === false && o.name.includes("_leaf_")) o.frustumCulled = true;
  });
}
const distBox = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

// ---------------------------------------------------------------- massing from a kit spec (far LOD), vertex-coloured
const COL = { base: new THREE.Color(0xc9c4b8).convertSRGBToLinear(), wall: new THREE.Color(0x8a2418).convertSRGBToLinear(), roof: new THREE.Color(0x8c5a1c).convertSRGBToLinear(), dark: new THREE.Color(0x2a1d16).convertSRGBToLinear() };
function massGeo(S) {
  const pos = [], col = [];
  const push = (pts, c) => { for (const p of pts) { pos.push(...p); col.push(c.r, c.g, c.b); } };
  const box = (x0, y0, z0, x1, y1, z1, c) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const p = g.attributes.position; const pts = []; for (let i = 0; i < p.count; i++) pts.push([p.getX(i), p.getY(i), p.getZ(i)]); push(pts, c); g.dispose();
  };
  const roof = (y0, hx, hz, rise, type, rx) => {
    const A = [-hx, y0, hz], B = [hx, y0, hz], C = [hx, y0, -hz], D = [-hx, y0, -hz], R1 = [-rx, y0 + rise, 0], R2 = [rx, y0 + rise, 0];
    const t = []; const tri = (a, b, c) => t.push(a, b, c);
    tri(A, B, R2); tri(A, R2, R1); tri(C, D, R1); tri(C, R1, R2); tri(B, C, R2); tri(D, A, R1);
    push(t, COL.roof); const u = []; u.push(A, D, C, A, C, B); push(u, COL.dark);
    if (type === "xieshan") { const yg = y0 + rise * 0.45; push([[-rx, yg, hz * 0.55], [-rx, y0 + rise, 0], [-rx, yg, -hz * 0.55], [rx, yg, -hz * 0.55], [rx, y0 + rise, 0], [rx, yg, hz * 0.55]], COL.wall); }
  };
  if (S.type === "ge") {
    const G = KIT.GE, P = G.P, ax = G.AX, rw = G.RW, zc = G.ZC;
    box(P.tai.x0, 0, P.tai.z0, P.tai.x1, P.tai.h, P.tai.z1, COL.base);
    box(ax[0], P.tai.h, zc + rw[rw.length - 1], ax[ax.length - 1], P.zxL, zc + rw[0], COL.wall);
    roof(P.zxL, ax[ax.length - 1] + 1.6, rw[0] + 1.6, 1.4, "wudian", ax[ax.length - 1] - 2);
    box(ax[1], P.zxL, zc + rw[rw.length - 2], ax[ax.length - 2], P.zxU, zc + rw[1], COL.wall);
    const g = new THREE.BufferGeometry(); // upper roof on top
    roof(P.zxU, ax[ax.length - 2] + 2.0, rw[1] + 2.0, 23.66 - P.zxU, "wudian", ax[ax.length - 2] - rw[1] - 1);
    g.dispose();
  } else {
    const F = KIT.hallFrame(S), ax = F.AX, rw = F.RW, TM = S.taiming;
    box(-TM.hx, 0, -TM.hz, TM.hx, F.yt, TM.hz, COL.base);
    const xb = ax[ax.length - 1], zf = rw[0];
    if (S.double) {
      box(-xb, F.yt, -zf, xb, F.y0L, zf, COL.wall);
      roof(F.y0L - 0.3, xb + F.OL, zf + F.OL, 1.2, "wudian", xb - zf);
      const xj = ax[ax.length - 2], zj = rw[1];
      box(-xj, F.y0L, -zj, xj, F.y0U, zj, COL.wall);
      roof(F.y0U - 0.3, xj + F.OU, zj + F.OU, F.ridgeY - F.y0U + 0.3, S.roof.type, S.roof.type === "cuanjian" ? 0 : S.roof.type === "xieshan" ? F.ridgeHalf : Math.max(0.2, F.ridgeHalf));
    } else {
      box(-xb, F.yt, -zf, xb, F.y0L, zf, COL.wall);
      roof(F.y0L - 0.3, xb + F.OL, zf + F.OL, F.ridgeY - F.y0L + 0.3, S.roof.type, S.roof.type === "cuanjian" ? 0 : Math.max(0.2, F.ridgeHalf));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export class Streamer {
  constructor(scene, world, quality, opts) {
    this.scene = scene; this.world = world; this.q = quality; this.opts = opts;
    this.areas = AREAS.map((a) => ({ ...a, state: "off", group: null }));
    this.disposeQ = []; this.buildQ = null; this.bld = [];
    this.massMat = envMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.35, name: "v2_mass" }), "wall");
    this.massGroup = new THREE.Group(); this.massGroup.name = "massing"; scene.add(this.massGroup);
    this.doors = []; this.doorBoxes = []; this.stats = { built: 0, disposed: 0 };
    // register per-building specs (clones of the kit / v2 specs placed at the building's page position)
    for (const b of BUILDINGS) {
      if (!b.kit) continue;
      const base = V2_SPECS[b.kit] || KIT.SPECS[b.kit];
      const S = Object.assign({}, base, { key: b.id, page: { x: b.pos[0], y: b.pos[1], z: b.pos[2], rot: b.rot || 0 } });
      if (S.type === "hall" && V2_SPECS[b.kit]) {   // 举架 steps must run from the 正心桁 ring to the ridge: scale them to the ring's half depth
        const rows = S.rows, D = rows.reduce((a, c) => a + c, 0) / 2, hz = S.double ? D - rows[0] : D;
        const sum = S.roof.steps.reduce((a, c) => a + c, 0), k = (S.roof.type === "xieshan" ? hz : hz) / sum;
        S.roof = Object.assign({}, S.roof, { steps: S.roof.steps.map((v) => +(v * k).toFixed(3)) });
      }
      if (b.kit === "tirenge" || b.kit === "hongyige") S.key = b.kit;   // the 阁 builder keys its materials by spec key
      if (INTERIORS[b.id] && INTERIORS[b.id].zaojing) { const Z = INTERIORS[b.id].zaojing; S.zjHole = [Z.x, Z.z, Z.r]; }   // 藻井 hole in the kit 天花
      KIT.SPECS[b.id] = S;
      // colliders: always present (cheap); halls are built in their own frame then rotated
      let cols;
      if (S.type === "ge") cols = KIT.collidersGe(S);
      else {
        const S0 = Object.assign({}, S, { page: { x: 0, y: 0, z: 0, rot: 0 } });
        cols = KIT.collidersHall(S0);
        if (S.doorRow != null && S.sideWall) {   // gate 山墙 (the kit adds side-wall colliders only with a back wall)
          const F = KIT.hallFrame(S), wt = S.wallT || 1.0, top = F.ridgeY;
          for (const x of [F.AX[0], F.AX[F.nx - 1]]) cols.push([x - wt / 2, 0, F.RW[F.nz - 1] - 0.2, x + wt / 2, top, F.RW[0] + 0.2]);
        }
        if (INTERIORS[b.id]) cols = cols.concat(interiorLayout(b.id, KIT.hallFrame(S0), S0, null));   // 殿内陈设 colliders
        cols = placeBoxes(cols, S.page.x, S.page.y, S.page.z, S.page.rot);
      }
      world.add(cols, "bld:" + b.id);
      // massing (far tier)
      const mg = massGeo(S), mm = new THREE.Mesh(mg, this.massMat);
      mm.position.set(S.page.x, S.page.y, S.page.z); mm.rotation.y = S.page.rot; mm.castShadow = true; mm.receiveShadow = true; mm.name = "mass_" + b.id;
      this.massGroup.add(mm);
      this.bld.push({ b, S, mass: mm, group: null, state: "far", dist: 1e9 });
    }
  }
  async ensureArea(a) {
    a.state = "loading";
    const mod = await import(a.mod);
    const res = mod.build({ THREE, KIT, quality: this.q, base: this.opts.base });
    a.group = res.group; if (LOOK.apply.areas.includes(a.id)) applyLook(a.group, this.q.shadows ? "mid" : "low");
    a.group.name = "area_" + a.id; boundInstances(a.group); this.scene.add(a.group);
    this.world.add(res.cols, "area:" + a.id);
    a.state = "on"; a.info = res.info || {};
    console.log("v2 area built", a.id, JSON.stringify(res.stats || {}));
  }
  dropArea(a) {
    this.scene.remove(a.group); this.world.remove("area:" + a.id);
    a.group.traverse((o) => { if (o.geometry) this.disposeQ.push(o.geometry); if (o.material && !o.material.userData.shared) this.disposeQ.push(o.material); });
    a.group = null; a.state = "off";
  }
  buildOne(e) {
    const t = performance.now();
    const S = e.S, lite = this.q.lite;
    const g = KIT.build(THREE, e.b.id, { base: this.opts.base, env: 0.35, lite, nearDist: (S.nearDist || 120) * this.q.nearScale, anisotropy: this.q.aniso });
    if (S.pav && g.userData.frame) {   // 园亭 add-ons (js/pavilion.js)
      if (S.pav.round) roundTop(g, g.userData.frame, S.pav.round);
      for (const b of S.pav.baosha || []) baosha(g, g.userData.frame, b);
    }
    if (INTERIORS[e.b.id] && g.userData.frame) { const ig = new THREE.Group(); ig.name = "interior"; interiorLayout(e.b.id, g.userData.frame, S, ig); g.add(ig); }
    if (LOOK.apply.kit.includes(e.b.id)) applyLook(g, this.q.shadows ? "mid" : "low");   // 写实化 sample (data/look.js)
    g.name = "kit_" + e.b.id; boundInstances(g); this.scene.add(g); e.group = g; e.state = "kit";
    // doors: hall-local bays → page frame
    const rot = S.page.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
    const R = (x, z) => [S.page.x + x * c + z * s, S.page.z - x * s + z * c];
    for (const bay of g.userData.doors || []) {
      const [cx, cz] = R(bay.c[0], bay.c[1]);
      const w = [bay.w[0] * c + bay.w[1] * s, -bay.w[0] * s + bay.w[1] * c], u = [bay.u[0] * c + bay.u[1] * s, -bay.u[0] * s + bay.u[1] * c];
      this.doors.push({ e, bay, cx, cz, w, u, y0: S.page.y + bay.y0, p: 0, open: false });
    }
    e.ms = Math.round(performance.now() - t);
    this.stats.built++;
    console.log("v2 kit built", e.b.id, JSON.stringify(g.userData.stats || {}), e.ms + "ms");
  }
  dropKit(e) {
    this.scene.remove(e.group);
    this.doors = this.doors.filter((d) => d.e !== e);
    e.group.traverse((o) => { if (o.geometry) this.disposeQ.push(o.geometry); if (o.material) this.disposeQ.push(o.material); });
    e.group = null; e.state = "far"; this.stats.disposed++; this.doorsDirty = true;
  }
  update(dt, pos, ease) {
    // areas
    for (const a of this.areas) {
      const d = distBox(a.box, pos.x, pos.z);
      if (a.state === "off" && d < this.q.areaLoad) this.ensureArea(a);
      else if (a.state === "on" && d > this.q.areaUnload) this.dropArea(a);
    }
    // kit buildings: distance to the building's footprint centre
    let want = null;
    for (const e of this.bld) {
      e.dist = Math.hypot(pos.x - e.S.page.x, pos.z - e.S.page.z);
      const buildR = this.q.kitBuild + Math.max(0, (e.S.nearDist || 100) - 100) * 1.2 + 20, dropR = buildR + 50;   // the great halls come in from further
      if (e.state === "far" && e.dist < buildR && (!want || e.dist < want.dist)) want = e;
      if (e.state === "kit" && e.dist > dropR) this.dropKit(e);
      if (e.group) { e.group.visible = true; e.mass.visible = false; } else e.mass.visible = true;
    }
    // one build per frame slot (spread the cost); the nearest first
    this.frameN = (this.frameN || 0) + 1;
    if (want && (this.frameN % this.q.buildEvery === 0 || want.dist < 60)) this.buildOne(want);
    // dispose budget
    let n = this.q.disposeBudget;
    while (n-- > 0 && this.disposeQ.length) { const x = this.disposeQ.shift(); x.dispose && x.dispose(); }
    // doors
    let changed = !!this.doorsDirty; this.doorsDirty = false;
    for (const d of this.doors) {
      const rx = pos.x - d.cx, rz = pos.z - d.cz, dn = Math.abs(rx * d.w[0] + rz * d.w[1]), du = Math.abs(rx * d.u[0] + rz * d.u[1]);
      const level = pos.y > d.y0 - 1.6 && pos.y < d.y0 + 3;
      if (!d.open && level && dn < 6 && du < d.bay.half + 2) d.open = true;   // 2026-12-23: tighter reach so courtyard doors close behind the player
      else if (d.open && (!level || dn > 8 || du > d.bay.half + 4)) d.open = false;
      const tgt = d.open ? 1 : 0;
      if (d.p !== tgt) {
        d.p = tgt > d.p ? Math.min(1, d.p + dt / 1.6) : Math.max(0, d.p - dt / 1.6);
        KIT.doorPose(d.bay, (Math.PI / 2) * ease(d.p)); changed = true;
      }
    }
    if (changed) {
      const out = [];
      for (const d of this.doors) {
        if (d.p !== 0 && d.p !== 1) continue;
        const S = d.e.S;
        out.push(...placeBoxes(KIT.doorBoxes(d.bay, d.p === 1), S.page.x, S.page.y, S.page.z, S.page.rot || 0));
      }
      this.world.dyn = out;
    }
  }
  summary() { return { areas: this.areas.map((a) => a.id + ":" + a.state), kit: this.bld.filter((e) => e.group).map((e) => e.b.id), doors: this.doors.length, disposeQ: this.disposeQ.length }; }
}
void boxC;

// ---- B 区 (hark2, append-only): 分区流式加载 — zone rules installed on the Streamer (js/zones.js) ----
import { installZones } from "./zones.js";
installZones(Streamer);
// ---- B 区 (hark2, append-only): kit add-ons for B buildings (十字脊 roofs on the 角楼) — js/bhooks.js
import { installBHooks } from "./bhooks.js";
installBHooks(Streamer);
// ---- B 区 (hark2, append-only, 第七轮): B 宫门 / 院门 open on approach like the kit gates above — js/bdoors.js
import { installBDoors } from "./bdoors.js";
installBDoors(Streamer);
// ---- B 区 (hark2, append-only, 内景细化 样板 2026-12-18): 太和殿 宝座 / 屏风 / 仙鹤 / 香炉 refined — js/binterior.js
import { installBInterior } from "./binterior.js";
installBInterior(Streamer);
// ---- B 区 (hark2, append-only, 第八轮 2026-12-18): 全城匾额 (Canvas atlas, one merged mesh) — js/bplaque.js
import { installBPlaques } from "./bplaque.js";
installBPlaques(Streamer);
