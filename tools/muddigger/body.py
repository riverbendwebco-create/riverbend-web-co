RG_=globals().get('RG') or '/home/claude/riverbend-web-co/tools/muddigger/'
# The body (runs after rig.py): crew cab, bed, front end, bumpers, lights. Every panel is cut from one master surface, like stamped sheet metal.
exec(compile(open(RG_+'trucks.py').read(),'trucks','exec')) if 'BRANDS' not in globals() else None
BR_=globals().get('BR_') or os.environ.get('BRAND','ford'); V_=BRANDS[BR_]; DX=V_['dx']; RX=-3.845-DX
def archr(dx,dz): e,w,h=V_['arch']; return (np.abs(dx/w*.505)**e+np.abs(dz/h*.505)**e)**(1/e)
def arcp(X0,zc,z0,z1,n=56,d=0.):
    e,w,h=V_['arch']; w+=d; h+=d; q=lambda z:math.asin(math.copysign(min(1,abs((z-zc)/h))**(e/2),z-zc)); t=np.linspace(q(z0),pi-q(z1),n); c,s=np.cos(t),np.sin(t); return np.stack([X0+w*np.sign(c)*np.abs(c)**(2/e),zc+h*np.sign(s)*np.abs(s)**(2/e)],1)
CABSRC=part('CF,CB=-.488,-2.05;','# plain helpers the bodies still use')
def seg(a,b): i=CABSRC.index(a); return CABSRC[i:CABSRC.index(b,i)]
run(seg('CF,CB=','# door and its frame'),('CF,CB=-.488,-2.05; ysec=spline([','CF,CB=-.488,-2.98; ysec0=spline(V_["side"] or ['),('HW=1.0; NZ=5.0','HW=1.0; NZ=V_["nz"]'),('return .026*np.exp(-((r-.50)/.085)**2)*(v>.2)','r=archr(x-FX,np.asarray(v,float)-(WR+.012)); return V_["bulge"]*np.exp(-((r-.49)/.075)**2)*(v>.2)'),('1.478-.150*k**1.55','1.478-V_["drop"][0]*k**V_["drop"][1]'),('lean=.030','lean=V_["lean"]'),('(1.505,.058)])\nHW=','(1.505,.058)]); ysec=ysec0\nHW='),('sm(-2.0,-1.93,x)','sm(-2.90,-2.83,x)'),('np.clip((-1.85-x)/.2,0,2)','np.clip((-2.78-x)/.2,0,2)'),('.040*(1-(np.abs(y)/ye)**2.2)','.034*(1-(np.abs(y)/ye)**2.2)'))
XF,XR0,XR=-1.662,-1.674,-2.70 # where the doors meet and where the rear one ends
def glassin(F,W_,s):
    q=ccw(W_); e=edgen(q); panel(F,q+e*.004,SEAL,[q-e*.013],sg=-s,step=.04,edge=.002,flange=.010,sink=.006,drop=.001); panel(F,q+e*.0,GLASS,sg=-s,step=.05,edge=.002,flange=.0045,sink=.0115,drop=.001)
def handle(F,s,x):
    cup=rnd([(x+.075,1.306),(x-.075,1.306),(x-.075,1.378),(x+.075,1.378)],.022); y=float(sect([1.34])[0][0]); panel(F,cup+0,SEAL,sg=-s,step=.03,edge=.004,flange=.004,sink=.020); rbox((x,s*(y+.012),1.350),(.205,.020,.034),PAINT,.0095,4); rbox((x,s*(y+.004),1.350),(.198,.026,.022),SEAL,.006,2); lathe([(.010,0),(.010,s*.004),(0,s*.005)],(x-.12,s*(y+.001),1.352),'y',CHR,18); return cup
def doors(s):
    F=cside(s); D=rnd([(CF-.007,.665,.03),(XF,.665,.03),(XF,2.030,.012),(Al(2.03)-.085,2.030,.05),(Al(1.53)-.085,1.535,.03),(CF-.030,1.492,.03),(CF-.007,1.462,.02)],.03); W1=rnd([(Al(1.555)-.150,1.556,.03),(-1.592,1.556,.02),(-1.600,1.972,.03),(Al(1.972)-.138,1.972,.04)],.03); cup=handle(F,s,-1.505)
    panel(F,D,PAINT,[W1,cup],sg=-s,step=.055,sv=.0135,flange=.030,back=INTER); glassin(F,W1,s)
    D=rnd([(XR0,.665,.03),(XR,.665,.07),(XR,1.50,.02),(XR-.022,2.030,.075),(XR0,2.030,.012)],.03); W2=rnd([(-1.742,1.556,.02),(-2.636,1.556,.03),(-2.655,1.972,.07),(-1.742,1.972,.03)],.03); cup=handle(F,s,-2.545)
    panel(F,D,PAINT,[W2,cup],sg=-s,step=.055,sv=.0135,flange=.030,back=INTER); glassin(F,W2,s)
    for a,b in ((-1.603,-1.660),(-1.676,-1.736)): panel(F,rnd([(a,1.552),(b,1.552),(b,1.980),(a-.004,1.980)],.006),BLACK,sg=-s,step=.05,edge=.002,flange=.004,sink=-.0025) # dark post trim between the windows
    P,N=field(F,-s)
    for x0,x1 in ((Al(1.55)-.10,-1.655),(-1.681,-2.655)): b=np.array([(x,1.549) for x in np.linspace(x0,x1,16)]); tube(list(P(b)+N(b)*.003),.0065,SEAL,8,2)
use('cab'); mir(doors)
s_=seg('def cabside(s):','# roof skin'); run(s_,('PAINT,sg=-s,step=.045,edge=.003','PAINT,sg=-s,step=.045,sv=.0135,edge=.003'),('(-1.800-g,2.030+g,.08),(-1.780-g,1.50,.02),(-1.780-g,.665-g,.075)','(XR-.022-g,2.030+g,.08),(XR-g,1.50,.02),(XR-g,.665-g,.075)'),('(-1.83,.64),(-1.85,2.045)','(XR-.05,.64),(XR-.07,2.045)'))
s_=seg('yy=np.linspace(-ye+.004','# windshield, black border'); run(s_,('XB=-2.122','XB=CB-.072'),('box(-1.40,-2.02,','box(-1.40,-2.94,'),('(-.590,s*.868,1.438)','(-.590,s*.868,1.438)'))
run(seg('t=np.linspace(0,1,14); L_=','# mirrors: tall'),('(-1.03,0,2.012)','(-1.14,0,1.985)'),('(-1.085,0,1.945)','(-1.20,0,1.905)'))
ms=seg('def mirror(s):','# roof marker lamps')
if not V_['tow']:
    ms=ms.replace('((-.840,.196,.405),(-.838,.206,.415),(-.800,.212,.420),(-.755,.204,.408),(-.722,.176,.372),(-.706,.120,.300),(-.702,.050,.180))','((-.840,.232,.200),(-.838,.242,.210),(-.800,.246,.214),(-.750,.236,.204),(-.705,.200,.172),(-.682,.140,.120),(-.676,.060,.060))').replace('1.700+h/2','1.655+h/2'); i=ms.index('panel(F,rnd('); LD=ms[ms.index('def loft_'):ms.index('mir(mirror)')]; ms=ms[:i]+'panel(F,rnd([(s*1.100,1.570),(s*1.312,1.570),(s*1.312,1.740),(s*1.100,1.740)],.03),CHR,sg=-1,step=.2,edge=.003,flange=.004,sink=-.003); rbox((-.728,s*1.318,1.655),(.05,.012,.020),AMB,.005,3)\n'+LD+'mir(mirror)\n'
run(ms)

