(function(){
var B='/demo/tds-elite-window-cleaning/',$=function(s){return document.querySelector(s)},C=TD.clamp,SS=TD.ss;
var portrait=function(){return innerWidth<innerHeight||innerWidth<700};
function rnd(n){var s=Math.sin(n*12.9898)*43758.5453;return s-Math.floor(s)}
function prog(el){var r=el.getBoundingClientRect(),t=r.height-innerHeight;return t<=0?1:C(-r.top/t,0,1)}
var jobs=[],raf=0;
/* one clock for everything that moves. A section draws only while it is on screen and has something to change, then the clock stops */
function reg(j){jobs.push(j);j.vis=!window.IntersectionObserver;j.dirty=true;if(window.IntersectionObserver)new IntersectionObserver(function(e){j.vis=e[e.length-1].isIntersecting;if(j.vis){j.dirty=true;kick()}},{rootMargin:'12% 0px'}).observe(j.el);kick()}
function kick(){if(!raf)raf=requestAnimationFrame(loop)}
function loop(now){raf=0;var more=false;jobs.forEach(function(j){if(!j.vis)return;if(j.dirty||(j.anim&&j.anim())){j.dirty=false;j.draw(now)}if(j.dirty||(j.anim&&j.anim()))more=true});if(more)kick()}
addEventListener('scroll',function(){jobs.forEach(function(j){if(j.vis&&j.onscroll)j.dirty=true});kick()},{passive:true});
var lastW=0,lastH=0,rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(Math.abs(innerWidth-lastW)>2||Math.abs(innerHeight-lastH)>140){lastW=innerWidth;lastH=innerHeight;jobs.forEach(function(j){j.build&&j.build();j.dirty=true});kick()}},160)});
lastW=innerWidth;lastH=innerHeight;
if(!document.createElement('canvas').getContext){document.documentElement.classList.add('nofx')}

