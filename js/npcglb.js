// 皇帝 3D 模型 (hark2, 2026-12-22). The model is AI 生成: reference images by Agnes AI (agnes-image-2.1-flash, front + back), mesh and PBR
// textures by 腾讯混元 3D (hy3d.tencent.ai, 3DGeneration-V3.1, image-to-3D), reduced to 40,496 triangles / 2048² WebP ×3 (assets/npc/emperor_web.glb,
// 2.43 MB, no skeleton, one mesh, one material, A pose, 1.75 m, feet at y = 0, faces +z). Proportions / costume details are AI 生成, est.
//
// Lazy: nothing is fetched until the world has drawn its first frames and the loading screen is gone (js/npc.js calls loadEmperorModel); until
// it is ready, or when it fails, the 皇帝 / 新帝 stay the procedural figures of js/npcfig.js. Tiny own GLB reader (this one file's layout:
// one primitive, uint16/uint32 indices, EXT_texture_webp images) — no GLTFLoader needed (three r147 here is the plain build).
//
// Rig: the model has no bones, so here it is skinned by rule onto the same 18-bone skeleton as the procedural figures (js/npcfig.js BONES),
// so every pose and the walk of the Animator play on it unchanged: arms by a line through the armpit (A-pose arm → arm / forearm / hand bones
// by distance along the arm), torso / neck / head by height, the robe below the waist with the procedural robe's rule (thighs / shins, the back
// panel stays with the hips), boots to shins / feet. The A-pose arms are bound rotated, so pose 0 hangs them a little away from the body.
//
// 人物模型 (hark2, 2026-12-22 晚): 甄嬛 / 华妃 / 苏培盛 / 皇后 the same way (AI 生成: Agnes AI 参考图 + 混元 HY3D V3.1 多视角 正 + 背, PBR; each
// ≈ 40k triangles, 2048² WebP ×3, metalness 0; women ≈ 1.62 m and 苏培盛 ≈ 1.70 m to the top of the headdress / hat, feet y = 0, faces +z).
// Their rig is the same rule set, driven by a config measured from each mesh's front silhouette (work tool rig.py: armpit gap, arm tip, neck,
// hem): arms by the sleeve / body gap and the shoulder → hand-tip axis, the rest by height mapped onto the 皇帝 model's landmarks (hem, armpit,
// neck). Loaded on demand (the first time such a person is within 115 m after the loading screen), up to 3 files in parallel.
import { BONES, BI } from "./npcfig.js";
const THREE = window.THREE;

// ---- joints of this model (m, rest; measured from the mesh's cross-sections, est.)
const ARM = { sx: 0.17, sy: 1.4, theta: 0.505, theta0: 0.15, upper: 0.27, lower: 0.26 };   // shoulder; A-pose angle from vertical (≈29°); pose-0 angle (≈8.6°)
const J = {
  root: [0, 0, 0], hips: [0, 0.95, 0], spine: [0, 1.12, 0], chest: [0, 1.3, 0], neck: [0, 1.47, 0], head: [0, 1.55, 0],
  thighL: [0.11, 0.93, 0], shinL: [0.15, 0.5, 0], footL: [0.175, 0.09, 0.02], thighR: [-0.11, 0.93, 0], shinR: [-0.15, 0.5, 0], footR: [-0.175, 0.09, 0.02],
};
{ const s = Math.sin(ARM.theta0), c = Math.cos(ARM.theta0);   // pose-0 (hanging) arm joints; the bind rotation turns them out to the A pose
  for (const [sd, k] of [[1, "L"], [-1, "R"]]) { J["arm" + k] = [sd * ARM.sx, ARM.sy, 0]; J["fore" + k] = [sd * (ARM.sx + s * ARM.upper), ARM.sy - c * ARM.upper, 0]; J["hand" + k] = [sd * (ARM.sx + s * (ARM.upper + ARM.lower)), ARM.sy - c * (ARM.upper + ARM.lower), 0.01]; } }

