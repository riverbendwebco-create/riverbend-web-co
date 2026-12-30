"""An illustrative upfit shop with the four trucks in its bays, rendered as four pictures by distance so the page can move through it.
First: SAVE=<dir>/<body>.blend python truck.py x <body> 0 -1     for d s p t.   Then: python shop.py OUT BLENDS_DIR [percent] [samples] [layer...]"""
import bpy,sys,os,math,random
from mathutils import Vector,Matrix
OUT,BL=sys.argv[1:3]; PC=int(sys.argv[3]) if len(sys.argv)>3 else 100; SPP=int(sys.argv[4]) if len(sys.argv)>4 else 40; WHAT=sys.argv[5:] or ['far','mid','near','front']; os.makedirs(OUT,exist_ok=True); pi=math.pi; R=random.Random(3)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; LAY={k:[] for k in('far','mid','near','front')}; cur=['far']
def M(n,col,ro=.5,met=0.,nz=0,ns=20,em=None,e=0,coat=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; I=b.inputs; I['Base Color'].default_value=(*col,1); I['Roughness'].default_value=ro; I['Metallic'].default_value=met; I['Coat Weight'].default_value=coat
    if em: I['Emission Color'].default_value=(*em,1); I['Emission Strength'].default_value=e
    if nz: c=t.nodes.new('ShaderNodeTexCoord'); x=t.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=ns; x.inputs['Detail'].default_value=6; t.links.new(c.outputs['Object'],x.inputs['Vector']); u=t.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.004; u.inputs['Strength'].default_value=nz; t.links.new(x.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],I['Normal']); q=t.nodes.new('ShaderNodeMapRange'); q.inputs[3].default_value=max(.05,ro-.12); q.inputs[4].default_value=ro+.14; t.links.new(x.outputs[0],q.inputs[0]); t.links.new(q.outputs[0],I['Roughness'])
    return m
STEEL=M('steel',(.085,.09,.10),.42,.7,.4,12); DK=M('dk',(.03,.032,.036),.5,.4,.3,12); YEL=M('yel',(.72,.36,.02),.38,.0,.2,16,coat=.4); RED=M('red',(.45,.012,.016),.35,.1,.2,16,coat=.5); WALL=M('wall',(.10,.105,.115),.72,.1,.4,3); CON=M('con',(.06,.062,.066),.34,0,.35,1.2); ALU=M('alu',(.55,.56,.58),.3,1,.3,30); WOOD=M('wood',(.20,.13,.075),.6,0,.4,8); TUBE=M('tube',(1,1,1),.5,0,0,1,(.90,.95,1),7); DAY=M('day',(1,1,1),.5,0,0,1,(.72,.84,1),3.2); LINE=M('line',(.62,.42,.03),.55); CHAIN=M('chain',(.35,.35,.36),.3,1); BLUE=M('blue',(.03,.09,.20),.4,.1,.2,12)
def put(me,m,sm=False):
    o=bpy.data.objects.new('o',me); me.materials.append(m); S.collection.objects.link(o); LAY[cur[0]].append(o)
    if sm: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=.6)
    return o
def box(x0,x1,y0,y1,z0,z1,m,bv=.006,rot=None):
    c=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); a,b,d=abs(x1-x0)/2,abs(y1-y0)/2,abs(z1-z0)/2; me=bpy.data.meshes.new('b'); me.from_pydata([(i*a,j*b,k*d) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); o=put(me,m); o.location=c
    if rot: o.rotation_euler=rot
    if bv: w=o.modifiers.new('b','BEVEL'); w.width=min(bv,min(a,b,d)*.9); w.segments=2
    return o
def rod(a,b,r,m,k=16):
    a,b=Vector(a),Vector(b); d=b-a; v=[];f=[]
    for i in range(k): t=2*pi*i/k; v+=[(r*math.cos(t),r*math.sin(t),0),(r*math.cos(t),r*math.sin(t),d.length)]
    f=[(2*i,2*((i+1)%k),2*((i+1)%k)+1,2*i+1) for i in range(k)]+[tuple(range(0,2*k,2))[::-1],tuple(range(1,2*k,2))]; me=bpy.data.meshes.new('r'); me.from_pydata(v,[],f); o=put(me,m,True); o.location=a; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def ibeam(p,q,h,w,m,up=(0,0,1)):
    """steel beam from p to q"""
    p,q=Vector(p),Vector(q); d=(q-p); L=d.length; d.normalize(); u=Vector(up); s=d.cross(u).normalized(); u=s.cross(d); v=[];f=[]
    for a0,a1,b0,b1 in ((-w/2,w/2,h/2-.022,h/2),(-w/2,w/2,-h/2,-h/2+.022),(-.011,.011,-h/2,h/2)):
        k=len(v)
        for e in (p,q):
            for a,b in ((a0,b0),(a1,b0),(a1,b1),(a0,b1)): v.append(tuple(e+s*a+u*b))
        f+=[(k,k+1,k+2,k+3),(k+7,k+6,k+5,k+4)]+[(k+i,k+4+i,k+4+(i+1)%4,k+(i+1)%4) for i in range(4)]
    me=bpy.data.meshes.new('i'); me.from_pydata(v,[],f); import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); return put(me,m)
