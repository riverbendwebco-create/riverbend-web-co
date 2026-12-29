(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduce){document.documentElement.classList.add('flat')}

/* ---------- small helpers ---------- */
var cl=function(x){return x<0?0:x>1?1:x};
var seg=function(t,a,b){return b===a?(t>=a?1:0):cl((t-a)/(b-a))};
var ez=function(p){return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2};
var lerp=function(a,b,p){return a+(b-a)*p};

/* ---------- menu ---------- */
var menuBtn=$('#menuBtn'),drawer=$('#drawer');
function setMenu(o){drawer.hidden=!o;menuBtn.setAttribute('aria-expanded',o?'true':'false');menuBtn.textContent=o?'Close':'Menu';document.body.style.overflow=o?'hidden':''}
menuBtn.addEventListener('click',function(){setMenu(drawer.hidden)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!drawer.hidden){setMenu(false);menuBtn.focus()}});

/* ---------- form (demo only) ---------- */
$('#form').addEventListener('submit',function(e){
  e.preventDefault();
  var f=e.target,n=$('#fnote');
  if(!f.name.value.trim()||!/^\S+@\S+\.\S+$/.test(f.email.value)){n.textContent='Add your name and a valid email so we can reply.';(f.name.value.trim()?f.email:f.name).focus();return}
  n.textContent='Thanks. This is a demo form, so nothing was sent. When the site goes live this request will go to the company.';
});

/* ---------- smooth jump ---------- */
var raf=window.requestAnimationFrame.bind(window),jumping=false;
function tweenTo(y,ms){
  if(reduce||ms===0){window.scrollTo(0,y);return}
  var y0=window.pageYOffset,d=y-y0,t0=null;jumping=true;
  function st(ts){if(t0===null)t0=ts;var p=cl((ts-t0)/ms);window.scrollTo(0,y0+d*ez(p));if(p<1)raf(st);else jumping=false}
  raf(st);
}
var stage=$('#stage'),unit=600,FULL=20.6,WHOLE=13,TOTAL=WHOLE; /* the film ends on the whole finished home; the walk inside is only added when someone asks for it */
function walk(on){if((TOTAL===FULL)===on)return;TOTAL=on?FULL:WHOLE;stage.classList.toggle('inside',on);stage.style.height=(TOTAL*unit+vh)+'px'}
var plateEl=document.querySelector('.plate'),hdrH=64;
function stageTop(){return stage.getBoundingClientRect().top+window.pageYOffset}
function yForT(t){return Math.round(stageTop()+t*unit)}
function jump(el,ms){
  if(+el.getAttribute('data-t')>WHOLE&&!reduce)walk(true);
  if(el.getAttribute('data-t')!==null&&!reduce){tweenTo(yForT(+el.getAttribute('data-t')),ms==null?1300:ms)}
  else{
    var id=el.getAttribute('data-s')||el.getAttribute('href').slice(1);var tg=document.getElementById(id)||document.getElementById('fb');
    if(tg)tweenTo(tg.getBoundingClientRect().top+window.pageYOffset,ms==null?1000:ms);
  }
}
$$('a[data-t],a[data-s]').forEach(function(a){a.addEventListener('click',function(e){
  e.preventDefault();if(!drawer.hidden)setMenu(false);jump(a);
  try{history.replaceState(null,'',a.getAttribute('href'))}catch(_){}
})});

/* ---------- reveal for contact background ---------- */
var nightImg=$('#nightImg'),fin=$('#contact');
function finalFx(){
  var r=fin.getBoundingClientRect(),vh=window.innerHeight;
  var p=cl((vh-r.top)/(vh+r.height));
  nightImg.style.transform='translateY('+((p-.5)*-60)+'px) scale('+(1.18-p*.14)+')';
}

if(reduce){
  window.addEventListener('scroll',finalFx,{passive:true});finalFx();
  return;
}

