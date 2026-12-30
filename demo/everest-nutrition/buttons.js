/* Liquid buttons. One small script for every call to action: the edge reaches for the pointer, a dark pool opens where it touches, a ring runs out to the rim
   and the rim settles again. Drawn as one SVG behind the words, made the first time a button is touched. Nothing runs while nobody is touching a button.
   The words, the link and the size of the clickable area never change, and the click itself is never held back. */
/* Here the liquid takes the color of the drink picked last: --fl1 the bright rim, --fl2 and --fl3 the deep body that white words stay readable on (set in site.js). */
(function(){
var NS='http://www.w3.org/2000/svg',PAD=16,N=72,live=[],raf=0,uid=0,last=0;
if(!window.PointerEvent||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
var SEL='.btn.pri,.cartbtn,.card .add:not([disabled]),.addbtn';
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function make(b){
 var id='lq'+(++uid),go=true,s=el('svg',{'class':'lq','aria-hidden':'true',focusable:'false'}),df=el('defs',{},s),cp=el('clipPath',{id:id+'c'},df),
  g1=el('radialGradient',{id:id+'p'},df),g2=el('linearGradient',{id:id+'e',x1:0,y1:0,x2:0,y2:1},df);
 [['0','var(--fl2)'],['.6','var(--fl2)'],['1','var(--fl3)']].forEach(function(q){el('stop',{offset:q[0]},g1).style.stopColor=q[1]});
 var g3=el('radialGradient',{id:id+'g'},df);[[0,.30],[.45,.17],[1,0]].forEach(function(q){el('stop',{offset:q[0],'stop-color':'#ffffff','stop-opacity':q[1]},g3)});
 [['0','#fff'],['.34','var(--fl1)'],['1','var(--fl1)']].forEach(function(q){el('stop',{offset:q[0]},g2).style.stopColor=q[1]});
 var o={b:b,s:s,go:go,cp:el('path',{},cp),body:el('path',{fill:'var(--fl2)'},s)},g=el('g',{'clip-path':'url(#'+id+'c)'},s);
 o.pool=el('circle',{fill:'url(#'+id+'p)'},g);o.r1=el('circle',{fill:'none',stroke:'var(--fl1)','stroke-width':2.2},g);o.r2=el('circle',{fill:'none',stroke:'#fff','stroke-width':1.1},g);
 o.gl=el('ellipse',{fill:'url(#'+id+'g)'},g);o.edge=el('path',{fill:'none','stroke-width':1.6},s);o.rim=el('path',{fill:'none',stroke:'url(#'+id+'e)','stroke-width':2.4},s);
 o.d=new Float32Array(N);o.v=new Float32Array(N);o.x=o.y=o.tx=o.ty=0;o.fill=0;o.in=false;o.t=9;o.sq=0;o.sv=0;
 b.insertBefore(s,b.firstChild);b._lq=o;return o}
function fit(o){var w=o.b.offsetWidth,h=o.b.offsetHeight;if(w===o.w&&h===o.h)return;o.w=w;o.h=h;var r=Math.min(8,h/2),x0=.8,X=w-.8,Y=h-.8,a=X-x0-2*r,c=Y-x0-2*r,q4=Math.PI*r/2,per=2*(a+c)+4*q4,i;o.per=per;o.P=[];
 o.s.setAttribute('viewBox',[-PAD,-PAD,w+2*PAD,h+2*PAD].join(' '));o.s.style.width=w+2*PAD+'px';o.s.style.height=h+2*PAD+'px';
 var seg=[[a,x0+r,x0,1,0,0,-1],[q4,X-r,x0+r,-90],[c,X,x0+r,0,1,1,0],[q4,X-r,Y-r,0],[a,X-r,Y,-1,0,0,1],[q4,x0+r,Y-r,90],[c,x0,Y-r,0,-1,-1,0],[q4,x0+r,x0+r,180]];
 for(i=0;i<N;i++){var q=i/N*per,k=0;while(k<7&&q>seg[k][0]){q-=seg[k][0];k++}var g=seg[k];if(g.length>5)o.P.push([g[1]+g[3]*q,g[2]+g[4]*q,g[5],g[6]]);else{var t=g[3]*Math.PI/180+q/r;o.P.push([g[1]+Math.cos(t)*r,g[2]+Math.sin(t)*r,Math.cos(t),Math.sin(t)])}}}
function step(o,dt){var i,n=Math.max(1,Math.ceil(dt/.008)),h=dt/n,sig=o.h*.42,R=o.t*o.w*1.9;
 while(n--){o.x+=(o.tx-o.x)*Math.min(1,h*16);o.y+=(o.ty-o.y)*Math.min(1,h*16);
  for(i=0;i<N;i++){var p=o.P[i],dx=o.x-p[0],dy=o.y-p[1],q=dx*dx+dy*dy,near=o.in?Math.exp(-q/(2*sig*sig)):0,out=dx*p[2]+dy*p[3],want=near*Math.max(-2,Math.min(11,8.5+out*.3)),l=o.d[(i+N-1)%N],r=o.d[(i+1)%N];
   if(o.t<.7){var e=Math.sqrt((o.cx-p[0])*(o.cx-p[0])+(o.cy-p[1])*(o.cy-p[1]))-R;if(e*e<260)o.v[i]+=h*1150*(1-o.t/.7)*o.k}
   o.v[i]+=h*((want-o.d[i])*230+(l+r-2*o.d[i])*250-o.v[i]*12.5)}
  for(i=0;i<N;i++)o.d[i]=Math.max(-5,Math.min(13,o.d[i]+o.v[i]*h));
  o.t+=h;o.sv+=h*(((o.down?-.03:0)-o.sq)*420-o.sv*24);o.sq+=o.sv*h;o.fill+=((o.in?1:0)-o.fill)*Math.min(1,h*(o.in?9:6))}}
function draw(o){var i,p,q,X=[],D='',f=o.fill,far=Math.hypot(Math.max(o.cx,o.w-o.cx),Math.max(o.cy,o.h-o.cy))+14,e=1-Math.pow(1-Math.min(1,o.t/.42),3);
 for(i=0;i<N;i++){p=o.P[i];X.push([p[0]+p[2]*o.d[i],p[1]+p[3]*o.d[i]])}
 for(i=0;i<N;i++){p=X[i];q=X[(i+1)%N];var m=((p[0]+q[0])/2).toFixed(2)+' '+((p[1]+q[1])/2).toFixed(2);D+=i?'Q'+p[0].toFixed(2)+' '+p[1].toFixed(2)+' '+m:'M'+m}D+='Q'+X[0][0].toFixed(2)+' '+X[0][1].toFixed(2)+' '+((X[0][0]+X[1][0])/2).toFixed(2)+' '+((X[0][1]+X[1][1])/2).toFixed(2)+'Z';
 ['body','cp','edge','rim'].forEach(function(k){o[k].setAttribute('d',D)});
 function at(c,v){for(var k in v)c.setAttribute(k,typeof v[k]==='number'?v[k].toFixed(2):v[k])}
 at(o.pool,{cx:o.cx,cy:o.cy,r:Math.max(0,far*(o.in?Math.max(e,f>.9?1:0):1)),opacity:o.in?1:Math.max(0,f*1.15)});
 var R=o.t*o.w*1.9;at(o.r1,{cx:o.cx,cy:o.cy,r:R,opacity:Math.max(0,.75*(1-o.t/.62))});at(o.r2,{cx:o.cx,cy:o.cy,r:Math.max(0,R-11),opacity:Math.max(0,.6*(1-o.t/.5))});
 at(o.gl,{cx:o.x-o.h*.1,cy:Math.min(o.h*.34,o.y-o.h*.12),rx:o.h*1.35,ry:o.h*.5,opacity:f});at(o.rim,{opacity:Math.min(1,f*1.3)});at(o.edge,{stroke:'var(--fl2)',opacity:Math.max(0,.9*(1-f*1.2))});
 o.s.style.transform='scale('+(1+o.sq).toFixed(4)+')';o.b.classList.toggle('lqd',o.in?e>.36||f>.9:f>.6)}
function loop(now){raf=0;var dt=Math.min(.034,Math.max(.001,(now-last)/1000));last=now;live=live.filter(function(o){if(!o.b.isConnected)return false;if(o.s.parentNode!==o.b)o.b.insertBefore(o.s,o.b.firstChild);step(o,dt);draw(o);var m=0;for(var i=0;i<N;i++)m=Math.max(m,Math.abs(o.d[i]),Math.abs(o.v[i])*.05);
  if(o.in||o.down||o.fill>.004||m>.06||o.t<.7){if(o.in&&!o.touch&&o.t>.9&&Math.abs(o.tx-o.x)+Math.abs(o.ty-o.y)<.2&&vmax(o)<.4&&o.fill>.996){o.idle=true;return false}return true}
  o.b.classList.remove('lqon','lqd');o.s.style.display='none';return false});if(live.length)kick()}
function vmax(o){var m=0;for(var i=0;i<N;i++)m=Math.max(m,Math.abs(o.v[i]));return m}
function kick(){if(!raf)raf=requestAnimationFrame(loop)}
function wake(o){o.idle=false;if(live.indexOf(o)<0){if(!live.length)last=performance.now();live.push(o)}kick()}
function spot(o,e){var r=o.b.getBoundingClientRect();o.tx=e.clientX-r.left;o.ty=e.clientY-r.top}
function ring(o,k){o.cx=o.tx;o.cy=o.ty;o.t=0;o.k=k}
function find(e){var t=e.target;return t&&t.closest?t.closest(SEL):null}
function open(b,e){var o=b._lq||make(b);if(o.s.parentNode!==b)b.insertBefore(o.s,b.firstChild);o.s.style.display='';fit(o);spot(o,e);if(!o.in&&o.fill<.02){o.x=o.tx;o.y=o.ty}b.classList.add('lqon');return o}
document.addEventListener('pointerover',function(e){if(e.pointerType==='touch')return;var b=find(e);if(!b||(e.relatedTarget&&b.contains(e.relatedTarget)))return;var o=open(b,e);o.touch=false;if(!o.in){o.in=true;ring(o,.55)}wake(o);draw(o)});
document.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var b=find(e),o=b&&b._lq;if(o&&o.in){spot(o,e);wake(o)}},{passive:true});
document.addEventListener('pointerout',function(e){var b=find(e),o=b&&b._lq;if(!o||(e.relatedTarget&&b.contains(e.relatedTarget)))return;if(e.pointerType!=='touch'){o.in=o.down=false;wake(o)}});
document.addEventListener('pointerdown',function(e){var b=find(e);if(!b||e.button>0)return;var o=open(b,e);if(e.pointerType==='touch'||!o.in){o.touch=e.pointerType==='touch';o.x=o.tx;o.y=o.ty}o.in=o.down=true;ring(o,1);wake(o);draw(o)},{passive:true});
function up(e){document.querySelectorAll('.lqon').forEach(function(b){var o=b._lq;if(!o||!o.down)return;o.down=false;if(o.touch){clearTimeout(o.tm);o.tm=setTimeout(function(){o.in=false;wake(o)},e.type==='pointercancel'?0:260)}wake(o)})}
addEventListener('pointerup',up,{passive:true});addEventListener('pointercancel',up,{passive:true});
addEventListener('pageshow',function(e){if(e.persisted)document.querySelectorAll('.lqon').forEach(function(b){var o=b._lq;if(o){o.in=o.down=false;wake(o)}})});
})();
