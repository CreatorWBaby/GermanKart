// Gartenzwerg, Umleitungsschild, Kuckucksuhr, Kaffee und Strafzettel: als Bild in der Anzeige, auf der Strecke und am Kart.
import * as THREE from 'three';
import { G, Build, FIG, PAT } from './gfx.js';

const PI = Math.PI, WHITE = 0xffffff, GOLD = 0xffc62e, STEEL = 0x9fb0c2, INK = 0x23222e, SKIN = 0xffc9a0, OAK = 0x9c6433, OAK2 = 0x6d4122;

/* ---------- Gartenzwerg ---------- */
function rumpf(b) {
  const RED = 0xe0301e, JACKE = 0x2b62c4, BART = 0xf7f4ee;
  b.as(PAT.cloth, () => {
    b.add(G.caps(.29, .2), JACKE, 0, .62, 0, 0, 0, 0, 1.08, 1, .95); b.add(G.cyl(.31, .37, .2, 24), JACKE, 0, .42, 0); b.add(G.tor(.365, .03, 8, 28), 0x214d9c, 0, .33, 0, PI / 2);
    // Zipfelmütze mit Knick, die Krempe ist umgeschlagen
    b.add(G.cyl(.2, .34, .3, 26), RED, 0, 1.24, -.02, -.1); b.add(G.cyl(.1, .2, .28, 22), RED, 0, 1.5, -.075, -.3); b.add(G.cone(.1, .3, 18), RED, 0, 1.68, -.19, -.95); b.add(G.ball(.06, 14, 10), 0xffe9b0, 0, 1.77, -.33);
    b.add(G.tor(.325, .055, 10, 30), 0xc22416, 0, 1.13, 0, PI / 2 - .1);
    for (const s of [-1, 1]) { b.add(G.caps(.095, .24), JACKE, s * .36, .74, .1, 1.0, 0, s * .55); b.add(G.tor(.095, .028, 8, 18), 0x214d9c, s * .43, .72, .24, .5, s * .5); }
  });
  b.add(G.tor(.325, .042, 8, 28), 0x5a3420, 0, .5, 0, PI / 2); b.add(G.rbox(.13, .11, .04, .02), GOLD, 0, .5, .335); b.add(G.rbox(.07, .055, .05, .012), 0x5a3420, 0, .5, .34);
  b.add(G.ball(.3, 26, 18), SKIN, 0, 1.0, .02, 0, 0, 0, 1, .9, .95); for (const s of [-1, 1]) { b.add(G.ball(.075, 14, 10), SKIN, s * .3, 1.0, 0, 0, 0, 0, .6, 1, .9); b.add(G.ball(.075, 14, 10), 0xff9a86, s * .165, .985, .235, 0, s * .5, 0, 1, .75, .4); }
  b.as(PAT.hair, () => {                                                 // Rauschebart aus vielen Strähnen
    b.add(G.ball(.25, 22, 16), BART, 0, .8, .15, .25, 0, 0, 1.12, 1.1, .72);
    for (let i = -3; i <= 3; i++) { b.add(G.caps(.055, .24 - Math.abs(i) * .03, 10), BART, i * .072, .7 + Math.abs(i) * .035, .3 - Math.abs(i) * .025, .12, 0, i * .13); b.add(G.caps(.045, .16, 10), BART, i * .06, .57 + Math.abs(i) * .05, .28 - Math.abs(i) * .02, .3, 0, i * .1); }
    for (const s of [-1, 1]) { b.add(G.caps(.055, .15, 10), BART, s * .1, .925, .3, 0, 0, s * 1.15); b.add(G.caps(.036, .11, 8), 0xe9e4da, s * .115, 1.115, .285, 0, s * .2, PI / 2 + s * .42); }
  });
  b.add(G.ball(.095, 18, 12), 0xff9f7e, 0, .985, .325, 0, 0, 0, 1.1, 1, 1); b.add(G.ball(.05, 12, 8), 0x7a2a22, 0, .87, .315, 0, 0, 0, 1.3, .6, .5);
  for (const s of [-1, 1]) { b.add(G.ball(.062, 16, 12), WHITE, s * .11, 1.05, .27, 0, s * .3, 0, 1, 1.2, .6); b.add(G.ball(.034, 12, 8), INK, s * .1, 1.045, .305, 0, 0, 0, 1, 1.2, .5); b.add(G.ball(.1, 14, 10), 0xf4f1ea, s * .455, .7, .3); b.add(G.caps(.034, .06, 8), 0xf4f1ea, s * .4, .76, .34, .4, 0, s * -.6); }
}
function bein(b) { b.as(PAT.cloth, () => b.add(G.caps(.1, .12), 0x7a5a34, 0, -.1, 0)); b.add(G.rbox(.2, .16, .34, .075), 0x4a2c1c, 0, -.28, .06); b.add(G.cyl(.115, .125, .12, 16), 0x5a3826, 0, -.19, 0); b.add(G.rbox(.21, .045, .35, .02), 0x2c1a12, 0, -.35, .06); }
export function zwergBild(b) { b.at(0, -.9, 0, -.45, q => { rumpf(q); for (const s of [-1, 1]) q.at(s * .15, .33, s * .1, 0, bein); }, .98); }
// Läufer mit eigenen Beinen. run(t) bewegt sie
export function zwerg() {
  const root = new THREE.Group(), in_ = new THREE.Group(), b = new Build(); rumpf(b); in_.add(b.figure(.03)); root.add(in_);
  const legs = [-1, 1].map(s => { const c = new Build(); bein(c); const m = c.figure(.03); m.position.set(s * .15, .36, 0); in_.add(m); return m; });
  return { root, in_, legs };
}

