  // ======================================================================================================================
  // building parameter objects. Every figure: source or "est." (estimate) — full table in codehalls/NOTES.md
  KIT.SPECS = {
    tirenge: { type: "ge", key: "tirenge", name: "体仁阁", plaque: "pb_tirenge.jpg", page: { x: 108, y: 0, z: -298.7, rot: -Math.PI / 2 } },
    // 弘义阁: the west twin (体仁阁 was rebuilt in 1783 to 弘义阁's form; the survey is of 弘义阁), facing east; x from the
    // Hunyuan instance's footprint (−126.75 … −89.0, mirror of 体仁阁's 89.25 … 127.0)
    hongyige: { type: "ge", key: "hongyige", name: "弘义阁", plaque: "pb_hongyige.jpg", page: { x: -107.75, y: 0, z: -298.7, rot: Math.PI / 2 } },
    taihedian: {
      type: "hall", key: "taihedian", name: "太和殿", plaque: "pb_taihedian.jpg", page: { x: 0, y: 8.13, z: -406.65, rot: 0 },
      // 柱根 实测: 明间 8.47, 次间 5.55 (四次间 5.56), 梢间 3.62 → 60.13; 进深 11.18 / 7.465 / 3.62 → 33.35 (360kuai summary of the
      // 太和殿 survey; 《太和殿纪事》 26.35 / 17.3 / 11.1 尺 agree)
      bays: [3.62, 5.56, 5.55, 5.55, 5.55, 8.47, 5.55, 5.55, 5.55, 5.56, 3.62], rows: [3.62, 7.465, 11.18, 7.465, 3.62],
      taiming: { hx: 32.0, hz: 18.605, h: 0.96 },          // 台基 64.00 × 37.21 × 0.96 m露明 (周乾, 实测)
      DK: 0.09,                                           // 斗口 0.09 m (周乾)
      colH: 7.36, colD: 0.78, jinH: 12.64, jinD: 1.06,    // 檐柱 二丈三尺 (纪事), 径 0.78; 金柱 三丈九尺五寸 = 12.64, 径 1.06 (周乾)
      double: true,
      lowerSet: { tiers: ["q", "a", "a"] },               // 下檐 单翘重昂七踩 (溜金)
      upperSet: { tiers: ["q", "a", "a", "a"] },          // 上檐 单翘三昂九踩
      beam: { da: 0.80, dian: 0.30, xiao: 0.64, depth: 0.55 },   // 大额枋 高二尺五寸, 小额枋 高二尺 (纪事); 垫板 est.
      // 上檐 measured 步架 3.205 / 2.15 / 2.10 / 1.885 / 1.85 / 1.87 m, 举高 1.54 / 1.23 / 1.45 / 1.35 / 1.64 / 1.95 m; 推山 10 % est.
      roof: { type: "wudian", steps: [3.205, 2.15, 2.10, 1.885, 1.85, 1.87], ju: [0.480, 0.572, 0.690, 0.716, 0.886, 1.043], tuishan: 0.9, qiao: 1.0 },
      lowerJu: 0.5,                                       // 下檐 五举 (est.)
      beasts: 10, wenH: 3.40,                             // 10 走兽 incl. 行什; 大吻 3.40 m (dpm)
      ridgeScale: 1.7, hipScale: 1.35, tile: { r: 0.10, pitch: 0.42, segs: 3, len: 0.80 },   // 二样瓦 (纪事); tile size est.
      rafterD: 0.135, rafterP: 0.30,
      frontCols: "jin", front: ["door", "door", "door", "door", "door", "door", "door", "door", "door"],   // 菱花隔扇 all 9 金柱 bays (photo)
      leaves: 4, mo: 5, bayTop: 6.4,
      backWall: true, sideWall: true, closeLangEnds: true, wallT: 1.45, xiajian: 1.2,   // 山面 / 后檐墙 1.45 m (周乾)
      rearDoors: [4, 5, 6],                               // est.
      enter: true, innerCols: true,                       // patch20: doors open, walkable interior (16 inner 金柱: 72 columns in all)
      stairs: [{ side: "S", c: 0, w: 6.0, yulu: 2.4 }, { side: "S", c: -7.01, w: 3.6 }, { side: "S", c: 7.01, w: 3.6 }, { side: "N", c: 0, w: 5.0 }],   // est.
      plaqueAt: { y: 13.25, z: 13.62, w: 1.85, h: 2.8, tilt: 0.14 }, queti: [1.5, 0.62], nearDist: 190,
    },
    zhonghedian: {
      type: "hall", key: "zhonghedian", name: "中和殿", plaque: "pb_zhonghedian.jpg", page: { x: 0, y: 8.13, z: -464.55, rot: 0 },
      // 连廊五间 宽六丈五尺七寸 (21.02 m) 四面俱同 (清世祖实录); split 廊 3.06 / 次间 4.70 / 明间 5.50 est.
      bays: [3.06, 4.70, 5.50, 4.70, 3.06], rows: [3.06, 4.70, 5.50, 4.70, 3.06],
      taiming: { hx: 12.075, hz: 12.075, h: 1.41 },        // 台明 24.15 m square (secondary sources, ≈ dpm 580 m²); height est.
      DK: 0.08, colH: 5.5, colD: 0.62, jinD: 0.62,         // est. (photo proportions, overall 19 m)
      double: false, lowerSet: { tiers: ["q", "a"] },      // 单翘单昂五踩 est.
      beam: { da: 0.62, dian: 0.24, xiao: 0.50, depth: 0.46 },
      roof: { type: "cuanjian", steps: [2.70, 2.60, 2.60, 2.61], ju: [0.5, 0.65, 0.8, 1.0] },   // est.
      beasts: 7, ridgeScale: 1.1, hipScale: 1.05, splitDx: 2.4, tile: { r: 0.085, pitch: 0.36, segs: 3, len: 0.70 }, rafterD: 0.12, rafterP: 0.27,
      coreFront: true, frontCols: "jin", front: ["door", "door", "door"],     // 正面 三交六椀槅扇门 12 扇 (dpm)
      leaves: 4, mo: 4, enter: true,                       // patch20: doors open, walkable interior
      sides: [   // 东 / 北 / 西: 明间 槅扇门 4 扇, 次间 青砖槛墙 + 琐窗 (dpm)
        { cols: [[7.45, 7.45], [7.45, 2.75], [7.45, -2.75], [7.45, -7.45]], bays: ["window", "door", "window"], kanqiang: 1.0, upper: true },
        { cols: [[7.45, -7.45], [2.75, -7.45], [-2.75, -7.45], [-7.45, -7.45]], bays: ["window", "door", "window"], kanqiang: 1.0, upper: true },
        { cols: [[-7.45, -7.45], [-7.45, -2.75], [-7.45, 2.75], [-7.45, 7.45]], bays: ["window", "door", "window"], kanqiang: 1.0, upper: true },
      ],
      stairs: [{ side: "S", c: 0, w: 5.0, yulu: 2.0 }, { side: "S", c: -7.4, w: 3.0 }, { side: "S", c: 7.4, w: 3.0 },
               { side: "N", c: 0, w: 5.0, yulu: 2.0 }, { side: "N", c: -7.4, w: 3.0 }, { side: "N", c: 7.4, w: 3.0 },
               { side: "E", c: 0, w: 4.0 }, { side: "W", c: 0, w: 4.0 }],   // 南北各三出 东西各一出, 御路 (dpm); widths est.
      plaqueAt: { y: 7.55, z: 11.0, w: 1.15, h: 1.65, tilt: 0.25 }, queti: [1.1, 0.45], baoding: 1.0, nearDist: 140,
    },
    baohedian: {
      type: "hall", key: "baohedian", name: "保和殿", plaque: "pb_baohedian.jpg", page: { x: 0, y: 8.13, z: -529.35, rot: 0 },
      // 连廊九间 长十四丈一尺 宽六丈六尺 (45.12 × 21.12 m, 清世祖实录); bay split est. (廊 3.36, 明间 6.40, others 5.333)
      bays: [3.36, 5.333, 5.333, 5.334, 6.40, 5.334, 5.333, 5.333, 3.36], rows: [3.36, 4.80, 4.80, 4.80, 3.36],
      taiming: { hx: 24.84, hz: 12.485, h: 1.31 },         // 台明 49.68 × 24.97 m (= dpm 1240 m²); height est.
      DK: 0.08, colH: 7.2, colD: 0.66, jinH: 11.5, jinD: 0.8,   // est., heights fitted to 29.5 m (庭院地平 → 屋脊, dpm)
      double: true,
      lowerSet: { tiers: ["a", "a"] },                    // 下檐 重昂五踩 (dpm)
      upperSet: { tiers: ["q", "a", "a"] },               // 上檐 单翘重昂七踩 (dpm)
      beam: { da: 0.70, dian: 0.27, xiao: 0.56, depth: 0.50 },
      roof: { type: "xieshan", steps: [2.0, 1.8, 1.7, 1.7], ju: [0.55, 0.7, 0.85, 1.1], shoushan: 0.6 },   // 收山 一檩径 est.
      lowerJu: 0.5, beasts: 9, wenH: 2.9,                 // 上下檐角 9 小兽 (dpm); 吻 est.
      ridgeScale: 1.35, hipScale: 1.15, tile: { r: 0.09, pitch: 0.38, segs: 3, len: 0.74 }, rafterD: 0.12, rafterP: 0.28,
      frontCols: "jin", front: ["window", "window", "door", "door", "door", "window", "window"], leaves: 4, mo: 5, bayTop: 6.2,   // est.
      backWall: true, sideWall: true, closeLangEnds: true, wallT: 1.2, xiajian: 1.1, rearDoors: [3, 4, 5],
      enter: true,                                        // patch20: doors open, walkable interior (减柱造 interior not modelled)
      stairs: [{ side: "S", c: 0, w: 6.0, yulu: 2.6 }, { side: "S", c: -11.5, w: 3.4 }, { side: "S", c: 11.5, w: 3.4 }, { side: "N", c: 0, w: 6.0 }],   // est.
      plaqueAt: { y: 12.35, z: 7.75, w: 1.7, h: 2.5, tilt: 0.14 }, queti: [1.3, 0.55], nearDist: 170,
    },
  };
