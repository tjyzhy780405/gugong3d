#!/bin/bash
# usage: SHEET='{…}' NAME=x bash run_sheet.sh  → shots in /workspace/work/shots/emp/$NAME
cd /workspace/work/gugong3d/repo/tools/emp
PRE="const SHEET = '$SHEET';" VW=${VW:-1100} VH=${VH:-620} Q=${Q:-mid} SHOTS=/workspace/work/shots/emp/${NAME} JOB=t_sheet.js PORT=${PORT:-8792} TMO=${TMO:-1500} bash lt.sh ${NAME}
