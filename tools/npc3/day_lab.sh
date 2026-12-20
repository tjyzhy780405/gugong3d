#!/bin/bash
cd /workspace/work/gugong3d/repo; python3 -m http.server 8767 >/dev/null 2>&1 & SRV=$!; echo $SRV > /tmp/srv_daylab.pid; sleep 1.5
cd /workspace/work/gugong3d/tools && PORT=8767 JOB=npc3/j_day.js PRE='' OUTJ=/tmp/day_final.json TMO=600 bash npc3/run.sh > /tmp/day_final.log 2>&1
kill $SRV; echo DONE >> /tmp/day_final.log
