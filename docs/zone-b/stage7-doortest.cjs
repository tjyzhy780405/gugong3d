// usage: GATES=gates.json OUT=file node doortest.cjs — walk out→in→out through B gates in real time; door state + blocking per step
const { chromium } = require("/tmp/pw/node_modules/playwright");
const fs = require("fs");
(async () => {
  const gates = JSON.parse(fs.readFileSync(process.env.GATES)), out = process.env.OUT || "/tmp/doortest.json";
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } }); const errs = [];
  p.on("pageerror", (e) => errs.push(String(e))); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto("http://localhost:8765/index.html?q=low", { waitUntil: "load" }); await p.waitForFunction(() => window.__dbg, null, { timeout: 120000 });
  const res = [];
  for (const g of gates) {
    const r = await p.evaluate(async (g) => {
      const d = window.__dbg, W = d.world, sl = (ms) => new Promise((r) => setTimeout(r, ms));
      const c = Math.cos(g.rot), s = Math.sin(g.rot), wx = s, wz = c;   // local +z (outside) in page
      const at = (k) => [g.x + wx * k, g.z + wz * k];
      const getD = () => { const S = window.__bdoorsOf; let D = null; if (S && S.bDoors) for (const L of S.bDoors.values()) for (const e of L) if (Math.hypot(e.cx - g.x, e.cz - g.z) < 0.6) D = e; return D; };
      await d.loadAround(g.x, g.z); d.player.place(at(25)[0], 0, at(25)[1], 0, 0);
      let D = null; for (let t = 0; t < 120 && !(D = getD()); t++) await sl(250);
      if (!D) return { name: g.name, err: "no door registered" };
      await sl(4000); D = getD(); const closed0 = D.p === 0 && !D.open;
      // start / end points: the farthest free point on the gate axis (9 → 3 m out, g.inside → 2 m in) with a free straight path (door plane ±0.6 m excluded)
      const free = (k0, sgn) => { for (let k = k0; k >= 2; k -= 0.5) { let ok = true; for (let q = 0.75; q <= k && ok; q += 0.25) { const pt = at(sgn * q); if (W.blocked(pt[0], pt[1], 0.05)) ok = false; } if (ok) return k; } return 2; };
      const kO = free(9, 1), kI = free(g.inside, -1), o = at(kO), inn = at(-kI), far = at(30);
      d.player.place(o[0], 0, o[1], 0, 0); await sl(300); D = getD();
      const log = { name: g.name, out_m: kO, in_m: kI, startClosed: closed0, maxWait: 0, blockedSteps: 0, notes: [] };
      const walk = async (a, b2) => {
        const n = Math.ceil(Math.hypot(b2[0] - a[0], b2[1] - a[1]) / 0.25);
        for (let k = 1; k <= n; k++) {
          const x = a[0] + ((b2[0] - a[0]) * k) / n, z = a[1] + ((b2[1] - a[1]) * k) / n; let t = 0;
          while (W.blocked(x, z, d.player.pos.y + 0.05) && t < 3000) { await sl(100); t += 100; } D = getD() || D;
          if (t >= 3000) { log.blockedSteps++; if (log.blockedSteps < 4) log.notes.push("blocked at " + x.toFixed(2) + "," + z.toFixed(2) + " door p=" + D.p.toFixed(2)); continue; }
          log.maxWait = Math.max(log.maxWait, t);
          d.player.place(x, d.player.pos.y, z, Math.atan2(-(b2[0] - a[0]), -(b2[1] - a[1])), 0); await sl(60);
        }
      };
      await walk(o, [g.x, g.z]);
      // stand in the doorway 5 s: the door must stay open, no collider at the player
      let pinch = false; for (let t = 0; t < 50; t++) { await sl(100); D = getD() || D; if (!D.open || W.blocked(g.x, g.z, d.player.pos.y + 0.05)) pinch = true; }
      log.doorwayHeld = !pinch;
      await walk([g.x, g.z], inn); D = getD() || D; log.insideOpen = D.open; log.inside = [d.player.pos.x, d.player.pos.z].map((v) => +v.toFixed(2));
      await sl(1500);
      await walk(inn, o); log.backOut = [d.player.pos.x, d.player.pos.z].map((v) => +v.toFixed(2));
      d.player.place(far[0], 0, far[1], 0, 0); { let t = 0; for (; t < 20000; t += 250) { await sl(250); const D3 = getD(); if (!D3 || (D3.p === 0 && !D3.open)) break; } log.closeWaitMs = t; }   // walk away: 30 m off on the axis (placed), the door must close
      { const D2 = getD(); log.closedAfter = !D2 || (D2.p === 0 && !D2.open); log.closedNote = D2 ? "door p=" + D2.p : "area unloaded (door rebuilt closed)"; }
      log.ok = log.startClosed && log.blockedSteps === 0 && log.doorwayHeld && log.insideOpen && log.closedAfter;
      return log;
    }, g);
    res.push(r); console.log("DOOR", JSON.stringify(r));
  }
  fs.writeFileSync(out, JSON.stringify({ res, errs }, null, 1)); console.log("ERRS", JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch((e) => { console.log("ERR", e.message); process.exit(1); });
