"""Turns the depth maps into one small picture per layout and writes the camera positions, both for js/walk.js.
depth_pack.py <render root with zw/ and zt/>   (run with the same Python that has bpy)"""
import sys,os,json,glob,re; import numpy as np, bpy; from PIL import Image
R=sys.argv[1]; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/tds-elite-window-cleaning'); C={}
def mm(fn,q): e=np.pad(q,((0,0),(1,1),(1,1)),'edge'); return fn([e[:,1+y:e.shape[1]-1+y,1+x:e.shape[2]-1+x] for y in (-1,0,1) for x in (-1,0,1)],0)   # drop what is one sample thin (grass tips), then grow near things by one
for k in 'wt':
    Z=[]
    for f in sorted(glob.glob(f'{R}/z{k}/z*.exr')): i=bpy.data.images.load(f); i.colorspace_settings.name='Non-Color'; w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); Z.append(a.reshape(h,w,4)[::-1,:,0]); bpy.data.images.remove(i)
    Z=np.array(Z); Z[Z<.05]=250.; near=float(Z.min())*.98; q=np.clip(near/Z*255,0,255); q=mm(np.max,mm(np.max,mm(np.min,q))); n=len(Z); cols=2048//w if k=='w' else 2048//w; rows=-(-n//cols); A=np.zeros((rows*h,cols*w),np.uint8)
    for j in range(n): A[j//cols*h:j//cols*h+h,j%cols*w:j%cols*w+w]=(q[j]+.5).astype(np.uint8)
    os.makedirs(f'{D}/img/walk/{k}',exist_ok=True); f=f'{D}/img/walk/{k}/depth.png'; Image.fromarray(A,'L').save(f,optimize=True); C[k]=dict(near=round(near,4),w=w,h=h,cols=cols,aw=cols*w,ah=rows*h,cam=json.load(open(f'{R}/z{k}/cams.json'))); print(k,Z.shape,near,round(float(np.median(Z)),2),os.path.getsize(f)//1000,'KB')
p=D+'/js/walk.js'; s=open(p).read(); s=re.sub(r'/\*CAM\*/.*?/\*END\*/',lambda m:'/*CAM*/'+json.dumps(C,separators=(',',':'))+'/*END*/',s); open(p,'w').write(s)
