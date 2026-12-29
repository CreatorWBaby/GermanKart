// Menschliche Figuren: Kopf, Gesicht, Hände und Kleidung aus weichen Formen (form.js). Alle sind gleich hoch und sitzen gleich,
// Unterschiede gibt es nur im Aussehen. Vorne ist +z, das Lenkrad liegt bei (0, .965, .59).
import * as THREE from 'three';
import { G, Build, PAT } from './gfx.js';
import { Form, shadeOf } from './form.js';
import { PI, sin, cos, WHITE, INK, V, mix, fold, tube } from './kleidung.js';
import { JOBS } from './berufe.js';

export const NECK = 1.3, TOP = 2.26;
// Punkt am Lenkrad: a = Winkel von oben, o = nach außen, f = nach vorn
const rim = (s, a, o = 0, f = 0) => { const u = [s * sin(a), cos(a) * .94, -cos(a) * .343], r = .26 + o; return [u[0] * r, .965 + u[1] * r + .343 * f, .59 + u[2] * r + .939 * f]; };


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
  o.extra?.({ head: (c, p) => form(H, c, { kind: PAT.cloth, res: .0115, ...p }), body: (c, p) => form(T, c, { kind: PAT.cloth, res: .0115, ...p }), hb, tb, skull: head, top, on, zoom, el: EL, wr: WR, o, Color: THREE.Color });
  const all = [...H, ...T], sh = shadeOf(all); for (const f of H) f.into(hb, zoom, sh); for (const f of T) f.into(tb, zoom, sh);
  // Alle sind genau gleich hoch: Was über der Stirn sitzt, wird passend gestreckt
  { const P = hb.p, Y = 1.86; let m = 0; for (let i = 1; i < P.length; i += 3) if (P[i] > m) m = P[i]; const k = (TOP - Y) / (m - Y); for (let i = 1; i < P.length; i += 3) if (P[i] > Y) P[i] = Y + (P[i] - Y) * k; }
  for (const k of ['p', 'n', 'c', 'e', 'kd']) for (const v of eb[k]) hb[k].push(v); const off = (hb.p.length - eb.p.length) / 3; for (const v of eb.i) hb.i.push(v + off);
  return { head: hb, torso: tb, eyes: eye, lids: lid, mouths };
}

export const hasFigure = d => !!JOBS[d];
const store = {};
// Fertige Netze je Fahrer und Feinheit, werden nur einmal gerechnet
export function figure(d, zoom) { return store[`${d},${zoom}`] ??= (() => { const f = build(JOBS[d], zoom); return { head: f.head, torso: f.torso, g: { head: f.head.geo(), torso: f.torso.geo(), eyes: f.eyes.geo(), lids: f.lids.geo(), mouths: f.mouths.map(m => m.geo()) }, parts: f }; })(); }
