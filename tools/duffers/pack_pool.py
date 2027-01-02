"""Packs the pool shot for the page: one table picture, a few sheets of ball cut-outs with soft edges, and where each one goes. python pack_pool.py wide|tall"""
import cv2, numpy as np, json, sys
K={'wide':('w','w'),'tall':('t','t')}[sys.argv[1]]; S='/tmp/work/od/v2/'+K[0]+'/'; D='/home/claude/riverbend-web-co/demo/ole-duffers-pub/r/'; SH=2048
def grade(im):      # a little glow round the lamp reflections, same on the table and the cut-outs
    return im
P=json.load(open(S+'path.json')); W,H,cw,ch,n=P['w'],P['h'],P['cw'],P['ch'],P['n']; pl=cv2.imread(S+'plate.png').astype(np.float32)
fr=[]; off=[]
for i in range(n):
    im=cv2.imread(S+f'{i:04d}.png').astype(np.float32); x,y=P['box'][i]; hh,ww=im.shape[:2]; best=None
    for dy in (-1,0,1):        # Blender may round the cut-out by a pixel: line it up with the table picture
        for dx in (-1,0,1):
            if x+dx<0 or y+dy<0 or x+dx+ww>W or y+dy+hh>H: continue
            e=np.median(np.abs(im-pl[y+dy:y+dy+hh,x+dx:x+dx+ww])) + np.abs(im-pl[y+dy:y+dy+hh,x+dx:x+dx+ww])[:14].mean()
            if best is None or e<best[0]: best=(e,dx,dy)
    x+=best[1]; y+=best[2]; off.append(best[1:]); bg=pl[y:y+hh,x:x+ww]
    d=cv2.GaussianBlur(np.abs(im-bg).max(2),(0,0),2.2); m=(d>5.5).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); k,lab,st,_=cv2.connectedComponentsWithStats(m); ys,xs=np.where((lab>0)&np.isin(lab,[j for j in range(1,k) if st[j,4]>250]))
    if len(xs)<30: fr.append(None); continue
    a,b,c,e=max(0,xs.min()-14),min(ww,xs.max()+15),max(0,ys.min()-14),min(hh,ys.max()+15); h,w=e-c,b-a
    gx=np.minimum(np.arange(w)+1,w-np.arange(w)); gy=np.minimum(np.arange(h)+1,h-np.arange(h)); al=np.clip(np.minimum(gx[None],gy[:,None])/12,0,1); al=al*al*(3-2*al)
    fr.append((np.dstack([im[c:e,a:b],al*255]),x+a,y+c,w,h))
while fr and fr[-1] is None: fr.pop()
sheets=[]; X=Y=R=0; cur=np.zeros((SH,SH,4),np.float32); used=0; out=[]
for f in fr:
    if f is None: out.append(None); continue
    im,px,py,w,h=f
    if X+w>SH: X=0; Y+=R+2; R=0
    if Y+h>SH: sheets.append(cur[:used]); cur=np.zeros((SH,SH,4),np.float32); X=Y=R=used=0
    cur[Y:Y+h,X:X+w]=im; out.append([int(q) for q in (len(sheets),X,Y,w,h,px,py)]); X+=w+2; R=max(R,h); used=max(used,Y+h)
sheets.append(cur[:used])
t=K[1]; cv2.imwrite(D+t+'.webp',pl.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
for i,s in enumerate(sheets): cv2.imwrite(D+f'{t}{i}.webp',np.clip(s,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80])
json.dump({'w':W,'h':H,'fps':P['fps'],'s':[[s.shape[1],s.shape[0]] for s in sheets],'hole':[P['box'][-1][0]+cw/2,P['box'][-1][1]+ch/2],'f':out},open(D+t+'.json','w'),separators=(',',':'))
print(sys.argv[1],len(out),'frames',[s.shape for s in sheets])
from collections import Counter; print('pixel offsets',Counter(off))
