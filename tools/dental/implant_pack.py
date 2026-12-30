import sys,os,glob; from PIL import Image,ImageFilter; import numpy as np
O='/home/claude/riverbend-web-co/demo/green-valley-dental/img/implant/'; os.makedirs(O,exist_ok=True); t=0
def sm(v): v=np.clip(v,0,1); return v*v*(3-2*v)
for f in sorted(glob.glob('/tmp/work/gv/f/*.png')):
    n=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGBA'); A=np.asarray(im,float)/255
    if n=='jaw':
        h,w=A.shape[:2]; x=np.linspace(0,1,w)[None]; y=np.linspace(0,1,h)[:,None]; m=sm(x/.17)*sm((1-x)/.17)*sm((1-y)/.24); A[...,3]*=m; A[...,:3]=np.clip(A[...,:3]*1.04,0,1); im=Image.fromarray((A*255).round().astype('uint8')).resize((1840,1120),Image.LANCZOS); im.save(O+'jaw.webp',quality=86,method=6)
    else:
        P=A.copy(); P[...,:3]*=P[...,3:]; q=Image.fromarray((P*255).round().astype('uint8'),'RGBA').resize((round(im.width*44/56),round(im.height*44/56)),Image.LANCZOS); B=np.asarray(q,float)/255; a=B[...,3:]; c=np.where(a>.004,B[...,:3]/np.maximum(a,.004),0)
        if n.startswith('crown'): c=np.clip(c*np.array([1.045,1.02,.965])+.012,0,1)
        Image.fromarray((np.concatenate([np.clip(c,0,1),a],2)*255).round().astype('uint8')).save(O+n+'.webp',quality=84,method=6,alpha_quality=90)
print(sum(os.path.getsize(p) for p in glob.glob(O+'*'))/1e6,'MB',len(glob.glob(O+'*')))
