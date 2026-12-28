// B 区 宫城以内院落 (hark2, 第四轮): generic builder for one INNER group (data/zone-b-inner.js) — 院墙 with openings sized to the gates
// that stand in them, gates (门殿 = through 硬山/歇山 hall; 随墙琉璃门; 皇极门 three 琉璃门), and every non-kit hall as a KIT.yingshanHall
// (配殿 / 后殿 / 楼阁, 不写实). Kit halls (正殿) are streamed by world.js (B_BUILDINGS). All sizes not in the ledger: est.
import { makeArea, finish } from "./common.js";
import { INNER } from "../../data/zone-b-inner.js";
import { liulimenAuto, hallLeaves, yingshanEnter, flushLeaves } from "../bdoors.js";
import { jiulongbi } from "./bjiulong.js";   // 第七轮细化: 九龙壁   // 第七轮: gates open on approach
import { fengxianInterior, yuqingInterior, zhaigongInterior, furnishArea } from "../props.js";   // 2026-12-26 三院内部陈设 (用户实机确认为空)

const WT = 0.9, TOUT = 0.9;
export function bodyOf(w, d, n) {   // ledger footprint (incl. 台明) → hall body: bays (equal, 明间 a little wider) and column depth
  const L = Math.max(3.0, w - 2 * WT - TOUT), D = Math.max(3.2, d - 2 * TOUT - 1.4), k = Math.max(1, n || Math.max(1, Math.round(L / 4.2)));
  const wts = Array.from({ length: k }, (_, i) => (i === Math.floor(k / 2) && k > 1 ? 1.2 : 1.0)), s = wts.reduce((a, c) => a + c, 0);
  return { bays: wts.map((x) => +((x * L) / s).toFixed(2)), L, D };
}
function simpleHall(K, KIT, cols, x, z, rot, b, o, A) {
  const colH = Math.min(5.2, Math.max(3.4, 3.0 + b.D * 0.2)), lang = b.D > 7 ? 1.4 : 1.0;
  const mid = b.bays[Math.floor(b.bays.length / 2)];
  const q = { x, y: 0, z, rot, bays: b.bays, depth: b.D, colH, lang, taiH: 0.5, stairs: [Math.min(mid, 3.6)], roof: o.roof === "xieshan" ? "xieshan" : "yingshan", through: !!o.through };
  if (A && !o.through) yingshanEnter(KIT, K, cols, q, A); else KIT.yingshanHall(K, q, cols);   // 第七轮补: 房门走近自动开
  // 2026-12-28 楼层: storeys>1 逐层叠建 (腰檐/平座), 上层收分, 无碰撞 (下层可进)
  for (let t = 1; t < (o.storeys || 1); t++) {
    const sc = 1 - t * 0.07, tmp = [];
    KIT.yingshanHall(K, { x, y: 0.5 + t * (colH + 1.15), z, rot, bays: b.bays.map((v) => v * sc), depth: b.D * sc,
      colH: colH * 0.92, lang: lang * 0.8, taiH: 0.18, stairs: [], roof: q.roof, through: false }, tmp);
  }
}
export function buildInner(ctx, id) {
  const G = INNER.find((g) => g.id === id), A = makeArea(ctx, id), { K, cols } = A, KIT = ctx.KIT;
  // gates first: each one tells the wall it stands in how wide its opening is
  const open = [];
  for (const g of G.gates) {
    const [x, z] = g.at;
    if (g.kind === "hall") {
      const b = bodyOf(g.w, g.d || 10, g.bays || 5);
      simpleHall(K, KIT, cols, x, z, g.rot || 0, b, { roof: "xieshan", through: true });
      { const mid = b.bays[Math.floor(b.bays.length / 2)]; hallLeaves(KIT, K, { x, z, rot: g.rot || 0, y: 0.5, w: Math.min(mid - 0.5, 3.6), h: Math.min(4.2, Math.max(3.4, 3.0 + b.D * 0.2)) * 0.82 }, A); }
      open.push({ x, z, w: b.L + 2 * WT - 0.3 });
    } else if (g.kind === "triple") {   // three 随墙琉璃门 (皇极门), short walls between
      const off = g.off || 8.6;
      for (const o of [-off, 0, off]) liulimenAuto(KIT, K, cols, { x: x + o, y: 0, z, rot: g.rot || 0 }, A);
      for (const s of [-1, 1]) KIT.yuanqiang(K, [x + s * 2.7, z], [x + s * (off - 2.7), z], { h: 6.0, t: 1.0, xiajian: 1.1 }, cols);
      open.push({ x, z, w: 2 * off + 5.4 - 0.2 });
    } else {
      liulimenAuto(KIT, K, cols, { x, y: 0, z, rot: g.rot || 0 }, A);
      open.push({ x, z, w: 5.2, vert: Math.abs(Math.sin(g.rot || 0)) > 0.5 });
    }
  }
  // walls: gaps listed in the data, widened / narrowed to the gate found at that spot
  for (const [ax, az, bx, bz, hh, gaps] of G.walls) {
    const horiz = Math.abs(bz - az) < 0.01, u0 = horiz ? Math.min(ax, bx) : Math.min(az, bz), u1 = horiz ? Math.max(ax, bx) : Math.max(az, bz), line = horiz ? az : ax;
    const cuts = gaps.map(([at, w]) => {
      const g = open.find((o) => (horiz ? Math.abs(o.z - line) < 1.5 && Math.abs(o.x - at) < 3 : Math.abs(o.x - line) < 1.5 && Math.abs(o.z - at) < 3));
      return [at, g ? g.w : w];
    }).sort((p, q) => p[0] - q[0]);
    let s = u0; const W = { h: hh, t: 1.1, xiajian: 1.2 };
    const run = (a, b) => { if (b - a < 0.3) return; KIT.yuanqiang(K, horiz ? [a, line] : [line, a], horiz ? [b, line] : [line, b], W, cols); };
    for (const [at, w] of cuts) { run(s, at - w / 2); s = at + w / 2; }
    run(s, u1);
  }
  // 第六轮: plain step boxes [x0, z0, x1, z1, top] (庑门 踏跺), est.
  for (const [x0, z0, x1, z1, y] of G.steps || []) { K.box(KIT.bMaterials(K).step, x0, 0, z0, x1, y, z1, false, K.boxUV(1.2)); cols.push([x0, 0, z0, x1, y, z1]); }
  // 九龙壁-type 琉璃影壁 (KIT.yingbi, glazed), est.
  for (const S of G.screens || []) if (S.jiulong) jiulongbi(K, KIT, cols, { x: S.at[0], z: S.at[1], face: -1 }, A); else KIT.yingbi(K, { x: S.at[0], y: 0, z: S.at[1], rot: S.rot || 0, w: S.w, h: S.h, t: 1.6, baseH: 1.0, style: "glaze" }, cols);
  // non-traditional block (宝蕴楼, 1915 西式库房): two-storey brick mass with a low hipped cap, est.
  for (const H of G.halls) if (H.block) {
    const [x, z] = H.at, hx = H.w / 2, hz = H.d / 2, M = KIT.bMaterials(K);
    K.box(M.step || K.M.paveStone, x - hx - 0.6, 0, z - hz - 0.6, x + hx + 0.6, 0.6, z + hz + 0.6, false, K.boxUV(2.0));
    K.box(K.M.brick, x - hx, 0.6, z - hz, x + hx, 12.0, z + hz, false, K.boxUV(2.0));
    K.box(K.M.brick, x - hx - 0.4, 6.1, z - hz - 0.4, x + hx + 0.4, 6.5, z + hz + 0.4, false, K.boxUV(2.0));   // 腰檐线
    K.box(K.M.paveStone, x - hx - 0.6, 12.0, z - hz - 0.6, x + hx + 0.6, 12.6, z + hz + 0.6, false, K.boxUV(2.0));
    cols.push([x - hx - 0.6, 0, z - hz - 0.6, x + hx + 0.6, 12.6, z + hz + 0.6]);
  }
  for (const H of G.halls) if (H.simple) simpleHall(K, KIT, cols, H.at[0], H.at[1], H.rot || 0, bodyOf(H.w, H.d, H.n), H, /戏台/.test(H.name) ? null : A);   // w = facade length (local x), d = depth
  // 2026-12-26: 奉先殿/毓庆宫/斋宫内部陈设 (几何进本 area K 批次合并)
  const furn = [];   // 陈设按殿成组 (近显远隐, js/props.js captureFurnish)
  if (id === "b_fengxian") furn.push(...fengxianInterior(K, cols));
  if (id === "b_zhaiyu") { furn.push(...yuqingInterior(K, cols), ...zhaigongInterior(K, cols)); }
  furn.push(...furnishArea(K, cols, id));   // 2026-12-27 空殿陈设补全 ABC级
  A.extra = (A.extra || []).concat(furn);
  flushLeaves(A);
  return finish(A);
}
