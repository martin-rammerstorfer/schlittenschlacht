// 3D-Welt, Figuren und Effekte.
import * as THREE from 'three';
import { MAP, ground, flyY, rng } from './sim.js';
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const geo = { box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(1, 14, 10), dot: new THREE.OctahedronGeometry(1, 0), cone: new THREE.ConeGeometry(1, 1, 8), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cap: new THREE.CapsuleGeometry(1, 1, 4, 10), dome: new THREE.SphereGeometry(1, 14, 7, 0, 6.2832, 0, 1.571), ring: new THREE.TorusGeometry(1, .28, 8, 16) };
geo.prism = (() => { const g = new THREE.BufferGeometry(), a = [-1, 0, 1], b = [1, 0, 1], c = [1, 0, -1], d = [-1, 0, -1], e = [-1, 1, 0], f = [1, 1, 0], v = [a, b, f, a, f, e, c, d, e, c, e, f, b, c, f, d, a, e, a, d, c, a, c, b].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g })();

// Sammelt viele Teile in einer einzigen Geometrie, damit auch Handys flüssig bleiben.
class Batch {
  constructor() { this.p = []; this.n = []; this.c = [] }
  at(x, y, z, a = 0, s = 1) { this.base = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(s, s, s)); return this }
  add(g, col, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, flat) {
    let h = geo[g].index ? geo[g].toNonIndexed() : geo[g].clone(); M.compose(V(x, y, z), Q.setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)); if (this.base) M.premultiply(this.base); h.applyMatrix4(M); if (flat) h.computeVertexNormals();
    C.set(col); const P = h.attributes.position.array, N = h.attributes.normal.array; for (let i = 0; i < P.length; i += 3) { this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.c.push(C.r, C.g, C.b) } h.dispose(); return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g }
}
const lit = new THREE.MeshLambertMaterial({ vertexColors: true }), glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

