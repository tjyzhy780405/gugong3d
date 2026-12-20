// NPC 系统 (样板: Muse; 正式版 一期 + 二期: hark2, 2026-12-19).
// 一期 = 造型 + 程序骨骼 + 动作库 (js/npcfig.js). 二期 = the three 样板 lines made real:
//   ① 皇帝 + 苏培盛: 养心殿批折 → 乾清门御门听政 → 养心殿召见 / 用膳 → 御花园 → 钦安殿上香 → 回养心殿翻牌子 → 安寝
//   ② 侍卫 (4): 乾清门列队 → 外朝东路往午门城墙换防 → 城台 / 马道 / 午门内广场巡逻 → 外朝西路回乾清门 → 东西一长街巡夜
//   ③ 御膳房送膳队 (6 人纵队): 御茶膳房 → 景运门 → 养心殿 → 永寿宫 → 景仁宫 → 回膳房
// Schedules, routes and positions: js/npcday.js (pure: position = f(game clock)), js/npcroutes.js (generated from the collision
// ledger). This file: figures, the 宫中 clock (1 day = 24 min, ×1 / ×4 / ×15 / ×60, jump to any 时辰), drawing / LOD, the caption bar
// (时辰 + 地点 + event, then the event's lines, in step with the schedule; the event nearest the player wins), the 乾清门 听政 throne
// prop, and the door hook (NPCs open doors on approach like the player: js/bdoors.js reads window.__npcOpeners).
import { makeFigure, Animator, namePlate, ACTIONS } from "./npcfig.js";
import { LINES, buildLine, memberAt, entryAt, shichenOf, placeAt, fmt, hm, SHICHEN } from "./npcday.js";
import { ROUTES } from "./npcroutes.js";

