(function(){
var B='/demo/tds-elite-window-cleaning/',$=function(s){return document.querySelector(s)},C=TD.clamp,SS=TD.ss;
var portrait=function(){return innerWidth<innerHeight||innerWidth<700};
function rnd(n){var s=Math.sin(n*12.9898)*43758.5453;return s-Math.floor(s)}
function prog(el){var r=el.getBoundingClientRect(),t=r.height-innerHeight;return t<=0?1:C(-r.top/t,0,1)}
var jobs=[];function reg(j){jobs.push(j)}
var dirty=true;addEventListener('scroll',function(){dirty=true},{passive:true});
function loop(){if(dirty||jobs.some(function(j){return j.anim&&j.anim()})){dirty=false;jobs.forEach(function(j){j.draw()})}requestAnimationFrame(loop)}
var lastW=0,lastH=0,rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(Math.abs(innerWidth-lastW)>2||Math.abs(innerHeight-lastH)>140){lastW=innerWidth;lastH=innerHeight;jobs.forEach(function(j){j.build&&j.build()});dirty=true}},160)});
lastW=innerWidth;lastH=innerHeight;
if(TD.reduce||!document.createElement('canvas').getContext){document.documentElement.classList.add('nofx')}

/* ---------- HERO: scroll drives the squeegee ---------- */
function hero(img){
 var wrap=$('#hero'),cv=$('#hc'),g,W,H,d,u,fit,base,dirt,wet,cur=0,tgt=0;
 function build(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);W=z.W;H=z.H;d=z.d;g=cv.getContext('2d');fit=TD.fit(img.width,img.height,W,H,.5);base=TD.scene(img,W,H,fit);dirt=TD.dirt(base,W,H,{seed:3,haze:.34,drops:50,wa:.95});u=Math.max(W/1440,.8*d);
  /* water texture prepared once at screen size for the wet film behind the blade */
  wet=document.createElement('canvas');wet.width=W;wet.height=H;var wg=wet.getContext('2d');if(TD.water&&TD.water.width){var ws=Math.max(W/TD.water.width,H/TD.water.height);wg.drawImage(TD.water,0,0,TD.water.width*ws,TD.water.height*ws)}}
 function band(ex,x0,x1,a,tex,off){
  g.save();g.beginPath();g.moveTo(ex(-80)-x1,-80);g.lineTo(ex(-80)-x0,-80);g.lineTo(ex(H+80)-x0,H+80);g.lineTo(ex(H+80)-x1,H+80);g.closePath();g.clip();
  g.globalCompositeOperation='screen';g.globalAlpha=a;g.drawImage(tex,0,off-H);g.drawImage(tex,0,off);g.restore()}
 function draw(){
  tgt=prog(wrap);cur+=(tgt-cur)*.22;if(Math.abs(tgt-cur)<.0006)cur=tgt;
  var p=cur,q=C((p-.03)/.9,0,1);q=q*q*(3-2*q)*.45+q*.55;
  var tilt=.07,tn=Math.tan(tilt),bx=(-.12+1.24*q)*W,cy=H*.5+Math.sin(q*9)*H*.012;
  function ex(y){return bx-(y-cy)*tn}
  g.globalCompositeOperation='source-over';g.globalAlpha=1;g.drawImage(base,0,0);
  /* dirty, cloudy glass ahead of the blade (the clean photo shows behind it) */
  g.save();g.beginPath();g.moveTo(ex(-80),-80);g.lineTo(W+120,-80);g.lineTo(W+120,H+80);g.lineTo(ex(H+80),H+80);g.closePath();g.clip();g.drawImage(dirt,0,0);
  /* soap and moisture pushed ahead of the blade */
  var wb=g.createLinearGradient(bx-20*u,0,bx+150*u,0);wb.addColorStop(0,'rgba(255,255,255,.0)');wb.addColorStop(.12,'rgba(244,251,255,.34)');wb.addColorStop(.5,'rgba(235,246,252,.12)');wb.addColorStop(1,'rgba(235,246,252,0)');g.fillStyle=wb;g.fillRect(bx-200*u,-80,W,H+160);g.restore();
  /* thin wet film left behind: droplet texture fading away from the blade, drifting down */
  if(q>0&&q<1){var off=(q*H*.35)%H,k;for(k=0;k<6;k++)band(ex,k*30*u,(k+1)*30*u+2,.7*Math.pow(1-k/6,1.7),wet,off)}
  /* water gathering on the rubber edge, then the squeegee itself */
  if(q>0&&q<1){
   var gl=g.createLinearGradient(bx-9*u,0,bx+3*u,0);gl.addColorStop(0,'rgba(255,255,255,0)');gl.addColorStop(.7,'rgba(240,250,255,.55)');gl.addColorStop(1,'rgba(255,255,255,0)');
   g.save();g.beginPath();g.moveTo(ex(-80)-9*u,-80);g.lineTo(ex(-80)+3*u,-80);g.lineTo(ex(H+80)+3*u,H+80);g.lineTo(ex(H+80)-9*u,H+80);g.closePath();g.fillStyle=gl;g.fill();g.restore();
   TD.beads(g,ex,H,u*.7,q*3,rnd);TD.squeegee(g,bx,cy,H*1.12,tilt,u)}
  /* slow glass reflection that travels with the scroll */
  g.save();g.globalCompositeOperation='screen';g.translate(W*(.1+p*1.1),H*.5);g.rotate(-.42);var rg=g.createLinearGradient(-W*.16,0,W*.16,0);rg.addColorStop(0,'rgba(255,255,255,0)');rg.addColorStop(.5,'rgba(255,255,255,.12)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(-W*.16,-H,W*.32,H*2);
  var rg2=g.createLinearGradient(W*.2,0,W*.25,0);rg2.addColorStop(0,'rgba(255,255,255,0)');rg2.addColorStop(.5,'rgba(255,255,255,.08)');rg2.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg2;g.fillRect(W*.2,-H,W*.05,H*2);g.restore();
  var cue=$('#cue');if(cue)cue.style.opacity=p>.05?0:1;
  hero.p=p}
 build();reg({build:build,draw:draw,anim:function(){return Math.abs(prog(wrap)-cur)>.0006}});
 var c=$('#cue');if(c)c.onclick=function(){scrollTo({top:wrap.offsetTop+wrap.offsetHeight-innerHeight,behavior:'smooth'})}
}

