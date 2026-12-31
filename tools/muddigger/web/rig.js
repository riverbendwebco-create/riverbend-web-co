/* The truck. One set of shapes, posed from plain numbers: how high the body rides, where each axle hangs, which parts are bolted on, how far any part has been pulled away.
   What it looks like (geometry, materials) and what was chosen (cfg) never mix, so a new wheel or bumper is one line in data.js. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {shapes,shade} from '../../monroe/showroom/parts.js';
import {breathe} from '../../monroe/showroom/smooth.js';
import {surfaces,paints,patch,cutIn,RAWP} from './mats.js';
export const V3=THREE.Vector3,C=(v,a=0,b=1)=>v<a?a:v>b?b:v,S=(a,b,x)=>{x=C((x-a)/(b-a));return x*x*(3-2*x)},L=(a,b,t)=>a+(b-a)*t,RAD=Math.PI/180;
export const WR=.44,FX=.215,RX=-3.845,CTOP=.945,CBOT=.505,R0=.4675,RB=.254;
const FILES=['core','sus','acc','whl'];
/* parts that ride on the springs. The rest hang on the front or rear axle */
const FRONT=/^(axf|steer|stab|coil|sh[SN]l)/,REAR=/^(axr|rs[SN]l|blk)/;
/* stand-in colors for shadows, reflections and taps */
const LOW={paint:[0x0a0b0d,.3,0],susp:[0x0a4be0,.4,.2],wface:[0xc4c8cc,.25,1],chrome:[0xe9ecef,.12,1],rim:[0xaeb2b6,.34,.8],alu:[0xb7bbc0,.46,1],steel:[0x7d8288,.44,1],disc:[0x9a9ea3,.4,1],plate:[0xb4b8bd,.4,1],rubber:[0x1b1b1c,.86,0],wheel:[0x101113,.4,.3],amber:[0xc24a02,.3,0],tail:[0x8c0508,.3,0],grey:[0x3a3d41,.6,.4],dark:[0x17181a,.6,0]};
export class Rig{
 constructor(o){this.o=o;this.root=new THREE.Group();this.body=new THREE.Group();this.axF=new THREE.Group();this.axR=new THREE.Group();this.root.add(this.body,this.axF,this.axR);this.P={};this.HI=[];this.LO=[];this.sets=[];this.rimK={value:0};this.dimK={value:1};this.camo={value:0};this.mudK={value:0};this.pool={value:new V3()};
  this.wheels=[];for(const x of[FX,RX])for(const s of[1,-1]){const st=new THREE.Group(),sp=new THREE.Group();st.add(sp);this.root.add(st);this.wheels.push({x,s,f:x===FX,st,sp,off:new V3(),lean:0,cur:null,old:null,t:1})}
  this.lift=0;this.B=0;this.AF=0;this.AR=0;this.tr=R0;this.cfg={}}
 /* ---------- fetch and unpack, in short turns */
 async load(live){const o=this.o,[SF,...r]=await Promise.all([surfaces(),...FILES.flatMap(n=>[shapes(o,n),shapes(o,n,true),shade(o,n)])]);if(!live())return;
  this.LM=Object.fromEntries(Object.entries(LOW).map(([k,[c,ro,m]])=>[k,new THREE.MeshStandardMaterial({color:c,roughness:ro,metalness:m,side:THREE.DoubleSide,envMapIntensity:.8})]));
  for(let i=0;i<4;i++){const F=r[i*3],Lo=r[i*3+1],set=this.mats(paints(SF,r[i*3+2]));this.sets.push(set);await breathe(1);
   if(FILES[i]==='whl'){this.whl={F,Lo,set};continue}
   for(const id in F){const p={id,g:new THREE.Group(),box:new THREE.Box3(),off:new V3(),rot:new V3(),hi:[],lo:[],set,on:true},J={},K={};
    for(const [g,mt] of F[id])(J[mt]=J[mt]||[]).push(g);for(const [g,mt] of Lo[id]||[]){const k=LOW[mt]?mt:'dark';(K[k]=K[k]||[]).push(g)}
    for(const mt in J){const ge=this.one(J[mt]);p.box.union(ge.boundingBox);const m=new THREE.Mesh(ge,set.n[mt]||set.n.grey);m.receiveShadow=true;m.userData={p:id,mt:set.n[mt]?mt:'grey'};if(m.material.userData.clear)m.renderOrder=mt==='lens'?6:5;p.g.add(m);p.hi.push(m);this.HI.push(m);await breathe()}
    for(const mt in K){const m=new THREE.Mesh(this.one(K[mt]),this.LM[mt]);m.castShadow=true;m.visible=false;m.userData={p:id};p.g.add(m);p.lo.push(m);this.LO.push(m);await breathe()}
    this.P[id]=p;(FRONT.test(id)?this.axF:REAR.test(id)?this.axR:this.body).add(p.g);if(!live())return}}
  this.halos();this.glow('led',1.6);this.pose()}
 one(G){const g=G.length>1?mergeGeometries(G.map(q=>this.same(q,G))):G[0];if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingSphere)g.computeBoundingSphere();return g}
 same(q,G){return q}
 /* highlight and dim are the same programs with other numbers. Paint also knows a digital camouflage pattern */
 mats(M){const one={value:1},nil={value:0},set={n:{},hi:{},dim:{}},make=(m,rk,dk,n)=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.userData=m.userData;if(n==='paint'){patch(c,'cm',s=>{RAWP(s);s.uniforms.cM=this.camo;cutIn(s,'#include <common>','uniform float cM;float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float blk(vec2 p,float s){vec2 i=floor(p*s);return hh(i);}',1);cutIn(s,'#include <color_fragment>','if(cM>.01){vec3 an=abs(vRn);vec2 q=an.z>.5?vRaw.xy:an.y>.55?vRaw.xz:vRaw.zy;float a=blk(q+3.1,3.1)*.42+blk(q+9.7,6.3)*.30+blk(q+1.3,13.)*.18+blk(q+7.,26.)*.10;vec3 c0=vec3(.62,.63,.64),c1=vec3(.30,.31,.33),c2=vec3(.085,.09,.10),c3=vec3(.80,.81,.82);vec3 cc=a<.40?c2:a<.50?c1:a<.62?c0:c3;diffuseColor.rgb=mix(diffuseColor.rgb,cc,cM);}',1)})}
   return patch(c,'v',s=>{s.uniforms.rimK=rk;s.uniforms.dimK=dk;cutIn(s,'#include <common>','uniform float rimK,dimK;',1);cutIn(s,'#include <opaque_fragment>','float rf=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),3.2);outgoingLight=(outgoingLight+vec3(.10,.38,1.)*(rf*.42+.012)*rimK)*dimK;')})};
  for(const n in M){const m=M[n];set.n[n]=make(m,nil,one,n);set.hi[n]=m.userData.clear?set.n[n]:make(m,this.rimK,one,n);set.dim[n]=make(m,nil,this.dimK,n)}return set}
 each(n,f){for(const s of this.sets)for(const k of['n','hi','dim'])if(s[k][n])f(s[k][n])}
 /* ---------- choices */
 color(n,hex,o={},only){const all=this.sets;if(only)this.sets=[this.whl.set];this.each(n,m=>{m.color.set(hex);for(const k in o)m[k]=o[k]});this.sets=all;if(this.LM[n]&&(!only||n!=='wface')){this.LM[n].color.set(hex)}}
 glow(n,v){this.each(n,m=>m.emissiveIntensity=v);for(const h of this.halo||[])if(h.n===n)h.m.material.uniforms.k.value=v*h.g}
 /* a soft bloom right at each lamp, facing the camera, strongest when it looks at you */
 halos(){const at=(id,mt)=>{const p=this.P[id],m=p&&p.hi.find(q=>q.userData.mt===mt);return m?m.geometry.boundingBox:null},H=this.halo=[],add=(id,n,x,y,z,w,h,g)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},s:{value:new THREE.Vector2(w,h)}},vertexShader:'uniform vec2 s;varying vec2 v;varying float f;void main(){v=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 n=normalize(normalMatrix*vec3(1.,0.,0.));f=max(0.,dot(n,normalize(-c.xyz)));vec3 X=normalMatrix*vec3(0.,0.,1.);c.xyz+=normalize(-c.xyz)*.10;c.xy+=vec2(position.x*(.35+.65*abs(X.x))*s.x,position.y*s.y);gl_Position=projectionMatrix*c;}',fragmentShader:'uniform float k;varying vec2 v;varying float f;void main(){float d=max(0.,1.-length(v));gl_FragColor=vec4(vec3(.82,.90,1.)*k*f*f*(d*d*d*.9+d*.10),1.);}'}));m.position.set(x,y,z);m.renderOrder=8;m.raycast=()=>{};m.userData={fx:1};this.P[id].g.add(m);H.push({n,m,g})};let b=at('bar','lbar');if(b)for(let i=-2;i<=2;i++)add('bar','lbar',b.max.x,(b.min.y+b.max.y)/2,i*(b.max.z-b.min.z)/5.4,.62,.42,.36);b=at('bumpN','lbar')||at('bumpN','fog');if(b)for(const i of[-1,0,1])add('bumpN',at('bumpN','lbar')?'fog':'fog',b.max.x,(b.min.y+b.max.y)/2,i*.24,.5,.32,.26);b=at('face','led');if(b)for(const i of[-1,1])add('face','led',b.max.x-.03,(b.min.y+b.max.y)/2,i*(b.max.z-.10),.62,.5,.52)}
 show(id,v){const p=this.P[id];if(p){p.on=v;p.g.visible=v}}
 /* the rubber alone grows or shrinks, the wheel keeps its size */
 tire(kind,R,low){const src=(low?this.whl.Lo:this.whl.F)[kind],key=kind+R+(low?'l':'');this.tc=this.tc||{};if(this.tc[key])return this.tc[key];const k=kind==='tS'?1:(R-RB)/(R0-RB);return this.tc[key]=(src||[]).map(([g,mt])=>{if(k===1)return[g,mt];const q=g.clone(),a=q.attributes.position=g.attributes.position.clone(),v=a.array;for(let i=0;i<v.length;i+=3){const r=Math.hypot(v[i],v[i+1]);if(r>RB){const f=(RB+(r-RB)*k)/r;v[i]*=f;v[i+1]*=f}v[i+2]*=L(1,k,.55)}q.boundingBox=null;q.boundingSphere=null;q.computeBoundingSphere();q.computeBoundingBox();return[q,mt]})}
 set_(kind,wheel,R,s){const g=new THREE.Group(),W=this.whl,add=(L_,low)=>{for(const [ge,mt] of L_||[]){const m=new THREE.Mesh(ge,low?(this.LM[mt]||this.LM.dark):(W.set.n[mt]||W.set.n.grey));if(low){m.castShadow=true;m.visible=false;m.userData={p:'wheels',lo:1}}else{m.receiveShadow=true;m.userData={p:'wheels',mt:W.set.n[mt]?mt:'grey'}}g.add(m)}};add(this.tire(kind,R));add(this.tire(kind,R,true),true);add(W.F[wheel]);add(W.Lo[wheel],true);g.rotation.y=s>0?0:Math.PI;return g}
 /* s=+1 is the driver's side, +y in the model, -z here */
 fit(kind,wheel,R,anim){this.tk=kind;this.wk=wheel;this.goalR=R;if(!anim||this.tr==null)this.tr=R;this.trk=kind==='tS'?.85:.875;for(const w of this.wheels){if(w.old)w.sp.remove(w.old);w.old=w.cur;w.cur=this.set_(kind,wheel,R,w.s);w.sp.add(w.cur);if(anim&&w.old)w.t=-(w.f?0:.12)-(w.s>0?0:.06);else{if(w.old)w.sp.remove(w.old);w.old=null;w.t=1}}this.pose()}
 /* what is drawn for people, what is drawn for shadows */
 low(v){for(const h of this.halo||[])h.m.visible=!v;for(const m of this.HI)m.visible=!v;for(const m of this.LO)m.visible=v;for(const w of this.wheels)for(const g of[w.cur,w.old])if(g)for(const m of g.children)m.visible=m.userData.lo?v:!v}
 paint(sel,dim){for(const id in this.P){const p=this.P[id],k=sel?(sel.includes(id)?'hi':'dim'):dim?'dim':'n';for(const m of p.hi)m.material=p.set[k][m.userData.mt]}const s=this.whl.set,k=sel?(sel.includes('wheels')?'hi':'dim'):dim?'dim':'n';for(const w of this.wheels)for(const g of[w.cur,w.old])if(g)for(const m of g.children)if(!m.userData.lo)m.material=s[k][m.userData.mt]}
 /* ---------- everything from the numbers */
 pose(){const {B,AF,AR,P}=this,hf=B-AF,hr=B-AR;this.body.position.y=B;this.axF.position.y=AF;this.axR.position.y=AR;
  for(const id in P){const p=P[id],g=p.g;g.position.copy(p.off);g.scale.set(1,1,1);g.rotation.set(0,0,0)}
  const piv=(id,x,y,z,ax,a)=>{const p=P[id];if(!p)return;const g=p.g,s=Math.sin(a),c=Math.cos(a);if(ax==='z'){g.rotation.z=a;g.position.x+=x-(x*c-y*s);g.position.y+=y-(x*s+y*c)}else{g.rotation.x=a;g.position.y+=y-(y*c-z*s);g.position.z+=z-(y*s+z*c)}};
  for(const s of['L','R']){const k=C((CTOP-CBOT+hf)/(CTOP-CBOT),.5,1.7);for(const q of['coilS','coilN']){const p=P[q+s];if(!p)continue;const kk=p.free!=null?L(k,1.06,p.free):k;p.g.scale.y=kk;p.g.position.y+=CBOT*(1-kk)}
   for(const q of['armS','armN'])piv(q+s,-.81,.512,0,'z',P[q+s]&&P[q+s].loose?0:-Math.asin(C(hf/1.02,-.5,.5)));piv('tr'+s,-1.925,.50,0,'z',Math.asin(C(hr/1.90,-.5,.5)));
   for(const q of['lineS','lineN']){const p=P[q+s];if(p){const k2=C(1+hf/.30,.4,2);p.g.scale.y=k2;p.g.position.y+=.80*(1-k2)}}
   const b=P['blk'+s];if(b){const h=Math.max(.002,b.h!=null?b.h:hr);b.g.scale.y=h;b.g.position.y+=.505;b.g.visible=b.on&&h>.012}}
  for(const q of['tbS','tbN'])piv(q,0,.595,-.376,'x',P[q]&&P[q].loose?0:Math.asin(C(hf/.87,-.5,.5)));piv('drag',0,.585,-.36,'x',Math.asin(C(hf/.96,-.5,.5)));piv('shaft',-2.70,.73,0,'z',Math.asin(C(hr/.785,-.7,.7)));piv('shaftf',-1.12,.735,0,'z',-Math.asin(C(hf/1.1,-.5,.5)));
  for(const w of this.wheels){w.st.position.set(w.x,WR+(w.f?AF:AR),-w.s*this.trk).add(w.off);w.st.rotation.x=w.lean}}
 /* wheels sliding off and on. true while something moves */
 swap(dt){let go=false;for(const w of this.wheels){if(w.t>=1)continue;go=true;w.t=Math.min(1,w.t+dt/.85);const t=w.t,out=-w.s;if(w.old){const a=S(0,.42,t);w.old.position.z=out*a*1.5;w.old.scale.setScalar(Math.max(.001,1-S(.30,.46,t)));if(t>=.47){w.sp.remove(w.old);w.old=null}}const b=1-Math.pow(1-C((t-.44)/.56),3);w.cur.position.z=out*(1-b)*1.5;w.cur.scale.setScalar(Math.max(.001,S(.44,.60,t)));w.cur.rotation.x=0;w.cur.rotation.z=(1-b)*2.2*w.s}return go}
 /* stand on the ground: the axle center sits one tire radius up */
 ground(){this.root.position.y=this.tr-WR-.006}
 boxOf(ids){const b=new THREE.Box3();for(const id of ids){const p=this.P[id];if(!p||!p.on)continue;p.g.updateWorldMatrix(true,false);b.union(p.box.clone().applyMatrix4(p.g.matrixWorld))}return b}
}
