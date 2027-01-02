/* Wall of memories: framed pictures on a slow spiral (CSS 3D, no canvas). Everything comes from data/gallery.json. Moves only while you move it. */
(function(){
var OD=window.OD,$=OD.$,$$=OD.$$,clamp=OD.clamp,V='?v=2',sp=$('#spiral'),ring=$('#ring'),grid=$('#grid'),view=$('#view'),cards=[],list=[],pos=0,goal=0,vel=0,raf=0,drag=null,w=0,h=0,shown=-1,loaded=false;
function el(t,c,x){var n=document.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n}
function pic(p,big){var f=el('span','pic '+(p.kind||'frame')+(p.img?'':' empty'));if(p.img){var i=el('img');i.alt=p.title+(p.text?'. '+p.text:'');i.decoding='async';i.draggable=false;i.dataset.src='i/'+p.img+(big?'':'-s')+'.webp'+V;f.appendChild(i);if(p.kind==='snap')f.appendChild(el('em','',p.title))}else{f.appendChild(el('b','',p.title));f.appendChild(el('span','',p.text))}return f}
function fill(root){$$('img[data-src]',root).forEach(function(i){i.src=i.dataset.src;i.removeAttribute('data-src')})}
function size(){w=sp.clientWidth;h=sp.clientHeight;var cw=Math.min(w*.70,h*.96,480);ring.style.setProperty('--w',cw+'px');ring.style.setProperty('--h',Math.min(h*.88,cw*1.02)+'px');ring._w=cw;place()}
function place(){var n=list.length,R=Math.max(ring._w*1.45,Math.min(w*.66,980)),st=.46;cards.forEach(function(c,i){var d=i-pos;d=((d+n/2)%n+n)%n-n/2;var a=d*st,x=Math.sin(a)*R,z=Math.cos(a)*R-R,y=d*h*.05,ab=Math.abs(d),vis=ab<3.4;
  c.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,'+(z-(ab>.5?30:0)*Math.min(1,ab)).toFixed(1)+'px) rotateY('+(a*.66).toFixed(4)+'rad) rotateZ('+(d*-.9).toFixed(2)+'deg)';
  c.style.opacity=vis?clamp((3.4-ab)*2,0,1).toFixed(3):0;c.style.visibility=vis?'visible':'hidden';c.style.zIndex=100-Math.round(ab*10);c.style.setProperty('--dim',Math.min(.62,ab*.22).toFixed(3));c.tabIndex=-1});
 var k=((Math.round(pos)%n)+n)%n;if(k!==shown){shown=k;var p=list[k];$('#gcap b').textContent=p.title;$('#gcap span').textContent=[p.text,p.date].filter(Boolean).join(' ');cards.forEach(function(c,i){c.setAttribute('aria-hidden',i!==k)})}}
function loop(){raf=0;if(drag){place();return}if(OD.calm)pos=goal;pos+=(goal-pos)*.14;if(Math.abs(goal-pos)<.0015)pos=goal;place();if(pos!==goal)raf=requestAnimationFrame(loop)}
function kick(){if(!raf)raf=requestAnimationFrame(loop)}
function go(d){goal=Math.round(goal)+d;kick()}
function near(i){var n=list.length,d=((i-goal+n/2)%n+n)%n-n/2;goal=Math.round(goal+d);kick()}
fetch('data/gallery.json'+V).then(function(r){return r.json()}).then(function(j){list=j.photos.filter(function(p){return p.show!==false}).sort(function(a,b){return(a.order||0)-(b.order||0)});
 list.forEach(function(p,i){var b=el('button','card');b.type='button';b.setAttribute('aria-label',p.img?'Open photo: '+p.title:p.title);b.className='card k-'+(p.kind||'frame');b.style.setProperty('--tilt',[-3.2,2.1,-1.4,1.2,3.4,2.6,-2.4,-2,-.9,2.8,1.7,-3.6,3,1.5][i%14]+'deg');b.appendChild(pic(p));b.appendChild(el('i'));ring.appendChild(b);cards.push(b);b.addEventListener('click',function(e){if(moved){e.preventDefault();return}if(i===shown)open(i,b);else near(i)});
  var g=el('div'),q=el('button');q.type='button';q.setAttribute('aria-label',p.img?'Open photo: '+p.title:p.title);q.appendChild(pic(p));q.addEventListener('click',function(){open(i,q)});g.appendChild(q);g.appendChild(el('p','',[p.title+'.',p.text,p.date].filter(Boolean).join(' ')));grid.appendChild(g)});
 size();new ResizeObserver(size).observe(sp);new IntersectionObserver(function(a,o){if(a[0].isIntersecting){o.disconnect();fill(ring)}},{rootMargin:'700px'}).observe(sp)}).catch(function(){});
/* ---- drag, swipe, wheel sideways, keys, buttons */
var moved=false;
sp.addEventListener('pointerdown',function(e){if(e.button)return;drag={x:e.clientX,y:e.clientY,p:pos,t:performance.now(),lx:e.clientX,id:e.pointerId,ok:e.pointerType==='mouse'};moved=false;vel=0});
addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.id)return;var dx=e.clientX-drag.x,now=performance.now();if(!moved&&Math.abs(dx)>7){moved=true;sp.classList.add('drag')}if(!moved)return;vel=.6*vel+.4*((e.clientX-drag.lx)/Math.max(1,now-drag.t));drag.lx=e.clientX;drag.t=now;pos=drag.p-dx/(ring._w*.62);kick()},{passive:true});
function end(e){if(!drag||e.pointerId!==drag.id)return;drag=null;sp.classList.remove('drag');if(moved){goal=Math.round(pos-clamp(vel*.62,-2,2));kick();setTimeout(function(){moved=false},30)}}
addEventListener('pointerup',end);addEventListener('pointercancel',end);
var wh=0;sp.addEventListener('wheel',function(e){if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();wh+=e.deltaX;if(Math.abs(wh)>50){go(wh>0?1:-1);wh=0}},{passive:false});
sp.addEventListener('keydown',function(e){if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1);else if(e.key==='Enter'||e.key===' ')open(shown,sp);else return;e.preventDefault()});
$('#gnext').onclick=function(){go(1)};$('#gprev').onclick=function(){go(-1)};
$('#gridbtn').onclick=function(){var g=grid.hidden;grid.hidden=!g;sp.hidden=g;sp.style.display=g?'none':'';$('.ctl').style.display=g?'none':'';this.textContent=g?'Back to the wall':'See them all at once';this.setAttribute('aria-pressed',g);if(g)fill(grid);else size()};
/* ---- full screen viewer with zoom */
var pan=$('#pan'),im=$('img',pan),at=0,z=1,px=0,py=0,pts={},d0=0,z0=1,back=null,tapT=0;
function paint(){var mx=pan.clientWidth*(z-1)/2,my=pan.clientHeight*(z-1)/2;px=clamp(px,-mx,mx);py=clamp(py,-my,my);im.style.transform='translate('+px+'px,'+py+'px) scale('+z+')';pan.classList.toggle('big',z>1)}
function show(i){var n=list.length,k=0;i=(i%n+n)%n;while(!list[i].img&&k++<n)i=(i+n-1)%n;at=i;var p=list[i];im.src='i/'+p.img+'.webp'+V;im.alt=p.title+'. '+p.text;im.className=p.kind==='chip'?'round':'';$('p',view).textContent=[p.title+'.',p.text,p.date].filter(Boolean).join(' ');z=1;px=py=0;paint()}
function step(d){var i=at;do{i=(i+d+list.length)%list.length}while(!list[i].img);show(i)}
function open(i,from){if(!list[i].img)return;back=from;view.hidden=false;document.body.style.overflow='hidden';show(i);$('.x',view).focus()}
function shut(){view.hidden=true;document.body.style.overflow='';if(back)back.focus({preventScroll:true})}
function zoom(k){z=clamp(z*k,1,5);paint()}
view.addEventListener('click',function(e){var b=e.target.closest('[data-v]');if(!b)return;({prev:function(){step(-1)},next:function(){step(1)},'in':function(){zoom(1.5)},out:function(){zoom(1/1.5)},close:shut})[b.dataset.v]()});
addEventListener('keydown',function(e){if(view.hidden)return;if(e.key==='Escape')shut();else if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1);else if(e.key==='+'||e.key==='=')zoom(1.4);else if(e.key==='-')zoom(1/1.4);else if(e.key==='Tab'){var f=$$('button',view),a=document.activeElement;if(e.shiftKey&&a===f[0]){f[f.length-1].focus();e.preventDefault()}else if(!e.shiftKey&&a===f[f.length-1]){f[0].focus();e.preventDefault()}}});
pan.addEventListener('wheel',function(e){e.preventDefault();zoom(e.deltaY<0?1.14:1/1.14)},{passive:false});
var go0=null;pan.addEventListener('pointerdown',function(e){pan.setPointerCapture(e.pointerId);pts[e.pointerId]=[e.clientX,e.clientY];var k=Object.keys(pts);go0={x:e.clientX,y:e.clientY,px:px,py:py,m:false};if(k.length===2){var a=pts[k[0]],b=pts[k[1]];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);z0=z;go0.m=true}});
pan.addEventListener('pointermove',function(e){if(!pts[e.pointerId])return;pts[e.pointerId]=[e.clientX,e.clientY];var k=Object.keys(pts);if(k.length===2){var a=pts[k[0]],b=pts[k[1]];z=clamp(z0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0,1,5);paint()}else if(go0){var dx=e.clientX-go0.x,dy=e.clientY-go0.y;if(Math.abs(dx)+Math.abs(dy)>8)go0.m=true;if(z>1){px=go0.px+dx;py=go0.py+dy;paint()}}});
function up(e){if(!pts[e.pointerId])return;delete pts[e.pointerId];if(Object.keys(pts).length||!go0)return;var dx=e.clientX-go0.x;if(!go0.m){var n=performance.now();if(e.pointerType==='mouse'||n-tapT<320){z=z>1?1:2.4;px=py=0;paint();tapT=0}else tapT=n}else if(z<=1.01&&Math.abs(dx)>60)step(dx<0?1:-1);go0=null}
pan.addEventListener('pointerup',up);pan.addEventListener('pointercancel',function(e){delete pts[e.pointerId]});
OD.gallery={get pos(){return pos},get shown(){return shown},get n(){return list.length}};
})();
