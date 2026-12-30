// Kulissen des Baden-Württemberg-Cups: Heidelberger Schloss, Schwarzwald mit Titisee und Stuttgarter Fernsehturm.
// Aufbau wie in bayern.js und nrw.js, gemeinsame Bausteine kommen von dort.
import { stuttgartTurm } from './turm.js';
import * as THREE from 'three';
import { G, Build, MAT, PAT } from './gfx.js';
import { sample, place, mod, PENDEL } from './track.js';
import { hang } from './hessen.js';
import { haus, meter, neben, sanft, huegel, fern, ballons, feuerwerk, zuschauer, reihe, turm, almhaus } from './bayern.js';
import { weinstock, laternen } from './nrw.js';

const PI = Math.PI, W = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, STEEL = 0x9fb0c2, RED = 0xd93a32, BLAU = 0x2f6fd0, HOLZ = 0x8a5630, HOLZ2 = 0xc78a4e, HOLZ3 = 0x5f3720, STEIN = 0xe6dbc6, STEIN2 = 0xcdbfa2, GLAS = 0x35506b, LICHT = 0xffd98a;
const SAND = 0xb8604a, SAND2 = 0x9c4c3a, SAND3 = 0xcf7c62, SCHIEFER = 0x4a5568, LAUB = 0x4f8a3e;
const ring = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * PI * 2); };
const HD = [['Mandelbrenner Ede', '#8c3b1f'], ['Bücher am Neckar', '#1f5f46'], ['Café Philosoph', '#2b5fa8'], ['Studentenkuss', '#b3306a'], ['Metzger Karle', '#a82a20'], ['Blumen Liesel', '#4b7a2a'], ['Antiquariat', '#3c3152'], ['Eis Romantik', '#1f7fa8']];
const SG = [['Maultaschen Frieda', '#8c3b1f'], ['Brezel Bäck', '#1f5f46'], ['Café am Schloss', '#2b5fa8'], ['Spätzle Karle', '#b3306a'], ['Linsen und mehr', '#a82a20'], ['Besenwirtschaft', '#4b7a2a'], ['Zahnradle', '#3c3152'], ['Eis Königstraße', '#1f7fa8']];
export const zeile = (w, L, s0, s1, e, off, br = 9, st = 3) => reihe(w, s0, s1, e, off, (w, x, z, a, o) => haus(w, x, z, a, { ...o, st: st + (w.rnd() * 2 | 0), laeden: L }), br);
// Dichter Wald auf einer fernen Kuppe: Laubkronen und Tannen gemischt, dazwischen Wiesen, Höfe und ab und zu eine Kapelle oder Burg
export function fernwald(al, r, X, Z, R, h, i, zahl, farbe, dunst) {
  const punkt = (u, v) => [X + Math.sin(u) * Math.sin(v) * R, -12 + Math.cos(v) * h, Z + Math.cos(u) * Math.sin(v) * R], wiese = r() * PI * 2; al.kind = PAT.leaf;
  for (let j = 0; j < zahl; j++) { const u = r() * PI * 2, v = .06 + Math.sqrt(r()) * 1.4, [x, y, z] = punkt(u, v); if (Math.cos(u - wiese) > .75 && v > .5 && v < 1.1) continue; const k = 3.4 + r() * 4.2, t = .8 + r() * .36; if ((j * 7 + i) % 5 < 2) al.add(G.cone(1, 2.6, 6), farbe(0x2f6b38, t, dunst), x, y + k * .9, z, 0, r() * 6, 0, k * .62, k, k * .62); else al.add(G.ball(1, 7, 5), farbe(j % 3, t, dunst), x, y + k * .25, z, 0, r() * 6, 0, k, k * .85, k); } al.kind = 0;
  for (let j = 0; j < 3; j++) { const [x, y, z] = punkt(wiese + (j - 1) * .22, .75 + j * .1), a = r() * 6; al.add(G.box(7, 5, 6), farbe(0xf4ecd8, 1, dunst), x, y + 1.5, z, 0, a); al.add(G.prism(8, 4, 6.8), farbe(0xb84a34, 1, dunst), x, y + 4, z, 0, a); for (const e of [-1, 1]) al.add(G.box(1.1, 1.5, 6.2), farbe(0x3a4a5e, 1, dunst), x + Math.cos(a) * e * 1.8, y + 2.4, z - Math.sin(a) * e * 1.8, 0, a); }
  if (i % 9 === 4) { const y = h - 13; al.add(G.box(16, 8, 9), farbe(0xcfc2a8, 1, dunst), X, y + 3, Z); al.add(G.prism(16.5, 6, 10), farbe(0x5a6472, 1, dunst), X, y + 7, Z); for (const e of [-1, 1]) { al.add(G.cyl(3, 3.2, 17, 12), farbe(0xd8ccb2, 1, dunst), X + e * 10, y + 7, Z); al.add(G.cone(3.8, 7, 12), farbe(0x5a6472, 1, dunst), X + e * 10, y + 19, Z); } }
}
// Bewaldete Kuppen am Horizont
export function kuppen(w, cx, cz, unten, hell, dunst, h0 = 40, h1 = 60) {
  const r = w.rnd, al = new Build(), D = new THREE.Color(dunst), Q = new THREE.Color(), T = w.T, frei = (x, z) => { let m = 1e9; for (let i = 0; i < T.N; i += 12) m = Math.min(m, Math.hypot(T.x[i] - x, T.z[i] - z)); return m; };
  for (let i = 0; i < 66; i++) { const a = i / 66 * PI * 2 + r() * .08, lage = i % 3, d = 540 + lage * 90, R = 80 + r() * 70, h = h0 + r() * h1; let D2 = d; while (frei(cx + Math.sin(a) * D2, cz + Math.cos(a) * D2) < R + 130 + lage * 90) D2 += 15; const X = cx + Math.sin(a) * D2, Z = cz + Math.cos(a) * D2, F = Q.set(i % 2 ? unten : hell).lerp(D, .05 + lage * .11).getHex();
    al.kind = PAT.grass; al.add(G.ball(R, 36, 18), F, X, -12, Z, 0, r() * 3, 0, 1, h / R, 1); al.kind = PAT.leaf || 0; const laub = w.th.laub;
    // Baumkronen auf den Kuppen, dichter nach oben hin
    fernwald(al, r, X, Z, R, h, i, [10, 30, 170, 170][w.q], (f, t, d) => Q.set(f < 3 ? (laub ? laub[f] : [unten, hell, 0x5f9a48][f]) : f).lerp(D, d).multiplyScalar(t).getHex(), .05 + lage * .1); }
  fern(w, al);
}
// Dichter Wald an den Hängen, zusätzlich zu den verstreuten Bäumen
export function wald(w, zahl, weit, tanne, nicht = () => false) {
  const T = w.T, r = w.rnd, A = [], B = []; for (let i = 0; i < zahl * 8 && A.length + B.length < zahl; i++) { const P = neben(w, r() * T.len, r() < .5 ? -1 : 1, 7 + r() ** 1.3 * weit); if (nicht(P.x, P.z) || !w.free(P.x, P.z, 2.2, 4)) continue; const y = w.height(P.x, P.z); if (y < .3) continue; (r() < tanne ? A : B).push([P.x, y - .4, P.z, .8 + r() * .9, r() * 6]); if (A.length % 3 === 0) w.block(P.x, P.z, 1.6); }
  const k = new Build(); k.kind = PAT.wood; k.add(G.cyl(.22, .34, 2, 7), 0x6b4028, 0, 1, 0); k.kind = PAT.leaf || 0; for (let i = 0; i < 6; i++) { const R = 2.6 - i * .4; k.add(G.cone(R * .86, 2.5, 12), [0x2a6b38, 0x317a40][i % 2], 0, 2.4 + i * 1.25, 0, 0, i); for (let j = 0; j < 9 - i; j++) { const a = j * PI * 2 / (9 - i) + i * .4; k.add(G.cone(R * .24, R * .75, 5), [0x24602f, 0x3a8748, 0x317a40][(i + j) % 3], Math.sin(a) * R * .66, 1.75 + i * 1.25, Math.cos(a) * R * .66, 0, a, 0); } } w.scatter(k.geo(), MAT, A, true);
  const LA = w.th.laub ?? [0x4d9436, 0x5fa53c, 0x4d9436, 0x4d9436], l = new Build(); l.kind = PAT.wood; l.add(G.cyl(.26, .4, 3, 7), 0x7a4a2c, 0, 1.5, 0); l.kind = PAT.leaf || 0; [[0, 5, 0, 2.2], [1.3, 4.2, .4, 1.5], [-1.2, 4.3, -.5, 1.6], [.2, 4.2, 1.3, 1.4], [0, 6.4, -.2, 1.4]].forEach(([x, y, z, R], i) => { l.add(G.ball(R * .94, 14, 10), LA[i % 4], x, y, z); for (let j = 0; j < 9; j++) { const u = j * 2.4 + i, v = -.5 + j * .17, c = Math.sqrt(Math.max(0, 1 - v * v)); l.add(G.ball(R * (.3 + (j % 3) * .06), 8, 6), new THREE.Color(LA[(i + j) % 4]).multiplyScalar(.86 + v * .24).getHex(), x + Math.sin(u) * c * R * .82, y + v * R * .82, z + Math.cos(u) * c * R * .82); } }); w.scatter(l.geo(), MAT, B, true);
}
// Weinreben in Zeilen an den Hängen
function reben(w, x0, x1, z0, z1, weit = 34) {
  const L = [], max = [0, 500, 1300, 2200][w.q], r = w.rnd; for (let x = x0; x < x1 && L.length < max; x += 4.2) for (let z = z0; z < z1 && L.length < max; z += 1.9) { const n = w.near(x, z); if (n.e < 2.5 || n.e > weit || !w.free(x, z, .7, 1.2)) continue; const y = w.height(x, z); if (y < .4 || Math.abs(y - n.y) > 9) continue; L.push([x, y - .1, z, .9 + r() * .25, r() * .5]); }
  w.scatter(weinstock(), MAT, L, false);
}
// Ausflugsschiffe kreisen langsam auf dem Wasser. bahn: Mitte x, z, Halbachsen, Tempo, Farbe
export function dampfer(w, bahnen) {
  bahnen.forEach(([x, z, a, b, v, farbe, gr = 1], i) => w.mover(k => { k.add(G.rbox(20 * gr, 2, 5.4 * gr, .7), farbe, 0, .4, 0); k.add(G.cone(2.8 * gr, 5 * gr, 4), farbe, 12 * gr, .4, 0, 0, 0, -PI / 2, .7, 1, 1); k.add(G.rbox(19 * gr, .4, 5.6 * gr, .2), W, 0, 1.5, 0); k.add(G.rbox(13 * gr, 2, 4.2 * gr, .4), W, -1, 2.6, 0); for (let c = -5; c <= 4; c += 1.6) for (const e of [-1, 1]) k.add(G.box(1, .9, .1), GLAS, c * gr, 2.8, e * 2.15 * gr); k.add(G.rbox(14 * gr, .25, 4.8 * gr, .1), [RED, BLAU, GOLD][i % 3], -1, 3.8, 0); k.add(G.cyl(.08, .08, 3, 6), W, -9 * gr, 3, 0); k.add(G.box(.08, .9, 1.5), i % 2 ? RED : GOLD, -9 * gr, 4, .8); },
    (m, t) => { const u = t * v + i * 2.1, dx = -Math.sin(u) * a, dz = Math.cos(u) * b; m.position.set(x + Math.cos(u) * a, w.th.water + .2 + Math.sin(t * 1.3 + i) * .08, z + Math.sin(u) * b); m.rotation.y = Math.atan2(-dz, dx); }));
}

