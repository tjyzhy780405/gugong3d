
/* ---- B 区 (hark2, 2026-12-17, append-only): 十字脊屋顶构件 GGKit.crossRidgeRoof — a generic parametric 十字脊歇山 top roof
 * (two 歇山 roofs crossing at right angles over a square plan: 檐口 skirt on four sides, two crossing gable prisms with 山花 on
 * all four sides, 正脊 crossing at a 宝顶, 垂脊 along the rakes, 戗脊 on the skirt hips). Built into an existing kit group in its
 * own frame (+z front, y from the page level), standing on y0 (e.g. a 盝顶 flat top, F.ridgeY). All proportions are parameters:
 *   y0, drum (short 墙身 under the eave, 0 for none), half (墙身 half size), eave (檐出), skirt (rise of the skirt slope),
 *   shoulder (half size where the gables start, ≤ half + eave), gable (rise of the gables above the skirt), ridge (正脊 size),
 *   baoding (宝顶 height, 0 for none), hx / hz (optional unequal halves for an oblong plan). Used by the 角楼 (data/zone-b-outer.js). */
(function () {
  const KIT = window.GGKit; let THREE = null;
  if (!KIT) return;
  function mats(g) {
    const m = {};
    g.traverse((o) => { if (!o.isMesh) return; for (const x of [].concat(o.material)) if (x && x.name) { const k = x.name.split("_").slice(-1)[0]; m[k] = m[k] || x; } });
    m.glaze = m.glaze || new THREE.MeshStandardMaterial({ color: 0x9a6a22, roughness: 0.45, name: "xr_glaze" });
    m.lacquer = m.lacquer || new THREE.MeshStandardMaterial({ color: 0x8e2217, roughness: 0.8, name: "xr_lacquer" });
    m.caihua = m.caihua || m.lacquer;
    m.gilt = m.gilt || new THREE.MeshStandardMaterial({ color: 0xd2a24a, roughness: 0.28, metalness: 0.85, name: "xr_gilt" });
    m.dark = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.95, name: "xr_dark" });
    return m;
  }
  function mesh(g, pos, mat, uvScale) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const uv = []; const n = geo.attributes.normal;
    for (let i = 0; i < pos.length / 3; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i)); uv.push((ax > az ? z : x) / uvScale, (Math.abs(n.getY(i)) > 0.9 ? (ax > az ? x : z) : y) / uvScale); }
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const me = new THREE.Mesh(geo, mat); me.castShadow = true; me.receiveShadow = true; me.name = "xr_part"; g.add(me); return me;
  }
  const quad = (P, a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  const tri = (P, a, b, c) => P.push(...a, ...b, ...c);
  function bar(g, mat, a, b, w) {   // a thin box from point a to point b (ridge / rake / hip)
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length();
    const geo = new THREE.BoxGeometry(w, w * 1.15, L); const me = new THREE.Mesh(geo, mat);
    me.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + w * 0.3, (a[2] + b[2]) / 2); me.lookAt(me.position.x + v.x, me.position.y + v.y, me.position.z + v.z);
    me.castShadow = true; me.name = "xr_ridge"; g.add(me); return me;
  }
  KIT.crossRidgeRoof = function (g, o) {
    THREE = window.THREE;
    const M = mats(g), y0 = o.y0, dh = o.drum || 0, hx = o.hx || o.half, hz = o.hz || o.half, ev = o.eave || 1.2;
    const y1 = y0 + dh, ex = hx + ev, ez = hz + ev, sk = o.skirt || 1.0, y2 = y1 + sk;
    const kx = Math.min(o.shoulderX || o.shoulder || hx * 0.85, ex - 0.2), kz = Math.min(o.shoulderZ || o.shoulder || hz * 0.85, ez - 0.2), y3 = y2 + (o.gable || 2.2), rw = o.ridge || 0.32;
    const grp = new THREE.Group(); grp.name = "crossRidgeRoof"; g.add(grp);
    // 墙身 drum with a 彩画 band under the eave
    if (dh > 0) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, dh, hz * 2), M.lacquer); d.position.set(0, y0 + dh / 2, 0); d.castShadow = true; grp.add(d);
      const b = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.1, Math.min(0.5, dh * 0.4), hz * 2 + 0.1), M.caihua); b.position.set(0, y1 - Math.min(0.25, dh * 0.2), 0); grp.add(b);
    }
    // skirt (檐口 on four sides): eave rectangle at y1 up to the shoulder rectangle at y2
    const S = [];
    const E = (sx, sz) => [sx * ex, y1, sz * ez], K = (sx, sz) => [sx * kx, y2, sz * kz];
    quad(S, E(-1, 1), E(1, 1), K(1, 1), K(-1, 1)); quad(S, E(1, -1), E(-1, -1), K(-1, -1), K(1, -1));
    quad(S, E(1, 1), E(1, -1), K(1, -1), K(1, 1)); quad(S, E(-1, -1), E(-1, 1), K(-1, 1), K(-1, -1));
    mesh(grp, S, M.glaze, 1.2);
    const soff = []; quad(soff, E(-1, 1), E(-1, -1), E(1, -1), E(1, 1)); mesh(grp, soff, M.dark, 4);   // soffit
    // the two crossing gable prisms: ridge along x (slopes to ±z) and ridge along z (slopes to ±x), each with its 山花 at both ends
    const G = [], H = [];
    quad(G, [-kx, y2, kz], [kx, y2, kz], [kx, y3, 0], [-kx, y3, 0]); quad(G, [kx, y2, -kz], [-kx, y2, -kz], [-kx, y3, 0], [kx, y3, 0]);
    quad(G, [kx, y2, kz], [kx, y2, -kz], [0, y3, -kz], [0, y3, kz]); quad(G, [-kx, y2, -kz], [-kx, y2, kz], [0, y3, kz], [0, y3, -kz]);
    mesh(grp, G, M.glaze, 1.2);
    const ins = 0.08;   // 山花 set a little inside the rakes
    for (const s of [-1, 1]) {
      tri(H, [s * (kx - ins), y2, -kz + 0.05], [s * (kx - ins), y2, kz - 0.05], [s * (kx - ins), y3 - 0.05, 0]);
      tri(H, [-kx + 0.05, y2, s * (kz - ins)], [kx - 0.05, y2, s * (kz - ins)], [0, y3 - 0.05, s * (kz - ins)]);
    }
    const hm = mesh(grp, H, M.lacquer, 2.0); hm.material = hm.material.clone(); hm.material.side = THREE.DoubleSide;   // 山花: red, as on the 角楼
    // 正脊 ×2 crossing, 垂脊 on the eight rakes, 戗脊 on the four skirt hips
    bar(grp, M.glaze, [-kx - 0.1, y3, 0], [kx + 0.1, y3, 0], rw); bar(grp, M.glaze, [0, y3, -kz - 0.1], [0, y3, kz + 0.1], rw);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      bar(grp, M.glaze, [s * kx, y3, 0], [s * kx, y2, t * kz], rw * 0.75); bar(grp, M.glaze, [0, y3, s * kz], [t * kx, y2, s * kz], rw * 0.75);
      bar(grp, M.glaze, [s * kx, y2, t * kz], [s * (ex + 0.25), y1 + 0.25, t * (ez + 0.25)], rw * 0.7);   // 戗脊, tip lifted (翼角 simplified)
    }
    if (o.baoding !== 0) {   // 鎏金宝顶 at the crossing
      const bh = o.baoding || 1.0;
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.42, bh * 0.4, 12), M.gilt); s1.position.set(0, y3 + rw + bh * 0.2, 0); grp.add(s1);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(bh * 0.32, 14, 10), M.gilt); s2.position.set(0, y3 + rw + bh * 0.62, 0); grp.add(s2);
    }
    return { top: y3 + rw + (o.baoding || 0), eaveY: y1, shoulderY: y2 };
  };
})();
