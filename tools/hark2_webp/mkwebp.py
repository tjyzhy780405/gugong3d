# hark2 (2026-12-18, 加载体验): WebP copies of the startup textures → tex-web/ (the originals in tex/ and assets/ are untouched).
# js/bload.js rewrites image URLs tex/<name>.jpg → tex-web/<name>.webp (and assets/hark1_map.jpg) when the browser decodes WebP.
# Colour maps q74, normal maps / 彩画 atlases q80, method 6. Re-run after any texture in tex/ changes:  python3 tools/hark2_webp/mkwebp.py
import os, json
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = os.path.join(root, "tex-web"); os.makedirs(out, exist_ok=True)
man = {}
for d in ["tex", "assets"]:
    for f in sorted(os.listdir(os.path.join(root, d))):
        if not f.endswith(".jpg"): continue
        src = os.path.join(root, d, f); name = f[:-4]
        q = 80 if (f.endswith("_n.jpg") or f.startswith("caihua") or f.startswith("pb_")) else 74
        dst = os.path.join(out, name + ".webp")
        Image.open(src).convert("RGB").save(dst, "WEBP", quality=q, method=6)
        s0, s1 = os.path.getsize(src), os.path.getsize(dst)
        if s1 >= s0: os.remove(dst); continue          # keep the jpg when WebP is not smaller
        man[f"{d}/{f}"] = [f"tex-web/{name}.webp", s0, s1]
json.dump(man, open(os.path.join(out, "manifest.json"), "w"), ensure_ascii=False, indent=0)
print(len(man), "files", sum(v[1] for v in man.values()) // 1024, "KB ->", sum(v[2] for v in man.values()) // 1024, "KB")

# inject the manifest and the startup list (images requested before the first area build, measured by tools/loadprobe) into js/bload.js
import re
st = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "startup.json")))
bp = os.path.join(root, "js", "bload.js"); b = open(bp, encoding="utf-8").read()
b = re.sub(r"/\*MANIFEST\*/.*?/\*END\*/", "/*MANIFEST*/ const MAN = " + json.dumps(man, ensure_ascii=False, separators=(",", ":")) + "; /*END*/", b, count=1, flags=re.S)
b = re.sub(r"/\*STARTUP\*/.*?/\*END\*/", "/*STARTUP*/ const STARTUP = " + json.dumps(st, separators=(",", ":")) + "; /*END*/", b, count=1, flags=re.S)
mods = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules.json")))
b = re.sub(r"/\*MODULES\*/.*?/\*END\*/", "/*MODULES*/ const MODULES = " + json.dumps(mods, separators=(",", ":")) + "; /*END*/", b, count=1, flags=re.S)
open(bp, "w", encoding="utf-8").write(b)
print("bload.js manifest", len(man), "startup", len(st))
