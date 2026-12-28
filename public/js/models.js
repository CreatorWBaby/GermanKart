// Figuren, Karts und Items, alle aus runden Grundformen gebaut. Vorne ist +z, y = 0 ist der Boden.
import * as THREE from 'three';
import { G, Build, toon, setFine, fine, ink, MAT, FIG, REAL, PAT } from './gfx.js';
import { DRIVERS, KARTS, ITEM } from './sim.js';
import { zwergBild, zwerg, schildBild, schildSteht, uhrBild, uhr, kaffeeBild, zettelBild, zettel } from './dinge.js';
import { figure, hasFigure, NECK as NECK2 } from './figuren.js';

const SKIN = [0xffc9a0, 0xf2b184, 0xc98457, 0x8d5a3a], WHITE = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, WOOD = 0xc78a4e, WOOD2 = 0x9c6433, STEEL = 0xaebccb;
const PI = Math.PI;

// Kopf und Rumpf entstehen getrennt, damit sich der Kopf drehen kann. Was über dem Hals sitzt, gehört zum Kopf.
const NECK = 1.2, IRIS = [0x3f7fd0, 0x2f8a5a, 0x7a4a22, 0x4a78a8];
class Split {
  constructor() { this.h = new Build(); this.t = new Build(); }
  add(g, c, x = 0, y = 0, z = 0, ...r) { (y > NECK || Math.abs(x) > .3 && y > 1.12 ? this.h : this.t).add(g, c, x, y, z, ...r); return this; }
  plain(fn) { this.h.edge = this.t.edge = 0; fn(this); this.h.edge = this.t.edge = 1; return this; }
  as(k, fn) { const o = this.h.kind; this.h.kind = this.t.kind = k; fn(this); this.h.kind = this.t.kind = o; return this; }
}
// Kopf, Körper, Arme und Beine. Hut, Haare und Gepäck kommen aus LOOKS.
function body(b, o) {
  const { skin, top, sleeve = top, hair, nose = skin, brow = hair ?? 0x5a3a22, glove = 0xf4f1ea } = o, dark = c => new THREE.Color(c).multiplyScalar(.82).getHex();
  b.as(PAT.cloth, () => {
    b.add(G.caps(.3, .28), top, 0, .92, -.12, 0, 0, 0, 1.12, 1, .92);
    for (const [y, r] of [[.8, .325], [.9, .318], [1.0, .305]]) b.add(G.tor(r, .022, 6, 26), top, 0, y, -.12, PI / 2 + .07, 0, .05, 1.1, .92, 1);        // Falten im Stoff
    for (const s of [-1, 1]) {
      b.add(G.caps(.115, .16), sleeve, s * .36, 1.03, .0, .9, 0, s * .3); b.add(G.caps(.098, .16), sleeve, s * .345, .945, .19, 1.35, 0, s * -.35); for (let i = 0; i < 3; i++) b.add(G.tor(.1, .02, 6, 16), dark(sleeve), s * (.37 - i * .012), 1.0 - i * .025, .06 + i * .055, .35, s * -.2);
      b.add(G.caps(.125, .3), 0x34466b, s * .17, .73, .16, PI / 2 - .12); b.add(G.tor(.118, .018, 6, 16), 0x2a3856, s * .17, .745, .22);
    }
  });
  for (const s of [-1, 1]) {
    b.add(G.tor(.095, .036, 8, 18), dark(glove), s * .3, .94, .3, .15, s * -.25); b.add(G.ball(.115, 16, 12), glove, s * .28, .955, .4, 0, 0, 0, .92, .85, 1.05);
    for (let i = 0; i < 4; i++) { b.add(G.caps(.034, .055, 8), glove, s * (.33 - i * .052), 1.02 - Math.abs(i - 1.5) * .008, .455, 1.25, 0, s * .15); b.add(G.caps(.032, .035, 8), glove, s * (.33 - i * .052), .965, .512, .1); } b.add(G.caps(.036, .07, 8), glove, s * .2, .985, .37, .9, 0, s * .9);
    b.add(G.rbox(.17, .13, .3, .06), 0x3b2a22, s * .17, .76, .5);
    b.add(G.ball(.1, 14, 10), skin, s * .425, 1.53, -.04, 0, 0, 0, .62, 1.1, .9); b.add(G.ball(.058, 10, 8), 0xe88f78, s * .468, 1.53, -.01, 0, 0, 0, .5, 1.1, .85);   // Ohren
    b.add(G.ball(.132, 20, 14), 0xfdfdff, s * .162, 1.605, .318, 0, s * .28, 0, 1, 1.32, .62);                                                          // Augen
    b.add(G.caps(.034, .13, 10), brow, s * .172, 1.785, .345, 0, s * .2, PI / 2 + s * (o.fierce ? .3 : -.16));
    b.add(G.ball(.08, 12, 8), o.cheek ?? 0xff9b86, s * .285, 1.45, .268, 0, s * .6, 0, 1, .7, .35);
  }
  b.add(G.ball(.43, 32, 24), skin, 0, 1.56, 0, 0, 0, 0, 1, 1.02, .95); b.add(G.ball(.3, 24, 16), skin, 0, 1.37, .09, 0, 0, 0, 1.1, .72, .98);                  // Schädel und Kinn
  b.add(G.ball(.1, 18, 12), nose, 0, 1.5, .435, 0, 0, 0, 1.12, .95, .95); b.add(G.cyl(.15, .17, .2, 16), skin, 0, 1.15, -.05);
}
// Bewegliche Teile im Gesicht: Pupillen, Lider und drei Münder (normal, jubelnd, erschrocken)
function face(o, d) {
  const e = new Build(), l = new Build(), m = [new Build(), new Build(), new Build()], z = o.beard ? .43 : .408, dk = 0x5e1a1c;
  for (const s of [-1, 1]) { const q = [0, s * .28, 0]; e.add(G.ball(.082, 18, 12), IRIS[d % 4], s * .15, 1.6, .368, ...q, 1, 1.32, .5); e.add(G.ball(.05, 14, 10), 0x0f0f18, s * .147, 1.6, .394, ...q, 1, 1.35, .45); e.add(G.ball(.021, 8, 6), 0xffffff, s * .147 + .026, 1.645, .41); e.add(G.ball(.011, 6, 4), 0xffffff, s * .147 - .02, 1.565, .413); l.add(G.ball(.141, 18, 12), o.skin, s * .162, 1.605, .318, 0, s * .28, 0, 1, 1.32, .66); }
  const grin = (b, w, h) => { b.add(G.ball(.1, 20, 14), dk, 0, 1.375, z - .015, .2, 0, 0, w, h, .35); b.add(G.rbox(.15 * w, .032, .03, .012, 2), 0xffffff, 0, 1.375 + h * .055, z + .012, .1); b.add(G.ball(.05, 12, 8), 0xe8626a, 0, 1.375 - h * .05, z + .008, 0, 0, 0, 1.2 * w * .8, .55, .4); };
  if (o.smile) grin(m[0], 1.15, .6); else { m[0].add(G.tor(.12, .02, 8, 18, 2.2), dk, 0, 1.455, z - .005, .2, 0, PI + .47); } grin(m[1], 1.5, 1.0); m[2].add(G.ball(.075, 16, 12), dk, 0, 1.365, z - .005, .2, 0, 0, 1, 1.25, .4); m[2].add(G.tor(.075, .016, 6, 18), 0xb8504a, 0, 1.365, z + .005, .2, 0, 0, 1, 1.25, 1);
  return { eyes: e.geo(), lids: l.geo(), mouths: m.map(x => x.geo()) };
}
const hairCap = (b, c, y = 1.62) => b.add(G.dome(.455, 24), c, 0, y, -.04, -.35, 0, 0, 1, .95, 1);
const beard = (b, c, long = 1) => { b.add(G.ball(.3, 18, 12), c, 0, 1.33, .17, 0, 0, 0, 1.12, .75 * long, .8); b.add(G.ball(.09, 10, 8), c, -.09, 1.435, .4, 0, 0, .35, 1.3, .6, .7); b.add(G.ball(.09, 10, 8), c, .09, 1.435, .4, 0, 0, -.35, 1.3, .6, .7); };
const bun = (b, c, x, y, z, r = .16) => b.add(G.ball(r, 14, 10), c, x, y, z);
const buttons = (b, c) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(G.ball(.032, 8, 6), c, s * .1, 1.08 - i * .13, .17 + i * .012); };
const hardhat = (b, c) => { b.add(G.dome(.47, 24), c, 0, 1.68, -.02); b.add(G.cyl(.53, .53, .045, 28), c, 0, 1.69, .04); b.add(G.rbox(.13, .1, .8, .04), c, 0, 2.1, -.02, 0, 0, 0, 1, 1, .8); };

