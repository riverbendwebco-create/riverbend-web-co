(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var ROOMS=[['entrance','Entrance'],['living','Meet Jen'],['kitchen','Properties'],['study','Buying'],['office','Selling'],['backyard','Areas'],['gallery','Sold'],['porch','Contact']];
var scenes=$$('.scene'),N=scenes.length,stage=$('#stage'),film=$('#film'),hero=$('#hero'),heroImg=$('#heroImg'),light=$('#light'),hcopy=$('#hcopy'),cue=$('#cue'),walls=$('#walls');
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var HERO=0.9,DW=0.4,MV=0.55,LAST=0.5;
var TOTAL=HERO+DW+(N-1)*(MV+DW)+(LAST-DW);
var unit=0,vw=0,vh=0,target=0,cur=0,vel=0,fine=false;
function ease(u){return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}

/* data */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var data={active:[],sold:[],attribution:'',snapshot:''},all=[];
function card(l){var p=l.photos||[];var ph=p.length?'<div class="ph"><img class="main" src="'+esc(p[0])+'?w=900" alt="Photo of '+esc(l.address)+'" referrerpolicy="no-referrer" loading="lazy"></div>'+(p.length>1?'<div class="th">'+p.map(function(u,i){return '<button type="button" data-u="'+esc(u)+'" class="'+(i?'':'on')+'" aria-label="Photo '+(i+1)+'"><img src="'+esc(u)+'?w=160" alt="" referrerpolicy="no-referrer" loading="lazy"></button>'}).join('')+'</div>':''):'<div class="ph empty"><span>Photo coming soon</span></div>';return '<article class="lcard">'+ph+'<div class="lb"><p class="lp">'+esc(l.price)+'</p><span class="lst">'+esc(l.status)+'</span><p class="la">'+esc(l.address)+'</p><p class="lc">'+esc(l.city)+'</p><p class="ln">'+esc(l.note)+'</p><p class="lf">'+l.facts.map(function(f){return '<span>'+esc(f)+'</span>'}).join('')+'</p><a class="lv" href="'+esc(l.url)+'" rel="noopener">View on Realty.com</a></div></article>'}
var tr=$('#track');
function cnt(){var k=Math.round(tr.scrollLeft/Math.max(1,tr.clientWidth));$('#lCount').textContent=(k+1)+' / '+Math.max(all.length,1)}
fetch('data/listings.json').then(function(r){return r.json()}).then(function(d){
  data=d;all=d.active.concat(d.sold);$('#lsnap').textContent='as of '+d.snapshot;$('#lAttr').textContent=d.photoNote||d.attribution;
  tr.innerHTML=all.map(function(l){return card(l)}).join('');cnt();
  var s=d.sold[0];if(s)$('#soldCard').innerHTML=(s.photos&&s.photos[0]?'<div class="ph"><img class="main" src="'+esc(s.photos[0])+'?w=700" alt="Photo of '+esc(s.address)+'" referrerpolicy="no-referrer" loading="lazy"></div>':'')+'<p class="lab">Closed <em>'+esc(d.snapshot)+'</em></p><p class="lp">'+esc(s.price)+'</p><p class="la">'+esc(s.address)+'</p><p class="lc">'+esc(s.city)+'</p><p class="ln">'+esc(s.note)+'</p><p class="lf">'+s.facts.map(function(f){return '<span>'+esc(f)+'</span>'}).join('')+'</p><a class="lv" href="'+esc(s.url)+'" rel="noopener">View on Realty.com</a><p class="tiny">'+esc(d.attribution)+'</p>';
  $('#legalAttr').textContent=d.attribution;
}).catch(function(){tr.innerHTML='<p>Listings could not load. Call Jen at <a href="tel:+16082145777">(608) 214-5777</a>.</p>'});
tr.addEventListener('scroll',cnt,{passive:true});
tr.addEventListener('click',function(e){var b=e.target.closest('.th button');if(!b)return;var c=b.closest('.lcard');c.querySelector('.main').src=b.dataset.u+'?w=900';$$('.th button',c).forEach(function(x){x.classList.toggle('on',x===b)})});
tr.addEventListener('error',function(e){var i=e.target;if(i&&i.tagName==='IMG'){var p=i.closest('.ph,.th button');if(i.classList.contains('main')){p.classList.add('empty');p.innerHTML='<span>Photo unavailable</span>'}else i.style.display='none'}},true);
$('#lPrev').onclick=function(){tr.scrollBy({left:-tr.clientWidth,behavior:'smooth'})};$('#lNext').onclick=function(){tr.scrollBy({left:tr.clientWidth,behavior:'smooth'})};

/* map: real Google Maps embed with a tab per town */
var TOWNS=[
 {n:'All towns',q:'42.5805,-89.7650',z:11,t:'Jen works in Wayne, South Wayne, Browntown and Monroe, in Lafayette and Green counties.'},
 {n:'Monroe',q:'Monroe, WI',z:12,t:'Monroe, Green County. Jen\'s office is at 521 6th St.'},
 {n:'Browntown',q:'Browntown, WI',z:13,t:'Browntown, Green County. Listing: 102 S Mill Street.'},
 {n:'South Wayne',q:'South Wayne, WI',z:13,t:'South Wayne, Lafayette County. Listing: 5998 County Rd D, and a recent sale on S Varnum Street.'},
 {n:'Wayne',q:'Town of Wayne, Lafayette County, WI',z:12,t:'Town of Wayne, Lafayette County.'}
];
function mapSrc(t){return 'https://www.google.com/maps?q='+encodeURIComponent(t.q)+'&z='+t.z+'&output=embed'}
function mapInit(){
  var tabs=$('#mtabs');if(!tabs||tabs.children.length)return;
  tabs.innerHTML=TOWNS.map(function(t,i){return '<button type="button" data-i="'+i+'" class="'+(i?'':'on')+'">'+t.n+'</button>'}).join('');
  function show(i){$$('#mtabs button').forEach(function(b,k){b.classList.toggle('on',k===i)});$('#mapf').src=mapSrc(TOWNS[i]);$('#pinNote').textContent=TOWNS[i].t;$('#mapOpen').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(TOWNS[i].q)}
  tabs.addEventListener('click',function(e){var b=e.target.closest('button');if(b)show(+b.dataset.i)});
  show(0);
}

/* steps accordion */
$$('#steps li button').forEach(function(b){b.onclick=function(){var l=b.parentNode,o=l.classList.contains('open');$$('#steps li').forEach(function(x){x.classList.remove('open');x.firstElementChild.setAttribute('aria-expanded','false')});if(!o){l.classList.add('open');b.setAttribute('aria-expanded','true')}}});
$('#steps li').classList.add('open');

/* walls */
var wallEls=[];
for(var w=0;w<N-1;w++){var d=document.createElement('div');d.className='wall';var im=document.createElement('img');im.alt='';im.dataset.src='img/wall.webp';d.appendChild(im);walls.appendChild(d);wallEls.push(d)}

/* timeline */
function state(t){
  if(t<HERO)return{hero:t/HERO,cam:0,mv:-1,u:0};
  var s=t-HERO;
  if(s<DW)return{hero:1,cam:0,mv:-1,u:0};
  s-=DW;
  for(var i=0;i<N-1;i++){
    if(s<MV){var u=s/MV;return{hero:1,cam:i+ease(u),mv:i,u:ease(u),raw:u}}
    s-=MV;var dw=(i===N-2)?LAST:DW;
    if(s<dw)return{hero:1,cam:i+1,mv:-1,u:0};
    s-=dw;
  }
  return{hero:1,cam:N-1,mv:-1,u:0};
}
function tFor(id){
  var k=ROOMS.findIndex(function(r){return r[0]===id});
  if(k<=0)return 0;
  var i=k-1;
  if(i===0)return HERO+0.05;
  return HERO+DW+(i-1)*(MV+DW)+MV+0.05;
}
function measure(){
  vw=window.innerWidth;vh=window.innerHeight;fine=window.matchMedia('(pointer:fine)').matches&&vw>1000;
  unit=Math.round(vh*0.6);
  stage.style.height=Math.round(TOTAL*unit+vh)+'px';
}
function go(id){
  var y=Math.round(tFor(id)*unit);
  window.scrollTo(0,y);
  if(reduce||!engine)window.scrollTo(0,y);
}
var engine=!reduce;

/* render */
var lastOn=-2,heroGone=false;
function render(){
  var y=window.pageYOffset||0;
  target=clamp(y/unit,0,TOTAL);
  var diff=target-cur;
  cur+=diff*0.18;if(Math.abs(diff)<0.0008)cur=target;
  vel=diff;
  var st=state(cur);
  /* hero */
  var hp=st.hero;
  heroImg.style.transform='scale('+(1+Math.pow(hp,1.6)*1.9).toFixed(4)+')';
  var ho=hp<.78?1:clamp(1-(hp-.78)/.22,0,1);
  hero.style.opacity=ho;hero.style.visibility=ho<=0?'hidden':'visible';
  light.style.opacity=clamp((hp-.5)/.4,0,1).toFixed(3);
  hcopy.style.opacity=clamp(1-hp*2.6,0,1).toFixed(3);
  hcopy.style.transform='translateY('+(-hp*40).toFixed(1)+'px)';
  cue.style.opacity=clamp(1-hp*6,0,1);
  hero.style.pointerEvents=hp>.15?'none':'auto';
  /* film */
  film.style.transform='translate3d('+(-st.cam*vw).toFixed(2)+'px,0,0)';
  if(fine){var b=clamp(Math.abs(vel)*18,0,5);film.style.filter=b>.4?'blur('+b.toFixed(2)+'px)':'none'}else film.style.filter='none';
  /* walls */
  for(var i=0;i<wallEls.length;i++){
    var el=wallEls[i];
    if(st.mv===i){
      var ww=Math.round(vw*0.92),x=vw-st.u*(vw+ww);
      el.style.display='block';el.style.width=ww+'px';el.style.transform='translate3d('+x.toFixed(1)+'px,0,0)';
      var bw=clamp(Math.abs(vel)*14,0,6);el.style.filter=fine&&bw>.4?'blur('+bw.toFixed(1)+'px)':'none';
    }else el.style.display='none';
  }
  /* active scene + progress */
  var near=Math.round(st.cam),on=(st.hero<1)?-1:(Math.abs(st.cam-near)<.18?near:-1);
  if(on!==lastOn){lastOn=on;scenes.forEach(function(s,k){s.classList.toggle('on',k===on)});hcopyOn()}
  var room=st.hero<1?0:near+1;
  setRoom(room);
  $('#pbar').style.width=(clamp(cur/TOTAL,0,1)*100).toFixed(2)+'%';
  lazy(near);
  if(Math.abs(target-cur)>0.0005)requestAnimationFrame(render);else ticking=false;
}
function hcopyOn(){}
var ticking=false;
function kick(){if(!ticking){ticking=true;requestAnimationFrame(render)}}

/* progress rail + drawer */
var plist=$('#plist'),dlist=$('#dlist'),curRoom=-1;
ROOMS.forEach(function(r,i){
  var li1=document.createElement('li'),b=document.createElement('button');b.textContent=r[1];b.dataset.go=r[0];li1.appendChild(b);plist.appendChild(li1);
  var li2=document.createElement('li'),b2=document.createElement('button');b2.innerHTML='<small>'+(i+1)+'</small>'+r[1];b2.dataset.go=r[0];b2.dataset.close='1';li2.appendChild(b2);dlist.appendChild(li2);
});
function setRoom(i){if(i===curRoom)return;curRoom=i;$$('#plist button').forEach(function(b,k){b.classList.toggle('on',k===i);if(k===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});$('#pcur').textContent=ROOMS[i][1]}

/* lazy images */
var loaded={};
function loadScene(k){if(k<0||k>=N||loaded[k])return;loaded[k]=1;var im=scenes[k].querySelector('img');if(im&&im.dataset.src){im.onload=function(){im.classList.add('in')};im.src=im.dataset.src;if(im.complete)im.classList.add('in')}}
function lazy(near){loadScene(near);loadScene(near+1);loadScene(near+2)}
function loadWalls(){$$('.wall img').forEach(function(im){if(!im.src){im.src=im.dataset.src}})}

/* nav */
document.addEventListener('click',function(e){
  var g=e.target.closest('[data-go]');
  if(g){e.preventDefault();var id=g.dataset.go;
    if(reduce){var el=id==='entrance'?hero:document.querySelector('.scene[data-id="'+id+'"]');if(el)el.scrollIntoView();}
    else{tweenTo(Math.round(tFor(id)*unit),900);}
    if(g.dataset.close||g.closest('#drawer'))closeAll();kick();return}
  var c=e.target.closest('[data-close]');if(c){closeAll()}
});
var lastFocus=null;
function openEl(el,from){lastFocus=from||document.activeElement;el.hidden=false;document.body.style.overflow='hidden';var f=el.querySelector('input,button,a');if(f)f.focus()}
function closeAll(){$$('.drawer,.modal').forEach(function(m){m.hidden=true});document.body.style.overflow='';if(lastFocus&&lastFocus.focus)lastFocus.focus()}
$('#menuBtn').onclick=function(){openEl($('#drawer'),this)};
$('#valBtn').onclick=function(){$('#mForm').hidden=false;$('#mDone').hidden=true;openEl($('#modal'),this)};
$('#conBtn').onclick=function(){$('#mT').textContent='Schedule a consultation';$('#mSend').textContent='Request a call';$('#modal').dataset.k='c';$('#mForm').hidden=false;$('#mDone').hidden=true;openEl($('#modal'),this)};
$('#valBtn').addEventListener('click',function(){$('#mT').textContent='Request a home value';$('#mSend').textContent='Request value'});
$('#legalBtn').onclick=function(){openEl($('#legal'),this)};
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeAll()});
$('#mForm').addEventListener('submit',function(e){e.preventDefault();this.hidden=true;$('#mDone').hidden=false});
/* ensure the plain wheel is never trapped inside overlays */


