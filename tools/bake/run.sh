#!/bin/bash
# bash run.sh NAME  (env VIEWS json, TAG, URLQ, Q, VW, VH, ROOT, PORT) → /tmp/lt_NAME.json, shots in /workspace/work/shots/bake/NAME
cd /workspace/work/gugong3d/repo-bake/tools/bake
PRE="const VIEWS = '$VIEWS'; const TAG = '${TAG:-x}';" VW=${VW:-960} VH=${VH:-600} Q=${Q:-mid} SHOTS=/workspace/work/shots/bake/$1 JOB=../bake/t_views.js PORT=${PORT:-8841} TMO=${TMO:-2400} URLQ="${URLQ:-}" ROOT=${ROOT:-/workspace/work/gugong3d/repo-bake} bash ../chars/lt.sh $1
