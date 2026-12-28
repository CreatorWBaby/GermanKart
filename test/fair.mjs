// Keine Figur darf durch ihr Aussehen im Vorteil sein: gleiche Höhe, gleicher Platz fürs Gepäck, gleiche Fahrwerte.
import { Race, DRIVERS, KARTS, MAX_KARTS, bots } from '../public/js/sim.js';
import assert from 'node:assert/strict';
for (let kart = 0; kart < KARTS.length; kart++) { const R = new Race({ track: 1, karts: DRIVERS.slice(0, 8).map((_, i) => ({ driver: (i * 5) % DRIVERS.length, kart })) }); for (const f of ['vmax', 'acc', 'turn', 'mass']) assert(R.karts.every(k => k[f] === R.karts[0][f]), f); }
for (const k of KARTS) assert(Math.abs(k.stats.reduce((a, b) => a + b, 0)) <= 2, k.name);
console.log('Alle Fahrer fahren gleich');
// Kein Kart gewinnt allein durch seine Werte: beim Tempo liegen höchstens zwei Prozent zwischen Seifenkiste und schnellstem Kart
{ const R = new Race({ track: 1, karts: KARTS.map((_, i) => ({ driver: i, kart: i })) }), v = R.karts.map(k => k.vmax / R.karts[0].vmax); assert(Math.max(...v) < 1.02 && Math.min(...v) > .98, 'Tempo ' + v); }
// In einem Rennen gibt es jeden Fahrer und jedes Kart nur einmal
assert(DRIVERS.length >= MAX_KARTS && KARTS.length >= MAX_KARTS); for (const [what, list] of [['Fahrer', DRIVERS], ['Karts', KARTS]]) assert.equal(new Set(list.map(e => e.name)).size, list.length, what); assert.equal(new Set(DRIVERS.map(d => d.job)).size, DRIVERS.length); assert.equal(new Set(DRIVERS.map(d => d.color)).size, DRIVERS.length);
for (let n = 0; n < 200; n++) { const mine = [[n % DRIVERS.length, n * 7 % KARTS.length], [(n + 5) % DRIVERS.length, (n * 7 + 3) % KARTS.length]], all = [...mine, ...bots(MAX_KARTS - 2, mine).map(b => [b.driver, b.kart])]; for (const j of [0, 1]) assert.equal(new Set(all.map(e => e[j])).size, MAX_KARTS); }
console.log('Kein Fahrer und kein Kart doppelt');

// Reifen: keiner ist in allem besser, und die Version im Spiel passt zum Paket
import { REIFEN, LACKE } from '../public/js/sim.js'; import { VERSION } from '../public/js/name.js'; import { readFileSync } from 'node:fs';
for (const r of REIFEN) assert(r.stats.reduce((a, b) => a + b, 0) <= 1 && r.stats.every(v => Math.abs(v) <= 1), r.name);
{ const R = new Race({ track: 1, karts: REIFEN.map((_, reifen) => ({ driver: reifen, kart: 0, reifen, lack: 99 })) }); assert.deepEqual(R.karts.map(k => k.reifen), REIFEN.map((_, i) => i)); assert(R.karts.every(k => k.lack === 0)); }
assert(bots(24).every(b => REIFEN[b.reifen]) && LACKE.length === 6);
assert.equal(VERSION, JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version);
