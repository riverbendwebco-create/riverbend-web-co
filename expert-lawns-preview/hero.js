/* Photographic hero: four real-looking season plates of one property, lifted into 2.5D with a depth map.
   Raw WebGL (no libraries): depth parallax, foliage and grass wind, drifting sky, noise dissolve between seasons.
   A 2D canvas on top adds photographic weather particles. Falls back to the still photo if WebGL is missing. */

const PLATES = ['win', 'spr', 'sum', 'fal'];
const BASE = 'img/photo/';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- WebGL layer ---------- */
const VS = 'attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }';
const FS = `precision highp float;
varying vec2 v;
uniform sampler2D uA,uB,uD,uM;
uniform vec2 uPtr,uFocus; uniform float uMix,uTime,uZoom,uAsp,uImgAsp,uWind,uLift;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*n(p)+.25*n(p*2.03)+.125*n(p*4.1)+.0625*n(p*8.3);}
void main(){
  vec2 s=vec2(1.);
  if(uAsp>uImgAsp) s.y=uImgAsp/uAsp; else s.x=uAsp/uImgAsp;
  s/=1.09*uZoom;
  vec2 c=vec2(clamp(uFocus.x,s.x*.5,1.-s.x*.5), clamp(uFocus.y-uLift,s.y*.5,1.-s.y*.5));
  vec2 uv=c+(v-.5)*s;
  vec4 m0=texture2D(uM,uv);
  float d=texture2D(uD,uv).r;
  /* parallax: near layers move more than far layers */
  uv+=vec2(uPtr.x*.016,uPtr.y*.009)*(d-.38);
  /* wind in foliage, shimmer in foreground grass, slow sky drift */
  float w=n(uv*vec2(10.,8.)+vec2(uTime*.4,uTime*.25))-.5;
  float w2=n(uv*vec2(34.,6.)+vec2(uTime*.9,0.))-.5;
  uv.x+=w*.0032*m0.r*uWind+w2*.0016*m0.g*uWind+sin(uTime*.045)*.012*m0.b;
  uv.y+=w*.0018*m0.r*uWind;
  vec3 a=texture2D(uA,uv).rgb, b=texture2D(uB,uv).rgb;
  /* organic dissolve between seasons */
  float t=uMix*1.7-.35, k=smoothstep(fbm(uv*3.4)-.18,fbm(uv*3.4)+.18,t);
  vec3 col=mix(a,b,k);
  /* gentle grade: keeps the plate photographic, adds depth falloff */
  col=mix(col,col*vec3(.97,1.0,1.04),smoothstep(.45,0.,d)*.35);
  gl_FragColor=vec4(col,1.);
}`;

