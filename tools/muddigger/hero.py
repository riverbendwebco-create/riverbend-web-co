"""The opening shot: the truck drives up a muddy forest trail and stops in front of the camera.
The trail picture is a free AI image (Z-Image Turbo, no real place).  The camera below was worked out from it, the ground is real geometry that carries the picture, so shadows, reflections and mud land where they should.
python hero.py PLATE OUT first last [w h] [samples] [step]    frames 0..95 at 24 a second.   'bake' instead of first: the ground light"""
import sys,os,math
AR=sys.argv[1:]; sys.argv=['x','x','s','0','0']; RG='/home/claude/riverbend-web-co/tools/muddigger/'
for f in ('rig.py','body.py','wheels.py'): exec(compile(open(RG+f).read(),f,'exec'))
PLATE,OUT=AR[0],AR[1]; BAKE=AR[2]=='bake'; F0,F1=(0,0) if BAKE else (int(AR[2]),int(AR[3])); W_,H_=int(AR[4]),int(AR[5]); SPP=int(AR[6]) if len(AR)>6 else 24; STEP=int(AR[7]) if len(AR)>7 else 1
VIEW=os.environ.get('VIEW','wide'); os.makedirs(OUT,exist_ok=True); FPS=24; NFR=96
CLEAN=bool(os.environ.get('CLEAN')) # the truck alone, color and depth in one file. mudfilm.py throws the mud afterward
CFG=dict(wide=dict(w=2048,h=1152,f=1992.,vx=775.,vy=602.,cam=.85,off=.255,stop=6.9,yaw=10.),tall=dict(w=1152,h=2048,f=2600.,vx=556.,vy=776.,cam=1.86,off=.22,stop=7.3,yaw=8.))[VIEW]
if os.environ.get('CFG'): CFG.update(eval(os.environ['CFG']))
# ---------- the shot.  World: the road runs along +X away from the camera's back; the camera sits at X=0 looking toward -X.  s(t) = distance of the front axle from the camera
D0=46.; DE=CFG['stop']; T=NFR/FPS
def dist(t):
    # quick approach, hard but smooth stop at 3.35 s
    te=3.35; q=min(1.,max(0,t/te)); return DE+(D0-DE)*(1-q)**2.05
def speed(t): return (dist(t-.01)-dist(t+.01))/.02
def bump(x,k): return .5*(.034*math.sin(x*1.13+k*1.7)+.022*math.sin(x*2.71+k*2.9)+.012*math.sin(x*5.3+k*4.1))
def settle(t): a=max(0,t-3.12); return math.exp(-a*3.4)*math.sin(a*11.) if a>0 else 0
OLD=bool(os.environ.get('OLD')); PLAIN=bool(os.environ.get('PLAIN')) # the same spot with the truck still stock, for before and after
# ---------- parts that hang on the springs, on the axles, and the wheels
LIFT=.12; RT=.4675*1.0; UP=['cab','hood','face','grN','shNrL','shNrR','shNpL','shNpR','bumpN','bar','pods','flare','bed','gate','bumpR','frame','engine','tipN','marks','banner','step','sway','shNuL','shNuR','leafL','leafR','rsNuL','rsNuR','trbL','trbR']; HIDE=['grS','shNcL','shNcR','shNkL','shNkR','shNpL','shNpR','bumpS','tipS','bull','rock','tM','tT','tS','w1','w2','w3','w4','w5','wS']
import re
if OLD: LIFT=-.024; RT=.416; UP=['cab','hood','face','grS','bumpS','bed','gate','bumpR','frame','engine','tipS','marks','sway','shSuL','shSuR','leafL','leafR','rsSuL','rsSuR']; HIDE=['grN','bumpN','tipN','bar','pods','flare','step','banner','bull','rock','trL','trR','trbL','trbR','blkL','blkR','tM','tT','tS','w1','w2','w3','w4','w5','wS']
for n in G:
    if n in HIDE or re.match(r'(coil|sh|arm|line|tb|rs)'+('N' if OLD else 'S'),n): [setattr(o,'hide_render',True) for o in G[n].children]
