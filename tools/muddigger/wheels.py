# Wheels and tires (runs after rig.py). Each is centered on zero with its outside facing +y. 20 inch wheels, one 37 x 12.5 tire shape (the page scales the rubber for other sizes), and the stock 18 inch set.
import math
RB=.2540 # bead radius, 20 in
def carcass(R_,rb,hw,tw,m=RUB):
    """sidewall that bulges, a rim guard lip, rounded shoulder"""
    H=R_-rb; P=[(rb-.004,-hw*.74),(rb+.010,-hw*.84),(rb+.020,-hw*.885),(rb+.032,-hw*.895),(rb+.038,-hw*.90),(rb+H*.34,-hw*.985),(rb+H*.50,-hw),(rb+H*.64,-hw*.985),(rb+H*.76,-hw*.945),(rb+H*.86,-tw*1.05),(R_-.0205,-tw*.985),(R_-.0165,-tw*.88),(R_-.0145,0)]; Q=P+[(r,-h) for r,h in P[::-1][1:]]
    return lathe(Q,(0,0,0),'y',m,120,60)
def lug(v,f,R0,R1,t0,pts,taper=.0035):
    """one tread block: outline in (angle*R, y) meters, standing from R0 to R1"""
    n=len(pts); k=len(v); c=np.mean(np.array(pts),0); 
    for r,ins in ((R0,-.002),(R1-.0025,taper*.4),(R1,taper)):
        for p in pts:
            d=np.array(p)-c; l=np.linalg.norm(d)+1e-9; q=np.array(p)-d/l*ins; dr=0
            y=abs(q[1]); dr=max(0,(y-.105))**2*2.2 if r>R0 else 0
            a=t0+q[0]/R1; v.append(((r-dr)*math.cos(a),q[1],(r-dr)*math.sin(a)))
    for h in (0,n):
        for i in range(n): f.append((k+h+i,k+h+(i+1)%n,k+h+n+(i+1)%n,k+h+n+i))
    f.append(tuple(k+2*n+i for i in range(n)))
def fixn(o):
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces)
    # open blocks: make the top face outward
    for fc in b.faces:
        c=fc.calc_center_median(); 
        if False: pass
    b.to_mesh(o.data); b.free()
def sipe(v,f,R1,t0,x0,y0,x1,y1):
    pass
R37=.4675
use('tM') # mud terrain
carcass(R37,RB,.1590,.1330); v=[];f=[]; n=19; pt=2*pi/n*R37
for i in range(n):
    t=2*pi*i/n
    for s in(-1,1):
        o_=0 if s>0 else pi/n
        Y=lambda y:s*y
        lug(v,f,R37-.0165,R37,t+o_,[(-pt*.235,Y(.084)),(pt*.145,Y(.070)),(pt*.215,Y(.140)),(-pt*.165,Y(.143))]); lug(v,f,R37-.0165,R37-.0015,t+o_+pi/n,[(-pt*.215,Y(.088)),(pt*.155,Y(.076)),(pt*.200,Y(.131)),(-pt*.150,Y(.134))])
        lug(v,f,R37-.0165,R37,t+o_+pi/n*.55,[(-pt*.255,Y(.012)),(-pt*.045,Y(.005)),(pt*.245,Y(.052)),(pt*.215,Y(.068)),(-pt*.020,Y(.066)),(-pt*.235,Y(.044))])
        lug(v,f,R37-.0165,R37-.0005,t+o_+pi/n*1.62,[(-pt*.135,Y(.016)),(pt*.105,Y(.012)),(pt*.175,Y(.055)),(-pt*.060,Y(.062))])
o=put(mesh(v,f),RUB,False); fixn(o)
def biters(n,R_,s,m=RUB,h=.0052,a0=0.,long=1.):
    """side biters: raised steps running from the shoulder down the sidewall"""
    v=[];f=[]
    for i in range(n):
        t=2*pi*i/n+a0; L=[(R_-.0155,.1335),(R_-.030,.1395),(R_-.050,.1475),(R_-(.066 if i%2 else .056*long),.1535)]; w0,w1=.021,.012; k=len(v); N_=len(L)
        for j,(r,y) in enumerate(L):
            w=w0+(w1-w0)*j/(N_-1); sk=.006*j
            for q,o_ in ((-1,0),(1,0),(1,1),(-1,1)): a=t+(q*w*(.9 if o_ else 1.)+sk)/R_; e=o_*h*(1 if j<N_-1 else .35); v.append(((r+e*.45)*math.cos(a),s*(y-.004+e),(r+e*.45)*math.sin(a)))
        for j in range(N_-1):
            for q in range(4): f.append((k+j*4+q,k+j*4+(q+1)%4,k+j*4+4+(q+1)%4,k+j*4+4+q))
        f+=[(k,k+1,k+2,k+3),(k+N_*4-4,k+N_*4-3,k+N_*4-2,k+N_*4-1)]
    o=put(mesh(v,f),m,False); fixn(o)
