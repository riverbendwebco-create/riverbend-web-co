"""A representative work truck, modeled from scratch in meters, with four bodies: d dump (with snowplow), s service, p platform, t tow. It is an illustration, not a Monroe drawing.
python truck.py OUT body first last [percent] [samples]     frames 0 (whole) to 40 (fully apart).  Also writes OUT/<body>.json with where each label points in every frame.  (free: pip install bpy)"""
import bpy,sys,os,math,json,random
from mathutils import Vector,Matrix
OUT,KIND=sys.argv[1:3]; A,B=int(sys.argv[3]),int(sys.argv[4]); PC=int(sys.argv[5]) if len(sys.argv)>5 else 100; SPP=int(sys.argv[6]) if len(sys.argv)>6 else 32; os.makedirs(OUT,exist_ok=True); NF=40
pi=math.pi; R=random.Random(5); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
# ---------- materials
def M(n,col,ro=.4,met=0.,coat=0.,nz=0.,ns=30,em=None,e=0,alpha=1.,trans=0.):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; I=b.inputs; I['Base Color'].default_value=(*col,1); I['Roughness'].default_value=ro; I['Metallic'].default_value=met; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.04; I['Transmission Weight'].default_value=trans
    if em: I['Emission Color'].default_value=(*em,1); I['Emission Strength'].default_value=e
    if nz:
        c=t.nodes.new('ShaderNodeTexCoord'); x=t.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=ns; x.inputs['Detail'].default_value=5; t.links.new(c.outputs['Object'],x.inputs['Vector']); u=t.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.002; u.inputs['Strength'].default_value=nz; t.links.new(x.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],I['Normal'])
        q=t.nodes.new('ShaderNodeMapRange'); q.inputs[3].default_value=max(.02,ro-.08); q.inputs[4].default_value=ro+.12; t.links.new(x.outputs[0],q.inputs[0]); t.links.new(q.outputs[0],I['Roughness'])
    return m
PAINT=M('paint',(.60,.615,.635),.30,.30,.8); GLASS=M('glass',(.012,.017,.018),.05,0,0.); GLASS.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.20; BLACK=M('black',(.012,.012,.013),.42,0,.2,.25,60); PLAST=M('plastic',(.018,.018,.019),.62,0,0,.35,160); FRAME=M('frame',(.022,.022,.024),.40,.4,.1,.35,40); RUB=M('rubber',(.012,.012,.012),.78,0,0,.3,90)
CHR=M('chrome',(.86,.87,.88),.07,1.); ALU=M('alu',(.62,.63,.65),.26,1.,0,.3,50); STEEL=M('steel',(.34,.345,.355),.36,1.,0,.45,30); RED=M('red',(.42,.008,.014),.26,.1,.9); YEL=M('yellow',(.86,.44,.018),.30,0,.7,.1,30); BODYB=M('bodyblack',(.020,.021,.023),.27,.25,.9,.08,30); GREY=M('grey',(.10,.105,.112),.38,.5,.2,.35,35); COPP=M('hose',(.02,.02,.02),.5)
LED=M('led',(1,1,1),.3,0,0,0,30,(.92,.96,1.),9); LEDS=M('leds',(1,1,1),.3,0,0,0,30,(.92,.96,1.),26); AMB=M('amber',(1,.35,.02),.3,0,.5,0,30,(1,.33,.02),7); TAIL=M('tail',(.6,.0,.0),.25,0,.8,0,30,(1,.02,.01),3.5)
def checker(): # diamond plate
    m=M('plate',(.52,.53,.55),.25,1.); t=m.node_tree; c=t.nodes.new('ShaderNodeTexCoord'); v=t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=30; p=t.nodes.new('ShaderNodeMapping'); p.inputs['Scale'].default_value=(1,1,1); p.inputs['Rotation'].default_value=(.0,.0,.785); t.links.new(c.outputs['Object'],p.inputs[0]); t.links.new(p.outputs[0],v.inputs['Vector']); v.inputs['Randomness'].default_value=0; r=t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.18; r.inputs[2].default_value=.34; r.inputs[3].default_value=1; r.inputs[4].default_value=0; t.links.new(v.outputs['Distance'],r.inputs[0]); u=t.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.004; t.links.new(r.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],t.nodes['Principled BSDF'].inputs['Normal']); return m
PLATE=checker()
# ---------- groups: every part of the truck hangs on one of these, and the groups move apart
G={}
def grp(n):
    if n not in G: e=bpy.data.objects.new(n,None); S.collection.objects.link(e); G[n]=e
    return G[n]
cur=[None]
def use(n): cur[0]=grp(n)
def put(me,m,smooth=True,ang=35,mods=()):
    o=bpy.data.objects.new('o',me); me.materials.append(m); S.collection.objects.link(o); o.parent=cur[0]
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(ang))
    return o
def mesh(v,f):
    assert max(max(q) for q in f)<len(v),(len(v),max(max(q) for q in f)); me=bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in v],[],f); me.validate(); me.update(); return me
