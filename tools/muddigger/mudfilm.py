"""Throws the mud in the opening film. Reads the truck alone (hero.py with CLEAN=1: color and depth), adds wet earth that follows real flight paths, writes finished frames.
python mudfilm.py IN OUT wide|tall first last [one still size: same as IN]
Four kinds of mud, all leaving from the four tires: clumps (irregular, tumbling, heavy), sheets (fans that tear into strands), drops (small, slowed by air) and mist. Speeds come from the truck's own speed and wheel slip."""
import sys,os,math
import numpy as np, numba as nb, OpenEXR, cv2
IN,OUT,VIEW,F0,F1=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); os.makedirs(OUT,exist_ok=True); FPS=24; NFR=96; FX=.215
CFG=dict(wide=dict(w=2048,h=1152,f=1992.,vx=775.,vy=602.,cam=.85,off=.255,stop=6.9,yaw=10.),tall=dict(w=1152,h=2048,f=2600.,vx=556.,vy=776.,cam=1.86,off=.22,stop=7.3,yaw=8.))[VIEW]
D0=46.; DE=CFG['stop']
def dist(t): q=np.clip(np.asarray(t,float)/3.35,0,1); return DE+(D0-DE)*(1-q)**2.05
def speed(t): return (dist(np.asarray(t)-.01)-dist(np.asarray(t)+.01))/.02
def lane(t): a=np.clip((np.asarray(t,float)-2.05)/1.15,0,1); return CFG['off']+.10*a*a*(3-2*a)
ya=math.atan((CFG['w']/2-CFG['vx'])/CFG['f']); pi_=math.atan((CFG['h']/2-CFG['vy'])/CFG['f']); FW=np.array([-math.cos(ya)*math.cos(pi_),math.sin(ya)*math.cos(pi_),-math.sin(pi_)]); RT=np.cross(FW,[0,0,1.]); RT/=np.linalg.norm(RT); UP=np.cross(RT,FW); CAM=np.array([0,0,CFG['cam']])
R=np.random.default_rng(11); G=9.6
def wheels(n,late=.45):
    """when, where and how fast: mud leaves while the tire turns, most of all when the truck brakes hard into the soft ground"""
    t=np.where(R.random(n)<late,2.15+1.12*R.beta(1.7,1.5,n),3.25*R.random(n)**.62); fr=R.random(n)<.66; s=np.where(R.random(n)<.5,1.,-1.); return t,fr,s
def noise1(a,b,k): return np.sin(a*2.1+b*1.7+k)*.5+np.sin(a*4.7-b*2.9+k*2.3)*.3+np.sin(a*9.3+b*6.1+k*.7)*.2
P=[] # dicts of arrays: t0, p0(n,3), v(n,3), r, drag, kind, tone
def add(t,p,v,r,k,kind,tone): P.append((t,p,v,r,np.broadcast_to(np.asarray(k,float),t.shape).copy(),np.full(t.shape,kind),tone))
def start(t,fr,s,spread=.10):
    n=len(t); x=-dist(t)-np.where(fr,0,4.06)+R.uniform(-.28,.20,n); y=lane(t)+s*(.875+R.normal(0,spread,n)); return np.stack([x,y,R.uniform(.01,.16,n)],1)
def throw(t,fr,s,a,b,ph):
    """a: 0 = low and out, 1 = steep.  b: how hard.  The spray tears because neighbors do not leave at the same speed"""
    sp=speed(t); slip=np.clip((t-2.1)/.5,0,1)*np.clip((3.32-t)/.2,0,1); k=np.clip(sp/11,0,1)**.7*1.22+.62*slip; el=.20+1.02*a; q=b*(.62+.62*noise1(a*7,t*17,ph+s))*k; q=np.maximum(q,.06)
    out=q*np.cos(el); up=q*np.sin(el); fw=sp*(.18+.30*b/8)+slip*R.uniform(-.4,2.3,len(t))*(b/6); return np.stack([fw,s*out,up],1)
