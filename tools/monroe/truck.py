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
PAINT=M('paint',(.60,.615,.635),.30,.30,.8); GLASS=M('glass',(.006,.008,.011),.05,0,0.); GLASS.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.20; BLACK=M('black',(.012,.012,.013),.42,0,.2,.25,60); PLAST=M('plastic',(.018,.018,.019),.62,0,0,.35,160); FRAME=M('frame',(.022,.022,.024),.40,.4,.1,.35,40); RUB=M('rubber',(.012,.012,.012),.78,0,0,.3,90)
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
# ---------- wheels
WR=.465
def wheel(x,y,s,dual=False,front=False):
    """s=+1: outside faces +y"""
    def tire(yc):
        w=.128; P=[(.262,-w*.80),(.285,-w*.97),(.34,-w*1.06),(.405,-w*1.02),(.437,-w*.90),(.446,-w*.78),(.448,0),(.446,w*.78),(.437,w*.90),(.405,w*1.02),(.34,w*1.06),(.285,w*.97),(.262,w*.80)]; lathe(P,(x,yc,WR),'y',RUB,96,60)
        n=44; v=[];f=[] # tread blocks
        for row,(a,b,off) in enumerate(((-.90,-.52,0),(-.46,-.06,.5),(.06,.46,0),(.52,.90,.5))):
            for i in range(n):
                t0=2*pi*(i+off+.10)/n; t1=2*pi*(i+off+.86)/n; k=len(v)
                for r in (.440,.4655):
                    for t in (t0,t1):
                        for yy in (a*w,b*w): v.append((r*math.cos(t+(.03 if yy>0 else -.03)),yy,r*math.sin(t+(.03 if yy>0 else -.03))))
                f+=[(k+4,k+5,k+7,k+6),(k,k+4,k+6,k+2),(k+1,k+3,k+7,k+5),(k,k+1,k+5,k+4),(k+2,k+6,k+7,k+3)]
        o=put(mesh(v,f),RUB,False); o.location=(x,yc,WR)
        for q in (.36,.385): lathe([(q,s*w*1.055),(q+.006,s*w*1.075),(q+.012,s*w*1.055)],(x,yc,WR),'y',RUB,64)
    tire(y)
    if dual: tire(y-s*.31)
    e=y+s*.128
    # steel rim and disc with hand holes
    lathe([(.268,-.25),(.262,-.12),(.250,-.06),(.262,-.02),(.272,-.004),(.276,0),(.268,.004)],(x,y+s*.115 if s>0 else y-.115,WR),'y',ALU,96) if s>0 else lathe([(.268,.25),(.262,.12),(.250,.06),(.262,.02),(.272,.004),(.276,0),(.268,-.004)],(x,y-.115,WR),'y',ALU,96)
    d=(-.03 if front else -.115); c0=y+s*(.115+d); prof=[(.255,-.03),(.235,-.005),(.200,.0),(.150,.004),(.125,.03),(.0,.032)] if front else [(.255,.03),(.235,.012),(.200,.0),(.150,-.004),(.118,.0),(.0,.002)]
    o=lathe([(r,s*h) for r,h in prof],(x,c0,WR),'y',ALU,96)
    cs=[]
    for i in range(8):
        a=2*pi*(i+.5)/8; c=lathe([(0,-.1),(.027,-.1),(.027,.1),(0,.1)],(x+.196*math.cos(a),c0,WR+.196*math.sin(a)),'y',ALU,20); cs.append(c)
    cutbool(o,cs); lathe([(.24,-.02*s),(.24,-.03*s),(0,-.03*s)],(x,c0-s*.02,WR),'y',BLACK,48)
    hub=.05 if front else .11; lathe([(.092,0),(.092,s*hub*.6),(.078,s*hub*.8),(.070,s*hub),(.0,s*hub)],(x,c0+s*(.03 if front else 0),WR),'y',CHR if front else STEEL,48)
    for i in range(10): a=2*pi*i/10; o=lathe([(.0125,0),(.0125,s*.026),(.007,s*.034),(0,s*.034)],(x+.132*math.cos(a),c0+s*(.024 if front else 0),WR+.132*math.sin(a)),'y',CHR,10)
