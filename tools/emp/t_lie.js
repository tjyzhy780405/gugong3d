// 躺姿手臂: put the 皇帝 model in a real lying scene (LIEJ.day / t, e.g. 第 10 天 23:40 驾崩), try LIE variants (js/npcglb.js LIE), skin on the
// CPU and measure the hands / forearms: gap to the surface below (ray down; bed / quilt; < 0 = inside), and how many hand vertices sit inside
// the body (below the torso's top at the same x/z). Optional screenshots per view [name, camOffset (rel. to the emperor root, world), lookOffset].
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R), S = JSON.parse(LIEJ); window.__noAdapt = true;
const G = await import("/js/npcglb.js"), T = d.THREE;
const t0 = performance.now(); while (n.GLB.state !== "ready" && performance.now() - t0 < 90000) await sleep(250);
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const who = n.byName(S.who || "皇帝"), o = n.groups.find((g) => g.ms.includes(who)); let A = (S.day - 1) * 1440 + hm(S.t);
if (S.want) { for (let k = 0; k < (S.scan || 120) * 4; k++) { const m = n.at(o.g.id, who.k, A); if (m.act === S.want && !m.hidden) break; A += 0.25; } A += S.skip || 0; }
const m = n.at(o.g.id, who.k, A);
R.render = () => {}; n.setRate(0); n.setAbs(A); d.env.mode = "manual"; d.env.manualMin = A % 1440;
const c0p = [m.x + 3, m.y, m.z + 3];
await d.tpGo({ n: "shot", p: [c0p[0], 0, c0p[2]], yaw: 0, pitch: 0 }); d.player.place(c0p[0], m.y, c0p[2], 0, 0);
n.setRate(1); const cA = n.abs(); let kk = 0; while (n.abs() - cA < 0.05 && kk++ < 40) await frames(1); n.setRate(0); n.setAbs(A); R.render = r0; await frames(30);
if (S.pin) { n.pin(who, m.x, m.z, m.yaw, m.act, m.y); await frames(20); }
const a = who, mesh = a.gfig.mesh, geo = mesh.geometry, P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
const BIx = Object.fromEntries(a.gfig.bones.map((b, i) => [b.name, i]));
const wOf = (i, names) => { let w = 0; for (let c = 0; c < 4; c++) if (names.includes(SI.array[(i) * 4 + (c)])) w += SW.array[(i) * 4 + (c)]; return w; };
const HAND = [BIx.handL, BIx.handR], FORE = [BIx.foreL, BIx.foreR], ARMB = [BIx.armL, BIx.armR, ...HAND, ...FORE], TOR = [BIx.hips, BIx.spine, BIx.chest];
const hands = [], fores = [], torso = [];
for (let i = 0; i < P.count; i++) { if (wOf(i, HAND) > 0.5) hands.push(i); else if (wOf(i, FORE) > 0.5) fores.push(i); else if (wOf(i, ARMB) < 0.05 && wOf(i, TOR) > 0.6) torso.push(i); }
// surfaces below: scene meshes near the emperor, not NPCs
const npcM = new Set(); for (const x of n.actors) x.root.traverse((q) => npcM.add(q));
const ctr = a.root.getWorldPosition(new T.Vector3()), cand = []; const bb = new T.Box3();
d.scene.traverse((q) => { if (!q.isMesh || q.isInstancedMesh || npcM.has(q) || !q.visible || !q.geometry || !q.geometry.attributes.position) return; q.geometry.boundingBox || q.geometry.computeBoundingBox(); bb.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld); const tri = q.geometry.index ? q.geometry.index.count / 3 : q.geometry.attributes.position.count / 3; if (bb.distanceToPoint(ctr) < 2.5 && tri < 60000 && bb.min.distanceTo(bb.max) < 14) cand.push(q); });
const rc = new T.Raycaster(); rc.far = 1.5; const DN = new T.Vector3(0, -1, 0), V = new T.Vector3();
function skin(ids) { mesh.updateMatrixWorld(true); mesh.skeleton.update(); return ids.map((i) => { V.fromBufferAttribute(P, i); mesh.boneTransform(i, V); return V.clone().applyMatrix4(mesh.matrixWorld); }); }
function measure() {
  const tw = skin(torso), grid = new Map(), key = (x, z) => Math.round(x / 0.03) + "," + Math.round(z / 0.03);
  for (const p of tw) { const k = key(p.x, p.z); grid.set(k, Math.max(grid.get(k) ?? -9, p.y)); }
  const res = {};
  for (const [nm, ids] of [["hand", hands], ["fore", fores]]) {
    const W = skin(ids); let gmin = 9, gmax = -9, inside = 0, under = 0, hits = 0, sumG = 0, topY = -9, lowY = 9, floatV = 0;
    W.forEach((p, j) => { topY = Math.max(topY, p.y); lowY = Math.min(lowY, p.y);
      const ty = grid.get(key(p.x, p.z)); if (ty != null && p.y < ty - 0.01) inside++;
      if (j % 10) return; rc.set(new T.Vector3(p.x, p.y + 0.6, p.z), DN); const h = rc.intersectObjects(cand, false).find((x) => x.distance > 0.001);
      if (h) { hits++; const g = p.y - h.point.y; if (g < -0.005) under++; gmin = Math.min(gmin, g); gmax = Math.max(gmax, g); sumG += g; } });
    res[nm] = { n: ids.length, inside, insideFrac: +(inside / ids.length).toFixed(3), sampled: hits, under, gapMin: +gmin.toFixed(3), gapMax: +gmax.toFixed(3), gapMean: +(sumG / Math.max(1, hits)).toFixed(3), lowY: +lowY.toFixed(3), topY: +topY.toFixed(3) };
  }
  // hands' lowest point vs the lowest surface directly below the hand's lowest vertex region: per hand side
  const hw = skin(hands), L = hw.filter((p, j) => SI.array[(hands[j]) * 4 + (0)] === BIx.handL || wOf(hands[j], [BIx.handL]) > 0.5), Rr = hw.filter((p, j) => wOf(hands[j], [BIx.handR]) > 0.5);
  const cen = (arr) => arr.length ? arr.reduce((s, p) => s.add(p), new T.Vector3()).multiplyScalar(1 / arr.length) : null;
  const inv = a.root.matrixWorld.clone().invert();
  res.handCentres = [cen(L), cen(Rr)].map((c) => c && c.clone().applyMatrix4(inv)).map((c) => c && [+c.x.toFixed(3), +c.y.toFixed(3), +c.z.toFixed(3)]);
  const tb = new T.Box3().setFromPoints(tw); res.torsoBox = [tb.min, tb.max].map((v) => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]);
  return res;
}
// standing: arm vertices vs the torso's sides, in the root frame — per (height, depth) cell the torso's widest |x|; an arm vertex inside
// that (|x| smaller) is inside the robe; gap = how far out the forearm / hand sit from the robe's side
function measureSide() {
  const inv = a.root.matrixWorld.clone().invert(), tw = skin(torso).map((p) => p.applyMatrix4(inv)), grid = new Map(), key = (y, z) => Math.round(y / 0.04) + "," + Math.round(z / 0.04);
  for (const p of tw) { const k = key(p.y, p.z); grid.set(k, Math.max(grid.get(k) ?? 0, Math.abs(p.x))); }
  const res = {};
  for (const [nm, ids] of [["hand", hands], ["fore", fores]]) { const W = skin(ids).map((p) => p.applyMatrix4(inv)); let inside = 0, gs = [], cx = 0;
    for (const p of W) { const t = grid.get(key(p.y, p.z)); cx += Math.abs(p.x); if (t == null) continue; const g = Math.abs(p.x) - t; gs.push(g); if (g < -0.01) inside++; }
    gs.sort((u, v) => u - v); res[nm] = { n: ids.length, inside, insideFrac: +(inside / ids.length).toFixed(3), gapMin: gs.length ? +gs[0].toFixed(3) : null, gapMed: gs.length ? +gs[gs.length >> 1].toFixed(3) : null, absXmean: +(cx / W.length).toFixed(3) }; }
  return res;
}
const out = { candN: cand.map((q) => q.name || q.type).slice(0, 30), floorW: d.world.floorAt(ctr.x, ctr.z, ctr.y + 1), at: A, pos: [m.x, m.y, m.z], yaw: m.yaw, act: m.act, glb: !!(a.gfig.mesh.visible), cand: cand.length, nH: hands.length, nF: fores.length, nT: torso.length, root: [ctr.x, ctr.y, ctr.z], vars: [] };
for (const v of S.vars) {
  if (v.lie) Object.assign(G.LIE, v.lie); if (v.stand != null) G.STAND.z = v.stand;
  await frames(v.frames || 24);
  const r = { name: v.name, lie: JSON.parse(JSON.stringify(G.LIE)), stand: G.STAND.z, act: a.anim.act, m: S.side ? measureSide() : measure(), shots: [] };
  for (const [sn, co, lo, fov] of (v.views || [])) {
    const ry = S.rel ? a.root.rotation.y : 0, rot = (o) => [o[0] * Math.cos(ry) + o[2] * Math.sin(ry), o[1], -o[0] * Math.sin(ry) + o[2] * Math.cos(ry)], c2 = rot(co), l2 = rot(lo);
    const Pc = new T.Vector3(ctr.x + c2[0], ctr.y + c2[1], ctr.z + c2[2]), Lk = new T.Vector3(ctr.x + l2[0], ctr.y + l2[1], ctr.z + l2[2]), cam = d.camera; cam.fov = fov || 50; cam.updateProjectionMatrix();
    R.render = (s0, c1) => { c1.position.copy(Pc); c1.lookAt(Lk); c1.updateMatrixWorld(); d.env.sky.position.copy(Pc); r0(s0, c1); };
    if (S.nocap) for (const el of document.querySelectorAll("body > div")) if (/^【|：/.test(el.textContent || "") && el.childElementCount < 6 && el.id !== "tp") el.style.visibility = "hidden";
    await frames(6); if (window.__pshot) await window.__pshot(sn); r.shots.push(sn); R.render = r0; cam.fov = 70; cam.updateProjectionMatrix();
  }
  out.vars.push(r);
}
return out;
