"""Puts the street picture, the van frames and the planting in front together, grades them like the walk, and saves the video and its two stills.
van_pack.py <root with w/ and t/>  or  van_pack.py <root> test <w|t> <frame> <out.jpg>"""
import sys,os,glob,subprocess; import numpy as np; from PIL import Image
R=sys.argv[1]; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/tds-elite-window-cleaning/img/van'); FF=os.environ.get('FFMPEG','ffmpeg')
x=np.arange(1024)/1023; y=x**1.10; y=y+.16*(y*y*(3-2*y)-y)
def grade(a): g=a@np.array([.3,.59,.11],np.float32); a=(g[...,None]+(a-g[...,None])*1.08)*np.array([.993,.992,1.013],np.float32); return (np.interp(np.clip(a,0,1),x,y)*255+.5).astype(np.uint8)
def rgba(f,size=None): i=Image.open(f).convert('RGBA'); i=i if size is None or i.size==size else i.resize(size,Image.LANCZOS); return np.asarray(i).astype(np.float32)/255
def kit(k): p=Image.open(f'{R}/{k}/plate.png').convert('RGB'); return np.asarray(p).astype(np.float32)/255,rgba(f'{R}/{k}/fg.png',p.size),p.size
def frame(P,F,size,v):
    a=P
    if v is not None:
        s=rgba(v,size); al=s[...,3:]; c=s[...,:3]; dark=c.max(2,keepdims=True)<.02; al=np.where(dark,np.clip((al-.03)/.97,0,1)*.92,al)   # shadow only: drop the faint far haze
        a=a*(1-al)+c*al
    return grade(a*(1-F[...,3:])+F[...,:3]*F[...,3:])
if len(sys.argv)>2: k=sys.argv[3]; Image.fromarray(frame(*kit(k),f'{R}/{k}/v{int(sys.argv[4]):03d}.png')).save(sys.argv[5],quality=92); sys.exit()
os.makedirs(O,exist_ok=True)
for k in 'wt':
    P,F,size=kit(k); vs=sorted(glob.glob(f'{R}/{k}/v[0-9][0-9][0-9].png')); w,h=size[0]//2*2,size[1]//2*2
    p=subprocess.Popen([FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size[0]}x{size[1]}','-r','30','-i','-','-vf',f'crop={w}:{h}:0:0','-c:v','libx264','-preset','slow','-crf','23','-profile:v','high','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',f'{O}/{k}.mp4'],stdin=subprocess.PIPE)
    for _ in range(4): p.stdin.write(frame(P,F,size,None).tobytes())   # the empty street before it comes in
    for f in vs: im=frame(P,F,size,f); p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait(); Image.fromarray(im).save(f'{O}/{k}-end.webp',quality=80,method=6); Image.fromarray(frame(P,F,size,None)).save(f'{O}/{k}-start.webp',quality=76,method=6); print(k,len(vs),'frames',round(os.path.getsize(f'{O}/{k}.mp4')/1e6,2),'MB')