// extra bone (this model only, index 18, child of the hips, pivot at the waist y 1.0): the robe's back panel. The Animator drives bones 0…17
// and never touches it; fixPose squashes it up to the waist when seated, so the back panel no longer hangs down through the seat.
const RB = BONES.length, RB_Y = 1.0, SEAT_SQ = 0.04, SEAT_UP = 0.1, SEATED = { sit: 1, write: 1 };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// weights of one rest vertex: [[bone, w], …]
function weightsEmp(x, y, z) {
  const L = x >= 0, ax = Math.abs(x), W = [];
  // arm membership: a line through the armpit (below it the gap between sleeve and robe, above it the shoulder cap)
  let arm = 0;
  if (y > 0.7 && y < 1.48) { const b = y < 1.1 ? 0.179 + (1.1 - y) * 0.53 : 0.179 + (y - 1.1) * 0.25, wd = y < 1.1 ? 0.03 : 0.05; arm = sm(b - wd, b + wd, ax); }
  let rest = 1;
  if (arm > 0) {
    const sx = ARM.sx, sy = ARM.sy, ux = Math.sin(ARM.theta), uy = -Math.cos(ARM.theta), t = (ax - sx) * ux + (y - sy) * uy;   // distance along the A-pose arm
    const a = arm * sm(-0.05, 0.07, t), k = L ? "L" : "R";
    const f = sm(ARM.upper - 0.12, ARM.upper + 0.1, t), h = sm(ARM.upper + ARM.lower - 0.08, ARM.upper + ARM.lower + 0.07, t);
    W.push([BI["arm" + k], a * (1 - f)], [BI["fore" + k], a * f * (1 - h)], [BI["hand" + k], a * f * h]); rest = 1 - a;
  }
  if (rest <= 1e-4) return W;
  if (y >= 1.0) {   // torso / neck / head by height
    let tw;
    if (y > 1.53) tw = [[BI.head, 1]];
    else if (y > 1.47) { const t = (y - 1.47) / 0.06; tw = [[BI.head, t], [BI.neck, 1 - t]]; }
    else if (y > 1.4) { const t = (y - 1.4) / 0.07; tw = [[BI.neck, t], [BI.chest, 1 - t]]; }
    else if (y > 1.36) tw = [[BI.chest, 1]];
    else if (y > 1.2) { const t = (y - 1.2) / 0.16; tw = [[BI.chest, t], [BI.spine, 1 - t]]; }
    else if (y > 1.02) { const t = (y - 1.02) / 0.18; tw = [[BI.spine, t], [BI.hips, 1 - t]]; }
    else tw = [[BI.hips, 1]];
    for (const [b, w] of tw) W.push([b, w * rest]); return W;
  }
  if (y < 0.185) {   // boots (below the robe's hem): shin above the ankle, foot below
    const k = L ? "L" : "R", f = 1 - sm(0.06, 0.13, y); W.push([BI["shin" + k], rest * (1 - f)], [BI["foot" + k], rest * f]); return W;
  }
  // the robe below the waist: as js/npcfig.js skirtW (yTop 1.0, knee 0.5) — the front follows the thighs (a seated robe drapes over the
  // knees), the back panel stays mostly with the hips, below the knee the front follows the shins
  const side = Math.max(0, Math.min(1, 0.5 + x / 0.3)), front = z > 0.03 ? 1 : z > -0.06 ? 0.6 : 0.3;
  const a = Math.pow(Math.max(0, Math.min(1, (1.0 - y) / 0.5)), 1.2) * 0.9 * front, sb = z > 0.03 ? Math.max(0, Math.min(1, (0.5 - y) / 0.3)) * 0.85 : 0;
  const th = a * (1 - sb), sh = a * sb, bk = sm(0.0, 0.08, -z);   // bk: the back panel's hip share goes to the extra robe-back bone RB
  W.push([BI.hips, rest * (1 - a) * (1 - bk)], [RB, rest * (1 - a) * bk], [BI.thighL, rest * th * side], [BI.thighR, rest * th * (1 - side)], [BI.shinL, rest * sh * side], [BI.shinR, rest * sh * (1 - side)]);
  return W;
}

