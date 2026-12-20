// NPC 三期 (hark2, 2026-12-19): 宫中一日 — clock, places, and the day engine. 二期 (three lines) generalised to the 47-person cast of js/npccast.js.
// 1 game day = 24 real minutes (1 时辰 = 2 min): at ×1 one real second is one game minute. Deterministic: every person's position at game
// minute t is computed from t alone (a "track" of stays and moves built once from the schedule), so jumping to any 时辰 lands everyone where
// the schedule puts them, and nobody stops moving because nobody is looking (js/npc.js only decides what to draw).
// A group walks a route in a column led by member 0 (the leader never changes — 三期 fix for 二期's turn-about, where the old tail took the
// lead): each member leaves its own spot, joins the route `gap` m behind the one before it, and at the far end peels off to its own spot.
// Routes (A* between data anchors) and every short leg between a route and a spot (A* + seat / bed step) are planned and their floor
// heights baked every 0.25 m by tools/npc3 on the collision ledger; both ship in js/npcroutes.js. Captions are original (AI 生成).

export const SHICHEN = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
export function shichenOf(min) {   // 子 = 23:00–01:00, 丑 = 01–03 … 亥 = 21–23
  const h = (((min / 60) % 24) + 24) % 24, i = Math.floor(((h + 1) % 24) / 2);
  const ke = Math.floor((((h + 1) % 2) * 60) / 15);
  return { i, name: SHICHEN[i], start: ((i * 2 - 1 + 24) % 24) * 60, ke };
}
export const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
export const fmt = (min) => { min = ((Math.round(min) % 1440) + 1440) % 1440; return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0"); };

// ---- named places for the caption (page metres; first match wins; y > 4 = on the 城墙 / 城台)
export const PLACES = [
  { n: "午门城墙", box: [-112, -45, 112, 0], up: 4 },
  { n: "养心殿", box: [-150, -703, -70.5, -640] },
  { n: "景仁宫", box: [72.4, -760, 114.4, -709.9] }, { n: "承乾宫", box: [72.6, -816.3, 114.6, -766.8] }, { n: "钟粹宫", box: [72.4, -868.6, 114.4, -820.3] },
  { n: "延禧宫", box: [127.2, -760, 169.2, -709.9] }, { n: "永和宫", box: [128, -814.3, 170, -766.5] }, { n: "景阳宫", box: [128.5, -868.3, 170.5, -818.3] },
  { n: "永寿宫", box: [-115.9, -760.3, -73.9, -710.3] }, { n: "翊坤宫", box: [-115, -816.1, -73, -766.1] }, { n: "储秀宫", box: [-115.8, -862.6, -73.8, -816.1] },
  { n: "太极殿", box: [-171.2, -760.6, -129.2, -711.1] }, { n: "长春宫", box: [-171.2, -811, -129.2, -760.6] }, { n: "咸福宫", box: [-170.8, -862.6, -128.8, -815] },
  { n: "永寿门外横巷", box: [-117, -712, -73, -703] }, { n: "景仁门外横巷", box: [72, -712, 116, -703] }, { n: "延禧门外横巷", box: [116, -712, 172, -703] },
  { n: "西二长街", box: [-129.2, -870, -115.9, -703] }, { n: "东二长街", box: [114.4, -870, 127.2, -703] },
  { n: "西一长街", box: [-74, -870, -57, -623] }, { n: "东一长街", box: [57, -870, 74, -623] },
  { n: "乾清宫院", box: [-57, -830, 57, -630] },
  { n: "钦安殿", box: [-20, -905, 20, -873] }, { n: "御花园", box: [-90, -945, 90, -829] },
  { n: "乾清门", box: [-15, -630, 15, -612] }, { n: "军机处", box: [-100, -615, -76, -596] }, { n: "乾清门广场", box: [-112, -623, 112, -556] },
  { n: "御茶膳房", box: [198, -520, 232, -420] }, { n: "箭亭广场", box: [106, -600, 240, -400] },
  { n: "宁寿宫区", box: [222, -935, 366, -515] },
  { n: "后左门", box: [40, -545, 110, -515] }, { n: "中左门", box: [40, -410, 110, -380] }, { n: "太和殿广场东侧", box: [40, -556, 110, -200] },
  { n: "后右门", box: [-110, -545, -40, -515] }, { n: "中右门", box: [-110, -410, -40, -380] }, { n: "太和殿广场西侧", box: [-110, -556, -40, -200] },
  { n: "昭德门", box: [40, -210, 90, -176] }, { n: "贞度门", box: [-90, -210, -40, -176] },
  { n: "太和门广场", box: [-112, -190, 112, -96] }, { n: "内金水桥", box: [-40, -125, 40, -86] }, { n: "午门内广场", box: [-112, -96, 112, -17] },
];
export function placeAt(x, z, y) {
  for (const p of PLACES) { const b = p.box; if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && (!p.up || y > p.up)) return p.n; }
  return "宫中";
}