for s in(-1,1): biters(38,R37,s,a0=0 if s>0 else pi/19)
use('tT') # all terrain: smaller interlocking blocks
carcass(R37,RB,.1580,.1310); v=[];f=[]; n=34; pt=2*pi/n*R37
for i in range(n):
    t=2*pi*i/n
    for s in(-1,1):
        Y=lambda y:s*y; o_=0 if s>0 else pi/n
        lug(v,f,R37-.0165,R37,t+o_,[(-pt*.40,Y(.092)),(pt*.30,Y(.086)),(pt*.40,Y(.138)),(-pt*.30,Y(.140))],.0025)
        lug(v,f,R37-.0165,R37,t+o_+pi/n,[(-pt*.42,Y(.046)),(-pt*.05,Y(.040)),(pt*.02,Y(.050)),(pt*.36,Y(.046)),(pt*.42,Y(.078)),(pt*.06,Y(.080)),(-pt*.02,Y(.070)),(-pt*.36,Y(.077))],.002)
    lug(v,f,R37-.0165,R37,t+pi/n*.5,[(-pt*.40,-.030),(-pt*.02,-.034),(pt*.05,-.022),(pt*.40,-.026),(pt*.34,.030),(pt*.02,.034),(-pt*.05,.022),(-pt*.40,.026)],.002)
o=put(mesh(v,f),RUB,False); fixn(o)
for s in(-1,1): biters(34,R37,s,h=.0036,a0=0 if s>0 else pi/34,long=.8)
R33=.4160; RS=.2286
use('tS') # stock highway tire
carcass(R33,RS,.1370,.1120); v=[];f=[]; n=62; pt=2*pi/n*R33
for i in range(n):
    t=2*pi*i/n
    for y0,y1,o_ in ((-.115,-.074,0),(-.064,-.024,.5),(-.014,.014,.25),(.024,.064,0),(.074,.115,.5)): lug(v,f,R33-.0165,R33-.002,t+o_*2*pi/n,[(-pt*.44,y0),(pt*.36,y0),(pt*.44,y1),(-pt*.36,y1)],.0012)
o=put(mesh(v,f),RUB,False); fixn(o)
# ---------- wheels
def band(rb,hw,m,lip=.0,face=WFACE,bolts=0):
    """the barrel, the outer lip and (bolts) a ring of small bolts"""
    W_=hw; P=[(rb+.014,-W_),(rb+.016,-W_+.004),(rb+.004,-W_+.012),(rb-.004,-W_+.030),(rb-.026,-W_+.060),(rb-.028,W_*.25),(rb-.014,W_*.55),(rb-.008,W_-.030),(rb+.002,W_-.012),(rb+.014,W_-.004),(rb+.016,W_-.001),(rb+.014,W_+.0015),(rb+.004,W_+.0015),(rb-.004,W_-.003),(rb-.010,W_-.012),(rb-.016,W_-.020),(rb-.020,W_*.55),(rb-.036,W_*.25),(rb-.036,-W_+.060),(rb-.014,-W_+.030),(rb-.006,-W_+.008),(rb+.014,-W_)]; lathe(P,(0,0,0),'y',m,128,28)
    lathe([(rb+.0145,W_-.0005),(rb+.0125,W_+.0024),(rb+.0050,W_+.0024),(rb-.0035,W_-.0022)],(0,0,0),'y',face,128,40)
    for i in range(bolts): a=2*pi*(i+.5)/bolts; hexnut(((rb-.0005)*math.cos(a),W_+.0015,(rb-.0005)*math.sin(a)),'y',.0048,.0045,STEEL,True,1)
