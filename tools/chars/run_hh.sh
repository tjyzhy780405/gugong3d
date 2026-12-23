#!/bin/bash
# 皇后 模型 自测全套（结果另存 /workspace/work/tj_tests）
cd /workspace/work/gugong3d/repo/tools/chars; O=/workspace/work/tj_tests
sv() { cp /tmp/lt_$1.json /tmp/lt_$1.log $O/ 2>/dev/null; echo "$(date -u +%T) done $1" >> $O/chain.log; }
K=empress NM=皇后 PORT=8812 ACTS='["stand","walk","sit","kneel","kowtow","wanfu","wait","lie"]' bash run_csheet.sh; sv csheet_empress
LIST='[{"name":"hh_stand","who":"皇后","day":1,"t":"05:00","dist":2.8,"h":1.6,"az":-30,"lookY":1.0},{"name":"hh_walk","who":"皇后","day":1,"t":"05:20","want":"walk","scan":90,"skip":1,"dist":3,"h":1.6,"az":-40,"lookY":1.0}]' NAME=scene_hh PORT=8814 bash run_scene.sh; sv scene_hh
PRE="const LIST = '[{\"who\":\"皇后\",\"day\":1,\"t\":\"05:00\"}]';" VW=480 VH=300 Q=low JOB=t_lod.js PORT=8815 TMO=1500 bash lt.sh lod_hh; sv lod_hh
P="{\"who\":\"皇后\",\"day\":1,\"t\":\"05:00\",\"dist\":4,\"az\":30,\"h\":1.6,\"lookY\":0.9,\"n\":20}"
for MD in noglb glb; do Q=""; [ $MD = noglb ] && Q="&noglb"
 PRE="const PERF = '$P';" URLQ="$Q" VW=640 VH=400 Q=low SHOTS=/workspace/work/shots/chars/perf JOB=t_perf.js PORT=8816 TMO=900 bash lt.sh perf_hh_$MD; sv perf_hh_$MD; done
NAME=local_hh PORT=8817 bash run_smoke.sh; cp /tmp/smoke_local_hh.* $O/; echo "$(date -u +%T) done smoke" >> $O/chain.log
cd ../emp
ROOT=/workspace/work/gugong3d/repo NAME=hh_new KBPS=4096 AFTER=25000 PORT=8819 bash loadrun.sh
cp /tmp/ld_hh_*.log $O/; echo "$(date -u +%T) ALLDONE_HH" >> $O/chain.log
