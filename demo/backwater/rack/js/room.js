// The showroom around the rack: dark timber wall, oak floor, a steel pipe rail fixed to
// the wall, and warm light from above. Surfaces are painted once by tools/backwater_textures.py.
import * as T from './three.min.js';
import { TEX } from './assets.js';

const BASE = new URL('../', import.meta.url), load = new T.TextureLoader(), made = new Map(), after = new Set();
export const onSurface = fn => after.add(fn);
export function surface(name, x = 1, y = 1) {
  const k = name + x + y; if (made.has(k)) return made.get(k);
  const t = load.load(new URL(`${TEX}${name}.webp`, BASE).href, () => { for (const f of after) f(); }); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; made.set(k, t); return t;
}

export function env(renderer) {
  const s = new T.Scene(), box = (c, i, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
  const room = new T.Mesh(new T.BoxGeometry(12, 8, 12), new T.MeshBasicMaterial({ color: '#1b1713', side: T.BackSide })); s.add(room);
  box('#ffdcae', 9, -2, 3.6, 2, 3, .1, .5); box('#ffdcae', 9, 2.5, 3.6, 2, 3, .1, .5); box('#ffc98a', 3.2, -5.6, 0, 3, .1, 4, 2); box('#c9d6e6', 1.6, 5.6, 0, 3, .1, 4, 1.5);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

// a pool of light painted on the wall, so it stays soft on every device
export function pool(w, h, c = '255,205,140', a = .5) {
  const q = document.createElement('canvas'); q.width = q.height = 128; const g = q.getContext('2d'), r = g.createRadialGradient(64, 34, 0, 64, 62, 62);
  r.addColorStop(0, `rgba(${c},${a})`); r.addColorStop(.4, `rgba(${c},${a * .52})`); r.addColorStop(.75, `rgba(${c},${a * .14})`); r.addColorStop(1, `rgba(${c},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: 2 }));
}

export const WALL = -.62;
export function buildRoom(scene, renderer, FLOOR) {
  scene.background = new T.Color('#120e0b');
  scene.environment = env(renderer); scene.environmentIntensity = .5;
  const W = 16, wall = new T.Mesh(new T.PlaneGeometry(W, 5), new T.MeshStandardMaterial({ map: surface('wall-v2', 4, 2.4), color: '#d8cabd', roughness: .82, envMapIntensity: .25 }));
  wall.position.set(0, FLOOR + 2.5, WALL); wall.receiveShadow = true; scene.add(wall);
  const floor = new T.Mesh(new T.PlaneGeometry(W, 5), new T.MeshStandardMaterial({ map: surface('floor-v2', 9, 2.8), color: '#b9a99c', roughness: .42, envMapIntensity: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, WALL + 2.5); floor.receiveShadow = true; scene.add(floor);
  const base = new T.Mesh(new T.BoxGeometry(W, .11, .03), new T.MeshStandardMaterial({ color: '#15110e', roughness: .6 })); base.position.set(0, FLOOR + .055, WALL + .015); base.receiveShadow = true; scene.add(base);
  const glow = []; for (let x = -6; x <= 6; x += 1.5) { const p = pool(1.9, 2.3, '255,196,128', .34); p.position.set(x, .02, WALL + .004); scene.add(p); glow.push(p.material); }

  // blackened steel pipe rail, held off the wall by elbows and flanges
  const steel = new T.MeshStandardMaterial({ color: '#26262a', roughness: .38, metalness: .85, envMapIntensity: 1.3 });
  const cyl = (r, l, x, y, z, rx = 0, rz = 0) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, l, 24), steel); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  cyl(.0235, W, 0, 0, 0, 0, Math.PI / 2);
  for (const x of [-5.25, -3.15, -1.05, 1.05, 3.15, 5.25]) {
    cyl(.021, -WALL, x, 0, WALL / 2, Math.PI / 2); cyl(.034, .07, x, 0, 0, 0, Math.PI / 2); cyl(.034, .05, x, 0, -.035, Math.PI / 2);
    cyl(.07, .012, x, 0, WALL + .007, Math.PI / 2); cyl(.036, .03, x, 0, WALL + .026, Math.PI / 2);
  }

  // cloth reads at its photographed color: these three add up to one on a surface facing you
  scene.add(new T.HemisphereLight('#ffffff', '#cdc8c2', 1.62));
  const key = new T.DirectionalLight('#fffaf3', 1.1); key.position.set(.7, 2.5, 3.1); key.target.position.set(0, -.6, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const c = key.shadow.camera; c.left = -2.6; c.right = 2.6; c.top = 1.3; c.bottom = -1.5; c.near = .5; c.far = 7; key.shadow.bias = -.0004; key.shadow.normalBias = .035; key.shadow.radius = 9; key.shadow.intensity = .85;
  scene.add(key, key.target);
  const fill = new T.DirectionalLight('#ffffff', .75); fill.position.set(-.5, .2, 4); scene.add(fill);
  return { key, glow, mats: [wall.material, floor.material, base.material] };
}
