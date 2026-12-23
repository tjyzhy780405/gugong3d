// 人物模型 × 院落遮挡 / HLOD: for each person in PEOPLE (string, comma list) — go to them (人物定位), wait for their glb, freeze the clock,
// then (1) poses around them (8 directions × 6 / 20 / 40 m at eye height + one 12 m high view, all looking at them) and (2) a walk from the
// person's court out through its gate and back (24 steps): at every pose the same frame is drawn with occlusion/HLOD off and on and compared
// pixel by pixel (any differing pixel = something visible was dropped), the person's model must stay the drawn figure (not the procedural one)
// and must not toggle between consecutive frames at the same pose (flicker), and every glb URL must be fetched once only.
// Also run with the people walking (clock ×4) while the eye stands inside / at the gate of their court: the same off/on comparison each step.
const d = window.__dbg, R = d.renderer, r0 = R.render.bind(R), T = d.THREE, N = window.__npc; window.__noAdapt = true;
const ZB = await import("/data/zone-b.js"); const COURTS = ZB.B_COURTS || [];
const OC = window.__bocc ? window.__bocc.info().on : null;
const img = (u) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = u; });
const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
async function pix(u) { const i = await img(u); cv.width = i.width; cv.height = i.height; cx.drawImage(i, 0, 0); return cx.getImageData(0, 0, i.width, i.height).data; }
const out = { people: [], shots: {}, glbReq: {} };
d.env.mode = "manual"; d.env.manualMin = 630;
const OCC0 = OC ? OC.occ : false;
const setOcc = (v) => { if (OC) OC.occ = v && OCC0; };   // HLOD stays as configured in both renders (it changes far pixels by design)
let P = null, L = null;
R.render = (s0, c0) => { if (P) { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); } r0(s0, c0); };
const shot = (fmt) => { R.render(d.scene, d.camera); return [R.info.render.calls, R.domElement.toDataURL(fmt || "image/png")]; };
async function settle(ms) { const t0 = performance.now(); let last = -1, still = 0;
  while (performance.now() - t0 < (ms || 40000)) { await frames(3); const k = d.streamer.bld.filter((e) => e.group).length + d.streamer.areas.filter((a) => a.state === "on").length; if (k === last) { if (++still >= 3) break; } else { still = 0; last = k; } } }
