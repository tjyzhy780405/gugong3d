# patch19: assemble codehalls/kit.js from the parts + the patch18 体仁阁 assembly (now a parameterised 阁 builder)
import json, re, sys
import os
KD = os.path.dirname(os.path.abspath(__file__)) + "/"
T = open(KD + "tirenge.src.js", encoding="utf-8").read().split("\n")
L = lambda a, b: "\n".join(T[a - 1:b])          # 1-based inclusive line slice
head = open(KD+"part_head.js", encoding="utf-8").read()
ctx = open(KD+"part_ctx.js", encoding="utf-8").read()
hall = open(KD+"part_hall.js", encoding="utf-8").read()
exec(open(KD+"v2_patches.py").read())

# ---------- 阁 (体仁阁 / 弘义阁) constants: lines 11–46, 63–65, 92–94 (mono / eaveH / makeRoof come from the kit) ----------
consts = L(11, 46) + "\n" + L(63, 65) + "\n" + L(92, 94)
consts = consts.replace("TC.", "GE.")
consts = consts.replace("const ROOF_U = makeRoof({ hx: HXU", "const ROOF_U = makeRoof({ cz: ZC, hx: HXU").replace("const ROOF_L = makeRoof({ hx: AX[11]", "const ROOF_L = makeRoof({ cz: ZC, hx: AX[11]")
assert consts.count("cz: ZC") == 2
# ---------- 阁 body: 月台 … 铁缸 (lines 241–1004) with the generic parts swapped for the kit's ----------
body_lines = T[240:1004]
body = "\n".join(body_lines)
def cut(s, a, b, repl=""):
    i = s.index(a); j = s.index(b, i)
    return s[:i] + repl + s[j:]
body = cut(body, "    // ================================= 额枋 with 和玺彩画", "    const spanKey")
body = cut(body, "    // 平板枋 (lower and upper)", "    pingban(lowerX")
body = cut(body, "    // ================================= 斗拱 (instanced pieces)", "    // ================================= roofs:",
           "    // ================================= 斗拱 (kit: 下檐 单昂三踩, 上檐 重昂五踩) =================================\n"
           "    K.dgRing({ tiers: [\"a\"] }, lowerX, lowerZ, P.pingL[1], 0, ZC);\n    K.dgRing({ tiers: [\"a\", \"a\"] }, upperX, upperZ, P.pingU[1], 0, ZC);\n\n")
body = cut(body, "    function roofFaces(RF, mTile, opts) {", "    // upper roof")
body = cut(body, "    // hip curve of a roof", "    hips(ROOF_U, 7, 1.0, 0.0);")
body = cut(body, "    // ---------- 正吻 / 垂兽 / 走兽", "    // ---------- 檐椽 (round)",
           "    for (const sx of [-1, 1]) K.wen(sx * (RIDGE + 0.1), ridgeY, ZC, sx, 2.08);\n    K.jiaoliang(ROOF_U); K.jiaoliang(ROOF_L);\n")
body = cut(body, "    function rafters(RF, E, dia, pitch) {", "    rafters(ROOF_U,")
body = body.replace('mat({ color: 0xe6e1d2, roughness: 0.6, name: "tr_jingping" })', "M.jingping")
# the old beamRing's draw() keys strips by its own span keys (kit paintedBeam reads the same rects)
assert "function beamRing(cols, xs, zs, Ys, depth)" in body
body = body.replace("function beamRing(cols, xs, zs, Ys, depth)", "function beamRingGe(cols, xs, zs, Ys, depth)").replace("beamRing(colsL,", "beamRingGe(colsL,").replace("beamRing(colsU,", "beamRingGe(colsU,")
for k in ["function paintedBeam", "function roofFaces", "function tilesOn", "function hipPath", "function hips", "function sil(", "function rafters", "function pingban", "dgInst", "const R = opt.rects"]:
    assert k not in body, k
