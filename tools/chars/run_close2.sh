#!/bin/bash
# 每人近景: stand / sit / kneel + procedural; close front of the standing one and a trio view → /workspace/work/shots/chars/close_$K/
cd /workspace/work/gugong3d/repo/tools/chars
for KN in ${KNS:-zhenhuan:甄嬛 huafei:华妃 supeisheng:苏培盛}; do K=${KN%%:*}; NM=${KN#*:}
CS="{\"kind\":\"$K\",\"name\":\"$NM\",\"acts\":[\"stand\",\"sit\",\"kneel\"],\"x\":0,\"z\":-60,\"hour\":11,\"gap\":1.4,\"views\":[[\"close_front\",[-2.1,1.45,-57.7],[-2.1,1.0,-60]],[\"close_q\",[-1.0,1.45,-57.9],[-2.1,1.0,-60],0.5],[\"trio\",[-0.7,1.4,-56.0],[-0.7,0.7,-60]],[\"trio_side\",[-0.7,1.4,-56.0],[-0.7,0.7,-60],1.5708]]}"
PRE="const CS = '$CS';" VW=1000 VH=700 Q=mid SHOTS=/workspace/work/shots/chars/close_${K}${SUF} JOB=t_csheet.js PORT=8807 TMO=1500 bash lt.sh close_${K}${SUF}
done
echo ALLDONE
