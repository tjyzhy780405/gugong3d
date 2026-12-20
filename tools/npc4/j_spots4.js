// every spot of every day (standing place, a seat's approach point, an off-stage place): floor and clearance (R 0.3); a blocked one gets the nearest free point
await labDoorsOpen(L);
const CAST = await import("/js/npccast.js"), EV = await import("/js/npcevents.js");
L.W.remove("npcprops"); L.W.add([...CAST.PROPS.qqm, ...CAST.PROPS.chairs, ...CAST.PROPS.bed, ...EV.evBoxes().filter((b) => !b.win).map((b) => b.box)], "npcprops");
const seen = new Map();
for (const g of EV.ALL_GROUPS) for (let d = 0; d < 10; d++) { const v = EV.daySteps(g, d); if (!v) continue;
  v.steps.forEach((st, si) => { for (const [k, sp] of Object.entries(st.at || {})) { const q = sp.seat ? sp.app : sp.p, key = q[0] + "," + q[1]; if (!seen.has(key)) seen.set(key, { g: g.id, d, si, k, q, seat: !!sp.seat, hide: !!sp.hide, y: sp.p[2] }); } }); }
const out = [];
for (const s of seen.values()) {
  const [x, z] = s.q, yh = s.y != null && !s.seat ? s.y : 9.5, f = L.floorAt(x, z, yh + 0.05, 0.05), b = L.blocked(x, z, f, 0.3);
  let fix = null;
  if (b) { for (let r = 0.05; r <= 2.0 && !fix; r += 0.05) for (let a = 0; a < 6.283; a += 0.3 / Math.max(r, 0.3)) { const xx = x + r * Math.cos(a), zz = z + r * Math.sin(a), ff = L.floorAt(xx, zz, f + 0.05, 0.05); if (Math.abs(ff - f) < 0.06 && !L.blocked(xx, zz, ff, 0.33)) { fix = [+xx.toFixed(2), +zz.toFixed(2)]; break; } } }
  out.push([s.g, "d" + s.d, s.si, s.k, s.seat ? "app" : s.hide ? "hid" : "p", [x, z], +f.toFixed(2), !!b, fix]);
}
return { n: out.length, bad: out.filter((r) => r[7]), floors: out.filter((r) => r[4] === "hid").map((r) => [r[0], r[5], r[6]]) };
