// B 区 宫城以内未建院落 (hark2, 2026-12-17 第四轮). Positions: MIT forbidden-city-3d ledger (model-fit, not surveyed; zones/outer-east,
// outer-west, ningshou and ledger-397 anchors) converted to the page frame (x = −ledger x, z = −406.65 − ledger z). Forms: dpm building
// pages where named; every size not in the ledger is an estimate (估计). Nothing is added where the ledger has no position.
//   stage 1: 文华殿 (with 文渊阁 院), 武英殿 (with 浴德堂)              — 正殿写实 (文华殿, 武英殿)
//   stage 2: 宁寿宫区 (皇极门 … 景祺阁 中路, 乾隆花园 简化, 东路 halls)   — 皇极殿写实
//   stage 3: 慈宁宫 (+ 大佛堂, 慈宁花园), 寿康宫, 斋宫, 毓庆宫             — 慈宁宫写实
export const P = (xl, zl) => [+(-xl).toFixed(2), +(-406.65 - zl).toFixed(2)];
const R = { south: 0, east: Math.PI / 2, west: -Math.PI / 2, north: Math.PI };
// w = facade length, d = depth (the ledger's w × d; for halls the ledger lists with a rot, and the few turned here — 穿廊, 楼 / 亭 whose
// ledger box is longer north–south — w and d are given facade-first)
const h = (name, xl, zl, w, d, o = {}) => ({ name, at: P(xl, zl), w, d, ...o });

export const INNER_STAGE = { s1: true, s2: true, s3: true };
export const INNER = [];

// ---------------------------------------------------------------------------------------------------- 阶段一
INNER.push({
  id: "b_wenhua", name: "文华殿", stage: "s1", zone: "wenhua", box: [145, -296, 224, -152],
  src: "ledger outer-east.json (文华殿院 / 文渊阁院 courtWalls h 7); dpm 236474 文华殿 面阔五间 单檐歇山 (工字殿, 穿廊接主敬殿)",
  walls: [   // page [ax, az, bx, bz, h, gaps[[at, w]]]
    [149.5, -161.45, 219.0, -161.45, 7.0, [[186.3, 26.0]]],             // south, 文华门
    [149.5, -161.45, 149.5, -291.65, 7.0, []], [219.0, -161.45, 219.0, -291.65, 7.0, []],
    [149.5, -250.65, 219.0, -250.65, 7.0, [[189.88, 8.0]]],             // 文华殿院 / 文渊阁院 partition, 8 m opening (ledger)
    [149.5, -291.65, 219.0, -291.65, 7.0, []],
  ],
  gates: [{ name: "文华门", kind: "hall", at: P(-186.3, -245.2), w: 33.1, d: 11.0, bays: 5, rot: 0 }],
  halls: [
    h("文华殿", -186.4, -199, 30.8, 17.0, { kit: "wenhuadian", n: 5, roof: "xieshan", look: true }),
    h("文华殿穿廊", -186.4, -181.75, 17.5, 8.8, { simple: true, rot: R.east, roof: "yingshan", through: true, n: 3 }),
    h("主敬殿", -186.4, -167, 26.0, 12.0, { simple: true, roof: "xieshan", n: 5 }),
    h("本仁殿", -212.2, -224.2, 26.7, 10.3, { simple: true, rot: R.west, roof: "yingshan", n: 5 }),
    h("集义殿", -159.6, -223.5, 26.6, 11.6, { simple: true, rot: R.east, roof: "yingshan", n: 5 }),
    h("文渊阁", -186.5, -132.8, 40.5, 17.9, { simple: true, roof: "xieshan", n: 6, note: "两层外观与黑琉璃瓦未做，按单层歇山简化" }),
  ],
  tp: [{ n: "文华门", sub: "门前 · 望北", p: [186.3, 0, -150.5], yaw: 0, pitch: 0.12 }, { n: "文华殿", sub: "院内甬道 · 望正殿", p: [186.4, 0, -180.5], yaw: 0, pitch: 0.16 }],
});
INNER.push({
  id: "b_wuying", name: "武英殿", stage: "s1", zone: "wuying", box: [-260, -260, -180, -150],
  src: "ledger outer-west.json (武英殿 courtWalls); dpm 236476 武英殿 面阔五间 单檐歇山 (工字殿, 穿廊接敬思殿), 浴德堂",
  walls: [
    [-256.0, -156.85, -185.0, -156.85, 7.0, [[-220.8, 27.0]]],          // south, 武英门
    [-256.0, -156.85, -256.0, -254.65, 7.0, []], [-185.0, -156.85, -185.0, -254.65, 7.0, []],
    [-256.0, -254.65, -185.0, -254.65, 7.0, []],
  ],
  gates: [{ name: "武英门", kind: "hall", at: P(220.8, -249.8), w: 34.9, d: 11.0, bays: 5, rot: 0 }],
  halls: [
    h("武英殿", 219.5, -199.2, 31.8, 16.8, { kit: "wuyingdian", n: 5, roof: "xieshan", look: true }),
    h("武英殿穿廊", 219.5, -181.1, 19.4, 9.2, { simple: true, rot: R.east, roof: "yingshan", through: true, n: 3 }),
    h("敬思殿", 219.5, -165.4, 28.0, 12.0, { simple: true, roof: "xieshan", n: 5 }),
    h("凝道殿", 192.2, -228.7, 27.4, 12.3, { simple: true, rot: R.west, roof: "yingshan", n: 5 }),
    h("焕章殿", 250.6, -228.9, 26.7, 10.2, { simple: true, rot: R.east, roof: "yingshan", n: 5 }),
    h("浴德堂", 246.0, -177.2, 12.7, 8.2, { simple: true, roof: "xieshan", n: 3, note: "后部浴室穹顶未做" }),
    h("武英殿院东北配房（台账未名）", 193.0, -158.1, 14.6, 7.3, { simple: true, roof: "yingshan", n: 3 }),
  ],
  tp: [{ n: "武英门", sub: "门前 · 望北", p: [-220.8, 0, -146.0], yaw: 0, pitch: 0.12 }, { n: "武英殿", sub: "院内甬道 · 望正殿", p: [-219.5, 0, -180.5], yaw: 0, pitch: 0.16 }],
});

