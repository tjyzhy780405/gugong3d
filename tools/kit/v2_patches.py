# v2 patches on the p19 hall builder (applied to the string `hall` in assemble_v2.py). Each asserts it applied once.
def _rep(src, a, b):
    assert src.count(a) == 1, ("v2 patch anchor not unique/missing", src.count(a), a[:80])
    return src.replace(a, b)
# 1. plaque optional (gates without a plaque texture)
hall = _rep(hall, "    {\n      const P = S.plaqueAt;   // {y, z, w, h, tilt}", "    if (S.plaqueAt) {\n      const P = S.plaqueAt;   // {y, z, w, h, tilt}")
# 2. doorRow: the door line of a gate (门) on its 中柱 row instead of the 金柱 row
hall = _rep(hall, "    const fz = S.double ? RW[1] : (S.coreFront != null ? RW[1] : zf);", "    const fz = S.doorRow != null ? RW[S.doorRow] : S.double ? RW[1] : (S.coreFront != null ? RW[1] : zf);")
hall = _rep(hall, "    const fz = S.double || S.coreFront != null ? RW[1] : RW[0];", "    const fz = S.doorRow != null ? RW[S.doorRow] : S.double || S.coreFront != null ? RW[1] : RW[0];")
# 3. the plaque texture only when given (gates)
# 4. solid 实榻门 leaves for gates (S.solidDoor): one lacquer slab with the 太和门 door-leaf photo (public domain, Commons
#    File:Gfp-beijing-great-doors.jpg, Yinan Chen) on both faces instead of the 隔扇 lattice
hall = hall.replace("qunban: S.qunbanDragon !== false", "qunban: S.qunbanDragon !== false, solid: !!S.solidDoor")
assert hall.count("solid: !!S.solidDoor") == 4
hall = _rep(hall, '        const key = [lw.toFixed(3), yb.toFixed(3), top.toFixed(3), o.mo || 5, o.qunban !== false].join("|");',
                  '        const key = [lw.toFixed(3), yb.toFixed(3), top.toFixed(3), o.mo || 5, o.qunban !== false, !!o.solid].join("|");')
hall = _rep(hall, "      const leaf = (a, b2) => {\n",
  "      const leaf = (a, b2) => {\n        if (o.solid) { pnl(M.lacquerD, a, b2, yb, top, -lt / 2, lt / 2); plane(M.doorleaf, a + 0.01, b2 - 0.01, yb + 0.01, top - 0.01, lt / 2 + 0.006, 0); plane(M.doorleaf, a + 0.01, b2 - 0.01, yb + 0.01, top - 0.01, -lt / 2 - 0.006, 0); return; }\n")
ctx = _rep(ctx, '      jingping: mat({ color: 0xd8d2c2, roughness: 0.6, name: PFX + "_jingping" }),',
  '      jingping: mat({ color: 0xd8d2c2, roughness: 0.6, name: PFX + "_jingping" }),\n      doorleaf: mat({ map: tex("taihemen_door_leaf.jpg"), roughness: 0.75, envMapIntensity: ENV_RED, side: THREE.DoubleSide, name: PFX + "_doorleaf" }, "wall", WRED),')
# 5. v2 environment hooks in the shared weathering shader: snow cover on up-facing surfaces, wet darkening + gloss (rain),
#    season tint. Uniform objects are shared page-wide (window.GGENV, created by v2 env.js before any building is built).
ctx = _rep(ctx, "      m.onBeforeCompile = (sh) => {\n        Object.assign(sh.uniforms, U);",
  "      const GE_ = (typeof window !== 'undefined' && window.GGENV) || null;\n      m.onBeforeCompile = (sh) => {\n        Object.assign(sh.uniforms, U); if (GE_) GE_.inject(sh, kind);")
