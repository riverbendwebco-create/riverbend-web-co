"""The upfit shop for the assembly story: crane bay, benches, tool storage, neighbouring trucks and a big overhead door to the yard. One wide picture from a fixed point, laid back onto simple copies of the same walls, posts and floor in the browser.
python floor.py OUT BLENDS PROPS what [percent] [samples]
what: shop = the hall under its own lights (door open, outside dark) · day = only the daylight that comes in · yard = close picture of the doorway and what is outside · penv / denv = what a truck reflects, shop and day · proxy = the simple walls as a .glb"""
import sys,os
A=sys.argv; OUT,BL,PR,WHAT=A[1:5]; PC=int(A[5]) if len(A)>5 else 100; SPP=int(A[6]) if len(A)>6 else 40
sys.argv=['shop.py',OUT,BL,str(PC),str(SPP)]; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'shop.py')).read(); exec(compile(src[:src.index('# ---------- hall. The visitor')],'shop','exec'))
WHAT=A[4]
import bmesh,math
from math import pi
CAM=Vector((-11.9,-8.0,2.35)); YAW=33.; PITCH=1.5; HF=100.; RX,RY=3072,1872
PROX=[] # (kind, numbers) simple shapes for the browser
_box=box
def pbox(x0,x1,y0,y1,z0,z1): PROX.append((x0,x1,y0,y1,z0,z1))
def B(x0,x1,y0,y1,z0,z1,m,bv=.006,rot=None): pbox(x0,x1,y0,y1,z0,z1); return _box(x0,x1,y0,y1,z0,z1,m,bv,rot)
TEX=os.path.dirname(PR.rstrip('/'))+'/tex'
def photo(n,diff,rough=None,nor=None,scale=.25,tint=(1,1,1),ro=(0.,1.),bump=.6):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; c=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; t.links.new(c.outputs['Object'],mp.inputs[0])
    def im(p,cs): x=t.nodes.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(p); x.image.colorspace_settings.name=cs; x.projection='BOX'; x.projection_blend=.2; t.links.new(mp.outputs[0],x.inputs[0]); return x
    d=im(diff,'sRGB'); mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(*tint,1); t.links.new(d.outputs[0],mx.inputs[6]); t.links.new(mx.outputs[2],b.inputs['Base Color'])
    if rough: r=im(rough,'Non-Color'); q=t.nodes.new('ShaderNodeMapRange'); q.inputs[3].default_value,q.inputs[4].default_value=ro; t.links.new(r.outputs[0],q.inputs[0]); t.links.new(q.outputs[0],b.inputs['Roughness'])
    if nor: r=im(nor,'Non-Color'); u=t.nodes.new('ShaderNodeNormalMap'); u.inputs[0].default_value=bump; t.links.new(r.outputs[0],u.inputs[1]); t.links.new(u.outputs[0],b.inputs['Normal'])
    return m
FL=photo('hfloor',TEX+'/hc_diff.jpg',TEX+'/hc_rough.jpg',TEX+'/hc_nor_gl.jpg',.155,(1.75,1.73,1.68),(.26,.60),.22)
def worn(m):
    # traffic wear, tire marks and old oil: darker and a little smoother in soft patches
    t=m.node_tree; b=t.nodes['Principled BSDF']; c=t.nodes.new('ShaderNodeTexCoord'); l=b.inputs['Base Color'].links[0].from_socket; last=l
    for sc,lo,hi,k,st in ((.35,.45,.72,.30,(1,1,1)),(1.6,.60,.70,.45,(1,1,1)),(1.1,.56,.70,.38,(.07,1.6,1))):
        mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; t.links.new(c.outputs['Object'],mp.inputs[0]); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.62; t.links.new(mp.outputs[0],n.inputs['Vector']); q=t.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value=lo; q.inputs[2].default_value=hi; q.inputs[3].default_value=0; q.inputs[4].default_value=k; t.links.new(n.outputs[0],q.inputs[0]); x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; t.links.new(q.outputs[0],x.inputs[0]); t.links.new(last,x.inputs[6]); x.inputs[7].default_value=(.030,.029,.028,1); last=x.outputs[2]
    t.links.new(last,b.inputs['Base Color'])
