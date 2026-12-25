// NPC 四期 (hark2, 2026-12-20): 10 集事件轮换 — 每天演 1 集，10 天一轮，周而复始 (docs/npc-script.md 事件集; docs/npc/phase4.md).
// Data only; js/npcday.js buildDays() turns it into one track per person per day, js/npc.js draws it and runs the captions.
//   SCENES   — each episode's 时辰, 地点, and its beats (time, what happens, the lines). Times are 宫中 game time on the scene's day.
//   TEMPS    — people the episodes need who are not in the 三期 cast (秀女, 余莺儿, 太医, 祺嫔, 仪仗, 新帝 …): off stage (hidden) except on
//              their days, when they walk on, play their part and walk off again.
//   daySteps(g, d) — day d (0…9) of group g: null = the 三期 day unchanged; else the steps of that day (the 三期 steps with the episode
//              spliced in: the people taking part leave their day, walk to the scene, play it, walk back and pick their day up again).
// Day d runs from each group's start time on calendar day d (episode d + 1). The 翻牌 rotation (who goes to 养心殿 at night) is here too.
// Places come from the game's own data (tools/npc4/rdef4.mjs anchors, tools/npc3/dump.json furniture, js/binterior.js thrones); every
// line of dialogue is an original summary written for this game (AI 生成), not script text — the famous lines are only paraphrased.
import { GROUPS, H, at, chair, throne, bedX, JR, jrSeat, person as P, ministerLook } from "./npccast.js";
import { mkPath } from "./npcday.js";

const PI = Math.PI, E = PI / 2, W = -PI / 2, N = PI, S = 0;
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const base = (id) => GROUPS.find((g) => g.id === id).steps;
const re = (st, o) => Object.assign({}, st, o);                      // a 三期 step with a new hold time / text / spots
const hid = (x, z, y, yaw = S) => at(x, z, yaw, "wait", { p: [x, z, y], hide: true, warp: true });   // off stage (hidden; jumps there unseen)
const off = (sp) => Object.assign({}, sp, { hide: true });            // hidden where it stands (the 驾崩 / 一丈红 fade-out)
const seatAt = (x, z, floor, yaw) => ({ p: [+(x - Math.sin(yaw) * 0.1).toFixed(3), +(z - Math.cos(yaw) * 0.1).toFixed(3), +(floor + 0.02).toFixed(3)], yaw, act: "sit", seat: true, app: [+(x + Math.sin(yaw) * 0.62).toFixed(2), +(z + Math.cos(yaw) * 0.62).toFixed(2)] });   // NPC 四期 道具椅 (seat 0.5 m)
const YX = H.yangxin, JRH = H.jingren, YK = H.yikun, YS = H.yongshou, XF = H.xianfu, YXG = H.yanxi;
const JINXI_HOME = bedX([-87.825, -757.75, -83.905, -755.85], 1.06);   // 槿汐: 永寿宫后殿东炕 (dump.json) when 甄嬛 sleeps at home
const OUTSIDE_YXD = at(-106.6, -672.2, S, "wait");                     // 侍寝: the maid waits outside 养心殿 (三期 槿汐 spot)