// ---- the other character models (2026-12-22 晚): rig configs measured from each mesh (m; est.). hem = robe bottom, pit = top of the sleeve /
// body gap seen from the front, Y1 = the real armpit (neck − 0.32 s), bP / kb = that gap's inner line at the gap top and its outward slope
// below it, sx / sy = shoulder joint, theta = A-pose arm angle (shoulder → hand tip), theta0 = the hanging pose-0 angle (hand clears the robe),
// upper / lower = arm / forearm lengths, zBack = the back's depth (lying lift). Legs: thigh / shin / foot x.
export const MODELS = {
  emperor: { url: "assets/npc/emperor_web.glb", legacy: true, sex: "m", step: 0.33 },
  zhenhuan: { url: "assets/npc/zhenhuan_web.glb", sex: "f", legTint: 0x7fa88c, step: 0.27, H: 1.62, hem: 0.125, pit: 0.9, Y1: 1.04, neck: 1.335, bP: 0.167, kb: 0.575, sx: 0.167, sy: 1.289, theta: 0.4, theta0: 0.15, upper: 0.24, lower: 0.232, tipY: 0.685, zBack: -0.116, legX: [0.085, 0.095, 0.1] },
  huafei: { url: "assets/npc/huafei_web.glb", sex: "f", legTint: 0x5e2568, step: 0.27, H: 1.62, hem: 0.125, pit: 1.055, Y1: 1.052, neck: 1.35, bP: 0.119, kb: 0.365, sx: 0.119, sy: 1.303, theta: 0.572, theta0: 0.184, upper: 0.225, lower: 0.217, tipY: 0.785, zBack: -0.146, legX: [0.085, 0.1, 0.115] },
  supeisheng: { url: "assets/npc/supeisheng_web.glb", sex: "m", step: 0.33, H: 1.7, hem: 0.205, pit: 1.075, Y1: 1.13, neck: 1.45, bP: 0.177, kb: 0.309, sx: 0.177, sy: 1.4, theta: 0.49, theta0: 0.15, upper: 0.253, lower: 0.244, tipY: 0.79, zBack: -0.184, legX: [0.1, 0.12, 0.14] },
  // 皇后 (2026-12-22 夜, AI 生成: Agnes AI 参考图 + 混元 HY3D V3.1 多视角): kind "empress" (1 人), no tint
  empress: { url: "assets/npc/huanghou_web.glb", sex: "f", legTint: 0xa81f27, step: 0.27, H: 1.62, hem: 0.19, pit: 1.085, Y1: 1.048, neck: 1.345, bP: 0.135, kb: 0.434, sx: 0.135, sy: 1.298, theta: 0.543, theta0: 0.17, upper: 0.243, lower: 0.234, tipY: 0.73, zBack: -0.134, legX: [0.085, 0.1, 0.115] },
  // 太监 (2026-12-22 夜, AI 生成: Agnes AI 参考图 + 混元 HY3D V3.1 单图 正面): every kind "eunuch" (13 人), each over.robe / over.coat as a
  // material tint on the shared geometry + texture; 打更太监 (over.prop lantern) get a lantern merged into one shared variant geometry
  eunuch: { url: "assets/npc/taijian_web.glb", sex: "m", step: 0.33, tint: true, H: 1.7, hem: 0.185, pit: 1.08, Y1: 1.126, neck: 1.445, bP: 0.182, kb: 0.4, sx: 0.182, sy: 1.395, theta: 0.565, theta0: 0.15, upper: 0.253, lower: 0.244, tipY: 0.81, zBack: -0.149, legX: [0.1, 0.12, 0.14] },
  // 侍卫 (kind "guard", 8 人): the 太监 model shared (same file, geometry + texture), dyed 黄马褂 over a 石青 robe, red hat tassel, and a 腰刀
  // (procedural, merged into one shared guard geometry so the draw calls stay one per person); 配色 after assets_chars/shiwei_front.png, no dragons
  guard: { base: "eunuch", sex: "m", step: 0.33, extra: "sword", dye: { robe: 0x223a5e, coat: 0xe0b02a, belt: 0x1a2640, tassel: 0xb4161c, finial: 0xc8a048 } },
  // 宫女 (2026-12-23, AI 生成: Agnes AI 参考图 + 混元 HY3D V3.1 多视角): every kind "maid" (12 人), over.robe dyes the skirt / sleeves (dyeMode "maid")
  maid: { url: "assets/npc/gongnv_web.glb", sex: "f", step: 0.27, tint: true, dyeMode: "maid", H: 1.62, hem: 0.135, pit: 1.11, Y1: 1.083, neck: 1.39, bP: 0.135, kb: 0.396, sx: 0.135, sy: 1.342, theta: 0.55, theta0: 0.17, upper: 0.235, lower: 0.226, tipY: 0.795, zBack: -0.11, legX: [0.085, 0.1, 0.115] },
  // 敬妃 / 沈眉庄 / 齐妃 / 大臣 (2026-12-24 接入, hark2 生成素材 assets/npc/incoming/ README: Agnes AI 参考图 + 混元 HY3D V3.1; 敬妃单图背面推测,
  // 齐妃左眼白翳/脸偏糊, 大臣补子偏灰蓝, 均手指略粘 — 模型本身缺陷, 接入不改贴图). rig 参数由网格正面剪影量出 (est., 同皇后/宫女办法)
  jingfei: { url: "assets/npc/jingfei_web.glb", sex: "f", step: 0.27, H: 1.62, hem: 0.12, pit: 1.02, Y1: 1.044, neck: 1.34, bP: 0.19, kb: 0.3, sx: 0.16, sy: 1.294, theta: 0.52, theta0: 0.17, upper: 0.24, lower: 0.23, tipY: 0.7, zBack: -0.13, legX: [0.085, 0.1, 0.115] },
  meizhuang: { url: "assets/npc/shenmeizhuang_web.glb", sex: "f", step: 0.27, H: 1.62, hem: 0.11, pit: 0.95, Y1: 1.044, neck: 1.34, bP: 0.17, kb: 0.35, sx: 0.15, sy: 1.294, theta: 0.52, theta0: 0.17, upper: 0.24, lower: 0.23, tipY: 0.76, zBack: -0.12, legX: [0.085, 0.1, 0.115] },
  qifei: { url: "assets/npc/qifei_web.glb", sex: "f", step: 0.27, H: 1.62, hem: 0.11, pit: 0.95, Y1: 1.044, neck: 1.34, bP: 0.19, kb: 0.3, sx: 0.16, sy: 1.294, theta: 0.52, theta0: 0.17, upper: 0.24, lower: 0.23, tipY: 0.69, zBack: -0.1, legX: [0.085, 0.1, 0.115] },
  // 大臣 (kind "minister", 部院+军机共用一份, 不染色: over 的 robe/coat 与模型藏青补服接近, hatTop 顶戴色不染)
  minister: { url: "assets/npc/dachen_web.glb", sex: "m", step: 0.33, H: 1.7, hem: 0.14, pit: 0.97, Y1: 1.122, neck: 1.44, bP: 0.18, kb: 0.35, sx: 0.16, sy: 1.39, theta: 0.5, theta0: 0.15, upper: 0.253, lower: 0.244, tipY: 0.73, zBack: -0.15, legX: [0.1, 0.12, 0.14] },
  // 安陵容 / 端妃 (2026-12-25 接入, AI 生成: 参考图 + 腾讯混元 3D 国内站 V3.6 多视角 正+背, 减面 ≈40k, 素材与缺陷见
  // B-models-incoming assets/npc/incoming/README). kind 沿用 npccast: 安陵容 "lingrong", 端妃 "duanfei". rig 参数由网格正面剪影量出 (est.):
  // 安陵容袖宽袍摆大 (tip x±0.47), legTint 桃粉同袍色染开衩露腿; 端妃 legTint 藏青同袍色
  lingrong: { url: "assets/npc/anlingrong_web.glb", sex: "f", legTint: 0xe3bda6, step: 0.27, H: 1.62, hem: 0.1, pit: 1.02, Y1: 1.044, neck: 1.34, bP: 0.14, kb: 0.25, sx: 0.15, sy: 1.294, theta: 0.56, theta0: 0.17, upper: 0.27, lower: 0.26, tipY: 0.81, zBack: -0.12, legX: [0.085, 0.1, 0.115] },
  duanfei: { url: "assets/npc/duanfei_web.glb", sex: "f", legTint: 0x1e3260, step: 0.27, H: 1.62, hem: 0.09, pit: 0.93, Y1: 1.044, neck: 1.34, bP: 0.16, kb: 0.25, sx: 0.16, sy: 1.294, theta: 0.46, theta0: 0.17, upper: 0.27, lower: 0.26, tipY: 0.76, zBack: -0.12, legX: [0.085, 0.1, 0.115] },
};
// model y ↔ 皇帝-model y (the landmarks weightsEmp's heights were measured on: hem 0.205, armpit 1.13, neck 1.45, top 1.75)
function lerpMap(xs, ys, v) { if (v <= xs[0]) return ys[0] + (v - xs[0]); for (let k = 1; k < xs.length; k++) if (v <= xs[k]) return ys[k - 1] + ((v - xs[k - 1]) / (xs[k] - xs[k - 1])) * (ys[k] - ys[k - 1]); const n = xs.length - 1; return ys[n] + (v - xs[n]); }
function prep(C) {
  if (C.legacy || C.mx) return C; const s = C.neck / 1.45;
  C.mx = [0, C.hem, C.Y1, C.neck, C.neck + 0.3 * s]; C.my = [0, 0.205, 1.13, 1.45, 1.75];
  C.toE = (y) => lerpMap(C.mx, C.my, y); C.toM = (y) => lerpMap(C.my, C.mx, y);
  const [tx, shx, fx] = C.legX, e = C.toM;
  C.J = { root: [0, 0, 0], hips: [0, e(0.95), 0], spine: [0, e(1.12), 0], chest: [0, e(1.3), 0], neck: [0, e(1.47), 0], head: [0, e(1.55), 0],
    thighL: [tx, e(0.93), 0], shinL: [shx, e(0.5), 0], footL: [fx, e(0.09), 0.02], thighR: [-tx, e(0.93), 0], shinR: [-shx, e(0.5), 0], footR: [-fx, e(0.09), 0.02] };
  const sn = Math.sin(C.theta0), cs = Math.cos(C.theta0);
  for (const [sd, k] of [[1, "L"], [-1, "R"]]) { C.J["arm" + k] = [sd * C.sx, C.sy, 0]; C.J["fore" + k] = [sd * (C.sx + sn * C.upper), C.sy - cs * C.upper, 0]; C.J["hand" + k] = [sd * (C.sx + sn * (C.upper + C.lower)), C.sy - cs * (C.upper + C.lower), 0.01]; }
  C.rbY = e(1.0); C.hipY = C.J.hips[1]; C.kScale = C.hipY / 0.95;
  // seated: hips land on the same seat (hip joint 0.52 m, seat top 0.48 m); the shorter legs then hang above the floor, so the thighs tilt down by
  // seatT (rad) until the feet are back on the floor (shins stay vertical)
  const thL = C.J.hips[1] - C.J.shinL[1], shL = C.J.shinL[1] - C.J.footL[1], hover = 0.52 - thL * Math.cos(1.52) - shL - (C.J.footL[1] + 0.02);
  C.seatT = hover > 0 ? Math.min(0.4, 1.52 - Math.acos(Math.min(1, Math.cos(1.52) + hover / thL))) : 0;
  C.lieUp = -C.zBack - 0.12;   // 皇帝: zBack −0.20 → +0.05 (the value tuned for it)
  return C;
}
// weights of one rest vertex of a configured model: own arms, the rest as the 皇帝 rule at the mapped height
function weightsGen(C, x, y, z) {
  const L = x >= 0, ax = Math.abs(x), W = [];
  let arm = 0;
  if (y > C.tipY - 0.08 && y < C.neck + 0.03) {
    const b = y < C.pit ? C.bP + (C.pit - y) * C.kb : y < C.Y1 ? C.bP : C.bP + (y - C.Y1) * 0.25, wd = y < C.Y1 ? 0.03 : 0.05;
    arm = sm(b - wd, b + wd, ax);
  }
  let rest = 1;
  if (arm > 0) {
    const ux = Math.sin(C.theta), uy = -Math.cos(C.theta), t = (ax - C.sx) * ux + (y - C.sy) * uy, a = arm * sm(-0.05, 0.07, t), k = L ? "L" : "R";
    const f = sm(C.upper - 0.12, C.upper + 0.1, t), h = sm(C.upper + C.lower - 0.08, C.upper + C.lower + 0.07, t);
    W.push([BI["arm" + k], a * (1 - f)], [BI["fore" + k], a * f * (1 - h)], [BI["hand" + k], a * f * h]); rest = 1 - a;
  }
  if (rest <= 1e-4) return W;
  const R = weightsEmp(0, C.toE(y), z);   // torso / head / boots / robe at the mapped height (x = 0: no arm part)
  if (C.toE(y) < 1.0 && C.toE(y) >= 0.185) {   // the robe: the side split by this model's thigh spacing
    const side = Math.max(0, Math.min(1, 0.5 + x / (0.3 * C.legX[0] / 0.11)));
    for (const p of R) { if (p[0] === BI.thighL || p[0] === BI.thighR) { const tw = R.filter((q) => q[0] === BI.thighL || q[0] === BI.thighR).reduce((t, q) => t + q[1], 0); p[1] = p[0] === BI.thighL ? tw * side : tw * (1 - side); }
      if (p[0] === BI.shinL || p[0] === BI.shinR) { const sw = R.filter((q) => q[0] === BI.shinL || q[0] === BI.shinR).reduce((t, q) => t + q[1], 0); p[1] = p[0] === BI.shinL ? sw * side : sw * (1 - side); } }
  } else if (C.toE(y) < 0.185) { const k = L ? "L" : "R"; for (const p of R) { if (p[0] === BI.shinL || p[0] === BI.shinR) p[0] = BI["shin" + k]; if (p[0] === BI.footL || p[0] === BI.footR) p[0] = BI["foot" + k]; } }
  for (const [b, w] of R) W.push([b, w * rest]); return W;
}

