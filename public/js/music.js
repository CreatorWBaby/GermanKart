// Eigene Melodien, komplett im Code gespielt. Töne sind Halbtöne über dem Grundton,
// "." = Pause, "-" = halten. Akkorde: Versatz des Grundtons je Takt, m = Moll.
// Ablauf: Refrain, Refrain mit zweiter Stimme, Strophe, dann von vorn.
export const hz = n => 440 * 2 ** ((n - 69) / 12);
const lines = s => s.trim().split('\n').map(l => l.trim().split(/\s+/));
const song = (o, A, B) => ({ steps: 16, ...o, A: lines(A), B: lines(B), a: o.a.split(' '), b: o.b.split(' ') });

export const SONGS = {
  menu: song({ bpm: 122, key: 60, beat: 'pop', lead: 'brass', a: '0 7 9m 5 0 7 5 7', b: '5 7 4m 9m 5 7 0 7' }, `
    7 . 7 . 12 - . 7 . 16 - . 14 . 12 .
    14 - . 11 . 7 - . . . 7 . 11 . 14 .
    16 . 16 . 19 - . 16 . 12 - . 14 . 16 .
    17 - . 16 . 14 - . 12 - - - . . . .
    7 . 7 . 12 - . 7 . 16 - . 14 . 12 .
    14 - . 11 . 7 - . . . 7 . 11 . 14 .
    9 . 12 . 17 - . 16 . 14 . 12 . 9 . .
    11 . 14 . 19 - - - . . 19 . 21 . 23 .`, `
    21 - - . 19 . 17 . 21 - - . 17 . . .
    23 - - . 21 . 19 . 23 - - . 19 . . .
    19 . 16 . 23 - . 19 . 16 . 19 . 23 . .
    24 - - - . . 21 . 19 . 21 . 16 . . .
    17 . 17 . 21 - . 17 . 24 - . 21 . 17 .
    19 . 19 . 23 - . 19 . 26 - . 23 . 19 .
    24 - - . 19 . 16 . 19 - - . 16 . 12 .
    14 . 14 . 14 . 11 . 14 - - . . . . .`),
  hamburg: song({ bpm: 126, key: 55, steps: 12, beat: 'shanty', lead: 'accordion', a: '0 5 0 7 0 5 7 0', b: '9m 5 0 7 9m 5 7 0' }, `
    7 - 7 12 - 12 16 - 14 12 - 7
    9 - 12 17 - 16 14 - 12 9 - .
    7 - 7 12 - 12 16 - 16 19 - 16
    14 - 16 14 - 11 7 - - . . .
    7 - 7 12 - 12 16 - 14 12 - 7
    9 - 12 17 - 19 21 - 17 14 - 17
    19 - 17 16 - 14 11 - 14 19 - 14
    12 - - 16 - 14 12 - - . . .`, `
    21 - - 21 - 19 16 - 12 16 - .
    17 - - 17 - 16 14 - 12 9 - .
    12 - 14 16 - 19 24 - 19 16 - .
    23 - 21 19 - 17 14 - - . . .
    21 - - 21 - 19 16 - 12 16 - .
    17 - 19 21 - 24 21 - 17 14 - 12
    11 - 14 19 - 23 26 - 23 19 - 14
    24 - - 19 - 16 12 - - . . .`),
  berlin: song({ bpm: 134, key: 57, beat: 'techno', lead: 'synth', a: '0m 8 3 10 0m 8 3 10', b: '5m 0m 10 0m 5m 3 10 7' }, `
    12 . . 12 . . 15 . 19 - . 17 . 15 . .
    20 . . 20 . . 19 . 15 - . 12 . . . .
    19 . . 19 . . 22 . 19 - . 15 . 14 . .
    17 . . 17 . . 14 . 10 - - . 14 . 17 .
    12 . . 12 . . 15 . 19 - . 17 . 15 . .
    20 . . 20 . . 19 . 15 - . 12 . . . .
    22 . . 22 . . 24 . 22 - . 19 . 15 . .
    17 . 19 . 17 . 14 . 10 . . . . . . .`, `
    24 - - - 20 - - - 17 - - - 20 . 24 .
    19 - - - - - 15 . 12 - - - . . . .
    22 - - - 17 - - - 14 - - - 17 . 22 .
    24 - - - - - 19 . 15 - - - . . . .
    24 - - - 20 - - - 17 - - - 20 . 24 .
    22 - - - 19 - - - 15 - - - 19 . 22 .
    26 - - - 22 - - - 17 . 22 . 26 . 29 .
    23 . 23 . 23 . 26 . 19 . . . . . . .`),
  bayern: song({ bpm: 132, key: 58, beat: 'polka', lead: 'accordion', a: '0 0 7 7 7 7 0 0', b: '5 5 0 0 7 7 0 0' }, `
    12 . 7 . 16 . 12 . 19 - . 16 12 . . .
    12 . 7 . 16 . 12 . 21 - . 19 16 . . .
    14 . 11 . 17 . 14 . 19 - . 17 14 . . .
    23 - . 21 19 . 17 . 14 - - . . . . .
    14 . 11 . 17 . 14 . 19 - . 17 14 . . .
    14 . 11 . 17 . 14 . 23 - . 21 19 . . .
    24 - . 23 24 . 19 . 16 . 19 . 24 . . .
    24 . 19 . 16 . 14 . 12 - - . . . . .`, `
    9 . 21 - . . 17 . 9 . 21 - . . 17 .
    21 . 17 . 14 . 17 . 12 - - . . . . .
    7 . 19 - . . 16 . 7 . 19 - . . 16 .
    19 . 16 . 12 . 16 . 7 - - . . . . .
    11 . 23 - . . 19 . 11 . 23 - . . 19 .
    26 . 23 . 19 . 23 . 17 - - . 14 . . .
    16 . 19 . 24 - . 19 . 16 . 19 28 - . .
    24 . 23 . 24 . . . 12 . . . . . . .`),
  nrw: song({ bpm: 150, key: 52, beat: 'rock', lead: 'guitar', a: '0m 3 10 5 0m 3 10 0m', b: '8 10 0m 0m 8 10 7 7' }, `
    12 . 12 . 15 . 17 . 19 - - . 17 . 15 .
    19 - . 15 . . 22 - - . 19 . . . . .
    17 . 17 . 14 . 17 . 22 - - . 17 . 14 .
    17 - . 21 . . 17 - - . . . . . . .
    12 . 12 . 15 . 17 . 19 - - . 17 . 15 .
    22 - . 19 . . 27 - - . 22 . . . . .
    26 . 26 . 22 . 26 . 29 - - . 26 . 22 .
    24 - - - 24 . 22 . 19 . . . . . . .`, `
    24 - - - - - 20 . 24 - - - 27 - . .
    26 - - - - - 22 . 17 - - - . . . .
    24 . 24 . 24 . 27 - . 24 . 19 . 15 . .
    19 . 19 . 19 . 22 - . 19 . 15 . 12 . .
    24 - - - - - 20 . 24 - - - 27 - . .
    29 - - - - - 26 . 22 - - - . . . .
    23 . 23 . 26 . 23 . 19 . 19 . 23 . 19 .
    31 - - - 29 . 26 . 23 . . . . . . .`),
  hamburg2: song({ bpm: 130, key: 60, beat: 'polka', lead: 'brass', a: '0 9m 5 7 0 9m 7 0', b: '5 0 7 9m 5 0 7 0' }, `
    12 - . 7 . 12 . 14 16 - . 14 . 12 . .
    12 - . 9 . 12 . 14 16 - 19 . 16 . . .
    17 - . 16 . 14 . 12 21 - . 19 . 17 . .
    14 - . 16 . 14 . 11 7 - - . . . . .
    12 - . 7 . 12 . 14 16 - . 14 . 12 . .
    12 - . 9 . 12 . 14 16 - 19 . 21 . . .
    19 . 19 . 17 . 16 . 14 - . 11 . 14 . .
    12 - . 12 . 7 . . 12 - - - . . . .`, `
    21 - - - 17 - . . 21 . 21 . 24 - . .
    19 - - - 16 - . . 12 - - - . . . .
    19 . 19 . 23 . 19 . 26 - . 23 . 19 . .
    24 - - - 21 - . . 16 - - - . . . .
    21 - - - 17 - . . 21 . 21 . 24 - . .
    19 - - - 16 - . . 24 - - - . . . .
    23 . 21 . 19 . 17 . 14 . 16 . 17 . 11 .
    12 . . 12 . . 7 . 12 - . . . . . .`),
  hamburg3: song({ bpm: 128, key: 57, beat: 'techno', lead: 'guitar', a: '0m 0m 8 10 0m 5m 7 0m', b: '8 10 3 0m 8 10 7 7' }, `
    12 . . 7 . . 10 . 12 . . 15 . 12 . .
    12 . . 7 . . 10 . 12 . 15 . 17 . 15 .
    20 - . 19 . 17 . . 15 - . 12 . . . .
    17 - . 15 . 14 . . 10 - . 14 . 17 . .
    19 . . 15 . . 17 . 19 . . 22 . 19 . .
    20 - . 17 . . 12 . 17 - . 15 . 12 . .
    14 . . 14 . 17 . . 19 - . 17 . 14 . .
    12 . . 15 . . 10 . 12 - - . . . . .`, `
    24 - - - . . 20 . 24 - . 27 . 24 . .
    22 - - - . . 17 . 22 - . 26 . 22 . .
    22 - - - . . 19 . 27 - . 26 . 22 . .
    24 - - - . . 19 . 15 - - - . . . .
    24 - - - . . 20 . 24 - . 27 . 24 . .
    22 - - - . . 26 . 29 - . 26 . 22 . .
    26 . 26 . 23 . 23 . 19 . 19 . 23 . 19 .
    23 . . 23 . . 26 . 31 - - . . . . .`),
  sachsen: song({ bpm: 124, key: 62, steps: 12, beat: 'shanty', lead: 'brass', a: '0 7 9m 5 0 5 7 0', b: '5 0 7 9m 5 0 7 7' }, `
    12 . 16 19 - . 16 . 12 16 - .
    14 . 19 23 - . 19 . 14 11 - .
    12 . 16 21 - . 16 . 12 9 - .
    17 . 14 12 - . 9 . 12 17 - .
    12 . 16 19 - . 16 . 12 16 - .
    21 - 19 17 - 16 17 - 12 9 - .
    11 . 14 19 - . 14 - 16 17 - 14
    12 - - 7 - . 12 - - . . .`, `
    21 - - 17 - . 21 - 19 17 - .
    19 - - 16 - . 12 - - 16 - .
    14 - 16 17 - 19 23 - 21 19 - .
    21 - - 16 - . 12 - - . . .
    24 - - 21 - . 17 - 19 21 - .
    19 - - 16 - . 24 - - 19 - .
    23 - 21 19 - 17 14 - 16 17 - .
    19 . 19 19 . 23 26 - - . . .`),
  hessen: song({ bpm: 136, key: 59, beat: 'pop', lead: 'synth', a: '9m 5 0 7 9m 5 7 0', b: '5 7 9m 0 5 7 4m 7' }, `
    16 . 16 . . 14 . 12 16 - . 14 . 12 . .
    17 . 17 . . 16 . 14 12 - . 9 . 12 . .
    16 . 16 . . 14 . 16 19 - . 16 . 12 . .
    14 - . 11 . 14 . 16 14 - - - . . . .
    16 . 16 . . 14 . 12 21 - . 19 . 16 . .
    21 . 21 . . 19 . 17 17 - . 16 . 12 . .
    14 . 14 . . 16 . 17 19 - . 17 . 14 . .
    12 - . 16 . 12 . . 12 - - . . . . .`, `
    21 - - . 24 - . . 21 - - . 17 . . .
    23 - - . 26 - . . 23 - - . 19 . . .
    24 - . 21 . 16 . . 21 - . 16 . 12 . .
    19 - . 16 . 12 . . 24 - - - . . . .
    21 - - . 24 - . . 21 - - . 17 . . .
    23 - - . 26 - . . 23 - - . 19 . . .
    23 . 19 . 16 . 19 . 23 . 26 . 23 . . .
    26 . 23 . 19 . 23 . 26 - - - . . . .`),
  bw: song({ bpm: 126, key: 60, beat: 'polka', lead: 'accordion', a: '0 0 5 0 7 0 7 0', b: '0 7 7 0 5 0 7 0' }, `
    12 . 16 . 19 . 16 . 12 . 16 . 19 - . .
    16 . 19 . 24 . 19 . 16 - . . . . . .
    17 . 21 . 24 . 21 . 17 . 21 . 24 - . .
    19 . 16 . 12 . 16 . 19 - . . . . . .
    14 . 17 . 19 . 17 . 14 . 17 . 19 - . .
    12 . 16 . 19 . 21 . 19 - . 16 . . . .
    14 . 14 . 16 . 17 . 19 . 17 . 14 . 11 .
    12 . . 12 . . 16 . 12 - - . . . . .`, `
    24 - . 23 . 21 . 19 16 - . 17 . 19 . .
    23 - . 21 . 19 . 17 14 - . . . . . .
    23 - . 21 . 19 . 17 14 - . 16 . 17 . .
    19 - . 16 . 12 . . 16 - . . . . . .
    21 . 21 . 24 . 21 . 17 . 17 . 21 - . .
    19 . 19 . 24 . 19 . 16 . 16 . 19 - . .
    23 . 21 . 19 . 17 . 14 . 16 . 17 . 11 .
    12 . 16 . 19 . . . 24 - . . . . . .`),
  sh: song({ bpm: 132, key: 57, steps: 12, beat: 'shanty', lead: 'accordion', a: '0m 10 0m 7m 0m 10 7m 0m', b: '3 10 0m 7m 3 10 7m 0m' }, `
    12 - 7 12 - 14 15 - 14 12 - .
    14 - 10 14 - 15 17 - 14 10 - .
    12 - 7 12 - 14 15 - 17 19 - .
    19 - 17 14 - 12 10 - - . . .
    12 - 7 12 - 14 15 - 14 12 - .
    14 - 10 14 - 15 17 - 19 22 - .
    22 - 19 17 - 14 14 - 12 10 - .
    12 - - 12 - 10 12 - - . . .`, `
    22 - 22 19 - 15 22 - 24 22 - .
    22 - 20 17 - 14 14 - 15 17 - .
    19 - 19 15 - 12 19 - 20 19 - .
    17 - 15 14 - 10 14 - - . . .
    22 - 22 19 - 15 27 - 24 22 - .
    26 - 24 22 - 17 22 - 20 17 - .
    19 - 17 14 - 15 17 - 14 10 - .
    12 - 12 15 - 14 12 - - . . .`),
};
export const BARS = 24;
// Takt n des Liedes: Melodie, Akkord und ob die zweite Stimme mitspielt
export function bar(s, n) {
  const k = n % BARS, B = k >= 16, i = k % 8, c = (B ? s.b : s.a)[i], root = parseInt(c);
  return { line: (B ? s.B : s.A)[i], root, tri: [0, c.endsWith('m') ? 3 : 4, 7], i, B, two: k >= 8 };
}
// Zweite Stimme: der nächste Akkordton mindestens eine Terz tiefer
export function under(n, root, tri) { for (let k = n - 3; k > n - 12; k--) if (tri.includes((((k - root) % 12) + 12) % 12)) return k; return n - 12; }

