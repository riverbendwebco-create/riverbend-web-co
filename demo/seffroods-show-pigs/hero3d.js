/* Cinematic 3D hero for Seffrood's Show Pigs. Three.js, no build step.
   The logo is the ORIGINAL artwork: its contours (img/logo-shapes.json, traced from img/logo.png by
   tools/seffrood/trace_logo.py) are extruded into real geometry, and the original PNG is the front face. */
import * as THREE from './vendor/three.module.min.js';
const SM=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},LP=(a,b,t)=>a+(b-a)*t;
export default async function start(o){
  const B=o.base,cv=o.canvas,mobile=matchMedia('(max-width:820px)').matches;
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'});
  let dpr=Math.min(devicePixelRatio||1,mobile?1.5:2);R.setPixelRatio(dpr);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.setClearColor(0x040305);
  const sc=new THREE.Scene();sc.fog=new THREE.FogExp2(0x0a0408,.028);
  const cam=new THREE.PerspectiveCamera(50,1,.1,80);
  const aniso=Math.min(8,R.capabilities.getMaxAnisotropy());
  function tex(c,rep){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
  /* assets */
  const [shapes,logoImg]=await Promise.all([fetch(B+'img/logo-shapes.json').then(r=>r.json()),new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=B+'img/logo.png'})]);
  const logoTex=new THREE.Texture(logoImg);logoTex.colorSpace=THREE.SRGBColorSpace;logoTex.anisotropy=aniso;logoTex.needsUpdate=true;
  /* floor: crisp procedural wood shavings */
  const sh=document.createElement('canvas');sh.width=sh.height=1024;{const x=sh.getContext('2d');x.fillStyle='#5f4529';x.fillRect(0,0,1024,1024);let sd=11;const r=()=>(sd=sd*16807%2147483647)/2147483647;
    const cols=['#d9b97d','#c69a5c','#e8cf9a','#a97c46','#bf9255','#f0dcae','#8c6636'];
    for(let i=0;i<9500;i++){const px=r()*1024,py=r()*1024,L=14+r()*48,w=1.4+r()*3.4,a=r()*Math.PI,cx=(r()-.5)*12,cy=(r()-.5)*12,col=i%5===0?'#33230f':cols[(r()*cols.length)|0],al=i%5===0?.45:.55+r()*.45;
      for(let dx=-1024;dx<=1024;dx+=1024)for(let dy=-1024;dy<=1024;dy+=1024){const X=px+dx,Y=py+dy;if(X<-70||X>1094||Y<-70||Y>1094)continue;x.globalAlpha=al;x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.cos(a)*L*.5+cx,Y+Math.sin(a)*L*.5+cy,X+Math.cos(a)*L,Y+Math.sin(a)*L);x.stroke()}}}
  const floorT=tex(sh,[5,14]);const floorM=new THREE.MeshStandardMaterial({map:floorT,bumpMap:floorT,bumpScale:2.2,roughness:.92,metalness:0,color:0xb9a58c});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,56),floorM);floor.rotation.x=-Math.PI/2;floor.position.set(0,0,-6);sc.add(floor);
  /* hall */
  const dark=new THREE.MeshStandardMaterial({color:0x121014,roughness:.9,metalness:.1}),steel=new THREE.MeshStandardMaterial({color:0x5a5a64,roughness:.42,metalness:.6});
  const wallM=new THREE.MeshStandardMaterial({color:0x17121a,roughness:.95});
  [[-8,0,-6,Math.PI/2],[8,0,-6,-Math.PI/2]].forEach(p=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(56,10),wallM);w.position.set(p[0],5,p[2]);w.rotation.y=p[3];sc.add(w)});
  const back=new THREE.Mesh(new THREE.PlaneGeometry(16,10),wallM);back.position.set(0,5,-27);sc.add(back);
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(16,56),new THREE.MeshStandardMaterial({color:0x0b090c,roughness:1}));ceil.rotation.x=Math.PI/2;ceil.position.set(0,9.6,-6);sc.add(ceil);
  const box=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);sc.add(b);return b};
  for(let z=14;z>-27;z-=5){box(16,.28,.22,steel,0,8.6,z);box(.22,1.3,.22,dark,-3,9,z);box(.22,1.3,.22,dark,3,9,z);const d1=box(8.6,.14,.14,steel,-4,9.0,z);d1.rotation.z=.2;const d2=box(8.6,.14,.14,steel,4,9.0,z);d2.rotation.z=-.2}
  [-6,-3,0,3,6].forEach(x=>box(.2,.3,56,steel,x,8.9,-6));
  /* arena fence: corridor of metal livestock panels, with pink LED base strip */
  const pinkEm=new THREE.MeshStandardMaterial({color:0xff1f8e,emissive:0xff1f8e,emissiveIntensity:0,roughness:.4});
  const rail=new THREE.CylinderGeometry(.035,.035,1,10),post=new THREE.CylinderGeometry(.05,.05,1.55,10),FX=4.3,Z0=11,Z1=-26,LEN=Z0-Z1;
  [-1,1].forEach(sd=>{[.32,.7,1.08,1.46].forEach(y=>{const m=new THREE.Mesh(rail,steel);m.scale.y=LEN;m.rotation.x=Math.PI/2;m.position.set(sd*FX,y,(Z0+Z1)/2);sc.add(m)});
    const ps=new THREE.InstancedMesh(post,steel,Math.floor(LEN/2.4)+1),mm=new THREE.Matrix4();for(let i=0;i<ps.count;i++){mm.setPosition(sd*FX,.78,Z0-i*2.4);ps.setMatrixAt(i,mm)}sc.add(ps);
    box(.06,.06,LEN,pinkEm,sd*(FX-.07),.09,(Z0+Z1)/2)});
  /* entrance gate frame */
  [-1,1].forEach(sd=>box(.22,3.4,.22,dark,sd*3.2,1.7,10));box(6.9,.26,.26,dark,0,3.4,10);box(6.2,.05,.05,pinkEm,0,3.22,10);
  /* industrial fixtures + light cones */
  const gradC=document.createElement('canvas');gradC.width=4;gradC.height=256;{const x=gradC.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#fff');g.addColorStop(.35,'#555');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,4,256)}
  const gradT=new THREE.CanvasTexture(gradC),fix=[];
  [7,-1,-9,-17].forEach((z,i)=>[-3.4,3.4].forEach(x=>{
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(1.5,.12,.35),new THREE.MeshBasicMaterial({color:0xfff2e0,toneMapped:false}));lamp.position.set(x,7.9,z);sc.add(lamp);
    const sp=new THREE.SpotLight(0xffe9d2,0,22,.5,.85,1.6);sp.position.set(x,7.8,z);sp.target.position.set(x*.5,0,z);sc.add(sp,sp.target);
    const cm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{op:{value:0},col:{value:new THREE.Color(0xffe4cc)}},vertexShader:'varying vec3 vN;varying vec3 vW;varying float vV;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vV=uv.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform float op;uniform vec3 col;varying vec3 vN;varying vec3 vW;varying float vV;void main(){float f=abs(dot(normalize(vN),normalize(cameraPosition-vW)));float a=pow(f,2.4)*pow(vV,1.7)*op;gl_FragColor=vec4(col*a,a);}'});
    const cone=new THREE.Mesh(new THREE.ConeGeometry(2.7,7.4,28,1,true),cm);cone.position.set(x,4.1,z);sc.add(cone);fix.push({sp,cm,lamp,i})}));
  /* pink accent points */
  const pts=[];[8,0,-8,-16].forEach(z=>[-1,1].forEach(sd=>{const p=new THREE.PointLight(0xff1f8e,0,9,1.7);p.position.set(sd*3.6,1.1,z);sc.add(p);pts.push(p)}));
  const hemi=new THREE.HemisphereLight(0x3a2030,0x120a0c,.0);sc.add(hemi);
  /* banners (original logo on black fabric with pink edge) */
  const bc=document.createElement('canvas');bc.width=512;bc.height=1152;{const x=bc.getContext('2d');x.fillStyle='#0b0a0c';x.fillRect(0,0,512,1152);const g=x.createLinearGradient(0,0,0,1152);g.addColorStop(0,'rgba(255,31,142,.25)');g.addColorStop(1,'rgba(255,31,142,0)');x.fillStyle=g;x.fillRect(0,0,512,1152);
    x.strokeStyle='#ff1f8e';x.lineWidth=10;x.strokeRect(10,10,492,1132);const s=410/logoImg.width;x.drawImage(logoImg,51,300,logoImg.width*s,logoImg.height*s)}
  const bt=tex(bc),bm=new THREE.MeshStandardMaterial({map:bt,emissiveMap:bt,emissive:0xffffff,emissiveIntensity:0,roughness:.85,side:THREE.DoubleSide});
  [[6.9,5],[6.9,-3],[6.9,-12],[6.9,-20]].forEach(([x,z])=>[-1,1].forEach(sd=>{const b=new THREE.Mesh(new THREE.PlaneGeometry(1.5,3.4),bm);b.position.set(sd*x,4.3,z);b.rotation.y=-sd*Math.PI/2;sc.add(b);box(.04,.04,1.7,steel,sd*(x-.02),6.05,z)}));
  /* THE LOGO: extruded original contours + original art on the front face */
  const LH=4.2,K=LH/shapes.h,toV=p=>new THREE.Vector2(p[0]*K-shapes.w*K/2,-(p[1]*K-shapes.h*K/2));
  const inside=(pt,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){if(((poly[i][1]>pt[1])!==(poly[j][1]>pt[1]))&&pt[0]<(poly[j][0]-poly[i][0])*(pt[1]-poly[i][1])/(poly[j][1]-poly[i][1])+poly[i][0])c=!c}return c};
  function mk(list,mat){const g=new THREE.Group(),outs=list.filter(c=>!c.hole).map(c=>({c,s:new THREE.Shape(c.pts.map(toV))})),holes=list.filter(c=>c.hole);
    holes.forEach(h=>{const f=outs.filter(o=>inside(h.pts[0],o.c.pts)).sort((a,b)=>a.c.pts.length-b.c.pts.length)[0];if(f)f.s.holes.push(new THREE.Path(h.pts.map(toV)))});
    const eg=new THREE.ExtrudeGeometry(outs.map(o=>o.s),{depth:.1,bevelEnabled:true,bevelThickness:.015,bevelSize:.004,bevelSegments:2,curveSegments:2});const m=new THREE.Mesh(eg,mat);g.add(m);return g}
  const logo=new THREE.Group();logo.position.set(0,3.75,-9);
  const pigM=new THREE.MeshStandardMaterial({color:0xff1f8e,roughness:.3,metalness:.45,emissive:0xff1f8e,emissiveIntensity:0}),txtM=new THREE.MeshStandardMaterial({color:0xcfcfd4,roughness:.4,metalness:.6,emissive:0x000000,emissiveIntensity:0});
  const body=new THREE.Group();body.add(mk(shapes.pig,pigM),mk(shapes.text,txtM));body.position.z=-.1;body.scale.set(.994,.994,1);logo.add(body);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(shapes.w*K,shapes.h*K),new THREE.MeshBasicMaterial({map:logoTex,transparent:true,toneMapped:false,fog:false,depthWrite:false,color:0x000000}));face.position.z=.0455;logo.add(face);
  const sweepC=document.createElement('canvas');sweepC.width=256;sweepC.height=4;{const x=sweepC.getContext('2d'),g=x.createLinearGradient(0,0,256,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,4)}
  const sweepM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sweepC),alphaMap:null,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,opacity:0});
  const sweep=new THREE.Mesh(new THREE.PlaneGeometry(1.1,LH*1.1),sweepM);sweep.position.z=.06;sweep.rotation.z=-.18;logo.add(sweep);
  [-1.5,1.5].forEach(x=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,5.9,6),steel);c.position.set(x,3.5,-.1);logo.add(c)});
  const logoSp=new THREE.SpotLight(0xfff0f6,0,16,.45,.9,1.4);logoSp.position.set(0,8,-1);logoSp.target=logo;sc.add(logoSp);
  const rim=new THREE.PointLight(0xff1f8e,0,10,1.6);rim.position.set(0,3.75,-11.5);sc.add(rim);
  const sw=new THREE.SpotLight(0xffd6ea,0,20,.5,.6,1.2);sw.position.set(-6,4.5,-3);sw.target=logo;sc.add(sw);
  sc.add(logo);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(4.2,48),new THREE.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,31,142,.85)');g.addColorStop(1,'rgba(255,31,142,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})(),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));pool.rotation.x=-Math.PI/2;pool.position.set(0,.02,-9);sc.add(pool);
  /* haze particles */
  const N=mobile?420:900,pp=new Float32Array(N*3);for(let i=0;i<N;i++){pp[i*3]=(Math.random()-.5)*12;pp[i*3+1]=Math.random()*8.5;pp[i*3+2]=14-Math.random()*40}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const dc=document.createElement('canvas');dc.width=dc.height=32;{const x=dc.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32)}
  const dust=new THREE.Points(pg,new THREE.PointsMaterial({map:new THREE.CanvasTexture(dc),size:.11,transparent:true,opacity:0,depthWrite:false,color:0xffd9ec,blending:THREE.AdditiveBlending,sizeAttenuation:true}));sc.add(dust);
  /* end board: the latest published gallery entry becomes the centerpiece */
  const board=new THREE.Group();board.position.set(0,2.3,-23.6);sc.add(board);
  const bw=6.4,bh=bw*1462/2400,frame=new THREE.Mesh(new THREE.BoxGeometry(bw+.3,bh+.3,.16),new THREE.MeshStandardMaterial({color:0x0c0b0d,roughness:.6,metalness:.5}));board.add(frame);
  const pic=new THREE.Mesh(new THREE.PlaneGeometry(bw,bh),new THREE.MeshBasicMaterial({color:0x000000,toneMapped:false,fog:false}));pic.position.z=.09;board.add(pic);
  const edge=new THREE.Mesh(new THREE.BoxGeometry(bw+.42,bh+.42,.05),pinkEm);edge.position.z=-.07;board.add(edge);
  const bsp=new THREE.SpotLight(0xffffff,0,16,.5,.8,1.4);bsp.position.set(0,8,-15);bsp.target=board;sc.add(bsp);
  let picOn=0;fetch(o.data).then(r=>r.json()).then(d=>{const E=d.entries.filter(e=>!e.hidden&&new Date(e.publishedAt)<=new Date(Date.now()+864e5)),p=E.slice().sort((a,b)=>(b.publishedAt||'').localeCompare(a.publishedAt||'')||(b.capturedAt||'').localeCompare(a.capturedAt||''));
    const e=d.site.featuredId&&E.find(x=>x.id===d.site.featuredId)||p[0];if(!e)return;const m=e.media[0],id=m.type==='video'?null:m.id,u=id?B+'media/web/'+id+'-1280.webp':B+m.poster;
    const im=new Image();im.onload=()=>{const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;t.needsUpdate=true;pic.material.map=t;pic.material.needsUpdate=true;picOn=1;const a=im.width/im.height;pic.scale.set(1,(bw/a)/bh,1);o.onBoard&&o.onBoard()};im.src=u}).catch(()=>{});
  /* ---- state ---- */
  let W=1,H=1,px=0,py=0,pxs=0,pys=0;
  function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(w===W&&h===H)return;W=w;H=h;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.8?64:w/h<1.2?56:48;cam.updateProjectionMatrix()}
  function frame_(t,s){
    const te=Math.max(t,Math.min(1,s*6)*4),e=x=>x*x*(3-2*x);
    /* lights come on in sequence */
    fix.forEach(f=>{const k=SM(.5+f.i*.22,1.7+f.i*.22,te);f.sp.intensity=k*260;f.cm.uniforms.op.value=k*.5;f.lamp.material.color.setScalar(.15+.85*k)});
    const pk=SM(1.2,2.7,te);pts.forEach(p=>p.intensity=pk*55);pinkEm.emissiveIntensity=pk*1.5;bm.emissiveIntensity=SM(1.4,2.9,te)*.55;hemi.intensity=.18+.5*SM(.4,2.4,te);
    dust.material.opacity=SM(.9,2.6,te)*.55;fog_(te);
    /* logo: edges first, then sweep, then full colour */
    const edgeK=SM(1.6,2.4,te),sweepT=SM(2.35,3.4,te),fullK=SM(2.7,3.5,te);
    pigM.emissiveIntensity=.12+.25*edgeK;rim.intensity=edgeK*30;logoSp.intensity=SM(2.2,3.4,te)*300;pool.material.opacity=SM(2.2,3.6,te)*.55;
    sw.intensity=Math.sin(Math.PI*sweepT)*420;sw.position.x=LP(-7,7,sweepT);
    const fc=Math.min(1,fullK*1.0);face.material.color.setScalar(fc);
    sweep.position.x=LP(-2.8,2.8,sweepT);sweepM.opacity=Math.sin(Math.PI*sweepT)*.55*(1-fullK*.3);
    /* camera: walk in, settle low; then scroll carries it on through the arena */
    const ti=e(Math.min(1,t/3.4)),zi=LP(15.5,4.4,ti),zs=LP(4.4,-14.6,e(s));
    const z=zi+(zs-4.4);cam.position.set(pxs*.35,LP(1.7,1.3,ti)+s*.2,z);
    const look=new THREE.Vector3(pxs*.2,LP(2.2,LP(2.2,1.5,e(Math.min(1,s*1.4))),1)-pys*.2,z-LP(14,9,ti)-s*3);
    const tgt=LP(1.6,2.2,ti);look.y=LP(LP(tgt,1.5,e(Math.min(1,s*1.5))),2.3,SM(.62,.95,s));cam.lookAt(look);
    logo.position.y=3.75+Math.sin(t*.8)*.02+SM(.12,.6,s)*3.4;
    bsp.intensity=SM(.55,.9,s)*(picOn?520:180);pic.material.color.setScalar(picOn?SM(.5,.85,s):0);edge.material.emissiveIntensity=SM(.5,.9,s)*2.5;
    dust.position.z=(t*.15)%2;
  }
  function fog_(te){sc.fog.density=LP(.05,.027,SM(.5,2.8,te))}
  let t0=performance.now(),manual=false,t=0,S=0,run=false,slow=0,fc=0,last=0;
  function draw(){size();pxs+=(px-pxs)*.06;pys+=(py-pys)*.06;frame_(t,S);R.render(sc,cam)}
  function loop(now){if(!run)return;requestAnimationFrame(loop);if(!manual)t=(now-t0)/1000;if(last){const dt=now-last;if(fc++>20&&fc<140){slow+=dt>40?1:0;if(fc===139&&slow>70&&dpr>1){dpr=1;R.setPixelRatio(1);W=0}}}last=now;draw()}
  addEventListener('pointermove',e=>{px=(e.clientX/innerWidth-.5)*2;py=(e.clientY/innerHeight-.5)*2},{passive:true});
  size();draw();
  return{play(){if(run)return;run=true;last=0;requestAnimationFrame(loop)},pause(){run=false},setScroll(s){S=s},get t(){return t},
    seek(tt,ss,w,h){manual=true;t=tt;S=ss;if(w){cv.style.width=w+'px';cv.style.height=h+'px'}W=0;draw()},still(){manual=true;t=4;S=0;draw()},front(){manual=true;t=4;S=0;size();sc.fog.density=0;cam.fov=22;cam.updateProjectionMatrix();cam.position.set(0,3.75,-9+11);cam.lookAt(0,3.75,-9);R.render(sc,cam)},renderer:R};
}