def box(x0,x1,y0,y1,z0,z1,m,bv=.008,seg=3,rot=None):
    x0,x1=sorted((x0,x1)); y0,y1=sorted((y0,y1)); z0,z1=sorted((z0,z1)); c=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); a,b,d=(x1-x0)/2,(y1-y0)/2,(z1-z0)/2
    o=put(mesh([(i*a,j*b,k*d) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]),m,False); o.location=c
    if rot: o.rotation_euler=rot
    if bv: w=o.modifiers.new('b','BEVEL'); w.width=min(bv,min(a,b,d)*.95); w.segments=seg; w.harden_normals=False; o.data.polygons.foreach_set('use_smooth',[True]*6)
    return o
def mir(f,*a):
    for s in (1,-1): f(s,*a)
def lathe(P,loc,ax,m,k=64,ang=30):
    """P: (radius, along the axis). ax: x y z"""
    v=[];f=[];q=len(P)
    for i in range(k):
        a=2*pi*i/k; c,s=math.cos(a),math.sin(a)
        for r,h in P: v.append(dict(y=(r*c,h,r*s),x=(h,r*c,r*s),z=(r*c,r*s,h))[ax])
    for i in range(k):
        for j in range(q-1): t=(i*q+j,((i+1)%k)*q+j,((i+1)%k)*q+j+1,i*q+j+1); f.append(t if ax!='y' else t[::-1])
    o=put(mesh(v,f),m,True,ang); o.location=loc; return o
def rod(a,b,r,m,k=16):
    a,b=Vector(a),Vector(b); d=b-a; o=lathe([(0,0),(r,0),(r,d.length),(0,d.length)],a,'z',m,k); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def tube(P,r,m,k=10,n=14):
    """a hose or bent pipe through the points"""
    P=[Vector(p) for p in P]; Q=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for j in range(n): t=j/n; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    Q.append(P[-1]); v=[];f=[]; up=Vector((.13,.21,1)).normalized()
    for i,p in enumerate(Q):
        d=(Q[min(len(Q)-1,i+1)]-Q[max(0,i-1)]).normalized(); u=d.cross(up).normalized(); w=d.cross(u)
        for j in range(k): a=2*pi*j/k; v.append(p+u*r*math.cos(a)+w*r*math.sin(a))
    for i in range(len(Q)-1):
        for j in range(k): f.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    return put(mesh(v,f),m,True,60)
def prism(P,y0,y1,m,ax='y',bv=.006):
    """outline extruded sideways"""
    n=len(P); v=[(p[0],y0,p[1]) if ax=='y' else (y0,p[0],p[1]) for p in P]+[(p[0],y1,p[1]) if ax=='y' else (y1,p[0],p[1]) for p in P]; f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]; me=mesh(v,f)
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); o=put(me,m,False)
    if bv: w=o.modifiers.new('b','BEVEL'); w.width=bv; w.segments=2; w.limit_method='ANGLE'; o.data.polygons.foreach_set('use_smooth',[True]*len(f))
    return o
def text(s,size,loc,rot,m,ex=.002):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.extrude=ex; c.align_x='CENTER'; c.align_y='CENTER'; c.space_character=1.02
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf'):
        if os.path.exists(p): c.font=bpy.data.fonts.load(p)
    c.materials.append(m); o=bpy.data.objects.new('t',c); S.collection.objects.link(o); o.parent=cur[0]; o.location=loc; o.rotation_euler=rot; return o
def bolt(x,y,z,ax,r=.016,m=None): lathe([(r,.0),(r,r*.7),(r*.8,r*.9),(0,r*.9)],(x,y,z),ax,m or STEEL,6)
def cutbool(o,cs):
    for c in cs:
        w=o.modifiers.new('c','BOOLEAN'); w.object=c; w.operation='DIFFERENCE'; w.solver='EXACT'; c.hide_render=True; c.hide_viewport=False
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cab.py')).read(),'cab','exec')); exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'kit.py')).read(),'kit','exec'))
# ---------- bodies
DZ=.90
def fenders(z=.98):
    for s in(-1,1):
        v=[];f=[];n=30
        for i in range(n+1):
            a=pi*(.04+.92*i/n)
            for r in (.60,.612):
                for yy in (.62,1.15): v.append((RX+r*math.cos(a),s*yy,WR+.0+r*math.sin(a)))
        for i in range(n): k=4*i; f+=[(k,k+1,k+5,k+4),(k+2,k+6,k+7,k+3),(k+1,k+3,k+7,k+5),(k,k+4,k+6,k+2)]
        put(mesh(v,f),PLATE,True,40)
