// Kulissen des Bayern-Cups. Hier: Volksfest in München mit Altstadt, Eisbach, Holzachterbahn und Festwiese.
// Aufbau wie in lands2.js. Alles ist aus eigenen Formen gebaut: Häuser mit Tiefe, Läden, Blumen, Leute und Buden.
import * as THREE from 'three';
import { G, Build, MAT, SWAY, CROWD, PAT, toon, setFine, fine } from './gfx.js';
import { sample, place, mod, clamp } from './track.js';

const PI = Math.PI, W = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, STEEL = 0x9fb0c2, RED = 0xd93a32, BLAU = 0x2f6fd0, EISEN = 0x2f4a44, HOLZ = 0x8a5630, HOLZ2 = 0xc78a4e, STEIN = 0xe6dbc6, STEIN2 = 0xcdbfa2, GLAS = 0x35506b, LICHT = 0xffd98a;
const BLUETEN = [0xff4f6d, 0xffffff, 0xffcf1f, 0xe22b26, 0xc77bff, 0xff8a3a], HAUT = [0xffc9a0, 0xf2b184, 0xc98457, 0x8d5a3a], HAAR = [0x5a3018, 0xf3c64f, 0x1d1713, 0xb8482a, 0x8a5a30], BUNT = [RED, 0xffcf1f, BLAU, 0x37b34a, 0xff8a1f, 0xff6fa8];
const PUTZ = [0xf7d9a6, 0xf2b39a, 0xcfe4c4, 0xbdd6ee, 0xf8ecd2, 0xf3cbd6, 0xf5c56a, 0xe9e1f2];
const ring = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * PI * 2); };
function bild(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; }

