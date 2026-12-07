/* Riverbend river journey (preview).
   A real 3D river: Catmull-Rom path, terrain carved around it, water with planar reflections,
   sky, fog and mist, sun shadows. The page scrolls normally; the camera follows the river
   from the page's scroll position (no scroll hijacking). Content stays in the HTML. */
import * as THREE from './vendor/three.module.min.js';

const doc = document.documentElement;
const canvas = document.getElementById('rvCanvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let off = false; try { off = localStorage.getItem('rv3d') === 'off'; } catch (e) {}
const Q = new URLSearchParams(location.search);

function glOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
if (!canvas || off || !glOK()) { doc.classList.add('rv-off'); } else start();

function start() {
/* ---------------- quality tier ---------------- */
const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
let tier = Q.get('q') || (small ? 'low' : 'high');           // high | mid | low
const TIERS = {
  high: { dpr: Math.min(devicePixelRatio, 1.75), refl: 0.5, shadow: 2048, gx: 300, gz: 760, mist: 2 },
  mid:  { dpr: Math.min(devicePixelRatio, 1.25), refl: 0.35, shadow: 1024, gx: 240, gz: 600, mist: 1 },
  low:  { dpr: Math.min(devicePixelRatio, 1.5), refl: 0.25, shadow: 0, gx: 150, gz: 380, mist: 1 }
};
let T = TIERS[tier] || TIERS.high;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier !== 'low', powerPreference: 'high-performance', alpha: false });
renderer.setPixelRatio(T.dpr);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = T.shadow > 0;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 26000);
camera.layers.enable(1);

/* ---------------- noise ---------------- */
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
function ridged(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1); s += a * n * n; f *= 2.1; a *= 0.5; } return s; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------------- the river path (Mississippi-like S bends below Dubuque) ---------------- */
const CP = [[60, 900], [0, 200], [-260, -650], [180, -1500], [520, -2250], [120, -3050], [-380, -3800], [-120, -4650], [330, -5450], [180, -6300], [-150, -7200], [0, -8400], [120, -10500]]
  .map(([x, z]) => new THREE.Vector3(x, 0, z));
const curve = new THREE.CatmullRomCurve3(CP, false, 'centripetal');
const LEN = curve.getLength();
const NS = 2400, PTS = [], TAN = [];
for (let i = 0; i <= NS; i++) { const u = i / NS; PTS.push(curve.getPointAt(u)); TAN.push(curve.getTangentAt(u)); }
const W = 150;                                   // half width of open water
const JOURNEY_END = 0.70;                         // the camera stops here; the river runs on to the horizon

function nearest(x, z, hint) {                   // nearest path sample (coarse then fine)
  let best = 1e18, bi = 0;
  const lo = hint ? Math.max(0, hint - 160) : 0, hi = hint ? Math.min(NS, hint + 160) : NS;
  for (let i = lo; i <= hi; i += 6) { const p = PTS[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = i; } }
  const a = Math.max(0, bi - 7), b = Math.min(NS, bi + 7);
  for (let i = a; i <= b; i++) { const p = PTS[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = i; } }
  return [Math.sqrt(best), bi];
}

/* height of the land: riverbed, sand bank, floodplain, wooded limestone bluffs, upland fields */
function heightAt(x, z, d, s01) {
  let h;
  if (d < W - 18) { const t = d / (W - 18); h = -9 * (1 - t * t) - 1.2 + vnoise(x * 0.05, z * 0.05) * 1.2; }
  else if (d < W + 34) { const t = (d - (W - 18)) / 52; h = -1.2 + 4.2 * sstep(0, 1, t) + vnoise(x * 0.04, z * 0.04) * 0.6; }
  else h = 3 + 3.5 * fbm(x * 0.006, z * 0.006, 3);
  const open = 1 - 0.85 * sstep(0.62, 0.86, s01);               // the valley opens up toward the horizon
  const B = W + 150 + 210 * fbm(x * 0.0011 + 7, z * 0.0011, 3);
  const H = (80 + 95 * ridged(x * 0.0024, z * 0.0024, 4)) * open;
  const rise = sstep(B, B + 110 + 90 * vnoise(x * 0.004, z * 0.004), d);
  const ravine = 1 - 0.5 * sstep(0.62, 0.8, vnoise(x * 0.0045 + 3, z * 0.0045));
  h += rise * H * ravine + rise * 22 * fbm(x * 0.012, z * 0.012, 4);
  return h;
}

