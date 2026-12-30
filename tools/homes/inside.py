"""The room behind each front door, modeled and lit in 3D so it matches the outside of that home (free: pip install bpy).
python inside.py OUT id [percent] [samples]      id: farm ranch craft family chalet
Writes OUT/<id>_room.png (everything) and OUT/<id>_near.png (only what stands close to the door, see-through, so the page can move it separately)."""
import bpy,sys,os,math,random
from mathutils import Vector
OUT,ID=sys.argv[1:3]; PC=int(sys.argv[3]) if len(sys.argv)>3 else 100; SPP=int(sys.argv[4]) if len(sys.argv)>4 else 64; os.makedirs(OUT,exist_ok=True)
LOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/wausau-homes-preview/img/')
R=random.Random(7); pi=math.pi
C=dict(
 farm=dict(wall=(.86,.85,.82),mode='shiplap',floor=(.50,.33,.19),trim=(.90,.89,.87),frame=(.025,.025,.027),beam=(.34,.20,.11),ceil='vault',stone=(.62,.60,.57),sofa=(.72,.68,.61),stair='black',rug=(.62,.58,.52),lamp='lantern'),
 ranch=dict(wall=(.70,.67,.62),mode='plain',floor=(.36,.23,.14),trim=(.84,.82,.78),frame=(.03,.03,.03),beam=(.42,.26,.14),ceil='beams',stone=(.55,.50,.45),sofa=(.42,.36,.31),stair=None,rug=(.36,.27,.22),lamp='ring'),
 craft=dict(wall=(.62,.61,.52),mode='wainscot',floor=(.42,.24,.12),trim=(.40,.22,.10),frame=(.36,.20,.09),beam=(.38,.21,.10),ceil='coffer',stone=(.50,.46,.42),sofa=(.36,.27,.20),stair='wood',rug=(.34,.17,.12),lamp='box'),
 family=dict(wall=(.74,.75,.75),mode='plain',floor=(.44,.31,.21),trim=(.92,.92,.91),frame=(.90,.90,.89),beam=(.92,.92,.91),ceil='tray',stone=(.70,.69,.67),sofa=(.50,.54,.58),stair='white',rug=(.70,.70,.68),lamp='ring'),
 chalet=dict(wall=(.58,.33,.15),mode='pine',floor=(.38,.22,.11),trim=(.50,.28,.12),frame=(.04,.035,.03),beam=(.46,.26,.12),ceil='vault',stone=(.48,.44,.40),sofa=(.40,.22,.13),stair=None,rug=(.30,.10,.07),lamp='antler'))[ID]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; NEAR=[]; near=False
# ---------- materials
def base(n,col,ro=.5,met=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=ro; b.inputs['Metallic'].default_value=met; return m,b,m.node_tree
def tex(t,scale,det=4,st=(1,1,1),co='Object'):
    N=t.nodes; c=N.new('ShaderNodeTexCoord'); p=N.new('ShaderNodeMapping'); p.inputs['Scale'].default_value=st; t.links.new(c.outputs[co],p.inputs[0]); x=N.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=det; t.links.new(p.outputs[0],x.inputs['Vector']); return x.outputs[0]
def ramp(t,v,a,b,lo=.3,hi=.7):
    r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].color=(*b,1); r.color_ramp.elements[0].position=lo; r.color_ramp.elements[1].position=hi; t.links.new(v,r.inputs[0]); return r.outputs[0]
def bump(t,b,v,d=.003,s=.5): u=t.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value=d; u.inputs['Strength'].default_value=s; t.links.new(v,u.inputs['Height']); t.links.new(u.outputs[0],b.inputs['Normal'])
def sh(c,k): return tuple(min(1,x*k) for x in c)
def wood(n,col,ax=1,ro=.42,vary=True):
    """grain runs along object axis ax; every board gets its own shade"""
    m,b,t=base(n,col,ro); st=[26,26,26]; st[ax]=1.1; g=tex(t,1.5,8,tuple(st)); c=ramp(t,g,sh(col,.52),sh(col,1.18),.34,.66)
    if vary:
        o=t.nodes.new('ShaderNodeObjectInfo'); h=t.nodes.new('ShaderNodeHueSaturation'); q=t.nodes.new('ShaderNodeMapRange'); q.inputs[3].default_value=.66; q.inputs[4].default_value=1.16; t.links.new(o.outputs['Random'],q.inputs[0]); t.links.new(q.outputs[0],h.inputs['Value']); t.links.new(c,h.inputs['Color']); c=h.outputs[0]
    t.links.new(c,b.inputs['Base Color']); bump(t,b,g,.0015,.35); return m
