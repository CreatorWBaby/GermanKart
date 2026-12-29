// Zwei eigene Stücke, hier geschrieben und im Browser ausgerechnet: "Dom" (Kölner Dom, fröhlicher Marsch) und "Drachenfels" (Rhein, Moll im Sechsachteltakt).
// Noten: Name mit Oktave und Länge in Achteln, z. B. "fis5:2". "-" ist eine Pause.
const STUFE = { c: 0, cis: 1, des: 1, d: 2, dis: 3, es: 3, e: 4, f: 5, fis: 6, ges: 6, g: 7, gis: 8, as: 8, a: 9, ais: 10, b: 10, h: 11 };
const midi = n => { const m = /^([a-z]+)(\d)$/.exec(n); return STUFE[m[1]] + 12 * (+m[2] + 1); }, hz = m => 440 * 2 ** ((m - 69) / 12);
const lies = t => t.trim().split(/[\s|]+/).map(x => { const [n, l = '1'] = x.split(':'); return [n === '-' ? null : midi(n), +l]; });
const AKKORD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10] }, akkord = s => { const [, g, a] = /^([A-Z](?:is|es|s)?)(.*)$/.exec(s); return [STUFE[g.toLowerCase()], AKKORD[a]]; };

const LIEDER = {
  Dom: {
    achtel: 60 / 146 / 2, takt: 8, teile: {
      A: { ak: 'D G A D Hm Em A7 D', mel: 'fis5:1 a5:1 d6:2 cis6:1 h5:1 a5:2 | h5:1 a5:1 g5:2 h5:1 d6:1 h5:2 | a5:1 g5:1 e5:2 g5:1 a5:1 cis6:2 | d6:2 a5:1 fis5:1 a5:3 -:1 | d6:1 cis6:1 h5:2 fis5:1 h5:1 d6:2 | e6:1 d6:1 h5:2 g5:1 h5:1 e6:2 | cis6:1 h5:1 a5:2 g5:1 fis5:1 e5:2 | d5:2 fis5:1 a5:1 d6:3 -:1' },
      B: { ak: 'G D A7 D G D E7 A7', mel: 'h5:3 d6:1 h5:2 g5:2 | a5:3 d6:1 a5:2 fis5:2 | e5:1 fis5:1 g5:1 a5:1 h5:2 cis6:2 | d6:4 a5:2 -:2 | h5:3 d6:1 g6:2 d6:2 | fis6:3 e6:1 d6:2 a5:2 | gis5:1 a5:1 h5:1 cis6:1 d6:2 h5:2 | a5:2 cis6:2 e6:2 -:2' },
      C: { ak: 'G C D7 G Em Am D7 G', mel: 'd5:2 g5:3 h5:1 d6:2 | c6:2 e6:3 d6:1 c6:2 | h5:1 c6:1 a5:3 fis5:1 a5:2 | g5:2 h5:2 d6:4 | e6:2 h5:3 g5:1 h5:2 | c6:2 a5:3 e5:1 a5:2 | fis5:1 g5:1 a5:2 c6:2 fis5:2 | g5:5 -:3' } },
    form: 'A A B A C C B A', schlag: 'marsch', leit: { A: 'trompete', B: 'akkordeon', C: 'akkordeon' }
  },
  Drachenfels: {
    achtel: 60 / 104 / 3, takt: 6, teile: {
      A: { ak: 'Dm B C Dm Dm Gm A7 Dm', mel: 'd5:2 a5:1 a5:2 g5:1 | f5:2 b5:1 b5:2 a5:1 | g5:2 c6:1 e6:2 c6:1 | a5:5 -:1 | d6:2 c6:1 a5:2 f5:1 | g5:2 b5:1 d6:2 b5:1 | a5:1 b5:1 a5:1 g5:1 e5:1 cis5:1 | d5:5 -:1' },
      B: { ak: 'F C Gm Dm B F A7 A7', mel: 'a5:3 c6:2 f6:1 | e6:3 c6:2 g5:1 | b5:3 d6:2 g6:1 | f6:3 d6:2 a5:1 | b5:2 c6:1 d6:2 f6:1 | c6:3 a5:2 f5:1 | e5:1 a5:1 cis6:1 e6:2 cis6:1 | a5:2 g5:1 e5:3' },
      C: { ak: 'D G A7 D Hm Em A7 A7', mel: 'fis5:2 a5:1 d6:3 | h5:2 d6:1 g6:3 | e6:2 cis6:1 a5:2 e6:1 | fis6:5 -:1 | d6:2 fis6:1 h5:3 | g5:2 h5:1 e6:3 | cis6:1 d6:1 e6:1 g6:2 e6:1 | cis6:3 a5:3' } },
    form: 'A A B A C C B A B A', schlag: 'ritt', leit: { A: 'horn', B: 'geige', C: 'trompete' }
  }
};

