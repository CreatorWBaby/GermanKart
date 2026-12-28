// Spielregeln: Fahrphysik, Items, CPU-Fahrer, Rennen. Läuft unverändert im Browser und auf dem Server.
// Alles rechnet in festen Schritten (60 pro Sekunde), unabhängig von der Bildrate.
import { buildTrack, sample, place, project, ground, inGap, VOID, mod, clamp, pressDown, pressHits, rollerD, PRESS, TRAIN, TIDE, WIND, trainD, tideAt, gust, within, zone, surf } from './track.js';

export const HZ = 60, DT = 1 / HZ, COUNTDOWN = 4 * HZ, MAX_KARTS = 24, SOLO_KARTS = 17, LAPS = 3;
export const POINTS = [30, 26, 23, 21, 19, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1];

// Fahrer unterscheiden sich nur im Aussehen, alle fahren gleich. Werte haben nur die Karts.
// 24 Berufe und 24 Karts: In einem Rennen kommt nichts doppelt vor. Fahrer: Aussehen in berufe.js, Gepäck in gepaeck.js. Karts: Aufbau in karts.js.
export const DRIVERS = [
  { name: 'Bruno Brot', job: 'Bäcker', color: 0xf7b32b },
  { name: 'Ronja Ruß', job: 'Schornsteinfegerin', color: 0x3b3f4c },
  { name: 'Kalle Kohle', job: 'Bergmann', color: 0x7a5238 },
  { name: 'Frieda Flut', job: 'Fischerin', color: 0xffd400 },
  { name: 'Florian Funke', job: 'Feuerwehrmann', color: 0xe22b26 },
  { name: 'Petra Blau', job: 'Polizistin', color: 0x2166d1 },
  { name: 'Mörtel-Manni', job: 'Maurer', color: 0xff7a1a },
  { name: 'Helga Hopfen', job: 'Brauerin', color: 0x2f9e4f },
  { name: 'Timo Taste', job: 'IT-ler', color: 0x7b4fd6 },
  { name: 'Hannes Heu', job: 'Bauer', color: 0x5d8f2f },
  { name: 'Holger Hobel', job: 'Tischler', color: 0xc98a4b },
  { name: 'Dr. Pia Puls', job: 'Ärztin', color: 0x19b5a5 },
  { name: 'Paula Paket', job: 'Postbotin', color: 0x5ac8ff },
  { name: 'Wolle Wurst', job: 'Metzger', color: 0xff8f9c },
  { name: 'Gerda Gießkanne', job: 'Gärtnerin', color: 0xa8e03a },
  { name: 'Tonnen-Toni', job: 'Müllwerker', color: 0x98a3b3 },
  { name: 'Lola Locke', job: 'Friseurin', color: 0xff3fa0 },
  { name: 'Käpt’n Knut', job: 'Kapitän', color: 0x17307a },
  { name: 'Bea Biene', job: 'Imkerin', color: 0xffe9a8 },
  { name: 'Fritz Fichte', job: 'Förster', color: 0x1f5c3a },
  { name: 'Stella Stern', job: 'Astronautin', color: 0xf2f5fa },
  { name: 'Selma Schraube', job: 'Mechanikerin', color: 0x8c1f3c },
  { name: 'Karo Klecks', job: 'Malerin', color: 0xc7a0ff },
  { name: 'Lars Lok', job: 'Lokführer', color: 0x0a7384 },
];
// Fahrwerte: Tempo, Beschleunigung, Lenkung, Gewicht (0 = mittel). Es gibt sechs Arten mit je vier Karts, damit das Aussehen frei wählbar bleibt.
// Alle Karts sind gleich groß und haben dieselbe Trefferfläche.
const RUND = [0, 0, 0, 0], SCHWER = [2, -1, -1, 2], FLINK = [-1, 2, 1, -2], WENDIG = [-1, 0, 2, 0], LEICHT = [1, 1, -1, -1], ZIELT = [1, -1, 1, 0];
export const KARTS = [
  { name: 'Seifenkiste', info: 'Kann alles ein bisschen', stats: RUND },
  { name: 'Badewanne', info: 'Schwer und schnell', stats: SCHWER },
  { name: 'Bollerwagen', info: 'Zieht sofort los', stats: FLINK },
  { name: 'Rasenmäher', info: 'Beißt sich in jede Kurve', stats: WENDIG },
  { name: 'Strandkorb', info: 'Urlaub mit vier Rädern', stats: RUND },
  { name: 'Einkaufswagen', info: 'Leicht, laut und sofort weg', stats: FLINK },
  { name: 'Getränkekiste', info: 'Schnell und genau, braucht Anlauf', stats: ZIELT },
  { name: 'Spreewaldgurke', info: 'Flutscht vorne weg, mag weite Kurven', stats: LEICHT },
  { name: 'Pommesschale', info: 'Frisch, leicht und spritzig', stats: FLINK },
  { name: 'Schubkarre', info: 'Dreht auf dem Bierdeckel', stats: WENDIG },
  { name: 'Kinderwagen', info: 'Klein in der Kurve, groß am Start', stats: FLINK },
  { name: 'Wanderstiefel', info: 'Findet auf jedem Weg Halt', stats: WENDIG },
  { name: 'Kirschtorte', info: 'Schnell und genau, braucht Anlauf', stats: ZIELT },
  { name: 'Mülltonne', info: 'Rollt schwer und lässt sich nicht schubsen', stats: SCHWER },
  { name: 'Briefkasten', info: 'Eilsendung: geradeaus am besten', stats: LEICHT },
  { name: 'Gießkanne', info: 'Gießt sich durch jede Kurve', stats: WENDIG },
  { name: 'Sofa', info: 'Bequem und ausgeglichen', stats: RUND },
  { name: 'Schlitten', info: 'Leicht und flott, rutscht weit', stats: LEICHT },
  { name: 'U-Boot', info: 'Läuft ruhig und trifft jede Linie', stats: ZIELT },
  { name: 'Zeppelin', info: 'Leicht wie Luft, schnell auf der Geraden', stats: LEICHT },
  { name: 'Dampflok', info: 'Braucht Dampf, ist dann kaum zu halten', stats: SCHWER },
  { name: 'Konzertflügel', info: 'Gewichtig, mit viel Tempo', stats: SCHWER },
  { name: 'Werkzeugkasten', info: 'Präzise mit gutem Endtempo', stats: ZIELT },
  { name: 'Autoscooter', info: 'Rund in allem', stats: RUND },
];
// Füllt ein Feld mit CPU-Fahrern auf. taken: schon vergebene [Fahrer, Kart], die restlichen werden gelost
// Reifen: frei mit jedem Kart kombinierbar, jeder mit Stärke und Schwäche. stats wie beim Kart, gras = Tempoanteil neben der Strecke, lade = wie schnell der Drift lädt
export const REIFEN = [
  { name: 'Allwetter', info: 'Keine Stärke, keine Schwäche', stats: [0, 0, 0, 0], gras: .5, lade: 1 },
  { name: 'Slicks', info: 'Schneller, lenkt träger und mag kein Gras', stats: [1, 0, -1, 0], gras: .44, lade: 1 },
  { name: 'Stollen', info: 'Stark neben der Strecke, etwas langsamer', stats: [-1, 0, 0, 0], gras: .66, lade: 1 },
  { name: 'Leichtlauf', info: 'Zieht schneller los, lässt sich leichter schubsen', stats: [0, 1, 0, -1], gras: .5, lade: 1 },
  { name: 'Walzen', info: 'Mehr Halt und Gewicht, kommt träger los', stats: [0, -1, 1, 1], gras: .5, lade: 1 },
  { name: 'Weißwand', info: 'Drift lädt schneller, kommt träger los', stats: [0, -1, 0, 0], gras: .5, lade: 1.22 },
];
// Lacke sind reine Optik und ändern keinen Fahrwert
export const LACKE = ['Berufsfarbe', 'Galaxie', 'Chrom', 'Gold', 'Regenbogen', 'Lava'];
export const fahrwerte = (kart, reifen = 0) => KARTS[kart].stats.map((v, j) => v + REIFEN[reifen].stats[j]);
export function bots(n, taken = [], rnd = Math.random) {
  const rest = (list, i) => { const weg = new Set(taken.map(t => t[i])); return list.map((_, j) => j).filter(j => !weg.has(j)).map(j => [rnd(), j]).sort((p, q) => p[0] - q[0]).map(p => p[1]); }, D = rest(DRIVERS, 0), K = rest(KARTS, 1);
  return Array.from({ length: Math.min(n, D.length, K.length) }, (_, i) => ({ name: DRIVERS[D[i]].name, driver: D[i], kart: K[i], reifen: Math.floor(rnd() * REIFEN.length), cpu: true }));
}
export const ITEM = { WURST: 1, BREZEL: 2, SEIL: 3, FASS: 4, SCHIRM: 5, BLITZER: 6, RAKETE: 7, ZWERG: 8, SCHILD: 9, UHR: 10, KAFFEE: 11, ZETTEL: 12 };
export const ITEMS = [null,
  { name: 'Currywurst', info: 'Extra scharf: kurzer, kräftiger Schub' },
  { name: 'Wurfbrezel', info: 'Fliegt geradeaus und prallt ab. Mit Bremse nach hinten' },
  { name: 'Abschleppseil', info: 'Zieht dich zum Vordermann und bremst ihn' },
  { name: 'Ölfass', info: 'Bleibt hinter dir liegen' },
  { name: 'Regenschirm', info: 'Hält einen Treffer ab' },
  { name: 'Blitzer', info: 'Stoppt alle in deiner Nähe' },
  { name: 'Silvesterrakete', info: 'Reißt dich an allen vorbei nach vorn' },
  { name: 'Gartenzwerg', info: 'Rennt dem Vordermann hinterher' },
  { name: 'Umleitungsschild', info: 'Wer es rammt, lenkt kurz verkehrt herum. Mit Bremse hinter dich' },
  { name: 'Kuckucksuhr', info: 'Tickt auf deinem Kart. Remple jemanden an, bevor sie knallt' },
  { name: 'Kaffee to go', info: 'Drei kleine Schübe' },
  { name: 'Strafzettel', info: 'Bremst den Ersten' },
];
// Gewichte je Item, vorne im Feld (links) bis ganz hinten (rechts)
const ODDS = { 1: [2, 6, 9], 2: [4, 3, 1], 3: [0, 4, 4], 4: [5, 2, 0], 5: [7, 4, 2], 6: [0, .7, 1.5], 7: [0, 0, 4], 8: [0, 2, 2], 9: [2, 1.5, 0], 10: [0, .7, 1], 11: [4, 6, 4], 12: [0, .4, 1] };
// Gartenzwerg: Tempo und Laufzeit. Schild: Flugzeit. Uhr: Sekunden bis zum Knall. Strafzettel: erst Anflug, dann Wirkung, danach ist der Erste eine Weile sicher
export const DWARF = { v: 42, life: 9 }, SIGN = { fly: .8, life: 26, v: 40, time: 3 }, CLOCK_T = 9, TICKET = { all: 3.8, on: 2.4, safe: 16 };