FX,RX=.215,-4.30
use('wf'); wheel(FX,.905,1,front=True); use('wfr'); wheel(FX,-.905,-1,front=True); use('wr'); wheel(RX,.985,1,True); use('wrr'); wheel(RX,-.985,-1,True)
# ---------- chassis
use('chassis'); BK=-5.62
def rail(s):
    y=s*.43; box(.86,BK,y-.004,y+.004,.62,.84,FRAME,.002); 
    for z in (.62,.832): box(.86,BK,y-s*.004,y-s*.075,z,z+.008,FRAME,.002)
    x=.6
    while x>BK+.1: bolt(x,y+s*.004,.80 if int(x*7)%2 else .66,'y',.011) if s>0 else bolt(x,y-.012,.80,'y',.011); x-=.24
    # leaf springs, shackles, shocks
    for X,L in ((FX,.62),(RX,.74)):
        for i in range(5 if X==RX else 4):
            l=L*(1-.17*i); v=[];f=[]; n=12
            for j in range(n+1):
                t=-1+2*j/n; xx=X+l*t; zz=.50-.016*i+.115*(t*l/L)**2
                for yy in (-.034,.034):
                    for h in (0,.013): v.append((xx,s*.53+yy,zz+h))
            for j in range(n): k=j*4; f+=[(k,k+4,k+5,k+1),(k+2,k+3,k+7,k+6),(k+1,k+5,k+7,k+3),(k,k+2,k+6,k+4)]
            put(mesh(v,f),GREY,True,40)
        rod((X+L,s*.53,.625),(X+L-.02,s*.53,.74),.018,FRAME); rod((X-L,s*.53,.625),(X-L-.03,s*.53,.74),.018,FRAME); lathe([(.036,-.045),(.036,.045)],(X+L,s*.53,.62),'y',BLACK,16); lathe([(.036,-.045),(.036,.045)],(X-L,s*.53,.62),'y',BLACK,16)
        rod((X-.24,s*.60,.44),(X-.40,s*.50,.80),.034,BLACK); rod((X-.24,s*.60,.40),(X-.40,s*.50,.86),.014,CHR)
        for q in (-.05,.05): tube([(X+q,s*.49,.40),(X+q,s*.49,.52),(X+q,s*.53,.535),(X+q,s*.57,.52),(X+q,s*.57,.40)],.009,STEEL,8,5)
mir(rail)
for x in (.70,-.55,-1.55,-2.6,-3.55,-4.95,BK+.06): box(x-.035,x+.035,-.43,.43,.66,.80,FRAME,.006)
# engine and transmission between the rails
box(.52,-.42,-.27,.27,.70,1.16,GREY,.05,4); box(.46,-.36,-.21,.21,1.16,1.27,BLACK,.04,4)
for i in range(4): 
    for s in(-1,1): lathe([(.035,0),(.035,.05),(.02,.07),(0,.07)],(.34-.22*i,s*.16,1.26),'z',ALU,16)
lathe([(.0,0),(.27,0),(.27,.03),(.24,.05),(.24,.06),(0,.06)],(.60,0,.98),'x',BLACK,48); box(.78,.82,-.40,.40,.76,1.30,ALU,.01)
for i in range(22): box(.822,.826,-.39,.39,.78+.0235*i,.788+.0235*i,GREY,0)
lathe([(.25,0),(.25,-.10),(.19,-.26),(.17,-.62),(.12,-.74),(.06,-.78),(0,-.78)],(-.42,0,.84),'x',ALU,48)
for i in range(6): lathe([(.20-.004*i,-.0),(.21-.004*i,-.008),(.20-.004*i,-.016)],(-.62-.09*i,0,.84),'x',ALU,40)
rod((-1.20,0,.82),(-2.6,0,.74),.052,STEEL,24); rod((-2.66,0,.74),(RX+.30,0,.50),.052,STEEL,24)
for x,z in ((-1.24,.82),(-2.62,.74),(RX+.32,.50)): lathe([(.0,-.05),(.072,-.05),(.072,.05),(0,.05)],(x,0,z),'x',GREY,20)
lathe([(.0,-.2),(.05,-.2),(.09,-.12),(.17,-.07),(.185,0),(.17,.10),(.07,.18),(.05,.26),(0,.26)],(RX,0,WR),'x',GREY,40); lathe([(.062,-.80),(.066,-.3),(.10,-.16),(.10,.16),(.066,.3),(.062,.80)],(RX,0,WR),'y',GREY,32); lathe([(.05,-.78),(.055,-.3),(.09,-.1),(.09,.1),(.055,.3),(.05,.78)],(FX,.0,WR),'y',GREY,32)
for X in (FX,RX):
    for s in(-1,1): lathe([(0,-.055),(.185,-.055),(.19,-.04),(.19,.04),(.185,.055),(0,.055)],(X,s*.74,WR),'y',STEEL,48)
