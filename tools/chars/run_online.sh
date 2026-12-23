#!/bin/bash
# 线上冒烟 + 线上甄嬛近景（BASE = GitHub Pages，PROXY = 环境代理）
export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers; [ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
HERE=$(cd $(dirname $0) && pwd); B=https://tjyzhy780405.github.io/gugong3d; CB="&cb=$(date +%s)"
BASE=$B PROXY="$HTTPS_PROXY" URLQ="$CB" OUTJ=/tmp/smoke_online.json SHOTS=/workspace/work/shots/online_chars timeout 1800 node $HERE/t_smoke_net.cjs > /tmp/smoke_online.log 2>&1; echo DONE >> /tmp/smoke_online.log
LIST='[{"name":"online_zh_sit","who":"甄嬛","day":2,"t":"12:30","dist":2.4,"h":1.5,"az":60,"lookY":0.8},{"name":"online_zh_stand","who":"甄嬛","day":1,"t":"10:35","want":"walk","scan":60,"dist":3,"h":1.6,"az":-30,"lookY":1.0}]'
printf '%s\n' "const LIST = '$LIST';" > /tmp/lt_online.js; cat $HERE/t_scene.js >> /tmp/lt_online.js
BASE=$B PROXY="$HTTPS_PROXY" URLQ="$CB" Q=mid VW=1000 VH=640 JOB=/tmp/lt_online.js OUTJ=/tmp/lt_online.json SHOTS=/workspace/work/shots/online_chars timeout 1800 node $HERE/live_online.cjs > /tmp/lt_online.log 2>&1; echo DONE >> /tmp/lt_online.log
echo ALLDONE