worn(FL)
APR=photo('apron',TEX+'/hc_diff.jpg',TEX+'/hc_rough.jpg',TEX+'/hc_nor_gl.jpg',.11,(.80,.79,.76),(.6,.95),.6)
WHT=M('whitewall',(.42,.43,.44),.55,.1,.25,3); LOW=M('lowwall',(.13,.14,.155),.5,.2,.3,3); ROOF=M('roof',(.34,.35,.36),.6,.2,.2,4); GSTL=M('gstl',(.30,.315,.335),.42,.45,.3,14); JST=M('jst',(.36,.37,.38),.5,.3,.2,20); BLU=M('blu2',(.018,.075,.30),.34,.15,.15,20,coat=.5); ORG=M('org',(.62,.16,.015),.4,.1,.2,18,coat=.3); GRN=M('grn',(.02,.16,.10),.35,.1,.1,18,coat=.5); LED=M('led2',(1,1,1),.5,0,0,1,(.94,.97,1),13); PAL=M('pallet',(.32,.21,.12),.7,0,.5,9); CARD=M('card',(.34,.23,.14),.75,0,.2,9)
X1,X0=15.,-17.; YP,YN=11.5,-13.; HZ=8.4; DW,DH=2.75,4.7
# floor, walls, roof
_box(X0,X1,YN,YP,-.2,0,FL,0); 
_box(X0-.2,X0,YN,YP,0,HZ,WHT,0); B(X0,X1,YP,YP+.2,0,HZ,WHT,0); _box(X0,X1,YN-.2,YN,0,HZ,WHT,0); _box(X0,X1+.3,YN,YP,HZ,HZ+.15,ROOF,0)
for i in range(int((X1-X0)/.3)): x=X0+.3*i; _box(x,x+.05,YP-.035,YP,2.4,HZ,WHT,.01)
_box(X0,X1,YP-.05,YP,0,2.4,LOW,.004)
# door wall in pieces around the opening
def dw(a,b,c,d,m=WHT): B(X1,X1+.28,a,b,c,d,m,0)
dw(-DW-.0-4.0,-DW,0,HZ); dw(YN,-DW-4.0,0,HZ); dw(DW,YP,0,HZ); dw(-DW,DW,DH,HZ)
for i in range(int((YP-YN)/.3)):
    y=YN+.3*i
    if -DW-.2<y<DW+.1: _box(X1-.035,X1,y,y+.05,DH+.25,HZ,WHT,.01)
    else: _box(X1-.035,X1,y,y+.05,2.4,HZ,WHT,.01)
for a,b in ((YN,-DW-.2),(DW+.2,YP)): _box(X1-.05,X1,a,b,0,2.4,LOW,.004)
for s in(-1,1): B(X1-.09,X1+.02,s*DW-(.16 if s<0 else 0),s*DW+(.16 if s>0 else 0),0,DH+.16,YEL,.01); _box(X1-.16,X1-.09,s*(DW+.03)-.05,s*(DW+.03)+.05,0,HZ-1.2,GSTL,.01)
B(X1-.09,X1+.02,-DW,DW,DH,DH+.16,YEL,.01)
for s in(-1,1): rod((X1-.55,s*(DW+.42),0),(X1-.55,s*(DW+.42),1.15),.095,YEL,24); pbox(X1-.65,X1-.45,s*(DW+.42)-.1,s*(DW+.42)+.1,0,1.15)
rod((X1-.35,-DW-.3,HZ-1.6),(X1-.35,DW+.3,HZ-1.6),.10,GSTL,24); lathe=None
for s in(-1,1): rod((X1-.35,s*(DW-.2),HZ-1.6),(X1-.35,s*(DW+.25),HZ-1.6),.17,STEEL,24)
_box(X1-.30,X1-.1,DW+.55,DW+.85,1.2,1.65,GSTL,.02); _box(X1-.31,X1-.3,DW+.60,DW+.80,1.3,1.55,RED,.004)
# a second, closed door further along, and a walk door
for i in range(7): _box(X1-.075,X1-.03,5.4,9.6,.02+.6*i,.60+.6*i,ALU if 0 else WHT,.02)
for y in (5.32,9.62): _box(X1-.10,X1,y-.08,y+.08,0,4.35,YEL,.01)
_box(X1-.10,X1,5.24,9.7,4.22,4.38,YEL,.01)
_box(X1-.09,X1-.02,-8.9,-7.9,0,2.15,GSTL,.01); _box(X1-.13,X1-.09,-8.85,-8.7,1.0,1.06,CHAIN,.01)
# posts, crane rails, bridge
XS=(-9.9,-2.,5.9,13.6)
for x in XS:
    for y in ((-6.3,6.3) if x>-9 else (6.3,)):
        ibeam((x,y,0),(x,y,HZ-.5),.36,.32,GSTL,(1,0,0)); pbox(x-.18,x+.18,y-.16,y+.16,0,HZ-.5); _box(x-.3,x+.3,y-.3,y+.3,0,.04,GSTL,.01)
        for q in(-.19,.19): _box(x+q-.004,x+q+.004,y-.17,y+.17,.04,1.3,YEL,0); _box(x-.19,x+.19,y+q*.9-.004,y+q*.9+.004,.04,1.3,YEL,0)
