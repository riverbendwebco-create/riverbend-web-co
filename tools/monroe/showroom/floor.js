/* The shop story: one service truck goes together piece by piece, then drives out of the door. Everything is a pure function of one number, 0 to 1, so scrolling back runs it backwards.
   The hall is one Cycles picture (tools/monroe/floor.py) laid back onto simple copies of its own walls, posts and floor, so it has real depth; the truck is the same model as the 3D viewer. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {raw} from './parts.js';
import {surfaces,paints} from './scene.js';
const V3=THREE.Vector3,C=(v,a=0,b=1)=>v<a?a:v>b?b:v,S=(a,b,x)=>{x=C((x-a)/(b-a));return x*x*(3-2*x)},L=(a,b,t)=>a+(b-a)*t,RAD=Math.PI/180;
const yup=(x,y,z)=>new V3(x,z,-y),WR=.465,FX=.215,RX=-4.30,DW=2.75,DH=4.7,X1=15;
/* ---------- when each stage runs */
export const STAGES=[[0,.105],[.105,.255],[.255,.43],[.43,.655],[.655,.80],[.80,1]];
export const DOOR=[.825,.895],DRIVE=[.885,.992];
/* ---------- how every piece travels: [when it starts, how long, side (+ comes from the right of the picture), up, toward us, turn x, y, z] */
const F={};const add=(id,t,d,r,u,n,a=0,b=0,c=0)=>{F[id]=[t,d,r,u,n,a,b,c]};
(()=>{const s=(L_,t0,t1,f)=>L_.forEach((id,i)=>f(id,t0+(t1-t0)*(L_.length>1?i/(L_.length-1):0),i));
 s(['sub-bR0','sub-bL0','sub-bR1','sub-bL1','sub-bR2','sub-bL2','sub-bR3','sub-bL3'],.105,.142,(id,t,i)=>add(id,t,.036,i%2?-1:1,.12,.7,.5,.2,i%2?-.9:.9));
 add('sub-rR',.148,.046,.55,1,.1,0,0,.10);add('sub-rL',.156,.046,-.35,1,.1,0,0,-.10);
 s([0,8,1,7,2,6,3,5,4].map(i=>'sub-c'+i),.182,.214,(id,t,i)=>add(id,t,.034,i%2?.8:-.6,.55,.1,0,0,i%2?.8:-.8));add('sub-t',.222,.030,-1,.05,.5,0,0,.5);
 s([0,1,2,3,4].map(i=>'body-x'+i),.255,.275,(id,t,i)=>add(id,t,.030,.7,.5,0,0,0,.5));
 add('body-floor',.283,.050,.35,1,0,.10,0,.06);add('body-head',.314,.042,.75,.8,0,0,.5,.1);
 add('body-backR',.334,.044,.5,.9,.3,.35,0,0);add('body-backL',.346,.044,-.5,1,-.1,-.35,0,0);
 s(['panR0','panL0','panR1','panL1','panR2','panL2'].map(q=>'body-'+q),.366,.386,(id,t,i)=>add(id,t,.032,i%2?-1:1,.3,.4,.6,0,0));
 s(['wallR0','wallL0','wallR1','wallL1','wallR2','wallL2','wallR3','wallL3','wallR4','wallL4'].map(q=>'body-'+q),.386,.404,(id,t,i)=>add(id,t,.030,i%2?-1:1,.45,.35,0,.9,0));
 s([0,1,2,3,4].flatMap(i=>['body-shelfR'+i,'body-shelfL'+i]),.430,.462,(id,t,i)=>add(id,t,.030,i%2?-1:1,.2,.6,0,0,.5));
 add('body-faceR',.476,.046,.7,.35,.75,.25,0,.08);add('body-faceL',.488,.046,-.6,.6,-.2,-.25,0,-.08);add('body-archR',.520,.034,.8,.1,.8,0,0,.9);add('body-archL',.526,.034,-1,.2,0,0,0,-.9);
 add('body-capR',.540,.040,.5,1,.1,.3,0,.05);add('body-capL',.548,.040,-.4,1,0,-.3,0,-.05);
 s(['doorsR-3','doorsL-3','doorsR-2','doorsL-2','doorsR-1','doorsL-1','doorsR-0','doorsL-0'],.570,.618,(id,t,i)=>add(id,t,.040,i%2?-1:.9,.25,.8,0,i%2?.8:-.8,i%4<2?.25:-.25));
 add('body-gate',.655,.036,-.8,.15,.7,.8,0,0);add('body-hwR',.668,.028,1,.1,.7,0,.9,0);add('body-hwL',.673,.028,-1,.2,.4,0,-.9,0);
 add('rear-h',.680,.030,-.8,0,.8,0,.6,0);add('rear-bR',.685,.028,.9,.1,.8,0,0,.7);add('rear-bL',.689,.028,-1,.1,.6,0,0,-.7);add('rear-m',.698,.038,-1,.10,.7,0,.35,0);add('sub-mR',.708,.026,1,0,.6,.7);add('sub-mL',.711,.026,-1,0,.3,.7);
 s([0,1,2,3,4,5].map(i=>'rack-p'+i),.714,.728,(id,t,i)=>add(id,t,.030,i%2?-.6:.7,1,.1,.3,0,.3));add('rack-rR',.736,.034,.8,.7,.3,0,0,.12);add('rack-rL',.742,.034,-.7,.8,0,0,0,-.12);
 s([0,1,2,3,4,5,6].map(i=>'rack-c'+i),.750,.766,(id,t,i)=>add(id,t,.026,i%2?.8:-.8,.8,0,0,.5,0));s(['light-0','light-1','light-2','light-3','light-b'],.768,.778,(id,t,i)=>add(id,t,.022,i%2?-.9:.9,.6,.3,0,1.2,0))})();