# 6. port of patch21's kit fixes (hosted/build/patch21_halls_olddoors.py, applied there to the assembled kit.js, not to the p19
#    parts): gridMesh winding by a vote over all vertices (see-through soffits), tile sheet and soffit DoubleSide. Applied only
#    when the p19 parts do not already contain them (so a later p19 re-sync that folds them in is not patched twice).
_A = '''        const nn = new THREE.Vector3().crossVectors(t1, t2); if (nn.lengthSq() < 1e-12) nn.set(0, 1, 0); nrm[i].push(nn.normalize());
      } }
      const ci = Math.floor(R / 2), cj = Math.floor(C / 2);
      const flip = want ? nrm[ci][cj].dot(want) < 0 : false;
      if (flip) for (const row of nrm) for (const n of row) n.negate();'''
_B = '''        const nn = new THREE.Vector3().crossVectors(t1, t2); nn.userData0 = nn.lengthSq() < 1e-12; if (nn.userData0) nn.set(0, 1, 0); nrm[i].push(nn.normalize());
      } }
      // patch21 (ported): winding from a vote over every non-degenerate vertex
      let vote = 0;
      if (want) for (const row of nrm) for (const n of row) if (!n.userData0) vote += n.dot(want);
      const flip = want ? vote < 0 : false;
      if (flip) for (const row of nrm) for (const n of row) n.negate();
      if (want) for (const row of nrm) for (const n of row) if (n.userData0) n.copy(want).normalize();'''
if _A in ctx: ctx = _rep(ctx, _A, _B); print("v2 patch: gridMesh vote applied")
else: print("v2 patch: gridMesh vote already in the parts (or anchor changed) — check", "vote" in ctx)
if 'name: PFX + "_banwa" }, "tile"),' in ctx: ctx = _rep(ctx, 'name: PFX + "_banwa" }, "tile"),', 'name: PFX + "_banwa", side: THREE.DoubleSide }, "tile"),')
if '      soffit: RED(0x801f15, 0.88, "_soffit"),' in ctx: ctx = _rep(ctx, '      soffit: RED(0x801f15, 0.88, "_soffit"),', '      soffit: (() => { const m = RED(0x801f15, 0.88, "_soffit"); m.side = THREE.DoubleSide; return m; })(),')

# 7. (2026-12-16 phone report) dressed-stone material for stairs / 须弥座 courses: the CC0 marble with slab joints
#    (tex_src/make_step_tex.py -> stone_step_d/n.jpg); shared by the kit stairs and the v2 site parts (K.M.step)
ctx = _rep(ctx, '      yulu: mat({ map: tex("yulu_d.jpg")',
  '      step: mat({ map: tex("stone_step_d.jpg"), normalMap: tex("stone_step_n.jpg", null, false), normalScale: new THREE.Vector2(0.8, 0.8), color: 0xe4dfd2, roughness: 0.74, name: PFX + "_step" }),\n      yulu: mat({ map: tex("yulu_d.jpg")')
# 8. kit 踏跺: step boxes solid to the ground (they were one-rise slabs, hollow underneath when seen from the side), stone UVs
#    (one slab course per tread / riser, joints on the step edges, staggered), 垂带 solid down to the ground (象眼 closed)
_S0 = """        if (st.yulu) { bx(M.marble, -hw, -st.yulu / 2, v0, v1, y - rise, y); bx(M.marble, st.yulu / 2, hw, v0, v1, y - rise, y); }
        else bx(M.marble, -hw, hw, v0, v1, y - rise, y);"""
_S1 = """        const uvS = KIT.stepUV(LOC, alongX, i, v0, tread, y, rise);
        if (st.yulu) { bx(M.step, -hw, -st.yulu / 2, v0, v1, 0, y, uvS); bx(M.step, st.yulu / 2, hw, v0, v1, 0, y, uvS); }
        else bx(M.step, -hw, hw, v0, v1, 0, y, uvS);"""
hall = _rep(hall, _S0, _S1)
hall = _rep(hall, "      const hw = st.w / 2, cw = 0.5;\n",
  "      const hw = st.w / 2, cw = 0.5;\n      const LOC = (p) => alongX ? [p.x - st.c, out * p.z - edge] : [p.z - st.c, out * p.x - edge];\n")
