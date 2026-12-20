# bash npc3/corner.sh FROM TO  — run corner jobs [FROM, TO)
cd /workspace/work/gugong3d/tools && export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers
python3 -c "
import json,sys;j=json.load(open('npc3/corner_jobs.json'));print(json.dumps(j[$1:$2],ensure_ascii=False))" > /tmp/cfg.txt
printf "const CFG = '%s';\n" "$(cat /tmp/cfg.txt)" > /tmp/tc.js; cat npc3/t_corner.js >> /tmp/tc.js
VW=800 VH=500 Q=mid SHOTS=/workspace/work/shots/npc3/corners OUTJ=/tmp/c_$1.json JOB=/tmp/tc.js timeout 118 node npc3/live.cjs 2>&1 | tail -1
python3 -c "
import json;d=json.load(open('/tmp/c_$1.json'))
for r in d['out']: print(r['label'], r['ok'], r['count'], r.get('who'), r.get('act'), 'moved',r.get('moved'), 'err',r.get('schedErr'), '|', r.get('cap'))"
