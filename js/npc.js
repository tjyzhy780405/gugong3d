// NPC 系统 (样板: Muse; 正式版 一期 / 二期 / 三期: hark2, 2026-12-19).
// 一期 = 造型 + 程序骨骼 + 动作库 (js/npcfig.js). 二期 = 三条样板线. 三期 = 全城常驻 47 人的 12 时辰日常 (js/npccast.js):
//   皇帝 / 后妃 9 人与随侍、宫女太监、侍卫两班、送膳队、打更、大臣队列、御花园园户 — 晨省、听政、送膳、散步、上香、唱曲、掌灯、翻牌、侍寝、安寝、巡夜.
// Positions: js/npcday.js (a track per person, built once; position = f(宫中时钟)), js/npcroutes.js (routes + legs baked on the collision
// ledger). This file: figures, the 宫中 clock (1 day = 24 min, ×1 / ×4 / ×15 / ×60, jump to any 时辰), drawing / LOD, the caption bar (the
// event next to the player first), props (乾清门 听政宝座, 景仁宫 晨省椅, 养心殿 龙床 — AI 生成 低模, sizes est.), lanterns and brooms in hand,
// small idle motions while waiting (低头, 拂袖), and the door hook (NPCs open doors like the player: js/bdoors.js reads window.__npcOpeners).
// 四期 (2026-12-20): 10 集事件轮换 (js/npcevents.js) — the clock counts days; each calendar day plays one episode (day 1 … 10, then again),
//   every person's track is the one built for that day (js/npcday.js buildDays), temporary people (秀女, 余莺儿, 太医, 祺嫔, 仪仗, 新帝 …) walk on
//   for their scene and off again, the caption follows the scene's beats when the player is near it, and the panel jumps to any day / episode
//   (?day=N, ?npct=HH:MM). Episode props (选秀 / 一丈红 坐椅, 欢宜香炉, 秋千架, 倚梅园 落雪) — AI 生成 低模, sizes est.
// 参观 / 故事模式 (2026-12-27, Ethan): default 参观 — no story cast, captions, episode picker or episode props, only the palace clock
//   (sky follows it as before) and the patrol squads, for a quiet walk. 故事 = everything above as before. The toggle sits in the clock
//   bar, takes effect at once and is remembered (localStorage gugong.mode; ?mode=story / ?mode=visit wins for that load).
import { makeFigure, Animator, namePlate, ACTIONS } from "./npcfig.js";
import { buildDays, memberAtDay, shichenOf, placeAt, fmt, hm, SHICHEN, tableLeg, NDAYS } from "./npcday.js";
import { ROUTES, LEGS } from "./npcroutes.js";
import { PROPS, MORNING_CHAIRS } from "./npccast.js";
import { loadModel, makeModelFig, hasModel, fixPose, GLB, GLBS, MODELS } from "./npcglb.js";
import { ALL_GROUPS, TEMPS, daySteps, SCENES, EPISODES, sceneAt, beatAt, EV_PROPS, evWindow, censerGone, evBoxes, SHIQIN, taiheLeg } from "./npcevents.js";

