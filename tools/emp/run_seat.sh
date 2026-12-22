#!/bin/bash
cd /workspace/work/gugong3d/repo/tools/emp
SEAT='{"views":[["sit_side_fix",[-0.5,0.9,-61.2],[-2,0.55,-60]],["sit_side_nofix",[-0.5,0.9,-61.2],[-2,0.55,-60],1],["sit_back_fix",[-3.2,1.1,-62.4],[-2,0.5,-60]],["sit_back_nofix",[-3.2,1.1,-62.4],[-2,0.5,-60],1]]}'
PRE="const SEAT = '$SEAT';" VW=900 VH=600 Q=mid SHOTS=/workspace/work/shots/emp/seat JOB=t_seat.js PORT=8796 TMO=900 bash lt.sh seat
LIST='[{"name":"sit_yongshan","day":1,"t":"12:00","dist":3.2,"az":25,"h":1.5,"lookY":0.8},{"name":"sit_yongshan_back","day":1,"t":"12:00","dist":2.6,"az":150,"h":1.4,"lookY":0.7},{"name":"write_pizhe","day":2,"t":"13:00","dist":3.2,"az":35,"h":1.6,"lookY":0.8},{"name":"throne_dengji","day":1,"t":"05:05","who":"新帝","dist":5,"az":0,"h":1.6,"lookY":0.9}]' NAME=e5 PORT=8797 bash run_emp.sh
echo ALLDONE
