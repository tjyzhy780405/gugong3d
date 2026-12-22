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
const RB = BONES.length, RB_Y = 1.0, SEAT_SQ = 0.08, SEAT_UP = 0.07, SEATED = { sit: 1, write: 1 };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// weights of one rest vertex: [[bone, w], …]
function weightsOf(x, y, z) {
  const L = x >= 0, ax = Math.abs(x), W = [];
  // arm membership: a line through the armpit (below it the gap between sleeve and robe, above it the shoulder cap)
  let arm = 0;
  if (y > 0.7 && y < 1.48) { const b = y < 1.1 ? 0.179 + (1.1 - y) * 0.53 : 0.179 + (y - 1.1) * 0.25, wd = y < 1.1 ? 0.012 : 0.035; arm = sm(b - wd, b + wd, ax); }
  let rest = 1;
  if (arm > 0) {
    const sx = ARM.sx, sy = ARM.sy, ux = Math.sin(ARM.theta), uy = -Math.cos(ARM.theta), t = (ax - sx) * ux + (y - sy) * uy;   // distance along the A-pose arm
    const a = arm * sm(-0.05, 0.07, t), k = L ? "L" : "R";
    const f = sm(ARM.upper - 0.05, ARM.upper + 0.04, t), h = sm(ARM.upper + ARM.lower - 0.03, ARM.upper + ARM.lower + 0.03, t);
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

let proto = null, pending = null;
export const GLB = { state: "idle", url: "assets/npc/emperor_web.glb", ms: 0, bytes: 0, err: null };
export function loadEmperorModel(url) {
  if (pending) return pending;
  if (url) GLB.url = url;
  GLB.state = "loading"; const t0 = performance.now();
  pending = (async () => {
    const r = await fetch(GLB.url); if (!r.ok) throw new Error("HTTP " + r.status + " " + GLB.url);
    const buf = await r.arrayBuffer(); GLB.bytes = buf.byteLength;
    const D = await parseGLB(buf), n = D.pos.length / 3;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(D.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(D.nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(D.uv, 2));
    g.setIndex(new THREE.BufferAttribute(D.idx, 1));
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const W = weightsOf(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]), mm = new Map();
      for (const [b, w] of W) mm.set(b, (mm.get(b) || 0) + w);
      const top = [...mm].sort((p, q) => q[1] - p[1]).slice(0, 4), s = top.reduce((t, p) => t + p[1], 0) || 1;
      top.forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w / s; });
      if (!top.length) { si[i * 4] = BI.hips; sw[i * 4] = 1; }
    }
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    g.computeBoundingSphere(); g.boundingSphere.radius += 0.6;   // poses (lying, arms out) stay inside the culling sphere
    const tex = (im, srgb) => { if (!im) return null; const t = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; };
    // Material: the model's metal map marks most of the robe as metal (≈0.9) — in three.js that reads black or chrome. Silk is not metal:
    // metalness 0, the roughness channel kept (green of the metal/rough map), the KHR_materials_specular boost (×2) dropped. Normal map at 1024².
    const mat = new THREE.MeshStandardMaterial({ map: tex(D.base, true), normalMap: tex(D.nrm), roughnessMap: tex(D.mr), roughness: 1.0, metalness: 0.0, envMapIntensity: 0.4, side: THREE.DoubleSide });
    mat.normalScale.set(1, -1);   // glTF normal maps with flipY = false and no tangents (as GLTFLoader)
    mat.name = "npc_emperor_glb";
    proto = { geo: g, mat, tris: D.idx.length / 3 };
    GLB.state = "ready"; GLB.ms = Math.round(performance.now() - t0); GLB.tris = proto.tris;
    return proto;
  })().catch((e) => { GLB.state = "failed"; GLB.err = String(e && e.message || e); GLB.ms = Math.round(performance.now() - t0); console.warn("npc: 皇帝模型未加载，继续用程序化人物 (" + GLB.err + ")"); return null; });
  return pending;
}

