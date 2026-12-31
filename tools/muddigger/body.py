# The body (runs after rig.py): crew cab, bed, front end, bumpers, lights. Every panel is cut from one master surface, like stamped sheet metal.
CABSRC=part('CF,CB=-.488,-2.05;','# plain helpers the bodies still use')
def seg(a,b): i=CABSRC.index(a); return CABSRC[i:CABSRC.index(b,i)]
run(seg('CF,CB=','# door and its frame'),('CF,CB=-.488,-2.05; ysec=spline([','CF,CB=-.488,-2.98; ysec0=spline(['),('(1.505,.058)])\nHW=','(1.505,.058)]); ysec=lambda v:ysec0(v)+.0085*(1-sm(1.258,1.292,v))*sm(.80,.95,v)+.004*sm(.80,.76,v)\nHW='),('sm(-2.0,-1.93,x)','sm(-2.90,-2.83,x)'),('np.clip((-1.85-x)/.2,0,2)','np.clip((-2.78-x)/.2,0,2)'),('.040*(1-(np.abs(y)/ye)**2.2)','.034*(1-(np.abs(y)/ye)**2.2)'))
XF,XR0,XR=-1.662,-1.674,-2.70 # where the doors meet and where the rear one ends
def glassin(F,W_,s):
    q=ccw(W_); e=edgen(q); panel(F,q+e*.004,SEAL,[q-e*.013],sg=-s,step=.04,edge=.002,flange=.010,sink=.006,drop=.001); panel(F,q+e*.0,GLASS,sg=-s,step=.05,edge=.002,flange=.0045,sink=.0115,drop=.001)
def handle(F,s,x):
    cup=rnd([(x+.075,1.306),(x-.075,1.306),(x-.075,1.378),(x+.075,1.378)],.022); y=float(sect([1.34])[0][0]); panel(F,cup+0,SEAL,sg=-s,step=.03,edge=.004,flange=.004,sink=.020); rbox((x,s*(y+.012),1.350),(.205,.020,.034),PAINT,.0095,4); rbox((x,s*(y+.004),1.350),(.198,.026,.022),SEAL,.006,2); lathe([(.010,0),(.010,s*.004),(0,s*.005)],(x-.12,s*(y+.001),1.352),'y',CHR,18); return cup
def doors(s):
    F=cside(s); D=rnd([(CF-.007,.665,.03),(XF,.665,.03),(XF,2.030,.012),(Al(2.03)-.085,2.030,.05),(Al(1.53)-.085,1.535,.03),(CF-.030,1.492,.03),(CF-.007,1.462,.02)],.03); W1=rnd([(Al(1.555)-.150,1.556,.03),(-1.592,1.556,.02),(-1.600,1.972,.03),(Al(1.972)-.138,1.972,.04)],.03); cup=handle(F,s,-1.505)
    panel(F,D,PAINT,[W1,cup],sg=-s,step=.042,flange=.030,back=INTER); glassin(F,W1,s)
    D=rnd([(XR0,.665,.03),(XR,.665,.07),(XR,1.50,.02),(XR-.022,2.030,.075),(XR0,2.030,.012)],.03); W2=rnd([(-1.742,1.556,.02),(-2.636,1.556,.03),(-2.655,1.972,.07),(-1.742,1.972,.03)],.03); cup=handle(F,s,-2.545)
    panel(F,D,PAINT,[W2,cup],sg=-s,step=.042,flange=.030,back=INTER); glassin(F,W2,s)
    for a,b in ((-1.603,-1.660),(-1.676,-1.736)): panel(F,rnd([(a,1.552),(b,1.552),(b,1.980),(a-.004,1.980)],.006),BLACK,sg=-s,step=.05,edge=.002,flange=.004,sink=-.0025) # dark post trim between the windows
    P,N=field(F,-s)
    for x0,x1 in ((Al(1.55)-.10,-1.655),(-1.681,-2.655)): b=np.array([(x,1.549) for x in np.linspace(x0,x1,16)]); tube(list(P(b)+N(b)*.003),.0065,SEAL,8,2)
