#!/bin/bash
# bash tune.sh NAME VIEWSFILE 'VARS json' [PORT]
cd /workspace/work/gugong3d/repo-bake/tools/bake
PRE="const VIEWS = '$(tr -d '\n' < $2)'; const VARS = '$3'; const TAG = '$1';" VW=880 VH=550 Q=mid SHOTS=/workspace/work/shots/bake/$1 JOB=../bake/t_tune.js PORT=${4:-8842} TMO=2400 ROOT=/workspace/work/gugong3d/repo-bake bash ../chars/lt.sh $1
cp /tmp/lt_$1.log /workspace/work/bk3/res/ 2>/dev/null; echo FIN > /workspace/work/bk3/res/$1.fin
