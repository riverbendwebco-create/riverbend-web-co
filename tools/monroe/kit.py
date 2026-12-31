# Hardware shared by the four bodies (runs inside truck.py after cab.py): latches, hinges, lamps, bins, weld beads, stamped doors.
def ypl(y): return lambda a,b:np.stack([np.asarray(a,float),np.full(len(a),y),np.asarray(b,float)],1)
def xpl(x): return lambda a,b:np.stack([np.full(len(a),x),np.asarray(a,float),np.asarray(b,float)],1)
def rr(a,b,c,d,r=.02,st=.05): a,b=sorted((a,b)); c,d=sorted((c,d)); return rnd([(a,c),(b,c),(b,d),(a,d)],r,5,st)
def sheet(s,y,out,m,holes=(),**k): panel(ypl(y),out,m,holes,sg=-s,**k)
def paddle(x,y,z,s,w=.092,h=.128):
    """flush paddle latch: a pressed stainless dish, the paddle that lifts out of it, a keyhole"""
    q=rr(x-w/2,x+w/2,z-h/2,z+h/2,.012,.03); f=lambda a,b:np.stack([a,y-s*.0135*sm(.0,.016,near(ccw(q),np.stack([a,b],1)))+s*.0022,b],1)
    panel(f,q,CHR,sg=-s,step=.008,edge=.0015,flange=.004); box(x-w*.31,x+w*.31,y-s*.012,y+s*.0015,z-h*.30,z+h*.16,CHR,.0045,4); box(x-w*.31,x+w*.31,y-s*.004,y+s*.006,z-h*.32,z-h*.24,CHR,.003,3); lathe([(.0085,-s*.010),(.0085,-s*.002),(.006,0),(0,0)],(x,y-s*.002,z+h*.32),'y',STEEL,18); box(x-.0012,x+.0012,y-s*.003,y+s*.0004,z+h*.32-.005,z+h*.32+.005,SEAL,0)
def piano(x,y,z0,z1,s,m=None,ax='z'):
    """continuous hinge: knuckles on a pin, a leaf with screws"""
    n=max(4,int(abs(z1-z0)/.055)); L=(z1-z0)/n
    for i in range(n):
        a=z0+L*i; c=(x,y,a) if ax=='z' else (a,y,x); lathe([(0,.0012),(.0062,.0012),(.0062,L-.0012),(0,L-.0012)],c,ax,m or STEEL,10)
def oval(x,y,z,w,h,m,n=(-1,0,0),d=.016):
    """rubber grommet with a domed, ribbed lens"""
    R_=Vector(n).to_track_quat('Z','Y'); e=lambda a,b,k:[Vector((math.copysign(abs(math.cos(q))**(2/k)*a,math.cos(q)),math.copysign(abs(math.sin(q))**(2/k)*b,math.sin(q)),0)) for q in np.arange(40)*2*pi/40]
    def ring_(a,b,zz,k=2.6): return [Vector((x,y,z))+R_@(p+Vector((0,0,zz))) for p in e(a,b,k)]
    loft_([ring_(w/2+.011,h/2+.011,0),ring_(w/2+.011,h/2+.011,.006),ring_(w/2+.004,h/2+.004,.009),ring_(w/2,h/2,.005)],SEAL,40); loft_([ring_(w/2-.001,h/2-.001,.002),ring_(w/2-.001,h/2-.001,d*.6),ring_(w/2-.006,h/2-.006,d*.92),ring_(w/2*.6,h/2*.6,d*1.08),ring_(w/2*.15,h/2*.15,d*1.12)],m,60)
def marker(x,y,z,s,m): box(x-.040,x+.040,y,y+s*.006,z-.017,z+.017,SEAL,.003,2); box(x-.034,x+.034,y+s*.004,y+s*.016,z-.012,z+.012,m,.006,4)
def bead(a,b,r=.005,m=None):
    """a run of weld"""
    a,b=np.array(a,float),np.array(b,float); n=max(3,int(np.linalg.norm(b-a)/.011)); d=(b-a)/n; tube([tuple(a+d*i+np.array([0,0,(.0007 if i%2 else -.0007)])) for i in range(0,n+1,max(1,n//24))],r,m or STEEL,6,3)
def bin_(x,y,z,w,d,h,m): # open parts bin
    box(x-w/2,x+w/2,y-d/2,y+d/2,z,z+.004,m,0)
    for a,b,c,e in ((x-w/2,x-w/2+.004,y-d/2,y+d/2),(x+w/2-.004,x+w/2,y-d/2,y+d/2),(x-w/2,x+w/2,y-d/2,y-d/2+.004),(x-w/2,x+w/2,y+d/2-.004,y+d/2)): box(a,b,c,e,z,z+h,m,.0015,1)
def tails(x,z,w):
    for s in(-1,1):
        box(x-.002,x-.036,s*(w-.335),s*(w-.085),z-.052,z+.052,BLACK,.010,3)
        for k,m in ((.272,TAIL),(.210,TAIL),(.148,LENS)): lathe([(.0285,-.036),(.0285,-.040),(.026,-.041)],(x,s*(w-k),z),'x',SEAL,28); lathe([(.0262,-.037),(.0255,-.045),(.018,-.049),(0,-.050)],(x,s*(w-k),z),'x',m,28,60)
        lathe([(.024,-.0365),(.012,-.040),(0,-.041)],(x,s*(w-.148),z),'x',CHR,24,60)
def mud(x):
    for s in(-1,1): box(x,x-.010,s*.62,s*1.13,.19,.80,RUB,.004); box(x+.006,x-.016,s*.62,s*1.13,.785,.825,STEEL,.003); [hexnut((x-.016,s*(.68+.13*i),.805),'x',.007,.007,STEEL,True,-1) for i in range(4)]
def subframe(n='sub'):
    use(n)
    for s in(-1,1):
        box(-2.30,-5.70,s*.36,s*.46,.849,.857,BODYB,.002); box(-2.30,-5.70,s*.36,s*.46,.957,.965,BODYB,.002); box(-2.30,-5.70,s*.368,s*.376,.85,.964,BODYB,.002) 
        for x in (-2.62,-3.42,-4.96,-5.44):
            box(x-.085,x+.085,s*.464,s*.474,.66,.955,FRAME,.005)
            for a in (-.055,.055):
                for z in (.70,.79,.92): hexnut((x+a,s*.474,z),'y',.011,.011,STEEL,True,s)
    for i in range(9): x=-2.41-.40*i; box(x-.030,x+.030,-.98,.98,.977,.985,BODYB,.002); box(x+.022,x+.030,-.98,.98,.930,.984,BODYB,.002); box(x-.030,x-.022,-.98,.98,.930,.984,BODYB,.002) 
