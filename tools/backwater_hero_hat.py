"""Puts the hat Ray sent (Dec 30, 2026) on the hero's dock, lit like the scene, over the older hat.
Reads hero-river-v3 and hero-river-phone-v4, writes hero-river-v5, -m-v5 and -phone-v6. Run: python3 tools/backwater_hero_hat.py"""
import os,cv2,numpy as np
from scipy import ndimage as nd
from PIL import Image
WIDE,PHONE=(46,8),(6,64)      # Ray, Dec 30, 2026: a little to the right on computers, a little lower on phones, flat on the dock
HERE=os.path.dirname(os.path.abspath(__file__))
u=cv2.imread(HERE+'/backwater_hero/hat-blue.webp');g=u.min(2)
d=g<115;YY,XX=np.indices(g.shape);low=(YY>1500)|((YY>1345)&(XX>1590));d&=~(low&(cv2.GaussianBlur(g,(0,0),1.5)>66));l,n=nd.label(d);q=np.bincount(l.ravel());q[0]=0;d=np.isin(l,np.argsort(q)[-2:])
Y,X=np.indices(g.shape)
cl=cv2.morphologyEx(np.pad(d.astype(np.uint8),200),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(81,81)))[200:-200,200:-200]>0
line=1264+(X-385)*(1400-1264)/(1600-385)-22*np.sin(np.pi*np.clip((X-385)/1215,0,1)); rope=cl&(abs(Y-line)<48)&(g>130)&(X>380)&(X<1604)
l,n=nd.label(rope);rope=l==np.argmax(np.bincount(l.ravel())[1:])+1
c=d|rope;pl=np.zeros(g.shape,np.uint8);cv2.fillPoly(pl,[np.array([[410,1248],[392,1253],[384,1264],[382,1280],[385,1291],[393,1291],[410,1284]])],1);c|=pl>0
c=nd.binary_fill_holes(nd.binary_closing(c,iterations=3));q=np.zeros(g.shape,np.uint8);c=nd.binary_opening(c,iterations=2)
e=np.zeros(g.shape,np.uint8)
cv2.fillPoly(e,[np.array([[105,1577],[160,1569],[210,1549],[260,1533],[292,1527],[360,1519],[460,1523],[580,1546],[700,1586],[780,1613],[860,1639],[960,1668],[1060,1687],[1060,1760],[105,1760]])],1)
cv2.fillPoly(e,[np.array([[1592,1420],[1578,1422],[1555,1446],[1528,1467],[1560,1500],[1640,1500],[1640,1424]])],1);c&=e==0
a=cv2.GaussianBlur(c.astype(np.float32),(0,0),2.2);a=np.clip((a-.52)/.36,0,1)
light=((g>95)&c);light=cv2.GaussianBlur(nd.binary_dilation(light,iterations=3).astype(np.float32),(0,0),2)
R=HERE+'/../demo/backwater/rack/img/'
V=np.array([(512,50),(540,42),(568,52),(640,68),(720,100),(780,150),(820,210),(842,290),(855,400),(856,455),(845,466),(760,470),(752,466),(720,510),(660,570),(600,600),(520,600),(420,575),(300,558),(200,545),(100,550),(50,552),(42,540),(70,520),(140,480),(200,430),(200,415),(218,400),(225,330),(240,220),(270,150),(320,100),(400,68),(512,60)],float)*[1.6167,1.6125]+[965,998]
def norm(im,m,s): w=cv2.GaussianBlur(m.astype(np.float32),(0,0),s);return cv2.GaussianBlur(im*m[...,None].astype(np.float32),(0,0),s)/(w[...,None]+1e-3)
def go(f,W,left,bot,k=0):
    P=cv2.imread(R+f+'.webp').astype(np.float32);H,w0=P.shape[:2];s=W/1893;A=np.float32([[s,0,left-76*s],[0,s,bot-1688*s]])
    w=lambda z:cv2.warpAffine(cv2.GaussianBlur(z,(0,0),.5/s*.7) if s<1 else z,A,(w0,H),flags=cv2.INTER_CUBIC)
    N=w(u.astype(np.float32));al=np.clip(w(a),0,1);li=np.clip(w(light),0,1)
    # the scene's own light: what fell on the old hat's cloth, without its lettering
    k=W/1340;om=np.zeros((H,w0),np.uint8);cv2.fillPoly(om,[np.int32(V if k>.9 else V*.663+[-418,468])],1);om=om>0
    ol=nd.binary_erosion(om,iterations=int(16*k))&(P.min(2)<105)&(al>.6);ol=nd.binary_erosion(ol,iterations=3);low=norm(P,ol,16*W/1334)
    base=np.array([30,29,29],np.float32);tint=np.array([.90,.94,1.0],np.float32)
    cloth=(N-base)*1.0+low; letters=N*tint*.93+ (low-20)*.25
    O=cloth*(1-li[...,None])+letters*li[...,None]
    # what still shows of the old brim: boards in deep shade
    sx,sy=int(330*k),int(40*k);wood=cv2.warpAffine(P,np.float32([[1,0,-sx],[0,1,-sy]]),(w0,H),borderMode=cv2.BORDER_REFLECT)*.42
    dl=cv2.GaussianBlur(nd.binary_dilation(om,iterations=int(7*k)).astype(np.float32),(0,0),5*k);yy,xx=np.indices((H,w0));lft=np.clip((xx/k-(0 if k>.9 else -418/.663)-1750)/120,0,1)
    dl*=(yy>bot-330*k);und=P*.55;Q=wood*lft[...,None]+und*(1-lft[...,None]);P=P*(1-dl[...,None])+Q*dl[...,None]
    return P,np.clip(O,0,255),al,om,k
