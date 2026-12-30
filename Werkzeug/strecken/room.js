// Ein Online-Raum. Läuft auf dem Server, der über Positionen, Treffer und Items entscheidet.
import { TRACKS, ARENEN } from './track.js';
import { Serie, ARTEN, EINZELN, WAHL_T, geht } from './serie.js';
import { Race, FIELDS, HZ, COUNTDOWN, MAX_KARTS, KARTS, NEUTRAL, GAS, bots, TASTEN, REIFEN, LACKE } from './sim.js';

const int = (v, max, def = 0) => Number.isInteger(v) && v >= 0 && v < max ? v : def;
const cleanName = v => String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 14) || 'Fahrer';
const LAG_MAX = 40, AHEAD_MAX = 6;           // in Schritten: wie weit ein Kart der Serverzeit nach- oder vorlaufen darf
const LOAD_MAX = 40000;                      // so lange wartet der Start höchstens auf langsame Rechner

export class Room {
  constructor(code, { tracks, drivers, onEmpty }) {
    Object.assign(this, { code, tracks, drivers, onEmpty, players: new Map(), nextId: 1, host: null, state: 'lobby', track: 0, level: 1, cpus: 1, art: 'one', land: 0, serie: null, race: null, timer: null });
  }
  all(m) { for (const p of this.players.values()) p.send(m); }
  add(send, name, driver, kart, reifen, lack) {
    if (this.players.size >= MAX_KARTS) return null;
    const id = this.nextId++, d = this.free('driver', int(driver, this.drivers), this.drivers), k = this.free('kart', int(kart, KARTS.length), KARTS.length), n = this.jeTeam();
    this.players.set(id, { id, team: +(n[1] < n[0]), send, name: cleanName(name), driver: d, kart: k, reifen: int(reifen, REIFEN.length), lack: int(lack, LACKE.length), wish: 0, ready: false, slot: -1, queue: [], last: NEUTRAL, seen: 0 });
    this.host ??= id; send({ t: 'joined', code: this.code, id }); this.lobby(); if (this.state === 'wahl') send(this.wahlStand());
    return id;
  }
  jeTeam() { const n = [0, 0]; for (const p of this.players.values()) n[p.team]++; return n; }
  // Wer zuerst wählt, bekommt Fahrer und Kart. Ist der Wunsch weg, gibt es das nächste freie
  taken(what, v, but) { for (const p of this.players.values()) if (p !== but && p[what] === v) return true; return false; }
  free(what, want, n) { for (let i = 0; i < n; i++) if (!this.taken(what, (want + i) % n)) return (want + i) % n; return want; }
  remove(id) {
    const p = this.players.get(id); if (!p) return;
    this.players.delete(id);
    if (this.race && p.slot >= 0) { const k = this.race.karts[p.slot]; k.gone = true; k.cpu = true; k.vf = 1; }
    if (this.host === id) this.host = this.players.keys().next().value ?? null;
    if (!this.players.size) { this.stop(); this.onEmpty(); return; }
    this.lobby(); if (this.state === 'load') this.tryGo(); else if (this.state === 'wahl') { this.stimmen.delete(id); this.abgestimmt(); }
  }
  lobby() {
    this.all({ t: 'lobby', code: this.code, host: this.host, state: this.state, track: this.track, level: this.level, cpus: this.cpus, art: this.art, land: this.land, players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, driver: p.driver, kart: p.kart, reifen: p.reifen, lack: p.lack, team: p.team, w: p.wish, playing: p.slot >= 0 })) });
  }
  handle(id, m) {
    const p = this.players.get(id); if (!p) return; const host = id === this.host;
    if (m.t === 'in') return this.input(p, m);
    if (m.t === 'me') { p.name = cleanName(m.name); const d = int(m.driver, this.drivers, p.driver), k = int(m.kart, KARTS.length, p.kart); if (!this.taken('driver', d, p)) p.driver = d; if (!this.taken('kart', k, p)) p.kart = k; p.reifen = int(m.reifen, REIFEN.length, p.reifen); p.lack = int(m.lack, LACKE.length, p.lack); p.wish = int(m.w, 1e6, p.wish); this.lobby(); }
    else if (m.t === 'team' && this.state === 'lobby' && (m.team === 0 || m.team === 1) && m.team !== p.team && this.jeTeam()[m.team] < MAX_KARTS / 2) { p.team = m.team; this.lobby(); }
    else if (m.t === 'set' && host && this.state === 'lobby') this.set(m);
    else if (m.t === 'start' && host && (this.state === 'lobby' || this.state === 'result')) this.start();
    else if (m.t === 'stimme' && this.state === 'wahl' && !this.gewaehlt && this.serie.offen.includes(m.land)) { this.stimmen.set(id, m.land); this.abgestimmt(); }
    else if (m.t === 'loaded' && this.state === 'load') { p.ready = true; this.tryGo(); }
    else if (m.t === 'back' && host && this.state !== 'lobby') { this.stop(); this.lobby(); }
  }
  set(m) {
    const t = int(m.track, this.tracks, this.track); if (!TRACKS[t].soon && !TRACKS[t].arena) this.track = t; this.level = int(m.level, 3, this.level); this.cpus = m.cpus ? 1 : 0;
    if (ARTEN.includes(m.art) && Number.isInteger(m.land) && geht(m.art, m.land)) { this.art = m.art; this.land = m.land; } this.lobby();
  }
  start() {
    clearInterval(this.timer); clearTimeout(this.wait);
    if (this.state === 'lobby') { this.serie = this.art in EINZELN ? null : new Serie(this.art, this.land); if (this.serie) this.track = this.serie.track; }
    else if (this.serie) { const w = this.serie.weiter(); if (w === 'ende') { this.stop(); this.lobby(); return; } if (w === 'wahl') return this.wahl(); this.track = this.serie.track; }
    this.laden();
  }
  // Deutschland-Tour: Alle im Raum stimmen über das nächste Land ab
  wahl() { this.state = 'wahl'; this.stimmen = new Map(); this.gewaehlt = 0; this.bis = performance.now() + WAHL_T * 1000; this.lobby(); this.all(this.wahlStand()); this.wait = setTimeout(() => this.wahlEnde(), WAHL_T * 1000); }
  wahlStand(land) { return { t: 'wahl', offen: this.serie.offen, stimmen: [...this.stimmen], zeit: Math.max(0, Math.round((this.bis - performance.now()) / 1000)), land }; }
  abgestimmt() { if (this.gewaehlt) return; this.all(this.wahlStand()); if (this.stimmen.size >= this.players.size) { clearTimeout(this.wait); this.wahlEnde(); } }
  wahlEnde() {
    if (this.state !== 'wahl' || this.gewaehlt) return; this.gewaehlt = 1; const land = this.serie.auszaehlen(this.stimmen.values()); this.all(this.wahlStand(land));
    this.serie.waehle(land); this.track = this.serie.track; this.wait = setTimeout(() => { if (this.state === 'wahl') this.laden(); }, 2500);
  }
  get regel() { return EINZELN[this.art] ?? ''; }
  get strecke() { return this.regel === 'arena' ? ARENEN[0] : this.track; }
  // Wie viele Karts starten? Auch ohne CPU-Fahrer sind Teams gleich groß, und beim K.-o. ist niemand allein
  plaetze(n) { const t = this.jeTeam(); return this.cpus ? MAX_KARTS : this.regel === 'team' ? 2 * Math.max(...t) : this.regel ? Math.max(2, n) : n; }
  laden() {
    const ps = [...this.players.values()], karts = ps.map((p, i) => { p.slot = i; p.queue = []; p.last = NEUTRAL; p.ready = false; p.seen = -COUNTDOWN; return { name: p.name, driver: p.driver, kart: p.kart, reifen: p.reifen, lack: p.lack, team: p.team, key: 'p' + p.id }; });
    // Bots nehmen, was übrig ist. In einer Serie bleiben sie dieselben, außer jemand hat ihren Fahrer oder ihr Kart gewählt
    const soll = this.plaetze(ps.length); if (soll > ps.length) { const mine = ps.map(p => [p.driver, p.kart]), stay = (this.serie && !this.serie.erstes && this.field || []).filter(c => !mine.some(([d, k]) => d === c.driver || k === c.kart)).slice(0, soll - ps.length); this.field = [...stay, ...bots(soll - ps.length - stay.length, [...mine, ...stay.map(c => [c.driver, c.kart])])]; const n = this.jeTeam(); for (const c of this.field) { const team = +(n[1] < n[0]); n[team]++; karts.push({ ...c, team, key: 'c' + c.name }); } }
    this.karts = karts; this.state = 'load'; this.race = null;
    const seed = Math.random() * 2 ** 31 | 0; this.seed = seed;
    for (const p of ps) p.send({ t: 'load', track: this.strecke, level: this.level, regel: this.regel, karts: karts.map(k => ({ name: k.name, driver: k.driver, kart: k.kart, reifen: k.reifen, lack: k.lack, cpu: k.cpu, team: k.team })), you: p.slot, serie: this.serie?.info() });
    this.lobby(); this.wait = setTimeout(() => this.go(), LOAD_MAX);
  }
  tryGo() { if ([...this.players.values()].every(p => p.ready || p.slot < 0)) this.go(); }
  go() {
    if (this.state !== 'load') return; clearTimeout(this.wait); this.state = 'race';
    this.race = new Race({ track: this.strecke, level: this.level, seed: this.seed, karts: this.karts, regel: this.regel });
    this.karts.forEach((k, i) => { if (!k.cpu && ![...this.players.values()].some(p => p.slot === i)) { this.race.karts[i].cpu = this.race.karts[i].gone = true; } });
    this.all({ t: 'go' }); this.t0 = performance.now(); this.done = 0; this.endAt = 0;
    this.timer = setInterval(() => this.loop(), 1000 / HZ); this.lobby();
  }
  input(p, m) {
    if (this.state !== 'race' || p.slot < 0 || !Array.isArray(m.i) || m.i.length > 12) return;
    for (const e of m.i) {
      if (!Array.isArray(e) || !Number.isInteger(e[0]) || !Number.isFinite(e[1]) || !Number.isInteger(e[2])) continue;
      if (e[0] > p.seen && e[0] < this.race.tick + 240 && p.queue.length < 60) { p.seen = e[0]; p.queue.push([e[0], [Math.max(-100, Math.min(100, Math.round(e[1]))), e[2] & TASTEN]]); }
    }
  }
  loop() {
    const want = Math.floor((performance.now() - this.t0) * HZ * this.race.pace / 1000); let n = 0;
    if (want - this.done > 60) this.done = want - 60;                  // nach einem Hänger nicht alles nachholen
    while (this.done < want && n++ < 8) { this.done++; this.stepAll(); if (this.state !== 'race') return; if (this.race.tick % 3 === 0) this.snapshot(); }
  }
  stepAll() {
    const R = this.race, next = R.tick + 1, bySlot = new Map([...this.players.values()].filter(p => p.slot >= 0).map(p => [p.slot, p]));
    for (const k of R.karts) {
      const p = bySlot.get(k.id);
      if (k.cpu || k.fin || !p) { R.stepKart(k, R.think(k)); continue; }
      // Jede Eingabe gehört zu genau einem Schritt des Karts. So rechnet der Client mit denselben Werten wie der Server.
      let c = 0;
      while (c++ < 12 && p.queue.length && !k.fin) {
        const [at, inp] = p.queue[0];
        if (at <= k.clock) { p.queue.shift(); continue; }
        if (at > next + AHEAD_MAX) break;
        if (at > k.clock + 1) { R.stepKart(k, p.last); continue; }
        p.queue.shift(); p.last = inp; R.stepKart(k, inp);
      }
      while (k.clock < next - LAG_MAX) {                                // Verbindung stockt: Gas weg, nach zwei Sekunden übernimmt die CPU
        p.silent = (p.silent || 0) + 1; R.stepKart(k, p.silent > 120 ? R.think(k) : [p.last[0], p.last[1] & GAS]);
      }
      if (p.queue.length || k.clock > next - LAG_MAX + 1) p.silent = 0;
    }
    R.world();
    if (R.over && !this.endAt) this.endAt = R.tick + Math.round(2 * HZ * R.pace);
    if (this.endAt && R.tick >= this.endAt) this.finish();
  }
  snapshot() {
    const m = this.race.pack(); m.t = 's';
    for (const p of this.players.values()) if (p.slot >= 0) p.send(m);
  }
  finish() {
    clearInterval(this.timer); this.snapshot(); this.state = 'result';
    let res = this.race.results(); if (this.serie) res = this.serie.werte(res, r => this.karts[r.id].key);
    this.all({ t: 'result', res, serie: this.serie?.info() }); this.race = null; this.lobby();
  }
  stop() { clearInterval(this.timer); clearTimeout(this.wait); this.race = this.serie = null; this.state = 'lobby'; for (const p of this.players.values()) { p.slot = -1; p.queue = []; } }
}