def fabric(n,col): m,b,t=base(n,col,.92); b.inputs['Sheen Weight'].default_value=.25; v=tex(t,260,2); bump(t,b,v,.0012,.5); t.links.new(ramp(t,tex(t,3,3),sh(col,.86),sh(col,1.08)),b.inputs['Base Color']); return m
FLOOR=wood('floor',C['floor'],1,.30); TRIM=wood('trim',C['trim'],2,.38,False) if C['trim'][2]<.3 else base('trim',C['trim'],.42)[0]; FRAME=base('frame',C['frame'],.35)[0]; BEAM=wood('beam',C['beam'],0,.55) if C['beam'][2]<.3 else base('beam',C['beam'],.5)[0]; BEAMY=wood('beamy',C['beam'],1,.55) if C['beam'][2]<.3 else BEAM
WALL=wood('pine',C['wall'],0,.45) if C['mode']=='pine' else base('wall',C['wall'],.62)[0]; WALLY=wood('piney',C['wall'],1,.45) if C['mode']=='pine' else WALL; CEIL=base('ceil',(.88,.87,.85) if ID!='chalet' else C['wall'],.7)[0]; CEILW=wood('ceilw',(.62,.42,.25) if ID=='farm' else C['wall'],1,.5)
SOFA=fabric('sofa',C['sofa']); PIL=fabric('pil',sh(C['rug'],.9)); PIL2=fabric('pil2',(.83,.80,.74)); THROW=fabric('throw',(.80,.76,.69)); DARK=base('dark',(.02,.02,.022),.35)[0]; BRASS=base('brass',(.55,.38,.17),.28,1)[0]; IRON=base('iron',(.03,.03,.032),.38,.6)[0]; POT=base('pot',(.30,.29,.27),.6)[0]; WOODT=wood('table',sh(C['floor'],.8),0,.35); BOOK=base('book',(.55,.50,.42),.8)[0]
LEAF,lb,lt=base('leaf',(.10,.19,.06),.45); lb.inputs['Subsurface Weight'].default_value=.1
def emit(n,col,e): m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); a=t.nodes.new('ShaderNodeEmission'); a.inputs[0].default_value=(*col,1); a.inputs[1].default_value=e; u=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(a.outputs[0],u.inputs[0]); return m
BULB=emit('bulb',(1,.70,.40),16); FIRE=emit('fire',(1,.36,.08),7); SHADE=emit('shade',(1,.78,.52),2.6)
def rugmat():
    m,b,t=base('rug',C['rug'],.95); w=t.nodes.new('ShaderNodeTexBrick'); w.inputs['Scale'].default_value=7; w.inputs['Color1'].default_value=(*C['rug'],1); w.inputs['Color2'].default_value=(*sh(C['rug'],.82),1); w.inputs['Mortar'].default_value=(*sh(C['rug'],1.35),1); w.inputs['Mortar Size'].default_value=.05; c=t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'],w.inputs[0]); t.links.new(w.outputs[0],b.inputs['Base Color']); bump(t,b,tex(t,180,2),.004,.7); return m
RUG=rugmat()
def stonemat(i):
    k=R.uniform(.72,1.25); w=R.uniform(-.05,.05); c=C['stone']; m,b,t=base('st%d'%i,(c[0]*k+w*.6,c[1]*k,c[2]*k-w),.8); v=tex(t,9,8); t.links.new(ramp(t,v,sh(c,k*.7),(min(1,c[0]*k*1.15+w*.5),c[1]*k*1.12,c[2]*k*1.05-w*.4)),b.inputs['Base Color']); bump(t,b,v,.02,.8); return m
STONES=[stonemat(i) for i in range(7)]
# ---------- shapes
def add(o,m=None):
    if m: o.data.materials.append(m)
    S.collection.objects.link(o)
    if near: NEAR.append(o)
    return o
