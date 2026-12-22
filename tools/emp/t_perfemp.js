// 帧率 / draw calls near the 皇帝: PERF = {day, t, dist, az, h, lookY, n (frames)}; run with ?noglb (procedural, = before) and without (model).
// Headless SwiftShader: relative only. Same view, clock stopped.
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R), S = JSON.parse(PERF); window.__noAdapt = true;
const t0 = performance.now(); if (!/noglb/.test(location.search)) while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 90000) await sleep(250);
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; }, A = (S.day - 1) * 1440 + hm(S.t);
const who = n.byName("皇帝"), o = n.groups.find((g) => g.ms.includes(who)), m = n.at(o.g.id, who.k, A), yaw = m.yaw, az = (S.az * Math.PI) / 180;
const cam = [m.x + Math.sin(yaw + az) * S.dist, m.y + S.h, m.z + Math.cos(yaw + az) * S.dist], look = [m.x, m.y + S.lookY, m.z];
R.render = () => {}; n.setRate(0); n.setAbs(A); d.env.mode = "manual"; d.env.manualMin = hm(S.t);
await d.tpGo({ n: "perf", p: [cam[0], 0, cam[2]], yaw: 0, pitch: 0 }); d.player.place(cam[0], cam[1] - 1.6, cam[2], 0, 0); await frames(5);
const P = new d.THREE.Vector3(...cam), L = new d.THREE.Vector3(...look), rt = [];
R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); const t = performance.now(); r0(s0, c0); rt.push(performance.now() - t); };
await frames(8); rt.length = 0; const f0 = window.__frames, tt = performance.now(); await frames(S.n || 20);
const fr = window.__frames - f0, el = (performance.now() - tt) / 1000, I = R.info.render;
const res = { mode: /noglb/.test(location.search) ? "procedural (?noglb)" : "model", glb: n.GLB.state, shown: who.gfig && who.gfig.mesh.visible ? "model" : "procedural", frames: fr, fps: +(fr / el).toFixed(2), renderMsAvg: +(rt.reduce((s, x) => s + x, 0) / rt.length).toFixed(1), calls: I.calls, tris: I.triangles, gpuTex: R.info.memory.textures, gpuGeo: R.info.memory.geometries };
R.render = r0; return res;