use('cab'); mir(doors)
s_=seg('def cabside(s):','# roof skin'); run(s_,('(-1.800-g,2.030+g,.08),(-1.780-g,1.50,.02),(-1.780-g,.665-g,.075)','(XR-.022-g,2.030+g,.08),(XR-g,1.50,.02),(XR-g,.665-g,.075)'),('(-1.83,.64),(-1.85,2.045)','(XR-.05,.64),(XR-.07,2.045)'))
s_=seg('yy=np.linspace(-ye+.004','# windshield, black border'); run(s_,('XB=-2.122','XB=CB-.072'),('box(-1.40,-2.02,','box(-1.40,-2.94,'),('(-.590,s*.868,1.438)','(-.590,s*.868,1.438)'))
run(seg('t=np.linspace(0,1,14); L_=','# mirrors: tall'),('(-1.03,0,2.012)','(-1.14,0,1.985)'),('(-1.085,0,1.945)','(-1.20,0,1.905)'))
run(seg('def mirror(s):','# roof marker lamps')); 
use('marks'); run(seg("for y_ in (-.56,-.16",'# inside:')); use('cab')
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
use('hood'); run(seg('LA=1.050;','# header above the grille'),('(.800-zc)/AR','(.790-zc)/AR'),('refine([(LB,.800)]+arc','refine([(LB,.790)]+arc'))
run(seg('def strips(F','strips(wrap,')); 
# ---------- the face: a big dark opening, a thick upper bar with the name, honeycomb behind, square lamps held by a C of light
use('hood'); GZ0,GZ1=.835,1.250; GA=.655; TOPZ=lambda a:1.262-.022*sm(.62,1.0,abs(a))
strips(wrap,TOPZ,lambda a:float(top(np.array([a]))[0]),LA,PAINT,step=.036,flange=.02,back=SEAL); strips(wrap,lambda a:.785,lambda a:.830+.060*sm(.62,.74,abs(a)),LA,PLAST,step=.05,flange=.02)
run(seg('a=np.linspace(-A_(CF+.055)','# grille: black frame'),("cr=.052*(1-np.clip(k/yb,0,1.1)**2.4); dm=.020*sm(.47,.40,k-.05*np.clip(x,0,1))*sm(.74,.60,x)","cr=.050*(1-np.clip(k/yb,0,1.1)**2.4); dm=.026*sm(.50,.43,k-.06*np.clip(x,0,1))*sm(.80,.62,x)-.012*sm(.20,.14,k)*sm(.70,.50,x)*sm(-.40,-.25,x)"))
use('face')
GF=lambda a,v:wrap(a,v); PF,NF=field(GF,1)
def gout(d,z0=GZ0,z1=GZ1): return rnd([(-GA-d,z0-d,.05),(GA+d,z0-d,.05),(GA+.012+d,z0+.13,.05),(GA-.020+d,z1+d,.035),(-GA+.020-d,z1+d,.035),(-GA-.012-d,z0+.13,.05)],.04,6,.028)
panel(GF,gout(.0),BLACK,[gout(-.036)],sg=1,step=.05,edge=.009,flange=.055,sink=-.014,drop=.007); panel(GF,gout(-.022),SEAL,sg=1,step=.08,sink=.105,flange=.003,back=SEAL)
sb=part('def bar(z,h,d,m','for i in range(5): bar('); run(sb)
bar(1.066,.128,.070,BLACK,GA-.030,.012); bar(1.066,.104,.072,PLAST,GA-.10,.0165) # the wide center bar and its face
for z in (.876,.955): bar(z,.020,.040,BLACK,GA-.040,-.004)
bar(1.196,.024,.045,BLACK,GA-.055,-.002)
for q in(-1,1): # uprights that lock the bars
    w=q*.50; c=PF(np.array([[w,1.04]]))[0]; n=NF(np.array([[w,1.04]]))[0]; o=box(-.045,.012,-.016,.016,-.175,.175,BLACK,.006); o.location=Vector(c); o.rotation_euler=(0,0,math.atan2(n[1],n[0]))