/* ---------- Heidelberger Schloss: Altstadt, Alte Brücke, Neckar, Ruine und Riesenfass ---------- */
const NECKAR = [44, 168];
// Schlossflügel mit leeren Fensterhöhlen. Vorderseite bei +z
function fluegel(q, x, z, br, h, ry, ruine, r) {
  q.at(x, 0, z, ry, f => {
    f.kind = PAT.stone; const n = Math.round(br / 3.4);
    for (let y = 0; y < 4; y++) { const Y = y * h / 4; f.add(G.box(br, h / 4 - 2.5, 1.6), SAND, 0, Y + (h / 4 - 2.5) / 2 + 2.6, 0); f.add(G.box(br + .5, .45, 2.1), SAND3, 0, Y + h / 4 - .1, 0); for (let i = 0; i <= n; i++) f.add(G.box(1.3, h / 4, 1.7), i % 2 ? SAND : SAND2, -br / 2 + i * br / n, Y + h / 8, 0); }
    f.add(G.box(br, 3, 1.8), SAND2, 0, 1, 0);
    f.kind = 0; for (let y = 0; y < 4; y++) for (let i = 0; i < n; i++) { const u = -br / 2 + (i + .5) * br / n, Y = y * h / 4 + 1.4; f.add(G.tor(.85, .16, 4, 9, PI), SAND3, u, Y + 1.25, .85); f.add(G.box(.14, 2.3, .3), SAND3, u, Y, .3); f.add(G.box(1.8, .12, .3), SAND3, u, Y + .3, .3); if (!ruine) { f.kind = PAT.glow; f.add(G.box(br / n - 1.3, 2.4, .1), LICHT, u, Y, -.3); f.kind = 0; } else if ((i + y) % 3 === 0) f.add(G.ball(.7, 7, 5), LAUB, u + .5, Y - .9, .7, 0, 0, 0, 1, .7, .6);
      if (i && y < 3) { f.add(G.caps(.22, .8, 7), STEIN2, u - br / n / 2, Y + .1, 1.15); f.add(G.ball(.2, 7, 6), STEIN2, u - br / n / 2, Y + .9, 1.15); } }
    if (ruine) for (let i = 0; i < n; i++) { const hh = .8 + ((i * 7) % 5) * .9; f.kind = PAT.stone; f.add(G.box(br / n, hh, 1.5), i % 2 ? SAND : SAND3, -br / 2 + (i + .5) * br / n, h + hh / 2, 0, 0, 0, (r() - .5) * .1); f.kind = 0; }
    else { f.kind = PAT.tiles; f.add(G.prism(9, 6, br + .6), SCHIEFER, 0, h, -4, 0, PI / 2); f.kind = 0; f.add(G.box(br, h, 7), SAND, 0, h / 2, -4.4); for (const u of [-br / 4, br / 4]) for (let j = 0; j < 4; j++) f.add(G.box(7 - j * 1.8, 1.8, 1), SAND3, u, h + .9 + j * 1.8, .1); }
  });
}
// Der gesprengte Turm: eine Hälfte steht, die andere liegt davor
function krautturm(q, x, z, R, h, r) {
  q.kind = PAT.stone; for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, weg = i > 13 && i < 19, hh = weg ? 5 + (i % 3) * 2 : h - Math.abs(i - 6) * .5 + (i % 2) * 1.4; q.add(G.box(R * .3, hh, 2.4), i % 2 ? SAND : SAND2, x + Math.sin(a) * R, hh / 2 - 3, z + Math.cos(a) * R, 0, a); if (!weg) for (const y of [.35, .7]) q.add(G.box(R * .32, .5, 2.7), SAND3, x + Math.sin(a) * R, hh * y, z + Math.cos(a) * R, 0, a); }
  for (let i = 0; i < 12; i++) q.add(new THREE.IcosahedronGeometry(1 + r() * 1.6, 0), i % 2 ? SAND : SAND2, x + Math.sin(4.6) * (R + 2 + r() * 5), r(), z + Math.cos(4.6) * (R + r() * 4) + (r() - .5) * 8, r() * 3, r() * 3, 0); q.kind = 0;
}
// Barocker Zwiebelhelm auf rundem Turm
function brueckenturm(q, x) {
  q.kind = PAT.stone; q.add(G.cyl(3, 3.3, 19, 20), 0xf6f0e2, x, 7.5, 0); q.kind = 0; for (const y of [3, 9, 15]) q.add(G.tor(3.15, .22, 6, 24), SAND, x, y, 0, PI / 2); q.add(G.cyl(3.6, 3.1, .9, 20), SAND, x, 17.3, 0);
  q.kind = PAT.tiles; q.add(G.lathe([[3.7, 0], [3.5, 1.1], [2.3, 2], [1.7, 2.9], [2.1, 3.9], [2, 5], [1, 6.2], [.4, 7.4], [0, 9]], 20), 0x4b4f63, x, 17.8, 0); q.kind = 0; q.add(G.ball(.4, 8, 6), GOLD, x, 27, 0); q.add(G.cyl(.06, .06, 1.8, 5), GOLD, x, 28, 0);
  for (const y of [6, 12]) for (const e of [-1, 1]) { q.add(G.box(.8, 1.6, .3), GLAS, x, y, e * 3.05); q.add(G.box(.3, 1.6, .8), GLAS, x + e * 3.05, y, 0); }
}
const heidelberg = {
  sea: true,
  th: { sky: ['#4a9ae8', '#fdeef2'], fog: 0xf4e4e6, sun: 0xfff0d2, sunDir: [-.5, .65, .5], sunI: 1.05, hemiI: 1.15, ground: 0x86cc58, ground2: 0x6ab644, verge: 0xb4d47c, laub: [0xf7b6d0, 0xffd9e8, 0xf08fba, 0x8fd05e], road: '#7a706c', pflaster: true, wall: [0xf2efe6, SAND], hills: 30, water: -2.5, river: true, ufer: [9, 8], grass: true, fir: .3, trees: 2.6, licht: .3, mills: [] },
  height(h, x, z, n) {
    if (n.e < 1.5) return n.y - .55;
    const tal = hang(this.w, x, z, n, .6, 1.6), steil = Math.max(1 - sanft(-300, -190, z), sanft(235, 380, z)), berg = sanft(12, 110, n.e) * (10 + 44 * huegel(x, z)) * steil, fluss = sanft(NECKAR[0] - 10, NECKAR[0] + 4, z) * (1 - sanft(NECKAR[1] - 4, NECKAR[1] + 10, z));
    const g = Math.max(tal, berg + huegel(z, x) * 1.6 * sanft(4, 20, n.e));
    return g + (-7 - g) * fluss * sanft(3, 14, n.e);
  },
  kahl: (x, z) => z > NECKAR[0] - 6 && z < NECKAR[1] + 6,
  build(w) {
    const b = w.b, r = w.rnd, T = w.T, at = w.at_ = meter(w);
    // Altstadt und Villen am anderen Ufer
    for (const e of [-1, 1]) { zeile(w, HD, .05, .85, e, 2, 8); zeile(w, HD, 4.05, 4.95, e, 3, 11, 2); for (const [a, b, br] of [[7.2, 8.9, 7], [10.1, 10.95, 7], [12.05, 12.95, 6], [14.05, 14.95, 7], [16.05, 16.9, 7], [18.1, 18.9, 8], [22.35, 22.95, 8]]) zeile(w, HD, a, b, e, 1, br, 2); }
    // Dichte Altstadt zwischen den Gassen
    for (let z = -28; z > -150; z -= 14) for (let x = -30; x < 232; x += 9.6) if (w.free(x, z, 5.4, .8) && w.near(x, z).e > 3 && Math.abs(w.height(x, z) - w.height(x, z + 5)) < 3) haus(w, x, z, z % 28 ? PI : 0, { br: 8.2, tf: 8, st: 2 + (r() * 2 | 0), laeden: HD });
    // Alte Brücke: Tor mit Zwillingstürmen, Bögen, Brüstung und der Affe mit dem Spiegel
    { const s = at(2.02), p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder; b.at(p.x, p.y, p.z, p.yaw, q => { for (const e of [-1, 1]) brueckenturm(q, e * (W2 + 3.6)); q.kind = PAT.stone; q.add(G.box(2 * W2 + 2, 4.2, 3.4), 0xf6f0e2, 0, 11.6, 0); q.kind = 0; q.add(G.box(2 * W2 + 2.4, .5, 4), SAND, 0, 13.8, 0); q.add(G.box(2 * W2 + 2.4, .5, 4), SAND, 0, 9.4, 0); for (let i = -3; i <= 3; i++) q.add(G.box(1.2, 1.8, 3.6), i % 2 ? GLAS : W, i * 3, 11.6, 0); for (const d of [-1, 1]) for (let i = -7; i <= 7; i++) q.add(G.cone(.16, 1.5, 4), 0x565d6b, i * 1.7, 8.5, d * 1.2, PI); }); }
    for (let s = at(2.12); s < at(2.9); s += 17) { const p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + .9; b.at(p.x, p.y, p.z, p.yaw, q => { q.kind = PAT.stone; for (const e of [-1, 1]) { q.add(G.tor(7, .9, 6, 18, PI), SAND, e * W2, -8.4, 0, 0, PI / 2, 0, 1, .95, 1); q.add(G.box(1.4, 3.2, 3.2), SAND2, e * W2, -2.8, 8.4); q.add(G.box(1.1, 1.6, 1.6), SAND3, e * W2, .7, 8.4); } q.kind = 0; for (const e of [-1, 1]) q.add(G.ball(.5, 10, 8), SAND3, e * W2, 1.9, 8.4); }); }
    { const P = neben(w, at(2.1), -1, 3); b.at(P.x, Math.max(w.height(P.x, P.z), P.y - 1), P.z, P.a, q => { const BR = 0x9a6a3a; q.add(G.rbox(1.8, 1.4, 1.8, .15), SAND, 0, .6, 0); q.kind = PAT.gloss; q.add(G.ball(.75, 14, 11), BR, 0, 2, 0, 0, 0, 0, 1, 1.15, .9); q.add(G.ball(.55, 14, 11), BR, 0, 3.1, .15); q.add(G.ball(.36, 10, 8), 0xc08a50, 0, 3, .5); for (const e of [-1, 1]) { q.add(G.ball(.2, 8, 6), BR, e * .55, 3.2, .1); q.add(G.ball(.06, 6, 5), DARK, e * .18, 3.25, .62); q.add(G.caps(.14, .8, 7), BR, e * .8, 2.2, .35, -.9, 0, e * .3); } q.add(G.cyl(.5, .5, .08, 18), 0xdfeaf4, .95, 2.7, .95, PI / 2); q.kind = 0; }); }
    // Schloss: Ruinenflügel und Türme zu beiden Seiten des Hofes
    { const s0 = at(20.03), s1 = at(20.56), stein = s0; let i = 0; for (let s = s0; s < s1 - 10; s += 26, i++) for (const e of [-1, 1]) { const P = neben(w, s + 13, e, 4.6); if (e > 0 && w.near(P.x, P.z).e < 3) continue; w.block(P.x, P.z, 13); b.at(P.x, P.y - .8, P.z, P.a, q => fluegel(q, 0, 0, 24, e < 0 ? [17, 20, 15][i % 3] : [14, 18][i % 2], 0, e < 0 ? i % 3 !== 1 : 1, r)); }
      for (const [u, e, off, R, h, art] of [[20.94, 1, 8, 5.4, 25, 1], [20.57, -1, 10, 4.4, 34, 0], [20.3, 1, 21, 4, 38, 0], [20.9, -1, 8, 4, 19, 1]]) { const P = neben(w, at(u), e, off); w.block(P.x, P.z, R + 3); b.at(P.x, w.height(P.x, P.z), P.z, P.a, q => art ? krautturm(q, 0, 0, R, h, r) : (q.kind = PAT.stone, q.add(G.cyl(R, R * 1.05, h, 8), SAND, 0, h / 2 - 3, 0), q.kind = 0, [.3, .6, .97].forEach(y => q.add(G.cyl(R * 1.1, R * 1.1, .6, 8), SAND3, 0, h * y - 3, 0)), ring(8, (j, a) => { for (const y of [.42, .78]) q.add(G.box(1.1, 2.6, .3), GLAS, Math.sin(a + PI / 8) * R * .94, h * y - 3, Math.cos(a + PI / 8) * R * .94, 0, a + PI / 8); }), q.kind = PAT.tiles, q.add(G.lathe([[R * 1.15, 0], [R, 2], [R * .5, 3.4], [R * .55, 5], [R * .3, 7], [0, 11]], 8), SCHIEFER, 0, h - 2.6, 0), q.kind = 0, q.add(G.ball(.5, 8, 6), GOLD, 0, h + 8.6, 0))); }
      const p = place(T, at(20.3), 0); feuerwerk(w, p.x, p.y + 52, p.z, 90); }
    // Elisabethentor vor dem Schlosshof
    { const s = at(20.01), p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + .8; b.at(p.x, p.y, p.z, p.yaw, q => { for (const d of [-1, 1]) for (const e of [-1, 1]) { q.kind = PAT.stone; q.add(G.cyl(.8, .95, 9, 14), SAND3, e * W2, 4, d * 1.1); q.kind = 0; for (let j = 0; j < 5; j++) q.add(G.tor(.92, .18, 5, 14), LAUB, e * W2, 1 + j * 1.7, d * 1.1, PI / 2 + (j % 2 ? .3 : -.3)); } q.kind = PAT.stone; q.add(G.box(2 * W2 + 3.4, 1.6, 3.6), SAND, 0, 9.2, 0); q.add(G.prism(2 * W2 + 3, 3.4, 3), SAND3, 0, 10, 0); q.kind = 0; q.add(G.ball(.8, 10, 8), GOLD, 0, 13.6, 0); }); w.tafel('HEIDELBERGER SCHLOSS', p.x + Math.sin(p.yaw + PI) * 1.9, p.y + 9.2, p.z + Math.cos(p.yaw + PI) * 1.9, p.yaw + PI, 2 * W2 - 4, 1.2, '#7a2f22'); }
    // Das Riesenfass: Dauben, Eisenreifen und Deckel mit Zapfhahn um die Durchfahrt
    { const z = T.tunnels[0], m = z.s + z.len / 2, p = place(T, m, 0), RX = sample(T, m).hw + T.shoulder + 3.4, RY = 13.6, L = z.len + 1; for (let s = z.s; s <= z.s + z.len; s += 8) for (const e of [-1, 1]) { const q = place(T, s, e * RX); w.block(q.x, q.z, 5); }
      b.at(p.x, p.y, p.z, p.yaw, q => { const n = 44; q.kind = PAT.wood; for (let i = 0; i < n; i++) { const a = -.35 + i / (n - 1) * (PI + .7), bg = 1.06, X = Math.cos(a), Y = Math.sin(a), ry = Math.atan2(Y / RY, X / RX); for (const d of [-1, 0, 1]) q.add(G.box(.7, 2 * PI * RX / 2 / n * 1.35, L / 3 + .1), [HOLZ, HOLZ2, 0x9c6433][i % 3], X * RX * (d ? 1 : bg), .6 + Y * RY * (d ? 1 : bg), d * L / 3, 0, 0, ry); }
        q.kind = PAT.metal; for (const d of [-.47, -.3, -.15, .15, .3, .47]) { const g = Math.abs(d) < .2 ? 1.09 : 1.035; q.add(G.tor(1, .02, 6, 48, PI + .6), 0x565d6b, 0, .6, d * L, 0, 0, -.3, RX * g, RY * g, 40); } q.kind = 0;
        for (const d of [-1, 1]) { q.kind = PAT.wood; q.add(G.tor(1, .06, 6, 48, PI + .5), HOLZ3, 0, .6, d * L * .505, 0, 0, -.25, RX * .97, RY * .95, 14); q.kind = 0; q.kind = PAT.gloss; q.add(G.ball(1.5, 14, 10), 0x7a2f7f, 0, 12.4, d * (L / 2 + .9)); for (let i = 0; i < 9; i++) q.add(G.ball(.55, 9, 7), i % 2 ? 0x8d3f92 : 0x6a2f8f, Math.sin(i * 2.4) * 1.3, 12.2 + Math.cos(i * 2.4) * 1.1, d * (L / 2 + 1.7)); q.kind = 0; for (const e of [-1, 1]) q.add(G.cone(1.1, 2.4, 5), LAUB, e * 2.1, 13.4, d * (L / 2 + .8), 0, 0, -e * 1.2, 1, 1, .3); } });
      for (const [s, d] of [[z.s, -1], [z.s + z.len, 1]]) { const f = place(T, s, 0); w.tafel('DAS RIESENFASS', f.x + Math.sin(f.yaw) * d * 2.2, f.y + 10.2, f.z + Math.cos(f.yaw) * d * 2.2, f.yaw + (d > 0 ? 0 : PI), 13, 1.5, '#5f3720'); } }
    // Heiligenberg mit Turm und Philosophenweg gegenüber
    { const x = 60, z = 345; w.block(x, z, 8); b.at(x, w.height(x, z) - 1, z, 0, q => { q.kind = PAT.stone; q.add(G.cyl(3, 3.4, 17, 8), SAND, 0, 8, 0); q.kind = 0; for (let i = 0; i < 8; i++) q.add(G.box(1.2, 1.4, 1), SAND3, Math.sin(i * PI / 4) * 3, 17, Math.cos(i * PI / 4) * 3, 0, i * PI / 4); }); }
    wald(w, [60, 160, 300, 420][w.q], 80, .25, (x, z) => z > -150 && z < 235);
    kuppen(w, 90, 10, 0x4f8a3e, 0x66a04a, 0xe0d6c6);
  },
  life(w) {
    laternen(w, 22); zuschauer(w, [0, 100, 240, 360][w.q]);
    reben(w, -150, -66, -170, 0, 60);
    dampfer(w, [[30, 105, 74, 18, .045, 0xf4f4f4], [-170, 100, 90, 24, -.05, 0x1f4f8a, .8], [185, 100, 22, 34, .06, RED, .5]]);
    ballons(w, [[-180, -220], [280, -60], [-20, 330]], 95);
  },
};

