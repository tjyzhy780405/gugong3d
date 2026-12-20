#!/bin/bash
# 帧率/绘制: two views × (NPC, ?nonpc), run one after another (same machine load)
cd /workspace/work/gugong3d/tools/npc3
for V in spawn jrg; do
  if [ $V = spawn ]; then P='{"p":[0,-46],"yaw":0,"pitch":0.06,"t":110}'; else P='{"p":[93.4,-716],"yaw":0,"pitch":0.02,"t":492}'; fi
  for U in "" "&nonpc"; do
    N=perf_${V}${U:+_nonpc}
    PRE="const PERF = '$P';" URLQ="$U" VW=1000 VH=640 Q=mid JOB=npc3/t_perf.js PORT=8768 bash lt.sh $N
  done
done
echo ALLDONE > /tmp/perf_all.done
