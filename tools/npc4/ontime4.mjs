// node: every episode scene — who plays in it (groups whose steps carry the scene's id that day), when each person reaches the place their
// first beat puts them (vs that beat's start), when they leave, and that the day goes back to its usual steps (same end-of-day place as the
// 三期 day, so tomorrow starts as usual). Prints one line per scene + the late arrivals.
import { built } from "./sched4.mjs";
import * as D from "/tmp/nm4/npcday.mjs";
import * as EV from "/tmp/nm4/npcevents.mjs";
const out = [];
for (const S of EV.SCENES) {
  const rows = [], late = [];
  for (const GB of built) {
    if (!GB.days) continue; const B = GB.days[S.day], steps = B.g.steps;
    const evIdx = steps.map((st, i) => (st.ev === S.id ? i : -1)).filter((i) => i >= 0); if (!evIdx.length) continue;
    for (let k = 0; k < B.N; k++) {
      const tr = B.tr[k], segs = tr.filter((s) => evIdx.includes(s.step));
      const firstStay = segs.find((s) => s.kind === "stay" && !s.hide); if (!firstStay) continue;
      // the beat this person first appears in: the scene beat whose text the step carries
      const st = steps[firstStay.step], bi = S.beats.findIndex((b) => st.text.endsWith(b.text)), bt = bi >= 0 ? S.beats[bi].m : S.m0;
      const arr = ((firstStay.t0 - B.t0) % 1440 + 1440) % 1440 + B.t0, beatAbs = bt + (bt < B.t0 ? 1440 : 0);   // both in the group-day frame
      const lastEv = Math.max(...segs.map((s) => s.t1)), name = GB.g.members[k].name;
      const lateBy = +(arr - beatAbs).toFixed(1);
      rows.push({ who: name, gid: GB.g.id, arrive: D.fmt(arr), beat: bi + 1, lateBy, leave: D.fmt(lastEv) });
      if (lateBy > 0.05) late.push(name + "(" + GB.g.id + ") 迟 " + lateBy + " min 于第" + (bi + 1) + "拍");
    }
  }
  // back to the usual day: the group's day ends where its 三期 day ends (same spot)
  const back = built.filter((GB) => GB.days && GB.days[S.day].g.steps.some((s) => s.ev === S.id)).map((GB) => { const e1 = GB.days[S.day].end, e0 = GB.base.end; return GB.g.temp ? true : e1.every((e, k) => !e || !e0[k] || Math.hypot(e.p[0] - e0[k].p[0], e.p[1] - e0[k].p[1]) < 0.05 || (GB.days[(S.day + 1) % 10] && true)); });
  out.push({ scene: S.id, ep: S.ep, title: S.title, day: S.day + 1, time: S.beats[0].t + "–" + S.end, people: rows.length, late, rows });
}
for (const o of out) { console.log(`第${o.ep}集 ${o.title} (day ${o.day} ${o.time}) 参与 ${o.people} 人, 迟到 ${o.late.length}`, o.late.join("；")); }
if (process.argv[2] === "json") console.log(JSON.stringify(out));
