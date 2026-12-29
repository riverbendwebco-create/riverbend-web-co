"""Grade the renders, save them as webp for the page and write the window geometry into js/walk.js.
pack.py <render root with w/ t/ tool/>"""
import sys,os,re,json,glob; import numpy as np; from PIL import Image
from concurrent.futures import ThreadPoolExecutor as T
R=sys.argv[1]; D=os.path.join(os.path.dirname(__file__),'../../demo/tds-elite-window-cleaning'); O=D+'/img/walk'
x=np.arange(256)/255; y=x**1.10; y=y+.16*(y*y*(3-2*y)-y); LUT=(np.clip(y,0,1)*255+.5).astype(np.uint8)
def one(a):
    k,f=a; n=os.path.basename(f)[:-4]; o=f'{O}/{k}/{n}.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): return
    a=np.asarray(Image.open(f).convert('RGB')).astype(np.float32); g=a@np.array([.3,.59,.11],np.float32); a=np.clip((g[...,None]+(a-g[...,None])*1.08)*np.array([.993,.992,1.013],np.float32),0,255); a=LUT[a.astype(np.uint8)]; Image.fromarray(a).save(o,quality=74 if n[0]=='p' else 56,method=6)
for k in 'wt': os.makedirs(f'{O}/{k}',exist_ok=True)
if os.path.exists(f'{R}/card/card.png'): os.makedirs(O+'/s',exist_ok=True); one(('s',f'{R}/card/card.png'))
list(T(2).map(one,[(k,f) for k in 'wt' for f in sorted(glob.glob(f'{R}/{k}/[pm]*.png')) if '.tmp.' not in f]))
for f in glob.glob(f'{R}/tool/q*.png'): Image.open(f).save(f'{O}/{os.path.basename(f)[:-4]}.webp',quality=88,method=6)
r=lambda o:round(o,5) if isinstance(o,float) else [r(i) for i in o] if isinstance(o,list) else o
G={k:[{'panes':r(w['panes'])} for w in json.load(open(f'{R}/{k}/geo.json'))['win']] for k in 'wt' if os.path.exists(f'{R}/{k}/geo.json')}
TL=dict(q1=dict(row=.1501,w=1.045),q2=dict(row=.1499,w=.536),q3=dict(row=.0412,w=1.214))
p=D+'/js/walk.js'; s=open(p).read(); s=re.sub(r'/\*GEO\*/.*?/\*END\*/',lambda m:'/*GEO*/'+json.dumps(G,separators=(',',':'))+'/*END*/',s); s=re.sub(r'/\*TOOL\*/.*?/\*END\*/',lambda m:'/*TOOL*/'+json.dumps(TL,separators=(',',':'))+'/*END*/',s); open(p,'w').write(s)
print(len(glob.glob(O+'/w/*')),len(glob.glob(O+'/t/*')),round(sum(os.path.getsize(f) for f in glob.glob(O+'/**/*.webp',recursive=True))/1e6,2),'MB')
