// night floor tuning: same views, several (ambient floor, key light floor) pairs
const d = window.__dbg, n = window.__npc, S = window.__sky, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; }, out = [];
for (const [name, day, t, cam, look] of [["plaza_0000", 4, "00:00", [0, 4, -300], [0, 16, -400]], ["yimei_1951", 2, "19:51", [-33.2, 1.9, -849.4], [-39.6, 1.6, -855.2]]]) {
  n.setRate(0); n.setAbs((day - 1) * 1440 + hm(t)); d.env.mode = "manual"; d.env.manualMin = hm(t);
  await d.tpGo({ n: "s", p: [cam[0], 0, cam[2]], yaw: 0, pitch: 0 }); d.player.place(cam[0], 0, cam[2], 0, 0); n.setAbs((day - 1) * 1440 + hm(t));
  const P = new d.THREE.Vector3(...cam), L = new d.THREE.Vector3(...look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  for (const [a, k] of [[0, 0], [0.45, 0.22], [0.8, 0.4], [1.1, 0.55]]) { S.nightAmb = a; S.nightKey = k; S.twilightAmb = Math.min(0.32, a); await frames(30); n.captionAt(performance.now()); await window.__pshot(`tune_${name}_a${a}_k${k}`); out.push({ name, a, k, floor: S.lastFloor }); }
  R.render = r0;
}
return { out };
