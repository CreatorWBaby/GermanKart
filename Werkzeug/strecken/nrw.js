// Kulissen des NRW-Cups: Kölner Dom und Rhein, Zeche Zollverein und Drachenfels.
// Aufbau wie in bayern.js, gemeinsame Bausteine kommen von dort.
import { fernwald } from './bw.js';
import { koelnTurm, fernhaus } from './turm.js';
import * as THREE from 'three';
import { G, Build, MAT, PAT, toon } from './gfx.js';
import { sample, place, mod } from './track.js';
import { hang } from './hessen.js';
import { haus, laterne, meter, neben, sanft, huegel, fern, ballons, feuerwerk, zuschauer, reihe, turm, gipfel } from './bayern.js';

const PI = Math.PI, W = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, STEEL = 0x9fb0c2, RED = 0xd93a32, BLAU = 0x2f6fd0, HOLZ = 0x8a5630, HOLZ2 = 0xc78a4e, STEIN = 0xe6dbc6, STEIN2 = 0xcdbfa2, GLAS = 0x35506b, LICHT = 0xffd98a;
const BUNT = [RED, 0xffcf1f, BLAU, 0x37b34a, 0xff8a1f, 0xff6fa8];
const DOM = 0x8a8296, DOM2 = 0x6f687d, KUPFER = 0x4fa58b, BRUECKE = 0x3f8f6e, BRICK = [0xb0533a, 0xc4634a, 0x9c4632, 0xd07a55], FOERDER = 0xd8392c;
const LAEDEN = [['Büdchen Jupp', '#8c3b1f'], ['Bäckerei Tünn', '#1f5f46'], ['Café Rheinblick', '#2b5fa8'], ['Kamelle Lisbeth', '#b3306a'], ['Reibekuchen Schäl', '#a82a20'], ['Blumen Marie', '#4b7a2a'], ['Trinkhalle Kurt', '#3c3152'], ['Eis Giovanni', '#1f7fa8']];
const ring = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * PI * 2); };
// Häuserzeile: wie reihe(), aber mit Läden aus dem Rheinland
const zeile = (w, s0, s1, e, off, br = 9, st = 3) => reihe(w, s0, s1, e, off, (w, x, z, a, o) => haus(w, x, z, a, { ...o, st: st + (w.rnd() * 2 | 0), laeden: LAEDEN }), br);
export const laternen = (w, gap = 19) => { const T = w.T, lat = []; for (let s = 12, i = 0; s < T.len; s += gap, i++) { const e = i % 2 ? 1 : -1; if (!w.open(s)) continue; const p = place(T, s, e * (sample(T, s).hw + T.shoulder + 1.35)); if (w.near(p.x, p.z).e < .6) continue; lat.push([p.x, p.y - .15, p.z, 1, p.yaw]); } w.scatter(laterne(), MAT, lat, false); };
// Rheinschiffe und Ausflugsdampfer fahren auf und ab
function schiffe(w, list) {
  list.forEach(([z, v, farbe, lang], i) => { const dir = v > 0 ? 1 : -1;
    w.mover(k => { k.add(G.rbox(lang, 2.4, 6, .7), farbe, 0, .5, 0); k.add(G.cone(3.1, 6, 4), farbe, lang / 2 + 2.4, .5, 0, 0, 0, -PI / 2, .75, 1, 1); k.add(G.rbox(lang * .96, .5, 6.2, .2), W, 0, 1.8, 0);
      if (i % 2) for (let c = 0; c < lang / 5 - 1; c++) k.add(G.rbox(4.4, 2.2 + (c % 2), 4.6, .2), BUNT[(c + i) % 6], -lang / 2 + 4 + c * 4.8, 3, 0);
      else { k.add(G.rbox(lang * .7, 2.4, 4.8, .4), W, -1, 3.2, 0); for (let c = 0; c < lang * .7 / 2 - 1; c++) for (const e of [-1, 1]) k.add(G.box(1.2, 1.1, .1), GLAS, -lang * .35 + c * 2, 3.4, e * 2.45); k.add(G.cyl(.7, .9, 2.6, 10), RED, -lang * .2, 5.6, 0); k.add(G.cyl(.72, .72, .5, 10), W, -lang * .2, 6.4, 0); } },
      (m, t) => { m.position.set(mod(t * v + i * 170, 900) - 400, w.th.water + .2 + Math.sin(t * 1.3 + i) * .08, z); m.rotation.y = dir > 0 ? 0 : PI; }); });
}

