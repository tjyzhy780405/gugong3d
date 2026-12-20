// close-up sheet of the 三期 costumes (two rows), daylight, at 午门内广场
const d = window.__dbg, n = window.__npc, R = d.renderer, r0 = R.render.bind(R); window.__noAdapt = true; R.render = () => {};
await d.tpGo({ n: "npc", p: [0, 0, -140], yaw: 0, pitch: 0 });
n.api = n; n.gap = 1.25;
const W = { robe: 0x24343a, robeP: "plain", motif: 0x2c3e44, coat: 0x1a2428, coatLen: 0.6, coatP: "plain", coatTrim: 0x1a2428, cuff: 0x24343a, hatTop: 0x5a5a5a, prop: "lantern" };
const M = { robe: 0x2a3550, robeP: "cloud", motif: 0x334166, coat: 0x1b2236, coatLen: 0.75, coatP: "tuan", coatTrim: 0x1b2236, cuff: 0x2a3550, hatTop: 0xc8302a, beads: 0x6a3a2a };
const list = [["meizhuang", "沈眉庄", "咸福宫"], ["lingrong", "安陵容", "延禧宫"], ["jingfei", "敬妃", "咸福宫"], ["duanfei", "端妃", "延庆殿"], ["qifei", "齐妃", "长春宫"], ["maid", "槿汐", "永寿宫", { robe: 0x4a6a7a }],
  ["maid", "剪秋", "景仁宫", { robe: 0x6a4a7a }], ["eunuch", "小厦子", "养心殿太监"], ["minister", "大臣", "部院大臣", M], ["eunuch", "打更太监", "景运门", W], ["guard", "侍卫", "宁寿宫侍卫"], ["empress", "皇后", "景仁宫"]];
const L = n.show(0, -150, "stand", list);
n.settle(30);
const cam = d.camera; cam.fov = 40; cam.updateProjectionMatrix(); cam.position.set(0, 1.35, -141.2); cam.lookAt(0, 1.05, -150); cam.updateMatrixWorld();
await frames(4); R.render = r0; const shots = {}; shots.lineup = d.snap(0.9).u; R.render = () => {};
n.show(0, -150, ["sit", "write", "kowtow", "lie", "wait", "lowhead", "present", "kneel", "kowtow", "lantern", "stand", "sit"], list); n.settle(30);
L[3].root.rotation.y = Math.PI / 2;
await frames(3); R.render = r0; shots.poses = d.snap(0.9).u; R.render = () => {};
return { shots };