for y in (-6.3,6.3): ibeam((X0,y,6.35),(X1,y,6.35),.42,.24,GSTL); pbox(X0,X1,y-.12,y+.12,6.14,6.56); _box(X0,X1,y-.03,y+.03,6.56,6.61,STEEL,0)
for dx in (-.55,.55): ibeam((3.6+dx,-6.5,6.95),(3.6+dx,6.5,6.95),.58,.26,YEL); pbox(3.6+dx-.13,3.6+dx+.13,-6.5,6.5,6.66,7.24)
for y in (-6.4,6.4): _box(2.7,4.5,y-.16,y+.16,6.62,6.85,YEL,.02)
_box(3.0,4.2,1.9,2.9,7.24,7.7,ORG,.04); pbox(3.0,4.2,1.9,2.9,7.24,7.7); rod((3.6,2.4,7.2),(3.6,2.4,4.9),.012,CHAIN); rod((3.68,2.4,7.2),(3.68,2.4,4.9),.012,CHAIN); _box(3.5,3.78,2.32,2.48,4.62,4.92,YEL,.03)
# hoist trolley on the bridge: drum, motor, hook block, festoon cable
_box(3.25,3.95,-1.15,-.35,7.05,7.5,BLU,.05); rod((3.2,-.75,7.0),(4.0,-.75,7.0),.17,BLU,28); [rod((3.6+q,-.75,7.0),(3.6+q,-.75,6.05),.012,CHAIN,8) for q in(-.10,.10)]; _box(3.46,3.74,-.86,-.64,5.80,6.06,YEL,.05)
for i in range(9): 
    y=-5.8+.55*i; [rod((4.42,y+.55*j/6,6.62-.30*math.sin(pi*j/6)),(4.42,y+.55*(j+1)/6,6.62-.30*math.sin(pi*(j+1)/6)),.012,DK,6) for j in range(6)]
# conduit, trays, panels and signs along the far wall
for z,rr_ in ((3.05,.028),(3.14,.020),(3.22,.020)): rod((X0,YP-.09,z),(X1-.1,YP-.09,z),rr_,GSTL,10)
for x in range(-15,15,4): rod((x,YP-.09,3.05),(x,YP-.09,1.6),.018,GSTL,8); _box(x-.16,x+.16,YP-.20,YP-.05,1.25,1.65,GSTL,.01)
_box(X0,X1,YP-.55,YP-.25,5.05,5.10,GSTL,.004); [_box(X0,X1,YP-q-.01,YP-q+.01,5.05,5.16,GSTL,.002) for q in(.25,.55)]; [rod((X0,YP-.30-.05*i,5.13),(X1,YP-.30-.05*i,5.13),.02,DK,6) for i in range(5)]
for x in (-9.2,.0,7.6): _box(x-.45,x+.45,YP-.32,YP-.05,1.0,2.3,GSTL,.015); _box(x-.40,x+.40,YP-.335,YP-.32,1.06,2.24,GSTL,.008); _box(x+.28,x+.32,YP-.36,YP-.335,1.55,1.75,DK,.004)
for x in (-5.9,5.1): rod((x,YP-.18,.95),(x,YP-.18,1.45),.075,RED,20); rod((x,YP-.18,1.45),(x,YP-.18,1.55),.02,DK,10); _box(x-.16,x+.16,YP-.06,YP-.045,1.65,2.05,RED,.003)
# roof joists and lights
for x in range(-16,16,2):
    for z in (HZ-.12,HZ-.68): _box(x-.035,x+.035,YN,YP,z-.03,z+.03,JST,0)
    for i in range(24): y=YN+1.0*i; rod((x,y,HZ-.66),(x,y+.5,HZ-.14),.014,JST,6); rod((x,y+.5,HZ-.14),(x,y+1.0,HZ-.66),.014,JST,6)
