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
  while (performance.now() - t0 < 60000) { await frames(3); const k = d.streamer.bld.filter((e) => e.group).length + d.streamer.areas.filter((a) => a.state === "on").length; if (k === last) { if (++still >= 3) break; } else { still = 0; last = k; } }
  await sleep(v.wait || 1200); await frames(3);
  const shot = (fmt) => { R.render(d.scene, d.camera); return [R.info.render.calls, R.domElement.toDataURL(fmt || "image/png")]; };
  // off / on / off again drawn back to back in the same task (no frame in between): a pixel counts as a leak only where off ≠ on while
  // the two off renders agree (anything animated between renders — 2026-12-23 r3_occ: 5–270 px with nothing culled — is reported as noise)
  occ.occ = false; await frames(2); const [cOff, uOff] = shot();
  occ.occ = true; const [cOn, uOn] = shot(); const I = JSON.parse(JSON.stringify(window.__bocc.info()));
  occ.occ = false; const [, uOff2] = shot(); occ.occ = true;
  const a = await pix(uOff), b = await pix(uOn), a2 = await pix(uOff2); let diff = 0, mx = 0, noise = 0;
  const E = (p, q, k) => Math.max(Math.abs(p[k] - q[k]), Math.abs(p[k + 1] - q[k + 1]), Math.abs(p[k + 2] - q[k + 2]));
  for (let k = 0; k < a.length; k += 4) { const n = E(a, a2, k) > 24; if (n) noise++; const e = E(a, b, k); if (e > 24 && !n) { diff++; if (e > mx) mx = e; } }
  out.poses.push({ name: v.name, inCourt: I.inCourt, culled: I.culled, tested: I.tested, callsOff: cOff, callsOn: cOn, diffPx: diff, maxDiff: mx, noisePx: noise });
  if (diff > 0 || v.shot) { occ.occ = false; out.shots["occoff_" + v.name] = shot("image/jpeg")[1]; occ.occ = true; out.shots["occon_" + v.name] = shot("image/jpeg")[1]; }
  R.render = r0;
}
return out;
