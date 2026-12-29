"""Builds the homepage hero picture from Ray's design (tools/backwater_hero/source.png).

The design is one flat picture with the menu, headline and buttons painted in. This takes the
words out so the page can draw them as real text, then adds more sky on top so the same scene
fits tall screens. The hat itself is never touched. Run: python3 tools/backwater_hero.py
"""
import os, cv2, numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
HERE=os.path.dirname(os.path.abspath(__file__));I=cv2.imread(HERE+'/backwater_hero/source.png').astype(np.float32);H,W=I.shape[:2]
g=I.mean(2);lab=cv2.cvtColor(I.astype('uint8'),cv2.COLOR_BGR2LAB).astype(float)
M=np.zeros((H,W),bool)
def box(x0,y0,x1,y1,rel,r=61,gr=4):
    s=np.s_[y0:y1,x0:x1];med=cv2.medianBlur(g.astype('uint8'),r if r<256 else 255).astype(float)
    m=g[s]>med[s]+rel; M[s]|=nd.binary_dilation(m,iterations=gr)
box(50,4,175,70,22);box(515,20,800,54,22);M[22:56,800:1190]=True;M[15:62,1455:1632]=True
M[75:83]=True
box(85,280,545,312,20,101,5)
# headline: bright cream over dark water
s=np.s_[335:530,85:790];M[s]|=nd.binary_dilation(g[s]>105,iterations=7)
M[560:636,92:334]=True
M[620:640,552:612]=False;b=np.zeros_like(M);b[560:637,349:607]=True;b[573:623,361:595]=False;b[618:,552:]=False;M|=b;box(385,580,570,615,25,101,5)
box(1432,830,1636,870,28,61,3)
def solve(M):
    """smooth fill (Laplace) from the edges of each hole"""
    idx=-np.ones((H,W),int);ys,xs=np.where(M);idx[ys,xs]=np.arange(len(ys));n=len(ys);R=[np.arange(n)];C=[np.arange(n)];V=[np.zeros(n)];B=np.zeros((n,3))
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        y,x=ys+dy,xs+dx;ok=(y>=0)&(y<H)&(x>=0)&(x<W);V[0]+=ok;k=np.where(ok)[0];j=idx[y[k],x[k]];q=j>=0
        R.append(k[q]);C.append(j[q]);V.append(-np.ones(q.sum()));B[k[~q]]+=blur[y[k[~q]],x[k[~q]]]
    A=coo_matrix((np.concatenate(V),(np.concatenate(R),np.concatenate(C))),shape=(n,n)).tocsc();o=I.copy()
    for c in range(3):o[ys,xs,c]=spsolve(A,B[:,c])
    return o
