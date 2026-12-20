#!/bin/bash
# 四期 门实测 (event days, ?day=N): player parked > 12 m from each door, only NPCs open them; ×15
cd /workspace/work/gugong3d/tools/npc4
run() { PRE="const CFG = '$3';" URLQ="&day=$2" JOB=npc4/t_door.js PORT=8774 PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers bash lt.sh $1; }
run door4Fx 7 '{"player":[-66,-742],"t0":500,"t1":585,"rate":15,"doors":[["永寿门",[-95.4,-710.25]]]}'
run door4Gx 4 '{"player":[-120,-790],"t0":525,"t1":565,"rate":15,"doors":[["咸福门",[-150.5,-814.95]]]}'
run door4Hx 6 '{"player":[120,-735],"t0":480,"t1":600,"rate":15,"doors":[["景仁门",[92.4,-709.85]]]}'
run door4Ix 9 '{"player":[-66,-742],"t0":1045,"t1":1150,"rate":15,"doors":[["翊坤门",[-94.6,-766.15]]]}'
run door4Jx 3 '{"player":[-80,-800],"t0":830,"t1":875,"rate":15,"doors":[["长康右门",[-63.7,-831]]]}'
echo ALLDONE > /tmp/door4x.done
