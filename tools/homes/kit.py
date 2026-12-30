"""Shared building kit for entrance.py: photographic materials (Poly Haven, CC0), timber, siding, stone laid one by one, doors with real joinery, plants.
Everything is in metres. x runs across the front of the home, y goes into the house (the outside face of the door wall is y = 0), z is up (the porch floor is z = 0)."""
import bpy,os,math,random,numpy as np
from mathutils import Vector,Matrix,noise
AS=os.environ.get('HOME_ASSETS','/tmp/work/ent/as')+'/'; pi=math.pi; R=random.Random(11)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
G={}; cur=['wall']; PROX={}
def group(n): cur[0]=n; G.setdefault(n,[])
def add(o,m=None):
    if m is not None and hasattr(o.data,'materials'): o.data.materials.append(m)
    S.collection.objects.link(o); G.setdefault(cur[0],[]).append(o); return o
def prox(layer,*q):
    """a flat piece the page uses to hang the finished picture on: 4 corners"""
    PROX.setdefault(layer,[]).append([[round(float(c),3) for c in p] for p in q])
def pbox(layer,x0,x1,y0,y1,z0,z1,faces='fltrb'):
    F=dict(f=((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)),l=((x0,y1,z0),(x0,y0,z0),(x0,y0,z1),(x0,y1,z1)),r=((x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)),t=((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)),b=((x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)))
    for f in faces: prox(layer,*F[f])
# ---------- materials
def img(n,k,data=False):
    p=f'{AS}{n}/2k/{n}_{k}_2k.jpg'; i=bpy.data.images.load(p,check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
def pbr(name,size=1.,tint=None,sat=1.,val=1.,rough=1.,nor=1.,vary=0.,rot=False,mix=0.,ro=None,hue=.5,coat=0,rnd=True):
    """photographed material. size = metres one photo covers, tint+mix = pull the photo toward a colour, vary = every piece its own shade, rot = turn the grain"""
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; N,L=t.nodes,t.links; b=N['Principled BSDF']
    uv=N.new('ShaderNodeUVMap'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size,)*3; mp.inputs['Rotation'].default_value=(0,0,pi/2 if rot else 0); L.new(uv.outputs[0],mp.inputs[0])
    if rnd:
        oi=N.new('ShaderNodeObjectInfo'); cb=N.new('ShaderNodeCombineXYZ'); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=7.31; L.new(oi.outputs['Random'],cb.inputs[0]); L.new(oi.outputs['Random'],mu.inputs[0]); L.new(mu.outputs[0],cb.inputs[1]); L.new(cb.outputs[0],mp.inputs['Location'])
    def T(k,data): i=N.new('ShaderNodeTexImage'); i.image=img(name.split('|')[0],k,data); L.new(mp.outputs[0],i.inputs[0]); return i.outputs[0]
    c=T('diff',False); h=N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=val; h.inputs['Hue'].default_value=hue; L.new(c,h.inputs['Color'])
    if vary:
        oi=N.new('ShaderNodeObjectInfo'); q=N.new('ShaderNodeMapRange'); q.inputs[3].default_value=val*(1-vary); q.inputs[4].default_value=val*(1+vary); L.new(oi.outputs['Random'],q.inputs[0]); L.new(q.outputs[0],h.inputs['Value'])
    c=h.outputs[0]
    if tint:
        x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[0].default_value=mix; L.new(c,x.inputs[6]); x.inputs[7].default_value=(*tint,1); c=x.outputs[2]
    L.new(c,b.inputs['Base Color'])
    if ro is None:
        r=T('rough',True); q=N.new('ShaderNodeMath'); q.operation='MULTIPLY'; q.inputs[1].default_value=rough; q.use_clamp=True; L.new(r,q.inputs[0]); L.new(q.outputs[0],b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value=ro
    n=N.new('ShaderNodeNormalMap'); n.inputs[0].default_value=nor; L.new(T('nor_gl',True),n.inputs[1]); L.new(n.outputs[0],b.inputs['Normal'])
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.18
    return m
def paint(n,col,ro=.5,grain=.12,met=0,scale=1.):
    """painted boards or metal: colour with a fine uneven surface"""
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; N,L=t.nodes,t.links; b=N['Principled BSDF']; b.inputs['Roughness'].default_value=ro; b.inputs['Metallic'].default_value=met
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); L.new(tc.outputs['UV'],mp.inputs[0]); mp.inputs['Scale'].default_value=(38*scale,2.2*scale,1); x=N.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=2.2; x.inputs['Detail'].default_value=7; L.new(mp.outputs[0],x.inputs[0])
    y=N.new('ShaderNodeTexNoise'); y.inputs['Scale'].default_value=1.3; y.inputs['Detail'].default_value=5; L.new(tc.outputs['Object'],y.inputs[0]); q=N.new('ShaderNodeMapRange'); q.inputs[1].default_value=.3; q.inputs[2].default_value=.7; q.inputs[3].default_value=.93; q.inputs[4].default_value=1.05; L.new(y.outputs[0],q.inputs[0])
    h=N.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value=(*col,1); L.new(q.outputs[0],h.inputs['Value']); L.new(h.outputs[0],b.inputs['Base Color'])
    u=N.new('ShaderNodeBump'); u.inputs['Strength'].default_value=grain; u.inputs['Distance'].default_value=.0016; L.new(x.outputs[0],u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal']); return m
def emit(n,col,e): m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); a=t.nodes.new('ShaderNodeEmission'); a.inputs[0].default_value=(*col,1); a.inputs[1].default_value=e; u=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(a.outputs[0],u.inputs[0]); return m
def glass(n='glass',tint=(.86,.90,.88),wav=.0):
    """thin window glass: a clear look through plus the reflection of the yard"""
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; N,L=t.nodes,t.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); a=N.new('ShaderNodeBsdfTransparent'); a.inputs[0].default_value=(*tint,1); g=N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.0; f=N.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.52; k=N.new('ShaderNodeMath'); k.operation='MULTIPLY_ADD'; k.inputs[1].default_value=1.7; k.inputs[2].default_value=.03; x=N.new('ShaderNodeMixShader')
    if wav: z=N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=1.1; b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=wav; b.inputs['Distance'].default_value=.02; L.new(z.outputs[0],b.inputs['Height']); L.new(b.outputs[0],g.inputs['Normal'])
    L.new(f.outputs[0],k.inputs[0]); L.new(k.outputs[0],x.inputs[0]); L.new(a.outputs[0],x.inputs[1]); L.new(g.outputs[0],x.inputs[2]); L.new(x.outputs[0],o.inputs[0]); return m