# exhaust, tanks, battery box, air tank
tube([(-.3,-.30,.72),(-.9,-.34,.60),(-1.6,-.34,.56),(-2.1,-.34,.56)],.038,ALU); lathe([(.0,0),(.045,0),(.105,-.05),(.105,-.75),(.045,-.80),(0,-.80)],(-2.1,-.34,.56),'x',ALU,40); tube([(-2.9,-.34,.56),(-3.4,-.36,.60),(-3.75,-.55,.52),(-3.86,-1.0,.46)],.038,CHR)
o=box(-2.32,-3.42,.52,.94,.44,.78,PLAST,.07,5); 
for x in (-2.55,-3.18): box(x-.025,x+.025,.51,.95,.43,.79,STEEL,.02); 
lathe([(.05,0),(.05,.035),(0,.035)],(-2.44,.94,.68),'y',BLACK,24)
box(-2.36,-2.92,-.52,-.92,.46,.78,PLAST,.03); 
for i in range(5): box(-2.42-.10*i,-2.45-.10*i,-.915,-.93,.50,.74,PLAST,.004)
lathe([(0,0),(.09,-.03),(.10,-.06),(.10,-.50),(.09,-.53),(0,-.56)],(-3.05,-.70,.60),'x',GREY,32)
# ---------- cab
use('cab'); CX0,CX1=-.40,-2.12; YB=.995
def ring(z,x0,x1,yh,r,bulge=0.,n=12):
    """rounded rectangle seen from above; x0 front, x1 back"""
    P=[]
    for cx,cy,a0 in ((x0-r,yh-r,0),(x1+r,yh-r,90),(x1+r,-yh+r,180),(x0-r,-yh+r,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    Q=[]
    for i in range(len(P)): # keep the straight sides divided so the front can bow
        a,b=P[i],P[(i+1)%len(P)]; m=8 if i%(n+1)==n else 1
        for j in range(m): t=j/m; Q.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
    return [Vector((x+(bulge*(1-(y/yh)**2) if x>x0-r-.02 else 0),y,z)) for x,y in Q]
def loft(rs,m,ang=40,cap=True):
    v=[p for r in rs for p in r]; n=len(rs[0]); f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rs)-1) for j in range(n)]
    if cap: f+=[tuple(range((len(rs)-1)*n,len(rs)*n)),tuple(range(n-1,-1,-1))]
    return put(mesh(v,f),m,True,ang)
# lower cab
low=loft([ring(z,CX0+dx,CX1,y,r) for z,y,r,dx in ((.66,.90,.05,0),(.70,.945,.06,0),(.80,.985,.07,0),(1.05,1.005,.07,0),(1.28,1.005,.07,0),(1.315,.996,.07,0),(1.34,1.0,.07,0),(1.47,.990,.07,0),(1.53,.968,.07,0),(1.55,.94,.07,-.01))],PAINT)
# greenhouse
def gh(z):
    t=(z-1.53)/(2.24-1.53); return (-.42-.70*t-.05*t*t,CX1+.02+.05*t,.955-.155*t-.02*t*t)
