// zoomed occupancy map with a 1 m grid and labels: red = blocked (R 0.3 at that floor), grey = floor height, from floor level Y0
await labDoorsOpen(L);
const CAST = await import("/js/npccast.js"); L.W.remove("npcprops"); L.W.add([...CAST.PROPS.qqm, ...CAST.PROPS.chairs, ...CAST.PROPS.bed], "npcprops");
const out = {};
for (const [n, [x0, z0, x1, z1, res, y0, px]] of Object.entries(MAPS)) {
  const w = Math.round((x1 - x0) / res), h = Math.round((z1 - z0) / res), k = px || 4, cv = document.createElement("canvas"); cv.width = w * k + 40; cv.height = h * k + 20;
  const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + (i + 0.5) * res, z = z0 + (j + 0.5) * res, f = L.floorAt(x, z, y0, 0.05), b = L.blocked(x, z, f, 0.3), b0 = L.blocked(x, z, f, 0.05);
    g.fillStyle = b0 ? "rgb(150,20,20)" : b ? "rgb(240,150,150)" : `rgb(${Math.max(60, 230 - f * 60)},${Math.max(60, 230 - f * 60)},${Math.max(60, 230 - f * 60)})`; g.fillRect(40 + i * k, j * k, k, k);
  }
  g.fillStyle = "#00f"; g.font = "11px sans-serif";
  for (let x = Math.ceil(x0); x <= x1; x++) { const X = 40 + (x - x0) / res * k; g.fillRect(X, 0, 1, h * k); g.fillText(String(x), X + 1, h * k + 12); }
  for (let z = Math.ceil(z0); z <= z1; z++) { const Y = (z - z0) / res * k; g.fillRect(40, Y, w * k, 1); g.fillText(String(z), 1, Y + 4); }
  out[n] = cv.toDataURL("image/png");
}
return out;
