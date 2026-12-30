"""The front entrance of each home as a full 3D scene, matched to its finished photo, and the pictures the page walks through.
python entrance.py HOME OUT [shot,shot|all|test] [percent] [samples]     HOME: farm ranch craft family chalet modern
Each picture is rendered at its own full size from its own spot on the walk to the door, so nothing is ever an enlargement. Needs the CC0 Poly Haven files listed in entrance_assets.txt (HOME_ASSETS)."""
import sys,os,json,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
ID,OUT=sys.argv[1:3]; WHAT=sys.argv[3] if len(sys.argv)>3 else 'all'; PC=int(sys.argv[4]) if len(sys.argv)>4 else 100; SPP=int(sys.argv[5]) if len(sys.argv)>5 else 72; os.makedirs(OUT,exist_ok=True)
HERE=os.path.dirname(os.path.abspath(__file__)); LOT=HERE+'/../../demo/wausau-homes-preview/img/'; GR=-.50
def room(w=(.62,.52,.42),cu=(.80,.76,.70),e=9): return dict(wall=kit.paint('rm',w,.8,.02),cur=kit.paint('cu',cu,.9,.1),e=e)
def steps(x0,x1,y0,m,n=3,run=.34,floor=2.2,edge=.03,x2=None):
    """porch slab and steps, broom finished with a rounded edge"""
    a,b=x2 or (x0,x1); r=-GR/n; box(a,b,y0,.0,-.16,0,m,.012,None,3,0); pbox('wall',a,b,y0,.0,-.16,0,'tf'); box(a+.03,b-.03,y0+.03,0,GR-.1,-.158,m,0); pbox('wall',a+.03,b-.03,y0+.03,0,GR,-.16,'f')
    for i in range(1,n): y=y0-run*i; box(x0,x1,y,y0+.02,GR-.05,-r*i,m,.012,None,3,0); pbox('wall',x0,x1,y,y0-run*(i-1),GR,-r*i,'tf')
    return y0-run*(n-1)
def walk(x0,x1,y1,m,far=-13): 
    y=y1
    while y>far: box(x0,x1,y-1.5,y-.012,GR-.08,GR,m,.008,None,2,0); y-=1.5
def gable(x0,x1,yf,zb,rise,T,FA,ROOF,CEILM,w=.20,over=.42,back=0,beamh=.26,truss='king',under=None,lay='post'):
    """open timber gable over the porch: beam, king post, struts, rafters, fascia, roof and a boarded ceiling"""
    group(lay); c=(x0+x1)/2; hw=(x1-x0)/2; yb=yf+w/2; zt=zb+beamh; pk=zt+rise; k=rise/hw
    box(x0-.32,x1+.32,yb-w*.55,yb+w*.55,zb,zt,T,.010,None,2,0); pbox(lay,x0-.32,x1+.32,yb-w*.55,yb+w*.55,zb,zt,'fb')
    if truss:
        box(c-w*.5,c+w*.5,yb-w*.48,yb+w*.48,zt-.01,pk+.02,T,.010,None,2,2)
        for s in(-1,1): beam((c+s*w*.35,yb,zt+rise*.10),(c+s*hw*.52,yb,zt+rise*.48-.05),w*.72,w*.8,T); beam((c+s*(hw+.30),yb,zt-.30*k*.0+rise*(1-(hw+.30)/hw)+.02),(c,yb,pk+.02),w*.8,w*.96,T,.01,(0,1,0))
    prox(lay,(x0-over-.3,yb,zb-.9),(x1+over+.3,yb,zb-.9),(x1+over+.3,yb,pk+.6),(x0-over-.3,yb,pk+.6))
    e=hw+over; ze=zt+rise*(1-e/hw); L=math.hypot(e,pk-ze); an=math.atan2(pk-ze,e); y0=yf-.38; y1=back
    for s in(-1,1):
        cx,cz=c+s*e/2,(pk+ze)/2+.16; n=(s*math.sin(an),0,math.cos(an)); q=(0,s*an,0)
        group('wall' if CEILM else lay); o=box(cx-L/2,cx+L/2,y0,y1,cz+.0,cz+.05,ROOF,.004,q) # deck
        if CEILM: 
            m=int((y1-y0)/.13)
            for i in range(m): yy=y0+.02+i*.13; box(cx-L/2-n[0]*.03,cx+L/2-n[0]*.03,yy,yy+.127,cz-.045,cz-.025,CEILM,.003,q,2,0)
        group(lay)
        for t,h,dz,m in ((.035,.21,-.10,FA),(.05,.07,.02,FA)): box(cx-L/2-.0,cx+L/2,y0-t,y0,cz+dz-h/2,cz+dz+h/2,m,.004,q,2,0)
        group('wall' if CEILM else lay)
        if ROOF.name.startswith('seam'):
            for i in range(int(L/.42)+1): d=-L/2+.06+i*.42; px=cx+d*math.cos(an)*1.; pz=cz-s*d*math.sin(an)+.06; box(px-.012,px+.012,y0+.02,y1,pz,pz+.035,ROOF,.002,q,1,1)
    prox('wall' if CEILM else lay,*([(c-e,y0,ze+.1),(c,y0,pk+.1),(c,y1,pk+.1),(c-e,y1,ze+.1)])); prox('wall' if CEILM else lay,(c,y0,pk+.1),(c+e,y0,ze+.1),(c+e,y1,ze+.1),(c,y1,pk+.1)); group(lay); return pk
def post(x,y,w,z0,z1,T,cap=True):
    group('post'); box(x-w/2,x+w/2,y-w/2,y+w/2,z0,z1,T,.012,None,3,2); pbox('post',x-w/2-.03,x+w/2+.03,y-w/2-.03,y+w/2+.03,z0,z1,'flr')
def world(lot,sun,e_sun=3.4,sky=.9,col=(1,.93,.83),angle=1.2,hdri='sunset',front=1.,fill=0):
    """daylight: a soft sky, the sun, and this home's own land as the thing the glass reflects"""
    W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; t=W.node_tree; N,L=t.nodes,t.links; bg=N['Background']; ge=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Generated'],sp.inputs[0]); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.47; r.color_ramp.elements[0].color=(.10,.115,.06,1); r.color_ramp.elements[1].position=1; r.color_ramp.elements[1].color=(.34,.48,.80,1); a=r.color_ramp.elements.new(.52); a.color=(.86,.85,.84,1); a=r.color_ramp.elements.new(.66); a.color=(.58,.68,.88,1); q=N.new('ShaderNodeMapRange'); q.inputs[1].default_value=-1; L.new(sp.outputs[2],q.inputs[0]); L.new(q.outputs[0],r.inputs[0]); L.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=sky
    l=bpy.data.lights.new('sun','SUN'); l.energy=e_sun; l.color=col; l.angle=math.radians(angle); o=bpy.data.objects.new('sun',l); el,az=map(math.radians,sun); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el))); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); group('light'); add(o)
    if fill: # light bouncing back off the yard into the shade of the porch
        l=bpy.data.lights.new('fill','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=7,2.4; l.energy=130*fill; l.color=(1,.95,.88); o=bpy.data.objects.new('fill',l); o.location=(.6,-7.6,1.9); o.rotation_euler=(Vector((0,0,1.3))-Vector(o.location)).to_track_quat('-Z','Y').to_euler(); add(o); o.visible_camera=o.visible_glossy=False
    group('back'); i=bpy.data.images.load(LOT+lot) if '/' not in lot else bpy.data.images.load(lot); m=bpy.data.materials.new('land'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); x=t.nodes.new('ShaderNodeTexImage'); x.image=i; e=t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value=1.5*front; u=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(x.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],u.inputs[0]); w=26; h=2*w*i.size[1]/i.size[0]; z=-h*.42
    o=mesh([(w,-24,z),(-w,-24,z),(-w,-24,z+h),(w,-24,z+h)],[(0,1,2,3)],[(0,0),(1,0),(1,1),(0,1)],m,False); o.visible_shadow=o.visible_diffuse=o.visible_camera=False; group('wall')
def bushes(L):
    group('bush')
    for k,x,y,r in L:
        if k=='h': hydrangea(x,y,GR,r); w,h=.72*r,1.05*r
        else: shrub(x,y,GR,r); w,h=r*1.3,r*1.7
        prox('bush',(x-w,y,GR),(x+w,y,GR),(x+w,y,GR+h),(x-w,y,GR+h))