// ================================================================================================ scenes (beats: t = start; a beat lasts to the next)
// sc = 时辰; place = 地点 for the caption; at / r = where the caption takes over when the player is near (page x, z; m).
export const SCENES = [
  { id: "s10b", ep: 10, day: 0, title: "皇帝驾崩 · 天亮新帝登基", sc: "卯", place: "太和殿", at: [0, -390], r: 60, end: "05:50",
    note: "（上一轮第十集的尾声：前夜皇帝驾崩，天亮新帝在太和殿登基。礼成之后，十集一轮演毕，宫中周而复始——新一轮从选秀开始，皇帝复位。）",
    beats: [
      { t: "05:05", text: "天将亮，文武百官在太和殿月台上排班候驾。", lines: [["大臣", "（整衣肃立，不敢出声）"], ["大臣", "新君就要升殿了。"]] },
      { t: "05:15", text: "新帝升殿，登上地平，坐上太和殿宝座。", lines: [["大臣", "（低声）都跪下。"], ["新帝", "（端坐宝座，环视殿下）"]] },
      { t: "05:23", text: "百官三跪九叩，山呼万岁。", lines: [["大臣", "（三跪九叩）万岁，万岁，万万岁！"], ["官员", "（随班叩首）"]] },
      { t: "05:33", text: "新帝宣示即位诏书（大意）。", lines: [["新帝", "（大意：遵先帝遗命继位，与众卿共守江山）"], ["大臣", "臣等遵旨。"]] },
      { t: "05:41", text: "礼成，百官退下。十集一轮演毕，新一轮开始，皇帝复位。", lines: [["新帝", "（起身回宫）"], ["大臣", "（退出月台）"]] },
    ] },
  { id: "s1", ep: 1, day: 0, title: "选秀", sc: "辰", place: "体元殿北 · 长春宫院", at: [-150.1, -771], r: 45, end: "09:00",
    beats: [
      { t: "08:23", text: "秀女们在体元殿北列队，皇帝升座，皇后、华妃左右陪坐。", lines: [["苏培盛", "秀女依次上前，听唱名。"], ["皇后", "皇上，这一批都是官家的女儿。"]] },
      { t: "08:29", text: "夏冬春出列行礼，留了牌子。", lines: [["苏培盛", "（唱名）夏冬春。"], ["华妃", "（轻笑）这身衣裳倒是鲜亮。"], ["皇帝", "留牌子吧。"]] },
      { t: "08:35", text: "唱到甄嬛，甄嬛出列跪拜。", lines: [["苏培盛", "（唱名）甄嬛。"], ["甄嬛", "臣女甄嬛，恭请皇上、皇后娘娘金安。"]] },
      { t: "08:42", text: "皇帝问她名字，甄嬛以一句古诗作答，不卑不亢。", lines: [["皇帝", "嬛字怎么解？"], ["甄嬛", "（以古诗里的一句作答，说得落落大方）"], ["皇后", "名字取得雅致。"]] },
      { t: "08:49", text: "皇帝留了甄嬛的牌子，赐花。", lines: [["皇帝", "留牌子，赐花。"], ["苏培盛", "甄氏，留牌子——"], ["甄嬛", "谢皇上恩典。"]] },
      { t: "08:55", text: "选秀礼毕，秀女退下，帝后起驾。", lines: [["苏培盛", "起驾——"], ["华妃", "（瞥了甄嬛一眼）"]] },
    ] },
  { id: "s2", ep: 2, day: 1, title: "倚梅园", sc: "戌", place: "御花园 · 梅树下（雪夜）", at: [-40, -852], r: 45, end: "20:22", snow: true,
    beats: [
      { t: "19:51", text: "雪夜，甄嬛独自来到梅树下，把小像挂上梅枝许愿。", lines: [["（雪夜）", "（雪落无声，梅花覆着一层白）"], ["甄嬛", "（低声许愿：愿梅花经得住这场风雪）"]] },
      { t: "19:58", text: "皇帝夜里路过，循声驻足，隔着梅树问是谁。甄嬛不肯露面，悄悄走开。", lines: [["皇帝", "什么人在那里？"], ["甄嬛", "（只说自己是这里的宫女，转身避开）"]] },
      { t: "20:06", text: "余莺儿跑来跪下，冒认方才许愿的人是她。", lines: [["余莺儿", "（跑来跪下）奴婢……方才是奴婢在这里祈福。"], ["皇帝", "抬起头来。"]] },
      { t: "20:14", text: "皇帝未辨真假，起驾回养心殿。", lines: [["苏培盛", "皇上，雪下大了，回宫吧。"], ["皇帝", "（又看了一眼梅树）走吧。"]] },
    ] },
  { id: "s3", ep: 3, day: 2, title: "秋千初见", sc: "未", place: "御花园 · 秋千架", at: [-32, -853], r: 45, end: "14:50",
    beats: [
      { t: "14:10", text: "甄嬛在御花园荡秋千，槿汐远远候着。", lines: [["甄嬛", "（秋千越荡越高，笑出了声）"], ["槿汐", "小主当心些。"]] },
      { t: "14:22", text: "皇帝路过，停下脚步看了一会儿。", lines: [["苏培盛", "皇上，那边是……"], ["皇帝", "别出声。"]] },
      { t: "14:30", text: "皇帝走近搭话，甄嬛下了秋千行礼。", lines: [["皇帝", "秋千荡得这样高，不怕么？"], ["甄嬛", "（下了秋千，福了一福）"]] },
      { t: "14:37", text: "两人说起园中花木与诗书，甄嬛应对从容。", lines: [["甄嬛", "（谈起园里的花木，应对从容）"], ["皇帝", "（笑）你倒有趣。"]] },
      { t: "14:44", text: "皇帝往钦安殿去了，甄嬛目送。", lines: [["皇帝", "改日再来看你荡秋千。"], ["甄嬛", "（低头不语）"]] },
    ] },
  { id: "s4", ep: 4, day: 3, title: "一丈红", sc: "巳", place: "翊坤宫正殿前", at: [-94, -777], r: 40, end: "10:28",
    beats: [
      { t: "09:50", text: "华妃坐在正殿前，夏冬春被押进来跪下。", lines: [["华妃", "就是你，在宫道上冲撞本宫？"], ["夏冬春", "娘娘，嫔妾不是有意的！"]] },
      { t: "09:58", text: "甄嬛、沈眉庄赶到，跪下求情。", lines: [["甄嬛", "娘娘息怒，夏常在初入宫，不懂规矩。"], ["沈眉庄", "求娘娘从轻发落。"]] },
      { t: "10:06", text: "华妃不听，赏了夏冬春「一丈红」。", lines: [["华妃", "宫里的规矩，总得有人教。赏她一丈红。"], ["周宁海", "嗻。"]] },
      { t: "10:12", text: "太监上前拖人，夏冬春倒在地上——此处不作呈现，画面淡出。", lines: [["（字幕）", "（此处不作呈现，画面淡出）"], ["颂芝", "娘娘，外头风大，进去吧。"]] },
      { t: "10:20", text: "众人散去，甄嬛扶着沈眉庄离开翊坤宫。", lines: [["沈眉庄", "（脸色发白）走吧。"], ["甄嬛", "（扶着她，一路无话）"]] },
    ] },
  { id: "s5", ep: 5, day: 4, title: "眉庄假孕", sc: "午", place: "咸福宫", at: [-149.8, -828], r: 40, end: "12:36",
    beats: [
      { t: "11:40", text: "太医在咸福宫正殿跪着给沈眉庄请脉。", lines: [["太医", "小主的脉象……臣再诊一诊。"], ["沈眉庄", "（神色不安）"]] },
      { t: "11:52", text: "华妃带人进咸福宫搜宫。", lines: [["华妃", "奉命查一查咸福宫的药渣。"], ["采月", "娘娘，这……"]] },
      { t: "12:04", text: "沈眉庄出殿跪辩，太医也跪在一旁。", lines: [["沈眉庄", "臣妾冤枉，臣妾也是被人蒙骗。"], ["华妃", "药渣、脉案都在这儿，还要辩？"]] },
      { t: "12:16", text: "皇帝驾到，看过证据，拂袖。", lines: [["皇帝", "（看过证据，一言不发）"], ["皇帝", "（拂袖）禁足咸福宫，好好反省。"]] },
      { t: "12:26", text: "皇帝离去，华妃随后离开，沈眉庄跪在院中久久不起。", lines: [["沈眉庄", "（伏在地上）"], ["采月", "小主，快起来吧……"]] },
    ] },
  { id: "s6", ep: 6, day: 5, title: "滴血认亲", sc: "辰", place: "景仁宫正殿", at: [93.4, -735], r: 35, end: "09:20",
    beats: [
      { t: "08:42", text: "晨省未散，皇帝驾临景仁宫升座，皇后起身侍立。", lines: [["苏培盛", "皇上驾到——"], ["皇后", "（起身让座）皇上请上座。"]] },
      { t: "08:48", text: "祺嫔进殿跪下，当众指认甄嬛。", lines: [["祺嫔", "臣妾有要事禀报，事关皇家血脉！"], ["华妃", "（冷笑）哦？说来听听。"]] },
      { t: "08:56", text: "太监捧来一碗清水，放在殿中。", lines: [["祺嫔", "请滴血验亲，一验便知。"], ["皇帝", "……准。"]] },
      { t: "09:02", text: "众人环坐，甄嬛镇定应对。", lines: [["甄嬛", "臣妾问心无愧，验便是了。"], ["甄嬛", "（只请皇上先看看这碗水干不干净）"]] },
      { t: "09:08", text: "水里有蹊跷，皇后出来圆场。", lines: [["皇后", "（看了一眼碗）这水怕是不干净，今日就到这里吧。"], ["皇帝", "（沉着脸）都散了。"]] },
      { t: "09:14", text: "皇帝起驾离开，祺嫔被带下。", lines: [["苏培盛", "起驾——"], ["祺嫔", "（瘫坐在地）"]] },
    ] },
  { id: "s7", ep: 7, day: 6, title: "熹贵妃回宫", sc: "辰", place: "西一长街 → 永寿宫", at: [-94.9, -722], r: 45, end: "09:00",
    route: [[-65.4, -626.5], [-66, -704], [-95.4, -708]],   // the procession: 内右门内 → 西一长街 → 永寿门 (caption near any point of it)
    beats: [
      { t: "07:24", text: "熹贵妃回宫：仪仗出内右门，经西一长街、横巷往永寿宫。", lines: [["太监", "熹贵妃娘娘回宫——"], ["槿汐", "娘娘，到长街了。"]] },
      { t: "08:40", text: "甄嬛盛装进永寿宫，仪仗分列两旁。", lines: [["太监", "娘娘进宫门——"], ["甄嬛", "（缓步而入）"]] },
      { t: "08:47", text: "流朱、浣碧跪迎。", lines: [["流朱", "恭迎娘娘回宫！"], ["甄嬛", "都起来吧。"]] },
      { t: "08:51", text: "沈眉庄、敬妃来贺，跪拜行礼。", lines: [["沈眉庄", "恭贺熹贵妃回宫。"], ["敬妃", "娘娘气色比从前更好了。"], ["甄嬛", "姐姐快起来，自家人不必多礼。"]] },
      { t: "08:56", text: "受礼毕，仪仗退出，众人入殿叙话。", lines: [["甄嬛", "进去说话吧。"], ["太监", "（仪仗退出宫门）"]] },
    ] },
  { id: "s8", ep: 8, day: 7, title: "皇后告发", sc: "巳", place: "景仁宫正殿", at: [93.4, -735], r: 35, end: "10:55",
    beats: [
      { t: "10:18", text: "皇帝驾临景仁宫，在一旁坐下；甄嬛跪下。", lines: [["苏培盛", "皇上驾到——"], ["皇后", "皇上怎么这会儿过来了？"]] },
      { t: "10:25", text: "甄嬛跪陈旧事，一桩桩说给皇帝听。", lines: [["甄嬛", "臣妾有几件旧事，不得不说。"], ["甄嬛", "（陈述皇后多年来暗害妃嫔、皇嗣的种种）"]] },
      { t: "10:32", text: "皇后失态，站了起来。", lines: [["皇后", "（站起来）皇上，臣妾……"], ["剪秋", "娘娘！"]] },
      { t: "10:39", text: "皇后说出心里话（概括：她再也扮不了那个贤德的皇后）。", lines: [["皇后", "（大意：这些年一直在扮贤德，如今再也扮不下去了）"], ["皇帝", "（沉默良久）"]] },
      { t: "10:46", text: "皇帝一言不发，起身离开景仁宫。", lines: [["皇帝", "（起身，不再看皇后）"], ["苏培盛", "起驾——"]] },
    ] },
  { id: "s9", ep: 9, day: 8, title: "华妃倒台", sc: "酉", place: "翊坤宫", at: [-94, -777], r: 40, end: "18:32",
    beats: [
      { t: "17:55", text: "苏培盛捧旨到翊坤宫，华妃率宫人跪接。", lines: [["苏培盛", "圣旨到——华妃接旨。"], ["华妃", "（跪下）臣妾接旨。"]] },
      { t: "18:02", text: "苏培盛宣旨（大意）：年家获罪，华妃降位。", lines: [["苏培盛", "（宣读旨意大意：年氏一族获罪，华妃降位，仍居翊坤宫）"]] },
      { t: "18:10", text: "华妃不肯相信，追问皇上。", lines: [["华妃", "皇上……皇上当真一点旧情都不念？"], ["苏培盛", "娘娘，奴才只是传旨。"]] },
      { t: "18:16", text: "宫人奉命撤走殿前的欢宜香炉。", lines: [["苏培盛", "皇上吩咐，这欢宜香往后不必再点了。"], ["华妃", "（望着香炉被抬走，怔住了）"]] },
      { t: "18:24", text: "苏培盛回养心殿复命，华妃仍跪在院中。", lines: [["颂芝", "娘娘，起来吧……"], ["华妃", "（一动不动）"]] },
    ] },
  { id: "s10", ep: 10, day: 9, title: "皇帝驾崩", sc: "子", place: "养心殿西次间", at: [-114, -684], r: 35, end: "00:20",
    beats: [
      { t: "23:20", text: "皇帝病重卧床，甄嬛坐在床边守夜，苏培盛跪在一旁。", lines: [["苏培盛", "（低声）太医说，就在今夜了。"], ["甄嬛", "你们都退远些。"]] },
      { t: "23:35", text: "皇帝昏沉中，与甄嬛说了几句旧话。", lines: [["皇帝", "（气息微弱，问起当年御花园的秋千）"], ["甄嬛", "（握着皇帝的手，不答）"]] },
      { t: "23:50", text: "子正时分，皇帝驾崩。", lines: [["甄嬛", "（替皇帝掖好被角）"], ["苏培盛", "皇上——"]] },
      { t: "00:00", text: "丧钟敲响。", lines: [["（钟声）", "（钟声：咚——咚——咚——）"], ["苏培盛", "（叩首）皇上驾崩了——"]] },
      { t: "00:10", text: "甄嬛起身传话：各宫守灵，天亮请新君登基。", lines: [["甄嬛", "传话出去，各宫守灵。天亮以后，请新君登基。"]] },
    ] },
];
// scene time → minutes on its day (times before the first beat are after midnight: the 子时 scene runs 23:20 → 00:20)
for (const s of SCENES) {
  const t0 = hm(s.beats[0].t), m = (t) => { const v = hm(t); return v < t0 - 60 ? v + 1440 : v; };
  for (const b of s.beats) b.m = m(b.t); s.m0 = s.beats[0].m; s.m1 = m(s.end);
}
const SC = Object.fromEntries(SCENES.map((s) => [s.id, s]));
export const EPISODES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => SCENES.find((s) => s.ep === n && s.day === n - 1));
// the scene running at absolute game minute A (A = calendar day × 1440 + minute), or null
export function sceneAt(A) {
  for (const s of SCENES) { for (const k of [0, 1]) { const d0 = Math.floor(A / 1440) - k, D = ((d0 % 10) + 10) % 10; if (D !== s.day) continue; const t = A - d0 * 1440; if (t >= s.m0 && t < s.m1) return s; } }
  return null;
}
export function beatAt(s, A) { const t = ((A % 1440) + 1440) % 1440, tt = t < s.m0 - 60 ? t + 1440 : t; let i = 0; while (i + 1 < s.beats.length && s.beats[i + 1].m <= tt) i++; const b = s.beats[i], e = i + 1 < s.beats.length ? s.beats[i + 1].m : s.m1; return { i, b, u: Math.max(0, Math.min(0.999, (tt - b.m) / (e - b.m))) }; }
// props that come and go with the episodes (shown / with a collider only in these windows; js/npc.js and tools/npc4 read this)
export const EV_PROPS = {
  ccChairs: { day: 0, from: "07:50", to: "09:25", seats: [[-152.6, -775.4, S], [-150.1, -775.9, S], [-147.6, -775.4, S]], floor: 0.12 },   // 选秀 坐椅 ×3 (体元殿北)
  ykChair: { day: 3, from: "09:30", to: "10:45", seats: [[-94.0, -779.6, S]], floor: 0.12 },   // 一丈红 华妃坐椅
  censer: { at: [-101.0, -780.0], floor: 0.12, gone: { day: 8, from: "18:20" }, goneDay: 9 },   // 翊坤宫殿前 欢宜香炉: 撤走后到本轮结束
  swing: { at: [-32.0, -856.0], floor: 0.0 },   // 御花园 秋千架 (常设)
  snow: { day: 1, from: "19:40", to: "20:30", at: [-40, -852], r: 22, lamps: [[-44.5, -850.0], [-38.0, -858.5]] },   // 倚梅园 雪 (局部落雪，不改天空)
};
export const evWindow = (p, A) => { const d = ((Math.floor(A / 1440) % 10) + 10) % 10, t = ((A % 1440) + 1440) % 1440; return d === p.day && t >= hm(p.from) && t < hm(p.to); };
export const censerGone = (A) => { const c = EV_PROPS.censer, d = ((Math.floor(A / 1440) % 10) + 10) % 10, t = ((A % 1440) + 1440) % 1440; return d === c.goneDay || (d === c.gone.day && t >= hm(c.gone.from)); };
const CC = EV_PROPS.ccChairs, ccSeat = (i) => seatAt(CC.seats[i][0], CC.seats[i][1], CC.floor, S);
const ykSeat = seatAt(-94.0, -779.6, 0.12, S);
const SWING = { p: [-32.0, -856.0, 0.07], yaw: S, act: "swing", seat: true, app: [-32.0, -855.1] };   // seat board 0.55 m (AI 生成 道具)

