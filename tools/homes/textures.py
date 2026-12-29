#!/usr/bin/env python3
"""Building materials for the home films. Lumber, sheathing and siding grain are cut straight from Owen's two reference photos (ref/),
   flattened so the film can light them itself. Concrete, shingle and stone roughness are generated.   python3 textures.py"""
import os,cv2,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../demo/wausau-homes-preview/img/'
A=cv2.imread(HERE+'/ref/framing.webp').astype(np.float32); B=cv2.imread(HERE+'/ref/siding.webp').astype(np.float32); R=np.random.default_rng(11)
def rect(im,q,w,h): return cv2.warpPerspective(im,cv2.getPerspectiveTransform(np.float32(q),np.float32([(0,0),(w,0),(w,h),(0,h)])),(w,h),flags=cv2.INTER_CUBIC)
def flat(i,s):  # remove the photo's own light and shade, keep grain and knots
    g=cv2.copyMakeBorder(i,60,60,60,60,cv2.BORDER_REFLECT); return i/np.maximum(cv2.GaussianBlur(g,(0,0),s)[60:-60,60:-60],8)
def save(n,i,q=88): cv2.imwrite(OUT+n,np.clip(i,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,i.shape,os.path.getsize(OUT+n)//1024,'KB')
# ---- lumber: 14 different boards, 960 x 40
src=[]
bm=rect(A,[(760,275),(1660,62),(1660,262),(760,420)],900,170)
src+=[bm[3:61],bm[57:115],bm[110:168],bm[30:88]]
for q,w,h,a in(([(935,440),(935,930),(850,930),(850,440)],490,85,240),([(118,455),(92,930),(40,930),(44,455)],480,70,20),([(228,425),(208,930),(135,930),(160,425)],500,70,20),([(355,385),(345,930),(318,930),(330,385)],540,40,20),
  ([(428,370),(412,930),(385,930),(396,370)],560,36,20),([(508,355),(497,930),(442,930),(452,355)],570,60,335),([(660,325),(652,930),(578,930),(588,325)],600,76,375)): src.append(rect(A,q,w,h)[3:-3,a:-6])
src.append(rect(B,[(972,60),(972,550),(925,550),(925,30)],500,46)[8:-3,6:-6])
src=[flat(cv2.resize(s,(int(s.shape[1]*40/s.shape[0]),40),interpolation=cv2.INTER_AREA),26) for s in src]
tone=[(214,176,124),(222,189,142),(203,163,111),(228,198,152),(209,169,119),(197,155,103),(219,183,133),(212,178,132),(224,187,136),(200,160,112),(216,180,126),(206,171,125),(226,194,147),(211,166,113)]
W=[]
for n,t in enumerate(tone):
    row=np.zeros((40,960,3),np.float32); wt=np.zeros((1,960,1),np.float32); x=-30; last=-1
    while x<960:
        k=int(R.integers(len(src)))
        while k==last: k=int(R.integers(len(src)))
        last=k; s=src[k]
        if R.random()<.5: s=s[::-1]
        if R.random()<.5: s=s[:,::-1]
        L=min(s.shape[1],int(R.integers(180,420))); o=int(R.integers(0,s.shape[1]-L+1)); s=s[:,o:o+L]
        f=np.clip(np.minimum(np.arange(L)+1,L-np.arange(L))/34.,0,1)[None,:,None]
        a,b=max(0,x),min(960,x+L); row[:,a:b]+=s[:,a-x:b-x]*f[:,a-x:b-x]; wt[:,a:b]+=f[:,a-x:b-x]; x+=L-34
    row=1+(row/np.maximum(wt,.01)-1)*1.45                       # the boards are seen small, so grain is lifted a little
    W.append(row*np.array(t[::-1],np.float32)*(1+.035*np.sin(np.linspace(0,9,960)+n))[None,:,None])
save('mat_wood.webp',np.concatenate(W,0),86)
# ---- OSB: patches from the photo joined along overlaps
P=[flat(rect(B,[(832,20),(912,30),(912,195),(832,190)],150,310),30),flat(rect(B,[(832,212),(912,218),(912,400),(832,390)],150,330),30),flat(rect(B,[(985,40),(1040,60),(1040,250),(985,250)],100,340),30),flat(rect(B,[(652,4),(742,4),(742,138),(652,112)],165,230),30)]
N=512;b=76;o=24;os_=np.ones((N+b,N+b,3),np.float32)
for y in range(0,N,b-o):
    for x in range(0,N,b-o):
        best=None
        for _ in range(70):
            p=P[int(R.integers(len(P)))]; i,j=int(R.integers(p.shape[0]-b)),int(R.integers(p.shape[1]-b)); c=p[i:i+b,j:j+b]; e=0
            if y: e+=((c[:o]-os_[y:y+o,x:x+b])**2).sum()
            if x: e+=((c[:,:o]-os_[y:y+b,x:x+o])**2).sum()
            if best is None or e<best[0]: best=(e,c)
        m=np.ones((b,b),np.float32); r=np.linspace(0,1,o)
        if y: m[:o]*=r[:,None]
        if x: m[:,:o]*=r[None]
        os_[y:y+b,x:x+b]=os_[y:y+b,x:x+b]*(1-m[...,None])+best[1]*m[...,None]
os_=flat(os_,16); os_=1+(os_/os_.mean((0,1))-1)*1.0
save('mat_osb.webp',os_[:N,:N]*np.array((104,152,197),np.float32),84)
# ---- detail maps, neutral grey, laid over the photo pieces so they stay sharp up close
g=flat(rect(B,[(436,250),(552,250),(552,520),(436,520)],150,330),16).mean(2)[4:324,6:134]; g=np.concatenate([g,g[::-1,::-1],g[:,::-1],g[::-1]],1)
g=cv2.resize(g,(512,320)); g=np.concatenate([g,g[::-1]],0)[:512]; lap=128+(g-1)*620
def wb(i,sx,sy=0):  # blur that wraps, so the tile repeats without a seam
    p=np.pad(i,128,mode='wrap'); return cv2.GaussianBlur(p,(0,0),sigmaX=sx,sigmaY=sy or sx)[128:-128,128:-128]
def fb(s,k=(1.2,3,8)): return sum(wb(R.normal(0,1,(s,s)).astype(np.float32),v)*v for v in k)
rough=fb(512,(.8,1.8,5,12)); rough=128+rough/rough.std()*30
shg=fb(512,(.6,1.1)); shg=128+shg/shg.std()*34; yy=np.arange(512)
for r in range(0,512,32):          # courses of tabs, every tab its own shade
    x=-int(R.integers(0,60))
    while x<512:
        w=int(R.integers(34,74)); a,c=max(0,x),min(512,x+w); shg[r:r+32,a:c]+=R.normal(0,17); shg[r:r+29,max(0,c-2):c]-=38; x+=w
    shg[r+28:r+32]-=52; shg[r:r+3]+=16
met=wb(R.normal(0,1,(512,512)).astype(np.float32),.8,26); met=128+met/met.std()*9
save('mat_detail.webp',np.concatenate([np.concatenate([lap,rough],1),np.concatenate([shg,met],1)],0),84)
# ---- concrete: cloudy tone, fine sand, a few air pockets
c=fb(512,(18,40)); f=R.normal(0,1,(512,512)); h=cv2.GaussianBlur((R.random((512,512))>.9985).astype(np.float32),(0,0),1.1)*5
con=(1+c/c.std()*.035+f*.026+fb(512,(1.4,))*.02-h*.30)[...,None]*np.array((182,189,193),np.float32); save('mat_conc.webp',con,84)
