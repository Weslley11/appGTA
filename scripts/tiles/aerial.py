# The aerial base: LeonidaPedia's top-down render of GTA VI (https://leonidapedia.wiki/downloads/maps),
# re-cut into the app's tile grid and pushed to the repo's "aereo" branch (not GitHub Pages: ~100 MB).
#   1. fetch their 512 px tiles at zoom 7 (0.375 m/px) into SRC:
#        https://leonidapedia.wiki/media/map-aerial/tiles512/7/{col}/{row}.webp?v=2   (cols 16-111, rows 10-117)
#   2. python3 aerial.py    -> OUT/<level>/<level>,<y>,<x>.webp, levels 5 (64 px a unit) down to 0
#   3. commit OUT as aereo/ on the "aereo" branch and pin src/basemap.ts AERIAL_URL to that commit.
# Their frame: game metres x from -14336 east, y from 13312 south; 1 map unit = 32 m, centred on 512
# (fitted on 205 shops and businesses found in both, median error 0.2 units).
import os, sys, numpy as np
from PIL import Image
SRC='/tmp/dl/aerial/z7'; OUT='/tmp/dl/aerial/out'
S=85.3333333  # source px per unit
def srcpx(u): return ((u-512)*32+14336)/0.375  # x
def srcpy(v): return ((v-512)*32+13312)/0.375  # y (rows from the top)
BG=(13,34,48)
cache={}
def tile(c,r):
  k=(c,r)
  if k not in cache:
    f=f'{SRC}/{c}_{r}.webp'
    try: cache[k]=Image.open(f).convert('RGB')
    except Exception: cache[k]=None
  return cache[k]
os.makedirs(f'{OUT}/5',exist_ok=True)
U0,U1,V0,V1=160,832,160,800
for ty in range(V0//8,V1//8):
  if len(cache)>400: cache.clear()
  v0=ty*8; y0=srcpy(v0); y1=srcpy(v0+8)
  for tx in range(U0//8,U1//8):
    u0=tx*8; x0=srcpx(u0); x1=srcpx(u0+8)
    c0,c1=int(x0//512),int((x1-1e-6)//512); r0,r1=int(y0//512),int((y1-1e-6)//512)
    W=(c1-c0+1)*512; H=(r1-r0+1)*512
    m=Image.new('RGB',(W,H),BG); any_=False
    for c in range(c0,c1+1):
      for r in range(r0,r1+1):
        t=tile(c,r)
        if t is not None: m.paste(t,((c-c0)*512,(r-r0)*512)); any_=True
    ox,oy=c0*512,r0*512
    out=m.resize((512,512),Image.LANCZOS,box=(x0-ox,y0-oy,x1-ox,y1-oy))
    out.save(f'{OUT}/5/5,{ty},{tx}.webp',quality=72,method=4)
  print(ty,flush=True)

# Levels 4..0: each tile is its four children, halved.
for f in range(4,-1,-1):
    os.makedirs(f'{OUT}/{f}',exist_ok=True); s=256/2**f
    for ty in range(int(160//s), int(-(-800//s))):
      for tx in range(int(160//s), int(-(-832//s))):
        m=Image.new('RGB',(1024,1024),BG)
        for dy in (0,1):
          for dx in (0,1):
            p=f'{OUT}/{f+1}/{f+1},{2*ty+dy},{2*tx+dx}.webp'
            if os.path.exists(p): m.paste(Image.open(p).convert('RGB'),(dx*512,dy*512))
        m.resize((512,512),Image.LANCZOS).save(f'{OUT}/{f}/{f},{ty},{tx}.webp',quality=75,method=4)
    print(f, len(os.listdir(f'{OUT}/{f}')),flush=True)
