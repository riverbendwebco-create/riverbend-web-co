/* Expert Lawns preview: one commercial property, rendered in real 3D, that moves through the year.
   Pure three.js (vendored, MIT). Everything is procedural: no external models or textures. */
import * as THREE from './vendor/three.module.min.js';

const V3 = THREE.Vector3;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- month tables (Jan..Dec) ---------- */
const col = h => new THREE.Color(h);
const T = {
  snow:     [1, .95, .35, 0, 0, 0, 0, 0, 0, 0, .3, .85],
  snowfall: [.9, .8, .25, 0, 0, 0, 0, 0, 0, 0, .3, .9],
  leaf:     [0, 0, 0, .34, .9, 1, 1, 1, .95, .8, .08, 0],
  rain:     [0, 0, .25, .8, .45, 0, 0, 0, 0, 0, .1, 0],
  leafFall: [0, 0, 0, 0, 0, 0, 0, 0, .25, 1, .5, 0],
  mow:      [0, 0, 0, .5, 1, 1, 1, 1, 1, .7, 0, 0],
  truck:    [1, 1, .4, 0, 0, 0, 0, 0, 0, 0, .5, 1],
  cloud:    [.85, .75, .6, .55, .35, .25, .2, .25, .35, .55, .75, .85],
  sunEl:    [15, 20, 28, 38, 47, 53, 51, 44, 35, 26, 18, 13],
  grass:    ['#74815a', '#74815a', '#7c8a56', '#5fae3b', '#43a038', '#33903a', '#2f8736', '#318a37', '#3f8d38', '#6f8c3c', '#7b8650', '#74815a'].map(col),
  leafA:    ['#6b7a4a', '#6b7a4a', '#6b7a4a', '#a9d25a', '#62ad3d', '#34803a', '#2d7634', '#2f7a36', '#789c33', '#d8842a', '#a95a1f', '#6b7a4a'].map(col),
  leafB:    ['#6b7a4a', '#6b7a4a', '#6b7a4a', '#8fc24a', '#4f9a35', '#256d2f', '#226329', '#26692f', '#a3a83a', '#bf4f1f', '#8a4818', '#6b7a4a'].map(col),
};
/* sky anchors by season: winter(Jan), spring(mid Apr), summer(mid Jul), fall(mid Oct) */
const ANCH = [
  { m: 0.5,  top: col('#7d93ad'), hor: col('#d9e2ec'), sun: col('#dfe9ff'), I: 2.1, env: .75 },
  { m: 3.5,  top: col('#5f9bd8'), hor: col('#cfe4f3'), sun: col('#fff1dc'), I: 3.0, env: .95 },
  { m: 6.5,  top: col('#3b7fd4'), hor: col('#bfdcf1'), sun: col('#fff4e2'), I: 3.5, env: 1.0 },
  { m: 9.5,  top: col('#6f97c4'), hor: col('#f0d7b0'), sun: col('#ffc88a'), I: 3.0, env: .9 },
];
function sample(arr, m) {
  const i = Math.floor(m) % 12, j = (i + 1) % 12, f = sstep(0, 1, m - Math.floor(m));
  const a = arr[i], b = arr[j];
  return a.isColor ? a.clone().lerp(b, f) : a * (1 - f) + b * f;
}
function anchor(m) {
  let k = 0; for (let i = 0; i < 4; i++) if (m >= ANCH[i].m) k = i;
  const a = ANCH[k], b = ANCH[(k + 1) % 4];
  let span = b.m - a.m; if (span <= 0) span += 12;
  let d = m - a.m; if (d < 0) d += 12;
  const f = sstep(0, 1, d / span);
  return { top: a.top.clone().lerp(b.top, f), hor: a.hor.clone().lerp(b.hor, f), sun: a.sun.clone().lerp(b.sun, f), I: a.I + (b.I - a.I) * f, env: a.env + (b.env - a.env) * f };
}

/* ---------- camera poses ---------- */
export const CAM = {
  hero:    { p: [9, 5.4, 46], t: [-14, 4.6, -6], fov: 36 },
  explore: { p: [-30, 5.2, 30], t: [-15, 3.4, -1], fov: 42 },
};

/* ---------- shared shader uniforms ---------- */
const U = {
  uTime: { value: 0 }, uSnow: { value: 0 }, uStripe: { value: 1 }, uWeed: { value: 0 }, uLeaf: { value: 1 },
  uPlowX: { value: -40 }, uWet: { value: 0 }, uWind: { value: 1 }, uGrassH: { value: 1 },
  uGrassA: { value: new THREE.Color('#2f8736') }, uLeafA: { value: new THREE.Color('#2d7634') }, uLeafB: { value: new THREE.Color('#226329') },
};

const GLSL_HEAD = `
uniform float uTime,uSnow,uStripe,uWeed,uLeaf,uPlowX,uWet,uWind;
uniform vec3 uGrassA,uLeafA,uLeafB;
varying vec3 vWP; varying vec3 vWN; varying float vR;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
float stripeF(float z){float s=abs(fract(z/3.6)-.5)*2.;return smoothstep(.35,.65,s);}
`;
const LOT = 'vec4(-28.,-4.6,20.,6.5)'; // x0,z0,x1,z1

