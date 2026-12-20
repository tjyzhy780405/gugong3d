import fs from "fs";
const RT = await import("/tmp/nm/npcroutes.mjs?"+Date.now());
const { RDEF } = await import("/workspace/work/gugong3d/tools/npc3/rdef.mjs");
const anchors = Object.fromEntries(RDEF.map(([n, a]) => [n, a]));
const key = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
let o = ["# NPC 三期 路线节点（生成，tools/npc3；hark2，2026-12-19）", "", "每条路线：锚点（tools/npc3/rdef.mjs，来源见 docs/npc/phase3.md「路线锚点来源」）之间由 A* 在碰撞台账上搜索（门全开、全部分区加载、NPC 道具在内），折线拉直后复核。下表列出最终节点 (x, z, y)；`*` = 搜索生成的中间节点，无 `*` = 锚点。二期路线 E1、E3、G1–G4、M1–M4 沿用二期锚点（docs/npc/phase2.md），节点为本期所用版本，未标 `*`。反向行走另行烘焙（`~r`），地面高度每 0.05 m 一个采样。", ""];
let tot = 0, n = 0;
for (const [id, R] of Object.entries(RT.ROUTES)) { if (id.endsWith("~r")) continue; n++; tot += R.len;
  const A = new Set((anchors[id] || []).map(key)), p2 = !anchors[id];
  o.push(`- **${id}**${p2 ? "（二期）" : ""}，${R.len.toFixed(1)} m：` + R.n.map((p) => `(${p[0]}, ${p[1]}, y ${p[2]})${p2 || A.has(key(p)) ? "" : "*"}`).join(" → "));
}
o.splice(4, 0, `共 ${n} 条路线 ${tot.toFixed(0)} m（不含反向），另有 ${Object.keys(RT.LEGS).length} 段「路线 ↔ 站位/座位/床」短路（js/npcroutes.js LEGS），同样逐 0.05 m 烘焙地面。`, "");
fs.writeFileSync("/workspace/work/gugong3d/repo/docs/npc/phase3/routes.md", o.join("\n") + "\n"); console.log(n, tot, Object.keys(RT.LEGS).length);
