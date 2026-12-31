"""The opening hall: a dark steel bay with a lit sign panel at the end, two finished trucks waiting left and right. The page puts the official logo on the panel.
python hero.py OUT BLENDS_DIR wide|tall [percent] [samples]     also prints where the panel sits in the picture"""
import sys,os
A=sys.argv; OUT,BL,SH=A[1:4]; PC=int(A[4]) if len(A)>4 else 100; SPP=int(A[5]) if len(A)>5 else 48
sys.argv=['shop.py',OUT,BL,str(PC),str(SPP)]; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'shop.py')).read(); exec(compile(src[:src.index('# ---------- hall. The visitor')],'shop','exec'))
T=SH=='tall'
FLR=M('floor2',(.026,.027,.030),.20,0,.30,.55); REDL=M('redl',(1,.02,.03),.5,0,0,1,(1,.018,.03),26); PAN=M('pan',(1,1,1),.6,0,0,1,(.93,.965,1.),3.1); t=PAN.node_tree; b=t.nodes['Principled BSDF']; tc=t.nodes.new('ShaderNodeTexCoord'); vm=t.nodes.new('ShaderNodeVectorMath'); vm.operation='MULTIPLY'; ln=t.nodes.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; mr=t.nodes.new('ShaderNodeMapRange'); lp=t.nodes.new('ShaderNodeLightPath'); mr2=t.nodes.new('ShaderNodeMapRange'); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'
vm.inputs[1].default_value=(1/(6.7 if not T else 4.45),0,1/(1.52 if not T else 1.12)); mr.inputs[1].default_value=.1; mr.inputs[2].default_value=1.42; mr.inputs[3].default_value=2.3; mr.inputs[4].default_value=.62; mr2.inputs[3].default_value=.40; mr2.inputs[4].default_value=1. # softer in the floor than to the eye
t.links.new(tc.outputs['Object'],vm.inputs[0]); t.links.new(vm.outputs[0],ln.inputs[0]); t.links.new(ln.outputs['Value'],mr.inputs[0]); t.links.new(lp.outputs['Is Camera Ray'],mr2.inputs[0]); t.links.new(mr.outputs[0],mu.inputs[0]); t.links.new(mr2.outputs[0],mu.inputs[1]); t.links.new(mu.outputs[0],b.inputs['Emission Strength']); b.inputs['Base Color'].default_value=(.02,.02,.02,1)
FR=M('fr',(.05,.052,.058),.32,.9,.2,30); W2=M('w2',(.040,.043,.050),.62,.25,.5,2.2); TB=M('tb2',(1,1,1),.5,0,0,1,(.88,.94,1),11)
D=13. ; PWx,PWz=(6.7,1.52) if not T else (4.45,1.12); PZ=4.7 if not T else 6.2 # panel half sizes and height
box(-30,30,-14,D+.4,-.2,0,FLR,0); box(-30,30,D,D+.2,0,12,W2,0); box(-30,30,-14,D,11.2,11.4,DK,0)
for s in(-1,1): box(s*13.4,s*13.6,-14,D,0,12,W2,0)
# corrugated wall
for i in range(-52,53): x=i*.26; box(x-.055,x+.055,D-.05,D,.0,11.2,W2,.01)
# the sign: a light box in a steel frame
box(-PWx,PWx,D-.62,D-.58,PZ-PWz,PZ+PWz,PAN,0); box(-PWx-.10,PWx+.10,D-.58,D-.10,PZ-PWz-.10,PZ+PWz+.10,FR,.02)
for s in(-1,1): box(-PWx-.12,PWx+.12,D-.68,D-.56,PZ+s*(PWz+.06)-.06,PZ+s*(PWz+.06)+.06,FR,.02); box(s*(PWx+.06)-.06,s*(PWx+.06)+.06,D-.68,D-.56,PZ-PWz-.12,PZ+PWz+.12,FR,.02)
for x in ((-4,-1.4,1.4,4) if not T else (-3,3)): rod((x,D-.35,PZ+PWz+.1),(x,D-.35,11.2),.035,STEEL)
# steel
for y in (-6,-1.5,3,7.5,11.6):
    for s in(-1,1):
        X=s*(8.4 if not T else 5.0); ibeam((X,y,0),(X,y,11.2),.44,.36,STEEL,(0,1,0)); box(X-.42,X+.42,y-.42,y+.42,0,.06,STEEL,.01)
        for q in(-.24,.24): box(X-.18,X+.18,y+q-.004,y+q+.004,.06,1.3,YEL,0)
    ibeam((-13.4,y,9.4),(13.4,y,9.4),.6,.3,STEEL); ibeam((-13.4,y,8.2),(13.4,y,8.2),.26,.2,STEEL)
    for i in range(-6,7): a=i*2.05; rod((a-1.02,y,8.3),(a,y,9.2),.05,STEEL,8); rod((a,y,9.2),(a+1.02,y,8.3),.05,STEEL,8)
