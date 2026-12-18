// B 区 · 东西六宫 (+ 外围, later stages) — hark2, branch B-hark2. Zone module: only B-area data lives here.
// Frame: the page frame of data/buildings.js (metres, +X east, +Y up, −Z north, axis x = 0); ledger → page with LEDGER_TO_PAGE.
// Positions: the MIT forbidden-city-3d ledger (data/zones/east-six.json, west-six.json; model-fit, not survey) converted to page
// coordinates. Every size is an estimate ("est") unless a source is named; forms (间数 / 屋顶) from dpm.org.cn building pages.
// Hook-ups in shared files (done in their own commits, append-only): world.js registers B_AREAS / B_BUILDINGS / B_SPECS (B_SPECS
// merged into GGKit.SPECS); main.js appends B_TP; data/look.js appends the 正殿 keys (B_LOOK_KIT) to LOOK.apply.kit.
// Kit parts used (lib/kit.js, B-zone parts): yingshanHall (硬山 / 小歇山 / 穿堂), liulimen, yingbi, yuanqiang / yuanqiangBox.
import { LEDGER_TO_PAGE } from "./buildings.js";
import { OUT_AREAS, OUT_SPECS, OUT_BUILDINGS, OUT_TP } from "./zone-b-outer.js";   // 阶段三 外围
import { INNER_AREAS, INNER_SPECS, INNER_BUILDINGS, INNER_TP, INNER_LOOK, INNER_STREETS } from "./zone-b-inner.js";   // 第四轮 宫城内院落

const L = LEDGER_TO_PAGE;
// ledger box [x0, x1, z0, z1] → page box [xmin, zmin, xmax, zmax] (page z = −406.65 − z_ledger, so north = more negative)
const box = (x0, x1, z0, z1) => { const [a, b] = L(x0, z0), [c, d] = L(x1, z1); return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]; };
const DPM = (id) => `https://www.dpm.org.cn/explore/building/${id}.html`;

