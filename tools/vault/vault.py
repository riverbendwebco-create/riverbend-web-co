"""The Vault entrance film: a round bank vault door modeled from scratch, rendered with real light. The camera goes through the opening and ends exactly on the interior picture that the page's hero uses.
python vault.py OUT w|t first last [percent] [samples]   (free: pip install bpy)  w = 16:9, t = 9:16"""
import bpy,sys,os,math,random
from mathutils import Vector,Matrix
OUT,ASP=sys.argv[1:3]; A,B=int(sys.argv[3]),int(sys.argv[4]); PC=int(sys.argv[5]) if len(sys.argv)>5 else 100; SPP=int(sys.argv[6]) if len(sys.argv)>6 else 28
# wx.png / tx.png: the hero picture with a dark margin of 32% on every side (cv2 reflect, blurred)
PIC=os.environ.get('VPIC','/tmp/work/vt')+f'/{ASP}x.png'; TALL=ASP=='t'; os.makedirs(OUT,exist_ok=True)
FPS=24; pi=math.pi; R=random.Random(1904)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
# ---------- metal
def metal(n,col,ro=.3,scr=1.,dirt=.5,aniso=0.,scale=1.):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; b=N['Principled BSDF']; b.inputs['Metallic'].default_value=1
    c=N.new('ShaderNodeTexCoord'); o=c.outputs['Object']
    def noise(s,d,st=(1,1,1)):
        p=N.new('ShaderNodeMapping'); p.inputs['Scale'].default_value=st; L.new(o,p.inputs[0]); x=N.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=s; x.inputs['Detail'].default_value=d; L.new(p.outputs[0],x.inputs['Vector']); return x.outputs[0]
    def rng(v,a,b_,c_,d):
        r=N.new('ShaderNodeMapRange'); [setattr(r.inputs[i],'default_value',q) for i,q in ((1,a),(2,b_),(3,c_),(4,d))]; L.new(v,r.inputs[0]); return r.outputs[0]
    def mul(a,b_,op='MULTIPLY'):
        x=N.new('ShaderNodeMath'); x.operation=op; L.new(a,x.inputs[0]); 
        if hasattr(b_,'node'): L.new(b_,x.inputs[1])
        else: x.inputs[1].default_value=b_
        return x.outputs[0]
    big=noise(2.2*scale,5); fine=noise(38*scale,3); s1=noise(9*scale,2,(1,1,34)); s2=noise(7*scale,2,(30,1,1.4))
    pat=rng(big,.38,.68,1-dirt,1); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(col[0]*.30,col[1]*.23,col[2]*.17,1); mx.inputs[7].default_value=(*col,1); L.new(pat,mx.inputs[0]); L.new(mx.outputs[2],b.inputs['Base Color'])
    r1=rng(big,.3,.7,ro+.16,ro-.03); r2=rng(fine,.3,.7,-.05,.05); L.new(mul(r1,r2,'ADD'),b.inputs['Roughness'])
    h=mul(mul(mul(s1,s2,'MINIMUM'),.8*scr),mul(fine,.35),'ADD'); u=N.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.0035; u.inputs['Strength'].default_value=.55; L.new(h,u.inputs['Height']); L.new(u.outputs[0],b.inputs['Normal'])
    if aniso: b.inputs['Anisotropic'].default_value=aniso; g=N.new('ShaderNodeTangent'); g.direction_type='RADIAL'; g.axis='Y'; L.new(g.outputs[0],b.inputs['Tangent'])
    return m
STEEL=metal('steel',(.50,.485,.46),.27,1.,.42,.55); PLATE=metal('plate',(.23,.215,.195),.42,.8,.34); DARK=metal('dark',(.135,.125,.115),.36,.7,.6); POL=metal('polished',(.74,.72,.69),.13,.5,.18); BRASS=metal('brass',(.80,.54,.235),.20,.6,.45); RIM=metal('rim',(.60,.575,.54),.20,.9,.3,.6)
# ---------- shapes. Everything round is turned about the Y axis, which points into the room
def obj(n,v,f,m,smooth=True,auto=32):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(n,me); me.materials.append(m); S.collection.objects.link(o)
    if smooth:
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(auto))
    return o
