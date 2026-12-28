// Spielserver: liefert das Spiel aus und vermittelt die Online-Räume.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomInt } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Room } from './public/js/room.js';
import { TRACKS } from './public/js/track.js';
import { DRIVERS } from './public/js/sim.js';
import { NAME, VERSION } from './public/js/name.js';

const PORT = +process.env.PORT || 3000;
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.json': 'application/json', '.woff2': 'font/woff2' };
const MAX_ROOMS = 200;

const answer = async (req, res) => {
  try {
    if (req.url === '/adressen') { await openLan?.(); res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ port: PORT, ips: lan() })); return; }
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(PUB, p));
    if (!file.startsWith(PUB + path.sep)) { res.writeHead(403).end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }).end(data);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Nicht gefunden'); }
};

// Adressen dieses PCs im eigenen Netzwerk, damit die Lobby sie anzeigen kann
const lan = () => Object.values(os.networkInterfaces()).flat().filter(n => n.family === 'IPv4' && !n.internal && !n.address.startsWith('169.254.')).map(n => n.address);

const rooms = new Map();
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';     // ohne I und O, die verwechselt man
function newCode() { let c; do c = Array.from({ length: 4 }, () => ABC[randomInt(ABC.length)]).join(''); while (rooms.has(c)); return c; }

const wss = new WebSocketServer({ noServer: true, maxPayload: 8192, perMessageDeflate: { threshold: 600, zlibDeflateOptions: { level: 3, memLevel: 7 } } });
wss.on('connection', ws => {
  let room = null, id = null, budget = 120, last = Date.now();
  ws.alive = true; ws.on('pong', () => ws.alive = true); ws.on('error', () => {});
  const send = m => { if (ws.readyState === 1 && ws.bufferedAmount < 1e6) ws.send(JSON.stringify(m)); };
  const leave = () => { if (room) room.remove(id); room = id = null; };
  ws.on('message', raw => {
    const now = Date.now(); budget = Math.min(120, budget + (now - last) * .08); last = now;
    if (--budget < 0) return;                 // Flut-Schutz: höchstens etwa 80 Nachrichten pro Sekunde
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return send({ t: 'pong', at: m.at });
    if (m.t === 'create' || m.t === 'join') {
      leave(); if (m.v !== VERSION) return send({ t: 'err', x: `Dieser Raum läuft mit Version ${VERSION}, dein Spiel hat ${/^[\d.]{1,12}$/.test(m.v) ? 'Version ' + m.v : 'eine ältere Version'}. Bitte nehmt alle die neueste.` });
      if (m.t === 'create') {
        if (rooms.size >= MAX_ROOMS) return send({ t: 'err', x: 'Der Server ist gerade voll.' });
        const code = newCode(); room = new Room(code, { tracks: TRACKS.length, drivers: DRIVERS.length, onEmpty: () => rooms.delete(code) }); rooms.set(code, room);
      } else {
        room = rooms.get(String(m.code ?? '').toUpperCase().trim()) || null;
        if (!room) return send({ t: 'err', x: 'Diesen Raum gibt es nicht. Stimmt der Code?' });
      }
      id = room.add(send, m.name, m.driver, m.kart, m.reifen, m.lack);
      if (!id) { room = null; send({ t: 'err', x: 'Der Raum ist voll (24 Spieler).' }); }
    } else if (m.t === 'leave') leave();
    else if (room) room.handle(id, m);
  });
  ws.on('close', leave);
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);

let openLan = null;
const listen = (port, host) => new Promise((ok, no) => {
  const server = http.createServer(answer); server.on('error', no);
  server.on('upgrade', (req, socket, head) => { if (new URL(req.url, 'http://x').pathname === '/ws') wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req)); else socket.destroy(); });
  server.listen(port, host, () => ok(server));
});
// Für das Windows-Programm: zuerst nur auf diesem PC erreichbar. Erst wer einen Raum öffnet, macht den Server im Netzwerk auf.
export async function startLocal(port = 3010) {
  for (let i = 0; ; i++) try { await listen(port + i, '127.0.0.1'); port += i; break; } catch (e) { if (e.code !== 'EADDRINUSE' || i > 20) throw e; }
  let open = null; openLan = () => open ??= listen(PORT).catch(e => { open = null; throw e; });
  return `http://127.0.0.1:${port}`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  listen(PORT).then(() => {
    console.log(`\n  ${NAME} laeuft.\n\n  Auf diesem PC:      http://localhost:${PORT}`);
    for (const ip of lan()) console.log(`  Im selben Netzwerk: http://${ip}:${PORT}`);
    console.log('\n  Fenster offen lassen, solange gespielt wird.\n');
  }, e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} ist schon belegt. Laeuft ${NAME} bereits in einem anderen Fenster?` : e.message); process.exit(1); });
}
