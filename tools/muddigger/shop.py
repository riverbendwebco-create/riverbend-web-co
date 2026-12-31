"""An illustrative off-road shop around the truck: two post lift, benches, tire racks, a welding table, a big roll up door. Not a picture of the real building.
Real geometry with its light baked in once, so a phone only has to draw it.
python shop.py OUT look [w h spp 'cam' 'to' lens]   a test picture        python shop.py OUT bake [size] [samples]"""
import sys,os,math
A_=sys.argv[1:]; sys.argv=['x','x','s','0','0']; RG='/home/claude/riverbend-web-co/tools/muddigger/'; exec(compile(open(RG+'rig.py').read(),'rig','exec')); exec(compile(open(RG+'wheels.py').read(),'wheels','exec'))
KEEPERS={n:[o for o in G[n].children] for n in G}
for n in G:
    for o in G[n].children: o.hide_render=True; o.hide_set(True) if False else None
OUT,MODE=A_[0],A_[1]; os.makedirs(OUT,exist_ok=True); PR='/tmp/work/mon/props'; TX='/tmp/work/mon/tex'
cur[0]=grp('SHOP'); X0,X1,Y0,Y1,HZ=-12.,9.,-7.2,8.6,5.6
WHT=M('wallw',(.50,.51,.52),.6,0,0,.2,3); LOW=M('walll',(.045,.05,.058),.5,0,.2,.2,4); BLU=M('blu',(.010,.055,.42),.4,0,.4,.1,20); CEIL=M('ceil',(.30,.31,.32),.8); STL=M('stl',(.16,.17,.185),.45,.3,.1,.2,14); DK=M('dk',(.022,.023,.026),.55,.1,.1,.2,14); GAL=M('gal',(.42,.44,.46),.45,.4); REDP=M('redp',(.33,.018,.018),.4,0,.5); WOODB=M('woodb',(.34,.20,.10),.6,0,.1,.3,20); CARD=M('card',(.42,.29,.17),.85); YELL=M('yell',(.70,.42,.03),.5); TUBE=M('tubel',(1,1,1),.4,0,0,0,30,(.95,.975,1.),9); TUBB=M('tubeb',(.1,.3,1),.4,0,0,0,30,(.03,.17,1.),14); RUBS=M('rubs',(.018,.018,.018),.8); ALUS=M('alus',(.55,.56,.58),.45,.4); WHP=M('whp',(.72,.73,.74),.5)
def b(x0,x1,y0,y1,z0,z1,m,bv=.0): return box(x0,x1,y0,y1,z0,z1,m,bv,1)
DW,DH=2.35,3.75
# ---------- shell
b(X0-.2,X0,Y0,Y1,0,HZ,WHT); b(X0,X1,Y1,Y1+.2,0,HZ,WHT); b(X0,X1,Y0-.2,Y0,0,HZ,WHT); b(X0,X1+.3,Y0,Y1,HZ,HZ+.15,CEIL)
for a,c,d,e in ((Y0,-DW,0,HZ),(DW,Y1,0,HZ),(-DW,DW,DH,HZ)): b(X1,X1+.25,a,c,d,e,WHT)
for i in range(int((X1-X0)/.42)): x=X0+.42*i; b(x,x+.06,Y1-.03,Y1,1.35,HZ,WHT); b(x,x+.06,Y0,Y0+.03,1.35,HZ,WHT)
for i in range(int((Y1-Y0)/.42)):
    y=Y0+.42*i; b(X0,X0+.03,y,y+.06,1.35,HZ,WHT); lo=1.35 if (y+.06<-DW-.15 or y>DW+.15) else DH+.3; b(X1-.03,X1,y,y+.06,lo,HZ,WHT)
