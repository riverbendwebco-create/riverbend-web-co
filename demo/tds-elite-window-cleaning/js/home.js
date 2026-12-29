(function(){
var B='/demo/tds-elite-window-cleaning/',$=function(s){return document.querySelector(s)},C=TD.clamp,SS=TD.ss;
var portrait=function(){return innerWidth<innerHeight||innerWidth<700};
function rnd(n){var s=Math.sin(n*12.9898)*43758.5453;return s-Math.floor(s)}
function prog(el){var r=el.getBoundingClientRect(),t=r.height-innerHeight;return t<=0?1:C(-r.top/t,0,1)}
var jobs=[];function reg(j){jobs.push(j)}
var dirty=true;addEventListener('scroll',function(){dirty=true},{passive:true});
function loop(){if(dirty||jobs.some(function(j){return j.anim&&j.anim()})){dirty=false;jobs.forEach(function(j){j.draw()})}requestAnimationFrame(loop)}
var lastW=0,lastH=0,rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(Math.abs(innerWidth-lastW)>2||Math.abs(innerHeight-lastH)>140){lastW=innerWidth;lastH=innerHeight;jobs.forEach(function(j){j.build&&j.build()});dirty=true}},160)});
lastW=innerWidth;lastH=innerHeight;
if(TD.reduce||!document.createElement('canvas').getContext){document.documentElement.classList.add('nofx')}

