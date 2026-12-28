// Prüft die Streckenform: Kurvenradius und Abstand zwischen Streckenteilen
import { TRACKS, buildTrack } from '../public/js/track.js';
import { writeFileSync } from 'node:fs';
let bad = 0, svg = '';
TRACKS.forEach((t, i) => {
  if (t.arena) return;   // die Arena prüft arena.mjs
  const T = buildTrack(i); let kmax = 0, ki = 0, near = 1e9;
  for (let a = 0; a < T.N; a++) {
    const lim = 1 / Math.abs(T.k[a] || 1e-9); if (1 / lim > kmax) { kmax = 1 / lim; ki = a; }
    for (let b = a + 40; b < a + T.N - 40; b += 2) { const j = b % T.N; // Kreuzen darf sich die Strecke nur auf einer Brücke, mit genug Höhe dazwischen
      if ((T.oben?.[a] || T.oben?.[j]) && Math.abs(T.y[a] - T.y[j]) > 6.5) continue; near = Math.min(near, Math.hypot(T.x[a] - T.x[j], T.z[a] - T.z[j]) - T.hw[a] - T.hw[j] - 2 * T.shoulder); }
  }
  const R = 1 / kmax, need = T.hw[ki] + T.shoulder; const ok = R > need + 2 && near > 3; if (!ok) bad++;
  console.log(t.name, 'Länge', T.len.toFixed(0), 'min. Radius', R.toFixed(1), 'bei', (ki * T.step).toFixed(0), `(x ${T.x[ki].toFixed(0)} z ${T.z[ki].toFixed(0)})`, 'nötig', need, 'Luft', near.toFixed(1), ok ? 'OK' : 'FEHLER');
});
process.exit(bad ? 1 : 0);
