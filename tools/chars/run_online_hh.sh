#!/bin/bash
# 线上冒烟 + 线上甄嬛近景（BASE = GitHub Pages，PROXY = 环境代理）
export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers; [ -e /tmp/pw ] || ln -sfn /workspace/work/pw /tmp/pw
HERE=$(cd $(dirname $0) && pwd); B=https://tjyzhy780405.github.io/gugong3d; CB="&cb=$(date +%s)"
BASE=$B PROXY="$HTTPS_PROXY" URLQ="$CB" OUTJ=/workspace/work/tj_tests/smoke_online_hh.json SHOTS=/workspace/work/shots/online_chars timeout 1800 node $HERE/t_smoke_net.cjs > /workspace/work/tj_tests/smoke_online_hh.log 2>&1; echo DONE >> /workspace/work/tj_tests/smoke_online_hh.log
LIST='[{"name":"online_hh_walk","who":"皇后","day":1,"t":"05:20","want":"walk","scan":90,"skip":1,"dist":3,"h":1.6,"az":-40,"lookY":1.0}]'
printf '%s\n' "const LIST = '$LIST';" > /tmp/lt_online.js; cat $HERE/t_scene.js >> /tmp/lt_online.js
BASE=$B PROXY="$HTTPS_PROXY" URLQ="$CB" Q=mid VW=1000 VH=640 JOB=/tmp/lt_online.js OUTJ=/workspace/work/tj_tests/lt_online_hh.json SHOTS=/workspace/work/shots/online_chars timeout 1800 node $HERE/live_online.cjs > /workspace/work/tj_tests/lt_online_tj.log 2>&1; echo DONE >> /tmp/lt_online.log
echo ALLDONE