export const SKINS = [
  { name: 'Klassisch', suit: '#d8232a', sled: '#b3151f', trim: '#ffc94d', deer: '#8a5a34', beard: '#ffffff' },
  { name: 'Elf', suit: '#1f9d55', sled: '#e9f4ec', trim: '#e5322d', deer: '#a06a3c', beard: '#ff9b45', extra: 'elf' },
  { name: 'Frost', suit: '#3aa7ff', sled: '#dff2ff', trim: '#56c4ff', deer: '#eef6ff', beard: '#d8efff' },
  { name: 'König', suit: '#7a35d6', sled: '#f3b51b', trim: '#fff0b0', deer: '#6d4326', beard: '#ffffff', extra: 'crown' },
  { name: 'Cool', suit: '#23252e', sled: '#15161c', trim: '#38ff8b', deer: '#3a3a46', beard: '#2a2320', extra: 'shades' },
  { name: 'Einhorn', suit: '#ff6fb5', sled: '#ffd3ea', trim: '#8f7bff', deer: '#ffffff', beard: '#c9b6ff', extra: 'horn' },
  { name: 'Lebkuchen', suit: '#a8632b', sled: '#8a4a1c', trim: '#ffffff', deer: '#b87333', beard: '#fff3df', extra: 'candy' },
  { name: 'Pirat', suit: '#1f3a68', sled: '#6b4226', trim: '#e8e2d0', deer: '#544133', beard: '#5b3a22', extra: 'pirate' }
];
const cache = {};
function parts(k) {
  if (cache[k]) return cache[k]; const s = SKINS[k], b = new Batch(), g = new Batch(), W = '#ffffff', skin = '#ffc9a3';
  // Schlitten
  b.add('box', s.sled, 0, .55, -.2, 1.7, .7, 2.6).add('box', s.sled, 0, 1.15, -1.35, 1.7, 1.2, .35, -.18).add('cyl', s.sled, 0, .75, 1.12, .55, 1.7, .55, 0, 0, 1.571).add('box', s.trim, 0, .93, -.2, 1.82, .12, 2.62).add('cyl', s.trim, 0, 1.76, -1.47, .14, 1.8, .14, 0, 0, 1.571);
  for (const x of [-.72, .72]) { b.add('box', s.trim, x, -.12, 0, .12, .1, 3.5).add('box', s.trim, x, .14, 1.86, .12, .62, .1, -.5).add('box', s.trim, x, .1, .9, .08, .42, .08).add('box', s.trim, x, .1, -.9, .08, .42, .08) }
  // Sack mit Geschenken
  b.add('ball', '#8d6239', 0, 1.35, -1, .72, .8, .55); [['#2f8cff', -.4, 2, -.95], ['#ffc02e', .1, 2.12, -1.05], ['#23b26d', .5, 1.95, -.9]].forEach(([c, x, y, z], i) => b.add('box', c, x, y, z, .42, .42, .42, .3, i, .2));
  // Weihnachtsmann
  b.add('ball', s.suit, 0, 1.42, .05, .66, .74, .6).add('cyl', '#1c1c22', 0, 1.25, .05, .67, .16, .61).add('box', '#ffc94d', 0, 1.25, .66, .24, .2, .08).add('ball', skin, 0, 2.28, .1, .42);
  b.add('ball', s.beard, 0, 2.02, .3, .4, .42, .3).add('ball', s.beard, -.17, 2.2, .47, .17, .09, .1).add('ball', s.beard, .17, 2.2, .47, .17, .09, .1).add('ball', '#ff9a86', 0, 2.31, .53, .09);
  for (const x of [-1, 1]) { b.add('cap', s.suit, x * .6, 1.6, .38, .19, .3, .19, 1.1, 0, x * .35).add('ball', '#ffffff', x * .48, 1.66, .74, .2).add('ball', '#2b2b33', x * .42, 1.66, .9, .17).add('ball', '#1b1b22', x * .15, 2.4, .47, .055) }
  if (s.extra === 'crown') { b.add('cyl', '#ffc62e', 0, 2.68, .08, .36, .22, .36); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.add('cone', '#ffc62e', Math.sin(a) * .32, 2.92, .08 + Math.cos(a) * .32, .1, .3, .1); g.add('dot', ['#ff3b5c', '#46b4ff'][i % 2], Math.sin(a) * .37, 2.68, .08 + Math.cos(a) * .37, .07) } }
  else if (s.extra === 'pirate') b.add('box', '#16181f', 0, 2.66, .08, 1.25, .16, .6).add('dome', '#16181f', 0, 2.68, .08, .42, .42, .4).add('ball', W, 0, 2.86, .44, .11, .11, .06).add('box', '#16181f', -.16, 2.4, .5, .2, .16, .05).add('box', '#16181f', 0, 2.48, .3, .88, .04, .5);
  else { const h = s.extra === 'elf' ? 1.25 : .85; b.add('ring', W, 0, 2.55, .08, .36, .36, .5, 1.571).add('cone', s.suit, 0, 2.55 + h / 2, .02, .37, h, .37, -.22).add('ball', W, 0, 2.6 + h * .94, -.13 * h - .02, .14) }
  if (s.extra === 'shades') { b.add('box', '#08080c', 0, 2.41, .5, .62, .17, .08); g.add('box', '#38ff8b', 0, 2.52, .5, .64, .03, .09) }
  if (s.extra === 'elf') for (const x of [-1, 1]) b.add('cone', skin, x * .5, 2.34, .08, .1, .4, .06, 0, 0, -x * 1.3);
  if (s.extra === 'candy') for (let i = 0; i < 8; i++) b.add('ball', ['#ff4d5e', '#3ecf7a', '#ffd23e', '#4aa8ff'][i % 4], i % 2 ? .87 : -.87, .6, -1.2 + i * .3, .11);
  // Zugtiere
  for (const x of [-.62, .62]) {
    const d = s.deer; b.add('cap', d, x, .85, 3.2, .33, .5, .36, 1.571).add('cap', d, x, 1.35, 3.86, .17, .32, .17, .6).add('ball', d, x, 1.74, 4.1, .24, .22, .32).add('ball', W, x, 1.0, 2.5, .13).add('ring', s.trim, x, 1.32, 3.84, .19, .19, .2, 2.1).add('ball', '#15151a', x - .17, 1.82, 4.24, .04).add('ball', '#15151a', x + .17, 1.82, 4.24, .04);
    if (s.extra === 'horn') { ['#ff5c8a', '#ffb84d', '#ffe95c', '#5fe08a', '#5aa9ff'].forEach((c, i) => g.add('cone', c, x, 2.04 + i * .11, 4.2 + i * .05, .09 - i * .012, .16, .09 - i * .012, .4)); for (let i = 0; i < 4; i++) b.add('ball', ['#ff8ac0', '#b79bff', '#8fd0ff', '#ffe28a'][i], x, 1.9 - i * .17, 3.86 - i * .1, .12) }
    else for (const y of [-1, 1]) b.add('cyl', '#d9b98a', x + y * .2, 2.12, 3.98, .035, .5, .035, -.2, 0, -y * .45).add('cyl', '#d9b98a', x + y * .36, 2.32, 4.06, .03, .32, .03, .7, 0, -y * .3);
    g.add('ball', x < 0 && s.extra !== 'horn' ? '#ff2b2b' : '#2a1a14', x, 1.72, 4.42, x < 0 ? .1 : .07); b.add('box', '#5b3b22', x, .95, 2, .05, .05, 1.9);
  }
  const leg = new Batch(); for (const x of [-.62, .62]) for (const y of [-.17, .17]) leg.add('cyl', s.deer, x + y, -.36, 0, .07, .72, .07).add('cyl', '#2a1d16', x + y, -.72, 0, .08, .12, .08);
  return cache[k] = { b: b.geo(), g: g.geo(), leg: leg.geo() };
}
export function makeSanta(k) {
  const p = parts(k), o = new THREE.Group(), body = new THREE.Group(); o.add(body); body.add(new THREE.Mesh(p.b, lit), new THREE.Mesh(p.g, glow)); const legs = [2.75, 3.65].map(z => { const m = new THREE.Mesh(p.leg, lit); m.position.set(0, .75, z); body.add(m); return m }); body.position.z = -1.2; o.userData = { body, legs }; return o;
}
export function skinPictures() {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(300, 260, false); const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(21, 300 / 260, .1, 60); c.position.set(6.6, 4.4, 10.2); c.lookAt(.1, 1.35, .7); s.add(new THREE.HemisphereLight('#ffffff', '#6d7fc4', 2.3)); const d = new THREE.DirectionalLight('#fff2dd', 2.4); d.position.set(5, 8, 6); s.add(d);
  const out = SKINS.map((_, i) => { const m = makeSanta(i); s.add(m); r.render(s, c); s.remove(m); return r.domElement.toDataURL('image/webp', .9) }); r.dispose(); r.forceContextLoss(); return out;
}

