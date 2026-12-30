"""Cuts each front-entry photo into layers by distance (plants, porch, planters, wall with the doorway cut out, door leaves) and fills in what was behind them.
python entry.py SRC_DIR ROOM_DIR   writes demo/wausau-homes-preview/img/in/*.webp and data/entry.json   (free: opencv-python-headless)"""
import sys,os,json,glob,numpy as np,cv2
SRC,ROOM=sys.argv[1:3]; ONLY=sys.argv[3:]; H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/'); O=H+'wausau-homes-preview/img/in/'; os.makedirs(O,exist_ok=True)
D=dict(
 farm=dict(open=(488,313,722,691),split=577,mirror=1,tile=[((398,228,486,612),(738,352,798,506)),((742,228,962,612),(738,352,798,506)),((398,606,486,700),(958,622,1050,700)),((742,606,962,700),(958,622,1050,700))],
  post=[[(392,238),(660,0),(745,0),(1048,238),(1028,268),(955,250),(950,722),(886,722),(893,350),(903,346),(800,230),(575,228),(486,335),(484,700),(425,700),(427,225),(396,250)],[(600,215),(665,215),(665,302),(600,302)]],
  pot=[(418,530,562,738),(758,512,892,722)],plant=[(222,670,390,866),(398,665,548,874),(82,615,232,812),(1088,655,1168,812),(648,808,732,874)]),
 ranch=dict(open=(416,270,742,649),split=580,
  post=[[(66,198),(445,0),(700,0),(1022,196),(1022,222),(912,205),(912,498),(948,500),(948,680),(793,680),(800,500),(830,498),(830,212),(232,216),(232,500),(270,505),(272,672),(115,672),(120,505),(152,500),(152,222),(85,224)]],
  pot=[],plant=[(998,512,1168,775),(0,562,88,706),(0,700,152,764),(742,695,850,757)]),
 craft=dict(open=(520,207,747,618),hinge='r',tile=[((60,112,240,456),(228,196,362,440)),((846,112,1004,452),(228,196,362,440)),((30,452,268,700),(262,506,330,600)),((812,452,1030,668),(262,506,330,600))],
  post=[[(0,0),(1168,0),(1168,108),(976,108),(998,446),(1026,448),(1012,665),(824,665),(822,452),(850,442),(880,112),(208,122),(233,455),(260,462),(250,700),(150,765),(48,765),(40,460),(72,452),(100,148),(0,146)]],
  pot=[(283,450,474,656),(724,438,836,656)],plant=[(842,618,1112,802),(1018,508,1168,768),(0,664,58,784)]),
 family=dict(open=(474,210,627,599),hinge='l',
  post=[[(0,0),(1168,0),(1168,152),(960,150),(870,150),(868,465),(898,468),(890,636),(780,636),(776,468),(808,465),(805,150),(474,146),(474,465),(507,468),(498,640),(385,640),(378,468),(410,465),(412,142),(340,138),(0,128)]],
  pot=[],plant=[(196,606,312,728),(46,650,184,764),(406,620,548,738),(912,512,1168,718),(0,536,94,706)]),
 chalet=dict(open=(503,226,724,690),hinge='r',post=[[(0,0),(925,0),(927,100),(900,106),(0,112)]],pot=[],plant=[(1006,580,1184,806),(80,708,170,784)],erase=[(346,592,412,716)]),
 modern=dict(open=(644,274,916,880),hinge='r',post=[[(200,0),(1222,0),(1218,48),(1112,228),(438,232),(200,86)]],pot=[],plant=[]))
def polymask(s,ps,f=1.2):
    m=np.zeros(s,'uint8')
    for p in ps: cv2.fillPoly(m,[np.array(p,'int32')],255,cv2.LINE_AA)
    return cv2.GaussianBlur(m,(0,0),f)
