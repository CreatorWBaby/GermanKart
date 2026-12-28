// Prüft die Achievements: Liste, Zählen, Speichern und die Datei für den Launcher
import assert from 'node:assert/strict'; import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
import { Erfolge, Fahrtenbuch, ERFOLGE } from '../public/js/erfolge.js';
import { Race, ITEM, bots, HZ } from '../public/js/sim.js';
import { Serie, tabelle } from '../public/js/serie.js';
const datei = createRequire(import.meta.url)('../desktop/achievements.cjs');

const speicher = (d = {}) => ({ getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, d });
assert.equal(new Set(ERFOLGE.map(e => e.id)).size, ERFOLGE.length); assert(ERFOLGE.length <= 200); for (const e of ERFOLGE) assert(/^[a-z0-9-]+$/.test(e.id) && e.name && e.text && e.zeichen && e.ziel >= 1 && ['gold', 'silber', 'bronze'].includes(e.stufe), e.id);

// Ganze Rennen mit einem Fahrer, den die CPU lenkt: Der Zähler muss zu dem passen, was im Rennen passiert ist
const S = speicher(), geholt = [], E = new Erfolge(S, { neu: e => geholt.push(e.id) }); let kaefer = 0, kisten = 0;
const rennen = (track, level, wer = [0, 0]) => { const R = new Race({ track, level, seed: 7 + track, karts: [...bots(16, [wer]), { name: 'Ich', driver: wer[0], kart: wer[1] }] }), B = new Fahrtenbuch(E, R, 16); while (!R.over && R.tick < 400 * HZ) { const k = R.karts[16], v = [k.lift, k.roul]; R.step({ 16: R.think(k) }); if (!k.fin && k.lift && !v[0]) kaefer++; if (!k.fin && k.roul && !v[1]) kisten++; B.step(); } return [R, B]; };
{ const [R, B] = rennen(0, 1, [3, 5]); B.ende(R.results()); assert.equal(E.ist('strecken'), 1); assert.equal(E.ist('berufe'), 1); assert.equal(E.ist('karts'), 1); assert(Math.abs(E.zahl['km-100'] - 3 * R.T.len / 1000) < .6, 'Kilometer ' + E.zahl['km-100']); assert.equal(E.zahl.kisten, kisten); assert.equal(E.zahl.kaefer || 0, kaefer); assert(kisten > 2); assert(!E.frei.freunde); }
{ const [R, B] = rennen(1, 1, [3, 6]); B.ende(R.results()); assert.equal(E.ist('strecken'), 2); assert.equal(E.ist('berufe'), 1); assert.equal(E.ist('karts'), 2); }
// Treffer: Zwerg auf den Vordermann, Schirm gegen einen Wurf
{ const R = new Race({ track: 1, karts: [{ name: 'Ich', driver: 0, kart: 0 }, { name: 'A', driver: 1, kart: 1, cpu: true }, { name: 'B', driver: 2, kart: 2 }], seed: 3 }), B = new Fahrtenbuch(E, R, 0), lauf = n => { for (let i = 0; i < n; i++) { R.step({ 0: R.think(R.karts[0]) }); B.step(); } }; lauf(700); const k = R.karts[0], o = R.karts[1]; Object.assign(o, { cpu: false }); o.v = 0; o.inv = 0; k.item = ITEM.ZWERG; k.itemN = 1; k.prev = 0; const vor = E.zahl.zwerg || 0; o.prog = k.prog + 40; o.s = (k.s + 40) % R.T.len; R.setOnTrack(o, k.s + 40, 0); k.item = ITEM.ZWERG; R.use(k, 0); lauf(200); assert.equal(E.zahl.zwerg, vor + 1, 'Zwerg zählt'); const w = E.zahl.schirm || 0; k.shield = 5; k.inv = 0; B.step(); R.hit(k); B.step(); assert.equal(E.zahl.schirm, w + 1); k.shield = .02; B.step(); k.shield = 0; B.step(); assert.equal(E.zahl.schirm, w + 1, 'abgelaufener Schirm zählt nicht'); }
// Siege, Pokale und Tour
{ const R = new Race({ track: 0, level: 2, karts: [...bots(8, [[0, 0]]), { name: 'Ich', driver: 0, kart: 0 }] }), B = () => new Fahrtenbuch(E, R, 8); for (const k of R.karts) k.fin = k.id === 8 ? 9000 : 9003 + k.id; R.ranks(); const s = new Serie('tour', 0); let res = s.werte(R.results(), r => r.id); B().ende(res, s.info(), tabelle(res)); for (const id of ['sieg-1', 'sieg-150', 'sauber', 'foto']) assert(E.frei[id], id); assert(!E.frei['tour-gold'] && !E.frei.aufholjagd);
  B().ende(res, { ...s.info(), ende: true }, tabelle(res)); assert(E.frei['tour-gold']); B().ende(res, { art: 'cup', land: 0, ende: true }, tabelle(res)); assert(E.frei['pokal-hamburg']); B().ende(res, { art: 'welt', land: -1, ende: true }, [...res].reverse()); assert(!E.frei['welt-podest']); B().ende(res, { art: 'welt', land: -1, ende: true }, [res[1], res[0]]); assert(E.frei['welt-podest'] && !E.frei['welt-gold']);
  const klein = new Race({ track: 0, karts: [{ name: 'Ich', driver: 0, kart: 0 }] }); klein.karts[0].fin = 5; const n = E.zahl['sieg-25']; new Fahrtenbuch(E, klein, 0).ende(klein.results()); assert.equal(E.zahl['sieg-25'], n, 'Sieg ohne Gegner zählt nicht'); }