GLASS=glass(wav=.25); BLACK=paint('black',(.018,.018,.020),.38,.10); IRON=paint('iron',(.022,.021,.021),.42,.05,.4); BULB=emit('bulb',(1,.64,.32),30); SEED=glass('lampglass',(.95,.90,.82)); STEEL=paint('steel',(.55,.54,.52),.30,.03,1.); BRASS=paint('brass',(.62,.42,.18),.28,.03,1.)
# ---------- shapes, all with real-size texture coordinates
def mesh(v,f,uv=None,m=None,smooth=True,loc=(0,0,0),rot=None):
    me=bpy.data.meshes.new('m'); me.from_pydata(v,[],f)
    if uv is not None:
        l=me.uv_layers.new(); l.data.foreach_set('uv',np.asarray(uv,'f').ravel())
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('m',me); o.location=loc
    if rot: o.rotation_euler=rot
    return add(o,m)
BF=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def box(x0,x1,y0,y1,z0,z1,m,bv=.004,rot=None,seg=2,ax=None):
    """a board or block. The grain runs along ax (0 x, 1 y, 2 z); left out, it runs the long way"""
    a,b,c=(x1-x0)/2,(y1-y0)/2,(z1-z0)/2; h=(a,b,c); ax=ax if ax is not None else max((0,1,2),key=lambda i:h[i])
    V=[(i*a,j*b,k*c) for i in(-1,1) for j in(-1,1) for k in(-1,1)]; uv=[]
    for f in BF:
        flat=[i for i in range(3) if len({round(V[k][i],6) for k in f})==1]; n=flat[0] if len(flat)==1 else (flat[0] if flat else 0); o=[i for i in range(3) if i!=n]
        if ax in o: u=[i for i in o if i!=ax][0]; w=ax
        else: u,w=o
        uv+=[(V[k][u]+n*.37,V[k][w]) for k in f]
    o=mesh(V,BF,uv,m,bool(bv),((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),rot)
    if bv: w=o.modifiers.new('b','BEVEL'); w.width=min(bv,.9*min(h)); w.segments=seg; w.harden_normals=False; w.limit_method='NONE'
    return o
def beam(a,b,w,h,m,bv=.008,up=(0,0,1)):
    """a timber between two points, w wide and h deep"""
    a,b=Vector(a),Vector(b); d=b-a; o=box(-w/2,w/2,-h/2,h/2,-d.length/2,d.length/2,m,bv,None,2,2); z=d.normalized(); y=Vector(up)-z*Vector(up).dot(z); y.normalize(); x=y.cross(z); o.matrix_world=Matrix.Translation((a+b)/2)@Matrix((x,y,z)).transposed().to_4x4(); return o
def lathe(P,loc,m,k=48,rot=None):
    v=[];f=[];uv=[];q=len(P); L=[0]
    for i in range(1,q): L.append(L[-1]+math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]))
    rr=max(p[0] for p in P)
    for i in range(k): a=2*pi*i/k; v+=[(r*math.cos(a),r*math.sin(a),z) for r,z in P]
    for i in range(k):
        for j in range(q-1): f.append((i*q+j,((i+1)%k)*q+j,((i+1)%k)*q+j+1,i*q+j+1)); u0,u1=2*pi*rr*i/k,2*pi*rr*(i+1)/k; uv+=[(u0,L[j]),(u1,L[j]),(u1,L[j+1]),(u0,L[j+1])]
    o=mesh(v,f,uv,m,True,loc,rot); o.data.set_sharp_from_angle(angle=.7); return o
def ball(r,loc,m,sc=(1,1,1)): o=lathe([(r*math.sin(pi*i/14),-r*math.cos(pi*i/14)) for i in range(15)],loc,m,24); o.scale=sc; return o
def rod(a,b,r,m,k=16): a,b=Vector(a),Vector(b); d=b-a; return lathe([(0,0),(r,0),(r,d.length),(0,d.length)],a,m,k,d.to_track_quat('Z','Y').to_euler())
def soft(x0,x1,y0,y1,z0,z1,m,puff=.05,rot=None):
    o=box(x0,x1,y0,y1,z0,z1,m,0,rot); w=o.modifiers.new('b','BEVEL'); w.width=min(x1-x0,y1-y0,z1-z0)*.32; w.segments=4; s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2; o.data.polygons.foreach_set('use_smooth',[True]*6); return o
def quad(p,m,s=1.): a=Vector(p[1])-Vector(p[0]); b=Vector(p[3])-Vector(p[0]); return mesh([tuple(q) for q in p],[(0,1,2,3)],[(0,0),(a.length,0),(a.length,b.length),(0,b.length)],m,False)
# ---------- stone, laid one piece at a time
def stonemats(cols,tex=(('rock_surface',.9),('sandstone_cracks',1.1),('rock_face_03',1.3),('rock_face',1.2)),mix=.62,k=3):
    r=[]
    for i,c in enumerate(cols):
        for j in range(k): n,s=tex[(i+j)%len(tex)]; f=R.uniform(.86,1.14); r.append(pbr(f'{n}|{i}{j}',s,tuple(min(1,q*f) for q in c),.35,1.5 if n!='sandstone_cracks' else .9,1.1,1.5,.10,False,mix,ro=.88))
    return r