export function installNPC(THREE, scene) {
  if (/[?&]nonpc\b/.test(location.search)) return { actors: [] };   // ?nonpc = no NPC (before / after frame-rate comparison)
  const group = new THREE.Group(); group.name = "npc"; scene.add(group);
  const DBG = () => window.__dbg || {}, CAM = () => DBG().camera || null;
  const actors = [];
  const C = (h) => new THREE.Color(h).convertSRGBToLinear();
  const lampMat = new THREE.MeshStandardMaterial({ color: C(0xd8402a), emissive: C(0xffa040), emissiveIntensity: 2.8, roughness: 0.6 });   // 1.6 → 2.8 (2026-12-20, 夜里更明显)
  const woodMat = new THREE.MeshStandardMaterial({ color: C(0x5a3a22), roughness: 0.8 }), strawMat = new THREE.MeshStandardMaterial({ color: C(0xb09a60), roughness: 0.95 });
  const lanternGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.2, 10), poleGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4);
  const broomGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.25, 5), brushGeo = new THREE.ConeGeometry(0.12, 0.34, 8);
  function person(kind, name, role, over) {
    const fig = makeFigure(kind, over), anim = new Animator(fig), root = new THREE.Group();
    root.add(fig.mesh); const plate = namePlate(name, role); plate.material = plate.material.clone(); plate.position.y = 2.08; root.add(plate);   // own material: per-plate fade (姓名牌错开)
    group.add(root); return { kind, name, role, over, fig, anim, root, plate, y: 0, hold: null, seed: (name.charCodeAt(0) * 7.3 + actors.length * 3.1) % 24 };
  }
  const yellowSilk = new THREE.MeshStandardMaterial({ color: C(0xe8c030), roughness: 0.85, side: THREE.DoubleSide }), bronze = new THREE.MeshStandardMaterial({ color: C(0x8a6a30), roughness: 0.45, metalness: 0.7 });
  const porcelain = new THREE.MeshStandardMaterial({ color: C(0xf2f0ea), roughness: 0.3 });
  const umbGeo = new THREE.ConeGeometry(0.55, 0.42, 12, 1, true), staffGeo = new THREE.CylinderGeometry(0.014, 0.014, 2.3, 5), fanGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.02, 16);
  const censerGeo = new THREE.CylinderGeometry(0.13, 0.11, 0.18, 10), bowlGeo = new THREE.CylinderGeometry(0.1, 0.06, 0.07, 12);
  function handProp(a, which) {   // in the right hand: 灯笼 (掌灯), 扫帚 (洒扫), 曲柄伞 / 扇 (仪仗), 香炉 (撤香), 水碗 (滴血认亲); shown while that carry is on
    const bone = a.fig.bones.find((b) => b.name === "handR"), g = new THREE.Group();
    if (which === "lantern") { const l = new THREE.Mesh(lanternGeo, lampMat); l.position.set(0, -0.34, 0.24); const p = new THREE.Mesh(poleGeo, woodMat); p.position.set(0, -0.12, 0.12); p.rotation.x = -0.9; g.add(l, p); }
    else if (which === "umbrella" || which === "fan") { const st = new THREE.Mesh(staffGeo, woodMat); st.position.set(0, 0.55, 0.05); g.add(st);
      if (which === "umbrella") { const u = new THREE.Mesh(umbGeo, yellowSilk); u.position.set(0, 1.62, 0.05); g.add(u); } else { const f = new THREE.Mesh(fanGeo, yellowSilk); f.rotation.x = Math.PI / 2; f.position.set(0, 1.55, 0.05); g.add(f); } }
    else if (which === "censer") { const c = new THREE.Mesh(censerGeo, bronze); c.position.set(0.1, -0.05, 0.3); g.add(c); }
    else if (which === "bowl") { const c = new THREE.Mesh(bowlGeo, porcelain); c.position.set(0.12, 0.02, 0.32); g.add(c); }
    else { const s = new THREE.Mesh(broomGeo, woodMat); s.rotation.x = 1.0; s.position.set(0, -0.25, 0.32); const b = new THREE.Mesh(brushGeo, strawMat); b.rotation.x = 1.0 + Math.PI; b.position.set(0, -0.62, 0.86); g.add(s, b); }
    g.visible = false; bone.add(g); return g;
  }
  // 熹贵妃 盛装 (第七集起): 甄嬛 gets a second figure (AI 生成 配色, est.)
  const XI = { robe: 0x6e2c5e, robeP: "phoenix", motif: 0xf2c24a, acc: 0xc8a040, coat: 0x2a1a3a, coatLen: 0.4, coatP: "tuan", coatTrim: 0xe8b84a, cuff: 0x2a1a3a, head: "dianzi", headCol: 0x15171c, jewel: 0xe8c04a, flower: 0xe0607a, shoe: 0x6e2c5e, hem: [0x2a6aa8, 0xf0f0f0, 0xe8b84a] };

  // ---- build every group's day (tracks) and its people
  const legFn0 = tableLeg(LEGS), legFn = (f, fs, t) => taiheLeg(f, fs, t, legFn0) || legFn0(f, fs, t); let built;   // 2026-12-20: 太和殿 宝座 steps (js/npcevents.js)
  try { built = buildDays(ALL_GROUPS, daySteps, ROUTES, legFn); } catch (err) { console.error("npc: schedule build failed", err); window.__npc = { err: String(err), actors: [] }; return { actors: [] }; }
  const allB = (GB) => GB.days || [GB.base];
  const misses = new Set(); for (const GB of built) for (const B of allB(GB)) for (const t of B.tr) for (const s of t) if (s.kind === "move" && s.P.miss) misses.add(s.P.miss);
  if (misses.size) console.warn("npc: " + misses.size + " legs not baked (straight fallback)");
  for (const GB of built) for (const B of allB(GB)) if (B.warn.length) console.warn("npc schedule", B.warn.join(" | "));
  const groups = built.map((GB) => {
    const g = GB.g, ms = g.members.map((m, k) => {
      const a = person(m.kind, m.name, m.role, m.over); a.GB = GB; a.k = k; a.gid = g.id; a.temp = !!g.temp; actors.push(a);
      if (g.carry === "tray") a.anim.carry = "tray";
      const uses = new Set(); for (const B of allB(GB)) for (const s of B.tr[k]) if (s.carry) uses.add(s.carry);
      if (uses.has("lantern") && !(m.over && m.over.prop === "lantern")) a.lantern = handProp(a, "lantern");
      if (uses.has("sweep")) a.broom = handProp(a, "sweep");
      if (uses.has("censer")) a.censer = handProp(a, "censer");
      if (uses.has("bowl")) a.bowl = handProp(a, "bowl");
      if (g.hand && g.hand[k]) { a.staff = handProp(a, g.hand[k]); a.staff.visible = true; }
      if (g.id === "zhenhuan" && k === 0) { const f2 = makeFigure("zhenhuan", XI); f2.mesh.visible = false; a.root.add(f2.mesh); a.alt = { fig: f2, anim: new Animator(f2) }; a.base0 = { fig: a.fig, anim: a.anim }; a.look = null; }
      return a;
    });
    return { GB, g, ms };
  });

  // ---- 巡逻队 (2026-12-26, Ethan: 去掉固定占位的士兵和太监, 按主视角位置随机生成):
  // fixed-post groups (乾清门/太和门/宁寿宫侍卫 8, 御花园园户 2, 打更太监 2) no longer show at their posts;
  // instead patrol squads spawn out of the player's sight near the player and walk baked routes —
  // 侍卫队 only in the front court (前朝), 太监队 only in the rear palace (后宫, 乾清门以北).
  // Named people and the 送膳队 keep their schedules. Squads despawn far away / at route end out of sight.
  const FIXED_OFF = new Set(["guard", "thmguard", "nsguard", "yuanhu1", "yuanhu2", "dageng_e", "dageng_w"]);
  const patrol = [], squads = [];
  const PATROL_DEF = {
    guard: { kind: "guard", name: "侍卫", role: "巡逻侍卫", n: 4, speed: 1.6, routes: ["THM", "WM_QQM", "QQM_WM"], inZone: (z) => z > -645 },
    eunuch: { kind: "eunuch", name: "太监", role: "巡逻太监", n: 3, speed: 1.4, routes: ["DG_E", "DG_W", "G1", "JR_YH", "YK_YH", "YH_L", "YH_LE"], inZone: (z) => z < -575 },
  };
  const routePath = {};   // route key -> {pts, cum, len, loop}
  function pathOf(key) {
    if (routePath[key]) return routePath[key];
    const n = ROUTES[key].n, pts = n.map((p) => [p[0], p[2] || 0, p[1]]), cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
    const loop = Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][2] - pts[pts.length - 1][2]) < 2;
    return (routePath[key] = { pts, cum, len: cum[cum.length - 1], loop });
  }
  function pathAt(P, s) {   // position + heading at arc length s (clamped / wrapped)
    s = P.loop ? ((s % P.len) + P.len) % P.len : Math.max(0, Math.min(P.len, s));
    let i = 1; while (i < P.cum.length - 1 && P.cum[i] < s) i++;
    const seg = Math.max(0.001, P.cum[i] - P.cum[i - 1]), u = (s - P.cum[i - 1]) / seg, A = P.pts[i - 1], B = P.pts[i];
    return { x: A[0] + (B[0] - A[0]) * u, y: A[1] + (B[1] - A[1]) * u, z: A[2] + (B[2] - A[2]) * u, yaw: Math.atan2(B[0] - A[0], B[2] - A[2]) };
  }
  let patrolNext = { guard: 0, eunuch: 0 };   // ms timestamps (performance.now based, set on first step)
  function spawnSquad(type, force) {
    const def = PATROL_DEF[type], cam = CAM(); if (!cam) return null;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const cands = [];
    for (const key of def.routes) {
      const P = pathOf(key);
      for (let s = 0; s < P.len; s += 6) {
        const q = pathAt(P, s), dx = q.x - cp.x, dz = q.z - cp.z, d = Math.hypot(dx, dz);
        if (force ? (d < 18 || d > 60) : (d < 48 || d > 100)) continue;
        const dot = d > 0 ? (dx * fwd.x + dz * fwd.z) / d : 0;
        if (!force && dot > 0.15 && d < 75) continue;   // not in front of the player's eyes
        cands.push({ key, P, s, d });
      }
    }
    if (!cands.length) return null;
    const c = cands[Math.floor(Math.random() * cands.length)];
    const sq = { type, def, key: c.key, P: c.P, s: c.s, dir: Math.random() < 0.5 ? 1 : -1, members: [] };
    for (let k = 0; k < def.n; k++) {
      let a = patrol.find((p) => !p.squad && p.kind === def.kind);
      if (!a) { a = person(def.kind, def.name, def.role); a.plate.visible = false; patrol.push(a); }
      a.squad = sq; a.pk = k; a.root.visible = true; sq.members.push(a);
    }
    squads.push(sq); placeSquad(sq, 0);
    return sq;
  }
  function placeSquad(sq, dt) {
    sq.members.forEach((a, k) => {
      const q = pathAt(sq.P, sq.s - sq.dir * k * 1.9);
      const lat = k === 0 ? 0 : (k % 2 ? 0.55 : -0.55), px = Math.cos(q.yaw), pz = -Math.sin(q.yaw);
      a.root.position.set(q.x + px * lat, q.y, q.z + pz * lat);
      a.root.rotation.y = sq.dir > 0 ? q.yaw : q.yaw + Math.PI;
      a.anim.set("walk"); if (dt) a.anim.advance(sq.def.speed * dt);
      const d = Math.hypot(cp.x - a.root.position.x, cp.z - a.root.position.z);
      a.fig.mesh.visible = d < 130;
      if (a.gfig) { const g = d < (a.useG ? 76 : 70); lodFade(a, g, dt || 0.016, d < 130); if (a.lodTo && a.lodT >= 1) a.fig.mesh.visible = false; }
      a.plate.visible = k === 0 && d < 60;
      const sc = Math.max(1, d / 5); a.plate.scale.set(a.plate.userData.base[0] * sc, a.plate.userData.base[1] * sc, 1);
      if (d < 130) a.anim.update(dt || 0.016);
      if (d < 200) openers.push([a.root.position.x, a.root.position.y, a.root.position.z, 1]);
    });
  }
  function patrolStep(now, dt) {
    if (!patrolNext.guard) patrolNext = { guard: now + 4000, eunuch: now + 6000 };
    for (const type of ["guard", "eunuch"]) {
      const def = PATROL_DEF[type], mine = squads.filter((s) => s.type === type);
      if (def.inZone(cp.z) && mine.length < 2 && now >= patrolNext[type]) {
        if (spawnSquad(type)) patrolNext[type] = now + 25000 + Math.random() * 35000;
        else patrolNext[type] = now + 8000;
      }
    }
    for (let i = squads.length - 1; i >= 0; i--) {
      const sq = squads[i]; sq.s += sq.dir * sq.def.speed * dt;
      const lead = pathAt(sq.P, sq.s), d = Math.hypot(cp.x - lead.x, cp.z - lead.z);
      const atEnd = !sq.P.loop && (sq.s < 4 || sq.s > sq.P.len - 4);
      if (d > 155 || (atEnd && d > 45) || (!sq.def.inZone(cp.z) && d > 90)) {   // recycle out of sight
        for (const a of sq.members) { a.squad = null; a.root.visible = false; a.plate.visible = false; }
        squads.splice(i, 1); patrolNext[sq.type] = Math.min(patrolNext[sq.type], now + 12000 + Math.random() * 20000);
        continue;
      }
      if (atEnd) sq.dir *= -1;   // route end near the player: turn around instead of vanishing
      placeSquad(sq, dt);
    }
  }

  // ---- 皇帝 3D 模型 (2026-12-22, js/npcglb.js; AI 生成 HY3D V3.1): every person of kind "emperor" (皇帝, 新帝, a lineup 皇帝) gets the model as a
  // second figure, driven by the same Animator calls; it shows near (< 70 m, back to the procedural figure beyond 76 m) once loaded. Loading
  // starts after the loading screen is gone (never on the first screen); not loaded yet / failed / ?noglb = the procedural figure as before.
  const GLB_NEAR = 70, GLB_FAR = 76, GLB_LOAD = 115, GLB_PROC = new Set(["qian", "wanfu", "swing", "present", "sweep"]);   // poses the 皇帝 never plays: procedural, to be safe
  const GLB_PROC2 = new Set(["qian", "sweep"]), procOf = (a) => (a.kind === "emperor" ? GLB_PROC : GLB_PROC2);   // the others play 万福 / 跪呈 / 荡秋千 on the model; 打千 / 洒扫 never
  function dualAnim(p, g) { return { p, g, set(x) { p.set(x); g.set(x); }, advance(d) { p.advance(d); g.advance(d); }, update(dt) { p.update(dt); g.update(dt); fixPose(g.f, g, dt); },
    get t() { return p.t; }, get act() { return p.act; }, get carry() { return p.carry; }, set carry(v) { p.carry = v; g.carry = v; } }; }
  // 人物模型 (2026-12-22 晚): also 甄嬛 / 华妃 / 苏培盛 (and 皇后 once generated) — only the named person, not others of the same costume kind
  // (送膳太监 wear 苏培盛's kind); 甄嬛's 熹贵妃 盛装 (look "xi") stays procedural (the model is her everyday costume)
  // 太监 / 侍卫 (2026-12-22 夜): every kind "eunuch" and "guard" — one shared 太监 model, dyed per person (js/npcglb.js dyeMat)
  const glbOk = (a) => hasModel(a.kind) && (a.kind !== "supeisheng" || a.name === "苏培盛");
  function attachGlb(a) {
    if (a.gfig || !glbOk(a) || GLBS[a.kind].state !== "ready") return; const f = makeModelFig(a.kind, a.over); if (!f) return;
    const base = a.base0 || a, an = base.anim;
    const ga = new Animator(f); ga.t = an.t; ga.ph = an.ph; ga.act = an.act; ga.carry = an.carry; a.gfig = f; a.pfig = base.fig; const da = dualAnim(an, ga);
    if (a.base0) { a.base0.anim = da; if (a.anim === an) a.anim = da; } else a.anim = da;
    f.mesh.visible = false; a.root.add(f.mesh); a.useG = false; a.lodTo = false; a.lodT = 1; a.baseGM = f.mesh.material; a.basePM = base.fig.mesh.material;
  }
  function useGlb(a, on) {   // swap which figure shows; hand props move to the shown figure's right hand
    if (a.useG === on) return; a.useG = on; const F = on ? a.gfig : a.pfig, hb = F.bones.find((b) => b.name === "handR");
    for (const k of ["lantern", "broom", "censer", "bowl", "staff"]) if (a[k] && a[k].parent !== hb) hb.add(a[k]);
  }
  // 70/76 m LOD crossfade (2026-12-24): both figures show for 0.6 s, opacities cross (cloned materials, dye shader kept), then restore
  function lodFade(a, g, dt, vis) {
    if (!a.gfig) return;
    if (a.look || a.fading) {   // costume swap / death fade owns the materials: no LOD fade
      if (a.lodT < 1) { a.lodT = 1; a.gfig.mesh.material = a.baseGM; a.pfig.mesh.material = a.basePM; }
      a.lodTo = a.look ? false : a.useG; if (a.look) useGlb(a, false);
      a.gfig.mesh.visible = vis && a.useG && !a.look; if (a.useG && !a.look) a.pfig.mesh.visible = false; return;
    }
    if (g !== a.lodTo) {
      a.lodTo = g; a.lodT = 0;
      if (!a.fadeGM) { a.fadeGM = a.baseGM.clone(); a.fadeGM.transparent = true; a.fadeGM.depthWrite = false; a.fadeGM.onBeforeCompile = a.baseGM.onBeforeCompile; a.fadeGM.customProgramCacheKey = a.baseGM.customProgramCacheKey; }
      if (!a.fadePM) { a.fadePM = a.basePM.clone(); a.fadePM.transparent = true; a.fadePM.depthWrite = false; }
      a.fadeGM.needsUpdate = a.fadePM.needsUpdate = true;
      a.gfig.mesh.material = a.fadeGM; a.pfig.mesh.material = a.fadePM;
      useGlb(a, g);   // hand props move to the incoming figure at once
    }
    if (a.lodT < 1) {
      a.lodT = Math.min(1, a.lodT + dt / 0.6); const u = a.lodT, e = u * u * (3 - 2 * u);
      a.fadeGM.opacity = a.lodTo ? e : 1 - e; a.fadePM.opacity = a.lodTo ? 1 - e : e;
      a.gfig.mesh.visible = vis; a.pfig.mesh.visible = vis;
      if (a.lodT >= 1) { a.gfig.mesh.material = a.baseGM; a.pfig.mesh.material = a.basePM; a.gfig.mesh.visible = vis && a.lodTo; a.pfig.mesh.visible = vis && !a.lodTo; }
    } else { a.gfig.mesh.visible = vis && a.lodTo; a.pfig.mesh.visible = vis && !a.lodTo; }
  }
  // Model loading (2026-12-25 fix): teleporting next to people who were already in range left them procedural — the old
  // single-file chain queued every kind found in one scan behind each other (a dozen 2 MB files serially, minutes on a
  // phone), a hung fetch blocked the chain for good, and a failed load was never retried (scan only took "idle").
  // Now: up to 3 files in parallel, nearest kind first, failed loads retry with backoff, and a camera jump (teleport /
  // 快速定位) rescans at once instead of waiting out the scan interval.
  let glbStart = 0, glbScan = 0, glbActive = 0; const glbQueue = [], glbQueued = new Set(), glbRetry = {}, glbCam = { x: 1e9, z: 1e9 };
  const glbUrl = () => { const m = location.search.match(/[?&]glburl=([^&]+)/); return m ? decodeURIComponent(m[1]) : undefined; };   // ?glburl= (test): every model from that url
  function queueGlb(kind) { if (glbQueued.has(kind) || GLBS[kind].state === "ready" || GLBS[kind].state === "loading") return; glbQueued.add(kind); if (GLBS[kind].state !== "ready") GLBS[kind].state = "queued"; glbQueue.push(kind); pumpGlb(); }
  function pumpGlb() {
    while (glbActive < 3 && glbQueue.length) {
      const kind = glbQueue.shift(); glbQueued.delete(kind); glbActive++;
      loadModel(kind, glbUrl()).then((P) => {
        glbActive--;
        if (P) { delete glbRetry[kind]; const ks = new Set([kind, MODELS[kind].base]); for (const a of actors) if (ks.has(a.kind)) attachGlb(a); for (const a of api.lineup) if (ks.has(a.kind)) attachGlb(a); for (const a of patrol) if (ks.has(a.kind)) attachGlb(a); }
        else { const n = (glbRetry[kind] = (glbRetry[kind] || 0) + 1); GLBS[kind].retryAt = performance.now() + Math.min(30000, 4000 * n); }   // failed: scan requeues after backoff
        pumpGlb();
      });
    }
  }
  function maybeLoadGlb(now) {
    if (/[?&]noglb\b/.test(location.search)) return;
    if (!glbStart) {
      if (window.__bload ? !window.__bloadDone : now < 15000) return;   // loading screen gone (js/bload.js __bloadDone); without a loading screen, 15 s in
      glbStart = now; setTimeout(() => queueGlb("emperor"), 600); return;
    }
    const jumped = Math.hypot(cp.x - glbCam.x, cp.z - glbCam.z) > 30;   // teleport / 快速定位: rescan now, in-range people included
    if (!jumped && (now - glbScan < 500 || now - glbStart < 600)) return; glbScan = now; glbCam.x = cp.x; glbCam.z = cp.z;
    const want = new Map();   // kind -> nearest distance, so the people in front of the player load first
    for (const a of actors.concat(api.lineup, patrol)) {
      if (!glbOk(a) || !a.root.visible) continue;
      const d = Math.hypot(cp.x - a.root.position.x, cp.z - a.root.position.z); if (d >= GLB_LOAD) continue;
      if (GLBS[a.kind].state === "ready") { if (!a.gfig) attachGlb(a); continue; }   // attach anyone the completion pass missed
      if (GLBS[a.kind].state === "failed" && now < (GLBS[a.kind].retryAt || 0)) continue;
      if (!want.has(a.kind) || d < want.get(a.kind)) want.set(a.kind, d);
    }
    for (const [kind] of [...want].sort((p, q) => p[1] - q[1])) queueGlb(kind);
  }

  // ---- 宫中 clock: game minutes; at ×1 one real second = one game minute (1 day = 24 min, 1 时辰 = 2 min)
  const bj = () => { const d = new Date(Date.now() + 8 * 3600000); return d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60; };
  const q = location.search.match(/[?&]npct=(\d{1,2}):(\d{2})/), qd = location.search.match(/[?&]day=(\d{1,2})\b/);
  // calendar day: ?day=N (1…10) or the real date in Beijing (days since 1970, so everybody is on the same episode the same day)
  const clock = { min: q ? +q[1] * 60 + +q[2] : bj(), rate: 1, day: qd ? Math.max(0, Math.min(NDAYS - 1, +qd[1] - 1)) : Math.floor((Date.now() + 8 * 3600000) / 86400000) };
  const ABS = () => clock.day * 1440 + clock.min, DIDX = () => ((clock.day % NDAYS) + NDAYS) % NDAYS;
  const RATES = [1, 4, 15, 60];
  // 参观 (default) / 故事 mode: ?mode= wins, else the remembered choice, else 参观
  const MODE_KEY = "gugong.mode", modeQ = (location.search.match(/[?&]mode=(story|visit)\b/) || [])[1];
  let modeSaved = null; try { modeSaved = localStorage.getItem(MODE_KEY); } catch (e) {}
  let story = modeQ ? modeQ === "story" : modeSaved === "story";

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
  // 四期 episode props (AI 生成 低模, sizes est.): 选秀 / 一丈红 扶手椅 (shown in their windows), 翊坤宫殿前 欢宜香炉, 御花园 秋千架
  const evChairs = {};
  for (const k of ["ccChairs", "ykChair"]) { const P = EV_PROPS[k], G = new THREE.Group(); G.name = "npc_ev_" + k; G.visible = false; scene.add(G);
    for (const [x, z, yaw] of P.seats) { const c = new THREE.Group(); c.position.set(x, P.floor, z); c.rotation.y = yaw; G.add(c);
      boxIn(c, zitan, -0.28, 0.44, -0.28, 0.28, 0.5, 0.28); boxIn(c, k === "ccChairs" ? yel : felt, -0.25, 0.5, -0.25, 0.25, 0.53, 0.25);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxIn(c, zitan, sx * 0.24 - 0.025, 0, sz * 0.24 - 0.025, sx * 0.24 + 0.025, 0.44, sz * 0.24 + 0.025);
      boxIn(c, zitan, -0.28, 0.5, -0.28, 0.28, 1.08, -0.23); for (const sx of [-1, 1]) boxIn(c, zitan, sx * 0.26 - 0.02, 0.5, -0.28, sx * 0.26 + 0.02, 0.76, 0.28); }
    mergeGroup(G); evChairs[k] = { G, P, boxes: evBoxes().filter((b) => b.k === k).map((b) => b.box), on: false, col: false }; }
  const censer = new THREE.Group(); censer.name = "npc_censer"; { const c = EV_PROPS.censer, f = c.floor; censer.position.set(c.at[0], f, c.at[1]); scene.add(censer);
    boxIn(censer, zitan, -0.32, 0, -0.32, 0.32, 0.36, 0.32);   // 座
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.34, 14), bronze); body.position.y = 0.55; censer.add(body);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 14), bronze); lid.position.y = 0.82; censer.add(lid);
    for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.1), bronze); ear.position.set(sx * 0.25, 0.74, 0); censer.add(ear); }
    mergeGroup(censer); }
  const swing = new THREE.Group(); swing.name = "npc_swing"; const swingSeat = new THREE.Group(); { const w = EV_PROPS.swing, f = w.floor; swing.position.set(w.at[0], f, w.at[1]); scene.add(swing);
    const frame = new THREE.Group(); swing.add(frame);
    for (const sx of [-1.3, 1.3]) { boxIn(frame, red, sx - 0.07, 0, -0.07, sx + 0.07, 3.0, 0.07); boxIn(frame, red, sx - 0.06, 0, -0.5, sx + 0.06, 0.12, 0.5); }
    boxIn(frame, red, -1.42, 2.92, -0.08, 1.42, 3.06, 0.08); mergeGroup(frame);
    swingSeat.position.y = 3.0; swing.add(swingSeat);   // pivot on the crossbar; ropes 2.45 m to the seat board
    for (const sx of [-0.3, 0.3]) boxIn(swingSeat, strawMat, sx - 0.012, -2.45, -0.012, sx + 0.012, 0, 0.012);
    boxIn(swingSeat, woodMat, -0.34, -2.5, -0.14, 0.34, -2.45, 0.14); mergeGroup(swingSeat); }
  // 倚梅园 落雪: local snow (points) around the scene, only in its window — the sky is not touched
  const snowN = 1400, snowPos = new Float32Array(snowN * 3), SN = EV_PROPS.snow;
  for (let i = 0; i < snowN; i++) { snowPos[i * 3] = SN.at[0] + (Math.random() * 2 - 1) * SN.r; snowPos[i * 3 + 1] = Math.random() * 9; snowPos[i * 3 + 2] = SN.at[1] + (Math.random() * 2 - 1) * SN.r; }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, transparent: true, opacity: 0.85, depthWrite: false })); snow.visible = false; snow.frustumCulled = false; scene.add(snow);
  // 倚梅园 夜色以灯光代述: two standing 宫灯 (emissive) with a warm glow pool on the snow — no scene light added, the sky is not touched (AI 生成 低模, sizes est.)
  const lamps = new THREE.Group(); lamps.name = "npc_yimei_lamps"; lamps.visible = false; scene.add(lamps);
  { const glowMat = new THREE.MeshBasicMaterial({ color: C(0xffb060), transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending });   // 0.32 → 0.5 → 0.36 (2026-12-20: with the brighter night floor 0.5 read as a flat cream disc)
    const haloMat = new THREE.MeshBasicMaterial({ color: C(0xffc070), transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const [x, z] of SN.lamps) { const g = new THREE.Group(); g.position.set(x, 0.02, z); lamps.add(g);
      boxIn(g, red, -0.035, 0, -0.035, 0.035, 1.75, 0.035); boxIn(g, red, -0.2, 0, -0.2, 0.2, 0.08, 0.2); boxIn(g, red, -0.03, 1.7, -0.03, 0.03, 1.74, 0.36);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12), lampMat); l.position.set(0, 1.42, 0.36); g.add(l);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(3.0, 28), glowMat); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, 0.36); g.add(pool);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), haloMat); halo.position.set(0, 1.42, 0.36); g.add(halo); } }
  mergeGroup(prop); for (const c of fixed.children) mergeGroup(c);
  let propCols = false, fixedCols = false;
  function setProp(on) {
    prop.visible = on; const W = DBG().world, P = DBG().player; if (!W) return;
    if (!fixedCols) { const p = P && P.pos, inside = (b) => p && p.x > b[0] - 0.4 && p.x < b[3] + 0.4 && p.z > b[2] - 0.4 && p.z < b[5] + 0.4;
      const cols = [...PROPS.chairs, ...PROPS.bed, ...evBoxes().filter((b) => !b.win).map((b) => b.box)]; if (!cols.some(inside)) { W.add(cols, "npcfixed"); fixedCols = true; } }
    for (const [k, E] of Object.entries(evChairs)) {   // episode chairs: a collider only while they are out (never dropped onto the player)
      const p = P && P.pos, inside = (b) => p && p.x > b[0] - 0.4 && p.x < b[3] + 0.4 && p.z > b[2] - 0.4 && p.z < b[5] + 0.4;
      if (E.on && !E.col && !E.boxes.some(inside)) { W.add(E.boxes, "npcev_" + k); E.col = true; }
      if (!E.on && E.col) { W.remove("npcev_" + k); E.col = false; } }
    if (on && !propCols) { const p = P && P.pos; if (p && Math.abs(p.x) < 1.8 && p.z > -621.7 && p.z < -619.1) return;   // never drop a collider onto the player
      W.add(PROPS.qqm, "npcprop"); propCols = true; }
    if (!on && propCols) { W.remove("npcprop"); propCols = false; }
  }

  // ---- caption bar + clock panel
  const cap = document.createElement("div");
  cap.style.cssText = "position:fixed;left:50%;bottom:86px;transform:translateX(-50%);max-width:88%;background:rgba(20,10,5,.72);color:#ffe9a8;padding:8px 14px;border-radius:10px;font-size:15px;text-align:center;z-index:20;pointer-events:none;white-space:pre-line;line-height:1.5";
  const ui = document.createElement("div");
  ui.style.cssText = "position:fixed;left:8px;top:calc(max(8px, env(safe-area-inset-top)) + 44px);z-index:5;display:flex;gap:4px;align-items:center;font-size:13px;background:rgba(40,24,16,.72);border:1px solid rgba(214,178,110,.55);border-radius:8px;padding:3px 4px;color:#f7f0e3";
  const btn = (t, title) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.title = title; b.style.cssText = "font:inherit;color:#f7f0e3;background:rgba(120,40,24,.5);border:1px solid rgba(214,178,110,.45);border-radius:6px;padding:3px 7px;pointer-events:auto"; return b; };
  const lab = document.createElement("span"); lab.style.cssText = "padding:0 4px;min-width:8.6em;text-align:center"; lab.title = "宫中时间：游戏内一天 = 24 分钟（1 时辰 = 2 分钟）";
  const bPrev = btn("◀", "跳到上一个时辰"), bNext = btn("▶", "跳到下一个时辰"), bRate = btn("×1", "调速");
  const bMode = btn("", "参观模式：无剧情人物与字幕，只有巡逻队，安静逛宫城；故事模式：《甄嬛传》剧情全开。点按切换，选择会被记住");
  // 四期: day / episode picker — choosing an episode jumps to that day, a few minutes before its first beat
  const sel = document.createElement("select"); sel.title = "第几天 / 第几集（10 天一轮）"; sel.style.cssText = "font:inherit;color:#f7f0e3;background:rgba(120,40,24,.6);border:1px solid rgba(214,178,110,.45);border-radius:6px;padding:2px 3px;max-width:11em;pointer-events:auto";
  EPISODES.forEach((S, i) => { const o = document.createElement("option"); o.value = String(i); o.textContent = `第${i + 1}天 · ${S.title}（${S.sc}时）`; sel.appendChild(o); });
  ui.append(bMode, bPrev, lab, bNext, bRate, sel);
  sel.addEventListener("change", (e) => { e.stopPropagation(); api.gotoEpisode(+sel.value + 1); });
  for (const ev of ["pointerdown", "keydown"]) sel.addEventListener(ev, (e) => e.stopPropagation());
  bMode.addEventListener("click", (e) => { e.stopPropagation(); setMode(story ? "visit" : "story"); });
  bMode.addEventListener("pointerdown", (e) => e.stopPropagation());
  // switch at once: 参观 hides the cast / captions / episode picker / episode props (step() keeps them off, patrols and the clock run on);
  // back to 故事 the cast re-seats itself from the clock (seen=false, like a time jump)
  function setMode(m, save = true) {
    story = m === "story";
    if (save) { try { localStorage.setItem(MODE_KEY, story ? "story" : "visit"); } catch (e) {} }
    bMode.textContent = story ? "故事模式" : "参观模式";
    bMode.style.background = story ? "rgba(150,38,26,.92)" : "rgba(120,40,24,.5)";
    sel.style.display = story ? "" : "none";
    if (!story) { cap.style.display = "none"; lastCap = ""; focus = null; for (const a of actors) { a.root.visible = false; a.plate.visible = false; } }
    else for (const a of actors) a.seen = false;
    updLab();
    const t = document.getElementById("toast");
    if (t && save) { t.textContent = story ? "故事模式：《甄嬛传》剧情开启" : "参观模式：安静逛宫城（只有巡逻队）"; t.hidden = false; clearTimeout(t.t); t.t = setTimeout(() => (t.hidden = true), 2200); }
  }
  setTimeout(() => { document.body.appendChild(cap); document.body.appendChild(ui); }, 500);
  const jump = (d) => { const s = shichenOf(clock.min); let t = s.start + d * 120 + 0.01; if (s.start > clock.min + 1) t -= 1440;   // 子时 starts the evening before
    api.setAbs(clock.day * 1440 + t); };
  bPrev.addEventListener("click", (e) => { e.stopPropagation(); const s = shichenOf(clock.min), into = ((clock.min - s.start) % 1440 + 1440) % 1440; jump(into > 4 ? 0 : -1); });
  bNext.addEventListener("click", (e) => { e.stopPropagation(); jump(1); });
  bRate.addEventListener("click", (e) => { e.stopPropagation(); api.setRate(RATES[(RATES.indexOf(clock.rate) + 1) % RATES.length]); });
  for (const b of [bPrev, bNext, bRate]) b.addEventListener("pointerdown", (e) => e.stopPropagation());

  const KE = ["初", "初一刻", "初二刻", "初三刻", "正", "正一刻", "正二刻", "正三刻"];
  const stepOf = (m) => (m && m.B && m.B.g.steps[m.step]) || null;
  function eventInfo(o) {
    const head = o.ms[0], m = head.m || memberAtDay(o.GB, 0, ABS()), st = stepOf(m) || o.g.steps[0], hp = head.root.position;
    const sc = shichenOf(clock.min), place = placeAt(hp.x, hp.z, hp.y), seg = m.seg;
    return { o, st, place, desc: `【${sc.name}时 · ${place}】${st.text}`, lines: (st.lines || []).map(([n, l]) => `${n}：${l}`), t0: seg ? seg.t0 : 0, hidden: !!m.hidden };
  }
  let capT = 0, focus = null, focusT = 0, lastCap = "";
  // the episode on now (if any) and whether the player is near it: its place, its route (第七集 仪仗), or anyone playing in it within 40 m
  function sceneNear(cp) {
    const S = sceneAt(ABS()); if (!S) return null;
    if (Math.hypot(cp.x - S.at[0], cp.z - S.at[1]) < S.r) return S;
    if (S.route) for (let i = 1; i < S.route.length; i++) { const a = S.route[i - 1], b = S.route[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((cp.x - a[0]) * dx + (cp.z - a[1]) * dz) / l2)); if (Math.hypot(cp.x - a[0] - u * dx, cp.z - a[1] - u * dz) < 30) return S; }
    for (const a of actors) { if (!a.root.visible || !a.m) continue; const st = stepOf(a.m); if (st && st.ev === S.id && a.root.position.distanceTo(cp) < 40) return S; }
    return null;
  }
  function caption(now) {
    if (!story) { cap.style.display = "none"; updLab(); api.caption = { text: "", focus: null, scene: null }; return; }   // 参观: no captions, clock label only
    const cam = CAM(); if (!cam) return;
    const S = sceneNear(cam.position);
    if (S) {   // the episode first: 时辰 + 地点 + 第几集 + this beat, and the line being spoken now (lines spread over the beat)
      const { i, b, u } = beatAt(S, ABS()), L = b.lines || [], line = L.length ? L[Math.min(L.length - 1, Math.floor(u * L.length))] : null;
      const text = `【${S.sc}时 · ${S.place}】第${S.ep}集《${S.title}》：${b.text}` + (line ? "\n" + line[0] + "：" + line[1] : "");
      if (text !== lastCap) { cap.textContent = text; cap.style.display = ""; lastCap = text; }
      focus = null; updLab(); api.caption = { text, focus: null, scene: S.id, beat: i }; return;
    }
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
    updLab(); api.caption = { text, focus: focusId, scene: null };
  }
  function updLab() {
    const sc = shichenOf(clock.min), into = ((clock.min - sc.start) % 1440 + 1440) % 1440, d = DIDX();
    lab.textContent = (story ? `第${d + 1}天 · ` : "") + `宫中 ${sc.name}${KE[Math.min(7, Math.floor(into / 15))]} ${fmt(clock.min)}`; bRate.textContent = "×" + clock.rate;
    if (sel.value !== String(d) && document.activeElement !== sel) sel.value = String(d);
  }
  setMode(story ? "story" : "visit", false);   // paint the toggle / picker for the starting mode (no toast, nothing saved)

  // ---- per frame
  const DRAW = 130, PLATE = 170, cp = new THREE.Vector3(), openers = [];
  window.__npcOpeners = openers; window.__npcRate = 1;
  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    try { step(now); } catch (err) { if (!api.err) { api.err = String(err && err.stack || err); console.error("npc", err); } }
  }
  const IDLE = { wait: 1, stand: 1 };
  const m0fade = (a) => !!(a.m && a.m.fade);
  function step(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    clock.min += dt * clock.rate; while (clock.min >= 1440) { clock.min -= 1440; clock.day++; } window.__npcRate = clock.rate;
    const A = ABS();
    const cam = CAM(); if (cam) cp.copy(cam.position); maybeLoadGlb(now);
    openers.length = 0;
    if (!story) for (const a of actors) if (a.root.visible) { a.root.visible = false; a.plate.visible = false; }   // 参观: cast off stage (patrols below still walk)
    if (story) for (const o of groups) for (const a of o.ms) {
      let x, z, y, yaw, act, moving = false, hidden = false, carry = null;
      if (a.hold) { [x, z, yaw] = a.hold; y = a.holdY != null ? a.holdY : a.y; act = a.holdAct || "stand"; a.m = null; }
      else { const m = memberAtDay(o.GB, a.k, A); a.m = m; x = m.x; z = m.z; y = m.y; yaw = m.yaw; act = m.act; moving = m.moving; hidden = m.hidden || FIXED_OFF.has(o.g.id); carry = m.carry || null;   // 2026-12-26: fixed posts replaced by patrol squads
        if (a.alt) { const st = stepOf(m), look = (st && st.look) || m.B.g.look || null; if (look !== a.look) { a.look = look; const F = look ? a.alt : a.base0; a.base0.fig.mesh.visible = false; a.alt.fig.mesh.visible = false; a.fig = F.fig; a.anim = F.anim; a.seen = false; } } }
      // 淡出 (一丈红, 驾崩): a stay marked fade goes from visible to hidden over 1.5 s (real) instead of vanishing (not on a jump)
      const FM = a.useG ? a.gfig.mesh : a.fig.mesh;   // the figure on show (皇帝 3D 模型 or procedural)
      if (hidden && a.m && a.m.fade && a.wasVis && !a.fading && a.seen === true) { a.fading = now; a.fadeMesh = FM; a.baseMat = FM.material; if (!a.fadeMat || a.fadeMat.map !== a.baseMat.map) { a.fadeMat = a.baseMat.clone(); a.fadeMat.transparent = true; } FM.material = a.fadeMat; }
      if (a.fading) { const u = (now - a.fading) / 1500; if (!hidden || u >= 1) { a.fading = 0; a.fadeMesh.material = a.baseMat; } else { a.fadeMat.opacity = 1 - u; hidden = false; } }
      const p = a.root.position, jumpd = Math.hypot(x - p.x, z - p.z), first = a.seen !== true; a.seen = true;
      const d = Math.hypot(cp.x - x, cp.z - z), vis = d < DRAW && !hidden;
      if (moving && !first && jumpd < 4 && vis) a.anim.advance(jumpd);
      // 候场 small motions (deterministic per person): bow the head now and then, and a 拂袖 once a cycle
      if (!moving && IDLE[act] && !a.hold) { const ph = ((now / 1000 + a.seed) % 24); if (ph < 4) act = "lowhead"; if (vis && a.lastPh != null && a.lastPh < 12 && ph >= 12) a.anim.set("flick"); a.lastPh = ph; }
      if (o.g.carry !== "tray") a.anim.carry = carry === "lantern" || carry === "sweep" ? carry : null;
      if (a.lantern) a.lantern.visible = carry === "lantern"; if (a.broom) a.broom.visible = carry === "sweep";
      if (a.censer) a.censer.visible = carry === "censer"; if (a.bowl) a.bowl.visible = carry === "bowl";
      if (carry === "censer" || carry === "bowl") a.anim.carry = "tray";
      if (act === "flick") { if (a.lastAct !== "flick") a.anim.set("flick"); a.lastAct = act; act = "stand"; } else a.lastAct = act;   // 拂袖 once on entering the stay
      a.anim.set(act);
      if (act === "swing") { const sw = Math.sin(a.anim.t * 1.9) * 0.35, L = 2.45; swingSeat.rotation.x = -sw; x += 0; z += Math.sin(sw) * L; y += (1 - Math.cos(sw)) * L; a.swinging = true; }   // 荡秋千: ride the rope arc (the pose sways the legs)
      else if (a.swinging) { a.swinging = false; swingSeat.rotation.x = 0; }
      if (first || jumpd > 4 || act === "swing") { a.root.rotation.y = yaw; p.set(x, y, z); }
      else { const d0 = yaw - a.root.rotation.y, dd = Math.atan2(Math.sin(d0), Math.cos(d0)); a.root.rotation.y += dd * Math.min(1, dt * 8); p.set(x, y > p.y || !moving ? y : Math.max(y, p.y - dt * 3), z); }
      a.wasVis = !hidden;
      a.root.visible = !hidden; a.fig.mesh.visible = vis;
      if (a.gfig) { const near = a.fading ? a.useG : a.useG ? d < GLB_FAR : d < GLB_NEAR, g = vis && near && !procOf(a).has(act) && !a.look; lodFade(a, g, dt, vis && !a.look); if (a.lodTo && a.lodT >= 1) a.fig.mesh.visible = false; }
      const lead = o.ms[0].root.position, withLead = Math.hypot(lead.x - x, lead.z - z) < 6;
      const follower = a.k > 0 && withLead && (o.ms.length > 2 ? d > 12 : d > 25);   // a group folds its plates into the leader's at range (二期 rule, 三期 for pairs too)
      a.plate.visible = !hidden && d < PLATE && !follower;
      const lie = act === "lie", py = lie ? 0.95 : act === "sit" || act === "write" || act === "reach" ? 1.78 : act === "kneel" || act === "kowtow" || act === "present" ? 1.45 : 2.08;
      a.plateY = py; a.plateZ = lie ? -0.85 : 0; a.plate.position.set(0, py + (a.plateDy || 0), a.plateZ);
      if (vis && !a.frozen) a.anim.update(dt);
      const s = Math.max(1, d / 5); a.plate.scale.set(a.plate.userData.base[0] * s, a.plate.userData.base[1] * s, 1);
      if (!hidden && d < 200) openers.push([x, p.y, z, moving ? 1 : 0])  // 2026-12-23: stationary residents (sleeping/waiting indoors) must not hold doors open;
    }
    patrolStep(now, dt);
    if (story) declutter(dt);
    for (const a of api.lineup) { const d = Math.hypot(cp.x - a.root.position.x, cp.z - a.root.position.z); a.fig.mesh.visible = d < DRAW; if (a.gfig) { const g = d < (a.useG ? GLB_FAR : GLB_NEAR) && !api.lineupProc && !procOf(a).has(a.anim.act); lodFade(a, g, dt, d < DRAW); if (a.lodTo && a.lodT >= 1) a.fig.mesh.visible = false; } if (!a.frozen) a.anim.update(dt); }
    // episode props only in 故事; setProp still runs in 参观 so the fixed chairs / beds keep their colliders (and episode-chair colliders drop)
    for (const E of Object.values(evChairs)) { E.on = story && evWindow(E.P, A); E.G.visible = E.on; }
    const em = groups.find((o) => o.g.id === "emperor"), mm = em && em.ms[0].m, est = stepOf(mm); setProp(story && !!(est && est.prop));
    censer.visible = story && !censerGone(A);
    if (!story && swingSeat.rotation.x) swingSeat.rotation.x = 0;   // the swing frame stays as garden furniture, at rest
    snow.visible = story && evWindow(SN, A) && Math.hypot(cp.x - SN.at[0], cp.z - SN.at[1]) < 160; lamps.visible = snow.visible;
    if (snow.visible) { const P = snowGeo.attributes.position.array, fall = dt * 1.1; for (let i = 0; i < snowN; i++) { P[i * 3 + 1] -= fall * (0.7 + (i % 7) * 0.08); P[i * 3] += Math.sin(now / 900 + i) * dt * 0.15; if (P[i * 3 + 1] < 0) P[i * 3 + 1] += 9; } snowGeo.attributes.position.needsUpdate = true; }
    if (now - capT > 250) { capT = now; caption(now); }
  }
  // ---- 姓名牌错开 (2026-12-20): near plates that overlap on screen are stacked upward, nearest person lowest (its plate stays on its
  // head); one that would need more than 3 steps up fades out; a plate closer than ~2.5 m fades so it does not cover the view. Offsets ease
  // (no jitter when people move). Screen rectangles from the plate's world size (sprite, bottom-centre anchor) and the camera.
  const DQ = [], dv = new THREE.Vector3(), dw = new THREE.Vector3(), dcam = new THREE.Vector3();
  function declutter(dt) {
    const cam = CAM(); if (!cam) return;
    const W = innerWidth, Hh = innerHeight, f = (Hh / 2) / Math.tan((cam.fov * Math.PI) / 360); cam.getWorldDirection(dcam);
    DQ.length = 0;
    for (const o of groups) for (const a of o.ms) {
      const P = a.plate; if (!P.visible) { a.plateDy = 0; a.plateTgt = 0; continue; }
      const r = a.root, c = Math.cos(r.rotation.y), sn = Math.sin(r.rotation.y);
      dw.set(r.position.x + sn * a.plateZ, r.position.y + a.plateY, r.position.z + c * a.plateZ);
      const depth = dv.copy(dw).sub(cam.position).dot(dcam); if (depth < 0.3 || depth > 60) { a.plateTgt = 0; a.plateOp = depth < 0.3 ? 0 : 1; continue; }
      dv.copy(dw).project(cam); if (Math.abs(dv.x) > 1.3 || Math.abs(dv.y) > 1.3) { a.plateTgt = 0; a.plateOp = 1; continue; }
      const k = f / depth; DQ.push({ a, depth, k, x: ((dv.x + 1) / 2) * W, y: ((1 - dv.y) / 2) * Hh, w: P.scale.x * k, h: P.scale.y * k });
    }
    DQ.sort((p, q) => p.depth - q.depth);
    const placed = [];
    for (const e of DQ) {
      let off = 0, ok = false;
      for (let it = 0; it < 4 && !ok; it++) {
        ok = true;
        for (const r of placed) {
          const b = e.y - off, t = b - e.h;
          if (e.x + e.w * 0.46 > r.x0 && e.x - e.w * 0.46 < r.x1 && b > r.t && t < r.b) { off = e.y - (r.t - 2); ok = false; break; }
        }
      }
      const near = THREE.MathUtils.smoothstep(e.depth, 1.2, 2.6);
      e.a.plateTgt = ok ? off / e.k : 0; e.a.plateOp = ok ? 0.35 + 0.65 * near : 0;
      if (ok) placed.push({ x0: e.x - e.w * 0.46, x1: e.x + e.w * 0.46, t: e.y - off - e.h, b: e.y - off });
    }
    const u = Math.min(1, dt * 6);
    for (const o of groups) for (const a of o.ms) {
      if (!a.plate.visible) continue;
      a.plateDy = (a.plateDy || 0) + ((a.plateTgt || 0) - (a.plateDy || 0)) * u;
      const m = a.plate.material, op = a.plateOp == null ? 1 : a.plateOp; m.opacity += (op - m.opacity) * u;
      a.plate.position.y = a.plateY + a.plateDy;
    }
  }
  requestAnimationFrame(tick);

  // ---- test / showcase hooks (headless self-test + close-up screenshots)
  const api = {
    actors, groups, built, clock, GLB, GLBS, GLB_NEAR, GLB_PROC, GLB_PROC2, attachGlb, ACTIONS, person, SHICHEN, caption: null, prop, fixed, misses,
    setTime(min) { clock.min = ((min % 1440) + 1440) % 1440; for (const a of actors) a.seen = false; },   // positions recomputed from the new time (same day)
    setAbs(A) { clock.day = Math.floor(A / 1440); clock.min = A - clock.day * 1440; for (const a of actors) a.seen = false; },
    setDay(d) { clock.day = d; for (const a of actors) a.seen = false; },   // d = 0-based calendar day (episode d % 10 + 1)
    gotoEpisode(n, lead = 6) { const S = EPISODES[n - 1]; api.setAbs((n - 1) * 1440 + S.m0 - lead); },   // a few minutes before its first beat
    abs: () => ABS(), dayIdx: () => DIDX(), scene: () => sceneAt(ABS()), SCENES, EPISODES, SHIQIN, TEMPS,
    setShichen(name) { const i = SHICHEN.indexOf(name); if (i >= 0) api.setTime(((i * 2 - 1 + 24) % 24) * 60 + 0.01); },
    evProps: { evChairs, censer, swing, swingSeat, snow, lamps },
    setRate(r) { clock.rate = r; },
    get mode() { return story ? "story" : "visit"; }, setMode: (m) => setMode(m),
    captionAt(now) { caption(now); return api.caption; },
    at(gid, k, A) { const o = groups.find((g) => g.g.id === gid); return memberAtDay(o.GB, k, A == null ? ABS() : A); },
    pin(a, x, z, yaw, act, y) { a.frozen = false; a.hold = [x, z, yaw || 0]; a.holdAct = act || "stand"; a.holdY = y; a.anim.set(a.holdAct); if (act === "flick") { a.holdAct = "stand"; a.anim.set("flick"); } },
    free(a) { a.hold = null; a.seen = false; },
    byName(n) { return actors.find((a) => a.name === n); },
    patrol, squads, FIXED_OFF, patrolSpawn: (t) => spawnSquad(t, true),
    patrolState: () => squads.map((s) => ({ type: s.type, route: s.key, n: s.members.length, x: +s.members[0].root.position.x.toFixed(1), z: +s.members[0].root.position.z.toFixed(1), glb: s.members.map((a) => !!(a.gfig && a.gfig.mesh.visible)) })),
    lineup: [],
    settle(n = 40, dt = 0.1, walk) { for (const a of api.lineup) a.frozen = true; for (const a of api.lineup) for (let i = 0; i < n; i++) { if (walk) a.anim.advance(2 * dt); a.anim.update(dt); } },
    show(x, z, acts, list) {   // figures in a row (close-up sheets); list = [[kind, name, role, over]]
      if (!api.lineup.length) for (const [k, n, r, ov] of list || [["emperor", "皇帝", "大清皇帝"], ["empress", "皇后", "中宫 · 景仁宫"], ["huafei", "华妃", "翊坤宫主位"], ["zhenhuan", "甄嬛", "莞常在 · 碎玉轩"], ["supeisheng", "苏培盛", "御前总管太监"], ["guard", "侍卫", "乾清门侍卫"]]) {
        const a = person(k, n, r, ov); attachGlb(a); api.lineup.push(a); }
      api.lineup.forEach((a, i) => { const p = a.root.position; p.set(x + (i - (api.lineup.length - 1) / 2) * (api.gap || 1.6), 0, z); a.root.rotation.y = 0; a.anim.set(Array.isArray(acts) ? acts[i] : acts || "stand"); });
      return api.lineup;
    },
  };
  window.__npc = api;
  installPeople(api, THREE);
  return api;
}

