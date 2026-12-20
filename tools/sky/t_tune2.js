// night floor tuning (final round): ?hour-style manual sky at 20:00 and 00:00, with the moon up (2026-12-22, ~55–70°, 96 % lit) and with no
// moon (2027-01-03, moon below the horizon), several (ambient floor, key-light floor) pairs; plus 倚梅园 19:51 (people) with no moon.
const d = window.__dbg, n = window.__npc, S = window.__sky, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; }, out = [];
const now1 = d.env.now;
const PAIRS = typeof TUNE !== "undefined" ? TUNE : [[0.45, 0.22], [0.65, 0.3], [0.8, 0.4], [1.0, 0.5]];
const VIEWS = [["plaza_2000_moon", 4, "20:00", [0, 4, -300], [0, 16, -400], [2026, 11, 22]], ["plaza_2000_nomoon", 4, "20:00", [0, 4, -300], [0, 16, -400], [2027, 0, 3]],
  ["plaza_0000_moon", 4, "00:00", [0, 4, -300], [0, 16, -400], [2026, 11, 22]], ["plaza_0000_nomoon", 4, "00:00", [0, 4, -300], [0, 16, -400], [2027, 0, 3]],
  ["yimei_1951_nomoon", 2, "19:51", [-33.2, 1.9, -849.4], [-39.6, 1.6, -855.2], [2027, 0, 3]]];
for (const [name, day, t, cam, look, ymd] of VIEWS.filter((v) => typeof VSEL === "undefined" || v[0].startsWith(VSEL))) {
  const base = Date.UTC(ymd[0], ymd[1], ymd[2]) - 8 * 3600000;
  d.env.now = function () { return new Date(base + this.manualMin * 60000); };
  n.setRate(0); n.setAbs((day - 1) * 1440 + hm(t)); d.env.mode = "manual"; d.env.manualMin = hm(t);
  await d.tpGo({ n: "s", p: [cam[0], 0, cam[2]], yaw: 0, pitch: 0 }); d.player.place(cam[0], 0, cam[2], 0, 0);
  n.setRate(1); await frames(2); n.setRate(0); n.setAbs((day - 1) * 1440 + hm(t));
  const P = new d.THREE.Vector3(...cam), L = new d.THREE.Vector3(...look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  for (const [a, k] of PAIRS) { S.nightAmb = a; S.nightKey = k; S.twilightAmb = Math.min(0.32, a); await frames(30); n.captionAt && n.captionAt(performance.now());
    await window.__pshot(`tune_${name}_a${a}_k${k}`); out.push({ name, a, k, moonEl: +d.env.info.moonEl.toFixed(0), floor: S.lastFloor }); }
  R.render = r0;
}
d.env.now = now1; return { out };