// Aussehen je Beruf, gleiche Reihenfolge wie DRIVERS: [Körper, Kopfbedeckung, Gepäck am Heck (Ursprung hinten auf dem Kart)]
export const LOOKS = [
  { b: { skin: SKIN[0], top: WHITE, hair: 0x6b3f22 }, head(b) {                               // Bäcker
      hairCap(b, 0x6b3f22, 1.58); b.add(G.cyl(.36, .34, .22), WHITE, 0, 1.98, -.02); for (let i = 0; i < 6; i++) b.add(G.ball(.2, 14, 10), WHITE, Math.cos(i) * .2, 2.17, Math.sin(i) * .2 - .02); b.add(G.ball(.24), WHITE, 0, 2.24, -.02);
      b.add(G.ball(.1, 12, 8), 0x6b3f22, -.09, 1.43, .4, 0, 0, .5, 1.4, .55, .7); b.add(G.ball(.1, 12, 8), 0x6b3f22, .09, 1.43, .4, 0, 0, -.5, 1.4, .55, .7); b.add(G.tor(.2, .06, 8, 18), 0xe23b30, 0, 1.17, -.02, PI / 2); buttons(b, 0x9aa3b5);
    }, back(b) { b.add(G.cyl(.4, .32, .34, 18), WOOD, 0, .18, 0); b.add(G.tor(.4, .05, 8, 20), WOOD2, 0, .35, 0, PI / 2); for (let i = 0; i < 4; i++) b.add(G.caps(.09, .5, 10), i % 2 ? 0xe0a04a : 0xd08a36, -.21 + i * .14, .55, (i % 2) * .12 - .06, .25 - i * .1, 0, .3 - i * .2); b.add(G.ball(.2, 14, 10), 0xd9963f, .1, .42, .14); } },
  { b: { skin: SKIN[0], top: 0x2b2d3a, glove: 0x3d3f4d, hair: 0xf3c64f, cheek: 0x6e6a6a }, head(b) {   // Schornsteinfegerin
      hairCap(b, 0xf3c64f, 1.58); bun(b, 0xf3c64f, 0, 1.4, -.42, .17); b.add(G.caps(.11, .32), 0xf3c64f, 0, 1.12, -.5, .25); b.add(G.cyl(.5, .5, .05, 28), DARK, 0, 1.88, -.02, -.06); b.add(G.cyl(.36, .32, .56, 26), DARK, 0, 2.16, -.04, -.06); b.add(G.cyl(.335, .33, .1, 26), 0xd83434, 0, 1.96, -.03, -.06); buttons(b, GOLD); b.add(G.tor(.19, .05, 8, 18), WHITE, 0, 1.17, -.02, PI / 2);
    }, back(b) { for (const s of [-1, 1]) b.add(G.caps(.035, 1.5, 8), WOOD, s * .17, .75, .02, -.2); for (let i = 0; i < 6; i++) b.add(G.cyl(.028, .028, .34, 8), WOOD2, 0, .2 + i * .24, .13 - i * .048, 0, 0, PI / 2); b.add(G.cyl(.02, .02, 1.3, 8), STEEL, .4, .75, 0, -.12); for (let i = 0; i < 14; i++) b.add(G.cone(.03, .5, 6), 0x23232e, .4, 1.4, -.08, 0, i * PI / 14, PI / 2); b.add(G.ball(.07), GOLD, .4, 1.4, -.08); } },
  { b: { skin: SKIN[1], top: 0x4a4f63, hair: 0xb9bcc4, cheek: 0x6d5a50, beard: 1, glove: 0x8a6a45 }, head(b) {   // Bergmann
      hairCap(b, 0x8f939c, 1.52); beard(b, 0xd5d8de); hardhat(b, WHITE); b.add(G.cyl(.1, .1, .09, 16), DARK, 0, 1.84, .46, PI / 2); b.add(G.ball(.09, 12, 8), 0xfff3a0, 0, 1.84, .5, 0, 0, 0, 1, 1, .5); b.add(G.tor(.21, .06, 8, 18), 0xd13b32, 0, 1.15, -.02, PI / 2); buttons(b, GOLD);
    }, back(b) { b.add(G.rbox(.9, .4, .55, .06), 0x7a4a34, 0, .22, 0); b.add(G.rbox(.98, .07, .62, .03), STEEL, 0, .42, 0); [[-.25, .5, 0, .19], [.05, .54, .05, .23], [.29, .5, -.04, .17], [0, .67, -.05, .15]].forEach(([x, y, z, r]) => b.add(new THREE.IcosahedronGeometry(r, 0), 0x2b2b35, x, y, z, x, y)); b.add(G.cyl(.03, .03, .9, 8), WOOD, .3, .75, -.1, 0, 0, -.5); b.add(G.tor(.42, .04, 6, 12, 1.5), STEEL, .33, .73, -.1, 0, 0, .3); } },
  { b: { skin: SKIN[2], top: 0xffcf14, hair: 0x7a2e1d, smile: 1 }, head(b) {                   // Fischerin
      hairCap(b, 0x7a2e1d, 1.56); for (const s of [-1, 1]) b.add(G.caps(.09, .34), 0x7a2e1d, s * .36, 1.2, .05, 0, 0, s * .15); b.add(G.dome(.47, 24), 0xffcf14, 0, 1.68, -.03); b.add(G.cyl(.46, .66, .13, 28), 0xffcf14, 0, 1.68, -.08, -.14); b.add(G.cyl(.472, .472, .06, 28), 0x1b5fb4, 0, 1.77, -.03); for (let i = 0; i < 3; i++) b.add(G.tor(.2 - i * .004, .035, 6, 18), i % 2 ? 0x1f5fb0 : WHITE, 0, 1.2 - i * .05, -.03, PI / 2);
    }, back(b) { b.add(G.rbox(.95, .32, .6, .05), 0x3aa0dc, 0, .18, 0); for (let i = 0; i < 4; i++) { const x = -.3 + i * .2; b.add(G.ball(.12, 14, 10), i % 2 ? 0x8fb8cf : 0xbfd3df, x, .45, 0, .5, 0, 0, .75, 1.9, .55); b.add(G.cone(.11, .16, 4), 0x7da5bd, x, .64, -.12, PI + .5, 0, 0, 1, 1, .4); b.add(G.ball(.025, 6, 4), DARK, x + .05, .35, .13); } b.add(G.cyl(.02, .03, 1.5, 8), WOOD2, -.42, .8, -.1, -.3, 0, .15); b.add(G.tor(.2, .06, 8, 18), 0xff5a36, .42, .35, .33); } },
  { b: { skin: SKIN[1], top: 0x27355c, glove: 0x9b7a4a, hair: 0x4a2c1a, fierce: 1 }, head(b) {  // Feuerwehrmann
      hairCap(b, 0x4a2c1a, 1.52); b.add(G.dome(.48, 24), 0xe8f03c, 0, 1.67, -.03); b.add(G.cyl(.48, .54, .07, 28), 0xe8f03c, 0, 1.67, -.02, .05); b.add(G.rbox(.09, .13, .86, .04), 0xc8d022, 0, 2.11, -.03); b.add(G.cyl(.488, .488, .045, 28), 0xe22b26, 0, 1.78, -.03); b.add(G.rbox(.5, .15, .05, .03), 0x9bd9f5, 0, 1.82, .45, -.35); b.add(G.cyl(.38, .5, .22, 24, true), 0x3b4055, 0, 1.55, -.16);
      for (const y of [.8, 1.0]) b.add(G.cyl(.345, .345, .06, 24), 0xeaf25a, 0, y, -.12, 0, 0, 0, 1.02, 1, .86);
    }, back(b) { b.add(G.rbox(.95, .3, .5, .06), 0xe22b26, 0, .17, 0); for (let i = 0; i < 3; i++) b.add(G.tor(.24, .055, 8, 22), 0xf1e6cf, 0, .37 + i * .1, 0, PI / 2); b.add(G.cyl(.05, .1, .3, 12), GOLD, .22, .62, .2, .8); b.add(G.cyl(.09, .1, .14, 14), DARK, -.36, .38, 0); b.add(G.ball(.1), 0x2f8bff, -.36, .5, 0); b.add(G.cyl(.09, .1, .14, 14), DARK, .38, .38, 0); b.add(G.ball(.1), 0x2f8bff, .38, .5, 0); } },
  { b: { skin: SKIN[3], top: 0x1c3a7a, hair: 0x1d1713, smile: 1 }, head(b) {                  // Polizistin
      hairCap(b, 0x1d1713, 1.58); bun(b, 0x1d1713, 0, 1.52, -.46, .18); b.add(G.cyl(.42, .42, .12, 26), 0x16305f, 0, 1.86, -.01); b.add(G.cyl(.52, .43, .14, 26), WHITE, 0, 1.98, .02, .06); b.add(G.cyl(.4, .52, .06, 26), WHITE, 0, 2.07, .025, .06); b.add(G.cyl(.36, .36, .03, 24), DARK, 0, 1.82, .22, .22, 0, 0, 1, 1, .9); b.add(G.cone(.09, .06, 6), GOLD, 0, 1.94, .47, PI / 2); b.add(G.rbox(.62, .36, .46, .1), 0xe6f03a, 0, .92, -.1); b.add(G.rbox(.64, .07, .48, .03), 0xdfe6ee, 0, .9, -.1); b.add(G.rbox(.1, .22, .03, .02), 0x16305f, 0, 1.13, .19);
    }, back(b) { b.add(G.rbox(.9, .28, .5, .07), 0xe9eef5, 0, .16, 0); b.add(G.rbox(.92, .1, .52, .04), 0x1f63d0, 0, .16, 0); for (const s of [-1, 1]) b.add(G.caps(.04, .3, 8), DARK, s * .34, .45, 0); b.add(G.rbox(.95, .16, .22, .07), 0x2f8bff, 0, .7, 0); b.add(G.rbox(.2, .17, .24, .04), WHITE, 0, .7, 0); } },
  { b: { skin: SKIN[1], top: 0xd94b3a, glove: 0xb7a07a, hair: 0x5a3018, beard: 1 }, head(b) {   // Maurer
      hairCap(b, 0x5a3018, 1.52); beard(b, 0x8a4722); hardhat(b, 0xffc21f); b.add(G.rbox(.5, .36, .12, .05), 0x3a6ea8, 0, .82, .14); for (const s of [-1, 1]) { b.add(G.rbox(.09, .42, .06, .03), 0x3a6ea8, s * .19, 1.08, .13, -.2); b.add(G.ball(.04, 8, 6), GOLD, s * .19, .95, .22); } b.add(G.rbox(.2, .1, .03, .02), 0x2d5685, 0, .86, .21);
    }, back(b) { for (let y = 0; y < 3; y++) for (let x = 0; x < 3 - (y === 2); x++) b.add(G.rbox(.29, .16, .44, .025, 2), (x + y) % 2 ? 0xc6533a : 0xb14430, -.31 + x * .31 + (y === 2 ? .15 : 0), .1 + y * .185, 0); b.add(G.cyl(.18, .14, .28, 16), STEEL, .24, .6, .02); b.add(G.ball(.16, 14, 8), 0xa9a39a, .24, .73, .02, 0, 0, 0, 1, .4, 1); b.add(G.cone(.14, .34, 4), 0xd4dde6, -.2, .72, 0, 0, .8, .5, 1, 1, .2); b.add(G.caps(.035, .16, 8), WOOD2, -.32, .93, 0, 0, 0, .5); } },
  { b: { skin: SKIN[0], top: WHITE, hair: 0xe2a13c, smile: 1 }, head(b) {                      // Brauerin
      hairCap(b, 0xe2a13c, 1.6); b.add(G.tor(.42, .085, 10, 26, PI), 0xd08f2c, 0, 1.76, -.06, -.25); for (const s of [-1, 1]) { b.add(G.ball(.12), 0xd08f2c, s * .42, 1.45, -.1); b.add(G.ball(.1), 0xd08f2c, s * .44, 1.27, -.06); b.add(G.ball(.06), 0x2f9e4f, s * .44, 1.15, -.04); } b.add(G.cone(.24, .34, 20), 0x2c7a3f, .1, 2.17, -.02, 0, 0, -.12); b.add(G.cyl(.36, .38, .05, 22), 0x2c7a3f, .08, 2.0, -.02, 0, 0, -.12); b.add(G.caps(.025, .24, 6), WHITE, .26, 2.22, .0, 0, 0, -.5); b.add(G.rbox(.52, .5, .12, .06), 0x8a5630, 0, .84, .15); b.add(G.ball(.09, 10, 8), 0x6fbf3b, 0, .92, .22, 0, 0, 0, 1, 1.25, .5);
    }, back(b) { b.add(G.lathe([[0, 0], [.34, 0], [.42, .25], [.44, .42], [.42, .6], [.34, .85], [0, .85]]), WOOD, 0, .47, -.42, PI / 2); for (const z of [.12, .3, .56, .74]) b.add(G.tor(z > .2 && z < .6 ? .43 : .395, .03, 6, 24), 0x5b6472, 0, .47, -.42 + z); b.add(G.cyl(.04, .04, .2, 8), GOLD, 0, .3, -.5, PI / 2); b.add(G.rbox(.95, .1, .7, .04), WOOD2, 0, .05, 0); } },
  { b: { skin: SKIN[0], top: 0x6a3fd0, hair: 0x33231b, brow: 0x33231b }, head(b) {              // IT-ler
      hairCap(b, 0x33231b, 1.62); for (let i = 0; i < 9; i++) b.add(G.cone(.12, .28, 8), 0x33231b, Math.sin(i * 2.4) * .24, 2.02 + (i % 3) * .04, Math.cos(i * 2.4) * .22 - .05, Math.cos(i * 2.4) * .7, 0, -Math.sin(i * 2.4) * .7); for (const s of [-1, 1]) { b.plain(() => b.add(G.tor(.16, .024, 8, 24), 0x15151f, s * .175, 1.6, .425, 0, s * .22)); b.add(G.cyl(.14, .14, .13, 18), 0x15151f, s * .46, 1.56, -.03, 0, 0, PI / 2); b.add(G.cyl(.09, .09, .14, 18), 0x39e58c, s * .47, 1.56, -.03, 0, 0, PI / 2); } b.add(G.tor(.48, .045, 8, 26, PI), 0x15151f, 0, 1.6, -.03); b.add(G.caps(.02, .3, 6), 0x15151f, -.36, 1.4, .24, 1.2, .5); b.add(G.ball(.05), 0x39e58c, -.2, 1.36, .4); b.add(G.tor(.24, .09, 8, 20), 0x5a33b8, 0, 1.16, -.06, PI / 2 - .2); b.add(G.rbox(.24, .16, .02, .01), 0x39e58c, 0, .95, .185);
    }, back(b) { b.add(G.rbox(.85, .95, .5, .06), 0x23252f, 0, .49, 0); for (let i = 0; i < 5; i++) { b.add(G.rbox(.74, .12, .03, .02, 2), 0x3b3f4e, 0, .18 + i * .16, -.255); for (let j = 0; j < 4; j++) b.add(G.ball(.022, 6, 4), [0x39e58c, 0x39e58c, 0xffb02e, 0x35c3ff][(i * 3 + j) % 4], -.28 + j * .09, .18 + i * .16, -.28); } b.add(G.caps(.02, .4, 6), 0xffb02e, .47, .5, -.1, .4); b.add(G.caps(.02, .5, 6), 0x35c3ff, .46, .45, .05, -.3); } },
  { b: { skin: SKIN[1], top: 0xc83a31, hair: 0xb06a2c, smile: 1, cheek: 0xff7f66 }, head(b) {    // Bauer
      hairCap(b, 0xb06a2c, 1.54); b.add(G.cyl(.68, .7, .045, 30), 0xf0cb62, 0, 1.84, -.02, -.08); b.add(G.cyl(.3, .4, .32, 24), 0xf0cb62, 0, 2.0, -.03, -.08); b.add(G.cyl(.405, .41, .08, 24), 0xc83a31, 0, 1.9, -.025, -.08); b.add(G.cyl(.012, .012, .34, 6), 0xe7c04a, .2, 1.36, .5, 1.1, .6); b.add(G.rbox(.5, .38, .12, .05), 0x3f7d35, 0, .82, .14); for (const s of [-1, 1]) { b.add(G.rbox(.09, .42, .06, .03), 0x3f7d35, s * .19, 1.08, .13, -.2); b.add(G.ball(.04, 8, 6), GOLD, s * .19, .95, .22); }
    }, back(b) { b.add(G.cyl(.42, .42, .8, 22), 0xe9c251, 0, .43, 0, 0, 0, PI / 2); for (const s of [-1, 1]) for (const r of [.14, .27]) b.add(G.tor(r, .025, 6, 20), 0xc99a35, s * .4, .43, 0, 0, PI / 2); for (const s of [-.2, .2]) b.add(G.tor(.425, .022, 6, 22), 0xb8892c, s, .43, 0, 0, PI / 2); b.add(G.cyl(.025, .025, 1.3, 8), WOOD2, .5, .8, .05, -.15); for (const s of [-1, 0, 1]) b.add(G.cone(.022, .34, 6), STEEL, .5 + s * .08, 1.55, -.07, -.15); b.add(G.cyl(.02, .02, .2, 6), STEEL, .5, 1.4, -.05, 0, 0, PI / 2); } },
  { b: { skin: SKIN[2], top: WHITE, hair: 0x2c1c14, fierce: 1 }, head(b) {                      // Tischler in Kluft
      hairCap(b, 0x2c1c14, 1.54); b.add(G.cyl(.64, .64, .05, 30), 0x23232d, 0, 1.86, -.02, -.05, 0, .06); b.add(G.cyl(.33, .4, .3, 26), 0x23232d, 0, 2.02, -.03, -.05, 0, .06); b.add(G.cyl(.405, .41, .07, 26), WOOD, 0, 1.91, -.03, -.05, 0, .06); b.add(G.ball(.13, 12, 10), 0x2c1c14, 0, 1.26, .34, 0, 0, 0, .85, 1.1, .7); b.add(G.cyl(.028, .028, .34, 6), 0xffb400, .44, 1.68, .1, 1.35); b.add(G.cone(.028, .07, 6), 0xf3d7ab, .44, 1.72, .3, 1.35); b.add(G.caps(.31, .22), 0x23232d, 0, .86, -.12, 0, 0, 0, 1.12, 1, .94); buttons(b, 0xeef2f7);
    }, back(b) { for (let i = 0; i < 4; i++) b.add(G.rbox(.2, .07, 1.35, .02, 2), i % 2 ? 0xe0ac6b : WOOD, -.3 + i * .2, .1 + (i % 2) * .05, -.1); b.add(G.rbox(.5, .3, .42, .05), 0xb4472e, 0, .32, .05); b.add(G.tor(.13, .03, 8, 14, PI), DARK, 0, .47, .05); b.add(G.rbox(.05, .24, .85, .015, 2), 0xd5dee6, .37, .42, -.1, .5); b.add(G.rbox(.09, .28, .2, .04), WOOD2, .37, .68, .3, .5); } },
  { b: { skin: SKIN[0], top: 0xf4f8fa, hair: 0xb8482a, smile: 1, glove: 0x8fe3da }, head(b) {   // Ärztin
      hairCap(b, 0xb8482a, 1.58); bun(b, 0xb8482a, 0, 1.36, -.42, .2); b.add(G.dome(.47, 24), 0x19b5a5, 0, 1.75, -.05, -.15); b.add(G.cyl(.472, .472, .08, 26), 0x138f83, 0, 1.76, -.05, -.15); b.add(G.tor(.05, .02, 6, 16), 0x138f83, 0, 1.83, .42); b.add(G.tor(.21, .032, 8, 22), DARK, 0, 1.13, .02, PI / 2 + .35); b.add(G.caps(.022, .2, 6), DARK, .1, .98, .2); b.add(G.cyl(.065, .065, .035, 16), STEEL, .1, .85, .21, PI / 2); b.add(G.rbox(.2, .3, .04, .02), 0x19b5a5, 0, 1.0, .165);
    }, back(b) { b.add(G.rbox(.85, .52, .46, .1), WHITE, 0, .28, 0); b.add(G.tor(.13, .035, 8, 14, PI), DARK, 0, .55, 0); for (const s of [-1, 1]) b.add(G.ball(.1, 12, 10), 0xe5344a, s * .065, .33, -.23, 0, 0, 0, 1, 1, .4); b.add(G.cone(.145, .2, 14), 0xe5344a, 0, .2, -.23, PI, 0, 0, 1, 1, .3); b.add(G.cyl(.02, .02, 1.1, 8), STEEL, .42, .75, 0); b.add(G.rbox(.2, .3, .1, .04), 0xa8ecf2, .42, 1.18, 0); } },
];

