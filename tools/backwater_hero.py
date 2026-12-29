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
save(full[:,422:],'hero-river-phone-v3.webp',1250,78)    # phones and upright tablets
# the worn ink on the headline: small holes in a tile that repeats
n=512;rng=np.random.default_rng(4);a=np.ones((n,n),np.float32)
def noise(s):x=cv2.GaussianBlur(np.tile(rng.normal(0,1,(n,n)).astype(np.float32),(3,3)),(0,0),s)[n:2*n,n:2*n];return x/x.std()
hole=(noise(.95)+.6*noise(16))>2.7;a=1-cv2.GaussianBlur(hole.astype(np.float32),(0,0),.45)*.7
g=np.full((n,n,4),255,'uint8');g[...,3]=(a.clip(0,1)*255).astype('uint8');cv2.imwrite(os.path.join(OUT,'worn.webp'),g,[cv2.IMWRITE_WEBP_QUALITY,60]);print('worn',os.path.getsize(os.path.join(OUT,'worn.webp'))//1024,'KB',round(hole.mean()*100,1),'% holes')
