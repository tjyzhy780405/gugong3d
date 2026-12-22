#!/bin/bash
# usage: LIEJ='{…}' NAME=x bash run_lie.sh → /workspace/work/shots/lie/$NAME, /tmp/lt_$NAME.json
cd /workspace/work/gugong3d/repo/tools/emp
LIEJ=${LIEJ:-$(tr -d "\n" < ${LIEF})}; PRE="const LIEJ = '$LIEJ';" VW=${VW:-1000} VH=${VH:-640} Q=${Q:-mid} SHOTS=/workspace/work/shots/lie/${NAME} JOB=t_lie.js PORT=${PORT:-8794} TMO=${TMO:-1500} URLQ="${URLQ:-}" bash lt.sh ${NAME}
