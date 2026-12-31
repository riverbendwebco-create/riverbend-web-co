/* The truck. One set of shapes, posed from plain numbers: how high the body rides, where each axle hangs, which parts are bolted on, how far any part has been pulled away.
   What it looks like (geometry, materials) and what was chosen (cfg) never mix, so a new wheel or bumper is one line in data.js. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {shapes,shade,forget} from './shapes.js';
import {breathe} from './pace.js';
import {surfaces,paints,patch,cutIn,RAWP} from './mats.js';
export const V3=THREE.Vector3,C=(v,a=0,b=1)=>v<a?a:v>b?b:v,S=(a,b,x)=>{x=C((x-a)/(b-a));return x*x*(3-2*x)},L=(a,b,t)=>a+(b-a)*t,RAD=Math.PI/180;
export const WR=.44,FX=.215,RX=-3.845,CTOP=.945,CBOT=.505,R0=.4675,RB=.254;
const FILES=['core','sus','acc','whl'];
/* ---------- the trucks. Geometry lives in its own file per truck, everything that hangs on it is placed from these numbers (meters, x forward):
   dx: how much further back the rear axle sits, k: size of the whole truck, hw: which factory wheels it wears. All five bodies are our own designs */
export const TRUCKS={ford:{file:'b-ford',dx:0,k:1},ram:{file:'b-ram',dx:.105,k:1},chevy:{file:'b-chevy',dx:.02,k:1},gmc:{file:'b-gmc',dx:.02,k:1},toyota:{file:'b-toyota',dx:.245,k:.955}};
/* parts that sit on the rear axle or behind it move back with it */
const BACK=/^(axr|rs[SN]|blk|leaf|tr|tip)/;
/* parts that ride on the springs. The rest hang on the front or rear axle */
const FRONT=/^(axf|steer|stab|coil|sh[SN]l)/,REAR=/^(axr|rs[SN]l|blk)/;
/* stand-in colors for shadows, reflections and taps */
const LOW={paint:[0x0a0b0d,.3,0],susp:[0x0a4be0,.4,.2],wface:[0xc4c8cc,.25,1],chrome:[0xe9ecef,.12,1],rim:[0xaeb2b6,.34,.8],alu:[0xb7bbc0,.46,1],steel:[0x7d8288,.44,1],disc:[0x9a9ea3,.4,1],plate:[0xb4b8bd,.4,1],rubber:[0x1b1b1c,.86,0],wheel:[0x101113,.4,.3],amber:[0xc24a02,.3,0],tail:[0x8c0508,.3,0],grey:[0x3a3d41,.6,.4],dark:[0x17181a,.6,0]};
export class Rig{
 constructor(o){this.o=o;this.root=new THREE.Group();this.body=new THREE.Group();this.axF=new THREE.Group();this.axR=new THREE.Group();this.root.add(this.body,this.axF,this.axR);this.P={};this.HI=[];this.LO=[];this.sets=[];this.rimK={value:0};this.dimK={value:1};this.camo={value:0};this.mudK={value:0};this.pool={value:new V3()};
  this.wheels=[];for(const x of[FX,RX])for(const s of[1,-1]){const st=new THREE.Group(),sp=new THREE.Group();st.add(sp);this.root.add(st);this.wheels.push({x,s,f:x===FX,st,sp,off:new V3(),lean:0,cur:null,old:null,t:1})}
  this.dx=0;this.k=1;this.cur=null;this.lift=0;this.B=0;this.AF=0;this.AR=0;this.tr=R0;this.cfg={}}
 /* ---------- fetch and unpack, in short turns */
 async load(live,first='ford'){const o=this.o;this.live=live;const [SF,...r]=await Promise.all([surfaces(),...FILES.flatMap(n=>[shapes(o,n),shapes(o,n,true),shade(o,n)])]);if(!live())return;this.SF=SF;
  /* the light stand-in: one material for every part, its colors come from a small table */
  const K=Object.keys(LOW);this.LI=Object.fromEntries(K.map((k,i)=>[k,i]));this.pal=K.map(k=>new THREE.Color(LOW[k][0]));const prm=K.map(k=>new THREE.Vector2(LOW[k][1],LOW[k][2]));
  this.LM=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,envMapIntensity:.8});this.LM.onBeforeCompile=s=>{s.uniforms.pal={value:this.pal};s.uniforms.prm={value:prm};const n=K.length;s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nattribute float mi;uniform vec3 pal[${n}];uniform vec2 prm[${n}];varying vec3 vP;varying vec2 vQ;`).replace('#include <begin_vertex>','#include <begin_vertex>\nint q=int(mi+.5);vP=pal[q];vQ=prm[q];');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec2 vQ;').replace('#include <color_fragment>','diffuseColor.rgb=vP;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vQ.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vQ.y;')};
  for(let i=0;i<4;i++){const F=r[i*3],Lo=r[i*3+1],set=this.mats(paints(SF,r[i*3+2]));this.sets.push(set);await breathe(1);if(FILES[i]==='whl'){this.whl={F,Lo,set};continue}
   for(const id in F){this.P[id]=await this.part(id,F[id],Lo[id],set);this.seat(this.P[id]);if(!live())return}}
  this.pics(this.P);await this.truck(first);this.glow('led',1.6);this.pose()}
 async part(id,F,Lo,set){const p={id,g:new THREE.Group(),box:new THREE.Box3(),off:new V3(),bx:0,hi:[],lo:[],set,on:true},J={};for(const [g,mt] of F)(J[mt]=J[mt]||[]).push(g);
  for(const mt in J){const ge=this.one(J[mt]);p.box.union(ge.boundingBox);const m=new THREE.Mesh(ge,set.n[mt]||set.n.grey);m.receiveShadow=true;m.userData={p:id,mt:set.n[mt]?mt:'grey'};if(m.material.userData.clear)m.renderOrder=mt==='lens'?6:5;p.g.add(m);p.hi.push(m);await breathe()}
  if(Lo&&Lo.length){const m=new THREE.Mesh(this.lite(Lo),this.LM);m.castShadow=true;m.visible=false;m.userData={p:id};p.g.add(m);p.lo.push(m);await breathe()}
  p.bx=BACK.test(id)?1:0;return p}
 lite(Lo){return this.one(Lo.map(([g,mt])=>{const q=new THREE.BufferGeometry();q.setAttribute('position',g.attributes.position);q.setAttribute('normal',g.attributes.normal);if(g.index)q.setIndex(g.index);const n=g.attributes.position.count;q.setAttribute('mi',new THREE.BufferAttribute(new Float32Array(n).fill(this.LI[mt]??this.LI.dark),1));return q}))}
 seat(p){(FRONT.test(p.id)?this.axF:REAR.test(p.id)?this.axR:this.body).add(p.g);this.HI.push(...p.hi);this.LO.push(...p.lo)}
 unseat(p){p.g.removeFromParent();this.HI=this.HI.filter(m=>!p.hi.includes(m));this.LO=this.LO.filter(m=>!p.lo.includes(m))}
 /* ---------- one truck body at a time. Fetched when it is first picked, the last three stay in memory */
 fetchTruck(k){this.TK=this.TK||{};if(this.TK[k])return this.TK[k];const o=this.o,n=TRUCKS[k].file;const q=this.TK[k]=(async()=>{const [F,Lo,ao]=await Promise.all([shapes(o,n),shapes(o,n,true),shade(o,n)]);if(!this.live())return null;const set=this.mats(paints(this.SF,ao)),P={};for(const id in F){P[id]=await this.part(id,F[id],Lo[id],set);if(!this.live())return null}const T={k,P,set,ao};this.pics(P,T);(this.TR=this.TR||{})[k]=T;return T})();q.catch(()=>{delete this.TK[k];forget(n)});return q}
 async truck(k,mount=true){const T=await this.fetchTruck(k);if(!T||!mount)return T;this.mount(T);return T}
 mount(T){if(this.cur===T)return;const old=this.cur;if(old){for(const id in old.P){this.unseat(old.P[id]);delete this.P[id]}this.sets=this.sets.filter(s=>s!==old.set)}this.cur=T;this.tk_=T.k;const v=TRUCKS[T.k];this.dx=v.dx;this.k=v.k;this.sets.push(T.set);for(const id in T.P){const p=T.P[id];this.P[id]=p;if(old&&old.P[id])p.on=old.P[id].on;p.g.visible=p.on;this.seat(p)}
  /* same colors and lamps as before the change */
  for(const n in this.tint||{})this.color(n,...this.tint[n]);for(const n in this.lit||{})this.glow(n,this.lit[n]);this.root.scale.setScalar(v.k);for(const w of this.wheels)if(!w.f)w.x=RX-v.dx;
  this.used=[T.k,...(this.used||[]).filter(q=>q!==T.k&&q!=='ford')];for(const q of this.used.splice(3))this.drop(q);this.isLow!=null&&this.low(this.isLow)}
 drop(k){const q=this.TK[k];delete this.TK[k];delete this.TR[k];q&&q.then(T=>{if(!T||T===this.cur)return;for(const id in T.P)for(const m of[...T.P[id].hi,...T.P[id].lo])m.geometry.dispose();T.ao.dispose();for(const a of['n','hi','dim'])for(const n in T.set[a])T.set[a][n].dispose();forget(TRUCKS[k].file)})}
 /* where the truck stands: middle, nose, tail. For the cameras */
 get mid(){return -1.8-this.dx/2}
 one(G){const g=G.length>1?mergeGeometries(G.map(q=>this.same(q,G))):G[0];if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingSphere)g.computeBoundingSphere();return g}
 same(q,G){return q}
 /* highlight and dim are the same programs with other numbers. Paint also knows a digital camouflage pattern */
 mats(M){const one={value:1},nil={value:0},set={n:{},hi:{},dim:{}},make=(m,rk,dk,n)=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.userData=m.userData;if(n==='paint'){patch(c,'cm',s=>{RAWP(s);s.uniforms.cM=this.camo;cutIn(s,'#include <common>','uniform float cM;float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float blk(vec2 p,float s){vec2 i=floor(p*s);return hh(i);}',1);cutIn(s,'#include <color_fragment>','if(cM>.01){vec3 an=abs(vRn);vec2 q=an.z>.5?vRaw.xy:an.y>.55?vRaw.xz:vRaw.zy;float a=blk(q+3.1,3.1)*.42+blk(q+9.7,6.3)*.30+blk(q+1.3,13.)*.18+blk(q+7.,26.)*.10;vec3 c0=vec3(.62,.63,.64),c1=vec3(.30,.31,.33),c2=vec3(.085,.09,.10),c3=vec3(.80,.81,.82);vec3 cc=a<.40?c2:a<.50?c1:a<.62?c0:c3;diffuseColor.rgb=mix(diffuseColor.rgb,cc,cM);}',1)})}
   return patch(c,'v',s=>{s.uniforms.rimK=rk;s.uniforms.dimK=dk;cutIn(s,'#include <common>','uniform float rimK,dimK;',1);cutIn(s,'#include <opaque_fragment>','float rf=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),3.2);outgoingLight=(outgoingLight+vec3(.10,.38,1.)*(rf*.42+.012)*rimK)*dimK;')})};
  for(const n in M){const m=M[n];set.n[n]=make(m,nil,one,n);set.hi[n]=m.userData.clear?set.n[n]:make(m,this.rimK,one,n);set.dim[n]=make(m,nil,this.dimK,n)}return set}
 each(n,f){for(const s of this.sets)for(const k of['n','hi','dim'])if(s[k][n])f(s[k][n])}
 /* ---------- choices */
 color(n,hex,o={},only){this.tint=this.tint||{};if(!only)this.tint[n]=[hex,o];const all=this.sets;if(only)this.sets=[this.whl.set];this.each(n,m=>{m.color.set(hex);for(const k in o)m[k]=o[k]});this.sets=all;if(this.LI&&this.LI[n]!=null&&(!only||n!=='wface'))this.pal[this.LI[n]].set(hex)}
 glow(n,v){(this.lit=this.lit||{})[n]=v;this.each(n,m=>m.emissiveIntensity=v);for(const h of this.halos)if(h.n===n)h.m.material.uniforms.k.value=v*h.g}
 /* a soft bloom right at each lamp, facing the camera, strongest when it looks at you */
 pics(P,T){const at=(id,mt)=>{const p=P[id],m=p&&p.hi.find(q=>q.userData.mt===mt);return m?m.geometry.boundingBox:null},H=[],add=(id,n,x,y,z,w,h,g)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},s:{value:new THREE.Vector2(w,h)}},vertexShader:'uniform vec2 s;varying vec2 v;varying float f;void main(){v=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 n=normalize(normalMatrix*vec3(1.,0.,0.));f=max(0.,dot(n,normalize(-c.xyz)));vec3 X=normalMatrix*vec3(0.,0.,1.);c.xyz+=normalize(-c.xyz)*.10;c.xy+=vec2(position.x*(.35+.65*abs(X.x))*s.x,position.y*s.y);gl_Position=projectionMatrix*c;}',fragmentShader:'uniform float k;varying vec2 v;varying float f;void main(){float d=max(0.,1.-length(v));gl_FragColor=vec4(vec3(.82,.90,1.)*k*f*f*(d*d*d*.9+d*.10),1.);}'}));m.position.set(x,y,z);m.renderOrder=8;m.raycast=()=>{};m.userData={fx:1};P[id].g.add(m);H.push({n,m,g})};let b=at('bar','lbar');if(b)for(let i=-2;i<=2;i++)add('bar','lbar',b.max.x,(b.min.y+b.max.y)/2,i*(b.max.z-b.min.z)/5.4,.62,.42,.36);b=at('bumpN','lbar')||at('bumpN','fog');if(b)for(const i of[-1,0,1])add('bumpN',at('bumpN','lbar')?'fog':'fog',b.max.x,(b.min.y+b.max.y)/2,i*.24,.5,.32,.26);b=at('body','led');if(b)for(const i of[-1,1])add('body','led',b.max.x-.03,(b.min.y+b.max.y)/2,i*(b.max.z-.12),.62,.5,.52);(T||this).halo=H}
 get halos(){return[...(this.halo||[]),...(this.cur&&this.cur.halo||[])]}
 show(id,v){const p=this.P[id];if(p){p.on=v;p.g.visible=v}}
 /* the rubber alone grows or shrinks, the wheel keeps its size */
 tire(kind,R,low){const src=(low?this.whl.Lo:this.whl.F)[kind],key=kind+R+(low?'l':'');this.tc=this.tc||{};if(this.tc[key])return this.tc[key];const k=kind==='tS'?1:(R-RB)/(R0-RB);return this.tc[key]=(src||[]).map(([g,mt])=>{if(k===1)return[g,mt];const q=g.clone(),a=q.attributes.position=g.attributes.position.clone(),v=a.array;for(let i=0;i<v.length;i+=3){const r=Math.hypot(v[i],v[i+1]);if(r>RB){const f=(RB+(r-RB)*k)/r;v[i]*=f;v[i+1]*=f}v[i+2]*=L(1,k,.55)}q.boundingBox=null;q.boundingSphere=null;q.computeBoundingSphere();q.computeBoundingBox();return[q,mt]})}
 set_(kind,wheel,R,s){const g=new THREE.Group(),W=this.whl;for(const [ge,mt] of [...this.tire(kind,R),...(W.F[wheel]||[])]){const m=new THREE.Mesh(ge,W.set.n[mt]||W.set.n.grey);m.receiveShadow=true;m.userData={p:'wheels',mt:W.set.n[mt]?mt:'grey'};g.add(m)}
  const key=kind+R+wheel;this.wl=this.wl||{};const lo=this.wl[key]=this.wl[key]||this.lite([...this.tire(kind,R,true),...(W.Lo[wheel]||[])]),m=new THREE.Mesh(lo,this.LM);m.castShadow=true;m.visible=false;m.userData={p:'wheels',lo:1};g.add(m);g.rotation.y=s>0?0:Math.PI;return g}
 /* s=+1 is the driver's side, +y in the model, -z here */
 fit(kind,wheel,R,anim){R/=this.k;const id=kind+wheel+R.toFixed(4);if(this.fitted===id)return;this.fitted=id;this.tk=kind;this.wk=wheel;this.goalR=R;if(!anim||this.tr==null)this.tr=R;this.trk=kind==='tS'?.85:.875;for(const w of this.wheels){if(w.old)w.sp.remove(w.old);w.old=w.cur;w.cur=this.set_(kind,wheel,R,w.s);w.sp.add(w.cur);if(anim&&w.old)w.t=-(w.f?0:.12)-(w.s>0?0:.06);else{if(w.old)w.sp.remove(w.old);w.old=null;w.t=1}}this.pose()}
 /* what is drawn for people, what is drawn for shadows */
 low(v){this.isLow=v;for(const h of this.halos)h.m.visible=!v;for(const m of this.HI)m.visible=!v;for(const m of this.LO)m.visible=v;for(const w of this.wheels)for(const g of[w.cur,w.old])if(g)for(const m of g.children)m.visible=m.userData.lo?v:!v}
 paint(sel,dim){for(const id in this.P){const p=this.P[id],k=sel?(sel.includes(id)?'hi':'dim'):dim?'dim':'n';for(const m of p.hi)m.material=p.set[k][m.userData.mt]}const s=this.whl.set,k=sel?(sel.includes('wheels')?'hi':'dim'):dim?'dim':'n';for(const w of this.wheels)for(const g of[w.cur,w.old])if(g)for(const m of g.children)if(!m.userData.lo)m.material=s[k][m.userData.mt]}
 /* ---------- everything from the numbers */
 pose(){const {B,AF,AR,P}=this,hf=B-AF,hr=B-AR;this.body.position.y=B;this.axF.position.y=AF;this.axR.position.y=AR;
  const dx=this.dx;for(const id in P){const p=P[id],g=p.g;g.position.copy(p.off);if(p.bx)g.position.x-=dx;g.scale.set(1,1,1);g.rotation.set(0,0,0)}
  const piv=(id,x,y,z,ax,a)=>{const p=P[id];if(!p)return;const g=p.g,s=Math.sin(a),c=Math.cos(a);if(ax==='z'){g.rotation.z=a;g.position.x+=x-(x*c-y*s);g.position.y+=y-(x*s+y*c)}else{g.rotation.x=a;g.position.y+=y-(y*c-z*s);g.position.z+=z-(y*s+z*c)}};
  for(const s of['L','R']){const k=C((CTOP-CBOT+hf)/(CTOP-CBOT),.5,1.7);for(const q of['coilS','coilN']){const p=P[q+s];if(!p)continue;const kk=p.free!=null?L(k,1.06,p.free):k;p.g.scale.y=kk;p.g.position.y+=CBOT*(1-kk)}
   for(const q of['armS','armN'])piv(q+s,-.81,.512,0,'z',P[q+s]&&P[q+s].loose?0:-Math.asin(C(hf/1.02,-.5,.5)));piv('tr'+s,-1.925,.50,0,'z',Math.asin(C(hr/1.90,-.5,.5)));
   for(const q of['lineS','lineN']){const p=P[q+s];if(p){const k2=C(1+hf/.30,.4,2);p.g.scale.y=k2;p.g.position.y+=.80*(1-k2)}}
   const b=P['blk'+s];if(b){const h=Math.max(.002,b.h!=null?b.h:hr);b.g.scale.y=h;b.g.position.y+=.505;b.g.visible=b.on&&h>.012}}
  for(const q of['tbS','tbN'])piv(q,0,.595,-.376,'x',P[q]&&P[q].loose?0:Math.asin(C(hf/.87,-.5,.5)));piv('drag',0,.585,-.36,'x',Math.asin(C(hf/.96,-.5,.5)));piv('shaft',-2.70-dx*.7,.73,0,'z',Math.asin(C(hr/.785,-.7,.7)));piv('shaftf',-1.12,.735,0,'z',-Math.asin(C(hf/1.1,-.5,.5)));
  for(const w of this.wheels){w.st.position.set(w.x,WR+(w.f?AF:AR),-w.s*this.trk).add(w.off);w.st.rotation.x=w.lean}}
 /* wheels sliding off and on. true while something moves */
 swap(dt){let go=false;for(const w of this.wheels){if(w.t>=1)continue;go=true;w.t=Math.min(1,w.t+dt/.62);const t=w.t,out=-w.s;if(w.old){const a=S(0,.42,t);w.old.position.z=out*a*1.5;w.old.scale.setScalar(Math.max(.001,1-S(.30,.46,t)));if(t>=.47){w.sp.remove(w.old);w.old=null}}const b=1-Math.pow(1-C((t-.44)/.56),3);w.cur.position.z=out*(1-b)*1.5;w.cur.scale.setScalar(Math.max(.001,S(.44,.60,t)));w.cur.rotation.x=0;w.cur.rotation.z=(1-b)*2.2*w.s}return go}
 /* a jack stand: three legs, a post, a saddle. Its height follows the axle */
 stand(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xb8860b,roughness:.45,metalness:.3}),d=new THREE.MeshStandardMaterial({color:0x6c7178,roughness:.4,metalness:.9}),add=(ge,mt,p)=>{const q=new THREE.Mesh(ge,mt);q.castShadow=q.receiveShadow=true;p.add(q);return q},base=new THREE.Group(),post=add(new THREE.CylinderGeometry(.017,.017,.30,16),d,g),sd=new THREE.Group();for(let i=0;i<4;i++){const a=(i+.5)*Math.PI/2,l=add(new THREE.BoxGeometry(.030,.27,.012),m,base);l.position.set(Math.cos(a)*.072,.125,Math.sin(a)*.072);l.rotation.set(Math.sin(a)*-.36,-a+Math.PI/2,Math.cos(a)*.36,'XYZ');const f=add(new THREE.BoxGeometry(.05,.008,.04),m,base);f.position.set(Math.cos(a)*.122,.004,Math.sin(a)*.122);f.rotation.y=-a}add(new THREE.CylinderGeometry(.030,.034,.07,20),m,base).position.y=.25;add(new THREE.BoxGeometry(.085,.014,.05),d,sd);for(const s of[-1,1]){const e=add(new THREE.BoxGeometry(.014,.034,.05),d,sd);e.position.set(s*.042,.014,0)}g.add(base,sd);g.userData.fit=(top,k)=>{const y=L(.30,top,k);sd.position.y=y-.007;post.position.y=y-.155};this.root.add(g);return g}
 /* stand on the ground: the axle center sits one tire radius up */
 ground(){this.root.position.y=(this.tr-WR-.006)*this.k}
 boxOf(ids){const b=new THREE.Box3();for(const id of ids){const p=this.P[id];if(!p||!p.on)continue;p.g.updateWorldMatrix(true,false);b.union(p.box.clone().applyMatrix4(p.g.matrixWorld))}return b}
}
