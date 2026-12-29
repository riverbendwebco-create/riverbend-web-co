import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0]); import house as H, bpy
t=time.time(); S,M,GL=H.build(); print('build',time.time()-t,flush=True); cam=H.camera(S)
V=dict(a=((-3.5,-13.5,1.7),(-.4,0,2.3),40),b=((3.5,-4.45,1.98),(3.5,-1.6,1.98),40),c=((9.3,-3.6,1.7),(5.6,.8,1.8),44),d=((8.95,3.25,1.95),(6,3.25,1.95),40),e=((9.6,11.6,1.75),(4.6,8.4,1.7),44),f=((3.35,12.3,1.65),(3.35,8.6,1.65),40),g=((8.5,18.,2.0),(0.,8.6,2.2),42),h=((4.6,-4.6,1.0),(3.4,-2.4,.6),35),i=((8.6,-3.4,1.25),(6.1,-1.5,.95),34),j=((4.7,-3.3,1.55),(4.75,-1.6,1.25),38),k=((9.4,2.0,1.2),(6.6,4.6,.6),40))
ST=dict(clean=0,dirty=1,soap=2)
for a in sys.argv[5:]:
    for k in H.WIN: GL[k].node_tree.nodes['state'].outputs[0].default_value=ST[a]
w,h,spp=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); H.cycles(S,w,h,spp)
for k in sys.argv[1]:
    H.aim(cam,*V[k]); t=time.time(); S.render.filepath=f'/tmp/work/tdr/try_{k}{(sys.argv[5:] or [""])[0]}.png'; bpy.ops.render.render(write_still=True); print(k,round(time.time()-t,1),flush=True)