/* ---------- Häuser mit Tiefe. Die Vorderseite liegt bei +z und zeigt zur Straße ---------- */
const bluete = (q, x, y, z, i, s = 1) => { q.add(G.cone(.1 * s, .14 * s, 5), BLUETEN[i % 6], x, y, z, .5, i, 0); q.add(G.ball(.04 * s, 4, 3), GOLD, x, y + .07 * s, z + .03); };
// Blumenkasten mit Laub, Blüten und Hängeranken
function kasten(q, x, y, z, br, i, fein) {
  q.add(G.box(br, .24, .3), HOLZ, x, y, z); q.add(G.box(br + .04, .05, .34), HOLZ2, x, y + .13, z);
  const n = Math.round(br / (fein > 2 ? .17 : .3));
  for (let k = 0; k < n; k++) { const u = x - br / 2 + (k + .5) * br / n; q.add(G.ball(.13, 5, 4), k % 2 ? 0x3aa14d : 0x56c64c, u, y + .19, z + .02); bluete(q, u + (k % 3 - 1) * .04, y + .3 + (k % 2) * .08, z + .08, i + (k / 3 | 0), 1.15); if (fein > 2 && k % 3 === 0) for (let j = 1; j < 4; j++) q.add(G.ball(.06, 4, 3), 0x44ab3f, u + Math.sin(j * 2 + k) * .05, y - j * .13, z + .18); }
}
function fenster(q, x, y, z, br, ho, putz, r, fein, o = {}) {
  const an = r() < .3;
  if (an) q.kind = PAT.glow; q.add(G.box(br, ho, .06), an ? LICHT : GLAS, x, y, z + .02); q.kind = 0;
  if (fein > 0) for (const e of [-1, 1]) q.tri([x + e * br * .48, y + ho * .48, z + .06], [x + e * br * .1, y + ho * .48, z + .06], [x + e * br * .48, y - ho * .2, z + .06], e < 0 ? 0xfff6e2 : 0xf1e6cf), q.tri([x + e * br * .48, y - ho * .2, z + .06], [x + e * br * .1, y + ho * .48, z + .06], [x + e * br * .48, y + ho * .48, z + .06], 0xfff6e2);
  for (const e of [-1, 1]) { q.add(G.box(.14, ho + .2, .22), W, x + e * (br / 2 + .05), y, z + .08); q.add(G.box(br + .3, .13, .24), W, x, y + e * (ho / 2 + .06), z + .08); }
  q.add(G.box(.08, ho, .1), W, x, y, z + .08); q.add(G.box(br, .08, .1), W, x, y + ho * .18, z + .08);
  q.add(G.box(br + .55, .14, .44), STEIN, x, y - ho / 2 - .17, z + .18);
  if (o.giebel === 1) { q.add(G.box(br + .6, .14, .34), STEIN, x, y + ho / 2 + .26, z + .14); q.add(G.prism(br + .6, .34, .3), STEIN, x, y + ho / 2 + .32, z + .12); }
  else if (o.giebel === 2) q.add(G.tor(br / 2 + .12, .09, 5, 14, PI), STEIN, x, y + ho / 2 + .12, z + .13);
  else { q.add(G.box(br + .5, .2, .3), STEIN, x, y + ho / 2 + .24, z + .12); q.add(G.box(.22, .34, .34), STEIN2, x, y + ho / 2 + .24, z + .13); }
  if (o.laden) for (const e of [-1, 1]) { const u = x + e * (br / 2 + .42); q.add(G.box(.55, ho + .1, .09), o.laden, u, y, z + .1); if (fein > 1) for (let k = -3; k <= 3; k++) q.add(G.box(.44, .05, .03), 0xf1e6cf, u, y + k * ho / 8, z + .16); }
}
// Eisengeländer mit Stäben und geschwungenem Handlauf
function gelaender(q, x, y, z, br, tief, fein) {
  q.add(G.box(br, .07, .07), EISEN, x, y + .9, z + tief); q.add(G.box(br, .05, .05), EISEN, x, y + .12, z + tief);
  const n = Math.round(br / (fein > 2 ? .2 : .45)); for (let k = 0; k <= n; k++) q.add(G.box(.04, .86, .04), EISEN, x - br / 2 + k * br / n, y + .47, z + tief);
  if (fein > 2) for (let k = 0; k < Math.round(br / .7); k++) q.add(G.tor(.2, .025, 4, 10), EISEN, x - br / 2 + .4 + k * .7, y + .5, z + tief);
  for (const e of [-1, 1]) { q.add(G.box(.07, .07, tief), EISEN, x + e * br / 2, y + .9, z + tief / 2); for (let k = 1; k < 4; k++) q.add(G.box(.04, .86, .04), EISEN, x + e * br / 2, y + .47, z + k * tief / 4); }
}
const LAEDEN = [['Brezn Resi', '#8c3b1f'], ['Trachten Huber', '#1f5f46'], ['Café Isarblick', '#2b5fa8'], ['Spielzeug Zenzi', '#b3306a'], ['Metzgerei Loisl', '#a82a20'], ['Blumen Vroni', '#4b7a2a'], ['Uhren Wastl', '#3c3152'], ['Eisdiele Gustl', '#1f7fa8'], ['Bücher Lenz', '#6a4520'], ['Käse Alois', '#c07a10'], ['Kerzen Burgi', '#7a2f7f'], ['Hüte Ferdl', '#27505f']];
const MARKISE = [RED, BLAU, 0x2f8a46, 0xe0932a, 0x8a3a8a];
function haus(w, x, z, a, o = {}) {
  const r = w.rnd, fein = o.fern ? 0 : w.q, br = o.br ?? 12, tf = o.tf ?? 9, st = o.st ?? 3, FH = 3.2, eg = 4.1, H = eg + st * FH, putz = PUTZ[r() * PUTZ.length | 0], y = w.height(x, z) - .35, stil = r() * 4 | 0;
  const dach = [0xb4472e, 0x8a4a38, 0x5a6472, 0x3f8f78][r() * 4 | 0], laden = [0x2f6f4f, 0x35608f, 0x8a3a30, 0x6a4a2c][r() * 4 | 0], giebel = r() * 3 | 0, F = tf / 2;
  w.block(x, z, Math.max(br, tf) * .5);
  w.b.at(x, y, z, a, q => {
    q.add(G.box(br, H + 2, tf), putz, 0, H / 2 - 1, 0);
    // Sockel und Erdgeschoss aus Quadern
    q.add(G.box(br + .3, eg, .3), STEIN, 0, eg / 2, F); q.add(G.box(br + .44, .7, .5), 0x8d8496, 0, .35, F);
    for (let i = 1; i < 6; i++) q.add(G.box(br + .34, .05, .06), STEIN2, 0, .7 + i * .58, F + .14);
    for (const [yy, h, t] of [[eg, .22, .7], [eg + .2, .14, .9], [H - .1, .25, .8], [H + .14, .16, 1.05]]) q.add(G.box(br + t * .5, h, t), STEIN, 0, yy, F);
    if (fein > 1) for (let i = 0; i < br / .55; i++) q.add(G.box(.2, .24, .3), STEIN2, -br / 2 + .3 + i * .55, H - .34, F + .3);
    // Laden: zurückgesetzte Schaufenster mit Auslage, Tür, Markise und Schild
    const L = LAEDEN[r() * LAEDEN.length | 0], mk = MARKISE[r() * MARKISE.length | 0], tuer = r() < .5 ? -1 : 1, TX = tuer * (br / 2 - 1.3), SB = br - 3.6, SX = -tuer * 1.3;
    q.kind = PAT.glow; q.add(G.box(SB, 2.25, .1), 0xffe6b0, SX, 1.85, F + .17); q.kind = 0;
    for (let k = 0; k <= 3; k++) q.add(G.box(.14, 2.45, .2), laden, SX - SB / 2 + k * SB / 3, 1.85, F + .3);
    for (const yy of [.66, 2.55, 3.06]) q.add(G.box(SB + .2, .14, .26), laden, SX, yy, F + .3);
    q.add(G.box(SB + .3, .12, .6), HOLZ2, SX, .72, F + .4);
    if (fein > 0) for (let k = 0; k < SB / .5; k++) { const u = SX - SB / 2 + .3 + k * .5, c = BUNT[(k + giebel) % 6]; if (k % 3 === 0) q.add(G.tor(.15, .06, 5, 10), 0xc9872e, u, 1.05, F + .4); else if (k % 3 === 1) { q.add(G.cyl(.14, .1, .3, 8), c, u, .93, F + .4); q.add(G.ball(.13, 6, 5), BLUETEN[k % 6], u, 1.17, F + .4); } else q.add(G.box(.28, .34 + (k % 2) * .2, .2), c, u, .97, F + .38); }
    q.add(G.box(1.5, 2.9, .2), STEIN2, TX, 1.45, F + .2); q.add(G.box(1.15, 2.55, .2), laden, TX, 1.28, F + .27); q.add(G.box(.75, 1.1, .1), GLAS, TX, 1.85, F + .38); q.add(G.ball(.07, 6, 5), GOLD, TX - tuer * .4, 1.2, F + .42); q.add(G.box(1.8, .16, .6), STEIN2, TX, .1, F + .55);
    const n = Math.round(SB / .55); for (let k = 0; k < n; k++) { const u = SX - SB / 2 + (k + .5) * SB / n, c = k % 2 ? W : mk; q.add(G.box(SB / n, .08, 1.35), c, u, 3.2, F + .85, .42); q.add(G.box(SB / n * .92, .26, .05), c, u, 2.8, F + 1.47); }
    // Obergeschosse
    const sp = Math.max(2, Math.round(br / 2.9)), erker = o.erker ?? r() < .35, balk = 1 + (r() * Math.max(1, st - 1) | 0);
    for (let f = 0; f < st; f++) {
      const yy = eg + f * FH + 1.65;
      if (f) q.add(G.box(br + .16, .14, .2), STEIN, 0, eg + f * FH + .1, F + .06);
      for (let i = 0; i < sp; i++) { const u = (i + .5) * br / sp - br / 2, mitte = erker && i === (sp >> 1); if (mitte) continue; fenster(q, u, yy, F, 1.1, 1.75, putz, r, fein, { giebel, laden: br / sp > 3 ? laden : 0 }); if (f !== balk && r() < .55 && fein) kasten(q, u, yy - 1.2, F + .46, 1.35, i + f, fein); }
      if (f === balk && !erker) { q.add(G.box(br * .72, .2, 1.15), STEIN, 0, yy - 1.2, F + .55); for (let k = -2; k <= 2; k++) q.add(G.box(.22, .5, .6), STEIN2, k * br * .17, yy - 1.5, F + .3); gelaender(q, 0, yy - 1.12, F, br * .7, 1.05, fein); for (let k = -2; k <= 2; k += 2) kasten(q, k * br * .14, yy - .12, F + 1.12, 1.1, k + 4, fein); }
    }
    if (erker) { const u = (((sp >> 1) + .5) * br / sp) - br / 2, h = st * FH - .5; q.add(G.box(2.2, h, 1), putz, u, eg + h / 2 + .2, F + .4); q.add(G.cyl(1.5, .3, 1, 8), STEIN, u, eg - .25, F + .35, 0, PI / 8); for (let f = 0; f < st; f++) { fenster(q, u, eg + f * FH + 1.65, F + .92, 1.15, 1.75, putz, r, fein, { giebel: 0 }); q.add(G.box(2.45, .16, 1.2), STEIN, u, eg + f * FH + .15, F + .42); } q.add(G.cone(1.75, 2.2, 8), dach, u, eg + h + 1.3, F + .4); q.add(G.ball(.17, 6, 5), GOLD, u, eg + h + 2.55, F + .4); }
    // Ecksteine, Fallrohr, Seiten- und Rückfenster
    for (let i = 0; i < (H - eg) / .5; i++) for (const e of [-1, 1]) q.add(G.box(i % 2 ? .5 : .72, .42, .12), STEIN, e * (br / 2 - (i % 2 ? .25 : .36)), eg + .5 + i * .5, F + .02);
    q.add(G.cyl(.09, .09, H, 6), 0x7d8a99, br / 2 - .9, H / 2, F + .2);
    for (let f = 0; f < st; f++) { const yy = eg + f * FH + 1.65; for (const e of [-1, 1]) for (const zz of [-tf / 4, tf / 4]) { q.add(G.box(.14, 1.8, 1.25), W, e * br / 2, yy, zz); q.add(G.box(.2, 1.55, 1), GLAS, e * br / 2, yy, zz); } for (let i = 0; i < sp; i++) { const u = (i + .5) * br / sp - br / 2; q.add(G.box(1.25, 1.85, .1), W, u, yy, -F); q.add(G.box(1.05, 1.65, .16), GLAS, u, yy, -F); } }
    // Dach: Treppengiebel, Walmdach mit Gauben oder Satteldach
    if (stil === 0) { for (let i = 0; i < 4; i++) { const b2 = br * (1 - i * .23); q.add(G.box(b2, 1.1, .5), putz, 0, H + .75 + i * 1.1, F - .25); q.add(G.box(b2 + .3, .18, .75), STEIN, 0, H + 1.36 + i * 1.1, F - .22); } q.add(G.ball(.3, 8, 6), GOLD, 0, H + 5.1, F - .25); q.add(G.cyl(.65, .65, .2, 16), W, 0, H + 1.9, F + .02, PI / 2); q.add(G.tor(.65, .09, 6, 18), STEIN2, 0, H + 1.9, F + .12); q.add(G.prism(br - .7, br * .34, tf - .6), dach, 0, H + .15, -.3); }
    else { const hd = stil === 1 ? tf * .62 : tf * .48; q.add(G.prism(tf + .9, hd, br + .5), dach, 0, H + .2, 0, 0, PI / 2); q.add(G.box(br + .7, .2, .3), 0x8a4a38, 0, H + hd + .2, 0);
      for (const u of br > 10 ? [-br * .26, br * .26] : [0]) { q.add(G.box(1.5, 1.5, 1.7), putz, u, H + 1.3, tf * .28); fenster(q, u, H + 1.35, tf * .28 + .86, .8, .9, putz, r, 1, { giebel: 1 }); q.add(G.prism(1.95, .8, 2), dach, u, H + 2.15, tf * .28); }
      q.add(G.box(.85, 2.4, .85), 0xa4523c, br * .36, H + hd * .75, -tf * .1); q.add(G.box(1.05, .22, 1.05), STEIN2, br * .36, H + hd * .75 + 1.25, -tf * .1); }
  });
  const nx = Math.sin(a), nz = Math.cos(a), L = LAEDEN[(Math.abs(Math.round(x * 3 + z * 7))) % LAEDEN.length];
  w.tafel(L[0], x + nx * (F + .5), y + 3.72, z + nz * (F + .5), a, br * .62, .72, L[1]);
}

