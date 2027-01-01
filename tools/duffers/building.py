"""Ole Duffer's Pub: the owner's real building photo, cleaned of the phone screen overlay, and an evening lighting treatment of that same photo.
Nothing is drawn or added: only the light, the sky and the glow in windows that are already there."""
import cv2, numpy as np, sys
OFF='off' in sys.argv; W='/tmp/work/od/'; SRC='/mnt/user-data/uploads/430b616e-image.jpg'
im=cv2.imread(SRC)[0:1400,87:2273].astype(np.float32)/255; H,Wd=im.shape[:2]
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).astype(np.float32); srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,None)**(1/2.4)-.055)
L=lin(im)
# the phone darkened the top of the picture: lift each row back, measured on clear sky
sky=L[:,1330:1390] if 0 else L[:,960:1010]
ref=np.median(L[215:235,960:1010],axis=(0,1)); g=np.ones((H,3),np.float32)
for y in range(0,215):
    r=np.median(L[y:y+3,780:1000],axis=(0,1)); g[y]=np.clip(ref*(1-.00035*(215-y))/np.maximum(r,1e-3),1,3)
g=cv2.GaussianBlur(g[:,None,:],(1,15),0).reshape(H,3); L=L*g[:,None,:]
day=srgb(np.clip(L,0,1))
m=np.zeros((H,Wd),np.uint8); m[88:140,1030:1150]=255; d8=(np.clip(day,0,1)*255).astype(np.uint8); d8=cv2.inpaint(d8,m,9,cv2.INPAINT_TELEA)
top,bot=52,1385; d8=d8[top:bot]; cv2.imwrite(W+'day.png',d8)
L=lin(d8.astype(np.float32)/255); h=bot-top
P=lambda *pts:np.array([(x,y-top) for x,y in pts],np.int32)
def poly(ps,soft=2):
    a=np.zeros((h,Wd),np.float32); cv2.fillPoly(a,ps,1.0,cv2.LINE_AA); return cv2.GaussianBlur(a,(0,0),soft)
yy,xx=np.mgrid[0:h,0:Wd].astype(np.float32)
def spot(x,y,rx,ry): return np.exp(-(((xx-x)/rx)**2+((yy-(y-top))/ry)**2))
b,gr,r=[d8[...,i].astype(np.float32)/255 for i in range(3)]
# ---- sky mask: saturated blue above the roofs
sat=(b-r)/np.maximum(b,.05); a=np.clip((sat-.30)/.16,0,1)*np.clip((b-.30)/.12,0,1)
no=poly([P((0,455),(60,400),(112,372),(300,490),(345,300),(455,30),(600,30),(700,60),(880,145),(1100,260),(1300,345),(1480,430),(1660,380),(1790,620),(1790,1400),(0,1400))],1); a*=1-no; a[680:]=0
a[:,1790:][(yy[:,1790:]>420)]*=.0 if 0 else 1
a=cv2.GaussianBlur(a,(0,0),1.1); A=a[...,None]
hd=cv2.imread(W+'src/belfast_sunset_puresky.hdr',-1)[150:512,640:1290]; hd=hd/np.percentile(hd,92); s=cv2.resize(hd,(Wd,int(Wd*362/650)),interpolation=cv2.INTER_CUBIC)[40:40+h] if int(Wd*362/650)>h else cv2.resize(hd,(Wd,h),interpolation=cv2.INTER_CUBIC)
s=np.clip(s,0,None)[:h]; s=cv2.resize(s,(Wd,h)) if s.shape[0]!=h else s
s=s/(1+s*.55); t=np.clip(yy/620,0,1)[...,None]; grade=(1-t)*np.array([.40,.20,.15])+t*np.array([.20,.32,.86]); S=s*grade*np.float32(.80)
# ---- base: the same photo with the sun taken out of it
lum=(L*np.array([.114,.587,.299],np.float32)).sum(2); big=cv2.GaussianBlur(lum,(0,0),60)
flat=L*(np.clip(.34/(lum+.10),.45,1.9)**.42)[...,None]; flat*=(.30/(big+.16))[...,None]**.35
green=np.clip((gr-np.maximum(r,b))*9,0,1); tree=poly([P((1085,420),(1100,40),(1480,40),(1500,430)),P((1780,820),(1780,400),(2186,380),(2186,860))],6)
base=flat*np.array([.205,.120,.088],np.float32); base*=(1-.62*tree)[...,None]
# ---- lights that are really on the building
warm=np.array([.16,.50,1.0],np.float32)
house=poly([P((345,300),(560,30),(900,160),(920,700),(310,800),(300,500))],3); side=poly([P((900,160),(1500,470),(1100,560),(930,690))],3)
lampL=(house*(1.5*spot(790,330,210,270)+.42*spot(700,520,420,420))+side*(.75*spot(960,330,170,260)))
under=poly([P((930,705),(1020,700),(1535,572),(1560,566),(1778,640),(1630,662),(1165,748),(1115,716))],2)
can=under*(1.9*spot(1180,690,330,130)+1.1*spot(1560,620,230,90)+.25)
front=poly([P((1000,730),(1165,745),(1530,830),(1560,1300),(950,1200))],14)*(.95*spot(1230,900,330,260))
floor=poly([P((900,1180),(1300,1040),(2100,1120),(2186,1200),(2186,1385),(1560,1385))],20)*(1.05*spot(1480,1180,420,170))
wall=poly([P((1610,800),(2186,800),(2186,1170),(1610,1160))],16)*(.62*spot(1690,930,330,260))
wood=poly([P((300,760),(930,690),(930,1180),(300,1150))],10)*(.34*spot(680,860,230,200)+.36*spot(900,1010,210,330))
ground=poly([P((0,1120),(900,1180),(1560,1385),(0,1385))],20)*(.34*spot(820,1230,420,150)+.10)
E0=(lampL*1.5+can*1.25+front*1.5+floor*1.05+wall+wood*1.5+ground)[...,None]*warm
N=base*(1.25 if OFF else 1)+flat*E0*(0 if OFF else .95)
# ---- windows: lit from inside, the real panes, bars and grids stay
rn=np.random.default_rng(7); cloud=cv2.resize(rn.random((26,42),np.float32),(Wd,h),interpolation=cv2.INTER_CUBIC)*.6+cv2.resize(rn.random((70,110),np.float32),(Wd,h),interpolation=cv2.INTER_CUBIC)*.4
def glow(ps,k,col,lo=.25,fl=.0,sf=1.2):
    global N,EM
    if OFF: return
    q=poly(ps,sf); d=cv2.GaussianBlur(lum,(0,0),.7); ins=q>.6; md=np.median(d[ins]) if ins.any() else .1
    det=np.clip(.72+ (d-md)*fl,.12,1.25); ys=np.where(ins)[0]; v=np.clip((yy-ys.min())/max(1,ys.max()-ys.min()),0,1)
    xs=np.where(ins)[1]; u=np.clip((xx-xs.min())/max(1,xs.max()-xs.min()),0,1); sh=np.exp(-(((u-.55)/.42)**2+((v-.22)/.46)**2)); amt=q*k*det*(lo*.5+1.45*sh)*(.55+.9*cloud); hot=np.clip(amt-.35,0,2)[...,None]*np.array([.30,.42,.25],np.float32); e=amt[...,None]*np.array(col,np.float32)+hot*.8; N=N*(1-.82*q[...,None])+e; EM=EM+e
