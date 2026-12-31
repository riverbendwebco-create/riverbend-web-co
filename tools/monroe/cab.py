# Wheels, frame and cab for truck.py (runs inside it). Meters, x forward, y left, z up.
# The sheet metal is not lofted from boxes: one master surface wraps the nose, fenders, doors and cab corner, and every panel is an outline cut from it,
# with a rolled edge, a return flange, a true gap and exact normals. Proportions follow photographs of ordinary one ton cab-chassis trucks. No maker's design is copied.
import numpy as np
from mathutils.geometry import delaunay_2d_cdt
SEAL=M('seal',(.010,.010,.011),.62); INTER=M('inter',(.045,.046,.05),.80,0,0,.3,200); RIM=M('rim',(.60,.615,.63),.30,.75,.25); LENS=M('lens',(.9,.93,.95),.03,0,0,0,30,None,0,.18); LENS.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.15; GLASS.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.55
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def spline(P):
    X=np.array([p[0] for p in P],float); Y=np.array([p[1] for p in P],float); n=len(X); h=np.diff(X); d=np.diff(Y)/h; m=np.zeros(n); m[0],m[-1]=d[0],d[-1]
    for i in range(1,n-1): m[i]=0 if d[i-1]*d[i]<=0 else (h[i-1]+h[i])*3/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i])
    def f(x):
        x=np.asarray(x,float); i=np.clip(np.searchsorted(X,x)-1,0,n-2); t=np.clip((x-X[i])/h[i],-.5,1.5); return (1+2*t)*(1-t)**2*Y[i]+t*(1-t)**2*h[i]*m[i]+t*t*(3-2*t)*Y[i+1]+t*t*(t-1)*h[i]*m[i+1]
    return f
def rnd(P,r=.03,k=5,step=.04):
    """rounded, evenly divided outline.  a point may carry its own radius"""
    n=len(P); o=[]; Q=[np.array(p[:2],float) for p in P]
    for i in range(n):
        a,b,c=Q[i-1],Q[i],Q[(i+1)%n]; R_=P[i][2] if len(P[i])>2 else r; la,lc=np.linalg.norm(a-b),np.linalg.norm(c-b); q=min(R_,la*.48,lc*.48)
        if q<.002: o.append(b); continue
        p0,p1=b+(a-b)/la*q,b+(c-b)/lc*q
        for j in range(k+1): t=j/k; o.append((1-t)**2*p0+2*t*(1-t)*b+t*t*p1)
    return refine(o,step)
def refine(o,step):
    z=[]
    for i in range(len(o)):
        a,b=np.array(o[i],float),np.array(o[(i+1)%len(o)],float); l=np.linalg.norm(b-a)
        if l<1e-5: continue
        for j in range(max(1,int(math.ceil(l/step)))): z.append(a+(b-a)*(j/max(1,int(math.ceil(l/step)))))
    return np.array(z)
def ccw(P): P=np.asarray(P,float); x,y=P[:,0],P[:,1]; return P if (x*np.roll(y,-1)-np.roll(x,-1)*y).sum()>0 else P[::-1]
def edgen(P):
    d=np.roll(P,-1,0)-P; d/=np.linalg.norm(d,axis=1)[:,None]+1e-12; n=np.stack([d[:,1],-d[:,0]],1); b=n+np.roll(n,1,0); l=np.linalg.norm(b,axis=1)[:,None]; b/=l+1e-9; k=np.clip((b*n).sum(1),.5,1)[:,None]; return b/k
def inside(P,q):
    x,y=q[:,0],q[:,1]; r=np.zeros(len(q),bool); a=P; b=np.roll(P,-1,0)
    for (x0,y0),(x1,y1) in zip(a,b):
        c=((y0>y)!=(y1>y)); 
        if c.any(): r^=c&(x<(x1-x0)*(y-y0)/((y1-y0) if y1!=y0 else 1e-12)+x0)
    return r
def near(P,q):
    a=P; b=np.roll(P,-1,0); d=np.full(len(q),9.)
    for p0,p1 in zip(a,b): v=p1-p0; t=np.clip(((q-p0)@v)/(v@v+1e-12),0,1); d=np.minimum(d,np.linalg.norm(q-(p0+t[:,None]*v),axis=1))
    return d
def raw_mesh(V,N,F_,m):
    """mesh with its own exact normals"""
    me=bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in V],[],[tuple(int(i) for i in f) for f in F_]); me.update(); L_=np.empty(len(me.loops),'i4'); me.loops.foreach_get('vertex_index',L_); N=np.asarray(N,float); N=N/(np.linalg.norm(N,axis=1)[:,None]+1e-12)
    o=bpy.data.objects.new('o',me); me.materials.append(m); S.collection.objects.link(o); o.parent=cur[0]; me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); at=me.attributes.new('custom_normal','FLOAT_VECTOR','CORNER'); at.data.foreach_set('vector',N[L_].astype('f4').ravel()); me.update(); me['exact']=1; return o
def field(F,sg=1.):
    e=1e-3
    def P(q): return F(q[:,0],q[:,1])
    def N(q): a=F(q[:,0]+e,q[:,1])-F(q[:,0]-e,q[:,1]); b=F(q[:,0],q[:,1]+e)-F(q[:,0],q[:,1]-e); n=np.cross(a,b)*sg; return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
    return P,N
def panel(F,out,m,holes=(),sg=1.,step=.05,edge=.004,flange=.016,back=None,sink=0.,drop=.003,flat=False):
    """a stamped panel: skin, rolled edge, return flange and (back) an inner skin"""
    P,N=field(F,sg); out=ccw(out); holes=[ccw(h) for h in holes]; V=[];NN=[];FF=[]
    def add(p,n): k=sum(len(x) for x in V); V.append(p); NN.append(n); return k
    loops=[(out,-1)]+[(h,1) for h in holes]; ins=[]
    for L_,d in loops: ins.append(L_+edgen(L_)*edge*d)
    lo,hi=ins[0].min(0),ins[0].max(0); gx,gy=[np.arange(lo[i]+step*.5,hi[i],step) for i in(0,1)]; g=np.stack(np.meshgrid(gx,gy),-1).reshape(-1,2) if len(gx) and len(gy) else np.zeros((0,2)); g=g+np.stack([((np.round((g[:,1]-lo[1])/step-.5).astype(int))%2)*step*.5,np.zeros(len(g))],1) if len(g) else g
    if len(g):
        k=inside(ins[0],g)&(near(ins[0],g)>step*.35)
        for h in ins[1:]: k&=~inside(h,g)&(near(h,g)>step*.35)
        g=g[k]
    pts=[];ed=[]
    for L_ in ins: b=len(pts); pts+=[Vector(p) for p in L_]; ed+=[(b+i,b+(i+1)%len(L_)) for i in range(len(L_))]
    pts+=[Vector(p) for p in g]; vv,_,tf,*_=delaunay_2d_cdt(pts,ed,[],0,1e-6); q=np.array([tuple(p) for p in vv]); tf=np.array([f for f in tf if len(f)==3]); c=q[tf].mean(1); k=inside(ins[0],c)
    for h in ins[1:]: k&=~inside(h,c)
    tf=tf[k]; a,b_,c_=q[tf[:,0]],q[tf[:,1]],q[tf[:,2]]; ar=(b_[:,0]-a[:,0])*(c_[:,1]-a[:,1])-(b_[:,1]-a[:,1])*(c_[:,0]-a[:,0]); tf=tf[np.abs(ar)>1e-10]; ar=ar[np.abs(ar)>1e-10]; tf=np.where((ar>0)[:,None],tf,tf[:,::-1])
    if sg<0: tf=tf[:,::-1]
    n=N(q); p=P(q)-n*sink; k0=add(p,n); FF+=[tuple(f+k0) for f in tf]
    for (L_,d),I_ in zip(loops,ins):
        pi_,ni=P(I_)-N(I_)*sink,N(I_); po,no=P(L_)-N(L_)*sink,N(L_); E_=(po-pi_); E_-=(E_*ni).sum(1)[:,None]*ni; E_/=np.linalg.norm(E_,axis=1)[:,None]+1e-12; a0=add(pi_,ni); a1=add(po-no*drop,ni*.6+E_*.8); a2=add(po-no*(drop+.002),E_); a3=add(po-no*flange,E_); z=len(L_)
        for A_,B_ in ((a0,a1),(a1,a2),(a2,a3)):
            for i in range(z):
                j=(i+1)%z; f=(A_+i,B_+i,B_+j,A_+j); FF.append(f if (d*sg<0) else f[::-1])
    if back is None: raw_mesh(np.concatenate(V),np.concatenate(NN),FF,m)
    else:
        raw_mesh(np.concatenate(V),np.concatenate(NN),FF,m); raw_mesh(p-n*(flange-.002),-n,[f[::-1] for f in tf],back)