def bev(P,r=.008,s=3,closed=False):
    o=[]; n=len(P)
    for i in range(n):
        if not closed and i in (0,n-1): o.append(P[i]); continue
        a,b,c=Vector(P[i-1]),Vector(P[i]),Vector(P[(i+1)%n]); u,w=a-b,c-b; d=min(r,u.length*.45,w.length*.45)
        if u.length<1e-6 or w.length<1e-6: o.append(P[i]); continue
        p,q=b+u.normalized()*d,b+w.normalized()*d
        for k in range(s+1): t=k/s; e=(1-t)**2*p+2*t*(1-t)*b+t*t*q; o.append(tuple(e))
    return o
def lathe(n,P,m,k=160,r=.008,ax='Y',closed=False):
    P=bev(P,r,3,closed); v=[]; f=[]; q=len(P)
    for i in range(k):
        a=2*pi*i/k; c,s=math.cos(a),math.sin(a)
        for x,y in P: v.append((x*c,y,x*s) if ax=='Y' else (x*c,x*s,y))
    for i in range(k):
        for j in range(q if closed else q-1): a,b=i*q+j,i*q+(j+1)%q; c,d=((i+1)%k)*q+(j+1)%q,((i+1)%k)*q+j; f.append((a,b,c,d) if ax=='Y' else (d,c,b,a))
    return obj(n,v,f,m)
