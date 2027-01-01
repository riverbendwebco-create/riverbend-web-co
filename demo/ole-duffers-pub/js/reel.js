/* One pinned scene on one canvas: chilled glass, the drinks, the liquid change into the pool table, the shot, and the pocket opening onto the next section.
   WebGL2 when the device has a real graphics chip, plain 2D drawing when it does not. Draws only when something changes. */
(function(){
var OD=window.OD,$=OD.$,$$=OD.$$,clamp=OD.clamp,ss=OD.ss,V='?v=1';
var reel=$('#reel'),stage=$('#stage'),cv=$('#glass'),say=$('.drinks'),pool=$('.pool'),veil=$('.veil'),N=96,calm=OD.calm;
var NAMES=[['beer','A cold beer','Poured, passed down the bar and gone before the ring dries.'],['cans','Bottles and cans','Cold, simple and no glass to wash.'],['mixed','A mixed drink','Ice, a short glass and a steady hand.'],['soda','A soda','For the driver, and for a long afternoon.']];
var W=0,H=0,tall=false,dpr=1,gl=null,g2=null,dirty=true,near=false,seen=false,ctxLost=false;
var cur=0,prev=0,mixT=1,mixS=0,fog=calm?0:1,fogGo=0,liq=0,pf=0,hole=0,time0=performance.now();
/* ---- where the scroll is. Units are hundredths of the screen height */
var U=1;function unit(){var d=document.createElement('div');d.style.cssText='position:absolute;height:100svh;visibility:hidden';document.body.appendChild(d);U=(d.offsetHeight||innerHeight)/100;d.remove()}
var A0=34,A1=84,P1=236,H1=270;
function read(){if(calm)return;var r=reel.getBoundingClientRect(),y=-r.top/U;near=r.top<innerHeight*1.6&&r.bottom>-innerHeight*.3;seen=r.top<innerHeight&&r.bottom>0;if(near)load();
 if(!fogGo&&r.top<innerHeight*.45)fogGo=performance.now();
 var l=clamp((y-A0)/(A1-A0),0,1),f=clamp((y-A1)/(P1-A1),0,1)*90,h=clamp((y-P1)/(H1-P1),0,1);if(h>0)f=90+h*5;
 if(l!==liq||Math.abs(f-pf)>.01||h!==hole){liq=l;pf=f;hole=h;dirty=true}
 var a=1-ss(.05,.38,liq);say.style.opacity=a.toFixed(3);say.style.visibility=a>.01?'visible':'hidden';say.style.pointerEvents=a>.5?'':'none';
 var b=ss(.62,.95,liq)*(1-ss(13,24,pf));pool.style.opacity=b.toFixed(3);pool.style.visibility=b>.01?'visible':'hidden';pool.style.pointerEvents=b>.5?'':'none';
 veil.style.opacity=Math.max(a,b*.8).toFixed(3);stage.style.pointerEvents=hole>.3?'none':'';kick()}
/* ---- pictures */
var drinks=[],frames=[],blobs=[],order=[],started=false,inflight=0,bm=new Map(),want=0;
function pic(u){return new Promise(function(ok,no){var i=new Image();i.decoding='async';i.onload=function(){(i.decode?i.decode():Promise.resolve()).then(function(){ok(i)},function(){ok(i)})};i.onerror=no;i.src=u})}
function loadDrink(k){if(drinks[k])return drinks[k].p;var d=drinks[k]={img:null};d.p=pic('i/d-'+NAMES[k][0]+(tall?'-p':'')+'.webp'+V).then(function(i){d.img=i;d.tex=null;dirty=true;kick();return i}).catch(function(){drinks[k]=null});return d.p}
function load(){if(started)return;started=true;loadDrink(cur).then(function(){[1,2,3].forEach(function(k){loadDrink(k)})});if(calm)return;
 var s=[0,95];[16,8,4,2,1].forEach(function(st){for(var i=0;i<N;i+=st)if(s.indexOf(i)<0)s.push(i)});order=s;pump()}
function pump(){while(inflight<6&&order.length){(function(i){inflight++;fetch('r/'+(tall?'t':'w')+'/'+('0'+i).slice(-2)+'.webp'+V).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){blobs[i]=b;if(Math.abs(i-want)<3){dirty=true;kick()}}).catch(function(){}).then(function(){inflight--;pump()})})(order.shift())}}
var LRU=18,dec=0;function decode(i){if(bm.has(i)||!blobs[i]||dec>3)return;bm.set(i,null);dec++;var mk=window.createImageBitmap?createImageBitmap(blobs[i]):pic(URL.createObjectURL(blobs[i]));mk.then(function(b){bm.set(i,b);dirty=true;kick()},function(){bm.delete(i)}).then(function(){dec--})}
function frame(f){want=Math.round(clamp(f,0,N-1));for(var d=0;d<7;d++){if(want+d<N)decode(want+d);if(d&&d<4&&want-d>=0)decode(want-d)}
 var best=null,bd=1e9;bm.forEach(function(b,i){if(b){var q=Math.abs(i-want);if(q<bd){bd=q;best=i}}});
 if(bm.size>LRU)Array.from(bm.keys()).sort(function(a,b){return Math.abs(b-want)-Math.abs(a-want)}).slice(0,bm.size-LRU).forEach(function(i){var b=bm.get(i);if(b&&i!==best){if(b.close)b.close();bm.delete(i)}});
 if(best===null)for(var k=0;k<N;k++){if(blobs[want-k])  {decode(want-k);break}if(blobs[want+k]){decode(want+k);break}}
 return best}
