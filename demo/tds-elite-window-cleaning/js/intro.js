/* Opening: the hero starts behind wet glass, a squeegee wipes it clear once, then this whole layer is removed.
   Runs by itself in about three seconds, never holds the page: scrolling, the menu and the buttons work the whole time.
   WebGL bends the picture through the water; without a graphics chip a drawn version of the same thing runs on the same path. */
(function(){
var B='/demo/tds-elite-window-cleaning/img/',hero=document.getElementById('hero'),root=document.documentElement;if(!hero)return;
var box=hero.querySelector('.hbox'),art=hero.querySelector('.hart'),C=TD.clamp,SS=TD.ss,over=false,W=0,H=0,layer,cv,sq,raf=0,t0=0,tl=0,wet=null,mask=null,mg,path=[],DUR=3.15;
function done(fast){if(over)return;over=true;cancelAnimationFrame(raf);root.classList.remove('intro');root.classList.add('introdone');if(!layer)return;layer.style.transition='opacity '+(fast?.22:.3)+'s';layer.style.opacity=0;setTimeout(function(){wet&&wet.end&&wet.end();layer.remove();layer=null},360)}
if(scrollY>innerHeight*.3||TD.reduce){ /* already further down, or motion is turned down: the glass just clears */
  if(TD.reduce&&scrollY<innerHeight*.3)root.classList.add('introfade');done(true);return}
/* ---- the blade's way: two level pulls that bow a little, the turn happens out of sight. Everything follows from the time */
function pose(t){ /* seconds -> middle of the blade, half length, angle, direction, touching */
  var L=H*.31,m=Math.max(60,L*.34),a=C((t-.5)/1.08,0,1),b=C((t-1.72)/1.08,0,1),e;function ease(v){return v<.5?2*v*v*.55+v*.45:1-(2*(1-v)*(1-v)*.55+(1-v)*.45)}
  if(t<1.65){e=ease(a);return{x:-m+(W+2*m)*e,y:H*.285-Math.sin(e*Math.PI)*H*.035,l:L,a:.13-.10*e,d:1,on:t>.5&&a<1}}
  e=ease(b);return{x:W+m-(W+2*m)*e,y:H*.74+Math.sin(e*Math.PI)*H*.02,l:L,a:-.10+.08*e,d:-1,on:b>0&&b<1}}
function ends(p){var s=Math.sin(p.a),c=Math.cos(p.a);return[p.x+s*p.l,p.y-c*p.l,p.x-s*p.l,p.y+c*p.l]}
/* what the rubber has passed over, painted once and kept */
function sweep(t){var n=Math.max(1,Math.ceil((t-tl)/.012)),i,A=null,Z,k=mask.width/W,j=mask.height/H;for(i=0;i<=n;i++){var p=pose(tl+(t-tl)*i/n);if(!p.on){A=null;continue}Z=ends(p);
   if(A){mg.beginPath();mg.moveTo(A[0]*k,A[1]*j);mg.lineTo(A[2]*k,A[3]*j);mg.lineTo(Z[2]*k,Z[3]*j);mg.lineTo(Z[0]*k,Z[1]*j);mg.closePath();mg.fill();mg.stroke()}A=Z}tl=t}
/* ---------- WebGL water ---------- */
function water(scene,photo){
 var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});if(!gl)return null;
 var FS='precision highp float;uniform sampler2D S,P,M;uniform vec2 R,px,pq;uniform float t,u,wd;uniform vec4 bl;uniform vec2 bn;varying vec2 v;'+
 'float h1(float n){return fract(sin(n*12.9898)*43758.5453);}vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}'+
 'float ph(vec2 q){return texture2D(P,q).r;}float dn(float a,float b,float x){return clamp((a-x)/max(a-b,.001),0.,1.);}float ns(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}'+
 /* drops that let go and run: each lane has its own pace, stops and starts, and leaves a wet trail with beads */
 'vec4 run(vec2 p,float lane,float s){float c=floor(p.x/lane),h=h1(c+s),k=h1(c*1.7+s+3.),fx=p.x/lane-c-.5;float wob=.16*sin(p.y*.021/u+h*40.)+.07*sin(p.y*.057/u+h*17.);float T=t*(.05+.10*k)+h;float y=(fract(T)*1.35-.18+.022*sin(T*31.+h*9.))*R.y;'+
 'float r=(5.+6.5*h)*u;vec2 d=vec2((fx-(h-.5)*.45-wob)*lane,p.y-y);d.y*=d.y<0.?.62:1.;float q=length(d)/r;float on=step(.42,k);vec2 n=vec2(0.);float a=dn(1.,.86,q)*on;n=d/r*a;'+
 'float tr=dn(r*.62,r*.2,abs(d.x))*step(p.y,y)*dn(R.y*.42,0.,y-p.y)*on;float by=floor(p.y/(11.*u));vec2 bd=vec2(d.x-(h1(by+c)-.5)*3.*u,(p.y/(11.*u)-by-.5)*11.*u);float br=(1.+2.*h1(by*1.3+c))*u;float b=dn(br,br*.55,length(bd))*step(.62,h1(by*2.1+c))*tr*(1.-a);n+=bd/max(br,.5)*b;return vec4(n,max(a,b),tr);}'+
 'void main(){vec2 p=v*R;float m=texture2D(M,v).a;'+
 'vec2 q=p*pq+vec2(.03,.0);vec2 o=px*1.3;float w0=ph(q),gx=ph(q+vec2(o.x,0.))-ph(q-vec2(o.x,0.)),gy=ph(q+vec2(0.,o.y))-ph(q-vec2(0.,o.y));'+
 'vec4 a=run(p,74.*u,1.),b=run(p+vec2(31.*u,0.),118.*u,7.);float dr=max(a.z,b.z),trail=max(a.w,b.w);'+
 /* distance ahead of the rubber: water piles up there */
 'vec2 e=p-bl.xy;float s=dot(e,bn),along=dot(e,vec2(-bn.y,bn.x)),ins=dn(bl.z,bl.z-10.*u,abs(along))*bl.w;float hh=.6*ns(along/(17.*u)+t*3.)+.4*ns(along/(6.*u)-t*5.);float wd2=(7.+22.*hh*hh)*u;float ridge=ins*dn(wd2,wd2*.55,s)*step(0.,s);float lip=ins*step(0.,s)*dn(wd2*.42,0.,abs(s-wd2*.72));'+
 'vec2 n=vec2(gx,gy)*1.5*(1.-trail*.8)*(1.-dr)+a.xy*1.0+b.xy*1.0;n+=ridge*vec2(ns(along/(9.*u)+t*6.)-.5,ns(along/(7.*u)+9.)-.5)*1.5;'+
 'float fog=(1.-dr)*(1.-trail*.75);vec2 uv=v-n*vec2(26.,26.)*u/R;uv+=vec2(sin(p.y*.018/u+t*1.1),cos(p.x*.013/u+t*.8))*1.6*u/R*fog;'+
 'vec3 c=texture2D(S,uv,mix(.4,3.3,fog)).rgb;c=mix(c,texture2D(S,uv,5.).rgb,fog*.35)*mix(1.05,.62,fog);'+
 'float l=max(max(a.z,b.z),0.);vec2 nn=a.xy+b.xy;float rim=l*smoothstep(.35,1.,length(nn));c*=1.-.42*rim;c+=vec3(.62,.74,.84)*l*(pow(clamp(nn.y*.9+nn.x*.2,0.,1.),2.2)*.75+dn(.42,.12,length(nn-vec2(-.34,-.42)))*.8);'+
 'c+=vec3(.86,.93,1.)*w0*w0*1.25*(1.-dr)*(1.-trail*.85);c+=vec3(.022,.032,.042)*fog;c+=vec3(.78,.87,.93)*(ridge*.10+lip*lip*(.14+.62*ns(along/(11.*u)+t*4.)*hh));'+
 'float k=1.-m;gl_FragColor=vec4(c*k,k)*wd;}';
 var VS='attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}',P=gl.createProgram(),U={};
 function sh(k,s){var o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(P,o)}
 try{sh(gl.VERTEX_SHADER,VS);sh(gl.FRAGMENT_SHADER,FS);gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error('link')}catch(e){console.warn('intro: '+e.message);return null}
 gl.useProgram(P);['S','P','M','R','px','pq','t','u','wd','bl','bn'].forEach(function(n){U[n]=gl.getUniformLocation(P,n)});
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var al=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
 function tex(i,src,mip){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,mip===2?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,mip===2?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(U[['S','P','M'][i]],i)}
 tex(0,scene,1);tex(1,photo,2);tex(2,mask,0);var un=C(Math.sqrt(W*H)/1050,.72,1.35);
 var pw=1500*un,phh=pw*.5625;gl.uniform2f(U.R,W,H);gl.uniform1f(U.u,un);gl.uniform2f(U.pq,1/pw,1/phh);gl.uniform2f(U.px,1/photo.width,1/photo.height);
 return{size:function(k){cv.width=Math.round(W*k);cv.height=Math.round(H*k);gl.viewport(0,0,cv.width,cv.height)},draw:function(t,p,w){gl.activeTexture(gl.TEXTURE2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);gl.uniform1f(U.t,t);gl.uniform1f(U.wd,w);gl.uniform4f(U.bl,p.x,p.y,p.l,p.on?1:0);gl.uniform2f(U.bn,Math.cos(p.a)*p.d,Math.sin(p.a)*p.d);gl.drawArrays(gl.TRIANGLES,0,3)},end:function(){var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}}
/* ---------- the same on a plain canvas: blurred picture, photographed water, drops that hold a turned picture, a few that run ---------- */
function drawn(scene,photo){
 var k=Math.min(1,960/W),w=Math.round(W*k),h=Math.round(H*k),g=cv.getContext('2d'),R=TD.rng(9),st=document.createElement('canvas'),s=st.getContext('2d'),sm=document.createElement('canvas'),i,runs=[],un=C(Math.sqrt(W*H)/1050,.72,1.35)*k;
 st.width=w;st.height=h;sm.width=Math.max(24,w>>4);sm.height=Math.max(16,h>>4);var q=sm.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(scene,0,0,sm.width,sm.height);s.imageSmoothingQuality='high';s.drawImage(sm,0,0,w,h);s.globalAlpha=.3;s.drawImage(scene,0,0,w,h);s.globalAlpha=.40;s.fillStyle='#04101b';s.fillRect(0,0,w,h);s.globalAlpha=1;
 s.globalCompositeOperation='screen';var pw=1500*un,ph=pw*.5625;for(var x=0;x<w;x+=pw)for(var y=0;y<h;y+=ph)s.drawImage(photo,x,y,pw,ph);s.globalCompositeOperation='source-over';
 function drop(c,x,y,r){c.save();c.beginPath();c.ellipse(x,y,r*.86,r,0,0,6.283);c.clip();c.translate(x,y);c.scale(-1,-1);c.globalAlpha=.9;var z=r*2.6;c.drawImage(scene,(x-z)/w*scene.width,(y-z)/h*scene.height,2*z/w*scene.width,2*z/h*scene.height,-r,-r,2*r,2*r);c.restore();c.strokeStyle='rgba(205,226,238,.45)';c.lineWidth=Math.max(.7,r*.14);c.beginPath();c.arc(x,y,r*.82,.35,2.6);c.stroke();c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.arc(x-r*.3,y-r*.4,Math.max(.6,r*.16),0,6.283);c.fill()}
 for(i=0;i<70;i++)drop(s,R()*w,R()*h,(2.5+R()*R()*8)*un);for(i=0;i<Math.round(w/(70*un));i++)runs.push([R()*w,R(),.05+R()*.1,(5+R()*5)*un]);
 return{size:function(){cv.width=w;cv.height=h},draw:function(t,p,a){g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,w,h);g.drawImage(st,0,0);runs.forEach(function(r){var T=r[1]+t*r[2],y=((T%1)*1.35-.18+.02*Math.sin(T*31))*h,x=r[0]+Math.sin(y*.03)*3*un;var l=g.createLinearGradient(0,y-h*.3,0,y);l.addColorStop(0,'rgba(4,12,20,0)');l.addColorStop(1,'rgba(4,12,20,.55)');g.fillStyle=l;g.fillRect(x-r[3]*.45,y-h*.3,r[3]*.9,h*.3);drop(g,x,y,r[3])});
   if(p.on){var e=ends(p);g.strokeStyle='rgba(226,240,248,.5)';g.lineWidth=7*un;g.lineCap='round';g.beginPath();g.moveTo((e[0]+p.d*7)*k,e[1]*k);g.lineTo((e[2]+p.d*7)*k,e[3]*k);g.stroke()}
   g.globalCompositeOperation='destination-out';g.drawImage(mask,0,0,w,h);cv.style.opacity=a},end:function(){}}}
