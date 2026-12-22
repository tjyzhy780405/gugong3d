#!/bin/bash
# load before / after: ROOT (checkout served), NAME, KBPS, Q; server killed by PID
export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers; [ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
cd ${ROOT:-/workspace/work/gugong3d/repo}; P=${PORT:-8794}
python3 -m http.server $P >/tmp/srv_ld_$NAME.log 2>&1 & SRV=$!
sleep 1.5
URL=http://localhost:$P/index.html KBPS=$KBPS Q="$Q" AFTER=${AFTER:-20000} timeout ${TMO:-600} node /workspace/work/gugong3d/repo/tools/emp/loadprobe.cjs >> /tmp/ld_$NAME.log 2>&1
kill $SRV 2>/dev/null; echo DONE >> /tmp/ld_$NAME.log