def strip(A_,C_,B_,m,k=7,sg=1.,closed=False):
    """a rounded corner between two edges (quadratic curve through the control edge)"""
    A_,C_,B_=[np.asarray(q,float) for q in(A_,C_,B_)]; n=len(A_); T=np.linspace(0,1,k+1); V=np.stack([(1-t)**2*A_+2*t*(1-t)*C_+t*t*B_ for t in T]); D=np.stack([2*(1-t)*(C_-A_)+2*t*(B_-C_) for t in T]); G_=np.gradient(V,axis=1); N_=np.cross(D,G_)*sg; f=[]
    for i in range(k):
        for j in range(n-1): q=(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1); f.append(q if sg>0 else q[::-1])
    return raw_mesh(V.reshape(-1,3),N_.reshape(-1,3),f,m)
def rbox(c,s,m,r=.04,seg=5,rot=None): return box(c[0]-s[0]/2,c[0]+s[0]/2,c[1]-s[1]/2,c[1]+s[1]/2,c[2]-s[2]/2,c[2]+s[2]/2,m,r,seg,rot)
def plane(o,u,v): o,u,v=[np.array(q,float) for q in(o,u,v)]; return lambda a,b:o+np.asarray(a)[:,None]*u+np.asarray(b)[:,None]*v
def circ(x,y,r,n=20): a=np.arange(n)*2*pi/n; return np.stack([x+r*np.cos(a),y+r*np.sin(a)],1)
def hexnut(c,ax,r,h,m,fl=True,s=1):
    """flanged nut with a rounded top"""
    if fl: lathe([(0,0),(r*1.32,0),(r*1.32,s*h*.12),(r*1.0,s*h*.24),(0,s*h*.24)],c,ax,m,18,35)
    lathe([(r*1.0,s*h*.2),(r*1.0,s*h*.82),(r*.80,s*h),(r*.42,s*h),(r*.40,s*h*1.18),(0,s*h*1.18)],c,ax,m,6,25)
