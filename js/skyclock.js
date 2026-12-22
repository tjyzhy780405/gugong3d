// B 区 (hark2, 2026-12-20): 夜景亮度下限 + ?hour 指定天空时间 + 可选「天空跟随宫中时钟」.
// Default changed 2026-12-22 (user): the sky follows the palace clock (「游戏时间」), 实时 optional — see env.now() below. Was (2026-12-20): real Beijing time; the panel's 实时 / 晨 / 午 / 昏 / 夜 and the slider
// set a manual sky time and touch nothing else. The NPC 宫中 clock (js/npc.js) is fully independent and unchanged (1 day = 24 min, rate,
// 时辰 jumps, episode picker). New here: (1) night / twilight brightness floors (all modes); (2) ?hour=HH:MM / ?time=HH:MM opens with that
// manual sky time (sky only); (3) opt-in ?sky=palace (not default): the sky, sun and moon, day / night light, 殿内 candles and 宫灯 follow
// the NPC 宫中 clock instead (?sky=astro: the same without the 「日出于卯」 morning offset). The NPC clock code is not changed.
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
  const NIGHT_COL = new THREE.Color(0.58, 0.66, 0.9), NIGHT_GND = new THREE.Color(0.3, 0.29, 0.27), KEY_COL = new THREE.Color(0.66, 0.74, 0.95);
  const KEY_DIR = new THREE.Vector3(), FOG_MIN = new THREE.Color();
  const npc = () => window.__npc && window.__npc.clock ? window.__npc : null;
  const astro = Q.get("sky") === "astro";   // palace mode without the 「日出于卯」 morning offset
  const S = window.__sky = {
    astro, pmrem: 0, pmremSkipped: 0, minGapMs: 250,
    nightAmb: 0.8, twilightAmb: 0.32, nightKey: 0.4,   // 2026-12-20 定稿 (0.45 / 0.22 → 0.8 / 0.4, docs/npc/sky-clock.md)
    nightFog: [0.06, 0.075, 0.11], lastFloor: null,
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

  // ---- env.now(): the original "real" (default) / "manual", plus opt-in "palace" (?sky=palace, ?sky=astro, or the 「宫中」 button)
  const now0 = env.now.bind(env);
  env.now = function () { return this.mode === "palace" ? S.date() : now0(); };
  // 2026-12-22 (user): default is now the palace clock (「游戏时间」); 「实时」 stays a choice (?sky=real / ?realsky or the panel). The user's
  // last choice between the two is remembered (localStorage gugong.skyMode = "palace" | "real"); ?sky=… always wins over it.
  const skyQ = Q.get("sky"), KEY = "gugong.skyMode";
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  const wantReal = skyQ === "real" || Q.has("realsky") || (!skyQ && saved === "real");
  env.mode = wantReal ? "real" : "palace";
  const remember = (m) => { try { localStorage.setItem(KEY, m); } catch (e) {} };
  S.defaultMode = env.mode;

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
    // ---- night / twilight brightness floors (every mode; user 2026-12-20 「晚上什么也看不见」). env lights the night with a 0.14 hemisphere
    // at exposure 1.6 and, only while the moon is up, a weak moon light; at twilight (−12° … +3°) the exposure has not risen yet, so dawn /
    // dusk were darker than night. Floors (est., by eye), scaled by how dark it is:
    //   ambient (hemisphere × exposure) ≥ S.nightAmb at night, ≥ S.twilightAmb at twilight, cool blue-grey sky colour, brighter ground bounce;
    //   a soft 「月光 / 天光」 directional ≥ S.nightKey from the moon when it is up, else from high in the south-west (shapes roofs / walls);
    //   fog colour at least S.nightFog (far buildings fade to a dark blue, not to black) and fog far kept at ≥ 85 % of its day value.
    //   Final (2026-12-20, tools/sky/t_tune2.js, moon up and no moon, ?hour=20:00 / 00:00): ambient 0.8, key 0.4 — the plaza ground reads
    //   ~80 / 255 (was ~30–42 before this round), the sky stays dark with stars; 1.0 / 0.5 looked like an overcast day (rejected).
    if (r && r.el != null) {
      const el = r.el, nf = 1 - THREE.MathUtils.smoothstep(el, -12, -2), tw = THREE.MathUtils.smoothstep(el, -14, -8) * (1 - THREE.MathUtils.smoothstep(el, 0, 6));
      const ex = Math.max(0.3, this.r.toneMappingExposure), k = Math.max(nf, tw);
      const want = Math.max(S.nightAmb * nf, S.twilightAmb * tw) / ex;
      if (k > 0 && this.hemi.intensity < want) { this.hemi.intensity = want; this.hemi.color.lerp(NIGHT_COL, 0.6 * k); this.hemi.groundColor.lerp(NIGHT_GND, 0.7 * k); }
      if (nf > 0) {
        const key = S.nightKey * nf, moonUp = el < -2 && r.moonEl > 0;
        if (this.sun.intensity < key) {
          this.sun.intensity = key; this.sun.color.copy(KEY_COL);
          if (!moonUp) { KEY_DIR.set(-0.42, 0.82, 0.39).normalize(); this.sun.position.copy(this.sun.target.position).addScaledVector(KEY_DIR, 250); }
          this.sun.castShadow = this.q.shadows > 0 && key > 0.15;
        }
        const f = this.scene.fog; FOG_MIN.setRGB(S.nightFog[0], S.nightFog[1], S.nightFog[2]).multiplyScalar(nf);
        f.color.setRGB(Math.max(f.color.r, FOG_MIN.r), Math.max(f.color.g, FOG_MIN.g), Math.max(f.color.b, FOG_MIN.b));
        f.far = Math.max(f.far, this.cur.fogFar * (1 - 0.15 * nf));
      }
      S.lastFloor = { el: +el.toFixed(1), night: +nf.toFixed(2), hemi: +this.hemi.intensity.toFixed(3), exposure: +ex.toFixed(2), key: +this.sun.intensity.toFixed(3) };
    }
    return r;
  };

  // ---- panel: the original 实时 / 晨 / 午 / 昏 / 夜 and slider are main.js's own (sky only; nothing added to them). ?hour=HH:MM or
  // ?time=HH:MM (also ?hour=19): open with that manual sky time (Beijing, today's date) — the NPC clock is not touched.
  const $ = (id) => document.getElementById(id), sl = $("timeSlider");
  const PRE = { dawn: 7 * 60 + 30, noon: 12 * 60, dusk: 17 * 60 + 30, night: 22 * 60 };
  const tq = Q.get("hour") || Q.get("time");
  const tm = tq && tq.match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (tm && +tm[1] < 24 && +(tm[2] || 0) < 60 && skyQ !== "palace" && skyQ !== "astro") {   // ?hour wins over the default 游戏时间
    const min = +tm[1] * 60 + +(tm[2] || 0);
    env.mode = "manual"; env.manualMin = min; if (sl) sl.value = min; S.startMin = min;
  }
  for (const b of document.querySelectorAll("[data-time]")) b.addEventListener("click", () => { if (b.dataset.time === "real") remember("real"); syncUi(); });
  // 「游戏时间」 button, first in the 时间 row (not a data-time button: main.js's handler would set a manual time)
  const realB = document.querySelector('[data-time="real"]'); let palB = null;
  if (realB) { palB = document.createElement("button"); palB.type = "button"; palB.dataset.skyp = "palace"; palB.textContent = "游戏时间"; palB.title = "天空跟随宫中时钟（默认）"; realB.before(palB);
    palB.addEventListener("click", () => { env.mode = "palace"; remember("palace"); syncUi(); }); }
  if (sl) sl.addEventListener("input", () => syncUi());
  for (const b of document.querySelectorAll("[data-season], [data-weather]")) b.addEventListener("click", () => syncUi());   // main.js's syncEnvUi does not know 「游戏时间」
  let note = null;
  if ($("envNow")) { note = document.createElement("p"); note.className = "note"; note.id = "skyClockNote"; $("envNow").after(note); }
  const pad = (n) => String(Math.floor(n)).padStart(2, "0"), hm = (m) => { m = ((m % 1440) + 1440) % 1440; return pad(m / 60) + ":" + pad(m % 60); };
  function syncUi() {
    const on = env.mode === "palace";
    for (const b of document.querySelectorAll("[data-time]")) b.classList.toggle("on", on ? false : env.mode === "real" ? b.dataset.time === "real" : PRE[b.dataset.time] === env.manualMin);
    if (palB) palB.classList.toggle("on", on);
    if (sl) sl.classList.toggle("dim", env.mode === "real" || on);
  }
  let dragging = false;
  if (sl) { sl.addEventListener("pointerdown", () => (dragging = true)); addEventListener("pointerup", () => (dragging = false)); }
  setInterval(() => {
    syncUi();
    const n = npc(); if (!n || !note) return;
    if (env.mode === "palace") {
      const sk = S.skyMin(n.clock.min);
      if (sl && !dragging) sl.value = Math.round(((sk % 1440) + 1440) % 1440);
      note.textContent = `「游戏时间」（默认）：天空跟随宫中时钟，宫中 ${hm(n.clock.min)}（×${n.clock.rate}）→ 天色 ${hm(sk)}${astro ? "" : "（晨间按「日出于卯」前移）"}，日期按北京冬季估计（宫中日出约 ${astro ? "07:31" : "05:51"}、日落约 16:49）。「实时」按北京真实时间；预设或拖滑块为手动。`;
    } else note.textContent = env.mode === "real" ? "「实时」：天空按北京真实时间（宫中时钟照常走，与天空无关）。点「游戏时间」回到跟随宫中时钟。" : "手动天空时间。点「游戏时间」回到跟随宫中时钟，点「实时」按北京真实时间。";
  }, 500);
  syncUi();
  return S;
}