# ================= the six homes =================
def farm():
    WH=paint('white',(.80,.79,.76),.55,.10); T=pbr('oak_veneer_01|t',1.0,(.30,.155,.072),1.0,.62,1.,2.2,.10,False,.38); CE=pbr('oak_wood_planks|c',1.6,(.40,.22,.11),.9,.70,1.,1.,.14,True,.35); CON=pbr('brushed_concrete_03',1.6,(.42,.40,.375),.3,2.1,.95,.8,.05,False,.62); RF=paint('seam',(.030,.033,.038),.42,.02,.5); FA=WH
    ST=stonemats([(.50,.46,.41),(.40,.38,.36),(.56,.50,.42),(.33,.32,.31),(.62,.57,.50)]); MO=paint('mortar',(.34,.32,.29),.95,.3)
    group('wall'); O=(-.84,.84,0,2.24); w0=(-2.62,-2.08,.95,2.15); bnb(-2.75,2.35,0,-.02,6.4,WH,.36,[(-.94,.94,-.1,2.40),w0],.05,.02); casing(-.885,.885,0,2.285,0,WH,.13,.034,.17,False,.03); frame(-.84,.84,2.24,BLACK)
    window(*w0,0,BLACK,2,2,None,1,room()); casing(*w0,0,WH,.09,.03)
    for s,x in ((-1,-2.75),(1,2.35)): # the wings on either side stand forward
        y=-1.25 if s<0 else -.95; a,b=(x-5,x) if s<0 else (x,x+5.4); h=[(x-2.9,x-.95,.62,2.15)] if s<0 else [(x+1.0,x+3.1,.62,2.25)]; bnb(a,b,y,.62,6.5,WH,.36,h,.05,.06)
        box(min(x,x+s*.02),max(x,x+s*.02),y,0,-.02,5.4,WH,0); [box(x-(.022 if s>0 else 0),x+(.022 if s<0 else 0),y+.02+i*.36,y+.07+i*.36,0,5.4,WH,.003) for i in range(int(-y/.36)+1)]
        window(*h[0],y,BLACK,2,3,None,2,room()); casing(*h[0],y,WH,.10,.03); box(a,b,y-.09,y+.02,.55,.62,ST[2],.012,None,2,0); ashlar(a,b,GR-.05,.55,ST,front(y+.0),.075,.04); box(a,b,y+.0,y+.1,GR,.6,MO,0); prox('wall',(a,y,GR),(b,y,GR),(b,y,6),(a,y,6)); prox('wall',(x,y,GR),(x,0,GR),(x,0,6),(x,y,6))
    flatwall(-2.75,2.35,6,O)
    yf=-2.05; e=steps(-1.75,2.32,yf,CON,x2=(-2.72,2.36)); walk(-.9,1.5,e,CON); 
    post(-1.50,yf+.14,.24,0,2.62,T); post(2.06,yf+.14,.24,0,2.62,T); gable(-1.50,2.06,yf+.02,2.62,1.30,T,FA,RF,CE,.24,.50)
    group('post')
    for x,s in ((-1.50,1),(2.06,-1)): beam((x+s*.10,yf+.14,1.98),(x+s*.62,yf+.14,2.64),.15,.15,T)
    group('wall'); lantern(0,-.92,2.34,None,1.55,True,3.55,16); 
    d=dict(stile=.115,top=.12,bot=.20,mid=.12,rows=[('panel',.18,1,1),('glass',.82,2,4)]); hw=dict(k='lever',m=STEEL); doorleaf(-.84,0,.012,2.236,.03,BLACK,'l',d,hw,name='dl'); doorleaf(0,.84,.012,2.236,.03,BLACK,'r',d,hw,name='dr')
    group('dl'); box(-.024,.020,.018,.0305,.02,2.23,BLACK,.004,None,2,2); group('pot')
    for x in (-1.13,1.34): planter(x,-.52,0,paint('pot',(.030,.031,.033),.55,.06),.20,.56); shrub(x,-.52,.44,.27,(.045,.085,.030),3000,(.070,.016),(1,1,1.05)); prox('pot',(x-.42,-.52,0),(x+.42,-.52,0),(x+.42,-.52,1.3),(x-.42,-.52,1.3))
    bed(-.905,1.505,-4.2); ground(-.905,1.505)
    group('plant')
    for x,y,h in ((-1.95,-3.0,.62),(-2.6,-3.35,.70),(-1.72,-3.75,.52),(2.75,-3.1,.62),(3.4,-3.4,.7)): tuft(x,y,GR,h*1.05,260,(.17,.20,.07),22,.55); prox('plant',(x-.75,y,GR),(x+.75,y,GR),(x+.75,y,GR+1.5),(x-.75,y,GR+1.5))
    bushes([('h',3.3,-1.75,.95),('h',-3.6,-2.0,.95),('s',-2.75,-1.75,.34),('s',4.3,-1.8,.36)]); rock(2.5,-3.9,GR,.55); prox('plant',(2.1,-3.9,GR),(2.9,-3.9,GR),(2.9,-3.9,GR+.5),(2.1,-3.9,GR+.5))
    group('wall'); box(-.46,.46,-.62,-.10,.0,.014,pbr('stained_pine|mat',.6,(.12,.085,.05),.4,.8,1,1.6,0,False,.8,ro=.98),.004)
    world('farm_lot.webp',(34,-32),fill=.35); return dict(O=O,two=1,ex=-.05)
def porch(x0,x1,yf,zb,B,CE,FA,h=.26,lay='post',gut=True):
    """flat-ceilinged porch along the front: beam, boarded ceiling, fascia and gutter"""
    group(lay); box(x0,x1,yf,yf+.20,zb,zb+h,B,.008,None,2,0); pbox(lay,x0,x1,yf,yf+.20,zb,zb+h,'fb')
    group('wall'); n=int((-yf)/.13)
    for i in range(n): y=yf+.2+i*.13; box(x0,x1,y,min(y+.127,0),zb+h-.03,zb+h,CE,.003,None,2,0)
    prox('wall',(x0,yf+.2,zb+h-.03),(x1,yf+.2,zb+h-.03),(x1,0,zb+h-.03),(x0,0,zb+h-.03)); group(lay)
    box(x0,x1,yf-.32,yf+.02,zb+h-.02,zb+h,FA,.004,None,2,0); box(x0,x1,yf-.36,yf-.32,zb+h-.02,zb+h+.20,FA,.006,None,2,0)
    if gut: box(x0,x1,yf-.47,yf-.36,zb+h+.06,zb+h+.185,FA,.022,None,3,0)
    prox(lay,(x0,yf-.40,zb+h-.03),(x1,yf-.40,zb+h-.03),(x1,yf-.40,zb+h+.22),(x0,yf-.40,zb+h+.22)); prox(lay,(x0,yf-.36,zb+h-.02),(x1,yf-.36,zb+h-.02),(x1,yf,zb+h-.02),(x0,yf,zb+h-.02))
def shingles(x0,x1,y0,z0,y1,z1,m):
    """a run of roof above the porch"""
    group('post'); n=max(2,int(math.hypot(y1-y0,z1-z0)/.14)); 
    for i in range(n):
        t=i/n; y=y0+(y1-y0)*t; z=z0+(z1-z0)*t; x=x0-R.uniform(0,.3); a=math.atan2(z1-z0,y1-y0)
        while x<x1: w=R.uniform(.16,.34); box(max(x,x0),min(x+w-.004,x1),y,y+.17,z,z+.012,m,0,(a+.05,0,0),1,1) if min(x+w,x1)-max(x,x0)>.02 else None; x+=w
    prox('post',(x0,y0,z0),(x1,y0,z0),(x1,y1,z1),(x0,y1,z1))
def bed(l,r,y=-4.2,n=6500):
    n=6500
    group('wall'); quad([(-14,-16,GR-.03),(14,-16,GR-.03),(14,.3,GR-.03),(-14,.3,GR-.03)],kit.SOIL); mulch(-7,l,y,-.06,GR+.02,n); mulch(r,7.5,y,-.06,GR+.02,n)
def ground(l,r,y=-4.2): group('wall'); lawn(-8,l,-11,y,GR,.13); lawn(r,8,-11,y,GR,.13); prox('wall',(-9,-14,GR),(9,-14,GR),(9,0,GR),(-9,0,GR))
def tufts(L,col=(.17,.20,.07),pl=22):
    group('plant')
    for x,y,h in L: tuft(x,y,GR,h,260,col,pl,.55); prox('plant',(x-.72*h/.62,y,GR),(x+.72*h/.62,y,GR),(x+.72*h/.62,y,GR+2.1*h),(x-.72*h/.62,y,GR+2.1*h))
def rocks(L):
    group('plant')
    for x,y,s_ in L: rock(x,y,GR,s_,R.uniform(0,6)); prox('plant',(x-.62*s_,y,GR),(x+.62*s_,y,GR),(x+.62*s_,y,GR+.7*s_),(x-.62*s_,y,GR+.7*s_))
