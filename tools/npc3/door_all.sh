#!/bin/bash
# 门实测 (NPC 开门/关门): player parked > 12 m from each door, only NPCs can open them
cd /workspace/work/gugong3d/tools/npc3
run() { PRE="const CFG = '$2';" JOB=npc3/t_door.js PORT=8769 bash lt.sh $1; }
run doorA '{"player":[120,-735],"t0":400,"t1":470,"rate":15,"doors":[["延禧门",[147.5,-709.85]],["景仁门",[92.4,-709.85]]]}'
run doorB '{"player":[-66,-742],"t0":358,"t1":420,"rate":15,"doors":[["永寿门",[-95.4,-710.25]],["凤彩门",[-59.5,-720.35]]]}'
run doorC '{"player":[275,-600],"t0":418,"t1":470,"rate":15,"doors":[["皇极门",[293.2,-560.75]],["宁寿门",[294,-630.65]]]}'
run doorD '{"player":[275,-740],"t0":500,"t1":560,"rate":15,"doors":[["养性门",[293.3,-761.45]]]}'
run doorE '{"player":[-80,-800],"t0":1000,"t1":1060,"rate":15,"doors":[["咸福门",[-150.5,-814.95]],["长康右门",[-63.7,-831]]]}'
echo ALLDONE > /tmp/door_all.done
