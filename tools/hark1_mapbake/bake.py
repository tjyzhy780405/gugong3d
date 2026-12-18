# 预渲染实景俯视小地图：正交相机逐块俯拍（颜色 + 高度），拼成整图。用法: python3 bake.py PORT OUT_DIR [ppm] [minute] [tiles...]
import json, sys, base64, io, os, time
sys.path.insert(0, "/workspace/work/v3/test")
from harness_h1 import serve, open_page, frames
from playwright.sync_api import sync_playwright
from PIL import Image
port, out = int(sys.argv[1]), sys.argv[2]; os.makedirs(out, exist_ok=True)
PPM = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
MIN = int(sys.argv[4]) if len(sys.argv) > 4 else 15 * 60 + 40
only = sys.argv[5:]
X0, X1, Z0, Z1, T = -470.0, 470.0, -1030.0, 90.0, 160.0
SETUP = r"""
() => {
  const D = __dbg, S = D.streamer, T3 = D.THREE;
  S.zoneAllowed = () => true; S.forceZone = null;
  D.env.mode = "manual"; D.env.manualMin = %d; D.env.setParticles(false);
  window.__hmat = new T3.ShaderMaterial({ side: T3.DoubleSide,
    vertexShader: `#include <common>
varying float vY;
void main() { vec3 transformed = vec3(position); vec4 p = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
 p = instanceMatrix * p;
#endif
 p = modelMatrix * p; vY = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying float vY; void main() { float h = clamp(floor(vY / 0.25 + 0.5), 0.0, 255.0) / 255.0; gl_FragColor = vec4(h, h, h, 1.0); }` });
  return S.bld.length;
}
""" % MIN
TILE = r"""
async ([x0, z0, x1, z1, ppm]) => {
  const D = __dbg, S = D.streamer, T3 = D.THREE, R = D.renderer, sc = D.scene, P = D.player;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t0 = performance.now();
  P.place(cx, 30, cz, 0, -1.5); P.vel.set(0, 0, 0);
  await D.loadAround(cx, cz);
  let nb = 0;
  for (const e of S.bld) { const p = e.S.page; if (!e.group && p.x > x0 - 40 && p.x < x1 + 40 && p.z > z0 - 40 && p.z < z1 + 40) { S.buildOne(e); nb++; } }
  for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r));
  for (const e of S.bld) { const p = e.S.page; if (!e.group && p.x > x0 - 40 && p.x < x1 + 40 && p.z > z0 - 40 && p.z < z1 + 40) { S.buildOne(e); nb++; } }
  for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r));
  P.place(cx, 30, cz, 0, -1.5);
  await new Promise((r) => requestAnimationFrame(r));
  const W = Math.round((x1 - x0) * ppm), H = Math.round((z1 - z0) * ppm);
  const cam = new T3.OrthographicCamera(-(x1 - x0) / 2, (x1 - x0) / 2, (z1 - z0) / 2, -(z1 - z0) / 2, 1, 600);
  cam.position.set(cx, 300, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld();
  const keep = { pr: R.getPixelRatio(), size: R.getSize(new T3.Vector2()), fog: sc.fog, tm: R.toneMapping, oe: R.outputEncoding, sky: D.env.sky.visible };
  // the sun's shadow box follows the tile centre (env.update put it at the player); widen it for the whole tile
  const sun = D.env.sun; let shKeep = null;
  if (sun.castShadow) { const c = sun.shadow.camera; shKeep = [c.left, c.right, c.top, c.bottom];
    const h = Math.max(x1 - x0, z1 - z0) * 0.8; c.left = -h; c.right = h; c.top = h; c.bottom = -h; c.updateProjectionMatrix();
    const ld = sun.position.clone().sub(sun.target.position).normalize(); sun.target.position.set(cx, 0, cz); sun.position.set(cx, 0, cz).addScaledVector(ld, 300); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); }
  R.setPixelRatio(1); R.setSize(W, H, false);
  sc.fog = null; D.env.sky.visible = false;
  R.render(sc, cam); const col = R.domElement.toDataURL("image/png");
  sc.overrideMaterial = window.__hmat; R.toneMapping = T3.NoToneMapping; R.outputEncoding = T3.LinearEncoding; R.setClearColor(0x000000, 1);
  R.render(sc, cam); const hgt = R.domElement.toDataURL("image/png");
  sc.overrideMaterial = null; R.toneMapping = keep.tm; R.outputEncoding = keep.oe; sc.fog = keep.fog; D.env.sky.visible = keep.sky;
  if (shKeep) { const c = sun.shadow.camera; [c.left, c.right, c.top, c.bottom] = shKeep; c.updateProjectionMatrix(); }
  R.setPixelRatio(keep.pr); R.setSize(keep.size.x, keep.size.y, false);
  return { col, hgt, nb, kits: S.bld.filter((e) => e.group).length, ms: Math.round(performance.now() - t0) };
}
"""
tiles = []
z = Z0
while z < Z1 - 1e-6:
    x = X0
    while x < X1 - 1e-6:
        tiles.append((x, z, min(x + T, X1), min(z + T, Z1))); x += T
    z += T
srv = serve(port)
with sync_playwright() as p:
    b, pg, log = open_page(p, port, 320, 240, "?q=high", init="window.__noLive = true; window.__noAdapt = true")
    print("bld", pg.evaluate(SETUP), "tiles", len(tiles), flush=True)
    for (x0, z0, x1, z1) in tiles:
        key = f"{int(x0)}_{int(z0)}"
        if only and key not in only: continue
        if os.path.exists(f"{out}/c_{key}.png") and not only: continue
        r = pg.evaluate(TILE, [x0, z0, x1, z1, PPM])
        for k, n in (("col", "c"), ("hgt", "h")):
            open(f"{out}/{n}_{key}.png", "wb").write(base64.b64decode(r[k].split(",", 1)[1]))
        print("tile", key, r["nb"], r["kits"], r["ms"], flush=True)
    print("errors", [l for l in log if l[0] in ("pageerror",)][:5], flush=True)
    b.close()
json.dump({"X0": X0, "X1": X1, "Z0": Z0, "Z1": Z1, "T": T, "PPM": PPM, "tiles": tiles}, open(f"{out}/meta.json", "w"))
