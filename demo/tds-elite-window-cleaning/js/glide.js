/* Smooth camera between pre-rendered pictures. Every picture has the camera it was taken from and a small depth map, so the
   graphics chip can move each pixel to where it would be from any point in between. The walk no longer steps from picture to picture.
   Pictures are kept packed in memory; only the few around the camera are unpacked (off the main thread) and held as textures. */
(function(){
TD.Glide=function(cv,cam,size,depthUrl,blobOf,opt){
 var gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true,preserveDrawingBuffer:false});
 if(!gl||!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS))return null;
 var VS='attribute vec4 a;uniform sampler2D D;uniform vec4 pa,qa,pv,qv;uniform vec2 tan2;uniform float asp,near;uniform vec4 tile;uniform vec2 dim;uniform vec4 fit;uniform float zoom;varying vec3 h;varying float edge;'+
 'vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}'+
 'void main(){vec2 px=(tile.xy*dim+clamp(floor((a.zw)*dim),vec2(0.),dim-1.)+.5)/tile.zw;float d=texture2DLod(D,px,0.).r;float z=near/max(d,.008);'+
 'vec3 p=vec3(a.x*tan2.x*asp*z,a.y*tan2.x*z,-z);vec3 w=rot(qa,p)+pa.xyz-pv.xyz;vec3 v=rot(vec4(-qv.xyz,qv.w),w);float W=-v.z;vec2 n=vec2(v.x/(tan2.y*asp),v.y/tan2.y)*fit.xy;'+
 'n=n*zoom+W*fit.zw*(1.-zoom);gl_Position=vec4(n,W-1.,W);h=vec3(a.zw*W,W);edge=max(abs(a.x),abs(a.y));}';
 /* h undoes the perspective blend inside a triangle, so at a picture's own camera the result is that picture, pixel for pixel, also across edges */
 /* good: 0 where this picture has nothing to show (outside its edge, or stretched over something it could not see), 1 elsewhere */
 var dv=gl.getExtension('OES_standard_derivatives');
 var FS=(dv?'#extension GL_OES_standard_derivatives:enable\n':'')+'precision highp float;uniform sampler2D T;uniform float al,soft,unit;varying vec3 h;varying float edge;void main(){vec2 uv=h.xy/h.z;float good=1.;'+
 'if(soft>.5){good=1.-smoothstep(.97,1.,edge);'+(dv?'vec2 x=dFdx(uv),y=dFdy(uv);good*=smoothstep(.3,.62,abs(x.x*y.y-x.y*y.x)*unit);':'')+'if(soft>1.5&&good<.5)discard;}gl_FragColor=vec4(texture2D(T,uv).rgb,soft>1.5?1.:al*good);}';
 function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
 var P=gl.createProgram(),U={},D=null,dead=false;
 try{gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error('link')}catch(e){if(window.console)console.warn('walk camera: '+e.message);return null}
 gl.useProgram(P);['D','T','pa','qa','pv','qv','tan2','asp','near','tile','dim','fit','zoom','al','soft','unit'].forEach(function(n){U[n]=gl.getUniformLocation(P,n)});
 /* one point per depth sample, plus the exact picture edge and a skirt outside it */
 function axis(n){var r=[[-1.35,0],[-1,0]],i;for(i=0;i<n;i++)r.push([(i+.5)/n*2-1,(i+.5)/n]);r.push([1,.99999],[1.35,.99999]);return r}
 var X=axis(cam.w),Y=axis(cam.h),nx=X.length,ny=Y.length,V=new Float32Array(nx*ny*4),I=new Uint16Array((nx-1)*(ny-1)*6),i,j,k=0;
 for(j=0;j<ny;j++)for(i=0;i<nx;i++){V[k++]=X[i][0];V[k++]=-Y[j][0];V[k++]=X[i][1];V[k++]=Y[j][1]}
 for(k=j=0;j<ny-1;j++)for(i=0;i<nx-1;i++){var o=j*nx+i;I[k++]=o;I[k++]=o+nx;I[k++]=o+1;I[k++]=o+1;I[k++]=o+nx;I[k++]=o+nx+1}
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
 function tex(f){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);return t}
 var di=new Image();di.onload=function(){if(dead)return;D=tex(gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,di);opt.wake()};di.src=depthUrl;
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.uniform1i(U.D,1);gl.uniform1i(U.T,0);gl.uniform1f(U.asp,size[0]/size[1]);gl.uniform1f(U.near,cam.near);gl.uniform2f(U.dim,cam.w,cam.h);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 /* ---- pictures: unpacked ahead of the camera, a fixed number of textures reused */
 var S={},ready=[],pool=[],MAX=opt.max||20,clock=0;
 function want(key){var s=S[key];if(s){s.use=++clock;return s}var b=blobOf(key);if(!b)return null;s=S[key]={use:++clock,t:null,b:null};createImageBitmap(b).then(function(m){if(dead||S[key]!==s){m.close&&m.close();return}s.b=m;ready.push(key);opt.wake()},function(){delete S[key]});return s}
 function free(keep){var n=0,k,w=null;for(k in S)if(S[k].t){n++;if(!keep[k]&&(!w||S[k].use<S[w].use))w=k}if(n>=MAX&&w){pool.push(S[w].t);delete S[w]}}
 function upload(max,keep){while(ready.length&&max-->0){var key=ready.pop(),s=S[key];if(!s||!s.b)continue;free(keep);var o=pool.pop()||{t:tex(gl.LINEAR),w:0};gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,o.t);if(o.w===s.b.width&&o.h===s.b.height)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGB,gl.UNSIGNED_BYTE,s.b);else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,s.b);o.w=s.b.width;o.h=s.b.height}s.b.close&&s.b.close();s.b=null;s.t=o}return ready.length}
 /* ---- camera anywhere on the path: position through four neighbours, rotation as a quaternion */
 function at(f){var C=cam.cam,n=C.length-1,i=Math.max(0,Math.min(n-1,Math.floor(f))),t=f-i,a=C[Math.max(0,i-1)],b=C[i],c=C[i+1],d=C[Math.min(n,i+2)],r=[],k,t2=t*t,t3=t2*t;
  for(k=0;k<3;k++)r[k]=.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3);
  var dt=b[3]*c[3]+b[4]*c[4]+b[5]*c[5]+b[6]*c[6],s=dt<0?-1:1,l=0,th=Math.acos(Math.min(1,Math.abs(dt))),sn=Math.sin(th),u=sn>1e-5?Math.sin((1-t)*th)/sn:1-t,v=(sn>1e-5?Math.sin(t*th)/sn:t)*s;
  for(k=3;k<7;k++){r[k]=b[k]*u+c[k]*v;l+=r[k]*r[k]}l=Math.sqrt(l);for(k=3;k<7;k++)r[k]/=l;r[7]=b[7]+(c[7]-b[7])*t;return r}
 function layer(s,n,vc,al,soft){var c=cam.cam[n];gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.t.t);gl.uniform4f(U.pa,c[0],c[1],c[2],0);gl.uniform4f(U.qa,c[3],c[4],c[5],c[6]);gl.uniform2f(U.tan2,c[7],vc[7]);gl.uniform4f(U.tile,n%cam.cols,Math.floor(n/cam.cols),cam.aw,cam.ah);gl.uniform1f(U.soft,soft);gl.uniform1f(U.al,al);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0)}
 cv.addEventListener('webglcontextlost',function(e){e.preventDefault();if(dead)return;dead=true;opt.lost()});
 return{
  /* f: place on the path. a,b: ends of this leg. key(n): name of picture n here. dir: which way the camera is going */
  draw:function(f,a,b,key,dir,zoom,cx,cy){
   if(dead)return false;var i0=Math.floor(f),keep={},n,k,lo=-1,hi=-1,ls,hs,W=cv.width,H=cv.height,ca=W/H,fa=size[0]/size[1],fx=ca>fa?1:fa/ca,fy=ca>fa?ca/fa:1;
   /* furthest first, so the nearest ends up last in line and is uploaded first */
   for(k=7;k>=0;k--){n=dir<0?i0+1-k:i0+k;if(n>=a&&n<=b)want(key(n))}for(k=2;k>=1;k--){n=dir<0?i0+1+k:i0-k;if(n>=a&&n<=b)want(key(n))}want(key(Math.min(b,i0+1)));want(key(Math.max(a,i0)));
   for(n=i0;n>=a;n--)if((ls=S[key(n)])&&ls.t){lo=n;break}for(n=Math.max(a,lo===f?i0:i0+1);n<=b;n++)if((hs=S[key(n)])&&hs.t){hi=n;break}
   if(lo>=0)keep[key(lo)]=1;if(hi>=0)keep[key(hi)]=1;
   var more=upload(lo<0||hi<0?4:2,keep);
   for(n=i0,lo=-1;n>=a;n--)if((ls=S[key(n)])&&ls.t){lo=n;break}for(n=i0+1,hi=-1;n<=b;n++)if((hs=S[key(n)])&&hs.t){hi=n;break}
   if(!D||(lo<0&&hi<0))return false;if(lo<0){lo=hi;ls=hs;hi=-1}
   var vc=at(f),t=hi<0||lo===f?0:Math.max(0,Math.min(1,(f-lo)/(hi-lo))),e=Math.max(0,Math.min(1,(t-.22)/.56));e=e*e*(3-2*e);
   gl.viewport(0,0,W,H);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.colorMask(true,true,true,true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,D);
   gl.uniform4f(U.pv,vc[0],vc[1],vc[2],0);gl.uniform4f(U.qv,vc[3],vc[4],vc[5],vc[6]);gl.uniform4f(U.fit,fx,fy,(2*cx-1)*fx,(1-2*cy)*fy);gl.uniform1f(U.zoom,zoom);
   gl.uniform1f(U.unit,W*H*fx*fy*zoom*zoom);
   layer(ls,lo,vc,1,0);
   if(e>0){gl.clear(gl.DEPTH_BUFFER_BIT);layer(hs,hi,vc,1,2);  /* the later picture wherever it can see, the earlier one fading out over it */
    if(e<1){gl.clear(gl.DEPTH_BUFFER_BIT);gl.colorMask(false,false,false,false);layer(ls,lo,vc,1,0);gl.colorMask(true,true,true,true);gl.enable(gl.BLEND);layer(ls,lo,vc,1-e,1)}}
   if(more)opt.wake();return true},
  warm:function(keys){keys.forEach(want)},
  end:function(){dead=true;var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}}
}})();
