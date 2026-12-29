// InteractiveHatWall: hats on steel brackets over walnut slats. Same commands as RackStage.
// Every angle shown is a real photo; angles nobody photographed are simply not offered.
import * as T from './three.min.js';
import { Spring } from './physics.js';
import { walnut } from './room.js';

const BASE = new URL('../', import.meta.url), FOV = 24, STEP = .56, ROW = .5, SIZE = .4;
const ease = t => t * t * (3 - 2 * t);

// a hat front bulges out and the brim reaches toward you; the photo is laid over that shape
function hatShape() {
  const g = new T.PlaneGeometry(1, 1, 28, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = (x / .56) ** 2 + ((y + .1) / .78) ** 2, b = ease(Math.max(0, Math.min(1, (-.12 - y) / .34)));
    p.setZ(i, .34 * Math.sqrt(Math.max(0, 1 - r)) + b * .16 * Math.sqrt(Math.max(0, 1 - (x / .56) ** 2)));
  }
  g.computeVertexNormals(); return g;
}

export class HatWallStage {
  constructor(host, on) {
    this.host = host; this.on = on; this.items = []; this.hats = new Map();
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.autoClear = false;
    this.dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(this.dpr); this.el = r.domElement; host.prepend(this.el);
    this.scene = new T.Scene(); this.scene.background = new T.Color('#0b0b0b'); this.cam = new T.PerspectiveCamera(FOV, 1, .1, 30);
    this.wall = new T.Group(); this.scene.add(this.wall); this.shape = hatShape(); this.tex = new Map(); this.loader = new T.TextureLoader();
    this.x = new Spring(0, 60, 15); this.open = new Spring(0, 60, 15); this.vh = new Spring(1.3, 55, 15); this.cy = new Spring(0, 55, 15); this.cx = new Spring(0, 55, 15);
    this.focus = 0; this.view = 0; this.zoom = 1; this.pan = { x: 0, y: 0 }; this.turn = new Spring(0, 60, 13); this.tip = new Spring(0, 60, 13); this.spin = 0; this.shown = -1;
    this.visible = true; this.slow = 0; this.lights(); this.soft(); this.input();
    new ResizeObserver(() => this.resize()).observe(host);
    new IntersectionObserver(e => { this.visible = e[0].isIntersecting; if (this.visible) this.wake(); }).observe(host);
    document.addEventListener('visibilitychange', () => this.wake());
    this.el.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; on.lost(); });
    this.resize(true);
  }

  // ---- the wall
  build() {
    for (const c of [...this.wall.children]) { this.wall.remove(c); if (c.geometry && c.geometry !== this.plate) c.geometry.dispose(); }
    const cols = Math.ceil(this.items.length / this.rows), L = Math.max(0, cols - 1) * STEP + 8, mid = (cols - 1) * STEP / 2, H = this.rows * ROW + 1.5;
    if (!this.wood) {
      this.wood = [0, 1, 2].map(i => { const t = new T.CanvasTexture(walnut()); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.offset.set(i * .37, i * .29); return new T.MeshStandardMaterial({ map: t, color: ['#8d8078', '#7d716a', '#9a8c83'][i], roughness: .55, envMapIntensity: .3 }); });
      this.steel = new T.MeshStandardMaterial({ color: '#0c0c0d', roughness: .5, metalness: .2 });
      this.gap = new T.MeshStandardMaterial({ color: '#0d0b0a', roughness: 1 });
      this.plate = new T.BoxGeometry(.24, .01, .17); this.back = new T.BoxGeometry(.24, .07, .01); this.lip = new T.BoxGeometry(.24, .02, .006);
    }
    for (const m of this.wood) m.map.repeat.set(L / 1.6, .55);
    const add = (g, m, x, y, z, cast) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = !!cast; this.wall.add(o); return o; };
    add(new T.PlaneGeometry(L, H), this.gap, mid, 0, -.03);
    const slat = new T.BoxGeometry(L, .088, .03);
    for (let y = -H / 2, i = 0; y < H / 2; y += .1, i++) add(slat, this.wood[(i * 7) % 3], mid, y, -.015);
    this.pegs = this.items.map((_, i) => { const [x, y] = this.spot(i); add(this.back, this.steel, x, y - .2, .006); add(this.plate, this.steel, x, y - .172, .085, true); add(this.lip, this.steel, x, y - .167, .172, true); });
    // the light bar and its glow
    const top = this.rows * ROW / 2 + .13;
    add(new T.BoxGeometry(L, .05, .1), this.steel, mid, top, .05); const bar = new T.Mesh(new T.BoxGeometry(L, .008, .05), new T.MeshBasicMaterial({ color: '#ffe6bf' })); bar.position.set(mid, top - .028, .06); this.wall.add(bar);
    const g = document.createElement('canvas'); g.width = 8; g.height = 128; const c = g.getContext('2d'), q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,214,158,.55)'); q.addColorStop(.35, 'rgba(255,206,146,.16)'); q.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = q; c.fillRect(0, 0, 8, 128);
    const gl = new T.Mesh(new T.PlaneGeometry(L, .62), new T.MeshBasicMaterial({ map: new T.CanvasTexture(g), transparent: true, depthWrite: false })); gl.position.set(mid, top - .34, .003); this.wall.add(gl);
  }
  lights() {
    this.scene.add(new T.HemisphereLight('#ffffff', '#6a625a', 1.3));
    const k = this.key = new T.SpotLight('#fff6ea', 16, 0, .7, .9, 1.4); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.camera.near = .8; k.shadow.camera.far = 6; k.shadow.bias = -.0008; k.shadow.normalBias = .01; k.shadow.radius = 6;
    this.scene.add(k, k.target); const f = new T.DirectionalLight('#ffffff', .9); f.position.set(-.4, .1, 4); this.scene.add(f);
  }
  soft() {                                   // the wall goes out of focus behind an open hat
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: { t: { value: this.rt.texture }, r: { value: new T.Vector2() }, d: { value: 1 } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 r; uniform float d;
        void main(){ vec3 c = vec3(0.); float w = 0.;
          for (int i = 0; i < 40; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + .5) / 40.); c += texture2D(t, u + vec2(cos(a), sin(a)) * q * r).rgb; w += 1.; }
          gl_FragColor = vec4(c / w * d, 1.); #include <colorspace_fragment>
        }`.replace('#include', '\n#include').replace('fragment>', 'fragment>\n'),
    }));
    this.quad.frustumCulled = false; this.flat = new T.Scene(); this.flat.add(this.quad);
  }
  spot(i) { const c = Math.floor(i / this.rows), r = i % this.rows; return [c * STEP, (this.rows - 1) * ROW / 2 - r * ROW]; }

  // ---- hats
  setItems(list, i = 0) {
    for (const h of [...this.hats.values()]) this.drop(h);
    this.items = list; this.focus = Math.min(i, list.length - 1); this.shown = -1; this.layout(true); this.wake();
  }
  layout(snap) { const rows = this.h > 560 && this.w < 700 ? 3 : 2; if (rows !== this.rows || snap) { this.rows = rows; for (const h of [...this.hats.values()]) this.drop(h); this.build(); } this.frame(snap); if (snap) this.x.set(this.clamp(this.spot(this.focus)[0])); }
  clamp(x) { const w = Math.max(0, Math.ceil(this.items.length / this.rows) - 1) * STEP, half = this.wide() / 2 - STEP * .62; return w <= half * 2 ? w / 2 : Math.max(half, Math.min(w - half, x)); }
  wide() { return this.fit * this.w / this.h; }
  texture(name, big) {
    const key = name + (big ? '' : '-s'); let t = this.tex.get(key); if (t) return t; t = { map: null };
    t.ready = this.loader.loadAsync(new URL(`h/${key}.webp`, BASE).href).then(m => { m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; return t.map = m; }); this.tex.set(key, t); return t;
  }
  stock() {
    const c = this.x.x / STEP, n = this.wide() / STEP / 2 + 2; let made = false;
    for (const h of [...this.hats.values()]) if (Math.abs(Math.floor(h.i / this.rows) - c) > n + 2) this.drop(h);
    for (let k = Math.max(0, Math.floor(c - n)); k <= c + n; k++) for (let i = k * this.rows; i < Math.min(this.items.length, (k + 1) * this.rows); i++) {
      if (this.hats.has(i)) continue; const p = this.items[i], [x, y] = this.spot(i);
      const mat = new T.MeshLambertMaterial({ alphaTest: .5, alphaToCoverage: true, side: T.DoubleSide }), m = new T.Mesh(this.shape, mat); m.castShadow = true; m.receiveShadow = true; m.visible = false;
      const h = { i, p, m, mat, x, y, lift: new Spring(0, 90, 16), glow: new Spring(1, 70, 16), open: new Spring(0, 60, 15), color: this.on.color(p) }; m.userData.hat = h; this.hats.set(i, h); this.scene.add(m); this.wear(h, 0, false); made = true;
    }
    return made;
  }
  drop(h) { this.scene.remove(h.m); h.mat.dispose(); h.gone = true; this.hats.delete(h.i); }
  wear(h, v, big) {
    const [label, name, ratio] = h.color.views[v] || h.color.views[0], want = name + big; h.want = want;
    return this.texture(name, big).ready.then(map => {
      if (h.gone || h.want !== want) return; const first = !h.mat.map; h.mat.map = map; if (first) h.mat.needsUpdate = true;
      const worn = /^Worn/.test(label), s = worn ? SIZE * 1.15 : SIZE; h.ratio = ratio; h.sx = ratio >= 1 ? s : s * ratio; h.sy = h.sx / ratio; h.sz = worn ? .05 : SIZE * .8; h.m.visible = true; this.wake();
    }).catch(() => { });
  }

  // ---- commands
  get index() { return this.focus; }
  get current() { return this.hats.get(this.focus); }
  get face() { return this.view; }
  jump(i) { this.focus = i; this.x.set(this.clamp(this.spot(i)[0])); this.wake(); }
  go(i) { if (this.inspecting) return; i = Math.max(0, Math.min(this.items.length - 1, i)); this.point(i); const x = this.spot(i)[0], half = this.wide() / 2 - STEP * .6; if (Math.abs(x - this.x.t) > half) this.x.t = this.clamp(x); this.wake(); }
  point(i) { if (i === this.focus && this.shown === i) return; this.focus = i; this.wake(); }
  setColor(c) { const h = this.current; if (!h) return; h.color = c; if (!c.views[this.view]) this.view = 0; this.wear(h, this.view, this.inspecting); this.on.face(this.view); }
  setFace(v) {
    const h = this.current; if (!h || v === this.view) return; const d = v > this.view ? 1 : -1; this.view = v; this.on.face(v); this.setZoom(1);
    if (this.still) { this.wear(h, v, true); return; }
    this.texture(h.color.views[v][1], true).ready.then(() => { if (this.view !== v) return; this.turning = { t: 0, d, done: false, v }; this.wake(); });      // turn away, come back as the next photo
  }
  inspect(on) {
    if (on === !!this.inspecting) return; this.inspecting = on; this.setZoom(1); this.view = 0; this.turn.t = this.tip.t = 0; const h = this.current; if (h) this.wear(h, 0, on); this.frame(); this.wake();
  }
  setZoom(z) { this.zoom = Math.max(1, Math.min(3, z)); if (this.zoom === 1) this.pan = { x: 0, y: 0 }; this.el.style.touchAction = this.zoom > 1 ? 'none' : 'pan-y'; this.frame(); this.wake(); this.on.zoom(this.zoom); }

  resize(snap) { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setSize(w, h); this.cam.aspect = w / h; const k = this.dpr / 3; this.rt.setSize(Math.max(8, w * k | 0), Math.max(8, h * k | 0)); if (this.items.length) this.layout(snap); this.wake(); }
  frame(snap) {
    this.fit = Math.max(this.rows * ROW + .34, this.w < 700 ? STEP * 2.05 * this.h / this.w : 0);
    this.vh.t = this.fit; this.cy.t = .03; if (snap || this.still) { this.vh.set(this.vh.t); this.cy.set(.03); }
  }

  // ---- hands
  input() {
    const el = this.el, pts = new Map(); let sx, sy, moved, hist, pinch; el.style.touchAction = 'pan-y';
    const unit = () => this.vh.x / this.h;
    el.addEventListener('pointerdown', e => {
      if (e.button) return; pts.set(e.pointerId, e); el.setPointerCapture(e.pointerId);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: this.zoom }; moved = true; return; }
      sx = e.clientX; sy = e.clientY; moved = false; hist = [[e.timeStamp, e.clientX]]; this.x.t = this.inspecting ? this.x.t : this.x.x; this.wake();
    });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse' && !this.inspecting) { const h = this.pick(e); el.style.cursor = h ? 'pointer' : 'grab'; if (h) this.point(h.i); } else if (e.pointerType === 'mouse') { const b = el.getBoundingClientRect(); this.turn.t = ((e.clientX - b.left) / b.width - .3) * .5; this.tip.t = ((e.clientY - b.top) / b.height - .5) * .22; this.wake(); } return; }
      const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY; pts.set(e.pointerId, e);
      if (pts.size === 2 && pinch && this.inspecting) { const [a, b] = [...pts.values()]; this.setZoom(pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d); return; }
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true; if (!moved) return; el.style.cursor = 'grabbing';
      if (this.inspecting) {
        if (this.zoom > 1) { const k = unit() / 2.2; this.pan.x = Math.max(-.3, Math.min(.3, this.pan.x + dx * k)); this.pan.y = Math.max(-.25, Math.min(.25, this.pan.y - dy * k)); }
        else this.turn.t = Math.max(-.42, Math.min(.42, this.turn.t + dx * .004));
      } else { const u = unit(), c = this.clamp(this.x.t - dx * u); this.x.t = c + (this.x.t - dx * u - c) * .3; this.x.k = 420; this.x.c = 40; hist.push([e.timeStamp, e.clientX]); if (hist.length > 6) hist.shift(); this.on.slide(Math.abs(dx)); }
      this.wake();
    });
    const up = e => {
      if (!pts.delete(e.pointerId) || pts.size) return; pinch = null; el.style.cursor = 'grab'; this.x.k = 60; this.x.c = 15;
      if (this.inspecting) { if (e.pointerType !== 'mouse' && this.zoom === 1) { const n = this.current?.color.views.length || 1, far = e.clientX - sx; if (Math.abs(far) > 70 && n > 1) { const v = this.view + (far < 0 ? 1 : -1); if (v >= 0 && v < n) this.setFace(v); } this.turn.t = 0; } }
      else if (moved) {
        const a = hist[0], b = hist[hist.length - 1], dt = (e.timeStamp - a[0]) / 1000, v = e.timeStamp - b[0] < 80 && dt > 0 ? -(b[1] - a[1]) / dt * unit() : 0;
        this.x.v = Math.max(-6, Math.min(6, v)); this.x.t = this.clamp(this.x.x + this.x.v * .22); const half = this.wide() / 2 - STEP * .4, fx = this.spot(this.focus)[0];
        if (Math.abs(fx - this.x.t) > half) this.point(Math.min(this.items.length - 1, Math.round(this.x.t / STEP) * this.rows));
      } else if (e.type === 'pointerup') { const h = this.pick(e); if (h) { this.point(h.i); this.on.tap(); this.on.change(h.i); this.shown = h.i; this.on.want(); } }
      this.wake();
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => {
      if (this.inspecting) { e.preventDefault(); this.setZoom(this.zoom * Math.exp(-e.deltaY * .0022)); return; }
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); this.x.t = this.clamp(this.x.t + e.deltaX * unit()); this.wake();
    }, { passive: false });
  }
  pick(e) {
    const b = this.el.getBoundingClientRect(), y = this.cy.x - ((e.clientY - b.top) / b.height - .5) * this.vh.x * .97, x = this.x.x + ((e.clientX - b.left) / b.width - .5) * this.vh.x * this.w / this.h * .97;
    for (const h of this.hats.values()) if (Math.abs(x - h.x) < SIZE * .55 && Math.abs(y - h.y) < ROW * .44) return h;
  }

  // ---- time
  wake() { if (this.running || this.dead) return; this.running = true; this.last = 0; requestAnimationFrame(t => this.loop(t)); }
  loop(t) {
    if (!this.visible || document.hidden || this.dead || !this.items.length) { this.running = false; return; }
    const gap = this.last ? t - this.last : 16; this.last = t; const on = this.advance(Math.min(.05, gap / 1000));
    if (gap > 26) this.slow++; else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 40 && this.dpr > 1) { this.slow = 0; this.dpr = Math.max(1, this.dpr - .5); this.r.setPixelRatio(this.dpr); this.resize(); }
    this.draw(); if (on) requestAnimationFrame(x => this.loop(x)); else { this.running = false; this.on.rest(); }
  }
  advance(dt) {
    let on = this.stock(); const n = Math.max(1, Math.ceil(dt / .009)), s = dt / n; this.open.t = this.inspecting ? 1 : 0;
    if (this.turning) { const u = this.turning; u.t += dt / .52; on = true; if (u.t >= .5 && !u.done) { u.done = true; const h = this.current; if (h) this.wear(h, u.v, true); } this.spin = u.t < .5 ? ease(u.t * 2) * Math.PI / 2 * -u.d : (1 - ease(Math.min(1, u.t * 2 - 1))) * Math.PI / 2 * u.d; if (u.t >= 1) { this.turning = null; this.spin = 0; } }
    for (let k = 0; k < n; k++) {
      for (const q of [this.x, this.open, this.vh, this.cy, this.turn, this.tip]) on = q.step(s) || on;
      for (const h of this.hats.values()) { const me = h.i === this.focus; h.lift.t = me && !this.inspecting ? 1 : 0; h.open.t = me && this.inspecting ? 1 : 0; h.glow.t = me ? (this.inspecting ? .84 : 1.04) : this.inspecting ? .5 : .9; for (const q of [h.lift, h.open, h.glow]) on = q.step(s) || on; }
    }
    const phone = this.w <= 860, vis = this.vh.x, a = this.w / this.h;
    for (const h of this.hats.values()) {
      if (!h.ratio) continue; const o = h.open.x, me = h.i === this.focus;
      const big = o > .001 ? 1 + o * ((Math.min(vis * .62, vis * a * (phone ? .8 : .44)) / Math.max(h.sx, h.sy)) * .72 * this.zoom - 1) : 1;
      h.m.scale.set(h.sx * big, h.sy * big, h.sz * big);
      const tx = this.x.x - (phone ? 0 : vis * a * .15) + this.pan.x * 1, ty = .05 + this.pan.y;
      h.m.position.set(h.x + (tx - h.x) * o, (h.y - .165 + h.sy / 2) * (1 - o) + ty * o + h.lift.x * .012, .03 + h.lift.x * .11 + o * .75);
      h.m.rotation.set(-.05 * (1 - o) + (me ? this.tip.x * o : 0), me ? (this.turn.x + this.spin) * o : 0, 0); h.mat.color.setScalar(h.glow.x);
    }
    if (this.focus !== this.shown) { this.shown = this.focus; this.on.change(this.focus); }
    this.key.intensity = 16 - 4.5 * this.open.x; this.key.position.set(this.x.x + .35, 1.9, 2.1); this.key.target.position.set(this.x.x, -.15, 0);
    return on;
  }
  draw() {
    const d = this.vh.x / 2 / Math.tan(FOV * Math.PI / 360), o = Math.max(0, this.open.x), me = this.current;
    this.cam.position.set(this.x.x, this.cy.x + .1, d); this.cam.lookAt(this.x.x, this.cy.x, 0); this.cam.updateProjectionMatrix();
    if (o < .01 || !me) { this.r.setRenderTarget(null); this.r.clear(); this.r.render(this.scene, this.cam); return; }
    const vis = me.m.visible; me.m.visible = false; this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null);
    const u = this.quad.material.uniforms; u.r.value.set(.028 * o * this.h / this.w, .028 * o); u.d.value = 1 - .55 * o; this.r.clear(); this.r.render(this.flat, this.cam);
    const bg = this.scene.background; this.scene.background = null; this.wall.visible = false; for (const h of this.hats.values()) if (h !== me) { h.was = h.m.visible; h.m.visible = false; }
    me.m.visible = vis; this.r.clearDepth(); this.r.render(this.scene, this.cam);
    this.scene.background = bg; this.wall.visible = true; for (const h of this.hats.values()) if (h !== me) h.m.visible = h.was;
  }
}
