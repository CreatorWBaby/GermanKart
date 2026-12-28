// Figuren, Karts und Items, alle aus runden Grundformen gebaut. Vorne ist +z, y = 0 ist der Boden.
import * as THREE from 'three';
import { G, Build, ink, MAT } from './gfx.js';
import { DRIVERS, KARTS, ITEM } from './sim.js';

const SKIN = [0xffc9a0, 0xf2b184, 0xc98457, 0x8d5a3a], WHITE = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, WOOD = 0xc78a4e, WOOD2 = 0x9c6433, STEEL = 0xaebccb;
const PI = Math.PI;

// Kopf, Körper und Arme. Hut, Haare und Gepäck kommen aus LOOKS.
function body(b, o) {
  const { skin, top, sleeve = top, hair, nose = skin, brow = hair ?? 0x5a3a22 } = o;
  b.add(G.caps(.3, .28), top, 0, .92, -.12, 0, 0, 0, 1.12, 1, .92);
  for (const s of [-1, 1]) {
    b.add(G.caps(.105, .3), sleeve, s * .37, 1.0, .1, 1.05, 0, s * -.25);
    b.add(G.ball(.125, 14, 10), o.glove ?? skin, s * .29, .93, .36);
    b.add(G.ball(.085, 12, 8), skin, s * .42, 1.52, -.06);                                   // Ohren
    b.add(G.ball(.1, 14, 10), WHITE, s * .16, 1.6, .34, 0, s * .3, 0, 1, 1.35, .6);          // Augen
    b.add(G.ball(.055, 12, 8), 0x1c1c28, s * .15, 1.6, .405, 0, s * .3, 0, 1, 1.35, .5);
    b.add(G.ball(.018, 6, 4), WHITE, s * .15 + .02, 1.635, .432);
    b.add(G.caps(.026, .1, 8), brow, s * .165, 1.785, .37, 0, 0, PI / 2 + s * (o.fierce ? .3 : -.18));
    b.add(G.ball(.07, 10, 8), o.cheek ?? 0xff9b86, s * .27, 1.46, .29, 0, 0, 0, 1, .7, .4);
  }
  b.add(G.ball(.43, 28, 20), skin, 0, 1.56, 0, 0, 0, 0, 1, 1.02, .95);
  b.add(G.ball(.085, 14, 10), nose, 0, 1.5, .43);
  if (!o.beard || o.smile) b.add(G.tor(.11, .022, 6, 14, PI), 0x8c2f2a, 0, 1.4, .372, .25, 0, PI);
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
const seat = (b, c) => { b.add(G.rbox(.72, .62, .14, .06), c, 0, .86, -.5, -.12); b.add(G.tor(.19, .035, 8, 20), DARK, 0, .93, .42, -.55); b.add(G.cyl(.03, .03, .34, 8), DARK, 0, .8, .52, -.95); };
const exhaust = b => { for (const s of [-1, 1]) { b.add(G.cyl(.075, .06, .4, 12), STEEL, s * .3, .5, -1.12, PI / 2 + .25); b.add(G.cyl(.05, .05, .02, 12), DARK, s * .3, .56, -1.32, PI / 2 + .25); } };
const BODIES = [
  (b, c) => { b.add(G.rbox(1.02, .4, 1.9, .16), c, 0, .46, -.1); b.add(G.ball(.5, 24, 16), c, 0, .48, .85, 0, 0, 0, 1, .48, .8); b.add(G.rbox(.24, .05, 1.0, .02), WHITE, 0, .67, .78, .12); b.add(G.ball(.24, 18, 12), WHITE, 0, .6, 1.12, 0, 0, 0, 1, .7, .6); for (const s of [-1, 1]) { b.add(G.rbox(.09, .16, 1.5, .05), WOOD, s * .53, .56, -.15); b.add(G.ball(.1), 0xfff3b0, s * .33, .58, 1.12); } b.add(G.caps(.07, .9, 10), WOOD2, 0, .36, 1.18, 0, 0, PI / 2); seat(b, WOOD); exhaust(b); },
  (b, c) => { b.add(G.lathe([[0, 0], [.35, .02], [.5, .12], [.56, .38], [.62, .5], [.66, .5], [.64, .43], [.58, .1], [.4, -.05], [0, -.06]], 28), WHITE, 0, .32, -.02, 0, 0, 0, .95, 1, 1.78); b.add(G.tor(.63, .055, 10, 30), c, 0, .82, -.02, PI / 2, 0, 0, .95, 1.78, 1); for (const s of [-1, 1]) for (const z of [-.7, .7]) b.add(G.ball(.12), GOLD, s * .38, .3, z); b.add(G.cyl(.05, .05, .3, 10), GOLD, 0, .95, 1.05); b.add(G.tor(.11, .045, 8, 14, PI), GOLD, 0, 1.1, .94, 0, PI / 2); for (const s of [-1, 1]) b.add(G.ball(.075), s > 0 ? 0xe5344a : 0x2f7fe0, s * .17, .95, 1.03); for (const [x, y, z, r] of [[-.42, .84, .5, .15], [.4, .85, .62, .17], [.45, .84, .25, .11], [-.4, .84, .75, .12], [.1, .84, .8, .13]]) b.add(G.ball(r, 12, 8), 0xe9f8ff, x, y, z); seat(b, c); exhaust(b); },
  (b, c) => { b.add(G.rbox(1.0, .1, 1.9, .04), WOOD2, 0, .4, -.05); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.add(G.rbox(.06, .12, 1.86, .025, 2), i === 1 ? c : WOOD, s * .53, .52 + i * .15, -.05, 0, 0, s * -.12); for (const z of [-.85, -.05, .78]) b.add(G.rbox(.09, .5, .09, .03, 2), WOOD2, s * .55, .65, z, 0, 0, s * -.12); } for (let i = 0; i < 3; i++) b.add(G.rbox(1.05, .12, .06, .025, 2), i === 1 ? c : WOOD, 0, .52 + i * .15, .92, .12); b.add(G.caps(.045, .85, 8), DARK, 0, .75, 1.3, .75); b.add(G.caps(.05, .34, 8), c, 0, 1.08, 1.62, 0, 0, PI / 2); seat(b, WOOD); exhaust(b); },
  (b, c) => { b.add(G.rbox(1.34, .2, .8, .09), DARK, 0, .27, .62); b.add(G.rbox(.8, .42, .95, .17), c, 0, .64, .72); b.add(G.rbox(.5, .22, .06, .03), DARK, 0, .62, 1.19); for (let i = 0; i < 4; i++) b.add(G.rbox(.44, .025, .04, .01, 1), STEEL, 0, .55 + i * .05, 1.21); for (const s of [-1, 1]) { b.add(G.ball(.1), 0xfff3b0, s * .27, .77, 1.14); b.add(G.rbox(.34, .1, .75, .05), c, s * .55, .78, -.62); } b.add(G.rbox(.82, .3, 1.0, .1), c, 0, .45, -.4); b.add(G.cyl(.06, .06, .42, 12), STEEL, .28, 1.0, .78); b.add(G.cyl(.08, .06, .08, 12), DARK, .28, 1.24, .78); for (let i = 0; i < 9; i++) b.add(G.cone(.03, .2, 5), 0x58b53a, -.6 + i * .15, .2, 1.02, .8 - (i % 3) * .3, 0, (i % 2) * .4 - .2); seat(b, DARK); exhaust(b); },
];
function wheelGeo() { const b = new Build(); b.add(G.tor(.23, .125, 12, 22), 0x2d2d3a, 0, 0, 0, 0, PI / 2); b.add(G.cyl(.18, .18, .2, 18), 0xf3f5f8, 0, 0, 0, 0, 0, PI / 2); b.add(G.ball(.09), 0xe22b26, 0, 0, 0, 0, 0, 0, 1.4, 1, 1); for (let i = 0; i < 5; i++) b.add(G.box(.215, .05, .13), 0x8c97a8, 0, Math.cos(i * 1.257) * .11, Math.sin(i * 1.257) * .11, i * 1.257); return b.geo(); }
let wheels;
const withInk = (g, w) => { const r = new THREE.Group(), m = new THREE.Mesh(g, MAT); m.castShadow = true; r.add(m, new THREE.Mesh(g, ink(w))); return r; };