// beat holds for one group: spots[i] = { member: spot } for beat i of scene s (missing = stay as before); [i0, i1] = the beats it plays
function beats(s, spots, i0 = 0, i1 = s.beats.length - 1, o = {}) {
  const out = [];
  for (let i = i0; i <= i1; i++) {
    const b = s.beats[i], end = i + 1 < s.beats.length ? s.beats[i + 1].t : s.end;
    out.push(Object.assign({ hold: end, at: spots[i] || {}, text: `【第${s.ep}集 · ${s.title}】${b.text}`, lines: b.lines, ev: s.id }, o));
  }
  return out;
}
const rep = (n, sp) => Array.from({ length: n }, () => sp);
const stay = (t, ev, text) => ({ hold: t, at: {}, text: text || "（散场，按次序离开）", lines: [], ev });   // keep the last spots a little longer (people leave one group after another)
const dl = (sp, delay) => Object.assign({}, sp, { delay });

// ================================================================================================ 翻牌 rotation (day → who goes to 养心殿)
// 不再每晚都是甄嬛: 甄嬛 第一 / 三 / 七天, 华妃 第四天, 安陵容 第五天, 沈眉庄 第六天; 第二天 皇帝去了倚梅园, 第八 / 九 / 十天 独宿.
export const SHIQIN = ["zhenhuan", null, "zhenhuan", "huafei", "lingrong", "meizhuang", "zhenhuan", null, null, null];
const SQ_NAME = { zhenhuan: ["她", "永寿宫"], huafei: ["华妃", "翊坤宫"], lingrong: ["安常在", "延禧宫"], meizhuang: ["惠贵人", "咸福宫"] };
const NONE_LINE = { 1: null, 7: "（摆摆手）今夜谁也不见。", 8: "（摆摆手）撤下去吧。", 9: "（咳了几声）不翻了。" };
function fanpai(d, st) {
  const who = SHIQIN[d];
  if (who === "zhenhuan") return st;
  if (who) { const [n, g] = SQ_NAME[who]; return re(st, { lines: [["苏培盛", "请皇上翻牌子。"], ["皇帝", `（翻过一块）就${n}吧。`], ["苏培盛", `嗻，奴才这就去${g}传话。`]] }); }
  return re(st, { text: "苏培盛捧绿头牌到养心殿跪呈，皇帝今夜不翻牌子，独宿养心殿。", lines: [["苏培盛", "请皇上翻牌子。"], ["皇帝", NONE_LINE[d] || "今夜不翻了。"]] });
}
// one consort's night at 养心殿 (self-contained in her day: leaves at `go`, back home before her day ends)
const nightAt = (walk, go, back, home) => [
  { walk, text: "敬事房来传话，侍寝的妃嫔往养心殿去。", lines: [["宫女", "小主，皇上翻了您的牌子。"]] },
  { hold: "21:05", at: { 0: at(-110.2, -672.6, N, "wait"), 1: OUTSIDE_YXD }, text: "侍寝的妃嫔到了养心殿前院，候着传召。", lines: [["宫女", "（低声）小主，再等一等。"]] },
  { hold: back, at: { 0: YX.bedZ, 1: OUTSIDE_YXD }, text: "侍寝的妃嫔在养心殿，宫女在殿外候着。", lines: [["宫女", "（在廊下候着，不出声）"]] },
  { walk: walk + "~r", text: "天未亮，侍寝的妃嫔从养心殿回宫。", lines: [["宫女", "小主当心台阶，天还黑着。"]] },
  { hold: home.t, at: home.at, text: "回宫歇下。", lines: [["宫女", "（放下帐子）"]] },
];

// ================================================================================================ temporary people (off stage unless their day)
const XIUNV = (robe) => ({ robe, robeP: "flower", coat: 0xf4efe2, coatLen: 0.46, coatP: "plain", hem: null });
export const TEMPS = [
  { id: "t_xiunv", speed: 2.0, gap: 1.6, start: "02:00", temp: true, members: [P("qifei", "夏冬春", "秀女 / 夏常在", { over: XIUNV(0xe06a2a) }), P("lingrong", "秀女", "待选秀女", { over: XIUNV(0x9ac0d8) }), P("lingrong", "秀女", "待选秀女", { over: XIUNV(0xd8c08a) })],
    home: [hid(-139.5, -715.4, 0), hid(-137.8, -716.2, 0), hid(-140.9, -716.2, 0)] },
  { id: "t_taijian", speed: 2.4, gap: 1.6, start: "02:00", temp: true, members: [P("eunuch", "太监", "翊坤宫太监", { over: { robe: 0x46404a } }), P("eunuch", "太监", "翊坤宫太监", { over: { robe: 0x3e4448 } })],
    home: [hid(-92.0, -763.2, 0), hid(-97.2, -763.2, 0)] },
  { id: "t_yuying", speed: 3.0, gap: 1.6, start: "02:00", temp: true, members: [P("maid", "余莺儿", "倚梅园宫女", { over: { robe: 0xb87a8a } })], home: [hid(-49.5, -868.5, 0)] },
  { id: "t_taiyi", speed: 2.0, gap: 1.6, start: "02:00", temp: true, members: [P("minister", "太医", "太医院", { over: ministerLook(0x8a8a8a) })], home: [hid(-150.5, -812.4, 0)] },
  { id: "t_qipin", speed: 2.0, gap: 1.6, start: "02:00", temp: true, members: [P("qifei", "祺嫔", "储秀宫", { over: { robe: 0x7a5aa0, coat: 0x4a2a6a } }), P("eunuch", "太监", "景仁宫太监")],
    home: [hid(105.4, -728.4, 0.12), hid(105.4, -726.0, 0.12)] },
  { id: "t_yizhang", speed: 2.0, gap: 1.8, start: "02:00", temp: true, members: [0, 1, 2, 3].map((i) => P("eunuch", "太监", "熹贵妃仪仗", { over: { robe: 0x8a2a24, coat: 0x2a1a18 } })),
    home: [hid(-60.4, -634.0, 0), hid(-62.0, -634.0, 0), hid(-60.4, -636.0, 0), hid(-62.0, -636.0, 0)], hand: ["umbrella", "umbrella", "fan", "fan"] },
  { id: "t_xindi", speed: 2.0, gap: 1.6, start: "02:00", temp: true, members: [P("emperor", "新帝", "新君 · 太和殿登基")], home: [hid(-12.0, -404.0, 9.09)] },
  { id: "t_guanyuan", speed: 2.4, gap: 1.8, start: "02:00", temp: true, members: [0, 1, 2, 3].map((i) => P("minister", "官员", "文武百官", { over: ministerLook(i % 2 ? 0x2a5ad0 : 0xc8302a) })),
    home: [hid(-36.0, -383.0, 8.13), hid(-36.0, -385.0, 8.13), hid(-38.0, -383.0, 8.13), hid(-38.0, -385.0, 8.13)] },
];
for (const t of TEMPS) { const h = Object.fromEntries(t.home.map((s, k) => [k, s])); t.steps = [{ hold: "14:00", at: h, text: "（不在场）", lines: [] }, { hold: "02:00", at: h, text: "（不在场）", lines: [] }]; }
const T = Object.fromEntries(TEMPS.map((t) => [t.id, t]));
const homeAt = (t) => Object.fromEntries(t.home.map((s, k) => [k, s]));
// a temp group's day: off stage until `on`, then its beat holds, then walk back off stage and hide until the day ends
const tempDay = (t, on, holds) => [{ hold: on, at: homeAt(t), text: "（候场）", lines: [] }, ...holds, { hold: "02:00", at: Object.fromEntries(t.home.map((s, k) => [k, Object.assign({}, s, { warp: false })])), text: "（退场）", lines: [] }];