/* one section per gesture: scroll freely, but never more than one section from where you started */
var tw=false,anchor=0,settleT=0;
function stopY(i){return Math.round(tFor(ROOMS[i][0])*unit)}
function nearest(){var y=window.pageYOffset,b=0,d=1e9;for(var i=0;i<ROOMS.length;i++){var k=Math.abs(stopY(i)-y);if(k<d){d=k;b=i}}return b}
function overlay(){return !$('#drawer').hidden||!$('#modal').hidden||!$('#legal').hidden}
function tweenTo(y,D){var y0=window.pageYOffset,t0=performance.now();D=D||800;tw=true;
  (function f(now){var u=clamp((now-t0)/D,0,1),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;window.scrollTo(0,y0+(y-y0)*e);if(u<1)requestAnimationFrame(f);else{tw=false;window.scrollTo(0,y);anchor=nearest()}})(t0)}
function onScroll(){
  if(reduce||tw||overlay())return;
  var y=window.pageYOffset,lo=stopY(Math.max(anchor-1,0)),hi=stopY(Math.min(anchor+1,ROOMS.length-1));
  if(y>hi){window.scrollTo(0,hi);y=hi}else if(y<lo){window.scrollTo(0,lo);y=lo}
  clearTimeout(settleT);settleT=setTimeout(function(){if(tw||overlay())return;var i=nearest(),s=stopY(i);anchor=i;if(Math.abs(s-window.pageYOffset)>2)tweenTo(s,500)},140);
}
window.addEventListener('scroll',onScroll,{passive:true});
document.addEventListener('keydown',function(e){
  if(reduce||overlay()||e.altKey||e.ctrlKey||e.metaKey)return;var tg=e.target.tagName;if(/INPUT|SELECT|TEXTAREA/.test(tg))return;
  var k=e.key,d=0;if(k==='ArrowDown'||k==='PageDown'||(k===' '&&!/BUTTON|A/.test(tg)))d=1;else if(k==='ArrowUp'||k==='PageUp')d=-1;else if(k==='ArrowRight'||k==='ArrowLeft'){if(e.target.closest&&e.target.closest('#track,#mtabs'))return;d=k==='ArrowRight'?1:-1}else return;
  e.preventDefault();if(tw)return;anchor=clamp(nearest()+d,0,ROOMS.length-1);tweenTo(stopY(anchor),800)
});


