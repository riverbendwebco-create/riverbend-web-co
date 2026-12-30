"""Educational dental implant, modeled in millimeters and rendered part by part with a parallel camera, so the page can slide the parts along one axis and they always line up.
python implant.py OUT [what]   what: crown abut fix fixf jaw  (free: pip install bpy scikit-image)"""
import bpy,sys,os,math,numpy as np
from mathutils import Vector
from skimage.measure import marching_cubes
from scipy.interpolate import PchipInterpolator,CubicSpline
from scipy.spatial import cKDTree
OUT=sys.argv[1]; WHAT=sys.argv[2:] or ['crown','abut','fix','fixf','jaw']; os.makedirs(OUT,exist_ok=True); N=24; TURN=70; EL=math.radians(13); PX=56
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def mesh(n,V,F,mat,smooth=True):
    m=bpy.data.meshes.new(n); m.from_pydata(np.asarray(V).tolist(),[],np.asarray(F).tolist()); m.update()
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    o=bpy.data.objects.new(n,m); o.data.materials.append(mat); S.collection.objects.link(o); return o
def mat(n,col,met=0,rough=.4,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m,b,m.node_tree
def noise(nt,scale,det=4):
    t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=det; c=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'],t.inputs['Vector']); return t
def bump(nt,b,tex,dist,st=1.):
    n=nt.nodes.new('ShaderNodeBump'); n.inputs['Distance'].default_value=dist; n.inputs['Strength'].default_value=st; nt.links.new(tex.outputs[0],n.inputs['Height']); nt.links.new(n.outputs[0],b.inputs['Normal'])
CER,bc,nc=mat('ceramic',(.93,.865,.755),0,.17,Subsurface_Weight=.35,Subsurface_Scale=1.1,Coat_Weight=.6,Coat_Roughness=.05); bc.inputs['Subsurface Radius'].default_value=(1.,.75,.5)
TI,bt,nt=mat('titanium',(.50,.51,.53),1,.36); bump(nt,bt,noise(nt,28),.012,.7)
POL,bp,np_=mat('polished',(.66,.67,.69),1,.15)
GUM,bg,ng=mat('gum',(.80,.36,.35),0,.30,Subsurface_Weight=.5,Subsurface_Scale=1.6,Coat_Weight=.35,Coat_Roughness=.18); bg.inputs['Subsurface Radius'].default_value=(1.,.4,.3); bump(ng,bg,noise(ng,2.6),.05,.35)
BONE,bb,nb=mat('bone',(.86,.755,.585),0,.60,Subsurface_Weight=.25,Subsurface_Scale=.8); bump(nb,bb,noise(nb,5),.05,.5)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def field(f,lo,hi,step):
    ax=[np.arange(l,h,step) for l,h in zip(lo,hi)]; X,Y,Z=np.meshgrid(*ax,indexing='ij'); v,F,_,_=marching_cubes(f(X.astype('f4'),Y.astype('f4'),Z.astype('f4')),0,spacing=(step,)*3); return v+np.array(lo),F[:,::-1]
# ---- molar crown: walls that swell and turn in again toward the top, four cusps that slope into a central valley, grooves between them
def smax(a,b,k): return -smin(-a,-b,k)
MOLAR=dict(R=(5.35,4.95),cus=((-2.75,-2.35,7.35),(2.35,-2.45,7.05),(-2.6,2.5,7.75),(2.5,2.45,7.4)),base=0.)
def tooth(X,Y,Z,R=(5.35,4.95),cus=MOLAR['cus'],n=2.55,slope=.60,k=.95,neck=.79):
    t=np.arctan2(Y/R[1],X/R[0]); out=(np.abs(np.cos(t))**n+np.abs(np.sin(t))**n)**(-1/n)
    out=out*(1-.040*np.exp(-((np.abs(np.abs(t)-np.pi/2))/.20)**2)*np.clip(Z/3,0,1))                       # the shallow groove down each side
    p=CubicSpline([-1.5,0,1.5,3.1,4.8,6.4,8.6],[neck-.10,neck,neck+.145,1.,.965,.845,.58])(np.clip(Z,-1.5,8.6)); r=np.hypot(X/R[0],Y/R[1]); wall=(r-out*p)*min(R)
    H=None
    for x,y,h in cus:
        d=np.sqrt((X-x)**2+(Y-y)**2+.35); u=h+.35-d*slope-.018*d**2; H=u if H is None else smax(H,u,.55)
    H=H-.42*np.exp(-((Y-.10*np.sin(X*1.1))/.34)**2)*np.exp(-(X/3.4)**4)-.34*np.exp(-((X-.15+.12*Y)/.30)**2)*np.exp(-(Y/4.2)**4)-.16*np.exp(-((X+Y*.8-1.9)/.22)**2)*np.exp(-((X*X+Y*Y)/9)**2)-.16*np.exp(-((X-Y*.8+1.9)/.22)**2)*np.exp(-((X*X+Y*Y)/9)**2)
    top=(Z-H)/math.sqrt(1+slope**2); return np.maximum(smax(wall,top,k),-Z)
def crown():
    def f(X,Y,Z):
        a=tooth(X,Y,Z); hole=np.maximum(np.hypot(X,Y)-(2.62-.12*Z),Z-4.4); return np.maximum(a,-hole)
    return mesh('crown',*field(f,(-6.2,-5.8,-.3),(6.2,5.8,8.6),.075),CER)
# ---- turned parts
def lathe(n,prof,m,k=384,fn=None):
    P=np.array(prof,float); a=np.linspace(0,2*np.pi,k,endpoint=False); V=[]
    for r,z in P:
        rr=np.full(k,r) if fn is None else fn(r,z,a); V.append(np.stack([rr*np.cos(a),rr*np.sin(a),np.full(k,z)],1))
    V=np.concatenate(V); i=np.arange(k); j=(i+1)%k; F=[np.stack([i+k*q,j+k*q,j+k*(q+1),i+k*(q+1)],1) for q in range(len(P)-1)]; return mesh(n,V,np.concatenate(F),m)
def rnd(pts,r=.12,s=5):
    """round the corners of an outline"""
    P=[np.array(p,float) for p in pts]; o=[P[0]]
    for a,b,c in zip(P,P[1:],P[2:]):
        u=a-b; v=c-b; lu,lv=np.linalg.norm(u),np.linalg.norm(v); d=min(r,lu*.45,lv*.45); p,q=b+u/lu*d,b+v/lv*d
        for t in np.linspace(0,1,s): o.append((1-t)**2*p+2*t*(1-t)*b+t*t*q)
    return o+[P[-1]]
def dens(P,h=.05):
    o=[P[0]]
    for a,b in zip(P,P[1:]):
        n=max(1,int(np.linalg.norm(np.array(b)-np.array(a))/h)); o+=[np.array(a)+(np.array(b)-np.array(a))*t for t in np.linspace(0,1,n+1)[1:]]
    return o
def abut(): # z=0 is the seat of the crown; a flat on one side keeps the crown from turning
    p=rnd([(.001,4.15),(1.62,4.15),(2.18,0.12),(2.62,0.0),(2.70,-.35),(2.05,-1.75),(1.92,-1.95),(1.45,-1.98),(1.12,-3.9),(.75,-4.0),(.001,-4.0)],.16)
    def fn(r,z,a):
        rr=np.full(len(a),r)
        if .35<z<4.0: c=np.cos(a); lim=1.62+.75*max(0,1.5-z)**2; q=np.where(c>.2,lim/np.maximum(c,.2),9.); rr=smin(rr,q,.10)
        return rr
    o=lathe('abut',dens(p,.05),POL,fn=fn); return o
L=11.5
def fixture(): # z=0 is the top rim
    core=lambda z: 2.02-.03*max(0,-z)-.052*max(0,-z-6.5)**1.35
    outer=[(1.50,-3.2),(1.52,-.10),(1.62,0),(2.02,0),(2.10,-.10),(2.10,-.85)]; zs=np.arange(-.86,-L+.75,-.035); P=rnd(outer,.06,4)+[(core(z),z) for z in zs]; zb=zs[-1]; rb=core(zb); P+=[(rb*math.cos(t),zb-.72*math.sin(t)) for t in np.linspace(.12,math.pi/2-.001,12)]
    K=288
    def fn(r,z,a):
        rr=np.full(len(a),r)
        if z>-.86 or r<1.: 
            if z>-.86: return rr
        ph=a/(2*np.pi); mic=np.clip((z+3.0)/.4,0,1)*np.clip((-.86-z)/.15,0,1); mac=np.clip((-2.7-z)/.6,0,1)*np.clip((z+L-.05)/.8,0,1)
        t=(-z/.36+ph)%1; rr=rr+mic*.10*(1-np.abs(2*t-1))
        t=(-z/.95+ph)%1; tri=np.where(t<.62,np.clip(t/.62,0,1)**1.15,np.clip((1-t)/.38,0,1)); rr=rr+mac*.44*np.clip(tri*1.18,0,1)
        if z<-L+4.6: # three cutting flutes near the tip
            d=np.abs(((a*3/(2*np.pi)+z*.05)%1)-.5)*2; w=np.clip((-L+4.6-z)/1.2,0,1); rr=rr-w*.62*np.clip((d-.72)/.28,0,1)
        return rr
    return lathe('fix',P,TI,K,fn)
# ---- the finished view: a clean cutaway. Bone with its fine open structure, gum, and the teeth on either side
def teethmat(): return mat('enamel',(.90,.80,.645),0,.22,Subsurface_Weight=.35,Subsurface_Scale=1.,Coat_Weight=.4,Coat_Roughness=.08)[0]
def natural(x,R,cus,roots,m,rot=0,z=1.5,low=13.):
    def f(X,Y,Z):
        cr=tooth(X,Y,Z,R=R,cus=cus,neck=.80); t=None
        for rx,ry,ex,ey,ln in roots:
            u=np.clip(-Z/ln,0,1); d=np.hypot((X-rx-ex*u)/1.,(Y-ry-ey*u)/1.12)-(2.15*(1-u)**.62+.30) ; d=np.maximum(d,np.maximum(Z-1.2,-Z-ln)); t=d if t is None else smin(t,d,1.1)
        nk=.80-.045*np.clip(-Z,0,6); neck=np.maximum((np.hypot(X/(R[0]*nk),Y/(R[1]*nk))-1)*3.4,np.maximum(Z-1.2,-Z-2.2)); return smin(np.maximum(cr,-Z-.02),smin(t,neck,1.9),.35)
    o=mesh('t',*field(f,(-R[0]-1.2,-R[1]-1.,-low-.4),(R[0]+1.2,R[1]+1.,8.8),.12),m); o.location=(x,0,z); o.rotation_euler=(0,0,rot); return o
def jaw():
    E=teethmat(); natural(-11.0,(5.3,4.9),((-2.7,-2.3,6.9),(2.3,-2.4,6.7),(-2.6,2.4,7.2),(2.4,2.4,6.9)),((-2.1,0,-.8,.2,12.5),(2.0,0,.5,.2,12.)),E,.05); natural(9.35,(3.65,4.3),((0,-2.2,7.7),(-.3,2.2,6.6)),((0,0,.5,.2,13.),),E,-.04); natural(16.8,(3.55,4.1),((0,-2.1,7.9),(-.2,2.1,6.2)),((0,0,.4,.2,13.4),),E,-.05); natural(-22.0,(5.4,4.9),((-2.7,-2.3,6.8),(2.3,-2.4,6.6),(-2.6,2.4,7.),(2.4,2.4,6.8)),((-2.1,0,-.8,.2,12.),(2.0,0,.5,.2,12.)),E,.05)
    R=np.random.default_rng(4); crest=lambda X:-.35+.55*np.exp(-((X+5.7)/1.3)**2)+.55*np.exp(-((X-5.7)/1.)**2)+.35*np.sin(X*.23+1)
    P=R.uniform((-27,-1.2,-21),(27,2.6,0),(int(54*3.8*21*4.6),3)); T=cKDTree(P); rad=R.uniform(.12,.40,len(P))
    def bone(X,Y,Z):
        c=crest(X); slab=np.maximum(np.maximum(-Y,Y-7.),np.maximum(Z-c,-Z-20.)); near=(Y<2.7); q=np.stack([X[near],Y[near]*1.,Z[near]*.92],1); d,i=T.query(q,k=3,workers=-1); pore=np.min(d-rad[i],1)
        deep=np.clip((c[near]-Z[near]-1.25)/.9,0,1); imp=np.clip((np.abs(X[near])-2.75)/.5,0,1)*1.+np.clip((-Z[near]-12.2)/.5,0,1); hole=pore+.75*(1-deep)+.6*(1-np.clip(imp,0,1)); f=slab.copy(); f[near]=np.maximum(f[near],-smax(hole,Y[near]*0-1,.05)*.9); return f
    mesh('bone',*field(bone,(-25,-.3,-20.2),(25,7.3,1.2),.10),BONE)
    mesh('back',[(-25,2.4,-20),(25,2.4,-20),(25,2.4,-1.4),(-25,2.4,-1.4)],[(0,1,2,3)],mat('marrow',(.80,.64,.47),0,.8)[0],False)
    def gum(X,Y,Z):
        top=2.05+1.75*np.exp(-((X+5.6)/.95)**2)+1.75*np.exp(-((X-5.62)/.85)**2)+1.6*np.exp(-((X-13.05)/.85)**2)+1.7*np.exp(-((X+16.5)/.95)**2)-.03*(Y-2)**2; c=crest(X)+.02
        return smax(smax(Z-top,-Y+.02,.32),np.maximum(Y-7.,c-Z),.10)
    mesh('gum',*field(gum,(-25,-.2,-1.2),(25,7.3,4.6),.12),GUM)
# ---- light: a white studio, soft panels front left and above, a darker strip so the metal has edges
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nw=w.node_tree; bgn=nw.nodes['Background']; tc=nw.nodes.new('ShaderNodeTexCoord'); sx=nw.nodes.new('ShaderNodeSeparateXYZ'); rp=nw.nodes.new('ShaderNodeValToRGB'); mp=nw.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1; mp.inputs[2].default_value=1; nw.links.new(tc.outputs['Generated'],sx.inputs[0]); nw.links.new(sx.outputs[2],mp.inputs[0]); nw.links.new(mp.outputs[0],rp.inputs[0]); nw.links.new(rp.outputs[0],bgn.inputs[0]); rp.color_ramp.elements[0].color=(.42,.44,.43,1); rp.color_ramp.elements[1].color=(.92,.94,.95,1); bgn.inputs[1].default_value=.62
def panel(loc,size,e,col=(1,1,1),to=(0,0,0)):
    l=bpy.data.lights.new('p','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('p',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
panel((-34,-30,30),(22,34),21000,(1,.97,.92)); panel((36,-20,10),(8,44),7500,(.92,.97,1)); panel((4,20,42),(40,24),12000)
def strip(x,y,wd,h,c):
    m=bpy.data.materials.new('s'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); e=n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*c,1); u=n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0],u.inputs[0]); a=math.atan2(y,x); t=np.array([-math.sin(a),math.cos(a)])*wd/2; o=mesh('strip',[(x-t[0],y-t[1],-h),(x+t[0],y+t[1],-h),(x+t[0],y+t[1],h),(x-t[0],y-t[1],h)],[(0,1,2,3)],m,False); o.visible_camera=False; o.visible_shadow=False; o.visible_diffuse=False