use('marks'); run(seg("for y_ in (-.56,-.16",'# inside:')) if V_['marks'] else None; use('cab')
if not V_['marks']: # fin antenna
    o=prism([(-1.62,2.20),(-1.86,2.20),(-1.85,2.245),(-1.80,2.262),(-1.76,2.262)],-.022,.022,PAINT,'y',.010)
s_=seg("box(-.50,-2.08,-.90",'# running boards'); run(s_,('box(-.50,-2.08,-.90','box(-.50,-2.96,-.90'),('box(-1.98,-2.06,-.84,.84,.62,1.55,INTER,.02)','box(-2.88,-2.94,-.84,.84,.62,1.55,INTER,.02)'),("rod((-1.86,s*.80,1.93),(-1.88,s*.78,1.10),.012,SEAL,6)","rod((-1.70,s*.80,1.93),(-1.72,s*.78,1.10),.012,SEAL,6)"))
for y_ in (.45,-.45): rbox((-2.38,y_,1.00),(.50,.80,.16),INTER,.06,5); rbox((-2.72,y_,1.32),(.15,.80,.62),INTER,.06,5,(0,math.radians(-10),0)); [rbox((-2.79,y_+q,1.70),(.09,.24,.16),INTER,.04,4,(0,math.radians(-10),0)) for q in (-.19,.19)]
for s in(-1,1): rbox((-2.20,s*.905,1.20),(.85,.045,.50),INTER,.02,3)
rbox((-2.985,0,2.095),(.03,.42,.045),TAIL,.012,3)
# the shop's name across the top of the windshield, like on their own Bronco
use('banner'); n=60; a=.115
for q in (0,):
    o=word('MUD DIGGER OFF-ROAD',.108,(0,0,0),(0,0,0),WFACE,.0,.0); me=o.data; bbox=[v.co.copy() for v in me.vertices]; mx=max(v.x for v in bbox)
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.triangulate(b,faces=b.faces); bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if e.calc_length()>.05],cuts=2); b.to_mesh(me); b.free()
    for v in me.vertices: y=-v.co.x*(.62/mx)*1.0; t=.905+v.co.y/.88; p=ws(np.array([-y]),np.array([t]))[0]; v.co=(p[0]+.0042,p[1],p[2]+.0052)
    me.transform(Matrix.Identity(4)); o.location=(0,0,0); o.rotation_euler=(0,0,0)
use('step')
def board(s):
    prism([(s*.80,.500),(s*1.040,.500),(s*1.062,.515),(s*1.062,.545),(s*1.045,.560),(s*.80,.560)],-.56,-2.92,BLACK,'x',.008); [box(x,x-.42,s*.875,s*1.040,.560,.5645,PLATE,.0015) for x in (-.78,-2.05)]
    for x in (-.82,-1.75,-2.68): prism([(s*.44,.70),(s*.50,.70),(s*.90,.52),(s*.90,.49),(s*.44,.62)],x-.03,x+.03,FRAME,'x',.006)
mir(board)
use('hood'); LA=1.050; LB=LA+.013; top=lambda a:VT(planp(np.abs(a))[0]); ZC=WR+.012; GF=lambda a,v:wrap(a,v)
def liner_(X0,zc,z0,z1,s):
    p=arcp(X0,zc,z0,z1,44,.012); v=[];[v.append((q[0],s*yy,q[1])) for q in p for yy in (.972,.60)]; put(mesh(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(43)]),SEAL,True,60)
def lipring(s,X_,F,zc,z0,z1,m,prof):
    """a band that follows the wheel opening"""
    n=64; P0=arcp(X_,zc,z0,z1,n); d=np.gradient(P0,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; N0=np.stack([d[:,1],-d[:,0]],1); N0*=np.sign((N0*(P0-[X_,zc])).sum(1))[:,None]; v=[];f=[]
    for i in range(n):
        for r,o in prof: q=P0[i]+N0[i]*r; y=F(np.array([q[0]]),np.array([q[1]]))[0][1]; v.append((q[0],y+s*o,q[1]))
    k=len(prof); f=[(i*k+j,(i+1)*k+j,(i+1)*k+j+1,i*k+j+1) for i in range(n-1) for j in range(k-1)]; put(mesh(v,f),m,True,35); return P0,N0
MOLD={'plastic':(PLAST,[(-.012,-.010),(-.012,.012),(-.004,.018),(.030,.019),(.046,.014),(.052,.002)]),'paint':(PAINT,[(-.012,-.012),(-.012,.014),(-.004,.021),(.016,.021),(.030,.012),(.044,.001)])}
def fender(s):
    F=lambda a,v:wrap(a,v,s); arc=[(float(A_(x)),z) for x,z in arcp(FX,ZC,.790,.560)]; aE=A_(CF); tp=[(a,float(top(np.array([a]))[0])) for a in np.linspace(aE,LB,44)]
    panel(F,refine([(LB,.790)]+arc+[(aE,.560)]+tp,.035),PAINT,sg=s,step=.036,sv=.0135,flange=.020,back=SEAL,edge=.0045); liner_(FX,ZC,.70,.50,s); rbox((-.40,s*.80,.70),(.04,.30,.30),SEAL,.01)
    if V_['mold']: lipring(s,FX,lambda x,z:wrap(A_(x),z,s),ZC,.800,.575,*MOLD[V_['mold']])
mir(fender)
def strips(F,lo,hi,A0,m,**k):
    a=np.linspace(-A0,A0,61); panel(F,refine(ccw(np.concatenate([np.stack([a,[lo(q) for q in a]],1),np.stack([a[::-1],[hi(q) for q in a[::-1]]],1)])),.02),m,sg=1,**k)
def hoodskin(cut_=0.):
    a=np.linspace(-A_(CF+.055),A_(CF+.055),160); O=wrap(a,top(a))[:,:2]; O=ccw(O); O=O-edgen(O)*.0065
    W_=wrap(np.linspace(0,A_(-.30),300),top(np.linspace(0,A_(-.30),300))); o_=np.argsort(W_[:,1]); wy,wx=W_[o_,1],W_[o_,0]
    def hoodf(x,y):
        x=np.asarray(x,float); y=np.asarray(y,float); k=np.abs(y); z=ztop(np.minimum(x+.14*sm(.45,.80,x),.93)); cr=.044*(1-np.clip(k/.80,0,1.1)**2.6); d=np.interp(k,wy,wx)-x; q=sm(.012,.20,d)*(.35+.65*sm(.01,.42,d)); return np.stack([x,y,z+(cr+V_['hood'](x,k))*q],1)
    globals()['hoodf']=hoodf; panel(hoodf,refine(O,.035),PAINT,sg=1,step=.022,flange=.022,back=SEAL,edge=.0045)
    for s in(-1,1): rbox((-.36,s*.42,float(hoodf(np.array([-.36]),np.array([.42]))[0][2])+.004),(.022,.030,.010),SEAL,.004,3)
hoodskin(); hz=lambda x,y:float(hoodf(np.array([x]),np.array([y]))[0][2])
# ---------- tools for the front: openings, bars, honeycomb, lamps
use("face"); PF,NF=field(GF,1); GA=.655
sb=part('def bar(z,h,d,m','for i in range(5): bar('); run(sb)
def shrink(P,d): q=ccw(P); return q-edgen(q)*d
def hw_at(P,z):
    q=np.concatenate([P,P[:1]]); r=[]
    for a,b in zip(q[:-1],q[1:]):
        if (a[1]-z)*(b[1]-z)<=0 and a[1]!=b[1]: r.append(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))
    return max(r) if r else 0
def opening(P,m,fw,sink=-.014,fl=.055,deep=.105):
    """raised frame around a dark, deep opening"""
    q=ccw(rnd(P,.04,6,.028)); globals()['OP']=q; panel(GF,q,m,[shrink(q,fw)],sg=1,step=.05,edge=.009,flange=fl,sink=sink,drop=.007); panel(GF,shrink(q,fw*.6),SEAL,sg=1,step=.08,sink=deep,flange=.003,back=SEAL); return q