for q in ((X0,X1,Y1-.045,Y1),(X0,X1,Y0,Y0+.045),(X0,X0+.045,Y0,Y1),(X1-.045,X1,Y0,-DW-.16),(X1-.045,X1,DW+.16,Y1)): b(*q,0,1.30,LOW); 
for q in ((X0,X1,Y1-.055,Y1),(X0,X1,Y0,Y0+.055),(X0,X0+.055,Y0,Y1),(X1-.055,X1,Y0,-DW-.16),(X1-.055,X1,DW+.16,Y1)): b(*q,1.30,1.38,BLU)
for s in(-1,1): b(X1-.09,X1+.27,s*DW-(.14 if s<0 else 0),s*DW+(.14 if s>0 else 0),0,DH+.14,DK); rod((X1-.5,s*(DW+.40),0),(X1-.5,s*(DW+.40),1.05),.075,YELL,20)
b(X1-.09,X1+.27,-DW,DW,DH,DH+.14,DK); rod((X1-.33,-DW-.2,DH+.55),(X1-.33,DW+.2,DH+.55),.24,GAL,24)
# purlins, frames, lights
for x in (-11.6,-7.9,-4.2,-.5,3.2,6.9):
    for s,y in ((1,Y1),(-1,Y0)): b(x-.10,x+.10,y-(.34 if s>0 else 0),y+(0 if s>0 else .34),0,HZ,STL); b(x-.13,x+.13,y-(.36 if s>0 else -.30),y-(.30 if s>0 else -.36),0,HZ,STL)
    b(x-.10,x+.10,Y0,Y1,HZ-.42,HZ-.06,STL); b(x-.13,x+.13,Y0,Y1,HZ-.46,HZ-.42,STL)
for i in range(9): y=Y0+.9+1.75*i; b(X0,X1,y-.03,y+.03,HZ-.07,HZ,GAL)
LTS=[]
for x in (-9.6,-6.0,-2.3,1.4,5.0):
    for y in (-4.7,-1.45,1.45,5.4): b(x-.62,x+.62,y-.13,y+.13,HZ-.72,HZ-.66,DK); b(x-.60,x+.60,y-.045,y+.045,HZ-.735,HZ-.722,TUBE); LTS.append((x,y,HZ-.75))
for y in (Y1-.09,): b(X0+.3,X1-.3,y,y+.02,3.05,3.075,TUBB)
b(X0+.07,X0+.09,Y0+.3,Y1-.3,3.05,3.075,TUBB)
# ---------- benches, chests, racks along the far wall (y = +8)
def chest(x,y,w,h,m,d=.60,f=-1):
    b(x-w/2,x+w/2,y-d/2,y+d/2,.11,h,m,.012); n=max(3,int(h/.19)); b(x-w/2-.01,x+w/2+.01,y-d/2-.01,y+d/2+.01,h,h+.03,RUBS)
    for i in range(n): z=.15+(h-.18)*i/n; q=(h-.18)/n; yy=y+f*d/2; b(x-w/2+.025,x+w/2-.025,min(yy,yy+f*.014),max(yy,yy+f*.014),z,z+q-.015,m,.004); b(x-w/2+.06,x+w/2-.06,min(yy+f*.014,yy+f*.030),max(yy+f*.014,yy+f*.030),z+q-.045,z+q-.028,ALUS)
    for a in(-1,1):
        for c in(-1,1): rod((x+a*w*.4-.02,y+c*d*.35,.055),(x+a*w*.4+.02,y+c*d*.35,.055),.055,RUBS,14)
def bench(x,y,w,m=WOODB):
    b(x-w/2,x+w/2,y-.38,y+.38,.88,.94,m,.006); [b(x+a*(w/2-.06)-.035,x+a*(w/2-.06)+.035,y+c*.32-.035,y+c*.32+.035,0,.88,STL) for a in(-1,1) for c in(-1,1)]; b(x-w/2+.1,x+w/2-.1,y-.30,y+.30,.24,.27,STL)
def peg(x,y,w,z0=1.05,z1=2.05,seed=1):
    r=random.Random(seed); b(x-w/2,x+w/2,y-.02,y,z0,z1,DK); u=x-w/2+.12
    while u<x+w/2-.12:
        k=r.random(); h=r.uniform(.14,.42); z=r.uniform(z0+.45,z1-.10)
        if k<.55: rod((u,y-.04,z-h),(u,y-.04,z),r.uniform(.008,.013),ALUS,10); rod((u,y-.05,z-.01),(u,y-.03,z-.01),.022,ALUS,12); rod((u,y-.05,z-h),(u,y-.03,z-h),.019,ALUS,12)
        elif k<.8: rod((u,y-.045,z-.16),(u,y-.045,z),.017,r.choice([BLU,REDP,RUBS]),10); rod((u,y-.045,z-.30),(u,y-.045,z-.16),.005,ALUS,8)
        else: b(u-.03,u+.03,y-.06,y-.02,z-.20,z,r.choice([REDP,DK,YELL]),.006)
        u+=r.uniform(.07,.15)