for y in (-9.8,-3.2,3.2,9.2): ibeam((X0,y,HZ-.92),(X1,y,HZ-.92),.4,.2,JST)
LT=[(x,y) for x in (-13.5,-8.5,-3.5,1.5,6.5,11.5) for y in (-9.2,-3.4,2.4,8.2)]
for x,y in LT: _box(x-.62,x+.62,y-.16,y+.16,HZ-1.24,HZ-1.20,LED,0); _box(x-.66,x+.66,y-.19,y+.19,HZ-1.20,HZ-1.10,GSTL,.01)
rod((X0,9.9,HZ-1.4),(X1,9.9,HZ-1.4),.30,ALU,32); [rod((x,9.9,HZ-1.4),(x+.12,9.9,HZ-1.4),.325,ALU,32) for x in range(-16,15,3)]
for i in range(3): rod((X0,-6.9+.12*i,HZ-1.3),(X1,-6.9+.12*i,HZ-1.3),.03,ALU,10)
# saw cuts in the slab
for i in range(-3,4): _box(X0+17+4.6*i-.006,X0+17+4.6*i+.006,YN,YP,0,.0008,DK,0)
for i in range(-2,3): _box(X0,X1,4.6*i+1.1-.006,4.6*i+1.1+.006,0,.0008,DK,0)
# painted lines
for y in (-3.35,3.35): _box(X0,X1-.1,y-.05,y+.05,0,.0015,LINE,0)
for x in (-9.0,3.4): _box(x-.05,x+.05,-3.35,3.35,0,.0015,LINE,0)
# tools and storage along the far wall
def gltf(n,loc,rz=0,s=1.):
    bf=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PR}/{n}/1k/{n}_1k.gltf'); nw=[o for o in bpy.data.objects if o not in bf]; e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    for o in nw:
        if o.parent not in nw: o.parent=e
    e.location=loc; e.rotation_euler=(0,0,rz); e.scale=(s,)*3; return e
def cabinet(x,y,w,h,m,d=.62):
    B(x-w/2,x+w/2,y-d/2,y+d/2,.12,h,m,.012)
    for a in(-1,1):
        for c in(-1,1): _box(x+a*w*.42-.05,x+a*w*.42+.05,y+c*d*.38-.04,y+c*d*.38+.04,0,.12,DK,.01)
    n=max(3,int(h/.21))
    for i in range(n): z=.17+(h-.2)*i/n; _box(x-w/2+.03,x+w/2-.03,y-d/2-.016,y-d/2,z,z+(h-.2)/n-.018,m,.006); _box(x-w*.32,x+w*.32,y-d/2-.034,y-d/2-.016,z+(h-.2)/n-.055,z+(h-.2)/n-.035,ALU,.004)
def shelf(x,y,w,h,m,lv=4,seed=1):
    r=random.Random(seed); 
    for a in(-1,1):
        for c in(-1,1): _box(x+a*w/2-.03,x+a*w/2+.03,y+c*.30-.03,y+c*.30+.03,0,h,m,.004)
    pbox(x-w/2,x+w/2,y-.05,y+.33,0,h)
    for l in range(lv):
        z=.25+(h-.35)*l/(lv-1); _box(x-w/2,x+w/2,y-.33,y+.33,z,z+.04,m,.004); u=x-w/2+.12
        while u<x+w/2-.25: ww=r.uniform(.18,.42); hh=r.uniform(.12,.34); _box(u,u+ww,y-.26,y+.2,z+.04,z+.04+hh,r.choice([BLU,YEL,DK,CARD,CARD,RED,GSTL,ORG]),.012); u+=ww+r.uniform(.02,.10)
