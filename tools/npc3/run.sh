# usage: JOB=npc3/j_x.js PRE='const X=...;' (or PREFILE=file) OUTJ=file bash npc3/run.sh
cd /workspace/work/gugong3d/tools && export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers
if [ -n "$PREFILE" ]; then cp "$PREFILE" /tmp/j3.js; else printf '%s\n' "$PRE" > /tmp/j3.js; fi; cat $JOB >> /tmp/j3.js
JOB=/tmp/j3.js OUTJ=${OUTJ:-/tmp/out3.json} timeout ${TMO:-118} node npc3/lab.cjs
