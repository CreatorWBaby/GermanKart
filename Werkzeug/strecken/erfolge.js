// Achievements: Liste, Zählwerk und Fahrtenbuch. Das Fahrtenbuch schaut nur zu, es ändert nie etwas am Rennen.
// Das Windows-Programm schreibt den Stand in eine Datei, die der W-BABY-Launcher anzeigt (desktop/achievements.cjs).
import { CUPS, cupReady, zone, mod } from './track.js';
import { DRIVERS, KARTS, DT, DRIFT_T, DRIFT_B, JAGD } from './sim.js';
import { LAENDER, teamWertung } from './serie.js';

const GOLD = 'gold', SILBER = 'silber', BRONZE = 'bronze', GEHEIM = true, FELD = 8;        // FELD: so viele Karts braucht ein Rennen, damit ein Sieg zählt
const POKALE = { Hamburg: ['pokal-hamburg', 'Hafenmeister', '⚓'], Berlin: ['pokal-berlin', 'Hauptstadtheld', '🐻'], Bayern: ['pokal-bayern', 'Gipfelstürmer', '🏔️'], 'Nordrhein-Westfalen': ['pokal-nrw', 'Ruhrpott-Legende', '⛏️'] };
const strecken = LAENDER.flatMap(i => CUPS[i].tracks);

// Kennung, Name, Beschreibung, Zeichen, Stufe, Ziel. Kennungen nie ändern, sonst verlieren Spieler ihren Stand
export const ERFOLGE = [
  ['tour-gold', 'Deutschlandmeister', 'Gewinne eine Deutschland-Tour', '🏆', GOLD], ['tour-silber', 'Vizemeister', 'Werde Zweiter einer Deutschland-Tour', '🥈', SILBER], ['tour-bronze', 'Auf dem Treppchen', 'Werde Dritter einer Deutschland-Tour', '🥉', BRONZE],
  ['welt-gold', 'Grand-World-Champion', 'Gewinne den Grand-World-Cup', '🌍', GOLD], ['welt-podest', 'Weltklasse', 'Komm im Grand-World-Cup unter die ersten drei', '🎖️', SILBER],
  ...CUPS.map((c, i) => cupReady(i) && POKALE[c.name] ? [POKALE[c.name][0], POKALE[c.name][1], `Gewinne den ${c.name}-Cup`, POKALE[c.name][2], GOLD] : null).filter(Boolean),
  ['sieg-1', 'Erster Sieg', 'Gewinne ein Rennen gegen mindestens sieben Gegner', '🏁', BRONZE], ['sieg-25', 'Seriensieger', 'Gewinne 25 Rennen', '👑', GOLD, 25], ['sieg-150', 'Vollgas', 'Gewinne ein Rennen in 150cc', '🔥', SILBER],
  ['sauber', 'Weiße Weste', 'Gewinne, ohne einmal getroffen zu werden', '🤍', SILBER], ['aufholjagd', 'Von hinten aufgerollt', 'Beginne die letzte Runde auf Platz 8 oder schlechter und gewinne', '🚀', GOLD], ['foto', 'Fotofinish', 'Gewinne mit weniger als einer Zehntelsekunde Vorsprung', '📸', SILBER, 1, GEHEIM],
  ['ko-sieg', 'Der Letzte räumt auf', 'Bleib im K.-o.-Rennen als Einziger übrig', '🧹', SILBER], ['ko-knapp', 'Um Borstenbreite', 'Verlasse im K.-o.-Rennen 10-mal den letzten Platz, kurz bevor die Kehrmaschine kommt', '😅', BRONZE, 10],
  ['team-sieg', 'Zusammenhalt', 'Gewinne 5 Team-Rennen mit deinem Team', '🤜', BRONZE, 5], ['team-held', 'Zugpferd', 'Gewinne ein Team-Rennen und werde selbst Erster', '🐎', SILBER],
  ['arena-sieg', 'Herzkönig', 'Gewinne einen Arena-Kampf', '💘', SILBER], ['arena-20', 'Lebkuchenbäckerei', 'Habe im Arena-Kampf 20 Herzen auf einmal', '🍪', BRONZE], ['arena-gold', 'Goldenes Händchen', 'Hol dir 10 goldene Herzen', '💛', SILBER, 10], ['arena-klau', 'Herzensbrecher', 'Klau im Arena-Kampf 25 Herzen mit Schub oder Abschleppseil', '💔', SILBER, 25],
  ['strecken', 'Deutschlandreise', 'Fahre auf jeder Strecke ein Rennen zu Ende', '🗺️', SILBER, strecken.length], ['berufe', 'Alleskönner', 'Fahre mit jedem Beruf ein Rennen zu Ende', '🧰', SILBER, DRIVERS.length], ['karts', 'Fuhrpark', 'Fahre mit jedem Kart ein Rennen zu Ende', '🛁', SILBER, KARTS.length],
  ['km-100', 'Pendler', 'Fahre 100 Kilometer', '🛣️', BRONZE, 100], ['km-1000', 'Fernfahrer', 'Fahre 1000 Kilometer', '🚚', GOLD, 1000],
  ['start', 'Kavalierstart', 'Schaffe 10 Startschübe', '🚦', BRONZE, 10], ['drift', 'Driftkönig', 'Löse 100 pinke Driftschübe aus', '💗', SILBER, 100], ['kisten', 'Kistenknacker', 'Fahre 250 Kisten ein', '🎁', BRONZE, 250],
  ['brezel', 'Brezelkönig', 'Triff 25 Gegner mit der Wurfbrezel', '🥨', SILBER, 25], ['zwerg', 'Zwergenaufstand', 'Triff 15 Gegner mit dem Gartenzwerg', '🧙', BRONZE, 15], ['schild', 'Bitte wenden', 'Schicke 15 Gegner in die Umleitung', '🚧', BRONZE, 15],
  ['schirm', 'Gut beschirmt', 'Wehre 15 Angriffe mit dem Regenschirm ab', '☂️', BRONZE, 15], ['tauchen', 'Elbtaucher', 'Fahre 20-mal unter Wasser', '🤿', BRONZE, 20],
  ['bestzeit', 'Gegen die Uhr', 'Beende ein Zeitrennen', '⏱️', BRONZE], ['geist', 'Geisterjäger', 'Schlage 10-mal deine eigene Bestzeit', '👻', SILBER, 10],
  ['freunde', 'Gute Nachbarschaft', 'Beende ein Online-Rennen mit einem Freund', '🤝', BRONZE], ['volles-haus', 'Volles Haus', 'Gewinne online gegen mindestens drei Freunde', '🎉', GOLD],
  ['kaefer', 'Käfertaxi', 'Lass dich 20-mal vom Marienkäfer zurückbringen', '🐞', BRONZE, 20, GEHEIM], ['knall', 'Kuckuck!', 'Lass 5 Kuckucksuhren auf deinem Kart hochgehen', '🕰️', BRONZE, 5, GEHEIM],
  ['alles', 'Legende der Landstraße', 'Hol dir alle anderen Achievements', '🌟', GOLD],
].map(([id, name, text, zeichen, stufe, ziel = 1, geheim = false]) => ({ id, name, text, zeichen, stufe, ziel, geheim }));
ERFOLGE.at(-1).ziel = ERFOLGE.length - 1;