YW=Y1-.42
chest(-10.4,YW,1.5,1.45,BLU); chest(-8.7,YW,1.7,1.05,DK); peg(-8.7,Y1-.06,1.9,1.45,2.55,3); bench(-6.2,YW,2.5); peg(-6.2,Y1-.06,2.5,1.45,2.55,5); chest(-3.1,YW,1.6,1.05,BLU); peg(-3.1,Y1-.06,1.8,1.45,2.55,8); chest(-1.4,YW,1.3,1.5,DK)
def track(x,y,n,k=2):
    """tire rack with whole tires standing in it"""
    w=n*.36+.1
    for z in ([.18,1.30] if k>1 else [.18]):
        for q in(-.24,.24): rod((x-w/2,y+q,z),(x+w/2,y+q,z),.022,STL,10)
    for a in(-1,1):
        for q in(-.24,.24): rod((x+a*w/2,y+q,0),(x+a*w/2,y+q,2.1 if k>1 else .7),.024,STL,10)
    for z in ([.18,1.30] if k>1 else [.18]):
        for i in range(n):
            xx=x-w/2+.05+.18+.36*i; P=[(.262,-.13),(.30,-.155),(.36,-.160),(.42,-.150),(.455,-.128),(.4675,-.10),(.4675,.10),(.455,.128),(.42,.150),(.36,.160),(.30,.155),(.262,.13),(.262,-.13)]; o=lathe(P,(xx,y,z+.40+.022),'x',RUBS,44,40)
            v=[];f=[]
            for j in range(26):
                t=2*pi*j/26
                for s in(-1,1): 
                    kk=len(v)
                    for r_ in (.466,.482):
                        for dt,yy in ((-.075,s*.07),(.055,s*.05),(.075,s*.145),(-.05,s*.150)): v.append((yy,r_*math.cos(t+dt+(0 if s>0 else .12)),r_*math.sin(t+dt+(0 if s>0 else .12))))
                    f+=[(kk+4,kk+5,kk+6,kk+7),(kk,kk+1,kk+5,kk+4),(kk+1,kk+2,kk+6,kk+5),(kk+2,kk+3,kk+7,kk+6),(kk+3,kk,kk+4,kk+7)]
            q=put(mesh(v,f),RUBS,False); q.location=(xx,y,z+.40+.022)
track(1.6,YW,7); track(5.0,YW,8)
def shelf(x,y,w,h,lv,seed,rot=False,m=BLU):
    r=random.Random(seed); g=lambda x0,x1,y0,y1,z0,z1,mm,bv=0: b(*((y0-y+x,y1-y+x,x0-x+y,x1-x+y) if rot else (x0,x1,y0,y1)),z0,z1,mm,bv)
    for a in(-1,1):
        for c in(-1,1): g(x+a*w/2-.03,x+a*w/2+.03,y+c*.30-.03,y+c*.30+.03,0,h,m)
    for l in range(lv):
        z=.22+(h-.35)*l/(lv-1); g(x-w/2,x+w/2,y-.32,y+.32,z,z+.04,YELL if l else STL); u=x-w/2+.10
        while u<x+w/2-.30:
            ww=r.uniform(.20,.46); hh=r.uniform(.14,.38); g(u,u+ww,y-.26,y+.2,z+.04,z+.04+hh,r.choice([CARD,CARD,CARD,DK,BLU,WHP]),.006); u+=ww+r.uniform(.02,.08)
