// 分区流式加载 (hark2, 2026-12-17) — installed on the Streamer from an append in js/world.js; the TP hook is an append in js/main.js.
// The existing radius rules stay as they are (areaLoad / areaUnload per quality profile, kit halls in three tiers by distance);
// zones add three rules on top:
//   1. the player's zone and the zones next to it may load; every other zone is unloaded — its areas are disposed and its kit halls
//      drop back to the far massing (the low-detail outline stays on screen);
//   2. 中轴线 (axis) areas are resident: once built they are never unloaded, and the axis kit halls are never unloaded by zone rules
//      (they keep their distance tiers);
//   3. a teleport loads the target zone (areas, then the kit halls around the landing, one per frame) behind a loading notice before
//      the player is placed.
// Zone map (area ids from js/world.js AREAS):
export const ZONE_OF_AREA = {
  wumen: "axis", taihemen: "axis", court: "axis", santai: "axis", hengjie: "axis", housan: "axis", garden: "axis",
  dongliugong: "east", xiliugong: "west",
  waiwei_e: "outer_e", waiwei_w: "outer_w", waiwei_n: "outer_n", waiwei_s: "outer_s",
  b_wenhua: "wenhua", b_wuying: "wuying", b_ningshou: "ningshou", b_cining: "cining", b_zhaiyu: "zhaiyu",
  b_fengxian: "fengxian", b_nansan: "nansan", b_nanxun: "nanxun", b_shouan: "shouan", b_jianfu: "jianfu", b_yangxin: "yangxin", b_qiandong: "qiandong", b_junji: "axis", b_wumen: "axis", b_nanshufang: "axis", b_zhongzheng: "zhongzheng", b_neiwu: "neiwu", b_yushan: "nansan", b_neige: "wenhua", b_qianqing_xiao: "axis", b_xuanqiong: "east", b_nanku: "outer_e",
};
export const ZONES = {
  axis: { name: "中轴线", resident: true, adj: ["east", "west", "outer_e", "outer_w", "outer_n", "outer_s", "wenhua", "wuying", "ningshou", "cining", "zhaiyu"] },
  east: { name: "东六宫", adj: ["axis", "outer_e", "zhaiyu", "ningshou"] },
  west: { name: "西六宫", adj: ["axis", "outer_w", "cining"] },
  // 外围 (阶段三): four sides of the 城墙 + 护城河; each side is next to the axis, its 六宫 side and the two sides it meets at a corner
  outer_e: { name: "东华门一带", adj: ["axis", "east", "outer_n", "outer_s", "wenhua", "ningshou"] },
  outer_w: { name: "西华门一带", adj: ["axis", "west", "outer_n", "outer_s", "wuying", "cining"] },
  outer_n: { name: "北城墙一带", adj: ["axis", "outer_e", "outer_w", "ningshou"] },
  outer_s: { name: "南城墙一带", adj: ["axis", "outer_e", "outer_w"] },
  // 第四轮 宫城内院落
  wenhua: { name: "文华殿", adj: ["axis", "outer_e"] },
  wuying: { name: "武英殿", adj: ["axis", "outer_w"] },
  ningshou: { name: "宁寿宫区", adj: ["axis", "east", "outer_e", "outer_n"] },
  cining: { name: "慈宁宫", adj: ["axis", "west", "outer_w"] },
  zhaiyu: { name: "斋宫 · 毓庆宫", adj: ["axis", "east"] },
  // 第五轮
  fengxian: { name: "奉先殿", adj: ["axis", "east", "zhaiyu", "ningshou"] },
  nansan: { name: "箭亭 · 南三所", adj: ["axis", "outer_e", "wenhua", "ningshou"] },
  nanxun: { name: "南薰殿 · 宝蕴楼", adj: ["axis", "outer_w", "outer_s", "wuying"] },
  shouan: { name: "寿安宫 · 英华殿", adj: ["axis", "west", "outer_w", "outer_n", "cining", "jianfu"] },
  jianfu: { name: "建福宫花园 · 重华宫", adj: ["axis", "west", "outer_n", "shouan", "yangxin"] },
  yangxin: { name: "养心殿", adj: ["axis", "west", "cining", "jianfu"] },
  qiandong: { name: "乾东五所", adj: ["axis", "east", "outer_n", "ningshou"] },
  // 第六轮
  zhongzheng: { name: "中正殿 · 雨花阁", adj: ["axis", "west", "cining", "shouan", "jianfu", "yangxin"] },
  neiwu: { name: "内务府 · 造办处", adj: ["axis", "cining", "wuying", "outer_w", "nanxun"] },
};
export function addZone(id, z, areaIds) { ZONES[id] = z; for (const a of areaIds || []) ZONE_OF_AREA[a] = id; }   // later stages (外围)
export const zoneOfArea = (id) => ZONE_OF_AREA[id] || "axis";
export const zoneOfBuilding = (e) => zoneOfArea((e.b || e).area);

