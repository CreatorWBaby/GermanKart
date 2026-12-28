// Versucht zu schummeln und prüft, dass der Server nichts davon übernimmt.
import { Room } from '../public/js/room.js';
import { TRACKS } from '../public/js/track.js';
import { DRIVERS, HZ, GAS, ITEMS } from '../public/js/sim.js';
import assert from 'node:assert/strict';
let now = 0; const real = performance.now.bind(performance); performance.now = () => now; const si = globalThis.setInterval; globalThis.setInterval = () => 0;   // Zeit von Hand weiterdrehen
function race(cheat) {
  const got = [], R = new Room('TEST', { tracks: TRACKS.length, drivers: DRIVERS.length, onEmpty() {} }), id = R.add(m => got.push(m), 'Schummler', 0, 0); R.add(() => {}, 'Ehrlich', 1, 0);
  R.handle(id, { t: 'set', track: 1, level: 1, cpus: 0, art: 'one', land: 0 }); R.handle(id, { t: 'start' }); R.go(); const k = R.race.karts[0], h = R.players.get(2); let c = -240;
  for (let i = 0; i < 24 * HZ; i++) { now += 1000 / HZ; c++; R.handle(2, { t: 'in', i: [[c, 0, c < 0 ? 0 : GAS]] }); cheat(R, id, c, k); R.loop(); }
  return { k, h: R.race.karts[1], R, got };
}
// Der ehrliche Vergleich fährt ordentlich um die Kurven, dieselbe Lenkung nutzen auch die Schummelversuche.
const E = (c, k, R) => { const [s, b] = R.race.think(k); return [c, s, c < 0 ? 0 : b & 7]; };
const fair = race((R, id, c, k) => R.handle(id, { t: 'in', i: [E(c, k, R)] }));
const tricks = {
  'eigene Position senden': (R, id, c, k) => R.handle(id, { t: 'in', i: [E(c, k, R)], x: 500, prog: 99999, v: 900, k: [{ prog: 1e6 }] }),
  'Eingaben mehrfach senden': (R, id, c, k) => { for (let q = 0; q < 10; q++) R.handle(id, { t: 'in', i: [E(c, k, R)] }); },
  'Uhr vorstellen': (R, id, c, k) => R.handle(id, { t: 'in', i: Array.from({ length: 12 }, (_, q) => [c * 2 + 400 + q, E(c, k, R)[1], GAS]) }),
  'zu viel lenken und verbotene Tasten': (R, id, c, k) => R.handle(id, { t: 'in', i: [[c, E(c, k, R)[1] * 1e6, E(c, k, R)[2] | 0xffe0]] }),
  'Müll senden': (R, id, c, k) => { for (const i of [null, 'x', [[NaN, 0, 1]], [[c, 'a', 1]], [[c, Infinity, 1]], [{}], Array(500).fill([c, 0, 1])]) R.handle(id, { t: 'in', i }); R.handle(id, { t: 'in', i: [E(c, k, R)] }); R.handle(id, { t: 'item', item: 7 }); },
};
for (const [n, f] of Object.entries(tricks)) { const r = race(f); assert(r.k.clock <= r.R.race.tick + 6, n + ': Uhr läuft vor'); assert(Number.isFinite(r.k.prog), n); assert(r.k.prog <= fair.k.prog + 12, `${n}: ${r.k.prog} statt höchstens ${fair.k.prog}`); assert.equal(r.k.item >= 0 && r.k.item < ITEMS.length, true); console.log('abgewehrt:', n.padEnd(38), r.k.prog.toFixed(1), 'm, ehrlich', fair.k.prog.toFixed(1), 'm'); }
// Nur der Gastgeber stellt den Raum ein, und unsinnige Werte bleiben ohne Wirkung
const R = new Room('TEST', { tracks: 4, drivers: DRIVERS.length, onEmpty() {} }), a = R.add(() => {}, 'A', 999, -5), b = R.add(() => {}, '<b>\u202eBöse</b>', 'x', 2.5); R.handle(b, { t: 'set', track: 3 }); assert.equal(R.track, 0); R.handle(b, { t: 'start' }); assert.equal(R.state, 'lobby'); R.handle(a, { t: 'set', track: 99, level: -1, art: 'cup', land: 3 }); assert.deepEqual([R.track, R.level, R.art, R.land], [0, 1, 'one', 0]); R.handle(a, { t: 'set', track: 0, level: 1, art: 'tour', land: -1 }); R.handle(a, { t: 'stimme', land: 1 }); assert.deepEqual([R.art, R.state], ['one', 'lobby']); assert(!/[<>\u202e]/.test(R.players.get(b).name)); assert.equal(R.players.get(a).driver, 0);
console.log('Raumrechte OK');
// Fahrer und Karts gibt es im Raum nur einmal. Wer zu spät kommt, bekommt Ersatz, und Bots nehmen den Rest
{
  const got = {}, R = new Room('TEST', { tracks: TRACKS.length, drivers: DRIVERS.length, onEmpty() {} }), join = (n, d, k) => R.add(m => (got[n] = m.t === 'lobby' || m.t === 'load' ? { ...got[n], [m.t]: m } : got[n]), n, d, k), who = id => { const p = R.players.get(id); return [p.driver, p.kart]; };
  const x = join('X', 3, 4), y = join('Y', 3, 4); assert.deepEqual(who(x), [3, 4]); assert.deepEqual(who(y), [4, 5]);
  R.handle(y, { t: 'me', name: 'Y', driver: 3, kart: 9, w: 7 }); assert.deepEqual(who(y), [4, 9]); assert.equal(got.X.lobby.players[1].w, 7);
  R.handle(x, { t: 'me', name: 'X', driver: 10, kart: 4, w: 1 }); R.handle(y, { t: 'me', name: 'Y', driver: 3, kart: 9, w: 8 }); assert.deepEqual(who(y), [3, 9]);
  R.handle(x, { t: 'set', track: 1, level: 1, cpus: 1, art: 'cup', land: 0 });
  for (let i = 0; i < 3; i++) { R.handle(x, { t: 'start' }); const K = got.X.load.karts; assert.equal(K.length, DRIVERS.length); for (const f of ['driver', 'kart']) assert.equal(new Set(K.map(k => k[f])).size, K.length, f); if (i) assert(K.filter(k => k.cpu && was.some(o => o.driver === k.driver && o.kart === k.kart)).length >= 19, 'Bots wechseln im Cup'); var was = K; R.state = 'result'; if (!i) { R.handle(y, { t: 'me', name: 'Y', driver: K.find(k => k.cpu).driver, kart: 9, w: 9 }); } }
  clearTimeout(R.wait);
}
console.log('Jeder Fahrer und jedes Kart nur einmal OK'); process.exit(0);
