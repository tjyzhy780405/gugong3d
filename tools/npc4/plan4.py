# NPC 四期: plan the routes of npc4/rdef4.mjs not yet in npc4/route_cache4.json (A* between anchors, tools/npc3/j_plan.js); repeat until none left
import json, subprocess, os, sys
D='/workspace/work/gugong3d/tools/npc4/'
subprocess.run(['node','-e','import("%srdef4.mjs").then(m=>require("fs").writeFileSync("%sroutes4_in.json",JSON.stringify(m.RDEF4.map(([n,a,o])=>[n,a,o||null]))))'%(D,D)],check=True)
R=json.load(open(D+'routes4_in.json')); C=json.load(open(D+'route_cache4.json')) if os.path.exists(D+'route_cache4.json') else {}
key=lambda a,o: json.dumps([a,o])
only=sys.argv[1:]
todo=[[n,a,o] for n,a,o in R if C.get(n,{}).get('k')!=key(a,o) and (not only or n in only)]
print('todo',[t[0] for t in todo])
if todo:
  pre='const JOBS = %s; const BUDGET = %d;'%(json.dumps(todo), int(os.environ.get('BUDGET','80000')))
  env=dict(os.environ, JOB='npc3/j_plan.js', PRE=pre, OUTJ='/tmp/plan4.json', TMO='118')
  r=subprocess.run(['bash','npc4/run.sh'],cwd='/workspace/work/gugong3d/tools',env=env,capture_output=True,text=True); print(r.stdout[-400:], r.stderr[-400:])
  out=json.load(open('/tmp/plan4.json')); T={t[0]:t for t in todo}
  for n,v in out.items():
    if v.get('skipped'): print('skipped',n); continue
    if v['fail']: print('FAIL',n,json.dumps(v['fail'])); continue
    C[n]={'k':key(T[n][1],T[n][2]),'len':v['len'],'nodes':v['nodes']}; print('ok',n,v['len'],len(v['nodes']))
  json.dump(C,open(D+'route_cache4.json','w'))
