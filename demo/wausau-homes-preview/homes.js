/* Opening question, photo expansion and scroll control for the home styles. The modern home keeps its own film (site.js). */
(function(){
'use strict';
var V=((document.currentScript||{}).src||'').split('?')[1]||'',P='/demo/wausau-homes-preview/',R=document.documentElement,$=function(s){return document.querySelector(s)};
var NAME={farm:'Modern Farmhouse',ranch:'Country Ranch',craft:'Craftsman',family:'Two-Story Family Home',chalet:'Hillside Chalet',modern:'Modern'};
var TOP={farm:158,ranch:256,craft:120,family:112,chalet:170};
var W=1672,H=941,TOTAL=13,GROW=1080,GONE=760,LAP=.76,prev=0,last2=0,slow=16,flat=R.classList.contains('flat');
var cl=function(x){return x<0?0:x>1?1:x},sg=function(t,a,b){return cl((t-a)/(b-a))},ez=function(p){return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2},lp=function(a,b,p){return a+(b-a)*p},ez2=function(p){return p*p*(3-2*p)};
var pk=$('#picker'),hs=$('#hstage'),pin=$('#hpin'),stack=$('#hstack'),lot=$('#hlot'),done=$('#hdone'),cvs=$('#hcv'),step=$('#hstep'),load=$('#hload'),flt=$('#pickFloat'),sel=$('#styleSel'),bar=$('#hbar');
var cps=[].map.call(document.querySelectorAll('.hcp'),function(e){return{e:e,r:e.getAttribute('data-r').split(',').map(Number)}});
var film=null,home=null,run=0,cur=0,intro=-1,unit=400,L={s:1,x:0,y:0},door=[836,600],last=-1,busy=false;
var STEPS=[[.35,'Survey the land','Stakes mark exactly where the home will sit.'],[1.1,'Draw the plan','Walls and rooms are laid out on the ground.'],[2.15,'Raise the outline','Every wall, window and roofline is checked first.'],[3.4,'Set the foundation','Concrete fills the footprint of the home.'],[4.5,'Frame the structure','Studs, headers and rafters go up piece by piece.'],[7.45,'Close in the walls','Panels wrap the frame and the roof is decked.'],[8.5,'Add siding and stone','The outside finishes lock into place.'],[9.9,'Set windows and doors','Each one drops into the opening framed for it.'],[10.55,'Finish roof and trim','Roofing, trim and beams complete the home.'],[12.2,'Your finished home','Landscaping goes in and the home is ready.']];
/* ---------- chosen style, shared with the contact form ---------- */
function style(id){home=id;try{id?sessionStorage.setItem('whStyle',id):sessionStorage.removeItem('whStyle')}catch(e){}if(sel){sel.value=id||'';if(id){var t=$('#tabHc');if(t)t.click()}}
  [].forEach.call(document.querySelectorAll('.hn'),function(e){e.textContent=id==='modern'?'modern home':id==='craft'?'Craftsman home':(NAME[id]||'').toLowerCase()})}
/* ---------- where the photo sits on this screen ---------- */
function layout(){var vw=innerWidth,vh=pin.clientHeight||innerHeight,port=vw/vh<1.05,s,x,y;
  if(port){s=Math.max(vw/1590,0);x=(vw-W*s)/2;y=Math.max(122,vh*.42-H*s*.5);pin.style.setProperty('--ib',Math.round(y+H*s+10)+'px')}
  else{s=Math.max(vw/W,vh/H);x=(vw-W*s)/2;y=-(H*s-vh)*.42;y=Math.min(0,Math.max(y,vh-H*s,74-(TOP[home]||150)*s))}
  pin.classList.toggle('port',port);
  L={s:s,x:x,y:y};unit=vh*(vw<700?.42:.48);hs.style.height=flat?'auto':Math.round(TOTAL*unit+vh)+'px';return L}
/* the camera never moves: the finished home stays exactly where the photo has it, then the page simply scrolls on */
function place(){stack.style.transform='translate3d('+L.x.toFixed(2)+'px,'+L.y.toFixed(2)+'px,0) scale('+L.s.toFixed(5)+')'}
function render(t){last=t;if(film)film.draw(t);done.style.opacity=sg(t,HomeFilm.T.photo[0],HomeFilm.T.photo[1]).toFixed(3);
  var q=intro>=0;cps.forEach(function(c){var r=c.r,i=sg(t,r[0],r[1]),o=1-sg(t,r[2],r[3]),a=q?0:i*o;c.e.style.opacity=a.toFixed(3);c.e.style.visibility=a<.01?'hidden':'visible';c.e.style.transform='translateY('+((1-i)*18-(1-o)*12).toFixed(1)+'px)'});
  var k=-1;STEPS.forEach(function(s,i){if(t>=s[0])k=i});if(step._k!==k){step._k=k;if(k>=0){step.firstChild.textContent=STEPS[k][1];step.lastChild.textContent=STEPS[k][2]}}
  step.classList.toggle('on',!q&&k>=0&&t<12.6);bar.style.transform='scaleX('+(t/TOTAL).toFixed(4)+')'}
/* the menu shows which part of the build is on screen */
var links=[].slice.call(document.querySelectorAll('.links a[data-t]')),names=['Home','Design','Build','Interiors'];
function nav(){if(pageYOffset>hs.offsetTop+hs.offsetHeight-innerHeight*.6)return;var n=names[cur>=3.4?2:cur>=1.1?1:0];links.forEach(function(a){if(a.textContent.trim()===n&&!a.classList.contains('on')){[].forEach.call(document.querySelectorAll('.links a.on'),function(o){o.classList.remove('on')});a.classList.add('on')}})}
function tick(id){if(id!==run)return;requestAnimationFrame(function(){tick(id)});nav();
  var n=performance.now();if(film&&prev&&Math.abs(cur-last2)>.0008){var dt=n-prev;if(dt<250){slow=slow*.85+dt*.15;if(slow>27)film.lite=true}}prev=n;last2=cur;
  if(!film)return;var end=film.ok?TOTAL:3.3,y=(pageYOffset-hs.offsetTop)/unit,g=y<0?0:y>end?end:y,d=g-cur; /* the drawing can start while the pieces are still being cut */
  if(Math.abs(d)<.0008){if(cur!==g||last!==g){cur=g;render(g)}}else{cur+=d*.16;render(cur)}}
/* ---------- entering the photograph ----------
   One scene is used from the first frame to the last: a copy of the stage (empty land, finished house, sky and lawn beyond the photo) is laid exactly over
   the photo that was picked, seen through a window the size of its tile. Window and scene grow together, and the house dissolves as they arrive. */
function enter(btn,stage,to,port,landed,gone){var im=btn.querySelector('img'),r=btn.getBoundingClientRect(),q=im.getBoundingClientRect(),nw=stage.offsetWidth||parseFloat(getComputedStyle(stage).width),nh=stage.offsetHeight||parseFloat(getComputedStyle(stage).height),vw=innerWidth,vh=innerHeight;
  var s0=Math.max(q.width/nw,q.height/nh),pos=getComputedStyle(im).objectPosition.split(' ').map(parseFloat),x0=q.left+(q.width-nw*s0)*(isNaN(pos[0])?.5:pos[0]/100),y0=q.top+(q.height-nh*s0)*(isNaN(pos[1])?.5:pos[1]/100);
  var f=document.createElement('div'),c=stage.cloneNode(true);f.className='fly'+(port?' port':'');f.setAttribute('aria-hidden','true');c.removeAttribute('id');[].forEach.call(c.querySelectorAll('canvas'),function(e){e.remove()});[].forEach.call(c.querySelectorAll('[id]'),function(e){e.removeAttribute('id')});
  var house=c.querySelector('.hhouse'),tall=c.querySelector('.tall'),imgs=[].slice.call(c.querySelectorAll('img')).filter(function(i){return i.getAttribute('src')&&(port||!i.classList.contains('tall'))});imgs.forEach(function(i){i.decoding='sync';i.loading='eager'});house.style.display='block';house.style.opacity=1;if(tall)tall.style.opacity=0;f.appendChild(c);
  function set(p){var a=Math.max(0,lp(r.left,0,p)),b=Math.max(0,lp(r.top,0,p)),d=Math.max(0,lp(vw-r.right,0,p)),e=Math.max(0,lp(vh-r.bottom,0,p));
    f.style.clipPath=f.style.webkitClipPath='inset('+b.toFixed(2)+'px '+d.toFixed(2)+'px '+e.toFixed(2)+'px '+a.toFixed(2)+'px)';
    c.style.transform='translate3d('+lp(x0,to.x,p).toFixed(2)+'px,'+lp(y0,to.y,p).toFixed(2)+'px,0) scale('+lp(s0,to.s,p).toFixed(5)+')';if(tall&&port)tall.style.opacity=ez2(sg(p,.02,.4))}
  set(0);var wait=Promise.race([Promise.all(imgs.map(ready)),new Promise(function(k){setTimeout(k,900)})]);
  wait.then(function(){document.body.appendChild(f);if(flat){set(1);landed();gone(f);return}
    requestAnimationFrame(function(){pk.classList.add('enter');var t0=0,on=false;
      (function go(n){if(!t0)t0=n;var t=n-t0,p=cl(t/GROW),u=cl((t-GROW*LAP)/GONE);set(glideIn(p));house.style.opacity=(1-ez2(u)).toFixed(4);if(p>=1&&!on){on=true;landed()}if(u<1)requestAnimationFrame(go);else gone(f)})(performance.now())})})}
/* slow to leave, quick through the middle, long soft arrival, no overshoot */
function glideIn(p){return p<.38?.5*Math.pow(p/.38,2.4):1-.5*Math.pow((1-p)/.62,2.9)}
function ready(i){return i.decode?i.decode().catch(function(){}):new Promise(function(k){i.complete?k():(i.onload=i.onerror=k)})}
function mode(m){R.classList.remove('picking','home','skipped','film-modern');if(m)R.classList.add(m)}
function drop(f,ms){requestAnimationFrame(function(){requestAnimationFrame(function(){f.style.transition='opacity '+ms+'ms ease';f.style.opacity=0;setTimeout(function(){f.remove()},ms+60)})})}
function closePicker(){pk.hidden=true;pk.classList.remove('out','enter')}
/* ---------- building materials, shared by every home and only loaded once ---------- */
var mats=null;function materials(){if(!mats){mats=Promise.all(['wood','detail'].map(function(k){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok([k,i])};i.onerror=no;i.src=P+'img/mat_'+k+'.webp?'+V})})).then(function(a){var m={};a.forEach(function(x){m[x[0]]=x[1]});return m});mats.catch(function(){mats=null})}return mats}
/* the rendered stages of one home: s = picture, m = which piece owns which pixel */
var kept={};function stages(id){if(kept.id===id)return kept.p;kept={id:id,p:Promise.all(['s1','s2','s3','s4','m1','m2','m3','m4'].map(function(k){return new Promise(function(ok,no){var i=new Image();i.onload=function(){(i.decode?i.decode().catch(function(){}):Promise.resolve()).then(function(){ok([k,i])})};i.onerror=no;i.src=P+'img/'+id+'_'+k+(k[0]==='s'?'.webp?':'.png?')+V})})).then(function(a){var m={};a.forEach(function(x){m[x[0]]=x[1]});return m})};kept.p.catch(function(){kept={}});return kept.p}
/* ---------- have things ready before they are needed ---------- */
var early={};function pre(u){if(!early[u]){early[u]=new Image();early[u].src=u}}
function lotOf(id){return id==='modern'?'/demo/home-design-construction/img/m_lot.webp':P+'img/'+id+'_lot.webp?'+V}
function warm(id){pre(lotOf(id));if(upright())pre(P+'img/'+id+'_tall.webp');if(id!=='modern'&&!flat){stages(id).catch(function(){});materials().catch(function(){})}}
function upright(){return innerWidth/innerHeight<1.05}
addEventListener('load',function(){if(navigator.connection&&navigator.connection.saveData)return;(window.requestIdleCallback||function(f){setTimeout(f,700)})(function(){Object.keys(NAME).forEach(function(k){pre(lotOf(k));if(upright())pre(P+'img/'+k+'_tall.webp')})})});
/* ---------- choose ---------- */
function choose(id,btn){if(busy)return;busy=true;style(id);stop();var my=++run;flt.hidden=true;intro=1;try{flat?sessionStorage.setItem('whStill',id):sessionStorage.removeItem('whStill')}catch(e){}
  if(id==='modern'){hs.hidden=true;R.classList.add('film-modern');scrollTo(0,0);dispatchEvent(new Event('resize'));
    requestAnimationFrame(function(){requestAnimationFrame(function(){var st=$('#stack'),b=st.getBoundingClientRect(),to=b.width?{s:b.width/1600,x:b.left,y:b.top}:{s:Math.max(innerWidth/1600,innerHeight/1066),x:0,y:0};
      enter(btn,st,to,$('#pin').classList.contains('port'),function(){},function(f){mode('film-modern');closePicker();scrollTo(0,0);flat?f.remove():drop(f,420);busy=false;intro=-1;dispatchEvent(new Event('scroll'));var h=$('#top');h&&h.setAttribute('tabindex','-1')})})});return}
  hs.hidden=false;R.classList.add('home');layout();var src=P+'img/'+id+'_done.webp';if(done.getAttribute('src')!==src)done.src=src;done.alt='Finished '+NAME[id]+' concept home';lot.src=lotOf(id);$('#htall').src=P+'img/'+id+'_tall.webp';
  cvs.style.display='';cvs.width=cvs.height=1;done.style.opacity=flat?1:0;cur=0;cps.forEach(function(c){c.e.style.opacity=0;c.e.classList.remove('fin')});step.classList.remove('on');place();
  var data=flat?null:fetch(P+'data/'+id+'.json?'+V).then(function(r){return r.json()});if(data)data.catch(function(){});var mt=flat?null:materials(),sg_=flat?null:stages(id);if(mt)mt.catch(function(){});if(sg_)sg_.catch(function(){});
  enter(btn,stack,L,pin.classList.contains('port'),function(){},function(f){mode('home');closePicker();scrollTo(0,0);layout();place();setTimeout(nav,60);busy=false;
    if(flat||my!==run){f.remove();fin();intro=-1;return}
    render(0);drop(f,380);
    var tm=setTimeout(function(){load.classList.add('on')},2600),bad=function(){clearTimeout(tm);load.classList.remove('on');intro=-1;if(my===run)still()};
    Promise.all([data,ready(lot),ready(done),mt,sg_]).then(function(v){if(my!==run){clearTimeout(tm);return}var D=v[0],M=Object.assign({},v[3],v[4]);
      var touch=matchMedia('(pointer:coarse)').matches,small=(navigator.deviceMemory||8)<=4,res=Math.min(small?.85:touch?1:1.25,Math.max(.5,L.s*Math.min(devicePixelRatio||1,innerWidth<700?2.3:3)));
      setTimeout(function(){if(my!==run)return;try{var F=new HomeFilm(cvs,D,done,res,lot,M);film=F;prev=0;slow=16;tick(my);
        F.prepare(function(){clearTimeout(tm);load.classList.remove('on');if(my!==run){F.free();return}F.ok=true;intro=-1;last=-1},bad)}catch(e){bad()}},430)}).catch(bad)})}