LAB={}
if KIND=='d':
    subframe(); use('sub'); tails(-5.70,.90,.98); mud(-5.02)
    use('hoist')
    for s in(-1,1): prism([(-3.05,.98),(-3.25,.98),(-4.55,1.075),(-4.45,1.12)],s*.17,s*.21,RED); prism([(-3.1,1.10),(-3.0,1.02),(-4.4,.985),(-4.5,1.03)],s*.25,s*.29,RED)
    lathe([(0,0),(.075,0),(.078,.02),(.078,.86),(.06,.90),(0,.90)],(-4.30,0,1.02),'x',GREY,36); rod((-3.42,0,1.02),(-3.02,0,1.05),.042,CHR,24); lathe([(.055,-.24),(.055,.24)],(-3.02,0,1.05),'y',STEEL,24); lathe([(.045,-.34),(.045,.34)],(-4.48,0,1.03),'y',STEEL,24)
    use('body'); X0,X1,YW,Z0,Z1=-2.36,-5.72,1.08,1.14,1.80
    box(X0,X1,-YW,YW,Z0,Z0+.05,BODYB,.006)
    for i in range(12): box(X0-.12-.28*i,X0-.18-.28*i,-YW+.02,YW-.02,Z0-.075,Z0,BODYB,.004)
    for s in(-1,1): box(X0,X1,s*.32,s*.42,Z0-.13,Z0,BODYB,.006)
    for s in(-1,1):
        box(X0,X1+.02,s*(YW-.035),s*YW,Z0,Z1,BODYB,.006); box(X0-.0,X1+.0,s*(YW-.06),s*(YW+.035),Z1-.035,Z1+.045,BODYB,.02,4); box(X0,X1,s*(YW-.01),s*(YW+.045),Z0-.03,Z0+.075,BODYB,.02,4)
        for i in (0,1,2,4,5,6): x=X0-.10-.525*i; box(x-.045,x+.045,s*(YW-.01),s*(YW+.042),Z0+.06,Z1-.02,BODYB,.018,3)
        text('MONROE',.235,(-4.035,s*(YW+.006),1.47),(pi/2,0,0 if s<0 else pi),PAINT,.002)
        for x in (X0-.4,X1+.5): marker(x,s*(YW+.045),Z0+.018,s,AMB if x>-4 else TAIL)
    box(X0-.035,X0,-YW,YW,Z0,2.30,BODYB,.006)
    for y in (-.75,-.375,0,.375,.75): box(X0,X0+.045,y-.04,y+.04,Z0,2.28,BODYB,.012)
    for y in (-.52,.52): 
        o=box(X0+.004,X0-.04,y-.30,y+.30,1.88,2.18,BLACK,.0)
        for i in range(7): box(X0+.02,X0-.05,y-.29+.09*i,y-.27+.09*i,1.88,2.18,BODYB,0)
    box(X0+.62,X0-.02,-YW,YW,2.30,2.335,BODYB,.008) # cab shield
    for s in(-1,1): prism([(X0-.03,2.30),(X0+.60,2.30),(X0+.60,2.22),(X0-.03,1.92)],s*(YW-.02),s*(YW+.0),BODYB,'y',.004)
    use('gate'); box(X1-.0,X1-.045,-YW+.01,YW-.01,Z0+.02,Z1+.02,BODYB,.008)
    for y in (-.8,-.4,0,.4,.8): box(X1-.04,X1-.08,y-.045,y+.045,Z0+.05,Z1-.02,BODYB,.014)
    for z in (Z0+.06,Z1-.02): box(X1-.04,X1-.085,-YW+.02,YW-.02,z-.04,z+.04,BODYB,.016)
    lathe([(.022,-YW-.03),(.022,YW+.03)],(X1-.04,0,Z1+.07),'y',STEEL,16)
    use('light'); box(X0+.50,X0+.18,-.62,.62,2.345,2.375,BLACK,.008); 
    for i in range(8): y=-.52+.149*i; box(X0+.47,X0+.21,y-.066,y+.066,2.372,2.455,AMB if i in(0,1,2,5,6,7) else LED,.02,4)
    for s in(-1,1): lathe([(0,0),(.055,0),(.06,.05),(0,.055)],(X0+.58,s*.80,2.40),'x',LEDS,24); lathe([(.07,-.05),(.07,.05),(.06,.055)],(X0+.58,s*.80,2.40),'x',BLACK,24)
    use('hyd'); box(-2.20,-2.33,-.92,-.56,.86,1.34,GREY,.03,4); lathe([(.045,0),(.045,.05),(.0,.05)],(-2.26,-.74,1.34),'z',BLACK,20); box(-2.20,-2.33,.50,.92,.88,1.20,GREY,.02); 
    for i in range(4): rod((-2.26,.56+.10*i,1.20),(-2.26,.56+.10*i,1.33),.012,STEEL); lathe([(0,-.02),(.018,-.015),(.022,0),(.018,.015),(0,.02)],(-2.26,.56+.10*i,1.34),'z',RED,14)
    for i in range(3): tube([(-2.26,-.60+.05*i,.90),(-2.1,-.48+.05*i,.72),(-1.2,-.50+.03*i,.62),(.2,-.52+.03*i,.60),(.86,-.40+.05*i,.60)],.014,COPP)
    # plow mount and snowplow
    use('mount'); 
    for s in(-1,1): box(.86,1.16,s*.36,s*.44,.36,.80,FRAME,.012); prism([(1.12,.34),(1.26,.34),(1.30,.44),(1.22,.92),(1.12,.92)],s*.30,s*.34,BODYB); lathe([(.028,-.07),(.028,.07)],(1.22,s*.34,.42),'y',CHR,16)
    box(1.12,1.24,-.36,.36,.84,.93,BODYB,.012); box(.98,1.10,-.40,.40,.34,.42,FRAME,.012); lathe([(0,0),(.05,0),(.05,.34),(0,.34)],(1.20,0,.93),'z',GREY,24); box(1.13,1.30,-.13,.13,.93,1.10,BLACK,.02)
    for s in(-1,1): rod((1.18,s*.33,.92),(1.18,s*.50,1.46),.022,BODYB); box(1.08,1.24,s*.34,s*.66,1.40,1.58,BLACK,.05,5); lathe([(0,0),(.062,0),(.062,.01),(0,.014)],(1.245,s*.43,1.49),'x',LEDS,28); lathe([(0,0),(.048,0),(.048,.01),(0,.014)],(1.245,s*.575,1.49),'x',AMB,28)
    use('plow'); PX=1.86
    v=[];f=[]; n=16; W=1.33 # curved moldboard
    prof=[]
    for i in range(n+1): t=i/n; a=math.radians(-28+100*t); prof.append((PX+.12-.56*(math.cos(a)-.62)*.62+.10*t*t*1.6,.16+.80*t))
    for side_ in (0,1):
        for i,(x,z) in enumerate(prof): v+=[(x-.012*side_,-W,z),(x-.012*side_,W,z)]
    k=2*(n+1)
    for i in range(n): a=2*i; f+=[(a,a+2,a+3,a+1),(k+a,k+a+1,k+a+3,k+a+2)]
    f+=[(2*n,k+2*n,k+2*n+1,2*n+1),(0,1,k+1,k)]; f+=[(2*i,k+2*i,k+2*i+2,2*i+2) for i in range(n)]+[(2*i+1,2*i+3,k+2*i+3,k+2*i+1) for i in range(n)]
    put(mesh(v,f),YEL,True,40); xb,zb=prof[0]; xt,zt=prof[-1]
    box(xb+.006,xb+.030,-W,W,.035,.235,STEEL,.004)
    for i in range(12): lathe([(0,.0),(.017,0),(.014,.012),(0,.015)],(xb+.030,-W+.12+.22*i,.185),'x',CHR,16)
    rod((xt-.01,-W,zt+.005),(xt-.01,W,zt+.005),.022,YEL,20)
    for i in range(8): y=-W+.02+.377*i; prism([(xx-.012,zz) for xx,zz in prof]+[(prof[-1][0]-.055,prof[-1][1]-.03),(prof[n//2][0]-.13,prof[n//2][1]),(prof[0][0]-.10,prof[0][1])],y-.008,y+.008,YEL,'y',0)
    for z in (.30,.62): box(PX-.30,PX-.23,-W+.03,W-.03,z,z+.07,YEL,.01)
    for s in(-1,1):
        rod((xt-.02,s*(W-.05),zt-.05),(xt-.02,s*(W-.05),zt+.52),.011,RED); lathe([(0,0),(.02,.01),(.02,.05),(0,.06)],(xt-.02,s*(W-.05),zt+.50),'z',RED,12)
        rod((1.26,s*.30,.42),(PX-.26,s*.07,.36),.035,YEL); rod((1.30,s*.16,.56),(PX-.27,s*.62,.40),.030,GREY); rod((1.52,s*.33,.49),(PX-.27,s*.62,.40),.018,CHR)
    box(1.42,1.50,-.24,.24,.32,.42,YEL,.01); rod((1.21,0,1.22),(1.42,0,.44),.007,CHR); 
    for i in range(9): t=i/8; tube([(1.24+.20*t,-.02,1.15-.72*t),(1.26+.20*t,.02,1.12-.72*t),(1.28+.20*t,-.02,1.07-.72*t)],.006,CHR,6,4)
    o=prism([(xt-.02,zt),(xt+.18,zt-.10),(xt+.20,zt-.11),(xt-.0,zt+.012)],-W,W,RUB,'y',0)
if KIND=='s': exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'service.py')).read(),'service','exec'))
if KIND=='p':
    subframe(); tails(-5.86,.98,1.12); use('sub'); mud(-5.02)
    use('body'); X0,X1,YW=-2.38,-5.86,1.215
    n=17; w=(X0-X1)/n
    WOOD=M('wood',(.20,.105,.05),.42,0,.3,.5,18)
    for i in range(12): y=-YW+.075+i*(2*YW-.15)/12; box(X0-.02,X1+.04,y+.004,y+(2*YW-.15)/12-.004,1.045,1.085,WOOD,.004)
    box(X0,X1,-YW+.04,YW-.04,1.0,1.045,BODYB,.004)
    for s in(-1,1):
        box(X0,X1,s*(YW-.075),s*YW,.985,1.095,BODYB,.010); box(X0,X1,s*(YW+.030),s*(YW+.042),1.01,1.075,ALU,.004)
        for i in range(8):
            x=X0-.12-.462*i
            for a,b,c,d in ((x-.048,x-.042,0,.036),(x+.042,x+.048,0,.036),(x-.048,x+.048,.030,.036)): box(a,b,s*(YW+c-.002),s*(YW+d),.985,1.097,BODYB,.002)
            bead((x-.050,s*(YW+.001),.99),(x-.050,s*(YW+.001),1.09),.0035,BODYB); bead((x+.050,s*(YW+.001),.99),(x+.050,s*(YW+.001),1.09),.0035,BODYB)
        for x in (X0-.35,-4.1,X1+.4): marker(x,s*YW,.947,s,AMB if x>-5 else TAIL)
    box(X1,X1-.05,-YW,YW,.92,1.095,BODYB,.010); text('MONROE',.10,(X1-.052,0,1.008),(pi/2,0,-pi/2),PAINT,.002)
    use('head'); box(X0+.0,X0+.05,-YW+.04,YW-.04,1.09,1.18,BODYB,.010); box(X0,X0+.06,-YW+.02,YW-.02,2.20,2.28,BODYB,.012)
    for i in range(6): y=-YW+.05+i*(2*YW-.10)/5; box(X0,X0+.055,y-.035,y+.035,1.09,2.24,BODYB,.010)
    for i in range(26): y=-.70+.056*i; box(X0+.018,X0+.026,y-.004,y+.004,1.55,2.18,BLACK,0)
    for i in range(12): box(X0+.018,X0+.026,-.72,.72,1.56+.055*i,1.568+.055*i,BLACK,0)
    for s in(-1,1): box(X0+.012,X0+.03,s*.74,s*(YW-.06),1.18,2.20,BODYB,0); box(X0+.012,X0+.03,-.72,.72,1.18,1.55,BODYB,0)
    use('box')
    for s in(-1,1):
        box(-2.46,-3.38,s*.66,s*1.17,.52,.93,BODYB if 0 else PLATE,.018,4) if s<0 else box(-4.95,-5.66,s*.66,s*1.17,.52,.93,PLATE,.018,4)
        x=-2.92 if s<0 else -5.30; w=.40 if s<0 else .30; q=rr(x-.046,x+.046,.745,.873,.012,.03); sheet(s,s*1.192,rr(x-w,x+w,.555,.895,.014,.06),ALU,[q],step=.12,edge=.005,flange=.020,back=ALU); paddle(x,s*1.192,.809,s); piano(.557,s*1.193,x-w+.02,x+w-.02,s,None,'x')
    use('light'); 
    for s in(-1,1): box(X0+.01,X0+.10,s*.88,s*1.08,2.29,2.37,BLACK,.02); box(X0-.0,X0+.014,s*.89,s*1.07,2.30,2.36,LEDS,.004); box(X0+.098,X0+.106,s*.89,s*1.07,2.30,2.36,AMB,.004)
