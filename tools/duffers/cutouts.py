"""Logo layers from the owner's Facebook picture, drink pictures, glass cutouts and the coaster blank."""
import cv2, numpy as np
W='/tmp/work/od/'; O=W+'o/'
def save(n,bgra,q=86): cv2.imwrite(O+n+'.webp',bgra,[cv2.IMWRITE_WEBP_QUALITY,q])
# ---- logo. Only the phone's "1 of 12" label is removed, with wood from the same rim; nothing else is redrawn
im=cv2.imread('/mnt/user-data/uploads/cc4e84a0-image.jpg'); cx,cy,rx,ry=1181,823,744,737
M=cv2.getRotationMatrix2D((cx,cy),-11.5,1); rot=cv2.warpAffine(im,M,(im.shape[1],im.shape[0]),flags=cv2.INTER_CUBIC)
m=np.zeros(im.shape[:2],np.float32); cv2.rectangle(m,(1116,88),(1246,140),1,-1); m=cv2.GaussianBlur(m,(0,0),4)[...,None]; im=(im*(1-m)+rot*m).astype(np.uint8)
S=760; crop=im[cy-S:cy+S,cx-S:cx+S] if cy-S>=0 else None; yy,xx=np.mgrid[0:2*S,0:2*S].astype(np.float32); d=np.sqrt(((xx-S)/rx)**2+((yy-S)/ry)**2)
al=np.clip((1-d)*rx/2.2+.5,0,1); big=np.dstack([crop,(al*255).astype(np.uint8)]); cv2.imwrite(W+'logo.png',big)
save('barrel',cv2.resize(big,(1100,1100),interpolation=cv2.INTER_AREA),88); save('barrel-s',cv2.resize(big,(560,560),interpolation=cv2.INTER_AREA),86); save('barrel-xs',cv2.resize(big,(160,160),interpolation=cv2.INTER_AREA),88)
cv2.imwrite(O+'icon.png',cv2.resize(big,(180,180),interpolation=cv2.INTER_AREA))
# light layers: the gold words, and the mugs with the keg, cut from the same picture
f=crop.astype(np.float32)/255; lum=f.max(2); ox,oy=cx-S,cy-S
def reg(*r):
    a=np.zeros(lum.shape,np.float32)
    for x0,y0,x1,y1 in r: a[y0-oy:y1-oy,x0-ox:x1-ox]=1
    return cv2.GaussianBlur(a,(0,0),3)
k=1.0274; R=lambda *v:tuple(int(x*k) for x in v)
words=np.clip((lum-.50)/.22,0,1)*reg(R(610,570,1700,715),R(752,758,1556,850),R(745,862,1575,945))
save('barrel-gold',cv2.resize(np.dstack([crop,(words*255).astype(np.uint8)]),(1100,1100),interpolation=cv2.INTER_AREA),86)
# ---- beer: calm the odd swirls inside the glass
b=cv2.imread(W+'src/beer.webp').astype(np.float32); reg2=np.zeros(b.shape[:2],np.float32); cv2.fillPoly(reg2,[np.array([(1000,318),(1375,318),(1385,420),(1362,520),(1335,860),(1045,880),(1022,620),(998,500)],np.int32)],1); reg2=cv2.GaussianBlur(reg2,(0,0),16)[...,None]
v=cv2.blur(b[300:900,960:1420],(1,420),borderType=cv2.BORDER_REPLICATE); v=cv2.GaussianBlur(v,(0,0),9); fl=b.copy(); fl[300:900,960:1420]=v
ys=np.linspace(0,1,600)[:,None,None]; fl[300:900,960:1420]*=(1.10-.28*ys)
rn=np.random.default_rng(5); bub=np.zeros(b.shape[:2],np.float32)
for _ in range(620):
    x=rn.normal(1190,95); y=rn.uniform(330,880); r=rn.choice([1,1,1,2,2,3]); cv2.circle(bub,(int(x),int(y)),int(r),float(rn.uniform(.25,1)),-1,cv2.LINE_AA)
for _ in range(16):
    x=rn.normal(1190,80)
    for y in range(int(rn.uniform(500,700)),330,-int(rn.integers(9,17))): cv2.circle(bub,(int(x+rn.normal(0,1.2)),y),1,.7,-1,cv2.LINE_AA)