/* ---- water on the glass: beads that sit, beads that run and join the ones below */
var dc=document.createElement('canvas'),dx=null,runs=[],DW=0,DH=0,sp=null,dropT=0,dripping=false;
function sprite(){var s=64,c=document.createElement('canvas');c.width=c.height=s;var x=c.getContext('2d'),d=x.createImageData(s,s);for(var j=0;j<s;j++)for(var i=0;i<s;i++){var u=(i+.5)/s*2-1,v=(j+.5)/s*2-1,r=Math.sqrt(u*u*1.08+v*v*.94),a=clamp((1-r)*7,0,1),k=Math.pow(clamp(r,0,1),1.5),q=(j*s+i)*4;d.data[q]=128+127*u*k;d.data[q+1]=128+127*v*k;d.data[q+2]=255*clamp(1.25-r,0,1);d.data[q+3]=255*a}x.putImageData(d,0,0);return c}
function bead(x,y,r,sq){dx.drawImage(sp,x-r*.9,y-r*(1+(sq||0)),r*1.8,r*(2+(sq||0)*1.6))}
function wet(){var k=Math.min(1,1400/Math.max(W,H));DW=dc.width=Math.max(2,Math.round(W*k));DH=dc.height=Math.max(2,Math.round(H*k));dx=dc.getContext('2d');sp=sp||sprite();dx.clearRect(0,0,DW,DH);runs=[];var n=Math.round(DW*DH/1150),i;for(i=0;i<n;i++){var r=Math.random();bead(Math.random()*DW,Math.random()*DH,1.3+Math.pow(r,5)*11+r*1.8,Math.random()*.3)}for(i=0;i<16;i++)runs.push({x:Math.random()*DW,y:Math.random()*DH*.8,r:6.5+Math.random()*6.5,v:0,w:Math.random()*900});dropsDirty=true}
var dropsDirty=false;
function drip(dt){var on=fog>.03;if(!on)return;runs.forEach(function(p){p.w-=dt;if(p.w>0)return;if(Math.random()<.02)p.v=.02+Math.random()*.10*p.r/6;var s=p.v*dt;if(s<=0)return;var y0=p.y;p.y+=s;p.x+=(Math.random()-.5)*.35;dx.globalCompositeOperation='destination-out';dx.beginPath();dx.ellipse(p.x,(y0+p.y)/2,p.r*.72,p.r*.9+s,0,0,7);dx.fill();dx.globalCompositeOperation='source-over';if(Math.random()<.13)bead(p.x+(Math.random()-.5)*2,y0-p.r*1.5,.8+Math.random()*1.7,.2);bead(p.x,p.y,p.r,.35);p.r=Math.min(16,p.r+s*.012);if(p.y>DH+14){p.y=-10;p.x=Math.random()*DW;p.r=6.5+Math.random()*6;p.v=0;p.w=Math.random()*500}});dropsDirty=true}
/* ---- WebGL */
var VS='#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
var FS='#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D tA,tB,tP,tD;uniform vec4 cA,cB,cP;uniform float mx,fog,liq,hole,t,asp,hasP;uniform vec2 hc;'+
'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
'vec2 cov(vec2 u,vec4 c){return clamp((u-.5)*c.xy+c.zw,.001,.999);}'+
'vec3 drink(vec2 u,float b){vec3 a=textureLod(tA,cov(u,cA),b).rgb;if(mx<1.){vec2 q=vec2(u.x*asp,u.y);float w=n(q*3.2+vec2(0.,t*.9))*.62+n(q*8.)*.2+(1.-u.y)*.34;float e=smoothstep(w-.14,w+.14,mx*1.32-.08);float band=e*(1.-e)*4.;vec2 d=vec2(n(q*5.+t)-.5,n(q*5.+9.-t)-.5)*band*.085;vec3 pv=textureLod(tB,cov(u+d,cB),b).rgb;a=textureLod(tA,cov(u-d,cA),b).rgb;a=mix(pv,a,e)+vec3(.95,.66,.30)*band*band*.10;}return a;}'+
'void main(){vec2 u=v;vec3 c=vec3(0.);float A=1.;float L=liq*1.34-.17;vec2 q=vec2(u.x*asp,u.y);'+
' float wave=(n(vec2(q.x*2.1,t*.35+liq*3.))-.5)*.13+(n(vec2(q.x*5.5+7.,t*.5+liq*5.))-.5)*.05;float s=(1.-u.y)+wave*(1.-abs(liq*2.-1.)*.5);float below=liq<=0.?0.:liq>=1.?1.:smoothstep(.006,-.006,s-L);'+
' if(below<1.){vec3 a;if(fog>.002){vec4 d=texture(tD,u);float k=smoothstep(.22,.72,d.a)*smoothstep(0.,.35,fog);float f=fog*(.72+.28*n(q*2.5));vec3 mist=drink(u,5.6)*.88+vec3(.050,.040,.030)*f;vec3 cl=drink(u,0.);vec2 r=(d.rg-.5)*2.;vec3 inb=drink(clamp(u-r*vec2(.11/max(asp,.6),.13),0.,1.),2.)*1.18;float lum=pow(clamp(-r.y*.75-r.x*.35,0.,1.),5.);inb=inb*(1.-.55*pow(length(r),3.))+vec3(1.,.86,.62)*lum*.85;a=mix(mix(cl,mist,f),inb,k);}else a=drink(u,0.);'+
'  float m=smoothstep(.16,0.,s-L)*(liq>0.?1.:0.);a*=1.-.35*m;c=a;}'+
' if(below>0.){float d=L-s;float e=exp(-d*15.)*(liq<1.?1.:0.);vec2 w=vec2(n(q*vec2(7.,5.)+vec2(0.,t*.6))-.5,n(q*vec2(6.,9.)+3.-t*.4)-.5)*(e*.20+(1.-smoothstep(.8,1.,liq))*.018);vec3 b=hasP>.5?texture(tP,cov(u+w,cP)).rgb:vec3(.05,.01,.01);'+
'  float am=(1.-smoothstep(.55,1.,liq));b=mix(b,b*vec3(1.05,.72,.36)+vec3(.20,.095,.015),am*.55*exp(-d*2.2));b+=vec3(1.,.80,.45)*(exp(-abs(d-.010)*260.)*.42+exp(-abs(d-.034)*80.)*.12)*step(.001,1.-liq);vec2 g=vec2(q.x*26.,q.y*26.+t*1.5+liq*16.),gi=floor(g),gf=fract(g)-.5;float hh=h(gi);float rr=.06+.16*h(gi+7.);float bd=length(gf-(vec2(h(gi+3.),h(gi+5.))-.5)*.5);float bb=step(.80,hh)*(smoothstep(rr,rr*.7,bd)-.75*smoothstep(rr*.72,rr*.35,bd));b+=vec3(1.,.8,.5)*bb*am*.42*exp(-d*4.);c=mix(c,b,below);}'+
' if(hole>0.){vec2 z=(u-hc)*vec2(asp,1.);float far=length(vec2(asp,1.))*.56;float r=hole*hole*(far*1.35)+.10*hole;float dd=length(z);float k=smoothstep(r,r*.78-.012,dd);float rim=smoothstep(r*1.10+.02,r,dd)*(1.-k);c*=1.-.75*rim;A=1.-k*smoothstep(0.,.22,hole);}'+
' o=vec4(c*A,A);}';
var un={},texP=null,texD=null,lastF=-1,prog;
function glInit(){var q=/[?&]gl=(\d)/.exec(location.search),f=q&&q[1]==='1';if(q&&q[1]==='0')return null;var c=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!f});if(!c)return null;
 function sh(t,s){var x=c.createShader(t);c.shaderSource(x,s);c.compileShader(x);return x}prog=c.createProgram();c.attachShader(prog,sh(c.VERTEX_SHADER,VS));c.attachShader(prog,sh(c.FRAGMENT_SHADER,FS));c.bindAttribLocation(prog,0,'p');c.linkProgram(prog);if(!c.getProgramParameter(prog,c.LINK_STATUS)){console.warn(c.getProgramInfoLog(prog),c.getShaderInfoLog(c.getAttachedShaders(prog)[1]));return null}
 c.useProgram(prog);var b=c.createBuffer();c.bindBuffer(c.ARRAY_BUFFER,b);c.bufferData(c.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),c.STATIC_DRAW);c.enableVertexAttribArray(0);c.vertexAttribPointer(0,2,c.FLOAT,false,0,0);
 ['tA','tB','tP','tD','cA','cB','cP','mx','fog','liq','hole','t','asp','hasP','hc'].forEach(function(n){un[n]=c.getUniformLocation(prog,n)});['tA','tB','tP','tD'].forEach(function(n,i){c.uniform1i(un[n],i)});texP=mk(c);texD=mk(c);lastF=-1;drinks.forEach(function(d){if(d)d.tex=null});return c}