/* ---------- PASS THROUGH THE GLASS ---------- */
function pass(hi,inter){
 var wrap=$('#pass'),cv=$('#pc'),inEl=wrap.querySelector('.in'),sh=$('#ps'),cp=$('#pcopy'),g,W,H,fit,hole=[455,540,1115,355];
 function build(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);W=z.W;H=z.H;g=cv.getContext('2d');fit=TD.fit(hi.width,hi.height,W,H,.5)}
 function draw(){
  var t=prog(wrap),e=SS(0,.62,t);
  var gx=fit.x+hole[0]*fit.s,gy=fit.y+hole[1]*fit.s,gw=hole[2]*fit.s,gh=hole[3]*fit.s,cx=gx+gw/2,cyy=gy+gh/2;
  var sMax=1.06*H/gh,s=1+(sMax-1)*e;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
  var fa=1-SS(.6,.8,t);cv.style.opacity=fa;
  if(fa>0){
   g.save();g.translate((W/2-cx)*e,(H/2-cyy)*e);g.translate(cx,cyy);g.scale(s,s);g.translate(-cx,-cyy);
   g.imageSmoothingQuality='high';
   /* interior seen through the glass, with its own parallax zoom */
   g.save();g.beginPath();g.rect(gx,gy,gw,gh);g.clip();var k=Math.max(gw/inter.width,gh/inter.height)*(1+.3*e),iw=inter.width*k,ih=inter.height*k;g.drawImage(inter,cx-iw/2,cyy-ih/2,iw,ih);
   var vg=g.createLinearGradient(gx,gy,gx+gw,gy+gh);vg.addColorStop(0,'rgba(255,255,255,.18)');vg.addColorStop(.5,'rgba(255,255,255,0)');vg.addColorStop(1,'rgba(255,255,255,.08)');g.fillStyle=vg;g.fillRect(gx,gy,gw,gh);g.restore();
   /* house with the glass cut out */
   g.beginPath();g.rect(-1e5,-1e5,2e5,2e5);g.rect(gx,gy,gw,gh);g.clip('evenodd');g.drawImage(hi,fit.x,fit.y,fit.w,fit.h);
   g.restore()}
  var ta=SS(.7,.88,t);sh.style.opacity=ta;cp.style.opacity=ta;cp.style.transform='translateY('+(24*(1-ta))+'px)'}
 build();reg({build:build,draw:draw})
}