def flatwall(x0,x1,z1,O,lo=-.1): prox('wall',(x0,0,lo),(O[0],0,lo),(O[0],0,z1),(x0,0,z1)); prox('wall',(O[1],0,lo),(x1,0,lo),(x1,0,z1),(O[1],0,z1)); prox('wall',(O[0],0,O[3]),(O[1],0,O[3]),(O[1],0,z1),(O[0],0,z1)); prox('wall',(O[0],0,0),(O[0],.17,0),(O[0],.17,O[3]),(O[0],0,O[3])); prox('wall',(O[1],.17,0),(O[1],0,0),(O[1],0,O[3]),(O[1],.17,O[3])); prox('wall',(O[0],0,O[3]),(O[1],0,O[3]),(O[1],.17,O[3]),(O[0],.17,O[3])); prox('wall',(O[0],0,.01),(O[1],0,.01),(O[1],.17,.01),(O[0],.17,.01))
def mat(w=.46): group('wall'); box(-w,w,-.64,-.10,.0,.014,pbr('stained_pine|mat',.6,(.10,.075,.05),.4,.8,1,1.6,0,False,.8,ro=.98),.004)
def ranch():
    SD=paint('greige',(.215,.188,.158),.62,.16); TR=paint('trim',(.235,.218,.196),.55,.08); T=pbr('oak_veneer_01|t',1.0,(.40,.225,.115),1.0,.80,1.,2.0,.08,False,.38); CE=pbr('oak_wood_planks|c',1.6,(.30,.17,.09),.9,.60,1.,1.,.14,True,.35); CON=pbr('brushed_concrete_03',1.6,(.40,.385,.36),.3,2.0,.95,.8,.05,False,.62); FA=paint('char',(.070,.072,.076),.5,.06); RF=pbr('roof_slates_02|r',2.4,(.05,.052,.06),.3,.35,1,1,.2,False,.6)
    ST=stonemats([(.52,.47,.40),(.42,.40,.38),(.58,.50,.39),(.36,.35,.34),(.62,.56,.47),(.50,.40,.28)]); MO=paint('mortar',(.36,.33,.29),.95,.3); CP=pbr('sandstone_cracks|cap',1.4,(.50,.47,.42),.3,1.,1,1,.05,False,.75,ro=.85)
    group('wall'); O=(-.87,.87,0,2.26); w1=(-2.75,-1.95,1.10,2.15); w2=(2.75,4.15,1.10,2.15); bnb(-7,7,0,.98,6.2,SD,.40,[(-.97,.97,-.1,2.40),w1,w2],.05,.05); casing(-.915,.915,0,2.305,0,TR,.12,.034,.16,False); frame(-.87,.87,2.26,BLACK)
    for w,u in ((w1,1),(w2,2)): window(*w,0,BLACK,2,3,None,u,room()); casing(*w,0,TR,.10,.03)
    for a,b in ((-7,-1.035),(1.035,7)): ashlar(a,b,-.02 if abs(a)<3 or abs(b)<3 else GR,.93,ST,front(0),.078,.042); box(a,b,-.085,.02,.93,.995,CP,.012,None,2,0); box(a,b,-.02,.10,GR,.98,MO,0)
    flatwall(-7,7,6.2,O,GR); lantern(-1.42,0,1.62,None,1.25); lantern(1.42,0,1.62,None,1.25)
    yf=-2.05; e=steps(-1.55,1.55,yf-.12,CON,x2=(-2.35,2.35)); walk(-.95,.95,e,CON)
    for x in (-1.72,1.72):
        group('post'); pier(x-.27,x+.27,yf-.12,yf+.42,0,.95,ST,MO,.078,.035); box(x-.34,x+.34,yf-.19,yf+.49,.95,1.02,CP,.014,None,2,0); pbox('post',x-.31,x+.31,yf-.16,yf+.46,0,1.02,'flr'); post(x,yf+.15,.30,1.02,2.62,T); group('post'); box(x-.175,x+.175,yf-.025,yf+.325,2.36,2.62,T,.008,None,2,2)
    gable(-1.72,1.72,yf,2.62,1.18,T,FA,RF,CE,.28,.62,0,.30)
    d=dict(stile=.115,top=.115,bot=.235,rows=[('glass',1,1,1)]); hw=dict(k='lever',m=STEEL); doorleaf(-.87,0,.012,2.256,.03,BLACK,'l',d,hw,name='dl'); doorleaf(0,.87,.012,2.256,.03,BLACK,'r',d,hw,name='dr'); group('dl'); box(-.024,.020,.018,.0305,.02,2.25,BLACK,.004,None,2,2)
    bed(-.955,.955); ground(-.955,.955); bushes([('h',3.0,-1.55,1.05),('h',-3.3,-1.55,.95),('s',-2.55,-2.55,.26),('s',4.2,-1.6,.36),('s',-4.4,-1.6,.34)]); rocks([(-2.35,-3.35,.75),(2.5,-3.2,.72),(3.5,-3.5,.95),(-3.4,-3.6,.6)]); tufts([(-1.75,-3.1,.34),(1.9,-2.95,.32)],pl=0); mat()
    world('ranch_lot.webp',(30,36),3.5,.85,(1,.88,.72),fill=.6); return dict(O=O,two=1,ex=.12)
def craft():
    SD=paint('olive',(.255,.222,.165),.60,.14); TR=paint('cream',(.72,.67,.57),.52,.08); T=pbr('oak_veneer_01|t',1.0,(.33,.125,.040),1.2,.66,1.,2.0,.08,False,.45); CE=pbr('japanese_cedar_planks|c',1.6,(.34,.16,.06),.9,.50,1.,1.,.10,True,.45); CON=pbr('brushed_concrete_03',1.6,(.50,.47,.43),.3,2.2,.95,.8,.05,False,.62); RF=pbr('roof_slates_02|r',2.4,(.12,.105,.095),.3,.5,1,1,.2,False,.5); DW=pbr('oak_veneer_01|dw',.9,(.22,.070,.021),1.2,.44,.75,1.6,.05,False,.42,coat=.35)
    ST=stonemats([(.46,.41,.36),(.38,.36,.34),(.52,.46,.39),(.33,.31,.30),(.56,.51,.45)]); MO=paint('mortar',(.30,.28,.25),.95,.3); CP=pbr('sandstone_cracks|cap',1.4,(.52,.48,.42),.3,1.,1,1,.05,False,.75,ro=.85)
    group('wall'); O=(-.49,.49,0,2.12); w1=(-4.35,-2.35,.72,2.25); w2=(2.35,4.35,.72,2.25); H=[(-.60,.60,-.1,2.56),w1,w2]; lap(-7,7,0,.62,3.1,SD,.165,H); lap(-7,7,0,3.1,6.2,SD,.165)
    casing(-.535,.535,0,2.50,0,TR,.13,.036,.17,False,.03); frame(-.49,.49,2.12,DW); box(-.533,.533,-.006,.13,2.121,2.182,DW,.004,None,2,0); box(-.533,.533,-.006,.13,2.438,2.499,DW,.004,None,2,0); box(-.53,.53,.02,.12,2.14,2.17,DW,0); quad([(-.5,.05,2.18),(.5,.05,2.18),(.5,.05,2.44),(-.5,.05,2.44)],GLASS); [box(x-.014,x+.014,.03,.07,2.18,2.44,DW,.003,None,2,2) for x in (-.17,.17)]; [box(a,b,-.004,.125,2.10,2.50,DW,.003,None,2,2) for a,b in ((-.534,-.478),(.478,.534))]
    for w in (w1,w2): window(*w,0,BLACK,3,2,.38,2,room()); casing(*w,0,TR,.12,.034,.16,True,.02)
    for a,b in ((-7,-.665),(.665,7)): ashlar(a,b,-.02,.56,ST,front(0),.076,.042); box(a,b,-.085,.02,.56,.62,CP,.012,None,2,0); box(a,b,-.02,.10,GR,.6,MO,0)
    flatwall(-7,7,6.2,O); lantern(-.98,0,1.55,None,1.2); lantern(.98,0,1.55,None,1.2)
    yf=-2.15; e=steps(-1.22,1.22,yf-.10,CON,x2=(-7,7)); walk(-.95,.95,e,CON); group('wall'); ashlar(-7,-1.3,GR-.02,-.17,ST,front(yf-.08),.076,.03); ashlar(1.3,7,GR-.02,-.17,ST,front(yf-.08),.076,.03)
    porch(-7,7,yf+.02,2.62,T,CE,TR,.24); shingles(-7,7,yf-.44,3.06,0.0,4.15,RF)
    for x in (-1.62,1.62,-4.9,4.9):
        group('post'); pier(x-.30,x+.30,yf-.16,yf+.44,GR if abs(x)<2 else -.02,.86,ST,MO,.076,.035); box(x-.37,x+.37,yf-.23,yf+.51,.86,.94,CP,.014,None,2,0); pbox('post',x-.34,x+.34,yf-.20,yf+.48,GR if abs(x)<2 else 0,.94,'flr')
        a,b=.235,.145; cy=yf+.14; v=[(-a,-a,0),(a,-a,0),(a,a,0),(-a,a,0),(-b,-b,1.52),(b,-b,1.52),(b,b,1.52),(-b,b,1.52)]; mesh(v,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],None,TR,False,(x,cy,1.02)); box(x-.265,x+.265,cy-.265,cy+.265,.94,1.04,TR,.006); box(x-.19,x+.19,cy-.19,cy+.19,2.50,2.62,TR,.006)
        for s_ in(-1,1): beam((x+s_*(a-.03),cy-a-.006,1.06),(x+s_*(b-.03),cy-b-.006,2.5),.05,.014,TR,.002,(0,1,0))
        prox('post',(x-a-.03,cy-.2,.94),(x+a+.03,cy-.2,.94),(x+b+.05,cy-.15,2.62),(x-b-.05,cy-.15,2.62))
    gable(-1.62,1.62,yf-.12,2.66,1.02,T,TR,RF,CE,.26,.80,0,.30); group('post')
    for x in (-1.62,1.62): box(x-.12,x+.12,yf-.42,yf+.1,2.74,3.02,T,.012,None,2,1)
    d=dict(stile=.125,top=.125,bot=.23,mid=.12,rows=[('panel',.70,2,1),('glass',.30,3,1)],shelf=1,flat=True); doorleaf(-.49,.49,.012,2.116,.03,DW,'r',d,dict(k='handleset',m=IRON),name='dr')
    group('pot'); PB=paint('pot',(.028,.027,.027),.4,.06)
    for x in (-1.12,1.14): planter(x,-.60,0,PB,.20,.50); fern(x,-.60,.46,1.45,60); prox('pot',(x-.62,-.60,0),(x+.62,-.60,0),(x+.62,-.60,1.25),(x-.62,-.60,1.25))
    whole('Rockingchair_01',(-3.0,-.9,0),1,2.6); prox('pot',(-3.6,-.9,0),(-2.4,-.9,0),(-2.4,-.9,1.2),(-3.6,-.9,1.2))
    bed(-.955,.955,-4.4); ground(-.955,.955,-4.4); bushes([('h',3.05,-2.95,1.05),('s',2.05,-3.0,.40),('s',-2.2,-3.0,.34),('h',-3.3,-3.0,.85),('s',4.3,-3.0,.4)]); rocks([(-2.7,-3.9,.6)]); mat(.42)
    world('craft_lot.webp',(47,-26),3.9,1.0,(1,.93,.82),fill=1.5); return dict(O=O,two=0,g='r',ex=.02,holes=[(-.49,.49,2.18,2.44,.058)])
