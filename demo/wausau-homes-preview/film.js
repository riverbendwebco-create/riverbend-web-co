/* Plays one home being built from data made by tools/homes/build.py.
   Every siding board, stone, window and roof panel is a real piece of the finished photo, so the build ends exactly on it.
   The state depends only on t, so scrolling back up takes the house apart again. */
(function(){
'use strict';
var W=1672,H=941,TAU=Math.PI*2;
var cl=function(x){return x<0?0:x>1?1:x},sg=function(t,a,b){return cl((t-a)/(b-a))},ez=function(p){return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2},lp=function(a,b,p){return a+(b-a)*p};
/* when each stage runs */
var T={stake:[.35,1.2],plan:[1.05,2.25],wire:[2.1,3.5],slab:[3.35,4.6],frame:[4.45,7.5],pan:[7.4,8.6],clad:[8.45,9.95],win:[9.8,10.6],roof:[10.45,12.0],photo:[11.95,12.6]};
function rng(s){return function(){return(s=s*16807%2147483647)/2147483647}}
function cv(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
function poly(g,p,n){for(var i=0;i<(n||p.length);i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);g.closePath()}

function Film(canvas,D,photo,res,lotImg){
  var self=this,g=canvas.getContext('2d'),R=res||1,r=rng(77);
  canvas.width=Math.round(W*R);canvas.height=Math.round(H*R);
  /* ---- materials ---- */
  var wood=[0,1,2,3,4].map(function(i){var c=cv(220,14),x=c.getContext('2d'),b=[[196,146,92],[206,158,104],[184,134,82],[214,170,118],[190,142,96]][i];
    x.fillStyle='rgb('+b+')';x.fillRect(0,0,220,14);
    for(var k=0;k<46;k++){x.strokeStyle='rgba('+(r()<.6?'96,60,28':'240,205,150')+','+(.06+r()*.16).toFixed(2)+')';x.lineWidth=.5+r();var y=r()*14;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(70,y+r()*3-1.5,150,y+r()*3-1.5,220,y+r()*2-1);x.stroke()}
    if(i%2){x.fillStyle='rgba(92,54,24,.5)';x.beginPath();x.ellipse(40+r()*140,7,4,2,0,0,TAU);x.fill()}
    x.fillStyle='rgba(255,240,210,.38)';x.fillRect(0,0,220,2.2);x.fillStyle='rgba(58,32,12,.5)';x.fillRect(0,10.4,220,3.6);return c});
  var back=wood.map(function(w){var c=cv(220,14),x=c.getContext('2d');x.drawImage(w,0,0);x.fillStyle='rgba(38,24,14,.58)';x.fillRect(0,0,220,14);return c});
  var osb=cv(256,256);(function(){var x=osb.getContext('2d');x.fillStyle='#c79f68';x.fillRect(0,0,256,256);for(var i=0;i<1700;i++){x.save();x.translate(r()*256,r()*256);x.rotate(r()*TAU);x.fillStyle=['rgba(226,190,132,.5)','rgba(160,116,66,.4)','rgba(236,208,158,.4)','rgba(126,86,46,.28)'][i%4];x.fillRect(-7,-1.6,5+r()*11,1.5+r()*3);x.restore()}})();
  var felt=cv(128,128);(function(){var x=felt.getContext('2d');x.fillStyle='#5d6266';x.fillRect(0,0,128,128);for(var i=0;i<900;i++){x.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.08)';x.fillRect(r()*128,r()*128,2,2)}})();
  var conc=cv(256,256);(function(){var x=conc.getContext('2d');x.fillStyle='#c6c6c2';x.fillRect(0,0,256,256);for(var i=0;i<4200;i++){x.fillStyle=i%2?'rgba(255,255,255,.12)':'rgba(70,72,74,.10)';var s=1+r()*2.4;x.fillRect(r()*256,r()*256,s,s)}})();

  /* ---- every cut-out piece is packed into shared sheets ---- */
  var sheets=[],SH=2048,cx=0,cy=0,rowH=0;
  function slot(w,h){if(!sheets.length||cx+w+2>SH){cx=0;cy+=rowH+2;rowH=0}if(!sheets.length||cy+h+2>SH){sheets.push(cv(SH,SH));cx=cy=rowH=0}var o={s:sheets[sheets.length-1],x:cx,y:cy};cx+=w+2;rowH=Math.max(rowH,h);return o}
  function sprite(cell,pl,bx,paint,edge,clad){
    var w=bx[2]-bx[0],h=bx[3]-bx[1],c=cv(w,h),x=c.getContext('2d');x.translate(-bx[0],-bx[1]);
    x.save();x.beginPath();poly(x,cell,8);x.clip();if(pl){x.beginPath();poly(x,pl.p);x.clip()}paint(x);x.restore();
    if(edge){x.globalCompositeOperation='source-atop';x.strokeStyle=edge;x.lineWidth=1.2;x.beginPath();poly(x,cell,8);x.stroke()}
    x.globalCompositeOperation='destination-out';x.fillStyle='#000';
    if(pl){pl.o.forEach(function(o){x.beginPath();poly(x,o);x.fill()});pl.sub.forEach(function(j){x.beginPath();poly(x,D.planes[j].p);x.fill()});if(clad)pl.clad.forEach(function(o){x.beginPath();poly(x,o);x.fill()})}
    var o=slot(w,h);o.s.getContext('2d').drawImage(c,o.x,o.y);o.w=w;o.h=h;return o}
  var img=function(x){x.drawImage(photo,0,0,W,H)};
  /* siding behind shrubs and planters: carry the clean boards above straight down, so planting only arrives with the landscaping */
  var clean=cv(W,H);(function(){var x=clean.getContext('2d');img(x);D.flora.forEach(function(f){x.drawImage(clean,f[0],f[1]-12,f[2]-f[0],10,f[0],f[1]-2,f[2]-f[0],f[3]-f[1]+2)})})();
  var side=function(x){x.drawImage(clean,0,0)};
  function pat(c){return function(x){x.fillStyle=x.createPattern(c,'repeat');x.fillRect(0,0,W,H)}}

  /* stone comes from a clean patch of the photo, so no planting is stuck to it before the landscaping goes in */
  var rock=null;if(D.stone){var q0=D.stone,sw=q0[2]-q0[0],sh=q0[3]-q0[1],kx=photo.naturalWidth/W,ky=photo.naturalHeight/H;rock=cv(sw*2,sh*2);(function(){var x=rock.getContext('2d');[[0,0,1,1],[1,0,-1,1],[0,1,1,-1],[1,1,-1,-1]].forEach(function(m){x.save();x.translate(m[0]*sw+(m[2]<0?sw:0),m[1]*sh+(m[3]<0?sh:0));x.scale(m[2],m[3]);x.drawImage(photo,q0[0]*kx,q0[1]*ky,sw*kx,sh*ky,0,0,sw,sh);x.restore()})})()}
  function rockP(x){x.save();var a=(q()*200)|0,b=(q()*200)|0;x.translate(a,b);x.fillStyle=x.createPattern(rock,'repeat');x.fillRect(-a,-b,W,H);x.restore()}

  /* ---- pieces: c centre, off start offset, spin, depth ---- */
  var stages=[],q=rng(4242);
  function add(st,o,t0,dur,z,wide){
    var a=st===0?-1.57+(q()-.5)*.6:-Math.PI*(.12+.76*q()),d=(st===1?430:st===0?300:360)+q()*430;
    o.t0=t0;o.dur=dur;o.z=z;o.ox=Math.cos(a)*d*1.15;o.oy=Math.sin(a)*d*.86;o.arc=(q()-.5)*170;o.rot=(q()-.5)*(st===1?4.4:st===0?.5:2.6);o.flip=(q()-.5)*(st===0?.6:3.2);o.sc=.45+q()*.9;
    (stages[st]=stages[st]||[]).push(o)}
  function at(s,f,dur){return lp(s[0],s[1]-dur,cl(f))}
  D.slab.forEach(function(s,i){var X=[s[0],s[2],s[4],s[6]],Y=[s[1],s[3],s[5],s[7]],b=[Math.floor(Math.min.apply(0,X))-1,Math.floor(Math.min.apply(0,Y))-1,Math.ceil(Math.max.apply(0,X))+1,Math.ceil(Math.max.apply(0,Y))+1];
    var o=sprite(s,{p:D.foot,o:[],sub:[]},b,function(x){pat(conc)(x)},'rgba(70,74,78,.5)');o.cx=(b[0]+b[2])/2;o.cy=(b[1]+b[3])/2;add(0,o,at(T.slab,.25+.62*(i%11)/11+.12*q(),.62),.62,0)});
  D.lum.forEach(function(l){var dx=l[2]-l[0],dy=l[3]-l[1],L=Math.hypot(dx,dy);add(1,{lum:l[7],bk:l[8],w:L+2,h:l[4],ang:Math.atan2(dy,dx),cx:(l[0]+l[2])/2,cy:(l[1]+l[3])/2},at(T.frame,l[6],.6),.6,l[5])});
  D.pan.forEach(function(s){var pl=D.planes[s[8]],b=s.slice(9,13),o=sprite(s,pl,b,pat(pl.roof?felt:osb),pl.roof?'rgba(20,22,24,.5)':'rgba(90,58,26,.55)');o.cx=(b[0]+b[2])/2;o.cy=(b[1]+b[3])/2;add(2,o,at(T.pan,s[13],.5),.5,pl.z)});
  D.frag.forEach(function(s){var pl=D.planes[s[8]],b=s.slice(9,13),k=s[14],o=sprite(s,pl,b,k===2&&rock?rockP:k===1?side:img,k===2?'rgba(40,38,36,.35)':0,k<3);o.cx=(b[0]+b[2])/2;o.cy=(b[1]+b[3])/2;o.stone=k===2;if(k===3)add(5,o,at(T.roof,s[13]*.94,.5),.5,pl.z);else add(3,o,at(T.clad,s[13],.46),.46,pl.z)});
  var nW=0;D.planes.forEach(function(p){nW+=p.o.length});var iw=0;
  D.planes.forEach(function(p){p.o.forEach(function(o){var X=[],Y=[],m=[0,0];for(var i=0;i<o.length;i+=2){X.push(o[i]);Y.push(o[i+1])}m=[(Math.min.apply(0,X)+Math.max.apply(0,X))/2,(Math.min.apply(0,Y)+Math.max.apply(0,Y))/2];
    var e=[];for(i=0;i<o.length;i+=2)e.push(o[i]+(o[i]<m[0]?-5:5),o[i+1]+(o[i+1]<m[1]?-5:4));
    X=[e[0],e[2],e[4],e[6]];Y=[e[1],e[3],e[5],e[7]];var b=[Math.floor(Math.min.apply(0,X)),Math.floor(Math.min.apply(0,Y)),Math.ceil(Math.max.apply(0,X)),Math.ceil(Math.max.apply(0,Y))];
    var s=sprite(e,null,b,img);s.cx=(b[0]+b[2])/2;s.cy=(b[1]+b[3])/2;s.big=1;add(4,s,at(T.win,iw++/Math.max(1,nW-1),.5),.5,p.z)})});
  D.trim.forEach(function(s){var X=[s[0],s[2],s[4],s[6]],Y=[s[1],s[3],s[5],s[7]],b=[Math.floor(Math.min.apply(0,X))-1,Math.floor(Math.min.apply(0,Y))-1,Math.ceil(Math.max.apply(0,X))+1,Math.ceil(Math.max.apply(0,Y))+1],o=sprite(s,null,b,img);o.cx=(b[0]+b[2])/2;o.cy=(b[1]+b[3])/2;add(5,o,at(T.roof,s[9],.45),.45,s[8]+.5)});
  stages.forEach(function(s){s.forEach(function(o,i){o.i=i});s.sort(function(a,b){return a.z-b.z||a.i-b.i});s.end=Math.max.apply(0,s.map(function(o){return o.t0+o.dur}));s.start=Math.min.apply(0,s.map(function(o){return o.t0}))});
  self.count=stages.reduce(function(a,s){return a+s.length},0);

  /* ---- drawing one piece at progress u ---- */
  function piece(c,o,u){
    var e=1-Math.pow(1-u,3),k=1-e,pa=Math.sin(Math.PI*u)*k,fly=u<1;
    c.setTransform(R,0,0,R,0,0);
    if(fly){c.globalAlpha=Math.min(1,u*7);
      var s=1+o.sc*k,ca=Math.cos(o.flip*k);if(Math.abs(ca)<.12)ca=ca<0?-.12:.12;
      c.translate(o.cx+o.ox*k+o.arc*pa,o.cy+o.oy*k-Math.abs(o.arc)*.4*pa);c.rotate(o.rot*k);c.scale(s*(o.lum===undefined?ca:1),s)}
    else c.translate(o.cx,o.cy);
    if(o.lum!==undefined){c.rotate(o.ang);
      if(o.bk&&(!fly||u>.8)){c.globalAlpha=fly?(u-.8)*5:1;var ox=6,oy=5,cs=Math.cos(-o.ang),sn=Math.sin(-o.ang);c.drawImage(back[o.lum],-o.w/2+ox*cs-oy*sn,-o.h/2+ox*sn+oy*cs,o.w,o.h);c.globalAlpha=fly?Math.min(1,u*7):1}
      c.drawImage(wood[o.lum],-o.w/2,-o.h/2,o.w,o.h)}
    else c.drawImage(o.s,o.x,o.y,o.w,o.h,-o.w/2,-o.h/2,o.w,o.h);
    c.globalAlpha=1}
  function rooms(c,a){ /* dark interior behind the openings once walls close in */
    if(a<=0)return;c.setTransform(R,0,0,R,0,0);c.globalAlpha=a;D.planes.forEach(function(p){p.o.forEach(function(o){var g2=c.createLinearGradient(0,o[1],0,o[5]);g2.addColorStop(0,'#17130f');g2.addColorStop(1,'#3a2d20');c.fillStyle=g2;c.beginPath();poly(c,o);c.fill()})});c.globalAlpha=1}
  function footing(c,a){if(a<=0)return;c.setTransform(R,0,0,R,0,0);var f=D.foot,n=f.length,i,h=9*a;
    for(i=0;i<n;i+=2){var x0=f[i],y0=f[i+1],x1=f[(i+2)%n],y1=f[(i+3)%n];if(x1-x0<=1)continue; /* front faces only: the outline runs left to right along the front */
      c.fillStyle='#9d9e9b';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.lineTo(x1,y1+h);c.lineTo(x0,y0+h);c.closePath();c.fill();c.fillStyle='rgba(0,0,0,.16)';c.fillRect(x0,y0+h-1,x1-x0,2)}}

  /* finished stages are kept as one picture, so only moving pieces are redrawn */
  var bakes=[];
  function bake(k){if(bakes[k])return bakes[k];var c=cv(canvas.width,canvas.height),x=c.getContext('2d');if(k>0)x.drawImage(bake(k-1),0,0);if(k===0)footing(x,1);if(k===2)rooms(x,1);stages[k].forEach(function(o){piece(x,o,1)});return bakes[k]=c}

  /* ---- drawing on the land ---- */
  function ink(w,a){g.lineWidth=w;g.strokeStyle='rgba(24,34,42,'+a+')'}
  function line(a,b,c,d,p){if(p<=0)return;g.beginPath();g.moveTo(a,b);g.lineTo(lp(a,c,p),lp(b,d,p));g.stroke()}
  function stakes(t){var a=1-sg(t,3.3,3.9);if(t<T.stake[0]||a<=0)return;var f=D.foot,n=f.length/2;g.globalAlpha=a;
    for(var i=0;i<n;i++){var u=sg(t,T.stake[0]+.5*i/n,T.stake[0]+.5*i/n+.3);if(u<=0)continue;var e=1-Math.pow(1-u,3),x=f[2*i],y=f[2*i+1],s=.55+(y-560)/210,yy=y-(1-e)*240;
      var j=(i+1)%n,v=sg(t,T.stake[0]+.42+.4*i/n,T.stake[0]+.7+.4*i/n);g.strokeStyle='rgba(255,122,40,.95)';g.lineWidth=1.3;line(x,y-15*s,f[2*j],f[2*j+1]-15*(.55+(f[2*j+1]-560)/210),v);
      g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x+5*s,y+1,8*s*e,2*s,0,0,TAU);g.fill();
      g.fillStyle='#c79a5e';g.fillRect(x-2.4*s,yy-25*s,4.8*s,27*s);g.fillStyle='#8a6232';g.fillRect(x+.8*s,yy-25*s,1.6*s,27*s);g.fillStyle='#ff6a1f';g.fillRect(x-2.6*s,yy-22*s,5.4*s,6*s);g.beginPath();g.moveTo(x+2*s,yy-22*s);g.lineTo(x+13*s,yy-19*s);g.lineTo(x+2*s,yy-16*s);g.fill()}
    g.globalAlpha=1}
  function plan(t){var a=1-sg(t,4.0,4.6);if(t<T.plan[0]||a<=0)return;g.globalAlpha=a;var f=D.foot,n=f.length/2,i,p=sg(t,T.plan[0],T.plan[0]+.75);
    ink(3.4,.95);for(i=0;i<n;i++){var j=(i+1)%n;line(f[2*i],f[2*i+1],f[2*j],f[2*j+1],cl(p*n-i))}
    var m=0,k=0;for(i=0;i<n;i++){m+=f[2*i];k+=f[2*i+1]}m/=n;k/=n;ink(1.1,.7);for(i=0;i<n;i++){j=(i+1)%n;var ix=function(v){return lp(v,m,.022)},iy=function(v){return lp(v,k,.05)};line(ix(f[2*i]),iy(f[2*i+1]),ix(f[2*j]),iy(f[2*j+1]),cl(p*n-i))}
    p=sg(t,T.plan[0]+.55,T.plan[1]);ink(2,.85);D.rooms.forEach(function(q,i){line(q[0],q[1],q[2],q[3],cl(p*D.rooms.length*.6-i*.5))});
    /* door swings */
    ink(1,.6);D.rooms.forEach(function(q,i){var u=cl(p*D.rooms.length*.6-i*.5-.6);if(u<=0)return;var x=lp(q[0],q[2],.62),y=lp(q[1],q[3],.62);g.beginPath();g.ellipse(x,y,24,8,0,0,1.57*u);g.stroke()});g.globalAlpha=1}
  function wire(t){var a=1-sg(t,5.4,6.6);if(t<T.wire[0]||a<=0)return;var n=D.planes.length;
    D.planes.forEach(function(p,i){var u=ez(sg(t,T.wire[0]+.55*i/n,T.wire[0]+.55*i/n+.8));if(u<=0)return;var P=p.p,pts=[],b=-1e9;for(var k=1;k<P.length;k+=2)b=Math.max(b,P[k]);b=p.roof?690:b;
      for(k=0;k<P.length;k+=2)pts.push(P[k],lp(b,P[k+1],u));
      g.globalAlpha=a*(.35+.65*u);g.fillStyle=p.roof?'rgba(226,236,242,.13)':'rgba(236,243,247,.2)';g.beginPath();poly(g,pts);g.fill();
      g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3.4;g.stroke();g.strokeStyle='rgba(20,32,42,.92)';g.lineWidth=1.5;g.stroke();
      p.o.forEach(function(o){var w=[];for(var k=0;k<o.length;k+=2)w.push(o[k],lp(b,o[k+1],u));g.lineWidth=1;g.beginPath();poly(g,w);g.stroke()})});
    g.globalAlpha=1}

  /* ---- one frame ---- */
  self.draw=function(t){
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);g.setTransform(R,0,0,R,0,0);
    if(t<T.stake[0]||t>T.photo[1]+.05)return;
    var done=-1,k,i;for(k=0;k<stages.length;k++){if(t>=stages[k].end)done=k;else break}
    plan(t);
    if(done>=0){g.setTransform(1,0,0,1,0,0);g.drawImage(bake(done),0,0)}else footing(g,sg(t,T.slab[0]+.2,T.slab[1]-.2));
    g.setTransform(R,0,0,R,0,0);if(t<5.2)plan(t);stakes(t);
    if(done<2)rooms(g,sg(t,7.9,8.5));
    for(k=done+1;k<stages.length;k++){var S=stages[k];if(t<=S.start)break;var fly=[];
      for(i=0;i<S.length;i++){var o=S[i],u=(t-o.t0)/o.dur;if(u<=0)continue;if(u<1){o.u=u;fly.push(o)}else piece(g,o,1)}
      for(i=0;i<fly.length;i++)piece(g,fly[i],fly[i].u)}
    g.setTransform(R,0,0,R,0,0);wire(t);
    if(D.fg.length&&lotImg){g.save();g.beginPath();D.fg.forEach(function(f){poly(g,f)});g.clip();g.drawImage(lotImg,0,0,W,H);g.restore()}}; /* trees that stand in front of the house */
  /* draw each finished stage once up front, a little at a time, so scrolling never waits */
  self.prepare=function(cb){var k=0;(function nx(){if(self.dead)return;if(k>=stages.length){cb();return}bake(k++);setTimeout(nx,0)})()};
  self.free=function(){self.dead=true;clean.width=clean.height=1;bakes.forEach(function(c){if(c)c.width=c.height=1});sheets.forEach(function(c){c.width=c.height=1});bakes=[];sheets=[];canvas.width=canvas.height=1};
}
Film.T=T;Film.W=W;Film.H=H;window.HomeFilm=Film;
})();