/* ---------- Umleitungsschild ---------- */
// Buchstaben aus Strichen: [x0, y0, x1, y1] in einem Feld von 1 mal 1.4
const SCHRIFT = { 1: [[.45, 0, .45, 1.4], [.12, 1.08, .45, 1.4]], 2: [[.02, 1.1, .2, 1.36], [.2, 1.4, .62, 1.4], [.62, 1.4, .8, 1.02], [.8, 1.02, .04, .02], [0, 0, .84, 0]], 3: [[.02, 1.4, .8, 1.4], [.8, 1.4, .38, .82], [.38, .82, .8, .48], [.8, .48, .62, .04], [.62, 0, .18, 0], [.18, 0, 0, .24]], U: [[0, 1.4, 0, .2], [0, .1, .8, .1], [.8, .2, .8, 1.4]], M: [[0, 0, 0, 1.4], [0, 1.4, .45, .6], [.45, .6, .9, 1.4], [.9, 1.4, .9, 0]], L: [[0, 1.4, 0, 0], [0, 0, .7, 0]], E: [[0, 0, 0, 1.4], [0, 1.4, .7, 1.4], [0, .7, .6, .7], [0, 0, .7, 0]], I: [[.1, 0, .1, 1.4]], T: [[0, 1.4, .8, 1.4], [.4, 1.4, .4, 0]], N: [[0, 0, 0, 1.4], [0, 1.4, .8, 0], [.8, 0, .8, 1.4]], G: [[.8, 1.25, .1, 1.4], [0, 1.3, 0, .1], [0, 0, .8, 0], [.8, 0, .8, .65], [.8, .65, .45, .65]] };
export function schrift(b, text, x, y, z, k, color, dick = .17) {
  const breite = { M: 1.25, I: .5, T: 1.1 }, w = [...text].reduce((s, c) => s + (breite[c] ?? 1.12), 0); let u = -w / 2;
  for (const c of text) { for (const [a, e, f, h] of SCHRIFT[c]) { const l = Math.hypot(f - a, h - e); b.add(G.box(1, 1, 1), color, x + (u + (a + f) / 2) * k, y + ((e + h) / 2 - .7) * k, z, 0, 0, Math.atan2(h - e, f - a), (l + dick) * k, dick * k, .012); } u += breite[c] ?? 1.12; }
}
function tafel(b) {
  const GELB = 0xffcf14; b.as(PAT.gloss, () => { b.add(G.rbox(1.36, .92, .07, .035), INK, 0, 0, 0); b.add(G.rbox(1.27, .83, .085, .035), GELB, 0, 0, 0); }); b.add(G.rbox(1.3, .86, .03, .012), 0x8c97a8, 0, 0, -.045);
  { const z = .048; schrift(b, 'UMLEITUNG', 0, .255, z, .118, INK); b.add(G.box(.62, .12, .014), INK, -.02, -.02, z); b.add(G.box(.12, .26, .014), INK, .29, -.13, z); b.add(G.box(.34, .12, .014), INK, .18, -.26, z); b.add(G.prism(.36, .28, .014), INK, -.32, -.02, z - .007, 0, 0, PI / 2); }
}
export function schildBild(b) { b.at(0, .1, 0, -.35, q => { tafel(q); for (const s of [-1, 1]) q.add(G.cyl(.04, .04, .75, 10), STEEL, s * .42, -.68, -.02); q.add(G.rbox(1.25, .1, .34, .04), 0xe2571c, 0, -.98, 0); }, 1.12); }
export function schildSteht(b) { tafel2(b, 1.12); }
function tafel2(b, y) { b.at(0, y, 0, 0, tafel); b.at(0, y, -.01, PI, q => { q.add(G.rbox(1.27, .83, .05, .02), 0xffcf14, 0, 0, .03); q.at(0, 0, .02, 0, tafel); }); for (const s of [-1, 1]) { b.add(G.cyl(.04, .04, 1.2, 10), STEEL, s * .44, .6, 0); b.add(G.rbox(.5, .14, .42, .05), 0xe2571c, s * .44, .07, 0); b.add(G.rbox(.42, .05, .43, .02), WHITE, s * .44, .1, 0); } b.add(G.ball(.09, 14, 10), 0xffa01e, -.5, y + .52, 0); b.add(G.ball(.09, 14, 10), 0xffa01e, .5, y + .52, 0); }