export function createHero(canvas, opts = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('webgl');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const u = { A: U('uA'), B: U('uB'), D: U('uD'), M: U('uM'), ptr: U('uPtr'), focus: U('uFocus'), mix: U('uMix'), time: U('uTime'), zoom: U('uZoom'), asp: U('uAsp'), imgAsp: U('uImgAsp'), wind: U('uWind'), lift: U('uLift') };
  gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1); gl.uniform1i(u.D, 2); gl.uniform1i(u.M, 3);

  const small = () => innerWidth <= 900;
  const tex = {}, pending = {};
  const mkTex = img => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const load = (key, url) => pending[key] || (pending[key] = new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { tex[key] = mkTex(im); res(tex[key]); }; im.onerror = () => res(null); im.src = url; }));
  const plateUrl = n => BASE + 'hero-' + n + (small() ? '-m' : '') + '.webp';
  const ensure = i => load(PLATES[i], plateUrl(PLATES[i]));
  const aux = Promise.all([load('depth', BASE + 'depth.webp'), load('mask', BASE + 'mask.webp')]);

  const st = { phase: opts.phase || 2, target: opts.phase || 2, ptr: [0, 0], ptrT: [0, 0], scroll: 0, scrollS: 0, time: 0, running: false, raf: 0, last: 0, ready: false };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IMG_ASP = 1360 / 768;
  const first = PLATES[Math.floor(st.phase) % 4];

  async function init() {
    await Promise.all([ensure(Math.floor(st.phase) % 4), aux]);
    st.ready = !!tex[first] && !!tex.depth;
    if (!st.ready) throw new Error('assets');
    // warm the rest in the background
    const idle = window.requestIdleCallback || (f => setTimeout(f, 800));
    idle(() => PLATES.forEach((_, i) => ensure(i)));
  }

  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, small() ? 1.5 : 1.75);
    canvas.width = Math.max(2, Math.round(r.width * dpr)); canvas.height = Math.max(2, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(u.asp, canvas.width / canvas.height);
  }

  function draw(now) {
    st.raf = requestAnimationFrame(draw);
    const dt = Math.min(.05, (now - st.last) / 1000 || .016); st.last = now;
    if (!reduce) st.time += dt;
    // ease phase toward target on the shortest way round the year
    let d = ((st.target - st.phase + 6) % 4) - 2; if (Math.abs(d) > 2) d = 0;
    if (Math.abs(d) > .0008) st.phase = (st.phase + d * (1 - Math.exp(-dt * 2.2)) + 4) % 4; else st.phase = st.target;
    st.ptr[0] += (st.ptrT[0] - st.ptr[0]) * (1 - Math.exp(-dt * 3.4)); st.ptr[1] += (st.ptrT[1] - st.ptr[1]) * (1 - Math.exp(-dt * 3.4));
    st.scrollS += (st.scroll - st.scrollS) * (1 - Math.exp(-dt * 5));
    const ai = Math.floor(st.phase) % 4, bi = (ai + 1) % 4, mix = st.phase - Math.floor(st.phase);
    const fb = tex[PLATES[(Math.floor(st.target) % 4)]] || tex[first];
    const ta = tex[PLATES[ai]] || fb, tb = tex[PLATES[bi]] || ta;
    if (mix > .001 && !tex[PLATES[bi]]) ensure(bi);
    if (!tex[PLATES[ai]]) ensure(ai);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ta);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tb);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.depth);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tex.mask || tex.depth);
    const portrait = canvas.width / canvas.height < 1;
    const kp = reduce ? .25 : 1;
    gl.uniform2f(u.ptr, st.ptr[0] * kp, st.ptr[1] * kp); gl.uniform2f(u.focus, portrait ? .5 : .5, .5);
    gl.uniform1f(u.mix, mix); gl.uniform1f(u.time, st.time); gl.uniform1f(u.zoom, 1 + .14 * st.scrollS); gl.uniform1f(u.imgAsp, IMG_ASP);
    gl.uniform1f(u.wind, reduce ? 0 : 1); gl.uniform1f(u.lift, .03 * st.scrollS);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!st.shown) { st.shown = true; opts.onFirstFrame && opts.onFirstFrame(); }
    opts.onFrame && opts.onFrame(dt, st);
  }

  return {
    init, resize,
    setPhase(p, immediate) { st.target = ((p % 4) + 4) % 4; if (immediate) st.phase = st.target; },
    get phase() { return st.phase; },
    setPointer(x, y) { st.ptrT[0] = clamp(x, -1, 1); st.ptrT[1] = clamp(y, -1, 1); },
    setScroll(p) { st.scroll = clamp(p); },
    start() { if (st.running) return; st.running = true; st.last = performance.now(); st.raf = requestAnimationFrame(draw); },
    stop() { st.running = false; cancelAnimationFrame(st.raf); },
    pointer: st.ptr,
  };
}