/* ---------- Kölner Dom und Rhein ---------- */
const RHEIN = [72, 192], KIRCHE = [56, -141];
// Ein Domturm: achteckig nach oben, mit durchbrochenem Helm
function domturm(q, x, z, h = 40) {
  q.kind = PAT.stone; q.add(G.box(9, h, 9), DOM, x, h / 2 - 1, z); q.add(G.cyl(4.6, 5.2, 13, 8), DOM, x, h + 5, z); q.kind = 0;
  for (const y of [h * .25, h * .5, h * .75, h]) q.add(G.box(10, .6, 10), DOM2, x, y, z);
  for (const a of [-1, 1]) for (const c of [-1, 1]) { q.add(G.box(1.1, h + 4, 1.1), DOM2, x + a * 4.6, h / 2 + 1, z + c * 4.6); q.add(G.cone(.8, 7, 4), DOM, x + a * 4.6, h + 6.4, z + c * 4.6); }
  for (let f = 0; f < 3; f++) for (const u of [-2, 2]) for (const [dx, dz, ry] of [[u, 4.6, 0], [u, -4.6, 0], [4.6, u, PI / 2], [-4.6, u, PI / 2]]) { const y = 6 + f * h * .29; q.add(G.box(1.8, h * .2, .2), 0x3e3750, x + dx, y, z + dz, 0, ry); q.add(G.cone(1.2, 2.6, 4), 0x3e3750, x + dx, y + h * .13, z + dz, 0, ry + PI / 4, 0, 1, 1, .2); }
  q.add(G.cone(4.8, 30, 8), DOM2, x, h + 26, z);
  ring(8, (i, a) => { for (let j = 0; j < 7; j++) { const R = 4.6 * (1 - j / 8); q.add(G.ball(.4, 5, 4), DOM, x + Math.sin(a) * R, h + 14 + j * 3.6, z + Math.cos(a) * R); } });
  q.add(G.cyl(.25, .25, 3, 6), GOLD, x, h + 42, z); q.add(G.ball(.7, 8, 6), GOLD, x, h + 41, z);
}
// Der ganze Dom steht frei in der Mitte, das Baugerüst mit der Fahrbahn führt auf Dachhöhe rundherum
function domBau(w) {
  const [X, Z] = KIRCHE; for (let x = -44; x <= 48; x += 12) for (const z of [-14, 0, 14]) w.block(X + x, Z + z, 10);
  w.b.at(X, -1, Z, 0, q => {
    q.kind = PAT.stone; q.add(G.box(84, 23, 44), DOM, 4, 11, 0); q.add(G.box(86, 41, 18), DOM, 4, 20, 0); q.add(G.box(18, 41, 54), DOM, 14, 20, 0); q.kind = 0;
    q.kind = PAT.tiles; q.add(G.prism(19, 13, 86), 0x5a6472, 4, 40.5, 0, 0, PI / 2); q.add(G.prism(19, 13, 54), 0x5a6472, 14, 40.5, 0); for (const e of [-1, 1]) q.add(G.box(84, .6, 14), 0x5a6472, 4, 24, e * 15.6, e * .16); q.kind = 0;
    // Strebewerk mit Fialen, dazwischen hohe bunte Fenster
    for (let x = -34, i = 0; x <= 44; x += 6.5, i++) for (const e of [-1, 1]) { if (Math.abs(x - 14) < 11) continue;
      q.add(G.box(1.5, 30, 2.2), DOM2, x, 15, e * 22.6); q.add(G.cone(1.1, 8, 4), DOM, x, 34, e * 22.6, 0, PI / 4); q.add(G.box(1, 1, 15.6), DOM2, x, 31.6, e * 15.6, e * .42); q.add(G.box(.8, .8, 15), DOM2, x, 26.4, e * 15.6, e * .42);
      const u = x + 3.25; q.kind = PAT.glow; q.add(G.box(2.6, 11, .2), [0x6fb8ff, 0xff8ab0, 0xffd35a, 0x8fe08a][i % 4], u, 31.5, e * 9.1); q.add(G.box(2.8, 12, .2), [0xffd35a, 0x6fb8ff, 0x8fe08a, 0xff8ab0][i % 4], u, 11, e * 22.1); q.kind = 0;
      for (const [y, h, z] of [[31.5, 11, 9.2], [11, 12, 22.2]]) { q.add(G.box(.25, h, .25), DOM2, u, y, e * z); q.add(G.box(2.8, .25, .25), DOM2, u, y, e * z); q.add(G.cone(1.9, 3, 4), DOM2, u, y + h / 2 + 1.2, e * z, 0, PI / 4, 0, 1, 1, .2); }
      q.add(G.cone(.7, 5, 4), DOM, x, 43, e * 9.2, 0, PI / 4); }
    // Querhaus mit Fensterrosen
    for (const e of [-1, 1]) { q.add(G.prism(18, 13, 1), DOM, 14, 40.6, e * 27); q.add(G.tor(5, .55, 8, 30), DOM2, 14, 32, e * 27.2); q.kind = PAT.glow; q.add(G.cyl(4.8, 4.8, .2, 30), 0x7fc4ff, 14, 32, e * 27.1, PI / 2); q.kind = 0; ring(6, (i, a) => q.add(G.box(.3, 9.6, .3), DOM2, 14, 32, e * 27.3, 0, 0, a)); for (const u of [-8, 8]) { q.add(G.box(2, 44, 2), DOM2, 14 + u, 22, e * 27); q.add(G.cone(1.5, 9, 4), DOM, 14 + u, 48, e * 27, 0, PI / 4); } q.add(G.cone(3.4, 9, 4), 0x3e3750, 14, 9, e * 27.1, 0, PI / 4, 0, 1, 1, .15); }
    // Chor im Osten mit Kranz aus Fialen, Dachreiter über der Vierung
    q.kind = PAT.stone; q.add(G.cyl(9, 9, 40, 12), DOM, 47, 20, 0); q.add(G.cyl(16, 17, 22, 14), DOM, 47, 11, 0); q.kind = PAT.tiles; q.add(G.cone(10, 12, 12), 0x5a6472, 47, 46, 0); q.kind = 0;
    for (let i = 0; i < 7; i++) { const a = -PI / 2 + i * PI / 6; q.add(G.box(1.4, 29, 1.4), DOM2, 47 + Math.cos(a) * 17, 14, Math.sin(a) * 17, 0, -a); q.add(G.cone(1, 7, 4), DOM, 47 + Math.cos(a) * 17, 32, Math.sin(a) * 17); }
    q.add(G.cyl(2.2, 2.6, 7, 8), DOM, 14, 54, 0); q.add(G.cone(2.6, 19, 8), KUPFER, 14, 67, 0); q.add(G.ball(.7, 8, 6), GOLD, 14, 77, 0);
    // Westseite: die zwei großen Türme mit dem Hauptportal
    for (const e of [-1, 1]) domturm(q, -44, e * 13, 52); q.add(G.box(8, 44, 17), DOM, -43, 22, 0); q.add(G.prism(17, 12, 8), DOM, -43, 44, 0, 0, PI / 2); q.kind = PAT.glow; q.add(G.box(.2, 17, 7), 0x8fc4ff, -47.2, 31, 0); q.kind = 0; q.add(G.box(.4, 17, .4), DOM2, -47.3, 31, 0); q.add(G.cone(4.6, 13, 4), 0x3e3750, -47.1, 8, 0, 0, PI / 4, 0, .15, 1, 1);
    // Baukran und Planen am Dach
    q.add(G.box(1.2, 78, 1.2), 0xffcf1f, 30, 39, 27); q.add(G.box(1, 1, 46), 0xffcf1f, 30, 77, 14); q.add(G.box(2.4, 2.4, 4), DARK, 30, 76, 35); q.add(G.cyl(.06, .06, 24, 4), DARK, 30, 65, -4); q.add(G.box(3, 2.4, 3), STEIN2, 30, 52, -4);
  });
  feuerwerk(w, X, 105, Z);
}
// Bogen der Hohenzollernbrücke: drei Bögen je Seite mit Hängern und vielen Liebesschlössern am Zaun
function hohenzollern(w, s0, s1) {
  const T = w.T, r = w.rnd, n = 3, l = (s1 - s0) / n;
  for (let a = 0; a < n; a++) for (const e of [-1, 1]) { let alt = null;
    for (let i = 0; i <= 12; i++) { const s = s0 + a * l + i * l / 12, p = sample(T, s), q = place(T, s, e * (p.hw + T.shoulder + 1.1)), h = 2 + 11 * Math.sin(i / 12 * PI), P = [q.x, q.y + h, q.z];
      if (alt) { const dx = P[0] - alt[0], dy = P[1] - alt[1], dz = P[2] - alt[2], len = Math.hypot(dx, dy, dz); w.b.at((P[0] + alt[0]) / 2, (P[1] + alt[1]) / 2, (P[2] + alt[2]) / 2, Math.atan2(dx, dz), k => { k.add(G.box(.7, .9, len + .3), BRUECKE, 0, 0, 0, -Math.asin(dy / len)); }); }
      w.b.at(q.x, q.y, q.z, q.yaw, k => { k.add(G.box(.18, h, .18), BRUECKE, 0, h / 2, 0); if (i === 0) k.add(G.rbox(1.6, 4, 1.6, .2), STEIN, 0, 1, 0); }); alt = P; } }
  for (let s = s0; s < s1; s += 1.1) for (const e of [-1, 1]) { const p = sample(T, s), q = place(T, s, e * (p.hw + T.shoulder + .75)); w.b.at(q.x, q.y, q.z, q.yaw, k => { for (let i = 0; i < 3; i++) k.add(G.box(.1, .2, .16), r() < .3 ? GOLD : BUNT[r() * 6 | 0], -e * .2, .55 + r() * .6, -.4 + i * .4); }); }
  // Reiter und Türme an den Enden
  for (const s of [s0 - 3, s1 + 3]) for (const e of [-1, 1]) { const p = sample(T, s), q = place(T, s, e * (p.hw + T.shoulder + 3.4)); w.block(q.x, q.z, 3); w.b.at(q.x, 0, q.z, q.yaw, k => turm(k, 0, -6, 0, 2.2, q.y + 15, 0x5a6472, 2.2)); }
}

