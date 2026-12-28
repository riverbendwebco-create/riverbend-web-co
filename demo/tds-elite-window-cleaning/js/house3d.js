/* A real 3D farmhouse you walk around, hand-written WebGL (no libraries). Everything is built from boxes and
   canvas-painted textures. The camera moves along a spline; windows are cleaned in world space. */
(function(){
var TD=window.TD,C=TD.clamp,SS=TD.ss;
var SUN=[-.35,.75,.55],SUN2=[.3,.5,-.8];
function nrm(v){var l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]}
SUN=nrm(SUN);SUN2=nrm(SUN2);
/* ---------- math ---------- */
function mul(a,b){var o=new Float32Array(16);for(var i=0;i<4;i++)for(var j=0;j<4;j++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function persp(fy,as,n,f){var t=1/Math.tan(fy/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o}
function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function look(e,t){var f=nrm(sub(t,e)),s=nrm(cross(f,[0,1,0])),u=cross(s,f),o=new Float32Array(16);
 o[0]=s[0];o[4]=s[1];o[8]=s[2];o[12]=-dot(s,e);o[1]=u[0];o[5]=u[1];o[9]=u[2];o[13]=-dot(u,e);o[2]=-f[0];o[6]=-f[1];o[10]=-f[2];o[14]=dot(f,e);o[15]=1;return{m:o,f:f,s:s,u:u}}
function proj(vp,p,W,H){var x=vp[0]*p[0]+vp[4]*p[1]+vp[8]*p[2]+vp[12],y=vp[1]*p[0]+vp[5]*p[1]+vp[9]*p[2]+vp[13],w=vp[3]*p[0]+vp[7]*p[1]+vp[11]*p[2]+vp[15];return[(x/w*.5+.5)*W,(1-(y/w*.5+.5))*H,w]}
/* ---------- textures painted on canvas ---------- */
function cnv(s){var c=document.createElement('canvas');c.width=c.height=s;return c}
function R(seed){return TD.rng(seed)}
function tSiding(){var S=512,c=cnv(S),g=c.getContext('2d'),r=R(5),i;
 for(i=0;i<8;i++){var y=i*64,gr=g.createLinearGradient(0,y,0,y+64);gr.addColorStop(0,'#f7f7f3');gr.addColorStop(.85,'#e9e9e3');gr.addColorStop(1,'#d6d6cf');g.fillStyle=gr;g.fillRect(0,y,S,64);g.fillStyle='rgba(60,60,55,.34)';g.fillRect(0,y+60,S,4);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(0,y,S,2)}
 for(i=0;i<2600;i++){g.fillStyle='rgba(120,120,110,'+(r()*.05)+')';g.fillRect(r()*S,r()*S,1+r()*10,1)}
 return c}
function tShingle(){var S=512,c=cnv(S),g=c.getContext('2d'),r=R(9),i,j;g.fillStyle='#2e3136';g.fillRect(0,0,S,S);
 for(i=0;i<16;i++)for(j=0;j<8;j++){var x=j*64+(i%2?32:0),y=i*32,v=36+r()*26;g.fillStyle='rgb('+v+','+(v+3)+','+(v+8)+')';g.fillRect(x+1,y+1,62,29);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x,y+29,64,3);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(x+1,y+1,62,2);if(x+64>S){g.fillStyle='rgb('+v+','+(v+3)+','+(v+8)+')';g.fillRect(x-S+1,y+1,62,29)}}
 for(i=0;i<3000;i++){g.fillStyle='rgba(0,0,0,'+(r()*.08)+')';g.fillRect(r()*S,r()*S,2,2)}return c}
function tGrass(){var S=512,c=cnv(S),g=c.getContext('2d'),r=R(3),i;g.fillStyle='#4f7d2d';g.fillRect(0,0,S,S);
 for(i=0;i<60;i++){var x=r()*S,y=r()*S,rad=30+r()*80,gr=g.createRadialGradient(x,y,0,x,y,rad),dark=r()<.5;gr.addColorStop(0,dark?'rgba(40,76,24,.35)':'rgba(120,160,60,.3)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;[[0,0],[S,0],[-S,0],[0,S],[0,-S]].forEach(function(o){g.save();g.translate(o[0],o[1]);g.fillRect(x-rad,y-rad,rad*2,rad*2);g.restore()})}
 for(i=0;i<16000;i++){var x2=r()*S,y2=r()*S,L=5+r()*10,a=-1.57+(r()-.5)*.7,hue=r();g.strokeStyle=hue<.3?'rgba(35,70,22,.55)':hue<.7?'rgba(88,130,44,.5)':'rgba(140,176,76,.45)';g.lineWidth=1+r();[0,S,-S].forEach(function(ox){g.beginPath();g.moveTo(x2+ox,y2);g.lineTo(x2+ox+Math.cos(a)*L,y2+Math.sin(a)*L);g.stroke()})}
 return c}
function tPaver(){var S=512,c=cnv(S),g=c.getContext('2d'),r=R(12),i,j;g.fillStyle='#807d76';g.fillRect(0,0,S,S);
 for(i=0;i<4;i++)for(j=0;j<4;j++){var v=176+r()*30,w=r()*14;g.fillStyle='rgb('+(v+w)+','+(v-4)+','+(v-12-w)+')';g.fillRect(j*128+3,i*128+3,122,122);for(var k=0;k<160;k++){g.fillStyle='rgba(90,85,78,'+r()*.18+')';g.fillRect(j*128+4+r()*118,i*128+4+r()*118,1+r()*3,1+r()*2)}}
 return c}
function tStone(){var S=512,c=cnv(S),g=c.getContext('2d'),r=R(21),y=0,x;g.fillStyle='#bdb6a6';g.fillRect(0,0,S,S);
 while(y<S){var h=52+r()*44;x=-r()*60;while(x<S){var w=70+r()*90,v=r(),cr=v<.5?[140+r()*30,128+r()*24,108+r()*20]:[118+r()*24,116+r()*22,110+r()*20];var gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'rgb('+(cr[0]+16)+','+(cr[1]+14)+','+(cr[2]+12)+')');gr.addColorStop(1,'rgb('+(cr[0]-10)+','+(cr[1]-10)+','+(cr[2]-8)+')');g.fillStyle=gr;g.fillRect(x+3,y+3,w-6,h-6);x+=w}y+=h}
 return c}
function tWood(){var S=512,c=cnv(S),g=c.getContext('2d'),r=R(33),i;g.fillStyle='#8c5c36';g.fillRect(0,0,S,S);
 for(i=0;i<8;i++){var v=r()*24;g.fillStyle='rgb('+(130+v)+','+(86+v*.7)+','+(52+v*.5)+')';g.fillRect(i*64+1,0,62,S);g.fillStyle='rgba(40,24,10,.5)';g.fillRect(i*64,0,2,S)}
 for(i=0;i<900;i++){g.fillStyle='rgba(50,28,12,'+r()*.2+')';g.fillRect(r()*S,r()*S,1,6+r()*40)}return c}
function tDoor(){var c=document.createElement('canvas');c.width=256;c.height=512;var g=c.getContext('2d');g.fillStyle='#1c3b57';g.fillRect(0,0,256,512);
 [[30,30,196,140],[30,190,196,140],[30,350,196,120]].forEach(function(p){var gr=g.createLinearGradient(p[0],p[1],p[0]+p[2],p[1]+p[3]);gr.addColorStop(0,'#2b5679');gr.addColorStop(1,'#153048');g.fillStyle='#10263b';g.fillRect(p[0]-5,p[1]-5,p[2]+10,p[3]+10);g.fillStyle=gr;g.fillRect(p[0],p[1],p[2],p[3])});
 g.fillStyle='#d8b868';g.beginPath();g.arc(214,270,10,0,6.3);g.fill();return c}
function tWhite(){var c=cnv(4),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,4,4);return c}
function tWater(){return TD.water}
/* foliage sprites */
function blob(g,cx,cy,rx,ry,n,r,pal,sz){var i;
 for(i=0;i<n;i++){var a=r()*6.283,d=Math.sqrt(r()),x=cx+Math.cos(a)*d*rx,y=cy+Math.sin(a)*d*ry,rad=sz*(.6+r()*.7);var lit=C(.5+(-(x-cx)/rx*.35-(y-cy)/ry*.5)+(r()-.5)*.25,0,1),k=Math.min(pal.length-1,Math.floor(lit*pal.length)),col=pal[k];
  var gr=g.createRadialGradient(x-rad*.2,y-rad*.25,0,x,y,rad);gr.addColorStop(0,'rgba('+col+',1)');gr.addColorStop(.75,'rgba('+col+',.96)');gr.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,6.283);g.fill()}}
var PAL=['22,48,20','32,66,26','44,86,34','62,108,42','88,134,52','120,160,66'];
function tTree(seed){var c=document.createElement('canvas');c.width=c.height=512;var g=c.getContext('2d'),r=R(seed);
 var tg=g.createLinearGradient(230,0,290,0);tg.addColorStop(0,'#3a2a1c');tg.addColorStop(.5,'#6a5035');tg.addColorStop(1,'#2e2116');g.fillStyle=tg;g.beginPath();g.moveTo(232,512);g.lineTo(246,250);g.lineTo(268,250);g.lineTo(284,512);g.fill();
 blob(g,256,190,210,160,170,r,PAL,56);blob(g,256,170,150,110,90,r,PAL.slice(2),40);return c}
function tBush(seed,flower){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),r=R(seed);blob(g,128,170,110,70,90,r,PAL,34);
 if(flower){for(var i=0;i<46;i++){var x=40+r()*176,y=110+r()*100,rad=7+r()*8;g.fillStyle='rgba(246,246,250,.95)';g.beginPath();g.arc(x,y,rad,0,6.283);g.fill();g.fillStyle='rgba(205,215,235,.6)';g.beginPath();g.arc(x+rad*.2,y+rad*.25,rad*.6,0,6.283);g.fill()}}return c}
/* ---------- shaders ---------- */
var HDR='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
var NOISE='float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}';
var SKY='uniform vec3 uSun;vec3 sky(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(vec3(.80,.89,.97),vec3(.26,.50,.86),pow(h,.5));float s=max(dot(d,uSun),0.);c+=vec3(1.,.93,.78)*(pow(s,18.)*.3+pow(s,400.)*1.4);vec2 p=d.xz/(d.y+.3)*1.3;float n=fbm(p+vec2(3.1,1.7));c=mix(c,vec3(1.),smoothstep(.52,.86,n)*smoothstep(.02,.3,d.y)*.85);return c;}';
var VS='attribute vec3 aP;attribute vec2 aT;attribute vec3 aN;uniform mat4 uVP;varying vec3 vW;varying vec2 vT;varying vec3 vN;void main(){vW=aP;vT=aT;vN=aN;gl_Position=uVP*vec4(aP,1.);}';
var FS_A=HDR+'uniform sampler2D uTex;uniform vec3 uTint,uCam,uSun2,uFogC;uniform float uGround,uFogD,uBill,uExp;uniform vec3 uSun;varying vec3 vW;varying vec2 vT;varying vec3 vN;'+
'void main(){vec4 tx=texture2D(uTex,vT);if(uBill>.5&&tx.a<.45)discard;vec3 col=tx.rgb*uTint;vec3 n=normalize(vN);'+
'float d1=max(dot(n,uSun),0.),d2=max(dot(n,uSun2),0.);vec3 light=vec3(1.,.95,.86)*(.88*d1)+vec3(.9,.95,1.)*(.32*d2)+vec3(.55,.66,.86)*(.50+.2*n.y);'+
'float ao=1.;if(uGround<.5&&uBill<.5&&abs(n.y)<.5){ao*=mix(.74,1.,smoothstep(0.,.55,vW.y));ao*=1.-.26*smoothstep(2.25,3.1,vW.y)*(1.-smoothstep(3.2,3.4,vW.y));}'+
'if(uGround>.5){vec2 q=vW.xz;if(uGround<1.5){col=mix(col,col*texture2D(uTex,vT*.11).rgb*1.55,.5);col*=1.+.05*sin(q.x*2.3);}float s=smoothstep(-11.6,-8.4,q.y)*step(q.y,-8.)*smoothstep(-6.8,-5.9,q.x)*(1.-smoothstep(7.2,8.4,q.x));ao*=1.-.42*s;ao*=1.-.3*smoothstep(1.2,0.,q.y)*step(0.,q.y)*step(q.x,5.)*step(-7.,q.x);}'+
'if(uBill>.5){light=vec3(.95,.97,.95)*(.62+.5*vT.y);}'+
'col*=light*ao*uExp;float dist=length(vW-uCam);float f=1.-exp(-pow(dist*uFogD,2.));col=mix(col,uFogC,f);gl_FragColor=vec4(pow(col,vec3(.93)),1.);}';
var VS_SKY='attribute vec2 aP;varying vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,.9999,1.);}';
var FS_SKY=HDR+NOISE+SKY+'uniform vec3 uF,uR,uU;uniform float uTan,uTanA,uBr;varying vec2 vP;void main(){vec3 d=normalize(uF+uR*vP.x*uTanA+uU*vP.y*uTan);gl_FragColor=vec4(sky(d)*uBr,1.);}';
var FS_G=HDR+NOISE+SKY+'uniform sampler2D uWater;uniform vec3 uCam,uN,uFogC;uniform vec2 uRes,uSize,uGrid;uniform float uClean,uWipe,uEdge,uTilt,uReflK,uBloom,uWA,uSh;varying vec3 vW;varying vec2 vT;varying vec3 vN;'+
'vec3 room(vec2 t){vec3 c=mix(vec3(.30,.22,.16),vec3(.80,.72,.62),smoothstep(0.,.9,t.y));c=mix(vec3(.16,.11,.08),c,smoothstep(0.,.3,t.y));float g=exp(-pow(length((t-vec2(.78,.74))*vec2(1.6,1.)),2.)*12.);c+=vec3(1.,.78,.45)*g*.75;c*=.86+.14*sin(t.x*9.+1.);return c;}'+
'vec3 env(vec3 R){if(R.y>0.)return sky(R);float k=vn(R.xz*5.);return mix(vec3(.20,.33,.16),vec3(.34,.46,.28),k)*(.9+.2*fbm(R.xz*14.));}'+
'void main(){vec3 V=normalize(uCam-vW);vec3 N=normalize(uN);if(dot(V,N)<0.)N=-N;'+
'float edge=uEdge-(vT.y-.5)*uTilt;float wiped=uWipe*(1.-smoothstep(edge-.004,edge+.002,vT.x));float cl=clamp(max(uClean,wiped),0.,1.);'+
'vec3 inter=room(vT);float F=.06+.94*pow(1.-max(dot(V,N),0.),4.);vec3 R=reflect(-V,N);vec3 refl=env(R);'+
'float diag=vT.x*.75+vT.y*.55-uSh;float streak=exp(-pow((diag-.5)*6.,2.))*.2+exp(-pow((diag-.9)*16.,2.))*.1;'+
'vec3 cleanC=inter*(1.-F*uReflK)+refl*(F*.9+.1)*uReflK+vec3(streak)*uReflK;'+
'float gr=fbm(vT*vec2(5.,9.)+3.);float sv=fbm(vec2(vT.x*46.,vT.y*1.6));vec3 dirtyC=mix(inter*.34,vec3(.60,.63,.60),.62)*(.80+.26*gr)*(1.-.16*sv)+refl*.26+vec3(.03);'+
'vec2 wuv=vec2(vT.x*uWA,vT.y)*.8;vec3 dr=texture2D(uWater,wuv).rgb;vec3 dr2=texture2D(uWater,wuv*vec2(-1.,1.)*1.7+.3).rgb;dirtyC+=dr*.95+dr2*.35;'+
'float wet=uWipe*smoothstep(.0,.22,edge-vT.x)*(1.-smoothstep(.22,.5,edge-vT.x))*step(vT.x,edge);cleanC+=dr*wet*.8;'+
'vec3 col=mix(dirtyC,cleanC,cl);'+
'vec2 gg=vT*uGrid;float dx=abs(gg.x-floor(gg.x+.5))/uGrid.x*uSize.x,dy=abs(gg.y-floor(gg.y+.5))/uGrid.y*uSize.y;float md=min(dx,dy);float ed=min(min(vT.x,1.-vT.x)*uSize.x,min(vT.y,1.-vT.y)*uSize.y);md=min(md,ed*.6);'+
'float line=1.-smoothstep(.016,.024,md);float hi=smoothstep(.024,.03,md)*(1.-smoothstep(.03,.04,md));col=mix(col,vec3(.045,.05,.06),line);col+=vec3(.2)*hi*.4;'+
'col=mix(col,vec3(1.),uBloom);gl_FragColor=vec4(col,1.);}';
/* ---------- geometry ---------- */
var MAT={};function M(n){return MAT[n]||(MAT[n]={v:[],tint:[1,1,1]})}
function tri(m,a,b,c,n,ua,ub,uc){m.v.push(a[0],a[1],a[2],ua[0],ua[1],n[0],n[1],n[2],b[0],b[1],b[2],ub[0],ub[1],n[0],n[1],n[2],c[0],c[1],c[2],uc[0],uc[1],n[0],n[1],n[2])}
function quad(m,p0,p1,p2,p3,n,uv0,uv1,uv2,uv3){tri(m,p0,p1,p2,n,uv0,uv1,uv2);tri(m,p0,p2,p3,n,uv0,uv2,uv3)}
function box(m,x0,y0,z0,x1,y1,z1,sc){sc=sc||1;var u=function(a,b){return[a/sc,b/sc]};
 quad(m,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],u(x0,y0),u(x1,y0),u(x1,y1),u(x0,y1));
 quad(m,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],u(x1,y0),u(x0,y0),u(x0,y1),u(x1,y1));
 quad(m,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],u(z1,y0),u(z0,y0),u(z0,y1),u(z1,y1));
 quad(m,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],u(z0,y0),u(z1,y0),u(z1,y1),u(z0,y1));
 quad(m,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],u(x0,z1),u(x1,z1),u(x1,z0),u(x0,z0))}