def family():
    SD=paint('taupe',(.300,.262,.215),.60,.14); TR=paint('white',(.76,.74,.70),.5,.06); T=pbr('oak_veneer_01|t',1.0,(.44,.245,.12),1.0,.85,1.,2.0,.08,False,.38); CE=paint('ceil',(.70,.68,.64),.6,.05); CON=pbr('brushed_concrete_03',1.6,(.44,.42,.39),.3,2.1,.95,.8,.05,False,.62); RF=pbr('roof_slates_02|r',2.4,(.085,.085,.09),.3,.42,1,1,.2,False,.55)
    ST=stonemats([(.66,.61,.53),(.58,.54,.48),(.72,.67,.59),(.52,.49,.45),(.62,.55,.46)]); MO=paint('mortar',(.50,.47,.42),.95,.3); CP=pbr('sandstone_cracks|cap',1.4,(.62,.58,.52),.3,1.1,1,1,.05,False,.75,ro=.85)
    group('wall'); O=(-.49,.49,0,2.14); w1=(-3.65,-2.45,.78,2.30); w2=(2.45,5.6,.78,2.30); H=[(-.60,1.10,-.1,2.32),w1,w2]; lap(-7,7,0,.62,3.0,SD,.15,H); lap(-7,7,0,3.0,6.2,SD,.15)
    casing(-.535,1.02,0,2.185,0,TR,.12,.036,.13,False); frame(-.49,.49,2.14,BLACK); box(.535,.60,0,.15,0,2.185,BLACK,.003); box(.94,1.02,0,.15,0,2.185,BLACK,.003); box(.60,.94,0.02,.13,0,.86,BLACK,.003); box(.63,.91,.012,.03,.14,.74,BLACK,.012); box(.60,.94,.0,.15,2.06,2.185,BLACK,.003)
    for i in (1,2): z=.86+1.20*i/3; box(.60,.94,.05,.08,z-.011,z+.011,BLACK,.002)
    box(.76,.78,.05,.08,.86,2.06,BLACK,.002); quad([(.60,.065,.86),(.94,.065,.86),(.94,.065,2.06),(.60,.065,2.06)],GLASS)
    window(*w1,0,BLACK,3,2,.45,1,room()); casing(*w1,0,TR,.11,.034); window(*w2,0,BLACK,3,2,.45,3,room()); casing(*w2,0,TR,.11,.034)
    for a,b in ((-7,-.655),(1.14,7)): ashlar(a,b,-.02,.56,ST,front(0),.074,.036); box(a,b,-.075,.02,.56,.62,CP,.012,None,2,0); box(a,b,-.02,.10,GR,.6,MO,0)
    flatwall(-7,7,6.2,O); lantern(-1.72,0,1.62,None,1.2)
    yf=-2.0; e=steps(-1.05,1.45,yf-.10,CON,x2=(-7,7)); walk(-.85,1.25,e,CON); group('wall'); box(-7,7,yf-.06,yf,GR-.1,-.158,CON,0); prox('wall',(-7,yf-.06,GR),(7,yf-.06,GR),(7,yf-.06,-.1),(-7,yf-.06,-.1))
    porch(-7,7,yf+.02,2.46,TR,CE,TR,.24)
    for x in (-1.34,1.72,-4.4,4.8):
        group('post'); pier(x-.22,x+.22,yf-.08,yf+.36,0,.80,ST,MO,.074,.03); box(x-.28,x+.28,yf-.14,yf+.42,.80,.87,CP,.014,None,2,0); pbox('post',x-.25,x+.25,yf-.11,yf+.39,0,.87,'flr'); post(x,yf+.14,.22,.87,2.46,T); group('post'); [box(x-w,x+w,yf+.14-w,yf+.14+w,a,b,T,.006,None,2,2) for w,a,b in ((.135,.87,1.0),(.135,2.34,2.46))]
    # small gable over the steps
    group('post'); c=.19; hw=1.75; z0=2.90; pk=3.62
    v=[(c-hw,yf-.30,z0),(c+hw,yf-.30,z0),(c,yf-.30,pk)]; mesh(v,[(0,1,2)],[(0,0),(3,0),(1.5,1)],SD,False); L=math.hypot(hw+.2,pk-z0); an=math.atan2(pk-z0,hw)
    for s_ in(-1,1): box(c+s_*hw/2-L/2-.05,c+s_*hw/2+L/2-.05*0,yf-.40,yf-.30,(z0+pk)/2-.05,(z0+pk)/2+.12,TR,.005,(0,s_*an,0),2,0); box(c+s_*hw/2-L/2-.05,c+s_*hw/2+L/2,yf-.44,yf+1.6,(z0+pk)/2+.12,(z0+pk)/2+.15,RF,0,(0,s_*an,0),1,1)
    prox('post',(c-hw-.4,yf-.36,z0-.05),(c+hw+.4,yf-.36,z0-.05),(c+hw+.4,yf-.36,pk+.4),(c-hw-.4,yf-.36,pk+.4)); shingles(-7,7,yf-.44,2.88,0.0,3.95,RF)
    d=dict(stile=.12,top=.13,bot=.22,mid=.13,rows=[('panel',.42,2,1),('glass',.58,3,3)]); doorleaf(-.49,.49,.012,2.136,.03,BLACK,'l',d,dict(k='handleset',m=STEEL),name='dl')
    group('pot')
    for x,r in ((-2.85,-.25),(3.0,.35)): whole('modern_arm_chair_01',(x,-.85,0),1.05,r); prox('pot',(x-.6,-.85,0),(x+.6,-.85,0),(x+.6,-.85,1.1),(x-.6,-.85,1.1))
    bed(-.855,1.255,-3.9,1200); ground(-.855,1.255,-3.9); bushes([('h',2.9,-2.95,1.0),('h',-3.7,-2.95,.9),('s',-2.6,-2.9,.36),('s',-1.75,-3.05,.32),('s',4.2,-2.9,.38)]); rocks([(-3.2,-3.6,.5),(2.1,-3.5,.42)]); mat(.40)
    world('family_lot.webp',(38,30),2.9,1.15,(1,.92,.82),fill=1.6); return dict(O=O,two=0,g='l',ex=.16,holes=[(.605,.935,.865,2.055,.073)],spots=[(-2.35,.95,8.8,0,2.72)] if not os.environ.get('CHAIRS') else [(.9,3.19,5.0,-.05,1.3)])
