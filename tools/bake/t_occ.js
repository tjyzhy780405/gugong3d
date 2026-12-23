// 遮挡剔除漏画检查: POSES = [{name, cam, look, stand?}] — for each pose the same frame is rendered with occlusion off and on (NPCs frozen);
// any pixel that differs means something visible was culled (a leak). Also reports culled / tested counts and draw calls both ways.
const d = window.__dbg, R = d.renderer, r0 = R.render.bind(R), V = JSON.parse(POSES); window.__noAdapt = true;
const T = d.THREE, out = { poses: [], shots: {} };
if (window.__npc) window.__npc.setRate(0);
const occ = window.__bocc.info().on;
const img = (u) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = u; });
const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
async function pix(u) { const i = await img(u); cv.width = i.width; cv.height = i.height; cx.drawImage(i, 0, 0); return cx.getImageData(0, 0, i.width, i.height).data; }
d.env.mode = "manual"; d.env.manualMin = 630;
for (const v of V) {
  R.render = () => {};
  await d.tpGo({ n: v.name, p: [v.stand ? v.stand[0] : v.cam[0], 0, v.stand ? v.stand[1] : v.cam[2]], yaw: 0, pitch: 0 });
  d.player.place(v.stand ? v.stand[0] : v.cam[0], 0, v.stand ? v.stand[1] : v.cam[2], 0, 0);
  const P = new T.Vector3(...v.cam), L = new T.Vector3(...v.look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  const t0 = performance.now(); let last = -1, still = 0;
  while (performance.now() - t0 < 60000) { await frames(6); const k = d.streamer.bld.filter((e) => e.group).length + d.streamer.areas.filter((a) => a.state === "on").length; if (k === last) { if (++still >= 4) break; } else { still = 0; last = k; } }
  await sleep(v.wait || 1200); await frames(3);
  const shot = (fmt) => { R.render(d.scene, d.camera); return [R.info.render.calls, R.domElement.toDataURL(fmt || "image/png")]; };
  occ.occ = false; await frames(2); const [cOff, uOff] = shot();
  occ.occ = true; await frames(2); const [cOn, uOn] = shot(); const I = JSON.parse(JSON.stringify(window.__bocc.info()));
  const a = await pix(uOff), b = await pix(uOn); let diff = 0, mx = 0;
  for (let k = 0; k < a.length; k += 4) { const e = Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2])); if (e > 24) diff++; if (e > mx) mx = e; }
  out.poses.push({ name: v.name, inCourt: I.inCourt, culled: I.culled, tested: I.tested, callsOff: cOff, callsOn: cOn, diffPx: diff, maxDiff: mx });
  if (diff > 0 || v.shot) { occ.occ = false; out.shots["occoff_" + v.name] = shot("image/jpeg")[1]; occ.occ = true; out.shots["occon_" + v.name] = shot("image/jpeg")[1]; }
  R.render = r0;
}
return out;
