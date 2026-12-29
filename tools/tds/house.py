"""Photoreal house scene for the T&D's Elite demo. Blender (bpy) + numpy, with free CC0 photo scans for the brick, siding, leaves and sky (see scans.py).
Front of the house faces -Y, metres, ground z=0. Camera path and output: tools/tds/render.py"""
import bpy, math, os, sys, numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import scans
from mathutils import Vector
R=np.random.default_rng(7)
FL=.45; WT=3.05; EZ=3.17; SO=3.0            # floor, wall top, eave, soffit
X0,X1,Y0,Y1=-9.,6.,0.,8.6; WX0,WY0=1.,-1.6  # main body, front wing x 1..6 y -1.6..0
PM,PW=.62,.72                                # roof pitches
# hero windows: origin (left edge seen from outside), direction, outward normal, width, z0, z1, panes
WIN=dict(
 w1=dict(o=(2.42,WY0),u=(1,0),n=(0,-1),w=2.16,z0=1.22,z1=2.78,panes=2),
 w2=dict(o=(X1,2.1),u=(0,1),n=(1,0),w=2.3,z0=1.25,z1=2.75,panes=1),
 w3=dict(o=(4.6,Y1),u=(-1,0),n=(0,1),w=2.5,z0=.50,z1=2.72,panes=2))
OTHER=[dict(o=(-7.6,Y0),u=(1,0),n=(0,-1),w=2.3,z0=1.2,z1=2.72,panes=3,bar=.72),
       dict(o=(X1,6.0),u=(0,1),n=(1,0),w=1.3,z0=1.25,z1=2.72,panes=2,bar=.72),
       dict(o=(-.4,Y1),u=(-1,0),n=(0,1),w=1.9,z0=1.25,z1=2.72,panes=2,bar=.72),
       dict(o=(-4.6,Y1),u=(-1,0),n=(0,1),w=1.9,z0=1.25,z1=2.72,panes=2,bar=.72)]
DOOR=dict(o=(-1.75,Y0),u=(1,0),n=(0,-1),w=1.1,z0=FL,z1=2.6)

# ---------- materials ----------
def nt(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); return m,n
def N(n,t,**k):
    x=n.nodes.new('ShaderNode'+t)
    for a,b in k.items():
        if a.startswith('i_'): x.inputs[int(a[2:]) if a[2:].isdigit() else a[2:].replace('_',' ')].default_value=b
        else: setattr(x,a,b)
    return x
def principled(name,col,rough=.6,spec=.4,metal=0,bump=None,vary=0,noisec=0,ncs=6,attr=False,coat=0):
    """bump=(scale xyz, strength, distance)"""
    m,n=nt(name); L=n.links.new; o=N(n,'OutputMaterial'); p=N(n,'BsdfPrincipled'); L(p.outputs[0],o.inputs[0])
    p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Specular IOR Level'].default_value=spec
    if coat: p.inputs['Coat Weight'].default_value=coat
    rgb=N(n,'RGB'); rgb.outputs[0].default_value=(*col,1); c=rgb.outputs[0]
    if attr:
        a=N(n,'Attribute',attribute_name='tint'); mx=N(n,'Mix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=1; L(c,mx.inputs[6]); L(a.outputs['Color'],mx.inputs[7]); c=mx.outputs[2]
    tc=N(n,'TexCoord')
    if noisec:
        nz=N(n,'TexNoise'); nz.inputs['Scale'].default_value=ncs; nz.inputs['Detail'].default_value=6; L(tc.outputs['Object'],nz.inputs['Vector'])
        r=N(n,'ValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=(1-noisec,)*3+(1,); r.color_ramp.elements[1].color=(1+noisec*.5,)*3+(1,); L(nz.outputs[0],r.inputs[0])
        mx=N(n,'Mix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=1; L(c,mx.inputs[6]); L(r.outputs[0],mx.inputs[7]); c=mx.outputs[2]
    L(c,p.inputs['Base Color'])
    if bump:
        uv=N(n,'Mapping'); uv.inputs['Scale'].default_value=bump[0]; L(tc.outputs[bump[3] if len(bump)>3 else 'Object'],uv.inputs[0]); nz=N(n,'TexNoise'); nz.inputs['Scale'].default_value=1; nz.inputs['Detail'].default_value=8; L(uv.outputs[0],nz.inputs['Vector'])
        b=N(n,'Bump'); b.inputs['Strength'].default_value=bump[1]; b.inputs['Distance'].default_value=bump[2]; L(nz.outputs[0],b.inputs['Height']); L(b.outputs[0],p.inputs['Normal'])
    return m
def leafmat(name,cols,trans=.45,rough=.42,spec=.35):
    m,n=nt(name); L=n.links.new; o=N(n,'OutputMaterial'); a=N(n,'Attribute',attribute_name='tint'); sp=N(n,'SeparateColor'); L(a.outputs['Color'],sp.inputs[0])
    r=N(n,'ValToRGB'); e=r.color_ramp.elements; e[0].position=0; e[1].position=1; e[0].color=(*cols[0],1); e[1].color=(*cols[-1],1)
    for i,c in enumerate(cols[1:-1]): q=e.new((i+1)/(len(cols)-1)); q.color=(*c,1)
    oi=N(n,'ObjectInfo'); ad=N(n,'Math',operation='MULTIPLY_ADD'); ad.inputs[1].default_value=.22; L(oi.outputs['Random'],ad.inputs[0]); s2=N(n,'Math',operation='SUBTRACT'); s2.inputs[1].default_value=.11; L(sp.outputs[0],s2.inputs[0]); L(s2.outputs[0],ad.inputs[2]); L(ad.outputs[0],r.inputs[0])
    p=N(n,'BsdfPrincipled'); p.inputs['Roughness'].default_value=rough; p.inputs['Specular IOR Level'].default_value=spec; L(r.outputs[0],p.inputs['Base Color'])
    t=N(n,'BsdfTranslucent'); h=N(n,'HueSaturation'); h.inputs['Saturation'].default_value=1.15; h.inputs['Value'].default_value=1.7; h.inputs['Hue'].default_value=.485; L(r.outputs[0],h.inputs['Color']); L(h.outputs[0],t.inputs[0])
    mx=N(n,'MixShader'); mx.inputs[0].default_value=trans; L(p.outputs[0],mx.inputs[1]); L(t.outputs[0],mx.inputs[2]); L(mx.outputs[0],o.inputs[0]); return m

def img(n,f,data=False,ext='REPEAT'):
    t=N(n,'TexImage'); t.image=bpy.data.images.load(f,check_existing=True); t.extension=ext
    if data: t.image.colorspace_settings.name='Non-Color'
    return t
def scan(name,base,paint=None,keep=1.,mean=.5,tint=True,nrm=1.,rough=(0,1),spec=.35,box=None,gain=1.,dirt=0):
    """material from a photo scan. paint: the scan only adds its light and dark to that colour, by `keep`. box: metres per tile, projected without UVs"""
    m,n=nt(name); L=n.links.new; o=N(n,'OutputMaterial'); p=N(n,'BsdfPrincipled'); L(p.outputs[0],o.inputs[0]); p.inputs['Specular IOR Level'].default_value=spec; T=[]
    for k,d in (('Color',0),('Roughness',1),('NormalGL',1)):
        t=img(n,base+k+'.jpg',bool(d)); T.append(t)
        if box: c=N(n,'TexCoord'); mp=N(n,'Mapping'); mp.inputs['Scale'].default_value=(1/box,)*3; L(c.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],t.inputs[0]); t.projection='BOX'; t.projection_blend=.3
        else: u=N(n,'UVMap',uv_map='uv'); L(u.outputs[0],t.inputs[0])
    c=T[0].outputs[0]
    if paint:
        g=N(n,'RGBToBW'); L(c,g.inputs[0]); q=N(n,'Math',operation='MULTIPLY_ADD'); q.inputs[1].default_value=keep/mean; q.inputs[2].default_value=1-keep; L(g.outputs[0],q.inputs[0]); v=N(n,'VectorMath',operation='SCALE'); v.inputs[0].default_value=paint; L(q.outputs[0],v.inputs['Scale']); c=v.outputs[0]
    elif gain!=1: v=N(n,'VectorMath',operation='SCALE'); L(c,v.inputs[0]); v.inputs['Scale'].default_value=gain; c=v.outputs[0]
    if tint: a=N(n,'Attribute',attribute_name='tint'); x=N(n,'Mix',data_type='RGBA',blend_type='MULTIPLY'); x.inputs[0].default_value=1; L(c,x.inputs[6]); L(a.outputs['Color'],x.inputs[7]); c=x.outputs[2]
    if dirt:
        tc=N(n,'TexCoord'); z=N(n,'TexNoise'); z.inputs['Scale'].default_value=.9; z.inputs['Detail'].default_value=7; mp=N(n,'Mapping'); mp.inputs['Scale'].default_value=(1,1,.35); L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],z.inputs['Vector']); rr=N(n,'MapRange'); rr.inputs[1].default_value=.3; rr.inputs[2].default_value=.75; rr.inputs[3].default_value=1+dirt*.4; rr.inputs[4].default_value=1-dirt; L(z.outputs[0],rr.inputs[0]); v=N(n,'VectorMath',operation='SCALE'); L(c,v.inputs[0]); L(rr.outputs[0],v.inputs['Scale']); c=v.outputs[0]
    L(c,p.inputs['Base Color']); q=N(n,'MapRange'); q.inputs[3].default_value,q.inputs[4].default_value=rough; L(T[1].outputs[0],q.inputs[0]); L(q.outputs[0],p.inputs['Roughness'])
    nm=N(n,'NormalMap'); nm.inputs['Strength'].default_value=nrm; L(T[2].outputs[0],nm.inputs['Color'])
    if not box: nm.uv_map='uv'; L(nm.outputs[0],p.inputs['Normal'])
    else: b=N(n,'Bump'); g=N(n,'RGBToBW'); L(T[0].outputs[0],g.inputs[0]); L(g.outputs[0],b.inputs['Height']); b.inputs['Strength'].default_value=nrm; b.inputs['Distance'].default_value=.004; L(b.outputs[0],p.inputs['Normal'])
    return m
def leafscan(name,base,gain=(1,1,1),trans=.35,rough=.42,spec=.4,vary=.45,sat=1.):
    """leaf photo, brighter or darker by plant and by leaf (tint), with light coming through"""
    m,n=nt(name); L=n.links.new; o=N(n,'OutputMaterial'); u=N(n,'UVMap',uv_map='uv'); t=img(n,base+'Color.jpg'); L(u.outputs[0],t.inputs[0]); a=N(n,'Attribute',attribute_name='tint'); sp=N(n,'SeparateColor'); L(a.outputs['Color'],sp.inputs[0]); oi=N(n,'ObjectInfo')
    k=N(n,'Math',operation='MULTIPLY_ADD'); k.inputs[1].default_value=vary*2; k.inputs[2].default_value=1-vary; L(sp.outputs[0],k.inputs[0]); k2=N(n,'Math',operation='MULTIPLY_ADD'); k2.inputs[1].default_value=.22; k2.inputs[2].default_value=.89; L(oi.outputs['Random'],k2.inputs[0]); k3=N(n,'Math',operation='MULTIPLY'); L(k.outputs[0],k3.inputs[0]); L(k2.outputs[0],k3.inputs[1])
    g=N(n,'VectorMath',operation='MULTIPLY'); g.inputs[1].default_value=gain; L(t.outputs[0],g.inputs[0]); v=N(n,'VectorMath',operation='SCALE'); L(g.outputs[0],v.inputs[0]); L(k3.outputs[0],v.inputs['Scale']); hs=N(n,'HueSaturation'); hs.inputs['Saturation'].default_value=sat; L(v.outputs[0],hs.inputs['Color'])
    p=N(n,'BsdfPrincipled'); p.inputs['Roughness'].default_value=rough; p.inputs['Specular IOR Level'].default_value=spec; L(hs.outputs[0],p.inputs['Base Color']); q=N(n,'BsdfTranslucent'); h=N(n,'HueSaturation'); h.inputs['Value'].default_value=1.5; h.inputs['Saturation'].default_value=1.12; h.inputs['Hue'].default_value=.488; L(hs.outputs[0],h.inputs['Color']); L(h.outputs[0],q.inputs[0]); x=N(n,'MixShader'); x.inputs[0].default_value=trans; L(p.outputs[0],x.inputs[1]); L(q.outputs[0],x.inputs[2]); L(x.outputs[0],o.inputs[0]); return m

