#!/usr/bin/env python3
"""Builds one home in real 3D from its photo measurements and renders every stage with Blender Cycles (free, runs on the CPU).
   The camera is the photo's own camera, so each render lines up with the finished picture.
   python3.13 with: pip install bpy opencv-python-headless "shapely>=2.1"
   python render.py farm [stages 01234] [width]     needs data/<id>.json from build.py first"""
import sys,os,json,math,random,importlib,time
import numpy as np,cv2
from shapely.geometry import Polygon,box as sbox,LineString,Point
from shapely.ops import unary_union
from shapely import constrained_delaunay_triangles as cdt
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); OUT=HERE+'/../../demo/wausau-homes-preview/'; W,H=1672,941
WORK=os.environ.get('HOME_RENDERS','/tmp/work/r'); os.makedirs(WORK,exist_ok=True)

class Home:
    def __init__(s,name):
        s.h=h=importlib.import_module(name).H; s.D=json.load(open(OUT+f'data/{name}.json')); e=h['eye']; s.f,s.cx,s.hz=e['f'],e['cx'],e['hz']; s.k=e['k']; s.hc=s.k/s.f; s.rnd=random.Random(9)
        assert 'cells' not in s.D or 'export' not in sys.argv[2:3]+['x'],'run build.py first'; s.pl={}; s.src={p['id']:p for p in h['walls']+h['roofs']}
        for p in h['walls']:
            if 'd' in p: s.fit(p['id'],p['d'])
            elif max(q[1] for q in p['p'])>s.hz+70:
                y1=max(q[1] for q in p['p']); b=sorted(q for q in p['p'] if q[1]>y1-26); s.fit(p['id'],[(b[0][0],0,s.k/(b[0][1]-s.hz)),(b[-1][0],0,s.k/(b[-1][1]-s.hz))])
        for p in h['roofs']: s.fit(p['id'],p['d'])
    def fit(s,i,pts):   # 1/depth is linear across the picture for any flat surface
        A=[];b=[]
        for u,v,d in pts: A.append([u/1000,v/1000,1]); b.append(1/d)
        A=np.array(A,float); 
        if (A[:,1]==0).all(): x=np.linalg.lstsq(A[:,[0,2]],np.array(b),rcond=None)[0]; c=(x[0]/1000,0,x[1])
        else: x=np.linalg.lstsq(A,np.array(b),rcond=None)[0]; c=(x[0]/1000,x[1]/1000,x[2])
        n=np.array([c[0]*s.f,c[0]*s.cx+c[1]*s.hz+c[2],-c[1]*s.f]); s.pl[i]=(c,n/np.linalg.norm(n))
    def P(s,i,u,v,off=0):   # picture point -> 3D on that surface; off > 0 is toward the viewer
        c,n=s.pl[i]; d=1/max(1e-3,c[0]*u+c[1]*v+c[2]); return np.array([(u-s.cx)*d/s.f,d,s.hc-(v-s.hz)*d/s.f])-n*off
    def p2(s,q): return (s.cx+s.f*q[0]/q[1],s.hz-s.f*(q[2]-s.hc)/q[1])

class Mesh:
    def __init__(s): s.v=[];s.f=[];s.uv=[];s.col=[]
    def face(s,pts,uv,col): 
        n=len(s.v); s.v+=[tuple(map(float,p)) for p in pts]; s.f.append(tuple(range(n,n+len(pts)))); s.uv+=uv; s.col+=[col]*len(pts)