function radial(stops, size = 128) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, size, size); return new THREE.CanvasTexture(c) }
const halo = radial([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);

export class World {
  constructor(canvas, big) {
    this.big = big; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: big || devicePixelRatio < 2, powerPreference: 'high-performance' }); this.ratio = Math.min(devicePixelRatio || 1, big ? 1.75 : 1.6); r.setPixelRatio(this.ratio); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .95; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.s = new THREE.Scene(); s.fog = new THREE.Fog('#26357a', 45, 190); this.cam = new THREE.PerspectiveCamera(60, 1, .3, 700); this.t = 0; this.players = new Map(); this.shots = []; this.shake = 0;
    s.add(new THREE.HemisphereLight('#7d96f0', '#3a3a78', 1.25)); const moon = new THREE.DirectionalLight('#b4c8ff', 1.7); moon.position.set(-60, 75, -45); moon.castShadow = true; Object.assign(moon.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 10, far: 230 }); moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0008; moon.shadow.normalBias = .3; s.add(moon);
    const warm = new THREE.PointLight('#ffa64a', 420, 50, 1.6); warm.position.set(0, 9, 0); s.add(warm);
    this.sky(); this.land(); this.targets(); this.fx(); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; this.resize(); addEventListener('resize', () => this.resize()); if (big) this.bloom();
  }
  async bloom() {
    try {
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all(['EffectComposer', 'RenderPass', 'UnrealBloomPass', 'OutputPass'].map(n => import(`./vendor/pp/${n}.js`)));
      const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }), c = new EffectComposer(this.r, rt); c.addPass(new RenderPass(this.s, this.cam)); c.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .42, .55, .82)); c.addPass(new OutputPass()); this.comp = c; this.resize();
    } catch (e) { console.warn('Bloom aus', e) }
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 74 : 58; this.cam.updateProjectionMatrix(); if (this.comp) { this.comp.setPixelRatio(this.ratio); this.comp.setSize(w, h) } }
  sky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform float t;float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.54);}