_C0 = """        const tri = (a, b2, c) => [vtx[a], vtx[b2], vtx[c]];
        const faces = [tri(6, 7, 4), tri(4, 7, 5), tri(0, 2, 1), tri(1, 2, 3), tri(0, 6, 2), tri(2, 6, 4), tri(1, 3, 7), tri(7, 3, 5), tri(0, 1, 6), tri(6, 1, 7)];"""
_C1 = """        vtx.push(A(u0, 0, 0), A(u1, 0, 0));   // 8, 9: ground at the head (solid prism, 象眼 closed)
        const tri = (a, b2, c) => [vtx[a], vtx[b2], vtx[c]];
        const faces = [tri(6, 7, 4), tri(4, 7, 5), tri(0, 8, 1), tri(1, 8, 9), tri(0, 6, 8), tri(8, 6, 4), tri(8, 4, 2), tri(1, 9, 7), tri(9, 3, 7), tri(7, 3, 5), tri(0, 1, 6), tri(6, 1, 7), tri(8, 2, 9), tri(9, 2, 3)];"""
hall = _rep(hall, _C0, _C1)
_D0 = """        addGeo(M.marble, g, null, false, boxUV(1.5)); g.dispose();
      }
      flights.push({ st, n, rise, tread, run, out, alongX, edge, hw, cw });"""
_D1 = """        addGeo(M.step, g, null, false, KIT.chuidaiUV(LOC, alongX, run, yt)); g.dispose();
      }
      flights.push({ st, n, rise, tread, run, out, alongX, edge, hw, cw });"""
hall = _rep(hall, _D0, _D1)
hall = _rep(hall, "  KIT.buildHall = function (THREE, S, opt) {", """  // 2026-12-16: dressed-stone UVs for 踏跺 (M.step: 1 texture unit = 2 slabs x 2 courses). LOC(p) -> [u across, v outward].
  // tread top: one course per tread, 1.4 m slabs staggered by step; riser: one course per rise; sides (象眼): 0.5 m courses
  KIT.stepUV = function (LOC, alongX, i, v0, tread, yTop, rise) {
    return (p, n) => {
      const q = LOC(p), u = q[0], v = q[1], ny = Math.abs(n.y), nu = alongX ? Math.abs(n.x) : Math.abs(n.z);
      if (ny > 0.5) return [u / 2.8 + (i % 2) * 0.25, 0.5 * (v - v0) / tread + (i % 2) * 0.5];
      if (nu > 0.5) return [v / 2.4, p.y / 1.0];
      return [u / 2.8 + (i % 2) * 0.25, 0.5 * (p.y - (yTop - rise)) / rise + (i % 2) * 0.5];
    };
  };
  KIT.chuidaiUV = function (LOC, alongX, run, h) {
    const len = Math.hypot(run, h);
    return (p, n) => {
      const q = LOC(p), u = q[0], v = q[1], ny = Math.abs(n.y), nu = alongX ? Math.abs(n.x) : Math.abs(n.z);
      if (nu > 0.5) return [v / 2.4, p.y / 1.0];
      if (ny > 0.3) return [u / 1.1, (1 - v / run) * len / 2.6];
      return [u / 1.1, p.y / 1.0];
    };
  };
  KIT.buildHall = function (THREE, S, opt) {""")
# 9. gates: 中柱 on the door line (分心造; the kit drew no columns there, leaving a ~0.3 m slot of sky beside every door bay)
#    and 抱框 tight to the column (radius at the top after 收分, minus 2.5 cm) instead of a fixed 0.3 m
hall = _rep(hall, "    const colsJ = ring(AX.slice(1, nx - 1), RW.slice(1, nz - 1));",
  "    const colsJ = ring(AX.slice(1, nx - 1), RW.slice(1, nz - 1));\n    if (S.doorRow != null) { const zr = RW[S.doorRow]; for (const x of AX) if (!colsE.concat(colsJ).some((c) => Math.abs(c[0] - x) < 1e-6 && Math.abs(c[1] - zr) < 1e-6)) colsJ.push([x, zr]); }")
hall = _rep(hall, "      const e0 = 0.3, e1 = L - 0.3;                        // 抱框 inside the columns",
  "      const e0 = Math.min(0.3, Math.min(S.colD, S.jinD || S.colD) / 2 - 0.007 * S.colH - 0.025), e1 = L - e0;   // 抱框 tight to the columns")