/* ---------- the film ---------- */
var pin=$('#pin');
var L={land:$('#Lland'),frame:$('#Lframe'),wrap:$('#Lwrap'),late:$('#Llate'),house:$('#Lhouse'),door:$('#Ldoor'),hall:$('#Lhall'),film:$('#Lfilm')};
var dc=$('#dc'),dctx=dc.getContext('2d');
var stack=$('#stack'),sc=$('#sc'),sctx=sc.getContext('2d'),film=$('#film'),col=$('#col'),veil=$('#veil');
if(window.innerWidth<700){sc.width=1200;sc.height=800}/* phones draw the flying pieces at a lighter size */
var SK=sc.width/1600;
var cps=$$('.cp').map(function(el){var r=el.getAttribute('data-r').split(',').map(Number);return{el:el,r:r,link:!!el.querySelector('a')}});
var steps=$$('#steps li'),stepAt=[6.0,7.9,8.5,9.1,9.6,10.0,10.3];
var rail=$$('#rail li'),railAt=[0,1.45,5.3,7.7,11.9,13.55,17.0];
var hint=$('#scrollHint'),barFill=$('#barFill'),vw=window.innerWidth,vh=window.innerHeight;

function sizeStage(){
  /* the pin is 100svh, so it stays put when a phone's address bar slides away; window.innerHeight does not */
  vw=window.innerWidth;vh=pin.clientHeight||window.innerHeight;
  unit=vh*(vw<700?.45:.48);
  hdrH=(plateEl&&plateEl.offsetHeight)||64;
  stage.style.height=(TOTAL*unit+vh)+'px';
  var dp=Math.min(window.devicePixelRatio||1,1.5);dc.width=Math.round(vw*dp);dc.height=Math.round(vh*dp);
}
sizeStage();
var rzW=window.innerWidth,rzH=pin.clientHeight;
window.addEventListener('resize',function(){
  /* phones fire resize while scrolling as the address bar hides; nothing changed for the film, so do not re-measure (that made it jump) */
  var w2=window.innerWidth,h2=pin.clientHeight;if(w2===rzW&&h2===rzH)return;rzW=w2;rzH=h2;
  sizeStage();pin.classList.toggle('port',vw/vh<1);target=read();lastT=-1;});
pin.classList.toggle('port',vw/vh<1);

function show(el,on){var d=on?'':'none';if(el.style.display!==d)el.style.display=d}
function feather(el,p){
  if(p>=1){el.style.webkitMaskImage=el.style.maskImage='none';return}
  var a=(p*112-12).toFixed(2),b=(p*112).toFixed(2);
  var g='linear-gradient(to top,#000 '+a+'%,transparent '+b+'%)';
  el.style.webkitMaskImage=el.style.maskImage=g;
}
function zoom(el,sc2,x){el.firstElementChild.style.transform='scale('+sc2.toFixed(4)+')'+(x?' translateX('+x.toFixed(2)+'%)':'')}


/* the whole journey as a lit list: current step bright and explained, finished steps dimmed, coming steps faint */
var JNY=[
 [.9,'Walk the land','We survey the lot, stake the corners and mark exactly where the home will sit.'],
 [2.0,'Draw the plan','Rooms, walls and measurements are laid out on the ground before anything is built.'],
 [3.2,'Model the home','The plan rises into a 3D model so every wall, window and roofline is checked first.'],
 [5.3,'Pour the foundation','The ground is graded, the trench is cut and a level concrete slab is poured.'],
 [7.0,'Frame the structure','Studs, plates, joists and rafters go up piece by piece to form the skeleton.'],
 [9.7,'Close in the walls','Sheathing wraps the frame so the house is sealed against weather.'],
 [10.5,'Add stone, wood and glass','Stone courses, oak siding, window frames and glass lock into place.'],
 [11.6,'Finish the roof and trim','Roof edges and trim go on, and the exterior is complete.'],
 [13.3,'Step inside','You reach the front door and walk into the finished home.'],
 [16.6,'Live in it','Every room is shaped around light, stone and wood.']
];
var jny=$('#jny'),jl=$('#jnyList'),jli=[],jcur=-2;
JNY.forEach(function(s,i){var li=document.createElement('li');
  li.innerHTML='<span class="hd"><span class="sn">'+(i+1)+'</span><span>'+s[1]+'</span></span><span class="ds">'+s[2]+'</span>';jl.appendChild(li);jli.push(li)});
