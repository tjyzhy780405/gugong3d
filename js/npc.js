// NPC 系统 (样板: Muse; 正式版 一期: hark2, 2026-12-19). 一期 = 造型 + 程序骨骼 + 动作库 (js/npcfig.js), on the sample's three lines.
// Kept from the sample: the three daily lines (皇帝+苏培盛 / 侍卫巡逻 / 御膳房送膳), the gold caption bar and its lines.
// Changed in 一期: figures (layered robes, hats, 旗头, Canvas 衣纹, 18-bone skeleton, one draw call each), gait driven by distance
// travelled (no foot sliding, 2 / 2.4 m/s), floor following with the player's step rule (steps up ≤ 0.45 m at a time, never through
// a 台基), distance LOD (far figures not drawn, still moving), name plates = 姓名 + 身份, and the 皇帝 loop moved off the 太和门
// 台基 (the sample loop ran through it at z −185). Routes / doors / 12 时辰 schedule are 二期, 三期 — not in this file yet.
import { makeFigure, Animator, namePlate, ACTIONS } from "./npcfig.js";
const STEP = 0.45;

export function installNPC(THREE, scene) {
  if (/[?&]nonpc\b/.test(location.search)) return { actors: [] };   // ?nonpc = no NPC (before / after frame-rate comparison)
  const group = new THREE.Group(); group.name = "npc"; scene.add(group);
  const W = () => (window.__dbg && window.__dbg.world) || null, CAM = () => (window.__dbg && window.__dbg.camera) || null;
  const actors = [];
  function person(kind, name, role, over) {
    const fig = makeFigure(kind, over), anim = new Animator(fig), root = new THREE.Group();
    root.add(fig.mesh); const plate = namePlate(name, role); plate.position.y = kind === "empress" || kind === "huafei" || kind === "zhenhuan" ? 2.12 : 2.08; root.add(plate);
    group.add(root); return { kind, name, role, fig, anim, root, plate, y: 0, dist: 0, speed: 0, route: null, hold: null };
  }
  function addActor(kind, name, role, route, speed, offset = 0, over, act, lat = 0) {
    const a = person(kind, name, role, over); a.route = route; a.lat = lat; a.speed = speed; a.dist = offset; a.walkAct = act || "walk"; a.lens = []; a.total = 0;
    for (let i = 0; i < route.length - 1; i++) { const l = Math.hypot(route[i + 1][0] - route[i][0], route[i + 1][1] - route[i][1]); a.lens.push(l); a.total += l; }
    actors.push(a); return a;
  }
  function along(a, d) {
    d = ((d % a.total) + a.total) % a.total; let i = 0; while (i < a.lens.length - 1 && d > a.lens[i]) { d -= a.lens[i]; i++; }
    const p = a.route[i], q = a.route[i + 1], t = a.lens[i] ? Math.min(1, d / a.lens[i]) : 0;
    const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, o = a.lat || 0;   // lat: walk beside the line (m, + = left of travel)
    return [p[0] + dx * t + (dz / l) * o, p[1] + dz * t - (dx / l) * o, Math.atan2(dx, dz)];
  }
  // ---- sample lines (coordinates: page metres; the 皇帝 loop sits on the 太和门广场 north of 内金水桥, clear of the 太和门 台基)
  const emperor = [[-30, -128], [30, -128], [40, -146], [30, -164], [-30, -164], [-40, -146], [-30, -128]];
  const guard = [[-55, -600], [55, -600], [68, -700], [68, -850], [0, -905], [-68, -850], [-68, -700], [-55, -600]];
  const meal = [[-110, -580], [-68, -620], [-68, -720], [-100, -725], [-68, -780], [-110, -785], [-68, -780], [68, -780], [88, -725], [68, -720], [68, -620], [-68, -620], [-110, -580]];
  addActor("emperor", "皇帝", "大清皇帝 · 养心殿", emperor, 2.0, 3);
  addActor("supeisheng", "苏培盛", "御前总管太监", emperor, 2.0, 0.6, null, "walk", -1.1).follow = actors[0];   // 随侍: half a step behind, on the emperor's right
  for (let i = 0; i < 4; i++) addActor("guard", "侍卫", "乾清门侍卫", guard, 2.4, i * 4);
  const MEAL = { robe: 0x2f5753, robeP: "plain", motif: 0x37625e, coat: 0x223230, coatLen: 0.62, coatP: "plain", coatTrim: 0x223230, cuff: 0x2f5753, hatTop: 0x9a8a5a, prop: "tray" };
  for (let i = 0; i < 6; i++) addActor("supeisheng", i ? "太监" : "送膳太监", i ? "御膳房" : "御膳房 · 送膳队", meal, 2.4, -i * 2.2, MEAL, "walk");

  // ---- caption bar (Muse's sample lines; 二期 ties them to the events)
  const cap = document.createElement("div");
  cap.style.cssText = "position:fixed;left:50%;bottom:86px;transform:translateX(-50%);max-width:88%;background:rgba(20,10,5,.72);color:#ffe9a8;padding:8px 14px;border-radius:10px;font-size:15px;text-align:center;z-index:9999;pointer-events:none";
  setTimeout(() => document.body.appendChild(cap), 500);
  const lines = [
    "【午时 · 内金水桥】皇帝散朝后经太和门广场回养心殿，苏培盛随侍。",
    "皇帝：今日早朝，军机处奏的河工银子，着户部再核一遍。",
    "苏培盛：嗻，奴才这就传旨。",
    "皇帝：午膳摆在养心殿，叫御膳房不必铺张。",
    "苏培盛：皇上勤政爱民，奴才记下了。",
    "【场景】侍卫在长街巡逻，御膳房送膳队正分送各宫。",
  ];
  let li = 0; cap.textContent = lines[0];
  setInterval(() => { li = (li + 1) % lines.length; cap.textContent = lines[li]; }, 4200);

  // ---- per frame
  const DRAW = 130, PLATE = 170, cp = new THREE.Vector3();
  function floorFollow(a, x, z) {
    const w = W(); if (!w) return a.y;
    const fy = w.floorAt(x, z, a.y);   // highest top ≤ y + STEP: climbs a step at a time, never onto a 台基 face
    if (fy >= a.y) return fy; return Math.max(fy, a.y - 0.12);   // step down
  }
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const cam = CAM(); if (cam) cp.copy(cam.position);
    for (const a of actors) {
      let x, z, yaw;
      if (a.hold) { [x, z, yaw] = a.hold; a.anim.set(a.holdAct || "stand"); if (a.holdAct === "walk") a.anim.advance(2 * dt); }
      else {
        const [x0, z0] = along(a, a.dist); a.dist += a.speed * dt; [x, z, yaw] = along(a, a.dist);
        if (a.lat) { if (a.px == null) { a.px = x; a.pz = z; } const k = Math.min(1, dt * 2.5), nx = a.px + (x - a.px) * k, nz = a.pz + (z - a.pz) * k; x = nx; z = nz; }   // side-walkers ease round the corners
        a.anim.set(a.walkAct); a.anim.advance(a.lat ? Math.hypot(x - a.px, z - a.pz) : Math.hypot(x - x0, z - z0)); if (a.lat) { a.px = x; a.pz = z; }
        const d0 = yaw - a.root.rotation.y, dd = Math.atan2(Math.sin(d0), Math.cos(d0)); yaw = a.root.rotation.y + dd * Math.min(1, dt * 6);   // turn smoothly at corners
      }
      a.y = a.hold && a.holdY != null ? a.holdY : floorFollow(a, x, z);
      a.root.position.set(x, a.y, z); a.root.rotation.y = yaw;
      const d = Math.hypot(cp.x - x, cp.z - z), vis = d < DRAW;
      a.fig.mesh.visible = vis; a.plate.visible = d < PLATE && !(a.follow && d > 30 && Math.hypot(a.follow.root.position.x - x, a.follow.root.position.z - z) < 5);   // a 随侍 folds its plate into its master's at range
      if (vis && !a.frozen) a.anim.update(dt);
      const s = Math.max(1, d / 5); a.plate.scale.set(a.plate.userData.base[0] * s, a.plate.userData.base[1] * s, 1);   // name plates keep a readable size on screen at range
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ---- test / showcase hooks (headless self-test + close-up screenshots)
  const api = {
    actors, ACTIONS, person,
    // freeze one actor at (x, z, yaw) doing act; y = given or floor
    pin(a, x, z, yaw, act, y) { a.frozen = false; a.hold = [x, z, yaw || 0]; a.holdAct = act || "stand"; a.holdY = y; a.anim.set(a.holdAct); if (act === "flick") { a.holdAct = "stand"; a.anim.set("flick"); } },
    free(a) { a.hold = null; },
    byName(n) { return actors.find((a) => a.name === n); },
    lineup: [],
    // advance the lineup's animators by n steps of dt (deterministic poses for screenshots; the frame loop keeps running too)
    settle(n = 40, dt = 0.1, walk) { for (const a of api.lineup) a.frozen = true; for (const a of api.lineup) for (let i = 0; i < n; i++) { if (walk) a.anim.advance(2 * dt); a.anim.update(dt); } },
    // the six 一期 样板 figures in a row, each doing act (one per figure, or one for all)
    show(x, z, acts) {
      if (!api.lineup.length) for (const [k, n, r] of [["emperor", "皇帝", "大清皇帝"], ["empress", "皇后", "中宫 · 景仁宫"], ["huafei", "华妃", "翊坤宫主位"], ["zhenhuan", "甄嬛", "莞常在 · 碎玉轩"], ["supeisheng", "苏培盛", "御前总管太监"], ["guard", "侍卫", "乾清门侍卫"]]) {
        const a = person(k, n, r); a.route = [[0, 0], [0, 1]]; a.lens = [1]; a.total = 1; actors.push(a); api.lineup.push(a); }
      api.lineup.forEach((a, i) => api.pin(a, x + (i - 2.5) * (api.gap || 1.6), z, 0, Array.isArray(acts) ? acts[i] : acts || "stand"));
      return api.lineup;
    },
  };
  window.__npc = api;
  return api;
}
