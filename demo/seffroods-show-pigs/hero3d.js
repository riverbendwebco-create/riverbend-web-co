/* Cinematic 3D hero for Seffrood's Show Pigs. Three.js, no build step.
   The logo is the ORIGINAL artwork: its contours (img/logo-shapes.json, traced from img/logo.png by
   tools/seffrood/trace_logo.py) are extruded into real geometry, and the original PNG is the front face. */
import * as THREE from './vendor/three.module.min.js';
const SM=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},LP=(a,b,t)=>a+(b-a)*t;
export default async function start(o){
  const B=o.base,cv=o.canvas,mobile=matchMedia('(max-width:820px)').matches;
  let lost=null,run=false;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();run=false;if(lost)lost()});
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'});
  let dpr=Math.min(devicePixelRatio||1,mobile?1.5:2);R.setPixelRatio(dpr);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.setClearColor(0x040305);
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false; /* nothing that casts a shadow moves, so shadows are drawn once */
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
  /* a small lit room for metal to reflect: dark hall, cool roof lights, warm floor, a little pink from the ring */
  {const es=new THREE.Scene(),q=(w,h,c,k,x,y,z,rx,ry)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);es.add(m)};
    q(40,40,0x4a3320,.35,0,-3,0,Math.PI/2);q(40,40,0x0c0a0e,1,0,9,0,Math.PI/2);[-9,-3,3,9].forEach(z=>[-3.4,3.4].forEach(x=>q(1.3,.8,0xfff0dd,9,x,7,z,Math.PI/2)));[-1,1].forEach(d=>{q(40,8,0x15101a,1,d*10,1,0,0,Math.PI/2);q(40,.35,0xff1f8e,1.3,d*9.6,-2.6,0,0,Math.PI/2)});
    const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromScene(es,.03).texture;pm.dispose()}
  const zinc=new THREE.MeshStandardMaterial({color:0xaeb1b8,roughness:.36,metalness:.92,envMapIntensity:.85}),paint=new THREE.MeshStandardMaterial({color:0x2b2b31,roughness:.5,metalness:.35,envMapIntensity:.7}),alu=new THREE.MeshStandardMaterial({color:0x83868d,roughness:.44,metalness:.85,envMapIntensity:.8});
  [dark,steel].forEach(m=>m.envMapIntensity=.35);
  /* several shapes joined into one, so a whole panel or lamp is a single draw */
  const join=L=>{const P=[],N=[],U=[],I=[];let o=0;L.forEach(g=>{const n=g.attributes.position.count,ix=g.index?g.index.array:null;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);U.push(...g.attributes.uv.array);for(let i=0,m=ix?ix.length:n;i<m;i++)I.push((ix?ix[i]:i)+o);o+=n;g.dispose()});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g};
  const cyl=(r,h,x,y,z,ax,n)=>{const g=new THREE.CylinderGeometry(r,r,h,n||12);if(ax==='x')g.rotateZ(Math.PI/2);if(ax==='z')g.rotateX(Math.PI/2);return g.translate(x,y,z)},cube=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
  const rb=document.createElement('canvas');rb.width=128;rb.height=4;{const x=rb.getContext('2d'),g=x.createLinearGradient(0,0,128,0);g.addColorStop(0,'#444');g.addColorStop(.62,'#444');g.addColorStop(.7,'#fff');g.addColorStop(.84,'#fff');g.addColorStop(.92,'#444');g.addColorStop(1,'#444');x.fillStyle=g;x.fillRect(0,0,128,4)}
  const rib=new THREE.CanvasTexture(rb);rib.wrapS=rib.wrapT=THREE.RepeatWrapping;rib.repeat.set(186,1);rib.anisotropy=aniso; /* ribbed barn steel */
  const wallM=new THREE.MeshStandardMaterial({color:0x1b1520,roughness:.9,metalness:.05,bumpMap:rib,bumpScale:3,envMapIntensity:.25});
  [[-8,0,-6,Math.PI/2],[8,0,-6,-Math.PI/2]].forEach(p=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(56,10),wallM);w.position.set(p[0],5,p[2]);w.rotation.y=p[3];sc.add(w)});
  const back=new THREE.Mesh(new THREE.PlaneGeometry(16,10),wallM);back.position.set(0,5,-27);sc.add(back);
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(16,56),new THREE.MeshStandardMaterial({color:0x0b090c,roughness:1}));ceil.rotation.x=Math.PI/2;ceil.position.set(0,9.6,-6);sc.add(ceil);
  const box=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);sc.add(b);return b};
  for(let z=14;z>-27;z-=5){box(16,.28,.22,steel,0,8.6,z);box(.22,1.3,.22,dark,-3,9,z);box(.22,1.3,.22,dark,3,9,z);const d1=box(8.6,.14,.14,steel,-4,9.0,z);d1.rotation.z=.2;const d2=box(8.6,.14,.14,steel,4,9.0,z);d2.rotation.z=-.2}
  [-6,-3,0,3,6].forEach(x=>box(.2,.3,56,steel,x,8.9,-6));
  /* show ring: separate steel livestock panels. Each one is a rounded tube frame with evenly sized rails that end in the frame,
     a middle upright, feet and hinge pins, and the next panel starts where it stops. Nothing runs past an end post. */
  const pinkEm=new THREE.MeshStandardMaterial({color:0xff1f8e,emissive:0xff1f8e,emissiveIntensity:0,roughness:.4});
  const FX=4.3,Z0=11,PL=3,GAP=.075,PN=12,PH=1.42,FT=.12;
  function panel(L){const rf=.0255,rr=.0185,rad=.13,a=-L/2+rf,b=L/2-rf,y0=FT+rf,y1=PH-rf,c=new THREE.CurvePath(),v=(x,y)=>new THREE.Vector3(x,y,0),ln=(p,q)=>c.add(new THREE.LineCurve3(p,q)),bend=(p,m,q)=>c.add(new THREE.QuadraticBezierCurve3(p,m,q));
    ln(v(a+rad,y0),v(b-rad,y0));bend(v(b-rad,y0),v(b,y0),v(b,y0+rad));ln(v(b,y0+rad),v(b,y1-rad));bend(v(b,y1-rad),v(b,y1),v(b-rad,y1));ln(v(b-rad,y1),v(a+rad,y1));bend(v(a+rad,y1),v(a,y1),v(a,y1-rad));ln(v(a,y1-rad),v(a,y0+rad));bend(v(a,y0+rad),v(a,y0),v(a+rad,y0));
    const G=[new THREE.TubeGeometry(c,mobile?72:120,rf,mobile?8:12,true)];
    for(let i=1;i<=4;i++)G.push(cyl(rr,b-a,0,LP(y0,y1,i/5),0,'x')); /* four rails, the same tube, cut to the frame */
    G.push(cyl(rr,y1-y0,0,(y0+y1)/2,.034)); /* middle upright sits just behind the rails */
    [a,b].forEach(x=>{G.push(cyl(rf*1.04,FT+rad,x,(FT+rad)/2,0));G.push(cube(.1,.012,.2,x,.006,0));[.42,1.12].forEach(y=>G.push(cyl(rf*1.35,.07,x,y,0)))});
    return join(G)}
  const runs=[];for(let i=0;i<PN;i++)[-1,1].forEach(sd=>runs.push([sd*FX,Z0-PL/2-i*(PL+GAP),Math.PI/2]));
  const Zend=Z0-PN*(PL+GAP)+GAP,bw=(2*FX-.16-2*GAP)/3;
  const place=(g,m,L)=>{const im=new THREE.InstancedMesh(g,m,L.length),o=new THREE.Object3D();L.forEach((p,i)=>{o.position.set(p[0],p[3]||0,p[1]);o.rotation.set(0,p[2],0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=im.receiveShadow=true;im.frustumCulled=false;sc.add(im);return im};
  const ends=[-1,0,1].map(k=>[k*(bw+GAP),Zend-.04,0]);place(panel(PL),zinc,runs);place(panel(bw),zinc,ends);
  const pins=[];for(let i=0;i<=PN;i++)[-1,1].forEach(sd=>pins.push([sd*FX,Z0+GAP/2-i*(PL+GAP),0]));place(join([cyl(.011,.2,0,.42,0),cyl(.011,.2,0,1.12,0),cyl(.02,.03,0,.53,0),cyl(.02,.03,0,1.23,0)]),alu,pins);
  /* slim pink light clipped under each panel's bottom tube, shorter than the panel */
  const led=L=>cyl(.011,L-.42,0,FT-.012,.012,'x',8);[[led(PL),runs],[led(bw),ends]].forEach(q=>{const m=place(q[0],pinkEm,q[1]);m.castShadow=m.receiveShadow=false});
  /* entrance gate frame */
  [-1,1].forEach(sd=>box(.22,3.4,.22,dark,sd*3.2,1.7,10));box(6.9,.26,.26,dark,0,3.4,10);box(6.2,.05,.05,pinkEm,0,3.22,10);
  /* roof lights. Two kinds, both hung from the steel: floodlights on yokes, turned toward the banners, and round high-bays over the ring.
     Every beam starts at its own lens and leaves in the direction the lamp is facing. */
  const BZ=[5,-3,-12,-20],FZ=[3.7,-4.35,-13.3,-21.3],LX=3.6,LY=6.05,LS=1.42,fix=[];
  const lensC=document.createElement('canvas');lensC.width=192;lensC.height=128;{const x=lensC.getContext('2d');x.fillStyle='#8d857a';x.fillRect(0,0,192,128);for(let i=0;i<6;i++)for(let j=0;j<4;j++){const cx=16+i*32,cy=16+j*32,g=x.createRadialGradient(cx,cy,1,cx,cy,15);g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#fff3df');g.addColorStop(1,'#a89a86');x.fillStyle=g;x.beginPath();x.arc(cx,cy,14,0,7);x.fill()}}
  const lensT=tex(lensC),bayC=document.createElement('canvas');bayC.width=bayC.height=160;{const x=bayC.getContext('2d');x.fillStyle='#8d857a';x.fillRect(0,0,160,160);for(const [n,q] of [[1,0],[8,30],[16,60]])for(let i=0;i<n;i++){const a=i/n*6.283,cx=80+Math.cos(a)*q,cy=80+Math.sin(a)*q,g=x.createRadialGradient(cx,cy,1,cx,cy,11);g.addColorStop(0,'#fff');g.addColorStop(.5,'#fff3df');g.addColorStop(1,'rgba(168,154,134,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,11,0,7);x.fill()}}
  const bayT=tex(bayC),W0=.62,H0=.42;
  /* floodlight, lens facing +z */
  const fins=[];for(let i=0;i<11;i++)fins.push(cube(.012,H0-.07,.085,-W0/2+.06+i*(W0-.12)/10,0,-.115));
  const floodBody=join([cube(W0,H0,.1,0,0,-.03),cube(W0-.06,H0-.05,.02,0,0,-.078),...fins,cube(.2,.13,.07,0,0,-.17),cube(W0+.03,.028,.05,0,H0/2+.002,.035),cube(W0+.03,.028,.05,0,-H0/2-.002,.035),cube(.028,H0+.03,.05,-W0/2-.002,0,.035),cube(.028,H0+.03,.05,W0/2+.002,0,.035),cube(W0+.03,.012,.13,0,H0/2+.02,.1)]);
  const yoke=join([cube(.014,.4,.05,-W0/2-.045,.18,0),cube(.014,.4,.05,W0/2+.045,.18,0),cube(W0+.104,.014,.05,0,.385,0),cyl(.03,.03,-W0/2-.055,0,0,'x'),cyl(.03,.03,W0/2+.055,0,0,'x'),cyl(.016,.16,0,.46,0),cube(.09,.07,.09,0,.55,0),cyl(.055,.07,0,.62,0,'x')]);
  const bayBody=join([cyl(.27,.07,0,0,0,'y',36),cyl(.2,.05,0,.06,0,'y',30),cyl(.1,.12,0,.14,0,'y',20),...Array.from({length:18},(_,i)=>cube(.012,.1,.1,.2,.085,0).rotateY(i/18*6.283)),new THREE.TorusGeometry(.262,.014,8,40).rotateX(Math.PI/2).translate(0,-.036,0),new THREE.TorusGeometry(.035,.007,6,16).translate(0,.23,0),cyl(.006,1.75,0,1.12,0,'y',6)]);
  const glow=(m)=>new THREE.MeshBasicMaterial({map:m,toneMapped:false,color:0x111111});
  /* lighting rail each side: a steel pipe hung from the roof on drop rods, with the power cable tied along it */
  const drops=[];for(let z=10;z>-26;z-=5)drops.push(cyl(.012,1.55,0,LY+.88+.78,z,'y',6),cube(.07,.1,.07,0,LY+.9,z));
  const pipe=join([cyl(.03,37,0,LY+.88,-7.5,'z',14),cyl(.011,37,.036,LY+.9,-7.5,'z',6),...drops]);[-1,1].forEach(sd=>{const m=new THREE.Mesh(pipe,alu);m.position.x=sd*LX;sc.add(m)});
  FZ.forEach((z,i)=>{[-1,1].forEach(sd=>{
      const g=new THREE.Group(),aim=new THREE.Vector3(sd*6.9,4.15,BZ[i]);g.position.set(sd*LX,LY,z);g.scale.setScalar(LS);
      /* the yoke hangs straight down and only turns; the lamp tilts inside it */
      const d=aim.clone().sub(g.position),yaw=Math.atan2(d.x,d.z),pitch=Math.atan2(-d.y,Math.hypot(d.x,d.z));g.rotation.y=yaw;
      const yk=new THREE.Mesh(yoke,alu),head=new THREE.Group();head.rotation.x=pitch;const bd=new THREE.Mesh(floodBody,paint),lm=glow(lensT),ln=new THREE.Mesh(new THREE.PlaneGeometry(W0-.03,H0-.03),lm);ln.position.z=.024;head.add(bd,ln);g.add(yk,head);sc.add(g);
      const sp=new THREE.SpotLight(0xffead2,0,15,.46,.7,1.7);sp.position.copy(g.position).addScaledVector(d.clone().normalize(),.16);sp.target.position.copy(aim);sp.castShadow=!mobile;sp.shadow.mapSize.set(1024,1024);sp.shadow.camera.near=.4;sp.shadow.camera.far=14;sp.shadow.bias=-.0006;sp.shadow.normalBias=.02;sp.shadow.radius=3;sc.add(sp,sp.target);fix.push({sp,lm,i,k:175})});
    const b=new THREE.Group(),bm2=glow(bayT),dsk=new THREE.Mesh(new THREE.CircleGeometry(.25,40),bm2);dsk.rotation.x=Math.PI/2;dsk.position.y=-.037;b.add(new THREE.Mesh(bayBody,paint),dsk);b.scale.setScalar(1.25);b.position.set(0,6.9,z-1.2);sc.add(b);
    const sp=new THREE.SpotLight(0xfff0dc,0,17,.72,.9,1.5);sp.position.set(0,6.83,z-1.2);sp.target.position.set(0,0,z-1.2);sp.castShadow=i<2&&!mobile;sp.shadow.mapSize.set(1024,1024);sp.shadow.camera.near=.5;sp.shadow.camera.far=10;sp.shadow.bias=-.0006;sp.shadow.normalBias=.02;sp.shadow.radius=4;sc.add(sp,sp.target);fix.push({sp,lm:bm2,i,k:250})});
  /* pink accent points */
  const pts=[];[4,-13].forEach(z=>[-1,1].forEach(sd=>{const p=new THREE.PointLight(0xff1f8e,0,11,1.5);p.position.set(sd*3.9,.35,z);sc.add(p);pts.push(p)}));
  const hemi=new THREE.HemisphereLight(0x4a3a48,0x2c1d16,.0);sc.add(hemi);
  /* banners (original logo on black fabric with pink edge) */
  const bc=document.createElement('canvas');bc.width=512;bc.height=1152;{const x=bc.getContext('2d');x.fillStyle='#0b0a0c';x.fillRect(0,0,512,1152);const g=x.createLinearGradient(0,0,0,1152);g.addColorStop(0,'rgba(255,31,142,.25)');g.addColorStop(1,'rgba(255,31,142,0)');x.fillStyle=g;x.fillRect(0,0,512,1152);
    x.strokeStyle='#ff1f8e';x.lineWidth=10;x.strokeRect(10,10,492,1132);const s=410/logoImg.width;x.drawImage(logoImg,51,300,logoImg.width*s,logoImg.height*s)}
  const bt=tex(bc),bm=new THREE.MeshLambertMaterial({map:bt,emissiveMap:bt,emissive:0xffffff,emissiveIntensity:0,side:THREE.DoubleSide,toneMapped:false,color:new THREE.Color(.6,.6,.6)}) /* cloth: no shine, so the logo keeps its own black, pink and white */;
  [[6.9,5],[6.9,-3],[6.9,-12],[6.9,-20]].forEach(([x,z])=>[-1,1].forEach(sd=>{const b=new THREE.Mesh(new THREE.PlaneGeometry(1.5,3.4),bm);b.position.set(sd*x,4.3,z);b.rotation.y=-sd*Math.PI/2;sc.add(b);box(.04,.04,1.7,steel,sd*(x-.02),6.05,z);b.receiveShadow=true}));
  floor.receiveShadow=true;sc.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material===dark)o.castShadow=true});
  /* THE LOGO: extruded original contours + original art on the front face */
  const LH=4.2,K=LH/shapes.h,toV=p=>new THREE.Vector2(p[0]*K-shapes.w*K/2,-(p[1]*K-shapes.h*K/2));
  const inside=(pt,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){if(((poly[i][1]>pt[1])!==(poly[j][1]>pt[1]))&&pt[0]<(poly[j][0]-poly[i][0])*(pt[1]-poly[i][1])/(poly[j][1]-poly[i][1])+poly[i][0])c=!c}return c};
  function mk(list,mat){const g=new THREE.Group(),outs=list.filter(c=>!c.hole).map(c=>({c,s:new THREE.Shape(c.pts.map(toV))})),holes=list.filter(c=>c.hole);
    holes.forEach(h=>{const f=outs.filter(o=>inside(h.pts[0],o.c.pts)).sort((a,b)=>a.c.pts.length-b.c.pts.length)[0];if(f)f.s.holes.push(new THREE.Path(h.pts.map(toV)))});
    const eg=new THREE.ExtrudeGeometry(outs.map(o=>o.s),{depth:.1,bevelEnabled:true,bevelThickness:.015,bevelSize:.004,bevelSegments:2,curveSegments:2});const m=new THREE.Mesh(eg,mat);g.add(m);return g}
  const logo=new THREE.Group();logo.position.set(0,3.75,-9);
  const pigM=new THREE.MeshStandardMaterial({transparent:true,color:0xff1f8e,roughness:.3,metalness:.45,emissive:0xff1f8e,emissiveIntensity:0}),txtM=new THREE.MeshStandardMaterial({transparent:true,color:0xcfcfd4,roughness:.4,metalness:.6,emissive:0x000000,emissiveIntensity:0});
  const body=new THREE.Group();body.add(mk(shapes.pig,pigM),mk(shapes.text,txtM));body.position.z=-.1;body.scale.set(.994,.994,1);logo.add(body);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(shapes.w*K,shapes.h*K),new THREE.MeshBasicMaterial({map:logoTex,transparent:true,toneMapped:false,fog:false,depthWrite:false,color:0x000000}));face.position.z=.0455;logo.add(face);
  const sweepC=document.createElement('canvas');sweepC.width=256;sweepC.height=4;{const x=sweepC.getContext('2d'),g=x.createLinearGradient(0,0,256,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,4)}
  const sweepM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sweepC),alphaMap:null,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,opacity:0});
  const sweep=new THREE.Mesh(new THREE.PlaneGeometry(1.1,LH*1.1),sweepM);sweep.position.z=.06;sweep.rotation.z=-.18;logo.add(sweep);
  [-1.5,1.5].forEach(x=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,5.9,6),steel);c.position.set(x,3.5,-.1);logo.add(c)});
  /* THE LOGO COMES TOGETHER: small metal flakes lift out of the shavings and settle on the logo. Every flake has its place and its color from one real pixel of img/logo.png,
     so together they are the logo, and the original artwork takes over exactly on top of them. One draw call, all movement on the graphics chip */
  const PN2=mobile?7000:17000,flake=(()=>{const c=document.createElement('canvas'),w=c.width=352,h=c.height=336,x=c.getContext('2d',{willReadFrequently:true});x.drawImage(logoImg,0,0,w,h);const d=x.getImageData(0,0,w,h).data,ok=[];for(let i=0;i<w*h;i++)if(d[i*4+3]>140)ok.push(i);
    const T=new Float32Array(PN2*3),A=new Float32Array(PN2*3),C=new Float32Array(PN2*3),Q=new Float32Array(PN2*2);let sd=7;const r=()=>(sd=sd*16807%2147483647)/2147483647;
    for(let k=0;k<PN2;k++){const i=ok[(r()*ok.length)|0],px=(i%w+r())/w-.5,py=.5-(((i/w)|0)+r())/h;T.set([px*shapes.w*K,py*shapes.h*K,.05+r()*.05],k*3);const a=r()*6.283,q=.6+Math.sqrt(r())*4.6;A.set([Math.cos(a)*q,-3.72+r()*.12,Math.sin(a)*q*.8+1.4],k*3);
      const l=[d[i*4]/255,d[i*4+1]/255,d[i*4+2]/255].map(v=>Math.pow(v,2.2)),m=Math.max(...l)<.05?.10:0;C.set(l.map(v=>v*.92+m),k*3);Q.set([Math.min(1,Math.max(0,(px+.5)*.40+(py+.5)*.06+Math.pow(r(),1.3)*.54)),r()],k*2)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(T,3));g.setAttribute('aS',new THREE.BufferAttribute(A,3));g.setAttribute('aC',new THREE.BufferAttribute(C,3));g.setAttribute('aQ',new THREE.BufferAttribute(Q,2));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:0},o:{value:0},t:{value:0},px:{value:1}},vertexShader:`attribute vec3 aS,aC;attribute vec2 aQ;uniform float k,t,px;varying vec3 vC;varying float vG,vA;
      void main(){float u=clamp((k-aQ.x*.50)/.50,0.,1.),e=u*u*(3.-2.*u);e=e*e*(3.-2.*e)*.45+e*.55;float w=1.-e,a=aQ.y*6.283;vec3 p=mix(aS,position,e);p.y+=sin(u*3.1416)*(.2+aQ.y*2.4)*w;float s=w*w*(2.2+aQ.y*1.6),c=cos(s),n=sin(s);p.xz=mat2(c,-n,n,c)*p.xz;p+=vec3(sin(t*1.7+a*3.),cos(t*1.3+a*5.),sin(t*1.1+a*7.))*.22*w*smoothstep(0.,.1,u);
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float tw=pow(abs(sin(a*9.+t*(2.+3.*aQ.y))),24.);vG=tw*(.35+.65*w);vC=mix(mix(aC,vec3(.42,.40,.43),.80*w),aC,e);vA=smoothstep(0.,.05,u);gl_PointSize=px*(.024+.028*aQ.y)*(1.+.5*w+tw*.6)/-v.z;}`,
      fragmentShader:`uniform float o;varying vec3 vC;varying float vG,vA;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float n=sqrt(1.-r),l=.30+.62*clamp(dot(vec3(q.x,-q.y,n),normalize(vec3(-.45,.75,.6))),0.,1.);float sp=pow(clamp(dot(vec3(q.x,-q.y,n),normalize(vec3(-.3,.55,.8))),0.,1.),18.);vec3 c=vC*l*1.35+vec3(1.,.95,.97)*(sp*.45+vG*1.3);gl_FragColor=vec4(pow(c,vec3(.4545)),o*vA*smoothstep(1.,.72,r));}`});
    const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=3;logo.add(p);m.userData.p=p;return m})();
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
  /* ---- state ---- */
  R.shadowMap.needsUpdate=true;
  let W=1,H=1,px=0,py=0,pxs=0,pys=0;
  function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(w===W&&h===H)return;W=w;H=h;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.8?64:w/h<1.2?56:48;cam.updateProjectionMatrix()}
  function frame_(t,s){
    const tl=t;if(o.calm)t=3.6;const te=Math.max(o.calm?tl*2:t,Math.min(1,s*6)*4),e=x=>x*x*(3-2*x);
    /* lights come on in sequence */
    fix.forEach(f=>{const k=SM(.5+f.i*.22,1.7+f.i*.22,te);f.sp.intensity=k*f.k;f.lm.color.setScalar(.05+1.05*k)});sc.environment&&(zinc.envMapIntensity=.12+.75*SM(.4,2.2,te));alu.envMapIntensity=paint.envMapIntensity=zinc.envMapIntensity;
    const pk=SM(1.2,2.7,te);pts.forEach(p=>p.intensity=pk*8);pinkEm.emissiveIntensity=pk*1.25;bm.emissiveIntensity=.02+SM(1.4,2.9,te)*.14;hemi.intensity=.18+2.3*SM(.4,2.4,te);
    dust.material.opacity=SM(.9,2.6,te)*.3;fog_(te);
    /* logo: edges first, then sweep, then full colour */
    const edgeK=SM(2.7,3.2,te),sweepT=SM(2.9,3.6,te),fullK=SM(2.75,3.35,te),pk2=Math.min(1,Math.max(0,(te-.75)/2.35));
    flake.uniforms.k.value=pk2;flake.uniforms.t.value=t;flake.uniforms.o.value=1-SM(3.05,3.5,te);flake.uniforms.px.value=H*dpr/Math.tan(cam.fov*Math.PI/360)*.5;flake.userData.p.visible=te<3.5&&te>.7;pigM.opacity=txtM.opacity=SM(2.7,3.15,te);body.visible=te>2.7;
    pigM.emissiveIntensity=.12+.25*edgeK;rim.intensity=edgeK*30;logoSp.intensity=SM(2.2,3.4,te)*300;pool.material.opacity=SM(2.2,3.6,te)*.55;
    sw.intensity=Math.sin(Math.PI*sweepT)*420;sw.position.x=LP(-7,7,sweepT);
    face.material.color.setScalar(1);face.material.opacity=fullK;
    sweep.position.x=LP(-2.8,2.8,sweepT);sweepM.opacity=Math.sin(Math.PI*sweepT)*.22*(1-fullK*.3);
    /* camera: walk in, settle low; then scroll carries it on through the arena */
    const ti=e(Math.min(1,t/3.4)),zi=LP(15.5,4.4,ti),zs=LP(4.4,-14.6,e(s));
    const z=zi+(zs-4.4);cam.position.set(pxs*.35,LP(1.7,1.3,ti)+s*.2,z);
    const look=new THREE.Vector3(pxs*.2,LP(2.2,LP(2.2,1.5,e(Math.min(1,s*1.4))),1)-pys*.2,z-LP(14,9,ti)-s*3);
    const tgt=LP(1.6,2.2,ti);look.y=LP(tgt,1.5,e(Math.min(1,s*1.5)));cam.lookAt(look);
    logo.position.y=3.75+Math.sin(t*.8)*.02+SM(.12,.6,s)*3.4;
    dust.position.z=(t*.15)%2;
  }
  function fog_(te){sc.fog.density=LP(.05,.027,SM(.5,2.8,te))}
  let manual=false,t=0,S=0,slow=0,fc=0,last=0;
  function draw(){size();pxs+=(px-pxs)*.06;pys+=(py-pys)*.06;frame_(t,S);R.render(sc,cam)}
  function loop(now){if(!run)return;requestAnimationFrame(loop);if(!manual&&last)t+=Math.min(.05,(now-last)/1000);if(last){const dt=now-last;if(fc++>20&&fc<140){slow+=dt>40?1:0;if(fc===139&&slow>70&&dpr>1){dpr=1;R.setPixelRatio(1);W=0}}}last=now;draw()}
  addEventListener('pointermove',e=>{px=(e.clientX/innerWidth-.5)*2;py=(e.clientY/innerHeight-.5)*2},{passive:true});
  size();draw();
  /* The intro clock only advances while frames are really being shown, so a slow first load can never skip it.
     Time a few real frames first: if this device cannot keep up, the page uses the pre-drawn frames instead. */
  if(!o.force){const gl=R.getContext(),px1=new Uint8Array(4),sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px1),bench=()=>{t=3.6;draw();sync();const a=performance.now();for(let i=0;i<4;i++){draw();sync()}return(performance.now()-a)/4};
    let ms=bench();if(ms>28&&dpr>1){dpr=1;R.setPixelRatio(1);W=0;ms=bench()}t=0;if(ms>45){R.dispose();throw new Error('slow graphics')}draw()}
  return{mode:'3d',onLost(f){lost=f},dispose(){run=false;R.dispose()},play(){if(run)return;run=true;last=0;requestAnimationFrame(loop)},pause(){run=false},setScroll(s){S=s},get t(){return t},
    seek(tt,ss,w,h){manual=true;t=tt;S=ss;if(w){cv.style.width=w+'px';cv.style.height=h+'px'}W=0;draw()},still(){manual=true;t=4;S=0;draw()},front(){manual=true;t=4;S=0;size();sc.fog.density=0;cam.fov=22;cam.updateProjectionMatrix();cam.position.set(0,3.75,-9+11);cam.lookAt(0,3.75,-9);R.render(sc,cam)},renderer:R};
}