const zahl = v => Number.isFinite(v) && v > 0 ? v : 0;
export class Erfolge {
  // speicher: wie localStorage. neu(e): wird für jedes frisch geholte Achievement gerufen, danach geaendert()
  constructor(speicher, { neu = () => {}, geaendert = () => {} } = {}) {
    Object.assign(this, { speicher, neu, geaendert, zahl: {}, menge: {}, frei: {} });
    try { const d = JSON.parse(speicher.getItem('germankart-achievements') || '{}'); for (const e of ERFOLGE) { this.zahl[e.id] = zahl(d.zahl?.[e.id]); if (Array.isArray(d.menge?.[e.id])) this.menge[e.id] = [...new Set(d.menge[e.id].filter(x => typeof x === 'string' || Number.isInteger(x)))]; if (typeof d.frei?.[e.id] === 'string') this.frei[e.id] = d.frei[e.id]; } } catch { /* neu anfangen */ }
  }
  ist(id) { const e = ERFOLGE.find(e => e.id === id); return Math.min(e.ziel, this.frei[id] ? e.ziel : this.menge[id]?.length ?? Math.floor(this.zahl[id] || 0)); }
  plus(id, n = 1) { this.zahl[id] = (this.zahl[id] || 0) + n; this.pruefe(id); }
  dazu(id, was) { const m = this.menge[id] ??= []; if (!m.includes(was)) m.push(was); this.pruefe(id); }
  pruefe(id) {
    const e = ERFOLGE.find(e => e.id === id); if (!e || this.frei[id] || this.ist(id) < e.ziel) return;
    this.frei[id] = new Date().toISOString(); this.neu(e); if (id !== 'alles') { this.zahl.alles = ERFOLGE.filter(e => e.id !== 'alles' && this.frei[e.id]).length; this.pruefe('alles'); }
  }
  sichern() { this.speicher.setItem('germankart-achievements', JSON.stringify({ zahl: this.zahl, menge: this.menge, frei: this.frei })); this.geaendert(); }
  // Stand aus der Datei des Windows-Programms übernehmen, falls der Browserspeicher leer ist
  abgleich(datei) {
    for (const a of Array.isArray(datei?.achievements) ? datei.achievements : []) { const e = ERFOLGE.find(e => e.id === a?.id); if (!e) continue; if (typeof a.freigeschaltet === 'string' && !Number.isNaN(Date.parse(a.freigeschaltet))) this.frei[e.id] ??= a.freigeschaltet; if (!this.menge[e.id] && !['strecken', 'berufe', 'karts'].includes(e.id)) this.zahl[e.id] = Math.max(this.zahl[e.id] || 0, zahl(a.fortschritt?.ist)); }
    this.zahl.alles = ERFOLGE.filter(e => e.id !== 'alles' && this.frei[e.id]).length; this.sichern();
  }
  liste() { return ERFOLGE.map(e => ({ id: e.id, name: e.name, beschreibung: e.text, zeichen: e.zeichen, stufe: e.stufe, freigeschaltet: this.frei[e.id] ?? null, fortschritt: { ist: this.ist(e.id), ziel: e.ziel }, geheim: e.geheim })); }
}