strip(9,-46,9,40,(.05,.07,.065)); strip(-46,-8,12,40,(.06,.08,.075))
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.type='ORTHO'; cd.clip_end=400
def shot(name,cx,cz,wm,hm,px,spp=36):
    d=Vector((0,-math.cos(EL),math.sin(EL))); up=Vector((0,math.sin(EL),math.cos(EL))); cam.location=Vector((cx,0,0))+up*cz+d*120; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); S.render.resolution_x=round(wm*px); S.render.resolution_y=round(hm*px); cd.sensor_fit='HORIZONTAL'; cd.ortho_scale=wm; S.cycles.samples=spp; S.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.use_adaptive_sampling=True; c.adaptive_threshold=.06; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=4; S.render.film_transparent=True; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.55; S.render.use_persistent_data=True
ANG=[math.radians(-TURN/2+TURN*i/(N-1)) for i in range(N)]
if __name__=='__main__':
    # crop windows in millimeters around each part, written for the page: center (up the screen), width, height
    PART=dict(crown=(crown,3.6,12.4,11.0),abut=(abut,.1,6.4,9.6),fix=(fixture,-5.6,5.8,13.4),fixf=(fixture,-5.6,5.8,13.4))
    test='test' in WHAT
    if 'jaw' in WHAT:
        jaw(); a=ANG[-1]; f=fixture(); b=abut(); b.location.z=1.98; k=crown(); k.location.z=1.98
        for o in (f,b,k): o.rotation_euler=(0,0,a)
        shot('jaw',0,-3.6*math.cos(EL),46,28,24 if test else 40,48); print('done jaw',flush=True)
    for k,(mk,cz,wm,hm) in PART.items():
        [bpy.data.objects.remove(o) for o in list(S.objects) if o.type=='MESH' and not o.name.startswith('strip')]
        if k not in WHAT: continue
        o=mk(); 
        if k=='fixf': # only what is in front of the opening: the near half of the rim and the body
            me=o.data; import bmesh; b=bmesh.new(); b.from_mesh(me); b.free()
        for i,a in enumerate(ANG):
            if test and i!=8: continue
            o.rotation_euler=(0,0,a)
            shot(f'{k}{i:02d}',0,cz*math.cos(EL),wm,hm,PX)
        bpy.data.objects.remove(o); print('done',k,flush=True)
