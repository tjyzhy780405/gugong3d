# montage: python3 mont.py OUT crop(x0,y0,x1,y1) files...
import sys
from PIL import Image
out=sys.argv[1]; c=tuple(map(int,sys.argv[2].split(','))); fs=sys.argv[3:]
ims=[Image.open(f).crop(c) for f in fs]
S=Image.new('RGB',(sum(i.width for i in ims),ims[0].height)); x=0
for i in ims: S.paste(i,(x,0)); x+=i.width
S.save(out, quality=85)