SC=1.15 if VIEW=='wide' else 1.
# clumps: each one is a handful of lumps that tumble together
n=int(1700*SC); t,fr,s=wheels(n,.66); r=np.clip(np.exp(R.normal(-3.72,.58,n)),.009,.085); v=throw(t,fr,s,R.random(n)**1.4,R.uniform(1.6,7.2,n)*(.035/(r+.02))**.35,1.); p=start(t,fr,s); q=(R.random(n)<.16)&(t>2.2); v[q,0]+=R.uniform(2.2,6.4,q.sum()); v[q,2]*=1.25; v[q,1]*=.55; CL=(t,p,v,r); m=7; ax=R.normal(size=(n,3)); ax/=np.linalg.norm(ax,axis=1)[:,None]; om=R.uniform(2,16,n)*(.03/(r+.02)); OF=R.normal(0,.62,(n,m,3)); OF[:,0]=0; OR=R.uniform(.42,.86,(n,m)); OR[:,0]=.95
tone=R.random(n)
# the strand a clump drags behind it
# sheets: every few hundredths of a second a tire throws a fan
bt=[];
for w in range(4):
    tt=.05
    while tt<3.36: k=float(speed(tt)); bt.append((tt,w<2,1. if w%2 else -1.)); tt+=float(R.uniform(.022,.050)) if k>1.2 else .06
for tt,fr_,s_ in bt:
    n=int((330 if fr_ else 130)*SC*(1.9 if 2.2<tt<3.25 else 1.5)); a=np.clip(R.beta(1.3,1.9,n)+.02*R.normal(size=n),0,1); ph=R.uniform(0,30); t=np.full(n,tt)+R.uniform(0,.022,n); b=R.uniform(4.2,7.6)*(1-.34*R.random(n)**2.2); F=np.full(n,fr_); s=np.full(n,s_); v=throw(t,F,s,a,b,ph); v*=(1+.10*np.sin(a*46+ph))[:,None]; add(t,start(t,F,s,.05),v,R.uniform(.007,.0185,n)*(1.25-.5*a),.75,1,.25+.5*R.random(n)*R.random())
# drops
n=int(52000*SC); t,fr,s=wheels(n,.55); add(t,start(t,fr,s,.13),throw(t,fr,s,R.beta(1.2,1.6,n),R.uniform(1.2,9.4,n),4.)+R.normal(0,.32,(n,3)),.0016+.0068*R.random(n)**3.2,R.uniform(1.0,2.6,n),2,R.random(n))
# mist
n=int(3800*SC); t,fr,s=wheels(n,.42); add(t,start(t,fr,s,.2),throw(t,fr,s,R.beta(1.2,2.2,n),R.uniform(1.,5.2,n),6.)*.8,R.uniform(.10,.34,n),3.2,3,R.random(n))
# where a clump lands it knocks small stuff loose
def flight(p,v,k,a): e=np.exp(-k*a); q=(1-e)/k; return np.stack([p[:,0]+v[:,0]*q,p[:,1]+v[:,1]*q,p[:,2]+(v[:,2]+G/k)*q-G*a/k],1)
kc=.35; lo=np.zeros(len(CL[0])); hi=np.full(len(CL[0]),3.)
for _ in range(22): mid=(lo+hi)/2; z=flight(CL[1],CL[2],kc,mid)[:,2]; up=z>.0; lo=np.where(up,mid,lo); hi=np.where(up,hi,mid)
land=lo; i=np.repeat(np.arange(len(land)),14); pz=flight(CL[1],CL[2],kc,land)[i]; big=CL[3][i]; an=R.uniform(0,2*pi_ if 0 else 6.283,len(i)); q=R.uniform(.3,1.5,len(i))*(big/.03)**.4; add(CL[0][i]+land[i],pz,np.stack([np.cos(an)*q*.8+CL[2][i,0]*.10,np.sin(an)*q*.8,q*R.uniform(.8,1.7,len(i))],1),R.uniform(.002,.007,len(i))*(big/.03)**.5,1.1,2,R.random(len(i)))
T0,P0,V0,R0,K0,KD,TN=[np.concatenate([p[j] for p in P]) for j in range(7)]
@nb.njit(cache=True,fastmath=True)
def splat(D,C,Z,X,Y,Zp,Rp,W,Tn,L):
    """soft round kernels that add up: neighbors melt into one body, like wet earth does"""
    h,w=D.shape
    for i in range(len(X)):
        r=Rp[i]; x,y=X[i],Y[i]; x0,x1=int(max(0,x-r)),int(min(w-1,x+r+1)); y0,y1=int(max(0,y-r)),int(min(h-1,y+r+1))
        if x1<x0 or y1<y0: continue
        ir=1/(r*r)
        for a in range(y0,y1+1):
            for b in range(x0,x1+1):
                q=((b-x)**2+(a-y)**2)*ir
                if q<1 and Z[a,b]>Zp[i]: k=(1-q)*(1-q)*W[i]; D[a,b]+=k; C[a,b]+=k*Tn[i]; L[a,b]+=k*min(r,60.)