/* ---------- WINDOW FRAME PASS: residential to commercial ---------- */
function gpass(a,b){
 var wrap=$('#gpass'),cv=$('#gc'),cp=$('#gcopy'),g,W,H,fitB,baseB,dirtB,SR=[[222,487,423,360],[665,560,110,295],[790,563,168,290],[1395,480,435,385],[1010,600,100,260],[1210,605,100,240]];
 function build(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);W=z.W;H=z.H;g=cv.getContext('2d');fitB=TD.fit(b.width,b.height,W,H,portrait()?.5:.5);baseB=TD.scene(b,W,H,fitB);dirtB=TD.dirt(baseB,W,H,{seed:10,milky:1.8,haze:.45,drops:60})}
 function u2(){return Math.max(W/1440,.8*Math.min(devicePixelRatio||1,2))}
 function draw(){
  var t=prog(wrap),e=SS(.12,.9,t),ee=e*e*(3-2*e),U=u2();
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
  var fa=TD.fit(a.width,a.height,W,H,.5);
  g.save();g.translate(W/2,H/2);g.scale(1+ee*.5,1+ee*.5);g.translate(-W/2,-H/2);g.imageSmoothingQuality='high';g.drawImage(a,fa.x,fa.y,fa.w,fa.h);g.fillStyle='rgba(7,27,53,'+(.1+.55*ee)+')';g.fillRect(0,0,W,H);g.restore();
  var fw0=Math.min(W*.3,H*.34),fh0=fw0*1.25;var gw=fw0+(W*1.55-fw0)*ee,gh=fh0+(H*1.6-fh0)*ee;
  var cx=W/2,cy=H/2,x=cx-gw/2,y=cy-gh/2,bw=Math.max(9*U,Math.min(gw,gh)*.03);
  g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=60*U;g.shadowOffsetY=24*U;g.fillStyle='#050c16';g.fillRect(x-bw,y-bw,gw+2*bw,gh+2*bw);g.restore();
  /* storefront through the glass: same fit as the commercial section so the hand-off is seamless; it zooms back from 1.35 to 1 */
  g.save();g.beginPath();g.rect(x,y,gw,gh);g.clip();
  var k=1.35-.35*ee;g.translate(cx,cy);g.scale(k,k);g.translate(-cx,-cy);g.drawImage(baseB,0,0);
  var al=SS(.5,.95,ee);if(al>0){SR.forEach(function(r){var rx=fitB.x+r[0]*fitB.s,ry=fitB.y+r[1]*fitB.s,rw=r[2]*fitB.s,rh=r[3]*fitB.s;g.save();g.beginPath();g.rect(rx,ry,rw,rh);g.clip();g.globalAlpha=al;g.drawImage(dirtB,0,0);g.restore()})}
  g.restore();
  g.save();g.beginPath();g.rect(x,y,gw,gh);g.clip();g.globalCompositeOperation='screen';g.translate(x+gw*(-.2+1.4*t),cy);g.rotate(-.5);var rg=g.createLinearGradient(-gw*.12,0,gw*.12,0);rg.addColorStop(0,'rgba(255,255,255,0)');rg.addColorStop(.5,'rgba(255,255,255,'+(.2*(1-ee))+')');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(-gw*.12,-gh,gw*.24,gh*2);g.restore();
  function bar(px,py,pw,ph,vert,o){var gr=vert?g.createLinearGradient(px,0,px+pw,0):g.createLinearGradient(0,py,0,py+ph);gr.addColorStop(0,'#050c16');gr.addColorStop(.3,'#1b3350');gr.addColorStop(.5,'#3e607f');gr.addColorStop(.72,'#14283f');gr.addColorStop(1,'#040a13');g.globalAlpha=o==null?1:o;g.fillStyle=gr;g.fillRect(px,py,pw,ph);g.globalAlpha=1}
  var fo=1-SS(.82,.98,ee);
  bar(x-bw,y-bw,gw+2*bw,bw,false,fo);bar(x-bw,y+gh,gw+2*bw,bw,false,fo);bar(x-bw,y-bw,bw,gh+2*bw,true,fo);bar(x+gw,y-bw,bw,gh+2*bw,true,fo);
  var mw=bw*.55;bar(cx-mw/2,y,mw,gh,true,fo);bar(x,cy+gh*.1-mw/2,gw,mw,false,fo);
  var vg=g.createRadialGradient(cx,cy,Math.min(W,H)*.3,cx,cy,Math.max(W,H)*.9);vg.addColorStop(0,'rgba(7,27,53,0)');vg.addColorStop(1,'rgba(7,27,53,'+(.55*(1-ee))+')');g.fillStyle=vg;g.fillRect(0,0,W,H);
  var ta=SS(.0,.14,t)*(1-SS(.34,.5,t));cp.style.opacity=ta;cp.style.transform='translateY(calc(-50% + '+(-60*SS(.1,.5,t))+'px))'}
 build();reg({build:build,draw:draw})
}

