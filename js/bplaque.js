// 全城匾额 (hark2, 2026-12-18 第八轮, user e9b7bd4b): Canvas-drawn 匾 for every named 宫门 / 院门 and main 殿宇 that had none.
//  · 宫门 / 院门 = 蓝底金字, 正殿 / 殿宇 = 黑底金字 (user's rule); gilt 云纹 frame; characters in 繁体, read right to left as on the
//    old horizontal plaques. 满文 (满汉合璧) is not drawn. Text is program-drawn; no photo or AI image is used.
//  · Size follows the opening / 明间: 随墙门 ≈ 0.62 m high, 门殿 ≈ 0.8 m, 殿 by its 斗拱 band (0.8–1.5 m); width by character count,
//    capped at ~0.8 × 明间. All sizes are estimates (估计), not measured.
//  · One atlas (2048²) and one merged mesh for the whole city → 1 draw call. Placed from the same data the buildings are built from
//    (KIT.hallFrame for kit halls, binner.js bodyOf for 门殿, the liulimen defaults for 随墙门), so nothing is hand-positioned.
//  · Existing plaques: 太和殿 / 中和殿 / 保和殿 / 体仁阁 / 弘义阁 (photo textures in the kit) are kept; 顺贞门 (garden.js, simplified,
//    left-to-right) is re-faced here as 順貞門 right-to-left; 乾清宫 殿内「正大光明」is re-faced in js/binterior.js.
import { BUILDINGS, V2_SPECS } from "../data/buildings.js";
import { B_BUILDINGS, B_SPECS, B_COURTS } from "../data/zone-b.js";
import { INNER, GARDEN_GATES, WU_GATES } from "../data/zone-b-inner.js";
import { bodyOf } from "./areas/binner.js";
const THREE = window.THREE;

// 简 → 繁 for the characters used here
const TRAD = { 门: "門", 宫: "宮", 钟: "鍾", 阳: "陽", 寿: "壽", 储: "儲", 极: "極", 长: "長", 宁: "寧", 养: "養", 乐: "樂", 颐: "頤", 轩: "軒",
  斋: "齋", 庆: "慶", 华: "華", 熏: "薰", 后: "後", 协: "協", 贞: "貞", 运: "運", 钦: "欽", 苍: "蒼", 顺: "順", 敛: "斂", 揽: "攬", 胜: "勝",
  义: "義", 广: "廣", 凤: "鳳", 隆: "隆", 增: "增", 则: "則", 琼: "瓊", 宝: "寶", 锡: "錫", 庆_: "慶", 蹈: "蹈", 保: "保", 泰: "泰",
  咸: "咸", 东: "東", 两: "兩", 赵: "趙", 启: "啟", 乾: "乾", 坤: "坤", 镇: "鎮", 龙: "龍", 万: "萬", 杰: "傑", 为: "為", 与: "與" };
const trad = (s) => [...s].map((c) => TRAD[c] || c).join("");
const SKIP = /估计|所/;