def stone(P,h,m,face,q):
    """one stone from its outline P (list of (u,v)), standing h proud. face maps (u,v,out) to the world"""
    n=len(P); c=(sum(p[0] for p in P)/n,sum(p[1] for p in P)/n); size=max(max(p[0] for p in P)-min(p[0] for p in P),max(p[1] for p in P)-min(p[1] for p in P)); sd=R.uniform(0,99)
    ED=[]; step=.022
    for i in range(n): # split the edges so the outline can be a little rough
        a,b=P[i],P[(i+1)%n]; k=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1])/step)); ED+=[(a[0]+(b[0]-a[0])*t/k,a[1]+(b[1]-a[1])*t/k) for t in range(k)]
    N=len(ED); v=[]; uv=[]; mn=min(max(p[0] for p in P)-min(p[0] for p in P),max(p[1] for p in P)-min(p[1] for p in P)); RG=[(0,-.03),(0,.35),(.006,.72),(min(.016,.13*mn),.95),(min(.034,.2*mn),1.0),(min(.24*mn,.06),1.0)]; HW=max(.01,(max(p[0] for p in P)-min(p[0] for p in P))/2); HV=max(.01,(max(p[1] for p in P)-min(p[1] for p in P))/2); tilt=(R.uniform(-.05,.05),R.uniform(-.07,.07))
    def put(u,w,ins,k):
        if ins>=0: u=c[0]+(u-c[0])*(1-min(.92,ins/HW)); w=c[1]+(w-c[1])*(1-min(.92,ins/HV))
        else: u=c[0]+(u-c[0])*(1+ins); w=c[1]+(w-c[1])*(1+ins)
        z=h*k
        if k>.3: g=noise.fractal(Vector((u*7+sd,w*7,sd)),1.,2.1,5)*.011*q+noise.noise(Vector((u*2.6+sd,w*2.6,sd*.3)))*.014*q; z+=g+tilt[0]*(u-c[0])+tilt[1]*(w-c[1])
        j=noise.noise(Vector((u*22+sd,w*22,sd)))*.0032*q; v.append(face(u+j,w+j*.8,z)); return (u,w)
    U=[]
    for ins,k in RG: U+=[put(p[0],p[1],ins,k) for p in ED]
    f=[]
    for r in range(len(RG)-1):
        for i in range(N): j=(i+1)%N; f.append((r*N+i,r*N+j,(r+1)*N+j,(r+1)*N+i))
    # fill the middle with a fan of two more rings
    last=(len(RG)-1)*N; base=RG[-1][0]
    for t in (.45,.8):
        s=len(v)
        kx,kw=(1-min(.92,base/HW))*(1-t),(1-min(.92,base/HV))*(1-t)
        for p in ED: U.append(put(c[0]+(p[0]-c[0])*kx,c[1]+(p[1]-c[1])*kw,0,1.0))
        for i in range(N): j=(i+1)%N; f.append((last+i,last+j,s+j,s+i))
        last=s
    U.append(put(c[0],c[1],0,1.0)); k=len(v)-1
    for i in range(N): f.append((last+i,last+(i+1)%N,k))
    for q_ in f: uv+=[U[i] for i in q_]
    return mesh(v,f,uv,m)
def ashlar(u0,u1,v0,v1,mats,face,mod=.072,h=.045,gap=.006,q=1.,holes=(),big=.5):
    """random ledge stone: long and short pieces of one, two or three courses"""
    nu,nv=max(1,round((u1-u0)/mod)),max(1,round((v1-v0)/mod)); du,dv=(u1-u0)/nu,(v1-v0)/nv; occ=np.zeros((nv,nu),bool)
    for a,b,c,d in holes:
        for j in range(nv):
            for i in range(nu):
                x,y=u0+(i+.5)*du,v0+(j+.5)*dv
                if a<x<b and c<y<d: occ[j,i]=True
    for j in range(nv):
        for i in range(nu):
            if occ[j,i]: continue
            H=R.choices((1,2,3),(1-big,big*.75,big*.25))[0]; W=R.choice((2,3,3,4,5,6)) if H<3 else R.choice((3,4,5))
            H=min(H,nv-j); w=0
            while w<W and i+w<nu and not occ[j,i+w]: w+=1
            if nu-(i+w)==1 and i+w<nu and not occ[j,i+w]: w+=1
            while H>1 and occ[j:j+H,i:i+w].any(): H-=1
            occ[j:j+H,i:i+w]=True; a,b,c,d=u0+i*du+gap/2,u0+(i+w)*du-gap/2,v0+j*dv+gap/2,v0+(j+H)*dv-gap/2; e=.006
            P=[(a+R.uniform(0,e),c+R.uniform(0,e)),(b-R.uniform(0,e),c+R.uniform(0,e)),(b-R.uniform(0,e),d-R.uniform(0,e)),(a+R.uniform(0,e),d-R.uniform(0,e))]; stone(P,h*R.uniform(.75,1.35),R.choice(mats),face,q)
def fieldstone(u0,u1,v0,v1,mats,face,cell=.24,h=.06,gap=.012,q=1.6,holes=()):
    """round fieldstones fitted together"""
    from scipy.spatial import Voronoi
    from shapely.geometry import Polygon,box as sb
    A=(u1-u0)*(v1-v0); n=max(4,int(A/(cell*cell)));rng=np.random.default_rng(5+int(abs(u0)*100)+int(abs(v0)*10)); pts=rng.uniform((u0,v0),(u1,v1),(n,2)); B=sb(u0,v0,u1,v1)
    for a,b,c,d in holes: B=B.difference(sb(a,c,b,d))
    ext=np.array([(u0-3,v0-3),(u1+3,v0-3),(u1+3,v1+3),(u0-3,v1+3)])
    for it in range(3):
        vo=Voronoi(np.vstack([pts,ext])); out=[]; npt=[]
        for i in range(len(pts)):
            r=vo.regions[vo.point_region[i]]
            if -1 in r or not r: npt.append(pts[i]); continue
            p=Polygon(vo.vertices[r]).intersection(B)
            if p.is_empty: npt.append(pts[i]); continue
            c=p.centroid; npt.append((pts[i]*(.55) + np.array((c.x,c.y))*.45)); out.append(p)
        pts=np.array(npt)
    for p in out:
        for g in (p.geoms if hasattr(p,'geoms') else [p]):
            g=g.buffer(-gap/2-.018).buffer(.018,quad_segs=3)
            if g.is_empty or g.area<.0008: continue
            for s in (g.geoms if hasattr(g,'geoms') else [g]):
                P=list(s.exterior.coords)[:-1]
                if len(P)>=3 and s.area>.0008: 
                    if s.exterior.is_ccw is False: P=P[::-1]
                    stone([tuple(a) for a in P],h*R.uniform(.7,1.4),R.choice(mats),face,q)
front=lambda y:(lambda u,v,o:(u,y-o,v))
def pier(x0,x1,y0,y1,z0,z1,mats,mortar,mod=.072,h=.035,q=1.,lay=ashlar,**k):
    """a stone column: core plus four faces"""
    box(x0,x1,y0,y1,z0,z1,mortar,0); lay(x0-h*.6,x1+h*.6,z0,z1,mats,front(y0),**({'mod':mod} if lay is ashlar else {}),h=h,q=q,**k); lay(y0-h*.6,y1,z0,z1,mats,lambda u,v,o:(x0-o,y0+y1-u-h*.6,v),**({'mod':mod} if lay is ashlar else {}),h=h,q=q,**k); lay(y0-h*.6,y1,z0,z1,mats,lambda u,v,o:(x1+o,u,v),**({'mod':mod} if lay is ashlar else {}),h=h,q=q,**k)