export function installNPC(THREE, scene) {
  if (/[?&]nonpc\b/.test(location.search)) return { actors: [] };   // ?nonpc = no NPC (before / after frame-rate comparison)
  const group = new THREE.Group(); group.name = "npc"; scene.add(group);
  const DBG = () => window.__dbg || {}, CAM = () => DBG().camera || null;
  const actors = [];
  function person(kind, name, role, over) {
    const fig = makeFigure(kind, over), anim = new Animator(fig), root = new THREE.Group();
    root.add(fig.mesh); const plate = namePlate(name, role); plate.position.y = kind === "empress" || kind === "huafei" || kind === "zhenhuan" ? 2.12 : 2.08; root.add(plate);
    group.add(root); return { kind, name, role, fig, anim, root, plate, y: 0, hold: null };
  }
  const MEAL = { robe: 0x2f5753, robeP: "plain", motif: 0x37625e, coat: 0x223230, coatLen: 0.62, coatP: "plain", coatTrim: 0x223230, cuff: 0x2f5753, hatTop: 0x9a8a5a, prop: "tray" };

  // ---- the three lines
  const lines = LINES.map((L) => {
    const B = buildLine(L, ROUTES);
    const ms = L.members.map((m, k) => {
      const a = person(m.kind, m.name, m.role, m.meal ? MEAL : null); a.line = B; a.k = k; actors.push(a);
      if (L.carry) a.anim.carry = L.carry;
      if (L.leadPlate) { a.plateLead = namePlate(L.members[0].name, L.members[0].role); a.plateBase = k ? a.plate : namePlate(L.members[1].name, L.members[1].role);
        a.plateLead.position.y = a.plateBase.position.y = a.plate.position.y; a.root.remove(a.plate); a.root.add(a.plateLead, a.plateBase); a.plate = k ? a.plateBase : a.plateLead; }
      return a;
    });
    if (L.id === "emperor") ms[1].follow = ms[0];
    return { B, L, ms };
  });

  // ---- 宫中 clock: game minutes; at ×1 one real second = one game minute (1 day = 24 min, 1 时辰 = 2 min)
  const bj = () => { const d = new Date(Date.now() + 8 * 3600000); return d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60; };
  const q = location.search.match(/[?&]npct=(\d{1,2}):(\d{2})/);
  const clock = { min: q ? +q[1] * 60 + +q[2] : bj(), rate: 1 };
  const RATES = [1, 4, 15, 60];

  // ---- 乾清门 听政 宝座 (prop, shown while the 御门听政 steps run; AI 生成 低模, sizes est.)
  const prop = new THREE.Group(); prop.name = "npc_qqm_throne"; prop.visible = false; scene.add(prop);
  {
    const red = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x6e1a12).convertSRGBToLinear(), roughness: 0.55 });
    const gold = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb88a2e).convertSRGBToLinear(), roughness: 0.35, metalness: 0.6 });
    const yel = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xd8b040).convertSRGBToLinear(), roughness: 0.8 });
    const box = (m, x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), o = new THREE.Mesh(g, m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; prop.add(o); };
    box(red, -1.4, 1.8, -621.3, 1.4, 2.08, -619.5); box(gold, -1.42, 2.06, -621.32, 1.42, 2.1, -619.48);   // 地平
    box(gold, -0.55, 2.1, -621.05, 0.55, 2.48, -620.3); box(yel, -0.5, 2.48, -621.0, 0.5, 2.6, -620.32);   // 座 + 黄缎垫
    box(gold, -0.6, 2.48, -621.12, 0.6, 3.45, -620.98); box(gold, -0.6, 2.48, -621.0, -0.48, 2.85, -620.32); box(gold, 0.48, 2.48, -621.0, 0.6, 2.85, -620.32);   // 靠背, 扶手
  }
  const PROP_COLS = [[-1.4, 1.8, -621.3, 1.4, 2.1, -619.5], [-0.6, 2.1, -621.12, 0.6, 3.45, -620.3]];
  let propCols = false;
  function setProp(on) {
    prop.visible = on; const W = DBG().world, P = DBG().player; if (!W) return;
    if (on && !propCols) { const p = P && P.pos; if (p && Math.abs(p.x) < 1.8 && p.z > -621.7 && p.z < -619.1) return;   // never drop a collider onto the player
      W.add(PROP_COLS, "npcprop"); propCols = true; }
    if (!on && propCols) { W.remove("npcprop"); propCols = false; }
  }

  // ---- caption bar: 时辰 + 地点 + what is happening, then the event's lines, in step with the schedule
  const cap = document.createElement("div");
  cap.style.cssText = "position:fixed;left:50%;bottom:86px;transform:translateX(-50%);max-width:88%;background:rgba(20,10,5,.72);color:#ffe9a8;padding:8px 14px;border-radius:10px;font-size:15px;text-align:center;z-index:20;pointer-events:none";
  // ---- clock panel (left, under the top bar)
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
    const { e, t } = entryAt(o.B, clock.min), head = o.ms.find((a) => a.k === e.head) || o.ms[0], hp = head.root.position;
    const sc = shichenOf(clock.min), place = placeAt(hp.x, hp.z, hp.y);
    return { o, e, place, desc: `【${sc.name}时 · ${place}】${e.st.text}`, lines: (e.st.lines || []).map(([n, l]) => `${n}：${l}`), t0: e.t0, t };
  }
  let capT = 0, focus = null, focusT = 0, lastCap = "";
  function caption(now) {
    const cam = CAM(); if (!cam) return;
    const info = lines.map(eventInfo);
    // the player near an event: that event only (nearest member within 35 m, any line)
    let best = null, bd = 35;
    for (const I of info) for (const a of I.o.ms) { const d = a.root.position.distanceTo(cam.position); if (d < bd) { bd = d; best = I; } }
    let text;
    if (best) {
      if (!focus || focus.o !== best.o || focus.e !== best.e) { focus = best; focusT = now; }
      const seq = [best.desc, ...best.lines], i = Math.floor((now - focusT) / 4500) % seq.length; text = seq[i];
    } else {
      focus = null;
      const seq = []; for (const I of info) { seq.push(I.desc); if (I.lines.length) seq.push(I.lines[Math.floor((I.t - I.t0) / 6) % I.lines.length]); }   // each line: its state, then the line its event is on
      text = seq[Math.floor(now / 5000) % seq.length];
    }
    if (text !== lastCap) { cap.textContent = text; lastCap = text; }
    const sc = shichenOf(clock.min), into = ((clock.min - sc.start) % 1440 + 1440) % 1440;
    lab.textContent = `宫中 ${sc.name}${KE[Math.min(7, Math.floor(into / 15))]} ${fmt(clock.min)}`; bRate.textContent = "×" + clock.rate;
    api.caption = { text, focus: best ? best.o.L.id : null };
  }

  // ---- per frame
  const DRAW = 130, PLATE = 170, cp = new THREE.Vector3(), openers = [];
  window.__npcOpeners = openers; window.__npcRate = 1;
  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    try { step(now); } catch (err) { if (!api.err) { api.err = String(err && err.stack || err); console.error("npc", err); } }
  }
  function step(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    clock.min = ((clock.min + dt * clock.rate) % 1440 + 1440) % 1440; window.__npcRate = clock.rate;
    const cam = CAM(); if (cam) cp.copy(cam.position);
    openers.length = 0;
    for (const o of lines) for (const a of o.ms) {
      let x, z, y, yaw, act, moving = false, hidden = false;
      if (a.hold) { [x, z, yaw] = a.hold; y = a.holdY != null ? a.holdY : a.y; act = a.holdAct || "stand"; }
      else { const m = memberAt(o.B, a.k, clock.min); x = m.x; z = m.z; y = m.y; yaw = m.yaw; act = m.act; moving = m.moving; hidden = m.hidden; a.rank = m.rank; }
      const p = a.root.position, jumpd = Math.hypot(x - p.x, z - p.z), first = a.seen !== true; a.seen = true;
      if (moving && !first && jumpd < 4) a.anim.advance(jumpd);
      a.anim.set(act);
      if (first || jumpd > 4) { a.root.rotation.y = yaw; p.set(x, y, z); }
      else { const d0 = yaw - a.root.rotation.y, dd = Math.atan2(Math.sin(d0), Math.cos(d0)); a.root.rotation.y += dd * Math.min(1, dt * 8); p.set(x, y > p.y ? y : Math.max(y, p.y - dt * 3), z); }   // turn smoothly; step down at ≤ 3 m/s
      const d = Math.hypot(cp.x - x, cp.z - z), vis = d < DRAW && !hidden;
      a.root.visible = !hidden; a.fig.mesh.visible = vis;
      if (a.plateLead) { const lead = (a.rank || 0) === 0; a.plateLead.visible = lead; a.plateBase.visible = !lead; a.plate = lead ? a.plateLead : a.plateBase; }
      a.plate.visible = !hidden && d < PLATE && !(a.follow && d > 12 && Math.hypot(a.follow.root.position.x - x, a.follow.root.position.z - z) < 5) && !(o.L.by === "rank" && (a.rank || 0) > 0 && d > 12);   // a 随侍 / the rest of a column fold their plates into the head's at range
      const py = act === "sit" || act === "write" || act === "reach" ? 1.78 : act === "kneel" || act === "kowtow" || act === "present" ? 1.45 : 2.08;   // plate just above the head, seated / kneeling too
      if (a.plateY !== py) { a.plateY = py; for (const pl of [a.plate, a.plateLead, a.plateBase]) if (pl) pl.position.y = py; }
      if (vis && !a.frozen) a.anim.update(dt);
      const s = Math.max(1, d / 5); a.plate.scale.set(a.plate.userData.base[0] * s, a.plate.userData.base[1] * s, 1);   // name plates keep a readable size on screen at range
      if (!hidden && d < 200) openers.push([x, p.y, z]);
    }
    for (const a of api.lineup) { const d = Math.hypot(cp.x - a.root.position.x, cp.z - a.root.position.z); a.fig.mesh.visible = d < DRAW; if (!a.frozen) a.anim.update(dt); }
    const em = lines[0]; setProp(!!entryAt(em.B, clock.min).e.st.prop);
    if (now - capT > 250) { capT = now; caption(now); }
  }
  requestAnimationFrame(tick);

  // ---- test / showcase hooks (headless self-test + close-up screenshots)
  const api = {
    actors, lines, clock, ACTIONS, person, SHICHEN, caption: null, prop,
    setTime(min) { clock.min = ((min % 1440) + 1440) % 1440; for (const a of actors) a.seen = false; },   // positions recomputed from the new time
    setShichen(name) { const i = SHICHEN.indexOf(name); if (i >= 0) api.setTime(((i * 2 - 1 + 24) % 24) * 60 + 0.01); },
    setRate(r) { clock.rate = r; },
    captionAt(now) { caption(now); return api.caption; },   // self-test: the caption the bar shows at real time `now` (ms)
    at(lineId, k, min) { const o = lines.find((l) => l.L.id === lineId); return memberAt(o.B, k, min == null ? clock.min : min); },
    // freeze one actor at (x, z, yaw) doing act; y = given or current
    pin(a, x, z, yaw, act, y) { a.frozen = false; a.hold = [x, z, yaw || 0]; a.holdAct = act || "stand"; a.holdY = y; a.anim.set(a.holdAct); if (act === "flick") { a.holdAct = "stand"; a.anim.set("flick"); } },
    free(a) { a.hold = null; a.seen = false; },
    byName(n) { return actors.find((a) => a.name === n); },
    lineup: [],
    settle(n = 40, dt = 0.1, walk) { for (const a of api.lineup) a.frozen = true; for (const a of api.lineup) for (let i = 0; i < n; i++) { if (walk) a.anim.advance(2 * dt); a.anim.update(dt); } },
    // the six 一期 样板 figures in a row (close-up sheets)
    show(x, z, acts) {
      if (!api.lineup.length) for (const [k, n, r] of [["emperor", "皇帝", "大清皇帝"], ["empress", "皇后", "中宫 · 景仁宫"], ["huafei", "华妃", "翊坤宫主位"], ["zhenhuan", "甄嬛", "莞常在 · 碎玉轩"], ["supeisheng", "苏培盛", "御前总管太监"], ["guard", "侍卫", "乾清门侍卫"]]) {
        const a = person(k, n, r); api.lineup.push(a); }
      api.lineup.forEach((a, i) => { const p = a.root.position; p.set(x + (i - 2.5) * (api.gap || 1.6), 0, z); a.root.rotation.y = 0; a.anim.set(Array.isArray(acts) ? acts[i] : acts || "stand"); });
      return api.lineup;
    },
  };
  window.__npc = api;
  return api;
}
