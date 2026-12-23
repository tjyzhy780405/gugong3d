# perf table from /tmp/lt_ab_*.json: python3 table.py → markdown (calls, tris, frame s, renderMs, heap) base vs new vs bakeonly
import json, sys
R = {}
for t in ("base", "new", "bakeonly"):
    try: R[t] = {v["name"]: v for v in json.load(open(f"/tmp/lt_ab_{t}.json"))["views"]}
    except Exception as e: R[t] = {}
names = list(R["base"].keys()) or list(R["new"].keys())
pct = lambda a, b: f"{(b - a) / a * 100:+.0f}%" if a else "–"
print("| 视角 | draw calls 前→后（只烘焙） | 三角数 前→后（只烘焙） | 帧时间 s 前→后 | render() ms 前→后 | JS 堆 MB 前→后 |")
print("|---|---|---|---|---|---|")
for n in names:
    b, w, k = R["base"].get(n), R["new"].get(n), R["bakeonly"].get(n)
    if not b or not w: continue
    ft = lambda v: 1 / v["fps"] if v and v["fps"] else 0
    ko = f"（{k['calls']}）" if k else ""; kt = f"（{k['tris']/1e6:.2f}M）" if k else ""
    print(f"| {n} | {b['calls']}→{w['calls']} {pct(b['calls'], w['calls'])}{ko} | {b['tris']/1e6:.2f}M→{w['tris']/1e6:.2f}M {pct(b['tris'], w['tris'])}{kt} | {ft(b):.1f}→{ft(w):.1f} {pct(ft(b), ft(w))} | {b['renderMs']}→{w['renderMs']} | {b.get('heapMB')}→{w.get('heapMB')} |")
