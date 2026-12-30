/* Walking into the finished home. The front of each home is cut into pictures by distance (tools/homes/entry.py): plants, porch, planters, the wall with the doorway open, the door itself,
   and behind it the room (tools/homes/inside.py). One camera walks toward the door, and every picture grows by its own true distance, d / (d - c), so near things pass by and far things barely move.
   Only the scroll moves the camera. Stop and it stops, go back and it goes back. */
(function(){
'use strict';
var R=document.documentElement,sec=document.getElementById('walkin'),pin=document.getElementById('wkp'),box=document.getElementById('wks');if(!sec||!window.WH)return;
var P='/demo/wausau-homes-preview/',V=((document.currentScript||{}).src||'').split('?')[1]||'',flat=R.classList.contains('flat'),D=null,id=null,L=[],W=0,H=0,raf=0,seen=false,cur=-1,now=0,want=0,loaded=false,ready=false;
var a=sec.querySelector('.wkt.a'),b=sec.querySelector('.wkt.b'),shade=sec.querySelector('.wkd');
var END=1.24,IN=1.02,DR=3.19,DN=1.95,DIST={plant:.50,post:.66,pot:.84,wall:1};
function C(v){return v<0?0:v>1?1:v}function S(p,q,v){v=C((v-p)/(q-p));return v*v*(3-2*v)}
function el(k,src,w,h,css){var e=document.createElement('div');e.className='wl '+k;e.style.width=w+'px';e.style.height=h+'px';if(src){var i=new Image();i.decoding='async';i.alt='';i.width=w;i.height=h;i.src=src;e.appendChild(i)}if(css)e.style.cssText+=css;return e}
function src(n){return P+'img/in/'+id+'_'+n+'.webp?'+V}
function make(){ /* back to front */
  box.textContent='';L=[];var q=D[id],w=q.w,h=q.h,o=q.o,ow=o[2]-o[0],oh=o[3]-o[1];
  function add(k,e,d){box.appendChild(e);var l={k:k,e:e,d:d,on:true};L.push(l);return l}
  var room=id==='modern'?'/demo/home-design-construction/img/m_hall.webp':src('room');add('room',el('room',room,1600,1067),DR);if(id!=='modern')add('near',el('near',src('near'),1600,1067),DN);
  /* the doorway: dim until the door lets the light out, with the leaves on their hinges */
  var f=el('gate',null,w,h),g=document.createElement('div');g.className='wg';g.style.cssText='left:'+o[0]+'px;top:'+o[1]+'px;width:'+ow+'px;height:'+oh+'px';var dim=document.createElement('i');dim.className='dim';g.appendChild(dim);var leaves=[];
  function leaf(n,x,lw,left){var e=document.createElement('div');e.className='lf';e.style.cssText='left:'+x+'px;width:'+(lw+.6)+'px;height:'+oh+'px;transform-origin:'+(left?0:100)+'% 50%;background-image:url('+src(n)+')';var s=document.createElement('i');e.appendChild(s);g.appendChild(e);leaves.push({e:e,s:s,l:left})}
  if(q.s){leaf('dl',0,q.s-o[0],true);leaf('dr',q.s-o[0],o[2]-q.s,false)}else leaf('d'+q.g,0,ow,q.g==='l');
  f.appendChild(g);var G=add('gate',f,1);G.g=g;G.leaves=leaves;G.dim=dim;G.two=!!q.s;
  add('wall',el('wall',src('wall'),w,h),1);if(q.pot)add('pot',el('pot',src('pot'),w,h),DIST.pot);add('post',el('post',src('post'),w,h),DIST.post);if(q.pl)add('plant',el('plant',src('plant'),w,h),DIST.plant);
  Promise.all([].map.call(box.querySelectorAll('img'),function(i){return i.decode?i.decode().catch(function(){}):0})).then(function(){ready=true;box.classList.add('on');kick()});size();
}
function size(){var r=pin.getBoundingClientRect();W=r.width;H=r.height;cur=-1;kick()}
function kick(){if(!raf&&seen)raf=requestAnimationFrame(frame)}
function aim(){if(flat)return 0;var r=sec.getBoundingClientRect();return C(-r.top/Math.max(1,r.height-H))}
function frame(){raf=0;want=aim();var d=want-now;now=Math.abs(d)<.0004?want:now+d*.17;if(now!==cur)draw(now);if(now!==want)kick()}
function draw(p){cur=p;if(!W||!id||!L.length)return;var q=D[id],o=q.o,c=END*S(.05,.93,p)*1,ax=(o[0]+o[2])/2,ay=o[1]+(o[3]-o[1])*.44,vx=W/2;
  /* the photo starts filling the screen as it was framed, and the camera lines up with the door as it comes closer */
  var k=Math.max(W/q.w,H/q.h),t=S(0,.42,c),fx=Math.max(W-q.w*k,Math.min(0,W/2-ax*k))+ax*k,fy0=Math.max(H-q.h*k,Math.min(0,H*.5-ay*k))+ay*k,vy=fy0+(H*.5-fy0)*t;vx=fx+(W/2-fx)*t;
  var open=S(.26,.74,c),ry=id==='modern'?560:528,cover=Math.max(W/1600,vy/ry,(H-vy)/(1067-ry)),ws=k/Math.max(.02,1-c),
   /* the room always reaches past the doorway, and past the screen once the doorway is wider than the screen */
   hx=Math.min(W/2+Math.abs(vx-W/2),Math.max(ax-o[0],o[2]-ax)*ws+4),ht=Math.min(vy,(ay-o[1])*ws+4),hb=Math.min(H-vy,(o[3]-ay)*ws+4),need=Math.max(hx/800,ht/ry,hb/(1067-ry))*1.012,
   rm=function(e){var g=cover*1.02*(DR-.82)/(DR-e);return g},g0=rm(c),z=cover*.05,h=C(.5+.5*(g0-need)/z),rc=need*(1-h)+g0*h+z*h*(1-h),rin=rm(IN);
  L.forEach(function(l){var s,x,y,al=1,show=true;
    if(l.k==='room'||l.k==='near'){s=l.k==='room'?rc:rc*((DN-IN)/(DN-c))/((DR-IN)/(DR-c));x=vx-800*s;y=vy-ry*s;show=c>.2;}
    else{var g=l.d-c;if(g<=.035)show=false;else{s=k*l.d/g;x=vx-ax*s;y=vy-ay*s;var m=l.d/g;al=l.k==='wall'||l.k==='gate'?1:1-S(3.2,6.5,m);if(al<=.004)show=false;
      if((l.k==='wall'||l.k==='gate')&&(o[2]-o[0])*s*.985>W&&(o[3]-o[1])*s*.985>H&&x+o[0]*s<=0&&y+o[1]*s<=0&&x+o[2]*s>=W&&y+o[3]*s>=H)show=false}}
    if(show!==l.on){l.on=show;l.e.style.visibility=show?'visible':'hidden'}if(!show)return;l.e.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) scale('+s.toFixed(5)+')';if(l.al!==al){l.al=al;l.e.style.opacity=al.toFixed(3)}
    if(l.k==='gate'){var K=Math.max(210,1750*(1-c));l.g.style.perspective=K.toFixed(0)+'px';l.g.style.perspectiveOrigin=(ax-o[0])+'px '+(ay-o[1])+'px';l.leaves.forEach(function(v){var th=open*(l.two?86:80);v.e.style.transform='rotateY('+(v.l?th:-th).toFixed(2)+'deg)';v.s.style.opacity=(.62*Math.sin(th*Math.PI/180)).toFixed(3)});l.dim.style.opacity=(.62*(1-S(.05,.9,open))).toFixed(3)}});
  menu(p);var A=1-S(.10,.24,p),B=S(.90,.98,p);a.style.opacity=A.toFixed(3);a.style.visibility=A>.01?'visible':'hidden';a.style.transform='translateY('+((1-A)*-14).toFixed(1)+'px)';b.style.opacity=B.toFixed(3);b.style.visibility=B>.01?'visible':'hidden';b.style.transform='translateY('+((1-B)*16).toFixed(1)+'px)';shade.style.opacity=Math.max(A,B).toFixed(3)}
var links=[].slice.call(document.querySelectorAll('.links a[data-t]'));function menu(p){if(!seen||p<=.002||p>=.999)return;links.forEach(function(a){a.classList.toggle('on',a.textContent.trim()==='Interiors')})}
/* which home, and only when the visitor gets near it */
function pick(){var h=R.classList.contains('film-modern')?'modern':R.classList.contains('home')?WH.home:null;sec.hidden=!h;if(h!==id){id=h;ready=false;loaded=false;box.classList.remove('on');box.textContent='';L=[];now=want=0;cur=-1}if(h){size();near()}}
function near(){if(!id||loaded)return;var t=sec.getBoundingClientRect().top;if(t<innerHeight*3.2){loaded=true;(D?Promise.resolve(D):fetch(P+'data/entry.json?'+V).then(function(r){return r.json()})).then(function(j){D=j;if(id&&D[id]){make();seen=true;kick()}}).catch(function(){sec.hidden=true})}}
if(flat)sec.classList.add('still');
new MutationObserver(pick).observe(R,{attributes:true,attributeFilter:['class']});
addEventListener('scroll',function(){if(!id)return;near();var r=sec.getBoundingClientRect();seen=r.top<innerHeight*1.2&&r.bottom>-innerHeight*.2;if(seen)kick()},{passive:true});
var rw=0;addEventListener('resize',function(){if(sec.hidden)return;if(innerWidth===rw&&Math.abs(pin.clientHeight-H)<90)return;rw=innerWidth;size();draw(aim())});
/* "Interiors" and "Walk inside" both come here */
window.WALK={go:function(q){var y=pageYOffset+sec.getBoundingClientRect().top+(sec.offsetHeight-innerHeight)*(q||0);return y},get c(){return cur},get ready(){return ready}};
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('a[data-t],button[data-t]');if(!t||sec.hidden||+t.getAttribute('data-t')<13)return;e.preventDefault();e.stopImmediatePropagation();var d=document.getElementById('drawer');if(d&&!d.hidden){d.hidden=true;document.body.style.overflow=''}var y0=pageYOffset,y=window.WALK.go(0),t0=0;if(flat){scrollTo(0,y);return}(function g(n){if(!t0)t0=n;var u=C((n-t0)/1200);scrollTo(0,y0+(y-y0)*(u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2));if(u<1)requestAnimationFrame(g)})(performance.now())},true);
pick();
})();
