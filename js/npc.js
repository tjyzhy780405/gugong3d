// NPC 系统 (样板: Muse; 正式版 一期 / 二期 / 三期: hark2, 2026-12-19).
// 一期 = 造型 + 程序骨骼 + 动作库 (js/npcfig.js). 二期 = 三条样板线. 三期 = 全城常驻 47 人的 12 时辰日常 (js/npccast.js):
//   皇帝 / 后妃 9 人与随侍、宫女太监、侍卫两班、送膳队、打更、大臣队列、御花园园户 — 晨省、听政、送膳、散步、上香、唱曲、掌灯、翻牌、侍寝、安寝、巡夜.
// Positions: js/npcday.js (a track per person, built once; position = f(宫中时钟)), js/npcroutes.js (routes + legs baked on the collision
// ledger). This file: figures, the 宫中 clock (1 day = 24 min, ×1 / ×4 / ×15 / ×60, jump to any 时辰), drawing / LOD, the caption bar (the
// event next to the player first), props (乾清门 听政宝座, 景仁宫 晨省椅, 养心殿 龙床 — AI 生成 低模, sizes est.), lanterns and brooms in hand,
// small idle motions while waiting (低头, 拂袖), and the door hook (NPCs open doors like the player: js/bdoors.js reads window.__npcOpeners).
import { makeFigure, Animator, namePlate, ACTIONS } from "./npcfig.js";
import { buildAll, memberAt, shichenOf, placeAt, fmt, hm, SHICHEN, tableLeg } from "./npcday.js";
import { ROUTES, LEGS } from "./npcroutes.js";
import { GROUPS, PROPS, MORNING_CHAIRS } from "./npccast.js";

