/* The genuine 3D viewer: real geometry (tools/monroe/glb.py), one renderer, one model at a time, nothing drawn unless something changed. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {BASE,TRUCKS} from './trucks.js';
export {BASE,TRUCKS};
const V3=THREE.Vector3,C=(v,a=0,b=1)=>v<a?a:v>b?b:v,SM=(a,b,x)=>{x=C((x-a)/(b-a));return x*x*(3-2*x)},RAD=Math.PI/180;
const yup=(x,y,z)=>new V3(x,z,-y);
export function supported(){try{const c=document.createElement('canvas'),g=c.getContext('webgl2');if(!g)return false;const x=g.getExtension('WEBGL_lose_context');x&&x.loseContext();return true}catch(e){return false}}
/* ---------- surfaces drawn in code */
function heightTex(n,fn,k,rep){const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=fn(x/n,y/n);const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],b=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x],v=new V3(-a*k,-b*k,1).normalize(),i=(y*n+x)*4;d[i]=v.x*127+128;d[i+1]=v.y*127+128;d[i+2]=v.z*127+128;d[i+3]=255}const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
function noise(n,fx,fy,seed){const G=[],r=i=>{const s=Math.sin(i*127.1+seed*311.7)*43758.5453;return s-Math.floor(s)};for(let i=0;i<fx*fy;i++)G.push(r(i));return(u,v)=>{const x=u*fx,y=v*fy,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,s=a*a*(3-2*a),t=b*b*(3-2*b),g=(p,q)=>G[((q+fy)%fy)*fx+(p+fx)%fx];return (g(i,j)*(1-s)+g(i+1,j)*s)*(1-t)+(g(i,j+1)*(1-s)+g(i+1,j+1)*s)*t}}
function greyTex(n,fn,rep,srgb){const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=fn(x/n,y/n),i=(y*n+x)*4;if(Array.isArray(c)){d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2]}else d[i]=d[i+1]=d[i+2]=C(c)*255;d[i+3]=255}const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1]);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}

