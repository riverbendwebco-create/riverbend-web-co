/* Shared glass, dirt and squeegee drawing for T&D's Elite demo. Canvas 2D, no libraries. */
(function(){
var TD=window.TD={};
TD.reduce=document.documentElement.classList.contains('calm'); /* less motion asked for: only the flight around the house is replaced, by a soft change of view */
TD.load=function(s){return new Promise(function(res,rej){var i=new Image();i.onload=function(){res(i)};i.onerror=rej;i.src=s})};
TD.rng=function(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
TD.clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
TD.ss=function(a,b,v){v=TD.clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
/* cover fit with a horizontal focus point (0..1 of image width) */
TD.fit=function(iw,ih,W,H,fx){var s=Math.max(W/iw,H/ih),w=iw*s,h=ih*s;fx=fx==null?.5:fx;var x=TD.clamp(W/2-fx*w,W-w,0);return{s:s,x:x,y:(H-h)/2,w:w,h:h}};
TD.size=function(c,cssW,cssH){var d=Math.min(devicePixelRatio||1,2);var W=Math.round(cssW*d),H=Math.round(cssH*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H}return{W:W,H:H,d:d}};
TD.scene=function(img,W,H,f){var c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,f.x,f.y,f.w,f.h);return c};
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
/* Dirty glass layer built from the sharp scene: blurred copy, haze, grime, streaks, water spots, lens droplets. */
TD.dirt=function(base,W,H,o){o=o||{};var R=TD.rng(o.seed||11),mil=o.milky||0,u=Math.max(W/1440,.8*Math.min(devicePixelRatio||1,2));
 var c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');g.imageSmoothingQuality='high';
 var a=document.createElement('canvas');a.width=Math.max(24,W>>3);a.height=Math.max(14,H>>3);var ag=a.getContext('2d');ag.imageSmoothingQuality='high';ag.drawImage(base,0,0,a.width,a.height);
 var b=document.createElement('canvas');b.width=Math.max(12,a.width>>2);b.height=Math.max(8,a.height>>2);var bg=b.getContext('2d');bg.imageSmoothingQuality='high';bg.drawImage(a,0,0,b.width,b.height);
 g.drawImage(b,0,0,W,H);g.globalAlpha=.55;g.drawImage(a,0,0,W,H);g.globalAlpha=1;
 g.fillStyle='rgba(152,162,154,'+(o.haze||.30)+')';g.fillRect(0,0,W,H);
 g.fillStyle='rgba(255,255,255,'+(.05+mil*.25)+')';g.fillRect(0,0,W,H);
 var n=Math.round(70*W*H/1.4e6),i;
 for(i=0;i<n;i++){var x=R()*W,y=R()*H,r=(30+R()*150)*u,e=Math.pow(R(),.6);var gr=g.createRadialGradient(x,y,0,x,y,r);var col=R()<.5?'112,108,88':'70,78,72';gr.addColorStop(0,'rgba('+col+','+(.05+R()*.07)+')');gr.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 for(i=0;i<150*W/1440;i++){var sx=R()*W,sy=R()*H*.8,L=(90+R()*520)*u,w=(1+R()*3.2)*u;var lg=g.createLinearGradient(0,sy,0,sy+L);var lite=R()<.35;var cc=lite?'255,255,255':'72,82,78';var al=lite?.22:.2;lg.addColorStop(0,'rgba('+cc+',0)');lg.addColorStop(.25,'rgba('+cc+','+al+')');lg.addColorStop(1,'rgba('+cc+',0)');g.fillStyle=lg;g.fillRect(sx,sy,w,L)}
 for(i=0;i<1500*W*H/2e6;i++){var px=R()*W,py=R()*H,pr=(.6+R()*2.2)*u;g.fillStyle='rgba(60,66,60,'+(.18+R()*.25)+')';g.beginPath();g.arc(px,py,pr,0,6.283);g.fill()}
 for(i=0;i<140*W*H/2e6;i++){var qx=R()*W,qy=R()*H,qr=(3+R()*8)*u;g.strokeStyle='rgba(235,240,236,'+(.16+R()*.14)+')';g.lineWidth=1.2*u;g.beginPath();g.arc(qx,qy,qr,0,6.283);g.stroke();g.fillStyle='rgba(95,100,92,.10)';g.fill()}
 var wi=o.water||TD.water;if(wi&&wi.width){var ws=Math.max(W/wi.width,H/wi.height),ww=wi.width*ws,wh=wi.height*ws;g.save();g.globalCompositeOperation='screen';g.globalAlpha=o.wa==null?.8:o.wa;g.drawImage(wi,(W-ww)/2,(H-wh)/2,ww,wh);g.globalAlpha=.35*(o.wa==null?1:o.wa/.8);g.translate(W,0);g.scale(-1,1);g.drawImage(wi,(W-ww)/3,(H-wh)/2-H*.08,ww*1.1,wh*1.1);g.restore()}
 var nd=Math.round((o.drops==null?300:o.drops)*W*H/2e6);
 for(i=0;i<nd;i++){var dx=R()*W,dy=R()*H,dr=(3+Math.pow(R(),2.2)*11)*u;
  g.save();g.beginPath();g.arc(dx,dy,dr,0,6.283);g.clip();g.translate(dx,dy);g.scale(-1,-1);var s=dr*1.05;g.drawImage(base,dx-s,dy-s,s*2,s*2,-dr,-dr,dr*2,dr*2);
  var sh=g.createRadialGradient(0,0,dr*.45,0,0,dr);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.38)');g.fillStyle=sh;g.fillRect(-dr,-dr,dr*2,dr*2);g.restore();
  g.strokeStyle='rgba(20,28,30,.42)';g.lineWidth=Math.max(.8,dr*.12);g.beginPath();g.arc(dx,dy,dr,0,6.283);g.stroke();
  g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(dx-dr*.35,dy+dr*.4,Math.max(.7,dr*.16),0,6.283);g.fill();
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=Math.max(.7,dr*.1);g.beginPath();g.arc(dx,dy,dr*.78,2.4,3.5);g.stroke()}
 return c};
/* Squeegee. Contact edge at x=0, blade runs along y, channel and handle trail to the LEFT. u = pixel unit. */
TD.squeegeeDrawn=function(g,x,y,L,ang,u){
 g.save();g.translate(x,y);g.rotate(ang);g.scale(-1,1);
 g.shadowColor='rgba(0,0,0,.38)';g.shadowBlur=20*u;g.shadowOffsetX=-12*u;g.shadowOffsetY=14*u;
 var bw=5*u,cw=17*u;
 var rb=g.createLinearGradient(0,0,bw,0);rb.addColorStop(0,'#2a3036');rb.addColorStop(.5,'#0c0f12');rb.addColorStop(1,'#1a1f24');
 g.fillStyle=rb;rr(g,0,-L/2,bw,L,bw/2);g.fill();
 g.shadowColor='transparent';
 var st=g.createLinearGradient(bw*.7,0,bw*.7+cw,0);st.addColorStop(0,'#59626d');st.addColorStop(.18,'#c9d2da');st.addColorStop(.38,'#ffffff');st.addColorStop(.6,'#a9b3bd');st.addColorStop(1,'#444c56');
 g.fillStyle=st;rr(g,bw*.7,-L/2,cw,L,3*u);g.fill();
 g.fillStyle='rgba(255,255,255,.55)';g.fillRect(bw*.7+cw*.36,-L/2+8*u,1.4*u,L-16*u);
 g.fillStyle='#101418';rr(g,bw*.7-1*u,-L/2,cw+2*u,13*u,3*u);g.fill();rr(g,bw*.7-1*u,L/2-13*u,cw+2*u,13*u,3*u);g.fill();
 var mx=bw*.7+cw;var mb=g.createLinearGradient(mx,0,mx+30*u,0);mb.addColorStop(0,'#8f99a4');mb.addColorStop(.4,'#e8edf1');mb.addColorStop(1,'#5d6671');
 g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=10*u;g.shadowOffsetX=-6*u;g.shadowOffsetY=8*u;
 g.fillStyle=mb;rr(g,mx-2*u,-34*u,30*u,68*u,5*u);g.fill();
 g.save();g.translate(mx+22*u,0);g.rotate(.5);
 var nk=g.createLinearGradient(0,-8*u,0,8*u);nk.addColorStop(0,'#59626d');nk.addColorStop(.5,'#dfe5ea');nk.addColorStop(1,'#4a525c');g.fillStyle=nk;g.fillRect(0,-8*u,64*u,16*u);
 var gp=g.createLinearGradient(0,-22*u,0,22*u);gp.addColorStop(0,'#2b3137');gp.addColorStop(.28,'#171b1f');gp.addColorStop(.5,'#07090b');gp.addColorStop(1,'#1d2227');
 g.fillStyle=gp;rr(g,60*u,-16*u,330*u,32*u,15*u);g.fill();
 g.shadowColor='transparent';g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=1.4*u;for(var k=0;k<14;k++){var gx=(90+k*20)*u;g.beginPath();g.moveTo(gx,-13*u);g.lineTo(gx,13*u);g.stroke()}
 g.fillStyle='rgba(255,255,255,.14)';g.fillRect(70*u,-11*u,310*u,3*u);
 g.restore();g.restore()};

/* Real squeegee photo sprite (keyed from a green-screen image). Rubber contact edge is the right edge at SQX; blade runs vertical, handle trails left. */
TD.SQX=936;TD.SQW=948;TD.SQH=1677;
TD.squeegee=function(g,x,y,L,ang,u){
 var im=TD.sq;if(!im||!im.width){return TD.squeegeeDrawn(g,x,y,L,ang,u)}
 var s=L/TD.SQH;g.save();g.translate(x,y);g.rotate(ang+.0044);
 g.shadowColor='rgba(0,10,25,.42)';g.shadowBlur=30*u;g.shadowOffsetX=-22*u;g.shadowOffsetY=24*u;
 g.imageSmoothingQuality='high';g.drawImage(im,-TD.SQX*s,-TD.SQH*s/2,TD.SQW*s,TD.SQH*s);
 g.restore()};
/* Water bead line along the leading edge plus runners that slide downward. */
TD.beads=function(g,ex,H,u,t,R){
 var y;for(y=-20;y<H+20;y+=Math.round(7*u)){var r=(1.6+R(y)*3.4)*u,x=ex(y)+(2+R(y+7)*13)*u;g.fillStyle='rgba(235,245,250,'+(.35+R(y+3)*.3)+')';g.beginPath();g.ellipse(x,y,r*.8,r,0,0,6.283);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(x-r*.3,y-r*.3,Math.max(.6,r*.28),0,6.283);g.fill()}
 for(var i=0;i<14;i++){var y0=((i*.137+t*.9)%1)*(H*1.1)-H*.05,x0=ex(y0)+5*u,len=(40+R(i*9)*120)*u;var lg=g.createLinearGradient(0,y0-len,0,y0);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(1,'rgba(225,238,246,.5)');g.fillStyle=lg;g.fillRect(x0-1.1*u,y0-len,2.2*u,len);var rr2=(3.2+R(i*5)*3)*u;g.fillStyle='rgba(240,248,252,.7)';g.beginPath();g.ellipse(x0,y0,rr2*.78,rr2,0,0,6.283);g.fill();g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(x0-rr2*.28,y0-rr2*.3,rr2*.28,0,6.283);g.fill()}};
/* Window glass sheen (static reflection) */
TD.sheen=function(g,x,y,w,h,a){var gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.38,'rgba(255,255,255,'+(a*.6)+')');gr.addColorStop(.5,'rgba(255,255,255,'+a+')');gr.addColorStop(.62,'rgba(255,255,255,'+(a*.4)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,y,w,h)};
})();
