#!/usr/bin/env python3
"""Turns one finished-house photo plus its measurements into the empty lot, the base pad and every flying piece.
   python3 tools/homes/build.py farm        writes demo/wausau-homes-preview/img/<id>_lot.webp and data/<id>.json"""
import sys, json, math, random, importlib, os
import numpy as np, cv2
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
OUT=os.path.join(HERE,'../../demo/wausau-homes-preview'); SRC=os.path.join(HERE,'lots')
W,Hh=1672,941
def mask(poly):
    m=np.zeros((Hh,W),np.uint8); cv2.fillPoly(m,[np.round(np.array(poly)).astype(np.int32)],255); return m
def lerp(a,b,t): return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)
def ground(h):
    e=h['eye']; return lambda p:(e['cx']+e['f']*p[0]/p[1], e['hz']+e['k']/p[1])

def lot(h):
    done=cv2.imread(f"{OUT}/img/{h['id']}_done.webp"); raw=cv2.imread(f"{SRC}/{h['id']}_lot.webp"); raw=cv2.resize(raw,(W,Hh),interpolation=cv2.INTER_LANCZOS4)
    G=ground(h); foot=[G(p) for p in h['foot']]
    # the image tool leaves a gravel patch: keep only what sits under the house, grow grass back over the rest
    hsv=cv2.cvtColor(raw,cv2.COLOR_BGR2HSV); area=mask(h.get('lot_area',[(0,560),(W,560),(W,760),(0,760)]))
    sand=((hsv[...,1]<h.get('sand_s',88))&(hsv[...,2]>95)&(area>0)).astype(np.uint8)*255
    sand=cv2.morphologyEx(sand,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(sand)
    if h.get('nosand'): sand[:]=0
    elif n>1: sand=(l==1+np.argmax(st[1:,4])).astype(np.uint8)*255
    sand=cv2.morphologyEx(sand,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)); sand=cv2.dilate(sand,np.ones((h.get('lip',45),51),np.uint8))
    out=raw.copy(); rng=np.random.default_rng(3); sm=cv2.GaussianBlur(raw,(0,0),7).astype(np.float32)
    # rebuild the lawn: smooth colour carried across the gap from the grass above and below, plus real grass texture
    tex_y=h.get('grass',(735,900)); tx=raw[tex_y[0]:tex_y[1]].astype(np.float32); tx=tx-cv2.GaussianBlur(tx,(0,0),9); hh=tx.shape[0]; tx=np.concatenate([tx,tx[::-1]],0)
    fill=raw.astype(np.float32).copy()
    for x in range(W):
        ys=np.where(sand[:,x])[0]
        if not len(ys): continue
        a,b=max(1,ys[0]-3),min(Hh-2,ys[-1]+3); f=((np.arange(a,b+1)-a)/(b-a+1))[:,None]; fill[a:b+1,x]=sm[a,x]*(1-f)+sm[b,x]*f
    fill=cv2.GaussianBlur(fill,(0,0),sigmaX=34,sigmaY=7); k=np.linspace(.25,.8,Hh)[:,None,None]; t2=np.zeros_like(fill)
    for y in range(Hh): t2[y]=tx[y%(2*hh)]
    soft=cv2.GaussianBlur(cv2.dilate(sand,np.ones((9,9),np.uint8)),(0,0),5)[...,None]/255.; out=np.clip((fill+t2*k)*soft+raw*(1-soft),0,255).astype(np.uint8)
    # colours outside the edit stay the photo's own pixels
    if h.get('nosand'): done=raw.copy()   # hand-built lots already carry the photo outside the house
    ed=cv2.GaussianBlur(cv2.dilate(mask(h['edit'] or [(0,0),(1,0),(1,1)]),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61))),(0,0),13)[...,None]/255.
    for f in h.get('fg',[]): ed=ed*(1-cv2.GaussianBlur(mask(f),(0,0),1.5)[...,None]/255.)
    comp=out*ed+done*(1-ed)
    # plain base: a level pad exactly under the house
    cxm=sum(p[0] for p in h['foot'])/len(h['foot']); czm=sum(p[1] for p in h['foot'])/len(h['foot'])
    pad=[G((p[0]+(.18 if p[0]>cxm else -.18), p[1]+(.25 if p[1]>czm else -.14))) for p in h['foot']]
    m=mask(pad); ms=cv2.GaussianBlur(m,(0,0),.9)[...,None]/255.
    n1=rng.normal(0,1,(Hh,W)).astype(np.float32); n2=cv2.GaussianBlur(rng.normal(0,1,(Hh,W)).astype(np.float32),(0,0),14)*14; n3=cv2.resize(rng.normal(0,1,(Hh//6,W//26)).astype(np.float32),(W,Hh),interpolation=cv2.INTER_CUBIC)
    yy=np.linspace(0,1,Hh)[:,None]; tone=np.array(h.get('pad_col',(176,184,188)),np.float32)
    tex=tone[None,None]*(1+(.018*n1+.022*n2+.02*n3)[...,None])*(0.90+.18*yy)[...,None]
    sh=cv2.GaussianBlur(np.roll(m,7,0),(0,0),5)[...,None]/255.; comp=comp*(1-.42*sh*(1-ms))
    lip=np.roll(m,5,0); lipm=((lip>0)&(m==0))[...,None]; comp=np.where(lipm,tone*.62,comp)
    withpad=comp*(1-ms)+tex*ms
    cv2.imwrite(f"{OUT}/img/{h['id']}_lot.webp",np.clip(withpad,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
    return np.clip(withpad,0,255).astype(np.uint8)

def pieces(h):
    rnd=random.Random(5); G=ground(h)
    P=lambda q:[c for p in q for c in(round(float(p[0]),1),round(float(p[1]),1))]
    D=dict(id=h['id'],name=h['name'],stone=h.get('stone_tex'),planes=[],lum=[],pan=[],frag=[],slab=[],trim=[],door=h['door'],steps=h.get('steps'),lights=h.get('lights',[]),fg=[P(f) for f in h.get('fg',[])],flora=h.get('flora',[]))
    r=lambda v:round(float(v),1); P=lambda q:[c for p in q for c in(r(p[0]),r(p[1]))]
    D['foot']=P([G(p) for p in h['foot']]); D['rooms']=[P([G(a),G(b)]) for a,b in h['rooms']]
    xs=[p[0] for p in D and h['foot']]; zs=[p[1] for p in h['foot']]
    # grid lines of the survey, and slab panels clipped to the outline at run time
    x=min(xs)
    while x<max(xs):
        z=min(zs)
        while z<max(zs):
            c=[G(p) for p in((x,z),(min(x+2,max(xs)),z),(min(x+2,max(xs)),min(z+2.4,max(zs))),(x,min(z+2.4,max(zs))))]
            if (mask(c)&mask([G(p) for p in h['foot']])).sum()/255>40: D['slab'].append(P(c)+[r(z)])
            z+=2.4
        x+=2
    allp=h['walls']+h['roofs']; M={}; F={}
    for i,p in enumerate(allp):
        m=mask(p['p'])
        for o in p.get('open',[]): m=m&~mask(o)
        sub=[j for j,q in enumerate(allp) if q['z']>p['z'] and not q.get('awn') and (mask(q['p'])&m).any()]
        F[p['id']]=m.copy(); clad=[P(q['p']) for q in allp if q.get('awn') and p['z']<q['z'] and (mask(q['p'])&m).any()]+[P(t['q']) for t in h['trim'] if t['z']>=p['z'] and (mask(t['q'])&m).any()]
        for j in sub: F[p['id']]&=~mask(allp[j]['p'])
        M[p['id']]=m; D['planes'].append(dict(id=p['id'],z=p['z'],p=P(p['p']),o=[P(o) for o in p.get('open',[])],roof=int('n' in p),sub=sub,clad=clad))
    def runs(m,a,b):   # parts of the segment a-b that lie inside mask m
        n=max(2,int(math.dist(a,b)/3)); on=[]; cur=None
        for i in range(n+1):
            x,y=lerp(a,b,i/n); ok=0<=x<W and 0<=y<Hh and m[int(y),int(x)]>0
            if ok and cur is None: cur=i
            if (not ok or i==n) and cur is not None:
                if i-cur>2: on.append((lerp(a,b,cur/n),lerp(a,b,(i if ok else i-1)/n)))
                cur=None
        return on
    FM={p['id']:mask(p['p']) for p in allp}
    pid={p['id']:i for i,p in enumerate(allp)}
    def lum(a,b,w,p,t,tone,edge=0):
        if edge:   # members on the outline sit just inside it
            m=M[p['id']]|0; d=math.dist(a,b) or 1; nx,ny=-(b[1]-a[1])/d,(b[0]-a[0])/d; mx,my=(a[0]+b[0])/2,(a[1]+b[1])/2; full=FM[p['id']]
            ins=lambda s:(0<=int(my+s*ny*9)<Hh and 0<=int(mx+s*nx*9)<W and full[int(my+s*ny*9),int(mx+s*nx*9)]>0)
            s=(1 if ins(1) else -1)*(w/2+1); u=min(6,d*.06); dx,dy=(b[0]-a[0])/d*u,(b[1]-a[1])/d*u; a=(a[0]+nx*s+dx,a[1]+ny*s+dy); b=(b[0]+nx*s-dx,b[1]+ny*s-dy)
        D['lum'].append([r(a[0]),r(a[1]),r(b[0]),r(b[1]),w,p['z'],round(t,3),tone,0 if edge or 'n' in p else 1])
    # ---- framing: lower walls 0-.42, upper walls .34-.62, roofs .55-1
    for p in h['walls']:
        m=M[p['id']]; full=mask(p['p']); X=[q[0] for q in p['p']]; Y=[q[1] for q in p['p']]; x0,x1,y0,y1=min(X),max(X),min(Y),max(Y)
        base,span=(0,.34) if p['lv']==1 else (.02,.5)
        def T(y,x): # low pieces first, sweeping across
            f=(y1-y)/(y1-y0+1); return base+span*(.75*f+.25*(x-x0)/(x1-x0+1))+rnd.random()*.05
        step=17
        k=0;x=x0+4
        while x<x1-2:
            for a,b in runs(m,(x,y1),(x,y0)):
                # studs are cut at each floor so no stick is taller than a storey
                L=a[1]-b[1]; c=max(1,round(L/150))
                for j in range(c):
                    q0,q1=lerp(a,b,j/c),lerp(a,b,(j+1)/c); lum(q0,q1,5.4,p,T(q0[1],x),k%5)
            k+=1;x+=step
        n=len(p['p'])
        for i in range(n):  # plates and sloped top members follow the wall's own edges
            a,b=p['p'][i],p['p'][(i+1)%n]
            if math.dist(a,b)<14: continue
            c=max(1,round(math.dist(a,b)/120))
            for j in range(c): q0,q1=lerp(a,b,j/c),lerp(a,b,(j+1)/c); lum(q0,q1,6.4,p,T(max(q0[1],q1[1]),(q0[0]+q1[0])/2)+.02,(i+j)%5,1)
        for y in ([y1-150] if y1-y0>210 else []):
            for a,b in runs(full,(x0,y),(x1,y)):
                c=max(1,round(math.dist(a,b)/110))
                for j in range(c): lum(lerp(a,b,j/c),lerp(a,b,(j+1)/c),8.5,p,T(y,x0)+.03,j%5)
        for y in range(int(y1)-48,int(y0)+10,-62):   # blocking between studs
            for a,b in runs(m,(x0,y),(x1,y)):
                c=max(1,round(math.dist(a,b)/34))
                for j in range(c):
                    if (j+y)%2: lum(lerp(a,b,j/c),lerp(a,b,(j+1)/c),4.2,p,T(y,lerp(a,b,j/c)[0])+.06,j%5)
        for o in p.get('open',[]):
            for i in range(len(o)):
                a,b=o[i],o[(i+1)%len(o)]; hd=abs(a[1]-b[1])<abs(a[0]-b[0]); lum(a,b,8 if hd and i==0 else 5.8,p,T((a[1]+b[1])/2,(a[0]+b[0])/2)+.05,i%5)
    for p in h['roofs']:
        m=M[p['id']]; a0,a1=p['a']; b0,b1=p['b']; n=max(4,int(p['n']*1.35)); b_=.52+.03*p['z'] if not p.get('awn') else .8
        for i in range(n+1):
            for a,b in runs(m,lerp(a1,b1,i/n),lerp(a0,b0,i/n)): 
                c=max(1,round(math.dist(a,b)/130))
                for j in range(c): lum(lerp(a,b,j/c),lerp(a,b,(j+1)/c),5.2,p,b_+.2*i/n+.05*j+rnd.random()*.03,i%5)
        for f in((.0,.2,.4,.6,.8) if not p.get('awn') else (.5,)):   # purlins
            for a,b in runs(m,lerp(a0,a1,f),lerp(b0,b1,f)):
                c=max(1,round(math.dist(a,b)/120))
                for j in range(c): lum(lerp(a,b,j/c),lerp(a,b,(j+1)/c),3.4,p,b_+.16+.1*(1-f)+rnd.random()*.05,j%5)
        for i in range(len(p['p'])):
            a,b=p['p'][i],p['p'][(i+1)%len(p['p'])]; c=max(1,round(math.dist(a,b)/130))
            for j in range(c): lum(lerp(a,b,j/c),lerp(a,b,(j+1)/c),6.4,p,b_+.03*j+rnd.random()*.04,i%5,1)
    # ---- cells: sheathing panels, siding, stone, roofing. A cell is kept only if it covers real wall.
    def cell(kind,p,q,t,extra=None):
        c=mask(q)&F[p['id']]; ys,xs_=np.where(c)
        if len(ys)<26: return
        D[kind].append(P(q)+[pid[p['id']],int(xs_.min())-1,int(ys.min())-1,int(xs_.max())+2,int(ys.max())+2,round(t,3),extra or 0])
    for p in h['walls']:
        X=[q[0] for q in p['p']]; Y=[q[1] for q in p['p']]; x0,x1,y0,y1=min(X),max(X),min(Y),max(Y); s=p.get('stone'); sy=(lambda x:s[0]+(s[1]-s[0])*(x-x0)/(x1-x0)) if s else (lambda x:y1+2)
        y=y1;row=0
        while y>y0:   # sheathing 48 x 84
            x=x0-(24 if row%2 else 0)
            while x<x1: cell('pan',p,[(x,y-84),(x+48,y-84),(x+48,y),(x,y)],.62*(y1-y)/(y1-y0+1)*(1 if p['lv']==1 else 1)+.2*(x-x0)/(x1-x0)+rnd.random()*.08); x+=48
            y-=84;row+=1
        x=x0;bw=p.get('board',15)
        if p.get('lap'):  # horizontal lap siding
            y=sy(x0)
            while y>y0:
                x=x0-(row%3)*30
                while x<x1: cell('frag',p,[(x,y-9),(x+92,y-9),(x+92,y),(x,y)],.3+.55*(sy(x0)-y)/(y1-y0+1)+.12*(x-x0)/(x1-x0)+rnd.random()*.04,1); x+=92
                y-=9;row+=1
        else:
            while x<x1:       # vertical board and batten, cut into lengths
                yb=sy(x+bw/2); y=yb
                while y>y0: cell('frag',p,[(x,max(y0,y-118)),(x+bw,max(y0,y-118)),(x+bw,y),(x,y)],.3+.3*(x-x0)/(x1-x0)+.34*(yb-y)/(y1-y0+1)+rnd.random()*.05,1); y-=118
                x+=bw
        if s:             # stone: uneven courses
            y=y1+3;row=0
            while y>min(s)-1:
                x=x0-rnd.random()*20
                while x<x1:
                    w=rnd.choice((18,24,30,36,42)); hh=13; top=max(y-hh,sy(x+w/2)); 
                    if y-top>3: cell('frag',p,[(x,top),(x+w,top),(x+w,y),(x,y)],.02+.26*(y1-y)/(y1-min(s)+1)+.1*(x-x0)/(x1-x0)+rnd.random()*.05,2)
                    x+=w
                y-=hh;row+=1
    for p in h['roofs']:
        a0,a1=p['a']; b0,b1=p['b']; n=p['n']; L=max(math.dist(a0,a1),math.dist(b0,b1)); k=max(1,round(L/92)); b_=0 if not p.get('awn') else .5
        for i in range(n):
            for j in range(k):
                q=[lerp(lerp(a0,b0,u),lerp(a1,b1,u),v) for u,v in((i/n,j/k),((i+1)/n,j/k),((i+1)/n,(j+1)/k),(i/n,(j+1)/k))]
                q2=[lerp(lerp(a0,b0,u),lerp(a1,b1,u),v) for u,v in((max(0,i/n-.0),j/k),((i+1)/n,j/k),((i+1)/n,(j+1)/k),(i/n,(j+1)/k))]
                cell('frag',p,q2,b_+.09*p['z']*(0 if p.get('awn') else 1)/6+.36*(k-1-j)/k+.26*i/n+rnd.random()*.04,3)
        for i in range(max(2,n//3)):   # roof deck panels
            m_=max(2,n//3)
            for j in range(k): cell('pan',p,[lerp(lerp(a0,b0,u),lerp(a1,b1,u),v) for u,v in((i/m_,j/k),((i+1)/m_,j/k),((i+1)/m_,(j+1)/k),(i/m_,(j+1)/k))],.5+.2*(k-1-j)/k+.2*i/m_+rnd.random()*.08,1)
    for t in h['trim']:
        q=t['q']
        for j in range(t['n']): D['trim'].append(P([lerp(q[0],q[3],j/t['n']),lerp(q[0],q[3],(j+1)/t['n']),lerp(q[1],q[2],(j+1)/t['n']),lerp(q[1],q[2],j/t['n'])])+[t['z'],round(.45+.45*j/t['n']+rnd.random()*.05,3)])
    json.dump(D,open(f"{OUT}/data/{h['id']}.json",'w'),separators=(',',':'))
    print(h['id'],{k:len(D[k]) for k in('lum','pan','frag','slab','trim')},os.path.getsize(f"{OUT}/data/{h['id']}.json")//1024,'KB')
    return D
if __name__=='__main__':
    os.makedirs(OUT+'/data',exist_ok=True)
    for n in sys.argv[1:]: h=importlib.import_module(n).H; lot(h); pieces(h)