// ================================================================================================ the days
const MIANCHAO = { 0: "今日选秀，", 5: "皇上往景仁宫去了，" };

function emperor(d) {
  const s = base("emperor");   // 0 批折 · 1 E1 · 2 听政 · 3 E1~r · 4 召见 · 5 用膳 · 6 E3 · 7 上香 · 8 E3~r · 9 翻牌 · 10 看书 · 11 安寝
  const tail = (from) => [fanpai(d, s[9]), ...s.slice(10)].slice(from - 9);
  const bedHidden = off(Object.assign({}, YX.bedE, { fade: true }));
  if (d === 0) { const S1 = SC.s1;   // 复位 after the coronation, then 选秀
    return [{ hold: "05:50", at: { 0: bedHidden, 1: YX.suNight }, text: "（新帝登基礼还在太和殿进行）", lines: [] },
      { hold: "05:56", at: { 0: YX.bedE, 1: YX.suNight }, text: "新一轮开始：皇帝复位，在养心殿起身。", lines: [["苏培盛", "皇上，今日选秀，该起驾了。"]] },
      { walk: "YXD_CC", text: "皇帝起驾，经遵义门、西一长街、太极门往体元殿选秀，苏培盛随行。", lines: [["苏培盛", "皇上，秀女们已在体元殿候着了。"]] },
      ...beats(S1, rep(6, { 0: ccSeat(1), 1: at(-145.9, -774.4, W, "stand") })),
      { walk: "YXD_CC~r", text: "选秀毕，皇帝回养心殿。", lines: [["皇帝", "今年的秀女，倒有几个出挑的。"]] },
      ...s.slice(5, 9), ...tail(9)];
  }
  if (d === 1) { const S2 = SC.s2;   // 倚梅园 (戌): no 钦安殿 that day; back late, no 翻牌
    return [...s.slice(0, 6), { hold: "17:25", at: { 0: Object.assign({}, YX.throne, { act: "write" }), 1: YX.su }, text: "皇帝在养心殿批折，今日未去钦安殿。", lines: [["皇帝", "外头下雪了？晚些出去走走。"]] },
      { walk: "YXD_YH", carry: "lantern", text: "雪夜，皇帝经西一长街往御花园散步，苏培盛提灯随行。", lines: [["苏培盛", "皇上，地上滑，奴才照着路。"]] },
      ...beats(S2, [{ 0: at(-33.0, -849.6, N, "stand"), 1: at(-31.4, -848.6, N, "lantern") }, { 0: at(-37.5, -855.5, W, "stand"), 1: at(-35.6, -857.0, W, "lantern") }, {}, {}]),
      { walk: "YXD_YH~r", carry: "lantern", text: "皇帝自倚梅园回养心殿。", lines: [["皇帝", "（一路无话）"]] }, s[11]];
  }
  if (d === 2) { const S3 = SC.s3;   // 秋千初见 (未), then 钦安殿 上香 as usual
    return [...s.slice(0, 5), re(s[5], { hold: "11:56" }), { walk: "YXD_YH", text: "皇帝午后经西一长街往御花园散步，苏培盛随行。", lines: [["苏培盛", "皇上，今儿园子里暖和。"]] },
      ...beats(S3, { 1: { 0: at(-31.0, -851.2, N, "stand"), 1: at(-28.8, -850.4, N, "wait") }, 2: { 0: at(-31.6, -851.4, N, "stand") } }, 1, 4),   // he comes by in the second beat
      ...s.slice(7, 9), ...tail(9)];
  }
  if (d === 4) { const S5 = SC.s5;   // 听政, then 咸福宫 (午), then back to 养心殿
    return [s[0], s[1], re(s[2], { hold: "09:11" }), { walk: "QQM_XF", text: "听政毕，皇帝闻报，经内右门、西一长街、西二长街往咸福宫。", lines: [["苏培盛", "皇上，华妃娘娘已经在咸福宫了。"]] },
      ...beats(S5, { 3: { 0: at(-149.8, -823.6, N, "flick"), 1: at(-152.6, -823.0, N, "wait") } }, 3, 3),
      { walk: "XF_YXD", text: "皇帝拂袖离开咸福宫，回养心殿。", lines: [["苏培盛", "（小心跟着，不敢出声）"]] }, ...tail(9)];
  }
  if (d === 5) { const S6 = SC.s6;   // 滴血认亲 at 景仁宫 (辰): 免朝
    return [re(s[0], { hold: "05:35", text: "皇帝早起批折，今日免了御门听政。" }), { walk: "YXD_JR", text: "皇帝经西一长街、乾清宫院、龙光门往景仁宫。", lines: [["苏培盛", "皇上，各宫娘娘都在景仁宫晨省。"]] },
      { hold: "08:36", at: { 0: at(93.4, -727.6, N, "stand"), 1: at(91.6, -728.4, N, "wait") }, text: "皇帝到了景仁宫殿前，候里头请安的人起来。", lines: [["苏培盛", "（低声）皇上，里头还在请安。"]] },
      ...beats(S6, [{ 0: dl(JRH.throne, 2), 1: dl(at(90.0, -737.6, E, "stand"), 3) }]),
      { hold: "13:30", at: { 0: Object.assign({}, JRH.throne, { act: "write" }) }, text: "众妃告退，皇帝留在景仁宫正殿看折子，午膳也在这里用了。", lines: [["皇帝", "把今日的折子拿到这里来。"], ["苏培盛", "嗻。"]] },
      { walk: "YXD_JR~r", text: "皇帝自景仁宫回养心殿，今日没去钦安殿。", lines: [["皇帝", "（一路沉着脸）"]] }, ...tail(9)];
  }
  if (d === 7) { const S8 = SC.s8;   // 听政 cut short, 景仁宫 (巳), back to 养心殿
    return [s[0], s[1], re(s[2], { hold: "08:30" }), { walk: "QQM_JR", text: "皇帝听政未毕便起驾，经内左门、东一长街往景仁宫。", lines: [["苏培盛", "皇上，熹贵妃在景仁宫候着。"]] },
      ...beats(S8, rep(4, { 0: jrSeat(0), 1: at(97.6, -728.4, W, "stand") }), 0, 3),
      { walk: "YXD_JR~r", text: "皇帝一言不发，离开景仁宫回养心殿。", lines: [["苏培盛", "（不敢说话）"]] }, ...tail(9)];
  }
  if (d === 8) { const S9 = SC.s9, V = [[-109, -664], [-109, -660], [-72.2, -655.55], [-67.8, -655.55], [-66, -740], [-66, -763], [-94.6, -763.95], [-94.6, -768.35]];
    const toYK = Object.assign(at(-94.0, -775.8, N, "read"), { via: V }), back = Object.assign({}, YX.su, { via: V.slice().reverse().concat([[-108.6, -677.4]]) });
    return [...s.slice(0, 6), { hold: "15:50", at: { 0: Object.assign({}, YX.throne, { act: "write" }), 1: YX.su }, text: "皇帝在养心殿批折，今日未去钦安殿。", lines: [["皇帝", "去翊坤宫传旨吧。"], ["苏培盛", "嗻。"]] },
      ...beats(S9, [{ 1: toYK }], 0, 3), { hold: "20:50", at: { 0: Object.assign({}, YX.throne, { act: "sit" }), 1: back }, text: "苏培盛回养心殿复命，皇帝独坐。", lines: [["苏培盛", "旨意已传到了。"], ["皇帝", "（良久）知道了。"]] }, s[11]];
  }
  if (d === 9) { const S10 = SC.s10, kneel = at(-120.0, -685.6, E, "kneel");
    return [...s.slice(0, 9), fanpai(d, s[9]), s[10], re(s[11], { hold: "23:20" }),
      ...beats(S10, [{ 1: kneel }, {}, {}], 0, 2), { hold: "00:05", at: { 1: at(-120.0, -685.6, E, "kowtow") }, text: S10.beats[3].text, lines: S10.beats[3].lines, ev: "s10" },
      { hold: "00:10", at: { 0: bedHidden }, text: S10.beats[3].text, lines: S10.beats[3].lines, ev: "s10" }, ...beats(S10, [], 4, 4), { hold: "05:00", at: { 0: bedHidden, 1: dl(YX.suNight, 10) }, text: "养心殿守灵。", lines: [["苏培盛", "（守着灵，一夜未合眼）"]] }];
  }
  if (d === 3 || d === 6) return [...s.slice(0, 9), ...tail(9)];   // only the 翻牌 changes
  return null;
}

