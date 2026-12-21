(function(){
var q=function(s,r){return (r||document).querySelector(s)},qa=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var clamp=function(v){return Math.max(0,Math.min(1,v))};
var ease=function(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2};
if(!('IntersectionObserver' in window)){document.documentElement.className+=' nojs'}

/* data */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function card(l){return '<article class="card"><div class="row"><span class="price">'+esc(l.price)+'</span><span class="st">'+esc(l.status)+'</span></div>'+
 '<div><div class="ad">'+esc(l.address)+'</div><div class="ct">'+esc(l.city)+'</div></div>'+
 '<div class="ft">'+l.facts.map(function(f){return '<span>'+esc(f)+'</span>'}).join('')+'</div>'+
 '<p class="n">'+esc(l.note)+'</p><a class="vw" href="'+esc(l.url)+'" rel="noopener">View the original listing</a></article>'}
fetch('data/listings.json').then(function(r){return r.json()}).then(function(d){
 q('#cards').innerHTML=d.active.map(card).join('');
 q('#sold').innerHTML=d.sold.map(card).join('');
 qa('[data-snap]').forEach(function(e){e.textContent=d.snapshot});
 var a=d.attribution+' Snapshot '+d.snapshot+'.';
 q('#attr').textContent=a;q('#foot-attr').textContent=a;
}).catch(function(){q('#cards').innerHTML='<p class="mini">Listings could not load. See Jen on Realty.com.</p>'});

/* reveal */
if(!reduce&&'IntersectionObserver' in window){
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
 qa('.rv').forEach(function(e){io.observe(e)});
}else{qa('.rv').forEach(function(e){e.classList.add('in')})}

/* rooms: floor plan state */
var rooms=qa('[data-room].room,#entrance'),links=qa('.plan a'),nowN=q('#nowN'),nowT=q('#nowT'),plan=q('.plan');
var names={entrance:['01','Entrance'],living:['02','Meet Jen'],kitchen:['03','Properties'],study:['04','Buy and sell'],backyard:['05','Areas'],gallery:['06','Sold'],contact:['07','Contact']};
function setRoom(id){
 links.forEach(function(a){var on=a.getAttribute('data-room')===id;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
 nowN.textContent=names[id][0];nowT.textContent=names[id][1];
}

/* scroll scenes */
var heroEl=q('#entrance'),heroImg=q('#heroImg'),light=q('#heroLight'),copy=q('#heroCopy'),cue=q('#cue'),door=q('#doorway'),liv=q('#livImg'),gard=q('#gardImg'),ticking=false;
function frame(){
 ticking=false;
 var vh=window.innerHeight,y=window.scrollY;
 /* progress bar for phone */
 var max=document.documentElement.scrollHeight-vh;plan.style.setProperty('--prog',(max>0?y/max*100:0)+'%');
 /* active room: last room whose top is above 45% of the screen */
 var cur='entrance';
 rooms.forEach(function(r){if(r.getBoundingClientRect().top<vh*.45)cur=r.getAttribute('data-room')});
 setRoom(cur);
 if(reduce)return;
 /* entrance: walk into the door, light floods, then the living room appears */
 var span=heroEl.offsetHeight-vh,p=clamp(y/span),e=ease(p);
 heroImg.style.transform='scale('+(1+e*1.7)+')';
 light.style.opacity=.8*clamp((p-.4)/.4);
 copy.style.opacity=clamp(1-p*3);copy.style.transform='translateY('+(-p*60)+'px)';
 cue.style.opacity=clamp(1-p*6);
 /* living: slow settle */
 if(liv){var r=liv.parentNode.parentNode.getBoundingClientRect(),t=clamp(1-(r.top)/vh);liv.style.transform='scale('+(1.14-t*.14)+')'}
 /* kitchen: the doorway opens as it scrolls into view */
 if(door){var d=door.getBoundingClientRect(),k=clamp((vh-d.top)/(vh*.7)),ke=ease(k);
  door.style.setProperty('--cx',(32-32*ke)+'%');door.style.setProperty('--cy',(30-30*ke)+'%');door.style.setProperty('--zs',(1.25-.25*ke))}
 if(gard){var g=gard.parentNode.parentNode.getBoundingClientRect(),u=clamp(1-g.top/vh);gard.style.transform='scale('+(1.12-u*.08)+')'}
}
function req(){if(!ticking){ticking=true;requestAnimationFrame(frame)}}
window.addEventListener('scroll',req,{passive:true});window.addEventListener('resize',req);
frame();

/* demo forms (nothing is sent) */
var val=q('#val'),step=0,fs=qa('fieldset',val),bars=qa('#valSteps i'),nx=q('#vNext'),bk=q('#vBack'),vd=q('#vDone');
function show(){fs.forEach(function(f,i){f.hidden=i!==step});bars.forEach(function(b,i){b.classList.toggle('on',i<=step)});bk.hidden=step===0;nx.textContent=step===2?'See my estimate options':'Next'}
nx.addEventListener('click',function(){if(step<2){step++;show()}else{fs.forEach(function(f){f.hidden=true});nx.hidden=true;bk.hidden=true;vd.hidden=false}});
bk.addEventListener('click',function(){if(step>0){step--;show()}});
q('#msg').addEventListener('submit',function(ev){ev.preventDefault();q('#mDone').hidden=false});
})();
