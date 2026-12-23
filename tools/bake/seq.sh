#!/bin/bash
# sequential A/B (one browser at a time): base (8193461 worktree) → new (all on) → new bake-only (perf views) → occlusion leak check → load-screen smoke base / new
cd /workspace/work/gugong3d/repo-bake/tools/bake
V="$(tr -d '\n' < views.json)"; VP="$(tr -d '\n' < views_perf.json)"
VW=880 VH=550 VIEWS="$V" TAG=base ROOT=/workspace/work/gugong3d/base_bake PORT=8850 bash run.sh ab_base
VW=880 VH=550 VIEWS="$V" TAG=new PORT=8851 bash run.sh ab_new
VW=880 VH=550 VIEWS="$VP" TAG=bakeonly URLQ="&noocc&nohlod&nosplit" PORT=8852 bash run.sh ab_bakeonly
PRE="const POSES = '$(tr -d '\n' < poses_occ.json)';" VW=640 VH=400 Q=mid SHOTS=/workspace/work/shots/bake/occ JOB=../bake/t_occ.js PORT=8853 TMO=3600 ROOT=/workspace/work/gugong3d/repo-bake bash ../chars/lt.sh occ
for W in base new; do R=/workspace/work/gugong3d/repo-bake; [ $W = base ] && R=/workspace/work/gugong3d/base_bake
  (cd $R && python3 -m http.server 885$([ $W = base ] && echo 4 || echo 5) >/tmp/srv_smk_$W.log 2>&1 & echo $! > /tmp/srv_smk_$W.pid)
  sleep 1.5; PORT=885$([ $W = base ] && echo 4 || echo 5) PEOPLE=甄嬛 OUTJ=/tmp/smk_$W.json timeout 1500 node ../chars/t_smoke_net.cjs > /tmp/smk_$W.log 2>&1
  kill $(cat /tmp/srv_smk_$W.pid) 2>/dev/null; done
echo ALLDONE > /tmp/seq_ab.done