// Klangfarben der Melodie: [Welle, Verstimmung in Cent, Lautstärke], Filter öffnet sich beim Anschlag
const LEADS = {
  brass: { osc: [['sawtooth', -6, .5], ['sawtooth', 7, .5], ['square', 0, .25]], cut: 5.5, vib: 10, vol: .34 },
  accordion: { osc: [['sawtooth', -9, .42], ['sawtooth', 9, .42], ['square', 1200, .12]], cut: 6, vib: 7, vol: .42 },
  synth: { osc: [['sawtooth', -11, .5], ['sawtooth', 11, .5], ['square', -1200, .3]], cut: 7, vib: 6, vol: .32 },
  guitar: { osc: [['sawtooth', -4, .6], ['square', 5, .4]], cut: 5, vib: 16, vol: .3, drive: true },
};

export class Band {
  constructor(c, out) {
    this.c = c; this.out = c.createGain(); this.out.gain.value = .8; this.out.connect(out);
    const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.echo = c.createDelay(1); const back = c.createGain(), wet = c.createGain(), soft = c.createBiquadFilter(); back.gain.value = .32; wet.gain.value = .26; soft.type = 'lowpass'; soft.frequency.value = 2600;
    this.echo.connect(soft); soft.connect(back); back.connect(this.echo); soft.connect(wet); wet.connect(this.out);
    const curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 5) * .6;
    this.drive = c.createWaveShaper(); this.drive.curve = curve; const cab = c.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3400; const dg = c.createGain(); dg.gain.value = .2; this.drive.connect(cab); cab.connect(dg); dg.connect(this.out);
  }
  load(s, fast) { this.s = s; this.key = s.key + (fast ? 2 : 0); this.len = 60 / (s.bpm * (fast ? 1.14 : 1)) / (s.steps / 4); this.echo.delayTime.value = Math.min(1, this.len * 3); this.i = 0; }
  // Ein Ton mit Anschlag, Halten und Ausklang
  note(f, t, len, vol, osc, { cut = 0, vib = 0, to = this.out, attack = .008, slide = 0 } = {}) {
    const c = this.c, g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.linearRampToValueAtTime(vol * .72, t + Math.max(attack + .01, len * .75)); g.gain.linearRampToValueAtTime(0, t + len);
    let dest = g; if (cut) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 1.2; l.frequency.setValueAtTime(Math.min(15000, f * cut * 1.6), t); l.frequency.exponentialRampToValueAtTime(Math.min(12000, f * cut * .7), t + len); l.connect(g); dest = l; }
    let lfo; if (vib && len > .3) { lfo = c.createOscillator(); lfo.frequency.value = 5.6; const d = c.createGain(); d.gain.setValueAtTime(0, t + .14); d.gain.linearRampToValueAtTime(vib, t + .34); lfo.connect(d); lfo.start(t); lfo.stop(t + len); lfo.d = d; }
    for (const [type, cents, v] of osc) { const o = c.createOscillator(), a = c.createGain(); o.type = type; o.detune.value = cents; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); if (lfo) lfo.d.connect(o.detune); a.gain.value = v; o.connect(a); a.connect(dest); o.start(t); o.stop(t + len + .02); }
    for (const q of [].concat(to)) g.connect(q);
  }
  hiss(t, len, vol, freq, type = 'highpass') { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * .4); s.stop(t + len); }
  kick(t, v = .6) { this.note(150, t, .17, v, [['sine', 0, 1]], { attack: .002, slide: 44 }); this.hiss(t, .012, v * .3, 3000); }
  snare(t, v = .34) { this.hiss(t, .15, v, 1700); this.note(210, t, .08, v * .8, [['triangle', 0, 1]], { attack: .002, slide: 150 }); }
  clap(t, v = .4) { for (const d of [0, .012, .024]) this.hiss(t + d, d === .024 ? .14 : .02, v, 1300, 'bandpass'); }
  hat(t, v = .1, open = false) { this.hiss(t, open ? .16 : .035, v, 8200); }
  tom(t, f) { this.note(f, t, .2, .5, [['sine', 0, 1]], { attack: .002, slide: f * .55 }); }
  // Spielt den nächsten Schritt zur Zeit t
  step(t) {
    const s = this.s, i = this.i % s.steps, n = Math.floor(this.i / s.steps), b = bar(s, n), { len, key } = this, root = key + b.root, low = root - 24 + (root - 24 < 33 ? 12 : 0); this.i++;
    const bass = (k, l, osc = [['sawtooth', 0, .7], ['square', -1200, .3]], v = .3, cut = 5) => this.note(hz(low + k), t, len * l, v, osc, { cut });
    const chord = (l, v, osc = [['sawtooth', 0, 1]], cut = 4, up = 0) => b.tri.forEach(k => this.note(hz(root + k + up - (root - key > 6 ? 12 : 0)), t, len * l, v, osc, { cut }));
    const tuba = [['triangle', 0, 1], ['sine', 0, .5]], reed = [['sawtooth', -8, .5], ['sawtooth', 8, .5]];
    const fill = b.i === 7 && i >= s.steps * .75, beat = s.beat, T = [0, b.tri[1], 7, 12];
    if (i === 0 && b.i === 0) this.hiss(t, 1.1, .2, 5200);
    if (fill) { const k = i - s.steps * .75; if (beat === 'techno') this.snare(t, .12 + k * .06); else if (s.steps === 12 || k % 2 === 0 || beat === 'rock') { this.snare(t, .2); this.tom(t, 230 - k * 34); } }
    if (beat === 'pop') {
      if ([0, 6, 8].includes(i)) this.kick(t); if (i % 8 === 4 && !fill) { this.snare(t); this.clap(t, .22); } if (i % 2 === 0) this.hat(t, i % 4 ? .13 : .07, i === 14);
      if ([0, 3, 6, 8, 11, 14].includes(i)) bass(i === 6 || i === 14 ? 12 : 0, 1.8); if ([2, 6, 10, 14].includes(i)) chord(1.3, .05);
      if (b.two) this.note(hz(key + b.root + 12 + T[[0, 2, 1, 3][i % 4]]), t, len * .9, .035, [['square', 0, 1]], { to: [this.out, this.echo] });
    } else if (beat === 'shanty') {
      if (i % 6 === 0) { this.kick(t); bass(i ? -5 : 0, 2.6, tuba, .32, 0); } if (i % 6 === 3 && !fill) { this.snare(t, .24); this.clap(t, .2); } if (i % 3 === 0) this.hat(t, .06); if (i % 3 === 2) { this.hat(t, .1); chord(.9, .09, reed, 5); } if (i % 6 === 3) chord(1.3, .09, reed, 5);
    } else if (beat === 'techno') {
      if (i % 4 === 0) this.kick(t, .68); else bass(i % 4 === 3 ? 12 : 0, .95, [['sawtooth', 0, .8], ['square', 0, .3]], .3, b.B ? 9 : 5); if (i % 4 === 2) this.hat(t, .17, true); else this.hat(t, .045); if (i % 8 === 4) this.clap(t);
      if ([3, 6, 11, 14].includes(i)) chord(1, .06, reed, 6); if (b.two) this.note(hz(root + 12 + T[(i * 3) % 4]), t, len * .7, .035, [['square', 0, 1]], { to: [this.out, this.echo] });
    } else if (beat === 'polka') {
      if (i % 4 === 0) { this.kick(t, .5); bass(i % 8 ? -5 : 0, 2.2, tuba, .34, 0); } if (i % 4 === 2 && !fill) { chord(1.3, .11, reed, 5); this.snare(t, .16); this.hat(t, .1); } if (i % 8 === 7 && b.B) this.hat(t, .08);
    } else {
      if ([0, 3, 8, 10].includes(i)) this.kick(t); if (i % 8 === 4 && !fill) this.snare(t, .42); if (i % 2 === 0) this.hat(t, .1, b.B && i % 4 === 0); if (i % 2 === 0) bass(0, 1.8);
      const hit = b.B ? i % 8 === 0 : [0, 3, 6, 10, 12].includes(i); if (hit) for (const k of [0, 7, 12]) this.note(hz(root - 12 + k), t, len * (b.B ? 7.4 : 2), .16, [['sawtooth', 0, 1]], { to: this.drive });
    }
    const m = b.line[i]; if (m === '.' || m === '-') return; let l = 1; while (b.line[i + l] === '-') l++;
    const L = LEADS[s.lead], d = len * (l + .55), o = { cut: L.cut, vib: L.vib, to: [this.out, this.echo] };
    this.note(hz(key + +m), t, d, L.vol, L.osc, o); if (b.two) this.note(hz(key + under(+m, b.root, b.tri)), t, d, L.vol * .5, L.osc, o); if (b.B) this.note(hz(key + +m + 12), t, d, L.vol * .16, [['triangle', 0, 1]], o);
  }
}