/* ---------- setting up: the picture as it sits on this screen ---------- */
function start(photo){
 if(over)return;var hr=hero.getBoundingClientRect(),br=box.getBoundingClientRect(),phone=getComputedStyle(box).position==='relative',a=art.getBoundingClientRect();W=phone?br.width:hr.width;H=phone?br.height:hr.height;
 var sc=document.createElement('canvas');sc.width=W>700?2048:1024;sc.height=W>700?1024:1024;var g=sc.getContext('2d'),kx=sc.width/W,ky=sc.height/H,ox=phone?br.left:hr.left,oy=phone?br.top:hr.top;g.fillStyle='#050f1a';g.fillRect(0,0,sc.width,sc.height);g.imageSmoothingQuality='high';g.drawImage(art,(a.left-ox)*kx,(a.top-oy)*ky,a.width*kx,a.height*ky);
 var ps=document.createElement('canvas');ps.width=1024;ps.height=512;ps.getContext('2d').drawImage(photo,0,0,1024,512);
 mask=document.createElement('canvas');mask.width=W>700?1024:512;mask.height=W>700?640:384;mg=mask.getContext('2d');mg.fillStyle=mg.strokeStyle='#fff';mg.lineWidth=1.5;
 layer=document.createElement('div');layer.className='wet';layer.setAttribute('aria-hidden','true');cv=document.createElement('canvas');layer.appendChild(cv);tool();layer.appendChild(sq);if(phone)box.appendChild(layer);else hero.appendChild(layer);
 wet=water(sc,ps);if(!wet){var n=cv.cloneNode();layer.replaceChild(n,cv);cv=n;wet=drawn(sc,ps)}
 var d=Math.min(devicePixelRatio||1,1.5);d=Math.min(d,Math.sqrt(1.7e6/(W*H)));wet.size(d);
 var last=0,slow=0,lowered=false,s=0;
 function frame(now){if(over)return;if(!t0)t0=now;var dt=now-last;last=now;if(dt<200&&dt>34&&!lowered&&++slow>5){lowered=true;wet.size(d*.6)}
  /* a stall (a slow phone unpacking pictures) pauses the film instead of skipping a part of it */
  s+=dt>400||dt<0?.016:Math.min(dt/1000,.12);if(s>=DUR){done();return}
  sweep(s);var p=pose(s);wet.draw(s+4,p,1);place(p);
  if(s<.02||!root.classList.contains('introlive'))root.classList.add('introlive');raf=requestAnimationFrame(frame)}
 raf=requestAnimationFrame(frame)}