root=bpy.data.objects.new('root',None); S.collection.objects.link(root); body=bpy.data.objects.new('body',None); S.collection.objects.link(body); body.parent=root; ax={k:bpy.data.objects.new(k,None) for k in('f','r')}
for k,e in ax.items(): S.collection.objects.link(e); e.parent=root
for n in G: G[n].parent=body if n in UP else (ax['r'] if n in('axr','rsNlL','rsNlR','blkL','blkR','trL','trR','shaft') else ax['f'])
WH=[]
for X_ in (FX,RX):
    for s in(-1,1):
        st=bpy.data.objects.new('s',None); S.collection.objects.link(st); st.parent=ax['f' if X_==FX else 'r']; st.location=(X_,s*(.85 if OLD else .875),WR); sp=bpy.data.objects.new('p',None); S.collection.objects.link(sp); sp.parent=st; fl_=bpy.data.objects.new('q',None); S.collection.objects.link(fl_); fl_.parent=sp; fl_.rotation_euler=(0,0,0 if s>0 else pi)
        for n in (('tS','wS') if OLD else ('tM','w4')):
            for o in list(G[n].children): q=o.copy(); S.collection.objects.link(q); q.parent=fl_; q.hide_render=False
        WH.append((X_,s,st,sp))
# ---------- finishes: deep black paint, blue suspension, wet mud thrown low on the body
def dress():
    PAINT.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.0045,.0050,.0058,1); I=PAINT.node_tree.nodes['Principled BSDF'].inputs
    for l in list(I['Roughness'].links): PAINT.node_tree.links.remove(l)
    I['Roughness'].default_value=.30; I['Metallic'].default_value=.0; I['Coat Weight'].default_value=1.; I['Coat Roughness'].default_value=.025
    def mud(m,lo,hi,amt,sc=5.):
        t=m.node_tree; b=t.nodes['Principled BSDF']; out=t.nodes['Material Output']; d=t.nodes.new('ShaderNodeBsdfPrincipled'); d.inputs['Base Color'].default_value=(.052,.031,.018,1); d.inputs['Roughness'].default_value=.42; d.inputs['Specular IOR Level'].default_value=.6
        c=t.nodes.new('ShaderNodeTexCoord'); c.object=root; n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.72; t.links.new(c.outputs['Object'],n.inputs[0]); v=t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=34; t.links.new(c.outputs['Object'],v.inputs[0])
        sx=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(c.outputs['Object'],sx.inputs[0]); mr=t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=lo; mr.inputs[2].default_value=hi; mr.inputs[3].default_value=1; mr.inputs[4].default_value=0; t.links.new(sx.outputs[2],mr.inputs[0])
        a=t.nodes.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=1.; t.links.new(mr.outputs[0],a.inputs[0]); t.links.new(n.outputs[0],a.inputs[2]); q=t.nodes.new('ShaderNodeMapRange'); q.interpolation_type='SMOOTHSTEP'; q.inputs[1].default_value=1.02-amt*.35; q.inputs[2].default_value=1.24-amt*.35; t.links.new(a.outputs[0],q.inputs[0])
        sp_=t.nodes.new('ShaderNodeMath'); sp_.operation='LESS_THAN'; sp_.inputs[1].default_value=.20; t.links.new(v.outputs[0],sp_.inputs[0]); m2=t.nodes.new('ShaderNodeMath'); m2.operation='MULTIPLY'; t.links.new(sp_.outputs[0],m2.inputs[0]); q2=t.nodes.new('ShaderNodeMapRange'); q2.inputs[1].default_value=.72; q2.inputs[2].default_value=.95; t.links.new(a.outputs[0],q2.inputs[0]); t.links.new(q2.outputs[0],m2.inputs[1]); mx=t.nodes.new('ShaderNodeMath'); mx.operation='MAXIMUM'; t.links.new(q.outputs[0],mx.inputs[0]); t.links.new(m2.outputs[0],mx.inputs[1])
        bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.7; bp.inputs['Distance'].default_value=.02; t.links.new(n.outputs[0],bp.inputs['Height']); t.links.new(bp.outputs[0],d.inputs['Normal']); ms=t.nodes.new('ShaderNodeMixShader'); t.links.new(mx.outputs[0],ms.inputs[0]); t.links.new(b.outputs[0],ms.inputs[1]); t.links.new(d.outputs[0],ms.inputs[2]); t.links.new(ms.outputs[0],out.inputs[0])
    mud(PAINT,.50,1.35,.72); mud(RUB,.0,1.7,.80,14.); mud(PLAST,.45,1.35,.62); mud(PW,.40,1.15,.75); mud(FRAME,.3,1.2,.7); mud(GREY,.2,1.1,.7); mud(SUSP,.25,.8,.18); mud(WPAINT,.0,1.3,.60); mud(CHR,.5,.8,.25)