hall = _rep(hall, "        const bay = { c, u: [ux, uz], w: [wx, wz], half: L / 2 - 0.3, y0, top, rot, leaves: [], p: 0, open: false };",
  "        const bay = { c, u: [ux, uz], w: [wx, wz], half: L / 2 - e0, y0, top, rot, leaves: [], p: 0, open: false };")
# 实榻门 leaves 1.5 cm wider each side and slightly taller (overlap at the meeting edge, into the 抱框 / 槛: no hairline sky)
hall = _rep(hall, "        if (o.solid) { pnl(M.lacquerD, a, b2, yb, top, -lt / 2, lt / 2);",
  "        if (o.solid) { a -= 0.015; b2 += 0.015; pnl(M.lacquerD, a, b2, yb - 0.01, top + 0.015, -lt / 2, lt / 2);")
hall = _rep(hall, "        else if (S.innerCols) cols.push([AX[i], RW[j], S.jinD || S.colD]);",
  "        else if (S.innerCols || (S.doorRow != null && j === S.doorRow)) cols.push([AX[i], RW[j], S.jinD || S.colD]);")
# 10. kit 垂带 prism: faces oriented outward from the prism centroid (the hand-written face list mixed windings)
hall = _rep(hall, "  KIT.chuidaiUV = function (LOC, alongX, run, h) {", """  KIT.orientConvex = function (pos) {
    let cx = 0, cy = 0, cz = 0; const N = pos.length / 3;
    for (let i = 0; i < pos.length; i += 3) { cx += pos[i] / N; cy += pos[i + 1] / N; cz += pos[i + 2] / N; }
    for (let i = 0; i < pos.length; i += 9) {
      const ax = pos[i], ay = pos[i + 1], az = pos[i + 2], ux = pos[i + 3] - ax, uy = pos[i + 4] - ay, uz = pos[i + 5] - az, vx = pos[i + 6] - ax, vy = pos[i + 7] - ay, vz = pos[i + 8] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (ax + pos[i + 3] + pos[i + 6]) / 3 - cx, my = (ay + pos[i + 4] + pos[i + 7]) / 3 - cy, mz = (az + pos[i + 5] + pos[i + 8]) / 3 - cz;
      if (nx * mx + ny * my + nz * mz < 0) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
    }
    return pos;
  };
  KIT.chuidaiUV = function (LOC, alongX, run, h) {""")
hall = _rep(hall, """        const pos = []; faces.forEach((f) => f.forEach((p) => pos.push(...p)));
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
        g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
        addGeo(M.step""", """        const pos = []; faces.forEach((f) => f.forEach((p) => pos.push(...p))); KIT.orientConvex(pos);
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
        g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
        addGeo(M.step""")
# 2026-12-17 v2c: the right-hand leaves of every solid gate door mirror the leaf texture (门钉 / 铺首 symmetric about the seam);
# before this every leaf was the same left-hand leaf, so the right leaves had the 铺首 at the jamb side.
hall = _rep(hall, "      const plane = (m, u0, u1, v0, v1, w, tile) => {\n        const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0); const c = at((u0 + u1) / 2, w);",
  "      const plane = (m, u0, u1, v0, v1, w, tile, mir) => {\n        const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0); const c = at((u0 + u1) / 2, w);\n        if (mir) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }")
hall = _rep(hall, "      const leaf = (a, b2) => {\n        if (o.solid) { a -= 0.015; b2 += 0.015; pnl(M.lacquerD, a, b2, yb - 0.01, top + 0.015, -lt / 2, lt / 2); plane(M.doorleaf, a + 0.01, b2 - 0.01, yb + 0.01, top - 0.01, lt / 2 + 0.006, 0); plane(M.doorleaf, a + 0.01, b2 - 0.01, yb + 0.01, top - 0.01, -lt / 2 - 0.006, 0); return; }",
  "      const leaf = (a, b2, mir) => {\n        if (o.solid) { a -= 0.015; b2 += 0.015; pnl(M.lacquerD, a, b2, yb - 0.01, top + 0.015, -lt / 2, lt / 2); plane(M.doorleaf, a + 0.01, b2 - 0.01, yb + 0.01, top - 0.01, lt / 2 + 0.006, 0, !!mir); plane(M.doorleaf, a + 0.01, b2 - 0.01, yb + 0.01, top - 0.01, -lt / 2 - 0.006, 0, !!mir); return; }")