const FRAG = {
  grass: `
    vec2 p=vWP.xz; float n1=fbm(p*.18),n2=fbm(p*1.6),n3=vn(p*14.);
    vec3 g=uGrassA*(.74+.55*n1); g*=.9+.2*n2; g*=.94+.12*n3;
    g*=1.+(stripeF(p.y)-.5)*.36*uStripe;
    float wp=smoothstep(.5,.72,fbm(p*.9+7.))*uWeed;
    g=mix(g,vec3(.52,.6,.28)*(.9+.2*n3),wp*.65);
    g=mix(g,vec3(.5,.43,.25),smoothstep(.6,.8,fbm(p*.35+3.))*uWeed*.55);
    float sn=clamp(uSnow*smoothstep(.2,.5,fbm(p*.35)+uSnow*.55),0.,1.);
    g=mix(g,vec3(.9,.93,.98)*(.95+.07*n3),sn);
    diffuseColor.rgb=g;`,
  lot: `
    vec2 q=vWP.xz; float n=fbm(q*2.),n2=vn(q*22.);
    vec3 a=vec3(.12,.13,.14)*(.78+.55*n)*(.9+.2*n2);
    float inx=fract((q.x+28.)/2.8);
    float stall=(1.-smoothstep(0.,.04,inx))*step(-4.5,q.y)*step(q.y,-.2);
    stall+=(1.-smoothstep(0.,.05,abs(q.y+.2)))*step(-28.,q.x)*step(q.x,20.);
    a=mix(a,vec3(.8),clamp(stall,0.,1.)*.8*(.7+.3*n2));
    a*=1.-uWet*.4;
    float edge=min(min(q.x+28.,20.-q.x),min(q.y+4.6,6.5-q.y));
    float cleared=1.-smoothstep(uPlowX-1.2,uPlowX+.6,q.x);
    float keep=1.-smoothstep(.6,2.6,edge+n*1.6);
    float sn=uSnow*mix(1.,keep,cleared);
    sn=clamp(sn*smoothstep(.08,.4,n+uSnow*.75+.2),0.,1.);
    float salt=uSnow*cleared*(1.-keep)*.2*smoothstep(.3,.7,vn(q*3.));
    a=mix(a,vec3(.56,.57,.58),salt);
    a*=mix(1.,.8,cleared*uSnow*(1.-keep));
    diffuseColor.rgb=mix(a,vec3(.92,.95,1.),sn);`,
  walk: `
    vec2 q=vWP.xz; float n=fbm(q*3.),n2=vn(q*30.);
    vec3 a=vec3(.62,.63,.62)*(.84+.3*n)*(.94+.1*n2);
    float jx=1.-smoothstep(0.,.03,abs(fract(q.x/2.2)-.5)*2.-.94+.06);
    a*=1.-.18*clamp(jx,0.,1.);
    a*=1.-uWet*.3;
    float cleared=1.-smoothstep(uPlowX-1.2,uPlowX+.6,q.x);
    float sn=clamp(uSnow*(1.-cleared*.92)*smoothstep(.05,.4,n+uSnow*.7+.2),0.,1.);
    diffuseColor.rgb=mix(a,vec3(.92,.95,1.),sn);`,
  leaf: `
    float n=fbm(vWP.xz*1.7+vWP.y*1.3),n2=vn(vWP.xy*9.+vWP.zy*7.);
    vec3 c=mix(uLeafA,uLeafB,clamp(vR*.8+.25*n,0.,1.));
    c*=.5+.5*(vWN.y*.5+.5); c*=.78+.44*n2;
    diffuseColor.rgb=c; float sn=0.;`,
  ever: `
    float n=fbm(vWP.xz*2.+vWP.y*1.5),n2=vn(vWP.xy*10.+vWP.zy*8.);
    vec3 c=vec3(.022,.085,.05)*(.7+.7*n)*(.8+.4*n2);
    float sn=clamp(uSnow*smoothstep(.05,.6,vWN.y+.25*n-.05),0.,1.)*.95;
    diffuseColor.rgb=mix(c,vec3(.92,.95,1.),sn);`,
  wood: `
    float n=vn(vWP.xy*6.+vWP.zy*6.);
    vec3 c=vec3(.2,.15,.11)*(.7+.6*n);
    float sn=clamp(uSnow*smoothstep(.35,.85,vWN.y),0.,1.)*.9;
    diffuseColor.rgb=mix(c,vec3(.92,.95,1.),sn);`,
  mulch: `
    vec2 q=vWP.xz; float n=vn(q*18.),n2=fbm(q*3.);
    vec3 c=vec3(.16,.1,.07)*(.6+.8*n)*(.8+.4*n2);
    float sn=clamp(uSnow*(.9+.1*n),0.,1.);
    diffuseColor.rgb=mix(c,vec3(.9,.94,.98),sn);`,
  bank: `
    float n=vn(vWP.xz*6.+vWP.y*5.);
    diffuseColor.rgb=vec3(.9,.93,.98)*(.9+.1*n)*vec3(.99,.99,1.); float sn=1.;`,
};
function topSnow(k) { return `float sn=clamp(uSnow*smoothstep(.72,.95,vWN.y),0.,1.)*${k.toFixed(2)}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.99),sn);`; }

function makeMat(base, mode, opts = {}) {
  const m = base;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    let vInj = '';
    if (opts.leafVert) vInj = `
      float ls=smoothstep(aRnd*.35,aRnd*.35+.6,uLeaf);
      transformed*=ls;
      vec3 ip=vec3(instanceMatrix[3]);
      transformed+=vec3(sin(uTime*1.1+aRnd*6.3+ip.x*.2),0.,cos(uTime*.9+aRnd*5.+ip.z*.2))*.05*uWind*ls;
      vR=aRnd;`;
    if (opts.bankVert) vInj = `
      vec3 ip=vec3(instanceMatrix[3]);
      transformed*=smoothstep(ip.x-3.,ip.x,uPlowX)*smoothstep(.05,.45,uSnow);`;
    if (opts.swayVert) vInj = `
      vec3 ip=vec3(modelMatrix[3]);
      transformed.xz+=vec2(sin(uTime*.8+position.x*.5+position.z*.3),cos(uTime*.7+position.y*.2))*.035*uWind*clamp(position.y/6.,0.,1.);`;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_HEAD.replace(/uniform[^;]*;\n?/g, '').replace('varying float vR;', '') + (opts.leafVert ? 'attribute float aRnd;\n' : '') + 'varying float vR; uniform float uTime,uSnow,uPlowX,uLeaf,uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vInj}\n vec4 wp4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wp4=instanceMatrix*wp4;\n#endif\n wp4=modelMatrix*wp4; vWP=wp4.xyz;\n vec3 on=objectNormal;\n#ifdef USE_INSTANCING\n on=mat3(instanceMatrix)*on;\n#endif\n vWN=normalize(mat3(modelMatrix)*on);`);
    const colorCode = mode.startsWith('top') ? topSnow(parseFloat(mode.slice(3))) : (FRAG[mode] || 'float sn=0.;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + colorCode)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,sn); roughnessFactor*=1.-.55*uWet;');
  };
  m.customProgramCacheKey = () => mode + JSON.stringify(opts);
  return m;
}
const std = (color, r = .9, mt = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: mt, ...extra });

