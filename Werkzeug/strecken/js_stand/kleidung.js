// Frisuren, Bärte, Mützen und Kleidungsstücke für die Fahrer. Die Berufe in berufe.js ziehen sich daraus an.
import * as THREE from 'three';
import { G, PAT } from './gfx.js';

export const PI = Math.PI, sin = Math.sin, cos = Math.cos, WHITE = 0xffffff, INK = 0x17131a;
export const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Stofffalten rund um einen Punkt, quer zur Richtung d
export const fold = (c, R, d, f, amp) => { const l = Math.hypot(...d), [dx, dy, dz] = d.map(v => v / l); return (x, y, z) => { const a = x - c[0], b = y - c[1], e = z - c[2], r = Math.sqrt(a * a + b * b + e * e) / R; if (r > 1) return 0; const u = a * dx + b * dy + e * dz; return amp * sin(u * f + 2.2 * sin(a * 19 + e * 13 + c[0] * 40) + b * 9) * (1 - r) * (1 - r) * 2.2; }; };
// Strähnen im Haar, laufen vom Wirbel nach außen
export const strands = (amp, n = 22, cx = 0, cz = -.06) => (x, y, z) => { const a = Math.atan2(x - cx, z - cz), b = y * 9; return amp * (sin(a * n + sin(b) * 1.6) * .6 + sin(a * n * .43 + 1.3 + b * .5) * .8); };
// Kopfhaar als Kappe, die der Schädelform folgt: vorn frei für das Gesicht. line = Haaransatz
export const cap = (f, { line = 1.84, thick = .02, back = 1.42, side = 1.6 } = {}) => f.ball(0, 1.705, -.045, .258 + thick, .258 + thick, .268 + thick).box(0, line - .3, .3, .8, .6, .36, .03, { cut: 1, k: .03 }).box(0, side - .3, .11, .8, .6, .2, .02, { cut: 1, k: .03 }).box(0, back - .3, -.1, .8, .6, .7, .02, { cut: 1, k: .03 });
export const button = (b, x, y, z, c, r = .017, n = [0, 0, 1]) => { b.as(PAT.gloss, () => { b.add(G.cyl(r, r, .009, 14), c, x, y, z, PI / 2 - .1); b.add(G.tor(r * .86, r * .2, 6, 14), mix(c, WHITE, .25), x, y, z + .005, -.1); for (const s of [-1, 1]) b.add(G.ball(.0028, 5, 4), mix(c, INK, .7), x + s * .005, y, z + .006); }); };
export const stitch = (b, pts, c, r = .0032) => { const q = new THREE.CatmullRomCurve3(pts), n = Math.round(q.getLength() / .02); for (let i = 0; i < n; i++) { const A = q.getPointAt((i + .2) / n), B = q.getPointAt((i + .75) / n), d = B.clone().sub(A), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())), m = A.add(B).multiplyScalar(.5); b.add(G.caps(r, Math.max(.002, l - r), 5), c, m.x, m.y, m.z, e.x, e.y, e.z); } };
export const chestAt = (f, x, y, d = 0) => V(x, y, (f.top.front(x, y) ?? .05) + d);