def chalet():
    CW=pbr('oak_veneer_01|cw',1.1,(.36,.135,.036),1.25,.66,1.,1.6,.12,False,.5); DW=pbr('oak_veneer_01|dw',.85,(.45,.170,.040),1.25,.76,.75,1.4,.05,False,.45,coat=.3); T=pbr('oak_veneer_01|t',1.0,(.36,.140,.040),1.25,.66,1.,2.0,.08,False,.45); CON=pbr('brushed_concrete_03',1.6,(.55,.50,.43),.3,2.3,.95,.8,.05,False,.62); GY=paint('grey',(.045,.047,.050),.45,.06)
    ST=stonemats([(.30,.265,.235),(.16,.16,.175),(.48,.36,.25),(.62,.55,.45),(.36,.22,.145),(.235,.21,.235),(.54,.42,.28)],k=3,mix=.70); MO=paint('mortar',(.42,.37,.31),.95,.5,0,.6)
    group('wall'); O=(-.47,.47,0,2.10); w2=(1.75,3.55,.86,2.16); w1=(-3.55,-1.75,.02,2.14); H=[(-.64,.64,-.1,2.27),(w2[0]-.03,w2[1]+.03,w2[2]-.08,w2[3]+.03),(w1[0]-.03,w1[1]+.03,-.1,w1[3]+.03)]
    fieldstone(-6.6,6.6,GR,2.62,ST,front(-.02),.27,.06,.016,1.6,H); [box(a,b,-.02,.10,c,d,MO,0) for a,b,c,d in cuts(-6.8,6.8,GR,2.62,H)]
    casing(-.515,.515,0,2.145,-.075,DW,.12,.05,.12,False); frame(-.47,.47,2.10,DW,-.09,.26)
    window(*w2,-.03,GY,3,3,None,2,room()); window(*w1,-.03,GY,1,1,None,2,room()); casing(*w1,-.05,GY,.055,.045,.06,False); casing(*w2,-.05,GY,.055,.045,.06,False); box(w2[0]-.10,w2[1]+.10,-.14,.05,w2[2]-.08,w2[2]-.0,pbr('sandstone_cracks|cap',1.4,(.60,.55,.48),.3,1.1,1,1,.05,False,.75,ro=.85),.012,None,2,0)
    z=2.62; box(-6.8,6.8,-.07,.05,2.60,2.78,T,.008,None,2,0); z=2.78
    while z<6.2: box(-6.8,6.8,-.032,-.004,z+.002,z+.176,CW,.006,None,2,0); z+=.18
    flatwall(-6.8,6.8,6.2,O,GR); lantern(-1.06,-.05,1.55,None,1.3)
    yf=-1.75; e=steps(-1.25,1.45,yf,CON,x2=(-4.2,1.75)); walk(-.95,1.05,e,CON)
    # the balcony above the door
    group('post'); a,b,yb=-4.4,1.55,-1.55; box(a,b,yb,yb+.16,2.62,2.92,T,.012,None,2,0); box(b-.16,b,yb+.16,0,2.62,2.92,T,.012,None,2,1); pbox('post',a,b,yb,yb+.16,2.62,2.92,'fb'); pbox('post',b-.16,b,yb,0,2.62,2.92,'lb'); group('wall')
    for i in range(14): x=a+.25+i*.42; box(x-.045,x+.045,yb+.16,0,2.66,2.86,T,.006,None,2,1) if x<b-.2 else None
    for i in range(12): box(a,b,yb+.02+i*.13,yb+.145+i*.13,2.87,2.90,T,.004,None,2,0)
    prox('wall',(a,yb+.1,2.86),(b,yb+.1,2.86),(b,0,2.86),(a,0,2.86)); group('post')
    for x in (a+.06,-1.35,b-.08): box(x-.06,x+.06,yb+.02,yb+.14,2.92,3.98,T,.008,None,2,2)
    box(a,b,yb+.02,yb+.14,3.92,3.99,T,.008,None,2,0); box(a,b,yb+.05,yb+.11,3.05,3.12,T,.006,None,2,0); x=a+.16
    while x<b-.12: box(x-.022,x+.022,yb+.058,yb+.102,3.10,3.94,T,.004,None,2,2); x+=.125
    prox('post',(a,yb+.08,2.9),(b,yb+.08,2.9),(b,yb+.08,4.05),(a,yb+.08,4.05))
    for x in (-1.62,b-.09): group('post'); beam((x,-.06,1.95),(x,yb+.25,2.66),.14,.14,T,.010,(1,0,0)); prox('post',(x,-.02,1.8),(x,yb+.1,1.8),(x,yb+.1,2.75),(x,-.02,2.75))
    d=dict(stile=.13,top=.14,bot=.24,mid=.14,rows=[('plank',.40,6,1),('glass',.60,1,1)]); doorleaf(-.47,.47,.012,2.096,.0,DW,'r',d,dict(k='handleset',m=IRON),name='dr')
    bed(-.955,1.055,-3.9); ground(-.955,1.055,-3.9); tufts([(2.25,-2.6,.60),(3.35,-2.7,.62),(-2.2,-2.75,.50),(-3.2,-2.9,.58),(4.4,-2.8,.6)],(.20,.23,.075),26); rocks([(2.9,-3.4,.85),(-2.75,-3.5,.9),(4.0,-3.5,.6)]); bushes([('s',-1.9,-2.1,.22)]); mat(.40)
    world('chalet_lot.webp',(44,-32),4.2,1.0,(1,.94,.83),fill=.8); return dict(O=O,two=0,g='r',ex=-.06,dy=-.03)
def modern():
    WD=pbr('hinoki_planks|w',1.35,(.62,.46,.32),.75,1.15,1.,1.3,.0,True,.25,rnd=False); CN=pbr('concrete_wall_006|c',2.2,(.46,.43,.40),.25,2.3,1,.9,0,False,.55,rnd=False); FL=pbr('brushed_concrete_03',1.7,(.58,.47,.37),.4,2.2,.9,.7,.05,False,.62)
    ST=stonemats([(.52,.44,.34),(.42,.37,.31),(.60,.49,.35),(.36,.33,.30),(.56,.42,.27),(.47,.42,.38)]); MO=paint('mortar',(.30,.26,.21),.95,.4)
    group('wall'); O=(-.95,.95,0,2.48); frame(-.95,.95,2.48,BLACK,-.02,.19,.07,BLACK); box(-1.03,1.03,-.03,.17,2.55,2.76,BLACK,.004)
    for a,b,y in ((-2.35,-1.03,-.42),(1.03,2.35,-.42),(-7,-2.35,-.12),(2.35,7,-.12)):
        h=[(-4.6,-3.1,-.6,2.48)] if a==-7 else [(3.1,4.6,-.6,2.48)] if b==7 else []; ashlar(a,b,GR,2.76,ST,front(y),.070,.045,.007,1.2,h,.42); [box(p,q,y,.10,c,d,MO,0) for p,q,c,d in cuts(a,b,GR,2.76,h)]; prox('wall',(a,y,GR),(b,y,GR),(b,y,2.76),(a,y,2.76))
        for w in h: window(w[0],w[1],.0,2.48,y+.12,BLACK,1,1,None,2,room((.70,.52,.34),e=26)); box(w[0],w[1],y,.1,GR,0,CN,0)
    for x,s_ in ((-1.03,1),(1.03,-1)): ashlar(-.42,-.02,0,2.76,ST,(lambda x,s_:(lambda u,v,o:(x+s_*(o-.022),u if s_<0 else -.44-u,v)))(x,s_),.070,.034); prox('wall',(x,-.42,0),(x,.17,0),(x,.17,2.76),(x,-.42,2.76))
    prox('wall',(-1.03,0,2.48),(1.03,0,2.48),(1.03,0,2.76),(-1.03,0,2.76)); flatwall(-.96,.96,2.5,O)
    box(-7,7,-.12,.0,3.12,6.2,WD,0,None,2,2); prox('wall',(-7,-.12,3.1),(7,-.12,3.1),(7,-.12,6.2),(-7,-.12,6.2)); wn=(-.95,.95,3.55,5.4)
    group('post'); box(-7,7,-2.05,.1,2.76,3.16,CN,.012,None,2,0); pbox('post',-7,7,-2.05,.1,2.76,3.16,'fb')
    for x in (-1.6,0,1.6,-4.2,4.2): lathe([(0,-.004),(.055,-.004),(.055,-.010),(.070,-.010),(.070,0)],(x,-1.15,2.757),emit('dl%d'%int(x*10),(1,.74,.46),14)); lamp((x,-1.15,2.66),30,(1,.68,.38),.06)
    group('wall')
    for x in (-1.72,1.72): lathe([(0,0),(.055,0),(.055,.24),(.049,.24),(.049,.02),(0,.02)],(x,-.56,1.72),IRON,32); box(x-.03,x+.03,-.53,-.42,1.78,1.88,IRON,.004); lamp((x,-.56,2.02),16,(1,.62,.30),.03); lamp((x,-.56,1.66),16,(1,.62,.30),.03)
    e=steps(-1.75,1.75,-2.35,FL,x2=(-3.4,3.4)); walk(-1.05,1.05,e,FL)
    d=dict(stile=.075,top=.08,bot=.11,rows=[('glass',1,1,1)]); hw=dict(k='lever',m=IRON); doorleaf(-.95,0,.012,2.476,.03,BLACK,'l',d,hw,name='dl'); doorleaf(0,.95,.012,2.476,.03,BLACK,'r',d,hw,name='dr'); group('dl'); box(-.024,.020,.018,.0305,.02,2.47,BLACK,.004,None,2,2)
    bed(-1.055,1.055,-3.9); group('wall'); lawn(-8,-1.055,-11,-3.9,GR,.13,.11,(.17,.135,.045)); lawn(1.055,8,-11,-3.9,GR,.13,.11,(.17,.135,.045)); prox('wall',(-9,-14,GR),(9,-14,GR),(9,0,GR),(-9,0,GR))
    tufts([(-2.35,-2.95,.62),(-3.3,-3.2,.72),(-2.1,-3.75,.5),(2.35,-3.0,.66),(3.2,-3.25,.74),(2.05,-3.8,.48),(4.2,-3.1,.7),(-4.3,-3.1,.7)],(.22,.20,.075),16); bushes([('s',-2.95,-1.6,.26),('s',3.0,-1.6,.28)])
    world(HERE+'/../../demo/home-design-construction/img/m_lot.webp',(10,-50),1.7,.55,(1,.66,.36),2.0); return dict(O=O,two=1,ex=.45)
