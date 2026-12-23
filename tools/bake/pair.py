# side-by-side before / after with captions: python3 pair.py OUT "标题" before.jpg after.jpg ["左注" "右注"]
import sys
from PIL import Image, ImageDraw, ImageFont
out, title, a, b = sys.argv[1:5]
la = sys.argv[5] if len(sys.argv) > 5 else "改前 8193461"
lb = sys.argv[6] if len(sys.argv) > 6 else "改后 B-hark2-bake"
A, B = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
W, H = A.width + B.width + 8, max(A.height, B.height) + 44
S = Image.new("RGB", (W, H), (24, 20, 18))
S.paste(A, (0, 44)); S.paste(B, (A.width + 8, 44))
f = ImageFont.truetype("/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc", 20)
d = ImageDraw.Draw(S)
d.text((10, 10), f"{title} · {la}", font=f, fill=(240, 228, 205))
d.text((A.width + 18, 10), f"{title} · {lb}", font=f, fill=(240, 228, 205))
S.save(out, quality=86)