/* ---------- geometry helpers ---------- */
function mergeGeos(list) {
  const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
function addTube(a, b, r0, r1, out) {
  const dir = b.clone().sub(a).normalize();
  const up = Math.abs(dir.y) > .99 ? new V3(1, 0, 0) : new V3(0, 1, 0);
  const u = new V3().crossVectors(dir, up).normalize(), v = new V3().crossVectors(dir, u);
  const S = 6, base = out.pos.length / 3;
  for (let i = 0; i <= S; i++) {
    const ang = i / S * Math.PI * 2, n = u.clone().multiplyScalar(Math.cos(ang)).add(v.clone().multiplyScalar(Math.sin(ang)));
    for (const [pt, r] of [[a, r0], [b, r1]]) { const q = pt.clone().addScaledVector(n, r); out.pos.push(q.x, q.y, q.z); out.nor.push(n.x, n.y, n.z); }
  }
  for (let i = 0; i < S; i++) { const k = base + i * 2; out.idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
}
function mesh(geo, mat, cast = true, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
function box(w, h, d, mat, x = 0, y = 0, z = 0, cast = true) { const m = mesh(new THREE.BoxGeometry(w, h, d), mat, cast, true); m.position.set(x, y, z); return m; }
function cyl(rt, rb, h, mat, seg = 12) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); }

/* ================= createScene ================= */
export async function createScene(canvas, opts = {}) {
  const still = !!opts.still;
  const isSmall = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let level = opts.level != null ? opts.level : (isSmall || cores <= 4 ? 1 : 2);
  if (still) level = 3;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isSmall, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  } catch (e) { throw new Error('webgl'); }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = level > 0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .5, 600);
  scene.fog = new THREE.Fog('#cfe4f3', 80, 300);

  /* ---- sky dome + environment ---- */
  const skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uCloud: { value: .3 }, uTime: U.uTime };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uTop,uHor,uSunDir,uSunCol; uniform float uCloud,uTime;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
      void main(){ vec3 d=normalize(vD); float h=clamp(d.y,0.,1.);
        vec3 c=mix(uHor,uTop,pow(h,.5));
        float sd=max(dot(d,uSunDir),0.); c+=uSunCol*(pow(sd,90.)*1.2+pow(sd,7.)*.16);
        vec2 cp=d.xz/(d.y+.3)*.55+vec2(uTime*.004,0.);
        float cl=smoothstep(.46,.82,fbm(cp*2.2)+uCloud*.3)*smoothstep(0.,.2,d.y);
        vec3 cc=mix(uHor,vec3(1.),.72)*(1.-.28*uCloud);
        c=mix(c,cc,cl*.7);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const skyGeo = new THREE.SphereGeometry(400, 24, 16);
  const skyMesh = new THREE.Mesh(skyGeo, skyMat); skyMesh.renderOrder = -10; skyMesh.frustumCulled = false; scene.add(skyMesh);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(skyGeo, skyMat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null, envM = -99;
  function updateEnv(m) { if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, .02); scene.environment = envRT.texture; envM = m; }

  /* ---- lights ---- */
  const sun = new THREE.DirectionalLight('#fff4e2', 3.2);
  sun.castShadow = level > 0;
  const SH = level >= 2 ? 2048 : 1024;
  sun.shadow.mapSize.set(SH, SH);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 50, bottom: -40, near: 1, far: 260 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#cfe4ff', '#4a5a3a', .35); scene.add(hemi);
  scene.environmentIntensity = .9;

  /* ---- ground ---- */
  const groundMat = makeMat(std('#4a8a3a', .95), 'grass');
  const gGeo = new THREE.PlaneGeometry(520, 520, 130, 130); gGeo.rotateX(-Math.PI / 2);
  const hillY = (x, z) => { const d = Math.hypot(x * .9, z); const k = sstep(85, 210, d); return k * (1.2 + 5 * (Math.sin(x * .021 + 1.3) * .5 + .5) * (Math.cos(z * .017 - .4) * .5 + .5)); };
  { const pa = gGeo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, hillY(pa.getX(i), pa.getZ(i))); gGeo.computeVertexNormals(); }
  const ground = mesh(gGeo, groundMat, false, true); scene.add(ground);

  const lotW = 48, lotD = 11.1, lotCx = -4, lotCz = 0.95;
  const lot = mesh(new THREE.PlaneGeometry(lotW, lotD), makeMat(std('#222', .85), 'lot'), false, true);
  lot.rotation.x = -Math.PI / 2; lot.position.set(lotCx, .04, lotCz); scene.add(lot);
  /* curbs */
  const curbMat = std('#9a9c98', .9);
  [[lotW + .6, .3, -4.75, lotCx], [lotW + .6, .3, 6.65, lotCx]].forEach(([w, h, z, x]) => scene.add(box(w, .18, .3, makeMat(curbMat.clone(), 'top0.9'), x, .09, z, false)));
  [[-28.15], [20.15]].forEach(([x]) => scene.add(box(.3, .18, lotD + .3, makeMat(curbMat.clone(), 'top0.9'), x, .09, lotCz, false)));
  /* sidewalk + beds along the building */
  const walk = mesh(new THREE.PlaneGeometry(40, 1.8), makeMat(std('#aaa', .9), 'walk'), false, true);
  walk.rotation.x = -Math.PI / 2; walk.position.set(-4, .05, -5.7); scene.add(walk);
  const entry = mesh(new THREE.PlaneGeometry(3, 2.4), makeMat(std('#aaa', .9), 'walk'), false, true);
  entry.rotation.x = -Math.PI / 2; entry.position.set(-8, .05, -7.8); scene.add(entry);
  const bedMat = makeMat(std('#2a1b12', 1), 'mulch');
  [[-24, -8.5, 6.5, 1.9], [-3.4, -8.6, 14.8, 1.8]].forEach(([x, z, w, d]) => { const b = mesh(new THREE.PlaneGeometry(w, d), bedMat, false, true); b.rotation.x = -Math.PI / 2; b.position.set(x + w / 2 - 3, .045, z + .1); });
  const bedL = mesh(new THREE.PlaneGeometry(14, 1.8), bedMat, false, true); bedL.rotation.x = -Math.PI / 2; bedL.position.set(-17, .05, -7.1); scene.add(bedL);
  const bedR = mesh(new THREE.PlaneGeometry(13, 1.8), bedMat, false, true); bedR.rotation.x = -Math.PI / 2; bedR.position.set(5.5, .05, -7.1); scene.add(bedR);
  const bedF = mesh(new THREE.PlaneGeometry(9, 3), bedMat, false, true); bedF.rotation.x = -Math.PI / 2; bedF.position.set(-31, .05, 9); scene.add(bedF);

  /* ---- buildings ---- */
  const facade = makeMat(std('#e7ece8', .78), 'top1.0');
  const cladding = makeMat(std('#1d2823', .6, .1), 'top1.0');
  const roofM = makeMat(std('#6a706c', .95), 'top1.0');
  const glass = new THREE.MeshPhysicalMaterial({ color: '#4c6f78', roughness: .03, metalness: .15, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .62, emissive: '#ffbb66', emissiveIntensity: 0 });
  const interior = std('#d6dcd8', .9, 0, { emissive: '#ffd9a0', emissiveIntensity: .05 });
  const mull = std('#171d1b', .5, .4);
  const bld = new THREE.Group(); scene.add(bld);
  bld.add(box(20, 8, 12, facade, -12, 4, -14));                     // block A
  bld.add(box(20.6, .35, 12.6, roofM, -12, 8.1, -14));              // roof cap A
  bld.add(box(14, 4.6, 10, cladding, 5, 2.3, -13));                 // block B
  bld.add(box(14.5, .3, 10.5, roofM, 5, 4.7, -13));                 // roof cap B
  bld.add(box(18.2, 6.2, .12, glass, -12, 3.8, -7.94, false));      // curtain wall A
  bld.add(box(11, 2.7, .12, glass, 5, 2.3, -7.94, false));          // window band B
  for (let i = 0; i <= 12; i++) bld.add(box(.12, 6.2, .22, mull, -21.1 + i * 1.52, 3.8, -7.86, false));
  for (let i = 0; i <= 7; i++) bld.add(box(.1, 2.7, .2, mull, -0.5 + i * 1.57, 2.3, -7.86, false));
  bld.add(box(18.4, .16, .3, mull, -12, 3.9, -7.82, false));         // transom
  bld.add(box(18, 6, .1, interior, -12, 3.7, -9.3, false)); bld.add(box(18, .2, 1.8, std('#aeb6b2', .9), -12, 3.9, -8.4, false)); bld.add(box(18, .2, 1.8, std('#aeb6b2', .9), -12, 6.9, -8.4, false)); bld.add(box(18, .1, 1.2, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4dd', emissiveIntensity: 1.2 }), -12, 3.6, -8.5, false)); bld.add(box(10.4, 2.4, .1, interior, 5, 2.3, -9.3, false));
  bld.add(box(7, .28, 3.4, std('#222a27', .5, .3), -8, 3.55, -6.3));  // entrance canopy
  [-11.2, -4.8].forEach(x => bld.add(box(.14, 3.45, .14, mull, x, 1.78, -4.8)));
  [[-18, 8.5], [-9, 8.6], [-4, 8.5]].forEach(([x, y]) => bld.add(box(2.4, 1, 1.6, std('#8b918e', .7, .3), x, y, -16)));

  /* ---- trees ---- */
  const rng = mulberry(7);
  const wood = { pos: [], nor: [], idx: [] };
  const blobs = [];
  const treeSpots = [];
  function genTree(x, z, s) {
    treeSpots.push([x, z, s * 2.6]);
    const trunkTop = new V3(x + (rng() - .5) * .5 * s, 3.6 * s, z + (rng() - .5) * .5 * s);
    addTube(new V3(x, 0, z), trunkTop, .42 * s, .3 * s, wood);
    const tips = [];
    const grow = (p, dir, len, r, depth) => {
      const e = p.clone().addScaledVector(dir, len); addTube(p, e, r, r * .68, wood);
      if (depth === 0) { tips.push(e); return; }
      const n = depth >= 2 ? 3 : 2;
      for (let i = 0; i < n; i++) { const d = dir.clone(); d.x += (rng() - .5) * 1.2; d.z += (rng() - .5) * 1.2; d.y = Math.max(.2, d.y * .82 + .08); d.normalize(); grow(e, d, len * .74, r * .6, depth - 1); }
    };
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + rng(); grow(trunkTop, new V3(Math.cos(a) * .8, .9, Math.sin(a) * .8).normalize(), 2.5 * s, .27 * s, 2); }
    tips.forEach(t => { for (let k = 0; k < 3; k++) blobs.push({ p: t.clone().add(new V3((rng() - .5) * 2.2, (rng() - .25) * 1.5, (rng() - .5) * 2.2).multiplyScalar(s)), r: (.95 + rng() * .75) * s }); });
    for (let k = 0; k < 6; k++) blobs.push({ p: trunkTop.clone().add(new V3((rng() - .5) * 4, 2.4 + rng() * 2.6, (rng() - .5) * 4).multiplyScalar(s)), r: (1.9 + rng() * .8) * s });
  }
  [[-27, 15, 1.3], [28, 12, 1.15], [41, 27, 1.05], [-41, 30, .95], [-50, 6, 1.25], [50, 3, 1.15], [-40, -26, 1.3], [26, -28, 1.1], [-38, -12, 1.1], [34, -12, 1.0], [-6, -44, 1.5], [14, -46, 1.4]].forEach(a => genTree(...a));
  const woodGeo = new THREE.BufferGeometry();
  woodGeo.setAttribute('position', new THREE.Float32BufferAttribute(wood.pos, 3));
  woodGeo.setAttribute('normal', new THREE.Float32BufferAttribute(wood.nor, 3));
  woodGeo.setIndex(wood.idx);
  scene.add(mesh(woodGeo, makeMat(std('#3a2c22', .9, 0, { side: THREE.DoubleSide }), 'wood', { swayVert: false }), true, true));

  const blobGeo = new THREE.IcosahedronGeometry(1, level >= 2 ? 3 : 2);
  { const pa = blobGeo.attributes.position, nrm = blobGeo.attributes.normal;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), l = Math.hypot(x, y, z) || 1; nrm.setXYZ(i, x / l, y / l, z / l);
      const k = 1 + (Math.sin(x * 5.1 + z * 2.3) * Math.cos(z * 4.3 - y * 1.7) + Math.sin(y * 6.7 + x * 3.1) * .8) * .11; pa.setXYZ(i, x * k, y * k, z * k); } }
  const foliage = new THREE.InstancedMesh(blobGeo, makeMat(std('#3a7a35', .85), 'leaf', { leafVert: true }), blobs.length);
  { const rnd = new Float32Array(blobs.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    blobs.forEach((b, i) => { e.set(rng() * 3, rng() * 3, rng() * 3); q.setFromEuler(e); m4.compose(b.p, q, new V3(b.r * (.95 + rng() * .25), b.r * .82, b.r * (.95 + rng() * .25))); foliage.setMatrixAt(i, m4); rnd[i] = rng(); });
    foliage.geometry.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 1)); }
  foliage.castShadow = true; foliage.receiveShadow = true; scene.add(foliage);

  /* evergreens */
  const spruceParts = [];
  const spruces = [[22.5, -3.5, 1.05], [25.5, 4.5, 1.2], [-30.5, -2.5, 1.1], [-33, 5, 1.0], [58, 20, 1.3], [-58, 18, 1.3], [24, 19, 1.0], [-44, 18, 1.1]];
  spruces.forEach(([x, z, s]) => {
    treeSpots.push([x, z, s * 2.4]);
    spruceParts.push((() => { const g = new THREE.CylinderGeometry(.18 * s, .3 * s, 1.8 * s, 6); g.translate(x, .9 * s, z); return g; })());
    for (let i = 0; i < 6; i++) { const r = (2.5 - i * .36) * s, h = 2.3 * s; const g = new THREE.ConeGeometry(r, h, 10); g.rotateY(rng() * 3); g.translate(x, (1.6 + i * 1.15) * s + h * .3, z); spruceParts.push(g); }
  });
  scene.add(mesh(mergeGeos(spruceParts), makeMat(std('#10331f', .9), 'ever', { swayVert: true }), true, true));

  /* shrubs along the building + lot islands */
  const shrubPts = []; for (let x = -23; x < 11; x += 1.9) shrubPts.push([x + rng() * .6, -7.4 + rng() * .5, .5 + rng() * .25]);
  for (let x = -29; x < -22; x += 1.7) shrubPts.push([x, 9 + rng() * 1.5, .6 + rng() * .3]);
  const shrubs = new THREE.InstancedMesh(blobGeo, makeMat(std('#164a2a', .9), 'ever'), shrubPts.length);
  { const m4 = new THREE.Matrix4(); shrubPts.forEach(([x, z, r], i) => { m4.compose(new V3(x, r * .75, z), new THREE.Quaternion(), new V3(r * 1.25, r * .9, r * 1.1)); shrubs.setMatrixAt(i, m4); }); }
  shrubs.castShadow = true; shrubs.receiveShadow = true; scene.add(shrubs);

  /* light poles */
  [-27, 19.5].forEach(x => { const p = cyl(.07, .1, 8, std('#262c2a', .5, .5), 8); p.position.set(x, 4, 7.4); scene.add(p); scene.add(box(1.2, .12, .4, std('#262c2a', .5, .5), x + .4, 8.05, 7.4)); });

  /* snow banks (grow as the lot is plowed) */
  const bankGeo = new THREE.IcosahedronGeometry(1, 2);
  const bankPts = [];
  for (let x = -27; x <= 19; x += 1.7) { if (rng() > .15) bankPts.push([x + rng(), -4.4 + rng() * .5, .9 + rng() * 1.1, .28 + rng() * .3]); if (rng() > .15) bankPts.push([x + rng(), 6.2 + rng() * .5, .9 + rng() * 1.2, .3 + rng() * .3]); }
  for (let z = -3.5; z <= 6; z += 1.5) bankPts.push([19.4 + rng() * .6, z, 1.1 + rng() * .8, .6 + rng() * .5]);
  bankPts.push([18.5, 1, 2.6, 1.15]); bankPts.push([-26.5, 1, 1.5, .6]);
  const banks = new THREE.InstancedMesh(bankGeo, makeMat(std('#e9eef5', .9), 'bank', { bankVert: true }), bankPts.length);
  { const m4 = new THREE.Matrix4(); bankPts.forEach(([x, z, sx, sy], i) => { m4.compose(new V3(x, sy * .3, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rng() * 3, 0)), new V3(sx, sy, sx * (.55 + rng() * .3))); banks.setMatrixAt(i, m4); }); }
  banks.castShadow = true; banks.receiveShadow = true; scene.add(banks);

  /* parked cars */
  const mkCar = (color, x) => {
    const g = new THREE.Group(), body = makeMat(std(color, .35, .5), 'top0.85');
    g.add(box(1.85, .62, 4.5, body, 0, .62, 0)); g.add(box(1.7, .55, 2.3, body, 0, 1.2, -.2));
    g.add(box(1.72, .42, 2.1, glass, 0, 1.2, -.2, false));
    [[-.85, -1.5], [.85, -1.5], [-.85, 1.4], [.85, 1.4]].forEach(([wx, wz]) => { const w = cyl(.33, .33, .24, std('#111', .8), 14); w.rotation.z = Math.PI / 2; w.position.set(wx, .33, wz); g.add(w); });
    g.position.set(x, 0, -2.3); return g;
  };
  [['#2b3a4a', -18.2], ['#c9ccd0', -12.6], ['#f1f1ee', -1.4], ['#5a1f24', 9.8]].forEach(([c, x]) => scene.add(mkCar(c, x)));

  /* far forest on the hills: half deciduous (follows the seasons), half evergreen */
  { const fr = mulberry(77), A = [], B = []; for (let i = 0; i < (level >= 2 ? 1500 : 800); i++) { const a = fr() * Math.PI * 2, d = 100 + fr() * 95; const x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d - 25; if (z > 60) continue; (i % 2 ? A : B).push([x, z, 2.6 + fr() * 3.4]); }
    const farGeo = new THREE.IcosahedronGeometry(1, 2); { const pa = farGeo.attributes.position, nr = farGeo.attributes.normal; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), l = Math.hypot(x, y, z) || 1; nr.setXYZ(i, x / l, y / l, z / l); } }
    const mk = (pts, mat, withR) => { const f = new THREE.InstancedMesh(farGeo, mat, pts.length), m4 = new THREE.Matrix4(), rn = new Float32Array(pts.length);
      pts.forEach(([x, z, r], i) => { m4.compose(new V3(x, hillY(x, z) + r * .7, z), new THREE.Quaternion(), new V3(r * 1.7, r * 1.05, r * 1.6)); f.setMatrixAt(i, m4); rn[i] = fr(); });
      if (withR) f.geometry = f.geometry.clone(), f.geometry.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rn, 1)); f.castShadow = false; f.receiveShadow = false; scene.add(f); };
    mk(A, makeMat(std('#3a7a35', .9), 'leaf', { leafVert: true }), true); mk(B, makeMat(std('#143d24', 1), 'ever'), false); }
  /* soft contact shadows (fake ambient occlusion) under trees, cars and the building */
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); const dm = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: tex, transparent: true, opacity: .42, depthWrite: false, fog: true });
    const decal = (x, z, w, d, y = .075, rot = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), dm); p.rotation.x = -Math.PI / 2; p.rotation.z = rot; p.position.set(x, y, z); p.renderOrder = 2; scene.add(p); };
    treeSpots.forEach(([x, z, r]) => decal(x, z, r * 2.2, r * 2.2, .06));
    [-18.2, -12.6, -1.4, 9.8].forEach(x => decal(x, -2.3, 3.2, 6.4));
    decal(-4, -7.6, 42, 3.2, .06); }

  /* ---- vehicles ---- */
  const paintG = makeMat(std('#174C35', .35, .45), 'top0.8'), paintL = makeMat(std('#B6E84B', .4, .3), 'top0.8');
  const dark = std('#15191a', .7, .2), tire = std('#101213', .9);
  const wheel = (r, w) => { const g = new THREE.Group(); const t = cyl(r, r, w, tire, 16); t.rotation.x = Math.PI / 2; const hub = cyl(r * .55, r * .55, w + .02, std('#9aa3a0', .4, .7), 12); hub.rotation.x = Math.PI / 2; g.add(t, hub); return g; };

  const mower = new THREE.Group();
  { const deck = box(1.7, .16, 1.5, paintL, .85, .26, 0); mower.add(deck);
    mower.add(box(1.8, .06, 1.6, dark, .85, .17, 0));
    mower.add(box(1.15, .34, 1.0, paintG, -.2, .56, 0));
    mower.add(box(.75, .42, .95, paintL, -.78, .9, 0));
    mower.add(box(.5, .12, .55, dark, -.15, .82, 0));
    mower.add(box(.5, .5, .1, dark, -.42, 1.02, 0));
    [-1, 1].forEach(s => { const w = wheel(.38, .24); w.position.set(-.7, .38, s * .78); mower.add(w); const c = wheel(.15, .1); c.position.set(1.5, .15, s * .62); mower.add(c);
      const lv = cyl(.025, .025, .55, dark, 6); lv.position.set(.2, .95, s * .32); lv.rotation.z = -.4; mower.add(lv); });
    mower.add(box(.08, 1.2, .08, dark, -1.05, 1.0, .5)); mower.add(box(.08, 1.2, .08, dark, -1.05, 1.0, -.5)); mower.add(box(.08, .08, 1.08, dark, -1.05, 1.6, 0));
    mower.add(box(.34, .55, .42, std('#2f3a44', .8), -.2, 1.22, 0)); const head = mesh(new THREE.SphereGeometry(.14, 14, 10), std('#d9a98a', .8)); head.position.set(-.12, 1.66, 0); mower.add(head);
    const cap = mesh(new THREE.SphereGeometry(.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), paintL); cap.position.set(-.12, 1.7, 0); mower.add(cap);
    mower.add(box(.5, .22, .34, std('#2f3a44', .8), .15, .95, .18)); mower.add(box(.5, .22, .34, std('#2f3a44', .8), .15, .95, -.18)); }
  scene.add(mower);

  const truck = new THREE.Group();
  const plowMat = makeMat(std('#e3a81c', .45, .3), 'top0.7');
  { truck.add(box(5.3, .5, 1.9, dark, 0, .78, 0)); truck.add(box(1.5, .62, 1.9, paintG, 1.75, 1.2, 0));
    truck.add(box(1.9, 1.1, 1.88, paintG, -.1, 1.75, 0)); truck.add(box(1.5, .6, 1.9, glass, -.12, 1.95, 0, false));
    truck.add(box(2.1, .78, 1.92, paintG, -1.9, 1.25, 0)); truck.add(box(2.1, .06, 1.8, dark, -1.9, 1.66, 0));
    truck.add(box(.2, .3, 1.95, std('#c9ccd0', .5, .6), 2.62, .72, 0)); truck.add(box(.1, .04, 1.9, paintL, -2.97, 1.2, 0));
    [[1.85], [-1.55]].forEach(([wx]) => [-1, 1].forEach(s => { const w = wheel(.44, .3); w.position.set(wx, .44, s * .98); truck.add(w); }));
    // plow
    const arm = box(1.2, .12, .12, dark, 3.2, .6, 0); truck.add(arm);
    const blade = new THREE.Group(); blade.rotation.y = -.5; blade.position.set(3.7, 0, 0);
    blade.add(box(.14, .95, 3.2, plowMat, 0, .75, 0)); blade.add(box(.3, .3, 3.2, plowMat, .1, 1.18, 0)); blade.add(box(.05, .08, 3.3, std('#c9ccd0', .4, .8), -.05, .28, 0));
    truck.add(blade);
    const beaconMat = new THREE.MeshStandardMaterial({ color: '#ff9a1a', emissive: '#ff8a00', emissiveIntensity: 1.6 });
    const bc = mesh(new THREE.CylinderGeometry(.14, .14, .2, 10), beaconMat, false, false); bc.position.set(-.1, 2.42, 0); truck.add(bc); truck.userData.beacon = beaconMat;
    [-.7, .7].forEach(s => { const hl = box(.06, .16, .34, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6d8', emissiveIntensity: 1.2 }), 2.52, 1.1, s * .7, false); truck.add(hl); }); }
  scene.add(truck);

  /* ---- grass blades (near camera only) ---- */
  const BL_MAX = 140000;
  const bladeBase = new THREE.BufferGeometry();
  { const P = [], N = [], I = []; const segs = 4; for (let i = 0; i <= segs; i++) { const t = i / segs; P.push(-1, t, 0, 1, t, 0); N.push(0, 0, 1, 0, 0, 1); } for (let i = 0; i < segs; i++) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    bladeBase.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bladeBase.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); bladeBase.setIndex(I); }
  const bladeGeo = new THREE.InstancedBufferGeometry(); bladeGeo.index = bladeBase.index; bladeGeo.attributes.position = bladeBase.attributes.position; bladeGeo.attributes.normal = bladeBase.attributes.normal;
  const aPos = new Float32Array(BL_MAX * 3), aRH = new Float32Array(BL_MAX * 2);
  function scatter(cx, cz, rx, rz) { const r = mulberry(99); for (let i = 0; i < BL_MAX; i++) { aPos[i * 3] = cx + (r() * 2 - 1) * rx; aPos[i * 3 + 1] = 0; aPos[i * 3 + 2] = cz + (r() * 2 - 1) * rz; aRH[i * 2] = r() * 6.283; aRH[i * 2 + 1] = r(); } bladeGeo.attributes.aPos && (bladeGeo.attributes.aPos.needsUpdate = true, bladeGeo.attributes.aRH.needsUpdate = true); }
  scatter(0, 23, 62, 17);
  bladeGeo.setAttribute('aPos', new THREE.InstancedBufferAttribute(aPos, 3)); bladeGeo.setAttribute('aRH', new THREE.InstancedBufferAttribute(aRH, 2));
  const BLQ = [0, 30000, 90000, 140000];
  bladeGeo.instanceCount = BLQ[level];
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#3f9a36', roughness: .8, side: THREE.DoubleSide });
  bladeMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 aPos; attribute vec2 aRH; uniform float uTime,uSnow,uWind,uGrassH; varying float vT; varying float vRn; varying vec3 vWP; varying float vFade;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `
        float t=position.y; vT=t; vRn=aRH.y;
        float dist=distance(aPos,cameraPosition);
        float fade=1.-smoothstep(16.,38.,dist); vFade=fade;
        float h=uGrassH*(.17+.14*aRH.y)*fade*max(.04,1.-uSnow*1.3);
        float w=.022*(1.-t*.88);
        vec3 p=vec3(position.x*w,t*h,0.);
        float bend=t*t*h*(.35+.6*aRH.y)*(uGrassH>1.5?1.4:.55);
        p.z+=bend;
        p.x+=sin(uTime*1.6+aPos.x*.45+aPos.z*.31)*t*t*.05*uWind*h*3.;
        float c=cos(aRH.x),s=sin(aRH.x);
        p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c);
        vec3 transformed=p+aPos;
        vWP=transformed;`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_HEAD.replace('varying vec3 vWP; varying vec3 vWN; varying float vR;', 'varying vec3 vWP; varying float vT; varying float vRn; varying float vFade;')}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 g=uGrassA*mix(.45,1.2,vT)*(.82+.4*vRn);
        g*=1.+(stripeF(vWP.z)-.5)*.34*uStripe;
        g=mix(g,vec3(.62,.58,.32)*mix(.6,1.,vT),smoothstep(.55,1.,uWeed)*vRn*.6+clamp((1.-uStripe)*.35,0.,.35)*vRn);
        diffuseColor.rgb=g; diffuseColor.a=1.;
        if(vFade<.02) discard;
        float sn=0.;`);
  };
  const blades = new THREE.Mesh(bladeGeo, bladeMat); blades.frustumCulled = false; blades.receiveShadow = level >= 2; scene.add(blades);

  /* dandelions */
  const DN = 500;
  const dGeo = new THREE.IcosahedronGeometry(.055, 1);
  const dMat = new THREE.MeshStandardMaterial({ color: '#f2d41a', roughness: .6, emissive: '#6a5a00', emissiveIntensity: .25 });
  dMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRnd; uniform float uWeed,uSnow,uGrassH;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed*=step(aRnd,uWeed)*step(uSnow,.2);\n transformed.y+=uGrassH*.1+.05;'); };
  const dand = new THREE.InstancedMesh(dGeo, dMat, DN);
  { const r = mulberry(5), m4 = new THREE.Matrix4(), rnd = new Float32Array(DN); for (let i = 0; i < DN; i++) { m4.makeTranslation(-30 + r() * 62, 0, 8 + r() * 28); dand.setMatrixAt(i, m4); rnd[i] = r(); } dGeo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 1)); }
  dand.castShadow = false; scene.add(dand);

  /* ---- particles ---- */
  const PB = { W: 110, H: 34, D: 90 };
  function particleMat(kind) {
    const vs = {
      snow: `attribute vec4 aP; uniform float uTime,uDens,uPix; varying float vA;
        void main(){ vec3 p=aP.xyz; float sp=1.1+aP.w*1.3; p.y=mod(p.y-uTime*sp,${PB.H.toFixed(1)}); p.x+=sin(uTime*.6+aP.w*40.)*.8+uTime*.5; p.x=mod(p.x,${PB.W.toFixed(1)}); p.z+=cos(uTime*.5+aP.w*20.)*.5;
          vec3 w=vec3(p.x-${(PB.W / 2).toFixed(1)},p.y,p.z-${(PB.D / 2 - 6).toFixed(1)});
          vec4 mv=modelViewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; vA=step(aP.w,uDens);
          gl_PointSize=clamp(uPix*(.09+.08*aP.w)*60./-mv.z,1.,7.)*vA; }`,
      leaf: `attribute vec4 aP; uniform float uTime,uDens,uPix; varying float vA; varying vec3 vC; varying float vAng;
        void main(){ vec3 p=aP.xyz; float sp=.9+aP.w*.9; p.y=mod(p.y-uTime*sp,${PB.H.toFixed(1)}); p.x+=sin(uTime*.7+aP.w*30.)*1.6+uTime*.9; p.x=mod(p.x,${PB.W.toFixed(1)}); p.z+=cos(uTime*.6+aP.w*17.)*1.2;
          vec3 w=vec3(p.x-${(PB.W / 2).toFixed(1)},p.y,p.z-${(PB.D / 2 - 6).toFixed(1)});
          vec4 mv=modelViewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; vA=step(aP.w,uDens);
          vC=mix(vec3(.85,.42,.1),vec3(.8,.22,.08),fract(aP.w*7.)); vC=mix(vC,vec3(.9,.65,.15),step(.6,fract(aP.w*13.)));
          vAng=uTime*(1.+aP.w*2.)+aP.w*30.;
          gl_PointSize=clamp(uPix*.5*60./-mv.z,2.,16.)*vA; }`,
    }[kind];
    const fs = {
      snow: `varying float vA; void main(){ if(vA<.5) discard; float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(vec3(.96,.98,1.),(1.-d)*.9); }`,
      leaf: `varying float vA; varying vec3 vC; varying float vAng; void main(){ if(vA<.5) discard; vec2 c=gl_PointCoord-.5; float cs=cos(vAng),sn=sin(vAng); c=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs); float d=length(c*vec2(1.,2.4))*2.; if(d>1.) discard; gl_FragColor=vec4(vC*(.8+.3*c.x),.95); }`,
    }[kind];
    return new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uDens: { value: 0 }, uPix: { value: 1 } } });
  }
  function makePoints(n, kind) {
    const r = mulberry(kind === 'snow' ? 11 : 23), a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { a[i * 4] = r() * PB.W; a[i * 4 + 1] = r() * PB.H; a[i * 4 + 2] = r() * PB.D; a[i * 4 + 3] = r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 4));
    const m = particleMat(kind), p = new THREE.Points(g, m); p.frustumCulled = false; p.visible = false; scene.add(p); return p;
  }
  const PQ = [0, 1500, 4500, 6500];
  const snowP = makePoints(PQ[level] || 1, 'snow'), leafP = makePoints(Math.max(1, Math.round((PQ[level] || 1) / 14)), 'leaf');
  /* rain streaks */
  const RN = [0, 600, 1500, 2200][level] || 1;
  const rainG = new THREE.BufferGeometry();
  { const r = mulberry(31), a = new Float32Array(RN * 2 * 4), e = new Float32Array(RN * 2); for (let i = 0; i < RN; i++) { const x = r() * PB.W, y = r() * PB.H, z = r() * PB.D, w = r(); for (let k = 0; k < 2; k++) { const o = (i * 2 + k); a.set([x, y, z, w], o * 4); e[o] = k; } }
    rainG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(RN * 2 * 3), 3)); rainG.setAttribute('aP', new THREE.Float32BufferAttribute(a, 4)); rainG.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1)); }
  const rainM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uDens: { value: 0 } },
    vertexShader: `attribute vec4 aP; attribute float aE; uniform float uTime,uDens; varying float vA;
      void main(){ vec3 p=aP.xyz; float sp=17.+aP.w*5.; p.y=mod(p.y-uTime*sp,${PB.H.toFixed(1)}); p.x=mod(p.x+uTime*1.5,${PB.W.toFixed(1)});
        p.y+=aE*.9; p.x+=aE*.12;
        vec3 w=vec3(p.x-${(PB.W / 2).toFixed(1)},p.y,p.z-${(PB.D / 2 - 6).toFixed(1)});
        gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.); vA=step(aP.w,uDens)*(1.-.6*aE); }`,
    fragmentShader: 'varying float vA; void main(){ if(vA<.05) discard; gl_FragColor=vec4(.78,.86,.95,.32*vA); }' });
  const rain = new THREE.LineSegments(rainG, rainM); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

  /* ---- state ---- */
  let m = clamp(opts.month != null ? opts.month : new Date().getMonth() + (new Date().getDate() - 1) / 31, 0, 11.999), target = Math.floor(m);
  if (opts.month != null) target = opts.month;
  const look = { overgrown: 0, weed: 0, plow: null, mower: 'auto', truck: 'auto', wind: 1, freeze: false };
  let plowX = -40, time = 0, running = false, raf = 0, lastT = 0;
  const cam = { p: new V3(...CAM.hero.p), t: new V3(...CAM.hero.t), fov: CAM.hero.fov };
  const camGoal = { p: cam.p.clone(), t: cam.t.clone(), fov: cam.fov };
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; let scrollP = 0, sSmooth = 0, manualCam = false;

  function applyMonth() {
    const A = anchor(m);
    const snow = sample(T.snow, m), leaf = sample(T.leaf, m);
    U.uSnow.value = look.plow != null || still ? (opts.snowOverride != null ? opts.snowOverride : snow) : snow;
    U.uLeaf.value = leaf; U.uGrassA.value.copy(sample(T.grass, m)); U.uLeafA.value.copy(sample(T.leafA, m)); U.uLeafB.value.copy(sample(T.leafB, m));
    U.uWet.value = clamp(sample(T.rain, m) * 1.2 + (snow > .2 ? .15 : 0)); U.uWind.value = look.freeze ? 0 : look.wind;
    U.uGrassH.value = 1 + 2.6 * look.overgrown; U.uStripe.value = (1 - look.overgrown) * (1 - clamp(snow * 1.2)); U.uWeed.value = look.weed;
    const el = THREE.MathUtils.degToRad(sample(T.sunEl, m)), az = THREE.MathUtils.degToRad(-58);
    const dir = new V3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    sun.position.copy(dir.clone().multiplyScalar(120)); sun.target.position.set(0, 0, 4); sun.color.copy(A.sun);
    const cl = sample(T.cloud, m); sun.intensity = A.I * (1 - cl * .28);
    hemi.intensity = .25 + cl * .25; scene.environmentIntensity = A.env * (.8 + cl * .2);
    skyU.uTop.value.copy(A.top); skyU.uHor.value.copy(A.hor); skyU.uSunDir.value.copy(dir); skyU.uSunCol.value.copy(A.sun).multiplyScalar(.9); skyU.uCloud.value = cl;
    scene.fog.color.copy(A.hor); scene.fog.near = 95 - cl * 25; scene.fog.far = 330 - cl * 70;
    glass.emissiveIntensity = clamp(snow * .6 + cl * .1) * .55;
    snowP.visible = sample(T.snowfall, m) > .02 && !(opts.noParticles); snowP.material.uniforms.uDens.value = sample(T.snowfall, m);
    const lf = sample(T.leafFall, m); leafP.visible = lf > .02 && !opts.noParticles; leafP.material.uniforms.uDens.value = lf * .9;
    const rn = sample(T.rain, m); rain.visible = rn > .03 && !opts.noParticles; rainM.uniforms.uDens.value = rn;
    skyMat.needsUpdate = false;
    if (Math.abs(m - envM) > .45 || (envM === -99)) updateEnv(m);
  }

  /* vehicles update */
  const L = 31.14, X0 = -8, X1 = 20, ZB = 12;
  const ping = n => { n = ((n % 14) + 14) % 14; return n <= 7 ? n : 14 - n; };
  function placeMower(dist) {
    const p = Math.floor(dist / L), u = dist - p * L, dirX = p % 2 === 0 ? 1 : -1, zi = ping(p), zn = ping(p + 1), dzS = Math.sign(zn - zi) || 1, zs = ZB + 2 * zi;
    let x, z, ry;
    if (u <= X1 - X0) { x = dirX > 0 ? X0 + u : X1 - u; z = zs; ry = dirX > 0 ? 0 : Math.PI; }
    else { const phi = clamp(u - (X1 - X0), 0, Math.PI), endX = dirX > 0 ? X1 : X0; x = endX + dirX * Math.sin(phi); z = zs + dzS * (1 - Math.cos(phi)); ry = Math.atan2(-dzS * Math.sin(phi), dirX * Math.cos(phi)); }
    mower.position.set(x, 0, z); mower.rotation.y = ry;
  }
  function updateVehicles(dt) {
    const mw = look.mower === 'auto' ? sample(T.mow, m) : (look.mower ? 1 : 0);
    const tw = look.truck === 'auto' ? sample(T.truck, m) : (look.truck ? 1 : 0);
    mower.visible = mw > .02; truck.visible = tw > .02;
    if (look.mower && look.mower !== 'auto' && typeof look.mower === 'object') { mower.visible = true; mower.position.set(look.mower.x, 0, look.mower.z); mower.rotation.y = look.mower.ry || 0; }
    else if (mower.visible) { mowDist += dt * 2.4; placeMower(mowDist); mower.position.x += (1 - sstep(0, 1, mw)) * 60; }
    // plow progress
    const snow = sample(T.snow, m);
    if (look.plow != null) plowX = look.plow;
    else if (snow < .12) plowX = -40;
    else if (tw > .5) plowX = Math.min(24, plowX + dt * 3.2);
    U.uPlowX.value = plowX;
    if (look.truck && typeof look.truck === 'object') { truck.visible = true; truck.position.set(look.truck.x, 0, look.truck.z); truck.rotation.y = look.truck.ry || 0; }
    else if (truck.visible) { const px = plowX < 22 ? plowX + 2 : 22; truck.position.set(plowX < -39 ? -34 : px, 0, 3.2); truck.rotation.y = 0; truck.position.x += (1 - sstep(0, 1, tw)) * -60; }
    truck.userData.beacon.emissiveIntensity = (Math.sin(time * 7) > 0 ? 2.2 : .25);
  }
  let mowDist = 4;

  /* camera */
  function updateCamera(dt) {
    sSmooth += (scrollP - sSmooth) * (1 - Math.exp(-dt * 5));
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 3.2)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 3.2));
    let p, t, fov;
    if (manualCam) { p = camGoal.p; t = camGoal.t; fov = camGoal.fov; }
    else { const e = sstep(0, 1, sSmooth);
      p = new V3(...CAM.hero.p).lerp(new V3(...CAM.explore.p), e); t = new V3(...CAM.hero.t).lerp(new V3(...CAM.explore.t), e); fov = CAM.hero.fov + (CAM.explore.fov - CAM.hero.fov) * e; }
    const asp = camera.aspect;
    if (asp < 1.3) { fov = Math.min(72, fov * Math.pow(1.3 / Math.max(.4, asp), .6)); if (!manualCam) { const c = 1 - clamp((asp - .7) / .6); t = t.clone(); t.x += (-6 - t.x) * c; } }
    const k = still ? 0 : (reduce ? .3 : 1);
    const drift = still || reduce ? 0 : Math.sin(time * .12) * .8;
    camera.position.set(p.x + ptr.sx * 2.6 * k + drift, p.y - ptr.sy * .9 * k, p.z);
    camera.lookAt(t.x + ptr.sx * -1.2 * k, t.y, t.z);
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  /* resize */
  const QDPR = [1, 1.25, 1.75, 2];
  function resize(w, h) {
    const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : { width: innerWidth, height: innerHeight };
    w = w || Math.max(2, Math.round(rect.width)); h = h || Math.max(2, Math.round(rect.height));
    renderer.setPixelRatio(still ? 1 : Math.min(devicePixelRatio || 1, QDPR[level]));
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(); snowP.material.uniforms.uPix.value = pr * (h / 800); leafP.material.uniforms.uPix.value = pr * (h / 800);
  }

  /* adaptive quality: step down if frames are slow */
  let accum = 0, frames = 0, slowRuns = 0;
  function adapt(dt) {
    accum += dt; frames++;
    if (accum < 2.5) return; const avg = accum / frames; accum = 0; frames = 0;
    if (avg > .034 && level > 0) { slowRuns++; if (slowRuns >= 1) { level--; slowRuns = 0; applyLevel(); } } else slowRuns = 0;
  }
  function applyLevel() {
    renderer.shadowMap.enabled = level > 0; sun.castShadow = level > 0; bladeGeo.instanceCount = BLQ[level];
    blades.receiveShadow = level >= 2; resize(); scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    if (opts.onLevel) opts.onLevel(level);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.06, (now - lastT) / 1000 || .016); lastT = now;
    if (!reduce || still) time += dt * (look.freeze ? 0 : 1);
    const delta = ((target - m + 18) % 12) - 6;
    if (Math.abs(delta) > .002) m = (m + delta * (1 - Math.exp(-dt * 2.4)) + 12) % 12; else m = target;
    applyMonth(); updateVehicles(reduce ? 0 : dt); updateCamera(dt);
    U.uTime.value = time;
    renderer.render(scene, camera);
    if (!still) adapt(dt);
    if (!firstDone) { firstDone = true; if (opts.onFirstFrame) opts.onFirstFrame(); }
  }
  let firstDone = false;

  const api = {
    renderer, scene, camera, THREE, get level() { return level; },
    setMonth(v, immediate) { target = ((v % 12) + 12) % 12; if (immediate) { m = target; envM = -99; } },
    get month() { return m; },
    setLook(o) { Object.assign(look, o); },
    setScroll(p) { scrollP = clamp(p); }, setPointer(x, y) { ptr.x = clamp(x, -1, 1); ptr.y = clamp(y, -1, 1); },
    setCamera(pose) { if (!pose) { manualCam = false; return; } manualCam = true; camGoal.p.set(...pose.p); camGoal.t.set(...pose.t); camGoal.fov = pose.fov || 36; },
    focusGrass(cx, cz, r) { scatter(cx, cz, r, r); },
    resize, start() { if (running) return; running = true; lastT = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    renderOnce(w, h, frames = 3) { resize(w, h); for (let i = 0; i < frames; i++) { m = target; applyMonth(); updateVehicles(.016); updateCamera(.016); renderer.render(scene, camera); } },
    setTime(t) { time = t; U.uTime.value = t; },
    dispose() { api.stop(); renderer.dispose(); },
  };
  m = target; applyMonth(); resize(); updateCamera(.016);
  return api;
}
