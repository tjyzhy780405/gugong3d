// node: build every group's 10 days (js/npcday.js buildDays + js/npcevents.js) from js/npcroutes.js and print warnings / timelines.
// usage: node sched4.mjs [gid|all] [day]   (DRY=1: routes not yet baked are taken from npc4/route_cache4.json with a flat floor)
import { pathToFileURL } from "url"; import fs from "fs";
const R = "/workspace/work/gugong3d/repo/js/", T = "/tmp/nm4/";
fs.mkdirSync(T, { recursive: true }); for (const f of ["npcday", "npccast", "npcroutes", "npcevents"]) fs.writeFileSync(T + f + ".mjs", fs.readFileSync(R + f + ".js", "utf8").replace(/\.js"/g, '.mjs"'));
const q = "?" + Date.now();
const D = await import(T + "npcday.mjs" + q), C = await import(T + "npccast.mjs" + q), RT = await import(T + "npcroutes.mjs" + q), EV = await import(T + "npcevents.mjs" + q);
const ROUTES = Object.assign({}, RT.ROUTES);
if (process.env.DRY) { const rc = JSON.parse(fs.readFileSync("/workspace/work/gugong3d/tools/npc4/route_cache4.json", "utf8"));
  for (const [k, v] of Object.entries(rc)) if (!ROUTES[k]) { const n = v.nodes, len = v.len; ROUTES[k] = { len, n, y: Math.floor(len / D.DS + 3) + "*" + n[0][2] }; } }
const L0 = D.tableLeg(RT.LEGS), legFn = (f, fs, t) => (EV.taiheLeg && EV.taiheLeg(f, fs, t, L0)) || L0(f, fs, t);   // as js/npc.js (2026-12-20: 太和殿 宝座 steps)
export const built = D.buildDays(EV.ALL_GROUPS, EV.daySteps, ROUTES, legFn);
if (process.argv[1].endsWith("sched4.mjs")) {
  const want = process.argv[2], wd = process.argv[3] != null ? +process.argv[3] : null;
  let miss = 0, nw = 0;
  for (const GB of built) for (const [d, B] of (GB.days || [GB.base]).entries()) {
    for (const t of B.tr) for (const s of t) if (s.kind === "move" && s.P.miss) miss++;
    for (const w of B.warn) { nw++; console.log("WARN d" + (GB.days ? d : "-"), w); }
    if (want && (want === "all" || want === GB.g.id) && (wd == null || wd === d)) { console.log("== " + GB.g.id + " day " + d); B.tr.forEach((t, k) => console.log(" m" + k, t.map((s) => (s.kind === "stay" ? "·" + D.fmt(s.t0) + "-" + D.fmt(s.t1) + (s.hide ? "H" : "") + (s.act || "") : "→" + D.fmt(s.t0) + "-" + D.fmt(s.t1) + "(" + (s.a1 - s.a0).toFixed(0) + "m)")).join(" "))); }
  }
  console.log("warnings", nw, "unbaked legs", miss);
}
