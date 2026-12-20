# usage: MAPS='{"name":[x0,z0,x1,z1,res]}' bash map.sh
cd /workspace/work/gugong3d/tools && export PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw/browsers
printf 'const MAPS = %s;\n' "$(printf '%s' "$MAPS" | python3 -c 'import sys,json;print(json.dumps(sys.stdin.read()))')" > /tmp/jm.js; cat npc2/j_map.js >> /tmp/jm.js
JOB=/tmp/jm.js OUTJ=/tmp/maps.json timeout 115 node npc2/lab.cjs && python3 - <<'P'
import json,base64
d=json.load(open('/tmp/maps.json'))
for k,v in d.items(): open(f'/workspace/work/shots/npc2/map_{k}.png','wb').write(base64.b64decode(v.split(',')[1])); print(k)
P