# ---------- mesh helpers ----------
def mk(name,V,F,mat,uv=None,tint=None,smooth=False,link=True,mats=None,mi=None):
    """F: (n,3|4) array or list of arrays. tint: per vertex rgb."""
    me=bpy.data.meshes.new(name); V=np.asarray(V,np.float32).reshape(-1,3); Fs=[np.asarray(f,np.int32) for f in (F if isinstance(F,list) else [F])]
    lp=np.concatenate([f.ravel() for f in Fs]); tot=np.concatenate([np.full(len(f),f.shape[1],np.int32) for f in Fs]); st=np.concatenate([[0],np.cumsum(tot)[:-1]]).astype(np.int32)
    me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(len(lp)); me.loops.foreach_set('vertex_index',lp); me.polygons.add(len(tot)); me.polygons.foreach_set('loop_start',st)
    if uv is not None: l=me.uv_layers.new(name='uv'); l.data.foreach_set('uv',np.asarray(uv,np.float32)[lp].ravel())
    if tint is not None:
        t=np.ones((len(V),4),np.float32); tt=np.asarray(tint,np.float32); t[:,:3]=tt if tt.ndim==2 else tt[:,None]; a=me.color_attributes.new('tint','FLOAT_COLOR','POINT'); a.data.foreach_set('color',t.ravel())
    for m in (mats or [mat]): me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index',np.asarray(mi,np.int32))
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(tot),bool))
    me.update(); me.validate(); o=bpy.data.objects.new(name,me)
    if link: bpy.context.scene.collection.objects.link(o)
    return o
class Quads:
    def __init__(s): s.v=[];s.uv=[];s.t=[]
    def q(s,a,b,c,d,uv=None,t=1.):
        s.v+=[a,b,c,d]; s.uv+=uv or [(0,0),(1,0),(1,1),(0,1)]; s.t+=[(t,t,t) if np.isscalar(t) else tuple(t)]*4
    def box(s,o,ax,ay,az,t=1.):
        o,ax,ay,az=[np.asarray(k,float) for k in (o,ax,ay,az)]; P=lambda i,j,k:tuple(o+ax*i+ay*j+az*k); X,Y,Z=[np.linalg.norm(k) for k in (ax,ay,az)]
        for a,b,c,d,p,r in ((P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1),X,Z),(P(1,1,0),P(0,1,0),P(0,1,1),P(1,1,1),X,Z),(P(0,1,0),P(0,0,0),P(0,0,1),P(0,1,1),Y,Z),(P(1,0,0),P(1,1,0),P(1,1,1),P(1,0,1),Y,Z),(P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1),X,Y),(P(0,1,0),P(1,1,0),P(1,0,0),P(0,0,0),X,Y)): s.q(a,b,c,d,[(0,0),(p,0),(p,r),(0,r)],t)
    def make(s,name,mat,bev=0,smooth=False):
        n=len(s.v)
        if not n: return
        o=mk(name,s.v,np.arange(n).reshape(-1,4),mat,s.uv,np.array(s.t))
        if bev:
            w=o.modifiers.new('w','WELD'); w.merge_threshold=.0004; b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2; b.limit_method='ANGLE'
        return o
class Wall:
    def __init__(s,o,u,n,L,z0,z1,op=(),lim=None): s.o=np.array([*o,0.]);s.u=np.array([*u,0.]);s.n=np.array([*n,0.]);s.L=L;s.z0=z0;s.z1=z1;s.op=list(op);s.lim=lim or (lambda z:(0,L))
    def P(s,u,z,d=0): return s.o+s.u*u+s.n*d+np.array([0,0,z])
    def spans(s,za,zb):
        zm=(za+zb)/2; a,b=s.lim(zm); sp=[(max(0,a),min(s.L,b))] if b>a else []
        for (p,q,r,t) in s.op:
            if t<=za+1e-6 or r>=zb-1e-6: continue
            sp=[k for (c,d) in sp for k in ((c,min(d,p)),(max(c,q),d)) if k[1]-k[0]>.004]
        return sp
    def siding(s,Q,z0,ex=.165):
        z=z0; ROW=((3,87),(94,175),(183,262),(270,347),(355,431),(440,521),(529,608),(616,695))
        while z<s.z1-.01:
            zt=min(z+ex,s.z1); cuts=sorted({z,zt,*[k for o in s.op for k in o[2:] if z<k<zt]})
            for za,zb in zip(cuts[:-1],cuts[1:]):
                da=.0115-.0085*(za-z)/ex; db=.0115-.0085*(zb-z)/ex
                for a,b in s.spans(za,zb):
                    e=[a]
                    while b-e[-1]>3.6: e.append(e[-1]+R.uniform(1.5,3.3))
                    e.append(b)
                    for p,q in zip(e[:-1],e[1:]):
                        t=R.uniform(.93,1.05); p2,q2=p+.0008,q-.0008; ya,yb=ROW[R.integers(8)]; y=lambda k:1-(yb+(ya-yb)*(k-z)/ex)/700; ul=(q-p)/3.75; ou=R.uniform(.004,.968-ul); f=R.random()<.5; ua,ub=(ou+ul,ou) if f else (ou,ou+ul); uv=[(ua,y(za)),(ub,y(za)),(ub,y(zb)),(ua,y(zb))]
                        j=R.normal(0,.0011)
                        ns=max(1,round((q2-p2)/.55)); X=np.linspace(p2,q2,ns+1); Y=np.linspace(uv[0][0],uv[1][0],ns+1); dw=R.normal(0,.0009,ns+1); zw=R.normal(0,.0007,ns+1) if za==z else np.zeros(ns+1); ch=.0028 if za==z else 0
                        for k in range(ns):
                            c=[(X[k],Y[k],dw[k],zw[k]),(X[k+1],Y[k+1],dw[k+1],zw[k+1])]; f=lambda i,zz,d,w=1:tuple(s.P(c[i][0],zz+c[i][3]*w,d+c[i][2]*w+j)); ga,gb=uv[0][1],uv[2][1]
                            Q.q(f(0,za+ch,da),f(1,za+ch,da),f(1,zb,db,0),f(0,zb,db,0),[(c[0][1],ga),(c[1][1],ga),(c[1][1],gb),(c[0][1],gb)],t)
                            if ch: Q.q(f(0,za,da-.0026),f(1,za,da-.0026),f(1,za+ch,da),f(0,za+ch,da),[(c[0][1],ga)]*2+[(c[1][1],ga)]*2,t); Q.q(f(0,za,-.002),f(1,za,-.002),f(1,za,da-.0026),f(0,za,da-.0026),[(c[0][1],ga)]*2+[(c[1][1],ga)]*2,t*.8)
            z+=ex
    def back(s,Q,d=0,z0=0):
        zs=sorted({z0,s.z1,*[k for o in s.op for k in o[2:] if z0<k<s.z1],*([z0+i*(s.z1-z0)/40 for i in range(41)] if s.lim(s.z1)!=s.lim(s.z0) else [])})
        for za,zb in zip(zs[:-1],zs[1:]):
            for a,b in s.spans(za,zb): Q.q(tuple(s.P(a,za,d)),tuple(s.P(b,za,d)),tuple(s.P(b,zb,d)),tuple(s.P(a,zb,d)))
    def brick(s,S,z0,n,h=.0692,out=(1,1)):
        """running bond. every other course starts and ends the other way round, so bricks turn the corners. out: is that end an outside corner"""
        N0=max(1,round(s.L/.2035-.5)); mod=s.L/(N0+.5); F=S.F
        for k in range(n):
            z=z0+k*h; e=[0.]+([mod*(i+1) for i in range(N0)] if k%2==0 else [mod*(i+.5) for i in range(N0)])+[s.L]
            for p,q in zip(e[:-1],e[1:]):
                for a,b in s.spans(z+.004,z+h-.004):
                    u0,u1=max(p,a),min(q,b)
                    if u1-u0<.035: continue
                    kl=u0>p+.002 or (p<.001 and out[0]); kr=u1<q-.002 or (q>s.L-.001 and out[1]); S.add(s,u0+(0 if kl and u0>p+.002 else -F if kl else .0035),u1-(0 if kr and u1<q-.002 else -F if kr else .0035),z+.0035,z+h-.0035,kl,kr,(q-p)<mod*.7)
class Stones:
    """bricks cut out of a photo scan: its colour, its broken edges and its depth"""
    F=.017
    def __init__(s): s.v=[];s.f=[];s.t=[];s.uv=[];s.n=0; s.b=scans.bricks()
    def add(s,W,a,b,z,zt,kl,kr,short):
        B=s.b; box=B['short' if short or b-a<.13 else 'long']; x,y,w,h=box[R.integers(len(box))]; nx=max(9,int((b-a)/.0072)); nz=10; U,V=np.meshgrid(np.linspace(0,1,nx),np.linspace(0,1,nz)); fu,fv=R.random()<.5,R.random()<.5
        su=(.075 if kl else 0)+U*(1-(.075 if kl else 0)-(.075 if kr else 0)); su=1-su if fu else su; sv=V if fv else 1-V; px=x+su*(w-1); py=y+sv*(h-1); ix=np.clip(px.astype(int),0,B['W']-1); iy=np.clip(py.astype(int),0,B['H']-1); m=B['mask'][iy,ix]; d=B['disp'][iy,ix]; d=d-np.median(d)
        if kl: m[:,0]=np.maximum(m[:,0],m[:,1])
        if kr: m[:,-1]=np.maximum(m[:,-1],m[:,-2])
        m=np.clip(m*2.6-.35,0,1); dep=-.004+m*(s.F+.004+np.clip(d*.030,-.006,.004)+R.normal(0,.0009)); cz=(z+zt)/2; tilt=R.normal(0,.0018)
        p=W.o+W.u*(a+U*(b-a))[...,None]+W.n*dep[...,None]+np.array([0,0,1.])*(z+V*(zt-z)+(U-.5)*tilt+R.normal(0,.0006))[...,None]
        i=np.arange(nx*nz).reshape(nz,nx); s.v.append(p.reshape(-1,3)); s.f.append(np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)+s.n); s.uv.append(np.stack([px/B['W'],1-py/B['H']],-1).reshape(-1,2)); v=R.uniform(.72,1.22); s.t.append(np.tile(np.array([v*R.uniform(.96,1.05),v,v*R.uniform(.95,1.08)]),(nx*nz,1))); s.n+=nx*nz
    def make(s,mat): return mk('brick',np.concatenate(s.v),np.concatenate(s.f),mat,uv=np.concatenate(s.uv),tint=np.concatenate(s.t),smooth=True)

# ---------- plants ----------
def frames(D,roll):
    """orthonormal frames from directions D (n,3): returns side, up"""
    D=D/np.linalg.norm(D,axis=1,keepdims=True); a=np.where(np.abs(D[:,2:3])>.95,np.array([[1.,0,0]]),np.array([[0,0,1.]])); s=np.cross(D,a); s/=np.linalg.norm(s,axis=1,keepdims=True); u=np.cross(s,D); c,sn=np.cos(roll)[:,None],np.sin(roll)[:,None]; return D,s*c+u*sn,u*c-s*sn
def leaves(P,D,ln,wd,roll,fold=.25,curl=.15,prof=((.0,.0),(.35,1.),(.72,.72),(1.,.0)),tint=None):
    """folded leaves: centre line of 4 points, 2 rows of edge points. returns V,F,tint"""
    n=len(P); D,S,U=frames(D,roll); ln=np.broadcast_to(ln,n)[:,None]; wd=np.broadcast_to(wd,n)[:,None]; t=[k[0] for k in prof]; w=[k[1] for k in prof]
    c=[P+D*ln*k-U*ln*curl*k*k for k in t]; v=[c[0]]; 
    for k in (1,2): v+=[c[k]-S*wd*w[k]/2+U*wd*fold*w[k]/2,c[k],c[k]+S*wd*w[k]/2+U*wd*fold*w[k]/2]
    v.append(c[3]); V=np.stack(v,1).reshape(-1,3); b=np.arange(n)[:,None]*8
    F4=np.concatenate([b+np.array([[1,2,5,4]]),b+np.array([[2,3,6,5]])]); F3=np.concatenate([b+np.array([[0,2,1]]),b+np.array([[0,3,2]]),b+np.array([[4,5,7]]),b+np.array([[5,6,7]])])
    tt=np.repeat(R.random(n) if tint is None else tint,8); return V,[F4,F3],np.stack([tt]*3,1)
def join(parts):
    V=[];F4=[];F3=[];T=[];k=0
    for v,f,t in parts: V.append(v);T.append(t);F4.append(f[0]+k); (F3.append(f[1]+k) if len(f)>1 else None); k+=len(v)
    F=[np.concatenate(F4)]+([np.concatenate(F3)] if F3 else []); return np.concatenate(V),F,np.concatenate(T)
def tube(pts,rad,ns=6,t=.5):
    pts=np.asarray(pts,float); n=len(pts); d=np.gradient(pts,axis=0); _,s,u=frames(d+1e-9,np.zeros(n)); a=np.linspace(0,2*np.pi,ns,endpoint=False); V=(pts[:,None]+np.asarray(rad)[:,None,None]*(s[:,None]*np.cos(a)[None,:,None]+u[:,None]*np.sin(a)[None,:,None])).reshape(-1,3); i=np.arange(n*ns).reshape(n,ns); j=np.roll(i,-1,1); return V,[np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4)],np.full((n*ns,3),t)