def seat(P,O,al,om,k,dx,dy):
    """slides the lit hat over, repairs the scene where the older hat stood, and shades the boards under it"""
    H,W=al.shape;mv=lambda z,x,y:cv2.warpAffine(z,np.float32([[1,0,x*k],[0,1,y*k]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);G=lambda z,q:cv2.GaussianBlur(z.astype(np.float32),(0,0),q*k)
    yy,xx=np.indices((H,W)).astype(np.float32);off=0 if k>.9 else 1;X=(xx+418*off)/(.663 if off else 1);Y=(yy-468*off)/(.663 if off else 1)      # everything below is in the wide picture's pixels
    dock=np.clip((Y-(1660-.2*(X-960)))/30+.5,0,1)[...,None]
    left=mv(P,150,0)*(1-dock)+mv(P,170,-34)*dock
    hole=np.clip(G(nd.binary_dilation(om,iterations=int(9*k)),5)*1.15,0,1)*np.clip((1560-X)/60,0,1);P=P*(1-hole[...,None])+left*hole[...,None]
    if dy>30:      # lowered: open water and sky from just above fill the top of the older hat
        up=mv(P,0,130);h2=np.clip(G(nd.binary_dilation(om,iterations=int(30*k)),9)*1.15,0,1)*np.clip((1500-Y)/80,0,1)*np.clip((X-1150)/120,0,1);P=P*(1-h2[...,None])+up*h2[...,None]
    O,al=mv(O,dx,dy),mv(al,dx,dy)
    pts=np.argwhere((al>.5)&(Y>1500))[:,::-1].astype(np.int32);hull=np.zeros((H,W),np.uint8);cv2.fillConvexPoly(hull,cv2.convexHull(pts),1)
    low=np.clip((Y-1640)/60,0,1)
    under=G(hull,9)*.86*np.clip(np.maximum((X-1500)/150,(Y-1875)/30),0,1); touch=G(mv(al,-3,9),5)*.92; cast=G(mv(al,-18,18),14)*.62*np.clip((Y-1800)/90,.25,1)
    sh=np.maximum(np.maximum(under,touch),cast)*low
    P=P*(1-sh[...,None])
    return P*(1-al[...,None])+O*al[...,None]
def save(r,n,q): Image.fromarray(r[...,::-1]).save(R+n+'.webp',quality=q,method=6)
if __name__=='__main__':
    for f,W,le,bo,out in (('hero-river-v3',1340,1028,1966,'hero-river-v5'),('hero-river-phone-v4',890,262,1768,'hero-river-phone-v6')):
        r=seat(*go(f,W,le,bo),*(WIDE if W==1340 else PHONE)).round().astype(np.uint8);save(r,out,84)
        if W==1340: save(cv2.resize(r,(1672,1441),interpolation=cv2.INTER_AREA),'hero-river-m-v5',84)
