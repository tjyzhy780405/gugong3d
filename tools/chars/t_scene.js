// 人物模型 场景截图 (tools/emp/t_emp.js + waits for the person’s own model, which loads on demand): LIST = [{name, day (1…10), t "HH:MM", who, scan (min to search forward for `want`: "walk"|act), dist, h, az (deg, 0 = in front),
// lookY, fov, sky ("palace" | "keep" | default manual = same minute), cam/look (absolute, optional)}]. NPC clock stopped; page screenshot.
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const t0 = performance.now(); while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 90000) await sleep(250);
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; }, out = [];
for (const S of JSON.parse(LIST)) {
  const who = n.byName(S.who || "皇帝"), o = n.groups.find((g) => g.ms.includes(who));
  let A = (S.day - 1) * 1440 + hm(S.t);
  if (S.want) { for (let k = 0; k < (S.scan || 60) * 4; k++) { const m = n.at(o.g.id, who.k, A); if ((S.want === "walk" ? m.moving : m.act === S.want) && !m.hidden) break; A += 0.25; } A += S.skip || 0; }
  const m = n.at(o.g.id, who.k, A), yaw = m.yaw, az = ((S.az || 0) * Math.PI) / 180;
  const cam = S.cam || [m.x + Math.sin(yaw + az) * S.dist, m.y + (S.h || 1.6), m.z + Math.cos(yaw + az) * S.dist], look = S.look || [m.x, m.y + (S.lookY != null ? S.lookY : 1.0), m.z];
  R.render = () => {}; n.setRate(0); n.setAbs(A);
  if (S.sky === "palace") d.env.mode = "palace"; else if (S.sky !== "keep") { d.env.mode = "manual"; d.env.manualMin = hm(S.t) + (A - (S.day - 1) * 1440 - hm(S.t)); }
  await d.tpGo({ n: "shot", p: [cam[0], 0, cam[2]], yaw: 0, pitch: 0 }); d.player.place(cam[0], cam[1] - 1.6, cam[2], 0, 0);
  n.setRate(1); const c0 = n.abs(); let k = 0; while (n.abs() - c0 < 0.05 && k++ < 40) await frames(1); n.setRate(S.rate != null ? S.rate : 0); n.setAbs(A); R.render = r0;
  const c = d.camera, P = new d.THREE.Vector3(...cam), L = new d.THREE.Vector3(...look);
  if (S.fov) { c.fov = S.fov; c.updateProjectionMatrix(); }
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  { const st = n.GLBS[who.kind]; const t1 = performance.now(); while (st && !["ready", "failed"].includes(st.state) && performance.now() - t1 < 90000) await frames(5); }
  await frames(S.wait || 30); n.captionAt && n.captionAt(performance.now()); await frames(3);
  const near = n.actors.filter((a) => a.root.visible && a.root.position.distanceTo(who.root.position) < 6 && a !== who).map((a) => a.name + ":" + (a.m ? (a.m.moving ? "walk" : a.m.act) : "?"));
  out.push({ name: S.name, abs: +A.toFixed(2), at: (S.day) + "d " + String(Math.floor((A % 1440) / 60)).padStart(2, "0") + ":" + String(Math.floor(A % 60)).padStart(2, "0"), who: who.name, act: m.moving ? "walk" : m.act, pos: [+m.x.toFixed(2), +m.y.toFixed(2), +m.z.toFixed(2)], glbShown: !!(who.gfig && who.gfig.mesh.visible), glbState: n.GLBS[who.kind] && n.GLBS[who.kind].state, procShown: who.fig.mesh.visible, dist: +P.distanceTo(who.root.position).toFixed(1), near, calls: R.info.render.calls, tris: R.info.render.triangles, hemi: +d.env.hemi.intensity.toFixed(3), cap: (n.caption && n.caption.text || "").slice(0, 60) });
  if (window.__pshot) await window.__pshot(S.name);
  R.render = r0; if (S.fov) { c.fov = 70; c.updateProjectionMatrix(); }
}
return { out, glbs: n.GLBS };
