#!/bin/bash
# sequential: perf (procedural / model) ×2 views, ×60 60 s, fallback; results /tmp/lt_*.json
cd /workspace/work/gugong3d/repo/tools/emp
for V in A B; do
  case $V in A) P='{"day":2,"t":"13:00","dist":4,"az":35,"h":1.6,"lookY":0.8,"n":20}';; B) P='{"day":3,"t":"12:05","dist":6,"az":30,"h":1.7,"lookY":1.0,"n":20}';; esac
  for M in noglb glb; do
    Q=""; [ $M = noglb ] && Q="&noglb"
    PRE="const PERF = '$P';" URLQ="$Q" VW=640 VH=400 Q=low JOB=t_perfemp.js PORT=8795 TMO=900 bash lt.sh perf_${V}_$M
  done
done
PRE="const X60 = '{\"day\":3,\"min\":690,\"secs\":60}';" VW=640 VH=400 Q=low JOB=t_x60.js PORT=8795 TMO=900 bash lt.sh x60
PRE="" URLQ="&glburl=assets/npc/missing.glb" VW=800 VH=500 Q=low SHOTS=/workspace/work/shots/emp/fb JOB=t_fallback.js PORT=8795 TMO=900 bash lt.sh fallback
echo ALLDONE