// ---------------------------------------------------------------------------------------------------------- plaque list (page frame)
// each: { text, kind: "gate" | "hall", x, y, z, rot, w, h, tilt }
function rotP(px, pz, rot, x, z) { const c = Math.cos(rot), s = Math.sin(rot); return [px + x * c + z * s, pz - x * s + z * c]; }
const aspect = (n) => 0.92 * n + 0.62;
function hallPlaque(list, name, kind, S, pos, rot) {
  const KIT = window.GGKit, F = KIT.hallFrame(Object.assign({}, S, { page: { x: 0, y: 0, z: 0, rot: 0 } }));
  const mid = S.bays[Math.floor(S.bays.length / 2)], n = [...name].length;
  let y, z, h;
  // hung on the 额枋 / 平板枋 under the 斗拱 (so the 挑檐 does not hide its top), proud of the beam face, leaning out
  if (S.double) { h = Math.min(1.5, Math.max(0.85, F.zxU - F.jTop + 0.4)); y = F.jTop + 0.2; z = F.RW[1] + 0.5; }
  else { h = Math.min(1.3, Math.max(0.8, F.zxL - F.eTop + 0.35)); y = F.eTop - 0.02; z = F.RW[0] + 0.45; }
  let w = h * aspect(n); if (w > mid * 0.82) { w = mid * 0.82; h = Math.max(0.6, w / aspect(n)); }
  const [x2, z2] = rotP(pos[0], pos[2], rot, 0, z);
  list.push({ text: trad(name), kind, x: x2, y: pos[1] + y, z: z2, rot, w, h, tilt: 0.12 });
}
function wallGatePlaque(list, name, x, z, rot) {   // 随墙琉璃门 (KIT.liulimen defaults: w 5.4, d 2.1, opening 2.3 × 3.2, 额枋 at 3.52)
  const n = [...name].length, h = 0.62, w = Math.min(2.3, h * aspect(n)), [x2, z2] = rotP(x, z, rot, 0, 1.05 + 0.08);
  list.push({ text: trad(name), kind: "gate", x: x2, y: 3.42, z: z2, rot, w, h, tilt: 0.06 });
}
function hallGatePlaque(list, g) {   // 门殿 (binner.js simpleHall → KIT.yingshanHall: 檐柱 at ±D/2, 台明 0.5, colH from depth)
  const b = bodyOf(g.w, g.d || 10, g.bays || 5), colH = Math.min(5.2, Math.max(3.4, 3.0 + b.D * 0.2)), mid = b.bays[Math.floor(b.bays.length / 2)];
  const n = [...g.name].length, h = 0.8, w = Math.min(mid * 0.8, h * aspect(n)), [x2, z2] = rotP(g.at[0], g.at[1], g.rot || 0, 0, b.D / 2 + 0.3);
  list.push({ text: trad(g.name), kind: "gate", x: x2, y: 0.5 + colH - 0.3, z: z2, rot: g.rot || 0, w, h, tilt: 0.1 });
}
// A 区 kit buildings that carry no plaque (the 三台 halls and 体仁阁 / 弘义阁 have theirs in the kit)
const A_GATES = { wumen_zhenglou: "午门", taihemen: "太和门", zhendumen: "贞度门", zhaodemen: "昭德门", xihemen: "熙和门", xiehemen: "协和门",
  zuoyimen: "左翼门", youyimen: "右翼门", zhongzuomen: "中左门", zhongyoumen: "中右门", houzuomen: "后左门", houyoumen: "后右门",
  qianqingmen: "乾清门", kunningmen: "坤宁门", shenwumen: "神武门", jingyunmen: "景运门", longzongmen: "隆宗门", tianyimen: "天一门",
  rijingmen: "日精门", yuehuamen: "月华门" };
const A_HALLS = { qianqinggong: "乾清宫", jiaotaidian: "交泰殿", kunninggong: "坤宁宫", qinandian: "钦安殿" };
const OUT_GATES = { donghuamen: "东华门", xihuamen: "西华门" };
export function plaqueList() {
  const list = [], KIT = window.GGKit;
  const specOf = (b) => B_SPECS[b.kit] || V2_SPECS[b.kit] || (KIT && KIT.SPECS[b.kit]);
  for (const b of BUILDINGS) {
    const name = A_GATES[b.id] || A_HALLS[b.id]; if (!name) continue;
    const S = specOf(b); if (!S || S.type !== "hall") continue;
    hallPlaque(list, name, A_GATES[b.id] ? "gate" : "hall", S, b.pos, b.rot || 0);
  }
  for (const b of B_BUILDINGS) {
    const S = specOf(b); if (!S || S.type !== "hall" || /jiaolou/.test(b.id)) continue;
    const gate = OUT_GATES[b.id]; if (!gate && SKIP.test(b.name)) continue;
    hallPlaque(list, gate || b.name, gate ? "gate" : "hall", S, b.pos, b.rot || 0);
  }
  for (const c of B_COURTS) if (c.gate && c.gateAt) { wallGatePlaque(list, c.gate, c.gateAt[0], c.gateAt[1], 0); list[list.length - 1].area = c.side === "east" ? "dongliugong" : "xiliugong"; }
  for (const G of INNER) for (const g of G.gates) {
    if (SKIP.test(g.name)) continue;
    if (g.kind === "hall") hallGatePlaque(list, g);
    else wallGatePlaque(list, g.name, g.at[0], g.at[1], g.rot || 0);   // triple: the centre 随墙门
    list[list.length - 1].area = G.id;   // shown only while its area (the gate itself) is built
  }
  return list;
}

