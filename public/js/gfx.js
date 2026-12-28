// Zeichenhelfer für die Comic-Optik: Toon-Material, Umrisslinien und ein Baukasten, der viele Formen zu einer verschmilzt.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';

// Drei weiche Helligkeitsstufen statt harter Übergänge
const ramp = new Uint8Array(64); for (let i = 0; i < 64; i++) { const u = i / 63, st = (a, b) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); }; ramp[i] = 118 + 72 * st(.42, .52) + 65 * st(.72, .8); }
const gradient = new THREE.DataTexture(ramp, 64, 1, THREE.RedFormat); gradient.minFilter = gradient.magFilter = THREE.LinearFilter; gradient.needsUpdate = true;
export const toon = (o = {}) => new THREE.MeshToonMaterial({ gradientMap: gradient, ...o });
export const MAT = toon({ vertexColors: true }), GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
export const GLASS = toon({ vertexColors: true, transparent: true, opacity: .55 });

const INK = (w) => { const m = new THREE.MeshBasicMaterial({ color: 0x1b1a2b, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(3)} * edge;`).replace('void main() {', 'attribute float edge;\nvoid main() {'); }; m.customProgramCacheKey = () => 'ink' + w; return m; };
const inks = {}; export const ink = (w = .035) => inks[w] ??= INK(w);

const cache = {}; const geo = (key, make) => cache[key] ??= make();
export const G = {
  box: (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  rbox: (w, h, d, r = .08, n = 3) => geo(`r${w},${h},${d},${r},${n}`, () => new RoundedBoxGeometry(w, h, d, n, r)),
  ball: (r, a = 20, b = 14) => geo(`s${r},${a}`, () => new THREE.SphereGeometry(r, a, b)),
  dome: (r, a = 20) => geo(`d${r},${a}`, () => new THREE.SphereGeometry(r, a, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
  cyl: (a, b, h, n = 20, open = false) => geo(`c${a},${b},${h},${n},${open}`, () => new THREE.CylinderGeometry(a, b, h, n, 1, open)),
  cone: (r, h, n = 16) => geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)),
  caps: (r, l, n = 14) => geo(`p${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 6, n)),
  tor: (R, r, a = 10, b = 24, arc = Math.PI * 2) => geo(`t${R},${r},${a},${b},${arc}`, () => new THREE.TorusGeometry(R, r, a, b, arc)),
  prism: (w, h, d) => geo(`g${w},${h},${d}`, () => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }),
  lathe: (pts, n = 24) => geo(`l${pts}`, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n)),
};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), N3 = new THREE.Matrix3();
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.e = []; this.edge = 1; this.stack = [new THREE.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  // Alles, was fn zeichnet, wird verschoben, um y gedreht und skaliert
  at(x, y, z, ry, fn, s = 1) { this.stack.push(this.top.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)))); fn(this); this.stack.pop(); return this; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)).premultiply(this.top); N3.getNormalMatrix(M); C.set(color);
    const base = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(V.x, V.y, V.z); V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z); this.c.push(C.r, C.g, C.b); this.e.push(this.edge); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i);
    return this;
  }
  tri(a, b, c, color) {                       // einzelne Fläche, Normale aus der Reihenfolge
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = V.set(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]).normalize(), base = this.p.length / 3; C.set(color);
    for (const q of [a, b, c]) { this.p.push(...q); this.n.push(n.x, n.y, n.z); this.c.push(C.r, C.g, C.b); this.e.push(1); } this.i.push(base, base + 1, base + 2); return this;
  }
  quad(a, b, c, d, color) { return this.tri(a, b, c, color).tri(a, c, d, color); }
  // Teile ohne Umrisslinie, zum Beispiel dünne Bügel
  plain(fn) { this.edge = 0; fn(this); this.edge = 1; return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(this.e, 1)); g.setIndex(this.i); return g; }
  mesh(mat = MAT, { cast = true, get = true } = {}) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = get; return m; }
  // Figur mit Umrisslinie
  figure(w = .035) { const g = this.geo(), m = new THREE.Mesh(g, MAT), o = new THREE.Mesh(g, ink(w)), r = new THREE.Group(); m.castShadow = true; r.add(m, o); return r; }
}
