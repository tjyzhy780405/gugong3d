// 园亭 add-ons on top of a kit build (2026-12-17 v2c), in the kit group's own frame (+z = front / south, y from the page level):
//  roundTop — 上圆 of 万春亭 / 千秋亭: 圆 drum with 8 short columns and a 彩画 band, a round 攒尖 roof (concave lathe profile,
//             glaze, 16 筒瓦 ribs, dark soffit) and a gilt 宝顶, standing on the square lower roof's flat top (kit 盝顶 ring);
//  baosha   — 抱厦: a projecting front bay with two 檐柱, a 额枋 band and a small gabled roof (歇山 simplified to a gable),
//             on the 十字 plan's four sides (万春亭 / 千秋亭) or the south side only (浮碧亭 / 澄瑞亭).
// All sizes are estimates (no measured drawing used).
const THREE = window.THREE;
function mats(g, P) {
  const m = {};
  if (P) for (const k of ["glaze", "lacquer", "caihua", "gilt", "marble", "banwa"]) if (P[k]) m[k] = P[k];
  g.traverse((o) => { if (!o.isMesh) return; for (const x of [].concat(o.material)) if (x && x.name) { const k = x.name.split("_").slice(-1)[0]; m[k] = m[k] || x; if (/_lacquer$/.test(x.name) && !(P && P.lacquer)) m.lacquer = x; } });
  m.gilt = m.gilt || new THREE.MeshStandardMaterial({ color: 0xd2a24a, roughness: 0.28, metalness: 0.85, name: "pav_gilt" });
  m.dark = m.dark || new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: 0.95, name: "pav_dark" });
  m.glaze = m.glaze || new THREE.MeshStandardMaterial({ color: 0x844f16, roughness: 0.45, name: "pav_glaze" });
  m.lacquer = m.lacquer || new THREE.MeshStandardMaterial({ color: 0x8e2217, roughness: 0.8, name: "pav_lacquer" });
  m.caihua = m.caihua || m.lacquer; m.banwa = m.banwa || m.glaze; m.marble = m.marble || new THREE.MeshStandardMaterial({ color: 0xe4dfd2, roughness: 0.7 });
  return m;
}
function add(g, geo, mat, cast = true) { const me = new THREE.Mesh(geo, mat); me.castShadow = cast; me.receiveShadow = true; me.name = "pav_part"; g.add(me); return me; }
export function roundTop(g, F, o) {
  const M = mats(g), y0 = F.ridgeY + 0.05, R = o.r || 2.3, dh = o.drum || 1.9, eave = o.eave || 1.25, rh = o.rise || 2.6;
  // drum: red wall core, 8 columns, 彩画 band under the eave
  add(g, new THREE.CylinderGeometry(R - 0.25, R - 0.25, dh, 32, 1, true).translate(0, y0 + dh / 2, 0), M.lacquer);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; add(g, new THREE.CylinderGeometry(0.17, 0.19, dh, 10).translate(Math.sin(a) * R, y0 + dh / 2, Math.cos(a) * R), M.lacquer); }
  add(g, new THREE.CylinderGeometry(R + 0.1, R + 0.1, 0.55, 32, 1, true).translate(0, y0 + dh - 0.1, 0), M.caihua);
  add(g, new THREE.CylinderGeometry(R + 0.18, R + 0.05, 0.35, 32).translate(0, y0 + dh + 0.32, 0), M.caihua);   // 斗栱 ring (simplified)
  // roof: concave profile from the eave tip to the apex (r, y)
  const yr = y0 + dh + 0.5, pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector2((R + eave) * (1 - t) + 0.25 * t, yr + rh * Math.pow(t, 1.6))); }   // concave: flat at the eave, steep at the top
  pts[0].y += 0.22;   // 起翘 at the eave lip
  add(g, new THREE.LatheGeometry(pts, 40), M.glaze);
  const under = pts.map((p) => new THREE.Vector2(p.x * 0.995, p.y - 0.16)).reverse();
  add(g, new THREE.LatheGeometry(under.slice(-8), 40), M.dark, false);   // soffit near the eave
  for (let k = 0; k < 16; k++) {   // 筒瓦 ribs
    const a = (k / 16) * Math.PI * 2, path = pts.slice(0, 18).map((p) => new THREE.Vector3(Math.sin(a) * p.x, p.y + 0.06, Math.cos(a) * p.x));
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 24, 0.075, 5, false), M.glaze, false);
  }
  add(g, new THREE.TorusGeometry(R + eave - 0.02, 0.09, 6, 48).rotateX(Math.PI / 2).translate(0, pts[0].y, 0), M.glaze, false);   // 瓦口 lip
  // 宝顶
  const bp = [[0, 0], [0.5, 0], [0.5, 0.15], [0.36, 0.3], [0.3, 0.55], [0.36, 0.68], [0.16, 0.78], [0, 0.78]].map((q) => new THREE.Vector2(q[0], q[1]));
  const top = yr + rh - 0.05;
  add(g, new THREE.LatheGeometry(bp, 20).translate(0, top, 0), M.gilt); add(g, new THREE.SphereGeometry(0.42, 20, 14).translate(0, top + 1.15, 0), M.gilt);
}
// one 抱厦 on side dir (0 = +z front, 1 = +x, 2 = −z, 3 = −x): from the body face (d0) out to d1, width w, eave height ye
export function baosha(g, F, o) {
  const M = mats(g, o.M), d0 = o.d0, d1 = o.d1, w = o.w, ye = o.ye != null ? o.ye : F.eTop, yb = F.yt, rh = o.rise || 1.5, ov = 0.9;
  const grp = new THREE.Group(); grp.rotation.y = (o.dir || 0) * Math.PI / 2; g.add(grp);
  const A = (geo, m, c) => add(grp, geo, m, c);
  for (const s of [-1, 1]) A(new THREE.CylinderGeometry(0.2, 0.22, ye - yb, 12).translate(s * (w / 2 - 0.25), (ye + yb) / 2, d1 - 0.3), M.lacquer);
  A(new THREE.BoxGeometry(w, 0.45, 0.32).translate(0, ye - 0.05, d1 - 0.3), M.caihua);   // 额枋
  for (const s of [-1, 1]) A(new THREE.BoxGeometry(0.32, 0.45, d1 - d0).translate(s * (w / 2 - 0.25), ye - 0.05, (d0 + d1) / 2 - 0.15), M.caihua);
  A(new THREE.BoxGeometry(w - 0.3, 0.2, d1 - d0).translate(0, ye + 0.25, (d0 + d1) / 2 - 0.15), M.caihua);   // 斗栱 / 垫板 band (simplified)
  // gable roof along the projection: two slopes, ridge at x = 0, from the body (d0 − 0.6, tucked under the main eave) out past d1
  const hw = w / 2 + ov, z0 = d0 - 0.6, z1 = d1 + ov * 0.8, y1 = ye + 0.5, y2 = y1 + rh;
  const pos = [], idx = [];
  const P = (x, y, z) => (pos.push(x, y, z), pos.length / 3 - 1);
  for (const s of [-1, 1]) { const a = P(s * hw, y1 - 0.1, z0), b = P(s * hw, y1 - 0.1, z1), c = P(0, y2, z1), d = P(0, y2, z0); idx.push(a, b, c, a, c, d, c, b, a, d, c, a); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
  A(rg, M.glaze);
  // ribs (筒瓦) down each slope, ridge, 山花 board at the gable end
  for (const s of [-1, 1]) for (let i = 0; i <= 8; i++) { const z = z0 + 0.3 + (i / 8) * (z1 - z0 - 0.4); A(new THREE.CylinderGeometry(0.06, 0.06, Math.hypot(hw, rh), 5).rotateZ(s * (Math.PI / 2 - Math.atan2(rh, hw))).translate(s * hw / 2, (y1 + y2) / 2 - 0.02, z), M.glaze, false); }
  A(new THREE.BoxGeometry(0.34, 0.42, z1 - z0 + 0.2).translate(0, y2 + 0.12, (z0 + z1) / 2), M.glaze);
  const sh = new THREE.Shape([new THREE.Vector2(-hw + 0.2, y1 - 0.05), new THREE.Vector2(hw - 0.2, y1 - 0.05), new THREE.Vector2(0, y2 - 0.1)]);
  A(new THREE.ShapeGeometry(sh).translate(0, 0, z1 - 0.25), M.glaze, false);   // 山花 board in the roof glaze (was plain red, 2026-12-17)
  A(new THREE.BoxGeometry(w + 2 * ov - 0.2, 0.08, z1 - z0).translate(0, y1 - 0.16, (z0 + z1) / 2), M.dark, false);   // soffit
  // floor slab of the 抱厦 at the 台明 level
  A(new THREE.BoxGeometry(w, 0.12, d1 - d0 + 0.2).translate(0, yb - 0.06, (d0 + d1) / 2), M.marble, false);
}
