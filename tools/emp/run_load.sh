#!/bin/bash
cd /workspace/work/gugong3d/repo/tools/emp
for k in 1 2; do
ROOT=/workspace/work/gugong3d/base_b21288e NAME=base KBPS=4096 AFTER=25000 PORT=8796 bash loadrun.sh
ROOT=/workspace/work/gugong3d/repo NAME=new KBPS=4096 AFTER=25000 PORT=8797 bash loadrun.sh
done
ROOT=/workspace/work/gugong3d/base_b21288e NAME=base_local AFTER=8000 PORT=8796 bash loadrun.sh
ROOT=/workspace/work/gugong3d/repo NAME=new_local AFTER=8000 PORT=8797 bash loadrun.sh
echo ALLDONE