// ------------------------------------------------------------------------------------------------ courts (ledger values, as given)
// hall: 正殿 (w × d = 台明 footprint, model-fit); hou: 后殿; pei: 前院东西配殿 points; wings: 后院东西配殿 / 耳房 points (else auto);
// open: sides with no wall (connected courts where the gate between was demolished); link: short walls joining connected courts.
const COURTS = [
  // ---- 东六宫
  { id: "jingren", name: "景仁宫", gate: "景仁门", side: "east", court: [-114.4, -72.4, 303.2, 353.2], gateX: -92.4,
    hall: { x: -93.4, z: 331.0, w: 28.0, d: 13.7, bays: 5, roof: "xieshan", src: DPM(236434) },
    hou: { name: "景仁宫后殿", x: -93.0, z: 347.4, bays: [4.2, 4.6, 5.2, 4.6, 4.2], depth: 7.2, dz: 0.3, roof: "yingshan" },
    pei: [[-109.88, 319.8], [-77.0, 319.8]], yingbi: "stone" },
  { id: "chengqian", name: "承乾宫", gate: "承乾门", side: "east", court: [-114.6, -72.6, 360.2, 409.7], gateX: -93.3,
    hall: { x: -93.6, z: 381.8, w: 27.7, d: 14.5, bays: 5, roof: "xieshan", src: DPM(236438) },
    hou: { name: "承乾宫后殿", x: -93.0, z: 403.9, w: 24, d: 9.6, roof: "yingshan" },
    pei: [[-110.08, 370.6], [-77.12, 370.6]], wings: [[-111.2, 396.05], [-76.0, 396.05]] },
  { id: "zhongcui", name: "钟粹宫", gate: "钟粹门", side: "east", court: [-114.4, -72.4, 413.7, 462.0], gateX: -93.6,
    hall: { x: -93.4, z: 433.2, w: 28.6, d: 15.2, bays: 5, roof: "xieshan", src: DPM(236484) },
    hou: { name: "钟粹宫后殿", x: -93.0, z: 456.0, w: 24, d: 9.6, roof: "yingshan" },
    pei: [[-109.88, 422.0], [-76.92, 422.0]] },
  { id: "yanxi", name: "延禧宫", gate: "延禧门", side: "east", court: [-169.2, -127.2, 303.2, 353.2], gateX: -147.5,
    special: "lingzhaoxuan", ruin: { name: "灵沼轩", x: -148.2, z: 324.9, w: 16.3, d: 11.7 },
    hou: { name: "延禧宫北库房", x: -148.2, z: 341.6, w: 24, d: 9.6, roof: "xieshan" },
    pei: [[-164.68, 313.7], [-131.72, 313.7]], peiName: "库房", noWings: true },
  { id: "yonghe", name: "永和宫", gate: "永和门", side: "east", court: [-170.0, -128.0, 359.8, 407.7], gateX: -149.0,
    hall: { x: -149.0, z: 379.1, w: 27.8, d: 12.0, bays: 5, roof: "xieshan", src: DPM(236518) },
    hou: { name: "永和宫后殿", x: -148.7, z: 401.9, w: 24, d: 9.6, roof: "yingshan" },
    pei: [[-165.48, 367.9], [-132.52, 367.9]] },
  { id: "jingyang", name: "景阳宫", gate: "景阳门", side: "east", court: [-170.5, -128.5, 411.7, 461.7], gateX: -148.6,
    hall: { x: -149.5, z: 432.2, w: 20.7, d: 14.4, bays: 3, roof: "wudian", src: DPM(236511) },
    hou: { name: "学诗堂", x: -148.5, z: 453.5, w: 24, d: 9.6, roof: "xieshan" },
    pei: [[-165.98, 421.0], [-133.02, 421.0]] },
  // ---- 西六宫
  { id: "yongshou", name: "永寿宫", gate: "永寿门", side: "west", court: [73.9, 115.9, 303.6, 353.6], gateX: 95.4,
    hall: { x: 94.9, z: 331.0, w: 27.1, d: 13.8, bays: 5, roof: "xieshan", src: DPM(236450) },
    hou: { name: "永寿宫后殿", x: 95.0, z: 349.2, w: 26.2, d: 12.9, roof: "xieshan" },
    pei: [[78.42, 319.8], [111.38, 319.8]] },
  { id: "yikun", name: "翊坤宫", gate: "翊坤门", side: "west", court: [73.0, 115.0, 359.5, 409.5], gateX: 94.6, open: ["N"],
    hall: { x: 94.0, z: 382.5, w: 27.1, d: 13.8, bays: 5, roof: "xieshan", src: DPM(236454) },
    hou: { name: "体和殿", x: 94.0, z: 401.5, w: 26.2, d: 12.9, roof: "yingshan", through: true },
    pei: [[77.52, 367.3], [110.48, 367.3]], noWings: true },
  { id: "chuxiu", name: "储秀宫", side: "west", court: [73.8, 115.8, 414.8, 456.0], open: ["S"],
    link: [[[73.0, 409.5], [73.8, 414.8]], [[115.0, 409.5], [115.8, 414.8]]],
    hall: { x: 94.8, z: 429.3, w: 27.1, d: 13.8, bays: 5, roof: "xieshan", src: DPM(236486) },
    hou: { name: "丽景轩", x: 94.5, z: 450.2, w: 26.2, d: 12.9, roof: "yingshan" },
    pei: [[78.32, 417.0], [111.28, 417.0]], wings: [[77.0, 440.85], [112.6, 440.85]], wingNames: ["凤光室", "猗兰室"] },
  { id: "taiji", name: "太极殿", gate: "太极门", side: "west", court: [129.2, 171.2, 304.5, 354.0], gateX: 139.5, open: ["N"],
    hall: { x: 150.2, z: 329.9, w: 27.1, d: 13.8, bays: 5, roof: "xieshan", src: DPM(236475) },
    hou: { name: "体元殿", x: 150.1, z: 348.2, w: 26.2, d: 12.9, roof: "yingshan", through: true },
    pei: [[133.72, 318.7], [166.68, 318.7]], noWings: true },
  { id: "changchun", name: "长春宫", side: "west", court: [129.2, 171.2, 358.0, 404.3], open: ["S"],
    link: [[[129.2, 354.0], [129.2, 358.0]], [[171.2, 354.0], [171.2, 358.0]]],
    hall: { x: 150.2, z: 379.6, w: 27.1, d: 13.8, bays: 5, roof: "xieshan", src: DPM(236436) },
    hou: { name: "长春宫后殿", x: 149.8, z: 398.5, w: 26.2, d: 12.9, roof: "xieshan" },
    pei: [[133.72, 368.4], [166.68, 368.4]] },
  { id: "xianfu", name: "咸福宫", gate: "咸福门", side: "west", court: [128.8, 170.8, 408.3, 456.0], gateX: 150.5,
    hall: { x: 149.8, z: 430.3, w: 20.5, d: 13.8, bays: 3, roof: "wudian", src: DPM(236507) },
    hou: { name: "同道堂", x: 149.3, z: 449.8, w: 26.2, d: 12.9, roof: "yingshan" },
    pei: [[133.32, 419.1], [166.28, 419.1]], yingbi: "pingmen" },
];