/* ---------- Kuckucksuhr ---------- */
function haus(b) {
  const BLATT = 0x4f8f3a;
  b.as(PAT.wood, () => {
    b.add(G.rbox(.86, .82, .42, .04), OAK, 0, 0, 0); b.add(G.prism(.86, .36, .4), OAK, 0, .4, -.2);
    for (const s of [-1, 1]) { b.add(G.rbox(.74, .09, .6, .03), OAK2, s * .29, .6, .02, 0, 0, -s * .7); b.add(G.rbox(.09, .84, .1, .02), OAK2, s * .42, -.02, .2); }
    b.add(G.rbox(.98, .09, .5, .03), OAK2, 0, -.43, .02);
  });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) b.add(G.ball(.1, 12, 8), i % 2 ? 0x6bab4a : BLATT, s * (.12 + i * .17), .8 - i * .16, .3, 0, 0, s * -.8, 1.35, .6, .35);
  b.add(G.ball(.07, 12, 8), 0xe0301e, 0, .88, .32); b.add(G.ball(.05, 10, 8), 0xe0301e, .09, .82, .33);
  b.add(G.cyl(.29, .29, .05, 32), OAK2, 0, -.12, .22, PI / 2); b.add(G.cyl(.255, .255, .06, 32), 0xfff6e2, 0, -.12, .225, PI / 2);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; b.add(G.box(.022, i % 3 ? .045 : .075, .012), INK, Math.sin(a) * .205, -.12 + Math.cos(a) * .205, .26, 0, 0, -a); }
  b.add(G.rbox(.26, .25, .04, .015), 0x3a2114, 0, .37, .2);
  for (const [x, l] of [[-.17, .34], [.17, .5]]) { b.add(G.cyl(.012, .012, l, 6), GOLD, x, -.47 - l / 2, .05); for (let i = 0; i < 4; i++) b.add(G.ball(.075 - i * .012, 12, 8), i % 2 ? 0x7a4a26 : 0x8f5a30, x, -.5 - l - i * .055, .05, 0, 0, 0, 1, .7, 1); }
}
const zeiger = b => { b.add(G.box(.03, .2, .014), INK, 0, .08, 0); b.add(G.ball(.026, 10, 8), GOLD, 0, 0, .005); };
function kuckuck(b) { b.add(G.ball(.1, 16, 12), 0x3f8fd0, 0, 0, .06, 0, 0, 0, .9, 1, 1.2); b.add(G.ball(.075, 14, 10), 0x57a8e6, 0, .1, .15); b.add(G.cone(.035, .11, 10), 0xffa01e, 0, .095, .255, PI / 2); for (const s of [-1, 1]) { b.add(G.ball(.024, 10, 8), WHITE, s * .042, .13, .2); b.add(G.ball(.013, 8, 6), INK, s * .046, .13, .22); b.add(G.ball(.07, 10, 8), 0x2f6fb0, s * .09, 0, .03, 0, 0, s * .5, .35, .7, 1.2); } }
export function uhrBild(b) { b.at(0, .1, 0, -.35, q => { haus(q); q.at(0, .34, .24, 0, kuckuck); q.add(G.box(.03, .2, .014), INK, .06, -.07, .27, 0, 0, -1); q.add(G.box(.034, .14, .014), INK, -.03, -.06, .27, 0, 0, .5); q.add(G.ball(.028, 10, 8), GOLD, 0, -.12, .275); }, 1.08); }
export function uhr() {
  const root = new THREE.Group(), b = new Build(), z = new Build(), v = new Build(), z2 = new Build(); haus(b); zeiger(z); zeiger(z2); kuckuck(v); root.add(b.figure(.03));
  const hand = new THREE.Mesh(z.geo(), FIG), hand2 = new THREE.Mesh(z2.geo(), FIG), vogel = new THREE.Mesh(v.geo(), FIG); hand.position.set(0, -.12, .27); hand2.position.set(0, -.12, .265); hand2.scale.y = .7; vogel.position.set(0, .34, .1); root.add(hand, hand2, vogel);
  return { root, hand, hand2, vogel };
}