def benchy(x,y,w):
    B(x-w/2,x+w/2,y-.38,y+.38,.88,.95,STEEL,.01); [_box(x+a*(w/2-.08)-.04,x+a*(w/2-.08)+.04,y+c*.3-.04,y+c*.3+.04,0,.88,BLU,.006) for a in(-1,1) for c in(-1,1)]; _box(x-w/2+.1,x+w/2-.1,y-.3,y+.3,.28,.32,BLU,.004); B(x-w/2,x+w/2,y+.36,y+.40,.95,2.0,GSTL,.004)
    r=random.Random(int(x*7)); [ _box(x-w/2+.15+i*.2,x-w/2+.15+i*.2+r.uniform(.03,.11),y+.33,y+.36,1.25+r.uniform(0,.2),1.6+r.uniform(0,.25),r.choice([RED,YEL,DK,STEEL,ORG]),.006) for i in range(int(w/.2)-1)]
Yw=10.6
shelf(-13.6,Yw,2.4,2.5,BLU,4,2); cabinet(-11.6,Yw,1.3,1.55,BLU); cabinet(-10.2,Yw,1.3,1.15,RED); benchy(-7.7,Yw,2.6); shelf(-4.8,Yw,2.4,2.3,BLU,4,5); cabinet(-2.8,Yw,1.4,1.6,BLU); cabinet(-1.35,Yw,1.2,1.05,RED); benchy(1.2,Yw,2.6); shelf(4.1,Yw,2.6,2.6,BLU,4,8); cabinet(6.3,Yw,1.4,1.55,BLU); shelf(8.7,Yw,2.6,2.6,BLU,4,11); shelf(12.6,Yw,2.6,3.2,BLU,5,14)
gltf('bench_vice_01',(-7.0,Yw-.2,.95),.3); gltf('metal_toolbox',(-8.3,Yw-.05,.95),.2); gltf('drill_press_01',(3.0-.5+.2,Yw-.1,0),-1.4); gltf('old_military_compressor',(-.1,9.7,0),.4); gltf('ladder_sectioned_01',(10.7,10.9,0),0)
# things that stand near the work bay: tool chest, gas cart, bins, saw horses, rolling stairs
gltf('metal_tool_chest',(-.4,4.6,0),pi*.95,1.15); pbox(-.85,.05,4.3,4.9,0,1.15)
def drum(x,y,m,r=.29,h=.88): 
    rod((x,y,0),(x,y,h),r,m,40); [rod((x,y,z),(x,y,z+.025),r+.012,m,40) for z in (.28,.58,h-.03)]; pbox(x-r*.8,x+r*.8,y-r*.8,y+r*.8,0,h)
drum(5.1,4.9,DK); drum(5.8,5.1,BLU); 
for x,m in ((1.55,GRN),(1.82,ORG)): rod((x,5.0,.12),(x,5.0,1.35),.105,m,28); rod((x,5.0,1.35),(x,5.0,1.45),.05,STEEL,20)
_box(1.36,2.0,4.8,5.2,.05,.12,DK,.01); rod((1.4,5.25,.1),(1.4,5.32,1.1),.018,RED); rod((1.96,5.25,.1),(1.96,5.32,1.1),.018,RED); rod((1.4,5.32,1.1),(1.96,5.32,1.1),.018,RED); pbox(1.42,1.96,4.9,5.1,0,1.4)
def horse(x,y):
    for a in(-.35,.35):
        for c in(-.22,.22): rod((x+a,y+c,0),(x+a,y+c*.25,.72),.022,ORG)
    _box(x-.5,x+.5,y-.05,y+.05,.70,.80,ORG,.01)
