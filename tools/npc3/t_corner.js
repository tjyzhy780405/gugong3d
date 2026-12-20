// 随机时辰 × 角落: set the 宫中 clock to the given minute, go to the corner, find the people the schedule puts there, stand 5–7 m from the
// nearest one, check it is drawn (mesh + 姓名牌) where the schedule says, watch it 2 s real time (×1), screenshot. CFG = [[label, minute, corner]]
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const BOX = { 东六宫: [57, -870, 172, -703], 西六宫: [-172, -870, -57, -703], 御花园: [-90, -945, 90, -829], 宁寿宫区: [222, -935, 366, -515] };
const out = [], shots = {};
const W = d.world, inside = (x, y, z) => { let hit = false; W.near(x, z, 0.2, (b) => { if (!hit && x > b[0] - 0.15 && x < b[3] + 0.15 && z > b[2] - 0.15 && z < b[5] + 0.15 && y > b[1] - 0.1 && y < b[4] + 0.1) hit = true; }); return hit; };
const los = (a, b) => { for (let i = 1; i < 24; i++) { const t = i / 24; if (inside(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)) return false; } return true; };
function viewPoint(p, yaw, y0, near) {   // a camera spot with a clear view of p: in front first, then around; nearer when indoors
  for (const dist of near ? [3.2, 2.4, 1.8] : [6, 4.5, 3.2, 2.4]) for (const da of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3, 3.14]) {
    const a = yaw + da, x = p.x + Math.sin(a) * dist, z = p.z + Math.cos(a) * dist, e = [x, y0 + 1.5, z], t = [p.x, y0 + 1.0, p.z];
    if (!inside(...e) && los(e, t)) return [x, z];
  }
  return [p.x + Math.sin(yaw) * 2, p.z + Math.cos(yaw) * 2];
}
for (const [label, min, corner] of JSON.parse(CFG)) {
  R.render = () => {};
  n.setRate(0); n.setTime(min); await frames(2);
  const b = BOX[corner], inb = (a) => a.root.visible && a.m && !a.m.hidden && a.m.x >= b[0] && a.m.x <= b[2] && a.m.z >= b[1] && a.m.z <= b[3];
  const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2;
  const found = n.actors.filter(inb);
  const pick = found.slice().sort((p, q) => (p.m.seated ? 1 : 0) - (q.m.seated ? 1 : 0) || (q.m.moving ? 1 : 0) - (p.m.moving ? 1 : 0) || Math.hypot(p.m.x - cx, p.m.z - cz) - Math.hypot(q.m.x - cx, q.m.z - cz))[0];
  const row = { label, time: min, corner, count: found.length, names: found.map((a) => a.name + (a.m.seated ? "(" + a.m.act + ")" : a.m.moving ? "(走)" : "(" + a.m.act + ")")).join("、") };
  if (!pick) { row.ok = false; out.push(row); continue; }
  const m = pick.m, yaw = pick.root.rotation.y;
  await d.tpGo({ n: "npc", p: [m.x + Math.sin(yaw) * 4, 0, m.z + Math.cos(yaw) * 4], yaw: 0, pitch: 0 });
  n.setRate(1); const p0 = pick.root.position.clone(), c0 = n.clock.min; let k = 0; while (n.clock.min - c0 < 2 && k++ < 300) await frames(1);
  n.setRate(0); await frames(3);
  const p1 = pick.root.position, sch = n.at(pick.gid, pick.k, n.clock.min), err = Math.hypot(p1.x - sch.x, p1.z - sch.z);
  const cam = d.camera; const eyeY = (m.y || 0) + (m.seated ? 1.5 : 1.6);
  const [ex, ez] = viewPoint(p1, pick.root.rotation.y, p1.y, !!m.seated || p1.y > 0.4);
  d.player.place(ex, 0, ez, 0, 0); await frames(3); n.captionAt(performance.now()); R.render = r0;
  cam.position.set(ex, eyeY, ez); cam.lookAt(p1.x, (m.y || 0) + (m.act === "lie" ? 0.6 : 1.1), p1.z); cam.updateMatrixWorld();
  d.renderer.compile && d.renderer.compile(d.scene, cam);
  shots[label] = d.snap(0.82).u;
  Object.assign(row, { ok: pick.fig.mesh.visible && pick.plate.visible && err < 0.05, who: pick.name + " · " + pick.role, act: sch.act, moved: +p0.distanceTo(p1).toFixed(2), schedErr: +err.toFixed(3),
    meshVis: pick.fig.mesh.visible, plateVis: pick.plate.visible, cap: n.caption && n.caption.text });
  out.push(row);
}
R.render = r0;
return { out, shots };