export class Viewer{
 constructor(canvas,o){
  this.o=o;this.cv=canvas;this.calm=!!o.calm;this.k=null;this.amt=0;this.goal=0;this.sel=null;this.hov=null;this.on=false;this.dirty=true;this.cache={};this.q=0;this.slow=0;this.fx=0;this.idle=!this.calm;
  const R=this.R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.setClearColor(0x0b0c0e);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.dead=true;o.lost&&o.lost()});
  this.sc=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(30,1,.1,120);
  this.view={az:-42,el:11,zoom:1,az_:-42,el_:11,zoom_:1,tg:new V3(-2,1.1,0),tg_:new V3(-2,1.1,0),d:14};this.vel={az:0,el:0};
  this.world();this.gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);this.ray=new THREE.Raycaster();this.post();this.tick=this.tick.bind(this)}
 world(){const R=this.R,sc=this.sc;
  /* the room the metal reflects */
  {const es=new THREE.Scene(),q=(w,h,c,k,x,y,z,rx,ry)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);es.add(m)};
   q(60,60,0x2a2c30,.55,0,-2.2,0,Math.PI/2);q(60,60,0x0d0e11,1,0,10,0,Math.PI/2);
   for(const z of[-7,-3.4,0,3.4,7])q(13,.62,0xf3f7ff,z===0?16:11,0,7.4,z,Math.PI/2);
   for(const s of[-1,1]){q(34,9,0x16181c,1,0,2,s*14);q(22,1.5,0xeaf1ff,6,0,4.4,s*13.8);q(22,.35,0xeaf1ff,3,0,1.5,s*13.8);q(9,9,0x1b1d22,1,s*17,2,0,0,Math.PI/2);q(1.4,6,0xf4f8ff,s>0?7:4.5,s*16.6,2.6,-5,0,Math.PI/2);q(1.4,6,0xf4f8ff,s>0?7:4.5,s*16.6,2.6,5,0,Math.PI/2)}
   q(16,.5,0xff1f28,3.4,-6,.4,-13.6);q(.5,10,0xffc48a,2.4,-16.4,.6,0,0,Math.PI/2);
   const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromScene(es,.012).texture;pm.dispose();es.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})}
  sc.environmentIntensity=1.2;
  const key=this.key=new THREE.DirectionalLight(0xfff8ee,1.75);key.position.set(3.5,11,6.5);key.target.position.set(-2.2,0,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-8,right:8,top:7,bottom:-7,near:1,far:26});key.shadow.radius=5;key.shadow.bias=-.0004;key.shadow.normalBias=.025;sc.add(key,key.target);
  const rim=new THREE.DirectionalLight(0xff3a34,.08);rim.position.set(-6,3.2,-9);sc.add(rim);const fill=new THREE.DirectionalLight(0xbcd4ff,.55);fill.position.set(-9,5,7);sc.add(fill);
  /* floor: sealed concrete, see-through enough to show the truck's reflection */
  const a=noise(512,9,9,3),b=noise(512,37,37,5),c=noise(512,140,140,8);this.rough=greyTex(512,(u,v)=>.55+.28*(a(u,v)*.6+b(u,v)*.3+c(u,v)*.1),[7,7]);
  const fm=new THREE.MeshStandardMaterial({color:0x17191c,roughness:.70,metalness:.1,roughnessMap:this.rough,transparent:true,opacity:.88,envMapIntensity:.27});
  fm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFl=position.xy;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFl;').replace('#include <opaque_fragment>','#include <opaque_fragment>\nfloat fr=smoothstep(26.,7.,length(vFl));gl_FragColor.rgb=mix(vec3(.0033,.0037,.0044),gl_FragColor.rgb,fr);gl_FragColor.a=mix(1.,gl_FragColor.a,fr);')};
  const fl=this.floor=new THREE.Mesh(new THREE.CircleGeometry(40,64),fm);fl.rotation.x=-Math.PI/2;fl.position.set(-2.2,0,0);fl.receiveShadow=true;fl.renderOrder=2;sc.add(fl);
  /* painted bay lines */
  const lm=new THREE.MeshBasicMaterial({color:0x8d6a14,transparent:true,opacity:.55,depthWrite:false});this.lines=new THREE.Group();for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.PlaneGeometry(13,.09),lm);l.rotation.x=-Math.PI/2;l.position.set(-2,.004,s*3.5);l.renderOrder=3;this.lines.add(l)}sc.add(this.lines);
  /* columns and lamps far around, only on the side we look at */
  const st=new THREE.MeshStandardMaterial({color:0x24272c,roughness:.6,metalness:.4,envMapIntensity:.5}),yl=new THREE.MeshStandardMaterial({color:0xa87410,roughness:.6,envMapIntensity:.6}),lp=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,2.35,2.5)}),rd=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.06,.07)});this.hall=[];
  for(let i=0;i<14;i++){const t=i/14*Math.PI*2,g=new THREE.Group(),r=17;g.position.set(-2.2+Math.cos(t)*r,0,Math.sin(t)*r);g.rotation.y=-t;for(const [w,h,d,x,y,m] of[[.5,9,.06,0,4.5,st],[.06,9,.44,.25,4.5,st],[.06,9,.44,-.25,4.5,st],[.62,1.1,.5,0,.55,yl]]){const b=new THREE.Mesh(new THREE.BoxGeometry(d===.5?w:d,h,d===.5?.62:w),m);b.position.set(x*(d===.44?0:1),y,d===.44?(x):0);g.add(b)}const l=new THREE.Mesh(new THREE.BoxGeometry(.10,.07,4.4),lp);l.position.set(-1.6,6.3,3.8);g.add(l);if(i%2){const e=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,5.2),rd);e.position.set(.5,.16,3.8);g.add(e)}sc.add(g);this.hall.push(g)}
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(24,24,12,48,1,true),new THREE.MeshBasicMaterial({color:0x0a0b0d,side:THREE.BackSide}));wall.position.set(-2.2,6,0);sc.add(wall);
  /* soft contact shadow, measured from below the truck */
  const S=512,mk=()=>new THREE.WebGLRenderTarget(S,S,{generateMipmaps:false});this.ct=[mk(),mk()];const cc=this.cc=new THREE.OrthographicCamera(-6.4,6.4,6.4,-6.4,0,1.15);cc.position.set(-2,0,0);cc.up.set(0,0,1);cc.lookAt(-2,1,0);cc.updateMatrixWorld();
  this.cd=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float d;void main(){float a=1.-d/1.15;gl_FragColor=vec4(a*a*.95,0.,0.,1.);}',blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthTest:false});
  this.cb=new THREE.ShaderMaterial({uniforms:{t:{value:null},h:{value:new THREE.Vector2()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform vec2 h;varying vec2 v;void main(){float s=0.,w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/22.);s+=texture2D(t,v+h*float(i)).r*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}',depthTest:false});
  this.qs=new THREE.Scene();this.qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.cb);this.qm.frustumCulled=false;this.qs.add(this.qm);this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const cp=this.cp=new THREE.Mesh(new THREE.PlaneGeometry(12.8,12.8),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:this.ct[0].texture}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=vec4(.002,.002,.003,min(.94,texture2D(t,v).r*1.35));}'}));cp.rotation.x=-Math.PI/2;cp.position.set(-2,.007,0);cp.renderOrder=4;sc.add(cp);
  this.surf={plate:heightTex(256,(u,v)=>{let h=0;for(let i=-1;i<=2;i++)for(let j=-1;j<=2;j++){const p=u*2-i,q=v*2-j,s=((i+j)&1)?1:-1,a=(p*.7071+s*q*.7071),b=(p*.7071-s*q*.7071)*3.9,r=Math.hypot(a*1.12,b*.92);h=Math.max(h,1-SM(.36,.50,r))}return h},2.6,9*16),brush:greyTex(256,(()=>{const n=noise(256,3,190,2),m=noise(256,6,90,9);return(u,v)=>.62+.30*(n(u,v)*.7+m(u,v)*.3)})(),[1.1*16,1.1*16]),
   wood:greyTex(256,(()=>{const n=noise(256,3,60,12),m=noise(256,8,130,4),k=noise(256,2,5,7);return(u,v)=>{const g=n(u,v)*.55+m(u,v)*.25+k(u,v)*.35;return[92+70*g,58+46*g,32+26*g]}})(),[.8*16,1.6*16],true)}}
 mats(ao){ao.channel=1;ao.flipY=false;const P=(o)=>new THREE.MeshPhysicalMaterial({side:THREE.DoubleSide,...o}),s=this.surf,M={
  paint:P({color:0xcfd3d7,roughness:.36,clearcoat:1,clearcoatRoughness:.045}),glass:P({color:0x070b0d,roughness:.05,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.35}),black:P({color:0x141517,roughness:.42,clearcoat:.25}),plastic:P({color:0x1b1c1e,roughness:.74}),frame:P({color:0x1a1c1f,roughness:.46,metalness:.35}),rubber:P({color:0x131313,roughness:.92}),
  chrome:P({color:0xf3f5f7,roughness:.07,metalness:1}),alu:P({color:0xc3c7cc,roughness:.46,metalness:1,roughnessMap:s.brush}),steel:P({color:0x8b9097,roughness:.42,metalness:1}),red:P({color:0xb00d18,roughness:.32,clearcoat:.9,clearcoatRoughness:.06}),yellow:P({color:0xe79a08,roughness:.36,clearcoat:.7,clearcoatRoughness:.08}),bodyblack:P({color:0x121417,roughness:.38,metalness:.25,clearcoat:1,clearcoatRoughness:.07}),grey:P({color:0x565a60,roughness:.5,metalness:.55}),hose:P({color:0x101011,roughness:.55}),
  led:P({color:0xffffff,emissive:0xdfeaff,emissiveIntensity:1.7,roughness:.3}),leds:P({color:0xffffff,emissive:0xe8f0ff,emissiveIntensity:2.6,roughness:.3}),amber:P({color:0xff8a1a,emissive:0xff6a00,emissiveIntensity:1.25,roughness:.25,clearcoat:.6}),tail:P({color:0xb00608,emissive:0xff0a08,emissiveIntensity:.75,roughness:.2,clearcoat:1}),
  plate:P({color:0xc9cdd2,roughness:.34,metalness:1,normalMap:s.plate,normalScale:new THREE.Vector2(.9,.9)}),wood:P({map:s.wood,roughness:.55,clearcoat:.25,clearcoatRoughness:.35})};
  for(const n in M){const m=M[n];m.name=n;m.aoMap=ao;m.aoMapIntensity=1;if(n==='rubber'||n==='plastic')m.envMapIntensity=.7}
  const set={n:M,hi:{},dim:{}};for(const n in M){const h=set.hi[n]=M[n].clone();h.onBeforeCompile=s=>{s.uniforms.rimK=this.rimK;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float rimK;').replace('#include <opaque_fragment>','float rf=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.2);outgoingLight+=vec3(1.,.07,.06)*(rf*.7+.012)*rimK;\n#include <opaque_fragment>')};const d=set.dim[n]=M[n].clone();d.onBeforeCompile=s=>{s.uniforms.dimK=this.dimK;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float dimK;').replace('#include <opaque_fragment>','outgoingLight*=dimK;\n#include <opaque_fragment>')}}
  return set}
 rimK={value:0};dimK={value:1};
 async file(n){if(this.cache[n])return this.cache[n];const B=this.o.base,V=this.o.ver||'';return this.cache[n]=(async()=>{const [g,ao]=await Promise.all([this.gl.loadAsync(B+n+'.glb'+V),new THREE.TextureLoader().loadAsync(B+n+'_ao.webp'+V)]);ao.anisotropy=4;const S=this.mats(ao),P={};
   g.scene.updateMatrixWorld(true);g.scene.traverse(m=>{if(!m.isMesh)return;let nm=m.name.includes('__')?m.name:(m.parent&&m.parent.name)||'';const [p,mt]=nm.replace(/[._]\d+$/,'').split('__');const q=P[p]||(P[p]={id:p,list:[]});for(const a of['position','normal']){const A=m.geometry.attributes[a],f=new Float32Array(A.count*3);for(let i=0;i<A.count;i++){f[i*3]=A.getX(i);f[i*3+1]=A.getY(i);f[i*3+2]=A.getZ(i)}m.geometry.setAttribute(a,new THREE.BufferAttribute(f,3))}m.geometry.applyMatrix4(m.matrixWorld);q.list.push([m.geometry,mt])});
   for(const id in P){const p=P[id];p.set=S;p.g=new THREE.Group();p.r=new THREE.Group();p.box=new THREE.Box3();p.meshes=[];for(const [ge,mt] of p.list){ge.computeBoundingBox();ge.computeBoundingSphere();p.box.union(ge.boundingBox);const m=new THREE.Mesh(ge,S.n[mt]||S.n.grey);m.castShadow=true;m.receiveShadow=true;m.userData={p:id,mt:S.n[mt]?mt:'grey'};p.g.add(m);const r=new THREE.Mesh(ge,m.material);r.userData=m.userData;p.r.add(r);p.meshes.push(m,r)}}return P})().catch(e=>{delete this.cache[n];throw e})}
 async load(k){await Promise.all([this.file('base'),this.file(k)])}
 async show(k,o={}){const my=this.want=k;const [b,t]=await Promise.all([this.file('base'),this.file(k)]);if(this.want!==my||this.dead)return false;
  if(this.root){this.sc.remove(this.root,this.mir);this.root.clear();this.mir.clear()}
  this.root=new THREE.Group();this.mir=new THREE.Group();this.mir.scale.y=-1;const T=this.T=TRUCKS[k];this.k=k;this.P={};this.G={};
  for(const [src,def] of[[b,BASE],[t,T.parts]])for(const id in src){const p=src[id],d=def[id];if(!d)continue;p.def=d;p.gid=d.g||id;this.P[id]=p;(this.G[p.gid]=this.G[p.gid]||[]).push(p);this.root.add(p.g);this.mir.add(p.r)}
  this.sc.add(this.root,this.mir);this.sel=null;this.hov=null;this.paint();if(o.amt!=null)this.amt=this.goal=o.amt;this.place();const v=this.view;if(!o.keep){v.az=v.az_=T.start[0];v.el=v.el_=T.start[1];v.zoom=v.zoom_=1}this.aim(true);this.vel.az=this.vel.el=0;this.dirty=true;
  this.R.compile(this.sc,this.cam);if(o.intro&&!this.calm){this.fx=o.intro;this.fxT=0}else this.fx=0;this.kick();return true}
 at(d,a){const m=d.move,k=SM(m[3],m[4],a);return yup(m[0]*k,m[1]*k,m[2]*k)}
 place(){if(!this.P)return;for(const id in this.P){const p=this.P[id],v=this.at(p.def,this.amt);p.g.position.copy(v);p.r.position.copy(v)}this.shade=true;this.dirty=true}
 box(ids,a){const b=new THREE.Box3();for(const id of ids){const p=this.P[id];b.union(p.box.clone().translate(this.at(p.def,a)))}return b}
 /* the box the camera should hold in frame */
 frame(a){if(this.sel){const b=this.box(this.G[this.sel].map(p=>p.id),a);const c=b.getCenter(new V3()),s=b.getSize(new V3()).multiplyScalar(.5);s.x=Math.max(s.x,.55)*1.25;s.y=Math.max(s.y,.42)*1.25;s.z=Math.max(s.z,.55)*1.25;return new THREE.Box3(c.clone().sub(s),c.clone().add(s))}return this.box(Object.keys(this.P),a)}
 aim(now){const b=this.frame(this.goal);this.fb=b;this.pts=[];const add=q=>{for(let i=0;i<8;i++)this.pts.push(new V3(i&1?q.max.x:q.min.x,i&2?q.max.y:q.min.y,i&4?q.max.z:q.min.z))};if(this.sel)add(b);else for(const id in this.P)add(this.box([id],this.goal));const c=b.getCenter(new V3());this.view.tg.copy(c);if(now)this.view.tg_.copy(c),this.fs_=null}
 /* how far back the camera must stand so every part just fits the free area */
 dist(az,el){const f=this.cam.fov*RAD/2,ty=Math.tan(f)*(this.padY||.9),tx=Math.tan(f)*this.cam.aspect*(this.padX||.98),c=this.view.tg,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);let d=1;for(const q of this.pts){const x=q.x-c.x,y=q.y-c.y,z=q.z-c.z,n=x*ca*ce+y*se+z*sa*ce,r=-x*sa+z*ca,u=-x*ca*se+y*ce-z*sa*se;d=Math.max(d,Math.abs(r)/tx+n,Math.abs(u)/ty+n)}return d}
 /* the part of the picture that controls and names leave free, as shares of the width and height */
 layout(l,t,r,b){this.ly={x:-(l-r)/2,y:-(t-b)/2,px:Math.max(.4,(1-l-r))*.98,py:Math.max(.3,(1-t-b))*.98};if(!this.lz)this.lz={...this.ly};this.dirty=true;this.kick()}
 size(w,h){if(w<2||h<2)return;this.w=w;this.h=h;const base=Math.min(devicePixelRatio||1,2),max=Math.sqrt(3.4e6/(w*h));this.dpr=Math.max(.6,Math.min(base,max)*[1,.75,.55,.4][this.q]);this.R.setPixelRatio(this.dpr);this.R.setSize(w,h,false);this.cam.aspect=w/h;this.rt&&this.rt.setSize(Math.round(w*this.dpr),Math.round(h*this.dpr));this.rm&&this.rm.setSize(Math.round(w*this.dpr/2),Math.round(h*this.dpr/2));this.dirty=true;this.kick()}
 /* ---------- controls */
 turn(dx,dy){const v=this.view;v.az=v.az+dx;v.el=C(v.el+dy,-2,72);this.idle=false;this.kick()}
 zoom(f){const v=this.view;v.zoom=C(v.zoom*f,.32,1.45);this.idle=false;this.kick()}
 explode(a,snap){this.goal=C(a);if(snap){this.amt=this.goal;this.place()}this.aim();this.idle=false;this.kick()}
 pick(x,y){if(!this.root||this.fx)return null;this.ray.setFromCamera(new THREE.Vector2(x/this.w*2-1,1-y/this.h*2),this.cam);const h=this.ray.intersectObject(this.root,true)[0];return h?this.P[h.object.userData.p].gid:null}
 select(g){if(g&&!this.G[g])return;if(g===this.sel)return;this.sel=g||null;this.hov=null;if(g){const b=this.box(this.G[g].map(p=>p.id),this.goal),c=b.getCenter(new V3()),v=this.view;v.zoom=1;/* look from the side the part is on */const f=this.box(Object.keys(this.P),this.goal).getCenter(new V3());if(Math.abs(c.x-f.x)>1.6&&this.G[g].length===1){let want=(c.x>f.x?-32:-148),d=((want-v.az+540)%360)-180;if(Math.abs(d)>62)v.az+=d}v.el=C(v.el,8,34)}else this.view.zoom=1;this.paint();this.flash=1;this.aim();this.idle=false;this.kick()}
 hover(g){if(g===this.hov||this.sel)return;this.hov=g;this.paint();this.kick()}
 paint(){for(const id in this.P){const p=this.P[id],s=this.sel?(p.gid===this.sel?'hi':'dim'):this.hov&&p.gid===this.hov?'hi':this.dimK.value<.995?'dim':'n';for(const m of p.meshes)m.material=p.set[s][m.userData.mt]}this.dirty=true}
 reset(){const v=this.view,T=this.T;let d=((T.start[0]-v.az+540)%360)-180;v.az+=d;v.el=T.start[1];v.zoom=1;this.sel=null;this.paint();this.aim();this.vel.az=this.vel.el=0;this.kick()}
 /* where every part is on screen */
 marks(){const o=[];for(const g in this.G){const L=this.G[g];let b=null,zz=1e9;for(const p of L){const c=p.box.getCenter(new V3()).add(p.g.position);const d=c.distanceTo(this.cam.position);if(d<zz){zz=d;b=c}}const q=b.clone().project(this.cam);o.push({g,n:L[0].def.n,x:(q.x*.5+.5)*this.w,y:(.5-q.y*.5)*this.h,z:zz,in:Math.abs(q.x)<.97&&Math.abs(q.y)<.95})}return o}
 /* ---------- drawing first in characters, then dots, then the finished truck */
 post(){const n=10,s=24,c=document.createElement('canvas');c.width=n*s;c.height=s;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,s);x.fillStyle='#fff';x.font='700 21px ui-monospace,Menlo,Consolas,monospace';x.textAlign='center';x.textBaseline='middle';' .:-=+*%#@'.split('').forEach((h,i)=>x.fillText(h,i*s+s/2,s/2+1));const g=new THREE.CanvasTexture(c);g.minFilter=g.magFilter=THREE.LinearFilter;g.generateMipmaps=false;
  this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});this.rm=new THREE.WebGLRenderTarget(4,4);this.mm=new THREE.MeshNormalMaterial();
  this.pm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:this.rt.texture},m:{value:this.rm.texture},g:{value:g},r:{value:new THREE.Vector2()},p:{value:0},d:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D t,m,g;uniform vec2 r;uniform float p,d;varying vec2 v;
