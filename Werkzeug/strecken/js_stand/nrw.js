// Kulissen des NRW-Cups: Kölner Dom und Rhein, Zeche Zollverein und Drachenfels.
// Aufbau wie in bayern.js, gemeinsame Bausteine kommen von dort.
import * as THREE from 'three';
import { G, Build, MAT, PAT, toon } from './gfx.js';
import { sample, place, mod } from './track.js';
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
const RHEIN = [90, 205];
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
function domBau(w) {
  const T = w.T, at = w.at_, s0 = at(11.15), s1 = at(11.9), L = s1 - s0, m = (s0 + s1) / 2, p = place(T, m, 0), W2 = sample(T, m).hw + T.shoulder;
  for (let s = s0 - 6; s <= s1 + 6; s += 7) for (const e of [-1, 1]) { const q = place(T, s, e * (W2 + 8)); w.block(q.x, q.z, 8); }
  w.b.at(p.x, p.y, p.z, p.yaw, q => {
    for (const e of [-1, 1]) {
      const X = e * (W2 + 4.4);
      q.kind = PAT.stone; q.add(G.box(4.4, 18, L - 2), DOM, X, 7, 0); q.kind = 0;
      // Strebewerk mit Fialen und spitze Fenster in Farbe
      for (let z = -L / 2 + 4, i = 0; z <= L / 2 - 3; z += 5, i++) {
        q.add(G.box(1.2, 17, 1.6), DOM2, e * (W2 + 10), 7, z); q.add(G.cone(.8, 6, 4), DOM, e * (W2 + 10), 18.5, z); q.add(G.box(5, .7, .8), DOM2, e * (W2 + 8), 15.6, z, 0, 0, -e * .5);
        for (const [y, ho] of [[5, 6], [13.6, 4]]) { const f = e * (W2 + 6.7); q.kind = PAT.glow; q.add(G.box(.15, ho, 2), [0x6fb8ff, 0xff8ab0, 0xffd35a, 0x8fe08a][(i + (y > 9)) % 4], f, y, z + 2.5); q.kind = 0; q.add(G.cone(1.2, 2.2, 4), DOM2, f, y + ho / 2 + 1, z + 2.5, 0, PI / 4, 0, .2, 1, 1); q.add(G.box(.3, ho, .2), DOM2, f + e * .1, y, z + 2.5); }
        q.add(G.cone(.45, 3, 4), DOM2, X, 17.5, z);
      }
      q.kind = PAT.tiles; q.add(G.prism(6, 4, L - 3), 0x5a6472, X, 16, 0); q.kind = 0;
    }
    // Hohes Schiff über der Fahrbahn mit Vierungsturm
    q.kind = PAT.stone; q.add(G.box(2 * W2 + 2, 9, L - 6), DOM, 0, 16.6, 0); q.kind = PAT.tiles; q.add(G.prism(2 * W2 + 4, 13, L - 5), 0x5a6472, 0, 21, 0); q.kind = 0;
    for (let z = -L / 2 + 7; z <= L / 2 - 7; z += 4.4) for (const e of [-1, 1]) { q.kind = PAT.glow; q.add(G.box(.15, 4.4, 1.8), LICHT, e * (W2 + 1.1), 16.8, z); q.kind = 0; }
    q.add(G.cyl(2, 2.4, 6, 8), DOM, 0, 34, 0); q.add(G.cone(2.4, 16, 8), KUPFER, 0, 45, 0);
    // Portale an beiden Enden
    for (const d of [-1, 1]) { const Z = d * (L / 2 - 1);
      q.add(G.tor(W2 - .3, .9, 8, 24, PI), DOM2, 0, 3.4, Z, 0, 0, 0, 1, 8 / W2, 1); q.add(G.tor(W2 + .7, .6, 8, 24, PI), DOM, 0, 3.4, Z + d * .5, 0, 0, 0, 1, 8.2 / W2, 1);
      q.add(G.prism(2 * W2, 9, 1.4), DOM, 0, 12.4, Z); q.add(G.tor(2.6, .35, 8, 28), DOM2, 0, 15.6, Z + d * .8); q.kind = PAT.glow; q.add(G.cyl(2.5, 2.5, .12, 24), 0x7fc4ff, 0, 15.6, Z + d * .75, PI / 2); q.kind = 0; ring(8, (i, a) => q.add(G.box(.16, 5, .14), DOM2, 0, 15.6, Z + d * .85, 0, 0, a));
    }
    // Die beiden großen Türme stehen an der Einfahrt
    for (const e of [-1, 1]) domturm(q, e * (W2 + 6), -L / 2 + 2, 42);
  });
  feuerwerk(w, p.x, p.y + 75, p.z);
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
// Brücke über Wasser: dicker Träger unter der Fahrbahn und Pfeiler bis in den Fluss
function traeger(w, s0, s1) {
  const T = w.T;
  for (let s = s0, i = 0; s < s1; s += 5, i++) { const p = sample(T, s), b = 2 * (p.hw + T.shoulder) + 1.6, a = Math.atan2(p.tx, p.tz), y = p.y;
    w.b.at(p.x, y, p.z, a, k => { k.add(G.box(b, 1.1, 5.2), BRUECKE, 0, -1.1, 0); if (i % 6 === 3) { k.add(G.rbox(b - 2, y + 9, 3, .4), STEIN, 0, -(y + 9) / 2 - 1.4, 0); k.add(G.box(b - 1, .8, 4), STEIN2, 0, -1.9, 0); } }); }
}
// Kranhäuser am Rheinauhafen: wie auf dem Kopf stehende L
function kranhaus(w, x, z, a) {
  w.block(x, z, 20); w.b.at(x, -1, z, a, q => { q.add(G.box(9, 40, 9), 0xdfe8ee, 0, 20, -10); q.add(G.box(10, 12, 34), 0xbfd4e2, 0, 46, 2);
    for (let y = 3; y < 38; y += 3.2) q.add(G.box(9.2, 1.4, 9.2), GLAS, 0, y, -10); for (let y = 42; y < 52; y += 3) q.add(G.box(10.2, 1.4, 34.2), GLAS, 0, y, 2); });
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
  th: { sky: ['#2b8ae8', '#d8efff'], fog: 0xd2e8fa, sun: 0xfff1d0, sunDir: [-.45, .75, .5], sunI: 1.05, hemiI: 1.1, ground: 0x84c75c, ground2: 0x6db249, verge: 0xc9bba4, road: '#8a8288', pflaster: true, wall: [0xf2f2ee, 0xd93a32], hills: 3, water: -2.6, river: true, ufer: [9, 8], lamps: false, cars: false, mills: [], trees: 1.2, fir: .05 },
  pats: { stone: [DOM, DOM2, STEIN, STEIN2] },
  height(h, x, z, n) {
    const fluss = sanft(RHEIN[0] - 8, RHEIN[0] + 4, z) * (1 - sanft(RHEIN[1] - 4, RHEIN[1] + 8, z));
    const land = n.e < 1.5 ? n.y - .55 : Math.max(-.45, n.y - .55 - (n.e - 1.5) * .5);
    return land + (-7 - land) * fluss;
  },
  build(w) {
    const at = w.at_ = meter(w);
    domBau(w);
    hohenzollern(w, at(3.08), at(3.92)); traeger(w, at(2.75), at(4.2)); traeger(w, at(6.8), at(8.1));
    // Altstadt und Uferpromenade
    zeile(w, 16.1, 16.95, 1, 2, 8); zeile(w, .05, .95, -1, 3, 8); zeile(w, .05, .9, 1, 4, 8); zeile(w, 9.1, 9.9, 1, 4, 9); zeile(w, 9.1, 9.9, -1, 5, 9);
    zeile(w, 10.1, 10.9, -1, 6, 10); zeile(w, 13.1, 13.9, -1, 4, 9); zeile(w, 13.1, 13.8, 1, 5, 9); zeile(w, 15.05, 15.9, -1, 3, 8); zeile(w, 5.1, 5.9, -1, 4, 12, 4); zeile(w, 5.1, 5.9, 1, 3, 12, 4);
    // Deutzer Seite und Ufer: Kranhäuser, Messeturm
    for (const [x, z, a] of [[215, 62, -PI / 2], [215, 22, -PI / 2], [-92, 252, PI]]) if (w.free(x, z, 18, 2)) kranhaus(w, x, z, a);
    // Fernsehturm
    { const x = -235, z = -40; w.block(x, z, 6); w.b.at(x, w.height(x, z) - 1, z, 0, q => { q.add(G.cyl(1.4, 3.4, 90, 14), 0xd9d9d9, 0, 45, 0); q.add(G.cyl(7, 4, 4, 20), W, 0, 74, 0); q.add(G.cyl(7, 7, 2.4, 20), GLAS, 0, 77, 0); q.add(G.cyl(4, 7, 3, 20), W, 0, 79.6, 0); for (let i = 0; i < 5; i++) q.add(G.cyl(.5, .5, 4, 8), i % 2 ? W : RED, 0, 92 + i * 4, 0); }); }
    // Festbogen am Start mit Narrenkappen
    { const T = w.T, s = 26, p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + .8; w.b.at(p.x, p.y, p.z, p.yaw, q => { for (const e of [-1, 1]) { for (let i = 0; i < 9; i++) q.add(G.cyl(.55, .55, 1, 12), i % 2 ? W : RED, e * W2, .5 + i, 0); q.add(G.cone(1.1, 2.4, 10), e < 0 ? 0xffcf1f : 0x37b34a, e * W2, 10.2, 0); q.add(G.ball(.35, 8, 6), GOLD, e * W2, 11.6, 0); }
      q.add(G.box(2 * W2, .5, .5), RED, 0, 8.6, 0); for (let i = 0; i < 46; i++) q.add(G.ball(.36, 10, 8), BUNT[i % 6], -W2 + .6 + i * (2 * W2 - 1.2) / 45, 9.2 + Math.abs(Math.sin(i * .7)) * .5, 0); }); }
    // Skyline in der Ferne statt Berge: Köln liegt flach
    { const r = w.rnd, k = new Build(); for (let i = 0; i < 90; i++) { const q = i / 90 * PI * 2 + r() * .05, d = 520 + (i % 3) * 50, h = 18 + r() * r() * 70, x = 40 + Math.sin(q) * d, z = 60 + Math.cos(q) * d, c = [0xa9bfd6, 0x97adc8, 0xb8cbe0][i % 3]; k.add(G.box(20 + r() * 26, h, 16), c, x, h / 2 - 8, z, 0, q); if (i % 7 === 0) k.add(G.cone(6, 34, 6), c, x, h + 8, z); } w.root.add(k.mesh(toon({ vertexColors: true, fog: false }), { cast: false, get: false })); }
  },
  life(w) {
    const T = w.T, fein = w.q, at = w.at_;
    laternen(w);
    zuschauer(w, [0, 130, 300, 440][fein]);
    // Karneval: Wagen am Straßenrand
    let i = 0; for (const [s, e] of [[.3, 1], [1.6, -1], [8.4, -1], [9.5, -1], [10.5, 1], [13.5, 1], [15.5, 1], [16.5, -1]]) { const P = neben(w, at(s), e, 4); if (w.free(P.x, P.z, 3.4, .4) && Math.abs(P.y - w.height(P.x, P.z)) < 2) wagen(w, P.x, P.z, P.a + PI / 2, i++); }
    schiffe(w, [[106, 7, 0x1f4f8a, 34], [128, -5, 0xd93a32, 22], [172, 4.5, 0x2a2a38, 40], [192, -8, 0xf4f4f4, 20]]);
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
  th: { sky: ['#f2894a', '#ffe3a8'], fog: 0xffd9a6, sun: 0xffdf9e, sunDir: [-.7, .55, .3], ground: 0x8fc05a, ground2: 0x7aa84e, verge: 0xb9a58c, road: '#585b66', wall: [0xf2c230, 0x2a2a38], hills: 9, grass: true, fir: .25, lamps: true, cars: true, mills: [] },
  height(h, x, z, n) { return n.e < 1.5 ? n.y - .55 : n.y < -.5 ? Math.min(-.3, n.y - .55 + Math.max(0, n.e - 9) * .9) : Math.max(-.45, n.y - .55 - Math.max(0, n.e - 1.5) * .45); },
  build(w) {
    const T = w.T, r = w.rnd, at = w.at_ = meter(w);
    // Der Förderturm steht groß hinter der Zielgeraden, die Fahrt führt auf ihn zu
    { const x = 120, z = 100; w.block(x, z, 22); w.b.at(x, -.4, z, PI / 2, q => doppelbock(q)); }
    for (const [x, z, a, br, ho] of [[120, 68, 0, 34, 12], [68, 98, PI / 2, 30, 14], [180, 66, 0, 26, 11], [30, -34, 0, 34, 13], [80, -34, 0, 34, 15], [132, -34, 0, 30, 13], [186, -36, 0, 34, 16], [240, -40, 0, 30, 13], [320, 60, PI / 2, 34, 14], [120, 265, 0, 40, 12], [60, 262, 0, 30, 14], [-66, 60, PI / 2, 34, 12]]) halle(w, x, z, a, br, ho);
    for (const a of [[60, 70, 44], [50, 80, 38], [-90, -20, 46], [-96, 0, 40], [330, -20, 50], [210, -74, 36], [10, -70, 44], [-10, -74, 36], [300, 190, 42]]) schlot(w, ...a);
    // Gasometer und Hochofen
    if (w.free(-100, 170, 20)) { w.block(-100, 170, 20); w.b.at(-100, 0, 170, 0, q => { q.add(G.cyl(17, 17, 42, 32), 0x8a6a80, 0, 21, 0); for (let i = 0; i < 8; i++) q.add(G.tor(17.1, .4, 6, 36), 0x6e5066, 0, 3 + i * 5.4, 0, PI / 2); q.add(G.cyl(3, 17.4, 4, 32), 0x6e5066, 0, 44, 0); }); }
    { const x = 340, z = 140; if (w.free(x, z, 16)) { w.block(x, z, 18); w.b.at(x, 0, z, -.4, q => { q.add(G.lathe([[0, 0], [7, 0], [8.5, 9], [6, 22], [4, 30], [0, 30]]), 0x5b5f70, 0, 0, 0); for (let i = 0; i < 4; i++) q.add(G.tor(8 - i * 1.1, .5, 8, 26), 0xff8a1f, 0, 5 + i * 7, 0, PI / 2); q.add(G.cyl(1, 1, 26, 12), 0x8c97a8, 8, 24, 0, 0, 0, .5); q.add(G.box(5, 5, .4), 0xffa32e, 0, 2.6, 8.2); q.add(G.box(1.4, 1.4, 34), 0x4b5060, -7, 17, 8, .7); }); } }
    // Rohrbrücken über die Fahrbahn
    for (const v of [.3, 1.5 , 4.5, 11.5, 14.45]) { const s = at(v), p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + 1.2; if (!w.open(s)) continue; w.b.at(p.x, p.y, p.z, p.yaw, q => { for (const e of [-1, 1]) { q.add(G.box(.6, 10, .6), 0x8a2418, e * W2, 5, 0); q.add(G.box(.3, 5, .3), 0x8a2418, e * (W2 - 1.4), 8.4, 0, 0, 0, e * .7); } q.add(G.box(2 * W2 + 1, .4, 1.8), DARK, 0, 9.6, 0); for (const [z, c, rad] of [[-.5, 0x8c97a8, .45], [.45, 0xf2c230, .3]]) q.add(G.cyl(rad, rad, 2 * W2 + 3, 12), c, 0, 10.25, z, 0, 0, PI / 2); }); }
    // Stollen: Grubenlampen, Loren mit Kohle und Glitzersteine an den Wänden
    for (let s = at(6.5), i = 0; s < at(8.7); s += 9, i++) { const e = i % 2 ? 1 : -1, p = place(T, s, e * (sample(T, s).hw + T.shoulder + .1)); w.b.at(p.x, p.y, p.z, p.yaw, q => { q.add(G.box(1, .9, 1.8), 0x5a5f6d, 0, .75, 0); for (const u of [-.6, .6]) q.add(G.cyl(.28, .28, 1.1, 10), DARK, 0, .28, u, 0, 0, PI / 2); for (let k = 0; k < 7; k++) q.add(new THREE.IcosahedronGeometry(.26, 0), 0x1c1c24, (k % 3 - 1) * .25, 1.25 + (k % 2) * .15, -.6 + k * .2, k, k, 0); q.kind = PAT.glow; q.add(G.ball(.22, 8, 6), 0xffcf6a, -e * .1, 2.6, 0); q.kind = 0; }); }
    // Zechensiedlung aus Backstein
    for (const [s0, s1, e, off] of [[.02, .3, 1, 3], [.02, .35, -1, 4], [1.9, 2.9, -1, 4], [3.05, 3.9, -1, 4], [13.1, 13.9, -1, 4], [14.1, 14.9, -1, 4], [15.1, 15.9, -1, 4]]) reihe(w, s0, s1, e, off, (w, x, z, a, o) => haus(w, x, z, a, { ...o, st: 2, laeden: LAEDEN }), 9);
    // Halden
    for (const [x, z, R] of [[-150, -130, 30], [390, -120, 32], [230, 360, 34], [-90, 340, 28]]) if (w.free(x, z, R)) { w.block(x, z, R); w.b.at(x, -2, z, 0, q => { q.add(G.cyl(R * .3, R, 24, 26), 0x5b5563, 0, 12, 0); q.add(G.cyl(R * .28, R * .32, 1.2, 26), 0x7fb04e, 0, 24.4, 0); for (let i = 0; i < 14; i++) q.add(G.cone(1.2, 4, 7), 0x2f7a44, Math.sin(i * 2.4) * R * .22, 27, Math.cos(i * 1.7) * R * .22); }); }
  },
  life(w) {
    const at = w.at_;
    zuschauer(w, [0, 100, 240, 360][w.q]);
    feuerwerk(w, 120, 70, 60, 110);
    ballons(w, [[-200, 100], [380, 60], [120, -240]], 85);
  },
};

/* ---------- Drachenfels: Weinberge, Drachenburg, Drachenhöhle und Ruine über dem Rhein ---------- */
const UFER = -95;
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
  w.tick.push(t => { const a = t * .14; G2.position.set(170 + Math.cos(a) * 130, 72 + Math.sin(t * .7) * 6, -170 + Math.sin(a) * 110); G2.rotation.set(0, -a, 0); fluegel.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * Math.sin(t * 3.4) * .45; }); });
}
// Runde, bewaldete Kuppen am Horizont statt Alpen
function siebengebirge(w) {
  const r = w.rnd, al = new Build(), D = new THREE.Color(0xd3dccf), Q = new THREE.Color();
  for (let i = 0; i < 64; i++) { const a = i / 64 * PI * 2 + r() * .08, lage = i % 3, d = 520 + lage * 90, x = 120 + Math.sin(a) * d, z = -150 + Math.cos(a) * d; if (x < UFER - 120) { if (lage < 2) continue; }
    const R = 80 + r() * 70, h = 40 + r() * 60; al.add(G.ball(R, 16, 8), Q.set(i % 2 ? 0x4f8a3e : 0x66a04a).lerp(D, .18 + lage * .2).getHex(), x, -12, z, 0, r() * 3, 0, 1, h / R, 1); }
  fern(w, al);
}
const fels = {
  sea: true,
  th: { sky: ['#3f8fe0', '#ffe6c4'], fog: 0xeadfd0, sun: 0xffe2ae, sunDir: [-.55, .65, .4], sunI: 1.05, hemiI: 1.1, ground: 0x78bd50, ground2: 0x5fa43c, verge: 0xa9c474, road: '#6a6870', wall: [0xf2efe6, 0x8a5630], hills: 30, water: -2.5, river: true, ufer: [9, 8], grass: true, fir: .35, trees: 2.6, mills: [] },
  height(h, x, z, n) {
    if (n.e < 1.5) return n.y - .55;
    const tal = Math.max(0, n.y - .55 - (n.e - 1.5) * .5), berg = sanft(30, 120, n.e) * (8 + 28 * huegel(x, z)) * sanft(-40, 40, x), fluss = 1 - sanft(UFER - 12, UFER, x);
    const g = Math.max(tal, berg + huegel(z, x) * 2 * sanft(4, 20, n.e));
    return g + (-7 - g) * fluss * sanft(3, 14, n.e);
  },
  kahl: x => x < UFER,
  build(w) {
    const T = w.T, r = w.rnd, at = w.at_ = meter(w);
    // Ruine auf dem Gipfel, Drachenburg auf halber Höhe
    { const x = 190, z = -275; w.block(x, z, 20); const y = Math.min(34, w.height(x, z)); w.b.at(x, y - 1, z, 0, q => { q.kind = PAT.stone; q.add(G.cyl(19, 25, 12, 14), 0x8d8496, 0, -6, 0); q.kind = 0; ruine(q); }); feuerwerk(w, x, y + 60, z); }
    { const x = 335, z = -185; if (w.free(x, z, 22)) { w.block(x, z, 24); w.b.at(x, w.height(x, z) - 3, z, -PI / 2, q => { q.kind = PAT.stone; q.add(G.box(30, 14, 12), 0xd9c7a2, 0, 7, 0); q.kind = PAT.tiles; q.add(G.prism(13, 7, 31), 0x4a5568, 0, 14, 0, 0, PI / 2); q.kind = 0; for (let i = -5; i <= 5; i++) for (const y of [4, 9.5]) { q.add(G.box(1.2, 2.4, .2), GLAS, i * 2.6, y, 6.1); q.add(G.tor(.6, .16, 4, 8, PI), STEIN, i * 2.6, y + 1.2, 6.15); }
      for (const [u, v, R, h] of [[-15, 6, 2.6, 24], [15, 6, 2.6, 24], [-6, -6, 2, 30], [7, -5, 3, 34], [0, 7, 1.6, 20]]) turm(q, u, 0, v, R, h, 0x4a5568, 3.4); }); } }
    // Nibelungenhalle: Höhleneingang mit Drachenkopf und leuchtenden Augen
    for (const [v, d] of [[14, -1], [16, 1]]) { const s = at(v) + d * .5, p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + .6; w.b.at(p.x, p.y, p.z, p.yaw, q => { q.add(G.ball(2.6, 14, 10), 0x3fae5a, 0, 11.6, 0, 0, 0, 0, 1.5, 1, 1.1); q.add(G.ball(1.6, 12, 9), 0x3fae5a, 0, 10.6, d * 2.4, 0, 0, 0, 1.3, .8, 1.3);
      for (const e of [-1, 1]) { q.kind = PAT.glow; q.add(G.ball(.55, 8, 6), 0xffc62e, e * 2, 12.8, d * 2.4); q.kind = 0; q.add(G.cone(.6, 3, 7), 0xf2e6c8, e * 2.8, 14.6, 0, 0, 0, -e * .5); }
      for (let i = -5; i <= 5; i++) q.add(G.cone(.34, 1.3, 6), W, i * .5, 9.5, d * 3.7, PI);
      q.kind = PAT.stone; for (let i = 0; i < 26; i++) { const a = i / 25 * PI; q.add(new THREE.IcosahedronGeometry(1.5 + r(), 0), i % 2 ? 0x8d8a86 : 0x79766f, Math.cos(a) * (W2 + 1.6), Math.sin(a) * 9.6, r() - .5, r() * 3, r() * 3, 0); } q.kind = 0; }); }
    // Winzerdorf am Start
    for (const e of [-1, 1]) reihe(w, .05, .95, e, 3, (w, x, z, a, o) => haus(w, x, z, a, { ...o, st: 2, laeden: LAEDEN }), 9);
    reihe(w, 21.05, 21.95, -1, 3, (w, x, z, a, o) => haus(w, x, z, a, { ...o, st: 2, laeden: LAEDEN }), 9);
    siebengebirge(w);
  },
  life(w) {
    const T = w.T, r = w.rnd, fein = w.q, at = w.at_;
    laternen(w, 26);
    zuschauer(w, [0, 100, 240, 360][fein]);
    // Weinberge in Zeilen neben den Haarnadeln
    { const L = [], max = [0, 500, 1300, 2400][fein]; for (let x = 50; x < 340 && L.length < max; x += 4.2) for (let z = 40; z > -190 && L.length < max; z -= 1.9) { const n = w.near(x, z); if (n.e < 2.5 || n.e > 34 || !w.free(x, z, .7, 1.2)) continue; const y = w.height(x, z); if (y < -.4 || Math.abs(y - n.y) > 9) continue; L.push([x, y - .1, z, .9 + r() * .25, r() * .5]); }
      w.scatter(weinstock(), MAT, L, false); }
    drache(w);
    schiffe(w, []);
    // Schiffe auf dem Rhein fahren hier längs der Strecke
    for (let i = 0; i < 4; i++) { const x = UFER - 30 - (i % 2) * 34, v = (i % 2 ? -1 : 1) * (4 + i); w.mover(k => { k.add(G.rbox(5.4, 2.2, 24 + i * 4, .7), [0x1f4f8a, RED, 0xf4f4f4, DARK][i], 0, .5, 0); k.add(G.rbox(5.6, .4, 23 + i * 4, .2), W, 0, 1.7, 0); k.add(G.rbox(4.2, 2.2, 14, .4), W, 0, 3, 0); for (let c = -6; c <= 6; c += 2) for (const e of [-1, 1]) k.add(G.box(.1, 1, 1.2), GLAS, e * 2.15, 3.2, c); k.add(G.cyl(.6, .8, 2.4, 10), RED, 0, 5, -4); }, (m, t) => m.position.set(x, w.th.water + .2, mod(t * v + i * 190, 800) - 520)); }
    ballons(w, [[-200, -100], [380, -40], [120, -420], [-160, -320]], 95);
  },
};

export const LANDS = { nrw: zeche, nrw2: dom, nrw3: fels };
