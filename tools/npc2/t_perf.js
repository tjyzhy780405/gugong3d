// 帧率 / 绘制开销 at spawn (looking north), 申时 16:10 (侍卫 on the plaza in view); run with and without ?nonpc. Headless SwiftShader: relative only
const d = window.__dbg, n = window.__npc; window.__noAdapt = true;
await d.tpGo(d.TP.find((t) => /起点/.test(t.n))); d.player.place(0, 0, -46, 0, 0.06);
if (n && n.setRate) { n.setTime(970); n.setRate(1); }
const R = d.renderer, r0 = R.render.bind(R), rt = []; let npcMs = 0;
R.render = function (a, c) { const t = performance.now(); r0(a, c); rt.push(performance.now() - t); };
await sleep(4000); rt.length = 0; const f0 = window.__frames, t0 = performance.now();
await sleep(20000);
const i = d.info(), fr = window.__frames - f0, el = (performance.now() - t0) / 1000;
return { npc: !!(n && n.actors && n.actors.length), frames: fr, fps: +(fr / el).toFixed(2), renderMsAvg: +(rt.reduce((s, x) => s + x, 0) / rt.length).toFixed(1), calls: i.render.calls, tris: i.render.triangles, visibleNPC: n && n.actors ? n.actors.filter((a) => a.fig.mesh.visible).length : 0 };