def sph(n): 
    d=R.normal(size=(n,3)); return d/np.linalg.norm(d,axis=1,keepdims=True)
def lump(d,seed,amp=.12,k=6):
    r=np.random.default_rng(seed); s=np.zeros(len(d))
    for _ in range(k): q=r.normal(size=3); q/=np.linalg.norm(q); s+=r.uniform(-1,1)*np.exp(5*(d@q-1))
    return 1+amp*s
class Leafs:
    """photo leaves cut to their own outline, folded and bent, put anywhere"""
    def __init__(s,name,keep=None,cup=.5,bend=.18,simp=.006):
        from mathutils.geometry import tessellate_polygon as tp
        s.base,L=scans.leafset(name,keep,simp); s.P=[]
        for q,uv in L:
            ax=np.interp(q[:,1],[0,1],[0,0]); c=np.stack([q[:,0],q[:,1],np.abs(q[:,0])*cup-bend*q[:,1]**2],1); T=np.array(tp([[Vector((a,b,0)) for a,b in q]]),np.int32)
            ys=np.linspace(.06,.97,7); hw=[np.ptp(np.concatenate([[0],q[np.abs(q[:,1]-y)<.09][:,0]])) for y in ys]; s.P.append((c,uv,T))
    def put(s,P,D,L,roll,tint):
        D,S,U=frames(D,roll); n=len(P); L=np.broadcast_to(L,n); w=R.integers(len(s.P),size=n); V=[];F=[];UV=[];T=[];k=0
        for i,(c,uv,t) in enumerate(s.P):
            j=np.where(w==i)[0]
            if not len(j): continue
            v=P[j][:,None]+(S[j][:,None]*c[None,:,0:1]+D[j][:,None]*c[None,:,1:2]+U[j][:,None]*c[None,:,2:3])*L[j][:,None,None]; m=len(c); V.append(v.reshape(-1,3)); F.append((t[None]+(np.arange(len(j))*m)[:,None,None]).reshape(-1,3)+k); UV.append(np.tile(uv,(len(j),1))); T.append(np.repeat(tint[j],m)); k+=m*len(j)
        T=np.concatenate(T); return np.concatenate(V),np.concatenate(F),np.concatenate(UV),np.stack([T]*3,1)
def stems(name,wood,tips,seed,rad=.006,base=.05):
    r=np.random.default_rng(seed); pt=[]
    for q in tips: s=np.linspace(0,1,7)[:,None]; b=np.array([*r.normal(0,base,2),-.03]); c=b*(1-s)+q*s+np.array([0,0,.10])*np.sin(s*np.pi)+r.normal(0,.008,(7,3)); pt.append(tube(c,rad*np.linspace(1,.35,7),5,.5))
    V,F,T=join(pt); return mk(name,V,F,wood,tint=T,smooth=True,link=False)
def shrub(name,LS,mat,wood,core,seed,r=.42,h=.8,lobes=6,n=1500,ln=(.044,.078),up=.45,loose=.10,hollow=.72,inside=True):
    """a clipped or loose garden shrub: a cluster of lobes covered in photographed sprigs, with stems and a dark inside"""
    g=np.random.default_rng(seed); C=[(np.array([0,0,h*.50]),np.array([r*.80,r*.80,h*.47]))]
    for i in range(lobes): a=i*2.4+g.uniform(-.5,.5); q=g.uniform(.34,.62); C.append((np.array([math.cos(a)*r*q,math.sin(a)*r*q,h*g.uniform(.34,.68)]),np.array([r*g.uniform(.40,.58),r*g.uniform(.40,.58),h*g.uniform(.26,.38)])))
    P=[];D=[];dp=[]
    while sum(map(len,P))<n:
        i=g.integers(len(C)); c,e=C[i]; d=sph(300); k=1-np.abs(g.normal(0,.09,300))-.35*(g.random(300)**6); q=c+d*e*k[:,None]; ins=np.zeros(300,bool)
        for j,(c2,e2) in enumerate(C):
            if j!=i: ins|=(((q-c2)/e2)**2).sum(1)<hollow
        ok=~ins&(q[:,2]>.015); P.append(q[ok]); D.append(d[ok]/e*e.mean()); dp.append(k[ok])
    P=np.concatenate(P)[:n]; D=np.concatenate(D)[:n]; dp=np.concatenate(dp)[:n]; st=g.random(n)<loose; P[st]+=D[st]*g.uniform(.01,.05,st.sum())[:,None]
    D=D*.85+g.normal(0,.42,(n,3))+np.array([0,0,up]); hz=np.clip(P[:,2]/h,0,1); tint=np.clip(.12+.42*np.clip((dp-.7)/.3,0,1)+.22*hz+g.normal(0,.13,n)+st*.18,0,1); L=g.uniform(*ln,n)*(1+.25*st); P=P-D/np.linalg.norm(D,axis=1,keepdims=True)*L[:,None]*.62
    V,F,UV,T=LS.put(P,D,L,g.uniform(0,6.28,n),tint); V[:,2]=np.maximum(V[:,2],-.01); o=mk(name,V,F,mat,uv=UV,tint=T,smooth=True,link=False); out=[o]
    for i,(c,e) in enumerate(C if inside else []):
        u,v=np.meshgrid(np.linspace(0,2*np.pi,15)[:-1],np.linspace(.02,np.pi-.02,9)); dd=np.stack([np.sin(v)*np.cos(u),np.sin(v)*np.sin(u),np.cos(v)],-1).reshape(-1,3); vv=c+dd*e*.50; vv[:,2]=np.maximum(vv[:,2],.05); q=np.arange(14*9).reshape(9,14); w=np.roll(q,-1,1); out.append(mk(name+f'c{i}',vv,np.stack([q[:-1],q[1:],w[1:],w[:-1]],-1).reshape(-1,4),core,link=False))
    out.append(stems(name+'s',wood,[c+np.array([0,0,-.02]) for c,_ in C for _ in (0,1)],seed)); return out
def boxwood(name,mat,wood,seed,r=.42,h=.44,n=15000):
    d=sph(int(n*1.25)); d=d[d[:,2]>-.55][:n]; rad=lump(d,seed,.10,14)*(1-np.abs(R.normal(0,.055,len(d)))-.22*(R.random(len(d))**5)); stray=R.random(len(d))<.03; rad[stray]*=R.uniform(1.02,1.09,stray.sum())
    P=d*rad[:,None]*np.array([r,r,h]); P[:,2]+=h*.62; P[:,2]=np.maximum(P[:,2],.02); D=d*.8+R.normal(0,.55,d.shape)+np.array([0,0,.45]); depth=np.clip((rad-.75)/.3,0,1); tint=np.clip(.15+.55*depth+R.normal(0,.16,len(d)),0,1)
    parts=[leaves(P,D,R.uniform(.018,.030,len(d)),R.uniform(.011,.017,len(d)),R.uniform(0,6.28,len(d)),tint=tint)]
    V,F,T=join(parts); core=[]; 
    o=mk(name,V,F,mat,tint=T,smooth=True,link=False)
    # dark inner twig mass so light does not pass straight through
    u,v=np.meshgrid(np.linspace(0,2*np.pi,25)[:-1],np.linspace(.02,np.pi*.8,12)); dd=np.stack([np.sin(v)*np.cos(u),np.sin(v)*np.sin(u),np.cos(v)],-1).reshape(-1,3); vv=dd*(lump(dd,seed,.10,14)*.80)[:,None]*np.array([r,r,h]); vv[:,2]+=h*.62; i=np.arange(24*12).reshape(12,24); j=np.roll(i,-1,1); c=mk(name+'c',vv,np.stack([i[:-1],i[1:],j[1:],j[:-1]],-1).reshape(-1,4),wood,tint=np.ones((288,3))*.2,link=False)
    return [o,c]
def hydrangea(name,LS,gm,fm,wood,seed,r=.62,h=.55,nl=950,nf=22,pink=False):
    d=sph(nl*2); d=d[d[:,2]>-.35][:nl]; rad=lump(d,seed,.18,9)*(1-.45*R.random(len(d))**2.2); P=d*rad[:,None]*np.array([r,r,h]); P[:,2]=np.maximum(P[:,2]+h*.6,.04); D=d*np.array([1,1,.35])+R.normal(0,.35,d.shape)+np.array([0,0,-.12]); tint=np.clip(.2+.6*(rad-.6)/.5+R.normal(0,.15,len(d)),0,1)
    V,F,UV,T=LS.put(P,D,R.uniform(.10,.165,len(d)),R.normal(0,.55,len(d)),tint); V[:,2]=np.maximum(V[:,2],-.005); o=mk(name,V,F,gm,uv=UV,tint=T,smooth=True,link=False)
    parts=[]; dd=sph(400); dd=dd[dd[:,2]>-.05]; keep=[]
    for q in dd:
        if all(np.linalg.norm(q-k)>.42 for k in keep): keep.append(q)
        if len(keep)>=nf: break
    for q in keep:
        c=q*lump(q[None],seed,.18,9)*np.array([r,r,h])*1.03+np.array([0,0,h*.62]); fr=R.uniform(.065,.105); e=sph(230); e=e[(e@q)>-.45]; ce=c+e*fr*np.array([1,1,.82])*R.uniform(.9,1.04,(len(e),1)); t=np.clip(R.normal(.55,.2)+R.normal(0,.12,len(e))-.25*(e[:,2]<0),0,1); D0,S,U=frames(e,R.uniform(0,6.28,len(e)))
        for k in range(4):
            a=k*np.pi/2; dr=S*math.cos(a)+U*math.sin(a)+D0*.18; parts.append(leaves(ce,dr,.0135,.0135,np.arctan2(np.ones(len(e)),np.zeros(len(e)))*0+R.normal(0,.3,len(e)),fold=.1,curl=.1,prof=((0,.1),(.4,.9),(.8,.8),(1,0)),tint=t))
    V,F,T=join(parts); f=mk(name+'f',V,F,fm,tint=T,smooth=True,link=False); return [o,f,stems(name+'s',wood,[q*np.array([r*.8,r*.8,h*.7])+np.array([0,0,h*.45]) for q in keep],seed,.005,.07)]
def ornamental(name,gm,pm,seed,n=620,h=1.05):
    parts=[];a=R.uniform(0,6.28,n);k=R.random(n)**.7;b=np.stack([np.cos(a)*.1*k,np.sin(a)*.1*k,np.zeros(n)],1);L=h*R.uniform(.6,1.05,n);lean=R.uniform(.08,.55,n)*(.4+k); T=6; V=[]
    s=np.linspace(0,1,T); out=np.stack([np.cos(a),np.sin(a),np.zeros(n)],1); side=np.stack([-np.sin(a),np.cos(a),np.zeros(n)],1); w=.0045
    pts=b[:,None]+out[:,None]*(lean*L)[:,None,None]*(s**2.1)[None,:,None]+np.array([0,0,1.])*(L[:,None]*(s-.28*lean[:,None]*s**3))[...,None]; wid=(w*(1-s**3)+.0006)[None,:,None]
    V=np.stack([pts-side[:,None]*wid,pts+side[:,None]*wid],2).reshape(-1,3); i=(np.arange(n)[:,None]*T*2+np.arange(T-1)[None]*2).ravel(); F=np.stack([i,i+1,i+3,i+2],-1); o=mk(name,V,F,gm,tint=np.repeat(R.random(n),T*2),smooth=True,link=False)
    m=46; a=R.uniform(0,6.28,m); le=R.uniform(.05,.28,m); H=h*R.uniform(1.15,1.45,m); pp=[]
    for q in range(m):
        s=np.linspace(0,1,7); c=np.stack([np.cos(a[q])*le[q]*H[q]*s**2,np.sin(a[q])*le[q]*H[q]*s**2,H[q]*s],1); pp.append(tube(c,np.full(7,.0015),3,.4)); nn=150; f=R.uniform(.72,1,nn); base=np.stack([np.interp(f,s,c[:,z]) for z in range(3)],1); pp.append(leaves(base,np.array([0,0,1.])+R.normal(0,.35,(nn,3)),.02,.004,R.uniform(0,6,nn),tint=np.full(nn,.6)))
    V,F,T=join(pp); return [o,mk(name+'p',V,F,pm,tint=T,link=False)]