def proj(p,W,H):
    d=p-CAM; z=d@FW; f=CFG['f']*W/CFG['w']; ok=z>.35; z=np.where(ok,z,1.); return W/2+f*(d@RT)/z,H/2-f*(d@UP)/z,np.where(ok,z,-1),f/z
LN=[np.array(q,float) for q in ((.0,.94,.34),(-.46,.30,.84),(.55,.20,.81))]; LN=[q/np.linalg.norm(q) for q in LN]
def fbm(H,W,s): 
    o=np.zeros((H,W),'f4'); r=np.random.default_rng(5)
    for k,a in ((s,1.),(s*2.3,.6),(s*5.1,.35)): o+=a*cv2.resize(r.normal(size=(int(H/s*k/s)+3,int(W/s*k/s)+3)).astype('f4') if 0 else r.normal(size=(max(3,int(H*k/900)),max(3,int(W*k/900)))).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)
    return o
def frame(t,Zb,W,H,NS=5):
    acc=np.zeros((H,W,4),'f4'); g=fbm(H,W,60); u=W/1440 if VIEW=='wide' else W/720
    for k in range(NS):
        tt=t+(k/(NS-1)-.5)*.30/FPS; X=[];
        # clumps, lump by lump
        a=tt-CL[0]; q=(a>0)&(a<land); c=flight(CL[1][q],CL[2][q],kc,a[q]); th=(om[q]*a[q]); A=ax[q]; o=OF[q]; co,si=np.cos(th)[:,None,None],np.sin(th)[:,None,None]; A_=A[:,None,:]; o=o*co+np.cross(np.broadcast_to(A_,o.shape),o)*si+A_*(o*A_).sum(2,keepdims=True)*(1-co); rr=CL[3][q]; pp=(c[:,None,:]+o*rr[:,None,None]).reshape(-1,3); rp=(OR[q]*rr[:,None]).ravel(); X.append((pp,rp*1.9,np.full(len(rp),1.),np.repeat(tone[q]*.55,m)))
        a=tt-T0; q=(a>0)&(a<2.6); aa=a[q]; pp=flight(P0[q],V0[q],K0[q],aa); up=pp[:,2]>.0; kd=KD[q][up]; pp=pp[up]; rr=R0[q][up]; aa=aa[up]; tn=TN[q][up]
        e=kd==1; X.append((pp[e],rr[e]*(2.6-.9*np.clip(aa[e]/.5,0,1)),np.clip(.62-.20*aa[e]/.4,.22,.62),tn[e]*.8+.1)); e=kd==2; X.append((pp[e],rr[e]*1.7,np.full(e.sum(),.95),tn[e]*.75+.25)); e=kd==3; MI=(pp[e],rr[e]*(1+aa[e]*2.2),np.exp(-aa[e]*2.0)*.055,tn[e])
        pp=np.concatenate([x[0] for x in X]); rp=np.concatenate([x[1] for x in X]); ww=np.concatenate([x[2] for x in X]); tn=np.concatenate([x[3] for x in X]); x,y,z,f=proj(pp,W,H); rx=rp*f; small=rx<1.15; ww=ww*np.where(small,(rx/1.15)**2,1); rx=np.maximum(rx,1.15)
        # mist first, it sits behind and among everything
        xm,ym,zm,fm=proj(MI[0],W//4*4,H//4*4); D=np.zeros((H//4,W//4),'f4'); C=D.copy(); L=D.copy(); splat(D,C,cv2.resize(Zb,(W//4,H//4),interpolation=cv2.INTER_AREA),xm/4,ym/4,np.where(zm>0,zm,1e9),np.maximum(MI[1]*fm/4,1.2),MI[2],MI[3],L); M=np.clip(cv2.resize(cv2.GaussianBlur(D,(0,0),2.2*u),(W,H)),0,.55); rgb=np.zeros((H,W,3),'f4'); al=np.zeros((H,W),'f4'); ma=(1-np.exp(-M*(1.25+.5*np.clip(g,-1,1)))); rgb+=ma[...,None]*np.array([.150,.112,.080],'f4'); al+=ma
        for z0,z1,blur in ((DE+2.2 if t>2.6 else 1e8,1e9,0),(2.9,DE+2.2 if t>2.6 else 1e8,0),(1.5,2.9,2.6*u),(.35,1.5,8.*u)):
            q=(z>z0)&(z<=z1)&(x>-90)&(x<W+90)&(y>-90)&(y<H+90)
            if not q.any(): continue
            D=np.zeros((H,W),'f4'); C=D.copy(); L=D.copy(); splat(D,C,Zb,x[q],y[q],z[q]-.02,rx[q],ww[q],tn[q],L); tone_=C/(D+1e-5); lr=L/(D+1e-5); hgt=np.sqrt(np.clip(D,0,2.4))*np.clip(lr,1.,26.)*.95
            hgt=hgt+np.clip(D,0,1)*np.clip(lr-2.5,0,9)*.20*g; hs=cv2.GaussianBlur(hgt,(0,0),.7); gx=cv2.Sobel(hs,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(hs,cv2.CV_32F,0,1,ksize=3)/8; nz=1/np.sqrt(gx*gx+gy*gy+1); nx,ny=-gx*nz,gy*nz
            cov=np.clip((D-.16)/.30,0,1); cov=cov*cov*(3-2*cov); thin=np.clip((D-.02)/.16,0,1)*(1-cov)
            alb=(np.array([.036,.021,.012],'f4')*(1-tone_[...,None])+np.array([.128,.080,.047],'f4')*tone_[...,None])*(1+.22*np.clip(g,-1.5,1.5))[...,None]
            sky=np.clip(ny*.5+.5,0,1); back=np.clip(1-nz,0,1)**1.5*np.clip(ny+.45,0,1); lam=(.30+1.15*sky**1.4)[...,None]*np.array([.86,.93,1.04],'f4')+(1.5*back)[...,None]*np.array([1.25,.92,.60],'f4')
            sp=sum(k_*np.clip(nx*l[0]+ny*l[1]+nz*l[2],0,1)**p_ for l,k_,p_ in zip([(LN[0]+[0,0,1])/np.linalg.norm(LN[0]+[0,0,1]),LN[1],LN[2]],(.62,.20,.11),(38,60,70))); wet=np.clip(sp*(.7+.6*np.clip(g,-1,1)),0,1.2)
            col=alb*lam*1.05+wet[...,None]*np.array([.66,.68,.70],'f4'); col+=thin[...,None]*0
            a_=np.clip(cov+thin*.42,0,1); col=col*(cov/(a_+1e-5))[...,None]+(alb*1.35+np.array([.026,.021,.016],'f4'))*(1-cov/(a_+1e-5))[...,None]; pm=np.dstack([col*a_[...,None],a_]).astype('f4')
            if blur: pm=cv2.GaussianBlur(pm,(0,0),blur)
            rgb=pm[...,:3]+rgb*(1-pm[...,3:]); al=pm[...,3]+al*(1-pm[...,3])
        acc[...,:3]+=rgb; acc[...,3]+=al
    return acc/NS
def main():
    for fr in range(F0,F1+1):
        o=f'{OUT}/{fr:04d}.png'
        if os.path.exists(o) and not os.environ.get('FORCE'): continue
        p=f'{IN}/{fr:04d}.exr'
        if not os.path.exists(p): continue
        f=OpenEXR.File(p); c=f.parts[0].channels['ViewLayer.Combined'].pixels[...,:3].astype('f4'); z=f.parts[1].channels['ViewLayer.Depth.Z'].pixels.astype('f4'); H,W=z.shape; m=frame(fr/FPS,z,W,H); c=m[...,:3]+c*(1-m[...,3:]); c=np.clip(c,0,1); s=np.where(c<.0031308,c*12.92,1.055*c**(1/2.4)-.055); cv2.imwrite(o,(s[...,::-1]*255+.5).astype('u1')); print(fr,flush=True)
main()
