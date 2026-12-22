// 人物定位: for each case set the 宫中 clock (stopped), tap the person through window.__npc.goPerson (the panel's button handler), then
// record the landing (distance to the person, level, indoor = roof above in the hark1 height map, path) and screenshot what the player sees.
const d = window.__dbg, n = window.__npc, R = d.renderer; window.__noAdapt = true;
const t0 = performance.now(); while (!["ready", "failed"].includes(n.GLB.state) && performance.now() - t0 < 90000) await sleep(250);
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; }, out = [];
for (const C of JSON.parse(PEOPLE)) {
  n.setRate(0); n.setAbs((C.day - 1) * 1440 + hm(C.t)); await frames(4);
  const list = n.people().map((x) => x.a.name + (x.on ? "" : "(不在场)"));
  // press the real button in the panel's 人物 grid (as a tap would)
  d.tpTabs && d.tpTabs.show("人物"); document.getElementById("tp").hidden = false; n.fillPeople(); await frames(2);
  const btn = [...document.querySelectorAll("[data-people] button")].find((b) => b.firstChild.textContent === C.who);
  const a = n.actors.find((x) => x.name === C.who && x.root.visible) || n.byName(C.who);
  const before = { pos: a.root.position.toArray().map((v) => +v.toFixed(2)), act: a.anim.act, moving: !!(a.m && a.m.moving) };
  if (C.rate) n.setRate(C.rate);
  n.lastGo = null; const tc = performance.now(); if (btn) btn.click(); else await n.goPerson(C.who);
  await sleep(300); const w0 = performance.now(); while (performance.now() - w0 < 240000 && !n.lastGo) await sleep(250);
  while (performance.now() - w0 < 240000 && document.getElementById("busyPeople")) await sleep(250);
  await sleep(1500); n.setRate(0);
  await frames(C.wait || 40);
  const p = d.player.pos, g = n.lastGo || {}, ap = a.root.position;
  const hmap = d.nav && d.nav.hAt ? d.nav.hAt(p.x, p.z) : null;
  out.push({ name: C.name, who: C.who, btn: !!btn, panelClosed: document.getElementById("tp").hidden, list, before, go: g, player: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], distNow: +Math.hypot(p.x - ap.x, p.z - ap.z).toFixed(2),
    distAtTap: g.target ? +Math.hypot(p.x - g.target[0], p.z - g.target[2]).toFixed(2) : null, roofAbove: hmap != null ? +(hmap - p.y).toFixed(2) : null, floor: +d.world.floorAt(p.x, p.z, p.y + 0.05).toFixed(2), blocked: d.world.blocked(p.x, p.z, p.y), tpWarm: window.__tpWarm || null, ms: Math.round(performance.now() - tc) });
  if (window.__pshot) await window.__pshot(C.name);
}
return { out };