def box(x0,x1,y0,y1,z0,z1,m,bv=.004,rot=None,seg=2):
    cx,cy,cz=(x0+x1)/2,(y0+y1)/2,(z0+z1)/2; a,b,c=(x1-x0)/2,(y1-y0)/2,(z1-z0)/2; me=bpy.data.meshes.new('b'); me.from_pydata([(i*a,j*b,k*c) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); o=bpy.data.objects.new('b',me); o.location=(cx,cy,cz)
    if rot: o.rotation_euler=rot
    if bv: w=o.modifiers.new('b','BEVEL'); w.width=min(bv,.45*min(a,b,c)*2); w.segments=seg; me.polygons.foreach_set('use_smooth',[True]*6)
    return add(o,m)
def soft(x0,x1,y0,y1,z0,z1,m,puff=.05,rot=None):
    """a cushion"""
    o=box(x0,x1,y0,y1,z0,z1,m,0,rot); w=o.modifiers.new('b','BEVEL'); w.width=min(x1-x0,y1-y0,z1-z0)*.32; w.segments=4; s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2; o.data.polygons.foreach_set('use_smooth',[True]*6); return o
def lathe(P,loc,m,k=40):
    v=[];f=[];q=len(P)
    for i in range(k): a=2*pi*i/k; v+=[(r*math.cos(a),r*math.sin(a),z) for r,z in P]
    for i in range(k):
        for j in range(q-1): f.append((i*q+j,((i+1)%k)*q+j,((i+1)%k)*q+j+1,i*q+j+1))
    me=bpy.data.meshes.new('l'); me.from_pydata(v,[],f); me.polygons.foreach_set('use_smooth',[True]*len(f)); o=bpy.data.objects.new('l',me); o.location=loc; me.set_sharp_from_angle(angle=.7); return add(o,m)
def ball(r,loc,m,sc=(1,1,1)): o=lathe([(r*math.sin(pi*i/14),-r*math.cos(pi*i/14)) for i in range(15)],loc,m,24); o.scale=sc; return o
def rod(a,b,r,m):
    a,b=Vector(a),Vector(b); d=b-a; o=lathe([(0,0),(r,0),(r,d.length),(0,d.length)],a,m,14); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def plant(x,y,h=1.,z=0,n=70,sp=.42):
    lathe([(0,z),(.15,z),(.19,z+.34),(.165,z+.34),(.15,z+.28),(0,z+.28)],(x,y,0),POT)
    for i in range(n):
        a=R.uniform(0,2*pi); el=R.uniform(.35,1.35); L=h*R.uniform(.55,1); d=Vector((math.cos(a)*math.cos(el)*sp*2,math.sin(a)*math.cos(el)*sp*2,math.sin(el))); p=Vector((x,y,z+.3)); w=Vector((-math.sin(a),math.cos(a),0))*.028*R.uniform(.7,1.4); v=[];f=[]
        for k in range(7): t=k/6; q=p+d*L*t-Vector((0,0,.42*L*t*t*math.cos(el))); ww=w*math.sin(pi*min(1,t*.9+.1))**.7; v+=[tuple(q-ww),tuple(q+ww)]
        for k in range(6): f.append((2*k,2*k+1,2*k+3,2*k+2))
        me=bpy.data.meshes.new('p'); me.from_pydata(v,[],f); me.polygons.foreach_set('use_smooth',[True]*6); add(bpy.data.objects.new('p',me),LEAF)
def stonewall(x0,x1,y,z0,z1,hole=None,d=.10):
    z=z0
    while z<z1-.02:
        h=min(R.uniform(.09,.19),z1-z); x=x0-R.uniform(0,.2)
        while x<x1:
            w=R.uniform(.16,.46); a,b=max(x,x0),min(x+w,x1); x+=w
            if b-a<.04: continue
            if hole and b>hole[0] and a<hole[1] and z<hole[3] and z+h>hole[2]:
                for p,q in ((a,min(b,hole[0])),(max(a,hole[1]),b)):
                    if q-p>.04: box(p+.005,q-.005,y-d-R.uniform(0,.045),y,z+.005,z+h-.005,R.choice(STONES),.014)
                continue
            box(a+.005,b-.005,y-d-R.uniform(0,.045),y,z+.005,z+h-.005,R.choice(STONES),.014)
        z+=h
# ---------- the shell. x across, y away from the front door, z up. The visitor stands at y = 0
X=3.2; Y=8.8; Z=2.95 if C['ceil']!='vault' else 2.75; RZ=4.9
x=-X
while x<X:
    y=-2.4-R.uniform(0,1.8)
    while y<Y: L=R.uniform(1.5,2.6); box(x+.0008,x+.1292,y+.0012,y+L-.0012,-.03,0,FLOOR,.002); y+=L
    x+=.13
def gz(px): return Z+(RZ-Z)*(1-abs(px)/X) if C['ceil']=='vault' else Z
def windows(x0,x1,z0,z1,y,nx=2,nz=2,cas=.10):
    box(x0-cas,x1+cas,y-.05,y+.02,z1,z1+cas*1.15,TRIM); box(x0-cas,x0,y-.045,y+.02,z0,z1,TRIM); box(x1,x1+cas,y-.045,y+.02,z0,z1,TRIM)
    if z0>.2: box(x0-cas-.03,x1+cas+.03,y-.11,y+.02,z0-.045,z0,TRIM); box(x0-cas,x1+cas,y-.04,y+.02,z0-.045-cas,z0-.045,TRIM)
    f=.045
    for a,b,c,d in ((x0,x0+f,z0,z1),(x1-f,x1,z0,z1),(x0,x1,z0,z0+f),(x0,x1,z1-f,z1)): box(a,b,y,y+.07,c,d,FRAME,.003)
    for i in range(1,nx): q=x0+(x1-x0)*i/nx; box(q-.013,q+.013,y+.015,y+.045,z0,z1,FRAME,.002)
    for i in range(1,nz): q=z0+(z1-z0)*i/nz; box(x0,x1,y+.015,y+.045,q-.013,q+.013,FRAME,.002)
FX={'farm':0,'ranch':0,'craft':-1.45,'family':1.9,'chalet':0}[ID]; FW=1.02 if ID in('farm','ranch','chalet') else .95
# openings in the far wall
if FX==0: OP=[(-2.98,-1.34,.10,2.42),(1.34,2.98,.10,2.42)]
elif FX<0: OP=[(-.10,2.85,.62,2.40)]
else: OP=[(-2.05,.62,.10,2.42)]
def panel(x0,x1,z0,z1,y,m=None):
    """far wall in pieces around the openings"""
    if x1-x0<.01 or z1-z0<.01: return
    box(x0,x1,y+.02,y+.14,z0,z1,m or WALL,0)
xs=sorted({-X,X}|{o[0] for o in OP}|{o[1] for o in OP})
for a,b in zip(xs,xs[1:]):
    o=[q for q in OP if q[0]<=a+1e-6 and q[1]>=b-1e-6]
    if o: panel(a,b,0,o[0][2],Y); panel(a,b,o[0][3],Z,Y)
    else: panel(a,b,0,Z,Y)
if C['ceil']=='vault':
    me=bpy.data.meshes.new('g'); me.from_pydata([(-X,Y+.05,Z),(X,Y+.05,Z),(0,Y+.05,RZ)],[],[(0,1,2)]); add(bpy.data.objects.new('g',me),WALL)
for o in OP: windows(o[0],o[1],o[2],o[3],Y,3 if o[1]-o[0]>3 else 2,3 if o[2]<.3 else 2)
# side walls
box(-X-.12,-X,-2.6,Y+.14,0,Z,WALLY,0); box(X,X+.12,-2.6,Y+.14,0,Z,WALLY,0)
def boards(gap,th):
    z=.16
    while z<Z-.02:
        h=min(gap,Z-z); box(-X,-X+th,-2.6,Y,z+.0025,z+h-.0025,WALLY,.003); box(X-th,X,-2.6,Y,z+.0025,z+h-.0025,WALLY,.003)
        for a,b in zip(xs,xs[1:]):
            o=[q for q in OP if q[0]<=a+1e-6 and q[1]>=b-1e-6]
            if not o or z>=o[0][3] or z+h<=o[0][2]: box(a,b,Y+.02-th,Y+.02,z+.0025,z+h-.0025,WALL,.003)
        z+=gap
    if C['ceil']=='vault':
        while z<RZ:
            hw=X*(1-(z-Z)/(RZ-Z)); 
            if hw>.1: box(-hw,hw,Y+.03-th,Y+.03,z+.0025,min(z+gap,RZ)-.0025,WALL,.003)
            z+=gap
if C['mode']=='shiplap': boards(.18,.014)
if C['mode']=='pine': boards(.155,.022)
if C['mode']=='wainscot':
    for s in(-1,1):
        box(s*X-(.03 if s>0 else 0),s*X+(.03 if s<0 else 0),-2.6,Y,1.28,1.36,TRIM)
        y=-2.6
        while y<Y: box(min(s*X,s*(X-.022)),max(s*X,s*(X-.022)),y,y+.09,.14,1.28,TRIM); y+=.62
    for a,b in zip(xs,xs[1:]):
        if not any(q[0]<=a+1e-6 and q[1]>=b-1e-6 for q in OP): box(a,b,Y-.012,Y+.02,1.28,1.36,TRIM)
for s in(-1,1): box(min(s*X,s*(X-.02)),max(s*X,s*(X-.02)),-2.6,Y,0,.16,TRIM,.006)
for a,b in zip(xs,xs[1:]):
    if not any(q[0]<=a+1e-6 and q[1]>=b-1e-6 and q[2]<.2 for q in OP): box(a,b,Y-.02,Y+.02,0,.16,TRIM,.006)
# ceiling
if C['ceil']=='vault':
    sl=math.atan2(RZ-Z,X); Ls=math.hypot(X,RZ-Z)
    for s in(-1,1):
        n=0; w=.155
        while n<Ls: 
            u=(n+w/2)/Ls; cx=s*X*(1-u); cz=Z+(RZ-Z)*u; box(cx-w/2-.004,cx+w/2+.004,-2.6,Y+.1,cz-.0,cz+.03,CEILW,.003,(0,s*sl,0)); n+=w
    for y in (1.6,4.2,6.8): 
        box(-X,X,y-.10,y+.10,Z-.02,Z+.24,BEAM,.012); box(-.10,.10,y-.09,y+.09,Z+.24,RZ-.1,BEAM,.012)
        for s in(-1,1): 
            a=Vector((s*X,y,Z+.12)); b=Vector((0,y,RZ-.08)); d=b-a; L=d.length; m=(a+b)/2; box(m.x-L/2,m.x+L/2,y-.09,y+.09,m.z-.12,m.z+.10,BEAM,.012,(0,-math.atan2(d.z,d.x),0))
    box(-.10,.10,-2.6,Y,RZ-.26,RZ-.02,BEAMY,.012)
else:
    box(-X,X,-2.6,Y+.1,Z,Z+.05,CEIL,0)
    if C['ceil']=='beams':
        for q in (-2.7,-.9,.9,2.7): box(q-.09,q+.09,-2.6,Y,Z-.20,Z,BEAMY,.01)
        box(-X,X,Y-.13,Y+.02,Z-.24,Z,BEAM,.01)
    if C['ceil']=='coffer':
        for q in (-2.75,0,2.75): box(q-.08,q+.08,-2.6,Y,Z-.17,Z,TRIM,.008)
        for q in (.6,3.0,5.4,7.8): box(-X,X,q-.08,q+.08,Z-.171,Z,BEAM,.008)
    if C['ceil']=='tray':
        for a in (.0,.09,.17): box(-X,X,Y-.10-a,Y+.02,Z-.17+a,Z-.10+a if a<.17 else Z,TRIM,.006)
        for s in(-1,1):
            for a in (.0,.09): box(min(s*X,s*(X-.10-a)),max(s*X,s*(X-.10-a)),-2.6,Y,Z-.17+a,Z-.08+a,TRIM,.006)
# ---------- fireplace
top=gz(FX)-.02 if C['ceil']!='vault' else RZ-.34; hol=(FX-.52,FX+.52,.38,1.10)
if ID=='family':
    box(FX-FW-.1,FX+FW+.1,Y-.42,Y,0,Z,base('wh',(.90,.90,.89),.45)[0],.006); stonewall(FX-.80,FX+.80,Y-.42,.0,1.32,hol,.03)
else: stonewall(FX-FW,FX+FW,Y-.42,0,Z if C['ceil']!='vault' else Z+.02,hol)
if C['ceil']=='vault': stonewall(FX-FW*.94,FX+FW*.94,Y-.38,Z+.02,Z+(RZ-Z)*(1-FW*.94/X)-.1,None)
box(hol[0]-.02,hol[1]+.02,Y-.40,Y-.02,hol[2]-.02,hol[3]+.02,DARK,0); box(hol[0],hol[1],Y-.425,Y-.39,hol[2],hol[3],DARK,0)
for a,b,c,d in ((hol[0]-.03,hol[1]+.03,hol[3],hol[3]+.04),(hol[0]-.03,hol[1]+.03,hol[2]-.04,hol[2]),(hol[0]-.04,hol[0],hol[2]-.04,hol[3]+.04),(hol[1],hol[1]+.04,hol[2]-.04,hol[3]+.04)): box(a,b,Y-.60,Y-.42,c,d,IRON,.006)
for i in range(3): o=rod((FX-.34+.03*i,Y-.50+.03*i,.45+.05*(i%2)),(FX+.32-.04*i,Y-.47-.03*i,.46+.05*((i+1)%2)),.045,DARK)
for i in range(17):
    h=R.uniform(.14,.42)*(1-abs(i-8)/12); xx=FX-.36+.045*i; o=lathe([(0,0),(.028,.05),(.034,.12),(.02,h*.6),(0,h)],(xx,Y-.49+R.uniform(-.03,.03),.46),FIRE,10); o.rotation_euler=(R.uniform(-.1,.1),R.uniform(-.2,.2),0)
box(FX-FW-.10,FX+FW+.10,Y-.72,Y-.38,1.42,1.56,WOODT if ID!='family' else TRIM,.012)
box(FX-FW-.06,FX+FW+.06,Y-.98,Y-.3,0,.26,STONES[1],.02)
for q,h in ((-.70,.30),(-.52,.20)): lathe([(0,0),(.05,0),(.07,h*.4),(.03,h*.8),(.04,h),(0,h)],(FX+q,Y-.55,1.56),R.choice([POT,PIL2,BRASS]))
box(FX+.12,FX+.80,Y-.50,Y-.47,1.58,2.10,DARK,.004,(-.08,0,0)); box(FX+.16,FX+.76,Y-.515,Y-.49,1.62,2.06,emit('art',sh(C['rug'],.7),.35),0,(-.08,0,0))
# ---------- living area
cx=FX*.55; cy=6.2
box(cx-1.75,cx+1.75,cy-1.75,cy+1.1,0,.018,RUG,.006)
def sofa(x,y,w,rot=0,arm=.20):
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e); k=len(bpy.data.objects); before=set(bpy.data.objects)
    box(-w/2+.012,w/2-.012,-.44,.44,.135,.40,SOFA,.04,None,3); box(-w/2+.014,w/2-.014,.24,.452,.36,.82,SOFA,.07,None,4)
    for s in(-1,1): box(min(s*w/2,s*(w/2-arm)),max(s*w/2,s*(w/2-arm)),-.46,.46,.13,.62,SOFA,.06,None,4)
    n=3 if w>1.8 else 1; iw=(w-2*arm)/n
    for i in range(n):
        a=-w/2+arm+iw*i; soft(a+.004,a+iw-.004,-.47,.27,.36,.54,SOFA); soft(a+.01,a+iw-.01,.08,.30,.50,.90,SOFA,.05,(-.16,0,0))
    soft(-w/2+arm,-w/2+arm+.46,-.06,.10,.54,.94,PIL,.05,(-.32,.05,.18))
    if n>1: soft(w/2-arm-.46,w/2-arm,-.06,.10,.54,.94,PIL2,.05,(-.30,-.05,-.2))
    for sx in(-1,1):
        for sy in(-1,1): box(sx*(w/2-.08)-.025,sx*(w/2-.08)+.025,sy*.36-.025,sy*.36+.025,0,.14,WOODT,.004)
    for o in set(bpy.data.objects)-before: o.parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,rot)