// ---- geometry: a path = { pts: [[x, z, y]], cum, len, ys (floor profile every DS m, may be null), lin (arc ranges where y is interpolated) }
export const DS = 0.05;   // floor profiles every 5 cm (三期: 二期 used 0.25 m; finer keeps the feet on each step edge)
export function decodeY(s) { const out = []; for (const part of s.split(",")) { const [n, v] = part.includes("*") ? part.split("*") : [1, part]; for (let i = 0; i < +n; i++) out.push(+v); } return Float32Array.from(out); }
export function mkPath(pts, ys, lin) {   // lin: arc ranges [[a, b]] where y is interpolated between nodes (getting onto / off a seat or bed)
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1], ys: ys || null, lin: lin || [] };
}
export const inLin = (P, s) => P.lin.some((r) => s >= r[0] - 1e-6 && s <= r[1] + 1e-6);
export function revPath(P) {   // the same way walked backwards (y profile reversed; a seat segment at the start is not supported → none)
  const pts = P.pts.slice().reverse(), ys = P.ys ? P.ys.slice().reverse() : null;
  return mkPath(pts, ys, P.lin.map(([a, b]) => [P.len - b, P.len - a]));
}
export function pathAt(P, s) {
  s = Math.max(0, Math.min(P.len, s));
  const c = P.cum; let lo = 0, hi = c.length - 1;
  while (lo < hi - 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; }
  const p = P.pts[lo], q = P.pts[hi] || p, l = c[hi] - c[lo], t = l > 0 ? (s - c[lo]) / l : 0;
  let y;
  if (!P.ys || inLin(P, s)) y = p[2] + (q[2] - p[2]) * t;
  else { const u = s / DS, n = P.ys.length - 1, i0 = Math.min(n, Math.max(0, Math.floor(u))), i1 = Math.min(n, i0 + 1); y = P.ys[i1] > P.ys[i0] ? P.ys[i1] : P.ys[i0]; }   // up a step one sample early (never sinks), down only once the next sample is lower
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(q[0] - p[0], q[1] - p[1]), y];
}
export function routePath(ROUTES, id) {
  if (ROUTES[id] && id.endsWith("~r")) { const Q = ROUTES[id]; if (!Q.P) Q.P = mkPath(Q.n, decodeY(Q.y)); return Q.P; }   // baked walking that way
  const rev = id.endsWith("~r"), R = ROUTES[rev ? id.slice(0, -2) : id];
  if (!R) throw new Error("npc route missing " + id);
  if (!R.P) R.P = mkPath(R.n, decodeY(R.y));
  if (!rev) return R.P;
  return R.PR || (R.PR = revPath(R.P));
}
function joinPaths(list) {   // consecutive routes (each starting where the last ended) → one path
  if (list.length === 1) return list[0];
  const pts = [];
  for (const P of list) for (let i = pts.length ? 1 : 0; i < P.pts.length; i++) pts.push(P.pts[i]);
  // re-sample the joined y profile on the joined arc (each source profile is on its own 0.25 m grid)
  const J = mkPath(pts, null), out = new Float32Array(Math.floor(J.len / DS) + 2); let s0 = 0;
  for (const P of list) { for (let s = 0; s <= P.len + 1e-6; s += DS) { const k = Math.round((s0 + s) / DS); if (k < out.length) out[k] = pathAt(P, s)[3]; } s0 += P.len; }
  J.ys = out; return J;
}

