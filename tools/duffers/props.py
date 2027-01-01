"""Ole Duffer's Pub props: the weathered board frame, four plain felt pennants (team names only, no logos) and the bar top. python props.py frame|pennants|bar [scale]"""
import bpy, bmesh, math, sys, os, random
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
WHAT=sys.argv[1]; SC=float(sys.argv[2]) if len(sys.argv)>2 else 1; W='/tmp/work/od/'; TX='/tmp/work/ent/as/'
def reset(rx,ry,ortho,spp=64,alpha=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; c=S.cycles; c.samples=spp; c.use_denoising=True; c.max_bounces=4; c.caustics_reflective=c.caustics_refractive=False
    S.render.resolution_x=int(rx*SC); S.render.resolution_y=int(ry*SC); S.render.film_transparent=alpha; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
    cam=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cam); S.collection.objects.link(o); S.camera=o
    if ortho: cam.type='ORTHO'; cam.ortho_scale=ortho; o.location=(0,0,10)
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.075,.055,1); return S,o
def area(loc,tgt,size,e,col):
    a=bpy.data.lights.new('a','AREA'); a.energy=e; a.color=col; a.size=size; o=bpy.data.objects.new('a',a); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def wood(name,tex,tint,bump=.6,rough=0,uv=True,scale=(1,1,1),coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; n=nt.nodes; l=nt.links; b=n['Principled BSDF']; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.2; tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale; l.new(tc.outputs['UV' if uv else 'Object'],mp.inputs['Vector'])
    def im(k,cs): t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{TX}{tex}/2k/{tex}_{k}_2k.jpg'); t.image.colorspace_settings.name=cs; l.new(mp.outputs[0],t.inputs[0]); return t
    x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=1; x.inputs['B'].default_value=(*tint,1); l.new(im('diff','sRGB').outputs[0],x.inputs['A']); l.new(x.outputs['Result'],b.inputs['Base Color'])
    a=n.new('ShaderNodeMath'); a.inputs[1].default_value=rough; l.new(im('rough','Non-Color').outputs[0],a.inputs[0]); l.new(a.outputs[0],b.inputs['Roughness']); nm=n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=bump; l.new(im('nor_gl','Non-Color').outputs[0],nm.inputs['Color']); l.new(nm.outputs[0],b.inputs['Normal']); return m
def shot(S,p): S.render.filepath=p; bpy.ops.render.render(write_still=True)
if WHAT=='frame':
    S,c=reset(1000,1000,10,96); m=wood('w','weathered_brown_planks',(.95,.66,.44),1.0,-.05); T=.92; prof=[(0,0),(0,.30),(.05,.36),(.14,.38),(.30,.35),(.62,.33),(.74,.30),(.80,.22),(.92,.10),(.92,0)]
    for k in range(4):   # one mitred stick per side, grain along its length
        bm=bmesh.new(); uvl=bm.loops.layers.uv.new(); N=60; rng=random.Random(k); rows=[]
        for i in range(N+1):
            t=i/N; row=[]
            for d,z in prof:
                half=5-d; x=-half+2*half*t; w=.018*math.sin(t*23+k)+.012*math.sin(t*61+k*2); row.append((bm.verts.new((x,5-d-(w if d==0 else 0),z+.008*math.sin(t*40+d*9))),x,d))
            rows.append(row)
        for a,b in zip(rows,rows[1:]):
            for j in range(len(prof)-1):
                q=[a[j],b[j],b[j+1],a[j+1]]; f=bm.faces.new([v[0] for v in q]); f.smooth=True
                for lp,v in zip(f.loops,q): lp[uvl].uv=(v[1]*.1+.37*k,v[2]*.072+.155*k+.083)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('s',me); S.collection.objects.link(o); me.materials.append(m); o.rotation_euler=(0,0,k*math.pi/2); me.set_sharp_from_angle(angle=.6)
    area((-3,9,6),(0,2,0),2.5,1500,(1,.80,.56)); area((6,-4,7),(0,0,0),5,90,(1,.6,.4)); shot(S,W+'frame.png')
if WHAT=='pennants':
    F=sys.argv[3]
    for name,(a,b,t) in {'packers':((28,56,46),(222,165,38),'PACKERS'),'brewers':((16,32,66),(226,176,58),'BREWERS'),'bucks':((18,64,38),(222,208,176),'BUCKS'),'badgers':((150,16,24),(236,228,214),'BADGERS')}.items():
        iw,ih=2000,720; im=Image.new('RGB',(iw,ih),a); d=ImageDraw.Draw(im); d.rectangle((0,0,130,ih),fill=b)
        for y in range(6,ih,26): d.line((118,y,118,y+15),fill=tuple(int(v*.55) for v in b),width=5); d.line((142,y,142,y+15),fill=tuple(int(v*.6+50) for v in a),width=4)
        y=ih/2; x=205
        for i,ch in enumerate(t):   # letters shrink toward the point, as on an old felt pennant
            room=(ih/2)*(1-x/iw)*2*.66; f=ImageFont.truetype(F,int(max(60,room*1.02))); w=d.textlength(ch,font=f); bx=d.textbbox((0,0),ch,font=f); d.text((x,y-(bx[1]+bx[3])/2),ch,font=f,fill=b); x+=w*1.02
        ar=np.asarray(im).astype(np.float32); rn=np.random.default_rng(len(t)); nz=np.asarray(Image.fromarray((rn.random((ih//2,iw//2))*255).astype('uint8')).resize((iw,ih)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32)/255-.5; lo=np.asarray(Image.fromarray((rn.random((9,24))*255).astype('uint8')).resize((iw,ih),Image.BICUBIC)).astype(np.float32)/255-.5
        ar=np.clip(ar*(1+nz[...,None]*.45+lo[...,None]*.24),0,255); Image.fromarray(ar.astype('uint8')).save(f'/tmp/work/od/pt_{name}.png')
        S,c=reset(1000,400,7.1,64); c.location=(0,0,10); bm=bmesh.new(); uvl=bm.loops.layers.uv.new(); NX,NY=150,50; g=[]; ph=len(name)*1.3+ord(name[1])
        for i in range(NX+1):
            u=i/NX; col=[]
            for j in range(NY+1):
                v=j/NY-.5; hh=1.17*(1-u*.985); z=.16*math.sin(u*7.5+ph+v*1.2)*min(1,u*2.5)+.07*math.sin(u*15+ph*2-v*3)*min(1,u*3); col.append(bm.verts.new((-3.3+6.6*u,v*2*hh-.10*u*u+.03*math.sin(u*9+ph),z)))
            g.append(col)
        for i in range(NX):
            for j in range(NY):
                q=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]; f=bm.faces.new([g[p][r] for p,r in q]); f.smooth=True
                for lp,(p,r) in zip(f.loops,q): uu=p/NX; lp[uvl].uv=(uu,.5+(r/NY-.5)*(1-uu*.985))
        me=bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('p',me); S.collection.objects.link(o); m=bpy.data.materials.new('f'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; bs=n['Principled BSDF']; bs.inputs['Roughness'].default_value=.95; bs.inputs['Sheen Weight'].default_value=.35; bs.inputs['Specular IOR Level'].default_value=.1; tx=n.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(f'/tmp/work/od/pt_{name}.png'); l.new(tx.outputs[0],bs.inputs['Base Color']); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=90; nz.inputs['Detail'].default_value=3; tc=n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'],nz.inputs['Vector']); bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.03; l.new(nz.outputs[0],bu.inputs['Height']); l.new(bu.outputs[0],bs.inputs['Normal']); me.materials.append(m)
        mo=o.modifiers.new('t','SOLIDIFY'); mo.thickness=.035
        area((-3,6,4),(0,0,0),1.6,620,(1,.84,.62)); area((5,-3,6),(0,0,0),4,80,(1,.7,.5)); shot(S,W+f'pn_{name}.png')
if WHAT=='bar':
    for nm,rx,ry,lens,cz,ty in (('bar-w',2400,760,42,2.9,.1),('bar-p',900,1100,30,4.6,-.6)):
        S,c=reset(rx,ry,None,80,False); c.location=(0,-9.5,cz); c.rotation_euler=(Vector((0,2,ty))-c.location).to_track_quat('-Z','Y').to_euler(); c.data.lens=lens; c.data.dof.use_dof=True; c.data.dof.focus_distance=8.2; c.data.dof.aperture_fstop=1.1
        me=bpy.data.meshes.new('t'); bm=bmesh.new(); uvl=bm.loops.layers.uv.new(); pts=[(-12,-9),(12,-9),(12,3),(-12,3)]; f=bm.faces.new([bm.verts.new((x,y,0)) for x,y in pts])
        for lp,(x,y) in zip(f.loops,pts): lp[uvl].uv=(x*.075,y*.075)
        bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('t',me); S.collection.objects.link(o); me.materials.append(wood('top','weathered_brown_planks',(.46,.285,.19),.8,-.22,coat=.12))
        bpy.ops.mesh.primitive_cube_add(size=1,location=(0,3.1,.10)); e=bpy.context.object; e.scale=(24,.25,.34); e.data.materials.append(wood('edge','dark_wood',(.5,.32,.2),.3,0,False,(.3,.3,.3),.1))
        bpy.ops.mesh.primitive_plane_add(size=1,location=(0,14,3.2),rotation=(math.pi/2,0,0)); p=bpy.context.object; p.scale=(34,19,1); m=bpy.data.materials.new('b'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(W+'src/heroW.png'); em=n.new('ShaderNodeEmission'); em.inputs[1].default_value=.40; ou=n.new('ShaderNodeOutputMaterial'); l.new(t.outputs[0],em.inputs[0]); l.new(em.outputs[0],ou.inputs[0]); p.data.materials.append(m)
        area((0,-1.5,6.5),(0,-1,0),2.6,1150,(1,.74,.46)); area((-8,1,4),(-3,-1,0),1.4,160,(1,.55,.25)); area((8,1,4),(3,-1,0),1.4,160,(1,.55,.25)); S.view_settings.look='AgX - High Contrast'; shot(S,W+nm+'.png')