// Kranhäuser am Rheinauhafen: wie auf dem Kopf stehende L
function kranhaus(w, x, z, a) {
  // Glasfassade mit Rahmen, Sprossen, Schrägstütze, Dachaufbauten und Eingang
  w.block(x, z, 20); w.b.at(x, -1, z, a, q => { const R = 0xe4ecf2, S = 0x8fa6b8; q.as(PAT.concrete, () => { q.add(G.box(9, 40, 9), 0xdfe8ee, 0, 20, -10); q.add(G.box(10, 12, 34), 0xbfd4e2, 0, 46, 2); q.add(G.box(12, 1.6, 12), 0xb9b4aa, 0, .8, -10); });
    q.as(PAT.gloss, () => { for (let y = 3.4; y < 39; y += 3.2) q.add(G.box(9.2, 2.2, 9.2), 0x3d607c, 0, y, -10); for (let y = 42; y < 52; y += 3) q.add(G.box(10.2, 2, 34.2), 0x3d607c, 0, y, 2); q.add(G.box(9.4, 3, 9.4), 0x2b4256, 0, 2.6, -10); });
    for (let y = 1.8; y < 40; y += 3.2) q.add(G.box(9.6, .28, 9.6), R, 0, y, -10); for (let y = 40.6; y < 53; y += 3) q.add(G.box(10.8, .3, 34.8), R, 0, y, 2);
    for (let k = -2; k <= 2; k++) { for (const e of [-1, 1]) { q.add(G.box(.22, 38, .22), S, k * 1.8, 21, -10 + e * 4.62); q.add(G.box(.22, 38, .22), S, e * 4.62, 21, -10 + k * 1.8); q.add(G.box(.22, 11.6, .22), S, k * 2, 46, 2 + e * 17.12); } }
    for (let k = -8; k <= 8; k++) for (const e of [-1, 1]) q.add(G.box(.22, 11.6, .22), S, e * 5.12, 46, 2 + k * 2); q.add(G.box(1, .8, 22), R, 0, 39.4, 6); for (const e of [-1, 1]) q.add(G.cyl(.35, .35, 17, 8), S, e * 3, 33, -2, .72);
    for (let i = 0; i < 5; i++) q.add(G.box(2.6, 1.1, 2.6), 0x9aa6b0, 0, 52.9, -9 + i * 6); q.add(G.cyl(.08, .12, 7, 6), S, 3, 55.6, -12); });
}
// Karnevalswagen mit großer Figur und Konfetti
function wagen(w, x, z, a, i) {
  w.block(x, z, 4); w.b.at(x, w.height(x, z), z, a, q => { const c = BUNT[i % 6], d = BUNT[(i + 2) % 6];
    q.add(G.rbox(7, 1.6, 3.4, .3), c, 0, 1.3, 0); q.add(G.box(7.2, .5, 3.6), W, 0, 2.3, 0); for (const u of [-2.4, 2.4]) for (const e of [-1, 1]) q.add(G.cyl(.7, .7, .4, 14), DARK, u, .7, e * 1.8, PI / 2);
    for (let k = 0; k < 9; k++) q.add(G.ball(.34, 8, 6), BUNT[(k + i) % 6], -3.2 + k * .8, 1.3, 1.75, 0, 0, 0, 1, 1, .4);
    q.add(G.ball(1.5, 16, 12), 0xffc9a0, 0, 4.4, 0); q.add(G.ball(.4, 10, 8), 0xe2533a, 0, 4.2, 1.45); for (const e of [-1, 1]) { q.add(G.ball(.3, 8, 6), W, e * .55, 4.85, 1.28); q.add(G.ball(.13, 6, 5), DARK, e * .55, 4.85, 1.55); }
    q.add(G.tor(.6, .12, 6, 14, PI), 0x8a2a2a, 0, 3.8, 1.3, 0, 0, PI); q.add(G.cone(1.5, 2.8, 14), d, 0, 6.6, 0, 0, 0, .18); q.add(G.ball(.4, 8, 6), GOLD, -.5, 8, 0); q.add(G.tor(1.5, .4, 8, 18), W, 0, 3.1, 0, PI / 2);
    for (let k = 0; k < 40; k++) q.add(G.box(.16, .16, .04), BUNT[k % 6], Math.sin(k * 2.4) * 4.2, 1 + (k * .37) % 6, Math.cos(k * 1.7) * 2.8, k, k * 2, k);
  });
}
const dom = {
  sea: true,
  th: { sky: ['#2b8ae8', '#d8efff'], fog: 0xd2e8fa, sun: 0xfff1d0, sunDir: [-.45, .75, .5], sunI: 1.05, hemiI: 1.1, ground: 0x84c75c, ground2: 0x6db249, verge: 0xc9bba4, road: '#8a8288', pflaster: true, wall: [0xf2f2ee, 0xd93a32], hills: 3, water: -2.6, river: true, ufer: [9, 8], stahl: [0x8c97a8, 0xffcf1f], lamps: false, cars: false, mills: [], trees: 1.2, fir: .05 },
  pats: { stone: [DOM, DOM2, STEIN, STEIN2] },
  height(h, x, z, n) {
    const fluss = sanft(RHEIN[0] - 8, RHEIN[0] + 4, z) * (1 - sanft(RHEIN[1] - 4, RHEIN[1] + 8, z));
    const land = n.e < 1.5 ? n.y - .55 : Math.max(-.45, n.y - .55 - (n.e - 1.5) * 1.3);
    return land + (-7 - land) * fluss;
  },
  build(w) {
    const at = w.at_ = meter(w);
    domBau(w);
    hohenzollern(w, at(12.06), at(12.94));
    // Altstadt: Zeilen an der Zielgeraden, bunte Giebelhäuser am Rheinufer und drüben in Deutz
    zeile(w, .05, .95, -1, 3, 8); zeile(w, .05, .8, 1, 3, 8); zeile(w, 13.1, 13.95, 1, 4, 9); zeile(w, 14.05, 14.5, 1, 4, 9); zeile(w, 19.1, 19.9, 1, 4, 8);
    for (let x = -22; x < 72; x += 9.4) if (w.free(x, 57, 5, .6)) haus(w, x, 57, 0, { br: 8.4, st: 3 + (w.rnd() * 2 | 0), laeden: LAEDEN });
    for (let x = -170; x < 210; x += 11) for (const [z, a] of [[42, 0], [212, PI], [-226, 0]]) if (w.free(x, z, 6, 1.5) && w.near(x, z).frei > 5) haus(w, x, z, a, { br: 9.6, st: 3 + (w.rnd() * 2 | 0), laeden: LAEDEN });
    for (const [x, z, a] of [[150, 236, PI], [196, 236, PI], [-100, 240, PI], [-150, 240, PI]]) if (w.free(x, z, 18, 2)) kranhaus(w, x, z, a);
    // Fernsehturm
    { const x = -150, z = -90; w.block(x, z, 6); w.b.at(x, w.height(x, z) - 1, z, 0, koelnTurm); }
    // Festbogen am Start mit Narrenkappen
    { const T = w.T, s = 26, p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + .8; w.b.at(p.x, p.y, p.z, p.yaw, q => { for (const e of [-1, 1]) { for (let i = 0; i < 9; i++) q.add(G.cyl(.55, .55, 1, 12), i % 2 ? W : RED, e * W2, .5 + i, 0); q.add(G.cone(1.1, 2.4, 10), e < 0 ? 0xffcf1f : 0x37b34a, e * W2, 10.2, 0); q.add(G.ball(.35, 8, 6), GOLD, e * W2, 11.6, 0); }
      q.add(G.box(2 * W2, .5, .5), RED, 0, 8.6, 0); for (let i = 0; i < 46; i++) q.add(G.ball(.36, 10, 8), BUNT[i % 6], -W2 + .6 + i * (2 * W2 - 1.2) / 45, 9.2 + Math.abs(Math.sin(i * .7)) * .5, 0); }); }
    // Skyline in der Ferne statt Berge: Köln liegt flach
    { const r = w.rnd, k = new Build(); for (let i = 0; i < 90; i++) { const q = i / 90 * PI * 2 + r() * .05, d = 520 + (i % 3) * 50, h = 18 + r() * r() * 70, x = 40 + Math.sin(q) * d, z = 60 + Math.cos(q) * d, c = [0xa9bfd6, 0x97adc8, 0xb8cbe0][i % 3]; fernhaus(k, x, -8, z, q, 20 + r() * 26, h, 16, c, r); if (i % 7 === 0) { k.add(G.box(9, h + 14, 9), c, x, h / 2 - 1, z, 0, q); k.add(G.cone(7, 30, 4), 0x6f8f92, x, h + 21, z, 0, q + PI / 4); k.add(G.cyl(.25, .25, 5, 5), 0xffc62e, x, h + 38, z); for (const u of [.4, .62, .84]) k.add(G.box(3, 5, 9.4), 0x5a6f88, x, (h + 14) * u - 8, z, 0, q); } } w.root.add(k.mesh(toon({ vertexColors: true, fog: false }), { cast: false, get: false })); }
  },
  life(w) {
    const T = w.T, fein = w.q, at = w.at_;
    laternen(w);
    zuschauer(w, [0, 130, 300, 440][fein]);
    // Karneval: Wagen am Straßenrand
    let i = 0; for (const [s, e] of [[.25, -1], [.6, 1], [.8, -1], [1.5, 1], [13.4, 1], [13.8, -1], [14.3, 1], [19.5, 1], [19.7, -1]]) { const P = neben(w, at(s), e, 4); if (w.free(P.x, P.z, 3.4, .4) && Math.abs(P.y - w.height(P.x, P.z)) < 2) wagen(w, P.x, P.z, P.a + PI / 2, i++); }
    schiffe(w, [[103, 7, 0x1f4f8a, 34], [135, -5, 0xd93a32, 22], [167, 4.5, 0x2a2a38, 40]]);
    ballons(w, [[-260, 120], [280, -40], [60, 340], [-60, -260]], 90);
  },
};