# ---------- walls
def cuts(x0,x1,z0,z1,holes):
    """rectangles that are left of a wall once the openings are taken out"""
    xs=sorted({x0,x1}|{min(max(h[i],x0),x1) for h in holes for i in(0,1)}); zs=sorted({z0,z1}|{min(max(h[i],z0),z1) for h in holes for i in(2,3)}); r=[]
    for a,b in zip(xs,xs[1:]):
        run=None
        for c,d in zip(zs,zs[1:]):
            inside=any(h[0]<=a+1e-6 and h[1]>=b-1e-6 and h[2]<=c+1e-6 and h[3]>=d-1e-6 for h in holes)
            if inside: run=None
            elif run: run[3]=d
            else: run=[a,b,c,d]; r.append(run)
    return [q for q in r if q[1]-q[0]>1e-4 and q[3]-q[2]>1e-4]
def lap(x0,x1,y,z0,z1,m,exp=.15,holes=(),t=.022):
    """horizontal lap siding: every board leans out over the one below"""
    z=z0
    while z<z1-.005:
        e=min(z+exp,z1)
        for a,b,c,d in cuts(x0,x1,z,e,holes): 
            f=(c-z)/exp; g=(d-z)/exp; v=[(a,y-t*(1-f)-.004,c),(b,y-t*(1-f)-.004,c),(b,y-t*(1-g)-.004,d),(a,y-t*(1-g)-.004,d),(a,y,c),(b,y,c)]; o=mesh(v,[(0,1,2,3),(4,5,1,0)],[(c,a),(c,b),(d,b),(d,a),(c,a),(c,b),(c+.01,b),(c+.01,a)],m,False)
        z+=exp
def bnb(x0,x1,y,z0,z1,m,step=.41,holes=(),bw=.045,off=0):
    """board and batten"""
    for a,b,c,d in cuts(x0,x1,z0,z1,holes): box(a,b,y-.012,y,c,d,m,0,None,2,2)
    x=x0+off
    while x<x1:
        for a,b,c,d in cuts(max(x,x0),min(x+bw,x1),z0,z1,holes): box(a,b,y-.034,y-.012,c,d,m,.003,None,2,2)
        x+=step
def casing(x0,x1,z0,z1,y,m,w=.10,t=.03,head=None,sill=True,ears=.0):
    """trim around an opening"""
    hd=head or w; box(x0-w,x0,y-t,y+.01,z0,z1,m,.004); box(x1,x1+w,y-t,y+.01,z0,z1,m,.004); box(x0-w-ears,x1+w+ears,y-t-.008,y+.01,z1,z1+hd,m,.004)
    prox('wall',(x0-w,y-t,z0),(x0,y-t,z0),(x0,y-t,z1),(x0-w,y-t,z1)); prox('wall',(x1,y-t,z0),(x1+w,y-t,z0),(x1+w,y-t,z1),(x1,y-t,z1)); prox('wall',(x0-w-ears,y-t-.008,z1),(x1+w+ears,y-t-.008,z1),(x1+w+ears,y-t-.008,z1+hd),(x0-w-ears,y-t-.008,z1+hd))
    if ears: box(x0-w-ears-.02,x1+w+ears+.02,y-t-.03,y+.01,z1+hd,z1+hd+.03,m,.005)
    if sill: box(x0-w-.02,x1+w+.02,y-t-.03,y+.01,z0-.05,z0,m,.005)
def window(x0,x1,z0,z1,y,m,nx=2,nz=2,upper=None,units=1,room=None,f=.05,cur=True):
    """black-framed window set into the wall, with a dim room behind it"""
    for a,b,c,d in ((x0,x0+f,z0,z1),(x1-f,x1,z0,z1),(x0+f,x1-f,z0,z0+f),(x0+f,x1-f,z1-f,z1)): box(a,b,y+.0,y+.08,c,d,m,.004)
    w=(x1-x0)/units
    for u in range(units):
        a,b=x0+u*w,x0+(u+1)*w
        if u: box(a-.04,a+.04,y+.0,y+.07,z0+f,z1-f,m,.004)
        lo=z0 if upper is None else z0+(z1-z0)*(1-upper)
        if upper is not None: box(a+f,b-f,y+.02,y+.06,lo-.022,lo+.022,m,.003)
        for i in range(1,nx): q=a+(b-a)*i/nx; box(q-.010,q+.010,y+.028,y+.052,lo,z1-f,m,.002)
        for i in range(1,nz): q=lo+(z1-lo)*i/nz; box(a+f*.6,b-f*.6,y+.028,y+.052,q-.010,q+.010,m,.002)
    quad([(x0,y+.045,z0),(x1,y+.045,z0),(x1,y+.045,z1),(x0,y+.045,z1)],GLASS)
    if room:
        d=1.6; W=room['wall']; quad([(x0-.6,y+d,z0-1),(x1+.6,y+d,z0-1),(x1+.6,y+d,z1+.4),(x0-.6,y+d,z1+.4)],W); quad([(x0-.6,y+.1,z1+.4),(x1+.6,y+.1,z1+.4),(x1+.6,y+d,z1+.4),(x0-.6,y+d,z1+.4)],W)
        for s in (x0-.6,x1+.6): quad([(s,y+.1,z0-1),(s,y+d,z0-1),(s,y+d,z1+.4),(s,y+.1,z1+.4)],W)
        quad([(x0-.6,y+.1,z0-1),(x1+.6,y+.1,z0-1),(x1+.6,y+d,z0-1),(x0-.6,y+d,z0-1)],W); lamp(((x0+x1)/2,y+1.0,z1-.35),room.get('e',9),(1,.70,.42),.12)
        if cur: 
            for s,k in ((x0-.02,1),(x1+.02,-1)):
                for i in range(7): q=s+k*(.03+.045*i); lathe([(.026,z0-.3),(.026,z1+.1)],(q,y+.18+.012*(i%2),0),room['cur'],14)
