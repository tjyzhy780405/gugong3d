// 帧率 / 绘制开销 at one view (PERF = {p:[x,z], yaw, pitch, t}); run with and without ?nonpc. Headless SwiftShader: relative only
const d = window.__dbg, n = window.__npc, C = JSON.parse(PERF); window.__noAdapt = true;
const RR = d.renderer, rr0 = RR.render.bind(RR); RR.render = () => {};   // no drawing while the zone loads
await d.tpGo({ n: "perf", p: [C.p[0], 0, C.p[1]], yaw: C.yaw, pitch: C.pitch || 0 }); d.player.place(C.p[0], 0, C.p[1], C.yaw, C.pitch || 0); await frames(5); RR.render = rr0;
if (n && n.setRate) { n.setTime(C.t); n.setRate(1); }   // (四期: the day comes from ?day=N)
const R = d.renderer, r0 = R.render.bind(R), rt = []; let npcMs = 0;
R.render = function (a, c) { const t = performance.now(); r0(a, c); rt.push(performance.now() - t); };
await frames(6); rt.length = 0; const f0 = window.__frames, t0 = performance.now();   // warm-up 6 frames (shaders, skinning upload), then 10 measured frames
await frames(10);
const i = d.info(), fr = window.__frames - f0, el = (performance.now() - t0) / 1000;
// NPC JS cost per frame: time the per-frame update of all 47 people (positions + caption) in isolation
let jsMs = null; if (n && n.groups) { const tt = performance.now(); for (let k = 0; k < 200; k++) for (const o of n.groups) for (const a of o.ms) n.at(o.g.id, a.k, (C.t + k * 0.37) % 1440); jsMs = +((performance.now() - tt) / 200).toFixed(3); }
return { npc: !!(n && n.actors && n.actors.length), frames: fr, fps: +(fr / el).toFixed(2), renderMsAvg: +(rt.reduce((s, x) => s + x, 0) / Math.max(1, rt.length)).toFixed(1), calls: i.render.calls, tris: i.render.triangles,
  visibleNPC: n && n.actors ? n.actors.filter((a) => a.fig.mesh.visible).length : 0, scheduleMsPerFrame: jsMs, people: n && n.actors ? n.actors.length : 0 };