/* ---------- PANES: windows turn clear one by one ---------- */
function panes(id,img,rects,focus,cnt){
 var wrap=$('#'+id),cv=wrap.querySelector('canvas'),g,W,H,fit,base,dirt,cnEl=cnt&&$(cnt);
 function build(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);W=z.W;H=z.H;g=cv.getContext('2d');fit=TD.fit(img.width,img.height,W,H,portrait()?focus:.5);base=TD.scene(img,W,H,fit);dirt=TD.dirt(base,W,H,{seed:id.length*5,milky:1.8,haze:.45,drops:60})}
 function draw(){
  var p=prog(wrap),n=rects.length,done=0;g.drawImage(base,0,0);
  rects.forEach(function(r,i){var a0=.08+i/n*.72,a=1-SS(a0,a0+.2,p);var x=fit.x+r[0]*fit.s,y=fit.y+r[1]*fit.s,w=r[2]*fit.s,h=r[3]*fit.s;
   if(a<.02)done++;
   if(a>0){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.globalAlpha=a;g.drawImage(dirt,0,0);g.globalAlpha=1;g.restore()}
   var s=SS(a0-.02,a0+.2,p)*(1-SS(a0+.2,a0+.34,p));if(s>.01){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();TD.sheen(g,x-w*.3,y,w*1.6,h,.5*s);g.restore()}
   if(a<.5){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();TD.sheen(g,x,y,w,h,.1*(1-a));g.restore()}});
  g.fillStyle='rgba(255,236,200,'+(.1*SS(.1,.85,p))+')';g.fillRect(0,0,W,H);
  if(cnEl)cnEl.textContent=done}
 build();reg({build:build,draw:draw})
}