/* ---------------- terrain (grid around the path, heights from distance to the river) ---------------- */
let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
PTS.forEach(p => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); });
const PAD = 1700; minX -= PAD; maxX += PAD; minZ -= 600; maxZ += 900;
function buildTerrain() {
  const gx = T.gx, gz = T.gz, n = (gx + 1) * (gz + 1);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), dist = new Float32Array(n);
  const forest = new Float32Array(n);
  let hint = 0;
  for (let j = 0; j <= gz; j++) {
    const z = maxZ - (maxZ - minZ) * j / gz;
    for (let i = 0; i <= gx; i++) {
      const x = minX + (maxX - minX) * i / gx, k = j * (gx + 1) + i;
      const [d, bi] = nearest(x, z, i === 0 ? 0 : hint); hint = bi;
      let h = heightAt(x, z, d, bi / NS);
      // forest canopy on the slopes and bluff tops (gives the ridgelines a real tree-line silhouette)
      const fm = sstep(0.42, 0.56, fbm(x * 0.0035 + 11, z * 0.0035, 3)) * sstep(W + 60, W + 140, d);
      forest[k] = fm; h += fm * (7 + 9 * fbm(x * 0.03, z * 0.03, 3));
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; dist[k] = d;
    }
  }
  const idx = new Uint32Array(gx * gz * 6); let t = 0;
  for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) {
    const a = j * (gx + 1) + i, b = a + 1, c = a + gx + 1, e = c + 1;
    idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = e;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const nr = g.attributes.normal.array, C = new THREE.Color(), tmp = new THREE.Color();
  const P = { mud: 0x5a4e3d, sand: 0x857456, grass: 0x4a5e2f, grass2: 0x627036, forest: 0x1c2b17, forest2: 0x2a3a1e, fall: 0x5b4720, rock: 0x77705f, field: 0x737a3c, field2: 0x8c844c, bed: 0x433b2e };
  for (let k = 0; k < n; k++) {
    const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2], d = dist[k], slope = 1 - nr[k * 3 + 1];
    if (y < -0.8) C.setHex(P.bed);
    else if (d < W + 10) C.setHex(y < 0.9 ? P.mud : P.sand);
    else if (d < W + 30) C.setHex(P.sand).lerp(tmp.setHex(P.grass), sstep(W + 10, W + 30, d));
    else {
      C.setHex(P.grass).lerp(tmp.setHex(P.grass2), vnoise(x * 0.01, z * 0.01));
      if (y > 70 && forest[k] < 0.5) C.lerp(tmp.setHex(vnoise(x * 0.004, z * 0.004) > 0.5 ? P.field : P.field2), sstep(70, 95, y) * 0.85);
      const f = forest[k];
      if (f > 0) { tmp.setHex(P.forest).lerp(new THREE.Color(P.forest2), vnoise(x * 0.02, z * 0.02)); if (vnoise(x * 0.013 + 5, z * 0.013) > 0.78) tmp.lerp(new THREE.Color(P.fall), 0.55); C.lerp(tmp, f); }
      C.lerp(tmp.setHex(P.rock), sstep(0.4, 0.66, slope) * (0.45 + 0.4 * vnoise(x * 0.03, z * 0.03)));
    }
    col[k * 3] = C.r; col[k * 3 + 1] = C.g; col[k * 3 + 2] = C.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

/* shared atmosphere uniforms (sky, fog colour that matches the sky in every direction) */
const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0.2, -1).normalize() },
  uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
  uFogDen: { value: 0.00028 }, uUnder: { value: 0 }, uDeep: { value: new THREE.Color(0x0f3f4a) }
};
const FOG_DECL = `
uniform vec3 uSun; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunCol; uniform float uFogDen; uniform float uUnder; uniform vec3 uDeep;
vec3 skyFog(vec3 dir){ float s=max(dot(normalize(dir),uSun),0.); return mix(uHorizon, uSunCol*1.15, pow(s,6.)*0.55); }`;
const FOG_GLSL = FOG_DECL + `
vec3 applyFog(vec3 col, vec3 wp){
  vec3 v = wp - cameraPosition; float dist = length(v);
  if(uUnder>0.5){ float f = 1.-exp(-dist*0.016); return mix(col*1.25, uDeep, f); }
  float hf = exp(-max(wp.y,0.)*0.006);                          // denser near the valley floor
  float f = 1.-exp(-dist*uFogDen*(0.45+0.85*hf));
  return mix(col, skyFog(v), clamp(f,0.,1.));
}`;