def lamp(p,e,col=(1,.70,.42),r=.05): l=bpy.data.lights.new('p','POINT'); l.energy=e; l.color=col; l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); o.location=p; return add(o)
# ---------- lanterns
def lantern(x,y,z,m=None,s=1.,hang=False,top=None,e=9):
    """wall lantern (y is the wall) or a hanging one"""
    m=m or IRON; w,h=.085*s,.26*s; cy=y if hang else y-.17*s
    for a in(-1,1):
        for b in(-1,1): beam((x+a*w*.72,cy+b*w*.72,z),(x+a*w,cy+b*w,z+h),.011*s,.011*s,m,.002)
    box(x-w*.85,x+w*.85,cy-w*.85,cy+w*.85,z-.016*s,z,m,.004); box(x-w*1.18,x+w*1.18,cy-w*1.18,cy+w*1.18,z+h,z+h+.014*s,m,.004)
    v=[(-w*1.12,-w*1.12,0),(w*1.12,-w*1.12,0),(w*1.12,w*1.12,0),(-w*1.12,w*1.12,0),(-w*.35,-w*.35,.085*s),(w*.35,-w*.35,.085*s),(w*.35,w*.35,.085*s),(-w*.35,w*.35,.085*s)]; mesh(v,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],None,m,False,(x,cy,z+h+.014*s)); lathe([(0,0),(.018*s,0),(.022*s,.02*s),(.008*s,.05*s),(0,.05*s)],(x,cy,z+h+.098*s),m,20)
    for a,b in ((0,-1),(0,1),(-1,0),(1,0)):
        t=Vector((-b,a,0)); n=Vector((a,b,0)); p=[Vector((x,cy,z))+n*w*.70-t*w*.70,Vector((x,cy,z))+n*w*.70+t*w*.70,Vector((x,cy,z+h))+n*w*.97+t*w*.97,Vector((x,cy,z+h))+n*w*.97-t*w*.97]; quad(p,SEED)
    lathe([(0,0),(.013*s,0),(.013*s,.08*s),(0,.08*s)],(x,cy,z),paint('cand',(.85,.80,.70),.6),16); ball(.019*s,(x,cy,z+.115*s),BULB,(1,1,1.7)); lamp((x,cy,z+.13*s),e*s*s,(1,.62,.32),.02)
    if hang: rod((x,cy,z+h+.14*s),(x,cy,top),.006,m); lathe([(0,0),(.055,0),(.05,.025),(0,.025)],(x,cy,top-.025),m)
    else: box(x-.055*s,x+.055*s,y-.02,y,z+.02*s,z+.30*s,m,.006); beam((x,y-.01,z+.27*s),(x,cy,z+.42*s),.014*s,.014*s,m,.004); beam((x,cy,z+.42*s),(x,cy,z+h+.13*s),.012*s,.012*s,m,.003)
# ---------- the front door
def doorleaf(x0,x1,z0,z1,y,m,hinge,design,hw=None,t=.045,name='leaf'):
    """one door leaf with stiles, rails, panels, glass and hardware. It is its own picture, so it can swing. y is its outside face"""
    group(name); st=design.get('stile',.115); top=design.get('top',.12); bot=design.get('bot',.24); mats=m; g=design.get('gap',.004); x0+=g; x1-=g; z0+=.006; z1-=g; r=.006
    box(x0,x0+st,y,y+t,z0,z1,m,.003,None,2,2); box(x1-st,x1,y,y+t,z0,z1,m,.003,None,2,2); a,b=x0+st,x1-st; box(a,b,y+.0004,y+t,z1-top,z1,m,.003,None,2,0); box(a,b,y+.0004,y+t,z0,z0+bot,m,.003,None,2,0); lo,hi=z0+bot,z1-top; span=hi-lo
    def lite(a,b,c,d,nx,nz):
        for p in ((a,a+.018,c,d),(b-.018,b,c,d),(a,b,c,c+.018),(a,b,d-.018,d)): box(p[0],p[1],y+.004,y+t-.004,p[2],p[3],m,.005)
        for i in range(1,nx): q=a+(b-a)*i/nx; box(q-.012,q+.012,y+.005,y+t-.005,c,d,m,.004,None,2,2)
        for i in range(1,nz): q=c+(d-c)*i/nz; box(a,b,y+.0054,y+t-.0054,q-.012,q+.012,m,.004,None,2,0)
        quad([(a,y+.022,c),(b,y+.022,c),(b,y+.022,d),(a,y+.022,d)],GLASS)
    def pan(a,b,c,d,flat=False):
        if flat: box(a-.005,b+.005,y+.014,y+t-.014,c-.005,d+.005,m,0,None,2,2); return
        box(a,b,y+.016,y+t-.016,c,d,m,0,None,2,2); box(a+.012,b-.012,y+.005,y+t-.005,c+.012,d-.012,m,.014,None,3,2)
    for p in design['rows']: # from the bottom up: ('glass'|'panel'|'plank', share of the height, columns, rows)
        k,h,nx,nz=p; H=(span-(len(design['rows'])-1)*design.get('mid',.11))*h if len(design['rows'])>1 else span; d=lo+H
        if k=='glass': lite(a,b,lo,d,nx,nz)
        elif k=='plank':
            w=(b-a)/nx
            for i in range(nx): box(a+w*i+.0012,a+w*(i+1)-.0012,y+.013,y+t-.013,lo-.004,d+.004,m,.004,None,2,2)
        else:
            w=(b-a-(nx-1)*design.get('mull',.09))/nx
            for i in range(nx):
                q=a+i*(w+design.get('mull',.09)); pan(q,q+w,lo,d,design.get('flat',False))
                if i: box(q-design.get('mull',.09),q,y+.0008,y+t,lo,d,m,.003,None,2,2)
        if p is not design['rows'][-1]: box(a,b,y+.0004,y+t,d,d+design.get('mid',.11),m,.003,None,2,0); 
        if design.get('shelf') and p is design['rows'][-1]: box(a-.02,b+.02,y-.03,y+.004,lo-design.get('mid',.11)*.55,lo-design.get('mid',.11)*.55+.035,m,.005,None,2,0)
        lo=d+design.get('mid',.11)
    if hw:
        s=1 if hinge=='l' else -1; hx=(x1-st*.5) if hinge=='l' else (x0+st*.5); hm=hw['m']; z=z0+.98
        if hw['k']=='handleset':
            box(hx-.024,hx+.024,y-.010,y+.001,z-.02,z+.10,hm,.010,None,3); box(hx-.020,hx+.020,y-.010,y+.001,z-.25,z-.20,hm,.008,None,3); P=[(hx,y-.008,z+.02),(hx,y-.052,z+.012),(hx,y-.066,z-.06),(hx,y-.066,z-.15),(hx,y-.050,z-.215),(hx,y-.008,z-.225)]
            for p,q in zip(P,P[1:]): rod(p,q,.0095,hm)
            for p in P[1:-1]: ball(.0096,p,hm)
            rod((hx-.012,y-.020,z+.050),(hx+.012,y-.020,z+.050),.008,hm); rod((hx,y+.0,z+.17),(hx,y-.016,z+.17),.029,hm,28); rod((hx,y-.016,z+.17),(hx,y-.022,z+.17),.011,STEEL)
        elif hw['k']=='lever':
            box(hx-.024,hx+.024,y-.008,y+.001,z-.11,z+.13,hm,.008,None,3); rod((hx,y,z),(hx,y-.045,z),.010,hm); rod((hx,y-.045,z),(hx-s*.115,y-.045,z),.0095,hm); ball(.0097,(hx,y-.045,z),hm); ball(.0097,(hx-s*.115,y-.045,z),hm); rod((hx,y,z+.09),(hx,y-.014,z+.09),.015,STEEL)
        elif hw['k']=='bar':
            L=hw.get('L',1.1); 
            for q in (z-L*.35,z+L*.35): rod((hx,y,q),(hx,y-.06,q),.010,hm)
            box(hx-.014,hx+.014,y-.082,y-.056,z-L/2,z+L/2,hm,.006,None,3)
        elif hw['k']=='wreath': pass
    group('wall')