/* ---------- Zeche Zollverein ---------- */
// Doppelbock: das bekannte Fördergerüst mit zwei Schrägstreben und großen Seilscheiben
function doppelbock(q, R = FOERDER) {
  for (const x of [-4.5, 4.5]) { for (const z of [-1, 1]) q.add(G.rbox(1.3, 40, 1.3, .15), R, x, 18, z * 9.5, z * -.42); for (const z of [-2.2, 2.2]) q.add(G.rbox(1, 34, 1, .15), R, x, 17, z); for (let i = 0; i < 5; i++) q.add(G.rbox(.7, .7, 5, .1), R, x, 5 + i * 6.5, 0); }
  for (const y of [10, 20, 34.5]) for (const z of [-2.2, 2.2]) q.add(G.rbox(10, .9, .9, .15), R, 0, y, z); q.add(G.rbox(12, 1, 9, .2), R, 0, 35.4, 0);
  for (const x of [-2.4, 2.4]) for (const z of [-2, 2]) { q.add(G.tor(3.1, .35, 8, 28), 0xb0271c, x, 39, z * .6, 0, PI / 2); for (let i = 0; i < 4; i++) q.add(G.cyl(.14, .14, 6, 6), 0xb0271c, x, 39, z * .6, i * PI / 4); }
}
// Backsteinhalle mit rotem Stahlfachwerk, wie auf der Kokerei
function halle(w, x, z, a, br = 26, ho = 13, tf = 12) {
  if (!w.free(x, z, Math.min(br, tf) * .6, 1)) return; w.block(x, z, Math.max(br, tf) * .55);
  w.b.at(x, w.height(x, z) - .5, z, a, q => { q.kind = PAT.brick; q.add(G.box(br, ho, tf), BRICK[0], 0, ho / 2, 0); q.kind = 0; q.add(G.box(br + .5, .7, tf + .5), DARK, 0, ho + .2, 0);
    for (const e of [-1, 1]) { const f = e * (tf / 2 + .1); for (let x = -br / 2; x <= br / 2 + .1; x += br / 6) q.add(G.box(.35, ho, .2), 0x8a2418, x, ho / 2, f); for (const y of [ho * .33, ho * .66, ho - .2]) q.add(G.box(br, .35, .22), 0x8a2418, 0, y, f);
      for (let i = 0; i < 6; i++) { const u = -br / 2 + (i + .5) * br / 6; q.kind = PAT.glow; q.add(G.box(br / 9, ho * .22, .14), i % 3 ? LICHT : 0xffb45e, u, ho * .5, f + e * .06); q.kind = 0; q.add(G.box(.14, ho * .22, .2), DARK, u, ho * .5, f + e * .1); } } });
}
// Schlot mit Dampfwolke, die sich hebt und senkt
function schlot(w, x, z, h) {
  if (!w.free(x, z, 4)) return; w.block(x, z, 4); w.b.at(x, w.height(x, z) - .5, z, 0, q => { q.kind = PAT.brick; q.add(G.cyl(1.7, 2.8, h, 18), BRICK[0], 0, h / 2, 0); q.kind = 0; q.add(G.cyl(1.85, 1.95, 2.4, 18), W, 0, h - 4, 0); q.add(G.cyl(1.9, 1.8, 1.1, 18), DARK, 0, h, 0); });
  const s = new Build(); for (let i = 0; i < 4; i++) s.add(G.ball(1, 12, 9), i % 2 ? W : 0xf6efe6, i * 2.6, i * 2.7, 0, 0, 0, 0, 1.9 + i * .8); const g = s.mesh(toon({ vertexColors: true, emissive: 0x887766, emissiveIntensity: .3 }), { cast: false, get: false }); g.position.set(x, h + 3, z); w.root.add(g); w.tick.push(t => { g.scale.setScalar(1 + Math.sin(t * 1.1 + x) * .06); g.position.y = h + 3 + Math.sin(t * .8 + z) * .5; });
}
const zeche = {
  sea: true,
  th: { night: true, zu: true, licht: .5, flut: 1.6, sky: ['#141c44', '#e0733a'], fog: 0x5e4250, sun: 0xffc08a, sunI: .85, hemiI: 2.3, envI: 1, sunDir: [-.6, .5, .45], ground: 0x6f7a4c, ground2: 0x5f6a42, verge: 0x8a7f7a, road: '#585b66', wall: [0xf2c230, 0x2a2a38], hills: 9, stahl: [0x8a2418, 0xc9382a], grass: true, fir: .25, lamps: true, cars: true, mills: [] },
  height(h, x, z, n) { return n.e < 1.5 ? n.y - .55 : n.y < -.5 ? Math.min(-.3, n.y - .55 + Math.max(0, n.e - 9) * .9) : Math.max(-.45, n.y - .55 - Math.max(0, n.e - 1.5) * .45); },
  build(w) {
    const T = w.T, r = w.rnd, at = w.at_ = meter(w);
    // Der Förderturm steht im Hof, das Kohlenband führt rundherum
    { const x = 74, z = 72; w.block(x, z, 22); w.b.at(x, -.4, z, PI / 2, q => doppelbock(q)); }
    for (const [x, z, a, br, ho] of [[30, 34, 0, 26, 12], [112, 36, 0, 26, 11], [32, 108, 0, 26, 13], [112, 108, 0, 26, 12], [30, -34, 0, 34, 13], [80, -34, 0, 34, 15], [150, -40, 0, 34, 14], [196, -8, PI / 2, 34, 14], [200, 60, PI / 2, 34, 16], [198, 120, PI / 2, 30, 13], [150, 186, 0, 40, 14], [96, 188, 0, 34, 12], [40, 186, 0, 34, 15], [-20, 182, 0, 30, 12], [-52, 60, PI / 2, 34, 13], [-52, 106, PI / 2, 30, 15], [10, -186, 0, 36, 13], [62, -188, 0, 34, 15], [116, -186, 0, 30, 12], [146, -110, PI / 2, 34, 14], [-72, -90, PI / 2, 34, 13]]) halle(w, x, z, a, br, ho);
    for (const a of [[40, 72, 44], [110, 74, 38], [-90, -20, 46], [-96, 10, 40], [230, -40, 50], [180, -84, 36], [70, -110, 44], [8, -112, 36], [230, 150, 42], [70, 214, 48], [-70, 150, 40]]) schlot(w, ...a);
    // Gasometer und Hochofen
    if (w.free(-100, 80, 20)) { w.block(-100, 80, 20); w.b.at(-100, 0, 80, 0, q => { q.add(G.cyl(17, 17, 42, 32), 0x8a6a80, 0, 21, 0); for (let i = 0; i < 8; i++) q.add(G.tor(17.1, .4, 6, 36), 0x6e5066, 0, 3 + i * 5.4, 0, PI / 2); q.add(G.cyl(3, 17.4, 4, 32), 0x6e5066, 0, 44, 0); }); }
    { const x = 38, z = -110; if (w.free(x, z, 9)) { w.block(x, z, 18); w.b.at(x, 0, z, -.4, q => { q.add(G.lathe([[0, 0], [7, 0], [8.5, 9], [6, 22], [4, 30], [0, 30]]), 0x5b5f70, 0, 0, 0); for (let i = 0; i < 4; i++) q.add(G.tor(8 - i * 1.1, .5, 8, 26), 0xff8a1f, 0, 5 + i * 7, 0, PI / 2); q.add(G.cyl(1, 1, 26, 12), 0x8c97a8, 8, 24, 0, 0, 0, .5); q.add(G.box(5, 5, .4), 0xffa32e, 0, 2.6, 8.2); q.add(G.box(1.4, 1.4, 34), 0x4b5060, -7, 17, 8, .7); }); } }
    // Rohrbrücken über die Fahrbahn
    for (const v of [.35, .8, 15.5, 16.4, 17.4]) { const s = at(v), p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + 1.2; if (!w.open(s)) continue; w.b.at(p.x, p.y, p.z, p.yaw, q => { for (const e of [-1, 1]) { q.add(G.box(.6, 10, .6), 0x8a2418, e * W2, 5, 0); q.add(G.box(.3, 5, .3), 0x8a2418, e * (W2 - 1.4), 8.4, 0, 0, 0, e * .7); } q.add(G.box(2 * W2 + 1, .4, 1.8), DARK, 0, 9.6, 0); for (const [z, c, rad] of [[-.5, 0x8c97a8, .45], [.45, 0xf2c230, .3]]) q.add(G.cyl(rad, rad, 2 * W2 + 3, 12), c, 0, 10.25, z, 0, 0, PI / 2); }); }
    // Stollen: Grubenlampen, Loren mit Kohle und Glitzersteine an den Wänden
    for (let s = at(7.7), i = 0; s < at(14.2); s += 9, i++) { const e = i % 2 ? 1 : -1, p = place(T, s, e * (sample(T, s).hw + T.shoulder + .1)); w.b.at(p.x, p.y, p.z, p.yaw, q => { q.add(G.box(1, .9, 1.8), 0x5a5f6d, 0, .75, 0); for (const u of [-.6, .6]) q.add(G.cyl(.28, .28, 1.1, 10), DARK, 0, .28, u, 0, 0, PI / 2); for (let k = 0; k < 7; k++) q.add(new THREE.IcosahedronGeometry(.26, 0), 0x1c1c24, (k % 3 - 1) * .25, 1.25 + (k % 2) * .15, -.6 + k * .2, k, k, 0); q.kind = PAT.glow; q.add(G.ball(.22, 8, 6), 0xffcf6a, -e * .1, 2.6, 0); q.kind = 0; }); }
    // Zechensiedlung aus Backstein
    for (const [s0, s1, e, off] of [[.05, .9, -1, 4], [.2, .9, 1, 4], [15.1, 17.5, 1, 4]]) reihe(w, s0, s1, e, off, (w, x, z, a, o) => haus(w, x, z, a, { ...o, st: 2, laeden: LAEDEN }), 9);
    // Halden
    for (const [x, z, R] of [[-140, -130, 30], [270, -120, 32], [230, 260, 34], [-90, 250, 28]]) if (w.free(x, z, R)) { w.block(x, z, R); w.b.at(x, -2, z, 0, q => { q.add(G.cyl(R * .3, R, 24, 26), 0x5b5563, 0, 12, 0); q.add(G.cyl(R * .28, R * .32, 1.2, 26), 0x7fb04e, 0, 24.4, 0); for (let i = 0; i < 14; i++) q.add(G.cone(1.2, 4, 7), 0x2f7a44, Math.sin(i * 2.4) * R * .22, 27, Math.cos(i * 1.7) * R * .22); }); }
  },
  life(w) {
    const at = w.at_;
    zuschauer(w, [0, 100, 240, 360][w.q]);
    feuerwerk(w, 74, 75, 60, 110);
  },
};

