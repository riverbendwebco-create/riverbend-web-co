"""Ole Duffer's Pub: bumper pool shot, rendered with Blender Cycles.
Units are decimetres. Table: 12 bumpers, two flank each pocket and eight make a cross in the middle, five red and five white balls.
python pool.py wide|tall out_dir first last [step]"""
import bpy, bmesh, math, sys, random, os
from mathutils import Vector, Quaternion, Matrix
MODE,OUT,F0,F1=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); STEP=int(sys.argv[5]) if len(sys.argv)>5 else 1
SPP=int(os.environ.get('SPP','40')); SC=float(os.environ.get('SC','1')); N=96
TX='/tmp/work/ent/as/'; BG='/tmp/work/od/src/'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; random.seed(4)
R=.27; BR=.30; PX=5.2; PR=.47; HX,HY=6.15,4.25
def mat(name,col=(.5,.5,.5),rough=.5,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def tex(m,name,scale,rot=0,bump=.15,dark=1.0,roughadd=0,tint=None):
    nt=m.node_tree; n=nt.nodes; l=nt.links; b=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value=scale; mp.inputs['Rotation'].default_value=(0,0,rot); l.new(tc.outputs['Object'],mp.inputs['Vector'])
    def im(kind,cs):
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{TX}{name}/2k/{name}_{kind}_2k.jpg'); t.image.colorspace_settings.name=cs; t.projection='BOX'; t.projection_blend=.1; l.new(mp.outputs['Vector'],t.inputs['Vector']); return t
    d=im('diff','sRGB'); h=n.new('ShaderNodeMix'); h.data_type='RGBA'; h.blend_type='MULTIPLY'; h.inputs['Factor'].default_value=1; h.inputs['B'].default_value=(*(tint or (dark,dark,dark)),1); l.new(d.outputs[0],h.inputs['A']); l.new(h.outputs['Result'],b.inputs['Base Color'])
    r=im('rough','Non-Color'); ma=n.new('ShaderNodeMath'); ma.inputs[1].default_value=roughadd; l.new(r.outputs[0],ma.inputs[0]); l.new(ma.outputs[0],b.inputs['Roughness'])
    nm=im('nor_gl','Non-Color'); no=n.new('ShaderNodeNormalMap'); no.inputs['Strength'].default_value=bump; l.new(nm.outputs[0],no.inputs['Color']); l.new(no.outputs[0],b.inputs['Normal'])
# ---- materials
felt=mat('felt',(.20,.012,.016),.95,0,Sheen_Weight=.30,Sheen_Roughness=.45); felt.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value=(.7,.25,.25,1); felt.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.1
nt=felt.node_tree; n=nt.nodes; l=nt.links; tc=n.new('ShaderNodeTexCoord')
def noise(sc,det,rough=.6):
    a=n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=sc; a.inputs['Detail'].default_value=det; a.inputs['Roughness'].default_value=rough; l.new(tc.outputs['Object'],a.inputs['Vector']); return a
fine,wear=noise(46,3,.75),noise(.55,5)
r1=n.new('ShaderNodeValToRGB'); r1.color_ramp.elements[0].position=.3; r1.color_ramp.elements[0].color=(.050,.0030,.0062,1); r1.color_ramp.elements[1].position=.72; r1.color_ramp.elements[1].color=(.150,.0100,.0165,1); l.new(fine.outputs[0],r1.inputs[0])
r2=n.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position=.35; r2.color_ramp.elements[0].color=(.72,.72,.72,1); r2.color_ramp.elements[1].position=.7; r2.color_ramp.elements[1].color=(1.12,1.08,1.05,1); l.new(wear.outputs[0],r2.inputs[0])
mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs['Factor'].default_value=1; l.new(r1.outputs[0],mx.inputs['A']); l.new(r2.outputs[0],mx.inputs['B']); l.new(mx.outputs['Result'],n['Principled BSDF'].inputs['Base Color'])
bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.02; l.new(fine.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],n['Principled BSDF'].inputs['Normal'])
wood=mat('rail',rough=.4,Coat_Weight=.28,Coat_Roughness=.22); tex(wood,'walnut_veneer',(.16,.16,.16),0,.25,.62,.05,(.30,.17,.095))
apron=mat('apron',rough=.5); tex(apron,'dark_wood',(.12,.12,.12),math.pi/2,.5,.5)
black=mat('black',(.012,.011,.010),.42,0,Coat_Weight=.2); leather=mat('leather',(.016,.010,.007),.62)
pit=mat('pit',(.004,.003,.003),.95)
ivory=mat('ivory',(.74,.62,.44),.33,0,Coat_Weight=.25,Coat_Roughness=.2); rubber=mat('rubber',(.30,.014,.016),.38,0,Coat_Weight=.15)
brass=mat('brass',(.78,.50,.20),.28,1); pearl=mat('pearl',(.80,.74,.62),.2,0,Coat_Weight=.6)
white=mat('white',(.86,.78,.63),.09,0,Coat_Weight=1,Coat_Roughness=.02); red=mat('red',(.34,.010,.012),.09,0,Coat_Weight=1,Coat_Roughness=.02)
# ---- helpers
def link(me,name,m,smooth=True):
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def lathe(name,prof,m,seg=48):
    bm=bmesh.new(); rings=[]
    for r,z in prof: rings.append([bm.verts.new((r*math.cos(a),r*math.sin(a),z)) for a in [2*math.pi*i/seg for i in range(seg)]] if r>1e-5 else [bm.verts.new((0,0,z))])
    for a,b in zip(rings,rings[1:]):
        for i in range(seg):
            j=(i+1)%seg
            if len(a)==1: bm.faces.new((a[0],b[i],b[j]))
            elif len(b)==1: bm.faces.new((a[i],a[j],b[0]))
            else: bm.faces.new((a[i],a[j],b[j],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return link(me,name,m)
def arc(cx,cz,r,a0,a1,k=8): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/k)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/k))) for i in range(k+1)]
# ---- bed with two pocket holes: a ring-filled grid
def bed():
    bm=bmesh.new(); seg=64; z=0
    for sx in (-1,1):
        cx=sx*PX; x0,x1=(0,HX+.3) if sx>0 else (-HX-.3,0); inner=[]; outer=[]; lip=[]
        for i in range(seg):
            a=2*math.pi*(i+.5)/seg; c,s=math.cos(a),math.sin(a); inner.append(bm.verts.new((cx+(PR+.06)*c,(PR+.06)*s,0))); lip.append([bm.verts.new((cx+(PR+.06-.06*math.sin(t))*c,(PR+.06-.06*math.sin(t))*s,-.06*(1-math.cos(t)))) for t in (.5,1.0,1.5708)]+[bm.verts.new((cx+PR*c,PR*s,-.3))])
            tx=((x1 if c>0 else x0)-cx)/c if abs(c)>1e-6 else 1e9; ty=((HY+.3) if s>0 else -(HY+.3))/s if abs(s)>1e-6 else 1e9; t=min(tx,ty); outer.append(bm.verts.new((cx+t*c,t*s,0)))
        cn=[bm.verts.new((x,y,0)) for x,y in ((x1,HY+.3),(x0,HY+.3),(x0,-HY-.3),(x1,-HY-.3))]
        for i in range(seg):
            j=(i+1)%seg; bm.faces.new((inner[i],outer[i],outer[j],inner[j])); ch=[inner[i]]+lip[i]; cj=[inner[j]]+lip[j]
            for k in range(4): bm.faces.new((ch[k],cj[k],cj[k+1],ch[k+1]))
            a,b=outer[i].co,outer[j].co
            if abs(a.x-b.x)>1e-4 and abs(a.y-b.y)>1e-4:
                c=min(cn,key=lambda v:(v.co-(a+b)/2).length); bm.faces.new((outer[i],c,outer[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('bed'); bm.to_mesh(me); bm.free(); o=link(me,'bed',felt); o.data.shade_flat() if 0 else None; return o
bed()
# ---- cushions and rails, mitred profiles swept round the rectangle
def frame(name,prof,m,smooth=True):
    bm=bmesh.new(); rings=[]
    for sx,sy in ((1,1),(-1,1),(-1,-1),(1,-1)): rings.append([bm.verts.new((sx*(HX+d),sy*(HY+d),z)) for d,z in prof])
    for a in range(4):
        b=(a+1)%4
        for i in range(len(prof)-1): bm.faces.new((rings[a][i],rings[a][i+1],rings[b][i+1],rings[b][i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=link(me,name,m,smooth)
    if smooth:
        o.data.set_sharp_from_angle(angle=math.radians(40))
    return o
frame('cushion',[(.22,-.02),(.16,.10),(.03,.27)]+arc(.055,.335,.055,200,80,8)+[(.34,.44),(.52,.475),(.60,.47)],felt)
frame('rail',[(.56,.40),(.57,.47)]+arc(.66,.47,.09,180,95,6)+[(1.5,.57)]+arc(1.62,.44,.13,85,0,8)+[(1.75,.05),(1.75,-.12)],wood)
frame('apron',[(1.62,-.12),(1.62,-1.5),(1.50,-1.6),(.4,-1.6)],apron)
for s in (-1,1):   # sights set into the rails
    for i in range(-2,3):
        if i==0: pass
        for (x,y,rz) in ((i*2.1,s*(HY+1.08),0),(s*(HX+1.08),i*1.45,math.pi/2)):
            bpy.ops.mesh.primitive_cylinder_add(vertices=4,radius=.075,depth=.012,location=(x,y,.562)); o=bpy.context.object; o.scale=(1,.62,1); o.rotation_euler=(0,0,rz); o.data.materials.append(pearl)
# ---- pockets: dark rubber ring set in the cloth, deep leather cup
for s in (-1,1):
    o=lathe('ring',[(PR+.10,.001)]+arc(PR+.055,.004,.05,10,170,10)+[(PR-.005,-.05),(PR-.02,-.25),(PR-.02,-.5)],black,72); o.location=(s*PX,0,0)
    o=lathe('cup',[(PR,-.28),(PR+.02,-.9),(PR-.02,-2.2),(PR-.12,-2.9)],leather,64); o.location=(s*PX,0,0)
    o=lathe('floor',[(PR,-2.9),(0,-2.95)],pit,64); o.location=(s*PX,0,0)
# ---- bumpers
BP=[(0,.62),(0,1.36),(0,-.62),(0,-1.36),(.62,0),(1.36,0),(-.62,0),(-1.36,0)]+[(s*PX,t*.92) for s in (-1,1) for t in (-1,1)]
p_base=[(.265,0),(.262,.03),(.235,.055),(.205,.09),(.195,.16),(.21,.19)]
p_rub=[(.20,.165),(.262,.17)]+arc(.262,.27,.038,-85,85,8)+[(.262,.372),(.20,.378)]
p_rub=[(.20,.17)]+[(.235+.065*math.sin(math.radians(a)),.275-.10*math.cos(math.radians(a))) for a in range(8,173,12)]+[(.20,.38)]
p_cap=[(.215,.372),(.25,.376),(.262,.392),(.262,.425),(.25,.445),(.225,.452),(.09,.456),(.085,.446),(0,.446)]
src=[lathe('b0',p_base,ivory),lathe('b1',p_rub,rubber,64),lathe('b2',p_cap,ivory,64),lathe('b3',[(.075,.446),(.07,.462),(.045,.470),(0,.471)],brass,24)]
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.471)); sl=bpy.context.object; sl.scale=(.10,.012,.006); sl.data.materials.append(pit); src.append(sl)
for k,(x,y) in enumerate(BP):
    rz=random.random()*6
    for o in src:
        c=o if k==0 else o.copy()
        if k: S.collection.objects.link(c)
        q=o.location.copy(); c['z']=q.z
    for c in (src if k==0 else list(S.collection.objects)[-len(src):]): c.location=(x,y,c['z']); c.rotation_euler=(0,0,rz)
# ---- balls
def ball(name,m,loc,dot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=R,location=(*loc,R)); o=bpy.context.object; o.name=name; bpy.ops.object.shade_smooth(); mm=m
    if dot:
        mm=m.copy(); nt=mm.node_tree; n=nt.nodes; l=nt.links; b=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord'); fac=None
        for d in dot:
            v=n.new('ShaderNodeVectorMath'); v.operation='DISTANCE'; v.inputs[1].default_value=Vector(d).normalized()*R; l.new(tc.outputs['Object'],v.inputs[0]); r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.083; r.inputs['From Max'].default_value=.079; l.new(v.outputs['Value'],r.inputs['Value'])
            if fac is None: fac=r.outputs[0]
            else: a=n.new('ShaderNodeMath'); a.operation='MAXIMUM'; l.new(fac,a.inputs[0]); l.new(r.outputs[0],a.inputs[1]); fac=a.outputs[0]
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs['A'].default_value=b.inputs['Base Color'].default_value; x.inputs['B'].default_value=(.34,.010,.012,1) if m is white else (.86,.78,.63,1); l.new(fac,x.inputs['Factor']); l.new(x.outputs['Result'],b.inputs['Base Color'])
    o.data.materials.append(mm); return o
# the ball that plays: the white one with the red spot
C=Vector((0,-1.36)); nrm=Vector((.70,-.714)).normalized(); CT=C+nrm*(BR+R); PK=Vector((PX,0)); uo=(PK-CT).normalized(); ui=(uo-2*uo.dot(nrm)*nrm).normalized(); P0=CT-ui*1.75
cue=ball('cue',white,P0,[(.25,-.55,.8),(-.5,.6,-.55)])
for m,pts in ((white,[(-4.55,1.9),(-3.1,3.1),(3.4,2.75),(-2.2,-2.3)]),(red,[(3.35,1.75),(2.55,3.3),(-4.1,-2.9),(-5.3,-1.9)])):
    for p in pts: ball('b',m,p)
ball('b',red,(4.55,2.4),[(.3,-.5,.8)])
# ---- timing. t in 0..1 over the shot. Distances follow a rolling ball that slows, loses speed at the bumper and drops in the pocket
L1=(CT-P0).length; L2=(PK-CT).length-(PR-.08)
T_START,T_HIT,T_LIP,T_END=.16,.40,.76,.86
def state(t):
    if t<=T_START: return Vector((*P0,R)),0,0
    if t<T_HIT: q=(t-T_START)/(T_HIT-T_START); s=L1*(1.22*q-.22*q*q) if q>0 else 0; ease=min(1,q/.18); s*=.5+.5*ease if q<.18 else 1; p=P0+ui*s; return Vector((*p,R)),s,0
    if t<T_LIP: q=(t-T_HIT)/(T_LIP-T_HIT); s=L2*(1.38*q-.38*q*q); p=CT+uo*s; return Vector((*p,R)),L1,s
    q=min(1,(t-T_LIP)/(T_END-T_LIP)); s=L2+(PR-.08)*min(1,q*1.55)*.95; p=CT+uo*s; z=R-3.1*q*q-.10*q; return Vector((*p,z)),L1,s
def spin(s1,s2): # roll about the axis across the travel
    a=Quaternion(Vector((-ui.y,ui.x,0)),s1/R); b=Quaternion(Vector((-uo.y,uo.x,0)),s2/R); return b@a
def sm(a,b,v): v=max(0,min(1,(v-a)/(b-a))); return v*v*(3-2*v)
def keys(t,K):
    for (t0,a),(t1,b) in zip(K,K[1:]):
        if t<=t1: q=sm(t0,t1,t); return [x+(y-x)*q for x,y in zip(a,b)]
    return K[-1][1]
# camera keys: position, target, lens, f-stop scale
if MODE=='wide':
    K=[(0,(.55,-6.3,1.25,-.85,-1.6,.30,46)),(.17,(2.6,-9.6,4.6,-.1,-.7,.0,40)),(.42,(2.9,-6.2,2.5,.9,-1.0,.2,42)),(.60,(5.4,-4.9,2.3,2.7,-.7,.15,42)),(.77,(7.6,-2.3,2.3,4.9,-.02,.0,42)),(.90,(5.9,-.55,2.1,5.2,0,-.3,40)),(1,(5.2,-.02,.42,5.2,.0,-2,38))]
    rx,ry=1280,720
else:
    K=[(0,(.9,-6.7,2.0,-.1,-1.5,.2,46)),(.17,(4.2,-11.5,8.4,.35,-.5,.0,42)),(.42,(2.9,-7.0,3.9,.55,-1.3,.1,42)),(.60,(5.6,-5.6,3.7,2.9,-.8,.05,42)),(.77,(7.3,-2.9,3.2,5.0,-.05,.0,42)),(.90,(5.7,-.6,2.3,5.2,0,-.3,40)),(1,(5.2,-.02,.42,5.2,.0,-2,38))]
    rx,ry=648,1152
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co; cam.sensor_fit='AUTO'; cam.clip_start=.02; cam.dof.use_dof=True
def setup(f):
    t=f/(N-1); p,s1,s2=state(t); cue.location=p; cue.rotation_mode='QUATERNION'; cue.rotation_quaternion=spin(s1,s2); cue.hide_render=t>.90
    k=keys(t,K); co.location=k[:3]; d=Vector(k[3:6])-co.location; up=Vector((0,1,0)) if t>.9 else None
    q=d.to_track_quat('-Z','Y'); co.rotation_mode='QUATERNION'; co.rotation_quaternion=q; cam.lens=k[6]; cam.sensor_width=36
    cam.shift_x=(-.16*(1-sm(.1,.34,t))) if MODE=='wide' else 0; cam.shift_y=(.0 if MODE=='wide' else .10*(1-sm(.1,.34,t)))
    cam.dof.focus_distance=max(.3,(p-co.location).length if t<.8 else (Vector((PX,0,0))-co.location).length); cam.dof.aperture_fstop=.75+1.5*sm(.05,.25,t)+(2*sm(.8,.95,t))
# ---- light: one shaded lamp over the table, warm room behind
def area(loc,tgt,size,e,col,sy=None):
    a=bpy.data.lights.new('a','AREA'); a.energy=e; a.color=col; a.size=size
    if sy: a.shape='RECTANGLE'; a.size_y=sy
    o=bpy.data.objects.new('a',a); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
area((.8,.6,10.5),(.8,.2,0),2.6,1900,(1,.74,.45),.9); area((-11,8,6),(0,0,0),3,520,(1,.42,.18)); area((9,9,5),(2,0,0),2.5,260,(1,.62,.32)); area((3,-12,8),(2,0,0),5,90,(1,.8,.6))
def card(img,loc,w,h,rot,e):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=(w,h,1); m=bpy.data.materials.new('card'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(BG+img); em=n.new('ShaderNodeEmission'); em.inputs[1].default_value=e; ou=n.new('ShaderNodeOutputMaterial'); l.new(t.outputs[0],em.inputs[0]); l.new(em.outputs[0],ou.inputs[0]); o.data.materials.append(m)
card('room.png',(0,22,5),50,28,(math.pi/2,0,0),.55); card('heroW.png',(-26,0,5),44,25,(math.pi/2,0,math.pi/2),.5); card('heroW.png',(26,2,5),44,25,(math.pi/2,0,-math.pi/2),.4)
bpy.ops.mesh.primitive_plane_add(size=90,location=(0,0,-8)); fl=mat('floor',(.05,.025,.012),.5); tex(fl,'dark_wood',(.06,.06,.06),0,.4,.35); bpy.context.object.data.materials.append(fl)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.016,.008,1)
# ---- render
S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.04; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transmission_bounces=2; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4; c.blur_glossy=.5
S.render.use_persistent_data=True; S.render.resolution_x=int(rx*SC); S.render.resolution_y=int(ry*SC); S.render.image_settings.file_format='PNG'; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=float(os.environ.get('EX','0'))
os.makedirs(OUT,exist_ok=True)
for f in range(F0,F1+1,STEP):
    p=f'{OUT}/{f:04d}.png'
    if os.path.exists(p) and os.environ.get('KEEP'): continue
    setup(f); S.render.filepath=p; bpy.ops.render.render(write_still=True)
