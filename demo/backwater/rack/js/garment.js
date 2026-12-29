// One garment on its hanger. The cloth is a real mesh cut to the garment's own outline
// (tools/backwater_shapes.py), wearing the store's photos front and back.
// Layers, back to front: back panel, inside of the collar or hood, hanger and hook, front panel.
import * as T from './three.min.js';
import { Spring } from './physics.js';
import { surface } from './room.js';

export const DROP = .165;              // rail center down to the hanger's shoulders

// how each kind of garment moves: swing = how far, pace = how fast, bend = how soft the cloth is
const FEEL = {
  tee: { swing: .075, pace: 1, bend: 1 }, polo: { swing: .07, pace: .95, bend: .85 },
  hoodie: { swing: .055, pace: .8, bend: .55 }, hoodie2: { swing: .055, pace: .78, bend: .5 },
  jacket: { swing: .04, pace: .74, bend: .16 }, jacketw: { swing: .045, pace: .78, bend: .2 },
};

// ---- shared hanger parts
let parts;
export function hangerParts() {
  if (parts) return parts;
  const s = new T.Shape();              // contoured wooden shoulders with rounded ends
  s.moveTo(-.246, -.124); s.bezierCurveTo(-.2, -.094, -.12, -.06, -.05, -.03); s.bezierCurveTo(-.03, -.018, -.022, .004, 0, .004);
  s.bezierCurveTo(.022, .004, .03, -.018, .05, -.03); s.bezierCurveTo(.12, -.06, .2, -.094, .246, -.124);
  s.bezierCurveTo(.262, -.136, .254, -.158, .236, -.154); s.bezierCurveTo(.18, -.126, .1, -.09, 0, -.07); s.bezierCurveTo(-.1, -.09, -.18, -.126, -.236, -.154); s.bezierCurveTo(-.254, -.158, -.262, -.136, -.246, -.124);
  const wood = new T.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelThickness: .006, bevelSize: .0045, bevelSegments: 4, curveSegments: 18 });
  wood.translate(0, 0, -.003);
  // shoulders sweep forward a little at the ends, the way a suit hanger does
  const p = wood.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 + .35 * Math.min(1, Math.abs(p.getX(i)) / .25)));
  wood.computeVertexNormals();
  const t = surface('walnut-v2', 1.9, 3.2);
  // brushed steel hook: up out of the wood, out to the front, over the rail, down behind it
  const r = .0315, pts = [[0, -.172], [0, -.085], [.003, -.06], [.019, -.043]].map(p => new T.Vector3(0, p[1], p[0]));
  for (let a = -40; a <= 212; a += 18) pts.push(new T.Vector3(0, Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r));
  const hook = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 64, .0046, 10);
  const tip = new T.SphereGeometry(.0058, 12, 8), e = pts[pts.length - 1]; tip.translate(e.x, e.y, e.z);
  return parts = {
    wood, hook, tip, ferrule: new T.CylinderGeometry(.0085, .0105, .014, 18),
    woodMat: new T.MeshStandardMaterial({ map: t, color: '#c9b8aa', roughness: .46, envMapIntensity: .8 }),
    metal: new T.MeshStandardMaterial({ color: '#c4c1bb', roughness: .3, metalness: 1, envMapIntensity: 1.5 }),
  };
}

// ---- cloth. Soft folds that deepen toward the hem, and a bend that follows the swing.
const HEAD = `
uniform vec2 uBend; uniform float uSeed; uniform float uHem; uniform float uSoft;
float foldZ(float x, float h){ return uSoft * h * h * (.009 * sin(x * 21. + uSeed) + .008 * sin(x * 8. + uSeed * 2.3)); }
float foldD(float x, float h){ return uSoft * h * h * (.189 * cos(x * 21. + uSeed) + .064 * cos(x * 8. + uSeed * 2.3)); }`;
const VERT = `
#include <begin_vertex>
float hang = clamp(-position.y / .95, 0., 1.);
transformed.z += foldZ(position.x, hang);
transformed.x += uBend.x * hang * hang;
transformed.z += uBend.y * hang * hang;`;