# ---------- wheels: 19.5 inch steel discs, ten studs, radial tires that sit flat on the floor
WR=.44; FX,RX=.215,-4.30
def tirep(w): return [(.250,-.080),(.262,-.098),(.272,-.104),(.284,-.107),(.300,-.1125),(.325,-.1185),(.350,-.1205),(.375,-.1185),(.396,-.1135),(.410,-.1085),(.4185,-.1035),(.425,-.0965),(.4275,-.088)]
def wheel(x,y,s,dual=False,front=False):
    """s=+1: outside faces +y"""
    def flat(o,yc):
        # the contact patch: the last few millimeters of rubber are pressed flat and the wall above bulges a little
        for v in o.data.vertices:
            z=v.co.z
            if z<-WR+.0055: v.co.z=-WR+.0055
            r=math.hypot(v.co.x,v.co.z); a=math.atan2(v.co.x,-v.co.z)
            if abs(a)<.55 and .29<r<.425: v.co.y+=(1 if v.co.y>0 else -1)*.0045*math.cos(a/.55*pi/2)**2*math.sin((r-.29)/.135*pi)
    def tire(yc,outer):
        P=tirep(1); Q=P+[(.4290,-.060),(.4300,0),(.4290,.060)]+[(r,-h) for r,h in P[::-1]]; o=lathe(Q,(x,yc,WR),'y',RUB,96,60)
        if o.data.vertices: flat(o,yc)
        # tread: four ribs of blocks with angled grooves and open shoulders
        n=52; v=[];f=[]
        for row,(a,b,off,ln,sk) in enumerate(((-.1045,-.066,0,.80,.010),(-.058,-.032,.5,.86,.016),(-.024,.024,.25,.90,.020),(.032,.058,.0,.86,.016),(.066,.1045,.5,.80,.010))):
            for i in range(n):
                t0=2*pi*(i+off)/n; t1=t0+2*pi*ln/n; k=len(v); c_=.0022
                for r,ins in ((.4265,0),(WR-.0024,0),(WR,c_)):
                    for t,q in ((t0,1),(t1,-1)):
                        for yy,qq in ((a,1),(b,-1)):
                            rr_=r-(.0085*(abs(yy)-.066)/.0385 if abs(yy)>.07 else 0) if r>.43 else r-(.006 if abs(yy)>.07 else 0); y1=yy+qq*ins; T=t+q*ins/WR+sk*(y1-(a+b)/2)/(b-a)*2*(1 if row!=2 else 0); v.append((rr_*math.cos(T),y1,rr_*math.sin(T)))
                for h in (0,4): f+=[(k+h+4,k+h+5,k+h+1,k+h),(k+h+6,k+h+2,k+h+3,k+h+7),(k+h+4,k+h,k+h+2,k+h+6),(k+h+5,k+h+7,k+h+3,k+h+1)]
                f.append((k+8,k+10,k+11,k+9))
        for i in range(1,len(v)//12): pass
        me=mesh(v,f); o=put(me,RUB,False); o.location=(x,yc,WR); flat(o,yc)
    tire(y,True)
    if dual: tire(y-s*.300,False)
    # rim: a rolled drop center band with a safety hump and a rounded lip
    band=[(.262,-.108),(.268,-.112),(.272,-.108),(.270,-.098),(.254,-.092),(.250,-.070),(.244,-.055),(.226,-.030),(.226,.030),(.244,.055),(.250,.070),(.254,.092),(.270,.098),(.272,.108),(.268,.112),(.262,.108),(.247,.090),(.243,.068),(.236,.052),(.219,.030),(.219,-.030),(.236,-.052),(.243,-.068),(.247,-.090),(.262,-.108)]
    for yc in ([y,y-s*.300] if dual else [y]): lathe([(r,h*s) for r,h in band],(x,yc,WR),'y',RIM,96,50)
    # disc, pressed with eight hand holes. In front it bows out, in back it sits deep in the wheel
    c0=y+s*(.052 if front else -.052); pf=[(.224,-.030),(.214,-.010),(.202,.004),(.186,.010),(.168,.008),(.152,.012),(.142,.024),(.134,.030),(.090,.031),(.084,.031)] if front else [(.224,.030),(.214,.010),(.202,-.004),(.186,-.010),(.168,-.010),(.152,-.012),(.142,-.018),(.134,-.020),(.090,-.020),(.084,-.020)]
    R0=[p[0] for p in pf][::-1]; H0=[p[1] for p in pf][::-1]; hf=spline(list(zip(R0,H0)))
    def disc(u,w): r=np.hypot(u,w); return np.stack([x+u,c0+s*hf(r),WR+w],1)
    holes=[circ(.1865*math.cos(2*pi*(i+.5)/8),.1865*math.sin(2*pi*(i+.5)/8),.0225,16) for i in range(8)]+[circ(0,0,.0855,48)]
    panel(disc,circ(0,0,.2235,96),RIM,holes,sg=-s,step=.013,edge=.0035,flange=.010,back=RIM,drop=.0025)
    yf=c0+s*(.031 if front else -.020)
    # hub, studs, nuts, brake drum behind the holes, valve
    if front: lathe([(.083,-s*.02),(.083,s*.030),(.079,s*.040),(.060,s*.046),(.056,s*.070),(.050,s*.078),(0,s*.080)],(x,yf,WR),'y',STEEL,48,35)
    else:
        lathe([(.083,-s*.02),(.083,s*.055),(.090,s*.058),(.090,s*.070),(.066,s*.078),(.060,s*.110),(.052,s*.118),(0,s*.120)],(x,yf,WR),'y',GREY,48,35)
        for i in range(8): a=2*pi*i/8; hexnut((x+.076*math.cos(a),yf+s*.070,WR+.076*math.sin(a)),'y',.0072,.008,STEEL,False,s)
    for i in range(10): a=2*pi*(i+.5)/10; hexnut((x+.1125*math.cos(a),yf,WR+.1125*math.sin(a)),'y',.0128,.024,CHR,True,s)
    lathe([(.212,-s*.115),(.212,-s*.030),(.198,-s*.022),(.0,-s*.022)],(x,c0,WR),'y',GREY,56,35)
    a=math.radians(200); q=np.array([x+.205*math.cos(a),c0+s*.002,WR+.205*math.sin(a)]); rod(q,q+np.array([-.012*math.cos(a),s*.045,-.012*math.sin(a)]),.0045,CHR,8); rod(q+np.array([-.012*math.cos(a),s*.043,-.012*math.sin(a)]),q+np.array([-.015*math.cos(a),s*.056,-.015*math.sin(a)]),.0058,BLACK,8)
    for i in range(3): a=math.radians(70+i*4); rbox((x+.258*math.cos(a),y+s*.106,WR+.258*math.sin(a)),(.012,.012,.010),STEEL,.003,2,(0,-a,0))
use('wf'); wheel(FX,.905,1,front=True); use('wfr'); wheel(FX,-.905,-1,front=True); use('wr'); wheel(RX,.985,1,True); use('wrr'); wheel(RX,-.985,-1,True)
# ---------- frame: channel rails with their real rows of holes and bolts, pierced cross members, leaf springs with clips, lines and wiring
use('chassis'); BK=-5.62
def rail(s):
    y=s*.43; X0_,X1_=.90,BK; web=plane((0,y,0),(1,0,0),(0,0,1)); hs=[]
    x=.55
    while x>BK+.08:
        if abs(x-FX)>.12 and abs(x-RX)>.12: hs+=[circ(x,.80,.009,8)]+([circ(x-.10,.665,.009,8)] if int(x*10)%2 else [])
        x-=.30
    panel(lambda a,b:np.stack([a,np.full(len(a),y),b],1),rnd([(X0_,.70),(X0_,.838),(X1_,.838),(X1_,.622),(.45,.622)],.004),FRAME,hs,sg=-s,step=.30,edge=.0015,flange=.0075,back=FRAME,drop=.001)
    for z0,z1 in ((.622,.6295),(.8305,.838)): box(.45 if z0<.7 else X0_,X1_,y,y-s*.076,z0,z1,FRAME,.0022,2)
    x=.40; k=0
    while x>BK+.1:
        if k%3!=1: hexnut((x,y,.80 if k%2 else .665),'y',.0095,.009,FRAME if k%4 else STEEL,True,s)
        x-=.163; k+=1
    for X,L in ((FX,.60),(RX,.72)):
        hz=.545 if X==FX else .555
        for i in range(4 if X==FX else 7):
            l=L*(1-(.20 if X==FX else .125)*i); v=[];f=[]; n=18
            for j in range(n+1):
                t=-1+2*j/n; xx=X+l*t; zz=hz-.0165*i+.105*(t*l/L)**2
                w_=.036*(1 if abs(t)<.95 or i==0 else .72)
                for yy in (-w_,w_):
                    for h in (0,.0135): v.append((xx,s*.53+yy,zz+h))
            for j in range(n): q=j*4; f+=[(q,q+4,q+5,q+1),(q+2,q+3,q+7,q+6),(q+1,q+5,q+7,q+3),(q,q+2,q+6,q+4)]
            f+=[(0,1,3,2),(4*n,4*n+2,4*n+3,4*n+1)]; o=put(mesh(v,f),GREY,False); w=o.modifiers.new('b','BEVEL'); w.width=.002; w.segments=1; w.limit_method='ANGLE'
        for t in (-.55,.55): xx=X+L*t; zz=hz+.105*t*t; tube([(xx,s*.53-.041,zz+.016),(xx,s*.53-.041,zz-.045),(xx,s*.53+.041,zz-.045),(xx,s*.53+.041,zz+.016)],.0045,STEEL,6,3)
        for q in(-1,1):
            e=X+q*L; lathe([(.017,-.040),(.030,-.040),(.030,.040),(.017,.040)],(e,s*.53,hz+.118),'y',GREY,20); hexnut((e,s*.572,hz+.118),'y',.011,.012,STEEL,True,s)
            if q<0: # shackle on the back end, hanger on the front
                for yy in (-.043,.043): prism([(e+.020,hz+.095),(e-.020,hz+.095),(e-.052,hz+.215),(e-.010,hz+.225)],s*.53+yy-.004,s*.53+yy+.004,FRAME,'y',.002)
            else:
                for yy in (-.046,.046): prism([(e-.040,hz+.085),(e+.040,hz+.085),(e+.075,.80),(e-.075,.80)],s*.53+yy-.004,s*.53+yy+.004,FRAME,'y',.002)
            box(e-.075-(0 if q>0 else .03),e+.055-(0 if q>0 else .03),s*.43,s*.585,.70 if q>0 else .755,.80,FRAME,.006)
        # axle seat, U bolts, shock absorber
        rbox((X,s*.53,hz-.118 if X==RX else hz-.075),(.17,.105,.022),STEEL,.006,2)
        for q in (-.055,.055):
            tube([(X+q,s*.53-.046,hz-.14),(X+q,s*.53-.046,hz+.010),(X+q,s*.53-.03,hz+.028),(X+q,s*.53+.03,hz+.028),(X+q,s*.53+.046,hz+.010),(X+q,s*.53+.046,hz-.14)],.0075,STEEL,8,4)
            for yy in (-.046,.046): hexnut((X+q,s*.53+yy,hz-(.13 if X==RX else .087)),'z',.0115,.013,STEEL,False,-1)
        a,b=np.array((X-.20,s*.635,.385)),np.array((X-.36,s*.505,.80)); lathe([(0,0),(.026,.004),(.030,.02),(.030,.22),(.026,.235),(0,.235)],tuple(a),'z',BLACK,24).rotation_euler=(Vector(b)-Vector(a)).to_track_quat('Z','Y').to_euler(); rod(a+(b-a)*.45,b,.009,CHR,12); rod(a+(b-a)*.62,b,.034,BLACK,20)
    # wiring harness and brake lines clipped to the rail
    tube([(.55,y-s*.03,.846),(-.6,y-s*.05,.850),(-1.7,y-s*.035,.847),(-2.9,y-s*.05,.850),(-4.1,y-s*.035,.848),(-5.5,y-s*.045,.846)],.0105,BLACK,8,12); tube([(.4,y-s*.012,.70),(-1.2,y-s*.012,.705),(-2.9,y-s*.012,.70),(RX+.35,y-s*.012,.71),(RX+.05,y-s*.10,.60),(RX,y-s*.16,.52)],.0045,STEEL,6,10)
    for i in range(12): rbox((.3-.5*i,y-s*.042,.852),(.018,.030,.026),BLACK,.004,2)
mir(rail)
def cross(x,h0=.655,h1=.805,n=5,t=1):
    """pressed cross member with round lightening holes, bolted through gussets"""
    hs=[circ(-.26+.52*i/(n-1),(h0+h1)/2,.040,24) for i in range(n)]
    panel(lambda a,b:np.stack([np.full(len(a),x),a,b],1),rnd([(-.42,h0),(.42,h0),(.42,h1),(-.42,h1)],.006),FRAME,hs,sg=1,step=.2,edge=.003,flange=.007,back=FRAME)
    for z in (h0,h1-.007): box(x-.055,x,-.42,.42,z,z+.007,FRAME,.002,2)
    for s in(-1,1):
        prism([(x+.05,s*.424),(x-.16,s*.424),(x-.16,s*.36),(x-.055,s*.30),(x+.0,s*.30),(x+.05,s*.36)],h1+.018,h1+.025,FRAME,'y',.001) if 0 else None
        me=mesh([(x+.06,s*.355,.839),(x-.12,s*.355,.839),(x-.12,s*.44,.839),(x+.06,s*.44,.839),(x+.06,s*.355,.846),(x-.12,s*.355,.846),(x-.12,s*.44,.846),(x+.06,s*.44,.846)],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]); o=put(me,FRAME,False); w=o.modifiers.new('b','BEVEL'); w.width=.0015; w.segments=1
        for dx in (.035,-.03,-.095): hexnut((x+dx,s*.395,.846),'z',.0085,.008,STEEL)
