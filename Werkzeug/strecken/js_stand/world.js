// Kulisse: Gelände, Fahrbahn, Hindernisse und die Wahrzeichen der Bundesländer.
import * as THREE from 'three';
import { belebe } from './leben.js';
import { szenen } from './szenen.js';
import { setFine, fine, G, Build, toon, roadMaterial, waterMaterial, CLOCK, REAL, MAT, TREE, SWAY, CROWD, PAT } from './gfx.js';
import { Boxes } from './boxes.js';
import { sample, place, mod, clamp, pressDown, pressWarn, rollerD, PENDEL, ground, inGap, waveH, hang } from './track.js';
import { Wege } from './wege.js';
import { LANDS as EICHEN } from './lands2.js';
import { LANDS as HAMBURG } from './hamburg.js';
import { LANDS as BERLIN } from './berlin.js';
import { LANDS as KIRMES } from './kirmes.js';
import { LANDS as BAYERN, schmuck } from './bayern.js';
import { LANDS as NRW } from './nrw.js';
import { LANDS as BW } from './bw.js';
import { LANDS as SACHSEN } from './sachsen.js';
import { LANDS as NIEDERSACHSEN } from './niedersachsen.js';
import { LANDS as SCHLESWIG, strandball, tieflader } from './schleswig.js';
import { LANDS as LUEBECK, schneeball, kartoffel } from './luebeck.js';
import { LANDS as KIEL, boje } from './kiel.js';
import { LANDS as HESSEN, vorab } from './hessen.js';
const LANDS = { ...EICHEN, ...HAMBURG, ...BERLIN, ...BAYERN, ...NRW, ...BW, ...HESSEN, ...SACHSEN, ...NIEDERSACHSEN, ...SCHLESWIG, ...LUEBECK, ...KIEL, ...KIRMES };
import { Belag, LOSE } from './belag.js';
import { NAME } from './name.js';

const PI = Math.PI, W = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, STEEL = 0x9fb0c2, WIN = 0x4b86b4, LIT = 0xffe08a;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = seed => () => { let t = seed = seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const wave = (x, z) => Math.sin(x * .021 + 1.3) * Math.cos(z * .026) + .5 * Math.sin(x * .05 + z * .043);

// Welche Farbe welches Oberflächenmuster bekommt
const KINDS = new Map(); const pat = (k, ...c) => c.forEach(v => KINDS.set(v, PAT[k]));
pat('brick', 0xa8432f, 0x9c4a34, 0xb04a32, 0x9c3f2c, 0xc05a3c, 0xb0533a, 0xc4634a, 0x9c4632, 0xd07a55, 0xa4523c); pat('tiles', 0xc4452f, 0x7c4030, 0xb4472e, 0x8a4a38, 0x5a4652, 0x7c4a2c, 0x3f73b8, 0x746c80);
pat('stone', 0xf3dfb2, 0xe2c78e, 0xd9cdb8, 0xe6dbc6, 0x8d8496, 0xfdfaf2, 0xb9c4d2, 0x8693a5, 0xe6d2a8, 0x9aa3a8, 0x868f96); pat('wood', 0xa8683a, 0x8a5630, 0x9c6433, 0x9a6236, 0xc78a4e); pat('leaf', 0x2c8a4a, 0x33994f, 0x3daa58, 0x4dbb45, 0x44ab3f, 0x56c64c, 0x62d056, 0x3aa14d, 0x2f8f43);
pat('plaster', 0xffd9a0, 0xf7a98c, 0xbfe3c8, 0xa9cdec, 0xfff0cf, 0xf2c4d6, 0xffc861, 0xf6e7c8, 0xf2b3a0, 0xbfe0ee, 0xe9edf2, 0xdfe8ee, 0xf28b82, 0x9fd3e8, 0xa9d9a0, 0xfff6e2, 0xfff6dc, 0x4fa58b, 0x3fae8e);

const THEMES = {
};
for (const id in LANDS) { THEMES[id] = LANDS[id].th; for (const k in LANDS[id].pats || {}) pat(k, ...LANDS[id].pats[k]); }
function canvasTex(w, h, draw, rep = false) { const c = document.createElement('canvas'); const S = rep ? 1 : Math.max(w, h) <= 1024 ? 2 : 1, g = c.getContext('2d'); c.width = w * S; c.height = h * S; g.scale(S, S); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

// Startampel: hängt an Rohren unter dem Banner. Die Lampen selbst leuchten im Spiel, hier entstehen Gehäuse, Blenden, Schrauben und Kabel
const startampel = b => { const Z = 0x1c1d26, R = 0x343845, GELB = 0xffc21a; b.as(PAT.blech, () => { b.add(G.rbox(6.3, 2.36, .62, .14), Z, 0, 5.25, 0); b.add(G.rbox(6.62, .16, .8, .05), R, 0, 6.42, 0); b.add(G.rbox(6.62, .16, .8, .05), R, 0, 4.08, 0); for (const e of [-1, 1]) b.add(G.rbox(.16, 2.5, .8, .05), R, e * 3.24, 5.25, 0); });
  for (const x of [-2.5, -.95, .95, 2.5]) { b.add(G.cyl(.075, .075, .6, 10), STEEL, x, 6.7, 0); b.add(G.cyl(.17, .17, .07, 12), STEEL, x, 6.5, 0); } for (const e of [-1, 1]) for (let i = 0; i < 3; i++) b.add(G.tor(.32 + i * .05, .025, 6, 14, PI), 0x14151c, e * (1.4 + i * .1), 6.5, .2, 0, 0, 0);
  for (const x of [-1.9, 0, 1.9]) { b.as(PAT.blech, () => b.add(G.rbox(1.62, 2.12, .16, .08), 0x0f1016, x, 5.25, -.36)); for (const y of [5.78, 4.72]) { b.add(G.tor(.43, .055, 10, 28), STEEL, x, y, -.46); b.add(G.cyl(.4, .4, .05, 28), 0x08090c, x, y, -.45, PI / 2); b.as(PAT.blech, () => { b.add(new THREE.CylinderGeometry(.5, .47, .62, 22, 1, true, -PI * .62, PI * 1.24), 0x15161e, x, y, -.76, -PI / 2, 0, 0); b.add(new THREE.CylinderGeometry(.47, .44, .62, 22, 1, true, -PI * .62, PI * 1.24), 0x23252f, x, y, -.76, -PI / 2, 0, 0, -1, 1, 1); }); for (let k = 0; k < 6; k++) b.add(G.cyl(.028, .028, .05, 6), 0xd9dde4, x + Math.sin(k * PI / 3 + .5) * .56, y + Math.cos(k * PI / 3 + .5) * .5, -.45, PI / 2); } }
  for (const x of [-.95, .95]) b.add(G.box(.05, 2, .06), 0x4a4f5c, x, 5.25, -.36); for (let i = 0; i < 14; i++) b.add(G.box(.42, .1, .03), i % 2 ? GELB : 0x15161e, -2.76 + i * .425, 4.08, -.42); for (const e of [-1, 1]) for (const y of [4.3, 6.2]) b.add(G.cyl(.045, .045, .05, 6), 0xd9dde4, e * 3.02, y, -.34, PI / 2);
  for (let i = 0; i < 9; i++) b.add(G.box(.9, .035, .03), 0x4a4f5c, i % 3 * 1.9 - 1.9, 4.9 + (i / 3 | 0) * .25, .33); for (const e of [-1, 1]) { b.add(G.cyl(.11, .13, .1, 12), 0x2a2a38, e * 2.95, 6.56, 0); b.as(PAT.glow, () => b.add(G.dome(.1, 12), 0xffa02a, e * 2.95, 6.6, 0)); } };
export class World {
  constructor(T, quality = 2) {
    vorab(T); for (const l of [NRW.nrw3, ...Object.values(BW), ...Object.values(SACHSEN), ...Object.values(NIEDERSACHSEN), ...Object.values(SCHLESWIG), ...Object.values(LUEBECK), ...Object.values(KIEL)]) l.w = { T }; this.T = T; this.th = THEMES[T.def.id]; this.kinds = new Map(KINDS); if (this.th.night) for (const c of [LIT, 0xfff3b0]) this.kinds.set(c, PAT.glow); this.q = quality; this.root = new THREE.Group(); this.tick = []; this.rnd = rng(T.index * 99 + 5); this.solid = []; this.pools = [];
    const R = this.root; this.b = new Build(this.kinds); this.moving = [];
    this.sky(); this.landmarks(); this.terrain(); this.road(); this.tunnels(); this.crossings(); this.props(); this.gate(); this.leben = belebe(this); this.szenen = szenen(this); this.nature(); this.life(); this.leben.finish();
    R.add(this.b.mesh()); for (const m of [...R.children]) if (m.isMesh && !m.isInstancedMesh) this.cells(m, m === this.sea ? 330 : 110);
  }
  // Teilt ein großes Netz nach Lage in Stücke, damit die Grafikkarte nur sieht, was im Bild liegt. Der Rest hängt als Kind am ersten Stück
  cells(m, size = 110) {
    const g = m.geometry, I = g.index?.array, P = g.attributes.position?.array; if (!I || I.length < 9000 || m === this.dome) return;
    const parts = new Map(); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, k = Math.floor((P[a] + P[b] + P[c]) / 3 / size) * 4096 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / size); let L = parts.get(k); if (!L) parts.set(k, L = []); L.push(I[i], I[i + 1], I[i + 2]); }
    if (parts.size < 2) return; let first = true;
    for (const L of parts.values()) {
      const q = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(L); for (const i of L) box.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += 2;
      if (first) { first = false; m.geometry = q; m.frustumCulled = true; continue; }
      const o = new THREE.Mesh(q, m.material); o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; o.renderOrder = m.renderOrder; o.matrixAutoUpdate = false; m.add(o);
    }
  }
  // Viele gleiche Dinge: Jedes Bild werden nur die gezeichnet, die nah genug und im Blick sind, die entfernten in einfacher Form
  crowded(m, simple = null, at = 70) {
    const n = m.count, src = m.instanceMatrix.array.slice(), col = m.instanceColor?.array.slice(); m.geometry.computeBoundingSphere(); const R = m.geometry.boundingSphere.radius + m.geometry.boundingSphere.center.length(); let f = null;
    if (simple) { f = new THREE.InstancedMesh(simple, m.material, n); f.instanceMatrix.array.set(src); f.receiveShadow = m.receiveShadow; f.frustumCulled = false; if (col) f.setColorAt(0, new THREE.Color()); this.root.add(f); }
    (this.packs ??= []).push({ m, f, n, src, col, R, far: Math.min(700, 60 + R * 75), at });
  }
  cull(cam) {
    if (!this.packs) return; const e = cam.matrixWorld.elements, cx = cam.position.x, cz = cam.position.z, fl = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / fl, fz = -e[10] / fl, half = Math.min(1.5, Math.atan(Math.tan(cam.fov * PI / 360) * cam.aspect) + .16), C = Math.cos(half), W = this.was ??= { x: 1e9, z: 0, fx: 0, fz: 0, C: 0 };
    if (Math.hypot(cx - W.x, cz - W.z) < 1.5 && fx * W.fx + fz * W.fz > .9995 && Math.abs(C - W.C) < .002) return; Object.assign(W, { x: cx, z: cz, fx, fz, C });
    for (const p of this.packs) {
      const { m, f, n, src, col, R, far, at } = p, A = m.instanceMatrix.array, B = f?.instanceMatrix.array, F2 = far * far, N2 = at * at; let a = 0, b = 0;
      for (let i = 0; i < n; i++) {
        const o = i * 16, dx = src[o + 12] - cx, dz = src[o + 14] - cz, d2 = dx * dx + dz * dz; if (d2 > F2) continue; const near = 24 + R * 2; if (d2 > near * near && dx * fx + dz * fz < C * Math.sqrt(d2) - R) continue;
        const far_ = f && d2 > N2, D = far_ ? B : A, k = far_ ? b++ : a++; for (let j = 0; j < 16; j++) D[k * 16 + j] = src[o + j];
        if (col) { const E = (far_ ? f : m).instanceColor.array; E[k * 3] = col[i * 3]; E[k * 3 + 1] = col[i * 3 + 1]; E[k * 3 + 2] = col[i * 3 + 2]; }
      }
      for (const [q, k] of [[m, a], [f, b]]) if (q) { q.count = k; q.visible = k > 0; if (k) { q.instanceMatrix.clearUpdateRanges(); q.instanceMatrix.addUpdateRange(0, k * 16); q.instanceMatrix.needsUpdate = true; if (col) { q.instanceColor.clearUpdateRanges(); q.instanceColor.addUpdateRange(0, k * 3); q.instanceColor.needsUpdate = true; } } }
    }
  }
  // Nächster Streckenpunkt am Boden. Brücken zählen fürs Gelände nicht, aber frei sagt, wie weit auch sie weg sind
  near(x, z) { const T = this.T, oben = T.oben; let best = 1e9, bi = 0, hoch = 1e9; for (let i = 0; i < T.N; i += 4) { const d = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (oben && oben[i]) { if (d < hoch) hoch = d; } else if (d < best) { best = d; bi = i; } } const e = Math.sqrt(best) - T.hw[bi] - T.shoulder; return { quer: Math.abs(T.q?.[bi] ?? 0), d: (x - T.x[bi]) * -T.tz[bi] + (z - T.z[bi]) * T.tx[bi], e, frei: oben ? Math.min(e, Math.sqrt(hoch) - T.hw[bi] - T.shoulder) : e, y: T.y[bi] + (T.q?.[bi] ? T.q[bi] * Math.max(-T.hw[bi] - T.shoulder, Math.min(T.hw[bi] + T.shoulder, (x - T.x[bi]) * -T.tz[bi] + (z - T.z[bi]) * T.tx[bi])) : 0), i: bi, s: bi * T.step }; }
  height(x, z, n = this.near(x, z)) {
    const land = this.land(x, z, n), q = this.special(x, z, n, land); return (q ?? land) - (n.e < 1 && n.quer > .02 ? .9 : 0); // unter überhöhten Kurven liegt das Gelände tiefer, sonst sticht Gras durch die Fahrbahn
  }
  land(x, z, n) {
    const id = this.T.def.id, w = wave(x, z);
    const L = LANDS[id]; if (n.e < 1.5 && !L?.sea) return n.y - .55;
    const rise = smooth(3, 60, n.e), far = smooth(40, 170, n.e);
    let h = n.y - .55 + (this.th.hills * (.45 + .55 * w) * far + w * 1.5) * rise - n.y * far * .6;
    return L?.height ? L.height(h, x, z, n) : h;
  }
  sky() {
    const [a, b] = this.th.sky;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, s: { value: new THREE.Vector3(...this.th.sunDir).normalize() }, night: { value: this.th.night ? 1 : 0 }, clk: CLOCK, on: { value: REAL ? 1 : 0 } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v;uniform vec3 a,b,s;uniform float clk,on,night;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*vn(p);p=m*p;a*=.5;}return s;}