function journey(t){
  var k=-1;for(var i=0;i<JNY.length;i++){if(t>=JNY[i][0])k=i}
  var vis=t>.85&&t<(TOTAL===FULL?TOTAL-.4:12.7);
  if(jny.classList.contains('on')!==vis)jny.classList.toggle('on',vis);
  if(k===jcur)return;jcur=k;
  jli.forEach(function(li,i){li.className=i===k?'on':(i<k?'done':'')});
}

var cur=0,target=0,lastT=-1;
function read(){var t=(window.pageYOffset-stageTop())/unit;return t<0?0:t>TOTAL?TOTAL:t}
var activeRail=-1;

function camera(t){
  /* one camera on one house: a slow push toward the site, a wide hold for the drawing and build,
     a gentle approach on the finished home. Zoom pivots on the house so nothing slides. */
  var port=vw/vh<1,s,ox,oy;
  if(port){s=vw/1400;ox=(vw-1600*s)/2;oy=vh*.14}
  else{
    /* keep the whole house in view on any screen: the roof clears the header and the base stays on screen.
       Wider screens scale to the height; the sides are filled by the mirrored lot (.xs). */
    var hb=hdrH,M=hb+18,cover=Math.max(vw/1600,vh/1066);
    s=Math.max((vh-(hb-6))/1066,Math.min(cover,(vh-M-8)/840));
    ox=(vw-1600*s)/2;
    oy=Math.min(hb-6,Math.max(vh-1066*s,M-60*s));
  }
  var k=1,cx=860,cy=790;
  var push=ez(seg(t,0,1.9));
  k=1+.16*push;
  var back=ez(seg(t,2.6,5.4));
  k=lerp(k,1,back);
  cx=lerp(860,800,back);cy=lerp(790,560,back);
  var ap=TOTAL===FULL?ez(seg(t,13,14)):0;
  k+=.07*ap;cy=lerp(cy,130,ap);
  var tx=ox+cx*s*(1-k),ty=oy+cy*s*(1-k);
  stack.style.transform='translate3d('+tx.toFixed(1)+'px,'+ty.toFixed(1)+'px,0) scale('+(s*k).toFixed(4)+')';
}

