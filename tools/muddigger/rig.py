"""The Mud Digger demo truck: a crew cab one ton pickup with a coil sprung solid front axle and leaf springs in back, stock and lifted parts side by side.
It is an illustration made for the demo. The layout follows photos of real trucks and of a finished install, no maker's body or badge is copied. Meters, x forward, y left, z up.
Uses the sheet metal tools of tools/monroe (truck.py, cab.py).  Other scripts exec this file."""
import sys,os
HERE=os.environ.get('RIG','/home/claude/riverbend-web-co/tools/muddigger'); MON=os.path.join(HERE,'../monroe'); KEEP=sys.argv; sys.argv=['truck.py','/tmp/md_x','s','0','0']
T=open(MON+'/truck.py').read(); exec(compile(T[:T.index('def text(')],'truck','exec')); C=open(MON+'/cab.py').read(); C=C.replace("sink=0.,drop=.003,flat=False):","sink=0.,drop=.003,flat=False,sv=None):").replace("gx,gy=[np.arange(lo[i]+step*.5,hi[i],step) for i in(0,1)]","sv=sv or step; gx,gy=np.arange(lo[0]+step*.5,hi[0],step),(np.arange(lo[1]+sv*.5,hi[1],sv) if sv==step else np.arange(math.ceil(lo[1]/sv)*sv,hi[1],sv))").replace("%2)*step*.5","%2)*step*.5*(sv==step)").replace("near(ins[0],g)>step*.35","near(ins[0],g)>min(step,sv*1.6)*.35").replace("near(h,g)>step*.35","near(h,g)>min(step,sv*1.6)*.35"); assert "%2)*step*.5*(sv==step)" in C and 'math.ceil(lo[1]/sv)' in C # rows can be closer than columns, so pressed lines stay straight
iw=C.index('# ---------- wheels:'); exec(compile(C[:iw],'cab','exec')); sys.argv=KEEP
def part(a,b): return C[C.index(a):C.index(b)]
def run(s,*reps):
    for q in reps:
        assert q[0] in s,('missing',q[0][:70]); s=s.replace(q[0],q[1])
    exec(compile(s,'cab','exec'),globals())
SUSP=M('susp',(.008,.05,.42),.30,.35,.9,.06,30); DISC=M('disc',(.42,.43,.44),.30,1.,0,.4,60); WPAINT=M('wheel',(.02,.02,.022),.32,.4,.6); WFACE=M('wface',(.62,.63,.65),.22,1.); LINER=M('liner',(.02,.02,.021),.85,0,0,.9,220); LBAR=M('lbar',(1,1,1),.3,0,0,0,30,(.92,.96,1.),10); ROCK=M('rock',(.1,.25,1),.3,0,0,0,30,(.05,.22,1.),12); FOG=M('fog',(1,1,1),.3,0,0,0,30,(.95,.97,1.),10)
FNT=next((p for p in ('/tmp/work/md/anton.ttf',) if os.path.exists(p)),None)
def word(s,size,loc,rot,m,ex=.002,sh=.0,bev=.0,sp=1.):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.extrude=ex; c.align_x='CENTER'; c.align_y='CENTER'; c.shear=sh; c.space_character=sp; c.bevel_depth=bev
    if FNT: c.font=bpy.data.fonts.load(FNT)
    o=bpy.data.objects.new('t',c); S.collection.objects.link(o); o.data.materials.append(m); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); q=put(me,m,False); q.location=loc; q.rotation_euler=rot; return q
WR=.44; FX,RX=.215,-3.845; CF,CB=-.488,-2.98; BK=-5.10; TY=.862
# ================= chassis: rails with their holes, crossmembers, engine
use('frame')
rs_=part('def rail(s):','def cross(x'); a=rs_.index('    for X,L in ((FX,.60)'); b=rs_.index('    # wiring harness'); run(rs_[:a]+rs_[b:],("(-5.5,y-s*.045,.846)","(-5.0,y-s*.045,.846)"),("range(12)","range(10)"))
run(part('def cross(x','for x in (-.62,-1.55')); 
for x in (-.62,-1.55,-2.42,-3.20,-4.45): cross(x)
cross(BK+.012,n=4); box(.86,.70,-.43,.43,.66,.80,FRAME,.012)
for s in(-1,1): # body mounts
    for x in (-.70,-1.75,-2.80,-3.25,-4.85): box(x-.05,x+.05,s*.43,s*.60,.772,.790,FRAME,.004); lathe([(0,0),(.040,0),(.045,.012),(.045,.040),(.036,.055),(0,.055)],(x,s*.545,.790),'z',RUB,20)
