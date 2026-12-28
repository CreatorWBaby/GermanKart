// Zeichenhelfer für die Comic-Optik: Toon-Material, Umrisslinien und ein Baukasten, der viele Formen zu einer verschmilzt.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';

// Drei weiche Helligkeitsstufen statt harter Übergänge
const ramp = new Uint8Array(64); for (let i = 0; i < 64; i++) { const u = i / 63, st = (a, b) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); }; ramp[i] = 118 + 72 * st(.42, .52) + 65 * st(.72, .8); }
const gradient = new THREE.DataTexture(ramp, 64, 1, THREE.RedFormat); gradient.minFilter = gradient.magFilter = THREE.LinearFilter; gradient.needsUpdate = true;
export const toon = (o = {}) => new THREE.MeshToonMaterial({ gradientMap: gradient, ...o });
// Muster je Fläche, im Shader gerechnet: scharf aus der Nähe, weich ausgeblendet in der Ferne. Abschaltbar für hohe Bildraten.
export const DETAIL = { value: 1 }, CLOCK = { value: 0 };
export const PAT = { brick: 1, tiles: 2, wood: 3, stone: 4, leaf: 5, grass: 6, plaster: 7 };
const PATTERN = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 pattern(vec3 c,float k,vec3 p,vec3 n){
  n=normalize(n);vec3 t=abs(n.y)>.96?vec3(1,0,0):normalize(cross(vec3(0,1,0),n));vec3 b=cross(n,t);vec2 u=vec2(dot(p,t),dot(p,b));
  float w=max(fwidth(u.x),fwidth(u.y));
  if(k<1.5){vec2 q=u/vec2(.95,.38);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float e=1.-smoothstep(.12,.42,w);float m=max(step(f.x,.07),step(f.y,.15));float v=h21(floor(q))-.5;return mix(c,mix(c*(1.+v*.34),c*1.25+.1,m),e);}
  if(k<2.5){vec2 q=u/vec2(.85,.75);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float e=1.-smoothstep(.2,.7,w);float a=f.y-.32*(1.-sqrt(max(0.,1.-pow(2.*f.x-1.,2.))));float v=h21(floor(q))-.5;return mix(c,c*(1.+v*.26)*mix(.62,1.08,smoothstep(.02,.2,a)),e);}
  if(k<3.5){vec2 q=u/vec2(4.,.42);float r=floor(q.y);float e=1.-smoothstep(.1,.4,w);float g=vn(vec2(u.x*1.4+r*7.,u.y*13.));return mix(c,c*(.88+.24*g+.14*(h21(vec2(r,3.))-.5))*mix(.6,1.,step(.09,fract(q.y))),e);}
  if(k<4.5){vec2 q=u/vec2(2.3,1.15);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float e=1.-smoothstep(.2,.8,w);float m=max(step(f.x,.035),step(f.y,.07));float v=h21(floor(q))-.5;return mix(c,mix(c*(1.+v*.16+.1*(vn(u*3.)-.5)),c*.72,m),e);}
  if(k<5.5){float e=1.-smoothstep(.15,.7,w);float a=vn(p.xz*2.6+p.y*1.9),d=vn(p.xy*4.3+p.z*3.1);return c*mix(1.,.8+.42*smoothstep(.35,.62,a*.6+d*.4),e)*(.9+.2*vn(p.xz*.5));}
  if(k<6.5){float a=vn(p.xz*.11),d=vn(p.xz*vec2(2.2,3.4)),g=vn(p.xz*vec2(9.,4.));float e=1.-smoothstep(.1,.5,w);return c*(.88+.2*a+(.14*(smoothstep(.45,.6,d)-.5)+.12*(g-.5))*e);}
  float e=1.-smoothstep(.2,.8,w);return c*(1.+(.1*(vn(u*1.3)-.5)+.05*(vn(u*7.)-.5))*e);
}`;
export function detailed(m, { rim = 0, sway = 0 } = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uDetail = DETAIL; s.uniforms.uClock = CLOCK;
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float kind;varying float vKind;varying vec3 vP,vNo;uniform float uClock;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      vKind=kind;vP=position;vNo=normal;
      #ifdef USE_INSTANCING
      ${sway === 1 ? 'float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23;transformed.x+=sin(uClock*2.1+ph)*.16*position.y;transformed.z+=cos(uClock*1.7+ph)*.1*position.y;' : sway === 2 ? 'float ph=instanceMatrix[3].x*7.3+instanceMatrix[3].z*5.1;float hop=abs(sin(uClock*4.4+ph))*step(.35,fract(ph*.37));transformed.y+=hop*.34;if(position.y>1.05&&abs(position.x)>.3)transformed.x+=sin(uClock*9.+ph)*.16;' : ''}
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vKind;varying vec3 vP,vNo;uniform float uDetail;${PATTERN}\nvoid main() {`).replace('#include <color_fragment>', `#include <color_fragment>
      if(uDetail>.5&&vKind>.5)diffuseColor.rgb=pattern(diffuseColor.rgb,floor(vKind+.5),vP,vNo);`)
      .replace('#include <opaque_fragment>', rim ? `vec3 vd=normalize(vViewPosition);float fr=1.-max(0.,dot(normal,vd));outgoingLight+=${rim.toFixed(2)}*smoothstep(.55,.95,fr)*vec3(.85,.93,1.);
      if(uDetail>.5){float gl=max(0.,dot(normal,normalize(vd+vec3(.25,.75,.35))));outgoingLight+=.2*smoothstep(.955,.975,gl);}
      #include <opaque_fragment>` : '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `detail${rim},${sway}`; return m;
}
export const MAT = detailed(toon({ vertexColors: true })), FIG = detailed(toon({ vertexColors: true }), { rim: .3 }), SWAY = detailed(toon({ vertexColors: true, side: THREE.DoubleSide }), { sway: 1 }), CROWD = detailed(toon({ vertexColors: true }), { sway: 2 }), GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
export const GLASS = toon({ vertexColors: true, transparent: true, opacity: .55 });

