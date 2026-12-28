// Prüft Driften und Lenkassistent: Das Kart folgt der Kurve, der Assistent hält es auf der Strecke und macht nicht schneller
import assert from 'node:assert/strict'; import { Race, bots, GAS, DRIFT, HILFE, TASTEN, DRIFT_T, DRIFT_B, HZ } from '../public/js/sim.js'; import { TRACKS, ARENEN, sample } from '../public/js/track.js';
const strecken = TRACKS.map((t, i) => i).filter(i => !TRACKS[i].arena), neu = (track, level = 1) => { const R = new Race({ track, level, solo: true, karts: [{ driver: 0, kart: 0 }] }), k = R.karts[0]; while (k.clock < 0) R.step({}); k.item = 0; return [R, k]; };
// Fährt wie ein Mensch an der Tastatur: sieht nur alle 0,2 Sekunden hin und kennt nur links, geradeaus und rechts. imDrift: Lenkung im Drift, null = weiter steuern
function fahre(track, { hilfe = 0, imDrift = null, lenken = true, sek = 60, takt = 0, frei = false } = {}) {
  const [R, k] = neu(track), T = R.T; if (frei) T.stacks = T.oil = T.rollers = []; let st = 0, halt = 0, n = takt, gras = 0, weit = 0;
  while (k.clock < sek * HZ && !k.fin) {
    let bogen = 0; for (let i = 0; i < 4; i++) bogen += sample(T, k.s + 3 + i * 5).k / 4; const p = sample(T, k.s + 14); let diff = k.yaw - Math.atan2(p.x - k.x, p.z - k.z); diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (n++ % 12 === 0) halt = !lenken ? 0 : k.dd && imDrift !== null ? imDrift * k.dd : diff > .1 ? 1 : diff < -.1 ? -1 : 0; st += Math.max(-.13, Math.min(.13, halt - st));
    let b = GAS | hilfe; if (lenken && (k.dd ? bogen * k.dd > .006 : Math.abs(bogen) > .02 && k.v > 19 && halt === Math.sign(bogen) || k.air && k.prev & DRIFT)) b |= DRIFT;
    R.step({ 0: [Math.round(st * 100), b] }); const zu = Math.abs(k.d) - sample(T, k.s).hw - .4; if (zu > 0) { gras++; weit = Math.max(weit, zu); } assert(Number.isFinite(k.x + k.yaw + k.v));
  }
  return { gras: gras / (n - takt) * 100, weit, weg: k.prog };
}
const schnitt = opt => { const e = strecken.map(i => fahre(i, opt)); return { gras: e.reduce((a, r) => a + r.gras, 0) / e.length, weit: Math.max(...e.map(r => r.weit)), weg: Math.min(...e.map(r => r.weg)) }; }, zeig = (t, r) => console.log(t.padEnd(44), r.gras.toFixed(1), '% im Gras, höchstens', r.weit.toFixed(1), 'm');
{ const r = schnitt(); zeig('Driften mit Tastatur, ohne Assistent', r); assert(r.gras < 1); }
// Ohne Hindernisse und über fünf Reaktionszeitpunkte gemittelt: Eine einzelne Fahrt schwankt um mehr als einen halben Prozentpunkt, je nachdem, welches Fass sie trifft.
// Das Fahrgefühl von 1.10 ergibt so 4,8 %
{ const L = [0, 1, 3, 5, 7].map(takt => schnitt({ imDrift: 0, takt, frei: true })), r = { gras: L.reduce((a, q) => a + q.gras, 0) / L.length, weit: Math.max(...L.map(q => q.weit)) }; zeig('Im Drift Lenkung loslassen, ohne Assistent', r); assert(r.gras < 5.3); }
{ const r = schnitt({ imDrift: 1, hilfe: HILFE }); zeig('Im Drift voll einlenken, mit Assistent', r); assert(r.gras < .5); }
{ const r = schnitt({ lenken: false, hilfe: HILFE }); zeig('Gar nicht lenken, mit Assistent', r); assert(r.gras < 2 && r.weit < 1.5 && r.weg > 1000); assert(schnitt({ lenken: false, sek: 20 }).gras > 20, 'ohne Assistent lenkt niemand mit'); }
// Einrasten: erst der Hüpfer, dann steht die Richtung fest, und gegenlenken macht den Bogen weiter, ohne umzudrehen
{ const [R, k] = neu(1); for (let i = 0; i < 200; i++) R.step({ 0: R.think(k).map((v, i) => i ? GAS : v) }); R.step({ 0: [100, GAS | DRIFT] }); assert(k.air && !k.dd, 'Hüpfer'); let n = 0; while (k.air) { R.step({ 0: [100, GAS | DRIFT] }); assert(n++ < 30); } for (let i = 0; i < 3; i++) R.step({ 0: [100, GAS | DRIFT] }); assert.equal(k.dd, 1); const dreh = st => { k.st = st; return R.drift(k); }; assert(dreh(1) > dreh(0) && dreh(0) > dreh(-1) && dreh(0) > 0); for (const w of [.3, .8, 1.3]) { k.st = Math.max(-1, Math.min(1, R.driftLenkung(k, w * k.turn))); if (Math.abs(k.st) < 1) assert(Math.abs(R.drift(k) - w) < 1e-9, 'Umkehrung'); }
  // Drei Stufen, jede gibt beim Loslassen den passenden Schub
  for (let i = 0; i < 3; i++) { k.dd = 1; k.charge = DRIFT_T[i] + .01; k.boost = k.air = 0; k.v = 28; R.stepKart(k, [0, GAS]); assert.equal(k.dd, 0); assert(Math.abs(k.boost - DRIFT_B[i]) < .03, 'Schub Stufe ' + (i + 1)); } k.dd = 1; k.charge = .3; k.boost = 0; R.stepKart(k, [0, GAS]); assert.equal(k.boost, 0); }