def hubs(y,m=BLACK,r=.0852,lugm=CHR,cap=.064,n=8):
    for i in range(n): a=2*pi*(i+.5)/n; lathe([(.016,.004),(.016,-.012),(.0,-.012)],(r*math.cos(a),y+.002,r*math.sin(a)),'y',SEAL,20); lathe([(0,0),(.0118,0),(.0118,.020),(.0108,.028),(.0085,.032),(0,.033)],(r*math.cos(a),y-.004,r*math.sin(a)),'y',lugm,6,25)
    lathe([(cap,-.02),(cap,.018),(cap-.004,.030),(cap-.012,.036),(cap*.60,.038),(cap*.55,.0355),(0,.0355)],(0,y,0),'y',m,56,30); lathe([(cap*.86,.0366),(cap*.86,.0385),(cap*.80,.0385),(cap*.80,.036)],(0,y,0),'y',WFACE,56,30)
    # the shop's initials on the cap
    o=word('MD',.050,(0,y+.0362,0),(pi/2,0,pi),WFACE,.0012,.25)
def face(fr,out,holes,m,depth=.030,step=.012,edge=.0045):
    F=lambda u,w:np.stack([u,fr(np.hypot(u,w)),w],1); panel(F,circ(0,0,out,120),m,holes,sg=-1,step=step,edge=edge,flange=depth,back=m,drop=.003); return F
def polar(P,ph=0): return [(r*math.cos(a+ph),r*math.sin(a+ph))+tuple(q) for r,a,*q in P]
D=math.radians
use('w1') # eight straight spokes, bolts around the lip
hw=.1270; band(RB,hw,WPAINT,face=WPAINT,bolts=16); fr=spline([(0,.070),(.100,.070),(.125,.074),(.190,.098),(.236,.112),(.26,.113)])
hs=[rnd(polar([(.118,D(9.),.012),(.222,D(8.2),.016),(.2235,D(22.5),.02),(.222,D(36.8),.016),(.118,D(36.),.012)],2*pi*i/8),.012,5,.010) for i in range(8)]; F=face(fr,RB-.012,hs,WPAINT,.040)
for i in range(8): # machined windows milled in each spoke
    a=2*pi*i/8; q=rnd(polar([(.150,D(-3.0)),(.212,D(-2.4)),(.212,D(2.4)),(.150,D(3.0))],a),.004,3,.01); panel(F,q,WFACE,sg=-1,step=.02,edge=.001,flange=.002,sink=-.0012,drop=.0005)
hubs(.070)
use('w2') # eight twisted blades
band(RB,hw,WPAINT,face=WPAINT,bolts=20); fr=spline([(0,.060),(.100,.060),(.125,.066),(.190,.092),(.236,.106),(.26,.107)])
def tw(r,a): return a+1.15*max(0,(r-.112))/.112*.42
hs=[rnd(polar([(r,tw(r,D(b)),k) for r,b,k in ((.116,6,.010),(.150,5,.03),(.190,4,.04),(.2235,2,.014),(.2245,14,.03),(.2235,25,.016),(.190,27,.04),(.150,30,.03),(.116,33,.010))],2*pi*i/8),.012,5,.010) for i in range(8)]; F=face(fr,RB-.012,hs,WFACE,.036)
hubs(.060,WPAINT)
use('w3') # deep lip, sixteen slim concave spokes in pairs
band(RB,hw,WFACE,face=WFACE); fr=spline([(0,-.030),(.090,-.030),(.115,-.022),(.170,.012),(.215,.040),(.24,.046)])
hs=[]
for i in range(8):
    a=2*pi*i/8; hs.append(rnd(polar([(.122,D(7.5),.006),(.205,D(5.2),.008),(.2065,D(11.2),.012),(.205,D(17.3),.008),(.122,D(15.),.006)],a),.006,4,.008) if 0 else rnd(polar([(.114,D(4.6),.004),(.2075,D(5.6),.010),(.2085,D(11.25),.01),(.2075,D(16.9),.010),(.114,D(17.9),.004)],a),.006,4,.008)); hs.append(rnd(polar([(.134,D(27.2),.004),(.2075,D(24.0),.010),(.2085,D(33.75),.01),(.2075,D(43.5),.010),(.134,D(40.3),.004)],a),.006,4,.008))
