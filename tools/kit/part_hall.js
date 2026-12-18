  // ======================================================================================================================
  // KIT.buildHall: a 殿 from a parameter object (see KIT.SPECS.taihedian / zhonghedian / baohedian).
  // Local frame: column-grid centre at (0, 0), y = 0 on the 三台 top, front = +Z.
  KIT.hallFrame = function (S) {
    const F = {};
    const ax = [0]; for (const b of S.bays) ax.push(ax[ax.length - 1] + b);
    const L = ax[ax.length - 1]; F.AX = ax.map((v) => v - L / 2);
    const rw = [0]; for (const b of S.rows) rw.push(rw[rw.length - 1] + b);
    const D = rw[rw.length - 1]; F.RW = rw.map((v) => D / 2 - v);          // RW[0] = front (+z)
    F.nx = F.AX.length; F.nz = F.RW.length;
    F.yt = S.taiming.h;                                                   // floor (台明 top)
    F.DK = S.DK;
    F.eTop = F.yt + S.colH;                                               // 檐柱 top
    F.pb = 2.5 * S.DK;                                                    // 平板枋 height
    F.zxL = F.eTop + F.pb + (4.2 + 2 * S.lowerSet.tiers.length) * S.DK + 2 * S.DK;   // lower 正心桁 centre
    F.roofS0 = 7.5 * S.DK;
    F.y0L = F.zxL + F.roofS0;
    const kL = S.lowerSet.tiers.length;
    F.EL = { yan: (14 + 3 * kL) * S.DK, fei: 7 * S.DK, sYan: 0.5, sFei: 0.3 };
    F.OL = F.EL.yan + F.EL.fei;
    if (S.double) {
      F.jTop = F.yt + S.jinH;
      const kU = S.upperSet.tiers.length;
      F.zxU = F.jTop + F.pb + (4.2 + 2 * kU) * S.DK + 2 * S.DK;
      F.y0U = F.zxU + F.roofS0;
      F.EU = { yan: (14 + 3 * kU) * S.DK, fei: 7 * S.DK, sYan: 0.5, sFei: 0.3 };
      F.OU = F.EU.yan + F.EU.fei;
      F.lang = S.rows[0];                                                 // 廊 depth = outer bay
    }
    const B = S.beam; F.beamsL = { da: [F.eTop - B.da, F.eTop], dian: [F.eTop - B.da - B.dian, F.eTop - B.da], xiao: [F.eTop - B.da - B.dian - B.xiao, F.eTop - B.da - B.dian] };
    if (S.double) F.beamsU = { da: [F.jTop - B.da, F.jTop], dian: [F.jTop - B.da - B.dian, F.jTop - B.da], xiao: [F.jTop - B.da - B.dian - B.xiao, F.jTop - B.da - B.dian] };
    // main roof: on the 金柱 ring (重檐) or the 檐柱 ring (单檐)
    const R0 = S.roof;
    const ring = S.double ? { hx: F.AX[F.nx - 2], hz: F.RW[1] } : { hx: F.AX[F.nx - 1], hz: F.RW[0] };
    const E = S.double ? F.EU : F.EL, O = S.double ? F.OU : F.OL, y0 = S.double ? F.y0U : F.y0L;
    const pf = juProfile(R0.steps, R0.ju);
    const eave = eaveH(E);
    F.rise = pf.H[pf.H.length - 1];   // (盝顶 overrides below)
    const corner = { L: 0.36 * O * (R0.qiao || 1), J: 0.26 * O, c: 3.1 * O };
    if (R0.type === "wudian") {
      // 推山: side 步架 after the 檐步 each shortened by (1 − tuishan) on the previous
      const sd = [R0.steps[0]]; let f = 1; for (let i = 1; i < R0.steps.length; i++) { f *= R0.tuishan; sd.push(R0.steps[i] * f); }
      const ps = juProfile(sd, R0.ju); ps.f = mono(ps.D, pf.H);   // 推山 shortens the side 步架 only: each 桁 keeps its height
      const hf = (d) => (d < 0 ? eave(d) : pf.f(d)), hs = (d) => (d < 0 ? eave(d) : ps.f(d));
      F.roof = makeRoof(Object.assign({ hx: ring.hx, hz: ring.hz, O, hf, hs, y0, dzMax: pf.D[pf.D.length - 1], dxMax: ps.D[ps.D.length - 1] }, corner));
      F.ridgeHalf = ring.hx - ps.D[ps.D.length - 1];
    } else if (R0.type === "xieshan") {
      const hf = (d) => (d < 0 ? eave(d) : pf.f(d)), hs = (d) => (d < 0 ? eave(d) : E.sYan * d * 1.2);
      F.roof = makeRoof(Object.assign({ hx: ring.hx, hz: ring.hz, O, hf, hs, y0, dzMax: pf.D[pf.D.length - 1], dxMax: R0.shoushan, gable: true }, corner));
      F.ridgeHalf = ring.hx - R0.shoushan;
    } else if (R0.type === "luding") {   // 盝顶 (2026-12-17): four slopes stopping at a flat top (R0.topX / R0.topZ half sizes), 围脊 round it
      const dm = Math.min(ring.hx - R0.topX, ring.hz - R0.topZ), sum = R0.steps.reduce((a, c) => a + c, 0);
      const pl = juProfile(R0.steps.map((v) => (v * dm) / sum), R0.ju), hf = (d) => (d < 0 ? eave(d) : pl.f(Math.min(d, dm)));
      F.roof = makeRoof(Object.assign({ hx: ring.hx, hz: ring.hz, O, hf, hs: hf, y0, dzMax: ring.hz - R0.topZ, dxMax: ring.hx - R0.topX }, corner));
      F.rise = pl.H[pl.H.length - 1]; F.ridgeHalf = 0; F.ludingTop = { hx: R0.topX, hz: R0.topZ };
    } else {   // cuanjian (四角攒尖): square, apex at the centre
      const hf = (d) => (d < 0 ? eave(d) : pf.f(d));
      F.roof = makeRoof(Object.assign({ hx: ring.hx, hz: ring.hz, O, hf, hs: hf, y0, dzMax: ring.hz, dxMax: ring.hx }, corner));
      F.ridgeHalf = 0;
    }
    F.ridgeY = y0 + F.rise;
    if (S.double) {   // lower ring roof (重檐 下檐) from the 檐柱 line up to the 承椽枋 on the 金柱 line
      const ju = S.lowerJu || 0.5, lim = F.lang - 0.3;
      const h = (d) => (d < 0 ? eaveH(F.EL)(d) : ju * d);
      F.roofL = makeRoof({ hx: F.AX[F.nx - 1], hz: F.RW[0], O: F.OL, hf: h, hs: h, y0: F.y0L, L: 0.34 * F.OL, J: 0.24 * F.OL, c: 2.8 * F.OL, dzMax: lim, dxMax: lim });
      F.weijiY = F.y0L + ju * lim;
    }
    return F;
  };

  KIT.buildHall = function (THREE, S, opt) {
    opt = opt || {};
    KIT._THREE = THREE;
    const F = KIT.hallFrame(S);
    const pageY = S.page.y;
    const eaves = [pageY + F.zxL - 0.2]; if (S.double) eaves.push(pageY + F.zxU - 0.2);
    const K = KIT.ctx(THREE, Object.assign({ name: S.key, DK: S.DK, atlas: "caihua_halls_2k.jpg", rects: opt.hallRects || KIT.RECTS_HALLS, plaque: S.plaque,
      weather: { base: pageY + F.yt, eaves, aoLen: 2.6 }, tile: S.tile }, opt));
    const { M, V3, box, boxR, addGeo, boxUV, inst, Mx, sweep } = K;
    const { AX, RW, nx, nz, yt } = F;
    const xa = AX[0], xb = AX[nx - 1], zf = RW[0], zb = RW[nz - 1];
    // ================================= 台明 (阶条石 / 陡板 / 土衬, 方砖 / 金砖 floor) =================================
    const TM = S.taiming, thx = TM.hx, thz = TM.hz;
    {
      box(M.marble, -thx - 0.05, 0, -thz - 0.05, thx + 0.05, 0.10, thz + 0.05, false, boxUV(2));          // 土衬
      box(M.marble, -thx, 0.10, -thz, thx, yt - 0.18, thz, false, boxUV(2.4));                            // 陡板
      box(M.marble, -thx - 0.02, yt - 0.18, -thz - 0.02, thx + 0.02, yt - 0.01, thz + 0.02, false, boxUV(2));  // 阶条石
      box(M.floor, -thx + 0.55, yt - 0.03, -thz + 0.55, thx - 0.55, yt + 0.004, thz - 0.55, false, boxUV(3.2));
      for (const [a, b2, c, d] of [[-thx, thx, -thz, -thz + 0.55], [-thx, thx, thz - 0.55, thz], [-thx, -thx + 0.55, -thz, thz], [thx - 0.55, thx, -thz, thz]])
        box(M.marble, a, yt - 0.03, c, b2, yt + 0.004, d, false, boxUV(2));
      // 角柱石 at the four corners
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.marble, sx * thx - 0.3, 0.1, sz * thz - 0.3, sx * thx + 0.02 * sx, yt - 0.18, sz * thz + 0.02 * sz, false, boxUV(1.5));
    }
    // ================================= 踏跺 (垂带踏跺, 御路) from the 台明 down to the 三台 top =================================
    const flights = [];
    for (const st of S.stairs) {
      const n = st.n || Math.max(3, Math.round(yt / 0.155)), rise = yt / n, tread = st.tread || 0.33, run = n * tread;
      // side: S (+z), N (−z), E (+x), W (−x); c: centre along the side; w: width between the 垂带; yulu: 御路 width
      const out = st.side === "S" || st.side === "E" ? 1 : -1, alongX = st.side === "S" || st.side === "N";
      const edge = alongX ? thz : thx;
      const P = (u, v, y) => (alongX ? [st.c + u, y, out * (edge + v)] : [out * (edge + v), y, st.c + u]);
      const bx = (m, u0, u1, v0, v1, y0, y1, uv) => { const p0 = P(u0, v0, y0), p1 = P(u1, v1, y1); box(m, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], false, uv || boxUV(1.5)); };
      const hw = st.w / 2, cw = 0.5;
      for (let i = 0; i < n; i++) {   // step i: top at (i+1)·rise, outer edge at (n−1−i)·tread … (n−i)·tread
        const y = (i + 1) * rise, v0 = (n - 1 - i) * tread, v1 = (n - i) * tread + 0.02;
        if (st.yulu) { bx(M.marble, -hw, -st.yulu / 2, v0, v1, y - rise, y); bx(M.marble, st.yulu / 2, hw, v0, v1, y - rise, y); }
        else bx(M.marble, -hw, hw, v0, v1, y - rise, y);
      }
      if (st.yulu) {   // 御路 slab: sloped plane with the 云龙 / 海水江崖 relief, solid wedge below
        const len = Math.hypot(run, yt), g = new THREE.PlaneGeometry(st.yulu, len, 1, 1);
        const mt = new THREE.Matrix4();
        if (alongX) { mt.makeRotationX(-Math.PI / 2 + out * Math.atan2(yt, run)); if (out < 0) mt.premultiply(new THREE.Matrix4().makeRotationY(Math.PI)); }
        else { mt.makeRotationX(-Math.PI / 2 + Math.atan2(yt, run)); mt.premultiply(new THREE.Matrix4().makeRotationY(out > 0 ? Math.PI / 2 : -Math.PI / 2)); }
        const c = P(0, run / 2, yt / 2 + 0.02); mt.setPosition(c[0], c[1], c[2]);
        addGeo(M.yulu, g, mt, false, (p, nn, u, v) => [u, v * len / st.yulu]); g.dispose();
        bx(M.marble, -st.yulu / 2 + 0.02, st.yulu / 2 - 0.02, 0, run * 0.8, 0, yt * 0.2);
      }
      for (const s of [-1, 1]) {   // 垂带: sloped side stones
        const u0 = s * hw, u1 = s * (hw + cw);
        const A = (u, v, y) => P(u, v, y);
        const vtx = [A(u0, run, 0), A(u1, run, 0), A(u0, 0, yt), A(u1, 0, yt), A(u0, 0, yt + 0.02), A(u1, 0, yt + 0.02), A(u0, run, 0.25), A(u1, run, 0.25)];
        const tri = (a, b2, c) => [vtx[a], vtx[b2], vtx[c]];
        const faces = [tri(6, 7, 4), tri(4, 7, 5), tri(0, 2, 1), tri(1, 2, 3), tri(0, 6, 2), tri(2, 6, 4), tri(1, 3, 7), tri(7, 3, 5), tri(0, 1, 6), tri(6, 1, 7)];
        const pos = []; faces.forEach((f) => f.forEach((p) => pos.push(...p)));
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
        g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
        addGeo(M.marble, g, null, false, boxUV(1.5)); g.dispose();
      }
      flights.push({ st, n, rise, tread, run, out, alongX, edge, hw, cw });
    }
    F.flights = flights;
    // ================================= columns + 柱础 =================================
    const DE = S.colD, DJ = S.jinD || S.colD;
    const ring = (xs, zs) => { const out = []; for (let i = 0; i < xs.length; i++) for (const z of [zs[0], zs[zs.length - 1]]) out.push([xs[i], z]); for (let j = 1; j < zs.length - 1; j++) for (const x of [xs[0], xs[xs.length - 1]]) out.push([x, zs[j]]); return out; };
    const colsE = ring(AX, RW);
    const colsJ = ring(AX.slice(1, nx - 1), RW.slice(1, nz - 1));
    const colGeo = (d, h) => { const g = new THREE.CylinderGeometry(Math.max(0.05, d / 2 - 0.007 * h), d / 2, h, 24, 1, false); g.translate(0, h / 2, 0); return g; };   // 收分 14/1000
    inst(colGeo(DE, S.colH), M.lacquer, colsE.map(([x, z]) => Mx(V3(x, yt, z))), { cast: true, far: true });
    const jinTop = S.double ? F.jTop : F.eTop;
    // 金柱: visible in the 廊 (front, or all round for 中和殿) and, for 重檐, above the lower roof
    inst(colGeo(DJ, jinTop - yt), M.lacquer, colsJ.map(([x, z]) => Mx(V3(x, yt, z))), { cast: true, far: true });
    {
      const gj = (r) => [[0, 0], [r, 0], [r, 0.03], [r * 0.92, 0.08], [r * 0.75, 0.12], [r * 0.69, 0.13], [0, 0.13]].map((q) => new THREE.Vector2(q[0], q[1]));
      for (const [list, d] of [[colsE, DE], [colsJ, DJ]]) {
        const guj = new THREE.LatheGeometry(gj(d * 0.85), 24); const ding = new THREE.BoxGeometry(d * 2, 0.04, d * 2); ding.translate(0, -0.02, 0);
        inst(K.mergeGeos([guj, ding]), M.marble, list.map(([x, z]) => Mx(V3(x, yt + 0.005, z))), { far: true });
      }
    }
    // ================================= 额枋 (金龙和玺), 平板枋, 雀替 =================================
    const keyFn = (L, idx) => K.hallKey(L, idx);
    K.beamRing(AX, RW, F.beamsL, S.beam.depth, keyFn);
    K.pingban(AX, RW, F.eTop, F.eTop + F.pb, S.beam.depth * 1.2);
    if (S.double) {
      const xs = AX.slice(1, nx - 1), zs = RW.slice(1, nz - 1);
      K.beamRing(xs, zs, F.beamsU, S.beam.depth * 0.95, keyFn);
      K.pingban(xs, zs, F.jTop, F.jTop + F.pb, S.beam.depth * 1.1);
    }
    {   // 雀替 under the 小额枋 at each 檐柱, both sides along the eave line
      const ql = S.queti || [1.3, 0.55];
      const qs = new THREE.Shape(); const [qw, qh] = ql;
      qs.moveTo(0, 0); qs.lineTo(qw, 0); qs.quadraticCurveTo(qw * 0.95, -qh * 0.19, qw * 0.86, -qh * 0.24); qs.quadraticCurveTo(qw * 0.68, -qh * 0.29, qw * 0.6, -qh * 0.48);
      qs.quadraticCurveTo(qw * 0.46, -qh * 0.71, qw * 0.31, -qh * 0.71); qs.quadraticCurveTo(qw * 0.16, -qh * 0.76, qw * 0.11, -qh); qs.lineTo(0, -qh); qs.lineTo(0, 0);
      const qg = new THREE.ExtrudeGeometry(qs, { depth: 0.16, bevelEnabled: false, curveSegments: 6 }); qg.translate(0, 0, -0.08);
      const quv = qg.attributes.uv; for (let i = 0; i < quv.count; i++) quv.setXY(i, quv.getX(i) / qw, 1 + quv.getY(i) / qh);
      const yq = F.beamsL.xiao[0], ql2 = [];
      for (const z of [zf, zb]) for (let i = 0; i < nx; i++) for (const sd of [-1, 1]) {
        if ((i === 0 && sd < 0) || (i === nx - 1 && sd > 0)) continue;
        if (z === zb && S.backWall) continue;
        ql2.push(Mx(V3(AX[i], yq, z), sd > 0 ? 0 : Math.PI));
      }
      if (!S.sideWall) for (const x of [xa, xb]) for (let j = 0; j < nz; j++) for (const sd of [-1, 1]) {
        if ((j === 0 && sd < 0) || (j === nz - 1 && sd > 0)) continue;
        ql2.push(Mx(V3(x, yq, RW[j]), sd > 0 ? Math.PI / 2 : -Math.PI / 2));
      }
      inst(qg, M.queti, ql2, {});
    }
    // ================================= 斗拱 =================================
    const hL = K.dgRing(S.lowerSet, AX, RW, F.eTop + F.pb, 0, 0, { cuandang: S.cuandang });
    if (S.double) K.dgRing(S.upperSet, AX.slice(1, nx - 1), RW.slice(1, nz - 1), F.jTop + F.pb, 0, 0, { cuandang: S.cuandang });
    // ================================= walls, 槛墙, dark interior =================================
    const wt = S.wallT || 1.2;      // 太和殿 山墙 / 后檐墙 1.45 m (周乾)
    const wTop = F.beamsL.xiao[0] - 0.02;
    const wUV = boxUV(2.4);
    const wallSeg = (x0, z0, x1, z1, y0, y1) => {   // a wall between two points, centred on the line, with a stone 下碱
      const L = Math.hypot(x1 - x0, z1 - z0), rot = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const jian = S.xiajian || 1.1;
      boxR(M.brick, cx, y0 + jian / 2, cz, L, jian, wt + 0.04, rot, false, boxUV(1.6));
      boxR(M.wall, cx, (y0 + jian + y1) / 2, cz, L, y1 - y0 - jian, wt, rot, false, wUV);
      boxR(M.lacquerD, cx, y1 - 0.04, cz, L, 0.08, wt + 0.06, rot, false);   // 签尖 under the 额枋
    };
    const DOORS = { types: new Map(), bays: [] };   // patch20: opening 隔扇 (S.enter), instanced per leaf shape
    const rearCuts = S.enter && S.backWall ? (S.rearDoors || []).map((rd) => [AX[rd] + 0.3, AX[rd + 1] - 0.3]).sort((p, q) => p[0] - q[0]) : [];
    const rearTop = Math.min(S.bayTop || (yt + S.colH - 0.9), wTop - 0.3);
    if (S.backWall && rearCuts.length) {   // patch20: the 后檐墙 is cut through at the rear door bays, wall over each door
      let x = xa - wt / 2;
      for (const [c0, c1] of rearCuts) { wallSeg(x, zb, c0, zb, yt, wTop); x = c1; }
      wallSeg(x, zb, xb + wt / 2, zb, yt, wTop);
      for (const [c0, c1] of rearCuts) { boxR(M.wall, (c0 + c1) / 2, (rearTop + wTop) / 2, zb, c1 - c0, wTop - rearTop, wt, 0, false, wUV); boxR(M.lacquerD, (c0 + c1) / 2, wTop - 0.04, zb, c1 - c0, 0.08, wt + 0.06, 0, false); }
    } else if (S.backWall) wallSeg(xa - wt / 2, zb, xb + wt / 2, zb, yt, wTop);
    if (S.sideWall) { wallSeg(xa, zb, xa, zf + (S.closeLangEnds ? wt / 2 : -F.lang), yt, wTop); wallSeg(xb, zb, xb, zf + (S.closeLangEnds ? wt / 2 : -F.lang), yt, wTop); }
    // ================================= 槛框 bays: 隔扇 / 槛窗 =================================
    // bay along (pa → pb), facing w = (−dz, dx); y0 floor, yH top of the 槛框 (上槛); kind "door" | "window"
    function bayFrame(pa, pb, y0, yH, kind, nLeaves, o) {
      o = o || {};
      const dx = pb[0] - pa[0], dz = pb[1] - pa[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, rot = Math.atan2(-uz, ux), wx = -uz, wz = ux;
      const at = (u, w) => [pa[0] + ux * u + wx * w, pa[1] + uz * u + wz * w];
      const pnl = (m, u0, u1, v0, v1, w0, w1, isNear) => { const c = at((u0 + u1) / 2, (w0 + w1) / 2); boxR(m, c[0], (v0 + v1) / 2, c[1], u1 - u0, v1 - v0, w1 - w0, rot, isNear); };
      const plane = (m, u0, u1, v0, v1, w, tile) => {
        const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0); const c = at((u0 + u1) / 2, w);
        const mt = new THREE.Matrix4().makeRotationY(rot); mt.setPosition(c[0], (v0 + v1) / 2, c[1]);
        addGeo(m, g, mt, false, tile ? (p, n, u, v) => [u * (u1 - u0) / tile, v * (v1 - v0) / tile] : null); g.dispose();
      };
      const fw = S.frame || 0.14, ft = 0.16;
      const e0 = 0.3, e1 = L - 0.3;                        // 抱框 inside the columns
      pnl(M.lacquer, e0, e0 + fw, y0, yH, -ft / 2, ft / 2); pnl(M.lacquer, e1 - fw, e1, y0, yH, -ft / 2, ft / 2);
      pnl(M.lacquer, e0, e1, yH - fw, yH, -ft / 2, ft / 2);                     // 上槛
      const hpH = o.hengpi != null ? o.hengpi : Math.min(1.2, (yH - y0) * 0.16);   // 横披
      const yM = yH - fw - hpH;                                                  // 中槛 top … leaves below
      pnl(M.lacquer, e0, e1, yM - fw, yM, -ft / 2, ft / 2);
      // 横披窗: three panes of the 棂心 between 间柱
      const lm = o.ling || M.sanjiao, tileS = o.lingTile || 0.6;
      { const n3 = 3, w3 = (e1 - e0 - 2 * fw) / n3;
        for (let i = 0; i < n3; i++) { const a = e0 + fw + i * w3; plane(lm, a + 0.05, a + w3 - 0.05, yM + 0.05, yH - fw - 0.05, 0.0, tileS);
          if (i) pnl(M.lacquer, a - 0.04, a + 0.04, yM, yH - fw, -ft / 2, ft / 2); }
      }
      let yb = y0;
      if (kind === "window") {   // 槛墙 + 榻板 + 风槛
        const kh = o.kanqiang || 1.0;
        const c = at(L / 2, -0.15); boxR(M.brick, c[0], y0 + kh / 2, c[1], e1 - e0 - 2 * fw, kh, 0.55, rot, false, boxUV(1.2));
        const c2 = at(L / 2, -0.12); boxR(M.marble, c2[0], y0 + kh + 0.05, c2[1], e1 - e0 - 2 * fw + 0.1, 0.1, 0.65, rot, false, boxUV(2));
        yb = y0 + kh + 0.1; pnl(M.lacquer, e0, e1, yb, yb + fw * 0.8, -ft / 2, ft / 2); yb += fw * 0.8;
      } else { pnl(M.lacquer, e0, e1, y0, y0 + fw * 1.2, -ft / 2, ft / 2); yb = y0 + fw * 1.2; }   // 下槛
      // leaves
      const lw = (e1 - e0 - 2 * fw) / nLeaves, top = yM - fw, H = top - yb, bt = Math.min(0.11, lw * 0.09), lt = 0.09;
      const leaf = (a, b2) => {
        pnl(M.lacquer, a, a + bt, yb, top, -lt / 2, lt / 2); pnl(M.lacquer, b2 - bt, b2, yb, top, -lt / 2, lt / 2);   // 边梃
        // 抹头 heights: 五抹 (door): 下绦环 · 裙板 · 中绦环 · 棂心 · 上绦环; 四抹 (door): 裙板 · 绦环 · 棂心; window: 绦环 · 棂心 · 绦环
        let zones;
        if (kind === "window") zones = [["tao", 0.12], ["ling", 0.76], ["tao", 0.12]];
        else if ((o.mo || 5) === 5) zones = [["tao", 0.07], ["qun", 0.24], ["tao", 0.07], ["ling", 0.54], ["tao", 0.08]];
        else zones = [["qun", 0.3], ["tao", 0.08], ["ling", 0.62]];
        let y = yb;
        pnl(M.lacquer, a, b2, y, y + bt, -lt / 2, lt / 2); y += bt;
        const avail = H - bt * (zones.length + 1);
        for (const [z, fr] of zones) {
          const h = avail * fr;
          if (z === "ling") plane(lm, a + bt, b2 - bt, y, y + h, 0.0, tileS);
          else if (z === "qun") { pnl(M.lacquerD, a + bt, b2 - bt, y, y + h, -0.02, 0.02); if (o.qunban !== false) plane(M.qunban, a + bt + 0.03, b2 - bt - 0.03, y + 0.03, y + h - 0.03, 0.025, 0); }
          else { pnl(M.lacquerD, a + bt, b2 - bt, y, y + h, -0.02, 0.02); plane(M.gold, a + bt + 0.06, b2 - bt - 0.06, y + h * 0.45, y + h * 0.55, 0.025, 0); }
          y += h; pnl(M.lacquer, a, b2, y, y + bt, -lt / 2, lt / 2); y += bt;
        }
        // 看叶 / 角叶 (鎏金 铜叶) at the 边梃–抹头 joints, thin gilt plates
        let yy = yb;
        for (const [, fr] of [[0, 0]].concat(zones)) { yy += fr ? avail * fr + bt : bt / 2; for (const u of [a + bt / 2, b2 - bt / 2]) pnl(M.gold, u - bt * 0.9, u + bt * 0.9, yy - bt * 0.95, yy + bt * 0.05, lt / 2, lt / 2 + 0.012, true); }
      };
      if (o.open && kind === "door") {
        // patch20: each leaf on its own hinge (two at the left jamb side, two at the right, like the Hunyuan halls' doors);
        // one geometry per leaf shape in the leaf frame (hinge at the origin, x along the bay, z outward), instanced
        const key = [lw.toFixed(3), yb.toFixed(3), top.toFixed(3), o.mo || 5, o.qunban !== false].join("|");
        let T = DOORS.types.get(key);
        if (!T) {
          const a0 = e0 + fw, h0 = at(a0, 0);
          const inv = new THREE.Matrix4().makeRotationY(rot).setPosition(h0[0], 0, h0[1]).invert();
          const got = K.capture(() => leaf(a0, a0 + lw));
          T = { key, lw, parts: [], n: 0, meshes: [] };
          for (const b of got.values()) {
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(b.N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(b.U, 2));
            g.applyMatrix4(inv); T.parts.push({ m: b.m, g });
          }
          DOORS.types.set(key, T);
        }
        const c = at(L / 2, 0);
        const bay = { c, u: [ux, uz], w: [wx, wz], half: L / 2 - 0.3, y0, top, rot, leaves: [], p: 0, open: false };
        for (let k = 0; k < nLeaves; k++) {
          const a = e0 + fw + k * lw, dir = k < nLeaves / 2 ? 1 : -1;
          bay.leaves.push({ T, idx: T.n++, hinge: at(dir > 0 ? a : a + lw, 0), dir, lw });
        }
        DOORS.bays.push(bay);
      } else for (let k = 0; k < nLeaves; k++) leaf(e0 + fw + k * lw, e0 + fw + (k + 1) * lw);
    }
    const fz = S.double ? RW[1] : (S.coreFront != null ? RW[1] : zf);    // the front wall line (金柱 line behind the 廊)
    const bayTop = S.bayTop || (yt + S.colH - 0.9);
    // front (+z) bays on the 金柱 line
    {
      const xs = S.frontCols === "jin" ? AX.slice(1, nx - 1) : AX;
      const nb = xs.length - 1;
      for (let i = 0; i < nb; i++) {
        const kind = S.front[i] || "door";
        if (kind === "wall") { wallSeg(xs[i], fz, xs[i + 1], fz, yt, bayTop + 0.2); continue; }
        bayFrame([xs[i], fz], [xs[i + 1], fz], yt, bayTop, kind, S.leaves || 4, { mo: S.mo, qunban: S.qunbanDragon !== false, open: !!S.enter });
      }
      // the two 尽间 behind the 廊 ends are closed by wall on the 金柱 line (the 山墙 returns)
      if (S.frontCols === "jin" && S.closeLangEnds) { wallSeg(AX[0] - wt / 2, fz, AX[1], fz, yt, wTop); wallSeg(AX[nx - 2], fz, AX[nx - 1] + wt / 2, fz, yt, wTop); }
      // 走马板 / 垫板 above the 槛框 up to the roof soffit (or the 承椽枋) on the front line
      const yUp = S.double ? F.weijiY - 0.1 : F.y0L - 0.2;
      box(M.board, xs[0], bayTop, fz - 0.1, xs[nb], yUp, fz + 0.1, false);
      // 廊 beams (穿插枋) from each front 檐柱 to its 金柱, painted
      if (fz !== zf) for (let i = 1; i < nx - 1; i++) K.paintedBeam(AX[i], zf, AX[i], fz, F.beamsL.xiao[0] - 0.55, F.beamsL.xiao[0] - 0.05, S.beam.depth * 0.7, K.hallKey(zf - fz, 1) + "_xiao");
    }
    // other sides (中和殿: 4 sides of the core; 太和殿 / 保和殿: rear wall doors)
    for (const sd of S.sides || []) {
      const xs = sd.cols;   // list of [x, z] points along the wall, in order, facing outward
      for (let i = 0; i < xs.length - 1; i++) {
        const kind = sd.bays[i];
        if (kind === "wall") continue;
        bayFrame(xs[i], xs[i + 1], yt, bayTop, kind, S.leaves || 4, { mo: S.mo, qunban: S.qunbanDragon !== false, kanqiang: sd.kanqiang, open: !!S.enter });
      }
      if (sd.upper) { const a = xs[0], b2 = xs[xs.length - 1], yU = S.double ? F.weijiY - 0.1 : F.y0L - 0.2; box(M.board, Math.min(a[0], b2[0]) - 0.1, bayTop, Math.min(a[1], b2[1]) - 0.1, Math.max(a[0], b2[0]) + 0.1, yU, Math.max(a[1], b2[1]) + 0.1, false); }
    }
    // rear-wall doors cut into the 后檐墙 (太和殿 / 保和殿): doors drawn proud of the wall face
    for (const rd of S.rearDoors || []) {
      const x0 = AX[rd], x1 = AX[rd + 1];
      if (rearCuts.length) bayFrame([x1, zb], [x0, zb], yt, rearTop, "door", S.leaves || 4, { mo: S.mo, qunban: S.qunbanDragon !== false, open: true });   // patch20: in the wall opening
      else bayFrame([x1, zb - wt / 2 - 0.02], [x0, zb - wt / 2 - 0.02], yt, Math.min(bayTop, wTop - 0.3), "door", S.leaves || 4, { mo: S.mo, qunban: S.qunbanDragon !== false });
    }
    if (S.enter) {   // patch20: walkable interior — 金砖 floor (the 台明 floor runs through), dark 天花, dark lining above the wall tops, inner columns
      const hc = S.double ? F.y0L - 0.45 : F.y0L - 0.3;
      F.ceil = hc;
      if (S.backWall) {
        const xi0 = xa + wt / 2, xi1 = xb - wt / 2, zi0 = zb + wt / 2;
        box(M.dark, xi0 - 0.02, hc, zi0 - 0.02, xi1 + 0.02, hc + 0.3, fz - 0.05, false);                    // 天花
        box(M.dark, xi0 - 0.02, wTop - 0.06, zi0 - 0.02, xi1 + 0.02, hc, zi0 + 0.06, false);                // lining, rear
        box(M.dark, xi0 - 0.02, wTop - 0.06, zi0, xi0 + 0.06, hc, fz, false);                                // lining, 山墙
        box(M.dark, xi1 - 0.06, wTop - 0.06, zi0, xi1 + 0.02, hc, fz, false);
        if (S.closeLangEnds) { box(M.dark, xi0, wTop - 0.06, fz - wt / 2 - 0.06, AX[1] + 0.1, hc, fz - wt / 2 + 0.02, false); box(M.dark, AX[nx - 2] - 0.1, wTop - 0.06, fz - wt / 2 - 0.06, xi1, hc, fz - wt / 2 + 0.02, false); }
        if (S.double) box(M.dark, AX[1] + 0.3, F.y0L - 0.45, RW[nz - 2] + 0.3, AX[nx - 2] - 0.3, F.y0U - 0.3, RW[1] - 0.3, false);   // between the eaves (as before)
      } else box(M.dark, AX[1] + 0.1, hc, RW[nz - 2] + 0.1, AX[nx - 2] - 0.1, hc + 0.3, RW[1] - 0.1, false);
      if (S.innerCols) {
        const ic = []; for (let i = 2; i < nx - 2; i++) for (let j = 2; j < nz - 2; j++) ic.push([AX[i], RW[j]]);
        inst(colGeo(DJ, hc - yt + 0.05), M.lacquer, ic.map(([x, z]) => Mx(V3(x, yt, z))), { cast: true, far: true });
        F.innerCols = ic;
      }
    } else {   // dark interior volume (doors closed; nothing reads through gaps)
      const cx0 = S.double || S.coreFront != null ? AX[1] : xa, cx1 = S.double || S.coreFront != null ? AX[nx - 2] : xb;
      const z0i = S.double || S.coreFront != null ? RW[nz - 2] : zb, z1i = fz;
      if (S.double) {   // below the lower roof: the whole interior; between the eaves: only inside the 金柱 ring
        box(M.dark, xa + 0.4, yt, zb + 0.4, xb - 0.4, F.y0L - 0.4, z1i - 0.25, false);
        box(M.dark, AX[1] + 0.3, F.y0L - 0.45, RW[nz - 2] + 0.3, AX[nx - 2] - 0.3, F.y0U - 0.3, RW[1] - 0.3, false);
      } else box(M.dark, (S.backWall ? xa : cx0) + 0.4, yt, (S.backWall ? zb : z0i) + 0.4, (S.backWall ? xb : cx1) - 0.4, F.y0L - 0.3, z1i - 0.25, false);
    }
    // ================================= roofs =================================
    const RF = F.roof;
    const rows = K.roofFaces(RF, M.tile, { K: 26, soffit: 0.36, soffitEnd: S.double ? 0.5 : F.lang || 3.0, ease: true });
    K.tilesOn(RF, rows, { ridgeInset: 0.35 * S.ridgeScale, hipInset: 0.25 * S.ridgeScale });
    K.rafters(RF, S.double ? F.EU : F.EL, S.rafterD, S.rafterP, { drop: S.roofDrop || 0.42 });
    K.jiaoliang(RF, S.rafterD * 2.6, S.rafterD * 3.2);
    const nb = S.beasts;
    if (S.roof.type === "wudian") {
      K.mainRidge(-F.ridgeHalf, F.ridgeHalf, F.ridgeY, 0, S.ridgeScale);
      K.hips(RF, nb, S.hipScale, 0.0, { beastSpan: 0.78 });
      for (const sx of [-1, 1]) K.wen(sx * (F.ridgeHalf + 0.15 * S.ridgeScale), F.ridgeY, 0, sx, S.wenH);
    } else if (S.roof.type === "xieshan") {
      const xg = F.ridgeHalf;
      K.mainRidge(-xg - 0.2, xg + 0.2, F.ridgeY, 0, S.ridgeScale);
      for (const sx of [-1, 1]) K.wen(sx * (xg + 0.3), F.ridgeY, 0, sx, S.wenH);
      K.hips(RF, nb, S.hipScale, -0.3, { beastSpan: 0.78 });   // 戗脊 with 戗兽 + 走兽
      const dJ = RF.solve(RF.hf, RF.hs(RF.dxMax), -RF.O, RF.dzMax), yB = RF.pt("F", 1, xg, dJ, 0)[1];   // 博脊 level: where the front slope meets the 撒头 top
      for (const sx of [-1, 1]) {
        // 垂脊 down each gable edge, 博缝板 just outside it, 山花 (red, gold 绶带 band) closing the gable, 博脊 at its foot
        for (const sz of [-1, 1]) {
          const path = []; for (let i = 0; i <= 24; i++) { const d = RF.dzMax - (RF.dzMax - dJ) * (i / 24); const p = RF.pt("F", sz, sx * xg, d, 0); path.push([p[0] + sx * 0.12, p[1], p[2]]); }
          sweep(M.glaze, path, K.cjProf.map(([x, y]) => [x * S.hipScale, y * S.hipScale]).reverse(), false, 1, true);
          const bf = path.map((p) => [p[0] + sx * 0.05, p[1] - 0.55, p[2]]);
          sweep(M.lacquer, bf, [[-0.06, -0.45], [0.06, -0.45], [0.06, 0.3], [-0.06, 0.3]], false, 1, true);
        }
        const sh = new THREE.Shape(); const N = 20;
        for (let i = 0; i <= N; i++) { const d = dJ + (RF.dzMax - dJ) * (i / N); const p = RF.pt("F", 1, xg, d, -0.25); i ? sh.lineTo(p[2], p[1]) : sh.moveTo(p[2], p[1]); }
        for (let i = N; i >= 0; i--) { const d = dJ + (RF.dzMax - dJ) * (i / N); const p = RF.pt("F", -1, xg, d, -0.25); sh.lineTo(p[2], p[1]); }
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false, curveSegments: 2 }); g.translate(0, 0, -0.07); g.rotateY(Math.PI / 2);   // (z, y) plane → a thin solid 山花 board
        const mt = new THREE.Matrix4().makeTranslation(sx * (xg - 0.05), 0, 0);
        addGeo(M.board, g, mt, false); g.dispose();
        box(M.gold, sx * (xg - 0.02), yB + 0.5, -0.12, sx * (xg + 0.0), F.ridgeY - 0.8, 0.12, false);   // 绶带 (simplified vertical gold band)
        box(M.glaze, sx * xg - 0.25, yB - 0.1, -RF.hz + dJ + 0.2, sx * xg + 0.25, yB + 0.45, RF.hz - dJ - 0.2, false);   // 博脊
      }
    } else if (S.roof.type === "luding") {   // 盝顶: hips to the top, flat tiled top, 围脊 round it, 宝顶 in the middle
      K.hips(RF, nb, S.hipScale, -0.85 * RF.O / 2.2, { beastSpan: 0.78 });
      const T = F.ludingTop, yT = F.ridgeY, w = 0.32 * S.ridgeScale;
      box(M.tile, -T.hx - 0.3, yT - 0.25, -T.hz - 0.3, T.hx + 0.3, yT + 0.05, T.hz + 0.3, false, boxUV(1.2));
      for (const s of [-1, 1]) {
        box(M.glaze, -T.hx - w, yT - 0.1, s * T.hz - w, T.hx + w, yT + 0.75 * S.ridgeScale, s * T.hz + w, false);
        box(M.glaze, s * T.hx - w, yT - 0.1, -T.hz - w, s * T.hx + w, yT + 0.75 * S.ridgeScale, T.hz + w, false);
      }
      const pts = [[0, 0], [0.9, 0], [0.9, 0.2], [0.7, 0.4], [0.55, 0.7], [0.6, 0.85], [0.3, 1.0], [0, 1.0]].map((q) => new THREE.Vector2(q[0], q[1]));
      const lg = new THREE.LatheGeometry(pts, 24); const sp = new THREE.SphereGeometry(0.6, 24, 16); sp.translate(0, 1.55, 0);
      const bd = S.baoding || 1; const mt = new THREE.Matrix4().makeScale(bd, bd, bd); mt.setPosition(0, yT, 0);
      if (S.baoding !== 0) addGeo(M.gilt, K.mergeGeos([lg, sp]), mt, false);
    } else {
      K.hips(RF, nb, S.hipScale, S.splitDx || 2.2, { beastSpan: 0.7 });
      // 宝顶: 铜胎鎏金, 宝顶座 + 宝珠 (photo-scaled: ball ≈ 1.4 m)
      const pts = [[0, 0], [1.05, 0], [1.05, 0.18], [0.9, 0.26], [0.72, 0.42], [0.62, 0.62], [0.55, 0.85], [0.66, 0.95], [0.66, 1.05], [0.36, 1.12], [0.3, 1.2], [0, 1.2]].map((q) => new THREE.Vector2(q[0], q[1]));
      const lg = new THREE.LatheGeometry(pts, 32); const sp = new THREE.SphereGeometry(0.72, 32, 20); sp.translate(0, 1.85, 0);
      const bd = S.baoding || 1; const mt = new THREE.Matrix4().makeScale(bd, bd, bd); mt.setPosition(0, F.ridgeY - 0.15, 0);
      addGeo(M.gilt, K.mergeGeos([lg, sp]), mt, false);
    }
    if (S.double) {   // lower ring roof + 围脊 + 角脊 beasts
      const RL = F.roofL;
      const rowsL = K.roofFaces(RL, M.tile, { K: 9, soffit: 0.34, soffitEnd: RL.dzMax });
      K.tilesOn(RL, rowsL, { ridgeInset: 0.15, hipInset: 0.22 * S.ridgeScale });
      K.rafters(RL, F.EL, S.rafterD, S.rafterP, { drop: S.roofDrop || 0.42 });
      K.jiaoliang(RL, S.rafterD * 2.6, S.rafterD * 3.2);
      K.hips(RL, nb, S.hipScale * 0.85, -0.85 * F.OL / 2.2, { beastSpan: 0.82 });
      // 围脊: a ridge profile swept round the 金柱 ring where the lower roof meets the 围脊板
      const zw = RW[1] + 0.25, zw2 = RW[nz - 2] - 0.25, xw = AX[1] - 0.25, xw2 = AX[nx - 2] + 0.25, y = F.weijiY - 0.1, sc = 0.9 * S.hipScale;
      for (const [a, b2] of [[[xw - 0.3, zw], [xw2 + 0.3, zw]], [[xw2 + 0.3, zw2], [xw - 0.3, zw2]], [[xw, zw2 - 0.3], [xw, zw + 0.3]], [[xw2, zw + 0.3], [xw2, zw2 - 0.3]]])
        sweep(M.glaze, [[a[0], y, a[1]], [(a[0] + b2[0]) / 2, y, (a[1] + b2[1]) / 2], [b2[0], y, b2[1]]], K.cjProf.map(([x2, y2]) => [x2 * sc * 1.2, y2 * sc * 1.1]).reverse(), false, 1, true);
      // 金柱 between the eaves: red board walls (围脊板 / 走马板) from the 围脊 to the upper 小额枋
      const xs = AX.slice(1, nx - 1), zs = RW.slice(1, nz - 1), y0 = F.weijiY - 0.3, y1 = F.beamsU.xiao[0];
      for (const [a, b2] of [[[xs[0], zs[0]], [xs[xs.length - 1], zs[0]]], [[xs[0], zs[zs.length - 1]], [xs[xs.length - 1], zs[zs.length - 1]]], [[xs[0], zs[0]], [xs[0], zs[zs.length - 1]]], [[xs[xs.length - 1], zs[0]], [xs[xs.length - 1], zs[zs.length - 1]]]]) {
        const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]), rot = Math.atan2(-(b2[1] - a[1]), b2[0] - a[0]);
        boxR(M.board, (a[0] + b2[0]) / 2, (y0 + y1) / 2, (a[1] + b2[1]) / 2, L, y1 - y0, 0.3, rot, false);
      }
    }
    // ================================= 匾额 =================================
    {
      const P = S.plaqueAt;   // {y, z, w, h, tilt}
      const g = new THREE.BoxGeometry(P.w, P.h, 0.16); const uv = g.attributes.uv;
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f !== 4) uv.setXY(i, 0.02, 0.02); }
      const mt = new THREE.Matrix4().makeRotationX(-(P.tilt || 0.12)); mt.setPosition(0, P.y, P.z);
      addGeo(M.paibian, g, mt, false); g.dispose();
    }
    const grp = K.flush(opt.nearDist || S.nearDist || 160);
    for (const T of DOORS.types.values()) for (const pt of T.parts) {   // patch20: one InstancedMesh per leaf shape and material
      const im = new THREE.InstancedMesh(pt.g, pt.m, T.n); im.name = S.key + "_leaf_" + pt.m.name;
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;   // r147 culls instanced meshes by the base geometry only
      T.meshes.push(im); grp.add(im); K.stats.draws++; K.stats.tris += pt.g.attributes.position.count / 3 * T.n;
    }
    for (const bay of DOORS.bays) KIT.doorPose(bay, 0);
    grp.userData.doors = DOORS.bays;
    grp.position.set(S.page.x, S.page.y, S.page.z); grp.rotation.y = S.page.rot || 0;
    grp.userData.frame = F;
    return grp;
  };
  // patch20: pose one opening bay: ang 0 = closed, π/2 = open (each free edge swings to −w, into the hall)
  KIT.doorPose = function (bay, ang) {
    const THREE = KIT._THREE, m = KIT._m || (KIT._m = new THREE.Matrix4()), r = KIT._r || (KIT._r = new THREE.Matrix4()), t = KIT._t || (KIT._t = new THREE.Matrix4());
    for (const lf of bay.leaves) {
      m.makeRotationY(bay.rot + lf.dir * ang).setPosition(lf.hinge[0], 0, lf.hinge[1]);
      if (lf.dir < 0) m.multiply(t.makeTranslation(-lf.lw, 0, 0));
      for (const im of lf.T.meshes) { im.setMatrixAt(lf.idx, m); im.instanceMatrix.needsUpdate = true; }
    }
  };
  // patch20: a bay's door colliders in hall-local x/z: closed = across the bay; open = one thin box along each leaf
  KIT.doorBoxes = function (bay, open) {
    const out = [], [ux, uz] = bay.u, [wx, wz] = bay.w, c = bay.c;
    const pt = (u, w) => [c[0] + ux * u + wx * w, c[1] + uz * u + wz * w];
    const bb = (p, q, r) => { const x0 = Math.min(p[0], q[0]) - r, x1 = Math.max(p[0], q[0]) + r, z0 = Math.min(p[1], q[1]) - r, z1 = Math.max(p[1], q[1]) + r; return [x0, bay.y0, z0, x1, bay.top, z1]; };
    if (!open) out.push(bb(pt(-bay.half, 0), pt(bay.half, 0), 0.12));
    else for (const lf of bay.leaves) { const h = lf.hinge; out.push(bb(h, [h[0] - wx * lf.lw, h[1] - wz * lf.lw], 0.06)); }
    return out;
  };
  // colliders in page coordinates for a hall (front 廊 walkable between the 檐柱, doors closed)
  KIT.collidersHall = function (S) {
    const F = KIT.hallFrame(S), out = [], X0 = S.page.x, Y0 = S.page.y, Z0 = S.page.z;
    const L = (x0, y0, z0, x1, y1, z1) => out.push([+(X0 + Math.min(x0, x1)).toFixed(3), +(Y0 + Math.min(y0, y1)).toFixed(3), +(Z0 + Math.min(z0, z1)).toFixed(3),
      +(X0 + Math.max(x0, x1)).toFixed(3), +(Y0 + Math.max(y0, y1)).toFixed(3), +(Z0 + Math.max(z0, z1)).toFixed(3)]);
    const { AX, RW, nx, nz, yt } = F, TM = S.taiming;
    L(-TM.hx, 0, -TM.hz, TM.hx, yt, TM.hz);
    for (const st of S.stairs) {
      const n = st.n || Math.max(3, Math.round(yt / 0.155)), rise = yt / n, tread = st.tread || 0.33;
      const out_ = st.side === "S" || st.side === "E" ? 1 : -1, alongX = st.side === "S" || st.side === "N", edge = alongX ? TM.hz : TM.hx;
      const hw = st.w / 2 + 0.5;
      for (let i = 0; i < n; i++) {
        const y = (i + 1) * rise, v0 = (n - 1 - i) * tread, v1 = (n - i) * tread;
        if (alongX) L(st.c - hw, 0, out_ * (edge + v0), st.c + hw, y, out_ * (edge + v1)); else L(out_ * (edge + v0), 0, st.c - hw, out_ * (edge + v1), y, st.c + hw);
      }
    }
    const top = F.ridgeY + 1;
    const wt = S.wallT || 1.2;
    const fz = S.double || S.coreFront != null ? RW[1] : RW[0];
    if (S.enter) {   // patch20: walls, closed bays and columns only; the door bays are the page's (KIT.doorBoxes)
      const xa = AX[0], xb = AX[nx - 1], zb = RW[nz - 1], hc = F.yt + 20;
      if (S.backWall) {
        const cuts = (S.rearDoors || []).map((rd) => [AX[rd] + 0.3, AX[rd + 1] - 0.3]).sort((p, q) => p[0] - q[0]);
        let x = xa - wt / 2; for (const [c0, c1] of cuts) { L(x, 0, zb - wt / 2, c0, top, zb + wt / 2); x = c1; } L(x, 0, zb - wt / 2, xb + wt / 2, top, zb + wt / 2);
        for (const xw of [xa, xb]) L(xw - wt / 2, 0, zb - wt / 2, xw + wt / 2, top, S.closeLangEnds ? RW[0] + wt / 2 : fz);
        if (S.closeLangEnds) { L(xa - wt / 2, 0, fz - wt / 2, AX[1] + 0.3, top, fz + wt / 2); L(AX[nx - 2] - 0.3, 0, fz - wt / 2, xb + wt / 2, top, fz + wt / 2); }
      }
      const xs = S.frontCols === "jin" ? AX.slice(1, nx - 1) : AX;
      for (let i = 0; i < xs.length - 1; i++) if ((S.front[i] || "door") !== "door") L(xs[i], 0, fz - 0.45, xs[i + 1], top, fz + 0.3);
      for (const sd of S.sides || []) for (let i = 0; i < sd.cols.length - 1; i++) {
        if (sd.bays[i] === "door") continue;
        const a = sd.cols[i], b = sd.cols[i + 1];
        L(Math.min(a[0], b[0]) - 0.35, 0, Math.min(a[1], b[1]) - 0.35, Math.max(a[0], b[0]) + 0.35, top, Math.max(a[1], b[1]) + 0.35);
      }
      const cols = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const ring0 = i === 0 || i === nx - 1 || j === 0 || j === nz - 1, ring1 = !ring0 && (i === 1 || i === nx - 2 || j === 1 || j === nz - 2);
        if (ring0) cols.push([AX[i], RW[j], S.colD]);
        else if (ring1) cols.push([AX[i], RW[j], S.jinD || S.colD]);
        else if (S.innerCols) cols.push([AX[i], RW[j], S.jinD || S.colD]);
      }
      for (const [x, z, d] of cols) { const r = d / 2 + 0.05; L(x - r, 0, z - r, x + r, F.yt + 12, z + r); }
      return out;
    }
    if (S.backWall) {   // body from the front wall line back to the 后檐墙 outer face, full width (山墙 outer faces)
      L(AX[0] - wt / 2, 0, RW[nz - 1] - wt / 2, AX[nx - 1] + wt / 2, top, fz + 0.15);
      if (S.sideWall) for (const x of [AX[0], AX[nx - 1]]) L(x - wt / 2, 0, fz, x + wt / 2, top, RW[0] + (S.closeLangEnds ? wt / 2 : -F.lang + 0.2));
    } else {           // 中和殿: closed core, 廊 all round
      L(AX[1] - 0.25, 0, RW[nz - 2] - 0.25, AX[nx - 2] + 0.25, top, RW[1] + 0.25);
    }
    // 檐柱 not inside walls: one box each
    const r = S.colD / 2 + 0.05;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const edgeCol = i === 0 || i === nx - 1 || j === 0 || j === nz - 1; if (!edgeCol) continue;
      const x = AX[i], z = RW[j];
      if (S.backWall && (z <= fz + 0.01)) continue;   // inside / behind the body box
      L(x - r, 0, z - r, x + r, F.eTop + 1, z + r);
    }
    return out;
  };
  KIT.footprintHall = function (S) {
    const TM = S.taiming, run = Math.max(...S.stairs.map((st) => (st.n || Math.max(3, Math.round(TM.h / 0.155))) * (st.tread || 0.33))), m = run + 0.6;
    return [S.page.x - TM.hx - m, S.page.z - TM.hz - m, S.page.x + TM.hx + m, S.page.z + TM.hz + m];
  };
