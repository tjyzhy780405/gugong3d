# perf table from RES/lt_<P>_{base,new,bakeonly}.json (default /workspace/work/bk3/res, P=r3): python3 table.py [P] [RES] → markdown (calls, tris, frame s, renderMs, heap) base vs new vs bakeonly
import json, sys
PFX = sys.argv[1] if len(sys.argv) > 1 else "r3"; RES = sys.argv[2] if len(sys.argv) > 2 else "/workspace/work/bk3/res"
R = {}
for t in ("base", "new", "bakeonly"):
    try: R[t] = {v["name"]: v for v in json.load(open(f"{RES}/lt_{PFX}_{t}.json"))["views"]}
    except Exception as e: R[t] = {}
names = [n for n in R["new"] if n in R["base"]]
pct = lambda a, b: f"{(b - a) / a * 100:+.0f}%" if a else "–"
print("| 视角 | draw calls 前→后（只烘焙） | 三角数 前→后（只烘焙） | 帧时间 s 前→后 | render() ms 前→后 | JS 堆 MB 前→后 |")
print("|---|---|---|---|---|---|")
for n in names:
    b, w, k = R["base"].get(n), R["new"].get(n), R["bakeonly"].get(n)
    if not b or not w: continue
    ft = lambda v: 1 / v["fps"] if v and v["fps"] else 0
    ko = f"（{k['calls']}）" if k else ""; kt = f"（{k['tris']/1e6:.2f}M）" if k else ""
    print(f"| {n} | {b['calls']}→{w['calls']} {pct(b['calls'], w['calls'])}{ko} | {b['tris']/1e6:.2f}M→{w['tris']/1e6:.2f}M {pct(b['tris'], w['tris'])}{kt} | {ft(b):.1f}→{ft(w):.1f} {pct(ft(b), ft(w))} | {b['renderMs']}→{w['renderMs']} | {b.get('heapMB')}→{w.get('heapMB')} |")