function render(t){
  if(TOTAL===FULL&&t<11)walk(false);
  camera(t);journey(t);
  if(t!==lastT){
    lastT=t;
    if(t>.8&&t<12.9){sctx.setTransform(SK,0,0,SK,0,0);HDC.draw(sctx,t)}
    else if(sc.dataset.on!=='0'){sctx.setTransform(1,0,0,1,0,0);sctx.clearRect(0,0,sc.width,sc.height);sc.dataset.on='0'}
    if(t>.8&&t<12.9)sc.dataset.on='1';
  }
  show(L.land,t<13.9);
  /* graded lot is dimmed slightly while drawing is on top of it */
  var fr=seg(t,8.7,9.5);
  L.frame.style.opacity=fr;show(L.frame,t>8.6);
  /* wrap and late photos are replaced by the flying pieces; the finished render takes over under them */
  show(L.wrap,false);show(L.late,false);
  var ph=ez(seg(t,12.0,12.6));
  L.house.style.opacity=ph;show(L.house,t>11.95);

  /* the front door: approach, swing open, walk through, arrive in the hall */
  var D0=5.05,D1=D0+1.5;
  var dop=ez(seg(t,13.3,13.95));
  L.door.style.opacity=dop;show(L.door,t>13.25&&t<16.5);
  if(t>13.25&&t<16.5&&window.DOORFX){
    var Se=DOORFX.endScale(vw,vh),pa=ez(seg(t,13.3,14.6)),pt2=ez(seg(t,14.7,16.35)),pd=ez(seg(t,14.35,15.45));
    var S=(.82+.5*pa)*Math.pow(Se/1.32,pt2);
    DOORFX.draw(dctx,dc.width,dc.height,{S:S,th:pd*1.72,hs:lerp(.96,1,pt2),hand:seg(t,15.6,16.35),dark:1-seg(t,14.6,16.2),warm:seg(t,14.5,16.2)});
  }
  var hv=t>16.3&&t<17.5;show(L.hall,hv);
  L.hall.style.clipPath='none';zoom(L.hall,1);

  /* interiors: a wall edge sweeps the lens during each move */
  var fo=ez(seg(t,10.1+D1,10.8+D1));
  L.film.style.opacity=fo;show(L.film,t>10.05+D1);
  var m1=ez(seg(t,11.1+D1,11.9+D1)),m2=ez(seg(t,12.55+D1,13.35+D1)),cam=m1+m2;
  film.style.transform='translate3d('+(-cam*vw).toFixed(1)+'px,0,0)';
  var cp1=seg(t,11.0+D1,12.0+D1),cp2=seg(t,12.45+D1,13.45+D1),cx2=t<12.2+D1?lerp(1.15,-.3,cp1):lerp(1.15,-.3,cp2);
  col.style.transform='translate3d('+(cx2*vw).toFixed(1)+'px,0,0)';
  var rooms=film.children;
  zoom(rooms[0],1.08-.08*seg(t,10.1+D1,11.0+D1));
  zoom(rooms[1],1+.05*seg(t,11.8+D1,12.6+D1));
  zoom(rooms[2],1+.05*seg(t,13.3+D1,FULL));
  veil.style.opacity=t>10.1+D1?.75:TOTAL===WHOLE?1-.62*seg(t,12.1,12.7):1;

/* copy */
  cps.forEach(function(c){
    var r=c.r,i=seg(t,r[0],r[1]),o=1-seg(t,r[2],r[3]),a=i*o;if(c.el.id==='c5'&&TOTAL===WHOLE)a=i;
    if(c.el.id==='c1'){a=1-seg(t,r[2],r[3])}
    var y=(1-i)*26-(1-o)*18;
    c.el.style.opacity=a.toFixed(3);
    c.el.style.transform='translate3d(0,'+y.toFixed(1)+'px,0)';
    c.el.style.visibility=a<.01?'hidden':'visible';
    c.el.style.pointerEvents=(c.link&&a>.6)?'auto':'none';
  });
  steps.forEach(function(s,i){s.classList.toggle('on',t>=stepAt[i])});
  var ar=0;railAt.forEach(function(v,i){if(t>=v-.05)ar=i});
  if(ar!==activeRail){activeRail=ar;rail.forEach(function(li,i){li.classList.toggle('on',i===ar)})}
  hint.style.opacity=1-seg(t,0,.35);
  barFill.style.width=(t/TOTAL*100).toFixed(2)+'%';
}

function tick(){
  var tgt=read();target=tgt;
  var diff=tgt-cur;
  if(Math.abs(diff)<.0006){if(cur!==tgt){cur=tgt;render(cur)}}
  else{cur+=diff*(jumping?.2:.16);render(cur)}
  raf(tick);
}
render(0);
raf(tick);
window.addEventListener('scroll',finalFx,{passive:true});finalFx();

/* ---------- keep nav link highlight ---------- */
var secs=['people','about','projects','contact'].map(function(id){return document.getElementById(id)});
var navLinks=$$('.links a');
function navOn(){
  var y=window.pageYOffset+vh*.4,k=-1;
  secs.forEach(function(s,i){if(s.offsetTop<=y)k=i});
  var stageEnd=stageTop()+stage.offsetHeight;
  navLinks.forEach(function(a){a.classList.remove('on')});
  if(k>=0){var id=secs[k].id;if(id==='people')id='about';navLinks.forEach(function(a){if(a.getAttribute('data-s')===id)a.classList.add('on')})}
  else{
    var t=cur,name=t<1.45?'Home':t<5.3?'Design':t<13.55?'Build':'Interiors';
    navLinks.forEach(function(a){if(a.textContent===name)a.classList.add('on')});
  }
}
window.addEventListener('scroll',navOn,{passive:true});navOn();

/* ---------- deep links ---------- */
window.addEventListener('load',function(){
  var h=(location.hash||'').slice(1);if(!h)return;
  var a=document.querySelector('a[href="#'+h+'"][data-t],a[href="#'+h+'"][data-s]');
  if(a){setTimeout(function(){jump(a,0)},60)}
});
})();
