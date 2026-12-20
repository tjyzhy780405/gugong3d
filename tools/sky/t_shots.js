// shots: LIST = [[name, day (1…10), "HH:MM", cam [x,y,z], look [x,y,z], fov?, sky?]] — NPC clock stopped at that time, the sky a manual time
// at the same minute (as the panel slider does) or sky "palace" (env mode palace) / "keep"; camera held, page screenshot (with UI)
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; }, out = [];
for (const [name, day, t, cam, look, fov, sky] of JSON.parse(LIST)) {
  n.setRate(0); n.setAbs((day - 1) * 1440 + hm(t));
  if (sky === "palace") d.env.mode = "palace"; else if (sky !== "keep") { d.env.mode = "manual"; d.env.manualMin = hm(t); }
  await d.tpGo({ n: "shot", p: [cam[0], 0, cam[2]], yaw: 0, pitch: 0 }); d.player.place(cam[0], 0, cam[2], 0, 0);
  n.setRate(1); await frames(2); n.setRate(0); n.setAbs((day - 1) * 1440 + hm(t));
  const c = d.camera, P = new d.THREE.Vector3(...cam), L = new d.THREE.Vector3(...look);
  if (fov) { c.fov = fov; c.updateProjectionMatrix(); }
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  await frames(40); n.captionAt && n.captionAt(performance.now()); await frames(4);
  const i = d.env.info; out.push({ name, palace: t, day, mode: d.env.mode, floor: window.__sky ? window.__sky.lastFloor : null, hemi: +d.env.hemi.intensity.toFixed(3), sky: String(i.bj.h).padStart(2, "0") + ":" + String(i.bj.mi).padStart(2, "0"), el: +i.el.toFixed(1), moonEl: +i.moonEl.toFixed(0), sunI: +d.env.sun.intensity.toFixed(2), exposure: +R.toneMappingExposure.toFixed(2), bint: window.__bintLights || null, calls: R.info.render.calls, tris: R.info.render.triangles });
  if (window.__pshot) await window.__pshot(name);
  R.render = r0; if (fov) { c.fov = 70; c.updateProjectionMatrix(); }
}
return { out };
