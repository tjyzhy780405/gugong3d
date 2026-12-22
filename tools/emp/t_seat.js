// 坐姿穿模: seat the 皇帝 model (sit / write), skin its vertices on the CPU and count the robe's back-panel vertices below the seat top (0.48 m)
// with the fix (robe-back bone squashed) and without it (scale 1). Then side / back screenshots (SHEET-like views given in SEAT.views).
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R), S = JSON.parse(SEAT); window.__noAdapt = true;
const t0 = performance.now(); while (n.GLB.state !== "ready" && performance.now() - t0 < 90000) await sleep(250);
d.env.mode = "manual"; d.env.manualMin = 11 * 60; n.gap = 2.0;
await d.tpGo({ n: "seat", p: [0, 0, -54], yaw: 0, pitch: 0 }); d.player.place(0, 0, -54, 0, 0); n.setRate(0);
const L = n.show(0, -60, ["sit", "write", "stand"], [["emperor", "皇帝", "sit"], ["emperor", "皇帝", "write"], ["emperor", "皇帝", "stand"]]);
await frames(4); n.settle(60, 0.1, false); await frames(6);
const V = new d.THREE.Vector3(), res = {};
function count(a, seat) {
  const m = a.gfig.mesh; m.updateMatrixWorld(true); m.skeleton.update(); const P = m.geometry.attributes.position, inv = a.root.matrixWorld.clone().invert();
  let back = 0, below = 0, minY = 9;
  for (let i = 0; i < P.count; i++) { const y0 = P.getY(i), z0 = P.getZ(i); if (!(y0 < 0.9 && y0 > 0.2 && z0 < -0.06)) continue; back++;
    V.fromBufferAttribute(P, i); m.boneTransform(i, V); V.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (V.y < seat) below++; minY = Math.min(minY, V.y); }
  return { back, below, minY: +minY.toFixed(3) };
}
for (const [i, nm] of [[0, "sit"], [1, "write"]]) { const a = L[i], rb = a.gfig.bones.find((b) => b.name === "robeB");
  const sc = rb.scale.y, py = rb.position.y; res[nm] = { scale: +sc.toFixed(3), up: +(py - 0.05).toFixed(3), fixed: count(a, 0.48), fixed46: count(a, 0.46) }; rb.scale.y = 1; rb.position.y = 0.05; res[nm].unfixed = count(a, 0.48); rb.scale.y = sc; rb.position.y = py; }
for (const a of L) a.frozen = true;
const out = [];
for (const [name, cam, look, off] of S.views) {
  for (const a of L.slice(0, 2)) { const rb = a.gfig.bones.find((b) => b.name === "robeB"); rb.scale.y = off ? 1 : res.sit.scale; rb.position.y = off ? 0.05 : 0.05 + res.sit.up; }
  const P = new d.THREE.Vector3(...cam), LK = new d.THREE.Vector3(...look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(LK); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  await frames(10); out.push(name); if (window.__pshot) await window.__pshot(name);
}
R.render = r0; return { res, out, x: L.map((a) => a.root.position.x) };
