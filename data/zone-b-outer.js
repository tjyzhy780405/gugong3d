// B 区 外围 (hark2, 阶段三, 2026-12-17): 宫城城墙、四角楼、护城河（筒子河）、东华门、西华门. Page frame as data/buildings.js.
// Joins (no duplicates, no gaps): the 午门 area already builds the south wall x ±63.6…±132 (z −25.8…−17.2, walkway 8.56 m) and the
// garden area the north wall x ±40…±132 (z −942…−933) beside the 神武门 城台; B starts both walls at x ±132 and runs them to the corners.
// Sources: dpm 紫禁城的城垣 (236441): 南北 961 m、东西 753 m、高 9.90 m、底宽 8.62 m、顶宽 6.66 m、堞墙 1.34 m / 宇墙; dpm 2019 现状调查
// (曹晓丽等): 实测东西 752.54 m、墙脚 8.55 m、垛墙 1.43 m（垛口 0.63 m）、宇墙 0.9 m 黄琉璃扣脊瓦; 东/西华门、神武门城台 50.18 × 26.46 m;
// 角楼城台 28.54 m 见方; dpm 角楼 (236522): 方亭每面 8.73 m、抱厦外侧进深 1.60 m / 内侧 3.98 m、通高 27.50 m; dpm 东华门 (236502) /
// 西华门 (236501): 红色城台、白玉须弥座、三座券门、城楼面阔五间 重檐庑殿 四周出廊; 崔瑾 2026 西华门: 城台 50.2 × 28 m、城楼台基 43.5 ×
// 19.8 m、明间 9.51 m、次/梢间 6.51 m; 护城河宽 52 m、深 6 m、城墙与河之间约 20 m (dpm 建筑总述; 扬子晚报 2021). Everything else est.
// Simplifications (est.): walls are vertical (no 收分), 8.6 m thick like the 午门 joins; the east / west wall lines use the measured 752.54 m
// width about the axis (the ledger's 东华门 / 西华门 points sit 6 m / 11 m inside, model-fit); the moat water is drawn at ground level
// in a trench cut into the shared ground plane (js/zones-ground.js); 角楼 top roof = 十字脊 (GGKit.crossRidgeRoof).
import { LEDGER_TO_PAGE } from "./buildings.js";

export const OW = {
  t: 8.6, walk: 8.56, duoTop: 9.99, yuTop: 9.46, parapetT: 0.38, merlon: 1.6, crenel: 0.5, crenelH: 0.63,   // wall section (dpm 2019, est. where noted)
  xo: 376.27,                       // outer face x (752.54 / 2)
  zs: -17.2, zn: -942.0,            // outer faces south / north (the 午门 / 神武门 joins)
  join: 132,                        // B walls start at |x| = 132 (the axis areas build |x| < 132)
  corner: 28.54,                    // 角楼城台 square
  moatIn: 20, moatW: 52,            // strip between wall and moat, moat width
  moatSouthEnd: 100,                // the south moat stops at |x| = 100 (午门 front, est.)
};
const L = LEDGER_TO_PAGE;
const gE = L(-365.8, -257)[1], gW = L(360.5, -260.6)[1];   // 东华门 / 西华门 z from the ledger (model-fit); x on the wall line
export const OUT_GATES = [
  { id: "donghuamen", name: "东华门", side: "E", x: OW.xo - OW.t / 2, z: +gE.toFixed(2), L: 50.18, D: 28.0, rot: Math.PI / 2 },
  { id: "xihuamen", name: "西华门", side: "W", x: -(OW.xo - OW.t / 2), z: +gW.toFixed(2), L: 50.18, D: 28.0, rot: -Math.PI / 2 },
];
// three 券门 (外方内圆 simplified to round-topped): [offset along the wall, width, height] est.
export const GATE_HOLES = [[0, 5.4, 7.0], [-12.5, 4.4, 6.0], [12.5, 4.4, 6.0]];
const c = OW.corner / 2;
export const OUT_CORNERS = [
  { id: "jiaolou_ne", name: "东北角楼", x: OW.xo - c, z: OW.zn + c, inner: [0, 3] },   // inner faces (dirs): 0 south, 1 east, 2 north, 3 west
  { id: "jiaolou_se", name: "东南角楼", x: OW.xo - c, z: OW.zs - c, inner: [2, 3] },
  { id: "jiaolou_nw", name: "西北角楼", x: -(OW.xo - c), z: OW.zn + c, inner: [0, 1] },
  { id: "jiaolou_sw", name: "西南角楼", x: -(OW.xo - c), z: OW.zs - c, inner: [2, 1] },
];
export const OUT_BRIDGES = [
  { name: "东华门外桥", axis: "x", c: OUT_GATES[0].z, w: 12, from: OW.xo + OW.moatIn, to: OW.xo + OW.moatIn + OW.moatW },
  { name: "西华门外桥", axis: "x", c: OUT_GATES[1].z, w: 12, from: -(OW.xo + OW.moatIn), to: -(OW.xo + OW.moatIn + OW.moatW) },
  { name: "神武门外桥", axis: "z", c: 0, w: 14, from: OW.zn - OW.moatIn, to: OW.zn - OW.moatIn - OW.moatW },
];
export const OUT_AREAS = [
  { id: "waiwei_e", name: "外围东", mod: "./areas/waiwei_e.js", box: [340, -1020, 460, 62], side: "E" },
  { id: "waiwei_w", name: "外围西", mod: "./areas/waiwei_w.js", box: [-460, -1020, -340, 62], side: "W" },
  { id: "waiwei_n", name: "外围北", mod: "./areas/waiwei_n.js", box: [-340, -1020, 340, -930], side: "N" },
  { id: "waiwei_s", name: "外围南", mod: "./areas/waiwei_s.js", box: [-340, -30, 340, 62], side: "S" },
];

