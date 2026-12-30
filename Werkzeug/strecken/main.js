// Ablauf des Spiels: Menüs, Einzelspieler, Online-Räume, Anzeige und Hauptschleife.
import { NAME, VERSION } from './name.js';
import { TRACKS, CUPS, ARENEN, cupReady, buildTrack, pressDown, mod, sample, zone } from './track.js';
import { Race, DRIVERS, KARTS, REIFEN, LACKE, fahrwerte, ITEM, ITEMS, HZ, DT, COUNTDOWN, POINTS, DRIFT_T, LAPS, SOLO_KARTS, BRAKE, bots, CLASSES, TICKET, CLOCK_T, KO, koTakt, TEAMS, JAGD, HILFE, DRIFT } from './sim.js';
import { View } from './view.js';
import { Input, ACTIONS, DEFAULTS, keyName } from './input.js';
import { Sound } from './audio.js';
import { Net, NetRace, wsUrl } from './net.js';
import { Ruckler } from './ruckler.js';
import { Fahrt, zeiten, geist, eintragen, MERKE } from './geist.js';
import { karte } from './karte.js';
import { Serie, LAENDER, ETAPPEN, weltStrecken, geht, serienName, stand, tabelle, EINZELN, teamWertung } from './serie.js';
import { Erfolge, Fahrtenbuch, ERFOLGE } from './erfolge.js';