dress()
for o in G['w4'].children: # the wheel wears satin bronze, the lettering stays bright
    if o.data.materials[0]==WFACE:
        BRZ=globals().get('BRZ') or WFACE.copy(); q=BRZ.node_tree.nodes['Principled BSDF'].inputs; [BRZ.node_tree.links.remove(l) for l in list(q['Base Color'].links)+list(q['Roughness'].links)]; q['Base Color'].default_value=(.24,.135,.052,1); q['Roughness'].default_value=.36; q['Metallic'].default_value=1; o.data.materials[0]=BRZ
WFACE.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,1,1,1); WFACE.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.35
for m,e in ((LED,34),(LBAR,30),(FOG,24),(AMB,5),(TAIL,3)): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=e
# ---------- camera
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cw,ch,f_=CFG['w'],CFG['h'],CFG['f']; cd.sensor_fit='HORIZONTAL'; cd.sensor_width=36; cd.lens=f_/cw*36; cd.clip_end=500
ya=math.atan((cw/2-CFG['vx'])/f_); pi_=math.atan((ch/2-CFG['vy'])/f_) # the road's end sits left of the middle and just below it
cam.location=(0,0,CFG['cam']); d=Vector((-math.cos(ya),-math.sin(ya)*1.0,0)); # facing -X: the picture's right is +Y
d=Vector((-math.cos(ya)*math.cos(pi_),math.sin(ya)*math.cos(pi_),-math.sin(pi_)*1.0)); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
# ---------- ground: the trail picture laid onto real, slightly lumpy geometry
import bmesh
from mathutils import noise as NZ
v=[];f=[]; xs=np.concatenate([np.linspace(-1.2,-14,150),np.linspace(-14.4,-70,90)]); ys=np.linspace(-9,9,150)
def gz(x,y):
    c=y-CFG['off']; r=min(abs(c-.875),abs(c+.875)); e=max(0,1-(-x-16)/22) if -x>16 else 1; e=max(.0,e)
    return e*(.030*NZ.noise(Vector((x*1.7,y*1.7,0)))+.018*NZ.noise(Vector((x*5.5,y*5.5,3)))+.010*NZ.noise(Vector((x*14,y*14,7)))+.055*math.exp(-((r-.33)/.12)**2)-.012*math.exp(-(r/.2)**2))-.004
for x in xs:
    for y in ys: v.append((x,y,gz(x,y)))
n=len(ys)
for i in range(len(xs)-1):
    for j in range(n-1): f.append((i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j))
