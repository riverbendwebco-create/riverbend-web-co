/* The drinks: the picture is a glass. It fills with the drink that was there, the drink turns into the next one, and it drains and leaves the new picture with a little condensation.
   VaultPour.play(host, {a, b, ca, cb, ice, foam, done})  a, b: pictures, ca/cb: [light, deep] color of each drink. WebGL, with a plain canvas version for devices without a graphics chip. */
(function(){
'use strict';
var cv=null,gl=null,U={},T=[],two=null,run=null,raf=0,crop=[document.createElement('canvas'),document.createElement('canvas')],DUR=1250;
var VS='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
var FS=['precision highp float;varying vec2 v;uniform sampler2D A,B;uniform float t,s,px,ice,foam;uniform vec3 a0,a1,b0,b1;',
'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}',
'float fb(vec2 p){return ns(p)*.55+ns(p*2.03+7.)*.28+ns(p*4.1+3.)*.17;}',
/* how high the drink stands: up fast, a moment at the top, down again */
'float lev(){float u=smoothstep(-.06,.44,t),d=smoothstep(.50,.97,t);return mix(1.05,-.24,u)+d*1.46;}',
'float sf(float x){float a=.035*sin(3.14159*clamp(t*2.1,0.,2.));float w=sin(x*5.2+s+t*13.)*.5+sin(x*9.7-t*17.+s*2.)*.28+sin(x*17.+t*21.)*.12;return lev()+w*(.012+abs(a))+(x-.5*px)*.10*sin(t*9.+s);}',
'float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}',
'vec3 pic(vec2 u,float m){u=clamp(u,.002,.998);return mix(texture2D(A,u).rgb,texture2D(B,u).rgb,m);}',
'void main(){vec2 p=vec2(v.x*px,v.y);float y=sf(p.x),d=p.y-y,m=smoothstep(.40,.54,t);',
/* the drink itself */
'vec2 q=vec2(p.x*2.2,p.y*2.-t*1.6);vec2 w=vec2(fb(q+s),fb(q+5.+t));float sw=fb(q*1.1+w*1.7);vec2 g=vec2(fb(q+w+vec2(.05,0.))-fb(q+w-vec2(.05,0.)),fb(q+w+vec2(0.,.05))-fb(q+w-vec2(0.,.05)));',
'vec2 off=g*.17+vec2(0.,.05*exp(-max(d,0.)*16.));vec3 un=pic(v+off,m);vec3 c0=mix(a0,b0,m),c1=mix(a1,b1,m);float k=smoothstep(0.,.62,d);vec3 li=mix(c0,c1,clamp(k*.85+(sw-.5)*.9,0.,1.));',
'float op=mix(.42,.90,smoothstep(0.,.5,d));vec3 col=mix(un*(c0*1.25+.10),li*(.46+1.0*sw),op);',
/* light through it, and small bubbles */
'col+=c0*pow(clamp(sw*1.45-.26,0.,1.),3.)*(.62+.35*exp(-d*2.5));vec2 bc=vec2(p.x*26.,p.y*26.+t*(26.+10.*foam)),bi=floor(bc),bo=fract(bc)-.5-(vec2(h1(bi),h1(bi+9.))-.5)*.5;float br=.06+.17*h1(bi+3.),bd=length(bo),bu=step(.80-.16*foam,h1(bi+1.7));col+=bu*(smoothstep(br,br*.75,bd)*smoothstep(br*.4,br*.95,bd)*.16+smoothstep(br*.4,0.,length(bo+br*.35))*.45);',
/* ice floating at the surface: each cube bends the picture, has a bright rim and a cloudy heart */
'if(ice>.5)for(int i=0;i<4;i++){float f=float(i),x=px*(.13+.245*f)+.055*sin(s*3.+f*7.),z=.070+.030*h1(vec2(f,s));vec2 c=vec2(x,sf(x)+z*(.50+.55*h1(vec2(f+3.,s))+.16*sin(t*12.+f*2.)));float an=.35*sin(f*9.+s)+.30*sin(t*7.+f*3.);mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));vec2 l=R*(p-c);float e=rb(l,vec2(z),z*.32);if(e<.02){float in_=smoothstep(.004,-.004,e);vec2 n=l/z;float ed=smoothstep(-.030,0.,e);vec3 ic=pic(v-n*.075,m);ic=mix(ic*(c0*.75+.42),vec3(1.,.985,.96)*(.55+.4*c0),.20+.36*ed);ic+=.30*smoothstep(.55,.95,fb(l*34.+f*5.))*smoothstep(z,0.,length(l));float gz=smoothstep(.022,0.,abs(dot(l,normalize(vec2(.8,1.)))+z*.46))*smoothstep(0.,-.02,e);ic+=gz*.5+pow(ed,3.)*.32*step(l.y,l.x*.4);col=mix(col,ic,in_*(d>-z*1.1?1.:0.)*.94);d=mix(d,max(d,.02),in_);}}',
/* the surface: a bright skin of light, or a head of foam */
'float sk=exp(-pow((d-.004)/.0055,2.));col=mix(col,vec3(1.,.97,.9)*(.55+.55*c0),sk*.75);col*=1.-.30*exp(-pow((d-.022)/.012,2.));',
'float fo=0.;if(foam>.5){float ft=.040+.030*fb(vec2(p.x*6.,s))+.006*ns(vec2(p.x*46.,s));fo=smoothstep(-ft-.004,-ft+.003,d)*smoothstep(.030,.0,d+.016*ns(vec2(p.x*24.,t*4.)));vec2 fq=p*70.,fi=floor(fq);float cl=smoothstep(.5,.1,abs(length(fract(fq)-.5-(vec2(h1(fi),h1(fi+5.))-.5)*.3)-.20-.18*h1(fi+2.)));vec3 fc=mix(vec3(1.,.975,.915),vec3(.93,.80,.58),smoothstep(-ft*.4,.018,d)*.75)*(.95+.07*cl+.06*fb(p*22.+s))*mix(.93,1.,smoothstep(-ft,-ft+.02,d)+.2);col=mix(col,fc,fo);}',
'float inl=max(smoothstep(-.0025,.0025,d),fo);',
/* above the drink: the picture. After the drain it is wet: runs and drops that dry */
'vec3 dry=pic(v,m);float wet=smoothstep(.50,.66,t)*(1.-smoothstep(.84,1.,t));if(wet>0.&&m>.5){float run=ns(vec2(p.x*17.+s,p.y*1.3-t*1.5));run=smoothstep(.62,.86,run)*wet;vec2 dc=p*vec2(15.,13.),di=floor(dc);float r0=h1(di+s),dr=.10+.24*h1(di+2.)*step(.45,r0);vec2 dl=fract(dc)-.5-(vec2(h1(di+4.),h1(di+6.))-.5)*.5;float dn=length(dl),in2=smoothstep(dr,dr*.82,dn)*wet*step(.45,r0);vec2 nn=dl/dr;vec3 dp=pic(v-nn*.045,1.)*(.88+.40*smoothstep(-.6,.9,nn.y))+.55*smoothstep(.34,.10,length(nn-vec2(-.35,-.42)));vec3 rn=pic(v+vec2((ns(vec2(p.x*60.,p.y*3.))-.5)*.03*run,0.),1.);dry=mix(dry,rn*(1.+.10*run)+c0*.07*run,wet);dry=mix(dry,dp,in2);}',
'gl_FragColor=vec4(mix(dry,col,inl),1.);}'].join('\n');
function hex(c){c=c.replace('#','');return[0,2,4].map(function(i){return parseInt(c.substr(i,2),16)/255})}
function start(){if(cv)return;cv=document.createElement('canvas');cv.className='pour';cv.setAttribute('aria-hidden','true');
 try{gl=cv.getContext('webgl',{alpha:false,antialias:false,failIfMajorPerformanceCaveat:true});if(!gl)throw 0;var P=gl.createProgram();[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]].forEach(function(x){var o=gl.createShader(x[0]);gl.shaderSource(o,x[1]);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(P,o)});gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error('link');gl.useProgram(P);
  ['A','B','t','s','px','ice','foam','a0','a1','b0','b1'].forEach(function(n){U[n]=gl.getUniformLocation(P,n)});gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var l=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  for(var i=0;i<2;i++){T[i]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T[i]);[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(q){gl.texParameteri(gl.TEXTURE_2D,q[0],q[1])})}gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();end();cv=null;gl=null})}
 catch(e){if(e&&e.message&&window.console)console.warn('pour: '+e.message);gl=null;cv=document.createElement('canvas');cv.className='pour';cv.setAttribute('aria-hidden','true');two=cv.getContext('2d')}}
