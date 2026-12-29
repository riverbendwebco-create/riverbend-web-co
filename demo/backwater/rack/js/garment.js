import * as T from './three.min.js';
import { Spring } from './physics.js';
import { walnut } from './room.js';

export const DROP = .165;              // rail center down to the collar

// ---- shared hanger parts
let parts;
function hangerParts() {
  if (parts) return parts;
  const s = new T.Shape();
  s.moveTo(-.255, -.128); s.bezierCurveTo(-.2, -.088, -.12, -.062, -.05, -.03); s.quadraticCurveTo(0, .05, .05, -.03);
  s.bezierCurveTo(.12, -.062, .2, -.088, .255, -.128); s.quadraticCurveTo(.268, -.15, .245, -.157);
  s.bezierCurveTo(.18, -.122, .1, -.088, 0, -.066); s.bezierCurveTo(-.1, -.088, -.18, -.122, -.245, -.157); s.quadraticCurveTo(-.268, -.15, -.255, -.128);
  const wood = new T.ExtrudeGeometry(s, { depth: .01, bevelEnabled: true, bevelThickness: .005, bevelSize: .004, bevelSegments: 3, curveSegments: 20 });
  wood.translate(0, 0, -.005);
  const t = new T.CanvasTexture(walnut()); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.8, 5);
  // hook: up from the wood, out to the front, over the rail and down behind it
  const r = .031, pts = [[0, -.145], [0, -.075], [.004, -.055], [.02, -.04]].map(p => new T.Vector3(0, p[1], p[0]));
  for (let a = -35; a <= 215; a += 18) pts.push(new T.Vector3(0, Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r));
  const hook = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 70, .0052, 10);
  return parts = {
    wood, hook, ferrule: new T.CylinderGeometry(.009, .011, .016, 16),
    woodMat: new T.MeshStandardMaterial({ map: t, roughness: .48 }),
    metal: new T.MeshStandardMaterial({ color: '#b9b4ab', roughness: .26, metalness: 1 }),
  };
}

// ---- cloth
const VERT = `
#include <begin_vertex>
float hang = clamp(-position.y / .95, 0., 1.);
transformed.z += foldZ(position.x, hang);
transformed.x += uBend.x * hang * hang;
transformed.z += uBend.y * hang * hang;
transformed.y += uHem * .022 * smoothstep(.8, 1., hang) * (position.x * position.x / .07 - .5);`;
const HEAD = `
uniform vec2 uBend; uniform float uSeed; uniform float uHem;
float foldZ(float x, float h){ return h * h * (.013 * sin(x * 23. + uSeed) + .009 * sin(x * 9. + uSeed * 2.3)); }
float foldD(float x, float h){ return h * h * (.299 * cos(x * 23. + uSeed) + .081 * cos(x * 9. + uSeed * 2.3)); }`;

