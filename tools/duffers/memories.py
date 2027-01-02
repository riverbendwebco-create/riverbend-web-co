"""Wall of memories pictures: the pub's own posts, the drink chips cut out round, and typed band cards. Sources and permissions: demo/ole-duffers-pub/data/gallery.json"""
import cv2, numpy as np, glob
S=glob.glob('/tmp/claude-tool-results/*/')[0]+'mcp-Cloudflare_MCP-blob-'; I='/home/claude/riverbend-web-co/demo/ole-duffers-pub/i/'
def save(n,im,q=82):
    cv2.imwrite(I+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q]); w=min(560,im.shape[1]); cv2.imwrite(I+n+'-s.webp',cv2.resize(im,(w,round(im.shape[0]*w/im.shape[1])),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,78])
for n,f in (('m-bones','1798846677040-2as0z7-7b061a37'),('m-mantis','1798846654917-dhqz2b-0c422392')):
    im=cv2.imread(S+f+'.png')[:,:,:3]; im=im[70:1030,190:910]; print(n,im.shape); save(n,im,84)
# chips: fit the round edge, cut it out, bring the scanner's pink cast back to neutral
for n,f in (('m-chip-green','1798846621053-fl1pkg-9927aa5f'),('m-chip-black','1798846632461-7gxq8v-85ed3646'),('m-chip-beer','1798846643818-b8bums-7b3335be'),('m-chip-flag','1798846968105-6ips2r-ad70fa0d'),('m-chip-drink','1798846979280-vlskxc-05eb240f'),('m-chip-first','1798846990144-ljv229-d18360b8')):
    im=cv2.imread(S+f+'.png')[:,:,:3]; g=im.min(2); m=((g<236)&(im.max(2)>22)).astype(np.uint8); ok=im.max(2)>22; ys,xs=np.where(ok); # picture area
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); k,lab,st,_=cv2.connectedComponentsWithStats(m); j=1+st[1:,4].argmax(); c=max(cv2.findContours((lab==j).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)
    (x,y),(d1,d2),an=cv2.fitEllipse(cv2.convexHull(c)); print(n,round(x),round(y),round(d1),round(d2)); D=760
    M=cv2.getAffineTransform(np.float32([[x,y],[x+d1/2,y],[x,y+d2/2]]),np.float32([[D/2,D/2],[D*.995,D/2],[D/2,D*.995]])); o=cv2.warpAffine(im,M,(D,D),flags=cv2.INTER_AREA if 0 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    gx,gy=np.meshgrid(np.arange(D)-D/2+.5,np.arange(D)-D/2+.5); r=np.hypot(gx,gy)/(D/2)
    if n!='m-chip-first': w=np.percentile(o[r<.45].reshape(-1,3),88,axis=0); t=np.array([222,232,240.]); o=o*(.25+.75*t/w)
    else: l=o.mean(2,keepdims=True); o=l*np.array([1.0,1.0,1.02])*.35+(l+(o-l)*.25)*.65
    if 'black' in n or 'beer' in n: l=o.mean(2,keepdims=True); o=l+(o-l)*.35
    sh=1+.10*(-(gx+gy)/(D/2)*.7)*np.clip((r-.55)/.45,0,1); o*=sh[...,None]; o*=(1-.35*np.clip((r-.955)/.03,0,1))[...,None]
    al=np.clip((.978-r)*D/2+.5,0,1)*255; out=np.dstack([np.clip(o,0,255),al]).astype(np.uint8); save(n,out,86)
# band cards, typed from the bands' own listings (made by v2/notes.js, plain HTML)
for n in ('m-band-hot','m-band-dog','m-band-bones'): save(n,cv2.imread('/tmp/work/od/v2/n/'+n+'.png'),82)
