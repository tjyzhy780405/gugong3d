// hark1 (A 区), 2026-12-18 最终轮: 门核对的修补。Installed from one append at the end of js/main.js.
// 门核对（自测：每座 kit 门从两侧各走一次，记录门是否打开、能否穿过）发现 A 区只有一处走不过去：
//   天一门 (kit tianyimen, page y 0.3 + 台明 0.2 = 门内地面 0.5 m)，前后都没有踏跺，0.5 m 高过玩家可跨的 0.45 m，
//   门能打开但人上不去。这里在门洞前后各加一级 0.25 m 的石阶（看得见，带碰撞）。尺寸为估计。
// 其余 A 区的门（三大殿、后三宫、钦安殿殿门与各院门）都已经是走近自动开，这里不改它们。
const STEPS = [
  // [x0, z0, x1, z1, top]  天一门门洞宽 3.4 m（明间），台明边 z −869.0 / −874.2
  [-2.3, -868.45, 1.3, -869.0, 0.25, "天一门 南侧石阶"],
  [-2.3, -874.2, 1.3, -874.75, 0.25, "天一门 北侧石阶"],
];
export function installDoorSteps(THREE, scene, world) {
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb9b2a6).convertSRGBToLinear(), roughness: 0.92, name: "hark1_step" });
  const grp = new THREE.Group(); grp.name = "hark1_doorsteps";
  const boxes = [];
  for (const [x0, z0, x1, z1, top] of STEPS) {
    const ax = Math.min(x0, x1), bx = Math.max(x0, x1), az = Math.min(z0, z1), bz = Math.max(z0, z1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(bx - ax, top, bz - az), mat);
    m.position.set((ax + bx) / 2, top / 2, (az + bz) / 2); m.receiveShadow = true; m.castShadow = false; grp.add(m);
    boxes.push([ax, 0, az, bx, top, bz]);
  }
  scene.add(grp); world.add(boxes, "hark1doorstep");
  return boxes.length;
}