o=word('MUD DIGGER',.104,(0,0,0),(0,0,0),WFACE,.004,.22,.0012,1.9); me=o.data
for v in me.vertices: p=PF(np.array([[-v.co.x*-1.0,1.066+v.co.y]]))[0]; n=NF(np.array([[v.co.x,1.066+v.co.y]]))[0]; v.co=Vector(p+n*(.0205+v.co.z))
o.location=(0,0,0); o.rotation_euler=(0,0,0)
def comb(z0,z1,sz=.030):
    v=[];f=[]; rw=0; z=z0; dy=sz*math.sqrt(3); R_=sz; ri=R_*.80
    while z<z1:
        y=-GA+.04+(dy/2 if rw%2 else 0)
        while y<GA-.04:
            k=len(v); c=[]
            for i in range(6):
                a=pi/6+i*pi/3
                for r,d in ((R_*1.0,-.060),(ri,-.058),(ri,-.080)): p=np.array([[np.clip(y+r*math.cos(a),-GA+.035,GA-.035),np.clip(z+r*math.sin(a),z0-.02,z1+.02)]]); v.append(PF(p)[0]+NF(p)[0]*d)
            for i in range(6): j=(i+1)%6; f+=[(k+i*3,k+j*3,k+j*3+1,k+i*3+1),(k+i*3+1,k+j*3+1,k+j*3+2,k+i*3+2)]
            y+=dy
        z+=R_*1.5; rw+=1
    put(mesh(v,f),PLAST,True,30)
comb(.862,1.005); comb(1.130,1.232)
[rbox(tuple(PF(np.array([[y,1.142]]))[0]-NF(np.array([[y,1.142]]))[0]*.022),(.020,.075,.018),AMB,.006,3) for y in (-.30,0,.30)] # three small amber lamps
def lamp(s):
    F=lambda a,v:wrap(a,v,s); P,N=field(F,s); O=[(.690,.900,.03),(LA-.004,.925,.035),(LA-.004,1.175,.03),(.93,1.232,.03),(.676,1.246,.03)]; q=rnd(O,.03,6,.026)
    panel(F,q,LENS,sg=s,step=.035,edge=.007,flange=.012,drop=.005); e=edgen(ccw(q)); panel(F,ccw(q)+e*.0045,SEAL,[ccw(q)-e*.010],sg=s,step=.04,edge=.001,flange=.085,sink=.010); panel(F,ccw(q)-e*.004,BLACK,sg=s,step=.05,sink=.085,flange=.004,back=SEAL)
    # light pipe: a C that wraps the two lamp blocks
    def pipe(pts,r,m,d): c=np.array(pts); 
    def pl(A0,r,d,m,k=10): Q=refine(np.array(A0+A0[::-1][1:-1]),.02)[:0] if 0 else None; Z=[]; 
    C_=[(.945,1.206),(.735,1.216),(.722,1.200),(.722,.945),(.736,.930),(.975,.944)]; cc=[]
    for i in range(len(C_)-1):
        for t in np.linspace(0,1,9)[:-1]: cc.append((C_[i][0]+(C_[i+1][0]-C_[i][0])*t,C_[i][1]+(C_[i+1][1]-C_[i][1])*t))
    cc.append(C_[-1]); cc=np.array(cc); tube(list(P(cc)-N(cc)*.021),.0085,LED,10,2); tube(list(P(cc)-N(cc)*.032),.0145,SEAL,10,2)
    for z in (1.142,1.008): # two blocks with three square lenses each
        for i,w in enumerate((.768,.832,.896)):
            c=P(np.array([[w,z]]))[0]; n=N(np.array([[w,z]]))[0]; n=np.array([n[0],n[1]*.6,0]); n/=np.linalg.norm(n); c=c-n*(.052+.004*i); a=math.atan2(n[1],n[0])
            rbox(tuple(c),(.050,.058,.098),SEAL,.010,3,(0,0,a)); rbox(tuple(c+n*.022),(.020,.046,.084),CHR,.010,4,(0,0,a)); o=lathe([(.020,0),(.0205,.006),(.016,.013),(.008,.0165),(0,.0175)],tuple(c+n*.030),'z',LENS,28,60); o.rotation_euler=Vector(n).to_track_quat('Z','Y').to_euler(); o=lathe([(.012,0),(.010,.005),(0,.006)],tuple(c+n*.031),'z',LED,18,60); o.rotation_euler=Vector(n).to_track_quat('Z','Y').to_euler()
    for i in range(6): z=.968+.036*i; pq=np.stack([np.linspace(.955,1.030,8),np.full(8,z)],1); tube(list(P(pq)-N(pq)*.028),.0145,AMB if i<3 else CHR,10,2)
