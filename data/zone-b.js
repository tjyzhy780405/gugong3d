// B 区 · 东六宫 (hark2, branch B-hark2, 2026-12-17). Zone module: only B-area data lives here; nothing outside B is touched.
// Frame: the page frame of data/buildings.js (metres, +X east, +Y up, −Z north, axis x = 0); ledger → page with LEDGER_TO_PAGE.
// Positions: the MIT forbidden-city-3d ledger (data/zones/east-six.json, model-fit, not survey) converted to page coordinates —
// the same cross-check source data/buildings.js already uses for the 中轴线. Every size below is an estimate ("est") unless a
// source is named; forms (间数 / 屋顶) from dpm.org.cn building pages.
// Hook-ups this module needs in shared files (declared, NOT done here — for the coordinator to merge):
//   1. world / streamer: register B_AREAS, B_BUILDINGS (kit halls) and B_SPECS (merge into GGKit.SPECS like V2_SPECS);
//   2. js/main.js: append B_TP to the TP list;
//   3. data/look.js: add B_LOOK_KIT to LOOK.apply.kit (东西六宫正殿套写实, 2026-12-17 coordinator);
//   4. kit (lib/kit.js, B-zone parts): yingshanHall (硬山殿), liulimen (随墙琉璃门), yingbi (影壁), yuanqiang / yuanqiangBox (院墙).
import { LEDGER_TO_PAGE } from "./buildings.js";

const L = LEDGER_TO_PAGE;
// ledger box [x0, x1, z0, z1] → page box [xmin, zmin, xmax, zmax] (page z = −406.65 − z_ledger, so north = more negative)
const box = (x0, x1, z0, z1) => { const [a, b] = L(x0, z0), [c, d] = L(x1, z1); return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]; };

// ------------------------------------------------------------------------------------------------ layout (六宫 + 街巷)
// Each palace: compound box (院墙 line), its south gate on the box's south edge, its 正殿 centre. ledger: east-six.json courtWalls.
export const B_PALACES = [
  { id: "jingren", name: "景仁宫", gate: "景仁门", box: box(-114.4, -72.4, 303.2, 353.2), gateAt: L(-92.4, 303.2), hall: L(-93.4, 331.0), src: "ledger courtWalls / hall (model-fit)" },
  { id: "chengqian", name: "承乾宫", gate: "承乾门", box: box(-114.6, -72.6, 360.2, 409.7), gateAt: L(-93.3, 360.2), hall: L(-93.6, 381.8), src: "ledger (model-fit)" },
  { id: "zhongcui", name: "钟粹宫", gate: "钟粹门", box: box(-114.4, -72.4, 413.7, 462.0), gateAt: L(-93.6, 413.7), hall: L(-93.4, 433.2), src: "ledger (model-fit)" },
  { id: "yanxi", name: "延禧宫", gate: "延禧门", box: box(-169.2, -127.2, 303.2, 353.2), gateAt: L(-147.5, 303.2), hall: L(-148.2, 324.9), src: "ledger (model-fit); 现状为灵沼轩遗构, 形制待定" },
  { id: "yonghe", name: "永和宫", gate: "永和门", box: box(-170.0, -128.0, 359.8, 407.7), gateAt: L(-149.0, 359.8), hall: L(-149.0, 379.1), src: "ledger (model-fit)" },
  { id: "jingyang", name: "景阳宫", gate: "景阳门", box: box(-170.5, -128.5, 411.7, 461.7), gateAt: L(-148.6, 411.7), hall: L(-149.5, 432.2), src: "ledger (model-fit)" },
];
// 街巷 (甬道 strips, page boxes). 东二长街 from the ledger region; 东一长街 = gap between 后三宫东庑 (x 55 + 3 m half depth, est.)
// and the 景仁/承乾/钟粹 west walls; the 横巷 between the rows of palaces from the gaps of the compound boxes. Widths est.
export const B_STREETS = [
  { id: "dong_er_changjie", name: "东二长街", box: box(-127.2, -114.4, 303.2, 462.0), src: "ledger region (est.)" },
  { id: "dong_yi_changjie", name: "东一长街", box: [58.0, -868.65, 72.4, -709.85], src: "est. (gap between 后三宫东庑 and 东六宫西墙)" },
  { id: "hengxiang_1", name: "景仁—承乾 横巷", box: [72.4, -766.85, 170.0, -759.85], src: "est. (gap between compound boxes)" },
  { id: "hengxiang_2", name: "承乾—钟粹 横巷", box: [72.4, -820.35, 170.5, -814.35], src: "est. (gap between compound boxes)" },
];
// B 区 bounds for the streamer (page box incl. the two streets), est.
export const B_AREAS = [{ id: "dongliugong", name: "东六宫", mod: "./areas/dongliugong.js", box: [58.0, -870.0, 172.0, -700.0] }];

// ------------------------------------------------------------------------------------------------ kit specs (景仁宫, first palace)
// Same schema as V2_SPECS in data/buildings.js.
const base = { type: "hall", DK: 0.07, beam: { da: 0.52, dian: 0.2, xiao: 0.42, depth: 0.4 }, tile: { r: 0.08, pitch: 0.34, segs: 3, len: 0.66 },
  rafterD: 0.11, rafterP: 0.25, ridgeScale: 1.0, hipScale: 0.95, leaves: 4, mo: 5, stairs: [] };
