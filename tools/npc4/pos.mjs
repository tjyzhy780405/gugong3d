import { built } from "/workspace/work/gugong3d/tools/npc4/sched4.mjs";
import * as D from "/tmp/nm4/npcday.mjs";
const [gid, k, d, a, b, st] = process.argv.slice(2); const GB = built.find((x) => x.g.id === gid);
for (let t = D.hm(a); t <= D.hm(b) + (D.hm(b) < D.hm(a) ? 1440 : 0); t += +(st || 5)) { const A = (+d) * 1440 + t, m = D.memberAtDay(GB, +k, A); console.log(D.fmt(t), m.x.toFixed(1), m.z.toFixed(1), m.act, m.hidden ? "H" : ""); }