/* ---------------- terrain material: standard PBR + fine detail + sky-matched fog ---------------- */
const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, envMapIntensity: 0.35 });
terrainMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP;
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p*=2.07; a*=.5; } return s; }
${FOG_GLSL}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  float camD = length(vWP-cameraPosition);
  float lum = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11));
  float fm = smoothstep(0.045, 0.02, lum);                                   // forest canopy
  float dn = fb(vWP.xz*0.11)*0.6 + fb(vWP.xz*0.9)*0.4;
  float crowns = fb(vWP.xz*0.45); crowns = smoothstep(0.25,0.75,crowns);
  diffuseColor.rgb *= mix(0.78 + 0.42*dn, 1., smoothstep(600.,2500.,camD)*0.6);
  diffuseColor.rgb *= mix(1., 0.55 + 0.75*crowns, fm*(1.-smoothstep(300.,1800.,camD)*0.7));
  float wet = smoothstep(1.6, 0.2, vWP.y);  diffuseColor.rgb *= 1.-0.35*wet;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float e=0.6; vec2 p=vWP.xz*0.35; float a=fb(p), b=fb(p+vec2(e*0.35,0.)), c=fb(p+vec2(0.,e*0.35));
    vec3 pert = vec3(a-b, 0., a-c)*(2.2+3.5*smoothstep(0.045,0.02,dot(diffuseColor.rgb,vec3(0.3,0.59,0.11))))*(1.-smoothstep(150.,900.,length(vWP-cameraPosition))); normal = normalize(normal + (viewMatrix*vec4(pert,0.)).xyz); }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, 0.35, smoothstep(1.2,0.1,vWP.y));`)
    .replace('#include <fog_fragment>', 'gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vWP);');
};

/* ---------------- sky ---------------- */
const skyMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
  fragmentShader: `varying vec3 vDir; uniform float uTime;
  ${FOG_DECL}
  float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
  void main(){
    vec3 d = normalize(vDir);
    if(uUnder>0.5){ float up=max(d.y,0.); gl_FragColor=vec4(mix(uDeep, uDeep*2.4+vec3(0.02,0.08,0.09), pow(up,2.)),1.); return; }
    float h = max(d.y, 0.); float s = max(dot(d,uSun),0.);
    vec3 c = mix(uHorizon, uZenith, pow(h, 0.48));
    c += uSunCol*(pow(s,5.)*0.22 + pow(s,60.)*0.45 + pow(s,900.)*1.2);
    c += uSunCol*smoothstep(0.99993,0.99997,s)*14.;
    if(d.y>0.015){                                   // thin high cloud, lit from the sun side
      vec2 uv = d.xz/(d.y+0.12)*1.6 + vec2(uTime*0.004,0.);
      float cl = fb(uv*vec2(0.55,1.6)) ; cl = smoothstep(0.52,0.85,cl)*smoothstep(0.015,0.25,d.y);
      vec3 cc = mix(uHorizon*1.05, uSunCol*1.3, pow(s,3.)*0.8+0.15);
      c = mix(c, cc, cl*0.55);
    }
    if(d.y<0.){ c = mix(uHorizon, uHorizon*0.82, smoothstep(0.,-0.25,d.y)); }
    gl_FragColor = vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 48, 24), skyMat);
sky.frustumCulled = false; scene.add(sky);

/* ---------------- lights ---------------- */
const sun = new THREE.DirectionalLight(0xffffff, 2.6);
sun.castShadow = T.shadow > 0;
if (T.shadow) { sun.shadow.mapSize.set(T.shadow, T.shadow); const sc = sun.shadow.camera; sc.left = -520; sc.right = 520; sc.top = 520; sc.bottom = -520; sc.near = 10; sc.far = 4000; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 1.2; }
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbdd2ff, 0x3b3a2a, 0.4); scene.add(hemi);

