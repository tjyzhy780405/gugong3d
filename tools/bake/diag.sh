#!/bin/bash
cd /workspace/work/gugong3d/repo-bake/tools/bake
PRE="const POSE = '{\"cam\":[-93.3,1.55,-762.9],\"look\":[-94.6,1.45,-766.2],\"stand\":[-93.3,-762.9],\"min\":630}';" VW=880 VH=550 Q=mid SHOTS=/workspace/work/shots/bake/line JOB=../bake/t_line.js PORT=8856 TMO=2400 ROOT=/workspace/work/gugong3d/repo-bake bash ../chars/lt.sh line
VW=880 VH=550 VIEWS="$(tr -d '\n' < views_t3.json)" TAG=dbg URLQ="&bkdebug" PORT=8857 bash run.sh dbg
echo DONE > /tmp/diag.done