function ss(a,b,v){v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)}
function mixc(a,b,m){a=hex(a);b=hex(b);return'rgb('+a.map(function(x,i){return Math.round((x+(b[i]-x)*m)*255)}).join()+')'}
/* the same pour without a graphics chip */
function flat(o,t){var g=two,W=cv.width,H=cv.height,L=1.05-1.29*ss(-.06,.44,t)+1.46*ss(.5,.97,t),m=ss(.4,.54,t),x,i,n=48,sl=.10*Math.sin(t*9+o.s);function Y(x){return(L+(Math.sin(x*5.2+o.s+t*13)*.5+Math.sin(x*9.7-t*17)*.28)*.028+(x-.5)*sl*.7)*H}
 g.globalAlpha=1;g.drawImage(crop[0],0,0,W,H);if(m){g.globalAlpha=m;g.drawImage(crop[1],0,0,W,H);g.globalAlpha=1}
 g.save();g.beginPath();g.moveTo(0,H*2);for(i=0;i<=n;i++){x=i/n;g.lineTo(x*W,Y(x))}g.lineTo(W,H*2);g.closePath();var c0=mixc(o.ca[0],o.cb[0],m),c1=mixc(o.ca[1],o.cb[1],m),q=g.createLinearGradient(0,L*H,0,(L+.8)*H);q.addColorStop(0,c0);q.addColorStop(1,c1);g.fillStyle=q;g.globalAlpha=.88;g.fill();g.clip();
 g.globalAlpha=.16;g.strokeStyle='#fff';g.lineCap='round';for(var j=0;j<5;j++){g.beginPath();for(i=0;i<=n;i++){x=i/n;g.lineTo(x*W,Y(x)+H*(.12+j*.16)+Math.sin(x*6+j*2+t*8)*H*.03)}g.lineWidth=H*(.012+.008*(j%2));g.stroke()}
 g.globalAlpha=.5;g.fillStyle='#fff';for(j=0;j<26;j++){var bx=(j*.618+o.s)%1,by=((j*.37+2-t*1.5)%1);g.beginPath();g.arc(bx*W,by*H*1.1,1+2.4*((j*.27)%1)*W/400,0,7);g.fill()}g.restore();
 if(o.ice)for(j=0;j<4;j++){x=.14+.24*j;var z=W*.10,a=.35*Math.sin(j*9+o.s)+.3*Math.sin(t*7+j*3);g.save();g.translate(x*W,Y(x)+z*.5);g.rotate(a);g.beginPath();var r=z*.28;g.moveTo(-z+r,-z);g.arcTo(z,-z,z,z,r);g.arcTo(z,z,-z,z,r);g.arcTo(-z,z,-z,-z,r);g.arcTo(-z,-z,z,-z,r);g.closePath();q=g.createLinearGradient(-z,-z,z,z);q.addColorStop(0,'rgba(255,253,248,.72)');q.addColorStop(.5,'rgba(255,248,236,.26)');q.addColorStop(1,'rgba(255,250,240,.5)');g.fillStyle=q;g.fill();g.lineWidth=Math.max(1,W*.005);g.strokeStyle='rgba(255,255,255,.75)';g.stroke();g.restore()}
 g.beginPath();for(i=0;i<=n;i++){x=i/n;g.lineTo(x*W,Y(x)-(o.foam?H*.03:0))}if(o.foam){for(i=n;i>=0;i--){x=i/n;g.lineTo(x*W,Y(x)+H*.02)}g.closePath();g.fillStyle='#fbeed4';g.fill()}else{g.strokeStyle='rgba(255,250,235,.85)';g.lineWidth=Math.max(2,H*.007);g.stroke()}}