/* ---------------- terrain + far land ---------------- */
const terrain = new THREE.Mesh(buildTerrain(), terrainMat);
terrain.receiveShadow = true; terrain.castShadow = T.shadow > 0; scene.add(terrain);
{ // coarse land out to the horizon, same shape as the detailed land; sunk under the detailed grid
  const N = 150, SZ = 42000, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, g = new THREE.PlaneGeometry(SZ, SZ, N, N).rotateX(-Math.PI / 2);
  const ps = g.attributes.position.array, cl = new Float32Array(ps.length), C = new THREE.Color();
  for (let k = 0; k < ps.length; k += 3) {
    const x = ps[k] + cx, z = ps[k + 2] + cz; const [d, bi] = nearest(x, z, 0);
    let h = heightAt(x, z, d, bi / NS) + 8;
    const inside = x > minX + 260 && x < maxX - 260 && z > minZ + 260 && z < maxZ - 260;
    if (inside) h -= 45;
    ps[k] = x; ps[k + 1] = h; ps[k + 2] = z;
    C.setHex(0x3d4d2c).lerp(new THREE.Color(0x6f7444), vnoise(x * 0.0007, z * 0.0007) * 0.7); cl[k] = C.r; cl[k + 1] = C.g; cl[k + 2] = C.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.computeVertexNormals();
  const farLand = new THREE.Mesh(g, terrainMat); farLand.receiveShadow = false; scene.add(farLand);
}

/* ---------------- water: ribbon along the river so the current follows every bend ---------------- */
function ribbon(halfW, lat, step, y) {
  const rows = Math.floor(LEN / step), pos = [], uv = [], idx = [];
  for (let r = 0; r <= rows; r++) {
    const u = r / rows, p = curve.getPointAt(u), t = curve.getTangentAt(u), nx = -t.z, nz = t.x;
    for (let c = 0; c <= lat; c++) { const l = -halfW + 2 * halfW * c / lat; pos.push(p.x + nx * l, y, p.z + nz * l); uv.push(l, u * LEN); }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < lat; c++) { const a = r * (lat + 1) + c, b = a + 1, e = a + lat + 1, f = e + 1; idx.push(a, e, b, b, e, f); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeBoundingSphere(); return g;
}
/* a tiling normal map made here (no download): layered noise turned into normals */
function makeNormalTex(size = 256) {
  const hgt = new Float32Array(size * size), P = 8;
  const tn = (x, y, per) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const H = (a, b) => hash(((a % per) + per) % per, ((b % per) + per) % per);
    return H(xi, yi) * (1 - u) * (1 - v) + H(xi + 1, yi) * u * (1 - v) + H(xi, yi + 1) * (1 - u) * v + H(xi + 1, yi + 1) * u * v; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let s = 0, a = 1, f = P; for (let o = 0; o < 5; o++) { s += a * tn(x / size * f, y / size * f, f); f *= 2; a *= 0.5; } hgt[y * size + x] = s; }
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const L = hgt[y * size + (x + size - 1) % size], R = hgt[y * size + (x + 1) % size], D = hgt[((y + size - 1) % size) * size + x], Uu = hgt[((y + 1) % size) * size + x];
    let nx = (L - R) * 2.2, ny = (D - Uu) * 2.2, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const k = (y * size + x) * 4; data[k] = (nx * 0.5 + 0.5) * 255; data[k + 1] = (ny * 0.5 + 0.5) * 255; data[k + 2] = (nz * 0.5 + 0.5) * 255; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const normTex = makeNormalTex();
const reflRT = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
const texMat = new THREE.Matrix4();
const waterMat = new THREE.ShaderMaterial({
  uniforms: Object.assign({ tNorm: { value: normTex }, tRefl: { value: reflRT.texture }, uTexMat: { value: texMat }, uHasRefl: { value: 1 } }, U),
  side: THREE.DoubleSide,
  vertexShader: `varying vec3 vWP; varying vec2 vUv; varying vec4 vRP; uniform mat4 uTexMat;
    void main(){ vec4 w = modelMatrix*vec4(position,1.); vWP=w.xyz; vUv=uv; vRP = uTexMat*w; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vWP; varying vec2 vUv; varying vec4 vRP; uniform sampler2D tNorm; uniform sampler2D tRefl; uniform float uTime; uniform float uHasRefl;
    ${FOG_GLSL}
    vec3 skyCol(vec3 d){ float h=max(d.y,0.), s=max(dot(d,uSun),0.); return mix(uHorizon,uZenith,pow(h,.48)) + uSunCol*pow(s,5.)*0.28; }
    void main(){
      // current runs downstream along the ribbon (v = metres along the river)
      vec2 a = vec2(vUv.x, -vUv.y);
      float t = uTime;
      vec3 n1 = texture2D(tNorm, a*0.012 + vec2(0.,  t*0.016)).xzy*2.-1.;
      vec3 n2 = texture2D(tNorm, a*0.031 + vec2(0.13, t*0.035)).xzy*2.-1.;
      vec3 n3 = texture2D(tNorm, a*0.085 + vec2(0.4,  t*0.07)).xzy*2.-1.;
      vec3 n4 = texture2D(tNorm, a*0.0035+ vec2(0.7,  t*0.005)).xzy*2.-1.;
      vec3 N = normalize(vec3(0.,1.,0.)*2.4 + n1*1.0 + n2*0.85 + n3*0.6 + n4*1.2);
      vec3 V = normalize(cameraPosition - vWP); float dist = length(cameraPosition-vWP);
      N = normalize(mix(N, vec3(0.,1.,0.), smoothstep(400.,3200.,dist)*0.8));       // calmer far away (less aliasing)
      if(uUnder>0.5){                                   // looking up at the surface from below
        vec3 c = mix(uDeep*1.6, skyCol(reflect(-V,N))*0.55+vec3(0.,0.05,0.06), pow(max(dot(V,vec3(0.,-1.,0.)),0.),2.5));
        gl_FragColor = vec4(applyFog(c, vWP),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        return;
      }
      float cosT = max(dot(N,V),0.);
      float F = 0.02 + 0.98*pow(1.-cosT,5.);
      vec3 R = reflect(-V,N); R.y = abs(R.y);
      vec3 refl = skyCol(R);
      if(uHasRefl>0.5){ vec2 ruv = vRP.xy/vRP.w + N.xz*0.06; ruv = clamp(ruv, 0.002, 0.998); vec3 rp = texture2D(tRefl, ruv).rgb; refl = rp; }
      float edge = smoothstep(${(W - 30).toFixed(1)}, ${(W + 20).toFixed(1)}, abs(vUv.x));
      vec3 body = mix(vec3(0.018,0.045,0.048), vec3(0.09,0.10,0.07), edge*0.7);      // river water: green-brown, siltier at the banks
      body += uSunCol*0.04*max(uSun.y,0.);
      vec3 H = normalize(uSun+V); float spec = pow(max(dot(N,H),0.), 420.)*14. + pow(max(dot(N,H),0.), 60.)*0.35;
      vec3 c = mix(body, refl*0.9, clamp(F,0.,1.)) + uSunCol*spec*smoothstep(-0.02,0.1,uSun.y);
      gl_FragColor = vec4(applyFog(c, vWP),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});
const water = new THREE.Mesh(ribbon(W + 60, 48, 8, 0), waterMat);
water.layers.set(1); scene.add(water);

/* mist drifting over the water */
const mistMat = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false,
  vertexShader: `varying vec2 vUv; varying vec3 vWP; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec2 vUv; varying vec3 vWP; uniform float uTime;
    ${FOG_GLSL}
    float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
    void main(){
      if(uUnder>0.5) discard;
      vec2 p = vec2(vUv.x, vUv.y)*0.006 + vec2(uTime*0.004, -uTime*0.006);
      float m = smoothstep(0.45, 0.85, fb(p)) * (1.-smoothstep(${(W * 0.55).toFixed(1)}, ${(W + 120).toFixed(1)}, abs(vUv.x)));
      float d = length(cameraPosition - vWP); m *= smoothstep(18., 160., d) * (1.-smoothstep(2500.,5200.,d));
      vec3 c = skyFog(vWP-cameraPosition)*1.04;
      gl_FragColor = vec4(c, m*0.34);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});
for (let i = 0; i < T.mist; i++) { const m = new THREE.Mesh(ribbon(W + 220, 12, 30, 5 + i * 9), mistMat); m.layers.set(1); m.renderOrder = 2; scene.add(m); }

/* ---------------- environment map from the sky (metal and glass on the devices reflect it) ---------------- */
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function refreshEnv() { const s = new THREE.Scene(); s.add(new THREE.Mesh(sky.geometry, skyMat)); if (envRT) envRT.dispose(); envRT = pmrem.fromScene(s, 0.02); scene.environment = envRT.texture; }

/* ---------------- devices: laptop + phone with real Riverbend client sites ---------------- */
const loader = new THREE.TextureLoader();
const shots = ['/img/hero/cypher.webp', '/img/hero/ghost.webp', '/img/hero/chefnerd.webp', '/img/hero/tinyapp.webp'].map(src => { const t = loader.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
function rrect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function slab(w, h, depth, r, mat) { const g = new THREE.ExtrudeGeometry(rrect(w, h, r), { depth, bevelEnabled: true, bevelThickness: depth * 0.25, bevelSize: Math.min(r * 0.4, depth * 0.4), bevelSegments: 4, curveSegments: 10 }); g.center(); return new THREE.Mesh(g, mat); }
const alu = new THREE.MeshPhysicalMaterial({ color: 0x9a9da3, metalness: 0.9, roughness: 0.42, envMapIntensity: 0.7 });
const darkAlu = new THREE.MeshPhysicalMaterial({ color: 0x2b2e33, metalness: 1, roughness: 0.38 });
const glass = new THREE.MeshPhysicalMaterial({ color: 0x050608, metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });
const devices = new THREE.Group(); devices.visible = false; devices.layers.set(1);
// laptop
const laptop = new THREE.Group();
const base = slab(3.2, 2.2, 0.09, 0.12, alu); base.rotation.x = -Math.PI / 2; laptop.add(base);
const kb = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.05), new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.7 })); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.062, -0.32); laptop.add(kb);
const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.7), new THREE.MeshPhysicalMaterial({ color: 0xbfc3c8, metalness: 1, roughness: 0.22 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.061, 0.62); laptop.add(pad);
const lid = new THREE.Group(); lid.position.set(0, 0.05, -1.08); laptop.add(lid);
const lidBody = slab(3.2, 2.1, 0.05, 0.12, alu); lidBody.position.set(0, 1.05, -0.05); lid.add(lidBody);
const bezel = new THREE.Mesh(new THREE.ShapeGeometry(rrect(3.1, 2.0, 0.09), 10), glass); bezel.position.set(0, 1.05, 0.004); lid.add(bezel);
const screenMat = new THREE.MeshBasicMaterial({ map: shots[0], toneMapped: false });
const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.94, 1.70), screenMat); screen.position.set(0, 1.08, 0.009); lid.add(screen);
// phone
const phone = new THREE.Group();
const pBody = slab(0.78, 1.62, 0.07, 0.13, darkAlu); phone.add(pBody);
const pGlass = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.76, 1.6, 0.12), 10), glass); pGlass.position.z = 0.058; phone.add(pGlass);
const pTex = shots[3].clone(); pTex.repeat.set(0.42, 1); pTex.offset.set(0.0, 0); pTex.needsUpdate = true;
const pScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.52), new THREE.MeshBasicMaterial({ map: pTex, toneMapped: false })); pScreen.position.z = 0.061; phone.add(pScreen);
const island = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.2, 0.06, 0.03), 6), new THREE.MeshBasicMaterial({ color: 0x000000 })); island.position.set(0, 0.69, 0.063); phone.add(island);
devices.add(laptop, phone);
devices.traverse(o => o.layers.set(1));
scene.add(devices);

