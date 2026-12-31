"""Still pictures of the same 3D truck: before and after in the shop, the rolling tire, the traction bar for the drawing.
python stills.py OUT ba NAME 0|1 wide|tall w h spp      python stills.py OUT tire w spp      python stills.py OUT bar w spp"""
import sys,os,math
Z_=sys.argv[1:]; RG='/home/claude/riverbend-web-co/tools/muddigger/'; OUT_,WHAT_=Z_[0],Z_[1]; os.makedirs(OUT_,exist_ok=True)
if WHAT_=='ba':
    NAME,NEW_,FR=Z_[2],int(Z_[3]),Z_[4]; WW,HH,SPP_=[int(q) for q in Z_[5:8]]
    src=open(RG+'shop.py').read().split("if MODE=='look':")[0]; src=src.replace("exec(compile(open(RG+'wheels.py')","exec(compile(open(RG+'body.py').read(),'body','exec')); exec(compile(open(RG+'wheels.py')")
    L_=src.split('\n'); i=[k for k,l in enumerate(L_) if l.startswith('LX=-1.55')][0]; j=[k for k,l in enumerate(L_) if l.startswith('# floor paint')][0]; src='\n'.join(L_[:i+1]+L_[j:]) # no lift in front of the truck
    src=src.replace('OUT,MODE=A_[0],A_[1]','OUT,MODE=OUT_,"look"'); sys.argv=['x',OUT_,'look']; exec(compile(src,'shop','exec'))
    CF=dict(work=dict(paint=(.62,.64,.66),lift=.0635,t='tT',w='w4',k=1.,hide=['bull','pods','rock'],face=(.55,.57,.59)),show=dict(paint=(.20,.22,.245),lift=.152,t='tM',w='w3',k=1.081,hide=['bull'],face=(.80,.82,.84),wh=(.75,.78,.80)))[NAME]
    import re
    for n in KEEPERS:
        old=re.search(r'^(coil|sh|arm|line|tb|rs|tip)S',n) or n in('bumpS','grS'); new=re.search(r'^(coil|sh|arm|line|tb|rs|tip)N',n) or n in('grN','bumpN','bull','bar','pods','rock','flare','step','banner','blkL','blkR') or n[:2]=='tr'
        v=n not in WG and not re.match('shN[pck]',n) and (not old if NEW_ else not new) and not (NEW_ and n in CF['hide'])
        for o in KEEPERS[n]: o.hide_render=not v
    li=CF['lift'] if NEW_ else -.024; R_=.4675*CF['k'] if NEW_ else .416; Z0=R_-WR; UP=['cab','hood','face','grS','grN','shNrL','shNrR','bumpS','bumpN','bull','bar','pods','rock','flare','bed','gate','bumpR','frame','engine','tipS','tipN','marks','banner','step','sway','shSuL','shSuR','shNuL','shNuR','leafL','leafR','rsSuL','rsSuR','rsNuL','rsNuR','trbL','trbR']
    for n in KEEPERS:
        if n not in WG: G[n].location.z=Z0+(li if n in UP else 0)
        if re.match('coil',n): k=1+li/(CTOP-CBOT); G[n].scale=(1,1,k); G[n].location.z=Z0+CBOT*(1-k)
        if n[:3]=='blk': G[n].scale=(1,1,max(.001,li+.004)); G[n].location.z=Z0+.505
    for e in mount(CF['t'] if NEW_ else 'tS',CF['w'] if NEW_ else 'wS',y=.862 if NEW_ else .85):
        e.location.z=R_; k=CF['k'] if NEW_ else 1; e.scale=(k,k,k)
        for o in e.children: o.hide_render=False
    I=PAINT.node_tree.nodes['Principled BSDF'].inputs
    for l in list(I['Base Color'].links)+list(I['Roughness'].links): PAINT.node_tree.links.remove(l)
    I['Base Color'].default_value=(*CF['paint'],1); I['Roughness'].default_value=.30; I['Metallic'].default_value=.55 if NAME=='show' else 0; I['Coat Weight'].default_value=1; I['Coat Roughness'].default_value=.03
    if NEW_:
        q=WFACE.node_tree.nodes['Principled BSDF'].inputs; [WFACE.node_tree.links.remove(l) for l in list(q['Base Color'].links)]; q['Base Color'].default_value=(*CF['face'],1)
        if 'wh' in CF: q=WPAINT.node_tree.nodes['Principled BSDF'].inputs; [WPAINT.node_tree.links.remove(l) for l in list(q['Base Color'].links)+list(q['Roughness'].links)]; q['Base Color'].default_value=(*CF['wh'],1); q['Metallic'].default_value=1; q['Roughness'].default_value=.10
        for m,e in ((LED,7),(LBAR,9 if NAME=='show' else 0),(FOG,9 if NAME=='show' else 0),(AMB,2)): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=e
        if NAME=='show': [area((x,0,.62+Z0),(x,0,0),(.5,.9),16,(.05,.22,1.)) for x in(-.3,-2.0,-3.6)]
    s=-1 if NAME=='work' else 1; CAM={('work','wide'):((4.9,-3.75,1.30),(-1.35,-.05,.98),33),('work','tall'):((5.6,-2.55,1.35),(-1.0,-.05,1.0),47),('show','wide'):((4.75,3.95,1.05),(-1.35,.05,1.02),33),('show','tall'):((5.6,2.75,1.1),(-1.,.05,1.08),45)}[NAME,FR]
    area((3.6,s*-5.2,3.4) if 0 else (4.2,s*5.4,3.6),(-1.5,0,1),(5,.6),190,(.95,.97,1.)); area((7.4,s*1.5,2.6),(0,0,1.),(1.6,1.6),120,(1.,.95,.88))
    cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cam.location=CAM[0]; cam.rotation_euler=(Vector(CAM[1])-Vector(CAM[0])).to_track_quat('-Z','Y').to_euler(); cd.sensor_fit='HORIZONTAL'; cd.lens=CAM[2]; cd.dof.use_dof=False
    p=f'{OUT_}/{NAME}-{NEW_}-{FR}.png'; ex=.75
