// node: people closer than the body limit, every 0.1 game min over the whole day (same group < 0.7 m, different groups < 1.0 m; two people
// lying on the same bed / 炕 are allowed down to 0.5 m; |Δy| ≥ 1.5 m = different levels). Hidden (大臣 出宫) skipped.
import { built } from "./sched.mjs";
import * as D from "/tmp/nm/npcday.mjs";
const P = []; built.forEach((B) => B.g.members.forEach((m, k) => P.push({ B, k, gid: B.g.id, name: m.name })));
const conf = new Map(); let n = 0, minD = 9;
for (let t = 0; t < 1440; t += 0.1) {
  const S = P.map((p) => D.memberAt(p.B, p.k, t));
  for (let i = 0; i < P.length; i++) { const a = S[i]; if (a.hidden) continue;
    for (let j = i + 1; j < P.length; j++) { const b = S[j]; if (b.hidden || Math.abs(a.y - b.y) > 1.5) continue;
      // getting onto / off a shared bed, 炕 or a chair next to someone already lying / sitting there: allowed (furniture step, not a walk-through)
      const onF = (m) => m.seg && m.seg.kind === "move" && m.seg.P.lin.some((r) => m.arc >= r[0] - 0.3 && m.arc <= r[1] + 0.3), rest = (m) => m.act === "lie" || m.act === "sit" || m.act === "write";
      if ((onF(a) && rest(b)) || (onF(b) && rest(a)) || (onF(a) && onF(b))) continue;
      const d = Math.hypot(a.x - b.x, a.z - b.z), lim = a.act === "lie" && b.act === "lie" ? 0.5 : P[i].gid === P[j].gid ? 0.7 : 1.0;
      if (d < lim) { n++; const key = P[i].gid + "." + P[i].k + " " + P[j].gid + "." + P[j].k; const c = conf.get(key) || { n: 0, t0: t, d: 9 }; c.n++; c.t1 = t; if (d < c.d) { c.d = d; c.at = [D.fmt(t), +a.x.toFixed(1), +a.z.toFixed(1), a.act, b.act]; } conf.set(key, c); }
    } }
}
console.log("CONFLICT samples", n, "pairs", conf.size);
for (const [k, c] of [...conf].sort((a, b) => b[1].n - a[1].n)) console.log(" ", k, c.n, D.fmt(c.t0) + "–" + D.fmt(c.t1), "min", c.d.toFixed(2), JSON.stringify(c.at));
