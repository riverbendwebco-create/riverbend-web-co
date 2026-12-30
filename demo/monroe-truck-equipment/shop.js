/* Walking the floor: four pictures of one shop, split by distance (tools/monroe/shop.py), each growing by d / (d - c) as the camera moves, so near steel passes by and the far trucks hardly move.
   At the end the picture turns, square by square, into a real Monroe photograph. */
(function(){
'use strict';
var sec=document.getElementById('floor');if(!sec)return;var pin=sec.querySelector('.fl-pin'),L=[].map.call(sec.querySelectorAll('[data-d]'),function(e){return{e:e,d:+e.getAttribute('data-d'),on:true}}),cv=document.getElementById('flCv'),g=cv.getContext('2d'),ph=document.getElementById('flPhoto'),a=sec.querySelector('.fl-a'),b=sec.querySelector('.fl-b'),tag=sec.querySelector('.fl-tag');
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches,W=0,H=0,now=0,cur=-1,raf=0,seen=false,want=false,real=false,VX=.5,VY=.545,END=6.1,mk=document.createElement('canvas'),mg=mk.getContext('2d'),mI=null,tm=document.createElement('canvas'),tg=tm.getContext('2d');
var BAY=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
function C(v){return v<0?0:v>1?1:v}function S(p,q,v){v=C((v-p)/(q-p));return v*v*(3-2*v)}
function load(){if(want)return;want=true;sec.querySelectorAll('img[data-src]').forEach(function(i){i.onload=kick;i.src=i.getAttribute('data-src');i.removeAttribute('data-src')});function ok(){if(ph.naturalWidth>300){real=true;kick()}}ph.addEventListener('load',ok);ph.src=ph.getAttribute('data-real')}
function size(){var r=pin.getBoundingClientRect();W=r.width;H=r.height;cv.width=Math.round(W);cv.height=Math.round(H);cur=-1;kick()}
function kick(){if(seen&&!raf)raf=requestAnimationFrame(tick)}
function tick(){raf=0;var r=sec.getBoundingClientRect(),w=calm?.12:C(-r.top/Math.max(1,r.height-H)),d=w-now;now=Math.abs(d)<.0004?w:now+d*.16;draw(now);if(now!==w)kick()}
function draw(p){cur=p;var c=END*(.10+.90*S(0,.80,p)),k=Math.max(W/1760,H/1100)*1.02,ax=1760*VX,ay=1100*VY,vx=W/2,vy=H*VY;if(1100*k-ay*k<H-vy)vy=H-(1100-ay)*k;if(vy-ay*k>0)vy=ay*k;
 var yaw=W<H?1760*k*.235*(1-S(.06,.70,p)):W*.03*(1-S(0,.7,p));vx+=yaw;
 L.forEach(function(l){var q=l.d-c,sc=q>.05?l.d/q:99,on=sc<8.5;if(on!==l.on){l.on=on;l.e.style.visibility=on?'visible':'hidden'}if(!on)return;var s=k*sc/(l.d>20?1:1);l.e.style.transform='translate3d('+(vx-ax*s).toFixed(1)+'px,'+(vy-ay*s).toFixed(1)+'px,0) scale('+s.toFixed(4)+')';l.e.style.opacity=(1-S(4.6,8.2,sc)).toFixed(3)});
 var m=real?S(.74,.93,p):0;if(m>0)photo(m);else if(cv._u){g.clearRect(0,0,W,H);cv._u=false}
 var A=S(.00,.05,p+.04)*(1-S(.50,.62,p)),Bb=real?S(.86,.94,p):0;a.style.opacity=A.toFixed(3);a.style.visibility=A>.01?'visible':'hidden';b.style.opacity=Bb.toFixed(3);b.style.visibility=Bb>.01?'visible':'hidden';tag.textContent=m>.5?'Actual photo from Monroe Truck Equipment':'Illustrative shop, modeled for this demo. Not a Monroe facility.'}
function photo(m){cv._u=true;var iw=ph.naturalWidth,ih=ph.naturalHeight,z=1.10-.10*m,s=Math.max(W/iw,H/ih)*z,x=(W-iw*s)/2,y=(H-ih*s)/2;if(m>=1){g.clearRect(0,0,W,H);g.drawImage(ph,x,y,iw*s,ih*s);return}var px=W<760?4:6,w=Math.ceil(W/px),h=Math.ceil(H/px);if(mk.width!==w||mk.height!==h||!mI){mk.width=w;mk.height=h;mI=mg.createImageData(w,h)}var d=mI.data,i=3,al=m*1.7;for(var yy=0;yy<h;yy++)for(var xx=0;xx<w;xx++){var e=Math.hypot((xx/w-.5)*1.2,yy/h-.54);d[i]=al-e>(BAY[((yy&7)<<3)+(xx&7)]+.5)/64?255:0;i+=4}mg.putImageData(mI,0,0);if(tm.width!==cv.width||tm.height!==cv.height){tm.width=cv.width;tm.height=cv.height}tg.globalCompositeOperation='source-over';tg.clearRect(0,0,W,H);tg.drawImage(ph,x,y,iw*s,ih*s);tg.globalCompositeOperation='destination-in';tg.imageSmoothingEnabled=false;tg.drawImage(mk,0,0,w*px,h*px);g.clearRect(0,0,W,H);g.drawImage(tm,0,0)}
new IntersectionObserver(function(e){if(e[e.length-1].isIntersecting)load()},{rootMargin:'160% 0px'}).observe(sec);
new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;kick()},{rootMargin:'5% 0px'}).observe(sec);
addEventListener('scroll',function(){if(seen)kick()},{passive:true});var t;addEventListener('resize',function(){clearTimeout(t);t=setTimeout(function(){var r=pin.getBoundingClientRect();if(Math.abs(r.width-W)>1||Math.abs(r.height-H)>90)size()},140)});
if(calm)sec.classList.add('still');size();window.FLOOR={at:function(q){return sec.offsetTop+(sec.offsetHeight-H)*q},get real(){return real}};
})();