# spring tower: a pressed cup over the coil, tied down the rail, with the shock mount behind it
CY=.545; CTOP=.945; CBOT=.505; SHX=FX-.155; SHT=1.03
def tower(s):
    lathe([(.0,.030),(.060,.030),(.088,.018),(.096,0),(.096,-.030),(.090,-.030),(.090,-.004),(.082,.008),(0,.010)],(FX,s*CY,CTOP+.012),'z',FRAME,40)
    for dx in (-.10,.10): prism([(s*.424,.66),(s*.424,.985),(s*(CY+.02),.985),(s*(CY+.04),.955),(s*.50,.80),(s*.455,.66)],FX+dx-.005,FX+dx+.005,FRAME,'x',.002)
    box(FX-.105,FX+.105,s*.418,s*.434,.64,.985,FRAME,.003); [hexnut((FX+dx,s*.434,z),'y',.012,.012,STEEL,True,s) for dx in (-.07,.0,.07) for z in (.70,.79)]
    tube([(SHX+.075,s*.43,.93),(SHX+.055,s*.50,1.035),(SHX,s*(CY+.005),1.062),(SHX-.055,s*.50,1.035),(SHX-.075,s*.43,.93)],.017,FRAME,12,8); box(SHX-.055,SHX+.055,s*(CY-.055),s*(CY+.050),SHT+.012,SHT+.020,FRAME,.002)
    lathe([(0,-.075),(.028,-.072),(.034,-.050),(.030,-.030),(.036,-.012),(.036,0),(0,0)],(FX,s*CY,CTOP-.0),'z',RUB,24)
    # radius arm bracket
    for q in(-1,1): prism([(-.70,.64),(-.90,.64),(-.845,.475),(-.775,.475)],s*.475+q*.040-.004,s*.475+q*.040+.004,FRAME,'y',.002)
    box(-.72,-.88,s*.425,s*.52,.632,.642,FRAME,.003); hexnut((-.81,s*.519,.512),'y',.014,.014,STEEL,True,s)
mir(tower)
# track bar and steering gear brackets
prism([(FX+.075,.80),(FX+.20,.80),(FX+.175,.560),(FX+.105,.560)],.400,.412,FRAME,'y',.003); prism([(FX+.075,.80),(FX+.20,.80),(FX+.175,.560),(FX+.105,.560)],.340,.352,FRAME,'y',.003); hexnut((FX+.14,.412,.595),'y',.014,.014,STEEL)
rbox((FX+.30,.47,.77),(.17,.13,.16),GREY,.03,4); lathe([(.05,0),(.05,-.05),(.03,-.06),(.03,-.10),(0,-.10)],(FX+.30,.47,.69),'z',GREY,28); prism([(FX+.27,.505),(FX+.34,.505),(FX+.335,.35),(FX+.285,.35)],.578,.598,GREY,'z',.006) if 0 else rod((FX+.30,.47,.60),(FX+.315,.36,.585),.019,GREY,16)
# rear hangers, shackles and shock crossmember
LZ=.560; LL=.74
def hang(s):
    for q in(-1,1):
        e=RX+q*LL
        if q>0:
            for yy in (-.046,.046): prism([(e-.040,LZ+.085),(e+.040,LZ+.085),(e+.075,.80),(e-.075,.80)],s*.53+yy-.004,s*.53+yy+.004,FRAME,'y',.002)
        else:
            for yy in (-.043,.043): prism([(e+.020,LZ+.095),(e-.020,LZ+.095),(e-.052,LZ+.215),(e-.010,LZ+.225)],s*.53+yy-.004,s*.53+yy+.004,FRAME,'y',.002)
        box(e-.075-(0 if q>0 else .03),e+.055-(0 if q>0 else .03),s*.43,s*.585,.70 if q>0 else .755,.80,FRAME,.006)
    prism([(RX-.20,.79),(RX-.12,.79),(RX-.13,.90),(RX-.19,.90)],s*.44,s*.64,FRAME,'y',.004); lathe([(.052,0),(.060,-.05),(.050,-.11),(.034,-.14),(0,-.145)],(RX,s*.475,.632),'z',RUB,24)
