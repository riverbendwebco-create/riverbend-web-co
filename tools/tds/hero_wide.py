"""Extends the approved hero picture past its edges so it can sit fully below the header and still fill the screen.
The picture itself is untouched; the margins are its own edges, stretched, softened and faded to black."""
import cv2, numpy as np, os
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/tds-elite-window-cleaning/img/')
W,H=2240,1260; a=np.asarray(Image.open(D+'hero-brand.webp').convert('RGB').crop((12,6,3312,1862)).resize((W,H),Image.LANCZOS)).astype(np.float32)
L=int(W*.4); T=int(H*.25); B=int(H*.1)
def side(s): m=cv2.resize(s[:,::-1],(L,H),interpolation=cv2.INTER_CUBIC); return m
o=np.concatenate([side(a[:,:int(W*.15)]),a,side(a[:,int(W*.8):])],1)
top=np.repeat(o[:14].mean(0,keepdims=True),T,0); bot=np.repeat(o[-14:].mean(0,keepdims=True),B,0)
o=np.concatenate([top,o,bot],0); h,w=o.shape[:2]
y,x=np.mgrid[0:h,0:w].astype(np.float32); d=np.maximum.reduce([(T-y)/T*1.0,(y-(T+H))/B,(L-x)/L,(x-(L+W))/L]).clip(0,1)   # 0 on the picture, 1 at the outer edge
b1=cv2.GaussianBlur(o,(0,0),9); b2=cv2.GaussianBlur(o,(0,0),46)
k=lambda e0,e1:(lambda t:t*t*(3-2*t))(((d-e0)/(e1-e0)).clip(0,1))[...,None]
o=o*(1-k(0,.07))+b1*k(0,.07); o=o*(1-k(.05,.4))+b2*k(.05,.4); bk=np.array([5,15,26],np.float32); o=o*(1-k(.08,.85))+bk*k(.08,.85)
o+=np.random.default_rng(1).normal(0,1.1,(h,w,1))*(d[...,None]>0)
o[T:T+H,L:L+W]=a
Image.fromarray(o.clip(0,255).astype(np.uint8)).save(D+'hero-wide.webp',quality=84,method=6); print(w,h,os.path.getsize(D+'hero-wide.webp')//1024,'KB')
