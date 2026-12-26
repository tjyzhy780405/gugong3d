// NPC 三期 (hark2, 2026-12-19): 全城常驻 47 人的 12 时辰日常 — cast, homes and day schedules (data only; the engine is js/npcday.js).
// Homes follow docs/npc-script.md 人物表, mapped onto halls that exist in the game (docs/npc/phase3.md 人物表 lists each with its source):
//   皇帝 养心殿 · 皇后 景仁宫 · 华妃 翊坤宫（寝：正殿东次间，NPC 三期道具寝床；后殿体和殿在游戏里是穿堂、无陈设）· 甄嬛 永寿宫（剧本「碎玉轩（后期永寿宫）」，
//   碎玉轩是剧中虚构院落，游戏里没有；取剧本自己写的后期住所永寿宫）· 沈眉庄 咸福宫 · 敬妃 咸福宫西配殿（剧本「偏殿」）·
//   安陵容 延禧宫（正殿遗址为灵沼轩，住后殿）· 端妃 太极殿西配殿（剧本延庆殿：实有，在雨花阁东侧，经太极殿院西南角小门可通（维基百科「延庆殿」）；游戏里未建，取最近的太极殿院）·
//   齐妃 长春宫 · 苏培盛 养心殿（剧本「耳房」：游戏无耳房陈设，夜里在殿门内值夜）.
// Spots: chairs / beds / 炕 measured from the furniture the game builds (js/bfurnish.js registry, tools/npc3/dump.json), 宝座 seats from
// js/binterior.js (cushion top), doors from js/bdoors.js / kit doors; courts and gates from data/zone-b.js / data/zone-b-inner.js. Walks are
// planned on the collision ledger (tools/npc3). Every caption line is an original summary written for this game (AI 生成), not script text.

const PI = Math.PI, E = PI / 2, W = -PI / 2, N = PI, S = 0;   // yaw: the way the figure faces (0 = south / +z)
// ---- spot makers. p: [x, z] (y = the floor reached by the walk) or [x, z, y]; seat: last leg straight onto furniture (no collision test)
const at = (x, z, yaw = S, act = "wait", o = {}) => Object.assign({ p: [x, z], yaw, act }, o);
const chair = (c, yaw, top, act = "sit") => ({ p: [+(c[0] - Math.sin(yaw) * 0.1).toFixed(3), +(c[1] - Math.cos(yaw) * 0.1).toFixed(3), +(top - 0.48).toFixed(3)], yaw, act, seat: true, app: [+(c[0] + Math.sin(yaw) * 0.7).toFixed(2), +(c[1] + Math.cos(yaw) * 0.7).toFixed(2)] });   // hips 0.1 m behind seat centre, against the backrest (2026-12-25 华妃坐位偏前)
const throne = (s, act = "sit", via, app) => ({ p: [s[0], +(s[2] + 0.08).toFixed(3), +(s[1] - 0.52).toFixed(3)], yaw: S, act, seat: true, app: app || [s[0], +(s[2] + 0.75).toFixed(2)], via });   // hips on the cushion centre-front (cushion centre s[2]+0.05), 0.04 into the cushion: knees/shins clear the seat base front (s[2]+0.45) and feet land on the footstool, robe drapes over the cushion edge (2026-12-26 华妃截图: hips at s[2]-0.18 buried the shins in the base, feet/robe hem read as standing on the cushion)
// lie along x on a bed / 炕 [x0, z0, x1, z1] (head to −x, feet 0.25 m in from the +x end); dz = offset from the middle; app in front (+z)
const bedX = (b, top, dz = 0) => ({ p: [+(b[2] - 0.25).toFixed(2), +((b[1] + b[3]) / 2 + dz).toFixed(2), top], yaw: E, act: "lie", seat: true, app: [+(b[2] - 0.45).toFixed(2), +(b[3] + 0.55).toFixed(2)] });
// lie along z on a 炕 that runs north–south; side: the end it is entered from ("s" = from the south: feet south, head north; "n" = the reverse) —
// the 配殿 炕 sit in the end bay, entered from the middle (door) bay
const kangZ = (b, top, side, dx = 0) => { const xc = +((b[0] + b[2]) / 2 + dx).toFixed(2);
  return side === "n" ? { p: [xc, +(b[1] + 0.25).toFixed(2), top], yaw: N, act: "lie", seat: true, app: [+(b[0] + 0.68).toFixed(2), +(b[1] - 0.5).toFixed(2)] }
    : { p: [xc, +(b[3] - 0.25).toFixed(2), top], yaw: S, act: "lie", seat: true, app: [+(b[2] - 0.68).toFixed(2), +(b[3] + 0.5).toFixed(2)] }; };

// ---- homes (page metres; measured: tools/npc3/dump.json)
export const H = {
  jingren: { // 景仁宫 — 皇后
    throne: throne([93.4, 1.91, -739.305]), su: at(94.7, -738.85, -0.3, "wait"),
    houChairA: chair([92.15, -755.5], S, 1.01), houChairB: chair([93.85, -755.5], S, 1.01), bed: bedX([96.635, -756.8, 98.735, -755.3], 1.12),
    kangW: bedX([82.195, -756.85, 86.015, -754.95], 1.06), kangE: bedX([99.985, -756.85, 103.805, -754.95], 1.06),
    door: at(86.4, -726.4, S), gateIn: at(89.6, -713.4, N), houDoor: at(91.2, -749.6, S),
  },
  yongshou: { // 永寿宫 — 甄嬛
    throne: throne([-94.9, 1.91, -739.335]), peiE: chair([-77.6, -722.3], W, 0.96, "write"), peiE2: chair([-77.6, -720.7], W, 0.96),
    bed: bedX([-91.235, -757.7, -89.135, -756.2], 1.12),
    kangPW: kangZ([-113.4, -726.9, -111.725, -723.5], 1.01, "s", 0.4), kangPW2: kangZ([-113.4, -726.9, -111.725, -723.5], 1.01, "s", -0.4),
    gateIn: at(-91.6, -713.4, N), door: at(-86.4, -728.6, S),
  },
  yikun: { // 翊坤宫 — 华妃 (寝: 储秀宫后殿)
    throne: throne([-94, 1.91, -790.835]), cxChair: chair([-95.35, -858.6], S, 1.01), cxChair2: chair([-93.65, -858.6], S, 1.01),
    bed: { p: [-84.35, -793.5, 1.5], yaw: E, act: "lie", seat: true, app: [-84.6, -792.15] }, kangPW: kangZ([-112.5, -778.4, -110.825, -775], 1.01, "s"),
    kangPE: kangZ([-77.175, -771, -75.5, -767.6], 1.01, "n"), gateIn: at(-91.0, -769.6, N), door: at(-86.0, -780.6, S),
  },
  xianfu: { // 咸福宫 — 沈眉庄 (正殿 / 后殿), 敬妃 (西配殿)
    throne: throne([-149.8, 1.91, -838.635]), houChair: chair([-150.15, -858.2], S, 1.01, "write"), bed: bedX([-145.705, -859.5, -143.605, -858], 1.12),
    kangHE: bedX([-142.375, -859.55, -138.595, -857.65], 1.06), su: at(-147.9, -838.5, -2.6),
    peiChair: chair([-167.1, -820], E, 0.96, "write"), peiChair2: chair([-167.1, -821.6], E, 0.96),
    peiKang: kangZ([-168.3, -826.2, -166.625, -822.8], 1.01, "s", -0.4), peiKang2: kangZ([-168.3, -826.2, -166.625, -822.8], 1.01, "s", 0.4),
  },
  yanxi: { // 延禧宫 — 安陵容 (后殿)
    chair: chair([147.35, -749.7], S, 1.01, "write"), chair2: chair([149.05, -749.7], S, 1.01), bed: bedX([151.665, -751, 153.765, -749.5475], 1.12),
    kangE: bedX([154.935, -751.05, 158.605, -749.1825], 1.06), sing: at(148.2, -721.0, S, "stand"), singB: at(145.8, -719.6, 0.5, "wait"),
  },
  changchun: { // 长春宫 — 齐妃
    throne: throne([-150.2, 1.91, -787.935]), houChair: chair([-150.65, -806.9], S, 1.01, "write"), bed: bedX([-146.165, -808.2, -144.065, -806.7], 1.12),
    kangHE: bedX([-142.815, -808.25, -139.005, -806.35], 1.06), su: at(-148.5, -787.85, -2.6),
  },
  taiji: { // 太极殿西配殿 — 端妃 (延庆殿 的替代)
    chair: chair([-167.5, -719.6], E, 0.96, "write"), chair2: chair([-167.5, -721.2], E, 0.96),
    kang: kangZ([-168.7, -725.8, -167.025, -722.4], 1.01, "s", -0.4), kang2: kangZ([-168.7, -725.8, -167.025, -722.4], 1.01, "s", 0.4),
  },
  yangxin: { // 养心殿 (宝座 seat as js/binterior.js; 龙床 = NPC 三期道具 in js/npc.js, 西次间, AI 生成, 尺寸估计)
    throne: throne([-108.6, 2.05, -685.225], "write", [[-107.2, -683.0]], [-107.2, -685.0]), su: at(-105.0, -684.0, -1.9), suKneel: at(-109.6, -682.2, 2.95, "present"),
    bedE: { p: [-117.25, -688.1, 1.5], yaw: E, act: "lie", seat: true, app: [-117.6, -686.35] }, bedZ: { p: [-117.25, -687.45, 1.5], yaw: E, act: "lie", seat: true, app: [-117.6, -686.35] },
    suNight: at(-110.4, -680.4, E, "wait"), zuoxia: at(-111.6, -672.0, S), xiaGate: at(-111.4, -665.6, S),
  },
};
// 景仁宫 晨省: kneel rows in front of the 地平, then the 6 chairs (NPC 三期 道具, js/npc.js) on the two sides of the 明间 (sizes est.)
// measured clear floor of the 明间 (tools/npc3/mapz.sh jrg): x 91.8 … 95.2 between the 宫灯 / 罩, z −737.8 (地平 steps) … −733.3 (door leaves)
const JR = { kneel: [[93.4, -737.25]],
  chairs: [[94.85, -736.9, W], [92.15, -736.9, E], [94.85, -735.8, W], [92.15, -735.8, E], [94.85, -734.7, W], [92.15, -734.7, E]] };
