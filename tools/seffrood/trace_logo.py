"""Trace the ORIGINAL logo (img/logo.png) into vector contours for the 3D hero.
No redrawing: contours come straight from the logo's own alpha/colour pixels.
Writes demo/seffroods-show-pigs/img/logo-shapes.json (pig = pink parts, text = white parts)."""
import cv2, json, numpy as np
from PIL import Image
D='demo/seffroods-show-pigs/img/'
im=np.array(Image.open(D+'logo.png').convert('RGBA'))
H,W=im.shape[:2]
a=im[...,3]>40
r,g,b=[im[...,i].astype(int) for i in range(3)]
pink=a&(r>180)&(b>90)&(g<130)
white=a&~pink
def trace(mask,eps):
    m=(mask*255).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    cs,hier=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    out=[]
    for i,c in enumerate(cs):
        if cv2.contourArea(c)<14: continue
        p=cv2.approxPolyDP(c,eps,True)[:,0,:]
        if len(p)<3: continue
        out.append({'hole':bool(hier[0][i][3]>=0),'pts':[[int(x),int(y)] for x,y in p]})
    return out
res={'w':W,'h':H,'pig':trace(pink,0.7),'text':trace(white,0.7)}
json.dump(res,open(D+'logo-shapes.json','w'),separators=(',',':'))
print(W,H,len(res['pig']),len(res['text']),sum(len(c['pts']) for c in res['pig']+res['text']))