// ------------------------------------------------------------------------------------------------ fitted layout (page frame)
// Rules (all est.): 配殿 back 0.4 m clear of the 院墙, north end ≥ 2.4 m south of the 正殿 台明; 后殿 back ≥ 0.6 m clear of the
// north wall; 后院配殿 (厢房) in the 后院 or beside the 后殿; 卡墙 on the 正殿 back line, a 1.8 m 随墙门 opening per side next to the 正殿.
export const B_WALL = { h: 4.8, t: 1.0, xiajian: 1.1, src: "est. (内廷院墙 4.6–6 m)" };
const PEI = { bays: [3.6, 3.8, 3.6], depth: 5.6, len: 13.7, half: 4.3 };   // 三间 硬山, est.; half = centre → back face clearance
const WING = { bays: [2.6, 3.0, 2.6], depth: 4.0, half: 3.5 };              // 后院配殿 三间 硬山, est.
const scale = (a, k) => a.map((v) => +(v * k).toFixed(2));
const notes = [];
function fit(c) {
  const bx = box(...c.court), [x0, z0, x1, z1] = bx, inX0 = x0 + B_WALL.t / 2, inX1 = x1 - B_WALL.t / 2, inZ0 = z0 + B_WALL.t / 2;
  const o = { id: c.id, name: c.name, side: c.side, box: bx, open: c.open || [], link: (c.link || []).map(([a, b]) => [L(...a), L(...b)]) };
  if (c.gate) { o.gate = c.gate; o.gateAt = L(c.gateX, c.court[2]); o.yingbi = { style: c.yingbi || "pingmen", x: o.gateAt[0], z: o.gateAt[1] - 6.0 }; }
  const H = c.hall || c.ruin, hp = L(H.x, H.z);
  o.hall = { at: hp, w: H.w, d: H.d, front: hp[1] + H.d / 2, back: hp[1] - H.d / 2, x0: hp[0] - H.w / 2, x1: hp[0] + H.w / 2 };
  if (c.hall) Object.assign(o.hall, { kit: c.id + "gong", bays: c.hall.bays, roof: c.hall.roof, src: c.hall.src });
  if (c.id === "taiji") o.hall.kit = "taijidian";
  if (c.ruin) o.ruin = Object.assign({ at: hp }, c.ruin);
  // 配殿
  o.pei = c.pei.map(([lx, lz], i) => {
    const [px, pz] = L(lx, lz), east = px > hp[0];
    const x = east ? inX1 - PEI.half : inX0 + PEI.half;
    let z = Math.max(pz, o.hall.front + 2.4 + PEI.len / 2);
    if (Math.abs(z - pz) > 0.05) notes.push(`${c.name}${east ? "东" : "西"}${c.peiName || "配殿"}南移 ${(z - pz).toFixed(2)} m（避让正殿台明）`);
    return { name: `${c.name}${east ? "东" : "西"}${c.peiName || "配殿"}`, x, z, rot: east ? -Math.PI / 2 : Math.PI / 2, bays: PEI.bays, depth: PEI.depth };
  });
  // 后殿
  const h = c.hou, [hx, hz] = L(h.x, h.z), hb = h.bays || scale([4.2, 4.6, 5.2, 4.6, 4.2], (h.w - 3.0) / 22.8);
  let hd = h.depth || +Math.min(h.d - 3.0, 7.2).toFixed(2);   // 后殿 进深 capped at 7.2 m (est.) so the 后院 keeps a walkable yard
  if (!h.depth && h.d - 3.0 > 7.2) notes.push(`${h.name}进深按 7.2 m 建（台账 ${h.d} m 含台明，估计）`);
  let hzz = hz + (h.dz || 0);
  const halfD = () => hd / 2 + 0.9 + (h.through ? 1.0 : 0);
  if (!o.open.includes("N") && hzz - halfD() < inZ0 + 0.6) { const nz = inZ0 + 0.6 + halfD(); notes.push(`${h.name}南移 ${(nz - hzz).toFixed(2)} m（离北墙）`); hzz = nz; }
  // yard between the 正殿 台明 back and the 后殿 台明 front: ≥ 4.5 m (two 踏跺 + a walk), else the 后殿 gets shallower (≥ 5.6 m)
  const yard = () => (o.hall.back) - (hzz + hd / 2 + 0.9);
  if (c.hall && yard() < 4.5) { const need = 4.5 - yard(), nd = Math.max(5.6, hd - need); if (nd < hd) { hzz -= (hd - nd) / 2; notes.push(`${h.name}进深减到 ${nd.toFixed(2)} m（留出后院）`); hd = +nd.toFixed(2); } }
  o.hou = { name: h.name, x: hx, z: hzz, rot: 0, bays: hb, depth: hd, roof: h.roof, through: !!h.through, L: hb.reduce((a, v) => a + v, 0) };
  // 后院配殿 (厢房): (a) in the 后院 yard south of the 后殿 when it is long enough; (b) beside the 后殿 ends with a ≥ 1.2 m walk;
  // (c) narrower (进深 3.4 m); else left out and noted. Ledger points (承乾宫, 储秀宫) are used for z when they fit.
  o.wings = [];
  if (!c.noWings && c.hall) {
    const kz = o.hall.back + 0.6, houFront = hzz + hd / 2 + 0.9 + 0.6;
    const tryW = (W) => {
      const houExt = o.hou.L / 2 + 1.35;
      const wl = (W.bays.reduce((a, v) => a + v, 0) + 2.7) / 2, front = W.depth / 2 + 1.9;
      const yardLen = (kz - 1.2) - houFront;
      const xs = [inX0 + W.half, inX1 - W.half];
      if (yardLen >= 2 * wl + 1.3) return { W, z: kz - 2.5 - wl, xs, how: "后院" };   // 2.5 m clear north of the 卡墙 门
      const room = Math.min((hx - houExt) - (xs[0] + front), (xs[1] - front) - (hx + houExt));
      if (room >= 1.2) return { W, z: Math.max(hzz, inZ0 + 0.6 + wl), xs, how: "后殿两侧" };
      return null;
    };
    const NAR = { bays: [2.4, 2.8, 2.4], depth: 3.4, half: 3.0 };
    let r = tryW(WING) || tryW(NAR);
    if (!r) {   // (d) narrow the 后殿 (bays scaled, ≥ 16.5 m 面阔) so the narrow 配殿 fit beside it with a 1.2 m walk
      const front = NAR.depth / 2 + 1.9 + 0.05, maxExt = Math.min(hx - (inX0 + NAR.half + front + 1.2), (inX1 - NAR.half - front - 1.2) - hx), Lmax = 2 * (maxExt - 1.35);
      if (Lmax >= 16.5) { const k = Lmax / o.hou.L; o.hou.bays = scale(o.hou.bays, k); o.hou.L = o.hou.bays.reduce((a, v) => a + v, 0); notes.push(`${h.name}面阔减到 ${o.hou.L.toFixed(1)} m（两侧留出后院配殿，估计）`); r = tryW(NAR); }
    }
    if (!r) notes.push(`${c.name}后院东西配殿放不下（后院进深与后殿两侧都不足），未建`);
    else {
      if (r.W !== WING) notes.push(`${c.name}后院配殿按进深 3.4 m 建（估计）`);
      for (const east of [false, true]) {
        let nm = `${c.name}后院${east ? "东" : "西"}配殿`;
        if (c.wingNames) { const k = (-c.wings[0][0] > -c.wings[1][0]) === east ? 0 : 1; nm = c.wingNames[k]; }
        o.wings.push({ name: nm, x: r.xs[east ? 1 : 0], z: r.z, rot: east ? -Math.PI / 2 : Math.PI / 2, bays: r.W.bays, depth: r.W.depth, how: r.how });
      }
    }
  }
  // 卡墙 on the 正殿 back line (not for the ruin court)
  if (c.hall) o.kaqiang = { z: o.hall.back + 0.6, h: 3.6, openW: 1.8 };
  // 穿堂 卡墙: the 后殿 is the only way through, its ends walled to the side walls
  if (h.through) o.chuanKa = { z: hzz, h: 3.6 };
  // 甬道 [cx, zSouth, width, length]
  o.yongdao = [];
  if (c.hall) {
    const zs = o.gate ? o.gateAt[1] - 7.6 : o.hall.front + 14, zn = o.hall.front + 2.0;
    if (zs - zn > 1) o.yongdao.push([hp[0], zs, 3.0, +(zs - zn).toFixed(2)]);
    const rs = o.hall.back - 2.0, rn = hzz + hd / 2 + 0.9 + 1.2;
    if (rs - rn > 0.8) o.yongdao.push([hp[0], rs, 2.6, +(rs - rn).toFixed(2)]);
  }
  return o;
}
// stages: 1 = 东六宫, 2 = 西六宫 (2026-12-17 work queue); a court is built once its stage is on
export const B_STAGE = { east: true, west: true, outer: true };
export const B_COURTS = COURTS.filter((c) => B_STAGE[c.side]).map(fit);
export const B_FIT_NOTES = notes;
export const B_PALACES = B_COURTS;   // round-1 name kept

