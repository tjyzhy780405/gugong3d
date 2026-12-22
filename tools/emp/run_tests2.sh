#!/bin/bash
cd /workspace/work/gugong3d/repo/tools/emp
SHEET='{"x":0,"z":-60,"gap":1.6,"acts":["stand"],"hour":20,"views":[["night_cmp",[0,1.5,-56.6],[0,1.0,-60]]]}' NAME=s6 bash run_sheet.sh
for M in noglb glb; do Q=""; [ $M = noglb ] && Q="&noglb"
PRE="const X60 = '{\"day\":3,\"min\":690,\"secs\":60}';" URLQ="$Q" VW=640 VH=400 Q=low JOB=t_x60.js PORT=8795 TMO=900 bash lt.sh x60_$M; done
echo ALLDONE