for x in (-.62,-1.55,-2.60,-3.50,-5.05): cross(x)
cross(BK+.012,n=4); box(.86,.70,-.43,.43,.66,.80,FRAME,.012)
lathe([(.046,-.43),(.046,.43)],(-4.62,0,.735),'y',FRAME,32)
for s in(-1,1): lathe([(.046,0),(.080,s*.004),(.080,s*.012),(0,s*.012)],(-4.62,s*.418,.735),'y',FRAME,28)
# exhaust: pipe, muffler, tail pipe with hangers
tube([(-.3,-.30,.72),(-.9,-.27,.58),(-1.6,-.24,.54),(-2.1,-.24,.54)],.038,STEEL,18,12); lathe([(.0,0),(.045,0),(.050,-.03),(.105,-.055),(.112,-.075),(.112,-.72),(.105,-.74),(.05,-.765),(.045,-.80),(0,-.80)],(-2.1,-.24,.54),'x',STEEL,40,30)
for dx in (-.10,-.70): lathe([(.112,-.005),(.1155,-.004),(.1155,.012),(.112,.013)],(-2.1+dx,-.24,.54),'x',STEEL,40)
tube([(-2.9,-.24,.54),(-3.35,-.25,.56),(-3.62,-.33,.60),(-3.80,-.62,.50),(-3.86,-1.0,.45)],.038,STEEL,18,12); lathe([(.040,0),(.044,.002),(.044,.07),(.040,.07)],(-3.865,-1.02,.446),'y',CHR,28)
for x,y_ in ((-1.7,-.24),(-3.2,-.25)): rod((x,y_,.60),(x-.02,y_-.03,.70),.005,STEEL,8); rbox((x-.02,y_-.03,.715),(.03,.025,.045),RUB,.008)
use('tank')
rbox((-2.87,.735,.600),(1.10,.42,.34),PLAST,.075,6)
for i in range(4): rbox((-2.50-.245*i,.735,.600),(.05,.432,.352),PLAST,.078,6)
for x in (-2.62,-3.12): rbox((x,.735,.600),(.045,.446,.366),STEEL,.080,6); rod((x,.50,.77),(x,.44,.82),.008,STEEL,8); hexnut((x,.735,.782),'z',.010,.010,STEEL)
lathe([(.060,0),(.060,.010),(.050,.014),(.046,.034),(0,.036)],(-2.87,.735,.770),'z',BLACK,28); tube([(-2.87,.70,.80),(-2.7,.62,.83),(-2.45,.50,.82),(-2.1,.46,.80)],.009,BLACK,8,10); tube([(-2.42,.80,.71),(-2.34,.90,.80),(-2.33,.96,.92)],.026,RUB,14,10)
for s in (0,1): box(-2.60-.5*s,-2.66-.5*s,.44,.55,.70,.80,FRAME,.006)
use('batt')
rbox((-2.62,-.735,.625),(.52,.36,.27),PLAST,.028,4); rbox((-2.62,-.735,.770),(.545,.385,.045),PLAST,.016,3)
for i in range(6): rbox((-2.42-.08*i,-.9165,.615),(.030,.010,.19),PLAST,.004,2)
for q in (-.18,.18): rbox((-2.62+q,-.93,.755),(.030,.014,.070),STEEL,.004,2)
box(-2.38,-2.86,-.44,-.90,.478,.492,FRAME,.003); tube([(-2.5,-.62,.79),(-2.4,-.52,.83),(-2.1,-.46,.80)],.011,RED,8,8); tube([(-2.74,-.62,.79),(-2.6,-.52,.84),(-2.2,-.44,.81)],.011,BLACK,8,8)
lathe([(0,0),(.05,-.004),(.082,-.022),(.092,-.05),(.092,-.45),(.082,-.478),(.05,-.496),(0,-.50)],(-3.02,-.70,.62),'x',GREY,40,40)
for x in (-3.14,-3.40): lathe([(.0925,-.012),(.0955,-.012),(.0955,.012),(.0925,.012)],(x,-.70,.62),'x',STEEL,40); rod((x,-.62,.68),(x,-.44,.76),.008,STEEL,8)
# ---------- engine, gearbox, cooling
use('engine')
rbox((.05,0,.86),(.86,.44,.34),GREY,.03,3); rbox((.05,0,.655),(.78,.36,.14),BLACK,.035,4)
for s in(-1,1):
    rbox((.05,s*.205,1.085),(.80,.20,.20),GREY,.025,3,(s*-.55,0,0)); o=rbox((.05,s*.262,1.175),(.78,.17,.085),BLACK,.030,5,(s*-.55,0,0))
    for i in range(5): hexnut((.36-.155*i,s*.262+s*.022,1.224),'z',.008,.007,STEEL)
    for i in range(4): tube([(.34-.19*i,s*.31,1.03),(.33-.19*i,s*.38,.99),(.28-.17*i,s*.40,.92),(.02-.06*i,s*.40,.86)],.021,STEEL,12,7)
    tube([(.34,s*.40,.88),(-.05,s*.405,.85),(-.35,s*.36,.80),(-.5,s*.30,.72)],.032,STEEL,14,8)
rbox((.06,0,1.215),(.62,.26,.12),PLAST,.045,5)
for i in range(4): rbox((.28-.15*i,0,1.262),(.10,.28,.055),PLAST,.024,4)
tube([(.36,0,1.23),(.50,.05,1.27),(.58,.22,1.25),(.56,.40,1.18)],.046,PLAST,20,8); rbox((.42,.48,1.10),(.26,.22,.26),PLAST,.03,4)
def pulley(y,z,r): lathe([(0,.0),(r*.35,0),(r*.4,-.012),(r*.85,-.012),(r*.9,0),(r,0),(r,-.035),(0,-.035)],(.535,y,z),'x',STEEL,36,30)
P_=[(0,.78,.085),(.17,1.02,.045),(-.19,1.03,.055),(.0,1.02,.060),(-.20,.84,.042)]
for y_,z_,r_ in P_: pulley(y_,z_,r_)
tube([(.522,.083,.79),(.522,.215,1.02),(.522,.15,1.062),(.522,0,1.082),(.522,-.18,1.086),(.522,-.247,1.03),(.522,-.243,.84),(.522,-.20,.80),(.522,-.06,.716),(.522,.05,.712),(.522,.083,.79)],.009,RUB,8,8)
rbox((.45,-.20,1.03),(.13,.13,.13),ALU,.03,4); rbox((.45,.20,1.02),(.12,.11,.11),ALU,.025,4)
# fan, shroud, radiator with fins, hoses, transmission
for i in range(9):
    a=2*pi*i/9; o=rbox((.600,.13*math.cos(a),.98+.13*math.sin(a)),(.010,.055,.20),PLAST,.004,2,(a-pi/2,0,0))
lathe([(0,.0),(.055,0),(.055,.05),(.03,.06),(0,.06)],(.575,0,.98),'x',BLACK,28); lathe([(.262,-.05),(.268,-.05),(.275,.03),(.275,.04),(.262,.04),(.256,.02)],(.63,0,.98),'x',PLAST,56)
panel(lambda a,b:np.stack([np.full(len(a),.672),a,b],1),rnd([(-.42,.72),(.42,.72),(.42,1.24),(-.42,1.24)],.02),PLAST,[circ(0,.98,.262,48)],sg=-1,step=.1,back=PLAST)
box(.70,.742,-.40,.40,.74,1.22,GREY,.004)
for i in range(46): box(.7425,.7455,-.39,.39,.748+.0101*i,.7515+.0101*i,ALU,0)
for s in(-1,1): rbox((.72,s*.415,.98),(.060,.045,.50),PLAST,.012,3)
tube([(.68,.30,1.18),(.58,.33,1.24),(.48,.26,1.26),(.44,.10,1.22)],.022,RUB,14,8); tube([(.68,-.30,.78),(.60,-.32,.72),(.50,-.22,.72),(.46,-.10,.78)],.022,RUB,14,8)
lathe([(.0,.0),(.235,0),(.235,-.03),(.20,-.12),(.165,-.24),(.155,-.60),(.135,-.66),(.10,-.74),(.055,-.80),(0,-.80)],(-.40,0,.82),'x',ALU,56,30); rbox((-.86,0,.665),(.44,.30,.10),STEEL,.03,4)
for i in range(7): lathe([(.156,-.0),(.166,-.004),(.166,-.012),(.156,-.016)],(-.68-.05*i,0,.82),'x',ALU,48)
for i in range(12): a=2*pi*i/12; hexnut((-.40-.01,.222*math.cos(a),.82+.222*math.sin(a)),'x',.008,.009,STEEL,False,-1)
# ---------- driveline and axles
use('drive')
rod((-1.22,0,.80),(-2.56,0,.735),.046,GREY,28); rod((-2.70,0,.730),(RX+.36,0,.505),.046,GREY,28)
for x,z in ((-1.22,.80),(-2.62,.733),(RX+.33,.50)):
    for a in (0,pi/2): rod((x,.052*math.cos(a),z+.052*math.sin(a)),(x,-.052*math.cos(a),z-.052*math.sin(a)),.013,STEEL,12)
    for q in(-1,1): lathe([(0,0),(.058,0),(.058,q*.018),(.03,q*.05),(0,q*.05)],(x+q*.028,0,z),'x',GREY,24)