/* ---------- Kaffee to go ---------- */
export function kaffeeBild(b) {
  b.at(0, -.02, 0, .3, q => {
    q.add(G.cyl(.4, .3, 1.02, 32), 0xfbf6ea, 0, -.12, 0); q.as(PAT.cloth, () => q.add(G.cyl(.392, .345, .46, 32), 0xb5743a, 0, -.12, 0)); for (const y of [.11, -.35]) q.add(G.tor(y > 0 ? .394 : .344, .014, 6, 32), 0x8a5426, 0, y, 0, PI / 2);
    q.as(PAT.gloss, () => { q.add(G.cyl(.43, .435, .1, 32), 0x3a2418, 0, .42, 0); q.add(G.cyl(.35, .4, .11, 32), 0x3a2418, 0, .52, 0); q.add(G.cyl(.36, .36, .03, 32), 0x4c3122, 0, .58, 0); q.add(G.rbox(.14, .03, .06, .012), 0x1c100a, 0, .597, .24); });
    q.add(G.ball(.15, 20, 14), 0x4a2a16, 0, -.12, .355, -.06, 0, .5, .74, 1.1, .4); q.add(G.caps(.014, .2, 6), 0xf3d9b0, 0, -.12, .418, -.06, 0, .5);
    // drei Dampfkringel
    for (const [x, h, s] of [[-.16, .2, 1], [.02, .3, -1], [.19, .18, 1]]) { q.add(G.tor(.075, .026, 8, 14, PI), 0xffffff, x, .72 + h * .3, 0, 0, 0, s * PI / 2); q.add(G.tor(.075, .026, 8, 14, PI), 0xffffff, x, .87 + h * .3, 0, 0, 0, -s * PI / 2); }
  }, .98);
}

/* ---------- Strafzettel ---------- */
function blatt(b, w = 1, h = 1.36) {
  // leicht gewellt, mit Kopfzeile, Zeilen, Betrag und Stempel
  const N = 8, B = y => .07 * Math.sin(y * 3.2) + .04 * y * y, P = (x, y, z = 0) => [x, y, B(y) + z];
  for (let i = 0; i < N; i++) { const a = -h / 2 + i * h / N, e = a + h / N; b.quad(P(-w / 2, a), P(w / 2, a), P(w / 2, e), P(-w / 2, e), 0xfffdf4); b.quad(P(w / 2, a, -.02), P(-w / 2, a, -.02), P(-w / 2, e, -.02), P(w / 2, e, -.02), 0xf1ead6); }
  const bar = (x, y, l, d, c) => b.quad(P(x, y - d / 2, .012), P(x + l, y - d / 2, .012), P(x + l, y + d / 2, .012), P(x, y + d / 2, .012), c);
  bar(-.42, .53, .84, .15, 0xd8302a); for (let i = 0; i < 5; i++) { bar(-.38, .34 - i * .115, [.76, .62, .7, .5, .34][i], .04, 0x59606e); } bar(-.38, -.36, .3, .045, INK); bar(-.38, -.5, .22, .045, INK);
  const y = -.4, z = B(y) + .02; b.add(G.tor(.19, .025, 8, 28), 0xd8302a, .2, y, z, .1, 0, -.2); b.add(G.box(.25, .06, .012), 0xd8302a, .2, y, z, .1, 0, -.25); b.add(G.box(.16, .035, .012), 0xd8302a, .2, y + .085, z, .1, 0, -.25); b.add(G.box(.16, .035, .012), 0xd8302a, .2, y - .085, z, .1, 0, -.25);
}
export function zettelBild(b) { blatt(b, 1.06, 1.44); b.add(G.caps(.06, .72, 12), 0x2166d1, .52, .1, .34, 0, 0, -.5); b.add(G.cone(.06, .16, 12), GOLD, .285, -.33, .34, 0, 0, PI - .5); b.add(G.cyl(.065, .065, .12, 14), GOLD, .68, .4, .34, 0, 0, -.5); }
export function zettel() { const b = new Build(); blatt(b); const m = new THREE.Mesh(b.geo(), FIG); m.castShadow = true; return m; }