function mk(c){var t=c.createTexture();c.bindTexture(c.TEXTURE_2D,t);c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE);c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE);c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR);c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR);c.texImage2D(c.TEXTURE_2D,0,c.RGBA,1,1,0,c.RGBA,c.UNSIGNED_BYTE,new Uint8Array([12,8,5,255]));return t}
function put(unit,t,src,mip){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);if(src){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);if(mip){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D)}}}
function fit(iw,ih,fx,fy){var a=W/H,b=iw/ih,x=1,y=1;if(a>b)y=b/a;else x=a/b;return[x,y,clamp(fx,x/2,1-x/2),clamp(fy,y/2,1-y/2)]}
function FX(){return tall?.5:.56}
function drawGL(now){var a=drinks[cur],b=drinks[prev];[a,b].forEach(function(d){if(d&&d.img&&!d.tex){d.tex=mk(gl);put(4,d.tex,d.img,true)}});
 if(liq<1){put(0,a&&a.tex||texP);put(1,b&&b.tex||a&&a.tex||texP);if(a&&a.img){var c=fit(a.img.naturalWidth,a.img.naturalHeight,FX(),tall?.27:W/H>1.9?.3:.5);gl.uniform4f(un.cA,c[0],c[1],c[2],c[3]);gl.uniform4f(un.cB,c[0],c[1],c[2],c[3])}}
 var has=lastF>=0;if(liq>0||near){var f=frame(pf);if(f!==null){has=true;if(f!==lastF){put(2,texP,bm.get(f));lastF=f}else put(2,texP)}}else put(2,texP);
 if(dropsDirty&&fog>.002){put(3,texD,dc);dropsDirty=false}else put(3,texD);
 var p=fit(tall?583:1280,tall?1037:720,.5,.5);gl.uniform4f(un.cP,p[0],p[1],p[2],p[3]);gl.uniform1f(un.hasP,has?1:0);
 gl.uniform1f(un.mx,mixT);gl.uniform1f(un.fog,a&&a.img?fog:0);gl.uniform1f(un.liq,liq);gl.uniform1f(un.hole,hole);gl.uniform1f(un.t,((now-time0)/1000)%600);gl.uniform1f(un.asp,W/H);gl.uniform2f(un.hc,.5,.5);
 gl.viewport(0,0,cv.width,cv.height);gl.drawArrays(gl.TRIANGLES,0,3)}
