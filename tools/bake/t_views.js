// 做旧 / 剔除 / HLOD 对比: VIEWS = [{name, cam:[x,y,z], look:[x,y,z], min (sky minute, Beijing), n (frames)}]; same page, per view: draw calls,
// triangles, fps (headless, relative only), render ms, breakdown of drawn meshes by top-level group; canvas snaps → SHOTS.
const d = window.__dbg, R = d.renderer, r0 = R.render.bind(R), V = JSON.parse(VIEWS); window.__noAdapt = true;
const T = d.THREE, out = { views: [], shots: {} };
if (window.__npc) window.__npc.setRate(0);
for (const v of V) {
  R.render = () => {};
  d.env.mode = "manual"; d.env.manualMin = v.min || 630;
  await d.tpGo({ n: v.name, p: [v.stand ? v.stand[0] : v.cam[0], 0, v.stand ? v.stand[1] : v.cam[2]], yaw: 0, pitch: 0 });
  d.player.place(v.stand ? v.stand[0] : v.cam[0], 0, v.stand ? v.stand[1] : v.cam[2], 0, 0);
  R.render = r0;
  const P = new T.Vector3(...v.cam), L = new T.Vector3(...v.look), rt = [];
  let pin = true;
  R.render = (s0, c0) => { if (pin) { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); } const t = performance.now(); r0(s0, c0); rt.push(performance.now() - t); };
  // let streaming settle (kit builds one per few frames)
  const t0 = performance.now(); let last = -1, still = 0;
  while (performance.now() - t0 < (v.settle || 60000)) { await frames(3); const k = d.streamer.bld.filter((e) => e.group).length + d.streamer.areas.filter((a) => a.state === "on").length; if (k === last) { if (++still >= 3) break; } else { still = 0; last = k; } }
  await sleep(v.wait || 1500); await frames(4);
  const envKeep = d.scene.environment; if (v.diag === "noenv") d.scene.environment = null;
  rt.length = 0; const f0 = window.__frames, tt = performance.now(); await frames(v.n || 6);
  const fr = window.__frames - f0, el = (performance.now() - tt) / 1000, I = R.info.render;
  // breakdown: meshes that pass frustum + visible chain
  const cam = d.camera, fr0 = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const by = {}; let nvis = 0;
  for (const top of d.scene.children) {
    top.traverseVisible((o) => { if (!(o.isMesh || o.isPoints || o.isLine)) return; if (o.frustumCulled && !fr0.intersectsObject(o)) return; nvis++; const k = top.name || top.type; by[k] = (by[k] || 0) + 1; });
  }
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14);
  const res = { name: v.name, calls: I.calls, tris: I.triangles, frames: fr, fps: +(fr / el).toFixed(2), renderMs: +(rt.reduce((s, x) => s + x, 0) / Math.max(1, rt.length)).toFixed(1), drawnMeshes: nvis, by: top,
    programs: R.info.programs.length, tex: R.info.memory.textures, geo: R.info.memory.geometries, bake: window.__bbake ? window.__bbake.info() : null, occ: window.__bocc ? window.__bocc.info() : null,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, areas: d.streamer.areas.filter((a) => a.state === "on").map((a) => a.id), kit: d.streamer.bld.filter((e) => e.group).length };
  out.views.push(res);
  const s = d.snap(0.9); out.shots[(typeof TAG !== "undefined" ? TAG + "_" : "") + v.name] = s.u;
  if (v.diag === "noenv") d.scene.environment = envKeep;
  pin = false; R.render = r0;
}
return out;
