// NPC 二期 schedule self-check (node): copy js/npcday.js and js/npcroutes.js next to this file as npcday.mjs / npcroutes.mjs, then `node check_conflicts.mjs`.
// Prints each line's timeline and every moment two NPCs come closer than 0.9 m (same line) / 1.6 m (different lines), sampled every 0.1 game min.
import { LINES, buildLine, memberAt, fmt, pinWalks } from "./npcday.mjs";
import { ROUTES } from "./npcroutes.mjs";
const Bs = LINES.map((L) => buildLine(L, ROUTES));
for (const B of Bs) { console.log("LINE", B.L.id, "path", B.total.toFixed(1)); for (const e of B.tl) console.log(" ", e.kind, fmt(e.t0), "→", fmt(e.t1), e.kind === "walk" ? e.st.walk + " " + (e.s1 - e.s0).toFixed(1) + " m" : "", (e.t1 - e.t0).toFixed(1) + " min"); }
// NPC–NPC proximity across lines, every 0.1 game min
const conf = []; 
for (let t = 0; t < 1440; t += 0.1) {
  const P = []; Bs.forEach((B, li) => B.L.members.forEach((m, k) => { const r = memberAt(B, k, t); if (!r.hidden) P.push([li, k, r.x, r.z, r.y]); }));
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; const d = Math.hypot(a[2] - b[2], a[3] - b[3]); if (Math.abs(a[4] - b[4]) < 1.5 && d < (a[0] === b[0] ? 0.9 : 1.6)) conf.push([fmt(t), a[0], a[1], b[0], b[1], d.toFixed(2)]); }
}
{ const g = {}; for (const c of conf) { const k = c[1] + "." + c[2] + "-" + c[3] + "." + c[4]; (g[k] = g[k] || []).push(c[0] + " " + c[5]); } console.log("CONFLICTS", conf.length); for (const k in g) console.log(" ", k, g[k].length, g[k][0], g[k][g[k].length - 1]); }
console.log("PINS", JSON.stringify(Bs.flatMap(pinWalks).map((p) => [p.line, p.step, p.k, p.pts.map((q) => q.map((v) => +v.toFixed(2)))])));