/* ---------- SEE THE DIFFERENCE: hand-driven squeegee ---------- */
function diff(imgs){
 var cv=$('#dc'),pg=$('#dp'),pn=$('#dn'),rg=$('#dr'),g,W,H,d,u,base,dirtL,wipe,wg,small,sg,last=null,pulse=0,scene=0,hasDrawn=false;
 var rects=[[[515,435,60,130],[770,455,60,105],[975,462,55,103],[1375,437,57,126],[513,690,62,140],[768,697,60,123],[1370,695,63,128],[1565,697,60,126]],[[222,487,423,360],[790,563,168,290],[1395,480,435,385]]];
 function build(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);W=z.W;H=z.H;d=z.d;g=cv.getContext('2d');u=Math.max(W/1440,.8*d)*1.4;var im=imgs[scene],f=TD.fit(im.width,im.height,W,H,.5);base=TD.scene(im,W,H,f);dirtL=TD.dirt(base,W,H,{seed:21+scene,haze:.34});wipe=document.createElement('canvas');wipe.width=W;wipe.height=H;wg=wipe.getContext('2d');small=document.createElement('canvas');small.width=64;small.height=40;sg=small.getContext('2d');last=null;set(0);render()}
 function sweep(x0,y0,x1,y1,half){var tn=.09;[[wg,1],[sg,64/W]].forEach(function(a){var c=a[0],k=a[1];c.fillStyle='#fff';c.beginPath();var h=half*k;c.moveTo(x0*k-(-h)*tn,(y0-half)*k);c.lineTo(x1*k+h*tn,(y1-half)*k);c.lineTo(x1*k-h*tn,(y1+half)*k);c.lineTo(x0*k+h*tn,(y0+half)*k);c.closePath();c.fill()});}
 function pct(){var a=sg.getImageData(0,0,64,40).data,n=0,i;for(i=3;i<a.length;i+=4)if(a[i]>128)n++;return Math.round(n/(64*40)*100)}
 function set(v){pg.style.width=v+'%';pn.textContent=v+'%'}
 function render(px,py){
  g.globalCompositeOperation='source-over';g.drawImage(base,0,0);
  var L=document.createElement('canvas');L.width=W;L.height=H;var lg=L.getContext('2d');lg.drawImage(dirtL,0,0);lg.globalCompositeOperation='destination-out';lg.drawImage(wipe,0,0);g.drawImage(L,0,0);
  var R=document.createElement('canvas');R.width=W;R.height=H;var rgc=R.getContext('2d');TD.sheen(rgc,0,0,W,H,.2);rgc.globalCompositeOperation='destination-in';rgc.drawImage(wipe,0,0);g.drawImage(R,0,0);
  if(px!=null){var y=py,tilt=.09;function ex(yy){return px-(yy-y)*tilt}TD.beads(g,ex,H,u*.8,px/W*3,rnd);TD.squeegee(g,px,y,H*.62,tilt,u*.75)}}
 function pos(e){var r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]}
 function move(x,y){x=C(x,0,W);y=C(y,H*.2,H*.8);if(last)sweep(last[0],last[1],x,y,H*.31);else sweep(x,y,x,y,H*.31);last=[x,y];var v=pct();set(v);rg.value=Math.max(+rg.value,Math.min(100,Math.round(x/W*100)));render(x,y)}
 cv.addEventListener('pointerdown',function(e){cv.setPointerCapture(e.pointerId);var p=pos(e);last=null;move(p[0],p[1]);$('.hint').style.display='none'});
 cv.addEventListener('pointermove',function(e){if(e.buttons||e.pointerType==='touch'&&cv.hasPointerCapture(e.pointerId)){var p=pos(e);move(p[0],p[1])}});
 cv.addEventListener('pointerup',function(){last=null;render()});
 cv.addEventListener('keydown',function(e){var s=W*.05,l=last||[0,H/2];if(e.key==='ArrowRight'){move(l[0]+s,l[1]);e.preventDefault()}else if(e.key==='ArrowLeft'){move(l[0]-s,l[1]);e.preventDefault()}else if(e.key==='ArrowDown'){move(l[0],l[1]+H*.05);e.preventDefault()}else if(e.key==='ArrowUp'){move(l[0],l[1]-H*.05);e.preventDefault()}});
 rg.addEventListener('input',function(){var x=rg.value/100*W,prev=last?last[0]:0;sweep(Math.min(prev,x),H/2,x,H/2,H*.8);last=[x,H/2];set(pct());render(x,H/2)});
 function reset(){rg.value=0;build()}
 $('#rs').onclick=reset;
 [['#t1',0],['#t2',1]].forEach(function(a){$(a[0]).onclick=function(){scene=a[1];$('#t1').setAttribute('aria-pressed',scene==0);$('#t2').setAttribute('aria-pressed',scene==1);reset()}});
 var io=new IntersectionObserver(function(en){if(en[0].isIntersecting&&!hasDrawn){hasDrawn=true;build()}},{rootMargin:'200px'});io.observe(cv);
 reg({build:function(){if(hasDrawn)build()},draw:function(){}})
}