/* ---------- the way out: straight through the door, then a right turn behind the wall. Rear axle leads the sum, front wheels steer */
const PATH=(()=>{let x=RX,y=0,h=0,k=0,o=[];const ds=.05,LB=FX-RX;for(let s=0;s<=44;s+=ds){o.push([x,y,h,Math.atan(LB*k)]);const kt=x>16.6?-1/8.6:0;k+=(kt-k)*Math.min(1,ds*.42);h+=k*ds;x+=Math.cos(h)*ds;y+=Math.sin(h)*ds}return{at(s){const f=C(s/ds,0,o.length-1.001),i=f|0,t=f-i,a=o[i],b=o[i+1];return a.map((v,j)=>L(v,b[j],t))}}})();
const LEN=37;
export class Floor{
 constructor(canvas,o){this.o=o;this.cv=canvas;this.p=0;this.to=0;this.q=0;this.on=false;this.dirty=true;this.calm=!!o.calm;
  const R=this.R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.setClearColor(0x0a0b0d);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.dead=true;o.lost&&o.lost()});
  this.sc=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(40,1,.2,160);this.tick=this.tick.bind(this)}
 async load(){const B=this.o.img,V=this.o.ver||'',tl=new THREE.TextureLoader(),T=async(n,m)=>{const t=await tl.loadAsync(B+n+V);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=!!m;t.minFilter=m?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.anisotropy=m?4:1;return t},small=this.o.small;
  const [J,shop,day,yard,pe,de,b,s]=await Promise.all([fetch(B+'floor.json'+V).then(r=>r.json()),T(small?'shop-m.webp':'shop.webp',1),T('day.webp',1),T('yard.webp',1),T('penv.webp'),T('denv.webp'),raw(this.o,'base'),raw(this.o,'s')]);if(this.dead)return;
  this.hall(J,shop,day,yard);this.envs(pe,de);this.truck(b,s);this.ready=true;this.size(this.w,this.h);this.R.compile(this.sc,this.cam);this.dirty=true;this.kick()}
 /* ---------- the hall */
 hall(J,shop,day,yard){const basis=(y,p)=>{y*=RAD;p*=RAD;const f=yup(Math.cos(y)*Math.cos(p),Math.sin(y)*Math.cos(p),Math.sin(p)).normalize(),r=yup(Math.sin(y),-Math.cos(y),0).normalize();return[f,r,new V3().crossVectors(r,f).normalize()]},cam=yup(...J.cam),A=basis(J.yaw,J.pitch),Y=basis(J.yard.yaw,J.yard.pitch);this.C0=cam;
  this.U={tS:{value:shop},tD:{value:day},tY:{value:yard},c:{value:cam},f:{value:A[0]},r:{value:A[1]},u:{value:A[2]},k:{value:new THREE.Vector2(Math.tan(J.hf*RAD/2),Math.tan(J.hf*RAD/2)/J.asp)},f2:{value:Y[0]},r2:{value:Y[1]},u2:{value:Y[2]},k2:{value:new THREE.Vector2(Math.tan(J.yard.hf*RAD/2),Math.tan(J.yard.hf*RAD/2)/J.yard.asp)},lS:{value:1},lD:{value:0}};
  const vs='varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',hd='uniform sampler2D tS,tD,tY;uniform vec3 c,f,r,u,f2,r2,u2;uniform vec2 k,k2;uniform float lS,lD;varying vec3 w;vec3 dec(vec3 e){e=pow(min(e,vec3(.992)),vec3(2.2));return e/(1.-e);}vec2 pj(vec3 d,vec3 F,vec3 R,vec3 U,vec2 K){float z=max(.001,dot(d,F));return .5+.5*vec2(dot(d,R)/z/K.x,dot(d,U)/z/K.y);}\n',ft='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const mk=b=>new THREE.ShaderMaterial({uniforms:this.U,vertexShader:vs,fragmentShader:hd+b+ft,side:THREE.DoubleSide});
  const inM=mk('void main(){vec2 q=pj(w-c,f,r,u,k);vec3 o=dec(texture2D(tS,q).rgb)*lS+dec(texture2D(tD,q).rgb)*lD;gl_FragColor=vec4(o,1.);'),outM=mk('void main(){vec2 q=pj(w-c,f2,r2,u2,k2);gl_FragColor=vec4(dec(texture2D(tY,q).rgb)*max(lD,.0),1.);');
  const G=[];for(const [x0,x1,y0,y1,z0,z1] of J.boxes){const g=new THREE.BoxGeometry(x1-x0,Math.max(.002,z1-z0),y1-y0);g.translate((x0+x1)/2,(z0+z1)/2,-(y0+y1)/2);G.push(g)}
  const pl=(a,b,c_,d)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([a,b,c_,a,c_,d].flatMap(v=>{const q=yup(...v);return[q.x,q.y,q.z]}),3));return g},HZ=8.4,x0=-17,yp=11.5,yn=-13,far=X1+.28;
  const room=[pl([x0,yn,0],[far,yn,0],[far,yp,0],[x0,yp,0]),pl([x0,yn,HZ],[far,yn,HZ],[far,yp,HZ],[x0,yp,HZ]),pl([x0,yn,0],[far,yn,0],[far,yn,HZ],[x0,yn,HZ]),pl([x0,yn,0],[x0,yp,0],[x0,yp,HZ],[x0,yn,HZ])];
  const one=mergeGeometries([...G.map(g=>{const q=g.toNonIndexed();q.deleteAttribute('normal');q.deleteAttribute('uv');return q}),...room]);const m=new THREE.Mesh(one,inM);m.frustumCulled=false;this.sc.add(m);
  const out=new THREE.Mesh(mergeGeometries([pl([far,-60,0],[46,-60,0],[46,60,0],[far,60,0]),pl([46,-60,0],[46,60,0],[46,60,46],[46,-60,46])]),outM);out.frustumCulled=false;this.sc.add(out);this.outside=out;this.hallM=[m,out];
  /* the door: eight steel sections that ride up behind the wall */
  const dg=[];for(let i=0;i<8;i++){const h=DH/8,g=new THREE.BoxGeometry(.045,h-.012,DW*2+.24);g.translate(0,h*(i+.5),0);dg.push(g);for(const y of[.28,.72]){const r=new THREE.BoxGeometry(.02,.03,DW*2+.2);r.translate(-.028,h*(i+y),0);dg.push(r)}}
  const d=this.door=new THREE.Mesh(mergeGeometries(dg),new THREE.MeshStandardMaterial({color:0x8f959b,roughness:.55,metalness:.25}));d.position.x=X1+.325;this.sc.add(d);
  /* shade and reflection on the floor */
  const sg=new THREE.PlaneGeometry(70,34);const sh=this.shade=new THREE.Mesh(sg,new THREE.ShadowMaterial({opacity:.42,color:0x000000}));sh.rotation.x=-Math.PI/2;sh.position.set(14,.006,0);sh.receiveShadow=true;sh.renderOrder=3;this.sc.add(sh);
  this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:0});this.rm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{t:{value:this.rt.texture},s:{value:new THREE.Vector2(1,1)},a:{value:1},cp:{value:new V3()}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`uniform sampler2D t;uniform vec2 s;uniform float a;uniform vec3 cp;varying vec3 w;void main(){vec2 q=gl_FragCoord.xy/s;float d=length(w-cp);vec2 e=vec2(.0016,.0040)*clamp(12./d,.4,1.6);vec4 o=vec4(0.);float n=0.;for(int i=-2;i<=2;i++)for(int j=-3;j<=3;j++){float k=exp(-float(i*i)*.3-float(j*j)*.16);o+=texture2D(t,q+e*vec2(float(i),float(j)))*k;n+=k;}o/=n;vec3 v=normalize(cp-w);float f=(.09+.44*pow(1.-abs(v.y),3.2))*a;gl_FragColor=vec4(o.rgb*f,o.a*f*.85);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});this.rm.toneMapped=true;const rf=this.refl=new THREE.Mesh(sg,this.rm);rf.rotation.x=-Math.PI/2;rf.position.set(14,.009,0);rf.renderOrder=4;this.sc.add(rf);
  /* contact shade measured from under the truck, travels with it */
  const N=384,mt=()=>new THREE.WebGLRenderTarget(N,N,{generateMipmaps:false});this.ct=[mt(),mt()];this.cc=new THREE.OrthographicCamera(-4.6,4.6,4.6,-4.6,0,1.1);this.cd=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float d;void main(){float a=1.-d/1.1;gl_FragColor=vec4(a*a*.95,0.,0.,1.);}',blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthTest:false});
  this.cb=new THREE.ShaderMaterial({uniforms:{t:{value:null},h:{value:new THREE.Vector2()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform vec2 h;varying vec2 v;void main(){float s=0.,w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/16.);s+=texture2D(t,v+h*float(i)).r*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}',depthTest:false});this.qs=new THREE.Scene();this.qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.cb);this.qm.frustumCulled=false;this.qs.add(this.qm);this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const cp=this.cp=new THREE.Mesh(new THREE.PlaneGeometry(9.2,9.2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:this.ct[0].texture}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=vec4(.002,.002,.003,min(.94,texture2D(t,vec2(1.-v.x,v.y)).r*1.5));}'}));cp.rotation.x=-Math.PI/2;cp.position.set(-2.4,.012,0);cp.renderOrder=5;
  const k=this.key=new THREE.DirectionalLight(0xffffff,1);k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-6.5,right:6.5,top:6,bottom:-6,near:1,far:26});k.shadow.radius=5;k.shadow.bias=-.0004;k.shadow.normalBias=.022;this.sc.add(k,k.target)}
 /* ---------- what the paint reflects: the hall's own panorama, daylight mixed in as the door goes up and the truck nears it */
 envs(pe,de){this.em=new THREE.ShaderMaterial({uniforms:{a:{value:pe},b:{value:de},k:{value:new THREE.Vector3()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D a,b;uniform vec3 k;varying vec2 v;vec3 dec(vec3 e){e=pow(min(e,vec3(.992)),vec3(2.2));return e/(1.-e);}void main(){vec3 sky=mix(vec3(.55,.60,.68),vec3(1.7,1.9,2.2),smoothstep(.46,.62,v.y))*k.z;gl_FragColor=vec4(dec(texture2D(a,v).rgb)*k.x+dec(texture2D(b,v).rgb)*k.y+sky,1.);}',depthTest:false});this.er=new THREE.WebGLRenderTarget(512,256,{type:THREE.HalfFloatType,generateMipmaps:false});this.er.texture.mapping=THREE.EquirectangularReflectionMapping;this.pm=new THREE.PMREMGenerator(this.R);this.ek=''}
 envAt(x,y,z){const k=[x,y,z].map(v=>v.toFixed(z||y?1:2)).join();if(k===this.ek)return;this.ek=k;const R=this.R,m=this.qm.material;this.em.uniforms.k.value.set(x,y,z);this.qm.material=this.em;const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;R.setRenderTarget(this.er);R.render(this.qs,this.qc);R.setRenderTarget(null);R.toneMapping=tm;this.qm.material=m;this.pt=this.pm.fromEquirectangular(this.er.texture,this.pt||null);this.sc.environment=this.pt.texture}
 /* ---------- the truck */
 truck(b,s){const SF=surfaces(),MB=paints(SF,b.ao),MS=paints(SF,s.ao),root=this.root=new THREE.Group(),sp=this.sprung=new THREE.Group(),wh=this.wheels=[];this.flyG=new THREE.Group();this.doneG=new THREE.Group();
  const mesh=(g,m)=>{const q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;return q},join=(src,ids,M,to)=>{const J={};for(const id of ids)for(const [g,mt] of src.pieces[id]||[])(J[mt]=J[mt]||[]).push(g);for(const mt in J)to.add(mesh(J[mt].length>1?mergeGeometries(J[mt]):J[mt][0],M[mt]||M.grey))};
  join(b,['cab','hood','bumper','chassis','engine','tank','batt'],MB,sp);const un=new THREE.Group();join(b,['drive'],MB,un);root.add(un);
  for(const id of['wf','wfr','wr','wrr']){const fr=id[1]==='f',pv=yup(fr?FX:RX,0,WR),y=new THREE.Group(),r=new THREE.Group();y.position.copy(pv);for(const [g,mt] of b.pieces[id]){const m=mesh(g,MB[mt]||MB.grey);m.position.copy(pv).negate();r.add(m)}y.add(r);root.add(y);wh.push({y,r,fr})}
  this.fly=[];const c=new V3();for(const id in s.pieces){const f=F[id];if(!f){console.warn('no path',id);continue}const bx=new THREE.Box3();s.pieces[id].forEach(([g])=>bx.union(g.boundingBox));bx.getCenter(c);const g=new THREE.Group();for(const [ge,mt] of s.pieces[id]){const m=mesh(ge,MS[mt]||MS.grey);m.position.copy(c).negate();g.add(m)}g.position.copy(c);this.flyG.add(g);this.fly.push({g,c:c.clone(),f,id})}
  this.fin=()=>{if(this.doneG.children.length)return;join(s,Object.keys(s.pieces),MS,this.doneG)};
  sp.add(this.flyG,this.doneG);root.add(sp,this.cp);this.wrap=new THREE.Group();this.wrap.add(root);this.sc.add(this.wrap);this.mats=[MB,MS];const id=window.requestIdleCallback||(f=>setTimeout(f,900));id(()=>this.fin())}
 /* ---------- everything from one number */
 pose(p){const as=this.as,side=as>1.15?1:0;/* screen directions on the shop floor */const Rr=yup(.63,-.777,0),Tn=yup(-.777,-.63,0);
  const done=p>=.803;if(done)this.fin();this.flyG.visible=!done;this.doneG.visible=done;
  if(!done)for(const q of this.fly){const [t0,d,r,u,n,a,b,c]=q.f,t=C((p-t0)/d);const v=t>0;q.g.visible=v;if(!v)continue;
    /* swing in on the hoist, slow over the spot, then settle straight down the last hand's width */
    const h=1-Math.pow(1-C(t/.86),3),z=t<.62?1-Math.pow(1-t/.62,2.4)*1:1,seat=1-S(.70,1,t),rt=Math.pow(1-C(t/.88),2.2);
    const rr=side?r*4.6:Math.sign(r||1)*(3.4+Math.abs(r)*1.8),uu=side?u*5.2:u*2.4,nn=n*2.2;q.g.position.copy(q.c).addScaledVector(Rr,rr*(1-h)).addScaledVector(Tn,nn*(1-h));q.g.position.y+=uu*(1-z)+(u>.4?.16:.03)*seat;if(q.id[0]==='d'||/face|arch|shelf|hw/.test(q.id)){q.g.position.z+=(q.c.z>0?1:-1)*.22*seat;q.g.position.y-=.03*seat}q.g.rotation.set(a*rt,b*rt,c*rt)}
  const open=S(DOOR[0],DOOR[1],p),dq=C((p-DRIVE[0])/(DRIVE[1]-DRIVE[0])),s=LEN*Math.pow(dq,1.75);this.s=s;const [ax,ay,h,st]=PATH.at(s);
  this.door.position.y=open*(DH-.10);this.door.visible=open<.999;this.outside.visible=open>.004;
  /* rear axle sits on the path; the body leans back as it pulls away and nods over the threshold */
  const root=this.root;root.rotation.y=h;const o=yup(ax-RX*Math.cos(h),ay-RX*Math.sin(h),0);root.position.copy(o);const bump=x=>{const d=x-(X1+.14);return Math.exp(-d*d*5)*.014+Math.exp(-Math.max(0,d)*1.5)*Math.sin(Math.max(0,d)*5)*.007},fx=ax+(FX-RX)*Math.cos(h),bF=bump(fx),bR=bump(ax),pull=S(0,.05,dq)*(1-S(.12,.45,dq))*.0075+.0008*Math.sin(s*2.1)*S(0,.1,dq);
  this.sprung.rotation.z=pull+(bF-bR)/4.5;this.sprung.position.y=(bF+bR)/2+.0015*Math.sin(s*3.3)*S(0,.1,dq);for(const w of this.wheels){w.r.rotation.z=-s/WR;if(w.fr)w.y.rotation.y=st}
  /* light */
  const U=this.U,near=S(3,14,ax+5),out=S(12,17.5,ax+3),day=open*open*(3-2*open);U.lS.value=1.0;U.lD.value=day*1.0;this.day=day;
  this.envAt(2.4*(1-out*.85),day*(1+near*5)*(1-out*.6),out*day);this.sc.environmentIntensity=1.05;
  const k=this.key,A=yup(-2.6,-2.2,9),Bx=yup(9.5,-5.5,7);k.target.position.copy(o).add(yup(-2.2,0,0).applyAxisAngle(new V3(0,1,0),h));const q=near*day*.0+out*day;k.position.copy(k.target.position).add(A.lerp(Bx,q));k.intensity=L(2.1,4.6,q);k.color.setRGB(1,L(.985,.91,q),L(.97,.80,q));this.shade.material.opacity=L(.36,.52,q);
  /* camera: nearly still while parts come in, one slow step forward at the end, eyes on the truck as it leaves */
  const w=C((as-.5)/1.1),hf=L(L(33,51,w),L(28,36,w),S(DRIVE[0]-.02,DRIVE[0]+.075,p)),grow=S(.78,.86,p)*(1-S(.87,.93,p)),yb=L(44.2,38,w),ctr=new V3(-2.2,0,0),tb=Math.atan2((root.position.z*-1)-(-8.0)+0,(o.x-2.2*Math.cos(h))+11.9)/RAD;
  const yaw=L(yb-1.2*S(0,.8,p)*w,Math.max(16.4,L(tb,17.2,S(.25,.75,dq))),S(DOOR[0],DRIVE[0]+.05,p)*S(.0,.35,dq+.02+S(DOOR[0],DOOR[1],p)*L(.09,.22,w))),pit=L(L(-3.2,-.9,w),L(-1.5,.4,w),S(DRIVE[0],DRIVE[1],p));
  const cp=this.C0.clone().add(yup(L(-.35,.55,S(0,.8,p))+.35*S(.8,1,p),L(-.28,.30,S(0,.8,p)),L(.10,-.12,S(0,.85,p))));const fz=hf*(1-.07*grow);this.cam.position.copy(cp);this.cam.lookAt(cp.clone().add(yup(Math.cos(yaw*RAD)*Math.cos(pit*RAD),Math.sin(yaw*RAD)*Math.cos(pit*RAD),Math.sin(pit*RAD))));let vf=2*Math.atan(Math.tan(fz*RAD/2)/as)/RAD;this.cam.fov=Math.min(62,vf);this.cam.updateProjectionMatrix();this.cam.updateMatrixWorld()}
 draw(){const R=this.R,sc=this.sc;this.wrap.updateMatrixWorld(true);
  /* contact shade */
  const hid=[...this.hallM,this.door,this.shade,this.refl,this.cp],vis=hid.map(h=>h.visible);hid.forEach(h=>h.visible=false);const c=this.root.localToWorld(yup(-2.4,0,0)),cc=this.cc;cc.position.set(c.x,0,c.z);cc.up.set(Math.sin(-this.root.rotation.y)*-1,0,-Math.cos(this.root.rotation.y));cc.up.set(-Math.sin(this.root.rotation.y),0,-Math.cos(this.root.rotation.y));cc.lookAt(c.x,1,c.z);cc.updateMatrixWorld();
  const col=R.getClearColor(new THREE.Color()),su=R.shadowMap.needsUpdate;R.shadowMap.needsUpdate=false;sc.overrideMaterial=this.cd;R.setClearColor(0,0);const env=sc.environment;R.setRenderTarget(this.ct[0]);R.clear();R.render(sc,cc);sc.overrideMaterial=null;this.qm.material=this.cb;for(const s of[1.5,.8]){this.cb.uniforms.t.value=this.ct[0].texture;this.cb.uniforms.h.value.set(s/384,0);R.setRenderTarget(this.ct[1]);R.render(this.qs,this.qc);this.cb.uniforms.t.value=this.ct[1].texture;this.cb.uniforms.h.value.set(0,s/384);R.setRenderTarget(this.ct[0]);R.render(this.qs,this.qc)}
  R.shadowMap.needsUpdate=true;
  /* reflection: the same truck, upside down under the floor */
  if(this.q<3&&this.root.position.x<13){this.wrap.scale.y=-1;this.wrap.updateMatrixWorld(true);R.setRenderTarget(this.rt);R.clear();const ks=this.key.castShadow;this.key.castShadow=false;const tm=R.toneMapping;R.render(sc,this.cam);this.key.castShadow=ks;this.wrap.scale.y=1;this.wrap.updateMatrixWorld(true);this.rm.uniforms.a.value=1-S(8,13,this.root.position.x);vis[4]=true}else vis[4]=false;
  R.setRenderTarget(null);R.setClearColor(col,1);hid.forEach((h,i)=>h.visible=vis[i]);this.cp.visible=true;this.rm.uniforms.s.value.set(this.w*this.dpr,this.h*this.dpr);this.rm.uniforms.cp.value.copy(this.cam.position);R.render(sc,this.cam)}
 size(w,h){if(w<2||h<2)return;this.w=w;this.h=h;this.as=w/h;const base=Math.min(devicePixelRatio||1,2),max=Math.sqrt(3.2e6/(w*h));this.dpr=Math.max(.55,Math.min(base,max)*[1,.78,.6,.45][this.q]);this.R.setPixelRatio(this.dpr);this.R.setSize(w,h,false);this.cam.aspect=w/h;this.rt&&this.rt.setSize(Math.round(420*w/h),420);this.dirty=true;this.kick()}
 set(p){this.to=C(p);this.kick()}
 run(v){if(this.on===v)return;this.on=v;if(v){this.last=0;this.dirty=true;this.kick()}}
 kick(){if(this.on&&!this.raf&&!this.dead&&this.ready)this.raf=requestAnimationFrame(this.tick)}
 tick(now){this.raf=0;if(!this.on||this.dead||!this.ready)return;const gap=this.last?now-this.last:0,dt=Math.min(.06,gap/1000||.016);this.last=now;const d=this.to-this.p,go=Math.abs(d)>.00006;this.p=this.calm||!go?this.to:this.p+d*(1-Math.exp(-dt*8.5));
  if(go||this.dirty){this.dirty=false;this.pose(this.p);this.draw();this.o.frame&&this.o.frame(this.p)}
  if(go&&gap>120&&gap<900&&(this.bad=(this.bad||0)+1)>4&&this.q<3){this.q=Math.min(3,this.q+(gap>240?2:1));this.bad=0;this.slow=0;this.size(this.w,this.h)}else if(go&&gap&&gap<400){this.slow=(this.slow||16)*.94+gap*.06;this.cnt=(this.cnt||0)+1;if(this.cnt>45&&this.slow>32&&this.q<3){this.q++;this.cnt=0;this.slow=16;this.size(this.w,this.h)}}
  if(go)this.kick();else this.last=0}
 info(){const i=this.R.info;return{tri:i.render.triangles,calls:i.render.calls,q:this.q,dpr:this.dpr,p:this.p}}
 dispose(){this.on=false;this.dead=true;cancelAnimationFrame(this.raf);this.R.dispose();this.R.forceContextLoss()}
}
