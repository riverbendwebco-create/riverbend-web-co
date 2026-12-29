"""Cuts the homepage photos out of Ray's two designs (tools/backwater_home/) and takes the painted-in
words out, so the page can draw them as real text. Run: python3 tools/backwater_home.py"""
import os, cv2, numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'..','demo','backwater','rack','img')
def smooth(I,M):
    H,W=M.shape;w=(~M).astype(np.float32);b=cv2.GaussianBlur(I*w[...,None],(0,0),2)/np.maximum(cv2.GaussianBlur(w,(0,0),2),1e-3)[...,None]
    idx=-np.ones((H,W),int);ys,xs=np.where(M);n=len(ys);idx[ys,xs]=np.arange(n);R,C,V,B=[np.arange(n)],[np.arange(n)],[np.zeros(n)],np.zeros((n,3))
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        y,x=ys+dy,xs+dx;k=np.where((y>=0)&(y<H)&(x>=0)&(x<W))[0];V[0][k]+=1;j=idx[y[k],x[k]];q=j>=0
        R.append(k[q]);C.append(j[q]);V.append(-np.ones(q.sum()));B[k[~q]]+=b[y[k[~q]],x[k[~q]]]
    A=coo_matrix((np.concatenate(V),(np.concatenate(R),np.concatenate(C))),shape=(n,n)).tocsc();o=I.copy()
    for c in range(3):o[ys,xs,c]=spsolve(A,B[:,c])
    o[M]+=np.random.default_rng(1).normal(0,1.6,(n,1));return o
def cut(src,name,box,words=(),rel=26,scale=1.7,q=80,grow=5):
    x0,y0,x1,y1=box;I=cv2.imread(f'{HERE}/backwater_home/{src}.png').astype(np.float32);g=I.max(2);M=np.zeros(g.shape,bool)
    for a,b,c,d in words:
        s=np.s_[b:d,a:c];base=cv2.erode(cv2.medianBlur(g.astype('uint8'),71),None)[s].astype(float);M[s]|=nd.binary_dilation(g[s]>base+rel,iterations=grow)
    if words:I=smooth(I,M)
    p=I[y0:y1,x0:x1].clip(0,255).astype('uint8');r=cv2.resize(p,None,fx=scale,fy=scale,interpolation=cv2.INTER_LANCZOS4);r=cv2.addWeighted(r,1.4,cv2.GaussianBlur(r,(0,0),1.5),-.4,0)
    f=f'{OUT}/{name}.webp';cv2.imwrite(f,r,[cv2.IMWRITE_WEBP_QUALITY,q]);print(name,r.shape[1],r.shape[0],os.path.getsize(f)//1024,'KB')
C='collections'
cut(C,'home-classics',(25,103,452,544),[(40,484,364,532),(404,494,444,528)],grow=6)
cut(C,'home-mens',(465,103,881,544),[(478,484,716,534),(828,494,870,528)],grow=6)
cut(C,'home-womens',(895,103,1308,544),[(908,484,1202,534),(1260,494,1300,528)],grow=6)
cut(C,'home-hoodies',(1321,103,1749,544),[(1336,484,1484,534),(1700,494,1740,528)],grow=6)
cut(C,'home-club',(25,565,880,858),[(56,600,380,753),(56,752,240,788),(56,798,276,834)],scale=1.9,rel=16,grow=7)
cut(C,'home-custom',(896,565,1749,858),[(930,600,1216,753),(930,752,1120,788),(936,798,1142,834)],scale=1.9)
cut('story','home-story',(0,0,1774,386),[(70,64,300,96),(86,104,796,176),(86,190,656,262),(88,282,344,318)],rel=22)
for i,x in enumerate(((523,815),(829,1114),(1128,1424),(1438,1733)),1):cut('story',f'home-wear-{i}',(x[0],406,x[1],578),scale=1.9)
cut('club','hat-club-box',(0,0,913,887),scale=1.75)      # the Hat Club page
# the Brand Your Gear page: fill in the two check marks first, then cut the banner and the eight tiles
G='gear';P=f'{HERE}/backwater_home/gear.png';I=cv2.imread(P).astype(np.float32);yy,xx=np.mgrid[:I.shape[0],:I.shape[1]]
I=smooth(I,(xx-267)**2+(yy-478.5)**2<17.5**2)
a=np.clip((18.5-np.hypot(xx-742,yy-755.5))/2,0,1)[...,None];I=I*(1-a)+np.roll(I,75,1)*a
cv2.imwrite(f'{HERE}/backwater_home/gear-clean.png',I.clip(0,255).astype('uint8'));G='gear-clean'
cut(G,'gear-banner',(0,0,1585,304),[(52,50,350,78),(54,88,700,152),(54,162,545,192),(54,193,640,224)],scale=1.6,rel=18,grow=5)
for n,b in dict(hats=(64,462,287,638),shirts=(307,459,523,640),sweatshirts=(541,459,758,640),jackets=(776,459,995,640),leather=(61,740,288,857),acrylic=(306,740,525,857),embroidery=(544,741,759,857),dtf=(779,740,996,857)).items():cut(G,'gear-'+n,b,scale=2.6,q=82)
os.remove(f'{HERE}/backwater_home/gear-clean.png')
# the Our Story page
cut('roots','roots-banner',(0,0,1536,323),[(78,56,314,90),(82,98,574,166),(82,172,528,212)],scale=1.7,rel=18,grow=6)
cut('roots','roots-patch',(56,364,760,705),scale=2,q=80)