if KIND=='t':
    subframe(); use('sub'); mud(-5.02); X0,X1,YW=-2.36,-5.80,1.20
    use('body'); 
    def deck(s): box(X0,X1,s*.52,s*YW,1.02,1.075,PLATE,.006); box(X0,X1,s*(YW-.05),s*(YW+.012),.965,1.09,BODYB,.022,4)
    mir(deck); box(X0,-3.86,-.52,.52,1.02,1.075,PLATE,.006); box(-4.76,X1,-.52,.52,1.02,1.075,PLATE,.006)
    for y in (-.52,.52): box(-3.86,-4.76,y-.02,y+.02,.93,1.08,BODYB,.006)
    prism([(X1,1.09),(X1-.10,1.05),(X1-.10,.72),(X1,.66)],-YW,YW,BODYB,'y',.012); text('MONROE',.13,(X1-.104,0,.90),(pi/2,0,-pi/2),PAINT,.002)
    for s in(-1,1):
        for k,m in ((1.03,TAIL),(.91,TAIL),(.79,LENS)): oval(X1-.102,s*k,.90,.100,.100,m); lathe([(.040,-.003),(.026,-.008),(0,-.010)],(X1-.102,s*k,.90),'x',CHR,28,60) if m is LENS else None
        for x in (X0-.3,-3.6,-5.0): marker(x,s*(YW+.012),1.028,s,AMB if x>-4.5 else TAIL)
    use('hitch'); box(-3.90,-4.72,-.48,.48,.92,.955,STEEL,.006); lathe([(0,0),(.075,0),(.075,.02),(.034,.04),(.034,.06),(.058,.09),(.066,.125),(.058,.158),(.03,.185),(0,.19)],(-4.31,0,.955),'z',CHR,40)
    for x in (-4.10,-4.52):
        for s in(-1,1): tube([(x-.05,s*.30,.955),(x-.05,s*.30,1.03),(x+.05,s*.30,1.03),(x+.05,s*.30,.955)],.012,CHR,10,6)
    box(-5.70,-5.98,-.055,.055,.50,.61,FRAME,.008); lathe([(0,0),(.032,0),(.032,.02),(.018,.03),(.018,.05),(.03,.075),(.018,.10),(0,.105)],(-5.93,0,.61),'z',CHR,28); box(-5.66,-5.74,-.62,.62,.50,.62,FRAME,.01)
    use('box')
    def tb(s):
        prism([(-2.42,.985),(-3.60,.985),(-3.60,.86),(-3.42,.50),(-2.42,.50)],s*.72,s*1.17,BODYB,'y',.012); prism([(-5.02,.985),(-5.74,.985),(-5.74,.56),(-5.10,.56),(-5.02,.80)],s*.72,s*1.17,BODYB,'y',.012)
        for a,b,c,d in ((-2.50,-3.38,.55,.94),(-5.12,-5.68,.61,.94)): xm=(a+b)/2; zl=(c+d)/2+.05; q=rr(xm-.046,xm+.046,zl-.064,zl+.064,.012,.03); sheet(s,s*1.192,rr(a,b,c,d,.014,.06),BODYB,[q],step=.12,edge=.005,flange=.020,back=BODYB); paddle(xm,s*1.192,zl,s); piano(c+.002,s*1.193,min(a,b)+.02,max(a,b)-.02,s,None,'x')
    mir(tb); fenders()
    use('head')
    for s in(-1,1): prism([(X0-.02,1.08),(X0+.07,1.08),(X0+.02,2.28),(X0-.05,2.28)],s*.98,s*1.05,BODYB,'y',.012)
    for i in range(4): y=-.60+.40*i; box(X0-.02,X0+.035,y-.028,y+.028,1.08,2.22,BODYB,.010)
    for z in (1.12,1.62,2.24): box(X0-.03,X0+.04,-1.02,1.02,z-.035,z+.035,BODYB,.012)
    use('light')
    for s in(-1,1): box(X0-.04,X0+.03,s*.62,s*.96,2.285,2.36,BLACK,.02); box(X0-.046,X0-.038,s*.64,s*.94,2.295,2.35,LEDS,.003)
    box(X0-.04,X0+.03,-.5,.5,2.285,2.335,BLACK,.014); 
    for i in range(5): y=-.4+.2*i; box(X0+.028,X0+.036,y-.05,y+.05,2.296,2.326,AMB,.003)
