// Kulisse: Gelände, Fahrbahn, Hindernisse und die Wahrzeichen der Bundesländer.
import * as THREE from 'three';
import { setFine, fine, G, Build, toon, roadMaterial, waterMaterial, CLOCK, REAL, MAT, SWAY, CROWD, PAT } from './gfx.js';
import { Boxes } from './boxes.js';
import { sample, place, mod, clamp, pressDown, pressWarn, rollerD, ground, inGap, waveH } from './track.js';
import { Wege } from './wege.js';
import { LANDS as EICHEN } from './lands2.js';
import { LANDS as HAMBURG } from './hamburg.js';
const LANDS = { ...EICHEN, ...HAMBURG };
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
  hamburg: { sky: ['#1f8fe0', '#bfe9ff'], fog: 0xbfe6fb, sun: 0xfff0d0, sunDir: [.5, .8, .45], ground: 0x8fcf6a, ground2: 0x7bbf5c, verge: 0xc9c3b4, road: '#5d6472', wall: [0xe22b26, 0xffffff], hills: 3, water: -2.6, fir: .1, lamps: true, cars: true, mills: [[-60, 128], [10, 150], [90, 140]] },
  berlin: { sky: ['#2a9df0', '#d6f1ff'], fog: 0xcdeeff, sun: 0xfff3d6, sunDir: [.4, .9, -.3], ground: 0x86d160, ground2: 0x6fbd50, verge: 0xd9c9a4, road: '#62656f', wall: [0xffc61a, 0x2a2a38], hills: 5, cobble: true, fir: .1, lamps: true, cars: true, mills: [] },
  bayern: { sky: ['#1a86ea', '#c9ecff'], fog: 0xc6e8fb, sun: 0xfff6dd, sunDir: [-.5, .85, .35], ground: 0x74cf4e, ground2: 0x5cb93f, verge: 0x9bd668, road: '#6d6a66', wall: [0xffffff, 0x2f8fe0], hills: 34, cobble: true, grass: true, fir: .75, mills: [[-190, 60]] },
  nrw: { sky: ['#f2894a', '#ffe3a8'], fog: 0xffd9a6, sun: 0xffdf9e, sunDir: [-.7, .55, .3], ground: 0x8fc05a, ground2: 0x7aa84e, verge: 0xb9a58c, road: '#585b66', wall: [0xf2c230, 0x2a2a38], hills: 9, grass: true, fir: .25, lamps: true, cars: true, mills: [[-60, 150], [10, 175], [290, 60]] },
};
for (const id in LANDS) { THEMES[id] = LANDS[id].th; for (const k in LANDS[id].pats || {}) pat(k, ...LANDS[id].pats[k]); }
function canvasTex(w, h, draw, rep = false) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

