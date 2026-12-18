// 殿内陈设 (2026-12-17 v2d). Hall-local coordinates (x east, z south = front, y from the 台明 floor). Every size here is an estimate
// unless marked; positions follow the 中轴 symmetry and the published layout descriptions (宝座 on the 中轴 near the back, 屏风 behind,
// 藻井 over the 宝座 in 太和殿). No measured interior drawing was used.
export const INTERIORS = {
  taihedian: {
    ceil: 11.9,                       // 天花 height above the floor (est., under the 金柱 tops 12.64)
    zaojing: { x: 0, z: -9.3, r: 3.0, depth: 2.6 },   // 藻井 over the 宝座 (est. size)
    dais: { z: -8.9, w: 7.2, d: 6.4, h: 1.6, steps: 7, stairW: 2.4, side: true },   // 地平床 / 须弥座 with 七级 front steps (est.)
    throne: { w: 1.9, d: 1.2, h: 1.7 }, screen: { panels: 7, w: 8.4, h: 4.0, t: 0.25 },
    gilt: [[-4.235, 5.59], [4.235, 5.59], [-4.235, -5.59], [4.235, -5.59], [-4.235, -13.055], [4.235, -13.055]],   // 沥粉贴金蟠龙柱 ×6 (positions est.)
    cols: [],                         // kit innerCols already draws the 金柱 grid
    decor: [["crane", -2.9, -6.6, true], ["crane", 2.9, -6.6, true], ["censer", -2.0, -7.2, true], ["censer", 2.0, -7.2, true],
            ["censer", -6.6, -3.5], ["censer", 6.6, -3.5], ["crane", -6.6, -1.0], ["crane", 6.6, -1.0]],
    tp: 10.6,
  },
  zhonghedian: {
    ceil: 6.6,
    dais: { z: -4.4, w: 4.6, d: 3.2, h: 0.65, steps: 3, stairW: 1.8 },
    throne: { w: 1.5, d: 1.0, h: 1.4 }, screen: { panels: 5, w: 4.2, h: 2.8, t: 0.2 },
    gilt: [],
    cols: [[-2.75, 2.75], [2.75, 2.75], [-2.75, -2.75], [2.75, -2.75]],   // 内金柱 ×4 (est.; the 中和殿 柱网 was not checked)
    decor: [["censer", -2.0, -2.0], ["censer", 2.0, -2.0]],
    tp: 5.8,
  },
  baohedian: {
    ceil: 10.9,
    dais: { z: -5.2, w: 7.2, d: 4.2, h: 1.2, steps: 5, stairW: 2.2, side: true },
    throne: { w: 1.8, d: 1.1, h: 1.6 }, screen: { panels: 7, w: 6.6, h: 3.4, t: 0.22 },
    gilt: [],
    cols: [[-8.534, -2.4], [8.534, -2.4], [-13.867, -2.4], [13.867, -2.4], [-19.2, -2.4], [19.2, -2.4],
           [-13.867, 2.4], [13.867, 2.4], [-19.2, 2.4], [19.2, 2.4]],   // 减柱造: front 金柱 removed in the middle five bays (est.)
    decor: [["crane", -3.0, -2.6], ["crane", 3.0, -2.6], ["censer", -5.0, -2.4], ["censer", 5.0, -2.4]],
    tp: 5.6,
  },
  // ---- 后三宫 + 钦安殿 (stage 3)
  qianqinggong: {   // 宝座 on the 明间 at the back, 屏风 behind, 「正大光明」匾 above (position est.)
    ceil: 9.6,
    dais: { z: -4.6, w: 5.6, d: 3.6, h: 1.0, steps: 5, stairW: 2.0, side: true },
    throne: { w: 1.7, d: 1.1, h: 1.6 }, screen: { panels: 5, w: 5.2, h: 3.2, t: 0.22 },
    plaque: { text: "正大光明", w: 4.4, h: 1.4, y: 7.9, z: -6.2 },
    cols: [[-7.7, -2.6], [7.7, -2.6], [-12.3, -2.6], [12.3, -2.6], [-7.7, 2.6], [7.7, 2.6], [-12.3, 2.6], [12.3, 2.6]],
    decor: [["crane", -2.4, -2.0], ["crane", 2.4, -2.0], ["censer", -4.0, -1.6], ["censer", 4.0, -1.6]],
    tp: 5.6,
  },
  jiaotaidian: {   // 宝座 + 屏风 at the back centre, 宝玺 cases either side, 铜壶滴漏 (east) / 大自鸣钟 (west), 藻井 (positions est.)
    ceil: 6.2, zaojing: { x: 0, z: -1.2, r: 1.8, depth: 1.6 },
    dais: { z: -3.6, w: 3.4, d: 2.2, h: 0.5, steps: 2, stairW: 1.6 },
    throne: { w: 1.4, d: 0.9, h: 1.4 }, screen: { panels: 3, w: 3.2, h: 2.6, t: 0.2 },
    cols: [[-2.7, 2.7], [2.7, 2.7], [-2.7, -2.7], [2.7, -2.7]],
    objs: [["cases", -2.2, -4.7], ["cases", 2.2, -4.7], ["clepsydra", 4.3, 0.6], ["clock", -4.4, 0.6]],
    tp: 4.6,
  },
  kunninggong: {   // 隔断: 东暖阁 (x 7.7…) with the 喜床 炕; west room (x …−3.1) with 万字炕 along the N / W / S walls (simplified, est.)
    ceil: 9.0,
    partitions: [{ x: 7.7, door: [-0.8, 0.8], h: 3.6 }, { x: -3.1, door: [-1.0, 1.0], h: 3.6 }],
    kang: [[-16.4, -4.9, -3.4, -3.1], [-16.4, 3.1, -3.4, 4.9], [-16.4, -3.1, -14.6, 3.1], [8.0, -4.9, 16.4, -2.9]],
    tp: 4.2,
  },
  qinandian: {   // 神台: 玄天上帝 seated figure in a 神龛 on a 须弥座 altar, 供桌 with 五供 (simplified, est.)
    ceil: 7.2,
    altar: { z: -2.2, w: 4.6, d: 1.6, h: 1.0, nh: 2.8 },
    cols: [],
    tp: 2.4,
  },
};