horse(8.4,4.6); horse(8.4,5.7); _box(7.9,8.9,4.3,6.0,.80,.822,ALU,.002); pbox(7.9,8.9,4.3,6.0,.78,.82)
def pallet(x,y,h,m): [_box(x-.6,x+.6,y-.5+.2*i,y-.4+.2*i,.12,.14,PAL,.003) for i in range(6)]; [_box(x-.6+.5*i,x-.5+.5*i,y-.5,y+.6,0,.12,PAL,.003) for i in range(3)]; B(x-.52,x+.52,y-.44,y+.54,.14,h,m,.02)
pallet(11.6,5.3,1.15,CARD); pallet(12.9,4.7,.75,CARD); pallet(12.6,-5.0,1.0,CARD); cabinet(9.6,-7.2,1.3,1.5,BLU)
# press brake and welding screens: the heavy end of the shop
def press(x,y):
    P=M('press',(.035,.12,.17),.36,.2,.15,8,coat=.4); B(x-1.7,x+1.7,y-.25,y+.55,0,.95,P,.02); B(x-1.7,x+1.7,y-.2,y+.5,1.35,2.55,P,.03)
    for a in(-1,1): B(x+a*1.72-.09,x+a*1.72+.09,y-.35,y+.65,0,2.7,P,.03); rod((x+a*1.2,y-.02,2.5),(x+a*1.2,y-.02,3.0),.14,STEEL,28)
    _box(x-1.6,x+1.6,y-.12,y-.02,.95,1.10,STEEL,.004); _box(x-1.6,x+1.6,y-.12,y-.02,1.20,1.36,STEEL,.004); _box(x-1.2,x+1.2,y-.215,y-.2,1.85,2.15,YEL,.004); _box(x+1.95,x+2.3,y-.5,y-.3,.9,1.6,GSTL,.02); rod((x+2.12,y-.4,0),(x+2.12,y-.4,.9),.04,GSTL)
press(-6.2,9.6) if 0 else None
SC=M('screen',(.30,.035,.012),.30,0,.1,3)
for i,x in enumerate((-13.0,-11.15)): 
    _box(x-.88,x+.88,8.32,8.34,.18,1.95,SC,0); [rod((x+a*.9,8.33,0),(x+a*.9,8.33,2.02),.022,YEL) for a in(-1,1)]; rod((x-.9,8.33,2.0),(x+.9,8.33,2.0),.018,YEL); pbox(x-.9,x+.9,8.30,8.36,.1,2.02)
press(6.9,9.9) if 0 else None
# trucks waiting in the next bay
truck('d',2.2,8.0,pi*.5+.95+pi*.5,only=None) if 0 else None
truck('t',-3.8,7.35,pi+.0,only=['chassis','wf','wfr','wr','wrr','sub','hood','bumper','cab']); pbox(-7.0,-4.0,6.6,8.2,.4,.9); pbox(-2.0+0,1.2,6.4,8.3,.5,1.9)
truck('p',10.2,8.1,pi); pbox(7.0,13.4,7.1,9.1,.5,2.1)
# ---------- the yard
import math
def outdoors(vis=True):
    _box(X1+.0,90,-60,60,-.22,-.012,APR,0)
    for y in (-3.2,3.2): _box(X1+1,60,y-.06,y+.06,-.012,-.008,WHT,0)
    G=M('grass',(.055,.095,.028),.9,0,1,6); _box(46,120,-80,80,-.1,.05,G,.02)
    for y in range(-60,60,3): rod((45.5,y,0),(45.5,y,2.0),.035,GSTL,8)
    for z in (.3,1.1,1.95): rod((45.5,-60,z),(45.5,60,z),.018,GSTL,6)
    b=M('bld',(.36,.37,.38),.6,.2,.2,2); _box(60,84,12,44,0,8.5,b,0); [_box(59.95,60,14+5*i,17.5+5*i,0,4,WHT,.02) for i in range(6)]; _box(59.9,60,12,44,7.9,8.5,BLU,0)
    tp='/tmp/work/ent/as/island_tree_01'
    try:
        import glob; f=glob.glob(tp+'/**/*.gltf',recursive=True)[0]; bf=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); nw=[o for o in bpy.data.objects if o not in bf]; c=bpy.data.collections.new('tree'); [ [k.objects.unlink(o) for k in list(o.users_collection)] for o in nw]; [c.objects.link(o) for o in nw]; r=random.Random(4)
        for x,y,sc in ((52,-9,1.0),(55,-3,1.2),(53,2.5,.95),(57,7,1.25),(51,-16,1.1),(56,-23,1.3),(54,-30,1.1),(58,-1,1.4)):
            e=bpy.data.objects.new('t',None); e.instance_type='COLLECTION'; e.instance_collection=c; e.location=(x,y,0); e.rotation_euler=(0,0,r.uniform(0,6)); e.scale=(sc*1.5,)*3; S.collection.objects.link(e)
    except Exception as ex: print('tree',ex)