/* ---------- weather particles (2D canvas over the photo) ---------- */
export function createParticles(canvas) {
  const ctx = canvas.getContext('2d');
  const small = () => innerWidth <= 900;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pool = { snow: [], rain: [], leaf: [], dust: [] };
  const W_ = { snow: 0, rain: 0, leaf: 0, dust: 0 };
  const COUNT = { snow: 230, rain: 150, leaf: 30, dust: 70 };
  const mk = kind => ({ x: rnd(0, 1), y: rnd(0, 1), z: Math.pow(Math.random(), 1.4), r: Math.random(), a: rnd(0, 6.28), kind });
  for (const k in pool) for (let i = 0; i < COUNT[k]; i++) pool[k].push(mk(k));
  const LEAF = ['#d9822b', '#b9461c', '#e0a52c', '#a8581f'];
  function resize() { const r = canvas.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 1.5); W = canvas.width = Math.round(r.width * dpr); H = canvas.height = Math.round(r.height * dpr); }
  /* weights per season plate: win, spr, sum, fal */
  const SEASON = [{ snow: 1, rain: 0, leaf: 0, dust: 0 }, { snow: 0, rain: .55, leaf: 0, dust: .35 }, { snow: 0, rain: 0, leaf: 0, dust: 1 }, { snow: 0, rain: 0, leaf: 1, dust: .35 }];
  function setPhase(p) { const a = Math.floor(p) % 4, b = (a + 1) % 4, m = p - Math.floor(p); for (const k in W_) W_[k] = SEASON[a][k] * (1 - m) + SEASON[b][k] * m; }
  function step(dt, ptr, time) {
    if (!W || reduce) { ctx.clearRect(0, 0, W, H); return; }
    ctx.clearRect(0, 0, W, H);
    const k = small() ? .5 : 1, px = ptr[0], py = ptr[1];
    // dust and pollen in the light: soft additive motes
    ctx.globalCompositeOperation = 'lighter';
    for (const p of pool.dust) { if (p.r > W_.dust * k) continue;
      p.x += (.004 + p.z * .006) * dt * (Math.sin(time * .2 + p.a)); p.y -= (.005 + p.z * .01) * dt; if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
      const X = (p.x + px * p.z * .02) * W, Y = p.y * H, R = (1.5 + p.z * 5.5) * dpr, al = (.10 + p.z * .22) * (.6 + .4 * Math.sin(time * .8 + p.a * 3));
      const g = ctx.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(255,240,205,${al})`); g.addColorStop(1, 'rgba(255,240,205,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, R, 0, 6.283); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
    for (const p of pool.snow) { if (p.r > W_.snow * k) continue;
      p.y += (.035 + p.z * .11) * dt; p.x += Math.sin(time * .7 + p.a * 5) * .006 * dt * 4 + .004 * dt; if (p.y > 1.04) { p.y = -.04; p.x = Math.random(); } if (p.x > 1.05) p.x = -.05;
      const X = (p.x + px * p.z * .03) * W, Y = (p.y + py * p.z * .01) * H, R = (.8 + p.z * 4.2) * dpr, al = .35 + p.z * .5;
      const g = ctx.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(.55, `rgba(255,255,255,${al * .55})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, R, 0, 6.283); ctx.fill(); }
    ctx.lineCap = 'round';
    for (const p of pool.rain) { if (p.r > W_.rain * k) continue;
      p.y += (.9 + p.z * 1.1) * dt; p.x -= .08 * dt; if (p.y > 1.05) { p.y = -.1; p.x = Math.random() * 1.1; }
      const X = (p.x + px * p.z * .02) * W, Y = p.y * H, L = (10 + p.z * 26) * dpr; ctx.strokeStyle = `rgba(215,228,240,${.10 + p.z * .22})`; ctx.lineWidth = (.6 + p.z * 1.1) * dpr; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - L * .12, Y - L); ctx.stroke(); }
    for (const p of pool.leaf) { if (p.r > W_.leaf * k) continue;
      p.y += (.03 + p.z * .07) * dt; p.x += (Math.sin(time * .9 + p.a * 4) * .02 + .01) * dt; p.a += dt * (.8 + p.z * 1.6); if (p.y > 1.06) { p.y = -.06; p.x = Math.random(); } if (p.x > 1.06) p.x = -.06;
      const X = (p.x + px * p.z * .03) * W, Y = p.y * H, S = (5 + p.z * 11) * dpr;
      ctx.save(); ctx.translate(X, Y); ctx.rotate(p.a); ctx.scale(1, .52 + .48 * Math.abs(Math.sin(p.a * 1.3))); ctx.fillStyle = LEAF[Math.floor(p.r * 4) % 4]; ctx.globalAlpha = .55 + p.z * .4;
      ctx.beginPath(); ctx.ellipse(0, 0, S, S * .55, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  return { resize, step, setPhase };
}
