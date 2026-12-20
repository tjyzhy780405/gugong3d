// B 区 (hark2, 2026-12-17): kit add-ons for B buildings, installed on the Streamer like js/zones.js (wraps buildOne, original untouched).
//  pav.cross — 十字脊屋顶 (GGKit.crossRidgeRoof, lib/kit.js) on a kit 盝顶 flat top (F.ridgeY): the 角楼's top roof.
export function installBHooks(Streamer) {
  const P = Streamer.prototype, orig = P.buildOne;
  if (P.__bHooks) return; P.__bHooks = true;
  P.buildOne = function (e) {
    const r = orig.apply(this, arguments), g = e.group, S = e.S;
    if (g && S && S.pav && S.pav.cross && g.userData.frame && window.GGKit.crossRidgeRoof) {
      window.GGKit.crossRidgeRoof(g, Object.assign({ y0: g.userData.frame.ridgeY + 0.02 }, S.pav.cross));
      g.traverse((o) => { if (o.isMesh && o.name.startsWith("xr_")) o.frustumCulled = true; });
    }
    return r;
  };
}

// 2026-12-19 hark2 (user 682d0b65, 乾清宫东墙外): the 宫墙 coping slopes (parts.js gongqiang, material v2_gqtop) are single-sided planes.
// Standing in a 长街 within ~12 m of a 7 m wall you are below the plane of the near slope, so it is culled and only the 檐 strip and the
// ridge stay visible — two yellow bars floating over the wall. Render the slopes double-sided (one material flag per area, no geometry
// change; parts.js untouched).
{
  const W = window.__gqTopFix || (window.__gqTopFix = new WeakSet());
  const fix = (g) => g && g.traverse((o) => { const m = o.isMesh && o.material; if (m && m.name === "v2_gqtop" && !W.has(m)) { W.add(m); m.side = 2; m.needsUpdate = true; } });
  import("./world.js").then(({ Streamer }) => {
    if (!Streamer || Streamer.prototype.__gqTop) return; const P = Streamer.prototype, ens = P.ensureArea; P.__gqTop = true;
    P.ensureArea = function (a) { return Promise.resolve(ens.apply(this, arguments)).then((r) => { fix(a.group); return r; }); };
  }).catch(() => {});
  const t = setInterval(() => { const d = window.__dbg; if (!d || !d.streamer) return; for (const a of d.streamer.areas) if (a.group) fix(a.group); clearInterval(t); }, 1000);
}