/* ---------- Muster ---------- */
export const karo = (c, n = .05, a = .8) => { const C = new THREE.Color(c); return (x, y, z) => { const w = (Math.floor((x + z * .7 + 9) / n) & 1) + (Math.floor((y + 9) / n) & 1); return w ? [C, w * .5 * a] : null; }; };
export const streifen = (c, n = .04, hoch = false) => { const C = new THREE.Color(c); return (x, y, z) => Math.floor(((hoch ? Math.atan2(x, z + .1) * .24 : y) + 9) / n) & 1 ? [C, 1] : null; };
export const kleckse = (cols, n = 26, seed = 1, R = .05) => { const L = Array.from({ length: n }, (_, i) => { const h = k => { const v = Math.sin((i + seed) * 91.7 + k * 47.3) * 4375.5; return v - Math.floor(v); }; return [(h(1) - .5) * .5, .72 + h(2) * .5, (h(3) - .5) * .9, R * (.35 + h(4) * .75), new THREE.Color(cols[i % cols.length])]; }); return (x, y, z) => { for (const q of L) if ((x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2 < q[3] ** 2) return [q[4], 1]; return null; }; };

/* ---------- Haare und Bärte ---------- */
const kraus = (x, y, z) => .0075 * sin(x * 85 + sin(z * 55) * 1.5) * sin(y * 82) * sin(z * 80 + 1);
export function haar(f, c, { locke = 0, n = 30, amp = .0036, ...o } = {}) { const h = f.head(c, { kind: PAT.hair, k: .022 }); cap(h, o); h.wave(locke ? kraus : strands(amp, n), .008); return h; }
export function locken(f, c, L, k = .02) { const h = f.head(c, { kind: PAT.hair, k }); for (const q of L) h.ball(...q); h.wave((x, y, z) => .008 * sin(x * 62 + 2 * sin(z * 38)) * sin(y * 64 + z * 9) + .004 * sin(z * 120 + x * 40), .012); return h; }
export function zopf(f, c, s, { schleife = 0xd8322a, n = 9, dick = 1 } = {}) {
  const z = f.head(c, { kind: PAT.hair, k: .012, res: .0105 }); z.rope([[s * .13, 1.5, -.2, .06], [s * .2, 1.45, -.13, .05]]); let p;
  for (let i = 0; i < n; i++) { const y = 1.45 - i * .044, x = s * (.205 + .03 * sin(i * .4)), q = -.13 + i * .03, r = (.05 - i * .002) * dick; for (const e of [-1, 1]) z.ball(x + e * .019, y + (e > 0 ? .012 : -.01), q + e * .006, r * .72, r * 1.05, r * .74, { rot: [0, 0, e * .55] }); p = [x, y, q]; }
  const tip = f.head(mix(c, WHITE, .2), { kind: PAT.hair, k: .01, res: .0105 }); tip.rope([[p[0], p[1] - .055, p[2] + .005, .024], [p[0] + .004, p[1] - .1, p[2] + .012, .02], [p[0] - .002, p[1] - .145, p[2] + .01, .005]]);
  const b = f.head(schleife, { k: .01, res: .0095 }); b.ring(p[0], p[1] - .045, p[2] + .003, .025, .012).pair(e => b.ball(p[0] + e * .035, p[1] - .042, p[2] + .02, .028, .019, .012, { rot: [0, 0, e * .4] })); return z;
}
export function dutt(f, c, x, y, z, r, band) { const h = f.head(c, { kind: PAT.hair, k: .03 }); h.ball(x, y, z, r, r * .94, r).wave((X, Y, Z) => { const a = Math.atan2(Y - y, X - x), d = Math.hypot(X - x, Y - y); return .006 * sin(a * 2 + d * 95); }, .008); if (band) { const l = Math.hypot(x, y - 1.7, z + .04) || 1, b = f.head(band, { k: .01 }); const q = [x - x / l * r * .85, y - (y - 1.7) / l * r * .85, z - (z + .04) / l * r * .85]; b.ball(...q, r * .62, r * .62, r * .62); } return h; }
export function schnauzer(f, c, { w = .12, d = .021, hang = 0, voll = 0 } = {}) { const m = f.head(c, { kind: PAT.hair, k: .012, res: .0085 }), Z = (x, y) => (f.skull.front(x, y) ?? .2) + d * .45; m.pair(s => { m.rope([[s * .012, 1.507, d * .85], [s * w * .45, 1.503, d * 1.1], [s * w * .8, 1.492 - hang * .3, d * .85], [s * w, 1.482 - hang, d * .42]].map(([x, y, r]) => [x, y, Z(x, y), r])); if (voll) m.rope([[s * .02, 1.485, d], [s * w * .6, 1.468, d * .9]].map(([x, y, r]) => [x, y, Z(x, y) + .008, r])); }).wave((x, y) => .003 * sin(x * 150 + y * 60), .005); return m; }
export function vollbart(f, c, { lang = 0, lippe = 1, locke = 1 } = {}) {
  const b = f.head(c, { kind: PAT.hair, k: .03, res: .0098 }); b.ball(0, 1.455, .06, .198, .125, .178).ball(0, 1.385 - lang * .4, .145, .085 + lang * .3, .062 + lang * .55, .07, { k: .05 }).pair(s => b.cone(s * .237, 1.6, .02, s * .2, 1.5, .06, .022, .035, { k: .04 })).box(0, 1.72, .1, 1, .37, 1, .04, { cut: 1, k: .03 }).ball(0, 1.468, .25, .088, .04, .1, { cut: 1, k: .018 }).pair(s => b.ball(s * .13, 1.575, .2, .085, .085, .1, { cut: 1, k: .025 }));
  if (lippe) b.rope([[-.1, 1.462, .232, .013], [-.055, 1.503, .262, .0185], [0, 1.512, .278, .014], [.055, 1.503, .262, .0185], [.1, 1.462, .232, .013]], { k: .018 });
  b.wave(locke ? (x, y, z) => .004 * sin(x * 90 + 1.5 * sin(y * 60)) * sin(y * 55 + z * 60) : (x, y, z) => .0045 * sin(x * 85 + sin(y * 30)), .007); return b;
}
export const stoppeln = (h, c, a = .45) => h.pair(s => h.paint(s * .1, 1.44, .13, .13, .1, .17, c, a, .8)).paint(0, 1.4, .16, .14, .07, .13, c, a, .7).paint(0, 1.505, .27, .09, .02, .06, c, a, .8);
export const sprossen = (f, c) => { for (const [x, y] of [[.075, 1.553], [.1, 1.566], [.118, 1.545], [.092, 1.537], [.137, 1.562], [.028, 1.6]]) for (const s of [-1, 1]) { const p = f.on(s * x, y + s * .004); f.hb.as(PAT.skin, () => f.hb.add(G.ball(.0062, 8, 6), c, p.x, p.y, p.z, 0, 0, 0, 1, .85, .35)); } };

/* ---------- Kopfbedeckungen ---------- */
export function helm(f, c, { glanz = 1, nacken = 0 } = {}) {
  const h = f.head(c, { kind: glanz ? PAT.gloss : PAT.cloth, k: .022 }); h.ball(0, 1.87, -.045, .3, .3, .32).box(0, 1.5, 0, 2, .74, 2, .01, { cut: 1, k: .008 }).drum(0, 1.884, .03 - nacken * .08, .335, .335, .034, .015, { k: .03, sz: 1.17 + nacken * .16 }).rope([[0, 1.9, .278, .02], [0, 2.09, .2, .03], [0, 2.175, -.045, .034], [0, 2.09, -.29, .03], [0, 1.9, -.37, .02]]).ball(0, 1.8, -.03, .262, .22, .27, { cut: 1, k: .01 });
  h.pair(s => h.rope([[s * .1, 1.95, .24, .012], [s * .115, 2.09, .13, .02], [s * .12, 2.13, -.045, .022], [s * .115, 2.09, -.22, .018]])); return h;
}
// Schirmmütze: Bund, weit ausladender Deckel, glänzender Schirm
export function schirmmuetze(f, c, { bund = c, schirm = 0x16161c, weit = .345, schraeg = .1, hoch = .09 } = {}) {
  const b = f.head(bund, { k: .008 }); b.drum(0, 1.915, -.04, .28, .286, .11, .012).ball(0, 1.77, -.03, .252, .14, .262, { cut: 1, k: .01 });
  const d = f.head(c, { k: .035 }); d.drum(0, 2.02, -.02, .29, weit, .1, .03, { rot: [-schraeg, 0, 0] }).ball(0, 2.075, -.005, weit * .96, hoch, weit * .95, { rot: [-schraeg, 0, 0], k: .03 }).wave((x, y, z) => .0035 * sin(Math.atan2(x, z) * 11) * (y < 2.05 ? 1 : 0), .006);
  const v = f.head(schirm, { kind: PAT.gloss, k: .012 }); v.drum(0, 1.862, .12, .235, .235, .028, .012, { rot: [.34, 0, 0], sz: 1.12 }).ball(0, 1.8, -.035, .272, .3, .276, { cut: 1, k: .006 }); return d;
}
export function basecap(f, c, { schirm = c, dreh = 0, knopf = c } = {}) {
  const h = f.head(c, { k: .012 }); h.drum(0, 1.935, -.045, .29, .262, .17, .05, { sz: 1.04 }).ball(0, 2.02, -.05, .245, .1, .26, { k: .05 }).ball(0, 2.0, .1, .16, .11, .12, { k: .05 }).ball(0, 1.8, -.035, .26, .22, .268, { cut: 1, k: .01 }).ball(0, 2.125, -.045, .026, .016, .026).wave((x, y, z) => -.0035 * Math.max(0, 1 - Math.abs(sin(Math.atan2(x, z + .045) * 3)) * 14), .005);
  const v = f.head(schirm, { k: .012 }), a = dreh, x = sin(a), z = cos(a); v.drum(x * .2, 1.868, z * .2 - .03, .225, .225, .03, .013, { rot: [.15, a, 0], sz: 1.2 }).ball(0, 1.8, -.045, .275, .3, .285, { cut: 1, k: .006 }); return h;
}

/* ---------- Kleidung ---------- */
// Stoffschicht, die überall gleich weit vom Oberkörper absteht
export function huelle(f, c, { d = .016, k = .012, kind = PAT.cloth, arm = 1, hals = 1, unten = .735, schulter = 1 } = {}) {
  const w = f.o.chest ?? 1, bl = f.o.belly ?? 1, v = f.body(c, { k, kind }); v.ball(0, 1.045, -.1, .21 * w + d, .19 + d, .15 + d).ball(0, .85, -.08, .195 * bl + d, .17 + d, .16 * bl + d, { k: .1 }); if (schulter) v.cone(-.15 * w, 1.175, -.1, .15 * w, 1.175, -.1, .08 + d, .08 + d, { k: .07 });
  if (arm) v.pair(s => v.ball(s * (.24 * w + .07), 1.1, -.08, .105, .2, .13, { cut: 1, k: .015 })); if (hals) v.ball(0, 1.28, -.075, .125, .1, .125, { cut: 1, k: .01 }); return v.box(0, unten - .1, 0, 1, .2, 1, .01, { cut: 1, k: .01 });
}
export const vAusschnitt = (v, y = 1.05, w = .26) => v.box(0, y + w * .707, .1, w, w, .5, .01, { cut: 1, k: .012, rot: [0, 0, PI / 4] });
// Latzhose: Hosenteil, Latz mit Tasche, Träger mit Schnallen
export function latz(f, c, { knopf = 0xffc62e, naht = mix(c, WHITE, .45), tasche = 1, b = .125 } = {}) {
  const u = huelle(f, c, { d: .02, arm: 0, hals: 0, schulter: 0, unten: .7 }); u.box(0, 1.35, 0, 1, .84, 1, .01, { cut: 1, k: .012 });
  const l = huelle(f, c, { d: .021, arm: 0, hals: 0, schulter: 0, unten: .8 }); l.box(0, 1.4, 0, 1, .56, 1, .01, { cut: 1, k: .012 }).box(0, .9, -.55, 1, 1, .9, .01, { cut: 1, k: .01 }).pair(s => l.box(s * (b + .25), 1, 0, .5, 1, 1, .01, { cut: 1, k: .012, rot: [0, 0, s * .1] })); const Z = (x, y, d = 0) => V(x, y, (l.front(x, y) ?? .08) + d);
  const t = f.body(c, { k: .01 }); t.pair(s => { const A = Z(s * (b - .035), 1.1, .002); t.rope([[A.x, A.y, A.z, .0165], [s * .105, 1.2, (f.top.front(s * .105, 1.2) ?? 0) + .008, .0175], [s * .115, 1.262, -.07, .018], [s * .1, 1.2, -.2, .0175]]); });
  for (const s of [-1, 1]) { const A = Z(s * (b - .035), 1.085, .014); f.tb.as(PAT.metal, () => { f.tb.add(G.cyl(.017, .017, .012, 14), knopf, A.x, A.y, A.z, PI / 2 - .1); f.tb.add(G.tor(.022, .0045, 6, 16), knopf, A.x, A.y + .012, A.z - .002); }); }
  if (tasche) { const p = f.body(mix(c, INK, .1), { k: .008 }), A = Z(0, .985); p.box(0, .985, A.z + .002, .135, .1, .022, .008, { rot: [-.1, 0, 0] }); stitch(f.tb, [[-.06, 1.022], [.06, 1.022]].map(([x, y]) => V(x, y, A.z + .0125 + (y - .985) * .1)), naht, .0026); }
  stitch(f.tb, [-1, -.4, .4, 1].map(u => Z(u * (b - .012), 1.108 - Math.abs(u) * .004, .003)), naht, .0026); f.latz = Z; return l;
}
// Leuchtstreifen rund um den Oberkörper
export function band(f, y, c, h = .034, d = .022) { const v = huelle(f, c, { d, k: .006, kind: PAT.gloss, unten: y - h / 2 }); v.box(0, y + h / 2 + .5, 0, 1, 1, 1, .004, { cut: 1, k: .006 }).box(0, y - h / 2 - .2, .1, 1, .4, 1, .004, { cut: 1, k: .006 }); return v; }
export function armband(f, c, t = .55, r = .076, h = .035) { const v = f.body(c, { k: .006, kind: PAT.gloss, res: .0115 }); v.pair(s => { const A = f.el(s), B = f.wr(s), P = q => A.map((a, i) => a + (B[i] - a) * q), l = Math.hypot(...A.map((a, i) => B[i] - a)); v.cone(...P(t - h / l / 2), ...P(t + h / l / 2), r, r - .002); }); return v; }
export function kragen(f, c, { offen = .055 } = {}) { const k = f.body(c, { k: .012, res: .0105 }); k.ring(0, 1.278, -.062, .122, .02, { rot: [.14, 0, 0] }).pair(s => k.cone(s * (offen - .02), 1.258, chestAt(f, s * (offen - .02), 1.235, -.012).z, s * (offen + .035), 1.165, chestAt(f, s * (offen + .035), 1.165, -.006).z, .034, .014)).ball(0, 1.245, .11, .018, .05, .06, { cut: 1, k: .01 }); return k; }
export function krawatte(f, c, muster) { const k = f.body(c, { k: .012, res: .0105 }); k.ball(0, 1.232, .078, .025, .026, .02).rope([[0, 1.2, .015], [0, 1.08, .024], [0, .97, .03], [0, .915, .008]].map(([x, y, r]) => { const p = chestAt(f, x, y, -.006); return [p.x, p.y, p.z, r]; })); if (muster) k.tint(muster); return k; }
export function halstuch(f, c, punkt) { const t = f.body(c, { k: .015, res: .0105 }); t.ring(0, 1.275, -.05, .128, .033, { rot: [.16, 0, 0], sx: 1.08 }).ball(0, 1.235, .115, .03, .026, .024).rope([[0, 1.232, .115, .02], [-.045, 1.17, .125, .028], [-.07, 1.115, .12, .012]]).rope([[0, 1.232, .118, .02], [.04, 1.175, .132, .026], [.05, 1.125, .13, .01]]).wave((x, y, z) => .0035 * sin(Math.atan2(x, z) * 26 + y * 60), .005); if (punkt) for (let i = 0; i < 9; i++) t.paint(-.12 + i * .03, 1.27 + (i % 2) * .02 - .01, .08 + .02 * (i % 3), .011, .011, .05, punkt, 1, .3); return t; }
// Knöpfe untereinander. src = Form, auf der sie sitzen
export function knoepfe(f, src, x, y0, n, dy, c, { metall = 0, r = .0165, dx = 0 } = {}) { for (let i = 0; i < n; i++) { const X = x + dx * i, y = y0 - i * dy, z = (src.front(X, y) ?? .06) + .006; if (metall) f.tb.as(PAT.metal, () => { f.tb.add(G.ball(r, 14, 10), c, X, y, z, 0, 0, 0, 1, 1, .55); f.tb.add(G.tor(r * .88, .003, 6, 14), mix(c, WHITE, .35), X, y, z + .004); }); else button(f.tb, X, y, z, c, r); } }
export function tasche(f, src, x, y, w, h, c, klappe) { const p = f.body(c, { k: .008 }), z = src.front(x, y) ?? .06, ry = x * 1.6; p.box(x, y, z + .001, w, h, .022, .008, { rot: [-.08, ry, 0] }); if (klappe) { const k = f.body(klappe, { k: .006 }); k.box(x, y + h * .4, z + .007, w * 1.06, h * .32, .02, .007, { rot: [-.08, ry, 0] }); } return [x, y, z + .012]; }
export function brille(f, c, { r = .082, d = .009, eckig = 0, y = 1.636 } = {}) { const z = .262, b = f.hb; b.as(PAT.gloss, () => { for (const s of [-1, 1]) { if (eckig) for (const [x, Y, w, h] of [[0, r * .86, r * 1.95, d * 2], [0, -r * .86, r * 1.95, d * 2], [-r * .97, 0, d * 2, r * 1.8], [r * .97, 0, d * 2, r * 1.8]]) b.add(G.rbox(w, h, d * 2, d * .8, 1), c, s * .102 + x, y + Y, z, 0, s * .16); else b.add(G.tor(r, d, 8, 28), c, s * .102, y, z, 0, s * .16); b.add(G.caps(d * .8, .26, 6), c, s * .23, y + .01, z - .15, PI / 2, 0, s * .16); } b.add(G.caps(d, .03, 6), c, 0, y + .012, z + .014, 0, 0, PI / 2); }); }
// Dünne Schnur, Draht oder Kordel. Bleibt auch bei groben Figuren glatt
export function tube(b, pts, r, color, kind = PAT.skin) { const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, pts.length * 3, r, 7); b.as(kind, () => { b.add(g, color); b.add(G.ball(r, 8, 6), color, ...pts[0]); b.add(G.ball(r, 8, 6), color, ...pts.at(-1)); }); }