const distBox = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
// zone at a point: a non-axis zone whose area box contains it wins (the axis boxes are wide and overlap the 六宫), else the nearest box
export function zoneAt(areas, x, z) {
  let best = null, bd = 1e9;
  for (const a of areas) {
    const zn = zoneOfArea(a.id), d = distBox(a.box, x, z);
    if (d === 0 && zn !== "axis") return zn;
    if (d < bd) { bd = d; best = zn; }
  }
  return best || "axis";
}

export function installZones(Streamer) {
  const P = Streamer.prototype;
  if (P.__zones) return; P.__zones = true;
  const update = P.update, ensureArea = P.ensureArea, dropArea = P.dropArea, buildOne = P.buildOne;
  P.zoneAllowed = function (zn) { return !this.allowed || this.allowed.has(zn) || zn === this.forceZone || ZONES[zn].resident; };
  P.ensureArea = function (a) {
    if (!this.zoneAllowed(zoneOfArea(a.id))) return Promise.resolve();
    return ensureArea.call(this, a);
  };
  P.dropArea = function (a) {
    if (ZONES[zoneOfArea(a.id)].resident) return;   // 中轴线常驻
    return dropArea.call(this, a);
  };
  P.buildOne = function (e) {
    if (!this.zoneAllowed(zoneOfBuilding(e))) return;
    return buildOne.call(this, e);
  };
  P.update = function (dt, pos, ease) {
    const zn = zoneAt(this.areas, pos.x, pos.z);
    if (zn !== this.zone) { this.zone = zn; this.zoneLog = (this.zoneLog || []).concat([[zn, Math.round(performance.now())]]).slice(-20); }
    if (this.forceZone === zn) this.forceZone = null;
    this.allowed = new Set([zn, ...ZONES[zn].adj]);
    update.call(this, dt, pos, ease);
    // unload what the zone rules exclude
    for (const a of this.areas) if (a.state === "on" && !this.zoneAllowed(zoneOfArea(a.id))) dropArea.call(this, a);
    for (const e of this.bld) if (e.group && !this.zoneAllowed(zoneOfBuilding(e))) { this.dropKit(e); e.mass.visible = true; }
    // drain the dispose queue faster when a zone change has filled it (time-boxed, ~3 ms a frame), so unloaded zones free memory
    if (this.disposeQ.length > 50) { const t0 = performance.now(); while (this.disposeQ.length && performance.now() - t0 < 3) { const x = this.disposeQ.shift(); x.dispose && x.dispose(); } }
  };
  const summary = P.summary;
  P.summary = function () { return Object.assign(summary.call(this), { zone: this.zone, allowed: this.allowed ? [...this.allowed] : null }); };
}