export const GAS = 1, BRAKE = 2, DRIFT = 4, USE = 8, RESET = 16, HILFE = 32, TASTEN = 63;   // HILFE: Lenkassistent ist an
export const NEUTRAL = [0, 0];               // Eingabe: [Lenkung -100..100, Tasten]
// Drift: grund ist die Drehung ohne Lenken (sie folgt der Kurve und bleibt in diesen Grenzen), rein und raus kommen beim Lenken dazu, alles als Anteil von turn
export const DREH = { von: .3, bis: .95, platz: .62, rein: .4, raus: .36, quer: .3 };
// Lenkassistent: schaut zeit Sekunden voraus, hält rand Meter Abstand zum Gras und greift über weich Meter immer stärker ein
export const ASSI = { zeit: .6, rand: 1.6, weich: 1.8, max: 1.3 };
// Glatteis: Anteil der Rutschrichtung, der je Rechenschritt bleibt, und wie stark Lenken das Kart erst einmal nach außen trägt
export const GLATT = { halt: .95, zug: .55 };
export const DRIFT_T = [.85, 1.9, 3.1], DRIFT_B = [.65, 1.15, 1.8];
export const CRANE_T = 2.5, R_KART = 1.15;
// Ab welcher Wucht (Meter pro Sekunde senkrecht auf das Hindernis) ein Kart ins Schleudern gerät, und wie lange
export const UNFALL = { wand: 23, hindernis: 23, kart: 13, frontal: 7, zeit: .8 };

// Diese Felder beschreiben ein Kart vollständig und gehen so übers Netz.
export const FIELDS = ['clock', 'x', 'y', 'z', 'yaw', 'v', 'kx', 'kz', 'vy', 's', 'd', 'prog', 'air', 'dd', 'charge', 'slip', 'st', 'boost', 'spin', 'squash', 'inv', 'shield', 'item', 'itemN', 'roul', 'rocket', 'crane', 'craneS', 'craneD', 'dead', 'safe', 'trick', 'pull', 'slow', 'emp', 'held', 'stall', 'fin', 'vf', 'prev', 'inS', 'glide', 'lift', 'wirr', 'uhr', 'uhrS', 'zettel', 'zettelS', 'raus', 'herz', 'herzS', 'wd', 'flug', 'flugN', 'flugS', 'fx', 'fy', 'fz'];
// Klassen: Die ganze Rechnung läuft im Takt der Klasse. Sprünge, Kurven und Items passen dadurch in jeder Klasse. level wählt auch die Stärke der CPU-Fahrer
export const CLASSES = [{ name: '50cc', pace: .82, info: 'ruhig, die Gegner lassen dir Luft' }, { name: '100cc', pace: 1, info: 'das normale Tempo' }, { name: '150cc', pace: 1.2, info: 'sehr schnell, mit starken Gegnern' }];
export const LIFT_T = 1.1, LIFT_H = 4.2;   // Marienkäfer setzt das Kart ab: Dauer und Höhe, für alle gleich
const BASE_V = 29.5;
// K.-o.-Rennen: Die Kehrmaschine holt alle paar Sekunden den Letzten. start: Sekunden bis zum ersten Mal, dauer: von da an bis zum Letzten
export const KO = { start: 24, dauer: 140, min: 5, max: 11 };
export const koTakt = n => clamp(KO.dauer / Math.max(1, n - 1), KO.min, KO.max);
// Team-Rennen: Nord gegen Süd, die Punkte einer Mannschaft zählen zusammen
export const TEAMS = [{ name: 'Nord', color: 0x1f7fe0, css: '#1f7fe0' }, { name: 'Süd', color: 0xff8a1f, css: '#ff8a1f' }];
// Arena-Kampf: Gesammelt werden Lebkuchenherzen. dauer in Sekunden, start: so viele hat jeder am Anfang, neu: nach so vielen Sekunden liegt am selben
// Platz wieder eins, gold: Abstand der goldenen Herzen, wert: so viel zählen sie, liegt: so lange bleiben verlorene Herzen liegen
export const JAGD = { dauer: 150, start: 3, neu: 7, gold: 25, wert: 5, liegt: 14, lose: 72 };
export const REGELN = ['', 'ko', 'team', 'arena'];

export class Race {
  // karts: [{ name, driver, kart, cpu }], authority: Server oder Einzelspieler (entscheidet über Items und Treffer)
  // solo: Zeitrennen ohne Kisten, dafür mit drei Currywürsten ab dem Start
  constructor({ track = 0, laps = LAPS, karts, level = 1, seed = 1, authority = true, solo = false, regel = '' }) {
    this.T = buildTrack(track); this.regel = regel = this.T.arena ? 'arena' : regel === 'arena' ? '' : regel; if (regel === 'ko' || regel === 'arena') laps = 99;
    this.track = track; this.laps = laps; this.level = level; this.pace = CLASSES[level]?.pace ?? 1; this.authority = authority; this.solo = solo;
    this.tick = -COUNTDOWN; this.seed = seed >>> 0 || 1; this.shots = []; this.shotId = 1; this.over = false; this.firstFin = 0;
    this.boxT = this.T.boxes.map(() => 0); this.herzT = this.T.herzen.map(() => 0);
    this.n = karts.length; this.karts = karts.map((c, i) => this.makeKart(c, i));
    this.ranks();
  }
  rnd() { let t = this.seed = this.seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  makeKart(c, i) {
    const k = { id: i, name: c.name, driver: c.driver, kart: c.kart, reifen: REIFEN[c.reifen] ? c.reifen : 0, lack: LACKE[c.lack] ? c.lack : 0, cpu: !!c.cpu, team: c.team ?? 0 };
    for (const f of FIELDS) k[f] = 0;
    const back = 6 + Math.floor(i / 4) * 6.4 + (i % 4) * 1.3, d = this.solo ? 0 : [-7.2, -2.4, 2.4, 7.2][i % 4], p = place(this.T, -back, d);
    Object.assign(k, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, s: this.T.len - back, d, prog: -back, safe: this.T.len - back, vf: 1, clock: -COUNTDOWN }); if (this.T.arena) this.aufstellen(k, i); if (this.solo) { k.item = ITEM.WURST; k.itemN = 3; }
    const q = fahrwerte(k.kart, k.reifen).map(v => 1.5 * v);
    k.vmax = BASE_V * (1 + q[0] * .0055); k.acc = 17 * (1 + q[1] * .08); k.turn = 1.5 * (1 + q[2] * .035); k.mass = 1 + q[3] * .12;
    k.ai = { lane: ((i * 37) % 11 - 5) * 1.35, stuck: 0, wait: 0, back: 0 };
    this.keep(k); return k;
  }
  // Arena: rundherum am Rand, alle schauen zur Mitte. So hat jeder den gleichen Weg
  aufstellen(k, i) { const T = this.T, s = (i + .5) / this.n * T.len, p = place(T, s, -23); Object.assign(k, { x: p.x, y: p.y, z: p.z, s, d: -23, prog: 0, safe: s, yaw: Math.atan2(-p.x, -p.z), herz: JAGD.start }); }
  keep(k) { k.px = k.x; k.py = k.y; k.pz = k.z; k.pyaw = k.yaw; k.pslip = k.slip; }