# ---------- the small things that make them real
if KIND=='d':
    use('body')
    for s in(-1,1):
        me=prism([(X0-.004,Z0+.070),(X1+.004,Z0+.070),(X1+.004,Z0+.074),(X0-.004,Z0+.074)],s*(YW-.0),s*(YW+.044),BODYB,'y',0) # sloped ledge that sheds dirt
        for i in (0,1,2,4,5,6):
            x=X0-.10-.525*i
            for q in (-.047,.047): bead((x+q,s*(YW+.002),Z0+.09),(x+q,s*(YW+.002),Z1-.05),.004,BODYB)
        v=[(X0-.01,s*(YW-.036),Z0+.20),(X1+.03,s*(YW-.036),Z0+.20),(X1+.03,s*(YW-.19),Z0+.051),(X0-.01,s*(YW-.19),Z0+.051)]; put(mesh(v,[(0,1,2,3)]),BODYB,False) # slanted floor corner
        for z in (Z0+.18,Z0+.40): tube([(X0-.27,s*(YW+.02),z),(X0-.27,s*(YW+.085),z),(X0-.49,s*(YW+.085),z),(X0-.49,s*(YW+.02),z)],.011,BODYB,10,6) # steps
        box(X1+.02,X1+.12,s*(YW-.05),s*(YW+.05),Z1+.045,Z1+.16,BODYB,.010)
    lathe([(.030,-.36),(.030,.36)],(X1+.20,0,Z0-.10),'y',STEEL,24)
    use('gate')
    for s in(-1,1):
        lathe([(0,-.03),(.030,-.03),(.030,.03),(0,.03)],(X1-.040,s*(YW-.03),Z1+.105),'y',STEEL,24); box(X1-.028,X1-.052,s*(YW-.045),s*(YW-.015),Z1-.0,Z1+.105,BODYB,.006); hexnut((X1-.040,s*(YW+.0),Z1+.105),'y',.016,.014,STEEL,True,s)
        rod((X1-.065,s*(YW-.06),Z0+.03),(X1-.065,s*(YW-.06),Z0+.14),.010,STEEL,12)
    for y in (-.8,-.4,0,.4,.8):
        for q in (-.047,.047): bead((X1-.047,y+q,Z0+.10),(X1-.047,y+q,Z1-.07),.0035,BODYB)
    use('hoist')
    for x in (-3.0,-4.46): 
        for s in(-1,1): hexnut((x,s*.33,1.045),'y',.026,.022,STEEL,True,s)
    tube([(-4.20,.07,1.08),(-4.0,.16,1.10),(-3.2,.18,1.02),(-2.5,.30,.98)],.013,COPP,10,8); tube([(-3.52,.06,1.09),(-3.3,.14,1.12),(-2.9,.22,1.02),(-2.5,.36,.98)],.013,COPP,10,8)
    use('plow')
    for s in(-1,1): tube([(1.30,s*.10,.60),(1.34,s*.05,.72),(1.26,s*.06,.86)],.011,COPP,8,8); lathe([(0,0),(.075,0),(.082,.012),(.05,.03),(.022,.035),(.022,.30),(0,.30)],(PX-.27,s*.98,.022),'z',GREY,28)
    for i in range(12): hexnut((xb+.030,-W+.12+.22*i,.110),'x',.011,.010,STEEL,True,1)
