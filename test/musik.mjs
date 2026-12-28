// Prüft die Lieder: Taktlängen, Tonumfang und ob betonte Töne zum Akkord passen
import { SONGS, BARS, bar } from '../public/js/music.js'; import { TRACKS } from '../public/js/track.js';
let bad = 0; const no = m => { bad++; console.log('FEHLER', m); };
for (const T of TRACKS) if (!SONGS[T.id]) no(`${T.id}: kein Lied`);
for (const [id, s] of Object.entries(SONGS)) {
  if (s.A.length !== 8 || s.B.length !== 8 || s.a.length !== 8 || s.b.length !== 8) no(`${id}: nicht 8 Takte`);
  let strong = 0, fit = 0, count = 0;
  for (let n = 0; n < BARS; n++) {
    const b = bar(s, n); if (b.line.length !== s.steps) no(`${id} Takt ${n + 1}: ${b.line.length} Schritte`);
    b.line.forEach((x, i) => { if (x === '.' || x === '-') return; const v = +x; count++; if (!Number.isInteger(v) || s.key + v < 55 || s.key + v > 92) no(`${id} Takt ${n + 1}: Ton ${x}`); if (i % (s.steps / 2) === 0) { strong++; if (b.tri.includes(((v - b.root) % 12 + 12) % 12)) fit++; else if (n < 8 || n >= 16) console.log(`  ${id} ${b.B ? 'B' : 'A'}${b.i + 1} Schritt ${i}: ${x} neben dem Akkord`); } });
  }
  console.log(`${id}: ${count} Töne, ${Math.round(fit / strong * 100)} % der betonten Töne im Akkord`); if (fit / strong < .8) no(`${id}: zu viele schräge Töne`);
}
if (bad) process.exit(1); console.log('Musik in Ordnung');
