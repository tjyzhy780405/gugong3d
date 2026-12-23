#!/bin/bash
# 太监 / 侍卫 近景对照排 (sheet) + close
cd /workspace/work/gugong3d/repo/tools/chars
K=eunuch NM=太监 PORT=8811 bash run_csheet.sh
K=guard NM=侍卫 PORT=8812 bash run_csheet.sh
echo ALLDONE