def hosta(name,LS,gm,seed,n=95):
    a=R.uniform(0,6.28,n); k=R.random(n); el=.22+1.0*(1-k); D=np.stack([np.cos(a)*np.cos(el),np.sin(a)*np.cos(el),np.sin(el)],1); P=np.stack([np.cos(a),np.sin(a),0*a],1)*(.03+.16*k)[:,None]+np.array([0,0,1.])*(.02+.10*(1-k))[:,None]; V,F,UV,T=LS.put(P,D,R.uniform(.13,.20,n),R.normal(0,.25,n),np.clip(R.normal(.5,.16,n),0,1)); V[:,2]=np.maximum(V[:,2],.004); return [mk(name,V,F,gm,uv=UV,tint=T,smooth=True,link=False)]
def arbor(name,LS,mat,wood,seed,h=2.3,r=.42,n=3000):
    z=R.random(n)**.85; a=R.uniform(0,6.28,n); prof=np.minimum(1,z*7+.35)*(1-z)**.72*1.05+.03; rr=r*prof*(1+.13*np.sin(a*5+z*9+seed)+.08*np.sin(a*11-z*23))*(1-.18*R.random(n)**3); P=np.stack([np.cos(a)*rr,np.sin(a)*rr,.03+z*h],1); D=np.stack([np.cos(a)*.75,np.sin(a)*.75,np.full(n,.8)],1)+R.normal(0,.25,(n,3)); L=R.uniform(.10,.17,n); P-=D/np.linalg.norm(D,axis=1,keepdims=True)*L[:,None]*.6
    V,F,UV,T=LS.put(P,D,L,R.uniform(0,6.28,n),np.clip(R.normal(.45,.18,n),0,1)); o=mk(name,V,F,mat,uv=UV,tint=T,smooth=True,link=False); s=np.linspace(0,1,14); V,F,T=tube(np.stack([0*s,0*s,.05+s*h],1),r*.70*(np.minimum(1,s*7+.35)*(1-s)**.72*1.05),14,.15); return [o,mk(name+'c',V,F,wood,tint=T,link=False)]
LEAFUV=None
def tree(name,lm,bark,seed,H=9,leaf=.085,nl=38000,spread=.62,low=.28):
    r=np.random.default_rng(seed); br=[];tips=[]
    def grow(p,d,L,rad,lv):
        n=6; pts=[p]; q=d.copy()
        for i in range(n): q=q+r.normal(0,.10+.05*lv,3)+np.array([0,0,.05 if lv else 0]); q/=np.linalg.norm(q); pts.append(pts[-1]+q*L/n)
        pts=np.array(pts); br.append(tube(pts,rad*np.linspace(1,.45 if lv<4 else .3,n+1),8 if lv<2 else 5 if lv<3 else 3,.5))
        if lv>=3: tips.append(pts[2:])
        if lv>=4: return
        k=[7,4,4,3][lv]
        for i in range(k):
            f=r.uniform(low+.12,1) if lv==0 else r.uniform(.3,1); f=1 if i==0 else f; c=pts[int(f*n)]; a=r.uniform(0,6.28) if lv else i*2.4+r.uniform(-.4,.4); _,s,u=frames(q[None],np.zeros(1)); o=(s[0]*math.cos(a)+u[0]*math.sin(a)); sp=spread*r.uniform(.7,1.25)*(.35 if i==0 else 1); dd=q*math.cos(sp)+o*math.sin(sp); grow(c,dd/np.linalg.norm(dd),L*r.uniform(.52,.74)*(1.0 if lv else 1.05-.35*f*0),rad*(.62 if i==0 else .42),lv+1)
    grow(np.zeros(3),np.array([0,0,1.]),H*.62,H*.018,0)
    b=mk(name+'b',*(lambda j:(j[0],j[1]))(join(br)),bark,smooth=True,link=False); T=np.concatenate(tips); i=R.integers(len(T),size=nl); P=T[i]+R.normal(0,.13*H/9,(nl,3)); D=R.normal(0,1,(nl,3))+np.array([0,0,-.45]); c=T.mean(0); out=np.linalg.norm(P-c,axis=1); tint=np.clip(.2+.5*out/out.max()+R.normal(0,.17,nl),0,1)
    l=mk(name+'l',*leaves(P,D,R.uniform(.7,1.2,nl)*leaf,R.uniform(.55,.8,nl)*leaf,R.uniform(0,6.28,nl),curl=.2,tint=tint)[:2],lm,uv=LEAFUV[R.integers(len(LEAFUV),size=nl)].reshape(-1,2),tint=np.repeat(tint,8),smooth=True,link=False); return [b,l]
def grasspatch(name,mat,seed,size=.5,n=1500,h=(.045,.085)):
    p=R.uniform(-size*.56,size*.56,(n,2)); a=R.uniform(0,6.28,n); L=R.uniform(*h,n); w=R.uniform(.0014,.0026,n); lean=np.abs(R.normal(.35,.3,n)); T=4; s=np.linspace(0,1,T); out=np.stack([np.cos(a),np.sin(a),0*a],1); side=np.stack([-np.sin(a),np.cos(a),0*a],1); b=np.stack([p[:,0],p[:,1],0*a-.004],1)
    pts=b[:,None]+out[:,None]*(lean*L)[:,None,None]*(s**1.8)[None,:,None]+np.array([0,0,1.])*(L[:,None]*(s-.35*np.minimum(1,lean)[:,None]*s**3))[...,None]; wid=(w[:,None]*(1-s**2.5)[None]+.0002)[...,None]; V=np.stack([pts-side[:,None]*wid,pts+side[:,None]*wid],2).reshape(-1,3); i=(np.arange(n)[:,None]*T*2+np.arange(T-1)[None]*2).ravel(); return [mk(name,V,np.stack([i,i+1,i+3,i+2],-1),mat,tint=np.repeat(np.clip(R.normal(.5,.2,n),0,1),T*2),smooth=True,link=False)]
def chips(name,mat,n=130,size=.4):
    Q=Quads()
    for _ in range(n):
        a=R.uniform(0,6.28); L=R.uniform(.012,.05); w=R.uniform(.006,.016); t=R.uniform(.003,.008); d=np.array([math.cos(a),math.sin(a),R.normal(0,.25)]); d/=np.linalg.norm(d); _,s,u=frames(d[None],np.array([R.normal(0,.5)])); p=np.array([*R.uniform(-size/2,size/2,2),R.uniform(-.004,.014)]); Q.box(p,d*L,s[0]*w,u[0]*t,R.uniform(.45,1.5))
    o=Q.make(name,mat); bpy.context.scene.collection.objects.unlink(o); return [o]
def coll(name,objs):
    c=bpy.data.collections.new(name); [c.objects.link(o) for o in objs]; return c
def inst(c,loc,rot=0,sc=1,tilt=(0,0)):
    o=bpy.data.objects.new(c.name+'i',None); o.instance_type='COLLECTION'; o.instance_collection=c; o.location=loc; o.rotation_euler=(tilt[0],tilt[1],rot); o.scale=(sc,)*3 if np.isscalar(sc) else sc; bpy.context.scene.collection.objects.link(o); return o
def scatter(name,cols,P,rot,sc):
    """many instances through geometry nodes"""
    import bpy
    me=bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co',np.asarray(P,np.float32).ravel())
    for k,v in (('rot',rot),('sc',sc)): a=me.attributes.new(k,'FLOAT','POINT'); a.data.foreach_set('value',np.asarray(v,np.float32))
    a=me.attributes.new('pick','INT','POINT'); a.data.foreach_set('value',R.integers(0,len(cols),len(P)).astype(np.int32)); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    parent=bpy.data.collections.new(name+'_src'); [parent.children.link(c) for c in cols]
    g=bpy.data.node_groups.new(name,'GeometryNodeTree'); g.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry'); n=g.nodes.new; l=g.links.new
    i=n('NodeGroupInput');u=n('NodeGroupOutput');ip=n('GeometryNodeInstanceOnPoints');ci=n('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value=parent; ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=False
    def at(k,t): x=n('GeometryNodeInputNamedAttribute'); x.data_type=t; x.inputs[0].default_value=k; return [s for s in x.outputs if s.enabled and s.name=='Attribute'][0]
    mp=n('GeometryNodeMeshToPoints'); l(i.outputs[0],mp.inputs['Mesh']); l(mp.outputs[0],ip.inputs['Points']); l(ci.outputs[0],ip.inputs['Instance']); ip.inputs['Pick Instance'].default_value=True; l(at('pick','INT'),ip.inputs['Instance Index']); cx=n('ShaderNodeCombineXYZ'); l(at('rot','FLOAT'),cx.inputs[2]); e=n('FunctionNodeEulerToRotation'); l(cx.outputs[0],e.inputs[0]); l(e.outputs[0],ip.inputs['Rotation']); l(at('sc','FLOAT'),ip.inputs['Scale']); l(ip.outputs[0],u.inputs[0])
    m=o.modifiers.new('g','NODES'); m.node_group=g; return o

# ---------- glass ----------
def soapmaps(path):
    """dirt.png and soap.png: R = how much covers the glass, G = height for the bump"""
    import cv2
    r=np.random.default_rng(3); W,H=2400,1680
    def nz(sx,sy,o=4,s=0):
        a=np.zeros((H,W),np.float32); amp=1
        for i in range(o): q=r.random((max(2,int(H/sy*2**i)),max(2,int(W/sx*2**i)))).astype(np.float32); a+=amp*cv2.resize(q,(W,H),interpolation=cv2.INTER_CUBIC); amp*=.55
        a-=a.min(); return a/a.max()
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); edge=np.minimum.reduce([xx,W-xx,yy,H-yy])/120
    d=.08+.17*nz(700,500)+.22*np.clip(nz(26,900,3)-.45,0,1)+.22*np.exp(-np.clip(edge,0,9)); spots=np.zeros((H,W),np.float32)
    for _ in range(1500):
        x,y=int(r.uniform(0,W)),int(r.uniform(0,H)); k=r.uniform(4,17); cv2.ellipse(spots,(x,y),(int(k),int(k*r.uniform(.8,1.2))),0,0,360,float(r.uniform(.12,.42)),2 if r.random()<.75 else -1,cv2.LINE_AA)
    for _ in range(220):
        x=r.uniform(0,W); y=r.uniform(-200,H*.8); L=r.uniform(120,800); p=[(int(x+3*math.sin(t*.05)),int(y+t)) for t in np.arange(0,L,12)]; cv2.polylines(spots,[np.array(p)],False,float(r.uniform(.1,.3)),int(r.integers(2,6)),cv2.LINE_AA)
    spots=cv2.GaussianBlur(spots,(0,0),1.6); d=np.clip(d+spots*.8+(r.random((H,W))>.9985)*.35,0,.85); cv2.imwrite(path+'/dirt.png',(np.dstack([d*0,spots*.4,d])*255).astype(np.uint8))
    f=np.zeros((H,W),np.float32); h=np.zeros((H,W),np.float32)
    # scrubbed foam: broad curved strokes left by the washer
    for _ in range(46):
        cx,cy=r.uniform(-100,W+100),r.uniform(-60,H); rr=r.uniform(260,700); a0=r.uniform(180,360); q=np.zeros((H,W),np.float32); cv2.ellipse(q,(int(cx),int(cy)),(int(rr),int(rr*r.uniform(.3,.7))),r.uniform(-25,25),a0,a0+r.uniform(60,170),1.,int(r.uniform(30,110)),cv2.LINE_AA); f+=cv2.GaussianBlur(q,(0,0),9)*r.uniform(.08,.26)
    f*=.35+1.0*nz(9,60,3); f=np.clip(f,0,.75)
    # bead trails that run straight down
    for _ in range(620):
        x=r.uniform(0,W); y=r.uniform(-300,H*.9); L=r.gamma(2.2,230); w=r.uniform(2.2,7.5)*(1 if r.random()<.9 else 1.9); br=r.uniform(.45,1.); t=0; dr=0
        while t<L:
            dr=dr*.94+r.normal(0,.35); x+=dr*.25; k=w*r.uniform(.45,1.25)*(1-.55*t/L); 
            if r.random()<.80: cv2.ellipse(f,(int(x*8),int((y+t)*8)),(int(k*8),int(k*r.uniform(1.,2.0)*8)),0,0,360,float(br*r.uniform(.55,1)),-1,cv2.LINE_AA,3)
            t+=k*r.uniform(1.0,2.5)
    for _ in range(9000):
        x,y=r.uniform(0,W),r.uniform(0,H); k=r.gamma(1.6,1.3)+.8; v=float(r.uniform(.15,.75)); cv2.ellipse(f,(int(x*8),int(y*8)),(int(k*8),int(k*1.15*8)),0,0,360,v,-1,cv2.LINE_AA,3); cv2.ellipse(h,(int(x*8),int(y*8)),(int(k*10),int(k*1.2*10)),0,0,360,1.,-1,cv2.LINE_AA,3)
    # a few heavier runs of foam
    for _ in range(13):
        x=r.uniform(0,W); y=r.uniform(-100,H*.4); L=r.uniform(300,1100); 
        for t in np.arange(0,L,5): x+=r.normal(0,1.1); cv2.circle(f,(int(x+r.normal(0,3)),int(y+t)),int(r.uniform(6,15)*(1-.6*t/L)),float(r.uniform(.8,1)),-1,cv2.LINE_AA)
    f=cv2.GaussianBlur(f,(0,0),.9); film=.14+.16*nz(18,700,3); f=np.clip(np.maximum(film,f*.95),0,.97); h=np.clip(cv2.GaussianBlur(h,(0,0),1.8)+f,0,1.4)/1.4
    cv2.imwrite(path+'/soap.png',(np.dstack([h*0,h,f])*255).astype(np.uint8))
