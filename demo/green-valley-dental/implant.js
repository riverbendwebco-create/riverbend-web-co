/* Dental implant: three rendered parts that slide along one axis with the scroll (tools/dental/implant.py). The camera has no perspective, so the parts always line up exactly.
   Everything is worked out from the scroll position alone: stop and it stops, scroll back and it goes back. No WebGL, no video. */
(function(){
'use strict';
var sec=document.getElementById('implant');if(!sec)return;
var cv=document.getElementById('impCv'),g=cv.getContext('2d'),pin=sec.querySelector('.imp-pin'),cards=[].slice.call(sec.querySelectorAll('.imp-part')),lines=[].slice.call(sec.querySelectorAll('.imp-ln')),fin=sec.querySelector('.imp-fin'),head=sec.querySelector('.imp-head'),mb=document.querySelector('.mbar'),
 calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,B='img/implant/',V='?v=3',N=24,EL=13*Math.PI/180,CE=Math.cos(EL),SE=Math.sin(EL),
 /* crop windows in millimeters: center up the tooth, width, height */
 P={crown:{z:3.6,w:12.4,h:11,f:[]},abut:{z:.1,w:6.4,h:9.6,f:[]},fix:{z:-5.6,w:5.8,h:13.4,f:[]}},SEAT=1.98,JW=46,JH=28,JZ=-3.6,jaw=null,W=0,H=0,D=1,raf=0,want=false,cur=-1,seen=false,top0=0;
function C(v,a,b){return v<a?a:v>b?b:v}function S(a,b,v){v=C((v-a)/(b-a),0,1);return v*v*(3-2*v)}
function pad(n){return n<10?'0'+n:''+n}
function load(){if(want)return;want=true;var q=[],i,s;[12,4,2,1].forEach(function(st){for(i=0;i<N;i+=st)['crown','abut','fix'].forEach(function(k){if(q.indexOf(k+i)<0){q.push(k+i);s=new Image();s.decoding='async';s.onload=function(im,k,i){return function(){P[k].f[i]=im;kick()}}(s,k,i);s.src=B+k+pad(i)+'.webp'+V}})});var j=new Image();j.onload=function(){jaw=j;kick()};j.src=B+'jaw.webp'+V}
function near(k,i,d){var f=P[k].f,n;for(n=0;n<N;n++){var j=i+n*d;if(j>=0&&j<N&&f[j])return f[j];j=i-n*d;if(j>=0&&j<N&&f[j])return f[j]}return null}
function part(k,x,y,s,fr,clip){var p=P[k],i=Math.floor(fr),t=fr-i,a=near(k,i,1),b=t>.02&&p.f[i+1]&&p.f[i]?p.f[i+1]:null,w=p.w*s,h=p.h*s,X=x-w/2,Y=y-p.z*CE*s-h/2;if(!a)return;if(clip){g.save();clip();g.clip()}g.drawImage(a,X,Y,w,h);if(b){g.globalAlpha=t;g.drawImage(b,X,Y,w,h);g.globalAlpha=1}if(clip)g.restore()}
function build(){var r=pin.getBoundingClientRect();W=r.width;H=r.height;D=Math.min(window.devicePixelRatio||1,W<700?2:1.75);cv.width=Math.round(W*D);cv.height=Math.round(H*D);cur=-1;kick()}
function prog(){if(calm)return .45;var r=sec.getBoundingClientRect();return C(-r.top/Math.max(1,r.height-H),0,1)}
function draw(){raf=0;if(!W)return;var p=prog();if(p===cur&&seen)return;cur=p;
 var wide=W>860||(W>620&&W>H),nav=wide?122:112,sep=S(.05,.33,p)*(1-S(.56,.77,p)),end=S(.78,.92,p),fr=(N-1)*S(0,.77,p),y0=wide?nav+8:head.offsetTop+head.offsetHeight+6,bar=wide&&mb?mb.offsetHeight:0,free=wide?H-nav-34-bar:Math.max(150,H-y0-(W<600?258:300)),
  sA=free/25.5,sX=free/33.4,s=sA+(sX-sA)*sep,cx=wide?W*.5:W*.5;
 var fE=H-nav-fin.offsetHeight-(W<600?128:160),sJ=wide?Math.min((H-nav-bar)/26,W*.72/JW):Math.max(W/JW,fE/25.5),cxJ=wide?W*.64:W*.5;s=s+(sJ-s)*end;cx=cx+(cxJ-cx)*end;
 var up=5.6*sep,dn=5.1*sep,hi=(SEAT+7.6+up)*CE+1.2,lo=(-11.5-dn)*CE,mid=(hi+lo)/2,cy=y0+free/2+mid*s,cyJ=nav+(wide?Math.max(0,(H-nav-bar-25*sJ)*.5):0)+(14+JZ*CE)*sJ;cy=cy+(cyJ-cy)*end;
 g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.imageSmoothingQuality='high';
 if(end>0&&jaw){g.globalAlpha=end;g.drawImage(jaw,cx-JW*s/2,cy-JZ*CE*s-JH*s/2,JW*s,JH*s);g.globalAlpha=1}
 var on=1-S(.55,1,end);if(on>0){g.globalAlpha=1;var yF=cy+dn*CE*s,yA=cy-SEAT*CE*s,yC=cy-(SEAT+up)*CE*s,tight=1-sep,R=(1.56+.42*S(.86,1,tight))*s;
  /* soft shadow so the parts sit in the room */
  if(sep<.99||1){var sh=g.createRadialGradient(cx,0,0,cx,0,6.2*s);sh.addColorStop(0,'rgba(30,58,44,'+(.17*on*(1-end)).toFixed(3)+')');sh.addColorStop(1,'rgba(30,58,44,0)');g.save();g.translate(0,yF+12.2*CE*s);g.scale(1,.15);g.fillStyle=sh;g.fillRect(cx-7*s,-7*s,14*s,14*s);g.restore()}
  if(end>0){g.save();g.globalAlpha=on}
  part('fix',cx,yF,s,fr);part('abut',cx,yA,s,fr);
  /* the front of the screw's opening is drawn again over the connector, so it really goes in */
  if(sep<.96)part('fix',cx,yF,s,fr,function(){g.beginPath();g.moveTo(cx-4*s,yF);g.lineTo(cx-R,yF);g.ellipse(cx,yF,R,R*SE,0,Math.PI,0,true);g.lineTo(cx+4*s,yF);g.lineTo(cx+4*s,yF+16*s);g.lineTo(cx-4*s,yF+16*s);g.closePath()});
  part('crown',cx,yC,s,fr);if(end>0)g.restore()}
 /* words */
 var o=[S(.10,.19,p),S(.19,.28,p),S(.28,.37,p)],out=1-S(.55,.63,p),ys=[cy-(SEAT+up+3.8)*CE*s,cy-(SEAT+.6)*CE*s,cy+(dn+5.6)*CE*s],rx=[5.4,2.5,2.4],act=p<.24?0:p<.35?1:2;
 cards.forEach(function(c,i){var a=o[i]*out;if(!wide)a=out*(i===act?S(.07,.12,p):0);c.style.opacity=a.toFixed(3);c.style.visibility=a>.01?'visible':'hidden';if(wide){c.style.transform='translate3d(0,'+(ys[i]).toFixed(1)+'px,0) translateY(-50%)';var L=lines[i],x0=cx+(rx[i]+.8)*s,x1=c.offsetLeft-18;L.style.opacity=a.toFixed(3);L.style.transform='translate3d('+x0.toFixed(1)+'px,'+ys[i].toFixed(1)+'px,0) scaleX('+(Math.max(0,x1-x0)*o[i]/100).toFixed(4)+')'}else c.style.transform='none'});
 var f=S(.86,.95,p);fin.style.opacity=f.toFixed(3);fin.style.visibility=f>.01?'visible':'hidden';var hh=1-S(.79,.86,p);head.style.opacity=hh.toFixed(3);head.style.visibility=hh>.01?'visible':'hidden'}
function kick(){if(!raf)raf=requestAnimationFrame(function(){cur=-1;draw()})}
function scroll(){if(seen&&!raf)raf=requestAnimationFrame(draw)}
if(calm)sec.classList.add('imp-still');
if('IntersectionObserver' in window){new IntersectionObserver(function(e){if(e[0].isIntersecting)load()},{rootMargin:'150% 0px'}).observe(sec);new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;if(seen)kick()},{rootMargin:'10% 0px'}).observe(sec)}else{load();seen=true}
addEventListener('scroll',scroll,{passive:true});var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){var r=pin.getBoundingClientRect();if(Math.abs(r.width-W)>1||Math.abs(r.height-H)>90)build()},120)});
build();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(kick);
})();
