// Keine Figur darf durch ihr Aussehen im Vorteil sein: gleiche Höhe, gleicher Platz fürs Gepäck, gleiche Fahrwerte.
import { Race, DRIVERS, KARTS } from '../public/js/sim.js';
import assert from 'node:assert/strict';
for (let kart = 0; kart < KARTS.length; kart++) { const R = new Race({ track: 1, karts: DRIVERS.slice(0, 8).map((_, i) => ({ driver: (i * 5) % DRIVERS.length, kart })) }); for (const f of ['vmax', 'acc', 'turn', 'mass']) assert(R.karts.every(k => k[f] === R.karts[0][f]), f); }
for (const k of KARTS) assert(Math.abs(k.stats.reduce((a, b) => a + b, 0)) <= 2, k.name);
console.log('Alle Fahrer fahren gleich');