/* ---------- small things ---------- */
function story(){var t=$('#tl');if(!t)return;var its=t.querySelectorAll('.it');function u(){var r=t.getBoundingClientRect(),p=C((innerHeight*.7-r.top)/r.height,0,1);t.style.setProperty('--p',p);its.forEach(function(e,i){e.classList.toggle('on',p>(i+.15)/its.length-.1)})}addEventListener('scroll',u,{passive:true});u()}
function van(){
 var sec=$('#van'),st=$('#vstage'),vs=$('#vs'),bg=$('#vbg'),wr=$('#wr'),wf=$('#wf');
 function u(){var W=st.clientWidth,vw=vs.offsetWidth,p=TD.reduce?1:prog(sec),m=C(p/.62,0,1),e=1-Math.pow(1-m,2.4);
  var x0=-vw*1.08,x1=(W-vw)/2,x=x0+(x1-x0)*e;vs.style.transform='translate3d('+x.toFixed(1)+'px,0,0)';
  var wpx=vw*.118/2,ang=TD.reduce?0:(x-x0)/wpx*57.2958;wr.style.transform='rotate('+ang.toFixed(1)+'deg)';wf.style.transform='rotate('+ang.toFixed(1)+'deg)';
  /* a little body rock as it brakes, ground parallax */
  var br=Math.sin(Math.PI*C((m-.78)/.22,0,1))*.35*(1-e);vs.style.transform+=' rotate('+(br).toFixed(2)+'deg)';
  var bp=TD.reduce?.3:p;bg.style.transform='translate3d('+(-bp*W*.03).toFixed(1)+'px,0,0) scale('+(1.04+.03*bp)+')'}
 addEventListener('scroll',u,{passive:true});addEventListener('resize',u);u()}
