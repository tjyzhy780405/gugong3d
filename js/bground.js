// B 区 (hark2, 2026-12-17): 护城河 trench, permanent (not zone-streamed, so no hole ever shows): cuts the moat's U-shaped outline out of
// the shared ground plane (main.js "ground": its geometry is swapped, the mesh, material and texture repeat are kept), then adds the
// water (1.9 m below the ground, est.), the stone 驳岸 on every edge (0.3 m thick, ground to 0.6 m under the water) with a 压面石 course,
// and a dark bed under the water. Outline from data/zone-b-outer.js (moat 52 m wide, 20 m out from the wall, south ends at |x| 100).
import { OW } from "../data/zone-b-outer.js";
export const MOAT_WATER_Y = -1.9;
export function moatOutline() {
  const i = OW.xo + OW.moatIn, o = i + OW.moatW, n1 = OW.zn - OW.moatIn, n0 = n1 - OW.moatW, s0 = OW.zs + OW.moatIn, s1 = s0 + OW.moatW, e = OW.moatSouthEnd;
  return [[e, s0], [i, s0], [i, n1], [-i, n1], [-i, s0], [-e, s0], [-e, s1], [-o, s1], [-o, n0], [o, n0], [o, s1], [e, s1]];   // page (x, z), one simple polygon
}
export function installMoat(THREE, scene) {
  const ground = scene.getObjectByName("ground"); if (!ground) return null;
  const pg = ground.geometry.parameters || { width: 1200, height: 1500 }, W = pg.width, H = pg.height, px = ground.position.x, pz = ground.position.z;
  const L = ([x, z]) => new THREE.Vector2(x - px, -(z - pz));   // page → plane-local (rotation.x = −π/2: local y = −(z − pz))
  const sh = new THREE.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([a, b]) => new THREE.Vector2(a, b)));
  const poly = moatOutline().map(L); sh.holes.push(new THREE.Path(poly));
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, uv = [];
  for (let k = 0; k < p.count; k++) uv.push((p.getX(k) + W / 2) / W, (p.getY(k) + H / 2) / H);   // same uv as the PlaneGeometry it replaces
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const old = ground.geometry; ground.geometry = g; old.dispose();
  // water, bed, 驳岸
  const grp = new THREE.Group(); grp.name = "b_moat";
  const C = (h) => new THREE.Color(h).convertSRGBToLinear();
  // 第七轮: deep blue-green water (was 0x3f5a4c, read as mud), sky reflection via the env map, and a slow ripple normal map (8 m tile)
  const water = new THREE.MeshStandardMaterial({ color: C(0x14403f), roughness: 0.22, metalness: 0.1, envMapIntensity: 1.25, name: "b_moat_water",
    normalMap: rippleNormal(THREE), normalScale: new THREE.Vector2(0.07, 0.07) });
  water.normalMap.repeat.set(1 / 14, 1 / 14);
  const stone = new THREE.MeshStandardMaterial({ color: C(0xa9a59b), roughness: 0.9, name: "b_moat_bank" });
  const cap = new THREE.MeshStandardMaterial({ color: C(0xc9c4b8), roughness: 0.8, name: "b_moat_cap" });
  for (const m of [water, stone, cap]) m.userData.shared = true;
  const ws = new THREE.Shape(moatOutline().map(([x, z]) => new THREE.Vector2(x, -z)));
  let wg = new THREE.ShapeGeometry(ws);
  wg.rotateX(-Math.PI / 2); wg.translate(0, MOAT_WATER_Y, 0);
  wg = splitLong(THREE, wg, 32);   // 2026-12-22: earcut gave 1 km slivers; they bled through near walls on the horizon row (white dashes)
  const wm = new THREE.Mesh(wg, water); wm.receiveShadow = true; grp.add(wm);
  wm.onBeforeRender = () => { const t = performance.now() / 1000; water.normalMap.offset.set(t * 0.006, t * 0.0037); };   // 微波纹, drifting
  // 2026-12-22 (hark2 实验分支): the 驳岸 / 石线 / 压面石 boxes were one box per edge (up to ~1 km long, 3 cm lines, ~70 draws). Now each edge
  // is cut into pieces ≤ 30 m and all pieces are merged into one mesh per material (same look; 2 draws; no km-long slivers).
  const pts = moatOutline(), acc = { stone: [], cap: [] };
  const piece = (list, w, h, len, x, y, z, ang) => { const n = Math.max(1, Math.ceil(len / 30));
    for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(w, h, len / n), m = new THREE.Matrix4().makeRotationY(ang);
      m.setPosition(x + Math.sin(ang) * (-len / 2 + (i + 0.5) * len / n), y, z + Math.cos(ang) * (-len / 2 + (i + 0.5) * len / n)); g.applyMatrix4(m); list.push(g); } };
  for (let k = 0; k < pts.length; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % pts.length], len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    piece(acc.stone, 0.3, -MOAT_WATER_Y + 0.6, len + 0.3, mx, (MOAT_WATER_Y - 0.6) / 2, mz, ang);
    // horizontal stone courses on the 驳岸 (thin darker lines), and the 压面石 cap at ground level
    for (let y = MOAT_WATER_Y + 0.45; y < -0.1; y += 0.45) piece(acc.cap, 0.32, 0.03, len + 0.3, mx, y, mz, ang);
    piece(acc.cap, 0.62, 0.1, len + 0.6, mx, -0.04, mz, ang);
  }
  const bank = new THREE.Mesh(mergeBoxes(THREE, acc.stone), stone); bank.receiveShadow = true; bank.name = "b_moat_bank"; grp.add(bank);
  const caps = new THREE.Mesh(mergeBoxes(THREE, acc.cap), cap); caps.name = "b_moat_cap"; grp.add(caps);
  scene.add(grp);
  return grp;
}

