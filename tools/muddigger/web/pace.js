/* What keeps the 3D from ever holding up the page: long jobs cut into short turns, picture quality that follows the device, uploads spread over many frames. */
let t0=0;const Q=[],ch=typeof MessageChannel==='function'?new MessageChannel():null;if(ch)ch.port1.onmessage=()=>{t0=performance.now();const f=Q.shift();f&&f()};
/* call it often inside long work: it only steps aside when 6 ms are used up */
export function breathe(now){if(!now&&performance.now()-t0<6)return null;return new Promise(r=>{if(ch){Q.push(r);ch.port2.postMessage(0)}else setTimeout(()=>{t0=performance.now();r()},0)})}
export const nextFrame=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;t0=performance.now();r()}};requestAnimationFrame(f);setTimeout(f,120)});
/* Follows real frame times. Softens the picture a step when frames run late, takes the step back if it did not help (then the pixels were not the problem, for example a phone in low power mode). */
const LV=[1,.8,.64,.5];let shared=0;try{shared=Math.min(3,+sessionStorage.getItem('mdQ')||0)}catch(e){}
export class Pace{
 constructor(){this.q=shared;this.n=0;this.sum=0;this.T=[];this.prev=0;this.lock=false;this.skip=5}
 get k(){return LV[this.q]}
 rest(){this.skip=4;this.n=0;this.T.length=0}
 /* gap since the last frame in ms. true when the size must change */
 step(gap){if(!gap)return false;if(this.skip>0){this.skip--;return false}if(gap>700)return false;/* the middle value of 24 frames: one freeze while something loads must not cost picture quality for the rest of the visit */this.T.push(gap);this.n++;if(this.n<24)return false;this.T.sort((a,b)=>a-b);const a=this.T[14];this.n=0;this.T.length=0;if(this.lock)return false;
  if(this.prev&&a>this.prev*.93){this.lock=true;this.prev=0;if(a<60){this.q=Math.max(0,this.q-1);this.save();this.skip=4;return true}return false}
  if(a>21&&this.q<3){this.prev=a;this.q=Math.min(3,this.q+(a>70?3:a>42?2:1));this.save();this.skip=4;return true}this.prev=0;return false}
 save(){shared=this.q;try{sessionStorage.setItem('mdQ',this.q)}catch(e){}}
}
/* hand the shapes, pictures and programs to the graphics chip a few at a time, drawing into one hidden pixel */
export async function warm(R,sc,cam,meshes,alive){const vis=new Map(),cull=new Map();sc.traverse(o=>{if(o.isMesh)vis.set(o,o.visible)});meshes.forEach(m=>cull.set(m,m.frustumCulled));const up=new Map();
 for(let i=0;i<meshes.length&&alive();){vis.forEach((v,o)=>o.visible=false);let tri=0;const now=[];while(i<meshes.length&&now.length<10&&tri<26000){const m=meshes[i++];now.push(m);tri+=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3}
  const par=[];for(const m of now){m.visible=true;m.frustumCulled=false;for(let p=m.parent;p;p=p.parent)if(!p.visible){p.visible=true;par.push(p)}}
  R.setRenderTarget(null);R.setScissorTest(true);R.setScissor(0,0,1,1);const a=R.shadowMap.needsUpdate;R.shadowMap.needsUpdate=false;R.render(sc,cam);R.shadowMap.needsUpdate=a;R.setScissorTest(false);par.forEach(p=>p.visible=false);vis.forEach((v,o)=>o.visible=v);await nextFrame()}
 vis.forEach((v,o)=>o.visible=v);cull.forEach((v,m)=>m.frustumCulled=v)}
