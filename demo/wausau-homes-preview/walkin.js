/* Walking into the finished home. Each front entrance is a full 3D scene (tools/homes/entrance.py). The pictures of it were taken from several spots along the walk, each at its own full size,
   and are hung here on the real shapes they show: walls, posts, steps, the door on its hinges, the rooms behind it. One camera moves through that space, and every surface always shows the
   closest picture there is of it, so nothing gets enlarged until it blurs. The scroll is the only thing that moves the camera: stop and it stops, go back and it goes back. */
(function(){
'use strict';
var R=document.documentElement,sec=document.getElementById('walkin'),pin=document.getElementById('wkp'),box=document.getElementById('wks');if(!sec||!window.WH)return;
var P='/demo/wausau-homes-preview/',V=((document.currentScript||{}).src||'').split('?')[1]||'',flat=R.classList.contains('flat'),id=null,W=0,H=0,raf=0,seen=false,cur=-1,now=0,want=0,ready=false,asked=null,inside=false;
var a=sec.querySelector('.wkt.a'),b=sec.querySelector('.wkt.b'),shade=sec.querySelector('.wkd'),load=sec.querySelector('.wkl');
var TX=.7265,TY=.60,N0=.05,F0=60,HINGE=.075,cv,gl,pr,U={},scene=null,quality=1,soft=false,aniso=null,slow=0,tPrev=0;
function C(v){return v<0?0:v>1?1:v}function S(p,q,v){v=C((v-p)/(q-p));return v*v*(3-2*v)}
/* ---------- the walk: scroll position to where the visitor stands (metres from the door wall) ---------- */
var KP=[[0,-7],[.05,-6.96],[.22,-4.7],[.38,-2.75],[.52,-1.95],[.64,-1.18],[.78,.15],[.93,1.585],[1,1.6]],KM=(function(){var n=KP.length,d=[],m=[],i;for(i=0;i<n-1;i++)d[i]=(KP[i+1][1]-KP[i][1])/(KP[i+1][0]-KP[i][0]);m[0]=0;m[n-1]=0;for(i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);return m})();
function path(p){for(var i=0;i<KP.length-2&&p>KP[i+1][0];i++);var h=KP[i+1][0]-KP[i][0],t=(p-KP[i][0])/h,t2=t*t,t3=t2*t;return KP[i][1]*(2*t3-3*t2+1)+KM[i]*h*(t3-2*t2+t)+KP[i+1][1]*(3*t2-2*t3)+KM[i+1]*h*(t3-t2)}
function eye(y){return 1.12+.43*S(-5,-2.8,y)}
function swing(p){return S(.40,.655,p)}
/* ---------- drawing ---------- */
var VS='#version 300 es\nin vec3 p;in vec3 q;uniform vec3 cam;uniform vec4 lens;uniform vec4 turn;out vec3 w;out vec3 v;void main(){vec3 s=p;if(turn.w!=0.){vec2 d=p.xy-turn.xy;float c=cos(turn.z),n=sin(turn.z);s.xy=turn.xy+vec2(c*d.x-n*d.y,n*d.x+c*d.y);}w=q;v=s;vec3 r=s-cam;gl_Position=vec4(r.x/lens.x,r.z/lens.y,r.y*lens.z+lens.w,r.y);}';
var FS='#version 300 es\nprecision highp float;in vec3 w;in vec3 v;uniform sampler2D t0,t1,t2,t3;uniform vec3 e[4];uniform vec4 f[4];uniform float g[4];uniform vec4 tone;uniform float spill;uniform vec4 door;out vec4 o;\n'+
'vec4 tk(int i,vec2 u){return i==0?texture(t0,u):i==1?texture(t1,u):i==2?texture(t2,u):texture(t3,u);}\n'+
'void main(){vec4 c=vec4(0.);float got=0.;vec4 last=vec4(0.);\n'+
'#define K(i,T) if(g[i]>0.){vec3 r=w-e[i];vec2 u=vec2((r.x/r.y-f[i].x)/(f[i].y-f[i].x),(r.z/r.y-f[i].z)/(f[i].w-f[i].z));vec2 m=min(u,1.-u);float k=r.y>.02?smoothstep(0.,.035,min(m.x,m.y))*g[i]:0.;vec4 s=texture(T,vec2(u.x,1.-u.y));if(i==0||got==0.){float z=r.y>.02&&m.x>=0.&&m.y>=0.?1.:0.;if(z>0.){c=s;got=1.;}}else c=mix(c,s,k);}\n'+
'K(0,t0) K(1,t1) K(2,t2) K(3,t3)\n if(c.a<.012)discard;c.rgb*=tone.rgb;\n'+
' if(spill>0.&&w.z<.03&&w.z>-.05&&w.y<.05&&w.y>-2.4){float d=-w.y;float hw=door.y+d*.35;float s=smoothstep(hw+.25*d+.02,hw-.12*d-.05,abs(w.x-door.x))*exp(-d*1.25);c.rgb+=vec3(1.,.74,.44)*s*spill*.34*c.a;}\n o=c;}';
function start(){cv=document.createElement('canvas');cv.className='wkc';cv.setAttribute('aria-hidden','true');try{gl=cv.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true})}catch(e){}if(!gl)return false;
  var x=gl.getExtension('WEBGL_debug_renderer_info'),n=x?String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)):'';soft=/swiftshader|llvmpipe|software|basic render/i.test(n);
  function sh(t,s){var h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(pr,h)}
  try{pr=gl.createProgram();sh(gl.VERTEX_SHADER,VS);sh(gl.FRAGMENT_SHADER,FS);gl.bindAttribLocation(pr,0,'p');gl.bindAttribLocation(pr,1,'q');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link')}catch(e){if(window.console)console.warn('walkin',e.message);gl=null;return false}
  gl.useProgram(pr);['cam','lens','turn','tone','spill','door','e','f','g','t0','t1','t2','t3'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)});for(var i=0;i<4;i++)gl.uniform1i(U['t'+i],i);aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.09,.075,.06,1);
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();gl=null;ready=false;stills()});box.appendChild(cv);return true}
/* which cut of the pictures this screen needs: phones held upright, wide screens, everything between */
function cut(){var r=W/H;return r<=.64?'p':r>=1.5&&Math.max(W,H)>1000?'l':'t'}
function free(s){if(!s||!gl)return;Object.keys(s.tex).forEach(function(k){gl.deleteTexture(s.tex[k])});Object.keys(s.geo).forEach(function(k){gl.deleteVertexArray(s.geo[k].a);gl.deleteBuffer(s.geo[k].b)})}
function geo(q,extra){var d=[];q.forEach(function(p,i){var t=extra?extra[i]:p;[0,1,2,0,2,3].forEach(function(j){d.push(p[j][0],p[j][1],p[j][2],t[j][0],t[j][1],t[j][2])})});var a=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindVertexArray(null);return{a:a,b:b,n:d.length/6}}
/* cut long pieces up so nothing is measured across the camera */
function finer(q){var o=[];q.forEach(function(p){var u=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]),v=Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1],p[3][2]-p[0][2]),n=Math.min(12,Math.ceil(u/1.2)),m=Math.min(12,Math.ceil(v/1.2));function at(s,t){return[0,1,2].map(function(k){return(p[0][k]*(1-s)+p[1][k]*s)*(1-t)+(p[3][k]*(1-s)+p[2][k]*s)*t})}for(var i=0;i<n;i++)for(var j=0;j<m;j++)o.push([at(i/n,j/m),at((i+1)/n,j/m),at((i+1)/n,(j+1)/m),at(i/n,(j+1)/m)])});return o}
function picture(u){return new Promise(function(ok,no){var i=new Image();i.decoding='async';i.onload=function(){var d=i.decode?i.decode().catch(function(){}):Promise.resolve();d.then(function(){if(window.createImageBitmap&&!/^((?!chrome|android).)*safari/i.test(navigator.userAgent))createImageBitmap(i,{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'}).then(function(b){ok({b:b,pre:true})},function(){ok({b:i})});else ok({b:i})})};i.onerror=no;i.src=u})}
function upload(p){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!p.pre);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,p.b);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(aniso&&!soft)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));if(p.b.close)p.b.close();return t}
var ORDER=['in','near','dl','dr','wall','bush','pot','post','plant'];
function fetchScene(h){var c=cut(),key=h+c;if(asked===key)return;asked=key;ready=false;if(load)load.classList.add('on');
  fetch(P+'data/in_'+h+'.json?'+V).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    var s={id:h,cut:c,j:j,tex:{},geo:{},keys:{}},names=Object.keys(j.shots).filter(function(n){return j.shots[n][c]});s.n=names.length;
    Object.keys(j.prox).forEach(function(k){s.geo[k]=geo(finer(j.prox[k]))});
    var O=j.O,mid=j.two?(O[0]+O[1])/2:null,T=.045,y=.03;
    function leaf(k,x0,x1,left){var z0=.012,z1=O[3],y=j.two&&left?.028:.03,f=[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],e=left?x1:x0,ed=left?-.03:.03,q=[f,[[e,y,z0],[e,y+T,z0],[e,y+T,z1],[e,y,z1]]],t=[f,[[e+ed,y,z0],[e+ed*1.6,y,z0],[e+ed*1.6,y,z1],[e+ed,y,z1]]];s.geo[k]=geo(q,t);s[k]={h:left?x0:x1,s:left?1:-1}}
    if(j.two){leaf('dl',O[0],mid+.019,true);leaf('dr',mid,O[1],false)}else leaf(j.g==='r'?'dr':'dl',O[0],O[1],j.g!=='r');
    names.forEach(function(n){var l=j.shots[n].k;(s.keys[l]=s.keys[l]||[]).push(n)});Object.keys(s.keys).forEach(function(l){s.keys[l].sort(function(x,y){return j.shots[x].at[1]-j.shots[y].at[1]})});
    /* the first view comes first, then the rest while the visitor is still looking at the house */
    var first=['w1','w2','w3','p1','b1','g1','t0','t1','r0','ra','dl','dr'],q=names.slice().sort(function(x,y){var a=first.indexOf(x),b=first.indexOf(y);return(a<0?99:a)-(b<0?99:b)}),need=q.filter(function(n){return first.indexOf(n)>=0}).length,got=0,i=0;
    function next(){if(asked!==key||i>=q.length)return;var n=q[i++];return picture(P+'img/in/'+h+'/'+n+'_'+c+'.webp?'+V).then(function(p){if(asked!==key||!gl)return;s.tex[n]=upload(p);got++;if(got===need){free(scene);scene=s;ready=true;box.classList.add('on');if(load)load.classList.remove('on')}if(ready){cur=-1;kick()}return new Promise(function(r){requestAnimationFrame(r)})}).then(next)}
    next().catch(fail);next().catch(fail)}).catch(fail)}
function fail(){if(!ready)stills()}
/* no 3D on this device: two finished pictures, outside and inside */
function stills(){if(cv&&cv.parentNode)cv.parentNode.removeChild(cv);box.classList.add('on','pic');if(load)load.classList.remove('on');['a','b'].forEach(function(k){var i=box.querySelector('.s'+k);if(!i){i=new Image();i.className='s'+k;i.alt='';box.appendChild(i)}i.src=P+'img/in/'+id+'/still_'+k+'.webp?'+V});ready=true;cur=-1;kick()}
function size(){var r=pin.getBoundingClientRect();W=r.width;H=r.height;if(cv&&gl){fit();if(id&&asked&&asked!==id+cut())fetchScene(id)}cur=-1;kick()}
function fit(){var d=Math.min(window.devicePixelRatio||1,W>1000?2:2.25);if(W*d>2720)d=2720/W;if(soft)d=Math.min(d,1);d*=quality;var w=Math.round(W*d),h=Math.round(H*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
function kick(){if(!raf&&seen)raf=requestAnimationFrame(frame)}
function aim(){if(flat)return inside?1:0;var r=sec.getBoundingClientRect();return C(-r.top/Math.max(1,r.height-H))}
function frame(n){raf=0;want=aim();var d=want-now;now=Math.abs(d)<.0003||flat?want:now+d*.17;
  /* on a slow device the picture gets lighter while it moves and sharp again when it stops */
  if(tPrev&&now!==want){var dt=n-tPrev;if(dt<200){slow=slow*.86+dt*.14;if(slow>25&&quality>.55){quality=Math.max(.55,quality-.15);slow=16;fit()}}}tPrev=now!==want?n:0;
  if(now===want&&quality<1){var q=quality;quality=1;fit();quality=q;draw(now);cur=now;return}else if(quality<1)fit();
  if(now!==cur)draw(now);if(now!==want)kick()}
function draw(p){cur=p;if(!W||!id)return;words(p);var y=path(p),op=swing(p);
  if(box.classList.contains('pic')){var k=S(.45,.6,p),e=box.querySelector('.sb');if(e)e.style.opacity=k;return}
  if(!gl||!ready||!scene)return;var j=scene.j,as=W/H,tx=TX,ty=TX/as;if(ty>TY){ty=TY;tx=TY*as}
  var x=-.20*S(-7,-5.4,y)*(1-S(-5.2,-2.6,y)),z=eye(y),A=(F0+N0)/(F0-N0),B=-2*F0*N0/(F0-N0);
  gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(U.cam,x,y,z);gl.uniform4f(U.lens,tx,ty,A,B);gl.uniform4f(U.door,(j.O[0]+j.O[1])/2,(j.O[1]-j.O[0])/2,0,0);
  var indoor=S(-3.2,.4,y),dim=.60+.40*indoor;
  ORDER.forEach(function(l){var g=scene.geo[l],ks=(scene.keys[l]||[]).filter(function(n){return scene.tex[n]});if(!g||!ks.length)return;var leaf=l==='dl'||l==='dr';if(y>(l==='wall'?.17:leaf?1.0:l==='in'||l==='near'?99:-.3))return;
    var e=[],f=[],w=[0,0,0,0],room=l==='in'||l==='near',i,s;ks=ks.slice(0,4);
    for(i=0;i<4;i++){s=j.shots[ks[Math.min(i,ks.length-1)]];e.push(s.at[0],s.at[1],s.at[2]);var c=s[scene.cut];f.push(c[0],c[1],c[2],c[3]);if(i<ks.length){w[i]=i===0?1:room?(function(m){return S(m-.17,m+.17,y)})((j.shots[ks[i-1]].at[1]+j.shots[ks[i]].at[1])/2):l==='wall'?S(j.shots[ks[i-1]].at[1]+.04,j.shots[ks[i-1]].at[1]+(j.shots[ks[i]].at[1]-j.shots[ks[i-1]].at[1])*.45,y):S(j.shots[ks[i-1]].at[1],(j.shots[ks[i-1]].at[1]+j.shots[ks[i]].at[1])/2,y);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,scene.tex[ks[i]])}}
    gl.uniform3fv(U.e,e);gl.uniform4fv(U.f,f);gl.uniform1fv(U.g,w);gl.uniform1f(U.spill,l==='wall'?op:0);
    if(room)gl.uniform4f(U.tone,dim,dim*(.985+.015*indoor),dim*(.96+.04*indoor),1);else if(leaf){var k=1-.34*Math.sin(op*Math.PI/2);gl.uniform4f(U.tone,k*(1+.05*op),k,k*(1-.05*op),1)}else gl.uniform4f(U.tone,1,1,1,1);
    if(leaf){var q=scene[l],th=op*(j.two?88:86)*Math.PI/180*q.s;gl.uniform4f(U.turn,q.h,HINGE,th,1)}else gl.uniform4f(U.turn,0,0,0,0);
    if(l!=='near'&&l!=='dr')gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindVertexArray(g.a);gl.drawArrays(gl.TRIANGLES,0,g.n)});gl.bindVertexArray(null)}
var links=[].slice.call(document.querySelectorAll('.links a[data-t]'));
function words(p){if(seen&&p>.002&&p<.999)links.forEach(function(q){q.classList.toggle('on',q.textContent.trim()==='Interiors')});
  var A=1-S(.07,.19,p),B=S(.90,.975,p);a.style.opacity=A.toFixed(3);a.style.visibility=A>.01?'visible':'hidden';a.style.transform='translateY('+((1-A)*-14).toFixed(1)+'px)';b.style.opacity=B.toFixed(3);b.style.visibility=B>.01?'visible':'hidden';b.style.transform='translateY('+((1-B)*16).toFixed(1)+'px)';shade.style.opacity=Math.max(A,B).toFixed(3)}
/* which home, and only when the visitor gets near it: one home's pictures at a time */
function pick(){var h=R.classList.contains('film-modern')?'modern':R.classList.contains('home')?WH.home:null;sec.hidden=!h;if(h!==id){id=h;ready=false;asked=null;box.classList.remove('on','pic');now=want=0;cur=-1;inside=false}if(h){size();near()}}
function near(){if(!id||asked)return;var t=sec.getBoundingClientRect().top;if(t>innerHeight*4.5)return;if(!W)size();if(!cv&&!start()||!gl){asked=id;stills();return}if(!cv.parentNode)box.appendChild(cv);fit();fetchScene(id)}
if(flat){sec.classList.add('still');var fb=document.createElement('button');fb.type='button';fb.className='btn solid wkb';fb.textContent='Step inside';fb.addEventListener('click',function(){inside=!inside;fb.textContent=inside?'Back to the front door':'Step inside';seen=true;cur=-1;kick()});pin.appendChild(fb)}
new MutationObserver(pick).observe(R,{attributes:true,attributeFilter:['class']});
addEventListener('scroll',function(){if(!id)return;near();var r=sec.getBoundingClientRect();seen=r.top<innerHeight*1.2&&r.bottom>-innerHeight*.2;if(seen)kick()},{passive:true});
var rw=0;addEventListener('resize',function(){if(sec.hidden)return;if(innerWidth===rw&&Math.abs(pin.clientHeight-H)<90)return;rw=innerWidth;size();draw(aim())});
/* "Interiors" and "Walk inside" both come here */
window.WALK={go:function(q){return pageYOffset+sec.getBoundingClientRect().top+(sec.offsetHeight-innerHeight)*(q||0)},get c(){return cur},get ready(){return ready},get full(){return !!scene&&ready&&Object.keys(scene.tex).length===scene.n},get cut(){return scene&&scene.cut},get q(){return quality},get soft(){return soft},still:function(p){seen=true;now=want=p;cur=-1;draw(p);return cv.toDataURL('image/png')}};
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('a[data-t],button[data-t]');if(!t||sec.hidden||+t.getAttribute('data-t')<13)return;e.preventDefault();e.stopImmediatePropagation();var d=document.getElementById('drawer');if(d&&!d.hidden){d.hidden=true;document.body.style.overflow=''}var y0=pageYOffset,y=window.WALK.go(0),t0=0;if(flat){scrollTo(0,y);return}(function g(n){if(!t0)t0=n;var u=C((n-t0)/1200);scrollTo(0,y0+(y-y0)*(u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2));if(u<1)requestAnimationFrame(g)})(performance.now())},true);
pick();
})();
