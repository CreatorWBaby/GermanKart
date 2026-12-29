// Rennserien: Länder-Cup, Deutschland-Tour und Grand-World-Cup. Läuft auf dem Server und im Einzelspieler gleich.
import { CUPS, cupReady } from './track.js';

export const LAENDER = CUPS.map((_, i) => i).filter(i => CUPS[i].tracks.length);          // Länder mit mindestens einer fertigen Strecke
export const ETAPPEN = Math.min(5, LAENDER.length), WAHL_T = 20;                          // Länder pro Tour, Sekunden für die Abstimmung
export const ARTEN = ['one', 'cup', 'tour', 'welt', 'ko', 'team', 'arena'];
export const EINZELN = { one: '', ko: 'ko', team: 'team', arena: 'arena' };                // Einzelne Rennen und ihre Regel (sim.js). Der Arena-Kampf hat seinen eigenen Platz
const WELT_MAX = 16;

// Grand-World-Cup: alle fertigen Strecken. Werden es zu viele, kommt aus jedem Land eine
export const weltStrecken = (rnd = Math.random) => { const all = LAENDER.flatMap(i => CUPS[i].tracks); return all.length <= WELT_MAX ? all : LAENDER.map(i => CUPS[i].tracks[rnd() * CUPS[i].tracks.length | 0]); };
export const geht = (art, land) => art in EINZELN || art === 'welt' || (art === 'cup' ? cupReady(land) : art === 'tour' && LAENDER.includes(land));

export class Serie {
  constructor(art, land = 0, rnd = Math.random) {
    Object.assign(this, { art, rnd, i: 0, laender: art === 'welt' ? [] : [land], pts: {} });
    this.strecken = art === 'welt' ? weltStrecken(rnd) : CUPS[land].tracks;
  }
  get track() { return this.strecken[this.i]; }
  get erstes() { return !this.i && this.laender.length < 2; }
  get blockEnde() { return this.i >= this.strecken.length - 1; }                           // letztes Rennen in diesem Land
  get ende() { return this.blockEnde && (this.art !== 'tour' || this.laender.length >= ETAPPEN); }
  get offen() { return LAENDER.filter(i => !this.laender.includes(i)); }
  // Was kommt nach diesem Rennen? 'ende', 'wahl' (das nächste Land muss bestimmt werden) oder 'rennen'
  weiter() {
    if (this.ende) return 'ende'; if (!this.blockEnde) { this.i++; return 'rennen'; }
    if (this.offen.length > 1) return 'wahl'; this.waehle(this.offen[0]); return 'rennen';
  }
  waehle(land) { if (!this.offen.includes(land)) return false; this.laender.push(land); this.strecken = CUPS[land].tracks; this.i = 0; return true; }
  // Meiste Stimmen gewinnen, bei Gleichstand entscheidet das Los
  auszaehlen(stimmen) {
    const n = new Map(this.offen.map(l => [l, 0])); for (const v of stimmen) if (n.has(v)) n.set(v, n.get(v) + 1);
    const max = Math.max(...n.values()), vorn = [...n].filter(e => e[1] === max).map(e => e[0]); return vorn[this.rnd() * vorn.length | 0];
  }
  // Punkte des Rennens dazuzählen. key: woran man einen Fahrer über alle Rennen wiedererkennt
  werte(res, key) { return res.map(r => { const k = key(r); this.pts[k] = (this.pts[k] || 0) + r.points; return { ...r, total: this.pts[k] }; }); }
  info() { return { art: this.art, land: this.laender.at(-1) ?? -1, i: this.i, von: this.strecken.length, etappe: this.laender.length, etappen: this.art === 'tour' ? ETAPPEN : 1, ende: this.ende, block: this.blockEnde }; }
}

export const serienName = s => s.art === 'cup' ? `${CUPS[s.land].name}-Cup` : s.art === 'tour' ? 'Deutschland-Tour' : 'Grand-World-Cup';
export const stand = s => `${s.art === 'tour' ? `Etappe ${s.etappe} von ${s.etappen}, ${CUPS[s.land].name}, ` : ''}${s.von > 1 || s.art !== 'tour' ? `Rennen ${s.i + 1} von ${s.von}` : 'ein Rennen'}`;
// Gesamtwertung: Punkte, bei Gleichstand das bessere letzte Rennen. res steht in der Reihenfolge des Zieleinlaufs
export const tabelle = res => [...res].sort((a, b) => b.total - a.total);
// Team-Rennen: Punkte beider Mannschaften. Bei Gleichstand gewinnt, wer den Ersten stellt
export const teamWertung = res => { const p = [0, 0]; for (const r of res) p[r.team] += r.points; return { p, sieger: p[0] === p[1] ? res[0].team : +(p[1] > p[0]) }; };