shelf(X0+.42,5.2,3.0,2.7,4,4,True); shelf(X0+.42,1.7,3.0,2.7,4,9,True); shelf(X0+.42,-5.4,2.6,2.7,4,12,True)
# near wall (y = -7): welding bay
for i,x in enumerate((-9.9,-8.0)): b(x-.9,x+.9,-3.70,-3.68,.20,1.95,M('screen%d'%i,(.40,.055,.012),.35),0); [rod((x+a*.92,-3.69,0),(x+a*.92,-3.69,2.02),.022,STL,10) for a in(-1,1)]; rod((x-.92,-3.69,2.0),(x+.92,-3.69,2.0),.018,STL,8)
b(-6.7,-4.5,-6.5,-5.2,.84,.90,STL,.004); [b(x-.05,x+.05,y-.05,y+.05,0,.84,STL) for x in(-6.5,-4.7) for y in(-6.3,-5.4)]
[rod((-6.6+.11*i,-6.4+.18*j,.901),(-6.6+.11*i,-6.4+.18*j,.902),.012,DK,8) for i in range(19) for j in range(7)]
chest(-3.2,Y0+.42,1.5,1.0,DK,f=1); bench(-1.0,Y0+.45,2.2,STL); peg(-1.0,Y0+.13,2.2,1.45,2.45,11); chest(1.2,Y0+.42,1.4,1.45,BLU,f=1); shelf(3.8,Y0+.45,2.6,2.6,4,21)
b(-4.0,-3.55,-5.0,-4.35,.10,.86,BLU,.03); b(-4.0,-3.55,-5.0,-4.35,.86,.90,DK); rod((-3.78,-5.25,.10),(-3.78,-5.25,1.52),.105,GAL,24); rod((-3.78,-5.25,1.52),(-3.78,-5.25,1.66),.04,ALUS,14); [rod((x,-4.45,.07),(x+.05,-4.45,.07),.07,RUBS,14) for x in(-4.02,-3.6)] # welder cart
def gltf(n,loc,rz=0,s=1.):
    bf=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PR}/{n}/1k/{n}_1k.gltf'); nw=[o for o in bpy.data.objects if o not in bf]; e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    for o in nw:
        if o.parent not in nw: o.parent=e
    e.location=loc; e.rotation_euler=(0,0,rz); e.scale=(s,)*3; return [o for o in nw if o.type=='MESH']
IMP=[]
for q in (('bench_vice_01',(-5.4,YW-.18,.94),.3),('drill_press_01',(-.35,YW-.1,0),-1.4),('metal_toolbox',(-6.9,YW,.94),.2)): IMP+=gltf(*q)
# stack of wheels, jack stands, compressor drum, hose reel
for x,y in ((6.6,-5.9),(7.55,-5.7)):
    for i in range(3): lathe([(.262,-.13),(.30,-.155),(.36,-.160),(.42,-.150),(.455,-.128),(.476,-.10),(.476,.10),(.455,.128),(.42,.150),(.36,.160),(.30,.155),(.262,.13),(.262,-.13)],(x+.02*i,y-.015*i,.162+.325*i),'z',RUBS,40,40); lathe([(.262,-.12),(.262,.12),(.24,.10),(.23,.04),(.06,.05),(.0,.05)],(x+.02*i,y-.015*i,.162+.325*i),'z',ALUS if i%2 else DK,32,40)
for x,y in ((-6.6,-2.9),(-7.1,-2.7)):
    for a in range(4): t=pi/4+a*pi/2; rod((x+.15*math.cos(t),y+.15*math.sin(t),0),(x+.03*math.cos(t),y+.03*math.sin(t),.34),.014,BLU,8)
    rod((x,y,.30),(x,y,.50),.022,ALUS,12)
lathe([(0,0),(.26,.03),(.30,.12),(.30,1.35),(.26,1.46),(0,1.52)],(8.2,6.9,.12),'z',BLU,36); b(7.95,8.45,6.7,7.1,1.6,1.85,DK,.03); [rod((8.2+.22*math.cos(q),6.9+.22*math.sin(q),0),(8.2+.24*math.cos(q),6.9+.24*math.sin(q),.2),.02,DK,8) for q in (0,2.1,4.2)]
# ---------- the lift: fixed posts here, the carriages and arms are their own moving part
LX=-1.55; LY=1.78
for s in(-1,1):
    b(LX-.17,LX+.17,s*(LY+.13)-.012,s*(LY+.13)+.012,.02,3.75,BLU); [b(LX+q*.165-.010,LX+q*.165+.010,min(s*LY-s*.02,s*(LY+.13)),max(s*LY-s*.02,s*(LY+.13)),.02,3.75,BLU) for q in(-1,1)]; [b(LX+q*.13-.045,LX+q*.13+.045,s*(LY-.02)-.006,s*(LY-.02)+.006,.02,3.75,BLU) for q in(-1,1)]; b(LX-.32,LX+.32,s*LY-.20,s*LY+.28 if s>0 else s*LY+.20,0,.022,STL) if 0 else b(LX-.32,LX+.32,s*(LY+.06)-.26,s*(LY+.06)+.26,0,.022,STL)
