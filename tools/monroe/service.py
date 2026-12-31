# The service body, built the way it goes together: supports, sheet metal with real thickness, hollow compartments, shelves, hung doors, hardware.
# Run inside glb.py (uses the helpers and materials of truck.py). Same outside size as the body in truck.py. A part called "body-xyz" is one flying piece of the viewer part "body".
X0,X1,YW,YI=-2.30,-5.66,1.13,.70; T_=.014
LATCH=BLACK
# ---- supports on the frame
def rails(s): use('sub-r'+('L' if s>0 else 'R')); box(-2.30,-5.70,s*.36,s*.46,.855,.965,BODYB,.008); [box(-2.30-.42*i-.10,-2.30-.42*i-.22,s*.455,s*.463,.88,.94,FRAME,.004) for i in range(8)]
mir(rails)
for i in range(9): use(f'sub-c{i}'); box(-2.38-.40*i,-2.44-.40*i,-.98,.98,.966,.989,BODYB,.005); box(-2.405-.40*i,-2.415-.40*i,-.94,.94,.935,.968,BODYB,.002)
def brk(s):
    for i,x in enumerate((-2.62,-3.42,-4.96,-5.44)): # shear plate, gusset and U-bolts that clamp the rail to the truck frame
        use(f"sub-b{'L' if s>0 else 'R'}{i}"); box(x-.085,x+.085,s*.464,s*.476,.66,.955,STEEL,.006); box(x-.012,x+.012,s*.476,s*.53,.70,.92,STEEL,.004); box(x-.085,x+.085,s*.464,s*.54,.952,.964,STEEL,.004)
        for a in (-.055,.055):
            for z in (.70,.79,.92): bolt(x+a,s*.476,z,'y',.013,CHR) if s>0 else bolt(x+a,s*.476-.010,z,'y',.013,CHR)
