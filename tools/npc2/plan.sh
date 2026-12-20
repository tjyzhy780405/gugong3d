# usage: JOBS='[["name",[[x,z,y],[x,z],...],{opts}]]' OUTJ=file bash plan.sh
cd /workspace/work/gugong3d/tools && export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers
printf 'const JOBS = %s;\n' "$JOBS" > /tmp/jp.js; cat npc2/j_plan.js >> /tmp/jp.js
JOB=/tmp/jp.js OUTJ=${OUTJ:-/tmp/plan.json} timeout 118 node npc2/lab.cjs; python3 -c "
import json,sys;d=json.load(open('${OUTJ:-/tmp/plan.json}'))
for k,v in d.items(): print(k, 'FAIL '+json.dumps(v['fail']) if v['fail'] else '', 'len',v['len'],'n',v['n'], json.dumps(v['nodes']))
"