/* the photographed squeegee: rubber on the leading edge, handle behind it. Drawn once at the size it is used, soft shadow included, then only moved */
var SH=60;function tool(){var i=sq,k=Math.min(1,2*H*.31*Math.min(devicePixelRatio||1,1.5)/TD.SQH),c=document.createElement('canvas'),g,b,m=SH*k;c.width=Math.ceil((TD.SQW+2*SH)*k);c.height=Math.ceil((TD.SQH+2*SH)*k);g=c.getContext('2d');g.imageSmoothingQuality='high';
 b=document.createElement('canvas');b.width=Math.max(8,c.width>>4);b.height=Math.max(8,c.height>>4);var x=b.getContext('2d'),z=b.width/c.width;x.drawImage(i,(m-14*k)*z,(m+26*k)*z,TD.SQW*k*z,TD.SQH*k*z);x.globalCompositeOperation='source-in';x.fillStyle='#00060e';x.fillRect(0,0,b.width,b.height);g.globalAlpha=.5;g.drawImage(b,0,0,c.width,c.height);g.globalAlpha=1;g.drawImage(i,m,m,TD.SQW*k,TD.SQH*k);c.className='wsq';sq=c}
function place(p){var k=2*p.l/TD.SQH;if(!sq.style.width){sq.style.width=(TD.SQW+2*SH)*k+'px';sq.style.height=(TD.SQH+2*SH)*k+'px';sq.style.transformOrigin=(TD.SQX+SH)*k+'px '+(p.l+SH*k)+'px'}sq.style.transform='translate3d('+(p.x-(TD.SQX+SH)*k).toFixed(1)+'px,'+(p.y-p.l-SH*k).toFixed(1)+'px,0) rotate('+(p.a+.0044).toFixed(4)+'rad)'+(p.d<0?' scaleX(-1)':'');sq.style.visibility='visible'}
function pic(s){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=s})}
sq=new Image();sq.className='wsq';sq.alt='';
var ready=art.complete&&art.naturalWidth?Promise.resolve():new Promise(function(ok,no){art.addEventListener('load',ok);art.addEventListener('error',no)});
Promise.all([pic(B+'water.webp'),ready,new Promise(function(ok,no){sq.onload=ok;sq.onerror=no;sq.src=B+'squeegee.webp'})]).then(function(r){try{start(r[0])}catch(e){console.warn(e);done(true)}},function(){done(true)});
setTimeout(function(){if(!t0)done(true)},6000);
/* leaving early: finish at once and stay out of the way */
addEventListener('scroll',function(){if(!over&&scrollY>innerHeight*.28)done(true)},{passive:true});
addEventListener('resize',function(){if(!over&&t0&&Math.abs(hero.getBoundingClientRect().width-W)>3)done(true)});
})();
