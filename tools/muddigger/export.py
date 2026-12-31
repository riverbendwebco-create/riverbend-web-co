"""Real 3D models for the web, made from rig.py, body.py and wheels.py.
python export.py OUT set [atlas size] [bake samples]      sets: core (truck and running gear) | sus (stock and lifted suspension) | acc (bolt on parts) | whl (wheels and tires)
Each part is its own named object, joined by material. UV 0 = meters, UV 1 = baked soft shadow."""
import sys,os,re,math
AOUT,AWHAT=sys.argv[1:3]; BR_=AWHAT[2:] if AWHAT[:2]=='b-' else 'ford'; ASZ=int(sys.argv[3]) if len(sys.argv)>3 else 2048; ASP=int(sys.argv[4]) if len(sys.argv)>4 else 48; sys.argv=['x','x','s','0','0']
RG='/home/claude/riverbend-web-co/tools/muddigger/'
for f in ('rig.py','body.py','wheels.py'): exec(compile(open(RG+f).read(),f,'exec'))
OUT,WHAT,SZ,SP=AOUT,AWHAT,ASZ,ASP
import bpy,bmesh
import numpy as np
from mathutils import Vector
BODY=['cab','hood','face','bed','gate','bumpR','frame','engine']
SETS=dict(core=['axf','axr','steer','drag','stab','sway','shaftf','leafL','leafR'],
 sus=[n for n in G if re.match('(coil|sh[SN]|arm|line|tb[SN]|rs[SN])',n)],acc=['bumpN','bull','bar','pods','rock','step','trL','trR','trbL','trbR','blkL','blkR','tipS','tipN'],whl=['tM','tT','tS','w1','w2','w3','w4','w5','wS'])
for b_ in BRANDS: SETS['b-'+b_]=BODY+['grS','grN','bumpS','marks','banner','flare','shaft']
TRUCK=WHAT[:2]=='b-'
want=[n for n in SETS[WHAT] if n in G and G[n].children]; FAM={}
def fam(n): return ('N' if n in('grN','flare','banner') else 'core') if TRUCK else 'core' if WHAT=='core' else ('S' if re.match('(coil|sh|arm|line|tb|rs)S',n) else 'N') if WHAT=='sus' else n
# the rear axle of each truck sits where that truck wants it: stretch the chassis between cab and axle
def stretch(me):
    if not DX: return
    for v in me.vertices: x=v.co.x; v.co.x=x-DX*min(1,max(0,(-2.0-x)/1.0))
for n in want: FAM.setdefault(fam(n),[]).append(n)
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); new=[]
from mathutils.bvhtree import BVHTree
import random as rn
def face_out(ms):
    ms=[m for m in ms if not m.get('exact')]
    if not ms: return
    face_out_(ms)
def face_out_(ms):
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
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); stretch(me) if TRUCK and n in('frame','engine','shaft') else None
        if o.data.get('exact'): me['exact']=1
        k=o.data.materials[0].name if o.data.materials else 'grey'
        pass
        by.setdefault(k,[]).append(me)
    face_out([x for v in by.values() for x in v])
    for x in [x for v in by.values() for x in v]:
        k=len(x.loops); q=np.empty(k*3,'f4'); x.corner_normals.foreach_get('vector',q)
        if 'custom_normal' in x.attributes: x.attributes.remove(x.attributes['custom_normal'])
        x.attributes.new('custom_normal','FLOAT_VECTOR','CORNER').data.foreach_set('vector',q)
    for m,ms in by.items():
        obs=[]
        for me in ms:
            q=bpy.data.objects.new('q',me); S.collection.objects.link(q); obs.append(q); q.data.materials.clear(); q.data.materials.append(bpy.data.materials[m])
        with bpy.context.temp_override(active_object=obs[0],selected_objects=obs,selected_editable_objects=obs): bpy.ops.object.join()
        o=obs[0]; o.name=f'{n}__{m}'; new.append((n,o))
if TRUCK: # everything that never moves on its own becomes one part, one mesh per material
    by={}; rest=[]
    for n,o in new: (by.setdefault(o.name.split('__')[1].split('.')[0],[]) if n in BODY else rest).append(o if n in BODY else (n,o))
    new=rest
    for m,obs in by.items():
        with bpy.context.temp_override(active_object=obs[0],selected_objects=obs,selected_editable_objects=obs): bpy.ops.object.join() if len(obs)>1 else None
        o=obs[0]; o.name=f'body__{m}'; new.append(('body',o))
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
        if fam(q)==n and not re.search('__(glass|lens)',o.name): c=o.copy(); c.data=o.data.copy(); c.data.uv_layers['AO'].active=True; c.data.uv_layers['AO'].active_render=True; S.collection.objects.link(c); c.hide_render=False; cp.append(c)
    with bpy.context.temp_override(active_object=cp[0],selected_objects=cp,selected_editable_objects=cp): bpy.ops.object.join()
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT'); cp[0].select_set(True); bpy.context.view_layer.objects.active=cp[0]; bpy.ops.object.bake(type='AO'); bpy.data.objects.remove(cp[0]); print('bake',n,flush=True)
im.filepath_raw=f'{OUT}/{WHAT}_ao.png'; im.file_format='PNG'; im.save()
# export: plain named materials (the viewer dresses them), z up turned to y up by the exporter
for m in bpy.data.materials:
    if m.use_nodes: m.node_tree.nodes.clear()
for _,o in new: o.hide_render=False; o.select_set(True); o.data.uv_layers[0].active=True
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{WHAT}.glb',export_format='GLB',use_selection=True,export_materials='PLACEHOLDER',export_normals=True,export_texcoords=True,export_apply=False,export_yup=True,export_animations=False); print('DONE',flush=True)
