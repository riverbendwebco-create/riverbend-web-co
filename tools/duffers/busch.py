"""Cuts the Busch Light can out of the brewer's retailer display picture, rebuilds the foot that the picture hides behind trees, and stands it on the bar.
python busch.py   (needs v2/busch4k.png and src/cans.webp in the work folder). Nothing on the label is redrawn."""
import cv2, numpy as np
W='/tmp/work/od/'; I='/home/claude/riverbend-web-co/demo/ole-duffers-pub/i/'
src=cv2.imread(W+'v2/busch4k.png').astype(np.float32)
CX=1909.; X0,X1,Y0,Y1=1560,2258,290,1690
a=src[Y0:Y1,X0:X1].copy(); H,Wd=a.shape[:2]; cx=CX-X0
ys=np.arange(H)+Y0
KY=[374,392,420,436,450,468,485,503,520,535,550,580,1575,1600,1625,1645,1658,1668]
KR=[262,268,269,268,274,284,294,306,316,322.5,327,331,331,326,308,284,268,256]
r=np.interp(ys,KY,KR)
xx=np.arange(Wd)-cx; u=xx[None,:]/r[:,None]
# foot: brushed metal taken from the can's own neck, stretched to the body width
def prof(y): return 1510-16*(xx/332)**2
nk=a[428-Y0:478-Y0]; nr=r[428-Y0:478-Y0]
foot=np.zeros_like(a); k=0
for y in range(1480-Y0,H):
    j=k%98; j=j if j<49 else 97-j; k+=1
    mx=(cx+u[y]*nr[j]*.985).astype(np.float32)[None]; foot[y]=cv2.remap(nk[j:j+1],mx,np.zeros_like(mx),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0]