mir(hang)
# tank, exhaust to the right rear corner, receiver hitch
rbox((-2.55,.62,.665),(1.05,.34,.28),PLAST,.06,6); [rbox((-2.17-.25*i,.62,.665),(.05,.352,.292),PLAST,.062,6) for i in range(4)]; [rbox((x,.62,.665),(.04,.364,.304),STEEL,.064,6) for x in (-2.32,-2.80)]
tube([(-.3,-.30,.72),(-.9,-.27,.60),(-1.6,-.24,.58),(-2.05,-.24,.58)],.042,STEEL,18,12); lathe([(0,0),(.048,0),(.053,-.03),(.108,-.055),(.115,-.075),(.115,-.72),(.108,-.74),(.053,-.765),(.048,-.80),(0,-.80)],(-2.05,-.24,.585),'x',STEEL,40,30)
tube([(-2.85,-.24,.585),(-3.10,-.24,.62),(-3.35,-.27,.70),(-3.62,-.36,.735),(-3.95,-.36,.735),(-4.22,-.44,.70),(-4.44,-.66,.60),(-4.66,-.84,.575)],.042,STEEL,18,12)
use('tipS'); lathe([(.040,.02),(.046,.02),(.046,-.13),(.042,-.13),(.042,.02)],(-4.66,-.84,.575),'x',CHR,36).rotation_euler=(0,math.radians(-3),math.radians(38))
use('tipN'); o=lathe([(.050,.05),(.055,.05),(.075,0),(.080,-.20),(.072,-.20),(.068,-.01),(.050,.02)],(-4.66,-.84,.575),'x',CHR,8,10); o.rotation_euler=(math.radians(22.5),math.radians(-3),math.radians(38)); o=lathe([(.081,-.150),(.084,-.150),(.084,-.185),(.081,-.185)],(-4.66,-.84,.575),'x',SUSP,8,10); o.rotation_euler=(math.radians(22.5),math.radians(-3),math.radians(38))
use('frame'); box(-5.04,-5.12,-.46,.46,.60,.68,FRAME,.010); box(-5.10,-5.24,-.040,.040,.585,.665,FRAME,.005); box(-5.242,-5.246,-.028,.028,.597,.653,SEAL,0)
for s in(-1,1): prism([(-4.90,.63),(-5.13,.59),(-5.13,.70),(-4.90,.80)],s*.437,s*.449,FRAME,'y',.003); lathe([(.014,-.006),(.026,-.006),(.026,.006),(.014,.006)],(-5.22,s*.11,.62),'x',FRAME,16)
run(part("use('engine')\n",'# ---------- driveline and axles'))
# ================= front axle
use('axf'); ZA=WR; DYF=.20
rod((FX,-.70,ZA),(FX,.70,ZA),.046,GREY,36)
o=lathe([(0,.215),(.040,.215),(.046,.19),(.060,.13),(.105,.09),(.150,.06),(.166,0),(.150,-.055),(.10,-.095),(0,-.115)],(FX,DYF,ZA),'x',GREY,44,45); o.scale=(-1,1,1)
lathe([(.150,-.060),(.150,-.072),(.120,-.100),(.05,-.122),(0,-.126)],(FX+.0,DYF,ZA),'x',GREY,44,45).scale=(-1,1,1)
for i in range(10): a=2*pi*i/10; hexnut((FX+.066,DYF+.138*math.cos(a),ZA+.138*math.sin(a)),'x',.0085,.010,STEEL,True,1)
for s in(-1,1): lathe([(.046,-.07),(.075,-.04),(.075,.04),(.046,.07)],(FX,DYF+s*.13,ZA),'y',GREY,30)
def fr(s):
    # coil perch, shock perch, C, knuckle, ball joints
    lathe([(0,.0),(.088,0),(.094,.006),(.094,.016),(.060,.020),(.050,.050),(0,.055)],(FX,s*CY,CBOT-.018),'z',GREY,36); rbox((FX,s*CY,.468),(.11,.13,.05),GREY,.012,3)
    prism([(FX-.03,.50),(FX-.03,.40),(SHX-.035,.43),(SHX-.035,.50)],s*(CY-.035),s*(CY-.028),GREY,'y',.003); prism([(FX-.03,.50),(FX-.03,.40),(SHX-.035,.43),(SHX-.035,.50)],s*(CY+.035),s*(CY+.028),GREY,'y',.003); rod((SHX,s*(CY-.05),.465),(SHX,s*(CY+.05),.465),.009,STEEL,12)
    prism([(s*.665,.36),(s*.725,.335),(s*.735,.375),(s*.700,.41),(s*.700,.47),(s*.735,.515),(s*.722,.555),(s*.665,.52)],FX-.045,FX+.045,GREY,'x',.010)
    rbox((FX,s*.755,ZA),(.10,.050,.235),GREY,.018,4); [lathe([(0,-.022),(.030,-.022),(.034,0),(.026,.020),(0,.026)],(FX,s*.735,z),'z',STEEL,24) for z in (.337,.553)]
    # radius arm wedges on the axle
    for q in(-1,1): prism([(FX+q*.055,.485),(FX+q*.135,.470),(FX+q*.140,.380),(FX+q*.055,.385)],s*.445,s*.452,GREY,'y',.003); prism([(FX+q*.055,.485),(FX+q*.135,.470),(FX+q*.140,.380),(FX+q*.055,.385)],s*.505,s*.512,GREY,'y',.003); hexnut((FX+q*.105,s*.512,.425),'y',.012,.012,STEEL,True,s)
    # steering arm
    prism([(FX+.03,s*.735),(FX+.03,s*.775),(FX+.215,s*.705),(FX+.215,s*.655)],.395,.420,GREY,'z',.006) if 0 else rod((FX+.03,s*.755,.405),(FX+.205,s*.675,.405),.021,GREY,14)
