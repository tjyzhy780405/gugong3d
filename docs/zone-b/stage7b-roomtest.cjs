// usage: ROOMS=rooms.json OUT=file node roomtest.cjs — real-time walk yard → through the room door → 3 m inside → back out → leave; per step floor + blocking
const { chromium } = require("/tmp/pw/node_modules/playwright");
const fs = require("fs");
(async () => {
  const rooms = JSON.parse(fs.readFileSync(process.env.ROOMS)), out = process.env.OUT || "/tmp/roomtest.json";
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } }); const errs = [];
  p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => { if (m.type() === "error" && !/meteo|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await p.goto("http://localhost:8765/index.html?q=low", { waitUntil: "load" }); await p.waitForFunction(() => window.__dbg, null, { timeout: 120000 });
  const res = [];
  for (const g of rooms) {
    const r = await p.evaluate(async (g) => {
      const d = window.__dbg, W = d.world, S = d.streamer, sl = (ms) => new Promise((r) => setTimeout(r, ms));
      const all = () => { const L = []; for (const k of S.doors || []) L.push({ k, kind: "kit", cx: k.cx, cz: k.cz });
        if (S.bDoors) for (const l of S.bDoors.values()) for (const e of l) if (e.inst) L.push({ k: e, kind: "inst", cx: e.cx, cz: e.cz }); return L; };
      const find = () => { let best = null, bd = 1e9; for (const e of all()) { if (e.kind !== g.kind) continue; const dd = Math.hypot(e.cx - g.pt[0], e.cz - g.pt[1]); if (dd < bd) { bd = dd; best = e; } } return bd < 10 ? best : null; };
      const o0 = [g.pt[0] + (g.out ? g.out[0] : 0) * 30, g.pt[1] + (g.out ? g.out[1] : 0) * 30];
      await d.loadAround(g.pt[0], g.pt[1]); d.player.place(g.pt[0], 0, g.pt[1] + 25, 0, 0);
      let D = null; for (let t = 0; t < 160 && !(D = find()); t++) await sl(250);
      if (!D) return { name: g.name, err: "no door found" };
      await sl(3000); D = find();
      const k = D.k, ow = g.kind === "inst" ? k.w : g.out, cx = D.cx, cz = D.cz;
      const at = (m) => [cx + ow[0] * m, cz + ow[1] * m];
      const st = () => ({ p: k.p, open: k.open });
      const log = { name: g.name, court: g.court, kind: g.kind, door: [+cx.toFixed(2), +cz.toFixed(2)], startClosed: k.p === 0 && !k.open, blockedSteps: 0, maxWait: 0, notes: [] };
      // free outside start: farthest of 7 → 3 m clear at floor level
      let kO = 7; for (; kO > 3; kO -= 0.5) { const q = at(kO); const fy = W.floorAt(q[0], q[1], 2); if (!W.blocked(q[0], q[1], fy)) break; }
      const o = at(kO), inn = at(-(g.inM || 3)), far = at(35);
      let y = W.floorAt(o[0], o[1], 2); d.player.place(o[0], y, o[1], 0, 0); await sl(400);
      const walk = async (a, b2) => {
        const n = Math.ceil(Math.hypot(b2[0] - a[0], b2[1] - a[1]) / 0.25);
        for (let i = 1; i <= n; i++) {
          const x = a[0] + ((b2[0] - a[0]) * i) / n, z = a[1] + ((b2[1] - a[1]) * i) / n; let t = 0, fy, bl;
          for (;;) { fy = W.floorAt(x, z, y + 0.5); bl = W.blocked(x, z, fy) || Math.abs(fy - y) > 0.45; if (!bl || t >= 3000) break; await sl(100); t += 100; }
          if (bl) { log.blockedSteps++; if (log.notes.length < 3) log.notes.push(`blocked ${x.toFixed(2)},${z.toFixed(2)} fy ${fy.toFixed(2)} y ${y.toFixed(2)} door p ${k.p.toFixed(2)}`); continue; }
          log.maxWait = Math.max(log.maxWait, t); y = fy; d.player.place(x, y, z, Math.atan2(-(b2[0] - a[0]), -(b2[1] - a[1])), 0); await sl(60);
        }
      };
      await walk(o, [cx, cz]);
      let held = true; for (let t = 0; t < 40; t++) { await sl(100); if (!k.open) held = false; }
      log.doorwayHeld = held;
      await walk([cx, cz], inn); log.inside = [+d.player.pos.x.toFixed(2), +d.player.pos.y.toFixed(2), +d.player.pos.z.toFixed(2)]; log.insideFloorY = +y.toFixed(2); log.insideOpen = k.open;
      await sl(1500);
      await walk(inn, o); log.backOut = [+d.player.pos.x.toFixed(2), +d.player.pos.z.toFixed(2)];
      d.player.place(far[0], 0, far[1], 0, 0); { let t = 0; for (; t < 25000; t += 250) { await sl(250); const D3 = find(); if (!D3 || (D3.k.p === 0 && !D3.k.open)) break; } log.closeWaitMs = t; const D3 = find(); log.closedAfter = !D3 || (D3.k.p === 0 && !D3.k.open); }
      log.ok = log.startClosed && log.blockedSteps === 0 && log.doorwayHeld && log.insideOpen && log.closedAfter;
      return log;
    }, g);
    res.push(r); console.log("ROOM", JSON.stringify(r));
  }
  fs.writeFileSync(out, JSON.stringify({ res, errs }, null, 1)); console.log("ERRS", JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch((e) => { console.log("ERR", e.message); process.exit(1); });