def lat(z,h,d,m,pr=0.,gap=.03): bar(z,h,d,m,hw_at(OP,z)-gap,pr)
def upright(w,z0,z1,b,d,m,pr=0.):
    c=PF(np.array([[w,(z0+z1)/2]]))[0]; n=NF(np.array([[w,(z0+z1)/2]]))[0]; o=box(-d,pr,-b/2,b/2,-(z1-z0)/2,(z1-z0)/2,m,min(.006,b*.3)); o.location=Vector(c); o.rotation_euler=(0,0,math.atan2(n[1],n[0]))
def comb(sz=.030,d0=.058,m=None,z0=None,z1=None,ri=.80):
    """honeycomb that fills the opening"""
    v=[];f=[]; rw=0; zz=OP[:,1]; z=(z0 or zz.min()+.05); z1=z1 or zz.max()-.045; dy=sz*math.sqrt(3); R_=sz; ri=R_*ri
    while z<z1:
        W=hw_at(OP,z)-.045; y=-W+(dy/2 if rw%2 else 0)
        while y<W:
            k=len(v)
            for i in range(6):
                a=pi/6+i*pi/3
                for r,d in ((R_,-d0-.002),(ri,-d0),(ri,-d0-.024)): p=np.array([[np.clip(y+r*math.cos(a),-W-.02,W+.02),np.clip(z+r*math.sin(a),zz.min()+.03,zz.max()-.03)]]); v.append(PF(p)[0]+NF(p)[0]*d)
            for i in range(6): j=(i+1)%6; f+=[(k+i*3,k+j*3,k+j*3+1,k+i*3+1),(k+i*3+1,k+j*3+1,k+j*3+2,k+i*3+2)]
            y+=dy
        z+=R_*1.5; rw+=1
    put(mesh(v,f),m or PLAST,True,30)
def emblem(z,h,sp=1.9,pr=.018,m=WFACE):
    """the shop's own name in raised letters that follow the curve of the nose"""
    o=word('MUD DIGGER',h,(0,0,0),(0,0,0),m,.004,.22,.0012,sp); me=o.data
    for v in me.vertices: p=PF(np.array([[v.co.x,z+v.co.y]]))[0]; n=NF(np.array([[v.co.x,z+v.co.y]]))[0]; v.co=Vector(p+n*(pr+v.co.z))
    o.location=(0,0,0); o.rotation_euler=(0,0,0)
def ambers(z,ys=(-.30,0,.30),d=.022): [rbox(tuple(PF(np.array([[y,z]]))[0]-NF(np.array([[y,z]]))[0]*d),(.020,.075,.018),AMB,.006,3) for y in ys]
def mdgrille(z,h=.120):
    """bolt in grille from the shop: mesh, a wide bar with the name, three amber lamps"""
    use('grN'); comb(.024,.040,BLACK,ri=.84); lat(z,h,.052,BLACK,.010,.034); lat(z,h*.78,.054,PLAST,.0145,.10); emblem(z,h*.72,1.9,.0185); ambers(z+h*.5+.032,d=.026); W=hw_at(OP,z)-.05; [upright(q*W*.80,OP[:,1].min()+.045,OP[:,1].max()-.040,.026,.046,BLACK,.004) for q in(-1,1)]; use('grS')
class Lamp:
    """one headlamp: a clear cover over a dark bucket, then whatever stands inside it"""
    def __init__(L,s,O,deep=.085,r=.03,cover=True):
        use("face")
        L.s=s; L.F=lambda a,v:wrap(a,v,s); L.P,L.N=field(L.F,s); q=ccw(rnd(O,r,6,.026)); e=edgen(q); L.q=q; LAMPS.append(q*[s,1])
        if cover: panel(L.F,q,LENS,sg=s,step=.035,edge=.007,flange=.012,drop=.005)
        panel(L.F,q+e*.0045,SEAL,[q-e*.010],sg=s,step=.04,edge=.001,flange=deep,sink=.010); panel(L.F,q-e*.004,BLACK,sg=s,step=.05,sink=deep,flange=.004,back=SEAL)
    def at(L,w,z,d,tilt=.6): c=L.P(np.array([[w,z]]))[0]; n=L.N(np.array([[w,z]]))[0]; n=np.array([n[0],n[1]*tilt,0]); n/=np.linalg.norm(n); return c-n*d,n,math.atan2(n[1],n[0])
    def pipe(L,P_,r=.0085,d=.021,m=None,back=True):
        c=[]; 
        for a,b in zip(P_[:-1],P_[1:]): k=max(2,int(np.hypot(b[0]-a[0],b[1]-a[1])/.03)); c+=[(a[0]+(b[0]-a[0])*t/k,a[1]+(b[1]-a[1])*t/k) for t in range(k)]
        c=np.array(c+[P_[-1]]); tube(list(L.P(c)-L.N(c)*d),r,m or LED,10,2); tube(list(L.P(c)-L.N(c)*(d+.011)),r*1.7,SEAL,10,2) if back else None
    def cube(L,w,z,bw,bh,d=.054,m=None):
        """square projector: chrome box, lens, a bright core"""
        c,n,a=L.at(w,z,d); r=min(bw,bh)*.40; rbox(tuple(c),(.050,bw,bh),SEAL,.010,3,(0,0,a)); rbox(tuple(c+n*.022),(.020,bw*.82,bh*.86),CHR,.010,4,(0,0,a)); E=Vector(n).to_track_quat('Z','Y').to_euler(); lathe([(r,0),(r*1.02,.006),(r*.80,.013),(r*.40,.0165),(0,.0175)],tuple(c+n*.030),'z',LENS,28,60).rotation_euler=E; lathe([(r*.60,0),(r*.50,.005),(0,.006)],tuple(c+n*.031),'z',LED,18,60).rotation_euler=E
    def bowl(L,w,z,r,d=.078):
        """round projector in a polished ring"""
        c,n,a=L.at(w,z,d,.35); E=Vector(n).to_track_quat('Z','Y').to_euler()
        for PR,m in (([(r*1.06,.050),(r*1.12,.058),(r*1.02,.058),(r*.92,.040),(r*.70,.020),(r*.52,.006),(0,.002)],CHR),([(r*.60,.006),(r*.60,.032),(r*.50,.046),(r*.28,.055),(0,.057)],LENS),([(r*.40,.016),(r*.33,.026),(0,.028)],LED),([(r*.62,.005),(r*.67,.005),(r*.67,.034),(r*.62,.034)],SEAL)): lathe(PR,tuple(c),'z',m,40,50).rotation_euler=E
    def ladder(L,a0,a1,zs,r=.0145,d=.028,m=None): [ (lambda pq:tube(list(L.P(pq)-L.N(pq)*d),r,m or AMB,10,2))(np.stack([np.linspace(a0,a1,8),np.full(8,z)],1)) for z in zs]
    def slab(L,w,z,bw,bh,m,d=.03): c,n,a=L.at(w,z,d,1.); rbox(tuple(c),(.016,bw,bh),m,.005,3,(0,0,a))
HT=float(top(np.array([0.]))[0]) # where the hood meets the nose
def header(TOPZ,lowz=.830,up=.060,m=None):
    globals()['LAMPS']=[]; globals()['HDR']=(TOPZ,lambda a:lowz+up*sm(.62,.74,abs(a))); use('hood'); strips(wrap,TOPZ,lambda a:float(top(np.array([a]))[0]),LA,PAINT,step=.036,flange=.02,back=SEAL); strips(wrap,lambda a:.785,lambda a:lowz+up*sm(.62,.74,abs(a)),LA,m or PLAST,step=.05,flange=.02); use('face')