function zhenhuan(d) {
  const s = base("zhenhuan");   // 0 YS_YXD~r · 1 梳妆 · 2 YS_JR · 3-5 晨省 · 6 YS_JR~r · 7 读书 · 8 午膳 · 9 刺绣 · 10 YS_YXD · 11 侍寝
  const prev = SHIQIN[(d + 9) % 10] === "zhenhuan", tonight = SHIQIN[d] === "zhenhuan";
  const wake = prev ? [s[0]] : [{ hold: "05:00", at: { 0: YS.bed, 1: JINXI_HOME }, text: "甄嬛在永寿宫后殿起身。", lines: [["槿汐", "小主，该起了。"]] }];
  const night = tonight ? s.slice(9) : [re(s[9], { hold: "21:10" }), { hold: "04:00", at: { 0: YS.bed, 1: JINXI_HOME }, text: "永寿宫熄灯，甄嬛安寝。", lines: [["槿汐", "（吹熄了灯）"]] }];
  const look = d >= 7 ? "xi" : null;   // 熹贵妃 from 第七集 to the end of the cycle
  const row = at(-148.6, -769.4, N, "wait"), jx = at(-158.6, -766.6, E, "wait");
  if (d === 0) return { steps: [...wake, re(s[1], { hold: "06:30", text: "今日选秀，甄嬛在永寿宫梳妆。" }), { walk: "YS_CC", text: "甄嬛经横巷、太极门往体元殿候选。", lines: [["槿汐", "小主别慌，照平常那样就好。"]] },
    ...beats(SC.s1, [{ 0: row, 1: jx }, {}, { 0: dl(at(-150.1, -772.2, N, "kowtow"), 2) }, { 0: at(-150.1, -772.2, N, "kneel") }, { 0: at(-150.1, -772.2, N, "wanfu") }, { 0: row }]), stay("09:24", "s1"),
    { walk: "YS_CC~r", text: "选秀散了，甄嬛回永寿宫。", lines: [["槿汐", "小主，留了牌子了。"], ["甄嬛", "（松了一口气）"]] }, ...s.slice(7, 9), ...night] };
  if (d === 1) return { steps: [...wake, ...s.slice(1, 9), re(s[9], { hold: "17:40" }), { walk: "YS_YH", text: "雪夜，甄嬛悄悄出门，经西一长街往御花园倚梅园。", lines: [["槿汐", "小主，雪这样大……"], ["甄嬛", "我去去就回。"]] },
    ...beats(SC.s2, [{ 0: at(-41.9, -851.5, N, "reach"), 1: at(-37.0, -846.4, E, "wait") }, { 0: at(-43.6, -853.8, W, "lowhead") }], 0, 1).map((h, i) => (i === 1 ? re(h, { hold: "20:01" }) : h)),   // slips away before 余莺儿 runs in
    { walk: "YS_YH~r", text: "甄嬛避开圣驾，冒雪回永寿宫。", lines: [["槿汐", "小主，手都冻僵了。"]] }, night[night.length - 1]] };
  if (d === 2) return { steps: [...wake, ...s.slice(1, 7), re(s[7], { hold: "11:50" }), { walk: "YS_YH", text: "午后甄嬛往御花园散心。", lines: [["槿汐", "今日日头好，园子里人少。"]] },
    ...beats(SC.s3, [{ 0: SWING, 1: at(-37.4, -844.4, E, "wait") }, {}, { 0: at(-32.0, -853.6, S, "wanfu") }, { 0: at(-32.0, -853.6, S, "stand") }, { 0: at(-32.0, -853.6, S, "lowhead") }]), 
    { walk: "YS_YH~r", text: "甄嬛回永寿宫。", lines: [["槿汐", "小主，脸怎么红了？"]] }, ...night] };
  if (d === 3) return { steps: [...wake, re(s[1], { hold: "08:10", act: "write", text: "皇后免了今日晨省，甄嬛在永寿宫读书。" }), { walk: "YS_YK", text: "听说翊坤宫出了事，甄嬛赶往翊坤宫。", lines: [["槿汐", "小主，华妃正在气头上……"], ["甄嬛", "顾不得了。"]] },
    ...beats(SC.s4, { 1: { 0: at(-97.2, -776.4, N, "kneel"), 1: at(-98.8, -774.6, N, "kneel") }, 4: { 0: at(-97.2, -776.4, N, "wait"), 1: at(-98.8, -774.6, N, "wait") } }, 1, 4),
    { walk: "YS_YK~r", text: "甄嬛回永寿宫。", lines: [["甄嬛", "（一路无话）"]] }, ...s.slice(7, 9), ...night] };
  if (d === 5) { const seat = jrSeat(5), w = at(98.4, -723.2, W, "wait");   // stays seated through 滴血认亲
    return { steps: [...wake, ...s.slice(1, 5), ...beats(SC.s6, rep(6, { 0: seat, 1: w })), re(s[5], { hold: "09:22", text: "滴血认亲一场风波过去，甄嬛起身告退。" }), ...s.slice(6, 9), ...night] }; }
  if (d === 6) { const h0 = hid(-65.4, -626.5, 0), h1 = hid(-64.0, -627.6, 0), look7 = (st) => Object.assign(st, { look: "xi" });
    return { steps: [{ hold: "04:05", at: { 0: YS.bed, 1: JINXI_HOME }, text: "天未亮，甄嬛悄悄起身。", lines: [["槿汐", "娘娘，车驾在宫外候着。"]] },
      { walk: "NY_YS~r", text: "天未亮，甄嬛经西一长街出内右门（往宫外，回宫之前）。", lines: [["槿汐", "娘娘当心脚下。"]] },
      { hold: "07:32", at: { 0: h0, 1: h1 }, text: "（甄嬛在宫外，候着回宫）", lines: [] },
      look7({ walk: "NY_YS", text: "熹贵妃盛装回宫，跟在仪仗后面经西一长街往永寿宫。", lines: [["槿汐", "娘娘，到长街了。"]] }),
      ...beats(SC.s7, [{}, { 0: at(-94.9, -727.2, S, "stand"), 1: at(-96.4, -725.2, S, "wait") }, {}, {}, {}], 1, 4, { look: "xi" }), Object.assign(stay("09:12", "s7"), { look: "xi" }),
      look7(re(s[7], { hold: "12:10" })), look7(Object.assign({}, s[8])), ...s.slice(9).map((x) => look7(Object.assign({}, x)))] };
  }
  if (d === 7) { const k = at(92.6, -737.7, N, "kneel");
    return { look, steps: [...wake, ...s.slice(1, 5), s[5], { hold: "10:04", at: { 0: at(100.4, -724.4, W, "stand") }, text: "晨省散了，熹贵妃没走，在景仁宫院中等着。", lines: [["槿汐", "娘娘，皇上就到。"]] },
      ...beats(SC.s8, [{ 0: k, 1: at(98.4, -723.2, W, "wait") }, {}, {}, {}, {}]),
      { hold: "12:50", at: { 0: at(100.4, -724.4, W, "stand") }, text: "熹贵妃走出正殿，在景仁宫院中站了许久才走。", lines: [["槿汐", "娘娘，回吧。"], ["甄嬛", "（望着正殿，不语）"]] },
      { walk: "YS_JR~r", text: "熹贵妃离开景仁宫，回永寿宫。", lines: [["槿汐", "娘娘，都过去了。"]] }, ...night] }; }
  if (d === 9) { const edge = { p: [-118.7, -687.35, 0.97], yaw: S, act: "sit", seat: true, app: [-118.7, -686.4] };   // 坐在龙床边
    return { look, steps: [...wake, ...s.slice(1, 9), re(s[9], { hold: "21:20" }), { walk: "YS_YXD", text: "养心殿传话，熹贵妃连夜赶往养心殿侍疾。", lines: [["槿汐", "娘娘，皇上怕是……"], ["甄嬛", "走吧。"]] },
      ...beats(SC.s10, [{ 0: edge, 1: OUTSIDE_YXD }, {}, {}, { 0: at(-118.7, -686.0, S, "kneel") }, { 0: at(-118.7, -686.0, S, "stand") }]),
      { walk: "YS_YXD~r", text: "熹贵妃离开养心殿，回永寿宫。", lines: [["槿汐", "（扶着娘娘，一路无话）"]] }, { hold: "04:00", at: { 0: YS.bed, 1: JINXI_HOME }, text: "永寿宫守着灵，一夜灯火未熄。", lines: [] }] }; }
  return { look, steps: [...wake, ...s.slice(1, 9), ...night] };
}

