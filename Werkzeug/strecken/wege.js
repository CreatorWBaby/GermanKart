// Besondere Abschnitte: Tunnel, U-Bahnhof, Stollen, Fahrten über und unter Wasser, Bahnübergänge.
import { wagenseiten, drehgestell, front } from './turm.js';
import * as THREE from 'three';
import { G, Build, MAT, SWAY, PAT, REAL, waterMaterial } from './gfx.js';
import { gratAn, sample, place, mod, clamp, zone, inGap, trainD, trainWarn, TRAIN } from './track.js';
import { schnucke, schafstall, hunte } from './niedersachsen.js';

const PI = Math.PI, W = 0xffffff, DARK = 0x2a2a38, GOLD = 0xffc62e, STEEL = 0x9fb0c2;
const hot = (c, k) => new THREE.Color(c).multiplyScalar(REAL ? k : 1);
// Aussehen der Tunnel: Querschnitt (rund oder eckig), Farben, Licht
const STYLE = {
  elbe: { round: 1, wall: [0xf1ece0, 0xe6e0d2], kind: PAT.brick, stripe: 0x9fb8ac, lamp: 0xfff0d2, gap: 9, out: 0xb98a5a, outKind: PAT.stone },
  ubahn: { wall: [0xf2c744, 0xeab92f], kind: PAT.brick, stripe: 0x2c4a78, lamp: 0xfff4dc, gap: 8, out: 0xd9cdb8, outKind: PAT.stone },
  halle: { wall: [0xf4efe2, 0xe9e2d0], kind: PAT.brick, stripe: 0x2f8a5a, lamp: 0xfff4dc, gap: 7, side: 9.5, out: 0xd9cdb8, outKind: PAT.stone },
  werkhalle: { wall: [0xa8432f, 0x9c3f2c], kind: PAT.brick, stripe: 0xf2c230, lamp: 0xffd9a0, gap: 8, out: 0xa8432f, outKind: PAT.brick },
  alex: { wall: [0x8accc4, 0x78bdb5], kind: PAT.brick, stripe: 0x1f6f78, lamp: 0xfff4dc, gap: 7, side: 9.5, out: 0xd9cdb8, outKind: PAT.stone },
  kloster: { wall: [0xf6ead0, 0xecdcb8], kind: PAT.brick, stripe: 0xb8432f, lamp: 0xffe9c0, gap: 7, side: 9.5, out: 0xd9cdb8, outKind: PAT.stone },
  speicher: { hall: 1, side: 4, wall: [0xa8432f, 0x9c3f2c], kind: PAT.brick, stripe: 0x7a3426, lamp: 0xffd9a0, gap: 9, out: 0xa8432f, outKind: PAT.brick, roof: 0x4fa58b },
  stollen: { round: 1, rough: 1, wall: [0x6d5e54, 0x5a4e46], kind: PAT.rock, lamp: 0xffb95e, gap: 11, beams: 1, out: 0x6b5d52, outKind: 0 },
  salz: { round: 1, rough: 1, wall: [0xf0b8a0, 0xe59c8c], kind: 0, lamp: 0xff9ad8, lamp2: 0x7fd6ff, gap: 9, crystals: 1, out: 0x9aa3a8, outKind: 0 },
  schloss: { wall: [0xfdfaf2, 0xf1e8d8], kind: PAT.stone, stripe: 0x3f73b8, lamp: 0xffd9a0, gap: 7, out: 0xfdfaf2, outKind: PAT.stone },
  festzelt: { wall: [0xfff6e2, 0x2f6fd0], kind: PAT.cloth, stripe: 0xd93a32, lamp: 0xffd98a, lamp2: 0xfff0c0, gap: 5, out: 0xfff6e2, outKind: PAT.cloth },
  eis: { round: 1, rough: 1, wall: [0xbfe4f6, 0x9fd0ee], kind: 0, lamp: 0x8fe0ff, lamp2: 0xffffff, gap: 8, crystals: 1, out: 0xdfeaf4, outKind: 0 },
  dom: { wall: [0x9a93a6, 0x8a8498], kind: PAT.stone, stripe: 0x6b4a8a, lamp: 0xffd9a0, gap: 6, out: 0x8a8296, outKind: PAT.stone },
  fass: { round: 1, wall: [0xa8703c, 0x8a5630], kind: PAT.wood, stripe: 0x565d6b, lamp: 0xffd08a, gap: 6, out: 0x8a5630, outKind: PAT.wood },
  marzipan: { side: 6, leer: 1, wall: [0xf6ead6, 0xf0dcc6], kind: PAT.brick, stripe: 0xc9506a, lamp: 0xffe2b0, gap: 8, out: 0x9c3f2c, outKind: PAT.brick },
  autodeck: { side: 4, leer: 1, wall: [0xf2f4f2, 0xdfe6e4], kind: PAT.blech, stripe: 0x1f5fa8, lamp: 0xf4f8ff, gap: 7, out: 0xf4f6f8, outKind: PAT.blech },
  uhrwerk: { wall: [0x8a5630, 0x7a4a2c], kind: PAT.wood, stripe: 0xffc62e, lamp: 0xffe0a0, gap: 7, out: 0x7a4a2c, outKind: PAT.wood },
  skywalk: { offen: 1, wall: [0xe9edf2, 0xe9edf2], kind: 0, lamp: 0xffffff, gap: 9, out: 0xe9edf2, outKind: 0 },
  oper: { wall: [0xa3182c, 0x8e1424], kind: PAT.cloth, stripe: 0xffc62e, lamp: 0xffe0a8, gap: 6, out: 0xcdb184, outKind: PAT.stone },
  ruhm: { wall: [0x9c928a, 0x8a8078], kind: PAT.stone, stripe: 0x6b5a4a, lamp: 0xffb870, gap: 7, out: 0x766d67, outKind: PAT.stone },
  waben: { round: 1, wall: [0xf0a92c, 0xe39a24], kind: PAT.gloss, lamp: 0xffd070, gap: 8, out: 0xd8b062, outKind: PAT.hair, nackt: 1 },
  siel: { round: 1, wall: [0xa8452f, 0x93392a], kind: PAT.brick, stripe: 0xf0e6d0, lamp: 0xffd9a0, gap: 8, out: 0xa8452f, outKind: PAT.brick },
  waesche: { wall: [0x8fa09c, 0x7f918e], kind: PAT.blech, stripe: 0xd9822b, lamp: 0xffe0b0, gap: 7, out: 0x6e4630, outKind: PAT.wood },
  grube: { round: 1, rough: 1, wall: [0x7a6452, 0x655243], kind: PAT.rock, lamp: 0xffb95e, gap: 10, out: 0x8d8580, outKind: PAT.rock },
  radstube: { round: 1, rough: 1, side: 9, leer: 1, wall: [0x8a7664, 0x746252], kind: PAT.rock, lamp: 0xffc070, gap: 8, out: 0x8d8580, outKind: PAT.rock },
  vitriol: { round: 1, rough: 1, wall: [0x5fa8a8, 0x7fb890], kind: PAT.rock, lamp: 0x9ff0ff, lamp2: 0xffd9a0, gap: 8, crystals: 1, out: 0x8d8580, outKind: PAT.rock },
  burg: { wall: [0xa8a096, 0x9a9288], kind: PAT.stone, stripe: 0x7a2f2a, lamp: 0xffc070, gap: 7, out: 0x9a9288, outKind: PAT.stone },
  fels: { round: 1, rough: 1, wall: [0x8d8496, 0x7b7386], kind: 0, lamp: 0xffd08a, gap: 12, out: 0x868f96, outKind: 0 },
};
const noise = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };

export const Wege = {
  // Liegt die Stelle in einem Tunnel, auf dem Wasser oder in einer Zufahrt unter Geländehöhe?
  tunnelAt(s) { return this.T.tunnels.length ? zone(this.T.tunnels, this.T, s) : null; },
  waterAt(s) { const z = this.T.waters.length ? zone(this.T.waters, this.T, s) : null; return z && !z.under ? z : null; },
  diveAt(s, more = 0) { for (const z of this.T.waters) if (z.under && mod(s - z.s + more, this.T.len) < z.len + 2 * more) return z; return null; },
  // Zufahrt: offene Rampe vor oder hinter einem Tunnel, tiefer als die Umgebung
  trench(s) { const T = this.T; if (!T.tunnels.length || sample(T, s).y > -.5 || this.tunnelAt(s)) return false; return T.tunnels.some(z => mod(z.s - s, T.len) < 110 || mod(s - z.s - z.len, T.len) < 110) && !this.diveAt(s, 40) && !this.waterAt(s); },
  // Frei für Dinge am Straßenrand
  open(s) { return !(this.T.kreuz ?? []).some(c => Math.abs(mod(s - c.s + this.T.len / 2, this.T.len) - this.T.len / 2) < c.w + 9) && !this.T.oben?.[Math.floor(mod(s, this.T.len) / this.T.step) % this.T.N] && !this.tunnelAt(s) && !this.waterAt(s) && !this.diveAt(s, 22) && !this.trench(s) && !inGap(this.T, s) && !this.T.trains.some(t => Math.abs(mod(s - t.s + this.T.len / 2, this.T.len) - this.T.len / 2) < 8); },
  // Geländehöhe über Tunneln und neben Zufahrten und Wasserwegen. undefined = normale Höhe
  special(x, z, n, land) {
    const T = this.T, q = this.tunnelAt(n.s); if (q?.haus) return;   // Gebäude über der Straße: das Gelände bleibt, wie die Landschaft es vorgibt
    if (q) { const u = mod(n.s - q.s, T.len), m = Math.min(u, q.len - u); if (!q.hill && land < -1.5 && !this.th.zu) return Math.max(land, Math.min(-3.6, n.y + q.h + 1.6)); if (!q.hill) return n.e < 24 ? Math.max(-.1, land * clamp((n.e - 14) / 10, 0, 1)) : land; const t = clamp((m + 4) / 26, 0, 1), k = clamp(1 - (n.e - 6) / 60, 0, 1); return Math.max(land, n.y - .5 + (q.h + 2 + q.hill * t * t) * (k * k * (3 - 2 * k)) * clamp((m + 6) / 14, 0, 1)); }
    if (this.trench(n.s)) return n.e < 1.5 ? n.y - .55 : n.e < 20 ? 0 : land;
    if (this.waterAt(n.s) && this.th.river) { const [a, l] = this.th.ufer ?? [7, 15], k = clamp((n.e - a) / l, 0, 1); return -6 + ((land < -3 ? land : Math.max(land, -.2)) + 6) * k * k * (3 - 2 * k); }
  },
  // Geländedreiecke, die in die Fahrbahn oder in einen Tunnel ragen würden, fallen weg
  cutTerrain(g) {
    const T = this.T; if (!T.tunnels.length) return; const P = g.attributes.position, I = g.index.array, out = [];
    const bad = (x, y0, y1, z) => { const n = this.near(x, z); if (n.e > 12) return false; const q = this.tunnelAt(n.s); if (n.e > 1.1 + (q && STYLE[q.style].side || 0)) return false; if (!q && !this.trench(n.s)) return false; return y1 > n.y - .3 && (!q || y0 < n.y + q.h + .9); };
    for (let i = 0; i < I.length; i += 3) { const v = [0, 1, 2].map(k => [P.getX(I[i + k]), P.getY(I[i + k]), P.getZ(I[i + k])]), y0 = Math.min(v[0][1], v[1][1], v[2][1]), y1 = Math.max(v[0][1], v[1][1], v[2][1]); let b = false; for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.33, .33, .34]]) { const c = [0, 1, 2].map(k => v[0][k] * w[0] + v[1][k] * w[1] + v[2][k] * w[2]); if (bad(c[0], y0, y1, c[2])) { b = true; break; } } if (!b) out.push(I[i], I[i + 1], I[i + 2]); }
    g.setIndex(out);
  },
  // Querschnitt im Tunnel von rechts über die Decke nach links: [d, y]
  arch(z, p, s, grow = 0) {
    const S = STYLE[z.style], w = p.hw + this.T.shoulder + .6 + (S.side || 0) + grow, h = z.h + grow, R = [];
    if (S.round) { const n = 14; R.push([w, -.3]); for (let i = 0; i <= n; i++) { const a = i / n * PI, c = Math.cos(a), q = Math.sin(a), k = S.rough ? 1 + (noise(Math.round(s / 3), i) - .3) * .13 * (i && i < n ? 1 : 0) : 1; R.push([w * Math.sign(c) * Math.abs(c) ** .62 * k, 1.2 + (h - 1.2) * q ** .8 * k]); } R.push([-w, -.3]); return R; }
    const y0 = S.side && !S.hall ? -1.3 : -.3; return [[w, y0], [w, 1.1], [w, 1.5], [w, h * .62], [w, h - .7], [w - .8, h], [w * .33, h], [-w * .33, h], [-w + .8, h], [-w, h - .7], [-w, h * .62], [-w, 1.5], [-w, 1.1], [-w, y0]];
  },
  tunnels() {
    const T = this.T, b = this.b;
    for (const z of T.tunnels) {
      const S = STYLE[z.style]; if (S.offen) continue; const A = z.s, E = z.s + z.len, step = S.rough ? 3 : 1.5, o = { from: A, to: E, step }, wall = S.wall.map(c => new THREE.Color(c)), str = S.stripe && new THREE.Color(S.stripe), C = new THREE.Color(), lampC = new THREE.Color(S.lamp);
      const glow = s => .55 + .45 * Math.cos((s - A) / S.gap * 2 * PI);
      this.strip((p, s) => this.arch(z, p, Math.min(E, s)), { ...o, kind: S.kind, smooth: !!S.round, color: (s, j) => { const n = S.round ? 16 : 13; C.copy(str && (j === 1 || j === n - 2) ? str : wall[Math.floor(s / 6) % 2]); if (S.rough) C.multiplyScalar(.8 + noise(Math.round(s / 3), j) * .4); return C.multiplyScalar(.72 + .5 * glow(s)).lerp(lampC, .12 * glow(s)); } }).castShadow = true;
      // Außenhaut dort, wo der Tunnel aus dem Boden schaut
      const top = s => { const p = sample(T, s); return p.y + z.h + 1.2; }, shown = s => { const u = Math.min(s - A, E - s); return z.hill ? u < 14 : top(s) > -.4; };
      if (!S.nackt) this.strip(p => { const w = p.hw + T.shoulder + 1.8 + (S.side || 0); return [[-w, -4], [-w, z.h + 1.3], [w, z.h + 1.3], [w, -4]]; }, { ...o, skip: s => !shown(s), color: () => S.out, kind: S.outKind }).castShadow = true;
      if (!S.nackt) for (const [s, dir] of [[A, -1], [E, 1]]) this.portal(z, S, s, dir, T.tunnels.find(q => q !== z && (Math.abs(q.s - s) < 2 || Math.abs(q.s + q.len - s) < 2)));
      // Lampen
      const L = [], L2 = []; for (let s = A + S.gap / 2, i = 0; s < E; s += S.gap, i++) { const p = sample(T, s), gr = gratAn(T, s), W1 = p.hw + T.shoulder, xs = gr ? [(gr.d - gr.w - W1) / 2, (gr.d + gr.w + W1) / 2] : S.side ? [-6, 0, 6] : S.round ? [0] : [-4, 4]; for (const d of xs) { const q = place(T, s, d); (S.lamp2 && i % 2 ? L2 : L).push([q.x, p.y + (gr ? this.decke(z, p, d) : z.h) - (S.round ? .34 : .16), q.z, 1, q.yaw]); } if (S.beams || S.round && !S.rough) for (const e of [-1, 1]) { const q = place(T, s, e * (p.hw + T.shoulder)); (S.lamp2 && i % 2 ? L2 : L).push([q.x, p.y + 3.3, q.z, .55, q.yaw]); } }
      const lg = new Build().add(G.rbox(.55, .16, 2.4, .07), W).geo(), lm = c => new THREE.MeshBasicMaterial({ color: hot(c, 2.4) }); this.scatter(lg, lm(S.lamp), L); if (L2.length) this.scatter(lg, lm(S.lamp2), L2);
      if (S.beams) { // Türstöcke aus Holz: überall so breit wie der Weg, in der Abzweigung einer je Seite. Eisenlaschen und Keile halten sie zusammen
        const Pf = {}, stab = (h, e, s, d) => { const o = place(T, s, d); (Pf[h + '|' + e] ??= []).push([o.x, o.y, o.z, 1, o.yaw]); };
        for (let s = A + 3; s < E - 2; s += 5.5) {
          const p = sample(T, s), q = place(T, s, 0), gr = gratAn(T, s), w = p.hw + T.shoulder + .1, teil = gr && gr.w > 1.2, h = +(z.h - (teil ? 2.6 : 1.5)).toFixed(2);
          for (const [x0, x1] of teil ? [[-w, gr.d - gr.w - .35], [gr.d + gr.w + .35, w]] : [[-w, w]]) { stab(h, 1, s, x0); stab(h, -1, s, x1); b.kind = PAT.wood; b.at(q.x, q.y, q.z, q.yaw, k => k.add(G.rbox(Math.round((x1 - x0 + 1.2) * 4) / 4, .6, .6, .1, 1), 0x8a5630, -(x0 + x1) / 2, h + .2, 0)); b.kind = 0; }
        }
        for (const [a, L] of Object.entries(Pf)) { const [h, e] = a.split('|').map(Number), k = new Build(); k.kind = PAT.wood; k.add(G.rbox(.55, h, .55, .1), 0x8a5630, 0, h / 2, 0); k.add(G.rbox(.4, 2.6, .4, .08), 0x9c6433, -e * .9, h - 1, 0, 0, 0, e * -.8); k.kind = PAT.metal; for (const y of [h - .35, .5]) k.add(G.rbox(.66, .16, .66, .04), 0x4a4e58, 0, y, 0); k.kind = 0; this.scatter(k.geo(), MAT, L, true); }
      }
      if (S.crystals) { const k = new Build(); for (let i = 0; i < 6; i++) { const a = i * 1.1; k.as(PAT.gloss, () => k.add(new THREE.OctahedronGeometry(.5, 0), [0xffd9e8, 0xffffff, 0xbfe8ff][i % 3], Math.cos(a) * .45, .5 + (i % 3) * .3, Math.sin(a) * .45, Math.sin(a) * .5, a, -Math.cos(a) * .5, .5, 2.1 - (i % 3) * .4, .5)); } const P = []; for (let s = A + 5; s < E - 4; s += 6.5) { const e = this.rnd() < .5 ? -1 : 1, p = sample(T, s), q = place(T, s, e * (p.hw + T.shoulder - .1)); P.push([q.x, p.y + .1, q.z, .8 + this.rnd() * 1.1, this.rnd() * 6]); } this.scatter(k.geo(), MAT, P, true); }
      if (z.style === 'festzelt') { // Zeltdach in Streifen, Girlanden innen und Schild über dem Eingang
        const hw = sample(T, A).hw + T.shoulder + 1.8; let j = 0; for (let s = A; s < E - .1; s += 2.4, j++) { const m = Math.min(2.4, E - s), p = place(T, s + m / 2, 0); b.at(p.x, p.y, p.z, p.yaw, k => { k.kind = PAT.cloth; k.add(G.prism(2 * hw + 1.4, 5, m), j % 2 ? 0x2f6fd0 : 0xfff6e2, 0, z.h + 1.3, 0); k.kind = PAT.glow; for (let i = -5; i <= 5; i++) k.add(G.ball(.14, 6, 4), [0xffd98a, 0xff6f6f, 0x8fd0ff][(i + j + 30) % 3], i * hw * .17, z.h - .45 - Math.abs(Math.sin(i * .9)) * .35, 0); k.kind = 0; }); }
        for (const [s, d] of [[A, -1], [E, 1]]) { const p = place(T, s, 0); this.tafel('FESTZELT', p.x + Math.sin(p.yaw) * d * 1.3, p.y + z.h + 2.5, p.z + Math.cos(p.yaw) * d * 1.3, p.yaw + (d > 0 ? 0 : PI), 10, 1.9, '#8c2f1e'); } }
      if (S.hall) this.hall(z, S); else if (S.side && !S.leer) this.station(z, S);
      if (z.style === 'elbe') { b.kind = PAT.gloss; for (let s = A + 14; s < E - 8; s += 18) for (const e of [-1, 1]) { const p = sample(T, s), q = place(T, s, e * (p.hw + T.shoulder + .35)); b.at(q.x, q.y + 2.1, q.z, q.yaw - e * PI / 2, k => { k.add(G.rbox(2.6, 1.5, .16, .06, 2), 0x3f7d6a, 0, 0, 0); k.add(G.ball(.36, 12, 8), 0xe8e2cc, -.2, 0, .1, 0, 0, 0, 1.6, .8, .3); k.add(G.cone(.3, .5, 3), 0xe8e2cc, .55, 0, .1, 0, 0, PI / 2, 1, 1, .3); k.add(G.ball(.06, 6, 5), DARK, -.55, .06, .2); }); } b.kind = 0; }
    }
    this.grate();
    // Stützmauern und Ränder der Zufahrten
    if (T.tunnels.length) for (const e of [-1, 1]) {
      const cr = f => (p, s) => e < 0 ? f(p, s).reverse() : f(p, s), skip = s => !this.trench(s), lip = (p, s) => .55 - p.y;
      this.strip(cr((p, s) => { const w = p.hw + T.shoulder + .62; return [[e * w, -.4], [e * w, lip(p, s)], [e * (w + .5), lip(p, s)], [e * (w + .5), -p.y - .3]]; }), { skip, step: 1.5, color: () => 0xd3ccbc, kind: PAT.stone }).castShadow = true;
      this.strip(cr((p, s) => { const w = p.hw + T.shoulder + 1; return [[e * w, -p.y + .03], [e * (w + 13), -p.y + .03]]; }), { skip, step: 1.5, color: () => new THREE.Color(this.th.ground).multiplyScalar(.8), kind: PAT.grass });
    }
  },
  // Höhe der Decke im runden Tunnel an der Stelle d
  decke(z, p, d) { const w = p.hw + this.T.shoulder + .6 + (STYLE[z.style].side || 0), c = clamp(Math.abs(d) / w, 0, 1) ** (1 / .62); return 1.2 + (z.h - 1.2) * Math.sqrt(1 - c * c) ** .8 * .95; },
  // Trennwand der Abzweigung: Felsrippe mit Kohleflöz, die oben breiter wird und in zwei Gewölbe übergeht. Vorn Prellbock, Warnstreifen und Wegweiser
  grate() {
    const T = this.T, b = this.b;
    for (const g of T.grate) {
      const z = this.tunnelAt(g.s + g.len / 2), C = new THREE.Color(), H = p => z ? z.h : 5, stufen = [0, .1, .22, .36, .5, .64, .78, .9, 1];
      const seite = e => (p, s) => { const q = gratAn(T, clamp(s, g.s + .02, g.s + g.len - .02)) ?? { d: g.d, w: 0 }, i0 = Math.round(s / 2), R = stufen.map((v, j) => { const wulst = v > .5 ? ((v - .5) / .5) ** 2 * 3.4 : 0, rau = j ? (noise(i0, j + (e > 0 ? 20 : 0)) - .5) * .5 : 0, d = q.d + e * (q.w + (wulst + rau) * Math.min(1, q.w / g.w)); return [d, v * (z ? this.decke(z, p, d) + .5 : H(p))]; }); R[0][1] = -.3; return e < 0 ? R : R.reverse(); };
      for (const e of [-1, 1]) this.strip(seite(e), { from: g.s, to: g.s + g.len, step: 2, kind: PAT.rock, smooth: true, color: (s, j) => { const v = e < 0 ? j : stufen.length - 2 - j, floez = v === 3 || v === 5 && noise(Math.round(s / 8), 3) > .4; return C.set(floez ? 0x23232c : [0x7a695d, 0x6a5b50][Math.floor(s / 6) % 2]).multiplyScalar(.85 + noise(Math.round(s / 2), v) * .3); } }).castShadow = true;
      // Leitplanke mit Warnstreifen an beiden Seiten, dazwischen Grubenlampen
      { const PL = [[], []], LA = []; for (let s = g.s + 5, n = 0; s < g.s + g.len - 4; s += 2.2, n++) { const q = gratAn(T, s); if (!q) continue; for (const e of [-1, 1]) { const o = place(T, s, q.d + e * (q.w + .22)), L = [o.x, o.y, o.z, 1, o.yaw]; PL[n % 2].push(L); if (n % 4 === 0) LA.push(L); } }
        PL.forEach((L, i) => { const k = new Build(); k.kind = PAT.metal; k.add(G.rbox(.2, .34, 2.24, .06), i ? 0xf2c230 : 0x2a2a34, 0, .72, 0); k.add(G.rbox(.24, 1, .24, .05), 0x5a5f6d, 0, .45, 1); this.scatter(k.geo(), MAT, L, true); });
        const k = new Build(); k.add(G.cyl(.16, .2, .16, 10), 0x4a4e58, 0, 2.5, 0); k.kind = PAT.glow; k.add(G.ball(.2, 10, 8), 0xffcf6a, 0, 2.28, 0); k.kind = 0; k.add(G.tor(.2, .03, 6, 12), 0x4a4e58, 0, 2.28, 0, PI / 2); this.scatter(k.geo(), MAT, LA); }
      // Kopf: dicker Prellbock aus Holz und Eisen, darüber die Schilder
      for (const [s, dir] of [[g.s + 1.2, -1], [g.s + g.len - 1.2, 1]]) { const o = place(T, s, g.d); b.at(o.x, o.y, o.z, o.yaw, k => { for (let i = 0; i < 4; i++) { k.kind = PAT.gloss; k.add(G.cyl(1.25, 1.25, .5, 22), i % 2 ? 0xf6f1e4 : 0xe0352b, 0, .27 + i * .5, dir * .7); } k.kind = PAT.metal; k.add(G.cyl(1.36, 1.36, .14, 22), 0x4a4e58, 0, 2.08, dir * .7); k.kind = PAT.glow; k.add(G.ball(.34, 14, 10), 0xffa02e, 0, 2.42, dir * .7); k.kind = 0; }); }
      for (const [text, e, farbe] of [[g.links, -1, '#1f6f4a'], [g.rechts, 1, '#a8342a']]) if (text) { const s = g.s - 3, p = sample(T, s), W1 = p.hw + T.shoulder, d = e < 0 ? (g.d - W1) / 2 : (g.d + W1) / 2, o = place(T, s, d), br = Math.min(9.5, (e < 0 ? g.d + W1 : W1 - g.d) - 4), y = 4.9, hoch = this.decke(z, p, Math.abs(d)) - y; this.tafel(text, o.x, o.y + y, o.z, o.yaw + PI, br, 1.5, farbe, .3); b.at(o.x, o.y, o.z, o.yaw, k => { k.kind = PAT.metal; for (const x of [-br * .36, br * .36]) k.add(G.cyl(.05, .05, hoch, 8), 0x9fb0c2, x, y + hoch / 2, .12); k.kind = 0; }); }
    }
  },
  // Hammer im engen Stollen: füllt nur die eigene Seite der Abzweigung und hebt nicht höher als die Decke
  kurzhammer(pr) {
    const T = this.T, p = sample(T, pr.s), gr = gratAn(T, pr.s), W0 = p.hw + T.shoulder, a = gr ? gr.d + gr.w + .5 : pr.side > 0 ? -.4 : -W0, z = gr || pr.side >= 0 ? W0 : .4, ra = gr ? a : -W0 - 1, rz = gr ? z : W0 + 1, rc = -(ra + rz) / 2, rw = rz - ra, g = new THREE.Group(), pl = place(T, pr.s, 0), H = pr.h; g.position.set(pl.x, pl.y, pl.z); g.rotation.y = pl.yaw; this.root.add(g);
    const f = new Build(), cx = -(a + z) / 2, cw = z - a; f.kind = PAT.metal;
    for (const x of [ra, rz]) { for (const q of [-1, 1]) f.add(G.rbox(.7, H + 2.4, .7, .1), 0xf2c230, -x, (H + 2.4) / 2, q * 3.6); f.add(G.rbox(.9, 1, 8.2, .15), 0x3b4055, -x, .5, 0); for (let i = 0; i < 4; i++) f.add(G.cyl(.09, .09, .2, 8), 0xd8dde6, -x, 1.05, -3 + i * 2); }
    for (const q of [-1, 1]) { f.add(G.rbox(rw + .8, .9, .8, .12), 0x3b4055, rc, H + 2.2, q * 3.6); for (let i = 0; i < 8; i++) f.add(G.box(rw / 16, .92, .84), 0xf2c230, rc - rw / 2 + (i + .5) * rw / 8, H + 2.2, q * 3.6); } f.kind = 0; g.add(f.mesh());
    const s = new Build(), bl = cw - 1, n = Math.round(bl / 1.5); s.kind = PAT.metal; s.add(G.rbox(bl, 2.3, pr.half * 2, .22), 0x8c98ab, cx, 1.2, 0);
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const x = cx - cw / 2 + 1.2 + i * (cw - 2.4) / 4; s.add(G.rbox(.5, 2, .16, .05), 0x6d7889, x, 1.3, e * pr.half); s.add(G.cyl(.11, .11, .14, 8), 0xd8dde6, x, 2, e * (pr.half + .1), PI / 2); }
    s.kind = 0; for (let i = 0; i < n; i++) s.add(G.box(bl / n * .5, .6, pr.half * 2 + .08), i % 2 ? 0xffd43a : DARK, cx - bl / 2 + (i + .5) * bl / n, .42, 0);
    s.kind = PAT.metal; for (const e of [-1, 1]) { s.add(G.cyl(.55, .55, 4, 18), STEEL, cx + e * cw * .22, 4.3, 0); s.add(G.cyl(.85, .85, .6, 20), 0xe22b26, cx + e * cw * .22, 2.6, 0); } s.kind = 0; const st = s.figure(.07); g.add(st);
    const lamp = new THREE.Mesh(G.ball(.42), new THREE.MeshBasicMaterial({ color: 0x35d15a })), l2 = lamp.clone(); lamp.position.set(-ra - .2, 3.4, -4.2); l2.position.set(-rz + .2, 3.4, -4.2); g.add(lamp, l2);
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(cw, pr.half * 2), new THREE.MeshBasicMaterial({ color: 0xff3b2e, transparent: true, opacity: .25, depthWrite: false })); mark.rotation.x = -PI / 2; mark.position.set(cx, .09, 0); g.add(mark);
    return { pr, st, lamp, mark };
  },
  // Stirnwand mit Öffnung am Tunnelende
  portal(z, S, s, dir, next) {
    const T = this.T, p = sample(T, s), q = place(T, s, 0), I = this.arch(z, p, s), w = p.hw + T.shoulder + (S.side || 0) + (next ? 1 : 3.4), h = z.h + (next ? .4 : 2.4), k = new Build(), n = I.length;
    // Ein engerer Nachbartunnel bleibt offen, die Wand schließt nur den Rest
    const inner = next ? this.arch(next, p, s) : I, N = inner.length, cw = p.hw + T.shoulder + .6 + (S.side || 0); if (next && (STYLE[next.style].side || 0) >= (S.side || 0)) return;
    const O = inner.map(([d, y], i) => { const m = next ? cw : w, H = next ? z.h : h; const u = i / (N - 1); return i === 0 ? [m, -1.4] : i === N - 1 ? [-m, -1.4] : u < .22 ? [m, H * Math.min(1, u / .22)] : u > .78 ? [-m, H * Math.min(1, (1 - u) / .22)] : [m * (1 - 2 * (u - .22) / .56), H]; });
    const F = dir * (next ? -1 : 1), col = next ? S.wall[1] : S.out; k.kind = next ? S.kind : S.outKind;
    k.at(q.x, q.y, q.z, q.yaw, () => { const M = k.top, f = ([d, y]) => new THREE.Vector3(-d, y, 0).applyMatrix4(M).toArray(); for (let i = 0; i + 1 < N; i++) { const a = f(inner[i]), b = f(inner[i + 1]), c = f(O[i + 1]), d = f(O[i]); if (F > 0 || next) k.quad(b, a, d, c, col); if (F < 0 || next) k.quad(a, b, c, d, col); }
      if (!next) { k.kind = 0; for (let i = 1; i + 2 < N; i++) { const [a, b] = [inner[i], inner[i + 1]], mx = -(a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(a[0] - b[0], a[1] - b[1]); k.add(G.rbox(l + .1, .9, 1, .1), i % 2 ? 0xf1dcb8 : new THREE.Color(S.out).multiplyScalar(1.15).getHex(), mx, my, dir * .15, 0, 0, Math.atan2(b[1] - a[1], -(b[0] - a[0]))); } k.add(G.rbox(w * 2 + .6, .7, 2, .12), 0xf1dcb8, 0, h + .3, 0); } });
    this.root.add(k.mesh());
  },
  // Speicherhalle: Fenster, Dach, Balken und gestapelte Waren zu beiden Seiten
  hall(z, S) {
    const T = this.T, A = z.s, E = z.s + z.len, o = { from: A, to: E, step: 1.5 }, r = this.rnd, w0 = s => sample(T, s).hw + T.shoulder;
    for (const e of [-1, 1]) { this.strip(e < 0 ? p => [[-(p.hw + T.shoulder + 4.7), .05], [-(p.hw + T.shoulder + .5), .05]] : p => [[p.hw + T.shoulder + .5, .05], [p.hw + T.shoulder + 4.7, .05]], { ...o, color: () => 0x9c6433, kind: PAT.wood }); this.strip(p => { const w = p.hw + T.shoulder + 6.6; return e < 0 ? [[-w, z.h + 1.2], [0, z.h + 10]] : [[0, z.h + 10], [w, z.h + 1.2]]; }, { ...o, color: () => S.roof, kind: PAT.tiles }).castShadow = true; }
    const win = [], beam = [], sack = [], crate = [], lift = []; for (let s = A + 3; s < E - 2; s += 4.2) for (const e of [-1, 1]) { const w = w0(s), a = place(T, s, e * (w + 4.62)), c = place(T, s, e * (w + 5.86)); for (const y of [2.6, 6]) { win.push([a.x, a.y + y, a.z, 1, a.yaw - e * PI / 2]); win.push([c.x, c.y + y, c.z, 1, c.yaw + e * PI / 2]); } const q = place(T, s, e * (w + 2.4 + r())); (r() < .5 ? sack : crate).push([q.x, q.y + .05, q.z, .9 + r() * .3, q.yaw + r() - .5]); }
    const f = new Build(); f.add(G.box(1.9, 2.3, .1), 0xf1dcb8); f.add(G.box(1.5, 1.9, .16), 0xffe08a); f.add(G.box(.1, 1.9, .2), 0xf1dcb8); f.add(G.box(1.5, .1, .2), 0xf1dcb8, 0, .2); const fg = f.geo(); { const K = fg.attributes.kind, C = fg.attributes.color; for (let i = 0; i < K.count; i++) if (C.getZ(i) < .3) K.setX(i, PAT.glow); } this.scatter(fg, MAT, win);
    const c = new Build(); c.kind = PAT.cloth; for (const [x, y, k] of [[-.8, .4, 0xd9bf8a], [.5, .4, 0xc9a866], [-.1, 1.1, 0xe2cc9a], [.9, 1.05, 0xb98f52]]) { c.add(G.caps(.42, .9, 12), k, x, y, 0, PI / 2, 0, 0, 1.25, 1, .85); } c.kind = 0; this.scatter(c.geo(), MAT, sack, true); const d = new Build(); d.kind = PAT.wood; for (const [x, y, k, u] of [[-.7, .75, 0xc78a4e, 1.5], [.85, .6, 0x9c6433, 1.2], [-.5, 2, 0xb57a42, 1]]) { d.add(G.rbox(u, u, u, .06, 2), k, x, y, 0); d.kind = 0; for (const q of [-1, 1]) d.add(G.box(u + .04, .1, u + .04), 0x7a4a2c, x, y + q * u * .34, 0); d.kind = PAT.wood; } this.scatter(d.geo(), MAT, crate, true);
    for (let s = A + 5; s < E - 2; s += 8.4) { const p = place(T, s, 0); beam.push([p.x, p.y, p.z, 1, p.yaw]); } const w = w0(A) + 4.4, k = new Build(); k.kind = PAT.wood; k.add(G.rbox(w * 2, .6, .5, .08), 0x8a5630, 0, z.h - 1, 0); for (const e of [-1, 1]) { k.add(G.rbox(.55, z.h, .55, .08), 0x8a5630, e * (w - 3.6), z.h / 2, 0); k.add(G.rbox(.35, 2.6, .35, .06), 0x9c6433, e * (w - 4.6), z.h - 1.9, 0, 0, 0, e * -.8); } this.scatter(k.geo(), MAT, beam, true);
    for (const [s, d] of [[A, -1], [E, 1]]) { const p = place(T, s, 0), W2 = w0(s) + 6.6; this.b.at(p.x, p.y, p.z, p.yaw, q => { for (let i = 0; i < 5; i++) { const u = W2 * 2 * (1 - i * .2); q.add(G.box(u, 1.9, 1), S.out, 0, z.h + 2.8 + i * 1.8, d * .1); q.add(G.box(u + .4, .3, 1.3), 0xf1dcb8, 0, z.h + 3.8 + i * 1.8, d * .1); } }); this.sign(['Kaffee', 'Tee', 'Gewürze', 'Teppiche'][Math.floor(s) % 4], p.x + Math.sin(p.yaw) * d * .75, p.y + z.h + 4.6, p.z + Math.cos(p.yaw) * d * .75, p.yaw + (d > 0 ? 0 : PI), 9, 1.8); }
  },
  // U-Bahnhof: Gleise links und rechts, Bahnsteigkanten, Säulen, Bänke, Schilder und durchfahrende Züge
  station(z, S) {
    const T = this.T, A = z.s, E = z.s + z.len, o = { from: A, to: E, step: 1.5 }, b = this.b;
    for (const e of [-1, 1]) {
      const cr = f => p => e < 0 ? f(p).reverse() : f(p), w = p => p.hw + T.shoulder;
      this.strip(cr(p => [[e * (w(p) + .5), .05], [e * (w(p) + 3), .05]]), { ...o, color: () => 0xcfc6b2, kind: PAT.stone }); this.strip(cr(p => [[e * (w(p) + 3), .06], [e * (w(p) + 3.5), .06]]), { ...o, color: () => W });
      this.strip(cr(p => [[e * (w(p) + 3.5), .06], [e * (w(p) + 3.5), -1.3], [e * (w(p) + 10.2), -1.3]]), { ...o, color: () => 0x4a4644, kind: PAT.stone }); for (const d of [5.4, 7.6]) this.strip(cr(p => [[e * (w(p) + d), -1.02], [e * (w(p) + d + .16), -1.02]]), { ...o, color: () => 0xaebccb, kind: PAT.metal });
      const sl = [], col = [], seat = []; for (let s = A + 1; s < E - 1; s += 1.4) { const q = place(T, s, e * (sample(T, s).hw + T.shoulder + 6.6)); sl.push([q.x, q.y - 1.2, q.z, 1, q.yaw]); } for (let s = A + 5; s < E - 3; s += 8) { const q = place(T, s, e * (sample(T, s).hw + T.shoulder + 1.1)); col.push([q.x, q.y, q.z, 1, q.yaw]); if (Math.round(s) % 2) { const r = place(T, s + 4, e * (sample(T, s).hw + T.shoulder + 1.7)); seat.push([r.x, r.y, r.z, 1, r.yaw - e * PI / 2]); } }
      this.scatter(new Build().add(G.rbox(3.4, .16, .4, .05, 1), 0x8a5630).geo(), MAT, sl); const c = new Build(); c.kind = PAT.brick; c.add(G.cyl(.42, .42, z.h, 18), S.stripe, 0, z.h / 2, 0); c.kind = 0; for (const y of [.25, z.h - .3]) c.add(G.cyl(.62, .62, .5, 18), 0xf1dcb8, 0, y, 0); c.add(G.tor(.44, .05, 6, 20), GOLD, 0, 1.6, 0, PI / 2); this.scatter(c.geo(), MAT, col, true);
      const st = new Build(); for (let i = -1; i < 2; i++) { st.add(G.rbox(.8, .1, .6, .04), GOLD, i, .55, 0); st.add(G.rbox(.8, .6, .1, .04), GOLD, i, .95, -.28, -.15); } st.add(G.rbox(3, .1, .1, .03), DARK, 0, .45, 0); for (const x of [-1.2, 1.2]) st.add(G.cyl(.06, .06, .5, 8), DARK, x, .25, 0); this.scatter(st.geo(), MAT, seat, true);
      // Zug auf dem Nachbargleis
      const cars = [0, 1, 2].map(i => { const k = new Build(); metro(k, i === 0, i === 2); const m = k.mesh(); this.root.add(m); return m; }), win = [0, 1, 2].map(i => { const k = new Build(); for (let j = -2; j <= 2; j++) for (const q of [-1, 1]) k.add(G.box(.06, .95, 1.7), W, q * 1.46, 2.15, j * 2.35); const m = new THREE.Mesh(k.geo(), new THREE.MeshBasicMaterial({ color: hot(0xfff0c0, 1.5) })); cars[i].add(m); return m; });
      this.tick.push(t => { const P = 13, c = mod(t + (e > 0 ? 5 : 0), P), L = z.len + 60, u = c < 4 ? c / 4 * .5 : c < 8 ? .5 : c < 12 ? .5 + (c - 8) / 4 * .5 : 1, v = u < .5 ? 1 - (1 - 2 * u) ** 2 : 1 + (2 * u - 1) ** 2; cars.forEach((m, i) => { const s = e > 0 ? A - 30 + v * L / 2 + (1 - i) * 13 : E + 30 - v * L / 2 - (1 - i) * 13; m.visible = s > A + 5.5 && s < E - 5.5; if (!m.visible) return; const q = place(T, s, e * (sample(T, s).hw + T.shoulder + 6.6)); m.position.set(q.x, q.y - 1.05, q.z); m.rotation.y = q.yaw + (e > 0 ? 0 : PI); }); });
      for (let i = 0; i < 5; i++) { const s = A + (i + .5) * z.len / 5, q = place(T, s, e * (sample(T, s).hw + T.shoulder + 9.98)); this.sign(z.name || 'Mitte', q.x, q.y + 3.1, q.z, q.yaw - e * PI / 2, 7, 1.3, i % 2 ? null : 1); }
    }
    for (const s of [A + z.len * .25, A + z.len * .75]) { const q = place(T, s, 0); for (const e of [0, PI]) this.sign(z.name || 'Mitte', q.x, q.y + z.h - 1.5, q.z, q.yaw + e, 8, 1.4); b.at(q.x, q.y, q.z, q.yaw, k => { k.add(G.rbox(8.2, 1.6, .16, .05), DARK, 0, z.h - 1.5, 0); for (const x of [-3, 3]) k.add(G.cyl(.05, .05, 1, 6), STEEL, x, z.h - .4, 0); }); }
  },
  sign(text, x, y, z, ry, w, h, ad) {
    const key = text + !!ad, m = (this.signs ??= {})[key] ??= (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = '#12346b'; g.fillRect(0, 0, 1024, c.height); g.fillStyle = '#fff'; g.fillRect(0, c.height - 14, 1024, 6); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px Barlow'; g.fillText(text, 512, c.height / 2, 980); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t }); })();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x + Math.sin(ry) * .1, y, z + Math.cos(ry) * .1); q.rotation.y = ry; this.root.add(q);
  },
  // Farbiges Ladenschild mit Rahmen
  tafel(text, x, y, z, ry, w, h, color, hell = this.th.night ? 1.5 : 1) {
    const key = text + color + hell, m = (this.tafeln ??= {})[key] ??= (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'), H = c.height; g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(0, 0, 1024, H); g.strokeStyle = '#fff'; g.lineWidth = Math.max(5, H * .04); g.strokeRect(H * .07, H * .07, 1024 - H * .14, H * .86); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = H * .62; do g.font = `${f -= 3}px Titan`; while (g.measureText(text).width > 1000 - H * .35); g.fillText(text, 512, H * .54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, color: hot(W, hell) }); })();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x + Math.sin(ry) * .12, y, z + Math.cos(ry) * .12); q.rotation.y = ry; this.root.add(q); this.b.at(x, y, z, ry, k => k.add(G.rbox(w + .3, h + .3, .3, .08, 2), DARK, 0, 0, -.1));
  },
  // Flüsse und Meer: ruhige Fläche nur dort, wo das Gelände darunter liegt, dazu die Dünung auf dem Fahrweg
  waters(x0, x1, z0, z1) {
    const T = this.T, y = this.th.water, C = 10, pos = [], idx = [], M = 420; let far = 0;
    for (let x = x0 - M; x < x1 + M; x += C) for (let z = z0 - M; z < z1 + M; z += C) {
      const cx = x + C / 2, cz = z + C / 2, in0 = cx > x0 && cx < x1 && cz > z0 && cz < z1;
      if (in0) { const n = this.near(cx, cz); if (this.waterAt(n.s) && n.e < 4) continue; const tu = this.tunnelAt(n.s); if ((tu && n.y + tu.h + 1 > y || !tu && this.trench(n.s)) && n.e < 9 + (tu && STYLE[tu.style].side || 0)) continue; if (![[0, 0], [C, 0], [0, C], [C, C], [C / 2, C / 2]].some(([a, b]) => this.height(x + a, z + b) < y + .8 + (this.th.flut ?? 0))) continue; } else if (this.th.river) continue;
      const b = pos.length / 3; pos.push(x, 0, z, x + C, 0, z, x + C, 0, z + C, x, 0, z + C); idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    const deep = this.th.wasser?.[0] ?? (this.th.river ? 0x1c6a78 : 0x0d6fae), sh = this.th.wasser?.[1] ?? (this.th.river ? 0x4fb09a : 0x35b4d8), w = new THREE.Mesh(g, waterMaterial(deep, sh)); w.position.y = y; w.receiveShadow = true; w.frustumCulled = false; w.material.transparent = T.waters.some(q => q.under); this.sea = w.material; this.root.add(w);
    this.wt = { value: 0 };
    for (const z of T.waters) { if (z.under) continue;
      const D = []; const lim = T.hw.reduce((a, b) => Math.max(a, b)) + T.shoulder; for (let d = -lim - 13; d <= lim + 13.01; d += (2 * lim + 26) / 34) D.push(d);
      const m = this.strip(p => D.map(d => [d, Math.min(this.th.water + .1, p.y + .02) - p.y]), { from: z.s, to: z.s + z.len, step: 1.5, mat: waterMaterial(deep, sh, { t: this.wt, len: z.len, w: lim }), uv: (d, s) => [d, s - z.s] }); m.frustumCulled = false;
      // Bojen mit Leine statt Leitplanke
      const buoy = new Build(); buoy.as(PAT.gloss, () => { buoy.add(G.ball(.62, 18, 12), 0xe22b26, 0, .2, 0); buoy.add(G.tor(.56, .16, 8, 22), W, 0, .2, 0, PI / 2); buoy.add(G.cone(.3, .7, 12), 0xe22b26, 0, .95, 0); }); buoy.add(G.ball(.12, 8, 6), GOLD, 0, 1.35, 0); const n = Math.floor(z.len / 4.2) * 2, im = new THREE.InstancedMesh(buoy.geo(), MAT, n), rope = new THREE.InstancedMesh(new Build().add(G.cyl(.05, .05, 1, 6), 0xf1e6cf, 0, 0, 0, PI / 2).geo(), MAT, n), O = new THREE.Object3D(); im.frustumCulled = rope.frustumCulled = false; im.castShadow = true; this.root.add(im, rope);
      this.floats = (this.floats || []).concat({ z, im, rope, O, n });
    }
    // Unter Wasser: Seegras, Fische, Luftblasen
    for (const z of T.waters) { if (!z.under) continue; const r = this.rnd, weed = new Build(), P = [], K = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, x = Math.cos(a) * .3, zz = Math.sin(a) * .3; for (let j = 0; j < 4; j++) weed.add(G.caps(.09 - j * .015, .5, 6), [0x2f8f5a, 0x3fae6a, 0x5fc27a][(i + j) % 3], x * (1 + j * .25), .3 + j * .55, zz * (1 + j * .25), (j % 2 ? .25 : -.25), a, 0, 1, 1, .4); }
      for (let i = 0; i < 260; i++) { const s = z.s + r() * z.len, e = r() < .5 ? -1 : 1, p = sample(T, s), q = place(T, s, e * (p.hw + T.shoulder + 1.6 + r() * 22)); if (p.y > this.th.water - 2) continue; const n = this.near(q.x, q.z); (i % 5 ? P : K).push([q.x, this.height(q.x, q.z, n) - .2, q.z, .8 + r() * 1.3, r() * 6]); }
      this.scatter(weed.geo(), SWAY, P); const cor = new Build(); for (let i = 0; i < 5; i++) { const a = i * 1.256; cor.add(G.caps(.16, .9, 8), [0xff7f6b, 0xffb24a, 0xf062a0][i % 3], Math.cos(a) * .35, .6, Math.sin(a) * .35, Math.sin(a) * .5, 0, -Math.cos(a) * .5); cor.add(G.ball(.2, 8, 6), W, Math.cos(a) * .62, 1.15, Math.sin(a) * .62); } this.scatter(cor.geo(), MAT, K);
      const fish = new Build(); fish.as(PAT.gloss, () => { fish.add(G.ball(.4, 14, 10), 0xffa53a, 0, 0, 0, 0, 0, 0, .5, .85, 1.5); fish.add(G.cone(.4, .5, 4), 0xff7a2e, 0, 0, -.75, PI / 2, 0, 0, .25, 1, 1); fish.add(G.tor(.33, .05, 6, 14), W, 0, 0, .15, 0, 0, 0, .55, 1, 1); }); for (const e of [-1, 1]) { fish.add(G.ball(.09, 8, 6), W, e * .15, .08, .42); fish.add(G.ball(.05, 6, 5), DARK, e * .2, .08, .46); } const fg = fish.geo(), n = 36, im = new THREE.InstancedMesh(fg, MAT, n), O = new THREE.Object3D(); im.frustumCulled = false; this.root.add(im);
      this.tick.push(t => { for (let i = 0; i < n; i++) { const g = i % 6, s = z.s + z.len * (.2 + .6 * (g / 5)) + Math.sin(t * .35 + g * 2 + i * .11) * 16, e = g % 2 ? 1 : -1, q = place(T, s, e * (4 + (i % 4) * 2.2 + 6 * Math.sin(g + t * .2))); O.position.set(q.x, Math.min(this.th.water - .8, q.y + 3.6 + (i % 5) * .5 + Math.sin(t + i) * .3), q.z); O.rotation.y = q.yaw + (Math.cos(t * .35 + g * 2 + i * .11) > 0 ? 0 : PI) + Math.sin(t * 9 + i) * .14; O.updateMatrix(); im.setMatrixAt(i, O.matrix); } im.instanceMatrix.needsUpdate = true; }); }
  },
  // Bojen folgen derselben Welle wie die Karts
  float(t, waveH) {
    if (this.wt) this.wt.value = t; const T = this.T; for (const { z, im, rope, O, n } of this.floats || []) { let last = [null, null]; for (let i = 0; i < n; i++) { const e = i % 2 ? 1 : -1, u = Math.floor(i / 2) * 4.2, s = z.s + u, p = sample(T, s), d = e * (p.hw + T.shoulder + .3), h = waveH(u, d, t) * clamp(Math.min(u, z.len - u) / 14, 0, 1), x = p.x - p.tz * d, y = Math.max(p.y, this.th.water) + h, w = p.z + p.tx * d; O.scale.setScalar(1); O.position.set(x, y, w); O.rotation.set(h * .3, 0, h * .25); O.updateMatrix(); im.setMatrixAt(i, O.matrix); const l = last[i % 2]; if (l) { const dx = x - l[0], dy = y - l[1], dz = w - l[2], L = Math.hypot(dx, dy, dz); O.position.set((x + l[0]) / 2, (y + l[1]) / 2 + .35, (w + l[2]) / 2); O.rotation.set(0, 0, 0); O.lookAt(x, y + .35, w); O.scale.set(1, 1, L); O.updateMatrix(); } else O.matrix.makeScale(0, 0, 0); rope.setMatrixAt(i, O.matrix); last[i % 2] = [x, y, w]; } im.instanceMatrix.needsUpdate = rope.instanceMatrix.needsUpdate = true; }
  },
  // Bahnübergang: Gleise quer über die Straße, Blinklichter, Zug
  crossings() {
    const T = this.T; this.rails = T.trains.map((tr, i) => {
      if (tr.look === 'schafe') return this.herde(tr); const p = place(T, tr.s, 0), w = sample(T, tr.s).hw + T.shoulder, under = !!this.tunnelAt(tr.s), style = tr.look || 'dampf', L = under ? w + .4 : 44;
      this.b.at(p.x, p.y, p.z, p.yaw, k => { for (const e of [-1, 1]) k.add(G.box(2 * L, .1, .18), STEEL, 0, .05, e * .75); for (let x = -L; x <= L; x += 1.3) if (Math.abs(x) > w - .4) k.add(G.box(.45, .12, 2.6), 0x8a5630, x, -.02, 0); k.kind = PAT.wood; k.add(G.box(2 * w - 1, .05, 3.6), 0x9c6433, 0, .012, 0); k.kind = 0;
        for (const e of [-1, 1]) { if (under) { k.add(G.box(.14, 5.2, 4.6), 0x101018, e * (w + .52), 2.6, 0); for (const q of [-1, 1]) k.add(G.rbox(.4, 5.6, .5, .1), GOLD, e * (w + .4), 2.8, q * 2.5); k.add(G.rbox(.4, .5, 5.5, .1), GOLD, e * (w + .4), 5.4, 0); } else { k.kind = PAT.brick; k.add(G.box(8, 6.6, 7), 0xa4523c, e * (L - 4), 2.8, 0); k.kind = PAT.tiles; k.add(G.prism(8.2, 3, 9), 0x7c4030, e * (L - 4), 6.1, 0, 0, PI / 2); k.kind = 0; k.add(G.box(.2, 5, 4.4), 0x101018, e * (L - 8.05), 2.5, 0); } } });
      if (!under) for (const e of [-1, 1]) this.block(p.x - Math.cos(p.yaw) * -e * (L - 4), p.z + Math.sin(p.yaw) * -e * (L - 4), 7);
      const lamps = []; for (const e of [-1, 1]) for (const z of [-3.4]) { const q = place(T, tr.s + z - 1.5, e * (w + (under ? -.2 : .9))); this.b.at(q.x, q.y, q.z, q.yaw, k => { k.add(G.cyl(.1, .1, 4, 8), STEEL, 0, 2, 0); k.add(G.rbox(1.7, .75, .2, .08), DARK, 0, 3.5, 0); for (const a of [-.7, .7]) k.add(G.rbox(1.9, .24, .08, .03, 1), W, 0, 4.4, 0, 0, 0, a); }); for (const x of [-.45, .45]) { const m = new THREE.Mesh(G.ball(.24, 12, 8), new THREE.MeshBasicMaterial({ color: 0x401010 })), a = q.yaw; m.position.set(q.x + Math.cos(a) * x - Math.sin(a) * .14, q.y + 3.5, q.z - Math.sin(a) * x - Math.cos(a) * .14); this.root.add(m); lamps.push([m, x > 0]); } }
      const g = new THREE.Group(); let k = new Build(); if (style !== 'dampf' && style !== 'hunte') { for (let c = 0; c < 2; c++) k.at(0, -.35, -(TRAIN.len / 4) - c * TRAIN.len / 2, 0, () => metro(k, c === 0, c === 1, TRAIN.len / 2 - .3, style === 'sbahn' ? [0xc8362a, 0xe9b56a] : style === 'zahnrad' ? [0xd8322a, 0xf6f1e4] : undefined)); } else steam(k); if (style === 'hunte') { k = new Build(); hunte(k); } g.add(k.mesh()); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw - PI / 2; this.root.add(g); return { tr, g, m: g.children[0], lamps, lim: under ? w + .5 : L - 8 };
    });
  },
  // Schnuckenherde statt Zug: ausgetretener Pfad, zwei Ställe, Gatter, Warnschild mit Blinklicht
  herde(tr) {
    const T = this.T, p = place(T, tr.s, 0), w = sample(T, tr.s).hw + T.shoulder, L = 44, b = this.b, R = (d, v = 0) => [p.x - Math.cos(p.yaw) * d + Math.sin(p.yaw) * v, p.z + Math.sin(p.yaw) * d + Math.cos(p.yaw) * v];
    for (const e of [-1, 1]) { const [x, z] = R(e * (L - 3)); this.block(x, z, 7); b.at(x, this.height(x, z) - .5, z, p.yaw + e * PI / 2, schafstall); }
    b.at(p.x, p.y, p.z, p.yaw, k => { k.kind = PAT.wood; for (const e of [-1, 1]) for (const v of [-2.7, 2.7]) for (let i = 0; i < 4; i++) { const X = e * (w + 1.4 + i * 2.1); k.add(G.cyl(.12, .14, 1.9, 8), 0x7a4e2c, X, .6, v); if (i < 3) for (const y of [.55, 1.05]) k.add(G.box(2.2, .14, .09), 0xa8713f, X + e * 1.05, y, v); } k.kind = 0; for (let i = 0; i < 70; i++) { const X = -w + .4 + (i * 13 % 70) / 70 * (2 * w - .8), Z = Math.sin(i * 2.4) * 1.5; for (const v of [-1, 1]) k.add(G.ball(.09, 6, 4), 0x6b4f34, X + v * .07, .02, Z, 0, 0, 0, .6, .12, 1.2); } });
    const lamps = []; for (const e of [-1, 1]) { const q = place(T, tr.s - 4.9, e * (w + .9)); b.at(q.x, q.y, q.z, q.yaw, k => { k.add(G.cyl(.1, .1, 4.6, 8), STEEL, 0, 2.3, 0); k.add(G.rbox(1.7, .75, .2, .08), DARK, 0, 3.1, 0); k.add(new THREE.CylinderGeometry(1.25, 1.25, .1, 3), 0xe22b26, 0, 4.7, 0, PI / 2, 0, PI); k.add(new THREE.CylinderGeometry(.98, .98, .14, 3), W, 0, 4.7, 0, PI / 2, 0, PI); k.add(G.ball(.24, 10, 8), DARK, .06, 4.62, -.08, 0, 0, 0, 1.4, .8, .2); k.add(G.ball(.13, 8, 6), DARK, -.32, 4.78, -.08, 0, 0, 0, 1, 1, .4); for (const x of [-.14, .22]) k.add(G.box(.06, .3, .05), DARK, x, 4.36, -.08); }); for (const x of [-.45, .45]) { const m = new THREE.Mesh(G.ball(.24, 12, 8), new THREE.MeshBasicMaterial({ color: 0x401010 })), a = q.yaw; m.position.set(q.x + Math.cos(a) * x - Math.sin(a) * .14, q.y + 3.1, q.z - Math.sin(a) * x - Math.cos(a) * .14); this.root.add(m); lamps.push([m, x > 0]); } }
    const g = new THREE.Group(), k = new Build(); for (let i = 0; i < 17; i++) { const z = -1.4 - Math.floor(i / 2) * 1.86 - (i % 2) * .8, x = i % 2 ? .82 : -.82; schnucke(k, x, .12 + (i * 5 % 4) * .09, z, Math.sin(i * 3) * .12, i % 5 === 4 ? .72 : 1.05, 1 + i * 1.7, [0xb9b2aa, 0xcac3ba, 0xa49c94][i % 3]); }
    g.add(k.mesh()); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw - PI / 2; this.root.add(g); return { tr, g, m: g.children[0], lamps, lim: L - 8 };
  },
  railsUpdate(t, puff) { for (const { tr, m, lamps, lim } of this.rails || []) { const d = trainD(tr, t), on = trainWarn(tr, t); m.visible = d > -lim && d - TRAIN.len < lim; m.position.z = d; for (const [l, a] of lamps) l.material.color.set(on && Math.sin(t * 11) > 0 === a ? 0xff2a1a : 0x401010).multiplyScalar(on && REAL ? 2.4 : 1); } },
  // 0 = Tageslicht, 1 = unter der Erde. style bestimmt die Lichtfarbe
  gloom(s, y) { const z = this.tunnelAt(s); if (!z) return { v: 0, dive: this.diveAt(s, 40) && y < this.th.water }; const u = mod(s - z.s, this.T.len), a = this.tunnelAt(z.s - 3) ? 99 : u, e = this.tunnelAt(z.s + z.len + 3) ? 99 : z.len - u; return { v: clamp(Math.min(a, e) / 12, 0, 1), lamp: STYLE[z.style].lamp, z }; },
};

// Ein U-Bahn-Wagen, Fahrtrichtung +z. Eigene Gestaltung in Gelb mit grünem Band, als S-Bahn in Rot mit hellem Band
function metro(k, vorn, back, len = 12.4, [c1, c2] = [0xffcf1f, 0x2f8a5a]) {
  k.as(PAT.blech, () => { k.add(G.rbox(2.8, 2.7, len, .3), c1, 0, 1.95, 0); k.add(G.rbox(2.84, .34, len - .2, .1), c2, 0, 1.2, 0); k.add(G.rbox(2.4, .3, len - .6, .14), 0xb8c0ca, 0, 3.35, 0); }); k.add(G.rbox(2.5, .4, len - .8, .1), DARK, 0, .6, 0);
  wagenseiten(k, len, { yf: 2.3, tueren: [-len * .3, 0, len * .3], dach: 3.48, tuer: c1 });
  for (const [on, z] of [[vorn, 1], [back, -1]]) if (on) { k.as(PAT.rubber, () => k.add(G.rbox(2.36, 1.36, .08, .05), 0x1a1c24, 0, 2.5, z * len / 2)); k.add(G.rbox(2.2, 1.2, .12, .05), 0x35506b, 0, 2.5, z * len / 2); for (const x of [-.9, .9]) k.add(G.ball(.18, 10, 8), z > 0 ? 0xfff6cf : 0xff4a3a, x, 1.15, z * len / 2); front(k, z * len / 2, z, .9, 1.15); }
  drehgestell(k, len * .32);
}
// Schmalspurdampflok mit zwei kleinen Wagen, Spitze bei z = 0, zusammen TRAIN.len lang
function steam(k) {
  k.at(0, 0, -3.2, 0, () => { k.as(PAT.gloss, () => { k.add(G.cyl(.95, .95, 3.4, 24), 0x23803f, 0, 1.85, .9, PI / 2); k.add(G.rbox(2.3, 2.5, 1.9, .16), 0x23803f, 0, 2, -1.7); k.add(G.rbox(2.6, .22, 2.4, .1), DARK, 0, 3.35, -1.7); }); for (const z of [-.2, .9, 2]) k.add(G.tor(.97, .05, 6, 24), GOLD, 0, 1.85, z); k.add(G.cyl(.92, .92, .2, 24), DARK, 0, 1.85, 2.65, PI / 2); k.add(G.cyl(.3, .22, 1.2, 16), DARK, 0, 3.2, 2); k.add(G.cyl(.42, .3, .3, 16), DARK, 0, 3.85, 2); k.add(G.ball(.4, 14, 10), GOLD, 0, 2.85, .7); k.add(G.ball(.28, 12, 8), 0xfff3a0, 0, 2.9, 2.75); k.add(G.rbox(2.4, .35, 6, .1), 0xe22b26, 0, .85, 0); k.add(G.rbox(2.5, .5, .3, .1), 0xe22b26, 0, .7, 3.05); for (const x of [-1, 1]) { for (const z of [-1.6, -.3, 1]) k.add(G.cyl(.55, .55, .18, 20), 0xe22b26, x, .56, z, 0, 0, PI / 2); k.add(G.cyl(.35, .35, .18, 16), 0xe22b26, x, .36, 2.2, 0, 0, PI / 2); k.add(G.rbox(.1, .14, 3, .04), STEEL, x * 1.12, .6, -.3); k.add(G.rbox(.05, .8, 1, .02), 0x35506b, x * 1.15, 2.5, -1.7); k.add(G.cyl(.14, .14, .1, 10), 0xff4a3a, x * .85, .75, 3.22, PI / 2); } });
  for (const c of [0, 1]) k.at(0, 0, -8.9 - c * 5.4, 0, () => { k.as(PAT.gloss, () => k.add(G.rbox(2.3, 1.9, 4.9, .12), c ? 0x8c2b22 : 0x1f5a8a, 0, 1.85, 0)); k.add(G.rbox(2.5, .24, 5.1, .1), 0xe9eef5, 0, 2.95, 0); for (let i = -2; i < 3; i++) for (const e of [-1, 1]) k.add(G.rbox(.06, .8, .65, .02), 0xffe08a, e * 1.15, 2.2, i * .92); k.add(G.rbox(2, .3, 4.6, .06), DARK, 0, .7, 0); for (const x of [-.9, .9]) for (const z of [-1.5, 1.5]) k.add(G.cyl(.38, .38, .16, 16), 0x565d6b, x, .4, z, 0, 0, PI / 2); });
}
