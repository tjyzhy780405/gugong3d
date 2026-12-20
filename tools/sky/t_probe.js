const d = window.__dbg, n = window.__npc, S = window.__sky; await frames(3);
const res = { mode: d.env.mode, hasSky: !!S, tp: d.TP.map((t) => t.n + (t.p ? "@" + t.p.map((v) => Math.round(v)).join(",") : "")).join(" | ") , t: [] };
n.setRate(0);
for (const hm of ["00:00","03:00","05:05","05:30","05:50","06:30","07:00","09:00","12:00","16:30","17:00","17:30","19:51","23:20"]) {
  const [h, m] = hm.split(":").map(Number); n.setTime(h * 60 + m); await frames(3);
  const i = d.env.info; res.t.push(hm + " sky " + i.bj.h + ":" + String(i.bj.mi).padStart(2, "0") + " el " + i.el.toFixed(1) + " moon " + i.moonEl.toFixed(0) + " bint " + JSON.stringify(window.__bintLights || null) + " exp " + d.renderer.toneMappingExposure.toFixed(2) + " sunI " + d.env.sun.intensity.toFixed(2));
}
res.note = document.getElementById("skyClockNote") && document.getElementById("skyClockNote").textContent;
return res;