/* windows: axis 'z' faces +/-z (width along x), axis 'x' faces +/-x (width along z) */
var WIN=[];
function addWindow(o){WIN.push(o);var t=.14,dp=.12,ax=o.ax,s=o.s,w=o.w,h=o.h,cx=o.c[0],cy=o.c[1],cz=o.c[2],m=M('trim');
 function B(px,py,pz,sa,sv,sd){/*size along-width, vertical, depth*/if(ax==='z')box(m,px-sa/2,py-sv/2,pz-sd/2,px+sa/2,py+sv/2,pz+sd/2,1);else box(m,px-sd/2,py-sv/2,pz-sa/2,px+sd/2,py+sv/2,pz+sa/2,1)}
 var off=s*dp/2,ca=ax==='z'?cx:cz;
 function P(a,y){return ax==='z'?[a,y,cz+off]:[cx+off,y,a]}
 var p;p=P(ca,cy+h/2+t/2);B(p[0],p[1],p[2],w+2*t,t,dp);p=P(ca,cy-h/2-t/2);B(p[0],p[1],p[2],w+2*t,t,dp);p=P(ca-w/2-t/2,cy);B(p[0],p[1],p[2],t,h,dp);p=P(ca+w/2+t/2,cy);B(p[0],p[1],p[2],t,h,dp);
 if(o.sill){p=P(ca,cy-h/2-t-.04);B(p[0],p[1],p[2],w+2*t+.2,.07,dp+.12)}
 if(o.shutters){var sw=w*.28;[-1,1].forEach(function(k){var q=P(ca+k*(w/2+t+sw/2+.02),cy);B(q[0],q[1],q[2],sw,h+.1,.07)})}
 /* glass quad */
 var gp=.035*s,u0,u1;var c0,c1,c2,c3,n=ax==='z'?[0,0,s]:[s,0,0];
 if(ax==='z'){var gz=cz+gp;c0=[cx-w/2,cy-h/2,gz];c1=[cx+w/2,cy-h/2,gz];c2=[cx+w/2,cy+h/2,gz];c3=[cx-w/2,cy+h/2,gz];if(s<0){var tt=c0;c0=c1;c1=tt;tt=c2;c2=c3;c3=tt}}
 else{var gx=cx+gp;c0=[gx,cy-h/2,cz-w/2];c1=[gx,cy-h/2,cz+w/2];c2=[gx,cy+h/2,cz+w/2];c3=[gx,cy+h/2,cz-w/2];if(s>0){var t2=c0;c0=c1;c1=t2;t2=c2;c2=c3;c3=t2}}
 o.q=[c0,c1,c2,c3];o.n=n;o.cw=[cx+(ax==='z'?0:gp),cy,cz+(ax==='z'?gp:0)];o.uax=sub(c1,c0);o.uax=nrm(o.uax);
 var g=M('glass'+(WIN.length-1));g.glass=o;quad(g,c0,c1,c2,c3,n,[0,0],[1,0],[1,1],[0,1])}