// merge non-indexed copies of box geometries (position / normal / uv)
function mergeBoxes(THREE, list) {
  const gs = list.map((g) => g.toNonIndexed()); let n = 0; for (const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); }
  for (const g of list) g.dispose();
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3)); m.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  m.computeBoundingSphere(); m.computeBoundingBox(); return m;
}
// split triangles until no edge is longer than maxL (midpoint of the longest edge); flat geometry, so normals / uvs interpolate exactly
function splitLong(THREE, g0, maxL) {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position.array, nn = g.attributes.normal.array, uu = g.attributes.uv.array;
  const P = [], N = [], U = [];
  const tri = (a, b, c, d) => {   // a, b, c = [pos3, nor3, uv2]
    const l = [[a, b, c], [b, c, a], [c, a, b]].map(([x, y, z]) => [Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]), x, y, z]).sort((s, t) => t[0] - s[0])[0];
    if (l[0] <= maxL || d > 24) { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); U.push(v[6], v[7]); } return; }
    const [, x, y, z] = l, m = x.map((q, i) => (q + y[i]) / 2);
    tri(x, m, z, d + 1); tri(m, y, z, d + 1);
  };
  for (let t = 0; t < p.length / 9; t++) { const v = [0, 1, 2].map((k) => { const i = t * 3 + k; return [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2], uu[i * 2], uu[i * 2 + 1]]; }); tri(v[0], v[1], v[2], 0); }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  o.computeBoundingSphere(); g0.dispose(); return o;
}

// 第七轮: tileable ripple normal map (sum of a few periodic waves on a 256² canvas; integer wave numbers keep it seamless)
function rippleNormal(THREE) {
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d"), im = g.createImageData(N, N);
  const W = [[3, 1, 0.9, 0.3], [-2, 4, 0.7, 1.7], [5, -3, 0.45, 2.4], [1, 7, 0.3, 0.8], [-7, -2, 0.25, 4.1], [9, 5, 0.15, 5.2]];
  const h = (x, y) => W.reduce((a, [kx, ky, A, ph]) => a + A * Math.sin(2 * Math.PI * (kx * x + ky * y) / N + ph), 0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * 6, dy = (h(x, y + 1) - h(x, y - 1)) * 6, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    im.data[i] = (-dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