def glass(name,path,hero):
    m,n=nt(name); L=n.links.new; o=N(n,'OutputMaterial'); lw=N(n,'LayerWeight'); lw.inputs[0].default_value=.5
    mr=N(n,'MapRange'); L(lw.outputs['Facing'],mr.inputs[0]); mr.inputs[3].default_value=.50; mr.inputs[4].default_value=1.; pw=N(n,'Math',operation='POWER'); pw.inputs[1].default_value=2.2; L(lw.outputs['Facing'],pw.inputs[0]); L(pw.outputs[0],mr.inputs[0])
    gl=N(n,'BsdfGlossy'); gl.inputs['Roughness'].default_value=.0; gl.inputs['Color'].default_value=(.93,.97,1,1); tr=N(n,'BsdfTransparent'); tr.inputs[0].default_value=(.80,.86,.84,1); mx=N(n,'MixShader'); L(mr.outputs[0],mx.inputs[0]); L(tr.outputs[0],mx.inputs[1]); L(gl.outputs[0],mx.inputs[2])
    tc=N(n,'TexCoord'); nz=N(n,'TexNoise'); nz.inputs['Scale'].default_value=.9; nz.inputs['Detail'].default_value=1; L(tc.outputs['Object'],nz.inputs['Vector']); b=N(n,'Bump'); b.inputs['Strength'].default_value=.10; b.inputs['Distance'].default_value=.012; L(nz.outputs[0],b.inputs['Height']); L(b.outputs[0],gl.inputs['Normal']); out=mx.outputs[0]
    if hero:
        st=N(n,'Value'); st.name='state'; st.outputs[0].default_value=1   # 0 clean, 1 dirty, 2 soap
        uv=N(n,'UVMap',uv_map='uv'); sh=[]
        for k,(img,colr,mixv) in enumerate((('dirt',(.52,.50,.44),.9),('soap',(.93,.955,.97),1.))):
            t=N(n,'TexImage'); t.image=bpy.data.images.load(f'{path}/{img}.png',check_existing=True); t.image.colorspace_settings.name='Non-Color'; t.extension='EXTEND'; L(uv.outputs[0],t.inputs[0]); s=N(n,'SeparateColor'); L(t.outputs[0],s.inputs[0])
            df=N(n,'BsdfDiffuse'); df.inputs[0].default_value=(*colr,1); tl=N(n,'BsdfTranslucent'); tl.inputs[0].default_value=(*colr,1); a=N(n,'MixShader'); a.inputs[0].default_value=.35; L(df.outputs[0],a.inputs[1]); L(tl.outputs[0],a.inputs[2])
            bb=N(n,'Bump'); bb.inputs['Strength'].default_value=.5 if k else .15; bb.inputs['Distance'].default_value=.004; L(s.outputs[1],bb.inputs['Height']); L(bb.outputs[0],df.inputs['Normal'])
            g2=N(n,'BsdfGlossy'); g2.inputs['Roughness'].default_value=.12 if k else .16; g2.inputs['Color'].default_value=(.8,.84,.87,1); L(bb.outputs[0],g2.inputs['Normal']); m2=N(n,'MixShader'); L(mr.outputs[0],m2.inputs[0]); L(tr.outputs[0],m2.inputs[1]); L(g2.outputs[0],m2.inputs[2])
            x=N(n,'MixShader'); ml=N(n,'Math',operation='MULTIPLY'); ml.inputs[1].default_value=mixv; L(s.outputs[0],ml.inputs[0]); L(ml.outputs[0],x.inputs[0]); L((m2 if k else mx).outputs[0],x.inputs[1]); L(a.outputs[0],x.inputs[2]); sh.append(x.outputs[0])
        c1=N(n,'Math',operation='GREATER_THAN'); c1.inputs[1].default_value=.5; c2=N(n,'Math',operation='GREATER_THAN'); c2.inputs[1].default_value=1.5; L(st.outputs[0],c1.inputs[0]); L(st.outputs[0],c2.inputs[0])
        y=N(n,'MixShader'); L(c1.outputs[0],y.inputs[0]); L(out,y.inputs[1]); L(sh[0],y.inputs[2]); z=N(n,'MixShader'); L(c2.outputs[0],z.inputs[0]); L(y.outputs[0],z.inputs[1]); L(sh[1],z.inputs[2]); out=z.outputs[0]
    lp=N(n,'LightPath'); f=N(n,'MixShader'); L(lp.outputs['Is Shadow Ray'],f.inputs[0]); L(out,f.inputs[1]); L(tr.outputs[0],f.inputs[2]); L(f.outputs[0],o.inputs[0]); return m
def panes(w):
    """glass panes of a window as (u0,u1,z0,z1) in metres along the wall"""
    f=.055; n=w['panes']; mu=.06; pw=(w['w']-2*f-(n-1)*mu)/n; return [(f+i*(pw+mu),f+i*(pw+mu)+pw,w['z0']+f,w['z1']-f) for i in range(n)]
def window(w,B,Tr,Gm,name,sill=True):
    W=Wall(w['o'],w['u'],w['n'],w['w'],0,3); u,n=W.u,W.n; z=np.array([0,0,1.]); a,b=w['z0'],w['z1']; ww=w['w']; f=.055
    def bx(Q,u0,u1,z0,z1,d0,d1): Q.box(W.P(u0,z0,d0),u*(u1-u0),n*(d1-d0),z*(z1-z0))
    for u0,u1 in ((0,f),(ww-f,ww)): bx(B,u0,u1,a,b,-.06,.028)
    bx(B,f,ww-f,a,a+f,-.06,.028); bx(B,f,ww-f,b-f,b,-.06,.028); P=panes(w)
    for p,q in zip(P[:-1],P[1:]): bx(B,p[1],q[0],a+f,b-f,-.06,.02)
    for p in P:   # inner bead, thinner and set back
        for u0,u1,z0,z1 in ((p[0],p[0]+.014,p[2],p[3]),(p[1]-.014,p[1],p[2],p[3]),(p[0],p[1],p[2],p[2]+.014),(p[0],p[1],p[3]-.014,p[3])): bx(B,u0,u1,z0,z1,-.05,.002)
        if w.get('bar'):
            zz=p[2]+(p[3]-p[2])*w['bar']; bx(B,p[0],p[1],zz-.018,zz+.018,-.045,.008); um=(p[0]+p[1])/2; bx(B,um-.011,um+.011,zz,p[3],-.045,.004)
    G=Quads()
    for p in P:
        U=lambda k:k/ww; V=lambda k:(k-a)/(b-a); G.q(tuple(W.P(p[0],p[2],-.016)),tuple(W.P(p[1],p[2],-.016)),tuple(W.P(p[1],p[3],-.016)),tuple(W.P(p[0],p[3],-.016)),[(U(p[0]),V(p[2])),(U(p[1]),V(p[2])),(U(p[1]),V(p[3])),(U(p[0]),V(p[3]))])
    G.make('glass_'+name,Gm)
    t=.115; bx(Tr,-t,0,a-.0,b,0,.04); bx(Tr,ww,ww+t,a,b,0,.04); bx(Tr,-t-.012,ww+t+.012,b,b+.15,0,.046); bx(Tr,-t-.04,ww+t+.04,b+.15,b+.178,0,.075)
    if sill: bx(Tr,-t-.03,ww+t+.03,a-.05,a,0,.085); bx(Tr,-t,ww+t,a-.14,a-.05,0,.04)
    else: bx(Tr,-t,ww+t,a-.06,a,0,.10)
    for u0,u1,d0,d1 in ((-.004,0,-.2,0),(ww,ww+.004,-.2,0)): bx(Tr,u0,u1,a,b,d0,d1)

# ---------- ground ----------
RECTS=[(X0,X1,Y0,Y1),(WX0,X1,WY0,0),(-3.1,1.,-2.15,0)]; PATIO=(.4,5.9,Y1,12.4)
def rd(x,y,r): return np.hypot(np.maximum(np.maximum(r[0]-x,x-r[1]),0),np.maximum(np.maximum(r[2]-y,y-r[3]),0))
def walkc(y): return -1.05-.035*np.maximum(0,-2.6-y)**1.9
def walk(x,y): return (np.abs(x-walkc(y))<.72)&(y<-1.9)
def bed(x,y):
    d=np.minimum.reduce([rd(x,y,r) for r in RECTS]); w=1.65+.28*np.sin(x*.85+.4)+.22*np.sin(y*1.05+1.); return d-w     # below 0 is mulch
def paved(x,y,m=0): return (np.abs(x-walkc(y))<.72+m)&(y<-1.9)|((x>PATIO[0]-m)&(x<PATIO[1]+m)&(y>PATIO[2])&(y<PATIO[3]+m))
def gz(x,y): 
    b=bed(x,y); far=np.hypot(x+1,y-3); h=.05*np.sin(x*.23+1)*np.sin(y*.19)+.03*np.sin(x*.61+y*.37)-.00006*np.maximum(0,far-14)**2.0*0; h=h*np.clip((b+.2)/3,0,1); return h+np.where(b<0,.055*np.clip(-b/.35,0,1)-.035*np.exp(-(b/.05)**2),0)+.35*np.clip((far-40)/60,0,1)**2*8