if KIND=='p':
    use('head')
    for y in (-YW+.05,YW-.05): 
        for z in (1.12,1.16): hexnut((X0-.002,y,z),'x',.010,.010,STEEL,True,-1)
    use('body')
    for y in (-.62,0,.62): lathe([(.030,-.052),(.016,-.0535),(.016,-.045)],(X1,y,.955),'x',STEEL,24)
    for s in(-1,1): oval(X1-.052,s*1.06,1.006,.055,.15,TAIL,(-1,0,0),.014) if 0 else None
    for i in range(9): box(X0-.18-.41*i,X0-.23-.41*i,-YW+.06,YW-.06,.93,1.0,BODYB,.003)
if KIND=='t':
    use('body')
    for s in(-1,1):
        bead((X0-.01,s*.52,1.077),(X1+.01,s*.52,1.077),.0035,ALU)
        for x in (-2.9,-3.6,-4.9,-5.5): # tie down rings set into the deck
            lathe([(.052,0),(.052,.004),(.044,.004),(.040,-.004),(0,-.004)],(x,s*.86,1.075),'z',STEEL,32); tube([(x+.03*math.cos(a),s*.86+.03*math.sin(a),1.083) for a in np.linspace(0,2*pi,13)],.006,CHR,8,2)
    use('hitch')
    for x in (-3.97,-4.65):
        for y in (-.40,0,.40): hexnut((x,y,.955),'z',.013,.012,STEEL)