// ---------------------------------------------------------------------------------------------------- 阶段二 宁寿宫区
INNER.push({
  id: "b_ningshou", name: "宁寿宫区", stage: "s2", zone: "ningshou", box: [222, -935, 366, -515],
  src: "ledger ningshou.json (walls, gates, halls; official topology, model-fit); dpm 皇极殿 重檐庑殿 面阔九间; 宁寿宫 / 乐寿堂 / 颐和轩 / 养性殿 单檐歇山",
  walls: [
    // outer enclosure (ledger): north and east clipped at the 东北角楼城台 (x 347.73, z −913.46), which the ledger outline overlaps by ~6 m
    [233.2, -524.65, 354.0, -524.65, 7.0, []],
    [233.2, -524.65, 233.2, -926.65, 7.0, [[-542.15, 6.0], [-661.65, 6.0], [-710.95, 6.0]]],      // 锡庆门 履顺门 蹈和门
    [354.0, -524.65, 354.0, -913.46, 7.0, [[-543.45, 6.0], [-743.15, 6.0]]],                      // 敛禧门 保泰门
    [233.2, -926.65, 347.73, -926.65, 7.0, [[272.3, 6.0]]],                                       // 贞顺门
    [233.2, -560.75, 354.0, -560.75, 6.5, [[293.2, 24.0]]],                                       // 皇极门横墙
    [258.0, -630.65, 328.0, -630.65, 6.5, [[294.0, 28.0]]],                                       // 宁寿门院南界
    [328.0, -630.65, 328.0, -725.75, 6.5, [[-671.65, 3.2]]], [258.0, -630.65, 258.0, -725.75, 6.5, [[-671.65, 3.2]]],
    [318.1, -694.35, 328.0, -694.35, 6.5, [[323.05, 2.8]]], [258.0, -694.35, 268.3, -694.35, 6.5, [[263.15, 2.8]]],
    [318.9, -725.75, 328.0, -725.75, 6.5, []], [258.0, -725.75, 270.1, -725.75, 6.5, []],
    // 后寝 divisions on the ledger region lines (中路 / 乾隆花园 x 275, 中路 / 东路 x 315), 养性门 line, 衍祺门 line — 估计
    [275.0, -761.45, 315.0, -761.45, 6.5, [[293.3, 21.0]]],                                       // 养性门
    [275.0, -761.45, 275.0, -926.65, 6.5, [[-830.0, 3.0]]], [315.0, -761.45, 315.0, -926.65, 6.5, [[-830.0, 3.0]]],
    [233.2, -758.15, 275.0, -758.15, 6.5, [[254.0, 6.0]]],                                        // 衍祺门 (乾隆花园)
  ],
  gates: [
    { name: "皇极门", kind: "triple", at: P(293.2, 154.1), w: 23.7, rot: 0 },
    { name: "宁寿门", kind: "hall", at: P(294.0, 224.0), w: 31.4, d: 13.7, bays: 5, rot: 0 },
    { name: "养性门", kind: "hall", at: P(293.3, 354.8), w: 23.1, d: 9.0, bays: 5, rot: 0 },
    { name: "锡庆门", kind: "wall", at: P(233.2, 135.5), rot: R.west }, { name: "履顺门", kind: "wall", at: P(233.4, 255.0), rot: R.west },
    { name: "蹈和门", kind: "wall", at: P(233.5, 304.3), rot: R.west }, { name: "敛禧门", kind: "wall", at: P(354.0, 136.8), rot: R.east },
    { name: "保泰门", kind: "wall", at: P(353.8, 336.5), rot: R.east }, { name: "贞顺门", kind: "wall", at: P(272.3, 518.9), rot: R.north },
    { name: "衍祺门", kind: "wall", at: [254.0, -758.15], rot: 0 },
  ],
  halls: [
    h("皇极殿", -293.2, 287.7, 49.8, 26.3, { kit: "huangjidian", n: 9, roof: "wudian", double: true, look: true }),
    h("宁寿宫", -294.5, 319.1, 48.8, 19.7, { kit: "ningshougong", n: 7, roof: "xieshan" }),
    h("养性殿", -293.8, 386.3, 37.9, 23.3, { kit: "yangxingdian", n: 7, roof: "xieshan" }),
    h("乐寿堂", -293.4, 435.3, 36.15, 23.2, { kit: "leshoutang", n: 7, roof: "xieshan" }),
    h("颐和轩", -293.7, 470.8, 34.1, 22.9, { kit: "yihexuan", n: 7, roof: "xieshan" }),
    h("景祺阁", -293.3, 496.8, 31.0, 11.2, { simple: true, roof: "xieshan", n: 7, note: "两层未做" }),
    // 乾隆花园 (简化: halls only, no rockeries / 流杯渠)
    h("古华轩", -253.9, 387.4, 14.3, 8.7, { simple: true, roof: "xieshan", n: 3 }),
    h("禊赏亭", -240.7, 371.4, 12.4, 6.7, { simple: true, roof: "xieshan", n: 1, rot: R.west, note: "攒尖抱厦亭按歇山简化" }),
    h("遂初堂", -253.1, 422.1, 17.1, 10.1, { simple: true, roof: "xieshan", n: 5 }),
    h("延趣楼", -242.9, 439.1, 14.0, 9.8, { simple: true, roof: "xieshan", n: 3, rot: R.west }),
    h("萃赏楼", -260.7, 456.3, 20.5, 10.9, { simple: true, roof: "xieshan", n: 5 }),
    h("碧螺亭", -259.1, 465.1, 5.0, 4.9, { simple: true, roof: "xieshan", n: 1, note: "五瓣梅花亭按方亭简化" }),
    h("符望阁", -259.1, 484.6, 23.1, 22.5, { simple: true, roof: "xieshan", n: 5, note: "攒尖楼阁按歇山简化" }),
    h("倦勤斋", -252.6, 513.6, 31.5, 8.8, { simple: true, roof: "yingshan", n: 9 }),
    // 东路
    h("畅音阁", -336.6, 365.5, 15.5, 14.7, { simple: true, roof: "xieshan", n: 3, note: "三层戏台按单层简化" }),
    h("阅是楼", -334.5, 390.1, 18.4, 10.2, { simple: true, roof: "xieshan", n: 5 }),
    h("寻沿书屋", -334.5, 423.7, 17.6, 10.7, { simple: true, roof: "yingshan", n: 5 }),
    h("庆寿堂", -334.8, 439.6, 17.0, 9.8, { simple: true, roof: "yingshan", n: 5 }),
    h("景福宫", -338.5, 492.2, 19.7, 19.7, { simple: true, roof: "xieshan", n: 5 }),
    h("佛日楼", -319.8, 513.3, 11.5, 8.9, { simple: true, roof: "xieshan", n: 3 }),
    h("梵华楼", -334.0, 511.05, 25.8, 8.6, { simple: true, roof: "xieshan", n: 7, note: "台账中心 x −340 与东北角楼城台相交，西移 6 m（避让）" }),
  ],
  tp: [
    { n: "皇极门", sub: "门前 · 望北", p: [293.2, 0, -550.0], yaw: 0, pitch: 0.1 },
    { n: "皇极殿", sub: "宁寿门内 · 望正殿", p: [294.0, 0, -645.0], yaw: 0, pitch: 0.16 },
    { n: "乐寿堂", sub: "院内 · 望正殿", p: [293.4, 0, -820.0], yaw: 0, pitch: 0.14 },
    { n: "乾隆花园", sub: "衍祺门内 · 望古华轩", p: [254.0, 0, -765.0], yaw: 0, pitch: 0.1 },
  ],
});