rs=[]
for z in (1.52,1.60,1.75,1.90,2.05,2.16,2.22): f,b,y=gh(z); rs.append(ring(z,f,b,y,.13,.075))
f,b,y=gh(2.24); rs+= [ring(2.262,f-.03,b+.02,y-.025,.13,.075),ring(2.290,f-.10,b+.06,y-.08,.13,.07),ring(2.302,f-.22,b+.14,y-.18,.13,.05),ring(2.308,f-.36,b+.3,y-.36,.10,.02)]
loft(rs,PAINT)
# windows sit just proud of the shell
def patch(pts,fn,m,off=.006,sub=10):
    """rounded outline given in the window's own flat, laid onto the shell"""
    import mathutils.geometry as mg
    c=Vector((sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts))); P=[]; n=len(pts)
    for i in range(n):
        a,b,d=Vector(pts[i-1]),Vector(pts[i]),Vector(pts[(i+1)%n]); r=min(.07,(a-b).length*.4,(d-b).length*.4); p,q=b+(a-b).normalized()*r,b+(d-b).normalized()*r
        for k in range(7): t=k/6; P.append((1-t)**2*p+2*t*(1-t)*b+t*t*q)
    Q=[]
    for i in range(len(P)): 
        a,b=P[i],P[(i+1)%len(P)]; mm=max(1,int((b-a).length/.05)); Q+=[a+(b-a)*(j/mm) for j in range(mm)]
    P=Q; # and rings toward the middle, so it can follow the bow of the shell
    v=[];f=[];k=len(P);L=8
    for i in range(L): 
        for p in P: q=c+(p-c)*(1-i/L); v.append(fn(q.x,q.y,off))
    v.append(fn(c.x,c.y,off)); f=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(L-1) for j in range(k)]+[((L-1)*k+j,(L-1)*k+(j+1)%k,L*k) for j in range(k)]; return put(mesh(v,f),m,True,80)
def side(s): return lambda x,z,o: Vector((x,s*(gh(z)[2]+o),z))
def front(y,z,o): f,b,yh=gh(z); return Vector((f+.075*(1-(y/yh)**2)+o*1.4,y,z+o*.7))
def back(y,z,o): return Vector((gh(z)[1]-o,y,z))
for s in(-1,1):
    patch([(-.66,1.585),(-1.17,2.17),(-1.40,2.185),(-1.40,1.585)],side(s),GLASS); patch([(-1.47,1.585),(-1.47,2.185),(-2.00,2.175),(-2.03,1.585)],side(s),GLASS)
    patch([(-.60,1.555),(-1.155,2.20),(-2.03,2.205),(-2.065,1.555)],side(s),BLACK,.0025)
patch([(-.845,1.575),(-.715,2.185),(.715,2.185),(.845,1.575)],front,GLASS,.008); patch([(-.885,1.55),(-.745,2.215),(.745,2.215),(.885,1.55)],front,BLACK,.003); patch([(-.66,1.66),(-.60,2.13),(.60,2.13),(.66,1.66)],back,GLASS)
# door lines, handles, cladding
for s in(-1,1):
    for x in (-.50,-1.435,-2.055): box(x-.004,x+.004,s*.985,s*1.012,.80,1.54,BLACK,.0)
    box(-.50,-2.055,s*.985,s*1.012,.795,.803,BLACK,0)
    box(-1.22,-1.38,s*1.0,s*1.030,1.395,1.43,CHR,.012); box(-1.98,-1.84,s*1.0,s*1.030,1.395,1.43,CHR,.012)
    box(-.46,-2.10,s*1.0,s*1.016,.86,.95,PLAST,.012)
    # running board, mirror
    box(-.52,-2.08,s*.93,s*1.10,.545,.60,PLAST,.02); box(-.56,-2.04,s*.96,s*1.085,.600,.606,PLATE,0)
    for x in (-.8,-1.8): rod((x,s*.60,.66),(x,s*.98,.57),.018,FRAME)
    rod((-.60,s*.96,1.60),(-.55,s*1.17,1.62),.017,PLAST); rod((-.62,s*.94,1.86),(-.56,s*1.17,1.84),.017,PLAST); box(-.53,-.63,s*1.11,s*1.315,1.545,1.90,PLAST,.035,5); box(-.628,-.636,s*1.13,s*1.295,1.63,1.88,CHR,.0); box(-.524,-.530,s*1.20,s*1.30,1.60,1.625,AMB,.002)
