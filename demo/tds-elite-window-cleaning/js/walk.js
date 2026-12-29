/* Walk around the house. The moving shots are pre-rendered frames of one 3D scene along one camera path (tools/tds).
   At each window the camera stops on three matching plates (dirty, soapy, clean); the clean plate is only shown where
   the rubber blade has been, worked out in the window's own metres and projected with that shot's camera. */
(function(){
var B='/demo/tds-elite-window-cleaning/img/walk/',V='?v=3',C=TD.clamp,SS=TD.ss,STOPS=[33,63,93],LAST=113,EVERY=2;
/* timeline: leg, window, leg, window, leg, window, leg */
var T=[0,.15,.33,.46,.64,.76,.91,1];
var GEO=/*GEO*/{"w":[{"panes":[[[0.24864,0.1616],[0.49289,0.14007],[0.49271,0.82265],[0.2424,0.8098],0.995,1.45],[[0.50844,0.1387],[0.78155,0.11463],[0.78937,0.83788],[0.50866,0.82347],0.995,1.45]]},{"panes":[[[0.21002,0.15325],[0.76153,0.17846],[0.76659,0.78777],[0.20404,0.80321],2.19,1.39]]},{"panes":[[[0.27677,0.15035],[0.49083,0.14199],[0.49086,0.85028],[0.27735,0.84181],1.165,2.11],[[0.50214,0.14155],[0.72747,0.13275],[0.72685,0.85965],[0.50213,0.85073],1.165,2.11]]}],"t":[{"panes":[[[0.08188,0.34263],[0.48802,0.33953],[0.4878,0.64272],[0.07437,0.64138],0.995,1.45],[[0.51289,0.33934],[0.93194,0.33614],[0.93995,0.64417],[0.51313,0.6428],0.995,1.45]]},{"panes":[[[0.05397,0.34809],[0.93648,0.3521],[0.943,0.63116],[0.04716,0.63292],2.19,1.39]]},{"panes":[[[0.06533,0.33103],[0.48218,0.32912],[0.48201,0.71284],[0.06122,0.71093],1.165,2.11],[[0.50388,0.32902],[0.92959,0.32707],[0.93373,0.71489],[0.50391,0.71294],1.165,2.11]]}]}/*END*/;
var TOOL=/*TOOL*/{"q1":{"row":0.1501,"w":1.045},"q2":{"row":0.1499,"w":0.536},"q3":{"row":0.0412,"w":1.214}}/*END*/;
function hom(q,w,h){ /* metres on the pane (x right, y down) to 0..1 of the picture */
 var x0=q[0][0],y0=q[0][1],x1=q[1][0],y1=q[1][1],x2=q[2][0],y2=q[2][1],x3=q[3][0],y3=q[3][1],dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,d=dx1*dy2-dx2*dy1,g=(dx3*dy2-dx2*dy3)/d,k=(dx1*dy3-dx3*dy1)/d,a=x1-x0+g*x1,b=x3-x0+k*x3,e=y1-y0+g*y1,f=y3-y0+k*y3;
 return function(x,y){var u=x/w,v=y/h,z=g*u+k*v+1;return[(a*u+b*v+x0)/z,(e*u+f*v+y0)/z]}}
function noise(i,s){var n=Math.sin(i*12.9898+s*78.233)*43758.5453;return n-Math.floor(n)}
function ez(a,b,v){v=C((v-a)/(b-a),0,1);return v<.12?v*v/.2112:v>.88?1-(1-v)*(1-v)/.2112:(v-.06)/.88}
TD.Walk=function(sec,cv){
 var g=cv.getContext('2d'),W=1,H=1,kind='',im={},run=false,win=[],fit,soft=null,tools={},shad={},busy=0,queue=[],api={done:0,ready:false},lay=document.createElement('canvas'),lg=lay.getContext('2d');
 function url(k){return B+kind+'/'+k+'.webp'+V}
 function get(k){if(im[k])return im[k];var o=im[k]={ok:false};o.p=new Promise(function(res){var i=new Image();i.decoding='async';i.onload=function(){(i.decode?i.decode():Promise.resolve()).catch(function(){}).then(function(){o.img=i;o.ok=true;res(o);api.dirty=true})};i.onerror=function(){o.bad=true;res(o)};i.src=url(k)});return o}
 function pad(n){return('00'+n).slice(-3)}
 function name(n){var s=STOPS.indexOf(n);if(s<0&&EVERY===2&&n%2)n=n-1;return s<0?'m'+pad(n):'p'+(s+1)+'d'}
 function pump(){while(busy<6&&queue.length){busy++;get(queue.shift()).p.then(function(){busy--;pump()})}}
 function load(){if(run)return;run=true;var q=[],i,st;for(st=8;st>=1;st=st>>1)for(i=0;i<=LAST;i+=st)if(q.indexOf(name(i))<0)q.push(name(i));
  var pl=['p1s','p1c','p2s','p2c','p3s','p3c'];q.splice(4,0,'p1d',pl[0],pl[1]);q.splice(20,0,'p2d',pl[2],pl[3],'p3d',pl[4],pl[5]);queue=q.filter(function(k,j){return q.indexOf(k)===j});pump();
  ['q1','q2','q3'].forEach(function(k){TD.load(B+k+'.webp'+V).then(function(i){tools[k]=i;var c=document.createElement('canvas'),s=.25,m=14;c.width=i.width*s+2*m;c.height=i.height*s+2*m;var x=c.getContext('2d');x.filter='blur(5px)';x.drawImage(i,m,m,i.width*s,i.height*s);x.filter='none';x.globalCompositeOperation='source-in';x.fillStyle='#050a10';x.fillRect(0,0,c.width,c.height);shad[k]={c:c,m:m/s,s:s};api.dirty=true},function(){})})}
 api.load=load;
 api.build=function(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height),k=z.W/z.H<.95?'t':'w';W=z.W;H=z.H;lay.width=W;lay.height=H;if(k!==kind){kind=k;im={};run=false;busy=0;queue=[];if(api.want)load()}
  win=GEO[kind]};
 function place(iw,ih,zoom,cx,cy){var s=Math.max(W/iw,H/ih)*zoom,w=iw*s,h=ih*s;var x=W/2-cx*w,y=H/2-cy*h;/* keep the point (cx,cy) where it sits at zoom 1 */
  var s0=Math.max(W/iw,H/ih),w0=iw*s0,h0=ih*s0;x=(W-w0)/2+cx*w0-cx*w;y=(H-h0)/2+cy*h0-cy*h;return{x:x,y:y,w:w,h:h}}
 function pic(o,f){if(o&&o.ok)g.drawImage(o.img,f.x,f.y,f.w,f.h)}
 function near(n){var i,o;for(i=0;i<=LAST;i++){o=im[name(n-i)];if(n-i>=0&&o&&o.ok)return o;o=im[name(n+i)];if(n+i<=LAST&&o&&o.ok)return o}return null}
 function focus(i){var p=win[i].panes,a=p[0],b=p[p.length-1];return[(a[0][0]+b[1][0])/2,(a[0][1]+b[2][1])/2]}
 /* ---- tool poses: x,y = middle of the blade on the pane, a = heading (0 is down), lift 0 touching */
 function pulls(q,n,h,t0){ /* straight pulls from top to bottom, one pane at a time */
  var span=(.95-t0)/n,i=C(Math.floor((q-t0)/span),0,n-1),l=(q-t0-i*span)/span,y=ez(.22,1,l)*h,r={pane:i,wiped:[],y:y,a:0,lift:0};
  for(var k=0;k<n;k++)r.wiped.push(k<i?h:k===i?y:0);
  if(l<.22){var m=SS(0,.2,l);r.lift=1-SS(.12,.22,l);r.y=(1-m)*(h+(i===0?1.5:.02))-.0;r.x=i?-(1-m):0}
  if(q>.95){var o=(q-.95)/.05;r.lift=Math.min(1,o*2);r.y=h+o*o*1.7;r.wiped[n-1]=h}return r}
 function fan(q,w,h,t0){ /* one unbroken path: across, turn on the edge, back, turn, across */
  var b=h/3,L=[w,b*1.5,w,b*1.5,w],tot=0,i;L.forEach(function(v){tot+=v});var s=ez(t0,.95,q)*tot,P=[],ds=.03;
  function at(s){for(i=0;i<5;i++){if(s<=L[i]||i===4){var v=C(s/L[i],0,1);
     if(i===0)return[v*w,b*.5,-Math.PI/2,0];if(i===2)return[w-v*w,b*1.5,Math.PI/2,1];if(i===4)return[v*w,b*2.5,-Math.PI/2,2];
     var t=-Math.PI/2+v*Math.PI;if(i===1)return[w-Math.cos(t-0)*b/2*1,b+Math.sin(t)*b/2,t,3];
     return[Math.cos(t)*b/2,b*2+Math.sin(t)*b/2,-t,4]}s-=L[i]}}
  if(s>0)for(var k=0;k<s;k+=ds)P.push(at(k));P.push(at(s));var e=at(s),r={path:P,b:b/2+.004,x:e[0],y:e[1],a:e[2],lift:0};
  if(q<t0){var m=SS(t0-.12,t0-.01,q);r.lift=1-SS(t0-.05,t0,q);r.x=-.0-(1-m)*.0;r.y=b*.5+(1-m)*2.2;r.path=[]}
  if(q>.95){var o=(q-.95)/.05;r.lift=Math.min(1,o*2);r.y=e[1]+o*o*2.2}return r}
 function poly(pt){g.moveTo(pt[0][0],pt[0][1]);for(var i=1;i<pt.length;i++)g.lineTo(pt[i][0],pt[i][1]);g.closePath()}
 function drawTool(i,M,px,py,ang,lift){
  var k='q'+(i+1),t=tools[k],o=TOOL[k];if(!t||!o)return;var e=.02,p=M(px,py),a=M(px+e,py),b=M(px,py+e),s=o.w/t.width; /* metres per sprite pixel */
  var ux=(a[0]-p[0])/e,uy=(a[1]-p[1])/e,vx=(b[0]-p[0])/e,vy=(b[1]-p[1])/e,c=Math.cos(ang),n=Math.sin(ang),z=.968+.06*lift;
  function set(dx,dy){var q=M(px+dx,py+dy);g.setTransform((ux*c+vx*n)*s*z,(uy*c+vy*n)*s*z,(-ux*n+vx*c)*s*z,(-uy*n+vy*c)*s*z,q[0],q[1])}
  var ox=-t.width/2,oy=-o.row*t.height,sh=shad[k],sun=[-1,1,.25][i];
  if(sh){g.globalAlpha=.42-.2*lift;set(sun*(.018+.05*lift),.022+.05*lift);g.drawImage(sh.c,ox-sh.m,oy-sh.m,sh.c.width/sh.s,sh.c.height/sh.s);g.globalAlpha=1}
  set(0,-.02*lift);g.drawImage(t,ox,oy);g.setTransform(1,0,0,1,0,0)}
 function clean(i,q,f){
  var pd=im['p'+(i+1)+'d'],ps=im['p'+(i+1)+'s'],pc=im['p'+(i+1)+'c'];if(!(pd&&pd.ok&&ps&&ps.ok&&pc&&pc.ok)){pic(near(STOPS[i]),f);return}
  var P=win[i].panes,t0=.26,n=P.length,px=f.w/(kind==='w'?1600:720)/1,Hm=P.map(function(p){var h=hom(p,p[4],p[5]);return function(x,y){var r=h(x,y);return[f.x+r[0]*f.w,f.y+r[1]*f.h]}});
  var st=i===1?fan(q,P[0][4],P[0][5],t0):pulls(q,n,P[0][5],t0);
  pic(pd,f);
  /* solution runs down the glass */
  var wet=SS(0,.2,q);
  if(wet>0){g.save();g.beginPath();P.forEach(function(p,k){var pts=[],N=60,w=p[4],h=p[5],M=Hm[k],j;
    function edge(u){return wet*1.32-.16-.045*Math.sin(u*5+k*2+i)-.03*Math.sin(u*13+k)-.012*Math.sin(u*31)}
    for(j=0;j<=N;j++)pts.push(M(w*j/N,C(edge(j/N),0,1)*h));pts.push(M(w,-.01));pts.push(M(0,-.01));poly(pts);
    /* runs that get ahead of the front, each with a rounded end */
    for(j=0;j<44;j++){var u=(j+.15+.7*noise(j,i+k*3))/44,r=.004+.009*noise(j,k+21),top=C(edge(u)-.03,0,1)*h,y=C(edge(u)+wet*.42*Math.pow(noise(j,k*5+i+2),1.8),0,1)*h,e=[M(u*w-r,top)],a;if(y<=top||wet>.995)continue;
     for(a=0;a<=8;a++)e.push(M(u*w-r*Math.cos(a/8*Math.PI),y+r*1.5*Math.sin(a/8*Math.PI)));e.push(M(u*w+r,top));poly(e)}});g.clip();pic(ps,f);g.restore()}
  /* glass the blade has passed */
  function wipedPath(){var any=false;g.beginPath();
   if(i===1){var pa=st.path,b=st.b,M=Hm[0],w=P[0][4],h=P[0][5];function ends(o){var c=Math.cos(o[2]),s=Math.sin(o[2]);return[[C(o[0]-c*b,0,w),C(o[1]-s*b,0,h)],[C(o[0]+c*b,0,w),C(o[1]+s*b,0,h)]]}
    for(var k=1;k<pa.length;k++){var A=ends(pa[k-1]),D=ends(pa[k]),u=[A[0],A[1],D[1],D[0]],ar=0;for(var j=0;j<4;j++){var c1=u[j],c2=u[(j+1)%4];ar+=c1[0]*c2[1]-c2[0]*c1[1]}if(Math.abs(ar)<1e-7)continue;if(ar<0)u.reverse();poly(u.map(function(z){return M(z[0],z[1])}));any=true}}
   else st.wiped.forEach(function(y,k){if(y>.001){var M=Hm[k],w=P[k][4];poly([M(0,0),M(w,0),M(w,y),M(0,y)]);any=true}});return any}
  if(wipedPath()){g.save();g.clip();pic(pc,f);
   /* a thin wet film behind the blade that dries as it moves on */
   var k=i===1?0:st.pane,M=Hm[k],c=Math.cos(st.a),s=Math.sin(st.a),cx=i===1?st.x:P[k][4]/2,cy=i===1?st.y:Math.min(st.y,P[k][5]);
   if(st.lift<.5){var a=M(cx,cy),b2=M(cx+s*.16,cy-c*.16),gr=g.createLinearGradient(a[0],a[1],b2[0],b2[1]);gr.addColorStop(0,'rgba(232,242,248,.34)');gr.addColorStop(.35,'rgba(232,242,248,.10)');gr.addColorStop(1,'rgba(232,242,248,0)');g.fillStyle=gr;var R=i===1?st.b:P[k][4]/2,Z=[M(cx-c*R,cy-s*R),M(cx+c*R,cy+s*R),M(cx+c*R+s*.16,cy+s*R-c*.16),M(cx-c*R+s*.16,cy-s*R-c*.16)];g.beginPath();poly(Z);g.fill()}
   g.restore();
   /* a few drops stay along the edges, then dry */
   var left=1-SS(.7,1,q);if(left>0){g.save();g.beginPath();P.forEach(function(p,k){var M=Hm[k],w=p[4],h=p[5],t=.011;[[0,0,t,h],[w-t,0,w,h],[0,h-t*1.5,w,h]].forEach(function(r){poly([M(r[0],r[1]),M(r[2],r[1]),M(r[2],r[3]),M(r[0],r[3])])})});g.clip();g.globalAlpha=.55*left;pic(ps,f);g.restore()}}
  /* water pushed ahead of the blade */
  if(q>t0&&q<.95&&st.lift<.6){var kk=i===1?0:st.pane,MM=Hm[kk],R2=i===1?st.b:P[kk][4]/2,x0=i===1?st.x:P[kk][4]/2,y0=st.y,cc=Math.cos(st.a),sn=Math.sin(st.a),wd=P[kk][4],hg=P[kk][5];
   g.save();g.beginPath();poly([MM(0,0),MM(wd,0),MM(wd,hg),MM(0,hg)]);g.clip();g.lineCap='round';
   for(var j=0;j<64;j++){var u=(noise(j,3)*2-1)*R2,ax=x0+cc*u,ay=y0+sn*u,ln=(.012+.07*Math.pow(noise(j,5),2.4))*(1-st.lift)*(i===1?1-Math.abs(sn)*.45:1),p1=MM(ax-sn*.012,ay+cc*.012),p2=MM(ax-sn*.012+(noise(j,8)-.5)*.004,ay+cc*.012+ln);g.strokeStyle='rgba(246,251,253,'+(.35+.5*noise(j,9)).toFixed(2)+')';g.lineWidth=(1.2+3.4*noise(j,11))*px;g.beginPath();g.moveTo(p1[0],p1[1]);g.lineTo(p2[0],p2[1]);g.stroke()}
   var e1=MM(x0-cc*R2,y0-sn*R2),e2=MM(x0+cc*R2,y0+sn*R2);g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1.6*px;g.beginPath();g.moveTo(e1[0],e1[1]);g.lineTo(e2[0],e2[1]);g.stroke();g.restore()}
  if(q>t0-.13){var K=i===1?0:st.pane;var X=i===1?st.x:P[K][4]/2,Y=st.y;
   if(i!==1&&st.x)X+=st.x*(P[K][4]+.06);
   drawTool(i,Hm[K],X,Y,st.a,st.lift)}
 }
 api.draw=function(s){
  if(!win||!win.length)return;var seg=0;while(seg<6&&s>=T[seg+1])seg++;var l=C((s-T[seg])/(T[seg+1]-T[seg]),0,1),w=seg>>1,iw=kind==='w'?16:1,ih=kind==='w'?9:2,ZM=.05;api.done=0;[0,1,2].forEach(function(i){if(s>=T[2*i+1]+(T[2*i+2]-T[2*i+1])*.94)api.done++});
  g.imageSmoothingQuality='high';
  if(seg%2){var c=focus(w);clean(w,l,place(iw,ih,1+ZM*SS(0,1,l),c[0],c[1]));api.pos='window '+(w+1);return}
  var a=w?STOPS[w-1]:0,b=w<3?STOPS[w]:LAST,n=Math.round(a+(b-a)*l),z=1,c0=[.5,.5];if(w){z=1+ZM*(1-SS(0,.45,l));c0=focus(w-1)}
  var o=n===a&&w?im['p'+w+'c']:im[name(n)];if(!(o&&o.ok))o=near(n);if(o){api.ready=true;pic(o,place(iw,ih,z,c0[0],c0[1]))}else g.clearRect(0,0,W,H);api.pos=n};
 api.build();return api};
})();