const $ = s => document.querySelector(s), ui = $('#ui'), hud = $('#hud'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LEVELS = CLASSES.map(c => c.name), BASE = { name: 'Fahrer', driver: 0, kart: 0, reifen: 0, lack: 0, level: 1, fps: 400, showFps: false, quality: 2, scale: 1, free: false, geist: true, hilfe: true, team: 0, camSpeed: 1, invX: false, invY: false, shake: true, dead: .15, steer: 1, rumble: true, sfx: .8, music: .5, addr: '' };
const clone = o => JSON.parse(JSON.stringify(o)); let saved = {}; try { saved = JSON.parse(localStorage.getItem('germankart') || '{}'); } catch { /* neu anfangen */ }
const cfg = { ...BASE, ...saved, keys: { ...clone(DEFAULTS.keys), ...saved.keys }, pad: { ...clone(DEFAULTS.pad), ...saved.pad } }; cfg.driver = DRIVERS[cfg.driver] ? cfg.driver : 0; cfg.kart = KARTS[cfg.kart] ? cfg.kart : 0; cfg.reifen = REIFEN[cfg.reifen] ? cfg.reifen : 0; cfg.lack = LACKE[cfg.lack] ? cfg.lack : 0;
const save = () => localStorage.setItem('germankart', JSON.stringify(cfg));
document.title = NAME; const app = navigator.userAgent.includes('Electron');

const view = new View($('#view')), input = new Input(cfg), snd = new Sound(cfg), log = new Ruckler(view.r); { const p = snd.play.bind(snd); snd.play = (n, v, q) => { log.note(NOTES[n] ?? n); p(n, v, q); }; } let pics, game = null, screen = '', lobby = null, myId = null, back = null;
const NOTES = { box: 'Kiste', boost: 'Schub', hit: 'Treffer', slam: 'Aufprall', flash: 'Blitzer', bug: 'Marienkäfer', splash: 'Sturz ins Wasser', lap: 'neue Runde', last: 'letzte Runde', charge: 'Driftstufe', hop: 'Driftsprung', use: 'Item benutzt', item: 'Item bekommen', roul: 'Item wird ausgelost', rempler: 'Rempler', schluck: 'Kaffee', schirm: 'Schirm', rakete: 'Rakete', seil: 'Seil', fass: 'Fass', up: 'überholt', down: 'überholt worden', count: 'Start', go: 'Start', win: 'Ziel', end: 'Ziel' };
const applyView = () => view.options({ quality: cfg.quality, scale: cfg.scale, free: cfg.free, shake: cfg.shake });
const labelOf = k => k.name || DRIVERS[k.driver].name;
const time = s => s === null || s === undefined ? 'nicht im Ziel' : `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`.replace('.', ',');
const diff = s => (s < 0 ? '−' : '+') + Math.abs(s).toFixed(2).replace('.', ','), laenge = i => laenge[i] ??= buildTrack(i).len, liste = (i, l = cfg.level) => zeiten(TRACKS[i].id, l, laenge(i));
let toastT; function toast(x, info = false) { const t = $('#toast'); t.textContent = x; t.classList.toggle('info', info); t.classList.add('zeig'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('zeig'), 4200); }
// Achievements: Einblendung, sobald eins geholt ist. Das Windows-Programm legt den Stand für den Launcher ab
const erfolge = new Erfolge(localStorage, { neu: e => { neue.push(e); if (neue.length === 1) zeigeErfolg(); }, geaendert: () => globalThis.achievementDatei?.schreiben(erfolge.liste()) }), neue = [];
function zeigeErfolg() { const e = neue[0], b = $('#erfolg'); if (!e) return; b.className = e.stufe; b.innerHTML = `<i>${e.zeichen}</i><p>Achievement geschafft<b>${e.name}</b></p>`; void b.offsetWidth; b.classList.add('zeig'); snd.play('erfolg'); setTimeout(() => { b.classList.remove('zeig'); setTimeout(() => { neue.shift(); zeigeErfolg(); }, 350); }, 3600); }
const busy = (fn, text = 'Strecke wird aufgebaut') => { $('#load p').textContent = text; $('#load').classList.add('zeig'); return new Promise(ok => setTimeout(async () => { try { ok(await fn()); } finally { $('#load').classList.remove('zeig'); } }, 40)); };

/* ---------- Menüs ---------- */
function show(name, html, onBack) { const same = screen === name, at = same ? [...ui.querySelectorAll('button,input')].indexOf(document.activeElement) : -1, sc = same ? ui.querySelector('.scroll')?.scrollTop : 0; screen = name; back = onBack; ui.innerHTML = html; if (sc) ui.querySelector('.scroll').scrollTop = sc; const all = [...ui.querySelectorAll('button:not([disabled]),input')]; (at >= 0 && [...ui.querySelectorAll('button,input')][at] || ui.querySelector('[data-first]') || all[0])?.focus({ preventScroll: true }); }
const on = (sel, fn, ev = 'click') => ui.querySelectorAll(sel).forEach(e => e.addEventListener(ev, () => { if (ev === 'click') snd.play('ok'); fn(e.dataset.v, e); }));
const choice = (id, list, val) => `<div class="wahl">${list.map(([v, t]) => `<button data-c="${id}" data-v="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;

async function home() {
  leave(); if (game?.kind !== 'demo') await demo(); snd.song('menu');
  show('home', `<div class="home"><h1 class="logo">${NAME}</h1><button class="weg" data-first id="solo">Allein fahren</button><button class="weg" id="net">Mit Freunden</button><button class="weg" id="gar">Fahrer und Kart</button><button class="weg klein" id="erf">Achievements</button><button class="weg klein" id="set">Einstellungen</button>${app ? '<button class="weg klein" id="quit">Beenden</button>' : ''}</div>`, null);
  on('#solo', solo); on('#net', online); on('#gar', () => garage(home)); on('#erf', achievements); on('#set', () => settings(home)); on('#quit', () => window.close());
}
function achievements() {
  const L = erfolge.liste(), da = L.filter(e => e.freigeschaltet), rang = { gold: 0, silber: 1, bronze: 2 }, karte = e => { const zu = e.geheim && !e.freigeschaltet, f = e.fortschritt; return `<button class="${e.stufe}${e.freigeschaltet ? '' : ' offen'}"><i>${zu ? '❔' : e.zeichen}</i><div><b>${zu ? 'Geheim' : e.name}</b><span>${zu ? 'Was das wohl ist?' : e.beschreibung}</span>${f.ziel > 1 && !e.freigeschaltet && !zu ? `<u style="--w:${f.ist / f.ziel * 100}%"></u>` : ''}</div>${f.ziel > 1 && !e.freigeschaltet && !zu ? `<small>${f.ist} von ${f.ziel}</small>` : ''}</button>`; };
  show('erfolge', `<div class="board gross"><h1>Achievements</h1><p class="unter">${da.length} von ${L.length} geschafft${app ? '. Du siehst sie auch im Launcher' : ''}</p><div class="scroll voll"><div class="erfolge">${[...L].sort((a, b) => !a.freigeschaltet - !b.freigeschaltet || rang[a.stufe] - rang[b.stufe]).map(karte).join('')}</div></div><div class="fuss"><button class="btn los" id="b" data-first>Fertig</button></div></div>`, home); on('#b', home);
}
async function demo() {
  const order = [1, 0, 2, 3], track = order[(demo.n = (demo.n ?? -1) + 1) % 4];
  await busy(async () => { game = null; const race = new Race({ track, level: 1, laps: 99, seed: Date.now(), karts: bots(8) }); race.quiet = true; for (let i = 0; i < 1100; i++) race.step({}); view.load(race); await view.warm(); game = { kind: 'demo', race, me: race.order[3].id, acc: 0 }; });
}
let pick = { mode: 'cup', cup: 0, track: 0 };
const MODI = [['cup', 'Länder-Cup'], ['tour', 'Deutschland-Tour'], ['welt', 'Grand-World-Cup'], ['one', 'Einzelrennen'], ['ko', 'K.-o.-Rennen'], ['team', 'Team-Rennen'], ['arena', 'Arena-Kampf'], ['zeit', 'Zeitrennen']];
const wrap = x => x.replace(/\b([US])-/g, '$1\u2011').replace(/-/g, '-&#8203;');     // „U-Bahn“ bleibt zusammen
// Ortsschild für ein ganzes Land
const landSchild = (i, { ok, an, extra = '' }) => { const c = CUPS[i], t = c.places.filter(p => p.track >= 0).map(p => p.name); return ok ? `<button class="ort" data-land="${i}" aria-pressed="${!!an}"><b>${wrap(c.name)}</b><span>${wrap(t.join(', '))}</span>${extra}</button>` : `<div class="ort zu"><b>${wrap(c.name)}</b><span>${t.length ? 'noch nicht komplett' : 'kommt noch'}</span></div>`; };
const takt = n => Math.round(koTakt(n)), teamWahl = (t, id) => choice(id, TEAMS.map((x, i) => [i, `Team ${x.name}`]), t);
const TIPP = {
  cup: () => `${CUPS[pick.cup].name}-Cup: Wer nach drei Rennen die meisten Punkte hat, gewinnt.`,
  tour: () => `Start in ${CUPS[pick.cup].name}. Nach jedem Land wählst du das nächste. ${ETAPPEN < 5 ? `Im Moment sind es ${ETAPPEN} Etappen, später fünf.` : ''}`,
  welt: () => `${weltStrecken(() => 0).length} Rennen quer durch alle Länder. Wer die meisten Punkte sammelt, holt den Pokal.`,
  one: () => TRACKS[pick.track].tip, ko: () => `Alle ${takt(SOLO_KARTS)} Sekunden fegt die Kehrmaschine den Letzten von der Straße. Wer übrig bleibt, gewinnt.`,
  team: () => `Nord gegen Süd, je ${SOLO_KARTS >> 1} Fahrer. Jeder Platz bringt Punkte für dein Team. Mitspieler kannst du nicht treffen.`, arena: () => 'Auf dem Kirmesplatz gibt es keine Runden. Fahr einfach, wohin du willst.', zeit: () => 'Allein gegen die Uhr, ohne Kisten und mit drei Currywürsten. Dein Geist zeigt dir deine beste Fahrt.',
};
// Die Regeln des Arena-Kampfs mit kleinen Bildern
const arenaRegeln = () => `<div class="regeln eng">${[[pics.herz, `Jeder startet mit ${JAGD.start} Lebkuchenherzen. Wer nach ${Math.floor(JAGD.dauer / 60)}:${String(JAGD.dauer % 60).padStart(2, '0')} Minuten die meisten hat, gewinnt.`], [pics.gold, `Alle ${JAGD.gold} Sekunden erscheint ein goldenes Herz. Es zählt ${JAGD.wert} Herzen.`], [pics.items[ITEM.BREZEL], 'Ein Treffer kostet ein Drittel der Herzen, und alle dürfen sie aufsammeln.'], [pics.items[ITEM.WURST], 'Mit Schub rammen klaut dem anderen ein Herz, das Abschleppseil auch.']].map(([b, t]) => `<p><img src="${b}" alt=""><span>${t}</span></p>`).join('')}</div>`;
function solo() {
  const M = pick.mode, zeit = M === 'zeit', laender = M === 'cup' || M === 'tour', best = i => { const z = liste(i)[0]; return z ? `Bestzeit ${time(z.s)}` : 'noch keine Zeit'; }; if (laender && !geht(M, pick.cup)) pick.cup = 0;
  const inhalt = laender ? `<div class="kartenbox"><div id="karte"></div><div class="orte leiste">${CUPS.map((_, i) => i).filter(i => geht(M, i)).map(i => landSchild(i, { ok: true, an: pick.cup === i })).join('')}</div></div>`
    : M === 'arena' ? arenaRegeln()
    : M === 'welt' ? `<ol class="route">${weltStrecken(() => 0).map(i => `<li><b>${TRACKS[i].ort}</b><span>${CUPS.find(c => c.tracks.includes(i)).name}</span></li>`).join('')}</ol>`
    : CUPS.map((c, i) => !c.tracks.length ? '' : `<h2>${c.name}</h2><div class="orte">${c.places.map(p => { const t = TRACKS[p.track]; return t ? `<button class="ort" data-t="${p.track}" aria-pressed="${pick.track === p.track}"><b>${wrap(p.name)}</b><span>${zeit ? best(p.track) : t.info}</span></button>` : `<div class="ort zu"><b>${wrap(p.name)}</b><span>kommt noch</span></div>`; }).join('')}</div>`).join('') + `<p class="tipp">Als Nächstes kommen ${CUPS.filter(c => !c.tracks.length).map(c => c.name).join(', ')}.</p>`;
  show('solo', `<div class="board gross"><h1>Allein fahren</h1><div class="auswahl voll"><div class="modi">${MODI.map(([id, n]) => `<button data-m="${id}" aria-pressed="${M === id}">${n}</button>`).join('')}</div><div class="rechts"><div class="scroll">${inhalt}</div><p class="tipp">${TIPP[M]()}</p></div></div><div class="fuss"><button class="btn still" id="b">Zurück</button><div class="wahl">${LEVELS.map((l, i) => `<button data-c="level" data-v="${i}" aria-pressed="${cfg.level === i}" title="${CLASSES[i].info}">${l}</button>`).join('')}</div>${zeit ? choice('geist', [[true, 'Mit Geist'], [false, 'Ohne Geist']], cfg.geist) : M === 'team' ? teamWahl(cfg.team, 'team') : ''}<span class="mitte"></span><button class="btn" id="g">Fahrer und Kart</button><button class="btn los" id="go" data-first>Losfahren</button></div></div>`, home);
  on('[data-m]', (_, e) => { pick.mode = e.dataset.m; solo(); }); on('[data-c=level]', v => { cfg.level = +v; save(); solo(); }); on('[data-c=geist]', v => { cfg.geist = v === 'true'; save(); solo(); }); on('[data-c=team]', v => { cfg.team = +v; save(); solo(); });
  if (laender) karte($('#karte'), { offen: i => geht(M, i), auswahl: pick.cup, fahrer: [cfg.driver, cfg.kart, cfg.reifen, cfg.lack], onPick: i => { snd.play('ok'); pick.cup = i; solo(); } });
  on('[data-t]', (_, e) => { pick.track = +e.dataset.t; solo(); }); on('[data-land]', (_, e) => { pick.cup = +e.dataset.land; solo(); });
  on('#b', home); on('#g', () => garage(solo)); on('#go', () => startSolo());
}
// Werkstatt: links die Auswahl mit Bildern, rechts dreht sich das fertige Kart. Im Raum ist gesperrt, was schon jemand fährt
let fach = 'driver', wish = 0, liebling = null;
const other = (what, i) => lobby?.players.find(p => p.id !== myId && p[what] === i)?.name;
const werte = q => `<div class="werte">${['Tempo', 'Beschleunigung', 'Lenkung', 'Gewicht'].map((t, i) => `<span>${t}</span><i style="--w:${50 + q[i] * 16}%"></i>`).join('')}</div>`;
function garage(ret) {
  const first = screen !== 'garage', D = DRIVERS[cfg.driver], K = KARTS[cfg.kart], R = REIFEN[cfg.reifen];
  const card = (what, i, img, name, title) => { const w = other(what, i), mine = cfg[what] === i; return `<button data-w="${what}" data-i="${i}" aria-pressed="${mine}" ${w ? 'disabled' : ''} ${mine ? 'data-first' : ''} title="${esc(title)}"><img src="${img}" alt="" decoding="async"><b${name.length > 14 && !w ? ' class="lang"' : ''}>${esc(w || name)}</b></button>`; };
  const wahl = (what, i, name, inhalt, unten = '') => `<button data-w="${what}" data-i="${i}" aria-pressed="${cfg[what] === i}" ${cfg[what] === i ? 'data-first' : ''}>${inhalt}<b>${name}</b>${unten}</button>`;
  const [kopf, text, liste] = {
    driver: () => [D.name, `${D.job}. Alle Fahrer sind gleich gut.`, `<div class="fahrer">${DRIVERS.map((d, i) => card('driver', i, pics.drivers[i], d.job, d.name)).join('')}</div>`],
    kart: () => [K.name, K.info, `<div class="karts">${KARTS.map((k, i) => card('kart', i, pics.karts[i], k.name, k.info)).join('')}</div>`],
    reifen: () => [R.name, `${R.info}.`, `<div class="reifen">${REIFEN.map((r, i) => wahl('reifen', i, r.name, `<i class="rad r${i}"></i>`, `<span>${r.info}</span>`)).join('')}</div>`],
    lack: () => [LACKE[cfg.lack], 'Färbt Kart und Kleidung. Reine Optik, alle fahren gleich gut.', `<div class="lacke">${LACKE.map((n, i) => wahl('lack', i, n, `<i class="lack l${i}" style="--c:#${D.color.toString(16).padStart(6, '0')}"></i>`)).join('')}</div>`],
  }[fach]();
  show('garage', `<div class="board links werkstatt"><div class="kopfzeile"><div><h1>${kopf}</h1><p>${text}</p></div>${choice('fach', [['driver', 'Fahrer'], ['kart', 'Kart'], ['reifen', 'Reifen'], ['lack', 'Lack']], fach)}</div><div class="scroll">${liste}</div>${werte(fahrwerte(cfg.kart, cfg.reifen))}<div class="fuss"><button class="schalter" id="h" role="switch" aria-checked="${cfg.hilfe}" title="Lenkt am Rand sanft zurück, damit du nicht von der Strecke abkommst"><i></i>Lenkassistent</button><label class="mitte"><span>Dein Name</span><input type="text" id="n" maxlength="14" value="${esc(cfg.name)}" autocomplete="off" spellcheck="false"></label><button class="btn los" id="b">Fertig</button></div></div>`, done);
  // Erst das Menü zeigen, dann das Modell bauen, sonst wirkt der Klick träge
  if (first) { if (game?.kind === 'demo') game = null; view.openGarage(cfg.driver, cfg.kart, cfg.reifen, cfg.lack); } else { clearTimeout(garage.t); garage.t = setTimeout(() => { if (screen === 'garage') view.openGarage(cfg.driver, cfg.kart, cfg.reifen, cfg.lack); }, 60); }
  if (first || garage.fach !== fach) ui.querySelector('.scroll [aria-pressed=true]').scrollIntoView({ block: 'center' }); garage.fach = fach;
  garage.ret = ret; function done() { save(); melden(); ret(); }
  on('[data-c=fach]', v => { fach = v; garage(ret); }); on('#h', (_, e) => { cfg.hilfe = !cfg.hilfe; e.setAttribute('aria-checked', cfg.hilfe); save(); });
  on('[data-w]', (_, e) => { const w = e.dataset.w, i = +e.dataset.i; if (cfg[w] === i) return; cfg[w] = i; if (liebling) liebling[w] = i; save(); melden(); garage(ret); });
  on('#n', (_, e) => { cfg.name = e.value.trim().slice(0, 14) || 'Fahrer'; }, 'input'); on('#b', done);
}
function melden() { if (lobby) net.send({ t: 'me', name: cfg.name, driver: cfg.driver, kart: cfg.kart, reifen: cfg.reifen, lack: cfg.lack, w: ++wish }); }
// Der Server entscheidet, wer einen Fahrer oder ein Kart bekommt. War jemand schneller, gibt es Ersatz bis zum Verlassen des Raums
function zuteilen() {
  const p = lobby.players.find(q => q.id === myId); if (!p || p.w !== wish) return; const t = [];
  if (p.driver !== cfg.driver) t.push(`${DRIVERS[cfg.driver].job} ist schon vergeben, du bist jetzt ${DRIVERS[p.driver].name}.`); if (p.kart !== cfg.kart) t.push(`${KARTS[cfg.kart].name} ist schon vergeben, du fährst jetzt ${KARTS[p.kart].name}.`);
  if (t.length) { liebling ??= { driver: cfg.driver, kart: cfg.kart }; cfg.driver = p.driver; cfg.kart = p.kart; toast(t.join(' ')); }
}
function raumEnde() { lobby = null; if (liebling) { Object.assign(cfg, liebling); liebling = null; save(); } }
let tab = 'bild';
function settings(ret) {
  const range = (id, a, b, st, f = v => v) => `<div class="regler"><input type="range" data-r="${id}" min="${a}" max="${b}" step="${st}" value="${cfg[id]}"><span>${f(cfg[id])}</span></div>`, row = (t, h) => `<div class="zeile"><span>${t}</span>${h}</div>`, yes = [[true, 'An'], [false, 'Aus']], pct = v => Math.round(v * 100) + ' %';
  const F = { fps: v => v > 1000 ? 'ohne' : v, scale: pct, camSpeed: pct, dead: pct, steer: pct, sfx: pct, music: pct };
  const pages = {
    bild: row('FPS-Limit', choice('fps', [[60, 60], [120, 120], [144, 144], [240, 240], [400, 400], [9999, 'Ohne']], cfg.fps)) + (app ? '' : '<p>Im Browser begrenzt dein Monitor die Bildrate. Die Windows-Version läuft ohne diese Grenze.</p>') + row('FPS anzeigen', choice('showFps', yes, cfg.showFps)) + row('Grafik', choice('quality', [[0, 'Niedrig'], [1, 'Mittel'], [2, 'Hoch'], [3, 'Sehr hoch']], cfg.quality)) + row('Bildschärfe', range('scale', .5, 1.5, .05, pct)) + row('Vollbild', '<div class="wahl"><button id="full">Umschalten</button></div>') + row('Kamera wackelt', choice('shake', yes, cfg.shake)) + row('Ruckler-Protokoll', '<div class="wahl"><button id="prot">Speichern</button></div>') + '<p>Das Spiel merkt sich beim Fahren jeden Ruckler. Fahr ein Rennen und speichere danach das Protokoll. Es enthält keine Namen und wird nirgendwohin geschickt.</p>',
    kamera: row('Kamera', choice('free', [[false, 'Fährt mit'], [true, 'Frei umschauen']], cfg.free)) + `<p>Fährt mit: Die Kamera schwenkt in Kurven mit dem Kart. Frei umschauen: Du drehst sie mit der Maus oder dem rechten Stick, danach kommt sie von selbst zurück.</p>` + row('Empfindlichkeit', range('camSpeed', .3, 2.5, .1, pct)) + row('Links und rechts tauschen', choice('invX', yes, cfg.invX)) + row('Oben und unten tauschen', choice('invY', yes, cfg.invY)),
    tasten: row('Lenkassistent', choice('hilfe', yes, cfg.hilfe)) + '<p>Er lenkt am Rand sanft zurück, damit du nicht von der Strecke abkommst. Schneller macht er nicht, und Abkürzungen durchs Gras gehen nur ohne ihn.</p><br>' + `<div class="tasten"><span></span><span class="kopf">Tastatur und Maus</span><span class="kopf">Controller</span>${ACTIONS.map(([a, t]) => `<span>${t}</span>${['keys', 'pad'].map(d => `<button data-b="${a}" data-dev="${d}">${cfg[d][a].map(keyName).join(' oder ')}</button>`).join('')}`).join('')}</div>` + row('Lenkung', range('steer', .5, 2, .1, pct)) + row('Totzone am Stick', range('dead', .02, .5, .01, pct)) + row('Vibration', choice('rumble', yes, cfg.rumble)) + '<div class="wahl"><button id="std">Alle Tasten zurücksetzen</button></div>',
    ton: row('Effekte', range('sfx', 0, 1, .05, pct)) + row('Musik', range('music', 0, 1, .05, pct)),
  };
  show('settings', `<div class="board"><h1>Einstellungen</h1>${choice('tab', [['bild', 'Bild'], ['kamera', 'Kamera'], ['tasten', 'Steuerung'], ['ton', 'Ton']], tab)}<div class="scroll" style="margin-top:1rem;height:50vh">${pages[tab]}</div><div class="fuss"><button class="btn los" id="b">Fertig</button><span class="mitte"></span><small>Version ${VERSION}</small></div></div>`, done);
  function done() { save(); ret(); } const again = () => { save(); applyView(); $('#fps').hidden = !cfg.showFps; settings(ret); };
  on('[data-c]', (v, e) => { const id = e.dataset.c; if (id === 'tab') { tab = v; return settings(ret); } cfg[id] = v === 'true' ? true : v === 'false' ? false : +v; again(); });
  on('[data-r]', (_, e) => { const id = e.dataset.r; cfg[id] = +e.value; e.nextElementSibling.textContent = F[id](cfg[id]); snd.volumes(); if (id === 'scale') { clearTimeout(settings.t); settings.t = setTimeout(applyView, 150); } save(); }, 'input');
  on('#full', full); on('#prot', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + log.text(VERSION)], { type: 'text/plain' })); a.download = `GermanKart-Ruckler-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(app ? 'Gespeichert unter Dokumente, Ordner GermanKart' : 'Protokoll heruntergeladen'); }); on('#std', () => { cfg.keys = clone(DEFAULTS.keys); cfg.pad = clone(DEFAULTS.pad); again(); }); on('#b', done);
  on('[data-b]', (_, e) => { const { b: a, dev } = e.dataset; e.textContent = dev === 'pad' ? 'Knopf drücken' : 'Taste drücken'; e.classList.add('wartet'); setTimeout(() => input.capture = { type: dev, done: c => { if (c !== 'Escape' || a === 'pause') { for (const [o] of ACTIONS) if (o !== a) cfg[dev][o] = cfg[dev][o].filter(x => x !== c); cfg[dev][a] = [c, ...cfg[dev][a].filter(x => x !== c)].slice(0, 2); } again(); } }, 60); });
}
const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});

/* ---------- Online ---------- */
const net = new Net(m => handle(m));
function online() {
  const code = new URLSearchParams(location.search).get('raum') || '';
  show('online', `<div class="board schmal"><h1>Mit Freunden fahren</h1><div class="scroll"><h2 style="margin-top:0">Eigenen Raum öffnen</h2><p>Du bekommst einen Code aus vier Buchstaben. Den gibst du deinen Freunden.</p><div class="fuss" style="margin-top:.8rem"><button class="btn los" id="new" ${code ? '' : 'data-first'}>Raum öffnen</button></div><h2>In einen Raum</h2><div class="fuss" style="margin-top:0"><input type="text" class="code" id="code" maxlength="4" value="${esc(code)}" placeholder="CODE" aria-label="Raumcode" autocomplete="off" spellcheck="false"><button class="btn" id="join" ${code ? 'data-first' : ''}>Beitreten</button></div><h2>Server</h2><input type="text" id="addr" value="${esc(cfg.addr)}" placeholder="${app ? 'leer = dieser PC' : 'leer = ' + esc(location.host)}" aria-label="Server-Adresse" autocomplete="off" spellcheck="false"><p class="tipp">Wer den Raum öffnet, lässt das Feld leer. Alle anderen tragen hier die Adresse ein, die der Gastgeber sieht.</p></div><div class="fuss"><button class="btn still" id="b">Zurück</button><span class="mitte"></span><button class="btn" id="g">Fahrer und Kart</button></div></div>`, home);
  const go = async msg => { cfg.addr = $('#addr').value.trim(); save(); try { await net.open(wsUrl(cfg.addr)); net.send({ ...msg, v: VERSION, name: cfg.name, driver: cfg.driver, kart: cfg.kart, reifen: cfg.reifen, lack: cfg.lack }); } catch { toast(cfg.addr ? `Keine Verbindung zu ${cfg.addr}. Läuft das Spiel dort, und stimmt die Adresse?` : 'Der Server antwortet nicht. Starte das Spiel neu.'); } };
  on('#new', () => go({ t: 'create' })); on('#join', () => { const c = $('#code').value.trim(); c.length === 4 ? go({ t: 'join', code: c }) : toast('Der Raumcode hat vier Buchstaben.'); }); on('#b', home); on('#g', () => garage(online)); $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') { e.stopPropagation(); $('#join').click(); } });
}
let ips = null;
// Was der Gastgeber zur gewählten Art noch einstellt: Strecke, Land oder Startland der Tour
function raumZiel(L, dis) {
  const land = (t, list) => `<h2>${t}</h2><div class="wahl">${list.map(i => `<button ${dis} data-s="land" data-v="${i}" aria-pressed="${L.land === i}">${CUPS[i].name}</button>`).join('')}</div>`;
  return L.art === 'cup' ? land('Bundesland', LAENDER.filter(cupReady)) : L.art === 'tour' ? `${land('Los geht es in', LAENDER)}<p class="tipp">Nach jedem Land stimmt ihr ab, wohin es weitergeht. Die Tour hat ${ETAPPEN} Etappen.</p>` : L.art === 'welt' ? `<p class="tipp">${weltStrecken(() => 0).length} Rennen, jede Strecke einmal.</p>` : L.art === 'arena' ? arenaRegeln()
    : `${L.art === 'ko' ? '<p class="tipp">Alle paar Sekunden fegt die Kehrmaschine den Letzten von der Straße. Wer übrig bleibt, gewinnt.</p>' : L.art === 'team' ? '<p class="tipp">Nord gegen Süd. Jeder Platz bringt Punkte fürs Team, und Mitspieler treffen sich nicht. Bei Bedarf füllen CPU-Fahrer ein Team auf.</p>' : ''}<h2>Strecke</h2><div class="wahl">${LAENDER.flatMap(i => CUPS[i].tracks).map(i => `<button ${dis} data-s="track" data-v="${i}" aria-pressed="${L.track === i}">${TRACKS[i].ort}</button>`).join('')}</div>`;
}
// Wer ist im Raum? Beim Team-Rennen nach Mannschaft sortiert, und jeder wählt seine selbst
function leute(L) {
  const zeile = p => `<li><img src="${pics.drivers[p.driver]}" alt="">${esc(p.name)}<small>${p.id === L.host ? 'Gastgeber' : KARTS[p.kart].name}</small></li>`, me = L.players.find(p => p.id === myId);
  return L.art !== 'team' ? `<ul class="liste" style="margin-top:1rem">${L.players.map(zeile).join('')}</ul>` : `<h2>Dein Team</h2>${teamWahl(me?.team, 'team')}${TEAMS.map((t, i) => { const m = L.players.filter(p => p.team === i); return `<h2><i class="punkt" style="--f:${t.css}"></i>Team ${t.name}</h2>${m.length ? `<ul class="liste">${m.map(zeile).join('')}</ul>` : '<p>Noch niemand</p>'}`; }).join('')}`;
}
function room() {
  const L = lobby, host = L.host === myId, dis = host ? '' : 'disabled', links = !cfg.addr && ips?.ips.length ? ips.ips.map(i => `${i}:${ips.port}`) : cfg.addr ? [cfg.addr] : app ? [] : [location.host];
  show('room', `<div class="board"><h1>Raum</h1><div class="zwei voll"><div class="scroll"><div class="raumcode">${L.code}</div>${links.length ? `<p>Adresse für deine Freunde: <span class="adr">${links.map(esc).join(' oder ')}</span></p>` : ''}${leute(L)}</div><div class="scroll"><h2 style="margin-top:0">Was wird gefahren?</h2><div class="wahl">${MODI.filter(m => m[0] !== 'zeit').map(([id, n]) => `<button ${dis} data-s="art" data-v="${id}" aria-pressed="${L.art === id}">${n}</button>`).join('')}</div>${raumZiel(L, dis)}<h2>CPU-Gegner</h2><div class="wahl"><button ${dis} data-s="cpus" data-v="1" aria-pressed="${!!L.cpus}">Auffüllen bis 24</button><button ${dis} data-s="cpus" data-v="0" aria-pressed="${!L.cpus}">Nur wir</button></div><h2>Klasse</h2><div class="wahl">${LEVELS.map((l, i) => `<button ${dis} data-s="level" data-v="${i}" aria-pressed="${L.level === i}">${l}</button>`).join('')}</div></div></div><div class="fuss"><button class="btn still" id="b">Raum verlassen</button><span class="mitte"></span><button class="btn" id="g">Fahrer und Kart</button>${host ? '<button class="btn los" id="go" data-first>Rennen starten</button>' : `<span>${L.state === 'lobby' ? 'Der Gastgeber startet das Rennen' : 'Rennen läuft, gleich geht es für dich weiter'}</span>`}</div></div>`, quitRoom);
  on('[data-s]', (v, e) => { const w = e.dataset.s, s = { track: L.track, level: L.level, cpus: L.cpus, art: L.art, land: L.land, [w]: w === 'art' ? v : +v }; if (!geht(s.art, s.land)) s.land = 0; net.send({ t: 'set', ...s }); }); on('[data-c=team]', v => net.send({ t: 'team', team: +v })); on('#go', () => net.send({ t: 'start' })); on('#g', () => garage(async () => { await demo(); room(); })); on('#b', quitRoom);
}
function quitRoom() { net.send({ t: 'leave' }); raumEnde(); net.close(); home(); }
async function handle(m) {
  if (m.t === 'err') { toast(m.x); if (!lobby) net.close(); }
  else if (m.t === 'closed') { if (lobby) { raumEnde(); toast('Die Verbindung zum Raum ist weg.'); home(); } }
  else if (m.t === 'joined') { myId = m.id; wish = 0; if (!cfg.addr) fetch('/adressen').then(r => r.json()).then(j => { ips = j; if (screen === 'room') room(); }).catch(() => {}); }
  else if (m.t === 'lobby') { lobby = m; zuteilen(); if (m.state === 'lobby' && (game?.kind === 'net' || screen === 'wahl')) { await demo(); room(); } else if (screen === 'room' || screen === 'online') room(); else if (screen === 'garage') garage(garage.ret); }
  else if (m.t === 'load') { await busy(async () => { const nr = new NetRace(net, m); await begin('net', nr.race, m.you, { nr, serie: m.serie }); }); net.send({ t: 'loaded' }); }
  else if (m.t === 'go') { game?.nr?.go(); }
  else if (m.t === 's') game?.nr?.snap(m);
  else if (m.t === 'result' && game?.kind === 'net') results(m.res, m.serie);
  else if (m.t === 'wahl') wahl(m);
}

/* ---------- Rennen ---------- */
let serie = null;
async function startSolo() { const M = pick.mode; serie = M === 'zeit' || M in EINZELN ? null : new Serie(M, pick.cup); if (M !== 'zeit') startSolo.field = bots(SOLO_KARTS - (M === 'team' ? 2 : 1), [[cfg.driver, cfg.kart]]); await soloRace(); }
// Zeitrennen: allein gegen die Uhr und den eigenen Geist
async function zeitRennen() {
  const race = new Race({ track: pick.track, level: cfg.level, solo: true, seed: 1, karts: [{ name: cfg.name, driver: cfg.driver, kart: cfg.kart, reifen: cfg.reifen, lack: cfg.lack }] }), id = TRACKS[pick.track].id, g = cfg.geist ? geist(id, cfg.level, race) : null;
  await busy(() => begin('solo', race, 0, { zeit: { fahrt: new Fahrt(race), geist: g, best: liste(pick.track)[0], alt: liste(pick.track) } }));
}
async function soloRace() {
  if (pick.mode === 'zeit') return zeitRennen();
  const f = startSolo.field, karts = [...f]; karts.splice(serie && !serie.erstes ? 3 : f.length, 0, { name: cfg.name, driver: cfg.driver, kart: cfg.kart, reifen: cfg.reifen, lack: cfg.lack }); const id = karts.findIndex(k => !k.cpu), regel = EINZELN[pick.mode] ?? '';
  if (regel === 'team') { const reihe = [0, 1, 1, 0], tausch = reihe[id % 4] !== cfg.team; karts.forEach((k, i) => { k.team = tausch ? 1 - reihe[i % 4] : reihe[i % 4]; }); }
  await busy(() => begin('solo', new Race({ track: serie ? serie.track : regel === 'arena' ? ARENEN[0] : pick.track, level: cfg.level, seed: Date.now() & 0x7fffffff, karts, regel }), id, { serie: serie?.info() }));
}
async function begin(kind, race, me, extra) {
  const id = TRACKS[race.track].id, lied = snd.vorladen(id); game = null; view.load(race, kind === 'net' ? race.karts.map((k, i) => i !== me && !k.cpu ? labelOf(k) : null) : [], me, extra.zeit?.geist); await view.warm(); await Promise.race([lied, new Promise(ok => setTimeout(ok, 3000))]); snd.rennen(id, view.world.th.cobble); snd.leise(false); log.begin(`${TRACKS[race.track].ort}, ${LEVELS[race.level] ?? ''}, ${kind === 'net' ? 'online' : 'allein'}, ${race.karts.length} Karts, Grafik ${['niedrig', 'mittel', 'hoch', 'sehr hoch'][cfg.quality]}, Bild ${view.r.domElement.width} x ${view.r.domElement.height}, Limit ${cfg.fps > 1000 ? 'ohne' : cfg.fps}`); game = { kind, race, me, acc: 0, was: {}, buch: new Fahrtenbuch(erfolge, race, me, { menschen: race.karts.filter(k => !k.cpu).length }), ...extra }; screen = 'race'; ui.innerHTML = ''; back = null; hud.hidden = false; hud.classList.toggle('zeit', !!race.solo); $('#splits').innerHTML = extra.zeit?.best ? `<p>Bestzeit <b>${time(extra.zeit.best.s)}</b></p>` : ''; E.gap = undefined; $('#gap').textContent = ''; mapBase(race.T); $('#lights').style.opacity = 1; $('#lights').className = ''; $('#lights').querySelectorAll('i').forEach(i => i.className = '');
  const t = TRACKS[race.track]; call(t.ort); const S = extra.serie; if (S) toast(`${serienName(S)}: ${stand(S)}`, true); else if (race.regel === 'ko') toast(`Alle ${takt(race.karts.length)} Sekunden holt die Kehrmaschine den Letzten`, true); else if (race.regel === 'team') toast(`Du fährst für Team ${TEAMS[race.karts[me].team].name}`, true); else if (race.regel === 'arena') toast('Sammle Lebkuchenherzen und halte sie fest', true); $('#stand').hidden = race.regel !== 'ko' && race.regel !== 'arena'; $('#teams').hidden = race.regel !== 'team'; $('#stand img').src = race.regel === 'arena' ? pics.herz : pics.kehr; $('#stand').className = race.regel; hud.classList.remove('raus'); $('#toast').classList.toggle('tief', !!race.regel); hud.classList.toggle('schild', !!race.regel); snd.song(t.id); hint(); lock(); document.activeElement?.blur();
}
function hint() { const L = (a, t) => `<span><kbd>${esc(input.label(a))}</kbd>${t}</span>`; $('#hint').innerHTML = L('gas', 'Gas') + L('drift', 'Driften') + L('item', 'Item') + L('cam', 'Kamera') + L('hilfe', 'Lenkassistent') + L('pause', 'Pause'); $('#hint').style.opacity = 1; $('#slot kbd').textContent = input.label('item'); hint.dev = input.device; }
const lock = () => { if (cfg.free && screen === 'race') $('#view').requestPointerLock?.()?.catch?.(() => {}); };
let lockLost = 0; document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && cfg.free && screen === 'race') { lockLost = performance.now(); pause(); } }); $('#view').addEventListener('click', lock);
function leave() { hud.hidden = true; $('#toast').classList.remove('tief'); snd.stille(); if (document.pointerLockElement) document.exitPointerLock(); if (game?.kind !== 'demo') { game = null; } }
function call(x) { const c = $('#call'); c.textContent = x; c.classList.remove('zeig'); void c.offsetWidth; c.classList.add('zeig'); }
function pause() {
  if (!game || game.kind === 'demo') return; if (document.pointerLockElement) { screen = 'pause'; document.exitPointerLock(); } snd.leise(true); const net_ = game.kind === 'net';
  show('pause', `<div class="board schmal"><h1>${net_ ? 'Menü, das Rennen läuft weiter' : 'Pause'}</h1><div style="display:grid;gap:1rem"><button class="btn los" id="w" data-first>Weiterfahren</button>${net_ ? '' : '<button class="btn" id="n">Rennen neu starten</button>'}<button class="btn" id="s">Einstellungen</button><button class="btn still" id="x">${net_ ? 'Raum verlassen' : 'Zum Hauptmenü'}</button></div></div>`, resume);
  on('#w', resume); on('#n', soloRace); on('#s', () => settings(pause)); on('#x', () => net_ ? quitRoom() : home());
}
function resume() { screen = 'race'; snd.leise(false); ui.innerHTML = ''; back = null; input.hit.clear(); document.activeElement?.blur(); lock(); hint(); }
let wertung = null;
function results(res, S) {
  if (screen === 'results') return; const net_ = game.kind === 'net', host = !net_ || lobby?.host === myId, place = res.findIndex(r => r.id === game.me) + 1; wertung = S ? { lauf: res, res: tabelle(res), me: game.me } : null; game.buch?.ende(res, S, wertung?.res); game.buch = null;
  const regel = game.race.regel, W = regel === 'team' ? teamWertung(res) : null, mein = res[place - 1]?.team, noch = res.filter(r => !r.raus).length, dauer = r => regel === 'arena' ? `<span class="herzen"><img src="${pics.herz}" alt="">${r.herz}</span>` : regel !== 'ko' ? time(r.time) : r.raus ? `raus nach ${time(r.raus)}` : noch > 1 ? 'noch dabei' : 'übrig geblieben';
  const rows = res.map((r, i) => `<tr class="${r.id === game.me ? 'ich' : ''}"><td>${i + 1}</td><td style="width:6rem"><img src="${pics.drivers[r.driver]}" alt=""></td><td>${W ? `<i class="punkt" style="--f:${TEAMS[r.team].css}"></i>` : ''}${esc(labelOf(r))}</td><td class="r">${dauer(r)}</td>${S || W ? `<td class="r">+${r.points}</td>` : ''}</tr>`).join('');
  const titel = W ? W.sieger === mein ? 'Dein Team gewinnt' : `Team ${TEAMS[W.sieger].name} gewinnt` : place === 1 ? 'Gewonnen' : `Platz ${place}`, kopf = W ? `<div class="duell">${TEAMS.map((t, i) => `<div style="--f:${t.css}" class="t${i}${W.sieger === i ? ' vorne' : ''}"><span>Team ${t.name}${mein === i ? ', dein Team' : ''}</span><b>${W.p[i]}</b></div>`).join('')}</div>` : '';
  const weiter = !S ? 'Noch einmal' : S.ende ? 'Siegerehrung' : S.block ? 'Nächstes Land wählen' : 'Nächstes Rennen', knopf = host || S?.ende;
  if (document.pointerLockElement) { screen = 'results'; document.exitPointerLock(); }
  show('results', `<div class="board${S ? ' gross' : ''}"><h1>${titel}</h1>${kopf}${S ? `<p class="unter">${serienName(S)}, ${stand(S)}</p><div class="zwei voll"><div class="scroll"><h2 style="margin-top:0">Dieses Rennen</h2><table>${rows}</table></div><div class="scroll">${punkte()}</div></div>` : `<div class="scroll"><table>${rows}</table></div>`}<div class="fuss"><button class="btn still" id="x">${net_ ? 'Raum verlassen' : 'Zum Hauptmenü'}</button><span class="mitte"></span>${net_ && host ? '<button class="btn" id="l">Zurück in den Raum</button>' : ''}${knopf ? `<button class="btn los" id="n" data-first>${weiter}</button>` : '<span>Der Gastgeber macht weiter</span>'}</div></div>`, () => net_ ? quitRoom() : home());
  hud.hidden = true; snd.stille(); snd.song('menu'); on('#x', back); on('#l', () => net.send({ t: 'back' }));
  ui.querySelectorAll('tr.ich').forEach(e => e.scrollIntoView({ block: 'center' }));
  on('#n', () => { if (S?.ende) return ehrung(S); if (net_) return net.send({ t: 'start' }); if (!serie) return startSolo(); if (serie.weiter() === 'wahl') wahl({ offen: serie.offen, stimmen: [] }); else soloRace(); });
}
const punkte = (titel = 'Gesamtwertung') => `<h2 style="margin-top:0">${titel}</h2><table>${wertung.res.map((r, i) => `<tr class="${r.id === wertung.me ? 'ich' : ''}"><td>${i + 1}</td><td style="width:6rem"><img src="${pics.drivers[r.driver]}" alt=""></td><td>${esc(labelOf(r))}</td><td class="r">${r.total}</td></tr>`).join('')}</table>`;
// Deutschland-Tour: das nächste Land. Allein entscheidest du, im Raum gewinnen die meisten Stimmen
function wahl(m) {
  const net_ = !!lobby, da = Number.isInteger(m.land), meine = m.stimmen.find(e => e[0] === myId)?.[1], wer = i => m.stimmen.filter(e => e[1] === i).map(e => lobby.players.find(p => p.id === e[0])).filter(Boolean).map(p => `<img src="${pics.drivers[p.driver]}" alt="${esc(p.name)}">`).join('');
  if (net_ && !wahl.bis) { wahl.bis = performance.now() + m.zeit * 1000; wahl.uhr = setInterval(() => { const e = $('#rest'); if (screen !== 'wahl') { clearInterval(wahl.uhr); wahl.bis = 0; } else if (e) e.textContent = Math.max(0, Math.ceil((wahl.bis - performance.now()) / 1000)); }, 200); }
  show('wahl', `<div class="board gross"><h1>${da ? `Auf nach ${CUPS[m.land].name}!` : 'Wohin geht es als Nächstes?'}</h1><p class="unter">${da ? 'Gleich geht es los.' : net_ ? `Die meisten Stimmen gewinnen. Noch <b id="rest">${m.zeit}</b> Sekunden` : 'Du entscheidest, welches Land als Nächstes kommt.'}</p><div class="zwei voll breitlinks"><div class="scroll"><div class="kartenbox"><div id="karte"></div><div class="orte leiste">${m.offen.map(i => landSchild(i, { ok: true, an: da ? m.land === i : meine === i, extra: net_ ? `<span class="stimmen">${wer(i)}</span>` : '' })).join('')}</div></div></div><div class="scroll">${wertung ? punkte('Zwischenstand') : ''}</div></div></div>`, () => net_ ? quitRoom() : home());
  karte($('#karte'), { offen: i => m.offen.includes(i), auswahl: da ? m.land : meine, fahrer: [cfg.driver, cfg.kart, cfg.reifen, cfg.lack], zusatz: i => net_ ? `<span class="stimmen">${wer(i)}</span>` : '', onPick: i => ui.querySelector(`[data-land="${i}"]`)?.click() });
  $('.breitlinks tr.ich')?.scrollIntoView({ block: 'center' }); on('[data-land]', (_, e) => { const land = +e.dataset.land; if (da) return; if (net_) net.send({ t: 'stimme', land }); else if (serie.waehle(land)) { wahl({ ...m, land }); soloRace(); } });
}
// Siegerehrung am Startplatz der letzten Strecke
async function ehrung(S) {
  const net_ = game.kind === 'net', top = wertung.res.slice(0, 3), place = wertung.res.findIndex(r => r.id === wertung.me) + 1; await busy(async () => { view.openPodest(top, S.art); await view.warm(); }, 'Siegerehrung');
  show('sieger', `<div class="ehrung"><h1>${serienName(S)}</h1><div class="treppe">${[1, 0, 2].filter(i => top[i]).map(i => `<div class="p${i + 1}"><b>${i + 1}. ${esc(labelOf(top[i]))}</b><span>${top[i].total} Punkte</span></div>`).join('')}</div><div class="fuss"><button class="btn" id="w">Wertung</button><span class="mitte">${place > 3 ? `Du bist ${place}. von ${wertung.res.length}` : ''}</span>${net_ ? lobby?.host === myId ? '<button class="btn los" id="n" data-first>Zurück in den Raum</button>' : '<button class="btn los" id="n" data-first>Raum verlassen</button>' : '<button class="btn los" id="n" data-first>Zum Hauptmenü</button>'}</div></div>`, () => net_ ? quitRoom() : home());
  snd.song(null); snd.play('ehrung'); on('#w', () => results(wertung.lauf, S)); on('#n', () => net_ && lobby?.host === myId ? net.send({ t: 'back' }) : back());
}
// Ergebnis im Zeitrennen: Runden im Vergleich zur alten Bestzeit und die Bestenliste
function zeitOver() {
  const { fahrt, best, alt } = game.zeit, R = fahrt.runden, id = TRACKS[game.race.track].id, i = eintragen(id, game.race.level, fahrt, { name: cfg.name, driver: cfg.driver, kart: cfg.kart, reifen: cfg.reifen, lack: cfg.lack }), L = liste(game.race.track, game.race.level), s = R.at(-1), rund = (r, j) => r[j] - (r[j - 1] ?? 0), kurz = Math.min(...R.map((_, j) => rund(R, j)));
  game.buch?.zeit(!!best && i === 0); if (document.pointerLockElement) { screen = 'results'; document.exitPointerLock(); }
  const runden = R.map((_, j) => `<tr class="${rund(R, j) === kurz ? 'gut' : ''}"><td>${j + 1}</td><td>${time(rund(R, j))}</td><td class="r">${best ? diff(rund(R, j) - rund(best.r, j)) : ''}</td></tr>`).join(''), tafel = L.map((z, j) => `<tr class="${j === i ? 'ich' : ''}"><td>${j + 1}</td><td style="width:6rem"><img src="${pics.drivers[z.driver]}" alt=""></td><td>${time(z.s)}</td><td class="r"><small>${KARTS[z.kart]?.name ?? ''}</small></td></tr>`).join('');
  show('results', `<div class="board"><h1>${!alt.length ? 'Erste Zeit' : i === 0 ? 'Neue Bestzeit' : 'Im Ziel'}: ${time(s)}${best ? ` (${diff(s - best.s)})` : ''}</h1><div class="zwei voll"><div class="scroll"><h2 style="margin-top:0">Deine Runden</h2><table>${runden}</table></div><div class="scroll"><h2 style="margin-top:0">${TRACKS[game.race.track].ort}, ${LEVELS[game.race.level]}</h2><table>${tafel}</table></div></div><div class="fuss"><button class="btn still" id="x">Zum Hauptmenü</button><span class="mitte"></span><button class="btn" id="o">Andere Strecke</button><button class="btn los" id="n" data-first>Noch einmal</button></div></div>`, home);
  hud.hidden = true; snd.stille(); snd.song('menu'); on('#x', home); on('#n', soloRace); on('#o', async () => { leave(); await demo(); solo(); });
}
// Wem folgt die Kamera? Wer beim K.-o. online raus ist, schaut nach einem Moment dem Führenden zu
function blick(g) {
  const k = g.race.karts[g.me]; if (!k.raus || g.kind !== 'net') return g.me; g.rausAt ??= performance.now(); if (performance.now() - g.rausAt < 3000) return g.me;
  if (g.zu === undefined || g.race.karts[g.zu].raus) { g.zu = g.race.order[0].id; view.snapCam = true; hud.classList.add('raus'); } return g.zu;
}
function soloOver() {
  if (game.zeit) return zeitOver();
  const res = game.race.results(); results(serie ? serie.werte(res, r => r.cpu ? 'c' + r.name : 'me') : res, serie?.info());
}

/* ---------- Anzeige ---------- */
let base, mapF; const mc = $('#map').getContext('2d');
function mapBase(T) { const rand = T.arena ? T.hw[0] + T.shoulder - 4 : 0, x0 = Math.min(...T.x) - rand, x1 = Math.max(...T.x) + rand, z0 = Math.min(...T.z) - rand, z1 = Math.max(...T.z) + rand, k = 300 / Math.max(x1 - x0, z1 - z0); mapF = (x, z) => [180 - (x - (x0 + x1) / 2) * -k, 180 + (z - (z0 + z1) / 2) * k]; base = document.createElement('canvas'); base.width = base.height = 360; const c = base.getContext('2d'); c.lineJoin = 'round'; for (const [w, s] of T.arena ? [[2 * rand * k + 9, '#1d1d1b'], [2 * rand * k, '#fff']] : [[24, '#1d1d1b'], [15, '#fff']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); for (let i = 0; i < T.N; i += 3) c.lineTo(...mapF(T.x[i], T.z[i])); c.closePath(); c.stroke(); } if (T.arena) return; const a = mapF(T.x[0] - T.tz[0] * 10, T.z[0] + T.tx[0] * 10), b = mapF(T.x[0] + T.tz[0] * 10, T.z[0] - T.tx[0] * 10); c.strokeStyle = '#d8232a'; c.lineWidth = 7; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
const put = (el, v) => { if (el.__v !== v) { el.__v = v; el.textContent = v; } }; const E = { pos: $('#pos b'), posn: $('#pos span'), lap: $('#laps b'), time: $('#laps span'), spd: $('#speed b'), imgs: [], n: $('#slot i') }; let hudT = 0;
// Hinweis, wenn etwas auf dich zukommt oder an deinem Kart hängt: [Item, Text, Zahl, eilig]
function danger(race, k) {
  if (k.fin) return null; if (k.uhr > 0) return [ITEM.UHR, 'Remple jemanden an!', Math.ceil(k.uhr), k.uhr < 3];
  if (k.zettel > TICKET.on) return [ITEM.ZETTEL, 'Strafzettel im Anflug', '', true]; let d = 60; for (const o of race.shots) if (o.type === 2 && o.own !== k.id) { if (race.T.arena) { if (o.n === k.id) d = Math.min(d, Math.hypot(o.x - k.x, o.z - k.z)); continue; } const q = mod(k.s - o.s + race.T.len / 2, race.T.len) - race.T.len / 2; if (q > 0 && q < d) d = q; }
  if (d < 60) return [ITEM.ZWERG, 'Gartenzwerg hinter dir', Math.round(d) + ' m', d < 22]; if (k.wirr > 0) return [ITEM.SCHILD, 'Links ist rechts, rechts ist links', '', false]; return k.zettel > 0 ? [ITEM.ZETTEL, 'Strafzettel, du fährst langsamer', '', false] : null;
}
// Oben in der Mitte: beim K.-o. die Kehrmaschine mit Countdown, im Team-Rennen der Punktestand
const herzen = n => n === 1 ? '1 Herz' : `${n} Herzen`;
function standHud(race, k) {
  if (race.regel === 'arena') {
    const S = E.stand ??= { el: $('#stand'), p: $('#stand p'), b: $('#stand b') }, e = race.order[0], t = Math.ceil(race.rest / race.pace); put(S.p, race.tick <= 0 ? 'Gleich geht es los' : e === k ? 'Du führst, halte sie fest!' : `${labelOf(e)} führt mit ${herzen(e.herz)}`); put(S.b, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); S.el.classList.toggle('eilig', t <= 10 && race.tick > 0 && !race.over);
  } else if (race.regel === 'ko') {
    const S = E.stand ??= { el: $('#stand'), p: $('#stand p'), b: $('#stand b') }, n = race.koNoch, t = Math.max(0, race.koZeit / race.pace), letzt = !k.raus && n > 1 && race.letzter === k && k.clock > 0;
    put(S.p, k.raus ? game.zu === undefined ? 'Du bist raus' : `Du schaust ${labelOf(race.karts[game.zu])} zu` : letzt ? 'Du bist Letzter, gib Gas!' : n > 1 ? `Noch ${n} im Rennen` : 'Alle anderen sind raus'); put(S.b, n > 1 ? Math.ceil(t) : ''); S.el.classList.toggle('letzt', letzt); S.el.classList.toggle('eilig', letzt && t < 4);
  } else if (race.regel === 'team') { const S = E.team ??= [...document.querySelectorAll('#teams p')], P = race.teamPunkte(); S.forEach((e, i) => { put(e, i ? `${P[1]}  ${TEAMS[1].name}` : `${TEAMS[0].name}  ${P[0]}`); e.classList.toggle('mein', k.team === i); e.classList.toggle('vorne', P[i] > P[1 - i]); }); }
}
// Unter dem Kart füllt sich beim Driften ein Balken je Turbostufe. Das Lenkrad leuchtet, solange der Assistent eingreift
function driftHud(k) {
  const D = E.drift ??= { el: $('#drift'), b: [...document.querySelectorAll('#drift i')], h: $('#hilfe') }, an = !!k.dd && !k.fin; if (D.an !== an) { D.el.hidden = !(D.an = an); if (an) $('#hint').style.opacity = 0; }
  if (an) { let lv = 0; D.b.forEach((b, i) => { const v = Math.max(0, Math.min(1, (k.charge - (DRIFT_T[i - 1] ?? 0)) / (DRIFT_T[i] - (DRIFT_T[i - 1] ?? 0)))); b.style.setProperty('--v', v.toFixed(2)); if (v === 1) lv = i + 1; }); if (D.lv !== lv) D.el.className = 'st' + (D.lv = lv); }
  const h = !cfg.hilfe || game.race.T.arena ? 0 : (D.zu = Math.max(k.lenkt || 0, (D.zu || 0) - .08)) > .12 ? 2 : 1; if (D.st !== h) { D.st = h; D.h.toggleAttribute('hidden', !h); D.h.classList.toggle('an', h === 2); }
}
function drawHud(now) {
  if (now - hudT < 32) return; hudT = now; const { race, me } = game, k = race.karts[me], L = Math.min(race.laps, Math.max(1, Math.floor(k.prog / race.T.len) + 1));
  put(E.pos, k.rank); put(E.posn, '.'); const p = $('#pos'); if (p.__r !== k.rank) { p.className = `p${k.rank}`; void p.offsetWidth; p.classList.add('pop'); p.__r = k.rank; }
  standHud(race, k); put(E.lap, race.regel === 'arena' ? herzen(k.herz) : race.regel === 'ko' ? `Runde ${L}` : `Runde ${L}/${race.laps}`); put(E.time, race.regel === 'arena' ? '' : time(Math.max(0, (k.raus || k.fin || k.clock) / HZ / race.pace))); put(E.spd, Math.round(Math.abs(k.v) * 3.1 * race.pace));
  const it = k.roul > 0 ? 1 + Math.floor(now / 80) % (ITEMS.length - 1) : k.item; if (E.v !== it) { if (E.v) E.imgs[E.v].hidden = true; if (it) E.imgs[it].hidden = false; E.v = it; } put(E.n, k.itemN > 1 ? '×' + k.itemN : '');
  driftHud(k); const Z = game.zeit;
  const w = danger(race, k), D = E.warn ??= { el: $('#warn'), img: $('#warn img'), p: $('#warn p'), b: $('#warn b') }, wk = w ? w[0] * 2 + w[3] : 0; if (D.k !== wk) { D.k = wk; D.el.hidden = !w; if (w) { D.img.src = pics.items[w[0]]; D.el.classList.toggle('eilig', w[3]); } } if (w) { put(D.p, w[1]); put(D.b, w[2]); }
  mc.clearRect(0, 0, 360, 360); mc.drawImage(base, 0, 0); if (race.T.arena) { mc.fillStyle = '#e2558f'; race.T.herzen.forEach((h, i) => { if (race.herzT[i] > 0) return; const [x, z] = mapF(h.x, h.z); mc.beginPath(); mc.arc(x, z, 4, 0, 7); mc.fill(); }); for (const o of race.shots) if (o.type === 4) { const [x, z] = mapF(o.x, o.z), g = o.n > 1; mc.fillStyle = g ? '#ffb400' : '#e2558f'; mc.beginPath(); mc.arc(x, z, g ? 13 + 2 * Math.sin(now / 90) : 4, 0, 7); mc.fill(); if (g) { mc.lineWidth = 4; mc.strokeStyle = '#1d1d1b'; mc.stroke(); } } }
  for (const o of [...race.order].reverse()) { if (o.dead > 0) continue; const [x, z] = mapF(o.x, o.z), mine = o === k; mc.beginPath(); mc.arc(x, z, mine ? 15 : 8, 0, 7); mc.fillStyle = mine ? '#ffcf1f' : race.regel === 'team' ? TEAMS[o.team].css : '#' + DRIVERS[o.driver].color.toString(16).padStart(6, '0'); mc.fill(); mc.lineWidth = mine ? 5 : 2.5; mc.strokeStyle = mine ? '#d8232a' : '#1d1d1b'; mc.stroke(); }
  if (view.kehr && race.koNoch > 1) { const p = view.kehr.root.position, [x, z] = mapF(p.x, p.z); mc.fillStyle = '#ff7a14'; mc.lineWidth = 4; mc.strokeStyle = '#1d1d1b'; mc.beginPath(); mc.roundRect(x - 11, z - 11, 22, 22, 5); mc.fill(); mc.stroke(); }
  if (Z?.geist && Z.geist.at(k.clock, E.g ??= {})) { const [x, z] = mapF(E.g.x, E.g.z); mc.beginPath(); mc.arc(x, z, 11, 0, 7); mc.fillStyle = 'rgba(150,205,255,.75)'; mc.fill(); mc.lineWidth = 3; mc.strokeStyle = '#fff'; mc.stroke(); }
  if (hint.dev !== input.device && screen === 'race') hint(); if (k.clock > 5 * HZ) $('#hint').style.opacity = 0;
}
const USE = { [ITEM.WURST]: '', [ITEM.KAFFEE]: 'schluck', [ITEM.BLITZER]: '', [ITEM.SCHIRM]: 'schirm', [ITEM.RAKETE]: 'rakete', [ITEM.SEIL]: 'seil', [ITEM.FASS]: 'fass', [ITEM.UHR]: '', [ITEM.ZETTEL]: '' };
// Töne und Einblendungen aus dem Vergleich mit dem letzten Schritt
function react() {
  const { race, me, was: W } = game, k = race.karts[me], up = (f, m = .05) => k[f] > (W[f] || 0) + m, seite = (x, z) => { const dx = x - k.x, dz = z - k.z; return -(dx * Math.cos(k.yaw) - dz * Math.sin(k.yaw)) / Math.max(6, Math.hypot(dx, dz)); };
  if (k.clock <= 0) { const n = Math.ceil(-k.clock / HZ), l = $('#lights'); if (n <= 3 && n > 0 && W.n !== n) { l.children[3 - n].classList.add('an'); snd.play('count'); } W.n = n; } else if (!W.go) { W.go = 1; if (k.clock < 90) { $('#lights').className = 'gruen'; snd.play('go'); call('Los!'); } setTimeout(() => $('#lights').style.opacity = 0, 900); }
  if (race.finale && !W.finale && race.T.abk.some(a => a.finale)) { W.finale = 1; setTimeout(() => call('Neuer Weg offen!'), 1800); } if (k.flug && !W.flug) { snd.play('boost'); call('Abkürzung!'); } W.flug = k.flug;
  if (up('boost', .3)) { snd.play('boost'); input.rumble(.5, 180); } if (up('spin', .2)) { snd.play('hit'); input.rumble(1, 350); } if (up('squash', .2)) { snd.play('slam'); input.rumble(1, 500); } if (!race.solo) race.boxT.forEach((v, i) => { const b = race.T.boxes[i], fresh = v > 0 && !(W.boxT?.[i] > 0); if (!fresh || k.clock < (W.popped?.[i] ?? 0)) return; const r = Math.hypot(b.x - k.x, b.z - k.z); if (r > 45) return; (W.popped ??= {})[i] = k.clock + 40; snd.play('box', r < 5 ? 1 : .35 * (1 - r / 45), r < 5 ? 0 : seite(b.x, b.z)); if (r < 5) input.rumble(.3, 90); }); W.boxT = [...race.boxT]; if (k.item && !W.item) snd.play('item'); if (k.item !== W.item && !k.item && W.item || k.itemN < W.itemN) { const n = USE[W.item] ?? 'use'; if (n) snd.play(n); } if (k.roul > 0 && k.clock % 5 === 0) snd.play('roul');
  const lv = k.dd ? DRIFT_T.filter(q => k.charge >= q).length : 0; if (lv > (W.lv || 0)) snd.play('charge', lv); if (lv > (W.lv || 0)) input.rumble(.2 + lv * .12, 70); if (k.air && !W.air && k.prev & DRIFT && k.vy > 2) snd.play('hop'); if (k.dead > 0 && !(W.dead > 0) && k.y < sample(race.T, k.s).y - 8) snd.play('splash'); if (k.lift > 0 && !(W.lift > 0)) snd.play('bug'); if (k.crane && !W.crane) call('Festhalten!'); if (k.trick && !W.trick) snd.play('charge', 2);
  if (k.slow > (W.slow || 0) + .2) call('Du hängst am Seil!'); if (k.wirr > (W.wirr || 0) + .2) { call('Umleitung!'); snd.play('wirr'); input.rumble(.6, 250); } if (k.zettel > (W.zettel || 0) + .2) snd.play('zettel'); if (k.zettel > 0 && k.zettel <= TICKET.on && W.zettel > TICKET.on) { call('Strafzettel!'); snd.play('stempel'); input.rumble(.5, 200); }
  // Gartenzwerge trippeln, Uhren ticken und knallen, je nach Entfernung lauter
  const far = (x, z, r) => Math.max(0, 1 - Math.hypot(x - k.x, z - k.z) / r); for (const o of race.shots) if (o.type === 2) { const v = far(o.x, o.z, 55); if (!(o.id <= (W.dwarf || 0))) { W.dwarf = o.id; if (v) snd.play('zwerg', v, seite(o.x, o.z)); } if (v && (k.clock + o.id * 3) % 8 === 0) snd.play('schritt', v, seite(o.x, o.z)); }
  for (const o of race.karts) { const v = o === k ? 1 : far(o.x, o.z, 40), u = o.__u ??= {}, n = o.uhr ? Math.floor(view.tack(o, o.uhr) * 2) : 0; if (o.uhr && !u.uhr && v) snd.play('gib', v, o === k ? 0 : seite(o.x, o.z)); else if (o.uhr && n !== u.n && v) snd.play(n % 2 ? 'tack' : 'tick', v * (o.uhr < 2.2 ? 1.5 : 1), o === k ? 0 : seite(o.x, o.z)); if (u.uhr && !o.uhr && !(o.uhrS > 0) && !o.fin) { const q = o === k ? 1 : far(o.x, o.z, 90); if (q) snd.play('knall', q, o === k ? 0 : seite(o.x, o.z)); if (o === k) input.rumble(1, 600); } u.uhr = o.uhr; u.n = n; } const lap = race.T.arena ? 0 : Math.floor(k.prog / race.T.len); if (lap > (W.lap ?? 0) && lap > 0 && !k.fin && k.clock > 0) { if (lap === race.laps - 1) { call('Letzte Runde!'); snd.play('last'); snd.song(TRACKS[race.track].id, true); } else snd.play('lap'); } W.lap = Math.max(W.lap ?? 0, lap);
  if (race.regel === 'ko' && k.clock > 0) {
    if (k.raus && !W.raus) { call('Rausgefegt!'); snd.play('kehr'); input.rumble(1, 700); if (game.kind === 'solo') { snd.song(null); snd.play('end'); game.endAt = performance.now() + 3800; } }
    for (const o of race.karts) if (o !== k && o.raus && !(W.weg?.[o.id])) { (W.weg ??= {})[o.id] = 1; const v = far(o.x, o.z, 70); if (v) snd.play('kehr', v, seite(o.x, o.z)); else if (!k.raus) snd.play('lap', .5); }
    const n = !k.raus && race.koNoch > 1 && race.letzter === k ? Math.ceil(race.koZeit / race.pace) : 9; if (n < 6 && n > 0 && n !== W.piep) snd.play('piep', n < 3 ? 1 : .7); W.piep = n;
  }
  if (race.regel === 'arena' && k.clock > 0) {
    const n = k.herz - (W.herz ?? k.herz); if (n >= JAGD.wert) { snd.play('gold'); call(`${JAGD.wert} Herzen!`); input.rumble(.6, 300); } else if (n > 0) snd.play('herz'); else if (n < 0) { snd.play('herzweg'); $('#laps').classList.remove('minus'); void $('#laps').offsetWidth; $('#laps').classList.add('minus'); } W.herz = k.herz;
    for (const o of race.shots) if (o.type === 4 && o.n > 1 && !(o.id <= (W.goldig || 0))) { W.goldig = o.id; call('Goldenes Herz!'); snd.play('goldda'); }
    const t = race.rest / race.pace, s = Math.ceil(t); if (t < 30 && !W.schluss) { W.schluss = 1; call('Noch 30 Sekunden!'); snd.play('last'); snd.song(TRACKS[race.track].id, true); } if (s < 11 && s > 0 && s !== W.piep) snd.play('piep', s < 4 ? 1 : .7); W.piep = s;
    if (k.rank === 1 && W.rank > 1 && !k.fin && k.clock > (W.vorn || 0)) { W.vorn = k.clock + 6 * HZ; call('Du führst!'); snd.play('up'); snd.jubel(.5); }
  } else if (W.rank && k.rank !== W.rank && k.clock > 60 && !k.fin && !k.raus) { snd.play(k.rank < W.rank ? 'up' : 'down'); if (k.rank < W.rank) snd.jubel(.5); }
  if (k.fin && !W.fin) { call(race.solo ? 'Im Ziel!' : k.rank === 1 ? 'Sieg!' : `${k.rank}. Platz`); snd.song(null); snd.play(k.rank <= 3 ? 'win' : 'end'); game.endAt = performance.now() + 3200; }
  for (const o of race.karts) { if (o === k) continue; const d = Math.hypot(o.x - k.x, o.z - k.z), w = o.__w ??= {}; if (d < 45) { const v = 1 - d / 45; if (o.spin > (w.spin || 0) + .2) snd.play('hit', v * .6, seite(o.x, o.z)); if (o.squash > (w.squash || 0) + .2) snd.play('slam', v, seite(o.x, o.z)); if (o.emp > (w.emp || 0) + .2) snd.play('flash', v, seite(o.x, o.z)); } w.spin = o.spin; w.squash = o.squash; w.emp = o.emp; } if (up('emp', .2)) snd.play('flash');
  race.T.presses.forEach((p, i) => { const h = pressDown(p, k.clock * DT), q = Math.abs(mod(p.s - k.s + race.T.len / 2, race.T.len) - race.T.len / 2); if (h >= 1 && !(W['p' + i] >= 1) && q < 55) snd.play('slam', .7 * (1 - q / 55)); W['p' + i] = h; });
  if (W.kx !== undefined && k.clock > 30) { const stoss = Math.hypot(k.kx - W.kx, k.kz - W.kz); if (stoss > 3) { snd.play('rempler', Math.min(1, .3 + stoss / 14)); input.rumble(.35, 90); } }
  for (const f of ['boost', 'spin', 'squash', 'roul', 'item', 'itemN', 'dd', 'dead', 'lift', 'crane', 'slow', 'rank', 'fin', 'emp', 'trick', 'wirr', 'zettel', 'kx', 'kz', 'raus']) W[f] = k[f]; W.lv = lv;
  const dx = Math.sin(k.yaw), p = sample(race.T, k.s), wz = race.T.waters.length ? zone(race.T.waters, race.T, k.s) : null; snd.tick(race, k, { an: !hud.hidden, boden: wz && !wz.under ? 'wasser' : Math.abs(k.d) > p.hw + .9 ? 'gras' : '', tunnel: view.gl || 0, wasser: view.wetV || 0, dt: DT / race.pace });
  if (dx * p.tx + Math.cos(k.yaw) * p.tz < -.4 && k.v > 5 && !k.spin && !k.fin && !race.T.arena) { if ((W.wrong = (W.wrong || 0) + 1) % 120 === 50) call('Falsche Richtung!'); } else W.wrong = 0;
}

// Zeitrennen: Fahrt mitschreiben und nach jeder Runde die Zeit mit der Bestzeit vergleichen
function runde(g) {
  const Z = g.zeit, k = g.race.karts[g.me], n = Z.fahrt.step(k); if (Z.geist && k.clock > 0 && !k.fin && k.clock % 12 === 0) { const d = Z.geist.abstand(k), e = $('#gap'); e.textContent = diff(d); e.className = d <= 0 ? 'vorn' : 'hinten'; } if (!n) return; const R = Z.fahrt.runden, B = Z.best?.r, d = B ? R[n - 1] - B[n - 1] : null, p = document.createElement('p'); p.innerHTML = `Runde ${n} <b>${time(R[n - 1] - (R[n - 2] ?? 0))}</b>${d === null ? '' : ` <i class="${d <= 0 ? 'vorn' : 'hinten'}">${diff(d)}</i>`}`; $('#splits').append(p);
}

/* ---------- Bedienung der Menüs mit Tastatur und Controller ---------- */
const focusables = r => [...r.querySelectorAll('button:not([disabled]),input:not([disabled])')];
function move(dx, dy) {
  const root = $('#keys').hidden ? ui : $('#keys'), cur = document.activeElement, all = focusables(root); if (!all.includes(cur)) { all[0]?.focus(); return; }
  if (cur.type === 'range' && dx) { cur[dx > 0 ? 'stepUp' : 'stepDown'](2); cur.dispatchEvent(new Event('input')); return; }
  const a = cur.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2; let best, bs = 1e9; for (const e of all) { if (e === cur) continue; const b = e.getBoundingClientRect(), x = (b.left + b.right) / 2 - ax, y = (b.top + b.bottom) / 2 - ay, f = x * dx + y * dy, gapv = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), side = Math.abs(dx ? y : x); if (f <= 4 || dx && gapv > 0) continue; const s = f + side * .5 + gapv * 2; if (s < bs) { bs = s; best = e; } }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); snd.play('move'); }
}
function board(inp) { // Bildschirmtastatur für den Controller
  const K = $('#keys'); let v = inp.value; const chars = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜß0123456789.:-']; K.hidden = false; K.innerHTML = `<div><p></p><section>${chars.map(c => `<button>${c}</button>`).join('')}<button class="breit" data-x="del">Löschen</button><button class="breit" data-x="ok">Fertig</button></section></div>`; const p = K.querySelector('p'), up = () => p.textContent = v; up();
  const close = board.close = () => { inp.value = v; inp.dispatchEvent(new Event('input')); K.hidden = true; inp.focus(); board.close = null; }; K.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.x === 'ok') return close(); v = b.dataset.x ? v.slice(0, -1) : (v + (inp.id === 'n' && v ? b.textContent.toLowerCase() : b.textContent)).slice(0, inp.maxLength > 0 ? inp.maxLength : 80); up(); }); K.querySelector('button').focus();
}
input.onlook = (x, y) => view.mouse(x, y);
input.onpress = (c, dev, e) => {
  snd.start(); if (c === 'F11' && !app) { e?.preventDefault(); return full(); } const act = a => cfg[dev][a].includes(c);
  if (screen === 'race') { if (act('pause') && performance.now() - lockLost > 300) { input.hit.clear(); pause(); } else if (act('cam')) { cfg.free = !cfg.free; save(); applyView(); toast(cfg.free ? 'Kamera: frei umschauen' : 'Kamera: fährt mit'); if (cfg.free) lock(); else document.exitPointerLock?.(); } else if (act('hilfe')) { cfg.hilfe = !cfg.hilfe; save(); toast(cfg.hilfe ? 'Lenkassistent an' : 'Lenkassistent aus'); } return; }
  const text = document.activeElement?.type === 'text';
  if (dev === 'pad') { const d = { B12: [0, -1], B13: [0, 1], B14: [-1, 0], B15: [1, 0], 'A1-': [0, -1], 'A1+': [0, 1], 'A0-': [-1, 0], 'A0+': [1, 0] }[c]; if (d) return move(...d); if (c === 'B0') { if (text) return board(document.activeElement); document.activeElement?.click(); } if (c === 'B1') { if (board.close) return board.close(); snd.play('back'); back?.(); } if (c === 'B9' && screen === 'pause') resume(); }
  else if (dev === 'keys' && e?.type === 'keydown') { const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c]; if (d && !(text && d[0])) { e.preventDefault(); move(...d); } if (c === 'Escape' && performance.now() - lockLost > 300) { snd.play('back'); back?.(); } }
};
addEventListener('pointerdown', () => snd.start());

/* ---------- Hauptschleife ---------- */
// Chromium hebt die 60-FPS-Grenze nur auf, wenn sich auch neben der 3D-Fläche etwas ändert. Dafür flackert ein unsichtbarer Punkt.
const tick = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tick' })); let odd = false;
let lastT = performance.now(), next = 0, fc = 0, ft = 0; const stats = globalThis.__gk = { cfg, view, input, snd, get game() { return game; }, get screen() { return screen; }, get lobby() { return lobby; }, go: { home, solo, startSolo, garage, settings, online, room, handle, results, demo, ehrung, wahl, achievements }, erfolge, pick, frames: 0 };
function frame(now) {
  requestAnimationFrame(frame); if (app) tick.style.opacity = (odd = !odd) ? '.99' : '1'; if (stats.halt) return; const gap = 1000 / cfg.fps; if (now < next - .15) return; next = Math.max(next + gap, now - gap); const span = now - lastT, real = Math.min(.25, span / 1000); lastT = now; stats.frames++;
  if (++fc && now - ft > 500) { if (cfg.showFps) $('#fps').textContent = Math.round(fc * 1000 / (now - ft)) + ' FPS'; fc = 0; ft = now; }
  input.active = screen === 'race'; input.poll(real); if (screen === 'garage') return view.frameGarage(real); if (view.podest && screen !== 'race') return view.framePodest(real); if (!game) return;
  const t0 = performance.now(), g = game, still = g.kind === 'solo' && (screen === 'pause' || screen === 'settings'), demo_ = g.kind === 'demo'; if (still) return;
  g.acc += real * (g.nr?.rate ?? g.race.pace); while (g.acc >= DT) { g.acc -= DT; if (demo_) { g.race.step({}); continue; } const i = screen === 'race' ? (stats.auto && g.race.karts[g.me].clock > -80 ? (input.step(), g.race.think(g.race.karts[g.me])) : input.step()) : [0, 0]; if (cfg.hilfe) i[1] |= HILFE; if (g.nr) g.nr.step(i); else g.race.step({ [g.me]: i }); if (g.zeit) runde(g); if (!g.nr || g.nr.live) { g.buch?.step(); react(); } }
  const t1 = performance.now(), rec = !demo_ && screen === 'race' && !document.hidden; if (rec) log.gpuStart(); view.frame(real, g.race, g.acc / DT, blick(g), { err: g.nr?.err, back: !demo_ && screen === 'race' && input.is('look'), demo: demo_ }); log.gpuEnd(); if (!demo_ && !hud.hidden) drawHud(now); if (rec) log.frame(span, t1 - t0, performance.now() - t1, () => { const k = g.race.karts[g.me]; return `Runde ${Math.max(1, Math.floor(k.prog / g.race.T.len) + 1)} bei ${Math.round(k.s / g.race.T.len * 100)} % der Strecke`; }); else if (log.run) log.run.skip = 5;
  if (g.kind === 'solo' && g.endAt && screen === 'race' && (g.race.over && now > g.endAt)) { g.endAt = 0; soloOver(); }
}
addEventListener('resize', () => view.resize());
(async () => { await Promise.all(['64px Titan', '700 40px Barlow', '500 40px Barlow'].map(f => document.fonts.load(f))); applyView(); $('#fps').hidden = !cfg.showFps; pics = view.pictures(); stats.pics = pics; E.imgs = pics.items.map(u => { if (!u) return null; const i = new Image(); i.src = u; i.alt = ''; i.hidden = true; $('#slot').prepend(i); return i; }); await Promise.all(E.imgs.map(i => i?.decode().catch(() => {}))); if (globalThis.achievementDatei) erfolge.abgleich(await achievementDatei.lesen().catch(() => null)); await home(); if (app) snd.start(); else snd.laden(); if (new URLSearchParams(location.search).get('raum')) online(); requestAnimationFrame(frame); stats.ready = true; })();
