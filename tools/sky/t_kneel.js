// 跪 pose sheet: a row in the open 太和殿广场 (noon, manual sky), stand / kneel / kowtow side by side, seen from 15 m and from 6 m
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
d.env.mode = "manual"; d.env.manualMin = 12 * 60;
await d.tpGo({ n: "k", p: [0, 0, -293], yaw: 0, pitch: 0 }); d.player.place(0, 0, -293, 0, 0);
const list = [["maid", "宫女", "站"], ["maid", "宫女", "跪"], ["minister", "大臣", "站"], ["minister", "大臣", "跪"], ["zhenhuan", "甄嬛", "跪"], ["eunuch", "太监", "叩首"]];
n.gap = 1.5; n.show(0, -305, ["stand", "kneel", "stand", "kneel", "kneel", "kowtow"], list); n.settle(30, 0.1);
const shots = {};
for (const [name, cam, look] of [["kneel_sheet_15m", [6, 1.7, -290.5], [0, 0.8, -305]], ["kneel_sheet_6m", [2.5, 1.5, -299.5], [0, 0.7, -305]]]) {
  const P = new d.THREE.Vector3(...cam), L = new d.THREE.Vector3(...look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  await frames(25); await window.__pshot(name);
}
R.render = r0; return { ok: true, n: n.lineup.length };