// Karts: gleiche Reihenfolge wie KARTS
const seat = (b, c) => { b.add(G.rbox(.72, .62, .14, .06), c, 0, .86, -.5, -.12); b.add(G.tor(.26, .032, 10, 30), DARK, 0, .965, .47, -.35); for (const a of [0, 2.09, 4.19]) b.add(G.rbox(.04, .24, .025, .01, 1), 0x8b94a3, Math.sin(a) * .13, .965 - Math.cos(a) * .122, .47 + Math.cos(a) * .045, -.35, 0, a); b.add(G.cyl(.06, .06, .05, 16), 0xe22b26, 0, .965, .46, PI / 2 - .35); b.add(G.cyl(.032, .032, .4, 10), 0x8b94a3, 0, .85, .62, -.95); };
// Fahrwerk: Querlenker, Federbeine und ein Stoßfänger, bei jedem Kart gleich
const chassis = (b, c) => { const c2 = new THREE.Color(c).lerp(new THREE.Color(WHITE), .75).getHex();
  for (const [z, w] of [[.78, .68], [-.72, .7]]) for (const s of [-1, 1]) { for (const d of [-.11, .11]) b.add(G.cyl(.026, .026, .42, 8), 0x8b94a3, s * (w - .22), .34, z + d * .6, 0, s * d * 2.4, PI / 2); const x = s * (w - .2), t = s * -.42; b.add(G.cyl(.026, .026, .5, 8), STEEL, x - s * .02, .6, z, 0, 0, t); b.add(G.cyl(.05, .05, .2, 12), 0x565d6b, x - s * .08, .74, z, 0, 0, t); for (let i = 0; i < 6; i++) b.add(G.tor(.062, .015, 7, 16), [0x2f7fe0, 0xe22b26][z > 0 ? 0 : 1], x + s * (.055 - i * .0185), .43 + i * .046, z, PI / 2 + .1, t * .9); b.add(G.ball(.055, 12, 8), 0x8b94a3, x + s * .09, .36, z); }
  b.as(PAT.gloss, () => { b.add(G.caps(.1, .78, 14), c2, 0, .34, 1.3, 0, 0, PI / 2, 1, 1, .8); b.add(G.caps(.045, .7, 10), c, 0, .345, 1.375, 0, 0, PI / 2); }); for (const s of [-1, 1]) { b.add(G.cyl(.04, .04, .03, 6), 0x8b94a3, s * .43, .34, 1.375, PI / 2); b.add(G.cyl(.03, .03, .3, 8), 0x8b94a3, s * .28, .36, 1.18, PI / 2); }
  for (const s of [-1, 1]) { b.as(PAT.gloss, () => { b.add(G.cyl(.2, .2, .16, 26), c, s * .66, .5, .02, 0, 0, PI / 2); b.add(G.tor(.19, .03, 8, 26), c2, s * .735, .5, .02, 0, PI / 2); }); b.add(G.cyl(.05, .05, .05, 12), GOLD, s * .7, .71, .02); b.at(s * .752, .5, .02, s * PI / 2, q => brezel(q), .13); } };
