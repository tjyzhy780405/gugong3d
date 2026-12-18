// draw calls / triangles of the 太和殿 interior group + whole-frame stats and fps, with and without ?nobint
const { chromium } = require("/tmp/pw/node_modules/playwright");
(async () => {
  const out = {};
  for (const q of ["&nobint", ""]) {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
    const p = await b.newPage({ viewport: { width: 1000, height: 640 } });
    await p.goto("http://localhost:8765/index.html?q=mid" + q, { waitUntil: "load" }); await p.waitForFunction(() => window.__dbg, null, { timeout: 120000 });
    const r = await p.evaluate(async () => {
      const d = window.__dbg, sl = (ms) => new Promise((r) => setTimeout(r, ms));
      await d.tpGo(d.TP.find((t) => t.n === "太和殿 · 殿内")); await sl(30000);
      let g = null; d.scene.traverse((o) => { if (o.name === "kit_taihedian") g = o; });
      const ig = g && g.getObjectByName("interior"); let meshes = 0, tris = 0; const mats = new Set();
      ig && ig.traverse((o) => { if (o.isMesh) { meshes++; mats.add(o.material.name); const gg = o.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } });
      // fps over 8 s while turning slowly
      let n = 0, t0 = performance.now(); const yaw0 = d.player.yaw || 0;
      await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 < 8000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      const i = d.info();
      return { interiorMeshes: meshes, interiorTris: Math.round(tris), materials: [...mats], frameCalls: i.render.calls, frameTris: i.render.triangles, fps: +(n / 8).toFixed(1) };
    });
    out[q ? "before" : "after"] = r; console.log(q || "after", JSON.stringify(r)); await b.close();
  }
  require("fs").writeFileSync(process.env.OUT || "/workspace/work/shots/intprobe.json", JSON.stringify(out, null, 1));
})();