export function installNPC(THREE, scene) {
  if (/[?&]nonpc\b/.test(location.search)) return { actors: [] };   // ?nonpc = no NPC (before / after frame-rate comparison)
  const group = new THREE.Group(); group.name = "npc"; scene.add(group);
  const DBG = () => window.__dbg || {}, CAM = () => DBG().camera || null;
  const actors = [];
  const C = (h) => new THREE.Color(h).convertSRGBToLinear();
  const lampMat = new THREE.MeshStandardMaterial({ color: C(0xd8402a), emissive: C(0xffa040), emissiveIntensity: 1.6, roughness: 0.6 });
  const woodMat = new THREE.MeshStandardMaterial({ color: C(0x5a3a22), roughness: 0.8 }), strawMat = new THREE.MeshStandardMaterial({ color: C(0xb09a60), roughness: 0.95 });
  const lanternGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.2, 10), poleGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4);
  const broomGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.25, 5), brushGeo = new THREE.ConeGeometry(0.12, 0.34, 8);
  function person(kind, name, role, over) {
    const fig = makeFigure(kind, over), anim = new Animator(fig), root = new THREE.Group();
    root.add(fig.mesh); const plate = namePlate(name, role); plate.position.y = 2.08; root.add(plate);
    group.add(root); return { kind, name, role, fig, anim, root, plate, y: 0, hold: null, seed: (name.charCodeAt(0) * 7.3 + actors.length * 3.1) % 24 };
  }
  function handProp(a, which) {   // a lantern (掌灯) or a broom (洒扫) in the right hand, shown only while that carry is on
    const bone = a.fig.bones.find((b) => b.name === "handR"), g = new THREE.Group();
    if (which === "lantern") { const l = new THREE.Mesh(lanternGeo, lampMat); l.position.set(0, -0.34, 0.24); const p = new THREE.Mesh(poleGeo, woodMat); p.position.set(0, -0.12, 0.12); p.rotation.x = -0.9; g.add(l, p); }
    else { const s = new THREE.Mesh(broomGeo, woodMat); s.rotation.x = 1.0; s.position.set(0, -0.25, 0.32); const b = new THREE.Mesh(brushGeo, strawMat); b.rotation.x = 1.0 + Math.PI; b.position.set(0, -0.62, 0.86); g.add(s, b); }
    g.visible = false; bone.add(g); return g;
  }

  // ---- build every group's day (tracks) and its people
  const legFn = tableLeg(LEGS); let built;
  try { built = buildAll(GROUPS, ROUTES, legFn); } catch (err) { console.error("npc: schedule build failed", err); window.__npc = { err: String(err), actors: [] }; return { actors: [] }; }
  const misses = new Set(); for (const B of built) for (const t of B.tr) for (const s of t) if (s.kind === "move" && s.P.miss) misses.add(s.P.miss);
  if (misses.size) console.warn("npc: " + misses.size + " legs not baked (straight fallback)");
  for (const B of built) if (B.warn.length) console.warn("npc schedule", B.warn.join(" | "));
  const groups = built.map((B) => {
    const g = B.g, ms = g.members.map((m, k) => {
      const a = person(m.kind, m.name, m.role, m.over); a.B = B; a.k = k; a.gid = g.id; actors.push(a);
      if (g.carry === "tray") a.anim.carry = "tray";
      const uses = new Set(); for (const s of B.tr[k]) if (s.kind === "move" && s.carry) uses.add(s.carry);
      if (uses.has("lantern") && !(m.over && m.over.prop === "lantern")) a.lantern = handProp(a, "lantern");
      if (uses.has("sweep")) a.broom = handProp(a, "sweep");
      return a;
    });
    return { B, g, ms };
  });

  // ---- 宫中 clock: game minutes; at ×1 one real second = one game minute (1 day = 24 min, 1 时辰 = 2 min)
  const bj = () => { const d = new Date(Date.now() + 8 * 3600000); return d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60; };
  const q = location.search.match(/[?&]npct=(\d{1,2}):(\d{2})/);
  const clock = { min: q ? +q[1] * 60 + +q[2] : bj(), rate: 1 };
  const RATES = [1, 4, 15, 60];

  // ---- props (AI 生成 低模, sizes est.)
  const red = new THREE.MeshStandardMaterial({ color: C(0x6e1a12), roughness: 0.55 }), gold = new THREE.MeshStandardMaterial({ color: C(0xb88a2e), roughness: 0.35, metalness: 0.6 });
  const yel = new THREE.MeshStandardMaterial({ color: C(0xd8b040), roughness: 0.8 }), zitan = new THREE.MeshStandardMaterial({ color: C(0x3b2418), roughness: 0.5 });
  const silk = new THREE.MeshStandardMaterial({ color: C(0xc8a040), roughness: 0.9, side: THREE.DoubleSide }), felt = new THREE.MeshStandardMaterial({ color: C(0x8a2a1c), roughness: 0.95 });
  const boxIn = (G, m, x0, y0, z0, x1, y1, z1) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; G.add(o); };
  // merge a prop group's boxes into one mesh per material (draw calls: a chair set or a bed becomes 2–4 meshes)
  function mergeGroup(G) {
    G.updateMatrixWorld(true); const by = new Map(), inv = new THREE.Matrix4().copy(G.matrixWorld).invert();
    G.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
    while (G.children.length) G.remove(G.children[0]);
    for (const [m, list] of by) {
      const n = list.reduce((s, g) => s + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
      for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); }
      const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); mg.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); mg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      const mesh = new THREE.Mesh(mg, m); mesh.castShadow = mesh.receiveShadow = true; G.add(mesh);
    }
  }
  // 乾清门 听政宝座 (二期; shown while the 御门听政 steps run)
  const prop = new THREE.Group(); prop.name = "npc_qqm_throne"; prop.visible = false; scene.add(prop);
  boxIn(prop, red, -1.4, 1.8, -621.3, 1.4, 2.08, -619.5); boxIn(prop, gold, -1.42, 2.06, -621.32, 1.42, 2.1, -619.48);
  boxIn(prop, gold, -0.55, 2.1, -621.05, 0.55, 2.48, -620.3); boxIn(prop, yel, -0.5, 2.48, -621.0, 0.5, 2.6, -620.32);
  boxIn(prop, gold, -0.6, 2.48, -621.12, 0.6, 3.45, -620.98); boxIn(prop, gold, -0.6, 2.48, -621.0, -0.48, 2.85, -620.32); boxIn(prop, gold, 0.48, 2.48, -621.0, 0.6, 2.85, -620.32);
  // 景仁宫 晨省椅 ×6 (扶手椅, seat 0.5 m); 养心殿西次间 龙床 and 翊坤宫正殿东次间 寝床 (架子床, top 1.5 m = floor 0.9 + 0.6)
  const fixed = new THREE.Group(); fixed.name = "npc_props"; scene.add(fixed);
  const chairsG = new THREE.Group(); fixed.add(chairsG);
  for (const [x, z, yaw] of MORNING_CHAIRS) {
    const c = new THREE.Group(); c.position.set(x, 0.9, z); c.rotation.y = yaw; chairsG.add(c);
    boxIn(c, zitan, -0.28, 0.44, -0.28, 0.28, 0.5, 0.28); boxIn(c, felt, -0.25, 0.5, -0.25, 0.25, 0.53, 0.25);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxIn(c, zitan, sx * 0.24 - 0.025, 0, sz * 0.24 - 0.025, sx * 0.24 + 0.025, 0.44, sz * 0.24 + 0.025);
    boxIn(c, zitan, -0.28, 0.5, -0.28, 0.28, 1.08, -0.23); for (const sx of [-1, 1]) boxIn(c, zitan, sx * 0.26 - 0.02, 0.5, -0.28, sx * 0.26 + 0.02, 0.76, 0.28);
  }
  for (const B of PROPS.bed) { const b = new THREE.Group(); fixed.add(b); const [x0, y0, z0, x1, y1, z1] = B, yt = y1 + 0.05;   // 架子床: base, 褥, posts, 顶架, 帐幔
    boxIn(b, red, x0, y0, z0, x1, y1 - 0.03, z1); boxIn(b, yel, x0 + 0.05, y1 - 0.03, z0 + 0.05, x1 - 0.05, yt, z1 - 0.05);
    for (const x of [x0 + 0.04, x1 - 0.04]) for (const z of [z0 + 0.04, z1 - 0.04]) boxIn(b, red, x - 0.04, y1 - 0.03, z - 0.04, x + 0.04, y0 + 2.3, z + 0.04);
    boxIn(b, gold, x0 - 0.04, y0 + 2.3, z0 - 0.04, x1 + 0.04, y0 + 2.44, z1 + 0.04); boxIn(b, silk, x0 + 0.05, yt, z0 + 0.04, x1 - 0.05, y0 + 2.3, z0 + 0.06);
    for (const x of [x0 + 0.06, x1 - 0.06]) boxIn(b, silk, x - 0.01, yt, z0 + 0.06, x + 0.01, y0 + 2.3, z1 - 0.06);
    boxIn(b, silk, x0, y0 + 1.95, z1 - 0.06, x1, y0 + 2.3, z1 - 0.04); }
  mergeGroup(prop); for (const c of fixed.children) mergeGroup(c);
  let propCols = false, fixedCols = false;
  function setProp(on) {
    prop.visible = on; const W = DBG().world, P = DBG().player; if (!W) return;
    if (!fixedCols) { const p = P && P.pos, inside = (b) => p && p.x > b[0] - 0.4 && p.x < b[3] + 0.4 && p.z > b[2] - 0.4 && p.z < b[5] + 0.4;
      const cols = [...PROPS.chairs, ...PROPS.bed]; if (!cols.some(inside)) { W.add(cols, "npcfixed"); fixedCols = true; } }
    if (on && !propCols) { const p = P && P.pos; if (p && Math.abs(p.x) < 1.8 && p.z > -621.7 && p.z < -619.1) return;   // never drop a collider onto the player
      W.add(PROPS.qqm, "npcprop"); propCols = true; }
    if (!on && propCols) { W.remove("npcprop"); propCols = false; }
  }

  // ---- caption bar + clock panel
  const cap = document.createElement("div");
  cap.style.cssText = "position:fixed;left:50%;bottom:86px;transform:translateX(-50%);max-width:88%;background:rgba(20,10,5,.72);color:#ffe9a8;padding:8px 14px;border-radius:10px;font-size:15px;text-align:center;z-index:20;pointer-events:none";
  const ui = document.createElement("div");
  ui.style.cssText = "position:fixed;left:8px;top:calc(max(8px, env(safe-area-inset-top)) + 44px);z-index:5;display:flex;gap:4px;align-items:center;font-size:13px;background:rgba(40,24,16,.72);border:1px solid rgba(214,178,110,.55);border-radius:8px;padding:3px 4px;color:#f7f0e3";
  const btn = (t, title) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.title = title; b.style.cssText = "font:inherit;color:#f7f0e3;background:rgba(120,40,24,.5);border:1px solid rgba(214,178,110,.45);border-radius:6px;padding:3px 7px;pointer-events:auto"; return b; };
  const lab = document.createElement("span"); lab.style.cssText = "padding:0 4px;min-width:8.6em;text-align:center"; lab.title = "宫中时间：游戏内一天 = 24 分钟（1 时辰 = 2 分钟）";
  const bPrev = btn("◀", "跳到上一个时辰"), bNext = btn("▶", "跳到下一个时辰"), bRate = btn("×1", "调速");
  ui.append(bPrev, lab, bNext, bRate);
  setTimeout(() => { document.body.appendChild(cap); document.body.appendChild(ui); }, 500);
  const jump = (d) => { const s = shichenOf(clock.min); api.setTime(s.start + d * 120 + 0.01); };
  bPrev.addEventListener("click", (e) => { e.stopPropagation(); const s = shichenOf(clock.min), into = ((clock.min - s.start) % 1440 + 1440) % 1440; jump(into > 4 ? 0 : -1); });
  bNext.addEventListener("click", (e) => { e.stopPropagation(); jump(1); });
  bRate.addEventListener("click", (e) => { e.stopPropagation(); api.setRate(RATES[(RATES.indexOf(clock.rate) + 1) % RATES.length]); });
  for (const b of [bPrev, bNext, bRate]) b.addEventListener("pointerdown", (e) => e.stopPropagation());

  const KE = ["初", "初一刻", "初二刻", "初三刻", "正", "正一刻", "正二刻", "正三刻"];
  function eventInfo(o) {
    const head = o.ms[0], m = head.m || memberAt(o.B, 0, clock.min), st = o.g.steps[m.step] || o.g.steps[0], hp = head.root.position;
    const sc = shichenOf(clock.min), place = placeAt(hp.x, hp.z, hp.y), seg = m.seg;
    return { o, st, place, desc: `【${sc.name}时 · ${place}】${st.text}`, lines: (st.lines || []).map(([n, l]) => `${n}：${l}`), t0: seg ? seg.t0 : 0, hidden: !!m.hidden };
  }
  let capT = 0, focus = null, focusT = 0, lastCap = "";
  function caption(now) {
    const cam = CAM(); if (!cam) return;
    // the player near an event: that event only (nearest visible person within 35 m, any group)
    let best = null, bd = 35;
    for (const o of groups) for (const a of o.ms) { if (!a.root.visible) continue; const d = a.root.position.distanceTo(cam.position); if (d < bd) { bd = d; best = o; } }
    let text, focusId = null;
    if (best) {
      const I = eventInfo(best); focusId = best.g.id;
      if (!focus || focus.o !== best || focus.st !== I.st) { focus = I; focusT = now; }
      const seq = [I.desc, ...I.lines], i = Math.floor((now - focusT) / 4500) % seq.length; text = seq[i];
    } else {
      focus = null;   // nobody close: the three nearest groups in turn (their state, then a line of their event)
      const cp = cam.position, near3 = groups.map((o) => ({ o, d: Math.min(...o.ms.map((a) => (a.root.visible ? a.root.position.distanceTo(cp) : 1e9))) })).filter((e) => e.d < 1e8).sort((a, b) => a.d - b.d).slice(0, 3);
      const seq = []; for (const { o } of near3) { const I = eventInfo(o); seq.push(I.desc); if (I.lines.length) seq.push(I.lines[Math.floor(Math.max(0, clock.min - I.t0) / 6) % I.lines.length]); }
      text = seq.length ? seq[Math.floor(now / 5000) % seq.length] : "";
    }
    if (text !== lastCap) { cap.textContent = text; cap.style.display = text ? "" : "none"; lastCap = text; }
    const sc = shichenOf(clock.min), into = ((clock.min - sc.start) % 1440 + 1440) % 1440;
    lab.textContent = `宫中 ${sc.name}${KE[Math.min(7, Math.floor(into / 15))]} ${fmt(clock.min)}`; bRate.textContent = "×" + clock.rate;
    api.caption = { text, focus: focusId };
  }

  // ---- per frame
  const DRAW = 130, PLATE = 170, cp = new THREE.Vector3(), openers = [];
  window.__npcOpeners = openers; window.__npcRate = 1;
  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    try { step(now); } catch (err) { if (!api.err) { api.err = String(err && err.stack || err); console.error("npc", err); } }
  }
  const IDLE = { wait: 1, stand: 1 };
  function step(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    clock.min = ((clock.min + dt * clock.rate) % 1440 + 1440) % 1440; window.__npcRate = clock.rate;
    const cam = CAM(); if (cam) cp.copy(cam.position);
    openers.length = 0;
    for (const o of groups) for (const a of o.ms) {
      let x, z, y, yaw, act, moving = false, hidden = false, carry = null;
      if (a.hold) { [x, z, yaw] = a.hold; y = a.holdY != null ? a.holdY : a.y; act = a.holdAct || "stand"; a.m = null; }
      else { const m = memberAt(o.B, a.k, clock.min); a.m = m; x = m.x; z = m.z; y = m.y; yaw = m.yaw; act = m.act; moving = m.moving; hidden = m.hidden; carry = m.carry || null; }
      const p = a.root.position, jumpd = Math.hypot(x - p.x, z - p.z), first = a.seen !== true; a.seen = true;
      const d = Math.hypot(cp.x - x, cp.z - z), vis = d < DRAW && !hidden;
      if (moving && !first && jumpd < 4 && vis) a.anim.advance(jumpd);
      // 候场 small motions (deterministic per person): bow the head now and then, and a 拂袖 once a cycle
      if (!moving && IDLE[act] && !a.hold) { const ph = ((now / 1000 + a.seed) % 24); if (ph < 4) act = "lowhead"; if (vis && a.lastPh != null && a.lastPh < 12 && ph >= 12) a.anim.set("flick"); a.lastPh = ph; }
      if (o.g.carry !== "tray") a.anim.carry = carry === "lantern" || carry === "sweep" ? carry : null;
      if (a.lantern) a.lantern.visible = carry === "lantern"; if (a.broom) a.broom.visible = carry === "sweep";
      a.anim.set(act);
      if (first || jumpd > 4) { a.root.rotation.y = yaw; p.set(x, y, z); }
      else { const d0 = yaw - a.root.rotation.y, dd = Math.atan2(Math.sin(d0), Math.cos(d0)); a.root.rotation.y += dd * Math.min(1, dt * 8); p.set(x, y > p.y || !moving ? y : Math.max(y, p.y - dt * 3), z); }
      a.root.visible = !hidden; a.fig.mesh.visible = vis;
      const lead = o.ms[0].root.position, withLead = Math.hypot(lead.x - x, lead.z - z) < 6;
      const follower = a.k > 0 && withLead && (o.ms.length > 2 ? d > 12 : d > 25);   // a group folds its plates into the leader's at range (二期 rule, 三期 for pairs too)
      a.plate.visible = !hidden && d < PLATE && !follower;
      const lie = act === "lie", py = lie ? 0.95 : act === "sit" || act === "write" || act === "reach" ? 1.78 : act === "kneel" || act === "kowtow" || act === "present" ? 1.45 : 2.08;
      if (a.plateY !== py) { a.plateY = py; a.plate.position.set(0, py, lie ? -0.85 : 0); }
      if (vis && !a.frozen) a.anim.update(dt);
      const s = Math.max(1, d / 5); a.plate.scale.set(a.plate.userData.base[0] * s, a.plate.userData.base[1] * s, 1);
      if (!hidden && d < 200) openers.push([x, p.y, z]);
    }
    for (const a of api.lineup) { const d = Math.hypot(cp.x - a.root.position.x, cp.z - a.root.position.z); a.fig.mesh.visible = d < DRAW; if (!a.frozen) a.anim.update(dt); }
    const em = groups.find((o) => o.g.id === "emperor"), mm = em && em.ms[0].m; setProp(!!(mm && em.g.steps[mm.step] && em.g.steps[mm.step].prop));
    if (now - capT > 250) { capT = now; caption(now); }
  }
  requestAnimationFrame(tick);

  // ---- test / showcase hooks (headless self-test + close-up screenshots)
  const api = {
    actors, groups, built, clock, ACTIONS, person, SHICHEN, caption: null, prop, fixed, misses,
    setTime(min) { clock.min = ((min % 1440) + 1440) % 1440; for (const a of actors) a.seen = false; },   // positions recomputed from the new time
    setShichen(name) { const i = SHICHEN.indexOf(name); if (i >= 0) api.setTime(((i * 2 - 1 + 24) % 24) * 60 + 0.01); },
    setRate(r) { clock.rate = r; },
    captionAt(now) { caption(now); return api.caption; },
    at(gid, k, min) { const o = groups.find((g) => g.g.id === gid); return memberAt(o.B, k, min == null ? clock.min : min); },
    pin(a, x, z, yaw, act, y) { a.frozen = false; a.hold = [x, z, yaw || 0]; a.holdAct = act || "stand"; a.holdY = y; a.anim.set(a.holdAct); if (act === "flick") { a.holdAct = "stand"; a.anim.set("flick"); } },
    free(a) { a.hold = null; a.seen = false; },
    byName(n) { return actors.find((a) => a.name === n); },
    lineup: [],
    settle(n = 40, dt = 0.1, walk) { for (const a of api.lineup) a.frozen = true; for (const a of api.lineup) for (let i = 0; i < n; i++) { if (walk) a.anim.advance(2 * dt); a.anim.update(dt); } },
    show(x, z, acts, list) {   // figures in a row (close-up sheets); list = [[kind, name, role, over]]
      if (!api.lineup.length) for (const [k, n, r, ov] of list || [["emperor", "皇帝", "大清皇帝"], ["empress", "皇后", "中宫 · 景仁宫"], ["huafei", "华妃", "翊坤宫主位"], ["zhenhuan", "甄嬛", "莞常在 · 碎玉轩"], ["supeisheng", "苏培盛", "御前总管太监"], ["guard", "侍卫", "乾清门侍卫"]]) {
        const a = person(k, n, r, ov); api.lineup.push(a); }
      api.lineup.forEach((a, i) => { const p = a.root.position; p.set(x + (i - (api.lineup.length - 1) / 2) * (api.gap || 1.6), 0, z); a.root.rotation.y = 0; a.anim.set(Array.isArray(acts) ? acts[i] : acts || "stand"); });
      return api.lineup;
    },
  };
  window.__npc = api;
  return api;
}