def build(tex='/tmp/work/tdr',detail=1.):
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
    M=dict(sid=scan('siding',scans.acg('materials-wood-siding','WoodSiding009'),paint=(.215,.231,.247),keep=.62,mean=.62,nrm=1.0,rough=(.42,.85),spec=.36,dirt=.17),white=principled('trim',(.66,.66,.645),.48,.36,bump=((7,7,7),.10,.0014),noisec=.07,ncs=1.7),lime=principled('limestone',(.40,.372,.325),.9,.2,bump=((55,55,55),.5,.0022),noisec=.16,ncs=7),black=principled('frame',(.012,.012,.013),.34,.5),
      stone=scan('brick',scans.acg('materials-bricks','Bricks023'),nrm=.9,rough=(.55,1.0),spec=.22,gain=1.05),mortar=principled('mortar',(.40,.385,.355),.96,.1,bump=((120,120,120),.9,.004),noisec=.28,ncs=13),roof=principled('shingle',(.052,.055,.062),.9,.25,bump=((160,160,160),.8,.003),attr=True,noisec=.35,ncs=3.5),
      conc=principled('concrete',(.47,.455,.43),.85,.25,bump=((45,45,45),.25,.002),noisec=.16,ncs=2.2),mulch=principled('mulch',(.040,.025,.017),.95,.15,bump=((60,60,60),1.,.02),noisec=.5,ncs=14),chip=principled('chip',(.075,.043,.028),.85,.2,attr=True,bump=((30,200,30),.4,.002)),
      soil=principled('soil',(.055,.075,.022),.95,.05,noisec=.4,ncs=.55,bump=((90,90,90),1.,.012)),dry=principled('drywall',(.62,.59,.53),.9,.2),wood=principled('floorwood',(.24,.14,.075),.45,.4,noisec=.3,ncs=5),twig=principled('twig',(.018,.022,.010),.95,.05),bark=principled('bark',(.115,.09,.068),.95,.1,bump=((22,22,5),1.,.03),noisec=.4,ncs=7),
      cloth=principled('cloth',(.42,.40,.37),.95,.1),linen=principled('linen',(.50,.47,.42),.95,.1),metal=principled('alu',(.80,.80,.78),.35,.5),dark=principled('dark',(.03,.028,.026),.5,.4),dentry=principled('door',(.016,.016,.018),.32,.5))
    global LEAFUV
    LB=Leafs('LeafSet002',cup=.55,bend=.16,simp=.0030); LH=Leafs('LeafSet014',cup=.42,bend=.30); LO=Leafs('LeafSet018',cup=.55,bend=.45); LC=Leafs('LeafSet019',cup=.25,bend=.20,simp=.0024)
    b24,l24=scans.leafset('LeafSet024'); LEAFUV=np.array([[(u.min(0)+u.max(0))/2*[1,0]+[0,u[:,1].min()] if 0 else np.array([((u[:,0].min()+u[:,0].max())/2)+x*np.ptp(u[:,0])*.42,u[:,1].min()+np.ptp(u[:,1])*(.06+.86*y)]) for x,y in ((0,0),(-1,.35),(0,.35),(1,.35),(-.72,.72),(0,.72),(.72,.72),(0,1))] for q,u in l24])
    M['box']=leafscan('boxleaf',LB.base,(.46,.60,.46),.26,.34,.5,.8); M['box2']=leafscan('boxleaf2',LB.base,(.62,.70,.40),.30,.38,.45,.7); M['hyd']=leafscan('hydleaf',LH.base,(.34,.44,.40),.34,.46,.35,.5); M['cyp']=leafscan('cypleaf',LC.base,(.60,.62,.62),.18,.55,.3,.5); M['flo']=leafmat('floret',[(.42,.50,.26),(.66,.69,.50),(.80,.79,.68)],.35,.7,.15); M['flop']=leafmat('floretp',[(.58,.48,.36),(.62,.38,.36),(.70,.52,.48)],.35,.7,.15)
    M['orn']=leafmat('orn',[(.10,.14,.035),(.20,.23,.06),(.33,.31,.11)],.4,.5); M['plume']=leafmat('plume',[(.36,.27,.14),(.50,.40,.23)],.5,.8,.1); M['hos']=leafscan('hosta',LO.base,(.24,.40,.36),.28,.42,.4,.4); M['tree']=leafscan('treeleaf',b24,(.52,.66,.36),.42,.45,.3,.6); M['tree2']=leafscan('treeleaf2',b24,(.40,.55,.40),.40,.5,.3,.6)
    M['grass']=leafmat('grass',[(.035,.068,.014),(.070,.118,.026),(.120,.170,.042),(.24,.25,.09)],.40,.5,.3)
    soapmaps(tex); GL={k:glass('glass_'+k,tex,True) for k in WIN}; GL['o']=glass('glass_o',tex,False)
    # walls
    ap=lambda w,m=0:(w['a'],w['a']+w['w'],w['z0'],w['z1'])
    allw=[(k,w) for k,w in WIN.items()]+[(f'o{i}',w) for i,w in enumerate(OTHER)]
    front=Wall((X0,Y0),(1,0),(0,-1),WX0-X0,0,WT); wing=Wall((WX0,WY0),(1,0),(0,-1),X1-WX0,0,EZ+3); wl=Wall((WX0,Y0),(0,-1),(-1,0),-WY0,0,WT); side=Wall((X1,WY0),(0,1),(1,0),Y1-WY0,0,6.4); rear=Wall((X1,Y1),(-1,0),(0,1),X1-X0,0,WT); left=Wall((X0,Y1),(0,-1),(-1,0),Y1,0,6.4)
    wing.lim=lambda z:(0,5.) if (z:=z+.13)<=EZ else (max(0,(z-EZ)/PW-.45+.0),min(5,5+.45-(z-EZ)/PW)); my=(Y1+.9)/1.; 
    def slim(z):
        z+=.13
        if z<=EZ: return (0,Y1-WY0)
        a=-.45+(z-EZ)/PM; b=Y1+.45-(z-EZ)/PM; return (max(a-WY0,0 if z<EZ else a-WY0),min(b-WY0,Y1-WY0))
    side.lim=slim; left.lim=lambda z:(0,Y1) if (z:=z+.13)<=EZ else (max(0,-.45+(z-EZ)/PM),min(Y1,Y1+.45-(z-EZ)/PM))
    walls=[front,wing,wl,side,rear,left]
    def onwall(W,w):
        o=np.array([*w['o'],0.])-W.o; 
        if abs(o@W.n)>.01 or np.dot(W.n[:2],w['n'])<.9: return None
        a=o@W.u; return (a,a+w['w'],w['z0'],w['z1']) if -.01<=a<=W.L else None
    for W in walls:
        for _,w in allw+[('d',DOOR)]:
            q=onwall(W,w)
            if q: W.op.append(q)
    Q=Quads();BK=Quads();MO=Quads();T=Quads();B=Quads();ST=Stones(); LM=Quads(); SH=.9
    for W in walls:
        W.siding(Q,SH+.112); W.back(BK,-.004); 
        zz=W.z1; W.z1=SH+.02; W.back(MO,.0055); W.brick(ST,.0,13,out=(1,0) if W is wl else (0,1) if W is wing and 0 else (1,1)); W.z1=zz
        for a,b in W.spans(SH,SH+.10):   # cast stone ledge in lengths, sloped to shed water, then a painted drip edge under the first board
            a-=.050 if a<.01 else 0; b+=.050 if b>W.L-.01 else 0; n=max(1,round((b-a)/1.15)); e=np.linspace(a,b,n+1)
            for p,q in zip(e[:-1],e[1:]):
                p+=.0016;q-=.0016; P=lambda u,z,d:tuple(W.P(u,z,d)); c=[(.0,0),(.052,0),(.052,.052),(.012,.082),(.0,.082)]; [LM.q(P(p,SH+z0,d0),P(q,SH+z0,d0),P(q,SH+z1,d1),P(p,SH+z1,d1)) for (d0,z0),(d1,z1) in zip(c[:-1],c[1:])]; LM.q(P(p,SH,0),P(p,SH,.052),P(p,SH+.052,.052),P(p,SH+.082,.012)); LM.q(P(q,SH,.052),P(q,SH,0),P(q,SH+.082,.012),P(q,SH+.052,.052))
            T.box(W.P(a if a>0 else a+.02,SH+.083,0),W.u*(b-a-(.04 if a<0 else 0)),W.n*.026,(0,0,.022))
    for (x,y,sx,sy) in ((X0,Y0,-1,-1),(X1,WY0,1,-1),(WX0,WY0,-1,-1),(X1,Y1,1,1),(X0,Y1,-1,1)):   # corner boards
        z0=SH+.105; h=SO-z0; T.box((x+sx*.036,y+sy*.036,z0),(-sx*.15,0,0),(0,-sy*.036,0),(0,0,h)); T.box((x+sx*.036,y+sy*0,z0),(-sx*.036,0,0),(0,-sy*.114,0),(0,0,h))
    for W,a,b in ((front,0,6),(wing,0,5),(side,0,10.2),(rear,0,15)): T.box(W.P(a,SO-.18,0),W.u*(b-a),W.n*.034,(0,0,.18))   # frieze
    ST.make(M['stone']); LM.make('ledge',M['lime'],.004); Q.make('siding',M['sid']); BK.make('sheath',M['dry']); MO.make('mortar',M['mortar'])
    for k,w in allw: window(w,B,T,GL.get(k,GL['o']),k,sill=k!='w3')
    W3=WIN['w3']; W=Wall(W3['o'],W3['u'],W3['n'],W3['w'],0,3); 
    # front door
    D=Quads(); W=Wall(DOOR['o'],DOOR['u'],DOOR['n'],1.1,0,3); z=np.array([0,0,1.])
    D.box(W.P(0,FL,-.06),W.u*1.1,W.n*.045,z*2.15); 
    for u0,u1,z0,z1 in ((.0,.13,0,2.15),(.97,1.1,0,2.15),(.13,.97,0,.24),(.13,.97,1.02,1.16),(.13,.97,2.0,2.15),(.52,.58,1.16,2.0)): D.box(W.P(u0,FL+z0,-.016),W.u*(u1-u0),W.n*.022,z*(z1-z0))
    D.make('door',M['dentry'],.003); T.box(W.P(-.12,FL,0),W.u*.12,W.n*.04,z*2.15); T.box(W.P(1.1,FL,0),W.u*.12,W.n*.04,z*2.15); T.box(W.P(-.14,2.6,0),W.u*1.38,W.n*.05,z*.16)
    G=Quads(); G.q(tuple(W.P(.13,FL+1.16,-.012)),tuple(W.P(.97,FL+1.16,-.012)),tuple(W.P(.97,FL+2.,-.012)),tuple(W.P(.13,FL+2.,-.012))); G.make('doorglass',GL['o']); H=Quads(); H.box(W.P(.99,FL+.85,.01),W.u*.028,W.n*.05,z*.42); H.make('handle',M['metal'],.006)
    for u in (-.42,1.42):   # lanterns
        B.box(W.P(u-.05,1.95,0),W.u*.1,W.n*.03,z*.2); 
        for du in (-.075,.055):
            for dd in (.05,.18): B.box(W.P(u+du,1.86,dd),W.u*.02,W.n*.02,z*.32)
        B.box(W.P(u-.1,2.17,.025),W.u*.2,W.n*.2,z*.03); B.box(W.P(u-.08,1.84,.045),W.u*.16,W.n*.16,z*.02)
        l=bpy.data.lights.new('lan','POINT'); l.energy=7; l.color=(1,.62,.28); l.shadow_soft_size=.035; o=bpy.data.objects.new('lan',l); o.location=W.P(u,2.0,.13); S.collection.objects.link(o)
    # porch
    C=Quads(); C.box((-3.1,-2.15,0),(4.1,0,0),(0,2.15,0),(0,0,FL-.02)); C.box((-2.0,-2.5,0),(1.9,0,0),(0,.36,0),(0,0,.28)); C.box((-2.0,-2.85,0),(1.9,0,0),(0,.36,0),(0,0,.14)); C.box((PATIO[0],PATIO[2],-.1),(PATIO[1]-PATIO[0],0,0),(0,PATIO[3]-PATIO[2],0),(0,0,.36)); C.make('conc',M['conc'],.012)
    PS=Stones(); PL=Quads()
    for cx in (-2.72,.42):
        for o,u,n in (((cx-.27,-2.05),(1,0),(0,-1)),((cx+.27,-2.05),(0,1),(1,0)),((cx-.27,-1.51),(0,-1),(-1,0)),((cx+.27,-1.51),(-1,0),(0,1))): Wall(o,u,n,.54,FL-.02,1.2).brick(PS,FL-.02,11,h=.0691)
        MB=Quads(); MB.box((cx-.2755,-2.0555,FL-.02),(.551,0,0),(0,.551,0),(0,0,1.2-FL)); MB.make('pier',M['mortar']); PL.box((cx-.335,-2.115,1.19),(.67,0,0),(0,.67,0),(0,0,.065)); T.box((cx-.25,-2.03,1.25),(.5,0,0),(0,.5,0),(0,0,.09))
        a,b=.20,.145; z0,z1=1.34,2.62; P=[(cx+s*a,-1.78+t*a,z0) for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))]; K=[(cx+s*b,-1.78+t*b,z1) for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4): j=(i+1)%4; T.q(P[i],P[j],K[j],K[i])
        T.box((cx-.2,-1.98,2.62),(.4,0,0),(0,.4,0),(0,0,.09))
    PS.make(M['stone']); PL.make('piercap',M['lime'],.006); T.box((-3.0,-1.93,2.71),(3.99,0,0),(0,.3,0),(0,0,.32)); T.box((-3.0,-1.9,2.71),(.3,0,0),(0,1.9,0),(0,0,.32))
    # soffits and ceilings
    SF=Quads()
    def plank(x0,x1,y0,y1,z,ax):
        n=max(1,round(((x1-x0) if ax=='y' else (y1-y0))/.15))
        for i in range(n):
            if ax=='y': a=x0+(x1-x0)*i/n; b=x0+(x1-x0)*(i+1)/n-.004; SF.box((a,y0,z),(b-a,0,0),(0,y1-y0,0),(0,0,.012))
            else: a=y0+(y1-y0)*i/n; b=y0+(y1-y0)*(i+1)/n-.004; SF.box((x0,a,z),(x1-x0,0,0),(0,b-a,0),(0,0,.012))
    plank(X0-.4,-3.1,-.45,0,SO,'x'); plank(-3.1,1,-2.1,0,SO+.01,'x'); plank(.55,1,-1.98,-.1,SO,'y'); plank(6,6.45,-1.98,0,SO,'y'); plank(X0-.4,6.4,Y1,Y1+.45,SO,'x'); SF.make('soffit',M['white'])
    # roofs
    RQ=Quads(); DK=Quads(); DT=Quads()
    def roof(E,U,SL,Ln,Hh,lim=None):
        """E eave corner, U along eave, SL up the slope (unit), lim(h)->(a,b) along U"""
        E,U,SL=[np.array(k,float) for k in (E,U,SL)]; Nn=np.cross(U,SL); Nn*=np.sign(Nn[2]); D=Hh/SL[2]; ex=.142; t=-.02; lim=lim or (lambda h:(0,Ln))
        while t<D:
            t1=min(t+ex*1.12,D); a,b=lim(max(0,(t+t1)/2*SL[2])); u=a-R.uniform(0,.25)
            while u<b:
                w=R.uniform(.12,.34); p,q=max(a,u),min(b,u+w-.004); u+=w
                if q-p<.01: continue
                th=.013+R.choice([0,.006]); v=R.uniform(.62,1.35)*np.array([1,1,R.uniform(.98,1.06)]); A=lambda x,y,d:tuple(E+U*x+SL*y+Nn*d); RQ.q(A(p,t,th),A(q,t,th),A(q,t1,.004),A(p,t1,.004),None,v); RQ.q(A(p,t,-.004),A(q,t,-.004),A(q,t,th),A(p,t,th),None,v*.6); RQ.q(A(p,t1,.004),A(p,t,.0),A(p,t,th),A(p,t1,.005),None,v*.6)
            t+=ex
        n=16
        for i in range(n):
            h0,h1=Hh*i/n,Hh*(i+1)/n; a0,b0=lim(h0);a1,b1=lim(h1); P=lambda x,h,d:tuple(E+U*x+SL*(h/SL[2])+Nn*d)
            for d,K in ((-.004,DT),(-.10,DK)): K.q(P(a0,h0,d),P(b0,h0,d),P(b1,h1,d),P(a1,h1,d))
    def slope(p): return 1/math.hypot(1,p),p/math.hypot(1,p)
    c,s=slope(PM); HM=(Y1+.9)/2*PM; LM=X1+.4-(X0-.4)
    def flim(h): return (0,LM)
    roof((X0-.4,-.45,EZ),(1,0,0),(0,c,s),LM,HM); roof((X0-.4,Y1+.45,EZ),(1,0,0),(0,-c,s),LM,HM)
    c,s=slope(PW); WH=2.95*PW; yv=lambda h:h/PM-.45
    roof((X1+.45,-2.02,EZ),(0,1,0),(-c,0,s),5,WH,lambda h:(0,yv(h)+2.02)); roof((WX0-.45,-2.02,EZ),(0,1,0),(c,0,s),5,WH,lambda h:(0,yv(h)+2.02+.3))
    PX,PHW=-1.15,2.0; PH=PHW*PW; roof((PX+PHW,-2.42,EZ),(0,1,0),(-c,0,s),5,PH,lambda h:(0,yv(h)+2.42+.2)); roof((PX-PHW,-2.42,EZ),(0,1,0),(c,0,s),5,PH,lambda h:(0,yv(h)+2.42+.2))
    RQ.make('shingles',M['roof']); DK.make('deck',M['white']); DT.make('felt',M['dark'])
    # ridge caps
    for a,b in (((X0-.4,Y1/2,EZ+HM),(X1+.4,Y1/2,EZ+HM)),((3.5,-2.03,EZ+WH),(3.5,2.9,EZ+WH)),((PX,-2.43,EZ+PH),(PX,1.8,EZ+PH))):
        a,b=np.array(a),np.array(b); d=b-a; L=np.linalg.norm(d); d/=L; sd=np.cross(d,[0,0,1.]); pp=PM if abs(d[0])>.5 else PW; RC=Quads(); n=int(L/.16)
        for i in range(n):
            p=a+d*L*i/n; e=d*L/n*1.15; v=R.uniform(.7,1.3)
            for q in (-1,1): dn=sd*q*.15-np.array([0,0,.15*pp]); RC.q(tuple(p+[0,0,.03]),tuple(p+e+[0,0,.018]),tuple(p+e+dn+[0,0,.018]),tuple(p+dn+[0,0,.03]),None,v)
        RC.make('ridge',M['roof'])
    # gable rakes, porch gable face, fascia, gutters
    def rake(apex,half,p,ny,axis,ov,zoff=0):
        """ny outward normal of the gable (unit xy)"""
        apex=np.array(apex,float); n=np.array([*ny,0.]); 
        for q in (-1,1):
            u=np.array([-n[1],n[0],0.])*q; dn=u*half-np.array([0,0,half*p]); L=np.linalg.norm(dn); e=dn/L; up=np.cross(e,n); up*=np.sign(up[2]); T.box(apex-up*.25-n*(.03+q*.0015),dn,n*.034,up*.205); T.box(apex-up*.095-n*(q*.0015),dn,n*.022,up*.05)
            T.box(apex-up*.17-n*(ov+q*.001),dn,n*(ov-.02),up*.02); T.box(apex-up*.25-n*(ov-.005),dn*.98,n*.03,up*.12)   # raked soffit, frieze board on the wall
    rake((3.5,-2.02,EZ+WH),2.97,PW,(0,-1),0,.42); rake((PX,-2.42,EZ+PH),2.0,PW,(0,-1),0,.45); rake((X1+.4,Y1/2,EZ+HM),(Y1+.9)/2+.02,PM,(1,0),1,.4); rake((X0-.4,Y1/2,EZ+HM),(Y1+.9)/2+.02,PM,(-1,0),1,.4)
    pg=Wall((PX-PHW,-1.95),(1,0),(0,-1),2*PHW,3.0,EZ+PH); pg.lim=lambda z:(max(0,(z+.13-EZ)/PW),2*PHW-max(0,(z+.13-EZ)/PW)); Q2=Quads(); pg.siding(Q2,3.02); pg.back(Q2,-.002,3.0); Q2.make('pgable',M['sid'])
    for ax,ay,az in ((3.5,WY0,EZ+WH),(PX,-1.95,EZ+PH)):   # knee brackets at the peaks
        T.box((ax-.05,ay-.36,az-.36),(.1,0,0),(0,.36,0),(0,0,.09)); T.box((ax-.05,ay-.08,az-.92),(.1,0,0),(0,.08,0),(0,0,.58)); T.box((ax-.04,ay-.32,az-.36),(.08,0,0),(0,.27,-.44),(0,.05,.05))
    T.make('trim',M['white'],.0025); B.make('frames',M['black'],.002)
    GU=[]; 
    def gutter(a,b,out):
        a,b,out=np.array(a,float),np.array(b,float),np.array([*out,0.]); pr=[(0,.0),(0,-.115),(.075,-.115),(.10,-.075),(.112,-.03),(.125,-.012),(.125,0),(.118,0),(.118,-.012),(.10,-.03)]; V=[p+out*x+np.array([0,0,z]) for p in (a,b) for x,z in pr]; n=len(pr); mk('gutter',V,[np.array([[i,i+1,n+i+1,n+i] for i in range(n-1)])],M['white']); T2=Quads(); 
        for e in (a,b): mk('gcap',[e+out*x+np.array([0,0,z]) for x,z in pr[:7]],[np.array([[0,1,2,3]]),np.array([[0,3,4],[0,4,5],[0,5,6]])],M['white'])
        d=b-a; T2.box(a-out*.02-[0,0,.17],d,out*.02,(0,0,.17)); T2.make('fascia',M['white'])
    gz0=EZ-.0
    for a,b,o in (((X0-.4,-.45),(-3.15,-.45),(0,-1)),((X1+.45,-2.0),(X1+.45,-.42),(1,0)),((WX0-.45,-2.0),(WX0-.45,-1.9),(-1,0)),((X1+.4,Y1+.45),(X0-.4,Y1+.45),(0,1))): gutter((*a,gz0),(*b,gz0),o)
    def spout(x,y,out,wx,wy,zb=.16):
        """from the gutter back to the wall, down, and a kick-out"""
        o=np.array([*out,0.]); p=[np.array([x,y,EZ-.11]),np.array([x,y,EZ-.2]),np.array([wx,wy,EZ-.52]),np.array([wx,wy,zb+.12]),np.array([wx,wy,zb])+o*.22]; q=Quads(); sd=np.array([-o[1],o[0],0.])
        for a,b in zip(p[:-1],p[1:]): d=b-a; L=np.linalg.norm(d); e=d/L; t=np.cross(e,sd); q.box(a-sd*.04-t*.03-e*.012,sd*.08,t*.06,d+e*.024)
        for zz in (.95,2.2): q.box(np.array([wx,wy,zz])-sd*.05-o*.045,sd*.1,o*.08,(0,0,.03))
        q.make('spout',M['white'],.008)
    spout(X1+.51,-1.35,(0,-1) if 0 else (1,0),X1+.075,-1.35); spout(X1+.12,Y1+.51,(0,1),X1-.28,Y1+.08); spout(-8.7,-.51,(0,-1),-8.7,-.08)
    # interior
    I=Quads(); x0,x1,y0,y1=X0+.2,X1-.2,.2,Y1-.2; 
    [I.q((a,b,FL),(x1,b,FL),(x1,c,FL),(a,c,FL)) for a,b,c in ((x0,y0,y1),(1.2,-1.4,y0))]; I.make('floor',M['wood']); I=Quads(); [I.q((a,b,2.95),(x1,b,2.95),(x1,c,2.95),(a,c,2.95)) for a,b,c in ((x0,y0,y1),(1.2,-1.4,y0))]; I.box((-3.2,3.9,FL),(5.6,0,0),(0,.12,0),(0,0,2.5)); I.box((-3.2,.2,FL),(.12,0,0),(0,3.7,0),(0,0,2.5)); I.make('ceil',M['dry'])
    F=Quads(); F.box((2.6,.9,FL),(2.1,0,0),(0,.85,0),(0,0,.42)); F.box((2.6,.9,FL),(2.1,0,0),(0,.22,0),(0,0,.85)); F.box((2.5,.9,FL),(.2,0,0),(0,.85,0),(0,0,.62)); F.box((4.6,.9,FL),(.2,0,0),(0,.85,0),(0,0,.62)); F.make('sofa',M['cloth'],.05)
    F=Quads(); F.box((3.0,5.0,FL+.70),(1.5,0,0),(0,1.0,0),(0,0,.05)); [F.box((a,b,FL),(.07,0,0),(0,.07,0),(0,0,.7)) for a in (3.05,4.4) for b in (5.05,5.88)]
    for a,b in ((2.5,5.2),(4.65,5.2),(3.5,6.2),(3.5,4.4)): F.box((a,b,FL),(.42,0,0),(0,.42,0),(0,0,.46)); F.box((a,b+.38 if b>6 else b,FL+.46),(.42,0,0),(0,.04,0),(0,0,.45))
    F.make('table',M['wood'],.01); F=Quads()
    for a in (3.0,4.1): F.box((a,3.86,1.35),(.75,0,0),(0,.03,0),(0,0,1.0),1)
    F.make('art',M['dark'])
    def curtain(u0,u1,w,ins=.16):
        W=Wall(w['o'],w['u'],w['n'],w['w'],0,3); k=np.linspace(u0,u1,60); d=-ins-.035*np.sin(np.linspace(0,1,60)*abs(u1-u0)*62)-.02; V=np.array([W.P(a,z,b) for z in (max(FL+.02,w['z0']-.6),2.86) for a,b in zip(k,d)]); i=np.arange(59); mk('curt',V,np.stack([i,i+1,i+61,i+60],-1),M['linen'],smooth=True)
    curtain(-.12,.22,WIN['w1']); curtain(1.94,2.28,WIN['w1']); curtain(-.15,.2,WIN['w2']); curtain(2.1,2.45,WIN['w2'])
    for x,y in ((3.6,.4),(3.7,5.5),(-1.2,2.),(-6.5,2.),(-3,6.5),(-7,6.5)):
        l=bpy.data.lights.new('room','AREA'); l.energy=20; l.size=.5; l.color=(1,.80,.56); o=bpy.data.objects.new('room',l); o.location=(x,y,2.9); S.collection.objects.link(o)
    # ground: fine near the house, coarse far away
    def grid(xs,ys,mat,sel=None,dz=0,name='ground'):
        X,Y=np.meshgrid(xs,ys); V=np.stack([X,Y,gz(X,Y)+dz],-1).reshape(-1,3); i=np.arange(V.shape[0]).reshape(X.shape); q=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
        if sel is not None: c=V[q].mean(1); q=q[sel(c[:,0],c[:,1])]
        return mk(name,V,q,mat,smooth=True)
    nx,ny=np.arange(-14,14.01,.06),np.arange(-19,17.01,.06); isbed=lambda x,y:(bed(x,y)<0); grid(nx,ny,M['mulch'],isbed,name='mulch'); grid(nx,ny,M['soil'],lambda x,y:~isbed(x,y)); fx=np.concatenate([np.arange(-150,-14,2.),np.arange(-14,14.1,2.),np.arange(16,151,2.)]); fy=np.concatenate([np.arange(-150,-19,1.98),np.arange(-19,17.1,2.),np.arange(19,151,2.)]); grid(fx,fy,M['soil'],lambda x,y:~((x>-13)&(x<13)&(y>-18)&(y<16)),-.012)
    wy=np.arange(-30,-2.5,.1); wc=walkc(wy); V=[]; 
    for y,cx in zip(wy,wc): V+=[(cx-.72,y,-.06),(cx-.72,y,.035+gz(cx,y)*.9),(cx+.72,y,.035+gz(cx,y)*.9),(cx+.72,y,-.06)]
    i=np.arange(len(wy)-1)*4; F=np.concatenate([np.stack([i+k,i+k+1,i+k+5,i+k+4],-1)[:,::-1] for k in range(3)]); J=Quads(); mk('walk',V,F,M['conc']); 
    for y in np.arange(-28,-3,1.5): cx=walkc(y); J.box((cx-.72,y,.0355+gz(cx,y)*.9),(1.44,0,0),(0,.012,0),(0,0,.0012))
    J.make('joint',M['dark'])
    # grass
    gp=[coll(f'gr{k}',grasspatch(f'gr{k}',M['grass'],k,n=int(1500*detail))) for k in range(4)]; gf=[coll(f'gf{k}',grasspatch(f'gf{k}',M['grass'],k+9,size=1.,n=2400,h=(.05,.10))) for k in range(3)]
    for o in [o for c in gf for o in c.objects]: 
        me=o.data; co=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); v=co.reshape(-1,4,2,3); mid=v.mean(2,keepdims=True); v[:]=mid+(v-mid)*2.6; me.vertices.foreach_set('co',v.ravel())
    def lawn(name,cols,st,box,hole,m):
        x,y=np.meshgrid(np.arange(box[0],box[1],st),np.arange(box[2],box[3],st)); x=x.ravel()+R.uniform(-st*.2,st*.2,x.size); y=y.ravel()+R.uniform(-st*.2,st*.2,y.size); k=(bed(x,y)>m)&~paved(x,y,m); 
        if hole: k&=~((x>hole[0])&(x<hole[1])&(y>hole[2])&(y<hole[3]))
        x,y=x[k],y[k]; sc=.85+.35*np.sin(x*.7+y*.4)*np.sin(y*.55)*.5+R.uniform(0,.2,len(x)); scatter(name,cols,np.stack([x,y,gz(x,y)],1),R.uniform(0,6.28,len(x)),sc); print(name,len(x))
    near=(-9,13,-18.5,17); lawn('lawn1',gp,.36,near,None,.2); lawn('lawn2',gf,.8,(-34,38,-40,44),near,.3)
    # small edge patches so the lawn meets the bed cleanly
    ge=[coll(f'ge{k}',grasspatch(f'ge{k}',M['grass'],k+30,size=.12,n=95)) for k in range(3)]; x,y=[a.ravel() for a in np.meshgrid(np.arange(-9,13,.085),np.arange(-18,17,.085))]; b=bed(x,y); k=(b>.03)&(b<.32)&~paved(x,y,.03)|(b>.03)&paved(x,y,.34)&~paved(x,y,.03); x,y=x[k],y[k]; scatter('edge',ge,np.stack([x,y,gz(x,y)],1),R.uniform(0,6.28,len(x)),R.uniform(.7,1.05,len(x))); print('edge',len(x))
    cc=[coll(f'ch{k}',chips(f'ch{k}',M['chip'])) for k in range(4)]; x,y=[a.ravel() for a in np.meshgrid(np.arange(-12,10,.2),np.arange(-5,12,.2))]; k=(bed(x,y)<-.08)&~paved(x,y,.12)&(np.minimum.reduce([rd(x,y,r) for r in RECTS])>.05); x,y=x[k],y[k]; scatter('chips',cc,np.stack([x,y,gz(x,y)],1),R.uniform(0,6.28,len(x)),R.uniform(.9,1.2,len(x))); print('chips',len(x))
    # shrubs
    SHR=[dict(r=.44,h=.74,lobes=7,n=4600),dict(r=.38,h=.60,lobes=6,n=3600),dict(r=.50,h=.68,lobes=8,n=3700,loose=.20,ln=(.046,.082)),dict(r=.35,h=.88,lobes=6,n=4000,up=.7),dict(r=.42,h=.70,lobes=7,n=4000,loose=.16),dict(r=.47,h=.50,lobes=9,n=3600,loose=.26,ln=(.044,.078))]
    bx=[coll(f'bx{k}',shrub(f'bx{k}',LB,M['box2' if k in (2,5) else 'box'],M['bark'],M['twig'],k+3,**{**d,'n':int(d['n']*detail)})) for k,d in enumerate(SHR)]; ju=coll('ju',shrub('ju',LC,M['cyp'],M['bark'],M['twig'],41,r=.56,h=.36,lobes=6,n=int(1100*detail),ln=(.10,.18),up=.30,loose=.22,hollow=.35,inside=False))
    hy=[coll(f'hy{k}',hydrangea(f'hy{k}',LH,M['hyd'],M['flo'],M['bark'],k+11,nl=720,nf=17+4*k)) for k in range(2)]; hp=coll('hp',hydrangea('hp',LH,M['hyd'],M['flop'],M['bark'],31,r=.42,h=.36,nl=430,nf=12)); og=coll('og',ornamental('og',M['orn'],M['plume'],3)); hs=[coll(f'hs{k}',hosta(f'hs{k}',LO,M['hos'],k)) for k in range(2)]; ab=coll('ab',arbor('ab',LC,M['cyp'],M['twig'],2))
    def pl(c,x,y,s=1,r=None): inst(c,(x,y,float(gz(np.array(x),np.array(y)))-.02),R.uniform(0,6.28) if r is None else r,s*R.uniform(.95,1.05))
    # front of the wing, under window 1
    pl(bx[3],1.55,-2.50,.95); pl(bx[1],2.28,-2.62,.92); pl(ju,3.12,-2.72,.80); pl(bx[0],3.86,-2.42,.94); pl(bx[5],4.72,-2.66,.95); pl(bx[4],5.55,-2.48,.92)
    pl(hy[0],6.80,-2.05,.95); pl(bx[2],7.12,-.95,.86); pl(ju,7.35,-.05,.72)
    # right side, under window 2
    pl(bx[1],6.92,.85,.92); pl(bx[4],6.98,1.70,.95); pl(bx[5],7.10,2.62,.86); pl(bx[0],6.95,3.52,.90); pl(ju,7.22,4.42,.76); pl(bx[1],6.88,5.02,.96); pl(hy[1],6.92,6.02,.88); pl(og,7.2,7.25,.95); pl(bx[2],7.02,8.30,.88); pl(hp,6.92,9.45,1.)
    pl(ab,.45,-2.75,.92); pl(hp,.05,-3.3,.8)
    pl(bx[3],-3.72,-.95,.98); pl(hy[1],-4.75,-.95,1.); pl(bx[1],-5.80,-1.05,.98); pl(bx[5],-6.62,-1.12,.92); pl(bx[0],-7.55,-.95,.95); pl(hy[0],-8.8,-1.,1.15); pl(hp,-3.7,-2.3,.85); pl(bx[2],-10.,.4,1.)
    for x,y,k in ((1.15,-3.25,0),(2.75,-3.22,1),(3.42,-3.28,0),(4.25,-3.20,1),(5.25,-3.24,0),(6.1,-3.05,1),(7.72,.45,0),(7.62,1.98,1),(7.75,3.18,0),(7.60,5.2,1),(-5.25,-1.65,0),(-6.1,-1.7,1),(-7.05,-1.72,0)): pl(hs[k],x,y,R.uniform(.75,1.05))
    for x,y,k,s in ((-.25,9.4,0,.95),(-1.25,9.5,5,.95),(-2.2,9.4,3,.95),(-3.6,9.45,4,1.),(-4.9,9.55,2,1.),(-6.4,9.4,1,1.05)): pl(bx[k],x,y,s)
    pl(hy[0],-.1,10.4,.8); pl(hy[1],-7.6,9.5,1.)
    # trees
    tr=[coll(f'tr{k}',tree(f'tr{k}',M['tree' if k%2==0 else 'tree2'],M['bark'],s,H=h,leaf=l,nl=int(n*detail),spread=sp,low=.28 if k<3 else -.05)) for k,(s,h,l,n,sp) in enumerate(((4,9.5,.125,95000,.62),(9,8.2,.12,85000,.7),(15,11,.13,100000,.52),(21,4.2,.12,60000,.95)))]
    def tp(k,x,y,s): inst(tr[k],(x,y,float(gz(np.array(x),np.array(y)))-.05),R.uniform(0,6.28),s*R.uniform(.92,1.1))
    for k,x,y,s in ((0,-13.5,-4,1.1),(2,-15,8,1.2),(1,-10,15,1.1),(0,-3,21,1.25),(2,8.5,30,1.2),(1,13,20,1.05),(0,21,13,1.15),(1,18.5,-9,1.0),(0,12.5,-24,1.1),(1,-5.5,-31,1.1),(0,-16,-19,1.1),(1,24,-20,1.1),(2,27,8,1.1)): tp(k,x,y,s)
    r2=np.random.default_rng(5)
    for i in range(74):   # far tree line all the way round
        a=i/74*2*math.pi+r2.uniform(-.03,.03); d=r2.uniform(62,88); inst(tr[i%3],(d*math.cos(a),4+d*math.sin(a),float(gz(np.array(d*math.cos(a)),np.array(4+d*math.sin(a))))-.6),r2.uniform(0,6.28),(s:=r2.uniform(1.0,1.6),s,s*r2.uniform(.8,1.)))
    for i in range(120):
        a=i/120*2*math.pi+r2.uniform(-.02,.02); d=r2.uniform(56,80); x,y=d*math.cos(a),4+d*math.sin(a); s=r2.uniform(.9,1.6); inst(tr[3],(x,y,float(gz(np.array(x),np.array(y)))-.35),r2.uniform(0,6.28),(s*1.5,s*1.5,s*r2.uniform(.8,1.2)))
    a=np.linspace(0,2*np.pi,721); h=6.5+1.6*np.sin(a*7)+1.2*np.sin(a*17+1)+.9*np.sin(a*43)+R.uniform(-.5,.5,721); V=np.concatenate([np.stack([96*np.cos(a),4+96*np.sin(a),0*a-2],1),np.stack([96*np.cos(a),4+96*np.sin(a),h+3.2],1)]); i=np.arange(720); mk('ridge',V,np.stack([i,i+1,i+722,i+721],-1),principled('far',(.040,.072,.024),1,.0,noisec=.6,ncs=.9))
    K=Quads()
    for x in (5.15,1.45): K.box((x-.23,Y1+.22,.26),(.46,0,0),(0,.46,0),(0,0,.50)); inst(bx[1 if x>3 else 4],(x,Y1+.45,.71),1.+x,.70)
    K.make('planter',M['black'],.012)
    light(S); return S,M,GL