rbox((-2.62,0,.79),(.05,.20,.05),FRAME,.01); 
lathe([(0,.02),(.040,.02),(.045,.05),(.065,.12),(.115,.17),(.165,.14),(.178,.06),(.180,-.02),(.172,-.08),(.150,-.125),(.110,-.152),(.0,-.165)],(RX,0,WR),'x',GREY,48,45)
for i in range(12): a=2*pi*i/12; hexnut((RX-.085,.170*math.cos(a),WR+.170*math.sin(a)),'x',.0085,.010,STEEL,True,-1)
lathe([(.048,-.74),(.056,-.70),(.056,-.36),(.070,-.20),(.095,-.12),(.095,.12),(.070,.20),(.056,.36),(.056,.70),(.048,.74)],(RX,0,WR),'y',GREY,36,45)
# front: a solid beam with a drop, knuckles, steering link
v=[]
prism([(-.68,.470),(-.50,.440),(-.40,.375),(.40,.375),(.50,.440),(.68,.470),(.68,.395),(.52,.365),(.42,.300),(-.42,.300),(-.52,.365),(-.68,.395)],FX-.045,FX+.045,GREY,'x',.010)
for s in(-1,1):
    rod((FX,s*.70,.36),(FX,s*.70,.52),.034,GREY,20); rbox((FX,s*.745,WR),(.12,.05,.18),GREY,.02,3); rod((FX-.17,s*.66,.40),(FX,s*.71,.40),.016,GREY,12)
    for X,yy in ((FX,.79),(RX,.80)): lathe([(.0,-.03*s),(.195,-.03*s),(.200,-.022*s),(.200,.030*s),(.0,.030*s)],(X,s*yy,WR),'y',GREY,56,35)
rod((FX-.17,-.66,.40),(FX-.17,.66,.40),.017,GREY,16); tube([(FX+.12,.36,.66),(FX+.02,.40,.58),(FX-.10,.55,.46),(FX-.16,.62,.42)],.015,GREY,12,6)
for s in(-1,1): tube([(RX+.06,s*.48,.50),(RX+.12,s*.58,.52),(RX+.10,s*.70,.50)],.006,RUB,8,6)
# ================= the cab
CF,CB=-.488,-2.05; ysec=spline([(.545,.090),(.57,.062),(.62,.036),(.70,.016),(.82,.006),(.98,.001),(1.12,.0),(1.235,.004),(1.285,.013),(1.33,.018),(1.40,.026),(1.46,.040),(1.505,.058)])
HW=1.0; NZ=5.0; X45,XN=.42,.935
def plan():
    y=HW*np.sin(np.linspace(0,pi/2,900))**.8; x=X45+(XN-X45)*(1-np.clip(y/HW,0,1)**NZ)**(1/NZ)*1.0; x=x-.020*(y/HW)**2; x[-1]=X45-.02
    p=np.stack([x,y],1); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return p,d
PP,PD=plan(); PL=PD[-1]; X45-=.02
def planp(a):
    """a: distance from the middle of the nose, around the corner and straight back. gives point and outward direction"""
    a=np.asarray(a,float); f=np.clip(a,0,PL); x=np.interp(f,PD,PP[:,0]); y=np.interp(f,PD,PP[:,1]); e=.012; x1,y1=np.interp(np.clip(f+e,0,PL),PD,PP[:,0]),np.interp(np.clip(f+e,0,PL),PD,PP[:,1]); x0,y0=np.interp(np.clip(f-e,0,PL),PD,PP[:,0]),np.interp(np.clip(f-e,0,PL),PD,PP[:,1]); dx,dy=x1-x0,y1-y0; l=np.hypot(dx,dy)+1e-9; nx,ny=dy/l,-dx/l; b=a>PL-.02; w=np.clip((a-(PL-.06))/.05,0,1); nx=nx*(1-w); ny=ny*(1-w)+w; l=np.hypot(nx,ny); return np.where(a>PL,X45-(a-PL),x),y,nx/l,ny/l
A_=lambda x:PL+(X45-x) # x on the straight side -> distance
def ztop(x): k=np.clip((np.asarray(x,float)+.45)/1.30,0,1); return 1.478-.150*k**1.55
RL=.125
def flare(x,v): r=np.hypot(x-FX,v-(WR+.012)); return .026*np.exp(-((r-.50)/.085)**2)*(v>.2)
def wrap(a,v,s=1):
    """nose and fenders. above the shoulder the section rolls over toward the hood"""
    x,y,nx,ny=planp(np.abs(a)); zt=ztop(x); v0=zt-RL; v=np.asarray(v,float); w=np.clip((v-v0)/(RL*1.55),0,1.15)*pi/2; b=np.minimum(v,v0); front=np.clip(ny*-1+1,0,1); lean=.030*np.clip((b-.95)/.40,0,1)**1.5*front; off=ysec(b)*(1-.55*front)+lean-flare(x,b)*(ny>.5)+.165*(1-np.cos(w)); z=np.where(v>v0,v0+RL*np.sin(w),v); ro=.165*(1-np.cos(w)); off=off-ro; e=.24; A0=np.abs(a); xa,ya,_,_=planp(np.maximum(A0-e,0)); xb,yb,_,_=planp(A0+e); tx,ty=xb-xa,yb-ya; ty=np.where(A0<e,yb+ya*np.where(A0<e,1,0)*0+planp(np.maximum(e-A0,0))[1],ty); tx=np.where(A0<e,xb-planp(np.maximum(e-A0,0))[0],tx); tl=np.hypot(tx,ty)+1e-9; mx,my=ty/tl,-tx/tl; return np.stack([x-nx*off-mx*ro,(y-ny*off-my*ro)*np.sign(np.where(a==0,1,a))*s,z],1)
VT=lambda x:ztop(x)-RL+RL*1.55
# cab side: straight belt to roof rail, then the roll into the roof
gsec=spline([(1.505,.058),(1.56,.074),(1.70,.112),(1.85,.156),(1.98,.200),(2.02,.217)])
def sect(v):
    v=np.asarray(v,float); w=np.clip((v-2.02)/.17,0,1)*1.42; y=np.where(v<1.505,HW-ysec(np.minimum(v,1.505)),HW-gsec(np.clip(v,1.505,2.02))); r=.10; y=np.where(v>2.02,HW-.217-.034*np.sin(w)*.0-r*(1-np.cos(w))*1.02-.022*np.sin(w),y); z=np.where(v>2.02,2.02+r*np.sin(w)*.92,v); return y,z
def cside(s): return lambda x,v:(lambda q:np.stack([np.asarray(x,float),s*q[0],q[1]],1))(sect(v))
VR=2.19; ye,ze=[float(q[0]) for q in sect([VR])]
def roof(x,y): x=np.asarray(x,float); return np.stack([x,y,ze+.040*(1-(np.abs(y)/ye)**2.2)-.052*np.clip((x+1.52)/.33,0,2)**2.3-.012*np.clip((-1.85-x)/.2,0,2)**2+.006*sm(.50,.44,np.abs(y))*sm(-1.45,-1.55,x)*sm(-2.0,-1.93,x)],1)
def ws(y,t):
    """windshield: raked, and bowed around to the pillars"""
    y=np.asarray(y,float); t=np.asarray(t,float); q=np.abs(y)/.86; return np.stack([-.470-.690*t-.030*t*(1-t)*-1.6-.165*q**2.5,y,1.492+.585*t+.028*t*(1-t)*4*.4-.012*q**2],1)
we=lambda t:.850-.135*np.asarray(t,float) # half width of the glass
use('cab')
Al=lambda z:-.720-(z-1.50)/.56*.655   # side view line of the pillar
# door and its frame
def door(s):
    F=cside(s); D=[(CF-.007,.665,.03),(-1.780,.665,.07),(-1.780,1.50,.02),(-1.800,2.030,.075),(Al(2.03)-.085,2.030,.05),(Al(1.53)-.085,1.535,.03),(CF-.030,1.492,.03),(CF-.007,1.462,.02)]; out=rnd(D,.03); W_=rnd([(Al(1.555)-.150,1.556,.03),(-1.722,1.556,.03),(-1.738,1.972,.05),(Al(1.972)-.138,1.972,.04)],.03)
    cup=rnd([(-1.55,1.30),(-1.70,1.30),(-1.70,1.375),(-1.55,1.375)],.022)
    panel(F,out,PAINT,[W_,cup],sg=-s,step=.045,flange=.030,back=INTER)
    q=ccw(W_); e=edgen(q); panel(F,q+e*.004,SEAL,[q-e*.013],sg=-s,step=.04,edge=.002,flange=.010,sink=.006,drop=.001); panel(F,q+e*.0,GLASS,sg=-s,step=.05,edge=.002,flange=.0045,sink=.0115,drop=.001)
    # belt molding, divider, handle, lock
    P,N=field(F,-s); b=np.array([(x,1.549) for x in np.linspace(Al(1.55)-.10,-1.735,16)]); tube(list(P(b)+N(b)*.003),.0065,SEAL,8,2)
    panel(F,cup+0,SEAL,sg=-s,step=.03,edge=.004,flange=.004,sink=.020); y=float(sect([1.34])[0][0]); rbox((-1.625,s*(y+.012),1.350),(.205,.020,.034),PAINT,.0095,4); rbox((-1.625,s*(y+.004),1.350),(.198,.026,.022),SEAL,.006,2); lathe([(.010,0),(.010,s*.004),(0,s*.005)],(-1.745,s*(y+.001),1.352),'y',CHR,18)
