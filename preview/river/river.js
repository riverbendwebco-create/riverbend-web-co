/* Riverbend river journey, v2: flying through photographed river scenes.
   Each scene is a real image rebuilt in 3D: the land is a mesh shaped by a depth map, the sky is a far plate
   with the land painted out, and the river surface is animated (current, ripples, glints). The camera flies
   forward through each scene and hands off to the next with a depth-ordered blend (far first, near last).
   Scrolling drives the camera; the page itself scrolls normally. Website content stays in the HTML. */
import * as THREE from './vendor/three.module.min.js';

const doc = document.documentElement;
const canvas = document.getElementById('rvCanvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let off = false; try { off = localStorage.getItem('rv3d') === 'off'; } catch (e) {}
const Q = new URLSearchParams(location.search);
function glOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
if (Q.has('embed')) off = true;
if (!canvas || off || !glOK()) doc.classList.add('rv-off'); else start();

function start() {
const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
const tier = Q.get('q') || (small ? 'low' : 'high');
const DPR = Math.min(devicePixelRatio, tier === 'low' ? 1.5 : 2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(DPR);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;          // the photos are already graded
renderer.autoClear = false;

/* ---------------- the photographed scenes ---------------- */
const IW = 1672, IH = 941, VFOV = 42, F = (IH / 2) / Math.tan(THREE.MathUtils.degToRad(VFOV / 2)), ZFAR = 6000;
// yh: horizon row, zn: depth of the bottom row, fx: horizontal focus for tall screens (0..1), sun: sun position (px)
// move: where the camera goes by the end of the scene [right, up, forward] in scene units, roll: banking
const SC = [
  { id: 1, yh: 222, zn: 170, fx: 0.6,  sun: [955, 207], move: [9, -20, 72],  yaw: -0.03,  roll: 0.02,   p: [0, 0.19] },
  { id: 2, yh: 205, zn: 110, fx: 0.56, sun: [755, 192], move: [6, -10, 50],  yaw: 0.03,   roll: -0.02,  p: [0.07, 0.38] },
  { id: 3, yh: 218, zn: 90,  fx: 0.54, sun: [685, 207], move: [5, -8, 40],   yaw: -0.03,  roll: 0.02,   p: [0.24, 0.6] },
  { id: 4, yh: 290, zn: 7,   fx: 0.46, sun: [738, 270], move: [0.2, -0.2, 4.2], yaw: 0.03, roll: 0.02,  p: [0.44, 0.84] },
  { id: 5, yh: 380, zn: 7,   fx: 0.42, sun: [650, 345], move: [0.0, 0.1, 4.0], yaw: -0.015, roll: -0.015, p: [0.66, 1.0] }
];
const MOBILE = small && tier !== 'high';
const loader = new THREE.TextureLoader();
const tex = (src, srgb = true) => { const t = loader.load(src); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; return t; };

const U = { uTime: { value: 0 } };
const landVS = `
  uniform sampler2D tData; uniform float uYh, uZn, uF;
  varying vec2 vUv; varying float vDisp; varying vec3 vView;
  const float IW = ${IW}.0, IH = ${IH}.0, ZFAR = ${ZFAR}.0;
  void main(){
    vec2 uv = position.xy;                        // 0..1 inside the photo, beyond it the apron
    float y = uv.y * IH;
    vec2 cuv = clamp(uv, vec2(0.001), vec2(0.999));
    float d = texture2D(tData, vec2(cuv.x, 1.0-cuv.y)).r;
    if(uv.y > 1.0) d *= max(y - uYh, 1.0) / (IH - 1.0 - uYh);      // the ground keeps going below the frame
    float zn = uZn * 0.9;
    float z = 1.0 / (d * (1.0/zn - 1.0/ZFAR) + 1.0/ZFAR);
    vec3 p = vec3((uv.x*IW - IW*0.5)/uF * z, -(y - IH*0.5)/uF * z, -z);
    vUv = uv; vDisp = d;
    vec4 mv = modelViewMatrix * vec4(p,1.0); vView = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const NOISE = `
  float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p*=2.07; a*=.5; } return s; }`;
const landFS = `
  uniform sampler2D tCol; uniform sampler2D tData; uniform float uTime; uniform float uFade; uniform float uYh; uniform vec2 uSun; uniform vec3 uMist; uniform float uSpeed; uniform sampler2D tLine; uniform float uTrail; uniform float uGrade; uniform float uGlow;
  varying vec2 vUv; varying float vDisp; varying vec3 vView;
  const float IW = ${IW}.0, IH = ${IH}.0;
  ${NOISE}
  void main(){
    vec2 uv = vUv;
    vec2 cuv = clamp(uv, vec2(0.001), vec2(0.999));
    vec4 dat = texture2D(tData, vec2(cuv.x, 1.0-cuv.y));
    float land = uv.y > 1.0 ? 1.0 : dat.b;
    float water = uv.y > 1.0 ? 1.0 : dat.g;
    // depth-ordered hand-off between scenes: far parts appear (and leave) first
    float a = smoothstep(0.0, 0.22, uFade*1.35 - (1.0 - vDisp)*0.0 - vDisp*0.35);
    if(land < 0.01 || a < 0.002) discard;
    // the river: the current pulls the surface toward the camera, from the vanishing point outward
    vec2 px = uv*vec2(IW,IH); vec2 vp = vec2(uSun.x, uYh);
    vec2 dir = normalize(px - vp + vec2(0.0, 1.0));
    float near = clamp(vDisp, 0.0, 1.0);
    float t = uTime*(0.55 + uSpeed*1.6);
    vec2 q = vec2(dot(px - vp, vec2(dir.y,-dir.x)), length(px - vp)) / (6.0 + 90.0*near*near);
    float r1 = fb(q*vec2(1.0,0.35) - vec2(0.0, t*1.2));
    float r2 = fb(q*vec2(2.3,0.8) + vec2(3.1, -t*2.1));
    vec2 off = (vec2(r1, r2) - 0.5) * (0.6 + 9.0*near*near) / vec2(IW, IH) * water;
    off += dir * (r1-0.5) * 6.0 * near * water / vec2(IW,IH);
    vec2 tu = uv + off; vec3 c = texture2D(tCol, vec2(tu.x, 1.0-tu.y)).rgb;
    // glints on the sun's path and wherever the photo's water is already bright
    float lum = dot(c, vec3(0.3,0.59,0.11));
    float spark = pow(n2(q*vec2(3.0,1.2)*3.0 - vec2(0.0,t*4.0)), 14.0) * smoothstep(0.45, 0.9, lum) * water;
    float path = exp(-pow((px.x - uSun.x)/ (60.0 + 260.0*near), 2.0)) * water;
    c += vec3(1.0,0.78,0.5) * spark * (0.6 + 1.6*path);
    // dusk grade (the storyboard's blue hour): shadows go cool, the sun and its glow stay warm
    { float l = dot(c, vec3(0.3,0.59,0.11));
      vec3 dusk = c*vec3(0.58,0.72,1.0)*0.86 + vec3(0.0,0.015,0.05)*(1.0-l);
      dusk = mix(dusk, c, smoothstep(0.5,0.95,l));
      c = mix(c, dusk, uGrade); }
    // the river glows blue, with soft moving light in the current
    if(uGlow > 0.001 && water > 0.01){
      float sh = fb(q*vec2(0.8,0.3) - vec2(0.0, t*0.8));
      c += vec3(0.08,0.32,0.85) * water * uGlow * (0.16 + 0.22*smoothstep(0.5,0.92,sh)) * smoothstep(uYh+4.0, uYh+80.0, px.y);
    }
    // a thin light trail riding the current, weaving down the middle of the river toward the camera
    if(uTrail > 0.001 && water > 0.01){
      vec2 ln = texture2D(tLine, vec2(0.5, 1.0 - clamp(uv.y, 0.0, 1.0))).rg;
      float cx = ln.r*IW, hw = max(ln.g*IW*0.5, 3.0);
      float wob = sin(px.y*0.012 + uTime*0.35)*0.32 + sin(px.y*0.031 - uTime*0.2)*0.1;
      float dx = (px.x - (cx + wob*hw)) / (1.2 + 7.0*near*near + 0.01*hw);
      float core = exp(-dx*dx);
      float flow = fract(px.y*0.0045/(0.2+near) - uTime*0.55);
      float dash = 0.35 + 0.65*smoothstep(0.0,0.5,flow)*smoothstep(1.0,0.6,flow);
      float fadeFar = smoothstep(uYh+6.0, uYh+60.0, px.y);
      c += vec3(0.35,0.62,1.0) * core * dash * fadeFar * water * uTrail * 1.3;
      c += vec3(0.25,0.5,1.0) * exp(-dx*dx*0.08) * 0.12 * fadeFar * water * uTrail;
    }
    // drifting mist in the valley, thickest around the horizon
    float mband = exp(-pow((px.y - uYh - 70.0)/110.0, 2.0)) * (1.0 - near);
    float m = smoothstep(0.42, 0.9, fb(px*vec2(0.004,0.012) + vec2(uTime*0.012, 0.0))) * mband;
    c = mix(c, uMist, m*0.35);
    // tear guard: where the depth jumps between neighbouring pixels (tree tops against the sky) the mesh
    // would stretch into streaks as the camera moves. Fade those fragments out and let the sky show through.
    float keep = 1.0 - smoothstep(0.018, 0.06, fwidth(vDisp));
    if(keep < 0.02) discard;
    gl_FragColor = vec4(c, a*smoothstep(0.0,1.0,land)*keep);
    #include <colorspace_fragment>
  }`;
const skyFS = `
  uniform sampler2D tSky; uniform float uTime; uniform float uFade; uniform float uGrade;
  varying vec2 vUv;
  ${NOISE}
  void main(){
    vec2 uv = vUv;
    vec2 w = vec2(fb(uv*vec2(3.0,6.0) + vec2(uTime*0.02,0.0)), fb(uv*vec2(3.0,6.0)+vec2(5.2,uTime*0.015))) - 0.5;
    uv += w*0.0025*smoothstep(0.45,1.0,uv.y);   // clouds breathe in place; no sideways drift, so the sky never slides behind the trees or wraps
    vec3 c = texture2D(tSky, uv).rgb;
    c = mix(c, c*vec3(0.82,0.86,1.06), uGrade*0.6);
    gl_FragColor = vec4(c, smoothstep(0.0, 0.25, uFade));
    #include <colorspace_fragment>
  }`;

function buildScene(cfg) {
  const g = new THREE.Group(); g.visible = false;
  const res = MOBILE ? '-m' : '';
  const col = tex(`/preview/river/scene/s${cfg.id}${res}.webp`), dat = tex(`/preview/river/scene/s${cfg.id}-data.png`, false), sky = tex(`/preview/river/scene/s${cfg.id}-sky.webp`);
  dat.minFilter = THREE.LinearFilter; dat.generateMipmaps = false;
  const lineT = tex(`/preview/river/scene/s${cfg.id}-line.png`, false); lineT.minFilter = THREE.LinearFilter; lineT.generateMipmaps = false;
  // sky plate, far away, oversized so parallax and screen shapes never show its edge
  const zs = ZFAR * 0.92, sw = IW / F * zs, sh = IH / F * zs;
  const skyMat = new THREE.ShaderMaterial({ uniforms: { tSky: { value: sky }, uTime: U.uTime, uFade: { value: 0 }, uGrade: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = (uv - 0.5)*1.6 + 0.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: skyFS });
  const skyM = new THREE.Mesh(new THREE.PlaneGeometry(sw * 1.6, sh * 1.6), skyMat); skyM.position.set(0, 0, -zs); skyM.renderOrder = 0; g.add(skyM);
  // land mesh (positions are photo uv; the vertex shader places them in 3D)
  const nx = MOBILE ? 180 : 300, ny = MOBILE ? 130 : 210, u0 = -0.18, u1 = 1.18, v0 = -0.02, v1 = 1.9;
  const pos = new Float32Array((nx + 1) * (ny + 1) * 3), idx = [];
  for (let j = 0; j <= ny; j++) { const tv = j / ny, v = v0 + (v1 - v0) * (tv < 0.62 ? tv / 0.62 * (1.0 - v0) / (v1 - v0) : (1.0 - v0) / (v1 - v0) + (tv - 0.62) / 0.38 * (v1 - 1.0) / (v1 - v0));
    for (let i = 0; i <= nx; i++) { const k = (j * (nx + 1) + i) * 3; pos[k] = u0 + (u1 - u0) * i / nx; pos[k + 1] = v0 + (v1 - v0) * v; pos[k + 2] = 0; } }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const landMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true,
    uniforms: { tCol: { value: col }, tData: { value: dat }, uTime: U.uTime, uFade: { value: 0 }, uYh: { value: cfg.yh }, uZn: { value: cfg.zn }, uF: { value: F },
      uSun: { value: new THREE.Vector2(cfg.sun[0], cfg.sun[1]) }, uMist: { value: new THREE.Color(0xf2b27a) }, uSpeed: { value: 0 }, tLine: { value: lineT }, uTrail: { value: 0 }, uGrade: { value: 0 }, uGlow: { value: 0 } },
    vertexShader: landVS, fragmentShader: landFS });
  const land = new THREE.Mesh(geo, landMat); land.frustumCulled = false; land.renderOrder = 1; g.add(land);
  cfg.g = g; cfg.skyMat = skyMat; cfg.landMat = landMat; cfg.skyTex = sky;
  return g;
}
const scenes = SC.map(c => { const s = new THREE.Scene(); s.add(buildScene(c)); c.scene = s; return c; });
const camera = new THREE.PerspectiveCamera(VFOV, 1, 0.05, ZFAR * 1.2);

/* ---------------- devices (laptop + phone with real client sites), drawn over the scene ---------------- */
const devScene = new THREE.Scene();
devScene.add(new THREE.HemisphereLight(0xeef2ff, 0x1b2230, 0.35));
const key = new THREE.DirectionalLight(0xfff0e0, 1.2); key.position.set(3, 4, 2); devScene.add(key);
const rim = new THREE.DirectionalLight(0x9ec5ff, 1.1); rim.position.set(-4, 2, -3); devScene.add(rim);
const shots = ['/img/hero/cypher.webp', '/img/hero/ghost.webp', '/img/hero/chefnerd.webp', '/img/hero/tinyapp.webp'].map(src => { const t = loader.load(src, tt => { if (tt.userData.fit) tt.userData.fit(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
function rrect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function slab(w, h, depth, r, mat) { const g = new THREE.ExtrudeGeometry(rrect(w, h, r), { depth, bevelEnabled: true, bevelThickness: depth * 0.25, bevelSize: Math.min(r * 0.4, depth * 0.4), bevelSegments: 4, curveSegments: 10 }); g.center(); return new THREE.Mesh(g, mat); }
const alu = new THREE.MeshPhysicalMaterial({ color: 0xe3e4e6, metalness: 1, roughness: 0.32, envMapIntensity: 1.0 });
const darkAlu = new THREE.MeshPhysicalMaterial({ color: 0x3a3c40, metalness: 1, roughness: 0.28, envMapIntensity: 1.0 });
const glass = new THREE.MeshPhysicalMaterial({ color: 0x050608, metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });
const devices = new THREE.Group(); devices.visible = false; devScene.add(devices);   // device mockups are real frame images in the page now, not a 3D imitation
const laptop = new THREE.Group();
const base = slab(3.2, 2.2, 0.09, 0.12, alu); base.rotation.x = -Math.PI / 2; laptop.add(base);
const kbTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 400; const g = c.getContext('2d');
  g.fillStyle = '#c9cbcf'; g.fillRect(0, 0, 1024, 400);
  const rows = [[14, 1], [14, 1], [13, 1], [12, 1], [12, 1]], kw = 1024 / 14.6; let y = 10;
  rows.forEach(([n], r) => { const h = r === 0 ? 38 : 66; let x = 10; for (let i = 0; i < n; i++) { const w = (r === 4 && i === 5) ? kw * 4.4 : (i === n - 1 && r > 0 && r < 4 ? kw * 1.6 + (r - 1) * kw * 0.35 : kw - 6);
      g.fillStyle = '#16171a'; g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill(); x += w + 6; if (x > 1010) break; } y += h + 8; });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const kb = new THREE.Mesh(new THREE.PlaneGeometry(2.78, 1.08), new THREE.MeshStandardMaterial({ map: kbTex, roughness: 0.6, metalness: 0.3 })); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.071, -0.36); laptop.add(kb);
const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.72), new THREE.MeshPhysicalMaterial({ color: 0xd2d4d8, metalness: 1, roughness: 0.18 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.07, 0.6); laptop.add(pad);
const lid = new THREE.Group(); lid.position.set(0, 0.05, -1.08); laptop.add(lid);
const lidBody = slab(3.2, 2.1, 0.05, 0.12, alu); lidBody.position.set(0, 1.05, -0.05); lid.add(lidBody);
const bezel = new THREE.Mesh(new THREE.ShapeGeometry(rrect(3.12, 2.04, 0.1), 10), glass); bezel.position.set(0, 1.05, 0.004); lid.add(bezel);
const screenMat = new THREE.MeshBasicMaterial({ map: shots[0], toneMapped: false });
const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.98, 1.86), screenMat); screen.position.set(0, 1.04, 0.009); lid.add(screen);
const notch = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.34, 0.07, 0.03), 6), new THREE.MeshBasicMaterial({ color: 0x050506 })); notch.position.set(0, 1.96, 0.011); lid.add(notch);
// cover-fit each screenshot to the 16:10 screen
shots.forEach(t => { const fit = () => { const ia = t.image.width / t.image.height, sa = 2.98 / 1.86; if (ia > sa) { t.repeat.set(sa / ia, 1); t.offset.set((1 - sa / ia) / 2, 0); } else { t.repeat.set(1, ia / sa); t.offset.set(0, 1 - ia / sa); } t.needsUpdate = true; }; if (t.image) fit(); else t.onUpdate = null; t.userData.fit = fit; });
const phone = new THREE.Group();
phone.add(slab(0.78, 1.62, 0.07, 0.13, darkAlu));
const pGlass = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.76, 1.6, 0.12), 10), glass); pGlass.position.z = 0.058; phone.add(pGlass);
const pTex = shots[3].clone(); pTex.repeat.set(0.46 * 417 / 720 * 1.0, 1); pTex.offset.set(0.02, 0); pTex.needsUpdate = true;
const pScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.52), new THREE.MeshBasicMaterial({ map: pTex, toneMapped: false })); pScreen.position.z = 0.061; phone.add(pScreen);
const island = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.2, 0.06, 0.03), 6), new THREE.MeshBasicMaterial({ color: 0x000000 })); island.position.set(0, 0.69, 0.063); phone.add(island);
const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.6, 96), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { opacity: { value: 0 }, uTime: U.uTime },
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 vP; uniform float opacity; uniform float uTime; void main(){ float r = length(vP); float a = exp(-pow((r-2.0)/0.12,2.))*0.9 + exp(-pow((r-2.0)/0.5,2.))*0.25; a *= 0.75 + 0.25*sin(atan(vP.y,vP.x)*3.0 + uTime*1.5); gl_FragColor = vec4(vec3(0.35,0.65,1.0)*a*opacity, a*opacity); }` }));
ring.rotation.x = -Math.PI / 2; ring.scale.set(1.25, 0.7, 1); ring.position.set(0.4, -0.66, 0.1);
Object.defineProperty(ring.material, 'opacity', { get() { return this.uniforms.opacity.value; }, set(v) { if (this.uniforms) this.uniforms.opacity.value = v; } });
devices.add(laptop, phone, ring);
const devCam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
// reflections on the metal and glass come from the sunset sky itself
const pmrem = new THREE.PMREMGenerator(renderer);
{ const st = new THREE.Scene(); st.background = new THREE.Color(0x9aa0a8);
  const box = (w, h, x, y, z, ry, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
  box(14, 4, 0, 9, 0, 0, 0xffffff); box(6, 10, -10, 2, 4, 0, 0xdfe6f0); box(6, 10, 10, 2, 4, 0, 0xffe9d6); box(18, 3, 0, 1, -10, 0, 0xc7d2e0); box(30, 30, 0, -10, 0, 0, 0x5b6068);
  devScene.environment = pmrem.fromScene(st, 0.03).texture; }

/* ---------------- under the surface: security infrastructure ---------------- */
const under = new THREE.Scene();
under.fog = new THREE.FogExp2(0x0d3c46, 0.055);
under.background = new THREE.Color(0x0d3c46);
const uCam = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
{
  under.add(new THREE.HemisphereLight(0x9fe3f0, 0x0a1a20, 1.6)); { const d = new THREE.DirectionalLight(0xbff3ff, 1.4); d.position.set(1, 8, 2); under.add(d); }
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x2a3440, metalness: 0.6, roughness: 0.42 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x3b6fd6, transparent: true, opacity: 0.55 }), ledMat2 = new THREE.MeshBasicMaterial({ color: 0x9fdcf5, transparent: true, opacity: 0.8 });
  const rack = new THREE.BoxGeometry(1.6, 4.2, 1.2), blade = new THREE.BoxGeometry(0.9, 0.012, 0.01);
  const N = 14, racks = new THREE.InstancedMesh(rack, rackMat, N * 2), leds = new THREE.InstancedMesh(blade, ledMat, N * 2 * 18), leds2 = new THREE.InstancedMesh(blade, ledMat2, N * 2 * 4);
  const m = new THREE.Matrix4(); let li = 0, l2 = 0;
  const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let row = 0; row < 2; row++) for (let i = 0; i < N; i++) {
    const x = (row ? 1 : -1) * 3.2, z = -i * 3.0; m.makeTranslation(x, 0, z); racks.setMatrixAt(row * N + i, m);
    for (let b = 0; b < 18; b++) { const y = -1.7 + b * 0.2, fx = x + (row ? -0.81 : 0.81); const mm = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(fx, y, z);
      if (hsh(i * 3.1 + row, b) > 0.9 && l2 < N * 8) leds2.setMatrixAt(l2++, mm); else if (hsh(b, i + row * N) > 0.55) leds.setMatrixAt(li++, mm); }
  }
  leds.count = li; leds2.count = l2; under.add(racks, leds, leds2);
  const lineMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aT; varying float vT; void main(){ vT=aT; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying float vT; uniform float uTime; void main(){ float p = fract(vT*0.16 - uTime*0.5); float pulse = smoothstep(0.93,1.,p); gl_FragColor = vec4(vec3(0.25,0.6,1.)*(0.1+pulse*1.8), 0.4+pulse*0.6); }` });
  const lp = [], lt = [];
  for (let i = 0; i < N; i++) { const z = -i * 3.0; lp.push(-2.4, 2.3, z, 2.4, 2.3, z, -2.4, -2.05, z, 2.4, -2.05, z); lt.push(i * 2, i * 2 + 8, i * 2 + 3, i * 2 + 11); }
  for (const x of [-2.4, 2.4]) { lp.push(x, 2.3, 3, x, 2.3, -44); lt.push(0, 47); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('aT', new THREE.Float32BufferAttribute(lt, 1));
  under.add(new THREE.LineSegments(lg, lineMat));
  // sunlight coming down through the surface
  const rayMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uTime; void main(){ float s = sin(vUv.x*40.0 + uTime*0.6)*0.5+0.5; s *= sin(vUv.x*17.0 - uTime*0.4)*0.5+0.5; float a = s*s*smoothstep(0.0,0.9,vUv.y)*0.10; gl_FragColor = vec4(vec3(0.6,0.95,1.0)*a, a); }` });
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), rayMat); r.position.set(0, 3, -6 - i * 9); r.rotation.set(0, (i % 2 ? 0.4 : -0.4), 0.25); under.add(r); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 80), new THREE.MeshStandardMaterial({ color: 0x2a3326, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.15, -20); under.add(floor);
}
const underRT = new THREE.WebGLRenderTarget(4, 4), mainRT = new THREE.WebGLRenderTarget(4, 4);
const compMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: mainRT.texture }, tB: { value: underRT.texture }, uLine: { value: -1 }, uTime: U.uTime, uAsp: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D tA; uniform sampler2D tB; uniform float uLine; uniform float uTime; varying vec2 vUv;
    void main(){
      float wave = sin(vUv.x*14.0 + uTime*2.2)*0.012 + sin(vUv.x*31.0 - uTime*3.1)*0.006;
      float d = vUv.y - (uLine + wave);
      vec2 refr = vUv + vec2(sin(vUv.y*40.0+uTime*2.0), cos(vUv.x*30.0+uTime*1.7))*0.004*smoothstep(0.0,-0.3,d);
      vec3 a = texture2D(tA, vUv).rgb, b = texture2D(tB, refr).rgb;
      float k = smoothstep(0.004, -0.004, d);
      vec3 c = mix(a, b, k);
      c += vec3(0.7,0.9,1.0) * exp(-abs(d)*260.0) * 0.35 * step(-1.0, uLine);   // the bright meniscus at the waterline
      // natural finish: lift the blacks and ease the contrast and saturation a little, so it reads as a photograph
      float lum = dot(c, vec3(0.3,0.59,0.11));
      c = mix(vec3(lum), c, 0.92);
      c = c*0.90 + vec3(0.075,0.08,0.09);
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }`, depthTest: false, depthWrite: false });
const comp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat); comp.frustumCulled = false;
const compScene = new THREE.Scene(); compScene.add(comp); const compCam = new THREE.Camera();

/* ---------------- scroll -> journey ---------------- */
const stops = [...document.querySelectorAll('[data-rv]')];
let anchors = [[0, 0], [1, 1]];
function measure() {
  const sy = scrollY, max = Math.max(1, doc.scrollHeight - innerHeight), a = [[0, 0]];
  stops.forEach(el => { const r = el.getBoundingClientRect(); a.push([Math.min(max, Math.max(0, r.top + sy + r.height / 2 - innerHeight / 2)), parseFloat(el.dataset.rv)]); });
  a.push([max, 1]); a.sort((x, y) => x[0] - y[0]); anchors = a.filter((v, i) => i === 0 || v[0] > a[i - 1][0]);
}
function scrollToP(y) { for (let i = 1; i < anchors.length; i++) if (y <= anchors[i][0]) { const [y0, p0] = anchors[i - 1], [y1, p1] = anchors[i]; return p0 + (p1 - p0) * (y - y0) / Math.max(1, y1 - y0); } return 1; }
const stopP = id => { const el = document.querySelector(`[data-rv][data-id="${id}"]`); return el ? parseFloat(el.dataset.rv) : null; };
const P_DEV = stopP('devices') ?? 0.22, P_SEC = stopP('security') ?? 0.42;
let target = 0, cur = 0, vel = 0;
const onScroll = () => { target = reduce ? 0 : scrollToP(scrollY); };
addEventListener('scroll', onScroll, { passive: true });
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

/* fit the photo to the screen like background-size: cover, and keep the river in frame on tall screens */
let aspect = 1;
function placeCamera(c, lp, time) {
  const a = IW / IH;
  camera.fov = aspect >= a ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(VFOV / 2)) * a / aspect)) : VFOV;
  camera.aspect = aspect; camera.updateProjectionMatrix();
  // tall screens: turn toward the scene's focus so the river stays in frame (never past the photo's edge)
  const visPx = Math.min(IW, aspect * IH), room = (IW - visPx) / 2;
  const shiftPx = THREE.MathUtils.clamp((c.fx - 0.5) * IW, -room, room), turn = -Math.atan(shiftPx / F);
  const e = ease(lp), fwd = c.move[2] * e;
  const pitchComp = (IH / 2 - c.yh) / F;                     // fly level with the land, not along the photo's tilted axis
  camera.position.set(c.move[0] * e + Math.sin(time * 0.35) * c.zn * 0.004, c.move[1] * e + pitchComp * fwd + Math.sin(time * 0.5) * c.zn * 0.003, -fwd);
  camera.rotation.set(0, c.yaw * e + turn, c.roll * Math.sin(e * Math.PI) + Math.sin(time * 0.3) * 0.004);
  camera.updateMatrixWorld();
}

/* ---------------- size ---------------- */
function resize() {
  const w = innerWidth, h = innerHeight; aspect = w / h;
  renderer.setSize(w, h, false);
  const pw = Math.floor(w * DPR), ph = Math.floor(h * DPR);
  mainRT.setSize(pw, ph); underRT.setSize(Math.floor(pw * 0.6), Math.floor(ph * 0.6));
  uCam.aspect = aspect; uCam.updateProjectionMatrix(); devCam.aspect = aspect; devCam.updateProjectionMatrix();
  measure(); onScroll();
}
addEventListener('resize', resize);
new ResizeObserver(() => { measure(); onScroll(); }).observe(document.body);
resize(); cur = target;

/* ---------------- frame ---------------- */
function drawScenes(time, toTarget) {
  renderer.setRenderTarget(toTarget); renderer.setClearColor(0x0b1220, 1); renderer.clear();
  // the scenes active at this point of the journey, far-first hand-off between neighbours
  for (let i = 0; i < SC.length; i++) {
    const c = SC[i], [p0, p1] = c.p, nx = SC[i + 1];
    if (cur < p0 - 0.001 || cur > p1 + 0.001) { c.g.visible = false; continue; }
    const lp = (cur - p0) / (p1 - p0);
    const fadeIn = i === 0 ? 1 : sstep(p0, p0 + (SC[i - 1].p[1] - p0), cur);
    c.g.visible = true;
    c.landMat.uniforms.uFade.value = fadeIn; c.skyMat.uniforms.uFade.value = fadeIn;
    c.landMat.uniforms.uSpeed.value = Math.min(1, Math.abs(vel) * 18);
    const grade = 0.0;   // natural colour: no blue-hour grade
    c.landMat.uniforms.uGrade.value = grade; c.skyMat.uniforms.uGrade.value = grade;
    c.landMat.uniforms.uGlow.value = 0.0;   // no added blue glow on the water
    c.landMat.uniforms.uTrail.value = 0.3 * sstep(0.04, 0.14, cur) * (1 - sstep(0.8, 0.95, cur));
    placeCamera(c, i === 0 ? lp : lp, time);
    renderer.clearDepth();
    renderer.render(c.scene, camera);
  }
}
function drawDevices(time) {
  const dl = (cur - (P_DEV - 0.075)) / 0.15;
  if (dl < -0.05 || dl > 1.05) return;
  const e = sstep(0, 0.4, dl), x = 1 - sstep(0.65, 1, dl), wide = aspect > 1.1;
  devices.position.set(0, -0.35 - (1 - e) * 1.4 + (1 - x) * 1.0, -(wide ? 8.2 : 9.5));
  devices.scale.setScalar((wide ? 0.8 : 0.6) * (0.86 + 0.14 * e) * e * x + 0.0001);
  devices.position.x = wide ? 0.75 : 0;
  ring.material.opacity = 0.9 * e * x;
  laptop.position.set(wide ? -0.6 : 0, -0.6, 0); laptop.rotation.set(0.5 - 0.1 * e, (1 - e) * 1.2 - 0.3 + Math.sin(time * 0.4) * 0.03, 0);
  lid.rotation.x = 1.5 - 1.78 * sstep(0.1, 0.46, dl);
  phone.position.set(wide ? 2.3 : 1.1, 0.1 + Math.sin(time * 0.9) * 0.05, 1.2 - (1 - e) * 2.5); phone.rotation.set(0.05, -0.38 - (1 - e) * 0.9, 0.03);
  const shot = Math.min(2, Math.floor(sstep(0.1, 0.9, dl) * 3)); if (screenMat.map !== shots[shot]) screenMat.map = shots[shot];
  renderer.clearDepth(); renderer.render(devScene, devCam);
}
let last = performance.now(), running = true, shown = false;
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(loop); } });
function loop(now) {
  if (!running) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const prev = cur; cur += (target - cur) * (1 - Math.exp(-dt * (reduce ? 60 : 4.2))); vel = (cur - prev) / Math.max(dt, 0.001) * 0.016;
  const time = now / 1000; U.uTime.value = time;
  // the dive: the waterline rises over the screen, then falls away as we surface
  const dive = 0 * sstep(P_SEC - 0.03, P_SEC - 0.008, cur) * (1 - sstep(P_SEC + 0.008, P_SEC + 0.03, cur));
  if (dive > 0.001) {
    drawScenes(time, mainRT);
    const dl = (cur - P_SEC + 0.03) / 0.06;
    uCam.position.set(Math.sin(time * 0.3) * 0.15, 0.4 + Math.sin(time * 0.5) * 0.08, 6 - dl * 30); uCam.rotation.set(-0.06, 0, Math.sin(time * 0.4) * 0.01);
    renderer.setRenderTarget(underRT); renderer.setClearColor(0x0d3c46, 1); renderer.clear(); renderer.render(under, uCam);
    compMat.uniforms.uLine.value = THREE.MathUtils.lerp(-0.1, 1.15, dive);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(compScene, compCam);
  } else {
    drawScenes(time, null);
  }
  renderer.setRenderTarget(null);
  if (!shown) { shown = true; doc.classList.add('rv-ready'); }
  if (!reduce) requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
if (reduce) { addEventListener('resize', () => requestAnimationFrame(loop)); setTimeout(() => requestAnimationFrame(loop), 1500); }
window.__rv = { get p() { return cur; }, get target() { return target; }, setP(v) { target = cur = v; }, snap() { cur = target; } };
}