if BR_=='ford': # one wide opening, two heavy bars, tall square lamps with six square eyes and a light strip down the outer edge
    header(lambda a:1.300-.014*sm(.62,1.0,abs(a))); opening([(-.655,.835,.05),(.655,.835,.05),(.667,.965,.05),(.645,1.288,.035),(-.645,1.288,.035),(-.667,.965,.05)],BLACK,.036)
    use('grS'); comb(.026,.066,ri=.78); 
    for z in (1.150,.985): lat(z,.082,.060,BLACK,.010); lat(z,.046,.062,PLAST,.0145,.075)
    lat(1.068,.020,.040,BLACK,-.010); [upright(q*w,.870,1.262,.030,.050,BLACK,.004) for q in(-1,1) for w in (.52,)]; [lat(z,.014,.034,BLACK,-.012) for z in (.905,1.225)]; mdgrille(1.075,.128)
    def lamp(s):
        L=Lamp(s,[(.690,.905,.03),(LA-.004,.930,.035),(LA-.004,1.235,.03),(.93,1.280,.03),(.672,1.288,.03)]); L.pipe([(.700,1.262),(.930,1.254),(1.020,1.214)]); L.pipe([(.708,.932),(.925,.948)],.006)
        [L.cube(w,z,.058,.112,.052+.004*i) for z in (1.170,1.030) for i,w in enumerate((.766,.832,.898))]; L.ladder(.960,1.030,(.970,1.008,1.046)); L.ladder(.960,1.030,(1.084,1.122,1.160),m=CHR)
    mir(lamp)
elif BR_=='ram': # tall upright opening that narrows toward the bumper, low twin round lamps
    header(lambda a:1.318-.060*sm(.52,.80,abs(a)),.830,.150); opening([(-.500,.828,.07),(.500,.828,.07),(.590,1.000,.09),(.600,1.200,.07),(.530,1.306,.06),(-.530,1.306,.06),(-.600,1.200,.07),(-.590,1.000,.09)],PAINT,.052,-.026,.070)
    use('grS'); comb(.034,.050,BLACK,ri=.86); lat(1.082,.036,.050,BLACK,.0,.06); [upright(q*.215,.885,1.255,.034,.046,BLACK,.002) for q in(-1,1)]; [lat(z,.012,.030,PLAST,-.030,.06) for z in (.935,1.010,1.155,1.225)]; mdgrille(1.085,.120)
    def lamp(s):
        L=Lamp(s,[(.664,1.010,.03),(.985,1.030,.045),(LA-.004,1.085,.03),(LA-.004,1.205,.03),(.930,1.242,.03),(.652,1.250,.03)]); L.bowl(.728,1.135,.050); L.bowl(.862,1.135,.047); L.pipe([(.682,1.036),(.970,1.052),(1.026,1.096)],.0085); L.pipe([(.672,1.226),(.920,1.220)],.0050); L.ladder(.950,1.030,(1.130,1.166),m=AMB)
    mir(lamp)
elif BR_=='chevy': # slats that run the full width, a thin upper lamp and a deep square one under it
    header(lambda a:1.316-.018*sm(.60,1.0,abs(a)),.822,.030); opening([(-.690,.835,.04),(.690,.835,.04),(.700,1.225,.03),(.690,1.304,.03),(-.690,1.304,.03),(-.700,1.225,.03)],BLACK,.026)
    use('grS'); [bar(z,.056,.075,m,hw_at(OP,z)-.022,pr) for z,m,pr in ((1.245,PAINT,.004),(1.075,PAINT,.012),(.915,PAINT,.004))]; [lat(z,.018,.045,BLACK,-.020) for z in (1.195,1.160,1.125,1.025,.990,.955)]; [upright(q*w,.865,1.27,.012,.028,PLAST,-.040) for q in(-1,1) for w in (.0,.16,.32,.48,.62)]; mdgrille(1.070,.120)
    def lamp(s):
        L=Lamp(s,[(.716,1.205,.02),(LA-.004,1.190,.02),(LA-.004,1.258,.02),(.720,1.300,.02)],.060,.015); L.pipe([(.735,1.228),(1.030,1.212)],.0095,.018); L.slab(.80,1.262,.10,.026,AMB,.03); L.slab(.93,1.250,.10,.022,CHR,.03)
        L=Lamp(s,[(.716,.870,.035),(.985,.880,.045),(LA-.004,.930,.03),(LA-.004,1.160,.03),(.716,1.172,.03)]); [L.cube(w,z,.108,.118,.056) for w in (.790,.915) for z in (1.090,.955)]; L.ladder(.985,1.034,(.965,1.010,1.055,1.100),.012,m=CHR)
    mir(lamp)
elif BR_=='gmc': # upright bright frame, four floating bars, narrow tall lamps with light on both edges
    header(lambda a:1.330-.030*sm(.62,1.0,abs(a)),.830,.070); opening([(-.600,.832,.04),(.600,.832,.04),(.622,.905,.04),(.622,1.318,.03),(-.622,1.318,.03),(-.622,.905,.04)],CHR,.034,-.022,.070)
    use('grS'); comb(.022,.074,ri=.80); [(lat(z,.034,.050,BLACK,.004,.04),lat(z+.004,.010,.052,CHR,.0075,.05)) for z in (.925,1.015,1.105,1.195)]; [upright(q*.47,.875,1.275,.022,.040,BLACK,-.010) for q in(-1,1)]; mdgrille(1.075,.128)
    def lamp(s):
        L=Lamp(s,[(.652,.905,.03),(.930,.915,.05),(LA-.004,1.010,.03),(LA-.004,1.262,.03),(.900,1.304,.03),(.652,1.312,.03)]); L.pipe([(.676,.940),(.676,1.284)],.0095); L.pipe([(.915,.965),(.905,1.270)],.0065); [L.cube(.790,z,.150,.088,.054) for z in (1.225,1.118,1.010)]; L.ladder(.950,1.032,(1.060,1.100),m=AMB); L.ladder(.950,1.032,(1.140,1.180,1.220),m=CHR)
    mir(lamp)
else: # six sided opening, widest near the bottom, slim swept lamps, a scoop on the hood
    header(lambda a:1.300-.050*sm(.45,.95,abs(a)),.830,.110); opening([(-.560,.830,.05),(.560,.830,.05),(.660,.930,.06),(.545,1.286,.05),(-.545,1.286,.05),(-.660,.930,.06)],PLAST,.050,-.020,.070)
    use('grS'); comb(.040,.046,BLACK,ri=.82); lat(1.195,.050,.050,PLAST,.004); [lat(.875,.030,.040,PLAST,.0)]; mdgrille(1.060,.120)
    def lamp(s):
        L=Lamp(s,[(.655,1.105,.03),(.800,1.075,.04),(LA-.004,1.115,.03),(LA-.004,1.235,.025),(.880,1.258,.03),(.625,1.262,.03)]); L.pipe([(.648,1.240),(.900,1.236),(1.030,1.212)],.0085); L.pipe([(.690,1.118),(.810,1.098),(1.000,1.128)],.0055); [L.cube(w,1.170,.072,.062,.050) for w in (.708,.790,.872)]; L.ladder(.940,1.030,(1.160,1.190),.012)
    mir(lamp)