sofa(cx-1.95,cy-.25,2.15,pi/2); sofa(cx+1.95,cy-.55,.92,-pi/2); sofa(cx+1.95,cy+.55,.92,-pi/2)
box(cx-.62,cx+.62,cy-.62,cy+.12,.36,.42,WOODT,.01); box(cx-.55,cx+.55,cy-.55,cy+.05,.14,.17,WOODT,.008)
for a in(-1,1):
    for b in(-.56,.06): box(cx+a*.56-.035,cx+a*.56+.035,cy+b-.035,cy+b+.035,0,.36,WOODT,.006)
box(cx-.35,cx-.05,cy-.40,cy-.18,.42,.45,BOOK,.004); box(cx-.33,cx-.07,cy-.39,cy-.19,.45,.475,PIL2,.004); lathe([(0,0),(.12,0),(.16,.07),(.15,.075),(.11,.02),(0,.015)],(cx+.25,cy-.25,.42),POT)
plant(X-.62 if FX<=0 else -X+.6,Y-.75,1.25,0,60,.36)
# floor lamp
lx=cx-2.55; lathe([(0,0),(.15,0),(.15,.02),(.015,.03),(.012,1.45),(0,1.45)],(lx,cy+1.0,0),IRON); lathe([(.24,1.42),(.17,1.76)],(lx,cy+1.0,0),SHADE)
# ---------- light over the room
def pendant(x,y,z,kind):
    rod((x,y,gz(x)-.05 if C['ceil']!='vault' else Z+.02),(x,y,z+.5),.012,IRON)
    if kind=='lantern':
        for s,t in ((-1,-1),(-1,1),(1,-1),(1,1)): rod((x+s*.17,y+t*.17,z),(x+s*.17,y+t*.17,z+.42),.011,IRON); rod((x+s*.17,y+t*.17,z+.42),(x,y,z+.56),.009,IRON)
        for q in (z,z+.42): 
            for s in(-1,1): rod((x-.17,y+s*.17,q),(x+.17,y+s*.17,q),.011,IRON); rod((x+s*.17,y-.17,q),(x+s*.17,y+.17,q),.011,IRON)
        for a in range(3): p=(x+.06*math.cos(a*2.1),y+.06*math.sin(a*2.1)); rod((*p,z+.05),(*p,z+.20),.012,PIL2); ball(.026,(*p,z+.235),BULB,(1,1,1.5))
    elif kind=='box':
        for s in(-1,1): box(x-.42,x+.42,y+s*.16-.012,y+s*.16+.012,z,z+.03,BRASS,.002); box(x-.42,x+.42,y+s*.16-.012,y+s*.16+.012,z+.26,z+.29,BRASS,.002); box(x+s*.42-.012,x+s*.42+.012,y-.17,y+.17,z,z+.29,BRASS,.002)
        box(x-.40,x+.40,y-.145,y+.145,z+.03,z+.26,SHADE,.004); rod((x-.3,y,z+.29),(x,y,z+.55),.008,BRASS); rod((x+.3,y,z+.29),(x,y,z+.55),.008,BRASS)
    else:
        n=8; r=.55
        for i in range(48): a=2*pi*i/48; b=2*pi*(i+1)/48; rod((x+r*math.cos(a),y+r*math.sin(a),z),(x+r*math.cos(b),y+r*math.sin(b),z),.022,IRON if kind=='ring' else BEAM)
        for i in range(n): a=2*pi*i/n; p=(x+r*math.cos(a),y+r*math.sin(a)); rod((*p,z),(*p,z+.13),.013,PIL2); ball(.026,(*p,z+.165),BULB,(1,1,1.5))
        for i in range(4): a=2*pi*i/4+.4; rod((x+r*math.cos(a),y+r*math.sin(a),z),(x,y,z+.52),.008,IRON)