// ---- GLB reader (this file's layout only)
async function parseGLB(buf) {
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("not a GLB");
  const jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bo = 20 + jl + 8, bin = buf.slice(bo, bo + dv.getUint32(20 + jl, true));
  const acc = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
    const off = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || 0, es = n * T.BYTES_PER_ELEMENT;
    if (!st || st === es) return new T(bin.slice(off, off + a.count * es));
    const out = new T(a.count * n), src = new DataView(bin); for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = src.getFloat32(off + k * st + c * 4, true); return out; };
  const pr = json.meshes[0].primitives[0], at = pr.attributes;
  const img = async (ti, size) => { if (ti == null) return null; const t = json.textures[ti], src = t.extensions && t.extensions.EXT_texture_webp ? t.extensions.EXT_texture_webp.source : t.source, im = json.images[src], v = json.bufferViews[im.bufferView];
    const url = URL.createObjectURL(new Blob([bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)], { type: im.mimeType }));
    try { const e = new Image(); e.src = url; await e.decode(); if (!size || e.naturalWidth <= size) return e;
      const cv = document.createElement("canvas"); cv.width = cv.height = size; cv.getContext("2d").drawImage(e, 0, 0, size, size); return cv; } finally { URL.revokeObjectURL(url); } };
  const M = json.materials[pr.material], pb = M.pbrMetallicRoughness || {};
  const [base, nrm, mr] = await Promise.all([img(pb.baseColorTexture && pb.baseColorTexture.index), img(M.normalTexture && M.normalTexture.index, 1024), img(pb.metallicRoughnessTexture && pb.metallicRoughnessTexture.index, 1024)]);
  return { pos: acc(at.POSITION), nor: acc(at.NORMAL), uv: acc(at.TEXCOORD_0), idx: acc(pr.indices), base, nrm, mr, M };
}