EM=np.zeros_like(N); amber=(.055,.30,.78)
glow([P((534,106),(582,87),(582,188),(534,209))],.34,amber,.5,-1.2)
glow([P((466,457),(537,427),(537,600),(462,626)),P((553,417),(633,382),(633,576),(553,599))],.95,amber,.35,-3.4)
glow([P((1229,414),(1314,452),(1314,482),(1229,507))],.72,amber,.4,-2.0)
glow([P((612,792),(740,765),(740,882),(612,897))],1.0,(.05,.27,.80),.5,1.05)
glow([P((204,842),(247,840),(247,914),(206,918)),P((291,831),(319,827),(319,897),(289,902))],.50,amber,.5,1.0)
glow([P((1119,807),(1177,813),(1177,992),(1119,988)),P((1191,817),(1299,830),(1299,988),(1191,997)),P((1315,830),(1363,834),(1363,962),(1315,972))],.80,(.06,.31,.80),.45,1.3)
glow([P((955,748),(1100,729),(1100,1010),(955,1008))],.055,(.06,.26,.60),.6,2.2)
bl=poly([P((1206,845),(1281,850),(1279,899),(1207,897))],1.5)*np.clip((lum-.10)*3.2,0,1); e=bl[...,None]*np.array([2.2,.75,.35],np.float32)*(0 if OFF else 1); N+=e; EM+=e   # their own window sign, switched on
lb=poly([P((788,232),(838,238),(834,290),(796,288))],2.5); e=lb[...,None]*np.array([.30,.95,1.9],np.float32)*(0 if OFF else 1); N=N*(1-lb[...,None]*.7*(0 if OFF else 1))+e; EM+=e*1.3
for sg,k in ((9,.30),(34,.30),(110,.34)): N+=cv2.GaussianBlur(EM,(0,0),sg)*k
N=N*(1-A)+S*A
N=N*1.22; N=N*(1+N/2.2)/(1+N); out=srgb(np.clip(N,0,1))
out=np.clip(out-.03,0,1)*1.05; out=out+.10*(out-.5)*(1-np.abs(2*out-1))*1.6; rng=np.random.default_rng(3); out+=rng.normal(0,.008,(h,Wd,1))
cv2.imwrite(W+('night_off.png' if OFF else 'night.png'),(np.clip(out,0,1)*255).astype(np.uint8)); cv2.imwrite(W+'skymask.png',(a*255).astype(np.uint8))
