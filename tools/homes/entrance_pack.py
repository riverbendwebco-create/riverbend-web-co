"""Cuts the finished entrance pictures to the three sizes the page uses and writes the scene file.
python3 entrance_pack.py RENDER_DIR HOME...     p = upright phones, l = wide screens, t = tablets and everything between"""
import sys,os,json,cv2,numpy as np
from PIL import Image
D=sys.argv[1]; H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/wausau-homes-preview/')
CUT=dict(p=(.395,.60,1690/1.2),l=(.7265,.49,None),t=(.7265,.60,1900/1.453)) # half width seen, half height seen, most pixels per unit
LIFT=dict(farm=.22,ranch=.24,craft=.18,family=.16,chalet=.12,modern=.14)
def finish(im,n,h):
    A=np.asarray(im).copy(); a=A[:,:,3]
    if n in('dl','dr') or n[0]=='w' and h in('craft','family'): # the clear glass: take the grain out of how see-through it is, keep every edge of the wood
        m=cv2.medianBlur(a,15); m=cv2.bilateralFilter(m,11,30,9); g=(cv2.morphologyEx((a>246).astype('uint8'),cv2.MORPH_OPEN,np.ones((9,9),'uint8'))==0)&(m<225)&(m>12); c=cv2.GaussianBlur(cv2.medianBlur(A[:,:,:3],15),(0,0),4); g=cv2.erode(g.astype('uint8'),np.ones((3,3),'uint8')).astype(bool); A[g,3]=m[g]; A[g,:3]=c[g]
    if n[0] not in 'rn': # outdoors: lift to the brightness of the finished photo without washing out the lights
        x=np.arange(256)/255.; k=1+LIFT[h]; y=1-(1-x)**k; y=y*(1-.18*LIFT[h])+x*.18*LIFT[h]; A[:,:,:3]=np.round(y*255).astype('uint8')[A[:,:,:3]]
    return Image.fromarray(A)
for h in sys.argv[2:]:
    J=json.load(open(f'{D}/{h}.json')); o=f'{H}img/in/{h}/'; os.makedirs(o,exist_ok=True); tot=dict(p=0,l=0,t=0); out={}
    for n,s in J['shots'].items():
        if not os.path.exists(f'{D}/{h}_{n}.png'): print('missing',h,n); continue
        im=finish(Image.open(f'{D}/{h}_{n}.png').convert('RGBA'),n,h); w,hh=im.size; x0,x1,z0,z1=s['w']; e=dict(k=s['l'],at=s['p']); A=np.asarray(im)[:,:,3]; leaf=n in('dl','dr')
        for c,(tx,tz,ppu) in CUT.items():
            if n[0] not in 'wr': tx,tz=.7265,.60 # free standing things keep their full outline
            if n=='w4': tz=.60
            if leaf: a,b,q,r=0,w,0,hh
            else:
                a=round((max(x0,-tx)-x0)/(x1-x0)*w); b=round((min(x1,tx)-x0)/(x1-x0)*w); q=round((z1-min(z1,tz))/(z1-z0)*hh); r=round((z1-max(z0,-tz))/(z1-z0)*hh)
                if n[0]!='w' and n[0]!='r':
                    m=A[q:r,a:b]>6; ys,xs=np.where(m.any(1))[0],np.where(m.any(0))[0]
                    if len(ys)<8 or len(xs)<8: continue
                    p=14; a,b,q,r=max(a,a+xs[0]-p),min(b,a+xs[-1]+p),max(q,q+ys[0]-p),min(r,q+ys[-1]+p)
            g=im.crop((a,q,b,r)); d=w/(x1-x0); k=1 if not ppu else min(1,(1250/hh if c=='p' else 1650/hh) if leaf else ppu/d)
            if k<.985: g=g.resize((max(8,round(g.width*k)),max(8,round(g.height*k))),Image.LANCZOS)
            f=f'{o}{n}_{c}.webp'; g.save(f,'WEBP',quality=91 if n[0] in 'wrd' else 86,alpha_quality=94,method=5); tot[c]+=os.path.getsize(f); e[c]=[round(v,5) for v in (x0+a/w*(x1-x0),x0+b/w*(x1-x0),z1-r/hh*(z1-z0),z1-q/hh*(z1-z0))]
        out[n]=e
    J['shots']=out; json.dump(J,open(f'{H}data/in_{h}.json','w'),separators=(',',':')); print(h,{k:round(v/1e6,2) for k,v in tot.items()},'MB')
