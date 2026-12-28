// Prüft Länder-Cup, Deutschland-Tour und Grand-World-Cup: Reihenfolge, Abstimmung, Punkte
import assert from 'node:assert/strict';
import { CUPS, TRACKS } from '../public/js/track.js';
import { DRIVERS } from '../public/js/sim.js';
import { Serie, LAENDER, ETAPPEN, tabelle, geht, serienName, stand } from '../public/js/serie.js';
import { Room } from '../public/js/room.js';

const warte = ms => new Promise(r => setTimeout(r, ms));
{ const s = new Serie('cup', 0), t = [s.track]; while (s.weiter() === 'rennen') t.push(s.track); assert.deepEqual(t, CUPS[0].tracks); assert(s.ende); }
{ const s = new Serie('welt'), t = [s.track]; while (s.weiter() === 'rennen') t.push(s.track); assert.deepEqual(t, LAENDER.flatMap(i => CUPS[i].tracks)); assert(t.every(i => !TRACKS[i].soon)); }
for (let n = 0; n < 50; n++) {                                             // Tour: kein Land doppelt, richtige Länge, am Ende Schluss
  const s = new Serie('tour', LAENDER[n % LAENDER.length]); let rennen = 1, w;
  while ((w = s.weiter()) !== 'ende') { if (w === 'wahl') { const l = s.auszaehlen([]); assert(!s.waehle(s.laender[0])); assert(s.waehle(l)); } rennen++; assert(rennen < 99); }
  assert.equal(s.laender.length, ETAPPEN); assert.equal(new Set(s.laender).size, ETAPPEN); assert.equal(rennen, s.laender.reduce((a, l) => a + CUPS[l].tracks.length, 0));
}
{ const s = new Serie('tour', LAENDER[0]), [a, b] = s.offen; assert.equal(s.auszaehlen([a, b, b]), b); assert.equal(s.auszaehlen([99, a]), a); const los = new Set(Array.from({ length: 60 }, () => s.auszaehlen([a, b]))); assert.deepEqual(los, new Set([a, b])); }
{ const s = new Serie('cup', 0), r = [{ id: 0, points: 30 }, { id: 1, points: 24 }], key = x => 'k' + x.id; s.werte(r, key); const e = s.werte([...r].reverse().map((x, i) => ({ ...x, points: [30, 10][i] })), key); assert.deepEqual(tabelle(e).map(x => [x.id, x.total]), [[1, 54], [0, 40]]); }
for (const i of LAENDER) assert.equal(geht('cup', i), CUPS[i].tracks.length > 1, 'Cup nur mit mehreren Strecken: ' + CUPS[i].name);
assert(geht('cup', 1) && geht('tour', 1) && !geht('tour', 99) && !geht('quatsch', 0)); assert.match(stand(new Serie('tour', 0).info()), /Etappe 1 von/); assert.equal(serienName(new Serie('cup', 0).info()), 'Hamburg-Cup');
console.log(`Serien OK, Tour mit ${ETAPPEN} Etappen`);

// Abstimmung im Raum: Der Server zählt, jede Person hat eine Stimme, Unsinn bleibt ohne Wirkung
const post = {}, R = new Room('TEST', { tracks: TRACKS.length, drivers: DRIVERS.length, onEmpty() {} }), rein = n => R.add(m => (post[n] ??= []).push(m), n, 0, 0), a = rein('A'), b = rein('B'), c = rein('C'), letzte = (n, t) => post[n].findLast(m => m.t === t);
const rennen = () => { R.go(); for (const k of R.race.karts) k.fin = 1000 + k.id; R.race.ranks(); R.finish(); };
R.handle(a, { t: 'set', track: 0, level: 1, cpus: 1, art: 'tour', land: 0 }); assert.equal(R.art, 'tour'); R.handle(a, { t: 'start' }); assert.equal(letzte('B', 'load').serie.etappe, 1);
for (let i = 0; i < 3; i++) { rennen(); if (i < 2) { assert.equal(letzte('A', 'result').serie.block, false); R.handle(a, { t: 'start' }); } }
const erg = letzte('C', 'result'); assert(erg.serie.block && !erg.serie.ende); assert.equal(erg.res[0].total, 3 * erg.res[0].points);
R.handle(b, { t: 'start' }); assert.equal(R.state, 'result'); R.handle(a, { t: 'start' }); assert.equal(R.state, 'wahl'); assert.deepEqual(letzte('C', 'wahl').offen, LAENDER.slice(1));
R.handle(a, { t: 'stimme', land: 0 }); R.handle(a, { t: 'stimme', land: '1' }); assert.equal(R.stimmen.size, 0);
R.handle(a, { t: 'stimme', land: LAENDER[1] }); R.handle(a, { t: 'stimme', land: LAENDER[2] }); R.handle(b, { t: 'stimme', land: LAENDER[2] }); assert.equal(R.stimmen.size, 2); assert.equal(R.state, 'wahl');
const spaet = rein('D'); assert.equal(letzte('D', 'wahl').stimmen.length, 2); R.remove(spaet); assert(!R.gewaehlt);
R.handle(c, { t: 'stimme', land: LAENDER[1] }); assert.equal(letzte('A', 'wahl').land, LAENDER[2]); R.handle(c, { t: 'stimme', land: LAENDER[3] }); assert.equal(R.stimmen.get(c), LAENDER[1]);
await warte(2700); assert.equal(R.state, 'load'); const L = letzte('B', 'load'); assert.equal(L.track, CUPS[LAENDER[2]].tracks[0]); assert.equal(L.serie.etappe, 2); assert.deepEqual(L.karts.slice(3), post.B.find(m => m.t === 'load').karts.slice(3), 'Gegner bleiben die ganze Tour');
for (const n of CUPS[LAENDER[2]].tracks) { rennen(); R.handle(a, { t: 'start' }); }   // alle Rennen des Landes, dann die nächste Wahl
assert.equal(R.state, 'wahl'); R.remove(b); R.remove(c); R.handle(a, { t: 'stimme', land: LAENDER[1] }); await warte(2700); assert.equal(R.state, 'load');
R.handle(a, { t: 'back' }); assert.equal(R.state, 'lobby'); assert.equal(R.serie, null);
console.log('Abstimmung OK'); process.exit(0);