# ---------- light
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_camera=False; return o
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; wt=W.node_tree; bg=wt.nodes['Background']
SHOP=WHAT in('shop','penv')
if SHOP:
    for x,y in LT: area((x,y,HZ-1.26),(x,y,0),(1.2,.34),(104 if abs(y)<4 else 62),(.95,.975,1.))
    for x in (-11,-3,5,12): area((x,-1,HZ-1.6),(x,0,0),(2.4,2.4),60,(1,.93,.84))
    bg.inputs[0].default_value=(.02,.022,.026,1); bg.inputs[1].default_value=.5
    if WHAT=='shop': _box(X1+.30,X1+.34,-DW-.4,DW+.4,-.2,DH+.4,DK,0)
else:
    LED.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    for m_ in bpy.data.materials:
        if m_.use_nodes and m_.node_tree.nodes.get('Principled BSDF'): m_.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    inside=list(S.objects); outdoors()
    if WHAT=='yard': # only what is outside: the browser puts its own wall in front
        for o in inside: o.visible_camera=False
    en=wt.nodes.new('ShaderNodeTexEnvironment'); en.image=bpy.data.images.load(os.path.dirname(PR.rstrip('/'))+'/hdr/factory_yard.hdr'); mp=wt.nodes.new('ShaderNodeMapping'); tc=wt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,0,math.radians(float(os.environ.get('ROT','150')))); wt.links.new(tc.outputs['Generated'],mp.inputs[0]); wt.links.new(mp.outputs[0],en.inputs[0]); wt.links.new(en.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=2.4
    l=bpy.data.lights.new('sun','SUN'); l.energy=26; l.angle=.02; l.color=(1,.90,.76); o=bpy.data.objects.new('sun',l); o.rotation_euler=Vector((-.72,.42,-.50)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
    p=area((X1+.35,0,DH/2),(0,0,DH/2),(DW*2,DH),1,(1,1,1)); p.data.cycles.is_portal=True if hasattr(p.data,'cycles') else False
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.sensor_width=36; cd.sensor_fit='HORIZONTAL'; cd.clip_end=400
R_=S.render; c=S.cycles; R_.engine='CYCLES'; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.04; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=7; c.diffuse_bounces=4; c.glossy_bounces=3; c.sample_clamp_indirect=6; R_.image_settings.file_format='OPEN_EXR'; R_.image_settings.color_depth='16'
def look(yaw,pitch,hf,w,h):
    cam.location=CAM; d=Vector((math.cos(math.radians(yaw))*math.cos(math.radians(pitch)),math.sin(math.radians(yaw))*math.cos(math.radians(pitch)),math.sin(math.radians(pitch)))); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cd.angle=math.radians(hf); R_.resolution_x,R_.resolution_y=w,h; R_.resolution_percentage=PC
if WHAT=='proxy':
    for o in list(S.objects): bpy.data.objects.remove(o)
    bm=bmesh.new(); 
    for x0,x1,y0,y1,z0,z1 in PROX: 
        v=[bm.verts.new((x,y,z)) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; [bm.faces.new([v[i] for i in f]) for f in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    import json; json.dump(dict(cam=list(CAM),yaw=YAW,pitch=PITCH,hf=HF,asp=RX/RY,yard=dict(yaw=16.55,pitch=1.2,hf=17.,asp=1.5),boxes=[[round(q,3) for q in p] for p in PROX]),open(OUT+'/floor.json','w'),separators=(',',':')); print('BOXES',len(PROX)); sys.exit()
if WHAT in('penv','denv'): cam.location=(-2.2,0,1.5); cam.rotation_euler=(pi/2,0,-pi/2); cd.type='PANO'; cd.panorama_type='EQUIRECTANGULAR'; R_.resolution_x,R_.resolution_y=1024,512; R_.resolution_percentage=PC
elif WHAT=='yard': look(16.55,1.2,17.,1536,1024)
else: look(YAW,PITCH,HF,RX,RY)
R_.filepath=f'{OUT}/{WHAT}.exr'; bpy.ops.render.render(write_still=True); print('DONE',WHAT,flush=True)
