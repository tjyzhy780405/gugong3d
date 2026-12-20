const out = [];
for (let z = -408; z >= -419.01; z -= 0.25) { const f = L.floorAt(0, z, 9.2), f2 = L.floorAt(0, z, 12); const b = L.blocked(0, z, 9.09); out.push(z.toFixed(2) + ":" + f.toFixed(2) + "/" + f2.toFixed(2) + (b ? " B[" + b.slice(0, 6).map((v) => v.toFixed(2)).join(",") + "]" : "")); }
const bx = []; L.W.near(0, -414, 4, (b) => { if (b[4] > 9.2 && b[1] < 12) bx.push(b.slice(0, 6).map((v) => +v.toFixed(2))); });
return { out, bx: bx.slice(0, 40) };