def frame(x0,x1,z1,m,y=0,d=.17,w=.045,sill=None,stop=.085):
    """jambs, head, stops and threshold of an opening"""
    box(x0-w,x0,y,y+d,0,z1+w,m,.003); box(x1,x1+w,y,y+d,0,z1+w,m,.003); box(x0,x1,y,y+d,z1,z1+w,m,.003)
    box(x0,x0+.014,y+stop+.047,y+d,0,z1,m,.003); box(x1-.014,x1,y+stop+.047,y+d,0,z1,m,.003); box(x0,x1,y+stop+.047,y+d,z1-.014,z1,m,.003)
    box(x0-w,x1+w,y-.05,y+d+.02,-.02,.012,sill or STEEL,.005); box(x0,x1,y+.06,y+.11,.012,.022,sill or STEEL,.004)
# ---------- plants and models
_cache={}
def model(n,pick=None,res='1k'):
    """a Poly Haven model as a list of parts, each a list of objects kept out of the scene"""
    if n in _cache: return _cache[n]
    b=set(bpy.data.objects); p=f'{AS}{n}/{res}/{n}_{res}.gltf'; bpy.ops.import_scene.gltf(filepath=p); new=[o for o in bpy.data.objects if o not in b]; dg=bpy.context.evaluated_depsgraph_get(); r=[]
    for o in new:
        if o.type=='MESH':
            me=o.data.copy(); me.transform(o.matrix_world); r.append((o.name,me))
    for o in new: bpy.data.objects.remove(o,do_unlink=True)
    for _,me in r:
        for mt in me.materials:
            if mt and mt.use_nodes:
                for q in mt.node_tree.nodes:
                    if q.type=='BSDF_PRINCIPLED': q.inputs['Subsurface Weight'].default_value=0
    _cache[n]=r; return r
def center(me):
    v=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); return v.min(0),v.max(0)
def place(me,loc,s=1.,rz=0,rot=None,mat=None,base=True):
    lo,hi=center(me); c=(lo+hi)/2; o=bpy.data.objects.new('p',me if mat is None else me.copy())
    if mat is not None: o.data.materials.clear(); o.data.materials.append(mat)
    M=Matrix.Translation(loc)@(Matrix.Rotation(rz,4,'Z') if rot is None else rot)@Matrix.Scale(s,4)@Matrix.Translation((-c[0],-c[1],-lo[2] if base else -c[2])); o.matrix_world=M; return add(o)
def whole(n,loc,s=1.,rz=0,h=None):
    """all the parts of one model together"""
    P=model(n); lo=np.min([center(m)[0] for _,m in P],0); hi=np.max([center(m)[1] for _,m in P],0); c=(lo+hi)/2; s=s if h is None else h/(hi[2]-lo[2])
    for _,m in P: o=bpy.data.objects.new('w',m); o.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(s,4)@Matrix.Translation((-c[0],-c[1],-lo[2])); add(o)
    return (hi-lo)*s
def leafmat(n,col,tr=.35):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; N,L=t.nodes,t.links; b=N['Principled BSDF']; b.inputs['Roughness'].default_value=.45; oi=N.new('ShaderNodeObjectInfo'); g=N.new('ShaderNodeNewGeometry'); h=N.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value=(*col,1); q=N.new('ShaderNodeMapRange'); q.inputs[3].default_value=.65; q.inputs[4].default_value=1.35; L.new(g.outputs['Random Per Island'],q.inputs[0]); L.new(q.outputs[0],h.inputs['Value']); L.new(h.outputs[0],b.inputs['Base Color'])
    d=N.new('ShaderNodeBsdfTranslucent'); L.new(h.outputs[0],d.inputs[0]); x=N.new('ShaderNodeMixShader'); x.inputs[0].default_value=tr; L.new(b.outputs[0],x.inputs[1]); L.new(d.outputs[0],x.inputs[2]); L.new(x.outputs[0],N['Material Output'].inputs[0]); return m
def leafcloud(name,n,rad,mat,leaf=(.055,.030),sq=(1,1,.8),fold=.25,up=.5,shell=.55,rng=None):
    """a dense shrub: thousands of single leaves on a rounded, slightly lumpy form"""
    rng=rng or np.random.default_rng(len(name)*7+n); v=[];f=[];uv=[]
    d=rng.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1)[:,None]; d[:,2]=np.where(d[:,2]<-.35,-d[:,2],d[:,2])
    for i in range(n):
        D=Vector(d[i]); lump=1+.20*noise.noise(D*2.2+Vector((n*.01,0,0)))+.12*noise.noise(D*5.); r=rad*lump*(shell+(1-shell)*rng.random()**.5); p=Vector((D.x*r*sq[0],D.y*r*sq[1],D.z*r*sq[2])); w=(D+Vector((0,0,up))+Vector(rng.normal(size=3))*.55).normalized(); s=w.cross(Vector(rng.normal(size=3))).normalized(); nn=w.cross(s); L=leaf[0]*rng.uniform(.65,1.3); W=leaf[1]*rng.uniform(.7,1.25); k=len(v)
        for t,ww in ((0,.12),(.28,.82),(.58,1.0),(.84,.55),(1.,.04)):
            c=p+w*L*t-nn*L*.30*t*t; v+=[tuple(c-s*W*ww+nn*W*fold*ww),tuple(c),tuple(c+s*W*ww+nn*W*fold*ww)]
        for j in range(4): a=k+3*j; f+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.polygons.foreach_set('use_smooth',[True]*len(f)); me.materials.append(mat); return me