b(LX-.10,LX+.10,-LY-.12,LY+.12,3.75,3.90,BLU,.01); b(LX-.20,LX-.02,LY+.15,LY+.36,1.25,1.72,DK,.02); rod((LX-.11,LY+.25,1.72),(LX-.11,LY+.25,2.02),.085,GAL,20)
# floor paint
LINE=M('linep',(.62,.40,.04),.6)
FLO=[]
for y in (-2.75,2.75): FLO.append(b(X0+1.2,X1-.4,y-.04,y+.04,.0005,.0022,LINE))
# what the shop's own sign looks like
SGN=bpy.data.materials.new('sign'); SGN.use_nodes=True; t=SGN.node_tree; im=t.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load('/tmp/work/md/logo_board.png'); t.links.new(im.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']); t.nodes['Principled BSDF'].inputs['Roughness'].default_value=.5
def sign(c,w,h,ax):
    me=bpy.data.meshes.new('sg'); u=dict(x=((1,0,0)),y=((0,1,0)))[ax] ; v=[tuple(Vector(c)+Vector(u)*a*w/2+Vector((0,0,1))*q*h/2) for a,q in ((-1,-1),(1,-1),(1,1),(-1,1))]; me.from_pydata(v,[],[(0,1,2,3)]); l=me.uv_layers.new(name='UVMap'); [setattr(l.data[i],'uv',q) for i,q in enumerate(((0,0),(1,0),(1,1),(0,1)))]; me.materials.append(SGN); o=bpy.data.objects.new('sg',me); S.collection.objects.link(o); o.parent=cur[0]; return o
SG=[sign((-1.9,Y1-.40,3.95),5.6,1.16,'x')]; b(-4.75,.95,Y1-.39,Y1-.34,3.34,4.56,DK)
# ---------- floor
fme=bpy.data.meshes.new('fl'); fme.from_pydata([(X0,Y0,0),(X1+.25,Y0,0),(X1+.25,Y1,0),(X0,Y1,0)],[],[(0,1,2,3)]); FL=bpy.data.objects.new('FL',fme); S.collection.objects.link(FL); FM=M('flm',(.30,.30,.30),.9); fme.materials.append(FM); ly=fme.uv_layers.new(name='UVMap'); [setattr(ly.data[i],'uv',q) for i,q in enumerate(((0,0),(1,0),(1,1),(0,1)))]
def area(loc,to,size,en,col): l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=en; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False; return o
for x,y,z in LTS: area((x,y,z-.03),(x,y,0),(1.2,.10),46 if abs(y)<2 else 34,(.95,.975,1.))
area((X1+.5,0,DH/2),(0,0,.6),(4.4,3.5),420,(1.,.93,.82)); area((X1+2.5,-1.5,4.2),(X1-5,1.0,0),(1.6,1.6),260,(1.,.86,.66))
area((LX,Y1-.2,3.06),(LX,0,1.2),(18,.05),40,(.10,.30,1.)); 
Wd=bpy.data.worlds.new('w'); S.world=Wd; Wd.use_nodes=True; Wd.node_tree.nodes['Background'].inputs[0].default_value=(.03,.033,.04,1)
c=S.cycles; S.render.engine='CYCLES'; c.device='CPU'; c.use_denoising=True; c.max_bounces=6; c.diffuse_bounces=4; c.sample_clamp_indirect=4; S.view_settings.view_transform='AgX'
if MODE=='look':
    W_,H_,SP=[int(q) for q in A_[2:5]]; cp=eval('('+A_[5]+')'); tg=eval('('+A_[6]+')'); cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cam.location=cp; cam.rotation_euler=(Vector(tg)-Vector(cp)).to_track_quat('-Z','Y').to_euler(); cd.lens=float(A_[7]); r=S.render; r.resolution_x,r.resolution_y=W_,H_; c.samples=SP; r.filepath=OUT+'/look.png'; bpy.ops.render.render(write_still=True); print('LOOK'); sys.exit()
# ---------- bake
SZ=int(A_[2]) if len(A_)>2 else 3072; SPB=int(A_[3]) if len(A_)>3 else 64
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); mats=[]; NEW=[]
for o in [o for o in G['SHOP'].children]+IMP:
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); 
    if o in IMP: # brought in models: thin them
        q=bpy.data.objects.new('d',me); S.collection.objects.link(q); w=q.modifiers.new('d','DECIMATE'); w.ratio=min(1,2600/max(1,len(me.polygons))); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(q)
        for l in list(me.uv_layers)[1:]: me.uv_layers.remove(l)
        if me.uv_layers: me.uv_layers[0].name='UVMap'
    elif not me.uv_layers: me.uv_layers.new(name='UVMap')
    q=bpy.data.objects.new('n',me); S.collection.objects.link(q); NEW.append(q)