def interior(ID,O):
    """the rooms behind the door: the same builder as inside.py, with photographed floors, wood, stone and cloth"""
    src=open(HERE+'/inside.py').read(); C=dict(eval('dict('+src.split('C=dict(',1)[1].split(')[ID]')[0]+')')) if ID!='modern' else {}
    a=src.index('# ---------- the shell'); b=src.index('# ---------- outside'); s=src[a:b]
    if ID=='modern': C=dict(modern=dict(wall=(.72,.69,.63),mode='plain',floor=(.4,.4,.4),trim=(.03,.03,.03),frame=(.022,.022,.024),beam=(.42,.30,.19),ceil='flat',stone=(.5,.45,.38),sofa=(.52,.42,.31),stair=None,rug=(.45,.40,.34),lamp='box'))
    C=C[ID]; ns=dict(vars(kit)); ns.update(C=C,ID=ID,R=random.Random(7),YF=.175)
    fl=dict(farm=('laminate_floor_02',2.0,False,.95,None),ranch=('laminate_floor_03',2.0,False,.62,(.30,.19,.11)),craft=('wood_floor',2.0,False,.85,(.33,.18,.08)),family=('wood_floor',2.0,False,1.15,(.42,.31,.21)),chalet=('old_wooden_floor_03',2.0,False,.9,None),modern=('smooth_concrete_floor',2.2,False,2.6,(.36,.34,.31)))[ID]
    tim=dict(farm=(.34,.19,.095),ranch=(.40,.24,.13),craft=(.30,.155,.065),family=(.42,.28,.17),chalet=(.44,.23,.095),modern=(.48,.35,.22))[ID]
    def tw(n,k=1,v=.12,rough=.9): return pbr('oak_veneer_01|'+n,1.1,tuple(q*k for q in tim),1.,.75,rough,1.1,v,False,.55)
    lightcol=lambda c:c[2]>.3
    def cloth(n,c,sz=.0): 
        m=paint(n,c,.95,0); t=m.node_tree; N,L=t.nodes,t.links; p=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); w=N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value=95; w.inputs['Distortion'].default_value=1.5; w.inputs['Detail'].default_value=2; L.new(tc.outputs['Object'],w.inputs[0]); z=N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=230; L.new(tc.outputs['Object'],z.inputs[0]); a=N.new('ShaderNodeMath'); a.operation='ADD'; L.new(w.outputs[1],a.inputs[0]); L.new(z.outputs[0],a.inputs[1]); u=N.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.45; u.inputs['Distance'].default_value=.0016; L.new(a.outputs[0],u.inputs['Height']); L.new(u.outputs[0],p.inputs['Normal']); p.inputs['Sheen Weight'].default_value=.3; return m
    pine=ID=='chalet'; WALL=pbr('oak_veneer_01|wl',1.2,(.50,.265,.115),1.,.85,1.,1.,.13,False,.5) if pine else paint('iw',C['wall'],.75,.03)
    ns.update(FLOOR=pbr(fl[0]+'|floor',fl[1],fl[4],1.,fl[3],.85,.8,.0,fl[2],.45 if fl[4] else 0,rnd=False),TRIM=tw('trim',.95,.04) if C['trim'][2]<.3 and C['trim'][0]>.1 else paint('it',C['trim'],.42,.04),FRAME=paint('ifr',C['frame'],.4,.04),BEAM=tw('beam') if not lightcol(C['beam']) else paint('ib',C['beam'],.5,.04),WALL=WALL,WALLY=WALL,CEIL=paint('ic',(.84,.83,.80) if not pine else C['wall'],.85,.03),CEILW=pbr('hinoki_planks|cw' if ID=='modern' else 'oak_veneer_01|cw',1.2,(.56,.38,.22) if ID!='chalet' else (.50,.27,.12),1.,1.0,1.,1.,.12,False,.4),
        SOFA=cloth('sofa',C['sofa']),PIL=cloth('pil',tuple(q*.9 for q in C['rug'])),PIL2=cloth('pil2',(.80,.77,.71)),THROW=cloth('thr',(.74,.69,.61)),DARK=paint('dk',(.02,.02,.022),.4,.02),WOODT=pbr('walnut_veneer|tb',1.0,tuple(q*.8 for q in tim),1.,.75,.8,1.,.06,False,.45),BOOK=paint('bk',(.55,.50,.42),.8,.05),POT=paint('pt',(.33,.31,.28),.6,.05),FIRE=emit('fire',(1,.36,.08),7),SHADE=emit('shade',(1,.76,.50),2.6),STONES=stonemats([tuple(min(1,q*k*.82) for q in C['stone']) for k in (.72,.95,1.12)],k=2),RUG=cloth('rug',C['rug']),sh=lambda c,k:tuple(min(1,x*k) for x in c),near=False,LEAF=leafmat("inleaf",(.09,.16,.05)))
    ns['BEAMY']=ns['BEAM']; 
    def base(n,col,ro=.5,met=0): return (paint(n,col,ro,.0,met),None,None)
    def wood(n,col,ax=1,ro=.42,vary=True): return tw(n,.9)
    def stonewall(x0,x1,y,z0,z1,hole=None,d=.10):
        f=lambda u,v,o:(u,y-d-o,v); box(x0,x1,y-d,y,z0,z1,ns['STONES'][0],0) if not hole else [box(a,b,y-d,y,c,e,ns['STONES'][0],0) for a,b,c,e in cuts(x0,x1,z0,z1,[hole])]
        (fieldstone(x0,x1,z0,z1,ns['STONES'],f,.22,.05,holes=[hole] if hole else ()) if ID=='chalet' else ashlar(x0,x1,z0,z1,ns['STONES'],f,.085,.05,holes=[hole] if hole else ()))
        for s,x in ((-1,x0),(1,x1)): ashlar(y-d-.03,y,z0,z1,ns['STONES'],(lambda s,x:(lambda u,v,o:(x+s*o,u if s>0 else 2*y-d-.03-u,v)))(s,x),.085,.04)
    def plant(x,y,h=1.,z=0,n=70,sp=.42):
        planter(x,y,z,ns['POT'],.21,.38); P=model('pachira_aquatica_01'); m=max((q for _,q in P),key=lambda q:center(q)[1][2]-center(q)[0][2]); lo,hi=center(m); place(m,(x,y,z+.32),h*1.1/(hi[2]-lo[2]),R.uniform(0,6))
    ns.update(base=base,wood=wood,stonewall=stonewall,plant=plant)
    s=s.replace('for y in (1.6,4.2,6.8): \n','for y in (1.6,4.2,6.8): \n        group("near" if y==1.6 else "in")\n').replace('    box(-.10,.10,-2.6,Y,RZ-.26','    group("in")\n    box(-.10,.10,-2.6,Y,RZ-.26') # the first truss passes overhead, so it is a layer of its own
    s=s.replace('near=True','group("near")').replace('near=False','group("in")').replace('y=-2.4-R.uniform(0,1.8)','y=YF').replace('-2.6','YF').replace('box(x+.0008,x+.1292,y+.0012,y+L-.0012,-.03,0,FLOOR,.002); y+=L','y+=99')
    s=s.replace("((x0,x0+f,z0,z1),(x1-f,x1,z0,z1),(x0,x1,z0,z0+f),(x0,x1,z1-f,z1))","((x0,x0+f,z0,z1),(x1-f,x1,z0,z1),(x0+f,x1-f,z0,z0+f),(x0+f,x1-f,z1-f,z1))").replace('box(x0,x1,y+.015,y+.045,q-.013,q+.013,FRAME,.002)','box(x0+f,x1-f,y+.017,y+.043,q-.0125,q+.0125,FRAME,.002)').replace('box(q-.013,q+.013,y+.015,y+.045,z0,z1,FRAME,.002)','box(q-.013,q+.013,y+.015,y+.045,z0+f,z1-f,FRAME,.002)')
    assert 'x0+f,x1-f,z0,z0+f' in s and 'y+.017,y+.043' in s
    s=s.replace("sofa(cx+1.95,cy-.55,.92,-pi/2); sofa(cx+1.95,cy+.55,.92,-pi/2)","CH(min(cx+2.0,X-.62),cy-.62); CH(min(cx+2.0,X-.62),cy+.50)")
    if ID=='modern': s=s.replace("{'farm':0,'ranch':0,'craft':-1.45,'family':1.9,'chalet':0}[ID]","-1.75").replace("elif FX<0: OP=[(-.10,2.85,.62,2.40)]","elif FX<0: OP=[(-.45,3.05,.04,2.80)]").replace("windows(o[0],o[1],o[2],o[3],Y,3 if o[1]-o[0]>3 else 2,3 if o[2]<.3 else 2)","windows(o[0],o[1],o[2],o[3],Y,3,1,.02)")
    def CH(x,y): n='modern_arm_chair_01' if ID not in('craft','chalet') else 'mid_century_lounge_chair'; whole(n,(x,y,0),1.05,-pi/2+R.uniform(-.2,.2))
    ns['CH']=CH; group('in'); exec(compile(s,'inside','exec'),ns); X,Y,Z=ns['X'],ns['Y'],ns['Z']; RZ=ns['RZ'] if C['ceil']=='vault' else Z; FX,FW,cx,cy=ns['FX'],ns['FW'],ns['cx'],ns['cy']
    group('in'); mesh([(-X,.17,0),(X,.17,0),(X,Y,0),(-X,Y,0)],[(0,1,2,3)],[(-X,.17),(X,.17),(X,Y),(-X,Y)],ns['FLOOR'],False)
    if ID=='modern':
        for i in range(int((Y-.17)/.14)): box(-X,X,.17+i*.14,.17+i*.14+.137,Z-.02,Z,ns['CEILW'],.003,None,2,0)
        ashlar(.2,Y,0,Z,ns['STONES'],lambda u,v,o:(-X+.06+o,u,v),.085,.05); [box(-X,-X+.06,.17,Y,0,Z,ns['STONES'][0],0)]
        for x in (-1.6,1.6):
            for y in (1.5,4.,6.5): lathe([(0,0),(.05,0),(.05,.012),(.066,.012),(.066,0)],(x,y,Z-.034),ns['SHADE']); lamp((x,y,Z-.12),16,(1,.80,.58),.05)
    # rug by the door
    if ID!='modern': box(-.72,.72,.62,2.35,0,.012,cloth('er',tuple(q*.8 for q in C['rug'])),.004); box(-.62,.62,.72,2.25,.004,.0135,cloth('er2',tuple(min(1,q*1.12) for q in C['rug'])),.002)
    # the land outside the back windows
    p=LOT+ID+'_lot.webp' if ID!='modern' else HERE+'/../../demo/home-design-construction/img/m_lot.webp'; i=bpy.data.images.load(p,check_existing=True); m=bpy.data.materials.new('out'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); q=t.nodes.new('ShaderNodeTexImage'); q.image=i; e=t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value=2.7 if ID!='modern' else 2.2; u=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(q.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],u.inputs[0]); LZ={'farm':-8.2,'ranch':-7.2,'craft':-8.2,'family':-6.8,'chalet':-6.2,'modern':-8.6}[ID]; W=17; o=mesh([(-W,Y+9,LZ),(W,Y+9,LZ),(W,Y+9,LZ+2*W*i.size[1]/i.size[0]),(-W,Y+9,LZ+2*W*i.size[1]/i.size[0])],[(0,1,2,3)],[(0,0),(1,0),(1,1),(0,1)],m,False); o.visible_shadow=o.visible_diffuse=False
    def area(loc,to,size,e,col): l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); add(o); o.visible_camera=False; o.visible_glossy=False; return o
    for o in ns['OP']: area(((o[0]+o[1])/2,Y+.25,(o[2]+o[3])/2),((o[0]+o[1])/2,0,.6),(o[1]-o[0],o[3]-o[2]),95*(o[1]-o[0]),(1,.95,.88))
    area((0,3.2,Z-.25),(0,3.2,0),(4,4),38,(1,.90,.78)); area((0,.5,2.4),(0,6,1.0),(1.6,.5),26,(1,.95,.88)); lamp((cx,cy-.2,2.0),26); lamp((ns['kx']-.20,3.15,1.42),14); lamp((ns['lx'],cy+1.0,1.6),16); lamp((FX,Y-.75,.75),22,(1,.42,.12),.2)
    # what the page hangs the pictures on
    y0=.17; prox('in',(-X,y0,0),(X,y0,0),(X,Y,0),(-X,Y,0)); prox('in',(-X,y0,0),(-X,Y,0),(-X,Y,Z),(-X,y0,Z)); prox('in',(X,Y,0),(X,y0,0),(X,y0,Z),(X,Y,Z)); prox('in',(-X,Y,0),(X,Y,0),(X,Y,RZ),(-X,Y,RZ))
    if C['ceil']=='vault':
        for q in (1.6,4.2,6.8): l='near' if q==1.6 else 'in'; pbox(l,-X,X,q-.10,q+.10,Z-.02,Z+.24,'fb'); pbox(l,-.10,.10,q-.09,q+.09,Z+.24,RZ-.1,'flr')
        prox('near',(-X,1.52,Z+.24),(X,1.52,Z+.24),(X,1.52,RZ),(-X,1.52,RZ))
    if C['ceil']=='coffer':
        for q in (.6,3.0,5.4,7.8): pbox('in',-X,X,q-.08,q+.08,Z-.171,Z,'fb')
    if C['ceil']=='vault': prox('in',(-X,y0,Z),(-X,Y,Z),(0,Y,RZ),(0,y0,RZ)); prox('in',(X,Y,Z),(X,y0,Z),(0,y0,RZ),(0,Y,RZ))
    else: prox('in',(-X,y0,Z),(-X,Y,Z),(X,Y,Z),(X,y0,Z))
    pbox('in',FX-FW,FX+FW,Y-.5,Y,0,Z,'flr'); pbox('in',cx-2.42,cx-1.5,cy-1.33,cy+.83,0,.86,'flrt'); qx=min(cx+2.0,X-.62); [pbox('in',qx-.4,qx+.4,q-.42,q+.42,0,.85,'flrt') for q in (cy-.62,cy+.50)]; lx=ns['lx']; prox('in',(lx-.3,cy+1.0,0),(lx+.3,cy+1.0,0),(lx+.3,cy+1.0,1.85),(lx-.3,cy+1.0,1.85)); px=X-.62 if FX<=0 else -X+.6; prox('in',(px-.5,Y-.75,0),(px+.5,Y-.75,0),(px+.5,Y-.75,1.75),(px-.5,Y-.75,1.75)); pbox('in',cx-.62,cx+.62,cy-.62,cy+.12,.0,.42,'flrt')
    if C['stair']: x=-X+1.05; prox('in',(x,3.5,0),(x,Y,0),(x,Y,Z+.3),(x,3.5,1.1)); prox('in',(-X,3.5,0),(x,3.5,0),(x,7.5,Z),(-X,7.5,Z))
    kx=ns['kx']; pbox('near',kx-.42,kx,2.75,4.25,0,.87,'flrt'); prox('near',(kx-.2,2.6,.8),(kx-.2,4.4,.8),(kx-.2,4.4,1.7),(kx-.2,2.6,1.7)); prox('near',(-X+.45,2.2,0),(-X+.45,4.4,0),(-X+.45,4.4,1.75),(-X+.45,2.2,1.75)); prox('near',(-X,2.75,0),(-X+.95,2.75,0),(-X+.95,2.75,1.75),(-X,2.75,1.75))
    group('wall')