for y in (-.52,-.26,0,.26,.52): box(-1.33,-1.45,y-.045,y+.045,2.292,2.325,AMB,.012)
for s in(-1,1): rod((-.41,s*.42-.1,1.565),(-.60,s*.42+.33,1.72),.007,BLACK)
box(-.36,-.44,-.80,.80,1.545,1.562,PLAST,.006)
# ---------- front end: hood and fenders
use('hood')
def nose(z,x0,yh,r,crown=0,drop=0):
    P=ring(z,x0,-.425,yh,r,.055)
    for p in P: k=max(0,(p.x+.425)/1.35); p.z-=drop*k**1.6
    # square at the cowl
    for p in P:
        if p.x<-.36: p.y=max(-yh,min(yh,p.y*1.0)); 
    return P
hs=[nose(z,x,y,r,0,d) for z,x,y,r,d in ((.60,.80,.93,.20,0),(.64,.83,.965,.20,0),(.80,.87,.99,.21,0),(.92,.89,1.0,.215,0),(1.05,.90,1.005,.22,0),(1.24,.895,1.005,.23,.01),(1.36,.885,.998,.24,.035),(1.44,.872,.982,.25,.065),(1.495,.85,.945,.25,.095),(1.528,.81,.88,.25,.115),(1.545,.75,.78,.25,.125),(1.552,.66,.62,.22,.128))]
hood=loft(hs,PAINT,50)
cs=[lathe([(0,-1.2),(.555,-1.2),(.555,1.2),(0,1.2)],(FX,0,WR+.03),'y',BLACK,72),box(.70,-.60,-.80,.80,.5,1.40,BLACK,0),box(.84,1.1,-.60,.60,.86,1.30,BLACK,.0)]; cutbool(hood,cs)
o=box(.70,-.34,-.36,.36,1.40,1.575,PAINT,.06,5,(0,math.radians(5.4),0)) # raised center of the hood
for s in(-1,1):
    box(.48,.10,s*.20,s*.29,1.528,1.545,PLAST,.006,2,(0,math.radians(5.4),0))
    # wheel lips
    v=[];f=[];n=40
    for i in range(n+1):
        a=pi*(-.07+1.14*i/n)
        for r,yy in ((.545,.965),(.545,1.035),(.575,1.045),(.612,1.030),(.618,.985)): v.append((FX+r*math.cos(a),s*yy,WR+.03+r*math.sin(a)))
    for i in range(n):
        for j in range(4): f.append((i*5+j,i*5+j+1,(i+1)*5+j+1,(i+1)*5+j) if s>0 else (i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1))
    put(mesh(v,f),PLAST,True,50)
    # inner fender
    v=[];f=[]
    for i in range(n+1):
        a=pi*(-.02+1.04*i/n); v+=[(FX+.552*math.cos(a),s*.98,WR+.03+.552*math.sin(a)),(FX+.552*math.cos(a),s*.62,WR+.03+.552*math.sin(a))]
    put(mesh(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)]),PLAST,True,60)
# grille
box(.86,.90,-.585,.585,.875,1.290,BLACK,.01)
for i in range(6): box(.892,.925,-.565,.565,.905+.066*i,.931+.066*i,CHR,.010,4)
for y in (-.6,.6): box(.885,.930,y-.022,y+.022,.86,1.31,CHR,.012,4)
for z in (.858,1.312): box(.885,.932,-.622,.622,z-.02,z+.02,CHR,.012,4)
text('MONROE',.112,(.948,0,1.10),(pi/2,0,pi/2),LED,.004); box(.920,.944,-.29,.29,1.045,1.155,BLACK,.01)
# headlights
for s in(-1,1):
    o=box(.70,.905,s*.635,s*.930,1.045,1.295,GLASS,.04,5); o.rotation_euler=(0,0,-s*.16); 
    for z in (1.125,1.215): o=lathe([(0,0),(.052,0),(.052,.012),(.044,.016),(0,.017)],(.905,s*.735,z),'x',LEDS,32); lathe([(.066,0),(.066,.02),(.054,.02)],(.900,s*.735,z),'x',CHR,32)
    o=box(.880,.888,s*.80,s*.915,1.07,1.27,LED,.004); o.rotation_euler=(0,0,-s*.42); o.location=(.868,s*.862,1.17)
    o=box(.70,.80,s*.968,s*1.006,1.09,1.16,AMB,.01)