mir(brk)
use('sub-t'); tails(-5.70,.80,.90); box(-5.66,-5.70,-.74,.74,.86,.94,BODYB,.006)
def mudf(s): use('sub-m'+('L' if s>0 else 'R')); box(-5.02,-5.032,s*.62,s*1.13,.20,.80,RUB,.004); box(-5.012,-5.036,s*.62,s*1.13,.79,.83,STEEL,.004)
mir(mudf)
# ---- body
use('body-floor'); box(X0,X1,-YI,YI,1.0,1.03,PLATE,0); [box(X0-.02,X1+.02,y-.02,y+.02,1.03,1.036,ALU,0) for y in ()]
for i in range(5): use(f'body-x{i}'); x=X0-.22-.73*i; box(x-.035,x+.035,-YI,YI,.990,1.0,PAINT,.002)
use('body-head'); box(X0,X0-T_*2,-YI,YI,1.0,1.66,PAINT,.006); [box(X0-T_*2,X0-T_*2-.018,y-.03,y+.03,1.05,1.62,PAINT,.006) for y in (-.45,0,.45)]; box(X0+.012,X0-.05,-YI,YI,1.64,1.672,PAINT,.008)
D=[(-2.34,-2.93,.77,1.59),(-2.97,-3.57,.77,1.59),(-3.66,-4.94,1.17,1.59),(-5.03,-5.62,.77,1.59)]
def side_(s):
    L='L' if s>0 else 'R'; yo=s*YW
    use('body-back'+L); prism([(X0,.72),(X0,1.64),(X1,1.64),(X1,.72),(-4.98,.72),(-4.98,1.12),(-3.62,1.12),(-3.62,.72)],s*YI,s*(YI+T_),PAINT,'y',.002)
    for z in (1.02,1.38): box(X0-.03,X1+.03,s*(YI+T_),s*(YI+T_+.022),z-.018,z+.018,ALU,.003) if z>1.12 else [box(a,b,s*(YI+T_),s*(YI+T_+.022),z-.018,z+.018,ALU,.003) for a,b in ((-2.33,-3.60),(-5.0,-5.63))]
    for n,(a,b,z) in enumerate(((X0,-3.62,.72),(-3.62,-4.98,1.12),(-4.98,X1,.72))): use(f'body-pan{L}{n}'); box(a,b,s*(YI+T_),s*(YW-T_),z,z+T_*1.4,PAINT,.002)
    for n,(x,z) in enumerate(((X0,.72),(-2.95,.72),(-3.62,.72),(-4.98,.72),(X1+T_,.72))):
        use(f'body-wall{L}{n}'); box(x,x-T_,s*(YI+T_),s*(YW-T_),z+T_,1.632,PAINT,.002)
        if n==4: # the back face people see
            box(X1+.001,X1-T_,s*YI,s*YW,.72,1.64,PAINT,.012,3)
        if n==0: box(X0+T_*.5,X0-T_*.2,s*YI,s*YW,.72,1.64,PAINT,.012,3)
    use('body-face'+L); f0,f1=s*(YW-T_),yo # one stamped face with the door openings cut out
    for a,b,c,d in ((X0,X1,1.592,1.64),(X0,-3.62,.72,.768),(-4.98,X1,.72,.768),(-3.62,-4.98,1.12,1.168),(X0,-2.338,.72,1.64),(-2.932,-2.968,.72,1.64),(-3.572,-3.658,.72,1.64),(-4.942,-5.028,.72,1.64),(-5.622,X1,.72,1.64)): box(a,b,f0,f1,c,d,PAINT,.004,2)
    prism([(-3.60,1.14),(-3.60,.74),(-3.70,.74),(-3.78,.98),(-3.95,1.14)],f0,f1,PAINT,'y',.003); prism([(-5.0,1.14),(-5.0,.74),(-4.90,.74),(-4.82,.98),(-4.65,1.14)],f0,f1,PAINT,'y',.003)
    use('body-arch'+L); v=[];f=[];n=36
    for i in range(n+1):
        a=pi*i/n
        for r,y in ((.606,YW-.30),(.606,YW+.016),(.632,YW+.026),(.662,YW+.016),(.668,YW-.002),(.622,YW-.30)): v.append((RX+r*math.cos(a),s*y,WR+.06+r*math.sin(a)))
    for i in range(n): 
        for j in range(6): p,q=i*6+j,i*6+(j+1)%6; f.append((p,q,q+6,p+6))
    f+=[tuple(range(6)),tuple(range(n*6+5,n*6-1,-1))]; put(mesh(v,f),PLAST,True,50)
    use('body-cap'+L); box(X0+.012,X1-.012,s*(YI-.012),s*(YW+.010),1.638,1.655,PLATE,.004); box(X0+.012,X1-.012,s*(YW+.002),s*(YW+.010),1.612,1.655,ALU,.003)
    # shelves with dividers, and hooks: the inside is real
    for n,(a,b,z) in enumerate(((-2.36,-2.93,1.20),(-2.98,-3.60,1.05),(-2.98,-3.60,1.33),(-3.66,-4.95,1.36),(-5.02,-5.62,1.14))):
        use(f'body-shelf{L}{n}'); box(a,b,s*(YI+.03),s*(YW-.05),z,z+.010,ALU,.002); box(a,b,s*(YW-.052),s*(YW-.045),z-.004,z+.055,ALU,.002)
        k=max(2,round(abs(b-a)/.16))
        for i in range(1,k): x=a+(b-a)*i/k; box(x-.002,x+.002,s*(YI+.04),s*(YW-.055),z+.01,z+.075,ALU,0)
    use('body-hw'+L); q=s # grab handle and lamps on the back corner
    tube([(-5.66,q*.775,1.28),(-5.745,q*.775,1.30),(-5.755,q*.775,1.44),(-5.745,q*.775,1.57),(-5.66,q*.775,1.59)],.013,BLACK,10,8)
    lathe([(.072,0),(.072,-.012),(.058,-.018),(.058,-.010),(0,-.014)],(-5.674,q*.94,1.30),'x',CHR,36); lathe([(.056,0),(.056,-.014),(.03,-.022),(0,-.024)],(-5.676,q*.94,1.30),'x',TAIL,32); lathe([(.045,0),(.045,-.012),(0,-.016)],(-5.674,q*.94,1.12),'x',LED,28)
    for x in (-2.36,-5.60): box(x-.02,x+.02,q*1.06,q*1.10,1.655,1.69,BLACK,.006)
    for n,(a,b,c,d) in enumerate(D): # doors: pan, seal, two hinges, latch
        use(f'doors{L}-{n}'); box(a,b,s*(YW+.003),s*(YW+.024),c,d,PAINT,.010,4); box(a-.03,b+.03,s*(YW-.012),s*(YW+.004),c+.03,d-.03,PAINT,.004); xm=(a+b)/2; zz=(c+d)/2
        for u0,u1,w0,w1 in ((a-.012,b+.012,c+.012,c+.022),(a-.012,b+.012,d-.022,d-.012),(a-.012,a-.022,c+.012,d-.012),(b+.022,b+.012,c+.012,d-.012)): box(u0,u1,s*(YW-.004),s*(YW+.004),w0,w1,RUB,0)
        lx=b+.075 if n!=2 else xm; lz=zz if n!=2 else d-.10
        box(lx-.044,lx+.044,s*(YW+.022),s*(YW+.033),lz-.062,lz+.062,LATCH,.022,4); box(lx-.026,lx+.026,s*(YW+.031),s*(YW+.044),lz-.012,lz+.012,CHR,.008,3); box(lx-.010,lx+.010,s*(YW+.031),s*(YW+.042),lz-.040,lz+.004,CHR,.006); lathe([(.010,0),(.010,s*.006),(0,s*.006)],(lx,s*(YW+.032),lz+.040),'y',CHR,12)
        if n==2:
            for x in (a-.18,b+.18): lathe([(.011,-.06),(.011,.06)],(x,s*(YW+.024),c-.002),'x',STEEL,12); box(x-.05,x+.05,s*(YW+.020),s*(YW+.028),c,c+.045,PAINT,.003)
        else:
            for z in (c+.12,d-.12): lathe([(.011,-.06),(.011,.06)],(a+.003,s*(YW+.024),z),'z',STEEL,12); box(a,a-.05,s*(YW+.020),s*(YW+.028),z-.05,z+.05,PAINT,.003)
