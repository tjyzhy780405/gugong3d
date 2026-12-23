#!/bin/bash
# draw calls / fps near each model person (?noglb vs model), then load-screen timing base 15bb8ef vs this checkout (4 Mbps, empty cache, ×2)
cd /workspace/work/gugong3d/repo/tools/chars
for W in 甄嬛:2:05:52 华妃:2:13:22 苏培盛:2:12:22; do
  IFS=: read NM D H M <<< "$W"
  P="{\"who\":\"$NM\",\"day\":$D,\"t\":\"$H:$M\",\"dist\":4,\"az\":30,\"h\":1.6,\"lookY\":0.9,\"n\":20}"
  for MD in noglb glb; do Q=""; [ $MD = noglb ] && Q="&noglb"
    PRE="const PERF = '$P';" URLQ="$Q" VW=640 VH=400 Q=low SHOTS=/workspace/work/shots/chars/perf JOB=t_perf.js PORT=8806 TMO=900 bash lt.sh perf_${NM}_$MD; done
done
cd ../emp
for k in 1 2; do
ROOT=/workspace/work/gugong3d/base_15bb8ef NAME=c_base KBPS=4096 AFTER=25000 PORT=8796 bash loadrun.sh
ROOT=/workspace/work/gugong3d/repo NAME=c_new KBPS=4096 AFTER=25000 PORT=8797 bash loadrun.sh
done
echo ALLDONE
