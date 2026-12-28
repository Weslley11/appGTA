# Building footprints from the poster (run in this folder after pcls.py): blue-grey pixels
# traced to polygons in map units. "dark" is the share in the darker blue, which the game map uses
# for buildings you can go into. Writes buildings.json; convert it to ../../public/data/buildings.json.
import numpy as np, cv2, json
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
P=np.asarray(Image.open('poster.png')).astype(np.int16)
R,G,B=P[...,0],P[...,1],P[...,2]
lum=(R+G+B)/3
cls=np.load('pcls.npy')
blue=(B-R>22)&(B-R<70)&(R>110)&(lum>140)&(lum<205)&(G<B)
# Not masked by labels: lettering is cream and dark, never this blue, and the buildings around a
# district name are real.
m=(blue&np.isin(cls,(4,5,6))).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
dark=(lum<176)
np.save('bmask.npy',m)
n,cc,st,_=cv2.connectedComponentsWithStats(m,connectivity=4)
CX,CY=-1905.74,-1900.57
feats=[]
dk=np.bincount(cc.ravel(),weights=(dark&(m>0)).ravel(),minlength=n)
for i in range(1,n):
    x,y,w,h,a=st[i]
    if a<6: continue  # 6 poster pixels: a small house
    sub=(cc[y:y+h,x:x+w]==i).astype(np.uint8)
    cs,hier=cv2.findContours(sub,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
    rings=[]
    for j,c in enumerate(cs):
        if hier[0][j][3]!=-1: continue
        ap=cv2.approxPolyDP(c,0.9,True).reshape(-1,2).astype(float)
        if len(ap)<3: continue
        pts=((ap+[x,y]+0.5)-[CX,CY])/12
        rings.append([[round(a,3),round(b,3)] for a,b in pts])
    if rings:
        feats.append({'rings':rings,'dark':round(float(dk[i]/a),2),'area':int(a)})
json.dump(feats,open('buildings.json','w'))
print(len(feats), sum(f['dark']>0.5 for f in feats))
# debug
x0,y0,x1,y1=4300,3500,5100,4300
img=np.asarray(Image.open('poster.png'))[y0:y1,x0:x1].copy()
for f in feats:
  for r in f['rings']:
    px=np.array(r)*12+[CX-x0,CY-y0]
    if px[:,0].max()<0 or px[:,0].min()>800 or px[:,1].max()<0 or px[:,1].min()>800: continue
    cv2.polylines(img,[np.round(px).astype(np.int32)],True,(255,0,0) if f['dark']>0.5 else (0,200,0),1)
Image.fromarray(img).save('dbg2.png')
