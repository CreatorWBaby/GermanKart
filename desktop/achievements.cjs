// Legt den Stand der Achievements dort ab, wo der W-BABY-Launcher ihn liest: AppData\Roaming\W-BABY\Achievements\germankart.json
const path = require('node:path'), fs = require('node:fs');
const DATEI = 'germankart.json', STUFEN = ['gold', 'silber', 'bronze'], MAX = 200, MAX_BYTES = 256 * 1024;

const text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', zahl = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
// Nur bekannte Felder in der abgesprochenen Form übernehmen
function sauber(liste) {
  if (!Array.isArray(liste)) return null;
  const achievements = liste.slice(0, MAX).filter(a => /^[a-z0-9-]{1,64}$/.test(a?.id ?? '')).map(a => {
    const t = Date.parse(a.freigeschaltet), ziel = Math.max(1, zahl(a.fortschritt?.ziel));
    return { id: a.id, name: text(a.name, 80), beschreibung: text(a.beschreibung, 200), zeichen: text(a.zeichen, 16), stufe: STUFEN.includes(a.stufe) ? a.stufe : 'bronze', freigeschaltet: typeof a.freigeschaltet === 'string' && !Number.isNaN(t) ? new Date(t).toISOString() : null, fortschritt: { ist: Math.min(ziel, zahl(a.fortschritt?.ist)), ziel }, geheim: a.geheim === true };
  });
  return { format: 1, app: 'germankart', achievements };
}
async function lesen(ordner) { try { const f = path.join(ordner, DATEI); if ((await fs.promises.stat(f)).size > MAX_BYTES) return null; return JSON.parse(await fs.promises.readFile(f, 'utf8')); } catch { return null; } }
// Erst daneben schreiben, dann umbenennen. So liest der Launcher nie eine halbe Datei
let reihe = Promise.resolve();
function schreiben(ordner, liste) {
  const d = sauber(liste); if (!d?.achievements.length) return Promise.resolve(false); const s = JSON.stringify(d, null, 1); if (Buffer.byteLength(s) > MAX_BYTES) return Promise.resolve(false);
  return reihe = reihe.then(async () => { const f = path.join(ordner, DATEI); await fs.promises.mkdir(ordner, { recursive: true }); await fs.promises.writeFile(f + '.tmp', s, 'utf8'); await fs.promises.rename(f + '.tmp', f); return true; }).catch(e => { console.error('Achievements nicht gespeichert:', e.message); return false; });
}
module.exports = { lesen, schreiben, sauber, DATEI };