mir(side_)
use('body-gate'); box(X1+.03,X1-.012,-YI+.012,YI-.012,1.035,1.30,PAINT,.012,3); box(X1-.010,X1-.026,-.60,.60,1.07,1.135,PAINT,.008); box(X1-.010,X1-.026,-.60,.60,1.225,1.268,PAINT,.008); box(X1-.010,X1-.030,-.09,.09,1.15,1.215,BLACK,.012); box(X1-.028,X1-.042,-.055,.055,1.168,1.192,CHR,.006)
for q in(-1,1): lathe([(.014,-.05),(.014,.05)],(X1-.004,q*.52,1.034),'y',STEEL,14); box(X1-.012,X1-.022,q*.66,q*.685,1.10,1.36,BLACK,.004)
# ---- rear bumper
use('rear-m'); box(-5.69,-5.88,-1.02,1.02,.56,.655,BLACK,.014,3); box(-5.70,-5.87,-1.0,1.0,.654,.662,PLATE,.002)
for i in range(13):
    for j in range(2): y=-.90+.15*i; box(-5.735-.07*j-.016,-5.735-.07*j+.016,y-.045,y+.045,.6615,.6635,BLACK,0)
for q in(-1,1): box(-5.884,-5.876,q*.90-.05,q*.90+.05,.59,.63,TAIL,.004); use('rear-b'+('L' if q>0 else 'R')); box(-5.44,-5.70,q*.40-.02,q*.40+.02,.565,.70,FRAME,.006); box(-5.44,-5.50,q*.40-.02,q*.40+.02,.565,.80,FRAME,.006); use('rear-m')
use('rear-h'); box(-5.70,-5.93,-.055,.055,.46,.565,FRAME,.008); box(-5.905,-5.935,-.072,.072,.445,.58,FRAME,.006); box(-5.62,-5.72,-.44,.44,.48,.56,FRAME,.008)
# ---- ladder rack
P6=[(x,s) for x in (X0-.10,-3.95,X1+.12) for s in (-1,1)]
for i,(x,s) in enumerate(P6): use(f'rack-p{i}'); box(x-.03,x+.03,s*.94,s*1.0,1.655,2.42,BLACK,.010); box(x-.06,x+.06,s*.91,s*1.03,1.655,1.667,BLACK,.004); [bolt(x+a,s*.97+b,1.667,'z',.009,CHR) for a in(-.045,.045) for b in(-.045,.045)]
for s in(-1,1): use('rack-r'+('L' if s>0 else 'R')); box(-.55,X1+.02,s*.96,s*1.02,2.40,2.46,BLACK,.012)
for i,x in enumerate((-.60,-1.4,-2.40,-3.17,-3.95,-4.75,X1+.10)): use(f'rack-c{i}'); box(x-.025,x+.025,-.965,.965,2.412,2.448,BLACK,.010)
# ---- lamps
k=0
for x in (X0-.12,X1+.16):
    for s in(-1,1): use(f'light-{k}'); k+=1; box(x-.05,x+.05,s*1.01,s*1.09,2.22,2.33,BLACK,.02); box(x-.04,x+.04,s*1.088,s*1.096,2.235,2.315,LEDS,.004); box(x-.012,x+.012,s*.995,s*1.03,2.26,2.29,STEEL,.003)
use('light-b'); lathe([(0,0),(.075,0),(.075,.03),(.066,.10),(.03,.12),(0,.12)],(X0-.05,0,2.450),'z',AMB,32); box(X0-.13,X0+.03,-.09,.09,2.442,2.452,BLACK,.004)