def beam(M,A,B,N,w,dep,rnd,scale=1):
    """a board: runs A to B, w wide in the wall, dep deep along N; every board gets its own strip of the lumber photo"""
    A,B,N=map(np.array,(A,B,N)); L=np.linalg.norm(B-A)
    if L<.02: return
    U=(B-A)/L; V=np.cross(N,U); V/=np.linalg.norm(V); N=np.cross(U,V); b=min(.004,w*.12)
    row=rnd.randrange(14); o=rnd.random(); t=rnd.uniform(.80,1.08); col=(t,t*rnd.uniform(.97,1.02),t*rnd.uniform(.93,1.03),1)
    # eight-sided section: small eased edges
    sec=[(-w/2+b,0),(w/2-b,0),(w/2,b),(w/2,dep-b),(w/2-b,dep),(-w/2+b,dep),(-w/2,dep-b),(-w/2,b)]
    ring=lambda C:[C+V*x+N*z for x,z in sec]; a,c=ring(A),ring(B)
    for i in range(8):
        j=(i+1)%8; r=(row+(0 if i in(0,1,7) else i//2+3))%14; wd=math.dist(sec[i],sec[j]); hgt=min(1,wd/.14); v0=1-(r+.05)/14; v1=v0-hgt*.9/14; u0=o; u1=o+L/3.4
        M.face([a[i],a[j],c[j],c[i]],[(u0,v0),(u0,v1),(u1,v1),(u1,v0)],col)
    e=(t*.86,t*.78,t*.66,1)
    for R in(a[::-1],c): M.face(R,[(o+.001*k,.5) for k in range(8)],e)

def plate(M,pts3,front,uvs,col,th,N):
    """a flat piece with real thickness: triangulated front plus its sides"""
    pass

def slabmesh(M,poly,fn,th,uvf,col,back=False):
    """poly in picture space -> solid. fn(u,v,off) gives 3D. th thickness toward the viewer"""
    if poly.is_empty: return
    for g in (poly.geoms if hasattr(poly,'geoms') else [poly]):
        if g.geom_type!='Polygon' or g.area<3: continue
        for t in cdt(g).geoms:
            q=list(t.exterior.coords)[:3]
            if Polygon(q).exterior.is_ccw: q=q[::-1]
            M.face([fn(u,v,th) for u,v in q][::-1],[uvf(u,v) for u,v in q][::-1],col)
        for ring in [g.exterior]+list(g.interiors):
            c=list(ring.coords)
            for a,b in zip(c,c[1:]): M.face([fn(*a,th),fn(*b,th),fn(*b,0),fn(*a,0)],[uvf(*a),uvf(*b),uvf(b[0],b[1]+1.2),uvf(a[0],a[1]+1.2)],col)

def clean(p): p=Polygon(p); return p if p.is_valid else p.buffer(0)

class Build(Home):
    def region(s,i,openings=True):
        p=s.src[i]; g=clean(p['p'])
        if openings:
            for o in p.get('open',[]): g=g.difference(clean(o))
        return g
    def lumber(s):
        """every stick of the frame in 3D: the measured ones, plus what stands behind them"""
        h,D=s.h,s.D; ids=[p['id'] for p in D['planes']]; L=[]
        for l in D['lum']:
            if l[8]: continue
            i=ids[l[5]]; roof='n' in s.src[i]; A,B=s.P(i,l[0],l[1],-.045),s.P(i,l[2],l[3],-.045); w=l[4]*np.linalg.norm(A-[0,0,s.hc])/s.f*.86
            L.append(dict(A=A,B=B,N=s.pl[i][1],w=max(.04,w),dep=.20 if roof else .14,t=.12+.88*l[6],far=0,g=i))
        zw=h.get('storey',2.72); Up=np.array([0,0,1.]); fl=.02
        def wall(a,b,z0,z1,t0,t1,step=.6):
            a,b=np.array([*a,0.]),np.array([*b,0.]); n=np.cross(b-a,Up); ln=np.linalg.norm(b-a)
            if ln<.4: return
            n/=ln; m=max(1,round(ln/step))
            for i in range(m+1):
                q=a+(b-a)*i/m; L.append(dict(A=q+Up*(z0+.04),B=q+Up*(z1-.08),N=n,w=.045,dep=.09,t=t0+(t1-t0)*i/m*.8,far=1,g='in'))
            for z,t in((z0+.02,t0),(z1-.02,t1),(z1-.06,t1)): L.append(dict(A=a+Up*z,B=b+Up*z,N=n,w=.045,dep=.09,t=t,far=1,g='in'))
        for k,(a,b) in enumerate(h['rooms']): wall(a,b,fl,zw,.02+.012*k,.10+.012*k)
        F=h['foot']; ys=sorted(q[1] for q in F); mid=(ys[0]+ys[-1])/2; back=[]
        for a,b in zip(F,F[1:]+F[:1]):
            side=(a[1]+b[1])/2>mid-1 or abs(a[0]-b[0])<abs(a[1]-b[1])*.6
            if side and tuple(a) not in h.get('noback',[]): wall(a,b,fl,zw,.0,.08); back.append((a,b))
        s.back=back; foot=clean(F)
        for (x0,x1,y0,y1) in h.get('up',[]):   # upper floor: joists front to back, and the walls standing on them
            n=round((x1-x0)/.42)
            for i in range(n+1):
                x=x0+(x1-x0)*i/n; seg=foot.intersection(LineString([(x,y0),(x,y1)]))
                if seg.is_empty: continue
                c=list((max(seg.geoms,key=lambda g:g.length) if hasattr(seg,'geoms') else seg).coords); L.append(dict(A=np.array([*c[0],zw+.12]),B=np.array([*c[-1],zw+.12]),N=np.array([0,0,1.]),w=.05,dep=.22,t=.16+.12*i/n,far=1,g='jo'))
            for a,b in(((x0,y1),(x1,y1)),((x0,y0+1.2),(x0,y1)),((x1,y0+1.2),(x1,y1)),((x0,(y0+y1)/2+.6),(x1,(y0+y1)/2+.6))): wall(a,b,zw+.36,zw+.36+h.get('up_h',2.3),.26,.32,.55)
        s.mir=[]
        for p in h['roofs']:    # far slope of every roof, with ties and webs, so the trusses read as trusses
            if p.get('awn') or p.get('flat'): continue
            i=p['id']; a0,b0=s.P(i,*p['a'][0]),s.P(i,*p['b'][0]); r=b0-a0; r[2]=0; r/=np.linalg.norm(r); nn=np.cross(r,Up); refl=lambda q,a0=a0,nn=nn:q-2*np.dot(q-a0,nn)*nn; s.mir.append((i,refl))
            a1,b1=s.P(i,*p['a'][1]),s.P(i,*p['b'][1]); ln=np.linalg.norm(b0-a0); n=max(2,round(ln/.75)); T=[l['t'] for l in L if l['g']==i]; t0,t1=(min(T),max(T)) if T else(.5,.8); N=s.pl[i][1]; Nm=refl(a0+N)-refl(a0)
            near=1 if np.linalg.norm(a0)<np.linalg.norm(b0) else 0
            for k in range(n+1):
                R=a0+(b0-a0)*k/n; E=a1+(b1-a1)*k/n; E2=refl(E); t=t0+(t1-t0)*(.1+.8*k/n)
                if np.linalg.norm(R-E)>9 or (k==0 and near) or (k==n and not near): continue
                L.append(dict(A=refl(R-N*-.05),B=refl(E-N*-.05),N=Nm,w=.05,dep=.18,t=t-.02,far=1,g=i))
                if not p.get('nochord') and R[2]-E[2]>.7 and (k>0 and k<n):
                    c=E+np.array([0,0,-.02]); c2=E2+np.array([0,0,-.02]); ax=(b0-a0)/ln; L.append(dict(A=c,B=c2,N=ax,w=.09,dep=.045,t=t-.04,far=1,g=i)); q=c+(c2-c)*.5
                    for f in(.25,.75): L.append(dict(A=q+(c2-c)*(f-.5)*.4,B=(R*.5+(E if f<.5 else E2)*.5)-np.array([0,0,.05]),N=ax,w=.07,dep=.045,t=t-.03,far=1,g=i))
        s.gab=[]
        for ap,le,re_,i,ln in h.get('gables',[]):   # gables whose slopes the camera cannot see: a row of trusses running back
            N=s.pl[i][1]; a,l,r_=[s.P(i,*q,.02) for q in(ap,le,re_)]; T=[x['t'] for x in L if x['g']==i]; t0,t1=(min(T),max(T)) if T else(.5,.8); s.gab.append((a,l,r_,N,ln)); n=max(2,round(ln/.62))
            for k in range(1,n+1):
                o=N*(ln*k/n); t=t0+(t1-t0)*(.35+.6*k/n)
                for e in(l,r_): L.append(dict(A=a+o,B=e+o,N=N,w=.10,dep=.045,t=t,far=1,g=i))
                L.append(dict(A=l+o,B=r_+o,N=N,w=.09,dep=.045,t=t-.03,far=1,g=i)); m=(l+r_)/2+o
                for e in(l,r_): L.append(dict(A=m,B=(a+e)/2+o,N=N,w=.07,dep=.045,t=t-.01,far=1,g=i))
        # sub-fascia, posts and beams: plain lumber where the finished trim will go
        s.fascia=[]
        for t in h['trim']:
            if t['n']<2 or t.get('nolum'): continue
            q=np.array(t['q'],float); i=t.get('on') or s.under(q,t['z']); fr=h.get('front'); i=fr[0] if fr and fr[1]<=t['z']<fr[2] and not t.get('on') else i; off=t.get('off',.16)
            m0,m1=(q[0]+q[1])/2,(q[3]+q[2])/2; m2,m3=(q[0]+q[3])/2,(q[1]+q[2])/2
            if np.linalg.norm(m1-m0)<np.linalg.norm(m3-m2): m0,m1=m2,m3; wd=(np.linalg.norm(q[1]-q[2])*0+0 if 0 else np.linalg.norm(q[0]-q[3]))
            else: wd=np.linalg.norm(q[0]-q[1])
            ax=(m1-m0)/np.linalg.norm(m1-m0); per=np.array([-ax[1],ax[0]]); wd=np.ptp((q-m0)@per)*.62 if abs(ax[0])>.2 and abs(ax[1])>.2 else np.ptp((q-m0)@per)*.8
            A,B=s.P(i,*m0,off),s.P(i,*m1,off); z=np.linalg.norm(A-[0,0,s.hc])/s.f; T=[l['t'] for l in L if l['g']==i]; s.fascia.append(dict(A=A,B=B,N=s.pl[i][1],w=float(np.clip(wd*z,.05,.34)),dep=.06 if t['z']<6.5 or wd*z<.16 else .2,t=min(.97,(max(T) if T else .8)+.04),far=0,g=i))
        L+=s.fascia; seen=set(); s.L=[]
        for l in L:      # two boards may never sit in the same place
            k=tuple(sorted((tuple(np.round(l['A']*25).astype(int)),tuple(np.round(l['B']*25).astype(int))))) 
            if k in seen: continue
            seen.add(k); j=np.array([s.rnd.uniform(-.004,.004) for _ in range(3)]); l['A']=l['A']+j; l['B']=l['B']+j; s.L.append(l)
    def under(s,q,z):
        c=Polygon(q).buffer(6); best=None
        for p in s.h['walls']:
            if p['z']<=z+.5:
                a=c.intersection(clean(p['p'])).area
                if a>0 and(best is None or (p['z'],a)>best[0]): best=((p['z'],a),p['id'])
        return best[1] if best else max(s.h['walls'],key=lambda p:p['z'])['id']

# ---------------------------------------------------------------- Blender
def scene(B,width,samples):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=samples; c.use_denoising=True; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.max_bounces=6; c.diffuse_bounces=4; c.transparent_max_bounces=8; c.device='CPU'
    s.render.resolution_x=width; s.render.resolution_y=round(width*H/W); s.render.resolution_percentage=100; s.render.film_transparent=True; s.view_settings.view_transform='Standard'; s.view_settings.look='None'; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.color_depth='16'; c.filter_width=1.3
    cam=bpy.data.cameras.new('c'); cam.sensor_width=36; cam.lens=B.f/W*36; cam.shift_y=(B.hz-H/2)/W; cam.shift_x=(W/2-B.cx)/W; o=bpy.data.objects.new('c',cam); o.location=(0,0,B.hc); o.rotation_euler=(math.pi/2,0,0); s.collection.objects.link(o); s.camera=o
    L=dict(az=-62,el=27,sun=3.9,soft=2.0,warm=(1,.86,.68),sky=(.70,.77,.92),glow=(1,.84,.66),amb=.84); L.update(B.h.get('light',{})); B.light=L
    sun=bpy.data.lights.new('s','SUN'); sun.energy=L['sun']; sun.angle=math.radians(L['soft']); sun.color=L['warm']; o=bpy.data.objects.new('s',sun); a,e=math.radians(L['az']),math.radians(L['el'])
    d=np.array([math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)]); B.sundir=d   # az 0 is straight behind the camera, minus is from the left
    from mathutils import Vector
    o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler(); s.collection.objects.link(o)
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; n=w.node_tree; n.nodes.clear(); out=n.nodes.new('ShaderNodeOutputWorld'); bg=n.nodes.new('ShaderNodeBackground'); tc=n.nodes.new('ShaderNodeTexCoord'); sep=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position=.40; r.color_ramp.elements[0].color=(.17,.22,.10,1); el=r.color_ramp.elements.new(.5); el.color=(*L['glow'],1); r.color_ramp.elements[-1].position=.78; r.color_ramp.elements[-1].color=(*L['sky'],1)
    mp=n.nodes.new('ShaderNodeMath'); mp.operation='MULTIPLY_ADD'; mp.inputs[1].default_value=.5; mp.inputs[2].default_value=.5; l=n.links.new; l(tc.outputs['Generated'],sep.inputs[0]); l(sep.outputs['Z'],mp.inputs[0]); l(mp.outputs[0],r.inputs[0]); l(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=L['amb']; l(bg.outputs[0],out.inputs[0])
    return bpy,s

def material(bpy,name,img=None,color=None,rough=.8,bump=.0,noise=None,colv=True,spec=.3,ngain=0,tex_scale=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; l=t.links.new; b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec; src=None; im=None
    if img: im=t.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.abspath(OUT+'img/'+img) if not img.startswith('/') else img); im.interpolation='Cubic'; src=im.outputs[0]
    else: c=t.nodes.new('ShaderNodeRGB'); c.outputs[0].default_value=(*color,1); src=c.outputs[0]
    if colv: a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='col'; x=t.nodes.new('ShaderNodeMixRGB'); x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; l(src,x.inputs[1]); l(a.outputs[0],x.inputs[2]); src=x.outputs[0]
    h=im.outputs[0] if im and bump else None
    if noise:
        g=t.nodes.new('ShaderNodeTexCoord'); no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=noise[0]; no.inputs['Detail'].default_value=8; no.inputs['Roughness'].default_value=.65; l(g.outputs['Object'],no.inputs['Vector']); h=no.outputs[0]; bump=noise[1]
        if ngain: rr=t.nodes.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position=.3; rr.color_ramp.elements[0].color=(1-ngain,)*3+(1,); rr.color_ramp.elements[1].position=.7; x=t.nodes.new('ShaderNodeMixRGB'); x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; l(no.outputs[0],rr.inputs[0]); l(src,x.inputs[1]); l(rr.outputs[0],x.inputs[2]); src=x.outputs[0]
    if h: bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.8; bp.inputs['Distance'].default_value=bump; l(h,bp.inputs['Height']); l(bp.outputs[0],b.inputs['Normal'])
    l(src,b.inputs['Base Color']); return m
def put(bpy,s,name,M,mat):
    me=bpy.data.meshes.new(name); me.from_pydata(M.v,[],M.f); u=me.uv_layers.new(name='uv'); u.data.foreach_set('uv',np.array(M.uv,np.float32).ravel()); c=me.color_attributes.new('col','FLOAT_COLOR','CORNER'); c.data.foreach_set('color',np.array(M.col,np.float32).ravel()); me.update(); o=bpy.data.objects.new(name,me); o.data.materials.append(mat); s.collection.objects.link(o); return o

SR=lambda c:tuple(((x/255+.055)/1.055)**2.4 if x>10 else x/3294 for x in c)
def run(name,stages='01234',width=1672,samples=110):
    B=Build(name); h,D=B.h,B.D; bpy,s=scene(B,width,samples); B.lumber(); rnd=random.Random(4); ids=[p['id'] for p in D['planes']]
    foot=clean(h['foot']); TH=h.get('slab',.24)
    # ---- ground: grass only catches shadows, the graded earth is real
    cat=Mesh(); cat.face([(-60,2,-.02),(60,2,-.02),(60,90,-.02),(-60,90,-.02)],[(0,0)]*4,(1,1,1,1)); g=put(bpy,s,'grass',cat,material(bpy,'g',color=(.12,.2,.05),colv=False)); g.is_shadow_catcher=True
    pad=foot.buffer(h.get('earth_w',.95),join_style='round'); x0,y0,x1,y1=pad.buffer(.6).bounds; K=60; mw,mh=int((x1-x0)*K),int((y1-y0)*K); mk=np.zeros((mh,mw),np.uint8); cv2.fillPoly(mk,[np.array([((x-x0)*K,(y-y0)*K) for x,y in pad.exterior.coords]).astype(np.int32)],255)
    nr=np.random.default_rng(5); dist=cv2.distanceTransform(mk,cv2.DIST_L2,5)-cv2.distanceTransform(255-mk,cv2.DIST_L2,5); nz=sum(cv2.resize(nr.normal(0,1,(max(2,mh//q),max(2,mw//q))).astype(np.float32),(mw,mh),interpolation=cv2.INTER_CUBIC)*q for q in(5,13,38))*.13
    al=np.clip((dist+nz*3)/13+.5,0,1); al=cv2.GaussianBlur(al.astype(np.float32),(0,0),1.6); ref=cv2.imread(HERE+'/ref/earth.webp').astype(np.float32); ref/=cv2.GaussianBlur(ref,(0,0),60)/ref.mean((0,1)); t=np.concatenate([ref,ref[:,::-1]],1); t=np.concatenate([t,t[::-1]],0); ty,tx=np.mgrid[0:mh,0:mw]; e=t[(ty*1.6).astype(int)%t.shape[0],(tx*1.6).astype(int)%t.shape[1]]
    tn=np.array(h.get('earth',(92,118,142)),np.float32); e=e/e.mean((0,1))*tn; cv2.imwrite(WORK+f'/{name}_earth.png',np.dstack([np.clip(e,0,255),al*255]).astype(np.uint8)[::-1])
    E_=Mesh(); E_.face([(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)],[(0,0),(1,0),(1,1),(0,1)],(1,1,1,1)); m=material(bpy,'earth',WORK+f'/{name}_earth.png',rough=1,bump=.05,colv=False,spec=.1); tr=m.node_tree; im=[n for n in tr.nodes if n.type=='TEX_IMAGE'][0]; im.image.alpha_mode='CHANNEL_PACKED'; tr.links.new(im.outputs['Alpha'],tr.nodes['Principled BSDF'].inputs['Alpha']); put(bpy,s,'earth',E_,m)
    lot=cv2.imread(WORK+f'/{name}_ground.png'); lot=cv2.resize(lot,(width,round(width*H/W)),interpolation=cv2.INTER_CUBIC)
    def shot(n):
        t0=time.time(); f=WORK+f'/{name}_{n}.png'; s.render.filepath=f; bpy.ops.render.render(write_still=True); r=cv2.imread(f,cv2.IMREAD_UNCHANGED).astype(np.float32)/65535; a=r[...,3:]; c=r[...,:3]*a+lot/255.*(1-a); c=np.clip(c*255,0,255).astype(np.uint8); cv2.imwrite(WORK+f'/{name}_R{n}.png',c); print('stage',n,round(time.time()-t0),'s',flush=True)
    # ---- foundation
    S=Mesh(); cs=list(foot.exterior.coords)[:-1]; ccw=foot.exterior.is_ccw; cs=cs if ccw else cs[::-1]; uv=lambda x,y:(x/3.2,y/3.2)
    for tr_ in cdt(foot).geoms:
        q=list(tr_.exterior.coords)[:3]; q=q if tr_.exterior.is_ccw else q[::-1]; S.face([(x,y,.0+TH*0+.0) if 0 else (x,y,0.0+0) for x,y in q] if 0 else [(x,y,0.001) for x,y in q],[uv(*p) for p in q],(.80,.77,.72,1))
    for a,b in zip(cs,cs[1:]+cs[:1]): S.face([(*a,-TH),(*b,-TH),(*b,.001),(*a,.001)],[(math.dist(a,b)*0,0),(math.dist(a,b)/3.2,0),(math.dist(a,b)/3.2,TH/3.2),(0,TH/3.2)],(.72,.69,.64,1))
    # the measured outline is the top of the slab, so the ground sits TH lower
    for n in('grass','earth'): bpy.data.objects[n].location.z=-TH
    if '0' in stages: shot(0)
    put(bpy,s,'slab',S,material(bpy,'conc','mat_conc.webp',rough=.92,noise=(1.7,.02),colv=True,spec=.2,ngain=.30))
    if '1' in stages: shot(1)
    # ---- frame
    F=Mesh(); r2=random.Random(12)
    for l in B.L: beam(F,l['A'],l['B'],l['N'],l['w'],l['dep'],r2)
    fr=put(bpy,s,'frame',F,material(bpy,'wood','mat_wood.webp',rough=.78,bump=.0016))
    if '2' in stages: shot(2)
    if not set(stages)&set('34'): return B
    # ---- sheathing: panels with thickness and open seams, on walls and roof decks
    O=Mesh(); r3=random.Random(3); 
    def panel(i,q,off,fn=None):
        g=clean(q).buffer(-.45).intersection(B.region(i))
        if g.is_empty: return
        t=r3.uniform(.86,1.08); col=(t,t*r3.uniform(.97,1.02),t*r3.uniform(.92,1.04),1); ox,oy=r3.random(),r3.random(); c,n=B.pl[i]; ax=np.cross(n,[0,0,1.]); ax/=np.linalg.norm(ax); ay=np.cross(ax,n); 
        def uvf(u,v): p=B.P(i,u,v); return (p@ax/1.5+ox,p@ay/1.5+oy)
        slabmesh(O,g,fn or (lambda u,v,t_:B.P(i,u,v,off+t_)),.014,uvf,col)
    for p in D['pan']: i=ids[p[8]]; panel(i,[p[0:2],p[2:4],p[4:6],p[6:8]],-.04 if 'n' not in B.src[i] else -.03)
    for q,i in h.get('fill',[]): slabmesh(O,clean(q),lambda u,v,t_,i=i:B.P(i,u,v,-.05+t_),.014,lambda u,v,i=i:(u/90,v/90),(.92,.9,.86,1))
    for p in h['walls']:   # soffits: close the gap between a gable wall and the edge board of its roof
        T=[clean(t['q']) for t in h['trim'] if t['n']>4 and t['z']>=p['z'] and (t.get('on') or B.under(np.array(t['q'],float),t['z']))==p['id']]
        if T: 
            g=unary_union([clean(p['p'])]+T).buffer(26,join_style='mitre').buffer(-26,join_style='mitre').difference(clean(p['p']).buffer(.3)); g=g.intersection(sbox(0,0,W,max(q[1] for t in T for q in t.exterior.coords)))
            slabmesh(O,g,lambda u,v,t_,i=p['id']:B.P(i,u,v,.05+t_),.014,lambda u,v:(u/90,v/90),(.86,.84,.8,1))
    for i,refl in B.mir:   # far roof slopes close the house, so inside is properly dark
        slabmesh(O,B.region(i),lambda u,v,t_,i=i,refl=refl:refl(B.P(i,u,v,-.03+t_)),.014,lambda u,v:(u/90,v/90),(.9,.88,.84,1))
    for a,l,r_,N,ln in B.gab:
        for e in(l,r_): O.face([a+N*.1,e+N*.1,e+N*ln,a+N*ln],[(0,0),(2.5,0),(2.5,3),(0,3)],(.9,.88,.84,1))
    def rect(a,b,z0,z1): O.face([(*a,z0),(*b,z0),(*b,z1),(*a,z1)],[(0,0),(3,0),(3,2),(0,2)],(.9,.88,.84,1))
    for a,b in [e for e in B.back if tuple(e[0]) not in h.get('noosb',[])]: rect(a,b,0,h.get('back_h',h.get('storey',2.72)+(.2 if h.get('up') else 1.1)))
    for x0_,x1_,y0_,y1_ in h.get('up',[]):
        for a,b in(((x0_,y1_),(x1_,y1_)),((x0_,y0_+1.2),(x0_,y1_)),((x1_,y0_+1.2),(x1_,y1_))): rect(a,b,h.get('storey',2.72)+.2,h.get('storey',2.72)+.3+h.get('up_h',2.3))
    put(bpy,s,'osb',O,material(bpy,'osb','mat_osb.webp',rough=.8,bump=.003))
    if '3' in stages: shot(3)
    if '4' not in stages: return B
    # ---- siding and stone
    Sd=Mesh(); base=max((p['col'] for p in D['planes'] if p['col']),key=sum); wc=h.get('paint') or SR([min(238,c*1.17) for c in base]); G=lambda u,v:(u/300,v/300); cedar=h.get('cedar')
    for k,p in enumerate(h['walls']):
        i=p['id']; reg=B.region(i); st=p.get('stone'); xs=[q[0] for q in p['p']]; X0,X1=min(xs),max(xs); Y0=min(q[1] for q in p['p']); Y1=max(q[1] for q in p['p'])
        if st: reg=reg.intersection(Polygon([(X0-5,Y0-5),(X1+5,Y0-5),(X1+5,st[1]),(X0-5,st[0])]))
        t=1; on=lambda u,v,o_,i=i:B.P(i,u,v,-.024+o_)
        if p.get('lap'):
            y=st[0] if st else Y1+2; LW=2.6*D['m']; row=0
            while y>Y0:
                g=reg.intersection(sbox(X0-2,y-9,X1+2,y)); x=X0-(row%4)*LW*.27
                while x<X1:
                    c=r3.uniform(.93,1.03) if not cedar else r3.uniform(.72,1.12); slabmesh(Sd,g.intersection(sbox(x+.25,y-9,x+LW-.25,y+1)),lambda u,v,o_,y=y:on(u,v,o_*(.25+1.0*np.clip((v-y+9)/9,0,1))),.022,lambda u,v,x=x,row=row:((u-x)/150+row*.37,(row*5%14+.1+.8*np.clip((v-y+9)/9,0,1))/14) if cedar else (u/300,v/300),(c,c,c,1)); x+=LW
                y-=9; row+=1
        else:
            bd=p.get('board',18); x=[q for q in D['planes'] if q['id']==i][0]['x0']; edges=[]
            slabmesh(Sd,reg,on,.012,G,(1,1,1,1))
            while x<X1+bd:
                slabmesh(Sd,reg.intersection(sbox(x-1.9,Y0-2,x+1.9,Y1+2)),lambda u,v,o_:on(u,v,.011+o_),.021,G,(1.02,1.02,1.02,1)); x+=bd
    if cedar: put(bpy,s,'siding',Sd,material(bpy,'sid','mat_wood.webp',rough=.6,bump=.002)); 
    else: put(bpy,s,'siding',Sd,material(bpy,'sid',color=wc,rough=.55,noise=(60,.0012),spec=.35))
    if cedar:
        t=bpy.data.materials['sid'].node_tree; x=t.nodes.new('ShaderNodeMixRGB'); x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[2].default_value=(*cedar,1); b=t.nodes['Principled BSDF'].inputs['Base Color']; l=b.links[0].from_socket; t.links.new(l,x.inputs[1]); t.links.new(x.outputs[0],b)
    St=Mesh(); Mo=Mesh(); ph=cv2.imread(OUT+f'img/{name}_done.webp')[...,::-1]; q=D['stone']; tint=cv2.resize(ph[q[1]:q[3],q[0]:q[2]],(12,12),interpolation=cv2.INTER_AREA).reshape(-1,3).astype(float); me=tint.mean(0); tint=me+(tint-me)*h.get('stone_var',1.2); field=h.get('field'); r4=random.Random(8); lift=h.get('stone_lift',1.25)
    for fr_ in D['frag']:
        if fr_[14]!=2: continue
        i=ids[fr_[8]]; X=[fr_[0],fr_[2],fr_[4],fr_[6]];Y=[fr_[1],fr_[3],fr_[5],fr_[7]]; a,b,c,d=min(X),min(Y),max(X),max(Y); w_,h_=c-a,d-b; gp=1.0 if field else .6; cor=min(w_,h_)*(.3 if field else .14); J=lambda k:r4.uniform(0,k); a+=gp;b+=gp;c-=gp;d-=gp
        pts=[(a+cor*(.4+J(1)),b+J(cor*.35)),((a+c)/2,b+J(cor*.3)),(c-cor*(.4+J(1)),b+J(cor*.35)),(c-J(cor*.35),b+cor*(.4+J(1))),(c-J(cor*.3),(b+d)/2),(c-J(cor*.35),d-cor*(.4+J(1))),(c-cor*(.4+J(1)),d-J(cor*.35)),((a+c)/2,d-J(cor*.3)),(a+cor*(.4+J(1)),d-J(cor*.35)),(a+J(cor*.35),d-cor*(.4+J(1))),(a+J(cor*.3),(b+d)/2),(a+J(cor*.35),b+cor*(.4+J(1)))]
        g=clean(pts).intersection(B.region(i))
        if g.is_empty or g.geom_type!='Polygon' or g.area<12: continue
        pts=list(g.exterior.coords)[:-1]; pts=pts if not g.exterior.is_ccw else pts[::-1]; cc=np.mean(pts,0); col=SR(np.clip(tint[r4.randrange(len(tint))]*lift*r4.uniform(.88,1.12),20,250)); col=(*col,1); hh=r4.uniform(.035,.07) if field else r4.uniform(.022,.05); n=len(pts); P_=lambda q,o_:B.P(i,q[0],q[1],-.01+o_)
        inn=[cc+(np.array(p_)-cc)*r4.uniform(.72,.86) for p_ in pts]; oh=[hh*r4.uniform(.8,1.2) for _ in pts]; mid=P_(cc+np.array([J(w_*.2)-w_*.1,J(h_*.2)-h_*.1]),hh*r4.uniform(.9,1.35))
        for k_ in range(n):
            j=(k_+1)%n; St.face([P_(pts[j],0),P_(pts[j],hh*.55),P_(pts[k_],hh*.55),P_(pts[k_],0)][::1],[(0,0)]*4,col); St.face([P_(pts[j],hh*.55),P_(inn[j],oh[j]),P_(inn[k_],oh[k_]),P_(pts[k_],hh*.55)],[(0,0)]*4,col); St.face([P_(inn[j],oh[j]),mid,P_(inn[k_],oh[k_])],[(0,0)]*3,col)
    for p in h['walls']:
        if p.get('stone'):
            i=p['id']; st=p['stone']; xs=[q[0] for q in p['p']]; a,b=min(xs)-5,max(xs)+5; slabmesh(Mo,B.region(i).intersection(Polygon([(a,st[0]),(b,st[1]),(b,H),(a,H)])),lambda u,v,o_,i=i:B.P(i,u,v,-.02+o_),.02,G,(1,1,1,1))
    if St.f: put(bpy,s,'stone',St,material(bpy,'stone',color=(1,1,1),rough=.9,noise=(14,.03),spec=.2,ngain=.3)); put(bpy,s,'mortar',Mo,material(bpy,'mortar',color=SR(h.get('mortar',(178,170,158))),rough=1,noise=(60,.006),colv=False))
    shot(4); return B
def export(name,B=None):
    """stage pictures for the site, plus a map saying which piece owns every changed pixel"""
    B=B or Build(name)
    if not hasattr(B,'L'): B.lumber()
    D=B.D; im=[cv2.imread(WORK+f'/{name}_R{k}.png') for k in range(5)]; S=im[0].shape[1]/W; hh,ww=im[0].shape[:2]
    # the order a crew works in: inside walls, ground floor walls left to right, floor joists and upper walls, trusses, then edge boards
    L=B.L; zw=B.h.get('storey',2.72); G={}
    fas=set(map(id,B.fascia)); 
    for l in L:
        p=B.src.get(l['g']); zm=max(l['A'][2],l['B'][2]); c='f' if id(l) in fas else 'j' if l['g']=='jo' else ('u' if zm>zw+.4 else 'i') if l['g']=='in' else 'r' if 'n' in p or l['far'] else 'w' if p['lv']==1 or min(q[1] for q in p['p'])<0 else 'v'
        G.setdefault((c,l['g']),[]).append(l)
    span=dict(i=(0,.14,.10),w=(.08,.44,.20),j=(.36,.46,.10),u=(.40,.52,.12),v=(.44,.62,.14),r=(.54,.92,.20),f=(.86,1,.08))
    for c,(a,b,w) in span.items():
        ks=sorted((k for k in G if k[0]==c),key=lambda k:np.mean([B.p2((l['A']+l['B'])/2)[0] for l in G[k]]))
        for i,k in enumerate(ks):
            t0=a+(b-w-a)*(i/max(1,len(ks)-1)); T=[l['t'] for l in G[k]]; lo,hi=min(T),max(T)
            for l in G[k]: l['t']=t0+w*(l['t']-lo)/max(1e-6,hi-lo)
    order=sorted(range(len(L)),key=lambda i:L[i]['t']); L=[L[i] for i in order]; D['lum']=[]; hull=[]; R1=lambda v:round(float(v),1)
    for l in L:
        N=l['N']/np.linalg.norm(l['N']); U=l['B']-l['A']; U=U/np.linalg.norm(U); V=np.cross(N,U); V/=np.linalg.norm(V); N=np.cross(U,V); m=(l['A']+l['B'])/2; a,b=B.p2(l['A']),B.p2(l['B']); d=np.array(B.p2(m+N*l['dep']))-np.array(B.p2(m)); e1=np.array(B.p2(m+V*l['w']))-np.array(B.p2(m)); e2=(np.array(b)-np.array(a))/max(1e-6,math.dist(a,b)); wp=abs(e1[0]*e2[1]-e1[1]*e2[0])
        D['lum'].append([R1(a[0]),R1(a[1]),R1(b[0]),R1(b[1]),R1(max(1.6,wp)),0,round(float(np.clip(l['t'],0,1)),3),B.rnd.randrange(14),l['far'],R1(d[0]),R1(d[1])])
        c=[B.p2(E+V*x+N*z) for E in(l['A'],l['B']) for x in(-l['w']/2,l['w']/2) for z in(0,l['dep'])]; hull.append((float(np.linalg.norm(m)),cv2.convexHull(np.float32(c)*S).astype(np.int32)))
    lab=[None]*5; cell=lambda q:np.round(np.float32([q[0:2],q[2:4],q[4:6],q[6:8]])*S).astype(np.int32)
    lab[1]=[cell(q) for q in D['slab']]; lab[2]=None; lab[3]=[cell(q) for q in D['pan']]; lab[4]=[cell(q) if q[14]<3 else None for q in D['frag']]; D['cells']={}; az,el=[math.radians(v) for v in(B.h.get('light',{}).get('az',-62),B.h.get('light',{}).get('el',27))]; D['sun']=[round(math.sin(az)*math.cos(el),3),round(-math.sin(el),3),round(math.cos(az)*math.cos(el),3)]; D['stage']=S; foot=np.round(np.float32(D['foot']).reshape(-1,2)*S).astype(np.int32); ids=[p['id'] for p in D['planes']]
    vis=np.zeros((hh,ww),np.int32)-1   # which wall is in front at every pixel
    for k in sorted(range(len(ids)),key=lambda k:D['planes'][k]['z']): cv2.fillPoly(vis,[np.round(np.float32(D['planes'][k]['p']).reshape(-1,2)*S).astype(np.int32)],k)
    for k in(1,2,3,4):
        m=np.zeros((hh,ww),np.int32)
        if k==2:
            for i in sorted(range(len(hull)),key=lambda i:-hull[i][0]): cv2.fillConvexPoly(m,hull[i][1],i+1)
        else:
            src={3:D['pan'],4:D['frag']}.get(k)
            for i,q in enumerate(lab[k]):
                if q is None: continue
                t=np.zeros((hh,ww),np.uint8); cv2.fillPoly(t,[q],1)
                if src: t[vis!=src[i][8]]=0
                m[t>0]=i+1
        ch=cv2.GaussianBlur(np.abs(im[k].astype(np.float32)-im[k-1]).max(2),(0,0),1.2)>2.2; ch=cv2.dilate(ch.astype(np.uint8),np.ones((5,5),np.uint8))>0; ch|=m>0
        n,ll=cv2.distanceTransformWithLabels((m==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(ll.max()+1,np.int32); lut[ll[m>0]]=m[m>0]; far=ch&(m==0)&(n>4.5); m=np.where(ch&(m==0),lut[ll],m); m[~ch]=0; m[far]=65535   # 65535: shade away from any piece, it deepens slowly over the stage
        ys,xs=np.where(ch); bx=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1]; cnt=len(hull) if k==2 else len(lab[k]); C=[0]*cnt
        for i in np.unique(m):
            if 0<i<65535: 
                yy,xx=np.where(m==i); C[i-1]=[int(xx.min()),int(yy.min()),int(xx.max())+1,int(yy.max())+1]
        D['cells'][str(k)]=dict(box=bx,c=C); x0,y0,x1,y1=bx; t=m[y0:y1,x0:x1]; cv2.imwrite(OUT+f'img/{name}_m{k}.png',np.dstack([np.zeros_like(t),t>>8,t&255]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9]); cv2.imwrite(OUT+f'img/{name}_s{k}.webp',im[k][y0:y1,x0:x1],[cv2.IMWRITE_WEBP_QUALITY,88])
        print(k,bx,'pieces',sum(1 for c in C if c),'KB',os.path.getsize(OUT+f'img/{name}_m{k}.png')//1024,os.path.getsize(OUT+f'img/{name}_s{k}.webp')//1024,'bbox Mpx',round(sum((c[2]-c[0])*(c[3]-c[1]) for c in C if c)/1e6,1))
    cv2.imwrite(OUT+f'img/{name}_lot.webp',im[0],[cv2.IMWRITE_WEBP_QUALITY,90]); json.dump(D,open(OUT+f'data/{name}.json','w'),separators=(',',':')); print(name,'exported',os.path.getsize(OUT+f'data/{name}.json')//1024,'KB data')
if __name__=='__main__' and len(sys.argv)>2 and sys.argv[2]=='export': export(sys.argv[1])
elif __name__=='__main__': run(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else '01234',int(sys.argv[3]) if len(sys.argv)>3 else 1672,int(sys.argv[4]) if len(sys.argv)>4 else 110)
