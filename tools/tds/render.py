"""Camera path, window plates and squeegee for the T&D's Elite walk.
render.py <w|t> <out dir> <first> <step> [frames|plates|tools|test:0,10,..]   (w = wide 16:9, t = tall 1:2)
Writes <dir>/m###.png (camera moving), p<1-3><s|c>.png (soapy and clean plates from the exact stop position), geo.json"""
import sys,os,json,time,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np
import house as H, bpy
from mathutils import Vector
KIND,OUT,FIRST,STEP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); WHAT=sys.argv[5] if len(sys.argv)>5 else 'frames'
os.makedirs(OUT,exist_ok=True); WIDE=KIND=='w'
SIZE=(1120,630) if WIDE else (560,1120); BIG=(1600,900) if WIDE else (720,1440); FOV=40 if WIDE else 56
# key = position, look at, vertical fov, exposure. Stops are the three windows; leg frames in between.
if WIDE:
    S1=((3.95,-4.45,1.80),(3.50,-1.6,1.95),40,.85); S2=((9.0,3.0,1.82),(6,3.27,1.95),40,.9); S3=((3.0,12.55,1.62),(3.33,8.6,1.60),41,1.55)
    LEGS=[([((-4.6,-13.6,1.75),(-.6,0,2.25),42,.8),((-.6,-10.6,1.75),(1.5,-.8,2.15),42,.8),((2.6,-7.2,1.78),(3.1,-1.6,2.0),41,.85),S1],33),
          ([S1,((5.9,-5.3,1.78),(4.7,-1.3,1.95),43,.85),((9.0,-4.1,1.74),(6.2,.3,1.9),45,.85),((10.0,-.9,1.76),(6.1,2.3,1.9),43,.88),S2],30),
          ([S2,((10.2,5.2,1.78),(6.4,5.6,1.9),44,.92),((10.2,9.6,1.74),(5.5,8.2,1.8),46,1.1),((7.2,12.9,1.7),(4.2,8.6,1.7),44,1.4),S3],30),
          ([S3,((4.9,14.6,1.75),(2.4,8.6,1.85),41,1.45),((8.4,18.2,2.0),(.6,8.4,2.25),42,1.3)],20)]
else:
    S1=((3.80,-6.05,1.70),(3.50,-1.6,1.95),56,.85); S2=((10.6,3.05,1.72),(6,3.25,1.95),56,.9); S3=((3.1,13.75,1.60),(3.33,8.6,1.72),56,1.5)
    LEGS=[([((-2.9,-15.2,1.7),(-.3,0,2.35),58,.8),((.4,-12.2,1.7),(2.0,-.8,2.2),58,.8),((2.9,-8.8,1.72),(3.2,-1.6,2.05),57,.85),S1],33),
          ([S1,((6.3,-6.4,1.72),(4.9,-1.3,1.95),58,.85),((9.8,-4.4,1.7),(6.2,.3,1.9),59,.85),((11.3,-.6,1.7),(6.1,2.4,1.9),58,.88),S2],30),
          ([S2,((11.6,5.6,1.72),(6.4,5.8,1.9),58,.92),((11.0,10.4,1.7),(5.4,8.2,1.8),59,1.1),((7.4,14.0,1.66),(4.2,8.6,1.75),58,1.4),S3],30),
          ([S3,((4.7,15.6,1.7),(2.6,8.6,1.9),57,1.45),((8.0,19.2,1.95),(1.2,8.4,2.3),57,1.3)],20)]
