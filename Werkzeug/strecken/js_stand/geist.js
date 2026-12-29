// Zeitrennen: Bestzeiten je Strecke und Klasse, dazu die Fahrt zur besten Zeit als Geist zum Nachfahren.
import { HZ } from './sim.js';

const STEP = 6, WERTE = 5, ORT = 50, DREH = 10000, WEG = 65535;      // alle 6 Rechenschritte ein Punkt: x, y, z, Richtung, Weg
const LISTE = 'germankart-zeiten', PLATZ = (id, level) => `germankart-geist-${id}-${level}`;
export const MERKE = 5;                                              // so viele Zeiten bleiben je Strecke und Klasse stehen
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), lesen = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

// Schreibt die laufende Fahrt mit
export class Fahrt {
  constructor(race) { this.race = race; this.p = []; this.runden = []; this.ganz = race.laps * race.T.len; }
  step(k) {
    if (k.clock < 0) return; const { race: R, p } = this, n = this.runden.length;
    if (!k.fin && k.clock % STEP === 0) p.push(Math.round(k.x * ORT), Math.round(k.y * ORT), Math.round(k.z * ORT), Math.round(wrap(k.yaw - k.slip) * DREH), Math.round(Math.max(0, Math.min(1, k.prog / this.ganz)) * WEG) - 32768);
    // Genau an der Linie messen, nicht erst beim nächsten Rechenschritt
    if (n < R.laps && k.prog >= (n + 1) * R.T.len) { const c = n === R.laps - 1 && k.fin ? k.fin : k.clock - (k.prog - (n + 1) * R.T.len) / Math.max(5, k.v) * HZ; this.runden.push(c / HZ / R.pace); return n + 1; }
  }
}

// Spielt eine gespeicherte Fahrt ab
export class Geist {
  constructor(g, race) { const b = atob(g.p), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); this.p = new Int16Array(u.buffer); this.n = this.p.length / WERTE; Object.assign(this, { driver: g.driver, kart: g.kart, runden: g.runden }); this.ganz = race.laps * race.T.len; this.pace = race.pace; this.i = 0; }
  // Lage zur Uhr c, false nach dem Ziel
  at(c, o) {
    const p = this.p, f = Math.max(0, c) / STEP, i = Math.min(this.n - 1, Math.floor(f)), u = f - i, q = j => Math.max(0, Math.min(this.n - 1, j)) * WERTE, a = q(i - 1), b = q(i), d = q(i + 1), e = q(i + 2); if (f >= this.n) return false;
    const weit = Math.hypot(p[d] - p[b], p[d + 2] - p[b + 2]) > 12 * ORT;   // nach einem Sturz springt der Geist, statt quer zu fliegen
    const kurve = k => { const [A, B, C, D] = [p[a + k], p[b + k], p[d + k], p[e + k]]; return weit ? B : Math.hypot(C - D, A - B) > 24 * ORT ? B + (C - B) * u : .5 * (2 * B + (C - A) * u + (2 * A - 5 * B + 4 * C - D) * u * u + (3 * B - A - 3 * C + D) * u * u * u); };
    o.x = kurve(0) / ORT; o.y = kurve(1) / ORT; o.z = kurve(2) / ORT; const y0 = p[b + 3] / DREH; o.yaw = weit ? y0 : y0 + wrap(p[d + 3] / DREH - y0) * u;
    const dx = p[d] - p[b], dz = p[d + 2] - p[b + 2], weg = Math.hypot(dx, dz); o.neig = weit || weg < .5 * ORT ? 0 : Math.max(-.5, Math.min(.5, -Math.atan2(p[d + 1] - p[b + 1], weg) * Math.sign(dx * Math.sin(y0) + dz * Math.cos(y0)))); return true;
  }
  // Vorsprung des Geists in Sekunden an der Stelle, an der du gerade bist. Minus heißt, du bist schneller
  abstand(k) {
    const p = this.p, w = Math.max(0, Math.min(1, k.prog / this.ganz)) * WEG - 32768, W = i => p[i * WERTE + 4]; let i = this.i; while (i < this.n - 2 && W(i + 1) < w) i++; while (i > 0 && W(i) > w) i--; this.i = i;
    const d = W(i + 1) - W(i), c = (i + (d > 0 ? Math.max(0, Math.min(1, (w - W(i)) / d)) : 0)) * STEP; return (k.clock - c) / HZ / this.pace;
  }
}

// Ändert sich eine Strecke, gelten ihre alten Zeiten nicht mehr. Erkannt wird das an der Länge
export function zeiten(id, level, len) { const e = lesen(LISTE, {})[id]?.[level]; return e && e.len === Math.round(len) ? e.z : []; }
export function geist(id, level, race) { const g = lesen(PLATZ(id, level), null); if (!g || g.len !== Math.round(race.T.len)) return null; try { return new Geist(g, race); } catch { return null; } }
// Trägt eine Zeit ein und gibt ihren Platz in der Bestenliste zurück (0 = Bestzeit, -1 = nicht dabei)
export function eintragen(id, level, fahrt, { name, driver, kart }) {
  const len = Math.round(fahrt.race.T.len), z = [...zeiten(id, level, len)], neu = { s: fahrt.runden.at(-1), r: fahrt.runden, name, driver, kart, am: new Date().toISOString().slice(0, 10) }; let i = z.findIndex(o => o.s > neu.s); if (i < 0) i = z.length;
  if (i >= MERKE) return -1; z.splice(i, 0, neu); const alle = lesen(LISTE, {}); (alle[id] ??= {})[level] = { len, z: z.slice(0, MERKE) };
  try {
    localStorage.setItem(LISTE, JSON.stringify(alle));
    if (!i) { const u = new Uint8Array(new Int16Array(fahrt.p).buffer); let b = ''; for (const v of u) b += String.fromCharCode(v); localStorage.setItem(PLATZ(id, level), JSON.stringify({ len, driver, kart, runden: fahrt.runden, p: btoa(b) })); }
  } catch { /* Speicher voll: dann eben ohne Geist */ }
  return i;
}
