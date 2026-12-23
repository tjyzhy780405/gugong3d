#!/bin/bash
# round 3 runner: bash bk3.sh NAME VIEWSFILE [URLQ] [ROOT] [PORT] → run.sh, then copy /tmp/lt_NAME.{json,log} to /workspace/work/bk3/res (survives sandbox restarts)
cd /workspace/work/gugong3d/repo-bake/tools/bake
VIEWS="$(tr -d '\n' < $2)" TAG=${TAG:-$1} URLQ="$3" ROOT=${4:-/workspace/work/gugong3d/repo-bake} PORT=${5:-8841} VW=${VW:-880} VH=${VH:-550} bash run.sh $1
cp /tmp/lt_$1.json /tmp/lt_$1.log /workspace/work/bk3/res/ 2>/dev/null; echo FIN >> /workspace/work/bk3/res/$1.fin
