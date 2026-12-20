#!/bin/bash
# 四期 门实测 补测: 永寿门 无人守门的时段 (天亮前 甄嬛出宫, 流朱 05:12 路过), 景仁门 晨省散后 (最后一人 10:04 走远)
cd /workspace/work/gugong3d/tools/npc4
run() { PRE="const CFG = '$3';" URLQ="&day=$2" JOB=npc4/t_door.js PORT=8775 PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers bash lt.sh $1; }
run door4Fy 7 '{"player":[-66,-742],"t0":270,"t1":335,"rate":15,"doors":[["永寿门",[-95.4,-710.25]]]}'
run door4Hy 6 '{"player":[120,-735],"t0":596,"t1":630,"rate":15,"doors":[["景仁门",[92.4,-709.85]]]}'
echo ALLDONE > /tmp/door4y.done