const S = (o) => Object.assign({}, base, o);
export const B_SPECS = {
  // 景仁宫 正殿: 面阔五间 进深三间 单檐歇山 黄琉璃瓦 前出月台 (dpm 236434). 台明 28.0 × 13.7 m from the ledger footprint (model-fit);
  // bay split, column heights, 斗拱 tiers est.
  jingrengong: S({ key: "jingrengong", name: "景仁宫", page: { x: 0, y: 0, z: 0, rot: 0 },
    bays: [3.8, 4.6, 5.6, 4.6, 3.8], rows: [2.2, 3.6, 3.6, 2.4], taiming: { hx: 14.0, hz: 6.85, h: 0.9 },
    colH: 4.8, colD: 0.46, lowerSet: { tiers: ["a"] }, roof: { type: "xieshan", steps: [1.4, 1.3, 1.5], ju: [0.55, 0.75, 1.0], shoushan: 0.45 },
    beasts: 5, wenH: 1.7, frontCols: "jin", front: ["window", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true,
    wallT: 0.9, xiajian: 1.0, stairs: [{ side: "S", c: 0, w: 4.4 }, { side: "N", c: 0, w: 3.2 }], nearDist: 90 }),
};
const P = (k) => B_PALACES.find((p) => p.id === k);
const JR = P("jingren");
export const B_BUILDINGS = [
  { id: "jingrengong", name: "景仁宫", kit: "jingrengong", pos: [JR.hall[0], 0, JR.hall[1]], rot: 0, area: "dongliugong", look: true,
    src: "ledger hall (model-fit) 28.0 × 13.7 m; 五间 单檐歇山 (dpm 236434); heights est.", ledger: JR.hall },
];
// 写实: 东西六宫正殿 only (2026-12-17 coordinator); 配殿 / 厢房 / 宫门 stay on the standard materials.
export const B_LOOK_KIT = ["jingrengong"];

// ------------------------------------------------------------------------------------------------ 景仁宫 site parts (js/areas/dongliugong.js)
// Built by the B-zone kit parts (lib/kit.js: yingshanHall / liulimen / yingbi / yuanqiang). Positions: ledger (model-fit) unless noted;
// the 配殿 are moved 4.45 m south and 0.5 m in from the ledger points so they clear the 正殿 台明 and the 院墙. Every size est.
export const B_JINGREN = {
  gate: { name: "景仁门", x: JR.gateAt[0], z: JR.gateAt[1], rot: 0, src: "ledger gate (model-fit); 尺寸按启祥门实测 (建筑史学刊 2022 表7)" },
  yingbi: { name: "景仁门内石影壁", x: JR.gateAt[0], z: JR.gateAt[1] - 6.0, rot: 0, w: 5.6, h: 3.6, style: "stone", src: "est. (门内石影壁, dpm 景仁宫 词条)" },
  peidian: [
    { name: "景仁宫东配殿", x: 109.4, z: -722.0, rot: -Math.PI / 2, bays: [3.6, 3.8, 3.6], depth: 5.6, src: "ledger (est.) 11.2 × 7.04 m; 三间 硬山" },
    { name: "景仁宫西配殿", x: 77.5, z: -722.0, rot: Math.PI / 2, bays: [3.6, 3.8, 3.6], depth: 5.6, src: "ledger (est.) 11.2 × 7.04 m; 三间 硬山" },
  ],
  houdian: { name: "景仁宫后殿", x: L(-93.0, 347.4)[0], z: L(-93.0, 347.4)[1] + 0.3, rot: 0, bays: [4.2, 4.6, 5.2, 4.6, 4.2], depth: 7.2, src: "ledger (est.) 24 × 9.6 m; 五间 硬山" },
  // 前后院隔墙 on the 正殿 back line, from the 正殿 山墙 to the side walls, a 1.8 m opening in each (est.)
  gewall: { z: -744.2, h: 3.6, openW: 1.8 },
  // 甬道 (raised stone walk 0.12 m, est.): [cx, z_south, width, length]: 景仁门 → 正殿 踏跺; 正殿 back 踏跺 → 后殿
  yongdao: [[JR.gateAt[0], JR.gateAt[1] - 7.6, 3.0, 11.0], [JR.hall[0], -746.2, 2.6, 2.6]],
};
export const B_WALL = { h: 4.8, t: 1.0, xiajian: 1.1, src: "est. (内廷院墙 4.6–6 m)" };

// ------------------------------------------------------------------------------------------------ 快速定位 (same entry shape as js/main.js TP)
export const B_TP = [
  { g: "东六宫", n: "东六宫入口", sub: "东一长街南口 · 望北", p: [66.0, 0, -712.0], yaw: 0, pitch: 0.05 },
  { g: "东六宫", n: "景仁宫院内", sub: "影壁北 · 望正殿", p: [JR.gateAt[0] - 4.5, 0, JR.gateAt[1] - 9.5], yaw: 0, pitch: 0.1 },
  { g: "东六宫", n: "景仁宫正殿", sub: "正殿前", f: [JR.hall[0], JR.hall[1] + 6.85], side: "S", hw: 15, h: 13, y: 0, d: [6, 12] },
];
