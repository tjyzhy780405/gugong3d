// B 区 (hark2, 2026-12-20): 天空 / 日夜跟随宫中时钟.
// The sky, the sun and moon, the day / night light, the 殿内 candle light (js/binterior.js reads env.info.el) and the 宫灯 night glow all
// follow the NPC 宫中 clock (js/npc.js: 1 day = 24 min at ×1, ×4 / ×15 / ×60, jump 时辰 / day) instead of the browser's real time.
// Installed from the end of js/main.js (append-only); js/env.js and js/sun.js are not edited: this file replaces env.now() on the
// instance (new mode "palace") and wraps env.update() to cap how often the sky is re-baked into the image-based light when the clock runs fast.
//
// 天时 (estimated):
//  - date: a winter date, 2026-12-04 + (palace day mod 10) (Beijing): 日出 ≈ 07:31, 日落 ≈ 16:49 (Meeus / NOAA in js/sun.js, 估计 for
//    the 宫中 calendar). The moon follows the palace day; the epoch is chosen so the moon is below the horizon when day 10 wraps to day 1
//    (00:00, during the 驾崩 scene), so it never jumps in view.
//  - 「日出于卯」: in a Beijing winter 卯时 (05:00–07:00) is still dark (05:05 → sun −27°), but the script has the new emperor enthroned
//    at 天亮. So the palace morning is pulled forward: sky time = palace time + a smooth offset that rises 03:00 → 05:00 to +100 min, holds to
//    06:00 and eases back to 0 by 11:00 (the mapping stays monotonic, slope 0.5…2.3). 05:05 → sky 06:45 (sun −8°, 黎明), 05:50 → 07:30
//    (日出), so in palace time 日出 ≈ 05:51 (卯初), 日落 16:49 (申正), 戌 / 子 are deep night. ?sky=astro turns the offset off (pure winter).
//  - ?realsky (or the panel's 「实时」 button): back to the original real-time Beijing sky; the NPC clock keeps its own time then.
import { sunPosition, beijingAt } from "./sun.js";

const EPOCH = Date.UTC(2026, 11, 4, 0, 0, 0) - 8 * 3600000;   // 2026-12-04 00:00 Beijing
const DAWN_D = 100;   // minutes the palace morning is pulled forward (估计 / stylised, see above)
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function dawnOffset(m) {   // palace minute (0…1440) → minutes added for the sky
  if (m < 180 || m > 660) return 0;
  if (m < 300) return DAWN_D * sm(180, 300, m);
  if (m <= 360) return DAWN_D;
  return DAWN_D * (1 - sm(360, 660, m));
}