me=bpy.data.meshes.new('gr'); me.from_pydata(v,[],f); gr=bpy.data.objects.new('gr',me); S.collection.objects.link(gr); me.polygons.foreach_set('use_smooth',[True]*len(f))
GM=bpy.data.materials.new('gr'); GM.use_nodes=True; t=GM.node_tree; b=t.nodes['Principled BSDF']; me.materials.append(GM)
tc=t.nodes.new('ShaderNodeTexCoord')
if BAKE: b.inputs['Base Color'].default_value=(.5,.5,.5,1); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
else:
    p=t.nodes.new('ShaderNodeTexImage'); p.image=bpy.data.images.load(PLATE); p.extension='EXTEND'; t.links.new(tc.outputs['Window'],p.inputs[0]); l=t.nodes.new('ShaderNodeTexImage'); l.image=bpy.data.images.load(f'/tmp/work/md/ground_{VIEW}.exr'); l.image.colorspace_settings.name='Linear Rec.709'; l.extension='EXTEND'; t.links.new(tc.outputs['Window'],l.inputs[0])
    inv=t.nodes.new('ShaderNodeVectorMath'); inv.operation='DIVIDE'; t.links.new(p.outputs[0],inv.inputs[0]); s2=t.nodes.new('ShaderNodeVectorMath'); s2.operation='SCALE'; s2.inputs['Scale'].default_value=2.; t.links.new(l.outputs[0],s2.inputs[0]); mxm=t.nodes.new('ShaderNodeVectorMath'); mxm.operation='MAXIMUM'; mxm.inputs[1].default_value=(.02,.02,.02); t.links.new(s2.outputs[0],mxm.inputs[0]); t.links.new(mxm.outputs[0],inv.inputs[1])
    # the wet film: brighter spots in the picture are water, they mirror the truck
    bw=t.nodes.new('ShaderNodeRGBToBW'); t.links.new(p.outputs[0],bw.inputs[0]); w=t.nodes.new('ShaderNodeMapRange'); w.inputs[1].default_value=.05; w.inputs[2].default_value=.30; w.inputs[3].default_value=.0; w.inputs[4].default_value=1.; t.links.new(bw.outputs[0],w.inputs[0])
    di=t.nodes.new('ShaderNodeBsdfDiffuse'); t.links.new(inv.outputs[0],di.inputs[0]); gl=t.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.16; gl.inputs['Color'].default_value=(.75,.75,.75,1); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; mu.inputs[1].default_value=.22; mu.inputs[2].default_value=.03; sw=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Window'],sw.inputs[0]); fy=t.nodes.new('ShaderNodeMapRange'); fy.interpolation_type='SMOOTHSTEP'; fy.inputs[1].default_value=.16; fy.inputs[2].default_value=.34; t.links.new(sw.outputs[1],fy.inputs[0]); t.links.new(w.outputs[0],mu.inputs[0]); mk=t.nodes.new('ShaderNodeMath'); mk.operation='MULTIPLY'; t.links.new(mu.outputs[0],mk.inputs[0]); t.links.new(fy.outputs[0],mk.inputs[1]); mi=t.nodes.new('ShaderNodeMixShader'); t.links.new(mk.outputs[0],mi.inputs[0]); t.links.new(di.outputs[0],mi.inputs[1]); t.links.new(gl.outputs[0],mi.inputs[2]); t.links.new(mi.outputs[0],t.nodes['Material Output'].inputs[0])
# ---------- light: forest all around, the low sun behind the truck, open sky above the road
Wd=bpy.data.worlds.new('w'); S.world=Wd; Wd.use_nodes=True; t=Wd.node_tree; bg=t.nodes['Background']; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load('/tmp/work/md/forest.exr'); mp=t.nodes.new('ShaderNodeMapping'); tc=t.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,0,math.radians(40)); t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.55
if not BAKE:
    p=t.nodes.new('ShaderNodeTexImage'); p.image=bpy.data.images.load(PLATE); t.links.new(tc.outputs['Window'],p.inputs[0]); b2=t.nodes.new('ShaderNodeBackground'); t.links.new(p.outputs[0],b2.inputs[0]); lp=t.nodes.new('ShaderNodeLightPath'); mi=t.nodes.new('ShaderNodeMixShader'); t.links.new(lp.outputs['Is Camera Ray'],mi.inputs[0]); t.links.new(bg.outputs[0],mi.inputs[1]); t.links.new(b2.outputs[0],mi.inputs[2]); t.links.new(mi.outputs[0],t.nodes['World Output'].inputs[0])
