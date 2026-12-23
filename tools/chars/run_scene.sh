#!/bin/bash
# usage: LIST='[…]' NAME=x bash run_scene.sh → /workspace/work/shots/chars/$NAME, /tmp/lt_$NAME.json
cd /workspace/work/gugong3d/repo/tools/chars
PRE="const LIST = '$LIST';" VW=${VW:-1000} VH=${VH:-640} Q=${Q:-mid} SHOTS=/workspace/work/shots/chars/${NAME} JOB=t_scene.js PORT=${PORT:-8803} TMO=${TMO:-3400} URLQ="${URLQ:-}" bash lt.sh ${NAME}
