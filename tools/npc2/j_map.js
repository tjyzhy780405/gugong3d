await labDoorsOpen(L);
const M = JSON.parse(MAPS);
const out = {}; for (const [n, a] of Object.entries(M)) out[n] = labMap(L, ...a);
return out;
