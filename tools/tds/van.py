"""The van driving up to the house, for the T&D's Elite "Under New Ownership" section.
The van is the owners' own van photo put on a solid body, with its own turning wheels, on a street in front of the same house.
van.py <w|t> <out dir> plate      the street and house with no van
van.py <w|t> <out dir> frames     the van and its shadow only, one frame every 1/30 s (transparent)
van.py <w|t> <out dir> test:0,40  chosen frames
Then tools/tds/van_pack.py puts them together into a short video."""
import sys,os,math,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np,cv2
import house as H, bpy, scans
from mathutils import Vector
from mathutils.geometry import tessellate_polygon as tp
ROOT=os.environ.get('TDS_REPO','/home/claude/riverbend-web-co'); PHOTO=ROOT+'/demo/tds-elite-window-cleaning/img/van.webp'
PX=392.; GY=1077.; WR=152./PX; WHEEL=((504.,934.-9),(2059.,926.)); WID=2.0   # photo pixels per metre, ground line, tyre radius, wheel centres
FPS=30; RY=-19.4; VY=-19.85                                                              # middle of the lane the van uses
CAM=dict(w=((0,-44.5,1.72),(0,-19,2.55),17.6,.80),t=((0.,-42.,1.7),(0,-19,3.25),33.,.80))
STOP=dict(w=2.35,t=0.)       # where the middle of the van comes to rest
OUTLINE=[(157,263),(260,251),(700,246),(1200,245),(1600,249),(1670,257),(1714,268),(1748,287),(1869,388),(1996,508),(2030,519),(2061,527),(2172,545),(2253,562),(2283,580),(2304,608),(2320,658),(2322,757),(2358,771),(2372,797),(2371,853),(2353,885),(2332,909),(2232,932),(2229,900),(1873,900),(1800,939),(760,939),(700,925),(327,925),(150,921),(124,932),(28,923),(13,895),(10,853),(28,825),(41,815),(38,700),(33,640),(36,557),(44,493),(56,417),(68,333),(87,288),(108,268)]
def drive(kind):
    """position along the street for every frame: steady, then a smooth brake to a stop, and the nose dip that goes with it"""
    v=5.6; tb=2.35; t0=.95 if kind=='w' else .75; d=lambda t:v*t if t<t0 else v*t0+v*tb*(lambda k:k-k**3+k**4/2)(min(1,(t-t0)/tb)); N=int((t0+tb+.95)*FPS); X=np.array([d(i/FPS) for i in range(N+1)]); X=X-X[-1]+STOP[kind]
    pit=[0.];vel=0.; a=np.gradient(np.gradient(X,1/FPS),1/FPS); sub=8
    for i in range(1,N+1):
        p=pit[-1]
        for _ in range(sub): f=-a[i]*.0030-p; vel+=(f*95-vel*9.5)/FPS/sub; p+=vel/FPS/sub
        pit.append(p)
    return X,np.array(pit)
def fixphoto():
    im=cv2.imread(PHOTO); im=im.astype(np.float32); y0,y1,xa,xb=236,301,778,880   # a smudge across the roof line in the photo
    a=im[y0:y1,xa-14:xa].mean(1);b=im[y0:y1,xb:xb+14].mean(1); k=np.linspace(0,1,xb-xa)[None,:,None]; im[y0:y1,xa:xb]=a[:,None]*(1-k)+b[:,None]*k+np.random.default_rng(1).normal(0,.8,(y1-y0,xb-xa,1))
    hh,ww=im.shape[:2]; yy,xx=np.mgrid[0:hh,0:ww]; gl=np.zeros((hh,ww),np.uint8); P=np.array([(1512,322),(1530,312),(1690,311),(1740,340),(1826,410),(1812,420),(1808,508),(1510,508)]); cv2.fillPoly(gl,[P],255); g=im[...,1]; bright=((g>118)&(gl>0)).astype(np.float32); bright=cv2.GaussianBlur(bright,(0,0),2.2)[...,None]; im=im*(1-bright)+(im*.22+np.array([26,24,18],np.float32))*bright
    for cx,cy in WHEEL: d=np.hypot(xx-cx,yy-cy); m=np.clip((168-d)/5,0,1)*(yy>775)[...]; im=im*(1-m[...,None])+np.array([6,6,6])*m[...,None]
    bot=(yy>918)&(xx>690)&(xx<1880); im[bot]=np.array([10,10,10]); im[(yy>917)&(xx>126)&(xx<340)]=12
    lm=im.mean(2,keepdims=True)/255; im=im*(1-.38*np.clip((.72-lm)/.72,0,1)); cv2.imwrite('/tmp/tds_van_body.png',im.clip(0,255).astype(np.uint8)); s=cv2.imread(PHOTO); cx,cy=WHEEL[0]; r=156; w=cv2.resize(s[int(cy-r):int(cy+r),int(cx-r):int(cx+r)],(900,900),interpolation=cv2.INTER_CUBIC).astype(np.float32); y,x=np.mgrid[0:900,0:900]; rr=np.hypot(x-450,y-450)/450; tyre=(rr>.60); ang=np.arctan2(y-450,x-450)
    lum=w.mean(2); prof=np.array([np.median(lum[(rr>q-.01)&(rr<q+.01)&(ang<0)]) for q in np.linspace(.6,.985,24)]); base=np.interp(rr,np.linspace(.6,.985,24),prof); tread=1+.35*np.sign(np.sin(ang*46))*np.clip((rr-.92)/.05,0,1); letters=1+.10*np.clip(np.sin(ang*5)*3,0,1)*np.exp(-((rr-.78)/.05)**2); w[tyre]=(np.clip(base*.72,8,60)*tread*letters)[tyre][:,None]*np.array([1.03,1,.98]); cv2.imwrite('/tmp/tds_wheel.png',w.clip(0,255).astype(np.uint8))
