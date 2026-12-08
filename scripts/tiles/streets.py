# Poster classes (pcls.npy) to smooth polygons in map units, for the vector map.
import numpy as np, cv2, json, sys
cls=np.load('pcls.npy')
CX,CY=-1905.74,-1900.57
def polys(mask, sigma, eps, minarea):
    f=cv2.GaussianBlur(mask.astype(np.float32),(0,0),sigma)
    up=cv2.resize(f,None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR)
    b=(up>0.5).astype(np.uint8)
    cs,hier=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    out=[]
    if hier is None: return out
    hier=hier[0]
    def conv(c):
        ap=cv2.approxPolyDP(c,eps*2,True).reshape(-1,2).astype(float)/2
        return [[round((x+0.25-CX)/12,3),round((y+0.25-CY)/12,3)] for x,y in ap]
    for i,c in enumerate(cs):
        if hier[i][3]!=-1: continue
        if cv2.contourArea(c)<minarea*4: continue
        rings=[conv(c)]
        j=hier[i][2]
        while j!=-1:
            if cv2.contourArea(cs[j])>=minarea*4: rings.append(conv(cs[j]))
            j=hier[j][0]
        rings=[r for r in rings if len(r)>=3]
        if rings: out.append(rings)
    return out
res={}
res['road']=polys(np.isin(cls,(6,)),0.7,0.35,6)
hw=(cls==8).astype(np.uint8)
lab=np.load('plabel.npy')
n,cc,st,_=cv2.connectedComponentsWithStats(hw,connectivity=8)
dt=cv2.distanceTransform(hw,cv2.DIST_L2,3)
from scipy import ndimage
mx=ndimage.maximum(dt,cc,index=np.arange(n))
onlab=np.bincount(cc.ravel(),weights=lab.ravel(),minlength=n)/np.maximum(st[:,4],1)
bad=(mx>6.5)|(onlab>0.3); bad[0]=False
print('highway pieces dropped',int(bad.sum()),'of',n)
hw[bad[cc]]=0
res['highway']=polys(hw>0,0.8,0.35,10)
res['urban']=polys(np.isin(cls,(4,5,6,8,9)),1.5,0.6,60)
res['park']=polys(cls==3,1.2,0.5,40)
for k,v in res.items(): print(k,len(v),sum(len(r) for p in v for r in p))
json.dump(res,open('pvec.json','w'))