export const MORNING_CHAIRS = JR.chairs;   // js/npc.js builds them (seat top 0.5 m above the 0.9 m floor)
// NPC props and their colliders (js/npc.js draws them; tools/npc3 plans and tests with them): 乾清门 听政宝座 (二期), 景仁宫 晨省椅 ×6, 养心殿 龙床
export const PROPS = {
  qqm: [[-1.4, 1.8, -621.3, 1.4, 2.1, -619.5], [-0.6, 2.1, -621.12, 0.6, 3.45, -620.3]],
  chairs: JR.chairs.map(([x, z, yaw]) => [x - 0.28, 0.9, z - 0.28, x + 0.28, 1.4, z + 0.28]),
  bed: [[-119.6, 0.9, -688.5, -117.0, 1.45, -687.1], [-86.3, 0.9, -794.2, -84.1, 1.45, -792.8]],   // 养心殿西次间 龙床; 翊坤宫正殿东次间 寝床
};
const jrKneel = () => at(JR.kneel[0][0], JR.kneel[0][1], N, "kowtow");   // one place on the 甬道 in front of the 地平: the consorts kneel one after another
const jrSeat = (i) => { const c = JR.chairs[i]; return { p: [+(c[0] - Math.sin(c[2]) * 0.1).toFixed(3), c[1], 0.92], yaw: c[2], act: "sit", seat: true, app: [+(c[0] + Math.sin(c[2]) * 0.62).toFixed(2), c[1]] }; };
const jrDoor = (i) => at(i % 2 ? 96.4 : 90.4, -727.6 + Math.floor(i / 2) * 1.6, N, "wait");   // waiting before the 正殿 steps for one's turn
const addMin = (t, d) => { const [h, m] = t.split(":").map(Number), v = (h * 60 + m + d + 1440) % 1440; return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0"); };
// 晨省 for one consort: wait before the steps → kneel on the 甬道 before the 地平 (8 min incl. walking in) → her chair until she leaves
const morning = (i, kneelT, leaveT, seat, wait, t) => [
  { hold: kneelT, at: { 0: jrDoor(i), 1: jrWait(wait) }, text: t[0], lines: t[1] },
  { hold: addMin(kneelT, 8), at: { 0: jrKneel() }, text: t[2], lines: t[3] },
  { hold: leaveT, at: { 0: jrSeat(seat) }, text: t[4], lines: t[5] },
];
// 晨省 attendants wait in the 景仁宫 court, two rows beside the 甬道 (the 甬道 itself is the way in / out)
const jrWait = (i) => at(i % 2 ? 98.4 : 88.4, -723.2 + Math.floor(i / 2) * 2.0, i % 2 ? W : E, "wait");

// ---- people (kind → js/npcfig.js COSTUMES)
const P = (kind, name, role, o = {}) => Object.assign({ kind, name, role }, o);

// ================================================================================================ groups
// step { walk: route id ("…~r" = reversed) | [ids], v?, carry?, text, lines } | { hold: "HH:MM", at: { member: spot }, text, lines, prop? }
// A walk is led by member 0; the others follow `gap` m behind on the same path (each joins from its own spot and leaves to its own).
export const GROUPS = [];
const G = (g) => (GROUPS.push(g), g);

// ---------------------------------------------------------------- ① 皇帝 + 苏培盛 (二期线，领头固定为皇帝)
const YX = H.yangxin;
G({ id: "emperor", speed: 2.0, gap: 1.6, start: "05:00", area: "养心殿",
  members: [P("emperor", "皇帝", "大清皇帝 · 养心殿"), P("supeisheng", "苏培盛", "御前总管太监")],
  steps: [
    { hold: "06:30", at: { 0: Object.assign({ delay: 2 }, YX.throne), 1: Object.assign({ delay: 0 }, YX.su) }, text: "皇帝在养心殿明间批阅奏折，苏培盛侍立一旁。",
      lines: [["皇帝", "直隶报春耕缺种，先从常平仓借拨，秋后归还。"], ["苏培盛", "嗻，奴才这就把折子送军机处。"], ["皇帝", "传旨，辰时乾清门听政。"]] },
    { walk: "E1", text: "皇帝起驾，经遵义门、西一长街、内右门往乾清门御门听政，苏培盛随行。", lines: [["苏培盛", "皇上，前头是内右门，奴才先去打帘子。"], ["皇帝", "今日议河工，叫户部把账册带齐。"]], prop: "qqm" },
    { hold: "09:15", prop: "qqm", at: { 0: { p: [0, -620.6, 2.12], yaw: S, act: "sit", seat: true, app: [0, -619.2], via: [[0, -619.15]] }, 1: at(1.9, -618.9, S, "wait") },
      text: "乾清门御门听政：皇帝升座，大臣在门前分两班跪奏，侍卫分列。",
      lines: [["皇帝", "众卿有事早奏。"], ["大臣", "户部奏：河工银两已核三遍，请旨拨发。"], ["皇帝", "准。秋汛以前务必完工，误了工期唯你们是问。"]] },
    { walk: "E1~r", prop: "qqm", text: "听政毕，皇帝经内右门、西一长街回养心殿，苏培盛随后。", lines: [["皇帝", "叫两位军机大臣随后到养心殿。"], ["苏培盛", "嗻。"]] },
    { hold: "11:15", at: { 0: YX.throne, 1: YX.su }, text: "皇帝在养心殿召见军机大臣。", lines: [["皇帝", "西北的军报朕要亲自看。"], ["军机大臣", "臣等已拟了三条，请皇上过目。"], ["皇帝", "第二条再议，其余照准。"]] },
    { hold: "12:20", at: { 0: Object.assign({}, YX.throne, { act: "sit" }), 1: at(-109.7, -682.8, 2.6, "tray") }, text: "御膳房送膳到，皇帝在养心殿用午膳，苏培盛布菜。",
      lines: [["苏培盛", "皇上，今日有清蒸鸭子、燕窝和几样时令小菜。"], ["皇帝", "撤去两样，余下的赏军机处值房。"], ["苏培盛", "嗻，奴才替他们谢恩。"]] },
    { walk: "E3", text: "皇帝午后经西一长街、长康右门往御花园散步，再进天一门往钦安殿上香。", lines: [["皇帝", "园子里的腊梅开了没有？"], ["苏培盛", "回皇上，绛雪轩前开了好几株。"]] },
    { hold: "15:35", at: { 0: at(0, -888.6, N, "kowtow"), 1: at(1.4, -887.3, N, "kneel") }, text: "皇帝在钦安殿前跪拜上香，苏培盛随跪。", lines: [["苏培盛", "香已点上了，皇上。"], ["皇帝", "愿今年风调雨顺。"]] },
    { walk: "E3~r", text: "皇帝自御花园经西一长街回养心殿，苏培盛随后。", lines: [["皇帝", "回去还有几本折子要看。"], ["苏培盛", "奴才已叫人掌灯了。"]] },
    { hold: "19:30", at: { 0: Object.assign({}, YX.throne, { act: "reach" }), 1: YX.suKneel }, text: "苏培盛捧绿头牌到养心殿跪呈，皇帝翻牌子。",
      lines: [["苏培盛", "请皇上翻牌子。"], ["皇帝", "（翻过一块）就她吧。"], ["苏培盛", "嗻，奴才这就去永寿宫传话。"]] },
    { hold: "20:50", at: { 0: Object.assign({}, YX.throne, { act: "sit" }), 1: YX.su }, text: "皇帝在养心殿灯下看书，苏培盛候着。", lines: [["皇帝", "明日卯时叫起。"], ["苏培盛", "嗻。"]] },
    { hold: "05:00", at: { 0: Object.assign({ delay: 2 }, YX.bedE), 1: Object.assign({ delay: 0 }, YX.suNight) }, text: "皇帝在养心殿安寝，苏培盛在殿门内值夜。", lines: [["苏培盛", "（低声）各处灯火都查过了，值夜的轮着班看。"]] },
  ] });
// 小厦子: 养心殿太监 (洒扫、候在养心门、掌灯)
G({ id: "xiaxia", speed: 2.4, gap: 1.6, start: "05:00", members: [P("eunuch", "小厦子", "养心殿太监")],
  steps: [
    { walk: "SW_YXD", v: 1.2, carry: "sweep", text: "小厦子在养心殿院里洒扫。", lines: [["小厦子", "（扫着）昨夜落了一层霜。"]] },
    { walk: "SW_YXD", v: 1.2, carry: "sweep", text: "小厦子在养心殿院里洒扫。", lines: [["小厦子", "甬道再扫一遍，皇上要起驾了。"]] },
    { hold: "17:00", at: { 0: YX.xiaGate }, text: "小厦子候在养心门内，听里头传唤。", lines: [["小厦子", "（垂手候着）"]] },
    { walk: "SW_YXD", carry: "lantern", text: "小厦子提灯在养心殿院里掌灯。", lines: [["小厦子", "廊下的灯一盏一盏都点上。"]] },
    { hold: "05:00", at: { 0: YX.zuoxia }, text: "小厦子在养心殿前院值夜。", lines: [["小厦子", "（打个哈欠，又站直了）"]] },
  ] });

// ---------------------------------------------------------------- ② 皇后 + 剪秋 / 绘春 (景仁宫)
const JRH = H.jingren;
G({ id: "empress", speed: 2.0, gap: 1.6, staggerF: 5, start: "05:00", members: [P("empress", "皇后", "中宫 · 景仁宫"), P("maid", "剪秋", "景仁宫掌事宫女", { over: { robe: 0x6a4a7a } })],
  steps: [
    { hold: "06:40", at: { 0: JRH.houChairA, 1: at(91.2, -754.8, E, "wait") }, text: "皇后在景仁宫后殿起身梳妆，剪秋伺候。", lines: [["剪秋", "娘娘，今日用那支点翠的簪子吧。"], ["皇后", "素净些好，各宫的人一会儿就到。"]] },
    { hold: "11:00", at: { 0: JRH.throne, 1: Object.assign({ delay: 8 }, JRH.su) }, text: "皇后在景仁宫正殿升座，受各宫晨省，处理六宫事务。",
      lines: [["皇后", "都起来吧，坐。"], ["剪秋", "内务府送来下月的份例单子，请娘娘过目。"], ["皇后", "各宫照旧，延庆殿那边添些炭。"]] },
    { hold: "12:00", at: { 0: JRH.houChairB, 1: at(95.0, -754.8, W, "tray") }, text: "皇后回后殿用午膳，剪秋布菜。", lines: [["皇后", "清淡些就好。"], ["剪秋", "小厨房炖了银耳，娘娘尝尝。"]] },
    { walk: "JR_YH", text: "皇后经东一长街、长康左门往御花园散步，剪秋随侍。", lines: [["皇后", "趁着日头好，去园子里走走。"], ["剪秋", "娘娘慢些，长街上风大。"]] },
    { hold: "15:20", at: { 0: at(27.5, -848.5, E, "stand"), 1: at(30.6, -843.5, S, "wait") }, text: "皇后在御花园东路赏花。", lines: [["皇后", "这几株山茶开得正好。"], ["剪秋", "奴婢折一枝回去插瓶。"]] },
    { walk: "JR_YH~r", text: "皇后自御花园回景仁宫。", lines: [["剪秋", "娘娘，申时各宫要送绣样来。"]] },
    { hold: "19:00", at: { 0: Object.assign({}, JRH.houChairA, { act: "write" }), 1: at(91.2, -754.8, E, "wait") }, text: "皇后在后殿看各宫送来的绣样、喝茶。", lines: [["皇后", "这一幅针脚细，是谁绣的？"], ["剪秋", "是咸福宫送来的。"]] },
    { hold: "05:00", at: { 0: JRH.bed, 1: JRH.kangW }, text: "景仁宫熄灯，皇后安寝，剪秋在炕上歇下。", lines: [["剪秋", "（吹熄了灯）"]] },
  ] });
G({ id: "huichun", speed: 2.0, gap: 1.6, start: "05:00", members: [P("maid", "绘春", "景仁宫宫女", { over: { robe: 0x7a5a8a } })],
  steps: [
    { hold: "05:06", at: { 0: JRH.kangE }, text: "绘春起身。", lines: [["绘春", "（揉揉眼睛）"]] },
    { walk: "SW_JR", v: 1.2, carry: "sweep", text: "绘春在景仁宫院里洒扫。", lines: [["绘春", "各宫小主快到了，甬道上不能有落叶。"]] },
    { hold: "11:30", at: { 0: JRH.door }, text: "绘春在景仁宫正殿门外候着。", lines: [["绘春", "（垂手侍立）"]] },
    { hold: "17:00", at: { 0: JRH.gateIn }, text: "绘春守在景仁门内。", lines: [["绘春", "（向门外张望）"]] },
    { walk: "SW_JR", carry: "lantern", text: "绘春提灯，把景仁宫廊下的灯一一点上。", lines: [["绘春", "后殿的灯也该点了。"]] },
    { hold: "21:00", at: { 0: JRH.houDoor }, text: "绘春在后殿门外候着。", lines: [["绘春", "（低头候着）"]] },
    { hold: "05:00", at: { 0: JRH.kangE }, text: "绘春在后殿炕上睡下。", lines: [["绘春", "（睡着了）"]] },
  ] });

// ---------------------------------------------------------------- ③ 华妃 + 颂芝 / 周宁海 (翊坤宫)
const YK = H.yikun;
G({ id: "huafei", speed: 2.0, gap: 1.6, start: "04:40", members: [P("huafei", "华妃", "翊坤宫主位"), P("maid", "颂芝", "翊坤宫宫女", { over: { robe: 0xb84a5a } })],
  steps: [
    { hold: "05:00", at: { 0: Object.assign({}, YK.throne, { act: "sit" }), 1: at(-95.6, -789.6, 2.6, "wait") }, text: "华妃起身梳妆，颂芝伺候。", lines: [["华妃", "那支赤金步摇呢？"], ["颂芝", "在这儿呢，娘娘戴上最好看。"]] },
    { walk: "YK_JR", text: "华妃经隆福门、景和门、东一长街往景仁宫晨省，颂芝随行。", lines: [["华妃", "走慢些，本宫又不急着给谁请安。"], ["颂芝", "是。"]] },
    ...morning(2, "07:58", "09:18", 0, 0, ["华妃到了景仁宫，在殿前候着。", [["颂芝", "娘娘，里头还有人在请安。"]], "华妃进殿，向皇后行礼。", [["华妃", "给皇后娘娘请安。"], ["皇后", "妹妹起来吧。"]], "华妃坐在东边首座。", [["华妃", "臣妾宫里的海棠开了，改日请娘娘去瞧。"]]]),
    { walk: "YK_JR~r", text: "晨省散，华妃回翊坤宫。", lines: [["颂芝", "娘娘，戏班子已经在院里候着了。"], ["华妃", "叫他们唱《游园》那一折。"]] },
    { hold: "12:40", at: { 0: YK.throne, 1: at(-95.6, -789.6, 2.6, "wait") }, text: "华妃在翊坤宫正殿听戏、赏花。", lines: [["华妃", "这一句唱得软了。"], ["颂芝", "奴婢叫他们重来。"], ["华妃", "（打着拍子）这才像样。"]] },
    { hold: "13:20", at: { 0: Object.assign({}, YK.throne, { act: "sit" }), 1: at(-95.6, -789.6, 2.6, "tray") }, text: "华妃在翊坤宫用午膳。", lines: [["华妃", "酸梅汤冰着了没有？"], ["颂芝", "冰着呢。"]] },
    { walk: "YK_YH", text: "华妃经西一长街、长康右门往御花园散步。", lines: [["华妃", "听说皇后也在园子里？那本宫偏要去。"]] },
    { hold: "15:10", at: { 0: at(-31, -847.5, W, "stand"), 1: at(-28.9, -843.7, W, "wait") }, text: "华妃在御花园西路赏花。", lines: [["华妃", "这一池子锦鲤倒肥。"], ["颂芝", "娘娘喂一把？"]] },
    { walk: "YK_YH~r", text: "华妃自御花园回翊坤宫。", lines: [["华妃", "回去吧，晚上还要等养心殿的信儿。"]] },
    { hold: "20:30", at: { 0: Object.assign({}, YK.throne, { act: "write" }), 1: at(-95.6, -789.6, 2.6, "wait") }, text: "华妃在翊坤宫等养心殿的消息，颂芝侍立。", lines: [["颂芝", "娘娘，今儿敬事房没来人。"], ["华妃", "（拂袖）知道了。"]] },
    { hold: "04:40", at: { 0: YK.bed, 1: YK.kangPW }, text: "翊坤宫熄灯，华妃在正殿东次间安寝，颂芝回西配殿歇下。", lines: [["颂芝", "（轻声）娘娘歇吧。"]] },
  ] });
G({ id: "zhouninghai", speed: 2.4, gap: 1.6, start: "05:00", members: [P("eunuch", "周宁海", "翊坤宫首领太监")],
  steps: [
    { walk: "SW_YK", v: 1.2, carry: "sweep", text: "周宁海带人在翊坤宫院里洒扫。", lines: [["周宁海", "娘娘最见不得院里有灰。"]] },
    { hold: "17:00", at: { 0: YK.gateIn }, text: "周宁海守在翊坤门内。", lines: [["周宁海", "（候着）"]] },
    { walk: "SW_YK", carry: "lantern", text: "周宁海提灯，把翊坤宫廊下的灯点上。", lines: [["周宁海", "灯笼要挂正。"]] },
    { hold: "22:00", at: { 0: YK.door }, text: "周宁海在正殿门外候着。", lines: [["周宁海", "（垂手）"]] },
    { hold: "05:00", at: { 0: YK.kangPE }, text: "周宁海在东配殿炕上歇下。", lines: [["周宁海", "（睡着了）"]] },
  ] });

// ---------------------------------------------------------------- ④ 甄嬛 + 槿汐 / 流朱 / 浣碧 (永寿宫)
const YS = H.yongshou;
G({ id: "zhenhuan", speed: 2.0, gap: 1.6, start: "04:00", members: [P("zhenhuan", "甄嬛", "永寿宫"), P("maid", "槿汐", "永寿宫掌事宫女", { over: { robe: 0x4a6a7a } })],
  steps: [
    { walk: "YS_YXD~r", text: "天未亮，甄嬛从养心殿回永寿宫，槿汐随行。", lines: [["槿汐", "小主当心台阶，天还黑着。"], ["甄嬛", "回去换了衣裳，还要去景仁宫。"]] },
    { hold: "05:50", at: { 0: Object.assign({}, YS.peiE, { act: "sit" }), 1: at(-78.6, -721.5, W, "wait") }, text: "甄嬛在永寿宫梳妆，槿汐梳头。", lines: [["槿汐", "今日梳个小两把头，素净些。"], ["甄嬛", "好。"]] },
    { walk: "YS_JR", text: "甄嬛经凤彩门、乾清宫院、龙光门往景仁宫晨省。", lines: [["甄嬛", "去得早些，别落人口实。"], ["槿汐", "小主说得是。"]] },
    ...morning(1, "08:10", "09:06", 5, 1, ["甄嬛到了景仁宫，在殿前候着。", [["槿汐", "小主，安常在先进去了。"]], "甄嬛进殿，向皇后行礼。", [["甄嬛", "臣妾给皇后娘娘请安。"], ["皇后", "起来吧。"]], "甄嬛坐在西边末座。", [["甄嬛", "（低头喝茶，不多说话）"]]]),
    { walk: "YS_JR~r", text: "甄嬛头一个告退，回永寿宫。", lines: [["槿汐", "小主今日话少，是好事。"], ["甄嬛", "多说多错。"]] },
    { hold: "12:10", at: { 0: YS.peiE, 1: at(-78.6, -721.5, W, "wait") }, text: "甄嬛在永寿宫读书。", lines: [["甄嬛", "（翻过一页）"], ["槿汐", "小主，茶凉了，奴婢去换。"]] },
    { hold: "13:00", at: { 0: Object.assign({}, YS.peiE, { act: "sit" }), 1: at(-78.6, -721.5, W, "tray") }, text: "甄嬛在永寿宫用午膳。", lines: [["甄嬛", "这道菜你们也尝尝。"]] },
    { hold: "19:45", at: { 0: YS.peiE, 1: at(-78.6, -721.5, W, "wait") }, text: "甄嬛在永寿宫刺绣、喝茶。", lines: [["甄嬛", "这枝梅花绣得还像么？"], ["槿汐", "像，就差香味了。"]] },
    { walk: "YS_YXD", text: "敬事房来传话，甄嬛经西一长街、遵义门往养心殿。", lines: [["槿汐", "小主，皇上翻了您的牌子。"], ["甄嬛", "知道了，走吧。"]] },
    { hold: "04:00", at: { 0: YX.bedZ, 1: at(-106.6, -672.2, S, "wait") }, text: "甄嬛在养心殿侍寝，槿汐在殿外候着。", lines: [["槿汐", "（在廊下候着，不出声）"]] },
  ] });
G({ id: "liuzhu", speed: 2.0, gap: 1.6, start: "05:00", members: [P("maid", "流朱", "永寿宫宫女", { over: { robe: 0x5a8a6a } })],
  steps: [
    { walk: "SW_YS", v: 1.2, carry: "sweep", text: "流朱在永寿宫院里洒扫。", lines: [["流朱", "小主回来前得扫干净。"]] },
    { hold: "12:30", at: { 0: YS.gateIn }, text: "流朱守在永寿门内，候小主回宫。", lines: [["流朱", "（踮脚往外看）"]] },
    { hold: "17:00", at: { 0: YS.door }, text: "流朱在正殿门外候着。", lines: [["流朱", "（候着）"]] },
    { walk: "SW_YS", carry: "lantern", text: "流朱提灯，在永寿宫廊下掌灯。", lines: [["流朱", "浣碧，后殿的灯你去点。"]] },
    { hold: "21:00", at: { 0: YS.door }, text: "流朱在正殿门外候着。", lines: [["流朱", "（候着）"]] },
    { hold: "05:00", at: { 0: YS.kangPW }, text: "流朱在西配殿炕上睡下。", lines: [["流朱", "（睡着了）"]] },
  ] });
G({ id: "huanbi", speed: 2.0, gap: 1.6, start: "05:00", members: [P("maid", "浣碧", "永寿宫宫女", { over: { robe: 0x8a9a5a } })],
  steps: [
    { hold: "05:30", at: { 0: YS.kangPW2 }, text: "浣碧起身。", lines: [["浣碧", "（揉揉眼睛）"]] },
    { hold: "06:00", at: { 0: at(-107.4, -718.6, E, "wait") }, text: "浣碧在永寿宫西配殿门口候着。", lines: [["浣碧", "（候着）"]] },
    { walk: "SW_YS~r", v: 1.2, carry: "sweep", text: "浣碧在永寿宫院里洒扫。", lines: [["浣碧", "（扫着）"]] },
    { hold: "18:00", at: { 0: at(-98.6, -727.8, S, "wait") }, text: "浣碧在永寿宫正殿外候着。", lines: [["浣碧", "（候着）"]] },
    { walk: "SW_YS~r", carry: "lantern", text: "浣碧提灯掌灯。", lines: [["浣碧", "灯都点上了。"]] },
    { hold: "05:00", at: { 0: YS.kangPW2 }, text: "浣碧在西配殿炕上睡下。", lines: [["浣碧", "（睡着了）"]] },
  ] });

// ---------------------------------------------------------------- ⑤ 沈眉庄 + 采月 (咸福宫正殿 / 后殿)
const XF = H.xianfu;
G({ id: "meizhuang", speed: 2.0, gap: 1.6, start: "04:30", members: [P("meizhuang", "沈眉庄", "咸福宫"), P("maid", "采月", "咸福宫宫女", { over: { robe: 0x8a7aa8 } })],
  steps: [
    { hold: "04:55", at: { 0: XF.houChair, 1: at(-152.0, -857.2, E) }, text: "沈眉庄起身梳妆，采月伺候。", lines: [["采月", "小主，路远，今儿得早些动身。"]] },
    { walk: "XF_JR", text: "沈眉庄经西二长街、隆福门、景和门往景仁宫晨省。", lines: [["沈眉庄", "咸福宫离景仁宫最远，再晚就失礼了。"]] },
    ...morning(4, "08:52", "09:22", 3, 2, ["沈眉庄赶到景仁宫，在殿前候着。", [["采月", "小主，喘口气再进去。"]], "沈眉庄进殿，向皇后行礼。", [["沈眉庄", "臣妾来迟，请皇后娘娘恕罪。"], ["皇后", "路远，不怪你。"]], "沈眉庄坐在西边。", [["沈眉庄", "（端正坐着）"]]]),
    { walk: "XF_JR~r", text: "晨省散，沈眉庄回咸福宫。", lines: [["采月", "小主走累了吧？"], ["沈眉庄", "不碍事。"]] },
    { hold: "13:30", at: { 0: Object.assign({}, XF.throne, { act: "sit" }), 1: XF.su }, text: "沈眉庄回到咸福宫，在正殿用膳。", lines: [["沈眉庄", "给敬妃娘娘那边也送一碗去。"]] },
    { hold: "18:00", at: { 0: Object.assign({}, XF.throne, { act: "write" }), 1: XF.su }, text: "沈眉庄在咸福宫正殿看书、刺绣。", lines: [["沈眉庄", "这本《诗经》读了好几遍了。"], ["采月", "奴婢去内务府再借几本来？"]] },
    { hold: "04:30", at: { 0: XF.bed, 1: XF.kangHE }, text: "咸福宫熄灯，沈眉庄在后殿安寝。", lines: [["采月", "（吹灯）"]] },
  ] });
// ---------------------------------------------------------------- ⑥ 敬妃 + 宫女 (咸福宫西配殿)
G({ id: "jingfei", speed: 2.0, gap: 1.6, start: "04:40", members: [P("jingfei", "敬妃", "咸福宫"), P("maid", "宫女", "咸福宫 · 敬妃宫女", { over: { robe: 0x5a6a9a } })],
  steps: [
    { hold: "05:25", at: { 0: Object.assign({}, XF.peiChair, { act: "sit" }), 1: at(-162.2, -822.6, E) }, text: "敬妃在西配殿梳妆。", lines: [["宫女", "娘娘，惠贵人那边也起了。"]] },
    { walk: "XFP_JR", text: "敬妃跟在沈眉庄后面往景仁宫晨省。", lines: [["敬妃", "慢些走，别跟太紧。"]] },
    ...morning(5, "09:00", "09:26", 1, 3, ["敬妃到了景仁宫，在殿前候着。", [["宫女", "娘娘，惠贵人刚进去。"]], "敬妃进殿，向皇后行礼。", [["敬妃", "给皇后娘娘请安。"]], "敬妃坐在西边首座。", [["敬妃", "（含笑不语）"]]]),
    { walk: "XFP_JR~r", text: "晨省散，敬妃回咸福宫。", lines: [["宫女", "娘娘，回去先歇一歇。"]] },
    { hold: "18:30", at: { 0: XF.peiChair, 1: at(-162.2, -822.6, E) }, text: "敬妃在西配殿刺绣。", lines: [["敬妃", "这对枕套给温宜公主绣的。"]] },
    { hold: "04:40", at: { 0: XF.peiKang, 1: XF.peiKang2 }, text: "敬妃在西配殿安寝。", lines: [["宫女", "（轻手轻脚放下帘子）"]] },
  ] });

// ---------------------------------------------------------------- ⑦ 安陵容 + 宝鹃 (延禧宫)
const YXG = H.yanxi;
G({ id: "lingrong", speed: 2.0, gap: 1.6, start: "05:00", members: [P("lingrong", "安陵容", "延禧宫"), P("maid", "宝鹃", "延禧宫宫女", { over: { robe: 0xc89aa8 } })],
  steps: [
    { hold: "06:20", at: { 0: YXG.chair, 1: at(146.4, -749.0, E) }, text: "安陵容在延禧宫后殿梳妆。", lines: [["宝鹃", "小主，这件粉的衬您。"], ["安陵容", "太艳了，换件素的。"]] },
    { walk: "YX_JR", text: "安陵容出延禧门，经横巷往景仁宫晨省。", lines: [["安陵容", "早些去，在门外候着。"]] },
    ...morning(0, "07:50", "09:10", 4, 4, ["安陵容先到，在景仁宫正殿外候着。", [["安陵容", "（低头候着）"]], "安陵容进殿，向皇后行礼。", [["安陵容", "嫔妾给皇后娘娘请安。"], ["皇后", "安常在来得最早。"]], "安陵容坐在东边末座。", [["安陵容", "（小心地陪着笑）"]]]),
    { walk: "YX_JR~r", text: "安陵容回延禧宫。", lines: [["宝鹃", "小主今儿得了皇后一句夸。"], ["安陵容", "嘘，回去再说。"]] },
    { hold: "12:30", at: { 0: YXG.chair, 1: at(146.4, -749.0, E) }, text: "安陵容在延禧宫后殿刺绣。", lines: [["安陵容", "这香囊给皇后娘娘绣的。"]] },
    { hold: "13:30", at: { 0: Object.assign({}, YXG.chair, { act: "sit" }), 1: at(146.4, -749.0, E, "tray") }, text: "安陵容在延禧宫用午膳。", lines: [["宝鹃", "小主多用些。"]] },
    { hold: "15:30", at: { 0: YXG.sing, 1: YXG.singB }, text: "安陵容在延禧宫院里练唱。", lines: [["安陵容", "♪ 月儿弯弯照九州 ♪"], ["安陵容", "♪ 几家欢乐几家愁 ♪"], ["宝鹃", "小主的嗓子越发好了。"]] },
    { hold: "19:00", at: { 0: YXG.chair, 1: at(146.4, -749.0, E) }, text: "安陵容在后殿调香、喝茶。", lines: [["安陵容", "这香里少一味，明日再配。"]] },
    { hold: "05:00", at: { 0: YXG.bed, 1: YXG.kangE }, text: "延禧宫熄灯，安陵容安寝。", lines: [["宝鹃", "（吹灯）"]] },
  ] });

// ---------------------------------------------------------------- ⑧ 齐妃 + 翠果 (长春宫)
const CC = H.changchun;
G({ id: "qifei", speed: 2.0, gap: 1.6, start: "04:40", members: [P("qifei", "齐妃", "长春宫主位"), P("maid", "翠果", "长春宫宫女", { over: { robe: 0x6a9a5a } })],
  steps: [
    { hold: "05:00", at: { 0: CC.houChair, 1: at(-151.9, -806.2, E) }, text: "齐妃在长春宫后殿梳妆。", lines: [["齐妃", "三阿哥的功课送来没有？"], ["翠果", "一会儿就送来。"]] },
    { walk: "CC_JR", text: "齐妃出太极门，经凤彩门、龙光门往景仁宫晨省。", lines: [["齐妃", "快些，别又叫华妃抢了先。"]] },
    ...morning(3, "08:31", "09:14", 2, 5, ["齐妃到了景仁宫，在殿前候着。", [["齐妃", "华妃又抢在前头了。"]], "齐妃进殿，向皇后行礼。", [["齐妃", "给皇后娘娘请安。"]], "齐妃坐在东边。", [["齐妃", "娘娘，三阿哥近来读书用功多了。"], ["皇后", "那就好。"]]]),
    { walk: "CC_JR~r", text: "晨省散，齐妃回长春宫。", lines: [["翠果", "娘娘，回去用点心？"]] },
    { hold: "13:30", at: { 0: Object.assign({}, CC.throne, { act: "sit" }), 1: CC.su }, text: "齐妃在长春宫用午膳。", lines: [["齐妃", "这桂花糕给三阿哥留着。"]] },
    { hold: "19:00", at: { 0: Object.assign({}, CC.throne, { act: "write" }), 1: CC.su }, text: "齐妃在长春宫做针线。", lines: [["齐妃", "这件小袄冬天正好穿。"]] },
    { hold: "04:40", at: { 0: CC.bed, 1: CC.kangHE }, text: "长春宫熄灯，齐妃安寝。", lines: [["翠果", "（放下帐子）"]] },
  ] });

// ---------------------------------------------------------------- ⑨ 端妃 + 吉祥 (太极殿西配殿 · 延庆殿替代)
const TJ = H.taiji;
G({ id: "duanfei", speed: 2.0, gap: 1.6, start: "06:00", members: [P("duanfei", "端妃", "延庆殿（太极殿西配殿代）"), P("maid", "吉祥", "端妃宫女", { over: { robe: 0x8a8070 } })],
  steps: [
    { hold: "08:00", at: { 0: Object.assign({}, TJ.chair, { act: "sit" }), 1: at(-162.6, -722.4, E) }, text: "端妃称病不去晨省，在屋里喝药。", lines: [["吉祥", "娘娘，药不烫了。"], ["端妃", "（咳了两声）搁着吧。"]] },
    { walk: "TJP_YH", text: "端妃扶着吉祥，慢慢往御花园晒太阳。", lines: [["端妃", "躺久了，出去走走。"], ["吉祥", "娘娘扶着奴婢。"]] },
    { hold: "11:30", at: { 0: at(-37, -869.5, S, "stand"), 1: at(-35.0, -868.6, -0.6, "wait") }, text: "端妃在御花园里晒太阳、看梅花。", lines: [["端妃", "这园子，比屋里暖和。"], ["吉祥", "娘娘脸色好些了。"]] },
    { walk: "TJP_YH~r", text: "端妃回太极殿西配殿歇着。", lines: [["吉祥", "娘娘慢些。"]] },
    { hold: "20:00", at: { 0: TJ.chair, 1: at(-162.6, -722.4, E) }, text: "端妃在屋里看书，吉祥煎药。", lines: [["端妃", "外头的事，听听就罢了。"]] },
    { hold: "06:00", at: { 0: TJ.kang, 1: TJ.kang2 }, text: "端妃早早歇下。", lines: [["吉祥", "（守着炉子打盹）"]] },
  ] });

// ---------------------------------------------------------------- ⑩ 御花园 园户太监 ×2 (洒扫、浇花、掌灯、值宿)
G({ id: "yuanhu1", speed: 2.0, gap: 1.6, start: "05:00", members: [P("eunuch", "太监", "御花园园户", { over: { robe: 0x4a5a4a } })],
  steps: [
    { walk: "YH_L", v: 1.2, carry: "sweep", text: "园户太监在御花园里洒扫甬路。", lines: [["太监", "（扫着）"]] },
    { walk: "YH_L", v: 1.2, carry: "sweep", text: "园户太监在御花园里洒扫甬路。", lines: [["太监", "绛雪轩前头再扫一遍。"]] },
    { hold: "12:00", at: { 0: at(-22.5, -862, W, "lowhead") }, text: "园户太监在花池边修剪花木。", lines: [["太监", "这几盆茶花得挪到暖处。"]] },
    { hold: "17:00", at: { 0: at(-52, -855, E, "wait") }, text: "园户太监候在御花园西路。", lines: [["太监", "（候着）"]] },
    { walk: "YH_L", carry: "lantern", text: "园户太监提灯，在御花园里掌灯。", lines: [["太监", "亭子里的灯也点上。"]] },
    { hold: "05:00", at: { 0: at(-8.5, -867.5, S, "wait") }, text: "园户太监在天一门外值宿。", lines: [["太监", "（裹紧了衣裳）"]] },
  ] });
G({ id: "yuanhu2", speed: 2.0, gap: 1.6, start: "05:00", members: [P("eunuch", "太监", "御花园园户", { over: { robe: 0x5a5a4a } })],
  steps: [
    { hold: "06:00", at: { 0: at(8.5, -867.5, S, "wait") }, text: "园户太监在天一门外值宿。", lines: [["太监", "（揉揉眼睛）天亮了。"]] },
    { walk: "YH_LE", v: 1.2, carry: "sweep", text: "园户太监在御花园东路洒扫。", lines: [["太监", "（扫着）"]] },
    { hold: "13:00", at: { 0: at(22.5, -862, E, "lowhead") }, text: "园户太监在花池边浇花。", lines: [["太监", "今儿日头好，水少浇些。"]] },
    { hold: "18:00", at: { 0: at(52, -855, W, "wait") }, text: "园户太监候在御花园东路。", lines: [["太监", "（候着）"]] },
    { walk: "YH_LE", carry: "lantern", text: "园户太监提灯，在御花园东路掌灯。", lines: [["太监", "灯点齐了。"]] },
    { hold: "05:00", at: { 0: at(8.5, -867.5, S, "wait") }, text: "园户太监在天一门外值宿。", lines: [["太监", "（裹紧了衣裳）"]] },
  ] });

// ---------------------------------------------------------------- ⑪ 侍卫 乾清门班 4 (二期线) / 太和门 2 / 宁寿宫 2
const ROW = [9, 6, -6, -9].map((x) => at(x, -602.5, S, "stand"));
G({ id: "guard", speed: 2.4, gap: 2.0, start: "07:00", members: [0, 1, 2, 3].map((i) => P("guard", i ? "侍卫" : "侍卫领班", "乾清门侍卫")),
  steps: [
    { hold: "09:00", at: { 0: ROW[0], 1: ROW[1], 2: ROW[2], 3: ROW[3] }, text: "侍卫在乾清门前分列两侧，皇帝御门听政。", lines: [["侍卫领班", "（肃立，不出声）"]] },
    { walk: ["G2", "G3"], text: "侍卫交班，经外朝东路往午门城墙换防、巡城。", lines: [["侍卫领班", "走甬道边上，别冲撞了外朝办事的官员。"], ["侍卫", "嗻。"], ["侍卫", "马道上结了霜，脚下当心。"]] },
    { hold: "18:30", text: "侍卫在午门城台站岗。", lines: [["侍卫领班", "天黑了，城上的灯笼都点起来。"]] },
    { walk: ["G4", "G1"], text: "侍卫下城回乾清门，再沿东西一长街巡夜。", lines: [["侍卫领班", "夜里过外朝，脚步放轻。"], ["侍卫", "长街无事，各宫门都落了锁。"]] },
    { hold: "07:00", at: { 0: at(20, -603.5, S, "stand"), 1: at(18, -603.5, S, "stand"), 2: at(16, -603.5, S, "stand"), 3: at(14, -603.5, S, "stand") }, text: "侍卫在乾清门前值守。", lines: [["侍卫领班", "卯时换班，乾清门一切如常。"]] },
  ] });
G({ id: "thmguard", speed: 2.4, gap: 2.0, start: "05:00", members: [0, 1].map((i) => P("guard", i ? "侍卫" : "侍卫", "太和门侍卫")),
  steps: [
    { hold: "15:00", at: { 0: at(-5.5, -83.6, S, "stand"), 1: at(5.5, -83.6, S, "stand") }, text: "太和门侍卫在内金水桥南把守御路桥。", lines: [["侍卫", "（按刀肃立）"]] },
    { walk: "THM", text: "太和门侍卫申时换防，过内金水桥绕太和门广场巡查一圈。", lines: [["侍卫", "东西两边的门都看过了。"]] },
    { hold: "05:00", at: { 0: at(-5.5, -83.6, S, "stand"), 1: at(5.5, -83.6, S, "stand") }, text: "太和门侍卫在内金水桥南把守御路桥。", lines: [["侍卫", "（按刀肃立）"]] },
  ] });
const NSA = at(291.0, -555.5, S, "stand"), NSB = at(295.4, -555.5, S, "stand");
G({ id: "nsguard", speed: 2.4, gap: 2.0, start: "05:00", members: [0, 1].map(() => P("guard", "侍卫", "宁寿宫侍卫")),
  steps: [
    ...[["07:00", "09:30"], ["12:00", "14:30"], ["17:00", "19:30"], ["22:00", "00:30"]].flatMap(([t, n]) => [
      { hold: t, at: { 0: NSA, 1: NSB }, text: "宁寿宫侍卫在皇极门前值守。", lines: [["侍卫", "（肃立）"]] },
      { walk: "NS", text: "宁寿宫侍卫巡查：皇极门、宁寿门、养性门一路往北。", lines: [["侍卫", "宁寿宫这边空着，更要看紧。"]] },
      { hold: n, at: { 0: at(291.4, -807.5, N, "stand"), 1: at(295.4, -807.5, N, "stand") }, text: "宁寿宫侍卫在乐寿堂前站一站，再往回巡。", lines: [["侍卫", "这边无事。"]] },
      { walk: "NS~r", text: "宁寿宫侍卫往回巡查到皇极门。", lines: [["侍卫", "回皇极门。"]] },
    ]),
    { hold: "05:00", at: { 0: NSA, 1: NSB }, text: "宁寿宫侍卫在皇极门前值守。", lines: [["侍卫", "（肃立）"]] },
  ] });

// ---------------------------------------------------------------- ⑫ 御膳房送膳队 6 (二期线；三处宫门前列队交膳，领头不变)
const MEAL = { robe: 0x2f5753, robeP: "plain", motif: 0x37625e, coat: 0x223230, coatLen: 0.62, coatP: "plain", coatTrim: 0x223230, cuff: 0x2f5753, hatTop: 0x9a8a5a, prop: "tray" };
// at each 宫门 (a dead end) the column steps aside 2 m from its own track, so the leader can walk back past it and the rest fall in behind
const aside = (pts, yaw, act) => pts.reduce((o, p, k) => ((o[k + 1] = at(p[0], p[1], yaw, act)), o), {});
const along = (e, u, n, gap) => [1, 2, 3, 4, 5].map((k) => [+(e[0] - u[0] * gap * k + n[0]).toFixed(2), +(e[1] - u[1] * gap * k + n[1]).toFixed(2)]);
G({ id: "meal", speed: 2.4, gap: 2.2, start: "07:37", carry: "tray",
  members: [0, 1, 2, 3, 4, 5].map((i) => P("supeisheng", i ? "太监" : "送膳太监", i ? "御膳房" : "御膳房 · 送膳队", { over: MEAL })),
  steps: [
    { walk: "M1", text: "御膳房送膳队捧食盒出膳房，经景运门、乾清门广场、内右门、西一长街往养心殿。", lines: [["送膳太监", "食盒捂严实了，别让菜凉了。"], ["太监", "嗻。"]] },
    { hold: "11:30", at: Object.assign(aside(along([-104, -673], [0.485, -0.874], [-2.1, -1.16], 2.2), N, "stand"), { 0: at(-106.0, -674.2, N, "present") }), text: "送膳队在养心殿前院传膳。", lines: [["送膳太监", "御膳到——"]] },
    { walk: "M2", text: "送膳队出养心殿，经西一长街往永寿宫送膳。", lines: [["送膳太监", "下一处永寿宫，脚下快些。"]] },
    { hold: "13:25", at: Object.assign(aside(along([-95.4, -707.6], [-1, 0], [0, 1.5], 2.2), N, "stand"), { 0: at(-95.4, -708.9, N, "present") }), text: "送膳队在永寿门外交膳，候皇帝仪驾过了西一长街再走。", lines: [["送膳太监", "皇上的仪驾要过长街，都靠边候着。"]] },
    { walk: "M3", text: "送膳队经内右门、乾清门广场、内左门、东一长街往景仁宫送膳。", lines: [["太监", "景仁宫的是素膳，别拿错了。"], ["送膳太监", "错不了。"]] },
    { hold: "16:15", at: Object.assign(aside(along([92.4, -707.6], [1, 0], [0, 1.5], 2.2), N, "stand"), { 0: at(92.4, -708.9, N, "present") }), text: "送膳队在景仁门外交膳。", lines: [["送膳太监", "景仁宫的膳到了，请姑姑验看。"]] },
    { walk: "M4", text: "送膳队空着食盒，经内左门、景运门回御膳房。", lines: [["太监", "今儿各处都送到了。"]] },
    { hold: "07:37", at: aside(along([212, -480], [0, -1], [2.0, 0], 2.2), N, "stand"), text: "御膳房里备膳，送膳太监候着。", lines: [["送膳太监", "明儿的早膳单子先誊一份。"]] },
  ] });

// ---------------------------------------------------------------- ⑬ 打更太监 ×2 (景运门)
const WATCH = { robe: 0x24343a, robeP: "plain", motif: 0x2c3e44, coat: 0x1a2428, coatLen: 0.6, coatP: "plain", coatTrim: 0x1a2428, cuff: 0x24343a, hatTop: 0x5a5a5a, prop: "lantern" };
G({ id: "dageng_e", speed: 2.4, gap: 1.6, start: "19:00", carry: "lantern", members: [P("eunuch", "打更太监", "景运门 · 东路", { over: WATCH })],
  steps: [
    { walk: "DG_E", text: "打更太监提灯巡东一长街、东二长街，过御花园，敲梆报更。", lines: [["打更太监", "（梆——梆——）天干物燥，小心火烛。"], ["打更太监", "（梆——梆——梆——）三更天，各宫门户关好。"]] },
    { hold: "01:10", at: { 0: at(101.75, -578.0, W, "wait") }, text: "打更太监回景运门报更、换口气。", lines: [["打更太监", "（梆——）"]] },
    { walk: "DG_E", text: "打更太监提灯再巡东路长街，直到天亮。", lines: [["打更太监", "（梆——梆——梆——梆——）四更天，平安无事。"], ["打更太监", "（梆——梆——梆——梆——梆——）五更了。"]] },
    { hold: "19:00", at: { 0: at(101.75, -578.0, W, "wait") }, text: "打更太监白天在景运门值房歇着。", lines: [["打更太监", "（靠着门框打盹）"]] },
  ] });
G({ id: "dageng_w", speed: 2.4, gap: 1.6, start: "19:05", carry: "lantern", members: [P("eunuch", "打更太监", "景运门 · 西路", { over: WATCH })],
  steps: [
    { walk: "DG_W", text: "打更太监提灯巡西一长街、西二长街，过御花园，敲梆报更。", lines: [["打更太监", "（梆——梆——）天干物燥，小心火烛。"], ["打更太监", "（梆——梆——梆——）三更天，各宫门户关好。"]] },
    { hold: "05:00", at: { 0: at(-62.6, -616.0, E, "wait") }, text: "打更太监守在内右门边，按时辰敲梆报更。", lines: [["打更太监", "（梆——梆——梆——梆——）四更天，平安无事。"], ["打更太监", "（梆——梆——梆——梆——梆——）五更了，收更。"]] },
    { walk: "NY_JYM", text: "天亮收更，打更太监回景运门。", lines: [["打更太监", "回去睡一觉。"]] },
    { hold: "19:05", at: { 0: at(101.75, -583.4, W, "wait") }, text: "打更太监白天在景运门值房歇着。", lines: [["打更太监", "（靠着门框打盹）"]] },
  ] });

// ---------------------------------------------------------------- ⑭ 大臣 ×4 (午门候朝 → 乾清门跪奏 → 出宫) / 军机大臣 ×2 (乾清门 → 养心殿召见 → 军机处)
const MIN = (top) => ({ robe: 0x2a3550, robeP: "cloud", motif: 0x334166, coat: 0x1b2236, coatLen: 0.75, coatP: "tuan", coatTrim: 0x1b2236, cuff: 0x2a3550, hatTop: top, beads: 0x6a3a2a });
const kneelQQM = (x, z) => at(x, z, N, "kowtow");
G({ id: "ministers", speed: 2.4, gap: 1.8, start: "01:00", members: [0, 1, 2, 3].map((i) => P("minister", "大臣", i ? "部院大臣" : "大臣 · 领班", { over: MIN(i < 2 ? 0xc8302a : 0x2a5ad0) })),
  steps: [
    { hold: "03:10", at: { 0: at(-10, -64.5, N, "wait"), 1: at(-12, -64.5, N, "wait"), 2: at(-14, -64.5, N, "wait"), 3: at(-16, -64.5, N, "wait") }, text: "大臣们在午门内候朝，等宫门开。", lines: [["大臣", "今日御门听政，河工的折子在谁手里？"], ["大臣", "在下带着。"]] },
    { walk: "WM_QQM", text: "大臣们过内金水桥、贞度门、中右门、后右门，往乾清门候驾。", lines: [["大臣", "噤声，前头就是乾清门了。"]] },
    { hold: "07:58", at: { 0: at(3, -596.0, N, "wait"), 1: at(1, -596.0, N, "wait"), 2: at(-1, -596.0, N, "wait"), 3: at(-3, -596.0, N, "wait") }, text: "大臣们在乾清门广场排班候驾。", lines: [["大臣", "（垂手肃立）"]] },
    { hold: "09:16", at: { 0: kneelQQM(3, -596.0), 1: kneelQQM(1, -596.0), 2: kneelQQM(-1, -596.0), 3: kneelQQM(-3, -596.0) }, text: "乾清门御门听政，大臣分班跪奏。", lines: [["大臣", "臣有本奏：直隶河工请拨银两。"], ["皇帝", "准。"]] },
    { walk: "QQM_WM", text: "听政毕，大臣们出后左门，经外朝东路回午门。", lines: [["大臣", "今日的旨意，回衙门就办。"]] },
    { hold: "14:10", at: { 0: at(10, -64.5, S, "wait"), 1: at(12, -64.5, S, "wait"), 2: at(14, -64.5, S, "wait"), 3: at(16, -64.5, S, "wait") }, text: "大臣们在午门内整衣，预备出宫。", lines: [["大臣", "诸位明日见。"]] },
    { hold: "01:00", at: [0, 1, 2, 3].reduce((o, k) => ((o[k] = at(9.5 + k * 1.6, -41.5, S, "wait", { hide: true })), o), {}),
      text: "大臣们已出午门回府（夜里不在宫中）。", lines: [] },
  ] });
G({ id: "junji", speed: 2.4, gap: 1.8, start: "07:00", members: [0, 1].map((i) => P("minister", "军机大臣", "军机处", { over: MIN(0xc8302a) })),
  steps: [
    { hold: "07:20", at: { 0: at(-87.0, -600.6, S, "wait"), 1: at(-90.2, -600.6, S, "wait") }, text: "军机大臣在军机处值房办事。", lines: [["军机大臣", "折子都齐了。"]] },
    { walk: "JJ_QQM", text: "军机大臣从军机处往乾清门。", lines: [["军机大臣", "今日西北的军报要先奏。"]] },
    { hold: "09:16", at: { 0: kneelQQM(-4, -599.8), 1: kneelQQM(-4, -601.6) }, text: "军机大臣在乾清门前跪奏。", lines: [["军机大臣", "西北军报到了，请皇上过目。"]] },
    { walk: "QQM_YXD", text: "军机大臣奉召，经内右门、遵义门往养心殿。", lines: [["军机大臣", "皇上叫起了。"]] },
    { hold: "11:10", at: { 0: at(-109.8, -681.0, N, "kneel"), 1: at(-107.4, -681.0, N, "kneel") }, text: "军机大臣在养心殿跪奏西北军务。", lines: [["军机大臣", "臣等已拟了三条，请皇上圣裁。"]] },
    { hold: "11:48", at: { 0: at(-109.8, -681.0, N, "wait"), 1: at(-107.4, -681.0, N, "wait") }, text: "军机大臣在养心殿候旨，皇上用膳。", lines: [["军机大臣", "（垂手候着）"]] },
    { walk: "YXD_JJ", text: "军机大臣退出养心殿，回军机处拟旨。", lines: [["军机大臣", "回去就拟旨，申时前递上去。"]] },
    { hold: "07:00", at: { 0: at(-87.0, -600.6, S, "wait"), 1: at(-90.2, -600.6, S, "wait") }, text: "军机大臣在军机处值房办事、值宿。", lines: [["军机大臣", "这一道旨意再誊一遍。"]] },
  ] });
// NPC 四期 (hark2): spot makers and seats for the episode scenes (js/npcevents.js)
export { at, chair, throne, bedX, kangZ, JR, jrSeat, jrKneel, P as person, MIN as ministerLook, PI };