def surround(m=PAINT):
    """painted sheet metal between grille, lamps, header and valance, cut to fit"""
    from shapely.geometry import Polygon; use('hood'); a=np.linspace(-LA,LA,61); box_=Polygon(np.concatenate([np.stack([a,[HDR[1](q)+.004 for q in a]],1),np.stack([a[::-1],[HDR[0](q)-.004 for q in a[::-1]]],1)])); r=box_.difference(Polygon(OP).buffer(.0045))
    for q in LAMPS: r=r.difference(Polygon(q).buffer(.0075))
    r=r.buffer(-.004).buffer(.004)
    for g in (r.geoms if hasattr(r,'geoms') else [r]):
        if g.area<.0006 or g.is_empty: continue
        g=g.simplify(.0012); hs=[refine(ccw(np.array(h.coords)[:-1]),.022) for h in g.interiors if Polygon(h).area>.0004]; panel(GF,refine(ccw(np.array(g.exterior.coords)[:-1]),.022),m,hs,sg=1,step=.030,edge=.003,flange=.030,drop=.002,back=SEAL)
surround(PAINT)
use('hood')
if BR_=='chevy': # vent in the raised middle
    x0=.372; z=hz(.33,0); rbox((x0-.03,0,z-.006),(.030,.40,.026),SEAL,.006,3); [rbox((x0-.012,q,z-.006),(.012,.008,.022),PLAST,.002,2) for q in np.linspace(-.17,.17,9)]; rbox((x0-.055,0,z+.003),(.050,.41,.012),BLACK,.005,3)
if BR_=='toyota': x0=.292; z=hz(.24,0); rbox((x0-.012,0,z-.012),(.030,.46,.030),SEAL,.010,3); [rbox((x0+.004,0,z-.018+.012*i),(.008,.44,.003),PLAST,.001,2) for i in range(3)]
if BR_=='ram':
    for s in(-1,1): z=hz(.12,s*.335); [rbox((.17-.075*i,s*.335,hz(.17-.075*i,.335)+.002),(.040,.115,.008),SEAL,.003,2,(0,.05,0)) for i in range(3)]
if BR_=='gmc': 
    for s in(-1,1): [rbox((.30-.035*i,s*.255,hz(.30-.035*i,.255)+.001),(.016,.15,.006),SEAL,.002,2) for i in range(4)]
# a trim piece behind each front wheel
def vent(s):
    y=lambda x,z:float(wrap(np.array([A_(x)]),np.array([z]),s)[0][1])
    if BR_=='ford': [rbox((-.405,y(-.405,1.13+.028*i)+s*.002,1.13+.028*i),(.090-.004*i,.012,.014),BLACK,.004,3) for i in range(4)]; rbox((-.405,y(-.405,1.17)-s*.002,1.172),(.110,.010,.128),SEAL,.006,3)
    elif BR_=='gmc': rbox((-.385,y(-.385,1.22)+s*.001,1.22),(.130,.012,.052),CHR,.008,3); rbox((-.385,y(-.385,1.22)+s*.004,1.22),(.110,.012,.032),SEAL,.006,3)
    elif BR_=='chevy': rbox((-.400,y(-.40,1.12)+s*.001,1.12),(.120,.012,.026),CHR,.006,3)
    elif BR_=='ram': rbox((-.390,y(-.39,1.10)+s*.001,1.10),(.150,.012,.022),CHR,.006,3)
mir(vent)
# ---------- bumpers. Stock: pressed bright bar.  Steel: folded plate with a light bar, pods and recovery rings
use('bumpS')
def bf(a,v):
    x,y,nx,ny=planp(np.abs(a)*.985); v=np.asarray(v,float); t=(v-.660)/.150; fl_={'ram':2.4,'toyota':2.2}.get(BR_,4.0); o=.060-.050*np.clip(np.abs(t),0,1.2)**fl_-.012*np.exp(-((v-.705)/.02)**2)*(BR_ in('ford','gmc'))-.030*sm(.95,1.2,np.abs(a)); return np.stack([x+nx*o,(y+ny*o)*np.sign(np.where(a==0,1,a)),v],1)
BM={'ford':CHR,'ram':PAINT,'chevy':CHR,'gmc':PAINT,'toyota':PLAST}[BR_]; PB,NB=field(bf,1)
BO=rnd([(-1.20,.590,.05),(-1.05,.505,.04),(1.05,.505,.04),(1.20,.590,.05),(1.20,.788,.03),(-1.20,.788,.03)],.03,6,.03)
mid={'ford':[(-.40,.545),(.40,.545),(.43,.665),(-.43,.665)],'ram':[(-.56,.560),(.56,.560),(.50,.690),(-.50,.690)],'chevy':[(-.62,.545),(.62,.545),(.62,.625),(-.62,.625)],'gmc':[(-.50,.575),(.50,.575),(.54,.700),(-.54,.700)],'toyota':[(-.46,.540),(.46,.540),(.52,.660),(-.52,.660)]}[BR_]
fp={'ford':[(.60,.560),(.84,.560),(.84,.655),(.60,.655)],'ram':[(.68,.585),(.90,.585),(.92,.690),(.66,.690)],'chevy':[(.76,.560),(.93,.560),(.93,.740),(.76,.740)],'gmc':[(.72,.545),(.86,.545),(.90,.745),(.76,.745)],'toyota':[(.68,.560),(.90,.590),(.90,.720),(.72,.690)]}[BR_]
hp=[(.47,.548),(.555,.548),(.555,.640),(.47,.640)] if BR_=='ford' else None
bh=rnd(mid,.02); fg=[rnd([(s*a,b) for a,b in fp],.022) for s in(-1,1)]; hk=[rnd([(s*a,b) for a,b in hp],.014) for s in(-1,1)] if hp else []
panel(bf,BO,BM,[bh,*fg,*hk],sg=1,step=.038,edge=.006,flange=.045,drop=.005,back=FRAME)
for h in [bh,*fg,*hk]: panel(bf,ccw(h)+edgen(ccw(h))*.004,SEAL,sg=1,step=.08,sink=.042,flange=.003,back=SEAL)
if BR_ in('chevy','gmc','ford'): # a dark cap along the top edge
    a=np.linspace(-.98,.98,41); q=np.stack([a,np.full(41,.776)],1); tube(list(PB(q)+NB(q)*.002),.010,PLAST,8,2)
zl,zh=min(p[1] for p in mid),max(p[1] for p in mid); W0=min(abs(p[0]) for p in mid)-.01; nb=4 if zh-zl>.1 else 2
for i in range(nb): z=zl+(zh-zl)*(i+.5)/nb; a=np.linspace(-W0,W0,17); q=np.stack([a,np.full(17,z)],1); tube(list(PB(q)-NB(q)*.020),.0055 if BR_!='gmc' else .0085,PLAST,8,2)
for i in range(15): q=np.array([[-W0+2*W0*(i+.5)/15,(zl+zh)/2]]); c=PB(q)[0]-NB(q)[0]*.024; rod(c-np.array([0,0,(zh-zl)*.46]),c+np.array([0,0,(zh-zl)*.46]),.004,PLAST,6)
for s in(-1,1):
    w=sum(p[0] for p in fp)/4; z=sum(p[1] for p in fp)/4; hh=max(p[1] for p in fp)-min(p[1] for p in fp)
    def eye(z_,r): 
        c=PB(np.array([[s*w,z_]]))[0]; n=NB(np.array([[s*w,z_]]))[0]; R_=Vector(n).to_track_quat('Z','Y').to_euler(); c=c-n*.038
        for PR,m_ in (([(r,.024),(r*1.04,.028),(r*.95,.028),(r*.82,.016),(r*.4,.004),(0,.002)],CHR),([(r*1.01,.027),(r*.9,.032),(r*.45,.036),(0,.037)],LENS),([(r*.24,.003),(r*.2,.014),(0,.016)],LED)): lathe(PR,tuple(c),'z',m_,32,60).rotation_euler=R_
    if BR_ in('gmc','chevy'): [eye(z+q*hh*.24,.034) for q in(-1,1)]
    else: eye(z,.042)
    c=PB(np.array([[s*.512,.60 if BR_!='gmc' else .560]]))[0]; hm=RED if BR_=='gmc' else BLACK; tube([c+np.array([-.05,0,.012]),c+np.array([.030,s*.004,.014]),c+np.array([.062,s*.002,-.002]),c+np.array([.052,0,-.028]),c+np.array([.018,0,-.030])],.0125,hm,12,8)
    box(.92,.80,s*.36,s*.44,.62,.78,FRAME,.008)