export function clothMaterial(seed, soft, hem, inside) {
  const m = new T.MeshLambertMaterial({ side: inside ? 0 : T.DoubleSide });
  const u = m.userData.u = { uBend: { value: new T.Vector2() }, uSeed: { value: seed }, uSoft: { value: soft }, uHem: { value: hem ? 1 : 0 }, uCloth: { value: new T.Color('#777') }, uDim: { value: 1 }, uIn: { value: inside ? 1 : 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + HEAD)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.x -= foldD(position.x, clamp(-position.y / .95, 0., 1.)) * objectNormal.z;')
      .replace('#include <begin_vertex>', VERT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCloth; uniform float uDim; uniform float uHem; uniform float uIn;')
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        diffuseColor.rgb *= texture2D(map, vMapUv).rgb;      // the cut edge is the mesh itself, so the picture's own transparency is not needed
        #endif
        if (!gl_FrontFacing) diffuseColor.rgb = uCloth * .42;                      // the inside of the cloth
        else if (uIn > .5) diffuseColor.rgb *= .8;                                 // less light gets inside the collar
        else if (uHem > .5 && vMapUv.y < .034) {
          float st = step(.35, fract(vMapUv.x * 150.));
          float l = smoothstep(.0014, .0, abs(vMapUv.y - .0305)) + smoothstep(.0014, .0, abs(vMapUv.y - .0245));
          diffuseColor.rgb *= 1. - .24 * l * st - .05;
        }
        diffuseColor.rgb *= uDim * vec3(1., 1.055, 1.115);`);
  };
  m.customProgramCacheKey = () => 'cloth2';
  return m;
}

// shape file: counts, x, y, front z, back z, collar z (x 10000), front and back photo positions, triangles
export function readShape(b) {
  const [n, a, c, d] = new Uint32Array(b, 0, 4), Z = new Int16Array(b, 16, n * 5), W = new Uint16Array(b, 16 + n * 10, n * 4), I = 16 + n * 18;
  const uv = o => new T.BufferAttribute(Float32Array.from(W.subarray(o, o + n * 2), v => v / 65535), 2), U = [uv(0), uv(n * 2)];
  const one = (z, u, o, k) => {
    const g = new T.BufferGeometry(), p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = Z[i] / 1e4; p[i * 3 + 1] = Z[n + i] / 1e4; p[i * 3 + 2] = Z[n * z + i] / 1e4; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', u); g.setIndex(new T.BufferAttribute(new Uint16Array(b, I + o * 2, k), 1));
    g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.25; return g;
  };
  return { f: one(2, U[0], 0, a), b: one(3, U[1], a, c), i: one(4, U[0], a + c, d) };
}

export class Garment {
  constructor(product, i, geo, wood, shadows) {
    const p = hangerParts(), k = this.feel = FEEL[product.kind] || FEEL.tee;
    this.product = product; this.i = i; this.color = product.colors[0];
    this.group = new T.Group();             // slides on the rail
    this.swing = new T.Group();             // swings from the rail
    this.turn = new T.Group();              // swivels at the hook
    this.group.add(this.swing); this.swing.add(this.turn);
    const add = (g, m, to, y) => { const o = new T.Mesh(g, m); o.position.y = y; o.castShadow = shadows; to.add(o); return o; };
    add(p.hook, p.metal, this.swing, 0); add(p.tip, p.metal, this.swing, 0); add(p.ferrule, p.metal, this.turn, -DROP + .008); this.wood = add(p.wood, p.woodMat, this.turn, -DROP);
    const seed = i * 2.1 + 1, tee = product.kind === 'tee';
    this.mat = { f: clothMaterial(seed, k.bend, tee), b: clothMaterial(seed, k.bend, tee), i: clothMaterial(seed, k.bend, false, true) };
    this.mesh = {};
    for (const s of 'fbi') { const m = this.mesh[s] = add(geo[s], this.mat[s], this.turn, -DROP); m.receiveShadow = true; m.visible = false; m.userData.garment = this; }
    this.mesh.i.castShadow = false; this.shape(geo, wood);
    this.face = product.lead === 'b' ? Math.PI : 0;
    const q = k.pace * k.pace;
    this.yaw = new Spring(0, 120 * q, 17 * k.pace); this.sway = new Spring(0, 110 * q, 11 * k.pace); this.cloth = new Spring(0, 95 * q, 11 * k.pace);
    this.flip = new Spring(this.face, 85, 16);
    this.tilt = new Spring(0, 95, 17); this.lift = new Spring(0, 95, 18); this.dim = new Spring(1, 80, 17);
    this.lastX = null; this.lastV = 0;
  }
  shape(geo, wood) { this.geo = geo; for (const s of 'fbi') this.mesh[s].geometry = geo[s]; this.wood.scale.x = wood; }
  step(dt, pl, still) {
    const g = this.group, k = this.feel;
    const v = this.lastX === null ? 0 : (pl.x - this.lastX) / dt;
    if (!still) {
      const push = Math.max(-40, Math.min(40, (v - this.lastV) / dt));
      this.sway.v += push * dt * .27 * k.pace;               // hanger stops, garment keeps going
      this.cloth.v += (push * dt * .09 + this.sway.v * dt * 1.6) * k.bend;
    }
    this.lastX = pl.x; this.lastV = v;
    this.sway.x = Math.max(-k.swing, Math.min(k.swing, this.sway.x)); const c0 = .1 * k.bend; this.cloth.x = Math.max(-c0, Math.min(c0, this.cloth.x));
    this.yaw.t = pl.yaw;
    let on = false;
    for (const s of [this.yaw, this.sway, this.cloth, this.flip, this.tilt, this.lift, this.dim]) on = s.step(dt) || on;
    g.position.set(pl.x, Math.sin(Math.min(1, this.lift.x * 2.2) * Math.PI) * .03, this.lift.x * .75);
    this.swing.rotation.set(-this.tilt.x, 0, this.sway.x);
    this.turn.rotation.y = this.yaw.x + this.flip.x;
    const c = Math.cos(this.turn.rotation.y), s = Math.sin(this.turn.rotation.y);
    for (const k of 'fbi') {
      const u = this.mat[k].userData.u;
      u.uBend.value.set(this.cloth.x * c, this.cloth.x * s + this.yaw.v * .004); u.uDim.value = this.dim.x;
    }
    return on;
  }
}
