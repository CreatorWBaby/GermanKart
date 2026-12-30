// Arena-Kampf: der Kirmesplatz mit Kettenkarussell, Riesenrad, Achterbahn, Zelt und Buden, dazu die Lebkuchenherzen zum Sammeln
import * as THREE from 'three';
import { G, Build, MAT, PAT, REAL, toon } from './gfx.js';
import { place, mod, clamp, sample } from './track.js';
import { JAGD } from './sim.js';

const PI = Math.PI, W = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, STEEL = 0x9fb0c2, RED = 0xe22b26, LIT = 0xffe08a, WOOD = 0xa8683a, CREAM = 0xfff0cf;
const BUNT = [RED, 0xffcf1f, 0x2f8fe0, 0x37b34a, 0xff8a1f, 0xff6fa8], HAUT = [0xffc9a0, 0xf2b184, 0xc98457, 0x8d5a3a];
const ring = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * PI * 2); };
const polar = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];

/* ---------- Lebkuchenherzen ---------- */
// Umriss eines Herzens mit der Breite 2, Spitze unten
const umriss = (k = 1) => { const S = new THREE.Shape(); S.moveTo(0, -.95 * k); S.bezierCurveTo(-.25 * k, -.62 * k, -1.02 * k, -.22 * k, -1.0 * k, .32 * k); S.bezierCurveTo(-.98 * k, .84 * k, -.3 * k, .98 * k, 0, .5 * k); S.bezierCurveTo(.3 * k, .98 * k, .98 * k, .84 * k, 1.0 * k, .32 * k); S.bezierCurveTo(1.02 * k, -.22 * k, .25 * k, -.62 * k, 0, -.95 * k); return S; };
const indiziert = g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
const platte = (k, tief, rund) => { const g = new THREE.ExtrudeGeometry(umriss(k), { depth: tief, bevelSize: rund, bevelThickness: rund, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -tief / 2); return indiziert(g); };
export function herzGeo(gold = false) {
  const b = new Build(), P = umriss(.86).getSpacedPoints(20).slice(0, -1), teig = gold ? 0xffc21e : 0x8a4a20, rand = gold ? 0xfff3b0 : W;
  b.as(gold ? PAT.gloss : 0, () => b.add(platte(.94, .2, .07), teig));
  // Zuckerguss: Perlenrand, innen eine Blüte, auf beiden Seiten
  for (const e of [-1, 1]) {
    P.forEach((p, i) => b.add(G.ball(i % 2 ? .1 : .13, 6, 5), i % 2 && !gold ? 0xff7ab0 : rand, p.x, p.y, e * .19));
    for (let i = 0; i < 5; i++) { const a = i * PI * .4 + PI / 2; b.add(G.ball(.15, 8, 6), gold ? 0xfff8d8 : 0xffe45c, Math.cos(a) * .2, .12 + Math.sin(a) * .2, e * .18, 0, 0, 0, 1, 1, .5); } b.add(G.ball(.12, 8, 6), gold ? RED : 0xff3f7f, 0, .12, e * .23);
    for (const s of [-1, 1]) { b.add(G.caps(.045, .26, 6), gold ? RED : 0x59c9a5, s * .46, .12, e * .19, 0, 0, s * .9); b.add(G.ball(.06, 6, 5), rand, s * .6, .3, e * .2); } b.add(G.ball(.06, 6, 5), rand, 0, -.42, e * .2); b.add(G.ball(.05, 6, 5), gold ? RED : 0xff7ab0, 0, -.56, e * .2);
  }
  for (const s of [-1, 1]) b.add(G.caps(.035, .42, 6), RED, s * .24, .86, 0, 0, 0, s * .62); b.add(G.ball(.1, 8, 6), RED, 0, 1.08, 0);              // Band zum Umhängen
  return b.geo();
}
// Krone für den, der gerade führt
export function krone() {
  const b = new Build(); b.as(PAT.metal, () => { b.add(G.cyl(.46, .42, .26, 26), GOLD, 0, 0, 0); ring(7, (i, a) => b.add(G.cone(.15, .42, 8), GOLD, Math.sin(a) * .42, .3, Math.cos(a) * .42)); });
  ring(7, (i, a) => { b.add(G.ball(.075, 8, 6), W, Math.sin(a) * .42, .53, Math.cos(a) * .42); b.add(G.ball(.065, 8, 6), BUNT[i % 4], Math.sin(a + .45) * .45, 0, Math.cos(a + .45) * .45); }); b.add(G.cyl(.4, .4, .1, 20), 0xb3203a, 0, .1, 0); const g = b.figure(.03); return g;
}
const LOSE = 90;
export class Herzen {
  constructor(T, root, fx) {
    this.T = T; this.fx = fx; const inst = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = true; root.add(q); return q; }, o = this.o = new THREE.Object3D();
    this.platz = inst(herzGeo(), MAT, T.herzen.length); this.lose = inst(herzGeo(), MAT, LOSE); this.gold = inst(herzGeo(true), MAT, 2); this.gold.castShadow = true; this.gross = new Float32Array(T.herzen.length).fill(1); this.war = new Array(T.herzen.length).fill(true); this.flug = new Map();
    // Schein unter den Plätzen und eine Lichtsäule über dem goldenen Herz, damit man es von überall sieht
    this.saeule = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 34, 24, 1, true).translate(0, 17, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;void main(){float s=.6+.4*sin(u.x*25.+t*2.)*sin(u.y*9.-t*4.);gl_FragColor=vec4(vec3(1.,.74,.2)*s*pow(1.-u.y,1.5)*.55,1.);}' })); this.saeule.visible = false; root.add(this.saeule);
    o.scale.setScalar(0); o.updateMatrix(); for (const [m, n] of [[this.platz, T.herzen.length], [this.lose, LOSE], [this.gold, 2]]) for (let i = 0; i < n; i++) m.setMatrixAt(i, o.matrix);
  }
  funkeln(x, y, z, gold) { const r = Math.random; for (let i = 0; i < (gold ? 40 : 12); i++) { const a = r() * 6.28, v = 2 + r() * (gold ? 9 : 5); this.fx.add(x, y, z, Math.cos(a) * v, 2 + r() * (gold ? 9 : 5), Math.sin(a) * v, .16 + r() * .2, .5 + r() * .3, gold ? [0xffe45c, 0xffb400, W][i % 3] : [0xff7ab0, W, 0xffe45c][i % 3], 12, 0, 1.6); } }
  update(real, race, karts) {
    const dt = clamp(real - (this.last ?? real), 0, .05), o = this.o, T = this.T; this.last = real;
    T.herzen.forEach((h, i) => {
      const da = !(race.herzT[i] > 0); if (!da && this.war[i]) this.funkeln(h.x, 1.3, h.z); this.war[i] = da; this.gross[i] = da ? Math.min(1, this.gross[i] + dt * 3.2) : 0; const u = this.gross[i], k = u * (1 + .5 * Math.sin(u * PI));
      o.position.set(h.x, 1.15 + Math.sin(real * 2.4 + i) * .14, h.z); o.rotation.set(0, real * 1.9 + i * .8, Math.sin(real * 1.7 + i) * .1); o.scale.setScalar(Math.max(1e-4, k * .78)); o.updateMatrix(); this.platz.setMatrixAt(i, o.matrix);
    });
    // Verlorene Herzen fliegen im Bogen vom Kart weg, hüpfen einmal und blinken kurz bevor sie verschwinden
    let n = 0, g = 0; const da = this.da ??= new Set(); da.clear(); this.saeule.visible = false;
    for (const s of race.shots) {
      if (s.type !== 4) continue; da.add(s.id); let F = this.flug.get(s.id); if (!F) { const K = karts[s.own]?.root.position; this.flug.set(s.id, F = { t: s.life < (s.n > 1 ? JAGD.gold - 3 : JAGD.liegt) - 1 ? 9 : 0, x: K?.x ?? s.x, z: K?.z ?? s.z, gold: s.n > 1 }); } F.t += dt; F.sx = s.x; F.sz = s.z;
      if (s.n > 1) { if (g > 1) continue; const u = Math.min(1, F.t / .8), y = 1.9 + Math.sin(real * 2) * .2 + (1 - u) ** 2 * 26; o.position.set(s.x, y, s.z); o.rotation.set(0, real * 2.4, 0); o.scale.setScalar(1.5 + Math.sin(real * 6) * .05); o.updateMatrix(); this.gold.setMatrixAt(g++, o.matrix); this.saeule.visible = true; this.saeule.position.set(s.x, 0, s.z); this.saeule.material.uniforms.t.value = real; if (Math.random() < dt * 22) this.fx.add(s.x + (Math.random() - .5) * 3, y - 1 + Math.random() * 2.4, s.z + (Math.random() - .5) * 3, 0, 1, 0, .2, .7, 0xffe45c, 0, 0, 2); continue; }
      if (n >= LOSE) continue; const u = Math.min(1, F.t / .62), v = clamp((F.t - .62) / .4, 0, 1), y = 1.05 + Math.sin(u * PI) * 3.2 + Math.sin(v * PI) * .7 + (v >= 1 ? Math.sin(real * 2.6 + s.id) * .12 : 0), an = s.life > 3 || Math.sin(real * 18) > -.2;
      o.position.set(F.x + (s.x - F.x) * u, y, F.z + (s.z - F.z) * u); o.rotation.set((1 - u) * 6, real * 2.2 + s.id, 0); o.scale.setScalar(an ? .74 : 1e-4); o.updateMatrix(); this.lose.setMatrixAt(n++, o.matrix);
    }
    for (const [id, F] of this.flug) if (!da.has(id)) { this.flug.delete(id); this.funkeln(F.sx, 1.3, F.sz, F.gold); }
    this.lose.count = Math.max(1, n); if (!n) { o.scale.setScalar(0); o.updateMatrix(); this.lose.setMatrixAt(0, o.matrix); } o.scale.setScalar(0); o.updateMatrix(); for (let i = g; i < 2; i++) this.gold.setMatrixAt(i, o.matrix);
    for (const m of [this.platz, this.lose, this.gold]) m.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- Der Platz ---------- */
// Schild mit Schrift, von beiden Seiten eingerahmt
function schild(w, text, x, y, z, a, B, H, farbe, schrift = '#ffffff') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = farbe; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#ffd23c'; g.lineWidth = 18; g.beginPath(); g.roundRect(18, 18, 988, 220, 40); g.stroke();
  g.fillStyle = schrift; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 150; do g.font = `${f -= 6}px Titan`; while (g.measureText(text).width > 880); g.fillText(text, 512, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(B, H), toon({ map: t })); m.position.set(x, y, z); m.rotation.y = a; w.root.add(m); w.b.at(x, y, z, a, b => b.add(G.rbox(B + .4, H + .4, .3, .1, 2), GOLD, 0, 0, -.18));
}
const BUDEN = [['Gebrannte Mandeln', '#8c2f1e'], ['Zuckerwatte', '#e2558f'], ['Losbude', '#2b62c4'], ['Reibekuchen', '#2f8a46'], ['Dosenwerfen', '#d8432a'], ['Lebkuchenherzen', '#7a3f1c'], ['Fischbrötchen', '#1f7fa8'], ['Entenangeln', '#e08a12'], ['Schmalzgebäck', '#a3421f'], ['Ringe werfen', '#7340a8'], ['Bratwurst', '#b3271f'], ['Glasierte Äpfel', '#c41f3a']];
// Was vorne auf der Theke liegt, je Bude etwas anderes
const WARE = [
  (k, i, x) => k.add(G.cone(.2, .5, 10), [0xf4f0e6, RED][i % 2], x, 1.55, 0, PI), (k, i, x) => { k.add(G.ball(.38, 10, 8), [0xffa3c8, 0xbfe3ff][i % 2], x, 1.95, 0); k.add(G.cyl(.03, .03, .7, 6), W, x, 1.5, 0); }, (k, i, x) => { k.add(G.ball(.3, 10, 8), BUNT[i % 6], x, 1.6, 0); for (const s of [-1, 1]) k.add(G.ball(.13, 8, 6), BUNT[i % 6], x + s * .22, 1.85, 0); k.add(G.ball(.12, 8, 6), CREAM, x, 1.57, .26); },
  (k, i, x) => k.add(G.cyl(.26, .26, .08, 14), 0xc9872e, x, 1.4 + (i % 3) * .08, 0), (k, i, x) => { for (let j = 0; j < 3; j++) k.add(G.cyl(.15, .15, .34, 12), [STEEL, RED, 0x2f8fe0][j], x + (j - 1) * .32, 1.55, 0); k.add(G.cyl(.15, .15, .34, 12), GOLD, x, 1.9, 0); }, (k, i, x) => { k.add(G.ball(.2, 10, 8), 0x8a4a20, x - .13, 1.75, 0, 0, 0, 0, 1, 1, .5); k.add(G.ball(.2, 10, 8), 0x8a4a20, x + .13, 1.75, 0, 0, 0, 0, 1, 1, .5); k.add(G.cone(.27, .4, 4), 0x8a4a20, x, 1.5, 0, PI, PI / 4, 0, 1, 1, .5); k.add(G.ball(.09, 8, 6), 0xff7ab0, x, 1.72, .12); },
  (k, i, x) => { k.add(G.caps(.17, .42, 10), 0xe0a354, x, 1.5, 0, 0, 0, PI / 2); k.add(G.caps(.07, .5, 8), 0x9fb7c9, x, 1.62, .06, 0, 0, PI / 2); }, (k, i, x) => { k.add(G.ball(.2, 10, 8), 0xffd21f, x, 1.5, 0, 0, 0, 0, 1.3, .9, 1); k.add(G.ball(.13, 8, 6), 0xffd21f, x + .18, 1.72, 0); k.add(G.cone(.05, .14, 6), 0xff8a1f, x + .36, 1.7, 0, 0, 0, -PI / 2); },
];
export const LANDS = { kirmes: {
  th: { sky: ['#2f86dc', '#ffe3b8'], fog: 0xf4dfc6, sun: 0xffe0ac, sunDir: [-.6, .62, .42], ground: 0x86cc58, ground2: 0x74bb4b, verge: 0xd9c4a0, road: '#77716c', wall: [RED, 0xfff6e2], hills: 9, cobble: true, fir: .12, lamps: true, mills: [], trees: 1.1, birds: 0xffffff },
  pats: { cloth: [0xfff6e2], plaster: [CREAM], wood: [WOOD] },
  height(h, x, z, n) { const u = clamp((n.e - 85) / 60, 0, 1), f = u * u * (3 - 2 * u); return h * f - .5 * (1 - f); },
  build(w) {
    const b = w.b, r = w.rnd, T = w.T, R0 = T.innen, RA = R0 + 66;      // Rand innen und außen
    w.block(0, 0, R0); w.scheiben = [];
    // Boden der Arena: heller Ring in der Mitte und ein Stern aus Lichterfarben am Rand
    for (const [d0, d1, c] of [[29.2, 29.9, 0xffcf1f], [27.6, 28.2, W], [-29.9, -29.2, 0xffcf1f], [-28.2, -27.6, W]]) w.strip(() => [[d0, 0], [d1, 0]], { lift: .05, color: s => Math.floor(s / T.len * 72) % 2 ? c : RED, kind: PAT.plaster });
    for (const [d, n, br] of [[6, 48, .5], [-14, 60, .5]]) w.strip(() => [[d - br, 0], [d + br, 0]], { lift: .05, color: () => CREAM, kind: PAT.plaster, skip: s => Math.floor(s / T.len * n * 2) % 2 > 0 });
    w.strip(p => [[-(p.hw + T.shoulder + 24), -.42], [-(p.hw + T.shoulder + .5), -.42]], { color: s => Math.floor(s / T.len * 60) % 2 ? 0xcdb893 : 0xd6c29e, kind: PAT.stone });
    // Mitte: Kettenkarussell auf einem bunten Sockel
    b.add(G.cyl(R0 - 1, R0 - .4, .9, 72), 0xd9c4a0, 0, 0, 0); b.add(G.cyl(14.5, 15, 1, 60), WOOD, 0, .7, 0); b.add(G.cyl(14.8, 14.8, .3, 60), CREAM, 0, 1.2, 0); ring(24, (i, a) => { const [x, z] = polar(R0 - 2.4, a); b.add(G.cyl(.09, .11, 1.5, 8), W, x, 1.1, z); b.add(G.ball(.17, 8, 6), GOLD, x, 1.95, z); const [x2, z2] = polar(R0 - 2.4, a + PI / 24); b.add(G.rbox(5.2, .12, .12, .03, 1), RED, x2, 1.6, z2, 0, a + PI / 24); });
    ring(20, (i, a) => { const [x, z] = polar(R0 - 4.6, a); for (let j = 0; j < 4; j++) b.add(G.ball(.3, 7, 5), [0xff6fa8, 0xffe45c, W, 0xff8a1f][(i + j) % 4], x + Math.cos(j * 1.6) * .5, .95, z + Math.sin(j * 1.6) * .5); b.add(G.ball(.62, 8, 6), 0x3aa14d, x, .55, z, 0, 0, 0, 1.3, .6, 1.3); });
    b.as(PAT.gloss, () => { b.add(G.cyl(2.6, 3.4, 5, 24), 0x1f6fc0, 0, 3.6, 0); ring(12, (i, a) => { const [x, z] = polar(3.02, a); b.add(G.rbox(1.0, 3.6, .3, .1, 2), i % 2 ? RED : CREAM, x, 3.7, z, 0, a); }); b.add(G.cyl(1.5, 1.8, 15, 20), CREAM, 0, 12.6, 0); for (let i = 0; i < 6; i++) b.add(G.cyl(1.86, 1.86, .4, 20), i % 2 ? GOLD : RED, 0, 6.8 + i * 2, 0); });
    // Außen herum: ein Kranz aus Buden. Zwischen ihnen bleiben Wege frei
    const n = 30; ring(n, (i, a) => {
      if (i % 5 === 4) return; const R = RA + 11, [x, z] = polar(R, a), ry = a + PI, B = BUDEN[(i * 7) % 12], y = -.45, c = BUNT[i % 6], art = i % 4; w.block(x, z, 5); const k0 = w.b;
      k0.at(x, y, z, ry, k => {
        k.add(G.rbox(9.4, .3, 6.4, .08, 1), 0x9c7a55, 0, .1, 0); for (const s of [-1, 1]) k.add(G.rbox(.35, 3.6, 5, .1, 1), CREAM, s * 4.3, 1.9, -.3); k.add(G.rbox(8.8, 3.6, .3, .1, 1), CREAM, 0, 1.9, -2.7); k.add(G.rbox(8.9, 1.15, .35, .08, 1), c, 0, .75, 2.1); k.add(G.rbox(9.1, .16, 1.1, .05, 1), WOOD, 0, 1.38, 2.0); for (let j = 0; j < 8; j++) k.add(G.rbox(.12, 1.0, .06, .02, 1), W, -3.85 + j * 1.1, .74, 2.3);
        k.add(G.box(8.4, 2.1, .1), 0x6b3b2a, 0, 2.5, -2.5); for (let j = 0; j < 3; j++) { k.add(G.rbox(8.2, .1, .5, .03, 1), WOOD, 0, 1.7 + j * .75, -2.25); for (let q = 0; q < 9; q++) k.add(G.rbox(.55, .5, .4, .1, 1), BUNT[(q * 2 + j + i) % 6], -3.6 + q * .9, 2.02 + j * .75, -2.25); }
        k.at(0, 0, 2.0, 0, q => { for (let j = 0; j < 7; j++) WARE[(i * 7) % 8](q, j, -3.5 + j * 1.16); });
        // Dach: Zelt, Spitzdach oder Markise
        if (art === 0) for (let j = 0; j < 8; j++) { k.add(G.box(1.18, .14, 3.4), j % 2 ? W : c, -4.13 + j * 1.18, 4.0, 2.0, .3); k.add(G.ball(.59, 8, 6), j % 2 ? W : c, -4.13 + j * 1.18, 3.5, 3.6, 0, 0, 0, 1, .5, .2); } if (art === 0) k.add(G.rbox(9.6, .3, 4.4, .08, 1), c, 0, 4.4, -.9);
        else if (art === 1) { k.add(G.prism(6.6, 2.4, 10), c, 0, 5.1, 0, 0, PI / 2); for (const s of [-1, 1]) k.add(G.rbox(9.9, .16, .3, .05, 1), W, 0, 3.95, s * 3.3); } else { for (let j = 0; j < 8; j++) k.add(new THREE.ConeGeometry(6.4, 2.9, 3, 1, true, j * PI / 4, PI / 4), j % 2 ? W : c, 0, 5.3, 0, 0, 0, 0, 1, 1, .72); k.add(G.ball(.28, 10, 8), GOLD, 0, 6.85, 0); }
        // Lichterkette vorne
        k.as(PAT.glow, () => { for (let j = 0; j < 13; j++) k.add(G.ball(.13, 7, 5), j % 2 ? 0xffe9a8 : BUNT[(j + i) % 6], -4.5 + j * .75, 3.55 - Math.sin(j / 12 * PI) * .22, 3.4); });
        // Verkäufer
        k.add(G.caps(.34, .6, 10), BUNT[(i + 2) % 6], .8 - i % 3, 1.9, .4); k.add(G.ball(.32, 12, 9), HAUT[i % 4], .8 - i % 3, 2.75, .4); k.add(G.cyl(.34, .3, .26, 14), W, .8 - i % 3, 3.02, .4); k.add(G.rbox(.5, .6, .1, .04, 1), W, .8 - i % 3, 1.8, .72);
      });
      const [sx, sz] = polar(R - 3.6, a); schild(w, B[0], sx, y + (art === 0 ? 5.6 : 4.5) + (art > 1 ? .2 : 0), sz, ry, 7.4, 1.6, B[1]);
      // Gäste vor der Theke
      for (let j = 0; j < 3; j++) if (r() < .75) { const [gx, gz] = polar(R - 5.2 - r() * .8, a + (j - 1) * .022 + (r() - .5) * .008); if (Math.hypot(gx, gz) > RA + 2.4) b.at(gx, y, gz, a + (r() - .5), k => { const h = BUNT[r() * 6 | 0], q = HAUT[r() * 4 | 0]; for (const s of [-1, 1]) { k.add(G.caps(.12, .4, 7), 0x35445c, s * .14, .36, 0); k.add(G.caps(.08, .36, 7), h, s * .36, 1.1, .1, -.5); } k.add(G.caps(.25, .4, 9), h, 0, 1.02, 0); k.add(G.ball(.27, 11, 8), q, 0, 1.62, 0); k.add(G.dome(.29, 11), [0x5a3018, 0xf3c64f, 0x1d1713, 0xb8482a][r() * 4 | 0], 0, 1.65, -.02, -.2); }); }
    });
    // Tore zum Platz und Fahnenmasten in den Lücken
    ring(n, (i, a) => { if (i % 5 !== 4) return; const [x, z] = polar(RA + 9, a); w.block(x, z, 4); b.at(x, -.45, z, a + PI, k => { for (const s of [-1, 1]) { k.add(G.cyl(.45, .55, 8, 16), W, s * 4.6, 4, 0); for (let j = 0; j < 4; j++) k.add(G.cyl(.56, .56, .9, 16), j % 2 ? 0xffcf1f : RED, s * 4.6, 1.2 + j * 1.9, 0); k.add(G.ball(.75, 14, 10), GOLD, s * 4.6, 8.5, 0); } k.add(G.tor(4.6, .3, 10, 36, PI), RED, 0, 7.6, 0); k.as(PAT.glow, () => { for (let j = 0; j <= 14; j++) { const q = j / 14 * PI; k.add(G.ball(.2, 8, 6), BUNT[j % 6], Math.cos(q) * 4.6, 7.6 + Math.sin(q) * 4.6, .32); } }); }); schild(w, ['Kirmes', 'Willkommen', 'Rummel'][(i / 5 | 0) % 3], ...[polar(RA + 8.6, a)].flatMap(([u, v]) => [u, 8.6, v]), a + PI, 8, 2, '#0b57a4'); });
    // Weiter hinten: Riesenrad, Festzelt, Achterbahn, Autoscooter und ein Freifallturm
    const [rx, rz] = polar(RA + 48, .5); w.rad = [rx, rz, .5]; w.block(rx, rz, 24); b.at(rx, -.4, rz, .5 + PI, q => { for (const e of [-1, 1]) for (const f of [-1, 1]) q.add(G.rbox(1.1, 36, 1.1, .2), W, f * 6.9, 16.6, e * 3.6, 0, 0, f * .4); q.add(G.rbox(26, 1.6, 13, .3), RED, 0, .6, 0); for (let i = 0; i < 12; i++) q.add(G.rbox(1.6, 1.1, .2, .06), i % 2 ? GOLD : W, -11.6 + i * 2.1, 1.9, 6.4); });
    const [zx, zz] = polar(RA + 46, 2.15); w.block(zx, zz, 27); b.at(zx, -.5, zz, 2.15 + PI, q => { const s = (x, c) => { q.as(PAT.cloth, () => { q.add(G.box(5, 6.5, 26), c, x, 3.2, 0); q.add(G.prism(28, 7.5, 5), c, x, 10.2, 0); }); }; for (let i = 0; i < 9; i++) s(-20 + i * 5, i % 2 ? 0xfff6e2 : RED); q.add(G.rbox(9, 6, 1, .2), WOOD, 0, 3, 13.4); q.add(G.box(5, 5, 1.2), 0x4a2c1c, 0, 2.6, 13.4); for (const e of [-22, 22]) { q.add(G.cyl(.18, .18, 8, 8), W, e, 17, 0); q.add(G.ball(.4, 10, 8), GOLD, e, 21, 0); } }); { const [x, z] = polar(RA + 32, 2.15); schild(w, 'Festzelt', x, 8.2, z, 2.15 + PI, 16, 4, '#7a3f1c'); }
    const [ax, az] = polar(RA + 62, 4.1); w.bahn = u => { const a = u * PI * 2; return [ax + Math.cos(a) * 42, 13 + 9 * Math.sin(a * 2 + 1) + 3.5 * Math.sin(a * 5), az + Math.sin(a) * 27]; }; w.block(ax, az, 45);
    for (let i = 0; i < 150; i++) { const A = w.bahn(i / 150), B = w.bahn((i + 1) / 150), a = Math.atan2(B[0] - A[0], B[2] - A[2]), l = Math.hypot(B[0] - A[0], B[2] - A[2]), L = Math.hypot(l, B[1] - A[1]) + .1; b.at((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, a, q => { const p = -Math.atan2(B[1] - A[1], l); for (const e of [-1, 1]) q.add(G.cyl(.17, .17, L, 7), 0x2f8fe0, e * .85, 0, 0, PI / 2 + p); q.add(G.box(2, .14, .3), W, 0, -.15, 0, p); if (i % 5 === 0) { q.add(G.cyl(.26, .36, A[1] + 1, 8), W, 0, -(A[1] + 1) / 2, 0); q.add(G.ball(.24, 8, 6), GOLD, 1.2, .1, 0); } }); }
    const [sx, sz] = polar(RA + 34, 5.35); w.block(sx, sz, 14); w.scooter = [sx, sz]; b.at(sx, -.45, sz, 5.35 + PI, q => { q.add(G.rbox(24, .8, 18, .2), 0x59616b, 0, .3, 0); q.add(G.rbox(25, .5, 19, .2), 0x1f6fc0, 0, 6.6, 0); q.add(G.rbox(25.6, 1.6, 19.6, .3), 0xffcf1f, 0, 7.4, 0); for (const x of [-12, 0, 12]) for (const z of [-9, 9]) { q.add(G.cyl(.3, .3, 6.6, 12), W, x, 3.3, z); q.add(G.cyl(.36, .36, 1, 12), RED, x, 2.4, z); } q.as(PAT.glow, () => { for (let i = 0; i < 24; i++) for (const e of [-1, 1]) q.add(G.ball(.2, 7, 5), BUNT[i % 6], -12 + i * 1.04, 6.5, e * 9.9); }); }); { const [x, z] = polar(RA + 23.8, 5.35); schild(w, 'Autoscooter', x, 6.95, z, 5.35 + PI, 14, 2.2, '#b3203a'); }
    const [tx, tz] = polar(RA + 30, 3.2); w.turm = [tx, tz]; w.block(tx, tz, 7); b.at(tx, -.5, tz, 0, q => { q.add(G.cyl(6, 6.4, 1, 32), 0x59616b, 0, .4, 0); q.add(G.cyl(.55, .7, 52, 12), 0xff8a1f, 0, 26, 0); for (let i = 0; i < 26; i++) for (const e of [0, 1]) q.add(G.box(2.6, .22, .22), W, 0, 2 + i * 2, 0, 0, e * PI / 2 + i * .2, .5); q.add(G.cyl(3, 1.2, 1.6, 20), GOLD, 0, 52.6, 0); q.add(G.ball(1.2, 14, 10), RED, 0, 54.6, 0); });
  },
  life(w) {
    // Kettenkarussell: Die Sitze fliegen beim Drehen nach außen
    const dach = new Build(); for (let i = 0; i < 16; i++) dach.add(new THREE.ConeGeometry(12.2, 4.4, 4, 1, true, i * PI / 8, PI / 8), i % 2 ? RED : 0xfff6e2, 0, 4.4, 0); dach.add(G.cyl(12.2, 12.2, 1.7, 48, true), 0x1f6fc0, 0, 1.4, 0); dach.add(G.cyl(12.1, 12.1, .3, 48), CREAM, 0, 1.9, 0); ring(16, (i, a) => { const [x, z] = polar(12.25, a + PI / 16); dach.add(G.rbox(2.6, 1.1, .12, .1, 2), i % 2 ? GOLD : CREAM, x, 1.4, z, 0, a + PI / 16); dach.add(G.ball(.24, 8, 6), i % 2 ? RED : 0x2f8fe0, x * 1.012, 1.4, z * 1.012); }); dach.as(PAT.glow, () => ring(48, (i, a) => { const [x, z] = polar(12.3, a); dach.add(G.ball(.17, 7, 5), i % 2 ? 0xffe9a8 : BUNT[i % 6], x, .5, z); })); dach.add(G.ball(.9, 14, 10), GOLD, 0, 7.1, 0);
    const D = new THREE.Group(); D.add(dach.mesh()); D.position.y = 18.6; D.rotation.z = .05; w.root.add(D); const N = 24, sitz = Array.from({ length: 3 }, (_, v) => { const s = new Build(); for (const e of [-1, 1]) for (const f of [-1, 1]) s.add(G.cyl(.025, .025, 8.2, 5), STEEL, e * .3, -4.1, f * .2); s.add(G.rbox(.8, .12, .7, .05, 1), BUNT[v * 2], 0, -8.2, 0); s.add(G.rbox(.8, .6, .1, .05, 1), BUNT[v * 2], 0, -7.9, -.32); for (const e of [-1, 1]) { s.add(G.caps(.1, .4, 6), 0x35445c, e * .15, -8.2, .42, PI / 2 - .5); s.add(G.caps(.07, .5, 6), BUNT[(v + 1) % 6], e * .33, -7.25, 0); } s.add(G.caps(.22, .36, 8), BUNT[(v + 1) % 6], 0, -7.75, 0); s.add(G.ball(.25, 10, 8), HAUT[v], 0, -7.12, 0); s.add(G.dome(.27, 10), [0x5a3018, 0xf3c64f, 0x1d1713][v], 0, -7.1, -.03, -.2); const q = new THREE.InstancedMesh(s.geo(), MAT, N / 3); q.castShadow = true; q.frustumCulled = false; w.root.add(q); return q; }), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    w.tick.push(t => { const v = .5 + .5 * Math.sin(t * .11), dreh = t * .85, aus = .5 + v * .28; D.rotation.y = dreh; for (let i = 0; i < N; i++) { const a = dreh + i / N * PI * 2, [x, z] = polar(11.4, a); o.position.set(x, 19.4 + Math.sin(a - dreh * .4) * .5, z); o.rotation.set(-aus - Math.sin(t * 1.7 + i) * .03, a, 0); o.updateMatrix(); sitz[i % 3].setMatrixAt(i / 3 | 0, o.matrix); } for (const s of sitz) s.instanceMatrix.needsUpdate = true; });
    // Riesenrad
    const k = new Build(), R = 22; for (const e of [-1, 1]) { k.add(G.tor(R, .32, 8, 72), W, 0, 0, e * 2); k.add(G.tor(R * .55, .2, 8, 48), RED, 0, 0, e * 2); ring(12, (i, a) => k.add(G.cyl(.15, .15, R, 6), STEEL, Math.sin(a) * R / 2, Math.cos(a) * R / 2, e * 2, 0, 0, -a)); k.as(PAT.glow, () => ring(48, (i, a) => k.add(G.ball(.3, 7, 5), BUNT[Math.floor(i / 4) % 6], Math.sin(a) * R, Math.cos(a) * R, e * 2.4))); } k.add(G.cyl(1.5, 1.5, 6, 20), GOLD, 0, 0, 0, PI / 2);
    const rad = new THREE.Group(), m = k.mesh(), [rx, rz, ra] = w.rad; rad.position.set(rx, 32, rz); rad.rotation.y = ra + PI; rad.add(m); w.root.add(rad); const gond = Array.from({ length: 12 }, (_, i) => { const c = new Build(), f = BUNT[i % 6]; c.as(PAT.gloss, () => { c.add(G.rbox(2.7, 1.3, 2.7, .4), f, 0, -1.9, 0); c.add(G.cone(2, 1, 16), f, 0, .2, 0); }); for (const x of [-1, 1]) for (const z of [-1, 1]) c.add(G.cyl(.07, .07, 1.7, 6), W, x, -.6, z); for (const x of [-.5, .5]) c.add(G.ball(.3, 8, 6), HAUT[(i + (x > 0)) % 4], x, -.85, 0); const g = c.mesh(); rad.add(g); return g; });
    w.tick.push(t => { m.rotation.z = -t * .17; gond.forEach((c, i) => { const a = i * PI / 6 + t * .17; c.position.set(Math.sin(a) * R, Math.cos(a) * R, 0); c.rotation.z = Math.sin(t * 1.3 + i) * .06; }); });
    // Achterbahnwagen, Freifallturm und Autoscooter
    for (let c = 0; c < 5; c++) w.mover(q => { q.as(PAT.gloss, () => q.add(G.rbox(1.9, 1, 2.9, .35), c ? RED : GOLD, 0, .75, 0)); for (const x of [-.4, .4]) { q.add(G.ball(.3, 10, 8), HAUT[(c + (x > 0)) % 4], x, 1.7, 0); q.add(G.caps(.09, .5, 6), BUNT[(c + 1) % 6], x, 1.95, .3, .5); } }, (g, t) => { const f = u => w.bahn(mod(u, 1)), h = w.bahn(mod(t * .045 - c * .0135, 1))[1], u = t * .045 - c * .0135 + (h > 18 ? 0 : 0), A = f(u), B = f(u + .004); g.position.set(...A); g.lookAt(...B); });
    w.mover(q => { q.add(G.tor(2.6, .55, 10, 28), GOLD, 0, 0, 0, PI / 2); ring(12, (i, a) => { const [x, z] = polar(3.1, a); q.add(G.rbox(.8, 1.2, .5, .15, 1), BUNT[i % 6], x, .2, z, 0, a); q.add(G.ball(.27, 8, 6), HAUT[i % 4], x * 1.06, 1.05, z * 1.06); for (const e of [-1, 1]) q.add(G.caps(.07, .4, 6), BUNT[(i + 2) % 6], x * 1.05 + Math.cos(a) * e * .3, 1.3, z * 1.05 - Math.sin(a) * e * .3); }); }, (g, t) => { const u = mod(t, 14), h = u < 8 ? u / 8 : u < 9.6 ? 1 : u < 11.2 ? 1 - ((u - 9.6) / 1.6) ** 2 * .93 : .07 * (1 - clamp((u - 11.2) / 1.5, 0, 1)); g.position.set(w.turm[0], 2.6 + h * 45, w.turm[1]); g.rotation.y = t * .25; });
    for (let c = 0; c < 6; c++) w.mover(q => { q.add(G.rbox(1.6, .5, 2.4, .22), DARK, 0, .4, 0); q.as(PAT.gloss, () => q.add(G.rbox(1.35, .7, 2.1, .3), BUNT[c], 0, .8, 0)); q.add(G.cyl(.05, .05, 5, 6), STEEL, 0, 3.4, -.9); q.add(G.caps(.22, .3, 8), BUNT[(c + 3) % 6], 0, 1.3, -.2); q.add(G.ball(.26, 9, 7), HAUT[c % 4], 0, 1.85, -.2); }, (g, t) => { const f = t => [Math.sin(t * .7 + c * 1.9) * 9.5 + Math.sin(t * 1.9 + c) * 1.2, Math.cos(t * .9 + c * 2.7) * 6 + Math.sin(t * 1.6 + c * 3) * 1.2], [x, z] = f(t), [x2, z2] = f(t + .08), a = 5.35 + PI; g.position.set(w.scooter[0] + Math.cos(a) * x + Math.sin(a) * z, .35, w.scooter[1] - Math.sin(a) * x + Math.cos(a) * z); g.rotation.y = a + Math.atan2(x2 - x, z2 - z); });
    // Luftballons steigen auf
    const bal = new Build(); bal.as(PAT.gloss, () => bal.add(G.ball(.55, 12, 10), W, 0, 0, 0, 0, 0, 0, 1, 1.2, 1)); bal.add(G.cone(.1, .16, 6), W, 0, -.7, 0); bal.add(G.cyl(.012, .012, 1.8, 4), W, 0, -1.6, 0); const nb = 26, B = new THREE.InstancedMesh(bal.geo(), MAT, nb), col = new THREE.Color(); B.frustumCulled = false; w.root.add(B); for (let i = 0; i < nb; i++) B.setColorAt(i, col.set(BUNT[i % 6])); const p = new THREE.Object3D(), RA = w.T.innen + 66;
    w.tick.push(t => { for (let i = 0; i < nb; i++) { const u = mod(t * .03 + i * .618, 1), [x, z] = polar(RA + 4 + (i % 7) * 5, i * 2.4); p.position.set(x + Math.sin(t * .5 + i) * 2.5 + u * 14, 2 + u * 70, z + Math.cos(t * .4 + i * 2) * 2); p.rotation.z = Math.sin(t + i) * .12; p.scale.setScalar(Math.min(1, u * 14)); p.updateMatrix(); B.setMatrixAt(i, p.matrix); } B.instanceMatrix.needsUpdate = true; });
  },
} };
