"""Free photo scans used by the T&D's house: real bricks, painted siding boards, leaves, asphalt and sky.
All CC0 (public domain, commercial use allowed), from ambientCG and Poly Haven:
  ambientCG  Bricks023, WoodSiding009, PaintedWood009C, LeafSet002, LeafSet014, LeafSet018, LeafSet019, LeafSet024, Road012A
  Poly Haven kloofendal_48d_partly_cloudy_puresky
AS is the folder they were downloaded to. Nothing from it ships with the website, only the finished renders."""
import os,glob,math,numpy as np,cv2
AS=os.environ.get('TDS_SCANS','/tmp/work/as')
def acg(repo,name): return f'{AS}/ambientcg-{repo}/{name}/2K-JPG/{name}_2K-JPG_'
def bricks():
    """every whole stretcher in the brick scan: its box in the picture and its height field"""
    b=acg('materials-bricks','Bricks023'); d=cv2.imread(b+'Displacement.jpg',0).astype(np.float32)/255; c=cv2.imread(b+'Color.jpg').astype(np.float32)/255
    sat=c.max(2)-c.min(2); lum=c.mean(2); m=((lum<.52)|(sat>.13)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((13,13),np.uint8)); m=cv2.erode(m,np.ones((7,7),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(m); H,W=d.shape; long=[];short=[]
    for i in range(1,n):
        x,y,w,h,a=st[i]
        if x<8 or y<8 or x+w>W-8 or y+h>H-8 or a<.72*w*h or h<70 or h>200: continue
        g=5; box=(x-g,y-g,w+2*g,h+2*g); r=w/h
        if 2.6<r<4.6: long.append(box)
        elif 1.1<r<2.2: short.append(box)
    return dict(path=b,H=H,W=W,disp=d,mask=cv2.GaussianBlur(cv2.dilate((l>0).astype(np.float32),np.ones((9,9))),(0,0),3),long=long,short=short)
def leafset(name,keep=None,simp=.006,flip=False):
    """cuts every leaf or sprig out of a scan. returns list of (outline points in leaf units: x across, y from base 0 to tip 1, uv)"""
    b=acg('atlases',name); o=cv2.imread(b+'Opacity.jpg',0); H,W=o.shape; m=(o>128).astype(np.uint8); m=cv2.erode(m,np.ones((3,3),np.uint8)); cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); out=[]
    for c in sorted(cs,key=lambda c:(cv2.boundingRect(c)[1]//(H//4),cv2.boundingRect(c)[0])):
        if cv2.contourArea(c)<W*H*.004: continue
        p=cv2.approxPolyDP(c,simp*cv2.arcLength(c,True)*.5,True)[:,0].astype(float); x,y,w,h=cv2.boundingRect(c)
        if w>h*1.25: q=np.stack([(p[:,1]-(y+h/2))/w,(x+w-p[:,0])/w],1); L=w      # lies on its side, stem to the right
        else: q=np.stack([(p[:,0]-(x+w/2))/h,(y+h-p[:,1])/h],1); L=h
        out.append((q,np.stack([p[:,0]/W,1-p[:,1]/H],1)))
    return b,[out[i] for i in keep] if keep else out
def sky(out):
    """the sky photograph with its sun disc taken out (the scene has its own sun). returns path and where the sun was"""
    os.environ.setdefault('OPENCV_IO_ENABLE_OPENEXR','1'); f=glob.glob(f'{AS}/polyhaven-hdris-pure-skies/kloofendal_48d_partly_cloudy_puresky/*2k.hdr')[0]; h=cv2.imread(f,cv2.IMREAD_ANYDEPTH|cv2.IMREAD_COLOR); l=cv2.GaussianBlur(h.max(2),(0,0),3); y,x=np.unravel_index(l.argmax(),l.shape); H,W=l.shape
    c=np.percentile(h.max(2)[:H//2],97.); s=np.minimum(1,c*1.25/np.maximum(h.max(2),1e-6)); h=h*s[...,None]; cv2.imwrite(out,h.astype(np.float32)); return out,(.5-x/W)*2*math.pi,(.5-y/H)*math.pi,float(h[:H//2].mean())
if __name__=='__main__':
    b=bricks(); print(len(b['long']),len(b['short'])); im=cv2.imread(b['path']+'Color.jpg'); [cv2.rectangle(im,(x,y),(x+w,y+h),(0,255,0),5) for x,y,w,h in b['long']]; [cv2.rectangle(im,(x,y),(x+w,y+h),(255,0,0),5) for x,y,w,h in b['short']]; cv2.imwrite('/tmp/work/bk.jpg',cv2.resize(im,(900,900)))
    for n in ('LeafSet002','LeafSet014','LeafSet018','LeafSet019','LeafSet024'): r=leafset(n)[1]; print(n,len(r),[len(k[0]) for k in r])
    print(sky('/tmp/work/sky.hdr'))