def box(n,sx,sy,sz,m,bv=.012):
    x,y,z=sx/2,sy/2,sz/2; o=obj(n,[(i,j,k) for i in(-x,x) for j in(-y,y) for k in(-z,z)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,False)
    b=o.modifiers.new('b','BEVEL'); b.width=bv; b.segments=3; o.data.polygons.foreach_set('use_smooth',[True]*6); return o
def at(o,loc=(0,0,0),rot=(0,0,0),par=None):
    o.location=loc; o.rotation_euler=rot
    if par: o.parent=par
    return o
def copy(o,loc,rot=(0,0,0),par=None): c=o.copy(); S.collection.objects.link(c); return at(c,loc,rot,par)
def empty(loc=(0,0,0),par=None): e=bpy.data.objects.new('e',None); S.collection.objects.link(e); return at(e,loc,(0,0,0),par)
def pol(r,a): return r*math.cos(a),r*math.sin(a)
rivet=lathe('rivet',[(0,-.024),(.013,-.021),(.024,-.011),(.029,0),(.033,.004)],PLATE,20,.0); rivet.location=(0,40,0)
def hexbolt(m,r=.045,h=.034):
    v=[];f=[]
    for y,s in ((0,1),(-h*.8,1),(-h,.88)): v+=[(r*s*math.cos(pi/3*i),y,r*s*math.sin(pi/3*i)) for i in range(6)]
    for j in (0,1): f+=[(j*6+i,j*6+(i+1)%6,j*6+6+(i+1)%6,j*6+6+i) for i in range(6)]
    f.append(tuple(range(12,18))); o=obj('hex',v,f,m,True,30); o.location=(0,40,0); return o
dome=lathe('dome',[(0,-.052),(.022,-.048),(.040,-.030),(.046,-.008),(.056,-.004),(.056,.004)],BRASS,32,.003); dome.location=(0,40,0); hx=hexbolt(POL); hb=hexbolt(BRASS,.038,.03)
# ---------- the wall and its stepped round opening
RO=1.0
def wall():
    v=[];f=[];k=96;r=1.30
    for i in range(k): a=2*pi*i/k; v.append((r*math.cos(a),0,r*math.sin(a)))
    for i in range(k): a=2*pi*i/k; c,s=math.cos(a),math.sin(a); q=9/max(abs(c),abs(s)); v.append((q*c,0,q*s))
    f=[(i,k+i,k+(i+1)%k,(i+1)%k) for i in range(k)]; o=obj('wall',v,f,PLATE,False)
    for x in (-3.55,-1.98,1.98,3.55): at(box('seam',.20,.045,14,PLATE,.01),(x,-.018,0)); 
    for z in (-3.6,-1.92,1.92,3.6):  at(box('seam',14,.036,.20,PLATE,.01),(0,-.012,z))
    for x in (-3.55,-1.98,1.98,3.55):
        for i in range(-22,23):
            for d in (-.055,.055): copy(rivet,(x+d,-.040,i*.2+(.1 if d>0 else 0)))
    for z in (-3.6,-1.92,1.92,3.6):
        for i in range(-24,25):
            for d in (-.055,.055):
                x=i*.2+(.1 if d>0 else 0)
                if min(abs(x-q) for q in (-3.55,-1.98,1.98,3.55))>.12: copy(rivet,(x,-.030,z+d))
    lathe('flange',[(1.50,.01),(1.50,-.05),(1.455,-.085),(1.20,-.085),(1.17,-.055),(1.165,.01),(1.165,.10)],STEEL,220,.012)
    lathe('bead',[(1.535,.01),(1.535,-.026),(1.50,-.032),(1.49,.01)],BRASS,200,.006)
    for i in range(36): x,z=pol(1.40,2*pi*(i+.5)/36); copy(hx,(x,-.085,z),(0,-2*pi*(i+.5)/36,0))
    P=[(1.165,.06)]; r=1.165; y=.06
    for i in range(6): r2=r-.036; P+=[(r,y+.072),(r2,y+.072+.004)]; r=r2; y+=.076
    P+=[(r,y+.10),(r+.10,y+.14)]; lathe('jamb',P,RIM,220,.007)
wall(); RIN=1.165-6*.036
# ---------- the door
HX=-1.66; HY=-.20
piv=empty((HX,HY,0)); door=empty((-HX,-HY,0),piv)     # door parts are written around the middle of the opening
def D(o,loc=(0,0,0),rot=(0,0,0)): return at(o,loc,rot,door)
P=[(0,.62),(.90,.62)]; r=.905; y=.62
P=[(0,.60),(RIN-.05,.60),(RIN-.018,.57)]; r=RIN-.018; y=.52
for i in range(6): P+=[(r,y-.004),(r+.036,y-.008)]; r+=.036; y-=.076
P+=[(r,-.06),(1.135,-.10),(1.135,-.20),(1.105,-.235),(1.02,-.235)]
D(lathe('plug',P,RIM,220,.008))
D(lathe('face',[(1.03,-.232),(1.0,-.232),(.985,-.215),(.965,-.215),(.95,-.20),(.945,-.165),(.60,-.165),(.59,-.175),(.44,-.175)],DARK,220,.006))
D(lathe('ringA',[(1.005,-.20),(1.005,-.246),(.955,-.246),(.945,-.20)],BRASS,200,.008)); D(lathe('ringB',[(.60,-.15),(.60,-.205),(.555,-.212),(.545,-.15)],BRASS,160,.008))
for i in range(32): x,z=pol(1.07,2*pi*(i+.5)/32); copy(dome,(x,-.235,z),(0,0,0),door)
# turned face: fine concentric grooves catch the light
P=[]; r=.93
while r>.62: P+=[(r,-.166),(r-.004,-.172),(r-.017,-.172),(r-.021,-.166)]; r-=.026
D(lathe('grooves',P,STEEL,220,.0015))
NB=12; rods=[]; keep=[]
rod=lathe('rod',[(0,.62),(.040,.62),(.049,.605),(.049,-.02),(0,-.02)],POL,40,.004,'Z'); collar=lathe('collar',[(.050,.03),(.066,.03),(.066,-.03),(.050,-.03)],BRASS,36,.006,'Z',True)
gb=box('guide',.17,.13,.10,STEEL,.014); kb=box('keeper',.20,.17,.15,PLATE,.018)
for o in (rod,collar,gb,kb): o.location=(0,40,0)
for i in range(NB):
    a=2*pi*(i+.5)/NB; c,s=math.cos(a),math.sin(a); ro=(0,pi/2-a,0)     # local Z runs outward
    e=empty((.64*c,-.262,.64*s),door); e.rotation_euler=ro; rods.append((e,a)); copy(rod,(0,0,0),(0,0,0),e); copy(collar,(0,0,.13),(0,0,0),e)
    for r in (.70,.90): g=copy(gb,(r*c,-.245,r*s),ro,door); [copy(hb,(r*c-s*q,-.31,r*s+c*q),(0,-a,0),door) for q in (-.062,.062)]
    k=copy(kb,(1.275*c,-.165-.03,1.275*s),ro); [copy(hx,(1.275*c-s*q,-.283,1.275*s+c*q),(0,-a,0)) for q in (-.068,.068)]
# the drum that pulls the bolts in, and the wheel on its shaft
drum=empty((0,-.24,0),door)
at(lathe('drum',[(.53,.09),(.53,-.03),(.50,-.06),(.34,-.06),(.32,-.04),(.24,-.04),(.23,-.09),(.17,-.10),(.16,-.16),(0,-.16)],STEEL,180,.009),(0,0,0),(0,0,0),drum)
def gear():
    n=60; v=[];f=[]
    pr=[]
    for i in range(n):
        for d,r in ((0,.545),(.28,.545),(.40,.590),(.68,.590),(.80,.545)): pr.append((r,2*pi*(i+d)/n))
    k=len(pr)
    for y in (.035,-.028): v+=[(r*math.cos(a),y,r*math.sin(a)) for r,a in pr]
    v+=[(.49*math.cos(a),-.028,.49*math.sin(a)) for r,a in pr]
    f=[(i,k+i,k+(i+1)%k,(i+1)%k) for i in range(k)]+[(k+i,2*k+i,2*k+(i+1)%k,k+(i+1)%k) for i in range(k)]; return obj('gear',v,f,BRASS,True,25)
at(gear(),par=drum)
for i in range(NB): x,z=pol(.42,2*pi*i/NB); copy(hb,(x,-.06,z),(0,0,0),drum)
wheel=empty((0,-.62,0),drum)
def torus(n,Rm,rm,m,k=160,q=20):
    v=[((Rm+rm*math.cos(b))*math.cos(a),rm*math.sin(b),(Rm+rm*math.cos(b))*math.sin(a)) for a in [2*pi*i/k for i in range(k)] for b in [2*pi*j/q for j in range(q)]]
    return obj(n,v,[(i*q+j,((i+1)%k)*q+j,((i+1)%k)*q+(j+1)%q,i*q+(j+1)%q) for i in range(k) for j in range(q)],m)
at(torus('wrim',.43,.027,BRASS),par=wheel); at(lathe('shaft',[(.055,.55),(.055,.10),(.085,.08),(.085,.02)],POL,48,.006),par=wheel)
at(lathe('hub',[(.05,.09),(.11,.07),(.118,.0),(.105,-.045),(.07,-.06),(.062,-.085),(.035,-.10),(0,-.102)],BRASS,64,.008),par=wheel)
sp=lathe('spoke',[(.030,.08),(.022,.13),(.018,.26),(.022,.37),(.031,.415)],BRASS,28,.004,'Z'); hn=lathe('grip',[(.016,.44),(.018,.475),(.028,.50),(.030,.56),(.024,.605),(.012,.625),(0,.627)],BRASS,28,.004,'Z'); sp.location=hn.location=(0,40,0)
for i in range(5): a=pi/2+2*pi*i/5; ro=(0,pi/2-a,0); copy(sp,(0,0,0),ro,wheel); copy(hn,(0,0,0),ro,wheel)
# hinges: two heavy barrels bolted to the wall, with straps that reach across the door
for z in (.56,-.56):
    at(lathe('barrel',[(0,.30),(.075,.30),(.10,.275),(.10,.262),(.128,.25),(.128,.095),(.122,.09),(.122,-.09),(.128,-.095),(.128,-.25),(.10,-.262),(.10,-.275),(.075,-.30),(0,-.30)],STEEL,72,.006,'Z'),(HX,HY,z))
    for q in (.17,-.17): at(box('leaf',.40,.17,.145,PLATE,.016),(HX-.17,HY+.10,z+q)); [copy(hx,(HX-.29+w,HY+.015,z+q)) for w in (0,.115)]
    s=box('strap',.70,.105,.165,STEEL,.02); s.parent=piv; s.location=(.36,-.045,z); s2=box('strap2',.26,.05,.24,STEEL,.014); s2.parent=piv; s2.location=(.62,-.03,z)
    for w in (.20,.34,.55,.68): copy(hx,(w,-.098,z),(0,0,0),piv)
# back of the door, seen as it swings past
D(lathe('back',[(0,.602),(.60,.602),(.62,.63),(.86,.63),(.88,.60)],STEEL,160,.008))
for i in range(20): x,z=pol(.74,2*pi*i/20); copy(dome,(x,.63,z),(0,0,pi),door)
# ---------- the room behind: the picture itself, placed so the last frame is exactly the picture
img=bpy.data.images.load(PIC); asp=1152/2048 if TALL else 2048/1152; cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.sensor_fit='VERTICAL'; cd.sensor_height=24; cd.lens=24/(2*math.tan(math.radians(50 if TALL else 34)/2)); vh=2*math.tan(math.radians(50 if TALL else 34)/2)
Y1=.95; DP=9.; h=vh*DP; w=h*asp; m=bpy.data.materials.new('pic'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); i=n.nodes.new('ShaderNodeTexImage'); i.image=img; i.extension='EXTEND'; e=n.nodes.new('ShaderNodeEmission'); u=n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(i.outputs[0],e.inputs[0]); n.links.new(e.outputs[0],u.inputs[0])
def plane(k):
    o=obj('room',[(-w*k/2,Y1+DP,-h*k/2),(w*k/2,Y1+DP,-h*k/2),(w*k/2,Y1+DP,h*k/2),(-w*k/2,Y1+DP,h*k/2)],[(0,1,2,3)],m,False); uv=o.data.uv_layers.new(); [setattr(uv.data[q],'uv',(c,d)) for q,(c,d) in enumerate(((0,0),(1,0),(1,1),(0,1)))]; return o
room=plane(1.64); room.visible_diffuse=False; room.visible_glossy=True; room.visible_shadow=False
# ---------- light
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False; return o
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.055,.045,.036,1); W.node_tree.nodes['Background'].inputs[1].default_value=.8
area((-3.4,-4.6,4.4),(0,0,.1),(2.6,1.2),330,(1,.83,.62)); area((3.9,-3.4,1.2),(.2,0,0),(.7,3.6),62,(.80,.88,1)); area((0,-6.5,-3.4),(0,0,0),(5,.7),15,(1,.70,.42)); area((.6,-3.2,4.2),(.3,0,0),(3.2,.35),70,(1,.92,.8))
warm=area((0,2.6,.9),(0,-1.5,-.1),(2.2,1.6),62,(1,.60,.27)); spot=area((.5,1.6,-.4),(-1.6,-2.2,0),(1.2,1.2),26,(1,.62,.30))
# ---------- motion, in seconds
def ez(t,a,b,p=3.): 
    t=min(1,max(0,(t-a)/(b-a))); return t**p/(t**p+(1-t)**p)