def cut(im,rs):
    """plants and planters: colour cut inside each box"""
    M=np.zeros(im.shape[:2],'uint8')
    for x0,y0,x1,y1 in rs:
        p=26; X0,Y0,X1,Y1=max(0,x0-p),max(0,y0-p),min(im.shape[1],x1+p),min(im.shape[0],y1+p); c=im[Y0:Y1,X0:X1]; m=np.full(c.shape[:2],cv2.GC_BGD,'uint8'); m[y0-Y0:y1-Y0,x0-X0:x1-X0]=cv2.GC_PR_FGD
        h,w=y1-y0,x1-x0; yy,xx=np.mgrid[0:h,0:w]; e=((xx/w-.5)/.26)**2+((yy/h-.56)/.32)**2<1; q=m[y0-Y0:y1-Y0,x0-X0:x1-X0]; q[e]=cv2.GC_FGD
        cv2.grabCut(c,m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); g=((m==1)|(m==3)).astype('uint8')*255; g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((3,3),'uint8')); n,l,st,_=cv2.connectedComponentsWithStats(g)
        for i in range(1,n):
            if st[i,4]<160: g[l==i]=0
        M[Y0:Y1,X0:X1]=np.maximum(M[Y0:Y1,X0:X1],g)
    return cv2.GaussianBlur(M,(0,0),.9)
def fill(im,m):
    """boards and stone run sideways, so each row is carried across the gap from both sides, with its own grain put back"""
    a=im.astype('float32'); o=a.copy(); hole=cv2.dilate((m>12).astype('uint8'),np.ones((17,17),'uint8'))>0; h,w=hole.shape; low=cv2.GaussianBlur(a,(0,0),6); det=(a-low).clip(-13,13)
    for y in range(h):
        r=hole[y]; 
        if not r.any(): continue
        d=np.diff(np.concatenate([[0],r.astype('int8'),[0]])); 
        for s,e in zip(np.where(d==1)[0],np.where(d==-1)[0]):
            L=a[y,max(0,s-16):s].mean(0) if s>3 else None; Rr=a[y,e:e+16].mean(0) if e<w-3 else None
            if L is None and Rr is None: continue
            if L is None: L=Rr
            if Rr is None: Rr=L
            t=np.linspace(0,1,e-s)[:,None]; t=t*t*(3-2*t); o[y,s:e]=L*(1-t)+Rr*t; n=e-s; src=(s-1-np.arange(n)) if s>=n else (e+np.arange(n)); src=np.clip(src,0,w-1); src=np.where(hole[y,src],np.clip(s-1-(np.arange(n)%max(1,min(s,60))),0,w-1),src); o[y,s:e]+=det[y,src]*.8
    k=cv2.GaussianBlur(hole.astype('float32'),(0,0),1.5)[...,None]; s=cv2.GaussianBlur(o,(0,0),sigmaX=.6,sigmaY=1.6); o=np.where(hole[...,None],s,o); return (a*(1-k)+o*k).clip(0,255).astype('uint8')
def tile(im,m,ts):
    """clean siding from another part of the same wall, mirrored to size, with the light of the place it goes to"""
    a=im.astype('float32'); hole=cv2.GaussianBlur(cv2.dilate((m>12).astype('float32'),np.ones((13,13))),(0,0),2)
    for (x0,y0,x1,y1),(u0,v0,u1,v1) in ts:
        s=a[v0:v1,u0:u1]; H,W=y1-y0,x1-x0; ty=np.abs((np.arange(H)+(v1-v0))%(2*(v1-v0))-(v1-v0)); ty=np.clip(ty,0,v1-v0-1); tx=np.clip(np.abs((np.arange(W)+(u1-u0))%(2*(u1-u0))-(u1-u0)),0,u1-u0-1); t=s[ty][:,tx]
        sh=np.linspace(1.0,1.0,H)[:,None,None]; w=np.ones((H,W),'float32'); w=cv2.GaussianBlur(cv2.copyMakeBorder(w[6:-6,6:-6],6,6,6,6,cv2.BORDER_CONSTANT,value=0),(0,0),3)*hole[y0:y1,x0:x1]; a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*(1-w[...,None])+t*sh*w[...,None]
    return a.clip(0,255).astype('uint8')
