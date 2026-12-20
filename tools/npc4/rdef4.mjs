// NPC 四期 route anchors (page metres): the walks the 10 episode scenes add (to / from each scene's place, and the 翻牌 rotation's
// walks to 养心殿). Same rules as 三期 (tools/npc3/rdef.mjs): anchors are data / ledger points or measured gates; A* on the collision
// ledger (all areas loaded, doors open, NPC props in) fills the path between them.
import { GT, C } from "../npc3/rdef.mjs";
const R = (a) => a.slice().reverse();
export const C4 = {
  CC: C.CC,                          // 长春宫 正殿 前 (体元殿北) — 第一集 选秀
  TYN: [-150.1, -763], TYS: [-150.1, -747],   // 体元殿 穿堂 北口 / 南口 (三期 CC_JR 同点)
  XHJ: [-66, -704],                  // 西一长街 南段 · 永寿门外横巷东口
  XHW: [-122.5, -706],               // 西二长街 南口 (横巷西段)
  XEL: [-122.5, -763],               // 西二长街 · 永寿 / 翊坤 之间横巷西口
  XF2: [-122.5, -790],               // 西二长街 中段 (三期 XF_JR 同点)
  X1N: [-65, -790],                  // 西一长街 北段 (三期 YK_YH 同点)
  NYI: [-65.4, -626.5],              // 内右门 内 (西一长街 南端)
  QQF: [0, -617.4, 1.8],                  // 乾清门 前 (二期 E1 终点)
  E1H: [65, -704],                   // 东一长街 · 景仁门外横巷西口
  THD: [-6, -378],                   // 太和殿 月台 (跪拜队列前沿)
};
export const RDEF4 = [
  // 第一集 选秀: 养心殿 / 翊坤宫 / 永寿宫 → 体元殿北 (长春宫院)
  ["YXD_CC", [C.YXD, ...R(GT.YXM), ...R(GT.ZY), C4.XHJ, ...GT.TJ, C4.TYS, C4.TYN, C.CC], { pad: 30 }],
  ["YK_CC", [C.YK, ...R(GT.YK), C4.XEL, C4.XHW, ...GT.TJ, C4.TYS, C4.TYN, C.CC], { pad: 30 }],
  ["YS_CC", [C.YS, ...R(GT.YS), C4.XHW, ...GT.TJ, C4.TYS, C4.TYN, C.CC], { pad: 30 }],
  // 第二 / 三集 御花园: 养心殿 / 永寿宫 → 御花园西路
  ["YXD_YH", [C.YXD, ...R(GT.YXM), ...R(GT.ZY), C4.X1N, ...GT.CKY, C.YHW], { pad: 30 }],
  ["YS_YH", [C.YS, ...R(GT.YS), C4.X1N, ...GT.CKY, C.YHW], { pad: 30 }],   // (no 横巷 anchor: it made a hairpin at the corner)
  // 第四 / 九集 翊坤宫; 第五集 咸福宫
  ["YS_YK", [C.YS, ...R(GT.YS), [-66, -763], ...GT.YK, C.YK], { pad: 30 }],
  ["YK_XF", [C.YK, ...R(GT.YK), C4.XEL, C4.XF2, ...GT.XF, C.XF], { pad: 30 }],
  ["QQM_XF", [C4.QQF, [-30, -616], ...GT.NY, C4.XHJ, C4.XHW, C4.XF2, ...GT.XF, C.XF], { pad: 30 }],
  ["XF_YXD", [C.XF, ...R(GT.XF), C4.XF2, C4.XHW, C4.XHJ, ...GT.ZY, ...GT.YXM, C.YXD], { pad: 30 }],
  // 第六 / 八集 景仁宫
  ["YXD_JR", [C.YXD, ...R(GT.YXM), ...R(GT.ZY), ...GT.FC, ...GT.LG, ...GT.JR, C.JR], { pad: 30 }],
  ["QQM_JR", [C4.QQF, [30, -616], ...GT.NZ, C4.E1H, ...GT.JR, C.JR], { pad: 30 }],
  // 第七集 熹贵妃回宫: 内右门内 → 西一长街 → 永寿宫; 咸福宫 → 永寿宫 (来贺)
  ["NY_YS", [C4.NYI, C4.XHJ, ...GT.YS, [-91.0, -716.4], [-94.9, -719.6], C.YS], { pad: 30 }],   // round the 影壁, then up the 甬道 (the procession keeps to the axis)
  ["XF_YS", [C.XF, ...R(GT.XF), C4.XF2, C4.XHW, ...GT.YS, [-91.0, -716.4], [-94.9, -719.6], C.YS], { pad: 30 }],
  // 翻牌轮换: 翊坤宫 / 延禧宫 → 养心殿 (咸福宫用 XF_YXD 反向)
  ["YK_YXD", [C.YK, ...R(GT.YK), [-66, -763], ...GT.ZY, ...GT.YXM, C.YXD], { pad: 30 }],
  ["YX_YXD", [C.YX, ...R(GT.YX), C4.E1H, ...R(GT.LG), ...R(GT.FC), ...GT.ZY, ...GT.YXM, C.YXD], { pad: 30 }],
  // 第十集 天亮登基: 午门内 → 贞度门 → 太和殿广场 → 太和殿月台
  ["WM_THD", [C.WM, [-30, -90], [-30.8, -109.5], [-63.3, -181], [-63.3, -205], [-20, -300], C4.THD], { pad: 40 }],
];