def pose(t):
    turn=ez(t,.18,1.75,2.3); wheel.rotation_euler=(0,0,0); drum.rotation_euler=(0,-math.radians(306)*turn,0)
    for i,(e,a) in enumerate(rods):
        q=ez(t,.72+.018*(i%NB),1.60+.018*(i%NB),2.6); r=.655-.225*q+.012*math.exp(-((t-1.72)/.05)**2)*(-1); e.location=(r*math.cos(a),-.262,r*math.sin(a))
    out=ez(t,1.72,2.45,2.2)*.10; ang=ez(t,1.86,5.05,2.0)*math.radians(112); piv.rotation_euler=(0,0,-ang); door.location=(-HX,-HY-out,0)
    # push in slowly, then walk through once there is room
    y0=-(6.9 if TALL else 5.0); k=ez(t,.0,3.4,2.)*.10+ez(t,2.95,T,2.5)*.90; s=1-ez(t,1.8,T-.35,2.2); cam.location=((.0 if TALL else .42)*s,y0+(Y1-y0)*k,.10*s+.0); tg=Vector((0,Y1+DP,0)); d=Vector((-.10*s,.0,0))+tg*(1-s)+Vector((0,.4,0))*s; cam.rotation_euler=(d-cam.location).to_track_quat('-Z','Y').to_euler()