SUN=np.array([.62,-.62,.68]); SUN/=np.linalg.norm(SUN)
def light(S,sun=5.0,sky=.95):
    l=bpy.data.lights.new('sun','SUN'); l.energy=sun; l.angle=math.radians(.9); l.color=(1,.90,.76); o=bpy.data.objects.new('sun',l); o.rotation_euler=Vector(SUN).to_track_quat('Z','Y').to_euler(); S.collection.objects.link(o)
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; n=w.node_tree; n.nodes.clear(); L=n.links.new; out=N(n,'OutputWorld'); bg=N(n,'Background'); bg.name='Background'; tc=N(n,'TexCoord')
    f,a,el,mean=scans.sky('/tmp/tds_sky.hdr'); e=N(n,'TexEnvironment'); e.image=bpy.data.images.load(f,check_existing=False); mp=N(n,'Mapping'); ph=-a; th=math.atan2(SUN[1],SUN[0])-math.atan2(math.sin(ph),-math.cos(ph)); mp.inputs['Rotation'].default_value=(0,0,-th); L(tc.outputs['Generated'],mp.inputs[0]); L(mp.outputs[0],e.inputs[0])
    hz=N(n,'HueSaturation'); hz.inputs['Saturation'].default_value=1.10; L(e.outputs[0],hz.inputs['Color']); lp=N(n,'LightPath'); hs=N(n,'HueSaturation'); hs.inputs['Saturation'].default_value=.60; L(e.outputs[0],hs.inputs['Color']); m3=N(n,'Mix',data_type='RGBA'); L(lp.outputs['Is Diffuse Ray'],m3.inputs[0]); L(hz.outputs[0],m3.inputs[6]); L(hs.outputs[0],m3.inputs[7]); L(m3.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=sky*.95/max(mean,.05); L(bg.outputs[0],out.inputs[0])
def cycles(S,w,h,spp,thr=.04):
    S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=thr; c.adaptive_min_samples=8; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transmission_bounces=3; c.transparent_max_bounces=8; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=3; c.use_light_tree=True
    S.render.use_persistent_data=True; S.render.resolution_x=w; S.render.resolution_y=h; S.render.resolution_percentage=100; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGB'; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.85; S.cycles.pixel_filter_type='BLACKMAN_HARRIS'; S.cycles.filter_width=1.4; S.render.threads_mode='AUTO'
def camera(S,vfov_wide=None):
    c=bpy.data.cameras.new('cam'); o=bpy.data.objects.new('cam',c); S.collection.objects.link(o); S.camera=o; c.clip_start=.05; c.clip_end=600; return o
def aim(o,pos,look,vfov):
    o.location=pos; o.rotation_euler=(Vector(look)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); o.data.sensor_fit='VERTICAL'; o.data.angle_y=math.radians(vfov) if hasattr(o.data,'angle_y') else o.data.angle_y