export const HEIGHT = 2.32;
export function size(b) { let x = 0, y = 0; for (let i = 0; i < b.p.length; i += 3) { x = Math.max(x, Math.abs(b.p[i])); y = Math.max(y, b.p[i + 1]); } return { x: 2 * x, y, top: y }; }
export function kartModel(driver, kart) {
  const D = DRIVERS[driver], L = LOOKS[driver], root = new THREE.Group(), car = new THREE.Group(), man = new THREE.Group(); root.add(car);
  // Gleiche Maße für alle: Das Gepäck passt immer in denselben Raum, und jede Figur ist gleich hoch.
  const probe = new Build(); L.back(probe); const bb = size(probe), fit = Math.min(1.05 / bb.y, 1.0 / bb.x, .8);
  const b = new Build(); BODIES[kart](b, D.color); b.at(0, .62, -.98, 0, q => L.back(q), fit); car.add(b.figure());
  const f = new Build(); body(f, L.b); L.head(f); const top = size(f).top, fig = f.figure(.03); fig.scale.y = 1 + (HEIGHT / top - 1); man.add(fig); man.position.set(0, .02, -.12); car.add(man);
  wheels ??= wheelGeo(); const W = [];
  for (const [x, z, r] of [[-.68, .78, 1], [.68, .78, 1], [-.7, -.72, 1.12], [.7, -.72, 1.12]]) { const st = new THREE.Group(), w = withInk(wheels, .03); st.position.set(x, .35 * r, z); st.scale.setScalar(r); st.add(w); root.add(st); W.push({ st, w, front: z > 0 }); }
  // Regenschirm und Rakete, nur sichtbar, wenn sie an sind
  const u = new Build(); for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(1.45, 5, 8, i * PI / 4, PI / 4, 0, 1.25); u.add(g, i % 2 ? WHITE : 0xe5344a, 0, 0, 0, 0, 0, 0, 1, .75, 1); u.add(g, i % 2 ? 0xd5dbe4 : 0xb8283c, 0, -.03, 0, 0, 0, 0, .985, .73, .985); } u.add(G.cyl(.04, .04, 1.6, 8), DARK, 0, .4, 0); u.add(G.ball(.08), GOLD, 0, 1.15, 0);
  const um = u.mesh(MAT); um.material = MAT.clone(); um.material.side = THREE.DoubleSide; um.position.set(0, 1.75, -.1); um.visible = false; root.add(um);
  const r = new Build(); r.add(G.cyl(.62, .62, 2.3, 24), 0xe22b26, 0, .8, 0, PI / 2); r.add(G.cone(.7, 1.0, 24), 0x2166d1, 0, .8, 1.6, PI / 2); for (const z of [-.8, 0, .8]) r.add(G.cyl(.635, .635, .22, 24), GOLD, 0, .8, z, PI / 2); r.add(G.cyl(.09, .09, 4.4, 8), WOOD, .55, .3, -1.6, PI / 2); for (let i = 0; i < 5; i++) r.add(G.cone(.16, .16, 5), WHITE, Math.cos(i * 1.3) * .62, .8 + Math.sin(i * 1.3) * .62, -.4 + (i % 2) * .8);
  const rocket = r.figure(.05); rocket.visible = false; root.add(rocket);
  return { root, car, man, W, umbrella: um, rocket, color: new THREE.Color(D.color) };
}