void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.105,.15,.42),vec3(.018,.03,.13),smoothstep(0.,.65,y));c=mix(vec3(.30,.27,.56),c,smoothstep(-.06,.28,y));
float a=atan(n.x,n.z);float w=.33+.07*sin(a*3.+t*.12)+.045*sin(a*7.-t*.2);float band=exp(-pow((y-w)*8.,2.))+.55*exp(-pow((y-w-.13)*11.,2.));float ray=.55+.45*sin(a*42.+sin(a*9.+t*.35)*3.);c+=band*ray*mix(vec3(.05,.62,.42),vec3(.36,.18,.72),smoothstep(w-.04,w+.2,y))*.42*(.6+.4*sin(a*2.+t*.1));
vec3 g=floor(n*170.);float s=step(.9972,h(g));c+=s*smoothstep(.04,.3,y)*(.45+.55*sin(t*2.+h(g+1.)*40.))*vec3(.85,.9,1.);
float m=dot(n,normalize(vec3(-.6,.52,-.5)));float disc=smoothstep(.9972,.9979,m);c=mix(c,vec3(1.,.96,.84)*(1.-.12*h(floor(n*45.))),disc);c+=vec3(.5,.5,.62)*pow(max(m,0.),260.)*.6+vec3(.2,.22,.4)*pow(max(m,0.),18.)*.35;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}); this.skyM = m; const o = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), m); o.renderOrder = -2; this.skyO = o; this.s.add(o);
    const b = new Batch(), r = rng(7); for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + r() * .15, d = 150 + r() * 50, h = 32 + r() * 42, w = 24 + r() * 20, x = Math.sin(a) * d, z = Math.cos(a) * d; b.add('cone', '#4c5fae', x, h / 2 - 6, z, w, h, w, 0, r() * 3, 0, true).add('cone', '#c3d2ff', x, h * .8 - 6 + .2, z, w * .42, h * .42, w * .42, 0, r() * 3, 0, true) } const mt = new THREE.Mesh(b.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: true })); this.s.add(mt);
  }
  land() {
    const g = new THREE.PlaneGeometry(260, 260, 130, 130); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = [], r = rng(5), a = new THREE.Color('#e9f0ff'), b = new THREE.Color('#b9c6ee'), path = new THREE.Color('#a9a4c0'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); p.setY(i, ground(x, z)); C.copy(a).lerp(b, r() * .3); if (d < 13.5) C.lerp(path, .55); else if (Math.abs(d - 30) < 2.2) C.lerp(path, .35); col.push(C.r, C.g, C.b) } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; this.s.add(m);
    const L = new Batch(), G = new Batch(), W = '#f6f9ff', bulbs = ['#ff4d4d', '#ffd23e', '#49e07d', '#4ab4ff', '#ff7ad1'], halos = [];
    for (const h of MAP.houses) {
      L.at(h.x, h.y, h.z, h.a); G.at(h.x, h.y, h.z, h.a); const { hw, hd, wall, roof } = h; L.add('box', h.col, 0, wall / 2 - 1, 0, hw * 2, wall + 2, hd * 2).add('prism', h.col, 0, wall, 0, hw - .02, roof - .12, hd - .02).add('prism', '#5a3a34', 0, wall - .12, 0, hw + .45, roof + .1, hd + .5).add('prism', W, 0, wall + .06, 0, hw + .52, roof + .22, hd + .56);
      for (const x of [-hw, hw]) for (const z of [-hd, hd]) L.add('box', '#f3e3c8', x, wall / 2, z, .28, wall, .28); L.add('box', '#f3e3c8', 0, wall * .98, hd + .02, hw * 2, .2, .12);
      L.add('box', '#5b3320', 0, 1.05, hd + .03, 1.15, 2.1, .14).add('ring', '#2f8f4d', 0, 1.5, hd + .14, .28, .28, .4).add('box', W, 0, 2.25, hd + .25, 1.6, .16, .6); G.add('dot', '#ffcf5c', .38, 1, hd + .13, .07);
      for (const [x, z, a] of [[-hw * .58, hd, 0], [hw * .58, hd, 0], [-hw * .5, -hd, 0], [hw * .5, -hd, 0], [hw, 0, 1.571], [-hw, 0, 1.571]]) { G.add('box', '#ffc562', x, 1.75, z, .95, 1.05, .12, 0, a); L.add('box', '#fff4df', x, 1.75, z, .09, 1.1, .2, 0, a).add('box', '#fff4df', x, 1.75, z, 1, .09, .2, 0, a).add('box', W, x, 1.18, z, 1.2, .14, .42, 0, a) }
      G.add('ball', '#ffc562', 0, wall + roof * .36, hd - .55 * 0 + .0 - hd * .36 + .35, .001);
      for (let x = -hw - .4, i = 0; x <= hw + .4; x += .62, i++) for (const z of [-1, 1]) G.add('dot', bulbs[(i + h.i) % 5], x, wall - .12 - (i % 2) * .08, z * (hd + .62), .12);
      L.add('box', '#9a4a3a', h.lx, wall + roof + .2, 0, 1.55, 2.5, 1.55).add('box', '#7c392d', h.lx, wall + roof + 1.3, 0, 1.85, .34, 1.85).add('box', '#0d0a10', h.lx, wall + roof + 1.475, 0, 1.25, .02, 1.25); for (const [x, z, sx, sz] of [[0, .8, 1.95, .34], [0, -.8, 1.95, .34], [.8, 0, .34, 1.3], [-.8, 0, .34, 1.3]]) L.add('box', W, h.lx + x, wall + roof + 1.54, z, sx, .16, sz);
      halos.push([h.x + Math.sin(h.a) * (hd + .8), h.y + 1.7, h.z + Math.cos(h.a) * (hd + .8), 8, '#ffa040']);
    }
    // Christbaum
    L.at(0, 0, 0); G.at(0, 0, 0); L.add('cyl', '#5d3a22', 0, 1, 0, .8, 2, .8).add('cyl', '#8f8aa5', 0, .2, 0, 4, .5, 4).add('cyl', W, 0, .48, 0, 3.8, .1, 3.8); for (let i = 0; i < 6; i++) { const y = 2.2 + i * 2.15, w = 4 - i * .6; L.add('cone', i % 2 ? '#1d6b46' : '#238055', 0, y + 1.6, 0, w, 3.6, w, 0, i * .4, 0, true).add('ring', W, 0, y - .05, 0, w * .88, w * .88, .35, 1.571); for (let j = 0; j < 14 - i * 1.6; j++) { const a = j / (14 - i * 1.6) * 6.283 + i; G.add('ball', bulbs[(i + j) % 5], Math.sin(a) * w * .93, y + .12, Math.cos(a) * w * .93, .2) } } for (let i = 0; i < 90; i++) { const k = i / 90, a = k * 40, w = 3.7 * (1 - k) + .15; G.add('dot', '#ffe9a8', Math.sin(a) * w, 2.6 + k * 13, Math.cos(a) * w, .1) }
    const star = this.star = new THREE.Mesh((() => { const b = new Batch(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.add('cone', '#ffdf6b', Math.sin(a) * .7, Math.cos(a) * .7, 0, .38, 1.3, .26, 0, 0, -a) } b.add('ball', '#fff0b0', 0, 0, 0, .5, .5, .3); return b.geo() })(), glow); star.position.y = 16.9; this.s.add(star); halos.push([0, 16.9, 0, 13, '#ffd977'], [0, 6, 0, 24, '#ff9f4a']);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; L.add('box', bulbs[i % 5], Math.sin(a) * 2.6, .85, Math.cos(a) * 2.6, .8, .7, .8, 0, a).add('box', W, Math.sin(a) * 2.6, .87, Math.cos(a) * 2.6, .16, .72, .84, 0, a) }
    // Kirche
    const t = MAP.tower; L.at(t.x, t.y, t.z, t.a); G.at(t.x, t.y, t.z, t.a); L.add('box', '#8f8fae', 0, 7, 0, 4.4, 18, 4.4).add('box', '#dfe3f5', 0, 16, 0, 5, .5, 5).add('cone', '#3d4a86', 0, 20.4, 0, 3.5, 8.6, 3.5, 0, .3927, 0, true).add('cone', W, 0, 22.7, 0, 1.75, 4.2, 1.75, 0, .3927, 0, true).add('box', '#a5a5c2', 0, 2, -5.4, 5.6, 8, 7).add('prism', W, 0, 6, -5.4, 3.3, 3, 3.9); G.add('box', '#ffd977', 0, 25.2, 0, .14, 1.6, .14).add('box', '#ffd977', 0, 25.5, 0, .8, .14, .14); for (let i = 0; i < 4; i++) { const a = i * 1.571; G.add('cyl', '#fff1c4', Math.sin(a) * 2.22, 13, Math.cos(a) * 2.22, 1.25, .1, 1.25, 1.571 * Math.cos(a), 0, 1.571 * Math.sin(a)); L.add('box', '#23253a', Math.sin(a) * 2.3, 13.35, Math.cos(a) * 2.3, .14, .85, .14).add('box', '#23253a', Math.sin(a) * 2.3 + Math.cos(a) * .3, 13, Math.cos(a) * 2.3 - Math.sin(a) * .3, .7, .14, .14, 0, a); G.add('box', '#ffb95c', Math.sin(a) * 2.2, 8, Math.cos(a) * 2.2, .9, 2.4, .1, 0, a) } halos.push([t.x, t.y + 13, t.z, 11, '#ffcf7a']);
    for (const x of MAP.stalls) { L.at(x.x, 0, x.z, x.a); G.at(x.x, 0, x.z, x.a); L.add('box', '#7a4b2b', 0, .55, .7, 3, 1.1, .3).add('box', '#7a4b2b', 0, 1.2, -.8, 3, 2.4, .15); for (const a of [-1.4, 1.4]) for (const b of [-.8, .8]) L.add('box', '#5e3820', a, 1.3, b, .12, 2.6, .12); for (let i = 0; i < 6; i++) L.add('box', i % 2 ? W : ['#d8232a', '#1f9d55', '#2f7de0'][x.i % 3], -1.35 + i * .54, 2.72, .1, .54, .12, 2.5, .22); for (let i = 0; i < 5; i++) { L.add('ball', bulbs[i], -1.1 + i * .55, 1.25, .7, .16); G.add('dot', '#ffd98a', -1.3 + i * .65, 2.4, 1.2, .09) } halos.push([x.x, 2, x.z, 6, '#ffb45e']) }
    for (const l of MAP.lamps) { const y = ground(l.x, l.z); L.at(l.x, y, l.z); G.at(l.x, y, l.z); L.add('cyl', '#22243a', 0, 1.6, 0, .09, 3.2, .09).add('cone', '#22243a', 0, 3.95, 0, .42, .35, .42).add('cone', W, 0, 4.06, 0, .4, .25, .4); G.add('box', '#ffd98a', 0, 3.5, 0, .4, .6, .4); halos.push([l.x, y + 3.5, l.z, 6, '#ffbf6b']) }
    for (const n of MAP.snowmen) { L.at(n.x, ground(n.x, n.z), n.z, n.a); L.add('ball', W, 0, .7, 0, .85).add('ball', W, 0, 1.75, 0, .6).add('ball', W, 0, 2.55, 0, .42).add('cone', '#ff8a2b', 0, 2.55, .55, .08, .45, .08, 1.571).add('cyl', '#23253a', 0, 2.92, 0, .5, .06, .5).add('cyl', '#23253a', 0, 3.2, 0, .32, .55, .32).add('ring', '#e5322d', 0, 2.2, 0, .4, .4, .4, 1.571); for (const x of [-.14, .14]) L.add('ball', '#15151a', x, 2.66, .38, .05) }
    const tg = new Batch(); for (let i = 0; i < 3; i++) { const w = 1.65 - i * .42, y = 1.1 + i * 1.25; tg.add('cone', ['#2a6b58', '#317a62', '#388a6c'][i], 0, y + .8, 0, w, 2.1, w, 0, i, 0, true).add('cone', '#eaf1ff', 0, y + 1.25, 0, w * .62, 1.25, w * .62, 0, i, 0, true) } tg.add('cyl', '#54372a', 0, .5, 0, .22, 1.2, .22); const trees = new THREE.InstancedMesh(tg.geo(), lit, MAP.trees.length); MAP.trees.forEach((q, i) => { M.compose(V(q.x, ground(q.x, q.z) - .1, q.z), Q.setFromAxisAngle(V(0, 1, 0), i), V(q.s, q.s * (1 + (i % 5) * .06), q.s)); trees.setMatrixAt(i, M) }); trees.castShadow = true; trees.frustumCulled = false; this.s.add(trees);
    const lm = new THREE.Mesh(L.geo(), lit), gm = new THREE.Mesh(G.geo(), glow); lm.castShadow = lm.receiveShadow = true; this.s.add(lm, gm);
    for (const [x, y, z, sz, c] of halos) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 })); sp.position.set(x, y, z); sp.scale.setScalar(sz); this.s.add(sp) }
  }
  targets() {
    const n = MAP.houses.length, beam = new THREE.CylinderGeometry(.75, .62, 1, 14, 1, true); beam.translate(0, .5, 0); const uv = beam.attributes.position, col = []; for (let i = 0; i < uv.count; i++) { const k = 1 - uv.getY(i); col.push(k * k, k * k, k * k) } beam.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, opacity: .55 }); this.beams = new THREE.InstancedMesh(beam, mat, n); this.rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1.35, .13, 8, 28).rotateX(1.571), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), n); this.beams.frustumCulled = this.rings.frustumCulled = false; for (let i = 0; i < n; i++) { this.beams.setColorAt(i, C.set('#6fffb0')); this.rings.setColorAt(i, C) } this.s.add(this.beams, this.rings); this.on = MAP.houses.map(() => 1);
    const k = new Batch(); k.add('cyl', '#c98242', 0, 0, 0, 1, .28, 1, 1.571); for (let i = 0; i < 8; i++) { const a = i * 2.4, d = .25 + (i % 3) * .26; for (const z of [-.15, .15]) k.add('ball', '#4a2714', Math.sin(a) * d, Math.cos(a) * d, z, .13) } const kg = k.geo(); this.cookies = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(kg, lit), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffcf6b', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55 })); h.scale.setScalar(5); m.add(h); m.visible = false; this.s.add(m); return m });
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.lineWidth = 9; x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(64, 64, 50, i * 1.571 + .35, i * 1.571 + 1.22); x.stroke() } x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 7, 0, 7); x.fill(); this.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false, toneMapped: false })); this.mark.renderOrder = 9; this.mark.visible = false; this.s.add(this.mark);
    const ab = new Batch(); ab.add('cone', '#7dffb8', 0, 0, .55, .42, .9, .2, 1.571).add('box', '#7dffb8', 0, 0, -.25, .3, .14, .8); this.arrow = new THREE.Mesh(ab.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, depthTest: false, transparent: true, opacity: .95 })); this.arrow.renderOrder = 8; this.arrow.visible = false; this.s.add(this.arrow);
  }
  fx() {
    const N = this.big ? 2600 : 1100, p = new Float32Array(N * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * 70; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.snowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, o: { value: V() }, k: { value: 1 } }, vertexShader: 'uniform float t,k;uniform vec3 o;varying float a;void main(){vec3 p=position;p.y-=t*(3.+mod(p.x*7.,2.));p.x+=sin(t*.7+p.z)*1.2;p=mod(p-o,70.)-35.;vec4 v=viewMatrix*vec4(p+o,1.);a=smoothstep(35.,15.,length(p));gl_PointSize=k*min(11.,70./-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.15,d)*a*.8);}' }); const m = new THREE.Points(g, this.snowM); m.frustumCulled = false; this.s.add(m);
    const K = this.K = 600; this.pp = Array.from({ length: K }, () => ({ l: 0 })); this.pi = 0; const pg = new THREE.BufferGeometry(); this.pa = new THREE.BufferAttribute(new Float32Array(K * 3).fill(-99), 3); this.pc = new THREE.BufferAttribute(new Float32Array(K * 3), 3); pg.setAttribute('position', this.pa); pg.setAttribute('color', this.pc); const pm = new THREE.Points(pg, new THREE.PointsMaterial({ size: .55, map: halo, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); pm.frustumCulled = false; this.s.add(pm);
    this.giftG = ['#e5322d', '#2f8cff', '#23b26d', '#ffb000', '#b04cff'].map(c => new Batch().add('box', c, 0, 0, 0, .85).add('box', '#fff6d8', 0, 0, 0, .2, .88, .88).add('box', '#fff6d8', 0, 0, 0, .88, .88, .2).add('ring', '#fff6d8', -.14, .5, 0, .14, .14, .14, 0, .5).add('ring', '#fff6d8', .14, .5, 0, .14, .14, .14, 0, -.5).geo()); this.shadowG = new THREE.CircleGeometry(1, 20).rotateX(-1.571); this.shadowM = new THREE.MeshBasicMaterial({ color: '#0a1030', transparent: true, opacity: .38, depthWrite: false });
  }
  burst(x, y, z, cols, n = 24, v = 6, up = 4, life = 1) { for (let i = 0; i < n; i++) { const q = this.pp[this.pi], a = Math.random() * 6.283, s = Math.random() * v; Object.assign(q, { x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: up * (.4 + Math.random()), l: life * (.6 + Math.random() * .6) }); C.set(cols[i % cols.length]); this.pc.setXYZ(this.pi, C.r, C.g, C.b); this.pi = (this.pi + 1) % this.K } this.pc.needsUpdate = true }
  shot(o) { const m = new THREE.Mesh(this.giftG[o.o % 5], lit); m.position.set(o.x, o.y, o.z); this.s.add(m); const s = { ...o, m, l: 0 }; this.shots.push(s); return s }
  kill(s) { this.s.remove(s.m); s.dead = true }
  santa(p) {
    let v = this.players.get(p.n); if (v && v.skin !== p.skin) { this.drop(p.n); v = null }
    if (!v) { const o = makeSanta(p.skin), sh = new THREE.Mesh(this.shadowG, this.shadowM); sh.scale.set(1.5, 1, 2.6); v = { o, sh, skin: p.skin, roll: 0, spin: 0, yaw: null, seed: p.n * 1.7 }; if (p.name) { const c = document.createElement('canvas'); c.width = 384; c.height = 72; const x = c.getContext('2d'); x.font = '44px Lilita, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.lineJoin = 'round'; x.strokeStyle = 'rgba(12,18,52,.85)'; x.strokeText(p.name, 192, 38); x.fillStyle = '#fff'; x.fillText(p.name, 192, 38); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(6.4, 1.2, 1); s.position.y = 4.4; o.add(s); v.tag = s } this.s.add(o, sh); this.players.set(p.n, v) }
    return v;
  }
  drop(n) { const v = this.players.get(n); if (v) { this.s.remove(v.o, v.sh); this.players.delete(n) } }
  pose(v, p, dt) {
    v.yaw ??= p.yaw;
    const dy = Math.atan2(Math.sin(p.yaw - v.yaw), Math.cos(p.yaw - v.yaw)), rate = dt > 0 ? dy / dt : 0; v.yaw = p.yaw; v.roll += (Math.max(-.6, Math.min(.6, -rate * .3)) - v.roll) * Math.min(1, dt * 6); v.spin = p.spin ? v.spin + dt * 11 : v.spin % 6.283 > .3 && v.spin ? Math.min(v.spin + dt * 11, Math.ceil(v.spin / 6.283) * 6.283) % 6.283 : 0; v.dip = (v.dip || 0) + ((p.spin ? 2 : 0) - (v.dip || 0)) * Math.min(1, dt * 5);
    v.o.position.set(p.x, flyY(p.x, p.z) - v.dip + Math.sin(this.t * 2.2 + v.seed) * .22, p.z); v.o.rotation.y = p.yaw + v.spin; const b = v.o.userData; b.body.rotation.z = v.roll + (p.spin ? Math.sin(this.t * 13) * .35 : 0); b.body.rotation.x = p.turbo ? -.13 : Math.sin(this.t * 2.2 + v.seed) * .03; const g = this.t * (p.turbo ? 17 : 10) + v.seed; b.legs[0].rotation.x = Math.sin(g) * .75; b.legs[1].rotation.x = Math.sin(g + 2.4) * .75; v.o.visible = !(p.prot && !p.spin && Math.floor(this.t * 9) % 3 === 0); v.sh.position.set(p.x, ground(p.x, p.z) + .12, p.z); v.sh.rotation.y = p.yaw; if (v.tag) v.tag.visible = !p.me;
    if (Math.random() < dt * (p.turbo ? 55 : 9)) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw); this.burst(p.x - s * 3, v.o.position.y + .2, p.z - c * 3, p.turbo ? ['#ffd23e', '#ff7a3e', '#fff'] : ['#ffe9a8', '#cfe3ff'], 1, 1, .5, .7) }
  }
  frame(dt, st) {
    this.t += dt; const t = this.t; this.skyM.uniforms.t.value = t; this.snowM.uniforms.t.value = t; this.snowM.uniforms.k.value = this.ratio * 1.6; this.snowM.uniforms.o.value.copy(this.cam.position); this.skyO.position.copy(this.cam.position); this.star.rotation.y = t * .8;
    MAP.houses.forEach((h, i) => { const g = st.gold === i, want = st.open[i] ? 1 : 0; this.on[i] += (want - this.on[i]) * Math.min(1, dt * 6); const k = Math.max(.001, this.on[i]), pu = 1 + Math.sin(t * 4 + i) * .1; C.set(g ? '#ffc21f' : '#4dffa0'); this.beams.setColorAt(i, C); this.rings.setColorAt(i, C); M.compose(V(h.cx, h.cy - .2, h.cz), Q.identity(), V(k * (g ? 2 : 1), k * (g ? 60 : 9), k * (g ? 2 : 1))); this.beams.setMatrixAt(i, M); M.compose(V(h.cx, h.cy + .55 + Math.sin(t * 3 + i) * .18, h.cz), Q.identity(), V(k * pu * (g ? 1.4 : 1), k, k * pu * (g ? 1.4 : 1))); this.rings.setMatrixAt(i, M) }); for (const m of [this.beams, this.rings]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true }
    this.cookies.forEach((m, i) => { const c = st.cookies[i]; m.visible = !!c; if (c) { m.position.set(c[0], flyY(c[0], c[1]) + 1 + Math.sin(t * 2 + i) * .3, c[1]); m.rotation.y = t * 1.8 + i } });
    for (const s of this.shots) { s.l += dt; s.x += s.vx * dt; s.z += s.vz * dt; s.vy -= 16 * dt; s.y += s.vy * dt; s.m.position.set(s.x, s.y, s.z); s.m.rotation.set(s.l * 5, s.l * 4, 0); if (Math.random() < dt * 40) this.burst(s.x, s.y, s.z, ['#fff', '#ffd86b'], 1, .6, .3, .6); if (s.l > 5 || s.y < ground(s.x, s.z) - 1) this.kill(s) } this.shots = this.shots.filter(s => !s.dead);
    for (let i = 0; i < this.K; i++) { const q = this.pp[i]; if (q.l <= 0) continue; q.l -= dt; q.vy -= 7 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.l <= 0) q.y = -99; this.pa.setXYZ(i, q.x, q.y, q.z) } this.pa.needsUpdate = true;
    if (this.shake > 0) { this.shake -= dt; const k = this.shake * .9; this.cam.position.x += (Math.random() - .5) * k; this.cam.position.y += (Math.random() - .5) * k }
    if (this.comp) this.comp.render(dt); else this.r.render(this.s, this.cam);
    // Bei schwachen Geräten die Auflösung automatisch senken.
    this.ft = (this.ft || .016) * .97 + dt * .03; this.fc = (this.fc || 0) + 1; if (this.fc > 90) { this.fc = 0; if (this.ft > .03 && this.ratio > .75) { this.ratio = Math.max(.7, this.ratio * .8); if (this.comp && this.ratio < 1) this.comp = null; this.resize() } }
  }
}