var BILL=[];
function buildScene(){
 var gm=M('grass');gm.tex='grass';gm.ground=1;quad(gm,[-320,0,-320],[320,0,-320],[320,0,320],[-320,0,320],[0,1,0],[-100,-100],[100,-100],[100,100],[-100,100]);
 /* patio, walk */
 var pm=M('paver');pm.tex='paver';pm.ground=2;quad(pm,[-9,.03,-8],[5,.03,-8],[5,.03,-13.4],[-9,.03,-13.4],[0,1,0],[-9/1.2,-8/1.2],[5/1.2,-8/1.2],[5/1.2,-13.4/1.2],[-9/1.2,-13.4/1.2]);
 quad(pm,[-1.2,.03,3.2],[.8,.03,3.2],[.8,.03,32],[-1.2,.03,32],[0,1,0],[-1,2.6],[.7,2.6],[.7,26],[-1,26]);
 /* house body (siding): front, back, left, right, gables */
 var s=M('siding');s.tex='siding';var sc=1.44;
 quad(s,[-7,0,0],[5,0,0],[5,3.2,0],[-7,3.2,0],[0,0,1],[-7/sc,0],[5/sc,0],[5/sc,3.2/sc],[-7/sc,3.2/sc]);
 quad(s,[5,0,-8],[-7,0,-8],[-7,3.2,-8],[5,3.2,-8],[0,0,-1],[5/sc,0],[-7/sc,0],[-7/sc,3.2/sc],[5/sc,3.2/sc]);
 quad(s,[-7,0,-8],[-7,0,0],[-7,3.2,0],[-7,3.2,-8],[-1,0,0],[-8/sc,0],[0,0],[0,3.2/sc],[-8/sc,3.2/sc]);
 quad(s,[5,0,0],[5,0,-8],[5,3.2,-8],[5,3.2,0],[1,0,0],[0,0],[-8/sc,0],[-8/sc,3.2/sc],[0,3.2/sc]);
 tri(s,[-7,3.2,0],[-7,3.2,-8],[-7,5.6,-4],[-1,0,0],[0,3.2/sc],[-8/sc,3.2/sc],[-4/sc,5.6/sc]);
 tri(s,[5,3.2,-8],[5,3.2,0],[5,5.6,-4],[1,0,0],[-8/sc,3.2/sc],[0,3.2/sc],[-4/sc,5.6/sc]);
 /* foundation */
 var f=M('stone');f.tex='stone';box(f,-7.04,0,-8.04,5.04,.35,.04,1.1);
 /* roof */
 var r=M('shingle');r.tex='shingle';var rs=1.5;
 quad(r,[-7.7,3.05,.75],[5.7,3.05,.75],[5.7,5.7,-4],[-7.7,5.7,-4],nrm([0,.72,.69]),[-7.7/rs,0],[5.7/rs,0],[5.7/rs,3.2],[-7.7/rs,3.2]);
 quad(r,[5.7,3.05,-8.75],[-7.7,3.05,-8.75],[-7.7,5.7,-4],[5.7,5.7,-4],nrm([0,.72,-.69]),[5.7/rs,0],[-7.7/rs,0],[-7.7/rs,3.2],[5.7/rs,3.2]);
 var tr=M('trim');box(tr,-7.72,2.96,.7,5.72,3.14,.84,1);box(tr,-7.72,2.96,-8.84,5.72,3.14,-8.7,1);box(tr,-7.72,5.62,-4.1,5.72,5.78,-3.9,1);
 var gu=M('frame');box(gu,-7.7,2.88,.84,5.7,3.0,.95,1);box(gu,-7.7,2.88,-8.95,5.7,3.0,-8.84,1);
 /* corner boards */
 [[-7.06,0],[4.96,0],[-7.06,-8.06],[4.96,-8.06]].forEach(function(c){box(tr,c[0],0,c[1],c[0]+.1,3.2,c[1]+.1,1)});
 /* chimney */
 box(f,1.9,3,-5.5,2.9,6.6,-4.5,1.1);box(tr,1.8,6.6,-5.6,3.0,6.75,-4.4,1);
 /* porch */
 var wd=M('wood');wd.tex='wood';box(wd,-2.4,0,0,2.0,.32,2.6,1.2);box(f,-2.2,0,2.6,1.8,.17,3.3,1.1);
 [[-2.25,2.35],[1.85,2.35]].forEach(function(c){box(f,c[0]-.2,.32,c[1]-.2,c[0]+.2,1.1,c[1]+.2,1.1);box(tr,c[0]-.14,1.1,c[1]-.14,c[0]+.14,3.0,c[1]+.14,1)});
 box(tr,-2.5,2.96,2.25,2.1,3.2,2.45,1);
 quad(r,[-2.7,3.1,2.7],[2.3,3.1,2.7],[2.3,3.5,0],[-2.7,3.5,0],nrm([0,.8,.33]),[-2,0],[2,0],[2,2],[-2,2]);
 var dm=M('door');dm.tex='door';quad(dm,[-.9,.32,.03],[.1,.32,.03],[.1,2.4,.03],[-.9,2.4,.03],[0,0,1],[0,1],[1,1],[1,0],[0,0]);
 box(tr,-1.05,.3,0,-.9,2.5,.1,1);box(tr,.1,.3,0,.25,2.5,.1,1);box(tr,-1.05,2.4,0,.25,2.55,.1,1);
 /* railing-free porch step light */
 /* windows */
 addWindow({id:0,ax:'z',s:1,c:[-4.3,1.55,0],w:3,h:1.9,cols:3,rows:2,sill:1,target:1,name:'Front picture window'});
 addWindow({id:9,ax:'z',s:1,c:[3.3,1.5,0],w:1.3,h:1.7,cols:2,rows:3,sill:1,shutters:1,name:'Front small'});
 addWindow({id:1,ax:'x',s:-1,c:[-7,1.5,-3.8],w:2.6,h:1.7,cols:3,rows:2,sill:1,target:1,name:'Side window'});
 addWindow({id:11,ax:'x',s:-1,c:[-7,1.5,-6.9],w:.9,h:1.7,cols:1,rows:3,sill:1,name:'Side small'});
 addWindow({id:2,ax:'z',s:-1,c:[-2.4,1.25,-8],w:4,h:2.3,cols:4,rows:1,target:1,name:'Back sliding doors'});
 addWindow({id:12,ax:'z',s:-1,c:[2.6,1.5,-8],w:1.6,h:1.6,cols:2,rows:2,sill:1,name:'Back small'});
 addWindow({id:13,ax:'x',s:1,c:[5,1.5,-3.5],w:1.6,h:1.6,cols:2,rows:2,sill:1,name:'Right small'});
 /* patio: pergola + furniture */
 var pw=M('wood');[[0,-9.2],[4.4,-9.2],[0,-12.9],[4.4,-12.9]].forEach(function(p){box(pw,p[0]-.12,.03,p[1]-.12,p[0]+.12,2.7,p[1]+.12,1.2)});
 box(pw,-.2,2.7,-9.3,4.6,2.84,-9.1,1.2);box(pw,-.2,2.7,-13.0,4.6,2.84,-12.8,1.2);for(var i=0;i<9;i++){box(pw,-.2+i*.56,2.84,-13.0,-.2+i*.56+.1,2.94,-9.1,1.2)}
 var fw=M('stone');box(fw,1.6,.03,-11.4,3.0,.78,-10.4,1);
 [[1.5,-10.2],[3.1,-10.2],[1.5,-11.9],[3.1,-11.9]].forEach(function(c){box(fw,c[0]-.25,.03,c[1]-.25,c[0]+.25,.5,c[1]+.25,1)});
 box(fw,1.4,.78,-11.5,3.2,.83,-10.3,1);
 var gr2=M('stone');box(gr2,-7.8,.03,-11,-6.9,1.0,-10.2,1);
 /* AC unit, downspouts */
 box(fw,-6.9,0,-.7,-6.8,3.0,-.6,1);box(fw,4.8,0,-.7,4.9,3.0,-.6,1);
 /* bushes and trees (billboards) */
 [[-6.5,.7,.9,1.3,0],[-1.9,.8,1.0,1.4,1],[2.2,.8,1.0,1.4,0],[3.9,.7,.9,1.2,0],[4.7,1,1.1,1.5,1],[-7.8,.8,-1,1.3,0],[-7.9,.9,-5.2,1.4,0],[-7.6,.8,-7.8,1.3,0],[-6.3,.9,-8.8,1.3,0],[-1.6,.8,-8.8,1.1,1],[5.9,.8,-7.2,1.3,0],[5.9,.8,-2.4,1.3,0],[-8.1,.8,-2.2,1.1,1],[6.2,1.0,-0.8,1.4,0],[-6.6,.8,-13.8,1.4,0],[5.3,.8,-13.8,1.4,0]].forEach(function(b){BILL.push({k:'bush'+b[4],x:b[0],z:b[2],h:b[3]*1.1,w:b[3]*1.5})});
 var trees=[[-15,-4,10],[12,-2,11],[-13,-16,13],[8,-18,12],[16,-11,10],[-5,-26,14],[-22,8,11],[20,6,11],[-9,12,9],[10,14,9],[-1,-34,14],[-26,-22,14],[26,-24,14],[0,-52,16],[-40,-6,15],[40,-8,15]];
 trees.forEach(function(t,i){BILL.push({k:'tree'+(i%3),x:t[0],z:t[1],h:t[2],w:t[2]*1.05})});
 for(var a=0;a<22;a++){var an=a/22*6.283,rr=70+(a%3)*8;BILL.push({k:'tree'+(a%3),x:Math.cos(an)*rr,z:Math.sin(an)*rr-4,h:20+(a%4)*3,w:24})}
}
/* ---------- engine ---------- */
var House=TD.House={};
House.init=function(cv,ov){
 var gl=cv.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'})||cv.getContext('experimental-webgl');
 if(!gl)return false;
 var ext=gl.getExtension('EXT_texture_filter_anisotropic');
 function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(o));return null}return o}
 function prog(v,f){var p=gl.createProgram(),a=sh(gl.VERTEX_SHADER,v),b=sh(gl.FRAGMENT_SHADER,f);if(!a||!b)return null;gl.attachShader(p,a);gl.attachShader(p,b);gl.bindAttribLocation(p,0,'aP');gl.bindAttribLocation(p,1,'aT');gl.bindAttribLocation(p,2,'aN');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(p));return null}p.u={};var n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(var i=0;i<n;i++){var nm=gl.getActiveUniform(p,i).name;p.u[nm]=gl.getUniformLocation(p,nm)}return p}
 var PA=prog(VS,FS_A),PG=prog(VS,FS_G),PS=prog(VS_SKY,FS_SKY);if(!PA||!PG||!PS)return false;
 function tex(src,pow2){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);var ok=pow2;if(ok){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}else{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t}
 var T={siding:tex(tSiding(),1),shingle:tex(tShingle(),1),grass:tex(tGrass(),1),paver:tex(tPaver(),1),stone:tex(tStone(),1),wood:tex(tWood(),1),door:tex(tDoor(),0),white:tex(tWhite(),0),bush0:tex(tBush(2,0),1),bush1:tex(tBush(4,1),1),tree0:tex(tTree(7),1),tree1:tex(tTree(8),1),tree2:tex(tTree(13),1)};
 var wc=cnv(1024);wc.getContext('2d').drawImage(TD.water,448,0,1152,1152,0,0,1024,1024);var waterT=tex(wc,1);
 buildScene();
 var TW=WIN.filter(function(x){return x.target});
 var TINT={trim:[.97,.97,.95],frame:[.07,.08,.09]};
 var meshes=[],glass=[];
 Object.keys(MAT).forEach(function(k){var m=MAT[k],b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),gl.STATIC_DRAW);var o={b:b,n:m.v.length/8,tex:m.tex||'white',ground:m.ground||0,tint:TINT[k]||[1,1,1]};if(m.glass){o.g=m.glass;glass.push(o)}else meshes.push(o)});
 var skyB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 var billB=gl.createBuffer();
 var st={W:2,H:2,t:0,asp:1,fov:.88,path:null,pan:[0,0,0],vp:null,cam:[0,2,10],done:[0,0,0],wip:[0,0,0],ed:[0,0,0],bloom:0,reflK:1,expo:1,vis:[0,0,0]};
 /* window helpers */
 function winPose(i,asp){var w=TW[i],tn=Math.tan(st.fov/2);var dW=w.w*1.12/(2*tn*asp),dH=w.h*1.15/(2*tn);var d=Math.min(dW,dH*1.35);var visW=2*d*tn*asp;var c=w.cw,n=w.n;return{c:c,d:d,n:n,pan:visW<w.w*.98,visW:visW}}
 function buildPath(asp){var A=[],P=[];var tn=Math.tan(st.fov/2);
  function wp(i){var q=winPose(i,asp),n=q.n,c=q.c;return{pos:[c[0]+n[0]*q.d,c[1]+n[1]*q.d,c[2]+n[2]*q.d],tgt:[c[0],c[1]-.02,c[2]]}}
  var a=wp(0),b=wp(1),c=wp(2);st.pose=[winPose(0,asp),winPose(1,asp),winPose(2,asp)];
  var k=[[0,[3,1.8,17],[-3.2,1.55,0]],[.09,[a.pos[0]+.6,a.pos[1]+.05,a.pos[2]+.4],a.tgt],[.1,a.pos,a.tgt],[.25,a.pos,a.tgt],
   [.31,[-8.1,1.65,3.4],[-6.4,1.6,-.6]],[.355,[-9.9,1.65,.9],[-7,1.6,-2.8]],[.4,[b.pos[0]-.2,b.pos[1],b.pos[2]+.5],b.tgt],[.42,b.pos,b.tgt],[.56,b.pos,b.tgt],
   [.61,[-10.6,1.7,-7],[-7.3,1.6,-9.2]],[.655,[-9.6,1.7,-11.6],[-5,1.5,-8.4]],[.69,[c.pos[0]-1.6,c.pos[1]+.1,c.pos[2]-1],c.tgt],[.705,c.pos,c.tgt],[.82,c.pos,c.tgt],
   [.89,[-9.5,3.5,-19.5],[-1.2,1.9,-5]],[.945,[c.tgt[0]-.4,c.tgt[1]+.25,c.tgt[2]+st.pose[2].n[2]*st.pose[2].d*2.4],c.tgt],[1,[c.tgt[0],c.tgt[1],c.tgt[2]+st.pose[2].n[2]*st.pose[2].d*.2],c.tgt]];
  st.path=k}
 function spl(p0,p1,p2,p3,u){var u2=u*u,u3=u2*u;return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u2+(-p0+3*p1-3*p2+p3)*u3)}
 function cam(t){var k=st.path,i=0;while(i<k.length-2&&t>k[i+1][0])i++;var a=k[Math.max(0,i-1)],b=k[i],c=k[i+1],d=k[Math.min(k.length-1,i+2)];var u=C((t-b[0])/(c[0]-b[0]),0,1);u=u*u*(3-2*u)*.6+u*.4;
  var pos=[],tg=[];for(var j=0;j<3;j++){/*smooth between keys, hold flat on dwell pairs*/var hold=(JSON.stringify(b[1])===JSON.stringify(c[1])&&JSON.stringify(b[2])===JSON.stringify(c[2]));pos[j]=hold?b[1][j]:spl(a[1][j],b[1][j],c[1][j],d[1][j],u);tg[j]=hold?b[2][j]:spl(a[2][j],b[2][j],c[2][j],d[2][j],u)}return{pos:pos,tgt:tg}}
 var RNG=[[.10,.25],[.42,.56],[.705,.82]];
 function wipeW(i,t){var r=RNG[i];return C((t-r[0])/(r[1]-r[0]),0,1)}
 function ease(x){return x*x*(3-2*x)}
 function resize(){var r=cv.getBoundingClientRect(),z=TD.size(cv,r.width,r.height);TD.size(ov,r.width,r.height);st.W=z.W;st.H=z.H;st.asp=z.W/z.H;st.fov=st.asp<.8?.98:.9;gl.viewport(0,0,z.W,z.H);buildPath(st.asp)}
 function setU(p,n,v){var l=p.u[n];if(l==null)return;if(typeof v==='number')gl.uniform1f(l,v);else if(v.length===3)gl.uniform3fv(l,v);else if(v.length===2)gl.uniform2fv(l,v)}
 function attr(p,stride){var a=gl.getAttribLocation(p,'aP'),b=gl.getAttribLocation(p,'aT'),c=gl.getAttribLocation(p,'aN');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,32,0);if(b>=0){gl.enableVertexAttribArray(b);gl.vertexAttribPointer(b,2,gl.FLOAT,false,32,12)}if(c>=0){gl.enableVertexAttribArray(c);gl.vertexAttribPointer(c,3,gl.FLOAT,false,32,20)}}
 function common(p,e){setU(p,'uCam',e);setU(p,'uSun',SUN)}
 House.state=st;
 House.draw=function(t,time){
  st.t=t;var c=cam(t),pos=c.pos.slice(),tgt=c.tgt.slice();
  /* phones and tablets: slide along the glass with the blade */
  var panO=[0,0,0];for(var i=0;i<3;i++){var q=st.pose[i];var wgt=SS(RNG[i][0]-.03,RNG[i][0],t)*(1-SS(RNG[i][1],RNG[i][1]+.03,t));if(q.pan&&wgt>0){var w=TW[i],u=w.uax,e=ease(wipeW(i,t)),sh=(e-.5)*(w.w-q.visW*.45)*wgt;panO[0]+=u[0]*sh;panO[1]+=u[1]*sh;panO[2]+=u[2]*sh}}
  for(var j=0;j<3;j++){pos[j]+=panO[j];tgt[j]+=panO[j]}
  /* gentle handheld drift */
  var dr=Math.sin(time*.0009)*.012;pos[1]+=dr;
  var L=look(pos,tgt),P=persp(st.fov,st.asp,.08,420),VP=mul(P,L.m);st.vp=VP;st.cam=pos;st.L=L;
  var tw=TW;
  for(i=0;i<3;i++){st.wip[i]=0;var w2=wipeW(i,t);st.done[i]=t>=RNG[i][1]?1:0;if(t>RNG[i][0]&&t<RNG[i][1])st.wip[i]=1;st.ed[i]=-.06-.1+(1.22)*ease(w2)}
  var bl=SS(.93,1,t),bo=SS(0,.05,t);st.bloom=bl;st.reflK=1-SS(.9,.985,t);
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.8,.89,.97,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  /* sky */
  gl.useProgram(PS);gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);gl.disable(gl.DEPTH_TEST);gl.bindBuffer(gl.ARRAY_BUFFER,skyB);var sa=gl.getAttribLocation(PS,'aP');gl.enableVertexAttribArray(sa);gl.vertexAttribPointer(sa,2,gl.FLOAT,false,0,0);
  var tn=Math.tan(st.fov/2);setU(PS,'uF',L.f);setU(PS,'uR',L.s);setU(PS,'uU',L.u);setU(PS,'uTan',tn);setU(PS,'uTanA',tn*st.asp);setU(PS,'uSun',SUN);setU(PS,'uBr',1);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
  /* opaque */
  gl.useProgram(PA);gl.uniformMatrix4fv(PA.u.uVP,false,VP);setU(PA,'uCam',pos);setU(PA,'uSun',SUN);setU(PA,'uSun2',SUN2);setU(PA,'uFogC',[.78,.88,.96]);setU(PA,'uFogD',.0125);setU(PA,'uExp',1.12+bo*0);
  gl.uniform1i(PA.u.uTex,0);gl.activeTexture(gl.TEXTURE0);
  meshes.forEach(function(m){gl.bindTexture(gl.TEXTURE_2D,T[m.tex]);setU(PA,'uTint',m.tint);setU(PA,'uGround',m.ground);setU(PA,'uBill',0);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);attr(PA);gl.drawArrays(gl.TRIANGLES,0,m.n)});
  /* glass */
  gl.useProgram(PG);gl.uniformMatrix4fv(PG.u.uVP,false,VP);setU(PG,'uCam',pos);setU(PG,'uSun',SUN);setU(PG,'uRes',[st.W,st.H]);gl.uniform1i(PG.u.uWater,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,waterT);gl.activeTexture(gl.TEXTURE0);
  glass.forEach(function(m){var g=m.g,ti=tw.indexOf(g),isT=ti>-1;setU(PG,'uN',g.n);setU(PG,'uSize',[g.w,g.h]);setU(PG,'uGrid',[g.cols,g.rows]);setU(PG,'uWA',g.w/g.h);
   setU(PG,'uClean',isT?st.done[ti]:1);setU(PG,'uWipe',isT?st.wip[ti]:0);setU(PG,'uEdge',isT?st.ed[ti]:0);setU(PG,'uTilt',.07);setU(PG,'uReflK',st.reflK);setU(PG,'uBloom',isT&&ti===2?bl:0);setU(PG,'uSh',((t*2.4)%1.6)-.3);
   gl.bindBuffer(gl.ARRAY_BUFFER,m.b);attr(PG);gl.drawArrays(gl.TRIANGLES,0,m.n)});
  /* billboards, far to near */
  gl.useProgram(PA);setU(PA,'uBill',1);setU(PA,'uGround',0);setU(PA,'uTint',[1,1,1]);
  var cx=pos[0],cz=pos[2],list=BILL.map(function(b){return{b:b,d:(b.x-cx)*(b.x-cx)+(b.z-cz)*(b.z-cz)}}).sort(function(a,b){return b.d-a.d});
  var groups={};list.forEach(function(o){(groups[o.b.k]||(groups[o.b.k]=[])).push(o.b)});
  Object.keys(groups).forEach(function(k){var v=[],arr=groups[k];arr.forEach(function(b){var dx=cx-b.x,dz=cz-b.z,l=Math.hypot(dx,dz)||1,rx=-dz/l*b.w/2,rz=dx/l*b.w/2,x0=b.x-rx,z0=b.z-rz,x1=b.x+rx,z1=b.z+rz,n=[dx/l,0,dz/l];
   function V(x,y,z,u,vv){v.push(x,y,z,u,vv,n[0],n[1],n[2])}
   V(x0,0,z0,0,1);V(x1,0,z1,1,1);V(x1,b.h,z1,1,0);V(x0,0,z0,0,1);V(x1,b.h,z1,1,0);V(x0,b.h,z0,0,0)});
   gl.bindBuffer(gl.ARRAY_BUFFER,billB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);gl.bindTexture(gl.TEXTURE_2D,T[k]);attr(PA);gl.drawArrays(gl.TRIANGLES,0,v.length/8)});
  return st};
 /* overlay: squeegee, beads and bloom, drawn in 2D over the GL canvas */
 House.overlay=function(g,t,time,u){
  var W=st.W,H=st.H;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);var tw=TW;
  for(var i=0;i<3;i++){if(!st.wip[i])continue;var w=tw[i],uax=w.uax,c=w.cw,e=st.ed[i],tl=.07;
   function wpnt(eu,v){var x=eu,s=x-.5;return[c[0]+uax[0]*s*w.w,c[1]+(v-.5)*w.h,c[2]+uax[2]*s*w.w]}
   /* blade line in uv: edge(v)=e-(v-.5)*tilt */
   var top=proj(st.vp,wpnt(e-.5*tl,1),W,H),bot=proj(st.vp,wpnt(e+.5*tl,0),W,H),mid=proj(st.vp,wpnt(e,.5),W,H);
   if(top[2]<=0||bot[2]<=0)continue;var vx=bot[0]-top[0],vy=bot[1]-top[1],len=Math.hypot(vx,vy),ang=Math.atan2(-vx,vy);
   var vis=e>-.02&&e<1.04;if(!vis)continue;
   function ex(y){return mid[0]+(y-mid[1])*(vx/vy)}
   var uu=Math.max(len/900,.5)*u;TD.beads(g,ex,H,uu,t*40,function(n){var s=Math.sin(n*12.9898)*43758.5453;return s-Math.floor(s)});
   TD.squeegee(g,mid[0],mid[1],len*1.08,ang,Math.max(uu,.7))}
  if(st.bloom>0){g.fillStyle='rgba(255,255,255,'+st.bloom+')';g.fillRect(0,0,W,H)}
  /* walking into the scene from the light: an exposure settle */
  var ex0=1-SS(0,.06,t);if(ex0>0){g.fillStyle='rgba(243,250,255,'+ex0+')';g.fillRect(0,0,W,H)}
  return{done:st.done[0]+st.done[1]+st.done[2],t:t}};
 House.resize=resize;resize();return true};
})();
