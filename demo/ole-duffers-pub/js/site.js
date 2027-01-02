/* Old Duffer's Pub: lights, header, coasters, chalkboard. No libraries. One scroll loop for the whole page lives here (OD.onScroll). */
(function(){
var D=document,R=D.documentElement,$=function(s,c){return(c||D).querySelector(s)},$$=function(s,c){return[].slice.call((c||D).querySelectorAll(s))};
var OD=window.OD={calm:R.classList.contains('calm'),$:$,$$:$$,clamp:function(v,a,b){return v<a?a:v>b?b:v},ss:function(a,b,v){v=OD.clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)}};
/* Wisconsin time to a real moment, daylight saving included */
OD.at=function(s){var m=/^(\d+)-(\d+)-(\d+)(?:T(\d+):(\d+))?/.exec(s||'');if(!m)return NaN;var u=Date.UTC(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)),off=function(t){var p={};new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(new Date(t)).forEach(function(x){p[x.type]=+x.value});return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-t};var t=u-off(u);return u-off(t)};
OD.fmt=function(t,o){o.timeZone='America/Chicago';return new Intl.DateTimeFormat('en-US',o).format(new Date(t))};
OD.now=function(){var q=/[?&]now=([\d:T-]+)/.exec(location.search);return q?OD.at(q[1])+(Date.now()-OD._0):Date.now()};OD._0=Date.now();
/* ---- one scroll loop */
var fns=[],busy=0;OD.onScroll=function(f){fns.push(f);f()};function run(){busy=0;for(var i=0;i<fns.length;i++)fns[i]()}OD.kick=function(){if(!busy)busy=requestAnimationFrame(run)};
addEventListener('scroll',OD.kick,{passive:true});addEventListener('resize',OD.kick);addEventListener('load',OD.kick);
/* ---- the lights */
function lit(){if(R.classList.contains('lit'))return;R.classList.add('lit');try{sessionStorage.setItem('odLit','1')}catch(e){}setTimeout(function(){R.classList.add('done')},2900)}
if(!OD.calm&&!R.classList.contains('lit')){var im=[$('.barrel .wood')].concat($$('.house img')),left=im.length,go=function(){if(--left<=0)requestAnimationFrame(function(){requestAnimationFrame(lit)})};im.forEach(function(i){if(i.complete)go();else{i.addEventListener('load',go);i.addEventListener('error',go)}});setTimeout(lit,1600)}
/* ---- barrel tilts toward the pointer, like a sign on a chain */
(function(){var b=$('#barrel'),h=$('.hero');if(OD.calm||!b)return;var x=0,y=0,tx=0,ty=0,raf=0,on=true;
 function step(){raf=0;x+=(tx-x)*.11;y+=(ty-y)*.11;b.style.transform='rotateX('+(-y*7).toFixed(2)+'deg) rotateY('+(x*9).toFixed(2)+'deg)';b.style.setProperty('--sx',(x*16).toFixed(1)+'px');b.style.setProperty('--sy',(y*10).toFixed(1)+'px');$('.gold').style.transform='translate3d('+(x*3).toFixed(1)+'px,'+(y*2).toFixed(1)+'px,16px)';if(Math.abs(tx-x)+Math.abs(ty-y)>.002)raf=requestAnimationFrame(step)}
 function kick(){if(!raf&&on)raf=requestAnimationFrame(step)}
 h.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;tx=OD.clamp(e.clientX/innerWidth*2-1,-1,1);ty=OD.clamp(e.clientY/innerHeight*2-1,-1,1);kick()},{passive:true});
 h.addEventListener('pointerleave',function(){tx=ty=0;kick()});
 b.addEventListener('pointerdown',function(e){if(e.pointerType!=='touch')return;var r=b.getBoundingClientRect();tx=((e.clientX-r.left)/r.width*2-1)*1.3;ty=((e.clientY-r.top)/r.height*2-1)*1.3;kick();setTimeout(function(){tx=ty=0;kick()},380)},{passive:true});
 new IntersectionObserver(function(a){on=a[0].isIntersecting}).observe(h)})();
