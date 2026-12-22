#!/bin/bash
# usage: LIST='[…]' NAME=x bash run_emp.sh → /workspace/work/shots/emp/$NAME, /tmp/lt_$NAME.json
cd /workspace/work/gugong3d/repo/tools/emp
PRE="const LIST = '$LIST';" VW=${VW:-1000} VH=${VH:-640} Q=${Q:-mid} SHOTS=/workspace/work/shots/emp/${NAME} JOB=t_emp.js PORT=${PORT:-8793} TMO=${TMO:-3400} URLQ="${URLQ:-}" bash lt.sh ${NAME}