function empress(d) {
  const s = base("empress");   // 0 梳妆 · 1 正殿 晨省 · 2 午膳 · 3 JR_YH · 4 赏花 · 5 ~r · 6 绣样 · 7 安寝
  if (d === 0) return { steps: [{ hold: "05:02", at: { 0: JRH.bed, 1: JRH.kangW }, text: "今日选秀，皇后一早起身。", lines: [["剪秋", "娘娘，体元殿路远，得早些动身。"]] },
    { walk: "CC_JR~r", v: 2.4, text: "皇后经龙光门、乾清宫院、凤彩门、太极门往体元殿，主持选秀。今日免了晨省。", lines: [["皇后", "各宫的晨省今日就免了。"], ["剪秋", "奴婢已经传过话了。"]] },
    ...beats(SC.s1, rep(6, { 0: ccSeat(2), 1: at(-147.0, -777.6, S, "wait") })), stay("09:08", "s1"),
    { walk: "CC_JR", text: "选秀毕，皇后回景仁宫。", lines: [["皇后", "华妃方才那一眼，你瞧见了？"], ["剪秋", "奴婢瞧见了。"]] }, re(s[2], { hold: "12:40" }), ...s.slice(3)] };
  if (d === 3) return { steps: [s[0], re(s[1], { text: "皇后头风发作，免了今日晨省，在景仁宫正殿处理宫务。" }), ...s.slice(2)] };
  if (d === 5) { const st = Object.assign({}, JRH.su, { act: "stand" });
    return { steps: [s[0], re(s[1], { hold: "08:36" }), { hold: "08:42", at: { 0: dl(st, 1), 1: dl(at(96.9, -737.6, W, "wait"), 0) }, text: "皇帝驾到，皇后起身让出宝座。", lines: [["皇后", "（起身）皇上请上座。"]], ev: "s6" }, ...beats(SC.s6, [{}, {}, {}, {}, {}, {}]), stay("09:44", "s6"), re(s[2], { text: "皇后把正殿让给皇帝看折子，回后殿歇着，午膳在后殿用。" }), ...s.slice(3)] }; }
  if (d === 7) { const st = at(93.45, -738.5, S, "stand");
    return { steps: [s[0], re(s[1], { hold: "10:18" }), ...beats(SC.s8, [{ 0: JRH.throne, 1: JRH.su }, {}, { 0: st }, {}, {}]), re(s[1], { text: "皇后跌坐回宝座上，剪秋在一旁垂泪。" }), ...s.slice(2)] }; }
  return null;
}

function huafei(d) {
  const s = base("huafei");   // 0 梳妆 · 1 YK_JR · 2-4 晨省 · 5 ~r · 6 听戏 · 7 午膳 · 8 YK_YH · 9 赏花 · 10 ~r · 11 等消息 · 12 安寝
  const tonight = SHIQIN[d] === "huafei";
  const night = tonight ? [re(s[11], { hold: "18:40" }), ...nightAt("YK_YXD", "18:40", "02:20", { t: "04:40", at: { 0: YK.bed, 1: YK.kangPW } })] : s.slice(11);
  const SG = at(-95.6, -789.6, 2.6, "wait");
  if (d === 0) return { steps: [s[0], { hold: "05:40", at: { 0: Object.assign({}, YK.throne, { act: "sit" }), 1: SG }, text: "今日选秀免了晨省，华妃梳妆后往体元殿陪选。", lines: [["华妃", "本宫倒要看看，今年来的都是些什么人。"]] },
    { walk: "YK_CC", text: "华妃经西二长街、太极门往体元殿，颂芝随行。", lines: [["颂芝", "娘娘，皇后也去了。"]] },
    ...beats(SC.s1, rep(6, { 0: ccSeat(0), 1: at(-153.2, -777.6, S, "wait") })), stay("09:16", "s1"), { walk: "YK_CC~r", text: "选秀毕，华妃回翊坤宫。", lines: [["华妃", "那个甄嬛，你记下了。"], ["颂芝", "是。"]] }, ...s.slice(6, 11), ...night] };
  if (d === 3) return { steps: [s[0], { hold: "09:38", at: { 0: Object.assign({}, YK.throne, { act: "sit" }), 1: SG }, text: "皇后免了晨省，华妃在翊坤宫正殿坐着。", lines: [["周宁海", "娘娘，人带来了。"]] },
    ...beats(SC.s4, [{ 0: ykSeat, 1: at(-92.4, -780.4, S, "stand") }, {}, {}, {}, { 0: YK.throne, 1: SG }]), ...s.slice(6, 11), ...night] };
  if (d === 4) return { steps: [s[0], { hold: "10:34", at: { 0: Object.assign({}, YK.throne, { act: "write" }), 1: SG }, text: "华妃没去晨省，在翊坤宫等咸福宫的消息。", lines: [["颂芝", "娘娘，太医已经去咸福宫了。"]] },
    { walk: "YK_XF", text: "华妃带着颂芝经西二长街往咸福宫搜宫。", lines: [["华妃", "走，去瞧瞧惠贵人的好消息。"]] },
    ...beats(SC.s5, { 1: { 0: at(-146.2, -825.2, W, "stand"), 1: at(-144.4, -823.8, W, "wait") }, 3: { 0: at(-146.2, -825.2, W, "wanfu") }, 4: { 0: at(-146.2, -825.2, W, "stand") } }, 1, 4),
    { walk: "YK_XF~r", text: "华妃离开咸福宫，回翊坤宫。", lines: [["华妃", "（冷笑）这一回，看她还怎么翻身。"]] }, re(s[7], { hold: "14:10", text: "华妃回到翊坤宫，今日没去园子。" }), ...night] };
  if (d === 5) return { steps: [...s.slice(0, 4), re(s[4], { hold: "09:42" }), ...s.slice(5, 11), ...night] };
  if (d === 8) return { steps: [...s.slice(0, 11), re(s[11], { hold: "17:45" }), ...beats(SC.s9, rep(5, { 0: at(-94.0, -779.4, S, "kneel"), 1: at(-95.8, -779.9, S, "kneel") })),
    { hold: "20:30", at: { 0: Object.assign({}, YK.throne, { act: "sit" }), 1: SG }, text: "华妃独坐正殿，殿前的香炉已经撤走了。", lines: [["华妃", "（喃喃）原来如此……"], ["颂芝", "（跟着落泪）"]] }, s[12]] };
  if (d === 2) return { steps: [...s.slice(0, 8), ...s.slice(11)] };   // 秋千初见 that afternoon: 华妃 stays in, the 御花园 is the 皇帝's
  if (d === 1 || d === 6 || d === 7 || d === 9) return null;
  return { steps: [...s.slice(0, 11), ...night] };
}