for o in list(G['SHOP'].children)+IMP: bpy.data.objects.remove(o)
with bpy.context.temp_override(active_object=NEW[0],selected_objects=NEW,selected_editable_objects=NEW): bpy.ops.object.join()
SH=NEW[0]; SH.name='shop'; me=SH.data
import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
# nobody ever sees the undersides on the floor or the backs against the wall
bad=[f for f in bm.faces if (f.calc_center_median().z<.002 and f.normal.z<-.9) or (f.calc_center_median().y>Y1-.002) or f.calc_center_median().y<Y0+.0005-.002*0 and f.normal.y<-.9 or f.calc_center_median().z>HZ+.01 or f.calc_center_median().x<X0-.001]
bmesh.ops.delete(bm,geom=bad,context='FACES'); bm.to_mesh(me); bm.free(); print('faces',len(me.polygons))
mm=[m for m in me.materials]; [me.materials.__setitem__(i,DK) for i,m in enumerate(mm) if m is None]; me.uv_layers.new(name='B'); me.uv_layers['B'].active=True; bpy.ops.object.select_all(action='DESELECT'); SH.select_set(True); bpy.context.view_layer.objects.active=SH; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.0006,area_weight=.0,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); print('uv',flush=True)
def bake(o,name,sz,uv,sp):
    im=bpy.data.images.new(name,sz,sz,float_buffer=True)
    for m in o.data.materials:
        t=m.node_tree; x=t.nodes.new('ShaderNodeTexImage'); x.image=im; u=t.nodes.new('ShaderNodeUVMap'); u.uv_map=uv; t.links.new(u.outputs[0],x.inputs[0]); t.nodes.active=x
    o.data.uv_layers[uv].active=True; o.data.uv_layers[uv].active_render=False; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; c.samples=sp; S.render.bake.margin=4; S.render.bake.use_pass_glossy=False; bpy.ops.object.bake(type='COMBINED' if o is SH else 'DIFFUSE',pass_filter={'DIRECT','INDIRECT','DIFFUSE','EMIT'} if o is SH else {'DIRECT','INDIRECT'},uv_layer=uv); im.filepath_raw=f'{OUT}/{name}.exr'; im.file_format='OPEN_EXR'; im.save(); print('BAKED',name,flush=True)
for m in me.materials: # texture lookups of brought in pictures keep their own map
    for nd in list(m.node_tree.nodes):
        if nd.type=='TEX_IMAGE' and not nd.inputs[0].links: u=m.node_tree.nodes.new('ShaderNodeUVMap'); u.uv_map='UVMap'; m.node_tree.links.new(u.outputs[0],nd.inputs[0])
bake(FL,'floor',1024,'UVMap',max(64,SPB)); FL.hide_render=False
bake(SH,'shop',SZ,'B',SPB)
for l in list(me.uv_layers):
    if l.name!='B': me.uv_layers.remove(l)
me.materials.clear(); me.materials.append(bpy.data.materials.new('shop')); bpy.ops.object.select_all(action='DESELECT'); SH.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{OUT}/shop.glb',export_format='GLB',use_selection=True,export_materials='PLACEHOLDER',export_normals=False,export_texcoords=True,export_yup=True,export_animations=False); print('DONE',flush=True)