// ---- legs (route ↔ spot, spot ↔ spot): looked up in the baked table; a miss falls back to a straight line (tools/npc3 reports misses)
export const r2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
export function legKey(from, fromSpot, to) {
  const f = fromSpot && fromSpot.seat ? "s" + r2(fromSpot.app[0]) + "," + r2(fromSpot.app[1]) : "";
  const v = to.via ? "v" + to.via.map((q) => r2(q[0]) + "," + r2(q[1])).join(";") : "";
  const a = to.seat ? "a" + r2(to.app[0]) + "," + r2(to.app[1]) + "," + r2(to.p[2]) : "";
  return r2(from[0]) + "," + r2(from[1]) + "," + r2(from[2]) + f + ">" + r2(to.p[0]) + "," + r2(to.p[1]) + v + a;
}
export function tableLeg(LEGS) {
  return (from, fromSpot, to) => {
    const k = legKey(from, fromSpot, to), L = LEGS && LEGS[k];
    if (L) { if (!L.P) L.P = mkPath(L.n, L.y ? decodeY(L.y) : null, L.s); return L.P; }
    // fallback: straight (linear y) — never used once tools/npc3 has baked the table
    const pts = [from]; if (fromSpot && fromSpot.seat) pts.push([fromSpot.app[0], fromSpot.app[1], from[2]]);
    for (const q of to.via || []) pts.push([q[0], q[1], from[2]]);
    if (to.seat) pts.push([to.app[0], to.app[1], from[2]]);
    pts.push([to.p[0], to.p[1], to.p[2] != null ? to.p[2] : from[2]]);
    const P = mkPath(pts, null); P.miss = k; return P;
  };
}