mir(door)
# body side around the door opening: rocker, rear corner post, roof rail, windshield pillar
def cabside(s):
    F=cside(s); g=.0075; out=[(CF-.002,.556,.012),(CB,.556,.004),(CB,VR,.0),(Al(2.05)-.045,VR,.0),(Al(2.02)+.004,2.045,.03),(Al(1.50),1.500,.01),(Al(1.50)-.060,1.500,.01),(Al(1.53)-.085+g*1.3,1.535+g*.2,.02),(Al(2.03)-.085+g*.5,2.030+g,.055),(-1.800-g,2.030+g,.08),(-1.780-g,1.50,.02),(-1.780-g,.665-g,.075),(CF-.002,.665-g,.004)]
    panel(F,rnd(out,.02,step=.03),PAINT,sg=-s,step=.045,edge=.003,flange=.014)
    # dark door jamb behind the gap
    J=rnd([(CF-.03,.64),(-1.83,.64),(-1.85,2.045),(Al(2.045)-.02,2.045),(Al(1.53)-.02,1.52),(CF-.03,1.47)],.05); K=ccw(J); panel(F,K,SEAL,[K-edgen(K)*.075],sg=-s,step=.06,flange=.02,sink=.022,back=INTER)
    # pillar face between the side and the glass
    # one continuous face: up the pillar, around the corner, tapering out along the front of the roof
    t=np.linspace(-.02,.90,24); B1=ws(s*we(t),t); z=B1[:,2]; A1=F(np.array([Al(q) for q in z]),z); A1[:,2]=z; v0=float(z[-1])
    v=np.linspace(v0,VR,13)[1:]; xa=np.array([Al(min(q,2.02))-(.060*sm(2.02,2.10,q)) for q in v]); A2=F(xa,v); x3=np.linspace(xa[-1],-1.262,10)[1:]; A3=roof(x3,np.full(9,s*(ye-.002))); n=21; u=np.linspace(0,1,n+1)[1:]; tt=.90+.102*np.clip(u/.62,0,1)**.8; tt=.90+.100*sm(-.55,.72,u)/1.0*1.0-.100*float(sm(-.55,.72,0))*(1-sm(0,.72,u)); yy_=we(tt)-(we(1.)-.655)*sm(.35,1.0,u); B2=ws(s*yy_,tt)
    A0=np.concatenate([A1,A2,A3]); B0=np.concatenate([B1,B2]); k_=np.r_[np.zeros(24),sm(.0,.75,u)][:,None]; C0=np.stack([B0[:,0]+.004,A0[:,1]*.985,B0[:,2]+.004],1)*(1-k_)+np.stack([B0[:,0]+.002,B0[:,1],A0[:,2]+.003],1)*k_
    strip(A0,C0,B0+np.array([0,s*.002,.004]),PAINT,10,s)
mir(cabside)
# roof skin with drip channels, back corners and back panel
yy=np.linspace(-ye+.004,ye-.004,41); fr=np.stack([-1.168-.165*(np.abs(yy)/.86)**2.5,yy],1); ol=np.concatenate([fr,[[CB,ye-.004]],[[CB,-ye+.004]]]); panel(roof,refine(ol,.05),PAINT,sg=1,step=.05,edge=.003,flange=.012,back=None)
box(-1.40,-2.02,-ye+.03,ye-.03,2.055,2.063,INTER,.0) # headliner
vs=np.r_[np.linspace(.556,1.50,24),np.linspace(1.53,2.02,14),np.linspace(2.035,VR,10)]; y1,z1=sect(vs); yr=np.linspace(ye-.004,-ye+.004,24)[1:-1]; rz=roof(np.full(len(yr),CB),yr)[:,2]; sec=np.concatenate([np.stack([y1,z1],1),np.stack([yr,rz],1),np.stack([-y1,z1],1)[::-1]]); d=np.gradient(sec,axis=0); nn=np.stack([d[:,1],-d[:,0]],1); nn/=np.linalg.norm(nn,axis=1)[:,None]; bk=sec-nn*.070
X3=lambda x,q:np.stack([np.full(len(q),x),q[:,0],q[:,1]],1); XB=-2.122; strip(X3(CB,sec),X3(XB,sec),X3(XB,bk),PAINT,8,1)
def backw(y,z): y=np.asarray(y,float); q=np.clip((np.cos(y*2*pi/.235)*1.25+1)/2,0,1); r=q*q*(3-2*q); return np.stack([XB+.013*r*sm(.80,.74,np.abs(y))*sm(.74,.80,z)*sm(1.46,1.40,z)-.0*z,y,z],1)
bw=rnd([(-.62,1.585),(.62,1.585),(.585,1.945),(-.585,1.945)],.05); o_=ccw(refine(bk,.04)); panel(backw,o_,PAINT,[bw],sg=-1,step=.0196,edge=.001,flange=.012,back=INTER)
q=ccw(bw); e=edgen(q); panel(backw,q+e*.012,SEAL,[q-e*.016],sg=-1,step=.05,edge=.003,flange=.012,sink=-.004); panel(backw,q,GLASS,sg=-1,step=.1,edge=.002,flange=.004,sink=.003)
for s in(-1,1): rbox((-.590,s*.868,1.438),(.25,.115,.070),SEAL,.024,4)
# windshield, black border, roof gap, cowl, wipers
t=np.linspace(0,1,14); L_=np.concatenate([np.stack([-we(t),t],1),np.stack([np.linspace(-we(1),we(1),22),np.ones(22)],1)[1:-1],np.stack([we(t[::-1]),t[::-1]],1),np.stack([np.linspace(we(0),-we(0),22),np.zeros(22)],1)[1:-1]]); wf=lambda y,t:ws(y,t); q=ccw(L_)
def scaled(q,a,b): r=q.copy(); r[:,0]*=1-a; r[:,1]=.5+(q[:,1]-.5)*(1-b); return r
panel(wf,q,GLASS,sg=1,step=.055,edge=.002,flange=.005,sink=.0,drop=.001); panel(wf,scaled(q,-.012,-.030),SEAL,[scaled(q,.050,.075)],sg=1,step=.06,edge=.002,flange=.004,sink=.0065)
rbox((-1.03,0,2.012),(.10,.34,.05),PLAST,.02,4,(0,math.radians(41),0)); rbox((-1.085,0,1.945),(.03,.26,.075),PLAST,.014,4)
cw=np.concatenate([np.stack([-.462-.165*(np.abs(yy)/.86)**2.5*1.0,yy*1.18],1),np.stack([np.full(30,-.415),np.linspace(.80,-.80,30)],1)]); panel(lambda x,y:np.stack([x,y,1.478-.02*(np.abs(y)/.8)**2+(-.415-x)*.12],1),ccw(cw),PLAST,sg=1,step=.05,edge=.003,flange=.02)
for i in range(24): y_=-.62+.054*i; rbox((-.435,y_,1.486),(.030,.030,.006),SEAL,.002,2)
for s,y0 in ((1,.62),(1,-.02)):
    p0=np.array([-.455,y0,1.500]); a=ws(np.array([y0-.10]),np.array([.055]))[0]+(.012,0,.018); b=ws(np.array([y0-.58]),np.array([.085]))[0]+(.012,0,.018); m_=(a*.45+b*.55); rod(p0,m_,.0065,BLACK,8); rod(a,b,.0055,SEAL,8); lathe([(.016,0),(.016,.014),(.008,.020),(0,.020)],tuple(p0-(0,0,.012)),'z',BLACK,16)
# mirrors: tall towing mirrors on a folding arm
def mirror(s):
    y0=.93; rbox((-.80,s*.935,1.585),(.16,.030,.110),PLAST,.014,4); prism([(-.735,1.545),(-.865,1.545),(-.835,1.625),(-.765,1.625)],s*.93,s*1.10,PLAST,'y',.012) if 0 else None
    tube([(-.80,s*.93,1.575),(-.785,s*1.02,1.575),(-.775,s*1.09,1.585)],.026,PLAST,16,6); tube([(-.80,s*.93,1.61),(-.785,s*1.02,1.63),(-.775,s*1.09,1.655)],.018,PLAST,14,6)
    # shell as rounded sections, swelling toward the front
    n=36; rs=[]
    for x,w,h in ((-.840,.196,.405),(-.838,.206,.415),(-.800,.212,.420),(-.755,.204,.408),(-.722,.176,.372),(-.706,.120,.300),(-.702,.050,.180)):
        a=np.arange(n)*2*pi/n; c_,s_=np.cos(a),np.sin(a); e_=.42; rs.append([Vector((x,s*(1.205+w/2*math.copysign(abs(p)**e_,p)),1.700+h/2*math.copysign(abs(q)**e_,q))) for p,q in zip(c_,s_)])
    loft_(rs,PLAST); F=lambda yo,zo:np.stack([np.full(len(yo),-.8425),yo,zo],1)
    panel(F,rnd([(s*1.115,1.600),(s*1.295,1.600),(s*1.295,1.890),(s*1.115,1.890)],.028),CHR,sg=-1,step=.2,edge=.003,flange=.004,sink=-.003); panel(F,rnd([(s*1.115,1.508),(s*1.295,1.508),(s*1.295,1.590),(s*1.115,1.590)],.026),CHR,sg=-1,step=.2,edge=.003,flange=.004,sink=-.003); rbox((-.742,s*1.292,1.66),(.05,.018,.085),AMB,.007,3)