w=(~M).astype(np.float32);blur=cv2.GaussianBlur(I*w[...,None],(0,0),2)/np.maximum(cv2.GaussianBlur(w,(0,0),2),1e-3)[...,None]
O=solve(M)
# trees and wood have texture: patch style fill for the small letters there
T=cv2.inpaint(I.astype('uint8'),M.astype('uint8'),5,cv2.INPAINT_TELEA).astype(np.float32)
z=np.zeros((H,W),bool);z[:74,:812]=True;z[825:]=True;O[z&M]=T[z&M]
# matching grain
hp=I-cv2.GaussianBlur(I,(0,0),1.5);src=hp[540:565,100:760];rng=np.random.default_rng(1);sd=np.median(np.abs(src))*1.48
N=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),.7);N*=sd/N.std();O[M]+=N[M][:,None]
O=O.clip(0,255).astype('uint8')
def clone(O,m,dx,dy):
    # fill m with real picture from (dx,dy) away, blended at the edges
    ys,xs=np.where(m);y0,y1,x0,x1=ys.min()-3,ys.max()+4,xs.min()-3,xs.max()+4
    src=O[y0+dy:y1+dy,x0+dx:x1+dx].copy();mk=(m[y0:y1,x0:x1]*255).astype('uint8')
    return cv2.seamlessClone(src,O,mk,((x0+x1)//2,(y0+y1)//2),cv2.NORMAL_CLONE)
L=np.zeros((H,W),np.float32);L[624:635,549:608]=1;L[614:635,595:609]=1;L=cv2.GaussianBlur(L,(0,0),1.2)[...,None]
SH=np.roll(O,(8,-64),(0,1)).astype(np.float32);O=(O*(1-np.clip(L*1.6,0,1))+SH*np.clip(L*1.6,0,1)).astype('uint8')
C=np.zeros((H,W),bool);C[838:884,1434:1636]=True;O=clone(O,C,-86,46)
# more sky: the top edge carried upward, softer and darker the higher it goes
E=1000;top=cv2.GaussianBlur(O[:40].astype(np.float32),(0,0),14)[:1];sky=np.zeros((E,W,3),np.float32);END=np.array([16,19,21],np.float32)   # END is #151310
for i in range(E):
    y=E-i;t=min(1,y/620);row=cv2.GaussianBlur(top,(0,0),8+y*.35,borderType=cv2.BORDER_REPLICATE)[0];k=(1-t)**1.6;sky[i]=row*k+END*(1-k)
full=np.concatenate([sky,O.astype(np.float32)]);j=80;f=(np.arange(j)/j)[:,None,None]
soft=np.repeat(top,j,0);full[E:E+j]=soft*(1-f)+full[E:E+j]*f                                 # melt into the real picture
full+=cv2.GaussianBlur(rng.normal(0,1,full.shape[:2]).astype(np.float32),(0,0),.7)[...,None]*1.1*(np.arange(E+H)<E+j)[:,None,None]
full=full.clip(0,255).astype('uint8')
OUT=os.path.join(HERE,'..','demo','backwater','rack','img')
def save(im,name,w,q):
    h=round(im.shape[0]*w/im.shape[1]);r=cv2.resize(im,(w,h),interpolation=cv2.INTER_LANCZOS4 if w>im.shape[1] else cv2.INTER_AREA)
    if w>im.shape[1]:b=cv2.GaussianBlur(r,(0,0),1.6);r=cv2.addWeighted(r,1.45,b,-.45,0)       # the design is 1672 wide; sharpen the enlargement a little
    cv2.imwrite(os.path.join(OUT,name),r,[cv2.IMWRITE_WEBP_QUALITY,q]);print(name,w,h,os.path.getsize(os.path.join(OUT,name))//1024,'KB')
save(full[E-500:],'hero-river-v3.webp',2508,80)          # computers and tablets on their side
save(full[E-500:],'hero-river-m-v3.webp',1672,80)        # smaller computers
# phones and upright tablets: the same photo made taller. The hat and the dock stay exactly as they are;
# the river, bluffs and sunset behind them are enlarged 1.35 times and raised, so they sit behind the words
m=np.full((H,W),cv2.GC_BGD,np.uint8)
hull=np.array([[1195,205],[1250,205],[1262,228],[1340,235],[1430,270],[1520,360],[1566,480],[1570,655],[1540,672],[1460,672],[1440,700],[1370,780],[1290,812],[1180,810],[1040,785],[900,765],[700,768],[685,745],[760,690],[850,630],[872,560],[890,430],[935,330],[1020,262],[1110,232],[1192,226]])
cv2.fillPoly(m,[hull],cv2.GC_PR_FGD);c=hull.mean(0);cv2.fillPoly(m,[((hull-c)*.9+c).astype(int)],cv2.GC_FGD);m[(cv2.dilate((m>0).astype('uint8'),np.ones((9,9)))>0)&(m==0)]=cv2.GC_PR_BGD
cv2.setRNGSeed(1);cv2.grabCut(O,m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK);hat=(m==1)|(m==3)
yy,xx=np.mgrid[:H,:W];edge=np.interp(np.arange(W),[0,200,400,550,700,790,870,1555,1620,1671],[716,690,662,636,611,597,582,511,500,489])      # the far edge of the dock
dock=yy>edge
# the scenery alone: fill in behind the hat and the dock, smooth first and then with texture from the shore beside it
hole=nd.binary_dilation(hat|(yy>edge-6),iterations=9);q=4;hs=cv2.resize(hole.astype('uint8'),(W//q,H//q),interpolation=cv2.INTER_NEAREST)>0
S=cv2.resize(O,(W//q,H//q),interpolation=cv2.INTER_AREA).astype(np.float32);S[hs]=S[~hs].mean(0)
near=nd.distance_transform_edt(hs,sampling=(9,1),return_distances=False,return_indices=True);S=S[near[0],near[1]]     # water and shore run sideways
for _ in range(500):
    S2=cv2.blur(S,(25,3),borderType=cv2.BORDER_REPLICATE);S[hs]=S2[hs]
fill=cv2.resize(S,(W,H),interpolation=cv2.INTER_CUBIC);a=np.clip(cv2.GaussianBlur(hole.astype(np.float32),(0,0),5)*2,0,1)
wide=np.clip(cv2.GaussianBlur((nd.binary_dilation(hole,iterations=14)|((yy>edge-150)&(xx<960)&(yy>400))).astype(np.float32),(0,0),22)*1.5-.25,0,1);k=np.clip((yy-300)/50,0,1);a=np.maximum(a,wide*k)[...,None]      # water: melt together slowly
base=O.astype(np.float32);det=base-cv2.GaussianBlur(base,(0,0),14);strip=det[:,640:868];strip=np.concatenate([strip[:,::-1],strip],1);tex=np.tile(strip,(1,5,1))[:,:W]
xo=868%456;tex=np.roll(tex,xo,1);wt=(np.clip((338-yy)/30,0,1)*np.clip((1650-xx)/800,.15,1)*.75+np.clip((yy-338)/30,0,1)*.8)[...,None]
fill=fill+tex*wt*(yy<edge-14)[...,None];B=base*(1-a)+fill*a
k,X0,Y0,UP=1.35,747,110,960;CW,CH=1250,H+UP
bw=cv2.warpAffine(B,np.float32([[k,0,-X0*k],[0,k,UP+Y0-320*k]]),(CW,CH),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
top=round(UP+Y0-320*k)+8;row=cv2.GaussianBlur(bw[top:top+30].mean(0)[None],(0,0),25,borderType=cv2.BORDER_REPLICATE)[0]
for i in range(top):                                                                       # a little more evening sky, not black
    t=(top-i)/top;bw[i]=cv2.GaussianBlur(row[None],(0,0),25+t*160,borderType=cv2.BORDER_REPLICATE)[0]*(1-.3*t)
j=60;f=(np.arange(j)/j)[:,None,None];bw[top:top+j]=row[None]*(1-f)+bw[top:top+j]*f
warm=np.clip((top+330-np.arange(CH))/330,0,1)[:,None,None];bw=bw*(1+warm*(np.float32([.9,1.03,1.2])-1))      # the photo's top edge is grey; keep the evening warmth going up
fg=cv2.GaussianBlur((nd.binary_erosion(hat)|dock).astype(np.float32),(0,0),.9)[:,422:,None]
ph=bw.copy();ph[UP:]=bw[UP:]*(1-fg)+O[:,422:].astype(np.float32)*fg
ph[:UP]+=cv2.GaussianBlur(rng.normal(0,1,(UP,CW)).astype(np.float32),(0,0),.7)[...,None]*2
save(ph.clip(0,255).astype('uint8'),'hero-river-phone-v4.webp',1250,82)
# the worn ink on the headline: small holes in a tile that repeats
n=512;rng=np.random.default_rng(4);a=np.ones((n,n),np.float32)
def noise(s):x=cv2.GaussianBlur(np.tile(rng.normal(0,1,(n,n)).astype(np.float32),(3,3)),(0,0),s)[n:2*n,n:2*n];return x/x.std()
hole=(noise(.95)+.6*noise(16))>2.7;a=1-cv2.GaussianBlur(hole.astype(np.float32),(0,0),.45)*.7
g=np.full((n,n,4),255,'uint8');g[...,3]=(a.clip(0,1)*255).astype('uint8');cv2.imwrite(os.path.join(OUT,'worn.webp'),g,[cv2.IMWRITE_WEBP_QUALITY,60]);print('worn',os.path.getsize(os.path.join(OUT,'worn.webp'))//1024,'KB',round(hole.mean()*100,1),'% holes')
