// 人物定位 probe: set the clock (stopped), load the area around the person (tpGo), list every candidate spot spotNear would consider with
// its line-of-sight hit (object name chain). PROBE = {who, day, t}
const d = window.__dbg, n = window.__npc, T = d.THREE; window.__noAdapt = true;
const t0 = performance.now(); while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 90000) await sleep(250);
const C = JSON.parse(PROBE), hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
n.setRate(0); n.setAbs((C.day - 1) * 1440 + hm(C.t)); await frames(4);
const a = n.actors.find((x) => x.name === C.who && x.root.visible) || n.byName(C.who), p = a.root.position.clone();
await d.tpGo({ p: [p.x, 0, p.z], yaw: 0, pitch: 0 }); for (let i = 0; i < 20; i++) await frames(1);
const W = d.world, sc = d.scene, npcG = sc.getObjectByName("npc"), lift = a.anim.act === "lie" ? 0.45 : 1.2;
const objs = sc.children.filter((c) => c !== npcG && c.visible && !c.isLight && !c.isCamera), rc = new T.Raycaster();
const chain = (o) => { const s = []; for (let q = o; q && s.length < 5; q = q.parent) s.push(q.name || q.type); return s.join("<"); };
const rows = [];
for (const r of [2.5, 3, 3.5, 4, 5]) for (let k = 0; k < 24; k++) { const ang = k / 24 * Math.PI * 2, x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
  const f = W.floorAt(x, z, 0.9 + 0.3), bl = W.blocked(x, z, f);
  const e = new T.Vector3(x, f + 1.6, z), t = new T.Vector3(p.x, p.y + lift, p.z), dist = e.distanceTo(t); rc.set(e, t.clone().sub(e).normalize()); rc.far = dist - 0.5;
  const h = rc.intersectObjects(objs, true)[0];
  rows.push([r, k, +x.toFixed(2), +z.toFixed(2), +f.toFixed(2), bl, h ? chain(h.object) + "@" + h.distance.toFixed(2) + (h.object.material && h.object.material.transparent ? " T" + h.object.material.opacity : "") : "clear"]); }
return { who: a.name, act: a.anim.act, pos: p.toArray(), yaw: a.root.rotation.y, rows: rows.filter((r) => !r[5] && Math.abs(r[4] - 0.9) < 0.4) };
