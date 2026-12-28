// Menschliche Figuren: Kopf, Gesicht, Hände und Kleidung aus weichen Formen (form.js). Alle sind gleich hoch und sitzen gleich,
// Unterschiede gibt es nur im Aussehen. Vorne ist +z, das Lenkrad liegt bei (0, .965, .59).
import * as THREE from 'three';
import { G, Build, PAT } from './gfx.js';
import { Form, shadeOf } from './form.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, WHITE = 0xffffff, INK = 0x17131a;
export const NECK = 1.3;
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Stofffalten rund um einen Punkt, quer zur Richtung d
const fold = (c, R, d, f, amp) => { const l = Math.hypot(...d), [dx, dy, dz] = d.map(v => v / l); return (x, y, z) => { const a = x - c[0], b = y - c[1], e = z - c[2], r = Math.sqrt(a * a + b * b + e * e) / R; if (r > 1) return 0; const u = a * dx + b * dy + e * dz; return amp * sin(u * f + 2.2 * sin(a * 19 + e * 13 + c[0] * 40) + b * 9) * (1 - r) * (1 - r) * 2.2; }; };
// Strähnen im Haar, laufen vom Wirbel nach außen
const strands = (amp, n = 22, cx = 0, cz = -.06) => (x, y, z) => { const a = Math.atan2(x - cx, z - cz), b = y * 9; return amp * (sin(a * n + sin(b) * 1.6) * .6 + sin(a * n * .43 + 1.3 + b * .5) * .8); };
// Punkt am Lenkrad: a = Winkel von oben, o = nach außen, f = nach vorn
const rim = (s, a, o = 0, f = 0) => { const u = [s * sin(a), cos(a) * .94, -cos(a) * .343], r = .26 + o; return [u[0] * r, .965 + u[1] * r + .343 * f, .59 + u[2] * r + .939 * f]; };

function tube(b, pts, r, color, kind = PAT.skin) { const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, pts.length * 3, r, 7); b.as(kind, () => { b.add(g, color); b.add(G.ball(r, 8, 6), color, ...pts[0]); b.add(G.ball(r, 8, 6), color, ...pts.at(-1)); }); }

/* o: skin, hair, brow, iris, lip, nose (1), jaw (1), cheeks (1), lash, age, beard, gloves, top, trousers, belly, chest, rolled, smile
   extra(f): f.head(form), f.body(form) hängen Teile an; f.skull ist die Kopfform */
