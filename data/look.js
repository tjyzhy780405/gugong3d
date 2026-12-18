// 写实化标准 (2026-12-17) — shared material and light parameters. 太和殿 + 三台 are the sample (LOOK.apply lists who uses it);
// every later building is meant to take the same entries. Colours are sRGB hex; textures are drawn on a Canvas at load (js/look.js),
// no image files and no third-party pixels.
export const LOOK = {
  apply: { kit: ["taihedian", "zhonghedian", "baohedian", "qianqinggong", "jiaotaidian", "kunninggong", "qinandian", "jingrengong"], areas: ["santai"] },   // 主要建筑 only (2026-12-17 user); 门楼 and 侧门 stay on the standard materials           // the sample; widen these lists to roll the standard out
  texSize: { high: 1024, mid: 1024, low: 512 },
  // 琉璃瓦 (yellow glaze): 筒瓦 tubes + 板瓦 underlay
  glaze: { base: 0xc8921f, light: 0xe8b84a, dark: 0x8a5a12, dirt: 0x4a3a28, dirtAmt: 0.28, roughness: 0.32, roughVar: 0.35, envMapIntensity: 0.55, repeat: [1, 1] },
  banwa: { base: 0xb88a28, joint: 0x5c4320, rows: 8, roughness: 0.45, roughVar: 0.3, envMapIntensity: 0.4 },
  // 红墙 (lime plaster painted 铁红): mottling, vertical rain streaks, darker 下碱 foot
  wall: { base: 0xa8321f, light: 0xc65238, dark: 0x5e1910, streak: 0.32, flake: 0.25, roughness: 0.88, roughVar: 0.1, envMapIntensity: 0.3 },
  // 红柱 / 红漆 (地仗 + 朱红 lacquer): fine 断纹 crackle, worn lighter patches, grime low; used on _lacquer / _lacquer_d
  lacquer: { base: 0x8e2217, light: 0xb0402a, dark: 0x5e140e, crack: 0x3a0c08, crackAmt: 0.55, wear: 0.35, roughness: 0.72, roughVar: 0.2, envMapIntensity: 0.3 },
  // 汉白玉 (white marble): veins, grime collecting low; "_step" adds slab joints (1 texture unit = 2 slabs × 2 courses)
  // 金砖 interior floor (三大殿 / 后三宫 interiors)
  jinzhuan: { base: 0x2e2e30, light: 0x4a4a4c, joint: 0x1a1a1b, roughness: 0.3, roughVar: 0.25, envMapIntensity: 0.6 },
  marble: { base: 0xe9e4d8, vein: 0xb8b2a6, grime: 0x8f887a, grimeAmt: 0.22, joint: 0x9a9384, roughness: 0.62, roughVar: 0.2, envMapIntensity: 0.4 },
  normalScale: { glaze: 0.6, banwa: 0.7, wall: 0.9, marble: 0.5, lacquer: 0.8, jinzhuan: 0.25 },
  // light (applied while the sample view is on, see env.look)
  tone: { mapping: "ACESFilmic", exposureK: 1.45 },
  shadow: { type: "PCFSoft", mapSize: 2048, bias: -0.0004, normalBias: 0.04, range: 110 },
  fog: { nearK: 0.35, farK: 0.5, warm: 0xf0b88a, warmAmt: 0.55 },
  // 黄昏 sky (sample mode only): warm gradient horizon → zenith plus a glow round the low sun, blended over the physical sky
  sky: { amt: 0.95, horizon: 0xff6a1e, mid: 0xf2804e, zenith: 0x34466e, glow: 0xff9a40, glowK: 1.5, band: [0.42, 0.3, 1.0] },   // band: horizon→mid end, mid→zenith start / end (dir.y)
  dusk: { minute: 16 * 60 + 25, sunColor: 0xff9248, sunK: 2.3, hemiWarm: 0xffc090, hemiK: 1.0 },
};

// B 区 正殿写实 (hark2, append-only): every 东西六宫 正殿 in data/zone-b.js B_LOOK_KIT; 配殿 / 厢房 / 宫门 stay on the standard materials
import { B_LOOK_KIT } from "./zone-b.js";
for (const k of B_LOOK_KIT) if (!LOOK.apply.kit.includes(k)) LOOK.apply.kit.push(k);
