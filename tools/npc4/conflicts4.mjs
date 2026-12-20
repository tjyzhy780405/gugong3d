// node: people closer than the body limit, every 0.1 game min over all 10 days (calendar days 0…9, absolute game minutes): same group < 0.7 m,
// different groups < 1.0 m; two people resting on furniture (lying / sitting on the same bed, 炕, a chair beside a bed) down to 0.5 m;
// |Δy| ≥ 1.5 m = different levels; getting onto / off furniture next to someone resting there is allowed. Hidden (off stage) skipped.
import { built } from "./sched4.mjs";
import * as D from "/tmp/nm4/npcday.mjs";
const P = []; built.forEach((GB) => GB.g.members.forEach((m, k) => P.push({ GB, k, gid: GB.g.id, name: m.name })));
const conf = new Map(); let n = 0, samples = 0; const STEP = +(process.env.STEP || 0.1), A0 = +(process.env.A0 || 0), A1 = +(process.env.A1 || 14400);
const onF = (m) => m.seg && m.seg.kind === "move" && m.seg.P.lin.some((r) => m.arc >= r[0] - 0.3 && m.arc <= r[1] + 0.3), rest = (m) => m.act === "lie" || m.act === "sit" || m.act === "write" || m.act === "swing";
for (let t = A0; t < A1; t += STEP) {
  samples++;
  const S = P.map((p) => D.memberAtDay(p.GB, p.k, t));
  for (let i = 0; i < P.length; i++) { const a = S[i]; if (a.hidden) continue;
    for (let j = i + 1; j < P.length; j++) { const b = S[j]; if (b.hidden) continue; const dx = a.x - b.x; if (dx > 1 || dx < -1) continue; if (Math.abs(a.y - b.y) > 1.5) continue;
      if ((onF(a) && rest(b)) || (onF(b) && rest(a)) || (onF(a) && onF(b))) continue;
      const d = Math.hypot(a.x - b.x, a.z - b.z), lim = rest(a) && rest(b) && a.seated && b.seated ? 0.5 : P[i].gid === P[j].gid ? 0.7 : 1.0;
      if (d < lim) { n++; const key = P[i].gid + "." + P[i].k + " " + P[j].gid + "." + P[j].k; const c = conf.get(key) || { n: 0, t0: t, d: 9 }; c.n++; c.t1 = t; if (d < c.d) { c.d = d; c.at = ["day" + (Math.floor(t / 1440) + 1), D.fmt(t), +a.x.toFixed(1), +a.z.toFixed(1), a.act, b.act]; } conf.set(key, c); }
    } }
}
console.log("people", P.length, "samples", samples, "CONFLICT samples", n, "pairs", conf.size);
for (const [k, c] of [...conf].sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(" ", k, c.n, "min", c.d.toFixed(2), JSON.stringify(c.at));