function build(o, zoom) {
  const H = [], T = [], skin = o.skin, lipC = o.lip ?? mix(skin, 0xb0413a, .42), warm = mix(skin, 0xe0604a, .5), deep = mix(skin, 0x6b2a1c, .45), nose = o.nose ?? 1, jaw = o.jaw ?? 1, chk = o.cheeks ?? 1, fem = !!o.lash;
  // ---- Kopf
  const head = new Form(skin, { kind: PAT.skin, k: .05, res: .0098 }); H.push(head);
  head.ball(0, 1.7, -.03, .258, .255, .268).ball(0, 1.51, .045, .185 * jaw, .16, .18, { k: .11 }).ball(0, fem ? 1.4 : 1.392, .14, .07 * jaw, .05, .06, { k: .07 })
    .pair(s => head.ball(s * .122, 1.532, .14, .085 * chk, .078 * chk, .08 * chk, { k: .08 }).cone(s * .045, 1.722, .215, s * .175, 1.705, .15, fem ? .022 : .032, .022, { k: .05 })
      .ball(s * .262, 1.605, -.03, .03, .085, .058, { k: .025, rot: [.1, s * -.35, s * -.1] }).ball(s * .283, 1.612, -.008, .02, .055, .034, { cut: 1, k: .014, rot: [.1, s * -.35, 0] }))
    .cone(0, 1.67, .232, 0, 1.572, .262 + .035 * nose, .024 * nose, .048 * nose, { k: .035 }).pair(s => head.ball(s * .046 * nose, 1.56, .262, .028 * nose, .026 * nose, .03, { k: .022 }))
    .pair(s => head.ball(s * .102, 1.638, .262, .074, .068, .05, { cut: 1, k: .035 }).ball(s * .02 * nose, 1.538, .285, .01, .008, .014, { cut: 1, k: .008 }));
  if (o.age) for (const s of [-1, 1]) head.wave((x, y, z) => { const u = x * s - .1, v = y - 1.52, d = Math.abs(u - .028 + v * .35); return z > .1 && d < .02 && Math.abs(v) < .06 ? .005 * o.age * (1 - d / .02) * (1 - Math.abs(v) / .06) : 0; }).wave((x, y, z) => z > .12 && y > 1.77 && y < 1.87 && Math.abs(x) < .14 ? .003 * o.age * sin(y * 125 + x * x * 40) : 0, .008);
  head.pair(s => head.paint(s * .15, 1.53, .19, .085, .062, .11, warm, .42, 1).paint(s * .268, 1.6, 0, .05, .09, .09, warm, .4, .9).paint(s * .1, 1.65, .2, .085, .075, .08, deep, .22, .7)).paint(0, 1.56, .3, .07, .045, .08, warm, .42, .9).paint(0, 1.4, .17, .12, .05, .1, warm, .16, 1);
  head.dab = (x, y, rx, ry, c, a = .7, soft = .9) => head.paint(x, y, head.front(x, y) ?? .15, rx, ry, .05, c, a, soft); o.skinPaint?.(head);
  const dark = mix(skin, 0x3a1a14, .72);
  // Augäpfel, Lider, Wimpern
  const eb = new Build(), eye = new Build(), lid = new Build(), EY = 1.638, EZ = .168, er = [.074, .086, .074], iris = o.iris ?? 0x3f7fd0; eb.kind = eye.kind = PAT.gloss;
  for (const s of [-1, 1]) {
    eb.add(G.ball(1, 26, 18), 0xfbfaf8, s * .102, EY, EZ, 0, 0, 0, ...er);
    const cap = (b, th, k, c, dy = 0) => b.add(new THREE.SphereGeometry(1, 22, 8, 0, PI * 2, 0, th).rotateX(PI / 2), c, s * .098, EY + dy, EZ, 0, s * -.05, 0, er[0] * k, er[1] * k, er[2] * k);
    cap(eye, .64, 1.02, mix(iris, 0x0a0a14, .66)); cap(eye, .57, 1.032, iris); cap(eye, .47, 1.038, mix(iris, WHITE, .25)); cap(eye, .36, 1.05, 0x0c0b10); eye.kind = PAT.glow; eye.add(G.ball(.0135, 10, 8), 0xe8e8e8, s * .098 + .02, EY + .03, EZ + .071, 0, 0, 0, 1, 1, .5); eye.add(G.ball(.0065, 8, 6), 0xa0a0a0, s * .098 - .018, EY - .024, EZ + .0735, 0, 0, 0, 1, 1, .5); eye.kind = PAT.gloss;
    const L = new Form(skin, { kind: PAT.skin, k: .01, res: .0095 }), top = EY + (o.lidY ?? (fem ? .07 : .062)); H.push(L);
    L.ball(s * .102, EY, EZ - .004, .084, .096, .084).ball(s * (.102 + (fem ? -.02 : .012)), top - .16, EZ, .135, .16, .5, { cut: 1, k: .006 }).paint(s * .102, EY + .03, EZ + .06, .1, .05, .09, o.shadow ?? deep, o.shadow ? .5 : .22, .8);
    const lo = new Form(skin, { kind: PAT.skin, k: .01, res: .0095 }); H.push(lo); lo.ball(s * .102, EY, EZ - .006, .082, .094, .082).ball(s * .102, EY - .066 + .16, EZ, .14, .16, .5, { cut: 1, k: .006 }).paint(s * .102, EY - .06, EZ + .06, .1, .035, .09, deep, .2, .8);
    // Wimpernkante am oberen Lid
    const edge = (y0, rot, k) => Array.from({ length: 9 }, (_, i) => { const u = (i / 8 - .5) * 1.8, x = u * er[0] * k, X = x - rot, y = y0 - .16 * (1 - Math.sqrt(1 - Math.min(.9, (X / .135) ** 2))), q = 1 - (x / (er[0] * k)) ** 2 - ((y - EY) / (er[1] * k)) ** 2; return V(s * .102 + x, y, EZ + er[2] * k * Math.sqrt(Math.max(0, q))); });
    const E1 = edge(top, s * (fem ? -.02 : .012), 1.14); tube(eb, E1, fem ? .0085 : .0055, INK, PAT.skin); if (fem) for (let i = 0; i < 3; i++) { const A = E1[s > 0 ? 8 - i : i]; tube(eb, [A, V(A.x + s * .016, A.y + .008, A.z + .003), V(A.x + s * (.032 - i * .005), A.y + .024 + i * .003, A.z)], .0042, INK, PAT.skin); }
    lid.kind = PAT.skin; lid.add(G.ball(1, 24, 18), mix(skin, deep, .12), s * .102, EY, EZ - .002, 0, 0, 0, .0855, .0985, .0855); tube(lid, edge(EY - .03, 0, 1.2).map((v, i) => (v.y -= .012 * (1 - ((i - 4) / 4) ** 2), v)), fem ? .008 : .0055, INK, PAT.skin);
  }
  // Brauen aus Haaren
  const brow = new Form(o.brow ?? o.hair, { kind: PAT.hair, k: .014, res: .0078 }), bw = fem ? .75 : (o.browW ?? 1.1); H.push(brow);
  for (const s of [-1, 1]) brow.rope([[.036, 1.735, .012], [.085, 1.752 + (o.arch ?? .006), .0135], [.135, 1.75 + (o.arch ?? .006), .011], [.172, 1.728, .0085]].map(([x, y, r]) => [s * x, y + (o.fierce ? (x - .1) * .22 : 0), (head.front(s * x, y) ?? .2) + r * .35, r * bw]));
  // ---- Münder, liegen auf der Haut auf
  const MY = 1.458, on = (x, y, d = 0) => V(x, y, (head.front(x, y) ?? .2) + d), mouths = [new Build(), new Build(), new Build()];
  const closed = (b, w, c) => { const P = (dy, dw, d) => Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1, x = u * w * dw; return on(x, MY + dy + c * u * u - (dy > 0 ? .006 * (1 - Math.min(1, Math.abs(u) * 5)) : 0), d); }); tube(b, P(.0105, .84, -.004), fem ? .0095 : .0075, lipC); tube(b, P(-.0125, .68, -.004), fem ? .0125 : .0105, mix(lipC, skin, .15)); tube(b, P(0, 1, .003), .0052, dark); };
  // offener Mund: Zähne oben, dunkler Rachen, Zunge
  const open = (b, w, up, down, both) => { const n = 20, m = 10, i0 = () => b.p.length / 3, U = u => MY + .014 + up * u * u, D = u => MY + .014 - down * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.4)) + up * u * u * .6, base = i0(), c = new THREE.Color(); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / m, y = U(u) + (D(u) - U(u)) * v, x = u * w, p = on(x, y, .0055); b.p.push(p.x, p.y, p.z); b.n.push(u * .3, .1, .95); c.set(v < .29 && Math.abs(u) < .9 || both && v > .84 && Math.abs(u) < .7 ? 0xffffff : v > .6 && Math.abs(u) < .62 ? 0xd9535c : 0x3d0d12); b.c.push(c.r, c.g, c.b); b.e.push(0); b.kd.push(PAT.gloss); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = base + j * (n + 1) + i; b.i.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    const ring = []; for (let i = 0; i <= n; i += 2) { const u = i / n * 2 - 1; ring.push(on(u * w, U(u) + .003, .001)); } const low = []; for (let i = 0; i <= n; i += 2) { const u = 1 - i / n * 2; low.push(on(u * w, D(u) - .003, .001)); } tube(b, ring, fem ? .008 : .0065, lipC); tube(b, low, fem ? .0095 : .0075, lipC); };
  if (o.smile) open(mouths[0], .072, .024, .046); else closed(mouths[0], fem ? .07 : .08, fem ? .026 : .022); open(mouths[1], .098, .03, .085); open(mouths[2], .062, .004, .085, true);
  // ---- Körper
  const w = o.chest ?? 1, bl = o.belly ?? 1, top = new Form(o.top, { kind: PAT.cloth, k: .06, res: .0125 }); T.push(top);
  top.ball(0, 1.045, -.1, .21 * w, .19, .15).ball(0, .85, -.08, .195 * bl, .17, .16 * bl, { k: .1 }).cone(-.19 * w, 1.175, -.1, .19 * w, 1.175, -.1, .08, .08, { k: .07 }).cone(0, 1.2, -.09, 0, 1.27, -.08, .125, .115, { k: .06 });
  const EL = s => [s * (.355 + .02 * w), .965, .075], WR = s => [s * .285, 1.05, .405], hand = o.glove ?? skin;
  const fore = new Form(skin, { kind: PAT.skin, k: .03, res: .0115 });
  for (const s of [-1, 1]) {
    const [ex, ey, ez] = EL(s), [wx, wy, wz] = WR(s), sx = s * .235 * w;
    if (o.rolled) { const t = .8, m = [sx + (ex - sx) * t, 1.16 + (ey - 1.16) * t, -.1 + (ez + .1) * t]; top.cone(sx, 1.165, -.1, ...m, .09, .078, { k: .05 }); const cuff = new Form(o.cuff ?? mix(o.top, 0x8a93a5, .16), { kind: PAT.cloth, k: .01, res: .0115 }); T.push(cuff); const d = [ex - sx, ey - 1.16, ez + .1], l = Math.hypot(...d); cuff.cone(m[0] - d[0] / l * .03, m[1] - d[1] / l * .03, m[2] - d[2] / l * .03, m[0] + d[0] / l * .012, m[1] + d[1] / l * .012, m[2] + d[2] / l * .012, .089, .087).wave((x, y, z) => .003 * sin((x * d[0] + y * d[1] + z * d[2]) / l * 210)); fore.cone(...m, ex, ey, ez, .06, .058).cone(ex, ey, ez, ex + (wx - ex) * .4, ey + (wy - ey) * .4, ez + (wz - ez) * .4, .058, .062).cone(ex + (wx - ex) * .4, ey + (wy - ey) * .4, ez + (wz - ez) * .4, wx, wy, wz, .062, .041); }
    else { top.cone(sx, 1.165, -.1, ex, ey, ez, .09, .074, { k: .05 }).cone(ex, ey, ez, wx, wy, wz, .074, .062, { k: .03 }); const cuff = new Form(o.cuff ?? mix(o.top, INK, .2), { kind: PAT.cloth, k: .01, res: .0115 }); T.push(cuff); const d = [wx - ex, wy - ey, wz - ez], l = Math.hypot(...d); cuff.cone(wx - d[0] / l * .035, wy - d[1] / l * .035, wz - d[2] / l * .035, wx + d[0] / l * .01, wy + d[1] / l * .01, wz + d[2] / l * .01, .07, .068); fore.cone(wx - d[0] / l * .03, wy - d[1] / l * .03, wz - d[2] / l * .03, wx + d[0] / l * .04, wy + d[1] / l * .04, wz + d[2] / l * .04, .042, .04); }
    top.wave(fold([ex, ey + .02, ez - .03], .15, [ex - sx, ey - 1.16, ez + .1], 95, .0055)).wave(fold([sx * .95, 1.07, -.03], .13, [s, 1.4, .6], 80, .005)).wave(fold([s * .13, .82, .05], .16, [s * .35, 1, 0], 70, .0045));
    // Hand greift ums Lenkrad
    const hd = new Form(hand, { kind: o.glove ? PAT.cloth : PAT.skin, k: .014, res: .0088 }), A = 1.12; T.push(hd); hd.cone(wx, wy, wz, ...rim(s, A, .01, -.055), .04, .043, { k: .03 }).ball(...rim(s, A, .012, -.045), .048, .058, .042, { k: .02 });
    for (let i = 0; i < 4; i++) { const a = A + (i - 1.5) * .128, r = [.0195, .0205, .02, .017][i]; hd.rope([[...rim(s, a, .034, -.03), r * 1.08], [...rim(s, a, .044, .016), r * 1.05], [...rim(s, a, .014, .043), r], [...rim(s, a, -.026, .034), r * .88]]); if (!o.glove) { hd.paint(...rim(s, a, .05, .016), .022, .022, .022, warm, .4, 1); } }
    hd.rope([[...rim(s, A - .12, -.005, -.055), .026], [...rim(s, A - .28, -.034, -.03), .022], [...rim(s, A - .42, -.034, .002), .018]]); if (o.glove) { const c = new Form(mix(hand, INK, .22), { kind: PAT.cloth, k: .01, res: .011 }); T.push(c); c.cone(wx, wy, wz, wx * .985, wy + .004, wz + .022, .054, .05); }
  }
  if (fore.ops.length) T.push(fore);
  const neck = new Form(skin, { kind: PAT.skin, k: .03, res: .014 }); T.push(neck); neck.cone(0, 1.18, -.08, 0, 1.44, -.035, fem ? .088 : .105, fem ? .082 : .1).pair(s => neck.cone(s * .07, 1.4, 0, s * .025, 1.235, .02, .018, .02, { k: .04 }));
  const legs = new Form(o.trousers ?? 0x34466b, { kind: PAT.cloth, k: .05, res: .015 }); T.push(legs); legs.ball(0, .73, -.08, .2 * bl, .11, .16); for (const s of [-1, 1]) legs.cone(s * .1, .735, -.04, s * .175, .765, .27, .108, .088).cone(s * .175, .765, .27, s * .17, .5, .4, .086, .066, { k: .02 }).wave(fold([s * .175, .77, .22], .16, [0, .1, 1], 75, .005));
  // ---- eigene Teile des Berufs
  const hb = new Build(), tb = new Build(), form = (L, c, p) => { const f = new Form(c, p); L.push(f); return f; };
  o.extra?.({ head: (c, p) => form(H, c, { kind: PAT.cloth, res: .0115, ...p }), body: (c, p) => form(T, c, { kind: PAT.cloth, res: .0115, ...p }), hb, tb, skull: head, top, on, zoom, el: EL, wr: WR });
  const all = [...H, ...T], sh = shadeOf(all); for (const f of H) f.into(hb, zoom, sh); for (const f of T) f.into(tb, zoom, sh);
  for (const k of ['p', 'n', 'c', 'e', 'kd']) for (const v of eb[k]) hb[k].push(v); const off = (hb.p.length - eb.p.length) / 3; for (const v of eb.i) hb.i.push(v + off);
  return { head: hb, torso: tb, eyes: eye, lids: lid, mouths };
}