// nearest point of a path to q with arc in [a, b] → { s, d }
export function projPath(P, q, a, b) {
  let best = { s: a, d: 1e9 };
  for (let i = 1; i < P.pts.length; i++) {
    const c0 = P.cum[i - 1], c1 = P.cum[i]; if (c1 < a || c0 > b) continue;
    const p = P.pts[i - 1], r = P.pts[i], dx = r[0] - p[0], dz = r[1] - p[1], l2 = dx * dx + dz * dz || 1;
    let u = ((q[0] - p[0]) * dx + (q[1] - p[1]) * dz) / l2; u = Math.max(0, Math.min(1, u));
    let s = c0 + u * (c1 - c0); s = Math.max(a, Math.min(b, s));
    const e = pathAt(P, s), d = Math.hypot(e[0] - q[0], e[1] - q[1]); if (d < best.d) best = { s, d };
  }
  return best;
}
const JOIN = 4.5, PEEL = 30;
// ---- build: a group → one track per member. legFn(from [x,z,y], fromSpot|null, toSpot) → path
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
export function buildGroup(g, ROUTES, legFn, init) {
  const N = g.members.length, v0 = g.speed, gap = g.gap, T0 = hm(g.start), stag = g.stagger != null ? g.stagger : N <= 3;
  const tr = g.members.map(() => []), cur = g.members.map((_, k) => (init ? init[k] : null)), warn = [];
  let T = T0;
  const stayTo = (k, t1, step, spot, yaw) => { const c = cur[k]; if (!c) return; const L = tr[k][tr[k].length - 1];
    const s = spot || c.spot, y = s && s.yaw != null ? s.yaw : yaw != null ? yaw : c.yaw;   // a spot without p (only act) keeps the column place
    if (L && L.kind === "stay" && L.step === step && near(L.p, c.p) && t1 >= L.t1) { L.t1 = t1; return; }
    if (t1 > c.t + 1e-6) tr[k].push({ kind: "stay", t0: c.t, t1, p: c.p, yaw: y, act: (s && s.act) || "stand", hide: !!(s && s.hide), seat: !!(s && s.seat), step, carry: (s && s.carry) || null, fade: !!(s && s.fade) }); c.t = Math.max(c.t, t1); };
  const move = (k, P, t0, v, step, carry, leg, a0 = 0, a1 = P.len) => { tr[k].push({ kind: "move", t0, t1: t0 + (a1 - a0) / v, P, a0, a1, v, step, carry, leg }); const e = pathAt(P, a1); cur[k].p = [e[0], e[1], e[3]]; cur[k].yaw = e[2]; cur[k].t = t0 + (a1 - a0) / v; };
  const steps = g.steps;
  for (let si = 0; si < steps.length; si++) {
    const st = steps[si], v = st.v || v0, carry = st.carry || g.carry || null;
    if (st.hold != null) {
      let t1 = hm(st.hold); while (t1 < T - 1e-6) t1 += 1440;
      if (t1 > T0 + 1440 + 1e-6) { t1 -= 1440; warn.push(`${g.id}#${si} arrives ${fmt(T)}, after its hold ends ${fmt(t1)}`); t1 = T; }   // the walk overran the hold
      for (let k = 0; k < N; k++) {
        const sp = st.at && st.at[k];
        if (!cur[k]) { if (sp) cur[k] = { p: [sp.p[0], sp.p[1], sp.p[2] != null ? sp.p[2] : 0], yaw: sp.yaw, spot: sp, t: T }; else continue; }
        if (sp && sp.warp && !near(cur[k].p, sp.p)) {   // 四期: a hidden stand-in jumps (both ends hidden: off stage, never seen moving)
          stayTo(k, T, si); cur[k].p = [sp.p[0], sp.p[1], sp.p[2] != null ? sp.p[2] : cur[k].p[2]]; cur[k].yaw = sp.yaw; cur[k].t = Math.max(cur[k].t, T);
        } else if (sp && !near(cur[k].p, sp.p)) {   // move to the new spot at the start of the hold (sp.delay min later)
          const t0 = Math.max(cur[k].t, T + (sp.delay != null ? sp.delay : stag ? ((g.staggerF || 3) * k * gap) / v : 0)); stayTo(k, t0, si);   // a small group moves one after another
          const P = legFn(cur[k].p, cur[k].spot, sp); move(k, P, t0, sp.v || v, si, (cur[k].spot && cur[k].spot.carry) || null, true);   // 四期: sp.v = a faster leg (跑入); a thing held at the last spot is carried along
          if (sp.p[2] != null) cur[k].p = [sp.p[0], sp.p[1], sp.p[2]];
          if (cur[k].t > t1 + 1e-6) warn.push(`${g.id}#${si} member ${k} reaches its spot ${fmt(cur[k].t)} after the hold ends ${fmt(t1)}`);
        }
        if (sp) cur[k].spot = sp;
        stayTo(k, t1, si, sp || (st.act ? { act: st.act } : null));
      }
      T = t1; continue;
    }
    // walk: each member joins the route at the point nearest its spot (within JOIN m of the route, first / last PEEL m), else at the start / end
    const ids = Array.isArray(st.walk) ? st.walk : [st.walk], R = joinPaths(ids.map((id) => routePath(ROUTES, id))), r0 = R.pts[0];
    const nxt = steps[si + 1], nsp = nxt && nxt.hold != null && nxt.at ? nxt.at : {};
    const J = cur.map((c, k) => { if (!c) return { s: 0, leg: null };
      const pr = projPath(R, c.p, 0, Math.min(R.len, PEEL));
      if (pr.d < 0.05) return { s: pr.s, leg: null };
      if (pr.d < JOIN && !(c.spot && c.spot.seat)) { const e = pathAt(R, pr.s); return { s: pr.s, leg: legFn(c.p, c.spot, { p: [e[0], e[1]] }) }; }
      return { s: 0, leg: near(c.p, r0) ? null : legFn(c.p, c.spot, { p: r0 }) }; });
    let ts = T; for (let k = 0; k < N; k++) if (J[k].leg) ts = Math.max(ts, T + (J[k].leg.len - J[k].s - k * gap) / v); else ts = Math.max(ts, T - (J[k].s + k * gap) / v);
    for (let k = 0; k < N; k++) if (cur[k]) ts = Math.max(ts, cur[k].t - (J[k].s + k * gap) / v + (J[k].leg ? J[k].leg.len / v : 0));
    let Tend = T, tEntry0 = T;
    for (let k = 0; k < N; k++) {
      if (!cur[k]) cur[k] = { p: [r0[0], r0[1], r0[2]], yaw: 0, spot: null, t: T };
      const sj = J[k].s, tj = ts + (sj + k * gap) / v;   // member k is on the route at arc sj at tj
      if (J[k].leg) { const tl = tj - J[k].leg.len / v; stayTo(k, tl, Math.max(0, si - 1)); move(k, J[k].leg, tl, v, si, carry, true); }
      else stayTo(k, tj, Math.max(0, si - 1));
      const sp = nsp[k];
      if (sp) {   // along the route to the point nearest its spot, then its own leg there
        const pe = projPath(R, sp.seat ? sp.app : sp.p, Math.max(sj, R.len - PEEL), R.len), se = pe.d < JOIN && !sp.seat && !sp.via ? pe.s : R.len;
        move(k, R, tj, v, si, carry, false, sj, Math.max(sj, se));
        const L = legFn(cur[k].p, null, sp), te = stag && k ? Math.max(cur[k].t, tEntry0 + ((g.staggerF || 3) * k * gap) / v) : cur[k].t;   // a small group peels off one after another
        if (k === 0) tEntry0 = cur[k].t;
        if (te > cur[k].t) stayTo(k, te, si, { act: "wait" });
        move(k, L, te, v, si, carry, true); if (sp.p[2] != null) cur[k].p = [sp.p[0], sp.p[1], sp.p[2]];
        cur[k].spot = sp;
      } else {   // column stop: k·gap short of the end
        move(k, R, tj, v, si, carry, false, sj, Math.max(sj, R.len - k * gap)); cur[k].spot = null;
      }
      Tend = Math.max(Tend, cur[k].t);
    }
    T = Tend;
  }
  if (Math.abs(T - (T0 + 1440)) > 0.01) warn.push(`${g.id}: day spans ${(T - T0).toFixed(1)} min, not 1440`);
  for (let k = 0; k < N; k++) { const L = tr[k][tr[k].length - 1]; if (L && L.kind === "stay" && L.t1 < T0 + 1440) L.t1 = T0 + 1440; }
  return { g, N, tr, t0: T0, warn, end: cur.map((c) => c && { p: c.p, yaw: c.yaw, spot: c.spot, t: T0 }) };
}
// two passes: the first finds where everyone ends the day, the second starts the day from there (the day is a loop)
export function buildAll(GROUPS, ROUTES, legFn) {
  return GROUPS.map((g) => { const a = buildGroup(g, ROUTES, legFn, null); return buildGroup(g, ROUTES, legFn, a.end); });
}
// member k of a built group at game minute t → { x, z, y, yaw, act, moving, hidden, step, seg }
export function memberAt(B, k, t) {
  const tr = B.tr[k]; t = (((t - B.t0) % 1440) + 1440) % 1440 + B.t0;
  let lo = 0, hi = tr.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (tr[m].t0 <= t) lo = m; else hi = m - 1; }
  const s = tr[lo];
  if (s.kind === "stay") return { x: s.p[0], z: s.p[1], y: s.p[2], yaw: s.yaw || 0, act: s.act, moving: false, hidden: s.hide, step: s.step, seg: s, seated: s.seat, carry: s.carry, fade: s.fade };
  const a = Math.min(s.a1, s.a0 + (t - s.t0) * s.v), [x, z, yaw, y] = pathAt(s.P, a);
  return { x, z, y, yaw, act: "walk", carry: s.carry, moving: a < s.a1 - 1e-6, hidden: false, step: s.step, seg: s, arc: a };
}