float cl(vec2 p){return fb(p*vec2(1.,1.25)+.6*fb(p*.6+4.)+vec2(clk*.006,0.));}
void main(){vec3 n=normalize(v);vec3 c=mix(b,a,smoothstep(-.02,.55,n.y));
  if(night>.5){vec3 g=n*150.,q=floor(g),f=fract(g)-.5;float r=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);c+=step(.9965,r)*smoothstep(.34,.0,length(f))*(1.2+1.2*sin(clk*2.+r*900.))*smoothstep(.05,.3,n.y);
    float m=dot(n,s);c=mix(c,vec3(1.7,1.65,1.4)*(.8+.3*vn(n.xy*60.)),smoothstep(.9982,.9986,m));c+=vec3(.16,.2,.32)*smoothstep(.95,1.,m);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    return;}
  if(on>.5&&n.y>.0){vec2 p=n.xz/(n.y+.22)*1.5;float k=cl(p),d=smoothstep(.53,.72,k),l=clamp((k-cl(p+normalize(s.xz)*.13))*3.2+.62,0.,1.);vec3 w=mix(mix(b,a,.45)*.92,vec3(1.18,1.14,1.08),l);c=mix(c,w,d*smoothstep(.03,.16,n.y)*.96);}
  float d=dot(n,s);c=mix(c,vec3(1.,.97,.8)*(1.+on*1.5),smoothstep(.9955,.9965,d)+.28*smoothstep(.93,1.,d)*(1.-.55*on));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` }));
    dome.renderOrder = -10; this.root.add(dome); this.dome = dome;
    const c = new Build(), r = this.rnd; if (REAL) return;
    for (let i = 0; i < 26; i++) { const an = r() * PI * 2, d = 380 + r() * 300, x = Math.cos(an) * d, z = Math.sin(an) * d, y = 110 + r() * 130, s = 14 + r() * 18; for (let j = 0; j < 5; j++) c.add(G.ball(1, 14, 10), j % 2 ? 0xffffff : 0xf2f9ff, x + (j - 2) * s * .75, y + (j % 2) * s * .3, z + (r() - .5) * s, 0, 0, 0, s * (1 - Math.abs(j - 2) * .17), s * .62 * (1 - Math.abs(j - 2) * .2), s * .8); }
    const m = new THREE.Mesh(c.geo(), toon({ vertexColors: true, fog: false, emissive: 0x8899aa, emissiveIntensity: .35 })); this.root.add(m); this.tick.push(t => { m.rotation.y = t * .0025; });
  }
  terrain() {
    const T = this.T, xs = T.x, zs = T.z, M = 230, x0 = Math.min(...xs) - M, x1 = Math.max(...xs) + M, z0 = Math.min(...zs) - M, z1 = Math.max(...zs) + M, n = [150, 200, 250, 280][this.q], g = new THREE.PlaneGeometry(1, 1, n, n), P = g.attributes.position, col = [], A = new THREE.Color(this.th.ground), B = new THREE.Color(this.th.ground2), C = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const x = x0 + (P.getX(i) + .5) * (x1 - x0), z = z0 + (.5 - P.getY(i)) * (z1 - z0), h = this.height(x, z); P.setXYZ(i, x, h, z);
      if (REAL) C.copy(A).lerp(B, clamp(.5 + .7 * Math.sin(x * .09 + Math.sin(z * .05) * 2) * Math.cos(z * .08), 0, 1)).multiplyScalar(.8); else C.copy((Math.floor(x / 16) + Math.floor(z / 16)) % 2 ? A : B); if (this.th.water !== undefined && h < -.8 || LANDS[T.def.id]?.sand?.(x, z)) C.set(this.th.ufergrund ?? 0xd8c690); if (this.th.hills > 25 && h > (this.th.kahlab ?? 26)) C.lerp(new THREE.Color(0x9aa58f), smooth(this.th.kahlab ?? 26, (this.th.kahlab ?? 26) + 8, h)); const eigen = LANDS[T.def.id]?.farbe?.(x, z, h); if (eigen !== undefined) C.set(eigen); col.push(C.r, C.g, C.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(P.count).fill(this.th.snow || this.th.hart ? PAT.plaster : PAT.grass), 1)); g.computeVertexNormals(); this.cutTerrain(g);
    // Watt, Sand und Gras haben eigene Oberflächen: je Art ein eigenes Netz mit denselben Punkten
    const art = LANDS[T.def.id]?.art; if (art) { const I = g.index.array, K = Array.from({ length: P.count }, (_, i) => art.call(LANDS[T.def.id], P.getX(i), P.getZ(i), P.getY(i))), L = new Map(); for (let i = 0; i < I.length; i += 3) { const k = Math.min(K[I[i]], K[I[i + 1]], K[I[i + 2]]); if (!L.has(k)) L.set(k, []); L.get(k).push(I[i], I[i + 1], I[i + 2]); } for (const [k, J] of L) { const e = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) e.setAttribute(n, g.attributes[n]); e.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(P.count).fill(k), 1)); e.setIndex(J); const q = new THREE.Mesh(e, MAT); q.receiveShadow = true; q.frustumCulled = false; this.root.add(q); } }
    else { const m = new THREE.Mesh(g, MAT); m.receiveShadow = true; m.frustumCulled = false; this.root.add(m); }
    if (this.th.water !== undefined) this.waters(x0, x1, z0, z1);
  }
  // Streifen entlang der Strecke: pts(p, s) gibt Querschnittspunkte [d, y], uv und Farbe
  strip(cross, { from = 0, to = this.T.len, step = this.T.step, color, uv, mat = MAT, lift = 0, kind = 0, smooth: soft = false, skip = null } = {}) {
    const T = this.T, S = [], pos = [], col = [], uvs = [], idx = [], c = new THREE.Color(), g0 = T.gap;
    const n = Math.max(1, Math.round((to - from) / step)); for (let i = 0; i <= n; i++) S.push(from + (to - from) * i / n);
    if (g0) for (const v of [g0.s0 - .001, g0.s0, g0.s1, g0.s1 + .001]) if (v > from && v < to) S.push(v); S.sort((a, b) => a - b);
    S.forEach((s, i) => {
      const s1 = S[i + 1]; if (s1 === undefined || inGap(T, (s + s1) / 2) || skip?.((s + s1) / 2)) return;
      const rows = [s, s1].map(q => { const p = sample(T, q); return cross(p, q).map(([d, y]) => [p.x - p.tz * d, p.y + hang(T, p, d) + y + lift, p.z + p.tx * d, d]); });
      for (let j = 0; j + 1 < rows[0].length; j++) { const b = pos.length / 3; c.set(color ? color(s, j) : W); for (const [r, k, q] of [[0, j, s], [0, j + 1, s], [1, j + 1, s1], [1, j, s1]]) { pos.push(...rows[r][k].slice(0, 3)); col.push(c.r, c.g, c.b); uvs.push(...(uv ? uv(rows[r][k][3], q) : [0, 0])); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); if (kind) g.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(kind), 1)); g.setIndex(idx); g.computeVertexNormals();
    if (soft) { const N = g.attributes.normal, at = new Map(), key = i => `${Math.round(pos[i * 3] * 200)},${Math.round(pos[i * 3 + 1] * 200)},${Math.round(pos[i * 3 + 2] * 200)}`; for (let i = 0; i < N.count; i++) { const k = key(i), v = at.get(k) ?? at.set(k, [0, 0, 0]).get(k); v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i); } for (let i = 0; i < N.count; i++) { const v = at.get(key(i)), l = Math.hypot(...v) || 1; N.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } }
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.root.add(m); return m;
  }
  road() {
    const T = this.T, th = this.th, sh = T.shoulder;
    const cobble = th.cobble, N = th.pflaster ? [512, 1024, 2048, 2048][this.q] : this.q > 1 ? 1024 : 512;
    const tex = canvasTex(N, 2 * N, (c, w0, h0) => {
      const w = 1024, h = 2048, r = rng(3); c.scale(w0 / w, h0 / h); c.fillStyle = th.road; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.03 + r() * .05})`; c.beginPath(); c.arc(r() * w, r() * h, 1.5 + r() * 5, 0, 7); c.fill(); }
      if (th.pflaster) {                                                     // warmes Pflaster: jeder Stein mit eigener Farbe, Kante und Abnutzung
        c.fillStyle = '#6b5444'; c.fillRect(0, 0, w, h);
        const F = ['#b08a6c', '#a37c60', '#bd9878', '#97725a', '#c4a284', '#a98468', '#b7805f'], bw = 1024 / 46, bh = 2048 / 164;
        for (let y = 0; y < 164; y++) for (let x = -1; x < 47; x++) { const px = x * bw + (y % 2) * bw / 2, py = y * bh; c.fillStyle = F[r() * F.length | 0]; c.beginPath(); c.roundRect(px + 1.4, py + 1.4, bw - 2.6, bh - 2.6, 3); c.fill(); c.fillStyle = 'rgba(255,236,210,.3)'; c.fillRect(px + 3, py + 2.2, bw - 7, 1.6); c.fillStyle = 'rgba(40,20,10,.28)'; c.fillRect(px + 3, py + bh - 3.6, bw - 7, 1.8); if (r() < .5) for (let k = 0; k < 5; k++) { c.fillStyle = `rgba(${r() < .5 ? '255,240,220' : '50,30,20'},${.12 + r() * .2})`; c.fillRect(px + 3 + r() * (bw - 8), py + 3 + r() * (bh - 7), 1 + r() * 3, 1 + r() * 2); } }
        for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * 1900, R = 30 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${r() < .6 ? '50,30,20' : '255,235,200'},.16)`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); }
      }
      else if (cobble) for (let y = 0; y < 64; y++) for (let x = -1; x < 24; x++) { const px = x * 43 + (y % 2) * 21, py = y * 32; c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .1})`; c.beginPath(); c.roundRect(px + 2, py + 2, 39, 28, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 2.5; c.stroke(); }
      else { for (let i = 0; i < 5; i++) { const x = 90 + r() * 700, y = r() * 1700, a = 100 + r() * 170, b = 120 + r() * 260; c.fillStyle = 'rgba(0,0,0,.13)'; c.beginPath(); c.roundRect(x, y, a, b, 12); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 6; c.stroke(); } c.strokeStyle = 'rgba(12,12,20,.42)'; c.lineWidth = 5; c.lineJoin = 'round'; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * 1700; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 7; j++) c.lineTo(x += (r() - .5) * 95, y += 18 + r() * 42); c.stroke(); } }
      if (T.arena) return;                                                   // Auf dem Platz gibt es keine Spuren und keine Linien
      for (const x of [.27, .37, .63, .73]) { const g = c.createLinearGradient(w * x - 42, 0, w * x + 42, 0); g.addColorStop(0, 'rgba(15,15,25,0)'); g.addColorStop(.5, 'rgba(15,15,25,.17)'); g.addColorStop(1, 'rgba(15,15,25,0)'); c.fillStyle = g; c.fillRect(w * x - 42, 0, 84, h); }
      for (const [x, y] of [[.31, .3], [.7, .82]]) { c.fillStyle = '#3b3e48'; c.beginPath(); c.arc(w * x, h * y, 46, 0, 7); c.fill(); c.strokeStyle = '#8a8f9c'; c.lineWidth = 7; c.stroke(); c.lineWidth = 5; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(w * x - 28, h * y + i * 14); c.lineTo(w * x + 28, h * y + i * 14); c.stroke(); } }
      if (th.pflaster) { c.fillStyle = '#e9ddc6'; for (let y = 0; y < h; y += 64) for (const x of [w * .03, w * .97 - 22]) { c.beginPath(); c.roundRect(x, y + 3, 22, 58, 4); c.fill(); } return; }
      c.fillStyle = '#fff'; c.fillRect(w * .035, 0, 18, h); c.fillRect(w * .965 - 18, 0, 18, h); for (let i = 0; i < 4; i++) c.fillRect(w / 2 - 12, i * 512 + 80, 24, 280);
      c.fillStyle = th.road; for (let i = 0; i < 420; i++) { c.globalAlpha = .55; const q = [w * .035 + 9, w * .965 - 9, w / 2][i % 3]; c.beginPath(); c.arc(q + (r() - .5) * 26, r() * h, 1 + r() * 4, 0, 7); c.fill(); } c.globalAlpha = 1;
    }, true);
    const mats = roadMaterial(tex), wet = s => !!this.waterAt(s) && sample(T, s).y < th.water + .35;
    this.boeden(canvasTex, wet); const alt = s => !this.boden(s), planke = s => !this.rand(s);
    this.strip((p, s) => { const h = T.kreuz && Math.abs(s - T.kreuz[1].s) < 40 ? .008 : .02; return [[-p.hw, h], [p.hw, h]]; }, { mat: mats, skip: s => wet(s) || !alt(s) || !!T.kreuz && Math.abs(s - T.kreuz[1].s) < T.kreuz[1].w - .7, uv: T.arena ? (d, s) => { const p = place(T, s, d); return [p.x / 18, p.z / 36]; } : (d, s) => [d > 0 ? 1 : 0, s / 36] });
    // Wie weit außen liegt der Streifen? An einer Kreuzung enden Randstein, Gehweg und Leitplanke verschieden weit vor der Querstraße
    const aussen = f => { const p = sample(T, 0); return Math.min(...f(p, 0).map(q => Math.abs(q[0]))) - p.hw; }; this.kreuzt = (s, weit = sh + 1) => !!T.kreuz && T.kreuz.some((c, i) => Math.abs(mod(s - c.s + T.len / 2, T.len) - T.len / 2) < c.w + (i && weit < sh ? Math.max(weit, .95) : weit));
    this.edge = (f, o) => this.strip(f, { ...o, skip: s => o.wo && !o.wo(s) || T.kreuz && this.kreuzt(s, aussen(f) > sh - .4 ? sh + 1 : .95) || wet(s) || T.trains.some(q => Math.abs(s - q.s) < 2.6) });
    const seg = s => Math.floor(s / 2.6) % 2;
    for (const e of [-1, 1]) {
      const cr = f => (p, s) => e < 0 ? f(p, s).reverse() : f(p, s);
      if (REAL) this.edge(cr(p => [[0, .01], [.05, .07], [.16, .115], [.45, .15], [.74, .115], [.86, .07], [.92, .01]].map(([d, y]) => [e * (p.hw + d), y])), { color: s => seg(s) ? 0xe22b26 : 0xf6f6f2, kind: PAT.gloss, smooth: true, wo: alt });
      else this.edge(cr(p => [[e * p.hw, .025], [e * (p.hw + .45), .12], [e * (p.hw + .9), .025]]), { color: s => seg(s) ? 0xe22b26 : W });
      this.edge(cr(p => [[e * (p.hw + .85), .01], [e * (p.hw + sh + .4), .01]]), { color: () => th.verge, kind: th.grass ? PAT.grass : PAT.stone, wo: s => !LOSE.has(this.boden(s)) }); this.saum(e, cr, th, sh);
      const w = p => p.hw + sh, pan = s => th.wall[Math.floor(s / 4.5) % 2];
      if (!REAL) {
      this.edge(cr(p => [[e * (w(p) - .05), 0], [e * (w(p) - .05), .95], [e * (w(p) + .12), 1.1], [e * (w(p) + .4), 1.1], [e * (w(p) + .55), .95], [e * (w(p) + .55), -3.2]]), { color: (s, j) => j === 4 ? th.verge : pan(s) }).castShadow = true;
      this.edge(cr(p => [[e * (w(p) - .07), .22], [e * (w(p) - .07), .4]]), { color: () => W });
      } else if (th.pflaster) {
        this.edge(cr(p => [[-.12, 0], [-.1, .2], [.02, .26], [.5, .26], [.55, .1]].map(([d, y]) => [e * (w(p) + d), y])), { color: () => 0xe6dbc6, kind: PAT.stone }).castShadow = true;
        this.edge(cr(p => [[e * (w(p) + .55), .1], [e * (w(p) + .55), -3.2]]), { color: () => th.grass ? 0xcdc5b6 : th.verge, kind: PAT.concrete });
        for (const [y0, y1] of [[.56, .72], [.96, 1.12]]) this.edge(cr(p => [[.2, y0], [.14, y0], [.14, y1], [.2, y1], [.2, y0]].map(([d, y]) => [e * (w(p) + d), y])), { color: () => 0xa8683a, kind: PAT.wood }).castShadow = true;
        const post = new Build(); post.add(G.rbox(.18, 1.05, .18, .04, 2), 0x8a5630, 0, .75, 0); post.add(G.cone(.15, .16, 4), 0xc78a4e, 0, 1.36, 0, 0, Math.PI / 4); const P = [];
        for (let s = 0; s < T.len; s += 2.4) { if (wet(s) || inGap(T, s)) continue; const k = sample(T, s), a = place(T, s, e * (w(k) + .24)); P.push([a.x, a.y, a.z, 1, Math.atan2(k.x - a.x, k.z - a.z)]); }
        this.scatter(post.geo(), MAT, P, true);
      } else {
        // Sockel aus lackiertem Beton, darüber eine gewellte Leitplanke aus Stahl auf Pfosten
        this.edge(cr(p => [[-.12, 0], [-.08, .3], [.0, .4], [.12, .44], [.42, .44], [.55, .36], [.58, .1]].map(([d, y]) => [e * (w(p) + d), y])), { color: pan, kind: PAT.gloss, smooth: true, wo: planke }).castShadow = true;
        this.edge(cr(p => [[e * (w(p) + .58), .1], [e * (w(p) + .58), -3.2]]), { color: () => th.grass ? 0xcdc5b6 : th.verge, kind: PAT.concrete, wo: planke }); this.raender(e, cr, w, s => !wet(s) && !inGap(T, s) && !T.trains.some(q => Math.abs(s - q.s) < 2.6));
        this.edge(cr(p => [[.13, .58], [.05, .6], [-.03, .66], [-.03, .72], [.07, .8], [.07, .84], [-.03, .92], [-.03, .98], [.05, 1.04], [.13, 1.06]].map(([d, y]) => [e * (w(p) + d), y])), { color: () => 0xc9d3de, kind: PAT.metal, smooth: true, wo: planke }).castShadow = true;
        this.edge(cr(p => [[e * (w(p) + .13), 1.06], [e * (w(p) + .15), .82], [e * (w(p) + .13), .58]]), { color: () => 0x8b96a4, kind: PAT.metal, wo: planke });
        const post = new Build(); post.add(G.rbox(.14, .85, .16, .03, 2), 0x9fb0c2, 0, .72, 0); post.add(G.cyl(.05, .05, .06, 8), 0x565d6b, 0, .82, -.2, PI / 2); const refl = new Build(); refl.add(G.rbox(.12, .1, .04, .015, 1), W, 0, 0, 0); const P = [], Q = [[], []];
        for (let s = 0, i = 0; s < T.len; s += 2.6, i++) { if (wet(s) || !planke(s) || this.kreuzt(s) || T.trains.some(q => Math.abs(s - q.s) < 2.6) || inGap(T, s) || inGap(T, s + .3) || inGap(T, s - .3)) continue; const k = sample(T, s), a = place(T, s, e * (w(k) + .24)), y = Math.atan2(k.x - a.x, k.z - a.z) + PI; P.push([a.x, a.y, a.z, 1, y]); if (i % 3 === 0) { const f = place(T, s, e * (w(k) + .02)); Q[e > 0 ? 0 : 1].push([f.x, f.y + .82, f.z, 1, y]); } }
        this.scatter(post.geo(), MAT, P); Q.forEach((L, i) => this.scatter(refl.geo(), new THREE.MeshBasicMaterial({ color: i ? 0xffffff : 0xffb52e }), L));
      }
    }
    this.bridges();
    // Schanzen
    for (const r of T.ramps) {
      const p = sample(T, r.s), a = Math.max(-p.hw - sh + .4, r.from), z = Math.min(p.hw + sh - .4, r.to), y = s => r.h * clamp((s - r.s) / r.len, 0, 1) + .04, o = { from: r.s, to: r.s + r.len - .002, step: r.len / 8 };
      this.strip((q, s) => [[a, y(s)], [z, y(s)]], { ...o, kind: REAL ? PAT.gloss : 0, color: s => Math.floor((s - r.s) / (r.len / 8) + .01) % 2 ? 0xff8a1f : 0xffd43a });
      this.strip((q, s) => [[a, 0], [a, y(s)]], { ...o, color: () => 0xd86a12 }); this.strip((q, s) => [[z, y(s)], [z, 0]], { ...o, color: () => 0xd86a12 });
      const e = place(T, r.s + r.len, (a + z) / 2); this.b.at(e.x, e.y, e.z, e.yaw, b => b.add(G.box(z - a, r.h, .1), 0xd86a12, 0, r.h / 2, 0));
    }
    // Abkürzungen: goldene Schanze mit Wegweiser, vor der letzten Runde bei manchen noch mit Schranke
    for (const a of T.abk) {
      this.strip(() => [[a.d0 - 3, .02], [a.d0 + 3, .02]], { from: a.s0 - 4, to: a.s0 + 3, step: 1, mat: MAT, lift: .07, color: s => Math.floor((s - a.s0) / 1.4 + 9) % 2 ? 0xffc62e : 0xfff1b8, kind: PAT.gloss });
      const p = place(T, a.s0 + 3.6, a.d0), yaw = Math.atan2(a.x1 - a.x, a.z1 - a.z);
      this.b.at(p.x, p.y, p.z, yaw, b => { for (const e of [-1, 1]) { b.add(G.cyl(.16, .2, 4.4, 10), GOLD, e * 3.6, 2.2, 0); b.add(G.ball(.34, 10, 8), GOLD, e * 3.6, 4.6, 0); } b.add(G.rbox(7.4, .9, .3, .12, 2), 0x1f57a8, 0, 4.1, 0); for (const x of [-2, 0, 2]) { b.add(G.box(.22, .8, .12), W, x - .22, 4.1, .2, 0, 0, -.8); b.add(G.box(.22, .8, .12), W, x + .22, 4.1, .2, 0, 0, .8); } });
      if (a.finale) { const k = new Build(); for (let i = 0; i < 9; i++) k.add(G.box(.78, .34, .2), i % 2 ? W : 0xd93a32, -3.1 + i * .78, 1.1, 0); for (const e of [-1, 1]) k.add(G.box(.24, 1.4, .24), 0x3b4055, e * 3.5, .7, 0); const g = k.mesh(), q = place(T, a.s0 + 2.8, a.d0); g.position.set(q.x, q.y, q.z); g.rotation.y = q.yaw; this.root.add(g); (this.tore ??= []).push(g); }
    }
    // Schubfelder
    const pad = canvasTex(128, 192, (c, w, h) => { c.fillStyle = '#1467d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#7df4ff'; for (let i = 0; i < 3; i++) { const y = i * 64; c.beginPath(); c.moveTo(10, y + 50); c.lineTo(64, y + 8); c.lineTo(118, y + 50); c.lineTo(118, y + 66); c.lineTo(64, y + 26); c.lineTo(10, y + 66); c.fill(); } }, true), pm = new THREE.MeshBasicMaterial({ map: pad });
    for (const o of T.pads) this.strip((p, s) => [[o.d - o.w, 0], [o.d + o.w, 0]], { from: o.s - o.len / 2, to: o.s + o.len / 2, step: 1, mat: pm, lift: .06, uv: (d, s) => [d < o.d ? 0 : 1, (s - o.s) / 6] });
    this.tick.push(t => { pad.offset.y = -t * 1.6 % 1; });
    const OEL = this.th.oel ?? [0x2b2140, 0x6b4fb0, 0x39b6c9]; for (const o of T.oil) { const b = this.b, p = place(T, o.s, o.d); b.at(p.x, o.y, p.z, 1, q => { if (this.th.oel) q.kind = PAT.gloss; q.add(G.cyl(o.r, o.r, .05, 26), OEL[0], 0, .05, 0); q.add(G.cyl(o.r * .5, o.r * .5, .05, 20), OEL[0], o.r * .8, .045, .6); q.add(G.cyl(o.r * .55, o.r * .5, .05, 20), OEL[1], -.3, .06, .2); q.add(G.cyl(o.r * .3, o.r * .3, .05, 20), OEL[2], -.45, .07, .3); q.kind = 0; }); }
    for (const o of T.stacks) this.b.at(o.x, o.y, o.z, 0, b => { const eigen = LANDS[T.def.id]?.stapel; if (eigen) { eigen(b); return; } for (let i = 0; i < 4; i++) b.add(G.tor(1.05, .4, 10, 22), i % 2 ? W : 0xe22b26, 0, .38 + i * .66, 0, PI / 2); b.add(G.cyl(1, 1, 2.4, 16), DARK, 0, 1.2, 0); });
    // Richtungstafeln an engen Kurven
    let last = -99; const chev = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e22b26'; for (let i = 0; i < 3; i++) { const x = i * 85 + 8; c.beginPath(); c.moveTo(x, 8); c.lineTo(x + 34, 8); c.lineTo(x + 72, 64); c.lineTo(x + 34, 120); c.lineTo(x, 120); c.lineTo(x + 38, 64); c.fill(); } }), cm = toon({ map: chev }), cg = new THREE.PlaneGeometry(4.4, 2.2);
    for (let i = 0; i < T.N; i++) { const s = i * T.step; if (Math.abs(T.k[i]) < .03 || s - last < 13 || !this.open(s)) continue; last = s; const e = -Math.sign(T.k[i]), p = place(T, s, e * (T.hw[i] + sh + 1.4)); const m = new THREE.Mesh(cg, cm); m.position.set(p.x, p.y + 2.5, p.z); m.rotation.y = p.yaw + (e > 0 ? PI + .7 : PI - .7); if (e > 0) m.scale.x = -1; m.material = e > 0 ? (this.cm2 ??= Object.assign(cm.clone(), { side: THREE.BackSide })) : cm; this.root.add(m); this.b.at(p.x, p.y, p.z, m.rotation.y, b => { for (const q of [-1.5, 1.5]) b.add(G.cyl(.09, .09, 5, 8), STEEL, q, .6, -.12); b.add(G.rbox(4.6, 2.4, .1, .04, 2), DARK, 0, 2.5, -.08); }); }
  }
  // Brücken über die eigene Strecke: Deck von unten, Seitenwangen und Joche. Wo unten gefahren wird, bleibt die Durchfahrt frei
  bridges() {
    const T = this.T, sh = T.shoulder;
    for (const z of T.bruecken) {
      if (z.look === 'container') { this.containerdach(z); continue; } if (z.look === 'tieflader') { tieflader(this, z); continue; }
      const stahl = z.look === 'stahl', holz = z.look !== 'stein', F = this.th.stahl ?? [0x59626e, 0x8c97a8], deck = stahl ? F[0] : holz ? 0x8a5630 : 0xd9cdb8, hell = stahl ? F[1] : holz ? 0xc78a4e : 0xe6dbc6, schritt = z.joch ?? 8, o = { from: z.s, to: z.s + z.len, step: 1.5 }, b = this.b;
      this.strip(p => [[p.hw + sh + .75, -1.3], [-(p.hw + sh + .75), -1.3]], { ...o, color: () => deck, kind: stahl ? PAT.metal : holz ? PAT.wood : PAT.concrete }).castShadow = true;
      for (const e of [-1, 1]) this.strip(p => { const d = e * (p.hw + sh + .75); return e > 0 ? [[d, .1], [d, -1.3]] : [[d, -1.3], [d, .1]]; }, { ...o, color: s => Math.floor(s / 3) % 2 ? deck : hell, kind: stahl ? PAT.metal : holz ? PAT.wood : PAT.concrete });
      // Auch tiefer liegende Teile derselben Brücke müssen frei bleiben
      const weg = (x, z, y) => { for (let i = 0; i < T.N; i += 2) if (T.oben?.[i] && T.y[i] < y - 3 && Math.hypot(T.x[i] - x, T.z[i] - z) < T.hw[i] + sh + 1.6) return false; return true; };
      let n = 0;
      for (let s = z.s + 3; s < z.s + z.len - 2; s += schritt, n++) {
        const p = sample(T, s), w = p.hw + sh + .2, a = Math.atan2(p.tx, p.tz), fuss = [-1, 1].map(e => { const q = place(T, s, e * w); return { q, g: this.height(q.x, q.z), e, ok: this.near(q.x, q.z).e > 1.4 && weg(q.x, q.z, p.y) && !LANDS[T.def.id]?.keinjoch?.(q.x, q.z) }; });
        b.at(p.x, p.y, p.z, a, k => { k.add(G.box(2 * w + 1.2, .55, .7), hell, 0, -1.55, 0); });
        for (const f of fuss) {
          if (!f.ok || p.y - f.g < 2.6) continue; const h = p.y - 1.6 - f.g;
          b.at(f.q.x, f.g, f.q.z, a, k => { k.add(holz ? G.box(.7, 1, .7) : G.box(1.8, 1, 1.8), deck, 0, h / 2, 0, 0, 0, 0, 1, h, 1); k.add(G.box(1.5, .7, 1.5), 0x8d8496, 0, .2, 0); });
          // Kreuzstreben zum nächsten Joch
          const s2 = s + schritt; if (holz && s2 < z.s + z.len - 2) { const q2 = place(T, s2, f.e * (sample(T, s2).hw + sh + .2)), dx = q2.x - f.q.x, dz = q2.z - f.q.z, l = Math.hypot(dx, dz), g2 = this.height(q2.x, q2.z); if (this.near(q2.x, q2.z).e > 1.4 && this.near(f.q.x + dx / 2, f.q.z + dz / 2).e > 1.4 && weg(q2.x, q2.z, p.y) && [.25, .5, .75].every(u => weg(f.q.x + dx * u, f.q.z + dz * u, p.y))) { const lo = Math.max(f.g, g2) + .5, hi = Math.min(p.y, sample(T, s2).y) - 2; if (hi - lo > 1.5) { const d = Math.hypot(l, hi - lo), steil = Math.atan2(hi - lo, l), ay = Math.atan2(dx, dz); for (const v of [-1, 1]) b.at(f.q.x + dx / 2, (lo + hi) / 2, f.q.z + dz / 2, ay, k => k.add(G.box(.24, .24, 1), hell, 0, 0, 0, v * steil, 0, 0, 1, 1, d)); b.at(f.q.x + dx / 2, (lo + hi) / 2, f.q.z + dz / 2, ay, k => k.add(G.box(.3, .3, 1), deck, 0, 0, 0, 0, 0, 0, 1, 1, l)); } } }
        }
      }
    }
  }
  // Fahrbahn auf Containerstapeln: außen stehen bunte Container bis zum Boden oder Schiffsdeck, oben liegt ein Stahldeck
  containerdach(z) {
    const T = this.T, sh = T.shoulder, r = this.rnd, o = { from: z.s, to: z.s + z.len, step: 1.5 }, L = [], F = [0xe22b26, 0x2f8fe0, 0x37b34a, 0xff8a1f, 0xf0b92a, 0xe9edf2, 0x7a5ad0, 0x1f7f8a, 0xb0482f];
    this.strip(p => [[p.hw + sh + .7, -.7], [-(p.hw + sh + .7), -.7]], { ...o, color: () => 0x59626e, kind: PAT.metal }).castShadow = true;
    for (const e of [-1, 1]) this.strip(p => { const d = e * (p.hw + sh + .72); return e > 0 ? [[d, .1], [d, -.75]] : [[d, -.75], [d, .1]]; }, { ...o, color: s => Math.floor(s / 1.5) % 2 ? 0xf2c230 : 0x2a2a38, kind: PAT.metal });
    for (let s = z.s + 3.2; s < z.s + z.len - 2; s += 6.25) {
      if (inGap(T, s) || inGap(T, s + 3.2) || inGap(T, s - 3.2)) continue; const p = sample(T, s), w = p.hw + sh - .75, n = Math.floor(2 * w / 2.75);
      for (let i = 0; i <= n; i++) { const rand = i < 2 || i > n - 2, d = -w + i * 2 * w / n, q = place(T, s, d), g = this.deck?.(q.x, q.z) ?? this.height(q.x, q.z); if (g < -1.2) continue; const N = Math.floor((p.y - .75 - g) / 2.6) + 1; for (let k = 0; k < N; k++) if (rand || !k) L.push([q.x, p.y - .75 - 1.35 - k * 2.72, q.z, 1, q.yaw, F[r() * 9 | 0]]); }
    }
    const k = new Build(); k.kind = PAT.metal; k.add(G.box(2.6, 2.66, 6.1), 0xd8d8d8); for (let i = 0; i < 9; i++) k.add(G.box(2.7, 2.2, .3), W, 0, 0, -2.6 + i * .65); for (const x of [-1, 1]) for (const q of [-1, 1]) { k.add(G.box(.2, 2.7, .2), W, x * 1.26, 0, q * 2.98); k.add(G.box(2.7, .18, .2), W, 0, x * 1.26, q * 2.98); } this.scatter(k.geo(), MAT, L, true);
  }
  // Pendel einer Riesenuhr: Achse quer über der Straße, die Scheibe schwingt von Rand zu Rand
  pendel(r) {
    const q = place(this.T, r.s, 0), g = new THREE.Group(), b = new Build(), L = PENDEL.lang; g.position.set(q.x, q.y, q.z); g.rotation.y = q.yaw;
    b.add(G.rbox(.42, L - 1.6, .22, .08), 0xc78a4e, 0, -(L - 1.6) / 2, 0); b.add(G.cyl(.5, .5, 1.1, 16), GOLD, 0, 0, 0, PI / 2); b.add(G.cyl(1.75, 1.75, .5, 32), GOLD, 0, -L, 0, PI / 2); b.add(G.tor(1.75, .2, 10, 36), 0xc78a4e, 0, -L, 0); for (const e of [-1, 1]) { b.add(G.cyl(1.2, 1.2, .1, 28), 0xd93a32, 0, -L, e * .28, PI / 2); b.add(G.ball(.5, 12, 8), GOLD, 0, -L, e * .3, 0, 0, 0, 1, 1, .4); }
    const m = b.figure(.05); m.position.y = PENDEL.hoch; g.add(m); this.root.add(g); return { r, g, m, p: 1 };
  }
  // Rollender Heuballen: aufgerollte Lagen, Netz und abstehende Halme
  heuballen(r) {
    const b = new Build(), g = new THREE.Group(); b.kind = PAT.hair; b.add(G.cyl(1.46, 1.46, 2.5, 30), 0xdcb458, 0, 0, 0, PI / 2); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) b.add(G.tor(.2 + i * .28, .1, 6, 26), i % 2 ? 0xe8c66e : 0xb88f3c, 0, 0, e * 1.24); for (let i = 0; i < 60; i++) { const a = i * 2.4, z = -1.15 + (i * 7 % 60) / 60 * 2.3; b.add(G.cone(.05, .42, 4), i % 3 ? 0xe8c66e : 0xc99f45, Math.sin(a) * 1.5, Math.cos(a) * 1.5, z, 0, 0, -a + 1.1); }
    b.kind = PAT.cloth; for (const z of [-.95, -.32, .32, .95]) b.add(G.tor(1.475, .035, 5, 34), 0xf4f2ea, 0, 0, z); b.kind = 0; const m = b.mesh(); g.add(m); this.root.add(g); return { r, g, m };
  }
  // Große Boßelkugel: rotes Gummi mit gelben Ringen und Noppen
  bosselkugel(r) {
    const b = new Build(), g = new THREE.Group(); b.kind = PAT.rubber; b.add(G.ball(1.5, 36, 26), 0xc92f26, 0, 0, 0); b.kind = PAT.gloss; for (const e of [-1, 1]) { b.add(G.tor(1.2, .1, 8, 40), 0xf5c21a, 0, 0, e * .9); b.add(G.cyl(.62, .62, .1, 28), 0xf4f0e6, 0, 0, e * 1.46, PI / 2); b.add(G.tor(.62, .07, 7, 28), 0x24242c, 0, 0, e * 1.46); b.kind = PAT.metal; b.add(G.ball(.24, 14, 10), 0xffc62e, 0, 0, e * 1.5, 0, 0, 0, 1, 1, .4); b.kind = PAT.gloss; } b.add(G.tor(1.5, .07, 8, 48), 0x24242c, 0, 0, 0); b.kind = PAT.rubber; for (let i = 0; i < 60; i++) { const u = -.86 + 1.72 * (i + .5) / 60, a = i * 2.4, R = Math.sqrt(1 - u * u) * 1.5; if (Math.abs(Math.abs(u * 1.5) - .9) < .16 || Math.abs(u) < .08) continue; b.add(G.ball(.1, 7, 5), 0xa82018, Math.sin(a) * R, Math.cos(a) * R, u * 1.5); } b.kind = 0; const m = b.mesh(); g.add(m); this.root.add(g); return { r, g, m };
  }
  // Rollender Erzbrocken mit Kupfer, Blei und Gold in den Adern
  erzbrocken(r) {
    const b = new Build(), g = new THREE.Group(), f = new THREE.IcosahedronGeometry(1.5, 4), P = f.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + Math.sin(x * 2.3 + 1) * Math.cos(y * 2.1) * .07 + Math.sin(z * 4.7 + x * 3.1) * .035; P.setXYZ(i, x * k, y * k, z * k * .95); } f.computeVertexNormals(); b.kind = PAT.rock; b.add(f, 0x84706a, 0, 0, 0);
    for (let i = 0; i < 46; i++) { const u = 1 - 2 * (i + .5) / 46, a = i * 2.4, R = Math.sqrt(1 - u * u) * 1.5; b.kind = i % 3 ? PAT.metal : PAT.gloss; b.add(new THREE.OctahedronGeometry(.13 + (i % 4) * .05, 0), [0xffc62e, 0xd8dde6, 0xc8763a, 0x4fd0a8][i % 4], Math.sin(a) * R, Math.cos(a) * R, u * 1.42, i, i * 2, 0, 1.5, .8, 1); } b.kind = 0; const m = b.mesh(); g.add(m); this.root.add(g); return { r, g, m };
  }
  props() {
    const T = this.T, R = this.root;
    // Pakete mit Items
    this.boxes = new Boxes(T, R);
    // Rollende Fässer
    this.rollers = T.rollers.map(r => { if (r.pendel) return this.pendel(r); if (r.look === 'heu') return this.heuballen(r); if (r.look === 'erz') return this.erzbrocken(r); if (r.look === 'bossel') return this.bosselkugel(r); if (r.look === 'strandball') return strandball(this, r); if (r.look === 'schneeball') return schneeball(this, r); if (r.look === 'boje') return boje(this, r); if (r.look === 'kartoffel') return kartoffel(this, r); const b = new Build(); b.add(G.lathe([[0, -1.3], [1.15, -1.3], [1.45, -.5], [1.5, 0], [1.45, .5], [1.15, 1.3], [0, 1.3]]), 0xc78a4e, 0, 0, 0, PI / 2); for (const z of [-1, -.45, .45, 1]) b.add(G.tor(Math.abs(z) > .9 ? 1.3 : 1.47, .07, 8, 28), 0x4f5766, 0, 0, z); b.add(G.cyl(.4, .4, 2.7, 6), GOLD, 0, 0, 0, PI / 2); const g = new THREE.Group(), m = b.figure(.06); g.add(m); R.add(g); return { r, g, m }; });
    // Schmiedehämmer
    this.presses = T.presses.map(pr => {
      if (pr.h) return this.kurzhammer(pr);
      const p = sample(T, pr.s), w = p.hw + T.shoulder, a = pr.side < 0 ? -w : pr.side > 0 ? -.4 : -w, z = pr.side > 0 ? w : pr.side < 0 ? .4 : w, g = new THREE.Group(), pl = place(T, pr.s, 0); g.position.set(pl.x, pl.y, pl.z); g.rotation.y = pl.yaw; R.add(g);
      const f = new Build(); for (const e of [-1, 1]) { for (const q of [-1, 1]) f.add(G.rbox(1.2, 15, 1.2, .2), 0xf2c230, e * (w + 1.6), 7.2, q * 2.6); f.add(G.rbox(1.4, 2.6, 7, .3), 0x3b4055, e * (w + 1.6), 1.2, 0); } f.add(G.rbox(2 * w + 5, 2.4, 6.6, .4), 0x3b4055, 0, 14.6, 0); for (let i = 0; i < 9; i++) f.add(G.box(1.1, 2.45, 6.65), i % 2 ? 0xf2c230 : DARK, -w + i * w / 4, 14.6, 0, 0, 0, 0, 1, .4, 1); g.add(f.mesh());
      const s = new Build(), cx = -(a + z) / 2, cw = z - a; s.add(G.rbox(cw, 2.6, pr.half * 2, .25), 0x8c98ab, cx, 1.35, 0); for (let i = 0; i < Math.round(cw / 1.5); i++) s.add(G.box(.75, .75, pr.half * 2 + .06), i % 2 ? 0xffd43a : DARK, cx - cw / 2 + .75 + i * 1.5, .55, 0); s.add(G.cyl(1.1, 1.1, 14, 18), STEEL, cx, 9.4, 0); s.add(G.cyl(1.6, 1.6, 1, 20), 0xe22b26, cx, 3, 0); const st = s.figure(.07); g.add(st);
      const lamp = new THREE.Mesh(G.ball(.75), new THREE.MeshBasicMaterial({ color: 0x35d15a })), l2 = lamp.clone(); lamp.position.set(-w - 1.6, 5.4, -3.6); l2.position.set(w + 1.6, 5.4, -3.6); g.add(lamp, l2);
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(cw, pr.half * 2), new THREE.MeshBasicMaterial({ color: 0xff3b2e, transparent: true, opacity: .25, depthWrite: false })); mark.rotation.x = -PI / 2; mark.position.set(cx, .09, 0); g.add(mark);
      return { pr, st, lamp, mark };
    });
    // Kran: Portal über der Lücke, dazu ein Greifer je Kart
    this.grabs = [];
    if (T.gap) {
      const m = (T.gap.s0 + T.gap.s1) / 2, p = place(T, m, 0), H = 21, L = T.gap.s1 - T.gap.s0 + 22;
      this.b.at(p.x, p.y, p.z, p.yaw, b => { for (const e of [-1, 1]) { b.add(G.rbox(1.6, 1.8, L + 30, .3), 0xe22b26, e * 7, H, 0); for (const q of [-1, 1]) { b.add(G.rbox(1.7, H + 2, 1.7, .3), 0xe22b26, e * 16.4, H / 2 - 1, q * L / 2); b.add(G.rbox(1.9, 1, 1.9, .2), W, e * 16.4, 7, q * L / 2); } for (let i = -5; i <= 5; i++) b.add(G.box(.3, .3, 6), W, e * 7, H + 1.6, i * 6, i % 2 ? .5 : -.5); b.add(G.rbox(1.3, 1.3, L, .25), 0xe22b26, e * 16.4, H - 3, 0); } for (const q of [-1, 1]) b.add(G.rbox(35, 1.8, 1.8, .3), 0xe22b26, 0, H, q * L / 2); b.add(G.rbox(4, 3.4, 4.4, .5), W, 11, H - 2.4, 4); b.add(G.rbox(4.1, 1.5, 3.4, .2), WIN, 11, H - 2.3, 4); });
      const spot = canvasTex(256, 256, (c, w) => { c.fillStyle = '#ffd43a'; c.fillRect(0, 0, w, w); c.fillStyle = '#2a2a38'; for (let i = -2; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 32, 0); c.lineTo(i * 64 - 32, 64 * 1); c.lineTo(i * 64 - 64, 64); c.fill(); c.beginPath(); c.moveTo(i * 64, 192); c.lineTo(i * 64 + 32, 192); c.lineTo(i * 64 - 32, 256); c.lineTo(i * 64 - 64, 256); c.fill(); } c.fillStyle = '#ffd43a'; c.fillRect(0, 64, w, 128); c.fillStyle = '#2a2a38'; c.font = '92px Titan'; c.textAlign = 'center'; c.fillText('KRAN', 128, 160); });
      const pw = sample(T, T.gap.s0 - 5).hw + T.shoulder; this.strip(() => [[-pw + .3, .05], [T.gap.split, .05]], { from: T.gap.s0 - T.gap.grab, to: T.gap.s0 - .1, step: 1, mat: toon({ map: spot }), uv: (d, s) => [(d + pw) / (T.gap.split + pw), (s - T.gap.s0 + T.gap.grab) / T.gap.grab] });
      for (let i = 0; i < 8; i++) { const b = new Build(); b.add(G.rbox(2.6, .5, 1.5, .15), 0xffd43a, 0, 2.95, 0); for (const e of [-1, 1]) for (const q of [-.6, .6]) { b.add(G.rbox(.2, 1.7, .2, .06), DARK, e * 1.2, 2.1, q); b.add(G.cyl(.05, .05, 22, 6), DARK, e * .9, 14, q); } const g = b.mesh(); g.visible = false; R.add(g); this.grabs.push(g); }
    }
  }
  // Lichtflecken auf dem Boden: [x, y, z, Größe, 0, Farbe]
  glowPlanes(list) { const t = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), m = this.scatter(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), list); m.receiveShadow = false; }
  gate() {
    if (this.T.arena) return; const T = this.T, p = place(T, 0, 0), q = sample(T, 0), w = q.hw + T.shoulder + 1;
    const chk = canvasTex(256, 32, (c) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#22222e'; c.fillRect(i * 16, j * 16, 16, 16); } });
    this.strip(k => [[-k.hw, 0], [k.hw, 0]], { from: 0, to: 2.4, step: 1.2, mat: toon({ map: chk }), lift: .05, uv: (d, s) => [d > 0 ? 1 : 0, s / 2.4] });
    const ban = canvasTex(1024, 160, (c, W2, H) => { const g = c.createLinearGradient(0, 0, 0, H); c.fillStyle = '#0b57a4'; c.fillRect(0, 0, W2, H); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.roundRect(12, 12, W2 - 24, H - 24, 26); c.stroke(); c.fillStyle = '#fff'; c.font = '100px Titan'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NAME, W2 / 2, H / 2 + 6); });
    const mat = toon({ map: ban });
    this.b.at(p.x, p.y, p.z, p.yaw, b => { for (const e of [-1, 1]) { b.add(G.cyl(.55, .7, 10, 18), W, e * (w + .6), 5, 0); for (let i = 0; i < 3; i++) b.add(G.cyl(.72, .72, .9, 18), [DARK, 0xe22b26, GOLD][i], e * (w + .6), 3.4 - i * .9, 0); b.add(G.ball(.95), GOLD, e * (w + .6), 10.3, 0); } b.add(G.rbox(2 * w + 1, 3.9, .8, .3), 0x083f78, 0, 8.4, 0); startampel(b); });
    for (const e of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * w - 1.5, 3.3), mat); m.position.set(p.x + Math.sin(p.yaw) * e * .45, p.y + 8.4, p.z + Math.cos(p.yaw) * e * .45); m.rotation.y = p.yaw + (e > 0 ? 0 : PI); this.root.add(m); }
    // Ortsschild
    const o = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#ffcf1f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d1d1b'; c.lineWidth = 12; c.beginPath(); c.roundRect(12, 12, w - 24, h - 24, 30); c.stroke(); c.fillStyle = '#1d1d1b'; c.textAlign = 'center'; const parts = T.def.name.length > 12 ? T.def.name.split('-').map((x, i, a) => i < a.length - 1 ? x + '-' : x) : [T.def.name]; c.font = `700 ${parts.length > 1 ? 88 : 104}px Barlow`; parts.forEach((x, i) => c.fillText(x, w / 2, parts.length > 1 ? 105 + i * 86 : 145)); c.font = '500 40px Barlow'; c.fillText(T.def.info, w / 2, 265, w - 60); });
    for (const [s, e] of [[34, 1], [T.len - 60, -1]]) { const k = sample(T, s), r = place(T, s, e * (k.hw + T.shoulder + 4.2)); const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4), toon({ map: o })); m.position.set(r.x, r.y + 4.4, r.z); m.rotation.y = r.yaw + PI + e * .35; this.root.add(m); this.b.at(r.x, r.y, r.z, m.rotation.y, b => { b.add(G.rbox(6.7, 4.3, .15, .06, 2), DARK, 0, 4.4, -.12); for (const x of [-2.4, 2.4]) b.add(G.cyl(.13, .13, 5, 8), STEEL, x, 1.6, -.25); }); }
    // Tribüne mit Publikum
    const r = this.rnd; for (const [s, e] of [[14, -1], [-26, 1]]) { const k = place(T, s, e * (q.hw + T.shoulder + 7)); this.block(k.x, k.z, 13); this.b.at(k.x, k.y, k.z, k.yaw - e * PI / 2, b => { for (let i = 0; i < 4; i++) { b.add(G.rbox(22, 1.1, 2, .12), i % 2 ? 0xe9eef5 : 0x2f7fd0, 0, .3 + i * 1.05, -i * 1.9); for (let j = 0; j < 15; j++) { const x = -9.8 + j * 1.4 + r() * .4, c = [0xe22b26, 0xffcf1f, 0x2f8fe0, 0x37b34a, 0xff8a1f, 0xffffff, 0xb04fd0][r() * 7 | 0], y = 1.3 + i * 1.05, z = -i * 1.9; b.add(G.caps(.32, .5, 8), c, x, y + .15, z); b.add(G.ball(.3, 10, 8), [0xffc9a0, 0xf2b184, 0xc98457][r() * 3 | 0], x, y + .95, z); b.add(G.dome(.32, 10), [0x5a3018, 0x2c1c14, 0xf3c64f, 0xe22b26][r() * 4 | 0], x, y + .98, z); } } b.add(G.rbox(23, .4, 9, .15), 0xe22b26, 0, 8.4, -3); for (const x of [-10.8, 10.8]) for (const z of [.6, -7]) b.add(G.cyl(.18, .18, 9, 8), W, x, 4, z); }); }
  }
  block(x, z, r) { this.solid.push([x, z, r]); }
  free(x, z, r, gap = 3) { return this.near(x, z).frei > r + gap && this.solid.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + r); }

  // Wahrzeichen sollen von der Strecke aus zu sehen sein: keine Bäume direkt davor
  big() { return this.solid.filter(q => q[2] >= 14 && q[2] < 40); }
  between(x, z, q) { return Math.hypot(x - q[0], z - q[1]) < q[2] + 13; }

  // Häuser. style: gable | flat | step
  house(x, z, ry, w, d, floors, wall, { roof = 0xc4452f, style = 'gable', trim = W, fh = 3.3, win = null, y = null, shop = false } = {}) {
    const h = floors * fh + .6, g = y ?? this.height(x, z) - .4, r = this.rnd, cols = Math.max(2, Math.round(w / 2.7)); this.block(x, z, Math.max(w, d) * .56);
    this.b.at(x, g, z, ry, b => {
      b.add(G.box(w, h + 3, d), wall, 0, h / 2 - 1.5, 0); b.add(G.box(w + .3, .4, d + .3), trim, 0, h, 0);
      for (const e of [1, -1]) for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) { const px = (i + .5) * w / cols - w / 2, py = f * fh + 2.2; if (shop && !f) { b.add(G.box(w / cols * .8, 2.3, .16), 0x35506b, px, 1.6, e * d / 2); continue; } b.add(G.box(1.45, 1.95, .12), trim, px, py, e * d / 2); b.add(G.box(1.1, 1.6, .2), win ?? (r() < (this.th.licht ?? .22) ? LIT : WIN), px, py, e * d / 2);
        b.add(G.box(.09, 1.6, .26), trim, px, py, e * d / 2); b.add(G.box(1.1, .09, .26), trim, px, py + .25, e * d / 2); b.add(G.box(1.75, .16, .5), trim, px, py - 1.02, e * d / 2);
        if (e < 0 || this.q < 1) continue; const z = d / 2, q = r();
        if (style === 'flat' ? i % 3 === 1 : q < .13 && f) { b.add(G.box(2.3, .18, 1.3), trim, px, py - 1.12, z + .6); b.add(G.box(2.3, .8, .1), style === 'flat' ? trim : 0x3b4a5c, px, py - .65, z + 1.22); for (const s of [-1.1, 1.1]) b.add(G.box(.1, .8, 1.2), 0x3b4a5c, px + s, py - .65, z + .6); }
        else if (q < .5 && style !== 'flat') { b.add(G.box(1.35, .28, .34), 0x8a5630, px, py - .82, z + .3); for (let k = 0; k < 4; k++) b.add(G.ball(.19, 6, 5), [0xff4f6d, 0xffffff, 0xffcf1f, 0xe22b26][(k + i) % 4], px - .48 + k * .32, py - .62, z + .34); }
        if (q > .62 && style !== 'flat') for (const s of [-1, 1]) b.add(G.box(.42, 1.7, .1), [0x3f7d5a, 0x3d6b9a, 0x8a4a38][Math.floor(q * 20) % 3], px + s * .98, py, z + .1); }
      for (const e of [1, -1]) for (let f = 0; f < floors; f++) for (let i = 0; i < Math.max(1, Math.round(d / 4)); i++) { const n = Math.max(1, Math.round(d / 4)), pz = (i + .5) * d / n - d / 2; b.add(G.box(.2, 1.6, 1.1), WIN, e * w / 2, f * fh + 2.2, pz); }
      b.add(G.box(1.7, 2.7, .3), trim, 0, 1.3, d / 2); b.add(G.box(1.3, 2.4, .4), [0x7a3b2a, 0x2f5d4a, 0x2c4a78][r() * 3 | 0], 0, 1.2, d / 2); b.add(G.ball(.09, 6, 5), GOLD, .42, 1.2, d / 2 + .24); b.add(G.box(w + .08, .5, d + .08), 0x8f8a86, 0, .15, 0); for (const e of [-1, 1]) b.add(G.cyl(.1, .1, h, 6), 0x7d8a99, e * (w / 2 - .15), h / 2, d / 2 + .12);
      if (shop) b.add(G.box(w * .96, .3, 1.5), [0xe22b26, 0x2f8fe0, 0x37b34a, 0xff8a1f][r() * 4 | 0], 0, 3.1, d / 2 + .6, .25);
      if (style === 'gable') { b.add(G.prism(d + 1, d * .55, w + .8), roof, 0, h + .1, 0, 0, PI / 2); b.add(G.box(.9, 2.6, .9), 0xa4523c, w * .28, h + d * .45, d * .12); b.add(G.cyl(.22, .26, .6, 8), 0x8a4a38, w * .28, h + d * .45 + 1.6, d * .12); b.add(G.box(w + .9, .22, .3), 0x7d8a99, 0, h + .12, d / 2 + .5);
        if (d > 9) for (const x of w > 13 ? [-w * .28, w * .02] : [-w * .2]) { b.add(G.box(1.9, 1.7, 2), wall, x, h + 1.5, d * .3); b.add(G.box(1.1, 1.1, .1), WIN, x, h + 1.55, d * .3 + 1.02); b.add(G.prism(2.3, .9, 2.3), roof, x, h + 2.3, d * .3); } }
      else if (style === 'front') { b.add(G.prism(w + .7, w * .62, d + .7), roof, 0, h + .1, 0); b.add(G.box(1.2, 1.5, .3), LIT, 0, h + w * .2, d / 2 + .3); }
      else if (style === 'step') { for (let i = 0; i < 4; i++) for (const e of [1, -1]) b.add(G.box(w * (1 - i * .24), 1.5, .8), wall, 0, h + .7 + i * 1.4, e * (d / 2 - .4)); b.add(G.prism(w - .6, w * .5, d - 1), roof, 0, h, 0); }
      else { b.add(G.box(w * .3, 1.6, d * .35), 0xc6ccd6, w * .15, h + .8, 0); }
    });
  }
  // Baumreihe an der Straße, die Bäume setzt nature()
  allee(s0, s1, side, step, off, kind = 1) { const T = this.T; for (let s = s0; s < s1; s += step) { const p = place(T, s, side * (sample(T, s).hw + T.shoulder + off)); if (this.free(p.x, p.z, 1.2, off - 2.5)) { (this.baeume ??= []).push([p.x, p.z, kind]); this.block(p.x, p.z, 1.6); } } }
  row(s0, s1, side, step, off, make) { const T = this.T; for (let s = s0; s < s1; s += step) { const p = sample(T, s), q = place(T, s, side * (p.hw + T.shoulder + off)); if (this.solid.every(o => Math.hypot(o[0] - q.x, o[1] - q.z) > o[2] + step * .42) && this.near(q.x, q.z).e > off - 2) make(q.x, q.z, q.yaw + side * PI / 2, q); } }

  landmarks() { const id = this.T.def.id; LANDS[id] ? LANDS[id].build(this) : this[id](); }
  nature() {
    const T = this.T, r = this.rnd, id = T.def.id, trees = n => { const fir = new Build(KINDS), oak = new Build(KINDS), few = n < 100, big = few ? 1.75 : 1;
    fir.add(G.cyl(.35, .5, 2, 8), 0x8a5630, 0, 1, 0); for (let i = 0; i < 3; i++) fir.add(G.cone(2.5 - i * .6, 3.6, 9), [0x2c8a4a, 0x33994f, 0x3daa58][i], 0, 3.2 + i * 1.9, 0);
    oak.add(G.cyl(.38, .55, 3, 8), 0x9a6236, 0, 1.4, 0); for (const [x, y, z, s, c] of [[0, 4.6, 0, 2.2, 0x4dbb45], [1.4, 4, .5, 1.5, 0x44ab3f], [-1.3, 4.1, -.4, 1.6, 0x56c64c], [.2, 5.9, -.3, 1.5, 0x62d056]]) oak.add(G.ball(s, 10, 7), c, x, y, z);
    if (REAL) { const R = rng(11); for (const b of [fir, oak]) for (const k of ['p', 'n', 'c', 'i', 'e', 'kd']) b[k] = [];
      fir.add(G.cyl(.3, .48, 2.4, 9), 0x8a5630, 0, 1, 0); for (let i = 0; i < 5; i++) { const w = 2.6 - i * .46; fir.add(G.cone(w * .9, 2.5, 12), [0x237a40, 0x2c8a4a, 0x2f9450, 0x33994f, 0x3daa58][i], 0, 2.9 + i * 1.25, 0); fir.leaves(Array.from({ length: 9 }, (_, j) => [Math.cos(j * .7 + i) * w * .62, 2.25 + i * 1.25, Math.sin(j * .7 + i) * w * .62, w * .32, [0x2c8a4a, 0x3a9a56][j % 2]]), n / 5, .5 * big, R, .7); }
      const LA = this.th.laub ?? [0x4dbb45, 0x44ab3f, 0x56c64c, 0x62d056], B = [[0, 4.7, 0, 2.1, LA[0]], [1.5, 4, .5, 1.45, LA[1]], [-1.35, 4.1, -.4, 1.55, LA[2]], [.2, 6, -.3, 1.5, LA[3]], [-.5, 4.3, 1.35, 1.3, LA[0]], [.4, 3.9, -1.45, 1.3, LA[1]]]; oak.add(G.cyl(.34, .58, 3, 10), 0x9a6236, 0, 1.4, 0); for (const e of [-1, 1]) oak.add(G.cyl(.14, .22, 1.8, 7), 0x9a6236, e * .55, 2.9, 0, 0, 0, -e * .7); for (const [x, y, z, s, c] of B) oak.add(G.ball(s * .93, 12, 8), new THREE.Color(c).multiplyScalar(.7).getHex(), x, y, z); oak.leaves(B, n, .62 * big, R); }
    return [fir, oak]; }, full = [0, 160, 320, 640][this.q], near = trees(full), simple = REAL ? trees(full / 5) : [];
    const N = (this.q > 1 ? 420 : 220) * (this.th.trees ?? 1), list = [[], []], share = this.th.fir; for (const [x, z, k] of this.baeume ?? []) list[k].push([x, this.height(x, z) - .2, z, 1.05 + r() * .3, r() * 6]);
    for (let i = 0; i < 6000 && list[0].length + list[1].length < N; i++) {
      const s = r() * T.len, e = r() < .5 ? -1 : 1, d = 14 + r() ** 1.3 * 130, p = place(T, s, e * d), x = p.x, z = p.z; if (!this.free(x, z, 2.4, 4) || LANDS[id]?.baumlos?.(x, z)) continue; if (this.big().some(q => this.between(x, z, q))) continue; const y = this.height(x, z); if (y < -.6 || y > (this.th.baumgrenze ?? 40)) continue;
      const k = .8 + r() * .7; list[r() < share ? 0 : 1].push([x, y - .2, z, k, r() * 6]); this.block(x, z, 1.4);
    }
    const o = new THREE.Object3D(); near.forEach((b, i) => { if (!list[i].length) return; const m = new THREE.InstancedMesh(b.geo(), TREE, list[i].length); list[i].forEach(([x, y, z, k, a], j) => { o.position.set(x, y, z); o.rotation.y = a; o.scale.set(k, k, k); o.updateMatrix(); m.setMatrixAt(j, o.matrix); }); m.castShadow = true; m.receiveShadow = REAL; m.frustumCulled = false; this.root.add(m); this.crowded(m, simple[i]?.geo(), 62); });
    // Laternen
    if (this.th.lamps) for (let s = 20, gap = this.th.night ? 17 : 34; s < T.len; s += gap) { if (!this.open(s) || T.gap && Math.abs(s - T.gap.s0) < 22) continue; const e = Math.floor(s / gap) % 2 ? 1 : -1, w = sample(T, s).hw + T.shoulder + .9, p = place(T, s, e * w); if (this.solid.some(q => q[2] > 3 && Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] * .9)) continue; this.b.at(p.x, p.y, p.z, p.yaw, b => { b.add(G.cyl(.12, .18, 7.4, 8), 0x3b4a5c, 0, 3.4, 0); b.add(G.caps(.09, 1.6, 6), 0x3b4a5c, e * .8, 7.1, 0, 0, 0, PI / 2); b.add(G.ball(.38), 0xfff3b0, e * 1.7, 6.85, 0); }); if (this.th.night && Math.abs(sample(T, s + 7).y - sample(T, s - 7).y) < 1.2) { const h = place(T, s, e * (w - 1.7 - 2)); this.pools.push([h.x, p.y + .09, h.z, 13, 0, 0xffc774]); } }
    if (this.pools.length) this.glowPlanes(this.pools);
  }
  scatter(geo, mat, list, cast = false, simple = null) { if (!list.length) return; const o = new THREE.Object3D(), m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, k, a, c], j) => { o.position.set(x, y, z); o.rotation.y = a; o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(j, o.matrix); if (c !== undefined) m.setColorAt(j, new THREE.Color(c)); }); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; this.root.add(m); this.crowded(m, simple, 45); return m; }
  mover(build, move) { const b = new Build(KINDS); build(b); const m = b.mesh(); this.root.add(m); this.tick.push(t => move(m, t)); return m; }
  // Zuschauer, Blumen, Büsche, Autos, Wimpel, Plakate und was sich bewegt
  life() {
    const T = this.T, r = this.rnd, id = T.def.id, q = this.q, b = this.b, R = Math.random; const spot = (dmin, dmax) => { let s = r() * T.len; for (let i = 0; i < 9 && !this.open(s); i++) s = r() * T.len; const e = r() < .5 ? -1 : 1, d = sample(T, s).hw + T.shoulder + dmin + r() * (dmax - dmin), p = place(T, s, e * d); return { x: p.x, z: p.z, s, e, yaw: p.yaw }; };
    if (q > 0) {
      const grass = new Build(); grass.kind = 0; for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a) * .16, z = Math.sin(a) * .16; grass.tri([x - .06, 0, z], [x + .06, 0, z + .03], [x * 2.6, .5 + (i % 2) * .22, z * 2.6], i % 2 ? this.th.ground : this.th.ground2); }
      if (REAL) { grass.p = []; grass.n = []; grass.c = []; grass.i = []; grass.e = []; grass.kd = []; const R = rng(5), g1 = new THREE.Color(this.th.ground), g2 = new THREE.Color(this.th.ground2); for (let i = 0; i < [0, 7, 11, 14][q]; i++) { const a = i * 2.4, d = .12 + .34 * Math.sqrt(i / 14), x = Math.cos(a) * d, z = Math.sin(a) * d, h = .3 + R() * .42, w = .035 + R() * .02, A = R() * 6.28, bx = Math.cos(A), bz = Math.sin(A), l = .1 + R() * .2, c0 = g2.clone().multiplyScalar(.5), c1 = g1.clone().multiplyScalar(.85 + R() * .3); const o = grass.p.length / 3; for (const [u, v, k] of [[-w, 0, c0], [w, 0, c0], [-w * .7, .55, c1], [w * .7, .55, c1], [0, 1, c1]]) { grass.p.push(x - bz * u + bx * l * v * v, h * v, z + bx * u + bz * l * v * v); grass.n.push(bx * .25, 1, bz * .25); grass.c.push(k.r, k.g, k.b); grass.e.push(0); grass.kd.push(0); } grass.i.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); } }
      const flower = new Build(); for (let i = 0; i < 3; i++) { const x = [0, .3, -.22][i], z = [0, .16, .24][i], h = [.55, .42, .36][i]; flower.add(G.cyl(.02, .025, h, 4), 0x3f9a3a, x, h / 2, z); for (let k = 0; k < 5; k++) { const a = k * 1.257, u = Math.cos(a), v = Math.sin(a), P = (l, w, y) => [x + u * l - v * w, h + y, z + v * l + u * w]; flower.tri(P(.02, 0, .01), P(.12, .075, .035), P(.12, -.075, .035), 0xffffff); flower.tri(P(.12, .075, .035), P(.19, 0, .02), P(.12, -.075, .035), 0xf4f0f4); } flower.add(G.cone(.055, .06, 5), 0xffd43a, x, h + .04, z); }
      const L1 = [], L2 = [], n1 = [0, 3000, 9000, 20000][q], n2 = [0, 250, 700, 1500][q]; for (let i = 0; i < n1 * 2 && L1.length < n1; i++) { const p = REAL && i % 4 ? spot(.8, 11) : spot(.8, 34), n = this.near(p.x, p.z); if (n.e < .8) continue; if (T.arena && n.e < 25 || LANDS[id]?.kahl?.(p.x, p.z)) continue; const y = this.height(p.x, p.z, n); if (y < -.5 || this.solid.some(o => o[2] > 4 && Math.hypot(o[0] - p.x, o[1] - p.z) < o[2] * .8)) continue; (L2.length < n2 && i % 5 === 0 ? L2 : L1).push([p.x, y - .04, p.z, .8 + r() * .9, r() * 6]); }
      this.scatter(grass.geo(), SWAY, L1); this.scatter(flower.geo(), SWAY, L2.map(l => [...l, [0xffffff, 0xff8fb0, 0xffe45c, 0xc79bff, 0xff7a5c][r() * 5 | 0]]));
      const bush = new Build(KINDS); for (const [x, y, z, s] of [[0, .5, 0, .85], [.75, .4, .2, .65], [-.7, .42, -.1, .7]]) bush.add(G.ball(s, 9, 7), 0x44ab3f, x, y, z); for (let i = 0; i < 7; i++) bush.add(G.ball(.1, 5, 4), 0xff6f8a, Math.cos(i * 2.3) * .8, .75 + (i % 3) * .2, Math.sin(i * 2.3) * .55);
      if (REAL) { for (const k of ['p', 'n', 'c', 'i', 'e', 'kd']) bush[k] = []; const B = [[0, .5, 0, .8, 0x44ab3f], [.8, .4, .2, .62, 0x56c64c], [-.75, .42, -.1, .66, 0x3a9a3a], [.1, .42, .6, .55, 0x4dbb45], [-.1, .4, -.6, .55, 0x44ab3f]]; for (const [x, y, z, s, c] of B) bush.add(G.ball(s * .9, 10, 7), new THREE.Color(c).multiplyScalar(.65).getHex(), x, y, z); bush.leaves(B, [0, 90, 200, 380][q], .3, rng(8)); for (let i = 0; i < 11; i++) { const a = i * 2.4, k = B[i % 5]; for (let j = 0; j < 5; j++) bush.add(G.ball(.05, 5, 4), 0xff7f9c, k[0] + Math.cos(a) * k[3] * .8 + Math.cos(j * 1.257) * .06, k[1] + k[3] * .62 + .03, k[2] + Math.sin(a) * k[3] * .8 + Math.sin(j * 1.257) * .06); bush.add(G.ball(.04, 5, 4), 0xffe45c, k[0] + Math.cos(a) * k[3] * .8, k[1] + k[3] * .62 + .06, k[2] + Math.sin(a) * k[3] * .8); } }
      const L3 = []; for (let i = 0; i < 1500 && L3.length < (REAL ? 110 : 45) * q; i++) { const p = T.arena ? spot(26, 60) : spot(1.4, 18); if (!this.free(p.x, p.z, 1, .3) || LANDS[id]?.kahl?.(p.x, p.z)) continue; const y = this.height(p.x, p.z); if (y < -.5) continue; L3.push([p.x, y, p.z, .8 + r() * .7, r() * 6]); } let few = null; if (REAL) { few = new Build(KINDS); for (const [x, y, z, s, c] of [[0, .5, 0, .9, 0x44ab3f], [.8, .4, .2, .7, 0x56c64c], [-.75, .42, -.1, .74, 0x3a9a3a], [0, .42, .3, .7, 0x4dbb45]]) few.add(G.ball(s, 8, 6), new THREE.Color(c).multiplyScalar(.85).getHex(), x, y, z); few.leaves([[0, .5, 0, .8, 0x44ab3f], [.8, .4, .2, .62, 0x56c64c], [-.75, .42, -.1, .66, 0x3a9a3a]], 40, .5, rng(8)); } this.scatter(bush.geo(), MAT, L3, q > 1, few?.geo());
    }
    // Zuschauer am Zaun, winken und springen
    const crowd = Array.from({ length: 5 }, () => []), nC = [40, 110, 200, 300][q]; for (let g = 0; g < 200 && crowd.flat().length < nC; g++) { const s = r() * T.len, e = r() < .5 ? -1 : 1; if (!this.open(s) || !this.open(s + 6) || T.gap && Math.abs(s - T.gap.s0) < 30) continue; for (let i = 0; i < 6; i++) { const u = s + i * 1.15, p = place(T, u, e * (sample(T, u).hw + T.shoulder + 1.7 + r() * .8)); if (p.y - this.height(p.x, p.z) > 1.5 && !LANDS[id]?.hoch?.(u)) continue; if (this.solid.some(o => o[2] > 3 && Math.hypot(o[0] - p.x, o[1] - p.z) < o[2] * .7)) continue; crowd[r() * 5 | 0].push([p.x, p.y - .45, p.z, 1 + r() * .22, p.yaw - e * Math.PI / 2 + (r() - .5) * .5]); } }
    crowd.forEach((L, i) => { const fan = c => { const skin = [0xffc9a0, 0xf2b184, 0xc98457, 0x8d5a3a, 0xffc9a0][i], top = [0xe22b26, 0x2f8fe0, 0xffcf1f, 0x37b34a, 0xb04fd0][i], leg = [0x2c4a78, 0x4a3b2e, 0x2a2a38, 0x3d6b9a, 0x59616b][i], hair = [0x5a3018, 0xf3c64f, 0x1d1713, 0x2c1c14, 0xb8482a][i]; for (const e of [-1, 1]) { c.add(G.caps(.11, .38, 7), leg, e * .13, .32, 0); c.add(G.caps(.08, .36, 7), top, e * .36, 1.28, .02, 0, 0, e * -.5); c.add(G.ball(.1, 7, 5), skin, e * .48, 1.56, .02); c.add(G.ball(.032, 5, 4), 0x1c1c28, e * .1, 1.53, .245); } c.add(G.caps(.24, .36, 9), top, 0, .92, 0); c.add(G.ball(.27, 11, 8), skin, 0, 1.5, 0); c.add(G.dome(.29, 11), hair, 0, 1.53, -.03, -.25); if (i % 2) { c.add(G.cyl(.02, .02, .7, 5), W, .52, 1.75, .04); [DARK, 0xe22b26, GOLD].forEach((k, j) => c.add(G.box(.5, .12, .02), k, .78, 2.02 - j * .12, .04)); } return c.geo(); }, f = fine(), near = fan(new Build()); setFine(.3); const simple = fan(new Build()); setFine(f); this.scatter(near, CROWD, L, false, simple); });
    // Wimpelketten über der Strecke
    for (const f of [.06, .21, .55, .72, .93]) { const s = f * T.len; if (!this.open(s) || T.gap && Math.abs(s - T.gap.s0) < 60 || T.presses.some(p => Math.abs(p.s - s) < 16)) continue; const p = place(T, s, 0), w = sample(T, s).hw + T.shoulder + 1.2; if (this.solid.some(q => q[2] > 20 && Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] - 6)) continue; b.at(p.x, p.y, p.z, p.yaw, k => { for (const e of [-1, 1]) { k.add(G.cyl(.14, .2, 9, 8), W, e * w, 4.4, 0); k.add(G.ball(.3, 10, 8), GOLD, e * w, 9, 0); } const n = 22, Y = x => 6.6 + 2.2 * (x / w) ** 2; for (let i = 0; i < n; i++) { const x0 = -w + i * 2 * w / n, x1 = x0 + 2 * w / n, y0 = Y(x0), y1 = Y(x1), c = [0xe22b26, 0xffcf1f, 0x2f8fe0, 0x37b34a, 0xffffff][i % 5]; k.add(G.box(.05, Math.hypot(x1 - x0, y1 - y0), .05), DARK, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, -Math.atan2(x1 - x0, y1 - y0)); for (const sgn of [0, 1]) { const A = [x0 + .15, y0 - .05, 0], B = [x1 - .15, y1 - .05, 0], C = [(x0 + x1) / 2, (y0 + y1) / 2 - 1, .12]; this.raw(k, sgn ? [B, A, C] : [A, B, C], c); } } }); }
    // Werbung für erfundene Läden
    const ADS = [['Brezel Brumm', 'Knusprig in jede Kurve', '#ffcf1f', '#1d1d1b'], ['Wurst Willi', 'Extra scharf', '#d8232a', '#ffffff'], ['Reifen Rudi', 'Hält. Meistens.', '#1f8f4d', '#ffffff'], ['Schirm & Söhne', 'Auch bei Gegenwind', '#0b57a4', '#ffffff'], ['Blitzer-Alarm', 'Bitte lächeln!', '#ff8a1f', '#1d1d1b']];
    for (let i = 0; i < 12; i++) { const s = (i + .5) / 12 * T.len, e = i % 2 ? 1 : -1; if (Math.abs(sample(T, s).k) > .02 || !this.open(s) || T.gap && Math.abs(s - T.gap.s0) < 34) continue; const p = place(T, s, e * (sample(T, s).hw + T.shoulder + 1.5)); if (this.solid.some(o => o[2] > 3 && Math.hypot(o[0] - p.x, o[1] - p.z) < o[2] * .8)) continue; const A = ADS[i % 5], mt = (this.ads ??= {})[i % 5] ??= toon({ map: canvasTex(768, 192, (c, w, h) => { c.fillStyle = A[2]; c.fillRect(0, 0, w, h); c.strokeStyle = A[3]; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = A[3]; c.textAlign = 'center'; c.font = '78px Titan'; c.fillText(A[0], w / 2, 104, w - 70); c.font = '700 40px Barlow'; c.fillText(A[1], w / 2, 158); }) }); const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), mt), c = sample(T, s), yaw = Math.atan2(c.x - p.x, c.z - p.z) + e * .35; m.position.set(p.x, p.y + 1.75, p.z); m.rotation.y = yaw; this.root.add(m); b.at(p.x, p.y, p.z, yaw, k => { k.add(G.rbox(9.3, 2.5, .2, .08, 2), 0x9a6a3c, 0, 1.75, -.14); for (const y of [1.1, 2.4]) k.add(G.box(9, .14, .12), 0x6f4a28, 0, y, -.28); for (const x of [-3.8, 3.8]) k.add(G.cyl(.1, .1, 2, 6), STEEL, x, .1, -.2); }); }
    // Parkende Autos vor den Häusern
    if (this.th.cars) for (let i = 0, n = 0; i < 160 && n < 16; i++) { const p = spot(4.2, 5.2), s0 = this.near(p.x, p.z); if (s0.y > 2.5 || !this.free(p.x, p.z, 2.4, .3)) continue; n++; this.block(p.x, p.z, 2.6); const c = [0xe22b26, 0x2f8fe0, 0xffcf1f, 0xf4f6f9, 0x37b34a, 0xff8a1f, 0x8f5bd0][r() * 7 | 0]; b.at(p.x, this.height(p.x, p.z, s0) + .1, p.z, p.yaw + (r() < .5 ? PI : 0), k => { k.add(G.rbox(2, .85, 4.2, .32), c, 0, .75, 0); k.add(G.rbox(1.75, .85, 2.3, .36), c, 0, 1.4, -.2); k.add(G.rbox(1.79, .5, 1.9, .16), 0x35506b, 0, 1.45, -.2); k.add(G.rbox(1.5, .5, 2.34, .16), 0x35506b, 0, 1.45, -.2); for (const e of [-1, 1]) { k.add(G.ball(.2, 9, 7), 0xfff6cf, e * .66, .85, 2.02); k.add(G.ball(.15, 8, 6), 0xff3b2e, e * .72, .85, -2.03); for (const z of [-1.25, 1.3]) { k.add(G.cyl(.42, .42, .26, 14), DARK, e * .92, .42, z, 0, 0, PI / 2); k.add(G.cyl(.2, .2, .28, 10), STEEL, e * .93, .42, z, 0, 0, PI / 2); } } k.add(G.rbox(1.9, .16, .2, .06, 2), STEEL, 0, .5, 2.08); k.add(G.rbox(1.9, .16, .2, .06, 2), STEEL, 0, .5, -2.08); }); }
    // Windräder
    { for (const [x, z] of this.th.mills || []) { const y = this.height(x, z); b.at(x, y - 1, z, 0, k => { k.add(G.cyl(.7, 1.5, 42, 14), W, 0, 21, 0); k.add(G.rbox(2, 2, 4.6, .5), W, 0, 42.6, .3); }); this.mover(k => { k.add(G.cone(1, 1.8, 14), W, 0, 0, .9, PI / 2); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; k.add(G.caps(.55, 15, 8), i ? W : 0xf6f8fb, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 0, 0, 0, -a, 1, 1, .3); k.add(G.caps(.56, 1.6, 8), 0xe22b26, Math.sin(a) * 14.6, Math.cos(a) * 14.6, 0, 0, 0, -a, 1, 1, .32); } }, (m, t) => { m.position.set(x, y + 41.6, z + 3.2); m.rotation.z = -t * .9 + x; }); } }
    LANDS[id]?.life?.(this);
    if (/^(hamburg|berlin)/.test(id)) schmuck(this);
  }
  raw(b, [p, q, r], c) { const M = b.top, f = a => new THREE.Vector3(...a).applyMatrix4(M).toArray(); b.tri(f(p), f(q), f(r), c); }

  // Bewegte Teile. t = Rennzeit des eigenen Karts in Sekunden, real = laufende Zeit
  update(t, real, race) {
    for (const f of this.tick) f(real);
    const T = this.T, o = this.o ??= new THREE.Object3D();
    this.boxes.update(real, race, this.eye); this.float(t, waveH); this.finale = !!race?.finale; for (const g of this.tore || []) g.visible = !this.finale; this.railsUpdate(t);
    for (const { r, g, m, p: pendel } of this.rollers) { const d = rollerD(r, t); if (pendel) { m.rotation.z = -Math.asin(d / PENDEL.lang); continue; } const p = place(T, r.s, d); g.position.set(p.x, p.y + 1.5, p.z); g.rotation.y = p.yaw; m.rotation.z = d / 1.5; }
    for (const { pr, st, lamp, mark } of this.presses) { const h = pressDown(pr, t), w = pressWarn(pr, t); st.position.y = (pr.h ?? 9.5) * (1 - h) + .05; lamp.material.color.set(w ? (Math.sin(t * 22) > 0 || h > .5 ? 0xff2d20 : 0x7a1712) : 0x35d15a); mark.material.opacity = w ? .55 : .14; }
  }
  dispose() { this.leben.dispose(); this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh && o.geometry !== undefined) { if (!Object.values(G).includes(o.geometry)) o.geometry.dispose(); const m = o.material; if (m?.map) m.map.dispose(); } }); }
}
Object.assign(World.prototype, Wege, Belag);
