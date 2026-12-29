#!/usr/bin/env python3
"""Soft sky above and lawn below each home's photo, for upright phones and tablets, so one continuous landscape fills the screen.
   Writes demo/wausau-homes-preview/img/<id>_tall.webp (see-through where the photo is)."""
import cv2,numpy as np,os
D=os.path.dirname(os.path.abspath(__file__))+'/../../demo/'; UP,DN=1500,2600
def make(src,out):
    im=cv2.imread(src).astype(np.float32); H,W=im.shape[:2]; q=4; w=W//q
    def tone(r,pick):   # one clean colour, drifting slowly from left to right: real sky and real grass only, no branches or pavement
        out=[]
        for k in range(5):
            c=r[:,int(k*W/5*.8):int(k*W/5*.8+W*.36)].reshape(-1,3); v=c.mean(1); m=pick(c,v); c=c[m] if m.sum()>50 else c; out.append(np.median(c,0))
        out=np.array(out); out=out.mean(0)+(out-out.mean(0))*.35; return np.stack([np.interp(np.linspace(0,4,w),range(5),out[:,b]) for b in range(3)],1).astype(np.float32)
    top=tone(im[:260],lambda c,v:(v>np.percentile(v,55))&(c[:,0]>=c[:,1]-14)); bot=tone(im[-260:],lambda c,v:(c[:,1]>c[:,0]+12)&(c[:,1]>=c[:,2]))
    y=(np.arange((UP+H+DN)//q)*q+q/2-UP)[:,None,None]; o=np.zeros((len(y),w,3),np.float32); up=np.clip(-y/900,0,1); mean=top.mean(0)
    sky=top*(1-up*.8)+mean*(up*.8); sky=sky*(1-.20*up); k=np.clip((y-H+60)/520,0,1); k=k*k*(3-2*k); lawn=(bot*(1-k*.7)+bot.mean(0)*k*.7)*(.88-.45*k)
    o=np.where(y<H/2,sky,lawn); s=lambda v:v*v*(3-2*v); a=np.where(y<H/2,s(np.clip(1-y/170,0,1)),s(np.clip((y-H+130)/130,0,1)))*np.ones((1,w,1))
    o+=np.random.default_rng(1).normal(0,.8,o.shape); cv2.imwrite(out,np.concatenate([np.clip(o,0,255),a*255],2).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86]); print(out.split('/')[-1],os.path.getsize(out)//1024,'KB')
for h in('farm','ranch','craft','family','chalet'): make(D+f'wausau-homes-preview/img/{h}_lot.webp',D+f'wausau-homes-preview/img/{h}_tall.webp')
make(D+'home-design-construction/img/m_lot.webp',D+'wausau-homes-preview/img/modern_tall.webp')