pendant(cx,cy-.2,2.02 if C['ceil']!='vault' else 2.45,C['lamp']); 
# ---------- stairs along the left wall
if C['stair']:
    m=dict(black=(FLOOR,IRON,TRIM),wood=(FLOOR,TRIM,TRIM),white=(FLOOR,TRIM,TRIM))[C['stair']]; w=1.05; y0=3.5; run=.27; rise=.18; n=15; TR=wood('tread',sh(C['floor'],.95),0,.32)
    for i in range(n):
        y=y0+i*run; z=i*rise
        if z+rise>Z+.3: break
        box(-X,-X+w,y+.0,y+.02,z,z+rise,m[2],.002); box(-X,-X+w+.03,y-.03,y+run+.0,z+rise-.035,z+rise,TR,.008); box(-X+w-.03,-X+w,y+.001,y+run-.001,0,z+rise-.036,WALLY if C['mode']!='pine' else WALLY,0)
        for q in (.25,.75): rod((-X+w-.04,y+run*q-.01,z+rise),(-X+w-.04,y+run*q-.01,z+rise+.86+(q-.5)*rise),.011 if C['stair']=='black' else .019,m[1])
    a=Vector((-X+w-.04,y0-.02,rise+.86)); b=Vector((-X+w-.04,y0+n*run,(n+1)*rise+.80)); HR=wood('rail',sh(C['floor'],.7),2,.3); rod(a,b,.034,HR); box(-X+w-.10,-X+w+.02,y0-.12,y0,0,1.18,m[2] if C['stair']!='black' else BEAM,.01); box(-X+w-.125,-X+w+.045,y0-.145,y0+.025,1.18,1.23,m[2] if C['stair']!='black' else BEAM,.008)