/* ---------- Straßenschmuck ---------- */
// Gusseiserne Laterne mit zwei Lampen, Blumenampeln und Fähnchen
function laterne() {
  const k = new Build(); k.add(G.lathe([[.34, 0], [.3, .25], [.17, .45], [.13, .9], [.09, 3.9], [.12, 4.1], [.06, 4.5]], 10), EISEN, 0, 0, 0);
  for (const e of [-1, 1]) { k.add(G.tor(.5, .045, 5, 14, PI), EISEN, e * .5, 4.2, 0); k.add(G.cyl(.14, .24, .45, 6), EISEN, e * 1, 4.12, 0); k.kind = PAT.glow; k.add(G.cyl(.2, .12, .36, 6), LICHT, e * 1, 3.8, 0); k.kind = 0; k.add(G.cyl(.02, .02, .5, 4), EISEN, e * .5, 3.55, 0); k.add(G.dome(.34, 10), HOLZ, e * .5, 3.3, 0, PI); for (let i = 0; i < 9; i++) { k.add(G.ball(.13, 5, 4), 0x44ab3f, e * .5 + Math.cos(i * 2.3) * .26, 3.32 + (i % 2) * .08, Math.sin(i * 2.3) * .26); bluete(k, e * .5 + Math.cos(i * 1.4) * .27, 3.46 + (i % 3) * .06, Math.sin(i * 1.4) * .27, i + e, 1.2); } }
  k.add(G.ball(.16, 8, 6), GOLD, 0, 4.62, 0); return k.geo();
}
function pflanzkuebel(n) {
  const k = new Build(); k.kind = PAT.wood; k.add(G.rbox(1.9, .55, .6, .05, 1), HOLZ2, 0, .28, 0); k.kind = 0; for (const y of [.1, .48]) k.add(G.box(1.96, .09, .66), HOLZ, 0, y, 0);
  for (let i = 0; i < n; i++) { const u = -.8 + i * 1.6 / (n - 1); k.add(G.cyl(.02, .025, .55, 4), 0x3f9a3a, u, .8, (i % 2) * .16 - .08); const c = BLUETEN[(i * 5 + 1) % 6], zz = (i % 2) * .16 - .08; k.add(G.dome(.14, 8), c, u, 1.14, zz, PI); for (let j = 0; j < 5; j++) k.add(G.cone(.06, .2, 4), c, u + Math.cos(j * 1.257) * .1, 1.2, zz + Math.sin(j * 1.257) * .1); k.add(G.ball(.16, 6, 4), 0x44ab3f, u, .62, 0, 0, 0, 0, 1, .7, 1); }
  return k.geo();
}
// Besucher in Tracht: Lederhose mit Trägern oder Dirndl mit Schürze
function mensch(i) {
  const k = new Build(), haut = HAUT[i % 4], haar = HAAR[i % 5], dirndl = i % 2, c = [RED, 0x2f8a5a, BLAU, 0x8a3a8a, 0xb8432f, 0x27505f][i % 6];
  for (const e of [-1, 1]) { k.add(G.caps(.09, .34, 7), dirndl ? haut : haut, e * .12, .36, 0); k.add(G.rbox(.16, .12, .3, .04, 1), 0x4a2c1c, e * .12, .06, .04); k.add(G.cyl(.1, .1, .22, 7), W, e * .12, .24, 0); k.add(G.caps(.085, .3, 7), W, e * .34, 1.24, 0, 0, 0, e * -.5); k.add(G.caps(.06, .26, 6), haut, e * .47, 1.02, .05, -.4, 0, e * -.2); k.add(G.ball(.03, 5, 4), 0x1c1c28, e * .09, 1.67, .235); }
  if (dirndl) { k.add(G.cyl(.21, .46, .66, 14), c, 0, .77, 0); k.add(G.cyl(.215, .4, .6, 14, true), W, 0, .76, .07, 0, 0, 0, .7, 1, 1); k.add(G.caps(.2, .24, 10), c, 0, 1.18, 0); k.add(G.ball(.14, 8, 6), W, 0, 1.3, .1, 0, 0, 0, 1.3, .7, .8); k.add(G.tor(.2, .035, 5, 14), 0xffd24a, 0, 1.06, 0, PI / 2); for (const e of [-1, 1]) for (let j = 0; j < 4; j++) k.add(G.ball(.085 - j * .008, 6, 5), haar, e * (.25 + j * .015), 1.55 - j * .12, .02); }
  else { k.add(G.cyl(.24, .26, .36, 12), 0x6a4520, 0, .72, 0); k.add(G.caps(.23, .36, 10), i % 4 ? W : 0xe8f0fa, 0, 1.12, 0); for (const e of [-1, 1]) k.add(G.box(.07, .66, .05), 0x6a4520, e * .11, 1.13, .22); k.add(G.box(.3, .08, .05), 0x6a4520, 0, 1.15, .23); k.add(G.ball(.035, 5, 4), GOLD, 0, .88, .26); }
  k.add(G.ball(.25, 14, 11), haut, 0, 1.64, 0); k.add(G.ball(.05, 6, 5), haut, 0, 1.6, .25); k.add(G.tor(.07, .016, 4, 10, PI), 0x8a2a2a, 0, 1.55, .22, 0, 0, PI); k.add(G.dome(.27, 14), haar, 0, 1.68, -.03, -.3);
  if (!dirndl && i % 4 === 0) { k.add(G.cyl(.3, .32, .05, 14), 0x2f5a3a, 0, 1.86, 0); k.add(G.cyl(.18, .24, .24, 12), 0x2f5a3a, 0, 1.98, 0); k.add(G.cone(.05, .35, 5), W, .2, 2.1, 0, 0, 0, -.5); }
  if (i % 3 === 0) { k.add(G.cyl(.09, .08, .2, 8), 0xf2b33a, .54, 1.05, .2); k.add(G.ball(.095, 7, 5), W, .54, 1.17, .2); }
  return k.geo();
}
// Marktbude mit Zeltdach, Theke und Ware
const BUDEN = [['Gebrannte Mandeln', '#8c2f1e'], ['Zuckerwatte', '#d0457f'], ['Lebkuchenherzen', '#7a3f1c'], ['Steckerlfisch', '#1f6f98'], ['Obazda', '#c07a10'], ['Limonade', '#2f8a46']];
function bude(w, x, z, a, i) {
  const y = w.height(x, z) - .1, c = MARKISE[i % 5], B = BUDEN[i % 6]; w.block(x, z, 3.6);
  w.b.at(x, y, z, a, k => {
    k.kind = PAT.wood; k.add(G.box(5.4, 1.15, 3), HOLZ2, 0, .57, 0); k.add(G.box(5.4, 2.6, .25), HOLZ, 0, 1.4, -1.4); k.kind = 0;
    k.add(G.box(5.8, .14, .7), HOLZ, 0, 1.2, 1.55); for (const e of [-1, 1]) for (const f of [-1, 1]) k.add(G.cyl(.1, .1, 3.3, 8), W, e * 2.65, 1.65, f * 1.4);
    for (let j = 0; j < 12; j++) { const u = -2.75 + j * .5, f = j % 2 ? W : c; k.add(G.box(.5, .1, 2.3), f, u, 3.75, .9, .44); k.add(G.box(.5, .1, 2.3), f, u, 3.75, -.9, -.44); k.add(G.cone(.26, .34, 3), f, u, 3.08, 1.96, PI); }
    k.add(G.cyl(.07, .07, 5.9, 8), GOLD, 0, 4.3, 0, 0, 0, PI / 2);
    for (let j = 0; j < 9; j++) { const u = -2.2 + j * .55; if (i % 6 === 2) { k.add(G.ball(.17, 8, 6), 0x9a4a22, u - .08, 2.55, 1.2, 0, 0, 0, 1, 1, .3); k.add(G.ball(.17, 8, 6), 0x9a4a22, u + .08, 2.55, 1.2, 0, 0, 0, 1, 1, .3); k.add(G.cone(.25, .3, 4), 0x9a4a22, u, 2.36, 1.2, PI, 0, 0, 1, 1, .3); k.add(G.tor(.14, .022, 4, 10), W, u, 2.52, 1.27); } else if (i % 6 === 1) { k.add(G.cyl(.02, .02, .5, 5), W, u, 1.5, 1.3); k.add(G.ball(.24, 8, 6), j % 2 ? 0xffa3c8 : 0xbfe3ff, u, 1.85, 1.3); } else { k.add(G.cyl(.17, .14, .26, 8), BUNT[j % 6], u, 1.4, 1.35); k.add(G.ball(.14, 6, 5), [0xc9872e, 0xe0a354, 0xffd21f][j % 3], u, 1.55, 1.35); } }
    k.add(G.caps(.25, .4, 9), W, 0, 1.55, -.6); k.add(G.ball(.26, 12, 9), HAUT[i % 4], 0, 2.15, -.6); k.add(G.dome(.28, 12), HAAR[i % 5], 0, 2.19, -.63, -.2); for (const e of [-1, 1]) k.add(G.ball(.03, 5, 4), 0x1c1c28, e * .09, 2.18, -.36);
  });
  w.tafel(B[0], x + Math.sin(a) * 1.72, y + .62, z + Math.cos(a) * 1.72, a, 4.6, .7, B[1]);
}
// Biergarten: Tisch, Bänke, Schirm
function garten(w, x, z, a, i) {
  const y = w.height(x, z) - .05; w.block(x, z, 2.4);
  w.b.at(x, y, z, a, k => { k.kind = PAT.wood; k.add(G.box(2.6, .1, .9), HOLZ2, 0, .85, 0); for (const e of [-1, 1]) k.add(G.box(2.6, .08, .35), HOLZ2, 0, .5, e * .85); k.kind = 0; for (const e of [-1, 1]) { k.add(G.box(.08, .85, .7), EISEN, e * 1.05, .42, 0); for (const f of [-1, 1]) k.add(G.box(.08, .5, .3), EISEN, e * 1.05, .25, f * .85); } for (let j = 0; j < 3; j++) { k.add(G.cyl(.11, .1, .25, 8), 0xf2b33a, -.8 + j * .8, 1.03, (j % 2) * .3 - .15); k.add(G.ball(.11, 7, 5), W, -.8 + j * .8, 1.18, (j % 2) * .3 - .15); } k.add(G.cyl(.05, .05, 2.8, 8), W, 0, 1.4, 0); k.add(G.cone(2, .7, 10), MARKISE[i % 5], 0, 2.95, 0); ring(10, (j, q) => k.add(G.cone(.3, .3, 3), j % 2 ? W : MARKISE[i % 5], Math.sin(q) * 1.75, 2.5, Math.cos(q) * 1.75, PI, q)); k.add(G.ball(.09, 6, 5), GOLD, 0, 3.35, 0); });
}
const PLAKATE = [['VOLKSFEST', 'Große Gaudi für alle', '#1f57a8', '#ffd43a'], ['Brezn Resi', 'Frisch aus dem Ofen', '#f2b33a', '#5a2a14'], ['KARUSSELL', 'Jede Runde eine Freude', '#c93a2e', '#fff6e2'], ['Isarbräu Limo', 'Spritzig seit heute', '#2f8a5a', '#fff6e2'], ['RIESENRAD', 'Ganz München von oben', '#2b2f66', '#ffcf1f'], ['Kart-Gaudi', 'Gib ordentlich Gas!', '#fff0cf', '#c0332a']];
const plakat = A => bild(512, 768, (c, w, h) => {
  c.fillStyle = A[2]; c.fillRect(0, 0, w, h); c.strokeStyle = A[3]; c.lineWidth = 14; c.strokeRect(22, 22, w - 44, h - 44); c.lineWidth = 4; c.strokeRect(42, 42, w - 84, h - 84);
  c.fillStyle = A[3]; for (let i = 0; i < 18; i++) { c.beginPath(); c.moveTo(256, 340); c.arc(256, 340, 190, i * PI / 9, i * PI / 9 + PI / 22); c.globalAlpha = .3; c.fill(); c.globalAlpha = 1; }
  c.beginPath(); c.arc(256, 340, 112, 0, 7); c.fill(); c.strokeStyle = A[2]; c.lineWidth = 24; c.beginPath(); c.arc(222, 318, 38, 0, 7); c.arc(290, 318, 38, PI, 3 * PI); c.stroke(); c.beginPath(); c.arc(256, 356, 62, .1, PI - .1); c.stroke();
  c.textAlign = 'center'; c.fillStyle = A[3]; let f = 96; do c.font = `${f -= 4}px Titan`; while (c.measureText(A[0]).width > w - 80); c.fillText(A[0], 256, 170); c.font = '700 40px Barlow'; c.fillText(A[1], 256, 600, w - 90); c.fillText('Theresienwiese', 256, 680, w - 90);
});

