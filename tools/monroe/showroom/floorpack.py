"""Packs floor.py's pictures for the web: light from 0 to a lot, squeezed into ordinary pictures.  python floorpack.py IN OUT"""
import bpy,sys,os,shutil,numpy as np
from PIL import Image
I,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
def exr(p): im=bpy.data.images.load(p); w,h=im.size; a=np.empty(w*h*4,'f4'); im.pixels.foreach_get(a); return a.reshape(h,w,4)[::-1,:,:3]
def enc(a,g=1.): a=np.maximum(a*g,0); return Image.fromarray(np.clip((a/(1+a))**(1/2.2)*255+.5,0,255).astype('uint8'))
G=dict(shop=1.,day=1.,yard=1.,penv=1.,denv=1.)
for n in G:
    f=f'{I}/{n}.exr'
    if not os.path.exists(f): print('missing',n); continue
    im=enc(exr(f),G[n])
    if n in('penv','denv'): im.resize((512,256),Image.LANCZOS).save(f'{O}/{n}.webp',lossless=True)
    else:
        im.save(f'{O}/{n}.webp',quality=86 if n!='day' else 82,method=6)
        if n=='shop': im.resize((1800,round(1800*im.height/im.width)),Image.LANCZOS).save(f'{O}/shop-m.webp',quality=84,method=6)
    print(n,im.size)
if os.path.exists(I+'/floor.json'): shutil.copy(I+'/floor.json',O)