else:
    WW,SPP_=int(Z_[2]),int(Z_[3]); sys.argv=['x','x','s','0','0']
    for f in ('rig.py','wheels.py'): exec(compile(open(RG+f).read(),f,'exec'))
    for n in G:
        for o in G[n].children: o.hide_render=True
    Wd=bpy.data.worlds.new('w'); S.world=Wd; Wd.use_nodes=True; t=Wd.node_tree; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load('/tmp/work/md/studio.exr'); t.links.new(e.outputs[0],t.nodes['Background'].inputs[0]); cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.type='ORTHO'
    def lamp(loc,to,size,en,col=(1,1,1)): l=bpy.data.lights.new('a','AREA'); l.shape='DISK'; l.size=size; l.energy=en; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
    if WHAT_=='tire':
        for n in ('tM','w1'):
            for o in G[n].children: o.hide_render=False
            G[n].location=(0,0,0)
        # even light from the camera's side, so it still looks right while it turns
        cd.ortho_scale=.4675*2*1.012; cam.location=(0,3,0); cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler(); HH=WW; lamp((0,3.2,0),(0,0,0),2.6,34); t.nodes['Background'].inputs[1].default_value=.10; p=OUT_+'/tire.png'; ex=.35
    else:
        for n in ('trL','trbL'):
            for o in G[n].children: o.hide_render=False
        pts=[o.matrix_world@Vector(c) for n in('trL','trbL') for o in G[n].children for c in o.bound_box]; bpy.context.view_layer.update(); pts=[o.matrix_world@Vector(c) for n in('trL','trbL') for o in G[n].children for c in o.bound_box]; lo=[min(q[i] for q in pts) for i in range(3)]; hi=[max(q[i] for q in pts) for i in range(3)]; c_=Vector([(a+b)/2 for a,b in zip(lo,hi)]); print(lo,hi)
        s=-1 if c_.y<0 else 1; cam.location=c_+Vector((.9,s*4,1.15)); cam.rotation_euler=(c_-cam.location).to_track_quat('-Z','Y').to_euler(); cd.ortho_scale=(hi[0]-lo[0])*1.06; HH=int(WW*.40); lamp(c_+Vector((-1.5,s*2.2,2.2)),c_,.9,46); lamp(c_+Vector((2.2,s*1.5,.6)),c_,.5,26,(.7,.85,1)); t.nodes['Background'].inputs[1].default_value=.12; p=OUT_+'/bar.png'; ex=.6
    S.render.film_transparent=True
r=S.render; r.engine='CYCLES'; y=S.cycles; y.device='CPU'; y.samples=SPP_; y.use_adaptive_sampling=True; y.adaptive_threshold=.03; y.use_denoising=True; y.denoiser='OPENIMAGEDENOISE'; y.max_bounces=6; y.sample_clamp_indirect=4; r.resolution_x,r.resolution_y=WW,HH; r.resolution_percentage=100; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA' if WHAT_!='ba' else 'RGB'; r.filepath=p; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=ex; bpy.ops.render.render(write_still=True); print('DONE',p)