def paint(name,f,rough=.30,coat=.28,gain=.74,spec=.35,dim=None):
    m,n=H.nt(name); L=n.links.new; o=H.N(n,'OutputMaterial'); p=H.N(n,'BsdfPrincipled'); t=H.img(n,f,ext='EXTEND'); u=H.N(n,'UVMap',uv_map='uv'); L(u.outputs[0],t.inputs[0]); v=H.N(n,'VectorMath',operation='SCALE'); v.inputs['Scale'].default_value=gain; L(t.outputs[0],v.inputs[0]); L(v.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=rough; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.06; p.inputs['Specular IOR Level'].default_value=spec; L(p.outputs[0],o.inputs[0]); return m
def van(S):
    """returns the body (pitches) and the four wheels (turn). x forward, near side at y=0, far side at y=WID"""
    fixphoto(); hh,ww=1220.,2408.; body=paint('van',"/tmp/tds_van_body.png"); wh=paint('wheel','/tmp/tds_wheel.png',.55,.12,.95,.35); blk=H.principled('vblack',(.011,.011,.012),.45,.4); gls=H.principled('vglass',(.010,.013,.015),.05,.8,coat=1); alu=H.principled('valu',(.62,.63,.64),.34,.5,metal=1); chrome=H.principled('chrome',(.55,.55,.55),.16,.5,metal=1); wht=H.principled('vwhite',(.66,.68,.71),.25,.45,coat=.6); red=H.principled('vred',(.30,.01,.01),.2,.5,coat=1); amb=H.principled('vamb',(.75,.20,.01),.2,.5,coat=1); lamp=H.principled('vlamp',(.45,.47,.48),.08,.8,coat=1)
    MX=(10+2372)/2; W=lambda x,y:((x-MX)/PX,(GY-y)/PX)
    # smooth, evenly spaced outline
    P=np.array(OUTLINE,float); Q=[]
    for a,b in zip(P,np.roll(P,-1,0)): k=max(1,int(np.hypot(*(b-a))/18)); Q+=[a+(b-a)*i/k for i in range(k)]
    Q=np.array(Q); keep=Q.copy()
    for _ in range(3): Q=.25*np.roll(Q,1,0)+.5*Q+.25*np.roll(Q,-1,0)
    from shapely.geometry import Polygon,box as sbox; from shapely.ops import triangulate
    arch=[Polygon([(cx+r*math.cos(a),min(cy+r*math.sin(a),2000)) for a in np.linspace(0,2*math.pi,121)[:-1]]).union(sbox(cx-r,cy,cx+r,2000)) for cx,cy,r in ((508,908,180),(2042,893,176))]; poly=Polygon(Q).buffer(0)
    for a in arch: poly=poly.difference(a)
    poly=max(poly.geoms,key=lambda g:g.area) if poly.geom_type!='Polygon' else poly; E=np.array(poly.segmentize(16).exterior.coords)[:-1]; Q=E; n=len(Q); d=np.roll(Q,-1,0)-Q; ar=((Q[:,0]*np.roll(Q[:,1],-1)-np.roll(Q[:,0],-1)*Q[:,1]).sum())
    tn=np.roll(Q,-1,0)-np.roll(Q,1,0); nr=np.stack([tn[:,1],-tn[:,0]],1)*(1 if ar>0 else -1); nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-9
    inar=np.array([any(a.exterior.distance(__import__('shapely').Point(q))<2.5 for a in arch) for q in Q]); BZ=[0,1.02,1.25,1.5,1.75,2.0,3.]; BL=[0,0,.008,.022,.044,.075,.15]
    lean=lambda z:np.interp(z,BZ,BL); V=[];UV=[];F=[];MI=[]; rings=[(8,0.),(3.5,.006),(1.2,.022),(0,.05),(0,.16),(0,WID-.16),(0,WID-.05),(3.5,WID-.006),(8,WID)]
    for ins,y in rings:
        q=Q-nr*ins; uvq=Q-nr*max(9,ins+4); x,z=W(q[:,0],q[:,1]); l=lean(z); V.append(np.stack([x,y+(l if y<WID/2 else -l),z],1)); UV.append(np.stack([uvq[:,0]/ww,1-uvq[:,1]/hh],1))
    i=np.arange(n); j=(i+1)%n
    for k in range(len(rings)-1): F.append(np.stack([k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i],1)); MI.append(np.where(inar&np.roll(inar,-1)&(k>1),1,0))
    parts=[H.mk('body',np.concatenate(V),np.concatenate(F),body,uv=np.concatenate(UV),mats=[body,blk],mi=np.concatenate(MI))]
    # the two sides, cut in level strips so each strip is flat and follows the curve of the body
    inn=Polygon(Q-nr*8).buffer(0); V=[];UV=[];F=[];k=0
    for za,zb in zip(BZ[:-1],BZ[1:]):
        st=inn.intersection(sbox(-100,GY-zb*PX,3000,GY-za*PX)); 
        for g in getattr(st,'geoms',[st]):
            if g.is_empty or g.geom_type!='Polygon' or g.area<4: continue
            e=np.array(g.exterior.coords)[:-1]; t=np.array(tp([[Vector((a,b,0)) for a,b in e]]),np.int32); x,z=W(e[:,0],e[:,1])
            for y in (0,WID): V.append(np.stack([x,y+(lean(z) if y==0 else -lean(z)),z],1)); UV.append(np.stack([e[:,0]/ww,1-e[:,1]/hh],1)); F.append(t+k); k+=len(e)
    parts.append(H.mk('sides',np.concatenate(V),np.concatenate(F),body,uv=np.concatenate(UV)))
    def box(x,y,z,dx,dy,dz,m,bev=.012): q=H.Quads(); q.box((x,y,z),(dx,0,0),(0,dy,0),(0,0,dz)); o=q.make('vb',m,bev); parts.append(o); return o
    def slab(p,q,y0,y1,off,m):   # a panel lying on the sloped front, between two outline points
        a,b=np.array(W(*p)),np.array(W(*q)); d=b-a; no=np.array([-d[1],d[0]]); no/=np.linalg.norm(no); no*=np.sign(no[0]) if abs(no[0])>.2 else np.sign(no[1]); g=lambda k,y:(k[0]+no[0]*off,y,k[1]+no[1]*off); parts.append(H.mk('slab',[g(a,y0),g(b,y0),g(b,y1),g(a,y1)],[np.array([[0,1,2,3]])],m))
    slab((1768,300),(1986,500),.16,WID-.16,.012,gls); xf,_=W(2322,0); z=lambda y:(GY-y)/PX
    box(xf-.05,.30,z(748),.062,WID-.6,z(600)-z(748),blk); [box(xf+.002,.34,z(620+k*34),.016,WID-.68,.035,chrome,.006) for k in range(4)]
    for y in (.10,WID-.34): box(xf-.05,y,z(660),.064,.24,z(606)-z(660),lamp); box(xf-.05,y,z(742),.062,.24,z(700)-z(742),amb)
    xr,_=W(38,0)
    for y in (.16,1.04): box(xr-.004,y,z(480),.03,.80,z(312)-z(480),gls)
    for y in (.02,WID-.12): box(xr-.012,y,z(560),.05,.10,z(415)-z(560),red)
    box(*W(1300,935)[:1],.3,.24,2.2,1.4,.2,blk); box(W(420,0)[0],.3,.24,2.2,1.4,.2,blk)      # frame and axles underneath
    box(W(1809,0)[0],-.21,z(545),.10,.20,z(410)-z(545),blk,.03); box(W(1809,0)[0]+.012,-.20,z(538),-.02,.17,z(420)-z(538),gls,.004)      # near mirror stands off the door
    for cx,cy in WHEEL: box(W(cx-200,0)[0],.42,.30,400/PX,WID-.84,.72,blk)      # inside of the wheel wells
    # roof rack
    zr=z(229)
    for y in (.20,WID-.22): box(W(183,0)[0],y,zr-.016,(1742-183)/PX,.035,.032,alu,.006)
    for x in (222,1030,1440,1697):
        box(W(x,0)[0]-.02,.18,zr-.006,.04,WID-.36,.03,alu,.006)
        for y in (.17,WID-.23): box(W(x,0)[0]-.035,y,z(262),.07,.06,zr-z(262),alu,.006); box(W(x,0)[0]-.022,y+.01,zr,.04,.02,.17,wht,.004)
    root=bpy.data.objects.new('vanbody',None); S.collection.objects.link(root); root.location=(0,0,WR)
    for o in parts: o.location=(0,0,-WR); o.parent=root
    ws=[]
    for cx,cy in WHEEL:
        x=W(cx,0)[0]
        for near in (1,0):
            R0=np.array([0,.10,.24,.40,.56,.595,.62,.72,.86,.95,1.,1.]); dp=np.array([.006,.012,.034,.050,.034,.016,.020,.004,.0,.012,.040,.24]); a=np.linspace(0,2*np.pi,73)[:-1]; v=np.concatenate([np.stack([np.cos(a)*r*WR,np.full(72,d),np.sin(a)*r*WR],1) for r,d in zip(R0,dp)]); uv=np.concatenate([np.stack([.5+np.cos(a)*min(r,.985)*.5,.5+np.sin(a)*min(r,.985)*.5],1) for r in R0]); q=np.arange(72*len(R0)).reshape(len(R0),72); e=np.roll(q,-1,1); o=H.mk('wheel',v,np.stack([q[:-1],e[:-1],e[1:],q[1:]],-1).reshape(-1,4),wh,uv=uv,smooth=True)
            p=bpy.data.objects.new('hub',None); S.collection.objects.link(p); p.location=(x,.035 if near else WID-.035,WR); p.rotation_euler=(0,0,0 if near else math.pi); o.parent=p; ws.append((o,p,1 if near else -1))
    return root,ws
def street(S,M,holdout=False):
    y0,y1=(RY-1.9,RY+5.2) if not holdout else (RY-16,RY+18); rd=H.scan('road',scans.acg('materials-road','Road012A'),tint=False,nrm=.9,rough=(.6,1),spec=.3,gain=.95)
    xs=np.arange(-70,70.1,.5); ys=np.linspace(y0,y1,29); X,Y=np.meshgrid(xs,ys); cr=.055*(0 if holdout else 1)*(1-((Y-(y0+y1)/2)/((y1-y0)/2))**2); Zg=cr-.0; V=np.stack([X,Y,Zg],-1).reshape(-1,3); i=np.arange(X.size).reshape(X.shape); u=np.stack([X/3.2,Y/3.2],-1).reshape(-1,2); r=H.mk('street',V,np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),rd,uv=u,smooth=True)
    if holdout: return r
    C=H.Quads()
    for y,s in ((y0,-1),(y1,1)):
        for k in range(-23,24): x=k*3.; C.box((x+.004,y if s>0 else y-.16,-.05),(2.992,0,0),(0,.16,0),(0,0,.17)); C.box((x+.004,y-.42 if s>0 else y,-.05),(2.992,0,0),(0,.42,0),(0,0,.062+.0))
    C.make('curb',M['conc'],.012); return r
