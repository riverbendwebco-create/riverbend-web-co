"""Wet mud, made from numbers: strips that repeat sideways, for the seams between sections. python3 mud.py OUTDIR"""
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as D
O=sys.argv[1]; R=np.random.default_rng(7)
def fbm(h,w,s,o=6,pers=.55):
    out=np.zeros((h,w)); a=1; t=0
    for k in range(o):
        n=R.standard_normal((h,w)); f=np.fft.rfft2(n); fy=np.fft.fftfreq(h)[:,None]*s/(2**k); fx=np.fft.rfftfreq(w)[None]*s/(2**k); f*=np.exp(-(fx**2+fy**2)*18); q=np.fft.irfft2(f,(h,w)); q/=q.std(); out+=q*a; t+=a*a; a*=pers
    return out/t**.5
def drops(H,W,mask,n,lo,hi,y0,y1,stretch=1.6):
    """clods thrown up from the edge"""
    for _ in range(n):
        r=lo+(hi-lo)*R.random()**3; y=y0+(y1-y0)*R.random()**.6; x=R.random()*W; an=R.normal(0,.5); L=int(r*3+4); yy,xx=np.mgrid[-L:L+1,-L:L+1]; u=xx*np.cos(an)+yy*np.sin(an); v=-xx*np.sin(an)+yy*np.cos(an); e=np.sqrt((u*1.25)**2+(v/stretch)**2)+np.sin(np.arctan2(v,u)*3+R.random()*6)*r*.13; b=np.clip((r-e)*1.0,0,1)
        Y=np.arange(int(y)-L,int(y)+L+1); X=np.arange(int(x)-L,int(x)+L+1)%W; ok=(Y>=0)&(Y<H); mask[np.ix_(Y[ok],X)]=np.maximum(mask[np.ix_(Y[ok],X)],b[ok])