def hydrangea(x,y,z,s=1.,n=26,flower=(.80,.84,.66)):
    """green shrub with round flower heads"""
    global _HY
    if '_HY' not in globals():
        fm=leafmat('petal',flower,.45); rng=np.random.default_rng(3); v=[];f=[]
        for i in range(230):
            D=Vector(rng.normal(size=3)).normalized(); D.z=abs(D.z) if D.z<-.5 else D.z; r=.078*rng.uniform(.90,1.03); c=D*r; a=D.cross(Vector((.3,.5,.8))).normalized(); b=D.cross(a); ph=rng.uniform(0,6)
            for q in range(4):
                t=ph+q*pi/2; e=(a*math.cos(t)+b*math.sin(t)); g=(a*math.cos(t+.8)+b*math.sin(t+.8)); h=(a*math.cos(t-.8)+b*math.sin(t-.8)); k=len(v); w=.0135; v+=[tuple(c),tuple(c+h*w*.85+D*.002),tuple(c+e*w*1.35+D*.003),tuple(c+g*w*.85+D*.002)]; f.append((k,k+1,k+2,k+3))
        me=bpy.data.meshes.new('hy'); me.from_pydata(v,[],f); me.materials.append(fm); _HY=(me,leafcloud('hyl',2600,.46,leafmat('hyleaf',(.075,.145,.035)),(.105,.040),(1,1,.78),.22,.35,.55))
    o=bpy.data.objects.new('h',_HY[1]); o.location=(x,y,z+.20*s); o.scale=(s,s,s); o.rotation_euler=(0,0,R.uniform(0,6)); add(o)
    for i in range(n):
        a=R.uniform(0,2*pi); e=R.uniform(.05,1.4); r=.50*s; o=bpy.data.objects.new('f',_HY[0]); o.location=(x+r*math.cos(a)*math.cos(e),y+r*math.sin(a)*math.cos(e),z+.20*s+r*.80*math.sin(e)); o.scale=(s*R.uniform(.75,1.2),)*3; o.rotation_euler=(R.uniform(-.4,.4),R.uniform(-.4,.4),R.uniform(0,6)); add(o)
def shrub(x,y,z,r=.3,col=(.06,.12,.035),n=2600,leaf=(.035,.016),sq=(1,1,.85)):
    k=(round(col[0],3),n,leaf,sq)
    if k not in _cache: _cache[k]=leafcloud('sh%d'%len(_cache),n,.30,leafmat('sh%d'%len(_cache),col),leaf,sq)
    o=bpy.data.objects.new('s',_cache[k]); o.scale=(r/.30,)*3; o.location=(x,y,z+r*.55); o.rotation_euler=(0,0,R.uniform(0,6)); add(o)
def tuft(x,y,z,h=.7,n=240,col=(.20,.24,.08),plume=0,spread=.55,w=.004):
    """ornamental grass"""
    k=('tf',col,n,plume,spread,w)
    if k not in _cache:
        rng=np.random.default_rng(9); v=[];f=[]
        for i in range(n):
            a=rng.uniform(0,2*pi); el=rng.random()**.7*spread; L=rng.uniform(.65,1.05); b=Vector((math.cos(a),math.sin(a),0)); p=b*rng.uniform(0,.07); s=Vector((-math.sin(a),math.cos(a),0)); k0=len(v)
            for j in range(7): t=j/6; q=p+b*L*(el*t+el*.9*t*t*t)+Vector((0,0,L*(t-.35*el*t*t*t*1.6))); ww=w*(1-t**2.2)+.0004; v+=[tuple(q-s*ww),tuple(q+s*ww)]
            for j in range(6): f.append((k0+2*j,k0+2*j+1,k0+2*j+3,k0+2*j+2))
        me=bpy.data.meshes.new('tf'); me.from_pydata(v,[],f); me.materials.append(leafmat('tf%d'%len(_cache),col,.4)); pl=None
        if plume:
            v=[];f=[]
            for i in range(plume):
                a=rng.uniform(0,2*pi); el=rng.uniform(.05,.42); b=Vector((math.cos(a),math.sin(a),0)); top=b*el*1.15+Vector((0,0,1.22-el*.35)); ax=(b*el*1.4+Vector((0,0,1))).normalized(); s0=b*.02
                q=Vector((-math.sin(a),math.cos(a),0)); k0=len(v); v+=[tuple(s0-q*.0016),tuple(s0+q*.0016),tuple(top+q*.0012),tuple(top-q*.0012)]; f.append((k0,k0+1,k0+2,k0+3))
                for j in range(170):
                    t=rng.random(); c=top+ax*.20*(t-.35); d=(Vector(rng.normal(size=3)).normalized()*.9+ax*.7).normalized(); l=.030*math.sin(pi*min(1,t*.85+.12)); s=d.cross(ax).normalized()*.0009; k0=len(v); v+=[tuple(c-s),tuple(c+s),tuple(c+d*l)]; f.append((k0,k0+1,k0+2))
            pl=bpy.data.meshes.new('pl'); pl.from_pydata(v,[],f); pl.materials.append(leafmat('pl%d'%len(_cache),(.62,.52,.36),.5))
        _cache[k]=(me,pl)
    for me in _cache[k]:
        if me: o=bpy.data.objects.new('t',me); o.scale=(h,h,h); o.location=(x,y,z); o.rotation_euler=(0,0,R.uniform(0,6)); add(o)