// loading mask (2026-12-27 Muse, Ethan: 区域加载要有遮罩动画, 不要裸加载) — full-screen 故宫匾额风:
// 朱红墙底 + 蓝地金字匾额「紫禁城」+ 中轴线金线剪影 + 进度条/提示文字. 开局遮罩在 js/bload.js (同风格).
let el = null, elText = null, elBar = null, elTip = null, tipTimer = 0;
const LOAD_TIPS = ["正在搭建殿宇，稍候片刻", "陈设按殿加载，进院即显", "宫中时钟照常走，参观模式无剧情", "点时钟栏可切换故事模式"];
function buildMask() {
  const st = document.createElement("style");
  st.textContent =
    "#loadMask{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;" +
    "background:radial-gradient(120% 90% at 50% 30%,#4a1710 0%,#2a0d08 55%,#1c0805 100%);touch-action:none}" +
    "#loadMask .plaque{background:#13233f;border:3px solid #8d6c33;outline:1px solid #c9a45a;outline-offset:-9px;padding:16px 42px;" +
    "color:#c9a45a;font:bold 34px/1.2 'Songti SC','STSong','Noto Serif CJK SC','SimSun',serif;letter-spacing:.35em;text-indent:.35em}" +
    "#loadMask .sky{width:min(88vw,560px);opacity:.95}" +
    "#loadMask .sky{animation:lmPulse 2.2s ease-in-out infinite}" +
    "@keyframes lmPulse{0%,100%{opacity:.75}50%{opacity:1}}" +
    "#loadMask .lmWrap{width:min(70vw,420px);height:8px;background:rgba(255,255,255,.08);border:1px solid #8d6c33}" +
    "#loadMask .lmBar{height:100%;width:8%;background:linear-gradient(90deg,#8d6c33,#e0c27a);transition:width .3s ease}" +
    "#loadMask .txt{color:#e9d6a6;font:15px/1.4 system-ui,sans-serif;letter-spacing:.08em;text-align:center;padding:0 16px}" +
    "#loadMask .tip{color:rgba(233,214,166,.65);font:12px/1.4 system-ui,sans-serif;letter-spacing:.05em}";
  document.head.appendChild(st);
  el = document.createElement("div"); el.id = "loadMask"; el.hidden = true;
  const hall = (x, w, h, tiers) => {
    // 台基 + 柱身 + 屋顶 (庑殿轮廓: 檐口外挑、屋面内收、脊端上翘)
    let d = `M${x - w * 0.56} 72 H${x + w * 0.56} M${x - w * 0.44} 72 V${72 - h * 0.34} M${x + w * 0.44} 72 V${72 - h * 0.34}`;
    for (let i = -2; i <= 2; i++) d += ` M${x + i * w * 0.18} 72 V${72 - h * 0.34}`;
    const roof = (rw, yb, rh) => `M${x - rw * 0.58} ${yb + rh * 0.16} Q${x - rw * 0.5} ${yb - rh * 0.1} ${x - rw * 0.3} ${yb - rh * 0.72} H${x + rw * 0.3} Q${x + rw * 0.5} ${yb - rh * 0.1} ${x + rw * 0.58} ${yb + rh * 0.16} M${x - rw * 0.3} ${yb - rh * 0.72} l-3 ${-rh * 0.22} M${x + rw * 0.3} ${yb - rh * 0.72} l3 ${-rh * 0.22}`;
    d += " " + roof(w, 72 - h * 0.34, h * (tiers > 1 ? 0.34 : 0.55));
    if (tiers > 1) d += ` M${x - w * 0.3} ${72 - h * 0.62} V${72 - h * 0.72} M${x + w * 0.3} ${72 - h * 0.62} V${72 - h * 0.72} ` + roof(w * 0.72, 72 - h * 0.72, h * 0.34);
    return d;
  };
  el.innerHTML =
    '<div class="plaque">紫禁城</div>' +
    '<svg class="sky" viewBox="0 0 560 84" fill="none" stroke="#c9a45a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">' +
    '<line x1="8" y1="72" x2="552" y2="72" opacity=".5"/>' +
    `<path d="${hall(66, 84, 56, 2)}"/><path d="${hall(172, 66, 42, 2)}"/><path d="${hall(280, 112, 64, 2)}"/><path d="${hall(388, 62, 40, 1)}"/><path d="${hall(486, 82, 52, 2)}"/></svg>` +
    '<div class="lmWrap"><div class="lmBar"></div></div><div class="txt"></div><div class="tip"></div>';
  document.body.appendChild(el);
  elText = el.querySelector(".txt"); elBar = el.querySelector(".lmBar"); elTip = el.querySelector(".tip");
}
export function showLoading(text) {
  if (!el) buildMask();
  elText.textContent = text;
  const m = /(\d+)\s*\/\s*(\d+)/.exec(text);   // "正在加载X…… 3/12" → 真进度; 无数字时缓步进
  if (m) elBar.style.width = Math.max(8, Math.min(100, (100 * +m[1]) / Math.max(1, +m[2]))) + "%";
  else if (el.hidden) elBar.style.width = "12%";
  if (el.hidden) {
    el.hidden = false;
    void el.offsetWidth; el.classList.add("on");   // 同步显形, 不等下一帧 (防裸加载一帧)
    let ti = Math.floor(Math.random() * LOAD_TIPS.length);
    elTip.textContent = LOAD_TIPS[ti];
    clearInterval(tipTimer); tipTimer = setInterval(() => { elTip.textContent = LOAD_TIPS[++ti % LOAD_TIPS.length]; }, 2600);
  }
}
export function hideLoading() {
  if (!el || held) return;
  elBar.style.width = "100%";
  el.classList.remove("on");
  clearInterval(tipTimer);
  setTimeout(() => { if (!el.classList.contains("on")) el.hidden = true; }, 220);   // 进度条满格停一瞬再揭
}
// NPC 一期 顺手小修 (2026-12-19): the teleport warm-up in js/main.js keeps the notice up across the inner hide
let held = false;
export function holdLoading(v) { held = !!v; }
export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
// 第五轮: keep adjacency symmetric (every listed neighbour lists back)
for (const [k, z] of Object.entries(ZONES)) for (const a of z.adj || []) if (ZONES[a] && !ZONES[a].adj.includes(k)) ZONES[a].adj.push(k);