/* ---- the same scene without a graphics chip */
function cover(im,iw,ih,fx,fy,dy){var c=fit(iw,ih,fx,fy);g2.drawImage(im,(c[2]-c[0]/2)*iw,(c[3]-c[1]/2)*ih,c[0]*iw,c[1]*ih,0,dy||0,cv.width,cv.height)}
function draw2(now){var w=cv.width,h=cv.height,a=drinks[cur],b=drinks[prev];g2.globalCompositeOperation='source-over';g2.globalAlpha=1;g2.fillStyle='#120c08';g2.fillRect(0,0,w,h);
 if(liq<1){if(mixT<1&&b&&b.img){cover(b.img,b.img.naturalWidth,b.img.naturalHeight,FX(),tall?.27:W/H>1.9?.3:.5);}if(a&&a.img){g2.globalAlpha=mixT<1?ss(0,1,mixT):1;cover(a.img,a.img.naturalWidth,a.img.naturalHeight,FX(),tall?.27:W/H>1.9?.3:.5);g2.globalAlpha=1}
  if(fog>.02){g2.globalAlpha=fog*.55;g2.fillStyle='#6b5a48';g2.fillRect(0,0,w,h);g2.globalAlpha=Math.min(1,fog*1.6)*.35;g2.globalCompositeOperation='screen';g2.drawImage(dc,0,0,w,h);g2.globalCompositeOperation='source-over';g2.globalAlpha=1}}
 if(liq>0){var f=frame(pf);if(f!==null){var b2=bm.get(f),y=liq>=1?0:h*(1.12-liq*1.24);g2.save();if(liq<1){g2.beginPath();g2.moveTo(0,h);for(var x=0;x<=w+20;x+=w/40)g2.lineTo(x,y+Math.sin(x/w*9+liq*9)*h*.02+Math.sin(x/w*21-liq*13)*h*.008);g2.lineTo(w,h);g2.closePath();g2.strokeStyle='rgba(255,205,120,.85)';g2.lineWidth=Math.max(3,h*.006);g2.stroke();g2.clip()}cover(b2,b2.width||b2.naturalWidth,b2.height||b2.naturalHeight,.5,.5);g2.restore()}}
 if(hole>0){var R=(hole*hole*1.35+.1*hole)*Math.hypot(w,h)*.56,gr=g2.createRadialGradient(w/2,h/2,R*.78,w/2,h/2,R);g2.globalCompositeOperation='destination-out';gr.addColorStop(0,'rgba(0,0,0,'+ss(0,.22,hole)+')');gr.addColorStop(1,'rgba(0,0,0,0)');g2.fillStyle=gr;g2.fillRect(0,0,w,h);g2.globalCompositeOperation='source-over'}}
