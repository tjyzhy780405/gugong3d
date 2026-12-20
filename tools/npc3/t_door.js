// 门实测: player parked away from the doors (outside their reach), NPCs walk through; record each door's swing p every frame
const d = window.__dbg, n = window.__npc, S = d.streamer, C = JSON.parse(CFG);
d.renderer.render = () => {}; window.__noAdapt = true;
d.player.place(C.player[0], 0, C.player[1], 0, 0); n.setRate(0); n.setTime(C.t0 - 12);
await frames(40);   // clock paused, NPCs far from the doors   // areas / halls round the player build
const find = (c) => { for (const k of S.doors) if (Math.hypot(k.cx - c[0], k.cz - c[1]) < 0.3) return { d: k, kind: "kit", half: k.bay.half }; for (const l of (S.bDoors || new Map()).values()) for (const k of l) if (Math.hypot(k.cx - c[0], k.cz - c[1]) < 0.3) return { d: k, kind: "b", half: k.half }; return null; };
const doors = C.doors.map(([name, c]) => Object.assign({ name, c }, find(c) || {}));
n.setTime(C.t0); n.setRate(C.rate || 4);
const log = doors.map(() => []), t0 = performance.now(); let fr = 0;
while (window.__npc.clock.min < C.t1 && fr < 900) {
  await frames(1); fr++;
  doors.forEach((D, i) => { if (!D.d) return; const k = D.d; let best = null;
    for (const a of n.actors) { if (!a.root.visible) continue; const p = a.root.position, rx = p.x - k.cx, rz = p.z - k.cz, dn = rx * k.w[0] + rz * k.w[1], du = Math.abs(rx * k.u[0] + rz * k.u[1]); if (du < D.half + 2.5 && (!best || Math.abs(dn) < Math.abs(best[1]))) best = [a.name, dn, du]; }
    const pl = d.player.pos, prx = pl.x - k.cx, prz = pl.z - k.cz;
    log[i].push([+n.clock.min.toFixed(2), +k.p.toFixed(2), best ? best[0] : null, best ? +best[1].toFixed(2) : null, +Math.abs(prx * k.w[0] + prz * k.w[1]).toFixed(1)]); });
}
// summary: for each door, each NPC crossing of the plane: p at the crossing; first time p reached 1; closed again (p = 0) after the last NPC left
const out = doors.map((D, i) => {
  const L = log[i]; if (!D.d) return { name: D.name, found: false };
  const cross = []; for (let j = 1; j < L.length; j++) { const a = L[j - 1], b = L[j]; if (a[3] != null && b[3] != null && a[2] === b[2] && Math.sign(a[3]) !== Math.sign(b[3])) cross.push({ who: b[2], t: b[0], p: Math.min(a[1], b[1]) }); }
  const opened = L.find((r) => r[1] > 0), full = L.find((r) => r[1] === 1), lastNear = [...L].reverse().find((r) => r[3] != null && Math.abs(r[3]) < 12);
  const closedAfter = lastNear ? L.find((r) => r[0] > lastNear[0] && r[1] === 0) : null;
  return { name: D.name, kind: D.kind, found: true, frames: L.length, playerDn: L[0][4], pStart: L[0][1], firstOpenAt: opened && [opened[0], opened[3]], fullOpenAt: full && [full[0], full[3]], crossings: cross, closedAgainAt: closedAfter && closedAfter[0], pEnd: L[L.length - 1][1] };
});
return { frames: fr, ms: Math.round(performance.now() - t0), out };