def area(loc,to,size,en,col,gloss=True):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=en; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False; o.visible_glossy=gloss; return o
sk=area((-9,0,9),(-9,0,0),(30,4.2),1500,(.80,.89,1.)); area((-60,-2,9),(-9,0,1),(14,10),7000,(1.,.76,.50),False); area((3.5,-3.2,3.6),(-DE-1,0,1.),(3.4,1.6),130,(.86,.92,1.)); area((2.0,4.6,2.0),(-DE-1,.2,.8),(1.4,2.6),55,(1.,.93,.84))
# ---------- mud and water thrown by the tires: every piece keeps its own flight path
rn=random.Random(8); MUD=M('mudc',(.115,.064,.034),.46,0,.18,.6,40); WAT=M('watr',(.235,.155,.095),.16,0,.3); SPR=M('spray',(.40,.262,.160),.16,0,.5,trans=.25); 
def blob(k,sub,m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1); o=bpy.context.object
    for q in o.data.vertices: n_=Vector(q.co); q.co=n_*(1+.55*NZ.noise(n_*1.7+Vector((k*3.1,0,0)))+.22*NZ.noise(n_*4.1+Vector((k,5,0))))
    o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); me=o.data; bpy.data.objects.remove(o); return me
BL=[blob(k,3,MUD) for k in range(7)]+[blob(20+k,2,WAT) for k in range(3)]; PT=[]
def truckpose(t):
    x=-dist(t); a=max(0,min(1,(t-2.05)/1.15)); a=a*a*(3-2*a); yw=math.radians(CFG['yaw'])*a; return x,CFG['off']+.10*a,yw
for i in range(int(os.environ.get('NP','2600'))):
    t0=rn.random()**.75*3.35 if rn.random()<.72 else 2.35+rn.random()*.95; sp_=speed(t0); 
    if sp_<.6 and rn.random()>.15: continue
    fr=rn.random()<.62; s=rn.choice((-1,1)); x,y,yw=truckpose(t0); lx=(FX if fr else RX)-.12+rn.uniform(-.2,.28); ly=s*(.875+rn.uniform(-.12,.17)); w0=Vector((x-FX+lx if 0 else x+(lx-FX),y+ly,rn.uniform(.03,.16)))
    k=min(1,sp_/11); big=2.35<t0<3.3; out=s*rn.uniform(.5,3.9)*(.45+.75*k)*(1.5 if big else 1); up=rn.uniform(.8,4.6)*(.40+.70*k)*(1.25 if big else 1); fw=rn.uniform(-.15,.75)*sp_+(rn.uniform(0,2.2) if big else 0)
    r=rn.choice((.006,.008,.011,.015,.020,.030,.042))*rn.uniform(.7,1.3)*(1.15 if big else 1); wt=rn.random()<.34; 
    if wt: r*=.62; up*=1.15; out*=1.1
    PT.append((t0,w0,Vector((fw,out,up)),r,rn.randrange(7,10) if wt else rn.randrange(7),Vector((rn.gauss(0,1),rn.gauss(0,1),rn.gauss(0,1)))*rn.uniform(2,9)))
# fine spray: bursts that fan off each tire. Drawn as thin drops stretched along their path, so they read like a real shutter
DR=[]; rs=np.random.RandomState(4)
for w_ in range(4):
    X_=(FX,FX,RX,RX)[w_]; s=(1,-1)[w_%2]; tt=.05
    while tt<3.42:
        sp_=speed(tt); big=2.25<tt<3.32; k=min(1,sp_/10); n_=int((85 if X_==FX else 40)*(k**.7)*(2.6 if big else 1)); x,y,yw=truckpose(tt)
        if n_>3:
            b0=np.array([rs.uniform(-.1,.55)*sp_+(rs.uniform(0,1.8) if big else 0),s*(.5+4.6*rs.uniform()**1.3)*(.45+.7*k)*(1.30 if big else 1),(1.4+5.6*rs.uniform()**1.2)*(.45+.66*k)*(1.22 if big else 1)]); q=rs.uniform(.55,1.12,(n_,1)); V=b0*q+rs.normal(0,.30,(n_,3)); P0=np.stack([x+(X_-FX)-.10+rs.uniform(-.24,.24,n_),y+s*(.875+rs.uniform(-.10,.18,n_)),rs.uniform(.02,.14,n_)],1); DR.append((np.full(n_,tt)+rs.uniform(0,.03,n_),P0,V,.0030+.0125*rs.uniform(0,1,n_)**2.8))
        tt+=rs.uniform(.010,.026)