/* ---- size and loop */
function size(){var w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;var t=w/h<.82,old=tall;if(w===W&&h===H)return;W=w;H=h;tall=t;unit();dpr=Math.min(devicePixelRatio||1,gl?(w*h>1.6e6?1.15:1.6):1.1);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);wet();if(t!==old&&started){drinks=[];blobs=[];bm.forEach(function(b){if(b&&b.close)b.close()});bm.clear();order=[];started=false;lastF=-1;if(near||calm)load()}dirty=true;read();kick()}
var raf=0,last=0;function kick(){if(!raf&&!ctxLost)raf=requestAnimationFrame(loop)}
function loop(now){raf=0;var dt=Math.min(50,now-last||16);last=now;var live=false;
 if(mixT<1){mixT=Math.min(1,(now-mixS)/460);dirty=live=true}
 if(fogGo&&fog>0){var q=(now-fogGo-650)/1900;fog=q<=0?1:1-ss(0,1,q);if(q>=1)fog=0;dirty=live=true;if(now-dropT>30){drip(now-dropT>80?30:now-dropT);dropT=now}}
 if(liq>0&&liq<1&&seen&&gl){dirty=live=true}
 if(dirty&&(seen||near)){dirty=false;if(gl)drawGL(now);else if(g2)draw2(now)}
 if(live&&seen)kick()}