export function clothMaterial(seed, hem, neck) {
  const m = new T.MeshLambertMaterial({ alphaTest: .5, alphaToCoverage: true, side: T.DoubleSide });
  const u = m.userData.u = { uBend: { value: new T.Vector2() }, uSeed: { value: seed }, uHem: { value: hem ? 1 : 0 }, uNeck: { value: neck ? 1 : 0 }, uCloth: { value: new T.Color('#777') }, uDim: { value: 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + HEAD)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.x -= foldD(position.x, clamp(-position.y / .95, 0., 1.)) * objectNormal.z;')
      .replace('#include <begin_vertex>', VERT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCloth; uniform float uDim; uniform float uHem; uniform float uNeck;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (uNeck > .5 && vMapUv.y > .9 && length((vMapUv - vec2(.4983, .9655)) / vec2(.108, .0567)) < 1.) discard;   // open collar: see the hanger and the inside of the back
        if (!gl_FrontFacing) diffuseColor.rgb = uCloth * mix(.42, .85, smoothstep(.13, .16, abs(vMapUv.x - .5)) * step(.1, vMapUv.y));
        else if (uHem > .5 && vMapUv.y < .034) {
          float st = step(.35, fract(vMapUv.x * 150.));
          float l = smoothstep(.0014, .0, abs(vMapUv.y - .0305)) + smoothstep(.0014, .0, abs(vMapUv.y - .0245));
          diffuseColor.rgb *= 1. - .24 * l * st - .05;
        }
        diffuseColor.rgb *= uDim;`);
  };
  m.customProgramCacheKey = () => 'cloth';
  return m;
}

// shape-*.bin: triangle counts, then points (x10000) on a 57 x 57 grid, then triangles, front and back
const N = 57, P = N * N;
export function readShape(b) {
  const [nf, nb] = new Uint32Array(b, 0, 2), uv = new Float32Array(P * 2);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) { uv[k++] = Math.min(899, Math.floor(i * 900 / 56)) / 900; uv[k++] = 1 - Math.min(899, Math.floor(j * 900 / 56)) / 900; }
  const U = new T.BufferAttribute(uv, 2); let at = 8 + P * 12;
  const one = (o, n) => {
    const g = new T.BufferGeometry(), p = Float32Array.from(new Int16Array(b, o, P * 3), v => v / 10000);
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', U);
    g.setIndex(new T.BufferAttribute(new Uint16Array(b, at, n), 1)); at += n * 2;
    g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.3; return g;
  };
  return { f: one(8, nf), b: one(8 + P * 6, nb) };
}

export class Garment {
  constructor(product, i, geo, shadows) {
    const p = hangerParts();
    this.product = product; this.i = i; this.color = product.colors[0];
    this.group = new T.Group();             // slides on the rail
    this.swing = new T.Group();             // swings from the rail
    this.turn = new T.Group();              // swivels at the hook
    this.group.add(this.swing); this.swing.add(this.turn);
    const add = (g, m, to, y) => { const o = new T.Mesh(g, m); o.position.y = y; o.castShadow = shadows; to.add(o); return o; };
    add(p.hook, p.metal, this.swing, 0); add(p.ferrule, p.metal, this.turn, -.136); const w = add(p.wood, p.woodMat, this.turn, -DROP); if (product.kind.startsWith('jacket')) w.scale.x = product.kind === 'jacketw' ? .55 : .6;      // jackets hang on a narrower hanger, hidden inside the shoulders
    const seed = i * 2.1 + 1;
    this.mat = { f: clothMaterial(seed, product.kind === 'tee', product.kind === 'tee'), b: clothMaterial(seed, product.kind === 'tee', false) };
    this.mesh = {};
    for (const s of 'fb') { const m = this.mesh[s] = add(geo[s], this.mat[s], this.turn, -DROP); m.receiveShadow = true; m.visible = false; m.userData.garment = this; }
    this.face = product.lead === 'b' ? Math.PI : 0;
    this.yaw = new Spring(0, 95, 13); this.sway = new Spring(0, 62, 5.2); this.cloth = new Spring(0, 80, 6.5);
    this.flip = new Spring(this.face, 60, 13);
    this.tilt = new Spring(0, 80, 14); this.lift = new Spring(0, 70, 15); this.dim = new Spring(.92, 60, 16);
    this.lastX = null; this.lastV = 0;
  }
  step(dt, pl, still) {
    const g = this.group;
    const v = this.lastX === null ? 0 : (pl.x - this.lastX) / dt;
    if (!still) {
      const push = Math.max(-60, Math.min(60, (v - this.lastV) / dt));
      this.sway.v += push * dt * .16;                       // hanger stops, shirt keeps going
      this.cloth.v += push * dt * .1 + this.sway.v * dt * 2;
    }
    this.lastX = pl.x; this.lastV = v;
    this.sway.x = Math.max(-.16, Math.min(.16, this.sway.x)); this.cloth.x = Math.max(-.14, Math.min(.14, this.cloth.x));
    this.yaw.t = pl.yaw;
    let on = false;
    for (const s of [this.yaw, this.sway, this.cloth, this.flip, this.tilt, this.lift, this.dim]) on = s.step(dt) || on;
    g.position.set(pl.x, Math.sin(Math.min(1, this.lift.x * 2.2) * Math.PI) * .03, this.lift.x * .75);
    this.swing.rotation.set(-this.tilt.x, 0, this.sway.x);
    this.turn.rotation.y = this.yaw.x + this.flip.x;
    const c = Math.cos(this.turn.rotation.y), s = Math.sin(this.turn.rotation.y);
    for (const k of 'fb') {
      const u = this.mat[k].userData.u;
      u.uBend.value.set(this.cloth.x * c, this.cloth.x * s + this.yaw.v * .006); u.uDim.value = this.dim.x;
    }
    return on;
  }
}
