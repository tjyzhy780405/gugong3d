cd /workspace/work/gugong3d/tools && export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers
printf "const CFG = '%s';\n" "$CFG" > /tmp/ts.js; cat npc2/t_shots.js >> /tmp/ts.js
VW=${VW:-900} VH=${VH:-560} Q=mid SHOTS=/workspace/work/shots/npc2 JOB=/tmp/ts.js timeout 118 node npc2/live.cjs | cut -c1-1500
