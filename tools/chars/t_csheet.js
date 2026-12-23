// 人物模型 近景对照: CS = {kind, name, acts:[…], x, z, hour, views:[[name, cam, look]]}; a row of the model in each pose + one procedural figure of the
// same kind (last), at the spawn square; CPU-skinned stats per pose (lowest vertex, NaN) for the 穿模 check
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R), S = JSON.parse(CS); window.__noAdapt = true;
const G = await import("/js/npcglb.js"); await G.loadModel(S.kind);
if (S.hour != null) { d.env.mode = "manual"; d.env.manualMin = S.hour * 60; }
n.GLB_PROC.clear(); n.gap = S.gap || 1.4;
await d.tpGo({ n: "sheet", p: [S.x, 0, S.z + 6], yaw: 0, pitch: 0 }); d.player.place(S.x, 0, S.z + 6, 0, 0);
n.setRate(0); n.lineup.length = 0;
const list = S.acts.map((a) => [S.kind, S.name, a]).concat([[S.kind, "程序化", "对照"]]);
const L = n.show(S.x, S.z, S.acts.concat(["stand"]), list);
const P0 = L[L.length - 1]; if (P0.gfig) { P0.gfig.mesh.visible = false; P0.gfig = null; }
await frames(4);
n.settle(50, 0.1, false); for (const [i, a] of L.entries()) if (S.acts[i] === "walk") { a.anim.set("walk"); for (let k = 0; k < 30; k++) { a.anim.advance(0.2); a.anim.update(0.1); } }
for (const [i, a] of L.entries()) if (S.acts[i] === "lie") a.root.position.y = 0.0;
for (const a of L) if (a.gfig) { a.gfig.mesh.visible = true; a.fig.mesh.visible = false; }
const T = d.THREE, V = new T.Vector3(), stats = [];
for (const [i, a] of L.entries()) { if (!a.gfig) continue; const m = a.gfig.mesh; m.updateMatrixWorld(true); m.skeleton.update(); const PA = m.geometry.attributes.position, inv = a.root.matrixWorld.clone().invert(); let mn = 9, mx = -9, nan = 0, below = 0;
  for (let k = 0; k < PA.count; k += 3) { V.fromBufferAttribute(PA, k); m.boneTransform(k, V); V.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (!isFinite(V.y)) { nan++; continue; } mn = Math.min(mn, V.y); mx = Math.max(mx, V.y); if (V.y < -0.02) below++; }
  stats.push({ act: S.acts[i], minY: +mn.toFixed(3), maxY: +mx.toFixed(3), nan, belowFloor: below }); }
const out = [];
for (const [name, cam, look, yaw] of S.views) {
  for (const a of L) a.root.rotation.y = yaw || 0; for (const a of L) if (a.gfig) { a.gfig.mesh.updateMatrixWorld(true); }
  const P = new T.Vector3(...cam), LK = new T.Vector3(...look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(LK); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  await frames(12); out.push({ name, calls: R.info.render.calls, tris: R.info.render.triangles });
  if (window.__pshot) await window.__pshot(name);
}
R.render = r0; return { out, stats, glb: G.GLBS[S.kind], shown: L.map((a) => [a.name, a.role, !!(a.gfig && a.gfig.mesh.visible)]) };