# bumper
use('bumper')
def bump(m,x0,z0,z1,d):
    n=24; v=[];f=[]
    for i in range(n+1):
        t=-1+2*i/n; y=1.03*t; x=x0-.20*abs(t)**3.4
        for dx,z in ((0-d,z0+.02),(-.012,z0),(.0,z0+.04),(.012,(z0+z1)/2),(.0,z1-.04),(-.012,z1),(-d,z1-.02)): v.append((x+dx,y,z))
    for i in range(n):
        for j in range(6): f.append((i*7+j,(i+1)*7+j,(i+1)*7+j+1,i*7+j+1))
    f+=[tuple(range(7)),tuple(range(n*7+6,n*7-1,-1))]; return put(mesh(v,f),m,True,38)
o=bump(CHR,1.075,.60,.845,.16); c=box(.8,1.3,-.36,.36,.655,.775,BLACK,.02); cutbool(o,[c]); box(.95,.99,-.38,.38,.64,.79,PLAST,0)
for i in range(4): box(.99,1.01,-.36,.36,.668+.03*i,.678+.03*i,PLAST,0)
for s in(-1,1): lathe([(0,0),(.045,0),(.045,.02),(.036,.026),(0,.026)],(1.035,s*.66,.722),'x',LED,28); lathe([(.06,-.02),(.06,.012),(.046,.018)],(1.035,s*.66,.722),'x',BLACK,28); tube([(1.03,s*.45,.60),(1.13,s*.45,.575),(1.14,s*.45,.655),(1.05,s*.45,.66)],.016,RED,10,6)
box(.90,.98,-.92,.92,.50,.61,PLAST,.03)
# ---------- bodies
DZ=.90
def subframe(n='sub'):
    use(n)
    for s in(-1,1): box(-2.30,-5.70,s*.36,s*.46,.855,.965,BODYB,.008)
    for i in range(9): box(-2.38-.40*i,-2.44-.40*i,-.98,.98,.93,.985,BODYB,.006)
def tails(x,z,w):
    for s in(-1,1):
        box(x-.012,x-.045,s*(w-.32),s*(w-.10),z-.045,z+.045,BLACK,.02); 
        for k,m in ((.27,TAIL),(.21,TAIL),(.15,LED)): lathe([(0,0),(.028,0),(.028,-.012),(0,-.016)],(x-.045,s*(w-k),z),'x',m,24)