def planter(x,y,z,m,r=.20,h=.50,sq=False,taper=.72):
    if sq:
        a=r*taper; v=[(-a,-a,0),(a,-a,0),(a,a,0),(-a,a,0),(-r,-r,h),(r,-r,h),(r,r,h),(-r,r,h),(-r+.03,-r+.03,h),(r-.03,-r+.03,h),(r-.03,r-.03,h),(-r+.03,r-.03,h),(-r+.03,-r+.03,h-.06),(r-.03,-r+.03,h-.06),(r-.03,r-.03,h-.06),(-r+.03,r-.03,h-.06)]; o=mesh(v,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,9,8),(5,6,10,9),(6,7,11,10),(7,4,8,11),(8,9,13,12),(9,10,14,13),(10,11,15,14),(11,8,12,15)],None,m,False,(x,y,z)); w=o.modifiers.new('b','BEVEL'); w.width=.006; w.segments=2; soil=(r-.035); quad([(x-soil,y-soil,z+h-.05),(x+soil,y-soil,z+h-.05),(x+soil,y+soil,z+h-.05),(x-soil,y+soil,z+h-.05)],SOIL)
    else: lathe([(0,0),(r*taper,0),(r*taper*1.02,.01),(r*.97,h-.05),(r*1.03,h-.045),(r*1.03,h),(r*.93,h),(r*.90,h-.06),(0,h-.06)],(x,y,z),m); 
SOIL=paint('soil',(.030,.021,.014),.95,.9,0,.4)
def mulch(x0,x1,y0,y1,z,n=900):
    """bark mulch over a bed"""
    if 'mu' not in _cache:
        r=[]
        mt=pbr('coated_pine|mulch',.5,(.10,.055,.030),.6,.55,1.,1.,.35,False,.55,ro=.95)
        for i in range(10):
            L,w,t=R.uniform(.03,.085),R.uniform(.008,.022),R.uniform(.004,.010); v=[(x*L/2*(1+R.uniform(-.2,.2)),y*w/2*(1+R.uniform(-.4,.3)),q*t/2) for x in(-1,1) for y in(-1,1) for q in(-1,1)]; me=bpy.data.meshes.new('mu'); me.from_pydata(v,[],BF); u=me.uv_layers.new(); u.data.foreach_set('uv',np.array([(v[k][1],v[k][0]) for f in BF for k in f],'f').ravel()); me.materials.append(mt); r.append(me)
        _cache['mu']=r
    quad([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],SOIL)
    for i in range(n): o=bpy.data.objects.new('m',R.choice(_cache['mu'])); o.location=(R.uniform(x0,x1),R.uniform(y0,y1),z+R.uniform(.004,.022)); o.rotation_euler=(R.gauss(0,.30),R.gauss(0,.30),R.uniform(0,6.3)); o.scale=(R.uniform(.7,1.4),)*3; add(o)
def lawn(x0,x1,y0,y1,z,step=.115,h=.055,col=(.085,.150,.030)):
    if 'lw' not in _cache:
        mt=leafmat('lawn',col,.45); rng=np.random.default_rng(1); _cache['lw']=[]
        for q in range(4):
            v=[];f=[]
            for i in range(230):
                p=Vector((rng.uniform(-.075,.075),rng.uniform(-.075,.075),0)); a=rng.uniform(0,6.3); b=Vector((math.cos(a),math.sin(a),0)); s=Vector((-b.y,b.x,0))*.0016; L=rng.uniform(.6,1.15); e=rng.uniform(.1,.6); k=len(v)
                for t in (0,.5,1.): c=p+b*h*L*e*t*t+Vector((0,0,h*L*(t-.2*e*t*t))); ww=1-t*.9; v+=[tuple(c-s*ww),tuple(c+s*ww)]
                f+=[(k,k+1,k+3,k+2),(k+2,k+3,k+5,k+4)]
            me=bpy.data.meshes.new('lw'); me.from_pydata(v,[],f); me.materials.append(mt); _cache['lw'].append(me)
    quad([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],paint('turf',(.035,.045,.016),.95))
    y=y0
    while y<y1:
        x=x0
        while x<x1: o=bpy.data.objects.new('l',R.choice(_cache['lw'])); o.location=(x+R.uniform(-.03,.03),y+R.uniform(-.03,.03),z); o.rotation_euler=(0,0,R.uniform(0,6.3)); o.scale=(1,1,R.uniform(.8,1.2)); add(o); x+=step
        y+=step
def rock(x,y,z,s,rz=0,n='boulder_01',col=(.40,.365,.32)):
    if 'rk' not in _cache: _cache['rk']=pbr('rock_surface|rk',.7,col,.3,1.7,1.1,1.6,.18,False,.55,ro=.92)
    P=model(n); me=P[R.randrange(len(P))][1]; lo,hi=center(me); k=s/max(hi-lo); place(me,(x,y,z-.12*s),k,rz,None,_cache['rk'])
def fern(x,y,z,s=1.,n=46):
    """a full Boston fern: arching fronds with rows of small leaflets"""
    if 'fn' not in _cache:
        mt=leafmat('fern',(.095,.20,.035),.45); _cache['fn']=[]
        for q in range(4):
            rng=np.random.default_rng(20+q); v=[];f=[]; L=.50; dr=.55+.12*q; N=34
            def at(t): return Vector((L*(t*.95),0,L*(.78*t-dr*1.25*t*t)))
            for i in range(N):
                t=.10+.90*i/N; c=at(t); d=(at(min(1,t+.02))-at(t-.02)).normalized(); l=.072*math.sin(pi*min(1,(t*.92+.10)))**.7*(1-.55*t)+.006
                for sd in(-1,1):
                    w=(Vector((0,sd,0))*.92+d*.42+Vector((0,0,rng.uniform(-.18,.10)))).normalized(); e=d*.0072; k=len(v); v+=[tuple(c-e),tuple(c+w*l*.5-e*1.1+Vector((0,0,.003))),tuple(c+w*l),tuple(c+w*l*.5+e*1.2+Vector((0,0,.003))),tuple(c+e)]; f+=[(k,k+1,k+3,k+4),(k+1,k+2,k+3)]
            for i in range(10): p,r=at(i/10),at((i+1)/10); k=len(v); v+=[(p.x,-.0016,p.z),(p.x,.0016,p.z),(r.x,.0012,r.z),(r.x,-.0012,r.z)]; f.append((k,k+1,k+2,k+3))
            me=bpy.data.meshes.new('fn'); me.from_pydata(v,[],f); me.materials.append(mt); _cache['fn'].append(me)
    for i in range(n): a=2*pi*i/n*3.03+R.uniform(-.2,.2); u=i/n; o=bpy.data.objects.new('f',R.choice(_cache['fn'])); o.matrix_world=Matrix.Translation((x+R.uniform(-.03,.03),y+R.uniform(-.03,.03),z))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(-.75*u+R.uniform(-.1,.1),4,'Y')@Matrix.Scale(s*R.uniform(.82,1.12)*(1-.25*u),4); add(o)