# ---------- close to the front door: console with a lamp on the right, a tall plant or bench on the left
near=True
kx=X-.02; box(kx-.40,kx,2.75,4.25,.80,.85,WOODT,.008); 
for y in (2.82,4.18):
    for q in (kx-.37,kx-.04): box(q-.025,q+.025,y-.025,y+.025,0,.80,IRON if ID in('farm','ranch','chalet') else WOODT,.004)
box(kx-.38,kx-.02,2.8,4.2,.20,.235,WOODT,.006)
for i,(y,w) in enumerate(((3.05,.30),(3.42,.26))): lathe([(0,0),(w*.5,0),(w*.56,.10),(w*.52,.24),(w*.46,.24),(w*.44,.03),(0,.02)],(kx-.20,y+.1,.235),BOOK if i else POT)
lathe([(0,0),(.09,0),(.10,.03),(.05,.08),(.085,.22),(.05,.36),(.014,.40),(.014,.46),(0,.46)],(kx-.20,3.15,.85),POT); lathe([(.20,.42),(.145,.72)],(kx-.20,3.15,.85),SHADE)
box(kx-.34,kx-.06,3.55,3.78,.85,.88,BOOK,.004); box(kx-.33,kx-.08,3.56,3.77,.88,.905,PIL,.004); lathe([(0,0),(.05,0),(.075,.10),(.04,.22),(.05,.26),(0,.26)],(kx-.2,4.0,.85),POT)
for i in range(9): a=R.uniform(-1.1,1.1); rod((kx-.2,4.0,1.08),(kx-.2+.18*math.sin(a)*R.uniform(.3,1)-.05,4.0+.28*math.sin(a),1.48+R.uniform(-.1,.12)),.004,LEAF); 
if C['stair']: plant(-X+.45,2.75,1.15,0,60,.34)
else:
    bx=-X+.02; box(bx,bx+.42,2.75,4.25,.40,.46,WOODT,.01)
    for y in (2.85,4.15):
        for q in (bx+.05,bx+.37): box(q-.03,q+.03,y-.03,y+.03,0,.40,WOODT,.005)
    soft(bx+.02,bx+.40,2.80,4.20,.46,.55,PIL2); soft(bx+.05,bx+.20,3.0,3.42,.55,.92,PIL,.05,(0,.28,0)); soft(bx+.05,bx+.20,3.55,3.95,.55,.88,THROW,.05,(0,.28,0))
