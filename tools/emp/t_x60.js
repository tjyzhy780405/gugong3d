// ×60 for 60 s (real) following the 皇帝 at ~6 m from day D 05:00: frames, errors, NaN, model / procedural swaps, longest frame gap
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R), S = JSON.parse(X60); window.__noAdapt = true;
const t0 = performance.now(); while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 90000) await sleep(250);
const who = n.byName("皇帝"), A0 = (S.day - 1) * 1440 + S.min; n.setRate(0); n.setAbs(A0);
const P = new d.THREE.Vector3(), L = new d.THREE.Vector3();
R.render = (s0, c0) => { const p = who.root.position, y = who.root.rotation.y; P.set(p.x + Math.sin(y + 0.6) * 6, p.y + 1.7, p.z + Math.cos(y + 0.6) * 6); L.set(p.x, p.y + 1, p.z); c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
n.setRate(60); let fr = 0, nan = 0, swaps = 0, last = who.useG, gap = 0, lt = performance.now(), modelFr = 0; const ts = performance.now(), acts = new Set();
while (performance.now() - ts < (S.secs || 60) * 1000 && !n.err) {
  await frames(1); fr++; const now = performance.now(); gap = Math.max(gap, now - lt); lt = now;
  for (const a of n.actors) { const p = a.root.position; if (!isFinite(p.x + p.y + p.z)) nan++; }
  if (who.useG !== last) { swaps++; last = who.useG; } if (who.gfig && who.gfig.mesh.visible) { modelFr++; acts.add(who.m && (who.m.moving ? "walk" : who.m.act)); }
  // keep the player (and the streamed zones) near the 皇帝
  if (fr % 20 === 0) { const p = who.root.position; d.player.place(p.x + 3, p.y, p.z + 3, 0, 0); }
}
const el = (performance.now() - ts) / 1000; n.setRate(0); R.render = r0;
return { secs: +el.toFixed(1), frames: fr, fps: +(fr / el).toFixed(2), maxFrameGapMs: Math.round(gap), gameMin: +(n.abs() - A0).toFixed(1), nan, swaps, modelFrames: modelFr, actsOnModel: [...acts], err: n.err || null, glb: n.GLB.state };