// ---- 人物定位 (hark2, 2026-12-22): a 「人物」 group in the 快速定位 panel lists who is on stage now (the main cast always, greyed when not on
// stage; other named people only while on stage; crowds of one name — 侍卫, 太监, 宫女 … — are left out). A tap takes the player to 3–4 m from
// that person's position at the moment of the tap, facing them, on walkable floor on the same level and with a walkable straight path to them
// (so indoors it lands in the same room, outdoors not on a wall, a roof or the far side of one). The zone and areas around are loaded first
// through the page's own teleport (window.__dbg.tpGo: B 区 zone load + kit-hall warm-up), then the spot is picked and kept only when two
// frames of physics leave the player standing there (as hark1_nav goPoint). Any grid with data-people (here, or the tabbed panel) is filled.
const MAIN_CAST = ["皇帝", "新帝", "皇后", "华妃", "甄嬛", "沈眉庄", "安陵容", "端妃", "敬妃", "齐妃", "苏培盛", "剪秋", "槿汐", "浣碧", "流朱", "颂芝", "周宁海", "宝鹃", "吉祥", "小厦子"];
function installPeople(api, THREE) {
  const $ = (id) => document.getElementById(id), D = () => window.__dbg || {};
  const toast = (t) => { const el = $("toast"); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2200); };
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  const onStage = (a) => a.root.visible && !(a.m && a.m.hidden);
  function list() {
    if (api.mode !== "story") return [];   // 参观: nobody on stage to locate
    const cnt = new Map(); for (const a of api.actors) cnt.set(a.name, (cnt.get(a.name) || 0) + 1);
    const out = [];
    for (const n of MAIN_CAST) { const a = api.actors.find((x) => x.name === n && onStage(x)) || api.actors.find((x) => x.name === n); if (a && (onStage(a) || n !== "新帝")) out.push({ a, on: onStage(a), main: true }); }
    for (const a of api.actors) if (!MAIN_CAST.includes(a.name) && cnt.get(a.name) === 1 && onStage(a)) out.push({ a, on: true, main: false });
    return out;
  }
  const RING = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]);
  function walkDirs(W, x, y, z) {   // as hark1_nav: can the player walk 1.2 m away (STEP 0.45 up, ≤ 0.6 m down)?
    let ok = 0;
    for (const [cx, cz] of RING) { let yy = y, good = true;
      for (let d = 0.15; d <= 1.2 + 1e-6; d += 0.15) { const nx = x + cx * d, nz = z + cz * d; if (W.blocked(nx, nz, yy)) { good = false; break; } const f = W.floorAt(nx, nz, yy); if (f > yy + 0.45 || f < yy - 0.6) { good = false; break; } yy = Math.max(f, yy - 0.6); }
      if (good) ok++; }
    return ok;
  }
  // a walkable straight path from (x, y, z) to the person; the last `reach` m need not be walkable: 1.1 m, or 2.0 m for one lying /
  // sitting on furniture (the bed's / throne's collider, with the player's radius, reaches ≈ 1.3 m out from one lying on a 1.4 m deep bed)
  function pathTo(W, x, y, z, tx, tz, reach = 1.1) {
    const L = Math.hypot(tx - x, tz - z), n = Math.ceil((L - reach) / 0.15); let yy = y;
    for (let i = 1; i <= n; i++) { const u = (i * 0.15) / L, px = x + (tx - x) * u, pz = z + (tz - z) * u;
      if (W.blocked(px, pz, yy)) return false; const f = W.floorAt(px, pz, yy); if (f > yy + 0.45 || f < yy - 0.6) return false; yy = f; }
    return true;
  }
  // floor the person stands on: their own y, or for one lying / sitting on furniture the floor next to it (the lowest within 1.6 m)
  function baseFloor(W, a) {
    const p = a.root.position; let y = W.floorAt(p.x, p.z, p.y + 0.05);
    const act = a.anim && a.anim.act; if (act === "lie" || act === "sit" || act === "write") for (const [cx, cz] of RING) { const f = W.floorAt(p.x + cx * 1.6, p.z + cz * 1.6, p.y + 0.05); if (f < y && f > p.y - 1.5) y = f; }
    return y;
  }
  function spotNear(a, skip) {
    const W = D().world, p = a.root.position, y0 = baseFloor(W, a), fy0 = a.root.rotation.y, out = [];
    // in front of them first; one who is walking: beside the path (±90°), so they pass by instead of walking into the player
    const mv = !!(a.moving || (a.m && a.m.moving));
    // one lying down (bed): beside the body too (yaw runs along the body, head / feet ends are behind the bed's end curtains)
    const side = mv || (a.anim && a.anim.act === "lie"), reach = a.anim && /^(lie|sit|write)$/.test(a.anim.act) ? 2.0 : 1.1;
    // (walking: of two spots equally far off the path, the one behind them wins — not one they walk into)
    const front = (ang) => { const d = Math.abs(Math.atan2(Math.sin(ang - fy0), Math.cos(ang - fy0))); return side ? Math.abs(d - Math.PI / 2) + (mv && d < Math.PI / 2 - 0.01 ? 0.3 : 0) : d; };
    for (const r of [3.5, 3.0, 4.0, 2.5, 5.0, 6.0]) {
      const angs = []; for (let k = 0; k < 24; k++) angs.push((k / 24) * Math.PI * 2); angs.sort((u, v) => front(u) - front(v));
      for (const ang of angs) {   // ang: direction from the person (0 = +z, as root.rotation.y)
        const x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
        if (skip && skip.some((s) => Math.hypot(s[0] - x, s[1] - z) < 1.5)) continue;
        const pl = D().player && D().player.bounds; if (pl && (x < pl.x0 || x > pl.x1 || z < pl.z0 || z > pl.z1)) continue;
        const f = W.floorAt(x, z, y0 + 0.3); if (Math.abs(f - y0) > 0.35 || W.blocked(x, z, f)) continue;   // same level (not on a roof, a wall or a bed)
        if (walkDirs(W, x, f, z) < 4 || !pathTo(W, x, f, z, p.x, p.z, reach)) continue;
        out.push([x, f, z]); if (out.length >= 40) break;
      }
      if (out.length >= 40) break;
    }
    if (!out.length) return null;
    // in sight: no wall, partition, bed curtain or screen between the eye and the person (meshes only, not colliders); first clear one wins
    const sc = D().scene, npcG = sc && sc.getObjectByName("npc"), lift = a.anim && a.anim.act === "lie" ? 0.45 : 1.2;
    if (!sc) return out[0];
    const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    const objs = sc.children.filter((c) => c !== npcG && c.visible && !c.isLight && !c.isCamera);
    for (const c of out) {
      const e = new THREE.Vector3(c[0], c[1] + 1.6, c[2]), t = new THREE.Vector3(p.x, p.y + lift, p.z), dist = e.distanceTo(t);
      // up to 0.12 m short of the person (not 0.5: a bed's side curtain stands only ≈ 0.2 m from one lying on it; NPCs are not in objs)
      rc.set(e, t.sub(e).normalize()); rc.far = dist - 0.12;
      const hit = rc.intersectObjects(objs, true).find((h) => vis(h.object) && !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5));
      if (!hit) return c;
    }
    return out[0];
  }
  const rc = new THREE.Raycaster();
  let busy = false;
  async function go(a) {
    if (busy || !a) return null; busy = true;
    try {
      if (!onStage(a)) { toast(a.name + " 此刻不在场"); return null; }
      const d = D(), p = a.root.position.clone();   // the position at the moment of the tap
      const P = { x: p.x, y: p.y, z: p.z, yaw: a.root.rotation.y };
      await d.tpGo({ p: [p.x, Math.max(0, baseFloor(d.world, a)), p.z], yaw: d.player.yaw, pitch: 0 });   // loads the zone + areas (and closes the panel)
      for (let i = 0; i < 10; i++) await frame();
      const tgt = { root: { position: new THREE.Vector3(P.x, P.y, P.z), rotation: { y: P.yaw } }, anim: a.anim, moving: !!(a.m && a.m.moving) };
      let s = null; const skip = [];
      for (let k = 0; k < 4; k++) {
        s = spotNear(tgt, skip); if (!s) break;
        const dx = P.x - s[0], dz = P.z - s[2], dist = Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz);
        const look = P.y + (a.anim && a.anim.act === "lie" ? 0.45 : a.anim && /sit|write|kneel|kowtow|present/.test(a.anim.act) ? 0.9 : 1.3);
        const pitch = Math.max(-0.5, Math.min(0.3, Math.atan2(look - (s[1] + 1.6), dist)));
        d.player.place(s[0], s[1], s[2], yaw, pitch);
        for (let i = 0; i < 3; i++) await frame();
        const q = d.player.pos;
        if (Math.abs(q.y - s[1]) < 0.3 && Math.hypot(q.x - s[0], q.z - s[2]) < 0.5) { api.lastGo = { who: a.name, target: [P.x, P.y, P.z], spot: s, dist: +dist.toFixed(2), tries: k + 1 }; return api.lastGo; }
        skip.push([s[0], s[2]]); s = null;
      }
      toast("暂时到不了 " + a.name + " 身边，换个时候再试"); api.lastGo = { who: a.name, target: [P.x, P.y, P.z], spot: null }; return null;
    } finally { busy = false; }
  }
  function fill() {
    const grids = document.querySelectorAll("[data-people]"); if (!grids.length) return;
    const L = list(), sig = api.mode + "|" + L.map(({ a, on }) => a.name + (on ? 1 : 0) + (a.m && a.m.moving ? "w" : "")).join("|");
    for (const g of grids) {
      if (g.dataset.sig === sig && g.childElementCount) continue; g.dataset.sig = sig; g.textContent = "";
      if (api.mode !== "story") { const b = document.createElement("button"); b.type = "button"; b.disabled = true; b.style.opacity = "0.6";
        b.textContent = "参观模式"; const sm = document.createElement("small"); sm.textContent = "人物不在场 — 点时钟栏「参观模式」切到故事模式"; b.appendChild(sm); g.appendChild(b); continue; }
      for (const { a, on } of L) {
        const b = document.createElement("button"); b.type = "button"; b.textContent = a.name; b.disabled = !on; if (!on) b.style.opacity = "0.45";
        const sm = document.createElement("small"); sm.textContent = on ? (a.m && a.m.moving ? "走动中 · " : "") + (a.role || "") : "此刻不在场"; b.appendChild(sm);
        b.addEventListener("click", (ev) => { ev.stopPropagation(); go(a); });
        g.appendChild(b);
      }
    }
  }
  // the group in the panel as it is built by js/main.js (p.grp + div.grid), at the top
  const body = $("tpBody");
  if (body && !body.querySelector("[data-people]")) { const h = document.createElement("p"); h.className = "grp"; h.textContent = "人物"; const g = document.createElement("div"); g.className = "grid"; g.dataset.people = "1"; body.prepend(h, g); h.after(g); }
  const bt = $("btnTp"); if (bt) bt.addEventListener("click", () => setTimeout(fill, 0));
  setInterval(() => { const tp = $("tp"); if (tp && !tp.hidden) fill(); }, 2000);   // who is on stage changes while the panel is open
  fill();
  Object.assign(api, { people: list, goPerson: (n) => go(typeof n === "string" ? api.actors.find((x) => x.name === n && onStage(x)) || api.byName(n) : n), fillPeople: fill, spotNear, _spotDbg: { walkDirs, pathTo, baseFloor } });
}