near=False
# mirror and hooks
box(X-.05,X-.015,3.0,3.95,1.35,2.25,FRAME if ID!='family' else BRASS,.008); box(X-.056,X-.045,3.06,3.89,1.41,2.19,base('mirror',(.9,.9,.9),.02,1)[0],0)
if not C['stair']:
    for i in range(4): rod((-X+.02,2.95+.36*i,1.72),(-X+.10,2.95+.36*i,1.70),.012,IRON)
    box(-X,-X+.022,2.8,4.2,1.66,1.78,WOODT,.004)
# ---------- outside: this home's own land
p=LOT+ID+'_lot.webp'; img=bpy.data.images.load(p); m=bpy.data.materials.new('out'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); i=t.nodes.new('ShaderNodeTexImage'); i.image=img; e=t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value=2.7; u=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(i.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],u.inputs[0])
LZ={'farm':-8.2,'ranch':-7.2,'craft':-8.2,'family':-6.8,'chalet':-6.2}[ID]; me=bpy.data.meshes.new('o'); W=17; me.from_pydata([(-W,Y+9,LZ),(W,Y+9,LZ),(W,Y+9,LZ+2*W*941/1672),(-W,Y+9,LZ+2*W*941/1672)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); [setattr(uv.data[k],'uv',q) for k,q in enumerate(((0,0),(1,0),(1,1),(0,1)))]; o=add(bpy.data.objects.new('o',me),m); o.visible_shadow=False; o.visible_diffuse=False
# ---------- light
def area(loc,to,size,e,col): l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False; o.visible_glossy=False; return o
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.62,.75,1,1); W.node_tree.nodes['Background'].inputs[1].default_value=.55
for o in OP: area(((o[0]+o[1])/2,Y+.25,(o[2]+o[3])/2),((o[0]+o[1])/2,0,.6),(o[1]-o[0],o[3]-o[2]),80*(o[1]-o[0]),(1,.95,.88))
sun=bpy.data.lights.new('s','SUN'); sun.energy=5.5; sun.color=(1,.83,.62); sun.angle=.012; so=bpy.data.objects.new('s',sun); so.rotation_euler=(math.radians(-58),0,math.radians(24)); S.collection.objects.link(so)
area((0,-1.9,2.3),(0,6,1.2),(3.6,1.6),46,(1,.94,.86)); area((0,4.5,Z-.25),(0,4.5,0),(4,5),26,(1,.86,.70))
for p,e in (((cx,cy-.2,2.0),26),((kx-.20,3.15,1.42),14),((lx,cy+1.0,1.6),16)):
    l=bpy.data.lights.new('p','POINT'); l.energy=e; l.color=(1,.70,.42); l.shadow_soft_size=.12; o=bpy.data.objects.new('p',l); o.location=p; S.collection.objects.link(o)
