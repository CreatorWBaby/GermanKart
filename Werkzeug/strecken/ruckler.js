// Merkt sich während der Rennen alle Bilder, die auffällig lange gedauert haben, samt möglicher Ursache.
// Daraus wird eine Textdatei, die man verschicken kann. Sie enthält keine Namen und keine Adressen.
const LIMITS = [4, 7, 12, 17, 25, 35, 50, 100], KEEP = 400, RUNS = 8;
const num = (v, n = 1) => v.toFixed(n).replace('.', ',');

export class Ruckler {
  constructor(renderer) { this.r = renderer; this.runs = []; this.seen = { t: 0, x: '' }; this.gpu = this.card(); }
  card() { const gl = this.r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); this.gl = gl; this.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }
  begin(info) { this.run = { info, n: 0, sum: 0, avg: 0, hist: new Array(LIMITS.length + 1).fill(0), list: [], cpu: 0, gpu: 0, gn: 0, skip: 30, start: performance.now() }; this.runs.push(this.run); if (this.runs.length > RUNS) this.runs.shift(); this.state(); }
  state() { const i = this.r.info, m = performance.memory; this.s = [i.programs?.length ?? 0, i.memory.geometries, i.memory.textures, m ? m.usedJSHeapSize : 0]; }
  // Was zuletzt passiert ist, zum Beispiel „Kiste“ oder „Schub“
  note(x) { this.seen.t = performance.now(); this.seen.x = x; }
  // Misst bei jedem 40. Bild, wie lange die Grafikkarte selbst braucht
  gpuStart() { if (!this.tq || this.q || !this.run || this.run.n % 40) return; this.q = this.gl.createQuery(); this.gl.beginQuery(this.tq.TIME_ELAPSED_EXT, this.q); this.on = true; }
  gpuEnd() {
    if (this.on) { this.gl.endQuery(this.tq.TIME_ELAPSED_EXT); this.on = false; return; } if (!this.q || !this.gl.getQueryParameter(this.q, this.gl.QUERY_RESULT_AVAILABLE)) return;
    if (!this.gl.getParameter(this.tq.GPU_DISJOINT_EXT) && this.run) { this.run.gpu += this.gl.getQueryParameter(this.q, this.gl.QUERY_RESULT) / 1e6; this.run.gn++; } this.gl.deleteQuery(this.q); this.q = null;
  }
  // gap = Abstand zum vorigen Bild, sim und draw = eigene Rechenzeit, alles in Millisekunden
  frame(gap, sim, draw, at) {
    const R = this.run; if (!R) return; if (R.skip > 0) { R.skip--; if (!R.skip) this.state(); return; }
    R.n++; R.sum += gap; R.cpu += sim + draw; let b = 0; while (b < LIMITS.length && gap > LIMITS[b]) b++; R.hist[b]++;
    if (gap > Math.max(20, R.avg * 2.5) && R.n > 20 && R.list.length < KEEP) { const o = this.s; this.state(); const d = this.s.map((v, i) => v - o[i]); R.list.push({ t: (performance.now() - R.start) / 1000, gap, sim, draw, at: at(), d, ev: performance.now() - this.seen.t < 400 ? this.seen.x : '' }); } else if (R.n % 30 === 0) this.state();
    R.avg = R.avg ? R.avg + (Math.min(gap, 60) - R.avg) * .02 : gap;
  }
  end() { this.run = null; }
  text(version) {
    const L = [`GermanKart ${version}, Ruckler-Protokoll vom ${new Date().toLocaleString('de-DE')}`, `Grafikkarte: ${this.gpu}`, `Prozessorkerne: ${navigator.hardwareConcurrency}, Bildschirm: ${screen.width} x ${screen.height} bei ${num(devicePixelRatio, 2)}, Programm: ${navigator.userAgent.replace(/^.*?(Chrome\/\S+).*$/, '$1')}`, ''];
    if (!this.runs.length) L.push('Es wurde noch kein Rennen gefahren.');
    this.runs.forEach((R, i) => {
      L.push(`Rennen ${i + 1}: ${R.info}`); if (!R.n) { L.push('  zu kurz', ''); return; }
      L.push(`  ${R.n} Bilder in ${num(R.sum / 1000)} s, im Schnitt ${Math.round(R.n * 1000 / R.sum)} FPS, eigene Rechenzeit ${num(R.cpu / R.n, 2)} ms je Bild, Grafikkarte ${R.gn ? num(R.gpu / R.gn, 2) + ' ms je Bild' : 'nicht messbar'}`);
      L.push('  Dauer je Bild: ' + R.hist.map((n, k) => `${k < LIMITS.length ? 'bis ' + LIMITS[k] : 'über ' + LIMITS.at(-1)} ms: ${n}`).join(', ')); L.push(`  Ruckler: ${R.list.length}${R.list.length >= KEEP ? ' oder mehr' : ''}`);
      for (const e of R.list) { const x = []; if (e.d[0] > 0) x.push(`${e.d[0]} neue Grafikprogramme`); if (e.d[1] > 0) x.push(`${e.d[1]} neue Modelle`); if (e.d[2] > 0) x.push(`${e.d[2]} neue Bilder`); if (e.d[3] < -3e6) x.push(`Speicher aufgeräumt (${Math.round(-e.d[3] / 1048576)} MB)`); if (e.ev) x.push('kurz zuvor: ' + e.ev); L.push(`    bei ${num(e.t)} s: ${num(e.gap)} ms, davon Spiellogik ${num(e.sim)}, Zeichnen ${num(e.draw)}, ${e.at}${x.length ? ', ' + x.join(', ') : ''}`); } L.push('');
    });
    return L.join('\r\n');
  }
}
