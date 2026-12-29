// Figuren, Karts und Items, alle aus runden Grundformen gebaut. Vorne ist +z, y = 0 ist der Boden.
import * as THREE from 'three';
import { G, Build, toon, setFine, fine, ink, MAT, FIG, REAL, PAT } from './gfx.js';
import { DRIVERS, ITEM } from './sim.js';
import { zwergBild, zwerg, schildBild, schildSteht, uhrBild, uhr, kaffeeBild, zettelBild, zettel, brezel } from './dinge.js';
import { figure, NECK } from './figuren.js';
import { BODIES, fahrwerk, STAND } from './karts.js';
import { GEPAECK } from './gepaeck.js';

const WHITE = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, WOOD = 0xc78a4e, WOOD2 = 0x9c6433, STEEL = 0xaebccb;
const PI = Math.PI;

// Reifen mit Profil, Felge aus Metall und Aufschrift der erfundenen Marke
// Je Reifenart (REIFEN in sim.js): Breite, Felge, Kappe. Radius bleibt gleich, die Trefferfläche sowieso
const RAD = [{ w: 1, felge: 0xaebccb, kappe: 0xe22b26 }, { w: 1.08, felge: 0xffc62e, kappe: 0x2a2a38 }, { w: 1.1, felge: 0x7a8a4a, kappe: 0xff7a1a }, { w: .72, felge: 0x6fe3f2, kappe: 0x2166d1 }, { w: 1.34, felge: 0xc9c4ba, kappe: 0x7b4fd6 }, { w: .95, felge: 0xf2f6fb, kappe: 0xc8102e }, { w: 1.05, felge: 0x2f7fe0, kappe: 0xf2f6fb }, { w: 1, felge: 0xdfe8f2, kappe: 0x2166d1 }, { w: 1.3, felge: 0xff9a1f, kappe: 0x5d8f2f }];
function wheelGeo(typ = 0) {
  const b = new Build(), RB = 0x2d2d3a, { felge, kappe } = RAD[typ]; b.add(G.lathe([[.17, -.13], [.24, -.145], [.3, -.14], [.335, -.115], [.345, -.07], [.347, 0], [.345, .07], [.335, .115], [.3, .14], [.24, .145], [.17, .13]], 36), RB, 0, 0, 0, 0, 0, PI / 2);
  // Regenreifen: tiefe Pfeilrillen, blaue Wasserlinie. Spikes: Stahlstifte. Ballonreifen: runder Wulst mit breiten Paddeln
  if (typ === 6) { for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { const a = i * PI / 8; b.add(G.rbox(.15, .05, .05, .012, 1), RB, s * .07, Math.cos(a) * .35, Math.sin(a) * .35, a, s * .75, 0); } b.add(G.tor(.342, .012, 6, 40), 0x2f7fe0, 0, 0, 0, 0, PI / 2); for (const s of [-1, 1]) b.add(G.tor(.265, .012, 6, 36), 0x5ac8ff, s * .146, 0, 0, 0, PI / 2); }
  else if (typ === 7) { for (let i = 0; i < 18; i++) for (const q of [-.095, 0, .095]) { const a = (i + (q ? 0 : .5)) * PI / 9; b.add(G.rbox(.07, .03, .07, .01, 1), RB, q, Math.cos(a) * .347, Math.sin(a) * .347, a); b.add(G.cone(.016, .045, 6), 0xdfe8f2, q, Math.cos(a) * .378, Math.sin(a) * .378, a); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.add(G.rbox(.012, .09, .018, .004, 1), 0xf2f6fb, s * .146, Math.cos(a) * .27, Math.sin(a) * .27, a); } }
  else if (typ === 8) { b.add(G.tor(.262, .098, 14, 40), RB, 0, 0, 0, 0, PI / 2, 0, 1, 1, 1.35); for (let i = 0; i < 14; i++) { const a = i * PI / 7; b.add(G.rbox(.2, .04, .05, .015, 1), RB, 0, Math.cos(a) * .358, Math.sin(a) * .358, a); } for (const s of [-1, 1]) b.add(G.tor(.2, .016, 6, 32), 0xff9a1f, s * .15, 0, 0, 0, PI / 2); }
  else if (typ === 2) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) * PI / 6; b.add(G.rbox(.13, .07, .1, .016, 1), RB, s * .08, Math.cos(a) * .352, Math.sin(a) * .352, a, s * .2, 0); }
  else if (typ === 1) for (const s of [-1, 1]) b.add(G.tor(.3, .014, 6, 36), 0xe22b26, s * .141, 0, 0, 0, PI / 2);
  else for (let i = 0; i < 20; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) * PI / 10; b.add(G.box(.105, .024, .058), RB, s * .065, Math.cos(a) * .348, Math.sin(a) * .348, a, typ === 3 ? 0 : s * .35, 0); }
  if (typ === 5) for (const s of [-1, 1]) { b.add(G.tor(.232, .034, 8, 36), 0xfdfbf4, s * .132, 0, 0, 0, PI / 2); }
  b.add(G.cyl(.175, .175, .24, 28), 0x565d6b, 0, 0, 0, 0, 0, PI / 2); for (const s of [-1, 1]) { b.add(G.tor(.178, .017, 8, 30), felge, s * .135, 0, 0, 0, PI / 2); b.add(G.cyl(.065, .075, .04, 18), kappe, s * .135, 0, 0, 0, 0, PI / 2); b.add(G.ball(.03, 10, 8), 0xffc62e, s * .158, 0, 0, 0, 0, 0, .6, 1, 1); for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.add(G.rbox(.035, .1, .052, .012, 1), felge, s * .128, Math.cos(a) * .115, Math.sin(a) * .115, a); b.add(G.ball(.012, 6, 4), 0xaebccb, s * .152, Math.cos(a + .63) * .05, Math.sin(a + .63) * .05); } }
  return b.geo();
}
let sideTex; const SIDE = new THREE.RingGeometry(.2, .325, 36);
const sideMat = () => { if (!sideTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e9e4d6'; x.font = '700 27px Barlow'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const o of [0, PI]) [...'REIFEN RUDI'].forEach((q, i) => { x.save(); x.translate(128, 128); x.rotate(o + (i - 5) * .19); x.fillText(q, 0, -103); x.restore(); }); sideTex = new THREE.CanvasTexture(c); sideTex.colorSpace = THREE.SRGBColorSpace; } return toon({ map: sideTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
const wheels = {};
const withInk = (g, w) => { const r = new THREE.Group(), m = new THREE.Mesh(g, FIG); m.castShadow = true; r.add(m); if (!REAL) r.add(new THREE.Mesh(g, ink(w))); return r; };

const PLATE = new THREE.PlaneGeometry(.78, .19), plates = {}, TOWN = ['HH', 'S', 'E', 'HRO', 'M', 'B', 'K', 'N', 'KA', 'MS', 'DD', 'F', 'BN', 'H', 'EF', 'SB', 'L', 'HB', 'P', 'GÖ', 'J', 'WOB', 'WE', 'C'];
function plateMat(d) {
  if (plates[d]) return plates[d]; const c = document.createElement('canvas'); c.width = 1152; c.height = 282; const x = c.getContext('2d'); x.scale(3, 3); x.fillStyle = '#1d1d1b'; x.fillRect(0, 0, 384, 94); x.fillStyle = '#fff'; x.fillRect(5, 5, 374, 84); x.fillStyle = '#1446a8'; x.fillRect(5, 5, 40, 84); x.fillStyle = '#fff'; x.font = '700 30px Barlow'; x.textAlign = 'center'; x.fillText('D', 25, 78); x.strokeStyle = '#ffcf1f'; x.lineWidth = 4; x.setLineDash([3, 4]); x.beginPath(); x.arc(25, 30, 12, 0, 7); x.stroke();
  const n = DRIVERS[d].name.replace('Dr. ', '').split(/[ -]/); x.fillStyle = '#1d1d1b'; x.font = '700 70px Barlow'; x.fillText(`${TOWN[d % TOWN.length]} ${n[0][0]}${n[1][0]} ${(d * 37) % 90 + 10}`, 212, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return plates[d] = new THREE.MeshBasicMaterial({ map: t });
}
// Größe eines Bauteils, für gleichen Platz bei allen
export function size(b) { let x = 0, y = 0; for (let i = 0; i < b.p.length; i += 3) { x = Math.max(x, Math.abs(b.p[i])); y = Math.max(y, b.p[i + 1]); } return { x: 2 * x, y }; }
// Das Gepäck passt immer in denselben Raum
const luggage = (b, d, hoch = 0) => { const probe = new Build(); GEPAECK[d](probe); const s = size(probe); b.at(0, .62 + hoch, -.98, 0, q => GEPAECK[d](q), Math.min(1.05 / s.y, 1.0 / s.x, .8)); };
const aufbau = (b, kart, color) => b.as(PAT.gloss, () => BODIES[kart](b, color));
// Lack: nur die Flächen in der Berufsfarbe (auch heller und dunkler) und die Kleidung bekommen ihn
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const aufStrecke = (p, a, b, bis) => { const d = b.map((v, i) => v - a[i]), t = Math.max(0, Math.min(bis, d.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / (d.reduce((s, v) => s + v * v, 0) || 1))); return Math.hypot(...d.map((v, i) => a[i] + v * t - p[i])) < .012; };
function lackiere(b, von, bis, lack, farbe) {
  const c = lin(farbe), W = lin(WHITE), S = lin(0x14141c);
  for (let i = von; i < bis; i++) { const p = [b.c[i * 3], b.c[i * 3 + 1], b.c[i * 3 + 2]], k = b.kd[i]; if (k === PAT.cloth || ((k === PAT.gloss || !k) && (aufStrecke(p, c, W, .75) || aufStrecke(p, c, S, .5)))) b.kd[i] = 19 + lack; }
}
const kleid = new Map();
function mitLack(g, lack) {
  if (!lack) return g; const key = g.uuid + lack; let n = kleid.get(key);
  if (!n) { n = g.clone(); const k = n.attributes.kind.array; for (let i = 0; i < k.length; i++) if (k[i] === PAT.cloth) k[i] = 19 + lack; kleid.set(key, n); }
  return n;
}
// Einfaches Kart aus einem Stück für die Ferne. Gleiche Maße und Farben, viel weniger Dreiecke
const farGeo = {};
export function far(driver, kart, reifen = 0, lack = 0) {
  return farGeo[`${driver},${kart},${reifen},${lack},${REAL}`] ??= (() => {
    const f = fine(); setFine(.25); const b = new Build(null, .075), F = figure(driver, 8); aufbau(b, kart, DRIVERS[driver].color); if (lack) lackiere(b, 0, b.p.length / 3, lack, DRIVERS[driver].color); luggage(b, driver); const vorher = b.p.length / 3; b.at(0, .02, -.12, 0, q => { for (const k of ['head', 'torso', 'eyes']) q.geo2(F.g[k]); q.geo2(F.g.mouths[0]); }); if (lack) lackiere(b, vorher, b.p.length / 3, lack, DRIVERS[driver].color);
    for (const s of [-1, 1]) for (const z of [.78, -.72]) { b.add(G.cyl(.36, .36, .28 * RAD[reifen].w, 14), 0x2d2d3a, s * .69, .36, z, 0, 0, PI / 2); b.add(G.cyl(.18, .18, .3 * RAD[reifen].w, 10), RAD[reifen].felge, s * .69, .36, z, 0, 0, PI / 2); } setFine(f); return b.geo();
  })();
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
export function kartModel(driver, kart, own = true, leer = false, reifen = 0, lack = 0) {
  const color = DRIVERS[driver].color, root = new THREE.Group(), car = new THREE.Group(), man = new THREE.Group(), head = new THREE.Group(); root.add(car);
  const b = new Build(); aufbau(b, kart, color); fahrwerk(b, color, kart); if (lack) lackiere(b, 0, b.p.length / 3, lack, color); if (!leer) luggage(b, driver, STAND[kart]?.[7]); car.add(b.figure());
  // leer: nur das Kart, für die Bilder in der Werkstatt. Der Kopf dreht sich am Hals. Das eigene Kart ist am feinsten, die anderen sieht man selten so nah
  const N = figure(driver, own ? (fine() > .9 ? 1.45 : 2) : fine() > .7 ? 2.6 : fine() > .5 ? 3.4 : 4.4).g, hold = g => { const r = new THREE.Group(), m = new THREE.Mesh(g, FIG); m.castShadow = m.receiveShadow = true; r.add(m); if (!REAL) r.add(new THREE.Mesh(g, ink(.018))); return r; };
  const skull = hold(mitLack(N.head, lack)); head.position.y = NECK; skull.position.y = -NECK; head.add(skull); man.add(hold(mitLack(N.torso, lack)), head); man.position.set(0, .02, -.12); car.add(man);
  // Augen, Lider und Mund bewegen sich, das Kennzeichen sitzt am Heck
  const part = g => { const m = new THREE.Mesh(g, FIG); m.position.y = -NECK; head.add(m); return m; }, eyes = part(N.eyes), lids = part(N.lids), mouths = N.mouths.map(part); lids.visible = mouths[1].visible = mouths[2].visible = false;
  const plate = new THREE.Mesh(PLATE, plateMat(driver)); plate.position.set(0, .33 + (STAND[kart]?.[7] || 0), -1.21); plate.rotation.y = PI; car.add(plate);
  const wheel = wheels[`${fine()},${reifen}`] ??= wheelGeo(reifen); const W = []; let sides;
  const Q = STAND[kart], breit = Q ? Q[6] : 1; for (const [x, z, r] of !Q ? [[-.68, .78, 1], [.68, .78, 1], [-.7, -.72, 1.12], [.7, -.72, 1.12]] : Q[0] ? [[-Q[0], Q[1], Q[2]], [Q[0], Q[1], Q[2]], [-Q[3], Q[4], Q[5]], [Q[3], Q[4], Q[5]]] : [[.001, Q[1], Q[2]], [.001, Q[4], Q[5]]]) { const st = new THREE.Group(), w = withInk(wheel, .03); st.position.set(x, .35 * r, z); st.scale.setScalar(r); w.scale.x = RAD[reifen].w * breit; st.add(w); if (REAL) { const t = new THREE.Mesh(SIDE, sides ??= sideMat()); t.position.x = Math.sign(x) * .1465; t.rotation.y = Math.sign(x) * PI / 2; w.add(t); } root.add(st); W.push({ st, w, front: z > 0 }); }
  // Regenschirm und Rakete, nur sichtbar, wenn sie an sind
  const extra = extras(), um = extra.um, rocket = extra.rocket; root.add(extra.root);
  const dist = new THREE.Mesh(far(driver, kart, reifen, lack), FIG); dist.castShadow = true; dist.visible = false; root.add(dist);
  if (!own) root.traverse(o => { if (o.isMesh && o !== dist) o.castShadow = false; }); rocket.traverse(o => { o.castShadow = o.isMesh; });
  return { root, car, own, dist, man, head, eyes, mouths, lids, W, umbrella: um, rocket, uhr: extra.uhr, sign: extra.sign, ticket: extra.tk, color: new THREE.Color(color) };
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
function barrel(b) { b.add(G.cyl(.45, .45, 1.0, 22), 0x2f6fb8, 0, 0, 0); for (const y of [-.48, -.17, .17, .48]) b.add(G.tor(.45, .045, 8, 24), 0x255a99, 0, y, 0, PI / 2); b.add(G.cyl(.46, .46, .22, 22), 0xffd43a, 0, 0, 0); b.add(G.ball(.12, 10, 8), 0x1c1c28, 0, 0, .43, 0, 0, 0, 1, 1.2, .4); b.add(G.cyl(.09, .09, .06, 12), GOLD, .2, .52, 0); }
export function itemModel(id) { const b = new Build(); ITEM_BUILD[id](b); return b.figure(.04); }
export const itemGeo = id => { const b = new Build(); ITEM_BUILD[id](b); return b.geo(); };
