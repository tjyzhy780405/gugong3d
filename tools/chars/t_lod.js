// 45/50 m 切换：每人站定，相机按 30→48→53→48→43 m 依次放置，读模型/程序哪个显示（滞回：近→远 50 m 才切回程序，远→近 45 m 才切模型）
const d = window.__dbg, n = window.__npc; window.__noAdapt = true;
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; }, out = [];
for (const S of JSON.parse(LIST)) {
  const who = n.byName(S.who), o = n.groups.find((g) => g.ms.includes(who)), A = (S.day - 1) * 1440 + hm(S.t), m = n.at(o.g.id, who.k, A);
  n.setRate(0); n.setAbs(A); const row = { who: S.who, act: m.moving ? "walk" : m.act, seq: [] };
  for (const D of [30, 48, 53, 48, 43]) {
    const cx = m.x + D, cz = m.z; await d.tpGo({ n: "lod", p: [cx, 0, cz], yaw: 0, pitch: 0 }); d.player.place(cx, m.y, cz, 0, 0); n.setAbs(A);
    { const st = n.GLBS[who.kind]; const t1 = performance.now(); while (st && !["ready", "failed"].includes(st.state) && performance.now() - t1 < 90000) await frames(5); }
    await frames(8);
    row.seq.push({ D, real: +Math.hypot(d.camera.position.x - who.root.position.x, d.camera.position.z - who.root.position.z).toFixed(1), glb: !!(who.gfig && who.gfig.mesh.visible), proc: who.fig.mesh.visible, st: n.GLBS[who.kind].state });
  }
  out.push(row);
}
return { out };
