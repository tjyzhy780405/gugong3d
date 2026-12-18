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