// ---------------------------------------------------------------------------------------------------------- atlas + merged mesh
const AW = 2048, TW = 340, TH = 96, COLS = Math.floor(AW / TW), FONT = "'Noto Serif CJK TC','Noto Serif CJK SC','Source Han Serif TC','Songti TC','STSong','SimSun','PMingLiU',serif";
function drawPlaque(c, x0, y0, wpx, hpx, text, kind) {
  const fr = Math.round(hpx * 0.13);
  // gilt 云纹 frame (two tones), then the field
  c.fillStyle = "#8a6a2c"; c.fillRect(x0, y0, wpx, hpx);
  c.fillStyle = "#b08a42"; c.fillRect(x0 + 2, y0 + 2, wpx - 4, hpx - 4);
  c.strokeStyle = "#5e4519"; c.lineWidth = 1.4;
  for (let x = x0 + fr; x < x0 + wpx - fr; x += fr * 1.3) for (const y of [y0 + fr / 2, y0 + hpx - fr / 2]) { c.beginPath(); c.arc(x, y, fr * 0.32, 0.3, 5.4); c.stroke(); }
  for (let y = y0 + fr; y < y0 + hpx - fr; y += fr * 1.3) for (const x of [x0 + fr / 2, x0 + wpx - fr / 2]) { c.beginPath(); c.arc(x, y, fr * 0.32, 0.3, 5.4); c.stroke(); }
  const fx = x0 + fr, fy = y0 + fr, fw = wpx - 2 * fr, fh = hpx - 2 * fr;
  const gr = c.createLinearGradient(0, fy, 0, fy + fh);
  if (kind === "gate") { gr.addColorStop(0, "#1d3566"); gr.addColorStop(1, "#142650"); } else { gr.addColorStop(0, "#1c1a18"); gr.addColorStop(1, "#0e0d0c"); }
  c.fillStyle = gr; c.fillRect(fx, fy, fw, fh);
  c.strokeStyle = "#c9a24e"; c.lineWidth = 1.5; c.strokeRect(fx + 2, fy + 2, fw - 4, fh - 4);
  // characters right → left, raised gold
  const ch = [...text], n = ch.length, cell = Math.min(fh * 0.86, (fw - fh * 0.2) / n), fs = Math.floor(cell * 0.9);
  c.font = `bold ${fs}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
  const span = cell * n, xs = fx + fw / 2 + span / 2 - cell / 2, ym = fy + fh / 2 + fs * 0.04;
  for (let i = 0; i < n; i++) {
    const x = xs - i * cell;
    c.fillStyle = "#3a2a0c"; c.fillText(ch[i], x + 1.2, ym + 1.4);
    const tg = c.createLinearGradient(0, ym - fs / 2, 0, ym + fs / 2); tg.addColorStop(0, "#f0d58a"); tg.addColorStop(1, "#c4962f");
    c.fillStyle = tg; c.fillText(ch[i], x, ym);
  }
}
export function plaqueAtlasMesh(list) {   // → Group: one merged mesh per host area ("" = kit buildings, always shown); all share one atlas material
  const rows = Math.ceil((list.length + 1) / COLS), AH = Math.min(2048, Math.pow(2, Math.ceil(Math.log2(rows * TH))));
  const cv = document.createElement("canvas"); cv.width = AW; cv.height = AH; const c = cv.getContext("2d");
  c.fillStyle = "#8a6a2c"; c.fillRect(0, 0, AW, AH);   // tile 0 (and the gaps) = frame colour for the box sides
  const buckets = {};
  const ax = new THREE.Vector3(), m4 = new THREE.Matrix4(), mr = new THREE.Matrix4(), nm = new THREE.Matrix3();
  list.forEach((p, i) => {
    const t = i + 1, tx = (t % COLS) * TW, ty = Math.floor(t / COLS) * TH;
    const wpx = Math.min(TW - 4, Math.round((TH - 4) * p.w / p.h)), hpx = TH - 4, ox = tx + 2 + Math.round((TW - 4 - wpx) / 2), oy = ty + 2;
    drawPlaque(c, ox, oy, wpx, hpx, p.text, p.kind);
    const u0 = ox / AW, u1 = (ox + wpx) / AW, v1 = 1 - oy / AH, v0 = 1 - (oy + hpx) / AH;
    const g = new THREE.BoxGeometry(p.w, p.h, 0.12), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) { const f = Math.floor(k / 4); if (f === 4) uv.setXY(k, u0 + uv.getX(k) * (u1 - u0), v0 + uv.getY(k) * (v1 - v0)); else uv.setXY(k, 1 / AW, 1 - 1 / AH); }
    m4.makeRotationY(p.rot); mr.makeRotationX(p.tilt); m4.multiply(mr); m4.setPosition(p.x, p.y, p.z);   // top leans out, toward the viewer
    g.applyMatrix4(m4); const B = buckets[p.area || ""] || (buckets[p.area || ""] = { P: [], N: [], U: [], idx: [] }), P = B.P, base = P.length / 3, a = g.attributes;
    P.push(...a.position.array); B.N.push(...a.normal.array); B.U.push(...a.uv.array); for (const q of g.index.array) B.idx.push(base + q); g.dispose();
  });
  const t = new THREE.CanvasTexture(cv); if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.15, emissive: 0x0a0806, name: "b_plaques" }); mat.userData.shared = true;
  const root = new THREE.Group(); root.name = "b_plaques"; root.userData.atlas = cv;
  for (const [area, B] of Object.entries(buckets)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(B.P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(B.N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(B.U, 2)); geo.setIndex(B.idx); geo.computeBoundingSphere();
    const me = new THREE.Mesh(geo, mat); me.name = "b_plaques_" + (area || "kit"); me.userData.area = area; me.castShadow = false; me.receiveShadow = true; root.add(me);
  }
  return root;
}
// 顺贞门 (garden.js) 匾: re-face its material with the same drawing (順貞門, right to left, blue)
function refaceShunzhen(group) {
  group.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.name !== "int_plaque" || Math.abs(o.position.z + 923.02) > 0.5 || o.userData.bPlq) return;
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 160; drawPlaque(cv.getContext("2d"), 0, 0, 512, 160, "順貞門", "gate");
    const t = new THREE.CanvasTexture(cv); if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
    o.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.15, name: "b_plaque_shunzhen" }); o.userData.bPlq = true;
  });
}
export function installBPlaques(Streamer) {
  const P = Streamer.prototype; if (P.__bPlq) return; P.__bPlq = true;
  const upd = P.update, ens = P.ensureArea;
  P.update = function () {
    if (!this.__plq && !/[?&]noplq\b/.test(location.search)) {
      this.__plq = true;
      try { const list = plaqueList(), me = plaqueAtlasMesh(list); this.scene.add(me); this.__plqGroup = me; window.__bPlaques = list; console.log("b plaques", list.length, me.children.length + " meshes"); }
      catch (err) { console.warn("[bplaque]", err); }
    }
    if (this.__plqGroup) for (const m of this.__plqGroup.children) if (m.userData.area) { const a = this.areas.find((q) => q.id === m.userData.area); m.visible = !!(a && a.state === "on"); }
    return upd.apply(this, arguments);
  };
  P.ensureArea = async function (a) { const r = await ens.apply(this, arguments); try { if (a.id === "garden" && a.group) refaceShunzhen(a.group); } catch (e) {} return r; };
}
