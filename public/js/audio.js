// Sound und Musik entstehen komplett im Code. Jedes Bundesland hat seine eigene Melodie.
const N = n => 440 * 2 ** ((n - 69) / 12);
// Melodie: Halbtöne über dem Grundton, "." = Pause, "-" = halten. Akkorde: Grundton-Versatz je Takt, m = Moll
const SONGS = {
  menu: { bpm: 112, key: 60, beat: 'pop', chords: ['0', '9m', '5', '7'], lead: ['4 - 7 . 9 - 7 . 4 - 2 . 0 . 2 .', '4 - 7 . 12 - 11 . 9 - . . 7 . 4 .', '5 - 9 . 12 - 9 . 7 - 5 . 4 . 5 .', '7 - . 2 4 - 5 . 7 - 11 . 14 - . .'], tone: 'square' },
  hamburg: { bpm: 126, key: 57, beat: 'shanty', chords: ['0m', '0m', '10', '0m', '3', '10', '8', '7'], lead: ['0 - . 3 7 - 7 . 8 . 7 . 5 . 3 .', '7 - . 5 3 - 2 . 0 - - . . . 7 .', '10 - . 9 10 - 14 . 12 . 10 . 9 . 5 .', '7 - . 8 7 . 5 . 3 - - . . . 2 .', '3 - . 7 10 - 12 . 15 . 14 . 12 . 10 .', '14 - . 12 10 - 5 . 9 - . . 10 . . .', '12 - . 10 8 - 12 . 15 - . . 14 . 12 .', '11 - . 12 14 - . . 11 - 7 . 5 . 2 .'], tone: 'sawtooth' },
  berlin: { bpm: 134, key: 53, beat: 'techno', chords: ['0m', '0m', '8', '10'], lead: ['12 . . 12 . . 15 . 12 . . 10 . . 7 .', '12 . . 12 . . 15 . 17 . 15 . 12 . 10 .', '8 . 12 . 15 . 20 . 19 . 15 . 12 . 15 .', '10 . 14 . 17 . 22 . 20 . 17 . 14 . 10 .'], tone: 'sawtooth' },
  bayern: { bpm: 132, key: 60, beat: 'polka', chords: ['0', '0', '7', '7', '7', '7', '0', '0'], lead: ['7 . 12 . 16 - 12 . 7 . 12 . 16 - . .', '19 . 16 . 12 . 16 . 19 - - . 16 . . .', '14 . 11 . 7 - 11 . 14 . 17 . 19 - . .', '17 . 14 . 11 . 14 . 17 - - . 14 . . .', '7 . 11 . 14 - 11 . 7 . 11 . 14 - . .', '17 . 16 . 14 . 11 . 14 - 17 . 19 . 17 .', '16 . 12 . 7 - 12 . 16 . 19 . 24 - . .', '19 . 16 . 14 . 11 . 12 - - . . . . .'], tone: 'triangle' },
  nrw: { bpm: 148, key: 52, beat: 'rock', chords: ['0m', '0m', '3', '5', '0m', '0m', '10', '7'], lead: ['12 - 12 . 15 . 12 . 17 - 15 . 12 . 10 .', '12 - . . 7 . 10 . 12 - - . . . . .', '15 - 15 . 19 . 15 . 22 - 19 . 15 . 14 .', '17 - 17 . 21 . 17 . 24 - 21 . 19 . 17 .', '19 - 19 . 17 . 15 . 12 - 15 . 17 . 19 .', '22 - . . 19 . 17 . 19 - - . . . . .', '17 - 14 . 10 . 14 . 17 - 22 . 21 . 17 .', '19 - . 18 17 . 15 . 14 - 11 . 14 . 11 .'], tone: 'square' },
};
export class Sound {
  constructor(cfg) { this.cfg = cfg; }
  start() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; } const c = this.c = new AudioContext(); const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    this.fx = c.createGain(); this.mus = c.createGain(); this.fx.connect(comp); this.mus.connect(comp); const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const e = this.eng = { g: c.createGain(), f: c.createBiquadFilter(), a: c.createOscillator(), b: c.createOscillator() }; e.a.type = 'sawtooth'; e.b.type = 'square'; e.f.type = 'lowpass'; e.f.frequency.value = 500; e.g.gain.value = 0; e.a.connect(e.f); e.b.connect(e.f); e.f.connect(e.g); e.g.connect(this.fx); e.a.start(); e.b.start();
    const s = this.skid = { g: c.createGain(), s: c.createBufferSource(), f: c.createBiquadFilter() }; s.s.buffer = n; s.s.loop = true; s.f.type = 'bandpass'; s.f.frequency.value = 1500; s.f.Q.value = 3; s.g.gain.value = 0; s.s.connect(s.f); s.f.connect(s.g); s.g.connect(this.fx); s.s.start(); this.volumes(); setInterval(() => this.sched(), 60); if (this.want) this.song(this.want);
  }
  volumes() { if (!this.c) return; this.fx.gain.value = this.cfg.sfx * .9; this.mus.gain.value = this.cfg.music * .42; }
  tone(f, t, len, vol, type = 'square', to = this.fx, slide = 0) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.setValueAtTime(vol * .8, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02); }
  hiss(t, len, vol, freq, type = 'highpass', to = this.fx) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * .4); s.stop(t + len); }
  play(name, v = 1) {
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime + .005, T = (...a) => this.tone(...a), H = (...a) => this.hiss(...a);
    ({
      move: () => T(520, t, .05, .1, 'triangle'), ok: () => { T(520, t, .07, .16, 'triangle'); T(784, t + .06, .12, .16, 'triangle'); }, back: () => T(420, t, .1, .14, 'triangle', this.fx, 260),
      count: () => T(440, t, .22, .28), go: () => { T(880, t, .55, .3); T(1320, t, .55, .12); },
      hop: () => T(300, t, .1, .12 * v, 'triangle', this.fx, 520), charge: () => T(700 + 260 * v, t, .1, .13, 'square', this.fx, 1100 + 260 * v), boost: () => { H(t, .55, .3 * v, 700, 'bandpass'); T(180, t, .45, .2 * v, 'sawtooth', this.fx, 620); },
      box: () => [0, 4, 7, 12].forEach((n, i) => T(N(72 + n), t + i * .045, .09, .14 * v, 'triangle')), item: () => { T(N(79), t, .09, .2); T(N(84), t + .09, .16, .2); }, use: () => { T(600, t, .16, .18 * v, 'triangle', this.fx, 240); H(t, .12, .15 * v, 2500); },
      hit: () => { H(t, .3, .5 * v, 500, 'lowpass'); T(420, t, .5, .22 * v, 'sawtooth', this.fx, 70); }, slam: () => { H(t, .5, .8 * v, 240, 'lowpass'); T(70, t, .4, .5 * v, 'sine', this.fx, 32); T(1900, t, .1, .06 * v); },
      flash: () => { T(2400, t, .06, .2 * v); H(t + .04, .3, .3 * v, 3000); }, splash: () => H(t, .8, .5 * v, 900, 'bandpass'), lap: () => [0, 4, 7].forEach((n, i) => T(N(76 + n), t + i * .08, .14, .2)), last: () => [0, 0, 7, 7, 12].forEach((n, i) => T(N(74 + n), t + i * .1, .12, .22)),
      win: () => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => T(N(67 + n), t + i * .12, .2, .24)), end: () => [7, 5, 4, 0].forEach((n, i) => T(N(62 + n), t + i * .18, .24, .2, 'triangle')), up: () => T(N(81), t, .07, .12, 'triangle'), down: () => T(N(69), t, .08, .12, 'triangle'), roul: () => T(900 + Math.random() * 500, t, .035, .08),
    })[name]?.();
  }
  engine(v, boost, drift, on) { if (!this.c) return; const t = this.c.currentTime, e = this.eng, f = 52 + v * 4.6 + (boost ? 45 : 0); e.a.frequency.setTargetAtTime(f, t, .05); e.b.frequency.setTargetAtTime(f * .502, t, .05); e.f.frequency.setTargetAtTime(320 + v * 32 + (boost ? 500 : 0), t, .08); e.g.gain.setTargetAtTime(on ? .085 + v * .0012 : 0, t, .08); this.skid.g.gain.setTargetAtTime(on && drift ? .13 : 0, t, .05); }
  song(name, fast = false) { this.want = name; if (!this.c) return; if (this.now === name && !fast) return; this.now = name; const s = SONGS[name]; this.sg = s && { ...s, bpm: s.bpm * (fast ? 1.14 : 1), lead: s.lead.map(l => l.split(' ')) }; this.i = 0; this.at = this.c.currentTime + .12; }
  sched() {
    const s = this.sg, c = this.c; if (!s || c.state !== 'running') return; if (this.at < c.currentTime - .3) this.at = c.currentTime + .05; const len = 60 / s.bpm / 4, M = this.mus;
    while (this.at < c.currentTime + .22) {
      const t = this.at, i = this.i % 16, bar = Math.floor(this.i / 16), rep = Math.floor(bar / s.chords.length), ch = s.chords[bar % s.chords.length], root = s.key + parseInt(ch), minor = ch.endsWith('m'), tri = [0, minor ? 3 : 4, 7], L = s.lead[bar % s.lead.length], B = s.beat;
      const kick = () => { this.tone(130, t, .14, .8, 'sine', M, 42); }, snare = () => { this.hiss(t, .13, .4, 1500, 'highpass', M); this.tone(190, t, .07, .25, 'triangle', M); }, hat = (v = .13) => this.hiss(t, .04, v, 7500, 'highpass', M), bass = (n, l = 1.7) => this.tone(N(root - 24 + n), t, len * l, .4, B === 'polka' || B === 'shanty' ? 'triangle' : 'sawtooth', M), chord = (l = 1, v = .09, ty = 'sawtooth') => tri.forEach(n => this.tone(N(root + n), t, len * l, v, ty, M));
      if (B === 'polka') { if (i % 8 === 0) bass(0, 2.4); if (i % 8 === 4) bass(-5, 2.4); if (i % 4 === 2) { chord(1.3, .12, 'square'); hat(.2); } if (i % 4 === 0) kick(); }
      else if (B === 'shanty') { if (i % 8 === 0) { kick(); bass(0, 3); } if (i % 8 === 4) { snare(); bass(7 - 12, 3); } if (i % 4 === 2) chord(1.6, .08); if (i % 2 === 0) hat(.08); }
      else if (B === 'techno') { if (i % 4 === 0) kick(); else bass(i % 4 === 3 ? 12 : 0, .9); if (i % 4 === 2) hat(.22); if (i % 8 === 4) snare(); if ([3, 6, 11, 14].includes(i)) chord(.9, .07); }
      else if (B === 'rock') { if ([0, 6, 8].includes(i)) kick(); if (i % 8 === 4) snare(); if (i % 2 === 0) { hat(.14); bass(0); } if (i % 4 === 0) chord(3, .07); if (i % 4 === 3) this.tone(N(root - 5), t, len, .1, 'sawtooth', M); }
      else { if (i % 8 === 0 || i === 10) kick(); if (i % 8 === 4) snare(); if (i % 2 === 0) hat(.09); if ([0, 6, 8, 14].includes(i)) bass(0); if (i % 4 === 2) chord(1.2, .07, 'triangle'); }
      const n = L[i]; if (n !== '.' && n !== '-' && n !== undefined) { let l = 1; while (L[i + l] === '-') l++; const f = s.key + +n + (rep % 2 && B !== 'polka' ? 12 : 0) + (B === 'polka' || B === 'pop' ? 0 : 12); this.tone(N(f), t, len * (l + .6), .19, s.tone, M); if (B === 'polka' || B === 'shanty') this.tone(N(f) * 1.006, t, len * (l + .6), .1, 'sawtooth', M); }
      this.at += len; this.i++;
    }
  }
}