  // Ein Schritt für ein einzelnes Kart. Muss für gleiche Eingaben überall das Gleiche ergeben.
  stepKart(k, input) {
    const T = this.T; this.keep(k); k.clock++;
    let st = clamp(input[0] / 100, -1, 1), b = input[1]; k.inS = input[0];
    const pressed = b & ~k.prev; k.prev = b;
    for (const f of ['boost', 'spin', 'squash', 'inv', 'shield', 'rocket', 'pull', 'slow', 'emp', 'stall', 'roul', 'wirr', 'uhrS', 'zettelS']) if (k[f] > 0) k[f] = Math.max(0, k[f] - DT);
    if (k.uhr > DT) k.uhr -= DT;                                          // den Knall selbst entscheidet world()
    if (k.zettel > 0) {
      const fly = k.zettel > TICKET.on; k.zettel = k.rocket > 0 ? 0 : Math.max(0, k.zettel - DT);
      if (fly && k.zettel <= TICKET.on && k.shield > 0) k.zettel = k.shield = 0;
    }

    // Countdown: Gas zum richtigen Zeitpunkt gibt einen Startschub
    if (k.clock <= 0) {
      if (b & GAS) k.held += DT; else k.held = 0;
      if (k.clock === 0) { if (k.held > .25 && k.held < 1.05) k.boost = 1.1; else if (k.held > 2.1) k.stall = .8; k.held = 0; }
      return;
    }
    if (k.raus) return;                                                    // von der Kehrmaschine geholt
    if (k.dead > 0) {
      k.dead -= DT;
      if (k.dead <= 0) this.respawn(k);
      return;
    }
    if (k.lift > 0) {
      k.lift = Math.max(0, k.lift - DT); const u = k.lift / LIFT_T;
      k.y = ground(this.T, k.s, 0) + surf(this.T, k.s, 0, k.clock * DT) + LIFT_H * u * u * (3 - 2 * u) + .05;
      return;
    }
    if (pressed & RESET && !k.crane && !k.flug && !k.rocket) { this.die(k, .5); return; }
    if (k.crane > 0) { this.stepCrane(k); return; }
    if (k.flug > 0) { this.stepFlug(k); return; }

    if (pressed & USE && k.item && !k.spin && !k.squash) this.use(k, b);
    if (k.rocket > 0) { if (!T.arena) { this.stepRocket(k); return; } k.boost = .3; k.spin = k.squash = 0; if (k.rocket < DT * 1.5) k.inv = 1; }   // auf dem Platz lenkst du die Rakete selbst

    const water = T.waters.length ? zone(T.waters, T, k.s) : null, afloat = !!water && !water.under;
    const here = sample(T, k.s), off = !k.air && !afloat && !T.arena && (Math.abs(k.d) > here.hw + .4 || Math.abs(k.d) > TIDE.safe && T.tides.some(w => within(T, w, k.s) && tideAt(w, k.clock * DT) > .5));
    const out = k.spin > 0;
    if (out) { st = 0; b &= ~(GAS | DRIFT); }
    if (k.wirr > 0) st = -st;
    k.st += clamp(st - k.st, -.1, .1);

    // Driften: Sprungtaste mit Lenkung einrasten lassen, halten lädt auf, loslassen gibt Schub
    if (pressed & DRIFT && !out && !k.squash) {
      if (k.air) { if (!k.trick && k.y - ground(T, k.s, k.d, here) - surf(T, k.s, k.d, k.clock * DT) > .5) k.trick = 1; }
      else { k.vy = 2.9; k.air = 1; k.y += .02; }
    }
    if (k.dd) {
      const lost = k.v < (off && !k.boost ? 17 : 11) || out || k.squash > 0;   // ein Rad im Gras beendet den Drift noch nicht
      if (!(b & DRIFT) || lost) {
        if (!lost) for (let i = 2; i >= 0; i--) if (k.charge >= DRIFT_T[i]) { k.boost = Math.max(k.boost, DRIFT_B[i]); break; }
        k.dd = 0; k.charge = 0; k.yaw -= k.slip * .2; k.slip *= .8;           // herausfahren, wohin das Kart schaut
      } else if (!k.air) k.charge += DT * REIFEN[k.reifen].lade * (1 + .45 * k.st * k.dd);
    } else if (b & DRIFT && !k.air && Math.abs(st) > .25 && k.v > 14 && !out && !k.squash && k.clock > 6) k.dd = Math.sign(st);   // die Richtung steht erst nach dem Hüpfer fest

    // Tempo
    let vmax = k.vmax * k.vf, a = k.acc;
    if (k.squash > 0) vmax *= .55;
    if (k.slow > 0) vmax *= .78;
    if (k.zettel > 0 && k.zettel <= TICKET.on) vmax *= .74;
    if (k.uhr > 0) vmax *= 1.07;                                          // die Angst vor dem Knall macht schnell
    if (k.pull > 0) { vmax *= 1.22; a *= 1.6; }
    if (k.boost > 0) { vmax *= 1.36; a = 62; } else if (off) vmax *= REIFEN[k.reifen].gras;
    if (!k.dd) vmax *= 1 - .07 * Math.abs(k.st);
    if (k.stall > 0) { k.v *= .97; }
    else if (b & GAS || k.boost > 0) { if (k.v < vmax) k.v = Math.min(vmax, k.v + a * DT * (1 - .75 * Math.max(0, k.v / vmax) ** 2)); }
    else if (!(b & BRAKE)) k.v -= Math.sign(k.v) * Math.min(Math.abs(k.v), 7 * DT);
    if (b & BRAKE && !(k.boost > 0)) k.v = k.v > .5 ? k.v - 34 * DT : Math.max(-9, k.v - 12 * DT);
    if (k.v > vmax) k.v = Math.max(vmax, k.v - (off ? 45 : 17) * DT);
    if (out) k.v *= .965;

    // Lenken
    const grip = clamp(Math.abs(k.v) / 9, 0, 1) * (k.v < 0 ? -1 : 1);
    let w = k.turn * (k.dd ? this.drift(k) : k.st * (off ? .85 : 1));
    k.lenkt = 0; if (b & HILFE && !T.arena && !out && k.v > 6) w = this.hilfe(k, w, here);
    // Bei hohem Tempo etwas ruhiger, und die Drehung folgt weich: kein Zucken beim Antippen und beim Einrasten des Drifts
    if (!k.dd) w *= 1 - .09 * clamp((k.v - 18) / 14, 0, 1);
    if (k.air) w *= .55;
    k.wd += (w - k.wd) * (out ? 1 : k.dd ? .5 : .3); w = k.wd;
    k.yaw -= w * grip * DT;
    // Wer sich dreht, kommt mit der Nase in Fahrtrichtung heraus und rutscht nicht von der Bahn. Wer verkehrt herum steht, bleibt so
    if (out && !T.arena) { const da = mod(Math.atan2(here.tx + here.tz * k.d * .03, here.tz - here.tx * k.d * .03) - k.yaw + Math.PI, 2 * Math.PI) - Math.PI; if (Math.abs(da) < 1.3) k.yaw += clamp(da, -1.8 * DT, 1.8 * DT); }
    k.slip += ((k.dd || (k.air && b & DRIFT && Math.abs(st) > .25 && !k.trick ? Math.sign(st) * .5 : 0)) * DREH.quer - k.slip) * .12;
    // Auf dem Wasser rutscht das Kart der Lenkung hinterher, bergab von der Welle wird es schneller. An Land ist glide sonst immer 0
    if (afloat && !k.air) { k.glide = k.glide * .945 + w * grip * DT * .8; k.v -= (surf(T, k.s + 1.5, k.d, k.clock * DT) - surf(T, k.s, k.d, k.clock * DT)) / 1.5 * 11 * DT; }
    // Auf Glatteis ebenso, nur kürzer
    else if (T.eis.length && !k.air && zone(T.eis, T, k.s)) k.glide = k.glide * GLATT.halt + w * grip * DT * GLATT.zug;
    else if (k.glide) k.glide = Math.abs(k.glide) < .002 ? 0 : k.glide * .8;

    // Bewegen
    const dir = k.yaw + k.glide;
    k.kx *= .92; k.kz *= .92;
    k.x += (Math.sin(dir) * k.v + k.kx) * DT; k.z += (Math.cos(dir) * k.v + k.kz) * DT;
    this.track1(k);
    this.contacts(k);
  }
  // Lenkassistent: Nur wenn das Kart gleich ins Gras fahren würde, lenkt er zurück, sanft und nie stärker, als man es selbst könnte.
  // Er macht nicht schneller. Reicht das Lenken nicht, nimmt er etwas Tempo weg
  hilfe(k, w, here) {
    const T = this.T, fx = Math.sin(k.yaw + k.glide), fz = Math.cos(k.yaw + k.glide), vor = fx * here.tx + fz * here.tz; if (vor < .25) return w;           // wer wendet, wird in Ruhe gelassen
    const t = ASSI.zeit; let kr = 0, quer = k.v * (fz * here.tx - fx * here.tz); if (!(k.shield > 0)) for (const q of T.winds) if (within(T, q, k.s)) quer += gust(q, k.clock * DT) * WIND.force * q.side; for (const u of [.1, .35, .6]) kr += sample(T, k.s + k.v * u * vor).k / 3;
    let rechts = Math.min(here.hw, sample(T, k.s + k.v * t).hw) - ASSI.rand, links = -rechts;
    if (T.tides.some(f => (within(T, f, k.s) || within(T, f, k.s + k.v * t)) && tideAt(f, k.clock * DT + t) > .4)) { rechts = Math.min(rechts, TIDE.safe - .7); links = -rechts; }
    // Vor der Lücke im Hafen auf die Seite mit dem Kran, außer es ist Schub für den Sprung da. Das Schubfeld davor bleibt erreichbar
    if (T.gap && !k.air && !(k.boost > 0) && ![ITEM.WURST, ITEM.KAFFEE, ITEM.RAKETE].includes(k.item) && mod(T.gap.s0 - k.s, T.len) < 43) rechts = T.gap.split - 1.2;
    const soll = k.v * kr, ziel = k.d + quer * t + .5 * k.v * (w - soll) * t * t, seite = ziel > rechts ? rechts : ziel < links ? links : null; if (seite === null) return w;
    const a = clamp(Math.max(Math.abs(ziel - seite), (k.d - seite) * Math.sign(seite - (rechts + links) / 2) * 2) / ASSI.weich, 0, 1), grenze = k.turn * ASSI.max, need = soll + 2 * (seite - k.d - quer * t) / (Math.max(12, k.v) * t * t), n = clamp(need, -grenze, grenze);
    k.lenkt = a; if (Math.abs(need) > grenze * 1.15 && k.v > 16) k.v -= 14 * a * DT; return w + (n - w) * a;
  }
  // Drehung im Drift als Anteil von turn, rechts positiv. Ohne Lenken folgt das Kart der Kurve, Lenken macht den Bogen enger oder weiter
  driftBasis(k) {
    const T = this.T; if (T.arena) return DREH.platz; let c = 0; for (const u of [.05, .25, .45]) c += sample(T, k.s + k.v * u).k / 3;
    return clamp(c * k.dd * k.v / k.turn, DREH.von, DREH.bis);
  }
  drift(k) { const x = k.st * k.dd; return k.dd * (this.driftBasis(k) + x * (x > 0 ? DREH.rein : DREH.raus)); }
  // Umkehrung für die CPU-Fahrer: welche Lenkung ergibt im Drift die Drehung w?
  driftLenkung(k, w) { const x = w / k.turn * k.dd - this.driftBasis(k); return k.dd * x / (x > 0 ? DREH.rein : DREH.raus); }
  // Stelle auf der Strecke nachführen, Wände, Höhe
  track1(k) {
    const T = this.T, old = k.s, q = project(T, k.x, k.z, k.s), p = q.p; let ds = q.s - old;
    if (ds > T.len / 2) ds -= T.len; if (ds < -T.len / 2) ds += T.len;
    k.prog += ds; k.s = q.s; k.d = q.d;
    const lim = p.hw + T.shoulder - R_KART;
    if (Math.abs(k.d) > lim) {
      const side = Math.sign(k.d), over = Math.abs(k.d) - lim, nx = -p.tz * side, nz = p.tx * side;     // zeigt nach außen
      k.x -= nx * over; k.z -= nz * over; k.d = side * lim;
      const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw), hit = (fx * nx + fz * nz) * Math.sign(k.v || 1);
      if (hit > 0) {
        if (hit * Math.abs(k.v) > UNFALL.wand) this.schleudern(k, UNFALL.zeit);
        k.v *= 1 - clamp(hit * .5, .008, .45);
        const along = Math.atan2(p.tx, p.tz) + (fx * p.tx + fz * p.tz < 0 ? Math.PI : 0); let da = mod(along - k.yaw + Math.PI, 2 * Math.PI) - Math.PI;
        k.yaw += da * .09;
        if (hit > .35) { k.kx = -nx * 7; k.kz = -nz * 7; if (hit > .6) { k.dd = 0; k.charge = 0; } }
      }
    }
    // Ein Hammer, der unten ist, ist eine Wand, siehe contacts()
    const g0 = ground(T, k.s, k.d, p), g = g0 === VOID ? g0 : g0 + surf(T, k.s, k.d, k.clock * DT);
    if (g === VOID && k.air === 0) { k.air = 1; }
    if (!k.air) {
      const vy = (g - k.y) / DT;
      if (g < k.y - .35) { k.air = 1; k.vy = clamp(k.vy, 0, 16); }        // Kante: Kart hebt ab
      else { k.vy = vy; k.y = g; }
    }
    if (k.air) {
      k.vy -= (T.waters.length && zone(T.waters, T, k.s)?.under ? 13 : 27) * DT; k.y += k.vy * DT;
      if (g !== VOID && k.y <= g) {
        if (k.y < g - 2.5) this.die(k, 1.1);                             // gegen die Schluchtwand
        else { k.y = g; k.air = 0; k.vy = 0; if (k.trick) { k.boost = Math.max(k.boost, .8); k.trick = 0; } }
      } else if (g === VOID && k.y < p.y - 16) this.die(k, 1.1);
    } else if (Math.abs(k.d) < p.hw && !(T.gap && mod(k.s - T.gap.s0 + 30, T.len) < T.gap.s1 - T.gap.s0 + 34)) k.safe = k.s;
  }
  contacts(k) {
    const T = this.T, t = k.clock * DT, near = (s, r) => { const q = mod(s - k.s + T.len / 2, T.len) - T.len / 2; return Math.abs(q) < r; };
    // Hafenkran
    if (T.gap && !k.air) {
      const q = mod(T.gap.s0 - k.s, T.len);
      if (q < T.gap.grab && k.d < T.gap.split) { k.crane = DT; k.craneS = k.s; k.craneD = k.d; k.dd = 0; k.charge = 0; k.spin = 0; return; }
    }
    if (!k.air) for (let i = 0; i < T.abk.length; i++) { const a = T.abk[i]; if (near(a.s0, 3.5) && Math.abs(k.d - a.d0) < 3.6 && k.v > 8 && (a.finale ? this.finale : k.boost > 0)) { k.flug = DT; k.flugN = i; k.flugS = k.s; k.fx = k.x; k.fy = k.y; k.fz = k.z; k.dd = 0; k.charge = 0; k.spin = 0; return; } }
    if (!k.air) for (const p of T.pads) if (near(p.s, p.len / 2) && Math.abs(k.d - p.d) < p.w) k.boost = Math.max(k.boost, 1);
    for (const o of T.stacks) if (near(o.s, 4) && k.y - o.y < 2) this.bump(k, o.x, o.z, o.r + R_KART, 9);
    if (!k.air) for (const o of T.oil) if (near(o.s, 4) && Math.hypot(k.x - o.x, k.z - o.z) < o.r + .3) this.hit(k, .9);
    for (const r of T.rollers) if (near(r.s, 4)) {
      const p = place(T, r.s, rollerD(r, t)); if (k.y - p.y < 2.4 && Math.hypot(k.x - p.x, k.z - p.z) < r.r + R_KART) { this.bump(k, p.x, p.z, r.r + R_KART, 9); this.hit(k, .9); }
    }
    // Laufbänder schieben mit oder gegen, Zahnräder nehmen dich in ihrer Drehung mit, Böen drücken zur Seite
    if (!k.air) for (const l of T.belts) if (within(T, l, k.s) && Math.abs(k.d - l.d) < l.w) { const p = sample(T, k.s); k.x += p.tx * l.v * DT; k.z += p.tz * l.v * DT; break; }
    if (!k.air) for (const g of T.gears) if (near(g.s, g.r + 2)) { const dx = k.x - g.x, dz = k.z - g.z; if (dx * dx + dz * dz < g.r * g.r) { k.x += dz * g.w * DT; k.z -= dx * g.w * DT; k.yaw += g.w * .7 * DT; } }
    if (!(k.shield > 0)) for (const w of T.winds) if (within(T, w, k.s)) { const p = sample(T, k.s), f = gust(w, t) * WIND.force * w.side * (k.air ? 1.3 : 1) * DT; k.x -= p.tz * f; k.z += p.tx * f; }
    for (const tr of T.trains) if (near(tr.s, TRAIN.half + R_KART)) {
      const f = trainD(tr, t); if (k.d > f + 1 || k.d < f - TRAIN.len - 1 || k.y - sample(T, tr.s).y > 3.4) continue;
      const q = mod(k.s - tr.s + T.len / 2, T.len) - T.len / 2, sg = Math.sign(q) || 1, push = TRAIN.half + R_KART - Math.abs(q), p = sample(T, k.s);
      this.hit(k, 1.1); k.x += p.tx * sg * push; k.z += p.tz * sg * push; k.kx = p.tx * sg * 11 - p.tz * 5; k.kz = p.tz * sg * 11 + p.tx * 5; if ((Math.sin(k.yaw) * p.tx + Math.cos(k.yaw) * p.tz) * k.v * sg < 0) k.v *= .1;
    }
    for (const pr of T.presses) if (near(pr.s, pr.half + 1.4) && pressHits(pr, k.d)) {
      const h = pressDown(pr, t); if (h < .55) continue;
      const q = mod(k.s - pr.s + T.len / 2, T.len) - T.len / 2, c = mod(t + pr.phase, PRESS.period), inside = Math.abs(q) < pr.half - .2;
      if (inside && c < PRESS.down + .12) { if (!k.squash && !k.inv) { if (k.shield > 0) { k.shield = 0; k.inv = 1.5; } else { k.squash = 2.6; k.inv = 3.6; k.v *= .15; k.boost = 0; k.dd = 0; k.charge = 0; } } }
      else if (!inside && !(k.squash > 0) && !(k.inv > 0)) {                // zu: der Stempel ist eine Wand
        const sg = Math.sign(q) || 1, push = pr.half + 1.4 - Math.abs(q), p = sample(T, k.s);
        k.x += p.tx * sg * push; k.z += p.tz * sg * push; const f = Math.sin(k.yaw) * p.tx + Math.cos(k.yaw) * p.tz;
        if (f * k.v * sg < 0) { k.v *= -.25; k.boost = 0; k.dd = 0; k.charge = 0; }
        const r = project(T, k.x, k.z, k.s); k.prog += mod(r.s - k.s + T.len / 2, T.len) - T.len / 2; k.s = r.s; k.d = r.d;
      }
    }
  }
  bump(k, x, z, r, power) {
    const dx = k.x - x, dz = k.z - z, l = Math.hypot(dx, dz); if (l >= r || l < 1e-6) return;
    const nx = dx / l, nz = dz / l, into = -(Math.sin(k.yaw) * nx + Math.cos(k.yaw) * nz) * Math.sign(k.v || 1);
    k.x += nx * (r - l); k.z += nz * (r - l); k.kx = nx * power; k.kz = nz * power;
    if (into > 0) { if (into * Math.abs(k.v) > UNFALL.hindernis) this.schleudern(k, UNFALL.zeit); k.v *= 1 - .6 * into; }
  }
  // Unfall ohne Gegner-Item: Das Kart dreht sich, verliert aber keine Herzen und behält einen Schirm
  schleudern(k, time) {
    if (k.spin > 0 || k.inv > 0 || k.shield > 0 || k.rocket > 0 || k.crane || k.flug || k.dead > 0) return;
    k.spin = time; k.inv = time + .6; k.dd = 0; k.charge = 0; k.boost = 0; k.v *= .55;
  }
  hit(k, time = 1.1) {
    if (k.inv > 0 || k.rocket > 0 || k.crane || k.flug || k.dead > 0) return false;
    if (k.shield > 0) { k.shield = 0; k.inv = 1.2; return false; }
    if (this.T.arena && this.authority) this.verliere(k); k.spin = time; k.inv = time + 1.4; k.dd = 0; k.charge = 0; k.boost = 0; k.v *= .6; k.pull = 0; return true;
  }
  // Arena: Wer getroffen wird, verliert ein Drittel seiner Herzen. Sie liegen dann für alle herum
  verliere(k, n = Math.min(k.herz, Math.max(1, Math.min(6, Math.round(k.herz / 3))))) {
    const T = this.T; if (!(n > 0) || this.over) return; k.herz -= n; k.herzS = this.tick;
    for (let i = 0; i < n; i++) { const a = this.rnd() * 6.283, r = 3.5 + this.rnd() * 4.5, q = project(T, k.x + Math.sin(a) * r, k.z + Math.cos(a) * r, k.s), p = place(T, q.s, clamp(q.d, 5 - q.p.hw, q.p.hw - 5)); this.shots.push({ id: this.shotId++, type: 4, own: k.id, x: p.x, z: p.z, s: q.s, vx: 0, vz: 0, life: JAGD.liegt, n: 1 }); }
    // Liegen zu viele herum, verschwinden die ältesten zuerst
    const lose = this.shots.filter(o => o.type === 4 && o.n === 1); for (let i = 0; i < lose.length - JAGD.lose; i++) lose[i].life = 0;
  }
  nimm(k, n) { k.herz += n; k.herzS = this.tick; }
  // Mit Schub rammen oder das Abschleppseil: ein Herz wechselt den Besitzer
  klau(k, o) { if (o.inv > 0 || o.rocket > 0 || o.dead > 0 || o.lift || this.over) return; o.inv = 1; if (o.shield > 0) o.shield = 0; else if (o.herz > 0) { o.herz--; o.herzS = this.tick; this.nimm(k, 1); } }
  // Zählt die Zeit, legt Herzen nach und verteilt sie an die Karts
  jagd() {
    const T = this.T, K = this.karts, t = this.tick * DT; if (this.tick <= 0) return;
    for (let i = 0; i < this.herzT.length; i++) { if (this.herzT[i] > 0) { this.herzT[i] = Math.max(0, this.herzT[i] - DT); continue; } const b = T.herzen[i]; for (const k of K) if (!k.air && !k.dead && !k.lift && !k.spin && Math.hypot(k.x - b.x, k.z - b.z) < 2) { this.nimm(k, 1); this.herzT[i] = JAGD.neu; break; } }
    for (const o of this.shots) if (o.type === 4 && o.life > 0 && (o.n > 1 || o.life < JAGD.liegt - .7)) for (const k of K) if (!k.dead && !k.lift && !k.spin && Math.hypot(k.x - o.x, k.z - o.z) < (o.n > 1 ? 2.6 : 2)) { this.nimm(k, o.n); o.life = 0; break; }
    if (this.tick % Math.round(JAGD.gold * HZ) === 0 && t < this.dauer - 8) { const s = this.rnd() * T.len, d = (this.rnd() * 2 - 1) * 16, p = place(T, s, d); this.shots.push({ id: this.shotId++, type: 4, own: -1, x: p.x, z: p.z, s, vx: 0, vz: 0, life: JAGD.gold - 3, n: JAGD.wert }); }
    if (t >= this.dauer) { this.over = true; for (const k of K) k.fin = k.clock; }
  }
  get dauer() { return JAGD.dauer * this.pace; }   // in jeder Klasse gleich lang
  get rest() { return clamp(this.dauer - this.tick * DT, 0, this.dauer); }
  // Umleitung: kein Dreher, aber links und rechts sind eine Weile vertauscht
  divert(k) {
    if (k.inv > 0 || k.rocket > 0 || k.crane || k.flug || k.dead > 0) return;
    if (k.shield > 0) { k.shield = 0; k.inv = 1.2; } else k.wirr = SIGN.time;
  }
  die(k, time) { k.dead = time; k.v = 0; k.boost = 0; k.dd = 0; k.charge = 0; k.spin = 0; k.trick = 0; k.rocket = 0; k.pull = 0; }
  respawn(k) {
    const T = this.T, p = place(T, k.safe, 0); let ds = k.safe - k.s; if (ds > T.len / 2) ds -= T.len; if (ds < -T.len / 2) ds += T.len;
    k.prog += ds; Object.assign(k, { dead: 0, s: k.safe, d: 0, x: p.x, z: p.z, y: p.y + LIFT_H, lift: LIFT_T, yaw: p.yaw, v: 0, vy: 0, kx: 0, kz: 0, air: 1, inv: 2 + LIFT_T, slip: 0, st: 0, glide: 0, wd: 0 });
  }
  setOnTrack(k, s, d, y) {
    const T = this.T, p = place(T, s, d); let ds = mod(s, T.len) - k.s; if (ds > T.len / 2) ds -= T.len; if (ds < -T.len / 2) ds += T.len;
    k.prog += ds; k.s = mod(s, T.len); k.d = d; k.x = p.x; k.z = p.z; k.y = y ?? p.y;
    k.yaw += (mod(p.yaw - k.yaw + Math.PI, 2 * Math.PI) - Math.PI) * .2; k.slip *= .85; k.st *= .85; k.kx = k.kz = k.glide = 0;
  }
  stepCrane(k) {
    const g = this.T.gap; k.crane += DT; const u = Math.min(1, k.crane / CRANE_T), e = u * u * (3 - 2 * u);
    const s = k.craneS + (g.s1 + 7 - mod(k.craneS - g.s0 + 50, this.T.len) + 50 - g.s0) * e;
    this.setOnTrack(k, s, k.craneD, sample(this.T, s).y + Math.sin(Math.PI * u) * 7.5);
    if (u >= 1) { k.crane = 0; k.v = 23; k.vy = 0; k.air = 0; k.inv = Math.max(k.inv, .8); }
  }
  // Flug über eine Abkürzung: ein Bogen von der Schanze zur anderen Fahrbahn, der Fortschritt zählt dabei mit
  stepFlug(k) {
    const T = this.T, a = T.abk[k.flugN], alt = Math.min(1, k.flug / a.dauer); k.flug += DT; const u = Math.min(1, k.flug / a.dauer);
    k.x = k.fx + (a.x1 - k.fx) * u; k.z = k.fz + (a.z1 - k.fz) * u; k.y = k.fy + (a.y1 - k.fy) * u + Math.sin(Math.PI * u) * a.hoch; k.yaw += (mod(Math.atan2(a.x1 - k.fx, a.z1 - k.fz) - k.yaw + Math.PI, 2 * Math.PI) - Math.PI) * .25;
    k.prog += mod(a.s1 - k.flugS, T.len) * (u - alt); k.slip *= .85; k.st *= .85; k.kx = k.kz = k.glide = 0; k.air = 1;
    if (u >= 1) { const p = place(T, a.s1, a.d1); k.flug = 0; k.air = 0; k.vy = 0; k.s = a.s1; k.d = a.d1; k.y = a.y1; k.yaw = p.yaw; k.v = 26; k.boost = Math.max(k.boost, .5); k.inv = Math.max(k.inv, .8); }
  }
  stepRocket(k) {
    k.v = Math.min(52, k.v + 60 * DT); k.boost = .3; k.dd = 0; k.charge = 0; k.spin = 0; k.squash = 0; k.air = 0; k.vy = 0; k.trick = 0;
    const ahead = sample(this.T, k.s + 6), base = sample(this.T, k.s).y, to = clamp(ahead.k * 60, -3, 3);
    this.setOnTrack(k, k.s + k.v * DT, k.d + (to - k.d) * .03, Math.max(base, k.y + (base + 1.2 - k.y) * .15));
    if (k.rocket < DT * 1.5) { if (inGap(this.T, k.s)) k.rocket = DT * 2; else { k.rocket = 0; k.inv = 1; k.air = 1; k.v = 38; } }
  }
  use(k, b) {
    const T = this.T, it = k.item, one = () => { if (--k.itemN <= 0) { k.item = 0; k.itemN = 0; } };
    if (it === ITEM.RAKETE && k.air && inGap(this.T, k.s)) return;
    one();
    if (it === ITEM.WURST) k.boost = Math.max(k.boost, 1.35);
    else if (it === ITEM.SCHIRM) k.shield = 9;
    else if (it === ITEM.RAKETE) k.rocket = 4.2;
    else if (it === ITEM.BLITZER) k.emp = .7;
    else if (it === ITEM.KAFFEE) k.boost = Math.max(k.boost, .62);
    else if (it === ITEM.UHR) { k.uhr = CLOCK_T; k.uhrS = .5; }
    if (!this.authority) return;
    const fx0 = Math.sin(k.yaw), fz0 = Math.cos(k.yaw), drop = { id: this.shotId, own: k.id, x: k.x - fx0 * 3.4, z: k.z - fz0 * 3.4, s: k.s, vx: 0, vz: 0, n: 0 };
    if (it === ITEM.ZWERG) { const o = this.ahead(k, T.arena ? 60 : 160); this.shots.push({ ...drop, type: 2, x: k.x + fx0 * 2.8, z: k.z + fz0 * 2.8, vx: fx0 * DWARF.v, vz: fz0 * DWARF.v, life: T.arena ? 5 : DWARF.life, n: o ? o.id : -1 }); this.shotId++; }
    if (it === ITEM.SCHILD) { this.shots.push(b & BRAKE ? { ...drop, type: 3, life: SIGN.life } : { ...drop, type: 3, x: k.x + fx0 * 2, z: k.z + fz0 * 2, life: SIGN.life + SIGN.fly, n: k.v + SIGN.v, ...(T.arena ? { vx: fx0 * (k.v + 24), vz: fz0 * (k.v + 24) } : {}) }); this.shotId++; }
    if (it === ITEM.ZETTEL) { const o = this.order.find(o => this.gegen(o, k) && !o.fin && !o.raus && !o.zettelS); if (o) { o.zettel = TICKET.all; o.zettelS = TICKET.safe; } }
    if (it === ITEM.BREZEL) { const back = b & BRAKE ? -1 : 1, fx = Math.sin(k.yaw) * back, fz = Math.cos(k.yaw) * back, v = back > 0 ? Math.max(50, k.v + 18) : 34; this.shots.push({ id: this.shotId++, type: 0, own: k.id, x: k.x + fx * 2.6, z: k.z + fz * 2.6, s: k.s, vx: fx * v, vz: fz * v, life: 4.5, n: 0 }); }
    // Abgelegte Fässer stauen sich nicht: auf 45 Metern höchstens zwei, in Kurven nur eins. Das älteste verschwindet
    if (it === ITEM.FASS && !this.T.arena) { const T = this.T, kurve = Math.abs(sample(T, k.s).k) > .014, da = this.shots.filter(o => o.type === 1 && o.life > 0 && Math.abs(mod(o.s - k.s + T.len / 2, T.len) - T.len / 2) < 45); while (da.length > (kurve ? 0 : 1)) da.shift().life = 0; }
    if (it === ITEM.FASS) this.shots.push({ id: this.shotId++, type: 1, own: k.id, x: k.x - Math.sin(k.yaw) * 3.4, z: k.z - Math.cos(k.yaw) * 3.4, s: k.s, vx: 0, vz: 0, life: this.T.arena ? 40 : 25, n: 0 });
    if (it === ITEM.BLITZER) for (const o of this.karts) if (this.gegen(o, k) && Math.hypot(o.x - k.x, o.z - k.z) < 24) this.hit(o);
    if (it === ITEM.SEIL) {
      const best = this.ahead(k, 90);
      k.pull = 2.6; if (best) { if (best.shield > 0) best.shield = 0; else if (!best.inv && !best.rocket) best.slow = 2.6; if (T.arena && best.herz > 0 && !best.inv) this.klau(k, best); }
    }
  }
  // Sind die beiden Gegner? In einer Mannschaft trifft man sich nicht
  gegen(a, b) { return a !== b && (this.regel !== 'team' || a.team !== b.team); }
  // Der nächste Gegner vor einem Kart, höchstens reach Meter entfernt
  ahead(k, reach) {
    let best = null;
    if (this.T.arena) { const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw); let g = reach; for (const o of this.karts) { const dx = o.x - k.x, dz = o.z - k.z, l = Math.hypot(dx, dz); if (l < g && this.gegen(o, k) && dx * fx + dz * fz > l * .82) { g = l; best = o; } } return best; }
    for (const o of this.karts) { const g = o.prog - k.prog; if (g > 0 && g < reach && !o.fin && !o.raus && this.gegen(o, k) && (!best || o.prog < best.prog)) best = o; } return best;
  }
  // Gartenzwerg: läuft die Strecke entlang und auf den letzten Metern direkt auf sein Ziel zu
  dwarf(o) {
    const T = this.T, t = this.karts[o.n]; if (T.arena) { if (t && !t.dead) { const dx = t.x - o.x, dz = t.z - o.z, l = Math.hypot(dx, dz) || 1; o.vx += (dx / l * DWARF.v - o.vx) * .07; o.vz += (dz / l * DWARF.v - o.vz) * .07; } return; }
    const q = t ? mod(t.s - o.s + T.len / 2, T.len) - T.len / 2 : 1e3; if (t && q < -9) { o.life = 0; return; }
    const p = place(T, o.s + 11, clamp(t ? t.d : 0, -6, 6)), tx = q < 24 && !(t.dead > 0) ? t.x : p.x, tz = q < 24 && !(t.dead > 0) ? t.z : p.z, l = Math.hypot(tx - o.x, tz - o.z) || 1;
    o.vx += ((tx - o.x) / l * DWARF.v - o.vx) * .16; o.vz += ((tz - o.z) / l * DWARF.v - o.vz) * .16;
  }
  boom(k) {
    k.uhr = 0; for (const o of this.karts) if (this.gegen(o, k) && Math.hypot(o.x - k.x, o.z - k.z) < 5 && Math.abs(o.y - k.y) < 3) this.hit(o, .8);
    this.hit(k, 1.4);
  }
  // Alles, was mehrere Karts betrifft: einmal pro Schritt
  world() {
    const T = this.T, K = this.karts; this.tick++;
    if (this.tick > 0) for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], b = K[j]; if (a.dead > 0 || b.dead > 0 || a.lift || b.lift || a.crane || b.crane || a.flug || b.flug || Math.abs(a.y - b.y) > 1.8) continue;
      let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz), R = 2 * R_KART; if (l >= R || l < 1e-6) continue; dx /= l; dz /= l;
      if (a.rocket > 0 !== b.rocket > 0) { const o = a.rocket > 0 ? b : a; if (this.authority && this.gegen(a, b)) this.hit(o); continue; }
      if (T.arena && this.authority && !a.boost !== !b.boost) { const [r, o] = a.boost ? [a, b] : [b, a], vor = r === a ? 1 : -1; if ((Math.sin(r.yaw) * dx + Math.cos(r.yaw) * dz) * vor > .5 && r.v > 18 && this.gegen(a, b)) this.klau(r, o); }
      if (this.authority && !a.uhr !== !b.uhr && this.gegen(a, b)) { const [u, o] = a.uhr ? [a, b] : [b, a]; if (!u.uhrS && !o.uhrS && !o.fin && !o.rocket) { o.uhr = Math.max(u.uhr, 1.5); u.uhr = 0; u.uhrS = o.uhrS = .9; } }
      const ma = b.mass / (a.mass + b.mass), mb = 1 - ma, p = R - l;
      const va = Math.sin(a.yaw) * a.v * dx + Math.cos(a.yaw) * a.v * dz, vb = Math.sin(b.yaw) * b.v * dx + Math.cos(b.yaw) * b.v * dz, rel = Math.max(0, va - vb) * .55 + 2.5;
      // Nur ein heftiger Aufprall bringt ins Schleudern: den Gerammten, frontal beide. Kleine Rempler nicht
      if (this.authority && va - vb > UNFALL.kart) { if (va > UNFALL.frontal && vb < -UNFALL.frontal) { this.schleudern(a, UNFALL.zeit); this.schleudern(b, UNFALL.zeit); } else this.schleudern(Math.abs(va) < Math.abs(vb) ? a : b, UNFALL.zeit); }
      a.x -= dx * p * ma; a.z -= dz * p * ma; b.x += dx * p * mb; b.z += dz * p * mb;
      a.kx -= dx * rel * ma; a.kz -= dz * rel * ma; b.kx += dx * rel * mb; b.kz += dz * rel * mb;
    }
    for (const o of this.shots) {
      o.life -= DT; if (o.type === 1 || o.type === 4) continue;
      if (o.type === 3) {                                                 // das Schild fliegt der Strecke nach und bleibt dann stehen
        if (o.life <= SIGN.life) continue; if (T.arena) { const q = project(T, o.x + o.vx * DT, o.z + o.vz * DT, o.s), p = place(T, q.s, clamp(q.d, -q.p.hw, q.p.hw)); o.x = p.x; o.z = p.z; o.s = q.s; continue; }
        const q = project(T, o.x, o.z, o.s), p = place(T, q.s + o.n * DT, clamp(q.d, 1.5 - q.p.hw, q.p.hw - 1.5)); o.x = p.x; o.z = p.z; o.s = mod(q.s + o.n * DT, T.len);
        if (o.life - DT <= SIGN.life && inGap(T, o.s)) o.life = 0; continue;
      }
      if (o.type === 2) this.dwarf(o);
      o.x += o.vx * DT; o.z += o.vz * DT; const q = project(T, o.x, o.z, o.s); o.s = q.s;
      const lim = q.p.hw + T.shoulder - .5;
      if (Math.abs(q.d) > lim) {
        const sg = Math.sign(q.d), nx = -q.p.tz * sg, nz = q.p.tx * sg, vn = o.vx * nx + o.vz * nz;
        if (vn > 0) { o.vx -= 2 * vn * nx; o.vz -= 2 * vn * nz; if (o.type === 0 && ++o.n > 5) o.life = 0; } o.x -= nx * (Math.abs(q.d) - lim); o.z -= nz * (Math.abs(q.d) - lim);
      }
      if (inGap(T, o.s)) o.life = 0;
    }
    if (this.authority) {
      for (const o of this.shots) if (o.type !== 4) for (const k of K) {
        if (o.life <= 0 || k.dead > 0 || k.lift || k.crane || k.flug || o.own === k.id && [4.1, (this.T.arena ? 40 : 25) - .6, 0, SIGN.life - .6][o.type] < o.life || o.type === 3 && o.life > SIGN.life || o.own !== k.id && this.karts[o.own] && !this.gegen(this.karts[o.own], k)) continue;
        if (Math.hypot(o.x - k.x, o.z - k.z) < 1.9 && Math.abs(k.y - sample(T, o.s).y) < 2.2) { if (o.type === 3) this.divert(k); else this.hit(k); o.life = 0; }
      }
      for (const o of this.shots) if (o.type === 2) for (const q of this.shots) if (q.type < 3 && q !== o && q.life > 0 && o.life > 0 && q.own !== o.own && Math.hypot(o.x - q.x, o.z - q.z) < 1.6) o.life = q.life = 0;   // Fass oder Brezel stoppen den Zwerg
      for (const k of K) if (k.uhr > 0) { if (k.fin) k.uhr = 0; else if (k.uhr <= DT) this.boom(k); }
      if (!this.solo) for (let i = 0; i < this.boxT.length; i++) {
        if (this.boxT[i] > 0) { this.boxT[i] = Math.max(0, this.boxT[i] - DT); continue; }
        const o = T.boxes[i];
        for (const k of K) if (!k.dead && !k.lift && Math.abs(k.x - o.x) < 1.9 && Math.abs(k.z - o.z) < 1.9 && Math.abs(k.y - o.y) < 3) {
          this.boxT[i] = 2.2; if (!k.item && !k.roul && !k.fin) { k.roul = 1.1; k.wants = 1; } break;
        }
      }
      for (const k of K) if (k.wants && !k.roul) { k.wants = 0; this.give(k); }
      for (const k of K) if (!k.fin && k.prog >= this.laps * T.len) { k.fin = k.clock - (k.prog - this.laps * T.len) / Math.max(5, k.v) * HZ; if (!this.firstFin) this.firstFin = this.tick; }
      if (this.regel === 'ko') this.fegen(); if (T.arena && !this.over) this.jagd();
      const humans = K.filter(k => !k.cpu), da = humans.filter(k => !k.raus), lead = Math.max(...(da.length ? da : K.filter(k => !k.raus)).map(k => k.prog));
      if (this.tick % 15 === 0) for (const k of K) if (k.cpu) k.vf = T.arena ? [.86, .93, .98][this.level] + (k.id % 4) * .006 : [.87, .935, .985][this.level] * (1 - clamp((k.prog - lead) / 90, -1, 1) * (this.level === 2 ? .035 : .06)) + (k.id % 4) * .006;
      if (!this.over && (humans.length ? humans : K).every(k => k.fin || k.gone || k.raus)) this.over = true;
      if (!this.over && this.firstFin && K.some(k => k.fin && !k.cpu) && this.tick - Math.max(this.firstFin, Math.min(...humans.filter(k => k.fin).map(k => k.fin))) > 45 * HZ) this.over = true;
    }
    this.shots = this.shots.filter(o => o.life > 0);
    this.ranks();
  }
  // K.-o.: Wann kommt die Kehrmaschine das nächste Mal, und wen holt sie?
  get koNoch() { return this.karts.reduce((n, k) => n + !k.raus, 0); }
  get koZeit() { const n = this.karts.length; return (KO.start + (n - this.koNoch) * koTakt(n)) - this.tick * DT; }
  get letzter() { return this.order.findLast(k => !k.raus); }
  fegen() {
    if (this.koNoch > 1 && this.koZeit <= 0) { const k = this.letzter; Object.assign(k, { raus: this.tick, dead: 1e9, v: 0, kx: 0, kz: 0, boost: 0, spin: 0, squash: 0, rocket: 0, crane: 0, lift: 0, item: 0, itemN: 0, roul: 0, wants: 0, uhr: 0, zettel: 0, shield: 0, pull: 0, slow: 0, dd: 0, charge: 0 }); this.ranks(); }
    if (this.koNoch === 1) { const k = this.order[0]; if (!k.fin) { k.fin = k.clock; this.firstFin ||= this.tick; } }
  }
  // Team-Rennen: Punkte beider Mannschaften nach dem Stand gerade
  teamPunkte() { const p = [0, 0]; this.order.forEach((k, i) => p[k.team] += POINTS[i] ?? 0); return p; }
  give(k) {
    const u = this.karts.length > 1 ? (k.rank - 1) / (this.karts.length - 1) : .5; let sum = 0; const w = [];
    // Manche Items gibt es nur begrenzt oft gleichzeitig, damit es vorne nicht dauernd kracht
    const held = it => this.karts.reduce((n, o) => n + (o.item === it), 0), lead = this.order.find(o => !o.fin && !o.raus), full = it => it === ITEM.ZETTEL ? held(it) > 0 || lead?.zettelS > 6 : it === ITEM.UHR ? held(it) + this.karts.reduce((n, o) => n + (o.uhr > 0), 0) > 1 : it === ITEM.ZWERG && held(it) + this.shots.reduce((n, o) => n + (o.type === 2), 0) > 2;
    for (let i = 1; i < ITEMS.length; i++) { const o = ODDS[i], v = full(i) ? 0 : u < .5 ? o[0] + (o[1] - o[0]) * u * 2 : o[1] + (o[2] - o[1]) * (u - .5) * 2; w.push(v); sum += v; }
    let r = this.rnd() * sum, i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++;
    k.item = i + 1; k.itemN = k.item === ITEM.KAFFEE || k.item === ITEM.WURST && u > .6 ? 3 : 1;
  }
  ranks() {
    if (this.T.arena) this.order = [...this.karts].sort((a, b) => b.herz - a.herz || a.herzS - b.herzS || a.id - b.id); else this.order = [...this.karts].sort((a, b) => b.raus - a.raus && (!a.raus ? -1 : !b.raus ? 1 : b.raus - a.raus) || (a.fin || 1e9) - (b.fin || 1e9) || b.prog - a.prog || a.id - b.id);
    this.order.forEach((k, i) => k.rank = i + 1);
  }
  // Einzelspieler und Tests: alle Karts einen Schritt weiter. inputs[id] nur für Menschen.
  step(inputs) { this.finale = !this.T.arena && this.laps > 1 && this.karts.some(k => k.prog >= (this.laps - 1) * this.T.len); for (const k of this.karts) this.stepKart(k, k.cpu || k.fin || k.gone ? this.think(k) : inputs[k.id] || NEUTRAL); this.world(); }

  // Wer beim Abpfiff noch fährt, bekommt eine hochgerechnete Zeit nach seinem bisherigen Schnitt
  results() {
    return this.order.map((k, i) => ({ id: k.id, name: k.name, driver: k.driver, kart: k.kart, reifen: k.reifen, lack: k.lack, cpu: k.cpu, team: k.team, raus: k.raus ? k.raus / HZ / this.pace : 0, herz: k.herz, time: this.T.arena ? null : k.fin ? k.fin / HZ / this.pace : k.gone || k.prog < this.T.len * .5 ? null : (k.clock * this.laps * this.T.len / k.prog) / HZ / this.pace, points: POINTS[i] ?? 0 }));
  }

  // CPU-Fahrer: gibt dieselbe Art Eingabe zurück wie ein Mensch
  think(k) {
    const T = this.T, A = k.ai, t = k.clock * DT; let b = GAS; if (T.arena && k.clock > 0 && !k.dead && !k.lift) return this.jage(k);
    if (k.clock <= 0) return [0, k.clock > -(30 + (k.id * 13) % 50) ? GAS : 0];
    if (k.dead > 0 || k.lift || k.crane || k.flug) return [0, GAS];
    // Hängt ein CPU-Kart drei Sekunden an einer Wand fest, holt es der Marienkäfer
    if ((A.fest = k.v < 7 && !k.spin ? (A.fest || 0) + 1 : 0) > 3 * HZ) { A.fest = 0; return [0, RESET]; }
    const v = Math.max(6, k.v), look = 7 + v * .42, p = sample(T, k.s + look), far = sample(T, k.s + look + 14);
    const rel = s => mod(s - k.s + T.len / 2, T.len) - T.len / 2, lim = p.hw - 1.2;
    let lane = clamp(A.lane + clamp((p.k + far.k) * 55, -4, 4), -lim, lim);
    if (T.gap) { const q = rel(T.gap.s0); if (q > -5 && q < 70) lane = k.item === ITEM.WURST && q > 25 ? lane : -4; }
    if (!k.item && !k.roul) for (let i = 0; i < T.boxes.length; i++) { const o = T.boxes[i], q = rel(o.s); if (q > 6 && q < 40 && !this.boxT[i] && Math.abs(o.d - A.lane) < 2) lane = o.d; }
    const avoid = (s, d, r, reach) => { const q = rel(s); if (q > -1 && q < reach && Math.abs(lane - d) < r) lane = d + (lane >= d ? 1 : -1) * r; if (Math.abs(lane) > p.hw + 1) lane = d - Math.sign(lane) * r; };
    for (const o of T.stacks) avoid(o.s, o.d, 4.2, 38);
    for (const o of T.oil) avoid(o.s, o.d, 3.8, 34);
    for (const o of this.shots) if (o.type === 1 || o.type === 3 && o.life < SIGN.life) { const q = project(T, o.x, o.z, o.s); avoid(q.s, q.d, 3.2, 26); }
    // Mit der Kuckucksuhr an Bord wird der Nächste gerammt, alle anderen halten Abstand
    if (k.uhr) { let o = null, g = 22; for (const q of this.karts) { const d = q.fin || q.raus || !this.gegen(q, k) ? 99 : Math.abs(rel(q.s) - 4); if (d < g) { g = d; o = q; } } if (o) lane = clamp(o.d, -lim, lim); }
    else for (const o of this.karts) if (o.uhr && o !== k) avoid(o.s, o.d, 3.4, 12);
    for (const r of T.rollers) { const q = rel(r.s); if (q > 0 && q < 40) avoid(r.s, rollerD(r, t + q / v), 4.6, 40); }
    let slow = false;
    if (this.level > 0 || k.fin) for (const a of T.abk) { const q = rel(a.s0); if (q > 0 && q < 34 && Math.abs(k.d - a.d0) < 2 + q * .25 && (a.finale ? this.finale : k.boost > q / v)) lane = a.d0; }
    for (const l of T.belts) { const q = rel(l.s); if (l.v > 0 && q < 26 && q > -l.len + 4) lane = l.d; }
    for (const g of T.gears) if (this.level > 0) avoid(g.s, g.d, g.r + 1.2, 34);
    if (T.tides.some(w => { const q = rel(w.s); return q < 30 && q > -w.len && tideAt(w, t + .8) > .1; })) lane = clamp(lane, -1.8, 1.8);
    for (const tr of T.trains) { const q = rel(tr.s); if (q < 3 || q > 44) continue; const a = (q - 3) / v, e = (q + 5) / v, busy = u => { const f = trainD(tr, t + u); return f > -p.hw - 5 && f - TRAIN.len < p.hw + 5; }; if (busy(a) || busy(e) || busy((a + e) / 2)) { if (q < 30) slow = true; } }
    for (const pr of T.presses) {
      const q = rel(pr.s); if (q < -pr.half || q > 42) continue;
      const shut = u => { const c = mod(t + u + pr.phase, PRESS.period); return c > PRESS.slam - .25 && c < PRESS.up + .5; };
      const a = Math.max(0, q - pr.half - 2) / v, e = (q + pr.half + 2) / v; if (!shut(a) && !shut(e) && !shut((a + e) / 2)) continue;
      if (pr.side) lane = -pr.side * (p.hw * .55); else if (q > pr.half && q < 24) slow = true;
    }
    const tx = p.x - p.tz * lane, tz = p.z + p.tx * lane, want = Math.atan2(tx - k.x, tz - k.z), diff = -(mod(want - k.yaw + Math.PI, 2 * Math.PI) - Math.PI);   // rechts positiv
    let st;
    if (k.dd) st = this.driftLenkung(k, diff * 3.2); else st = diff * 2.9;
    if (k.wirr > 0 && k.wirr < SIGN.time - .7) st = -st;                   // kurz verwirrt, dann begriffen
    let bend = 0; for (let i = 1; i <= 5; i++) bend += sample(T, k.s + 4 + i * 6).k / 5;
    if (this.level > 0 || k.fin) {
      if (k.dd) { if (bend * k.dd > .009 && !slow) b |= DRIFT; } else if (k.air && k.prev & DRIFT && !k.trick) b |= DRIFT;   // im Hüpfer festhalten
      else if (!k.air && Math.abs(bend) > .023 && k.v > 19 && Math.sign(diff) === Math.sign(bend) && !slow) { b |= DRIFT; if (Math.abs(st) < .4) st = Math.sign(bend) * .4; }
    }
    if (Math.abs(diff) > .75 && k.v > 16) b = b & ~GAS | BRAKE;
    if (slow && k.v > 7) b = b & ~GAS | BRAKE;
    // Feststecken: erst zurücksetzen, dann zurück auf die Strecke
    if (k.v < 3 && !slow && !k.spin && !k.squash) A.stuck += DT; else A.stuck = Math.max(0, A.stuck - DT);
    if (A.stuck > 2.2) { A.stuck = 0; return [0, RESET]; }
    // Items
    if (k.item && !k.fin) {
      if ((A.wait -= DT) < -8) A.wait = 1 + (k.id * 7 + (k.clock >> 5)) % 4;
      if (A.wait <= 0 && !(k.prev & USE)) {
        const ahead = this.karts.some(o => this.gegen(o, k) && !o.dead && o.prog - k.prog > 4 && o.prog - k.prog < 35 && Math.abs(o.d - k.d) < 3), behind = this.karts.some(o => this.gegen(o, k) && !o.dead && k.prog - o.prog > 3 && k.prog - o.prog < 25);
        const near = this.karts.some(o => this.gegen(o, k) && !o.dead && Math.hypot(o.x - k.x, o.z - k.z) < 16), straight = Math.abs(bend) < .008;
        const go = [0, straight, ahead && straight || behind && A.wait < -5, k.rank > 1, behind || A.wait < -5, behind || A.wait < -4, near, 1, !!this.ahead(k, 120), behind || this.karts.some(o => o.prog - k.prog > 8 && o.prog - k.prog < 45), near, straight && !k.boost, 1][k.item];
        if (go) { b |= USE; A.wait = 1.5 + (k.id % 3); if (k.item === ITEM.BREZEL && !ahead || k.item === ITEM.SCHILD && behind) b |= BRAKE; if (k.item === ITEM.KAFFEE && k.itemN > 1) A.wait = .9; }
      }
    }
    return [Math.round(clamp(st, -1, 1) * 100), b];
  }

  // CPU-Fahrer in der Arena: sucht sich das lohnendste Herz, eine Kiste oder ein Opfer und fährt um die Mitte herum dorthin
  jage(k) {
    const T = this.T, A = k.ai, fx = Math.sin(k.yaw), fz = Math.cos(k.yaw), v = Math.max(4, k.v), item = k.fin ? 0 : k.item; let b = GAS;
    if (A.back > 0) { A.back -= DT; return [A.dreh ?? 60, BRAKE]; }
    if (!A.ziel || (A.denk -= DT) < 0) {
      const waffe = [ITEM.WURST, ITEM.BREZEL, ITEM.SEIL, ITEM.ZWERG, ITEM.KAFFEE, ITEM.BLITZER, ITEM.RAKETE].includes(item) || k.uhr > 0; let best = null, top = 0; A.denk = [.9, .55, .35][this.level] + (k.id % 5) * .04;
      const pruefe = (x, z, wert, o) => { const dx = x - k.x, dz = z - k.z, l = Math.hypot(dx, dz), c = (dx * fx + dz * fz) / (l || 1), n = wert / (9 + l + (1 - c) * 13) * (.85 + this.hash(k.id * 31 + Math.round(x * 7 + z * 13)) * .3); if (n > top) { top = n; best = { x, z, o }; } };
      if (!k.uhr) { for (let i = 0; i < T.herzen.length; i++) if (!this.herzT[i]) pruefe(T.herzen[i].x, T.herzen[i].z, 1); for (const o of this.shots) if (o.type === 4 && o.life > 1) pruefe(o.x, o.z, o.n > 1 ? 4 : 1.1); }
      if (!k.item && !k.roul && !k.uhr) for (let i = 0; i < T.boxes.length; i++) if (!this.boxT[i]) pruefe(T.boxes[i].x, T.boxes[i].z, 1.5);
      if (waffe) for (const o of this.karts) if (this.gegen(o, k) && !o.dead && !o.inv && (o.herz > 0 || k.uhr)) pruefe(o.x, o.z, k.uhr ? 4 : 1 + Math.min(o.herz, 12) * .12, o);
      A.ziel = best ?? { x: -k.z, z: k.x };
    }
    const Z = A.ziel; let zx = Z.o ? Z.o.x + Math.sin(Z.o.yaw) * Z.o.v * .3 : Z.x, zz = Z.o ? Z.o.z + Math.cos(Z.o.yaw) * Z.o.v * .3 : Z.z, l = Math.hypot(zx - k.x, zz - k.z); if (l < 2.4) A.denk = 0;
    // Liegt die Mitte im Weg, geht es außen herum
    const dx = zx - k.x, dz = zz - k.z, u = clamp(-(k.x * dx + k.z * dz) / (l * l || 1), 0, 1), nx = k.x + dx * u, nz = k.z + dz * u, r = Math.hypot(nx, nz), frei = T.innen + 5; let um = false;
    if (r < frei && u > .02 && u < 1) { const s = r > .5 ? 1 / r : 0; zx = s ? nx * s * (frei + 6) : -k.z * .7; zz = s ? nz * s * (frei + 6) : k.x * .7; l = Math.hypot(zx - k.x, zz - k.z); um = true; }
    let diff = -(mod(Math.atan2(zx - k.x, zz - k.z) - k.yaw + Math.PI, 2 * Math.PI) - Math.PI);                                                  // rechts positiv
    // Vor der Bande rechtzeitig einlenken, am Rand entlang und etwas nach innen
    const weit = 4 + v * .62, vx = k.x + fx * weit, vz = k.z + fz * weit, rand = T.aussen - 1.5, vr = Math.hypot(vx, vz); let eng = false;
    if (vr > rand && !(k.spin > 0)) { const m = vz * fx - vx * fz > 0 ? 1 : -1, w = Math.atan2(vz * m - vx * .35, -vx * m - vz * .35); diff = -(mod(w - k.yaw + Math.PI, 2 * Math.PI) - Math.PI); eng = Math.abs(diff) > .75; }
    const meide = (x, z, R, weit) => { const ax = x - k.x, az = z - k.z, f = ax * fx + az * fz, q = az * fx - ax * fz; if (f > 0 && f < weit && Math.abs(q) < R) diff += (q > 0 ? -1 : 1) * (1 - f / weit) * 1.5; };   // q: rechts positiv
    for (const o of T.stacks) meide(o.x, o.z, 3.4, 9 + v * .45); for (const o of T.oil) meide(o.x, o.z, 3.2, 9 + v * .45);
    for (const o of this.shots) if (o.type === 1 || o.type === 3) meide(o.x, o.z, 2.8, 8 + v * .4); for (const o of this.karts) if (o.uhr && o !== k) meide(o.x, o.z, 3.5, 16);
    let st = diff * 2.9; if (k.dd) st = this.driftLenkung(k, diff * 3.2); if (k.wirr > 0 && k.wirr < SIGN.time - .7) st = -st;
    // Liegt das Ziel innerhalb des Wendekreises: vom Gas. Bei weiten Bögen lohnt sich ein Drift
    const kreis = 2 * v / k.turn * Math.abs(Math.sin(clamp(diff, -1.57, 1.57)));
    if (Math.abs(diff) > .5 && l < kreis && k.v > 11) b = k.v > 17 ? BRAKE : 0;
    if (eng && k.v > 15) b = BRAKE;
    if (this.level > 0) { if (k.dd) { if (diff * k.dd > .06) b |= DRIFT; } else if (k.air && k.prev & DRIFT && !k.trick) b |= DRIFT; else if (!k.air && Math.abs(diff) > .55 && l > kreis * .8 && k.v > 19 && b & GAS) { b |= DRIFT; if (Math.abs(st) < .4) st = Math.sign(diff) * .4; } }
    if (k.v < 3 && !k.spin && !k.squash) A.stuck += DT; else A.stuck = Math.max(0, A.stuck - DT * .5);
    if (A.stuck > .7) { A.stuck = 0; A.back = .7 + (k.id % 3) * .15; A.dreh = diff > 0 ? -90 : 90; A.denk = 0; }
    if (item) {
      if ((A.wait -= DT) < -8) A.wait = .6 + (k.id * 7 + (k.clock >> 5)) % 3;
      if (A.wait <= 0 && !(k.prev & USE)) {
        const sicht = (weit, eng, back = 1) => this.karts.some(o => { if (!this.gegen(o, k) || o.dead || o.inv) return false; const ax = o.x - k.x, az = o.z - k.z, d = Math.hypot(ax, az), t = back > 0 ? d / 60 : 0, bx = ax + Math.sin(o.yaw) * o.v * t, bz = az + Math.cos(o.yaw) * o.v * t, e = Math.hypot(bx, bz); return d > 3 && d < weit && (bx * fx + bz * fz) * back > e * eng; });
        const vorn = sicht(38, .995), hinten = sicht(20, .9, -1), nah = this.karts.some(o => this.gegen(o, k) && !o.dead && !o.inv && Math.hypot(o.x - k.x, o.z - k.z) < 15), ramme = sicht(24, .97);
        const go = [0, ramme || A.wait < -5, vorn || A.wait < -6, sicht(50, .82), hinten || A.wait < -4, k.herz > 3 || A.wait < -3, nah, 1, sicht(50, .85), sicht(40, .97) || hinten, nah, ramme || A.wait < -4, k.rank > 1][item];
        if (go) { b |= USE; A.wait = 1 + (k.id % 3) * .5; if (item === ITEM.BREZEL && !vorn && hinten || item === ITEM.SCHILD && hinten) b |= BRAKE; if (item === ITEM.KAFFEE && k.itemN > 1) A.wait = .8; }
      }
    }
    return [Math.round(clamp(st, -1, 1) * 100), b];
  }
  hash(n) { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }

  // Zustand fürs Netz
  pack() { return { tick: this.tick, k: this.karts.map(k => FIELDS.map(f => Math.round(k[f] * 1e4) / 1e4)), b: this.boxT.map(v => Math.ceil(v * 10) / 10), ...(this.T.arena ? { z: this.herzT.map(v => Math.ceil(v * 10) / 10) } : {}), o: this.shots.map(o => [o.id, o.type, o.own, o.x, o.z, o.s, o.vx, o.vz, o.life, o.n].map(v => Math.round(v * 100) / 100)) }; }
  unpack(m) {
    this.tick = m.tick; m.k.forEach((a, i) => { const k = this.karts[i]; if (k) FIELDS.forEach((f, j) => k[f] = a[j]); });
    this.boxT = m.b; if (m.z) this.herzT = m.z; this.shots = m.o.map(([id, type, own, x, z, s, vx, vz, life, n]) => ({ id, type, own, x, z, s, vx, vz, life, n })); this.ranks();
  }
}