function latest(){fetch(B+'data/projects.json').then(function(r){return r.json()}).then(function(j){var p=j.projects.filter(function(x){return x.published}).sort(function(a,b){return b.date.localeCompare(a.date)})[0];if(!p)return;var h='<div class="ba" id="lba"><img src="'+B+p.before+'" alt="Before cleaning"><img class="af" src="'+B+p.after+'" alt="After cleaning"><span class="ln"></span><span class="lb" style="left:12px">Before</span><span class="lb" style="right:12px">After</span><input type="range" min="0" max="100" value="50" aria-label="Compare before and after"></div><div><h3 style="font-size:clamp(28px,3.4vw,48px)"></h3><p class="note" style="font-size:15px;margin-top:12px"></p><a class="btn ink" style="margin-top:20px" href="'+B+'gallery/'+p.slug+'/">View project</a></div>';var el=$('#lp');el.innerHTML=h;el.querySelector('h3').textContent=p.title;el.querySelector('p').textContent=p.description;var r=el.querySelector('input'),af=el.querySelector('.af'),ln=el.querySelector('.ln');r.oninput=function(){af.style.clipPath='inset(0 0 0 '+r.value+'%)';ln.style.left=r.value+'%'}}).catch(function(){})}
function area(){fetch(B+'data/areas.json').then(function(r){return r.json()}).then(function(j){var T=j.towns.filter(function(t){return t.confirmed}),m=T[0],W=800,H=520,s='<svg viewBox="0 0 '+W+' '+H+'" aria-hidden="true">',i;for(i=1;i<8;i++)s+='<line x1="'+i*W/8+'" y1="0" x2="'+i*W/8+'" y2="'+H+'" stroke="#123a62"/>';for(i=1;i<6;i++)s+='<line x1="0" y1="'+i*H/6+'" x2="'+W+'" y2="'+i*H/6+'" stroke="#123a62"/>';
 T.forEach(function(t){var x=W/2+(t.lon-m.lon)*420,y=H/2-(t.lat-m.lat)*560;s+='<circle cx="'+x+'" cy="'+y+'" r="46" fill="none" stroke="#00CFEA" stroke-opacity=".25"/><circle cx="'+x+'" cy="'+y+'" r="22" fill="none" stroke="#00CFEA" stroke-opacity=".45"/><circle cx="'+x+'" cy="'+y+'" r="9" fill="#00CFEA"/><text x="'+(x+18)+'" y="'+(y+6)+'">'+t.name+', '+t.state+'</text>'});
 s+='<text x="24" y="'+(H-22)+'" style="font-size:12px;fill:#7fb2d3">Only the business location is marked</text></svg>';$('#map').innerHTML=s}).catch(function(){})}
$('#zf').onsubmit=function(e){e.preventDefault();$('#zm').textContent='This demo does not send your ZIP. In the live site it would go to the business. For now, call 608-214-4406 to ask about '+$('#zi').value+'.'};

Promise.all([TD.load(B+'img/hero.webp'),TD.load(B+'img/interior.webp'),TD.load(B+'img/house.webp'),TD.load(B+'img/store.webp'),TD.load(B+'img/squeegee.webp').then(function(i){TD.sq=i},function(){}),TD.load(B+'img/water.webp').then(function(i){TD.water=i},function(){})]).then(function(im){
 if(!document.documentElement.classList.contains('nofx')){
  hero(im[0]);pass(im[0],im[1]);
  panes('residential',im[2],[[515,435,60,130],[770,455,60,105],[975,462,55,103],[1375,437,57,126],[513,690,62,140],[768,697,60,123],[1370,695,63,128],[1565,697,60,126],[327,710,32,120]],.45,'#rn');
  panes('commercial',im[3],[[222,487,423,360],[665,560,110,295],[790,563,168,290],[1395,480,435,385],[1010,600,100,260],[1210,605,100,240]],.5,null);
  gpass(im[2],im[3]);diff(im.slice(2));loop()
 }else{var c=$('#pcopy');c.style.opacity=1;c.style.transform='none';$('#ps').style.opacity=1;['residential','commercial'].forEach(function(id){var cvs=$('#'+id+' canvas');cvs.style.display='none'})}
});
story();van();latest();area();
(function(){var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.2,rootMargin:'0px 0px -8% 0px'});document.querySelectorAll('section.ownsec,.ownh').forEach(function(el){io.observe(el)});
 var oi=$('.ownimg');if(oi&&!TD.reduce)addEventListener('scroll',function(){var r=oi.parentNode.getBoundingClientRect();oi.style.setProperty('--py',(r.top*-.08).toFixed(1)+'px')},{passive:true});
 if(matchMedia('(pointer:fine)').matches&&!TD.reduce){document.querySelectorAll('.btn').forEach(function(b){b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();b.style.transform='translate('+((e.clientX-r.left-r.width/2)*.18).toFixed(1)+'px,'+((e.clientY-r.top-r.height/2)*.28).toFixed(1)+'px)'});b.addEventListener('pointerleave',function(){b.style.transform='';});b.style.transition='transform .25s ease,background .2s,color .2s'})}})();
})();