const exhaust = b => {
  for (const s of [-1, 1]) { b.add(G.cyl(.05, .05, .5, 10), STEEL, s * .5, .42, .78, 0, 0, PI / 2); b.add(G.cyl(.05, .05, .5, 10), STEEL, s * .5, .42, -.72, 0, 0, PI / 2); for (let i = 0; i < 4; i++) b.add(G.tor(.075, .02, 5, 12), 0xe22b26, s * .4, .42 + i * .06, .62, PI / 2); b.add(G.ball(.075, 10, 8), 0xff4a3a, s * .42, .52, -1.08); b.add(G.caps(.02, .2, 6), DARK, s * .5, .92, .5, 0, 0, s * -.5); b.add(G.ball(.09, 12, 8), STEEL, s * .57, 1.03, .5, 0, 0, 0, 1, .75, .4); }
  b.add(G.rbox(.62, .3, .36, .06), 0x565d6b, 0, .5, -.98); for (let i = 0; i < 4; i++) b.add(G.rbox(.66, .025, .38, .01, 1), 0x8b94a3, 0, .42 + i * .055, -.98); for (const s of [-1, 1]) { b.add(G.cyl(.075, .06, .4, 12), STEEL, s * .3, .5, -1.12, PI / 2 + .25); b.add(G.cyl(.05, .05, .02, 12), DARK, s * .3, .56, -1.32, PI / 2 + .25); } };
