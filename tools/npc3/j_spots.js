// every spot of the cast (standing place, or a seat's approach point): floor and clearance (R 0.3); for a blocked one, the nearest free point
await labDoorsOpen(L);
const CAST = await import("/js/npccast.js"); L.W.remove("npcprops"); L.W.add([...CAST.PROPS.qqm, ...CAST.PROPS.chairs, ...CAST.PROPS.bed], "npcprops");
const seen = new Map();
for (const g of CAST.GROUPS) g.steps.forEach((st, si) => { for (const [k, sp] of Object.entries(st.at || {})) { const q = sp.seat ? sp.app : sp.p, key = q[0] + "," + q[1]; if (!seen.has(key)) seen.set(key, { g: g.id, si, k, q, seat: !!sp.seat, via: sp.via }); } });
const out = [];
for (const s of seen.values()) {
  const [x, z] = s.q, f = L.floorAt(x, z, 1.3, 0.05), b = L.blocked(x, z, f, 0.3);
  let fix = null;
  if (b) { let best = 1e9; for (let r = 0.05; r <= 1.5 && !fix; r += 0.05) for (let a = 0; a < 6.283; a += 0.3 / Math.max(r, 0.3)) { const xx = x + r * Math.cos(a), zz = z + r * Math.sin(a), ff = L.floorAt(xx, zz, f + 0.05, 0.05); if (Math.abs(ff - f) < 0.06 && !L.blocked(xx, zz, ff, 0.33)) { const d = r; if (d < best) { best = d; fix = [+xx.toFixed(2), +zz.toFixed(2)]; } } } }
  out.push([s.g, s.si, s.k, s.seat ? "app" : "p", [x, z], +f.toFixed(2), !!b, fix]);
}
return out.filter((r) => r[6]);