function fin(){cps.forEach(function(c){c.e.classList.toggle('fin',c.r[0]===12.45)});if(!flat)cps[cps.length-1].e.style.cssText='opacity:1;visibility:visible'}
/* if a device cannot run the build, it still gets the finished home and the rest of the site */
function still(){if(film){film.free();film=null}cvs.style.display='none';hs.style.height=pin.clientHeight+'px';done.style.opacity=1;fin()}
function stop(){run++;intro=-1;last=-1;if(film){film.free();film=null}load.classList.remove('on')}
function picker(){stop();busy=false;pk.hidden=false;pk.classList.add('out');flt.hidden=true;pk.offsetWidth;pk.classList.remove('out');pk.scrollTop=0;if(window.WHacc)WHacc.relay();setTimeout(function(){mode('picking');hs.hidden=true;scrollTo(0,0);var b=pk.querySelector('[data-home="'+(home||'farm')+'"]');b&&b.focus({preventScroll:true})},flat?0:500)}
function skip(){stop();style(null);mode('skipped');hs.hidden=true;pk.classList.add('out');scrollTo(0,0);flt.hidden=false;setTimeout(closePicker,500)}
/* ---------- the photo accordion ----------
   Every panel is a window onto a photo that is always the size of the open panel, so opening one uncovers more of the house and never stretches it.
   Point at a home and it opens. On a touch screen the first tap opens it and the second one picks it. All six stay on screen and easy to recognise. */
