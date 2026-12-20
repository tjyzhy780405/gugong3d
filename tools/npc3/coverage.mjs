// node: for each 时辰 × corner, how many people are in the corner (every 5 game min); min over the 时辰 = the worst moment
import { built } from "./sched.mjs";
import * as D from "/tmp/nm/npcday.mjs";
export const CORNERS = { 东六宫: [57, -870, 172, -703], 西六宫: [-172, -870, -57, -703], 御花园: [-90, -945, 90, -829], 宁寿宫区: [222, -935, 366, -515], 出生点前: [-40, -176, 40, -50] };
const P = []; built.forEach((B) => B.g.members.forEach((m, k) => P.push({ B, k, name: m.name })));
const rows = [];
for (let i = 0; i < 12; i++) {
  const t0 = ((i * 2 - 1 + 24) % 24) * 60, row = [D.SHICHEN[i]];
  for (const [c, b] of Object.entries(CORNERS)) {
    let mn = 99, mnOut = 99;
    for (let t = t0; t < t0 + 120; t += 5) { let cnt = 0, out = 0; for (const p of P) { const m = D.memberAt(p.B, p.k, t); if (!m.hidden && m.x >= b[0] && m.x <= b[2] && m.z >= b[1] && m.z <= b[3]) { cnt++; if (m.act === "walk" || !(m.seated)) out++; } } mn = Math.min(mn, cnt); mnOut = Math.min(mnOut, out); }
    row.push(c + " " + mn + "/" + mnOut);
  }
  rows.push(row.join("  "));
}
console.log(rows.join("\n"));
