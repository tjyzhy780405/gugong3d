// live fill sweep: VARS = [[sky, ground], …] × VIEWS (as t_views); one page load. Snaps TAG_<view>_<i>.
const d = window.__dbg, R = d.renderer, r0 = R.render.bind(R), V = JSON.parse(VIEWS), VA = JSON.parse(VARS); window.__noAdapt = true;
const T = d.THREE, out = { shots: {}, px: [] };
if (window.__npc) window.__npc.setRate(0);
for (const v of V) {
  R.render = () => {}; d.env.mode = "manual"; d.env.manualMin = v.min || 630;
  await d.tpGo({ n: v.name, p: [v.stand ? v.stand[0] : v.cam[0], 0, v.stand ? v.stand[1] : v.cam[2]], yaw: 0, pitch: 0 });
  d.player.place(v.stand ? v.stand[0] : v.cam[0], 0, v.stand ? v.stand[1] : v.cam[2], 0, 0);
  const P = new T.Vector3(...v.cam), L = new T.Vector3(...v.look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  const t0 = performance.now(); let last = -1, still = 0;
  while (performance.now() - t0 < 60000) { await frames(3); const k = d.streamer.bld.filter((e) => e.group).length + d.streamer.areas.filter((a) => a.state === "on").length; if (k === last) { if (++still >= 3) break; } else { still = 0; last = k; } }
  await sleep(1500); await frames(4);
  for (let i = 0; i < VA.length; i++) { if (window.__bkFK) { window.__bkFK.sky = VA[i][0]; window.__bkFK.ground = VA[i][1]; if (VA[i][2] != null) window.__bkFK.hemi = VA[i][2]; } await frames(3); out.shots[TAG + "_" + v.name + "_" + i] = d.snap(0.9).u; }
  R.render = r0;
}
return out;