/* ---------------- under the surface: security infrastructure ---------------- */
const infra = new THREE.Group(); infra.visible = false;
{
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x10161f, metalness: 0.8, roughness: 0.35 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x1d4ed8, toneMapped: false, transparent: true, opacity: 0.75 });
  const ledMat2 = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, toneMapped: false });
  const rack = new THREE.BoxGeometry(1.6, 4.2, 1.2), blade = new THREE.BoxGeometry(1.3, 0.035, 0.02);
  const R = 2 * 14, racks = new THREE.InstancedMesh(rack, rackMat, R), leds = new THREE.InstancedMesh(blade, ledMat, R * 14), leds2 = new THREE.InstancedMesh(blade, ledMat2, R * 4);
  const m = new THREE.Matrix4(); let li = 0, l2 = 0;
  for (let row = 0; row < 2; row++) for (let i = 0; i < 14; i++) {
    const x = (row ? 1 : -1) * 7, z = -i * 3.4; m.makeTranslation(x, 2.1, z); racks.setMatrixAt(row * 14 + i, m);
    for (let b = 0; b < 18; b++) { const y = 0.4 + b * 0.2, fx = x + (row ? -0.81 : 0.81); const mm = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(fx, y, z);
      if (hash(i * 3.1 + row, b) > 0.82 && l2 < R * 4) leds2.setMatrixAt(l2++, mm); else if (li < R * 14 && hash(b, i + row * 14) > 0.25) leds.setMatrixAt(li++, mm); }
  }
  leds.count = li; leds2.count = l2;
  infra.add(racks, leds, leds2);
  // data paths between the racks, with pulses that travel along them
  const lineMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aT; varying float vT; void main(){ vT=aT; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying float vT; uniform float uTime; void main(){ float p = fract(vT*0.18 - uTime*0.45); float pulse = smoothstep(0.92,1.,p); gl_FragColor = vec4(vec3(0.24,0.55,1.)*(0.12+pulse*1.6), 0.5+pulse*0.5); }` });
  const lp = [], lt = [];
  for (let i = 0; i < 14; i++) { const z = -i * 3.4; const segs = [[-6.2, 4.4, z, 6.2, 4.4, z], [-6.2, 0.15, z, 6.2, 0.15, z]]; segs.forEach(s => { lp.push(...s); lt.push(i * 2, i * 2 + 12); }); }
  for (let r = 0; r < 2; r++) { const x = r ? 6.2 : -6.2; lp.push(x, 4.4, 2, x, 4.4, -46); lt.push(0, 48); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('aT', new THREE.Float32BufferAttribute(lt, 1));
  infra.add(new THREE.LineSegments(lg, lineMat));
  // a soft light so the racks read in the green-blue water
  const pl = new THREE.PointLight(0x60a5fa, 30, 40, 1.6); pl.position.set(0, 6, -12); infra.add(pl);
}
scene.add(infra);

/* ---------------- journey: scroll position -> point on the river ---------------- */
const stops = [...document.querySelectorAll('[data-rv]')];
let anchors = [[0, 0], [1, 1]];
function measure() {
  const sy = scrollY, max = Math.max(1, doc.scrollHeight - innerHeight);
  const a = [[0, 0]];
  stops.forEach(el => { const r = el.getBoundingClientRect(); const c = r.top + sy + r.height / 2 - innerHeight / 2; a.push([Math.min(max, Math.max(0, c)), parseFloat(el.dataset.rv)]); });
  a.push([max, 1]); a.sort((x, y) => x[0] - y[0]);
  anchors = a.filter((v, i) => i === 0 || v[0] > a[i - 1][0]);
}
function scrollToP(y) {
  for (let i = 1; i < anchors.length; i++) if (y <= anchors[i][0]) { const [y0, p0] = anchors[i - 1], [y1, p1] = anchors[i]; return p0 + (p1 - p0) * (y - y0) / Math.max(1, y1 - y0); }
  return 1;
}
const S = (id) => { const el = document.querySelector(`[data-rv][data-id="${id}"]`); return el ? parseFloat(el.dataset.rv) : null; };
const P_DEV = S('devices') ?? 0.22, P_SEC = S('security') ?? 0.42, P_END = S('horizon') ?? 0.97;
let target = 0, cur = 0;
const onScroll = () => { target = reduce ? 0 : scrollToP(scrollY); };
addEventListener('scroll', onScroll, { passive: true });

/* camera rig along the path */
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
function pathAt(u, out) { u = Math.min(0.999, Math.max(0, u)); return out.copy(curve.getPointAt(u)); }
function rig(p, time) {
  const u0 = 0.06, u = u0 + p * (JOURNEY_END - u0);                 // position along the river
  pathAt(u, tmpA);
  const t = curve.getTangentAt(u), side = new THREE.Vector3(-t.z, 0, t.x);
  const t2 = curve.getTangentAt(Math.min(0.999, u + 0.012));
  const turn = t.x * t2.z - t.z * t2.x;                               // signed curvature for banking
  // height and side offset: overlook on the bluff, glide down, cruise, dive, horizon
  const descent = sstep(0, 0.1, p);
  let h = THREE.MathUtils.lerp(255, 15, descent), lat = THREE.MathUtils.lerp(-330, 25, sstep(0, 0.12, p));
  h += Math.sin(p * 40) * 2.5 * descent;
  const dive = sstep(P_SEC - 0.035, P_SEC - 0.01, p) * (1 - sstep(P_SEC + 0.01, P_SEC + 0.035, p));
  h = THREE.MathUtils.lerp(h, -6.5, dive);
  const end = sstep(P_END - 0.12, 1, p); h = THREE.MathUtils.lerp(h, 34, end);
  camera.position.copy(tmpA).addScaledVector(side, lat); camera.position.y = h + 0.0 * time;
  // look downstream; from the bluff look down into the valley
  const ahead = THREE.MathUtils.lerp(0.05, 0.022, descent);
  pathAt(u + ahead, tmpB); tmpB.addScaledVector(side, lat * 0.25);
  tmpB.y = THREE.MathUtils.lerp(-10, h * 0.55, descent);
  tmpB.y = THREE.MathUtils.lerp(tmpB.y, -7.5, dive);
  if (end > 0) { pathAt(Math.min(0.999, u + 0.08), tmpA); tmpB.lerp(tmpA.setY(30), end); }
  camera.up.copy(up); camera.lookAt(tmpB);
  camera.rotateZ(THREE.MathUtils.clamp(turn * 55, -0.12, 0.12) * descent * (1 - dive));
  return { u, side, t, dive, end, descent };
}

/* ---------------- time of day follows the journey: late afternoon to sunset ---------------- */
const cZen = new THREE.Color(), cHor = new THREE.Color(), cSun = new THREE.Color();
function lightFor(p) {
  const endT = curve.getTangentAt(0.86);
  const el = THREE.MathUtils.lerp(0.32, 0.035, sstep(0, 1, p));       // sun elevation (radians)
  const az = new THREE.Vector3(endT.x, 0, endT.z).normalize().applyAxisAngle(up, THREE.MathUtils.lerp(0.85, 0.05, p));
  U.uSun.value.set(az.x * Math.cos(el), Math.sin(el), az.z * Math.cos(el)).normalize();
  const k = sstep(0.25, 1, p);
  cZen.setRGB(0.09, 0.24, 0.58).lerp(new THREE.Color(0.08, 0.13, 0.32), k);
  cHor.setRGB(0.58, 0.70, 0.84).lerp(new THREE.Color(0.92, 0.60, 0.40), k);
  cSun.setRGB(1.0, 0.86, 0.66).lerp(new THREE.Color(1.0, 0.55, 0.28), k);
  U.uZenith.value.copy(cZen); U.uHorizon.value.copy(cHor); U.uSunCol.value.copy(cSun);
  sun.color.copy(cSun); sun.intensity = THREE.MathUtils.lerp(3.1, 2.0, k);
  hemi.color.copy(cZen).lerp(cHor, 0.5); hemi.intensity = THREE.MathUtils.lerp(0.38, 0.3, k);
}

/* ---------------- planar reflection camera ---------------- */
const rCam = new THREE.PerspectiveCamera();
const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.4)];
const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const rot = new THREE.Matrix4(), lookP = new THREE.Vector3(), tgt = new THREE.Vector3(), nrm = new THREE.Vector3(0, 1, 0);
function renderReflection() {
  const cp = camera.position;
  rCam.copy(camera); rot.extractRotation(camera.matrixWorld);
  lookP.set(0, 0, -1).applyMatrix4(rot).add(cp);
  rCam.position.set(cp.x, -cp.y, cp.z);
  tgt.set(lookP.x, -lookP.y, lookP.z);
  rCam.up.set(0, 1, 0).applyMatrix4(rot).reflect(nrm);
  rCam.lookAt(tgt); rCam.far = camera.far; rCam.updateMatrixWorld(); rCam.projectionMatrix.copy(camera.projectionMatrix);
  rCam.layers.set(0);
  texMat.copy(bias).multiply(rCam.projectionMatrix).multiply(rCam.matrixWorldInverse);
  renderer.setRenderTarget(reflRT); renderer.clippingPlanes = clip;
  const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.render(scene, rCam);
  renderer.shadowMap.autoUpdate = sh; renderer.clippingPlanes = []; renderer.setRenderTarget(null);
}

/* ---------------- sizing ---------------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(T.dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w / h < 0.8 ? 60 : w / h < 1.2 ? 50 : 42; camera.updateProjectionMatrix();
  reflRT.setSize(Math.max(2, Math.floor(w * T.dpr * T.refl)), Math.max(2, Math.floor(h * T.dpr * T.refl)));
  measure(); onScroll();
}
addEventListener('resize', resize);
new ResizeObserver(() => { measure(); onScroll(); }).observe(document.body);
resize(); cur = target;

/* ---------------- devices + infra choreography ---------------- */
const qv = new THREE.Vector3(), qq = new THREE.Quaternion();
function stage(p, time, R) {
  // devices: in front of the camera during the "work" stop, entering with depth and rotation
  const dl = (p - (P_DEV - 0.07)) / 0.14;
  const dv = dl > -0.1 && dl < 1.1; devices.visible = dv;
  if (dv) {
    const e = sstep(0, 0.42, dl), x = 1 - sstep(0.62, 1, dl);
    const aspect = camera.aspect, wide = aspect > 1.1;
    devices.position.copy(camera.position); devices.quaternion.copy(camera.quaternion);
    devices.translateZ(-(wide ? 7.6 : 7.2)); devices.translateY(-0.35 + (1 - e) * -1.5 + (1 - x) * 1.2);
    const s = (wide ? 1 : 0.62) * (0.85 + 0.15 * e); devices.scale.setScalar(s * e * x + 0.0001);
    laptop.position.set(wide ? -0.55 : 0, -0.6, 0); laptop.rotation.set(0.32 - 0.1 * e, (1 - e) * 1.2 - 0.32 + Math.sin(time * 0.4) * 0.03, 0);
    lid.rotation.x = 1.5 - 1.78 * sstep(0.1, 0.48, dl);
    phone.position.set(wide ? 2.35 : 1.05, 0.1 + Math.sin(time * 0.9) * 0.05, 1.2 - (1 - e) * 2.5); phone.rotation.set(0.05, -0.38 + (1 - e) * -0.9, 0.03);
    const shot = Math.min(2, Math.floor(sstep(0.1, 0.9, dl) * 3)); if (screenMat.map !== shots[shot]) screenMat.map = shots[shot];
    pTex.offset.x = 0.58 * (0.5 + 0.5 * Math.sin(time * 0.25));
  }
  // under the surface: the racks sit on the riverbed just ahead of the dive point
  const sv = R.dive > 0.001 || Math.abs(p - P_SEC) < 0.05; infra.visible = sv;
  if (sv && !infra.userData.placed) {
    const u = 0.06 + P_SEC * (JOURNEY_END - 0.06) - 22 / LEN; pathAt(u, qv); const t = curve.getTangentAt(u);
    qv.addScaledVector(new THREE.Vector3(-t.z, 0, t.x), 25);
    infra.position.set(qv.x, -9.6, qv.z); infra.rotation.y = Math.atan2(-t.x, -t.z); infra.userData.placed = true;
  }
}

/* ---------------- loop ---------------- */
let last = performance.now(), frames = 0, slow = 0, envDue = true, envP = -1, shown = false, running = true;
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(loop); } });
function loop(now) {
  if (!running) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  cur += (target - cur) * (1 - Math.exp(-dt * (reduce ? 50 : 5.5)));
  const time = now / 1000;
  U.uTime.value = time;
  lightFor(cur);
  const R = rig(cur, time);
  const under = camera.position.y < 0 ? 1 : 0; U.uUnder.value = under;
  U.uFogDen.value = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.00011, 0.00017, sstep(0, 0.12, cur)), 0.0001, sstep(P_END - 0.15, 1, cur));
  if (Math.abs(cur - envP) > 0.04 || envDue) { refreshEnv(); envP = cur; envDue = false; }
  sun.position.copy(camera.position).addScaledVector(U.uSun.value, 1800); sun.target.position.copy(camera.position).addScaledVector(R.t, 220); sun.target.updateMatrixWorld();
  stage(cur, time, R);
  water.material.uniforms.uHasRefl.value = under ? 0 : 1;
  if (!under) renderReflection();
  renderer.render(scene, camera);
  if (!shown) { shown = true; doc.classList.add('rv-ready'); }
  // adapt: if frames are slow, step down quality once or twice
  frames++; if (dt > 0.034) slow++;
  if (frames === 90 && !Q.get('q')) { if (slow > 45 && tier !== 'low') { tier = tier === 'high' ? 'mid' : 'low'; T = Object.assign({}, TIERS[tier], { gx: T.gx, gz: T.gz, mist: T.mist }); renderer.shadowMap.enabled = tier !== 'low'; resize(); } frames = 0; slow = 0; }
  if (!reduce) requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
if (reduce) addEventListener('resize', () => requestAnimationFrame(loop));
window.__rv = { get p() { return cur; }, get target() { return target; }, camera, curve, setP(v) { target = cur = v; }, snap() { cur = target; } };
}
