// smoke: 皇帝 model (loads after the loading screen), the others' load state (on demand), the acts each model character plays over the 10 days
const n = window.__npc, t0 = performance.now();
while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 120000) await sleep(250);
await frames(3);
const acts = {}, NM = ["皇帝", "新帝", "甄嬛", "华妃", "苏培盛", "皇后"];
for (const o of n.groups) for (const a of o.ms) if (NM.includes(a.name)) { const S = new Set(); for (const B of (o.GB.days || [o.GB.base])) for (const s of B.tr[a.k]) S.add(s.act || s.kind); acts[a.name] = [...S]; }
return { GLB: n.GLB, GLBS: n.GLBS, bload: window.__bloadDone, withModel: n.actors.filter((a) => a.gfig).map((a) => a.name), acts, err: n.err || null };