mir(fr)
prism([(FX+.10,.62),(FX+.18,.62),(FX+.18,.46),(FX+.10,.46)],-.52,-.532,GREY,'y',.003); prism([(FX+.10,.62),(FX+.18,.62),(FX+.18,.46),(FX+.10,.46)],-.455,-.467,GREY,'y',.003); box(FX+.02,FX+.18,-.53,-.455,.455,.475,GREY,.004)
use('steer') # tie rod, drag link, stabilizer
rod((FX+.205,-.675,.405),(FX+.205,.675,.405),.0205,GREY,18); [lathe([(0,-.03),(.027,-.03),(.030,-.01),(.022,.016),(.012,.030),(0,.030)],(FX+.205,s*.675,.415),'z',BLACK,20) for s in(-1,1)]; [lathe([(.0205,-.03),(.027,-.03),(.027,.03),(.0205,.03)],(FX+.205,s*.50,.405),'y',STEEL,18) for s in(-1,1)]
use('drag'); tube([(FX+.315,.36,.585),(FX+.30,.20,.555),(FX+.26,-.35,.475),(FX+.235,-.60,.44)],.0185,GREY,14,8); lathe([(0,-.03),(.027,-.03),(.030,-.01),(.022,.016),(0,.024)],(FX+.232,-.62,.44),'z',BLACK,20); lathe([(0,-.024),(.026,-.02),(.028,.01),(0,.02)],(FX+.316,.36,.575),'z',BLACK,20)
use('stab'); rod((FX+.262,.05,.452),(FX+.262,-.26,.452),.026,GREY,24); rod((FX+.262,-.26,.452),(FX+.262,-.46,.452),.008,CHR,14); [lathe([(.012,-.016),(.022,-.016),(.022,.016),(.012,.016)],(FX+.262,y,.452),'x',RUB,18) for y in (.07,-.475)]
def brake(s,ax,X,inner):
    y=s*.800; use(ax); lathe([(.075,-s*.02),(.178,-s*.018),(.182,-s*.016),(.182,-s*.004),(.0,-s*.004)],(X,y,WR),'y',DISC,64,30); lathe([(.075,s*.018),(.178,s*.018),(.182,s*.016),(.182,s*.004),(.0,s*.004)],(X,y,WR),'y',DISC,64,30)
    lathe([(.095,-s*.03),(.095,s*.040),(.080,s*.055),(.066,s*.058),(.062,s*.10),(.050,s*.108),(0,s*.108)],(X,y,WR),'y',GREY,40,35)
    a0=math.radians(150 if X==FX else 20); v=[];f=[]; n=12
    for i in range(n+1):
        a=a0+math.radians(62)*(i/n)
        for r,h in ((.118,-.050),(.196,-.055),(.202,-.030),(.202,.034),(.190,.046),(.118,.040)): v.append((X+r*math.cos(a),y+s*h,WR+r*math.sin(a)))
    k=6
    for i in range(n):
        for j in range(k): f.append((i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k))
    f+=[tuple(range(k-1,-1,-1)),tuple(range(n*k,n*k+k))]; o=put(mesh(v,f),GREY,False); w=o.modifiers.new('b','BEVEL'); w.width=.006; w.segments=3; w.limit_method='ANGLE'
    [hexnut((X+.160*math.cos(a0+math.radians(q)),y-s*.052,WR+.160*math.sin(a0+math.radians(q))),'y',.012,.012,STEEL,True,-s) for q in (8,54)]
for s in(-1,1): brake(s,'axf',FX,1); brake(s,'axr',RX,1)
# ================= springs, shocks and arms: stock (S) and new (N)
def coil(c,z0,z1,R,r,n,m,tight=0.,k=12,seg=26):
    N_=int(n*seg); P=[]
    for i in range(N_+1):
        t=i/N_; u=t+tight*math.sin(2*pi*t)*.0; e=.55/n; h=np.interp(t,[0,e,1-e,1],[0,r*1.1,z1-z0-r*1.1,z1-z0]) # flat ends
        if tight: h=np.interp(t,[0,e,.62,1-e,1],[0,r*1.1,(z1-z0)*.74,z1-z0-r*1.1,z1-z0]) # dual rate: tighter at the top
        P.append((c[0]+R*math.cos(2*pi*n*t),c[1]+R*math.sin(2*pi*n*t),z0+h))
    v=[];f=[]
    for i,p in enumerate(P):
        a,b=Vector(P[max(0,i-1)]),Vector(P[min(N_,i+1)]); d=(b-a).normalized(); o_=Vector((p[0]-c[0],p[1]-c[1],0)).normalized(); w=d.cross(o_).normalized(); u_=w.cross(d)
        for j in range(k): q=2*pi*j/k; v.append(Vector(p)+u_*r*math.cos(q)+w*r*math.sin(q))
    for i in range(N_):
        for j in range(k): f.append((i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k))
    f+=[tuple(range(k)),tuple(range(N_*k+k-1,N_*k-1,-1))]; put(mesh(v,f),m,True,60)
