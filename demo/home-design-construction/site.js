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

/* ---------- projects dialog ---------- */
var PJ=[
 {t:'Hillside residence',d:'A two storey stone and timber home set into a slope, with a lit terrace and a lower level cut into the hill.',i:'img/lodge.webp'},
 {t:'Stone and timber house',d:'A long stone base, a timber upper floor and glass wrapping the living spaces, shown at night with the interior lit.',i:'img/night.webp'},
 {t:'Covered terrace',d:'A timber roof over a stone terrace with a fire pit, set to look across open country.',i:'img/patio.webp'}
];
var dlg=$('#dlg');
$$('.pc').forEach(function(b){b.addEventListener('click',function(){
  var p=PJ[+b.getAttribute('data-p')];$('#dI').src=p.i;$('#dI').alt=p.t+', concept render';$('#dT').textContent=p.t;$('#dD').textContent=p.d;
  if(dlg.showModal){dlg.showModal()}else{dlg.setAttribute('open','')}
})});
dlg.addEventListener('click',function(e){if(e.target===dlg&&dlg.close)dlg.close()});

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
var stage=$('#stage'),unit=600,TOTAL=14.1;
function stageTop(){return stage.getBoundingClientRect().top+window.pageYOffset}
function yForT(t){return Math.round(stageTop()+t*unit)}
function jump(el,ms){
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
var L={land:$('#Lland'),ground:$('#Lground'),frame:$('#Lframe'),house:$('#Lhouse'),door:$('#Ldoor'),hall:$('#Lhall'),film:$('#Lfilm')};
var plate=$('#plate'),edge=$('#edge'),film=$('#film'),col=$('#col'),veil=$('#veil');
var bpPaths=$$('#bp [data-ph]'),bpLabs=$$('#bp .lab text'),bpFill=$('#bp .fillg');
var cps=$$('.cp').map(function(el){var r=el.getAttribute('data-r').split(',').map(Number);return{el:el,r:r,link:!!el.querySelector('a')}});
var steps=$$('#steps li'),stepAt=[4.75,5.15,5.55,5.9,6.2,6.4,6.6];
var rail=$$('#rail li'),railAt=[0,1.45,3.3,4.7,7.0,8.5,10.4];
var hint=$('#scrollHint'),barFill=$('#barFill'),vw=window.innerWidth,vh=window.innerHeight;

function sizeStage(){
  vw=window.innerWidth;vh=window.innerHeight;
  unit=vh*(vw<700?.62:.78);
  stage.style.height=(TOTAL*unit+vh)+'px';
}
sizeStage();
window.addEventListener('resize',function(){sizeStage();target=read();});

function show(el,on){var d=on?'':'none';if(el.style.display!==d)el.style.display=d}
function wipe(el,p){el.style.clipPath=p>=1?'none':'inset('+((1-p)*100).toFixed(2)+'% 0 0 0)'}

var cur=0,target=0;
function read(){var t=(window.pageYOffset-stageTop())/unit;return t<0?0:t>TOTAL?TOTAL:t}
var activeRail=-1,lastStep=-1;

function render(t){
  /* land: slow descent */
  var d=seg(t,0,2.0),dp=ez(d);
  var bpT=seg(t,1.45,2.75);
  var scl=1+.45*dp+.03*seg(t,2.0,3.5);
  var pw=plate.offsetWidth,ph=plate.offsetHeight;
  var exY=Math.max(0,ph*scl-vh)/2,exX=Math.max(0,pw*scl-vw)/2;
  var mob=vw<700,pu=.56,pv=.775;
  var dyEnd=Math.max(-exY,Math.min(exY,vh*(mob?.4:.58)-(vh/2+(pv-.5)*ph*scl)));
  var dxEnd=Math.max(-exX,Math.min(exX,vw*(mob?.5:.68)-(vw/2+(pu-.5)*pw*scl)));
  var dy=lerp(exY*.95,dyEnd,dp),dx=dxEnd*dp;
  plate.style.transform='translate('+(-50).toFixed(0)+'%,-50%) translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px) scale('+scl.toFixed(4)+')';
  plate.style.filter='brightness('+(1-.12*seg(t,.8,1.8)).toFixed(3)+')';
  show(L.land,t<3.7);
  /* blueprint */
  var out=1-seg(t,2.7,3.1);
  bpPaths.forEach(function(p){
    var s=+p.getAttribute('data-s'),e=+p.getAttribute('data-e'),ph=+p.getAttribute('data-ph');
    var pr=seg(bpT,s,e);
    p.style.strokeDashoffset=(1-pr).toFixed(4);p.style.opacity=out;
  });
  bpLabs.forEach(function(l){l.style.opacity=(seg(bpT,+l.getAttribute('data-s'),+l.getAttribute('data-s')+.12)*out).toFixed(3)});
  bpFill.style.opacity=(seg(bpT,.82,1)*out).toFixed(3);

  /* wipes: ground, frame, house */
  var w1=ez(seg(t,2.8,3.65)),w2=ez(seg(t,4.45,5.35)),w3=ez(seg(t,5.55,6.65));
  wipe(L.ground,w1);wipe(L.frame,w2);wipe(L.house,w3);
  show(L.ground,t>2.75&&t<5.5);show(L.frame,t>4.4&&t<6.7);show(L.house,t>5.5&&t<8.9);
  L.ground.firstElementChild.style.transform='scale('+(1.12-.12*ez(seg(t,2.8,4.6))).toFixed(4)+')';
  L.frame.firstElementChild.style.transform='scale('+(1.1-.1*ez(seg(t,4.45,6.0))).toFixed(4)+')';
  var hs=1+.1*seg(t,6.6,8.3);
  L.house.firstElementChild.style.transform='scale('+hs.toFixed(4)+') translateX('+(-1.2*seg(t,6.6,8.3)).toFixed(3)+'%)';
  /* glowing wipe edge */
  var ep=0,eo=0;
  [[w1,2.8,3.65],[w2,4.45,5.35],[w3,5.55,6.65]].forEach(function(w){if(t>w[1]&&t<w[2]){ep=w[0];eo=1}});
  edge.style.opacity=eo?.9:0;edge.style.top=((1-ep)*100)+'%';

  /* door and entry */
  var dop=seg(t,8.25,8.95),dz=ez(seg(t,8.25,10.0));
  L.door.style.opacity=dop;show(L.door,t>8.2&&t<10.4);
  L.door.firstElementChild.style.transform='scale('+(1+.55*dz).toFixed(4)+')';
  var hp=ez(seg(t,9.0,10.05));
  var hv=t>8.95&&t<10.9;show(L.hall,hv);
  var s0={t:8,r:43,b:36,l:42},k=hp;
  L.hall.style.clipPath=hp>=1?'none':'inset('+lerp(8,0,k)+'% '+lerp(43,0,k)+'% '+lerp(36,0,k)+'% '+lerp(42,0,k)+'%)';
  L.hall.firstElementChild.style.transform='scale('+(1.4-.4*hp).toFixed(4)+')';

  /* interior film */
  var fo=ez(seg(t,10.1,10.8));
  L.film.style.opacity=fo;show(L.film,t>10.05);
  var m1=ez(seg(t,11.1,11.9)),m2=ez(seg(t,12.55,13.35)),cam=m1+m2;
  var sc1=1.06-.06*seg(t,10.1,11.1);
  film.style.transform='translate3d('+(-cam*vw).toFixed(1)+'px,0,0)';
  /* a wall edge sweeps past the lens during each move, hiding the cut */
  var cp1=seg(t,11.0,12.0),cp2=seg(t,12.45,13.45),cx;
  if(t<12.2){cx=lerp(1.15,-.3,cp1)}else{cx=lerp(1.15,-.3,cp2)}
  col.style.transform='translate3d('+(cx*vw).toFixed(1)+'px,0,0)';
  var rooms=film.children;
  rooms[0].firstElementChild.style.transform='scale('+(1.08-.08*seg(t,10.1,11.0)).toFixed(4)+')';
  rooms[1].firstElementChild.style.transform='scale('+(1.0+.05*seg(t,11.8,12.6)).toFixed(4)+')';
  rooms[2].firstElementChild.style.transform='scale('+(1.0+.05*seg(t,13.3,TOTAL)).toFixed(4)+')';

  /* veil: lighter on bright interiors */
  veil.style.opacity=t>10.1?.75:1;

  /* copy */
  cps.forEach(function(c){
    var r=c.r,i=seg(t,r[0],r[1]),o=1-seg(t,r[2],r[3]),a=i*o;
    if(c.el.id==='c1'){a=1-seg(t,r[2],r[3])}
    var y=(1-i)*26-(1-o)*18;
    c.el.style.opacity=a.toFixed(3);
    c.el.style.transform='translate3d(0,'+y.toFixed(1)+'px,0)';
    c.el.style.visibility=a<.01?'hidden':'visible';
    c.el.style.pointerEvents=(c.link&&a>.6)?'auto':'none';
  });
  /* construction checklist */
  var ls=-1;steps.forEach(function(s,i){var on=t>=stepAt[i];s.classList.toggle('on',on)});
  /* rail, hint, progress */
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
var secs=['projects','about','contact'].map(function(id){return document.getElementById(id)});
var navLinks=$$('.links a');
function navOn(){
  var y=window.pageYOffset+vh*.4,k=-1;
  secs.forEach(function(s,i){if(s.offsetTop<=y)k=i});
  var stageEnd=stageTop()+stage.offsetHeight;
  navLinks.forEach(function(a){a.classList.remove('on')});
  if(k>=0){var id=secs[k].id;navLinks.forEach(function(a){if(a.getAttribute('data-s')===id)a.classList.add('on')})}
  else{
    var t=cur,name=t<1.45?'Home':t<3.3?'Design':t<8.5?'Build':'Interiors';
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
