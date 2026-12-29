#!/usr/bin/env python3
"""Empty lots for the two homes the image tool has not cleared yet, assembled from each photo's own sky, trees and grass.
   Replace lots/family_lot.webp and lots/chalet_lot.webp with real edits when image time is available, then rerun build.py."""
import cv2,numpy as np,os
H=os.path.dirname(os.path.abspath(__file__)); O=H+'/../../demo/wausau-homes-preview/img/'; W,Hh=1672,941; rng=np.random.default_rng(8)
def noise(sx,sy): n=cv2.GaussianBlur(rng.normal(0,1,(Hh,W)).astype(np.float32),(0,0),sigmaX=sx,sigmaY=sy); return n/n.std()
def soft(m,s): return cv2.GaussianBlur(m.astype(np.float32),(0,0),s)[...,None]
def poly(p): m=np.zeros((Hh,W),np.float32); cv2.fillPoly(m,[np.array(p,np.int32)],1); return m
def lawn(img,y0,src,tint=None):
    """grass from the near lawn, squeezed with distance so blades get finer toward the back"""
    s=img[src[0]:src[1],src[2]:src[3]].astype(np.float32); s=np.concatenate([s,s[:,::-1]],1); s=np.concatenate([s,s],1)[:,:W]; s=np.concatenate([s,s[::-1]],0); hp=s-cv2.GaussianBlur(s,(0,0),11); out=np.zeros((Hh,W,3),np.float32); n=len(hp)
    for y in range(y0,Hh):
        k=(y-y0+14)/(Hh-y0); out[y]=hp[int((y*1.7)%n)]*min(1,.25+k)
    return out
# ---- chalet: its own woods carried across, then the slope
d=cv2.imread(O+'chalet_done.webp').astype(np.float32); sc=d.copy()
A=d[60:640,20:330]; B=d[95:560,1432:1668]
def patch(src,x,yb,w,flip):
    global sc
    h=int(src.shape[0]*w/src.shape[1]); I=cv2.resize(src[:,::-1] if flip else src,(w,h)); m=np.zeros((h,w),np.float32); m[34:h-2,36:w-36]=1; m=cv2.GaussianBlur(m,(0,0),15)[...,None]
    x0,x1=max(0,x),min(W,x+w); y0=yb-h; a=max(0,-y0); sc[y0+a:yb,x0:x1]=sc[y0+a:yb,x0:x1]*(1-m[a:,x0-x:x1-x])+I[a:,x0-x:x1-x]*m[a:,x0-x:x1-x]
E=soft(poly([(270,420),(360,300),(740,300),(985,165),(1200,300),(1330,290),(1425,430),(1440,620),(1672,770),(1672,850),(1000,860),(400,820),(90,805),(90,770),(290,640),(330,560)]),9)
skyrow=d[150:200,560:800].mean((0,1)); sc[150:640,300:1420]=sc[150:640,300:1420]*0+np.array([72,92,84])
for i,(s,x,yb,w,f) in enumerate([(A,240,628,330,1),(B,470,634,300,0),(A,690,632,330,0),(B,930,636,300,1),(A,1130,634,300,1),(A,400,644,270,0),(B,610,646,250,1),(A,800,646,280,1),(B,1040,646,260,0),(A,1220,640,230,0)]): patch(s,x,yb,w,f)
back=soft(poly([(0,0),(W,0),(W,330),(0,330)]),2)
gy=np.arange(Hh)[:,None,None]; near=d[840:880].mean((0,1)); mid=d[640:670,20:200].mean((0,1)); k=np.clip((gy-600)/190,0,1); gr=np.repeat(mid*(1-k)+near*k,W,1)*(1+.05*noise(120,6)[...,None])
hill=np.array([632-10*np.sin(i/W*3.1)+4*np.sin(i/90) for i in range(W)]); yy=np.arange(Hh)[:,None]; lm=np.clip((yy-hill[None,:])/5,0,1).astype(np.float32)[...,None]
sc=sc*(1-lm)+(gr+lawn(d,620,(830,930,100,1050))*.95)*lm; sh=np.exp(-((yy-hill[None,:]-4)/13.)**2)[...,None]; sc*=1-.42*sh
out=d*(1-E)+sc*E; cv2.imwrite(H+'/lots/chalet_lot.webp',np.clip(out,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,94])
# ---- two-story: sky, a neighbourhood tree line, lawn
d=cv2.imread(O+'family_done.webp').astype(np.float32); out=d.copy()
rl=np.zeros((Hh,3),np.float32); a0=d[20:90,330:450].mean((0,1)); a1=d[215:235,205:238].mean((0,1)); a2=d[395:425,190:235].mean((0,1))
for y in range(Hh): rl[y]=a0 if y<60 else a0+(a1-a0)*(y-60)/165 if y<225 else a1+(a2-a1)*min(1,(y-225)/185)
rowsL=rl; rowsR=cv2.GaussianBlur(d[:,1612:1668].mean(1),(1,0),sigmaX=0.1,sigmaY=14); x=np.linspace(0,1,W)[None,:,None]
rowsL=rowsL.reshape(Hh,1,3)[:,0]; rowsR=rowsR.reshape(Hh,-1,3)[:,0]; sky=rowsL[:,None]*(1-x)+rowsR[:,None]*x; hz=430; sky[hz-60:]=sky[hz-60]
cl=np.clip(noise(120,16)*.55+noise(48,7)*.35,-.6,1.6)[...,None]; sky=sky+(np.array([238,236,236])-sky)*np.clip(cl*.34,0,.6)+rng.normal(0,1.1,(Hh,W,1))
top=soft(poly([(0,0),(W,0),(W,62),(0,48)]),13); sky=sky*(1-top)+d*top
f=cv2.resize(cv2.imread(H+'/lots/farm_lot.webp'),(W,Hh)).astype(np.float32); band=f[395:520,760:1672]; band=cv2.resize(band,(W+80,170))[:,:W]
c=cv2.resize(cv2.imread(H+'/lots/craft_lot.webp'),(W,Hh)).astype(np.float32); trees=c[330:560,300:1300]
g=trees.mean(2); mk=((trees[...,1]>trees[...,0]*1.03)|(g<118)).astype(np.float32)
scene=sky.copy(); base=572
def stamp(im,m,x,yb,w,shade,al=1):
    h=int(im.shape[0]*w/im.shape[1]); I=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA); M=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA)
    x0,x1=max(0,x),min(W,x+w); y0=yb-h; I=I[:,x0-x:x1-x]*shade; M=(M[:,x0-x:x1-x]*al)[...,None]; scene[y0:yb,x0:x1]=scene[y0:yb,x0:x1]*(1-M)+I*M