// Schreibt ein Rennen mit: Schübe, Kisten, Treffer, Strecke. step() nach jedem Rechenschritt, ende() mit dem Ergebnis
export class Fahrtenbuch {
  constructor(E, race, me, { menschen = 1 } = {}) { Object.assign(this, { E, race, me, menschen, w: null, andere: [], schuesse: new Map(), treffer: 0, km: 0, vorLetzte: 0, runde: 0, nass: false }); }
  step() {
    const { E, race } = this, k = race.karts[this.me], W = this.w, up = (f, m = .2) => k[f] > W[f] + m;
    if (W && k.clock > 0 && !k.fin) {
      if (W.clock <= 0 && k.boost > .9) E.plus('start');
      if (W.dd && !k.dd && W.charge >= DRIFT_T[2] && k.boost > DRIFT_B[2] - .15) E.plus('drift');
      if (k.roul > 0 && !W.roul) E.plus('kisten'); if (k.lift > 0 && !W.lift) E.plus('kaefer');
      if (W.shield > .05 && !k.shield) E.plus('schirm'); if (W.uhr > 0 && !k.uhr && !(k.uhrS > 0) && k.spin > 0) E.plus('knall');
      if (up('spin') || up('squash') || up('wirr')) this.treffer++; this.km += Math.abs(k.v) * DT / 1000;
      if (race.regel === 'ko') { const l = race.letzter === k; if (this.letzt && !l && !k.raus && race.koZeit < 2.5 && race.koNoch === this.noch) E.plus('ko-knapp'); this.letzt = l; this.noch = race.koNoch; }
      if (race.regel === 'arena') { const n = k.herz - W.herz; if (n >= JAGD.wert) E.plus('arena-gold'); if (n > 0 && this.beute(race)) E.plus('arena-klau'); if (k.herz >= 20 && W.herz < 20) E.plus('arena-20'); }
      const r = Math.floor(k.prog / race.T.len); if (r > this.runde) { this.runde = r; if (r === race.laps - 1) this.vorLetzte = k.rank; }
      if (k.clock % 10 === 0 && race.T.waters.length) { const n = !!zone(race.T.waters, race.T, mod(k.s, race.T.len))?.under; if (n && !this.nass) E.plus('tauchen'); this.nass = n; }
    }
    // Eigene Würfe: Ist einer weg und daneben dreht sich gerade jemand, war es ein Treffer
    if (race.shots.length || this.schuesse.size) this.wuerfe();
    race.karts.forEach((o, i) => { const v = this.andere[i] ??= [0, 0, 0]; v[0] = o.spin; v[1] = o.wirr; v[2] = o.herz; });
    const n = this.w ??= {}; for (const f of ['clock', 'dd', 'charge', 'roul', 'lift', 'shield', 'uhr', 'spin', 'squash', 'wirr', 'herz']) n[f] = k[f];
  }
  // Kam das Herz von einem anderen Fahrer? Der hat dann gerade eins weniger und ist kurz unverwundbar
  beute(race) { const k = race.karts[this.me]; return race.karts.some((o, i) => o !== k && this.andere[i]?.[2] === o.herz + 1 && o.inv > .8 && !o.spin && (k.pull > 2.2 || Math.hypot(o.x - k.x, o.z - k.z) < 5)); }
  wuerfe() {
    const { E, race } = this, k = race.karts[this.me], da = new Map(); for (const o of race.shots) if (o.own === this.me && o.type !== 4) da.set(o.id, [o.type, o.x, o.z]);
    for (const [id, [art, x, z]] of this.schuesse) if (!da.has(id) && !k.fin) race.karts.forEach((o, i) => { const v = this.andere[i]; if (i === this.me || !v || Math.hypot(o.x - x, o.z - z) > 4.5) return; if (art === 3 ? o.wirr > v[1] + .2 : o.spin > v[0] + .2) { const id = ['brezel', null, 'zwerg', 'schild'][art]; if (id) E.plus(id); } });
    this.schuesse = da;
  }
  // res: Zieleinlauf, S: Stand der Serie, gesamt: Reihenfolge nach Punkten
  ende(res, S, gesamt) {
    const { E, race } = this, k = race.karts[this.me], i = res.findIndex(r => r.id === this.me), voll = res.length >= FELD; E.plus('km-100', this.km); E.plus('km-1000', this.km); this.km = 0;
    if (race.regel === 'ko') {
      E.dazu('berufe', k.driver); E.dazu('karts', k.kart); if (this.menschen > 1) E.plus('freunde');
      if (i === 0 && res.slice(1).every(r => r.raus)) { if (voll) { E.plus('ko-sieg'); E.plus('sieg-1'); E.plus('sieg-25'); if (race.level === 2) E.plus('sieg-150'); } if (this.menschen > 3) E.plus('volles-haus'); } return E.sichern();
    }
    if (race.regel === 'arena') {
      E.dazu('berufe', k.driver); E.dazu('karts', k.kart); if (this.menschen > 1) E.plus('freunde');
      if (i === 0) { if (voll) { E.plus('arena-sieg'); E.plus('sieg-1'); E.plus('sieg-25'); if (race.level === 2) E.plus('sieg-150'); } if (this.menschen > 3) E.plus('volles-haus'); } return E.sichern();
    }
    if (res[i]?.time == null) return E.sichern();
    if (race.regel === 'team' && voll && teamWertung(res).sieger === res[i].team) { E.plus('team-sieg'); if (i === 0) E.plus('team-held'); }
    E.dazu('strecken', race.T.def.id); E.dazu('berufe', k.driver); E.dazu('karts', k.kart); if (this.menschen > 1) E.plus('freunde');
    if (i === 0 && voll) {
      E.plus('sieg-1'); E.plus('sieg-25'); if (race.level === 2) E.plus('sieg-150'); if (!this.treffer) E.plus('sauber'); if (this.vorLetzte >= 8) E.plus('aufholjagd'); if (res[1].time != null && res[1].time - res[0].time < .1) E.plus('foto');
    }
    if (i === 0 && this.menschen > 3) E.plus('volles-haus');
    if (S?.ende && voll) {
      const p = gesamt.findIndex(r => r.id === this.me); if (S.art === 'cup' && p === 0) E.plus(POKALE[CUPS[S.land].name]?.[0]); if (S.art === 'tour' && p >= 0 && p < 3) E.plus(['tour-gold', 'tour-silber', 'tour-bronze'][p]); if (S.art === 'welt' && p < 3) { E.plus('welt-podest'); if (p === 0) E.plus('welt-gold'); }
    }
    E.sichern();
  }
  zeit(besser) { const { E, race } = this, k = race.karts[this.me]; E.plus('bestzeit'); if (besser) E.plus('geist'); E.plus('km-100', this.km); E.plus('km-1000', this.km); E.dazu('strecken', race.T.def.id); E.dazu('berufe', k.driver); E.dazu('karts', k.kart); this.km = 0; E.sichern(); }
}
