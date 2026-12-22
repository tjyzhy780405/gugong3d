#!/bin/bash
# usage: NAME=x JOBC=t_tabs.cjs PORT=8798 bash run_cjs.sh → serves the checkout, runs the Playwright script (SHOTS=/workspace/work/shots/$NAME), log /tmp/lc_$NAME.log; server killed by PID
export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers; [ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
HERE=$(cd $(dirname $0) && pwd); cd ${ROOT:-/workspace/work/gugong3d/repo}
python3 -m http.server ${PORT:-8798} >/tmp/srv_$NAME.log 2>&1 & SRV=$!; sleep 1.5
PORT=${PORT:-8798} SHOTS=${SHOTS:-/workspace/work/shots/$NAME} timeout ${TMO:-2400} node $HERE/$JOBC > /tmp/lc_$NAME.log 2>&1
kill $SRV 2>/dev/null; echo DONE >> /tmp/lc_$NAME.log
