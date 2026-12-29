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
    ground0=comp.copy()
    # plain base: a level pad exactly under the house
    cxm=sum(p[0] for p in h['foot'])/len(h['foot']); czm=sum(p[1] for p in h['foot'])/len(h['foot'])
    pad=[G((p[0]+(.18 if p[0]>cxm else -.18), p[1]+(.25 if p[1]>czm else -.14))) for p in h['foot']]
    m=mask(pad); ms=cv2.GaussianBlur(m,(0,0),.9)[...,None]/255.
    n1=rng.normal(0,1,(Hh,W)).astype(np.float32); n2=cv2.GaussianBlur(rng.normal(0,1,(Hh,W)).astype(np.float32),(0,0),14)*14; n3=cv2.resize(rng.normal(0,1,(Hh//6,W//26)).astype(np.float32),(W,Hh),interpolation=cv2.INTER_CUBIC)
    yy=np.linspace(0,1,Hh)[:,None]; tone=np.array(h.get('pad_col',(176,184,188)),np.float32)
    tex=tone[None,None]*(1+(.018*n1+.022*n2+.02*n3)[...,None])*(0.90+.18*yy)[...,None]
    sh=cv2.GaussianBlur(np.roll(m,7,0),(0,0),5)[...,None]/255.; comp=comp*(1-.42*sh*(1-ms))
    lip=np.roll(m,5,0); lipm=((lip>0)&(m==0))[...,None]; comp=np.where(lipm,tone*.62,comp)
    os.makedirs(os.environ.get('HOME_RENDERS','/tmp/work/r'),exist_ok=True); cv2.imwrite(f"{os.environ.get('HOME_RENDERS','/tmp/work/r')}/{h['id']}_ground.png",np.clip(ground0,0,255).astype(np.uint8))   # grass only, for render.py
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
    pic=cv2.cvtColor(cv2.imread(f"{OUT}/img/{h['id']}_done.webp"),cv2.COLOR_BGR2GRAY).astype(np.float32); allw=[np.percentile(pic[mask(q['p'])>0],62) for q in h['walls']]
    rgb=cv2.imread(f"{OUT}/img/{h['id']}_done.webp")[...,::-1]
    def base(p,m):   # the siding colour of this wall, taken from its clean, evenly lit boards
        if 'n' in p: return 0
        mm=m.copy(); mm[int(p['stone'][0])-4 if p.get('stone') else Hh:]=0
        for x0,y0,x1,y1 in h.get('flora',[]): mm[y0:y1,x0:x1]=0
        for q in allp:
            if q['z']>p['z']: mm&=~mask(q['p'])
        for t in h['trim']: mm&=~mask(t['q'])
        v=pic[mm>0]
        if len(v)<50: v=pic[m>0]; mm=m
        c=np.percentile(v,66); k=(mm>0)&(abs(pic-c)<14); return [int(x) for x in np.median(rgb[k],0)]
    FA=lambda p:cv2.contourArea(np.float32(p['p']))
    lit=lambda p,m:round(float(np.clip(np.percentile(pic[m>0],62)/max(1,np.percentile(allw,80)),.66,1)),2) if 'n' not in p and (m>0).any() else 1  # how bright this wall is in the photo
    for i,p in enumerate(allp):
        m=mask(p['p'])
        for o in p.get('open',[]): m=m&~mask(o)
        sub=[j for j,q in enumerate(allp) if q['z']>p['z'] and not q.get('awn') and (mask(q['p'])&m).any()]
        F[p['id']]=m.copy(); clad=[P(q['p']) for q in allp if q.get('awn') and p['z']<q['z'] and (mask(q['p'])&m).any()]+[P(t['q']) for t in h['trim'] if t['z']>=p['z'] and (mask(t['q'])&m).any()]
        for j in sub: F[p['id']]&=~mask(allp[j]['p'])
        M[p['id']]=m; D['planes'].append(dict(id=p['id'],z=p['z'],p=P(p['p']),o=[P(o) for o in p.get('open',[])],roof=int('n' in p),bd=p.get('board',0 if p.get('lap') else 18),x0=r(p['bx']-p.get('board',18)*int((p['bx']-min(q[0] for q in p['p']))/p.get('board',18)+1)) if 'bx' in p else r(min(q[0] for q in p['p'])),awn=int(bool(p.get('awn'))),col=base(p,m),ly=r(p['stone'][0] if p.get('stone') else max(q[1] for q in p['p'])+2),lit=lit(p,m),sub=sub,clad=clad))
    # every wall wears the same siding, only lighter or darker: shaded porches must not come out brown or black
    ws=[(q,d) for q,d in zip(allp,D['planes']) if d['col']]
    if ws:
        q,d=max(ws,key=lambda v:FA(v[0])); ref=np.array(sorted((w[1]['col'] for w in ws if FA(w[0])>.25*FA(q)),key=sum)[-1],float)
        for _,e in ws: e['col']=[int(v) for v in ref*float(np.clip(sum(e['col'])/ref.sum(),.74,1))]
    def runs(m,a,b):   # parts of the segment a-b that lie inside mask m
        n=max(2,int(math.dist(a,b)/3)); on=[]; cur=None
        for i in range(n+1):
            x,y=lerp(a,b,i/n); ok=0<=x<W and 0<=y<Hh and m[int(y),int(x)]>0
            if ok and cur is None: cur=i
            if (not ok or i==n) and cur is not None:
                if i-cur>2: on.append((lerp(a,b,cur/n),lerp(a,b,(i if ok else i-1)/n)))
                cur=None
        return on
    pid={p['id']:i for i,p in enumerate(allp)}; FM={p['id']:mask(p['p']) for p in allp}
    zf=np.mean(sorted(q[1] for q in h['foot'])[:4]); S=h['eye']['f']/zf            # pixels in a metre at the front wall
    SW=max(5.4,.07*S); step=.40*S; VP=(h['eye']['cx'],h['eye']['hz'])
    D['m']=r(S); D['metal']=int(h.get('metal',0)); D['sun']=h.get('sun',[-.45,-.62,.64]); D['lap']=int(any(p.get('lap') for p in h['walls'])); D['field']=int(h.get('field',0))
    order=sorted(allp,key=lambda p:(p['z'],'n' in p)); wt={p['id']:max(1,FM[p['id']].sum()/255)**.5 for p in allp}; tot=sum(wt.values()); at={}; c=.10
    for p in order: w=.80*wt[p['id']]/tot; at[p['id']]=(c,min(.97,c+w*1.7+.05)); c+=w
    # a member: ends, face width, depth vector (toward the vanishing point, so the side of every board shows as it would in the photo)
    def lum(a,b,w,p,t,dp=2.1,far=0):
        if math.dist(a,b)<5: return
        mx,my=(a[0]+b[0])/2,(a[1]+b[1])/2; k=.0066*dp/2.1; dx,dy=(VP[0]-mx)*k,(VP[1]-my)*k*1.3
        if 'n' in p: dx,dy=dx*.8,max(2.2,abs(dy))+1.6
        d=math.hypot(dx,dy) or 1; m=max(1.6,min(d,w*1.25))/d
        t0,t1=at[p['id']]; f=.10*t if far else t0+(t1-t0)*min(1,t)
        if far: a,b=[(VP[0]+(q[0]-VP[0])*.84,VP[1]+(q[1]-VP[1])*.84) for q in(a,b)]; w*=.8
        D['lum'].append([r(a[0]),r(a[1]),r(b[0]),r(b[1]),r(w),pid[p['id']],round(f,3),rnd.randrange(14),far,r(dx*m),r(dy*m)])
    def cut(a,b,n,w,p,t,dp=2.1,far=0):
        for j in range(n): lum(lerp(a,b,j/n),lerp(a,b,(j+1)/n),w,p,t(j/n) if callable(t) else t+.03*j,dp,far)
    def inset(p,a,b,by):    # move an edge toward the inside of the plane
        d=math.dist(a,b) or 1; nx,ny=-(b[1]-a[1])/d,(b[0]-a[0])/d; mx,my=(a[0]+b[0])/2,(a[1]+b[1])/2; m=FM[p['id']]
        ok=lambda s:0<=int(my+s*ny*9)<Hh and 0<=int(mx+s*nx*9)<W and m[int(my+s*ny*9),int(mx+s*nx*9)]>0
        s=1 if ok(1) else -1; u=min(SW,d*.05); ex,ey=(b[0]-a[0])/d*u,(b[1]-a[1])/d*u
        return (a[0]+nx*s*by+ex,a[1]+ny*s*by+ey),(b[0]+nx*s*by-ex,b[1]+ny*s*by-ey)
    for p in h['walls']:
        m=M[p['id']]; P0=p['p']; X=[q[0] for q in P0]; Y=[q[1] for q in P0]; x0,x1,y0,y1=min(X),max(X),min(Y),max(Y); sw=min(SW,(x1-x0)/6); H_=2.75*S
        sweep=lambda x,y:.12+.62*(x-x0)/(x1-x0+1)*.6+.62*.4*(y1-y)/(y1-y0+1)+rnd.random()*.05
        storeys=[y1-H_*i for i in range(1,4) if y1-H_*i>y0+.5*S]
        n=max(2,round((x1-x0-sw)/step))
        for i in range(n+1):                                   # studs, 16 inches apart, cut at every floor
            x=x0+sw*.6+(x1-x0-sw*1.2)*i/n
            for a,b in runs(m,(x,y1-sw),(x,y0)):
                ys=[a[1]]+[y for y in storeys if b[1]+12<y<a[1]-12]+[b[1]]
                for q0,q1 in zip(ys,ys[1:]):
                    lum((x,q0),(x,q1),sw,p,sweep(x,q0))
                    if p['lv']==1 and i%2==0 and q0>y1-sw*3: lum((x,q0),(x,max(q1,q0-H_)),sw,p,(x-x0)/(x1-x0+1)*.8+rnd.random()*.1,2.1,1)
        for i in range(len(P0)):                               # bottom plate, double top plate, sloped top members
            a,b=P0[i],P0[(i+1)%len(P0)]; L=math.dist(a,b)
            if L<12: continue
            low=min(a[1],b[1])>y1-26; up=abs(a[0]-b[0])>abs(a[1]-b[1])*.35; q0,q1=inset(p,a,b,sw/2+.5); c=max(1,round(L/(3.6*S)))
            if low: cut(q0,q1,c,sw,p,.0,3); 
            else:
                cut(q0,q1,c,sw,p,.78 if up else .14,3)
                if up: q0,q1=inset(p,a,b,sw*1.5+1.2); cut(q0,q1,c,sw,p,.72,3)
            if low and p['lv']==1: cut(q0,q1,c,sw,p,.02,3,1)
        for y in storeys:                                      # floor deck: rim board between two plates
            for a,b in runs(FM[p['id']],(x0,y),(x1,y)):
                c=max(1,round(math.dist(a,b)/(3.2*S))); cut((a[0],y),(b[0],y),c,sw*2.1,p,.5,3); cut((a[0],y-sw*1.55),(b[0],y-sw*1.55),c,sw,p,.56,3)
        rows=[y1-H_*(i+.5) for i in range(0,4) if y1-H_*(i+.5)>y0+.35*S] if y1-y0>1.5*S else []
        for y in rows:                                         # one staggered row of blocking in each storey
            for i in range(n):
                xa,xb=[x0+sw*.6+(x1-x0-sw*1.2)*(i+v)/n for v in(0,1)]; yy=y+(sw*.7 if i%2 else -sw*.7)
                if all(0<=int(yy)<Hh and m[int(yy),int(x)]>0 for x in(xa+2,(xa+xb)/2,xb-2)): lum((xa+sw/2,yy),(xb-sw/2,yy),sw*.86,p,sweep(xa,y)+.12)
        for o in p.get('open',[]):                             # jack and king studs, a deep header, a double sill
            (ax,ay),(bx,by),(cx_,cy),(dx_,dy)=o; T0=sweep((ax+bx)/2,(ay+dy)/2); door=max(cy,dy)>y1-24
            for (tx,ty),(ux,uy),sg_ in(((ax,ay),(dx_,dy),-1),((bx,by),(cx_,cy),1)):
                lum((ux+sg_*sw*.5,uy),(tx+sg_*sw*.5,ty),sw,p,T0+.05); lum((ux+sg_*sw*1.55,uy+(0 if door else sw)),(tx+sg_*sw*1.55,ty-sw*2.4),sw,p,T0+.03)
            if bx-ax>14: lum((ax-sw,ay-sw*1.2),(bx+sw,by-sw*1.2),min(sw*2.3,(bx-ax)*.22),p,T0+.13,3)
            if not door and bx-ax>14: lum((dx_,dy+sw*.5),(cx_,cy+sw*.5),sw,p,T0+.1,3); lum((dx_,dy+sw*1.55),(cx_,cy+sw*1.55),sw,p,T0+.09,3)
    for p in h['roofs']:                                       # ridge, rafters, a few rows of blocking, fascia
        m=M[p['id']]; a0,a1=p['a']; b0,b1=p['b']; wd=math.dist(lerp(a0,a1,.5),lerp(b0,b1,.5)); n=max(3,round(wd/(step*1.25))); aw=p.get('awn')
        for i in range(n+1):
            for a,b in runs(m,lerp(a0,b0,i/n),lerp(a1,b1,i/n)): cut(a,b,max(1,round(math.dist(a,b)/(4.2*S))),SW*(.8 if aw else 1.05),p,.14+.6*i/n+rnd.random()*.05,3)
        for f in(() if aw else (.36,.7)):
            for i in range(n):
                a,b=lerp(lerp(a0,a1,f),lerp(b0,b1,f),i/n),lerp(lerp(a0,a1,f),lerp(b0,b1,f),(i+1)/n); q=lerp(a,b,.5)
                if 0<=int(q[1])<Hh and 0<=int(q[0])<W and m[int(q[1]),int(q[0])]>0 and m[int(a[1]),min(W-1,int(a[0]))]>0 and m[int(b[1]),min(W-1,int(b[0]))]>0: lum(lerp(a,b,.08),lerp(a,b,.92),SW*.8,p,.4+.5*i/n)
        for i in range(len(p['p'])):
            a,b=p['p'][i],p['p'][(i+1)%len(p['p'])]; L=math.dist(a,b)
            if L>14: q0,q1=inset(p,a,b,SW*.6); cut(q0,q1,max(1,round(L/(3.8*S))),SW*1.15,p,.02 if i==0 else .8,3)
    # ---- cells: sheathing panels, siding, stone, roofing. A cell is kept only if it covers real wall.
    def cell(kind,p,q,t,extra=None):
        c=mask(q)&F[p['id']]; ys,xs_=np.where(c)
        if len(ys)<26: return
        D[kind].append(P(q)+[pid[p['id']],int(xs_.min())-1,int(ys.min())-1,int(xs_.max())+2,int(ys.max())+2,round(t,3),extra or 0])
    for p in h['walls']:
        X=[q[0] for q in p['p']]; Y=[q[1] for q in p['p']]; x0,x1,y0,y1=min(X),max(X),min(Y),max(Y); s=p.get('stone'); sy=(lambda x:s[0]+(s[1]-s[0])*(x-x0)/(x1-x0)) if s else (lambda x:y1+2)
        y=y1;row=0
        while y>y0:   # sheathing 48 x 84
            pw,ph=min(110,1.22*S),min(200,2.0*S); x=x0-(pw/2 if row%2 else 0)
            while x<x1: cell('pan',p,[(x,y-ph),(x+pw,y-ph),(x+pw,y),(x,y)],.62*(y1-y)/(y1-y0+1)*(1 if p['lv']==1 else 1)+.2*(x-x0)/(x1-x0)+rnd.random()*.08); x+=pw
            y-=ph;row+=1
        x=x0;bw=p.get('board',18)
        if p.get('lap'):  # horizontal lap siding
            y=sy(x0)
            while y>y0:
                LW=2.6*S; x=x0-(row%4)*LW*.27
                while x<x1: cell('frag',p,[(x,y-9),(x+LW,y-9),(x+LW,y),(x,y)],.3+.55*(sy(x0)-y)/(y1-y0+1)+.12*(x-x0)/(x1-x0)+rnd.random()*.02,1); x+=LW
                y-=9;row+=1
        else:
            while x<x1:       # vertical board and batten, cut into lengths
                yb=sy(x+bw*1.5); y=yb
                while y>y0: cell('frag',p,[(x,max(y0,y-150)),(x+bw*3,max(y0,y-150)),(x+bw*3,y),(x,y)],.3+.3*(x-x0)/(x1-x0)+.34*(yb-y)/(y1-y0+1)+rnd.random()*.05,1); y-=150
                x+=bw*3
        if s:             # stone: uneven courses
            y=y1+3;row=0;RH=13
            while y>min(s)-1:
                x=x0-rnd.random()*20; RH=rnd.uniform(24,36) if h.get('field') else rnd.choice((10,12,14,16))
                while x<x1:
                    w=rnd.uniform(26,58) if h.get('field') else rnd.choice((16,20,25,30,36,44)); hh=RH; top=max(y-hh,sy(x+w/2)); 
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
        for j in range(t['n']): D['trim'].append(P([lerp(q[0],q[3],j/t['n']),lerp(q[0],q[3],(j+1)/t['n']),lerp(q[1],q[2],(j+1)/t['n']),lerp(q[1],q[2],j/t['n'])])+[t['z'],round(.62+.33*j/t['n']+rnd.random()*.05,3)])
    json.dump(D,open(f"{OUT}/data/{h['id']}.json",'w'),separators=(',',':'))
    print(h['id'],{k:len(D[k]) for k in('lum','pan','frag','slab','trim')},os.path.getsize(f"{OUT}/data/{h['id']}.json")//1024,'KB')
    return D
if __name__=='__main__':
    os.makedirs(OUT+'/data',exist_ok=True)
    for n in sys.argv[1:]: h=importlib.import_module(n).H; lot(h); pieces(h)
