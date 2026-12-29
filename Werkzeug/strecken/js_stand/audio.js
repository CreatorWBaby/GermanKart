// Klang: Musik und Geräusche liegen fertig in audio/ (gebaut mit werkzeug/klang). Hier wird gemischt: Motoren mit Gängen und Last,
// Reifen, Untergrund, Fahrtwind, Umgebung, Publikum, Hall im Tunnel und dumpfer Klang unter Wasser.
import { KARTS, GAS, BRAKE, DRIFT_T } from './sim.js';

const DATEIEN = ['motoren', 'effekte', 'umgebung', 'fanfaren'], STUFEN = 5, ST = 2 ** (1 / 12);
// Leerlauf und Höchstdrehzahl wie in werkzeug/klang/geraeusche.py. Strom fährt ohne Gänge
const DREH = { knatter: [1500, 7600], boxer: [900, 5200], trecker: [620, 2900], acht: [800, 5600], strom: [300, 9000] }, GANG = [.3, .53, .8, 1.13];
const MOTOR = { Seifenkiste: 'knatter', Badewanne: 'acht', Bollerwagen: 'knatter', 'Rasenmäher': 'boxer', Strandkorb: 'boxer', Einkaufswagen: 'strom', 'Getränkekiste': 'boxer', Spreewaldgurke: 'knatter', Pommesschale: 'knatter', Schubkarre: 'trecker', Kinderwagen: 'strom', Wanderstiefel: 'boxer', Kirschtorte: 'acht', 'Mülltonne': 'trecker', Briefkasten: 'strom', 'Gießkanne': 'boxer', Sofa: 'acht', Schlitten: 'knatter', 'U-Boot': 'trecker', Zeppelin: 'strom', Dampflok: 'trecker', 'Konzertflügel': 'acht', Werkzeugkasten: 'boxer', Autoscooter: 'strom' };
const ORT = { hamburg: 'hafen', hamburg2: 'hafen', hamburg3: 'nacht', berlin: 'stadt', berlin2: 'platz', berlin3: 'wald', bayern: 'berge', bayern2: 'platz', bayern3: 'berge', nrw2: 'platz', nrw3: 'berge', nrw: 'zeche', hessen: 'stadt', bw: 'berge', sh: 'hafen', kirmes: 'kirmes' };
// Lautstärke je Geräusch, sonst .6. Töne mit fester Höhe werden nicht verstimmt
const LAUT = { move: .3, ok: .42, back: .42, count: .5, go: .6, hop: .5, charge1: .45, charge2: .5, charge3: .55, up: .3, down: .28, lap: .42, item: .42, win: .85, end: .8, last: .8, boost: .8, slam: .85, knall: .95, rakete: .7, schritt0: .4, schritt1: .4, schritt2: .4, kehr: .9, piep: .42, herz: .42, herzweg: .6, gold: .7, goldda: .6, tick: .45, tack: .45, rempler: .6 };
const FEST = /^(move|ok|back|count|go|charge|up|down|lap|item|win|end|last|gib|roul|piep|gold)/, KLAMMER = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sound {
  constructor(cfg) { this.cfg = cfg; this.b = {}; this.k = null; this.lieder = new Map(); this.voices = new Map(); this.letzt = {}; }
  // Der Ton darf im Browser erst nach dem ersten Klick laufen. Geladen wird schon vorher
  laden() {
    if (this.c) return this.da; const c = this.c = new AudioContext({ latencyHint: 'interactive' }), G = v => { const g = c.createGain(); g.gain.value = v; return g; }, F = (t, f) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = f; return n; };
    const ende = this.ende = c.createDynamicsCompressor(); ende.threshold.value = -9; ende.ratio.value = 6; ende.knee.value = 8; ende.attack.value = .004; ende.release.value = .16; ende.connect(c.destination);
    this.fx = G(0); this.nass = F('lowpass', 20000); this.welt = G(1); this.welt.connect(this.nass).connect(this.fx).connect(ende); this.ui = G(1); this.ui.connect(this.fx); this.mus = G(0); this.dumpf = F('lowpass', 20000); this.duck = G(1); this.duck.connect(this.dumpf).connect(this.mus).connect(ende);
    // Hall für Tunnel: abklingendes Rauschen, dazu ein paar frühe Echos von den Wänden
    const n = Math.round(c.sampleRate * 2.2), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; y += ((Math.random() * 2 - 1) - y) * (.55 - .4 * Math.min(1, t)); d[i] = y * Math.exp(-3.4 * t) * Math.min(1, i / 400); } for (let i = 1; i < 9; i++) d[Math.round((.011 * i + .004 * k + Math.random() * .004) * c.sampleRate)] += .8 / i; }
    const hall = c.createConvolver(); hall.buffer = ir; this.hall = G(0); this.welt.connect(this.hall).connect(hall).connect(this.nass); this.volumes();
    const hol = async u => { const r = await fetch('audio/' + u); if (!r.ok) throw Error(u); return r; };
    return this.da = (async () => { const [K, L] = await Promise.all(['klang.json', 'musik/lieder.json'].map(async u => (await hol(u)).json())); this.L = L; await Promise.all(DATEIEN.map(async f => { this.b[f] = await c.decodeAudioData(await (await hol(f + '.ogg')).arrayBuffer()); })); this.k = {}; for (const f of DATEIEN) for (const [n, v] of Object.entries(K[f])) this.k[n] = [this.b[f], ...v]; if (this.want) this.spiel(); })().catch(e => console.warn('Klang fehlt:', e.message));
  }
  start() { this.laden(); if (this.c.state === 'suspended') this.c.resume(); }
  volumes() { if (!this.c) return; const t = this.c.currentTime; this.fx.gain.setTargetAtTime(this.cfg.sfx * 1.1, t, .02); this.mus.gain.setTargetAtTime(this.cfg.music * 1.1, t, .02); }
  quelle(name, rund = false, rate = 1) { const [b, a, l] = this.k[name], s = this.c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; if (rund) { s.loop = true; s.loopStart = a; s.loopEnd = a + l; s.start(0, a + Math.random() * l * .9); } else s.start(0, a, l / rate); return s; }
  // Einmaliges Geräusch. v Lautstärke 0 bis 1 (bei charge die Stufe), pan -1 links bis 1 rechts
  play(name, v = 1, pan = 0) {
    const c = this.c; if (!this.k || c.state !== 'running') return; if (name === 'charge') { name += KLAMMER(v, 1, 3); v = 1; } if (name === 'roul') name += Math.random() * 5 | 0; if (name === 'schritt') name += Math.random() * 3 | 0;
    if (!this.k[name] || v < .02) return; const t = c.currentTime, w = this.letzt[name] ??= []; while (w.length && w[0] < t - .7) w.shift(); if (w.length > 4 || t - w.at(-1) < .035) return; w.push(t);
    const s = this.quelle(name, false, FEST.test(name) ? 1 : .94 + Math.random() * .12), g = c.createGain(); g.gain.value = (LAUT[name] ?? .6) * v; s.connect(g); const ziel = FEST.test(name) && !/^(gib|charge)/.test(name) ? this.ui : this.welt; if (pan) { const p = c.createStereoPanner(); p.pan.value = KLAMMER(pan, -1, 1) * .85; g.connect(p).connect(ziel); } else g.connect(ziel); s.onended = () => g.disconnect();
    if (/^(win|end|last)$/.test(name)) { const d = this.duck.gain, l = this.k[name][2]; d.cancelScheduledValues(t); d.setTargetAtTime(.22, t, .05); d.setTargetAtTime(1, t + Math.min(l - 1.2, 3), .5); }
  }

  /* ---------- Musik ---------- */
  hole(name) { let p = this.lieder.get(name); if (p) { this.lieder.delete(name); this.lieder.set(name, p); return p; } p = fetch(`audio/musik/${name}.ogg`).then(r => { if (!r.ok) throw Error(name); return r.arrayBuffer(); }).then(b => this.c.decodeAudioData(b)); p.catch(() => this.lieder.delete(name)); this.lieder.set(name, p); for (const k of this.lieder.keys()) if (this.lieder.size > 3 && k !== 'menu' && k !== name) this.lieder.delete(k); return p; }
  vorladen(name) { this.laden(); return this.hole(name).catch(() => {}); }
  // Wechselt das Lied. fast: letzte Runde, einen Halbton höher und schneller
  song(name, fast = false) { this.fast = fast; if (fast && this.now === name && this.lied) { const r = this.lied.s.playbackRate, t = this.c.currentTime; r.setTargetAtTime(ST, t + .1, .12); return; } this.want = name; if (this.c) this.spiel(); }
  async spiel() {
    const name = this.want, c = this.c; if (name === this.now) return; if (!name) { this.now = null; this.weg(); return; } if (!this.L) return; let b; try { b = await this.hole(name); } catch { return; } if (this.want !== name || this.now === name) return;
    this.now = name; this.weg(); const s = c.createBufferSource(), g = c.createGain(), [a, e] = this.L[name]; s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = e; s.playbackRate.value = this.fast ? ST : 1; g.gain.value = 1; s.connect(g).connect(this.duck); s.start(c.currentTime + .05); this.lied = { s, g };
  }
  weg() { const l = this.lied; if (!l) return; this.lied = null; const t = this.c.currentTime; l.g.gain.setTargetAtTime(0, t, .14); l.s.stop(t + .9); }

  /* ---------- Laufende Klänge im Rennen ---------- */
  // Lädt alles, was die ganze Zeit läuft, und stellt es auf leise
  rennen(id, pflaster) {
    this.stille(); if (!this.k) return; const c = this.c, R = this.R = { q: {}, ort: ORT[id], boden: pflaster ? 'pflaster' : 'asphalt', jubel: 0, wind: 0 };
    for (const n of new Set([R.ort, 'tunnel', 'tauchen', 'leute', 'jubel', 'wind', 'drift', 'funken1', 'funken2', 'funken3', R.boden, 'gras', 'wasser'])) { if (!n) continue; const s = this.quelle(n, true), g = c.createGain(); g.gain.value = 0; s.connect(g).connect(this.welt); R.q[n] = { s, g, v: 0 }; }
  }
  stille() { const c = this.c, R = this.R; this.R = null; if (!c) return; const t = c.currentTime, aus = q => { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, .06); q.s.stop(t + .5); q.s.onended = () => q.g.disconnect(); }; if (R) Object.values(R.q).forEach(aus); for (const m of this.voices.values()) this.motorAus(m); this.voices.clear(); this.hall.gain.setTargetAtTime(0, t, .2); this.nass.frequency.setTargetAtTime(20000, t, .1); this.dumpf.frequency.setTargetAtTime(20000, t, .1); }
  setz(n, v, rate) { const q = this.R.q[n]; if (!q) return; const t = this.c.currentTime; if (Math.abs(q.v - v) > .003 || !v && q.v) { q.v = v; q.g.gain.setTargetAtTime(v, t, .05); } if (rate) q.s.playbackRate.setTargetAtTime(rate, t, .05); }
  // Motor: eigene Karts mischen alle Drehzahlstufen mit und ohne Last, die anderen nur zwei
  motorAn(k, ganz) {
    const c = this.c, art = MOTOR[KARTS[k.kart].name] ?? 'boxer', g = c.createGain(), p = c.createStereoPanner(), m = { art, g, p, ganz, L: [], gang: 0, r: 0, last: 0, pause: 0, id: k.id }; g.gain.value = 0; g.connect(p).connect(this.welt);
    for (const i of ganz ? [0, 1, 2, 3, 4] : [1, 3]) for (const l of ganz ? 'ab' : 'b') { const s = this.quelle(art + i + l, true), q = c.createGain(); q.gain.value = 0; s.connect(q).connect(g); m.L.push({ s, q, i, l }); } return m;
  }
  motorAus(m) { const t = this.c.currentTime; m.g.gain.setTargetAtTime(0, t, .05); for (const l of m.L) l.s.stop(t + .4); setTimeout(() => m.p.disconnect(), 700); }
  // Drehzahl aus Tempo und Gang, kurze Zugkraftpause beim Schalten
  dreh(m, k, dt) {
    const u = Math.abs(k.v) / 29.5, gas = !!(k.prev & GAS) || k.boost > 0 || k.cpu && k.v > 3; let r;
    if (k.clock <= 0) r = gas ? .5 + .12 * Math.sin(k.clock * .21) : .04; else if (m.art === 'strom') r = u * .78; else { while (m.gang < 3 && u > GANG[m.gang] * .985) { m.gang++; m.pause = .13; } while (m.gang > 0 && u < GANG[m.gang - 1] * .86) m.gang--; r = u / GANG[m.gang] * .92; }
    if (k.air) r += .1; if (k.boost > 0) r += .09; if (k.spin > 0) r = .25; m.pause = Math.max(0, m.pause - dt); m.r += (KLAMMER(r, .02, 1.16) - m.r) * Math.min(1, dt * (k.clock <= 0 ? 9 : 15)); m.last += ((gas && !m.pause && !(k.spin > 0) ? 1 : 0) - m.last) * Math.min(1, dt * 14);
  }
  misch(m, laut, pan, doppler, dt) {
    const t = this.c.currentTime, [lo, hi] = DREH[m.art], U = lo + (hi - lo) * m.r, x = KLAMMER(m.r, 0, 1) * (STUFEN - 1); m.g.gain.setTargetAtTime(laut * (.62 + .38 * m.last), t, .04); m.p.pan.setTargetAtTime(pan, t, .06);
    for (const l of m.L) { const w = m.ganz ? Math.max(0, 1 - Math.abs(x - l.i)) : KLAMMER(l.i === 1 ? (3 - x) / 2 : (x - 1) / 2, 0, 1), q = m.ganz ? l.l === 'b' ? m.last : 1 - m.last : 1; l.q.gain.setTargetAtTime(Math.sqrt(w * q), t, .03); l.s.playbackRate.setTargetAtTime(KLAMMER(U / (lo + (hi - lo) * l.i / (STUFEN - 1)) * doppler, .25, 4), t, .03); }
  }
  // Einmal je Rechenschritt: race, eigenes Kart, Untergrund und Umgebung an der Kamera (tunnel und wasser 0 bis 1)
  tick(race, k, { an, boden, tunnel, wasser, dt }) {
    if (!this.k || this.c.state !== 'running') return; if (!this.R) return; const R = this.R, T = race.T, V = this.voices, u = Math.abs(k.v) / 29.5, t = this.c.currentTime, z = an ? 1 : 0;
    let m = V.get(k.id); if (!m) V.set(k.id, m = this.motorAn(k, true)); this.dreh(m, k, dt); this.misch(m, z * (k.rocket > 0 || k.dead > 0 ? .1 : .27), 0, 1, dt);
    // Die nächsten vier Gegner sind zu hören, mit Richtung und Tonhöhe je nach Bewegung
    if (race.tick % 10 === 0) { const nah = race.karts.filter(o => o !== k && !(o.dead > 0)).map(o => [Math.hypot(o.x - k.x, o.z - k.z), o]).filter(e => e[0] < 42).sort((a, b) => a[0] - b[0]).slice(0, 4).map(e => e[1]); for (const [id, v] of V) if (id !== k.id && !nah.some(o => o.id === id)) { this.motorAus(v); V.delete(id); } for (const o of nah) if (!V.has(o.id)) V.set(o.id, this.motorAn(o, false)); }
    for (const [id, v] of V) if (id !== k.id) { const o = race.karts[id], dx = o.x - k.x, dz = o.z - k.z, r = Math.hypot(dx, dz) || 1, s = Math.sin(k.yaw), c = Math.cos(k.yaw), nah = Math.max(0, 1 - r / 44), rel = ((Math.sin(o.yaw) * o.v - s * k.v) * dx + (Math.cos(o.yaw) * o.v - c * k.v) * dz) / r; this.dreh(v, o, dt); this.misch(v, z * .2 * nah * nah * (o.rocket > 0 ? .1 : 1), KLAMMER(-(dx * c - dz * s) / Math.max(r, 5), -1, 1) * .85, 1 / (1 + KLAMMER(rel / 200, -.2, .2)), dt); }
    // Reifen, Funken, Untergrund, Wind
    const rutscht = !k.air && !k.dead && (k.dd || k.spin > 0) ? 1 : !k.air && k.prev & BRAKE && k.v > 12 ? .5 : 0, lv = k.dd ? DRIFT_T.filter(q => k.charge >= q).length : 0, rollt = z * (k.air || k.dead > 0 || k.lift > 0 || k.rocket > 0 ? 0 : Math.min(1, u)) ** 1.3;
    this.setz('drift', z * rutscht * (boden === 'gras' || boden === 'wasser' ? 0 : .3), .86 + u * .2); for (let i = 1; i < 4; i++) this.setz('funken' + i, z * (lv === i && !k.air ? .3 : 0)); for (const b of [R.boden, 'gras', 'wasser']) this.setz(b, rollt * ((boden === 'gras' || boden === 'wasser' ? boden : R.boden) === b ? b === R.boden ? .27 : .45 : 0), .55 + u * .45);
    this.setz('wind', z * Math.max(0, u - .55) ** 1.4 * .5, .8 + u * .3);
    // Umgebung und Publikum. Am Start, im Ziel und nach guten Aktionen wird gejubelt
    const s = Math.min(k.s, T.len - k.s), nah = Math.max(0, 1 - s / 150); R.jubel = Math.max(0, R.jubel - dt * .45); if (k.fin && k.rank <= 3 || k.clock > 0 && k.clock < 150) R.jubel = 1; const frei = 1 - tunnel;
    this.setz(R.ort, .42 * frei * (1 - wasser)); this.setz('tunnel', .5 * tunnel); this.setz('tauchen', .6 * wasser); this.setz('leute', (.07 + .3 * nah) * frei * (1 - wasser * .8)); this.setz('jubel', Math.min(1, R.jubel) * (.1 + .34 * nah) * frei);
    if (Math.abs((R.tu ?? 0) - tunnel) > .01) { R.tu = tunnel; this.hall.gain.setTargetAtTime(tunnel * .5, t, .08); } if (Math.abs((R.wa ?? 0) - wasser) > .01) { R.wa = wasser; this.nass.frequency.setTargetAtTime(20000 * (.03 ** wasser), t, .05); this.dumpf.frequency.setTargetAtTime(20000 * (.045 ** wasser), t, .05); }
  }
  // In der Pause schweigt die Rennwelt, die Musik läuft weiter
  leise(v) { if (this.c) this.welt.gain.setTargetAtTime(v ? 0 : 1, this.c.currentTime, .05); }
  jubel(v = 1) { if (this.R) this.R.jubel = Math.max(this.R.jubel, v); }
}