// Für gute Fahrer ist der Assistent kein Vorteil: Ein ganzes Feld fährt mit ihm nicht schneller als ohne
{ let mit = 0, ohne = 0, schlimm = 0; for (const track of strecken) { const t = [0, HILFE].map(h => { const R = new Race({ track, level: 1, seed: 5, karts: bots(12, [], () => .5).map(b => ({ ...b, cpu: false })) }); while (!R.over && R.tick < 300 * HZ) { const e = {}; for (const k of R.karts) { const [s, b] = R.think(k); e[k.id] = [s, b | h]; } R.step(e); } assert(R.over); return R.karts.reduce((a, k) => a + k.fin / HZ, 0) / 12; }); ohne += t[0]; mit += t[1]; schlimm = Math.max(schlimm, t[0] / t[1] - 1); } console.log('Zeit mit Assistent', (mit / ohne * 100).toFixed(1), '% der Zeit ohne, größter Gewinn auf einer Strecke', (schlimm * 100).toFixed(1), '%'); assert(mit / ohne > .985 && schlimm < .04); }
const hin = (R, k, s, d) => { const p = sample(R.T, s); R.setOnTrack(k, s, d); k.yaw = Math.atan2(p.tx, p.tz); k.v = 28; k.kx = k.kz = 0; };
// Er greift nur ein, wenn es nötig ist, und in der Arena nie. Vor der Lücke im Hafen führt er zum Kran
{ const [R, k] = neu(1); hin(R, k, 60, 0); R.stepKart(k, [0, GAS | HILFE]); assert.equal(k.lenkt, 0); hin(R, k, 60, sample(R.T, 60).hw - 1); k.yaw -= .3; R.stepKart(k, [0, GAS | HILFE]); assert(k.lenkt > .5); const A = new Race({ track: ARENEN[0], karts: bots(1).map(b => ({ ...b, cpu: false })) }); for (let i = 0; i < 900; i++) { A.step({ 0: [0, GAS | HILFE] }); assert(!A.karts[0].lenkt); }
  const [H, h] = neu(0); hin(H, h, H.T.gap.s0 - 75, 12); let kran = false; for (let i = 0; i < 400; i++) { H.step({ 0: [0, GAS | HILFE] }); if (h.crane) kran = true; assert(!h.dead, 'in die Lücke gefallen'); } assert(kran); assert.equal(TASTEN & HILFE, HILFE); }
console.log('Driften und Lenkassistent OK');