DT=np.concatenate([d[0] for d in DR]); DP=np.concatenate([d[1] for d in DR]); DV=np.concatenate([d[2] for d in DR]); DRR=np.concatenate([d[3] for d in DR]); print('drops',len(DT)); SPO=[None]
def spray(t):
    a=t-DT; m=(a>0)&(a<1.6); dr=.95; a=a[m][:,None]; V=DV[m]; P=DP[m]+V*(1-np.exp(-dr*a))/dr; P[:,2]-=4.5*a[:,0]**2; vel=V*np.exp(-dr*a); vel[:,2]-=9.0*a[:,0]; R_=DRR[m][:,None]; k=(P[:,2]>.004)&(P[:,0]<-DE+3.4); P,vel,R_=P[k],vel[k],R_[k]
    if SPO[0]: bpy.data.objects.remove(SPO[0]); SPO[0]=None
    if not len(P): return
    L=np.linalg.norm(vel,axis=1)[:,None]+1e-6; d=vel/L; hl=np.maximum(R_,L*.0085+R_*.6); u=np.cross(d,np.array([.3,.2,.93])); u/=np.linalg.norm(u,axis=1)[:,None]; w=np.cross(d,u); n=len(P); vv=np.empty((n*8,3)); vv[0::8]=P-d*hl; vv[1::8]=P+d*hl
    for j in range(6): q=j*pi/3; vv[2+j::8]=P+(u*math.cos(q)+w*math.sin(q))*R_
    fa=[]; base=np.array([[0,2+(j+1)%6,2+j] for j in range(6)]+[[1,2+j,2+(j+1)%6] for j in range(6)]); F_=(np.arange(n)[:,None,None]*8+base[None]).reshape(-1,3); me=bpy.data.meshes.new('sp'); me.vertices.add(n*8); me.vertices.foreach_set('co',vv.astype('f4').ravel()); me.loops.add(len(F_)*3); me.loops.foreach_set('vertex_index',F_.astype('i4').ravel()); me.polygons.add(len(F_)); me.polygons.foreach_set('loop_start',np.arange(len(F_),dtype='i4')*3); me.polygons.foreach_set('use_smooth',[True]*len(F_)); me.materials.append(SPR); me.update(); o=bpy.data.objects.new('sp',me); S.collection.objects.link(o); SPO[0]=o
OBJ=[]
for t0,w0,v0,r,k,sp_ in PT: o=bpy.data.objects.new('m',BL[k]); S.collection.objects.link(o); o.rotation_mode='XYZ'; OBJ.append(o)
def mudat(t,o,P):
    t0,w0,v0,r,k,sp_=P; a=t-t0
    if a<0: return None
    dr=.55; ed=(1-math.exp(-dr*a))/dr; p=w0+Vector((v0.x*ed,v0.y*ed,v0.z*ed-4.6*a*a)); 
    if (p.z<.012 and a>.05) or p.x>-DE+2.6: return None
    return p
