// v2 slice 1 (午门 → 保和殿): every building of the slice, one record each, feeding the kit (GGKit.SPECS) and the site builders.
// Page frame: metres, +X east, +Y up, −Z north (the axis is x = 0). pos = [x, y, z] of the building's own origin (kit: column-grid
// centre on the 台明 base; rows: run ends); rot: kit local front (+Z) → page (0 = faces south, π = north, +π/2 = east, −π/2 = west).
// src: where the position / size comes from. "page" = our earlier measured / OSM-fitted page coordinates (Hunyuan scene layout,
// 2026-11-26 … 12-01); "survey" = published measured figure; "est" = our estimate. ledger = the MIT forbidden-city-3d ledger item
// converted to page coordinates (x' = −x, z' = −406.65 − z) for the cross-check (it is model-fit, not survey).
export const LEDGER_TO_PAGE = (x, z) => [-x, -406.65 - z];

// ------------------------------------------------------------------------------------------------ new kit specs (halls / gates)
// Same parameter schema as GGKit.SPECS (p19 kit) plus the v2 patches: doorRow (door line on a 中柱 row), solidDoor (实榻门), no plaque.
const base = { type: "hall", DK: 0.08, beam: { da: 0.62, dian: 0.24, xiao: 0.5, depth: 0.46 }, tile: { r: 0.085, pitch: 0.36, segs: 3, len: 0.7 },
  rafterD: 0.12, rafterP: 0.27, ridgeScale: 1.1, hipScale: 1.0, leaves: 4, mo: 5, stairs: [] };