o=prism([(.955,.520),(.985,.500),(.950,.435),(.90,.430),(.90,.520)],-.74,.74,PLAST,'y',.014); topb=part('panel(lambda x,y:np.stack([x,y,np.full(len(x),.792)],1)','# plain helpers'); run(topb)
use('bumpN'); PW=M('powder',(.016,.016,.018),.52,.1,.15,.5,120)
def plate(Q,m=PW,t=.006):
    """flat folded plate with thickness"""
    Q=[Vector(q) for q in Q]; n=(Q[1]-Q[0]).cross(Q[2]-Q[0]).normalized(); v=Q+[q-n*t for q in Q]; k=len(Q); f=[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)]; o=put(mesh(v,f),m,False); w=o.modifiers.new('b','BEVEL'); w.width=.0025; w.segments=2; w.limit_method='ANGLE'; o.data.polygons.foreach_set('use_smooth',[True]*len(f)); return o
X=1.075
# center shell: top shelf, face with a light bar slot, lower skid
plate([(.90,-.46,.800),(X-.02,-.46,.790),(X-.02,.46,.790),(.90,.46,.800)]); 
for z0,z1 in ((.722,.790),(.560,.640)): plate([(X-.02 if z1>.7 else X,-.46,z1),(X,-.46,z0) if z1>.7 else (X-.004,-.46,z0),(X,.46,z0) if z1>.7 else (X-.004,.46,z0),(X-.02 if z1>.7 else X,.46,z1)])
for s in(-1,1): plate([(X,s*.46,.722),(X,s*.46,.640),(X,s*.38,.640),(X,s*.38,.722)][::s]); 
plate([(X-.004,-.46,.560),(.93,-.36,.455),(.93,.36,.455),(X-.004,.46,.560)]); plate([(X-.10,-.40,.722),(X-.10,-.40,.640),(X-.10,.40,.640),(X-.10,.40,.722)],SEAL); 
for z in (.640,.722): box(X-.10,X-.002,-.38,.38,z-.003,z+.003,PW,.001)
def lightbar(x,z,w,h,d,rot=0,y=0,n=None,m=LBAR):
    """housing with fins, a clear front, square reflectors"""
    rbox((x-d/2-.022,y,z),(d-.010,w,h),BLACK,.006,3); [box(x-.026,x-.0005,y-w/2,y+w/2,z+q*h/2-.002,z+q*h/2+.002,BLACK,0) for q in(-1,1)]; [box(x-.026,x-.0005,y+q*w/2-.002,y+q*w/2+.002,z-h/2,z+h/2,BLACK,0) for q in(-1,1)]; [box(x-d-.012,x-d*.5,y-w/2+.01,y+w/2-.01,z-h/2+.006+i*(h-.012)/6-.0012,z-h/2+.006+i*(h-.012)/6+.0012,BLACK,0) for i in range(7)]
    n=n or int(w/.037); rows=2 if h>.055 else 1
    for i in range(n):
        for j in range(rows):
            yy=y-w/2+(i+.5)*w/n; zz=z+(j-(rows-1)/2)*h*.43; rr_=min(w/n,h/rows)*.40; lathe([(rr_,.0025),(rr_*.72,-.010),(rr_*.34,-.0165),(0,-.0175)],(x-.004,yy,zz),'x',CHR,16,50); lathe([(rr_*.66,-.0120),(rr_*.60,-.005),(0,-.003)],(x-.004,yy,zz),'x',m,12,60)
    rbox((x+.0015,y,z),(.005,w-.008,h-.008),LENS,.0015,2)
lightbar(X-.012,.681,.72,.066,.055,m=FOG)
def wing(s):
    a=(X-.02,s*.46,.790); b=(X,s*.46,.722); c=(X,s*.46,.640); d=(X-.004,s*.46,.560); e=(.90,s*.86,.800); f_=(.925,s*.87,.735); g=(.925,s*.87,.640); h=(.905,s*.85,.590); i=(.50,s*1.035,.805); j=(.50,s*1.045,.690); k=(.52,s*1.03,.640); P=lambda *q:plate(q[::-1] if s>0 else q)
    P((.90,s*.46,.800),a,e,(.80,s*.86,.805)); P(a,b,f_,e); P(c,d,h,g); P(e,f_,j,i); P(f_,g,k,j); P(g,h,(.56,s*.99,.62),k); P((.80,s*.86,.805),e,i,(.50,s*.95,.808)); P(d,(.93,s*.36,.455),(.88,s*.70,.500),h)
    # framed pocket with a pair of pods
    n=Vector((b[0]-f_[0],b[1]-f_[1],0)); u=(Vector(f_)-Vector(b)); nn=Vector((0,0,1)).cross(u).normalized(); nn=nn if nn.x>0 else -nn; q=lambda t,z,dd=0:tuple(Vector((b[0]+(f_[0]-b[0])*t,b[1]+(f_[1]-b[1])*t,z))+nn*dd)
    P(q(0,.735),q(0,.640),q(.12,.640),q(.12,.735)); P(q(.88,.735),q(.88,.640),q(1,.640),q(1,.735)); P(q(.10,.735,-.09),q(.10,.638,-.09),q(.90,.638,-.09),q(.90,.735,-.09)) ; ang=math.atan2(nn.y,nn.x)
    for t in (.34,.66):
        c_=Vector(q(t,.688,-.045)); o=rbox(tuple(c_),(.055,.085,.085),BLACK,.010,3,(0,0,ang))
        for dy in(-.020,.020):
            for dz in(-.020,.020): p=c_+Vector((nn.x*.0435-nn.y*dy,nn.y*.0435+nn.x*dy,dz)); o=lathe([(.017,.002),(.012,-.008),(.006,-.013),(0,-.014)],tuple(p),'z',CHR,16,50); o.rotation_euler=nn.to_track_quat('Z','Y').to_euler(); o=lathe([(.0115,-.0095),(.0100,-.003),(0,-.001)],tuple(p),'z',FOG,12,60); o.rotation_euler=nn.to_track_quat('Z','Y').to_euler()
        rbox(tuple(c_+nn*.0455),(.004,.080,.080),LENS,.0015,2,(0,0,ang))
    # recovery ring
    box(X-.05,X+.045,s*.335-.010,s*.335+.010,.565,.625,PW,.008); tube([(X+.030,s*.335-.030,.590),(X+.034,s*.335-.036,.560),(X+.040,s*.335-.030,.515),(X+.044,s*.335,.498),(X+.040,s*.335+.030,.515),(X+.034,s*.335+.036,.560),(X+.030,s*.335+.030,.590)],.0115,SUSP,12,6); rod((X+.030,s*.335-.045,.593),(X+.030,s*.335+.045,.593),.012,STEEL,16)
