// node: build every group's day from js/npcroutes.js (ROUTES + baked LEGS) and print timelines, schedule warnings, unbaked legs
import { pathToFileURL } from "url"; import fs from "fs";
const R = "/workspace/work/gugong3d/repo/js/", T = "/tmp/nm/";
fs.mkdirSync(T, { recursive: true }); for (const f of ["npcday", "npccast", "npcroutes"]) fs.writeFileSync(T + f + ".mjs", fs.readFileSync(R + f + ".js", "utf8").replace(/\.js"/g, '.mjs"'));
const D = await import(T + "npcday.mjs?" + Date.now()), C = await import(T + "npccast.mjs?" + Date.now()), RT = await import(T + "npcroutes.mjs?" + Date.now());
export const built = D.buildAll(C.GROUPS, RT.ROUTES, D.tableLeg(RT.LEGS));
if (process.argv[1].endsWith("sched.mjs")) {
  const want = process.argv[2];
  let miss = 0; for (const B of built) for (const t of B.tr) for (const s of t) if (s.kind === "move" && s.P.miss) miss++;
  for (const B of built) { for (const w of B.warn) console.log("WARN", w);
    if (want && (want === "all" || want === B.g.id)) { console.log("== " + B.g.id); B.tr.forEach((t, k) => console.log(" m" + k, t.map((s) => (s.kind === "stay" ? "·" + D.fmt(s.t0) + "-" + D.fmt(s.t1) + (s.act || "") : "→" + D.fmt(s.t0) + "-" + D.fmt(s.t1) + "(" + (s.a1 - s.a0).toFixed(0) + "m)")).join(" "))); } }
  console.log("unbaked legs", miss);
}