# ---------- the hall: wet concrete, tall steel columns, strip lights. Dark at the edges so the page can carry on from it
use('room')
fl=M('floor',(.030,.031,.034),.30); t=fl.node_tree; b=t.nodes['Principled BSDF']; c=t.nodes.new('ShaderNodeTexCoord'); x=t.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=.55; x.inputs['Detail'].default_value=7; t.links.new(c.outputs['Object'],x.inputs['Vector']); q=t.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value=.38; q.inputs[2].default_value=.62; q.inputs[3].default_value=.10; q.inputs[4].default_value=.46; t.links.new(x.outputs[0],q.inputs[0]); t.links.new(q.outputs[0],b.inputs['Roughness'])
x2=t.nodes.new('ShaderNodeTexNoise'); x2.inputs['Scale'].default_value=26; x2.inputs['Detail'].default_value=6; t.links.new(c.outputs['Object'],x2.inputs['Vector']); u=t.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.004; u.inputs['Strength'].default_value=.18; t.links.new(x2.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],b.inputs['Normal'])
put(mesh([(-40,-40,0),(40,-40,0),(40,40,0),(-40,40,0)],[(0,1,2,3)]),fl,False)
for i in range(1,4): 
    for s in (-1,1): box(-40,40,s*3.05*i-.012,s*3.05*i+.012,-.01,.0015,BLACK,0) if i==1 else None
COL=M('col',(.05,.052,.056),.45,.6,0,.3,8)
for x in range(-21,16,6):
    y=9.5
    box(x-.20,x+.20,y-.02,y+.02,0,9,COL,.004); box(x-.21,x-.18,y-.18,y+.18,0,9,COL,.004); box(x+.18,x+.21,y-.18,y+.18,0,9,COL,.004)
box(-40,40,12,12.2,0,10,M('wall',(.030,.032,.036),.7,.2),0)
for z in (4.6,7.4): box(-40,40,9.3,9.7,z,z+.35,COL,.01)
# ---------- light
def area(loc,to,size,e,col,cam=False):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=cam; return o
C=Vector((-2.05,0,1.05))
area((-2.0,-1.6,6.0),(-2.0,0,0),(8.5,.55),620,(.94,.97,1.)); area((-2.0,2.2,6.2),(-2.0,0,0),(9,.4),420,(.86,.93,1.)); area((7.5,-4.6,3.2),(0,0,1.1),(.8,4.2),520,(.90,.95,1.)); area((-9.5,-3.4,2.8),(-3,0,1.2),(.6,4.2),430,(1.,.80,.60)); area((-2.2,-9.0,2.1),(-2.2,0,1.1),(11,.35),300,(.95,.97,1.)); area((3.6,6.2,3.6),(-.4,0,1.4),(3,.5),340,(1.,.20,.12)); area((-7,7.0,4.4),(-3,0,1.6),(4,.5),420,(.62,.80,1.))
for x in (-15,-9,-3,3,9): area((x,9.0,6.6),(x,11.8,2),(3.6,.12),70,(.80,.90,1.))
for x in (-12,-6,0,6): use('room'); box(x-1.6,x+1.6,8.2,8.32,6.9,6.98,M('strip%d'%x,(1,1,1),.5,0,0,0,30,(.82,.91,1.),3.2),0)
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.020,.023,.028,1); W.node_tree.nodes['Background'].inputs[1].default_value=.8
# cuts are made for good, so moving parts cannot disturb them
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); cut=[o for o in S.objects if o.type=='MESH' and any(m.type=='BOOLEAN' for m in o.modifiers)]; new=[(o,bpy.data.meshes.new_from_object(o.evaluated_get(dg))) for o in cut]; kill={m.object for o in cut for m in o.modifiers if m.type=='BOOLEAN'}
for o,me in new: o.modifiers.clear(); o.data=me; me.set_sharp_from_angle(angle=math.radians(38))
for k in kill: bpy.data.objects.remove(k)
# ---------- how it comes apart: each group slides along one engineering axis, in order
def ez(t,a,b): t=min(1,max(0,(t-a)/(b-a))); return t*t*(3-2*t)
MOVE=dict(wf=((0,.95,0),.16,.62),wfr=((0,-1.15,0),.16,.62),wr=((0,.95,0),.18,.64),wrr=((0,-1.15,0),.18,.64),cab=((0.10,0,1.42),.12,.74),hood=((.72,0,1.10),.08,.72),bumper=((.55,0,.0),.05,.55),chassis=((0,0,0),0,1),
 sub=((-.10,0,.52),.22,.80),hoist=((-.10,0,.86),.24,.84),body=((-.45,0,1.62),.10,.86),gate=((-1.35,0,1.62),.10,.90),light=((-.20,0,2.28),.06,.90),hyd=((-.05,-.55 if 0 else 0,.42),.22,.76),mount=((.95,0,.0),.06,.62),plow=((1.55,0,.0),.0,.66),
 doors=((-.45,0,1.62),.10,.86),rack=((-.45,0,2.02),.05,.90),head=((-.05,0,1.95),.08,.88),box=((-.10,0,.52),.22,.80),hitch=((-.40,0,2.25),.06,.88))