def link(r,a,m): return rod((0,0,0),(0,0,.01),r,m)
# ---------- trucks from their own files, one copy of the geometry each
COL={}
for k in 'dspt':
    with bpy.data.libraries.load(f'{BL}/{k}.blend') as (src,dst): dst.objects=list(src.objects)
    c=bpy.data.collections.new(k); COL[k]=(c,dst.objects); [c.objects.link(o) for o in dst.objects]
def truck(k,x,y,rot,z=0,only=None,shift=None):
    c=COL[k][0]
    if only or shift:
        n=bpy.data.collections.new('x'); root={o.name.split('.')[0]:o for o in COL[k][1] if o.type=='EMPTY'}; mp={}
        for o in COL[k][1]:
            g=(o if o.type=='EMPTY' else o.parent).name.split('.')[0]
            if only and g not in only: continue
            q=o.copy(); mp[o]=q; n.objects.link(q)
        for o,q in mp.items():
            if o.parent: q.parent=mp.get(o.parent)
            if shift and o.type=='EMPTY' and o.name.split('.')[0] in shift: q.location=Vector(shift[o.name.split('.')[0]])
        c=n
    e=bpy.data.objects.new('t',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z')@Matrix.Translation((2.0,0,0)); S.collection.objects.link(e); LAY[cur[0]].append(e); return e
# ---------- hall. The visitor looks along +y. Bays left and right of a 7 m aisle
cur[0]='far'; LY=58; HX=14.5; HZ=8.2
box(-HX-3,HX+3,-6,LY,-.2,0,CON,0); box(-HX-.2,-HX,-6,LY,0,HZ,WALL,0); box(HX,HX+.2,-6,LY,0,HZ,WALL,0); box(-HX,HX,LY,LY+.2,0,HZ,WALL,0); box(-HX,HX,-6,LY,HZ,HZ+.1,DK,0)
for s in(-1,1): box(s*3.55-.05,s*3.55+.05,-6,LY,.0,.003,LINE,0)
box(-2.6,2.6,LY-.06,LY-.02,0,4.8,DAY,0)
for i in range(9): box(-2.6,2.6,LY-.10,LY-.05,.52*i,.52*i+.035,DK,0)
for s in(-1,1): box(s*2.6-.12,s*2.6+.12,LY-.25,LY,0,5,YEL,.01)
YS=[4+7*i for i in range(8)]
def bayrow(y,lay):
    cur[0]=lay
    for s in(-1,1): 
        ibeam((s*4.35,y,0),(s*4.35,y,HZ),.34,.30,STEEL,(0,1,0)); box(s*4.35-.30,s*4.35+.30,y-.30,y+.30,0,.05,STEEL,.01).visible_shadow=False
        for q in (-.19,.19): box(s*4.35-.155,s*4.35+.155,y+q-.004,y+q+.004,.05,1.25,YEL,0)
        ibeam((s*4.35,y,HZ-.9),(s*HX,y,HZ-.9),.5,.22,STEEL)
    ibeam((-4.35,y,HZ-.5),(4.35,y,HZ-.5),.6,.24,STEEL)
for y in YS: bayrow(y,'mid' if y<6 else 'far')
cur[0]='far'
for s in(-1,1): ibeam((s*4.0,-6,5.7),(s*4.0,LY,5.7),.42,.2,STEEL); box(s*4.0-.04,s*4.0+.04,-6,LY,5.91,5.95,ALU,0)
ibeam((-4.0,20.5,6.2),(4.0,20.5,6.2),.5,.26,YEL); ibeam((-4.0,21.5,6.2),(4.0,21.5,6.2),.5,.26,YEL); box(.4,1.4,20.2,21.8,6.45,6.85,YEL,.03); rod((.9,21,6.4),(.9,21,3.9),.012,CHAIN); box(.8,1.0,20.9,21.1,3.6,3.95,YEL,.03)
for y in range(-3,58,5):
    for x in (-9.4,-1.6,1.6,9.4): box(x-.06,x+.06,y-1.25,y+1.25,HZ-1.15,HZ-1.08,TUBE,0); box(x-.10,x+.10,y-1.3,y+1.3,HZ-1.08,HZ-1.0,DK,0)
for i in range(3): # ducts and conduits
    rod((-6.5+i*.5,-6,HZ-.35),(-6.5+i*.5,LY,HZ-.35),.09,ALU,20); 
rod((6.8,-6,HZ-.55),(6.8,LY,HZ-.55),.36,ALU,32)
def bench(x,y,s):
    box(x-.4,x+.4,y-1.1,y+1.1,.86,.92,STEEL,.01); [box(x+a*.34-.03,x+a*.34+.03,y+b*1.0-.03,y+b*1.0+.03,0,.86,BLUE,.004) for a in(-1,1) for b in(-1,1)]; box(x-.36,x+.36,y-1.0,y-.2,.25,.80,RED,.02)
    for i in range(4): box(x-s*.37,x-s*.385,y-.98,y-.22,.29+.125*i,.395+.125*i,RED,.01); box(x-s*.385,x-s*.40,y-.8,y-.4,.335+.125*i,.35+.125*i,ALU,.002)
    for i in range(5): h=R.uniform(.06,.22); yy=y-.7+.34*i; box(x-.12,x+.12,yy-.08,yy+.08,.92,.92+h,R.choice([DK,ALU,YEL,BLUE]),.01)
def rack(x,y,s):
    for a in(-1.3,0,1.3): box(x-.04,x+.04,y+a-.04,y+a+.04,0,3.4,BLUE,.005)
    for z in (.5,1.5,2.5): 
        box(x-.5,x+.5,y-1.35,y+1.35,z,z+.06,YEL,.005)
        for i in range(5): h=R.uniform(.25,.7); box(x-.36,x+.36,y-1.2+.5*i,y-.82+.5*i,z+.06,z+.06+h,R.choice([DK,STEEL,WOOD,ALU]),.01)
cur[0]='far'
truck('s',8.4,14.6,-pi*.5-.55+pi*.5-pi/2-.3,0); truck('p',-8.2,14.4,-pi/2+.45); truck('t',8.4,21.6,-pi/2-.42); truck('d',-8.4,21.8,-pi/2+.42); truck('p',8.4,28.6,-pi/2-.42); truck('s',-8.4,28.6,-pi/2+.42); truck('d',8.4,35.8,-pi/2-.42); truck('t',-8.4,35.8,-pi/2+.42)
for s in(-1,1):
    for y in (10.9,18,25): bench(s*13.6,y,s); rack(s*13.4,y+3.4,s)
cur[0]='mid'
truck('d',-7.4,7.6,-pi/2+.50); truck('t',7.9,7.9,-pi/2-.50,only=['chassis','wf','wfr','wr','wrr','sub','hood','bumper','cab'],shift={'cab':(0,0,1.15)})
for s in(-1,1): ibeam((8.6+s*.55,6.9,4.6),(8.6+s*.55,9.8,4.6),.1,.1,YEL)
for a in (7.4,9.0): rod((8.6,a,4.6),(8.6,a,3.55),.012,CHAIN)
rod((8.6,8.2,HZ-1),(8.6,8.2,4.6),.016,CHAIN)
cur[0]='near' # a bare frame on stands, close on the right, and a steel column on the left
truck('p',3.55,1.35,-pi/2-.34,only=['chassis','sub','wr','wrr'])
ibeam((-2.45,1.2,0),(-2.45,1.2,HZ),.40,.36,STEEL,(0,1,0)); box(-2.85,-2.05,.8,1.6,0,.06,STEEL,.01).visible_shadow=False
for q in (-.22,.22): box(-2.64,-2.26,1.2+q-.004,1.2+q+.004,.06,1.35,YEL,0)
box(-2.62,-2.28,.94,1.0,1.55,2.10,RED,.02); box(-2.57,-2.33,.925,.945,1.62,2.03,DK,.01)
for a,b in ((2.55,-.55),(3.42,-.86),(4.05,3.05)):
    for u,v in ((-.16,-.16),(.16,-.16),(-.16,.16),(.16,.16)): rod((a+u,b+v,0),(a+u*.25,b+v*.25,.46),.018,YEL)
    box(a-.09,a+.09,b-.09,b+.09,.44,.60,YEL,.01)
cur[0]='front' # chain hoist and hook hanging right in front
def torus(c,r,t,m,a0=0,a1=360,ax='y',n=40,k=12):
    v=[];f=[]; full=a1-a0>=360
    for i in range(n+(0 if full else 1)):
        a=math.radians(a0+(a1-a0)*i/n)
        for j in range(k):
            b=2*pi*j/k; q=(r+t*math.cos(b)); p=(q*math.cos(a),t*math.sin(b),q*math.sin(a)) if ax=='y' else (t*math.sin(b),q*math.cos(a),q*math.sin(a)); v.append((c[0]+p[0],c[1]+p[1],c[2]+p[2]))
    N=n if full else n+1
    for i in range(n):
        for j in range(k): f.append((i*k+j,((i+1)%N)*k+j,((i+1)%N)*k+(j+1)%k,i*k+(j+1)%k))
    me=bpy.data.meshes.new('t'); me.from_pydata(v,[],f); return put(me,m,True)
hx,hy=1.02,-1.55
for i in range(34): torus((hx,hy,2.62+.052*i),.022,.0065,CHAIN,0,360,'y' if i%2 else 'x',16,8).scale=(1,1,1)
box(hx-.075,hx+.075,hy-.045,hy+.045,2.40,2.62,YEL,.02); rod((hx-.085,hy,2.50),(hx+.085,hy,2.50),.018,CHAIN); torus((hx,hy,2.24),.085,.024,CHAIN,-160,95,'y'); rod((hx,hy,2.32),(hx,hy,2.42),.022,CHAIN)
# ---------- light and camera
def area(loc,to,size,e,col): l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False
for y in range(-2,56,10): area((0,y,HZ-1.2),(0,y,0),(5,7),620,(.90,.95,1)); [area((s*9.4,y,HZ-1.2),(s*9.4,y,0),(1.2,7),420,(.90,.95,1)) for s in(-1,1)]
area((0,LY-.5,2.6),(0,20,1.5),(5,4.6),1900,(.72,.85,1)); area((-3.6,-4.4,3.2),(0,3,1.2),(1.2,2.4),170,(1,.74,.50)); area((4.6,-3.2,3.6),(1.6,2,1),(1,2),150,(.85,.93,1)); area((-12,8,2),(-7,7.6,1.2),(.5,3),150,(1,.30,.18))
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.03,.034,.04,1)
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cam.location=(0,-5.2,1.72); cam.rotation_euler=(math.radians(90.5),0,0); cd.sensor_width=36; cd.lens=25; cd.clip_end=200
S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.06; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=3; c.sample_clamp_indirect=4; S.render.film_transparent=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=float(os.environ.get('EXP','-.3')); S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.resolution_x,S.render.resolution_y=1920,1200; S.render.resolution_percentage=PC
def vis(o,v):
    o.visible_camera=v
    if o.type=='EMPTY' and o.instance_collection: pass
ALL=[o for k in LAY for o in LAY[k]]
for k in WHAT:
    order=['far','mid','near','front']; keep=order[order.index(k):k=='all' or order.index(k)+1]
    for o in ALL: vis(o,o in LAY[k])
    # collection copies ignore the camera switch, so the ones that belong to another picture leave the scene for this one
    for q in order:
        for o in LAY[q]:
            if o.type=='EMPTY': o.hide_render=q!=k
    if k=='far': LAY['far'][0].visible_camera=True
    S.render.filepath=f'{OUT}/shop_{k}.png'; bpy.ops.render.render(write_still=True); print('done',k,flush=True)
