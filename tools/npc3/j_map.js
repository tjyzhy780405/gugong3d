await labDoorsOpen(L);
const out = {}; for (const [n, a] of Object.entries(MAPS)) out[n] = labMap(L, ...a);
return out;