/* ---------- Drachenfels: Weinberge, Drachenburg, Drachenhöhle und Ruine über dem Rhein ---------- */
const UFER = -245, GIPFEL = [100, -132];
export function weinstock() {
  const k = new Build(); k.add(G.cyl(.05, .07, 1.3, 5), HOLZ, 0, .65, 0); for (const [x, y, z, r] of [[0, 1.15, 0, .38], [.32, .9, .06, .26], [-.3, .95, -.05, .28]]) k.add(G.ball(r, 7, 5), 0x5aa83a, x, y, z);
  for (const x of [-.18, .2]) for (let i = 0; i < 4; i++) k.add(G.ball(.075, 5, 4), 0x6a2f8f, x + (i % 2) * .08, .8 - i * .08, .28); return k.geo();
}
function ruine(q) {
  q.kind = PAT.stone;
  q.add(G.box(9, 26, 9), 0xb9a98c, 0, 13, 0); q.add(G.box(9, 7, 3), 0xb9a98c, -2.6, 29, -3, 0, 0, .06); q.add(G.box(3, 10, 9), 0xa89878, -3, 30, 0); q.add(G.box(4, 4, 3), 0xa89878, 3, 28, -3);
  for (let i = 0; i < 14; i++) q.add(G.box(3 + i % 3, 2 + (i % 4) * 1.6, 2.2), i % 2 ? 0xa89878 : 0xb9a98c, Math.sin(i * .9) * 17, 1, Math.cos(i * .9) * 17, 0, i * .9);
  q.kind = 0; for (let f = 0; f < 3; f++) for (const u of [-2, 2]) { q.add(G.box(1.2, 2.4, .2), 0x3e3750, u, 7 + f * 7, 4.55); q.add(G.tor(.6, .18, 4, 8, PI), STEIN2, u, 8.2 + f * 7, 4.6); }
  q.add(G.cyl(.14, .14, 7, 5), STEEL, -3, 38, 0); q.add(G.box(3.4, 2.2, .1), 0x2f9a4a, -1.2, 40.4, 0); q.add(G.box(3.4, .72, .14), W, -1.2, 40.4, 0); q.add(G.box(3.4, .72, .12), RED, -1.2, 39.7, 0);
}
// Ein Drache, der über dem Berg kreist
function drache(w) {
  const G2 = new THREE.Group(); w.root.add(G2);
  const k = new Build(), GR = 0x3fae5a, BAUCH = 0xf2d35a; k.add(G.ball(2.4, 16, 12), GR, 0, 0, 0, 0, 0, 0, 1, .85, 1.7); k.add(G.ball(1.8, 14, 10), BAUCH, 0, -.55, .3, 0, 0, 0, .9, .7, 1.7);
  for (let i = 1; i < 5; i++) k.add(G.ball(1.2 - i * .18, 10, 8), GR, 0, .5 + i * .6, 3 + i * 1.1); k.add(G.ball(1.3, 14, 10), GR, 0, 3.4, 8.4, 0, 0, 0, 1, .85, 1.25); for (const e of [-1, 1]) { k.add(G.ball(.3, 8, 6), W, e * .7, 3.9, 9.3); k.add(G.ball(.14, 6, 5), DARK, e * .74, 3.9, 9.58); k.add(G.cone(.25, 1.3, 6), GOLD, e * .6, 4.6, 8, -.5); }
  for (let i = 1; i < 8; i++) k.add(G.ball(1.4 - i * .17, 10, 8), GR, 0, -i * .12, -3.4 - i * 1.1); k.add(G.cone(1, 1.8, 4), 0xe2533a, 0, -1, -12.6, -PI / 2, 0, 0, 1, 1, .2); for (let i = 0; i < 8; i++) k.add(G.cone(.3, .9, 5), 0xe2533a, 0, 2.3 - Math.abs(i - 3) * .12, -3.5 + i);
  G2.add(k.mesh(MAT, { cast: false }));
  const fluegel = [-1, 1].map(e => { const f = new Build(); f.add(G.cone(3.2, 9, 3), 0x2f8a46, e * 4.5, 0, -.5, 0, 0, -e * PI / 2, 1, 1, .12); f.add(G.cyl(.22, .22, 9, 6), GR, e * 4.5, .1, 1, 0, 0, PI / 2); const m = f.mesh(MAT, { cast: false }); G2.add(m); return m; });
  w.tick.push(t => { const a = t * .14; G2.position.set(100 + Math.cos(a) * 95, 88 + Math.sin(t * .7) * 6, -140 + Math.sin(a) * 95); G2.rotation.set(0, -a, 0); fluegel.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * Math.sin(t * 3.4) * .45; }); });
}
// Runde, bewaldete Kuppen am Horizont statt Alpen
function siebengebirge(w) {
  const r = w.rnd, al = new Build(), D = new THREE.Color(0xd3dccf), Q = new THREE.Color();
  for (let i = 0; i < 64; i++) { const a = i / 64 * PI * 2 + r() * .08, lage = i % 3, d = 520 + lage * 90, x = 20 + Math.sin(a) * d, z = -170 + Math.cos(a) * d; if (x < UFER - 120) { if (lage < 2) continue; }
    const R = 80 + r() * 70, h = 40 + r() * 60; al.kind = PAT.grass; al.add(G.ball(R, 36, 18), Q.set(i % 2 ? 0x4f8a3e : 0x66a04a).lerp(D, .1 + lage * .13).getHex(), x, -12, z, 0, r() * 3, 0, 1, h / R, 1); fernwald(al, r, x, z, R, h, i, [10, 30, 170, 170][w.q], (f, t, d) => Q.set(f < 3 ? [0x4f8a3e, 0x66a04a, 0x3f7a3a][f] : f).lerp(D, d).multiplyScalar(t).getHex(), .1 + lage * .13); }
  fern(w, al);
}
const fels = {
  sea: true,
  th: { sky: ['#7f9fbc', '#f1e6d6'], fog: 0xdfe0dc, dunst: 2.6, sun: 0xffe6c0, sunDir: [-.55, .55, .4], sunI: .9, hemiI: 1.2, ground: 0x6fae4c, ground2: 0x59963a, verge: 0x8fa468, road: '#6a6870', wall: [0xf2efe6, 0x8a5630], hills: 30, water: -2.5, river: true, ufer: [9, 8], grass: true, fir: .55, trees: 4, mills: [], laub: [0x4f9a3c, 0x6aa83e, 0x8fae3a, 0x3f8a40] },
  height(h, x, z, n) {
    if (n.e < 1.5) return n.y - .55;
    const tal = hang(this.w, x, z, n, .5, 2.2), berg = sanft(30, 130, n.e) * (8 + 28 * huegel(x, z)) * sanft(UFER + 20, UFER + 110, x), fluss = 1 - sanft(UFER - 12, UFER, x), d = Math.hypot(x - GIPFEL[0], z - GIPFEL[1]);
    const g = Math.max(tal, berg + huegel(z, x) * 2 * sanft(4, 20, n.e), d < 46 ? 52 - Math.max(0, d - 16) * .75 : 0);
    return g + (-7 - g) * fluss * sanft(3, 14, n.e);
  },
  kahl: x => x < UFER,
  build(w) {
    const T = w.T, r = w.rnd, at = w.at_ = meter(w);
    // Ruine auf dem Gipfel, Drachenburg auf halber Höhe
    { const [x, z] = GIPFEL; w.block(x, z, 26); const y = 52; w.b.at(x, y - 1, z, 0, q => { q.kind = PAT.stone; q.add(G.cyl(19, 25, 12, 14), 0x8d8496, 0, -6, 0); q.kind = 0; ruine(q); }); feuerwerk(w, x, y + 60, z); }
    { const x = -95, z = -225; if (w.free(x, z, 22)) { w.block(x, z, 24); w.b.at(x, w.height(x, z) - 3, z, PI / 2, q => { q.kind = PAT.stone; q.add(G.box(30, 14, 12), 0xd9c7a2, 0, 7, 0); q.kind = PAT.tiles; q.add(G.prism(13, 7, 31), 0x4a5568, 0, 14, 0, 0, PI / 2); q.kind = 0; for (let i = -5; i <= 5; i++) for (const y of [4, 9.5]) { q.add(G.box(1.2, 2.4, .2), GLAS, i * 2.6, y, 6.1); q.add(G.tor(.6, .16, 4, 8, PI), STEIN, i * 2.6, y + 1.2, 6.15); }
      for (const [u, v, R, h] of [[-15, 6, 2.6, 24], [15, 6, 2.6, 24], [-6, -6, 2, 30], [7, -5, 3, 34], [0, 7, 1.6, 20]]) turm(q, u, 0, v, R, h, 0x4a5568, 3.4); }); } }
    // Nibelungenhalle: Höhleneingang mit Drachenkopf und leuchtenden Augen
    for (const [v, d] of [[7.05, -1], [8.9, 1]]) { const s = at(v) + d * .5, p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + .6; w.b.at(p.x, p.y, p.z, p.yaw, q => { q.add(G.ball(2.6, 14, 10), 0x3fae5a, 0, 11.6, 0, 0, 0, 0, 1.5, 1, 1.1); q.add(G.ball(1.6, 12, 9), 0x3fae5a, 0, 10.6, d * 2.4, 0, 0, 0, 1.3, .8, 1.3);
      for (const e of [-1, 1]) { q.kind = PAT.glow; q.add(G.ball(.55, 8, 6), 0xffc62e, e * 2, 12.8, d * 2.4); q.kind = 0; q.add(G.cone(.6, 3, 7), 0xf2e6c8, e * 2.8, 14.6, 0, 0, 0, -e * .5); }
      for (let i = -5; i <= 5; i++) q.add(G.cone(.34, 1.3, 6), W, i * .5, 9.5, d * 3.7, PI);
      q.kind = PAT.stone; for (let i = 0; i < 26; i++) { const a = i / 25 * PI; q.add(new THREE.IcosahedronGeometry(1.5 + r(), 0), i % 2 ? 0x8d8a86 : 0x79766f, Math.cos(a) * (W2 + 1.6), Math.sin(a) * 9.6, r() - .5, r() * 3, r() * 3, 0); } q.kind = 0; }); }
    // Winzerdorf am Start
    for (const e of [-1, 1]) reihe(w, .05, .95, e, 3, (w, x, z, a, o) => haus(w, x, z, a, { ...o, st: 2, laeden: LAEDEN }), 9);
    reihe(w, 14.05, 14.95, -1, 3, (w, x, z, a, o) => haus(w, x, z, a, { ...o, st: 2, laeden: LAEDEN }), 9);
    // Fackeln und Drachenköpfe aus Stein säumen den Weg zur Ruine, Felsbrocken liegen in den Hängen
    for (let s = at(1.15), i = 0; s < at(4.95); s += 17, i++) for (const e of [-1, 1]) { const p = place(T, s, e * (sample(T, s).hw + T.shoulder + 1.5)); if (!w.open(s) || w.near(p.x, p.z).e < .7) continue; w.b.at(p.x, p.y - .4, p.z, p.yaw + (e > 0 ? -PI / 2 : PI / 2), q => {
      q.kind = PAT.stone; q.add(G.box(1.1, 2.4, 1.1), i % 2 ? 0x8d8496 : 0xa89878, 0, .8, 0); q.kind = 0;
      if (i % 3) { q.add(G.cyl(.62, .36, .6, 8), 0x3e3750, 0, 2.3, 0); q.kind = PAT.glow; q.add(G.cone(.42, 1.5, 7), 0xffa52e, 0, 3.2, 0); q.add(G.cone(.24, .9, 6), 0xffe08a, .05, 3, .12); q.kind = 0; }
      else { q.add(G.ball(.8, 10, 8), 0x7f8a72, 0, 2.7, 0, 0, 0, 0, 1, .9, 1.1); q.add(G.box(.8, .5, 1.3), 0x7f8a72, 0, 2.5, 1); for (const u of [-1, 1]) { q.add(G.cone(.18, 1, 6), 0x9aa08a, u * .45, 3.6, -.3, -.5, 0, -u * .3); q.kind = PAT.glow; q.add(G.ball(.14, 6, 5), 0xffc62e, u * .36, 2.95, .72); q.kind = 0; } } }); }
    { const L = []; for (let i = 0; i < 2200 && L.length < 170; i++) { const a = r() * PI * 2, d = 34 + r() * 135, x = GIPFEL[0] + Math.cos(a) * d, z = GIPFEL[1] - 10 + Math.sin(a) * d; if (w.near(x, z).frei < 2.6 || !w.free(x, z, 1.4, 1.2)) continue; L.push([x, w.height(x, z) + .1, z, .7 + r() * 1.5, r() * 6]); } const k = new Build(); k.kind = PAT.stone; k.add(new THREE.IcosahedronGeometry(1, 0), 0x8d8a86, 0, .2, 0, .3, .5, 0, 1.3, .9, 1); k.add(new THREE.IcosahedronGeometry(.6, 0), 0x79766f, 1.1, 0, .4); w.scatter(k.geo(), MAT, L, false); }
    siebengebirge(w);
  },
  life(w) {
    const T = w.T, r = w.rnd, fein = w.q, at = w.at_;
    laternen(w, 26);
    zuschauer(w, [0, 100, 240, 360][fein]);
    // Weinberge in Zeilen neben den Haarnadeln
    { const L = [], max = [0, 500, 1300, 2400][fein]; for (let x = -235; x < -20 && L.length < max; x += 4.2) for (let z = 34; z > -330 && L.length < max; z -= 1.9) { const n = w.near(x, z); if (n.e < 2.5 || n.e > 34 || !w.free(x, z, .7, 1.2)) continue; const y = w.height(x, z); if (y < -.4 || Math.abs(y - n.y) > 9) continue; L.push([x, y - .1, z, .9 + r() * .25, r() * .5]); }
      w.scatter(weinstock(), MAT, L, false); }
    drache(w);
    schiffe(w, []);
    // Schiffe auf dem Rhein fahren hier längs der Strecke
    for (let i = 0; i < 4; i++) { const x = UFER - 30 - (i % 2) * 34, v = (i % 2 ? -1 : 1) * (4 + i); w.mover(k => { k.add(G.rbox(5.4, 2.2, 24 + i * 4, .7), [0x1f4f8a, RED, 0xf4f4f4, DARK][i], 0, .5, 0); k.add(G.rbox(5.6, .4, 23 + i * 4, .2), W, 0, 1.7, 0); k.add(G.rbox(4.2, 2.2, 14, .4), W, 0, 3, 0); for (let c = -6; c <= 6; c += 2) for (const e of [-1, 1]) k.add(G.box(.1, 1, 1.2), GLAS, e * 2.15, 3.2, c); k.add(G.cyl(.6, .8, 2.4, 10), RED, 0, 5, -4); }, (m, t) => m.position.set(x, w.th.water + .2, mod(t * v + i * 190, 800) - 520)); }
    ballons(w, [[-300, -100], [300, -40], [120, -420]], 105);
  },
};

export const LANDS = { nrw: zeche, nrw2: dom, nrw3: fels };
