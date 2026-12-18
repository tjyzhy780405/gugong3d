# 拼接 bake.py 的分块（颜色 + 高度），并做黄昏调色（提亮中间调、偏暖、略增饱和与对比）→ assets/hark1_map.jpg / assets/hark1_height.png
import json, sys
from PIL import Image, ImageEnhance
import numpy as np
d = sys.argv[1]; m = json.load(open(f"{d}/meta.json")); P = m["PPM"]
W, H = round((m["X1"] - m["X0"]) * P), round((m["Z1"] - m["Z0"]) * P)
C = Image.new("RGB", (W, H)); Hm = Image.new("L", (W, H))
for (x0, z0, x1, z1) in m["tiles"]:
    k = f"{int(x0)}_{int(z0)}"; ox, oy = round((x0 - m["X0"]) * P), round((z0 - m["Z0"]) * P)
    C.paste(Image.open(f"{d}/c_{k}.png").convert("RGB"), (ox, oy)); Hm.paste(Image.open(f"{d}/h_{k}.png").convert("L"), (ox, oy))
Hm.save(f"{d}/height.png", optimize=True)
a = np.asarray(C).astype(np.float32) / 255; a = a ** 0.85; a *= np.array([1.12, 1.03, 0.88])
im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); im = ImageEnhance.Color(im).enhance(1.2); im = ImageEnhance.Contrast(im).enhance(1.08)
im.save(f"{d}/map.jpg", quality=80, optimize=True, progressive=True)