hall = _rep(hall, "        let T = DOORS.types.get(key);\n        if (!T) {",
  "        const mkT = (key, mir) => { let T = DOORS.types.get(key);\n        if (!T) {")
hall = _rep(hall, "          const got = K.capture(() => leaf(a0, a0 + lw));", "          const got = K.capture(() => leaf(a0, a0 + lw, mir));")
hall = _rep(hall, "          DOORS.types.set(key, T);\n        }\n", "          DOORS.types.set(key, T);\n        }\n        return T; };\n        const TL = mkT(key, false), TR = o.solid ? mkT(key + \"|R\", true) : TL;\n")
hall = _rep(hall, "          bay.leaves.push({ T, idx: T.n++, hinge: at(dir > 0 ? a : a + lw, 0), dir, lw });",
  "          const T = dir > 0 ? TL : TR; bay.leaves.push({ T, idx: T.n++, hinge: at(dir > 0 ? a : a + lw, 0), dir, lw });")
hall = _rep(hall, "      } else for (let k = 0; k < nLeaves; k++) leaf(e0 + fw + k * lw, e0 + fw + (k + 1) * lw);",
  "      } else for (let k = 0; k < nLeaves; k++) leaf(e0 + fw + k * lw, e0 + fw + (k + 1) * lw, k >= nLeaves / 2);")
# 2026-12-17 v2d: 藻井 hole through the dark 天花 board and the between-the-eaves block (S.zjHole = [x, z, r], hall-local)
hall = _rep(hall, "      const hc = S.double ? F.y0L - 0.45 : F.y0L - 0.3;\n      F.ceil = hc;",
  """      const hc = S.double ? F.y0L - 0.45 : F.y0L - 0.3;
      F.ceil = hc;
      const ZH = S.zjHole, boxH = (m, x0, y0, z0, x1, y1, z1) => {
        if (!ZH) return box(m, x0, y0, z0, x1, y1, z1, false);
        const [hx, hz, hr] = ZH, a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1);
        if (hx - hr <= a || hx + hr >= b || hz - hr <= c || hz + hr >= d) return box(m, x0, y0, z0, x1, y1, z1, false);
        box(m, a, y0, c, b, y1, hz - hr, false); box(m, a, y0, hz + hr, b, y1, d, false);
        box(m, a, y0, hz - hr, hx - hr, y1, hz + hr, false); box(m, hx + hr, y0, hz - hr, b, y1, hz + hr, false);
      };""")
hall = _rep(hall, "        box(M.dark, xi0 - 0.02, hc, zi0 - 0.02, xi1 + 0.02, hc + 0.3, fz - 0.05, false);                    // 天花",
  "        boxH(M.dark, xi0 - 0.02, hc, zi0 - 0.02, xi1 + 0.02, hc + 0.3, fz - 0.05);                    // 天花")
hall = _rep(hall, "        if (S.double) box(M.dark, AX[1] + 0.3, F.y0L - 0.45, RW[nz - 2] + 0.3, AX[nx - 2] - 0.3, F.y0U - 0.3, RW[1] - 0.3, false);",
  "        if (S.double) boxH(M.dark, AX[1] + 0.3, F.y0L - 0.45, RW[nz - 2] + 0.3, AX[nx - 2] - 0.3, F.y0U - 0.3, RW[1] - 0.3);")
hall = _rep(hall, "      } else box(M.dark, AX[1] + 0.1, hc, RW[nz - 2] + 0.1, AX[nx - 2] - 0.1, hc + 0.3, RW[1] - 0.1, false);",
  "      } else boxH(M.dark, AX[1] + 0.1, hc, RW[nz - 2] + 0.1, AX[nx - 2] - 0.1, hc + 0.3, RW[1] - 0.1);")