if __name__=='__main__':
    KIND,OUT,WHAT=sys.argv[1:4]; os.makedirs(OUT,exist_ok=True); SIZE=(1280,720) if KIND=='w' else (640,1280); X,PIT=drive(KIND); pos,look,fov,ex=CAM[KIND]
    if WHAT=='info': print(len(X),X[0],X[-1]); sys.exit()
    if WHAT=='plate':
        bed,paved,gz=H.bed,H.paved,H.gz; band=lambda x,y:(y>RY-2.55)&(y<RY+5.85)
        H.paved=lambda x,y,m=0:paved(x,y,m)|band(x,y)|(y<-60)&False; H.gz=lambda x,y:np.where((np.abs(y-RY-1.65)<4.35),-.06,gz(x,y)*np.clip((np.abs(y-RY-1.65)-4.35)/3,0,1)+.10*np.clip(1-(np.abs(y-RY-1.65)-4.35)/6,0,1))
        S,M,GL=H.build(tex=OUT); street(S,M); [setattr(GL[k].node_tree.nodes['state'].outputs[0],'default_value',0) for k in ('w1','w2','w3')]
    elif WHAT=='fg':   # planting close to the camera that the van passes behind
        bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; H.light(S); LB=H.Leafs('LeafSet002',cup=.55,bend=.16,simp=.003); m=H.leafscan('a',LB.base,(.46,.60,.46),.26,.34,.5,.8); bk=H.principled('b',(.115,.09,.068),.95); tw=H.principled('c',(.018,.022,.010),.95); og=H.leafmat('orn',[(.07,.11,.03),(.15,.19,.05),(.27,.27,.10)],.4,.5); pm=H.leafmat('plume',[(.36,.27,.14),(.50,.40,.23)],.5,.8,.1)
        A=H.coll('A',H.ornamental('A',og,pm,3)); B=H.coll('B',H.shrub('B',LB,m,bk,tw,5,r=.44,h=.74,lobes=7,n=4600)); C=H.coll('C',H.shrub('C',LB,m,bk,tw,8,r=.40,h=.62,lobes=6,n=4000,loose=.2)); e=math.tan(math.radians(CAM[KIND][2])/2)*SIZE[0]/SIZE[1]; q=lambda c,f,d,s,k: H.inst(c,(f*e*d,CAM[KIND][0][1]+d,-.02),k,s)
        q(A,-.93,12.5,1.05,.4); q(B,-.80,12.9,.95,1.); q(C,-1.02,11.8,1.,2.); q(C,.97,12.2,.9,.3) if KIND=='w' else 0
    else: bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; H.light(S); g=street(S,{},True); g.is_shadow_catcher=True
    cam=H.camera(S); H.aim(cam,pos,look,fov); S.view_settings.exposure=ex
    if WHAT=='plate': H.cycles(S,*[k*5//4 for k in SIZE],26); S.view_settings.exposure=ex; S.render.filepath=f'{OUT}/plate.png'; bpy.ops.render.render(write_still=True); sys.exit()
    if WHAT=='fg': H.cycles(S,*[k*5//4 for k in SIZE],64); S.view_settings.exposure=ex; S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; S.render.filepath=f'{OUT}/fg.png'; bpy.ops.render.render(write_still=True); sys.exit()
    root,ws=van(S); par=bpy.data.objects.new('van',None); S.collection.objects.link(par); par.location=(0,VY,.036); root.parent=par
    for o,p,s in ws: p.parent=par
    # the street trees that shade the plate shade the van too
    if os.path.exists('/tmp/tds_shade.npy'): pass
    for f in range(len(X)):
        x=X[f]; par.location.x=x; par.keyframe_insert('location',frame=f); root.rotation_euler=(0,PIT[f],0); root.keyframe_insert('rotation_euler',frame=f); root.location=(0,0,WR-abs(PIT[f])*.25); root.keyframe_insert('location',frame=f)
        for o,p,s in ws: o.rotation_euler=(0,s*(x-X[-1])/WR+(.3 if p.location.x>0 else 0),0); o.keyframe_insert('rotation_euler',frame=f)
    H.cycles(S,*[k*5//4 for k in SIZE],14,.03); S.view_settings.exposure=ex; S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; S.render.use_motion_blur=True; S.render.motion_blur_shutter=.30; S.render.fps=FPS; S.cycles.max_bounces=3; S.cycles.diffuse_bounces=1; S.cycles.glossy_bounces=2
    L=list(range(len(X))) if WHAT=='frames' else [int(k) for k in WHAT[5:].split(',')]
    for f in L:
        o=f'{OUT}/v{f:03d}.png'
        if os.path.exists(o) and WHAT=='frames': continue
        if WHAT=='frames' and f and abs(X[f]-X[f-1])<2e-5 and abs(PIT[f]-PIT[f-1])<2e-5: continue
        t=time.time(); hw=math.tan(math.radians(fov)/2)*SIZE[0]/SIZE[1]*(VY-pos[1]); S.render.use_border=True; S.render.use_crop_to_border=False; S.render.border_min_x=max(0,.5+(X[f]-5.2)/hw/2); S.render.border_max_x=min(1,.5+(X[f]+4.0)/hw/2); S.render.border_min_y=.10 if KIND=='w' else .06; S.render.border_max_y=.50 if KIND=='w' else .49; 
        if S.render.border_max_x-S.render.border_min_x<.03: continue        # not on the screen yet
        S.frame_set(f); S.render.filepath=o; bpy.ops.render.render(write_still=True); print('v',f,round(time.time()-t,1),flush=True)