const BODIES = [
  (b, c) => { b.add(G.rbox(1.02, .4, 1.9, .16), c, 0, .46, -.1); b.add(G.ball(.5, 24, 16), c, 0, .48, .85, 0, 0, 0, 1, .48, .8); b.add(G.rbox(.24, .05, 1.0, .02), WHITE, 0, .67, .78, .12); b.add(G.ball(.24, 18, 12), WHITE, 0, .6, 1.12, 0, 0, 0, 1, .7, .6); for (const s of [-1, 1]) { b.add(G.rbox(.09, .16, 1.5, .05), WOOD, s * .53, .56, -.15); b.add(G.ball(.1), 0xfff3b0, s * .33, .58, 1.12); } b.add(G.caps(.07, .9, 10), WOOD2, 0, .36, 1.18, 0, 0, PI / 2); seat(b, WOOD); exhaust(b); },
  (b, c) => { b.add(G.lathe([[0, 0], [.35, .02], [.5, .12], [.56, .38], [.62, .5], [.66, .5], [.64, .43], [.58, .1], [.4, -.05], [0, -.06]], 28), WHITE, 0, .32, -.02, 0, 0, 0, .95, 1, 1.78); b.add(G.tor(.63, .055, 10, 30), c, 0, .82, -.02, PI / 2, 0, 0, .95, 1.78, 1); for (const s of [-1, 1]) for (const z of [-.7, .7]) b.add(G.ball(.12), GOLD, s * .38, .3, z); b.add(G.cyl(.05, .05, .3, 10), GOLD, 0, .95, 1.05); b.add(G.tor(.11, .045, 8, 14, PI), GOLD, 0, 1.1, .94, 0, PI / 2); for (const s of [-1, 1]) b.add(G.ball(.075), s > 0 ? 0xe5344a : 0x2f7fe0, s * .17, .95, 1.03); for (const [x, y, z, r] of [[-.42, .84, .5, .15], [.4, .85, .62, .17], [.45, .84, .25, .11], [-.4, .84, .75, .12], [.1, .84, .8, .13]]) b.add(G.ball(r, 12, 8), 0xe9f8ff, x, y, z); seat(b, c); exhaust(b); },
  (b, c) => { b.add(G.rbox(1.0, .1, 1.9, .04), WOOD2, 0, .4, -.05); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.add(G.rbox(.06, .12, 1.86, .025, 2), i === 1 ? c : WOOD, s * .53, .52 + i * .15, -.05, 0, 0, s * -.12); for (const z of [-.85, -.05, .78]) b.add(G.rbox(.09, .5, .09, .03, 2), WOOD2, s * .55, .65, z, 0, 0, s * -.12); } for (let i = 0; i < 3; i++) b.add(G.rbox(1.05, .12, .06, .025, 2), i === 1 ? c : WOOD, 0, .52 + i * .15, .92, .12); b.add(G.caps(.045, .85, 8), DARK, 0, .75, 1.3, .75); b.add(G.caps(.05, .34, 8), c, 0, 1.08, 1.62, 0, 0, PI / 2); seat(b, WOOD); exhaust(b); },
  (b, c) => { b.add(G.rbox(1.34, .2, .8, .09), DARK, 0, .27, .62); b.add(G.rbox(.8, .42, .95, .17), c, 0, .64, .72); b.add(G.rbox(.5, .22, .06, .03), DARK, 0, .62, 1.19); for (let i = 0; i < 4; i++) b.add(G.rbox(.44, .025, .04, .01, 1), STEEL, 0, .55 + i * .05, 1.21); for (const s of [-1, 1]) { b.add(G.ball(.1), 0xfff3b0, s * .27, .77, 1.14); b.add(G.rbox(.34, .1, .75, .05), c, s * .55, .78, -.62); } b.add(G.rbox(.82, .3, 1.0, .1), c, 0, .45, -.4); b.add(G.cyl(.06, .06, .42, 12), STEEL, .28, 1.0, .78); b.add(G.cyl(.08, .06, .08, 12), DARK, .28, 1.24, .78); for (let i = 0; i < 9; i++) b.add(G.cone(.03, .2, 5), 0x58b53a, -.6 + i * .15, .2, 1.02, .8 - (i % 3) * .3, 0, (i % 2) * .4 - .2); seat(b, DARK); exhaust(b); },
];
// Reifen mit Profil, Felge aus Metall und Aufschrift der erfundenen Marke
function wheelGeo() {
  const b = new Build(), RB = 0x2d2d3a; b.add(G.lathe([[.17, -.13], [.24, -.145], [.3, -.14], [.335, -.115], [.345, -.07], [.347, 0], [.345, .07], [.335, .115], [.3, .14], [.24, .145], [.17, .13]], 36), RB, 0, 0, 0, 0, 0, PI / 2);
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) * PI / 10; b.add(G.box(.105, .024, .058), RB, s * .065, Math.cos(a) * .348, Math.sin(a) * .348, a, s * .35, 0); }
  b.add(G.cyl(.175, .175, .24, 28), 0x565d6b, 0, 0, 0, 0, 0, PI / 2); for (const s of [-1, 1]) { b.add(G.tor(.178, .017, 8, 30), 0xaebccb, s * .135, 0, 0, 0, PI / 2); b.add(G.cyl(.065, .075, .04, 18), 0xe22b26, s * .135, 0, 0, 0, 0, PI / 2); b.add(G.ball(.03, 10, 8), 0xffc62e, s * .158, 0, 0, 0, 0, 0, .6, 1, 1); for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.add(G.rbox(.035, .1, .052, .012, 1), 0xaebccb, s * .128, Math.cos(a) * .115, Math.sin(a) * .115, a); b.add(G.ball(.012, 6, 4), 0xaebccb, s * .152, Math.cos(a + .63) * .05, Math.sin(a + .63) * .05); } }
  return b.geo();
}
let sideTex; const SIDE = new THREE.RingGeometry(.2, .325, 36);
const sideMat = () => { if (!sideTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e9e4d6'; x.font = '700 27px Barlow'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const o of [0, PI]) [...'REIFEN RUDI'].forEach((q, i) => { x.save(); x.translate(128, 128); x.rotate(o + (i - 5) * .19); x.fillText(q, 0, -103); x.restore(); }); sideTex = new THREE.CanvasTexture(c); sideTex.colorSpace = THREE.SRGBColorSpace; } return toon({ map: sideTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
const wheels = {};
const withInk = (g, w) => { const r = new THREE.Group(), m = new THREE.Mesh(g, FIG); m.castShadow = true; r.add(m); if (!REAL) r.add(new THREE.Mesh(g, ink(w))); return r; };

const PLATE = new THREE.PlaneGeometry(.78, .19), plates = {}, TOWN = ['HH', 'S', 'E', 'HRO', 'M', 'B', 'K', 'N', 'KA', 'MS', 'DD', 'F'];
function plateMat(d) {
  if (plates[d]) return plates[d]; const c = document.createElement('canvas'); c.width = 384; c.height = 94; const x = c.getContext('2d'); x.fillStyle = '#1d1d1b'; x.fillRect(0, 0, 384, 94); x.fillStyle = '#fff'; x.fillRect(5, 5, 374, 84); x.fillStyle = '#1446a8'; x.fillRect(5, 5, 40, 84); x.fillStyle = '#fff'; x.font = '700 30px Barlow'; x.textAlign = 'center'; x.fillText('D', 25, 78); x.strokeStyle = '#ffcf1f'; x.lineWidth = 4; x.setLineDash([3, 4]); x.beginPath(); x.arc(25, 30, 12, 0, 7); x.stroke();
  const n = DRIVERS[d].name.replace('Dr. ', '').split(/[ -]/); x.fillStyle = '#1d1d1b'; x.font = '700 70px Barlow'; x.fillText(`${TOWN[d % TOWN.length]} ${n[0][0]}${n[1][0]} ${(d * 37) % 90 + 10}`, 212, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return plates[d] = new THREE.MeshBasicMaterial({ map: t });
}
export const HEIGHT = 2.32;
export function size(b) { let x = 0, y = 0; for (let i = 0; i < b.p.length; i += 3) { x = Math.max(x, Math.abs(b.p[i])); y = Math.max(y, b.p[i + 1]); } return { x: 2 * x, y, top: y }; }
// Einfaches Kart aus einem Stück für die Ferne. Gleiche Maße und Farben, viel weniger Dreiecke
const farGeo = {};
function far(driver, kart, twin, color, fit) {
  return farGeo[`${driver},${kart},${twin},${REAL}`] ??= (() => { const f = fine(); setFine(.34); const L = LOOKS[driver], b = new Build(); b.as(PAT.gloss, () => BODIES[kart](b, color)); b.at(0, .62, -.98, 0, q => L.back(q), fit); if (hasFigure(driver)) { const F = figure(driver, 5.5); b.at(0, .02, -.12, 0, q => { for (const k of ['head', 'torso', 'eyes']) q.geo2(F.g[k]); q.geo2(F.g.mouths[0]); }); } else b.at(0, .02, -.12, 0, q => { body(q, L.b); L.head(q); }); for (const s of [-1, 1]) for (const z of [.78, -.72]) { b.add(G.cyl(.36, .36, .28, 14), 0x2d2d3a, s * .69, .36, z, 0, 0, PI / 2); b.add(G.cyl(.18, .18, .3, 10), STEEL, s * .69, .36, z, 0, 0, PI / 2); } setFine(f); return b.geo(); })();
}
// Baut ein Modell nur einmal. Jede weitere Fassung teilt sich mit der ersten das Netz auf der Grafikkarte
function shared(make) {
  const kept = new Map(); return (...a) => {
    const key = a.join() + '|' + fine() + REAL; let p = kept.get(key); if (!p) kept.set(key, p = make(...a)); const root = p.root.clone(), twin = new Map(), from = [], to = []; p.root.traverse(o => from.push(o)); root.traverse(o => to.push(o)); from.forEach((o, i) => twin.set(o, to[i]));
    const same = v => v?.isObject3D ? twin.get(v) ?? v : Array.isArray(v) ? v.map(same) : v?.constructor === Object ? all(v) : v, all = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, same(v)])); return all(p);
  };
}
const extras = shared(() => {
  const root = new THREE.Group(), u = new Build(); for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(1.45, 5, 8, i * PI / 4, PI / 4, 0, 1.25); u.add(g, i % 2 ? WHITE : 0xe5344a, 0, 0, 0, 0, 0, 0, 1, .75, 1); u.add(g, i % 2 ? 0xd5dbe4 : 0xb8283c, 0, -.03, 0, 0, 0, 0, .985, .73, .985); } u.add(G.cyl(.04, .04, 1.6, 8), DARK, 0, .4, 0); u.add(G.ball(.08), GOLD, 0, 1.15, 0);
  const um = u.mesh(MAT); um.material = MAT.clone(); um.material.side = THREE.DoubleSide; um.position.set(0, 1.75, -.1); um.visible = false; root.add(um);
  const r = new Build(); r.add(G.cyl(.62, .62, 2.3, 24), 0xe22b26, 0, .8, 0, PI / 2); r.add(G.cone(.7, 1.0, 24), 0x2166d1, 0, .8, 1.6, PI / 2); for (const z of [-.8, 0, .8]) r.add(G.cyl(.635, .635, .22, 24), GOLD, 0, .8, z, PI / 2); r.add(G.cyl(.09, .09, 4.4, 8), WOOD, .55, .3, -1.6, PI / 2); for (let i = 0; i < 5; i++) r.add(G.cone(.16, .16, 5), WHITE, Math.cos(i * 1.3) * .62, .8 + Math.sin(i * 1.3) * .62, -.4 + (i % 2) * .8);
  const rocket = r.figure(.05); rocket.visible = false; root.add(rocket);
  // Kuckucksuhr auf dem Gepäck, Schild an der Seite, Strafzettel am Helm. Unsichtbar, bis sie gebraucht werden
  const u2 = uhr(), sg = new Build(); schildSteht(sg); const sign = sg.figure(.03), tk = zettel(); u2.root.position.set(0, 1.86, -1.0); u2.root.rotation.y = PI; u2.root.scale.setScalar(.9); sign.position.set(0, .55, 1.05); sign.scale.setScalar(.62); for (const o of [u2.root, sign, tk]) { o.visible = false; root.add(o); }
  return { root, um, rocket, uhr: u2, sign, tk };
});
export function kartModel(driver, kart, twin = false, own = true) {
  const paint = twin ? new THREE.Color(DRIVERS[driver].color).offsetHSL(.42, .05, .04).getHex() : DRIVERS[driver].color, D = { ...DRIVERS[driver], color: paint }, L = LOOKS[driver], root = new THREE.Group(), car = new THREE.Group(), man = new THREE.Group(); root.add(car);
  // Gleiche Maße für alle: Das Gepäck passt immer in denselben Raum, und jede Figur ist gleich hoch.
  const probe = new Build(); L.back(probe); const bb = size(probe), fit = Math.min(1.05 / bb.y, 1.0 / bb.x, .8);
  const b = new Build(); b.as(PAT.gloss, () => BODIES[kart](b, D.color)); chassis(b, D.color); b.at(0, .62, -.98, 0, q => L.back(q), fit); car.add(b.figure());
  const N = hasFigure(driver) && figure(driver, own ? (fine() > .9 ? 1.45 : 2) : fine() > .7 ? 2.2 : fine() > .5 ? 2.8 : 3.6), neck = N ? NECK2 : NECK, hold = g => { const r = new THREE.Group(), m = new THREE.Mesh(g, FIG); m.castShadow = m.receiveShadow = true; r.add(m); if (!REAL) r.add(new THREE.Mesh(g, ink(.018))); return r; };
  const f = new Split(); if (!N) { body(f, L.b); L.head(f); } const top = N ? HEIGHT : size(f.h).top, sy = HEIGHT / top, torso = N ? hold(N.g.torso) : f.t.figure(.03), head = new THREE.Group(), skull = N ? hold(N.g.head) : f.h.figure(.03); torso.scale.y = sy; head.position.y = neck * sy; skull.position.y = -neck * sy; skull.scale.y = sy; head.add(skull); man.add(torso, head); man.position.set(0, .02, -.12); car.add(man);
  // Augen, Lider und Mund bewegen sich, das Kennzeichen sitzt am Heck
  const F = N ? N.g : face(L.b, driver), part = g => { const m = new THREE.Mesh(g, FIG); m.position.y = -neck * sy; m.scale.y = sy; head.add(m); return m; }, eyes = part(F.eyes), lids = part(F.lids), mouths = F.mouths.map(part); lids.visible = mouths[1].visible = mouths[2].visible = false;
  const plate = new THREE.Mesh(PLATE, plateMat(driver)); plate.position.set(0, .33, -1.21); plate.rotation.y = PI; car.add(plate);
  const wheel = wheels[fine()] ??= wheelGeo(); const W = []; let sides;
  for (const [x, z, r] of [[-.68, .78, 1], [.68, .78, 1], [-.7, -.72, 1.12], [.7, -.72, 1.12]]) { const st = new THREE.Group(), w = withInk(wheel, .03); st.position.set(x, .35 * r, z); st.scale.setScalar(r); st.add(w); if (REAL) { const t = new THREE.Mesh(SIDE, sides ??= sideMat()); t.position.x = Math.sign(x) * .1465; t.rotation.y = Math.sign(x) * PI / 2; w.add(t); } root.add(st); W.push({ st, w, front: z > 0 }); }
  // Regenschirm und Rakete, nur sichtbar, wenn sie an sind
  const extra = extras(), um = extra.um, rocket = extra.rocket; root.add(extra.root);
  const dist = new THREE.Mesh(far(driver, kart, twin, D.color, fit), FIG); dist.castShadow = true; dist.visible = false; root.add(dist);
  if (!own) root.traverse(o => { if (o.isMesh && o !== dist) o.castShadow = false; }); rocket.traverse(o => { o.castShadow = o.isMesh; });
  return { root, car, own, dist, man, head, eyes, mouths, lids, W, umbrella: um, rocket, uhr: extra.uhr, sign: extra.sign, ticket: extra.tk, color: new THREE.Color(D.color) };
}

