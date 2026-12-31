"""Packs shop.py's baked light for the web.  python shoppack.py IN OUT"""
import bpy,sys,os,numpy as np
from PIL import Image
I,O=sys.argv[1:3]
def exr(p): im=bpy.data.images.load(p); im.colorspace_settings.name='Linear Rec.709'; w,h=im.size; a=np.empty(w*h*4,'f4'); im.pixels.foreach_get(a); return a.reshape(h,w,4)[::-1,:,:3]
def enc(a): a=np.maximum(a,0); return Image.fromarray(np.clip((a/(1+a))**(1/2.2)*255+.5,0,255).astype('uint8'))
for n in ('floor','shop'):
    a=exr(f'{I}/{n}.exr')*(.50 if n=='shop' else .72); 
    if n=='shop': r,g,b=a[...,0],a[...,1],a[...,2]; m=np.clip((r/np.maximum(g,1e-4)-1.9)/1.,0,1)[...,None]*np.clip((r-.05)/.1,0,1)[...,None]; y=(a.mean(2,keepdims=True)); a=a*(1-m)+m*(y*.35+a*np.array([.42,.3,.3])) # the orange welding curtain would tint every black truck
    print(n,a.shape,np.percentile(a,[5,50,95,99.5])); im=enc(a); im.save(f'{O}/{n}.webp',quality=84,method=6)
    if n=='shop': im.resize((im.width*5//8,)*2,Image.LANCZOS).save(f'{O}/shop-m.webp',quality=80,method=6)
