// screenshots: for each view, set the 宫中 clock, teleport the player near (zone + halls load), let poses settle, render from a camera
const d = window.__dbg, n = window.__npc, C = JSON.parse(CFG), shots = {}, info = {}; window.__noAdapt = true;
const R = d.renderer, r0 = R.render.bind(R); R.render = () => {};   // frames run without drawing; only the shot is drawn
for (const v of C) {
  n.setRate(0); n.setTime(v.t);
  await d.tpGo({ n: "npc", p: [v.p[0], 0, v.p[1]], yaw: v.yaw || 0, pitch: 0 });
  if (v.run) { n.setRate(v.run); n.setTime(v.t - (v.lead || 1.5)); let k = 0; while (n.clock.min < v.t && k++ < 400) await frames(1); }   // run: play up to t so doors / gaits are live
  n.setRate(0); n.setTime(v.t); await frames(v.wait || 10);
  const cam = d.camera; if (v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
  cam.position.set(v.cam[0], v.cam[1], v.cam[2]); cam.lookAt(v.cam[3], v.cam[4], v.cam[5]); cam.updateMatrixWorld();
  R.render = r0; d.renderer.compile && d.renderer.compile(d.scene, cam); shots[v.name] = d.snap(0.88).u; R.render = () => {}; const i = d.info();
  info[v.name] = { calls: i.render.calls, tris: i.render.triangles, cap: n.caption && n.caption.text, vis: n.actors.filter((a) => a.fig.mesh.visible).map((a) => a.name).join(",") };
  if (v.fov) { cam.fov = 70; cam.updateProjectionMatrix(); }
}
return { shots, info };