/* ---------- WALK: around one house, three windows (js/walk.js) ---------- */
function walk(){
 var wrap=$('#residential'),stage=wrap.querySelector('.stage'),cv=$('#w3'),cp=$('#wcopy'),cn=$('#wcnt'),rn=$('#rn'),cur=-1,vel=0,tgt=0,last=0,api=TD.Walk(wrap,cv),set={},pinned=null,top=0,span=1,job,
  COARSE=matchMedia('(pointer:coarse)').matches,K=155/TD.walkLen,STIFF;                               /* how closely the camera follows the scroll */
 api.kick=function(){job.dirty=true;kick()};
 function css(el,k,v){var id=k+(el.id||'w');if(set[id]!==v){set[id]=v;el.style[k]=v}}
 var io='IntersectionObserver' in window?new IntersectionObserver(function(e){if(e[0].isIntersecting){api.want=true;api.load();io.disconnect()}},{rootMargin:'220% 0px'}):null;if(io)io.observe(wrap);else{api.want=true;api.load()}
 function draw(now){
  var r=wrap.getBoundingClientRect(),h=stage.clientHeight,dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;tgt=C(-r.top/Math.max(1,r.height-h),0,1);
  /* at a window the blade stays closer to the hand than the camera does on the way there. About a tenth of a second of smoothing: enough to take the steps out of a mouse wheel */
  STIFF=api.atWindow?(COARSE?26:20):(COARSE?17:12.5);
  /* critically damped spring: same feel at 60, 90 or 120 Hz, no overshoot, no jump in speed */
  if(cur<0||Math.abs(tgt-cur)>.6){cur=tgt;vel=0}else{var x=cur-tgt,q=(vel+STIFF*x)*dt,e=Math.exp(-STIFF*dt);vel=(vel-STIFF*q)*e;cur=tgt+(x+q)*e;if(Math.abs(cur-tgt)<.00008&&Math.abs(vel)<.0008){cur=tgt;vel=0}}
  var pin=r.top<=-.07*h&&r.bottom>=h*.4;if(pin!==pinned){pinned=pin;wrap.classList.toggle('pinned',pin);document.documentElement.classList.toggle('walking',pin)}
  api.dirty=false;api.draw(cur);if(api.ready!==set.live){set.live=api.ready;wrap.classList.toggle('live',api.ready)}
  if(set.n!==api.done){set.n=api.done;rn.textContent=api.done}
  var o=1-SS(.045*K,.105*K,cur);css(cp,'opacity',o.toFixed(3));css(cp,'visibility',o<=0?'hidden':'visible');css(cp,'transform','translate3d(0,'+(-24*SS(.045*K,.105*K,cur)).toFixed(1)+'px,0)');css(cn,'opacity',(SS(.11*K,.15*K,cur)*(1-SS(1-.05*K,1-.01*K,cur))).toFixed(3))}
 job={el:wrap,onscroll:true,build:function(){api.build()},draw:draw,anim:function(){return cur!==tgt||vel!==0||api.dirty}};reg(job)
}
/* ---------- shared: play once when a section scrolls into view ---------- */
function once(el,th,fn){th=Math.min(th,.8*innerHeight/Math.max(1,el.offsetHeight));if(!('IntersectionObserver' in window)){fn();return}var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){io.disconnect();fn()}})},{threshold:th});io.observe(el)}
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
 build();var job={el:sec,build:build,draw:function(){draw()},anim:function(){return t0>0&&q<1}};reg(job);
 once(sec,.45,function(){t0=performance.now();sec.classList.add('on');job.dirty=true;kick()})
}
/* ---------- VAN: one filmed shot of the van driving up to the house (tools/tds/van.py). Plays once, then rests on its last frame ---------- */
function van(){
 var sec=$('#van'),v=$('#vvid'),im=$('#vbg'),k=innerWidth/innerHeight<.95?'t':'w',B2=B+'img/van/',Q='?v=1',seen=false,done=false;
 if(TD.reduce||!v||!v.play||!('IntersectionObserver' in window))return;            /* the parked van stays as a picture */
 function parked(){if(done)return;done=true;sec.classList.remove('drive')}
 /* a phone in low power mode will not play video, but it does play an animated picture of the same drive */
 var alt=false;function stand(){if(done||alt)return;alt=true;fetch(B2+k+'-drive.webp'+Q).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){var i=new Image(),u=URL.createObjectURL(b);i.className='vanim';i.alt='';i.onload=function(){v.parentNode.insertBefore(i,v.nextSibling);setTimeout(function(){parked();i.remove();URL.revokeObjectURL(u)},(k==='w'?3967:3100)+700)};i.onerror=parked;i.src=u}).catch(parked)}
 function go(){if(alt)return;var p=v.play();if(p&&p.catch)p.catch(function(e){if(!document.hidden)stand()})}
 sec.classList.add('drive');v.poster=B2+k+'-start.webp'+Q;v.src=B2+k+'.mp4'+Q;v.muted=true;v.addEventListener('error',function(){if(seen)stand()});
 var near=new IntersectionObserver(function(e){if(e[0].isIntersecting){near.disconnect();v.preload='auto';v.load()}},{rootMargin:'120% 0px'});near.observe(sec);
 once(sec,.6,function(){seen=true;go();setTimeout(function(){if(v.currentTime===0&&!done)stand()},4000)});
 document.addEventListener('visibilitychange',function(){if(!document.hidden&&seen&&!done&&!v.ended&&v.paused)go()});
}
$('#zf')&&($('#zf').onsubmit=function(e){e.preventDefault()});
Promise.all([TD.load(B+'img/interior.webp'),TD.load(B+'img/water.webp').then(function(i){TD.water=i},function(){})]).catch(function(){return null}).then(function(im){
 if(im&&!document.documentElement.classList.contains('nofx')){finale(im[0])}
 else{var c=$('#wcopy');if(c){c.style.opacity=1;c.style.transform='none'}var fl=$('.finale');if(fl)fl.classList.add('on');}
});
if(!document.documentElement.classList.contains('nofx'))walk();
van();
(function(){var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.2,rootMargin:'0px 0px -8% 0px'});document.querySelectorAll('section.ownsec,.ownh').forEach(function(el){io.observe(el)});
 if(matchMedia('(pointer:fine)').matches&&!TD.reduce){document.querySelectorAll('.btn').forEach(function(b){b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();b.style.transform='translate('+((e.clientX-r.left-r.width/2)*.18).toFixed(1)+'px,'+((e.clientY-r.top-r.height/2)*.28).toFixed(1)+'px)'});b.addEventListener('pointerleave',function(){b.style.transform='';});b.style.transition='transform .25s ease,background .2s,color .2s'})}})();
})();
