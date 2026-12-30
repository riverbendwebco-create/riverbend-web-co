// InteractiveHatWall: hats on slim shelves over gray panels, an LED spot above each. Same commands as RackStage.
// Every angle shown is a real photo; angles nobody photographed are simply not offered.
import * as T from './three.min.js';
import { Spring } from './physics.js';
import { onSurface, env } from './room.js';
import { HATS } from './assets.js';

const BASE = new URL('../', import.meta.url), FOV = 24, STEP = .54, ROW = .47, SIZE = .315;
const ease = t => t * t * (3 - 2 * t);

// a hat front bulges out and the brim reaches toward you; the photo is laid over that shape
export function hatShape() {
  const g = new T.PlaneGeometry(1, 1, 28, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = (x / .56) ** 2 + ((y + .1) / .78) ** 2, b = ease(Math.max(0, Math.min(1, (-.12 - y) / .34)));
    p.setZ(i, .34 * Math.sqrt(Math.max(0, 1 - r)) + b * .16 * Math.sqrt(Math.max(0, 1 - (x / .56) ** 2)));
  }
  g.computeVertexNormals(); return g;
}

// an LED's light on its way down: narrow and bright at the lamp, wide and soft at the hat
const BEAM = .43;
function beam(a, spread) {
  const W = 256, H = 256, q = document.createElement('canvas'); q.width = W; q.height = H; const g = q.getContext('2d'), d = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / H, half = .055 + .4 * Math.pow(v, .8), u = Math.abs(x / W - .5) / half, e = Math.max(0, 1 - u * u), k = (y * W + x) * 4;
    d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = 255 * a * e * Math.sqrt(e) * (Math.exp(-v / spread) * .55 + .45 * (1 - v)) * Math.min(1, (1 - v) * 5);
  }
  g.putImageData(d, 0, 0); const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(.52, BEAM), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: 2 }));
}