function meizhuang(d) {
  const s = base("meizhuang");   // 0 梳妆 · 1 XF_JR · 2-4 晨省 · 5 ~r · 6 用膳 · 7 读书 · 8 安寝
  const tonight = SHIQIN[d] === "meizhuang";
  const night = tonight ? [re(s[7], { hold: "17:30" }), ...nightAt("XF_YXD", "17:30", "01:00", { t: "04:30", at: { 0: XF.bed, 1: XF.kangHE } })] : s.slice(7);
  if (d === 0) return { steps: [s[0], re(s[6], { text: "今日选秀，免了晨省，沈眉庄在咸福宫用膳。" }), ...s.slice(7)] };
  if (d === 3) return { steps: [s[0], { hold: "08:40", at: { 0: Object.assign({}, XF.throne, { act: "write" }), 1: XF.su }, text: "皇后免了晨省，沈眉庄在咸福宫看书。", lines: [["采月", "小主，翊坤宫那边出事了。"]] },
    { walk: "YK_XF~r", text: "沈眉庄经西二长街赶往翊坤宫。", lines: [["沈眉庄", "快走。"]] },
    ...beats(SC.s4, { 1: { 0: at(-89.8, -776.6, N, "kneel"), 1: at(-88.4, -774.8, N, "kneel") }, 4: { 0: at(-89.8, -776.6, N, "wait"), 1: at(-88.4, -774.8, N, "wait") } }, 1, 4), stay("10:34", "s4"),
    { walk: "YK_XF", text: "沈眉庄由甄嬛扶着出了翊坤宫，回咸福宫。", lines: [["采月", "小主，喝口热茶压压惊。"]] }, ...s.slice(6)] };
  if (d === 4) return { steps: [s[0], { hold: "11:30", at: { 0: Object.assign({}, XF.throne, { act: "write" }), 1: XF.su }, text: "沈眉庄称有孕，免了晨省，在咸福宫歇着。", lines: [["采月", "小主，太医就到。"]] },
    ...beats(SC.s5, [{ 0: Object.assign({}, XF.throne, { act: "sit" }), 1: XF.su }, {}, { 0: at(-149.8, -826.2, S, "kneel"), 1: at(-152.0, -828.0, S, "kneel") }, {}, { 0: at(-149.8, -826.2, S, "kowtow") }]),
    re(s[6], { text: "沈眉庄被禁足，回到殿里，饭也没动。" }), ...s.slice(7)] };
  if (d === 5) return { steps: [s[0], re(s[6], { text: "咸福宫路远，沈眉庄今日告了假没去晨省，在咸福宫用膳。" }), ...night] };
  if (d === 6) return { steps: [s[0], { hold: "06:20", at: { 0: XF.houChair, 1: at(-152.0, -857.2, E) }, text: "听说熹贵妃今日回宫，沈眉庄梳妆后往永寿宫道贺。", lines: [["沈眉庄", "嬛儿回来了，我得头一个去。"]] },
    { walk: "XF_YS", text: "沈眉庄经西二长街、横巷往永寿宫道贺。", lines: [["采月", "小主走慢些。"]] },
    ...beats(SC.s7, { 1: { 0: at(-98.0, -724.0, N, "wait"), 1: at(-98.4, -722.8, N, "wait") }, 3: { 0: at(-98.0, -724.0, N, "kowtow"), 1: at(-98.4, -722.8, N, "wanfu") }, 4: { 0: at(-98.0, -724.0, N, "stand"), 1: at(-98.4, -722.8, N, "wait") } }, 1, 4), stay("09:02", "s7"),
    { walk: "XF_YS~r", text: "沈眉庄从永寿宫回咸福宫。", lines: [["沈眉庄", "（笑）总算盼回来了。"]] }, ...s.slice(6)] };
  return null;
}
function jingfei(d) {
  const s = base("jingfei");   // 0 梳妆 · 1 XFP_JR · 2-4 晨省 · 5 ~r · 6 刺绣 · 7 安寝
  if (d === 0 || d === 3 || d === 4 || d === 5) return { steps: [s[0], re(s[6], { text: ({ 0: "今日选秀，免了晨省，", 3: "皇后免了晨省，", 4: "咸福宫出了事，敬妃没去晨省，", 5: "咸福宫路远，今日告了假，" })[d] + "敬妃在西配殿刺绣。" }), s[7]] };
  if (d === 6) return { steps: [s[0], { hold: "06:10", at: { 0: XF.peiChair, 1: at(-162.2, -822.6, E) }, text: "敬妃往永寿宫给熹贵妃道贺。", lines: [["敬妃", "熹贵妃回宫，咱们也该去。"]] },
    { walk: "XF_YS", text: "敬妃经西二长街、横巷往永寿宫道贺。", lines: [["宫女", "娘娘，惠贵人也去了。"]] },
    ...beats(SC.s7, { 1: { 0: at(-92.6, -724.4, N, "wait"), 1: at(-91.4, -723.4, N, "wait") }, 3: { 0: at(-92.6, -724.4, N, "kowtow"), 1: at(-91.4, -723.4, N, "wanfu") }, 4: { 0: at(-92.6, -724.4, N, "stand"), 1: at(-91.4, -723.4, N, "wait") } }, 1, 3), stay("08:56", "s7"),
    { walk: "XF_YS~r", text: "敬妃从永寿宫回咸福宫。", lines: [["敬妃", "回去吧。"]] }, ...s.slice(6)] };
  return null;
}
function lingrong(d) {
  const s = base("lingrong");   // 0 梳妆 · 1 YX_JR · 2-4 晨省 · 5 ~r · 6 刺绣 · 7 用膳 · 8 唱曲 · 9 调香 · 10 安寝
  if (d === 0 || d === 3) return { steps: [s[0], re(s[6], { text: (d === 0 ? "今日选秀，免了晨省，" : "皇后免了晨省，") + "安陵容在延禧宫后殿刺绣。" }), ...s.slice(7)] };
  if (d === 4) return { steps: [...s.slice(0, 9), re(s[9], { hold: "17:20" }), ...nightAt("YX_YXD", "17:20", "00:50", { t: "05:00", at: { 0: YXG.bed, 1: YXG.kangE } })] };
  if (d === 5) return { steps: [...s.slice(0, 4), re(s[4], { hold: "09:27" }), ...s.slice(5)] };
  return null;
}
function qifei(d) {
  const s = base("qifei");
  if (d === 0 || d === 3) return { steps: [s[0], re(s[6], { text: (d === 0 ? "今日选秀，免了晨省，" : "皇后免了晨省，") + "齐妃在长春宫正殿用膳。" }), ...s.slice(7)] };
  if (d === 5) return { steps: [...s.slice(0, 4), re(s[4], { hold: "09:32" }), ...s.slice(5)] };
  return null;
}
function zhouninghai(d) {
  const s = base("zhouninghai");   // 0 洒扫 · 1 宫门 · 2 掌灯 · 3 殿门外 · 4 安寝
  if (d === 3) return { steps: [s[0], re(s[1], { hold: "09:40" }), ...beats(SC.s4, [{ 0: at(-97.4, -778.4, S, "stand") }, {}, {}, {}, { 0: at(-97.4, -778.4, S, "wait") }]), stay("10:44", "s4"), ...s.slice(1)] };
  if (d === 8) return { steps: [...s.slice(0, 3), re(s[3], { hold: "17:48" }), ...beats(SC.s9, rep(5, { 0: at(-92.2, -779.9, S, "kneel") })), ...s.slice(3)] };
  return null;
}
function liuzhu(d) {
  const s = base("liuzhu");   // 0 洒扫 · 1 宫门 · 2 殿门 · 3 掌灯 · 4 殿门 · 5 安寝
  if (d === 6) return { steps: [s[0], re(s[1], { hold: "08:10" }), ...beats(SC.s7, { 1: { 0: at(-90.2, -724.0, N, "wait") }, 2: { 0: at(-90.2, -724.0, N, "kneel") }, 4: { 0: at(-90.2, -724.0, N, "stand") } }, 1, 4), stay("09:08", "s7"), ...s.slice(1)] };
  return null;
}
function huanbi(d) {
  const s = base("huanbi");   // 0 起身 · 1 门口 · 2 洒扫 · 3 正殿外 · 4 掌灯 · 5 安寝
  if (d === 6) return { steps: [...s.slice(0, 3), re(s[3], { hold: "08:10" }), ...beats(SC.s7, { 1: { 0: at(-99.6, -724.0, N, "wait") }, 2: { 0: at(-99.6, -724.0, N, "kneel") }, 4: { 0: at(-99.6, -724.0, N, "stand") } }, 1, 4), stay("09:08", "s7"), ...s.slice(3)] };
  return null;
}
function ministers(d) {
  const s = base("ministers");   // 0 候朝 · 1 WM_QQM · 2 候驾 · 3 跪奏 · 4 QQM_WM · 5 整衣 · 6 出宫
  if (d === 0) { const row = (k) => at([-6, -3, 3, 6][k], -381.6, N, "kowtow"), st = (k) => at([-6, -3, 3, 6][k], -381.6, N, "wait");
    return { steps: [re(s[0], { hold: "02:30", text: "天未亮，大臣们在午门内候着，预备太和殿登基大典。" }), { walk: "WM_THD", text: "大臣们过内金水桥、贞度门，进太和殿广场，上月台排班。", lines: [["大臣", "噤声，前头就是太和殿了。"]] },
      ...beats(SC.s10b, [{ 0: st(0), 1: st(1), 2: st(2), 3: st(3) }, {}, { 0: row(0), 1: row(1), 2: row(2), 3: row(3) }, { 0: st(0), 1: st(1), 2: st(2), 3: st(3) }, {}]),
      { walk: "WM_THD~r", text: "登基礼成，大臣们退出太和殿广场，回午门。今日选秀，免了御门听政。", lines: [["大臣", "新君……不，皇上今日选秀，不上朝了。"]] },
      re(s[5], { at: Object.fromEntries([0, 1, 2, 3].map((k) => [k, s[5].at[3 - k]])) }), re(s[6], { at: Object.fromEntries([0, 1, 2, 3].map((k) => [k, s[6].at[3 - k]])) })] };
  }
  if (d === 5) return { steps: [...s.slice(0, 2), re(s[2], { text: "大臣们在乾清门广场候驾——皇上往景仁宫去了，今日免了御门听政。" }), re(s[3], { at: Object.fromEntries([0, 1, 2, 3].map((k) => [k, Object.assign({}, s[3].at[k], { act: "wait" })])), text: "皇上免了御门听政，大臣们在乾清门广场候着，奏折交军机处。", lines: [["大臣", "折子先递军机处吧。"]] }), ...s.slice(4)] };
  if (d === 7) return { steps: [...s.slice(0, 3), re(s[3], { text: "皇上提前起驾往景仁宫，大臣们跪送，候在乾清门广场。" }), ...s.slice(4)] };
  return null;
}
function junji(d) {
  const s = base("junji");   // 0 值房 · 1 JJ_QQM · 2 跪奏 · 3 QQM_YXD · 4 养心殿跪奏 · 5 候旨 · 6 YXD_JJ · 7 值宿
  const away = { 0: "皇上在体元殿选秀，", 4: "皇上往咸福宫去了，", 5: "皇上在景仁宫，", 7: "皇上在景仁宫，" }[d];
  if (!away && d !== 2) return null;
  const wait = (st) => re(st, { at: Object.fromEntries([0, 1].map((k) => [k, Object.assign({}, st.at[k], { act: "wait" })])), text: away + "军机大臣候着。", lines: [["军机大臣", "（垂手候着）"]] });
  if (d === 0 || d === 5) return { steps: [s[0], s[1], wait(s[2]), { walk: "JJ_QQM~r", text: away + "军机大臣回军机处拟旨。", lines: [["军机大臣", "折子先留在值房，等皇上回来再递。"]] }, s[7]] };
  if (d === 2) return { steps: [...s.slice(0, 5), re(s[5], { hold: "11:50" }), ...s.slice(6)] };   // out of 养心殿 just before the 皇帝 leaves for the 御花园 (11:56)
  return { steps: [...s.slice(0, 4), wait(s[4]), wait(s[5]), ...s.slice(6)] };
}
function guard(d) {
  const s = base("guard"), why = MIANCHAO[d];
  if (!why) return null;
  return { steps: [re(s[0], { text: why + "免了御门听政，侍卫在乾清门前照常值守。" }), ...s.slice(1)] };
}