def setframe(fr):
    for sub in (0,1): # two keys, half a frame apart, so everything that moves blurs along its real path
        t=(fr+(sub-.5)*.5)/FPS; key=fr+(sub-.5)*.5; x,y,yw=truckpose(t); sp_=speed(t); se=settle(t)
        fl,fr_=[bump(x+0,k)*min(1,sp_/3+.0) for k in(0,1)]; rl,rr_=[bump(x-4.06,k)*min(1,sp_/3+.0) for k in(0,1)]; dec=max(-1,min(1,(speed(t-.04)-speed(t+.04))/.08/11)); 
        root.location=(x-FX*math.cos(yw),y-FX*math.sin(yw),RT-WR-.058); root.rotation_euler=(0,0,yw); pf,pr=(fl+fr_)/2,(rl+rr_)/2
        ax['f'].location=(0,0,pf); ax['f'].rotation_euler=((fl-fr_)/1.75,0,0); ax['r'].location=(0,0,pr); ax['r'].rotation_euler=((rl-rr_)/1.75,0,0)
        pitch=dec*.030+se*.016+(pr-pf)/4.06*.45; body.location=(0,0,LIFT+(pf+pr)*.30-abs(dec)*.012+se*.010); body.rotation_euler=((fl-fr_+rl-rr_)*.10+se*.006,pitch,0)
        roll=(D0-dist(t))/(RT-.02)
        for X_,s,st,sp in WH: sp.rotation_euler=(0,roll,0); st.rotation_euler=(0,0,(math.radians(15)*max(0,math.sin(min(1,max(0,(t-1.95)/1.35))*pi)) -math.radians(7)*max(0,min(1,(t-2.9)/.4))) if X_==FX else 0)
        for o in [root,body,*ax.values(),*[q for w in WH for q in (w[2],w[3])]]: o.keyframe_insert('location',frame=key); o.keyframe_insert('rotation_euler',frame=key)
        cs=LIFT+(pf+pr)*.3-pf; k_=1+(LIFT-pf*.6)/(CTOP-CBOT)
        for n in ('coilNL','coilNR','coilSL','coilSR'): G[n].scale=(1,1,k_); G[n].location.z=CBOT*(1-k_)
        for n in ('blkL','blkR'): G[n].scale=(1,1,LIFT+.004); G[n].location.z=.505
        for o,P in zip(OBJ,PT):
            p=None if PLAIN or CLEAN else mudat(t,o,P)
            if p is None: o.scale=(0,0,0); o.hide_render=True if sub==1 and mudat(t-.5/FPS,o,P) is None else False; o.location=P[1]
            else:
                a=t-P[0]; o.hide_render=False; o.location=p; o.scale=(P[3]*(1.35 if P[4]<7 else 1.7),P[3],P[3]*.85); o.rotation_euler=P[5]*a
            if sub==0: o['a']=1 if p is not None else 0
            o.keyframe_insert('location',frame=key); o.keyframe_insert('rotation_euler',frame=key)
def clearkeys():
    for o in bpy.data.objects:
        if o.animation_data: o.animation_data_clear()
r=S.render; r.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.035; c.adaptive_min_samples=8; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transmission_bounces=3; c.transparent_max_bounces=6; c.sample_clamp_indirect=5; c.caustics_reflective=False; c.caustics_refractive=False
r.resolution_x,r.resolution_y=W_,H_; r.use_motion_blur=not BAKE; r.motion_blur_shutter=.5; r.use_persistent_data=True; S.view_settings.view_transform='Standard'; r.image_settings.file_format='PNG'
if BAKE:
    for o in list(S.objects):
        if o.type=='MESH' and o!=gr: o.hide_render=True
    r.resolution_x,r.resolution_y=cw//2,ch//2; c.samples=96; r.image_settings.file_format='OPEN_EXR'; r.filepath=f'/tmp/work/md/ground_{VIEW}.exr'; bpy.ops.render.render(write_still=True); print('BAKED'); sys.exit()
if CLEAN:
    OBJ=[]; PT=[]
    for o in list(S.objects):
        if o.name.startswith('m.') or o.name=='m': bpy.data.objects.remove(o)
    S.view_layers[0].use_pass_z=True; r.image_settings.media_type='MULTI_LAYER_IMAGE'; r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='16'; r.image_settings.exr_codec='DWAA'
import time
for fr in range(F0,F1+1,STEP):
    p=f'{OUT}/{fr:04d}.'+('exr' if CLEAN else 'png')
    if os.path.exists(p) and not os.environ.get('FORCE'): continue
    a=time.time(); clearkeys(); [None if PLAIN or CLEAN else spray(fr/FPS)]; setframe(fr); S.frame_set(fr); r.filepath=p; bpy.ops.render.render(write_still=True); print('FRAME',fr,round(time.time()-a,1),flush=True)