face(fr,.2225,hs,WFACE,.030,.010); lathe([(.2235,.060),(.218,.050),(.214,.046)],(0,0,0),'y',WFACE,128,40); hubs(-.030,WPAINT)
use('w4') # simulated beadlock: a black bolted ring around eight wide spokes that open toward the rim
band(RB,hw,BLACK,face=BLACK); lathe([(RB+.013,hw-.001),(RB+.013,hw+.0085),(RB+.010,hw+.0110),(RB-.021,hw+.0110),(RB-.024,hw+.0085),(RB-.024,hw-.010)],(0,0,0),'y',BLACK,128,28)
for i in range(16):
    a=2*pi*(i+.5)/16; c=((RB-.0055)*math.cos(a),(RB-.0055)*math.sin(a)); lathe([(.0118,0),(.0118,.0012),(.0085,.0012),(.0085,0)],(c[0],hw+.0110,c[1]),'y',WFACE,20); hexnut((c[0],hw+.0112,c[1]),'y',.0066,.0068,CHR,True,1)
fr=spline([(0,.058),(.090,.058),(.112,.060),(.160,.076),(.205,.097),(.236,.103),(.26,.104)])
hs=[rnd(polar([(.106,D(18.5),.010),(.150,D(10.5),.03),(.2145,D(7.6),.016),(.2165,D(22.5),.03),(.2145,D(37.4),.016),(.150,D(34.5),.03),(.106,D(26.5),.010)],2*pi*i/8),.012,5,.009) for i in range(8)]; F=face(fr,RB-.021,hs,WFACE,.042,.011)
for i in range(8): # a pocket milled near the end of each spoke
    a=2*pi*i/8; q=rnd(polar([(.176,D(-2.6)),(.206,D(-4.6)),(.206,D(4.6)),(.176,D(2.6))],a),.005,3,.008); panel(F,q,BLACK,sg=-1,step=.012,edge=.001,flange=.004,sink=.0030,drop=.0005)
hubs(.058,BLACK,cap=.060)
use('w5') # six split spokes: every spoke forks into a Y and carries a milled edge
band(RB,hw,WPAINT,face=WFACE,bolts=0); fr=spline([(0,.040),(.092,.040),(.118,.045),(.170,.076),(.215,.104),(.26,.110)]); hs=[]
for i in range(6): a=2*pi*i/6; hs.append(rnd(polar([(.118,D(11.5),.008),(.168,D(16.5),.02),(.2215,D(19.0),.012),(.2230,D(30.),.03),(.2215,D(41.),.012),(.168,D(43.5),.02),(.118,D(48.5),.008)],a),.010,5,.009)); hs.append(rnd(polar([(.158,D(0),.006),(.2205,D(-9.5),.012),(.2220,D(0),.03),(.2205,D(9.5),.012)],a),.010,5,.009))
F=face(fr,RB-.012,hs,WPAINT,.040,.011)
for i in range(6):
    for q in(-1,1): # bright cut along each arm of the fork
        a=2*pi*i/6; P5=polar([(.128,D(q*8.6)),(.166,D(q*10.6)),(.216,D(q*15.6)),(.216,D(q*13.2)),(.166,D(q*8.2)),(.128,D(q*6.0))],a); panel(F,rnd(P5,.002,2,.010),WFACE,sg=-1,step=.02,edge=.0006,flange=.002,sink=-.0012,drop=.0004)
hubs(.040)
use('wS') # stock 18 inch alloy
band(RS,.1050,RIM,face=RIM); fr=spline([(0,.055),(.100,.055),(.130,.060),(.175,.074),(.205,.082),(.23,.083)])
hs=[rnd(polar([(.128,D(12),.012),(.196,D(12.5),.014),(.1975,D(30),.02),(.196,D(47.5),.014),(.128,D(48),.012)],2*pi*i/6),.012,5,.010) for i in range(6)]; face(fr,RS-.012,hs,RIM,.034)
for i in range(8): a=2*pi*(i+.5)/8; lathe([(0,0),(.0125,0),(.0125,.022),(.009,.028),(0,.029)],(.0852*math.cos(a),.054,.0852*math.sin(a)),'y',CHR,6,25)
lathe([(.062,-.02),(.062,.022),(.056,.034),(.046,.038),(0,.041)],(0,.055,0),'y',PLAST,48,30)
# where the four go when a script wants a finished truck
def mount(tire,wh,R_=.4675,y=.862):
    out=[]
    for X in (FX,RX):
        for s in(-1,1):
            e=bpy.data.objects.new('m',None); S.collection.objects.link(e); e.location=(X,s*y,WR); e.rotation_euler=(0,0,0 if s>0 else pi); out.append(e)
            for n in (tire,wh):
                for o in list(G[n].children): q=o.copy(); S.collection.objects.link(q); q.parent=e
    return out
WG=['tM','tT','tS','w1','w2','w3','w4','w5','wS']
