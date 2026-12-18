# B 区 第一轮交付说明（hark2）

- 区域：B 东六宫（hark2，分支 B-hark2）
- 本轮目标：东六宫整体布局 + 景仁宫完整一座；正殿套写实；新增 3 个传送点。
- 完成情况：部分完成。
  - 已做：`data/zone-b.js`——六宫院落范围、宫门点、正殿中心（台账坐标换算）；东一长街、东二长街、两条横巷范围；B 区流式加载范围；景仁宫正殿构件参数（五间单檐歇山，构件库 buildHall 生成）；写实名单 B_LOOK_KIT；3 个传送点 B_TP。
  - 未做（卡在缺文件 / 缺构件，位置已备好，见 B_TODO）：景仁门、门内影壁、东西配殿、后殿、院墙与甬道。
- 效果链接/截图：无。仓库缺 js/env.js、js/player.js、js/world.js、js/sun.js 和 tex/ 贴图，页面跑不起来；本轮只做了 node 无头构建检查。
- 改动文件：新增 `data/zone-b.js`、`docs/zone-b/round1-submission.md`。未改任何共享文件。
- 需协调方合并时接入（共享文件，已声明未动）：
  1. world/streamer：注册 B_AREAS、B_BUILDINGS，B_SPECS 并入 GGKit.SPECS（同 V2_SPECS 做法）；
  2. js/main.js：TP 列表追加 B_TP；
  3. data/look.js：LOOK.apply.kit 追加 B_LOOK_KIT（"jingrengong"）。
- 缺构件（按规矩先提出，不自写）：硬山顶（配殿、后殿）、随墙琉璃门（景仁门等六宫宫门）、影壁、院墙/甬道生成器（应在 world.js，仓库里没有）。
- 来源标注：位置 = MIT forbidden-city-3d 台账 east-six.json 换算（模型拟合，非实测），与 data/buildings.js 中轴线同一换算 LEDGER_TO_PAGE；形制 = 故宫官网 dpm 236434；所有尺寸、柱高、分间均为估计。
- 性能：景仁宫正殿单座约 15.9 万三角面（含实例），碰撞体 40 个；整页加载体积未测；手机未实测。
- 本轮消耗：未用混元等付费额度，仅代码与无头构建检查。
- 已知问题：页面无法运行，效果未看；东一长街南口传送点、横巷宽度为估计；延禧宫现状为灵沼轩遗构，形制待协调方定。
- 下一轮建议：先补齐 world.js 等 4 个文件与贴图，并定硬山、琉璃门、影壁构件归谁加；之后把景仁宫其余部分补完再验收。
