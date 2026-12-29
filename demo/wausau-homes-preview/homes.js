/* Opening question, photo expansion and scroll control for the home styles. The modern home keeps its own film (site.js). */
(function(){
'use strict';
var V=((document.currentScript||{}).src||'').split('?')[1]||'',P='/demo/wausau-homes-preview/',R=document.documentElement,$=function(s){return document.querySelector(s)};
var NAME={farm:'Modern Farmhouse',ranch:'Country Ranch',craft:'Craftsman',family:'Two-Story Family Home',chalet:'Hillside Chalet',modern:'Modern'};
var TOP={farm:158,ranch:256,craft:120,family:112,chalet:170};
var W=1672,H=941,TOTAL=14.8,HOLD=450,FADE=1050,prev=0,last2=0,slow=16,flat=R.classList.contains('flat');
var cl=function(x){return x<0?0:x>1?1:x},sg=function(t,a,b){return cl((t-a)/(b-a))},ez=function(p){return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2},lp=function(a,b,p){return a+(b-a)*p},ez2=function(p){return p*p*(3-2*p)};
var pk=$('#picker'),hs=$('#hstage'),pin=$('#hpin'),stack=$('#hstack'),lot=$('#hlot'),done=$('#hdone'),cvs=$('#hcv'),step=$('#hstep'),load=$('#hload'),flt=$('#pickFloat'),sel=$('#styleSel'),bar=$('#hbar');
var cps=[].map.call(document.querySelectorAll('.hcp'),function(e){return{e:e,r:e.getAttribute('data-r').split(',').map(Number)}});
var film=null,home=null,run=0,cur=0,intro=-1,unit=400,L={s:1,x:0,y:0},door=[836,600],last=-1,busy=false;
var STEPS=[[.35,'Survey the land','Stakes mark exactly where the home will sit.'],[1.1,'Draw the plan','Walls and rooms are laid out on the ground.'],[2.15,'Raise the outline','Every wall, window and roofline is checked first.'],[3.4,'Set the foundation','Concrete fills the footprint of the home.'],[4.5,'Frame the structure','Studs, headers and rafters go up piece by piece.'],[7.45,'Close in the walls','Panels wrap the frame and the roof is decked.'],[8.5,'Add siding and stone','The outside finishes lock into place.'],[9.9,'Set windows and doors','Each one drops into the opening framed for it.'],[10.55,'Finish roof and trim','Roofing, trim and beams complete the home.'],[12.2,'Your finished home','Landscaping goes in and the home is ready.'],[13.2,'Walk to the door','']];
/* ---------- chosen style, shared with the contact form ---------- */
function style(id){home=id;try{id?sessionStorage.setItem('whStyle',id):sessionStorage.removeItem('whStyle')}catch(e){}if(sel){sel.value=id||'';if(id){var t=$('#tabHc');if(t)t.click()}}
  [].forEach.call(document.querySelectorAll('.hn'),function(e){e.textContent=(NAME[id]||'').toLowerCase().replace('two-story','two-story')})}
/* ---------- where the photo sits on this screen ---------- */
function layout(){var vw=innerWidth,vh=pin.clientHeight||innerHeight,port=vw/vh<1.05,s,x,y;
  if(port){s=Math.max(vw/1590,0);x=(vw-W*s)/2;y=Math.max(122,vh*.42-H*s*.5);pin.style.setProperty('--ib',Math.round(y+H*s+10)+'px')}
  else{s=Math.max(vw/W,vh/H);x=(vw-W*s)/2;y=-(H*s-vh)*.42;y=Math.min(0,Math.max(y,vh-H*s,74-(TOP[home]||150)*s))}
  pin.classList.toggle('port',port);
  L={s:s,x:x,y:y};unit=vh*(vw<700?.42:.48);hs.style.height=flat?'auto':Math.round(TOTAL*unit+vh)+'px';return L}
function place(t){var p=ez(sg(t,13.2,14.7)),k=1+1.15*p,cx=door[0],cy=door[1]-20,vw=innerWidth,vh=pin.clientHeight,s=L.s*k;
  var ax=L.x+cx*L.s,ay=L.y+cy*L.s,tx=lp(ax,vw/2,p),ty=lp(ay,vh*.46,p);
  stack.style.transform='translate3d('+(tx-cx*s).toFixed(2)+'px,'+(ty-cy*s).toFixed(2)+'px,0) scale('+s.toFixed(5)+')'}
function render(t){last=t;if(film)film.draw(t);done.style.opacity=sg(t,HomeFilm.T.photo[0],HomeFilm.T.photo[1]).toFixed(3);place(t);
  var q=intro>=0;cps.forEach(function(c){var r=c.r,i=sg(t,r[0],r[1]),o=1-sg(t,r[2],r[3]),a=q?0:i*o;c.e.style.opacity=a.toFixed(3);c.e.style.visibility=a<.01?'hidden':'visible';c.e.style.transform='translateY('+((1-i)*18-(1-o)*12).toFixed(1)+'px)'});
  var k=-1;STEPS.forEach(function(s,i){if(t>=s[0])k=i});if(step._k!==k){step._k=k;if(k>=0){step.firstChild.textContent=STEPS[k][1];step.lastChild.textContent=STEPS[k][2]}}
  step.classList.toggle('on',!q&&k>=0&&t<14.4);bar.style.transform='scaleX('+(t/TOTAL).toFixed(4)+')'}
/* the menu shows which part of the build is on screen */
var links=[].slice.call(document.querySelectorAll('.links a[data-t]')),names=['Home','Design','Build','Interiors'];
function nav(){if(pageYOffset>hs.offsetTop+hs.offsetHeight-innerHeight*.6)return;var n=names[cur>=13.2?3:cur>=3.4?2:cur>=1.1?1:0];links.forEach(function(a){if(a.textContent.trim()===n&&!a.classList.contains('on')){[].forEach.call(document.querySelectorAll('.links a.on'),function(o){o.classList.remove('on')});a.classList.add('on')}})}
function tick(id){if(id!==run)return;requestAnimationFrame(function(){tick(id)});nav();
  if(intro>=0){var u=(performance.now()-intro)/FADE;if(u>=1){intro=-1;cur=0;render(0)}else if(u>=0)done.style.opacity=(1-ez2(u)).toFixed(4);return}
  var n=performance.now();if(film&&prev&&Math.abs(cur-last2)>.0008){var dt=n-prev;if(dt<250){slow=slow*.85+dt*.15;if(slow>27)film.lite=true}}prev=n;last2=cur;
  if(!film)return;var y=(pageYOffset-hs.offsetTop)/unit,g=y<0?0:y>TOTAL?TOTAL:y,d=g-cur;
  if(Math.abs(d)<.0008){if(cur!==g||last!==g){cur=g;render(g)}}else{cur+=d*.16;render(cur)}}
/* ---------- tile photo grows into the full scene ---------- */
function expand(btn,to,then){var im=btn.querySelector('img'),r=btn.getBoundingClientRect(),ri=im.getBoundingClientRect(),nw=im.naturalWidth||W,nh=im.naturalHeight||H,vw=innerWidth,vh=innerHeight;
  var s0=Math.max(ri.width/nw,ri.height/nh),pos=getComputedStyle(im).objectPosition.split(' ').map(parseFloat),x0=ri.left+(ri.width-nw*s0)*(isNaN(pos[0])?.5:pos[0]/100),y0=ri.top+(ri.height-nh*s0)*(isNaN(pos[1])?.5:pos[1]/100);
  var f=document.createElement('div'),c=new Image();f.className='fly';c.src=im.currentSrc||im.src;c.alt='';f.appendChild(c);document.body.appendChild(f);
  function set(p){var l=lp(r.left,0,p),t=lp(r.top,0,p),w=lp(r.width,vw,p),h=lp(r.height,vh,p),s=lp(s0,to.s,p),x=lp(x0,to.x,p),y=lp(y0,to.y,p);
    f.style.cssText='left:'+l+'px;top:'+t+'px;width:'+w+'px;height:'+h+'px';c.style.width=nw+'px';c.style.height=nh+'px';c.style.transform='translate3d('+(x-l)+'px,'+(y-t)+'px,0) scale('+s+')'}
  set(0);pk.classList.add('out');if(flat){set(1);then(f);return}
  var t0=performance.now();(function go(){var p=cl((performance.now()-t0)/950);set(ez(p));p<1?requestAnimationFrame(go):then(f)})()}
function ready(i){return i.decode?i.decode().catch(function(){}):new Promise(function(k){i.complete?k():(i.onload=i.onerror=k)})}
function mode(m){R.classList.remove('picking','home','skipped','film-modern');if(m)R.classList.add(m)}
function drop(f,ms){f.style.transition='opacity '+ms+'ms';requestAnimationFrame(function(){f.style.opacity=0});setTimeout(function(){f.remove()},ms+60)}
function closePicker(){pk.hidden=true;pk.classList.remove('out')}
/* ---------- building materials, shared by every home and only loaded once ---------- */
var mats=null;function materials(){if(!mats){mats=Promise.all(['wood','detail'].map(function(k){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok([k,i])};i.onerror=no;i.src=P+'img/mat_'+k+'.webp?'+V})})).then(function(a){var m={};a.forEach(function(x){m[x[0]]=x[1]});return m});mats.catch(function(){mats=null})}return mats}
/* the rendered stages of one home: s = picture, m = which piece owns which pixel */
function stages(id){return Promise.all(['s1','s2','s3','s4','m1','m2','m3','m4'].map(function(k){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok([k,i])};i.onerror=no;i.src=P+'img/'+id+'_'+k+(k[0]==='s'?'.webp?':'.png?')+V})})).then(function(a){var m={};a.forEach(function(x){m[x[0]]=x[1]});return m})}
/* ---------- choose ---------- */
function choose(id,btn){if(busy)return;busy=true;style(id);stop();var my=++run;flt.hidden=true;try{flat?sessionStorage.setItem('whStill',id):sessionStorage.removeItem('whStill')}catch(e){}
  if(id==='modern'){mode('film-modern');hs.hidden=true;scrollTo(0,0);dispatchEvent(new Event('resize'));R.classList.add('picking');
    requestAnimationFrame(function(){requestAnimationFrame(function(){var st=$('#stack'),b=st?st.getBoundingClientRect():null,to=b&&b.width?{s:b.width/1600,x:b.left,y:b.top}:{s:innerWidth/1600,x:0,y:0};
      expand(btn,to,function(f){mode('film-modern');closePicker();scrollTo(0,0);f.classList.add('done');flat?f.remove():setTimeout(function(){drop(f,FADE)},HOLD);busy=false;dispatchEvent(new Event('scroll'));var h=$('#top');h&&h.setAttribute('tabindex','-1')})})});return}
  hs.hidden=false;R.classList.add('home');layout();var src=P+'img/'+id+'_done.webp';done.src=src;done.alt='Finished '+NAME[id]+' concept home';lot.src=P+'img/'+id+'_lot.webp?'+V;$('#hbg').src=lot.src;
  cvs.style.display='';cvs.width=cvs.height=1;done.style.opacity=1;cur=0;cps.forEach(function(c){c.e.style.opacity=0});step.classList.remove('on');place(0);
  var data=flat?null:fetch(P+'data/'+id+'.json?'+V).then(function(r){return r.json()});if(data)data.catch(function(){});var mt=flat?null:materials();if(mt)mt.catch(function(){});var seen=0;
  expand(btn,L,function(f){mode('home');closePicker();scrollTo(0,0);layout();place(0);setTimeout(nav,60);
    Promise.all([ready(done)]).then(function(){f.remove();busy=false;seen=performance.now();if(flat||my!==run){fin();return}
      var tm=setTimeout(function(){load.classList.add('on')},1500);
      Promise.all([data,ready(lot),mt,data.then(function(D){return D.cells?stages(id):{}})]).then(function(v){if(my!==run){clearTimeout(tm);return}var D=v[0],M=Object.assign({},v[2],v[3]);door=D.door;
        setTimeout(function(){if(my!==run)return;try{var touch=matchMedia('(pointer:coarse)').matches,small=(navigator.deviceMemory||8)<=4;var res=Math.min(small?.85:touch?1:1.25,Math.max(.5,L.s*Math.min(devicePixelRatio||1,innerWidth<700?2.3:3)));var F=new HomeFilm(cvs,D,done,res,lot,M);
          F.prepare(function(){clearTimeout(tm);load.classList.remove('on');if(my!==run){F.free();return}film=F;prev=0;slow=16;intro=Math.max(performance.now()+30,seen+HOLD);tick(my)},function(){clearTimeout(tm);load.classList.remove('on');if(my===run)still()})}catch(e){clearTimeout(tm);load.classList.remove('on');still()}},40)})
      .catch(function(){clearTimeout(tm);load.classList.remove('on');still()})})})}