// 街巷 (stone strips, page boxes). Widths est.
export const B_STREETS = [
  { id: "dong_er_changjie", name: "东二长街", box: box(-127.2, -114.4, 303.2, 462.0), side: "east" },
  { id: "dong_yi_changjie", name: "东一长街", box: [58.0, -868.65, 72.4, -709.85], side: "east" },
  { id: "hengxiang_e1", name: "景仁—承乾 横巷", box: [72.4, -766.85, 170.0, -759.85], side: "east" },
  { id: "hengxiang_e2", name: "承乾—钟粹 横巷", box: [72.4, -820.35, 170.5, -814.35], side: "east" },
  { id: "xi_er_changjie", name: "西二长街", box: box(115.9, 129.2, 303.6, 456.0), side: "west" },
  { id: "xi_yi_changjie", name: "西一长街", box: [-73.0, -862.65, -58.0, -710.25], side: "west" },
  { id: "hengxiang_w1", name: "永寿—翊坤 横巷", box: box(73.0, 115.9, 353.6, 359.5), side: "west" },
  { id: "hengxiang_w2", name: "长春—咸福 横巷", box: box(128.8, 171.2, 404.3, 408.3), side: "west" },
];
export const B_AREAS = [
  { id: "dongliugong", name: "东六宫", mod: "./areas/dongliugong.js", box: [58.0, -870.0, 172.0, -700.0], side: "east" },
  { id: "xiliugong", name: "西六宫", mod: "./areas/xiliugong.js", box: [-178.0, -870.0, -58.0, -700.0], side: "west" },
].filter((a) => B_STAGE[a.side]).concat(B_STAGE_OUTER(), INNER_AREAS);
function B_STAGE_OUTER() { return B_STAGE.outer ? OUT_AREAS.map(({ id, name, mod, box }) => ({ id, name, mod, box, side: "outer" })) : []; }

