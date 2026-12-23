#!/bin/bash
# sequential A/B: base (8193461 worktree) → new (all on) → new bake-only; one browser at a time
cd /workspace/work/gugong3d/repo-bake/tools/bake
V="$(tr -d '\n' < views.json)"
VIEWS="$V" TAG=base ROOT=/workspace/work/gugong3d/base_bake PORT=8843 bash run.sh ab_base
VIEWS="$V" TAG=new PORT=8844 bash run.sh ab_new
VIEWS="$V" TAG=bakeonly URLQ="&noocc&nohlod&nosplit" PORT=8845 bash run.sh ab_bakeonly
echo ALLDONE > /tmp/seq_ab.done
