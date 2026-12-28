// Zeitrennen: Bestenliste, Geist und Rundenzeiten. Der Geist muss dieselbe Fahrt zeigen, die gefahren wurde.
import assert from 'node:assert/strict';
const lager = new Map(); globalThis.localStorage = { getItem: k => lager.get(k) ?? null, setItem: (k, v) => lager.set(k, String(v)) };
const { Race, ITEM, HZ } = await import('../public/js/sim.js'), { TRACKS } = await import('../public/js/track.js'), { Fahrt, zeiten, geist, eintragen, MERKE } = await import('../public/js/geist.js');
function fahren(track, level, kart) {
  const R = new Race({ track, level, solo: true, karts: [{ driver: 3, kart }] }), F = new Fahrt(R), k = R.karts[0]; assert.equal(k.item, ITEM.WURST); assert.equal(k.itemN, 3); let kiste = false;
  while (!k.fin && k.clock < 400 * HZ) { R.step({ 0: R.think(k) }); F.step(k); if (k.roul) kiste = true; } assert(!kiste, 'Kisten im Zeitrennen'); return { R, F, k };
}
for (const [track, level] of [[0, 1], [1, 2], [8, 0]]) {
  const { R, F, k } = fahren(track, level, 0), id = TRACKS[track].id, wer = { name: 'Test', driver: 3, kart: 0 };
  assert.equal(F.runden.length, R.laps); assert(Math.abs(F.runden.at(-1) - R.results()[0].time) < .001, 'Gesamtzeit'); assert.equal(eintragen(id, level, F, wer), 0);
  const G = geist(id, level, R), o = {}, B = new Race({ track, level, solo: true, karts: [{ driver: 3, kart: 0 }] }), q = B.karts[0]; let ab = 0, zeit = 0, n = 0;
  while (!q.fin) { B.step({ 0: B.think(q) }); if (q.clock <= 0 || q.fin || q.dead || q.lift || q.crane) continue; assert(G.at(q.clock, o)); ab += Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z); zeit = Math.max(zeit, Math.abs(G.abstand(q))); n++; }
  assert(ab / n < .06, `Geist weicht im Schnitt ${ab / n} m ab`); assert(zeit < .8, `Abstand ${zeit}`); assert(!G.at(k.clock + 30, o), 'Geist verschwindet im Ziel');
  console.log(TRACKS[track].ort.padEnd(28), 'Geist genau auf', (ab / n * 100).toFixed(1), 'cm,', Math.round(lager.get(`germankart-geist-${id}-${level}`).length / 1024), 'KB');
}
// Die Liste bleibt sortiert und kurz, nur die Bestzeit ersetzt den Geist, und eine geänderte Strecke beginnt neu
{ const { R, F } = fahren(1, 1, 0), alt = F.runden, w = { name: 'A', driver: 1, kart: 2 }, mit = d => ({ race: R, p: F.p, runden: alt.map(s => s + d) }), len = R.T.len;
  assert.deepEqual([5, 3, 9, 1, 4, 20, 0].map(d => eintragen('berlin', 1, mit(d), w)), [0, 0, 2, 0, 2, -1, 0]); const z = zeiten('berlin', 1, len); assert.equal(z.length, MERKE); assert(z.every((e, i) => !i || e.s >= z[i - 1].s));
  const g = lager.get('germankart-geist-berlin-1'); eintragen('berlin', 1, mit(2), w); assert.equal(lager.get('germankart-geist-berlin-1'), g); assert.equal(zeiten('berlin', 1, len + 9).length, 0); lager.set('germankart-zeiten', 'kaputt'); assert.equal(zeiten('berlin', 1, len).length, 0); }
console.log('Bestenliste OK');
