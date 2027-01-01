"""Turns the working pictures into the web files in demo/ole-duffers-pub/i. python pack.py [frames]"""
import cv2, numpy as np, sys, os, glob, subprocess
W='/tmp/work/od/'; D='/home/claude/riverbend-web-co/demo/ole-duffers-pub/'; I=D+'i/'; T='/tmp/work/ent/as/'
def wp(n,im,q=80): cv2.imwrite(I+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q])
def rs(im,w): return cv2.resize(im,(w,round(im.shape[0]*w/im.shape[1])),interpolation=cv2.INTER_AREA if w<im.shape[1] else cv2.INTER_CUBIC)
if 'frames' in sys.argv:
    for k,src in (('w','wide'),('t','tall')):
        os.makedirs(D+'r/'+k,exist_ok=True)
        for p in sorted(glob.glob(W+f'f/{src}/*.png')):
            im=cv2.imread(p).astype(np.float32); b=cv2.GaussianBlur(np.clip(im-150,0,None),(0,0),14); im=np.clip(im+b*.5,0,255); rng=np.random.default_rng(1); im+=rng.normal(0,1.4,im.shape[:2])[...,None]
            cv2.imwrite(D+f'r/{k}/{int(os.path.basename(p)[:-4]):02d}.webp',np.clip(im,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,74 if k=='w' else 72])
    sys.exit()
on,off,day=[cv2.imread(W+n+'.png') for n in ('night','night_off','day')]
for n,a in (('house-on',on),('house-off',off)): wp(n,rs(a,1900),80 if 'on' in n else 72); wp(n+'-p',rs(a[:, 260:2000],1100),78)
wp('day',rs(day,1700),80); wp('day-s',rs(day,900),78)
H=day.shape[0]; P=day[430:H-30,1100:2186]; wp('patio',cv2.resize(P,(1086,round(P.shape[0]))),84); wp('patio-s',rs(P,760),80)
hw=cv2.imread(W+'src/heroW.png'); wp('room',cv2.GaussianBlur(rs(hw[:,620:1900],1280),(0,0),2.2),66); wp('room-p',cv2.GaussianBlur(rs(hw[520:,700:1400],700),(0,0),3),62)
# gallery pictures
def gal(n,im): wp(n,rs(im,min(1700,im.shape[1])),84); h,w=im.shape[:2]; t=4/3; c=im[:,int((w-h*t)/2):int((w+h*t)/2)] if w/h>t else im[int((h-w/t)/2):int((h+w/t)/2)]; wp(n+'-s',rs(c,760),80)
gal('g-building',day); gal('g-evening',on); gal('g-canopy',day[300:900,980:1830]); gal('g-patio',P)
lg=cv2.imread(W+'logo.png',-1); a=lg[...,3:]/255.; bk=np.full(lg.shape[:2]+(3,),(9,12,16),np.uint8); lgp=(lg[...,:3]*a+bk*(1-a)).astype(np.uint8); pad=cv2.copyMakeBorder(lgp,40,40,310,310,cv2.BORDER_CONSTANT,value=(9,12,16)); gal('g-barrel',pad)
f=W+'f/wide/0016.png'; f=f if os.path.exists(f) else sorted(glob.glob(W+'f/wide/*.png'))[-1]; gal('g-table',cv2.imread(f))
# board frame, pennants, bar
fr=cv2.imread(W+'frame.png',-1); wp('frame',fr,86); print('frame',fr.shape)
for n in ('packers','brewers','bucks','badgers'): wp('pn-'+n,cv2.resize(cv2.imread(W+f'pn_{n}.png',-1),(700,280),interpolation=cv2.INTER_AREA),86)
def warm(im,g=1.0): im=im[...,:3].astype(np.float32); l=im.mean(2,keepdims=True); im=l+(im-l)*.80; return np.clip(im*g,0,255).astype(np.uint8)
b=warm(cv2.imread(W+'bar-w.png')); wp('bar-w',rs(b,2000),76)
if os.path.exists(W+'bar-p.png'): b=warm(cv2.imread(W+'bar-p.png')); wp('bar-p',b[int(b.shape[0]*.34):],74)
# wall and header wood, slate
d=cv2.imread(T+'dark_wood/2k/dark_wood_diff_2k.jpg'); d=cv2.resize(d,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32); d=d*np.array([.62,.66,.74])*.60; wp('wood-nav',np.clip(d,0,255).astype(np.uint8),66)
d=cv2.imread(T+'weathered_brown_planks/2k/weathered_brown_planks_diff_2k.jpg'); d=cv2.rotate(cv2.resize(d,(1100,1100),interpolation=cv2.INTER_AREA),cv2.ROTATE_90_CLOCKWISE).astype(np.float32)*np.array([.26,.40,.60])*1.05; wp('pine',np.clip(d,0,255).astype(np.uint8),68)
r=np.random.default_rng(2); g=lambda sx,sy:(lambda q:(q-q.mean())/q.std())(cv2.GaussianBlur(np.tile(r.random((700,700),np.float32),(3,3)),(0,0),sigmaX=sx,sigmaY=sy)[700:1400,700:1400])
v=27+g(70,45)*3.2+g(26,8)*2.0+g(9,1.2)*1.3+np.clip(g(40,14),0,3)*1.6+r.normal(0,1.2,(700,700)); m=np.stack([v*.98,v*1.02,v*.96],2)
wp('slate',np.clip(m,0,255).astype(np.uint8),72)
q=g(1.1,.9)+g(7,5)*.35; al=np.clip(1.12-np.clip(q-.35,0,9)*.75,.18,1); wp('grain',np.dstack([np.full((700,700,3),255,np.uint8),(al*255).astype(np.uint8)])[:420,:420] if 0 else np.dstack([np.full((700,700,3),255,np.uint8),(al*255).astype(np.uint8)]),70)
for p in glob.glob(W+'o/*'): os.system(f'cp {p} {I}')
# share picture
o=cv2.resize(on[60:1204],(1200,630)) if 0 else rs(on,1200)[50:680]; l=cv2.resize(lg,(400,400),interpolation=cv2.INTER_AREA); a=l[...,3:]/255.; o=o.astype(np.float32); o[:,:460]*=np.linspace(.35,1,460)[None,:,None]; o[115:515,40:440]=l[...,:3]*a+o[115:515,40:440]*(1-a); cv2.imwrite(I+'og.jpg',o.astype(np.uint8),[1,84])