const INK = (w) => { const m = new THREE.MeshBasicMaterial({ color: 0x1b1a2b, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(3)} * edge;`).replace('void main() {', 'attribute float edge;\nvoid main() {'); }; m.customProgramCacheKey = () => 'ink' + w; return m; };
const inks = {}; export const ink = (w = .035) => inks[w] ??= INK(w);

const cache = {}; const geo = (key, make) => cache[key] ??= make();
// Rundungen gröber rechnen: spart auf niedrigen Grafikstufen viele Dreiecke
let fine = 1; export const setFine = v => { fine = v; };
const seg = n => n <= 8 ? n : Math.max(8, Math.round(n * fine / 2) * 2);
export const G = {
  box: (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  rbox: (w, h, d, r = .08, n = 3, m = Math.max(1, Math.round(n * fine))) => geo(`r${w},${h},${d},${r},${m}`, () => new RoundedBoxGeometry(w, h, d, m, r)),
  ball: (r, a = 20, b = 14) => geo(`s${r},${seg(a)},${b}`, () => new THREE.SphereGeometry(r, seg(a), Math.max(6, Math.round(b * fine)))),
  dome: (r, a = 20) => geo(`d${r},${seg(a)}`, () => new THREE.SphereGeometry(r, seg(a), Math.max(5, Math.round(10 * fine)), 0, Math.PI * 2, 0, Math.PI / 2)),
  cyl: (a, b, h, n = 20, open = false) => geo(`c${a},${b},${h},${seg(n)},${open}`, () => new THREE.CylinderGeometry(a, b, h, seg(n), 1, open)),
  cone: (r, h, n = 16) => geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)),
  caps: (r, l, n = 14) => geo(`p${r},${l},${seg(n)}`, () => new THREE.CapsuleGeometry(r, l, fine < .9 ? 4 : 6, seg(n))),
  tor: (R, r, a = 10, b = 24, arc = Math.PI * 2) => geo(`t${R},${r},${seg(a)},${seg(b)},${arc}`, () => new THREE.TorusGeometry(R, r, seg(a), seg(b), arc)),
  prism: (w, h, d) => geo(`g${w},${h},${d}`, () => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }),
  lathe: (pts, n = 24) => geo(`l${pts},${seg(n)}`, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg(n))),
};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), N3 = new THREE.Matrix3();
export class Build {
  // kinds: Zuordnung Farbe -> Muster
  constructor(kinds = null) { this.kinds = kinds; this.kind = 0; this.kd = []; this.p = []; this.n = []; this.c = []; this.i = []; this.e = []; this.edge = 1; this.stack = [new THREE.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  // Alles, was fn zeichnet, wird verschoben, um y gedreht und skaliert
  at(x, y, z, ry, fn, s = 1) { this.stack.push(this.top.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)))); fn(this); this.stack.pop(); return this; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)).premultiply(this.top); N3.getNormalMatrix(M); C.set(color);
    const kd = this.kind || this.kinds?.get(color) || 0, base = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(V.x, V.y, V.z); V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z); this.c.push(C.r, C.g, C.b); this.e.push(this.edge); this.kd.push(kd); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i);
    return this;
  }
  tri(a, b, c, color) {                       // einzelne Fläche, Normale aus der Reihenfolge
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = V.set(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]).normalize(), base = this.p.length / 3; C.set(color);
    for (const q of [a, b, c]) { this.p.push(...q); this.n.push(n.x, n.y, n.z); this.c.push(C.r, C.g, C.b); this.e.push(1); this.kd.push(this.kind); } this.i.push(base, base + 1, base + 2); return this;
  }
  quad(a, b, c, d, color) { return this.tri(a, b, c, color).tri(a, c, d, color); }
  // Teile ohne Umrisslinie, zum Beispiel dünne Bügel
  plain(fn) { this.edge = 0; fn(this); this.edge = 1; return this; }
  // Alles in fn bekommt dieses Muster
  as(kind, fn) { const o = this.kind; this.kind = kind; fn(this); this.kind = o; return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(this.kd, 1)); g.setAttribute('edge', new THREE.Float32BufferAttribute(this.e, 1)); g.setIndex(this.i); return g; }
  mesh(mat = MAT, { cast = true, get = true } = {}) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = get; return m; }
  // Figur mit Umrisslinie
  figure(w = .035) { const g = this.geo(), m = new THREE.Mesh(g, FIG), o = new THREE.Mesh(g, ink(w)), r = new THREE.Group(); m.castShadow = true; r.add(m, o); return r; }
}