mir(lamp)
# ---------- bumpers. Stock: pressed bright bar.  Steel: folded plate with a light bar, pods and recovery rings
use('bumpS'); run(seg('def bf(a,v):','o=prism([(.955,.520)')); o=prism([(.955,.520),(.985,.500),(.950,.435),(.90,.430),(.90,.520)],-.74,.74,PLAST,'y',.014); topb=part('panel(lambda x,y:np.stack([x,y,np.full(len(x),.792)],1)','# plain helpers'); run(topb)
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
def fl(s,X_,F,zc,AR=.505):
    n=54; a0=math.asin((.700-zc)/AR) if X_==FX else math.asin((.655-zc)/AR); a1=pi-math.asin((.600-zc)/AR); prof=[(-.012,.006),(-.012,.040),(.010,.058),(.034,.056),(.060,.030),(.078,.004)]; v=[];f=[]
    for i in range(n+1):
        a=a0+(a1-a0)*i/n
        for r,d in prof: x=X_+(AR+r)*math.cos(a); z=zc+(AR+r)*math.sin(a); p=F(np.array([x]),np.array([z]))[0]; v.append((x,p[1]+s*d,z))
    k=len(prof)
    for i in range(n):
        for j in range(k-1): f.append((i*k+j,(i+1)*k+j,(i+1)*k+j+1,i*k+j+1))
    put(mesh(v,f),PLAST,True,35)
    for i in range(9): a=a0+(a1-a0)*(i+.5)/9; r=.040; x=X_+(AR+r)*math.cos(a); z=zc+(AR+r)*math.sin(a); y=F(np.array([x]),np.array([z]))[0][1]; lathe([(.013,.0),(.012,s*.004),(.008,s*.007),(.0055,s*.0045),(0,s*.0045)],(x,y+s*.0515,z),'y',STEEL,16,40)
# ================= the bed
use('bed'); BF,BR=-3.075,-5.150; ZT=1.462; RC=.060; BY=HW # front, back, top of the box
def bedp(a):
    """path along the side, around the rear corner and onto the back.  a = distance from the front of the box"""
    a=np.asarray(a,float); L=(BF-BR)-RC; q=np.clip((a-L)/(RC*pi/2),0,1); w=q*pi/2; b=np.maximum(a-L-RC*pi/2,0); s_=np.minimum(a,L); x=BF-s_-RC*np.sin(w); y=BY-RC*(1-np.cos(w))-b; return x,y,-np.sin(w),np.cos(w)
LB_=(BF-BR)-RC+RC*pi/2
def bside(s):
    def F(a,v): x,y,nx,ny=bedp(a); v=np.asarray(v,float); x_=x; r=np.hypot(x_-RX,v-(WR+.012)); fl_=.026*np.exp(-((r-.50)/.085)**2)*(v>.2)*(ny>.5); o=-ysec(v)*(1-.45*(1-ny))+fl_-.030*np.clip((v-(ZT-.030))/.030,0,1)**2; return np.stack([x+nx*o,s*(y+ny*o),v],1)
    return F