yy=ys[:,None]
t=np.clip((yy-1590+16*u**2)/75,0,1); foot*=(0.93-.42*t**1.2+.22*np.exp(-((t-.10)/.07)**2))[...,None]
foot*=np.array([1.0,.985,.97])
m=np.clip((yy-prof(0)[None,:])/3+.5,0,1)[...,None]
# keep the real metal and lettering where no tree covers it
keep=np.clip(np.minimum((xx[None]+150)/26,(165-xx[None])/26),0,1)*np.clip((1578-yy)/10,0,1)
keep=cv2.GaussianBlur((keep*np.ones_like(u)).astype(np.float32),(0,0),4)[...,None]
a=a*(1-m)+(a*keep+foot*(1-keep))*m
al=np.clip((1-np.abs(u))*r[:,None]+.5,0,1)
top=376+10*(xx/270)**2+9*np.clip((np.abs(xx)-245)/25,0,1)**3; al*=np.clip(yy-top[None]+.5,0,1); bot=1668-13*np.clip(np.abs(xx)/256,0,1)**2; al*=np.clip(bot[None]-yy+.5,0,1)
# the tab, without the splash round it
tab=np.zeros((H,Wd),np.uint8); P=lambda q:np.array([[int((1540+x/2-X0)*16),int((270+y/2-Y0)*16)] for x,y in q])
cv2.fillPoly(tab,[P([(638,214),(641,160),(648,105),(668,82),(710,67),(752,62),(795,68),(838,84),(856,106),(866,160),(867,214)])],255,cv2.LINE_AA,4)
cv2.ellipse(tab,(int((1540+753/2-X0)*16),int((270+130/2-Y0)*16)),(int(91/2*16),int(40/2*16)),0,0,360,0,-1,cv2.LINE_AA,4)
cv2.ellipse(tab,(int((1540+760/2-X0)*16),int((270+213/2-Y0)*16)),(int(62/2*16),int(28/2*16)),0,0,360,0,-1,cv2.LINE_AA,4)
al=np.maximum(al,tab/255.); ed=np.clip(1-(1-np.abs(u))*r[:,None]/16,0,1)[...,None]; a*=1-.45*ed*(yy>440)[...,None]
a=np.clip(a,0,255)
# warm bar light: lit from the lamp on the left, darker toward the bottle
l=a.mean(2,keepdims=True); g=l+(a-l)*.90; g=255*(g/255)**1.16*np.array([.87,.92,.96]); g*=(1.0-.30*np.clip((u+.1),0,1)**1.3)[...,None]; g+=np.array([30,80,150])*(np.exp(-((u+.80)/.07)**2)*.30+np.exp(-((u-.90)/.05)**2)*.34)[...,None]*np.clip((yy-430)/60,0,1)[...,None]*np.clip((1600-yy)/60,0,1)[...,None]
can=np.dstack([np.clip(g,0,255),al*255]).astype(np.float32); can[...,:3]*=can[...,3:]/255
FT=1668-Y0
def stand(bg,cxp,base,w,out,q):
    """bg float picture, can centre, foot line and body width in pixels"""
    k=w/664.; c=cv2.resize(can,(round(Wd*k),round(H*k)),interpolation=cv2.INTER_AREA); h,ww=c.shape[:2]; x=round(cxp-cx*k); y=round(base-FT*k); Hb,Wb=bg.shape[:2]
    gy,gx=np.mgrid[0:Hb,0:Wb].astype(np.float32); dx=(gx-cxp)/w; dy=(gy-base)/w
    sh=.86*np.exp(-((dx/.47)**4+((dy+.010)/.050)**2))+.62*np.exp(-(((dx+.40)/.62)**2+((dy+.02)/.085)**2)); bg=bg*(1-np.clip(sh,0,.93))[...,None]
    rh=min(int(.62*w),Hb-base); rf=c[round(FT*k)-rh:round(FT*k)][::-1].copy(); rf=cv2.GaussianBlur(rf,(0,0),sigmaX=w*.014,sigmaY=w*.040)
    f=(.24*np.exp(-np.arange(rh)/(w*.26)))[:,None,None]; x0=max(0,x); x1=min(Wb,x+ww); t=bg[base:base+rh,x0:x1]; r_=rf[:,x0-x:x1-x]; t[:]=t*(1-r_[...,3:]/255*f*.5)+r_[...,:3]*f
    y0=max(0,y); t=bg[y0:y+h,x0:x1]; p=c[y0-y:y0-y+t.shape[0],x0-x:x1-x]; t[:]=t*(1-p[...,3:]/255)+p[...,:3]
    rng=np.random.default_rng(3); bg=bg+rng.normal(0,1.6,bg.shape[:2])[...,None]; cv2.imwrite(I+out+'.webp',np.clip(bg,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
S0=cv2.imread(W+'src/cans.webp'); K=2400/2048
def raise_(im,up):   # mirror the wall upward, but turn the lamp about its own middle so there is still one lamp
    o=cv2.copyMakeBorder(im,up,0,0,0,cv2.BORDER_REFLECT).astype(np.float32); cy=round(50*K); x=np.arange(im.shape[1]); w=(np.clip(np.minimum((x-455*K)/(40*K),(735*K-x)/(40*K)),0,1))[:,None]
    for j in range(1,up+1): o[up-j]=o[up-j]*(1-w)+im[min(im.shape[0]-1,2*cy+j)].astype(np.float32)*w
    return o
UP=90    # a little more wall above the bottle, so the page header does not cover the cap
stand(raise_(cv2.resize(S0,(2400,1350),interpolation=cv2.INTER_CUBIC),UP),round(1052*K),round(1033*K)+UP,round(290*K),'d-cans',80)
P0=cv2.imread(W+'v2/d-cans-p.webp'); best=None      # where the same bar sits in the tall picture
tp=S0[80:520,1230:1420]
for z in np.arange(.60,.80,.002):
    m=cv2.matchTemplate(P0,cv2.resize(tp,None,fx=z,fy=z,interpolation=cv2.INTER_AREA),cv2.TM_CCOEFF_NORMED); _,v,_,at=cv2.minMaxLoc(m)
    if best is None or v>best[0]: best=(v,z,at[0]-1230*z,at[1]-80*z)
print('tall match',best); _,z,ox,oy=best; J=1.5
stand(cv2.resize(P0,None,fx=J,fy=J,interpolation=cv2.INTER_CUBIC).astype(np.float32),round((1052*z+ox)*J),round((1033*z+oy)*J),round(290*z*J),'d-cans-p',78)