def eye(c,m,ax='y',w=.030,r=.023): lathe([(.010,-w),(r,-w),(r,w),(.010,w)],c,ax,m,24); lathe([(.0,-w-.003),(.014,-w-.003),(.014,w+.003),(0,w+.003)],c,ax,RUB,18)
for s,L in ((1,'L'),(-1,'R')):
    use('coilS'+L); coil((FX,s*CY),CBOT,CTOP,.071,.0092,6.6,BLACK)
    use('coilN'+L); coil((FX,s*CY),CBOT,CTOP,.073,.0100,8.4,SUSP,1.)
    use('shSu'+L); lathe([(0,.0),(.030,0),(.034,.006),(.034,.30),(.0,.31)],(SHX,s*CY,SHT-.315),'z',BLACK,30); rod((SHX,s*CY,SHT-.01),(SHX,s*CY,SHT+.045),.008,STEEL,12); [lathe([(0,0),(.022,0),(.022,.012),(0,.012)],(SHX,s*CY,z),'z',RUB,20) for z in (SHT-.002,SHT+.020)]
    use('shSl'+L); rod((SHX,s*CY,.485),(SHX,s*CY,SHT-.10),.0075,CHR,14); eye((SHX,s*CY,.465),BLACK)
    use('shNu'+L); lathe([(0,0),(.030,0),(.035,.004),(.035,.018),(.0325,.022),(.0325,.330),(.036,.334),(.036,.362),(.020,.372),(0,.372)],(SHX,s*CY,SHT-.378),'z',ALU,40); lathe([(.0328,.236),(.0335,.236),(.0335,.312),(.0328,.312)],(SHX,s*CY,SHT-.378),'z',SUSP,40); rod((SHX,s*CY,SHT-.01),(SHX,s*CY,SHT+.050),.009,STEEL,12); [lathe([(0,0),(.024,0),(.024,.012),(0,.012)],(SHX,s*CY,z),'z',RUB,20) for z in (SHT-.002,SHT+.020)]
    lathe([(0,0),(.022,0),(.026,.006),(.026,.150),(.022,.156),(0,.156)],(SHX-.072,s*(CY+.012),SHT-.300),'z',ALU,32); [lathe([(.0262,z),(.029,z),(.029,z+.012),(.0262,z+.012)],(SHX-.072,s*(CY+.012),SHT-.300),'z',BLACK,28) for z in (.03,.11)]; [rbox((SHX-.043,s*(CY+.006),SHT-.300+z),(.020,.022,.014),BLACK,.003,2) for z in (.036,.116)]; tube([(SHX-.072,s*(CY+.012),SHT-.144),(SHX-.072,s*(CY+.014),SHT-.085),(SHX-.048,s*(CY+.010),SHT-.040),(SHX-.018,s*(CY+.004),SHT-.030)],.0068,BLACK,10,8) # remote reservoir on a short hose
    use('shNl'+L); rod((SHX,s*CY,.485),(SHX,s*CY,SHT-.12),.0105,CHR,18); eye((SHX,s*CY,.465),ALU); lathe([(.011,0),(.020,0),(.020,.018),(.011,.018)],(SHX,s*CY,.487),'z',RUB,20)
    # what each kit level adds: a remote reservoir on a braided hose, a piggyback, a coil over the shock, and the adjuster knobs
    def can_(c,h,r): lathe([(0,0),(r*.90,0),(r,.006),(r,.026),(r*.94,.030),(r*.94,h-.034),(r,h-.030),(r,h-.006),(r*.90,h),(0,h)],c,'z',ALU,32); lathe([(r*.955,h*.34),(r*.965,h*.34),(r*.965,h*.70),(r*.955,h*.70)],c,'z',SUSP,32)
    use('shNr'+L); rx,ry=SHX-.150,s*(CY+.045); can_((rx,ry,.735),.225,.031); [lathe([(.031,z),(.0345,z),(.0345,z+.014),(.031,z+.014)],(rx,ry,.735),'z',BLACK,28) for z in (.050,.160)]; [rbox((rx,s*(CY-.030),.735+z),(.020,.080,.010),BLACK,.002,2) for z in (.057,.167)]; tube([(rx,ry,.960),(rx+.004,ry,1.000),(rx+.045,s*(CY+.050),1.026),(SHX-.055,s*(CY+.045),1.000),(SHX-.036,s*(CY+.020),SHT-.045),(SHX-.030,s*(CY+.004),SHT-.052)],.0075,STEEL,10,14); lathe([(0,0),(.012,0),(.012,.016),(0,.016)],(rx,ry,.958),'z',SUSP,6)
    use('shNp'+L); px,py=SHX-.030,s*(CY+.066); can_((px,py,SHT-.285),.215,.027); rbox(((SHX+px)/2,(s*CY+py)/2,SHT-.052),(.052,.110,.030),ALU,.008,3,(0,0,s*-.42)); lathe([(.0355,.0),(.0385,.0),(.0385,.016),(.0355,.016)],(SHX,s*CY,SHT-.250),'z',SUSP,36)
    use('shNc'+L); coil((SHX,s*CY),.560,SHT-.055,.0535,.0076,8.2,SUSP,1.); lathe([(.034,0),(.064,0),(.064,.008),(.048,.016),(.034,.016)],(SHX,s*CY,.548),'z',ALU,36); [lathe([(.0355,z),(.063,z),(.063,z+.009),(.0355,z+.009)],(SHX,s*CY,SHT-.055),'z',ALU,24) for z in (.0,.013)]
    use('shNk'+L); lathe([(0,-.016),(.017,-.016),(.018,-.012),(.018,0),(0,0)],(SHX-.150,s*(CY+.045),.735),'z',RED,14); lathe([(0,0),(.015,0),(.015,.016),(0,.017)],(SHX,s*CY,.512),'z',RED,14)
    # radius arms. Stock: a forged I beam. New: boxed plate with cutouts. They swing on the frame bracket at the back
    use('armS'+L); y=s*.4785; prism([(FX+.150,.445),(FX+.150,.405),(FX+.02,.375),(FX-.16,.392),(-.52,.470),(-.78,.488),(-.84,.500),(-.84,.525),(-.78,.537),(-.50,.522),(FX-.18,.452),(FX-.04,.455)],y-.010,y+.010,GREY,'y',.004); prism([(FX+.12,.420),(FX+.02,.388),(-.52,.480),(-.78,.500),(-.78,.508),(-.52,.490),(FX,.400),(FX+.12,.430)],y-.022,y+.022,GREY,'y',.003); eye((-.81,y,.512),GREY,'y',.030,.034); [eye((FX+q*.105,y,.425),GREY,'y',.024,.028) for q in(-1,1)]
    use('armN'+L); A_o=rnd([(FX+.150,.462,.02),(FX+.150,.395,.02),(FX,.360,.05),(-.35,.415,.1),(-.80,.468,.03),(-.86,.512,.03),(-.80,.556,.03),(-.42,.540,.1),(FX-.16,.470,.08)],.02,5,.03); hs=[rnd([(FX-.13-.155*i,.400+.0165*i),(FX-.235-.155*i,.412+.0165*i),(FX-.215-.155*i,.468+.0145*i),(FX-.155-.155*i,.460+.0145*i)],.014,4,.02) for i in range(4)]
    for q in(-1,1): panel(lambda a,b,yy=y+q*.024:np.stack([a,np.full(len(a),yy),b],1),A_o,SUSP,hs,sg=-q,step=.06,edge=.002,flange=.006,back=SUSP,drop=.001)
    v=[];f=[]; E_=ccw(A_o)-edgen(ccw(A_o))*.006; n=len(E_)
    for p in E_: v+=[(p[0],y-.022,p[1]),(p[0],y+.022,p[1])]
    put(mesh(v,[(2*i,2*((i+1)%n),2*((i+1)%n)+1,2*i+1) for i in range(n)]),SUSP,True,40); eye((-.81,y,.512),STEEL,'y',.030,.036); [eye((FX+q*.105,y,.425),STEEL,'y',.024,.028) for q in(-1,1)]
    # braided brake line
    use('lineS'+L); tube([(FX-.05,s*.44,.80),(FX-.10,s*.54,.74),(FX-.12,s*.66,.60),(FX-.10,s*.74,.52)],.0055,RUB,8,10)
    use('lineN'+L); tube([(FX-.05,s*.44,.80),(FX-.13,s*.56,.76),(FX-.19,s*.68,.62),(FX-.14,s*.75,.51),(FX-.10,s*.745,.50)],.0055,WFACE,10,14); [lathe([(0,-.012),(.009,-.012),(.009,.012),(0,.012)],p,'y',CHR,6) for p in ((FX-.05,s*.44,.80),(FX-.10,s*.745,.50))]
