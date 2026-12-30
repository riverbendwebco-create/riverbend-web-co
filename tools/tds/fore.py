"""Close foreground plants from the same garden, on a clear background, for js/fore.js. python fore.py OUT"""
import sys,os,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import bpy, numpy as np, house as H
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); S,M,GL=H.build(); cam=H.camera(S)
for o in S.objects:
    if o.type not in ('LIGHT','CAMERA'): o.hide_render=True
H.cycles(S,1000,800,110,.03); S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'; S.view_settings.exposure=.85
ONLY=sys.argv[2:]
for n,parts,look,d,fov in (('a',(('hy0',0,0,1.,.4),('hy1',.75,.35,.8,2.)),(.36,0,.42),3.15,34),('b',(('bx2',0,0,1.,1.),('hy1',-.85,.25,.75,.2)),(-.3,0,.36),2.5,34),('c',(('og',0,0,1.,.3),('og',.5,.3,.85,2.2)),(.25,0,.62),2.9,34)):
    if ONLY and n not in ONLY: continue
    new=[]
    for c,x,y,s,r in parts:
        k=set(S.objects); H.inst(bpy.data.collections[c],(60+x,-60+y,0),r,s); new+=list(set(S.objects)-k)
    H.aim(cam,(60+look[0]-.35,-60-d,1.05),(60+look[0],-60,look[2]),fov); S.render.filepath=f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); print('done',n,flush=True)
    for o in new: o.hide_render=True
