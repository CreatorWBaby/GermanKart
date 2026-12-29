// Podest und Pokal für die Siegerehrung
import * as THREE from 'three';
import { G, Build, PAT } from './gfx.js';
import { schrift } from './dinge.js';

const PI = Math.PI, GOLD = 0xffc62e, SILBER = 0xcfd8e3, BRONZE = 0xd98a4a, BLAU = 0x0b57a4, WEISS = 0xf7f7f2, ROT = 0xd8232a;
export const PLATZ = [[0, 2.35], [-4.1, 1.6], [4.1, 1.05]];               // Mitte und Höhe der Stufen für Platz 1, 2 und 3

// Eigener Pokal: ein goldener Bierkrug-Kelch mit zwei Brezelgriffen und einem Stern
function pokal(b, art) {
  const M = art === 'cup' ? 0xffd45a : GOLD;
  b.as(PAT.metal, () => {
    b.add(G.lathe([[0, 0], [.62, 0], [.62, .1], [.3, .2], [.16, .42], [.16, .62], [.34, .74], [.62, .98], [.74, 1.4], [.78, 1.9], [.84, 1.96], [.84, 2.04], [.72, 2.04], [.66, 1.5], [0, 1.1]], 32), M, 0, .5, 0);
    for (const s of [-1, 1]) { b.add(G.tor(.34, .075, 12, 24, PI * 1.35), M, s * .92, 1.98, 0, 0, 0, s > 0 ? -PI * .68 : PI * .33); b.add(G.tor(.17, .06, 10, 18), M, s * .98, 1.93, 0); }
    b.add(G.tor(.735, .05, 8, 32), 0xe5a91c, 0, 1.86, 0, PI / 2);
    for (let i = 0; i < 12; i++) b.add(G.ball(.05, 8, 6), 0xe5a91c, Math.cos(i * PI / 6) * .6, 1.45, Math.sin(i * PI / 6) * .6);
  });
  b.as(PAT.gloss, () => { b.add(G.cyl(.7, .78, .5, 32), 0x23222e, 0, .25, 0); b.add(G.rbox(.7, .24, .06, .02), M, 0, .25, .76); });
  for (const z of [-1, 1]) for (let i = 0; i < 5; i++) b.add(G.cone(.09, .3, 4), 0xffffff, Math.sin(i * PI * .4) * .17, 1.62 + Math.cos(i * PI * .4) * .17, z * .72, 0, 0, -i * PI * .4, 1, 1, .4);
}

export function podest(art) {
  const root = new THREE.Group(), b = new Build();
  b.add(G.rbox(15.6, .32, 7.2, .1), BLAU, 0, .12, 0); b.add(G.rbox(15.2, .1, 6.8, .04), WEISS, 0, .3, 0);
  b.as(PAT.cloth, () => { b.add(G.box(3, .05, 1.2), ROT, 0, .37, 3); b.add(G.box(3, .05, 9), ROT, 0, .06, 8.05); }); for (const s of [-1, 1]) { b.add(G.box(.14, .06, 9), GOLD, s * 1.4, .065, 8.05); b.add(G.box(.14, .06, 1.2), GOLD, s * 1.4, .375, 3); }
  PLATZ.forEach(([x, h], i) => {
    const farbe = [GOLD, SILBER, BRONZE][i]; b.add(G.rbox(4, h - .4, 4.6, .12), WEISS, x, .3 + (h - .4) / 2, 0); b.as(PAT.metal, () => b.add(G.rbox(4.1, .16, 4.7, .06), farbe, x, h - .08, 0));
    b.as(PAT.gloss, () => b.add(G.cyl(.62, .62, .08, 32), BLAU, x, h * .5 + .06, 2.3, PI / 2)); b.add(G.tor(.62, .05, 8, 32), farbe, x, h * .5 + .06, 2.34); schrift(b, String(i + 1), x + .06, h * .5 + .06, 2.35, .52, WEISS, .24);
  });
  // Fahnenmasten mit Wimpelkette und Blumenkübel
  for (const s of [-1, 1]) {
    b.as(PAT.metal, () => { b.add(G.cyl(.07, .09, 7, 12), 0xdfe6ee, s * 7.2, 3.6, -2.6); b.add(G.ball(.16), GOLD, s * 7.2, 7.16, -2.6); });
    [0x1d1d1b, 0xdd1f26, 0xffce1f].forEach((c, i) => b.as(PAT.cloth, () => b.add(G.box(1.9, .42, .04), c, s * 8.2, 6.6 - i * .42, -2.6)));
    b.add(G.cyl(.62, .46, .8, 20), 0xb5653a, s * 6.9, .75, 2.6); b.add(G.tor(.6, .07, 8, 24), 0xc9764a, s * 6.9, 1.12, 2.6, PI / 2); b.as(PAT.leaf, () => b.add(G.ball(.62), 0x3f9a3d, s * 6.9, 1.4, 2.6, 0, 0, 0, 1, .75, 1));
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .18 + (i % 4) * .13; b.add(G.ball(.12, 10, 8), [0xe22b26, 0xffcf1f, 0xffffff, 0xff7ab8][i % 4], s * 6.9 + Math.cos(a) * r, 1.86 - r * r * .9, 2.6 + Math.sin(a) * r, 0, 0, 0, 1, .7, 1); }
  }
  for (let i = 1; i < 18; i++) { const u = i / 18, x = -7.2 + 14.4 * u, y = 6.6 - Math.sin(u * PI) * 1.5; b.as(PAT.cloth, () => b.add(G.cone(.26, .5, 3), [0x1d1d1b, 0xdd1f26, 0xffce1f, 0x2f8fe0][i % 4], x, y - .25, -2.6, PI, 0, 0, 1, 1, .12)); b.add(G.box(.84, .03, .03), 0xffffff, x - .4, y + (i > 9 ? .09 : -.09) * Math.abs(Math.cos(u * PI)) * 2, -2.6, 0, 0, Math.cos(u * PI) * -.33); }
  root.add(b.mesh());
  const p = new Build(); pokal(p, art); const cup = p.figure(.03); cup.position.set(-2.05, .34, 3.05); cup.scale.setScalar(.62); root.add(cup);
  return { root, pokal: cup };
}
