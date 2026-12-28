// Zeichnet Streckenpläne und hilft beim Schließen der Runde: node werkzeug/strecke.mjs <Kennung ...> [--bild datei.html]
// Für Strecken aus Geraden und Kurven nennt es die Längen, mit denen die Runde ohne Rest aufgeht. Beide Geraden sind im Plan frei: true
import { writeFileSync } from 'node:fs';
import { TRACKS, buildTrack, linie, place } from '../public/js/track.js';

const args = process.argv.slice(2), b = args.indexOf('--bild'), datei = b < 0 ? null : args.splice(b, 2)[1];
let svg = '', ox = 0;
for (const id of args) {
  const i = TRACKS.findIndex(t => t.id === id), def = TRACKS[i];
  if (def.weg) {
    const frei = def.weg.map((e, j) => e.frei ? j : -1).filter(j => j >= 0), W = def.weg.map(e => ({ ...e })); let r = linie(W);
    if (frei.length === 2) for (let n = 0; n < 6 && Math.hypot(...r.rest) > .4; n++) {
      const [p, q] = frei, D = [p, q].map(j => { const V = W.map((e, m) => m === j ? { ...e, l: e.l + 10 } : e), t = linie(V).rest; return [(t[0] - r.rest[0]) / 10, (t[1] - r.rest[1]) / 10]; }), det = D[0][0] * D[1][1] - D[1][0] * D[0][1];
      W[p].l -= (r.rest[0] * D[1][1] - D[1][0] * r.rest[1]) / det; W[q].l -= (D[0][0] * r.rest[1] - r.rest[0] * D[0][1]) / det; if (!(W[p].l > 8 && W[q].l > 8)) { console.log(id, 'geht so nicht auf, nötig wären', W[p].l.toFixed(1), 'und', W[q].l.toFixed(1)); W[p].l = def.weg[p].l; W[q].l = def.weg[q].l; r = linie(W); break; } r = linie(W);
    }
    console.log(id, 'Drehung', (r.dreh * 180 / Math.PI).toFixed(1), 'Rest', linie(def.weg).rest.map(v => v.toFixed(1)).join(' '), 'besser:', frei.map(j => `Abschnitt ${j}: ${W[j].l.toFixed(1)}`).join(', ')); def.weg = W;
  }
  const T = buildTrack(i);
  // Kreuzungen: wo sich die Mittellinie selbst schneidet, mit "at" und Höhe beider Fahrbahnen
  if (def.weg) {
    const at = s => { let u = 0; for (let j = 0; j < def.weg.length; j++) { const l = T.len * def.weg[j].l / def.weg.reduce((a, e) => a + e.l, 0); if (s < u + l) return j + (s - u) / l; u += l; } return 0; };
    let letzte = -99; for (let a = 0; a < T.N; a++) for (let c = a + 40; c < T.N - (a < 40 ? 40 : 0); c++) if (Math.hypot(T.x[a] - T.x[c], T.z[a] - T.z[c]) < 1.1 && a - letzte > 8) { letzte = a; console.log(id, 'Kreuzung at', at(a * T.step).toFixed(2), 'Höhe', T.y[a].toFixed(1), 'und at', at(c * T.step).toFixed(2), 'Höhe', T.y[c].toFixed(1)); }
  }
  const x0 = Math.min(...T.x) - 40, z0 = Math.min(...T.z) - 40, reihe = [...Array(T.N).keys()].sort((a, c) => T.y[a] - T.y[c]);
  svg += `<g transform="translate(${ox - x0},${-z0})">`;
  for (const a of reihe) { const c = (a + 1) % T.N, h = Math.round(T.y[a] * 6), f = T.oben?.[a] ? '#c33' : T.tunnels.some(q => (a * T.step - q.s + T.len) % T.len < q.len) ? '#335' : T.eis.some(q => (a * T.step - q.s + T.len) % T.len < q.len) ? '#4bd' : T.waters.some(q => (a * T.step - q.s + T.len) % T.len < q.len) ? '#28f' : `rgb(${90 + h * .8},${100 - h * .1},${110 - h * .4})`; for (const [w, k] of [[2 * T.hw[a] + 2 * T.shoulder, '#7a6'], [2 * T.hw[a], f]]) svg += `<line x1="${T.x[a]}" y1="${T.z[a]}" x2="${T.x[c]}" y2="${T.z[c]}" stroke="${k}" stroke-width="${w}"/>`; }
  let u = 0; if (def.weg) def.weg.forEach((e, j) => { const p = place(T, u + e.l / 2, 0); svg += `<text x="${p.x}" y="${p.z + 4}" font-size="11" fill="#fff" text-anchor="middle">${j}</text>`; u += e.l; }); else def.pts.forEach((p, j) => { svg += `<text x="${p[0]}" y="${p[1] + 4}" font-size="11" fill="#fff" text-anchor="middle">${j}</text>`; });
  for (const [n, L] of [['S', T.ramps], ['Z', T.trains], ['F', T.rollers]]) for (const o of L) { const p = place(T, o.s, 0); svg += `<text x="${p.x}" y="${p.z}" font-size="16" fill="#ff0">${n}</text>`; }
  for (const o of T.abk || []) { const p = place(T, o.s0, o.d0), q = place(T, o.s1, o.d1); svg += `<line x1="${p.x}" y1="${p.z}" x2="${q.x}" y2="${q.z}" stroke="#ff0" stroke-width="3" stroke-dasharray="6 5"/>`; }
  svg += `<text x="${x0 + 10}" y="${z0 + 22}" font-size="18">${id}: ${Math.round(T.len)} m, höchster Punkt ${Math.max(...T.y).toFixed(0)} m</text></g>`; ox += Math.max(...T.x) - x0 + 50;
}
if (datei) { writeFileSync(datei, `<body style="margin:0;background:#cfe8c0"><svg width="${Math.ceil(ox)}" height="640">${svg}</svg>`); console.log('Breite', Math.ceil(ox)); }
