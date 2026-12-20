// 一整天实跑: ×60, frames until the 宫中 clock has gone round once; every timeline step of every line must be reached, no stall, no error
const d = window.__dbg, n = window.__npc; d.renderer.render = () => {}; window.__noAdapt = true;
n.setTime(0); n.setRate(60); let total = 0, prev = 0, fr = 0; const seen = n.lines.map(() => new Set()); let maxStep = 0; const last = n.actors.map((a) => a.root.position.clone());
const t0 = performance.now(), tickMs = [];
while (total < 1440 && fr < 6000) {
  await frames(1); fr++; const c = n.clock.min; total += ((c - prev) + 1440) % 1440; prev = c;
  n.lines.forEach((o, i) => { const m = n.at(o.L.id, 0, c); seen[i].add(o.B.tl.indexOf(m.e)); });
  n.actors.forEach((a, i) => { const p = a.root.position; maxStep = Math.max(maxStep, Math.hypot(p.x - last[i].x, p.z - last[i].z) / Math.max(1e-6, 1)); last[i].copy(p); });
}
return { frames: fr, gameMin: +total.toFixed(1), realS: +((performance.now() - t0) / 1000).toFixed(1), stepsReached: n.lines.map((o, i) => o.L.id + " " + seen[i].size + "/" + o.B.tl.length), err: n.err || null };