if KIND=='s': MOVE['light']=((-.45,0,2.16),.04,.92); MOVE['sub']=((-.10,0,.50),.22,.8)
if KIND in 'pt': MOVE['body']=((-.30,0,1.18),.12,.84); MOVE['light']=((-.05,0,2.12),.05,.90); MOVE['head']=((.0,0,1.70),.08,.88)
if KIND=='t': MOVE['hitch']=((-.30,0,1.86),.06,.90)
LABEL=dict(d=dict(plow=(1.95,-1.0,.85),mount=(1.2,-.34,.88),cab=(-1.1,-.8,2.28),chassis=(-1.7,-.44,.72),wfr=(.215,-1.03,.8),hyd=(-2.26,-.74,1.36),sub=(-3.4,-.46,.93),hoist=(-3.7,-.29,1.06),body=(-4.3,-1.12,1.80),light=(-2.0,-.62,2.45)),
 s=dict(cab=(-1.1,-.8,2.28),chassis=(-1.7,-.44,.72),wfr=(.215,-1.03,.8),sub=(-3.4,-.46,.93),body=(-4.9,-1.13,1.64),doors=(-2.65,-1.17,1.2),rack=(-3.2,-1.0,2.45),light=(-2.42,-1.09,2.28)),
 p=dict(cab=(-1.1,-.8,2.28),chassis=(-1.7,-.44,.72),wfr=(.215,-1.03,.8),sub=(-3.9,-.46,.93),body=(-4.6,-1.21,1.08),head=(-2.36,-1.0,2.0),box=(-2.92,-1.19,.72),light=(-2.33,-1.0,2.36)),
 t=dict(cab=(-1.1,-.8,2.28),chassis=(-1.7,-.44,.72),wfr=(.215,-1.03,.8),sub=(-3.9,-.46,.93),body=(-5.2,-1.2,1.08),hitch=(-4.31,0,1.14),head=(-2.36,-1.0,2.0),box=(-2.94,-1.19,.74),light=(-2.38,-.8,2.36)))[KIND]
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.sensor_width=36; cd.lens=50; cd.clip_end=200
def pose(f):
    p=f/NF
    for n,e in G.items():
        if n in MOVE: d,a,b=MOVE[n]; k=ez(p,a,b); e.location=Vector(d)*k
    # the camera steps back and climbs a little while it walks around
    q=ez(p,0,1); az=math.radians(-38-20*q); el=math.radians(9.5+7.5*q); r=(11.6 if KIND=='d' else 10.6)+(7.6 if KIND=='d' else 7.8)*q; tg=Vector((-2.05+ (.62+.30*q if KIND=='d' else 0),0,1.06+(.92 if KIND=='d' else 1.02)*q)); cam.location=tg+Vector((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)))*r; cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler(); bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wcv
c=S.cycles; S.render.engine='CYCLES'; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.08; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_prefilter='FAST'; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=3; c.sample_clamp_indirect=4; S.render.use_persistent_data=True
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.15; S.render.image_settings.file_format='PNG'; S.render.resolution_x,S.render.resolution_y=1600,900; S.render.resolution_percentage=PC
def aux(f):
    """flat colors by surface direction and part, for finding clean drawing lines and the outline of the truck"""
    pose(f); m=bpy.data.materials.new('aux'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); g=t.nodes.new('ShaderNodeNewGeometry'); o=t.nodes.new('ShaderNodeObjectInfo'); mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[0].default_value=.30; ad=t.nodes.new('ShaderNodeVectorMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=(.5,.5,.5); ad.inputs[2].default_value=(.5,.5,.5); t.links.new(g.outputs['Normal'],ad.inputs[0]); t.links.new(ad.outputs[0],mx.inputs[6]); w=t.nodes.new('ShaderNodeTexWhiteNoise'); w.noise_dimensions='1D'; t.links.new(o.outputs['Random'],w.inputs['W']); t.links.new(w.outputs['Color'],mx.inputs[7]); e=t.nodes.new('ShaderNodeEmission'); t.links.new(mx.outputs[2],e.inputs[0]); u=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],u.inputs[0])
    S.view_layers[0].material_override=m
    for q in S.objects:
        if q.parent is G['room']: q.hide_render=True
    S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; c.samples=4; c.use_denoising=False; S.view_settings.view_transform='Raw'; S.view_settings.look='None'; S.view_settings.exposure=0; S.render.filepath=f'{OUT}/{KIND}_aux{f:02d}.png'; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    if os.environ.get('SAVE'):
        for q in list(S.objects):
            if q.parent is G['room'] or q.type in('LIGHT','CAMERA'): bpy.data.objects.remove(q)
        bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE']); sys.exit()
    if os.environ.get('AUX'): aux(0); sys.exit()
    J={k:[] for k in LABEL}
    for f in range(NF+1):
        pose(f)
        for k,v in LABEL.items(): u=wcv(S,cam,G[k].matrix_world@Vector(v)); J[k].append([round(u.x,4),round(1-u.y,4)])
    json.dump(J,open(f'{OUT}/{KIND}.json','w'),separators=(',',':'))
    for f in range(A,B+1,int(os.environ.get('STEP','1'))):
        p=f'{OUT}/{KIND}{f:02d}.png'
        if os.path.exists(p) and not os.environ.get('FORCE'): continue
        pose(f); S.render.filepath=p; bpy.ops.render.render(write_still=True); print('f',f,flush=True)