# ================= pictures =================
info=globals()[ID](); O=info['O']; kit.PROX.setdefault('wall',[]); interior(ID,O); TX,TY=.7265,.60
def ez(y): t=min(1,max(0,(y+5.0)/2.2)); t=t*t*(3-2*t); return 1.12+(1.55-1.12)*t
# name: layers seen, camera y, size, field, is the doorway left open, exposure
def Q(w): return (w,round(w*TY/TX/2)*2)
SH=dict(w1=(('wall',),-7.0,Q(1920)),w2=(('wall',),-4.3,Q(2400)),w3=(('wall',),-2.5,Q(2200)),w4=(('wall',),-1.15,Q(1920)),p1=(('post',),-7.0,Q(1920)),p2=(('post',),-4.2,Q(2400)),g1=(('plant',),-7.0,Q(1920)),b1=(('bush',),-7.0,Q(1920)),t0=(('pot',),-7.0,Q(1920)),t1=(('pot',),-4.3,Q(1600)),t2=(('pot',),-2.3,Q(1600)),r0=(('in',),-3.6,(1500,2000)),ra=(('in',),-1.2,Q(2200)),rm=(('in',),.5,Q(2200)),r2=(('in',),1.6,Q(2560)),na=(('near',),-1.2,Q(1800)),n2=(('near',),1.6,Q(2200)))
for k in ('dl','dr'):
    if k in G: SH[k]=((k,),-1.9,None)
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.sensor_width=36; cd.sensor_fit='HORIZONTAL'; cd.clip_start=.04
S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.use_adaptive_sampling=True; c.adaptive_threshold=float(os.environ.get('TH','.05')); c.adaptive_min_samples=int(os.environ.get('MN','6')); c.denoising_prefilter='ACCURATE'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=int(os.environ.get('MB','5')); c.diffuse_bounces=min(3,int(os.environ.get('MB','5'))-2); c.glossy_bounces=2; c.transparent_max_bounces=10; c.sample_clamp_indirect=6; c.caustics_reflective=c.caustics_refractive=False; S.render.use_persistent_data=False
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.image_settings.file_format='PNG'; S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'
HO=bpy.data.materials.new('hold'); HO.use_nodes=True; HO.node_tree.nodes.clear(); a=HO.node_tree.nodes.new('ShaderNodeHoldout'); b=HO.node_tree.nodes.new('ShaderNodeOutputMaterial'); HO.node_tree.links.new(a.outputs[0],b.inputs[0]); group('hold'); hold=quad([(O[0],.176,.0),(O[1],.176,.0),(O[1],.176,O[3]),(O[0],.176,O[3])],HO); HOLD=[hold]+[quad([(a,y,c),(b,y,c),(b,y,d),(a,y,d)],HO) for a,b,c,d,y in info.get('holes',[])]
for hold in HOLD: hold.visible_diffuse=hold.visible_glossy=hold.visible_shadow=False
META={}
def shot(n,go=True):
    L,y,sz=SH[n]; leaf=n in('dl','dr'); inside=L[0] in('in','near'); z=ez(y); x=0.
    if leaf:
        cd.sensor_fit='HORIZONTAL'; B=[o for o in G[n] if o.type=='MESH']; bpy.context.view_layer.update(); P=[o.matrix_world@Vector(q) for o in B for q in o.bound_box]; x0,x1,z0,z1=min(p.x for p in P)-.02,max(p.x for p in P)+.02,min(p.z for p in P)-.01,max(p.z for p in P)+.01; d=.03-y; z=1.35; x=(x0+x1)/2*.0
        tx0,tx1,tz0,tz1=(x0-x)/d,(x1-x)/d,(z0-z)/d,(z1-z)/d; h=2150; w=int(h*(tx1-tx0)/(tz1-tz0)); fw=tx1-tx0; cd.lens=36/fw; cd.shift_x=(tx0+tx1)/2/fw; cd.shift_y=(tz0+tz1)/2/fw; sz=(w,h); win=[tx0,tx1,tz0,tz1]
    else: tx=.45 if n=='r0' else TX; cd.lens=36/(2*tx) if n!='r0' else 36/(2*.6); cd.sensor_fit='HORIZONTAL' if n!='r0' else 'VERTICAL'; cd.sensor_height=36; cd.shift_x=cd.shift_y=0; win=[-tx,tx,-TY,TY]
    cam.location=(x,y,z); cam.rotation_euler=(pi/2,0,0); META[n]=dict(l=n if leaf else L[0],p=[x,y,z],w=[round(q,5) for q in win])
    if not go: return
    for g,os_ in G.items():
        for o in os_:
            if o.type!='MESH': 
                if g=='in': o.hide_render=False
                continue
            o.is_holdout=g=='wall' and L[0] in('post','pot','bush','plant')
            v=g in L or o.is_holdout or (g in('in','near') and L[0]=='wall') or (g=='back' and False) or (g=='hold' and L[0]=='wall'); o.visible_camera=v
            if leaf or L[0]=='pot' : pass
            if g in('dl','dr'): o.hide_render=inside or (L[0]=='wall')  # the doorway is lit as if open; the leaves are their own pictures
    S.view_settings.exposure=(.10 if inside else info.get('ex',0)); c.samples=max(8,SPP-3) if inside else SPP; c.adaptive_threshold=float(os.environ.get('TH','.05'))*(1.6 if inside else 1); S.render.resolution_x,S.render.resolution_y=sz; S.render.resolution_percentage=PC; S.render.filepath=f'{OUT}/{ID}_{n}.png'
    if os.environ.get('PATCH'): # render one small area again and set it into the finished picture
        import numpy as np
        from PIL import Image
        RC=[(h_[0],h_[1],h_[4],h_[2],h_[3]) for h_ in info.get('holes',[])] if n[0]=='w' else info.get('spots',[]) if n[0] in 'rn' else []
        if ID in('farm','chalet'): RC=[(-3.3,3.3,1.48,2.6,5.3)] if n in('r0','ra','na') else []
        for xa,xb,y_,za,zb in RC:
            u=[((q-x)/(y_-y)-win[0])/(win[1]-win[0]) for q in (xa,xb)]; v=[((q-z)/(y_-y)-win[2])/(win[3]-win[2]) for q in (za,zb)]; m=.004; u0,u1,v0,v1=max(0,u[0]-m),min(1,u[1]+m),max(0,v[0]-m),min(1,v[1]+m)
            if u1<=u0 or v1<=v0: continue
            S.render.use_border=True; S.render.use_crop_to_border=False; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=u0,u1,v0,v1; S.cycles.samples=22; f=f'{OUT}/{ID}_{n}.png'; g=f'{OUT}/patch.png'; S.render.filepath=g; bpy.ops.render.render(write_still=True); A=np.asarray(Image.open(f).convert('RGBA')).copy(); B=np.asarray(Image.open(g).convert('RGBA')); H_,W_=A.shape[:2]; p,q,r_,t_=int(u0*W_)+3,int(u1*W_)-3,int((1-v1)*H_)+3,int((1-v0)*H_)-3; A[r_:t_,p:q]=B[r_:t_,p:q]; Image.fromarray(A).save(f); print('PATCHED',n,flush=True)
        S.render.use_border=False; return
    bpy.ops.render.render(write_still=True); print('SHOT',n,flush=True)
