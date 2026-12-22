const n = window.__npc, out = [];
for (const o of n.groups) for (const a of o.ms) if (a.kind === "emperor") (o.GB.days || [o.GB.base]).forEach((B, di) => { for (const s of B.tr[a.k]) if (["kowtow","lie","sit","write","reach","wait"].includes(s.act)) out.push([a.name, di + 1, s.act, +(s.t0/60).toFixed(2), +(s.t1/60).toFixed(2), B.g.steps[s.step] && B.g.steps[s.step].text.slice(0, 30)]); });
return out;
