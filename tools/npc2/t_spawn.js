// 出生点朝北 + 字幕: spawn view at 申时 16:10 (侍卫绕午门内广场), caption sequence far / near an event
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true; R.render = () => {};
await d.tpGo(d.TP.find((t) => /起点/.test(t.n))); d.player.place(0, 0, -46, 0, 0.06);
n.setRate(1); n.setTime(968.8); let k = 0; while (n.clock.min < 970.3 && k++ < 400) await frames(1);
n.setRate(0); await frames(4);
// far from every event: the rotation (desc, then a line of the same event, for each of the three lines), 5 s per item
const far = []; for (let i = 0; i < 6; i++) far.push(n.captionAt(1e6 + i * 5000).text);
const near0 = n.captionAt(2e6); const g = n.actors.find((a) => a.name === "侍卫领班").root.position;
const dist = Math.hypot(g.x - d.camera.position.x, g.z - d.camera.position.z);
// walk the player to 8 m from the guard column: the caption switches to that event
d.player.place(g.x, 0, g.z + 8, 0, 0); await frames(3);
const near = []; for (let i = 0; i < 4; i++) near.push(n.captionAt(3e6 + i * 4500));
d.player.place(0, 0, -46, 0, 0.06); await frames(2); n.captionAt(performance.now());
const vis = n.actors.filter((a) => a.fig.mesh.visible).map((a) => [a.name, +Math.hypot(a.root.position.x, a.root.position.z + 46).toFixed(1), a.plate.visible]);
R.render = r0; await frames(3);
return { far, near0: near0.focus, guardDist: +dist.toFixed(1), near: near.map((c) => [c.focus, c.text]), vis, pshot: "spawn_north" };