for s in(-1,1): X=s*(8.4 if not T else 5.0); ibeam((X,-14,6.9),(X,D,6.9),.46,.24,STEEL)
for y in (-4,.8,5.4,9.6):
    for x in ((-5.6,0,5.6) if not T else (-3.1,3.1)): box(x-1.6,x+1.6,y-.05,y+.05,7.86,7.93,TB,0); box(x-1.65,x+1.65,y-.11,y+.11,7.93,8.04,DK,0)
# red lines low on the columns' side and under the sign
for s in(-1,1): X=s*(8.4 if not T else 5.0); box(X-s*.42-.02,X-s*.42+.02,-14,D-.8,.10,.14,REDL,0)
box(-PWx,PWx,D-.60,D-.57,PZ-PWz-.30,PZ-PWz-.262,REDL,0)
if not T: truck('d',-8.6,4.6,-pi/2+.52); truck('s',8.7,4.9,-pi/2-.50)
else: truck('t',-5.4,6.6,-pi/2+.42); truck('s',5.5,6.8,-pi/2-.42)
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False
area((0,-3,7.6),(0,4,0),(9,.5),210,(.9,.95,1)); X=8.6 if not T else 5.5
for s in(-1,1): area((s*(X-1),1.2,7.4),(s*X,5,0),(4.5,.4),330,(.92,.96,1)); area((s*(X+3.6),8.5,3.2),(s*X,4.5,1),(.4,4),260,(1,.10,.08)); area((s*(X-4),.2,2.2),(s*X,4,1.),(2.4,.3),42,(.8,.9,1))
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.02,.023,.028,1); W.node_tree.nodes['Background'].inputs[1].default_value=.35
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.sensor_width=36; cd.sensor_fit='HORIZONTAL'
RX,RY=(2560,1440) if not T else (1296,2304)
if not T: cam.location=(0,-10.8,1.75); cd.lens=31; cd.shift_y=-.004; cam.rotation_euler=(pi/2,0,0)
else: cam.location=(0,-13.2,1.75); cd.lens=71; cd.shift_y=-.085; cam.rotation_euler=(pi/2,0,0)
S.render.resolution_x,S.render.resolution_y=RX,RY; S.render.resolution_percentage=PC
from bpy_extras.object_utils import world_to_camera_view as wcv
bpy.context.view_layer.update(); a=wcv(S,cam,Vector((-PWx,D-.62,PZ+PWz))); b=wcv(S,cam,Vector((PWx,D-.62,PZ-PWz))); print('PANEL',SH,[round(v*100,3) for v in (a.x,1-a.y,b.x,1-b.y)],flush=True)
if os.environ.get('WHERE'): sys.exit()
c=S.cycles; S.render.engine='CYCLES'; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.sample_clamp_indirect=3
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.1; S.render.image_settings.file_format='PNG'; S.render.filepath=f'{OUT}/hero_{SH}.png'; bpy.ops.render.render(write_still=True); print('DONE',flush=True)