// Kopfhaar als Kappe, die der Schädelform folgt: vorn frei für das Gesicht. line = Haaransatz
const cap = (f, { line = 1.84, thick = .02, back = 1.42, side = 1.6 } = {}) => f.ball(0, 1.705, -.045, .258 + thick, .258 + thick, .268 + thick).box(0, line - .3, .3, .8, .6, .36, .03, { cut: 1, k: .03 }).box(0, side - .3, .11, .8, .6, .2, .02, { cut: 1, k: .03 }).box(0, back - .3, -.1, .8, .6, .7, .02, { cut: 1, k: .03 });
const button = (b, x, y, z, c, r = .017, n = [0, 0, 1]) => { b.as(PAT.gloss, () => { b.add(G.cyl(r, r, .009, 14), c, x, y, z, PI / 2 - .1); b.add(G.tor(r * .86, r * .2, 6, 14), mix(c, WHITE, .25), x, y, z + .005, -.1); for (const s of [-1, 1]) b.add(G.ball(.0028, 5, 4), mix(c, INK, .7), x + s * .005, y, z + .006); }); };
const stitch = (b, pts, c, r = .0032) => { const q = new THREE.CatmullRomCurve3(pts), n = Math.round(q.getLength() / .02); for (let i = 0; i < n; i++) { const A = q.getPointAt((i + .2) / n), B = q.getPointAt((i + .75) / n), d = B.clone().sub(A), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())), m = A.add(B).multiplyScalar(.5); b.add(G.caps(r, Math.max(.002, l - r), 5), c, m.x, m.y, m.z, e.x, e.y, e.z); } };
const chestAt = (f, x, y, d = 0) => V(x, y, (f.top.front(x, y) ?? .05) + d);