// the soft shade a hat leaves on the panel right behind it
function soft() {
  const q = document.createElement('canvas'); q.width = q.height = 128; const g = q.getContext('2d'), r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(20,22,26,.6)'); r.addColorStop(.55, 'rgba(20,22,26,.42)'); r.addColorStop(1, 'rgba(20,22,26,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new T.Mesh(new T.PlaneGeometry(.47, .29), new T.MeshBasicMaterial({ map: new T.CanvasTexture(q), transparent: true, depthWrite: false }));
}

export class HatWallStage {
  constructor(host, on) {
    this.host = host; this.on = on; this.items = []; this.hats = new Map();
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.autoClear = false;
    this.top = this.dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(this.dpr); this.el = r.domElement; host.prepend(this.el);
    this.scene = new T.Scene(); this.scene.background = new T.Color('#c9cdd4'); this.cam = new T.PerspectiveCamera(FOV, 1, .1, 30);
    this.wall = new T.Group(); this.scene.add(this.wall); this.shape = hatShape(); this.tex = new Map(); this.loader = new T.TextureLoader();
    this.x = new Spring(0, 120, 21); this.open = new Spring(0, 85, 18); this.vh = new Spring(1.3, 85, 18); this.cy = new Spring(0, 85, 18); this.room = new Spring(0, 85, 18); this.sink = new Spring(0, 85, 18);
    this.step = STEP; this.cols = this.rows = 1; this.focus = 0; this.view = 0; this.zoom = 1; this.pan = { x: 0, y: 0 }; this.turn = new Spring(0, 60, 13); this.tip = new Spring(0, 60, 13); this.spin = 0; this.shown = -1;
    this.visible = true; this.slow = 0; onSurface(() => this.wake()); this.scene.environment = env(r); this.scene.environmentIntensity = .4; this.lights(); this.soft(); this.input();
    new ResizeObserver(() => this.resize()).observe(host);
    this.io = new IntersectionObserver(e => { this.visible = e.at(-1).isIntersecting; if (this.visible) this.wake(); }).observe(host);
    document.addEventListener('visibilitychange', () => this.wake());
    this.el.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; this.gone = setTimeout(() => on.lost(), 1500); });
    this.el.addEventListener('webglcontextrestored', () => { clearTimeout(this.gone); this.dead = false; this.key.shadow.map = null; this.running = false; this.resize(); this.wake(); });
    this.resize(true);
  }

  // ---- the wall: light gray panels, with one slim dark shelf along each row
  build() {
    for (const c of [...this.wall.children]) { this.wall.remove(c); if (c.geometry && !this.keep?.includes(c.geometry)) c.geometry.dispose(); }
    const cols = Math.ceil(this.items.length / this.rows), L = Math.max(0, cols - 1) * this.step + 8, mid = (cols - 1) * this.step / 2, H = this.rows * ROW + 3;
    if (!this.panel) {
      this.panel = ['#a3a7ae', '#9ea2a9', '#a8acb3'].map(color => new T.MeshStandardMaterial({ color, roughness: .85, envMapIntensity: .3 }));
      this.shelf = new T.MeshStandardMaterial({ color: '#3a3d43', roughness: .55, metalness: .25 }); this.gap = new T.MeshStandardMaterial({ color: '#8d929b', roughness: 1 });
    }
    const add = (g, m, x, y, z, cast) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = !!cast; this.wall.add(o); return o; };
    add(new T.PlaneGeometry(L, H), this.gap, mid, 0, -.03);
    const slat = new T.BoxGeometry(L, .1525, .03), P = ROW / 3;
    for (let y = -Math.ceil(H / 2 / P) * P, i = 0; y < H / 2; y += P, i++) add(slat, this.panel[(i * 7) % 3], mid, y, -.015);
    // one slim shelf along each row, level with the bottoms of the hats, and an LED spot above every hat
    const [puck, lens, back, front, shade] = this.led ||= [new T.CylinderGeometry(.034, .04, .02, 28), new T.CylinderGeometry(.031, .031, .004, 28), beam(.8, .2), beam(.42, .3), soft()]; this.keep = [puck, lens, back.geometry, front.geometry, shade.geometry];
    this.lens ||= new T.MeshBasicMaterial({ color: '#ffffff' });
    this.shelves = [];
    for (let r = -1; r < this.rows; r++) { const y = (this.rows - 1) * ROW / 2 - r * ROW - .176; this.shelves.push({ y, all: [[add(new T.BoxGeometry(L, .016, .032), this.shelf, mid, 0, .016), -.008]] }); }
    this.items.forEach((_, i) => {
      const [x, y] = this.spot(i); const over = this.shelves[Math.round(((this.rows - 1) * ROW / 2 - y) / ROW)].all; over.push([add(puck, this.shelf, x, 0, .045), -.026], [add(lens, this.lens, x, 0, .045), -.038]); const s = new T.Mesh(shade.geometry, shade.material); s.position.set(x + .02, y - .03, .006); this.wall.add(s);
      for (const [b, z, up] of [[back, .03, .012], [front, .06, -.004]]) { const m = new T.Mesh(b.geometry, b.material); m.position.set(x, 0, z); over.push([m, up - .04 - BEAM / 2]); m.renderOrder = z > .05 ? 5 : 0; this.wall.add(m); }
    });
  }
  lights() {
    this.scene.add(new T.HemisphereLight('#ffffff', '#cdc8c2', 1.6));
    const k = this.key = new T.DirectionalLight('#fffaf3', 1.2); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); const c = k.shadow.camera; c.left = -2.6; c.right = 2.6; c.top = 1.3; c.bottom = -1.3; c.near = .2; c.far = 5; k.shadow.bias = -.0005; k.shadow.normalBias = .02; k.shadow.radius = 8; k.shadow.intensity = .8;
    this.scene.add(k, k.target); const f = new T.DirectionalLight('#ffffff', .75); f.position.set(-.4, .1, 4); this.scene.add(f);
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
  // hats read across the rows, one wall-width at a time, so the first ones are always the first seen
  spot(i) {
    const page = this.cols * this.rows, g = Math.floor(i / page), k = i - g * page, n = Math.min(this.cols, Math.ceil((this.items.length - g * page) / this.rows)), c = g * this.cols + k % n, r = Math.floor(k / n);
    return [c * this.step, (this.rows - 1) * ROW / 2 - r * ROW];
  }

  // ---- hats
  setItems(list, i = 0) {
    for (const h of [...this.hats.values()]) this.drop(h);
    this.items = list; this.focus = Math.min(i, list.length - 1); this.shown = -1; this.layout(true); this.wake();
  }
  layout(snap) {
    if (!(this.w > 0 && this.h > 0)) return;
    const hv = this.h - Math.min(this.h * .7, this.inspecting ? 0 : this.on.pad()), a = this.w / hv, rows = hv < 300 ? 1 : a < .95 ? Math.min(4, Math.max(2, Math.round(2.1 * STEP / a / ROW))) : hv > 780 ? 3 : 2; 
    // whole hats only: the columns spread to fill the wall, so none is cut off at its edge
    const wide = Math.max(rows * ROW + .17, this.w < 700 ? STEP * 2.02 / a : 0) * a, n = Math.max(1, Math.floor(wide / STEP + .06)), step = n >= Math.ceil(this.items.length / rows) ? Math.min(.64, wide / (n + .14)) : wide / (n + .14);
    if (rows !== this.rows || snap || n !== this.cols || Math.abs(step - this.step) > .002) { this.rows = rows; this.cols = n; this.step = step; for (const h of [...this.hats.values()]) this.drop(h); this.build(); } this.frame(snap); if (snap) this.x.set(this.snap(this.spot(this.focus)[0])); }
  clamp(x) { const w = Math.max(0, Math.ceil(this.items.length / this.rows) - 1) * this.step, half = this.wide() / 2 - this.step * .57; return w <= half * 2 ? w / 2 : Math.max(half, Math.min(w - half, x)); }
  snap(x) { const half = this.wide() / 2 - this.step * .57; return this.clamp(half + Math.round((this.clamp(x) - half) / this.step) * this.step); }
  wide() { return this.fit * this.w / this.h; }
  texture(name, big) {
    const key = name + (big ? '' : '-s'); let t = this.tex.get(key); if (t) return t; t = { map: null };
    t.ready = this.loader.loadAsync(new URL(`${HATS}${key}.webp`, BASE).href).then(m => { m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; if (big) this.r.initTexture(m); return t.map = m; }); this.tex.set(key, t); return t;
  }
  // the full-size photo, fetched before the hat opens so it never opens on the small, soft one
  sharp(p, v = 0, c = this.on.color(p)) { const n = c.views[v][1], t = this.texture(n, true); return t.map ? null : t.ready.catch(() => { this.tex.delete(n); }); }
  stock() {
    const c = this.x.x / this.step, n = this.wide() / this.step / 2 + 2; let made = false;
    for (const h of [...this.hats.values()]) if (Math.abs(h.x / this.step - c) > n + 2) this.drop(h);
    for (let i = 0; i < this.items.length; i++) {
      if (this.hats.has(i)) continue; const p = this.items[i], [x, y] = this.spot(i); if (Math.abs(x / this.step - c) > n) continue;
      const mat = new T.MeshLambertMaterial({ transparent: true, alphaTest: .04, side: T.DoubleSide }), m = new T.Mesh(this.shape, mat); m.castShadow = false; m.receiveShadow = false; m.visible = false; m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: 3201, alphaTest: .5 });
      const h = { i, p, m, mat, x, y, lift: new Spring(0, 130, 20), glow: new Spring(1, 90, 18), open: new Spring(0, 85, 18), color: this.on.color(p) }; m.userData.hat = h; this.hats.set(i, h); this.scene.add(m); const up = this.inspecting && i === this.focus; this.wear(h, up ? this.view : 0, up); made = true;
    }
    return made;
  }
  again() { const h = this.current; if (h) { h.bad = 0; this.wear(h, this.view, this.inspecting); } this.wake(); }
  drop(h) { this.scene.remove(h.m); h.mat.dispose(); h.gone = true; this.hats.delete(h.i); }
  wear(h, v, big) {
    const [label, name, ratio, size] = h.color.views[v] || h.color.views[0], want = name + big; h.want = want;
    return this.texture(name, big).ready.then(map => {
      if (h.gone || h.want !== want) return; const first = !h.mat.map; h.mat.map = map; h.m.customDepthMaterial.map = map; if (first) h.mat.needsUpdate = h.m.customDepthMaterial.needsUpdate = true;
      const worn = /^Worn/.test(label), s = SIZE * (worn ? 1.1 : size); h.ratio = ratio; h.sx = s; h.sy = s / ratio; h.sz = worn ? .05 : SIZE * .8; h.m.visible = true; this.wake(); if (big) this.finer(h, name, want);
    }).catch(() => { this.tex.delete(name + (big ? '' : '-s')); if (h.gone || h.want !== want) return; h.want = null; if ((h.bad = (h.bad || 0) + 1) < 3) setTimeout(() => !h.gone && this.wear(h, v, big), 700 * h.bad); else this.on.miss(h.p); });
  }

  // the double-size photo for zooming in, one at a time so a phone's memory stays free
  finer(h, name, want) {
    const f = this.fine; if (f?.name === name) { f.ready.then(() => this.dress(h, want, f)); return; } if (navigator.connection?.saveData && this.zoom === 1) return;
    const n = this.fine = { name }; n.ready = new Promise(r => setTimeout(r, this.zoom > 1 ? 0 : 900)).then(async () => {
      if (this.fine !== n) return; const m = await this.loader.loadAsync(new URL(`${HATS}${name}-x.webp`, BASE).href); if (this.fine !== n || this.dead) { m.dispose(); return; }
      await m.image.decode?.(); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; this.r.initTexture(m); n.map = m; f?.map?.dispose();
    }).catch(() => { if (this.fine === n) this.fine = null; }); n.ready.then(() => this.dress(h, want, n));
  }
  dress(h, want, f) { if (!f.map || h.gone || h.want !== want || this.fine !== f) return; h.mat.map = f.map; h.m.customDepthMaterial.map = f.map; this.wake(); }
  // how far in a photo still has detail to show on this screen
  get deep() { const h = this.current; return h?.px ? Math.max(1.6, Math.min(3, 2230 * 1.35 / (h.px * Math.min(this.top, 1.5)))) : 3; }

  // ---- commands
  get index() { return this.focus; }
  get current() { return this.hats.get(this.focus); }
  get face() { return this.view; }
  jump(i) { this.focus = i; this.x.set(this.snap(this.spot(i)[0])); this.wake(); }
  go(i) { if (this.inspecting) return; i = Math.max(0, Math.min(this.items.length - 1, i)); this.point(i); const x = this.spot(i)[0], half = this.wide() / 2 - this.step * .4; if (Math.abs(x - this.x.t) > half) this.x.t = this.snap(this.x.t + (x - this.x.t) - Math.sign(x - this.x.t) * (half - this.step * .1)); this.wake(); }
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
  setZoom(z) { this.zoom = Math.max(1, Math.min(this.deep, z)); if (this.zoom > 1 && !this.fine && this.inspecting && this.current) { const h = this.current; this.wear(h, this.view, true); } if (this.zoom === 1) this.pan = { x: 0, y: 0 }; this.el.style.touchAction = this.zoom > 1 ? 'none' : 'pan-y'; this.frame(); this.wake(); this.on.zoom(this.zoom, this.deep); }

  resize(snap) { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; const b = this.host.getBoundingClientRect(); this.visible = b.bottom > 0 && b.top < innerHeight; this.w = w; this.h = h; this.r.setSize(w, h); this.cam.aspect = w / h; const k = this.dpr / 3; this.rt.setSize(Math.max(8, w * k | 0), Math.max(8, h * k | 0)); if (this.items.length) this.layout(snap); this.wake(); }
  frame(snap) {
    if (!this.w || !this.items.length) return; const pad = Math.min(this.h * .7, this.on.pad()), hv = this.h - pad;
    if (!this.inspecting) this.fit = Math.max(this.rows * ROW + .17, this.w < 700 ? STEP * 2.02 * hv / this.w : 0) * this.h / hv;
    this.vh.t = this.fit; this.cy.t = .035 - (this.inspecting ? this.base : (this.base = pad / 2 / this.h * this.fit)); this.room.t = this.inspecting ? this.on.side() : 0; this.sink.t = this.inspecting ? pad / this.h : 0;
    // the brims reach out toward you, so each shelf is set by eye level: its edge always meets the bottom of its hats and never crosses them
    if (!this.inspecting) { const eye = this.cy.t + .1, d = this.fit / 2 / Math.tan(FOV * Math.PI / 360); for (const { y, all } of this.shelves || []) for (const [m, o] of all) m.position.y = eye + (y - eye) * (d - .032) / (d - .175) + .009 + o; }
    if (snap || this.still) for (const q of [this.vh, this.cy, this.room, this.sink]) q.set(q.t);
    if (!this.inspecting && this.rows) this.x.t = this.snap(this.x.t);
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
      if (!pts.delete(e.pointerId) || pts.size) return; pinch = null; el.style.cursor = 'grab'; this.x.k = 120; this.x.c = 21;
      if (this.inspecting) { if (e.pointerType !== 'mouse' && this.zoom === 1) { const n = this.current?.color.views.length || 1, far = e.clientX - sx; if (Math.abs(far) > 70 && n > 1) { const v = this.view + (far < 0 ? 1 : -1); if (v >= 0 && v < n) this.setFace(v); } this.turn.t = 0; } }
      else if (moved) {
        const a = hist[0], b = hist[hist.length - 1], dt = (e.timeStamp - a[0]) / 1000, v = e.timeStamp - b[0] < 80 && dt > 0 ? -(b[1] - a[1]) / dt * unit() : 0;
        this.x.v = Math.max(-6, Math.min(6, v)); this.x.t = this.snap(this.x.x + this.x.v * .22); const half = this.wide() / 2 - this.step * .4, fx = this.spot(this.focus)[0];
        if (Math.abs(fx - this.x.t) > half) this.point(this.items.reduce((b, _, i) => Math.abs(this.spot(i)[0] - this.x.t) < Math.abs(this.spot(b)[0] - this.x.t) - .01 ? i : b, 0));
      } else if (e.type === 'pointerup') { const h = this.pick(e); if (h) { this.point(h.i); this.on.tap(); this.on.change(h.i); this.shown = h.i; this.on.want(); } }
      this.wake();
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => {
      if (this.inspecting) { e.preventDefault(); this.setZoom(this.zoom * Math.exp(-e.deltaY * .0022)); return; }
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); this.x.t = this.clamp(this.x.t + e.deltaX * unit()); clearTimeout(this.idle); this.idle = setTimeout(() => { this.x.t = this.snap(this.x.t); this.wake(); }, 160); this.wake();
    }, { passive: false });
  }
  pick(e) {
    const b = this.el.getBoundingClientRect(), y = this.cy.x - ((e.clientY - b.top) / b.height - .5) * this.vh.x * .97, x = this.x.x + ((e.clientX - b.left) / b.width - .5) * this.vh.x * this.w / this.h * .97;
    for (const h of this.hats.values()) if (Math.abs(x - h.x) < this.step * .47 && Math.abs(y - h.y) < ROW * .46) return h;
  }

  // ---- time
  wake() { if (this.running || this.dead) return; this.running = true; this.last = 0; requestAnimationFrame(t => this.loop(t)); }
  loop(t) {
    if (!this.visible || document.hidden || this.dead || !this.items.length) { this.running = false; return; }
    if (this.crisp) { this.crisp = false; this.r.setPixelRatio(this.dpr); }
    const gap = this.last ? t - this.last : 16; this.last = t; const on = this.advance(Math.min(.12, gap / 1000));
    if (gap > 26) this.slow++; else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 40 && this.dpr > 1) { this.slow = 0; this.dpr = Math.max(1, this.dpr - .5); this.r.setPixelRatio(this.dpr); this.resize(); }
    this.draw(); if (!this.seen && this.current?.m.visible) { this.seen = 1; this.on.first?.(); } if (on) requestAnimationFrame(x => this.loop(x)); else { this.running = false; if (this.dpr < this.top) { this.crisp = true; this.r.setPixelRatio(this.top); this.draw(); } this.on.rest(); }
  }
  advance(dt) {
    let on = this.stock(); const n = Math.max(1, Math.ceil(dt / .009)), s = dt / n; this.open.t = this.inspecting ? 1 : 0;
    if (this.turning) { const u = this.turning; u.t += dt / .46; on = true; if (u.t >= .5 && !u.done) { u.done = true; const h = this.current; if (h) this.wear(h, u.v, true); } this.spin = u.t < .5 ? ease(u.t * 2) * Math.PI / 2 * -u.d : (1 - ease(Math.min(1, u.t * 2 - 1))) * Math.PI / 2 * u.d; if (u.t >= 1) { this.turning = null; this.spin = 0; } }
    for (let k = 0; k < n; k++) {
      for (const q of [this.x, this.open, this.vh, this.cy, this.room, this.sink, this.turn, this.tip]) on = q.step(s) || on;
      for (const h of this.hats.values()) { const me = h.i === this.focus; h.lift.t = me && !this.inspecting ? 1 : 0; h.open.t = me && this.inspecting ? 1 : 0; h.glow.t = me ? 1 : this.inspecting ? .5 : .9; for (const q of [h.lift, h.open, h.glow]) on = q.step(s) || on; }
    }
    const vis = this.vh.x, a = this.w / this.h, wide = vis * a * (1 - this.room.x), tall = vis * (1 - this.sink.x), far = vis / 2 / Math.tan(FOV * Math.PI / 360), near = (far - .8) / far;     // an open hat floats closer, so it is drawn that much smaller
    for (const h of this.hats.values()) {
      if (!h.ratio) continue; const o = h.open.x, me = h.i === this.focus;
      const big = o > .001 ? 1 + o * (Math.min(tall * .74 / h.sy, wide * .8 / h.sx) * near * this.zoom - 1) : 1;
      if (me) h.px = Math.min(tall * .74 / h.sy, wide * .8 / h.sx) * h.sx / vis * this.h;
      h.m.scale.set(h.sx * big, h.sy * big, h.sz * big);
      const tx = this.x.x - vis * a * this.room.x / 2 * near + this.pan.x, ty = this.cy.x + vis * this.sink.x / 2 * near + this.pan.y;
      h.m.position.set(h.x + (tx - h.x) * o, (h.y - .176 + h.sy / 2) * (1 - o) + ty * o, .035 + h.lift.x * .03 + o * .75);
      h.m.rotation.set(-.05 * (1 - o) + (me ? this.tip.x * o : 0), me ? (this.turn.x + this.spin) * o : 0, 0); h.mat.color.setRGB(h.glow.x, h.glow.x * 1.04, h.glow.x * 1.085);
    }
    if (this.focus !== this.shown) { this.shown = this.focus; this.on.change(this.focus); }
    this.key.position.set(this.x.x + .5, 2.2, 1.9); this.key.target.position.set(this.x.x, -.1, 0);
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