// temp people's days
function temp(g, d) {
  const t = T[g.id];
  if (g.id === "t_xiunv") {
    if (d === 0) { const S1 = SC.s1, x = [-153.6, -151.6, -146.6], row = (k) => at(x[k], -769.4, N, "wait"), out = (k) => at(x[k], -769.4, S, "stand");
      return { steps: tempDay(t, "07:05", [...beats(S1, [{ 0: row(0), 1: row(1), 2: row(2) }, { 0: at(-150.1, -772.2, N, "wanfu") }, { 0: row(0) }, {}, {}, { 0: out(0), 1: out(1), 2: out(2) }]), stay("09:45", "s1")]) }; }
    if (d === 3) { const k = at(-94.0, -775.2, N, "kneel"), lie = { p: [-94.0, -775.2], yaw: N, act: "lie" };   // falls back towards the gate
      return { steps: [{ hold: "09:42", at: { 0: hid(-94.6, -763.4, 0) }, text: "（候场）", lines: [] }, ...beats(SC.s4, [{ 0: k }, {}, { 0: Object.assign({}, k, { act: "kowtow" }) }, { 0: lie }, { 0: Object.assign(off(lie), { fade: true }) }]),
        { hold: "02:00", at: { 0: t.home[0] }, text: "（不在场）", lines: [] }] }; }
    return null;
  }
  if (g.id === "t_taijian") {
    if (d === 3) { const L = at(-95.6, -774.0, N, "stand"), R = at(-95.6, -776.0, N, "stand");
      return { steps: tempDay(t, "09:38", beats(SC.s4, [{ 0: L, 1: R }, {}, {}, { 0: at(-95.6, -774.0, E, "lowhead"), 1: at(-95.6, -776.0, E, "lowhead") }], 0, 3)) }; }   // they leave first (10:20)   // they leave first (10:20)
    if (d === 8) { const a = at(-101.0, -778.8, N, "lowhead"), b = at(-99.8, -779.6, W, "lowhead");
      return { steps: [{ hold: "18:04", at: homeAt(t), text: "（候场）", lines: [] }, ...beats(SC.s9, { 3: { 0: a, 1: b } }, 3, 3, { hold: "18:20" }),
        { hold: "18:24", at: { 0: Object.assign({}, a, { act: "tray", carry: "censer" }), 1: Object.assign({}, b, { act: "tray", carry: "censer" }) }, text: SC.s9.beats[3].text, lines: SC.s9.beats[3].lines, ev: "s9" },
        { hold: "02:00", at: Object.fromEntries(t.home.map((s, k) => [k, Object.assign({}, s, { warp: false })])), text: "（退场）", lines: [] }] }; }
    return null;
  }
  if (g.id === "t_yuying" && d === 1) {
    const kn = Object.assign(at(-39.8, -854.6, E, "kneel"), { v: 3.2 });
    return { steps: [{ hold: "20:00", at: homeAt(t), text: "（候场）", lines: [] }, ...beats(SC.s2, [{}, {}, { 0: kn }, { 0: at(-39.8, -854.6, E, "kowtow") }], 2, 3), { hold: "02:00", at: { 0: Object.assign({}, t.home[0], { warp: false }) }, text: "（退场）", lines: [] }] };
  }
  if (g.id === "t_taiyi" && d === 4) return { steps: tempDay(t, "11:20", [...beats(SC.s5, [{ 0: at(-149.8, -836.4, N, "kneel") }, {}, { 0: at(-152.6, -826.4, E, "kneel") }, {}, {}]), stay("12:44", "s5")]) };
  if (g.id === "t_qipin" && d === 5) return { steps: tempDay(t, "08:22", [...beats(SC.s6, [{ 0: at(99.6, -728.2, N, "wait"), 1: at(99.6, -726.4, N, "wait") }, { 0: at(93.5, -736.1, N, "kneel"), 1: at(93.5, -734.4, N, "tray", { carry: "bowl" }) },
    {}, { 1: dl(at(97.0, -727.2, S, "stand"), 0) }, { 0: at(93.5, -736.1, N, "lowhead") }, { 0: at(99.6, -728.2, S, "stand") }]), stay("09:28", "s6")]) };
  if (g.id === "t_yizhang" && d === 6) {   // the 仪仗 withdraw before the 来贺 (b3)
    const sp = [at(-98.4, -719.2, E, "lantern"), at(-91.4, -719.8, W, "lantern"), at(-98.4, -721.0, E, "lantern"), at(-91.4, -721.6, W, "lantern")];   // within 4.5 m of the procession's line: they peel off it
    return { steps: [{ hold: "07:24", at: homeAt(t), text: "（候场）", lines: [] }, { walk: "NY_YS", carry: "lantern", text: "熹贵妃回宫：仪仗出内右门，经西一长街、横巷往永寿宫。", lines: [["太监", "熹贵妃娘娘回宫——"]], ev: "s7" },
      ...beats(SC.s7, { 1: { 0: sp[0], 1: sp[1], 2: sp[2], 3: sp[3] } }, 1, 2),
      { hold: "02:00", at: { 0: hid(-104.0, -713.4, 0.12), 1: hid(-85.6, -713.4, 0.12), 2: hid(-104.0, -715.2, 0.12), 3: hid(-85.6, -715.2, 0.12) }, text: "仪仗退到永寿宫院子两角候着。", lines: [] }].map((st, i, a) => i === a.length - 1 ? Object.assign(st, { at: Object.fromEntries(Object.entries(st.at).map(([k, v]) => [k, Object.assign({}, v, { warp: false })])) }) : st) }; }
  if (g.id === "t_xindi" && d === 0) { const th = TAIHE_THRONE;   // 2026-12-20: up the 地平 front steps onto the 太和殿 宝座 (taiheLeg below), seated through the 宣诏
    return { steps: tempDay(t, "04:50", beats(SC.s10b, [{ 0: th }, {}, {}, {}, { 0: th }])) }; }
  if (g.id === "t_guanyuan" && d === 0) { const x = [-6, -3, 3, 6], st = (k) => at(x[k], -384.0, N, "wait"), kt = (k) => at(x[k], -384.0, N, "kowtow"), all = (f) => ({ 0: f(0), 1: f(1), 2: f(2), 3: f(3) });
    const walkOn = { 0: dl(st(0), 6), 1: dl(st(1), 4), 2: dl(st(2), 2), 3: dl(st(3), 0) };   // the farthest place first, so nobody crosses
    return { steps: [{ hold: "04:44", at: homeAt(t), text: "（候场）", lines: [] }, ...beats(SC.s10b, [walkOn, {}, all(kt), all(st), {}]),
      { hold: "02:00", at: { 0: dl(Object.assign({}, t.home[0], { warp: false }), 0), 1: dl(Object.assign({}, t.home[1], { warp: false }), 2), 2: dl(Object.assign({}, t.home[2], { warp: false }), 4), 3: dl(Object.assign({}, t.home[3], { warp: false }), 6) }, text: "（退场）", lines: [] }] }; }
  return null;
}

// ---- 太和殿 宝座 (2026-12-20, 新帝登基): seat / steps from js/binterior.js window.__bThrone.taihedian (tools/npc3/dump.json: cushion
// top y 11.34 at z −417.05) and data/interiors.js taihedian.dais (七级 front steps 0.30 m deep, rise 1.6 / 7, 地平 top y 10.69, stairs
// z −410.25 → −412.35, floor 9.09). The baked legs (tools/npc4) stop at the foot of the steps (0, −409.6, as before); taiheLeg adds the
// climb as a staircase of nodes, then the 0.75 m onto the seat like every other 宝座. Only the NPC path: no collision data is changed.
export const TAIHE_THRONE = Object.assign(throne([0, 11.34, -417.05], "sit"), { taihe: true });
const TH_FOOT = [0, -409.6], TH_F = 9.09, TH_TOP = 10.69;
function taiheClimb() {   // [x, z, y] nodes from the foot of the steps to the seat
  const pts = [[TH_FOOT[0], TH_FOOT[1], TH_F]], rise = (TH_TOP - TH_F) / 7;
  for (let i = 0; i < 7; i++) { const z = -410.25 - 0.3 * i; pts.push([0, z + 0.02, TH_F + rise * i], [0, z - 0.02, TH_F + rise * (i + 1)]); }
  const T = TAIHE_THRONE; pts.push([T.app[0], T.app[1], TH_TOP], [T.p[0], T.p[1], T.p[2]]);
  return pts;
}
export function taiheLeg(from, fromSpot, to, base) {   // legFn wrapper (js/npc.js): null = not this seat
  const up = !!(to && to.taihe), down = !!(fromSpot && fromSpot.taihe);
  if (up === down) return null;
  const C = taiheClimb(), foot = { p: TH_FOOT, yaw: S };
  if (up) { const P1 = base(from, fromSpot, foot); return mkPath([...P1.pts.slice(0, -1).map((q) => [q[0], q[1], TH_F]), ...C], null); }
  const P2 = base([TH_FOOT[0], TH_FOOT[1], TH_F], null, to);
  return mkPath([...C.slice().reverse(), ...P2.pts.slice(1).map((q) => [q[0], q[1], TH_F])], null);
}

const DAYS = { emperor, zhenhuan, empress, huafei, meizhuang, jingfei, lingrong, qifei, zhouninghai, liuzhu, huanbi, ministers, junji, guard };
export function daySteps(g, d) {
  if (g.temp) return temp(g, d);
  const f = DAYS[g.id]; if (!f) return null;
  const v = f(d); if (!v) return null;
  return Array.isArray(v) ? { steps: v } : v;
}
export const ALL_GROUPS = [...GROUPS, ...TEMPS];
// colliders of the episode props (page AABB [x0, y0, z0, x1, y1, z1]); `win` = only while the prop is out (js/npc.js, tools/npc4)
export function evBoxes() {
  const out = [], chairBox = (x, z, f) => [x - 0.28, f, z - 0.28, x + 0.28, f + 0.5, z + 0.28];
  for (const k of ["ccChairs", "ykChair"]) { const p = EV_PROPS[k]; for (const [x, z] of p.seats) out.push({ k, win: p, box: chairBox(x, z, p.floor) }); }
  const c = EV_PROPS.censer; out.push({ k: "censer", box: [c.at[0] - 0.32, c.floor, c.at[1] - 0.32, c.at[0] + 0.32, c.floor + 1.0, c.at[1] + 0.32] });
  const w = EV_PROPS.swing; for (const dx of [-1.3, 1.3]) out.push({ k: "swing", box: [w.at[0] + dx - 0.08, w.floor, w.at[1] - 0.08, w.at[0] + dx + 0.08, w.floor + 3.0, w.at[1] + 0.08] });
  return out;
}
