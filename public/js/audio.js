// Geräusche entstehen komplett im Code, die Musik spielt music.js.
import { SONGS, Band, hz as N } from './music.js';
export class Sound {
  constructor(cfg) { this.cfg = cfg; }
  start() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; } const c = this.c = new AudioContext(); const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    this.fx = c.createGain(); this.mus = c.createGain(); this.fx.connect(comp); this.mus.connect(comp); const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const e = this.eng = { g: c.createGain(), f: c.createBiquadFilter(), a: c.createOscillator(), b: c.createOscillator() }; e.a.type = 'sawtooth'; e.b.type = 'square'; e.f.type = 'lowpass'; e.f.frequency.value = 500; e.g.gain.value = 0; e.a.connect(e.f); e.b.connect(e.f); e.f.connect(e.g); e.g.connect(this.fx); e.a.start(); e.b.start();
    const s = this.skid = { g: c.createGain(), s: c.createBufferSource(), f: c.createBiquadFilter() }; s.s.buffer = n; s.s.loop = true; s.f.type = 'bandpass'; s.f.frequency.value = 1500; s.f.Q.value = 3; s.g.gain.value = 0; s.s.connect(s.f); s.f.connect(s.g); s.g.connect(this.fx); s.s.start(); this.band = new Band(c, this.mus); this.volumes(); setInterval(() => this.sched(), 60); if (this.want) this.song(this.want);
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
// Kiste: dumpfer Plopp, Glasklirren, dann drei Töne, die wie eine Frage offen nach oben gehen
      box: () => { T(260, t, .09, .3 * v, 'sine', this.fx, 90); H(t, .05, .3 * v, 2200); for (let i = 0; i < 7; i++) { const a = t + .015 + i * .028 + Math.random() * .02; T(2300 + Math.random() * 3200, a, .1, .055 * v, 'sine'); H(a, .05, .07 * v, 6500); } [[62, 0], [69, .07], [68, .15], [74, .22]].forEach(([n, d]) => { T(N(n + 12), t + .05 + d, d > .2 ? .26 : .08, .13 * v, 'triangle'); T(N(n + 24), t + .05 + d, .07, .035 * v, 'square'); }); }, item: () => { T(N(79), t, .09, .2); T(N(84), t + .09, .16, .2); }, use: () => { T(600, t, .16, .18 * v, 'triangle', this.fx, 240); H(t, .12, .15 * v, 2500); },
      hit: () => { H(t, .3, .5 * v, 500, 'lowpass'); T(420, t, .5, .22 * v, 'sawtooth', this.fx, 70); }, slam: () => { H(t, .5, .8 * v, 240, 'lowpass'); T(70, t, .4, .5 * v, 'sine', this.fx, 32); T(1900, t, .1, .06 * v); },
      flash: () => { T(2400, t, .06, .2 * v); H(t + .04, .3, .3 * v, 3000); }, bug: () => { for (let i = 0; i < 2; i++) this.tone(168 + i * 5, t, 1.5, .1 * v, 'sawtooth', this.fx, 205 + i * 6); for (let i = 0; i < 22; i++) this.hiss(t + i * .062, .03, .05 * v, 1500, 'bandpass'); }, splash: () => H(t, .8, .5 * v, 900, 'bandpass'), lap: () => [0, 4, 7].forEach((n, i) => T(N(76 + n), t + i * .08, .14, .2)), last: () => [0, 0, 7, 7, 12].forEach((n, i) => T(N(74 + n), t + i * .1, .12, .22)),
      win: () => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => T(N(67 + n), t + i * .12, .2, .24)), end: () => [7, 5, 4, 0].forEach((n, i) => T(N(62 + n), t + i * .18, .24, .2, 'triangle')), zwerg: () => [0, 1, 2, 3].forEach(i => T(620 + (i % 2) * 180 - i * 30, t + i * .085, .07, .14 * v, 'triangle', this.fx, 420)), schritt: () => { T(210, t, .035, .1 * v, 'sine', this.fx, 90); H(t, .03, .08 * v, 1800, 'bandpass'); },
      tick: () => { T(2100, t, .025, .1 * v, 'sine'); H(t, .02, .12 * v, 3200, 'bandpass'); }, tack: () => { T(1500, t, .025, .1 * v, 'sine'); H(t, .02, .12 * v, 2200, 'bandpass'); }, gib: () => { T(784, t, .16, .2 * v, 'triangle'); T(622, t + .17, .24, .2 * v, 'triangle'); },
      knall: () => { H(t, .9, .9 * v, 320, 'lowpass'); H(t, .25, .5 * v, 1800); T(95, t, .6, .6 * v, 'sine', this.fx, 28); for (let i = 0; i < 8; i++) T(700 + Math.random() * 1600, t + .05 + Math.random() * .3, .12, .06 * v, 'triangle', this.fx, 300); }, wirr: () => { T(520, t, .22, .2 * v, 'triangle', this.fx, 260); T(260, t + .2, .3, .2 * v, 'triangle', this.fx, 540); H(t, .08, .3 * v, 900, 'bandpass'); },
      zettel: () => { for (let i = 0; i < 9; i++) H(t + i * .11, .06, .12 * v, 2600 + (i % 3) * 700, 'bandpass'); T(988, t, .12, .12 * v, 'triangle'); T(988, t + .16, .12, .12 * v, 'triangle'); }, stempel: () => { H(t, .1, .7 * v, 500, 'lowpass'); T(130, t, .14, .5 * v, 'sine', this.fx, 60); H(t + .1, .16, .2 * v, 3000); },
      up: () => T(N(81), t, .07, .12, 'triangle'), down: () => T(N(69), t, .08, .12, 'triangle'), roul: () => T(900 + Math.random() * 500, t, .035, .08),
    })[name]?.();
  }
  engine(v, boost, drift, on) { if (!this.c) return; const t = this.c.currentTime, e = this.eng, f = 52 + v * 4.6 + (boost ? 45 : 0); e.a.frequency.setTargetAtTime(f, t, .05); e.b.frequency.setTargetAtTime(f * .502, t, .05); e.f.frequency.setTargetAtTime(320 + v * 32 + (boost ? 500 : 0), t, .08); e.g.gain.setTargetAtTime(on ? .085 + v * .0012 : 0, t, .08); this.skid.g.gain.setTargetAtTime(on && drift ? .13 : 0, t, .05); }
  song(name, fast = false) { this.want = name; if (!this.c || this.now === name && !fast) return; this.now = name; this.sg = SONGS[name]; if (this.sg) this.band.load(this.sg, fast); this.at = this.c.currentTime + .12; }
  sched() {
    const c = this.c; if (!this.sg || c.state !== 'running') return; if (this.at < c.currentTime - .3) this.at = c.currentTime + .05;
    while (this.at < c.currentTime + .22) { this.band.step(this.at); this.at += this.band.len; }
  }
}