async function compare(a, tag, keepShot) {
  const fig = () => ({ glb: !!(a.gfig && a.gfig.mesh.visible && a.gfig.mesh.parent), proc: !!a.fig.mesh.visible });
  // off / on / off again back to back (no frame between); leak = off ≠ on where the two off renders agree (see t_occ.js)
  setOcc(false); await frames(2); const [cOff, uOff] = shot(); const fOff = fig();
  setOcc(true); const [cOn, uOn] = shot(); const I = window.__bocc ? JSON.parse(JSON.stringify(window.__bocc.info())) : {};
  setOcc(false); const [, uOff2] = shot(); setOcc(true); await frames(2); const fOn = fig();
  // flicker: the same pose over 6 frames with occlusion on — the figure that draws must not change
  const seq = []; for (let i = 0; i < 6; i++) { await frames(1); const f = fig(); seq.push((f.glb ? "M" : "") + (f.proc ? "P" : "")); }
  const A = await pix(uOff), B = await pix(uOn), A2 = await pix(uOff2); let diff = 0, noise = 0;
  const E = (p, q, k) => Math.max(Math.abs(p[k] - q[k]), Math.abs(p[k + 1] - q[k + 1]), Math.abs(p[k + 2] - q[k + 2]));
  for (let k = 0; k < A.length; k += 4) { const n = E(A, A2, k) > 24; if (n) noise++; else if (E(A, B, k) > 24) diff++; }
  const dist = +Math.hypot(P.x - a.root.position.x, P.z - a.root.position.z).toFixed(1);
  if (diff > 0 || keepShot) { setOcc(false); out.shots["off_" + tag] = shot("image/jpeg")[1]; setOcc(true); out.shots["on_" + tag] = shot("image/jpeg")[1]; }
  return { tag, dist, inCourt: I.inCourt || null, culled: I.culled || 0, hlod: (I.hlod || []).length, callsOff: cOff, callsOn: cOn, diffPx: diff, noisePx: noise, figOff: fOff, figOn: fOn, seq: [...new Set(seq)].join("|") };
}
const people = (typeof PEOPLE !== "undefined" ? PEOPLE : "华妃,甄嬛,苏培盛,皇帝").split(",");
for (const nm of people) {
  N.setRate(0);
  const a0 = N.actors.find((x) => x.name === nm); if (!a0) { out.people.push({ nm, missing: true }); continue; }
  P = null; await N.goPerson(nm); const st = N.GLBS[a0.kind]; const t1 = performance.now();
  while (st && !["ready", "failed"].includes(st.state) && performance.now() - t1 < 120000) await sleep(250);
  await frames(20); await settle(40000); await sleep(800);
  const a = a0, p = a.root.position.clone(), eye = 1.6, res = { nm, kind: a.kind, model: st ? st.state : "none", at: [+p.x.toFixed(1), +p.z.toFixed(1)], poses: [] };
  const court = COURTS.find((c) => p.x >= c.box[0] && p.x <= c.box[2] && p.z >= c.box[1] && p.z <= c.box[3]); res.court = court ? court.id : null;
  const tgt = new T.Vector3(p.x, p.y + 1.2, p.z);
  // (1) ring + high view
  for (const r of [6, 20, 40]) for (let k = 0; k < 8; k++) {
    const th = (k / 8) * Math.PI * 2; P = new T.Vector3(p.x + Math.sin(th) * r, eye, p.z + Math.cos(th) * r); L = tgt;
    d.player.place(P.x, 0, P.z, 0, 0); await frames(3); if (r === 40 && k === 0) await settle(20000);
    res.poses.push(await compare(a, `${nm}_r${r}_${k}`, false));
  }
  P = new T.Vector3(p.x + 14, 12, p.z + 14); L = tgt; res.poses.push(await compare(a, `${nm}_high12`, true));
  // (2) walk out of the court through its gate and back (eye follows the walk, looking back at the person)
  if (court && court.gateAt) {
    const [gx, gz] = court.gateAt, pts = [];
    const path = [[p.x, p.z], [gx, gz - 4], [gx, gz - 0.5], [gx, gz + 3], [gx, gz + 7]];
    for (let s = 0; s < path.length - 1; s++) for (let i = 0; i < 3; i++) { const f = i / 3; pts.push([path[s][0] + (path[s + 1][0] - path[s][0]) * f, path[s][1] + (path[s + 1][1] - path[s][1]) * f]); }
    pts.push(path[path.length - 1]); const back = pts.slice().reverse();
    let i = 0; for (const [x, z] of pts.concat(back)) {
      P = new T.Vector3(x, eye, z); L = Math.hypot(x - p.x, z - p.z) < 1.5 ? new T.Vector3(gx, 1.6, gz + 10) : tgt;
      d.player.place(x, 0, z, 0, 0); await frames(3);
      res.poses.push(await compare(a, `${nm}_walk${i++}`, i === 8));
    }
  }
  // (3) people moving (clock ×4) while the eye stands at the gate inside the court, looking in, 10 samples
  if (court && court.gateAt) {
    const [gx, gz] = court.gateAt; P = new T.Vector3(gx, eye, gz - 2.5); L = new T.Vector3(gx, 1.5, court.box[1]);
    d.player.place(P.x, 0, P.z, 0, 0); N.setRate(4);
    for (let k = 0; k < 10; k++) { await sleep(700); res.poses.push(await compare(a, `${nm}_live${k}`, false)); }
    N.setRate(0);
  }
  const ps = res.poses;
  res.sum = { poses: ps.length, diffPoses: ps.filter((x) => x.diffPx > 0).map((x) => x.tag + ":" + x.diffPx), modelLostOn: ps.filter((x) => x.figOff.glb && !x.figOn.glb).length,
    procShownNear: ps.filter((x) => x.dist < 44 && x.figOn.proc).length, flicker: ps.filter((x) => x.seq.includes("|")).map((x) => x.tag + ":" + x.seq), inCourtPoses: ps.filter((x) => x.inCourt).length,
    culledMax: Math.max(...ps.map((x) => x.culled)), callsOff: Math.round(ps.reduce((s, x) => s + x.callsOff, 0) / ps.length), callsOn: Math.round(ps.reduce((s, x) => s + x.callsOn, 0) / ps.length) };
  out.people.push(res);
}
for (const e of performance.getEntriesByType("resource")) if (/\.glb/.test(e.name)) { const k = e.name.replace(/^.*\/assets/, "assets"); out.glbReq[k] = (out.glbReq[k] || 0) + 1; }
out.glbStates = Object.fromEntries(Object.entries(N.GLBS).map(([k, v]) => [k, v ? v.state : null]));
for (const p of out.people) if (p.poses) p.poses = p.poses.filter((x) => x.diffPx > 0 || x.seq.includes("|") || /high12|walk0|walk7|walk15/.test(x.tag));
P = null; R.render = r0;
return out;