bub=cv2.GaussianBlur(bub,(0,0),.7)[...,None]; fl=fl*(1-.0*bub)+bub*np.array([95,165,215],np.float32)*.62
b=b*(1-reg2)+fl*reg2+(0); b=np.clip(b,0,255).astype(np.uint8); cv2.imwrite(W+'src/beer2.png',b)
for n,s in (('beer',b),('cans',cv2.imread(W+'src/cans.webp')),('mixed',cv2.imread(W+'src/mixed.webp')),('soda',cv2.imread(W+'src/soda.webp'))):
    if n=='mixed':   # line its glass up with the others
        T=np.float32([[1,0,135],[0,1,40]]); s=cv2.warpAffine(s,T,(2048,1152),borderMode=cv2.BORDER_REFLECT)
    save('d-'+n,cv2.resize(s,(1920,1080),interpolation=cv2.INTER_AREA),80)
    c=s[:,670:1710].astype(np.float32); cw=720; ch=round(1152*cw/1040); c=cv2.resize(c,(cw,ch),interpolation=cv2.INTER_AREA); T0=70; F=np.zeros((1281,cw,3),np.float32); F[T0:T0+ch]=c
    F[:T0]=cv2.GaussianBlur(c[:T0][::-1],(0,0),14); lo=c[ch-66:][::-1]; y=T0+ch
    while y<1281: m=min(lo.shape[0],1281-y); F[y:y+m]=lo[:m]; y+=m; lo=lo[::-1]
    d=np.ones(1281,np.float32); d[T0+ch-60:]=np.clip(1-(np.arange(1281-(T0+ch-60))/330.)*.85,.16,1); d[:T0]=np.linspace(.5,1,T0); F*=d[:,None,None]; save('d-'+n+'-p',np.clip(F,0,255).astype(np.uint8),80)
# ---- glass cutouts for the bar top
def cut(src,pts,n,h):
    i=cv2.imread(src); a=np.zeros(i.shape[:2],np.uint8); p=np.array(pts,np.int32); cv2.fillPoly(a,[p],255,cv2.LINE_AA); a=cv2.GaussianBlur(a,(0,0),1.6); x,y,w,hh=cv2.boundingRect(p); x-=4;y-=4;w+=8;hh+=8
    o=np.dstack([i,a])[y:y+hh,x:x+w]; save(n,cv2.resize(o,(int(w*h/hh),h),interpolation=cv2.INTER_AREA),88)
def ell(cx,cy,rx,ry,a0,a1,k=40): return [(cx+rx*np.cos(np.radians(a0+(a1-a0)*i/k)),cy+ry*np.sin(np.radians(a0+(a1-a0)*i/k))) for i in range(k+1)]
cut(W+'src/beer2.png',[(1000,172),(1003,146),(1050,130),(1110,127),(1180,134),(1260,121),(1330,128),(1378,150),(1390,176),(1391,300),(1402,380),(1398,440),(1383,520),(1374,640),(1358,830),(1346,960)]+ell(1186,1012,157,32,8,172,24)+[(1026,960),(1016,760),(1002,560),(984,480),(976,420),(985,340),(988,180)],'g-beer',620)
cut(W+'src/mixed.webp',ell(1035,303,287,33,180,290,20)+[(1114,290),(1116,262),(1140,232),(1180,207),(1240,197),(1300,198),(1350,212),(1388,238),(1393,250),(1372,266),(1355,290),(1330,312),(1318,330),(1300,560),(1266,790),(1258,900)]+ell(1035,905,222,62,10,170,30)+[(808,900),(803,790),(776,560),(752,330)],'g-mixed',460)
# ---- coaster blank
c=cv2.imread(W+'src/coaster.webp'); a=(c.max(2)>40).astype(np.uint8)*255; cs,_=cv2.findContours(a,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); (x,y),r=cv2.minEnclosingCircle(max(cs,key=cv2.contourArea)); print(x,y,r); a[:]=0; cv2.drawContours(a,[max(cs,key=cv2.contourArea)],-1,255,-1); a=cv2.GaussianBlur(cv2.erode(a,np.ones((5,5))),(0,0),1); x,y,r=int(x),int(y),int(r)+2
save('coaster',cv2.resize(np.dstack([c,a])[max(0,y-r):y+r,max(0,x-r):x+r],(440,440),interpolation=cv2.INTER_AREA),82)
