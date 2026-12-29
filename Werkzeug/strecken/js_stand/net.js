// Verbindung zum Raum. Rechnet das eigene Kart sofort lokal und gleicht es mit dem Server ab.
import { Race, HZ, COUNTDOWN, FIELDS } from './sim.js';

export function wsUrl(addr) {
  const a = (addr || '').trim().replace(/\/+$/, '');
  if (!a) return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  const m = /^(https?|wss?):\/\/(.+)$/i.exec(a), host = (m ? m[2] : a).split('/')[0], tls = m ? /^(https|wss)$/i.test(m[1]) : false;
  return (tls ? 'wss://' : 'ws://') + (/:\d+$/.test(host) || tls || m ? host : host + ':3000') + '/ws';
}
export class Net {
  constructor(on, WS = globalThis.WebSocket) { this.on = on; this.WS = WS; this.rtt = 60; this.ws = null; }
  open(url) {
    this.close();
    return new Promise((ok, no) => {
      let ws; try { ws = new this.WS(url); } catch (e) { return no(e); }
      this.ws = ws; const t = setTimeout(() => { ws.close(); no(Error('timeout')); }, 8000);
      ws.onopen = () => { clearTimeout(t); this.beat = setInterval(() => this.send({ t: 'ping', at: performance.now() }), 1000); this.send({ t: 'ping', at: performance.now() }); ok(); };
      ws.onerror = () => { clearTimeout(t); no(Error('Verbindung')); };
      ws.onclose = () => { clearInterval(this.beat); if (this.ws === ws) { this.ws = null; this.on({ t: 'closed' }); } };
      ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'pong') this.rtt += (performance.now() - m.at - this.rtt) * .3; else this.on(m); };
    });
  }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  close() { const w = this.ws; this.ws = null; clearInterval(this.beat); if (w) { w.onclose = null; w.close(); } }
}

// Das laufende Online-Rennen aus Sicht eines Spielers
export class NetRace {
  constructor(net, { track, level, karts, you, regel }) {
    this.net = net; this.race = new Race({ track, level, karts, regel, authority: false }); this.me = this.race.karts[you];
    this.hist = []; this.out = []; this.rate = this.race.pace; this.err = this.race.karts.map(() => ({ x: 0, y: 0, z: 0, yaw: 0 })); this.live = false;
  }
  // Der Server zählt schon, während "go" unterwegs ist. Um diese Zeit startet die eigene Uhr weiter vorn.
  go() { this.live = true; const n = Math.min(90, Math.round(this.net.rtt / 1000 * HZ * this.race.pace) + 2); for (const k of this.race.karts) k.clock = -COUNTDOWN + n; this.race.tick = -COUNTDOWN + n; }
  step(input) {
    if (!this.live) return; const R = this.race, me = this.me;
    this.advance(input);
    if (!me.fin && !me.raus) { this.hist.push([me.clock, input]); if (this.hist.length > 240) this.hist.shift(); this.out.push([me.clock, input[0], input[1]]); if (this.out.length >= 2) { this.net.send({ t: 'in', i: this.out }); this.out = []; } }
    for (const e of this.err) { e.x *= .86; e.y *= .8; e.z *= .86; e.yaw *= .84; }
  }
  advance(input) {
    const R = this.race;
    for (const k of R.karts) R.stepKart(k, k === this.me && !k.fin && !k.raus ? input : [k.inS, k.prev]);
    R.world();
  }
  // Serverstand übernehmen und die Eingaben nachspielen, die er noch nicht kennt
  snap(m) {
    if (!this.live) return; const R = this.race, me = this.me, before = R.karts.map(k => [k.x, k.y, k.z, k.yaw]), clock = me.clock;
    R.unpack(m); const lag = m.tick - me.clock;
    this.rate = R.pace * (me.fin || me.raus ? 1 : 1 + Math.max(-.04, Math.min(.06, (lag - 1) * .01)));
    this.hist = this.hist.filter(h => h[0] > me.clock);
    if (me.fin || me.raus) { const n = Math.min(30, Math.round(this.net.rtt / 2000 * HZ * R.pace)); for (let i = 0; i < n; i++) this.advance(null); }
    else for (const [c, inp] of this.hist) if (c === me.clock + 1) this.advance(inp);
    this.fix = clock - me.clock;
    R.karts.forEach((k, i) => {
      const b = before[i], e = this.err[i], dx = b[0] - k.x, dy = b[1] - k.y, dz = b[2] - k.z, dyaw = Math.atan2(Math.sin(b[3] - k.yaw), Math.cos(b[3] - k.yaw));
      e.x += dx; e.y += dy; e.z += dz; e.yaw += dyaw;
      if (Math.hypot(e.x, e.z) > 9) e.x = e.y = e.z = e.yaw = 0;
      R.keep(k); // neuer Ausgangspunkt für die Zwischenbilder
    });
  }
}
