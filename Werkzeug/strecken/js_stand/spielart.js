// Modelle für die besonderen Rennen: die Kehrmaschine im K.-o.-Rennen und die Fahnen im Team-Rennen
import * as THREE from 'three';
import { G, Build, PAT } from './gfx.js';
import { TEAMS } from './sim.js';

const PI = Math.PI, ORANGE = 0xff7a14, WEISS = 0xf7f7f2, ROT = 0xd8232a, DUNKEL = 0x2a2a38, STAHL = 0xaebccb, GLAS = 0x7fc4ea, GELB = 0xffc62e;

// Orange Kehrmaschine der Straßenreinigung. Vorne ist +z. Zwei Teller- und eine Walzenbürste drehen sich, obendrauf blinkt es
export function kehrmaschine() {
  const root = new THREE.Group(), b = new Build();
  b.as(PAT.gloss, () => {
    b.add(G.rbox(2.3, 1.5, 2.7, .22), ORANGE, 0, 1.55, -.75); b.add(G.rbox(2.2, .9, 1.5, .24), ORANGE, 0, 1.05, 1.15);          // Behälter und Vorderwagen
    b.add(G.rbox(2.12, 1.3, 1.5, .26), GLAS, 0, 1.95, 1.0); b.add(G.rbox(2.26, .2, 1.7, .09), WEISS, 0, 2.62, .95);               // Kabine
  });
  for (const s of [-1, 1]) for (const z of [.3, 1.7]) b.add(G.rbox(.14, 1.3, .14, .05), ORANGE, s * 1.0, 2.0, z);
  b.add(G.rbox(2.34, .22, 2.74, .06), WEISS, 0, 1.5, -.75); b.add(G.rbox(2.36, .34, .1, .04), DUNKEL, 0, .72, 1.92);
  for (let i = 0; i < 7; i++) b.add(G.rbox(.33, .3, .06, .02), i % 2 ? WEISS : ROT, -.99 + i * .33, .72, 1.97);                    // Warnstreifen
  for (const s of [-1, 1]) {
    b.add(G.cyl(.2, .2, .1, 18), 0xfff6cf, s * .74, 1.15, 1.92, PI / 2); b.add(G.tor(.2, .04, 8, 20), STAHL, s * .74, 1.15, 1.95);
    b.add(G.rbox(.12, .5, .3, .05), DUNKEL, s * 1.28, 2.1, 1.7); b.add(G.caps(.04, .3, 8), DUNKEL, s * 1.16, 2.3, 1.68, 0, 0, PI / 2);
    for (const z of [-1.55, 1.0]) { b.add(G.cyl(.46, .46, .34, 22), DUNKEL, s * 1.06, .46, z, 0, 0, PI / 2); b.add(G.cyl(.24, .24, .36, 16), WEISS, s * 1.07, .46, z, 0, 0, PI / 2); }
    b.add(G.caps(.07, .8, 10), STAHL, s * 1.0, .62, 2.0, 1.1, 0, s * .5);                                                         // Arme der Bürsten
  }
  b.add(G.tor(.42, .13, 12, 20, PI), DUNKEL, 0, 2.3, -1.2, 0, PI / 2); b.add(G.cyl(.09, .11, .7, 12), STAHL, -.85, 2.6, -1.6);        // Saugschlauch, Auspuff
  b.add(G.caps(.03, .8, 8), WEISS, 0, 2.05, 1.78, 0, 0, .9);                                                                       // Scheibenwischer
  root.add(b.figure(.04));
  const teller = [-1, 1].map(s => { const t = new Build(); t.add(G.cyl(.3, .4, .14, 20), GELB, 0, .2, 0); for (let i = 0; i < 22; i++) { const a = i * PI / 11; t.add(G.caps(.045, .34, 6), i % 2 ? 0x2f8fe0 : 0x1b5fa8, Math.cos(a) * .52, .1, Math.sin(a) * .52, Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05); } const g = t.figure(.02); g.position.set(s * .95, .02, 2.55); root.add(g); return g; });
  const w = new Build(); w.add(G.cyl(.16, .16, 1.9, 14), GELB, 0, 0, 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) for (let j = 0; j < 10; j++) { const a = j * PI / 5 + i * .3; w.add(G.caps(.05, .16, 6), (i + j) % 2 ? 0x2f8fe0 : 0x1b5fa8, -.84 + i * .21, Math.cos(a) * .24, Math.sin(a) * .24, a); } const walze = w.figure(.02); walze.position.set(0, .34, 2.15); root.add(walze);
  const licht = [-1, 1].map(s => { const g = new THREE.Mesh(G.cyl(.16, .2, .3, 14), new THREE.MeshBasicMaterial({ color: 0xffa01e, toneMapped: false })); g.position.set(s * .78, 2.88, .95); root.add(g); return g; });
  return { root, teller, walze, licht };
}

// Wimpel hinten am Kart in der Farbe der Mannschaft. Gleich groß für alle, damit man Freund und Gegner sofort erkennt
export function flagge(team) {
  const root = new THREE.Group(), b = new Build(); b.as(PAT.metal, () => { b.add(G.cyl(.03, .04, 1.9, 8), 0xe6ecf3, 0, .95, 0); b.add(G.ball(.08, 10, 8), GELB, 0, 1.93, 0); }); root.add(b.mesh());
  const t = new Build(); t.as(PAT.cloth, () => { const f = TEAMS[team].color; t.add(G.rbox(.05, .52, .86, .02), f, 0, 0, -.46); t.add(G.rbox(.06, .14, .86, .02), WEISS, 0, 0, -.46); }); const tuch = t.mesh(); tuch.position.y = 1.56; root.add(tuch);
  return { root, tuch };
}