def shade(mask,h,tone=1.,wet=1.):
    d=D(mask>.5); body=1-np.exp(-d/7.); z=body*13+h*3.4*np.clip(d/10,0,1); z=G(z,.7,mode=('nearest','wrap')); gy,gx=np.gradient(z); n=np.dstack([-gx,-gy,np.full_like(z,1.5)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    L=np.array([-.35,-.72,.60]); L/=np.linalg.norm(L); H_=L+np.array([0,0,1]); H_/=np.linalg.norm(H_); df=np.clip((n*L).sum(2),0,1)**1.3; sp=np.clip((n*H_).sum(2),0,1)**34; sky=np.clip(n[...,1]*-.5+.5,0,1)
    g=fbm(*z.shape,2.2,3); col=np.array([.040,.0245,.0145])*(1+.22*np.clip(G(h,3,mode='wrap'),-2,2)[...,None])*(1+.10*g[...,None]); wetm=np.clip(.55+.5*fbm(*z.shape,60,3),0,1)
    c=col*(.22+1.55*df[...,None]*np.array([1.,.93,.82])+.42*sky[...,None]*np.array([.75,.88,1.])); c+=sp[...,None]*wetm[...,None]*.60*wet*np.array([.9,.96,1.]); c*=tone; k=np.clip((np.arange(z.shape[0])-z.shape[0]*.62)/(z.shape[0]*.36),0,1)[:,None,None]; k=k*k*(3-2*k); c=c*(1-k)+k*np.array([.0021,.0027,.0037])
    return np.clip(c,0,1)**(1/2.2)
def save(c,a,f,q=84): Image.fromarray((np.dstack([c,a])*255).astype('uint8'),'RGBA').save(O+'/'+f,quality=q,method=6,alpha_quality=88)
W=2048
def strip(H,edge,amp,n,f,hi,tone=1.,flat=0):
    e=fbm(4,W,230,8,.70)[0]*amp+np.maximum(0,fbm(4,W,60,4)[0])**2*amp*.55; y=np.arange(H)[:,None]; m=np.clip((y-(edge-e[None]))+.5,0,1); drops(H,W,m,n,.8,hi,edge*.02,edge*1.02); m=G(m,.6,mode=('nearest','wrap')); h=fbm(H,W,46,7,.6); save(shade(m,h,tone),np.clip(m*1.25-.12,0,1),f); return m
strip(420,250,46,520,'mud-a.webp',15,1.0); strip(300,170,30,300,'mud-b.webp',9,.62)
# loose clods for the opening: twelve wet lumps, no two alike, 112 px each
def clods():
    N=112; H_,W_=N*2,N*6; m=np.zeros((H_,W_))
    for k in range(12):
        cx,cy=(k%6+.5)*N,(k//6+.5)*N; yy,xx=np.mgrid[0:H_,0:W_]; q=np.zeros((H_,W_)); an=R.random()*6.3
        for j in range(6 if k%3 else 4):
            t=(j/5-.5)*1.5; r=(20-abs(t)*13)*R.uniform(.72,1.18); x=cx+np.cos(an)*t*34+R.normal(0,5); y=cy+np.sin(an)*t*34+R.normal(0,5); q+=np.exp(-((xx-x)**2+(yy-y)**2)/(2*(r*.62)**2))
        q+=.16*fbm(H_,W_,18,5,.6)*(q>.08); own=(abs(xx-cx)<N*.48)&(abs(yy-cy)<N*.48); m=np.maximum(m,np.clip((q-.40)*7,0,1)*own)
    h=fbm(H_,W_,16,6,.62); c=shade(m,h*.8,1.); yy=np.arange(H_)[:,None,None]
    d=D(m>.5); body=1-np.exp(-d/11.); z=G(body*26+h*2.6*np.clip(d/8,0,1),.8); gy,gx=np.gradient(z); n=np.dstack([-gx,-gy,np.full_like(z,1.25)]); n/=np.linalg.norm(n,axis=2,keepdims=True); L=np.array([-.35,-.72,.60]); L/=np.linalg.norm(L); Hf=L+np.array([0,0,1]); Hf/=np.linalg.norm(Hf); df=np.clip((n*L).sum(2),0,1)**1.2; sp=np.clip((n*Hf).sum(2),0,1)**42
    c=np.array([.060,.037,.022])*(1+.25*h[...,None])*(.20+1.5*df[...,None]*np.array([1.,.94,.84])+.35*np.clip(-n[...,1],0,1)[...,None]*np.array([.7,.85,1.]))+sp[...,None]*.42*np.array([.9,.96,1.]); save(np.clip(c,0,1)**(1/2.2),np.clip(m*1.2-.1,0,1),'clods.webp',88)
clods()
# ground with tread pressed in: a track the rolling tire leaves behind
H=300; h=fbm(H,W,40,7,.6); y=(np.arange(H)[:,None]-H/2)/H*2; x=np.arange(W)[None]; lug=np.zeros((H,W)); P=64
for r,off,w in((-.52,0,.26),(-.17,.5,.15),(.17,0,.15),(.52,.5,.26)):
    u=((x/P+off+(y-r)*(1.1 if r<0 else -1.1))%1.); lug=np.maximum(lug,np.clip((.29-abs(u-.5))*22,0,1)*np.clip((w-abs(y-r))*30,0,1))
in_=np.clip((.80-abs(y))*14,0,1); lug=G(lug,2.2,mode=('nearest','wrap')); z=h*2.6-lug*13*in_-6*in_+9*np.exp(-((abs(y)-.90)/.07)**2)+G(R.standard_normal((H,W)),1.2,mode='wrap')*2.2
gy,gx=np.gradient(G(z,.8,mode=('nearest','wrap'))); n=np.dstack([-gx,-gy,np.full_like(z,1.6)]); n/=np.linalg.norm(n,axis=2,keepdims=True); L=np.array([-.55,-.62,.56]); L/=np.linalg.norm(L); H_=L+np.array([0,0,1]); H_/=np.linalg.norm(H_); df=np.clip((n*L).sum(2),0,1); sp=np.clip((n*H_).sum(2),0,1)**50; wm=np.clip(.3+.6*fbm(H,W,70,3)+.4*lug,0,1)
c=np.array([.040,.0245,.0145])*(1+.2*np.clip(h,-2,2)[...,None])*(.2+1.5*df[...,None]*np.array([1.,.93,.82]))*(1-.35*lug[...,None]*in_[...,None]); c+=sp[...,None]*wm[...,None]*.5*np.array([.9,.96,1.]); e=fbm(4,W,90,6,.6)[0]*.05; e2=fbm(4,W,90,6,.6)[0]*.05; a=np.clip((.93+e[None]-abs(y))*40,0,1)*(y<0)+np.clip((.93+e2[None]-abs(y))*40,0,1)*(y>=0)
save(np.clip(c,0,1)**(1/2.2),a,'track.webp')
