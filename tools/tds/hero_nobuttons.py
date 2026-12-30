"""Takes the two painted buttons out of img/hero-wide.webp (the page puts real ones there). Run once on the art that hero_wide.py makes: python hero_nobuttons.py FILE"""
import sys; from PIL import Image; import numpy as np
f=sys.argv[1]; im=Image.open(f).convert('RGB'); W,H=im.size; bx,by,bw,bh=W*40/180,H*25/135,W/1.8,H/1.35; A=np.asarray(im).astype(float)
x0,x1=int(bx+bw*.325)-60,int(bx+bw*.685)+40; y0,y1=int(by+bh*.722)-14,int(by+bh*.815)+30
k=np.ones(121)/121; sm=lambda r:np.stack([np.convolve(np.pad(r[:,c],60,mode='edge'),k,'valid') for c in range(3)],1)
T,B=sm(np.median(A[y0-4:y0+4,x0:x1],0)),sm(np.median(A[y1-6:y1+6,x0:x1],0)); t=np.linspace(0,1,y1-y0)[:,None,None]; t=t*t*(3-2*t); P=T[None]*(1-t)+B[None]*t+np.random.default_rng(1).normal(0,1.1,(y1-y0,x1-x0))[...,None]
r=lambda n,a,b:np.clip(np.minimum(np.arange(n)/a,np.arange(n)[::-1]/b),0,1); s=lambda v:v*v*(3-2*v); m=(s(r(y1-y0,9,14))[:,None]*s(r(x1-x0,38,44))[None])[...,None]
A[y0:y1,x0:x1]=A[y0:y1,x0:x1]*(1-m)+P*m; Image.fromarray(A.clip(0,255).astype('uint8')).save(f,quality=90,method=6)
