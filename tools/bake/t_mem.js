// JS 堆 + 显存估算, same poses for base / new (run alone, CHROME_ARGS="--enable-precise-memory-info --js-flags=--expose-gc"): at each pose
// settle the streaming, gc() twice, then usedJSHeapSize and an estimate of GPU-resident data: every unique BufferAttribute / index (byteLength,
// shared attributes counted once) and every unique texture (w × h × 4 × 4/3 with mips) reachable from the scene (materials + shader uniforms).
const d = window.__dbg, R = d.renderer, r0 = R.render.bind(R), T = d.THREE, V = JSON.parse(POSES); window.__noAdapt = true;
if (window.__npc) window.__npc.setRate(0);
d.env.mode = "manual"; d.env.manualMin = 630;
const out = { poses: [] };
function gpu() {
  const attrs = new Set(), texs = new Set(); let ab = 0, tb = 0, meshes = 0;
  const addTex = (t) => { if (t && t.isTexture && !texs.has(t)) { texs.add(t); const im = t.image; const w = im ? im.width || (im.data && t.image.width) || 0 : 0, h = im ? im.height || 0 : 0; tb += w * h * 4 * (t.generateMipmaps !== false && !t.isDataTexture ? 4 / 3 : 1); } };
  d.scene.traverse((o) => {
    if (o.geometry) { meshes++; const g = o.geometry; for (const k in g.attributes) { const a = g.attributes[k], arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (!attrs.has(arr)) { attrs.add(arr); ab += arr.byteLength; } } if (g.index && !attrs.has(g.index.array)) { attrs.add(g.index.array); ab += g.index.array.byteLength; } }
    if (o.isInstancedMesh && o.instanceMatrix && !attrs.has(o.instanceMatrix.array)) { attrs.add(o.instanceMatrix.array); ab += o.instanceMatrix.array.byteLength; }
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { for (const k in m) addTex(m[k]); if (m.uniforms) for (const k in m.uniforms) addTex(m.uniforms[k].value); if (m.userData && m.userData.shader) for (const k in m.userData.shader.uniforms) addTex(m.userData.shader.uniforms[k].value); }
  });
  if (window.__bbake && window.__bbake.info()) { /* bake uniforms live in onBeforeCompile closures: count the map + photos explicitly */ }
  return { geomMB: +(ab / 1048576).toFixed(1), texMB: +(tb / 1048576).toFixed(1), meshes, infoGeo: R.info.memory.geometries, infoTex: R.info.memory.textures, programs: R.info.programs.length };
}
for (const v of V) {
  await d.tpGo({ n: v.name, p: [v.cam[0], 0, v.cam[2]], yaw: 0, pitch: 0 }); d.player.place(v.cam[0], 0, v.cam[2], 0, 0);
  const P = new T.Vector3(...v.cam), L = new T.Vector3(...v.look);
  R.render = (s0, c0) => { c0.position.copy(P); c0.lookAt(L); c0.updateMatrixWorld(); d.env.sky.position.copy(P); r0(s0, c0); };
  const t0 = performance.now(); let last = -1, still = 0;
  while (performance.now() - t0 < 60000) { await frames(3); const k = d.streamer.bld.filter((e) => e.group).length + d.streamer.areas.filter((a) => a.state === "on").length; if (k === last) { if (++still >= 3) break; } else { still = 0; last = k; } }
  await sleep(2500); await frames(4);
  if (window.gc) { window.gc(); await sleep(300); window.gc(); await sleep(300); }
  const bk = window.__bbake && window.__bbake.info();
  out.poses.push({ name: v.name, heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1), ...gpu(), calls: R.info.render.calls, bakeMap: bk ? bk.map : null });
  R.render = r0;
}
return out;
