#!/bin/bash
# 太监 / 侍卫 模型 自测全套（结果另存 /workspace/work/tj_tests）
cd /workspace/work/gugong3d/repo/tools/chars; O=/workspace/work/tj_tests
sv() { cp /tmp/lt_$1.json /tmp/lt_$1.log $O/ 2>/dev/null; echo "$(date -u +%T) done $1" >> $O/chain.log; }
PRE="" VW=1200 VH=700 Q=mid SHOTS=/workspace/work/shots/chars/dye JOB=t_dye.js PORT=8811 TMO=1200 bash lt.sh dye; sv dye
K=eunuch NM=太监 PORT=8812 bash run_csheet.sh; sv csheet_eunuch
K=guard NM=侍卫 PORT=8813 bash run_csheet.sh; sv csheet_guard
LIST='[{"name":"xia_wait","who":"小厦子","day":1,"t":"17:30","dist":2.6,"h":1.6,"az":-35,"lookY":0.9},{"name":"zhou_gate","who":"周宁海","day":1,"t":"17:30","dist":2.6,"h":1.6,"az":35,"lookY":0.9},{"name":"guard_row","who":"侍卫领班","day":1,"t":"08:30","dist":2.8,"h":1.6,"az":-30,"lookY":1.0},{"name":"guard_walk","who":"侍卫领班","day":1,"t":"09:01","want":"walk","scan":90,"skip":1,"dist":3,"h":1.6,"az":-40,"lookY":1.0},{"name":"dageng_walk","who":"打更太监","day":1,"t":"20:00","want":"walk","scan":60,"skip":2,"dist":3,"h":1.6,"az":-30,"lookY":0.9}]' NAME=scene_tj PORT=8814 bash run_scene.sh; sv scene_tj
PRE="const LIST = '[{\"who\":\"小厦子\",\"day\":1,\"t\":\"17:30\"},{\"who\":\"侍卫领班\",\"day\":1,\"t\":\"08:30\"}]';" VW=480 VH=300 Q=low JOB=t_lod.js PORT=8815 TMO=1500 bash lt.sh lod_tj; sv lod_tj
for W in 小厦子:1:17:30 侍卫领班:1:08:30; do IFS=: read NM D H M <<< "$W"
  P="{\"who\":\"$NM\",\"day\":$D,\"t\":\"$H:$M\",\"dist\":4,\"az\":30,\"h\":1.6,\"lookY\":0.9,\"n\":20}"
  for MD in noglb glb; do Q=""; [ $MD = noglb ] && Q="&noglb"
    PRE="const PERF = '$P';" URLQ="$Q" VW=640 VH=400 Q=low SHOTS=/workspace/work/shots/chars/perf JOB=t_perf.js PORT=8816 TMO=900 bash lt.sh perf_${NM}_$MD; sv perf_${NM}_$MD; done; done
NAME=local_tj PORT=8817 bash run_smoke.sh; cp /tmp/smoke_local_tj.* $O/; echo "$(date -u +%T) done smoke" >> $O/chain.log
cd ../emp
for k in 1 2; do
ROOT=/workspace/work/gugong3d/base_bake NAME=tj_base KBPS=4096 AFTER=25000 PORT=8818 bash loadrun.sh
ROOT=/workspace/work/gugong3d/repo NAME=tj_new KBPS=4096 AFTER=25000 PORT=8819 bash loadrun.sh
done
cp /tmp/ld_tj_*.log $O/; echo "$(date -u +%T) ALLDONE" >> $O/chain.log