// one figure (same shape as js/npcfig.js makeFigure: { mesh, bones, rest, C, sex, step }) — the Animator drives it unchanged
export function makeEmperorFig() {
  if (!proto) return null;
  const bones = BONES.map(([nm]) => { const b = new THREE.Bone(); b.name = nm; return b; });
  BONES.forEach(([nm, p], i) => { const w = J[nm]; if (p < 0) bones[i].position.set(w[0], w[1], w[2]); else { const q = J[BONES[p][0]]; bones[i].position.set(w[0] - q[0], w[1] - q[1], w[2] - q[2]); bones[p].add(bones[i]); } });
  const rb = new THREE.Bone(); rb.name = "robeB"; rb.position.set(0, RB_Y - J.hips[1], 0); bones[BI.hips].add(rb); bones.push(rb);
  const mesh = new THREE.SkinnedMesh(proto.geo, proto.mat); mesh.add(bones[0]);
  const dA = ARM.theta - ARM.theta0; bones[BI.armL].rotation.z = dA; bones[BI.armR].rotation.z = -dA;   // bind in the model's A pose
  mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  bones[BI.armL].rotation.z = 0; bones[BI.armR].rotation.z = 0;
  bones[BI.foreL].rotation.order = bones[BI.foreR].rotation.order = "YXZ";   // a forearm's turn in / out (y) after its bend (x): folded hands meet
  mesh.castShadow = true; mesh.frustumCulled = true; mesh.name = "npc_emperor_glb";
  const rest = bones.map((b) => b.position.clone());
  return { mesh, bones, rest, C: { sex: "m" }, sex: "m", step: 0.33, glb: true };
}

// pose fixes for this body (after the Animator's update): the hands-in-sleeves poses (候场 wait, 低头 lowhead) fold the forearms further in
// (the model's sleeves are wider and its shoulders a little narrower than the procedural figure's, so the shared pose leaves the hands apart);
// lying lifts the body a little more (the robe is thicker at the back than the procedural one).
const FOLD = { wait: 1, lowhead: 1 };
export const STAND = { z: 0.06, walk: 0.5, acts: { stand: 1, lantern: 1 } };   // standing (and, half, walking): arms pulled in (rad; tools/emp/t_lie.js, est.)
export const LIE = { arm: [0.22, 0, 0.1], fore: [0, 0, 0], hand: [0, 0, 0] };   // left-side values (right mirrored in y / z)
export function fixPose(fig, anim, dt) {
  const B = fig.bones, k = 1 - Math.exp(-dt * 6), tg = FOLD[anim.act] ? 1 : 0;
  fig.fw = (fig.fw || 0) + (tg - (fig.fw || 0)) * k; const w = fig.fw * (1 - (anim.wW || 0));
  if (w > 0.001) { B[BI.foreL].rotation.y -= 0.3 * w; B[BI.foreR].rotation.y += 0.3 * w; B[BI.armL].rotation.z -= 0.1 * w; B[BI.armR].rotation.z += 0.1 * w; B[BI.foreL].rotation.z += 0.12 * w; B[BI.foreR].rotation.z -= 0.12 * w; }
  // seated (sit / 批折 write): the back panel squashed up to the waist (rest length 0.82 m → ≈ 0.07 m), so it stays above the seat (est.)
  const ts = SEATED[anim.act] ? 1 : 0; fig.sq = (fig.sq || 0) + (ts - (fig.sq || 0)) * k; const q = fig.sq * (1 - (anim.wW || 0));
  if (B[RB]) { B[RB].scale.y = 1 - (1 - SEAT_SQ) * q; B[RB].position.y = fig.rest[RB].y + SEAT_UP * q; }   // and lifted a little: its thigh share pulls it down
  const lw = anim.rootX ? Math.min(1, Math.abs(anim.rootX) / (Math.PI / 2)) : 0;
  if (anim.rootX) B[0].position.y += 0.05 * lw;
  // lying: arms laid flat (the shared lie pose bends the forearms 23° forward, hidden by the procedural figure's big sleeves, but on this
  // model the hands rise off the bed): targets in LIE, blended in by how far the body has tipped back
  // standing / walking: the A-pose arms are bound rotated and hang ≈ 8.6° out; pull them in a little (the robe's sides stop them)
  const sw = Math.max(STAND.acts[anim.act] ? 1 - lw : 0, (anim.wW || 0) * STAND.walk) * (1 - w);
  fig.sw = (fig.sw || 0) + (sw - (fig.sw || 0)) * k;
  if (fig.sw > 0.001 && STAND.z) { B[BI.armL].rotation.z -= STAND.z * fig.sw; B[BI.armR].rotation.z += STAND.z * fig.sw; }
  const lv = lw * (1 - (anim.wW || 0));
  if (lv > 0.001) for (const [k, sd] of [["L", 1], ["R", -1]]) for (const [bn, t] of [["arm", LIE.arm], ["fore", LIE.fore], ["hand", LIE.hand]]) {
    const e = B[BI[bn + k]].rotation; e.x += (t[0] - e.x) * lv; e.y += (sd * t[1] - e.y) * lv; e.z += (sd * t[2] - e.z) * lv; }
}
