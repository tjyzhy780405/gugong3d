#!/bin/bash
# round 3 full sequence (one browser at a time; results → /workspace/work/bk3/res, shots → /workspace/work/shots/bake/<name>)
cd /workspace/work/gugong3d/repo-bake/tools/bake
RB=/workspace/work/gugong3d/repo-bake; BB=/workspace/work/gugong3d/base_bake; RES=/workspace/work/bk3/res
log() { echo "$(date -u +%H:%M:%S) $*" >> $RES/final.log; }
log start
# 1 perf + views: base (perf views only; its 14 day/dusk shots from 04:45 are reused, same worktree 8193461), new (all 14), bake only (perf views)
bash bk3.sh r3_base views_perf.json "" $BB 8850; log r3_base
bash bk3.sh r3_new views.json "" $RB 8851; log r3_new
bash bk3.sh r3_bakeonly views_perf.json "&noocc&nohlod&nosplit" $RB 8852; log r3_bakeonly
# 2 occlusion leak check (all poses: in / out of the gate, corners, 5.25 m and 12 m eye)
PRE="const POSES = '$(tr -d '\n' < poses_occ.json)';" VW=640 VH=400 Q=mid SHOTS=/workspace/work/shots/bake/r3_occ JOB=../bake/t_occ.js PORT=8853 TMO=3600 ROOT=$RB bash ../chars/lt.sh r3_occ; cp /tmp/lt_r3_occ.* $RES/; log r3_occ
# 3 people × occlusion / HLOD (new)
PRE="const PEOPLE = '华妃,甄嬛,苏培盛,皇帝';" VW=640 VH=400 Q=mid SHOTS=/workspace/work/shots/bake/r3_npc JOB=../bake/t_npcocc.js PORT=8854 TMO=5400 ROOT=$RB bash ../chars/lt.sh r3_npc; cp /tmp/lt_r3_npc.* $RES/; log r3_npc
# 4 memory (JS heap with gc, GPU data estimate), base then new, same poses
for W in base new; do R=$RB; [ $W = base ] && R=$BB
  CHROME_ARGS="--enable-precise-memory-info --js-flags=--expose-gc" PRE="const POSES = '$(tr -d '\n' < poses_mem.json)';" VW=880 VH=550 Q=mid JOB=../bake/t_mem.js PORT=8855 TMO=2400 ROOT=$R bash ../chars/lt.sh r3_mem_$W; cp /tmp/lt_r3_mem_$W.* $RES/; log r3_mem_$W; done
# 5 loading screen, 4 Mbps empty cache, base then new (also: every request, console errors, open-meteo, glb on demand)
for W in base new; do R=$RB; [ $W = base ] && R=$BB
  (cd $R && python3 -m http.server 8856 > /tmp/srv_r3s_$W.log 2>&1 & echo $! > /tmp/srv_r3s.pid); sleep 1.5
  PORT=8856 KBPS=4096 PEOPLE=甄嬛,华妃,苏培盛 OUTJ=$RES/r3_smk_$W.json SHOTS=/workspace/work/shots/bake/r3_smk_$W timeout 2400 node ../chars/t_smoke_net.cjs > $RES/r3_smk_$W.log 2>&1
  kill $(cat /tmp/srv_r3s.pid) 2>/dev/null; log r3_smk_$W; done
log ALLDONE