// ------------------------------------------------------------------------------------------------ kit specs (正殿)
// Same schema as V2_SPECS in data/buildings.js. 台明 = ledger footprint (model-fit); bay split scaled from the 景仁宫 set, column
// heights and 斗拱 tiers est. 景阳宫 / 咸福宫: 面阔三间 庑殿 (dpm 236511 / 236507); the rest 五间 单檐歇山.
const base = { type: "hall", DK: 0.07, beam: { da: 0.52, dian: 0.2, xiao: 0.42, depth: 0.4 }, tile: { r: 0.08, pitch: 0.34, segs: 3, len: 0.66 },
  rafterD: 0.11, rafterP: 0.25, ridgeScale: 1.0, hipScale: 0.95, leaves: 4, mo: 5, stairs: [] };
const S = (o) => Object.assign({}, base, o);
function hallSpec(c) {
  const H = c.hall, five = H.bays === 5;
  const bays = five ? scale([3.8, 4.6, 5.6, 4.6, 3.8], (H.w - 5.6) / 22.4) : scale([4.6, 5.9, 4.6], (H.w - 5.6) / 15.1);
  const rows = scale([2.2, 3.6, 3.6, 2.4], (H.d - 1.9) / 11.8);
  const roof = H.roof === "wudian" ? { type: "wudian", steps: [1.4, 1.3, 1.5], ju: [0.55, 0.75, 1.0], tuishan: 0.6 }
    : { type: "xieshan", steps: [1.4, 1.3, 1.5], ju: [0.55, 0.75, 1.0], shoushan: 0.45 };
  return S({ key: H.kit, name: c.name, page: { x: 0, y: 0, z: 0, rot: 0 }, bays, rows, taiming: { hx: +(H.w / 2).toFixed(2), hz: +(H.d / 2).toFixed(2), h: 0.9 },
    colH: 4.8, colD: 0.46, lowerSet: { tiers: ["a"] }, roof, beasts: 5, wenH: 1.7,
    // 五间: 前廊 (金柱 line), 尽间 closed; 三间: no 廊, 明间 槅扇门 + 次间 槛窗 on the 檐柱 line (dpm 236511 / 236507)
    ...(five ? { frontCols: "jin", closeLangEnds: true } : { closeLangEnds: true }),   // 三间: closeLangEnds runs the 山墙 to the front line (kit needs it when there is no 廊)
    front: ["window", "door", "window"], backWall: true, sideWall: true,
    wallT: 0.9, xiajian: 1.0, stairs: [{ side: "S", c: 0, w: 4.4 }, { side: "N", c: 0, w: 3.2 }], nearDist: 90 });
}
export const B_SPECS = {};
export const B_BUILDINGS = [];
for (const c of B_COURTS) if (c.hall.kit) {
  B_SPECS[c.hall.kit] = hallSpec(c);
  B_BUILDINGS.push({ id: c.hall.kit, name: c.name, kit: c.hall.kit, pos: [c.hall.at[0], 0, c.hall.at[1]], rot: 0, area: c.side === "east" ? "dongliugong" : "xiliugong",
    look: true, src: `ledger hall (model-fit) ${c.hall.w} × ${c.hall.d} m; ${c.hall.bays === 5 ? "五间 单檐歇山" : "三间 庑殿"} (${c.hall.src}); heights est.`, ledger: c.hall.at });
}
// 写实: 东西六宫正殿 only; 配殿 / 厢房 / 宫门 stay on the standard materials.
export const B_LOOK_KIT = B_BUILDINGS.map((b) => b.kit);
// 外围 城楼 / 角楼 (门楼不写实: not in B_LOOK_KIT)
if (B_STAGE.outer) { Object.assign(B_SPECS, OUT_SPECS); B_BUILDINGS.push(...OUT_BUILDINGS); }
// 第四轮 宫城内院落: kit 正殿 (文华殿 / 武英殿 / 皇极殿 / 慈宁宫 写实; the rest standard)
Object.assign(B_SPECS, INNER_SPECS); B_BUILDINGS.push(...INNER_BUILDINGS); B_LOOK_KIT.push(...INNER_LOOK);