ge = '''  // ======================================================================================================================
  // 阁 builder (体仁阁 / 弘义阁): the patch18 assembly, now one parameterised type on the kit. Dimensions: survey of 弘义阁
  // (斗口 7.5 cm, column grid), 1646 台明, 《工程做法》 roof rules — see NOTES.md. S: { key, plaque, page {x, y, z, rot} }.
  const GE = {};
''' + "\n".join("  " + l[2:] if l.startswith("  ") else l for l in consts.split("\n")) + '''
  KIT.GE = GE;
  KIT.buildGe = function (THREE, S, opt) {
    opt = opt || {};
    const K = KIT.ctx(THREE, Object.assign({ name: S.key, DK, atlas: "caihua_2k.jpg", rects: opt.geRects || KIT.RECTS_GE, plaque: S.plaque,
      weather: { base: S.page.y + 3.7, eaves: [S.page.y + P.yaoS0 - 0.35, S.page.y + P.zxU - 0.2], aoLen: 1.8 } }, opt));
    const { M, V3, box, addGeo, boxUV, gridMesh, sweep, inst, Mx, basisM, paintedBeam, pingban, roofFaces, tilesOn, hips, rafters, near, group } = K;
    const mergeGeos = (T_, g) => K.mergeGeos(g);
''' + body + '''
    const grp = K.flush(opt.nearDist || 120);
    grp.position.set(S.page.x, S.page.y, S.page.z); grp.rotation.y = S.page.rot;
    return grp;
  };
'''
# ---------- 阁 colliders: the patch18 function with a rotation-aware local → page map ----------
col = L(1048, 1075)
col = col.replace("TC.colliders = function (X0, Z0) {\n    X0 = X0 == null ? 108 : X0; Z0 = Z0 == null ? -298.7 : Z0;",
  "KIT.collidersGe = function (S) {\n    const X0 = S.page.x, Z0 = S.page.z, sn = Math.sin(S.page.rot), cs = Math.cos(S.page.rot);\n    const { P, AX, RW, ZC } = GE;")
col = col.replace('''    const L = (x0, y0, z0, x1, y1, z1) => out.push([+(X0 - Math.max(z0, z1)).toFixed(3), +y0.toFixed(3), +(Z0 + Math.min(x0, x1)).toFixed(3),
      +(X0 - Math.min(z0, z1)).toFixed(3), +y1.toFixed(3), +(Z0 + Math.max(x0, x1)).toFixed(3)]);''',
'''    const L = (x0, y0, z0, x1, y1, z1) => {   // page = R(rot) · local + (X0, Z0): x' = X0 + x cos + z sin, z' = Z0 − x sin + z cos
      const xs = [], zs = []; for (const x of [x0, x1]) for (const z of [z0, z1]) { xs.push(X0 + x * cs + z * sn); zs.push(Z0 - x * sn + z * cs); }
      out.push([+Math.min(...xs).toFixed(3), +y0.toFixed(3), +Math.min(...zs).toFixed(3), +Math.max(...xs).toFixed(3), +y1.toFixed(3), +Math.max(...zs).toFixed(3)]);
    };''')
assert "KIT.collidersGe" in col and "sn = Math.sin" in col and "x' = X0" in col
specs = open(KD+"part_specs.js", encoding="utf-8").read()
rge = json.load(open(KD+"caihua_rects.json"))
rha = json.load(open(KD+"caihua_halls_rects.json"))
tail = ("  KIT.RECTS_GE = " + json.dumps(rge, separators=(",", ":")) + ";\n  KIT.RECTS_HALLS = " + json.dumps(rha, separators=(",", ":")) + ";\n"
        + specs + '''
  KIT.build = function (THREE, key, opt) { const S = KIT.SPECS[key]; return S.type === "ge" ? KIT.buildGe(THREE, S, opt) : KIT.buildHall(THREE, S, opt); };
  KIT.footprint = function (key) { return KIT.footprintHall(KIT.SPECS[key]); };
  KIT.colliders = function (key) { const S = KIT.SPECS[key]; return S.type === "ge" ? KIT.collidersGe(S) : KIT.collidersHall(S); };
  KIT.version = "codehalls-20";
  window.GGKit = KIT;
})();
''')
out = "/* generated by build/patch20_halls_red_doors.py (p19/assemble.py) */\n" + head + ctx + ge + col + "\n" + hall + tail
out = out.replace("/* generated by build/patch20_halls_red_doors.py (p19/assemble.py) */", "/* v2 kit: assembled by v2/kit/assemble_v2.py from the p19 kit parts (our own code) + v2 patches */")
KIT_OUT = out
print("v2 kit.js", len(out))
