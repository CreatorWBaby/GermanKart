// Fährt ganze Rennen nur mit CPU-Fahrern und prüft, dass alle ankommen
import { Race, HZ, KARTS } from '../public/js/sim.js';
import { TRACKS } from '../public/js/track.js';
let bad = 0;
for (let tr = 0; tr < TRACKS.length; tr++) if (!TRACKS[tr].arena) for (const level of [0, 1, 2]) {
  const R = new Race({ track: tr, level, seed: 7 + tr, karts: Array.from({ length: 17 }, (_, i) => ({ name: 'K' + i, driver: i % 12, kart: i % KARTS.length, cpu: true })) });
  const c = { spin: 0, squash: 0, dead: 0, crane: 0, drift: 0, box: 0, items: new Set() }, was = R.karts.map(() => ({})); let end = 0;
  while (!R.over && R.tick < 260 * HZ) {
    R.step({});
    R.karts.forEach((k, i) => { for (const f of ['spin', 'squash', 'dead', 'crane']) { if (k[f] && !was[i][f]) c[f]++; was[i][f] = k[f]; } if (k.dd) c.drift++; if (k.item) c.items.add(k.item); if (!Number.isFinite(k.x + k.y + k.z + k.v + k.prog)) throw Error('NaN bei ' + k.name); });
  }
  const t = R.order.map(k => k.fin / HZ); if (!R.over) bad++;
  console.log(TRACKS[tr].name.padEnd(18), 'Stufe', level, R.over ? 'OK' : 'NICHT FERTIG', 'Zeiten', t[0].toFixed(1), '-', t.at(-1).toFixed(1), JSON.stringify({ ...c, drift: (c.drift / HZ / 17).toFixed(0) + 's', items: [...c.items].sort().join('') }));
}
process.exit(bad ? 1 : 0);