# tree line: real trees from the craftsman street and the chalet woods, set back at three depths
cr=cv2.resize(cv2.imread(H+'/lots/craft_lot.webp'),(W,Hh)).astype(np.float32); ch=cv2.imread(O+'chalet_done.webp').astype(np.float32)
def cut(im,feather=16):
    b,g,r=im[...,0],im[...,1],im[...,2]; sk=((b>g*.985)&(b>135))|((b>188)&(g>188)); m=1-cv2.GaussianBlur(sk.astype(np.float32),(0,0),.9); e=np.zeros(m.shape,np.float32); e[2:, feather:-feather]=1; return m*cv2.GaussianBlur(e,(0,0),feather/2.2)
wood=cv2.imread(H+'/lots/chalet_lot.webp').astype(np.float32); green=np.array([.98,1.22,1.02],np.float32)
def row(x0,x1,x,yb,w,sh,flip=0): t=wood[30:618,x0:x1]; t=t[:,::-1] if flip else t; stamp(t,cut(t,60),x,yb,w,sh)
for x0,x1,x,w,fl in [(560,1400,-40,350,0),(620,1390,230,320,1),(570,1330,480,330,0),(640,1400,740,325,1),(560,1300,990,330,0),(600,1400,1250,345,1),(560,1340,1500,330,0)]: row(x0,x1,x,574,w,green*1.04,fl)
for x0,x1,x,w,fl in [(640,1380,-60,250,1),(560,1240,130,235,0),(700,1400,320,245,1),(600,1300,520,240,0),(560,1260,720,235,1),(690,1390,910,250,0),(580,1280,1110,240,1),(640,1340,1300,240,0),(560,1300,1490,250,1)]: row(x0,x1,x,583,w,green*1.2,fl)
gy=np.arange(Hh)[:,None,None]; cfar=np.array([70,128,118],np.float32); cnear=cv2.GaussianBlur(d[735:760,300:1100].mean((0,1),keepdims=True),(1,1),0); k=np.clip((gy-576)/170,0,1); gr=cfar*(1-k)+cnear*k; gr=np.repeat(gr,W,1)*(1+.05*noise(150,5)[...,None])
lm=np.zeros((Hh,W),np.float32); lm[577:]=1; lm=cv2.GaussianBlur(lm,(0,0),1.4)[...,None]; scene=scene*(1-lm)+(gr+lawn(d,576,(735,800,300,960))*.9)*lm
sh=np.zeros((Hh,W),np.float32); sh[577:592]=1; scene*=1-.34*soft(sh,5)
E=soft(poly([(205,84),(490,66),(890,124),(1250,160),(1400,360),(1672,430),(1672,842),(1180,845),(1000,700),(120,745),(60,690),(40,560),(205,470)]),20)
E[840:]=0; out=d*(1-E)+scene*E
rm=soft(poly([(1130,655),(1672,655),(1672,820),(1600,836),(1180,740)]),7); far=gr+lawn(d,576,(735,800,300,960)); out=out*(1-rm)+far*rm
out[838:]=d[838:]; cv2.imwrite(H+'/lots/family_lot.webp',np.clip(out,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,94])
a=cv2.imread(H+'/lots/family_lot.webp'); b=cv2.imread(H+'/lots/chalet_lot.webp'); cv2.imwrite('/tmp/work/hl.png',np.vstack([cv2.resize(a,(1300,732)),cv2.resize(b,(1300,732))]))