mir(wing); box(.92,.80,-.44,-.36,.62,.78,FRAME,.008); box(.92,.80,.36,.44,.62,.78,FRAME,.008)
# hoop over the grille
use('bull'); tube([(X-.06,-.50,.79),(X+.035,-.47,.93),(X+.045,-.40,1.005),(X+.047,-.30,1.030),(X+.047,.30,1.030),(X+.045,.40,1.005),(X+.035,.47,.93),(X-.06,.50,.79)],.0235,PW,18,10); [rbox((X-.055,s*.50,.797),(.12,.07,.010),PW,.004,2) for s in(-1,1)]
# ---------- roof light bar on brackets, and pods at the windshield
use('bar')
def curved(w,n=44):
    for i in range(n):
        u=(i+.5)/n*2-1; y=u*w/2; x=-1.225-.060*u*u; z=2.262; a=math.atan2(-.24*u/w,1); 
        rbox((x-.045,y,z),(.052,w/n*1.04,.078),BLACK,.0,1,(0,0,a)); [rbox((x-.010,y,z+q*.0375),(.022,w/n*1.04,.004),BLACK,.0,1,(0,0,a)) for q in(-1,1)]; 
        for j in(-1,1): c=(x-.002,y,z+j*.0175); o=lathe([(.0135,.002),(.010,-.007),(.005,-.0115),(0,-.012)],c,'x',CHR,14,50); o.rotation_euler=(0,0,a); o=lathe([(.0088,-.0085),(.0078,-.002),(0,-.0005)],c,'x',LBAR,10,60); o.rotation_euler=(0,0,a)
    ys=np.linspace(-w/2,w/2,40); v=[];f=[]
    for y in ys:
        x=-1.225-.060*(y/(w/2))**2
        for dx,dz in ((.0005,-.036),(.0035,-.033),(.0035,.033),(.0005,.036)): v.append((x+dx,y,2.262+dz))
    for i in range(39): f+=[(i*4+j,i*4+j+1,i*4+j+5,i*4+j+4) for j in range(3)]
    put(mesh(v,f),LENS,True,60)
    for j in range(8): tube([(-1.262-.060*(y/(w/2))**2-.022,y,2.262-.035+.010*j) for y in np.linspace(-w/2,w/2,9)],.0022,BLACK,5,3)
    for s in(-1,1): x=-1.285; rbox((x,s*(w/2+.008),2.262),(.066,.018,.086),BLACK,.008,3); prism([(-1.26,2.245),(-1.31,2.245),(-1.30,2.10),(-1.20,2.02),(-1.17,2.035),(-1.255,2.12)],s*(w/2+.018),s*(w/2+.024),PW,'y',.002); hexnut((-1.285,s*(w/2+.026),2.262),'y',.010,.010,STEEL,True,s)
curved(1.27)
use('pods')
for s in(-1,1):
    c=Vector((-.395,s*.79,1.575)); rbox(tuple(c),(.060,.085,.085),BLACK,.010,3); prism([(-.36,1.53),(-.42,1.53),(-.43,1.468),(-.36,1.462)],s*.835,s*.841,PW,'y',.002); box(-.36,-.44,s*.76,s*.841,1.468,1.474,PW,.002)
    for dy in(-.020,.020):
        for dz in(-.020,.020): p=tuple(c+Vector((.0455,dy,dz))); lathe([(.017,.002),(.012,-.008),(.006,-.013),(0,-.014)],p,'x',CHR,16,50); lathe([(.0115,-.0095),(.0100,-.003),(0,-.001)],p,'x',FOG,12,60)
    rbox(tuple(c+Vector((.0475,0,0))),(.004,.080,.080),LENS,.0015,2)
use('rock') # small lights under the body that wash the ground and the suspension
for s in(-1,1):
    for x in (FX-.42,-1.2,-2.4,RX+.46,-4.55): rbox((x,s*.455,.612),(.085,.035,.016),BLACK,.005,2); rbox((x,s*.455,.602),(.070,.024,.008),ROCK,.004,2)
# ---------- bolt on fender flares
use('flare')
def fl(s,X_,F,zc):
    P0,N0=lipring(s,X_,F,zc,.720 if X_==FX else .640,.600,PLAST,[(-.012,.006),(-.012,.040),(.010,.058),(.034,.056),(.060,.030),(.078,.004)]); g=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P0,axis=0),axis=1))]
    for i in range(9): t=g[-1]*(i+.5)/9; q=np.array([np.interp(t,g,P0[:,j])+np.interp(t,g,N0[:,j])*.040 for j in(0,1)]); y=F(np.array([q[0]]),np.array([q[1]]))[0][1]; lathe([(.013,.0),(.012,s*.004),(.008,s*.007),(.0055,s*.0045),(0,s*.0045)],(q[0],y+s*.0515,q[1]),'y',STEEL,16,40)
# ================= the bed
use('bed'); BF,BR=-3.075,-5.150-DX; ZT=1.462; RC=.060; BY=HW # front, back, top of the box
def bedp(a):
    """path along the side, around the rear corner and onto the back.  a = distance from the front of the box"""
    a=np.asarray(a,float); L=(BF-BR)-RC; q=np.clip((a-L)/(RC*pi/2),0,1); w=q*pi/2; b=np.maximum(a-L-RC*pi/2,0); s_=np.minimum(a,L); x=BF-s_-RC*np.sin(w); y=BY-RC*(1-np.cos(w))-b; return x,y,-np.sin(w),np.cos(w)
LB_=(BF-BR)-RC+RC*pi/2
def bside(s):
    def F(a,v): x,y,nx,ny=bedp(a); v=np.asarray(v,float); x_=x; r=archr(x_-RX,v-(WR+.012)); fl_=V_['bulge']*np.exp(-((r-.49)/.075)**2)*(v>.2)*(ny>.5); o=-ysec(v)*(1-.45*(1-ny))+fl_-.030*np.clip((v-(ZT-.030))/.030,0,1)**2; return np.stack([x+nx*o,s*(y+ny*o),v],1)
    return F