// Marienkäfer: trägt ein gestürztes Kart an vier Seilen zurück auf die Strecke
export const ladybug = shared(() => {
  const root = new THREE.Group(), b = new Build(), RED = 0xe0281e, INK = 0x23222e, wing = [];
  b.as(PAT.gloss, () => {
    b.add(G.ball(.62, 26, 18), INK, 0, 0, -.12, 0, 0, 0, 1, .72, 1.12);
    b.add(G.ball(.4, 24, 16), INK, 0, .1, .68); for (const s of [-1, 1]) { b.add(G.ball(.13, 14, 10), WHITE, s * .3, .2, .84, 0, 0, 0, 1, 1, .6); b.add(G.caps(.025, .34, 6), INK, s * .16, .56, .82, .35, 0, -s * .35); b.add(G.ball(.075, 12, 8), GOLD, s * .24, .76, .9); }
  });
  b.add(G.ball(.31, 22, 14), 0xffd9b0, 0, .03, .86, 0, 0, 0, 1, .82, .8);
  for (const s of [-1, 1]) { b.add(G.ball(.1, 16, 12), WHITE, s * .12, .12, 1.08, 0, 0, 0, .9, 1.15, .5); b.add(G.ball(.055, 12, 8), INK, s * .11, .12, 1.13, 0, 0, 0, 1, 1.25, .5); b.add(G.ball(.018, 8, 6), WHITE, s * .11 + .02, .155, 1.155); b.add(G.ball(.06, 10, 8), 0xff9a8a, s * .21, -.04, 1.03, 0, 0, 0, 1, .7, .4); }
  b.add(G.tor(.1, .022, 8, 14, PI), 0x8c2f22, 0, -.04, 1.1, 0, 0, PI);
  for (const s of [-1, 1]) for (const z of [-.5, 0, .42]) { b.add(G.caps(.05, .34, 8), INK, s * .42, -.5, z, 0, 0, s * .5); b.add(G.ball(.09, 10, 8), GOLD, s * .54, -.72, z); }
  root.add(b.figure(.03));
  // Deckflügel stehen offen, darunter schwirren die durchsichtigen Flügel
  for (const s of [-1, 1]) {
    const c = new Build(); c.as(PAT.gloss, () => { c.add(new THREE.SphereGeometry(.68, 18, 14, s > 0 ? PI / 2 : -PI / 2, PI, 0, PI * .55), RED, 0, 0, -.5, 0, 0, 0, 1, .82, 1.18); for (const [x, y, z] of [[.3, .5, -.9], [.44, .4, -.45], [.24, .5, -.1]]) c.add(G.ball(.12, 14, 8), INK, s * x, y - .02, z, z * .6, 0, -s * x * 1.2, 1, .3, 1); });
    const e = new THREE.Mesh(c.geo(), FIG.clone()); e.material.side = THREE.DoubleSide; e.castShadow = true; e.position.set(s * .08, .12, .42); e.rotation.set(-.18, 0, s * .42); root.add(e);
    const w = new THREE.Mesh(new THREE.CircleGeometry(.62, 22).rotateX(-PI / 2).scale(1.15, 1, .5).translate(s * .72, 0, 0), new THREE.MeshBasicMaterial({ color: 0xe6f4ff, transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false })); w.position.set(s * .15, .42, -.1); root.add(w); wing.push([w, s]);
  }
  const L = new Build(); for (const [x, z] of [[-.62, .8], [.62, .8], [-.62, -.9], [.62, -.9]]) { const A = new THREE.Vector3(x, -2.5, z), B = new THREE.Vector3(x * .7, -.7, z * .5), d = B.clone().sub(A), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())), m = A.lerp(B, .5); L.add(G.cyl(.028, .028, d.length(), 6), 0xe9c98e, m.x, m.y, m.z, q.x, q.y, q.z); L.add(G.tor(.07, .025, 6, 12), 0x9fb0c2, x, -2.5, z); }
  const ropes = L.mesh(MAT); root.add(ropes); return { root, wing, ropes };
});
// Schwimmring mit Schraube, klappt bei jeder Wasserfahrt aus
export const swimRing = shared(() => {
  const root = new THREE.Group(), b = new Build(), R = .92, N = 12, prop = new THREE.Group(), p = new Build();
  b.as(PAT.gloss, () => { for (let i = 0; i < N; i++) b.add(new THREE.TorusGeometry(R, .24, 12, 6, PI * 2 / N), i % 2 ? WHITE : 0xff6a2a, 0, 0, 0, PI / 2, 0, i * PI * 2 / N, 1, 1.42, 1); });
  for (const s of [-1, 1]) b.add(G.rbox(.1, .05, .22, .02), 0x9fb0c2, s * R, .25, .3); b.add(G.cyl(.05, .05, .5, 8), 0x9fb0c2, 0, -.05, -1.5, PI / 2); root.add(b.figure(.02));
  for (let i = 0; i < 3; i++) p.add(G.ball(.16, 12, 8), GOLD, Math.cos(i * 2.094) * .17, Math.sin(i * 2.094) * .17, 0, .5, 0, i * 2.094, 1.2, .55, .2); p.add(G.ball(.08, 10, 8), 0xe22b26, 0, 0, -.03); prop.add(p.mesh(MAT)); prop.position.set(0, -.05, -1.78); root.add(prop);
  return { root, prop };
});

