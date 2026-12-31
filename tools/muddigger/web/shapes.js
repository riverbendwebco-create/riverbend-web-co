/* Shared by the 3D viewer and the shop story: files are fetched and unpacked once, in short turns, both scenes use the same shapes and pictures. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {breathe} from './pace.js';
const cache={},pics={};let gl=null;
/* pictures are decoded away from the page's own thread */
export function picture(url,flip){return (async()=>{try{if(typeof createImageBitmap!=='function')throw 0;const b=await(await fetch(url)).blob(),i=await createImageBitmap(b,{imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=new THREE.Texture(i);t.flipY=false;t.needsUpdate=true;return t}catch(e){const t=await new THREE.TextureLoader().loadAsync(url);t.flipY=!!flip;t.needsUpdate=true;return t}})()}
/* let go of one file: the next pick fetches it again (the browser still has it) */
export function forget(n){delete cache[n];delete cache[n+'-l'];delete pics[n]}
/* n -> {id:[[geometry,material name]]}.  "doorsL-2" is one flying piece of the part "doorsL".  low: the light stand-in */
export function shapes(o,n,low){const key=n+(low?'-l':'');if(cache[key])return cache[key];if(!gl){try{MeshoptDecoder.useWorkers&&MeshoptDecoder.useWorkers(2)}catch(e){}gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)}
 return cache[key]=(async()=>{const g=await gl.loadAsync(o.base+key+'.glb'+(o.ver||''));g.scene.updateMatrixWorld(true);const L=[];g.scene.traverse(m=>{if(m.isMesh)L.push(m)});const P={};
  for(const m of L){const nm=m.name.includes('__')?m.name:(m.parent&&m.parent.name)||'',[p,mt]=nm.replace(/[._]\d+$/,'').split('__'),G=m.geometry,e=m.matrixWorld.elements,b=new THREE.BufferGeometry();
   for(const a of['position','normal']){const A=G.attributes[a],I=A.isInterleavedBufferAttribute,s=I?A.data.array:A.array,st=I?A.data.stride:A.itemSize,of=I?A.offset:0,c=A.count,f=new Float32Array(c*3),k=A.normalized?1/(s instanceof Int16Array?32767:s instanceof Int8Array?127:s instanceof Uint16Array?65535:255):1;
    if(a==='position'){let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let i=0,j=of,q=0;i<c;i++,j+=st,q+=3){const x=s[j]*k,y=s[j+1]*k,z=s[j+2]*k,X=e[0]*x+e[4]*y+e[8]*z+e[12],Y=e[1]*x+e[5]*y+e[9]*z+e[13],Z=e[2]*x+e[6]*y+e[10]*z+e[14];f[q]=X;f[q+1]=Y;f[q+2]=Z;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y;if(Z<z0)z0=Z;if(Z>z1)z1=Z}b.boundingBox=new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));b.boundingSphere=b.boundingBox.getBoundingSphere(new THREE.Sphere())}
    else for(let i=0,j=of,q=0;i<c;i++,j+=st,q+=3){const x=s[j]*k,y=s[j+1]*k,z=s[j+2]*k,X=e[0]*x+e[4]*y+e[8]*z,Y=e[1]*x+e[5]*y+e[9]*z,Z=e[2]*x+e[6]*y+e[10]*z,l=1/(Math.hypot(X,Y,Z)||1);f[q]=X*l;f[q+1]=Y*l;f[q+2]=Z*l}
    b.setAttribute(a,new THREE.BufferAttribute(f,3))}
   for(const a in G.attributes)if(a!=='position'&&a!=='normal')b.setAttribute(a,G.attributes[a]);b.setIndex(G.index);(P[p]=P[p]||[]).push([b,mt]);await breathe()}
  return P})().catch(e=>{delete cache[key];throw e})}
export function shade(o,n){return pics[n]=pics[n]||picture(o.base+n+'_ao.webp'+(o.ver||''),false).then(t=>{t.anisotropy=4;t.channel=1;return t}).catch(e=>{delete pics[n];throw e})}
/* joined copies for the light stand-in: one shape per color */
export const LOWC={paint:[0xc6cacd,.42,0],rim:[0xaeb2b6,.34,.8],chrome:[0xe9ecef,.12,1],alu:[0xb7bbc0,.46,1],steel:[0x7d8288,.44,1],plate:[0xb4b8bd,.4,1],rubber:[0x212122,.86,0],red:[0x8e0c14,.4,0],yellow:[0xd98a06,.45,0],wood:[0x8a5a32,.6,0],amber:[0xc24a02,.3,0],tail:[0x8c0508,.3,0],grey:[0x5a5d61,.6,.4],dark:[0x25272a,.55,0]};
let LM=null;export const lowMats=()=>LM||(LM=Object.fromEntries(Object.entries(LOWC).map(([k,[c,r,m]])=>[k,new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:THREE.DoubleSide})])));