/* ---------- Schwarzwald: Titisee, Höfe, Riesenuhr mit Räderwerk, Viadukt und Wasserfall ---------- */
const TITI = [45, 135];
const seeWeite = (x, z) => Math.hypot((x - TITI[0]) / 155, (z - TITI[1]) / 98);
function zahnrad(q, R, farbe, dick = .6, n = Math.round(R * 4)) {
  q.kind = PAT.metal; q.add(G.tor(R * .82, R * .13, 6, 36), farbe, 0, 0, 0, 0, 0, 0, 1, 1, dick / (R * .26)); q.add(G.cyl(R * .24, R * .24, dick * 1.4, 18), farbe, 0, 0, 0, PI / 2); for (let i = 0; i < 5; i++) q.add(G.box(R * .16, R * .72, dick * .8), farbe, Math.sin(i * PI * .4) * R * .45, Math.cos(i * PI * .4) * R * .45, 0, 0, 0, -i * PI * .4);
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2; q.add(G.box(PI * R / n, R * .2, dick), farbe, Math.sin(a) * R, Math.cos(a) * R, 0, 0, 0, -a); } q.kind = 0; q.add(G.cyl(R * .1, R * .1, dick * 1.9, 10), DARK, 0, 0, 0, PI / 2);
}
// Schwarzwaldhof: tief gezogenes Walmdach, Laubengänge voller Geranien, Holzstapel
function hof(w, x, z, a, y0) {
  const r = w.rnd; w.block(x, z, 11); w.b.at(x, Math.max(y0 ?? -99, w.height(x, z) - .8), z, a, q => {
    q.kind = PAT.stone; q.add(G.box(16.6, 12, 11.6), 0x9a9088, 0, -5.8, 0); q.add(G.box(16, 3.6, 11), 0xfff6e2, 0, 1.5, 0); q.kind = PAT.wood; q.add(G.box(16, 5.8, 11), 0x7a4a2c, 0, 6.1, 0); q.kind = 0;
    for (const f of [0, 1]) { q.add(G.box(17, .3, 13.6), HOLZ3, 0, 4 + f * 2.9, 0); for (const e of [-1, 1]) { q.add(G.box(17, .16, .2), HOLZ, 0, 5.1 + f * 2.9, e * 6.7); for (let i = 0; i <= 24; i++) q.add(G.box(.12, 1, .1), HOLZ, -8.4 + i * .7, 4.6 + f * 2.9, e * 6.7); for (let i = 0; i < 28; i++) q.add(G.ball(.24, 6, 5), i % 3 ? [0xff4f6d, RED][i % 2] : 0x3aa14d, -8.1 + i * .6, 5.15 + f * 2.9 + (i % 2) * .1, e * 6.85); }
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { q.add(G.box(1.5, 1.6, .2), W, -6.8 + i * 2.7, 5.4 + f * 2.8, e * 5.5); const an = r() < .35; if (an) q.kind = PAT.glow; q.add(G.box(1.1, 1.2, .3), an ? LICHT : GLAS, -6.8 + i * 2.7, 5.4 + f * 2.8, e * 5.5); q.kind = 0; q.add(G.box(.09, 1.2, .36), W, -6.8 + i * 2.7, 5.4 + f * 2.8, e * 5.5); } }
    q.add(G.box(1.7, 2.7, .3), HOLZ3, 0, 1.4, 5.5); for (const u of [-5.4, -2.7, 2.7, 5.4]) { q.add(G.box(1.3, 1.4, .2), W, u, 2, 5.5); q.add(G.box(1, 1.1, .3), GLAS, u, 2, 5.5); }
    q.kind = PAT.tiles; const dach = [0x5a3a2c, 0x6b4632, 0x4a3a34][r() * 3 | 0], sl = Math.hypot(8.4, 8.8), nei = Math.atan2(8.8, 8.4); for (const e of [-1, 1]) { q.add(G.box(20.5, .5, sl), dach, 0, 12.1, e * 4.1, e * nei); q.add(G.box(.5, 5.6, 7.4), dach, e * 9.1, 13.2, 0, 0, 0, e * .75); } q.kind = PAT.wood; q.add(G.prism(16, 8.6, 15.6), 0x6b4028, 0, 8, 0, 0, PI / 2); q.kind = 0;
    q.add(G.box(1.2, 3, 1.2), 0xc7b797, 4, 16.6, 1.5); for (let j = 0; j < 4; j++) for (let k = 0; k < 7; k++) q.add(G.cyl(.24, .24, 1.2, 7), k % 2 ? HOLZ2 : HOLZ, 8.7, .6 + j * .46, -3 + k * .5, 0, 0, PI / 2);
  });
}
function holzstapel(w, s, e) { const P = neben(w, s, e, 3.4); if (!w.free(P.x, P.z, 3, .6)) return; w.block(P.x, P.z, 3); w.b.at(P.x, w.height(P.x, P.z) - .1, P.z, P.a, q => { for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) { q.kind = PAT.wood; q.add(G.cyl(.62, .62, 7, 12), j % 2 ? 0x6b4028 : 0x7a4a2c, 0, .6 + j * 1.05, (i - (4 - j) / 2) * 1.25, 0, 0, PI / 2); q.kind = 0; for (const d of [-1, 1]) q.add(G.cyl(.5, .5, .06, 12), 0xe2b878, d * 3.52, .6 + j * 1.05, (i - (4 - j) / 2) * 1.25, 0, 0, PI / 2); } }); }
// Rahmen, an dem ein Riesenpendel über der Straße hängt
function pendelbock(w, s, haus_) {
  const T = w.T, p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + 1.2, H = PENDEL.hoch;
  w.b.at(p.x, p.y, p.z, p.yaw, q => {
    if (haus_) { for (const d of [-1, 1]) q.add(G.rbox(2 * W2 - 1, .7, .5, .1), HOLZ3, 0, H, d * .9); return; }
    q.kind = PAT.wood; for (const e of [-1, 1]) { q.add(G.rbox(1.2, H + 3, 1.2, .15), HOLZ3, e * W2, H / 2, 0); q.add(G.rbox(.7, 6, .7, .1), HOLZ, e * (W2 - 2), H - 1.8, 0, 0, 0, -e * .8); } for (const d of [-1, 1]) q.add(G.rbox(2 * W2 + 2, 1, .6, .12), HOLZ3, 0, H + .5, d * .9);
    q.add(G.box(9, 6, 2.4), 0x7a4a2c, 0, H + 4, 0); q.kind = PAT.tiles; q.add(G.prism(12.4, 5, 4), 0x5a3a2c, 0, H + 6.6, 0); q.kind = 0;
    for (const d of [-1, 1]) { q.add(G.cyl(2.3, 2.3, .3, 28), 0xfff6e2, 0, H + 4, d * 1.3, PI / 2); q.add(G.tor(2.3, .2, 6, 28), HOLZ2, 0, H + 4, d * 1.4); ring(12, (i, a) => q.add(G.box(.14, .5, .1), DARK, Math.sin(a) * 1.8, H + 4 + Math.cos(a) * 1.8, d * 1.5, 0, 0, -a)); q.add(G.box(.2, 1.7, .1), DARK, .3, H + 4.6, d * 1.55, 0, 0, -.4); q.add(G.box(.2, 1.2, .1), DARK, -.5, H + 4.2, d * 1.55, 0, 0, 1.2); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) q.add(G.cone(.7, 1.7, 5), i % 2 ? 0x3f7d35 : LAUB, e * (4.6 + (i % 2) * .5), H + 1.6 + i * 1.2, d * 1.1, 0, 0, -e * 1.1, 1, 1, .3); }
  });
}
const schwarzwald = {
  sea: true,
  th: { sky: ['#2a80d8', '#dcf2ea'], fog: 0xcfe6de, sun: 0xfff0cc, sunDir: [.4, .7, .5], sunI: 1.05, hemiI: 1.1, ground: 0x5cae46, ground2: 0x479a3a, verge: 0x86c25a, road: '#625f64', wall: [0xf6f2e6, 0x7a4a2c], hills: 40, water: -2.5, river: true, ufer: [9, 8], grass: true, fir: .95, trees: 3, licht: .25, mills: [] },
  height(h, x, z, n) {
    if (n.e < 1.5) return n.y - .55;
    const tal = hang(this.w, x, z, n, .55, 1.6), berg = sanft(14, 120, n.e) * (10 + 46 * huegel(x, z)), see = 1 - sanft(.86, 1.04, seeWeite(x, z)), rand = sanft(1, 1.7, seeWeite(x, z));
    const g = Math.max(tal, berg * rand + huegel(z, x) * 1.8 * sanft(4, 20, n.e));
    return g + (-7 - g) * see * sanft(3, 14, n.e);
  },
  kahl: (x, z) => seeWeite(x, z) < 1.05,
  build(w) {
    const b = w.b, r = w.rnd, T = w.T, at = w.at_ = meter(w), hoefe = (s0, s1, e, off) => { for (let s = at(s0) + 10; s < at(s1); s += 25 + r() * 8) { const P = neben(w, s, e, off + 7); if (w.free(P.x, P.z, 9, .8) && w.near(P.x, P.z).e > 9 && Math.abs(P.y - w.height(P.x, P.z)) < 8) hof(w, P.x, P.z, P.a, P.y - .9); } }, alm = (w_, x, z, a, o) => almhaus(w_, x, z, a, o);
    // Kurort am See: Holzhäuser am Start, Höfe an den Hängen
    reihe(w, .03, .5, -1, 3.2, alm, 12); reihe(w, .72, .97, -1, 3.2, alm, 12); reihe(w, 23.05, 23.95, -1, 3.2, alm, 12); reihe(w, 23.05, 23.95, 1, 3.2, alm, 12);
    hoefe(8.05, 8.95, 1, 5); hoefe(10.1, 10.9, 1, 5); hoefe(15.1, 15.9, 1, 6); hoefe(17.1, 17.9, 1, 6); hoefe(19.1, 19.9, -1, 6); hoefe(13.0, 13.1, -1, 6);
    for (const [u, e] of [[6.6, 1], [7.5, 1], [8.5, -1], [10.4, -1], [12.4, 1], [14.5, 1], [15.5, -1], [17.5, -1], [18.5, -1], [19.5, 1]]) holzstapel(w, at(u), e);
    // Riesige Kirschtorte am Ufer
    { const P = neben(w, at(.62), -1, 11); if (w.free(P.x, P.z, 7, 1)) { w.block(P.x, P.z, 8); b.at(P.x, Math.max(w.height(P.x, P.z), -.4) - .2, P.z, 0, q => { q.add(G.cyl(7, 7, .5, 32), 0xe9edf2, 0, .3, 0); for (let i = 0; i < 3; i++) { q.add(G.cyl(5.6, 5.6, 1.1, 30), HOLZ3, 0, 1.1 + i * 1.9, 0); q.add(G.cyl(5.7, 5.7, .8, 30), i % 2 ? 0xfff6f0 : 0xf7dde0, 0, 2.05 + i * 1.9, 0); } q.add(G.cyl(5.6, 5.7, .6, 30), W, 0, 6.7, 0); ring(8, (i, a) => { q.add(G.lathe([[1, 0], [1.05, .4], [.6, .9], [.3, 1.3], [0, 1.5]], 12), W, Math.sin(a) * 4.3, 6.9, Math.cos(a) * 4.3); q.add(G.ball(.62, 12, 9), 0xc4122f, Math.sin(a) * 4.3, 8.6, Math.cos(a) * 4.3); q.add(G.caps(.05, .9, 5), 0x3f7d35, Math.sin(a) * 4.3 + .15, 9.4, Math.cos(a) * 4.3, 0, 0, -.35); }); for (let i = 0; i < 30; i++) q.add(G.box(.5, .1, .16), 0x4a2a18, (r() - .5) * 5, 7.05, (r() - .5) * 5, 0, r() * 6); }); } }
    // Die Riesenuhr: ein ganzes Haus als Kuckucksuhr, die Straße führt durch das Räderwerk
    { const z = T.tunnels[0], m = z.s + z.len / 2, W2 = sample(T, m).hw + T.shoulder, H = z.h; for (let s = z.s; s <= z.s + z.len; s += 9) for (const e of [-1, 1]) { const q = place(T, s, e * (W2 + 5)); w.block(q.x, q.z, 7); }
      { const p = place(T, m, 0); b.at(p.x, p.y, p.z, p.yaw, q => { q.kind = PAT.tiles; const br = W2 + 8, hd = 17, sl = Math.hypot(br, hd), nei = Math.atan2(hd, br); for (const e of [-1, 1]) q.add(G.box(sl + 1, .9, z.len + 7), 0x5a3a2c, e * br / 2, H + 1.6 + hd / 2, 0, 0, 0, -e * nei); q.kind = PAT.wood; for (const e of [-1, 1]) q.add(G.box(2.4, H + 3, z.len - 1), 0x6b4028, e * (W2 + 3.4), H / 2, 0); q.kind = 0; }); }
      for (const [s, d] of [[z.s, -1], [z.s + z.len, 1]]) { const p = place(T, s, 0), V = d * 1.6; b.at(p.x, p.y, p.z, p.yaw, q => {
          q.kind = PAT.wood; q.add(G.prism(2 * W2 + 15, 17, 1.6), 0x7a4a2c, 0, H + 1.4, d * .4); for (const e of [-1, 1]) q.add(G.box(5, H + 2.4, 2), 0x7a4a2c, e * (W2 + 3), H / 2, d * .4); q.kind = 0;
          // Zifferblatt mit Zahlenstrichen
          q.add(G.cyl(5, 5, .5, 40), HOLZ3, 0, H + 7, V, PI / 2); q.add(G.tor(4.9, .4, 8, 40), HOLZ2, 0, H + 7, V + d * .3); q.add(G.cyl(4, 4, .3, 36), 0xfff6e2, 0, H + 7, V + d * .3, PI / 2); ring(12, (i, a) => q.add(G.box(i % 3 ? .22 : .4, i % 3 ? .7 : 1.1, .14), DARK, Math.sin(a) * 3.3, H + 7 + Math.cos(a) * 3.3, V + d * .5, 0, 0, -a));
          // Kuckuckstür, geschnitztes Laub und Tannenzapfen als Gewichte
          q.add(G.box(3.4, 3.4, .5), HOLZ3, 0, H + 14, V - d * .6); q.kind = PAT.glow; q.add(G.box(2.4, 2.6, .2), LICHT, 0, H + 14, V - d * .3); q.kind = 0; for (const e of [-1, 1]) q.add(G.box(1.2, 2.6, .16), HOLZ2, e * 1.9, H + 14, V + d * .2, 0, e * d * 1.1);
          for (const e of [-1, 1]) { for (let i = 0; i < 11; i++) { const u = i / 10, X = e * (W2 + 7) * (1 - u), Y = H + 2 + 17 * u; q.add(G.cone(1.1, 2.8, 5), i % 2 ? 0x3f7d35 : LAUB, X, Y, V, 0, 0, e * (i % 2 ? .4 : 1.4), 1, 1, .35); if (i % 3 === 0) q.add(G.ball(.5, 9, 7), RED, X * .97, Y - .7, V + d * .4); }
            const X = e * (W2 + 2.6); q.add(G.cyl(.09, .09, 9, 5), GOLD, X, H - 2.6, V + d * .8); q.add(G.lathe([[0, 0], [.7, .8], [1.05, 1.9], [.9, 3.1], [.35, 3.9], [0, 4.2]], 12), 0x6b4028, X, H - 11, V + d * .8); for (let j = 0; j < 4; j++) ring(7, (i, a) => q.add(G.cone(.24, .5, 4), HOLZ, X + Math.sin(a + j * .4) * (.95 - Math.abs(j - 1.4) * .16), H - 10 + j * .8, V + d * .8 + Math.cos(a + j * .4) * (.95 - Math.abs(j - 1.4) * .16), PI)); }
          // Hirschkopf ganz oben
          q.add(G.ball(1.2, 12, 10), HOLZ, 0, H + 20, V, 0, 0, 0, .85, 1.15, 1); q.add(G.ball(.7, 10, 8), HOLZ2, 0, H + 19.4, V + d * 1); for (const e of [-1, 1]) { q.add(G.caps(.16, 3, 6), HOLZ2, e * 1.6, H + 22.4, V, 0, 0, -e * .5); for (let i = 0; i < 3; i++) q.add(G.caps(.12, 1.2, 5), HOLZ2, e * (1.2 + i * .7), H + 22 + i * .9, V, 0, 0, e * .5); q.add(G.ball(.14, 6, 5), DARK, e * .5, H + 20.3, V + d * 1); }
        });
        const o = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(V + d * .75), ry = p.yaw + (d > 0 ? 0 : PI);
        // Zeiger laufen, der Kuckuck schaut im Takt heraus
        for (const [l, br, v] of [[3.4, .34, .5], [2.3, .5, .5 / 12]]) w.mover(k => { k.add(G.box(br, l, .16), DARK, 0, l / 2 - .3, 0); k.add(G.cone(br * 1.2, .9, 4), DARK, 0, l, 0, 0, 0, 0, 1, 1, .3); }, (g, t) => { g.position.set(p.x + o.x, p.y + H + 7, p.z + o.z); g.rotation.set(0, ry, -t * v * PI / 5, 'YXZ'); });
        w.mover(k => { k.add(G.ball(.8, 14, 11), BLAU, 0, 0, 0, 0, 0, 0, .9, .95, 1.4); k.add(G.ball(.6, 12, 10), BLAU, 0, .8, .8); k.add(G.cone(.2, .8, 6), GOLD, 0, .75, 1.6, PI / 2); k.add(G.ball(.55, 10, 8), 0xf2e6c8, 0, -.25, .5); for (const e of [-1, 1]) { k.add(G.ball(.12, 6, 5), DARK, e * .32, .95, 1.25); k.add(G.ball(.6, 8, 6), 0x1f4f9a, e * .7, .05, -.1, 0, 0, 0, .35, .8, 1.3); } k.add(G.cone(.5, 1.4, 4), 0x1f4f9a, 0, .1, -1.5, -PI / 2, 0, 0, 1, 1, .4); }, (g, t) => { const c = mod(t, 5), u = c < 2.4 ? Math.max(0, Math.sin(c * PI / 1.2 * 1.5)) : 0; const v = V - d * .8 + d * 3 * u; g.position.set(p.x + Math.sin(p.yaw) * v, p.y + H + 13.8, p.z + Math.cos(p.yaw) * v); g.rotation.y = ry; });
        w.tafel('RÄDERWERK', p.x + Math.sin(p.yaw) * (V + d * .4), p.y + H + .9, p.z + Math.cos(p.yaw) * (V + d * .4), ry, 14, 1.6, '#5f3720');
      }
      // Drehende Räder an den Wänden
      for (let s = z.s + 7, i = 0; s < z.s + z.len - 5; s += 9, i++) for (const e of [-1, 1]) { const R = 2.2 + (i * 7 + (e > 0 ? 3 : 0)) % 4 * .55, P = place(T, s, e * (W2 + .1)), dir = (i % 2 ? 1 : -1) * e; w.mover(k => zahnrad(k, R, [GOLD, HOLZ2, STEEL, 0xb87333][(i + (e > 0 ? 1 : 0)) % 4]), (g, t) => { g.position.set(P.x, P.y + 4.8 + (i % 3) * 1.6, P.z); g.rotation.set(0, P.yaw - e * PI / 2, dir * t * 2.4 / R, 'YXZ'); }); } }
    // Zahnräder in der Fahrbahn: Drehscheiben, die das Kart mitnehmen
    T.gears.forEach((d, i) => { const y = place(T, d.s, d.d).y; w.mover(k => { k.kind = PAT.metal; k.add(G.cyl(d.r * .86, d.r * .86, .1, 40), i % 2 ? 0xb87333 : 0xd9a63a, 0, 0, 0); k.kind = 0; const n = 22; for (let j = 0; j < n; j++) { const a = j / n * PI * 2; k.add(G.box(.8, .1, 1), i % 2 ? 0xb87333 : 0xd9a63a, Math.sin(a) * d.r * .9, 0, Math.cos(a) * d.r * .9, 0, a); } k.add(G.tor(d.r * .7, .12, 4, 36), HOLZ3, 0, .02, 0, PI / 2, 0, 0, 1, 1, .5); for (let j = 0; j < 6; j++) { const a = j * PI / 3; k.add(G.box(.5, .12, 1.6), HOLZ3, Math.sin(a) * d.r * .4, .02, Math.cos(a) * d.r * .4, 0, a); k.add(G.cone(.5, .8, 3), W, Math.sin(a) * d.r * .56, .03, Math.cos(a) * d.r * .56, PI / 2, 0, -a - (d.w > 0 ? 1 : -1) * PI / 2, 1, 1, .12); } k.add(G.cyl(.7, .7, .16, 16), DARK, 0, .03, 0); }, (g, t) => { g.position.set(d.x, y + .07, d.z); g.rotation.y = d.w * t; }); });
    for (const p of T.rollers) pendelbock(w, p.s, T.tunnels.some(z => mod(p.s - z.s, T.len) < z.len));
    // Eisenbahnviadukt neben der Straßenbrücke mit Dampfzug
    { const S = 17, p0 = place(T, at(8.02), -52), p1 = place(T, at(8.98), -52), L = Math.hypot(p1.x - p0.x, p1.z - p0.z), yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z), mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2, y = 24;
      b.at(mx, y, mz, yaw, q => { q.kind = PAT.stone; q.add(G.box(7, 2, L), STEIN2, 0, -1, 0); for (let u = -L / 2 + S / 2; u < L / 2; u += S) { q.add(G.box(5.4, 60, 3.6), 0xb3a58c, 0, -32, u - S / 2); q.add(G.box(6, 1, 4.4), STEIN, 0, -9.5, u - S / 2); for (const e of [-1, 1]) q.add(G.tor(S / 2 - 1.4, 1.2, 6, 18, PI), STEIN, e * 2.4, -9.4, u, 0, PI / 2); q.add(G.box(5.2, 2.4, S), STEIN2, 0, -2.2, u); } q.kind = 0; for (const e of [-1, 1]) { q.add(G.box(.4, 1.1, L), STEIN, e * 3.4, .5, 0); q.add(G.box(.14, .16, L), STEEL, e * .75, .16, 0); } });
      for (const e of [-1, 1]) b.at(mx + Math.sin(yaw) * e * L / 2, y, mz + Math.cos(yaw) * e * L / 2, yaw, q => { q.kind = PAT.stone; q.add(G.box(9, 38, 11), 0xb3a58c, 0, -10, e * 3); q.add(G.box(10, 1.2, 12), STEIN, 0, 9, e * 3); q.kind = 0; q.add(G.box(5, 6, .4), DARK, 0, 3, -e * 2.6); q.add(G.tor(2.6, .5, 6, 16, PI), STEIN, 0, 5.4, -e * 2.7); });
      for (let u = -L / 2; u <= L / 2; u += 20) w.block(mx + Math.sin(yaw) * u, mz + Math.cos(yaw) * u, 8);
      const V = 11, G2 = L + 60, teile = 5; for (let i = 0; i < teile; i++) w.mover(k => { if (!i) { k.add(G.cyl(1.1, 1.1, 6, 16), DARK, 0, 2.3, .8, PI / 2); k.add(G.box(2.6, 3.2, 2.6), 0x23232e, 0, 2.6, -3); k.add(G.box(3, .3, 3.2), RED, 0, 4.3, -3); k.add(G.cyl(.45, .32, 1.7, 12), DARK, 0, 4.1, 2.8); k.add(G.cyl(.4, .4, .8, 10), GOLD, 0, 3.6, .6); k.add(G.box(2.4, .7, 8.4), RED, 0, .95, -.3); k.kind = PAT.glow; k.add(G.ball(.3, 8, 6), LICHT, 0, 3.2, 3.9); k.kind = 0; for (let j = 0; j < 4; j++) for (const e of [-1, 1]) k.add(G.cyl(.8, .8, .3, 14), RED, e * 1.2, .9, 2.4 - j * 1.8, 0, 0, PI / 2); for (let j = 0; j < 4; j++) k.add(G.ball(.7 + j * .35, 9, 7), 0xf2f2f4, 0, 5.8 + j * 1.1, 2.2 - j * 1.9); } else { k.add(G.rbox(2.8, 2.6, 8.2, .2), i % 2 ? 0x7a2f22 : 0x2f5f46, 0, 2.4, 0); k.add(G.rbox(3.1, .5, 8.6, .2), 0x4a4a55, 0, 3.9, 0); for (let j = -3; j <= 3; j += 1.5) for (const e of [-1, 1]) { k.kind = PAT.glow; k.add(G.box(.1, 1.1, .9), LICHT, e * 1.42, 2.7, j); k.kind = 0; } for (const j of [-2.8, 2.8]) for (const e of [-1, 1]) k.add(G.cyl(.55, .55, .3, 12), DARK, e * 1.1, .6, j, 0, 0, PI / 2); } },
        (g, t) => { const u = Math.min(L / 2 - 4, Math.max(-L / 2 + 4, mod(t * V - i * 9, G2) - G2 / 2)); g.position.set(mx + Math.sin(yaw) * u, y + .1, mz + Math.cos(yaw) * u); g.rotation.y = yaw; }); }
    // Wasserfall in Stufen neben der Abfahrt
    { const P = neben(w, at(10.5), -1, 34), y0 = w.height(P.x, P.z); w.block(P.x, P.z, 17); b.at(P.x, y0 - 2, P.z, P.a, q => { q.kind = PAT.stone; for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) q.add(new THREE.IcosahedronGeometry(3.6 + r() * 1.6, 0), (i + j) % 2 ? 0x7f7a80 : 0x918b90, i * 4 + (r() - .5) * 2, j * 5.4, -j * 3.4 - 2 + r(), r() * 3, r() * 3, 0); q.kind = PAT.gloss; for (let j = 0; j < 5; j++) { const br = 5.4 - j * .4; q.add(G.box(br, 6, .5), 0x9fdcf4, Math.sin(j * 2) * 1.4, j * 5.4 + 1.6, -j * 3.4 + 2.4, -.12); q.add(G.box(br * .5, 5.8, .56), W, Math.sin(j * 2) * 1.4 + .7, j * 5.4 + 1.6, -j * 3.4 + 2.5, -.12); q.add(G.box(br + 1, .4, 3.4), 0xcdeffa, Math.sin(j * 2) * 1.4, j * 5.4 + 4.6, -j * 3.4 + .8); } q.kind = 0; ring(9, (i, a) => q.add(G.ball(1.2 + (i % 3) * .4, 9, 7), W, Math.sin(a) * 3.6, -.4, 4 + Math.cos(a) * 2)); });
      for (let j = 0; j < 5; j++) w.mover(k => { for (let i = 0; i < 9; i++) k.add(G.ball(.28 + (i % 3) * .1, 6, 5), W, Math.sin(i * 2.4) * 2, (i % 4) * .7, .3 + (i % 2) * .3); }, (g, t) => { const u = mod(t * .9 + j * .37, 1), a = P.a, vx = Math.sin(j * 2) * 1.4, vz = -j * 3.4 + 3; g.position.set(P.x + Math.cos(a) * vx + Math.sin(a) * vz, y0 - 2 + j * 5.4 + 3.6 - u * 6, P.z - Math.sin(a) * vx + Math.cos(a) * vz); g.rotation.y = a; }); }
    wald(w, [150, 420, 800, 1150][w.q], 90, .9);
    kuppen(w, -80, 100, 0x2f6a3a, 0x3f7f44, 0xcfe0dc, 60, 80);
  },
  life(w) {
    const T = w.T, p = place(T, w.at_(13.5), 0); zuschauer(w, [0, 90, 220, 330][w.q]); laternen(w, 40);
    dampfer(w, [[60, 192, 66, 16, .06, 0xf4f4f4, .8], [40, 86, 60, 22, -.05, RED, .5]]);
    // Tretboote in Schwanenform
    for (let i = 0; i < 5; i++) w.mover(k => { k.add(G.ball(1.5, 14, 10), W, 0, .3, 0, 0, 0, 0, .8, .6, 1.3); for (let j = 0; j < 6; j++) k.add(G.ball(.36 - j * .02, 8, 6), W, 0, .8 + j * .42, 1.4 + Math.sin(j * .7) * .35); k.add(G.ball(.42, 10, 8), W, 0, 3.3, 1.5); k.add(G.cone(.16, .7, 6), 0xff8a1f, 0, 3.25, 2.05, PI / 2); }, (g, t) => { const u = t * (.12 + i * .02) * (i % 2 ? 1 : -1) + i * 1.3, R = 14 + i * 6; g.position.set(TITI[0] + Math.cos(u) * R, T.def && w.th.water + .15, TITI[1] - 46 + Math.sin(u) * R * .4); g.rotation.y = Math.atan2(-Math.sin(u) * (i % 2 ? 1 : -1), Math.cos(u) * .4 * (i % 2 ? 1 : -1)); });
    feuerwerk(w, p.x, p.y + 58, p.z, 80); ballons(w, [[-220, 30], [240, 160], [0, -160]], 95);
  },
};