function end(){cancelAnimationFrame(raf);raf=0;var r=run;run=null;if(r){if(cv&&cv.parentNode)cv.parentNode.removeChild(cv);if(r.done)r.done()}}
function frame(now){if(!run)return;var o=run;if(!o.t0)o.t0=now;var t=Math.min(1,(now-o.t0)/(o.dur||DUR));if(o.mid&&t>.47){var f=o.mid;o.mid=null;f()}if(gl){gl.uniform1f(U.t,t);gl.drawArrays(gl.TRIANGLES,0,3)}else flat(o,t);if(t<1)raf=requestAnimationFrame(frame);else end()}
window.VaultPour={busy:function(){return!!run},stop:end,play:function(host,o){
 start();end();var W=host.clientWidth,H=host.clientHeight;function no(){if(o.mid)o.mid();if(o.done)o.done()}if(W<20||H<20)return no();var d=Math.min(window.devicePixelRatio||1,gl?1.5:1);d=Math.min(d,Math.sqrt((gl?8e5:2.6e5)/(W*H)));cv.width=Math.round(W*d);cv.height=Math.round(H*d);
 try{[o.a,o.b].forEach(function(im,i){var c=crop[i],g=c.getContext('2d'),iw=im.naturalWidth,ih=im.naturalHeight,k=Math.max(cv.width/iw,cv.height/ih);c.width=cv.width;c.height=cv.height;g.drawImage(im,(c.width-iw*k)/2,(c.height-ih*k)*(o.py==null?.5:o.py),iw*k,ih*k);if(gl){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)}})}catch(e){return no()}
 o.s=Math.random()*6;run=o;if(gl){gl.viewport(0,0,cv.width,cv.height);gl.uniform1f(U.s,o.s);gl.uniform1f(U.px,W/H);gl.uniform1f(U.ice,o.ice?1:0);gl.uniform1f(U.foam,o.foam?1:0);gl.uniform3fv(U.a0,hex(o.ca[0]));gl.uniform3fv(U.a1,hex(o.ca[1]));gl.uniform3fv(U.b0,hex(o.cb[0]));gl.uniform3fv(U.b1,hex(o.cb[1]))}
 host.appendChild(cv);frame(performance.now())}};
})();
