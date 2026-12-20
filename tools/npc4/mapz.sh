# MAPS='{"name":[x0,z0,x1,z1,res,y0,px]}' bash npc4/mapz.sh
cd /workspace/work/gugong3d/tools
PRE="const MAPS = $MAPS;" JOB=npc3/j_mapz.js OUTJ=/tmp/mapz.json bash npc4/run.sh | tail -1 && python3 -c "
import json,base64
d=json.load(open('/tmp/mapz.json'))
for k,v in d.items(): open(f'/workspace/work/shots/npc4/z_{k}.png','wb').write(base64.b64decode(v.split(',')[1])); print(k)"