def loft_(rs,m,ang=50):
    v=[p for r in rs for p in r]; n=len(rs[0]); f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rs)-1) for j in range(n)]+[tuple(range((len(rs)-1)*n,len(rs)*n)),tuple(range(n-1,-1,-1))]; return put(mesh(v,f),m,True,ang)
mir(mirror)
# roof marker lamps: small teardrop lenses in a dark base
for y_ in (-.56,-.16,0,.16,.56):
    zz=float(roof(np.array([-1.46]),np.array([y_]))[0][2]); rbox((-1.462,y_,zz+.004),(.120,.066,.012),SEAL,.005,3); rbox((-1.458,y_,zz+.013),(.098,.050,.026),AMB,.012,5)
# inside: floor, firewall, dash, wheel, seats, door cards, so the glass has something behind it
box(-.50,-2.08,-.90,.90,.600,.625,INTER,.004); panel(lambda y,z:np.stack([np.full(len(y),-.478),y,z],1),rnd([(-.93,.60),(.93,.60),(.93,1.45),(-.93,1.45)],.03),FRAME,sg=1,step=.2,back=INTER); box(-1.98,-2.06,-.84,.84,.62,1.55,INTER,.02)
o=prism([(-.50,1.455),(-.72,1.462),(-.875,1.430),(-.930,1.360),(-.925,1.250),(-.86,1.12),(-.52,1.05)],-.89,.89,INTER,'y',.022)
rbox((-.905,.40,1.405),(.10,.36,.10),PLAST,.03,4); rbox((-.945,0,1.29),(.03,.30,.19),PLAST,.012,3); rbox((-.962,0,1.325),(.006,.24,.10),GLASS,.004,2) 
for y_ in (-.74,-.26,.24,.74): rbox((-.936,y_,1.345),(.02,.13,.06),PLAST,.010,3)
tl=math.radians(62); c_=np.array([-1.055,.40,1.335]); u_=np.array([math.sin(tl)*-1*0+0,1,0.]); w_=np.array([-math.cos(tl),0,math.sin(tl)]); a=np.linspace(0,2*pi,33); tube([tuple(c_+.190*(math.cos(q)*u_+math.sin(q)*w_)) for q in a],.0145,PLAST,12,2); ax=np.cross(u_,w_)
for q in (0,pi,-pi/2): tube([tuple(c_+.04*(math.cos(q)*u_+math.sin(q)*w_)+ax*.012),tuple(c_+.185*(math.cos(q)*u_+math.sin(q)*w_))],.013,PLAST,10,4)
rbox(tuple(c_+ax*.01),(.05,.13,.12),PLAST,.03,4,(0,-(pi/2-tl),0)); rod(c_+ax*.02,(-.90,.40,1.24),.028,PLAST,14)
for y_ in (.42,-.42):
    rbox((-1.50,y_,.985),(.52,.54,.17),INTER,.06,5,(0,math.radians(-5),0)); rbox((-1.80,y_,1.32),(.16,.52,.62),INTER,.065,5,(0,math.radians(-13),0)); rbox((-1.90,y_,1.745),(.10,.27,.19),INTER,.045,5,(0,math.radians(-10),0))
    for s in(-1,1): rbox((-1.765,y_+s*.205,1.30),(.15,.09,.52),INTER,.04,4,(0,math.radians(-13),0))
    for s in(-1,1): rod((-1.875,y_+s*.05,1.60),(-1.89,y_+s*.05,1.70),.006,CHR,8)
rbox((-1.52,0,1.03),(.46,.24,.22),INTER,.04,4); rbox((-1.50,.0,.76),(.62,1.5,.28),INTER,.05,4)
for s in(-1,1): rbox((-1.22,s*.905,1.20),(.95,.045,.50),INTER,.02,3); rbox((-1.25,s*.865,1.22),(.55,.07,.06),PLAST,.02,3); rod((-1.86,s*.80,1.93),(-1.88,s*.78,1.10),.012,SEAL,6)
# running boards with grip strips
def board(s):
    o=prism([(s*.80,.500),(s*1.055,.500),(s*1.078,.515),(s*1.078,.545),(s*1.060,.560),(s*.80,.560)],-.56,-2.02,BLACK,'x',.008); box(-.60,-1.98,s*.86,s*1.050,.560,.5645,PLATE,.0015)
    for x in (-.82,-1.70): prism([(s*.44,.70),(s*.50,.70),(s*.90,.52),(s*.90,.49),(s*.44,.62)],x-.03,x+.03,FRAME,'x',.006)
mir(board)
# ================= front end: fenders, hood, grille, lamps
use('hood')
LA=1.050; LB=LA+.013; top=lambda a:VT(planp(np.abs(a))[0])
def fender(s):
    F=lambda a,v:wrap(a,v,s); AR=.505; zc=WR+.012; a0=math.asin((.800-zc)/AR); a1=pi-math.asin((.560-zc)/AR) if .560>zc else pi+math.asin((zc-.560)/AR)
    arc=[(A_(FX+AR*math.cos(q)),zc+AR*math.sin(q)) for q in np.linspace(a0,a1,44)]; aE=A_(CF); tp=[(a,float(top(np.array([a]))[0])) for a in np.linspace(aE,LB,44)]
    O=refine([(LB,.800)]+arc+[(aE,.560)]+tp,.035); panel(F,O,PAINT,sg=s,step=.038,flange=.020,back=SEAL,edge=.0045)
    # wheel house liner
    n=36; v=[];f=[]
    for i in range(n+1):
        q=a0-.12+(a1-a0+.18)*i/n
        for yy in (.972,.60): v.append((FX+(AR+.012)*math.cos(q),s*yy,zc+(AR+.012)*math.sin(q)))
    put(mesh(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)]),SEAL,True,60); rbox((-.40,s*.80,.70),(.04,.30,.30),SEAL,.01)
    # side lamp
    P,N=field(F,s); c=np.array([[A_(.60),1.215]]); 
mir(fender)
# header above the grille, and the skirt below the lamps
def strips(F,lo,hi,A0,m,**k):
    a=np.linspace(-A0,A0,61); panel(F,refine(ccw(np.concatenate([np.stack([a,[lo(q) for q in a]],1),np.stack([a[::-1],[hi(q) for q in a[::-1]]],1)])),.02),m,sg=1,**k)
strips(wrap,lambda a:1.232-.018*sm(.62,1.0,abs(a)),lambda a:float(top(np.array([a]))[0]),LA,PAINT,step=.036,flange=.02,back=SEAL); strips(wrap,lambda a:.795,lambda a:.868+.045*sm(.60,.70,abs(a)),LA,PLAST,step=.05,flange=.02)
# hood skin: a raised center, creased edges, following the fender line exactly
a=np.linspace(-A_(CF+.055),A_(CF+.055),160); O=wrap(a,top(a))[:,:2]; c=O.mean(0); O=ccw(O); O=O-edgen(O)*.0065
xs=np.linspace(-.44,.80,60); al=np.linspace(0,A_(-.45),400); W_=wrap(al,top(al)); o_=np.argsort(W_[:,0]); 
def hoodf(x,y):
    x=np.asarray(x,float); y=np.asarray(y,float); k=np.abs(y); z=ztop(np.minimum(x+.14*sm(.45,.80,x),.93)); yb=.80; cr=.052*(1-np.clip(k/yb,0,1.1)**2.4); dm=.020*sm(.47,.40,k-.05*np.clip(x,0,1))*sm(.74,.60,x); cr=cr*sm(.80,.52,x)*.75+cr*.25*sm(.82,.74,x); return np.stack([x,y,z+cr+dm+.006*sm(.30,.0,k)*sm(.72,.55,x)*0],1)
panel(hoodf,refine(O,.035),PAINT,sg=1,step=.024,flange=.022,back=SEAL,edge=.0045)
for s in(-1,1): # washer jets and vents
    rbox((-.34,s*.33,float(hoodf(np.array([-.34]),np.array([.33]))[0][2])+.004),(.022,.030,.010),SEAL,.004,3)
