"""Packs the truck film, the drawing made of characters, and the shop layers into demo/monroe-truck-equipment/img/rig.   python pack.py FRAMES_DIR SHOP_DIR   (free: opencv-python-headless, pillow)"""
import sys,os,json,glob,numpy as np,cv2
F,SH=sys.argv[1:3]; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/monroe-truck-equipment/img/rig/'); os.makedirs(O,exist_ok=True); tot=0
def w(p,im,q): global tot; os.makedirs(os.path.dirname(p),exist_ok=True); cv2.imwrite(p,im,[cv2.IMWRITE_WEBP_QUALITY,q]); tot+=os.path.getsize(p)
def chars(im,aux,cols,rows):
    """three passes: outline, structure, shading. The lines come from where the surface or the part changes"""
    H,W=aux.shape[:2]; a=aux[...,3]; m=(a>90).astype('uint8')*255; cw,ch=W/cols,H/rows; E=np.zeros((H,W),'uint8')
    for c in range(3): E|=cv2.Canny(cv2.GaussianBlur(aux[...,c],(0,0),.8),46,120)
    E[cv2.dilate(255-m,np.ones((5,5),'uint8'))>0]=0; B=cv2.morphologyEx(m,cv2.MORPH_GRADIENT,np.ones((3,3),'uint8')); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('float32')/255; g=cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA)
    def orient(e,thr):
        o=[[' ']*cols for _ in range(rows)]
        for r in range(rows):
            for c in range(cols):
                y0,y1,x0,x1=int(r*ch),int((r+1)*ch),int(c*cw),int((c+1)*cw); p=np.argwhere(e[y0:y1,x0:x1]>0)
                if len(p)<thr: continue
                y,x=p[:,0].astype(float),p[:,1].astype(float); vx,vy=x.var(),y.var(); cv=((x-x.mean())*(y-y.mean())).mean(); an=.5*np.degrees(np.arctan2(2*cv,vx-vy)); l=np.sqrt(((vx-vy)/2)**2+cv**2)*2/(vx+vy+1e-6); my=y.mean()/ch
                if l<.34: t='+'
                elif abs(an)<22: t='_' if my>.66 else '"' if my<.26 else '-'
                elif abs(an)>66: t='|'
                else: t='\\' if an>0 else '/'
                o[r][c]=t
        return [''.join(q) for q in o]
    s1=orient(B,3); s2=orient(E,4); ramp=' .:-=+*#%@'; s3=[]
    for r in range(rows):
        q=''
        for c in range(cols):
            y0,y1,x0,x1=int(r*ch),int((r+1)*ch),int(c*cw),int((c+1)*cw); k=(m[y0:y1,x0:x1]>0).mean(); v=g[y0:y1,x0:x1].mean(); q+=' ' if k<.5 else ramp[int(min(9,1+v*10.5))]
        s3.append(q)
    return ['\n'.join(s1),'\n'.join(s2),'\n'.join(s3)]
for k in 'dspt':
    fs=sorted(glob.glob(f'{F}/{k}[0-9][0-9].png'))
    if not fs or not os.path.exists(f'{F}/{k}_aux00.png'): continue
    for p in fs:
        im=cv2.imread(p); n=os.path.basename(p)[1:3]; w(f'{O}{k}/{n}.webp',cv2.resize(im,(1280,720),interpolation=cv2.INTER_AREA) if im.shape[1]!=1280 else im,80); w(f'{O}{k}/m{n}.webp',cv2.resize(im,(832,468),interpolation=cv2.INTER_AREA),74)
    im=cv2.imread(fs[0]); aux=cv2.imread(f'{F}/{k}_aux00.png',-1); J=dict(n=len(fs),L=json.load(open(f'{F}/{k}.json')),A=dict(c=196,r=58,s=chars(im,aux,196,58)),B=dict(c=112,r=33,s=chars(im,aux,112,33))); m=cv2.resize(aux[...,3],(160,90),interpolation=cv2.INTER_AREA); J['m']=''.join('1' if v>120 else '0' for v in m.flatten()); 
    x=J['m']; J['m']=''.join('%x'%int(x[i:i+4],2) for i in range(0,len(x),4)); json.dump(J,open(f'{O}{k}/map.json','w'),separators=(',',':')); tot+=os.path.getsize(f'{O}{k}/map.json'); print(k,len(fs))
    if len(sys.argv)>3: print(J['A']['s'][0]); print(J['A']['s'][1])
for l in ('far','mid','near','front'):
    p=f'{SH}/shop_{l}.png'
    if os.path.exists(p):
        im=cv2.imread(p,-1)
        if l=='far': # the floor under the columns and stands that move on their own is painted clean
            im=im[...,:3].copy(); H,W=im.shape[:2]; m=np.zeros((H,W),'uint8'); f=lambda *q:[cv2.fillPoly(m,[np.int32([(x*W/1300,y*H/812.5) for x,y in z])],255) for z in q]
            f([(172,592),(196,574),(272,574),(256,592)],[(210,684),(238,636),(388,636),(364,684)],[(1030,574),(1100,574),(1126,592),(1044,592)],[(1088,732),(1172,728),(1212,770),(1120,772)]); m=cv2.dilate(m,np.ones((7,7),'uint8')); c=cv2.inpaint(im,m,9,cv2.INPAINT_TELEA); k=cv2.GaussianBlur(m,(0,0),7)[...,None].astype('float32')/255; b=cv2.GaussianBlur(c,(0,0),9); g=np.random.default_rng(1).normal(0,1.2,(H,W,1)); im=(im*(1-k)+(b+g)*k).clip(0,255).astype('uint8')
        w(f'{O}shop_{l}.webp',cv2.resize(im,(1760,1100),interpolation=cv2.INTER_AREA),80)
print(tot/1e6,'MB')
