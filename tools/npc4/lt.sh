#!/bin/bash
# live test runner: lt.sh NAME  (env JOB=npc3/t_x.js, PRE / URLQ / VW / VH / SHOTS / BJ_HOUR); server PID kept and killed by PID
[ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers
N=$1; cd /workspace/work/gugong3d/repo
python3 -m http.server ${PORT:-8765} >/tmp/srv_$N.log 2>&1 & SRV=$!
echo $SRV > /tmp/srv_$N.pid
sleep 1.5; cd /workspace/work/gugong3d/tools
printf '%s\n' "$PRE" > /tmp/lt_$N.js; cat $JOB >> /tmp/lt_$N.js
JOB=/tmp/lt_$N.js OUTJ=/tmp/lt_$N.json timeout ${TMO:-1500} node npc4/live.cjs > /tmp/lt_$N.log 2>&1
kill $SRV 2>/dev/null; echo DONE >> /tmp/lt_$N.log
