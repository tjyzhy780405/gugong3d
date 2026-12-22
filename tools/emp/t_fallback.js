// fallback: (URLQ &glburl=… missing) — the 皇帝 / 新帝 stay procedural, nothing breaks; also: before the model is ready, the procedural figure shows
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true;
const early = { state: n.GLB.state, bload: window.__bloadDone || null };
n.setRate(0); n.setAbs(1440 + 13 * 60); await frames(3);
const who = n.byName("皇帝"); early.procVisibleBeforeReady = n.GLB.state !== "ready" ? who.fig.mesh.visible || !who.root.visible || "far" : "n/a (already ready)";
const t0 = performance.now(); while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 90000) await sleep(250);
const p = who.root.position; R.render = (s0, c0) => { c0.position.set(p.x + 2.4, p.y + 1.5, p.z + 1.8); c0.lookAt(p.x, p.y + 0.8, p.z); c0.updateMatrixWorld(); r0(s0, c0); };
await d.tpGo({ n: "fb", p: [p.x + 2.4, 0, p.z + 1.8], yaw: 0, pitch: 0 }); await frames(30);
const res = { early, glb: n.GLB, emperorHasModel: !!who.gfig, emperorProcVisible: who.fig.mesh.visible, xindiHasModel: !!n.byName("新帝").gfig, npcErr: n.err || null };
if (window.__pshot) await window.__pshot("fallback_procedural");
n.setRate(60); await frames(120); res.after120framesX60 = { err: n.err || null, rate: n.clock.rate };
R.render = r0; return res;