def mud(x):
    for s in(-1,1): box(x,x-.012,s*.62,s*1.13,.20,.80,RUB,.004)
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
        for x in (X0-.4,X1+.5): box(x-.05,x+.05,s*(YW+.044),s*(YW+.056),Z0-.004,Z0+.03,AMB if x>-4 else TAIL,.004)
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
if KIND=='s':
    subframe(); tails(-5.70,.80,.98); use('sub'); mud(-5.02); box(-5.68,-5.86,-1.02,1.02,.56,.66,PLATE,.02)
    use('body'); X0,X1=-2.30,-5.66; YW=1.13; box(X0,X1,-.70,.70,.99,1.04,PLATE,0); box(X0,X0-.05,-.72,.72,1.0,1.62,PAINT,.01); box(X1+.05,X1,-.70,.70,1.02,1.30,PAINT,.01)
    DO=[]
    def pack(s):
        y0,y1=s*.70,s*YW
        box(X0,-3.62,y0,y1,.72,1.64,PAINT,.025,4); box(-3.62,-4.98,y0,y1,1.12,1.64,PAINT,.025,4); box(-4.98,X1,y0,y1,.72,1.64,PAINT,.025,4)
        v=[];f=[];n=30
        for i in range(n+1):
            a=pi*i/n
            for r in (.605,.66): v+=[(RX+r*math.cos(a),s*(YW+.012),WR+.06+r*math.sin(a)),(RX+r*math.cos(a),s*(YW-.3),WR+.06+r*math.sin(a))]
        for i in range(n): k=4*i; f+=[(k,k+2,k+6,k+4),(k,k+4,k+5,k+1),(k+2,k+3,k+7,k+6)]
        put(mesh(v,f),PLAST,True,60)
        # end walls down to the arch
        prism([(-3.60,1.14),(-3.60,.74),(-3.70,.74),(-3.78,.98),(-3.95,1.14)],y0,s*(YW-.004),PAINT,'y',.004); prism([(-5.0,1.14),(-5.0,.74),(-4.90,.74),(-4.82,.98),(-4.65,1.14)],y0,s*(YW-.004),PAINT,'y',.004)
        for i in range(0): pass
        box(X0,X1,s*.70,s*(YW+.004),1.632,1.655,PLATE,.004)
    mir(pack)
    use('doors')
    def drs(s):
        for a,b,c,d in ((-2.34,-2.93,.77,1.59),(-2.97,-3.57,.77,1.59),(-3.66,-4.94,1.17,1.59),(-5.03,-5.62,.77,1.59)):
            box(a,b,s*(YW+.001),s*(YW+.024),c,d,PAINT,.012,4); xm=(a+b)/2; zz=(c+d)/2; box(xm-.075,xm+.075,s*(YW+.022),s*(YW+.034),zz-.045,zz+.045,CHR,.010); box(xm-.05,xm+.05,s*(YW+.032),s*(YW+.046),zz-.012,zz+.018,BLACK,.006)
            for q in (.12,.88): z=c+(d-c)*q; lathe([(.010,-.05),(.010,.05)],(a-.004,s*(YW+.022),z),'z',STEEL,12)
    mir(drs)
    use('rack')
    for s in(-1,1):
        box(-.55,X1+.02,s*.96,s*1.02,2.40,2.46,BLACK,.012)
        for x in (X0-.10,-3.95,X1+.12): box(x-.03,x+.03,s*.94,s*1.0,1.655,2.42,BLACK,.010)
    for x in (-.60,-1.4,-2.40,-3.17,-3.95,-4.75,X1+.10): box(x-.025,x+.025,-1.0,1.0,2.41,2.45,BLACK,.010)
    use('light')
    for x in (X0-.12,X1+.16):
        for s in(-1,1): box(x-.05,x+.05,s*1.01,s*1.09,2.22,2.33,BLACK,.02); box(x-.04,x+.04,s*1.088,s*1.096,2.235,2.315,LEDS,.004)
    lathe([(0,0),(.075,0),(.075,.03),(.066,.10),(.03,.12),(0,.12)],(X0-.05,0,2.455),'z',AMB,32)
