#!/bin/bash
# 天空跟随宫中时钟 测试: bash lt.sh NAME (env JOB=t_x.js in this dir, PRE, URLQ, VW, VH, Q, SHOTS, PORT, ROOT = served checkout); server killed by PID
[ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers
N=$1; HERE=$(cd $(dirname $0) && pwd); cd ${ROOT:-/workspace/work/gugong3d/repo}
python3 -m http.server ${PORT:-8780} >/tmp/srv_$N.log 2>&1 & SRV=$!
echo $SRV > /tmp/srv_$N.pid
sleep 1.5
printf '%s\n' "$PRE" > /tmp/lt_$N.js; cat $HERE/$JOB >> /tmp/lt_$N.js
JOB=/tmp/lt_$N.js OUTJ=/tmp/lt_$N.json PORT=${PORT:-8780} timeout ${TMO:-1500} node $HERE/../npc4/live.cjs > /tmp/lt_$N.log 2>&1
kill $SRV 2>/dev/null; echo DONE >> /tmp/lt_$N.log
