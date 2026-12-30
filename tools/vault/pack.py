"""Turns the vault frames into the two short films and their still pictures.   python pack.py FRAMES_DIR PIC_DIR w|t    (ffmpeg, opencv)
Once the camera is through the opening only the room is left, so those frames are taken straight from the full-size picture and the film lands on it exactly."""
import sys,os,math,subprocess,numpy as np,cv2
F,P,A=sys.argv[1:4]; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/the-vault/img/'); TALL=A=='t'; W,H=(720,1280) if TALL else (1440,810); T=6.; N=144; Y1,DP=.95,9.; fov=50 if TALL else 34; vh=2*math.tan(math.radians(fov/2)); asp=W/H
def ez(t,a,b,p): t=min(1,max(0,(t-a)/(b-a))); return t**p/(t**p+(1-t)**p)
def proj(pts,t):
    y0=-(6.9 if TALL else 5.0); k=ez(t,0,3.4,2.)*.10+ez(t,2.95,T,2.5)*.90; s=1-ez(t,1.8,T-.35,2.2); c=np.array([(0. if TALL else .42)*s,y0+(Y1-y0)*k,.10*s]); g=np.array([-.10*s,(Y1+DP)*(1-s)+.4*s,0.]); f=g-c; f/=np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); o=[]
    for p in pts: d=np.array(p)-c; z=d@f; o.append([(d@r/z/(vh*asp)+.5)*W,(.5-d@u/z/vh)*H])
    return np.float32(o)
pic=cv2.imread(f'{P}/{A}x.png'); h,w=pic.shape[:2]; hh=vh*DP*1.64/2; ww=hh*asp; plane=[(-ww,Y1+DP,hh),(ww,Y1+DP,hh),(ww,Y1+DP,-hh),(-ww,Y1+DP,-hh)]; src=np.float32([[0,0],[w,0],[w,h],[0,h]])
os.makedirs(f'/tmp/work/vt/o{A}',exist_ok=True); rng=np.random.default_rng(1)
last=max(int(q[1:4]) for q in os.listdir(F) if q[0]==A and q.endswith('.png'))
def room(i): M=cv2.getPerspectiveTransform(src,proj(plane,i/24)); S=cv2.warpPerspective(pic,cv2.getPerspectiveTransform(src,proj(plane,i/24)*2),(W*2,H*2),flags=cv2.INTER_AREA); return cv2.resize(S,(W,H),interpolation=cv2.INTER_AREA)
for i in range(N+1):
    if i<=last-3: im=cv2.imread(f'{F}/{A}{i:03d}.png'); im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4); b=cv2.GaussianBlur(im,(0,0),1.1); im=cv2.addWeighted(im,1.35,b,-.35,0)
    elif i<=last: a=cv2.imread(f'{F}/{A}{i:03d}.png'); a=cv2.resize(a,(W,H),interpolation=cv2.INTER_LANCZOS4); k=(i-last+3)/4; im=cv2.addWeighted(a,1-k,room(i),k,0); print('match',i,np.abs(a.astype(int)-room(i)).mean().round(2))
    else: im=room(i)
    im=(im.astype('float32')+rng.normal(0,.55,(H,W,1))*(1 if i<N-10 else (N-i)/10)).clip(0,255).astype('uint8'); cv2.imwrite(f'/tmp/work/vt/o{A}/{i:03d}.png',im)
    if i==0: cv2.imwrite(O+f'vault-{A}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,80])
subprocess.run(['ffmpeg','-y','-v','error','-framerate','24','-i',f'/tmp/work/vt/o{A}/%03d.png','-c:v','libx264','-profile:v','high','-pix_fmt','yuv420p','-crf','25' if not TALL else '26','-preset','slow','-tune','film','-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv','-an',O+f'vault-{A}.mp4'],check=True); print(os.path.getsize(O+f'vault-{A}.mp4')/1e6,'MB')