// ---- 四期: 10 days, one episode a day (js/npcevents.js). daySteps(g, d) → null (the 三期 day) or { steps, look } for day d (0…9) of the
// cycle; day d of a group runs from its start time on calendar day d. Each day starts where the day before ended (two rounds for the loop).
export const NDAYS = 10;
export function buildDays(GROUPS, daySteps, ROUTES, legFn, legFn1 = tableLeg({})) {   // legFn1: the first pass only finds where the day ends (straight legs will do)
  return GROUPS.map((g) => {
    const a = buildGroup(g, ROUTES, legFn1, null), base = buildGroup(g, ROUTES, legFn, a.end);
    const vs = []; let any = false;
    for (let d = 0; d < NDAYS; d++) { const v = daySteps ? daySteps(g, d) : null; vs.push(v ? Object.assign({}, g, { steps: v.steps, look: v.look || g.look, day: d }) : null); if (v) any = true; }
    if (!any) return { g, base, days: null };
    const days = new Array(NDAYS); let end = base.end;
    for (let r = 0; r < 2; r++) for (let d = 0; d < NDAYS; d++) { days[d] = buildGroup(vs[d] || g, ROUTES, legFn, end); end = days[d].end; }
    for (let d = 0; d < NDAYS; d++) days[d].warn = days[d].warn.map((w) => "day" + (d + 1) + " " + w);
    return { g, base, days };
  });
}
export const dayIdx = (A, T0) => ((Math.floor((A - T0) / 1440) % NDAYS) + NDAYS) % NDAYS;   // A = absolute game minutes (calendar day × 1440 + minute)
export function dayBuilt(GB, A) { return GB.days ? GB.days[dayIdx(A, GB.base.t0)] : GB.base; }
export function memberAtDay(GB, k, A) { const B = dayBuilt(GB, A), m = memberAt(B, k, A); m.B = B; return m; }
