// InteractiveClothingRack: owns the 3D view. Knows nothing about prices or the bag.
import * as T from './three.min.js';
import { RackPhysics, Spring, place } from './physics.js';
import { buildRoom } from './room.js';
import { Garment, readShape } from './garment.js';

const BASE = new URL('../', import.meta.url);
const FLOOR = -1.52, FOV = 26;

export class RackStage {
  constructor(host, on) {
    this.host = host; this.on = on; this.items = []; this.garments = new Map(); this.shapes = {};
    const phone = matchMedia('(pointer:coarse)').matches;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NoToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(this.dpr);
    this.el = r.domElement; host.prepend(this.el);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(FOV, 1, .1, 30);
    this.lights = buildRoom(this.scene, r, FLOOR);
    if (phone) this.lights.key.shadow.mapSize.set(1024, 1024);
    this.tex = new Map(); this.loader = new T.TextureLoader();
    this.phys = new RackPhysics(1, 0);
    this.open = new Spring(0, 60, 15); this.cx = new Spring(0, 55, 15); this.cy = new Spring(0, 55, 15); this.vh = new Spring(2, 55, 15);
    this.inspecting = false; this.zoom = 1; this.pan = { x: 0, y: 0 }; this.shown = -1;
    this.visible = true; this.awake = 0; this.slow = 0; this.frames = [];
    this.input();
    new ResizeObserver(() => this.resize()).observe(host);
    new IntersectionObserver(e => { this.visible = e[0].isIntersecting; if (this.visible) this.wake(); }).observe(host);
    document.addEventListener('visibilitychange', () => this.wake());
    this.el.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; on.lost(); });
    this.resize(true);
  }

  // ---- what hangs on the rack. Only hangers near the middle exist; the rest wait.
  setItems(list, i = 0) {
    for (const g of this.garments.values()) this.drop(g);
    this.items = list; this.phys.count = list.length; this.phys.pos.set(Math.min(i, list.length - 1)); this.shown = -1;
    for (const k of new Set(list.slice(Math.max(0, i - 9), i + 10).map(p => p.kind))) this.shape(k);
    this.frame(true); this.wake();
  }
  shape(kind) {
    if (this.shapes[kind]) return this.shapes[kind].geo;
    const s = this.shapes[kind] = { geo: null };
    fetch(new URL(`shape-${kind}.bin`, BASE)).then(r => r.arrayBuffer()).then(b => { s.geo = readShape(b); this.wake(); }).catch(() => { delete this.shapes[kind]; });
    return null;
  }
  drop(g) { this.scene.remove(g.group); for (const s of 'fb') { g.want = null; g.mat[s].dispose(); } this.garments.delete(g.i); }
  stock() {
    const c = this.phys.pos.x, a = Math.max(0, Math.ceil(c - 8.6)), b = Math.min(this.items.length - 1, Math.floor(c + 8.6)); let made = false;
    for (const g of [...this.garments.values()]) if (Math.abs(g.i - c) > 11) this.drop(g);
    for (let i = a; i <= b; i++) {
      if (this.garments.has(i)) continue; const p = this.items[i], geo = this.shape(p.kind); if (!geo) continue;
      const g = new Garment(p, i, geo, true); g.color = this.on.color(p); this.garments.set(i, g); this.scene.add(g.group); this.dress(g); made = true;
    }
    return made;
  }

  // ---- pictures
  texture(name, big) {
    const key = name + (big ? '' : '-s');
    let t = this.tex.get(key);
    if (t) { this.tex.delete(key); this.tex.set(key, t); return t; }
    t = { ready: null, map: null };
    t.ready = this.loader.loadAsync(new URL(`g/${key}.webp`, BASE).href).then(m => {
      m.colorSpace = T.SRGBColorSpace; m.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy()); t.map = m; return m;
    });
    this.tex.set(key, t); return t;
  }
  dress(g) {
    const d = Math.abs(g.i - this.phys.pos.t), big = d < 1.6, want = g.color.n + (big ? 1 : 0);
    if (d > 8 || g.want === want) return;
    g.want = want;
    for (const s of 'fb') this.texture(g.color[s], big).ready.then(m => {
      if (g.want !== want) return;
      const mat = g.mat[s]; const first = !mat.map; mat.map = m; if (first) mat.needsUpdate = true;
      mat.userData.u.uCloth.value.set(g.color.hex);
      if (g.mat.f.map && g.mat.b.map) g.mesh.f.visible = g.mesh.b.visible = true;
      this.wake();
    }).catch(() => { g.want = null; });
  }
  trim() {                                   // free pictures we have not looked at lately
    const used = new Set(); for (const g of this.garments.values()) for (const s of 'fb') if (g.mat[s].map) used.add(g.mat[s].map);
    for (const [k, t] of this.tex) { if (this.tex.size <= 70) break; if (t.map && !used.has(t.map)) { t.map.dispose(); this.tex.delete(k); } }
  }

  // ---- commands
  jump(i) { this.phys.pos.set(i); this.frame(true); this.wake(); }
  go(i) { if (!this.inspecting) { this.phys.go(i); this.wake(); } }
  get index() { return this.phys.index; }
  get current() { return this.garments.get(this.index); }
  setColor(c) { const g = this.current; if (!g) return; g.color = c; this.dress(g); this.wake(); }
  setFace(s) { const g = this.current; if (!g) return; const want = s === 'b' ? Math.PI : 0; g.flip.t = want; if (this.zoom > 1) { this.aim(); this.frame(); } this.on.face(s); this.wake(); }
  get face() { const g = this.current; return g && Math.cos(g.flip.t) < 0 ? 'b' : 'f'; }
  inspect(on) {
    if (on === this.inspecting) return;
    this.inspecting = on; this.setZoom(1);
    const g = this.current; if (g) g.flip.t = on ? Math.cos(g.flip.t) > 0 ? 0 : Math.PI : g.face;
    this.el.style.touchAction = 'pan-y'; this.frame(); this.wake();
  }
  aim() { this.pan = this.face === 'b' ? { x: 0, y: .24 } : { x: .13, y: .24 }; }      // toward the print
  setZoom(z) { const was = this.zoom; this.zoom = Math.max(1, Math.min(3, z)); if (was === 1 && this.zoom > 1) this.aim(); if (this.zoom === 1) this.pan = { x: 0, y: 0 }; this.el.style.touchAction = this.zoom > 1 ? 'none' : 'pan-y'; this.frame(); this.wake(); this.on.zoom(this.zoom); }

  // ---- camera
  resize(snap) {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.r.setSize(w, h); this.cam.aspect = w / h; this.w = w; this.h = h; this.frame(snap); this.wake();
  }
  frame(snap) {
    const a = this.w / this.h; let vh, x = 0, y;
    if (this.inspecting) {
      const side = this.w > 860, room = side ? .6 : 1;
      vh = Math.max(1.3, 1.08 / (a * room)) / this.zoom * 1.0; y = -.66;
      if (side) x = vh * a * .2;
      x += this.pan.x; y += this.pan.y;
    } else { vh = Math.max(1.86, 1.22 / a); y = .27 - vh / 2; if (a < 1) y = .2 - vh / 2; }
    this.vh.t = vh; this.cx.t = x; this.cy.t = y;
    if (snap || this.still) { this.vh.set(vh); this.cx.set(x); this.cy.set(y); }
  }

  // ---- hands
  input() {
    const el = this.el, pts = new Map(); let sx, sy, moved, hist, pinch, axis;
    const per = () => this.w / (this.vh.x * this.cam.aspect) * .42;     // pixels per hanger
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      pts.set(e.pointerId, e); el.setPointerCapture(e.pointerId);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: this.zoom }; moved = true; if (!this.inspecting) this.on.want(); return; }
      sx = e.clientX; sy = e.clientY; moved = false; hist = [[e.timeStamp, e.clientX]];
      if (!this.inspecting) this.phys.grab();
      this.wake();
    });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse') { const g = this.pick(e); el.style.cursor = this.inspecting ? 'grab' : g ? 'pointer' : 'grab'; } return; }
      const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY; pts.set(e.pointerId, e);
      if (pts.size === 2 && pinch && this.inspecting) { const [a, b] = [...pts.values()]; this.setZoom(pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d); return; }
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true;
      if (!moved) return;
      el.style.cursor = 'grabbing';
      if (this.inspecting) {
        if (this.zoom > 1) { const k = this.vh.x / this.h; this.pan.x = Math.max(-.45, Math.min(.45, this.pan.x - dx * k)); this.pan.y = Math.max(-.5, Math.min(.5, this.pan.y + dy * k)); this.frame(); }
        else if (this.current) { this.current.flip.t += dx * .009; this.current.flip.x += dx * .009; }
      } else { this.phys.drag(-dx / per()); hist.push([e.timeStamp, e.clientX]); if (hist.length > 6) hist.shift(); this.on.slide(Math.abs(dx)); }
      this.wake();
    });
    const up = e => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size) return;
      pinch = null; el.style.cursor = 'grab';
      if (this.inspecting) {
        if (this.zoom === 1 && this.current) { const g = this.current, n = Math.round(g.flip.t / Math.PI); g.flip.t = n * Math.PI; this.on.face(n % 2 ? 'b' : 'f'); }
      } else {
        const a = hist[0], b = hist[hist.length - 1], dt = (e.timeStamp - a[0]) / 1000;
        this.phys.release(moved && e.timeStamp - b[0] < 80 && dt > 0 ? -(b[1] - a[1]) / dt / per() : 0);
        if (!moved && e.type === 'pointerup') { const g = this.pick(e); if (g) { if (g.i === this.index) this.on.want(); else { this.phys.go(g.i); this.on.tap(); } } }
      }
      this.wake();
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    let wt;
    el.addEventListener('wheel', e => {
      if (this.inspecting) { e.preventDefault(); this.setZoom(this.zoom * Math.exp(-e.deltaY * .0022)); return; }
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;            // leave page scrolling alone
      e.preventDefault(); if (!this.phys.dragging) this.phys.grab();
      this.phys.drag(e.deltaX / per() * .8); this.on.slide(Math.abs(e.deltaX)); this.wake();
      clearTimeout(wt); wt = setTimeout(() => { this.phys.release(0); this.wake(); }, 90);
    }, { passive: false });
  }
  pick(e) {
    const b = this.el.getBoundingClientRect(), v = new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    const ray = new T.Raycaster(); ray.setFromCamera(v, this.cam);
    const m = []; for (const g of this.garments.values()) if (g.group.visible) m.push(g.mesh.f, g.mesh.b);
    const hit = ray.intersectObjects(m, false)[0]; return hit && hit.object.userData.garment;
  }

  // ---- time. Nothing is drawn while nothing moves.
  wake() { if (this.running || this.dead) return; this.running = true; this.last = 0; requestAnimationFrame(t => this.loop(t)); }
  loop(t) {
    if (!this.visible || document.hidden || this.dead) { this.running = false; return; }
    const gap = this.last ? t - this.last : 16; this.last = t;
    const on = this.advance(Math.min(.05, gap / 1000)); this.pace(gap);
    this.draw();                             // last: changing quality clears the picture
    if (on) { requestAnimationFrame(x => this.loop(x)); } else { this.running = false; this.trim(); this.on.rest(); }
  }
  advance(dt) {
    let on = this.stock(); const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n;
    for (let k = 0; k < n; k++) {
      on = this.phys.step(h) || on;
      for (const s of [this.open, this.cx, this.cy, this.vh]) on = s.step(h) || on;
      this.open.t = this.inspecting ? 1 : 0;
      for (const g of this.garments.values()) {
        const d = g.i - this.phys.pos.x, pl = place(d, this.open.x), me = this.inspecting && g.i === this.index;
        g.tilt.t = me ? 0 : pl.near * .13; g.lift.t = me ? 1 : 0; g.dim.t = me ? .74 : this.inspecting ? .3 : .92;
        on = g.step(h, pl, this.still) || on;
        g.group.visible = Math.abs(d) < 8.6;
      }
    }
    const i = this.index;
    if (i !== this.shown) { this.shown = i; for (const g of this.garments.values()) this.dress(g); this.on.change(i); }
    this.lights.wash.intensity = 14 - this.open.x * 10; for (const m of this.lights.mats) m.userData.c ||= m.color.clone(), m.color.copy(m.userData.c).multiplyScalar(1 - .5 * this.open.x);
    return on;
  }
  destroy() { this.dead = true; for (const g of [...this.garments.values()]) this.drop(g); for (const t of this.tex.values()) t.map?.dispose(); this.r.dispose(); this.el.remove(); }
  draw() {
    const d = this.vh.x / 2 / Math.tan(FOV * Math.PI / 360);
    this.cam.position.set(this.cx.x, this.cy.x + (this.inspecting ? 0 : .16), d + this.open.x * .75);
    this.cam.lookAt(this.cx.x, this.cy.x, this.open.x * .75); this.cam.updateProjectionMatrix();
    this.r.render(this.scene, this.cam);
  }
  pace(ms) {                                 // soften the picture before letting it stutter
    this.frames.push(ms); if (this.frames.length > 240) this.frames.shift();
    if (ms > 26) this.slow++; else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 40) {
      this.slow = 0;
      if (this.dpr > 1.25) { this.dpr = 1.25; this.r.setPixelRatio(this.dpr); }
      else if (this.dpr > 1) { this.dpr = 1; this.r.setPixelRatio(1); }
      else if (this.lights.key.shadow.mapSize.x > 512) { const s = this.lights.key.shadow; s.mapSize.set(512, 512); s.map?.dispose(); s.map = null; }
    }
  }
}