def bed(s):
    F=bside(s); zc=WR+.012; AR=.505; arc=[(BF-x,z) for x,z in arcp(RX,zc,.590,.590)]; aE=LB_+.135; a0=math.asin((.600-zc)/AR)
    TL=rnd([(LB_+a,b,.02) for a,b in dict(ford=[(-.130,1.020),(.085,1.020),(.085,1.430),(-.110,1.430)],ram=[(-.100,1.060),(.085,1.060),(.085,1.420),(-.140,1.420),(-.150,1.330)],chevy=[(-.120,1.010),(.085,1.010),(.085,1.425),(-.090,1.425)],gmc=[(-.105,.985),(.085,.985),(.085,1.430),(-.105,1.430)],toyota=[(-.115,1.090),(.085,1.090),(.085,1.420),(-.075,1.420),(-.135,1.300)])[BR_]],.02,5,.02); ZL=TL[:,1].min(); ZU=TL[:,1].max()
    O=refine([(0,.575)]+arc+[(aE,.600),(aE,.86),(aE,ZT),(0,ZT)],.035); panel(F,O,PAINT,[TL],sg=s,step=.050,sv=.0135,flange=.024,edge=.0045,back=LINER)
    q=ccw(TL); e=edgen(q); P,N=field(F,s); panel(F,q-e*.0035,TAIL,sg=s,step=.03,edge=.006,flange=.02,sink=-.004); panel(F,q+e*.002,SEAL,sg=s,step=.06,sink=.030,flange=.003)
    def ln_(a0,z0,a1,z1,r,m,o=.005): pq=np.stack([np.linspace(LB_+a0,LB_+a1,16),np.linspace(z0,z1,16)],1); tube(list(P(pq)+N(pq)*o),r,m,8,2)
    def pc(a0,a1,z0,z1,m,sk=-.0065): panel(F,rnd([(LB_+a0,z0,.01),(LB_+a1,z0,.01),(LB_+a1,z1,.01),(LB_+a0,z1,.01)],.012,4,.02),m,sg=s,step=.04,edge=.002,flange=.003,sink=sk)
    if BR_=='ford': [ln_(-.115,z,.075,z,.004,SEAL) for z in (1.150,1.300)]; pc(-.095,.070,1.165,1.285,LENS)
    elif BR_=='ram': pc(-.085,.060,1.090,1.170,LENS); [ln_(-.105,z,.070,z,.0035,SEAL) for z in (1.185,1.300)]
    elif BR_=='chevy': pc(-.085,.065,1.045,1.195,SEAL,-.005); pc(-.070,.050,1.060,1.180,TAIL,-.009); pc(-.075,.065,1.235,1.395,SEAL,-.005); pc(-.060,.050,1.250,1.380,TAIL,-.009)
    elif BR_=='gmc': pc(-.060,.040,1.150,1.250,LENS); [ln_(q,1.015,q,1.405,.006,CHR) for q in (-.080,.062)]
    else: pc(-.085,.065,1.110,1.190,LENS); [ln_(-.100,z,.072,z,.0035,SEAL) for z in (1.210,1.310)]
    # wheel house
    liner_(RX,zc,.52,.52,s)
    if V_['mold']: lipring(s,RX,lambda x,z:bside(s)(BF-x,z),zc,.600,.600,*MOLD[V_['mold']])
    # cap on the rail, inner wall, tub, tie downs
    ytop=BY-float(ysec(ZT)); prism([(s*(ytop-.034),ZT-.004),(s*(ytop-.030),ZT+.010),(s*(ytop-.085),ZT+.012),(s*(ytop-.092),ZT-.004)],BF-.01,BR+.03,PLAST,'x',.004)
    yi=ytop-.088; box(BF-.02,BR+.03,s*yi,s*(yi-.006),.915,ZT-.002,LINER,.002); [rbox((BF-.20-.235*i,s*(yi-.010),1.19),(.050,.016,.46),LINER,.006,3) for i in range(9)]
    v=[];f=[]; n=24
    for i in range(n+1):
        q=math.radians(18)+math.radians(144)*i/n
        for yy in (yi,.60,.585): v.append((RX+(AR+.030)*math.cos(q),s*yy,min(zc+(AR+.030)*math.sin(q),1.012)))
    k=len(v)//(n+1); f=[(i*k+j,(i+1)*k+j,(i+1)*k+j+1,i*k+j+1) for i in range(n) for j in range(k-1)]; put(mesh(v,f),LINER,True,40); vv=[(RX+(AR+.030)*math.cos(math.radians(18)+math.radians(144)*i/n),s*.585,min(zc+(AR+.030)*math.sin(math.radians(18)+math.radians(144)*i/n),1.012)) for i in range(n+1)]+[(RX+q,s*.585,.90) for q in (-.6,.6)]; put(mesh(vv,[tuple(range(len(vv)))]),LINER,False)
    for x in (BF-.25,BR+.35): tube([(x-.03,s*(yi-.012),1.10),(x-.03,s*(yi-.045),1.09),(x+.03,s*(yi-.045),1.09),(x+.03,s*(yi-.012),1.10)],.006,STEEL,8,5)
mir(bed); 
mir(lambda s:fl(s,FX,lambda x,z:wrap(A_(x),z,s),WR+.012) if use('flare') is None else None); mir(lambda s:fl(s,RX,lambda x,z:bside(s)(BF-x,z),WR+.012)); use('bed')
def floorf(x,y): u=np.asarray(y,float); r=.5+.5*np.cos(u*2*pi/.115); return np.stack([x,y,.915+.012*sm(.35,.65,r)],1)
panel(floorf,refine(np.array([(BF-.01,-.90),(BF-.01,.90),(BR+.03,.90),(BR+.03,-.90)]),.1)[::1],LINER,sg=1,step=.0145 if 0 else .024,edge=.002,flange=.02,back=FRAME); [box(x-.03,x+.03,-.90,.90,.850,.905,FRAME,.004) for x in (BF-.12,-3.62,-4.12,-4.62-DX*.5,BR+.10)]
box(BF,BF-.030,-.905,.905,.90,ZT-.02,LINER,.006); box(BF+.004,BF-.045,-.90,.90,ZT-.03,ZT+.006,PAINT,.010); [rbox((BF-.034,-.70+.28*i,1.18),(.014,.05,.42),LINER,.006,3) for i in range(6)]
use('gate') # tailgate: pressed panel with a recessed middle
def gt(y,z):
    y=np.asarray(y,float); z=np.asarray(z,float); k=np.abs(y); t=np.clip((z-1.415)/.05,0,1); w=lambda a,b,c,d,e,f:np.minimum(sm(a,a-.035,k),np.minimum(sm(b,b+.03,z),sm(c,c-.03,z)))*d
    q={'ford':w(.66,.985,1.325,.016,0,0)-w(.60,1.05,1.12,.006,0,0),'ram':w(.60,1.10,1.33,.010,0,0)-.010*np.exp(-((z-1.045)/.022)**2),'chevy':w(.70,1.13,1.33,.018,0,0)+w(.70,.95,1.07,.012,0,0),'gmc':-w(.66,1.16,1.34,.014,0,0)+.006*sm(1.02,.98,z),'toyota':w(.62,.97,1.20,.014,0,0)-.012*np.exp(-((z-1.250)/.028)**2)}[BR_]
    return np.stack([BR-.004+q+.020*t**2+.006*(k/.78)**4,y,z],1)
GO=rnd([(-.782,.898),(.782,.898),(.782,ZT-.002),(-.782,ZT-.002)],.022,5,.03); panel(gt,GO,PAINT,sg=-1,step=.028,edge=.005,flange=.045,back=LINER); box(BR+.004,BR+.066,-.775,.775,ZT-.012,ZT+.010,PLAST,.008); rbox((BR-.004,0,1.372),(.020,.30,.060),SEAL,.014,4); rbox((BR-.012,0,1.380),(.018,.24,.030),PLAST,.010,4)
o=word('MUD DIGGER',.150,(BR+dict(ford=.007,ram=.002,chevy=.010,gmc=-.021,toyota=.006)[BR_],0,dict(ford=1.205,ram=1.215,chevy=1.23,gmc=1.25,toyota=1.085)[BR_]),(pi/2,0,-pi/2),SEAL,.0035,.22)
use('bumpR') # step bumper with sensors and a plate pocket
def rb(y,z): y=np.asarray(y,float); z=np.asarray(z,float); return np.stack([-5.275-DX+.055*np.clip((np.abs(y)-.70)/.30,0,1.2)**2+.028*np.clip((z-.735)/.05,0,1)**2+.030*np.clip((.60-z)/.06,0,1.3)**1.5,y,z],1)
bo=rnd([(-.99,.615,.05),(-.86,.560,.03),(.86,.560,.03),(.99,.615,.05),(.99,.770,.03),(-.99,.770,.03)],.03,5,.03); pk=rnd([(-.20,.590),(.20,.590),(.20,.735),(-.20,.735)],.02); panel(rb,bo,{'ram':PAINT,'toyota':PLAST,'gmc':PAINT}.get(BR_,CHR),[pk],sg=-1,step=.045,edge=.006,flange=.05,back=FRAME); panel(rb,ccw(pk)+edgen(ccw(pk))*.004,PLAST,sg=-1,step=.08,sink=.035,flange=.003,back=PLAST)
panel(lambda x,y:np.stack([x,y,np.full(len(x),.778)],1),rnd([(q-DX,w) for q,w in ((-5.120,-.97),(-5.225,-.97),(-5.262,-.68),(-5.262,.68),(-5.225,.97),(-5.120,.97))],.03),PLAST,sg=1,step=.1,edge=.004,flange=.02); [box(-5.15-DX-.028*i,-5.158-DX-.028*i,s*.35,s*.90,.777,.782,BLACK,.001) for i in range(4) for s in(-1,1)]
for y in (-.62,-.32,.32,.62): lathe([(.014,-.0),(.014,-.003),(0,-.004)],(-5.274-DX,y,.675),'x',BLACK,20)
use('mud') if 0 else None
def lift(h,tr=0.): # used by still pictures: raise everything that rides on the springs
    pass