/* ---------- HERO: scroll drives the squeegee ---------- */
function hero(art){
 var cv=$('#hc'),g,W,H,fog,t0=0,done=false,dur=2300;
 function build(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);W=z.W;H=z.H;g=cv.getContext('2d');
  fog=document.createElement('canvas');fog.width=W;fog.height=H;var f=fog.getContext('2d');
  f.filter='blur('+Math.round(W/90)+'px)';f.drawImage(art,-W*.03,-H*.03,W*1.06,H*1.06);f.filter='none';
  f.fillStyle='rgba(205,228,242,.38)';f.fillRect(0,0,W,H);
  if(TD.water&&TD.water.width){f.globalCompositeOperation='screen';f.globalAlpha=.5;var ws=Math.max(W/TD.water.width,H/TD.water.height);f.drawImage(TD.water,0,0,TD.water.width*ws,TD.water.height*ws);f.globalAlpha=1;f.globalCompositeOperation='source-over'}}
 function draw(){
  if(done)return;var now=performance.now();if(!t0)t0=now;var p=Math.min(1,(now-t0-350)/dur);if(p<0)p=0;var e=p*p*(3-2*p);
  g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.drawImage(fog,0,0);
  var cx=W*.5,cy=H*.4,R=Math.hypot(W*.56,H*.62)*e*1.08+1;
  g.save();g.translate(cx,cy);g.scale(1.45,1);g.globalCompositeOperation='destination-out';var gr=g.createRadialGradient(0,0,R*.55,0,0,R);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(-W*3,-H*3,W*6,H*6);g.restore();
  if(p>=1){done=true;cv.style.display='none'}}
 build();cv.style.background='none';cv.style.backdropFilter='none';cv.style.webkitBackdropFilter='none';reg({build:build,draw:draw,anim:function(){return !done}})
}
/* ---------- WALK: around one house, three windows (js/walk.js) ---------- */
function walk(){
 var wrap=$('#residential'),cv=$('#w3'),cp=$('#wcopy'),cn=$('#wcnt'),rn=$('#rn'),cur=-1,tgt=0,last=0,shown=-1,api=TD.Walk(wrap,cv);
 var io='IntersectionObserver' in window?new IntersectionObserver(function(e){if(e[0].isIntersecting){api.want=true;api.load();io.disconnect()}},{rootMargin:'150% 0px'}):null;if(io)io.observe(wrap);else{api.want=true;api.load()}
 function draw(){
  var now=performance.now(),dt=Math.min(.05,(now-last)/1000||.016);last=now;tgt=prog(wrap);if(cur<0)cur=tgt;cur+=(tgt-cur)*(1-Math.exp(-dt*7));if(Math.abs(tgt-cur)<.0004)cur=tgt;
  if(cur===shown&&!api.dirty)return;shown=cur;api.dirty=false;api.draw(cur);wrap.classList.toggle('live',api.ready);
  rn.textContent=api.done;cp.style.opacity=1-SS(.04,.10,cur);cp.style.visibility=cur>.1?'hidden':'visible';cp.style.transform='translateY('+(-30*SS(.03,.10,cur))+'px)';cn.style.opacity=SS(.10,.15,cur)*(1-SS(.95,.99,cur))}
 reg({build:function(){api.build();shown=-1},draw:draw,anim:function(){return cur!==tgt||api.dirty}})
}
/* ---------- shared: play once when a section scrolls into view ---------- */
function once(el,th,fn){if(!('IntersectionObserver' in window)){fn();return}var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){io.disconnect();fn()}})},{threshold:th});io.observe(el)}
function eio(m){return 1-Math.pow(1-m,2.6)}
/* ---------- FINALE: fogged glass wipes clear once, then stays clear ---------- */
function finale(img){
 var sec=$('#contact'),cv=$('#fc'),g,W,H,base,dirt,t0=0,q=0,dur=1500;
 function build(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);W=z.W;H=z.H;g=cv.getContext('2d');var f=TD.fit(img.width,img.height,W,H,.5);base=TD.scene(img,W,H,f);dirt=TD.dirt(base,W,H,{seed:41,haze:.22,milky:.8,drops:30,wa:.9})}
 function draw(){
  if(q>=1)return;if(t0)q=Math.min(1,(performance.now()-t0)/dur);var e=eio(q),tn=.12,bx=(-.1+1.25*e)*W,cy=H*.5;function ex(y){return bx-(y-cy)*tn}
  g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);
  if(q<1){g.save();g.beginPath();g.moveTo(ex(-80),-80);g.lineTo(W+120,-80);g.lineTo(W+120,H+80);g.lineTo(ex(H+80),H+80);g.closePath();g.clip();g.drawImage(base,0,0);g.drawImage(dirt,0,0);g.restore();
   if(q>0){var uu=Math.max(W/1440,.8);TD.beads(g,ex,H,uu*.7,e*3,rnd);var gl=g.createLinearGradient(bx-14*uu,0,bx+4*uu,0);gl.addColorStop(0,'rgba(255,255,255,0)');gl.addColorStop(.8,'rgba(240,250,255,.5)');gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(bx-60*uu,-80,100*uu,H+160)}}
  else g.clearRect(0,0,W,H)}
 build();reg({build:build,draw:function(){draw()},anim:function(){return q<1}});
 once(sec,.45,function(){t0=performance.now();sec.classList.add('on')})
}
/* ---------- SEE THE ELITE DIFFERENCE: drag a squeegee across the glass ---------- */
function compare(img){
 var cv=$('#cmc'),g,W,H,base,dirt,pos=.16,tgt=.16,drag=false,u=1,sq=!!TD.sq,nudged=false,t0=0;
 function build(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);W=z.W;H=z.H;g=cv.getContext('2d');u=Math.max(W/1440,.8*Math.min(devicePixelRatio||1,2));var f=TD.fit(img.width,img.height,W,H,.5);base=TD.scene(img,W,H,f);dirt=TD.dirt(base,W,H,{seed:23,haze:.4,milky:.55,drops:260,wa:.85})}
 function set(x){var r=cv.getBoundingClientRect();tgt=Math.max(.02,Math.min(.98,(x-r.left)/r.width));cv.setAttribute('aria-valuenow',Math.round(tgt*100))}
 cv.addEventListener('pointerdown',function(e){drag=true;nudged=true;cv.setPointerCapture(e.pointerId);set(e.clientX);e.preventDefault()});
 cv.addEventListener('pointermove',function(e){if(drag)set(e.clientX)});
 ['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){drag=false})});
 cv.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'||e.key==='ArrowUp'?.06:e.key==='ArrowLeft'||e.key==='ArrowDown'?-.06:0;if(d){tgt=Math.max(.02,Math.min(.98,tgt+d));nudged=true;cv.setAttribute('aria-valuenow',Math.round(tgt*100));e.preventDefault()}});
 function draw(){
  if(!nudged&&t0){var k=Math.min(1,(performance.now()-t0)/1400);tgt=.16+.34*(k*k*(3-2*k))}
  pos+=(tgt-pos)*.25;if(Math.abs(tgt-pos)<.0004)pos=tgt;
  var tn=.06,bx=pos*W,cy=H*.5;function ex(y){return bx-(y-cy)*tn}
  g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.drawImage(base,0,0);
  g.save();g.beginPath();g.moveTo(ex(-80),-80);g.lineTo(W+120,-80);g.lineTo(W+120,H+80);g.lineTo(ex(H+80),H+80);g.closePath();g.clip();g.drawImage(dirt,0,0);
  var wb=g.createLinearGradient(bx,0,bx+120*u,0);wb.addColorStop(0,'rgba(244,251,255,.38)');wb.addColorStop(1,'rgba(235,246,252,0)');g.fillStyle=wb;g.fillRect(bx-40*u,-80,200*u+Math.abs(H*tn),H+160);g.restore();
  TD.beads(g,ex,H,u*.7,pos*4,rnd);
  var gl=g.createLinearGradient(bx-9*u,0,bx+3*u,0);gl.addColorStop(0,'rgba(255,255,255,0)');gl.addColorStop(.7,'rgba(240,250,255,.55)');gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(bx-40*u,-80,70*u,H+160);
  if(sq)TD.squeegee(g,bx,cy,H*1.04,tn,u)}
 build();reg({build:build,draw:draw,anim:function(){return pos!==tgt||(!nudged&&t0&&performance.now()-t0<1600)}});
 once(cv,.5,function(){t0=performance.now();dirty=true})
}
/* ---------- VAN: drives in once when it scrolls into view ---------- */
function van(){
 var sec=$('#van'),st=$('#vstage'),vs=$('#vs'),bg=$('#vbg'),wr=$('#wr'),wf=$('#wf'),t0=0,dur=1700;
 function place(m){var W=st.clientWidth,vw=vs.offsetWidth,e=eio(m);
  var x0=-vw*1.08,x1=(W-vw)/2,x=x0+(x1-x0)*e;
  var wpx=vw*.118/2,ang=(x-x0)/wpx*57.2958;wr.style.transform='rotate('+ang.toFixed(1)+'deg)';wf.style.transform='rotate('+ang.toFixed(1)+'deg)';
  var br=Math.sin(Math.PI*C((m-.72)/.28,0,1))*.4*(1-e);var bob=m<1?Math.sin(m*60)*(1-m)*1.4:0;
  vs.style.transform='translate3d('+x.toFixed(1)+'px,'+bob.toFixed(2)+'px,0) rotate('+br.toFixed(2)+'deg)';
  bg.style.transform='translate3d('+(-m*W*.03).toFixed(1)+'px,0,0) scale('+(1.04+.03*m)+')'}
 function tick(){var m=Math.min(1,(performance.now()-t0)/dur);place(m);if(m<1)requestAnimationFrame(tick)}
 place(TD.reduce?1:0);addEventListener('resize',function(){place(t0||TD.reduce?1:0)});
 if(!TD.reduce)once(sec,.4,function(){t0=performance.now();tick()})
}
$('#zf')&&($('#zf').onsubmit=function(e){e.preventDefault()});
Promise.all([TD.load(B+'img/hero-brand.webp'),TD.load(B+'img/hero.webp'),TD.load(B+'img/interior.webp'),TD.load(B+'img/squeegee.webp').then(function(i){TD.sq=i},function(){}),TD.load(B+'img/water.webp').then(function(i){TD.water=i},function(){})]).then(function(im){
 if(!document.documentElement.classList.contains('nofx')){hero(im[0]);walk();compare(im[1]);finale(im[2]);loop()}
 else{var c=$('#wcopy');if(c){c.style.opacity=1;c.style.transform='none'}var fl=$('.finale');if(fl)fl.classList.add('on');var cm=$('#cmc');if(cm)cm.style.display='none'}
});
van();
(function(){var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.2,rootMargin:'0px 0px -8% 0px'});document.querySelectorAll('section.ownsec,.ownh').forEach(function(el){io.observe(el)});
 if(matchMedia('(pointer:fine)').matches&&!TD.reduce){document.querySelectorAll('.btn').forEach(function(b){b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();b.style.transform='translate('+((e.clientX-r.left-r.width/2)*.18).toFixed(1)+'px,'+((e.clientY-r.top-r.height/2)*.28).toFixed(1)+'px)'});b.addEventListener('pointerleave',function(){b.style.transform='';});b.style.transition='transform .25s ease,background .2s,color .2s'})}})();
})();
