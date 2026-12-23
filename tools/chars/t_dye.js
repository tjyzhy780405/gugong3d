// 太监模型 染色对照: one row, each person standing (kind + over as in js/npccast.js / npcevents.js), front + 3/4 views; CPU-skinned NaN count
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const G = await import("/js/npcglb.js"); await G.loadModel("eunuch"); await G.loadModel("guard");
d.env.mode = "manual"; d.env.manualMin = 11 * 60; n.GLB_PROC.clear(); n.gap = 1.2;
await d.tpGo({ n: "dye", p: [0, 0, -54], yaw: 0, pitch: 0 }); d.player.place(0, 0, -54, 0, 0);
n.setRate(0); n.lineup.length = 0;
const WATCH = { robe: 0x24343a, coat: 0x1a2428, prop: "lantern" };
const list = [["eunuch", "太监", "默认"], ["eunuch", "园户", "robe 4a5a4a", { robe: 0x4a5a4a }], ["eunuch", "打更", "WATCH", WATCH], ["eunuch", "仪仗", "8a2a24", { robe: 0x8a2a24, coat: 0x2a1a18 }], ["guard", "侍卫", "默认"], ["guard", "侍卫", "背面"]];
const L = n.show(0, -60, list.map(() => "stand"), list); await frames(4); n.settle(40, 0.1, false);
for (const a of L) if (a.gfig) { a.gfig.mesh.visible = true; a.fig.mesh.visible = false; }
L[5].root.rotation.y = Math.PI;
const T = d.THREE, V = new T.Vector3(), stats = [];
for (const a of L) { if (!a.gfig) { stats.push({ name: a.name, glb: false }); continue; } const m = a.gfig.mesh; m.updateMatrixWorld(true); m.skeleton.update(); const PA = m.geometry.attributes.position; let nan = 0;
  for (let k = 0; k < PA.count; k += 2) { V.fromBufferAttribute(PA, k); m.boneTransform(k, V); if (!isFinite(V.x + V.y + V.z)) nan++; } stats.push({ name: a.name, role: a.role, verts: PA.count, nan, mat: m.material.name }); }
const out = [];
for (const [name, cam, look] of [["row", [0, 1.4, -55.2], [0, 0.95, -60]], ["guard_close", [1.8, 1.45, -57.7], [1.8, 1.0, -60]], ["eun_close", [-0.6, 1.45, -57.6], [-0.6, 1.0, -60]]]) {
  const P = new T.Vector3(...cam), LK = new T.Vector3(...look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(LK); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  await frames(12); out.push({ name, calls: R.info.render.calls, tris: R.info.render.triangles, programs: R.info.programs.length });
  if (window.__pshot) await window.__pshot(name);
}
R.render = r0; return { out, stats, G: { eunuch: G.GLBS.eunuch, guard: G.GLBS.guard } };