assert.equal(new Set(geholt).size, geholt.length, 'jedes nur einmal gemeldet');
for (const e of ERFOLGE) if (e.id !== 'alles') { if (['strecken', 'berufe', 'karts'].includes(e.id)) for (let i = 0; i < e.ziel; i++) E.dazu(e.id, 'x' + i); else E.plus(e.id, e.ziel); } assert(E.frei.alles, 'Legende kommt zuletzt'); E.sichern();
assert.deepEqual(new Erfolge(S).liste(), E.liste()); new Erfolge(speicher({ 'germankart-achievements': '{"zahl":{"start":"x"},"menge":3,"frei":[]}' })); new Erfolge(speicher({ 'germankart-achievements': 'kaputt' }));
console.log(ERFOLGE.length, 'Achievements OK');

// Datei für den Launcher
const ordner = path.join(mkdtempSync(path.join(tmpdir(), 'gk-')), 'W-BABY', 'Achievements'); assert.equal(await datei.lesen(ordner), null); const leer = new Erfolge(speicher());
assert(await datei.schreiben(ordner, leer.liste())); let d = JSON.parse(readFileSync(path.join(ordner, 'germankart.json'), 'utf8')); assert.deepEqual([d.format, d.app, d.achievements.length], [1, 'germankart', ERFOLGE.length]); assert(d.achievements.every(a => a.freigeschaltet === null && a.fortschritt.ist === 0)); assert.deepEqual(readdirSync(ordner), ['germankart.json']);
await Promise.all([datei.schreiben(ordner, leer.liste()), datei.schreiben(ordner, E.liste())]); d = await datei.lesen(ordner); assert(d.achievements.every(a => a.freigeschaltet)); assert.deepEqual(d.achievements.map(a => Object.keys(a).join()), d.achievements.map(() => 'id,name,beschreibung,zeichen,stufe,freigeschaltet,fortschritt,geheim'));
const neu = new Erfolge(speicher()); neu.abgleich(d); assert(ERFOLGE.every(e => neu.frei[e.id]), 'Stand aus der Datei übernommen'); assert.equal(await datei.schreiben(ordner, 'Unsinn'), false); assert.equal(datei.sauber([{ id: '../x' }, { id: 'ok', stufe: 'platin', freigeschaltet: 'gestern' }]).achievements.length, 1); writeFileSync(path.join(ordner, 'germankart.json'), 'kaputt'); assert.equal(await datei.lesen(ordner), null);
console.log('Launcher-Datei OK');