/* sideways input: trackpad side-scroll and touch swipe move one room, same as scrolling down */
function hScroller(t){while(t&&t!==document.body){if(t.nodeType===1){var o=getComputedStyle(t).overflowX;if((o==='auto'||o==='scroll')&&t.scrollWidth>t.clientWidth+2)return t}t=t.parentNode}return null}
function atEdge(el,d){return d>0?el.scrollLeft+el.clientWidth>=el.scrollWidth-2:el.scrollLeft<=1}
function step(d){if(tw)return;anchor=clamp(nearest()+d,0,ROOMS.length-1);tweenTo(stopY(anchor),800)}
var hLast=0,hLock=false,hDone=0;
window.addEventListener('wheel',function(e){
  if(reduce||overlay())return;
  var ax=Math.abs(e.deltaX),ay=Math.abs(e.deltaY);if(ax<4||ax<=ay)return;
  var d=e.deltaX>0?1:-1,sc=hScroller(e.target);
  if(sc&&!atEdge(sc,d))return;
  e.preventDefault();
  var now=performance.now();if(now-hLast>250&&now-hDone>250)hLock=false;hLast=now;
  if(hLock||tw)return;hLock=true;hDone=now+800;step(d)
},{passive:false});
var tx=0,ty=0,tOk=false,tSc=null,tSl=0;
document.addEventListener('touchstart',function(e){var t=e.touches[0];tx=t.clientX;ty=t.clientY;tOk=e.touches.length===1&&!reduce&&!overlay();tSc=hScroller(e.target);tSl=tSc?tSc.scrollLeft:0},{passive:true});
document.addEventListener('touchend',function(e){
  if(!tOk)return;tOk=false;var t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;
  if(Math.abs(dx)<=55||Math.abs(dx)<=Math.abs(dy)*1.5)return;
  var d=dx<0?1:-1;if(tSc&&!(Math.abs(tSc.scrollLeft-tSl)<2&&atEdge(tSc,d)))return;
  step(d)
},{passive:true});

/* init */
function init(){
  measure();
  if(reduce){document.documentElement.classList.add('flat');scenes.forEach(function(s,k){loadScene(k);s.classList.add('on')});loadWalls();stage.style.height='auto';return}
  mapInit();loadScene(0);loadScene(1);loadScene(2);
  if('requestIdleCallback' in window)requestIdleCallback(function(){for(var k=3;k<N;k++)loadScene(k);loadWalls()});else setTimeout(function(){for(var k=3;k<N;k++)loadScene(k);loadWalls()},1500);
  cur=target=(window.pageYOffset||0)/unit;
  window.addEventListener('scroll',kick,{passive:true});anchor=nearest();
  window.addEventListener('resize',function(){var r=cur/unit;measure();kick()});
  var hh=(location.hash||'').slice(1),hi=ROOMS.findIndex(function(r){return r[0]===hh});if(hi>0){window.scrollTo(0,stopY(hi));cur=target=stopY(hi)/unit;anchor=hi}
  document.documentElement.classList.add('eng');
  render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