for k,m in (('S',GREY),('N',SUSP)):
    use('tb'+k); P=[(FX+.14,.376,.595),(FX+.145,.26,.600),(FX+.15,.02,.590),(FX+.15,-.30,.566),(FX+.14,-.494,.550)]; tube(P,.0195 if k=='S' else .0225,m,18,8); eye(P[0],m,'x',.028,.030); eye(P[-1],m,'x',.028,.030)
    if k=='N': lathe([(.0225,-.05),(.030,-.05),(.030,.05),(.0225,.05)],(FX+.15,-.18,.576),'y',STEEL,6,20); [lathe([(.0225,-.008),(.033,-.008),(.033,.008),(.0225,.008)],(FX+.15,-.18+q*.062,.576),'y',CHR,6,20) for q in(-1,1)]
use('sway'); tube([(FX-.02,.66,.62),(FX+.30,.65,.60),(FX+.36,.58,.60),(FX+.36,0,.60),(FX+.36,-.58,.60),(FX+.30,-.65,.60),(FX-.02,-.66,.62)],.0155,BLACK,14,12)
# ================= rear axle, leaves, blocks, shocks, traction bars
use('axr')
o=lathe([(0,.02),(.040,.02),(.045,.05),(.065,.12),(.115,.17),(.165,.14),(.178,.06),(.180,-.02),(.172,-.08),(.150,-.125),(.110,-.152),(.0,-.165)],(RX,0,WR),'x',GREY,48,45)
for i in range(12): a=2*pi*i/12; hexnut((RX-.085,.170*math.cos(a),WR+.170*math.sin(a)),'x',.0085,.010,STEEL,True,-1)
lathe([(.048,-.78),(.052,-.70),(.052,-.36),(.066,-.20),(.095,-.12),(.095,.12),(.066,.20),(.052,.36),(.052,.70),(.048,.78)],(RX,0,WR),'y',GREY,36,45)
for s in(-1,1): rbox((RX,s*.53,.497),(.15,.085,.022),GREY,.004,2); rod((RX-.085,s*.545,.40),(RX-.085,s*.66,.40),.010,STEEL,12)
for s,L in ((1,'L'),(-1,'R')):
    use('leaf'+L)
    for i in range(5):
        l=LL*(1-(.0 if i==0 else .05+.17*(i-1))); v=[];f=[]; n=22
        for j in range(n+1):
            t=-1+2*j/n; xx=RX+l*t; zz=LZ-.0150*i+.100*(t*l/LL)**2; w_=.038*(1 if abs(t)<.95 or i==0 else .72)
            for yy in (-w_,w_):
                for h in (0,.0125 if i<4 else .020): v.append((xx,s*.53+yy,zz+h-(.0075 if i==4 else 0)))
        for j in range(n): q=j*4; f+=[(q,q+4,q+5,q+1),(q+2,q+3,q+7,q+6),(q+1,q+5,q+7,q+3),(q,q+2,q+6,q+4)]
        f+=[(0,1,3,2),(4*n,4*n+2,4*n+3,4*n+1)]; o=put(mesh(v,f),GREY,False); w=o.modifiers.new('b','BEVEL'); w.width=.002; w.segments=1; w.limit_method='ANGLE'
    for t in (-.48,.48): xx=RX+LL*t; zz=LZ+.10*t*t; tube([(xx,s*.53-.043,zz+.016),(xx,s*.53-.043,zz-.050),(xx,s*.53+.043,zz-.050),(xx,s*.53+.043,zz+.016)],.0048,STEEL,6,3)
    for q in(-1,1): e=RX+q*LL; lathe([(.017,-.040),(.030,-.040),(.030,.040),(.017,.040)],(e,s*.53,LZ+.113),'y',GREY,20); hexnut((e,s*.572,LZ+.113),'y',.011,.012,STEEL,True,s)
    for q in (-.052,.052): tube([(RX+q,s*.53-.047,.36),(RX+q,s*.53-.047,LZ+.030),(RX+q,s*.53-.03,LZ+.046),(RX+q,s*.53+.03,LZ+.046),(RX+q,s*.53+.047,LZ+.030),(RX+q,s*.53+.047,.36)],.0078,STEEL,8,4)
    use('axr'); rbox((RX,s*.53,.378),(.155,.125,.020),GREY,.005,2); [hexnut((RX+q,s*.53+yy,.367),'z',.0125,.015,STEEL,False,-1) for q in (-.052,.052) for yy in(-.047,.047)]
    use('blk'+L); prism([(RX-.072,0),(RX+.072,0),(RX+.066,1),(RX-.066,1)],s*.53-.036,s*.53+.036,SUSP,'y',.0) # one meter tall, the page sets the real height
    use('rsSu'+L); y=s*.665; lathe([(0,0),(.030,0),(.034,.006),(.034,.24),(0,.25)],(RX-.16,y,.60),'z',BLACK,28); rod((RX-.16,y,.84),(RX-.16,y,.872),.010,BLACK,12); eye((RX-.16,y,.872),BLACK,'y',.022,.022); rod((RX-.16,s*.60,.872),(RX-.16,s*.70,.872),.008,STEEL,10)
    use('rsSl'+L); rod((RX-.16,y,.425),(RX-.16,y,.80),.0075,CHR,14); eye((RX-.16,y,.405),BLACK,'y',.022,.022)
    use('rsNu'+L); lathe([(0,0),(.030,0),(.035,.004),(.035,.018),(.0325,.022),(.0325,.235),(.035,.24),(.035,.262),(0,.27)],(RX-.16,y,.58),'z',ALU,36); lathe([(.0328,.15),(.0335,.15),(.0335,.215),(.0328,.215)],(RX-.16,y,.58),'z',SUSP,36); eye((RX-.16,y,.872),ALU,'y',.022,.022); rod((RX-.16,s*.60,.872),(RX-.16,s*.70,.872),.008,STEEL,10); lathe([(0,0),(.022,0),(.025,.006),(.025,.16),(0,.166)],(RX-.232,y,.60),'z',ALU,28); rbox((RX-.20,y,.78),(.07,.026,.030),ALU,.008,3)
    use('rsNl'+L); rod((RX-.16,y,.425),(RX-.16,y,.80),.0105,CHR,16); eye((RX-.16,y,.405),ALU,'y',.022,.022)