/* ---------- Brezel ---------- */
export function brezel(b) { const c = 0xb8641f, d = 0xd98a35; b.add(G.tor(.33, .12, 10, 22, 4.4), c, -.3, .12, 0, 0, 0, .55); b.add(G.tor(.33, .12, 10, 22, 4.4), c, .3, .12, 0, 0, 0, -1.8); b.add(G.caps(.12, .62, 12), c, -.12, -.25, .05, 0, 0, .75); b.add(G.caps(.12, .62, 12), c, .12, -.25, -.05, 0, 0, -.75); b.add(G.ball(.16, 14, 10), d, 0, -.2, .02); for (let i = 0; i < 12; i++) b.add(G.box(.06, .06, .05), WHITE, Math.cos(i * 1.7) * .32 + (i % 2 ? .3 : -.3), .12 + Math.sin(i * 1.7) * .32, .11, i, i); }

// SPX Coin: goldene Münze mit dickem Rand, auf beiden Seiten das Spielzeichen als Relief
const SPX = [[0xffffff, [[645, 130], [632, 110], [590, 92], [500, 74], [367, 67], [250, 82], [170, 135], [130, 205], [121, 275], [135, 340], [180, 405], [250, 448], [325, 480], [380, 503], [396, 526], [385, 547], [340, 556], [270, 546], [210, 526], [150, 507], [130, 525], [113, 575], [100, 668], [115, 690], [180, 716], [270, 735], [380, 742], [500, 728], [590, 690], [640, 625], [659, 545], [640, 460], [590, 393], [520, 352], [455, 329], [400, 308], [385, 287], [398, 266], [455, 258], [520, 270], [579, 293], [605, 270], [632, 205]]],
  [0xffffff, [[708, 110], [725, 92], [780, 77], [870, 70], [975, 67], [1100, 73], [1190, 90], [1262, 143], [1290, 205], [1303, 305], [1290, 415], [1262, 485], [1205, 538], [1110, 562], [1000, 568], [966, 567], [966, 708], [940, 720], [880, 730], [795, 734], [730, 731], [708, 710]], [[966, 223], [1000, 223], [1020, 230], [1037, 265], [1042, 318], [1035, 375], [1018, 406], [995, 413], [966, 413]]],
  [0xff7a00, [[1340, 125], [1355, 108], [1410, 88], [1505, 77], [1570, 86], [1612, 108], [1620, 125], [1655, 285], [1661, 285], [1686, 122], [1730, 98], [1790, 82], [1850, 77], [1920, 87], [1950, 108], [1957, 130], [1940, 190], [1890, 300], [1823, 432], [1910, 575], [1973, 688], [1965, 712], [1925, 728], [1860, 734], [1760, 728], [1705, 712], [1688, 690], [1650, 561], [1645, 561], [1616, 690], [1600, 715], [1560, 730], [1505, 734], [1400, 724], [1340, 708], [1324, 688], [1345, 640], [1478, 400], [1385, 220]]]];
export function muenzGeo() {
  const b = new Build(), m = 1.2 / 1933, v = ([x, y]) => new THREE.Vector2((x - 1036) * m, (405 - y) * m), form = (L, loch) => { const s = new THREE.Shape(L.map(v)); if (loch) s.holes.push(new THREE.Path(loch.map(v))); return s; };
  b.kind = PAT.metal; b.add(G.cyl(.8, .8, .16, 48), 0xffb818, 0, 0, 0, PI / 2); b.add(G.tor(.77, .085, 12, 48), 0xffd650, 0, 0, 0); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; b.add(G.box(.03, .03, .11), 0xd98a0c, Math.cos(a) * .846, Math.sin(a) * .846, 0, 0, 0, a - PI / 2); } b.kind = 0;
  b.as(PAT.gloss, () => { for (const e of [0, PI]) b.at(0, 0, 0, e, q => { q.add(G.cyl(.655, .655, .03, 48), 0x0c1430, 0, 0, .082, PI / 2); q.add(G.tor(.665, .024, 8, 48), 0xffe27a, 0, 0, .09); for (const [c, L, loch] of SPX) { q.add(new THREE.ExtrudeGeometry(form(L), { depth: .02, bevelEnabled: true, bevelThickness: .008, bevelSize: .036, bevelSegments: 1, curveSegments: 1 }), 0x141b3c, 0, 0, .078); q.add(new THREE.ExtrudeGeometry(form(L, loch), { depth: .03, bevelEnabled: true, bevelThickness: .01, bevelSize: .002, bevelSegments: 1, curveSegments: 1 }), c, 0, 0, .1); } }); });
  return b.geo();
}
