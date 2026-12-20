// 四期 逐集实跑: EPS = [[name, sceneId, "HH:MM" (shot time), cam [x,y,z], look [x,y,z], [[人名, 期望动作] …]]]
// For each episode: (1) beat by beat — jump to the middle of every beat (clock stopped), camera at the scene: caption must be this scene and
// this beat, and the people of the beat are where / doing what their steps say (act + distance to the spot); (2) the shot at the given time;
// (3) one hour after the scene ends: nobody of it is still on a scene step (back to the day). Rendering only for the shot.
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const out = [], shots = {}, hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const stepOf = (m) => (m && m.B && m.B.g.steps[m.step]) || null;
async function goto(A, cam, look) {
  R.render = () => {}; n.setRate(0); n.setAbs(A);
  await d.tpGo({ n: "ep", p: [cam[0], 0, cam[2]], yaw: 0, pitch: 0 }); d.player.place(cam[0], 0, cam[2], 0, 0);
  n.setRate(1); const c0 = n.abs(); let k = 0; while (n.abs() - c0 < 0.2 && k++ < 60) await frames(1); n.setRate(0); n.setAbs(A); await frames(3);
  const c = d.camera; c.position.set(cam[0], cam[1], cam[2]); c.lookAt(look[0], look[1], look[2]); c.updateMatrixWorld(); n.captionAt(performance.now());
}
for (const [name, sid, t, cam, look, expect] of JSON.parse(EPS)) {
  const S = n.SCENES.find((s) => s.id === sid), day0 = S.day * 1440, rec = { name, scene: sid, ep: S.ep, title: S.title, beats: [], shot: null, after: null };
  // (1) every beat
  for (let i = 0; i < S.beats.length; i++) {
    const b = S.beats[i], e = i + 1 < S.beats.length ? S.beats[i + 1].m : S.m1, A = day0 + (b.m + e) / 2;
    await goto(A, [S.at[0], 1.7, S.at[1] + 6], [S.at[0], 1, S.at[1]]);
    const cap = n.caption || {}, people = [];
    for (const a of n.actors) { const st = stepOf(a.m); if (!st || st.ev !== sid || !a.root.visible) continue; const sp = st.at && st.at[a.k];
      people.push(a.name + ":" + (a.m.moving ? "walk" : a.m.act) + (sp && sp.p ? "@" + Math.hypot(a.m.x - sp.p[0], a.m.z - sp.p[1]).toFixed(1) : "")); }
    rec.beats.push({ i, t: b.t, capOk: cap.scene === sid && cap.beat === i, cap: (cap.text || "").slice(0, 80), people: people.join(" ") });
  }
  // (2) the shot
  const At = day0 + hm(t) + (hm(t) < S.m0 - 60 ? 1440 : 0);
  await goto(At, cam, look); R.render = r0; await frames(2);
  const c = d.camera; c.position.set(cam[0], cam[1], cam[2]); c.lookAt(look[0], look[1], look[2]); c.updateMatrixWorld(); await frames(2);
  c.position.set(cam[0], cam[1], cam[2]); c.lookAt(look[0], look[1], look[2]); c.updateMatrixWorld(); n.captionAt(performance.now());
  shots[name] = d.snap(0.86).u;
  if (window.__pshot) {   // the same view as the player sees it: caption bar + day/episode panel (render loop held on this camera)
    const P = c.position.clone(), L = new d.THREE.Vector3(look[0], look[1], look[2]);
    R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
    await frames(3); n.captionAt(performance.now()); await frames(2); await window.__pshot(name + "_ui"); R.render = r0;
  }
  const seen = n.actors.filter((a) => a.root.visible && a.fig.mesh.visible && a.root.position.distanceTo(c.position) < 30).map((a) => a.name + "(" + (a.m ? (a.m.moving ? "walk" : a.m.act) : "") + ")");
  const miss = expect.filter(([who, act]) => !n.actors.some((a) => a.name === who && a.root.visible && a.m && !a.m.moving && a.m.act === act && a.root.position.distanceTo(c.position) < 30));
  rec.shot = { clock: n.clock.min.toFixed(1), day: n.dayIdx() + 1, near: seen.join("、"), cap: n.caption && n.caption.text, expectMissing: miss };
  // (3) an hour after
  R.render = () => {}; n.setAbs(day0 + S.m1 + 60); await frames(3);
  rec.after = { stillOnScene: n.actors.filter((a) => { const st = stepOf(a.m); return st && st.ev === sid && a.root.visible; }).map((a) => a.name) };
  out.push(rec);
}
R.render = r0;
return { out, shots };
