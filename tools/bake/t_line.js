// 视平线白虚线 诊断: at one pose, score the dashes on the horizon row, then hide each top-level scene child (and the children of the
// culprit) one at a time and re-score; the object whose hiding removes the dashes is the source.
const d = window.__dbg, R = d.renderer, r0 = R.render.bind(R), v = JSON.parse(POSE); window.__noAdapt = true;
const T = d.THREE, out = { tests: [] };
if (window.__npc) window.__npc.setRate(0);
d.env.mode = "manual"; d.env.manualMin = v.min || 630;
R.render = () => {};
await d.tpGo({ n: "line", p: [v.stand[0], 0, v.stand[1]], yaw: 0, pitch: 0 });
d.player.place(v.stand[0], 0, v.stand[1], 0, 0);
const P = new T.Vector3(...v.cam), L = new T.Vector3(...v.look);
R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
const t0 = performance.now(); let last = -1, still = 0;
while (performance.now() - t0 < 60000) { await frames(3); const k = d.streamer.bld.filter((e) => e.group).length + d.streamer.areas.filter((a) => a.state === "on").length; if (k === last) { if (++still >= 3) break; } else { still = 0; last = k; } }
await sleep(1000); await frames(2);
const cam = d.camera, fw = new T.Vector3(L.x - P.x, 0, L.z - P.z).normalize().multiplyScalar(2000).add(P);
const img = (u) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = u; });
const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
async function score() {
  R.render(d.scene, cam); const u = R.domElement.toDataURL("image/png"); const i = await img(u); cv.width = i.width; cv.height = i.height; cx.drawImage(i, 0, 0);
  const W = i.width, H = i.height, D = cx.getImageData(0, 0, W, H).data, q = fw.clone().project(cam), r = Math.round((1 - (q.y + 1) / 2) * H);
  const lum = (x, y) => { y = Math.max(0, Math.min(H - 1, y)); const k = (y * W + x) * 4; return 0.3 * D[k] + 0.59 * D[k + 1] + 0.11 * D[k + 2]; };
  let n = 0; for (let x = 0; x < W; x++) { let m = 0; for (let y = r - 3; y <= r + 3; y++) m = Math.max(m, lum(x, y)); if (m > Math.max(lum(x, r - 8), lum(x, r + 8)) + 18) n++; }
  return { n, row: r };
}
const s0 = await score(); out.base = s0; out.cam = { near: cam.near, far: cam.far, fov: cam.fov };
const kids = d.scene.children.filter((o) => o.visible);
for (const o of kids) { o.visible = false; const s = await score(); o.visible = true; out.tests.push({ obj: (o.name || o.type) + "#" + o.id, type: o.type, n: s.n }); }
// lights / shadows
const sun = d.env.sun; if (sun) { const k = sun.castShadow; sun.castShadow = false; const s = await score(); sun.castShadow = k; out.tests.push({ obj: "sun.castShadow=false", n: s.n }); }
{ const k = R.shadowMap.enabled; const s = await score(); out.tests.push({ obj: "again", n: s.n }); }
// drill into the biggest drop
const worst = out.tests.filter((t) => t.obj.includes("#") && !/Light/.test(t.type)).sort((a, b) => a.n - b.n)[0];
if (worst && worst.n < s0.n * 0.5) {
  const o = d.scene.getObjectById(+worst.obj.split("#")[1]); out.drill = [];
  for (const k of o.children.slice(0, 60)) { if (!k.visible) continue; k.visible = false; const s = await score(); k.visible = true; out.drill.push({ obj: (k.name || k.type) + "#" + k.id, type: k.type, n: s.n, mat: k.material ? k.material.name || k.material.type : null }); }
}
out.snap = d.snap(0.9).u; out.shots = { line_base: out.snap }; delete out.snap;
R.render = r0;
return out;