const S = (o) => Object.assign({}, base, o);
export const V2_SPECS = {
  // 午门正楼: 面阔九间 60.05 m, 进深五间 25.00 m, 重檐庑殿 (dpm 236454); 台基 61.97 × 27.97 m (user 2026-11-26); 通高 37.95 m from the
  // ground (dpm) → ridge fitted; bay split, 斗口, column heights est.
  wumen_zhenglou: S({ key: "wumen_zhenglou", name: "午门正楼", page: { x: 0, y: 12, z: -19, rot: 0 },
    bays: [4.3, 7.16, 7.16, 7.17, 8.47, 7.17, 7.16, 7.16, 4.3], rows: [4.3, 5.47, 5.46, 5.47, 4.3],
    taiming: { hx: 30.985, hz: 13.985, h: 1.3 }, DK: 0.085, colH: 7.2, colD: 0.7, jinH: 13.4, jinD: 0.85, double: true,
    lowerSet: { tiers: ["q", "a"] }, upperSet: { tiers: ["q", "a", "a"] }, beam: { da: 0.72, dian: 0.27, xiao: 0.58, depth: 0.52 },
    roof: { type: "wudian", steps: [2.2, 1.6, 1.5, 1.45, 1.45], ju: [0.5, 0.6, 0.72, 0.85, 1.0], tuishan: 0.9, qiao: 1.0 }, lowerJu: 0.5,
    beasts: 9, wenH: 3.0, ridgeScale: 1.45, hipScale: 1.2, tile: { r: 0.095, pitch: 0.4, segs: 3, len: 0.76 }, rafterD: 0.13, rafterP: 0.29,
    frontCols: "jin", front: ["window", "window", "door", "door", "door", "window", "window"], bayTop: 6.0,
    backWall: true, sideWall: true, closeLangEnds: true, wallT: 1.2, xiajian: 1.1,
    stairs: [{ side: "S", c: 0, w: 6 }, { side: "N", c: 0, w: 6 }], nearDist: 120 }),
  // 午门 方亭 (阙亭) ×4: 五开间重檐方亭, 重檐四角攒尖 (北京日报 2022-07-19; dpm "廊庑两端建有重檐攒尖顶的方亭"); 16 m square, est.
  wumen_fangting: S({ key: "wumen_fangting", name: "午门方亭", page: { x: 0, y: 12, z: 0, rot: 0 },
    bays: [2.4, 3.6, 4.0, 3.6, 2.4], rows: [2.4, 3.6, 4.0, 3.6, 2.4], taiming: { hx: 8.6, hz: 8.6, h: 0.6 },
    colH: 4.6, colD: 0.52, jinH: 10.5, jinD: 0.6, double: true, lowerSet: { tiers: ["a"] }, upperSet: { tiers: ["a", "a"] },
    roof: { type: "cuanjian", steps: [1.6, 1.4, 1.3, 1.3], ju: [0.5, 0.7, 0.9, 1.15] }, lowerJu: 0.5, beasts: 7, splitDx: 1.6, baoding: 0.7,
    frontCols: "jin", front: ["window", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 0.9, nearDist: 90 }),
  // 午门 雁翅楼 ×2: 两翼各 13 间 廊庑 (dpm), 庑殿顶 (thepaper 2019 "东西各一庑殿顶的庑房"); length between the 方亭, depth est.
  wumen_yanchi: S({ key: "wumen_yanchi", name: "雁翅楼", page: { x: 0, y: 12, z: 0, rot: 0 },
    bays: [5.18, 5.18, 5.18, 5.18, 5.18, 5.18, 5.18, 5.18, 5.18, 5.18, 5.18, 5.18, 5.18], rows: [2.0, 5.0],
    taiming: { hx: 34.6, hz: 4.3, h: 0.45 }, colH: 4.2, colD: 0.42, lowerSet: { tiers: ["a"] }, beam: { da: 0.5, dian: 0.2, xiao: 0.4, depth: 0.38 },
    roof: { type: "wudian", steps: [1.3, 1.1, 1.1], ju: [0.5, 0.65, 0.85], tuishan: 0.9 }, beasts: 5, wenH: 1.6,
    frontCols: "jin", front: new Array(11).fill("window"), backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.8, xiajian: 0.9, nearDist: 80 }),
  // 太和门: 面阔九间 进深四间 重檐歇山 (dpm 总说 / 北京中轴线遗产保护中心); 须弥座 58.8 × 30.4 × 3.44 m and 通高 23.80 m (secondary, ±1–3 m,
  // as in the library notes); column grid fitted to the page footprint (eaves x ±23.9, z ±11.7), est. 实榻门 on the 中柱 line, middle 3 bays.
  taihemen: S({ key: "taihemen", name: "太和门", page: { x: 0, y: 3.14, z: -193.0, rot: 0 },
    bays: [3.9, 5.0, 5.0, 5.2, 6.1, 5.2, 5.0, 5.0, 3.9], rows: [4.0, 5.5, 5.5, 4.0], taiming: { hx: 23.4, hz: 10.9, h: 0.3 },
    DK: 0.08, colH: 6.6, colD: 0.66, jinH: 11.6, jinD: 0.76, double: true, lowerSet: { tiers: ["a", "a"] }, upperSet: { tiers: ["q", "a", "a"] },
    beam: { da: 0.66, dian: 0.25, xiao: 0.52, depth: 0.48 },
    roof: { type: "xieshan", steps: [1.8, 1.7, 1.75], ju: [0.55, 0.75, 1.0], shoushan: 0.6 }, lowerJu: 0.5, beasts: 7, wenH: 2.4,
    ridgeScale: 1.25, hipScale: 1.1, doorRow: 2, solidDoor: true, leaves: 2,
    front: ["wall", "wall", "wall", "door", "door", "door", "wall", "wall", "wall"], sideWall: true, closeLangEnds: true, wallT: 1.0, xiajian: 1.1, bayTop: 5.2,
    enter: true, nearDist: 110 }),
  // 贞度门 / 昭德门: 单檐歇山 (lroog 2019 "昭德门，贞度门…都是单檐歇山"); five bays, door in the 明间 (page: 2 leaves per wall sheet), sizes est.
  zhendumen: S({ key: "zhendumen", name: "贞度门", page: { x: 0, y: 2.62, z: 0, rot: 0 },
    bays: [3.4, 3.8, 4.4, 3.8, 3.4], rows: [2.8, 2.8, 2.8, 2.8], taiming: { hx: 10.4, hz: 6.4, h: 0.3 },
    colH: 6.0, colD: 0.5, lowerSet: { tiers: ["a", "a"] }, roof: { type: "xieshan", steps: [1.6, 1.4, 1.6], ju: [0.55, 0.75, 1.0], shoushan: 0.5 },
    beasts: 5, wenH: 1.8, doorRow: 2, solidDoor: true, leaves: 2, front: ["wall", "wall", "door", "wall", "wall"], sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0, bayTop: 5.2,
    enter: true, nearDist: 80 }),
  // 熙和门 / 协和门 (5 bays), 左翼门 / 右翼门 (5 bays): 单檐歇山 est.; doors in the middle three bays (page: centre 4 + sides 2 leaves)
  xihemen: S({ key: "xihemen", name: "熙和门", page: { x: 0, y: 2.62, z: 0, rot: 0 },
    bays: [3.6, 4.4, 5.0, 4.4, 3.6], rows: [2.6, 2.65, 2.65, 2.6], taiming: { hx: 11.6, hz: 6.4, h: 0.3 },
    colH: 4.9, colD: 0.5, lowerSet: { tiers: ["a", "a"] }, roof: { type: "xieshan", steps: [1.4, 1.3, 1.6], ju: [0.55, 0.75, 1.0], shoushan: 0.5 },
    beasts: 5, wenH: 1.8, doorRow: 2, solidDoor: true, leaves: 2, front: ["wall", "door", "door", "door", "wall"], sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0, bayTop: 4.3,
    enter: true, nearDist: 80 }),
  yimen: S({ key: "yimen", name: "翼门", page: { x: 0, y: 1.0, z: 0, rot: 0 },
    bays: [3.4, 4.0, 4.6, 4.0, 3.4], rows: [2.4, 2.4, 2.4, 2.4], taiming: { hx: 10.6, hz: 6.0, h: 0.25 },
    colH: 5.4, colD: 0.48, lowerSet: { tiers: ["a"] }, roof: { type: "xieshan", steps: [1.3, 1.2, 1.4], ju: [0.55, 0.75, 1.0], shoushan: 0.45 },
    beasts: 5, wenH: 1.7, doorRow: 2, solidDoor: true, leaves: 2, front: ["wall", "door", "door", "door", "wall"], sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0, bayTop: 4.0,
    enter: true, nearDist: 80 }),
  // 中左门 / 中右门 / 后左门 / 后右门: five bays, single eave 歇山 est. (page model footprint 23.2 × 12.6 m incl. eaves)
  zhongmen: S({ key: "zhongmen", name: "中左门", page: { x: 0, y: 1.19, z: 0, rot: 0 },
    bays: [3.2, 3.8, 4.4, 3.8, 3.2], rows: [2.3, 2.3, 2.3, 2.3], taiming: { hx: 10.0, hz: 5.6, h: 0.25 },
    colH: 4.4, colD: 0.46, lowerSet: { tiers: ["a"] }, roof: { type: "xieshan", steps: [1.2, 1.2, 1.4], ju: [0.55, 0.75, 1.0], shoushan: 0.45 },
    beasts: 5, wenH: 1.6, doorRow: 2, solidDoor: true, leaves: 2, front: ["wall", "door", "door", "door", "wall"], sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0, bayTop: 3.8,
    enter: true, nearDist: 80 }),
  // 崇楼 ×4: 方形 各面三间 重檐歇山, 上檐五踩双昂, 下檐三踩单昂, 四颗金柱, doors on the two courtyard faces (王藏博 徐怡涛 方遒,
  // dpm PDF u5facb3bab4c56); sizes est. (page footprint 18.7 m incl. eaves, top 19.5 m incl. base)
  chonglou: S({ key: "chonglou", name: "崇楼", page: { x: 0, y: 0, z: 0, rot: 0 },
    bays: [2.8, 5.6, 2.8], rows: [2.8, 5.6, 2.8], taiming: { hx: 7.6, hz: 7.6, h: 0.5 },
    colH: 5.4, colD: 0.5, jinH: 10.5, jinD: 0.6, double: true, lowerSet: { tiers: ["a"] }, upperSet: { tiers: ["a", "a"] },
    roof: { type: "xieshan", steps: [1.4, 1.4], ju: [0.6, 0.95], shoushan: 0.5 }, lowerJu: 0.5, beasts: 5, wenH: 1.8,
    frontCols: "jin", front: ["door"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0, bayTop: 4.2, nearDist: 80 }),
  // ---- 2026-12-17 中轴线北段 (乾清门 → 神武门). Positions: forbidden-city-3d ledger anchors (MIT, model-fit, conf 中) converted to page;
  // 神武门 城台 placed so its north face is 961 m from the 午门 south face (z −1.2). Forms from dpm descriptions; every size below est.
  // 乾清门: 面阔五间 进深三间 单檐歇山 on a 汉白玉须弥座 (dpm 总说); doors in the middle three bays
  qianqingmen: S({ key: "qianqingmen", name: "乾清门", page: { x: 0, y: 1.5, z: 0, rot: 0 },
    bays: [5.0, 6.4, 7.2, 6.4, 5.0], rows: [3.0, 3.0, 3.0, 3.0], taiming: { hx: 17.4, hz: 7.6, h: 0.3 },
    colH: 6.2, colD: 0.6, lowerSet: { tiers: ["a", "a"] }, roof: { type: "xieshan", steps: [1.8, 1.6, 1.8], ju: [0.55, 0.75, 1.0], shoushan: 0.55 },
    beasts: 7, wenH: 2.0, doorRow: 2, solidDoor: true, leaves: 2, front: ["wall", "door", "door", "door", "wall"], sideWall: true, closeLangEnds: true, wallT: 1.0, xiajian: 1.0, bayTop: 5.4,
    enter: true, nearDist: 100 }),
  // 乾清宫: 面阔九间 进深五间 重檐庑殿 (dpm 236472; ledger D2 46 × 25 m used as 台明)
  qianqinggong: S({ key: "qianqinggong", name: "乾清宫", page: { x: 0, y: 2.0, z: 0, rot: 0 },
    bays: [3.6, 4.6, 4.6, 4.6, 6.2, 4.6, 4.6, 4.6, 3.6], rows: [3.4, 4.6, 5.2, 4.6, 3.4], taiming: { hx: 23.0, hz: 12.5, h: 0.4 },
    colH: 6.6, colD: 0.66, jinH: 11.4, jinD: 0.78, double: true, lowerSet: { tiers: ["a", "a"] }, upperSet: { tiers: ["q", "a", "a"] },
    beam: { da: 0.66, dian: 0.25, xiao: 0.52, depth: 0.48 },
    roof: { type: "wudian", steps: [2.0, 1.7, 1.6, 1.5], ju: [0.5, 0.65, 0.8, 1.0], tuishan: 0.9, qiao: 1.0 }, lowerJu: 0.5,
    beasts: 9, wenH: 2.6, ridgeScale: 1.3, hipScale: 1.15, frontCols: "jin", front: ["window", "window", "door", "door", "door", "window", "window"], bayTop: 5.8,
    backWall: true, sideWall: true, closeLangEnds: true, wallT: 1.1, xiajian: 1.1,
    enter: true, stairs: [{ side: "S", c: 0, w: 6.0, yulu: 2.4 }, { side: "N", c: 0, w: 5.0 }], nearDist: 150 }),
  // 交泰殿: 方形 面阔进深各三间 单檐四角攒尖 鎏金宝顶 (dpm)
  jiaotaidian: S({ key: "jiaotaidian", name: "交泰殿", page: { x: 0, y: 2.0, z: 0, rot: 0 },
    bays: [3.4, 5.4, 3.4], rows: [3.4, 5.4, 3.4], taiming: { hx: 9.5, hz: 9.5, h: 0.4 },
    colH: 5.2, colD: 0.56, lowerSet: { tiers: ["q", "a"] },
    roof: { type: "cuanjian", steps: [2.0, 2.0, 2.1], ju: [0.55, 0.8, 1.05] }, beasts: 7, splitDx: 1.8, baoding: 0.9,
    front: ["window", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0,
    enter: true, stairs: [{ side: "S", c: 0, w: 4.0 }, { side: "N", c: 0, w: 4.0 }], nearDist: 110 }),
  // 坤宁宫: 面阔连廊九间 重檐庑殿 (dpm; ledger D4 46 × 20 m used as 台明)
  kunninggong: S({ key: "kunninggong", name: "坤宁宫", page: { x: 0, y: 2.0, z: 0, rot: 0 },
    bays: [3.6, 4.6, 4.6, 4.6, 6.2, 4.6, 4.6, 4.6, 3.6], rows: [2.8, 3.6, 3.6, 3.6, 2.8], taiming: { hx: 23.0, hz: 10.0, h: 0.4 },
    colH: 6.2, colD: 0.62, jinH: 10.6, jinD: 0.72, double: true, lowerSet: { tiers: ["a", "a"] }, upperSet: { tiers: ["a", "a"] },
    roof: { type: "wudian", steps: [1.8, 1.6, 1.5, 1.4], ju: [0.5, 0.65, 0.8, 1.0], tuishan: 0.9 }, lowerJu: 0.5,
    beasts: 9, wenH: 2.4, ridgeScale: 1.25, hipScale: 1.1, frontCols: "jin", front: ["window", "window", "window", "window", "door", "window", "window"], bayTop: 5.4,  // 门在东次间 (真实门位, 2026-12-25 Muse)
    backWall: true, sideWall: true, closeLangEnds: true, wallT: 1.1, xiajian: 1.1,
    enter: true, stairs: [{ side: "S", c: 5.4, w: 4.4 }, { side: "N", c: 0, w: 5.0 }], nearDist: 150 }),
  // 坤宁门: 五间 单檐歇山 est.; doors open (the way into 御花园)
  kunningmen: S({ key: "kunningmen", name: "坤宁门", page: { x: 0, y: 0.6, z: 0, rot: 0 },
    bays: [3.2, 3.8, 4.6, 3.8, 3.2], rows: [2.2, 2.2, 2.2, 2.2], taiming: { hx: 10.0, hz: 5.4, h: 0.25 },
    colH: 4.6, colD: 0.46, lowerSet: { tiers: ["a"] }, roof: { type: "xieshan", steps: [1.2, 1.2, 1.4], ju: [0.55, 0.75, 1.0], shoushan: 0.45 },
    beasts: 5, wenH: 1.6, doorRow: 2, solidDoor: true, leaves: 2, front: ["wall", "door", "door", "door", "wall"], sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0, bayTop: 3.9,
    enter: true, nearDist: 80 }),
  // 钦安殿: 面阔五间 进深三间 重檐盝顶 (dpm); 盝顶 roof part added to the kit 2026-12-17 (flat top + 围脊 + 宝顶; top size est.)
  qinandian: S({ key: "qinandian", name: "钦安殿", page: { x: 0, y: 1.4, z: 0, rot: 0 },
    bays: [2.8, 4.0, 5.0, 4.0, 2.8], rows: [2.8, 3.4, 3.4, 2.8], taiming: { hx: 10.6, hz: 7.1, h: 0.3 },
    colH: 4.8, colD: 0.5, jinH: 8.6, jinD: 0.56, double: true, lowerSet: { tiers: ["a"] }, upperSet: { tiers: ["a", "a"] },
    roof: { type: "luding", steps: [1.0, 1.0], ju: [0.55, 0.8], topX: 4.5, topZ: 1.4 }, lowerJu: 0.5, beasts: 7, wenH: 1.4, baoding: 0.8,
    frontCols: "jin", front: ["window", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0,
    enter: true, stairs: [], nearDist: 100 }),
  // 神武门 城楼: 面阔五间 周围廊 重檐庑殿; 开间/进深/檐柱高按故宫博物院院刊 2013 实测 (明间 9.755、次间 6.638、二次间 6.498、廊 2.849、
  // 中进深 12.268、檐柱 6.18 m); 台基 43.5 × 19.8 同东华门测绘; on the 城台 (9 m, dpm 2019 城台 50.18 × 26.46)
  shenwumen: S({ key: "shenwumen", name: "神武门", page: { x: 0, y: 9, z: 0, rot: 0 },
    bays: [2.85, 6.5, 6.64, 9.76, 6.64, 6.5, 2.85], rows: [2.85, 12.27, 2.85], taiming: { hx: 21.75, hz: 9.9, h: 0.6 },
    colH: 6.18, colD: 0.64, jinH: 11.0, jinD: 0.74, double: true, lowerSet: { tiers: ["a", "a"] }, upperSet: { tiers: ["q", "a", "a"] },
    roof: { type: "wudian", steps: [1.8, 1.4, 1.2], ju: [0.5, 0.7, 0.95], tuishan: 0.9 }, lowerJu: 0.5, beasts: 9, wenH: 2.0, ridgeScale: 1.15, hipScale: 1.05,
    frontCols: "jin", front: ["window", "door", "door", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 1.0, xiajian: 1.0,
    stairs: [], nearDist: 130 }),
  // 景运门 / 隆宗门: 五间 单檐歇山 est. (横街 east / west gates, doors open); 天一门: 钦安殿 院 front gate, 三间 est.
  jingyunmen: S({ key: "jingyunmen", name: "景运门", page: { x: 0, y: 0.6, z: 0, rot: 0 },
    bays: [3.4, 4.0, 4.8, 4.0, 3.4], rows: [2.3, 2.3, 2.3, 2.3], taiming: { hx: 10.6, hz: 5.6, h: 0.25 },
    colH: 4.8, colD: 0.48, lowerSet: { tiers: ["a"] }, roof: { type: "xieshan", steps: [1.3, 1.2, 1.4], ju: [0.55, 0.75, 1.0], shoushan: 0.45 },
    beasts: 5, wenH: 1.6, doorRow: 2, solidDoor: true, leaves: 2, front: ["wall", "door", "door", "door", "wall"], sideWall: true, closeLangEnds: true, wallT: 0.9, xiajian: 1.0, bayTop: 4.1,
    enter: true, nearDist: 80 }),
  tianyimen: S({ key: "tianyimen", name: "天一门", page: { x: 0, y: 0.3, z: 0, rot: 0 },
    bays: [2.2, 3.4, 2.2], rows: [1.7, 1.7], taiming: { hx: 4.8, hz: 2.6, h: 0.2 },
    colH: 3.6, colD: 0.36, lowerSet: { tiers: ["a"] }, roof: { type: "xieshan", steps: [0.9, 0.9], ju: [0.6, 0.95], shoushan: 0.35 },
    beasts: 3, wenH: 1.0, doorRow: 1, solidDoor: true, leaves: 2, front: ["wall", "door", "wall"], sideWall: true, closeLangEnds: true, wallT: 0.7, xiajian: 0.9, bayTop: 3.0,
    enter: true, nearDist: 60 }),
  // 随墙琉璃门 (顺贞门 ×3, 承光门, 内左门 / 内右门): one bay with a small 歇山 cap, solid doors that open on approach. 琉璃 facing,
  // 须弥座 and 垂花 details not modelled; sizes est. (ledger gives positions only; 顺贞门 total width 20.3 m)
  suiqiangmen: S({ key: "suiqiangmen", name: "随墙门", page: { x: 0, y: 0.15, z: 0, rot: 0 },
    bays: [3.2], rows: [1.2, 1.2], taiming: { hx: 2.2, hz: 1.7, h: 0.15 },
    colH: 3.2, colD: 0.34, lowerSet: { tiers: ["a"] }, roof: { type: "xieshan", steps: [0.7, 0.7], ju: [0.6, 0.95], shoushan: 0.3 },
    beasts: 3, wenH: 0.8, doorRow: 1, solidDoor: true, leaves: 2, front: ["door"], sideWall: true, closeLangEnds: true, wallT: 0.6, xiajian: 0.6, bayTop: 2.7,
    enter: true, nearDist: 50 }),
  suiqiangmen_l: S({ key: "suiqiangmen_l", name: "随墙门", page: { x: 0, y: 0.15, z: 0, rot: 0 },
    bays: [3.8], rows: [1.3, 1.3], taiming: { hx: 2.6, hz: 1.8, h: 0.15 },
    colH: 3.6, colD: 0.38, lowerSet: { tiers: ["a"] }, roof: { type: "xieshan", steps: [0.8, 0.8], ju: [0.6, 0.95], shoushan: 0.32 },
    beasts: 3, wenH: 0.9, doorRow: 1, solidDoor: true, leaves: 2, front: ["door"], sideWall: true, closeLangEnds: true, wallT: 0.6, xiajian: 0.6, bayTop: 3.1,
    enter: true, nearDist: 50 }),
  // 御景亭: 方亭 四角攒尖 on the 堆秀山 top (dpm); placed on the rock pile at ~9 m (est.); 蹬道+小路 in garden.js (2026-12-25)
  yujingting: S({ key: "yujingting", name: "御景亭", page: { x: 0, y: 9.0, z: 0, rot: 0 },
    bays: [1.4, 2.2, 1.4], rows: [1.4, 2.2, 1.4], taiming: { hx: 3.5, hz: 3.5, h: 0.25 },
    colH: 3.2, colD: 0.32, lowerSet: { tiers: ["a"] },
    roof: { type: "cuanjian", steps: [1.3, 1.2], ju: [0.6, 1.0] }, beasts: 3, splitDx: 1.0, baoding: 0.5,
    front: ["window", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.5, xiajian: 0.7, nearDist: 90 }),
  // 万春亭 / 千秋亭: 上圆下方 重檐攒尖, 十字 plan (dpm). Kit: square lower body with a 盝顶 ring (the 下方 eave), then (js/pavilion.js) a
  // round drum + round 攒尖 roof + 宝顶 on its flat top (上圆), and an 抱厦 on each of the four sides (十字). Sizes est.
  wanchunting: S({ key: "wanchunting", name: "万春亭", page: { x: 0, y: 1.0, z: 0, rot: 0 },
    bays: [2.0, 4.6, 2.0], rows: [2.0, 4.6, 2.0], taiming: { hx: 4.6, hz: 4.6, h: 0.3 },
    colH: 3.8, colD: 0.4, lowerSet: { tiers: ["a"] },
    roof: { type: "luding", steps: [1.0, 0.9], ju: [0.5, 0.7], topX: 2.5, topZ: 2.5 }, beasts: 5, baoding: 0,
    front: ["window", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.6, xiajian: 0.8, nearDist: 70,
    pav: { round: { r: 2.2, drum: 1.8, eave: 1.2, rise: 2.7 }, baosha: [0, 1, 2, 3].map((dir) => ({ dir, d0: 4.3, d1: 6.9, w: 4.2 })) } }),
  // 浮碧亭 / 澄瑞亭: 方亭 单檐攒尖 on a bridge over a pond, 抱厦 to the south (dpm); ledger footprints 9.9 × 16.8 / 9.1 × 15.7 m incl. the
  // 抱厦 (高). Body centred 3.2 m north of the ledger centre; pond and bridge drawn by the garden area. Sizes est.
  fubiting: S({ key: "fubiting", name: "浮碧亭", page: { x: 0, y: 0.8, z: 0, rot: 0 },
    bays: [1.6, 2.4, 1.6], rows: [1.6, 2.4, 1.6], taiming: { hx: 3.9, hz: 3.9, h: 0.25 },
    colH: 3.6, colD: 0.36, lowerSet: { tiers: ["a"] },
    roof: { type: "cuanjian", steps: [1.4, 1.3], ju: [0.6, 1.0] }, beasts: 3, splitDx: 1.0, baoding: 0.55,
    front: ["window", "door", "window"], backWall: true, sideWall: true, closeLangEnds: true, wallT: 0.6, xiajian: 0.8, nearDist: 70,
    pav: { baosha: [{ dir: 0, d0: 2.8, d1: 6.4, w: 3.6 }] } }),
};

// ------------------------------------------------------------------------------------------------ the slice ledger
// kit: spec key (GGKit.SPECS / V2_SPECS); custom: site builder. ledger: [x, z] page coords of the ledger's anchor (null = none).
const R2 = Math.PI / 2;
export const BUILDINGS = [
  // 午门
  { id: "wumen_chengtai", name: "午门城台", type: "custom:chengtai", pos: [0, 0, 19.4], area: "wumen", src: "survey 127.27 × 36.80 m, 115 m (故宫学刊 2013; 曹璞琳 2022), 高 12 m (dpm); page north face z −38", ledger: [0, 12.95] },
  { id: "wumen_zhenglou", name: "午门正楼", kit: "wumen_zhenglou", pos: [0, 12, -19], rot: 0, area: "wumen", src: "survey 60.05 × 25.00 m (dpm); position page; bays est." },
  ...[[-1, -19], [1, -19], [-1, 68], [1, 68]].map(([s, z], i) => ({ id: "wumen_fangting_" + i, name: "午门方亭", kit: "wumen_fangting", pos: [s * 52.385, 12, z], rot: 0, area: "wumen", src: "page (wing centre); 16 m est." })),
  ...[-1, 1].map((s) => ({ id: "wumen_yanchi_" + (s < 0 ? "W" : "E"), name: s < 0 ? "西雁翅楼" : "东雁翅楼", kit: "wumen_yanchi", pos: [s * 52.385, 12, 24.5], rot: s < 0 ? R2 : -R2, area: "wumen", src: "page (between the 方亭 z −11…60); depth est." })),
  ...[-1, 1].map((s) => ({ id: "wumen_zhonggu_" + (s < 0 ? "W" : "E"), name: s < 0 ? "鼓亭" : "钟亭", type: "row:lang", pos: [s * 37.7, 12, -19], area: "wumen", src: "dpm (钟鼓亭各三间); between 正楼 台基 and 方亭; depth est." })),
  // 太和门广场
  { id: "jinshui", name: "内金水河 · 内金水桥", type: "custom:jinshui", pos: [0, 0, -110], area: "taihemen", src: "OSM way 638204006 (symmetrised); bridge spacing 李燮平《明代的紫禁城》; sizes 老百晓集桥 / 北京本地宝 (page build jsh, 2026-11-29)" },
  { id: "taihemen", name: "太和门", kit: "taihemen", pos: [0, 3.14, -193.0], rot: 0, area: "taihemen", src: "page; 须弥座 58.8 × 30.4 × 3.44 m, 通高 23.80 m (secondary); grid est.", ledger: LEDGER_TO_PAGE(1.6, -214.2) },
  { id: "zhendumen", name: "贞度门", kit: "zhendumen", pos: [-63.3, 2.62, -193.0], rot: 0, area: "taihemen", src: "page (x ±63.3, library notes)", ledger: LEDGER_TO_PAGE(64.4, -213.7) },
  { id: "zhaodemen", name: "昭德门", kit: "zhendumen", pos: [63.3, 2.62, -193.0], rot: 0, area: "taihemen", src: "page", ledger: LEDGER_TO_PAGE(-62.4, -214.9) },
  { id: "xihemen", name: "熙和门", kit: "xihemen", pos: [-105.99, 2.62, -115.13], rot: R2, area: "taihemen", src: "page (Hunyuan footprint centre)", ledger: LEDGER_TO_PAGE(109.8, -301.1) },
  { id: "xiehemen", name: "协和门", kit: "xihemen", pos: [105.99, 2.62, -115.13], rot: -R2, area: "taihemen", src: "page", ledger: LEDGER_TO_PAGE(-106.2, -300.3) },
  ...[-1, 1].map((s) => ({ id: "chonglou_S" + (s < 0 ? "W" : "E"), name: s < 0 ? "西南崇楼" : "东南崇楼", kit: "chonglou", pos: [s * 105.95, 2.62, -193.0], rot: Math.PI, area: "taihemen", src: "page (Hunyuan footprint centre)" })),
  // 太和殿广场
  { id: "santai", name: "三台", type: "custom:santai", pos: [0, 0, -446], area: "santai", src: "library santai_layout (Esri imagery + OSM, ±1–1.5 m); 中高 8.13 m (dpm)" },
  { id: "taihedian", name: "太和殿", kit: "taihedian", pos: [0, 8.13, -406.65], rot: 0, area: "santai", src: "survey grid (360kuai / 太和殿纪事), page centre", ledger: LEDGER_TO_PAGE(0, 0) },
  { id: "zhonghedian", name: "中和殿", kit: "zhonghedian", pos: [0, 8.13, -464.55], rot: 0, area: "santai", src: "清世祖实录 21.02 m; centre est. (Esri, corrected)", ledger: LEDGER_TO_PAGE(0, 65) },
  { id: "baohedian", name: "保和殿", kit: "baohedian", pos: [0, 8.13, -529.35], rot: 0, area: "santai", src: "清世祖实录 45.12 × 21.12 m; OSM centre", ledger: LEDGER_TO_PAGE(-0.8, 123.2) },
  { id: "tirenge", name: "体仁阁", kit: "tirenge", pos: [108, 0, -298.7], rot: -R2, area: "court", src: "page (Hunyuan footprint); survey of 弘义阁 (patch18)", ledger: LEDGER_TO_PAGE(-100.4, -109.3) },
  { id: "hongyige", name: "弘义阁", kit: "hongyige", pos: [-107.75, 0, -298.7], rot: R2, area: "court", src: "page (mirror of 体仁阁 footprint)", ledger: LEDGER_TO_PAGE(104.1, -110.4) },
  { id: "zuoyimen", name: "左翼门", kit: "yimen", pos: [107.0, 1.0, -354.9], rot: -R2, area: "court", src: "page (Hunyuan footprint centre)", ledger: LEDGER_TO_PAGE(-107.5, -53.1) },
  { id: "youyimen", name: "右翼门", kit: "yimen", pos: [-107.0, 1.0, -354.9], rot: R2, area: "court", src: "page", ledger: LEDGER_TO_PAGE(111.8, -52.8) },
  { id: "zhongzuomen", name: "中左门", kit: "zhongmen", pos: [77.0, 1.19, -395.0], rot: 0, area: "court", src: "page", ledger: LEDGER_TO_PAGE(-77.0, -12.6) },
  { id: "zhongyoumen", name: "中右门", kit: "zhongmen", pos: [-77.0, 1.19, -395.0], rot: 0, area: "court", src: "page", ledger: LEDGER_TO_PAGE(80.0, -11.8) },
  { id: "houzuomen", name: "后左门", kit: "zhongmen", pos: [75.0, 1.19, -530.0], rot: 0, area: "court", src: "page", ledger: LEDGER_TO_PAGE(-76.4, 123.2) },
  { id: "houyoumen", name: "后右门", kit: "zhongmen", pos: [-75.0, 1.19, -530.0], rot: 0, area: "court", src: "page", ledger: LEDGER_TO_PAGE(79.4, 122.8) },
  ...[-1, 1].map((s) => ({ id: "chonglou_N" + (s < 0 ? "W" : "E"), name: s < 0 ? "西北崇楼" : "东北崇楼", kit: "chonglou", pos: [s * 107.98, 0, -528.47], rot: 0, area: "court", src: "page (Hunyuan footprint centre)" })),
  // 中轴线北段 (2026-12-17): ledger anchors (page z = −406.65 − z_ledger), x on the axis
  { id: "qianqingmen", name: "乾清门", kit: "qianqingmen", pos: [0, 1.5, -622.0], rot: 0, area: "hengjie", src: "ledger anchor (中); 五间 单檐歇山 (dpm); sizes est.", ledger: LEDGER_TO_PAGE(1.3, 215.3) },
  { id: "qianqinggong", name: "乾清宫", kit: "qianqinggong", pos: [0, 2.0, -723.5], rot: 0, area: "housan", src: "ledger D2 (中) 46 × 25 m; 九间 重檐庑殿 (dpm); heights est.", ledger: LEDGER_TO_PAGE(0.9, 316.8) },
  { id: "jiaotaidian", name: "交泰殿", kit: "jiaotaidian", pos: [0, 2.0, -760.8], rot: 0, area: "housan", src: "ledger (中) 19 × 19 m; 单檐攒尖 (dpm); est.", ledger: LEDGER_TO_PAGE(1.2, 354.1) },
  { id: "kunninggong", name: "坤宁宫", kit: "kunninggong", pos: [0, 2.0, -792.8], rot: 0, area: "housan", src: "ledger (中) 46 × 20 m; 重檐庑殿 (dpm); est.", ledger: LEDGER_TO_PAGE(0.3, 386.1) },
  { id: "kunningmen", name: "坤宁门", kit: "kunningmen", pos: [0, 0.6, -829.3], rot: 0, area: "housan", src: "ledger (中); est.", ledger: LEDGER_TO_PAGE(1.1, 422.7) },
  { id: "qinandian", name: "钦安殿", kit: "qinandian", pos: [0, 1.4, -899.8], rot: 0, area: "garden", src: "ledger (中) 24.1 × 14.1 m; 重檐盝顶 approximated; est.", ledger: LEDGER_TO_PAGE(0, 493.1) },
  { id: "shenwumen", name: "神武门", kit: "shenwumen", pos: [0, 9, -943.6], rot: 0, area: "garden", src: "城台 50.18 × 26.46 m (dpm 2019); centre 6 m north of ledger anchor for the south lane (2026-12-25)", ledger: LEDGER_TO_PAGE(0, 531) },
  { id: "jingyunmen", name: "景运门", kit: "jingyunmen", pos: [105.7, 0.6, -580.8], rot: -Math.PI / 2, area: "hengjie", src: "ledger anchor (中); est.", ledger: LEDGER_TO_PAGE(-105.7, 174.1) },
  { id: "longzongmen", name: "隆宗门", kit: "jingyunmen", pos: [-110.5, 0.6, -580.3], rot: Math.PI / 2, area: "hengjie", src: "ledger anchor (中); est.", ledger: LEDGER_TO_PAGE(110.5, 173.7) },
  { id: "tianyimen", name: "天一门", kit: "tianyimen", pos: [-0.5, 0.3, -871.6], rot: 0, area: "garden", src: "ledger anchor (中); est.", ledger: LEDGER_TO_PAGE(0.5, 465.0) },
  { id: "shunzhenmen", name: "顺贞门", kit: "suiqiangmen_l", pos: [-0.5, 0.15, -924.9], rot: 0, area: "garden", src: "ledger anchor (中); 三座随墙门 est.", ledger: LEDGER_TO_PAGE(0.5, 518.3) },
  { id: "shunzhenmen_e", name: "顺贞门 东门", kit: "suiqiangmen", pos: [6.5, 0.15, -924.9], rot: 0, area: "garden", src: "est. (顺贞门 three openings, ledger w 20.3)" },
  { id: "shunzhenmen_w", name: "顺贞门 西门", kit: "suiqiangmen", pos: [-7.5, 0.15, -924.9], rot: 0, area: "garden", src: "est. (顺贞门 three openings, ledger w 20.3)" },
  { id: "chengguangmen", name: "承光门", kit: "suiqiangmen_l", pos: [-0.2, 0.15, -914.2], rot: 0, area: "garden", src: "ledger anchor (中); est.", ledger: LEDGER_TO_PAGE(0.2, 507.6) },
  { id: "yujingting", name: "御景亭", kit: "yujingting", pos: [29.1, 9.0, -914.5], rot: 0, area: "garden", src: "on 堆秀山 (ledger 堆秀山 anchor); height est." },
  { id: "neizuomen", name: "内左门", kit: "suiqiangmen_l", pos: [62.4, 0.15, -622.0], rot: 0, area: "hengjie", src: "ledger x (中); z on the 乾清门 line wall (anchor −610.4, 11.6 m south)", ledger: LEDGER_TO_PAGE(-62.4, 203.8) },
  { id: "neiyoumen", name: "内右门", kit: "suiqiangmen_l", pos: [-65.4, 0.15, -622.0], rot: 0, area: "hengjie", src: "ledger x (中); z on the 乾清门 line wall (anchor −610.5, 11.5 m south)", ledger: LEDGER_TO_PAGE(65.4, 203.9) },
  { id: "rijingmen", name: "日精门", kit: "jingyunmen", pos: [55.0, 0.6, -656.2], rot: -Math.PI / 2, area: "housan", src: "ledger z (中); x on the 东庑 line (anchor 52.9)", ledger: LEDGER_TO_PAGE(-52.9, 249.6) },
  { id: "yuehuamen", name: "月华门", kit: "jingyunmen", pos: [-55.0, 0.6, -655.8], rot: Math.PI / 2, area: "housan", src: "ledger z (中); x on the 西庑 line (anchor −53.3)", ledger: LEDGER_TO_PAGE(53.3, 249.2) },
  { id: "wanchunting", name: "万春亭", kit: "wanchunting", pos: [52.5, 1.0, -878.8], rot: 0, area: "garden", src: "ledger anchor (中); 圆攒尖 approximated", ledger: LEDGER_TO_PAGE(-52.5, 472.1) },
  { id: "qianqiuting", name: "千秋亭", kit: "wanchunting", pos: [-54.6, 1.0, -878.0], rot: 0, area: "garden", src: "ledger anchor (中); 圆攒尖 approximated", ledger: LEDGER_TO_PAGE(54.6, 471.4) },
  { id: "fubiting", name: "浮碧亭", kit: "fubiting", pos: [53.4, 0.8, -908.7], rot: 0, area: "garden", src: "ledger anchor (高) 9.9 × 16.8 m incl. 抱厦; pond not modelled", ledger: LEDGER_TO_PAGE(-53.4, 498.9) },
  { id: "chengruiting", name: "澄瑞亭", kit: "fubiting", pos: [-53.5, 0.8, -908.3], rot: 0, area: "garden", src: "ledger anchor (高) 9.1 × 15.7 m incl. 抱厦; pond not modelled", ledger: LEDGER_TO_PAGE(53.5, 498.5) },
];

// 庑房 runs (custom rows): [a, b] run ends (xz), bays, face (+1 = left of a→b), base y, variant. From the page's Hunyuan layout.
export const ROW_VARIANTS = {
  th_wu: { depth: 5.0, colH: 3.9, lang: 1.6, eave: 1.2, colD: 0.36 },     // 太和门广场 东西庑 / 太和门 东西庑 (est.)
  qd_wu: { depth: 7.2, colH: 4.2, lang: 1.9, eave: 1.3, colD: 0.4 },      // 太和殿广场 东西庑 (est.)
  lang: { depth: 6.0, colH: 4.0, open: true, eave: 1.2, colD: 0.4 },
  hs_wu: { depth: 6.0, colH: 3.8, lang: 1.6, eave: 1.2, colD: 0.36 },
  jxx: { depth: 7.0, colH: 4.4, lang: 1.8, eave: 1.3, colD: 0.4 },     // 绛雪轩 硬山 body (est.)
  yxz: { depth: 7.0, colH: 6.6, lang: 1.8, eave: 1.4, colD: 0.44 },    // 养性斋 (two storeys simplified to one tall storey, est.)     // 后三宫 东西庑 (est.)      // 午门 钟鼓亭 (三间明廊, est.)
};
export const ROWS = [];
for (const s of [-1, 1]) {
  const X = s * 106.0;   // 太和门广场 东西庑 centre line (page x ±102.96…±109.08)
  // south runs z −46.68…−103.68 (9 bays incl. the end bays), north runs z −126.49…−183.48
  ROWS.push({ id: `th_wu_${s}_S`, area: "taihemen", v: "th_wu", a: [X, -46.9], b: [X, -103.5], bays: 11, face: s < 0 ? 1 : -1, y: 2.62 });
  ROWS.push({ id: `th_wu_${s}_N`, area: "taihemen", v: "th_wu", a: [X, -126.7], b: [X, -183.3], bays: 11, face: s < 0 ? 1 : -1, y: 2.62 });
  // 太和门 东西庑 (z −192.98, facing north into the 太和殿 courtyard): x ±21.6…±51.55 and ±75.05…±96.5
  ROWS.push({ id: `tl_wu_${s}_i`, area: "taihemen", v: "th_wu", a: [s * 29.6, -192.98], b: [s * 51.55, -192.98], bays: 5, face: s < 0 ? 1 : -1, y: 2.62 });
  ROWS.push({ id: `tl_wu_${s}_o`, area: "taihemen", v: "th_wu", a: [s * 75.05, -192.98], b: [s * 96.56, -192.98], bays: 4, face: s < 0 ? 1 : -1, y: 2.62 });
  // 太和殿广场 东西庑 (page x ±99.5…±110.49 incl. base): south z −202.49…−267.51 (14 bays), 值房 z −329.99…−339.21 (2), north z −370.59…−519.01 (32)
  const Q = s * 105.0;
  ROWS.push({ id: `qd_wu_${s}_S`, area: "court", v: "qd_wu", a: [Q, -202.6], b: [Q, -267.4], bays: 14, face: s < 0 ? 1 : -1, y: 0.9 });
  ROWS.push({ id: `qd_zf_${s}`, area: "court", v: "qd_wu", a: [Q, -330.1], b: [Q, -339.1], bays: 2, face: s < 0 ? 1 : -1, y: 0.9 });
  ROWS.push({ id: `qd_wu_${s}_N`, area: "court", v: "qd_wu", a: [Q, -370.7], b: [Q, -518.9], bays: 32, face: s < 0 ? 1 : -1, y: 0.9 });
}
// face sign check: for a run along −z (a.z > b.z), "left of a→b" is −x … the builder resolves the rotation; see parts.js Rows.run
// 后三宫 东西庑 (x ±55, facing the axis), z −632…−827 (est.; 日精门 / 月华门 and the side halls not modelled)
// 东西庑 split at 日精门 (east) / 月华门 (west): gate half-width 10.2 m (kit jingyunmen)
for (const s of [-1, 1]) {
  const gz = s > 0 ? -656.2 : -655.8;
  ROWS.push({ id: `hs_wu_${s}_S`, area: "housan", v: "hs_wu", a: [s * 55.0, -633.0], b: [s * 55.0, gz + 10.2], bays: 3, face: s < 0 ? 1 : -1, y: 0.6 });
  ROWS.push({ id: `hs_wu_${s}_N`, area: "housan", v: "hs_wu", a: [s * 55.0, gz - 10.2], b: [s * 55.0, -827.0], bays: 33, face: s < 0 ? 1 : -1, y: 0.6 });
}