// Items: fürs Rennen und als Bild in der Anzeige
const ITEM_BUILD = {
  [ITEM.WURST]: b => { b.add(G.rbox(1.5, .22, .85, .08), WHITE, 0, -.42, 0); for (let i = 0; i < 6; i++) b.add(G.cyl(.21, .21, .17, 16), i % 2 ? 0xb8552a : 0xa3441f, -.52 + i * .21, -.13, (i % 2) * .14 - .07, 0, 0, PI / 2 + .25); b.add(G.ball(.4, 18, 12), 0xd92b1c, 0, .06, 0, 0, 0, 0, 1.45, .35, .75); for (let i = 0; i < 7; i++) b.add(G.ball(.05, 6, 5), 0xffb52e, -.42 + i * .14, .17, Math.sin(i * 2) * .16); b.add(G.caps(.03, .6, 6), 0xe9c98e, .35, .4, 0, 0, 0, -.35); },
  [ITEM.BREZEL]: b => brezel(b),
  [ITEM.SEIL]: b => { for (let i = 0; i < 3; i++) b.add(G.tor(.42, .1, 8, 26), i % 2 ? 0xffd43a : 0xff8a1f, 0, -.12 + i * .16, 0, PI / 2 - .25); b.add(G.tor(.2, .07, 8, 18, 4.6), 0x9fb0c2, .5, -.35, .25, 0, .3, 1.2); b.add(G.tor(.2, .07, 8, 18, 4.6), 0x9fb0c2, -.45, .42, .1, 0, -.2, 4); },
  [ITEM.FASS]: b => barrel(b),
  [ITEM.SCHIRM]: b => { for (let i = 0; i < 8; i++) b.add(new THREE.SphereGeometry(.75, 5, 8, i * PI / 4, PI / 4, 0, 1.45), i % 2 ? WHITE : 0xe5344a, 0, -.1, 0, .25, 0, -.35); b.add(G.cyl(.045, .045, 1.2, 8), DARK, -.14, -.35, -.06, .25, 0, -.35); b.add(G.tor(.13, .045, 8, 14, PI), WOOD2, -.24, -.95, -.2, 0, 0, PI - .35); },
  [ITEM.BLITZER]: b => { b.add(G.rbox(.75, .95, .55, .1), 0xe4e9ef, 0, .12, 0); b.add(G.rbox(.76, .14, .56, .03), 0xff8a1f, 0, -.22, 0); b.add(G.cyl(.2, .2, .1, 20), DARK, 0, .3, .28, PI / 2); b.add(G.ball(.15), 0x5aa9ff, 0, .3, .32, 0, 0, 0, 1, 1, .5); b.add(G.rbox(.5, .14, .06, .03), 0xfff39a, 0, -.02, .28); b.add(G.cyl(.09, .11, .55, 12), 0x8c97a8, 0, -.6, 0); },
  [ITEM.RAKETE]: b => { b.add(G.cyl(.24, .24, .85, 20), 0xe22b26, .08, .1, 0, 0, 0, -.5); b.add(G.cone(.3, .42, 20), 0x2166d1, .385, .66, 0, 0, 0, -.5); for (const s of [-.24, .1]) b.add(G.cyl(.25, .25, .1, 20), GOLD, .08 + s * -.48 * -1, .1 + s * .88, 0, 0, 0, -.5); b.add(G.cyl(.035, .035, 1.3, 8), WOOD, -.32, -.35, .15, 0, 0, -.5); },
  [ITEM.ZWERG]: zwergBild, [ITEM.SCHILD]: schildBild, [ITEM.UHR]: uhrBild, [ITEM.KAFFEE]: kaffeeBild, [ITEM.ZETTEL]: zettelBild,
};
export const runner = shared(zwerg), roadSign = shared(() => { const b = new Build(); schildSteht(b); const root = new THREE.Group(); root.add(b.figure(.04)); return { root }; });
function brezel(b) { const c = 0xb8641f, d = 0xd98a35; b.add(G.tor(.33, .12, 10, 22, 4.4), c, -.3, .12, 0, 0, 0, .55); b.add(G.tor(.33, .12, 10, 22, 4.4), c, .3, .12, 0, 0, 0, -1.8); b.add(G.caps(.12, .62, 12), c, -.12, -.25, .05, 0, 0, .75); b.add(G.caps(.12, .62, 12), c, .12, -.25, -.05, 0, 0, -.75); b.add(G.ball(.16, 14, 10), d, 0, -.2, .02); for (let i = 0; i < 12; i++) b.add(G.box(.06, .06, .05), WHITE, Math.cos(i * 1.7) * .32 + (i % 2 ? .3 : -.3), .12 + Math.sin(i * 1.7) * .32, .11, i, i); }
function barrel(b) { b.add(G.cyl(.45, .45, 1.0, 22), 0x2f6fb8, 0, 0, 0); for (const y of [-.48, -.17, .17, .48]) b.add(G.tor(.45, .045, 8, 24), 0x255a99, 0, y, 0, PI / 2); b.add(G.cyl(.46, .46, .22, 22), 0xffd43a, 0, 0, 0); b.add(G.ball(.12, 10, 8), 0x1c1c28, 0, 0, .43, 0, 0, 0, 1, 1.2, .4); b.add(G.cyl(.09, .09, .06, 12), GOLD, .2, .52, 0); }
export function itemModel(id) { const b = new Build(); ITEM_BUILD[id](b); return b.figure(.04); }
export const itemGeo = id => { const b = new Build(); ITEM_BUILD[id](b); return b.geo(); };
