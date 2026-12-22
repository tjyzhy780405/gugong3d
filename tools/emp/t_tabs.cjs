// 快速定位 选项卡: desktop + phone portrait screenshots of the panel, tab names / counts, sideways scroll of the tab row, remembered tab
// across a reload, and one tap on a spot (still the old tpGo). env PORT, SHOTS, BASE
const { chromium, devices } = require("/tmp/pw/node_modules/playwright"); const fs = require("fs");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const base = process.env.BASE || `http://localhost:${process.env.PORT}/index.html`, out = {}, errs = [];
  fs.mkdirSync(process.env.SHOTS, { recursive: true });
  for (const [nm, opt] of [["desktop", { viewport: { width: 1280, height: 800 } }], ["phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext(opt), p = await ctx.newPage();
    p.on("pageerror", (e) => errs.push(nm + " PAGEERR " + e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(nm + " console.error " + m.text().slice(0, 200)); });
    const ready = async () => { await p.waitForFunction(() => window.__dbg && window.__frames > 2 && window.__dbg.tpTabs, null, { timeout: 180000 }); await p.waitForFunction(() => window.__bloadDone, null, { timeout: 300000 }); await p.waitForTimeout(1500); };
    await p.goto(base + "?q=low", { waitUntil: "load" }); await ready();
    const tapOpen = async () => { if (opt.hasTouch) await p.tap("#btnTp"); else await p.click("#btnTp"); await p.waitForTimeout(700); };
    await tapOpen();
    const r = { tabs: await p.evaluate(() => window.__dbg.tpTabs.names), counts: await p.evaluate(() => window.__dbg.tpTabs.counts) };
    r.first = await p.evaluate(() => (document.querySelector("#tp .tpTabs .on") || {}).textContent);
    r.row = await p.evaluate(() => { const t = document.querySelector("#tp .tpTabs"), pn = document.getElementById("tp").getBoundingClientRect(); return { scrollW: t.scrollWidth, clientW: t.clientWidth, panel: [Math.round(pn.left), Math.round(pn.top), Math.round(pn.width), Math.round(pn.height)], vh: innerHeight, buttons: document.querySelectorAll("#tp .tpPane button").length }; });
    await p.screenshot({ path: `${process.env.SHOTS}/tp_${nm}_default.jpg`, type: "jpeg", quality: 88, timeout: 240000 });
    // pick 人物, then a long group
    const tapSel = async (sel) => { if (opt.hasTouch) await p.tap(sel); else await p.click(sel); await p.waitForTimeout(600); };
    await tapSel('#tp .tpTabs button[data-g="人物"]'); r.people = await p.evaluate(() => [...document.querySelectorAll("#tp [data-people] button")].map((x) => x.firstChild.textContent + (x.disabled ? "(不在场)" : "")));
    await p.screenshot({ path: `${process.env.SHOTS}/tp_${nm}_people.jpg`, type: "jpeg", quality: 88, timeout: 240000 });
    if (opt.hasTouch) {   // phone: tap a person (人物定位 on touch), wait for the landing, screenshot, then reopen the panel
      const who = await p.evaluate(() => { const b = [...document.querySelectorAll("#tp [data-people] button")].find((x) => !x.disabled); return b && b.firstChild.textContent; });
      if (who) { await p.evaluate(() => { window.__npc.lastGo = null; }); await p.tap(`#tp [data-people] button:not([disabled])`);
        await p.waitForFunction(() => window.__npc.lastGo, null, { timeout: 300000 }).catch(() => {}); await p.waitForTimeout(2500);
        r.phoneGo = await p.evaluate(() => { const g = window.__npc.lastGo, q = window.__dbg.player.pos; return { g, panelClosed: document.getElementById("tp").hidden, player: q.toArray().map((v) => +v.toFixed(2)) }; }); r.phoneGo.who = who;
        await p.screenshot({ path: `${process.env.SHOTS}/tp_${nm}_people_go.jpg`, type: "jpeg", quality: 88, timeout: 240000 }); await tapOpen(); }
    }
    const pick = r.tabs.find((t) => /西六宫/.test(t)) || r.tabs[2];
    if (opt.hasTouch) { await p.evaluate((g) => document.querySelector(`#tp .tpTabs button[data-g="${g}"]`).scrollIntoView({ inline: "center" }), pick); }
    await tapSel(`#tp .tpTabs button[data-g="${pick}"]`); r.picked = pick; r.pickedButtons = await p.evaluate(() => document.querySelectorAll("#tp .tpPane button").length);
    r.scrollLeft = await p.evaluate(() => document.querySelector("#tp .tpTabs").scrollLeft);
    await p.screenshot({ path: `${process.env.SHOTS}/tp_${nm}_${pick}.jpg`, type: "jpeg", quality: 88, timeout: 240000 });
    await p.reload({ waitUntil: "load" }); await ready(); await tapOpen(); r.afterReload = await p.evaluate(() => (document.querySelector("#tp .tpTabs .on") || {}).dataset.g);
    if (nm === "desktop") { const before = await p.evaluate(() => window.__dbg.player.pos.toArray()); await tapSel("#tp .tpPane button"); await p.waitForTimeout(8000); r.tpWorks = await p.evaluate((b0) => { const q = window.__dbg.player.pos; return { moved: Math.hypot(q.x - b0[0], q.z - b0[2]) > 1, panelClosed: document.getElementById("tp").hidden }; }, before); }
    out[nm] = r; await ctx.close();
  }
  out.errs = errs; console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.log("ERR", e.message); process.exit(1); });