l=bpy.data.lights.new('p','POINT'); l.energy=22; l.color=(1,.42,.12); l.shadow_soft_size=.2; o=bpy.data.objects.new('p',l); o.location=(FX,Y-.75,.75); S.collection.objects.link(o)
# ---------- camera and render
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cam.location=(0,-1.75,1.52); cam.rotation_euler=(math.radians(89),0,0); cd.sensor_width=36; cd.lens=36/(2*math.tan(math.radians(74)/2)); cd.clip_start=.05
S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.diffuse_bounces=4; c.glossy_bounces=3; c.sample_clamp_indirect=6; c.caustics_reflective=c.caustics_refractive=False
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.04; S.render.image_settings.file_format='PNG'; S.render.resolution_x,S.render.resolution_y=1680,1120; S.render.resolution_percentage=PC
if __name__=='__main__':
    if os.environ.get('ONE'): S.render.filepath=f'{OUT}/{ID}_all.png'; bpy.ops.render.render(write_still=True); sys.exit()
    for o in NEAR: o.visible_camera=o.visible_shadow=o.visible_diffuse=False # they move on their own, so they must not leave a shadow behind
    S.render.filepath=f'{OUT}/{ID}_room.png'; bpy.ops.render.render(write_still=True)
    for o in list(S.objects):
        if o.type in('MESH',): o.visible_camera=o in NEAR
    if os.environ.get('ROOM'): sys.exit()
    for o in NEAR: o.visible_shadow=o.visible_diffuse=True
    S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; S.render.filepath=f'{OUT}/{ID}_near.png'; bpy.ops.render.render(write_still=True); print('done',ID)