// ------------------------------------------------------------------------------------------------ 快速定位 (same entry shape as js/main.js TP)
export const B_TP = [
  { g: "东六宫", n: "东六宫入口", sub: "东一长街南口 · 望北", p: [66.0, 0, -712.0], yaw: 0, pitch: 0.05 },
];
if (B_STAGE.west) B_TP.push({ g: "西六宫", n: "西六宫入口", sub: "西一长街南口 · 望北", p: [-65.5, 0, -713.0], yaw: 0, pitch: 0.05 });
for (const c of B_COURTS) {
  const g = c.side === "east" ? "东六宫" : "西六宫";
  if (c.gate) B_TP.push({ g, n: `${c.name}院内`, sub: "宫门内 · 影壁旁", p: [+(c.gateAt[0] - 4.3).toFixed(2), 0, +(c.gateAt[1] - 3.0).toFixed(2)], yaw: -0.12, pitch: 0.12 });
  else B_TP.push({ g, n: `${c.name}院内`, sub: "前院 · 望正殿", p: [+(c.hall.at[0] - 7).toFixed(2), 0, +(c.hall.front + 9).toFixed(2)], yaw: 0, pitch: 0.1 });
  if (c.ruin) B_TP.push({ g, n: "灵沼轩", sub: "延禧宫 · 遗构东南", p: [+(c.ruin.at[0] + 9).toFixed(2), 0, +(c.hall.front + 9).toFixed(2)], yaw: 0.54, pitch: 0.2 });
  else {   // on the 甬道 just north of the 影壁 (or 10 m out where there is no gate), looking at the 正殿
    const z = c.gate ? c.gateAt[1] - 7.8 : c.hall.front + 10;
    B_TP.push({ g, n: `${c.name}正殿`, sub: "甬道上 · 望正殿", p: [+c.hall.at[0].toFixed(2), 0.12, +z.toFixed(2)], yaw: 0, pitch: 0.16 });
  }
}
if (B_STAGE.outer) B_TP.push(...OUT_TP);
B_TP.push(...INNER_TP);
// 东 / 西一长街 south ends (to 内左门 / 日精门 and 内右门 / 月华门), built with the streets of each side
B_STREETS.push(...INNER_STREETS);
// 第六轮: 景仁宫 / 永寿宫「院内」落点原在宫门内影壁前侧，正对影壁；移到影壁后 4 m、偏离甬道 6 m，望正殿
for (const t of B_TP) if (t.n === "景仁宫院内" || t.n === "永寿宫院内") {
  const c = B_COURTS.find((q) => t.n.startsWith(q.name));
  t.p = [+(c.yingbi.x - 6.0).toFixed(2), 0, +(c.yingbi.z - 4.5).toFixed(2)]; t.yaw = -0.18; t.pitch = 0.12; t.sub = "影壁后 · 望正殿";
}

// 第七轮补（2026-12-18）: 院内正殿殿门走近自动开 — every B kit 正殿 (东西六宫 + 宫城内院落 + 第七轮新建) gets the kit's own walkable
// interior and opening 隔扇 (S.enter, the same patch20 doors as the A halls; only the "door" bays open, 槛窗 / 槛墙 bays stay fixed).
// 城楼 / 角楼 (OUT_SPECS, on the 城台) are not rooms and keep their closed fronts.
for (const k of Object.keys(B_SPECS)) if (!(B_STAGE.outer && OUT_SPECS[k]) && B_SPECS[k].type !== "ge") B_SPECS[k] = Object.assign({}, B_SPECS[k], { enter: true });
