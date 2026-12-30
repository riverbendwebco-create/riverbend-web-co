/* One liquid renderer for the whole page. A sheet of drink pours down over a picture (or over the menu): it leads in the color of the drink that was there,
   turns into the color of the one just picked, and leaves the new picture clean behind it. The cup and the words are only seen through the liquid while it passes, never bent on their own.
   EVLiquid.play(host, {a, b, ca, cb, at}) : a, b pictures (or none for a sheet that is not see-through), ca, cb = [top, deep] colors, at(y) tells the page how far down the change is, 0 to 1 */
(function () {
  "use strict";
  var cv = null, gl = null, U = {}, T = [], bad = false, run = null, raf = 0, two = null, DUR = 1050;
  var VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  var FS = "precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 R;uniform float t,s,px;uniform vec3 a0,a1,b0,b1;uniform float tx;" +
    "float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
    "float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}" +
    "float fb(vec2 p){return ns(p)*.55+ns(p*2.03+7.)*.28+ns(p*4.1+3.)*.17;}" +
    /* leading and trailing edge of the sheet at x */
    "vec2 ed(float x){float d=pow(ns(vec2(x*5.5+s,s*3.)),3.);float L=-.16+1.86*t+.10*(ns(vec2(x*2.2+s*9.,t*1.6))-.5)+.20*d*smoothstep(0.,.25,t);float K=-.80+1.86*t*1.02+.13*(ns(vec2(x*2.8+s*4.,t*1.2+5.))-.5);return vec2(L,K);}" +
    "vec2 flow(vec2 p){vec2 q=vec2(p.x*2.1,p.y*1.25-t*2.6);return q+1.15*vec2(fb(q+s),fb(q*1.1+4.+t*.7));}" +
    "float hh(vec2 p){vec2 e=ed(p.x/px);float th=smoothstep(0.,.085,e.x-p.y)*smoothstep(0.,.20,p.y-e.y);float bead=exp(-pow((e.x-p.y-.028)/.026,2.))*.42*step(p.y,e.x);return th*(.52+.62*fb(flow(p)))+bead;}" +
    "void main(){vec2 p=vec2(v.x*px,v.y);vec2 e=ed(v.x);float h=hh(p);vec2 o=vec2(.0045,0.);vec2 g=vec2(hh(p+o.xy)-hh(p-o.xy),hh(p+o.yx)-hh(p-o.yx))/(2.*o.x);" +
    "float mid=mix(e.y,e.x,.46);float m=smoothstep(.012,-.012,v.y-mid);vec2 r=clamp(v+g*vec2(.010,.012)*min(h*2.,1.),0.,1.);" +
    "vec3 under=mix(texture2D(A,mix(v,r,step(.01,h))).rgb,texture2D(B,mix(v,r,step(.01,h))).rgb,m);" +
    "float k=clamp((e.x-v.y)/max(e.x-e.y,.01),0.,1.);float sw=fb(flow(p)*1.3+2.);k=smoothstep(.22,.74,k+(sw-.5)*.75);vec3 c0=mix(a0,b0,k),c1=mix(a1,b1,k);float dp=smoothstep(.30,.80,fb(flow(p)*1.9+11.));vec3 c=mix(c0,c1,smoothstep(.2,.8,dp))*mix(.62,1.06,smoothstep(.15,.85,sw))*mix(1.,.72,smoothstep(.55,1.05,h));" +
    "vec3 n=normalize(vec3(-g*.24,1.));float lit=.58+.52*clamp(dot(n,normalize(vec3(-.45,-.7,.75))),0.,1.);float body=clamp(h*1.65,0.,1.);" +
    "vec3 col=mix(under*mix(vec3(1.),c0*1.15+.08,body*.9),c*lit*1.12,body*mix(.95,.74,tx));" +
    "float sp=pow(clamp(dot(n,normalize(vec3(-.38,-.62,.9))),0.,1.),46.);float s2=pow(clamp(dot(n,normalize(vec3(.6,.3,.8))),0.,1.),20.);col+=vec3(1.,.98,.95)*(sp*.55+s2*.045)*body*smoothstep(0.,.35,h);" +
    /* small bubbles carried in the sheet */
    "vec2 bc=vec2(p.x*24.,p.y*24.-t*24.);vec2 bi=floor(bc),bf=fract(bc)-.5;float br=.08+.20*h1(bi+3.);vec2 bo=bf-(vec2(h1(bi),h1(bi+9.))-.5)*.4;float bd=length(bo);float bub=step(.80,h1(bi+1.7))*body;col+=bub*(smoothstep(br,br*.8,bd)*smoothstep(br*.45,br*.9,bd)*.10+smoothstep(br*.36,0.,length(bo+br*.38))*.38);" +
    "float al=mix(clamp(h*2.6,0.,1.),1.,tx);gl_FragColor=vec4(col*al,al);}";
  function hex(c) { c = c.replace("#", ""); return [parseInt(c.substr(0, 2), 16) / 255, parseInt(c.substr(2, 2), 16) / 255, parseInt(c.substr(4, 2), 16) / 255]; }
  function start() {
    if (cv) return; cv = document.createElement("canvas"); cv.className = "liq"; cv.setAttribute("aria-hidden", "true");
    try {
      gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true }); if (!gl) throw 0;
      var P = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) { var o = gl.createShader(x[0]); gl.shaderSource(o, x[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); });
      gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error("link"); gl.useProgram(P);
      ["A", "B", "R", "t", "s", "px", "a0", "a1", "b0", "b1", "tx"].forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var l = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      for (var i = 0; i < 2; i++) { T[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[i]); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); }
      gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
      cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); bad = true; end(); });
    } catch (e) { if (e && e.message && window.console) console.warn("liquid: " + e.message); gl = null; bad = true; }
    if (!gl) { cv = document.createElement("canvas"); cv.className = "liq"; cv.setAttribute("aria-hidden", "true"); two = cv.getContext("2d"); }
  }
  /* the same sheet on a plain canvas for devices without a graphics chip */
  function wob(x, s, t) { return Math.sin(x * 7 + s * 9 + t * 4) * .5 + Math.sin(x * 15 + s * 5 - t * 3) * .3 + Math.sin(x * 29 + s) * .2; }
  function flat(o, t) {
    var g = two, W = cv.width, H = cv.height, i, x, L = [], K = [], n = 40; function L0(x) { return -.16 + 1.86 * t + .05 * wob(x, o.s, t) + .13 * Math.pow(Math.max(0, Math.sin(x * 19 + o.s * 7)), 4); } function K0(x) { return -.80 + 1.9 * t + .06 * wob(x, o.s + 3, t); }
    g.clearRect(0, 0, W, H); if (o.a) g.drawImage(o.b, 0, 0, W, H);
    if (o.a) { g.save(); g.beginPath(); for (i = 0; i <= n; i++) { x = i / n; g.lineTo(x * W, (L0(x) * .46 + K0(x) * .54) * H); } g.lineTo(W, H * 2); g.lineTo(0, H * 2); g.closePath(); g.clip(); g.drawImage(o.a, 0, 0, W, H); g.restore(); }
    g.beginPath(); for (i = 0; i <= n; i++) { x = i / n; g.lineTo(x * W, L0(x) * H); } for (i = n; i >= 0; i--) { x = i / n; g.lineTo(x * W, K0(x) * H); } g.closePath();
    var gr = g.createLinearGradient(0, (-.80 + 1.9 * t) * H, 0, (-.1 + 1.86 * t) * H); gr.addColorStop(0, o.cb[0] + "22"); gr.addColorStop(.18, o.cb[0]); gr.addColorStop(.45, o.cb[1]); gr.addColorStop(.7, o.ca[0]); gr.addColorStop(1, o.ca[1]); g.save(); g.fillStyle = gr; g.globalAlpha = .95; g.fill(); g.clip(); g.globalAlpha = .5; g.lineCap = "round";
    for (var j = 0; j < 7; j++) { g.beginPath(); for (i = 0; i <= n; i++) { x = i / n; g.lineTo(x * W, ((-.72 + j * .1) + 1.87 * t + .035 * wob(x, o.s + j, t * 1.4)) * H); } g.strokeStyle = j % 2 ? "rgba(255,255,255,.35)" : "rgba(0,0,0,.10)"; g.lineWidth = H * (j % 2 ? .008 : .03); g.stroke(); }
    g.restore(); g.beginPath(); for (i = 0; i <= n; i++) { x = i / n; g.lineTo(x * W, (L0(x) - .012) * H); } g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = Math.max(1.5, H * .006); g.stroke();
  }
  function end() { cancelAnimationFrame(raf); raf = 0; var r = run; run = null; if (r) { if (cv.parentNode) cv.parentNode.removeChild(cv); if (r.at) r.at(2); if (r.done) r.done(); } }
  function frame(now) {
    if (!run) return; var o = run; if (!o.t0) o.t0 = now; var u = Math.min(1, (now - o.t0) / (o.dur || DUR)), t = u < .5 ? u * (1 + .18 * (1 - 2 * u)) : 1 - (1 - u) * (1 + .18 * (2 * u - 1));
    if (gl) { gl.uniform1f(U.t, t); gl.drawArrays(gl.TRIANGLES, 0, 3); } else flat(o, t);
    if (o.at) o.at(-.4544 + 1.8773 * t); /* the same line where the picture changes under the sheet */
    if (u < 1) raf = requestAnimationFrame(frame); else end();
  }
  window.EVLiquid = {
    busy: function () { return !!run; }, stop: end,
    play: function (host, o) {
      start(); end(); var r = host.getBoundingClientRect(), W = o.w || host.offsetWidth, H = o.h || host.offsetHeight; if (W < 20 || H < 20) { if (o.at) o.at(2); if (o.done) o.done(); return; }
      var d = Math.min(window.devicePixelRatio || 1, gl ? 1.5 : 1), max = gl ? 9e5 : 3e5; d = Math.min(d, Math.sqrt(max / (W * H))); cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.cssText = o.css || ""; o.s = Math.random() * 6; run = o;
      if (gl) { gl.viewport(0, 0, cv.width, cv.height); [o.a, o.b].forEach(function (im, i) { if (im) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } }); gl.uniform1f(U.tx, o.a && o.b ? 1 : 0); gl.uniform1f(U.s, o.s); gl.uniform1f(U.px, W / H); gl.uniform2f(U.R, W, H); gl.uniform3fv(U.a0, hex(o.ca[0])); gl.uniform3fv(U.a1, hex(o.ca[1])); gl.uniform3fv(U.b0, hex(o.cb[0])); gl.uniform3fv(U.b1, hex(o.cb[1])); }
      host.appendChild(cv); frame(performance.now());
    }
  };
})();
