#!/bin/bash
# local smoke: serve the checkout on PORT (PID kill), run t_smoke_net.cjs → /tmp/smoke_$NAME.json
export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers; [ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
HERE=$(cd $(dirname $0) && pwd); cd ${ROOT:-/workspace/work/gugong3d/repo}; P=${PORT:-8805}
python3 -m http.server $P >/tmp/srv_sm_$NAME.log 2>&1 & SRV=$!
sleep 1.5
PORT=$P OUTJ=/tmp/smoke_$NAME.json SHOTS=${SHOTS:-/workspace/work/shots/chars/smoke_$NAME} timeout ${TMO:-1500} node $HERE/t_smoke_net.cjs > /tmp/smoke_$NAME.log 2>&1
kill $SRV 2>/dev/null; echo DONE >> /tmp/smoke_$NAME.log