def bed(s):
    F=bside(s); zc=WR+.012; AR=.505; am=BF-RX; a0=math.asin((.600-zc)/AR); arc=[(am-AR*math.cos(q),zc+AR*math.sin(q)) for q in np.linspace(a0,pi-a0,48)]; aE=LB_+.135
    TL=rnd([(LB_-.150,1.045,.02),(LB_+.085,1.045,.02),(LB_+.085,1.415,.02),(LB_-.075,1.415,.02)],.02,5,.02)
    O=refine([(0,.575)]+arc+[(aE,.600),(aE,.86),(aE,ZT),(0,ZT)],.035); panel(F,O,PAINT,[TL],sg=s,step=.042,flange=.024,edge=.0045,back=LINER)
    q=ccw(TL); e=edgen(q); P,N=field(F,s); panel(F,q-e*.0035,TAIL,sg=s,step=.03,edge=.006,flange=.02,sink=-.004); panel(F,q+e*.002,SEAL,sg=s,step=.06,sink=.030,flange=.003)
    for z in (1.150,1.300): pq=np.stack([np.linspace(LB_-.12,LB_+.07,14),np.full(14,z)],1); tube(list(P(pq)+N(pq)*.005),.004,SEAL,8,2)
    cr=rnd([(LB_-.115,1.165,.01),(LB_+.070,1.165,.01),(LB_+.070,1.285,.01),(LB_-.095,1.285,.01)],.012,4,.02); panel(F,cr,LENS,sg=s,step=.04,edge=.002,flange=.003,sink=-.0065)
    # wheel house
    n=36; v=[];f=[]
    for i in range(n+1):
        q=a0-.05+(pi-2*a0+.10)*i/n
        for yy in (.972,.60): v.append((RX+(AR+.010)*math.cos(q),s*yy,zc+(AR+.010)*math.sin(q)))
    put(mesh(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)]),SEAL,True,60)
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
panel(floorf,refine(np.array([(BF-.01,-.90),(BF-.01,.90),(BR+.03,.90),(BR+.03,-.90)]),.1)[::1],LINER,sg=1,step=.0145 if 0 else .024,edge=.002,flange=.02,back=FRAME); [box(x-.03,x+.03,-.90,.90,.850,.905,FRAME,.004) for x in (BF-.12,-3.62,-4.12,-4.62,BR+.10)]
box(BF,BF-.030,-.905,.905,.90,ZT-.02,LINER,.006); box(BF+.004,BF-.045,-.90,.90,ZT-.03,ZT+.006,PAINT,.010); [rbox((BF-.034,-.70+.28*i,1.18),(.014,.05,.42),LINER,.006,3) for i in range(6)]
use('gate') # tailgate: pressed panel with a recessed middle
def gt(y,z): y=np.asarray(y,float); z=np.asarray(z,float); q=np.minimum(sm(.64,.60,np.abs(y)),np.minimum(sm(.985,1.02,z),sm(1.325,1.29,z))); t=np.clip((z-1.415)/.05,0,1); return np.stack([BR-.004+.012*q+.020*t**2+.016*np.clip((.95-z)/.1,0,1)**2*0-.006*(np.abs(y)/.78)**4*-1,y,z],1)
GO=rnd([(-.782,.898),(.782,.898),(.782,ZT-.002),(-.782,ZT-.002)],.022,5,.03); panel(gt,GO,PAINT,sg=-1,step=.028,edge=.005,flange=.045,back=LINER); box(BR+.004,BR+.066,-.775,.775,ZT-.012,ZT+.010,PLAST,.008); rbox((BR-.004,0,1.372),(.020,.30,.060),SEAL,.014,4); rbox((BR-.012,0,1.380),(.018,.24,.030),PLAST,.010,4)
o=word('MUD DIGGER',.165,(BR+.0055,0,1.155),(pi/2,0,-pi/2),SEAL,.0035,.22)
use('bumpR') # step bumper with sensors and a plate pocket
def rb(y,z): y=np.asarray(y,float); z=np.asarray(z,float); return np.stack([-5.275+.055*np.clip((np.abs(y)-.70)/.30,0,1.2)**2+.028*np.clip((z-.735)/.05,0,1)**2+.030*np.clip((.60-z)/.06,0,1.3)**1.5,y,z],1)
bo=rnd([(-.99,.615,.05),(-.86,.560,.03),(.86,.560,.03),(.99,.615,.05),(.99,.770,.03),(-.99,.770,.03)],.03,5,.03); pk=rnd([(-.20,.590),(.20,.590),(.20,.735),(-.20,.735)],.02); panel(rb,bo,CHR,[pk],sg=-1,step=.045,edge=.006,flange=.05,back=FRAME); panel(rb,ccw(pk)+edgen(ccw(pk))*.004,PLAST,sg=-1,step=.08,sink=.035,flange=.003,back=PLAST)
panel(lambda x,y:np.stack([x,y,np.full(len(x),.778)],1),rnd([(-5.120,-.97),(-5.225,-.97),(-5.262,-.68),(-5.262,.68),(-5.225,.97),(-5.120,.97)],.03),PLAST,sg=1,step=.1,edge=.004,flange=.02); [box(-5.15-.028*i,-5.158-.028*i,s*.35,s*.90,.777,.782,BLACK,.001) for i in range(4) for s in(-1,1)]
for y in (-.62,-.32,.32,.62): lathe([(.014,-.0),(.014,-.003),(0,-.004)],(-5.274,y,.675),'x',BLACK,20)
use('mud') if 0 else None
def lift(h,tr=0.): # used by still pictures: raise everything that rides on the springs
    pass