// Items: fürs Rennen und als Bild in der Anzeige
const ITEM_BUILD = {
  [ITEM.WURST]: b => { b.add(G.rbox(1.5, .22, .85, .08), WHITE, 0, -.42, 0); for (let i = 0; i < 6; i++) b.add(G.cyl(.21, .21, .17, 16), i % 2 ? 0xb8552a : 0xa3441f, -.52 + i * .21, -.13, (i % 2) * .14 - .07, 0, 0, PI / 2 + .25); b.add(G.ball(.4, 18, 12), 0xd92b1c, 0, .06, 0, 0, 0, 0, 1.45, .35, .75); for (let i = 0; i < 7; i++) b.add(G.ball(.05, 6, 5), 0xffb52e, -.42 + i * .14, .17, Math.sin(i * 2) * .16); b.add(G.caps(.03, .6, 6), 0xe9c98e, .35, .4, 0, 0, 0, -.35); },
  [ITEM.BREZEL]: b => brezel(b),
  [ITEM.SEIL]: b => { for (let i = 0; i < 3; i++) b.add(G.tor(.42, .1, 8, 26), i % 2 ? 0xffd43a : 0xff8a1f, 0, -.12 + i * .16, 0, PI / 2 - .25); b.add(G.tor(.2, .07, 8, 18, 4.6), 0x9fb0c2, .5, -.35, .25, 0, .3, 1.2); b.add(G.tor(.2, .07, 8, 18, 4.6), 0x9fb0c2, -.45, .42, .1, 0, -.2, 4); },
  [ITEM.FASS]: b => barrel(b),
  [ITEM.SCHIRM]: b => { for (let i = 0; i < 8; i++) b.add(new THREE.SphereGeometry(.75, 5, 8, i * PI / 4, PI / 4, 0, 1.45), i % 2 ? WHITE : 0xe5344a, 0, -.1, 0, .25, 0, -.35); b.add(G.cyl(.045, .045, 1.2, 8), DARK, -.14, -.35, -.06, .25, 0, -.35); b.add(G.tor(.13, .045, 8, 14, PI), WOOD2, -.24, -.95, -.2, 0, 0, PI - .35); },
  [ITEM.BLITZER]: b => { b.add(G.rbox(.75, .95, .55, .1), 0xe4e9ef, 0, .12, 0); b.add(G.rbox(.76, .14, .56, .03), 0xff8a1f, 0, -.22, 0); b.add(G.cyl(.2, .2, .1, 20), DARK, 0, .3, .28, PI / 2); b.add(G.ball(.15), 0x5aa9ff, 0, .3, .32, 0, 0, 0, 1, 1, .5); b.add(G.rbox(.5, .14, .06, .03), 0xfff39a, 0, -.02, .28); b.add(G.cyl(.09, .11, .55, 12), 0x8c97a8, 0, -.6, 0); },
  [ITEM.RAKETE]: b => { b.add(G.cyl(.24, .24, .85, 20), 0xe22b26, .08, .1, 0, 0, 0, -.5); b.add(G.cone(.3, .42, 20), 0x2166d1, .385, .66, 0, 0, 0, -.5); for (const s of [-.24, .1]) b.add(G.cyl(.25, .25, .1, 20), GOLD, .08 + s * -.48 * -1, .1 + s * .88, 0, 0, 0, -.5); b.add(G.cyl(.035, .035, 1.3, 8), WOOD, -.32, -.35, .15, 0, 0, -.5); },
};
function brezel(b) { const c = 0xb8641f, d = 0xd98a35; b.add(G.tor(.33, .12, 10, 22, 4.4), c, -.3, .12, 0, 0, 0, .55); b.add(G.tor(.33, .12, 10, 22, 4.4), c, .3, .12, 0, 0, 0, -1.8); b.add(G.caps(.12, .62, 12), c, -.12, -.25, .05, 0, 0, .75); b.add(G.caps(.12, .62, 12), c, .12, -.25, -.05, 0, 0, -.75); b.add(G.ball(.16, 14, 10), d, 0, -.2, .02); for (let i = 0; i < 12; i++) b.add(G.box(.06, .06, .05), WHITE, Math.cos(i * 1.7) * .32 + (i % 2 ? .3 : -.3), .12 + Math.sin(i * 1.7) * .32, .11, i, i); }
function barrel(b) { b.add(G.cyl(.45, .45, 1.0, 22), 0x2f6fb8, 0, 0, 0); for (const y of [-.48, -.17, .17, .48]) b.add(G.tor(.45, .045, 8, 24), 0x255a99, 0, y, 0, PI / 2); b.add(G.cyl(.46, .46, .22, 22), 0xffd43a, 0, 0, 0); b.add(G.ball(.12, 10, 8), 0x1c1c28, 0, 0, .43, 0, 0, 0, 1, 1.2, .4); b.add(G.cyl(.09, .09, .06, 12), GOLD, .2, .52, 0); }
export function itemModel(id) { const b = new Build(); ITEM_BUILD[id](b); return b.figure(.04); }
export const itemGeo = id => { const b = new Build(); ITEM_BUILD[id](b); return b.geo(); };
