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
const hp = (name, x, z, w, d, o = {}) => ({ name, at: [x, z], w, d, ...o }); // page coords (estimates)

export const INNER_STAGE = { s1: true, s2: true, s3: true, s5: true, s6: true, s7: true };
export const INNER = [];

// ---------------------------------------------------------------------------------------------------- 阶段一
INNER.push({
  id: "b_wenhua", name: "文华殿", stage: "s1", zone: "wenhua", box: [145, -296, 250, -152],
  src: "ledger outer-east.json (文华殿院 / 文渊阁院 courtWalls h 7); dpm 236474 文华殿 面阔五间 单檐歇山 (工字殿, 穿廊接主敬殿)",
  walls: [   // page [ax, az, bx, bz, h, gaps[[at, w]]]
    [149.5, -161.45, 219.0, -161.45, 7.0, [[186.3, 26.0]]],             // south, 文华门
    [149.5, -161.45, 149.5, -291.65, 7.0, []], [219.0, -161.45, 219.0, -291.65, 7.0, []],
    [149.5, -250.65, 219.0, -250.65, 7.0, [[189.88, 8.0]]],             // 文华殿院 / 文渊阁院 partition, 8 m opening (ledger)
    [149.5, -291.65, 219.0, -291.65, 7.0, []],
    // 传心殿院 (dpm 236526: 南北100m 东西25m, 治牲所/景行门/传心殿/祝版房/神厨/值房/大庖井亭; 位置估计)
    [219.0, -161.45, 244.0, -161.45, 6.5, []], [244.0, -161.45, 244.0, -261.45, 6.5, [[-180.0, 5.2]]], [219.0, -261.45, 244.0, -261.45, 6.5, []],
  ],
  gates: [{ name: "传心殿院东角门（估计）", kind: "wall", at: [244.0, -180.0], rot: R.east }, { name: "文华门", kind: "hall", at: P(-186.3, -245.2), w: 33.1, d: 11.0, bays: 5, rot: 0 }],
  halls: [
    h("文华殿", -186.4, -199, 30.8, 17.0, { kit: "wenhuadian", n: 5, roof: "xieshan", look: true }),
    h("文华殿穿廊", -186.4, -181.75, 17.5, 8.8, { simple: true, rot: R.east, roof: "yingshan", through: true, n: 3 }),
    h("主敬殿", -186.4, -167, 26.0, 12.0, { simple: true, roof: "xieshan", n: 5 }),
    h("本仁殿", -212.2, -224.2, 26.7, 10.3, { simple: true, rot: R.west, roof: "yingshan", n: 5 }),
    h("集义殿", -159.6, -223.5, 26.6, 11.6, { simple: true, rot: R.east, roof: "yingshan", n: 5 }),
    h("文渊阁", -186.5, -132.8, 40.5, 17.9, { simple: true, roof: "xieshan", n: 6, note: "两层外观与黑琉璃瓦未做，按单层歇山简化" }),
    hp("治牲所（估计）", 231.5, -169.0, 19.0, 9.0, { simple: true, rot: Math.PI, roof: "yingshan", n: 5 }),
    hp("景行门（估计）", 231.5, -188.0, 13.0, 6.0, { simple: true, through: true, roof: "yingshan", n: 3 }),
    hp("传心殿（估计）", 231.5, -210.0, 19.0, 10.0, { simple: true, roof: "yingshan", n: 5 }),
    hp("祝版房（估计）", 225.5, -229.0, 9.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("神厨（估计）", 237.5, -229.0, 9.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("传心殿值房（估计）", 231.5, -248.0, 19.0, 8.0, { simple: true, roof: "yingshan", n: 5 }),
    hp("大庖井亭（估计）", 240.5, -193.0, 3.6, 3.6, { simple: true, roof: "xieshan", n: 1 }),
  ],
  tp: [{ n: "文华门", sub: "门前 · 望北", p: [186.3, 0, -150.5], yaw: 0, pitch: 0.12 }, { n: "文华殿", sub: "院内甬道 · 望正殿", p: [186.4, 0, -180.5], yaw: 0, pitch: 0.16 }],
});
INNER.push({
  id: "b_wuying", name: "武英殿", stage: "s1", zone: "wuying", box: [-260, -302, -180, -150],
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
    hp("武英殿北院廊房北排（估计）", -220.0, -290.0, 64.0, 6.0, { simple: true, roof: "yingshan", n: 15 }),
    hp("武英殿北院廊房南排（估计）", -220.0, -274.0, 64.0, 6.0, { simple: true, roof: "yingshan", n: 15 }),
    hp("武英殿北院西连廊（估计）", -250.0, -282.0, 10.0, 5.0, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
    hp("武英殿北院东连廊（估计）", -190.0, -282.0, 10.0, 5.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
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
    // 第五轮: 东筒子西墙 on the ledger region line (x 222.5, z −536.65 … −926.65), 苍震门 in it (ledger-397 z) — 估计
    [222.5, -536.65, 222.5, -926.65, 7.0, [[-706.25, 6.0]]],
  ],
  gates: [
    { name: "皇极门", kind: "triple", at: P(-293.2, 154.1), w: 23.7, rot: 0 },
    { name: "宁寿门", kind: "hall", at: P(-294.0, 224.0), w: 31.4, d: 13.7, bays: 5, rot: 0 },
    { name: "养性门", kind: "hall", at: P(-293.3, 354.8), w: 23.1, d: 9.0, bays: 5, rot: 0 },
    { name: "锡庆门", kind: "wall", at: P(-233.2, 135.5), rot: R.west }, { name: "履顺门", kind: "wall", at: P(-233.4, 255.0), rot: R.west },
    { name: "蹈和门", kind: "wall", at: P(-233.5, 304.3), rot: R.west }, { name: "敛禧门", kind: "wall", at: P(-354.0, 136.8), rot: R.east },
    { name: "保泰门", kind: "wall", at: P(-353.8, 336.5), rot: R.east }, { name: "贞顺门", kind: "wall", at: P(-272.3, 518.9), rot: R.north },
    { name: "衍祺门", kind: "wall", at: [254.0, -758.15], rot: 0 },
    { name: "苍震门", kind: "wall", at: [222.5, -706.25], rot: R.east, note: "台账 x 226.6 在东筒子内，门放到东筒子西墙线上" },
  ],
  // 第七轮细化: 单面琉璃影壁，北面朝皇极门、背倚宫墙（南墙 z −524.65，墙厚 1.1 → 壁背 z −525.2）；29.47 × 3.59 × 0.46 m（用户给定），js/areas/bjiulong.js
  screens: [{ name: "九龙壁", at: [295.0, -525.43], w: 29.47, h: 3.59, t: 0.46, jiulong: true, note: "程序绘制九龙浮雕（法线 + 位移），无外部图片" }],
  halls: [
    h("皇极殿", -293.2, 287.7, 49.8, 26.3, { kit: "huangjidian", n: 9, roof: "wudian", double: true, look: true }),
    h("宁寿宫", -294.5, 319.1, 48.8, 19.7, { kit: "ningshougong", n: 7, roof: "xieshan" }),
    h("养性殿", -293.8, 386.3, 37.9, 23.3, { kit: "yangxingdian", n: 7, roof: "xieshan" }),
    h("乐寿堂", -293.4, 435.3, 36.15, 23.2, { kit: "leshoutang", n: 7, roof: "xieshan" }),
    h("颐和轩", -293.7, 470.8, 34.1, 22.9, { kit: "yihexuan", n: 7, roof: "xieshan" }),
    h("景祺阁", -293.3, 496.8, 31.0, 11.2, { simple: true, roof: "xieshan", n: 7, storeys: 2, note: "二层楼阁, 平座腰檐" }),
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
    h("畅音阁", -336.6, 365.5, 15.5, 14.7, { simple: true, roof: "xieshan", n: 3, rot: Math.PI, storeys: 3, note: "三层三重檐戏台, 坐南朝北台口朝北" }),
    h("阅是楼", -334.5, 390.1, 18.4, 10.2, { simple: true, roof: "xieshan", n: 5, storeys: 2, note: "二层" }),
    h("寻沿书屋", -334.5, 423.7, 17.6, 10.7, { simple: true, roof: "yingshan", n: 5 }),
    h("庆寿堂", -334.8, 439.6, 17.0, 9.8, { simple: true, roof: "yingshan", n: 5 }),
    h("景福宫", -338.5, 492.2, 19.7, 19.7, { simple: true, roof: "xieshan", n: 5 }),
    h("佛日楼", -319.8, 513.3, 11.5, 8.9, { simple: true, roof: "xieshan", n: 3 }),
    h("梵华楼", -334.0, 511.05, 25.8, 8.6, { simple: true, roof: "xieshan", n: 7, note: "台账中心 x −340 与东北角楼城台相交，西移 6 m（避让）" }),
    // 平面图补: 皇极殿东西庑(分段留凝祺/昌泽门洞与看墙通道, 总间数游戏尺度估计) / 中路配房 / 东路贴墙排房 / 扮戏楼 / 群房
    ...[["西", 261.8, R.east], ["东", 324.2, R.west]].flatMap(([sd, x, rot]) => [
      hp(`皇极殿${sd}庑南段（估计）`, x, -651.25, 35.5, 6.5, { simple: true, rot, roof: "yingshan", n: 7 }),
      hp(`皇极殿${sd}庑中段（估计）`, x, -683.15, 17.7, 6.5, { simple: true, rot, roof: "yingshan", n: 3 }),
      hp(`皇极殿${sd}庑北段（估计）`, x, -710.1, 26.8, 6.5, { simple: true, rot, roof: "yingshan", n: 5 })]),
    hp("养性殿西配殿（估计）", 278.55, -773.5, 13.0, 6.0, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
    hp("养性殿东配殿（估计）", 311.45, -773.5, 13.0, 6.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("乐寿堂院西廊房（估计）", 278.8, -817.5, 18.0, 6.5, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
    hp("乐寿堂院东廊房（估计）", 311.2, -817.5, 18.0, 6.5, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("颐和轩景祺阁穿廊（估计）", 293.5, -893.4, 6.0, 8.9, { simple: true, rot: R.east, through: true, roof: "yingshan", n: 2 }),
    hp("景祺阁东敞厅（估计）", 311.9, -903.2, 10.5, 5.2, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("怀远堂（估计）", 293.3, -918.0, 20.0, 7.0, { simple: true, roof: "yingshan", n: 5 }),
    hp("东路西排房南段（估计）", 318.8, -783.0, 34.0, 6.5, { simple: true, rot: R.east, roof: "yingshan", n: 7 }),
    hp("东路西排房中南段（估计）", 318.8, -816.5, 21.0, 6.5, { simple: true, rot: R.east, roof: "yingshan", n: 5 }),
    hp("东路西排房中北段（估计）", 318.8, -842.5, 19.0, 6.5, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
    hp("东路西排房北段（估计）", 318.8, -872.0, 28.0, 6.5, { simple: true, rot: R.east, roof: "yingshan", n: 5 }),
    hp("东路东排房南段（估计）", 350.2, -783.0, 34.0, 6.5, { simple: true, rot: R.west, roof: "yingshan", n: 7 }),
    hp("东路东排房中段（估计）", 350.2, -829.0, 46.0, 6.5, { simple: true, rot: R.west, roof: "yingshan", n: 9 }),
    hp("东路东排房北段（估计）", 350.2, -872.0, 28.0, 6.5, { simple: true, rot: R.west, roof: "yingshan", n: 5 }),
    hp("扮戏楼（估计）", 336.6, -755.0, 17.6, 9.0, { simple: true, rot: Math.PI, roof: "yingshan", n: 5 }),
    hp("宁寿宫西群房（估计）", 237.0, -595.0, 60.0, 6.5, { simple: true, rot: R.east, roof: "yingshan", n: 13 }),
    hp("宁寿宫东群房（估计）", 350.2, -595.0, 60.0, 6.5, { simple: true, rot: R.west, roof: "yingshan", n: 13 }),
  ],
  tp: [
    { n: "皇极门", sub: "门前 · 望北", p: [293.2, 0, -550.0], yaw: 0, pitch: 0.1 },
    { n: "皇极殿", sub: "宁寿门内 · 望正殿", p: [294.0, 0, -645.0], yaw: 0, pitch: 0.16 },
    { n: "乐寿堂", sub: "院内 · 望正殿", p: [293.4, 0, -820.0], yaw: 0, pitch: 0.14 },
    { n: "乾隆花园", sub: "衍祺门内 · 望古华轩", p: [254.0, 0, -765.0], yaw: 0, pitch: 0.1 },
    { n: "九龙壁", sub: "皇极门前 · 望南", p: [295.0, 0, -545.0], yaw: Math.PI, pitch: 0.05 },
  ],
});

// ---------------------------------------------------------------------------------------------------- 阶段三
INNER.push({
  id: "b_cining", name: "慈宁宫", stage: "s3", zone: "cining", box: [-312, -705, -145, -420],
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
    { name: "永康左门", kind: "wall", at: P(150.0, 155.0), rot: R.east, note: "ledger axis-courts gate + wall (x 150, z 140–170); ledger-397 待核" },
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
    hp("慈宁宫东列南房（估计）", -167.5, -586.0, 16.0, 9.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("慈宁宫东列中南房（估计）", -167.5, -611.0, 16.0, 9.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("慈宁宫东列中北房（估计）", -167.5, -638.0, 16.0, 9.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("慈宁宫东列北房（估计）", -167.5, -675.0, 16.0, 9.0, { simple: true, roof: "yingshan", n: 3 }),
  ],
  tp: [
    { n: "慈宁门", sub: "门前 · 望北", p: [-222.2, 0, -552.0], yaw: 0, pitch: 0.12 },
    { n: "慈宁宫", sub: "院内甬道 · 望正殿", p: [-222.0, 0, -575.0], yaw: 0, pitch: 0.16 },
    { n: "慈宁花园", sub: "揽胜门内 · 望咸若馆", p: [-238.0, 0, -496.0], yaw: -1.2, pitch: 0.06 },
    { n: "寿康宫", sub: "寿康门内 · 望正殿", p: [-288.6, 0, -608.5], yaw: 0, pitch: 0.14 },
    { n: "永康左门", sub: "隆宗门外 · 望西", p: [-138.0, 0, -561.65], yaw: 1.5708, pitch: 0.08 },
  ],
});
INNER.push({
  id: "b_zhaiyu", name: "斋宫 · 毓庆宫", stage: "s3", zone: "zhaiyu", box: [70, -714, 150, -628],
  src: "ledger-397 anchors 斋宫 (x −93.0, z 256.2, w 28.6, 中) / 毓庆宫 (x −133.8, z 256.6, 中) / 麟趾门 (x −119.9, z 303.4); dpm 斋宫 面阔五间 工字殿 (后殿诚肃殿), 毓庆宫 前星门 → 祥旭门 → 惇本殿 → 毓庆宫 (工字殿, 后部继德堂, 东耳房味余书室). 第五轮：院墙、宫门与后殿台账无位置，按东六宫院落形制类推（估计）",
  walls: [
    // 斋宫院 (估计): between 东一长街 (x 72.4) and the 东二长街 line (x 115), from behind the 乾清门 line (z −632) to the 麟趾门 line (z −705)
    [72.4, -632.0, 114.4, -632.0, 6.5, [[93.0, 5.2]]], [72.4, -632.0, 72.4, -705.0, 6.5, []], [114.4, -632.0, 114.4, -705.0, 6.5, []], [72.4, -705.0, 114.4, -705.0, 6.5, []],
    // 毓庆宫院 (估计): east of the lane that continues 东二长街 south of 麟趾门 (x 114.4–121), to short of the 奉先殿院 (x 148.5);
    // 祥旭门 partition at z −641
    [121.0, -632.0, 148.5, -632.0, 6.5, [[133.8, 5.2]]], [121.0, -632.0, 121.0, -705.0, 6.5, []], [148.5, -632.0, 148.5, -705.0, 6.5, []], [121.0, -705.0, 148.5, -705.0, 6.5, []],
    [121.0, -641.0, 148.5, -641.0, 5.5, [[133.8, 5.2]]],
    // 麟趾门 across the south end of 东二长街 (ledger z), short walls to the 景仁宫 / 延禧宫 院墙 corners
    [114.4, -710.05, 127.2, -710.05, 6.5, [[119.9, 5.2]]],
  ],
  gates: [
    { name: "斋宫宫门（估计）", kind: "wall", at: [93.0, -632.0], rot: 0 },
    { name: "前星门（估计）", kind: "wall", at: [133.8, -632.0], rot: 0 },
    { name: "祥旭门（估计）", kind: "wall", at: [133.8, -641.0], rot: 0 },
    { name: "麟趾门", kind: "wall", at: P(-119.9, 303.4), rot: 0 },
  ],
  halls: [
    h("斋宫", -93.0, 256.2, 28.6, 14.0, { kit: "zhaigong", n: 5, roof: "xieshan", note: "进深台账无值，估计 14 m" }),
    hp("诚肃殿（后殿，估计）", 93.0, -682.0, 24.0, 9.6, { simple: true, roof: "yingshan", n: 5 }),
    hp("斋宫院东配殿（估计）", 108.6, -646.5, 11.2, 7.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("斋宫院西配殿（估计）", 77.6, -646.5, 11.2, 7.0, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
    hp("惇本殿（估计）", 133.8, -650.0, 20.0, 8.0, { simple: true, roof: "xieshan", n: 5 }),
    h("毓庆宫", -133.8, 256.6, 24.0, 12.0, { kit: "yuqinggong", n: 5, roof: "xieshan", note: "面阔进深台账无值，估计 24 × 12 m" }),
    hp("毓庆宫工字穿廊（估计）", 133.8, -673.5, 8.0, 6.0, { simple: true, rot: R.east, roof: "yingshan", through: true, n: 2 }),
    hp("继德堂（估计）", 133.8, -683.5, 20.0, 9.0, { simple: true, roof: "yingshan", n: 5 }),
    hp("味余书室（继德堂东耳房，估计）", 145.3, -684.0, 5.6, 6.0, { simple: true, roof: "yingshan", n: 1 }),
    hp("继德堂西耳房（估计）", 122.3, -684.0, 5.6, 6.0, { simple: true, roof: "yingshan", n: 1 }),
    hp("毓庆宫西排房（估计）", 124.3, -662.0, 26.0, 4.6, { simple: true, rot: R.east, roof: "yingshan", n: 5 }),
    hp("毓庆宫东排房（估计）", 143.3, -662.0, 26.0, 4.6, { simple: true, rot: R.west, roof: "yingshan", n: 5 }),
    hp("斋宫后院东配殿（估计）", 108.6, -695.0, 11.2, 7.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("斋宫后院西配殿（估计）", 77.6, -695.0, 11.2, 7.0, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
  ],
  tp: [
    { n: "斋宫", sub: "宫门内 · 望正殿", p: [93.0, 0, -638.0], yaw: 0, pitch: 0.16 },
    { n: "毓庆宫", sub: "祥旭门内 · 望惇本殿", p: [126.5, 0, -642.2], yaw: -0.35, pitch: 0.34 },
  ],
});


// ---------------------------------------------------------------------------------------------------- 第五轮 台账有位置的剩余院落
INNER.push({
  id: "b_fengxian", name: "奉先殿", stage: "s5", zone: "fengxian", box: [148, -712, 220, -600],
  src: "ledger east-six.json (奉先殿 courtWalls, 奉先门 w 19.5 三券琉璃门, 前殿 重檐庑殿 九间 52.6 × 30.5, 后殿 51.6 × 20 庑殿); dpm 奉先殿",
  walls: [
    [150.0, -609.95, 215.0, -609.95, 7.0, [[181.0, 18.0]]], [150.0, -609.95, 150.0, -706.65, 7.0, []],
    [215.0, -609.95, 215.0, -706.65, 7.0, []], [150.0, -706.65, 215.0, -706.65, 7.0, []],
  ],
  gates: [{ name: "奉先门", kind: "triple", at: P(-181.0, 203.3), off: 6.4, rot: 0 }],
  halls: [
    h("奉先殿", -182.3, 253.3, 52.6, 30.5, { kit: "fengxiandian", n: 9, roof: "wudian", double: true, look: true }),
    h("奉先殿后殿", -182.5, 283.4, 51.6, 20.0, { simple: true, roof: "xieshan", n: 9, note: "台账为庑殿，简化构件只做歇山 / 硬山，按歇山示意" }),
  ],
  tp: [{ n: "奉先殿", sub: "奉先门内 · 望前殿", p: [182.3, 0, -618.0], yaw: 0, pitch: 0.16 }],
});
INNER.push({
  id: "b_nansan", name: "箭亭 · 南三所", stage: "s5", zone: "nansan", box: [130, -512, 340, -420],
  src: "ledger outer-east.json (箭亭 31.5 × 17.6 五间歇山, 南三所 courtWalls / 宫门 / 前后殿); dpm 南三所 三所并列 每所三进 绿瓦硬山. 三所之间隔墙按三所殿位中线估计",
  walls: [
    [234.0, -426.65, 335.0, -426.65, 7.0, [[285.0, 10.4]]], [234.0, -426.65, 234.0, -506.65, 7.0, []],
    [335.0, -426.65, 335.0, -506.65, 7.0, []], [234.0, -506.65, 335.0, -506.65, 7.0, []],
    [268.4, -452.0, 268.4, -506.65, 6.0, []], [301.4, -452.0, 301.4, -506.65, 6.0, []],   // 三所隔墙 (估计), 前院相通
  ],
  gates: [{ name: "南三所宫门", kind: "hall", at: P(-285.0, 20.0), w: 12.0, d: 7.0, bays: 3, rot: 0 }],
  halls: [
    h("箭亭", -154.7, 78.8, 31.5, 17.6, { kit: "jianting", n: 5, roof: "xieshan", look: true }),
    h("南三所西所前殿", -251.8, 39.0, 15.4, 10.6, { simple: true, roof: "yingshan", n: 3 }),
    h("南三所西所后殿", -251.8, 68.9, 19.0, 10.3, { simple: true, roof: "yingshan", n: 5 }),
    h("南三所中所前殿", -285.4, 39.0, 15.4, 10.6, { simple: true, roof: "yingshan", n: 3 }),
    h("南三所中所后殿撷芳殿", -285.1, 68.9, 19.0, 10.3, { simple: true, roof: "yingshan", n: 5, note: "正殿；绿瓦硬山，kit 写实无硬山，按标准材质" }),
    h("南三所东所前殿", -317.4, 39.0, 15.4, 10.6, { simple: true, roof: "yingshan", n: 3 }),
    h("南三所东所后殿", -317.0, 68.9, 19.0, 10.3, { simple: true, roof: "yingshan", n: 5 }),
    // 平面图: 每所东西配房+北排长房, 宫门两侧值房 (估计)
    ...[251.8, 285.0, 317.0].flatMap((x) => [
      hp("南三所配房西（估计）", x - 13.2, -460.0, 15.0, 4.8, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
      hp("南三所配房东（估计）", x + 13.2, -460.0, 15.0, 4.8, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
      hp("南三所北排长房（估计）", x, -496.0, 24.0, 6.0, { simple: true, roof: "yingshan", n: 5 })]),
    hp("南三所宫门西值房（估计）", 255.0, -434.0, 30.0, 6.0, { simple: true, roof: "yingshan", n: 7 }),
    hp("南三所宫门东值房（估计）", 315.0, -434.0, 30.0, 6.0, { simple: true, roof: "yingshan", n: 7 }),
  ],
  tp: [
    { n: "箭亭", sub: "亭前广场 · 望北", p: [154.7, 0, -462.0], yaw: 0, pitch: 0.12 },
    { n: "南三所", sub: "宫门内 · 望撷芳殿", p: [285.0, 0, -436.0], yaw: 0, pitch: 0.12 },
  ],
});
INNER.push({
  id: "b_nanxun", name: "南薰殿 · 宝蕴楼", stage: "s5", zone: "nanxun", box: [-328, -212, -136, -28],
  src: "ledger outer-west.json (南薰殿 courtWalls / 南薰门 / 南薰殿 23.3 × 13.4 歇山; 咸安宫 courtWalls / 咸安门 w 24.1 / 宝蕴楼 46.6 × 32.0); dpm 南薰殿 五间单檐歇山",
  walls: [
    [-321.64, -58.91, -257.56, -58.91, 7.0, [[-289.6, 5.2]]], [-321.64, -58.91, -321.64, -120.08, 7.0, []],
    [-257.56, -58.91, -257.56, -120.08, 7.0, []], [-321.64, -120.08, -257.56, -120.08, 7.0, []],
    [-325.0, -166.55, -276.8, -166.55, 7.0, [[-300.9, 20.0]]], [-325.0, -166.55, -325.0, -206.65, 7.0, []],
    [-276.8, -166.55, -276.8, -206.65, 7.0, []], [-325.0, -206.65, -276.8, -206.65, 7.0, []],
  ],
  gates: [
    { name: "南薰门", kind: "wall", at: P(289.6, -347.74), rot: 0 },
    { name: "咸安门", kind: "hall", at: P(300.9, -240.1), w: 24.1, d: 9.0, bays: 5, rot: 0 },
  ],
  halls: [
    h("南薰殿", 289.6, -315.7, 23.3, 13.4, { kit: "nanxundian", n: 5, roof: "xieshan", look: true }),
    h("宝蕴楼", 300.9, -217.7, 46.6, 32.0, { block: true, note: "1915 年西式库房，非传统形制：按两层砖楼体块示意（估计高 12 m）" }),
    hp("南薰殿香亭（估计）", -289.6, -72.0, 7.0, 7.0, { simple: true, roof: "xieshan", n: 1 }),
    hp("南薰殿东长排西段（估计）", -223.0, -68.0, 54.0, 6.0, { simple: true, roof: "yingshan", n: 13 }),
    hp("南薰殿东长排东段（估计）", -167.0, -68.0, 54.0, 6.0, { simple: true, roof: "yingshan", n: 13 }),
    hp("南薰殿东长排折南段（估计）", -143.0, -48.0, 34.0, 6.0, { simple: true, rot: R.west, roof: "yingshan", n: 7 }),
    hp("南薰殿南长排西段（估计）", -253.0, -38.0, 54.0, 7.0, { simple: true, roof: "yingshan", n: 13 }),
    hp("南薰殿南长排东段（估计）", -197.0, -38.0, 54.0, 7.0, { simple: true, roof: "yingshan", n: 13 }),
  ],
  tp: [
    { n: "南薰殿", sub: "南薰门内 · 望正殿", p: [-289.6, 0, -66.0], yaw: 0, pitch: 0.14 },
    { n: "宝蕴楼", sub: "咸安门外 · 望北", p: [-300.9, 0, -150.0], yaw: 0, pitch: 0.22 },
  ],
});
INNER.push({
  id: "b_shouan", name: "寿安宫 · 英华殿", stage: "s5", zone: "shouan", box: [-306, -924, -250, -760],
  src: "ledger outer-west.json (寿安宫 courtWalls / 寿安门 随墙琉璃三门 / 寿安宫 27.3 × 18.1 / 后殿 27.3 × 9.64; 英华殿 courtWalls / 英华门 / 英华殿 32.7 × 18.2 五间单檐庑殿); dpm 英华殿 左右三间耳殿",
  walls: [
    [-297.78, -768.65, -256.02, -768.65, 7.0, [[-277.0, 22.0]]], [-297.78, -768.65, -297.78, -856.65, 7.0, []],
    [-256.02, -768.65, -256.02, -856.65, 7.0, []], [-297.78, -856.65, -256.02, -856.65, 7.0, []],
    [-302.0, -861.55, -252.0, -861.55, 7.0, [[-277.2, 5.2]]], [-302.0, -861.55, -302.0, -919.68, 7.0, []],
    [-252.0, -861.55, -252.0, -919.68, 7.0, []], [-302.0, -919.68, -252.0, -919.68, 7.0, []],
  ],
  gates: [
    { name: "寿安门", kind: "triple", at: P(277.0, 362.0), off: 7.4, rot: 0 },
    { name: "英华门", kind: "wall", at: [-277.2, -861.55], rot: 0, note: "台账门 z 461.4 在院墙南界北 6.5 m 处，门放到院墙南界线上（估计）" },
  ],
  halls: [
    hp("春禧殿（估计）", -276.9, -776.2, 20.0, 6.4, { simple: true, roof: "xieshan", n: 5, through: true, note: "第一进正殿，台账无坐标；寿安门与寿安宫之间空间仅 14.6 m，按穿堂小进深示意" }),
    h("寿安宫", 276.9, 385.6, 27.3, 18.1, { kit: "shouangong", n: 5, roof: "xieshan", look: true }),
    h("寿安宫后殿（萱寿堂）", 276.9, 430.56, 27.3, 9.64, { simple: true, roof: "xieshan", n: 5 }),
    h("英华殿", 276.6, 489.9, 32.7, 18.2, { kit: "yinghuadian", n: 5, roof: "wudian", look: true }),
    hp("英华殿东耳殿（估计）", -256.5, -894.0, 8.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("英华殿西耳殿（估计）", -296.7, -894.0, 8.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
  ],
  tp: [
    { n: "寿安宫", sub: "寿安门内 · 望正殿", p: [-277.0, 0, -776.0], yaw: 0, pitch: 0.14 },
    { n: "英华殿", sub: "英华门内 · 望正殿", p: [-277.2, 0, -868.0], yaw: 0, pitch: 0.16 },
  ],
});
INNER.push({
  id: "b_jianfu", name: "建福宫花园 · 重华宫", stage: "s5", zone: "jianfu", box: [-248, -930, -66, -812],
  src: "ledger outer-west.json (建福宫花园 courtWalls / 建福门 / 延春阁 23.5 × 24.3); west-six.json (重华宫 courtWalls / 重华门 / 重华宫 21.5 × 8.6 歇山); ledger-397 延春阁 重檐攒尖",
  walls: [
    [-245.0, -816.05, -178.6, -816.05, 7.0, [[-183.7, 5.2]]], [-245.0, -816.05, -245.0, -926.65, 7.0, []],
    [-178.6, -816.05, -178.6, -926.65, 7.0, []], [-245.0, -926.65, -178.6, -926.65, 7.0, []],
    [-145.18, -866.65, -92.62, -866.65, 6.5, [[-120.2, 5.2]]], [-145.18, -866.65, -145.18, -912.25, 6.5, []],
    [-92.62, -866.65, -92.62, -912.25, 6.5, []], [-145.18, -912.25, -92.62, -912.25, 6.5, []],
    // 第六轮 漱芳斋 (乾西五所东端; ledger-397 无坐标，按平面图在重华宫以东、御花园以西，估计)
    [-91.5, -866.65, -69.0, -866.65, 6.5, [[-80.2, 5.2]]], [-91.5, -866.65, -91.5, -926.65, 6.5, []],
    [-69.0, -866.65, -69.0, -926.65, 6.5, []], [-91.5, -926.65, -69.0, -926.65, 6.5, []],
  ],
  gates: [
    { name: "建福门", kind: "wall", at: P(183.7, 409.4), rot: 0 },
    { name: "重华门", kind: "wall", at: P(120.2, 460.0), rot: 0 },
    { name: "漱芳斋门（估计）", kind: "wall", at: [-80.2, -866.65], rot: 0 },
  ],
  halls: [
    h("延春阁", 216.0, 485.5, 23.5, 24.3, { simple: true, roof: "xieshan", n: 5, note: "重檐攒尖两层楼阁，按单层歇山示意（估计）" }),
    h("重华宫", 118.9, 498.3, 21.5, 8.6, { kit: "chonghuagong", n: 5, roof: "xieshan", look: true }),
    hp("漱芳斋戏台（估计）", -80.2, -880.0, 9.0, 9.0, { simple: true, roof: "xieshan", n: 1, note: "亭式大戏台按方亭示意" }),
    hp("漱芳斋", -80.2, -899.0, 17.0, 10.0, { kit: "shufangzhai", n: 5, roof: "xieshan", look: true, note: "工字形前殿；位置与尺寸估计" }),
    // 第七轮补: 台账「工字形前后殿」「五间后殿，以穿堂接前殿」— 原穿廊横放（转 90°）、6 × 5 m 两间，像独立小亭，挤在前殿与后殿之间、正挡后殿殿门。
    // 改为南北向一间穿堂（面阔 5.7、进深 6.4 m 含台明，估计），前通前殿后踏跺、后通后殿殿门；后殿北移 3 m 让出穿堂与两头踏跺。
    hp("漱芳斋穿堂（估计）", -80.2, -909.8, 5.7, 6.4, { simple: true, rot: 0, roof: "yingshan", through: true, n: 1, note: "台账：以穿堂接前殿；尺寸估计" }),
    hp("漱芳斋后殿（金昭玉粹，估计）", -80.2, -919.0, 17.0, 8.0, { simple: true, roof: "yingshan", n: 5 }),
    // 平面图补: 重华宫三进+配殿 / 延春阁园 / 漱芳斋配殿南房(南房拆两座留宫门中道)
    hp("重华宫中殿（估计）", -118.9, -889.0, 20.0, 8.0, { simple: true, roof: "xieshan", n: 5 }),
    hp("重华宫前殿（估计）", -118.9, -875.5, 20.0, 8.0, { simple: true, roof: "xieshan", n: 5 }),
    hp("重华宫西配殿北（估计）", -138.5, -889.0, 11.0, 6.0, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
    hp("重华宫东配殿北（估计）", -99.3, -889.0, 11.0, 6.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("重华宫西配殿南（估计）", -138.5, -875.5, 11.0, 6.0, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
    hp("重华宫东配殿南（估计）", -99.3, -875.5, 11.0, 6.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("延春阁北排西房（估计）", -231.0, -915.5, 15.0, 7.0, { simple: true, roof: "yingshan", n: 5 }),
    hp("延春阁北排东房（估计）", -201.0, -915.5, 15.0, 7.0, { simple: true, roof: "yingshan", n: 5 }),
    hp("延春阁东配殿北（估计）", -188.0, -898.0, 12.0, 7.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("延春阁东配殿南（估计）", -188.0, -884.0, 12.0, 7.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("建福宫花园西南轩（估计）", -233.0, -852.0, 16.0, 8.0, { simple: true, roof: "xieshan", n: 5 }),
    hp("建福宫花园东南房北（估计）", -190.0, -855.0, 10.0, 6.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("建福宫花园东南房南（估计）", -190.0, -838.0, 10.0, 6.0, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("建福宫花园中亭（估计）", -216.0, -862.0, 6.0, 6.0, { simple: true, roof: "xieshan", n: 1 }),
    hp("建福宫花园东亭（估计）", -198.0, -866.0, 5.0, 5.0, { simple: true, roof: "xieshan", n: 1 }),
    hp("漱芳斋西配殿（估计）", -88.2, -888.5, 8.0, 4.6, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
    hp("漱芳斋东配殿（估计）", -72.2, -888.5, 8.0, 4.6, { simple: true, rot: R.west, roof: "yingshan", n: 3 }),
    hp("漱芳斋西南房（估计）", -87.0, -871.0, 8.0, 6.0, { simple: true, rot: R.north, roof: "yingshan", n: 3 }),
    hp("漱芳斋东南房（估计）", -73.4, -871.0, 8.0, 6.0, { simple: true, rot: R.north, roof: "yingshan", n: 3 }),
  ],
  tp: [
    { n: "建福宫花园", sub: "建福门内 · 望延春阁", p: [-185.0, 0, -824.0], yaw: 0.45, pitch: 0.1 },
    { n: "重华宫", sub: "重华门内 · 望前殿", p: [-120.2, 0, -869.0], yaw: 0, pitch: 0.12 },
    { n: "漱芳斋", sub: "门内 · 望戏台", p: [-80.2, 0, -871.0], yaw: -0.2, pitch: 0.12 },
  ],
});
INNER.push({
  id: "b_yangxin", name: "养心殿", stage: "s5", zone: "yangxin", box: [-152, -714, -66, -640],
  src: "ledger west-six.json (养心殿 courtWalls / 遵义门 rot east / 养心殿 36 × 12 歇山 / 西南房 16.9 × 8.7); ledger-397 养心门 (x 109.0, z 251.8); dpm 养心殿 面阔七间 单檐歇山",
  walls: [
    [-148.0, -646.65, -70.0, -646.65, 7.0, []], [-148.0, -646.65, -148.0, -704.65, 7.0, []],
    [-70.0, -646.65, -70.0, -704.65, 7.0, [[-655.55, 5.2]]], [-148.0, -704.65, -70.0, -704.65, 7.0, []],
    [-148.0, -662.0, -70.0, -662.0, 6.0, [[-109.0, 5.2]]],   // 养心门 line (ledger-397 门 z 估计 → 院内南北分界)
    [-129.2, -710.55, -115.9, -710.55, 6.5, [[-122.4, 5.2]]],   // 螽斯门 across the south end of 西二长街
  ],
  gates: [
    { name: "遵义门", kind: "wall", at: P(70.0, 248.9), rot: R.east },
    { name: "养心门", kind: "wall", at: [-109.0, -662.0], rot: 0, note: "台账 z −658.45，落在门线南 3.5 m，取门线" },
    { name: "螽斯门", kind: "wall", at: P(122.4, 303.9), rot: 0 },
  ],
  halls: [
    h("养心殿", 108.6, 277.5, 36.0, 12.0, { kit: "yangxindian", n: 7, roof: "xieshan", look: true }),
    h("养心殿院西南房（台账未名）", 87.6, 290.9, 16.9, 8.7, { simple: true, roof: "yingshan", n: 5 }),
  ],
  tp: [{ n: "养心殿", sub: "养心门内 · 望正殿", p: [-109.0, 0, -667.0], yaw: 0, pitch: 0.16 }],
});
INNER.push({
  id: "b_qiandong", name: "乾东五所", stage: "s5", zone: "qiandong", box: [70, -930, 215, -868],
  src: "ledger east-six.json (乾东五所 courtWalls / 南门 / 西门 w 6 / 五所后殿 18.9 × 7.2 硬山). 五所之间隔墙台账无，按五所殿位中线估计",
  walls: [
    [74.0, -872.65, 211.0, -872.65, 6.5, [[83.7, 4.5], [112.2, 4.5], [142.2, 4.5], [170.8, 4.5], [199.5, 4.5]]], [74.0, -872.65, 74.0, -926.65, 6.5, []],
    [211.0, -872.65, 211.0, -926.65, 6.5, []], [74.0, -926.65, 211.0, -926.65, 6.5, []],
    [98.0, -872.65, 98.0, -926.65, 5.5, []], [127.2, -872.65, 127.2, -926.65, 5.5, []], [156.5, -872.65, 156.5, -926.65, 5.5, []], [185.2, -872.65, 185.2, -926.65, 5.5, []], // 隔墙贯通 (用户平面图 2026-12-28)
  ],
  gates: [{ name: "乾东五所南门", kind: "wall", at: P(-142.0, 466.0), rot: 0 }, { name: "乾东五所西南门", kind: "wall", at: [116.12, -872.65], rot: 0 }],
  halls: [83.7, 112.2, 142.2, 170.8, 199.5].flatMap((x, i) => { const nm = ["如意馆", "寿药房", "敬事房", "四执库", "古董房"][i];
      return [h(nm + "后殿（乾东五所）", -x, 501.6, 18.9, 7.2, { simple: true, roof: "yingshan", n: 5 }),
        hp(nm + "前殿（估计）", x, -886.0, 16.0, 7.0, { simple: true, roof: "yingshan", n: 5 }),
        hp(nm + "西配房（估计）", x - 11.8, -897.0, 13.0, 4.6, { simple: true, rot: R.east, roof: "yingshan", n: 3 }),
        hp(nm + "东配房（估计）", x + 11.8, -897.0, 13.0, 4.6, { simple: true, rot: R.west, roof: "yingshan", n: 3 })]; }),
  tp: [{ n: "乾东五所", sub: "南门内 · 望三所", p: [142.0, 0, -880.0], yaw: 0, pitch: 0.1 }],
});
INNER.push({
  id: "b_junji", name: "军机处", stage: "s5", zone: "axis", box: [-100, -615, -76, -596],
  src: "ledger-397 军机处 anchor (x 88.6, z 198.8, 中); dpm 军机处 板房一排，外檐柱廊. 尺寸估计（面阔 16 m，进深 6 m）",
  walls: [], gates: [],
  halls: [h("军机处（值房）", 88.6, 198.8, 16.0, 6.0, { simple: true, roof: "yingshan", n: 5, note: "尺寸估计" })],
  tp: [{ n: "军机处", sub: "乾清门广场西北 · 望值房", p: [-88.6, 0, -593.0], yaw: 0, pitch: 0.08 }],
});



// ---------------------------------------------------------------------------------------------------- 第六轮
// 后三宫东西庑 8 门、长康左右门、琼苑东西门 (协调方授权在 housan.js / garden.js 墙上开洞; 门与踏跺在这里). z: ledger (garden.json gates /
// ledger-397 anchors); the 庑 row is split at each gate bay in housan.js. 门 = 随墙琉璃门 (kit liulimen), steps 3 × 0.2 m both sides of
// the 0.6 m 庑 platform, 3 m wide. All est.
export const WU_GATES = [
  { name: "龙光门", s: 1, z: -721.65 }, { name: "景和门", s: 1, z: -761.25 }, { name: "永祥门", s: 1, z: -790.35 }, { name: "基化门", s: 1, z: -816.65 },
  { name: "凤彩门", s: -1, z: -720.35 }, { name: "隆福门", s: -1, z: -760.85 }, { name: "增瑞门", s: -1, z: -790.85 }, { name: "端则门", s: -1, z: -816.65 },
];
export const GARDEN_GATES = [
  { name: "长康左门", x: 64.0, z: -831.0, rot: 0 }, { name: "长康右门", x: -63.7, z: -831.0, rot: 0 },
  { name: "琼苑东门", x: 67.5, z: -836.35, rot: Math.PI / 2 }, { name: "琼苑西门", x: -67.5, z: -836.35, rot: -Math.PI / 2 },
];
const wuSteps = [];
for (const g of WU_GATES) for (const [a, b, y] of [[58.5, 59.0, 0.4], [59.0, 59.5, 0.2], [51.5, 52.0, 0.4], [51.0, 51.5, 0.2]])
  wuSteps.push([Math.min(g.s * a, g.s * b), g.z - 1.5, Math.max(g.s * a, g.s * b), g.z + 1.5, y]);
INNER.push({
  id: "b_wumen", name: "后三宫庑门 · 长康门 · 琼苑门", stage: "s6", zone: "axis", box: [-70, -840, 70, -700],
  src: "ledger garden.json gates (x ±54.25 / ±64 / ±68) and ledger-397 anchors; 墙体开洞在 js/areas/housan.js、js/areas/garden.js（协调方第六轮授权）",
  walls: [],
  gates: [
    ...WU_GATES.map((g) => ({ name: g.name, kind: "wall", at: [g.s * 59.5, g.z], rot: g.s * Math.PI / 2 })),
    ...GARDEN_GATES.map((g) => ({ name: g.name, kind: "wall", at: [g.x, g.z], rot: g.rot })),
  ],
  steps: wuSteps,
  halls: [],
  tp: [{ n: "后三宫东庑门", sub: "东一长街 · 望景和门", p: [67.0, 0, -752.0], yaw: 0.68, pitch: 0.05 }],
});
INNER.push({
  id: "b_nanshufang", name: "南书房 · 上书房", stage: "s6", zone: "axis", box: [-54, -634, 54, -620],
  src: "ledger-397 南书房（乾清门内西侧南庑）/ 上书房（乾清门内东侧南庑），无坐标；按平面图位置在乾清门线墙北侧各建一排南庑（估计：面阔 30 m 六间，进深 7.4 m，朝北）",
  walls: [], gates: [],
  halls: [
    hp("南书房（乾清门内西侧南庑，估计）", -36.0, -627.3, 30.0, 7.4, { simple: true, rot: Math.PI, roof: "yingshan", n: 6 }),
    hp("上书房（乾清门内东侧南庑，估计）", 36.0, -627.3, 30.0, 7.4, { simple: true, rot: Math.PI, roof: "yingshan", n: 6 }),
  ],
  tp: [{ n: "南书房 · 上书房", sub: "乾清宫院南部 · 望南庑", p: [-30.0, 0, -645.0], yaw: Math.PI, pitch: 0.08 }],
});
INNER.push({
  id: "b_zhongzheng", name: "中正殿 · 雨花阁", stage: "s6", zone: "zhongzheng", box: [-254, -810, -173, -704],
  src: "ledger-397 中正殿佛堂区（雨花阁、东西配楼、梵宗楼、宝华殿、中正殿、东西配殿）无坐标；位置按 docs/reference 平面图 2 / 3 在寿安宫与西六宫之间、建福宫花园以南、慈宁宫以北类推（估计）；形制：雨花阁明三暗四楼阁（按单层示意），宝华殿三间歇山，中正殿五间歇山",
  walls: [
    [-250.0, -708.0, -177.0, -708.0, 6.5, [[-213.5, 5.2]]], [-250.0, -708.0, -250.0, -806.0, 6.5, []],
    [-177.0, -708.0, -177.0, -806.0, 6.5, []], [-250.0, -806.0, -177.0, -806.0, 6.5, []],
    [-250.0, -758.0, -177.0, -758.0, 5.5, [[-213.5, 5.2]]],
  ],
  gates: [{ name: "春华门（估计）", kind: "wall", at: [-213.5, -708.0], rot: 0 }, { name: "昭福门（估计）", kind: "wall", at: [-213.5, -758.0], rot: 0 }],
  halls: [
    hp("雨花阁（估计）", -213.5, -730.0, 14.0, 14.0, { simple: true, roof: "xieshan", n: 3, note: "明三暗四楼阁、鎏金铜瓦，按单层歇山示意" }),
    hp("雨花阁东配楼（估计）", -197.5, -730.0, 12.0, 6.0, { simple: true, rot: -Math.PI / 2, roof: "yingshan", n: 3 }),
    hp("雨花阁西配楼（估计）", -229.5, -730.0, 12.0, 6.0, { simple: true, rot: Math.PI / 2, roof: "yingshan", n: 3 }),
    hp("梵宗楼（估计）", -237.0, -746.0, 10.0, 7.0, { simple: true, roof: "xieshan", n: 3, note: "两层按单层示意" }),
    hp("宝华殿（估计）", -213.5, -775.0, 16.0, 10.0, { simple: true, roof: "xieshan", n: 3 }),
    hp("中正殿", -213.5, -794.5, 20.0, 12.0, { kit: "zhongzhengdian", n: 5, roof: "xieshan", look: true, note: "位置与尺寸估计" }),
    hp("中正殿东配殿（估计）", -194.0, -791.0, 10.0, 6.0, { simple: true, rot: -Math.PI / 2, roof: "yingshan", n: 3 }),
    hp("中正殿西配殿（估计）", -233.0, -791.0, 10.0, 6.0, { simple: true, rot: Math.PI / 2, roof: "yingshan", n: 3 }),
  ],
  tp: [
    { n: "雨花阁", sub: "春华门内 · 望北", p: [-213.5, 0, -714.0], yaw: 0, pitch: 0.18 },
    { n: "中正殿", sub: "昭福门内 · 望宝华殿", p: [-206.0, 0, -763.0], yaw: 0.1, pitch: 0.14 },
  ],
});
INNER.push({
  id: "b_neiwu", name: "内务府 · 造办处", stage: "s6", zone: "neiwu", box: [-316, -549, -156, -296],
  src: "ledger-397 无坐标；按平面图 2 / 3：造办处在慈宁宫花园以东、慈宁门以南，内务府在慈宁宫花园以南、武英殿以北，位置、院墙、房屋全部估计",
  walls: [
    [-216.0, -470.0, -160.0, -470.0, 6.0, [[-188.0, 5.2]]], [-216.0, -470.0, -216.0, -545.0, 6.0, []],
    [-160.0, -470.0, -160.0, -545.0, 6.0, []], [-216.0, -545.0, -160.0, -545.0, 6.0, []],
    [-250.0, -300.0, -170.0, -300.0, 6.5, [[-210.0, 5.2]]], [-250.0, -300.0, -250.0, -405.0, 6.5, [[-318.0, 5.2]]],
    [-170.0, -300.0, -170.0, -405.0, 6.5, []], [-250.0, -405.0, -170.0, -405.0, 6.5, []],
    [-188.0, -480.0, -188.0, -545.0, 5.5, [[-507.0, 5.2], [-532.0, 5.2]]], [-216.0, -524.0, -160.0, -524.0, 5.5, [[-203.0, 5.2], [-173.0, 5.2]]],
    [-312.0, -300.0, -312.0, -405.0, 6.5, []], [-312.0, -300.0, -250.0, -300.0, 6.5, []], [-312.0, -405.0, -250.0, -405.0, 6.5, []],
  ],
  gates: [{ name: "造办处门（估计）", kind: "wall", at: [-188.0, -470.0], rot: 0 }, { name: "内务府门（估计）", kind: "wall", at: [-210.0, -300.0], rot: 0 }, { name: "内务府西院门（估计）", kind: "wall", at: [-250.0, -318.0], rot: R.east }],
  halls: [
    // 平面图: 造办处多小院纵列 (西列四房+东纵排+东北/东南院房, 隔墙分院)
    hp("造办处西列南房（估计）", -203.0, -486.0, 16.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("造办处西列中南房（估计）", -203.0, -500.0, 16.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("造办处西列中北房（估计）", -203.0, -514.0, 16.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("造办处西北院房（估计）", -203.0, -532.0, 16.0, 8.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("造办处东纵排（估计）", -173.0, -507.0, 28.0, 6.0, { simple: true, rot: R.west, roof: "yingshan", n: 7 }),
    hp("造办处东北院房（估计）", -173.0, -532.0, 18.0, 8.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("造办处东南房（估计）", -173.0, -486.0, 18.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("内务府大堂（估计）", -210.0, -338.0, 20.0, 10.0, { simple: true, roof: "yingshan", n: 5 }),
    hp("内务府后排（估计）", -210.0, -378.0, 40.0, 7.0, { simple: true, roof: "yingshan", n: 9 }),
    hp("内务府西排（估计）", -241.0, -350.0, 30.0, 6.0, { simple: true, rot: Math.PI / 2, roof: "yingshan", n: 7 }),
    hp("内务府东排（估计）", -179.0, -350.0, 30.0, 6.0, { simple: true, rot: -Math.PI / 2, roof: "yingshan", n: 7 }),
    hp("内务府南西房（估计）", -232.0, -316.0, 16.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("内务府南东房（估计）", -188.0, -316.0, 16.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("内务府北西房（估计）", -232.0, -394.0, 16.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("内务府北东房（估计）", -188.0, -394.0, 16.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("内务府西院长排南（估计）", -282.0, -380.0, 40.0, 7.0, { simple: true, roof: "yingshan", n: 9 }),
    hp("内务府西院长排北（估计）", -282.0, -396.0, 40.0, 7.0, { simple: true, roof: "yingshan", n: 9 }),
    hp("内务府西院纵排（估计）", -302.0, -348.0, 28.0, 6.0, { simple: true, rot: R.east, roof: "yingshan", n: 7 }),
    hp("内务府西院南厅（估计）", -282.0, -316.0, 18.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
  ],
  tp: [
    { n: "造办处", sub: "门内 · 望北", p: [-188.0, 0, -475.0], yaw: 0, pitch: 0.1 },
    { n: "内务府", sub: "门内 · 望大堂", p: [-210.0, 0, -306.0], yaw: 0, pitch: 0.12 },
  ],
});
INNER.push({
  id: "b_yushan", name: "御茶膳房 · 御药房 · 太医院", stage: "s6", zone: "nansan", box: [192, -516, 360, -420],
  src: "ledger-397 无坐标；平面图 1「御膳房」/ 平面图 2「御茶膳房」同在箭亭与南三所之间（视为同一组，估计）；平面图 2「御药房」「太医院」在南三所以东近宫城东墙；《内务府册》御药库东向前后三重共房三十六楹，游戏两排值房为简化估计，2026-12-28 面阔进深放大至18×8.5",
  walls: [
    [196.0, -428.0, 228.0, -428.0, 6.0, []], [196.0, -428.0, 196.0, -512.0, 6.0, []],
    [228.0, -428.0, 228.0, -512.0, 6.0, [[-438.0, 5.2]]], [196.0, -512.0, 228.0, -512.0, 6.0, []],
  ],
  gates: [{ name: "御茶膳房门（估计）", kind: "wall", at: [228.0, -438.0], rot: R.east }], // 内务府册: 门东向
  halls: [
    hp("御茶膳房西排（御膳房，估计）", 200.0, -475.0, 60.0, 7.0, { simple: true, rot: Math.PI / 2, roof: "yingshan", n: 13 }),
    hp("御茶膳房东排（估计）", 224.0, -475.0, 60.0, 7.0, { simple: true, rot: -Math.PI / 2, roof: "yingshan", n: 13 }),
    hp("御茶膳房南排（估计）", 206.0, -435.0, 20.0, 7.0, { simple: true, rot: Math.PI, roof: "yingshan", n: 5 }),
    hp("御药房（估计）", 352.5, -490.0, 26.0, 8.5, { simple: true, rot: -Math.PI / 2, roof: "yingshan", n: 5 }),
    hp("太医院值房（估计）", 352.5, -458.0, 26.0, 8.5, { simple: true, rot: -Math.PI / 2, roof: "yingshan", n: 5 }),
  ],
  tp: [
    { n: "御茶膳房", sub: "东门内 · 望西", p: [231.0, 0, -438.0], yaw: 1.5708, pitch: 0.08 },
    { n: "御药房 · 太医院", sub: "南三所东 · 望东", p: [340.0, 0, -472.0], yaw: -1.4, pitch: 0.06 },
  ],
});
INNER.push({
  id: "b_neige", name: "内阁", stage: "s6", zone: "wenhua", box: [136, -114, 268, -30],
  src: "ledger-397 内阁大堂（太和门东庑外东南内阁院落，三间南向硬山黄瓦大堂及前垂花门），无坐标；位置按平面图 2 在文华门以南、午门以东（估计）",
  walls: [
    [140.0, -50.0, 180.0, -50.0, 6.0, [[160.0, 5.2]]], [140.0, -50.0, 140.0, -110.0, 6.0, []],
    [180.0, -50.0, 180.0, -110.0, 6.0, []], [140.0, -110.0, 180.0, -110.0, 6.0, []],
    [188.0, -38.0, 262.0, -38.0, 6.0, []], [188.0, -38.0, 188.0, -108.0, 6.0, [[-72.0, 5.2]]],
    [262.0, -38.0, 262.0, -108.0, 6.0, []], [188.0, -108.0, 262.0, -108.0, 6.0, []],
  ],
  gates: [{ name: "内阁门（估计）", kind: "wall", at: [160.0, -50.0], rot: 0 }, { name: "内阁大库门（估计）", kind: "wall", at: [188.0, -72.0], rot: R.west }],
  halls: [
    hp("内阁大堂", 160.0, -90.0, 16.0, 10.0, { simple: true, roof: "yingshan", n: 3, note: "三间硬山；正殿，kit 写实无硬山，按标准材质" }),
    hp("内阁东厢（估计）", 173.5, -78.0, 12.0, 6.0, { simple: true, rot: -Math.PI / 2, roof: "yingshan", n: 3 }),
    hp("内阁西厢（估计）", 146.5, -78.0, 12.0, 6.0, { simple: true, rot: Math.PI / 2, roof: "yingshan", n: 3 }),
    hp("满本堂（估计）", 146.5, -60.0, 12.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("汉本堂（估计）", 173.5, -60.0, 12.0, 6.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("红本库（估计）", 208.0, -96.0, 30.0, 12.0, { simple: true, rot: Math.PI, roof: "yingshan", n: 5, storeys: 2, note: "内阁大库西库, 上下两层" }),
    hp("实录库（估计）", 242.0, -96.0, 30.0, 12.0, { simple: true, rot: Math.PI, roof: "yingshan", n: 5, storeys: 2, note: "内阁大库东库, 上下两层" }),
    hp("户部内库（估计）", 225.0, -52.0, 64.0, 10.0, { simple: true, rot: Math.PI, roof: "yingshan", n: 11 }),
  ],
  tp: [{ n: "内阁大堂", sub: "内阁门内 · 望大堂", p: [160.0, 0, -54.0], yaw: 0, pitch: 0.1 }],
});


// ---------------------------------------------------------------------------------------------------- 第七轮 平面图剩余 5 处
INNER.push({
  id: "b_qianqing_xiao", name: "弘德殿 · 昭仁殿 · 坤宁宫东西暖殿", stage: "s7", zone: "axis", box: [-46, -806, 46, -706],
  src: "ledger-397 弘德殿（乾清宫西小院，三间单檐歇山、前抱厦）、昭仁殿（乾清宫东小院，同形制）无坐标；坤宁宫东西暖阁（平面图 2 标「西暖阁 / 东暖阁」）无台账项；位置按平面图 2 在乾清宫、坤宁宫两侧类推（估计）",
  walls: [], gates: [],
  halls: [
    hp("弘德殿", -37.5, -716.0, 13.0, 9.0, { kit: "hongdedian", n: 3, roof: "xieshan", look: true, note: "乾清宫西小院正殿；位置与尺寸估计，前抱厦未做" }),
    hp("昭仁殿", 37.5, -716.0, 13.0, 9.0, { kit: "zhaorendian", n: 3, roof: "xieshan", look: true, note: "乾清宫东小院正殿；位置与尺寸估计，前抱厦、后藏书室未做" }),
    hp("坤宁宫西暖殿（估计）", -31.0, -800.0, 9.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
    hp("坤宁宫东暖殿（估计）", 31.0, -800.0, 9.0, 7.0, { simple: true, roof: "yingshan", n: 3 }),
  ],
  tp: [{ n: "昭仁殿", sub: "乾清宫东侧 · 望昭仁殿", p: [37.5, 0, -700.0], yaw: 0, pitch: 0.14 }, { n: "弘德殿", sub: "乾清宫西侧 · 望弘德殿", p: [-37.5, 0, -700.0], yaw: 0, pitch: 0.14 }],
});
INNER.push({
  id: "b_xuanqiong", name: "玄穹宝殿", stage: "s7", zone: "east", box: [174, -870, 218, -800],
  src: "无台账项；平面图 2 标在景阳宫以东、东筒子以西；院落、殿宇尺寸全部估计",
  walls: [
    [178.0, -805.0, 214.0, -805.0, 6.0, [[196.0, 5.2]]], [178.0, -805.0, 178.0, -866.0, 6.0, []],
    [214.0, -805.0, 214.0, -866.0, 6.0, []], [178.0, -866.0, 214.0, -866.0, 6.0, []],
  ],
  gates: [{ name: "玄穹门（估计）", kind: "wall", at: [196.0, -805.0], rot: 0 }],
  halls: [
    hp("玄穹宝殿", 196.0, -840.0, 20.0, 12.0, { kit: "xuanqiongbaodian", n: 5, roof: "xieshan", look: true, note: "位置与尺寸估计" }),
    hp("玄穹宝殿东配殿（估计）", 207.5, -820.0, 10.0, 7.5, { simple: true, rot: -Math.PI / 2, roof: "yingshan", n: 3 }),
    hp("玄穹宝殿西配殿（估计）", 184.5, -820.0, 10.0, 7.5, { simple: true, rot: Math.PI / 2, roof: "yingshan", n: 3 }),
    hp("玄穹宝殿南排西房（估计）", 186.5, -809.5, 13.0, 5.0, { simple: true, rot: R.north, roof: "yingshan", n: 3 }),
    hp("玄穹宝殿南排东房（估计）", 205.5, -809.5, 13.0, 5.0, { simple: true, rot: R.north, roof: "yingshan", n: 3 }),
    hp("玄穹宝殿北排房（估计）", 196.0, -858.0, 24.0, 7.0, { simple: true, roof: "yingshan", n: 7 }),
  ],
  tp: [{ n: "玄穹宝殿", sub: "门内 · 望正殿", p: [196.0, 0, -810.0], yaw: 0, pitch: 0.14 }],
});
INNER.push({
  id: "b_nanku", name: "南库", stage: "s7", zone: "outer_e", box: [280, -104, 372, -24],
  src: "无台账项；平面图 2 标在东华门以南、东南角楼内侧；按库房长排示意（估计）",
  walls: [], gates: [],
  halls: [hp("南库（估计）", 312.0, -30.5, 56.0, 8.0, { simple: true, rot: Math.PI, roof: "yingshan", n: 10, storeys: 2, note: "銮驾库南侧大库十间, 内设两层, 背贴南墙" }),
    hp("南库东排（估计）", 363.0, -82.0, 30.0, 8.0, { simple: true, rot: R.west, roof: "yingshan", n: 5, storeys: 2, note: "东侧大库五间, 贴东墙" }),
    hp("南库随门房（估计）", 312.0, -58.0, 36.0, 7.0, { simple: true, roof: "yingshan", n: 7 })],
  tp: [{ n: "南库", sub: "东华门内南 · 望南库", p: [312.0, 0, -52.0], yaw: Math.PI, pitch: 0.08 }],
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
