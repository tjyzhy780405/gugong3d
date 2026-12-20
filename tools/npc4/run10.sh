#!/bin/bash
# 四期 ×60 跑满 10 天 (+1 h): t_run10.js from day 1 00:00, drawing off; result /tmp/lt_run10.json / .log
cd /workspace/work/gugong3d/tools/npc4
PRE="" URLQ="&day=1" VW=640 VH=400 Q=low JOB=npc4/t_run10.js PORT=${PORT:-8776} TMO=${TMO:-1500} PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers bash lt.sh run10
echo ALLDONE >> /tmp/lt_run10.log
