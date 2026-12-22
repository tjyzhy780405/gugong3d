// 人物定位 probe 2: replicate spotNear's candidate list (same filters) and log each candidate's line-of-sight hit. PROBE = {who, day, t}
const d = window.__dbg, n = window.__npc, T = d.THREE; window.__noAdapt = true;
const t0 = performance.now(); while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 90000) await sleep(250);
const C = JSON.parse(PROBE), hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
n.setRate(0); n.setAbs((C.day - 1) * 1440 + hm(C.t)); await frames(4);
const a = n.actors.find((x) => x.name === C.who && x.root.visible) || n.byName(C.who), p = a.root.position.clone();
await d.tpGo({ p: [p.x, 0, p.z], yaw: 0, pitch: 0 }); for (let i = 0; i < 20; i++) await frames(1);
const tgt = { root: { position: p.clone(), rotation: { y: a.root.rotation.y } }, anim: a.anim, moving: false };
const chosen = n.spotNear(tgt, []);
const sc = d.scene, npcG = sc.getObjectByName("npc"), lift = a.anim.act === "lie" ? 0.45 : 1.2;
const objs = sc.children.filter((c) => c !== npcG && c.visible && !c.isLight && !c.isCamera), rc = new T.Raycaster();
const chain = (o) => { const s = []; for (let q = o; q && s.length < 5; q = q.parent) s.push(q.name || q.type); return s.join("<"); };
const look = (x, y, z) => { const e = new T.Vector3(x, y + 1.6, z), t = new T.Vector3(p.x, p.y + lift, p.z), dist = e.distanceTo(t); rc.set(e, t.clone().sub(e).normalize()); rc.far = dist - 0.12;
  const hs = rc.intersectObjects(objs, true); return hs.slice(0, 3).map((h) => chain(h.object) + "@" + h.distance.toFixed(2) + (h.object.material && h.object.material.transparent ? "T" + h.object.material.opacity : "") + (h.object.visible ? "" : "(inv)")).join(" | ") || "clear"; };
const W = d.world, RING = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]);
const rows = []; for (const r of [3.5, 3, 4, 2.5]) for (let k = 0; k < 24; k++) { const ang = k / 24 * Math.PI * 2, x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r; const f = W.floorAt(x, z, 0.9 + 0.3);
  if (Math.abs(f - 0.9) > 0.35 || W.blocked(x, z, f)) continue; const D = n._spotDbg; rows.push([r, k, +x.toFixed(2), +z.toFixed(2), D.walkDirs(W, x, f, z), D.pathTo(W, x, f, z, p.x, p.z), look(x, f, z)]); }
return { chosen, chosenLook: chosen && look(chosen[0], chosen[1], chosen[2]), pos: p.toArray(), yaw: a.root.rotation.y, rows };