def flat(k): return np.array([*k[0],*k[1],k[2],k[3]],float)
def leg(keys,n):
    """centripetal Catmull-Rom through the keys, then even speed with a soft start and stop"""
    K=np.array([flat(k) for k in keys]); P=np.vstack([2*K[0]-K[1],K,2*K[-1]-K[-2]]); T=[0]
    for a,b in zip(P[:-1],P[1:]): T.append(T[-1]+max(1e-3,np.linalg.norm(b[:3]-a[:3])**.5))
    def at(i,t):
        t0,t1,t2,t3=T[i-1:i+3]; p0,p1,p2,p3=P[i-1:i+3]; t=t1+(t2-t1)*t; A1=(t1-t)/(t1-t0)*p0+(t-t0)/(t1-t0)*p1;A2=(t2-t)/(t2-t1)*p1+(t-t1)/(t2-t1)*p2;A3=(t3-t)/(t3-t2)*p2+(t-t2)/(t3-t2)*p3; B1=(t2-t)/(t2-t0)*A1+(t-t0)/(t2-t0)*A2;B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3; return (t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2
    C=np.array([at(i,t) for i in range(1,len(P)-2) for t in np.linspace(0,1,60,endpoint=False)]+[P[-2]]); d=np.linalg.norm(np.diff(C[:,:3],axis=0),axis=1)+.6*np.linalg.norm(np.diff(C[:,3:6],axis=0),axis=1); s=np.concatenate([[0],np.cumsum(d)]); s/=s[-1]; e=np.linspace(0,1,n+1); e=.35*e+.65*e*e*(3-2*e); return np.stack([np.interp(e,s,C[:,k]) for k in range(8)],1)
PATH=[];STOP=[]
for i,(k,n) in enumerate(LEGS): q=leg(k,n); PATH+=[(i,v) for v in (q if i==0 else q[1:])]; STOP.append(len(PATH)-1)
def setcam(S,cam,v): H.aim(cam,v[:3],v[3:6],v[6]); S.view_settings.exposure=v[7]
def state(GL,a): 
    for k,s in zip(('w1','w2','w3'),a): GL[k].node_tree.nodes['state'].outputs[0].default_value=s
def project(cam,p,asp):
    cam_m=cam.matrix_world.inverted() if False else (Vector(cam.location),cam.rotation_euler.to_matrix().transposed()); q=cam_m[1]@(Vector(p)-cam_m[0]); f=.5/math.tan(cam.data.angle_y/2); return [.5+f*q.x/-q.z/asp,.5-f*q.y/-q.z]
def squeegee(S,win,pole,L=.5):
    """tool laid on a window plane: blade on the local x axis touching z=0, travel is local -y. Lit like that window."""
    M=dict(steel=H.principled('steel',(.62,.63,.64),.17,.6,metal=1,bump=((3,400,400),.05,.0004)),rub=H.principled('rub',(.010,.010,.011),.45,.4),grip=H.principled('grip',(.018,.019,.021),.52,.45,bump=((260,260,260),.25,.0006)),band=H.principled('band',(.0,.30,.55),.4,.5),cap=H.principled('cap',(.02,.02,.022),.4,.5))
    def rbox(name,o,ax,ay,az,m,bv): q=H.Quads(); q.box(o,ax,ay,az); ob=q.make(name,m,bv); ob.modifiers['b'].segments=4; return ob
    a=np.array([0,-.72,.69]); b=np.array([0,.69,.72])   # a runs out from the glass, b is its normal
    rbox('rub',np.array([-L,0,0])-b*.0015,(2*L,0,0),a*.022,b*.0035,M['rub'],.0008); rbox('ch',np.array([-L+.004,0,0])+a*.013-b*.0075,(2*L-.008,0,0),a*.024,b*.016,M['steel'],.0035); rbox('ch2',np.array([-L+.004,0,0])+a*.030-b*.011,(2*L-.008,0,0),a*.012,b*.023,M['steel'],.004)
    for x in (-L,L-.010): rbox('cap',np.array([x,0,0])+a*.011-b*.012,(.010,0,0),a*.033,b*.025,M['cap'],.003)
    rbox('clamp',np.array([-.045,0,0])+a*.022-b*.014,(.09,0,0),a*.030,b*.030,M['cap'],.006)
    h0=np.array([0,-.036,.036]); d=np.array([0,-.93,.36]); d/=np.linalg.norm(d); LL=1.35 if pole else .30
    def cyl(p,q,r0,r1,m,n=28,prof=None):
        t=np.linspace(0,1,24 if prof is None else len(prof)); pts=np.array(p)[None]*(1-t)[:,None]+np.array(q)[None]*t[:,None]; rad=r0+(r1-r0)*t if prof is None else np.array(prof); V,F,_=H.tube(pts,rad,n); H.mk('cyl',V,F,m,smooth=True); H.mk('end',V[-n:],[np.array([[n-1-i for i in range(n)]])] if 0 else [np.array([[0,i,i+1] for i in range(1,n-1)])],m)
    e=lambda k:h0+d*k
    cyl(e(-.004),e(.085),.021,.0135,M['cap'],prof=[.024,.023,.021,.018,.0155,.0138,.013,.013]); cyl(e(.075),e(.10),.0165,.0165,M['band'],prof=[.014,.0168,.0172,.0172,.0168,.014])
    g=[.0145,.0168,.0172,.0168,.0162,.0160,.0162,.0168,.0174,.0178,.0180,.0178,.0172,.0165,.0150,.011]
    if pole: cyl(e(.10),e(.34),.017,.017,M['grip'],prof=g); cyl(e(.33),e(LL),.0125,.0125,M['steel']); cyl(e(.33),e(.37),.0165,.016,M['band'],prof=[.014,.017,.0172,.017,.014])
    else: cyl(e(.10),e(LL),.017,.017,M['grip'],prof=g)
if __name__=='__main__':
    asp=SIZE[0]/SIZE[1]
    if WHAT=='tools':
        for name,win,pole,BL in (('q1','w1',False,.4925),('q2','w2',False,.238),('q3','w3',True,.577)):
            bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; w=H.WIN[win]; u=np.array([*w['u'],0]);n=np.array([*w['n'],0]); z=np.array([0,0,1.]); keep=H.SUN.copy(); H.SUN=np.array([keep@u,keep@z,keep@n]); H.light(S,sun=5. if H.SUN[2]>0 else 0,sky=.95 if H.SUN[2]>0 else 1.5); H.SUN=keep; squeegee(S,w,pole,BL)
            S.world.node_tree.nodes['Background'].inputs[1].default_value*=.55; mxn=[k for k in S.world.node_tree.nodes if k.type=='BACKGROUND'][0]; W=S.world.node_tree; rp=[k for k in W.nodes if k.type=='VALTORGB' and k.color_ramp.elements[0].color[0]>.5][0].color_ramp; rp.elements[0].color=(.05,.07,.02,1); q=rp.elements.new(.012); q.color=(.10,.13,.05,1); q=rp.elements.new(.02); q.color=(.80,.88,.95,1); m=W.nodes.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value=(math.pi/2,0,0); tc=[k for k in W.nodes if k.type=='TEX_COORD'][0]
            for l in list(W.links):
                if l.from_node==tc: W.links.new(m.outputs[0],l.to_socket)
            W.links.new(tc.outputs['Generated'],m.inputs[0]); hh=.40 if not pole else 1.45
            c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; D=3.2 if not pole else 4.; o.location=(0,-hh/2+.06,D); c.sensor_fit='HORIZONTAL'; HW=BL+.03; c.angle_x=2*math.atan(HW/D); wd=1400 if name=='q1' else 1000; ht=round(wd*hh/2/HW); H.cycles(S,wd,ht,96); S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; S.view_settings.exposure=.45; S.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
            f=1/(2*math.tan(c.angle_x/2)); print(name,'contact row',round((.5*ht/wd-f*(0-o.location.y)/D)*wd/ht,4),'metres wide',round(2*HW,4),'aspect',round(wd/ht,4),flush=True)
        sys.exit()
    t=time.time(); S,M,GL=H.build(tex=OUT); cam=H.camera(S); print('build',round(time.time()-t,1),flush=True)
    geo=dict(size=SIZE,big=BIG,stops=STOP,win=[])
    for i,k in enumerate(('w1','w2','w3')):
        setcam(S,cam,PATH[STOP[i]][1]); w=H.WIN[k]; W=H.Wall(w['o'],w['u'],w['n'],w['w'],0,3); geo['win'].append(dict(w=w['w'],h=w['z1']-w['z0'],panes=[[[*project(cam,W.P(a,z,-.016),asp)] for a,z in ((p[0],p[3]),(p[1],p[3]),(p[1],p[2]),(p[0],p[2]))]+[round(p[1]-p[0],4),round(p[3]-p[2],4)] for p in H.panes(w)]))
    json.dump(geo,open(f'{OUT}/geo.json','w'))
    def shot(v,st,f,size,spp):
        if os.path.exists(f): return
        t=time.time(); H.cycles(S,*size,spp); setcam(S,cam,v); state(GL,st); S.render.filepath=f+'.tmp.png'; bpy.ops.render.render(write_still=True); os.rename(f+'.tmp.png',f); print(os.path.basename(f),round(time.time()-t,1),flush=True)
    st=lambda i:[0]*PATH[i][0]+[1]*(3-PATH[i][0])
    if WHAT.startswith('test:'):
        for i in map(int,WHAT[5:].split(',')): shot(PATH[i][1],st(i),f'{OUT}/t{i:03d}.png',[k//2 for k in SIZE],12)
    if WHAT=='depth':   # how far every point is from the camera, one small map per frame, for the page to move between frames (js/walk.js)
        import cv2; dw,dh=(160,90) if WIDE else (90,180); m,n=H.nt('depth'); m.cycles.emission_sampling='NONE'; L=n.links.new; o=H.N(n,'OutputMaterial'); e=H.N(n,'Emission'); c=H.N(n,'CameraData'); q=H.N(n,'CombineXYZ'); [L(c.outputs['View Z Depth'],q.inputs[k]) for k in range(3)]; L(q.outputs[0],e.inputs[0]); L(e.outputs[0],o.inputs[0]); [me.materials.__setitem__(k,m) for me in bpy.data.meshes for k in range(len(me.materials))]; S.world=None
        H.cycles(S,dw,dh,1); cy=S.cycles; cy.use_adaptive_sampling=False; cy.use_denoising=False; cy.max_bounces=0; cy.pixel_filter_type='BOX'; cy.filter_width=.01; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_depth='32'; S.view_settings.view_transform='Raw'; S.view_settings.look='None'; S.view_settings.exposure=0; cams=[]
        for i,(_,v) in enumerate(PATH):
            H.aim(cam,v[:3],v[3:6],v[6]); S.view_settings.exposure=0; bpy.context.view_layer.update(); r=cam.matrix_world.to_quaternion(); cams.append([round(float(k),5) for k in (*v[:3],r.x,r.y,r.z,r.w,math.tan(math.radians(v[6])/2))]); f=f'{OUT}/z{i:03d}.exr'
            if not os.path.exists(f): t=time.time(); S.render.filepath=f; bpy.ops.render.render(write_still=True); print('z',i,round(time.time()-t,1),flush=True)
        json.dump(cams,open(f'{OUT}/cams.json','w')); sys.exit()
    if WHAT=='card': shot(np.array([-2.2,-11.6,1.75,.6,0,2.0,41,.82]),[0,0,0],f'{OUT}/card.png',(1500,1000),14)   # clean house for the services card
    if WHAT in('plates','all'):
        for i in range(3):
            v=PATH[STOP[i]][1]; b=[0]*i+[None]+[1]*(2-i)
            for n,s in (('d',1),('s',2),('c',0)): b[i]=s; shot(v,b,f'{OUT}/p{i+1}{n}.png',BIG,14)
    if WHAT in('frames','all'):
        for i in range(FIRST,len(PATH),STEP):
            if i not in STOP[:3]: shot(PATH[i][1],st(i),f'{OUT}/m{i:03d}.png',SIZE,8)