// ---------------------------------------------------------------------------------------------------- 阶段三
INNER.push({
  id: "b_cining", name: "慈宁宫", stage: "s3", zone: "cining", box: [-312, -705, -182, -420],
  src: "ledger outer-west.json (慈宁宫 / 慈宁花园 / 寿康宫 courtWalls, halls); dpm 慈宁宫 面阔七间 重檐歇山; 寿康宫 面阔五间 单檐歇山",
  walls: [
    // 慈宁宫
    [-258.0, -562.35, -187.0, -562.35, 7.0, [[-222.2, 20.0]]], [-258.0, -562.35, -258.0, -701.65, 7.0, []],
    [-187.0, -562.35, -187.0, -701.65, 7.0, []], [-258.0, -701.65, -187.0, -701.65, 7.0, []],
    // 慈宁花园
    [-286.0, -424.65, -232.0, -424.65, 6.5, []], [-286.0, -424.65, -286.0, -546.65, 6.5, []],
    [-232.0, -424.65, -232.0, -546.65, 6.5, [[-501.65, 6.0]]], [-286.0, -546.65, -232.0, -546.65, 6.5, []],
    // 寿康宫
    [-309.77, -600.55, -268.63, -600.55, 7.0, [[-288.6, 6.0]]], [-309.77, -600.55, -309.77, -679.67, 7.0, []],
    [-268.63, -600.55, -268.63, -679.67, 7.0, []], [-309.77, -679.67, -268.63, -679.67, 7.0, []],
  ],
  gates: [
    { name: "慈宁门", kind: "hall", at: P(222.2, 155.7), w: 25.3, d: 10.0, bays: 5, rot: 0 },
    { name: "揽胜门", kind: "wall", at: P(232.0, 95.0), rot: R.east },
    { name: "寿康门", kind: "wall", at: P(288.6, 193.9), rot: 0 },
  ],
  halls: [
    h("慈宁宫", 222.0, 204.7, 42.1, 26.8, { kit: "cininggong", n: 7, roof: "xieshan", double: true, look: true }),
    h("大佛堂", 221.9, 241.1, 45.7, 16.2, { simple: true, roof: "xieshan", n: 7 }),
    h("慈宁宫后院西房（台账未名）", 199.2, 276.5, 14.4, 11.3, { simple: true, roof: "yingshan", n: 3 }),
    h("慈宁宫后院中房（台账未名）", 223.1, 276.5, 14.4, 11.3, { simple: true, roof: "yingshan", n: 3 }),
    h("慈宁宫后院东房（台账未名）", 245.9, 276.5, 12.6, 11.3, { simple: true, roof: "yingshan", n: 3 }),
    h("临溪亭", 259.2, 46.7, 9.0, 8.4, { simple: true, roof: "xieshan", n: 3, note: "方亭按歇山简化" }),
    h("含清斋", 238.6, 82.4, 11.4, 5.9, { simple: true, roof: "yingshan", n: 3 }),
    h("延寿堂", 280.3, 83.1, 11.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
    h("宝相楼", 237.3, 116.6, 29.7, 9.4, { simple: true, roof: "xieshan", n: 7, rot: R.west, note: "两层未做" }),
    h("吉云楼", 280.1, 116.7, 29.7, 12.0, { simple: true, roof: "xieshan", n: 7, rot: R.east, note: "两层未做" }),
    h("咸若馆", 258.6, 107.8, 26.7, 20.6, { simple: true, roof: "xieshan", n: 5 }),
    h("慈荫楼", 258.5, 128.1, 24.2, 11.8, { simple: true, roof: "xieshan", n: 5, note: "两层未做" }),
    h("寿康宫", 289.2, 231.0, 26.9, 17.4, { kit: "shoukanggong", n: 5, roof: "xieshan" }),
    h("寿康宫后殿（台账未名）", 288.8, 260.1, 24.7, 12.1, { simple: true, roof: "xieshan", n: 5 }),
  ],
  tp: [
    { n: "慈宁门", sub: "门前 · 望北", p: [-222.2, 0, -552.0], yaw: 0, pitch: 0.12 },
    { n: "慈宁宫", sub: "院内甬道 · 望正殿", p: [-222.0, 0, -575.0], yaw: 0, pitch: 0.16 },
    { n: "慈宁花园", sub: "揽胜门内 · 望咸若馆", p: [-238.0, 0, -496.0], yaw: -1.2, pitch: 0.06 },
    { n: "寿康宫", sub: "寿康门内 · 望正殿", p: [-288.6, 0, -608.5], yaw: 0, pitch: 0.14 },
  ],
});
INNER.push({
  id: "b_zhaiyu", name: "斋宫 · 毓庆宫", stage: "s3", zone: "zhaiyu", box: [74, -700, 172, -630],
  src: "ledger-397 anchors 斋宫 (x −93.0, z 256.2, w 28.6, 中) / 毓庆宫 (x −133.8, z 256.6, 中); dpm 斋宫 面阔五间 工字殿; 毓庆宫 面阔五间. 院墙、宫门与诚肃殿、惇本殿、前星门、祥旭门、继德堂、味余书室台账无位置，未建",
  walls: [],
  gates: [],
  halls: [
    h("斋宫", -93.0, 256.2, 28.6, 14.0, { kit: "zhaigong", n: 5, roof: "xieshan", note: "进深台账无值，估计 14 m" }),
    h("毓庆宫", -133.8, 256.6, 24.0, 12.0, { kit: "yuqinggong", n: 5, roof: "xieshan", note: "面阔进深台账无值，估计 24 × 12 m" }),
  ],
  tp: [{ n: "斋宫 · 毓庆宫", sub: "东一长街南段 · 望东", p: [80.0, 0, -646.0], yaw: -1.25, pitch: 0.08 }],
});

// streets made passable to the 横街 (东 / 西一长街 south ends, where the temporary vestibules behind 内左门 / 内右门 and 日精门 / 月华门 stood)
export const INNER_STREETS = [
  { id: "dong_yi_south", name: "东一长街南段", box: [58.0, -709.85, 72.4, -623.4], side: "east" },
  { id: "xi_yi_south", name: "西一长街南段", box: [-73.0, -710.25, -58.0, -623.4], side: "west" },
];

// ---------------------------------------------------------------------------------------------------- kit 正殿 specs, buildings, areas, 快速定位
const base = { type: "hall", DK: 0.07, beam: { da: 0.52, dian: 0.2, xiao: 0.42, depth: 0.4 }, tile: { r: 0.08, pitch: 0.34, segs: 3, len: 0.66 },
  rafterD: 0.11, rafterP: 0.25, ridgeScale: 1.0, hipScale: 0.95, leaves: 4, mo: 5, stairs: [] };
// bays: n bays over (ledger w − 5.6 m 台明 margin), 明间 widest, 尽间 narrowest (前廊 on the 金柱 line for n ≥ 5); rows: 4 over (d − 1.9 m);
// 重檐 adds the upper tier (jinH). Column heights grow with the hall. All est.
function genSpec(H) {
  const n = H.n, L = H.w - 5.6, mid = (n - 1) / 2;
  const wts = Array.from({ length: n }, (_, i) => (i === mid ? 1.25 : i === 0 || i === n - 1 ? 0.8 : 1.0)), sw = wts.reduce((a, c) => a + c, 0);
  const bays = wts.map((x) => +((x * L) / sw).toFixed(2));
  const rowsW = [2.2, 3.6, 3.6, 2.4], rs = (H.d - 1.9) / 11.8, rows = rowsW.map((x) => +(x * rs).toFixed(2));
  const big = H.w > 40, colH = big ? 6.0 : H.w > 30 ? 5.4 : 4.8;
  const roof = H.roof === "wudian" ? { type: "wudian", steps: [1.5, 1.4, 1.5], ju: [0.55, 0.75, 1.0], tuishan: 0.7 }
    : { type: "xieshan", steps: [1.5, 1.4, 1.5], ju: [0.55, 0.75, 1.0], shoushan: 0.5 };
  const front = Array.from({ length: n - 2 }, (_, i) => (Math.abs(i - (n - 3) / 2) < 1.6 ? "door" : "window"));
  const o = { key: H.kit, name: H.name, page: { x: 0, y: 0, z: 0, rot: 0 }, bays, rows, taiming: { hx: +(H.w / 2).toFixed(2), hz: +(H.d / 2).toFixed(2), h: big ? 1.4 : 0.9 },
    colH, colD: big ? 0.62 : 0.5, lowerSet: { tiers: ["a"] }, roof, beasts: big ? 9 : 7, wenH: big ? 2.4 : 1.8,
    frontCols: "jin", closeLangEnds: true, front, backWall: true, sideWall: true, wallT: 1.0, xiajian: 1.0,
    stairs: [{ side: "S", c: 0, w: big ? 6.0 : 4.6 }, { side: "N", c: 0, w: 3.6 }], nearDist: big ? 130 : 100 };
  if (H.double) Object.assign(o, { jinH: colH + 4.4, jinD: o.colD + 0.1, double: true, lowerSet: { tiers: ["a", "a"] }, upperSet: { tiers: ["q", "a", "a"] }, lowerJu: 0.5,
    roof: Object.assign({}, roof, { steps: [1.6, 1.4, 1.3] }), ridgeScale: 1.2, hipScale: 1.05 });
  return Object.assign({}, base, o);
}
const live = INNER.filter((g) => INNER_STAGE[g.stage]);
export const INNER_SPECS = {}, INNER_BUILDINGS = [], INNER_LOOK = [], INNER_TP = [];
for (const g of live) for (const H of g.halls) if (H.kit) {
  INNER_SPECS[H.kit] = genSpec(H);
  INNER_BUILDINGS.push({ id: H.kit, name: H.name, kit: H.kit, pos: [H.at[0], 0, H.at[1]], rot: 0, area: g.id, look: !!H.look,
    src: `ledger ${H.w} × ${H.d} m (model-fit)${H.note ? "; " + H.note : ""}; ${H.n} 间 ${H.double ? "重檐" : "单檐"}${H.roof === "wudian" ? "庑殿" : "歇山"} (dpm); heights est.` });
  if (H.look) INNER_LOOK.push(H.kit);
}
export const INNER_AREAS = live.map((g) => ({ id: g.id, name: g.name, mod: `./areas/${g.id}.js`, box: g.box, side: "inner" }));
for (const g of live) for (const t of g.tp) INNER_TP.push(Object.assign({ g: "宫城内院落" }, t));
export const INNER_ZONE_OF = Object.fromEntries(live.map((g) => [g.id, g.zone]));
