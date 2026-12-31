"""Real 3D models for the showroom viewer, made from the same trucks as truck.py.
python glb.py OUT body(d|s|p|t|base) [atlas size] [bake samples]
base = cab, hood, bumper, chassis, driveline, engine, tanks, wheels (shared by all four). d s p t = only what is built on it.
Each part is its own named object, joined by material. UV 0 = meters (for repeating surface detail), UV 1 = baked soft shadow (AO) atlas. (free: pip install bpy)"""
import sys,os,re,math
OUT,WHAT=sys.argv[1:3]; SZ=int(sys.argv[3]) if len(sys.argv)>3 else 2048; SP=int(sys.argv[4]) if len(sys.argv)>4 else 48
KEEP=sys.argv; sys.argv=['truck.py',OUT,'s' if WHAT=='base' else WHAT,'0','0']
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'truck.py')).read()
def rep(a,b,n=1):
    global src
    assert a in src,a[:60]; src=src.replace(a,b,n)
# finer parts than the pictures needed
rep("# engine and transmission between the rails\n","use('engine')\n")
rep("rod((-1.20,0,.82),(-2.6,0,.74)","use('drive')\nrod((-1.20,0,.82),(-2.6,0,.74)")
rep("o=box(-2.32,-3.42,.52,.94,.44,.78,PLAST,.07,5);","use('tank'); o=box(-2.32,-3.42,.52,.94,.44,.78,PLAST,.07,5);")
rep("box(-2.36,-2.92,-.52,-.92,.46,.78,PLAST,.03);","use('batt'); box(-2.36,-2.92,-.52,-.92,.46,.78,PLAST,.03);")
rep("    use('doors')\n    def drs(s):\n","    def drs(s):\n        use('doorsL' if s>0 else 'doorsR')\n")
rep("    for s in(-1,1):\n        box(-2.46,-3.38,s*.66","    for s in(-1,1):\n        use('boxL' if s>0 else 'boxR')\n        box(-2.46,-3.38,s*.66")
rep("    def tb(s):\n","    def tb(s):\n        use('boxL' if s>0 else 'boxR')\n"); rep("mir(tb); fenders()","mir(tb); use('fend'); fenders()")
if WHAT=='s':
    i=src.index("if KIND=='s':\n    subframe()"); j=src.index("if KIND=='p':\n    subframe()"); src=src[:i]+open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'service.py')).read()+src[j:]
a=src.index('# ---------- the hall'); b=src.index('# cuts are made for good'); c=src.index('# ---------- how it comes apart')
exec(compile(src[:a]+src[b:c],'truck','exec'))
# ---------- extra detail that only the close-up 3D needs (seen on Monroe's own product photos: grab handles, round lamps, deck rails, rack slats)
if WHAT=='t':
    use('body')
    for q in (-1,1):
        tube([(-2.52,q*1.15,1.09),(-2.53,q*1.15,1.20),(-2.60,q*1.15,1.245),(-3.2,q*1.15,1.25),(-5.0,q*1.15,1.25),(-5.62,q*1.15,1.245),(-5.70,q*1.15,1.20),(-5.71,q*1.15,1.09)],.024,ALU,12,8)
        for x in (-3.15,-3.80,-4.45,-5.10): box(x-.045,x+.045,q*1.135,q*1.165,1.085,1.24,ALU,.008)
    for y in (-.10,0,.10): lathe([(.026,0),(.026,-.012),(0,-.016)],(-5.80,y,1.03),'x',TAIL,20)
    box(-5.895,-5.907,-.78,.78,.72,.80,PLATE,.004)
    use('head')
    for i in range(6): box(-2.375,-2.335,-1.0,1.0,1.70+.075*i,1.735+.075*i,ALU,.006,2,(0,math.radians(24),0))
if WHAT=='p':
    use('body')
    for q in (-1,1): lathe([(.05,0),(.05,-.012),(.04,-.018),(0,-.02)],(-5.905,q*1.02,1.0),'x',TAIL,30); lathe([(.05,0),(.05,-.012),(.04,-.018),(0,-.02)],(-5.905,q*.88,1.0),'x',LED,30)
    use('head')
    for i in range(5): box(-2.375,-2.33,-1.10,1.10,1.24+.055*i,1.262+.055*i,BODYB,.004)
if WHAT=='d':
    use('gate')
    for q in (-1,1):
        box(-5.70,-5.80,q*1.0,q*1.06,1.84,1.92,BLACK,.012); tube([(-5.80,q*.98,1.86),(-5.84,q*.97,1.70),(-5.82,q*.99,1.50),(-5.80,q*.97,1.30)],.010,CHR,8,8); lathe([(.034,0),(.034,-.012),(0,-.016)],(-5.80,q*.90,1.20),'x',TAIL,24)