function fin(){cps.forEach(function(c){c.e.classList.toggle('fin',c.r[0]===12.45)});if(!flat)cps[4].e.style.cssText='opacity:1;visibility:visible'}
/* if a device cannot run the build, it still gets the finished home and the rest of the site */
function still(){if(film){film.free();film=null}cvs.style.display='none';hs.style.height=pin.clientHeight+'px';done.style.opacity=1;fin()}
function stop(){run++;intro=-1;last=-1;if(film){film.free();film=null}load.classList.remove('on')}
function picker(){stop();busy=false;pk.hidden=false;pk.classList.add('out');flt.hidden=true;pk.offsetWidth;pk.classList.remove('out');pk.scrollTop=0;setTimeout(function(){mode('picking');hs.hidden=true;scrollTo(0,0);var b=pk.querySelector('[data-home="'+(home||'farm')+'"]');b&&b.focus({preventScroll:true})},flat?0:500)}
function skip(){stop();style(null);mode('skipped');hs.hidden=true;pk.classList.add('out');scrollTo(0,0);flt.hidden=false;setTimeout(closePicker,500)}
[].forEach.call(document.querySelectorAll('.pt'),function(b){b.addEventListener('click',function(){choose(b.getAttribute('data-home'),b)})});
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
  if(R.classList.contains('home')&&film)glide(hs.offsetTop+(MAP[t]||0)*unit);else picker()},true);
var rw=innerWidth,rh=innerHeight;addEventListener('resize',function(){if(hs.hidden)return;if(innerWidth===rw&&Math.abs(innerHeight-rh)<120)return;rw=innerWidth;rh=innerHeight;var f=hs.offsetHeight?cur:0;layout();if(film){scrollTo(0,hs.offsetTop+f*unit);render(cur)}else place(0)});
/* after "Play" on a device with animations off, carry on with the home they had picked */
try{var w=sessionStorage.getItem('whStill');if(w&&!flat){sessionStorage.removeItem('whStill');var b=pk.querySelector('[data-home="'+w+'"]');b&&addEventListener('load',function(){setTimeout(function(){choose(w,b)},200)})}}catch(e){}
window.WH={choose:choose,picker:picker,skip:skip,get t(){return cur},get film(){return film},get intro(){return intro>=0},total:TOTAL,go:function(t){scrollTo(0,hs.offsetTop+t*unit)}};
})();