export function installSkyClock({ THREE, env, Q }) {
  const npc = () => window.__npc && window.__npc.clock ? window.__npc : null;
  const astro = Q.get("sky") === "astro";
  const S = window.__sky = {
    astro, pmrem: 0, pmremSkipped: 0, minGapMs: 250,
    skyMin(m) { return astro ? m : m + dawnOffset(m); },
    palaceMin(sky) {   // inverse (bisection; the mapping is monotonic on 0…1440)
      if (astro) return sky;
      let a = 0, b = 1440; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (c + dawnOffset(c) < sky) a = c; else b = c; } return (a + b) / 2;
    },
    date() {   // the instant the sky shows for the current palace clock
      const n = npc(); if (!n) return beijingAt(new Date(), env.manualMin);
      const c = n.clock, d = ((c.day % 10) + 10) % 10;
      return new Date(EPOCH + d * 86400000 + S.skyMin(c.min) * 60000);
    },
  };

  // ---- env.now(): mode "palace" (default) | the original "real" / "manual"
  const now0 = env.now.bind(env);
  env.now = function () { return this.mode === "palace" ? S.date() : now0(); };
  if (!Q.has("realsky")) env.mode = "palace";

  // ---- image-based light: env.update() re-bakes the sky into a PMREM when the sun moved > 1.5°; at ×60 that is several times a second.
  // Cap it at one bake per 250 ms (real time) by telling env, between bakes, that the light is already where the sun is now. The last real
  // bake is remembered here, so after the gap env compares against it again and the light catches up.
  const fromScene0 = env.pmrem.fromScene.bind(env.pmrem);
  let lastBake = -1e9, baked = null;
  env.pmrem.fromScene = function (...a) { lastBake = performance.now(); S.pmrem++; const r = fromScene0(...a); baked = "pending"; return r; };
  const update0 = env.update.bind(env), lv = env.lastEnv;
  env.update = function (dt) {
    let hold = false;
    if (this.mode === "palace" && baked && baked !== "pending" && performance.now() - lastBake < S.minGapMs) {
      const s = sunPosition(S.date()), el = s.elevation;
      hold = true; lv.el = el; lv.az = s.azimuth; lv.night = 1 - THREE.MathUtils.smoothstep(el, -12, -2); lv.cloud = this.cur.cloud;
    } else if (baked && baked !== "pending") Object.assign(lv, baked);
    const before = S.pmrem, r = update0(dt);
    if (S.pmrem !== before) baked = { el: lv.el, az: lv.az, cloud: lv.cloud, night: lv.night };
    if (hold) S.pmremSkipped++;
    return r;
  };

  // ---- panel: a 「宫中」 button beside 实时 / 晨 / 午 / 昏 / 夜; presets and the slider move the palace clock (to the palace time whose sky
  // matches that preset) while the sky stays on it; 「实时」 leaves it (sky on real Beijing time, NPCs on their own clock).
  const $ = (id) => document.getElementById(id);
  const seg = document.querySelector("[data-time]") && document.querySelector("[data-time]").parentElement;
  let bP = null;
  if (seg) {
    bP = document.createElement("button"); bP.type = "button"; bP.dataset.sky = "palace"; bP.textContent = "宫中";
    bP.title = "天空跟随宫中时钟（与人物同一时钟）";
    seg.insertBefore(bP, seg.querySelector("[data-time]"));
    bP.addEventListener("click", () => { if (env.look && window.__dbg && window.__dbg.setLook) window.__dbg.setLook(false); env.mode = "palace"; syncUi(); });
  }
  const PRE = { dawn: 7 * 60 + 30, noon: 12 * 60, dusk: 17 * 60 + 30, night: 22 * 60 };
  for (const b of document.querySelectorAll("[data-time]")) b.addEventListener("click", () => {   // runs after main.js's own handler
    const v = b.dataset.time;
    if (v !== "real" && PRE[v] != null && npc()) { npc().setTime(S.palaceMin(PRE[v])); env.mode = "palace"; }
    syncUi();
  });
  const sl = $("timeSlider");
  if (sl) sl.addEventListener("input", () => { if (npc()) { npc().setTime(S.palaceMin(+sl.value)); env.mode = "palace"; } syncUi(); });
  let note = null;
  if ($("envNow")) { note = document.createElement("p"); note.className = "note"; note.id = "skyClockNote"; $("envNow").after(note); }
  const pad = (n) => String(Math.floor(n)).padStart(2, "0"), hm = (m) => { m = ((m % 1440) + 1440) % 1440; return pad(m / 60) + ":" + pad(m % 60); };
  function syncUi() {
    const on = env.mode === "palace";
    if (bP) bP.classList.toggle("on", on);
    if (on) for (const b of document.querySelectorAll("[data-time]")) b.classList.remove("on");
    if (sl) sl.classList.toggle("dim", env.mode === "real");
  }
  let dragging = false;
  if (sl) { sl.addEventListener("pointerdown", () => (dragging = true)); addEventListener("pointerup", () => (dragging = false)); }
  setInterval(() => {
    syncUi();
    const n = npc(); if (!n || !note) return;
    if (env.mode === "palace") {
      const sk = S.skyMin(n.clock.min);
      if (sl && !dragging) sl.value = Math.round(((sk % 1440) + 1440) % 1440);
      note.textContent = `天空跟随宫中时钟：宫中 ${hm(n.clock.min)}（×${n.clock.rate}）→ 天色 ${hm(sk)}${astro ? "" : "（晨间按「日出于卯」前移）"}，日期按北京冬季估计（宫中日出约 ${astro ? "07:31" : "05:51"}、日落约 16:49）。点「实时」改回按真实北京时间显示天空。`;
    } else note.textContent = env.mode === "real" ? "天空按真实北京时间（与宫中时钟分开）；点「宫中」让天空跟随宫中时钟。" : "天空为手动时间；点「宫中」让天空跟随宫中时钟。";
  }, 500);
  syncUi();
  return S;
}