const protos = {}, pendings = {};
// load state per model (GLB = the 皇帝's, kept for the earlier tests / ?glburl)
export const GLBS = Object.fromEntries(Object.entries(MODELS).filter(([, M]) => M).map(([k, M]) => [k, { state: "idle", url: M.url || MODELS[M.base].url, ms: 0, bytes: 0, err: null }]));
export const GLB = GLBS.emperor;
export function hasModel(kind) { return !!MODELS[kind]; }
export function loadModel(kind, url) {
  if (pendings[kind]) return pendings[kind];
  const M = MODELS[kind], S = GLBS[kind]; if (!M) return Promise.resolve(null);
  if (M.base) {   // a kind that shares another's model (侍卫 → 太监): same geometry / texture / rig, its extra merged into one shared variant
    S.state = "loading"; const t1 = performance.now();
    pendings[kind] = loadModel(M.base, url).then((B) => { if (!B) throw new Error(M.base + " model not loaded");
      protos[kind] = Object.assign({}, B, { geo: variantGeo(B, M.extra), dye: M.dye, kind }); S.state = "ready"; S.ms = Math.round(performance.now() - t1); S.tris = protos[kind].geo.index.count / 3; return protos[kind]; })
      .catch((e) => { S.state = "failed"; S.err = String(e && e.message || e); delete pendings[kind]; console.warn("npc: " + kind + " 模型未加载，稍后重试 (" + S.err + ")"); return null; });
    return pendings[kind];
  }
  if (url) S.url = url;
  S.state = "loading"; const t0 = performance.now(), C = prep(M);
  pendings[kind] = (async () => {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null, timer = ctl && setTimeout(() => ctl.abort(), 45000);   // a hung fetch must not block the queue
    const r = await fetch(S.url, ctl ? { signal: ctl.signal } : undefined).finally(() => timer && clearTimeout(timer)); if (!r.ok) throw new Error("HTTP " + r.status + " " + S.url);
    const buf = await r.arrayBuffer(); S.bytes = buf.byteLength;
    const D = await parseGLB(buf), n = D.pos.length / 3;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(D.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(D.nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(D.uv, 2));
    g.setIndex(new THREE.BufferAttribute(D.idx, 1));
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = D.pos[i * 3], y = D.pos[i * 3 + 1], z = D.pos[i * 3 + 2], W = C.legacy ? weightsEmp(x, y, z) : weightsGen(C, x, y, z), mm = new Map();
      for (const [b, w] of W) mm.set(b, (mm.get(b) || 0) + w);
      const top = [...mm].filter((p) => C.legacy || p[1] > 0).sort((p, q) => q[1] - p[1]).slice(0, 4), s = top.reduce((t, p) => t + p[1], 0) || 1;
      top.forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w / s; });
      if (!top.length) { si[i * 4] = BI.hips; sw[i * 4] = 1; }
    }
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    if (M.tint) { g.setAttribute("zone", new THREE.BufferAttribute(new Float32Array(n), 1));   // dye zones: 0 = the mesh (classified per texel), 4+ = merged props
      let bu = null, bd = 1e9; for (let i = 0; i < n; i++) { const x = D.pos[i * 3], y = D.pos[i * 3 + 1], z = D.pos[i * 3 + 2], d = Math.abs(x) + Math.abs(y - 1.2) + Math.abs(z - 0.14); if (d < bd) { bd = d; bu = i; } }
      C.propUV = [D.uv[bu * 2], D.uv[bu * 2 + 1]]; }   // props sample the texture at one chest texel (their colour is set in the shader; the uv only keeps the normal map sane)
    g.computeBoundingSphere(); g.boundingSphere.radius += 0.6;   // poses (lying, arms out) stay inside the culling sphere
    const tex = (im, srgb) => { if (!im) return null; const t = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; };
    // Material: the model's metal map marks most of the robe as metal (≈0.9) — in three.js that reads black or chrome. Silk is not metal:
    // metalness 0, the roughness channel kept (green of the metal/rough map), the KHR_materials_specular boost (×2) dropped. Normal map at 1024².
    const mat = new THREE.MeshStandardMaterial({ map: tex(D.base, true), normalMap: tex(D.nrm), roughnessMap: tex(D.mr), roughness: 1.0, metalness: 0.0, envMapIntensity: 0.4, side: THREE.DoubleSide });
    mat.normalScale.set(1, -1);   // glTF normal maps with flipY = false and no tangents (as GLTFLoader)
    mat.name = "npc_" + kind + "_glb";
    if (M.legTint) {   // robe side slit shows a skin-coloured leg (huafei, 2026-12-24): warm texels low at the side take the robe colour
      const uLeg = { value: new THREE.Color(M.legTint).convertSRGBToLinear() };
      mat.onBeforeCompile = (sh) => { sh.uniforms.uLeg = uLeg;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRestL;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRestL = position;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uLeg; varying vec3 vRestL;")
          .replace("#include <map_fragment>", `#include <map_fragment>
  { vec3 tL = diffuseColor.rgb; float mxL = max(tL.r, max(tL.g, tL.b)), YL = dot(tL, vec3(0.2126, 0.7152, 0.0722));
    if ((tL.r - tL.b) > 0.3 * mxL && tL.r > 0.03 && vRestL.y > 0.08 && vRestL.y < 0.68 && abs(vRestL.x) > 0.07)
      diffuseColor.rgb = mix(tL, uLeg * clamp(YL / 0.25, 0.4, 1.2), 0.92); }`); };
      mat.customProgramCacheKey = () => "npcleg" + kind;
    }
    protos[kind] = { geo: g, mat, tris: D.idx.length / 3, C, kind, vars: {}, mats: {} };
    S.state = "ready"; S.ms = Math.round(performance.now() - t0); S.tris = protos[kind].tris;
    return protos[kind];
  })().catch((e) => { S.state = "failed"; S.err = String(e && e.message || e); S.ms = Math.round(performance.now() - t0); console.warn("npc: " + kind + " 模型未加载，继续用程序化人物 (" + S.err + ")"); return null; });
  return pendings[kind];
}
export function loadEmperorModel(url) { return loadModel("emperor", url); }

