#!/bin/bash
# 夜间 20:00 同机位 模型 vs ?noglb + 冒烟
cd /workspace/work/gugong3d/repo/tools/emp
L='[{"name":"night20_yimei","day":2,"t":"20:00","dist":4,"az":20,"h":1.6,"lookY":1.0}]'
LIST="$L" NAME=n20_glb PORT=8798 bash run_emp.sh
LIST="$L" NAME=n20_noglb URLQ="&noglb" PORT=8798 bash run_emp.sh
PRE="" VW=800 VH=500 Q=low JOB=t_smoke.js PORT=8798 TMO=600 bash lt.sh smoke2
echo ALLDONE