/* ---- header and menu */
(function(){var s=$('#sheet'),b=$('.burger'),links=$$('.top nav a'),sec=links.map(function(a){return $(a.getAttribute('href'))}),sign=$('.sign'),hero=$('.hero');
 function open(v){s.hidden=!v;R.classList.toggle('open',v);b.setAttribute('aria-expanded',v);b.setAttribute('aria-label',v?'Close the menu':'Open the menu');D.body.style.overflow=v?'hidden':''}
 b.onclick=function(){open(s.hidden)};s.addEventListener('click',function(e){if(e.target.closest('a'))open(false)});addEventListener('keydown',function(e){if(e.key==='Escape'&&!s.hidden){open(false);b.focus()}});matchMedia('(min-width:1270px)').addEventListener('change',function(){open(false)});
 var cur=-1;OD.onScroll(function(){R.classList.toggle('past',hero.getBoundingClientRect().bottom<Math.min(innerHeight*.52,sign.offsetHeight+10));var k=0,l=innerHeight*.42;sec.forEach(function(n,i){if(n&&n.getBoundingClientRect().top<=l)k=i});if(k!==cur){cur=k;links.forEach(function(a,i){if(i===k)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})}})})();
/* links to the drinks and the pool table land on the right moment of that scene */
D.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href="#drinks"],a[href="#top"],a[href="#pool"]');if(!a||(OD.calm&&a.getAttribute('href')!=='#drinks'))return;var h=a.getAttribute('href'),y=h==='#top'?0:h==='#drinks'?$('#reel').getBoundingClientRect().top+scrollY+2:$('#pool').getBoundingClientRect().top+scrollY+2;e.preventDefault();scrollTo({top:y,behavior:OD.calm?'auto':'smooth'});try{history.replaceState(null,'',h)}catch(x){}});
/* a direct link lands in the right place, and is put right again if the page above it changes size while loading */
(function(){var h=location.hash,t=h.length>1&&D.getElementById(h.slice(1));if(!t||h==='#top')return;var stop=false;['wheel','touchstart','pointerdown','keydown'].forEach(function(n){addEventListener(n,function(){stop=true},{passive:true,once:true})});
 function aim(){if(stop)return;var top=h==='#drinks'||h==='#pool',n=h==='#drinks'?$('#reel'):t,y=n.getBoundingClientRect().top+scrollY-(top?-2:84);if(Math.abs(y-scrollY)<3)return;scrollTo({top:y,behavior:'instant'})}
 addEventListener('load',function(){[60,500,1200,2200].forEach(function(m){setTimeout(aim,m)})})})();
/* ---- coasters: barrel side up, they turn over once, then lean toward the pointer */
(function(){var bar=$('.bar');if(OD.calm)return;bar.classList.add('flip');
 var io=new IntersectionObserver(function(a){if(!a[0].isIntersecting)return;io.disconnect();setTimeout(function(){bar.classList.add('flipping');bar.classList.remove('flip');setTimeout(function(){bar.classList.remove('flipping')},1500)},R.classList.contains('done')?250:1500)},{threshold:.45});io.observe(bar);
 function set(d,v){for(var k in v)d.style.setProperty(k,v[k])}
 var rest={'--rx':'0deg','--ry':'0deg','--rz':'0deg','--mx':'0px','--my':'0px','--mz':'0px'};
 $$('#coasters a').forEach(function(a){var d=$('.disc',a),t=0,r=null,ev=null,raf=0;
  function lean(){raf=0;if(!r)return;var x=(ev.clientX-r.left)/r.width*2-1,y=(ev.clientY-r.top)/r.height*2-1;set(d,{'--rx':(-y*15).toFixed(1)+'deg','--ry':(x*15).toFixed(1)+'deg','--rz':(x*3.5).toFixed(1)+'deg','--mx':(x*5).toFixed(1)+'px','--my':(y*4-7).toFixed(1)+'px','--mz':'16px'});set(a,{'--sh':'9px','--ss':.9})}
  function off(){r=null;d.classList.remove('live');set(d,rest);set(a,{'--sh':'0px','--ss':1})}
  a.addEventListener('pointerenter',function(e){if(e.pointerType==='touch'||bar.classList.contains('flipping')||bar.classList.contains('flip'))return;r=a.getBoundingClientRect();ev=e;lean();clearTimeout(t);t=setTimeout(function(){if(r)d.classList.add('live')},200)});
  a.addEventListener('pointermove',function(e){if(!r||e.pointerType==='touch')return;ev=e;if(!raf)raf=requestAnimationFrame(lean)},{passive:true});
  a.addEventListener('pointerleave',off);
  a.addEventListener('pointerdown',function(e){var q=a.getBoundingClientRect(),x=(e.clientX-q.left)/q.width*2-1,y=(e.clientY-q.top)/q.height*2-1;set(d,{'--rx':(-y*13).toFixed(1)+'deg','--ry':(x*13).toFixed(1)+'deg','--mz':'-16px'});if(e.pointerType==='touch')setTimeout(off,260)},{passive:true});
 })})();