export async function eigen(name) {
  const L = LIEDER[name], form = L.form.split(' '), takte = form.reduce((s, f) => s + L.teile[f].ak.split(' ').length, 0), dauer = takte * L.takt * L.achtel, sr = 48000, ac = new OfflineAudioContext(2, Math.ceil((dauer + 4) * sr), sr);
  const aus = ac.createDynamicsCompressor(); aus.threshold.value = -14; aus.ratio.value = 3; aus.attack.value = .006; aus.release.value = .2; aus.connect(ac.destination);
  const hall = ac.createConvolver(), ir = ac.createBuffer(2, sr * 1.8, sr); let keim = 7; const zufall = () => (keim = (keim * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; y += ((zufall() * 2 - 1) - y) * (.6 - .25 * t); d[i] = y * Math.exp(-3.6 * t) * Math.min(1, i / 300); } } hall.buffer = ir; const hg = ac.createGain(); hg.gain.value = .5; hall.connect(hg).connect(aus);
  const rausch = ac.createBuffer(1, sr, sr); { const d = rausch.getChannelData(0); for (let i = 0; i < sr; i++) d[i] = zufall() * 2 - 1; }
  const bus = (pan, nass) => { const p = ac.createStereoPanner(), h = ac.createGain(); p.pan.value = pan; h.gain.value = nass; p.connect(aus); p.connect(h).connect(hall); return p; };
  const huelle = (g, t, l, v, an, ab, halt = .75) => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + an); g.setTargetAtTime(v * halt, t + an, .09); g.setValueAtTime(v * halt, Math.max(t + an + .01, t + l - .02)); g.setTargetAtTime(0, Math.max(t + an + .01, t + l - .02), ab); };
  // Klangfarben: verstimmte Schwinger, Filter, der sich beim Anblasen öffnet, und etwas Vibrato auf langen Tönen
  const FARBE = { trompete: { w: ['sawtooth', 'sawtooth'], v: [-3, 3], f: [900, 5200], q: 1, an: .025, ab: .05, l: .17, vib: 5 }, horn: { w: ['sawtooth', 'triangle'], v: [-4, 4], f: [420, 2100], q: .8, an: .05, ab: .1, l: .26, vib: 4 }, akkordeon: { w: ['square', 'sawtooth', 'square'], v: [-9, 0, 9], f: [1900, 2700], q: .6, an: .03, ab: .05, l: .085, vib: 0 }, geige: { w: ['sawtooth', 'sawtooth', 'sawtooth'], v: [-7, 0, 7], f: [1500, 3600], q: .7, an: .07, ab: .12, l: .12, vib: 7 }, flaeche: { w: ['sawtooth', 'sawtooth'], v: [-8, 8], f: [900, 1300], q: .5, an: .12, ab: .2, l: .035, vib: 0 }, tuba: { w: ['sawtooth', 'sine'], v: [0, 0], f: [260, 760], q: 1, an: .018, ab: .06, l: .34, vib: 0 }, glocke: { w: ['sine', 'sine'], v: [0, 1200], f: [6000, 6000], q: .5, an: .004, ab: .35, l: .07, vib: 0 } };
  const ton = (art, m, t, l, laut, ziel) => {
    const F = FARBE[art], f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.Q.value = F.q; f.frequency.setValueAtTime(F.f[0], t); f.frequency.linearRampToValueAtTime(F.f[1], t + F.an * 1.6); f.frequency.setTargetAtTime(F.f[0] + (F.f[1] - F.f[0]) * .55, t + F.an * 1.6, .16); huelle(g.gain, t, l, F.l * laut, F.an, F.ab, art === 'glocke' ? .05 : .75); f.connect(g).connect(ziel); let vib = null;
    if (F.vib && l > .3) { vib = ac.createOscillator(); vib.frequency.value = 5.4; const vg = ac.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(F.vib * 1.6, t + Math.min(l, .5)); vib.connect(vg); vib.start(t); vib.stop(t + l + .5); vib.g = vg; }
    F.w.forEach((w, i) => { const o = ac.createOscillator(); o.type = w; o.frequency.value = hz(m); o.detune.value = F.v[i]; if (vib) vib.g.connect(o.detune); o.connect(f); o.start(t); o.stop(t + l + F.ab * 6); });
  };
  const trommel = (art, t, v, ziel) => {
    const g = ac.createGain(); g.connect(ziel);
    if (art === 'gross') { const o = ac.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + .1); g.gain.setValueAtTime(.62 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .24); o.connect(g); o.start(t); o.stop(t + .26); return; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), [typ, fr, d, l] = { klein: ['bandpass', 2100, .13, .34], hat: ['highpass', 8200, .045, .11], becken: ['highpass', 5200, 1.3, .17], tom: ['bandpass', 240, .2, .8] }[art]; s.buffer = rausch; f.type = typ; f.frequency.value = fr; f.Q.value = art === 'tom' ? 3 : .7; g.gain.setValueAtTime(l * v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f).connect(g); s.start(t, (t * 7.3) % .5, d + .02);
    if (art === 'klein') { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'triangle'; o.frequency.value = 196; q.gain.setValueAtTime(.2 * v, t); q.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(q).connect(ziel); o.start(t); o.stop(t + .1); }
  };
  const B = { leit: bus(.08, .3), zwei: bus(-.35, .4), beg: bus(.38, .22), flaeche: bus(-.1, .5), bass: bus(0, .05), schlag: bus(.05, .12), glocke: bus(-.45, .6) }; let t0 = .02;
  form.forEach((name2, nr) => {
    const T = L.teile[name2], A = T.ak.split(' ').map(akkord), l = L.achtel, wieder = form.slice(0, nr).includes(name2), leit = wieder && L.leit[name2] !== 'geige' && nr % 2 ? 'geige' : L.leit[name2]; let p = 0;
    for (const [m, n] of lies(T.mel)) { const t = t0 + p * l; if (m !== null) { ton(leit, m, t, n * l * .9, 1, B.leit); const [g, a] = A[Math.min(A.length - 1, Math.floor(p / L.takt))]; if (n >= 2 || wieder) { let u = m - 3; while (!a.some(q => (g + q) % 12 === u % 12)) u--; ton(leit === 'horn' ? 'horn' : leit === 'geige' ? 'trompete' : leit, u, t, n * l * .86, wieder ? .55 : .42, B.zwei); } if (wieder && p % L.takt === 0) ton('glocke', m + 12, t, l * 2, 1, B.glocke); } p += n; }
    if (p !== A.length * L.takt) throw Error(`${name} ${name2}: ${p} statt ${A.length * L.takt} Achtel`);
    A.forEach(([g, a], i) => {
      const t = t0 + i * L.takt * l, letzter = i === A.length - 1, tief = 36 + (g > 7 ? g - 12 : g), mitte = a.map(q => { let m = 60 + (g + q) % 12; if (m > 69) m -= 12; return m; }); for (const m of mitte) ton('flaeche', m, t, L.takt * l * .97, name2 === 'A' ? .8 : 1.3, B.flaeche);
      if (L.schlag === 'marsch') {
        [[0, 0], [2, -5], [4, 0], [6, letzter ? 2 : -5]].forEach(([q, d]) => ton('tuba', tief + 12 + d, t + q * l, l * 1.3, 1, B.bass)); for (const q of [1, 3, 5, 7]) for (const m of mitte) ton('akkordeon', m, t + q * l, l * .55, .62, B.beg);
        for (const q of [0, 4]) trommel('gross', t + q * l, 1, B.schlag); for (const q of [2, 6]) trommel('klein', t + q * l, 1, B.schlag); for (let q = 0; q < 8; q++) trommel('hat', t + q * l, q % 2 ? 1 : .6, B.schlag); trommel('klein', t + 7.5 * l, .4, B.schlag); if (i % 4 === 3) for (let q = 0; q < 4; q++) trommel('klein', t + (6 + q * .5) * l, .5 + q * .16, B.schlag);
      } else {
        [[0, 0], [2, 0], [3, 7], [5, 0]].forEach(([q, d]) => ton('tuba', tief + 12 + d - (tief + 12 + d > 55 ? 12 : 0), t + q * l, l * .95, q ? .75 : 1, B.bass)); [0, 1, 2, 1, 0, 2].forEach((q, j) => ton('geige', mitte[q] + 12, t + j * l, l * .55, .42, B.beg));
        trommel('gross', t, 1, B.schlag); trommel('gross', t + 2 * l, .5, B.schlag); trommel('klein', t + 3 * l, .95, B.schlag); trommel('gross', t + 5 * l, .55, B.schlag); for (let q = 0; q < 6; q++) trommel('hat', t + q * l, q % 3 ? .6 : 1, B.schlag); if (letzter) for (let q = 0; q < 6; q++) trommel('tom', t + (3 + q * .5) * l, .5 + q * .1, B.schlag);
      }
      if (!i) trommel('becken', t, 1, B.schlag);
    }); t0 += A.length * L.takt * l;
  });
  // Ausklang vorne wieder dazumischen, dann läuft die Schleife ohne Loch
  const b = await ac.startRendering(), n = Math.round(dauer * sr), C = [0, 1].map(k => { const d = b.getChannelData(k), o = d.slice(0, n); for (let i = n; i < d.length; i++) o[i - n] += d[i]; return o; }); let spitze = 0, summe = 0; for (const c of C) for (const v of c) { spitze = Math.max(spitze, Math.abs(v)); summe += v * v; }
  const D = new DataView(new ArrayBuffer(44 + n * 4)), W = (p, t) => [...t].forEach((c, i) => D.setUint8(p + i, c.charCodeAt(0))); W(0, 'RIFF'); D.setUint32(4, 36 + n * 4, true); W(8, 'WAVEfmt '); D.setUint32(16, 16, true); D.setUint16(20, 1, true); D.setUint16(22, 2, true); D.setUint32(24, sr, true); D.setUint32(28, sr * 4, true); D.setUint16(32, 4, true); D.setUint16(34, 16, true); W(36, 'data'); D.setUint32(40, n * 4, true);
  // auf dieselbe Lautheit wie die anderen Lieder bringen, Spitzen weich begrenzen
  const eff = Math.sqrt(summe / n / 2), k = .13 / eff; for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) D.setInt16(44 + (i * 2 + c) * 2, Math.tanh(C[c][i] * k * 1.05) * .97 * 32767, true);
  const r = await fetch('/S_Musik_' + name + '.wav', { method: 'POST', body: D.buffer }); return `${name}: ${dauer.toFixed(1)} s, Spitze ${spitze.toFixed(2)}, Effektivwert ${eff.toFixed(3)}, ${r.status}`;
}
// Lautheit eines vorhandenen Lieds zum Vergleich
export async function laut(lied) { const ac = new OfflineAudioContext(1, 48000, 48000), b = await ac.decodeAudioData(await (await fetch(`/audio/musik/${lied}.ogg`)).arrayBuffer()), d = b.getChannelData(0); let s = 0; for (const v of d) s += v * v; return Math.sqrt(s / d.length); }
