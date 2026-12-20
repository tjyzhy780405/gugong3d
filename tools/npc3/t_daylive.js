// 一整天实跑: ×60 from 00:00 until the 宫中 clock has gone round once; every schedule step of every group must be reached, no script error
const d = window.__dbg, n = window.__npc; d.renderer.render = () => {}; window.__noAdapt = true;
n.setTime(0); n.setRate(60); let total = 0, prev = 0, fr = 0; const seen = n.groups.map(() => new Set());
const t0 = performance.now();
while (total < 1440 && fr < 8000) {
  await frames(1); fr++; const c = n.clock.min; total += ((c - prev) + 1440) % 1440; prev = c;
  n.groups.forEach((o, i) => { for (let k = 0; k < o.ms.length; k++) { const m = n.at(o.g.id, k, c); seen[i].add(m.step); } });
}
const miss = n.groups.map((o, i) => [o.g.id, o.g.steps.length - seen[i].size, o.g.steps.map((s, j) => (seen[i].has(j) ? null : j)).filter((x) => x != null)]).filter((r) => r[1]);
return { frames: fr, gameMin: +total.toFixed(1), realS: +((performance.now() - t0) / 1000).toFixed(1), groups: n.groups.length, stepsTotal: n.groups.reduce((s, o) => s + o.g.steps.length, 0), stepsReached: seen.reduce((s, x) => s + x.size, 0), miss, err: n.err || null };
