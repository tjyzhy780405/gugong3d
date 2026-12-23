#!/bin/bash
# usage: K=zhenhuan NM=甄嬛 bash run_csheet.sh → /workspace/work/shots/chars/sheet_$K/*.jpg, /tmp/lt_csheet_$K.json
cd /workspace/work/gugong3d/repo/tools/chars
X=0; Z=-60; N=8   # acts below; row centre (0,-60), spacing 1.4
ACTS=${ACTS:-'["stand","walk","sit","kneel","kowtow","wanfu","wait","lie"]'}
CS="{\"kind\":\"$K\",\"name\":\"$NM\",\"acts\":$ACTS,\"x\":$X,\"z\":$Z,\"hour\":11,\"gap\":1.4,\"views\":[[\"q_l\",[-3.5,1.35,-55.4],[-3.5,0.75,-60]],[\"q_r\",[2.1,1.35,-55.4],[2.1,0.65,-60]],[\"s_l\",[-3.5,1.35,-55.4],[-3.5,0.75,-60],1.5708],[\"s_r\",[2.1,1.35,-55.4],[2.1,0.65,-60],1.5708],[\"b_l\",[-3.5,1.35,-55.4],[-3.5,0.75,-60],3.1416]]}"
PRE="const CS = '$CS';" VW=1200 VH=700 Q=mid SHOTS=/workspace/work/shots/chars/sheet_$K JOB=t_csheet.js PORT=${PORT:-8801} TMO=${TMO:-1500} bash lt.sh csheet_$K
