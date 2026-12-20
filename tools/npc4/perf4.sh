#!/bin/bash
# 事件高峰视点 帧率/绘制: each view × (NPC, ?nonpc), one after another (same machine load). VIEWS="ys cc thd" (default all)
cd /workspace/work/gugong3d/tools/npc4
for V in ${VIEWS:-ys cc thd}; do
  case $V in
    ys)  P='{"p":[-94.9,-719.0],"yaw":0,"pitch":0.03,"t":533}'; D=7;;    # 第七集 熹贵妃回宫 永寿宫院 08:53 (影壁北)
    cc)  P='{"p":[-150.1,-764.5],"yaw":0,"pitch":0.03,"t":520}'; D=1;;   # 第一集 选秀 长春宫院 08:40
    thd) P='{"p":[0,-371.5],"yaw":0,"pitch":0.03,"t":326}'; D=1;;        # 第十集(次日) 登基 太和殿前 05:26
  esac
  for U in "&day=$D" "&nonpc"; do
    N=perf4_${V}${U/&day=$D/}; N=${N/&nonpc/_nonpc}
    PRE="const PERF = '$P';" URLQ="$U" VW=1000 VH=640 Q=mid JOB=npc4/t_perf.js PORT=8773 PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers bash lt.sh $N
  done
done
echo ALLDONE > /tmp/perf4.done
