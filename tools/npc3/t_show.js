// 代表截图: SHOTS = [[name, minute, cam [x, y, z], look [x, y, z], focusName?]]; clock paused at the minute, everyone where the schedule puts them
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const out = [], shots = {};
for (const [name, t, c, l, who] of JSON.parse(SHOTS)) {
  R.render = () => {};
  n.setRate(0); n.setTime(t);
  await d.tpGo({ n: "show", p: [c[0], 0, c[2]], yaw: 0, pitch: 0 }); d.player.place(c[0], 0, c[2], 0, 0);
  n.setRate(1); const c0 = n.clock.min; let k = 0; while (n.clock.min - c0 < 0.3 && k++ < 60) await frames(1); n.setRate(0); await frames(3);
  n.captionAt(performance.now()); R.render = r0;
  const cam = d.camera; cam.position.set(c[0], c[1], c[2]); cam.lookAt(l[0], l[1], l[2]); cam.updateMatrixWorld();
  await frames(2); cam.position.set(c[0], c[1], c[2]); cam.lookAt(l[0], l[1], l[2]); cam.updateMatrixWorld();
  shots[name] = d.snap(0.86).u;
  const vis = n.actors.filter((a) => a.fig.mesh.visible && a.root.visible && a.root.position.distanceTo(cam.position) < 25).map((a) => a.name + "(" + (a.m ? a.m.act : "") + ")");
  out.push({ name, clock: +n.clock.min.toFixed(1), near: vis.join("、"), cap: n.caption && n.caption.text });
}
R.render = r0;
return { out, shots };