// ---- merged props (腰刀 for 侍卫, 灯笼 for 打更太监): plain cylinders skinned rigidly to one bone, zone ids ≥ 4 (their colour in the dye shader)
function variantGeo(P, extra) {
  if (!extra) return P.geo; if (P.vars[extra]) return P.vars[extra];
  const C = P.C, parts = [], V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const seg = (a, b, r0, r1, n, zone, bone) => { a = V(a); b = V(b); const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, n, 1, false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); parts.push([g, zone, bone]); };
  const along = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  if (extra === "sword") {   // 腰刀 on the left hip (+x), hilt up and forward, tip back (est.; after shiwei_front.png: black scabbard, brass fittings)
    const top = [0.232, 0.92, 0.15], tip = [0.275, 0.46, -0.13], hilt = [0.222, 1.03, 0.214];
    seg(top, tip, 0.021, 0.017, 8, 4, BI.hips);
    seg(along(top, tip, 0.9), tip, 0.022, 0.02, 8, 5, BI.hips); seg(top, along(top, tip, 0.07), 0.024, 0.024, 8, 5, BI.hips);
    seg(along(top, hilt, -0.03), along(top, hilt, 0.06), 0.042, 0.042, 10, 5, BI.hips);   // 刀镡
    seg(along(top, hilt, 0.06), hilt, 0.014, 0.014, 6, 4, BI.hips); seg(hilt, along(top, hilt, 1.15), 0.02, 0.012, 6, 5, BI.hips);
  } else if (extra === "lantern") {   // 打更灯笼 in the right hand (as js/npcfig.js prop lantern)
    const h = C.J.handR; seg(h, [h[0], h[1] - 0.24, h[2] + 0.23], 0.008, 0.008, 4, 7, BI.handR);
    seg([h[0], h[1] - 0.44, h[2] + 0.25], [h[0], h[1] - 0.24, h[2] + 0.25], 0.08, 0.08, 10, 6, BI.handR);
  }
  const G = P.geo, n0 = G.attributes.position.count; let n = n0, ni = G.index.count;
  for (const [g] of parts) { n += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), zn = new Float32Array(n), idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  pos.set(G.attributes.position.array); nor.set(G.attributes.normal.array); uv.set(G.attributes.uv.array); si.set(G.attributes.skinIndex.array); sw.set(G.attributes.skinWeight.array); idx.set(G.index.array);
  let o = n0, oi = G.index.count;
  for (const [g, zone, bone] of parts) { const c = g.attributes.position.count, gi = g.index.array;
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    for (let i = 0; i < c; i++) { const u = g.attributes.uv.array; uv[(o + i) * 2] = C.propUV[0] + u[i * 2] * 0.002; uv[(o + i) * 2 + 1] = C.propUV[1] + u[i * 2 + 1] * 0.002; si[(o + i) * 4] = bone; sw[(o + i) * 4] = 1; zn[o + i] = zone; }
    for (let k = 0; k < gi.length; k++) idx[oi + k] = gi[k] + o; o += c; oi += gi.length; g.dispose(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setAttribute("zone", new THREE.BufferAttribute(zn, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = G.boundingSphere.clone();
  return (P.vars[extra] = g);
}
// ---- dye (one material per colour set, all sharing the model's textures and one shader program): each texel is classed by its own colour
// (skin = warm, robe = the model's grey-blue, dark = 坎肩 / hat / belt / boots) and its rest position (vRest), then recoloured keeping the
// texel's brightness relative to the model's own average robe (Y 0.053) / dark cloth (Y 0.007) — folds and shading stay. Zones ≥ 4: props.
const lin = (h) => new THREE.Color(h).convertSRGBToLinear();
function dyeMat(P, dye) {
  const key = JSON.stringify(dye); if (P.mats[key]) return P.mats[key];
  const m = P.mat.clone(); m.name = P.mat.name + "_dye";
  const U = { uRobe: { value: lin(dye.robe || 0) }, uCoat: { value: lin(dye.coat || 0) }, uBelt: { value: lin(dye.belt || dye.coat || 0) }, uTassel: { value: lin(dye.tassel || 0) }, uFinial: { value: lin(dye.finial || 0) },
    uMode: { value: P.C.dyeMode === "maid" ? 1 : 0 },
    uOn: { value: new THREE.Vector4(dye.robe != null ? 1 : 0, dye.coat != null ? 1 : 0, dye.tassel != null ? 1 : 0, dye.belt != null ? 1 : 0) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float zone; varying float vZone; varying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position; vZone = zone;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uRobe, uCoat, uBelt, uTassel, uFinial; uniform vec4 uOn; uniform float uMode; varying float vZone; varying vec3 vRest;")
      .replace("#include <map_fragment>", `#include <map_fragment>
  { vec3 t = diffuseColor.rgb; float mx = max(t.r, max(t.g, t.b)), Y = dot(t, vec3(0.2126, 0.7152, 0.0722));
    bool warm = (t.r - t.b) > 0.3 * mx && t.r > 0.03;
    float light = smoothstep(0.016, 0.032, mx);
    vec3 robe = uOn.x > 0.5 ? uRobe * clamp(Y / 0.053, 0.25, 1.6) : t, o = t;
    float dk = clamp(pow(Y / 0.007, 0.6), 0.45, 1.5);
    if (uMode > 0.5) {   // 宫女: the pale green skirt / sleeves take the robe colour (brightness kept: median linear Y 0.47), the teal 坎肩 takes the coat colour if given
      vec3 l = t; float Yl = Y;
      if (!warm && vRest.y > 0.17 && vRest.y < 1.45) {
        if (Yl > 0.15 && t.g >= t.r * 0.95 && uOn.x > 0.5) o = uRobe * clamp(Yl / 0.47, 0.35, 1.5);
        else if (Yl < 0.12 && t.g > t.r * 1.5 && uOn.y > 0.5) o = uCoat * clamp(Yl / 0.03, 0.4, 1.6);
      }
    }
    else if (vZone > 3.5) { o = vZone < 4.5 ? vec3(0.018, 0.014, 0.011) : vZone < 5.5 ? vec3(0.42, 0.29, 0.08) : vZone < 6.5 ? vec3(0.6, 0.06, 0.03) : vec3(0.1, 0.05, 0.02);
      if (vZone > 5.5 && vZone < 6.5) totalEmissiveRadiance += vec3(0.5, 0.18, 0.04); }
    else if (!warm) {
      if (vRest.y > 1.53) { if (uOn.z > 0.5 && light < 0.5) { if (vRest.y > 1.685) o = uFinial; else if (vRest.y > 1.622) o = uTassel * dk; } }   // hat: brim stays black
      else if (vRest.y > 0.17) {
        bool coatZ = abs(vRest.x) < 0.28 && vRest.y > 0.73 && vRest.y < 1.44, belt = abs(vRest.y - 1.015) < 0.04;
        vec3 dark = coatZ ? (belt && uOn.w > 0.5 ? uBelt * dk : uOn.y > 0.5 ? uCoat * dk : t) : robe;
        o = mix(dark, robe, light);
      }
    }
    if (!warm && vRest.y < 0.21) o = mix(o, robe, 0.55 * (1.0 - smoothstep(0.12, 0.21, vRest.y)));   // hem seam dark spots (eunuch/guard/maid)
    if (warm && vRest.y > 0.08 && vRest.y < 0.68 && abs(vRest.x) > 0.07) o = mix(o, robe, 0.9);   // slit leg -> robe colour
    diffuseColor.rgb = o; }`);
  };
  m.customProgramCacheKey = () => "npcdye";
  return (P.mats[key] = m);
}

// one figure (same shape as js/npcfig.js makeFigure: { mesh, bones, rest, C, sex, step }) — the Animator drives it unchanged
// over (the person's js/npccast.js costume override): robe / coat colours become a dye; prop lantern → the lantern variant geometry
export function makeModelFig(kind, over) {
  const P = protos[kind]; if (!P) return null; const C = P.C, JJ = C.legacy ? J : C.J, A = C.legacy ? ARM : C;
  let geo = P.geo, mat = P.mat;
  if (C.tint) { const o = over || {}, dye = Object.assign({}, P.dye || {}); if (o.robe != null) dye.robe = o.robe; if (o.coat != null) dye.coat = o.coat;
    mat = dyeMat(P, dye);   // no colours given (most 太监): the shader leaves the texture as it is
    if (o.prop === "lantern" && !P.dye) geo = variantGeo(P, "lantern"); }
  const bones = BONES.map(([nm]) => { const b = new THREE.Bone(); b.name = nm; return b; });
  BONES.forEach(([nm, p], i) => { const w = JJ[nm]; if (p < 0) bones[i].position.set(w[0], w[1], w[2]); else { const q = JJ[BONES[p][0]]; bones[i].position.set(w[0] - q[0], w[1] - q[1], w[2] - q[2]); bones[p].add(bones[i]); } });
  const rb = new THREE.Bone(); rb.name = "robeB"; rb.position.set(0, (C.legacy ? RB_Y : C.rbY) - JJ.hips[1], 0); bones[BI.hips].add(rb); bones.push(rb);
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(bones[0]);
  const dA = A.theta - A.theta0; bones[BI.armL].rotation.z = dA; bones[BI.armR].rotation.z = -dA;   // bind in the model's A pose
  mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  bones[BI.armL].rotation.z = 0; bones[BI.armR].rotation.z = 0;
  bones[BI.foreL].rotation.order = bones[BI.foreR].rotation.order = "YXZ";   // a forearm's turn in / out (y) after its bend (x): folded hands meet
  mesh.castShadow = true; mesh.frustumCulled = true; mesh.name = "npc_" + kind + "_glb";
  const rest = bones.map((b) => b.position.clone());
  return { mesh, bones, rest, C: { sex: MODELS[kind].sex }, sex: MODELS[kind].sex, step: MODELS[kind].step, glb: true, kind, cfg: C };
}
export function makeEmperorFig() { return makeModelFig("emperor"); }

// pose fixes for this body (after the Animator's update): lying lifts the body a little more (the robe is thicker at the back
// than the procedural one). 候场 wait / 低头 lowhead hang the arms at the sides like stand (2026-12-23).
const FOLD = {};   // 2026-12-23: wait/lowhead are arms-at-sides now, no forearm fold-in
export const STAND = { z: 0.06, zGen: 0.03, walk: 0.5, acts: { stand: 1, lantern: 1, wait: 1, lowhead: 1 } };   // standing (and, half, walking): arms pulled in (rad; tools/emp/t_lie.js, est.)
export const LIE = { arm: [0.22, 0, 0.1], fore: [0, 0, 0], hand: [0, 0, 0] };   // left-side values (right mirrored in y / z)
const SEATG = { sit: 1, write: 1, swing: 1 };   // other models: hips put on the seat (荡秋千 too)
export function fixPose(fig, anim, dt) {
  const B = fig.bones, k = 1 - Math.exp(-dt * 6), tg = FOLD[anim.act] ? 1 : 0, G = fig.cfg && !fig.cfg.legacy ? fig.cfg : null;
  fig.fw = (fig.fw || 0) + (tg - (fig.fw || 0)) * k; const w = fig.fw * (1 - (anim.wW || 0));
  if (w > 0.001) { B[BI.foreL].rotation.y -= 0.3 * w; B[BI.foreR].rotation.y += 0.3 * w; B[BI.armL].rotation.z -= 0.1 * w; B[BI.armR].rotation.z += 0.1 * w; B[BI.foreL].rotation.z += 0.12 * w; B[BI.foreR].rotation.z -= 0.12 * w; }
  // seated (sit / 批折 write): the back panel squashed up to the waist (rest length 0.82 m → ≈ 0.07 m), so it stays above the seat (est.)
  const ts = (G ? SEATG : SEATED)[anim.act] ? 1 : 0; fig.sq = (fig.sq || 0) + (ts - (fig.sq || 0)) * k; const q = fig.sq * (1 - (anim.wW || 0));
  if (B[RB]) { B[RB].scale.y = 1 - (1 - SEAT_SQ) * q; B[RB].position.y = fig.rest[RB].y + SEAT_UP * q; }   // and lifted a little: its thigh share pulls it down
  if (G) {   // other models: hip drops scaled to the shorter legs (kneeling knees on the floor), but seated hips on the same seat; thighs tilted down
    const hy = B[BI.hips].position.y, ry = fig.rest[BI.hips].y, dyA = hy - ry;
    B[BI.hips].position.y = ry + dyA * (G.kScale + (1 - G.kScale) * q) + (0.95 - ry) * q;
    if (G.seatT && q > 0.001) for (const s of ["L", "R"]) { B[BI["thigh" + s]].rotation.x += G.seatT * q; B[BI["shin" + s]].rotation.x -= G.seatT * q; }
    // kneeling (跪 / 叩拜 / 跪呈 / 打千 / 万福): the back panel hangs from the lowered hips and would go through the floor; shorten it so its hem
    // stays at the floor (scale = waist height now / at rest)
    if (B[RB] && !SEATG[anim.act]) { const wy = G.rbY + (B[BI.hips].position.y - ry); B[RB].scale.y = Math.min(B[RB].scale.y, Math.max(SEAT_SQ, (wy - 0.01) / G.rbY)); }
  }
  // seated (not writing): ease the forearm bend and open the arms a little, wide sleeves stretch less (zhenhuan sit, 2026-12-24)
  if (q > 0.001 && anim.act !== "write") { B[BI.foreL].rotation.x *= 1 - 0.35 * q; B[BI.foreR].rotation.x *= 1 - 0.35 * q; B[BI.armL].rotation.z += 0.06 * q; B[BI.armR].rotation.z -= 0.06 * q; }
  // kneeling: the robe front follows the shins through the floor (lowest about -0.23 m); lift the whole figure so the hem pools on
  // the floor instead (knees stay hidden under the robe)
  const KNEEL = { kneel: 0.14, kowtow: 0.16, present: 0.13, qian: 0.07, wanfu: 0.06 };
  fig.kl = (fig.kl || 0) + (((KNEEL[anim.act] || 0) * (1 - (anim.wW || 0))) - (fig.kl || 0)) * k;
  if (fig.kl > 0.001) B[0].position.y += fig.kl;
  // walking (women, 2026-12-24 huafei legs splayed): the AI robe hem is wide (huafei ±0.30 m vs zhenhuan ±0.25 m) and its outer
  // panels are bound wholly to one thigh, so the fore/aft swing opens the hem like a split. Walk small-stepped and knees-in:
  // thigh swing eased, thighs rotated in (shin half back so the feet stay under the knees). Walking only (wW), sit/kneel untouched.
  const ww = anim.wW || 0;
  if (ww > 0.001 && fig.sex === "f") { const inn = (fig.kind === "huafei" ? 0.09 : 0.055) * ww;
    for (const [k, sd] of [["L", 1], ["R", -1]]) { B[BI["thigh" + k]].rotation.x *= 1 - 0.28 * ww; B[BI["shin" + k]].rotation.x *= 1 - 0.18 * ww;
      B[BI["thigh" + k]].rotation.z -= sd * inn; B[BI["shin" + k]].rotation.z += sd * inn * 0.45; } }
  const lw = anim.rootX ? Math.min(1, Math.abs(anim.rootX) / (Math.PI / 2)) : 0;
  if (anim.rootX) B[0].position.y += (G ? G.lieUp : 0.05) * lw;
  // lying: arms laid flat (the shared lie pose bends the forearms 23° forward, hidden by the procedural figure's big sleeves, but on this
  // model the hands rise off the bed): targets in LIE, blended in by how far the body has tipped back
  // standing / walking: the A-pose arms are bound rotated and hang ≈ 8.6° out; pull them in a little (the robe's sides stop them)
  const sw = Math.max(STAND.acts[anim.act] ? 1 - lw : 0, (anim.wW || 0) * STAND.walk) * (1 - w);
  fig.sw = (fig.sw || 0) + (sw - (fig.sw || 0)) * k; const sz = G ? STAND.zGen : STAND.z;
  if (fig.sw > 0.001 && sz) { B[BI.armL].rotation.z -= sz * fig.sw; B[BI.armR].rotation.z += sz * fig.sw; }
  const lv = lw * (1 - (anim.wW || 0));
  if (lv > 0.001) for (const [k, sd] of [["L", 1], ["R", -1]]) for (const [bn, t] of [["arm", LIE.arm], ["fore", LIE.fore], ["hand", LIE.hand]]) {
    const e = B[BI[bn + k]].rotation; e.x += (t[0] - e.x) * lv; e.y += (sd * t[1] - e.y) * lv; e.z += (sd * t[2] - e.z) * lv; }
}
