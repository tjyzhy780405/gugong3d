// 出生点朝北: at several 时辰, who is in view (drawn, in the frustum, 姓名牌 on), and the caption; one screenshot per time
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true; R.render = () => {};
await d.tpGo(d.TP.find((t) => /起点/.test(t.n)));
const out = [], shots = {}, THREE = window.THREE, fr = new THREE.Frustum(), M = new THREE.Matrix4();
for (const t of JSON.parse(TIMES)) {
  d.player.place(0, 0, -46, 0, 0.06); n.setRate(1); n.setTime(t - 1); let k = 0; while (n.clock.min < t && k++ < 300) await frames(1);
  n.setRate(0); await frames(3); n.captionAt(performance.now());
  const cam = d.camera; cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(M);
  const inView = n.actors.filter((a) => a.fig.mesh.visible && a.root.visible && fr.containsPoint(a.root.position.clone().setY(a.root.position.y + 1)))
    .map((a) => [a.name, a.role, +Math.hypot(a.root.position.x, a.root.position.z + 46).toFixed(1), a.plate.visible, a.m && a.m.act]);
  out.push({ t: n.clock.min.toFixed(1), inView, cap: n.caption && n.caption.text });
  R.render = r0; shots["spawn_" + String(Math.floor(t / 60)).padStart(2, "0") + String(Math.round(t % 60)).padStart(2, "0")] = d.snap(0.85).u; R.render = () => {};
}
R.render = r0;
return { out, shots };
