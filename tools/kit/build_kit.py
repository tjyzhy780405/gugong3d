# Rebuild lib/kit.js from the part files (hark1, 2026-12-17).
#   python3 tools/kit/build_kit.py          -> writes lib/kit.js
#   python3 tools/kit/build_kit.py --check  -> only compares with the committed lib/kit.js
# Layout: assemble_v2.py builds the A-zone kit (part_head/part_ctx/part_hall/part_specs + v2_patches.py + the 阁 builder from
# tirenge.src.js); the B-zone parts (hark2) are kept verbatim in part_zone_b_inner.js (inserted before `window.GGKit = KIT;`)
# and part_zone_b_tail.js (appended after the kit IIFE). New B-zone parts go in those two files, A-zone parts in the others.
import os, sys
KD = os.path.dirname(os.path.abspath(__file__)) + "/"
ROOT = os.path.normpath(KD + "../../") + "/"
g = {"__file__": KD + "assemble_v2.py"}
exec(open(KD + "assemble_v2.py", encoding="utf-8").read(), g)
a = g["KIT_OUT"]
v0 = '  KIT.version = "codehalls-20";\n'
end = '  window.GGKit = KIT;\n})();\n'
assert a.count(v0 + end) == 1
vb = '  KIT.version = "codehalls-20+b1";   // +b1: B-zone parts (硬山殿 / 琉璃门 / 影壁 / 院墙), hark2 2026-12-17\n'
rd = lambda f: open(KD + f, encoding="utf-8").read()
out = a.replace(v0 + end, vb + rd("part_zone_b_inner.js") + end + rd("part_zone_b_tail.js"))
dst = ROOT + "lib/kit.js"
same = os.path.exists(dst) and open(dst, encoding="utf-8").read() == out
if "--check" in sys.argv:
    print("lib/kit.js matches the parts:", same); sys.exit(0 if same else 1)
open(dst, "w", encoding="utf-8").write(out)
print("wrote", dst, len(out), "chars; was identical:", same)
