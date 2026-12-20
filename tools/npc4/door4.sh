#!/bin/bash
# 四期 门实测 (event days, ?day=N): player parked > 12 m from each door, only NPCs open them; ×15
cd /workspace/work/gugong3d/tools/npc4
run() { PRE="const CFG = '$3';" URLQ="&day=$2" JOB=npc4/t_door.js PORT=8774 PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers bash lt.sh $1; }
run door4F 7 '{"player":[-66,-742],"t0":500,"t1":530,"rate":15,"doors":[["永寿门",[-95.4,-710.25]]]}'
run door4G 4 '{"player":[-120,-790],"t0":525,"t1":545,"rate":15,"doors":[["咸福门",[-150.5,-814.95]]]}'
run door4H 6 '{"player":[120,-735],"t0":480,"t1":500,"rate":15,"doors":[["景仁门",[92.4,-709.85]]]}'
run door4I 9 '{"player":[-66,-742],"t0":1045,"t1":1125,"rate":15,"doors":[["翊坤门",[-94.6,-766.15]]]}'
run door4J 3 '{"player":[-80,-800],"t0":830,"t1":850,"rate":15,"doors":[["长康右门",[-63.7,-831]]]}'
echo ALLDONE > /tmp/door4.done