/* ---------- Stuttgart: Schlossplatz, Weinberge, Zahnradbahn und Fernsehturm ---------- */
// Das Neue Schloss: Mittelbau mit Kuppel und Krone, zwei Seitenflügel. Vorderseite bei +z
function neuesSchloss(q) {
  const P = 0xf2dfae, D = 0x5f7488; q.kind = PAT.stone; q.add(G.box(76, 13, 13), P, 0, 6, 0); for (const e of [-1, 1]) q.add(G.box(13, 13, 30), P, e * 38, 6, 9); q.add(G.box(20, 16, 16), P, 0, 7.6, 1); q.kind = PAT.tiles; q.add(G.prism(14, 6.4, 78), D, 0, 12.6, 0, 0, PI / 2); for (const e of [-1, 1]) q.add(G.prism(14, 6.4, 31), D, e * 38, 12.6, 9); q.add(G.lathe([[10.6, 0], [10, 3], [7.6, 6], [4, 7.6], [0, 8]], 4), D, 0, 15.4, 1, 0, PI / 4); q.kind = 0;
  for (const y of [6.4, 12.6]) { q.add(G.box(77, .5, 13.8), STEIN, 0, y, 0); for (const e of [-1, 1]) q.add(G.box(13.8, .5, 31), STEIN, e * 38, y, 9); } q.add(G.box(20.8, .6, 17), STEIN, 0, 15.6, 1);
  const fe = (x, z, ry) => { for (const [y, h] of [[3.2, 3.2], [9.6, 3]]) { q.add(G.box(1.8, h + .4, .2), W, x, y, z, 0, ry); q.add(G.box(1.3, h, .3), GLAS, x, y, z, 0, ry); q.add(G.box(.1, h, .4), W, x, y, z, 0, ry); q.add(G.box(1.3, .1, .4), W, x, y + .4, z, 0, ry); } };
  for (let i = 0; i < 18; i++) { const x = -29.7 + i * 3.5; if (Math.abs(x) > 10.4) fe(x, 6.55, 0); } for (const e of [-1, 1]) { for (let i = 0; i < 7; i++) fe(e * 31.45, 9 + i * 2.4 - .6 + 1, PI / 2); for (const u of [-3.6, 0, 3.6]) fe(e * 38 + u, 24.05, 0); }
  for (let i = -3; i <= 3; i++) { q.kind = PAT.stone; q.add(G.cyl(.55, .62, 12.6, 12), STEIN, i * 2.8, 6.6, 9.7); q.kind = 0; q.add(G.cone(.8, 2.8, 6), 0x000000 + STEIN2, i * 2.8, 17.4, 9); if (i < 3) { q.kind = PAT.glow; q.add(G.box(1.5, 4.6, .2), LICHT, i * 2.8 + 1.4, 4, 9.05); q.kind = 0; q.add(G.box(1.5, 3.4, .2), GLAS, i * 2.8 + 1.4, 10.6, 9.05); } }
  q.add(G.prism(19, 3.6, 1.6), STEIN, 0, 13.4, 9.4); q.kind = PAT.gloss; q.add(G.ball(1.6, 14, 10), GOLD, 0, 24.6, 1, 0, 0, 0, 1, .7, 1); ring(6, (i, a) => q.add(G.caps(.18, 1.6, 6), GOLD, Math.sin(a) * 1.2, 25.6, 1 + Math.cos(a) * 1.2, Math.cos(a) * -.4, 0, Math.sin(a) * .4)); q.add(G.ball(.4, 8, 6), GOLD, 0, 27.2, 1); q.kind = 0;
}
const stuttgart = {
  sea: false,
  th: { sky: ['#4a62b4', '#ffb27a'], fog: 0xf4c9a4, sun: 0xffc488, sunDir: [-.72, .4, .5], sunI: 1.15, abend: 1, hemiI: 1.2, ground: 0x74bc50, ground2: 0x5aa440, verge: 0xa2c86a, road: '#68686f', wall: [0xf6f6f2, 0xffc62e], hills: 36, grass: true, fir: .4, trees: 2.6, licht: .3, mills: [] },
  height(h, x, z, n) {
    if (n.e < 1.5) return n.y - .55;
    const tal = hang(this.w, x, z, n, .55, 1.8), berg = sanft(16, 120, n.e) * (8 + 40 * huegel(x, z)) * (1 - .75 * sanft(-60, 40, z));
    return Math.max(tal, berg + huegel(z, x) * 1.8 * sanft(4, 20, n.e));
  },
  build(w) {
    const b = w.b, r = w.rnd, T = w.T, at = w.at_ = meter(w);
    // Schlossplatz: Neues Schloss, Jubiläumssäule, Königsbau und Brunnen
    { const s = at(.42), P = neben(w, s, 1, 38); w.block(P.x, P.z, 44); b.at(P.x, w.height(P.x, P.z) - .4, P.z, P.a, neuesSchloss); }
    { const P = neben(w, at(.42), 1, 9); if (w.near(P.x, P.z).e > 5) { w.block(P.x, P.z, 5); b.at(P.x, w.height(P.x, P.z) - .2, P.z, P.a, q => { q.kind = PAT.stone; for (let i = 0; i < 3; i++) q.add(G.box(8 - i * 1.6, .8, 8 - i * 1.6), i % 2 ? STEIN : STEIN2, 0, .4 + i * .8, 0); q.add(G.box(3.4, 4, 3.4), STEIN, 0, 4, 0); q.add(G.cyl(1.05, 1.25, 20, 20), 0xd2c4b0, 0, 16, 0); q.kind = 0; for (const y of [6.6, 25.6]) q.add(G.cyl(1.7, 1.4, .8, 20), STEIN, 0, y, 0); q.kind = PAT.gloss; const E = 0x5f8f7a; q.add(G.cone(.9, 3.2, 12), E, 0, 27.6, 0); q.add(G.ball(.42, 10, 8), E, 0, 29.6, 0); for (const e of [-1, 1]) q.add(G.cone(.6, 2.8, 4), E, e * .9, 28.9, -.3, 0, 0, -e * .5, 1, 1, .25); q.kind = 0; }); } }
    for (const u of [.16, .68]) { const P = neben(w, at(u), 1, 10); if (w.near(P.x, P.z).e > 5) { w.block(P.x, P.z, 6); const y = w.height(P.x, P.z); b.at(P.x, y, P.z, 0, q => { q.kind = PAT.stone; q.add(G.cyl(5, 5.2, 1, 32), STEIN, 0, .4, 0); q.kind = PAT.nass; q.add(G.cyl(4.5, 4.5, .1, 32), 0x4fb0d8, 0, .92, 0); q.kind = PAT.stone; q.add(G.cyl(.5, .8, 3.4, 14), STEIN2, 0, 2, 0); q.add(G.lathe([[.4, 0], [2.4, .8], [2.6, 1.1]], 24), STEIN, 0, 3.2, 0); q.kind = 0; }); for (let j = 0; j < 3; j++) w.mover(k => ring(40, (i, a) => { const h = Math.sin(i * 7.3) * .5 + .5, R2 = .92 + h * .14; k.add(G.ball(.03 + h * .05, 6, 5), i % 3 ? 0xdff4ff : W, Math.sin(a) * R2, h * .35 - .15, Math.cos(a) * R2, 0, 0, 0, 1, 1.9, 1); }), (g, t) => { const v = mod(t * .9 + j / 3, 1), R = .3 + v * 3.6; g.position.set(P.x, y + 4.2 + 5 * v * (1 - v) * 2 - v * 3.2, P.z); g.scale.set(R, 1, R); }); } }
    { const P = neben(w, at(14.5), 1, 14); w.block(P.x, P.z, 26); b.at(P.x, w.height(P.x, P.z) - .3, P.z, P.a, q => { q.kind = PAT.stone; q.add(G.box(54, 11, 12), STEIN, 0, 5.4, -3); q.kind = 0; for (let i = 0; i < 17; i++) { q.kind = PAT.stone; q.add(G.cyl(.5, .58, 9, 12), 0xf4ecd8, -25.6 + i * 3.2, 4.6, 4.4); q.kind = PAT.glow; if (i < 16) q.add(G.box(2, 3.4, .2), LICHT, -24 + i * 3.2, 2, 3.1); q.kind = 0; } q.add(G.box(55, 1.4, 14.6), STEIN2, 0, 9.8, -1.6); for (const u of [-18, 18]) { q.add(G.prism(13, 3.4, 2), STEIN, u, 10.4, 4); } q.add(G.box(54, 1, 12), 0x5f7488, 0, 11.4, -3); }); }
    zeile(w, SG, .02, .5, -1, 3); zeile(w, SG, 16.05, 16.95, -1, 3); zeile(w, SG, 14.05, 14.95, -1, 3); for (const e of [-1, 1]) { zeile(w, SG, 12.05, 12.95, e, 3, 9, 2); zeile(w, SG, 8.05, 8.4, e, 3, 9, 2); zeile(w, SG, 6.6, 6.95, e, 3, 9, 2); }
    // Fernsehturm mitten in der Spirale
    { const p = { x: 100, z: -28 }, y = Math.max(0, w.height(p.x, p.z)); w.turm = [p.x, y, p.z]; w.block(p.x, p.z, 11); b.at(p.x, y - 2, p.z, 0, stuttgartTurm); feuerwerk(w, p.x, y + 105, p.z, 70);
      // Aufzüge fahren außen am Schaft
      for (const e of [0, 1]) w.mover(k => { k.kind = PAT.glow; k.add(G.rbox(1.5, 2.2, 1, .2), [RED, GOLD][e], 0, 0, 0); k.kind = 0; }, (g, t) => { const u = .5 - .5 * Math.cos(t * .35 + e * PI), hh = 8 + u * 66, R = 4.4 - 1.7 * u; g.position.set(p.x + (e ? 1 : -1) * R, y + hh, p.z); }); }
    { const s = at(.98), p = place(T, s - 6, 0), W2 = sample(T, s).hw + T.shoulder + 1; b.at(p.x, p.y, p.z, p.yaw, q => { for (const e of [-1, 1]) for (let i = 0; i < 6; i++) q.add(G.cyl(.35, .35, 1.4, 10), i % 2 ? W : RED, e * W2, .7 + i * 1.4, 0); q.add(G.rbox(2 * W2 + 1, 1.7, .5, .15), 0xe9ebee, 0, 7.3, 0); }); w.tafel('FERNSEHTURM 217 m', p.x - Math.sin(p.yaw) * .4, p.y + 7.3, p.z - Math.cos(p.yaw) * .4, p.yaw + PI, 2 * W2 - 3, 1.4, '#c9281f'); }
    // Grabkapelle auf dem Rotenberg
    { const x = 250, z = -300; w.block(x, z, 15); b.at(x, w.height(x, z) - 1, z, 0, q => { q.kind = PAT.stone; q.add(G.cyl(9, 9.6, 3, 24), STEIN2, 0, 1, 0); q.add(G.cyl(6.4, 6.4, 9, 28), 0xf0e0b8, 0, 7, 0); q.kind = 0; q.add(G.cyl(7, 7, .8, 28), STEIN, 0, 11.6, 0); q.add(G.dome(6, 24), 0x7f94a4, 0, 12, 0); q.add(G.ball(.6, 8, 6), GOLD, 0, 18.4, 0); for (let k = 0; k < 4; k++) q.at(0, 0, 0, k * PI / 2, f => { for (let i = -1.5; i <= 1.5; i++) f.add(G.cyl(.5, .55, 8, 10), W, i * 2, 6.4, 8.2); f.add(G.prism(9, 2.6, 3), STEIN, 0, 10.6, 7.6); }); }); }
    // Stäffele: Treppen zwischen den Weinbergen
    for (const [u, e] of [[6.4, 1], [8.7, 1], [10.5, -1], [11.5, 1]]) { const P = neben(w, at(u), e, 2.2); if (!w.free(P.x, P.z, 2, .4)) continue; b.at(P.x, 0, P.z, P.a, q => { q.kind = PAT.stone; for (let i = 0; i < 26; i++) { const X = P.x - Math.sin(P.a) * i * .9, Z = P.z - Math.cos(P.a) * i * .9; if (w.near(X, Z).e < 1.8) break; const y = w.height(X, Z); q.add(G.box(3.6, 1.4, 1), i % 2 ? STEIN : STEIN2, 0, y - .3, -i * .9); if (i % 4 === 0) for (const d of [-1, 1]) q.add(G.box(.2, 1.3, .2), 0x565d6b, d * 1.7, y + .9, -i * .9); } q.kind = 0; }); }
    wald(w, [60, 160, 300, 420][w.q], 80, .35, (x, z) => z > -60);
    kuppen(w, 80, -80, 0x4f8a3e, 0x66a04a, 0xd3e0da);
  },
  life(w) {
    laternen(w, 22); zuschauer(w, [0, 100, 240, 360][w.q]); const T = w.T, xs = [...T.x], zs = [...T.z];
    reben(w, Math.min(...xs), Math.max(...xs) + 30, Math.min(...zs) - 26, -64, 40);
    ballons(w, [[-200, -80], [330, -120], [60, -360], [120, 120]], 105);
  },
};

export const LANDS = { heidelberg, schwarzwald, stuttgart };
