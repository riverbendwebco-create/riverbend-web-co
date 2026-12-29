import * as T from './three.min.js';

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function concrete() {
  const r = rng(77);
  return canvas(2048, 1024, (g, W, H) => {
    const w = 1024, h = 512; g.scale(2, 2);
    g.fillStyle = '#77756f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = r() * w, y = r() * h, s = 30 + r() * 150, a = r() * .07;
      const q = g.createRadialGradient(x, y, 0, x, y, s);
      q.addColorStop(0, r() > .5 ? `rgba(20,18,16,${a})` : `rgba(215,205,190,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q; g.fillRect(0, 0, w, h);
    }
    const d = g.getImageData(0, 0, W, H);
    for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * 6; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
    g.putImageData(d, 0, 0);
    g.fillStyle = 'rgba(10,9,8,.5)'; for (const x of [256, 768]) g.fillRect(x, 0, 2, h);
    // light falling from the track above
    for (let i = 0; i < 7; i++) { const x = 100 + i * 137; g.save(); g.translate(x, 60); g.scale(.62, 1.5); const q = g.createRadialGradient(0, 40, 0, 0, 90, 170); q.addColorStop(0, 'rgba(255,226,184,.42)'); q.addColorStop(.5, 'rgba(255,220,176,.16)'); q.addColorStop(1, 'rgba(255,220,176,0)'); g.fillStyle = q; g.fillRect(-300, -200, 600, 600); g.restore(); }
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(6,5,4,.25)'); f.addColorStop(.35, 'rgba(6,5,4,.05)'); f.addColorStop(1, 'rgba(6,5,4,.66)');
    g.fillStyle = f; g.fillRect(0, 0, w, h);
  });
}

export function walnut() {
  const r = rng(5);
  return canvas(512, 128, (g, w, h) => {
    g.fillStyle = '#7a5236'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const y = r() * h, a = r() * 6;
      g.strokeStyle = r() > .35 ? `rgba(40,22,12,${.08 + r() * .24})` : `rgba(205,155,105,${r() * .18})`;
      g.lineWidth = .5 + r() * 1.8; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 95 + i) * a);
      g.stroke();
    }
  });
}

function boards() {
  const r = rng(21);
  return canvas(1024, 1024, (g, w, h) => {
    for (let c = 0; c < 8; c++) {
      let y = -r() * 500;
      while (y < h) {
        const L = 420 + r() * 420, x = c * 128, k = r() * 16 - 8;
        g.save(); g.beginPath(); g.rect(x, y, 128, L); g.clip();
        g.fillStyle = `rgb(${74 + k},${55 + k},${42 + k})`; g.fillRect(x, y, 128, L);
        for (let i = 0; i < 46; i++) { const a = x + r() * 128, b = r() * 5, q = r() * 6; g.strokeStyle = r() > .4 ? `rgba(22,13,8,${.06 + r() * .22})` : `rgba(150,115,84,${r() * .14})`; g.lineWidth = .5 + r() * 2; g.beginPath(); g.moveTo(a, y); for (let z = 0; z <= L; z += 40) g.lineTo(a + Math.sin(z / 130 + q) * b, y + z); g.stroke(); }
        g.restore(); g.fillStyle = 'rgba(8,5,3,.75)'; g.fillRect(x, y, 2, L); g.fillRect(x, y, 128, 2); y += L;
      }
    }
  });
}

function env(renderer) {
  const s = new T.Scene(), box = (c, i, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
  const room = new T.Mesh(new T.BoxGeometry(12, 8, 12), new T.MeshBasicMaterial({ color: '#141210', side: T.BackSide })); s.add(room);
  box('#ffdcae', 9, -2, 3.6, 2, 3, .1, .5); box('#ffdcae', 9, 2.5, 3.6, 2, 3, .1, .5); box('#c9d6e6', 2.2, -5.6, 0, 3, .1, 4, 2);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

export function buildRoom(scene, renderer, FLOOR) {
  scene.background = new T.Color('#0b0b0b');
  scene.environment = env(renderer);
  scene.environmentIntensity = .55;
  const tx = (c, sr = true) => { const t = new T.CanvasTexture(c); if (sr) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  const wallTex = tx(concrete());
  const wall = new T.Mesh(new T.PlaneGeometry(9, 4.5), new T.MeshStandardMaterial({ map: wallTex, roughness: .95, envMapIntensity: .2 }));
  wall.position.set(0, FLOOR + 2.25, -1.05); wall.receiveShadow = true; scene.add(wall);
  const ft = tx(boards()); ft.repeat.set(4, 2.2); ft.anisotropy = 8;
  const floor = new T.Mesh(new T.PlaneGeometry(9, 5), new T.MeshStandardMaterial({ map: ft, roughness: .5, envMapIntensity: .5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, 1.45); floor.receiveShadow = true; scene.add(floor);
  const base = new T.Mesh(new T.BoxGeometry(9, .1, .03), new T.MeshStandardMaterial({ color: '#141414', roughness: .5 })); base.position.set(0, FLOOR + .05, -1.03); base.receiveShadow = true; scene.add(base);

  // powder coated steel rack
  const steel = new T.MeshStandardMaterial({ color: '#17181a', roughness: .42, metalness: .75 });
  const cyl = (r, l, x, y, z, rz = 0) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, l, 28), steel); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const E = 2.22;
  cyl(.024, E * 2, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    cyl(.026, -FLOOR, s * E, FLOOR / 2, 0);
    const j = new T.Mesh(new T.SphereGeometry(.041, 24, 16), steel); j.position.set(s * E, 0, 0); j.castShadow = true; scene.add(j);
    cyl(.036, .1, s * (E - .07), 0, 0, Math.PI / 2); cyl(.042, .014, s * (E - .12), 0, 0, Math.PI / 2);
    cyl(.036, .1, s * E, -.07, 0); cyl(.042, .014, s * E, -.12, 0);
    cyl(.085, .016, s * E, FLOOR + .008, 0); cyl(.04, .06, s * E, FLOOR + .04, 0);
  }

  scene.add(new T.HemisphereLight('#ffffff', '#6a645e', 1.15));
  const key = new T.SpotLight('#fffaf3', 22.5, 0, .62, .8, 1.6);
  key.position.set(.9, 1.75, 3.3); key.target.position.set(0, -.6, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 1.5; key.shadow.camera.far = 7; key.shadow.bias = -.0006; key.shadow.normalBias = .012; key.shadow.radius = 5;
  scene.add(key, key.target);
  const wash = new T.SpotLight('#ffe0ba', 14, 0, .75, 1, 1.4);
  wash.position.set(-1.1, 1.7, .5); wash.target.position.set(-.4, -.6, -1.05); scene.add(wash, wash.target);
  const fill = new T.DirectionalLight('#ffffff', .8); fill.position.set(-.6, .3, 4); scene.add(fill);
  return { key, wash, mats: [wall.material, floor.material, base.material] };
}