def sharp(im): b=cv2.GaussianBlur(im,(0,0),1.6); return cv2.addWeighted(im,1.45,b,-.45,0)
def save(n,im,a=None,q=84):
    if a is not None: im=np.dstack([im,a])
    cv2.imwrite(O+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q])
out={}
for i,d in D.items():
    if ONLY and i not in ONLY: continue
    f=(H+'home-design-construction/img/m_door.webp') if i=='modern' else glob.glob(f'{SRC}/{i}.*')[0]; im=cv2.imread(f)
    if i!='modern': im=cv2.bilateralFilter(im,5,14,3)
    if d.get('erase'): im=fill(im,(lambda m:[m.__setitem__((slice(b,e),slice(a,c)),255) for a,b,c,e in d['erase']] and m)(np.zeros(im.shape[:2],'uint8')))
    im=sharp(im) if i!='modern' else im; h,w=im.shape[:2]; x0,y0,x1,y1=d['open']; L={}
    plant=cut(im,d['plant']); s1=fill(im,plant); pot=cut(s1,d['pot']) if d['pot'] else None; s2=fill(s1,pot) if pot is not None else s1; post=polymask((h,w),d['post']); allm=np.maximum(post,np.maximum(plant,pot if pot is not None else 0)); wall=fill(s2,post); wall=tile(wall,allm,d['tile']) if d.get('tile') else wall
    if d['plant']: save(i+'_plant',im,plant)
    if pot is not None: save(i+'_pot',s1,pot); L['pot']=1
    save(i+'_post',s2,post)
    # door leaves, from the picture with everything in front of them taken away
    leaf=wall if not d.get('mirror') else im
    if d.get('split'):
        s=d['split']; r=im[y0:y1,s:x1]; l=r[:,::-1] if d.get('mirror') else im[y0:y1,x0:s]; save(i+'_dl',l); save(i+'_dr',r)
    else: save(i+'_d'+d['hinge'],(wall if i!='modern' else im)[y0:y1,x0:x1])
    a=np.full((h,w),255,'uint8'); a[y0:y1,x0:x1]=0; a=cv2.GaussianBlur(a,(0,0),.7); save(i+'_wall',wall,a)
    out[i]=dict(w=w,h=h,o=d['open'],s=d.get('split',0),g=d.get('hinge',''),pot=1 if pot is not None else 0,pl=1 if d['plant'] else 0)
    if i=='modern': pass
    elif os.path.exists(f'{ROOM}/{i}_room.png'):
        r=cv2.imread(f'{ROOM}/{i}_room.png'); r=cv2.resize(r,(1600,round(1600*r.shape[0]/r.shape[1])),interpolation=cv2.INTER_LANCZOS4); save(i+'_room',r,None,82); n=cv2.imread(f'{ROOM}/{i}_near.png',-1); n=cv2.resize(n,(1600,r.shape[0]),interpolation=cv2.INTER_AREA); save(i+'_near',n[...,:3],n[...,3],82)
    # contact sheet for checking
    chk=np.full((h,w,3),(200,60,200),'uint8').astype('float32')
    def ov(b,p,al): al=al.astype('float32')[...,None]/255; return b*(1-al)+p*al
    c1=ov(chk,wall,a); c2=ov(chk,s2,post); c2=ov(c2,s1,pot) if pot is not None else c2; c2=ov(c2,im,plant); cv2.imwrite(f'/tmp/work/dr/c_{i}.jpg',np.hstack([c1,c2]))
p=H+'wausau-homes-preview/data/entry.json'; old=json.load(open(p)) if os.path.exists(p) else {}; old.update(out); json.dump(old,open(p,'w'),separators=(',',':')); print(out,sum(os.path.getsize(q) for q in glob.glob(O+'*'))/1e6)
