// Startet den echten Server, verbindet zwei Clients im selben Raum und fährt ein ganzes Rennen, mit künstlicher Verzögerung.
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import { Net, NetRace } from '../public/js/net.js';
import { HZ, HILFE } from '../public/js/sim.js';
import { VERSION } from '../public/js/name.js';
const ART = process.argv[2] ?? 'one', PORT = { one: 3987, ko: 3988, team: 3989, arena: 3990 }[ART], DELAY = +process.env.DELAY || 40, TRACK = +process.env.TRACK || 0, LEVEL = +(process.env.LEVEL ?? (ART === 'ko' ? 2 : 1));   // ms je Richtung
const srv = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(r => srv.stdout.once('data', r));
class LagWS {                                 // verzögert beide Richtungen
  constructor(u) { this.w = new WebSocket(u); this.w.on('open', () => this.onopen?.()); this.w.on('close', () => this.onclose?.()); this.w.on('error', e => this.onerror?.(e)); this.w.on('message', d => setTimeout(() => this.onmessage?.({ data: d.toString() }), DELAY)); }
  get readyState() { return this.w.readyState; } send(d) { setTimeout(() => this.w.readyState === 1 && this.w.send(d), DELAY); } close() { this.w.close(); }
}
const fail = m => { console.error('FEHLER:', m); srv.kill(); process.exit(1); };
const wait = async (f, ms, what) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) fail('Zeit abgelaufen: ' + what); await new Promise(r => setTimeout(r, 10)); } };
// Ben fährt mit Lenkassistent, Anna ohne
function client(name, driver) {
  const c = { name, lobby: null, nr: null, result: null, errs: [], big: 0, snaps: 0 };
  c.net = new Net(m => {
    if (m.t === 'joined') c.code = m.code; if (m.t === 'err') c.error = m.x; if (m.t === 'lobby') c.lobby = m; if (m.t === 'result') c.result = m.res;
    if (m.t === 'load') { c.nr = new NetRace(c.net, m); c.net.send({ t: 'loaded' }); }
    if (m.t === 'go') { c.nr.go(); let last = performance.now(), acc = 0; c.loop = setInterval(() => { const n = performance.now(); acc += (n - last) * c.nr.rate; last = n; while (acc > 1000 / HZ) { acc -= 1000 / HZ; const k = c.nr.me; const [s, t] = c.nr.race.think(k); c.nr.step([s, name === 'Ben' ? t | HILFE : t]); } }, 5); }
    if (m.t === 's' && c.nr) { const k = c.nr.me, x = k.x, z = k.z; c.nr.snap(m); const e = Math.hypot(k.x - x, k.z - z); c.snaps++; c.errs.push(e); if (e > 1) c.big++; }
  }, LagWS);
  c.join = async code => { await c.net.open(`ws://localhost:${PORT}/ws`); c.net.send(code ? { t: 'join', v: VERSION, code, name, driver, kart: 1 } : { t: 'create', v: VERSION, name, driver, kart: 0 }); };
  return c;
}
const a = client('Anna', 1), b = client('Ben', 2), x = client('Falsch', 3), old = client('Alt', 4);
await a.join(); await wait(() => a.code, 3000, 'Raum erstellen');
await x.join('????'); await wait(() => x.error, 3000, 'Fehler bei falschem Code'); x.net.close();
await old.net.open(`ws://localhost:${PORT}/ws`); old.net.send({ t: 'create', v: '0.9.0', name: 'Alt', driver: 0, kart: 0 }); await wait(() => /Version/.test(old.error), 3000, 'alte Version abweisen'); if (old.code) fail('Alte Version kam in einen Raum'); old.net.close();
await b.join(a.code.toLowerCase()); await wait(() => a.lobby?.players.length === 2 && b.lobby?.players.length === 2, 3000, 'zwei Spieler in der Lobby');
b.net.send({ t: 'start' }); await new Promise(r => setTimeout(r, 300)); if (a.nr) fail('Nur der Gastgeber darf starten');
await new Promise(r => setTimeout(r, 1200));
a.net.send({ t: 'set', track: TRACK, level: LEVEL, cpus: 1, art: ART, land: 0 }); if (ART === 'team') { const team = c => a.lobby.players.find(p => p.name === c.name).team; if (team(a) === team(b)) fail('Zwei Spieler landen in einem Team'); b.net.send({ t: 'team', team: team(a) }); await wait(() => team(b) === team(a), 3000, 'Team wechseln'); }
a.net.send({ t: 'start' });
await wait(() => a.result && b.result, 240000, 'Rennende');
for (const c of [a, b]) {
  const s = c.errs.sort((p, q) => p - q); console.log(c.name, 'Korrekturen beim eigenen Kart: Median', s[s.length >> 1].toFixed(4), 'm, 99 %', s[Math.floor(s.length * .99)].toFixed(2), 'm, über 1 m:', c.big, 'von', c.snaps);
  const me = c.result.find(r => r.name === c.name); if (!me || (ART === 'ko' ? !me.raus && c.result[0] !== me && c.result.filter(r => !r.raus).length < 2 : ART === 'arena' ? !(me.herz >= 0) : me.time === null)) fail(c.name + ' kam nicht ins Ziel');
  if (s[s.length >> 1] > .05) fail('Vorhersage und Server laufen auseinander');
}
if (ART === 'team') { const t = [0, 0]; for (const r of a.result) t[r.team]++; if (t[0] !== 12 || t[1] !== 12) fail('Teams ungleich ' + t); } if (ART === 'arena') { if (a.result.some((r, i) => i && r.herz > a.result[i - 1].herz)) fail('Reihenfolge passt nicht zu den Herzen'); if (!a.nr.race.T.arena || a.result.length !== 24) fail('Falscher Platz'); const r = a.nr.race; for (const k of r.karts) if (Math.abs(k.herz - a.result.find(e => e.id === k.id).herz) > 0) fail('Client zählt andere Herzen'); }
if (ART === 'ko' && a.nr.race.koNoch !== a.result.filter(r => !r.raus).length) fail('Client weiß nicht, wer raus ist');
if (JSON.stringify(a.result) !== JSON.stringify(b.result)) fail('Ergebnisse verschieden');
console.log(a.result.map((r, i) => `${i + 1}. ${r.name ?? 'CPU ' + r.driver} ${ART === 'arena' ? r.herz + ' Herzen' : ART === 'ko' ? r.raus ? 'raus nach ' + r.raus.toFixed(1) : 'dabei' : r.time?.toFixed(2) ?? '-'}`).join('\n')); console.log('Online-Rennen OK, Ping etwa', 2 * DELAY, 'ms');
a.net.close(); b.net.close(); srv.kill(); process.exit(0);