if WHAT=='test':
    for g,os_ in G.items():
        for o in os_:
            if g in('back','hold'): o.visible_camera=False
    y=float(os.environ.get('CY','-7')); cam.location=(float(os.environ.get('CX','0')),y,ez(y)); cam.rotation_euler=(pi/2,0,0); cd.lens=36/(2*TX); S.view_settings.exposure=float(os.environ.get('EX','0')) if y<-.3 else .10; c.samples=SPP; S.render.film_transparent=False; S.render.resolution_x,S.render.resolution_y=2560,2114 if os.environ.get('TALL') else 1440; S.render.resolution_percentage=PC; S.render.filepath=f'{OUT}/{ID}_test{os.environ.get("TAG","")}.png'; bpy.ops.render.render(write_still=True)
else:
    N=list(SH) if WHAT=='all' else WHAT.split(',')
    for n in SH: 
        shot(n,n in N and not (os.environ.get('SKIP') and os.path.exists(f'{OUT}/{ID}_{n}.png')))
    f=f'{OUT}/{ID}.json'; J=json.load(open(f)) if os.path.exists(f) else dict(shots={}); J['shots']=META; J.update(prox=kit.PROX,O=O,two=info['two'],dy=info.get('dy',0),g=info.get('g',''),X=3.2); json.dump(J,open(f,'w'))