import bpy,bmesh
from mathutils import Vector
BASE={'wf','wfr','wr','wrr','chassis','engine','drive','tank','batt','cab','hood','bumper'}
want=[n for n in G if (n in BASE)==(WHAT=='base') and G[n].children]
FAM={}
for n in want: FAM.setdefault(n.split('-')[0],[]).append(n)
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); new=[]
from mathutils.bvhtree import BVHTree
import random as rn
def face_out(ms):
    """closed shapes: normals outward. Open sheets: toward the side with more room, so the baked shadow lands on the side people see"""
    V=[];F=[];open_=[]
    for me in ms:
        b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); op=any(not e.is_manifold for e in b.edges); b.to_mesh(me); b.free(); k=len(V); V+=[v.co.copy() for v in me.vertices]; F+=[[k+i for i in p.vertices] for p in me.polygons]
        if op: open_.append(me)
    t=BVHTree.FromPolygons(V,F); r=rn.Random(3); D=[Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized() for _ in range(18)]
    for me in open_:
        s=0; P=list(me.polygons); P=P[::max(1,len(P)//50)]
        for p in P:
            for d in D:
                for q in (1,-1):
                    n=p.normal*q; e=d if d.dot(n)>0 else -d
                    if t.ray_cast(p.center+n*.004,e,.8)[0] is not None: s+=q
        if s>0: me.flip_normals()
for n in want:
    by={}
    for o in G[n].children:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
        k=o.data.materials[0].name if o.data.materials else 'grey'
        if WHAT=='t' and n in('body','head','boxL','boxR') and k=='bodyblack': k='alu' # brushed aluminum tow body
        by.setdefault(k,[]).append(me)
    face_out([x for v in by.values() for x in v])
    for m,ms in by.items():
        obs=[]
        for me in ms:
            q=bpy.data.objects.new('q',me); S.collection.objects.link(q); obs.append(q); q.data.materials.clear(); q.data.materials.append(bpy.data.materials[m])
        with bpy.context.temp_override(active_object=obs[0],selected_objects=obs,selected_editable_objects=obs): bpy.ops.object.join()
        o=obs[0]; o.name=f'{n}__{m}'; new.append((n,o))
for o in list(S.objects):
    if o not in [q for _,q in new]: bpy.data.objects.remove(o)
tri=0
for n,o in new:
    me=o.data; b=bmesh.new(); b.from_mesh(me); bmesh.ops.dissolve_degenerate(b,dist=1e-5,edges=b.edges); bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>4]); b.to_mesh(me); b.free(); me.calc_loop_triangles(); k=len(me.loop_triangles); tri+=k
    u=me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    for l in list(me.uv_layers)[1:]: me.uv_layers.remove(l)
    u=me.uv_layers[0]
    for p in me.polygons:
        ax=max(range(3),key=lambda i:abs(p.normal[i])); i,j=[(1,2),(0,2),(0,1)][ax]
        for li in p.loop_indices: v=me.vertices[me.loops[li].vertex_index].co; u.data[li].uv=(v[i],v[j])
    me.uv_layers.new(name='AO'); me.uv_layers['AO'].active=True
    print(n,o.name,k,flush=True)
print('TRI',tri,'objects',len(new),flush=True)
if os.environ.get('COUNT'): sys.exit()
bpy.ops.object.select_all(action='DESELECT')
for _,o in new: o.select_set(True)
bpy.context.view_layer.objects.active=new[0][1]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0012,area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); print('uv',flush=True)
im=bpy.data.images.new('ao',SZ,SZ); im.generated_color=(1,1,1,1)
for m in bpy.data.materials:
    if not m.use_nodes: continue
    t=m.node_tree; x=t.nodes.new('ShaderNodeTexImage'); x.image=im; t.nodes.active=x
S.render.engine='CYCLES'; cy=S.cycles; cy.device='CPU'; cy.samples=SP; S.render.bake.margin=3; S.render.bake.use_clear=False
S.world=bpy.data.worlds.new('w'); S.world.light_settings.distance=.55
for n in FAM: # one joined copy per family: far quicker than baking a hundred small pieces one by one
    cp=[]
    for q,o in new:
        o.hide_render=True; o.select_set(False)
        if q.split('-')[0]==n: c=o.copy(); c.data=o.data.copy(); c.data.uv_layers['AO'].active=True; c.data.uv_layers['AO'].active_render=True; S.collection.objects.link(c); c.hide_render=False; cp.append(c)
    with bpy.context.temp_override(active_object=cp[0],selected_objects=cp,selected_editable_objects=cp): bpy.ops.object.join()
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT'); cp[0].select_set(True); bpy.context.view_layer.objects.active=cp[0]; bpy.ops.object.bake(type='AO'); bpy.data.objects.remove(cp[0]); print('bake',n,flush=True)
im.filepath_raw=f'{OUT}/{WHAT}_ao.png'; im.file_format='PNG'; im.save()
# export: plain named materials (the viewer dresses them), z up turned to y up by the exporter
for m in bpy.data.materials:
    if m.use_nodes: m.node_tree.nodes.clear()
for _,o in new: o.hide_render=False; o.select_set(True); o.data.uv_layers[0].active=True
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{WHAT}.glb',export_format='GLB',use_selection=True,export_materials='PLACEHOLDER',export_normals=True,export_texcoords=True,export_apply=False,export_yup=True,export_animations=False); print('DONE',flush=True)
