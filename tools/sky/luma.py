#!/usr/bin/env python3
# mean luma (Rec.601, 0…255) of screenshots, UI excluded: "scene" = rows 90…610 without the minimap (x ≥ 815, y < 225) and the caption
# box area (y 505…560, x 240…760); "ground" = rows 440…610 (plaza / path / people). usage: luma.py img...
import sys
from PIL import Image
import numpy as np
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert("L"), dtype=float); h, w = a.shape; m = np.zeros_like(a, bool); m[90:610, :] = True
    m[:225, 815:] = False; m[505:560, 240:760] = False
    g = a[440:610, :]; print(f"{f.split('/')[-1]:48s} scene {a[m].mean():6.1f}  ground {g.mean():6.1f}  p10 {np.percentile(a[m],10):5.1f}")
