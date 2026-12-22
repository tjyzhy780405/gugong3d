// smoke: wait for the 皇帝 model (or its failure), report state, which people carry it, acts the 皇帝 / 新帝 play over the 10 days
const n = window.__npc, t0 = performance.now();
while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 120000) await sleep(250);
await frames(3);
const acts = {};
for (const o of n.groups) for (const a of o.ms) if (a.kind === "emperor") { const S = new Set(); for (const B of (o.GB.days || [o.GB.base])) for (const s of B.tr[a.k]) S.add(s.act || s.kind); acts[a.name] = [...S]; }
return { GLB: n.GLB, bload: window.__bloadDone, bloadReady: window.__bloadReady, withModel: n.actors.filter((a) => a.gfig).map((a) => a.name), acts, err: n.err || null };