use('axr'); [prism([(RX-.03,.46),(RX-.03,.40),(RX-.185,.385),(RX-.185,.425)],s*.62,s*.628,GREY,'y',.003) for s in(-1,1)]
# traction bar: boxed plate with window cutouts and the shop's name, from the axle to the frame
def tract(s,L):
    use('tr'+L); y=s*.665; X0,X1=RX+.02,RX+1.92; zl=lambda x:.372+.128*(x-X0)/(X1-X0); hh=lambda x:.058+.016*math.sin(pi*min(1,max(0,(x-X0)/(X1-X0))))
    xs=np.linspace(X0+.05,X1-.05,24); up=[(x,zl(x)+hh(x)) for x in xs]; dn=[(x,zl(x)-hh(x)) for x in xs]; O=refine(np.array([(X0,zl(X0)-.02)]+dn+[(X1,zl(X1)-.02),(X1,zl(X1)+.02)]+up[::-1]+[(X0,zl(X0)+.02)]),.03)
    def win(a,b,k=.030): return rnd([(a,zl(a)-hh(a)+k*.72),(b,zl(b)-hh(b)+k*.72),(b-.03,zl(b)+hh(b)-k*.72),(a-.03,zl(a)+hh(a)-k*.72)],.010,4,.02)
    hs=[win(X0+.16+.125*i,X0+.245+.125*i) for i in range(4)]+[win(X1-.52,X1-.40),win(X1-.36,X1-.24),win(X1-.20,X1-.12)]
    for q in(-1,1): panel(lambda a,b,yy=y+q*.022:np.stack([a,np.full(len(a),yy),b],1),O,SUSP,hs,sg=-q,step=.07,edge=.002,flange=.005,back=SUSP,drop=.001)
    E_=ccw(O)-edgen(ccw(O))*.006; n=len(E_); v=[]
    for p in E_: v+=[(p[0],y-.020,p[1]),(p[0],y+.020,p[1])]
    put(mesh(v,[(2*i,2*((i+1)%n),2*((i+1)%n)+1,2*i+1) for i in range(n)]),SUSP,True,40)
    xm=(X0+.72+X1-.56)/2; word('MUD DIGGER',.075,(xm,y+s*.0235,zl(xm)),(pi/2,-math.atan2(.128,X1-X0)*s,0 if s<0 else pi),WFACE,.001,.22)
    for i in range(9): x=X0+.12+(X1-X0-.24)*i/8; [hexnut((x,y+s*.024,zl(x)+q*(hh(x)-.011)),'y',.0042,.004,STEEL,False,s) for q in(-1,1)]
    eye((X0,y,zl(X0)),STEEL,'y',.026,.028); eye((X1,y,zl(X1)),STEEL,'y',.026,.028)
    use('trb'+L); 
    for q in(-1,1): prism([(X1-.05,.66),(X1+.06,.66),(X1+.03,.475),(X1-.03,.475)],y+q*.034-.004,y+q*.034+.004,SUSP,'y',.003)
    box(X1-.06,X1+.07,s*.44,s*.71,.652,.664,SUSP,.003)