(function(){
  var box=$('.pkg'),T=[].slice.call(box.querySelectorAll('.pt')),G=3,on=-1,S=T.map(function(){return{x:0,y:0,w:0,h:0,vx:0,vy:0,vw:0,vh:0}}),goal=[],raf=0,tp=0,touch=false,first=true,mw=0,mh=0;
  function up(){return innerWidth/innerHeight<1.1}
  function plan(a){var W=box.clientWidth,H=box.clientHeight,g=[],i,j;if(up()){
      var k=a<0?0:a,big=Math.max(H*.34,Math.min(H*.5,W*.80)),th=(H-G*5-big)/5,y=0;for(i=0;i<6;i++){var h=i===k?big:th;g.push({x:0,y:y,w:W,h:h});y+=h+G}mw=W;mh=big;return g}
    var row=a<0?-1:a<3?0:1,F=1.62,hb=(H-G)*.575,hs_=H-G-hb;y=0;
    for(j=0;j<2;j++){var rh=row<0?(H-G)/2:j===row?hb:hs_,base=j?[1,1.06,1.06]:[1.12,1,.94],sum=0,x=0;base=base.map(function(b,n){var f=a===j*3+n?b*F:b;sum+=f;return f});
      for(i=0;i<3;i++){var w=(W-2*G)*base[i]/sum;g.push({x:x,y:y,w:w,h:rh});x+=w+G}y+=rh+G}
    mw=(W-2*G)*1.12*F/(1.12*F+1.94)+2;mh=hb;return g}
  function put(){T.forEach(function(e,i){var q=S[i];e.style.left=q.x.toFixed(2)+'px';e.style.top=q.y.toFixed(2)+'px';e.style.width=q.w.toFixed(2)+'px';e.style.height=q.h.toFixed(2)+'px'})}
  function step(n){raf=0;var dt=Math.min(.034,(n-tp)/1000||.016),mv=false,K=120,C=21;tp=n;for(var z=0;z<2;z++)S.forEach(function(q,i){['x','y','w','h'].forEach(function(k){var v='v'+k,d=goal[i][k]-q[k];q[v]+=(d*K-q[v]*C)*dt/2;q[k]+=q[v]*dt/2;if(Math.abs(d)>.08||Math.abs(q[v])>.6)mv=true})});
    if(!mv)S.forEach(function(q,i){['x','y','w','h'].forEach(function(k){q[k]=goal[i][k];q['v'+k]=0})});put();if(mv)raf=requestAnimationFrame(step)}
  function open(a,now){on=a;goal=plan(a);box.style.setProperty('--mw',Math.ceil(mw)+'px');box.style.setProperty('--mh',Math.ceil(mh)+'px');box.classList.toggle('some',a>=0);T.forEach(function(e,i){e.classList.toggle('on',i===(a<0&&up()?0:a))});
    if(now||flat||first){first=false;S.forEach(function(q,i){for(var k in goal[i]){q[k]=goal[i][k];q['v'+k]=0}});put()}else if(!raf){tp=performance.now();raf=requestAnimationFrame(step)}}
  function settle(){if(raf){cancelAnimationFrame(raf);raf=0}put()}
  box.classList.add('acc');
  T.forEach(function(b,i){var id=b.getAttribute('data-home');['pointerenter','pointerdown','focus'].forEach(function(e){b.addEventListener(e,function(){warm(id)},{passive:true})});
    b.addEventListener('pointerdown',function(e){touch=e.pointerType!=='mouse'},{passive:true});
    b.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'&&!busy)open(i)});
    b.addEventListener('focus',function(){if(b.matches(':focus-visible')&&!touch&&!busy)open(i)});
    b.addEventListener('click',function(e){if(busy)return;var o=on<0&&up()?0:on;if(touch&&e.detail>0&&o!==i){open(i);return}settle();choose(id,b)})});
  box.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'&&!busy&&!box.contains(document.activeElement===document.body?null:document.activeElement))open(-1);else if(e.pointerType==='mouse'&&!busy)open(-1)});
  addEventListener('resize',function(){if(!pk.hidden&&!busy)open(on,true)});
  window.WHacc={open:open,relay:function(){open(on,true)}};open(-1,true);requestAnimationFrame(function(){requestAnimationFrame(function(){box.classList.add('rdy')})});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(!busy&&!pk.hidden)open(on,true)});
})();
$('#pkSkip').addEventListener('click',skip);$('#again').addEventListener('click',picker);flt.addEventListener('click',picker);
if(sel)sel.addEventListener('change',function(){home=sel.value||null;try{home?sessionStorage.setItem('whStyle',home):sessionStorage.removeItem('whStyle')}catch(e){}});
/* the modern film gets the same way back */
(function(){var p=$('#pin');if(!p)return;var b=document.createElement('button');b.type='button';b.className='again';b.textContent='Try another style';b.addEventListener('click',picker);p.appendChild(b)})();
/* ---------- menu links point at the chosen film ---------- */
var MAP={'0':0,'1.5':1.35,'5.3':3.6,'13.55':12.9};
function glide(y){if(flat){scrollTo(0,y);return}var y0=pageYOffset,t0=performance.now(),ms=1100;(function g(){var p=cl((performance.now()-t0)/ms);scrollTo(0,y0+(y-y0)*ez(p));if(p<1)requestAnimationFrame(g)})()}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;var t=a.getAttribute('data-t');
  if(t===null){if(!a.hasAttribute('data-s'))e.preventDefault();return}
  if(R.classList.contains('film-modern'))return;e.preventDefault();e.stopImmediatePropagation();
  var d=$('#drawer');if(d&&!d.hidden){d.hidden=true;var m=$('#menuBtn');m.setAttribute('aria-expanded','false');m.textContent='Menu';document.body.style.overflow=''}
  if(R.classList.contains('home')&&+t>=13&&window.WALK){glide(WALK.go(0));return}
  if(R.classList.contains('home')&&film&&film.ok)glide(hs.offsetTop+(MAP[t]||0)*unit);else picker()},true);
var rw=innerWidth,rh=innerHeight;addEventListener('resize',function(){if(hs.hidden)return;if(innerWidth===rw&&Math.abs(innerHeight-rh)<120)return;rw=innerWidth;rh=innerHeight;var f=hs.offsetHeight?cur:0;layout();if(film){scrollTo(0,hs.offsetTop+f*unit);render(cur)}else place()});
/* after "Play" on a device with animations off, carry on with the home they had picked */
try{var w=sessionStorage.getItem('whStill');if(w&&!flat){sessionStorage.removeItem('whStill');var b=pk.querySelector('[data-home="'+w+'"]');b&&addEventListener('load',function(){setTimeout(function(){choose(w,b)},200)})}}catch(e){}
window.WH={choose:choose,get home(){return home},picker:picker,skip:skip,get t(){return cur},get film(){return film},get intro(){return intro>=0},get film0(){return film&&film.ok},total:TOTAL,go:function(t){scrollTo(0,hs.offsetTop+t*unit)}};
})();