T=6.0; NF=int(T*FPS)
c=S.cycles; S.render.engine='CYCLES'; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.12; c.denoising_prefilter='FAST'; c.denoising_quality='BALANCED'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=3; c.glossy_bounces=3; c.diffuse_bounces=1; c.sample_clamp_indirect=4; S.render.use_persistent_data=True
S.view_settings.view_transform='Standard'; S.view_settings.look='None'; S.render.image_settings.file_format='PNG'; S.render.resolution_x,S.render.resolution_y=(720,1280) if TALL else (1440,810); S.render.resolution_percentage=PC; S.render.fps=FPS
S.render.use_motion_blur=True; S.render.motion_blur_shutter=.45
def key(f):
    for g in (f-1,f,f+1):
        pose(g/FPS)
        for o in [piv,door,drum,cam]+[r[0] for r in rods]: o.keyframe_insert('location',frame=g); o.keyframe_insert('rotation_euler',frame=g)
if __name__=='__main__':
    st=int(os.environ.get('STEP','1'))
    for f in range(A,min(B,NF)+1,st):
        p=f'{OUT}/{ASP}{f:03d}.png'
        if os.path.exists(p) and not os.environ.get('FORCE'): continue
        S.animation_data_clear() if S.animation_data else None; key(f); S.frame_set(f); S.render.filepath=p; bpy.ops.render.render(write_still=True); print('f',f,flush=True)