export class World {
  constructor(T, quality = 2) {
    this.T = T; this.th = THEMES[T.def.id]; this.kinds = new Map(KINDS); if (this.th.night) for (const c of [LIT, 0xfff3b0]) this.kinds.set(c, PAT.glow); this.q = quality; this.root = new THREE.Group(); this.tick = []; this.rnd = rng(T.index * 99 + 5); this.solid = []; this.pools = [];
    const R = this.root; this.b = new Build(this.kinds); this.moving = [];
    this.sky(); this.landmarks(); this.terrain(); this.road(); this.tunnels(); this.crossings(); this.props(); this.gate(); this.nature(); this.life();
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
  near(x, z) { const T = this.T; let best = 1e9, bi = 0; for (let i = 0; i < T.N; i += 4) { const d = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (d < best) { best = d; bi = i; } } return { d: (x - T.x[bi]) * -T.tz[bi] + (z - T.z[bi]) * T.tx[bi], e: Math.sqrt(best) - T.hw[bi] - T.shoulder, y: T.y[bi], i: bi, s: bi * T.step }; }
  height(x, z, n = this.near(x, z)) {
    const land = this.land(x, z, n), q = this.special(x, z, n, land); return q ?? land;
  }
  land(x, z, n) {
    const id = this.T.def.id, w = wave(x, z);
    if (id === 'hamburg') {
      const land = 1, sea = smooth(128, 140, -z) * (1 - smooth(250, 300, -z)), basin = (1 - smooth(38, 52, Math.hypot(x - 30, (z + 92) * 1.35))) ;
      const near = n.y < 5 ? 1 - smooth(2.5, 5, n.y) : 0, base = Math.max(-.3, 1.2 * w * smooth(20, 70, n.e)) * land;
      let h = base + (n.y - .5) * near * (1 - smooth(1, 14, n.e)); if (n.e < 1 && near > 0) h = Math.min(h, n.y - .5);
      return h * (1 - Math.max(sea, basin)) - 9 * Math.max(sea, basin);
    }
    const L = LANDS[id]; if (n.e < 1.5 && !L?.sea) return n.y - .55;
    const rise = smooth(3, 60, n.e), far = smooth(40, 170, n.e);
    let h = n.y - .55 + (this.th.hills * (.45 + .55 * w) * far + w * 1.5) * rise - n.y * far * .6;
    if (id === 'bayern') { const c = Math.hypot(x - 60, z - 110); h = Math.max(h, 0) + 0; if (c < 26) h = Math.max(h, 17 * (1 - smooth(9, 25, c)) + (n.y - .5) * smooth(9, 25, c)); }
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
      if (REAL) C.copy(A).lerp(B, clamp(.5 + .7 * Math.sin(x * .09 + Math.sin(z * .05) * 2) * Math.cos(z * .08), 0, 1)).multiplyScalar(.8); else C.copy((Math.floor(x / 16) + Math.floor(z / 16)) % 2 ? A : B); if (this.th.water !== undefined && h < -.8) C.set(0xd8c690); if (this.th.hills > 25 && h > 26) C.lerp(new THREE.Color(0x9aa58f), smooth(26, 34, h)); col.push(C.r, C.g, C.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(P.count).fill(PAT.grass), 1)); g.computeVertexNormals(); this.cutTerrain(g);
    const m = new THREE.Mesh(g, MAT); m.receiveShadow = true; m.frustumCulled = false; this.root.add(m);
    if (this.th.water !== undefined) this.waters(x0, x1, z0, z1);
  }
  // Streifen entlang der Strecke: pts(p, s) gibt Querschnittspunkte [d, y], uv und Farbe
  strip(cross, { from = 0, to = this.T.len, step = this.T.step, color, uv, mat = MAT, lift = 0, kind = 0, smooth: soft = false, skip = null } = {}) {
    const T = this.T, S = [], pos = [], col = [], uvs = [], idx = [], c = new THREE.Color(), g0 = T.gap;
    const n = Math.max(1, Math.round((to - from) / step)); for (let i = 0; i <= n; i++) S.push(from + (to - from) * i / n);
    if (g0) for (const v of [g0.s0 - .001, g0.s0, g0.s1, g0.s1 + .001]) if (v > from && v < to) S.push(v); S.sort((a, b) => a - b);
    S.forEach((s, i) => {
      const s1 = S[i + 1]; if (s1 === undefined || inGap(T, (s + s1) / 2) || skip?.((s + s1) / 2)) return;
      const rows = [s, s1].map(q => { const p = sample(T, q); return cross(p, q).map(([d, y]) => [p.x - p.tz * d, p.y + y + lift, p.z + p.tx * d, d]); });
      for (let j = 0; j + 1 < rows[0].length; j++) { const b = pos.length / 3; c.set(color ? color(s, j) : W); for (const [r, k, q] of [[0, j, s], [0, j + 1, s], [1, j + 1, s1], [1, j, s1]]) { pos.push(...rows[r][k].slice(0, 3)); col.push(c.r, c.g, c.b); uvs.push(...(uv ? uv(rows[r][k][3], q) : [0, 0])); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); if (kind) g.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(kind), 1)); g.setIndex(idx); g.computeVertexNormals();
    if (soft) { const N = g.attributes.normal, at = new Map(), key = i => `${Math.round(pos[i * 3] * 200)},${Math.round(pos[i * 3 + 1] * 200)},${Math.round(pos[i * 3 + 2] * 200)}`; for (let i = 0; i < N.count; i++) { const k = key(i), v = at.get(k) ?? at.set(k, [0, 0, 0]).get(k); v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i); } for (let i = 0; i < N.count; i++) { const v = at.get(key(i)), l = Math.hypot(...v) || 1; N.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } }
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.root.add(m); return m;
  }
  road() {
    const T = this.T, th = this.th, sh = T.shoulder;
    const cobble = th.cobble, N = this.q > 1 ? 1024 : 512;
    const tex = canvasTex(N, 2 * N, (c, w0, h0) => {
      const w = 1024, h = 2048, r = rng(3); c.scale(w0 / w, h0 / h); c.fillStyle = th.road; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.03 + r() * .05})`; c.beginPath(); c.arc(r() * w, r() * h, 1.5 + r() * 5, 0, 7); c.fill(); }
      if (cobble) for (let y = 0; y < 64; y++) for (let x = -1; x < 24; x++) { const px = x * 43 + (y % 2) * 21, py = y * 32; c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .1})`; c.beginPath(); c.roundRect(px + 2, py + 2, 39, 28, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 2.5; c.stroke(); }
      else { for (let i = 0; i < 5; i++) { const x = 90 + r() * 700, y = r() * 1700, a = 100 + r() * 170, b = 120 + r() * 260; c.fillStyle = 'rgba(0,0,0,.13)'; c.beginPath(); c.roundRect(x, y, a, b, 12); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 6; c.stroke(); } c.strokeStyle = 'rgba(12,12,20,.42)'; c.lineWidth = 5; c.lineJoin = 'round'; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * 1700; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 7; j++) c.lineTo(x += (r() - .5) * 95, y += 18 + r() * 42); c.stroke(); } }
      for (const x of [.27, .37, .63, .73]) { const g = c.createLinearGradient(w * x - 42, 0, w * x + 42, 0); g.addColorStop(0, 'rgba(15,15,25,0)'); g.addColorStop(.5, 'rgba(15,15,25,.17)'); g.addColorStop(1, 'rgba(15,15,25,0)'); c.fillStyle = g; c.fillRect(w * x - 42, 0, 84, h); }
      for (const [x, y] of [[.31, .3], [.7, .82]]) { c.fillStyle = '#3b3e48'; c.beginPath(); c.arc(w * x, h * y, 46, 0, 7); c.fill(); c.strokeStyle = '#8a8f9c'; c.lineWidth = 7; c.stroke(); c.lineWidth = 5; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(w * x - 28, h * y + i * 14); c.lineTo(w * x + 28, h * y + i * 14); c.stroke(); } }
      c.fillStyle = '#fff'; c.fillRect(w * .035, 0, 18, h); c.fillRect(w * .965 - 18, 0, 18, h); for (let i = 0; i < 4; i++) c.fillRect(w / 2 - 12, i * 512 + 80, 24, 280);
      c.fillStyle = th.road; for (let i = 0; i < 420; i++) { c.globalAlpha = .55; const q = [w * .035 + 9, w * .965 - 9, w / 2][i % 3]; c.beginPath(); c.arc(q + (r() - .5) * 26, r() * h, 1 + r() * 4, 0, 7); c.fill(); } c.globalAlpha = 1;
    }, true);
    const mats = roadMaterial(tex), wet = s => !!this.waterAt(s) && sample(T, s).y < th.water + .35;
    this.strip(p => [[-p.hw, .02], [p.hw, .02]], { mat: mats, skip: wet, uv: (d, s) => [d > 0 ? 1 : 0, s / 36] });
    this.edge = (f, o) => this.strip(f, { ...o, skip: s => wet(s) || T.trains.some(q => Math.abs(s - q.s) < 2.6) });
    const seg = s => Math.floor(s / 2.6) % 2;
    for (const e of [-1, 1]) {
      const cr = f => p => e < 0 ? f(p).reverse() : f(p);
      if (REAL) this.edge(cr(p => [[0, .01], [.05, .07], [.16, .115], [.45, .15], [.74, .115], [.86, .07], [.92, .01]].map(([d, y]) => [e * (p.hw + d), y])), { color: s => seg(s) ? 0xe22b26 : 0xf6f6f2, kind: PAT.gloss, smooth: true });
      else this.edge(cr(p => [[e * p.hw, .025], [e * (p.hw + .45), .12], [e * (p.hw + .9), .025]]), { color: s => seg(s) ? 0xe22b26 : W });
      this.edge(cr(p => [[e * (p.hw + .85), .01], [e * (p.hw + sh + .4), .01]]), { color: () => th.verge, kind: th.grass ? PAT.grass : PAT.stone });
      const w = p => p.hw + sh, pan = s => th.wall[Math.floor(s / 4.5) % 2];
      if (!REAL) {
      this.edge(cr(p => [[e * (w(p) - .05), 0], [e * (w(p) - .05), .95], [e * (w(p) + .12), 1.1], [e * (w(p) + .4), 1.1], [e * (w(p) + .55), .95], [e * (w(p) + .55), -3.2]]), { color: (s, j) => j === 4 ? th.verge : pan(s) }).castShadow = true;
      this.edge(cr(p => [[e * (w(p) - .07), .22], [e * (w(p) - .07), .4]]), { color: () => W });
      } else {
        // Sockel aus lackiertem Beton, darüber eine gewellte Leitplanke aus Stahl auf Pfosten
        this.edge(cr(p => [[-.12, 0], [-.08, .3], [.0, .4], [.12, .44], [.42, .44], [.55, .36], [.58, .1]].map(([d, y]) => [e * (w(p) + d), y])), { color: pan, kind: PAT.gloss, smooth: true }).castShadow = true;
        this.edge(cr(p => [[e * (w(p) + .58), .1], [e * (w(p) + .58), -3.2]]), { color: () => th.verge, kind: PAT.stone });
        this.edge(cr(p => [[.13, .58], [.05, .6], [-.03, .66], [-.03, .72], [.07, .8], [.07, .84], [-.03, .92], [-.03, .98], [.05, 1.04], [.13, 1.06]].map(([d, y]) => [e * (w(p) + d), y])), { color: () => 0xc9d3de, kind: PAT.metal, smooth: true }).castShadow = true;
        this.edge(cr(p => [[e * (w(p) + .13), 1.06], [e * (w(p) + .15), .82], [e * (w(p) + .13), .58]]), { color: () => 0x8b96a4, kind: PAT.metal });
        const post = new Build(); post.add(G.rbox(.14, .85, .16, .03, 2), 0x9fb0c2, 0, .72, 0); post.add(G.cyl(.05, .05, .06, 8), 0x565d6b, 0, .82, -.2, PI / 2); const refl = new Build(); refl.add(G.rbox(.12, .1, .04, .015, 1), W, 0, 0, 0); const P = [], Q = [[], []];
        for (let s = 0, i = 0; s < T.len; s += 2.6, i++) { if (wet(s) || T.trains.some(q => Math.abs(s - q.s) < 2.6) || inGap(T, s) || inGap(T, s + .3) || inGap(T, s - .3)) continue; const k = sample(T, s), a = place(T, s, e * (w(k) + .24)), y = Math.atan2(k.x - a.x, k.z - a.z) + PI; P.push([a.x, a.y, a.z, 1, y]); if (i % 3 === 0) { const f = place(T, s, e * (w(k) + .02)); Q[e > 0 ? 0 : 1].push([f.x, f.y + .82, f.z, 1, y]); } }
        this.scatter(post.geo(), MAT, P); Q.forEach((L, i) => this.scatter(refl.geo(), new THREE.MeshBasicMaterial({ color: i ? 0xffffff : 0xffb52e }), L));
      }
    }
    // Brücke: Unterseite, Pfeiler, Kabel
    if (T.def.id === 'hamburg') {
      this.strip(p => [[p.hw + sh + .5, -1.4], [-(p.hw + sh + .5), -1.4]], { skip: s => sample(T, s).y < 1 || !!this.tunnelAt(s), color: () => 0x8693a5 });
      for (let s = 0; s < T.len; s += 26) { const p = sample(T, s); if (p.y < 3.4 || inGap(T, s + 4) || inGap(T, s - 4)) continue; const a = Math.atan2(p.tx, p.tz); this.b.at(p.x, 0, p.z, a, b => { for (const e of [-1, 1]) b.add(G.rbox(2.2, p.y + 9, 2.2, .3), 0xb9c4d2, e * 8, (p.y - 10) / 2, 0); b.add(G.rbox(22, 1.5, 2.6, .3), 0xb9c4d2, 0, p.y - 2, 0); }); }
      for (const s of [T.gap.s0 - 26, T.gap.s1 + 26]) { const p = place(T, s, 0); this.b.at(p.x, p.y, p.z, p.yaw, b => { for (const e of [-1, 1]) { b.add(G.rbox(1.6, 34, 1.9, .3), 0x2f9ad0, e * 18.6, 16, 0, 0, 0, e * .06); for (let i = 1; i < 6; i++) for (const q of [-1, 1]) { const L = Math.hypot(i * 7, 30 - i * 2); b.add(G.cyl(.09, .09, L, 6), W, e * 17.8, (32 - i * 2) / 2, q * i * 3.5, q * -Math.atan2(i * 7, 32 - i * 2)); } } b.add(G.rbox(37, 1.6, 1.6, .3), 0x2f9ad0, 0, 27, 0); }); }
    }
    // Schanzen
    for (const r of T.ramps) {
      const p = sample(T, r.s), a = Math.max(-p.hw - sh + .4, r.from), z = Math.min(p.hw + sh - .4, r.to), y = s => r.h * clamp((s - r.s) / r.len, 0, 1) + .04, o = { from: r.s, to: r.s + r.len - .002, step: r.len / 8 };
      this.strip((q, s) => [[a, y(s)], [z, y(s)]], { ...o, kind: REAL ? PAT.gloss : 0, color: s => Math.floor((s - r.s) / (r.len / 8) + .01) % 2 ? 0xff8a1f : 0xffd43a });
      this.strip((q, s) => [[a, 0], [a, y(s)]], { ...o, color: () => 0xd86a12 }); this.strip((q, s) => [[z, y(s)], [z, 0]], { ...o, color: () => 0xd86a12 });
      const e = place(T, r.s + r.len, (a + z) / 2); this.b.at(e.x, e.y, e.z, e.yaw, b => b.add(G.box(z - a, r.h, .1), 0xd86a12, 0, r.h / 2, 0));
    }
    // Schubfelder
    const pad = canvasTex(128, 192, (c, w, h) => { c.fillStyle = '#1467d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#7df4ff'; for (let i = 0; i < 3; i++) { const y = i * 64; c.beginPath(); c.moveTo(10, y + 50); c.lineTo(64, y + 8); c.lineTo(118, y + 50); c.lineTo(118, y + 66); c.lineTo(64, y + 26); c.lineTo(10, y + 66); c.fill(); } }, true), pm = new THREE.MeshBasicMaterial({ map: pad });
    for (const o of T.pads) this.strip((p, s) => [[o.d - o.w, 0], [o.d + o.w, 0]], { from: o.s - o.len / 2, to: o.s + o.len / 2, step: 1, mat: pm, lift: .06, uv: (d, s) => [d < o.d ? 0 : 1, (s - o.s) / 6] });
    this.tick.push(t => { pad.offset.y = -t * 1.6 % 1; });
    for (const o of T.oil) { const b = this.b, p = place(T, o.s, o.d); b.at(p.x, o.y, p.z, 1, q => { q.add(G.cyl(o.r, o.r, .05, 26), 0x2b2140, 0, .05, 0); q.add(G.cyl(o.r * .5, o.r * .5, .05, 20), 0x2b2140, o.r * .8, .045, .6); q.add(G.cyl(o.r * .55, o.r * .5, .05, 20), 0x6b4fb0, -.3, .06, .2); q.add(G.cyl(o.r * .3, o.r * .3, .05, 20), 0x39b6c9, -.45, .07, .3); }); }
    for (const o of T.stacks) this.b.at(o.x, o.y, o.z, 0, b => { for (let i = 0; i < 4; i++) b.add(G.tor(1.05, .4, 10, 22), i % 2 ? W : 0xe22b26, 0, .38 + i * .66, 0, PI / 2); b.add(G.cyl(1, 1, 2.4, 16), DARK, 0, 1.2, 0); });
    // Richtungstafeln an engen Kurven
    let last = -99; const chev = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e22b26'; for (let i = 0; i < 3; i++) { const x = i * 85 + 8; c.beginPath(); c.moveTo(x, 8); c.lineTo(x + 34, 8); c.lineTo(x + 72, 64); c.lineTo(x + 34, 120); c.lineTo(x, 120); c.lineTo(x + 38, 64); c.fill(); } }), cm = toon({ map: chev }), cg = new THREE.PlaneGeometry(4.4, 2.2);
    for (let i = 0; i < T.N; i++) { const s = i * T.step; if (Math.abs(T.k[i]) < .03 || s - last < 13 || !this.open(s)) continue; last = s; const e = -Math.sign(T.k[i]), p = place(T, s, e * (T.hw[i] + sh + 1.4)); const m = new THREE.Mesh(cg, cm); m.position.set(p.x, p.y + 2.5, p.z); m.rotation.y = p.yaw + (e > 0 ? PI + .7 : PI - .7); if (e > 0) m.scale.x = -1; m.material = e > 0 ? (this.cm2 ??= Object.assign(cm.clone(), { side: THREE.BackSide })) : cm; this.root.add(m); this.b.at(p.x, p.y, p.z, m.rotation.y, b => { for (const q of [-1.5, 1.5]) b.add(G.cyl(.09, .09, 5, 8), STEEL, q, .6, -.12); b.add(G.rbox(4.6, 2.4, .1, .04, 2), DARK, 0, 2.5, -.08); }); }
  }
  props() {
    const T = this.T, R = this.root;
    // Pakete mit Items
    this.boxes = new Boxes(T, R);
    // Rollende Fässer
    this.rollers = T.rollers.map(r => { const b = new Build(); b.add(G.lathe([[0, -1.3], [1.15, -1.3], [1.45, -.5], [1.5, 0], [1.45, .5], [1.15, 1.3], [0, 1.3]]), 0xc78a4e, 0, 0, 0, PI / 2); for (const z of [-1, -.45, .45, 1]) b.add(G.tor(Math.abs(z) > .9 ? 1.3 : 1.47, .07, 8, 28), 0x4f5766, 0, 0, z); b.add(G.cyl(.4, .4, 2.7, 6), GOLD, 0, 0, 0, PI / 2); const g = new THREE.Group(), m = b.figure(.06); g.add(m); R.add(g); return { r, g, m }; });
    // Schmiedehämmer
    this.presses = T.presses.map(pr => {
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
    const T = this.T, p = place(T, 0, 0), q = sample(T, 0), w = q.hw + T.shoulder + 1;
    const chk = canvasTex(256, 32, (c) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#22222e'; c.fillRect(i * 16, j * 16, 16, 16); } });
    this.strip(k => [[-k.hw, 0], [k.hw, 0]], { from: 0, to: 2.4, step: 1.2, mat: toon({ map: chk }), lift: .05, uv: (d, s) => [d > 0 ? 1 : 0, s / 2.4] });
    const ban = canvasTex(1024, 160, (c, W2, H) => { const g = c.createLinearGradient(0, 0, 0, H); c.fillStyle = '#0b57a4'; c.fillRect(0, 0, W2, H); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.roundRect(12, 12, W2 - 24, H - 24, 26); c.stroke(); c.fillStyle = '#fff'; c.font = '100px Titan'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NAME, W2 / 2, H / 2 + 6); });
    const mat = toon({ map: ban });
    this.b.at(p.x, p.y, p.z, p.yaw, b => { for (const e of [-1, 1]) { b.add(G.cyl(.55, .7, 10, 18), W, e * (w + .6), 5, 0); for (let i = 0; i < 3; i++) b.add(G.cyl(.72, .72, .9, 18), [DARK, 0xe22b26, GOLD][i], e * (w + .6), 3.4 - i * .9, 0); b.add(G.ball(.95), GOLD, e * (w + .6), 10.3, 0); } b.add(G.rbox(2 * w + 1, 3.9, .8, .3), 0x083f78, 0, 8.4, 0); });
    for (const e of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * w - 1.5, 3.3), mat); m.position.set(p.x + Math.sin(p.yaw) * e * .45, p.y + 8.4, p.z + Math.cos(p.yaw) * e * .45); m.rotation.y = p.yaw + (e > 0 ? 0 : PI); this.root.add(m); }
    // Ortsschild
    const o = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#ffcf1f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d1d1b'; c.lineWidth = 12; c.beginPath(); c.roundRect(12, 12, w - 24, h - 24, 30); c.stroke(); c.fillStyle = '#1d1d1b'; c.textAlign = 'center'; const parts = T.def.name.length > 12 ? T.def.name.split('-').map((x, i, a) => i < a.length - 1 ? x + '-' : x) : [T.def.name]; c.font = `700 ${parts.length > 1 ? 88 : 104}px Barlow`; parts.forEach((x, i) => c.fillText(x, w / 2, parts.length > 1 ? 105 + i * 86 : 145)); c.font = '500 40px Barlow'; c.fillText(T.def.info, w / 2, 265, w - 60); });
    for (const [s, e] of [[34, 1], [T.len - 60, -1]]) { const k = sample(T, s), r = place(T, s, e * (k.hw + T.shoulder + 4.2)); const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4), toon({ map: o })); m.position.set(r.x, r.y + 4.4, r.z); m.rotation.y = r.yaw + PI + e * .35; this.root.add(m); this.b.at(r.x, r.y, r.z, m.rotation.y, b => { b.add(G.rbox(6.7, 4.3, .15, .06, 2), DARK, 0, 4.4, -.12); for (const x of [-2.4, 2.4]) b.add(G.cyl(.13, .13, 5, 8), STEEL, x, 1.6, -.25); }); }
    // Tribüne mit Publikum
    const r = this.rnd; for (const [s, e] of [[14, -1], [-26, 1]]) { const k = place(T, s, e * (q.hw + T.shoulder + 7)); this.block(k.x, k.z, 13); this.b.at(k.x, k.y, k.z, k.yaw - e * PI / 2, b => { for (let i = 0; i < 4; i++) { b.add(G.rbox(22, 1.1, 2, .12), i % 2 ? 0xe9eef5 : 0x2f7fd0, 0, .3 + i * 1.05, -i * 1.9); for (let j = 0; j < 15; j++) { const x = -9.8 + j * 1.4 + r() * .4, c = [0xe22b26, 0xffcf1f, 0x2f8fe0, 0x37b34a, 0xff8a1f, 0xffffff, 0xb04fd0][r() * 7 | 0], y = 1.3 + i * 1.05, z = -i * 1.9; b.add(G.caps(.32, .5, 8), c, x, y + .15, z); b.add(G.ball(.3, 10, 8), [0xffc9a0, 0xf2b184, 0xc98457][r() * 3 | 0], x, y + .95, z); b.add(G.dome(.32, 10), [0x5a3018, 0x2c1c14, 0xf3c64f, 0xe22b26][r() * 4 | 0], x, y + .98, z); } } b.add(G.rbox(23, .4, 9, .15), 0xe22b26, 0, 8.4, -3); for (const x of [-10.8, 10.8]) for (const z of [.6, -7]) b.add(G.cyl(.18, .18, 9, 8), W, x, 4, z); }); }
  }
  block(x, z, r) { this.solid.push([x, z, r]); }
  free(x, z, r, gap = 3) { return this.near(x, z).e > r + gap && this.solid.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + r); }

  // Wahrzeichen sollen von der Strecke aus zu sehen sein: keine Bäume direkt davor
  big() { return this.solid.filter(q => q[2] >= 14 && q[2] < 40); }
  between(x, z, q) { return Math.hypot(x - q[0], z - q[1]) < q[2] + 13; }

  // Häuser. style: gable | flat | step
  house(x, z, ry, w, d, floors, wall, { roof = 0xc4452f, style = 'gable', trim = W, fh = 3.3, win = null, y = null, shop = false } = {}) {
    const h = floors * fh + .6, g = y ?? this.height(x, z) - .4, r = this.rnd, cols = Math.max(2, Math.round(w / 2.7)); this.block(x, z, Math.max(w, d) * .56);
    this.b.at(x, g, z, ry, b => {
      b.add(G.box(w, h + 3, d), wall, 0, h / 2 - 1.5, 0); b.add(G.box(w + .3, .4, d + .3), trim, 0, h, 0);
      for (const e of [1, -1]) for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) { const px = (i + .5) * w / cols - w / 2, py = f * fh + 2.2; if (shop && !f) { b.add(G.box(w / cols * .8, 2.3, .16), 0x35506b, px, 1.6, e * d / 2); continue; } b.add(G.box(1.45, 1.95, .12), trim, px, py, e * d / 2); b.add(G.box(1.1, 1.6, .2), win ?? (r() < .22 ? LIT : WIN), px, py, e * d / 2);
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
  row(s0, s1, side, step, off, make) { const T = this.T; for (let s = s0; s < s1; s += step) { const p = sample(T, s), q = place(T, s, side * (p.hw + T.shoulder + off)); if (this.solid.every(o => Math.hypot(o[0] - q.x, o[1] - q.z) > o[2] + step * .42) && this.near(q.x, q.z).e > off - 2) make(q.x, q.z, q.yaw + side * PI / 2, q); } }

  landmarks() { const id = this.T.def.id; LANDS[id] ? LANDS[id].build(this) : this[id](); }
  hamburg() {
    const b = this.b, r = this.rnd, T = this.T, RED = 0xa8432f;
    // Elbphilharmonie
    this.block(100, -78, 27); b.at(100, -.4, -78, .5, q => {
      q.add(G.box(34, 15, 20), 0x9c4a34, 0, 7.5, 0); for (let i = 0; i < 9; i++) for (let f = 0; f < 4; f++) for (const e of [1, -1]) q.add(G.box(1.6, 1.6, .3), 0x4a2a24, -14.4 + i * 3.6, 2.4 + f * 3.4, e * 10);
      q.add(G.box(34, 1.2, 20), W, 0, 15.8, 0); const n = 17; for (let i = 0; i < n; i++) { const u = i / (n - 1), h = 17 + 7 * Math.abs(Math.sin(u * PI * 2.5 + .4)) + 6 * (1 - u), x = -16 + i * 2; q.add(G.box(1.96, h, 19.6), i % 2 ? 0x9bd6f2 : 0xb6e4f8, x, 16.4 + h / 2, 0); q.add(G.box(2, .7, 20), W, x, 16.6 + h, 0, 0, 0, Math.cos(u * PI * 5) * -.3); for (let f = 0; f < 5; f++) for (const e of [1, -1]) if ((i + f) % 3) q.add(G.box(1.2, 1.5, .2), (i * f) % 4 ? 0x5fb0dc : W, x, 19 + f * 3.1, e * 9.85); } });
    // Michel
    this.block(-52, -84, 15); b.at(-52, -.4, -84, .3, q => { q.add(G.box(14, 13, 24), RED, 0, 6.5, -8); q.add(G.prism(15, 7, 25), 0x4fa58b, 0, 13, -8); q.add(G.box(9, 26, 9), RED, 0, 13, 8); q.add(G.box(10, 1, 10), W, 0, 26, 8); for (const a of [0, 1, 2, 3]) q.at(0, 0, 8, a * PI / 2, k => { k.add(G.cyl(2.6, 2.6, .4, 24), W, 0, 21.5, 4.6, PI / 2); k.add(G.cyl(2.2, 2.2, .5, 24), DARK, 0, 21.5, 4.62, PI / 2); k.add(G.box(.3, 1.8, .2), GOLD, 0, 22.2, 4.95); k.add(G.box(1.3, .3, .2), GOLD, .5, 21.5, 4.95); }); for (let i = 0; i < 8; i++) q.add(G.cyl(.4, .4, 6, 10), W, Math.cos(i * PI / 4) * 3, 29.5, 8 + Math.sin(i * PI / 4) * 3); q.add(G.cyl(4, 4.2, 1, 20), 0x4fa58b, 0, 33, 8); q.add(G.dome(3.6), 0x4fa58b, 0, 33.4, 8); q.add(G.cone(1.1, 7, 12), 0x4fa58b, 0, 39.6, 8); q.add(G.ball(.6), GOLD, 0, 43.4, 8); });
    // Speicherstadt am Fleet
    this.row(T.len - 95, T.len + 118, 1, 17, 10, (x, z, a) => this.house(x, z, a, 16, 12, 4 + (r() * 2 | 0), [0xb04a32, 0x9c3f2c, 0xc05a3c][r() * 3 | 0], { style: r() < .5 ? 'step' : 'front', roof: 0x4fa58b, trim: 0xf1dcb8 }));
    this.row(30, 128, -1, 18, 12, (x, z, a) => this.house(x, z, a, 15, 11, 3, [0xf6e7c8, 0xffffff, 0xf2b3a0, 0xbfe0ee][r() * 4 | 0], { roof: 0x7c4030, shop: true }));
    // Containerterminal, Kräne, Schiffe
    const CC = [0xe22b26, 0x2f8fe0, 0x37b34a, 0xff8a1f, 0xffcf1f, 0xffffff, 0x8f5bd0];
    const stack = (q, x, z, h) => { for (let y = 0; y < h; y++) { const c = CC[r() * 7 | 0]; q.add(G.rbox(12, 2.7, 2.7, .1, 2), c, x, 1.4 + y * 2.75, z); q.add(G.box(11, .16, 2.76), new THREE.Color(c).multiplyScalar(.75), x, 1.0 + y * 2.75, z); q.add(G.box(11, .16, 2.76), new THREE.Color(c).multiplyScalar(.75), x, 1.9 + y * 2.75, z); } };
    for (const [x, z, a] of [[240, -20, .4], [252, -75, 1.4], [-190, -60, 1.5], [-196, -108, 1.6], [178, -92, 1.3]]) if (this.free(x, z, 11)) { this.block(x, z, 14); b.at(x, -.3, z, a, q => { for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) stack(q, i * 12.8 - 6.4, j * 3.1 - 4.6, 1 + (r() * 4 | 0)); }); }
    const crane = (x, z, a, c) => b.at(x, -.5, z, a, q => { for (const e of [-1, 1]) for (const k of [-1, 1]) q.add(G.rbox(1.4, 30, 1.4, .2), c, e * 7, 15, k * 6); for (const y of [12, 29]) { for (const k of [-1, 1]) q.add(G.rbox(15, 1.3, 1.3, .2), c, 0, y, k * 6); for (const e of [-1, 1]) q.add(G.rbox(1.3, 1.3, 13, .2), c, e * 7, y, 0); } q.add(G.rbox(3, 2, 58, .3), c, 0, 31, 12); q.add(G.rbox(1.3, 13, 1.3, .2), c, 0, 37, 0); q.add(G.cyl(.2, .2, 38, 6), W, 0, 37, 18, 1.25); q.add(G.rbox(4, 3, 5, .4), W, 0, 28.4, 16); });
    crane(-196, -160, 2.6, 0x2f8fe0); crane(262, -118, 3.6, 0x2f8fe0); crane(270, -48, 3.9, 0xff8a1f);
    const ship = (x, z, a, len, hull) => { const g = new THREE.Group(), s = new Build(); s.add(G.rbox(len, 7, 13, 1.6), hull, 0, 1.4, 0); s.add(G.rbox(len * .98, 1.6, 13.2, .5), 0xb3271f, 0, -1.6, 0); s.add(G.cone(6.4, 14, 4), hull, len / 2 + 4, 1.4, 0, 0, 0, -PI / 2, 1, 1, .55); for (let i = 0; i < len / 14 - 2; i++) for (let j = 0; j < 4; j++) stack(s.at(0, 4.6, 0, 0, () => 0) && s, i * 12.8 - len / 2 + 22, j * 3 - 4.5, 0); s.at(0, 4.4, 0, 0, q => { for (let i = 0; i < len / 14 - 2; i++) for (let j = 0; j < 4; j++) stack(q, i * 12.8 - len / 2 + 22, j * 3 - 4.5, 1 + (r() * 3 | 0)); }); s.add(G.rbox(7, 12, 12, .5), W, -len / 2 + 7, 10, 0); for (let f = 0; f < 3; f++) s.add(G.box(7.2, 1.1, 10), WIN, -len / 2 + 7, 8 + f * 2.8, 0); s.add(G.cyl(1.4, 1.6, 6, 16), 0xe22b26, -len / 2 + 4, 18, 0); g.add(s.mesh()); g.position.set(x, -1, z); g.rotation.y = a; this.root.add(g); this.tick.push(t => { g.position.y = -1.2 + Math.sin(t * .7 + x) * .35; g.rotation.x = Math.sin(t * .5 + x) * .012; }); };
    ship(40, -238, .06, 92, 0x1f3f7a); ship(30, -92, .1, 46, 0x1c7a4a); ship(-90, -262, -.1, 70, 0x8c2b22);
    // Leuchtturm
    b.at(170, 0, -232, 0, q => { q.add(G.cyl(9, 11, 5, 20), 0x8c97a8, 0, -2.5, 0); for (let i = 0; i < 6; i++) q.add(G.cyl(3.1 - i * .25, 3.35 - i * .25, 4.4, 20), i % 2 ? W : 0xe22b26, 0, 2 + i * 4.4, 0); q.add(G.cyl(2.7, 2.7, .6, 20), DARK, 0, 26.6, 0); q.add(G.cyl(1.5, 1.5, 3, 16), LIT, 0, 28, 0); q.add(G.dome(2), 0xe22b26, 0, 29.4, 0); });
  }
  berlin() {
    const b = this.b, r = this.rnd, T = this.T, SAND = 0xf3dfb2, SAND2 = 0xe2c78e;
    // Brandenburger Tor steht über der Strecke
    const g = place(T, 62, 0); this.block(g.x, g.z, 24); b.at(g.x, g.y - .3, g.z, g.yaw, q => {
      for (const e of [-1, 1]) for (const x of [19, 23.6, 28.2]) { for (const z of [-3, 3]) { q.add(G.cyl(1.05, 1.2, 15, 18), SAND, e * x, 7.6, z); q.add(G.cyl(1.45, 1.45, .7, 18), SAND2, e * x, .4, z); q.add(G.cyl(1.45, 1.2, .7, 18), SAND2, e * x, 15, z); } q.add(G.box(1, 14, 6), SAND2, e * x, 7.5, 0); }
      q.add(G.box(61, 2.6, 9.6), SAND, 0, 16.7, 0); q.add(G.box(63, .8, 10.6), SAND2, 0, 18.3, 0); for (let i = 0; i < 18; i++) for (const e of [-1, 1]) q.add(G.box(1.3, 1.3, .3), SAND2, -25.5 + i * 3, 16.7, e * 4.85); q.add(G.box(32, 3.4, 7.6), SAND, 0, 20.2, 0); q.add(G.box(34, .7, 8.4), SAND2, 0, 22.1, 0); q.add(G.box(13, 1.6, 6), SAND, 0, 23.1, 0);
      const C = 0x3fae8e; for (let i = 0; i < 4; i++) q.at(-3.6 + i * 2.4, 24, -1.6, PI, k => { k.add(G.caps(.6, 1.7), C, 0, 1.9, 0, PI / 2); k.add(G.caps(.34, 1), C, 0, 2.9, 1.1, .5); k.add(G.caps(.28, .5), C, 0, 3.5, 1.6, 1.4); for (const x of [-.35, .35]) for (const z of [-.8, .8]) k.add(G.cyl(.15, .13, 1.7, 8), C, x, .85, z + (x > 0 ? .2 : 0), z > 0 ? -.35 : .1); }); q.add(G.cyl(1.4, 1.1, 1.4, 16), C, 0, 25, 1.7); q.add(G.caps(.55, 1.4), C, 0, 27, 1.7); q.add(G.ball(.5), C, 0, 28.6, 1.7); q.add(G.cyl(.1, .1, 5, 8), C, .9, 28, 1.7); q.add(G.tor(.6, .12, 8, 18), GOLD, .9, 30.6, 1.7); for (const e of [-1, 1]) q.add(G.cone(.5, 2.4, 4), C, e * .9, 27.6, 2.3, .4, 0, e * .9, 1, 1, .3); });
    // Fernsehturm
    this.block(126, 72, 14); b.at(126, 0, 72, 0, q => { q.add(G.cyl(9, 11, 3, 8), 0xe9eef5, 0, 3, 0); q.add(G.cyl(1.9, 4.4, 74, 24), 0xe6ebf2, 0, 39, 0); q.add(G.ball(8.2, 32, 22), 0xb8c7d8, 0, 80, 0); for (let i = 0; i < 26; i++) for (const y of [-2.4, 0, 2.4]) { const R = Math.sqrt(8.25 ** 2 - y * y), a = i * PI / 13; q.add(G.ball(.55, 8, 6), y ? 0xe8f1fa : 0x46607c, Math.cos(a) * R, 80 + y, Math.sin(a) * R); } q.add(G.cyl(1.5, 1.8, 7, 16), 0xe6ebf2, 0, 91, 0); for (let i = 0; i < 9; i++) q.add(G.cyl(.85 - i * .07, .95 - i * .07, 3.4, 12), i % 2 ? W : 0xe22b26, 0, 96 + i * 3.4, 0); });
    // Reichstag
    this.block(62, -66, 30); b.at(62, 0, -66, 0, q => { q.add(G.box(48, 13, 20), 0xd9cdb8, 0, 6, 0); for (const e of [-1, 1]) for (const z of [-1, 1]) { q.add(G.box(8, 18, 8), 0xe6dbc6, e * 21, 8.5, z * 7.5); q.add(G.box(9, 1, 9), W, e * 21, 17.6, z * 7.5); q.add(G.cyl(.12, .12, 6, 6), W, e * 21, 21, z * 7.5); for (const [i, c] of [[0, DARK], [1, 0xe22b26], [2, GOLD]]) q.add(G.box(3.4, .75, .1), c, e * 21 + 1.8, 23.5 - i * .75, z * 7.5); } for (let i = 0; i < 6; i++) q.add(G.cyl(.8, .9, 11, 14), W, -6.5 + i * 2.6, 6, 12); q.add(G.box(17, 1.2, 4), W, 0, 12.2, 11.5); q.add(G.prism(17, 3.6, 4), 0xe6dbc6, 0, 12.8, 11.5); for (let i = 0; i < 6; i++) for (const f of [0, 1]) for (const e of [-1, 1]) q.add(G.box(1.6, 3, .3), WIN, e * (10 + i * 1.3 - (i > 3 ? 99 : 0)), 4 + f * 5, 10.1); q.add(G.dome(7.6, 28), 0x9fdcf5, 0, 13, 0, 0, 0, 0, 1, 1.15, 1); for (let i = 0; i < 12; i++) q.at(0, 13, 0, i * PI / 6, k => k.add(G.tor(7.65, .14, 5, 14, PI / 2), W, 0, 0, 0, 0, 0, 0, 1, 1.15, 1)); for (const y of [2.5, 5, 7]) q.add(G.tor(Math.sqrt(1 - (y / 8.74) ** 2) * 7.65, .13, 5, 30), W, 0, 13 + y, 0, PI / 2); });
    // Siegessäule
    this.block(-84, 84, 11); b.at(-84, 0, 84, 0, q => { q.add(G.cyl(9, 10, 2, 28), 0xd9cdb8, 0, .8, 0); q.add(G.cyl(6, 6.4, 6, 24), 0xc46a4e, 0, 4, 0); for (let i = 0; i < 12; i++) q.add(G.cyl(.5, .5, 5.4, 10), W, Math.cos(i * PI / 6) * 7.2, 4.4, Math.sin(i * PI / 6) * 7.2); q.add(G.cyl(8, 8, .9, 28), 0xe6dbc6, 0, 7.5, 0); for (let i = 0; i < 4; i++) { q.add(G.cyl(2.6 - i * .2, 2.8 - i * .2, 8, 20), 0xe6d2a8, 0, 12 + i * 8, 0); q.add(G.tor(2.75 - i * .2, .35, 8, 24), GOLD, 0, 16 + i * 8, 0, PI / 2); } q.add(G.cyl(2.8, 2.2, 1.2, 20), 0xe6dbc6, 0, 41, 0); q.add(G.caps(1.1, 3), GOLD, 0, 44.4, 0); q.add(G.ball(.9), GOLD, 0, 47.4, 0); for (const e of [-1, 1]) q.add(G.cone(1.1, 6, 4), GOLD, e * 2, 45.8, -.8, 0, 0, e * -.7, 1, 1, .25); q.add(G.tor(.9, .22, 8, 18), GOLD, 1.8, 49, .8); q.add(G.caps(.25, 2.4), GOLD, 1.2, 47.4, .5, 0, 0, -.4); });
    // Altbauten, Plattenbauten, bunte Mauer
    const AL = [0xffd9a0, 0xf7a98c, 0xbfe3c8, 0xa9cdec, 0xfff0cf, 0xf2c4d6, 0xffc861];
    this.row(T.len - 120, T.len + 40, -1, 15.5, 13, (x, z, a) => this.house(x, z, a, 14.5, 11, 4 + (r() * 2 | 0), AL[r() * 7 | 0], { shop: true, roof: 0xb4472e }));
    this.row(T.len - 80, T.len + 26, 1, 15.5, 22, (x, z, a) => this.house(x, z, a, 14.5, 11, 4, AL[r() * 7 | 0], { shop: true, roof: 0x8a4a38 }));
    this.row(180, 330, -1, 26, 13, (x, z, a) => this.house(x, z, a, 24, 11, 6 + (r() * 3 | 0), [0xe9edf2, 0xdfe8ee][r() * 2 | 0], { style: 'flat', trim: [0x4fb0d8, 0xff9a4a, 0x7fc75f][r() * 3 | 0] }));
    this.row(585, 720, -1, 17, 13, (x, z, a) => this.house(x, z, a, 15, 11, 5, AL[r() * 7 | 0], { shop: true, roof: 0xa8432f }));
    const art = canvasTex(1024, 128, (c, w, h) => { const q = rng(8), P = ['#ff4f6d', '#ffd43a', '#31c6e8', '#5fd35a', '#a05cf0', '#ff8a1f', '#ffffff']; for (let i = 0; i < 8; i++) { c.fillStyle = P[i % 7]; c.fillRect(i * 128, 0, 128, h); } for (let i = 0; i < 60; i++) { c.fillStyle = P[q() * 7 | 0]; c.beginPath(); const x = q() * w, y = q() * h; if (i % 3) c.arc(x, y, 8 + q() * 34, 0, 7); else { c.moveTo(x, y - 40); c.lineTo(x + 40, y + 30); c.lineTo(x - 40, y + 30); } c.fill(); c.lineWidth = 5; c.strokeStyle = '#22222e'; c.stroke(); } c.font = '84px Titan'; c.textAlign = 'center'; for (const [t, x] of [['BERLIN', 200], ['ICK FAHR!', 640]]) { c.lineWidth = 16; c.strokeStyle = '#22222e'; c.strokeText(t, x, 92); c.fillStyle = '#fff'; c.fillText(t, x, 92); } }, true);
    this.strip(p => [[p.hw + T.shoulder + 1.6, 4.4], [p.hw + T.shoulder + 1.6, -.6]].map(([d, y]) => [d, y]), { from: 480, to: 580, mat: toon({ map: art, side: THREE.DoubleSide }), uv: (d, s) => [0, 0] }); this.artFix(art, 480, 580);
    // Litfaßsäulen
    for (let s = 90; s < T.len; s += 118) { const e = s % 3 > 1 ? 1 : -1, p = place(T, s, e * (sample(T, s).hw + T.shoulder + 3)); if (!this.free(p.x, p.z, 1, 1)) continue; b.at(p.x, p.y - .3, p.z, 0, q => { q.add(G.cyl(1.2, 1.2, 4.4, 20), [0xffd43a, 0x31c6e8, 0xff6f8a][r() * 3 | 0], 0, 2.2, 0); q.add(G.cyl(1.22, 1.22, 1.3, 20), W, 0, 2.4, 0); q.add(G.cyl(1.5, 1.5, .3, 20), 0x3fae8e, 0, 4.5, 0); q.add(G.dome(1.2), 0x3fae8e, 0, 4.6, 0); }); }
  }
  artFix(tex, a, b) { this.root.children.at(-1).geometry; const m = this.root.children.at(-1), g = m.geometry, uv = g.attributes.uv, n = uv.count / 4; for (let i = 0; i < n; i++) { const u0 = i / n * (b - a) / 48, u1 = (i + 1) / n * (b - a) / 48; uv.setXY(i * 4, -u0, 1); uv.setXY(i * 4 + 1, -u0, 0); uv.setXY(i * 4 + 2, -u1, 0); uv.setXY(i * 4 + 3, -u1, 1); } }
  bayern() {
    const b = this.b, r = this.rnd, T = this.T;
    // Alpen
    const m = new Build(); for (let i = 0; i < 34; i++) { const a = i / 34 * PI * 2 + r() * .1, d = 400 + (i % 3) * 70, h = 130 + r() * 130, w = 95 + r() * 60, x = 40 + Math.cos(a) * d, z = 110 + Math.sin(a) * d, n = 7, off = r() * 6; const P = (k, u) => { const q = k / n * PI * 2 + off, R = w * (1 - u) * (.85 + .3 * ((k * 7 + i) % 3) / 2); return [x + Math.cos(q) * R, -10 + h * u, z + Math.sin(q) * R]; }; for (let k = 0; k < n; k++) { const s = .62 + (k % 2) * .1, s2 = .62 + ((k + 1) % n % 2) * .1, A = P(k, 0), B = P((k + 1) % n, 0), C = P((k + 1) % n, s2), D = P(k, s), E = [x, h - 10, z]; m.quad(B, A, D, C, k % 2 ? 0x7d93ad : 0x90a5bd); m.tri(C, D, E, k % 2 ? 0xffffff : 0xe8f3fc); } } const mm = m.mesh(toon({ vertexColors: true, fog: false }), { cast: false, get: false }); this.root.add(mm);
    // Schloss auf dem Felsen
    this.block(60, 110, 25); b.at(60, 16, 110, .25, q => {
      const WH = 0xfdfaf2, BL = 0x3f73b8; for (let i = 0; i < 14; i++) q.add(new THREE.IcosahedronGeometry(5 + r() * 3, 1), i % 2 ? 0x9aa3a8 : 0x868f96, Math.cos(i) * 11, -6 + r() * 3, Math.sin(i * 1.0) * 9);
      const tower = (x, z, R, h, c = BL) => { q.add(G.cyl(R, R, h, 18), WH, x, h / 2, z); q.add(G.cyl(R * 1.22, R, 1.2, 18), 0xe9dfc8, x, h, z); q.add(G.cone(R * 1.35, R * 4.2, 18), c, x, h + R * 2.1 + .5, z); q.add(G.ball(.3), GOLD, x, h + R * 4.2 + .6, z); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) q.add(G.box(.7, 1.4, .25), WIN, x + Math.sin(k * PI / 2) * R, h * .35 + i * h * .22, z + Math.cos(k * PI / 2) * R, 0, k * PI / 2); };
      q.add(G.box(22, 15, 9), WH, 0, 7, 0); q.add(G.prism(10, 7, 23), BL, 0, 14.5, 0, 0, PI / 2); for (let f = 0; f < 3; f++) for (let i = 0; i < 7; i++) for (const e of [-1, 1]) q.add(G.box(1.1, 2.1, .3), WIN, -9 + i * 3, 3.5 + f * 4.2, e * 4.5); q.add(G.box(9, 8, 12), 0xf0c9a0, -13, 3.5, 3); q.add(G.prism(12.5, 4, 9.6), 0xc4452f, -13, 7.5, 3, 0, 0); tower(11, 5, 2.6, 29); tower(-11, -5, 2, 24); tower(11.5, -5, 1.7, 20); tower(-7, 5.5, 1.5, 19); tower(-17, 8, 1.7, 12, 0xc4452f); tower(-17, -3, 1.7, 12, 0xc4452f); tower(2, -5.5, 1.6, 26); });
    // Maibaum
    { const p = place(T, 26, -(8 + 3.5 + 5)); this.block(p.x, p.z, 5); b.at(p.x, p.y - .4, p.z, 0, q => { for (let i = 0; i < 13; i++) q.add(G.cyl(.42, .42, 2, 14), i % 2 ? W : 0x2f8fe0, 0, 1 + i * 2, 0); q.add(G.cone(1.6, 3.4, 12), 0x2f8f43, 0, 28, 0); for (const [y, R] of [[23, 1.7], [18.5, 2.4]]) { q.add(G.tor(R, .32, 8, 26), 0x3aa14d, 0, y, 0, PI / 2); for (let i = 0; i < 8; i++) q.add(G.cyl(.05, .05, 2, 4), i % 2 ? W : 0x2f8fe0, Math.cos(i * PI / 4) * R, y - 1.2, Math.sin(i * PI / 4) * R); } for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { q.add(G.box(.15, .15, 3), 0x9c6433, 0, 6.5 + i * 2.6, e * 1.5); q.add(G.rbox(.2, 1.3, 1.3, .05, 2), [0xffcf1f, 0xe22b26, 0x37b34a, W][(i + (e > 0)) % 4], 0, 7.3 + i * 2.6, e * 2.4); } }); }
    // Kirche mit Zwiebelturm und Höfe
    const church = (x, z, a) => { this.block(x, z, 11); b.at(x, this.height(x, z) - .5, z, a, q => { q.add(G.box(9, 9, 16), 0xfff6dc, 0, 4, -4); q.add(G.prism(10, 6, 17), 0xb4472e, 0, 8.5, -4); q.add(G.box(5.4, 19, 5.4), 0xfff6dc, 0, 9, 6); for (let k = 0; k < 4; k++) q.at(0, 0, 6, k * PI / 2, u => { u.add(G.cyl(1.4, 1.4, .3, 20), W, 0, 15.5, 2.7, PI / 2); u.add(G.box(.2, 1.1, .2), DARK, 0, 15.9, 2.9); u.add(G.box(1.2, 2, .2), 0x5a3a2a, 0, 11, 2.7); }); q.add(G.lathe([[3.2, 0], [2.2, .8], [2.9, 2.2], [3.1, 3.4], [2.2, 5], [.8, 6.2], [.5, 8], [0, 9]]), 0x3fae8e, 0, 18.4, 6); q.add(G.box(.2, 2, .2), GOLD, 0, 28, 6); q.add(G.box(1.1, .2, .2), GOLD, 0, 28.3, 6); }); };
    church(-30, 172, .4); church(236, 96, -1.2); church(-60, 92, .8);
    const farm = (x, z, a) => { this.block(x, z, 10); b.at(x, this.height(x, z) - .6, z, a, q => { q.add(G.box(14, 5, 10), 0xfff6e2, 0, 2.4, 0); q.add(G.box(14.2, 4, 10.2), 0xa8683a, 0, 6.6, 0); q.add(G.prism(15, 5, 18), 0x7c4a2c, 0, 8.4, 0, 0, PI / 2); q.add(G.box(13, .3, 1.6), 0x8a5630, 0, 5.1, 5.7); q.add(G.box(13, .9, .2), 0x8a5630, 0, 5.8, 6.4); for (let i = 0; i < 5; i++) { q.add(G.box(1.5, 1.7, .3), W, -5 + i * 2.5, 2.7, 5); q.add(G.box(1.1, 1.3, .4), WIN, -5 + i * 2.5, 2.7, 5); q.add(G.box(1.2, 1.5, .3), WIN, -5 + i * 2.5, 6.9, 5.1); for (let k = 0; k < 3; k++) q.add(G.ball(.32, 8, 6), k % 2 ? 0xff4f6d : 0xe22b26, -5.5 + i * 2.5 + k * .45, 6.4, 6.6); } }); };
    this.row(34, 190, -1, 34, 14, (x, z, a) => farm(x, z, a)); this.row(700, 1180, 1, 62, 17, (x, z, a) => farm(x, z, a)); this.row(330, 520, 1, 60, 13, (x, z, a) => farm(x, z, a));
    // Kühe
    for (let i = 0, n = 0; i < 300 && n < 34; i++) { const s = r() * T.len, e = r() < .5 ? -1 : 1, p = place(T, s, e * (13 + r() * 20)); if (!this.free(p.x, p.z, 1.5, 1.5)) continue; n++; const y = this.height(p.x, p.z), c = r() < .5 ? 0xa3602f : W; b.at(p.x, y, p.z, r() * 6, q => { q.add(G.caps(.65, 1.2), c, 0, 1.35, 0, PI / 2); if (c === W) { q.add(G.ball(.4, 10, 8), DARK, .4, 1.6, .2); q.add(G.ball(.35, 10, 8), DARK, -.4, 1.4, -.5); } q.add(G.rbox(.6, .6, .8, .2), c, 0, 1.95, 1.35); q.add(G.rbox(.5, .35, .3, .12), 0xf7b7a6, 0, 1.8, 1.8); for (const x of [-.35, .35]) { for (const z of [-.6, .6]) q.add(G.cyl(.14, .12, .9, 8), c, x, .45, z); q.add(G.cone(.08, .3, 6), 0xf5ecd8, x * .6, 2.35, 1.2); q.add(G.ball(.07, 6, 4), DARK, x * .6, 2.05, 1.75); } q.add(G.cyl(.12, .18, .25, 8), GOLD, 0, 1.35, 1.3); }, 1.15); }
    // Ballon
    const g = new Build(); for (let i = 0; i < 12; i++) g.add(new THREE.SphereGeometry(9, 6, 14, i * PI / 6, PI / 6), i % 2 ? W : 0x2f8fe0, 0, 0, 0, 0, 0, 0, 1, 1.12, 1); g.add(G.cyl(3.6, 1.6, 4, 16), 0x2f8fe0, 0, -10.4, 0); g.add(G.rbox(2.6, 2, 2.6, .3), 0x9c6433, 0, -15, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(G.cyl(.05, .05, 3, 4), DARK, x, -12.8, z); const bm = g.mesh(MAT, { cast: false }); this.root.add(bm); this.tick.push(t => { bm.position.set(110 + Math.cos(t * .03) * 110, 78 + Math.sin(t * .4) * 3, 110 + Math.sin(t * .03) * 90); });
  }
  nrw() {
    const b = this.b, r = this.rnd, T = this.T, GR = 0x8d8496, GR2 = 0x746c80;
    // Kölner Dom
    this.block(-32, -118, 27); b.at(-32, -.4, -118, .25, q => {
      q.add(G.box(13, 19, 38), GR, 0, 9.5, -8); q.add(G.prism(14, 9, 39), GR2, 0, 19, -8); q.add(G.box(34, 17, 9), GR, 0, 8.5, -14); q.add(G.prism(10, 8, 35), GR2, 0, 17, -14, 0, PI / 2); q.add(G.cone(1.3, 13, 8), GR2, 0, 33, -14);
      for (const e of [-1, 1]) { const spire = (x, z, w, h, t) => { q.add(G.box(w, h, w), GR, x, h / 2, z); q.add(G.cone(w * .66, t, 8), GR2, x, h + t / 2, z); for (const a of [-1, 1]) for (const c of [-1, 1]) { q.add(G.cone(w * .12, w * .9, 4), GR, x + a * w * .46, h + w * .4, z + c * w * .46); } }; spire(e * 7, 13, 9.6, 34, 30); for (let f = 0; f < 3; f++) for (const s of [-2.2, 2.2]) { q.add(G.box(2, 7, .4), 0x3e3750, e * 7 + s, 7 + f * 10, 17.9); q.add(G.cone(1.4, 2.6, 4), 0x3e3750, e * 7 + s, 11.6 + f * 10, 17.9, 0, PI / 4, 0, 1, 1, .2); q.add(G.box(.4, 7, 2), 0x3e3750, e * 11.9, 7 + f * 10, 13 + s); } for (let i = 0; i < 4; i++) q.add(G.cyl(.35, .35, 2.2, 6), GOLD, e * 7, 65 + i * .1, 13); for (let i = 0; i < 6; i++) { q.add(G.box(1.2, 15, 2), GR2, e * 9.4, 7.5, 5 - i * 5); q.add(G.cone(.9, 5, 4), GR, e * 9.4, 17, 5 - i * 5); q.add(G.box(.4, 8, 2), i % 2 ? 0x54b9e8 : 0xf07aa0, e * 6.6, 11, 2.5 - i * 5); } }
      q.add(G.cyl(3.2, 3.2, .6, 24), 0x54b9e8, 0, 22, 14, PI / 2); q.add(G.box(5, 9, .5), 0x5a3a2a, 0, 4.5, 14.2); });
    // Zeche mit Doppelbock-Förderturm
    this.block(78, -62, 21); b.at(78, -.4, -62, .5, q => { const R = 0xd8392c; for (const x of [-4.5, 4.5]) { for (const z of [-1, 1]) q.add(G.rbox(1.3, 40, 1.3, .15), R, x, 18, z * 9.5, z * -.42); for (const z of [-2.2, 2.2]) q.add(G.rbox(1, 34, 1, .15), R, x, 17, z); for (let i = 0; i < 5; i++) q.add(G.rbox(.7, .7, 5, .1), R, x, 5 + i * 6.5, 0); } for (const y of [10, 20, 34.5]) for (const z of [-2.2, 2.2]) q.add(G.rbox(10, .9, .9, .15), R, 0, y, z); q.add(G.rbox(12, 1, 9, .2), R, 0, 35.4, 0); for (const x of [-2.4, 2.4]) for (const z of [-2, 2]) { q.add(G.tor(3.1, .35, 8, 28), 0xb0271c, x, 39, z * .6, 0, PI / 2); for (let i = 0; i < 4; i++) q.add(G.cyl(.14, .14, 6, 6), 0xb0271c, x, 39, z * .6, i * PI / 4); } q.add(G.box(24, 11, 12), 0xb0533a, -22 + 16, 5, -19); q.add(G.box(24.4, .8, 12.4), DARK, -6, 10.8, -19); for (let i = 0; i < 6; i++) q.add(G.box(2, 6, .3), WIN, -16 + i * 4, 5.5, -12.9); });
    // Hochofen, Schlote, Gasometer
    const chim = (x, z, h) => { if (!this.free(x, z, 4)) return; this.block(x, z, 4); b.at(x, this.height(x, z) - .5, z, 0, q => { q.add(G.cyl(1.7, 2.8, h, 18), 0xb0533a, 0, h / 2, 0); q.add(G.cyl(1.85, 1.95, 2.4, 18), W, 0, h - 4, 0); q.add(G.cyl(1.9, 1.8, 1.1, 18), DARK, 0, h, 0); }); const s = new Build(); for (let i = 0; i < 4; i++) s.add(G.ball(1, 12, 9), i % 2 ? W : 0xf6efe6, i * 2.6, i * 2.7, 0, 0, 0, 0, 1.9 + i * .8); const g = s.mesh(toon({ vertexColors: true, emissive: 0x887766, emissiveIntensity: .3 }), { cast: false, get: false }); g.position.set(x, h + 3, z); this.root.add(g); this.tick.push(t => { g.scale.setScalar(1 + Math.sin(t * 1.1 + x) * .06); g.position.y = h + 3 + Math.sin(t * .8 + z) * .5; }); };
    [[120, -66, 44], [130, -76, 38], [-168, -110, 46], [-172, -128, 40], [262, -60, 50], [-10, 46, 36], [90, -190, 44], [102, -196, 36]].forEach(a => chim(...a));
    if (this.free(150, -190, 20)) { this.block(150, -190, 20); b.at(150, 0, -190, 0, q => { q.add(G.cyl(17, 17, 42, 32), 0x8a6a80, 0, 21, 0); for (let i = 0; i < 8; i++) q.add(G.tor(17.1, .4, 6, 36), 0x6e5066, 0, 3 + i * 5.4, 0, PI / 2); q.add(G.cyl(3, 17.4, 4, 32), 0x6e5066, 0, 44, 0); }); }
    this.block(222, -168, 18); b.at(222, 0, -168, -.4, q => { q.add(G.lathe([[0, 0], [7, 0], [8.5, 9], [6, 22], [4, 30], [0, 30]]), 0x5b5f70, 0, 0, 0); for (let i = 0; i < 4; i++) q.add(G.tor(8 - i * 1.1, .5, 8, 26), 0xff8a1f, 0, 5 + i * 7, 0, PI / 2); q.add(G.cyl(1, 1, 26, 12), 0x8c97a8, 8, 24, 0, 0, 0, .5); q.add(G.box(22, 9, 14), 0x7c4a4a, 14, 4, 10); q.add(G.box(5, 5, .4), 0xffa32e, 0, 2.6, 8.2); q.add(G.box(1.4, 1.4, 34), 0x4b5060, -7, 17, 8, .7); });
    // Zechensiedlung aus Backstein
    const BR = [0xb0533a, 0xc4634a, 0x9c4632, 0xd07a55];
    this.row(T.len - 60, T.len + 150, 1, 13.4, 12, (x, z, a) => this.house(x, z, a, 13, 10, 2 + (r() < .4), BR[r() * 4 | 0], { roof: 0x5a4652, trim: 0xfff2d6 }));
    this.row(T.len - 40, T.len + 34, -1, 13.4, 22, (x, z, a) => this.house(x, z, a, 13, 10, 3, BR[r() * 4 | 0], { roof: 0x5a4652, trim: 0xfff2d6, shop: true }));
    this.row(560, 760, 1, 13.4, 12, (x, z, a) => this.house(x, z, a, 11, 10, 3 + (r() * 2 | 0), [0xffd9a0, 0xf28b82, 0x9fd3e8, 0xfff0cf, 0xa9d9a0][r() * 5 | 0], { style: 'front', roof: 0x5a4652 }));
    // Bogenbrücke über der Strecke
    const s0 = 800; for (let k = 0; k < 3; k++) { const m = place(T, s0 + k * 0, 0); if (k) break; b.at(m.x, m.y, m.z, m.yaw, q => { for (const e of [-1, 1]) for (let a = 0; a < 3; a++) { q.add(G.tor(13, .7, 8, 26, PI), 0x3fa07c, e * 15, 0, (a - 1) * 26, 0, PI / 2); for (let i = -4; i <= 4; i++) q.add(G.cyl(.2, .2, Math.sqrt(169 - (i * 2.8) ** 2), 6), 0x3fa07c, e * 15, Math.sqrt(169 - (i * 2.8) ** 2) / 2, (a - 1) * 26 + i * 2.8); } for (let a = 0; a < 3; a++) q.add(G.rbox(30, .8, .8, .1), 0x3fa07c, 0, 12.8, (a - 1) * 26); }); }
    // Halden
    for (const [x, z, R] of [[-196, -30, 30], [40, 84, 34], [-190, -210, 34]]) if (this.free(x, z, R)) { this.block(x, z, R); b.at(x, -2, z, 0, q => { q.add(G.cyl(R * .3, R, 20, 26), 0x5b5563, 0, 10, 0); q.add(G.cyl(R * .28, R * .32, 1.2, 26), 0x7fb04e, 0, 20.4, 0); }); }
  }
  nature() {
    const T = this.T, r = this.rnd, id = T.def.id, trees = n => { const fir = new Build(KINDS), oak = new Build(KINDS), few = n < 100, big = few ? 1.75 : 1;
    fir.add(G.cyl(.35, .5, 2, 8), 0x8a5630, 0, 1, 0); for (let i = 0; i < 3; i++) fir.add(G.cone(2.5 - i * .6, 3.6, 9), [0x2c8a4a, 0x33994f, 0x3daa58][i], 0, 3.2 + i * 1.9, 0);
    oak.add(G.cyl(.38, .55, 3, 8), 0x9a6236, 0, 1.4, 0); for (const [x, y, z, s, c] of [[0, 4.6, 0, 2.2, 0x4dbb45], [1.4, 4, .5, 1.5, 0x44ab3f], [-1.3, 4.1, -.4, 1.6, 0x56c64c], [.2, 5.9, -.3, 1.5, 0x62d056]]) oak.add(G.ball(s, 10, 7), c, x, y, z);
    if (REAL) { const R = rng(11); for (const b of [fir, oak]) for (const k of ['p', 'n', 'c', 'i', 'e', 'kd']) b[k] = [];
      fir.add(G.cyl(.3, .48, 2.4, 9), 0x8a5630, 0, 1, 0); for (let i = 0; i < 5; i++) { const w = 2.6 - i * .46; fir.add(G.cone(w * .9, 2.5, 12), [0x237a40, 0x2c8a4a, 0x2f9450, 0x33994f, 0x3daa58][i], 0, 2.9 + i * 1.25, 0); fir.leaves(Array.from({ length: 9 }, (_, j) => [Math.cos(j * .7 + i) * w * .62, 2.25 + i * 1.25, Math.sin(j * .7 + i) * w * .62, w * .32, [0x2c8a4a, 0x3a9a56][j % 2]]), n / 5, .5 * big, R, .7); }
      const B = [[0, 4.7, 0, 2.1, 0x4dbb45], [1.5, 4, .5, 1.45, 0x44ab3f], [-1.35, 4.1, -.4, 1.55, 0x56c64c], [.2, 6, -.3, 1.5, 0x62d056], [-.5, 4.3, 1.35, 1.3, 0x4dbb45], [.4, 3.9, -1.45, 1.3, 0x44ab3f]]; oak.add(G.cyl(.34, .58, 3, 10), 0x9a6236, 0, 1.4, 0); for (const e of [-1, 1]) oak.add(G.cyl(.14, .22, 1.8, 7), 0x9a6236, e * .55, 2.9, 0, 0, 0, -e * .7); for (const [x, y, z, s, c] of B) oak.add(G.ball(s * .93, 12, 8), new THREE.Color(c).multiplyScalar(.7).getHex(), x, y, z); oak.leaves(B, n, .62 * big, R); }
    return [fir, oak]; }, full = [0, 160, 320, 640][this.q], near = trees(full), simple = REAL ? trees(full / 5) : [];
    const N = (this.q > 1 ? 420 : 220) * (this.th.trees ?? 1), list = [[], []], share = this.th.fir;
    for (let i = 0; i < 6000 && list[0].length + list[1].length < N; i++) {
      const s = r() * T.len, e = r() < .5 ? -1 : 1, d = 14 + r() ** 1.3 * 130, p = place(T, s, e * d), x = p.x, z = p.z; if (!this.free(x, z, 2.4, 4)) continue; if (this.big().some(q => this.between(x, z, q))) continue; const y = this.height(x, z); if (y < -.6 || y > 40) continue;
      const k = .8 + r() * .7; list[r() < share ? 0 : 1].push([x, y - .2, z, k, r() * 6]); this.block(x, z, 1.4);
    }
    const o = new THREE.Object3D(); near.forEach((b, i) => { if (!list[i].length) return; const m = new THREE.InstancedMesh(b.geo(), MAT, list[i].length); list[i].forEach(([x, y, z, k, a], j) => { o.position.set(x, y, z); o.rotation.y = a; o.scale.set(k, k, k); o.updateMatrix(); m.setMatrixAt(j, o.matrix); }); m.castShadow = true; m.receiveShadow = REAL; m.frustumCulled = false; this.root.add(m); this.crowded(m, simple[i]?.geo(), 62); });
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
      const L1 = [], L2 = [], n1 = [0, 3000, 9000, 20000][q], n2 = [0, 250, 700, 1500][q]; for (let i = 0; i < n1 * 2 && L1.length < n1; i++) { const p = REAL && i % 4 ? spot(.8, 11) : spot(.8, 34), n = this.near(p.x, p.z); if (n.e < .8) continue; const y = this.height(p.x, p.z, n); if (y < -.5 || this.solid.some(o => o[2] > 4 && Math.hypot(o[0] - p.x, o[1] - p.z) < o[2] * .8)) continue; (L2.length < n2 && i % 5 === 0 ? L2 : L1).push([p.x, y - .04, p.z, .8 + r() * .9, r() * 6]); }
      this.scatter(grass.geo(), SWAY, L1); this.scatter(flower.geo(), SWAY, L2.map(l => [...l, [0xffffff, 0xff8fb0, 0xffe45c, 0xc79bff, 0xff7a5c][r() * 5 | 0]]));
      const bush = new Build(KINDS); for (const [x, y, z, s] of [[0, .5, 0, .85], [.75, .4, .2, .65], [-.7, .42, -.1, .7]]) bush.add(G.ball(s, 9, 7), 0x44ab3f, x, y, z); for (let i = 0; i < 7; i++) bush.add(G.ball(.1, 5, 4), 0xff6f8a, Math.cos(i * 2.3) * .8, .75 + (i % 3) * .2, Math.sin(i * 2.3) * .55);
      if (REAL) { for (const k of ['p', 'n', 'c', 'i', 'e', 'kd']) bush[k] = []; const B = [[0, .5, 0, .8, 0x44ab3f], [.8, .4, .2, .62, 0x56c64c], [-.75, .42, -.1, .66, 0x3a9a3a], [.1, .42, .6, .55, 0x4dbb45], [-.1, .4, -.6, .55, 0x44ab3f]]; for (const [x, y, z, s, c] of B) bush.add(G.ball(s * .9, 10, 7), new THREE.Color(c).multiplyScalar(.65).getHex(), x, y, z); bush.leaves(B, [0, 90, 200, 380][q], .3, rng(8)); for (let i = 0; i < 11; i++) { const a = i * 2.4, k = B[i % 5]; for (let j = 0; j < 5; j++) bush.add(G.ball(.05, 5, 4), 0xff7f9c, k[0] + Math.cos(a) * k[3] * .8 + Math.cos(j * 1.257) * .06, k[1] + k[3] * .62 + .03, k[2] + Math.sin(a) * k[3] * .8 + Math.sin(j * 1.257) * .06); bush.add(G.ball(.04, 5, 4), 0xffe45c, k[0] + Math.cos(a) * k[3] * .8, k[1] + k[3] * .62 + .06, k[2] + Math.sin(a) * k[3] * .8); } }
      const L3 = []; for (let i = 0; i < 1500 && L3.length < (REAL ? 110 : 45) * q; i++) { const p = spot(1.4, 18); if (!this.free(p.x, p.z, 1, .3)) continue; const y = this.height(p.x, p.z); if (y < -.5) continue; L3.push([p.x, y, p.z, .8 + r() * .7, r() * 6]); } let few = null; if (REAL) { few = new Build(KINDS); for (const [x, y, z, s, c] of [[0, .5, 0, .9, 0x44ab3f], [.8, .4, .2, .7, 0x56c64c], [-.75, .42, -.1, .74, 0x3a9a3a], [0, .42, .3, .7, 0x4dbb45]]) few.add(G.ball(s, 8, 6), new THREE.Color(c).multiplyScalar(.85).getHex(), x, y, z); few.leaves([[0, .5, 0, .8, 0x44ab3f], [.8, .4, .2, .62, 0x56c64c], [-.75, .42, -.1, .66, 0x3a9a3a]], 40, .5, rng(8)); } this.scatter(bush.geo(), MAT, L3, q > 1, few?.geo());
    }
    // Zuschauer am Zaun, winken und springen
    const crowd = Array.from({ length: 5 }, () => []), nC = [40, 110, 200, 300][q]; for (let g = 0; g < 200 && crowd.flat().length < nC; g++) { const s = r() * T.len, e = r() < .5 ? -1 : 1; if (!this.open(s) || !this.open(s + 6) || T.gap && Math.abs(s - T.gap.s0) < 30) continue; for (let i = 0; i < 6; i++) { const u = s + i * 1.15, p = place(T, u, e * (sample(T, u).hw + T.shoulder + 1.7 + r() * .8)); if (id === 'hamburg' && p.y > 2.5) continue; if (this.solid.some(o => o[2] > 3 && Math.hypot(o[0] - p.x, o[1] - p.z) < o[2] * .7)) continue; crowd[r() * 5 | 0].push([p.x, p.y - .45, p.z, 1 + r() * .22, p.yaw - e * Math.PI / 2 + (r() - .5) * .5]); } }
    crowd.forEach((L, i) => { const fan = c => { const skin = [0xffc9a0, 0xf2b184, 0xc98457, 0x8d5a3a, 0xffc9a0][i], top = [0xe22b26, 0x2f8fe0, 0xffcf1f, 0x37b34a, 0xb04fd0][i], leg = [0x2c4a78, 0x4a3b2e, 0x2a2a38, 0x3d6b9a, 0x59616b][i], hair = [0x5a3018, 0xf3c64f, 0x1d1713, 0x2c1c14, 0xb8482a][i]; for (const e of [-1, 1]) { c.add(G.caps(.11, .38, 7), leg, e * .13, .32, 0); c.add(G.caps(.08, .36, 7), top, e * .36, 1.28, .02, 0, 0, e * -.5); c.add(G.ball(.1, 7, 5), skin, e * .48, 1.56, .02); c.add(G.ball(.032, 5, 4), 0x1c1c28, e * .1, 1.53, .245); } c.add(G.caps(.24, .36, 9), top, 0, .92, 0); c.add(G.ball(.27, 11, 8), skin, 0, 1.5, 0); c.add(G.dome(.29, 11), hair, 0, 1.53, -.03, -.25); if (i % 2) { c.add(G.cyl(.02, .02, .7, 5), W, .52, 1.75, .04); [DARK, 0xe22b26, GOLD].forEach((k, j) => c.add(G.box(.5, .12, .02), k, .78, 2.02 - j * .12, .04)); } return c.geo(); }, f = fine(), near = fan(new Build()); setFine(.3); const simple = fan(new Build()); setFine(f); this.scatter(near, CROWD, L, false, simple); });
    // Wimpelketten über der Strecke
    for (const f of [.06, .21, .55, .72, .93]) { const s = f * T.len; if (!this.open(s) || T.gap && Math.abs(s - T.gap.s0) < 60 || T.presses.some(p => Math.abs(p.s - s) < 16)) continue; const p = place(T, s, 0), w = sample(T, s).hw + T.shoulder + 1.2; if (id === 'berlin' && Math.abs(s - 62) < 20) continue; b.at(p.x, p.y, p.z, p.yaw, k => { for (const e of [-1, 1]) { k.add(G.cyl(.14, .2, 9, 8), W, e * w, 4.4, 0); k.add(G.ball(.3, 10, 8), GOLD, e * w, 9, 0); } const n = 22, Y = x => 6.6 + 2.2 * (x / w) ** 2; for (let i = 0; i < n; i++) { const x0 = -w + i * 2 * w / n, x1 = x0 + 2 * w / n, y0 = Y(x0), y1 = Y(x1), c = [0xe22b26, 0xffcf1f, 0x2f8fe0, 0x37b34a, 0xffffff][i % 5]; k.add(G.box(.05, Math.hypot(x1 - x0, y1 - y0), .05), DARK, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, -Math.atan2(x1 - x0, y1 - y0)); for (const sgn of [0, 1]) { const A = [x0 + .15, y0 - .05, 0], B = [x1 - .15, y1 - .05, 0], C = [(x0 + x1) / 2, (y0 + y1) / 2 - 1, .12]; this.raw(k, sgn ? [B, A, C] : [A, B, C], c); } } }); }
    // Werbung für erfundene Läden
    const ADS = [['Brezel Brumm', 'Knusprig in jede Kurve', '#ffcf1f', '#1d1d1b'], ['Wurst Willi', 'Extra scharf', '#d8232a', '#ffffff'], ['Reifen Rudi', 'Hält. Meistens.', '#1f8f4d', '#ffffff'], ['Schirm & Söhne', 'Auch bei Gegenwind', '#0b57a4', '#ffffff'], ['Blitzer-Alarm', 'Bitte lächeln!', '#ff8a1f', '#1d1d1b']];
    for (let i = 0; i < 12; i++) { const s = (i + .5) / 12 * T.len, e = i % 2 ? 1 : -1; if (Math.abs(sample(T, s).k) > .02 || !this.open(s) || T.gap && Math.abs(s - T.gap.s0) < 34) continue; const p = place(T, s, e * (sample(T, s).hw + T.shoulder + 1.5)); if (this.solid.some(o => o[2] > 3 && Math.hypot(o[0] - p.x, o[1] - p.z) < o[2] * .8)) continue; const A = ADS[i % 5], mt = (this.ads ??= {})[i % 5] ??= toon({ map: canvasTex(768, 192, (c, w, h) => { c.fillStyle = A[2]; c.fillRect(0, 0, w, h); c.strokeStyle = A[3]; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = A[3]; c.textAlign = 'center'; c.font = '78px Titan'; c.fillText(A[0], w / 2, 104, w - 70); c.font = '700 40px Barlow'; c.fillText(A[1], w / 2, 158); }) }); const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), mt), c = sample(T, s), yaw = Math.atan2(c.x - p.x, c.z - p.z) + e * .35; m.position.set(p.x, p.y + 1.75, p.z); m.rotation.y = yaw; this.root.add(m); b.at(p.x, p.y, p.z, yaw, k => { k.add(G.rbox(9.3, 2.5, .2, .08, 2), 0x9a6a3c, 0, 1.75, -.14); for (const y of [1.1, 2.4]) k.add(G.box(9, .14, .12), 0x6f4a28, 0, y, -.28); for (const x of [-3.8, 3.8]) k.add(G.cyl(.1, .1, 2, 6), STEEL, x, .1, -.2); }); }
    // Parkende Autos vor den Häusern
    if (this.th.cars) for (let i = 0, n = 0; i < 160 && n < 16; i++) { const p = spot(4.2, 5.2), s0 = this.near(p.x, p.z); if (s0.y > 2.5 || !this.free(p.x, p.z, 2.4, .3)) continue; n++; this.block(p.x, p.z, 2.6); const c = [0xe22b26, 0x2f8fe0, 0xffcf1f, 0xf4f6f9, 0x37b34a, 0xff8a1f, 0x8f5bd0][r() * 7 | 0]; b.at(p.x, this.height(p.x, p.z, s0) + .1, p.z, p.yaw + (r() < .5 ? PI : 0), k => { k.add(G.rbox(2, .85, 4.2, .32), c, 0, .75, 0); k.add(G.rbox(1.75, .85, 2.3, .36), c, 0, 1.4, -.2); k.add(G.rbox(1.79, .5, 1.9, .16), 0x35506b, 0, 1.45, -.2); k.add(G.rbox(1.5, .5, 2.34, .16), 0x35506b, 0, 1.45, -.2); for (const e of [-1, 1]) { k.add(G.ball(.2, 9, 7), 0xfff6cf, e * .66, .85, 2.02); k.add(G.ball(.15, 8, 6), 0xff3b2e, e * .72, .85, -2.03); for (const z of [-1.25, 1.3]) { k.add(G.cyl(.42, .42, .26, 14), DARK, e * .92, .42, z, 0, 0, PI / 2); k.add(G.cyl(.2, .2, .28, 10), STEEL, e * .93, .42, z, 0, 0, PI / 2); } } k.add(G.rbox(1.9, .16, .2, .06, 2), STEEL, 0, .5, 2.08); k.add(G.rbox(1.9, .16, .2, .06, 2), STEEL, 0, .5, -2.08); }); }
    // Windräder
    { for (const [x, z] of this.th.mills || []) { const y = this.height(x, z); b.at(x, y - 1, z, 0, k => { k.add(G.cyl(.7, 1.5, 42, 14), W, 0, 21, 0); k.add(G.rbox(2, 2, 4.6, .5), W, 0, 42.6, .3); }); this.mover(k => { k.add(G.cone(1, 1.8, 14), W, 0, 0, .9, PI / 2); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; k.add(G.caps(.55, 15, 8), i ? W : 0xf6f8fb, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 0, 0, 0, -a, 1, 1, .3); k.add(G.caps(.56, 1.6, 8), 0xe22b26, Math.sin(a) * 14.6, Math.cos(a) * 14.6, 0, 0, 0, -a, 1, 1, .32); } }, (m, t) => { m.position.set(x, y + 41.6, z + 3.2); m.rotation.z = -t * .9 + x; }); } }
    // Vögel
    const wing = []; const birds = new THREE.Group(); for (let i = 0; i < 9; i++) { const k = new Build(); k.add(G.ball(.34, 8, 6), W, 0, 0, 0, 0, 0, 0, .7, .7, 1.6); k.add(G.cone(.1, .3, 6), 0xff9a2e, 0, 0, .65, PI / 2); const g = new THREE.Group(), w1 = new Build(); this.raw(w1, [[0, 0, -.3], [0, 0, .35], [1.5, .1, -.15]], 0xdfe7ef); this.raw(w1, [[0, 0, .35], [0, 0, -.3], [1.5, .1, -.15]], 0xdfe7ef); const wg = w1.geo(), A = new THREE.Mesh(wg, MAT), B = new THREE.Mesh(wg, MAT); B.scale.x = -1; B.material = SWAY; g.add(new THREE.Mesh(k.geo(), MAT), A, B); g.userData = [A, B, i]; birds.add(g); wing.push(g); } this.root.add(birds);
    const cx = (Math.min(...T.x) + Math.max(...T.x)) / 2, cz = (Math.min(...T.z) + Math.max(...T.z)) / 2; this.tick.push(t => { for (const g of wing) { const [A, B, i] = g.userData, a = t * .13 + (i / 9) * 1.1 + (i % 3) * .05, R = 95 + (i % 4) * 9; g.position.set(cx + Math.cos(a) * R, 26 + Math.sin(t * .6 + i) * 3 + (i % 3) * 3, cz + Math.sin(a) * R); g.rotation.y = -a; const f = Math.sin(t * 8 + i * 2) * .6; A.rotation.z = f; B.rotation.z = -f; } });
    LANDS[id]?.life?.(this);
    if (id === 'berlin') { // Hochbahn mit gelber U-Bahn
      const z = 56, x0 = -108, x1 = 158; for (let x = x0; x <= x1; x += 14) { b.at(x, this.height(x, z) - .5, z, 0, k => { for (const e of [-1, 1]) k.add(G.rbox(.8, 8, .8, .12), 0x3f7d6a, 0, 4, e * 2.3); k.add(G.rbox(1, .8, 7, .15), 0x3f7d6a, 0, 8, 0); }); } b.add(G.box(x1 - x0 + 6, .8, 6.4), 0x4f907c, (x0 + x1) / 2, 8.6, z); for (const e of [-1, 1]) { b.add(G.box(x1 - x0 + 6, .25, .2), STEEL, (x0 + x1) / 2, 9.15, z + e * .9); b.add(G.box(x1 - x0 + 6, .9, .12), 0x3f7d6a, (x0 + x1) / 2, 9.4, z + e * 3.2); }
      this.mover(k => { for (let c = -1; c < 2; c++) { k.add(G.rbox(15, 3.4, 3, .4), 0xffcf1f, c * 15.6, 2, 0); k.add(G.box(13.8, 1.2, 3.06), 0x35506b, c * 15.6, 2.7, 0); k.add(G.box(15, .3, 3.08), W, c * 15.6, 1.2, 0); for (const d of [-4, 0, 4]) for (const e of [-1, 1]) { k.add(G.box(1.5, 2.6, .1), 0xe0b010, c * 15.6 + d, 1.9, e * 1.52); k.add(G.box(.55, 1.1, .12), 0x35506b, c * 15.6 + d - .35, 2.6, e * 1.54); k.add(G.box(.55, 1.1, .12), 0x35506b, c * 15.6 + d + .35, 2.6, e * 1.54); } k.add(G.box(13, .5, 2.2), DARK, c * 15.6, .3, 0); } for (const e of [-1, 1]) { k.add(G.box(.1, 1.3, 2.3), 0x35506b, e * 23.12, 2.7, 0); for (const y of [-.9, .9]) k.add(G.ball(.18, 8, 6), 0xfff6cf, e * 23.12, 1.2, y); } }, (m, t) => { const u = mod(t / 26, 2), w = u < 1 ? u : 2 - u, e = smooth(.08, .92, w); m.position.set(x0 + 24 + (x1 - x0 - 48) * e, 9.1, z); }); }
    if (id === 'hamburg') this.mover(k => { k.add(G.rbox(4, 1.6, 12, .7), 0x1d7a4a, 0, .3, 0); k.add(G.rbox(3.4, 1.8, 7.5, .4), W, 0, 1.8, -.6); k.add(G.box(3.46, .8, 6.6), 0x35506b, 0, 2, -.6); k.add(G.cyl(.5, .55, 1.6, 12), 0xe22b26, 0, 3.3, -1.6); k.add(G.cyl(.06, .06, 3, 6), W, 0, 4, 2); }, (m, t) => { const a = t * .1; m.position.set(-40 + Math.cos(a) * 120, -2 + Math.sin(t * 1.3) * .2, -240 + Math.sin(a) * 14); m.rotation.y = Math.atan2(-Math.sin(a) * 120, Math.cos(a) * 14); });
    if (id === 'nrw') { b.add(G.box(420, .5, 5), 0x7d756c, 40, -.1, 40); for (let i = 0; i < 100; i++) b.add(G.box(.5, .3, 3.4), 0x8a5630, -168 + i * 4.2, .25, 40); for (const e of [-1, 1]) b.add(G.box(420, .25, .18), STEEL, 40, .5, 40 + e * .85); this.mover(k => { k.add(G.rbox(9, 3.6, 2.8, .35), 0xe22b26, 22, 2.6, 0); k.add(G.box(8, 1, 2.86), 0x35506b, 22, 3.4, 0); for (let i = 0; i < 6; i++) { k.add(G.rbox(7, 2.2, 2.7, .2), i % 2 ? 0x6b5a50 : 0x59616b, 13 - i * 7.6, 1.8, 0); for (let j = 0; j < 5; j++) k.add(G.ball(.95, 7, 5), 0x2b2b35, 10.6 - i * 7.6 + j * 1.2, 2.8, 0); for (const x of [-2.4, 2.4]) for (const e of [-1, 1]) k.add(G.cyl(.45, .45, .2, 12), DARK, 13 - i * 7.6 + x, .55, e * 1, PI / 2); } }, (m, t) => m.position.set(mod(t * 13, 520) - 230, .4, 40)); }
  }
  raw(b, [p, q, r], c) { const M = b.top, f = a => new THREE.Vector3(...a).applyMatrix4(M).toArray(); b.tri(f(p), f(q), f(r), c); }

  // Bewegte Teile. t = Rennzeit des eigenen Karts in Sekunden, real = laufende Zeit
  update(t, real, race) {
    for (const f of this.tick) f(real);
    const T = this.T, o = this.o ??= new THREE.Object3D();
    this.boxes.update(real, race, this.eye); this.float(t, waveH); this.railsUpdate(t);
    for (const { r, g, m } of this.rollers) { const d = rollerD(r, t), p = place(T, r.s, d); g.position.set(p.x, p.y + 1.5, p.z); g.rotation.y = p.yaw; m.rotation.z = d / 1.5; }
    for (const { pr, st, lamp, mark } of this.presses) { const h = pressDown(pr, t), w = pressWarn(pr, t); st.position.y = 9.5 * (1 - h) + .05; lamp.material.color.set(w ? (Math.sin(t * 22) > 0 || h > .5 ? 0xff2d20 : 0x7a1712) : 0x35d15a); mark.material.opacity = w ? .55 : .14; }
  }
  dispose() { this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh && o.geometry !== undefined) { if (!Object.values(G).includes(o.geometry)) o.geometry.dispose(); const m = o.material; if (m?.map) m.map.dispose(); } }); }
}
Object.assign(World.prototype, Wege);