# grille: black frame, bright bars with depth, fine mesh behind
GA=.612; GF=lambda a,v:wrap(a,v)
def gout(d): return rnd([(-GA-d,.880-d,.045),(GA+d,.880-d,.045),(GA-.018+d,1.222+d,.040),(-GA+.018-d,1.222+d,.040)],.04,6,.03)
panel(GF,gout(.0),CHR,[gout(-.034)],sg=1,step=.05,edge=.007,flange=.045,sink=-.012,drop=.006); panel(GF,gout(-.020),SEAL,sg=1,step=.08,sink=.085,flange=.003,back=SEAL)
panel(GF,gout(-.033),PLAST,[gout(-.044)],sg=1,step=.05,edge=.002,flange=.075,sink=.004)
def bar(z,h,d,m,A0=GA-.040,pr=.0):
    a=np.linspace(-A0,A0,41); P,N=field(GF,1); c=P(np.stack([a,np.full(41,z)],1)); n=N(np.stack([a,np.full(41,z)],1)); sec=[(-d,-h/2),(-.004,-h/2),(0,-h/2+.005),(.003,0),(0,h/2-.005),(-.004,h/2),(-d,h/2)]; v=[];f=[]
    for i in range(41):
        for q,w in sec: v.append(c[i]+n[i]*(q+pr)+np.array([0,0,w]))
    k=len(sec)
    for i in range(40):
        for j in range(k): f.append((i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k))
    f+=[tuple(range(k-1,-1,-1)),tuple(range(40*k,41*k))]; put(mesh(v,f),m,True,30)
for i in range(5): bar(.945+.0545*i,.020,.034,CHR,GA-.046,-.010)
bar(1.054,.070,.040,BLACK,.26,.002)
for i in range(33):
    q=-.545+1.09*i/32; P,N=field(GF,1); c=P(np.array([[q,1.05]]))[0]; n=N(np.array([[q,1.05]]))[0]; o=box(-.010,.010,-.0025,.0025,-.148,.148,PLAST,0); o.location=Vector(c-n*.052); o.rotation_euler=(0,0,math.atan2(n[1],n[0]))
text('MONROE',.066,tuple(field(GF,1)[0](np.array([[0,1.054]]))[0]+np.array([.006,0,0])),(pi/2,0,pi/2),CHR,.004)
# headlamps: clear cover wrapped around the corner, over a dark bucket with two reflector bowls, a light pipe and an amber end
def lamp(s):
    F=lambda a,v:wrap(a,v,s); O=[(.640,.905,.030),(LA,.930,.035),(LA,1.170,.030),(.880,1.210,.03),(.640,1.225,.035)]; q=rnd(O,.03,6,.028); P,N=field(F,s)
    panel(F,q,LENS,sg=s,step=.035,edge=.006,flange=.012,drop=.005); e=edgen(ccw(q)); panel(F,ccw(q)+e*.0045,SEAL,[ccw(q)-e*.010],sg=s,step=.04,edge=.001,flange=.085,sink=.010); panel(F,ccw(q)-e*.004,BLACK,sg=s,step=.05,sink=.082,flange=.004,back=SEAL)
    for z,r in ((1.140,.056),(1.005,.052)):
        w=.735; c=P(np.array([[w,z]]))[0]; n=N(np.array([[w,z]]))[0]; n=np.array([n[0]*1.0,n[1]*.25,0]); n/=np.linalg.norm(n); c=c-n*.078
        R_=Vector(n).to_track_quat('Z','Y').to_euler(); o=lathe([(r*1.06,.060),(r*1.10,.066),(r*1.02,.066),(r*.92,.046),(r*.70,.022),(r*.42,.006),(0,.002)],tuple(c),'z',CHR,40,50); o.rotation_euler=R_; o=lathe([(r*.50,.006),(r*.50,.030),(r*.40,.043),(r*.22,.050),(0,.052)],tuple(c),'z',LENS,32,60); o.rotation_euler=R_; o=lathe([(r*.36,.014),(r*.30,.022),(0,.024)],tuple(c),'z',LED,20,60); o.rotation_euler=R_
        lathe([(r*.52,.005),(r*.56,.005),(r*.56,.030),(r*.52,.030)],tuple(c),'z',SEAL,32).rotation_euler=R_
    # dark step fins and the light pipe
    a=np.linspace(.655,.90,22); pth=np.concatenate([np.stack([a,np.full(22,1.072)],1)]); tube(list(P(pth)-N(pth)*.022),.0058,LED,10,2); rbox(tuple(P(np.array([[.775,1.072]]))[0]-N(np.array([[.775,1.072]]))[0]*.05),(.05,.20,.022),SEAL,.004,2,(0,0,s*.10))
    a=np.linspace(.845,1.022,10)
    for i in range(6): z=.960+.036*i; pq=np.stack([a,np.full(10,z)],1); tube(list(P(pq)-N(pq)*.030),.0145,AMB if i<3 else CHR,12,2)
    for z in (.942,1.068,1.186): pq=np.stack([np.linspace(.83,1.03,10),np.full(10,z)],1); tube(list(P(pq)-N(pq)*.026),.0035,SEAL,6,2)
mir(lamp)
# ================= bumper: one pressed bar, bright, with a lower opening, hooks and lamps
use('bumper')
def bf(a,v):
    x,y,nx,ny=planp(np.abs(a)*.985); v=np.asarray(v,float); t=(v-.660)/.150; o=.060-.050*np.clip(np.abs(t),0,1.2)**3.2-.012*np.exp(-((v-.705)/.02)**2)-.030*sm(.95,1.2,np.abs(a)); return np.stack([x+nx*o,(y+ny*o)*np.sign(np.where(a==0,1,a)),v],1)
BO=rnd([(-1.20,.590,.05),(-1.05,.510,.04),(1.05,.510,.04),(1.20,.590,.05),(1.20,.788,.03),(-1.20,.788,.03)],.03,6,.03); bh=rnd([(-.40,.545),(.40,.545),(.43,.665),(-.43,.665)],.02); fg=[rnd([(s*.60,.560),(s*.84,.560),(s*.84,.655),(s*.60,.655)],.024) for s in(-1,1)]; hk=[rnd([(s*.47,.548),(s*.555,.548),(s*.555,.640),(s*.47,.640)],.014) for s in(-1,1)]
panel(bf,BO,CHR,[bh,*fg,*hk],sg=1,step=.040,edge=.006,flange=.045,drop=.005,back=FRAME)
for h in [bh,*fg,*hk]: panel(bf,ccw(h)+edgen(ccw(h))*.004,SEAL,sg=1,step=.08,sink=.042,flange=.003,back=SEAL)
for i in range(4): a=np.linspace(-.395,.395,17); P,N=field(bf,1); q=np.stack([a,np.full(17,.560+.030*i)],1); tube(list(P(q)-N(q)*.020),.0055,PLAST,8,2)
for i in range(15): q=np.array([[-.385+.055*i,.605]]); P,N=field(bf,1); c=P(q)[0]-N(q)[0]*.024; rod(c-np.array([0,0,.056]),c+np.array([0,0,.056]),.004,PLAST,6)
for s in(-1,1):
    c=P(np.array([[s*.72,.607]]))[0]; n=N(np.array([[s*.72,.607]]))[0]; R_=Vector(n).to_track_quat('Z','Y').to_euler(); c=c-n*.040
    for PR,m_ in (([(.044,.024),(.046,.028),(.042,.028),(.036,.016),(.018,.004),(0,.002)],CHR),([(.0445,.027),(.040,.032),(.020,.036),(0,.037)],LENS),([(.010,.003),(.009,.014),(0,.016)],LED)): lathe(PR,tuple(c),'z',m_,32,60).rotation_euler=R_
    c=P(np.array([[s*.512,.60]]))[0]; tube([c+np.array([-.05,0,.012]),c+np.array([.030,s*.004,.014]),c+np.array([.062,s*.002,-.002]),c+np.array([.052,0,-.028]),c+np.array([.018,0,-.030])],.0115,BLACK,12,8)
    box(.92,.80,s*.36,s*.44,.62,.78,FRAME,.008)
o=prism([(.955,.520),(.985,.500),(.950,.435),(.90,.430),(.90,.520)],-.74,.74,PLAST,'y',.014)
panel(lambda x,y:np.stack([x,y,np.full(len(x),.792)],1),rnd([(.80,-.86),(.935,-.80),(.955,-.40),(.960,0),(.955,.40),(.935,.80),(.80,.86)],.05),PLAST,sg=1,step=.1)
# plain helpers the bodies still use
CX0,CX1=-.40,-2.12
