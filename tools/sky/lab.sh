#!/bin/bash
# lab job (no drawing): bash lab.sh NAME JOBFILE  (env AREAS, PORT); server killed by PID
export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers; [ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
N=$1; J=$(readlink -f $2); cd /workspace/work/gugong3d/repo
python3 -m http.server ${PORT:-8782} >/tmp/srv_$N.log 2>&1 & SRV=$!
sleep 1.5
JOB=$J OUTJ=/tmp/lab_$N.json PORT=${PORT:-8782} AREAS=${AREAS:-all} timeout ${TMO:-600} node tools/npc4/lab.cjs > /tmp/lab_$N.log 2>&1
kill $SRV 2>/dev/null; echo DONE >> /tmp/lab_$N.log
