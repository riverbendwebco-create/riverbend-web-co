/* Plays one home being built from data made by tools/homes/build.py.
   Lumber, sheathing and siding grain come from real framing photos (tools/homes/textures.py). Siding, windows, roofing and trim are pieces of the
   finished photo, so the build ends exactly on it. Every piece is a solid with lit faces, thickness and its own way of moving.
   The state depends only on t, so scrolling back up takes the house apart again. */
(function(){
'use strict';
var W=1672,H=941,TAU=Math.PI*2;
var cl=function(x){return x<0?0:x>1?1:x},sg=function(t,a,b){return cl((t-a)/(b-a))},ez=function(p){return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2},lp=function(a,b,p){return a+(b-a)*p};
/* when each stage runs */
var T={stake:[.35,1.2],plan:[1.05,2.25],wire:[2.1,3.5],slab:[3.35,4.6],frame:[4.45,7.5],pan:[7.4,8.6],clad:[8.45,9.95],win:[9.8,10.6],roof:[10.45,12.0],photo:[11.95,12.6]};
/* how each material travels: distance sideways and up, turn, tilt, how much nearer the camera it starts, how firmly it slows down */
var MOVE={slab:{x:[0,60],y:[-330,-190],z:.03,t:.35,s:[.1,.25],p:3.4},wood:{x:[240,640],y:[-560,-250],z:.75,t:.75,s:[.7,2.6],p:3},osb:{x:[220,560],y:[-460,-150],z:.25,t:.95,s:[.3,.8],p:3},
 board:{x:[130,360],y:[-150,30],z:.10,t:.7,s:[.35,1],p:3},stone:{x:[60,250],y:[60,190],z:.5,t:.6,s:[.7,1.9],p:4},glass:{x:[20,130],y:[30,110],z:.04,t:.6,s:[.45,.7],p:3.4},roof:{x:[20,190],y:[-470,-240],z:.16,t:.8,s:[.3,.8],p:2.7},trim:{x:[90,300],y:[-300,-60],z:.3,t:.6,s:[.4,1],p:3}};
function rng(s){return function(){return(s=s*16807%2147483647)/2147483647}}
function cv(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
function poly(g,p,n){for(var i=0;i<(n||p.length);i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);g.closePath()}
function box4(s,m){var X=[s[0],s[2],s[4],s[6]],Y=[s[1],s[3],s[5],s[7]];m=m||0;return[Math.floor(Math.min.apply(0,X))-m,Math.floor(Math.min.apply(0,Y))-m,Math.ceil(Math.max.apply(0,X))+m,Math.ceil(Math.max.apply(0,Y))+m]}

/* mat: {wood,osb,detail,conc} images shared by all homes */
function Film(canvas,D,photo,res,lotImg,mat){
  var self=this,g=canvas.getContext('2d'),R=res||1,q=rng(4242),r=rng(77);
  canvas.width=Math.round(W*R);canvas.height=Math.round(H*R);
  var SS=R>=.95?2:R>=.75?1.6:1.35;      /* cut pieces are kept larger than they sit, so they stay crisp when they fly close */
  var sun=D.sun,sl=Math.hypot(sun[0],sun[1],sun[2]);sun=[sun[0]/sl,sun[1]/sl,sun[2]/sl];
  var tasks=[],items=[],made=[],RL=D.cells;   /* RL: this home has Blender renders of every stage (tools/homes/render.py) */
  function keep(c){made.push(c);return c}
  function shade(n){return cl((RL?.66:.44)+.62*Math.max(0,n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2])+.10*Math.max(0,-n[1]))}

  /* ---- lumber: the board photo at eight light levels, edges eased so they catch the sun ---- */
  var LV=8,woods=[],BW=960,BH=40,ends=[];
  tasks.push(function(){for(var i=0;i<LV;i++){var c=keep(cv(BW,560)),x=c.getContext('2d'),k=.34+.66*i/(LV-1);x.drawImage(mat.wood,0,0);
      x.fillStyle='rgba('+[44,26,16]+','+((1-k)*1.02).toFixed(3)+')';x.fillRect(0,0,BW,560);if(i===LV-1){x.fillStyle='rgba(255,244,222,.10)';x.fillRect(0,0,BW,560)}
      for(var b=0;b<14;b++){x.fillStyle='rgba(255,246,226,'+(.34*k).toFixed(2)+')';x.fillRect(0,b*BH,BW,3);x.fillStyle='rgba(255,246,226,'+(.14*k).toFixed(2)+')';x.fillRect(0,b*BH+3,BW,3);x.fillStyle='rgba(52,28,12,.30)';x.fillRect(0,b*BH+34,BW,3);x.fillStyle='rgba(44,22,10,.56)';x.fillRect(0,b*BH+37,BW,3)}
      woods.push(c)}
    /* cut ends show growth rings */
    for(i=0;i<3;i++){var e=keep(cv(48,48)),y=e.getContext('2d');y.fillStyle=['#d9b07a','#cfa36b','#e0bb88'][i];y.fillRect(0,0,48,48);for(var n=0;n<17;n++){y.strokeStyle='rgba(122,74,34,'+(.22+r()*.3).toFixed(2)+')';y.lineWidth=.7+r();y.beginPath();y.ellipse(10+i*13,60-i*7,6+n*4.2,5+n*3.8,.2,0,TAU);y.stroke()}y.strokeStyle='rgba(60,32,12,.5)';y.lineWidth=2;y.strokeRect(0,0,48,48);ends.push(e)}});

  /* ---- detail maps ---- */
  var dt={};tasks.push(function(){[['lap',0,0],['rough',512,0],['shingle',0,512],['metal',512,512]].forEach(function(d){var c=keep(cv(512,512));c.getContext('2d').drawImage(mat.detail,d[1],d[2],512,512,0,0,512,512);dt[d[0]]=c})});

  /* ---- whole-house layers at the larger size; pieces are cut out of these ---- */
  function layer(){var c=cv(W*SS,H*SS),x=c.getContext('2d');x.scale(SS,SS);return{c:c,x:x}}
  function tile(x,c,k,rot){x.save();x.scale(k,k);if(rot)x.rotate(Math.PI/2);x.fillStyle=x.createPattern(c,'repeat');if(rot)x.fillRect(0,-W/k,H/k,W/k);else x.fillRect(0,0,W/k,H/k);x.restore()}
  var Lp,Lc,Lr,Li;
  function clipP(x,p){x.beginPath();poly(x,p);x.clip()}
  tasks.push(function(){Lp=layer();if(RL){onto(Lp,3);return}var x=Lp.x;   /* sheathing: OSB with the light each wall has in the photo, darker under the eaves */
    D.planes.forEach(function(p){x.save();clipP(x,p.p);x.save();x.translate((q()*200)|0,(q()*200)|0);x.translate(-256,-256);tile(x,mat.osb,.42);x.translate(256,256);x.restore();
      x.fillStyle='rgba(34,20,10,'+(p.roof?.30:(1-p.lit)*.95).toFixed(3)+')';x.fillRect(0,0,W,H);
      x.shadowColor='rgba(24,14,6,.75)';x.shadowBlur=16*SS;x.shadowOffsetY=7*SS;x.strokeStyle='rgba(30,18,8,.55)';x.lineWidth=2;
      p.sub.forEach(function(j){x.beginPath();poly(x,D.planes[j].p);x.stroke()});if(!p.roof)D.planes.forEach(function(o){if(o.roof){x.beginPath();poly(x,o.p);x.stroke()}});x.restore()})});

  /* ---- cut pieces are packed into shared sheets; each sheet has a darker twin used for edges and shaded faces ---- */
  var sheets=[],twins=[],SH=2048,px=0,py=0,rowH=0;
  function slot(w,h){if(!sheets.length||px+w+3>SH){px=0;py+=rowH+3;rowH=0}if(!sheets.length||py+h+3>SH){sheets.push(cv(SH,SH));px=py=rowH=0}var o={n:sheets.length-1,x:px,y:py};px+=w+3;rowH=Math.max(rowH,h);return o}
  var tmp=cv(16,16),tx=tmp.getContext('2d');
  function sprite(cell,pl,b,paint,opt){opt=opt||{};
    var w=Math.min(SH-4,Math.ceil((b[2]-b[0])*SS)),h=Math.min(SH-4,Math.ceil((b[3]-b[1])*SS));if(tmp.width<w||tmp.height<h){tmp.width=Math.max(tmp.width,w);tmp.height=Math.max(tmp.height,h)}
    var x=tx;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(0,0,tmp.width,tmp.height);x.setTransform(SS,0,0,SS,-b[0]*SS,-b[1]*SS);
    x.save();x.beginPath();poly(x,opt.path||cell,opt.path?0:8);x.clip();if(pl){x.beginPath();poly(x,pl.p);x.clip()}paint(x,b,w,h);x.restore();
    if(opt.rim){x.globalCompositeOperation='source-atop';x.lineWidth=1.1;x.strokeStyle=opt.rim[0];x.beginPath();x.moveTo(cell[6],cell[7]);x.lineTo(cell[0],cell[1]);x.lineTo(cell[2],cell[3]);x.stroke();x.strokeStyle=opt.rim[1];x.lineWidth=1.6;x.beginPath();x.moveTo(cell[2],cell[3]);x.lineTo(cell[4],cell[5]);x.lineTo(cell[6],cell[7]);x.stroke()}
    x.globalCompositeOperation='destination-out';x.fillStyle='#000';
    if(pl){pl.o.forEach(function(o){x.beginPath();poly(x,o);x.fill()});pl.sub.forEach(function(j){x.beginPath();poly(x,D.planes[j].p);x.fill()});if(opt.clad)pl.clad.forEach(function(o){x.beginPath();poly(x,o);x.fill()})}
    var o=slot(w,h);sheets[o.n].getContext('2d').drawImage(tmp,0,0,w,h,o.x,o.y,w,h);o.sw=w;o.sh=h;o.w=w/SS;o.h=h/SS;o.cx=b[0]+o.w/2;o.cy=b[1]+o.h/2;return o}
  function from(L){return function(x,b,w,h){x.setTransform(1,0,0,1,0,0);x.drawImage(L.c,Math.round(b[0]*SS),Math.round(b[1]*SS),w,h,0,0,w,h);x.setTransform(SS,0,0,SS,-b[0]*SS,-b[1]*SS)}}

  /* ---- rendered stages: every piece owns the pixels it covers in the render, plus the shade around it, and hands over to them as it lands ---- */
  var cells=[],csheets=[];
  function stage(k){cells[k]=[];var C=D.cells[k],b=C.box,w=b[2]-b[0],h=b[3]-b[1],Z=D.stage,px32,m8,X=0,Y=0,RH=0,i=0,n=C.c.length,sh=null;
    tasks.push(function(){var c=cv(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(mat['m'+k],0,0);m8=x.getImageData(0,0,w,h).data;x.clearRect(0,0,w,h);x.drawImage(mat['s'+k],0,0);px32=new Uint32Array(x.getImageData(0,0,w,h).data.buffer);c.width=c.height=1;var id=new Uint16Array(w*h);for(var a=0,z=0;a<id.length;a++,z+=4)id[a]=m8[z]|m8[z+1]<<8;m8=id;
      var im=new ImageData(w,h),o=new Uint32Array(im.data.buffer),any=0;for(a=0;a<id.length;a++)if(id[a]===65535){o[a]=px32[a];any=1}if(any){var rc=keep(cv(w,h));rc.getContext('2d').putImageData(im,0,0);cells[k].rest=rc}});
    var step=function(){var t0=performance.now();for(;i<n;i++){if(performance.now()-t0>9){tasks.splice(self.at+1,0,step);return}
        var q=C.c[i];if(!q)continue;var x0=Math.max(0,q[0]-b[0]-1),y0=Math.max(0,q[1]-b[1]-1),x1=Math.min(w,q[2]-b[0]+1),y1=Math.min(h,q[3]-b[1]+1),W2=x1-x0,H2=y1-y0,l=i+1,im=new ImageData(W2,H2),o=new Uint32Array(im.data.buffer);
        for(var y=y0;y<y1;y++){var p=y*w+x0,t=(y-y0)*W2;for(var x=x0;x<x1;x++,p++,t++)if(m8[p]===l||(x>0&&m8[p-1]===l)||(x<w-1&&m8[p+1]===l)||(y>0&&m8[p-w]===l)||(y<h-1&&m8[p+w]===l))o[t]=px32[p]}
        if(!sh||X+W2+2>2048){X=0;Y+=RH+2;RH=0}if(!sh||Y+H2+2>2048){sh=cv(2048,2048);csheets.push(sh);X=Y=RH=0}
        sh.getContext('2d').putImageData(im,X,Y);cells[k][i]={s:sh,x:X,y:Y,w:W2,h:H2,X:(x0+b[0])/Z,Y:(y0+b[1])/Z,W:W2/Z,H:H2/Z};X+=W2+2;RH=Math.max(RH,H2)}m8=px32=null};
    tasks.push(step)}
  function rest(k,t0,t1){var c0=cells[k].rest;if(!c0)return;for(var n=30,i=0;i<n;i++)(function(i){moment(lp(t0,t1,i/n),.004,function(c,a){if(a<1)return;var b=D.cells[k].box,Z=D.stage;c.globalAlpha=1/(n-i);c.drawImage(c0,b[0]/Z,b[1]/Z,c0.width/Z,c0.height/Z);c.globalAlpha=1})})(i)} /* thirty small steps, each kept in the finished picture, so nothing extra is drawn while scrolling */
  function whole(k,t){moment(t,.2,function(c,a){var b=D.cells[k].box,Z=D.stage;c.globalAlpha=a;c.drawImage(mat['s'+k],b[0]/Z,b[1]/Z,(b[2]-b[0])/Z,(b[3]-b[1])/Z);c.globalAlpha=1})}
  function onto(L,k){var b=D.cells[k].box,Z=D.stage;L.x.imageSmoothingQuality='high';L.x.drawImage(mat['s'+k],b[0]/Z,b[1]/Z,(b[2]-b[0])/Z,(b[3]-b[1])/Z)}
  if(RL)[1,2,3,4].forEach(stage);

  /* ---- movement ---- */
  function add(kind,o,t0,dur,side){var m=MOVE[kind],u=function(a){return lp(a[0],a[1],q())},s=side||(o.cx<W/2?-1:1);if(q()<.12)s=-s;
    o.t0=t0;o.dur=dur;o.end=t0+dur;o.ox=s*u(m.x);o.oy=u(m.y);o.rz=(q()-.5)*2*m.z;o.rx=(q()-.5)*2*m.t;o.ry=(.35+.65*q())*m.t*s;o.sc=u(m.s);o.pw=m.p;o.up=kind==='stone'?70+q()*60:18;o.kind=kind;items.push(o);return o}
  function at(s,f,dur){return lp(s[0],s[1]-dur,cl(f))}
  /* a moment that is drawn by a function instead of a piece: footing, floor shadows, dark rooms */
  function moment(t0,dur,fn){items.push({t0:t0,dur:dur,end:t0+dur,fn:fn})}

  /* foundation */
  tasks.push(function(){var F={p:D.foot,o:[],sub:[]};if(!RL)return;
    D.slab.forEach(function(s,i){if(!cells[1][i])return;var x=(s[0]+s[2]+s[4]+s[6])/4;items.push({t0:lp(T.slab[0],T.slab[1]-.72,cl(x/W+.12*(q()-.5))),dur:.72,cell:cells[1][i],pour:1})}); /* concrete is poured across the forms */
    items.forEach(function(o){o.end=o.t0+o.dur});rest(1,T.slab[0]+.1,T.slab[1]-.02);whole(1,T.slab[1]);items[items.length-1].under=1;
    /* lumber goes up in small crews: boards of one group come from the same side and turn the same way */
    D.lum.forEach(function(l,i){if(!cells[2][i])return;var dx=l[2]-l[0],dy=l[3]-l[1],L=Math.hypot(dx,dy),cx=(l[0]+l[2])/2,cy=(l[1]+l[3])/2,g=rng(Math.round(l[6]*46)*7919+(cx<W/2?17:91)),o={lum:l[7],far:0,L:L,w:l[4],a:Math.atan2(dy,dx),dx:l[9],dy:l[10],cx:cx,cy:cy,src:q(),e:l[7]%3,cell:cells[2][i]};
      o.bk=l[8];add('wood',o,at(T.frame,l[6],l[8]?.36:.52),l[8]?.36:.52);var sd=g()<.5?-1:1,m=MOVE.wood,j=function(){return .85+q()*.3};if(cx<W*.33)sd=-1;if(cx>W*.67)sd=1;
      o.ox=sd*lp(m.x[0],m.x[1],g())*j();o.oy=lp(m.y[0],m.y[1],g())*j();o.rz=(g()-.5)*1.1*j();o.rx=(g()-.5)*.9*j();o.ry=(.3+.6*g())*.7*sd;o.sc=lp(.5,2.1,g())*j();if(l[8]){o.ox*=.45;o.oy*=.6;o.sc*=.25}});
    rest(2,T.frame[0]+.35,T.frame[1]-.05);whole(2,T.frame[1])});
  tasks.push(function(){if(RL)return;var F={p:D.foot,o:[],sub:[]};
    D.slab.forEach(function(s,i){var b=box4(s,1),o=sprite(s,F,b,function(x){x.save();x.scale(1,.5);tile(x,mat.conc,.8);x.restore();var v=(q()-.5)*.09;x.fillStyle=v>0?'rgba(255,255,255,'+v+')':'rgba(40,42,44,'+(-v)+')';x.fillRect(0,0,W,H)},{rim:['rgba(255,255,255,.22)','rgba(58,60,62,.42)']});o.th=13;add('slab',o,at(T.slab,.2+.62*(i%11)/11+.14*q(),.66),.66)});
    moment(3.5,.95,footing);moment(T.frame[0]+.35,1.5,floorShade);
    /* framing */
    D.lum.forEach(function(l){var dx=l[2]-l[0],dy=l[3]-l[1],L=Math.hypot(dx,dy),o={lum:l[7],far:l[8],L:L,w:l[4],a:Math.atan2(dy,dx),dx:l[9],dy:l[10],cx:(l[0]+l[2])/2,cy:(l[1]+l[3])/2,src:q(),e:l[7]%3};
      add('wood',o,at(T.frame,l[6],.62),.62);if(o.far){o.sc*=.4;o.ox*=.6}});
    moment(7.6,.75,rooms)});
  function cuts(list,fn,n){for(var a=0;a<list.length;a+=n)(function(a){tasks.push(function(){for(var i=a;i<Math.min(list.length,a+n);i++)fn(list[i],i)})})(a)}
  cuts(D.pan,function(s,i){var pl=D.planes[s[8]],o=sprite(s,pl,s.slice(9,13),from(Lp),{rim:['rgba(255,232,190,.38)','rgba(52,30,12,.62)']});o.th=3.2;o.cell=RL&&cells[3][i];if(RL&&!o.cell)return;add('osb',o,at(T.pan,s[13],.52),.52)},40);
  if(RL)tasks.push(function(){rest(3,T.pan[0]+.2,T.pan[1]-.02);whole(3,T.pan[1])});
  tasks.push(function(){Lp.c.width=Lp.c.height=1});   /* big layers are let go as soon as their pieces are cut, so phones have room */
  tasks.push(function(){Lc=layer();if(RL){onto(Lc,4);return}var x=Lc.x;   /* siding: the photo, with real siding grain and raised battens over it */
    x.imageSmoothingQuality='high';x.drawImage(photo,0,0,W,H);
    D.flora.forEach(function(f){x.drawImage(Lc.c,f[0]*SS,(f[1]-12)*SS,(f[2]-f[0])*SS,10*SS,f[0],f[1]-2,f[2]-f[0],f[3]-f[1]+2)}); /* clean boards carried down behind shrubs, so planting only arrives with the landscaping */
    D.planes.forEach(function(p){if(p.roof)return;x.save();clipP(x,p.p);var syn=!D.field&&p.col;
      if(syn){x.fillStyle='rgb('+p.col+')';x.fillRect(0,0,W,H)} /* clean new boards in the wall's own colour: no lamps, shrubs or shadows printed on them */
      x.globalCompositeOperation='hard-light';x.globalAlpha=syn?.13:.15;tile(x,dt.lap,p.bd?.55:.5,!p.bd);x.globalCompositeOperation='source-over';x.globalAlpha=1;
      if(syn){if(p.bd)for(var u=p.x0;u<p.x0+900;u+=p.bd){ /* raised battens: sunlit face, bright edge, shadow beside it */
          x.fillStyle='rgba(255,255,255,.20)';x.fillRect(u-1.9,0,3.8,H);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(u-1.9,0,.7,H);x.fillStyle='rgba(22,28,38,.30)';x.fillRect(u+1.9,0,1,H);x.fillStyle='rgba(22,28,38,.10)';x.fillRect(u+2.9,0,1.6,H)}
        else for(var v=p.ly;v>0;v-=9){x.fillStyle='rgba(255,255,255,.20)';x.fillRect(0,v-8.6,W,1);x.fillStyle='rgba(18,20,24,.16)';x.fillRect(0,v-2.4,W,1.2);x.fillStyle='rgba(14,16,20,.44)';x.fillRect(0,v-1.2,W,1.2)}
        x.shadowColor='rgba(16,20,28,.55)';x.shadowBlur=13*SS;x.shadowOffsetY=6*SS;x.strokeStyle='rgba(20,24,30,.35)';x.lineWidth=1.5; /* soft shade under eaves and beside deeper walls */
        p.sub.forEach(function(j){x.beginPath();poly(x,D.planes[j].p);x.stroke()});D.planes.forEach(function(o){if(o.roof){x.beginPath();poly(x,o.p);x.stroke()}})}
      else if(p.bd)for(var u=p.x0;u<p.x0+900;u+=p.bd){x.fillStyle='rgba(255,255,255,.22)';x.fillRect(u-1.5,0,1,H);x.fillStyle='rgba(20,24,30,.17)';x.fillRect(u+1.5,0,1.1,H);x.fillStyle='rgba(20,24,30,.06)';x.fillRect(u+2.6,0,1.6,H)}
      x.restore()})});
  tasks.push(function(){Lr=layer();var x=Lr.x;x.imageSmoothingQuality='high';x.drawImage(photo,0,0,W,H);x.globalCompositeOperation='hard-light';if(D.metal){x.globalAlpha=.5;tile(x,dt.metal,.5)}else{x.globalAlpha=.30;tile(x,dt.shingle,.36);x.globalAlpha=.22;tile(x,dt.rough,.3)}});
  /* stone: each one has its own outline, colour and rough face, set in mortar */
  var tint=[];tasks.push(function(){if(!D.stone)return;var c=cv(16,16),x=c.getContext('2d'),k=photo.naturalWidth/W,s=D.stone;x.drawImage(photo,s[0]*k,s[1]*k,(s[2]-s[0])*k,(s[3]-s[1])*k,0,0,16,16);var d=x.getImageData(0,0,16,16).data;for(var i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>150)tint.push([d[i],d[i+1],d[i+2]]);if(!tint.length)tint.push([160,150,138]);var me=[0,1,2].map(function(i){return tint.reduce(function(a,c){return a+c[i]},0)/tint.length}),pull=D.field?.5:.15;tint=tint.map(function(c){return c.map(function(v,i){return Math.min(196,lp(v,me[i],pull))})})});
  function rock(s){var w=s[2]-s[0],h=s[7]-s[1],p=[],n=D.field?.3:.16,gp=D.field?1.3:.75,x0=s[0]+gp,y0=s[1]+gp,x1=s[2]-gp,y1=s[5]-gp,c=Math.min(w,h)*n,j=function(a){return q()*a};
    p.push(x0+c*(.3+j(1)),y0+j(c*.4),(x0+x1)/2+(q()-.5)*w*.2,y0+j(c*.25),x1-c*(.3+j(1)),y0+j(c*.4),x1-j(c*.35),y0+c*(.3+j(1)),x1-j(c*.35),y1-c*(.3+j(1)),x1-c*(.3+j(1)),y1-j(c*.4),(x0+x1)/2+(q()-.5)*w*.2,y1-j(c*.2),x0+c*(.3+j(1)),y1-j(c*.4),x0+j(c*.35),y1-c*(.3+j(1)),x0+j(c*.35),y0+c*(.3+j(1)));return p}
  cuts(D.frag,function(s,i){var pl=D.planes[s[8]],b=s.slice(9,13),k=s[14],o;
    if(RL&&k<3){if(!cells[4][i])return;if(k===2){o=sprite(s,pl,b,from(Lc),{path:rock(s),clad:1});o.th=6;o.cell=cells[4][i];add('stone',o,at(T.clad,s[13],.5),.5)}else{o=sprite(s,pl,b,from(Lc),{clad:1,rim:['rgba(255,255,255,.25)','rgba(16,20,26,.28)']});o.th=2.8;o.cell=cells[4][i];add('board',o,at(T.clad,s[13],.42),.42)}return}
    if(k===2){var pt=rock(s),c=tint[(q()*tint.length)|0],v=.92+q()*.34,hue=(q()-.4)*16,m=[0,1,2].map(function(i){return Math.min(255,c[i]*v+(1-i)*hue)|0});
      var mo=sprite(s,pl,b,function(x){x.fillStyle='rgb(138,131,121)';x.fillRect(b[0],b[1],W,H);x.globalCompositeOperation='hard-light';x.globalAlpha=.35;tile(x,dt.rough,.35);x.globalAlpha=1;x.globalCompositeOperation='source-over'},{clad:1});
      o=sprite(s,pl,b,function(x){x.fillStyle='rgb('+m+')';x.fillRect(b[0]-1,b[1]-1,W,H);x.save();x.globalCompositeOperation='hard-light';x.globalAlpha=.40;x.translate(-(q()*300|0),-(q()*300|0));tile(x,dt.rough,.5);x.restore();
        var gr=x.createLinearGradient(b[0],s[1],b[0]+4,s[5]);gr.addColorStop(0,'rgba(255,248,232,.24)');gr.addColorStop(.45,'rgba(255,248,232,0)');gr.addColorStop(1,'rgba(24,18,12,.34)');x.fillStyle=gr;x.fillRect(b[0]-1,b[1]-1,W,H);
        x.lineWidth=1.5;x.strokeStyle='rgba(28,22,16,.42)';x.beginPath();poly(x,pt);x.stroke()},{path:pt,clad:1});
      o.mortar=mo;o.th=6;add('stone',o,at(T.clad,s[13],.5),.5)}
    else if(k===1){o=sprite(s,pl,b,from(Lc),{clad:1,rim:['rgba(255,255,255,.20)','rgba(16,20,26,.24)']});o.th=2.6;add('board',o,at(T.clad,s[13],.38),.38)}
    else{o=sprite(s,pl,b,from(Lr),{rim:['rgba(255,255,255,.16)','rgba(0,0,0,.34)']});o.th=D.metal?2.2:2.8;o.metal=D.metal;add('roof',o,at(T.roof,s[13]*(pl.awn?1:.78),.5),.5)}},60);
  if(RL)tasks.push(function(){rest(4,T.clad[0]+.2,T.clad[1]-.02);whole(4,T.clad[1])});
  tasks.push(function(){Lc.c.width=Lc.c.height=Lr.c.width=Lr.c.height=1});
  tasks.push(function(){Li=layer();var x=Li.x;x.imageSmoothingQuality='high';x.drawImage(photo,0,0,W,H)});
  tasks.push(function(){var n=0,i=0;D.planes.forEach(function(p){n+=p.o.length});
    D.planes.forEach(function(p){p.o.forEach(function(o){var b=box4(o),mx=(b[0]+b[2])/2,my=(b[1]+b[3])/2,e=[];for(var k=0;k<8;k+=2)e.push(o[k]+(o[k]<mx?-5:5),o[k+1]+(o[k+1]<my?-5:4));
      var s=sprite(e,null,box4(e),from(Li));s.th=8;s.glass=1;add('glass',s,at(T.win,i++/Math.max(1,n-1),.5),.5)})})});
  cuts(D.trim,function(s){var o=sprite(s,null,box4(s,1),from(Li));o.th=5;add('trim',o,at(T.roof,s[9],.46),.46)},60);
  tasks.push(function(){Li.c.width=Li.c.height=1;tmp.width=tmp.height=1;
    sheets.forEach(function(c){var d=cv(SH,SH),x=d.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(20,14,9,.56)';x.fillRect(0,0,SH,SH);twins.push(d)});
    items.forEach(function(o,i){o.i=i});items.sort(function(a,b){return a.end-b.end||a.i-b.i});self.count=items.length});

  /* ---- one piece at progress u ---- */
  var I=[1,0,0,0,1,0,0,0,1];
  function turn(o,k){if(k<=0)return I;var a=o.rx*k,b=o.ry*k,c=o.rz*k,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
    return[cc*cb,cc*sb*sa-sc*ca,cc*sb*ca+sc*sa,sc*cb,sc*sb*sa+cc*ca,sc*sb*ca-cc*sa,-sb,cb*sa,cb*ca]}
  function piece(c,o,u){
    c.setTransform(R,0,0,R,0,0);
    if(o.fn){o.fn(c,ez(u));return}
    if(o.cell){var q=o.cell,ca=o.pour?ez(u):sg(u,.70,.94);if(ca>0){c.globalAlpha=ca;c.drawImage(q.s,q.x,q.y,q.w,q.h,q.X,q.Y,q.W,q.H);c.globalAlpha=1}if(o.pour||u>=1)return}
    var fly=u<1,e=fly?1-Math.pow(1-u,o.pw):1,k=1-e,kr=k*Math.sqrt(k),M=turn(o,kr),s=1+o.sc*k,X=o.cx+o.ox*k,Y=o.cy+o.oy*k-(fly?Math.sin(Math.PI*e)*o.up:0),al=fly?Math.min(1,u*(o.kind==='wood'?9:16))*(o.cell?1-sg(u,.90,1):1):1;
    if(o.lum!==undefined){board(c,o,M,s,X,Y,al,fly?0:1);return}
    var A=R*s,a0=A*M[0],b0=A*M[3],c0=A*M[1],d0=A*M[4],hw=o.w/2,hh=o.h/2,S=sheets[o.n],D2=twins[o.n];
    if(!fly){if(o.mortar){var m=o.mortar;c.drawImage(sheets[m.n],m.x,m.y,m.sw,m.sh,m.cx-m.w/2,m.cy-m.h/2,m.w,m.h)}
      if(o.kind==='trim'){c.globalAlpha=.22;c.drawImage(D2,o.x,o.y,o.sw,o.sh,o.cx-hw+1.2,o.cy-hh+2.4,o.w,o.h);c.globalAlpha=1}
      c.drawImage(S,o.x,o.y,o.sw,o.sh,o.cx-hw,o.cy-hh,o.w,o.h);return}
    /* shadow gathers on the wall as the piece comes in */
    if(!self.lite&&!o.cell&&u>.35&&(o.kind==='board'||o.kind==='stone'||o.kind==='glass')){c.globalAlpha=.30*sg(u,.35,.9);var f=26*k;c.drawImage(D2,o.x,o.y,o.sw,o.sh,o.cx-hw-sun[0]*f,o.cy-hh-sun[1]*f,o.w,o.h)}
    c.globalAlpha=al;
    if(self.lite&&o.w*o.h*s<260){c.setTransform(a0,b0,c0,d0,X*R,Y*R);c.drawImage(S,o.x,o.y,o.sw,o.sh,-hw,-hh,o.w,o.h);c.globalAlpha=1;return}
    /* thickness: the edge of the piece, seen past its face */
    var th=o.th,ex=-M[2]*th*A-(o.cx-W/2)*.0011*th*A*k,ey=-M[5]*th*A+.25*th*A*k,n=self.lite?1:Math.min(3,Math.ceil(Math.hypot(ex,ey)/2.2)),i;
    for(i=n;i>0;i--){c.setTransform(a0,b0,c0,d0,X*R+ex*i/n,Y*R+ey*i/n);c.drawImage(D2,o.x,o.y,o.sw,o.sh,-hw,-hh,o.w,o.h)}
    c.setTransform(a0,b0,c0,d0,X*R,Y*R);c.drawImage(S,o.x,o.y,o.sw,o.sh,-hw,-hh,o.w,o.h);
    /* the face turns in the light */
    var lit=shade([M[2],M[5],M[8]])-shade([0,0,1]);
    if(lit<(self.lite?-.16:-.03)){c.globalAlpha=al*Math.min(.7,-lit*1.05);c.drawImage(D2,o.x,o.y,o.sw,o.sh,-hw,-hh,o.w,o.h)}
    else if((o.metal||o.glass)&&lit>.02){c.globalCompositeOperation='lighter';c.globalAlpha=al*Math.min(.32,lit*1.6);c.drawImage(S,o.x,o.y,o.sw,o.sh,-hw,-hh,o.w,o.h);c.globalCompositeOperation='source-over'}
    c.globalAlpha=1}
  /* lumber is a true box: two or three faces, each with its own light, plus the cut end */
  function board(c,o,M,s,X,Y,al,set){
    var ca=Math.cos(o.a),sa=Math.sin(o.a),A=R*s,dl=Math.hypot(o.dx,o.dy)||1,dp=Math.max(dl,o.w*(set?0:1.7)),sx=-o.dx/dp,sy=-o.dy/dp;
    var v=function(x,y,z){return[M[0]*x+M[1]*y+M[2]*z,M[3]*x+M[4]*y+M[5]*z,M[6]*x+M[7]*y+M[8]*z]};
    var U=v(ca,sa,0),V=v(-sa,ca,0),N=v(0,0,1),p2=function(a){return[a[0]+a[2]*sx,a[1]+a[2]*sy]},u2=p2(U),v2=p2(V),n2=p2(N),hl=o.L/2,hw=o.w/2,row=o.lum*BH,tl=Math.min(BW,Math.max(60,o.L/o.w*BH)),t0=(BW-tl)*o.src,far=o.far?.70:1;
    var see=function(n){return n[0]*-sx+n[1]*-sy+n[2]>.001},lev=function(n,m){return Math.max(0,Math.min(LV-1,Math.round((shade(n)*(m||1)*far-.34)/.66*(LV-1))))};
    c.globalAlpha=al;
    if(set&&!o.far){c.fillStyle='rgba(34,18,8,.30)';c.setTransform(R*ca,R*sa,-R*sa,R*ca,(X-sun[0]*3.2+o.dx*.5)*R,(Y-sun[1]*2.4+o.dy*.5)*R);c.fillRect(-hl,-hw,o.L,o.w)}
    /* long side */
    var sd=see(V)?1:-1,VN=[V[0]*sd,V[1]*sd,V[2]*sd],cx=X*R+(v2[0]*sd*hw-n2[0]*dp/2)*A,cy=Y*R+(v2[1]*sd*hw-n2[1]*dp/2)*A;
    var kx=o.L/tl,ky=dp/BH,r2=((o.lum+5)%14)*BH;
    if(!(self.lite&&o.bk)){c.setTransform(u2[0]*A*kx,u2[1]*A*kx,-n2[0]*A*ky,-n2[1]*A*ky,cx,cy);c.drawImage(woods[lev(VN,.9)],t0,r2,tl,BH,-tl/2,-BH/2,tl,BH)}
    /* cut end */
    if(!set&&!self.lite){var es=see(U)?1:-1;c.setTransform(v2[0]*A*o.w/48,v2[1]*A*o.w/48,-n2[0]*A*dp/48,-n2[1]*A*dp/48,X*R+(u2[0]*es*hl-n2[0]*dp/2)*A,Y*R+(u2[1]*es*hl-n2[1]*dp/2)*A);c.drawImage(ends[o.e],-24,-24)}
    /* face */
    c.setTransform(u2[0]*A*kx,u2[1]*A*kx,v2[0]*A*o.w/BH,v2[1]*A*o.w/BH,X*R,Y*R);c.drawImage(woods[lev(N,1.06)],t0,row,tl,BH,-tl/2,-BH/2,tl,BH);
    c.globalAlpha=1}
  function rooms(c,a){ /* dark interior behind the openings once walls close in, with the cut edge of the wall around it */
    c.globalAlpha=a;D.planes.forEach(function(p){p.o.forEach(function(o){var b=box4(o),mx=(b[0]+b[2])/2,my=(b[1]+b[3])/2,dx=(W/2-mx)*.012,dy=(520-my)*.012+1;
      c.save();c.beginPath();poly(c,o);c.clip();c.fillStyle='#8d6a43';c.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);c.fillStyle='rgba(30,18,8,.35)';c.fillRect(b[0],b[1],b[2]-b[0],5);
      var g2=c.createLinearGradient(0,b[1],0,b[3]);g2.addColorStop(0,'#14100d');g2.addColorStop(.7,'#2a2019');g2.addColorStop(1,'#4a3b2c');c.fillStyle=g2;c.fillRect(b[0]+Math.max(0,dx),b[1]+Math.max(0,dy)+2,b[2]-b[0]-Math.abs(dx),b[3]-b[1]-Math.abs(dy)-2);c.restore()})});c.globalAlpha=1}
  function front(fn){var f=D.foot,n=f.length;for(var i=0;i<n;i+=2){var x1=f[(i+2)%n];if(x1-f[i]>1)fn(f[i],f[i+1],x1,f[(i+3)%n])}} /* the outline runs left to right along the front */
  function footing(c,a){var h=12*a;c.save();
    c.fillStyle='rgba(18,16,10,.13)';for(var k=1;k<6;k++)front(function(x0,y0,x1,y1){c.beginPath();c.moveTo(x0-k*1.6,y0+h-2);c.lineTo(x1+k*1.6,y1+h-2);c.lineTo(x1+k*1.6-sun[0]*k*2,y1+h+k*2*a);c.lineTo(x0-k*1.6-sun[0]*k*2,y0+h+k*2*a);c.fill()});
    front(function(x0,y0,x1,y1){var t=(y1-y0)/Math.max(1,x1-x0),l=cl(.80-t*1.1*(sun[0]<0?-1:1));c.save();c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.lineTo(x1,y1+h);c.lineTo(x0,y0+h);c.closePath();c.clip();tile(c,mat.conc,.5);c.fillStyle='rgba(28,28,28,'+(1-l).toFixed(2)+')';c.fillRect(0,0,W,H);
      var gr=c.createLinearGradient(0,Math.min(y0,y1),0,Math.max(y0,y1)+h);gr.addColorStop(0,'rgba(255,255,255,.10)');gr.addColorStop(1,'rgba(20,18,14,.42)');c.fillStyle=gr;c.fillRect(0,0,W,H);c.restore();
      c.strokeStyle='rgba(255,255,255,'+.45*a+')';c.lineWidth=1;c.beginPath();c.moveTo(x0,y0+.4);c.lineTo(x1,y1+.4);c.stroke()});c.restore()}
  /* sun through the studs falls across the slab */
  function floorShade(c,a){c.save();c.beginPath();poly(c,D.foot);c.clip();c.fillStyle='rgba(38,26,16,.17)';c.globalAlpha=a;
    D.lum.forEach(function(l){if(l[8]||Math.abs(l[0]-l[2])>1||Math.abs(l[3]-l[1])<40)return;var x=l[0],y=Math.max(l[1],l[3]),w=l[4];if(y<520)return;c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x+w/2,y);c.lineTo(x+w/2-sun[0]*150,y-44);c.lineTo(x-w/2-sun[0]*150,y-44);c.fill()});c.restore()}

  /* finished pieces are kept in one picture that grows as you scroll; a few saved copies make scrolling back just as quick */
  var acc,ax,have=-1,marks=[];
  function wipe(){ax.setTransform(1,0,0,1,0,0);ax.clearRect(0,0,acc.width,acc.height)}
  function settle(n){if(n===have)return;
    if(n<have||have<0){var b=null;marks.forEach(function(m){if(m.n<=n&&(!b||m.n>b.n))b=m});wipe();if(b){ax.drawImage(b.c,0,0);have=b.n}else have=0}
    else{b=null;marks.forEach(function(m){if(m.n<=n&&m.n>have&&(!b||m.n>b.n))b=m});if(b){wipe();ax.drawImage(b.c,0,0);have=b.n}}
    for(;have<n;have++)piece(ax,items[have],1)}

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
  /* the drawing stands up: walls and roofs as clean paper planes, near ones hiding what is behind, three line weights */
  var wp=null;
  function wire(t){var a=1-sg(t,5.0,6.3);if(t<T.wire[0]||a<=0)return;if(!wp)wp=D.planes.slice().sort(function(a,b){return a.z-b.z});var n=wp.length,ground=0;for(var k=1;k<D.foot.length;k+=2)ground=Math.max(ground,D.foot[k]);
    g.lineJoin='round';g.globalAlpha=1;
    wp.forEach(function(p,i){var u=ez(sg(t,T.wire[0]+.5*i/n,T.wire[0]+.5*i/n+.85));if(u<=0)return;var P=p.p,pts=[],b=-1e9,k;for(k=1;k<P.length;k+=2)b=Math.max(b,P[k]);b=p.roof||b<ground-70?ground-24:b;
      for(k=0;k<P.length;k+=2)pts.push(P[k],lp(b,P[k+1],u));var w=a*Math.min(1,u*1.6),X0=1e9,X1=0,Y0=1e9,Y1=0;for(k=0;k<pts.length;k+=2){X0=Math.min(X0,pts[k]);X1=Math.max(X1,pts[k]);Y0=Math.min(Y0,pts[k+1]);Y1=Math.max(Y1,pts[k+1])}
      g.beginPath();poly(g,pts);g.fillStyle=(p.roof?'rgba(214,222,229,':'rgba(244,246,247,')+(.62*w*(1-.45*sg(t,3.4,4.4))).toFixed(3)+')';g.fill();
      if(u>.55){g.save();g.clip();var d=(u-.55)/.45;g.strokeStyle='rgba(38,52,64,'+(.20*w*d).toFixed(3)+')';g.lineWidth=.6;g.beginPath();
        if(p.roof){for(k=1;k<4;k++){var y=lp(Y0,Y1,k/4);g.moveTo(X0,y);g.lineTo(lp(X0,X1,d),y)}}else for(k=X0+18;k<X1;k+=18){g.moveTo(k,Y1);g.lineTo(k,lp(Y1,Y0,d))}g.stroke();g.restore()}
      g.beginPath();poly(g,pts);g.strokeStyle='rgba(22,33,43,'+(.95*w).toFixed(3)+')';g.lineWidth=1.9;g.stroke();
      p.o.forEach(function(o){var q=[];for(var k=0;k<o.length;k+=2)q.push(o[k],lp(b,o[k+1],u));g.beginPath();poly(g,q);g.fillStyle='rgba(120,138,152,'+(.42*w).toFixed(3)+')';g.fill();g.strokeStyle='rgba(22,33,43,'+(.9*w).toFixed(3)+')';g.lineWidth=1.15;g.stroke();
        g.lineWidth=.6;g.beginPath();var c=q[2]-q[0]>70?3:2;for(k=1;k<c;k++){g.moveTo(lp(q[0],q[2],k/c),lp(q[1],q[3],k/c));g.lineTo(lp(q[6],q[4],k/c),lp(q[7],q[5],k/c))}g.stroke()})});
    /* dimension lines along the front, ticks only: no made-up measurements */
    var f=D.foot,m=f.length,dv=sg(t,2.5,3.2)*(1-sg(t,3.5,4.1));if(dv>0){g.strokeStyle='rgba(255,255,255,'+(.9*dv).toFixed(2)+')';g.lineWidth=1.2;for(k=0;k<m;k+=2){var x0=f[k],y0=f[k+1]+26,x1=f[(k+2)%m],y1=f[(k+3)%m]+26;if(x1-x0<40||y0<ground-60)continue;var x2=lp(x0,x1,dv),y2=lp(y0,y1,dv);g.beginPath();g.moveTo(x0+4,y0);g.lineTo(x2-4,y2);g.moveTo(x0+4,y0-9);g.lineTo(x0+4,y0+7);g.moveTo(x0,y0+4);g.lineTo(x0+8,y0-4);if(dv>.95){g.moveTo(x1-4,y1-9);g.lineTo(x1-4,y1+7);g.moveTo(x1-8,y1+4);g.lineTo(x1,y1-4)}g.stroke()}}}
  /* ---- one frame ---- */
  self.draw=function(t){
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,canvas.width,canvas.height);
    if(self.dead||t<T.stake[0]||t>T.photo[1]+.05)return;
    if(!self.ok){g.setTransform(R,0,0,R,0,0);plan(t);stakes(t);wire(t);if(D.fg.length&&lotImg){g.save();g.beginPath();D.fg.forEach(function(f){poly(g,f)});g.clip();g.drawImage(lotImg,0,0,W,H);g.restore()}return} /* pieces still being cut: the drawing on the land already works */
    var a=0,b=items.length,m;while(a<b){m=(a+b)>>1;items[m].end<=t?a=m+1:b=m}
    settle(a);g.drawImage(acc,0,0);g.setTransform(R,0,0,R,0,0);if(t<5.2)plan(t);stakes(t);
    if(RL){for(var z=a;z<items.length;z++){var y=items[z];if((y.pour||y.under)&&y.t0<t)piece(g,y,(t-y.t0)/y.dur)}g.setTransform(R,0,0,R,0,0);g.globalAlpha=1;wire(t)} /* concrete goes in under the standing outline */
    for(;a<items.length;a++){var o=items[a];if(o.pour||o.under)continue;if(o.t0<t)piece(g,o,(t-o.t0)/o.dur);else if(o.t0>t+3.5)break}
    g.setTransform(R,0,0,R,0,0);if(!RL)wire(t);
    if(D.fg.length&&lotImg){g.save();g.beginPath();D.fg.forEach(function(f){poly(g,f)});g.clip();g.drawImage(lotImg,0,0,W,H);g.restore()}}; /* trees that stand in front of the house */
  /* everything is cut and lit in short steps, so the page stays responsive while it gets ready */
  self.prepare=function(cb,bad){
    tasks.push(function(){acc=cv(canvas.width,canvas.height);ax=acc.getContext('2d');have=0;
      var mb=canvas.width*canvas.height*4/1048576,n=Math.max(4,Math.min(12,Math.floor((R<.95?34:84)/mb))),N=items.length;
      for(var k=1;k<=n;k++)(function(k){tasks.push(function(){var u=Math.round(N*k/n);settle(u);var c=cv(acc.width,acc.height);c.getContext('2d').drawImage(acc,0,0);marks.push({n:u,c:c})})})(k)});
    var i=0;(function go(){if(self.dead)return;try{var t0=performance.now();while(i<tasks.length&&performance.now()-t0<14){self.at=i;tasks[i++]()}if(i<tasks.length)setTimeout(go,0);else cb()}catch(e){self.dead=true;(bad||cb)(e)}})()};
  self.free=function(){self.dead=true;[tmp,acc].concat(made,sheets,twins,csheets,marks.map(function(m){return m.c}),[Lp,Lc,Lr,Li].map(function(l){return l&&l.c})).forEach(function(c){if(c)c.width=c.height=1});sheets=[];twins=[];marks=[];items=[];canvas.width=canvas.height=1};
}
Film.T=T;Film.W=W;Film.H=H;window.HomeFilm=Film;
})();