for s,L in ((1,'L'),(-1,'R')): tract(s,L)
use('shaft'); rod((-2.70,0,.730),(RX+.36,0,.505),.050,GREY,28)
for x,z in ((-2.64,.733),(RX+.33,.50)):
    for a in (0,pi/2): rod((x,.052*math.cos(a),z+.052*math.sin(a)),(x,-.052*math.cos(a),z-.052*math.sin(a)),.013,STEEL,12)
    for q in(-1,1): lathe([(0,0),(.058,0),(.058,q*.018),(.03,q*.05),(0,q*.05)],(x+q*.028,0,z),'x',GREY,24)
use('frame'); rod((-1.22,0,.80),(-2.56,0,.735),.050,GREY,28); rbox((-2.60,0,.79),(.05,.20,.05),FRAME,.01); rbox((-1.36,.0,.80),(.34,.46,.24),GREY,.05,4); lathe([(0,0),(.05,0),(.06,.05),(.06,.12),(0,.12)],(-1.19,.24,.74),'x',GREY,28)
use('shaftf'); rod((-1.12,.24,.735),(FX-.235,DYF,.455),.032,GREY,24); [lathe([(0,-.03),(.045,-.03),(.050,0),(.045,.03),(0,.03)],p,'x',GREY,20) for p in ((-1.12,.24,.735),(FX-.24,DYF,.455))]
