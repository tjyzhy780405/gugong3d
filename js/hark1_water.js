// hark1 (A 区), 2026-12-18: 内金水河 water. Installed from one append at the end of js/main.js (after the B 区 moat).
// Why the river looked dry: the river has always had a water plane (js/parts.js jinshui(), y −2.2, 2.2 m under the bank top), but
// the page-wide paving plane "ground" (js/main.js, y −0.005) runs over the channel. The B 区 moat code (js/bground.js) replaced
// that plane with a shape that has the moat cut out; this file cuts the 内金水河 channel out of it too (data/jinshui.js hole, the
// same outline the channel was built from), so the water shows from above.
// The water itself now uses the moat's water material (deep blue-green 0x14403f, env reflection, drifting ripple normal map), so
// the two read the same. Water level unchanged: −2.2 m (bank top 0, channel floor −3.4; data/jinshui.js, est.). The five bridges
// stand on their piers / arches into the water plane; nothing else changes.
import J from "../data/jinshui.js";
import { moatOutline } from "./bground.js";

export function installJinshuiWater(THREE, scene) {
  const ground = scene.getObjectByName("ground"); if (!ground) return null;
  const W = 1200, H = 1500, px = ground.position.x, pz = ground.position.z;   // the plane js/main.js made
  const L = ([x, z]) => new THREE.Vector2(x - px, -(z - pz));
  const sh = new THREE.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([a, b]) => new THREE.Vector2(a, b)));
  if (scene.getObjectByName("b_moat")) sh.holes.push(new THREE.Path(moatOutline().map(L)));
  sh.holes.push(new THREE.Path(J.hole.map(L)));
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, uv = [];
  for (let k = 0; k < p.count; k++) uv.push((p.getX(k) + W / 2) / W, (p.getY(k) + H / 2) / H);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const old = ground.geometry; ground.geometry = g; old.dispose();
  // the moat's water material for the river (the river mesh comes and goes with the 太和门 area, so it is swapped when it appears)
  let water = null;
  scene.traverse((o) => { if (!water && o.material && o.material.name === "b_moat_water") water = o.material; });
  function swap() {
    if (!water) return false;
    const m = scene.getObjectByName("jinshui_water");
    if (m && m.material !== water) {
      m.material = water;   // shared, never disposed with the area (userData.shared)
      m.onBeforeRender = () => { const t = performance.now() / 1000; water.normalMap.offset.set(t * 0.006, t * 0.0037); };
      return true;
    }
    return false;
  }
  setInterval(swap, 500); swap();
  return { holes: sh.holes.length, water: !!water };
}