/* ---------- Volksfest in München ---------- */
const isar = { from: 16, to: 19.9 }, VZ0 = -78;
const fest = {
  sea: true,
  th: { sky: ['#2a86e0', '#ffdfb4'], fog: 0xf3ddc4, sun: 0xffdca6, sunDir: [-.55, .62, .5], sunI: 1.05, hemiI: 1.1, ground: 0x84c65a, ground2: 0x6db249, verge: 0xc9b08c, road: '#a98a70', pflaster: true, wall: [0xf6f6f2, 0x2f6fd0], hills: 3, water: -2.1, river: true, ufer: [5, 9], grass: false, fir: .15, licht: .3, mills: [] },
  pats: { stone: [STEIN, STEIN2], wood: [HOLZ, HOLZ2], plaster: PUTZ, tiles: [0x3f8f78] },
  height(h, x, z, n) { return n.e < 1.5 ? n.y - .55 : Math.max(-.45, n.y - .55 - Math.max(0, n.e - 1.5) * .45); },
  build(w) {
    const b = w.b, r = w.rnd, T = w.T, u = T.def.weg, gesamt = u.reduce((s, e) => s + e.l, 0);
    // Abschnitt (mit Nachkommastelle) in Metern auf der Strecke
    const at = v => { let s = 0; const i = Math.floor(v); for (let j = 0; j < i; j++) s += u[j].l; return (s + u[i].l * (v - i)) * T.len / gesamt; };
    const neben = (s, e, off) => { const p = place(T, s, e * (sample(T, s).hw + T.shoulder + off)); return { x: p.x, z: p.z, a: p.yaw + e * PI / 2 }; };
    const platz = (x, z, rad, gap) => w.free(x, z, rad, gap);
    this.at = at;

    // Volksfestbogen am Start: Säulen mit Tulpenlampen, Schild mit Blumen
    { const s = 26, p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + .6;
      b.at(p.x, p.y, p.z, p.yaw, q => {
        for (const e of [-1, 1]) { q.add(G.box(1.5, 1.2, 1.5), STEIN, e * W2, .6, 0); q.add(G.box(1.8, .25, 1.8), STEIN2, e * W2, 1.3, 0); q.add(G.lathe([[.55, 0], [.38, .5], [.26, 1.2], [.22, 7.4], [.34, 7.7], [.18, 8]], 14), EISEN, e * W2, 1.4, 0); q.add(G.ball(.3, 8, 6), GOLD, e * W2, 9.5, 0); ring(6, (i, a) => q.add(G.cone(.42, 1.25, 6), 0xd9468f, e * W2 + Math.sin(a) * .34, 10.2, Math.cos(a) * .34, Math.cos(a) * .2, 0, -Math.sin(a) * .2)); q.kind = PAT.glow; q.add(G.ball(.42, 10, 8), 0xffc6e2, e * W2, 9.95, 0); q.kind = 0;
          for (let i = 0; i < 5; i++) q.add(G.tor(.5 - i * .06, .07, 5, 14, PI * 1.5), EISEN, e * (W2 - .6 - i * .72), 7.9 - (i % 2) * .5, 0, 0, 0, i * 1.7 * e); }
        q.add(G.box(2 * W2 - 3, .3, .4), EISEN, 0, 8.9, 0); q.add(G.box(2 * W2 - 3, .3, .4), EISEN, 0, 6.3, 0); q.add(G.rbox(2 * W2 - 5, 2.3, .34, .14, 2), 0x1f57a8, 0, 7.6, 0);
        for (let i = 0; i < 90; i++) { const x = -W2 + 2.6 + r() * (2 * W2 - 5.2), y = 9.15 + r() * .75 * (1 - (x / W2) ** 2); ring(5, (j, a) => q.add(G.ball(.14, 6, 4), BLUETEN[i % 6], x + Math.sin(a) * .17, y + Math.cos(a) * .17, .05 * (i % 3), 0, 0, 0, 1, 1, .5)); q.add(G.ball(.09, 5, 4), GOLD, x, y, .15 + .05 * (i % 3)); q.add(G.ball(.16, 5, 4), 0x3aa14d, x, y - .28, -.05); }
      });
      for (const e of [1, -1]) w.tafel('VOLKSFEST', p.x + Math.sin(p.yaw) * e * .2, p.y + 7.6, p.z + Math.cos(p.yaw) * e * .2, p.yaw + (e > 0 ? 0 : PI), 2 * W2 - 6.5, 1.85, '#1f57a8');
      w.block(p.x, p.z, 2);
    }

    // Frauenkirche: zwei Türme mit runden Hauben, von der Startgeraden aus zu sehen
    { const X = 262, Z = -6; w.block(X, Z, 24); b.at(X, -.5, Z, -PI / 2, q => {
      q.kind = PAT.brick; q.add(G.box(20, 22, 34), 0xb0533a, 0, 11, -16); q.kind = 0; q.add(G.prism(21, 13, 35), 0x8a3a2a, 0, 22, -16);
      for (const e of [-1, 1]) { q.kind = PAT.brick; q.add(G.box(11, 48, 11), 0xb0533a, e * 8.5, 24, 6); q.kind = 0; for (const y of [14, 27, 39]) { q.add(G.box(11.8, .7, 11.8), STEIN, e * 8.5, y, 6); for (const x of [-2.6, 2.6]) { q.add(G.box(1.5, 5, .3), GLAS, e * 8.5 + x, y + 4.5, 11.6); q.add(G.tor(.75, .2, 5, 10, PI), STEIN, e * 8.5 + x, y + 7, 11.65); } }
        q.add(G.cyl(1.9, 1.9, .5, 20), W, e * 8.5, 44, 11.55, PI / 2); q.add(G.box(.2, 1.4, .1), DARK, e * 8.5, 44.5, 11.85); q.add(G.box(1, .2, .1), DARK, e * 8.5 + .4, 44, 11.85);
        q.add(G.cyl(5.6, 5.9, 5, 8), 0xb0533a, e * 8.5, 50.5, 6); ring(8, (i, a) => q.add(G.box(1.2, 3, .25), GLAS, e * 8.5 + Math.sin(a) * 5.65, 50.5, 6 + Math.cos(a) * 5.65, 0, a)); q.add(G.lathe([[6.2, 0], [5.4, 1], [6.5, 3.4], [6.4, 5.6], [4.6, 8.2], [1.8, 10], [1, 11.4], [1.3, 12.4], [.3, 14]], 18), 0x3f8f78, e * 8.5, 53, 6); q.add(G.ball(.8, 10, 8), GOLD, e * 8.5, 68, 6); }
    }); }

    // Rathaus mit Uhrturm mitten in der Altstadt
    { const s = at(10.5), P = neben(s, -1, 16); if (platz(P.x, P.z, 9, 1)) { w.block(P.x, P.z, 14); b.at(P.x, -.5, P.z, P.a, q => {
      q.kind = PAT.stone; q.add(G.box(26, 17, 9), STEIN, 0, 8.5, 0); q.add(G.box(7, 34, 7), STEIN, 0, 17, .6); q.kind = 0;
      for (let i = 0; i < 9; i++) { const x = -12 + i * 3; q.add(G.tor(1.15, .3, 6, 12, PI), STEIN2, x, 3.6, 4.55); q.add(G.box(2.3, 3.6, .2), 0x4a3b2e, x, 1.8, 4.45); for (const e of [-1, 1]) q.add(G.cyl(.25, .28, 3.6, 10), STEIN2, x + e * 1.3, 1.8, 4.8); for (const y of [7.5, 12]) { q.add(G.box(1.5, 2.9, .2), GLAS, x, y, 4.55); q.add(G.prism(2, 1.2, .4), STEIN2, x, y + 1.6, 4.6); q.add(G.box(2.1, .25, .7), STEIN2, x, y - 1.55, 4.7); } q.add(G.cone(.5, 3.2, 6), STEIN2, x + 1.5, 18.4, 4.4); q.add(G.ball(.16, 6, 5), GOLD, x + 1.5, 20.1, 4.4); }
      q.add(G.prism(11, 6, 27), 0x3f8f78, 0, 17, 0, 0, PI / 2); q.add(G.box(8.4, 2.6, 1.6), STEIN2, 0, 19, 4.4); for (let i = 0; i < 6; i++) { const x = -2.9 + i * 1.15; q.add(G.caps(.22, .55, 8), BUNT[i], x, 19.2, 5.25); q.add(G.ball(.24, 8, 6), HAUT[i % 4], x, 20, 5.25); }
      q.add(G.cyl(2.2, 2.2, .4, 24), W, 0, 29, 4.2, PI / 2); q.add(G.tor(2.2, .25, 6, 26), GOLD, 0, 29, 4.35); q.add(G.box(.22, 1.6, .1), DARK, 0, 29.6, 4.5); q.add(G.box(1.2, .22, .1), DARK, .45, 29, 4.5);
      q.add(G.box(8, .8, 8), STEIN2, 0, 34.3, .6); ring(4, (i, a) => q.add(G.cone(.8, 5, 6), 0x3f8f78, Math.sin(a + PI / 4) * 4.6, 37, .6 + Math.cos(a + PI / 4) * 4.6)); q.add(G.cone(3.6, 11, 8), 0x3f8f78, 0, 40, .6); q.add(G.ball(.6, 8, 6), GOLD, 0, 46, .6); }); } }

    // Altstadt: dichte Häuserzeilen auf beiden Seiten, dahinter eine zweite Reihe
    const zeile = (s0, s1, e, off, tief = false) => { for (let s = s0; s < s1;) { const br = 9 + r() * 4.5, P = neben(s + br / 2, e, off + 4.6); if (platz(P.x, P.z, br * .42, .4) && w.near(P.x, P.z).e > off + 2.4) haus(w, P.x, P.z, P.a, { br, tf: 8.5, st: tief ? 3 + (r() * 2 | 0) : 2 + (r() * 2 | 0), fern: tief }); s += br + (r() < .12 ? 3.5 : .25); } };
    for (const e of [-1, 1]) { zeile(at(1.6), at(14.6), e, 2.6); zeile(at(2), at(14), e, 14.5, true); }
    zeile(at(.35), at(1.6), 1, 3); zeile(at(.35), at(1.6), -1, 3); zeile(at(21), at(25.6), 1, 3.2); zeile(at(21), at(25.6), -1, 3.2);
    zeile(at(29.86), T.len, -1, 3); zeile(at(29.86), T.len, 1, 3); zeile(at(29.05), at(29.4), -1, 3);

    // Buden, Biergärten und Zuschauerplätze
    let n = 0; for (let s = at(.45); s < T.len; s += 21) { if (!w.open(s) || s > at(2) && s < at(14.5)) continue; const e = n++ % 2 ? 1 : -1, P = neben(s, e, 4.4); if (platz(P.x, P.z, 3.4, .4)) bude(w, P.x, P.z, P.a, n); const Q = neben(s + 9, -e, 4); if (platz(Q.x, Q.z, 2.2, .5)) garten(w, Q.x, Q.z, Q.a, n + 2); }
    for (let s = at(2); s < at(14.5); s += 33) { const P = neben(s, (s | 0) % 2 ? 1 : -1, 1.9); if (platz(P.x, P.z, 1.5, .1)) garten(w, P.x, P.z, P.a, s | 0); }

    // Maibaum auf der Festwiese
    { const X = -60, Z = 110; if (platz(X, Z, 3, 2)) { w.block(X, Z, 4); b.at(X, -.5, Z, 0, q => { for (let i = 0; i < 30; i++) q.add(G.cyl(.42, .45, 1.02, 12), i % 2 ? W : BLAU, Math.sin(i * .5) * .04, .5 + i, 0); for (let i = 0; i < 5; i++) { const y = 10 + i * 4; q.add(G.box(7 - i * .8, .16, .16), HOLZ, 0, y, 0); for (const e of [-1, 1]) { const x = e * (3.3 - i * .4); q.add(G.rbox(1.5, 1.5, .2, .1, 1), [BLAU, RED, 0x2f8a46, GOLD][i % 4], x, y + .9, 0); q.add(G.ball(.42, 8, 6), W, x, y + .9, .18, 0, 0, 0, 1, 1, .4); } } q.add(G.tor(1.7, .3, 8, 26), 0x2c8a4a, 0, 29.5, 0, PI / 2); ring(12, (i, a) => q.add(G.box(.12, 3.4, .03), i % 2 ? W : BLAU, Math.sin(a) * 1.7, 27.8, Math.cos(a) * 1.7, 0, a)); q.add(G.cone(.9, 2.4, 10), 0x2c8a4a, 0, 31.6, 0); }); } }

    // Kettenkarussell und Riesenrad stehen auf der Festwiese, sie bewegen sich (siehe life)
    w.rad = [-285, 165, PI / 2]; w.block(-285, 165, 30); b.at(-285, -.5, 165, PI / 2, q => { for (const e of [-1, 1]) for (const f of [-1, 1]) q.add(G.rbox(1.1, 36, 1.1, .2), W, f * 6.9, 16.6, e * 3.6, 0, 0, f * .4); q.add(G.rbox(26, 1.6, 13, .3), RED, 0, .6, 0); for (let i = 0; i < 12; i++) q.add(G.rbox(1.6, 1.1, .2, .06), i % 2 ? GOLD : W, -11.6 + i * 2.1, 1.9, 6.4); });
    w.kett = [-92, 60]; w.block(-92, 60, 13); b.at(-92, -.5, 60, 0, q => { q.add(G.cyl(8, 8.4, 1, 24), 0x59616b, 0, .4, 0); ring(24, (i, a) => q.add(G.box(1.9, 1.2, .3), i % 2 ? RED : W, Math.sin(a) * 8.3, .9, Math.cos(a) * 8.3, 0, a)); q.add(G.cyl(1.2, 1.5, 19, 14), GOLD, 0, 10, 0); for (let i = 0; i < 6; i++) q.add(G.tor(1.3, .16, 6, 20), BUNT[i], 0, 2.5 + i * 2.8, 0, PI / 2); });

    // Viadukt für die Dampfbahn hinter der Startgeraden
    const VZ = VZ0; w.viadukt = [VZ, -330, 330, 11]; for (let x = -330; x <= 330; x += 15) { if (w.near(x, VZ).frei > 3) b.at(x, 0, VZ, 0, q => { q.kind = PAT.brick; q.add(G.box(3, 10, 6), 0xb0533a, 0, 4.5, 0); q.kind = 0; q.add(G.box(3.6, .6, 6.6), STEIN, 0, 8.8, 0); }); b.at(x + 7.5, 0, VZ, 0, q => { for (const e of [-1, 1]) q.add(G.tor(6, .65, 6, 16, PI), STEIN, 0, 4.2, e * 2.6); }); w.block(x, VZ, 4); }
    b.add(G.box(690, 1.4, 6.4), STEIN2, 0, 10.6, VZ); for (const e of [-1, 1]) { b.add(G.box(690, .18, .18), 0x8a93a3, 0, 11.45, VZ + e * 1); b.add(G.box(690, .15, .12), EISEN, 0, 12.3, VZ + e * 3.1); for (let x = -340; x <= 340; x += 3) b.add(G.box(.12, 1.1, .12), EISEN, x, 11.75, VZ + e * 3.1); }

    // Große Bierzelte mit gestreiftem Dach, wo Platz ist
    const zelt = (x, z, a, i) => { const y = w.height(x, z) - .2, c = i % 2 ? BLAU : [RED, 0x2f8a46, 0xe0932a][i % 3]; w.block(x, z, 12); b.at(x, y, z, a, q => { q.kind = PAT.cloth; for (let j = 0; j < 9; j++) { const f = j % 2 ? 0xfff6e2 : c, u = -8 + j * 2; q.add(G.box(2, 4.6, 11), f, u, 2.3, 0); q.add(G.prism(12, 4.4, 2), f, u, 4.6, 0, 0, PI / 2); q.add(G.cone(1.05, .9, 3), f, u, 4.3, 5.9, PI); } q.kind = PAT.wood; q.add(G.box(6, 3.6, .3), HOLZ, 0, 1.8, 5.55); q.kind = 0; q.add(G.box(3.2, 3, .35), 0x4a2c1c, 0, 1.5, 5.6); q.kind = PAT.glow; for (let j = 0; j < 17; j++) q.add(G.ball(.14, 6, 4), j % 2 ? LICHT : BUNT[j % 6], -8.5 + j * 1.06, 4.75 + Math.sin(j * 1.2) * .12, 5.85); q.kind = 0; for (const e of [-1, 1]) { q.add(G.cyl(.1, .1, 4, 8), W, e * 8.6, 10.6, 0); q.add(G.box(1.8, 1, .05), e < 0 ? BLAU : W, e * 8.6 + .95, 12, 0); q.add(G.ball(.3, 8, 6), GOLD, e * 8.6, 12.7, 0); } }); w.tafel(['Schottenhammer Stadl', 'Zum Brezenwirt', 'Isar Stüberl', 'Alpen Alm'][i % 4], x + Math.sin(a) * 5.9, y + 3.9, z + Math.cos(a) * 5.9, a, 7.5, 1.1, i % 2 ? '#1f57a8' : '#8c2f1e'); };
    { let zn = 0, fn = 0; const felder = [];
      for (let x = -290; x <= 250; x += 13) for (let z = -55; z <= 370; z += 13) { const X = x + (r() - .5) * 5, Z = z + (r() - .5) * 5, n3 = w.near(X, Z); if (n3.frei < 5 || n3.e > 62 || Math.abs(Z - VZ0) < 10) continue; felder.push([X, Z, n3]); }
      for (const [X, Z, n3] of felder) if (zn < 16 && n3.e > 15 && w.free(X, Z, 12, 2) && r() < .5) { const P = place(T, n3.s, 0); zelt(X, Z, Math.atan2(P.x - X, P.z - Z), zn++); }
      for (const [X, Z, n3] of felder) { if (!w.free(X, Z, 3, 1.5)) continue; const P = place(T, n3.s, 0), a = Math.atan2(P.x - X, P.z - Z), q = r(); fn++;
        if (q < .3) bude(w, X, Z, a, fn); else if (q < .52) garten(w, X, Z, a, fn); else if (q < .86) { (w.baeume ??= []).push([X, Z, fn % 2]); w.block(X, Z, 2); }
        else { const y = w.height(X, Z); w.block(X, Z, 2); b.at(X, y, Z, r() * 6, k => { for (const [u, v] of [[-.8, .6], [.8, .6], [0, 1.6]]) { k.add(G.cyl(.7, .7, 1.4, 14), 0xe8c25a, u, v, 0, PI / 2); k.add(G.tor(.45, .05, 4, 14), 0xc99c3a, u, v, .72); } }); } } }

    // Eisbach: Steinufer und die stehende Welle
    for (let s = at(isar.from) + 4; s < at(isar.to) - 4; s += 3.2) for (const e of [-1, 1]) { const P = neben(s, e, 4.6), y = -1.9; b.at(P.x, y, P.z, P.a, q => { q.kind = PAT.stone; q.add(G.box(3.3, 2.2, 1.1), (s | 0) % 2 ? STEIN : STEIN2, 0, .9, 0); q.kind = 0; }); w.block(P.x, P.z, 1.6); }

    // Ferne: ein Ring aus Stadthäusern und dahinter die Alpen
    { const m = new Build(); for (let i = 0; i < 150; i++) { const a = i / 150 * PI * 2, d = 340 + (i % 4) * 26 + r() * 20, x = Math.sin(a) * d, z = 140 + Math.cos(a) * d, h = 9 + r() * 14, br = 10 + r() * 10; m.add(G.box(br, h, 9), PUTZ[i % PUTZ.length], x, h / 2 - 1, z, 0, a); m.add(G.prism(10, 5, br), i % 3 ? 0xb4472e : 0x8a4a38, x, h - 1, z, 0, a + PI / 2); if (i % 23 === 0) { m.add(G.box(7, 34, 7), STEIN, x * .97, 16, 140 + (z - 140) * .97); m.add(G.cone(5.4, 17, 8), 0x3f8f78, x * .97, 41, 140 + (z - 140) * .97); } } w.root.add(m.mesh(toon({ vertexColors: true }), { cast: false, get: false }));
      const hg = new Build(); for (let i = 0; i < 64; i++) { const a = i / 64 * PI * 2 + r() * .08, d = 470 + (i % 3) * 30, x = Math.sin(a) * d, z = 140 + Math.cos(a) * d; hg.add(G.ball(1, 18, 10), [0x7fb566, 0x6fa85e, 0x8cbf72][i % 3], x, -8, z, 0, a, 0, 70 + r() * 40, 22 + r() * 22, 60); for (let j = 0; j < 9; j++) hg.add(G.cone(3.2 + r() * 2, 9 + r() * 6, 6), j % 2 ? 0x3f7d52 : 0x4a8c5c, x + (r() - .5) * 90, 12 + r() * 10, z + (r() - .5) * 90); } w.root.add(hg.mesh(toon({ vertexColors: true }), { cast: false, get: false }));
      const al = new Build(), Q = new THREE.Color(), D = new THREE.Color(0xf3ddc4); for (let i = 0; i < 46; i++) { const a = PI * .9 + (i / 45 - .5) * PI * 1.5, d = 620 + (i % 3) * 60, h = 75 + r() * 95, br = 80 + r() * 60, x = Math.sin(a) * d, z = 140 + Math.cos(a) * d, n2 = 11, eck = Array.from({ length: n2 }, () => .7 + r() * .6), g = Array.from({ length: n2 }, () => .68 + r() * .2), dunst = .25 + (i % 3) * .18; const P = (k, u2) => { const j = k % n2, q = j / n2 * PI * 2, R = br * (1 - u2) * (u2 ? .75 + .25 * eck[j] : eck[j]); return [x + Math.cos(q) * R, -12 + h * u2 * (u2 ? .86 + .22 * eck[j] : 1), z + Math.sin(q) * R]; }, F = (c, hell) => Q.set(c).multiplyScalar(hell).lerp(D, dunst).getHex(); for (let k = 0; k < n2; k++) { const hell = .9 + .2 * Math.sin(k * 1.9 + i), A = P(k, 0), B = P(k + 1, 0), M1 = P(k, .3), M2 = P(k + 1, .3), C = P(k + 1, g[(k + 1) % n2]), Dp = P(k, g[k]), E = [x, h - 12, z]; al.quad(B, A, M1, M2, F(0x6f9a78, hell)); al.quad(M2, M1, Dp, C, F(0x8aa0bc, hell)); al.tri(C, Dp, E, F(0xf6fbff, .94 + .1 * hell)); } } w.root.add(al.mesh(toon({ vertexColors: true, fog: false }), { cast: false, get: false })); }

    // Wimpelketten mit Rautenfähnchen quer über die Straße
    for (let s = at(.7); s < T.len; s += 24) { if (!w.open(s) || T.oben?.[s / T.step % T.N | 0]) continue; const p = place(T, s, 0), W2 = sample(T, s).hw + T.shoulder + 1.4; b.at(p.x, p.y, p.z, p.yaw, k => { const Y = x => 6.2 + 1.5 * (x / W2) ** 2, m = 26; for (let i = 0; i < m; i++) { const x0 = -W2 + i * 2 * W2 / m, x1 = x0 + 2 * W2 / m; k.add(G.box(.04, Math.hypot(x1 - x0, Y(x1) - Y(x0)), .04), DARK, (x0 + x1) / 2, (Y(x0) + Y(x1)) / 2, 0, 0, 0, -Math.atan2(x1 - x0, Y(x1) - Y(x0))); const c = i % 2 ? W : BLAU, A = [x0 + .1, Y(x0) - .05, 0], B = [x1 - .1, Y(x1) - .05, 0], C = [(x0 + x1) / 2, (Y(x0) + Y(x1)) / 2 - .95, .1]; w.raw(k, [A, B, C], c); w.raw(k, [B, A, C], c); } }); }
  },
  life(w) {
    const T = w.T, b = w.b, r = w.rnd, at = this.at, fein = w.q;
    // Laternen, Blumenkübel und Absperrgitter am Straßenrand
    const lat = [], kue = [], git = []; for (let s = 8, i = 0; s < T.len; s += 6.5, i++) for (const e of [-1, 1]) { if (!w.open(s) || Math.abs(s - 26) < 4) continue; const hw = sample(T, s).hw, p = place(T, s, e * (hw + T.shoulder + 1.35)); if (w.near(p.x, p.z).e < .6) continue; const yaw = p.yaw + PI / 2; if (i % 3 === 0) lat.push([p.x, p.y - .15, p.z, 1, p.yaw]); else kue.push([p.x, p.y - .15, p.z, 1, yaw]); }
    const lf = new Build(); lf.add(G.cyl(.09, .14, 4.4, 6), EISEN, 0, 2.2, 0); for (const e of [-1, 1]) { lf.add(G.box(.4, .45, .4), LICHT, e, 3.95, 0); lf.add(G.ball(.32, 5, 4), 0x44ab3f, e * .5, 3.35, 0); lf.add(G.ball(.14, 4, 3), BLUETEN[0], e * .5, 3.55, .2); }
    const kf = new Build(); kf.add(G.box(1.9, .55, .6), HOLZ2, 0, .28, 0); for (let i = 0; i < 4; i++) { kf.add(G.ball(.2, 5, 4), 0x44ab3f, -.6 + i * .4, .65, 0); kf.add(G.cone(.14, .3, 5), BLUETEN[(i * 5 + 1) % 6], -.6 + i * .4, 1.05, 0, PI); }
    w.scatter(laterne(), MAT, lat, fein > 1, lf.geo()); w.scatter(pflanzkuebel(fein > 2 ? 7 : 4), MAT, kue, fein > 2, kf.geo());
    // Plakatsäulen und Plakatwände
    const bilder = PLAKATE.map(plakat), seite = []; const sg = new THREE.PlaneGeometry(1.9, 2.85); const P = bilder.map(() => []);
    for (let s = 40, i = 0; s < T.len; s += 37, i++) { const e = i % 2 ? 1 : -1, p = place(T, s, e * (sample(T, s).hw + T.shoulder + 2.3)); if (!w.open(s) || !w.free(p.x, p.z, 1, .4)) continue; w.block(p.x, p.z, 1.2); const y = w.height(p.x, p.z); seite.push([p.x, y, p.z, 1, p.yaw]); ring(4, (j, a) => { const q = p.yaw + a; P[(i + j) % 6].push([p.x + Math.sin(q) * .99, y + 1.95, p.z + Math.cos(q) * .99, .58, q]); }); }
    const saeule = new Build(); saeule.add(G.cyl(1, 1.08, .5, 20), 0x3b4a44, 0, .25, 0); saeule.add(G.cyl(.94, .94, 2.6, 24), 0xe9dfc8, 0, 1.8, 0); saeule.add(G.cyl(1.12, 1.12, .22, 20), EISEN, 0, 3.2, 0); saeule.add(G.dome(1.05, 20), 0x3f8f78, 0, 3.3, 0, 0, 0, 0, 1, .7, 1); saeule.add(G.ball(.16, 8, 6), GOLD, 0, 4.15, 0); w.scatter(saeule.geo(), MAT, seite, true);
    bilder.forEach((t, i) => w.scatter(sg, new THREE.MeshStandardMaterial({ map: t, roughness: .7 }), P[i]));
    // Zuschauer in Tracht, in Grüppchen am Rand
    const leute = Array.from({ length: 12 }, () => []), soll = [0, 220, 480, 700][fein]; let n = 0;
    for (let i = 0; i < 2600 && n < soll; i++) { const s = r() * T.len, e = r() < .5 ? -1 : 1; if (!w.open(s)) continue; const off = .7 + r() * (i % 4 ? .7 : 9), p = place(T, s, e * (sample(T, s).hw + T.shoulder + off)); if (off > 1.6 && !w.free(p.x, p.z, .6, .5) || w.near(p.x, p.z).e < .5) continue; const gr = 1 + (r() * 3 | 0); for (let j = 0; j < gr && n < soll; j++, n++) { const u = s + j * .85, q = place(T, u, e * (sample(T, u).hw + T.shoulder + off + r() * .4)); leute[r() * 12 | 0].push([q.x, w.height(q.x, q.z), q.z, .92 + r() * .18, q.yaw + e * PI / 2 + (r() - .5) * 1.1]); } }
    const f = fine(); leute.forEach((L, i) => { setFine(f); const nah = mensch(i); setFine(.3); const fern = mensch(i); w.scatter(nah, CROWD, L, false, fern); }); setFine(f);
    // Riesenrad
    { const BU = BUNT, k = new Build(), R = 24; for (const e of [-1, 1]) { k.add(G.tor(R, .34, 8, 72), W, 0, 0, e * 2); k.add(G.tor(R * .55, .2, 8, 48), RED, 0, 0, e * 2); ring(16, (i, a) => k.add(G.cyl(.15, .15, R, 6), STEEL, Math.sin(a) * R / 2, Math.cos(a) * R / 2, e * 2, 0, 0, -a)); k.as(PAT.glow, () => ring(56, (i, a) => k.add(G.ball(.32, 7, 5), BU[(i / 4 | 0) % 6], Math.sin(a) * R, Math.cos(a) * R, e * 2.4))); } k.add(G.cyl(1.5, 1.5, 6, 20), GOLD, 0, 0, 0, PI / 2);
      const rad = new THREE.Group(), m = k.mesh(), [rx, rz, ra] = w.rad; rad.position.set(rx, 32, rz); rad.rotation.y = ra; rad.add(m); w.root.add(rad); const gond = Array.from({ length: 14 }, (_, i) => { const c = new Build(); c.add(G.rbox(2.7, 1.3, 2.7, .4), BU[i % 6], 0, -1.9, 0); c.add(G.cone(2, 1, 16), BU[i % 6], 0, .2, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) c.add(G.cyl(.07, .07, 1.7, 6), W, x, -.6, z); for (const x of [-.5, .5]) c.add(G.ball(.3, 8, 6), HAUT[(i + (x > 0)) % 4], x, -.85, 0); const g = c.mesh(); rad.add(g); return g; });
      w.tick.push(t => { m.rotation.z = -t * .17; gond.forEach((c, i) => { const a = i * PI / 7 + t * .17; c.position.set(Math.sin(a) * R, Math.cos(a) * R, 0); c.rotation.z = Math.sin(t * 1.3 + i) * .06; }); }); }
    // Kettenkarussell
    { const [kx, kz] = w.kett, D = new THREE.Group(), d = new Build(); for (let i = 0; i < 16; i++) d.add(new THREE.ConeGeometry(10, 3.6, 4, 1, true, i * PI / 8, PI / 8), i % 2 ? RED : 0xfff6e2, 0, 3.6, 0); d.add(G.cyl(10, 10, 1.5, 48, true), BLAU, 0, 1.2, 0); d.as(PAT.glow, () => ring(40, (i, a) => d.add(G.ball(.17, 7, 5), i % 2 ? 0xffe9a8 : BUNT[i % 6], Math.sin(a) * 10.1, .45, Math.cos(a) * 10.1))); d.add(G.ball(.8, 12, 9), GOLD, 0, 5.8, 0); D.add(d.mesh()); D.position.set(kx, 17.6, kz); w.root.add(D);
      const s = new Build(); for (const e of [-1, 1]) s.add(G.cyl(.025, .025, 8, 5), STEEL, e * .3, -4, 0); s.add(G.rbox(.8, .12, .7, .05, 1), RED, 0, -8, 0); s.add(G.caps(.22, .36, 8), BLAU, 0, -7.55, 0); s.add(G.ball(.25, 10, 8), HAUT[0], 0, -6.95, 0); s.add(G.dome(.27, 10), HAAR[0], 0, -6.92, -.03, -.2); const im = new THREE.InstancedMesh(s.geo(), MAT, 20), o = new THREE.Object3D(); o.rotation.order = 'YXZ'; im.frustumCulled = false; w.root.add(im);
      w.tick.push(t => { const v = .5 + .5 * Math.sin(t * .11), dreh = t * .85; D.rotation.y = dreh; for (let i = 0; i < 20; i++) { const a = dreh + i / 20 * PI * 2; o.position.set(kx + Math.sin(a) * 9.2, 18.4, kz + Math.cos(a) * 9.2); o.rotation.set(-.45 - v * .3, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; }); }
    // Dampflok mit Wagen auf dem Viadukt, mit Rauchwolken
    { const [VZ, x0, x1, y] = w.viadukt, L = x1 - x0;
      const lok = w.mover(k => { k.add(G.cyl(1.25, 1.25, 5.6, 18), DARK, 1.2, 2.2, 0, 0, 0, PI / 2); for (const x of [-1, .6, 2.2, 3.6]) k.add(G.tor(1.29, .1, 6, 24), GOLD, x, 2.2, 0, 0, PI / 2); k.add(G.cyl(.9, .9, .3, 18), RED, 4.1, 2.2, 0, 0, 0, PI / 2); k.add(G.cyl(.35, .45, 1.7, 12), DARK, 3, 3.9, 0); k.add(G.cyl(.62, .42, .4, 12), DARK, 3, 4.9, 0); k.add(G.dome(.6, 12), GOLD, .8, 3.35, 0); k.add(G.rbox(2.8, 3.4, 2.9, .2), 0x2f6a4a, -2.8, 2.7, 0); k.add(G.rbox(3.3, .3, 3.3, .1), RED, -2.8, 4.55, 0); for (const e of [-1, 1]) { k.add(G.box(1.1, 1.2, .1), LICHT, -2.8, 3.3, e * 1.47); for (const x of [-2.9, -.7, 1.1, 2.9]) { k.add(G.tor(.72, .16, 6, 20), RED, x, .8, e * 1.15); k.add(G.cyl(.16, .16, .2, 8), GOLD, x, .8, e * 1.2, PI / 2); } k.add(G.box(5.8, .14, .1), STEEL, 0, .8, e * 1.36); } k.add(G.box(9.4, .5, 2.4), RED, .4, 1.15, 0); k.add(G.cone(1.1, 1.6, 4), DARK, 5.4, .8, 0, 0, 0, -PI / 2, .6, 1, 1.2); k.kind = PAT.glow; k.add(G.ball(.3, 8, 6), 0xfff2b0, 4.35, 3.2, 0); k.kind = 0; }, () => {});
      const wagen = Array.from({ length: 4 }, (_, i) => w.mover(k => { k.add(G.rbox(8.4, 3, 2.9, .3), [0x8a2f28, 0x1f57a8, 0x8a2f28, 0x1f57a8][i], 0, 2.6, 0); k.add(G.rbox(8.8, .45, 3.1, .15), 0x3b4055, 0, 4.3, 0); k.add(G.box(8.45, .14, 2.95), GOLD, 0, 1.7, 0); for (let j = 0; j < 6; j++) for (const e of [-1, 1]) { k.add(G.box(.95, 1.2, .08), LICHT, -3.3 + j * 1.32, 3, e * 1.47); k.add(G.box(1.1, .1, .12), GOLD, -3.3 + j * 1.32, 3.66, e * 1.47); } for (const x of [-3, -1.8, 1.8, 3]) for (const e of [-1, 1]) k.add(G.tor(.45, .12, 5, 14), DARK, x, .75, e * 1.15); }, () => {}));
      const rauch = Array.from({ length: 14 }, (_, i) => { const s = new Build(); s.add(G.ball(1, 10, 8), i % 2 ? W : 0xeee8e0, 0, 0, 0); s.add(G.ball(.7, 8, 6), W, .7, .3, .2); const m = s.mesh(toon({ vertexColors: true, emissive: 0x776a5a, emissiveIntensity: .35 }), { cast: false, get: false }); w.root.add(m); return m; });
      w.tick.push(t => { const X = x0 + mod(t * 13, L + 60); lok.position.set(X, y, VZ); lok.visible = X < x1; wagen.forEach((m, i) => { const u = X - 10 - i * 9.4; m.position.set(u, y, VZ); m.visible = u > x0 && u < x1; }); rauch.forEach((m, i) => { const alt = mod(t * 1.6 + i / 14 * 3, 3), u = X + 3 - alt * 13; m.visible = u > x0 && u < x1; m.position.set(u, y + 5.4 + alt * 2.6, VZ + Math.sin(i * 2 + alt) * .8); m.scale.setScalar(.45 + alt * .8); }); }); }
    // Surfer auf der Eisbachwelle, neben der Fahrbahn
    for (let i = 0; i < 4; i++) { const s = at(isar.from) + 30 + i * 34, e = i % 2 ? 1 : -1, p = place(T, s, e * (sample(T, s).hw + T.shoulder + 2.6)); const g = w.mover(k => { k.add(G.ball(1, 14, 8), BUNT[i], 0, 0, 0, 0, 0, 0, .42, .07, 1.3); for (const x of [-1, 1]) { k.add(G.caps(.11, .5, 7), 0x23303f, x * .2, .45, x * .25, x * .25, 0, x * -.2); k.add(G.caps(.07, .5, 7), HAUT[i], x * .5, 1.35, 0, 0, 0, x * 1.2); } k.add(G.caps(.23, .42, 9), BUNT[(i + 2) % 6], 0, 1.1, 0); k.add(G.ball(.25, 12, 9), HAUT[i], 0, 1.72, 0); k.add(G.dome(.27, 12), HAAR[i], 0, 1.76, -.03, -.2); }, (m, t) => { m.position.set(p.x, w.th.water + .55 + Math.sin(t * 3 + i) * .18, p.z); m.rotation.set(Math.sin(t * 2.2 + i) * .08, p.yaw + Math.sin(t * .9 + i) * .7, Math.sin(t * 1.7 + i) * .16); }); }
    // Heißluftballons
    for (let i = 0; i < 6; i++) { const X = [-240, 120, 320, -60, 230, -340][i], Z = [-140, -190, 160, 420, 330, 260][i], c = BUNT[i]; w.mover(k => { k.add(G.ball(7, 20, 16), c, 0, 0, 0, 0, 0, 0, 1, 1.15, 1); for (let j = 0; j < 8; j++) k.add(G.tor(7.02, .22, 4, 24, PI), j % 2 ? W : GOLD, 0, 0, 0, 0, j * PI / 8, PI / 2, 1.15, 1, 1); k.add(G.cone(3.4, 4, 14), c, 0, -8.6, 0, PI); k.add(G.rbox(2.4, 1.7, 2.4, .3), HOLZ2, 0, -13, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(G.cyl(.05, .05, 4, 5), DARK, x, -10.4, z); }, (m, t) => m.position.set(X + Math.sin(t * .05 + i) * 30, 58 + i * 7 + Math.sin(t * .3 + i) * 3, Z + Math.cos(t * .04 + i) * 25)); }
  },
};

export const LANDS = { bayern2: fest };