if KIND=='p':
    subframe(); tails(-5.86,.98,1.12); use('sub'); mud(-5.02)
    use('body'); X0,X1,YW=-2.38,-5.86,1.215
    n=17; w=(X0-X1)/n
    WOOD=M('wood',(.20,.105,.05),.42,0,.3,.5,18)
    for i in range(12): y=-YW+.075+i*(2*YW-.15)/12; box(X0-.02,X1+.04,y+.004,y+(2*YW-.15)/12-.004,1.045,1.085,WOOD,.004)
    box(X0,X1,-YW+.04,YW-.04,1.0,1.045,BODYB,.004)
    for s in(-1,1):
        box(X0,X1,s*(YW-.075),s*YW,.985,1.095,BODYB,.010); box(X0,X1,s*(YW+.030),s*(YW+.042),1.01,1.075,ALU,.004)
        for i in range(8): x=X0-.12-.462*i; box(x-.045,x+.045,s*(YW-.002),s*(YW+.034),.985,1.095,BODYB,.006); box(x-.03,x+.03,s*(YW+.004),s*(YW+.028),1.090,1.098,BLACK,0)
        for x in (X0-.35,-4.1,X1+.4): box(x-.05,x+.05,s*(YW-.0),s*(YW+.02),.93,.965,AMB if x>-5 else TAIL,.004)
    box(X1,X1-.05,-YW,YW,.92,1.095,BODYB,.010); text('MONROE',.10,(X1-.052,0,1.008),(pi/2,0,-pi/2),PAINT,.002)
    use('head'); box(X0+.0,X0+.05,-YW+.04,YW-.04,1.09,1.18,BODYB,.010); box(X0,X0+.06,-YW+.02,YW-.02,2.20,2.28,BODYB,.012)
    for i in range(6): y=-YW+.05+i*(2*YW-.10)/5; box(X0,X0+.055,y-.035,y+.035,1.09,2.24,BODYB,.010)
    for i in range(26): y=-.70+.056*i; box(X0+.018,X0+.026,y-.004,y+.004,1.55,2.18,BLACK,0)
    for i in range(12): box(X0+.018,X0+.026,-.72,.72,1.56+.055*i,1.568+.055*i,BLACK,0)
    for s in(-1,1): box(X0+.012,X0+.03,s*.74,s*(YW-.06),1.18,2.20,BODYB,0); box(X0+.012,X0+.03,-.72,.72,1.18,1.55,BODYB,0)
    use('box')
    for s in(-1,1):
        box(-2.46,-3.38,s*.66,s*1.17,.52,.93,BODYB if 0 else PLATE,.018,4) if s<0 else box(-4.95,-5.66,s*.66,s*1.17,.52,.93,PLATE,.018,4)
        x=-2.92 if s<0 else -5.30; w=.40 if s<0 else .30; box(x-w,x+w,s*1.17,s*1.188,.555,.895,PLATE,.012,4); box(x-.07,x+.07,s*1.186,s*1.20,.70,.77,CHR,.008); box(x-.045,x+.045,s*1.198,s*1.21,.722,.75,BLACK,.004)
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
        for k,m in ((1.02,TAIL),(.92,TAIL),(.82,LED)): lathe([(.050,0),(.050,-.012),(.040,-.016),(.040,-.010),(0,-.014)],(X1-.10,s*k,.90),'x',m,32)
        for x in (X0-.3,-3.6,-5.0): box(x-.05,x+.05,s*(YW+.01),s*(YW+.024),1.01,1.045,AMB if x>-4.5 else TAIL,.004)
    use('hitch'); box(-3.90,-4.72,-.48,.48,.92,.955,STEEL,.006); lathe([(0,0),(.075,0),(.075,.02),(.034,.04),(.034,.06),(.058,.09),(.066,.125),(.058,.158),(.03,.185),(0,.19)],(-4.31,0,.955),'z',CHR,40)
    for x in (-4.10,-4.52):
        for s in(-1,1): tube([(x-.05,s*.30,.955),(x-.05,s*.30,1.03),(x+.05,s*.30,1.03),(x+.05,s*.30,.955)],.012,CHR,10,6)
    box(-5.70,-5.98,-.055,.055,.50,.61,FRAME,.008); lathe([(0,0),(.032,0),(.032,.02),(.018,.03),(.018,.05),(.03,.075),(.018,.10),(0,.105)],(-5.93,0,.61),'z',CHR,28); box(-5.66,-5.74,-.62,.62,.50,.62,FRAME,.01)
    use('box')
    def tb(s):
        prism([(-2.42,.985),(-3.60,.985),(-3.60,.86),(-3.42,.50),(-2.42,.50)],s*.72,s*1.17,BODYB,'y',.012); prism([(-5.02,.985),(-5.74,.985),(-5.74,.56),(-5.10,.56),(-5.02,.80)],s*.72,s*1.17,BODYB,'y',.012)
        for a,b,c,d in ((-2.50,-3.38,.55,.94),(-5.12,-5.68,.61,.94)): box(a,b,s*1.168,s*1.190,c,d,BODYB,.012,4); xm=(a+b)/2; box(xm-.07,xm+.07,s*1.188,s*1.202,.72,.79,CHR,.008); box(xm-.045,xm+.045,s*1.200,s*1.212,.742,.77,BLACK,.004)
    mir(tb); fenders()
    use('head')
    for s in(-1,1): prism([(X0-.02,1.08),(X0+.07,1.08),(X0+.02,2.28),(X0-.05,2.28)],s*.98,s*1.05,BODYB,'y',.012)
    for i in range(4): y=-.60+.40*i; box(X0-.02,X0+.035,y-.028,y+.028,1.08,2.22,BODYB,.010)
    for z in (1.12,1.62,2.24): box(X0-.03,X0+.04,-1.02,1.02,z-.035,z+.035,BODYB,.012)
    use('light')
    for s in(-1,1): box(X0-.04,X0+.03,s*.62,s*.96,2.285,2.36,BLACK,.02); box(X0-.046,X0-.038,s*.64,s*.94,2.295,2.35,LEDS,.003)
    box(X0-.04,X0+.03,-.5,.5,2.285,2.335,BLACK,.014); 
    for i in range(5): y=-.4+.2*i; box(X0+.028,X0+.036,y-.05,y+.05,2.296,2.326,AMB,.003)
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
