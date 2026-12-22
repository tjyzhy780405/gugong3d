// close-up sheet: a row of 皇帝 (3D 模型) in each pose + one procedural 皇帝 + 苏培盛 for scale, at the spawn square; SHEET = {x, z, views:[[name, cam, look]], acts, hour}
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R), S = JSON.parse(SHEET); window.__noAdapt = true;
const t0 = performance.now(); while (n.GLB.state !== "ready" && performance.now() - t0 < 90000) await sleep(250);
if (S.hour != null) { d.env.mode = "manual"; d.env.manualMin = S.hour * 60; }
if (S.allGlb) n.GLB_PROC.clear();
const list = S.acts.map((a, i) => ["emperor", "皇帝", a]).concat([["emperor", "程序化", "对照"], ["supeisheng", "苏培盛", "对照"]]);
n.gap = S.gap || 1.5;
await d.tpGo({ n: "sheet", p: [S.x, 0, S.z + 6], yaw: 0, pitch: 0 }); d.player.place(S.x, 0, S.z + 6, 0, 0);
n.setRate(0);
const L = n.show(S.x, S.z, S.acts.concat(["stand", "stand"]), list);
const proc = L[S.acts.length]; proc.gfig && (proc.gfig.mesh.visible = false);
for (const a of L) a.root.position.y = S.y || 0;
await frames(4);
n.settle(40, 0.1, false); for (const a of L) if (a.anim.act === "walk" || S.acts[L.indexOf(a)] === "walk") { a.anim.set("walk"); for (let i = 0; i < 30; i++) { a.anim.advance(0.2); a.anim.update(0.1); } }
// keep the procedural one procedural
const cmpI = S.acts.length; L[cmpI].gfig && (L[cmpI].gfig = null);
const out = [];
for (const [name, cam, look] of S.views) {
  const P = new d.THREE.Vector3(...cam), LK = new d.THREE.Vector3(...look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(LK); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  await frames(12); out.push({ name, calls: R.info.render.calls, tris: R.info.render.triangles });
  if (window.__pshot) await window.__pshot(name);
}
R.render = r0; return { out, glb: n.GLB, shown: L.map((a) => [a.name, a.role, !!(a.gfig && a.gfig.mesh.visible), a.fig.mesh.visible]) };