const JOBS = {
  // Bäcker: rund, rosige Wangen, gezwirbelter Schnauzer, Mehl an Nase und Ärmel
  0: { skin: 0xf6bd96, hair: 0x5f3820, iris: 0x4a86c8, nose: 1.22, jaw: 1.16, cheeks: 1.14, belly: 1.2, chest: 1.08, top: 0xf4f2ee, trousers: 0x6f7f96, rolled: 1, age: .7, cuff: 0xe3e2e4,
    skinPaint(h) { h.dab(-.165, 1.56, .055, .034, WHITE, .85); h.dab(-.12, 1.535, .03, .02, WHITE, .7); h.dab(.02, 1.585, .032, .022, WHITE, .75); h.dab(.12, 1.79, .06, .022, WHITE, .6); },
    extra(f) {
      const h = f.head(0x5f3820, { kind: PAT.hair, k: .02 }); cap(h, { line: 1.86, side: 1.62, back: 1.45 }).wave(strands(.0032), .006); h.pair(s => h.cone(s * .243, 1.68, .055, s * .235, 1.56, .07, .022, .014));
      const m = f.head(0x6d4226, { kind: PAT.hair, k: .012, res: .0085 }); m.pair(s => m.rope([[s * .008, 1.512, .3, .017], [s * .05, 1.502, .287, .024], [s * .1, 1.495, .245, .019], [s * .138, 1.512, .21, .012], [s * .15, 1.543, .205, .007], [s * .135, 1.555, .218, .0045]]));
      // Kochmütze: Bund und gefalteter Ballon
      const band = f.head(0xf7f5f2, { k: .01 }); band.cone(0, 1.87, -.035, 0, 1.99, -.04, .272, .262).ball(0, 1.76, -.03, .25, .1, .26, { cut: 1, k: .01 }).wave((x, y) => Math.abs(y - 1.885) < .006 || Math.abs(y - 1.985) < .006 ? .004 : 0);
      const puff = f.head(0xfbf9f6, { k: .09, res: .0125 }); puff.ball(0, 2.13, -.04, .29, .15, .28).ball(.1, 2.2, .04, .17, .115, .16).ball(-.13, 2.19, -.05, .16, .12, .17).cone(0, 1.98, -.04, 0, 2.08, -.04, .255, .28, { k: .04 }).wave((x, y, z) => { const a = Math.atan2(x, z + .04), k = Math.max(0, 1 - Math.abs(y - 2.02) / .13); return .011 * sin(a * 17) * k + .005 * sin(a * 7 + y * 26) * (1 - k); }, .02);
      // Halstuch mit Knoten
      const t = f.body(0xd8322a, { k: .015, res: .0105 }); t.ring(0, 1.275, -.05, .128, .033, { rot: [.16, 0, 0], sx: 1.08 }).ball(0, 1.235, .115, .03, .026, .024).rope([[0, 1.232, .115, .02], [-.045, 1.17, .125, .028], [-.07, 1.115, .12, .012]]).rope([[0, 1.232, .118, .02], [.04, 1.175, .132, .026], [.05, 1.125, .13, .01]]).wave((x, y, z) => .0035 * sin(Math.atan2(x, z) * 26 + y * 60), .005); for (let i = 0; i < 9; i++) t.paint(-.12 + i * .03, 1.27 + (i % 2) * .02 - .01, .08 + .02 * (i % 3), .011, .011, .05, 0xfff3e4, 1, .3);
      // Kochjacke: Kante, zwei Knopfreihen, Kragen, Schürze mit Mehl
      const c = f.body(0xf8f6f3, { k: .01 }); c.rope([[.075, 1.22, .06, .012], [.085, 1.1, .078, .0085], [.08, .98, .085, .0085], [.075, .9, .115, .008]].map(p => { const q = chestAt(f, p[0], p[1], .001); return [q.x, q.y, q.z, p[3]]; }));
      f.tb.kind = PAT.cloth; stitch(f.tb, [1.2, 1.1, 1.0, .92].map(y => chestAt(f, .062, y, .002)), 0xc6c9d2); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = chestAt(f, s * .052 + .01, 1.14 - i * .085, .006); button(f.tb, q.x, q.y, q.z, 0x3a4a63, .0165); }
      const a = f.body(0x3f679c, { k: .03 }); a.ball(0, .85, -.08, .246, .172, .205).ball(0, .8, .1, .2, .06, .22, { k: .06 }).pair(s => a.cone(s * .12, .78, .05, s * .17, .785, .27, .11, .096, { k: .05 })).box(0, 1.1, 0, 1, .34, 1, .01, { cut: 1, k: .012 }).box(0, .9, -.45, 1, 1, .74, .01, { cut: 1, k: .01 }).wave(fold([0, .83, .15], .2, [1, .15, 0], 60, .004)).paint(.08, .87, .13, .07, .05, .09, WHITE, .85, .9).paint(-.13, .84, .2, .08, .05, .09, WHITE, .75, .9);
      const wb = f.body(0x2f4f7d, { k: .01 }); wb.pair(s => wb.rope([[0, .925, .138, .013], [s * .12, .925, .105, .013], [s * .22, .925, 0, .013], [s * .24, .925, -.1, .013]])).ball(.05, .922, .145, .035, .016, .012, { rot: [0, 0, .4] }).ball(-.02, .922, .148, .03, .016, .012, { rot: [0, 0, -.4] });
      f.tb.kind = 0; f.top.paint(-.33, 1.05, .0, .07, .07, .09, 0xffffff, .6, .9);
    } },
  // Schornsteinfegerin: blonder Seitenzopf, Sommersprossen, Ruß an der Wange, Zylinder und goldene Knöpfe
  1: { skin: 0xfcd0ae, hair: 0xeebb50, brow: 0xb98328, iris: 0x3f9a78, nose: .82, jaw: .88, cheeks: .96, lash: 1, belly: .86, chest: .9, smile: 1, top: 0x2b2d38, trousers: 0x24262f, glove: 0x4b4d58, lip: 0xdc7a70, arch: .012, cuff: 0x3b3d4a,
    skinPaint(h) { h.dab(.155, 1.52, .06, .032, 0x3b3638, .75); h.dab(.115, 1.495, .035, .016, 0x3b3638, .6); h.dab(-.12, 1.785, .06, .02, 0x3b3638, .6); h.dab(-.15, 1.51, .03, .014, 0x3b3638, .45); },
    extra(f) {
      const h = f.head(0xeebb50, { kind: PAT.hair, k: .022 }); cap(h, { line: 1.83, thick: .024, side: 1.5, back: 1.36 }).wave(strands(.0036, 40), .006);
      for (const [x, y] of [[.075, 1.553], [.1, 1.566], [.118, 1.545], [.092, 1.537], [.137, 1.562], [.028, 1.6]]) for (const s of [-1, 1]) { const p = f.on(s * x, y + s * .004); f.hb.as(PAT.skin, () => f.hb.add(G.ball(.0062, 8, 6), 0xcf8d5e, p.x, p.y, p.z, 0, 0, 0, 1, .85, .35)); }
      // Pony zur Seite und Strähnen vor den Ohren
      h.rope([[.03, 1.875, .17, .042], [-.09, 1.85, .205, .042], [-.19, 1.77, .16, .034], [-.235, 1.68, .1, .018]]).rope([[.04, 1.875, .17, .042], [.13, 1.855, .18, .038], [.215, 1.76, .12, .028], [.245, 1.64, .07, .016], [.24, 1.55, .075, .008]]).rope([[-.24, 1.68, .08, .022], [-.25, 1.58, .06, .017], [-.235, 1.48, .07, .007]]);
      // Zopf über die Schulter
      const z = f.head(0xe9b246, { kind: PAT.hair, k: .012, res: .0105 }); z.rope([[.13, 1.5, -.2, .06], [.2, 1.45, -.13, .05]]); let p; for (let i = 0; i < 9; i++) { const y = 1.45 - i * .044, x = .205 + .03 * sin(i * .4), q = -.13 + i * .03, r = .05 - i * .002; for (const s of [-1, 1]) z.ball(x + s * .019, y + (s > 0 ? .012 : -.01), q + s * .006, r * .72, r * 1.05, r * .74, { rot: [0, 0, s * .55] }); p = [x, y, q]; }
      const tip = f.head(0xf3c765, { kind: PAT.hair, k: .01, res: .0105 }); tip.rope([[p[0], p[1] - .055, p[2] + .005, .024], [p[0] + .004, p[1] - .1, p[2] + .012, .02], [p[0] - .002, p[1] - .145, p[2] + .01, .005]]); const bow = f.head(0xd8322a, { k: .01, res: .0095 }); bow.ring(p[0], p[1] - .045, p[2] + .003, .025, .012).pair(s => bow.ball(p[0] + s * .035, p[1] - .042, p[2] + .02, .028, .019, .012, { rot: [0, 0, s * .4] }));
      // Zylinder mit Band
      const c = f.head(0x20212b, { k: .012 }); c.cone(0, 1.92, -.05, 0, 2.27, -.065, .232, .25).ball(0, 1.91, -.045, .39, .034, .39, { k: .02 }).box(0, 2.62, -.06, 1, .6, 1, .015, { cut: 1, k: .012 }).wave((x, y, z) => y < 1.93 ? .012 * (x * x * 6 - .3) * (Math.hypot(x, z) > .26 ? 1 : 0) : 0, .02); const r = f.head(0xc62f2b, { k: .01 }); r.cone(0, 1.945, -.05, 0, 1.995, -.052, .2445, .2475); f.hb.as(PAT.metal, () => { f.hb.add(G.tor(.026, .007, 8, 18, 4.9), 0xffc62e, .13, 1.965, .165, 0, .6, -.9); });
      // Halstuch, Jacke mit Revers, zwei Knopfreihen, Leinenbeutel-Riemen
      const t = f.body(0xf2efe9, { k: .015, res: .0105 }); t.ring(0, 1.27, -.06, .112, .034, { rot: [.18, 0, 0] }).rope([[0, 1.235, .06, .03], [.012, 1.17, .085, .035], [0, 1.1, .08, .02]]).wave((x, y, z) => .004 * sin(x * 130 + y * 40), .006);
      const v = f.body(0x373a48, { k: .012 }); v.pair(s => v.rope([[s * .085, 1.245, .02], [s * .085, 1.15, .02], [s * .045, 1.03, .017]].map(([x, y, r]) => { const q = chestAt(f, x, y, .002); return [q.x, q.y, q.z, r]; })));
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = chestAt(f, s * (.085 - i * .008), 1.06 - i * .062, .006); f.tb.as(PAT.metal, () => { f.tb.add(G.ball(.0175, 14, 10), 0xffc62e, q.x, q.y, q.z, 0, 0, 0, 1, 1, .55); f.tb.add(G.tor(.0155, .003, 6, 14), 0xffe08a, q.x, q.y, q.z + .004); }); }
      const st = f.body(0x7a4a2a, { k: .008 }); st.rope([[-.2, 1.235], [-.1, 1.13], [.0, 1.0], [.1, .87], [.16, .79]].map(([x, y]) => { const q = chestAt(f, x, y, .003); return [q.x, q.y, q.z, .0165]; }));
      f.top.paint(.1, 1.0, .06, .09, .06, .1, 0x54545c, .5, 1);
    } },
  // Tischler in Kluft: kurzer Vollbart, breiter Schlapphut, Cordweste, Zollstock und Bleistift hinterm Ohr
  10: { skin: 0xa86a43, hair: 0x231610, iris: 0x7a4a22, nose: 1.1, jaw: 1.06, cheeks: .94, belly: .96, chest: 1.1, top: 0xf3efe6, trousers: 0x262630, rolled: 1, fierce: 1, age: .5, browW: 1.35, lidY: .054, cuff: 0xe0dbd0,
    extra(f) {
      const h = f.head(0x231610, { kind: PAT.hair, k: .02 }); cap(h, { line: 1.86, side: 1.56, back: 1.42 }).wave((x, y, z) => .006 * sin(x * 95 + sin(z * 60) * 1.5) * sin(y * 90) * sin(z * 90 + 1), .008);
      // Bart mit Aussparung für den Mund
      const b = f.head(0x2a1a12, { kind: PAT.hair, k: .03, res: .0098 }); b.ball(0, 1.455, .06, .198, .125, .178).ball(0, 1.385, .145, .085, .062, .07, { k: .05 }).pair(s => { b.cone(s * .237, 1.6, .02, s * .2, 1.5, .06, .022, .035, { k: .04 }); }).box(0, 1.72, .1, 1, .37, 1, .04, { cut: 1, k: .03, rot: [0, 0, 0] }).ball(0, 1.468, .25, .088, .04, .1, { cut: 1, k: .018 }).pair(s => b.ball(s * .13, 1.575, .2, .085, .085, .1, { cut: 1, k: .025 }));
      b.rope([[-.1, 1.462, .232, .013], [-.055, 1.503, .262, .0185], [0, 1.512, .278, .014], [.055, 1.503, .262, .0185], [.1, 1.462, .232, .013]], { k: .018 }).wave((x, y, z) => .004 * sin(x * 90 + 1.5 * sin(y * 60)) * sin(y * 55 + z * 60), .007);
      // Schlapphut
      const c = f.head(0x1f1f28, { k: .03 }); c.ball(0, 1.905, -.04, .42, .036, .4, { rot: [-.05, 0, .06] }).cone(0, 1.92, -.045, -.012, 2.17, -.06, .262, .215, { k: .035 }).ball(-.01, 2.19, -.06, .215, .13, .215, { k: .05 }).ball(0, 1.8, -.03, .235, .13, .245, { cut: 1, k: .012 }).wave((x, y, z) => y < 1.96 ? .016 * sin(Math.atan2(x, z) * 2 + .7) * Math.max(0, Math.hypot(x, z) - .25) * 6 : 0, .02);
      const r = f.head(0x8a5a32, { k: .008 }); r.cone(0, 1.95, -.045, -.003, 1.975, -.047, .2675, .264); f.hb.as(PAT.metal, () => f.hb.add(G.tor(.022, .006, 8, 16), 0xffc62e, -.272, 1.51, .0, 0, .5)); f.hb.add(G.cyl(.0105, .0105, .2, 6), 0xf2b21d, .272, 1.68, .07, PI / 2 - .35, 0, .1); f.hb.add(G.cone(.0105, .03, 6), 0xf0d2a4, .274, 1.725, .178, PI / 2 - .35, 0, .1); f.hb.add(G.ball(.0045, 6, 5), INK, .275, 1.731, .192); f.hb.add(G.cyl(.011, .011, .02, 6), 0xe06a6a, .27, 1.646, -.028, PI / 2 - .35, 0, .1);
      // Cordweste über dem Hemd, Perlmuttknöpfe, Taschen, Zollstock
      const v = f.body(0x23232d, { k: .02 }); v.ball(0, 1.04, -.1, .245, .2, .172).ball(0, .85, -.08, .2, .17, .168, { k: .09 }).pair(s => v.cone(s * .1, 1.23, -.09, s * .15, 1.1, -.09, .06, .1, { k: .04 })).pair(s => v.ball(s * .33, 1.1, -.08, .115, .2, .13, { cut: 1, k: .015 })).box(0, 1.225, .1, .17, .36, .4, .01, { cut: 1, k: .012, rot: [0, 0, PI / 4] }).ball(0, 1.27, -.08, .125, .1, .125, { cut: 1, k: .01 }).box(0, .63, 0, 1, .2, 1, .01, { cut: 1, k: .01 }).wave((x, y, z) => .0028 * Math.abs(sin(Math.atan2(x, z + .1) * 34)), .004);
      const vz = (x, y, d = 0) => { const z = v.front(x, y) ?? .08; return V(x, y, z + d); }, q = f.body(0x2f2f3b, { k: .006 }); q.rope([[0, 1.07, .007], [.002, .95, .007], [.002, .8, .007]].map(([x, y, r]) => { const p = vz(x, y); return [p.x, p.y, p.z, r]; })); for (let i = 0; i < 5; i++) { const p = vz(-.03, 1.035 - i * .056, .005); button(f.tb, p.x, p.y, p.z, 0xe9e6df, .0155); }
      for (const s of [-1, 1]) { q.rope([[s * .075, .93], [s * .16, .945]].map(([x, y]) => { const p = vz(x, y); return [p.x, p.y, p.z, .008]; })); } stitch(f.tb, [.075, .11, .16].map(x => vz(x, .912 + x * .1, .003)), 0x8b8b9c, .0025);
      const zs = vz(.118, .95), S = f.tb; for (let i = 0; i < 4; i++) S.add(G.rbox(.0095, .15, .022, .002, 1), i % 2 ? 0xf6c931 : 0xf2bd1c, zs.x - .016 + i * .0105, zs.y + .055, zs.z + .008, -.12); for (let i = 0; i < 6; i++) S.add(G.box(.043, .0018, .001), INK, zs.x, zs.y + .03 + i * .016, zs.z + .0215 - (i * .016) * .12, -.12);
      // Stehkragen, Hemdknöpfe, Kette, Späne auf der Schulter
      const k = f.body(0xfaf7f0, { k: .01 }); k.ring(0, 1.285, -.06, .12, .018, { rot: [.15, 0, 0] }).ring(0, 1.265, -.06, .123, .018, { rot: [.15, 0, 0] }).ball(0, 1.25, .1, .02, .05, .06, { cut: 1, k: .01 }); f.tb.as(PAT.metal, () => { const P = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return vz(-.03 - u * .13, .925 - .045 * sin(u * PI), .008); }); for (const p of P) f.tb.add(G.tor(.0075, .0024, 5, 9), 0xe8c257, p.x, p.y, p.z, 0, (p.x * 300) % 2); });
      f.top.paint(.3, 1.08, .02, .06, .05, .07, 0xd9b98c, .5, 1);
    } },
};
export const hasFigure = d => !!JOBS[d];
const store = {};
// Fertige Netze je Fahrer und Feinheit, werden nur einmal gerechnet
export function figure(d, zoom) { return store[`${d},${zoom}`] ??= (() => { const f = build(JOBS[d], zoom); return { head: f.head, torso: f.torso, g: { head: f.head.geo(), torso: f.torso.geo(), eyes: f.eyes.geo(), lids: f.lids.geo(), mouths: f.mouths.map(m => m.geo()) }, parts: f }; })(); }