float by2(vec2 a){a=floor(mod(a,2.));return fract(a.x/2.+a.y*a.y*.75);}float by(vec2 a){return by2(a*.25)*.0625+by2(a*.5)*.25+by2(a);}
float lum(vec3 c){c=c/(c+.42);return dot(c,vec3(.3,.55,.15));}
void main(){vec2 px=v*r;vec4 full=texture2D(t,v);float cs=floor(8.*d+.5);vec2 id=floor(px/cs);vec2 cu=(id+.5)*cs/r;vec4 k=texture2D(m,cu);vec2 e=cs/r;
 float in0=k.a;vec3 na=texture2D(m,cu+vec2(e.x,0.)).rgb-texture2D(m,cu-vec2(e.x,0.)).rgb,nb=texture2D(m,cu+vec2(0.,e.y)).rgb-texture2D(m,cu-vec2(0.,e.y)).rgb;float ed=clamp((length(na)+length(nb))*.62,0.,1.);
 float L=lum(texture2D(t,cu).rgb);float q=clamp(ed*.80+L*in0*.55,0.,1.);
 float sw=v.x*.72+(1.-v.y)*.28;float a1=smoothstep(0.,.05,p*2.7-sw);float head=smoothstep(.045,0.,abs(p*2.7-sw-.02))*step(p,.40);
 float gi=floor(q*9.99*a1);vec2 gu=vec2((gi+fract(px.x/cs))/10.,fract(px.y/cs));float gl=texture2D(g,gu).r*step(.5,gi);
 vec3 ink=mix(vec3(.30,.36,.42),vec3(.80,.86,.92),q);vec3 A=ink*gl+vec3(.95,.12,.11)*head*in0*(.25+.75*gl);
 float ds=max(1.,floor(2.4*d+.5));vec2 di=floor(px/ds);vec2 du=(di+.5)*ds/r;float dl=lum(texture2D(t,du).rgb);float dm=texture2D(m,du).a;float B=step(by(di)*.94+.03,dl*1.25)*dm;vec3 D=vec3(.78,.82,.86)*B;
 float n=by(floor(px/(ds*2.)));float s1=step(n*.8+sw*.35,(p-.36)*3.6),s2=step(n*.75+sw*.45,(p-.62)*3.4);
 float mk=texture2D(m,v).a;vec3 o=mix(A,D,s1);
 gl_FragColor=vec4(full.rgb,1.);
 #include <tonemapping_fragment>
 vec3 F=gl_FragColor.rgb;vec3 bg=F*smoothstep(.30,.95,p);vec3 truck=mix(o*o,F,s2);
 gl_FragColor=vec4(mix(bg+A*A*(1.-s1),truck,max(mk,0.)),1.);
 #include <colorspace_fragment>
}`});this.pm.toneMapped=true}
 contact(){const R=this.R,o=R.getRenderTarget(),bg=this.sc.background,hid=[this.floor,this.cp,this.lines,this.mir,...this.hall],vis=hid.map(h=>h.visible);hid.forEach(h=>h.visible=false);this.sc.overrideMaterial=this.cd;const cc=R.getClearColor(new THREE.Color()),ca=R.getClearAlpha();R.setClearColor(0,0);const sh=R.shadowMap.enabled;R.shadowMap.needsUpdate=false;R.setRenderTarget(this.ct[0]);R.clear();const wall=this.sc.children.find(c=>c.geometry&&c.geometry.type==='CylinderGeometry');if(wall)wall.visible=false;R.render(this.sc,this.cc);if(wall)wall.visible=true;this.sc.overrideMaterial=null;hid.forEach((h,i)=>h.visible=vis[i]);
  this.qm.material=this.cb;for(const s of[1.6,.8]){this.cb.uniforms.t.value=this.ct[0].texture;this.cb.uniforms.h.value.set(s/512,0);R.setRenderTarget(this.ct[1]);R.render(this.qs,this.qc);this.cb.uniforms.t.value=this.ct[1].texture;this.cb.uniforms.h.value.set(0,s/512);R.setRenderTarget(this.ct[0]);R.render(this.qs,this.qc)}R.setRenderTarget(o);R.setClearColor(cc,ca);R.shadowMap.enabled=sh}
 draw(){const R=this.R;if(this.shade){this.shade=false;this.contact();R.shadowMap.needsUpdate=true}
  const c=this.cam.position,t=this.view.tg_,dx=c.x-t.x,dz=c.z-t.z;for(const h of this.hall)h.visible=(h.position.x+2.2)*dx+h.position.z*dz<0;this.mir.visible=this.q<3;
  if(this.fx){const T=[this.floor,this.cp,this.lines,this.mir,...this.hall],s=T.map(h=>h.visible);R.setRenderTarget(this.rt);R.render(this.sc,this.cam);T.forEach(h=>h.visible=false);const w=this.sc.children.find(c=>c.geometry&&c.geometry.type==='CylinderGeometry');w.visible=false;this.sc.overrideMaterial=this.mm;R.setRenderTarget(this.rm);const cc=R.getClearColor(new THREE.Color());R.setClearColor(0,0);R.clear();const su=R.shadowMap.enabled;R.render(this.sc,this.cam);this.sc.overrideMaterial=null;w.visible=true;T.forEach((h,i)=>h.visible=s[i]);R.setClearColor(cc,1);R.setRenderTarget(null);this.pm.uniforms.r.value.set(this.w*this.dpr,this.h*this.dpr);this.pm.uniforms.d.value=this.dpr;this.pm.uniforms.p.value=this.fxT;this.qm.material=this.pm;R.render(this.qs,this.qc)}
  else R.render(this.sc,this.cam)}
 run(v){this.on=v;if(v){this.last=0;this.dirty=true;this.kick()}}
 kick(){if(this.on&&!this.raf&&!this.dead)this.raf=requestAnimationFrame(this.tick)}
 tick(now){this.raf=0;if(!this.on||!this.root||this.dead)return;const dt=this.last?Math.min(.05,(now-this.last)/1000):.016,gap=this.last?now-this.last:0;this.last=now;const v=this.view,E=(k)=>1-Math.exp(-dt*k);let go=false;
  if(this.fx){this.fxT=Math.min(1,this.fxT+Math.min(.16,gap/1000||.016)/this.fx);go=true;if(this.fxT>=1){this.fx=0;this.o.ready&&this.o.ready()}this.dirty=true}
  if(Math.abs(this.goal-this.amt)>.0004){const s=C(this.goal-this.amt,-dt*1.05,dt*1.05)*1;const e=(this.goal-this.amt)*E(4.2);this.amt+=Math.abs(e)<Math.abs(s)?e:s;if(Math.abs(this.goal-this.amt)<=.0004)this.amt=this.goal;this.place();this.o.amount&&this.o.amount(this.amt);go=true}
  if(!this.drag){v.az+=this.vel.az*dt;v.el=C(v.el+this.vel.el*dt,-2,72);const f=Math.exp(-dt*4.4);this.vel.az*=f;this.vel.el*=f;if(Math.abs(this.vel.az)<.4)this.vel.az=0;if(Math.abs(this.vel.el)<.4)this.vel.el=0;if(this.vel.az||this.vel.el)go=true}
  if(this.idle&&!this.fx){v.az+=dt*3.2;go=true}
  if(!this.fs_){this.fs_=1;v.az_=v.az;v.el_=v.el;this.ds=0}
  const k=this.calm?1:E(this.drag?22:7);v.az_+=(v.az-v.az_)*k;v.el_+=(v.el-v.el_)*k;v.zoom_+=(v.zoom-v.zoom_)*k;v.tg_.lerp(v.tg,this.calm?1:E(4.5));if(Math.abs(v.az-v.az_)+Math.abs(v.el-v.el_)>.02||Math.abs(v.zoom-v.zoom_)>.0008||v.tg.distanceTo(v.tg_)>.0015)go=true;
  const wd=this.sel?.30:1,wr=this.sel?.6:this.hov?.75:0;if(Math.abs(this.dimK.value-wd)>.004){this.dimK.value+=(wd-this.dimK.value)*E(7);go=true;if(!this.sel&&this.dimK.value>.99){this.dimK.value=1;this.paint()}}if(this.flash>0&&this.sel){this.flash=Math.max(0,this.flash-dt*1.1);go=true}const rr=wr+(this.sel?this.flash*.8:0);if(Math.abs(this.rimK.value-rr)>.004){this.rimK.value+=(rr-this.rimK.value)*E(12);go=true}
  if(this.ly){let m=0;for(const i in this.ly){const e=this.ly[i]-this.lz[i];if(Math.abs(e)>.0008){this.lz[i]+=e*(this.calm?1:E(5));m=1}}if(m)go=true;this.shiftX=this.lz.x;this.shiftY=this.lz.y;this.padX=this.lz.px;this.padY=this.lz.py}
  const az=v.az_*RAD,el=v.el_*RAD;/* azimuth: 0 looks at the front of the truck, minus is the passenger side */
  const dg=this.dist(-az,el);if(!this.ds||this.calm)this.ds=dg;else{const q=(dg-this.ds);this.ds+=q*E(this.drag?16:4.5);if(Math.abs(q)>.004)go=true}const d=Math.max(this.sel?2.1:3.2,this.ds*v.zoom_);v.d=d;this.cam.position.set(v.tg_.x+Math.cos(-az)*Math.cos(el)*d,Math.max(.22,v.tg_.y+Math.sin(el)*d),v.tg_.z+Math.sin(-az)*Math.cos(el)*d);this.cam.lookAt(v.tg_);const oy=(this.shiftY||0)*this.h,ox=(this.shiftX||0)*this.w;if(ox||oy)this.cam.setViewOffset(this.w,this.h,ox,oy,this.w,this.h);else this.cam.clearViewOffset();this.cam.updateProjectionMatrix();this.cam.updateMatrixWorld();
  if(go||this.dirty){this.dirty=false;this.draw();this.o.frame&&this.o.frame(this)}
  /* keep it smooth: soften the picture before letting it stutter */
  if(go&&gap>110&&gap<900&&(this.bad=(this.bad||0)+1)>4&&this.q<3){this.q=Math.min(3,this.q+(gap>220?2:1));this.bad=0;this.cnt=0;this.slow=0;this.size(this.w,this.h)}else if(go&&gap&&gap<400){this.slow=this.slow*.93+gap*.07;this.cnt=(this.cnt||0)+1;if(this.cnt>40&&this.slow>34&&this.q<3){this.q++;this.cnt=0;this.slow=0;this.size(this.w,this.h)}}
  if(go)this.kick();else this.last=0}
 info(){const i=this.R.info;return{tri:i.render.triangles,calls:i.render.calls,geo:i.memory.geometries,tex:i.memory.textures,q:this.q,dpr:this.dpr}}
 dispose(){this.on=false;this.dead=true;cancelAnimationFrame(this.raf);this.R.dispose();this.R.forceContextLoss()}
}