/* ---- choosing a drink. A new tap simply replaces the change in progress */
function choose(k){if(k===cur)return;loadDrink(k).then(function(){});$$('.pick button').forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.d===k)});$('#dname').textContent=NAMES[k][1];$('#dtext').textContent=NAMES[k][2];var go=function(){prev=cur;cur=k;mixT=calm?1:0;mixS=performance.now();dirty=true;kick()};sel=k;loadDrink(k).then(function(){if(sel===k&&cur!==k)go()})}
var sel=0;$$('.pick button').forEach(function(b){b.addEventListener('click',function(){choose(+b.dataset.d)})});
$('.pick').addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;var k=(sel+d+4)%4;choose(k);$$('.pick button')[k].focus();e.preventDefault()});
(function(){var x=0,y=0,on=false;stage.addEventListener('touchstart',function(e){on=liq<.05&&!e.target.closest('button,a');x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});stage.addEventListener('touchend',function(e){if(!on)return;var t=e.changedTouches[0],a=t.clientX-x,b=t.clientY-y;if(Math.abs(a)>44&&Math.abs(a)>Math.abs(b)*1.6)choose((sel+(a<0?1:3))%4)},{passive:true})})();
/* ---- Play Shot runs the same scroll by itself. Any touch, wheel or key takes over */
$('#shot').addEventListener('click',function(){var top=reel.getBoundingClientRect().top+scrollY,a=scrollY,b=top+U*(A1+(P1-A1)*.90),T=Math.max(1400,3600*(b-a)/(U*130)),s=performance.now(),stop=false,h=document.documentElement,sb=h.style.scrollBehavior;h.style.scrollBehavior='auto';function halt(){stop=true}['wheel','touchstart','keydown','pointerdown'].forEach(function(n){addEventListener(n,halt,{passive:true,once:true})});(function go(now){if(stop){h.style.scrollBehavior=sb;return}var q=clamp((now-s)/T,0,1);scrollTo(0,a+(b-a)*(q<.08?q*q/.16:q<1?(q-.04)/.96:1));if(q<1)requestAnimationFrame(go);else h.style.scrollBehavior=sb})(s)});
cv.addEventListener('webglcontextlost',function(e){e.preventDefault();ctxLost=true});cv.addEventListener('webglcontextrestored',function(){gl=glInit();ctxLost=false;dirty=true;kick()});
gl=glInit();if(!gl){g2=cv.getContext('2d');if(!g2){var c2=cv.cloneNode();cv.replaceWith(c2);cv=c2;g2=cv.getContext('2d')}}
size();if(window.ResizeObserver)new ResizeObserver(size).observe(cv);else addEventListener('resize',size);
if(calm){fog=0;new IntersectionObserver(function(a){seen=near=a[0].isIntersecting;if(seen){load();dirty=true;kick()}},{rootMargin:'300px'}).observe(cv)}else OD.onScroll(read);
OD.reel={get s(){return{gl:!!gl,liq:liq,pf:pf,hole:hole,fog:fog,cur:cur,last:lastF,blobs:blobs.filter(Boolean).length,bm:bm.size}}};
})();