// ------------------------------------------------------------------------------------------------ kit specs (城楼, 角楼) — 门楼不写实
const base = { type: "hall", DK: 0.07, beam: { da: 0.52, dian: 0.2, xiao: 0.42, depth: 0.4 }, tile: { r: 0.08, pitch: 0.34, segs: 3, len: 0.66 },
  rafterD: 0.11, rafterP: 0.25, ridgeScale: 1.0, hipScale: 0.95, leaves: 4, mo: 5, stairs: [] };
const S = (o) => Object.assign({}, base, o);
export const OUT_SPECS = {
  // 东华门 / 西华门 城楼: 面阔五间 进深一间 周围廊 重檐庑殿 (dpm; 崔瑾 2026 明间 9.51、次梢 6.51、台基 43.5 × 19.8 m); 廊 2.6 m, heights est.
  donghuamen: S({ key: "donghuamen", name: "东华门", page: { x: 0, y: OW.walk, z: 0, rot: 0 },
    bays: [2.6, 6.51, 6.51, 9.51, 6.51, 6.51, 2.6], rows: [2.6, 9.0, 2.6], taiming: { hx: 21.75, hz: 9.9, h: 0.6 },
    colH: 5.8, colD: 0.6, jinH: 10.6, jinD: 0.7, double: true, lowerSet: { tiers: ["a", "a"] }, upperSet: { tiers: ["q", "a", "a"] },
    roof: { type: "wudian", steps: [1.6, 1.3, 1.1], ju: [0.5, 0.7, 0.95], tuishan: 0.8 }, lowerJu: 0.5, beasts: 7, wenH: 2.0, ridgeScale: 1.15, hipScale: 1.05,
    frontCols: "jin", front: ["window", "door", "door", "door", "window"], backWall: false, sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0,
    stairs: [], nearDist: 120 }),
  // 角楼: 方亭 三间每面 8.73 m, 四面抱厦 (外 1.60 m / 内 3.98 m), on a 须弥座 with 石栏 (dpm). Three eaves (dpm / 光明日报 2023): kit 腰檐
  // (lower eave) + kit 盝顶 skirt with the four 抱厦 gables (middle) + GGKit.crossRidgeRoof 十字脊歇山 on the flat top (upper), 鎏金宝顶. est.
  jiaolou: S({ key: "jiaolou", name: "角楼", page: { x: 0, y: OW.walk, z: 0, rot: 0 },
    bays: [2.4, 3.93, 2.4], rows: [2.4, 3.93, 2.4], taiming: { hx: 9.2, hz: 9.2, h: 1.2 },
    colH: 4.6, colD: 0.42, jinH: 8.8, jinD: 0.46, double: true, lowerSet: { tiers: ["a"] }, upperSet: { tiers: ["q", "a"] },
    roof: { type: "luding", steps: [1.0, 0.9], ju: [0.5, 0.7], topX: 3.5, topZ: 3.5 }, lowerJu: 0.5, beasts: 5, baoding: 0,
    front: ["window", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.6, xiajian: 0.8, nearDist: 110 }),
};
const baoshaFor = (inner) => [0, 1, 2, 3].map((dir) => ({ dir, d0: 4.6, d1: 4.6 + (inner.includes(dir) ? 3.98 : 1.6), w: 4.6 }));
export const OUT_BUILDINGS = [];
export const OUT_SPEC_EXTRA = {};
for (const g of OUT_GATES) OUT_BUILDINGS.push({ id: g.id, name: g.name, kit: g.id === "donghuamen" ? "donghuamen" : "xihuamen", pos: [g.x, OW.walk, g.z], rot: g.rot,
  area: g.side === "E" ? "waiwei_e" : "waiwei_w", src: "dpm 236502 / 236501; 崔瑾 2026 西华门测绘尺寸; z ledger (model-fit), x on the wall line" });
OUT_SPECS.xihuamen = Object.assign({}, OUT_SPECS.donghuamen, { key: "xihuamen", name: "西华门" });
for (const k of OUT_CORNERS) {
  OUT_SPECS[k.id] = Object.assign({}, OUT_SPECS.jiaolou, { key: k.id, name: k.name, pav: { baosha: baoshaFor(k.inner), cross: { drum: 1.3, half: 3.3, eave: 1.5, skirt: 1.1, shoulder: 3.6, gable: 2.6, ridge: 0.34, baoding: 1.2 } } });
  OUT_BUILDINGS.push({ id: k.id, name: k.name, kit: k.id, pos: [k.x, OW.walk, k.z], rot: 0, area: k.x > 0 ? "waiwei_e" : "waiwei_w",
    src: "dpm 236522 (方亭 8.73 m, 抱厦 1.60 / 3.98 m); 角楼城台 28.54 m (dpm 2019); roof simplified, est." });
}
delete OUT_SPECS.jiaolou;

// ------------------------------------------------------------------------------------------------ 快速定位
const yawTo = (fx, fz, tx, tz) => { const dx = tx - fx, dz = tz - fz, n = Math.hypot(dx, dz); return +Math.atan2(-dx / n, -dz / n).toFixed(3); };
export const OUT_TP = [
  { g: "外围", n: "东华门", sub: "护城河桥上 · 望城门", p: [OW.xo + OW.moatIn + OW.moatW - 8, 0.3, OUT_GATES[0].z], yaw: Math.PI / 2, pitch: 0.14 },
  { g: "外围", n: "西华门", sub: "护城河桥上 · 望城门", p: [-(OW.xo + OW.moatIn + OW.moatW - 8), 0.3, OUT_GATES[1].z], yaw: -Math.PI / 2, pitch: 0.14 },
  { g: "外围", n: "神武门外", sub: "护城河桥上 · 望神武门", p: [0, 0.3, OW.zn - OW.moatIn - OW.moatW + 8], yaw: Math.PI, pitch: 0.12 },
];
for (const k of OUT_CORNERS) {
  const sx = Math.sign(k.x), sz = k.z < -400 ? -1 : 1;
  const px = sx * (OW.xo + OW.moatIn + OW.moatW + 6), pz = k.z + sz * -1 * 0 + (sz < 0 ? 30 : -30);
  OUT_TP.push({ g: "外围", n: k.name, sub: "护城河外岸 · 望角楼", p: [+px.toFixed(2), 0, +pz.toFixed(2)], yaw: yawTo(px, pz, k.x, k.z), pitch: 0.16 });
}