/* pennants */
$$('.pens img').forEach(function(i){i.addEventListener('pointerdown',function(){if(OD.calm)return;i.classList.remove('wave');void i.offsetWidth;i.classList.add('wave')},{passive:true});i.addEventListener('animationend',function(){i.classList.remove('wave')})});
/* ---- chalkboard. Events live in data/events.json, Wisconsin time, and leave by themselves */
(function(){var b=$('.chalk');$('#wrp').setAttribute('pathLength',1);$('#wrl').setAttribute('pathLength',1);
 var io=new IntersectionObserver(function(a){if(a[0].isIntersecting){io.disconnect();b.classList.add('wrote')}},{threshold:.6});io.observe(b);
 function el(t,c,x){var n=D.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n}
 var safe=function(u){return /^(https:\/\/|i\/)/.test(u||'')?u:''};
 function draw(list){var now=OD.now(),up=[],old=[];list.forEach(function(e){var s=OD.at(e.start);if(isNaN(s)||!e.title)return;var end=OD.at(e.expires)||OD.at(e.end);if(!end||isNaN(end)||end<=s)end=s+4*36e5;if(e.publish&&OD.at(e.publish)>now)return;e._s=s;e._e=end;(end>now?up:old).push(e)});
  up.sort(function(a,c){return(!!c.featured-!!a.featured)||a._s-c._s});old.sort(function(a,c){return c._s-a._s});
  var box=$('#evlist');if(up.length){box.textContent='';up.slice(0,4).forEach(function(e){var n=el('div','ev');n.appendChild(el('b','',e.title));n.appendChild(el('p','',OD.fmt(e._s,{weekday:'long',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'})+(e.end&&OD.at(e.end)>e._s?' to '+OD.fmt(OD.at(e.end),{hour:'numeric',minute:'2-digit'}):'')));if(e.what)n.appendChild(el('p','',e.what));if(safe(e.photo)){var i=el('img');i.loading='lazy';i.alt='';i.src=e.photo;n.appendChild(i)}if(safe(e.link)){var a=el('a','','Event on Facebook');a.href=e.link;a.target='_blank';a.rel='noopener';n.appendChild(a)}box.appendChild(n)})}
  if(old.length){var p=$('#past'),u=$('ul',p);u.textContent='';old.slice(0,5).forEach(function(e){u.appendChild(el('li','',OD.fmt(e._s,{month:'long',day:'numeric',year:'numeric'})+': '+e.title+(e.what?', '+e.what.toLowerCase():'')))});p.hidden=false}
  var nx=up.map(function(e){return e._e}).sort()[0];if(nx&&nx-now<864e5)setTimeout(function(){draw(list)},nx-now+1e3)}
 fetch('data/events.json').then(function(r){return r.json()}).then(function(j){draw(j.events||[])}).catch(function(){})})();
/* ---- the real drink list, when the pub has one: data/menu.json, published true */
fetch('data/menu.json').then(function(r){return r.json()}).then(function(m){if(!m.published)return;var b=$('#menu');m.groups.forEach(function(g){var h=D.createElement('h3'),u=D.createElement('ul');h.textContent=g.name;g.items.forEach(function(i){if(!i.available||!i.name)return;var l=D.createElement('li');l.textContent=i.name+(i.note?', '+i.note:'')+(i.price?'  '+i.price:'');u.appendChild(l)});if(u.children.length){b.appendChild(h);b.appendChild(u)}})}).catch(function(){});
var y=$('#yr');y.textContent=Math.max(2027,new Date().getFullYear());
})();
