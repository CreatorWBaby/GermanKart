// Strecken: geschlossene Kurven aus Stützpunkten, dazu alles, was auf der Strecke steht.
// Koordinaten: x/z ist der Boden, y die Höhe. s = Meter entlang der Strecke, d = Meter quer dazu (rechts positiv).
export const DS = 1.5;                       // Abstand der Abtastpunkte in Metern
export const PRESS = { period: 4.6, warn: 1.9, slam: 2.5, down: 2.68, up: 3.7 };

// Stützpunkte: [x, z, Höhe, halbe Fahrbahnbreite]. Positionen auf der Strecke ("at") zählen in Stützpunkten.
// Eine neue Strecke braucht nur einen Eintrag hier, einen Platz in CUPS und eine Kulisse in world.js.
// Arena: ein runder Platz. Auch er ist eine Strecke, nur sehr breit und im Kreis. In der Mitte (0, 0) steht ein Hindernis
const PLATZ_R = 55, PLATZ_W = 30, KREIS = Array.from({ length: 12 }, (_, i) => [Math.sin(i * Math.PI / 6) * PLATZ_R, -Math.cos(i * Math.PI / 6) * PLATZ_R, 0, PLATZ_W]);
const g = (l, y, b) => ({ l, y, b }), k = (w, r, y, b) => ({ l: Math.abs(w) * Math.PI / 180 * r, w: w * Math.PI / 180, y, b }), f = (l, y, b) => ({ l, y, b, frei: true });
export const TRACKS = [
  {
    id: 'hamburg', name: 'Hamburg', ort: 'Containerhafen', info: 'Fahrt auf den Dächern der Container', tip: 'Hinauf auf die Container! Links trägt dich der Kran aufs Schiff, rechts springst du. Unten am Gleis: Blinkt das Licht, brems ab!', shoulder: 3.5, runden: 3, fassung: 2,
    weg: [g(150, 0, 11), k(-90, 45, 0, 10), g(115, 9, 9), k(90, 26, 9, 8.5), g(95, 9), k(90, 26, 10), g(60, 12, 8.5), k(-90, 26, 12), g(150, 13, 9), k(-90, 40, 13.5, 9), g(150, 13.5, 9), k(-90, 40, 12.5, 9), g(140, 0, 10), k(-50, 70, 0, 10), k(100, 60, 0, 10), k(-50, 70, 0, 10), f(174.7, 0, 10.5), k(-90, 50, 0, 10), f(209.1, 0, 10), k(-90, 45, 0, 11)],
    gap: { at: 8.75, len: 30, ramp: { len: 10, h: 3.4 } },
    bruecken: [{ at: 2.35, to: 12.8, look: 'container' }],
    belag: [{ at: 2.35, to: 3, art: 'stahl' }, { at: 3, to: 12.05, art: 'dach' }, { at: 12.05, to: 12.8, art: 'stahl' }, { at: 16.1, to: 18.9, art: 'beton' }],
    raender: [{ at: 2.3, to: 12.85, art: 'stahl' }],
    ramps: [{ at: 4.25, len: 9, h: 2 }, { at: 6.45, len: 8, h: 1.8 }, { at: 10.4, len: 9, h: 2.2 }],
    trains: [{ at: 16.45, phase: 0 }],
    pads: [{ at: .45, d: 3 }, { at: 2.45, d: -3 }, { at: 4.75, d: 3 }, { at: 8.52, d: 5 }, { at: 10.75, d: -3 }, { at: 12.6, d: 0 }, { at: 14.6, d: 4 }, { at: 18.3, d: -4 }],
    boxes: [.75, 1.6, 3.5, 5.5, 7.6, 9.4, 10.6, 12.2, 14.2, 16.1, 17.4, 18.75],
    stacks: [{ at: 2.2, d: 4 }, { at: 8.25, d: -4 }, { at: 13.6, d: -4 }, { at: 18.55, d: 4 }],
    oil: [{ at: 1.3, d: 3 }, { at: 11.5, d: 3 }, { at: 15.4, d: -4 }],
    rollers: [{ at: 12.35, period: 5, phase: 0, finale: 1 }, { at: 12.7, period: 4.6, phase: 1.7, finale: 1 }, { at: 17.5, period: 5, phase: 3, finale: 1 }],
    abk: [{ at: 16.86, d: -5.6, to: 18.18, d2: -4 }],
  },
  {
    id: 'berlin', name: 'Berlin', ort: 'Spree und Tor', info: 'Breite Alleen, Kreisel und Oberbaumbrücke', tip: 'Am Kreisel mit der Siegessäule hast du die Wahl: links liegen die Schubfelder, rechts die Boxen. Auf den breiten Alleen lohnt sich Windschatten!', shoulder: 4, runden: 3, fassung: 2,
    weg: [g(150, 0, 9.5), g(90, 0, 11), g(55, 0, 23), g(55, 0, 11), g(80, 0, 11), k(90, 40, 0, 10.5), g(110, 2, 10), k(90, 40, 4.5, 10), g(60, 7, 9.5), g(130, 7.5, 9.5), g(70, 2, 10), k(-60, 60, .5, 10), g(70, 0, 10), k(60, 60, 0, 10), f(30.7, 0, 10.5), k(90, 45, .5, 10), f(221.3, 0, 10), k(90, 45, 0, 10)],
    inseln: [{ at: 3, d: 0, r: 15 }],
    belag: [{ at: 0, to: .99, art: 'pflaster' }, { at: 11, to: 14.5, art: 'pflaster' }, { at: 17.4, to: 17.99, art: 'pflaster' }],
    ramps: [{ at: 4.35, len: 9, h: 2.4 }, { at: 10.3, len: 9, h: 2 }, { at: 16.72, len: 9, h: 2.2 }],
    pads: [{ at: .8, d: 0 }, { at: 2.95, d: -17.5 }, { at: 6.4, d: 4 }, { at: 9.5, d: -3 }, { at: 12.5, d: 3 }, { at: 16.2, d: -4 }],
    boxes: [.6, 1.7, 4.1, 5.5, 7.3, 9.15, 10.9, 12.8, 14.6, 16.45],
    stacks: [{ at: 1.3, d: 5 }, { at: 6.75, d: -4 }, { at: 11.5, d: 4 }, { at: 15.5, d: 3 }],
    oil: [{ at: 5.8, d: -4 }, { at: 8.6, d: 3.5 }, { at: 13.6, d: -4 }],
    rollers: [{ at: 9.35, period: 5, phase: 0, finale: 1 }, { at: 9.8, period: 4.6, phase: 2, finale: 1 }],
  },
  {
    id: 'bayern', name: 'Bayern', ort: 'Schloss Neuschwanstein', info: 'Drei Kehren, Festsaal und Schluchtbrücke', tip: 'Drei weite Kehren führen über Schotter hinauf zum Schloss: Drifte früh und lange! Auf dem Parkett im Festsaal rutscht es ein wenig, danach geht es über die Schlucht.', shoulder: 4, runden: 3, fassung: 2,
    weg: [g(170, 0, 10), k(-90, 50, 2, 10), g(50, 5, 10), k(-90, 30, 7.5, 10), g(100, 13, 9.5), k(180, 25, 16, 11), g(105, 21.5, 9.5), k(-180, 25, 24.5, 11), g(105, 30, 9.5), k(180, 25, 33, 11), g(34, 34, 10), g(36, 34, 12), g(70, 34, 12), g(120, 34, 9), k(90, 48, 32, 10), k(-40, 90, 29, 10.5), k(80, 90, 23, 10.5), k(-40, 90, 18, 10.5), g(40, 14, 10.5), f(41.6, 8.5, 10), k(90, 70, 2, 10.5), f(328.1, 0, 10.5), k(90, 75, 0, 10), k(90, 75, 0, 10)],
    bruecken: [{ at: 13.04, to: 13.96, look: 'stein' }],
    tunnels: [{ at: 12.02, to: 12.98, style: 'schloss', h: 11 }],
    belag: [{ at: 2.02, to: 10.98, art: 'schotter' }, { at: 11, to: 11.98, art: 'platten' }, { at: 12, to: 13, art: 'parkett' }, { at: 13.02, to: 13.98, art: 'platten' }, { at: 14.4, to: 18.5, art: 'laub' }],
    ramps: [{ at: 4.45, len: 9, h: 2 }, { at: 8.45, len: 9, h: 2 }, { at: 18.25, len: 11, h: 3 }, { at: 21.3, len: 9, h: 2.2 }],
    pads: [{ at: .5, d: 4 }, { at: 2.6, d: -3 }, { at: 6.7, d: 3 }, { at: 10.5, d: 0 }, { at: 13.12, d: 0 }, { at: 16.5, d: -4 }, { at: 18.12, d: 0 }, { at: 21.6, d: 4 }, { at: 23.2, d: -3 }],
    boxes: [.8, 2.4, 4.75, 6.4, 8.75, 11.4, 13.6, 15.5, 17.5, 20.3, 21.2, 21.8, 23.5],
    stacks: [{ at: 4.2, d: -4 }, { at: 6.55, d: -4 }, { at: 8.2, d: 4 }, { at: 11.6, d: 6 }, { at: 11.6, d: -6 }, { at: 20.6, d: 4 }, { at: 22.5, d: -4 }],
    rollers: [{ at: 14.5, period: 5, phase: 0 }, { at: 16.2, period: 4.6, phase: 2 }, { at: 17.8, period: 4.8, phase: 1, finale: 1 }],
    oil: [{ at: 1.5, d: 3 }, { at: 13.8, d: -3.5 }, { at: 21.45, d: 3 }],
    abk: [{ at: 4.75, d: 5.8, to: 6.3, d2: 5 }, { at: 15.2, d: 6, to: 17.6, d2: 5, finale: 1 }],
  },
  {
    id: 'nrw', name: 'Nordrhein-Westfalen', ort: 'Zeche Zollverein', info: 'Kohlenband, Werkhalle und Stollen', tip: 'Über das Kohlenband geht es hoch in die Werkhalle, dann tief hinab in den Stollen. Die Hämmer schlagen im Takt: Achte auf die Lichter!', shoulder: 3.5, runden: 4, fassung: 3,
    weg: [g(152, 0, 10), k(90, 28, 0, 9.5), g(95, 11, 8.5), k(90, 26, 12.5, 9), g(120, 12.5, 10), k(90, 26, 12, 9), g(38, 6, 9), g(72, -11.5, 13), g(56, -12, 16), k(90, 44, -12, 16), g(80, -12, 9.5), k(-90, 36, -11.5, 9), g(30, -10.5, 9), k(-90, 26, -8, 9), f(139.6, 0, 9), k(-90, 30, 0, 9.5), f(121, 0, 9.5), k(-90, 28, 0, 10)],
    tunnels: [{ at: 4.05, to: 4.95, style: 'werkhalle', h: 9.5 }, { at: 7.55, to: 14.35, style: 'stollen', h: 7.8 }],
    // Die Abzweigung: links die lange Bandstraße mit Schub und Kisten, rechts das kurze Hammerwerk
    grate: [{ at: 8.42, to: 10.5, d: 3.5, w: 2.4, links: 'BANDSTRASSE', rechts: 'HAMMERWERK' }],
    bruecken: [{ at: 1.98, to: 7.0, look: 'stahl' }],
    belag: [{ at: 2, to: 3, art: 'stahl' }, { at: 3, to: 7.05, art: 'stahl' }, { at: 7.1, to: 14.6, art: 'kohle' }, { at: 14.62, to: 17.99, art: 'beton' }],
    ramps: [{ at: 6.72, len: 9, h: 2.2 }, { at: 16.4, len: 9, h: 2.2 }],
    pads: [{ at: .5, d: 4 }, { at: 2.1, d: 0 }, { at: 6.45, d: 0 }, { at: 9.12, d: -7.5 }, { at: 9.62, d: -7.5 }, { at: 10.36, d: -6 }, { at: 14.1, d: 0 }, { at: 16.15, d: 3 }],
    boxes: [.75, 2.6, 4.5, 6.2, { at: 9.86, d: [-15, -11.5, -8, -4.5, 9.5, 13] }, 10.86, 12.5, 14.7, 16.8],
    presses: [{ at: 4.2, side: -1, phase: 0 }, { at: 4.42, side: 1, phase: 2.3 }, { at: 4.64, side: 0, phase: 1.2 }, { at: 9.14, side: 1, phase: 1.7, hub: 4.2 }, { at: 9.56, side: 1, phase: 0.4, hub: 4.2 }, { at: 15.35, side: -1, phase: 3 }],
    belts: [{ at: .3, len: 26, d: -6, v: 9 }, { at: .3, len: 26, d: 6, v: -6 }, { at: 2.3, len: 60, d: 4, v: 9 }, { at: 8.55, len: 24, d: -9, v: 9 }],
    stacks: [{ at: 5.5, d: 4 }, { at: 9.38, d: -11 }, { at: 15.5, d: 4 }],
    oil: [{ at: 3.5, d: -3 }, { at: 10.2, d: 9.5 }, { at: 13.5, d: 3 }, { at: 17.3, d: -3 }],
  },
  {
    id: 'sachsen', name: 'Sachsen', ort: 'Dresden und Bastei', soon: true, info: 'Dresden und Bastei', tip: 'Die Schmalspurbahn hat Vorfahrt. Blinkt das Licht, kommt gleich der Zug!', shoulder: 4,
    pts: [[0, 0, 0, 9], [80, 0, 0, 9], [150, -14, 1, 8.5], [196, -62, 5, 8.5], [178, -122, 10, 8.5], [118, -148, 14, 8], [50, -142, 16, 8], [-20, -150, 16, 8], [-84, -178, 13, 8.5], [-146, -150, 9, 8.5], [-162, -90, 5, 8.5], [-150, -34, 1, 8.5], [-106, -3, 0, 8.5], [-55, 0, 0, 9]],
    ramps: [{ at: 7.75, len: 9, h: 2.4 }],
    pads: [{ at: .5, d: 3.5 }, { at: 5.6, d: 0 }, { at: 10.7, d: -3.5 }],
    boxes: [1.2, 4.6, 7.2, 11.3],
    trains: [{ at: 2.05, phase: 0 }, { at: 9.5, phase: 4.5 }],
    stacks: [{ at: 3.6, d: -4 }, { at: 12.4, d: 4.5 }],
    oil: [{ at: 8.6, d: 3 }],
  },
  {
    id: 'frankfurt', name: 'Hessen', ort: 'Frankfurter Skyline', info: 'Römerberg, Main und Bankentürme', tip: 'Kurz, breit und schnell: fünf Runden auf einer Acht. Oben schiebt das grüne Band, das rote bremst. In der letzten Runde drehen sie um!', shoulder: 4.5, runden: 5,
    weg: [g(80, 0, 12), k(95, 70, 2, 11.5), g(50, 5), k(110, 60, 10, 11), k(65, 95, 15, 11.5), f(174.5, 15, 12), k(-80, 75, 15, 11.5), g(60, 12), k(-120, 55, 5, 11), g(40, 2), k(-70, 90, 0, 11.5), f(78.7, 0, 12)],
    bruecken: [{ at: 2.3, to: 7.75, look: 'stein' }],
    belag: [{ at: 11.12, to: 12.72, art: 'pflaster' }, { at: 2.95, to: 3.92, art: 'holz' }, { at: 5.03, to: 5.97, art: 'glas' }],
    raender: [{ at: 5.0, to: 5.98, art: 'glas' }, { at: 11.12, to: 12.72, art: 'mauer' }],
    tunnels: [{ at: 5.06, to: 5.94, style: 'skywalk', h: 9 }],
    ramps: [{ at: 7.45, len: 9, h: 2.4 }],
    pads: [{ at: .55, d: 4 }, { at: 2.4, d: -4 }, { at: 4.5, d: 3 }, { at: 7.2, d: 0 }, { at: 9.5, d: -4 }],
    boxes: [.8, 2.6, 4.2, 5.5, 6.6, 8.9, 10.6],
    belts: [{ at: 5.1, len: 60, d: -7, v: 8, wann: -1 }, { at: 5.1, len: 60, d: 7, v: -7, wann: -1 }, { at: 5.55, len: 60, d: 7, v: 8, wann: -1 }, { at: 5.55, len: 60, d: -7, v: -7, wann: -1 }, { at: 5.1, len: 60, d: -7, v: -8, wann: 1 }, { at: 5.1, len: 60, d: 7, v: 10, wann: 1 }, { at: 5.55, len: 60, d: 7, v: -8, wann: 1 }, { at: 5.55, len: 60, d: -7, v: 10, wann: 1 }],
    stacks: [{ at: 1.5, d: -5 }, { at: 6.3, d: 5 }, { at: 10.3, d: 4 }],
    oil: [{ at: 1.9, d: 4 }, { at: 9.2, d: 3 }],
    abk: [{ at: 7.6, d: -8, to: 10.3, d2: 3 }],
  },
  {
    id: 'saalburg', name: 'Hessen', ort: 'Saalburg und Limes', info: 'Rallye durch den Taunus zum Römerkastell', tip: 'Enge Rallye auf Erde, fast nur Kurven. Rote Kreise zeigen, wo gleich ein Fels einschlägt. In der letzten Runde feuern alle Katapulte!', shoulder: 3, runden: 3,
    weg: [g(55, 0, 7.5), k(-115, 85, 2, 7), k(110, 22, 5, 6.4), k(-165, 30, 9, 6.4), k(75, 85, 14, 7), k(-155, 26, 18, 6.4), k(120, 30, 21, 6.4), k(-95, 85, 26, 7), k(105, 85, 31, 7), k(-150, 30, 34, 6.4), f(116.1, 34, 7.5), k(-120, 30, 30, 6.4), k(105, 60, 25, 7), k(105, 60, 20, 7), k(-90, 85, 14, 7), k(-85, 45, 10, 7), k(-80, 26, 7, 6.4), k(100, 20, 5, 6.4), k(-105, 36, 2, 7), k(80, 38, 0, 7), f(159.7, 0, 8)],
    belag: [{ at: 20.02, to: 21.4, art: 'pflaster' }, { at: 2.1, to: 3.5, art: 'schotter' }, { at: 9.2, to: 11.6, art: 'schotter' }, { at: 14.1, to: 14.9, art: 'fels' }, { at: 12.1, to: 13.9, art: 'laub' }],
    raender: [{ at: 4, to: 5, art: 'palisade' }, { at: 7, to: 8.95, art: 'palisade' }, { at: 10, to: 11.7, art: 'steine' }, { at: 14, to: 15, art: 'steine' }, { at: 20.02, to: 21.4, art: 'mauer' }],
    wellen: [{ at: 1.1, to: 2, h: .35, l: 17 }, { at: 4.1, to: 5, h: .45, l: 19 }, { at: 7.1, to: 8.9, h: .45, l: 21 }, { at: 12.1, to: 13.9, h: .5, l: 20 }],
    tunnels: [{ at: 14.25, to: 14.75, style: 'fels', h: 8.5 }],
    ramps: [{ at: 7.55, len: 8, h: 1.8 }, { at: 10.75, len: 9, h: 2.4 }],
    pads: [{ at: .5, d: 0 }, { at: 4.2, d: 3 }, { at: 8.3, d: -3 }, { at: 10.55, d: 0 }, { at: 14.85, d: 0 }, { at: 19.7, d: 0 }],
    boxes: [.8, 3.4, 5.5, 7.3, 9.4, 11.5, 13.4, 14.5, 16.4, 18.5, 20.55],
    stacks: [{ at: 4.6, d: -3.6 }, { at: 12.4, d: 3.6 }],
    oil: [{ at: 6.4, d: 3 }, { at: 17.4, d: -3 }],
    felsen: [{ at: 1.6, d: -3, phase: 0 }, { at: 4.8, d: 3, phase: 2.3 }, { at: 8.6, d: -2.5, phase: 1 }, { at: 20.3, d: 4, phase: 1 }, { at: 20.7, d: -4, phase: 3.2 }, { at: 7.8, d: 0, phase: 1.5, finale: 1 }, { at: 13.6, d: 0, phase: .5, finale: 1 }, { at: 20.2, d: -4, phase: 2.2, finale: 1 }, { at: 20.8, d: 4, phase: 0, finale: 1 }, { at: .4, d: 0, phase: 1.8, finale: 1 }],
  },
  {
    id: 'wilhelmshoehe', name: 'Hessen', ort: 'Bergpark Wilhelmshöhe', info: 'Schloss, Löwenburg und Herkules', tip: 'Zwei lange Runden: in Kehren hinauf zum Herkules, dann 600 Meter die Kaskaden hinunter. In der letzten Runde stürzt das Wasser mit!', shoulder: 4, runden: 2,
    weg: [g(110, 0, 9.5), k(90, 32, 3, 8.5), g(95, 8), k(-180, 24, 12, 8), g(125, 18), k(180, 28, 22), g(125, 28), k(-180, 23, 33), g(115, 39), k(180, 26, 44), g(70, 48), k(-90, 42, 52), g(120, 58), k(-90, 46, 64), f(161.1, 72), k(-90, 62, 78), g(50, 80, 10), g(620, 6, 10.5), k(-90, 50, -2.5), g(50, -2.5, 11), k(-90, 45, 0), f(182.9, 0)],
    waters: [{ at: 18.45, to: 20.5 }],
    belag: [{ at: 21.4, to: 22.6, art: 'platten' }, { at: 17.02, to: 18.2, art: 'stufen' }, { at: 6.1, to: 6.9, art: 'pflaster' }, { at: 12.05, to: 12.95, art: 'platten' }],
    raender: [{ at: 6.05, to: 6.95, art: 'mauer' }, { at: 7.5, to: 11, art: 'steine' }, { at: 16.98, to: 18.3, art: 'mauer' }, { at: 18.3, to: 20.7, art: 'steine' }],
    wellen: [{ at: 4.1, to: 4.9, h: .4, l: 24 }, { at: 8.1, to: 8.9, h: .5, l: 22 }, { at: 14.1, to: 14.9, h: .55, l: 26 }],
    tunnels: [{ at: 6.35, to: 6.65, style: 'burg', h: 9 }],
    ramps: [{ at: 17.2, len: 9, h: 1.8 }, { at: 17.45, len: 9, h: 1.8 }, { at: 17.7, len: 9, h: 2 }],
    pads: [{ at: .5, d: 3 }, { at: 2.5, d: -3 }, { at: 6.2, d: 0 }, { at: 8.5, d: 3 }, { at: 12.5, d: -3 }, { at: 14.5, d: 3 }, { at: 17.03, d: 0 }, { at: 19.5, d: -5 }, { at: 21.3, d: 3 }],
    boxes: [.7, 2.7, 4.5, 6.5, 8.3, 10.5, 12.3, 14.7, 16.5, 17.33, 17.58, 17.85, 19.3, 21.6],
    stacks: [{ at: 2.3, d: 4 }, { at: 10.6, d: -4 }, { at: 14.3, d: 4 }],
    oil: [{ at: 4.7, d: 3 }, { at: 8.7, d: -3 }],
    geysire: [{ at: 4.3, d: -3.5, phase: 0 }, { at: 4.4, d: 3.5, phase: 2 }, { at: 12.7, d: 0, phase: 1 }, { at: 17.62, d: -5, phase: .5 }, { at: 17.63, d: 5, phase: 2.5 }, { at: 21.5, d: -4, phase: 0, finale: 1 }, { at: 21.55, d: 4, phase: 2, finale: 1 }, { at: .3, d: 0, phase: 1, finale: 1 }],
    belts: [{ at: 17.05, len: 576, d: 0, w: 13, v: 7, wann: 1 }],
    abk: [{ at: 14.88, d: -5.6, to: 16.6, d2: -3 }],
  },
  {
    id: 'heidelberg', name: 'Baden-Württemberg', ort: 'Heidelberger Schloss', info: 'Enge Gassen, Alte Brücke und Schlossruine', tip: 'Die Gassen der Altstadt sind sehr eng, fahr sie sauber. Vor der Schlosskehre wirft dich die Schanze links direkt in den Hof!', shoulder: 2.6, runden: 3, fassung: 2,
    weg: [g(110, 0, 8.5), k(90, 20, 1, 8), g(160, 3, 8), k(-90, 30, 0, 8.5), g(50, 0, 9), k(-90, 30, -2.5, 9.5), g(150, -2.5, 10), g(20, 0, 8), g(20, 0, 7), k(-90, 16, 0, 6.8), g(40, 1, 6.5), k(90, 16, 2, 6.8), g(16, 3, 6.5), k(-90, 16, 4, 6.8), g(50, 6, 6.5), k(90, 16, 8, 6.8), g(30, 11, 7), k(90, 22, 15, 8), g(60, 20, 8.5), k(-180, 22, 26, 8.5), g(190, 28, 10), k(-90, 30, 24, 8.5), f(126.8, 3, 9), k(-90, 30, 0, 9), f(22.2, 0, 8.5)],
    waters: [{ at: 5.9, to: 6.95 }],
    tunnels: [{ at: 20.6, to: 20.86, style: 'fass', h: 9 }],
    bruecken: [{ at: 2.05, to: 2.95, look: 'stein', joch: 17 }],
    belag: [{ at: 2, to: 3, art: 'platten' }, { at: 20.02, to: 20.59, art: 'platten' }, { at: 20.6, to: 20.86, art: 'holz' }, { at: 22.15, to: 22.95, art: 'stufen' }],
    ramps: [{ at: 4.4, len: 9, h: 2.2 }, { at: 22.6, len: 9, h: 2.4 }],
    pads: [{ at: .5, d: 3 }, { at: 2.7, d: -3 }, { at: 4.25, d: 0 }, { at: 6.5, d: -5 }, { at: 14.4, d: 0 }, { at: 18.2, d: 3 }, { at: 20.52, d: 0 }, { at: 22.5, d: 0 }],
    boxes: [.7, 2.5, 4.8, 6.3, 8.5, 10.6, 14.7, 16.6, 18.65, 20.35, 20.95, 22.3],
    stacks: [{ at: 2.35, d: 3.5 }, { at: 10.3, d: -3.5 }, { at: 14.2, d: 3.5 }, { at: 20.2, d: 5 }],
    oil: [{ at: 2.85, d: 3 }, { at: 16.4, d: -3 }, { at: 21.5, d: 3 }],
    rollers: [{ at: 22.12, period: 5, phase: 0 }, { at: 20.25, period: 4.6, phase: 1.5, finale: 1 }, { at: 22.4, period: 5.2, phase: 3, finale: 1 }],
    abk: [{ at: 18.45, d: -5.2, to: 20.14, d2: 3 }],
  },
  {
    id: 'schwarzwald', name: 'Baden-Württemberg', ort: 'Schwarzwald und Titisee', info: 'Quer durch den See und mitten durch eine Kuckucksuhr', tip: 'Vom Holzsteg geht es quer durch den Titisee. In der Riesenuhr drehen dich die Zahnräder mit, und die Pendel schwingen quer über den Weg!', shoulder: 4, runden: 3, fassung: 2,
    weg: [g(120, 0, 9.5), k(90, 45, 0, 9.5), g(40, -2.5, 10), k(90, 60, -2.5, 11), g(150, -2.5, 11), k(-90, 60, -2.5, 10.5), g(40, 0, 9.5), k(90, 40, 5, 9), g(120, 14, 9), k(90, 34, 18, 8.5), g(60, 22, 8.5), k(-90, 28, 26, 8.5), k(180, 28, 30, 9), g(170, 30, 10), k(-90, 34, 27, 8.5), g(60, 22, 8.5), k(-90, 34, 18, 8.5), g(60, 12, 8.5), k(180, 30, 6, 9), f(97, 3, 9), k(90, 34, 0, 9), f(13, 0, 9), k(-90, 34, 0, 9.5), f(52, 0, 9.5)],
    waters: [{ at: 2.6, to: 6.55 }],
    tunnels: [{ at: 13.12, to: 13.88, style: 'uhrwerk', h: 14 }],
    belag: [{ at: 0, to: 2.4, art: 'holz' }, { at: 6.7, to: 10, art: 'erde' }, { at: 10, to: 12.9, art: 'schotter' }, { at: 13.12, to: 13.88, art: 'parkett' }, { at: 14.1, to: 19, art: 'laub' }, { at: 21, to: 23.99, art: 'holz' }],
    ramps: [{ at: 2.3, len: 9, h: 2.2 }, { at: 8.7, len: 9, h: 2.2 }, { at: 17.4, len: 9, h: 2.4 }],
    pads: [{ at: .5, d: -3 }, { at: 2.1, d: 0 }, { at: 4.5, d: 5 }, { at: 8.4, d: 0 }, { at: 10.25, d: 3 }, { at: 15.3, d: -3 }, { at: 17.2, d: 0 }, { at: 19.5, d: 3 }],
    boxes: [.7, 3.3, 4.7, 6.8, 8.2, 10.6, 12.5, 13.06, 13.93, 15.6, 17.75, 19.7],
    stacks: [{ at: 1.5, d: 4 }, { at: 8.5, d: -4 }, { at: 12.7, d: 4 }, { at: 19.3, d: -4 }],
    oil: [{ at: 7.5, d: 3 }, { at: 15.8, d: -3 }, { at: 18.5, d: 3 }],
    gears: [{ at: 13.2, d: -3.6, r: 4.8, w: 1.2 }, { at: 13.35, d: 3.6, r: 4.8, w: -1.3 }, { at: 13.5, d: -3.2, r: 5, w: 1.3 }, { at: 13.66, d: 3.6, r: 4.8, w: -1.2 }, { at: 13.81, d: -3.4, r: 4.8, w: 1.3 }],
    rollers: [{ at: 13.28, period: 4.6, phase: 0, look: 'pendel' }, { at: 13.58, period: 4.2, phase: 1.4, look: 'pendel' }, { at: 13.74, period: 4.4, phase: 2.6, look: 'pendel', finale: 1 }, { at: .82, period: 4.6, phase: 2, look: 'pendel', finale: 1 }, { at: 15.45, period: 4.8, phase: 3, look: 'pendel', finale: 1 }],
    abk: [{ at: 10.45, d: -5.6, to: 13.03, d2: -4 }],
  },
  {
    id: 'stuttgart', name: 'Baden-Württemberg', ort: 'Stuttgarter Fernsehturm', info: 'In drei Umdrehungen am Fernsehturm hinauf', tip: 'Drei volle Umdrehungen geht es am Fernsehturm nach oben, danach in Kurven durch die Weinberge hinab. In der letzten Runde öffnet sich oben der Absprung ins Tal!', shoulder: 3.5, runden: 4, fassung: 2,
    weg: [g(100, 0, 10), k(-360, 28, 11, 8.5), k(-360, 28, 22, 8.5), k(-360, 28, 33, 8.5), g(80, 34, 9), k(-90, 34, 31, 9), g(50, 27, 9), k(-90, 34, 22, 9), g(40, 18, 9), k(40, 50, 15, 9), k(-80, 50, 10, 9), k(40, 50, 6, 9), f(49, 3, 9.5), k(-90, 36, 0, 9), f(48.1, 0, 9.5), k(-90, 34, 0, 10), g(40, 0, 10)],
    bruecken: [{ at: 1.3, to: 4.9, look: 'stein', joch: 14 }],
    belag: [{ at: 0, to: 1, art: 'platten' }, { at: 1, to: 5, art: 'beton' }, { at: 5.1, to: 12, art: 'erde' }, { at: 14, to: 16.99, art: 'platten' }],
    trains: [{ at: 8.5, phase: 1, look: 'zahnrad' }],
    ramps: [{ at: 6.5, len: 9, h: 2.4 }, { at: 12.4, len: 9, h: 2.2 }],
    pads: [{ at: .5, d: 3 }, { at: 1.5, d: 0 }, { at: 2.5, d: -3 }, { at: 3.5, d: 3 }, { at: 6.25, d: 0 }, { at: 10.3, d: -3 }, { at: 14.4, d: 0 }],
    boxes: [.7, 1.7, 2.75, 3.75, 5.5, 7.6, 9.6, 11.5, 14.7, 16.5],
    stacks: [{ at: 2.2, d: -4 }, { at: 3.2, d: 4 }, { at: 9.5, d: 4 }, { at: 13.5, d: -4 }],
    oil: [{ at: 1.85, d: 3 }, { at: 6.8, d: 3 }, { at: 10.8, d: -3 }],
    rollers: [{ at: 7.95, period: 5, phase: 0 }],
    abk: [{ at: 4.3, d: -5.6, to: 7.4, d2: -3, finale: 1 }],
  },
  {
    id: 'sylt', name: 'Schleswig-Holstein', ort: 'Sylt und Wattenmeer', info: 'Über das Rote Kliff und durchs Watt', tip: 'Im Watt liegen Schubfelder auf den Sandbänken. Vom Roten Kliff springst du an den Strand, danach geht es über das Dach des Autozugs. Achtung, Wattwürmer!', shoulder: 3.6, runden: 3,
    weg: [g(150, 0, 10.5), k(-50, 70, 4, 9.5), k(100, 50, 12, 9), g(70, 17, 9), k(-50, 60, 21, 9), g(110, 22, 10), g(75, 2.5, 11), k(110, 65, .4, 11), g(110, .4, 11), k(-50, 70, .4, 11), k(90, 55, 1, 10), f(45.1, 7, 9), k(70, 60, 8, 9), f(177, 8, 8.5), k(-70, 60, 7.8, 10), g(50, 4.6, 11), k(130, 58, -.5, 11.5), k(-90, 55, -.3, 11.5), g(60, -.6, 11), k(60, 60, -.4, 10.5), g(60, 0, 10), k(110, 50, 0, 10.5)],
    bruecken: [{ at: 13.004, to: 13.98, look: 'tieflader' }, { at: 13.98, to: 15.4, look: 'stahl', joch: 9 }],
    belag: [{ at: 0, to: 1.6, art: 'feldstein' }, { at: 1.6, to: 3, art: 'holz' }, { at: 3, to: 5.72, art: 'muschel' }, { at: 5.72, to: 6.95, art: 'kliff' }, { at: 6.95, to: 10.95, art: 'strand' }, { at: 10.95, to: 13, art: 'beton' }, { at: 13, to: 13.98, art: 'autozug' }, { at: 13.98, to: 15.4, art: 'stahl' }, { at: 15.4, to: 19.7, art: 'watt' }, { at: 19.7, to: 21.999, art: 'feldstein' }],
    raender: [{ at: 0, to: 1.58, art: 'rosenwall' }, { at: 1.62, to: 2.98, art: 'tau' }, { at: 3, to: 5.6, art: 'holz' }, { at: 5.6, to: 6.95, art: 'steine' }, { at: 7, to: 10.9, art: 'palisade' }, { at: 13, to: 15.38, art: 'stahl' }, { at: 15.42, to: 19.6, art: 'palisade' }, { at: 19.7, to: 21.98, art: 'rosenwall' }],
    wellen: [{ at: 7.2, to: 9.9, h: .5, l: 24 }],
    ramps: [{ at: 3.55, len: 9, h: 2 }, { at: 5.84, len: 11, h: 3 }, { at: 8.35, len: 9, h: 2.2 }, { at: 9.95, len: 9, h: 2 }, { at: 17.6, len: 9, h: 2.4 }, { at: 20.2, len: 9, h: 2 }],
    rollers: [{ at: 1.35, period: 5, phase: 0, look: 'strandball' }, { at: 4.6, period: 4.8, phase: 1.5, look: 'strandball' }, { at: 7.75, period: 4.6, phase: 2.4, look: 'strandball' }, { at: 9.35, period: 4.8, phase: .9, look: 'strandball' }, { at: 21.3, period: 5, phase: 2.2, look: 'strandball' }, { at: 8.75, period: 4.8, phase: 3, look: 'strandball', finale: 1 }, { at: 10.4, period: 4.8, phase: 1.1, look: 'strandball', finale: 1 }],
    geysire: [{ at: 16.3, d: -4, phase: 0 }, { at: 16.52, d: 4, phase: 1.4 }, { at: 16.78, d: -2, phase: 2.8 }, { at: 17.35, d: 4, phase: .7 }, { at: 18.25, d: -4, phase: 2.1 }, { at: 18.8, d: 3, phase: 3.2 }, { at: 16.42, d: 0, phase: 2.2, finale: 1 }, { at: 17.2, d: -4, phase: 3.2, finale: 1 }, { at: 18.55, d: 0, phase: 1, finale: 1 }],
    pads: [{ at: .4, d: -3 }, { at: 1.8, d: 3 }, { at: 3.2, d: 0 }, { at: 5.2, d: 3 }, { at: 5.74, d: 0 }, { at: 7.05, d: 0 }, { at: 8.6, d: -4 }, { at: 11.3, d: 0 }, { at: 13.1, d: -3 }, { at: 13.52, d: 3 }, { at: 13.93, d: 0 }, { at: 15.6, d: 0 }, { at: 17.45, d: 0 }, { at: 19.4, d: 3 }, { at: 20.7, d: -3 }, { at: 21.8, d: 0 }],
    boxes: [.72, 2.45, 3.85, 5.42, 7.4, 9.1, 10.7, 12.5, 13.72, 15.85, 17.05, 18.6, 20.45],
    stacks: [{ at: 1.1, d: 4 }, { at: 4.2, d: -4 }, { at: 13.22, d: 4 }, { at: 13.4, d: -4 }, { at: 13.62, d: 5 }, { at: 13.82, d: -5 }, { at: 19.85, d: -4 }],
    oil: [{ at: .88, d: -4 }, { at: 9.6, d: 4 }, { at: 14.5, d: -3 }, { at: 21.5, d: 4 }],
    abk: [{ at: 8.1, d: -6, to: 9.3, d2: -4 }],
  },
  {
    id: 'luebeck', name: 'Schleswig-Holstein', ort: 'Lübecker Altstadt', info: 'Durch das Holstentor und mitten durch die Marzipanfabrik', tip: 'Am Holstentor hast du drei Wege: mitten durch trägt dich ein Schubfeld, außen herum liegen mehr Pakete. In der Marzipanfabrik stampfen die Pressen, und auf dem Teich ist es spiegelglatt!', shoulder: 3.5, runden: 3,
    weg: [g(150, 0, 11), k(90, 32, 0, 9.5), g(80, 0, 9), k(-90, 30, 0, 9), g(60, 1, 9), k(-90, 30, 2, 9), g(110, 6, 9), k(180, 34, 10, 9), f(44.7, 10, 9.5), k(-60, 50, 6, 9.5), k(60, 50, 3, 9.5), g(60, 0, 10), k(90, 40, 0, 10), g(90, 0, 10), k(-50, 55, 0, 9.5), k(100, 48, 0, 9.5), k(-50, 55, 0, 18), f(181.6, 0, 18), k(90, 36, 0, 11), g(80, 0, 10.5), k(60, 45, 0, 10), k(-60, 45, 0, 10), k(90, 40, 0, 10.5)],
    tunnels: [{ at: 6.06, to: 8.94, style: 'marzipan', h: 9, haus: 1 }],
    bruecken: [{ at: 15.3, to: 15.72, look: 'stein', joch: 14 }],
    belag: [{ at: 0, to: 6.05, art: 'winterpflaster' }, { at: 6.05, to: 7, art: 'fliesen' }, { at: 7, to: 8, art: 'marzipan' }, { at: 8, to: 8.95, art: 'fliesen' }, { at: 8.95, to: 11.2, art: 'schnee' }, { at: 11.2, to: 15.3, art: 'winterpflaster' }, { at: 15.3, to: 15.72, art: 'platten' }, { at: 15.72, to: 18.98, art: 'winterpflaster' }, { at: 18.98, to: 19.98, art: 'eisflaeche' }, { at: 19.98, to: 22.999, art: 'winterpflaster' }],
    raender: [{ at: 9, to: 11.1, art: 'holz' }, { at: 15.28, to: 15.74, art: 'mauer' }, { at: 19, to: 19.95, art: 'tau' }],
    eis: [{ at: 19, to: 19.96 }],
    inseln: [{ at: 17.5, d: -10.9, r: 6.5 }, { at: 17.5, d: 10.9, r: 6.5 }],
    ramps: [{ at: 9.1, len: 9, h: 2.2 }, { at: 12.9, len: 9, h: 2 }, { at: 19.86, len: 9, h: 2 }],
    rollers: [{ at: 2.5, period: 5, phase: 0, look: 'schneeball' }, { at: 4.6, period: 4.6, phase: 1.4, look: 'schneeball' }, { at: 7.3, period: 4.8, phase: 2.2, look: 'kartoffel' }, { at: 7.7, period: 4.8, phase: .6, look: 'kartoffel' }, { at: 10.5, period: 5, phase: 3, look: 'schneeball' }, { at: 20.5, period: 4.8, phase: 1, look: 'schneeball' }, { at: 7.5, period: 4.8, phase: 3.5, look: 'kartoffel', finale: 1 }, { at: 16.2, period: 4.8, phase: 2, look: 'schneeball', finale: 1 }],
    presses: [{ at: 6.34, side: -1, phase: 0, hub: 4.2 }, { at: 6.52, side: 1, phase: 1.5, hub: 4.2 }, { at: 6.7, side: 0, phase: 3, hub: 4.2 }, { at: 8.6, side: -1, phase: 2.2, hub: 4.2 }],
    belts: [{ at: 6.79, len: 20, d: -6, v: 8 }, { at: 6.79, len: 20, d: 6, v: -6 }, { at: 8.05, len: 20, d: 6, v: 9 }, { at: 8.05, len: 20, d: -6, v: -6 }],
    pads: [{ at: .45, d: 3 }, { at: 2.1, d: -3 }, { at: 4.4, d: 0 }, { at: 6.14, d: 0 }, { at: 7.5, d: -4 }, { at: 8.86, d: 3 }, { at: 10.05, d: 0 }, { at: 11.5, d: 0 }, { at: 13.6, d: -3 }, { at: 15.5, d: 0 }, { at: 17.5, d: 0 }, { at: 18.5, d: 4 }, { at: 19.5, d: -3 }, { at: 21.5, d: 0 }],
    boxes: [.75, 2.35, 3.5, 5.5, 6.94, 8.42, 9.75, 12.4, 14.5, 16.7, { at: 17.47, d: [-21.5, -19.3, 19.3, 21.5] }, 18.7, 20.85],
    stacks: [{ at: 1.3, d: 4 }, { at: 3.7, d: -4 }, { at: 9.95, d: 4 }, { at: 11.25, d: -5 }, { at: 13.3, d: -5 }, { at: 17.12, d: 0 }, { at: 19.3, d: 5 }, { at: 19.66, d: -5 }, { at: 21.9, d: 4 }],
    oil: [{ at: 2.8, d: 3 }, { at: 12.7, d: -3 }, { at: 14.15, d: 3 }, { at: 22.4, d: -3 }],
    abk: [{ at: 13.85, d: 6, to: 16.4, d2: 5 }],
  },
  {
    id: 'kiel', name: 'Schleswig-Holstein', ort: 'Kieler Förde', info: 'Mitten durch die Fähre, über das Sonnendeck und hinein in die Regatta', tip: 'Vom Sonnendeck rutschst du direkt in die Förde. Im Wasser trägt dich die Strömung, und in der Schleuse wird es eng!', shoulder: 3.5, runden: 2,
    weg: [g(200, 0, 11), k(80, 55, 0, 10), g(90, 4, 9.5), k(-100, 45, 8, 9), g(120, 12, 9), k(200, 40, 18, 9), g(130, 24, 9), g(90, -2.5, 11), k(-70, 60, -2.5, 11), f(181.1, -2.5, 11), k(110, 55, -2.5, 10.5), f(226.8, -2.5, 10), k(90, 45, 3, 9.5), g(130, 4, 9), k(-60, 50, 3, 9.5), k(110, 60, 0, 10.5)],
    waters: [{ at: 7.94, to: 11.94 }],
    tunnels: [{ at: 4.06, to: 4.96, style: 'autodeck', h: 8, haus: 1 }],
    bruecken: [{ at: 3.3, to: 7.88, look: 'stahl', joch: 12 }],
    belag: [{ at: 0, to: 1, art: 'platten' }, { at: 1, to: 3.3, art: 'pflaster' }, { at: 3.3, to: 4.06, art: 'stahl' }, { at: 4.06, to: 4.96, art: 'autodeck' }, { at: 4.96, to: 6.02, art: 'stahl' }, { at: 6.02, to: 6.93, art: 'sonnendeck' }, { at: 6.93, to: 7.94, art: 'autodeck' }, { at: 11.94, to: 14, art: 'beton' }, { at: 14, to: 15.999, art: 'platten' }],
    raender: [{ at: 0, to: 1, art: 'mauer' }, { at: 3.3, to: 4.05, art: 'stahl' }, { at: 4.97, to: 6, art: 'stahl' }, { at: 6.04, to: 6.92, art: 'glas' }, { at: 6.94, to: 7.9, art: 'stahl' }],
    ramps: [{ at: 2.9, len: 9, h: 2 }, { at: 6.9, len: 10, h: 2.6 }, { at: 13.9, len: 9, h: 2.2 }],
    rollers: [{ at: 1.5, period: 5, phase: 0, look: 'boje' }, { at: 4.4, period: 4.8, phase: 1.5, look: 'boje' }, { at: 6.35, period: 4.6, phase: 3, look: 'strandball' }, { at: 6.62, period: 4.6, phase: .8, look: 'strandball' }, { at: 12.6, period: 4.8, phase: 2, look: 'boje' }, { at: 15.5, period: 4.8, phase: 3.4, look: 'boje' }, { at: 4.7, period: 4.8, phase: 3.3, look: 'boje', finale: 1 }, { at: 13.2, period: 4.6, phase: 1, look: 'boje', finale: 1 }],
    belts: [{ at: 8.1, len: 190, d: 0, w: 13, v: 6, wann: 1 }, { at: 10.1, len: 250, d: 0, w: 11, v: 7, wann: 1 }],
    pads: [{ at: .45, d: -3 }, { at: 1.95, d: 3 }, { at: 3.6, d: 0 }, { at: 4.15, d: 0 }, { at: 5.5, d: -4 }, { at: 6.12, d: 3 }, { at: 6.84, d: 0 }, { at: 9.5, d: 4 }, { at: 11.5, d: 0 }, { at: 12.05, d: 0 }, { at: 13.55, d: 3 }, { at: 14.9, d: -3 }],
    boxes: [.75, 2.4, 3.85, 4.56, 5.75, 6.5, 8.5, 9.75, 10.7, 11.8, 13.1, 14.5, 15.75],
    stacks: [{ at: 1.2, d: 4 }, { at: 2.6, d: -4 }, { at: 4.3, d: -5 }, { at: 6.25, d: -5 }, { at: 9.25, d: -4 }, { at: 11.2, d: 4 }, { at: 12.8, d: 5 }, { at: 14.75, d: 4 }],
    oil: [{ at: 4.8, d: 4 }, { at: 12.9, d: -3 }, { at: 15.2, d: 3 }],
  },
  {
    id: 'sh', name: 'Schleswig-Holstein', ort: 'Wattenmeer', soon: true, info: 'Wattenmeer und Holstentor', tip: 'Bei Flut ist nur die Mitte trocken. Böen drücken dich zur Seite, ein Regenschirm hält sie ab.', shoulder: 5,
    pts: [[0, 0, 0, 9], [80, 0, 0, 9], [154, 14, 1, 9], [202, 66, 2, 9], [190, 132, 2, 8.5], [130, 160, 1, 8.5], [64, 144, 0, 9], [2, 152, 0, 9], [-44, 196, 0, 9], [-108, 208, 1, 9], [-160, 166, 2, 9], [-156, 102, 2, 9], [-178, 48, 1, 9], [-140, 4, 0, 9], [-70, 0, 0, 9]],
    ramps: [{ at: 11.3, len: 9, h: 2.5 }],
    pads: [{ at: .4, d: 0 }, { at: 5.4, d: 0 }, { at: 13.5, d: -4 }],
    boxes: [1.2, 4.7, 7.8, 10.6, 13.2],
    tides: [{ at: 5.9, len: 72, phase: 0 }, { at: 8.4, len: 50, phase: 6 }],
    winds: [{ at: 2.2, len: 90, side: -1, phase: 0 }, { at: 9.6, len: 80, side: 1, phase: 2 }],
    stacks: [{ at: 1.8, d: 5 }, { at: 12.5, d: -4.5 }],
    oil: [{ at: 4.2, d: -4 }],
  },
  {
    id: 'hamburg2', name: 'Hamburg', ort: 'Landungsbrücken', info: 'Hafenrundfahrt auf der Elbe', tip: 'Die halbe Runde schwimmst du auf der Elbe: früh einlenken und durchs Schwimmdock! Danach geht es im Zickzack über schmale Holzstege.', shoulder: 3.5, runden: 3, fassung: 2,
    weg: [g(130, .2, 10), k(-60, 70, .2, 10), g(50, .2, 10.5), k(80, 75, -2.5, 12.5), g(60, -2.5, 12.5), k(-130, 70, -2.5, 12.5), g(100, -2.5, 12), k(-60, 80, -2.5, 12.5), f(124.1, -2.5, 12.5), k(60, 70, -2.5, 12.5), g(60, -2.5, 12), k(-90, 50, -.5, 10), g(60, 1.4, 8.5), k(-90, 26, 1.4, 8), g(45, 1.4, 8), k(90, 26, 1.4, 8), g(45, 1.4, 8), k(-70, 40, 1.4, 8.5), f(251, 1, 9), k(-90, 45, .2, 10)],
    waters: [{ at: 3.2, to: 11.4 }],
    raender: [{ at: 0, to: 2.99, art: 'tau' }, { at: 11.6, to: 19.99, art: 'tau' }],
    wellen: [{ at: 18.1, to: 18.95, h: .5, l: 26 }],
    ramps: [{ at: 2.7, len: 10, h: 2.6 }, { at: 14.35, len: 8, h: 1.5 }, { at: 18.02, len: 9, h: 2 }],
    pads: [{ at: .45, d: -3 }, { at: 4.5, d: 5 }, { at: 6.1, d: 0 }, { at: 8.6, d: -5 }, { at: 10.5, d: 5 }, { at: 16.5, d: 0 }, { at: 18.8, d: 3 }],
    boxes: [.8, 2.3, 4.2, 5.5, 6.6, 8.3, 9.5, 10.8, 12.4, 14.7, 16.3, 18.35, 19.5],
    stacks: [{ at: 1.5, d: 4 }, { at: 4.8, d: 0 }, { at: 8.9, d: 5 }, { at: 12.7, d: 3.5 }],
    oil: [{ at: 13.5, d: 3 }, { at: 17.5, d: -3 }],
    rollers: [{ at: 16.75, period: 4.6, phase: 0, finale: 1 }, { at: 18.55, period: 5, phase: 2, finale: 1 }, { at: 1.1, period: 5, phase: 3.4, finale: 1 }],
    abk: [{ at: 12.8, d: -5, to: 14.2, d2: -2 }],
  },
  {
    id: 'hamburg3', name: 'Hamburg', ort: 'Reeperbahn bei Nacht', info: 'Kurze Runde mit Kreuzung und S-Bahn', tip: 'Sechs schnelle Runden auf nassem Asphalt. An der Ampel kreuzt sich die Strecke selbst: Schau nach links und rechts!', shoulder: 4, runden: 6, fassung: 2,
    weg: [g(150, 0, 11), k(90, 28, -2, 9.5), g(60, -8.8, 9.5), k(90, 30, -9.8, 9.5), g(60, -9.8, 10), k(90, 30, -8, 9.5), g(62, 0, 10), g(60, 0, 10.5), g(75, 4, 9.5), k(-90, 30, 5, 9), g(80, 5, 9.5), k(-90, 45, 3, 9.5), f(53.7, 1, 9.5), k(-90, 40, 0, 10.5), f(56.8, 0, 11)],
    kreuz: [0, 7],
    tunnels: [{ at: 2.8, to: 4.02, style: 'ubahn', h: 7.4 }, { at: 4.02, to: 4.98, style: 'halle', h: 7.8, name: 'Reeperbahn' }, { at: 4.98, to: 5.9, style: 'ubahn', h: 7.4 }],
    trains: [{ at: 4.5, phase: 0, look: 'metro' }],
    belag: [{ at: 8.9, to: 11.1, art: 'pflaster' }, { at: 3.9, to: 5.1, art: 'platten' }],
    ramps: [{ at: 8.45, len: 9, h: 2.4 }, { at: 12.3, len: 8, h: 1.8 }],
    pads: [{ at: .62, d: -4 }, { at: 3.5, d: 3 }, { at: 6.75, d: 0 }, { at: 10.5, d: 0 }, { at: 14.3, d: 4 }],
    boxes: [.85, 2.6, 5.4, 8.1, 9.6, 11.6, 14.6],
    stacks: [{ at: 1.5, d: 4 }, { at: 11.3, d: -4 }],
    oil: [{ at: 5.5, d: 3 }, { at: 9.5, d: -3 }],
    rollers: [{ at: 10.2, period: 4.8, phase: 0, finale: 1 }, { at: 10.8, period: 4.4, phase: 2, finale: 1 }],
  },
  {
    id: 'berlin2', name: 'Berlin', ort: 'Alexanderplatz', info: 'Oben der weite Platz, unten die U-Bahn', tip: 'Auf dem Platz fährst du quer, wie du willst: an der Weltzeituhr und am Brunnen links oder rechts vorbei. Dann die Treppe runter in die Röhren!', shoulder: 4, runden: 4, fassung: 2,
    weg: [g(85, 0, 12), g(55, 0, 21), g(60, 0, 23), g(65, 0, 21), g(45, 0, 11), k(-90, 32, 0, 9), g(62, -6.5, 9), k(-60, 40, -10.4, 8.5), g(55, -10.4, 8.5), k(60, 40, -10.4, 8.5), g(90, -10.4, 9.5), k(-90, 28, -10.4, 8.5), g(100, -10.4, 9.5), k(90, 26, -10.4, 8.5), g(35, -10.4, 8.5), k(-90, 26, -9.5, 8.5), g(75, -1, 9), g(45, 1, 9), k(-90, 36, 1, 9), f(124.1, 1, 9), k(-40, 60, 1, 8.5), k(80, 60, 1, 8.5), k(-40, 60, .6, 9), g(40, 0, 10), k(-90, 42, 0, 11), f(40.2, 0, 12)],
    inseln: [{ at: 2, d: 5, r: 6 }, { at: 3.35, d: -7, r: 8 }],
    belag: [{ at: 0, to: 5, art: 'platten' }, { at: 6.05, to: 6.95, art: 'stufen' }, { at: 9.98, to: 11.02, art: 'platten' }, { at: 11.98, to: 13.02, art: 'platten' }, { at: 19, to: 23, art: 'pflaster' }, { at: 25, to: 25.99, art: 'platten' }],
    tunnels: [{ at: 6.72, to: 10, style: 'ubahn', h: 7.4 }, { at: 10, to: 11, style: 'alex', h: 9, name: 'Alexanderplatz' }, { at: 11, to: 12, style: 'ubahn', h: 7.4 }, { at: 12, to: 13, style: 'kloster', h: 8.6, name: 'Klosterstraße' }, { at: 13, to: 16.4, style: 'ubahn', h: 7.4 }],
    trains: [{ at: 10.5, phase: 0, look: 'metro' }],
    ramps: [{ at: 4.15, len: 9, h: 2.2 }, { at: 17.3, len: 9, h: 2.4 }],
    pads: [{ at: .55, d: -4 }, { at: 2.2, d: -10 }, { at: 3.4, d: 12 }, { at: 8.5, d: 0 }, { at: 12.5, d: -3 }, { at: 16.7, d: 0 }, { at: 23.5, d: 3 }],
    boxes: [1.35, 2.75, 5.5, 8.2, 10.2, 12.3, 14.5, 17, 19.5, 22, 24.4],
    stacks: [{ at: 1.5, d: -9 }, { at: 9.5, d: 3 }, { at: 12.75, d: 3.5 }, { at: 19.7, d: -4 }],
    oil: [{ at: 7.5, d: 3 }, { at: 13.5, d: -3 }, { at: 20.5, d: 3.5 }],
    rollers: [{ at: 14.5, period: 4.6, phase: 0, finale: 1 }, { at: 19.4, period: 5, phase: 2, finale: 1 }],
  },
  {
    id: 'berlin3', name: 'Berlin', ort: 'Olympiastadion', info: 'Steilkurven-Oval unter Flutlicht', tip: 'Sieben Runden Vollgas! In den Steilkurven bremst dich das Lenken nicht. Bleib dicht hinter anderen und zieh aus dem Windschatten vorbei.', shoulder: 3, runden: 7, fassung: 2,
    weg: [g(82, 0, 12), k(180, 80, 0, 12), f(160, 0, 12.5), k(90, 55, 0, 12), f(50, 0, 12), k(90, 55, 0, 12), g(78, 0, 12)],
    neigung: [{ at: .8, to: 2.15, h: -.24, r: 38 }, { at: 2.86, to: 6.18, h: -.2, r: 32 }],
    belag: [{ at: 0, to: 6.999, art: 'bahn' }],
    ramps: [{ at: 2.42, len: 10, h: 2.2, from: -99, to: -2 }, { at: 6.55, len: 9, h: 1.6, from: 2, to: 99 }],
    pads: [{ at: .4, d: 7 }, { at: 1.3, d: -8 }, { at: 1.7, d: 8 }, { at: 2.55, d: 6 }, { at: 3.5, d: -7 }, { at: 5.4, d: 6 }],
    boxes: [.7, 2.2, 4.5, 6.3],
    stacks: [{ at: 2.75, d: 0 }],
    rollers: [{ at: 2.3, period: 4.8, phase: 0, finale: 1 }, { at: 6.7, period: 4.4, phase: 2, finale: 1 }, { at: .3, period: 5, phase: 3, finale: 1 }],
  },
  {
    id: 'bayern2', name: 'Bayern', ort: 'Volksfest in München', info: 'Rennen auf der Holzachterbahn', tip: 'Heute fährst du auf den Holzbohlen der Achterbahn! In den Senken wirst du schnell, auf den Hügeln kannst du springen.', shoulder: 3.5, runden: 5, fassung: 2,
    weg: [g(150, 0, 10), k(90, 32, 1.5, 9.5), g(80, 8, 9), k(-270, 30, 16, 9), g(80, 15, 9), g(38, 8, 9), g(38, 14, 9), g(30, 14, 9), k(-90, 32, 15, 9), g(64, 3, 9.5), k(-180, 30, 1, 10), f(111.9, 0, 9.5), k(-90, 22, 0, 9.5), f(32.2, 0, 9.5), k(180, 22, 0, 10)],
    neigung: [{ at: 3.05, to: 3.95, h: -.2, r: 14 }, { at: 8.05, to: 8.95, h: -.16, r: 10 }, { at: 10.05, to: 10.95, h: -.16, r: 12 }],
    bruecken: [{ at: 2.2, to: 9.6, look: 'holz' }],
    belag: [{ at: 1.5, to: 10.98, art: 'holz' }, { at: 0, to: 1.5, art: 'pflaster' }, { at: 11, to: 14.99, art: 'pflaster' }],
    tunnels: [{ at: 11.55, to: 11.95, style: 'festzelt', h: 9 }],
    ramps: [{ at: 2.12, len: 9, h: 1.8 }, { at: 11.3, len: 9, h: 2 }],
    pads: [{ at: .5, d: -4 }, { at: 2.4, d: 0 }, { at: 4.3, d: 3 }, { at: 5.7, d: 0 }, { at: 9.3, d: 0 }, { at: 14.3, d: -3 }],
    boxes: [.75, 2.7, 4.7, 7.4, 9.8, 11.75, 13.5],
    stacks: [{ at: .85, d: -5 }, { at: 7.7, d: 4 }, { at: 11.15, d: -4 }],
    rollers: [{ at: 7.2, period: 5, phase: 0, finale: 1 }, { at: 11.65, period: 4.8, phase: 2 }],
    oil: [{ at: 1.5, d: 3 }, { at: 12.5, d: -3 }],
  },
  {
    id: 'bayern3', name: 'Bayern', ort: 'Zugspitze', info: 'Vom Gipfel die Skipiste hinab', tip: 'Du startest am Gipfel! Auf der breiten Piste bringt Windschatten am meisten, auf blankem Eis rutscht dein Kart weiter, als du lenkst. Hinauf ziehen dich die Schubfelder unter der Seilbahn.', shoulder: 4.5, runden: 2, fassung: 2,
    weg: [g(130, 88, 10.5), k(90, 55, 84, 11.5), g(90, 74, 14), k(-50, 110, 68, 15), k(100, 110, 57, 15), k(-50, 110, 51, 15), g(80, 42, 14), k(-55, 95, 36, 14), k(110, 95, 25, 14), k(-55, 95, 19, 14), g(130, 6, 14), k(90, 60, 3, 11), g(170, 0, 10), k(90, 60, 2, 10), g(50, 4, 9.5), k(-45, 60, 6, 9), k(90, 60, 10, 9), k(-45, 60, 13, 9), g(330, 62, 10.5), f(409.1, 82, 10), k(90, 45, 87, 10), f(59.7, 88, 10.5)],
    tunnels: [{ at: 15, to: 17.9, style: 'eis', h: 10 }],
    belag: [{ at: 1.5, to: 11.5, art: 'schnee' }, { at: 12, to: 13, art: 'pflaster' }],
    eis: [{ at: 7.1, to: 9.9 }, { at: 15, to: 17.9 }],
    ramps: [{ at: 2.6, len: 11, h: 2.6 }, { at: 6.5, len: 12, h: 3 }, { at: 10.42, len: 15, h: 5 }, { at: 12.45, len: 9, h: 2.2 }],
    pads: [{ at: .55, d: 4 }, { at: 2.45, d: 0 }, { at: 4.5, d: -7 }, { at: 6.35, d: 5 }, { at: 10.25, d: 0 }, { at: 12.2, d: -3 }, { at: 14.4, d: 0 }, { at: 18.12, d: 0 }, { at: 18.32, d: 4 }, { at: 18.55, d: -4 }, { at: 18.8, d: 0 }, { at: 19.4, d: 0 }],
    boxes: [.8, 2.3, 3.6, 5.4, 6.8, 8.4, 9.7, 10.75, 12.7, 14.6, 16.5, 18.45, 19.2, 21.3],
    stacks: [{ at: 3.4, d: 7 }, { at: 4.4, d: -2 }, { at: 5.3, d: 6 }, { at: 8.6, d: -6 }, { at: 9.4, d: 5 }, { at: 12.8, d: 4 }],
    oil: [{ at: 12.3, d: 3 }, { at: 19.6, d: -3 }],
    rollers: [{ at: 7.6, period: 5, phase: 0, look: 'schnee' }, { at: 9.2, period: 4.6, phase: 2, look: 'schnee' }],
    abk: [{ at: 8.2, d: -8, to: 9.6, d2: -6 }],
  },
  {
    id: 'kirmes', arena: true, wide: 1, name: 'Kirmes', ort: 'Kirmesplatz', info: 'Kettenkarussell, Buden und Riesenrad', tip: 'Sammle Lebkuchenherzen und halte sie fest. Wer getroffen wird, verliert welche.', shoulder: 3,
    pts: KREIS,
    pads: [{ at: 1.5, d: -11 }, { at: 4.5, d: 13 }, { at: 7.5, d: -11 }, { at: 10.5, d: 13 }],
    boxes: [0, 3, 6, 9],
    stacks: [{ at: .9, d: 12 }, { at: 2.2, d: -8 }, { at: 3.8, d: 5 }, { at: 5.2, d: -13 }, { at: 6.8, d: 14 }, { at: 8.2, d: -4 }, { at: 9.8, d: 9 }, { at: 11.2, d: -14 }],
    oil: [{ at: 2.6, d: 15 }, { at: 8.7, d: 15 }],
  },
  {
    id: 'nrw2', name: 'Nordrhein-Westfalen', ort: 'Kölner Dom und Rhein', info: 'Rund um das Domdach und unter dem Rhein durch', tip: 'Die Domtreppe führt hinauf aufs Baugerüst rund um das Dach. Danach fliegst du über die Altstadt, fährst über den Rhein und im Tunnel darunter zurück!', shoulder: 3.5, runden: 3, fassung: 2,
    weg: [g(110, 0, 9.5), k(-90, 28, 1, 9.5), g(130, 15, 11), k(-90, 30, 20, 9.5), g(110, 26, 9), k(-90, 26, 27, 9), g(38, 27, 9), k(-90, 26, 27, 9), g(70, 27, 9), k(90, 24, 25, 9), g(50, 15, 10), g(70, 9, 10), g(170, 8, 9.5), k(90, 40, 4, 9.5), f(51.9, -3, 9.5), k(90, 40, -12, 9.5), g(30, -16, 9.5), g(100, -16, 9.5), f(46.1, -8, 9.5), k(90, 40, 0, 9.5)],
    bruecken: [{ at: 4.0, to: 11.9, look: 'stahl' }, { at: 12.02, to: 12.98, look: 'stein', joch: 32 }],
    tunnels: [{ at: 15.3, to: 18.8, style: 'elbe', h: 8 }],
    belag: [{ at: 0, to: 1.99, art: 'pflaster' }, { at: 2, to: 2.99, art: 'stufen' }, { at: 3, to: 4, art: 'platten' }, { at: 4, to: 10.3, art: 'holz' }, { at: 13, to: 15, art: 'platten' }],
    ramps: [{ at: 10.2, len: 11, h: 3 }, { at: 14.3, len: 9, h: 2 }],
    pads: [{ at: .5, d: -3 }, { at: 2.4, d: 0 }, { at: 4.6, d: 3 }, { at: 9.95, d: 0 }, { at: 12.3, d: -4 }, { at: 12.7, d: 4 }, { at: 17.3, d: 3 }],
    boxes: [.75, 2.7, 4.3, 6.5, 8.6, 11.5, 12.5, 14.6, 16.5, 17.7],
    stacks: [{ at: 1.5, d: 4 }, { at: 5.5, d: -4 }, { at: 13.5, d: -4 }, { at: 16.8, d: 4 }],
    oil: [{ at: 8.3, d: 3 }, { at: 12.15, d: 4 }, { at: 19.4, d: -3 }],
    rollers: [{ at: 2.55, period: 5, phase: 0 }, { at: 14.75, period: 4.6, phase: 2, finale: 1 }],
  },
  {
    id: 'nrw3', name: 'Nordrhein-Westfalen', ort: 'Drachenfels', info: 'In Spiralen durch den Nebel zur Ruine', tip: 'In immer engeren Bögen geht es rund um den Berg nach oben. Halte Abstand zur Zahnradbahn, sie fährt quer über den Weg! Vom Gipfel stürzt du dich durch die Drachenhöhle ins Tal.', shoulder: 4, runden: 3, fassung: 2,
    weg: [g(110, 0, 10), k(-180, 130, 16, 9.5), k(-180, 95, 31, 9.5), k(-180, 62, 43, 9), g(40, 45, 9.5), k(90, 32, 44, 9.5), g(80, 34, 10), k(-90, 55, 26, 9.5), g(90, 17, 10), k(-90, 70, 9, 10), k(35, 80, 6, 10), k(-35, 80, 3, 10), f(139.6, 1, 10), k(-90, 60, 0, 10), f(146.6, 0, 10)],
    tunnels: [{ at: 7.05, to: 8.9, style: 'fels', h: 9, hill: 14 }],
    bruecken: [{ at: 5.15, to: 6.45, look: 'stein', joch: 12 }],
    belag: [{ at: 1.05, to: 2.6, art: 'laub' }, { at: 2.6, to: 4, art: 'schotter' }, { at: 4, to: 6, art: 'pflaster' }, { at: 6.4, to: 9, art: 'fels' }, { at: 9, to: 12, art: 'erde' }],
    trains: [{ at: 1.35, phase: 1, look: 'zahnrad' }, { at: 2.35, phase: 5, look: 'zahnrad' }],
    ramps: [{ at: 1.7, len: 10, h: 2.2 }, { at: 6.5, len: 11, h: 3 }, { at: 12.3, len: 10, h: 2.4 }],
    pads: [{ at: .5, d: 4 }, { at: 1.15, d: -3 }, { at: 1.62, d: 0 }, { at: 2.6, d: 3 }, { at: 4.3, d: 0 }, { at: 8.4, d: 0 }, { at: 12.1, d: 0 }, { at: 14.4, d: -4 }],
    boxes: [.75, 1.25, 1.85, 2.2, 2.75, 3.3, 4.7, 7.5, 9.5, 11.5, 13.5, 14.6],
    stacks: [{ at: 1.5, d: 4 }, { at: 2.5, d: -4 }, { at: 3.6, d: 4 }, { at: 9.2, d: -4 }, { at: 14.2, d: 4 }],
    oil: [{ at: 1.95, d: -3 }, { at: 8.6, d: 3 }, { at: 10.5, d: 3 }],
    rollers: [{ at: 1.05, period: 5, phase: 0, finale: 1 }, { at: 10.9, period: 4.6, phase: 2 }],
  },
  {
    id: 'dresden', name: 'Sachsen', ort: 'Dresdner Altstadt', info: 'Zwinger, Semperoper und mit dem Dampfer über die Elbe', tip: 'Über die Elbe fährst du auf dem Deck eines Raddampfers, danach mitten über die Opernbühne. Im Zwingerhof schießen Fontänen hoch, wähle deine Seite!', shoulder: 3.6, runden: 4,
    weg: [g(110, 0, 10.5), k(-90, 35, 3, 9.5), g(130, 7, 10), k(-90, 40, 1, 9.5), g(200, 0, 11), k(-90, 35, 2, 9.5), g(120, 4, 10), k(90, 30, 1, 9), g(110, 0, 9.5), k(-90, 30, 1, 9), g(80, 3, 10), k(-90, 35, 0, 11), f(160, 0, 19), k(-90, 35, 1, 9.5), f(59.9, 2, 9), k(90, 30, 0, 9.5), g(40, 0, 10.5)],
    bruecken: [{ at: 2.02, to: 2.98, look: 'stein', joch: 24 }, { at: 6.02, to: 6.98, look: 'holz' }],
    tunnels: [{ at: 10.05, to: 10.95, style: 'oper', h: 12 }],
    belag: [{ at: 0, to: 1.99, art: 'pflaster' }, { at: 2, to: 3, art: 'platten' }, { at: 3.6, to: 5.4, art: 'wiese' }, { at: 6.02, to: 6.98, art: 'holz' }, { at: 7.3, to: 10, art: 'pflaster' }, { at: 10.05, to: 10.95, art: 'parkett' }, { at: 11.3, to: 13.3, art: 'kies' }, { at: 13.3, to: 16.999, art: 'pflaster' }],
    raender: [{ at: 2, to: 3, art: 'mauer' }, { at: 6.02, to: 6.98, art: 'tau' }, { at: 11.3, to: 13.2, art: 'hecke' }],
    wellen: [{ at: 4.05, to: 4.95, h: .45, l: 25 }],
    inseln: [{ at: 12.5, d: 0, r: 6.5 }],
    geysire: [{ at: 12.2, d: -9, phase: 0 }, { at: 12.24, d: 9, phase: 2 }, { at: 12.8, d: -9, phase: 2 }, { at: 12.82, d: 9, phase: 0 }, { at: 12.1, d: 0, phase: 1, finale: 1 }, { at: 12.92, d: 0, phase: 3, finale: 1 }],
    belts: [{ at: 10.2, len: 48, d: -6, v: 8, wann: -1 }, { at: 10.2, len: 48, d: 6, v: -7, wann: -1 }, { at: 10.2, len: 48, d: -6, v: -8, wann: 1 }, { at: 10.2, len: 48, d: 6, v: 10, wann: 1 }],
    ramps: [{ at: 6.86, len: 9, h: 2 }, { at: 4.55, len: 9, h: 2 }],
    pads: [{ at: .5, d: 4 }, { at: 2.6, d: -3 }, { at: 4.4, d: 0 }, { at: 6.35, d: 0 }, { at: 8.6, d: -3 }, { at: 12.62, d: 11 }, { at: 14.4, d: 0 }],
    boxes: [.75, 2.4, 4.25, 5.5, 6.6, 8.35, 9.6, 10.5, 11.6, 14.6],
    stacks: [{ at: 1.5, d: -4 }, { at: 4.75, d: 5 }, { at: 8.2, d: 4 }],
    oil: [{ at: 3.4, d: 3 }, { at: 7.5, d: -3 }, { at: 13.5, d: 3 }],
    abk: [{ at: 4.8, d: -6, to: 6.2, d2: 0 }],
  },
  {
    id: 'bastei', name: 'Sachsen', ort: 'Bastei', info: 'Über Felstürme und Hängebrücken, dann durchs Wildwasser der Elbe', tip: 'Oben auf der Bastei springst du von Fels zu Fels. Unten in der Klamm kippen Steine auf den Weg, und auf der Elbe trägt dich die Strömung!', shoulder: 3.4, runden: 2,
    weg: [g(110, 0, 9.5), k(-70, 60, 4, 8.5), k(140, 40, 10, 8.5), k(-70, 60, 16, 8.5), g(60, 20, 8.5), k(180, 28, 26, 8.5), g(90, 32, 9), k(-180, 28, 38, 8.5), g(110, 42, 9), k(90, 40, 44, 9), g(170, 44, 9), k(90, 40, 43, 9), g(70, 40, 9), k(-60, 50, 37, 9), k(120, 50, 32, 9), k(-60, 50, 29, 8.5), g(60, 24, 7.5), k(-90, 30, 18, 7), k(90, 30, 12, 7), f(84.9, 5, 8), k(90, 50, -2.5, 10), f(333, -2.5, 11), k(90, 40, 0, 9.5), g(80, 0, 9.5)],
    waters: [{ at: 20.6, to: 21.93 }],
    bruecken: [{ at: 10.06, to: 10.94, look: 'stein', joch: 16 }, { at: 12.1, to: 12.9, look: 'holz' }, { at: 14.1, to: 14.9, look: 'holz' }],
    belag: [{ at: 0, to: 1, art: 'sand' }, { at: 1, to: 5, art: 'erde' }, { at: 5, to: 10, art: 'schotter' }, { at: 10, to: 11, art: 'platten' }, { at: 11, to: 12.1, art: 'fels' }, { at: 12.1, to: 12.9, art: 'holz' }, { at: 12.9, to: 14.1, art: 'fels' }, { at: 14.1, to: 14.9, art: 'holz' }, { at: 14.9, to: 20, art: 'fels' }, { at: 22, to: 23.999, art: 'sand' }],
    raender: [{ at: 1, to: 5, art: 'holz' }, { at: 5, to: 10, art: 'steine' }, { at: 10, to: 11, art: 'mauer' }, { at: 11, to: 12.05, art: 'steine' }, { at: 12.05, to: 12.95, art: 'tau' }, { at: 12.95, to: 14.05, art: 'steine' }, { at: 14.05, to: 14.95, art: 'tau' }],
    wellen: [{ at: 1.2, to: 4, h: .45, l: 21 }, { at: 6.1, to: 6.9, h: .5, l: 24 }],
    ramps: [{ at: 8.6, len: 10, h: 2.4 }, { at: 12.05, len: 9, h: 2.2 }, { at: 12.86, len: 9, h: 2.2 }, { at: 14.88, len: 9, h: 2.4 }, { at: 21.45, len: 10, h: 2.6 }],
    felsen: [{ at: 16.5, d: -2.5, phase: 0 }, { at: 17.4, d: 2.5, phase: 1.6 }, { at: 18.5, d: -2, phase: 3 }, { at: 19.4, d: 3, phase: .8 }, { at: 2.5, d: 0, phase: 1, finale: 1 }, { at: 6.5, d: -3, phase: 2, finale: 1 }, { at: 8.3, d: 3, phase: .4, finale: 1 }, { at: 23.5, d: 0, phase: 2.6, finale: 1 }],
    belts: [{ at: 21.05, len: 288, d: 0, w: 13, v: 7, wann: 1 }],
    pads: [{ at: .5, d: 3 }, { at: 3.6, d: 0 }, { at: 6.4, d: 3 }, { at: 8.45, d: 0 }, { at: 10.5, d: -3 }, { at: 11.85, d: 0 }, { at: 13.9, d: 0 }, { at: 16.3, d: 0 }, { at: 19.6, d: 0 }, { at: 21.3, d: 0 }, { at: 21.75, d: -5 }],
    boxes: [.75, 2.5, 4.6, 6.7, 8.2, 9.6, 10.75, 12.5, 14.5, 15.7, 18.2, 20.4, 21.6, 23.3],
    stacks: [{ at: 1.7, d: 3.5 }, { at: 9.3, d: -3.5 }, { at: 21.2, d: 5 }],
    oil: [{ at: 4.4, d: 3 }, { at: 11.4, d: -3 }],
    abk: [{ at: 15.85, d: -5.4, to: 19.5, d2: 0 }],
  },
  {
    id: 'denkmal', name: 'Sachsen', ort: 'Völkerschlachtdenkmal', info: 'Fackelnacht am größten Denkmal Deutschlands', tip: 'Rund um den Hügel hinauf, durch die Ruhmeshalle und die große Treppe hinunter in den See. Rote Kreise zeigen, wo gleich eine Kanonenkugel einschlägt!', shoulder: 4, runden: 5,
    weg: [g(110, 0, 10.5), k(-40, 70, 4, 10), k(80, 60, 8, 9.5), k(-40, 70, 12, 9.5), g(40, 16, 9.5), k(-180, 60, 30, 9.5), g(120, 32, 12), g(110, -2.5, 13), f(147.7, -2.5, 13), k(-90, 35, 0, 10), f(49.9, 0, 10), k(-90, 35, 0, 10), g(60, 0, 10.5)],
    waters: [{ at: 7.98, to: 8.93 }],
    tunnels: [{ at: 6.12, to: 6.88, style: 'ruhm', h: 15 }],
    belag: [{ at: 0, to: 1, art: 'platten' }, { at: 1, to: 4, art: 'kies' }, { at: 4, to: 6, art: 'pflaster' }, { at: 6, to: 7.05, art: 'platten' }, { at: 7.05, to: 7.95, art: 'stufen' }, { at: 9, to: 12.999, art: 'platten' }],
    raender: [{ at: 4, to: 6.05, art: 'mauer' }, { at: 6.95, to: 7.95, art: 'mauer' }, { at: 1, to: 4, art: 'hecke' }],
    neigung: [{ at: 5.05, to: 5.95, h: -.16, r: 30 }],
    inseln: [{ at: 6.5, d: 0, r: 4.5 }],
    ramps: [{ at: 7.1, len: 11, h: 2.6 }, { at: 7.55, len: 10, h: 2 }, { at: 10.3, len: 9, h: 2 }],
    felsen: [{ at: .55, d: -4, phase: 0 }, { at: 2.5, d: 3, phase: 1.5 }, { at: 9.6, d: 0, phase: 3 }, { at: 12.4, d: 4, phase: 2 }, { at: .8, d: 4, phase: 2.8, finale: 1 }, { at: 1.6, d: 0, phase: .7, finale: 1 }, { at: 3.5, d: -3, phase: 3.4, finale: 1 }, { at: 10.7, d: 3, phase: 1.1, finale: 1 }],
    pads: [{ at: .4, d: 3 }, { at: 3.4, d: 0 }, { at: 5.3, d: -4 }, { at: 5.7, d: 3 }, { at: 7.05, d: 0 }, { at: 8.5, d: -6 }, { at: 8.7, d: 6 }, { at: 11.5, d: 0 }],
    boxes: [.7, 2.2, 4.5, 5.5, 6.72, 7.35, 8.3, 10.5, 12.5],
    stacks: [{ at: 1.4, d: 4 }, { at: 8.4, d: 0 }],
    oil: [{ at: 3.2, d: 3 }, { at: 11.6, d: -4 }],
    abk: [{ at: 4.85, d: -6, to: 6.05, d2: 0, finale: 1 }],
  },
  {
    id: 'heide', name: 'Niedersachsen', ort: 'Lüneburger Heide', info: 'Durch den Riesen-Bienenkorb und über den Moorsteg', tip: 'Im Bienenkorb klebt Honig auf der Straße, weich den Pfützen aus! Blinkt das Licht, rennt die Schnuckenherde los. Auf dem Moorsteg schießen Schlammblasen hoch!', shoulder: 3.6, runden: 3,
    weg: [f(171.6, 0, 10), k(40, 70, 2, 9.5), k(-120, 50, 6, 9), f(217.9, 9, 9), k(150, 50, 14, 9), g(110, 19, 9), k(90, 35, 22, 9), g(35, 19, 10), k(-70, 60, 8, 9.5), g(85, 3, 10), k(110, 50, .4, 9.5), g(150, -.6, 9), k(-80, 45, -.6, 9), k(80, 60, -.6, 9.5), g(60, 0, 10), k(160, 45, 0, 10)],
    tunnels: [{ at: 3.2, to: 3.82, style: 'waben', h: 11 }],
    bruecken: [{ at: 11.05, to: 13.92, look: 'holz', joch: 9 }],
    belag: [{ at: 0, to: 1, art: 'pflaster' }, { at: 1, to: 3.2, art: 'sand' }, { at: 3.2, to: 3.82, art: 'waben' }, { at: 3.82, to: 7, art: 'erde' }, { at: 7, to: 11.05, art: 'sand' }, { at: 11.05, to: 13.92, art: 'holz' }, { at: 13.92, to: 15.999, art: 'pflaster' }],
    raender: [{ at: 0, to: 1, art: 'mauer' }, { at: 1, to: 3.17, art: 'steine' }, { at: 3.85, to: 5, art: 'holz' }, { at: 5, to: 7, art: 'steine' }, { at: 7, to: 11, art: 'holz' }, { at: 11.05, to: 13.92, art: 'tau' }, { at: 14, to: 15.999, art: 'mauer' }],
    wellen: [{ at: 1.2, to: 2.9, h: .5, l: 23 }, { at: 10.1, to: 10.9, h: .4, l: 21 }],
    ramps: [{ at: 5.2, len: 9, h: 2 }, { at: 7.45, len: 10, h: 2.6 }, { at: 9.2, len: 9, h: 2.2 }],
    trains: [{ at: 3.05, phase: 0, look: 'schafe', v: 11, period: 13 }, { at: 14.5, phase: 6, look: 'schafe', v: 11, period: 13 }],
    rollers: [{ at: 2.4, period: 5.2, phase: 0, look: 'heu' }, { at: 4.55, period: 5, phase: 1.6, look: 'heu' }, { at: 8.4, period: 4.8, phase: .8, look: 'heu' }, { at: 10.45, period: 5.2, phase: 2.6, look: 'heu' }, { at: 1.55, period: 5, phase: 3, look: 'heu', finale: 1 }, { at: 6.5, period: 4.8, phase: 2, look: 'heu', finale: 1 }],
    geysire: [{ at: 11.3, d: -3, phase: 0 }, { at: 11.6, d: 3, phase: 1.4 }, { at: 11.88, d: -2, phase: 2.8 }, { at: 12.55, d: 2, phase: .7 }, { at: 13.35, d: -3, phase: 2.1 }, { at: 11.45, d: 0, phase: 2.2, finale: 1 }, { at: 12.2, d: -3, phase: 3.2, finale: 1 }, { at: 13.7, d: 3, phase: 1, finale: 1 }],
    pads: [{ at: .45, d: 3 }, { at: 1.8, d: -3 }, { at: 2.95, d: 0 }, { at: 3.88, d: 3 }, { at: 5.08, d: -3 }, { at: 6.2, d: 0 }, { at: 7.2, d: 0 }, { at: 9.08, d: 0 }, { at: 12.85, d: 0 }, { at: 14.15, d: 4 }, { at: 15.6, d: -4 }],
    boxes: [.75, 1.95, 3.5, 4.2, 5.75, 6.8, 8.7, 10.2, 11.75, 12.4, 13.55, 15.25],
    stacks: [{ at: 1.3, d: 4 }, { at: 4.85, d: -4 }, { at: 9.7, d: -4 }, { at: 15.05, d: 4 }],
    oil: [{ at: 3.31, d: 3 }, { at: 3.42, d: -3.5 }, { at: 3.6, d: 2.5 }, { at: 3.71, d: -2 }],
    abk: [{ at: 9.74, d: 5.6, to: 11.12, d2: 4 }],
  },
  {
    id: 'harz', name: 'Niedersachsen', ort: 'Rammelsberg im Harz', info: 'Hinauf durch die Erzwäsche, tief hinein in den Stollen', tip: 'Oben in der Erzwäsche schlagen Pochstempel im Takt. Im Berg geht es steil an den großen Wasserrädern vorbei, und unten steht der Stollen unter Wasser!', shoulder: 3.5, runden: 2,
    weg: [g(110, 0, 10), k(90, 40, 4, 9.5), g(60, 10, 9), k(-60, 60, 16, 9), k(120, 45, 22, 9), k(-60, 60, 27, 9), g(60, 30, 9), k(-90, 45, 24, 8.5), g(150, 10, 10), k(180, 36, 4, 9), g(110, -2.5, 10), k(-90, 40, -2.5, 10), g(70, 0, 9.5), k(90, 45, 0, 10), f(145.2, 2, 10), k(90, 45, 6, 9.5), g(90, 12, 9), k(-50, 60, 14, 9), k(100, 55, 12, 9), k(-50, 60, 8, 9), f(263, 0, 11), k(90, 40, 0, 10)],
    waters: [{ at: 10.82, to: 12.02 }],
    bruecken: [{ at: 13.05, to: 14.95, look: 'holz', joch: 9 }],
    tunnels: [{ at: 4.95, to: 5.95, style: 'waesche', h: 11, haus: 1 }, { at: 6.9, to: 8.93, style: 'grube', h: 8.4, hill: 14 }, { at: 8.93, to: 10.02, style: 'radstube', h: 17, hill: 22 }, { at: 10.02, to: 12.2, style: 'vitriol', h: 9, hill: 14 }],
    belag: [{ at: 0, to: 1, art: 'pflaster' }, { at: 1, to: 4.95, art: 'laub' }, { at: 4.95, to: 5.95, art: 'stahl' }, { at: 5.95, to: 6.9, art: 'schotter' }, { at: 6.9, to: 8.93, art: 'holz' }, { at: 8.93, to: 10.05, art: 'erz' }, { at: 10.05, to: 13, art: 'kies' }, { at: 13, to: 15, art: 'holz' }, { at: 15, to: 19.9, art: 'laub' }, { at: 19.9, to: 21.999, art: 'pflaster' }],
    raender: [{ at: 0, to: 1, art: 'mauer' }, { at: 1, to: 4.9, art: 'holz' }, { at: 6, to: 6.86, art: 'steine' }, { at: 12.24, to: 12.95, art: 'steine' }, { at: 13, to: 15, art: 'tau' }, { at: 15, to: 19.9, art: 'palisade' }, { at: 20, to: 21.999, art: 'mauer' }],
    wellen: [{ at: 2, to: 3.9, h: .5, l: 22 }, { at: 17.1, to: 19.6, h: .55, l: 24 }],
    ramps: [{ at: 6.35, len: 9, h: 2.2 }, { at: 8.4, len: 10, h: 2.2 }, { at: 16.7, len: 10, h: 2.8 }, { at: 19.75, len: 9, h: 2 }],
    presses: [{ at: 5.2, side: -1, phase: 0 }, { at: 5.4, side: 1, phase: 1.5 }, { at: 5.6, side: 0, phase: 3 }, { at: 5.78, side: -1, phase: 2.2 }],
    trains: [{ at: 7.55, phase: 2, look: 'hunte', v: 13, period: 8 }],
    rollers: [{ at: 7.2, period: 4.6, phase: 0, look: 'erz' }, { at: 8.12, period: 4.4, phase: 1.4, look: 'erz' }, { at: 8.72, period: 4.6, phase: 2.8, look: 'erz' }, { at: 3.4, period: 5, phase: 1, look: 'fass', finale: 1 }, { at: 17.6, period: 4.8, phase: 2, look: 'fass', finale: 1 }],
    pads: [{ at: .4, d: 0 }, { at: 2.2, d: -3 }, { at: 4.6, d: 3 }, { at: 6.15, d: 0 }, { at: 8.2, d: 0 }, { at: 9.75, d: -4 }, { at: 12.2, d: 0 }, { at: 14.4, d: 3 }, { at: 16.45, d: 0 }, { at: 18.8, d: -3 }, { at: 20.35, d: 4 }, { at: 20.8, d: -4 }],
    boxes: [.75, 2.7, 4.2, 6.6, 8.55, 9.4, 11, 12.7, 14.7, 16.1, 18.3, 20.55, 21.5],
    stacks: [{ at: 1.5, d: -4 }, { at: 13.5, d: 4 }, { at: 15.5, d: -4 }, { at: 19.2, d: 4 }],
    oil: [{ at: 7.8, d: 3 }, { at: 9.2, d: -3 }, { at: 21.2, d: 3 }],
    abk: [],
  },
  {
    id: 'pilsum', name: 'Niedersachsen', ort: 'Leuchtturm Pilsum', info: 'Über den Deich und rund um den Leuchtturm', tip: 'Auf dem Deich schiebt dich der Rückenwind. Rund um den Leuchtturm geht es die gelb-rote Rampe hinauf, am Strand warten Bodenwellen und durch das alte Siel kommst du zurück in den Hafen. Achtung, Boßelkugeln!', shoulder: 3.5, runden: 3,
    weg: [g(120, 0, 10.5), k(90, 40, 1, 9.5), g(70, 3, 10), k(-90, 45, 5, 9.5), g(230, 6, 9.5), k(270, 42, 16, 8.5), g(110, 11, 9), f(267.2, 1, 11), k(-90, 50, 0, 10), f(128.1, 0, 11), k(-40, 60, 0, 10), k(80, 60, 0, 10), k(-40, 60, 0, 10), g(60, 0, 10), k(-90, 45, 0, 10), g(140, 0, 10), k(-90, 45, 0, 10.5)],
    bruecken: [{ at: 5.06, to: 7.3, look: 'holz', joch: 8 }],
    tunnels: [{ at: 13.06, to: 13.94, style: 'siel', h: 8.4, hill: .5 }],
    belag: [{ at: 0, to: 3, art: 'klinker' }, { at: 3, to: 5.06, art: 'deich' }, { at: 5.06, to: 7.3, art: 'leuchtturm' }, { at: 7.3, to: 7.42, art: 'deich' }, { at: 7.42, to: 13.06, art: 'strand' }, { at: 13.06, to: 16.999, art: 'klinker' }],
    raender: [{ at: 0, to: 1, art: 'mauer' }, { at: 1, to: 2.96, art: 'hecke' }, { at: 3, to: 5, art: 'holz' }, { at: 5.08, to: 7.29, art: 'tau' }, { at: 7.45, to: 13, art: 'palisade' }, { at: 14, to: 16.999, art: 'mauer' }],
    wellen: [{ at: 7.6, to: 8.95, h: .4, l: 24 }, { at: 10, to: 12.9, h: .55, l: 23 }],
    ramps: [{ at: 2.35, len: 9, h: 2.2 }, { at: 7.36, len: 11, h: 2.8 }, { at: 9.35, len: 9, h: 2.2 }, { at: 15.4, len: 9, h: 2 }],
    rollers: [{ at: 1.5, period: 5, phase: 0, look: 'bossel' }, { at: 4.78, period: 4.6, phase: 1.5, look: 'bossel' }, { at: 9.72, period: 4.8, phase: 2.4, look: 'bossel' }, { at: 11.5, period: 4.8, phase: .9, look: 'bossel' }, { at: 14.5, period: 5, phase: 2.2, look: 'bossel' }, { at: 3.5, period: 4.8, phase: 3, look: 'bossel', finale: 1 }, { at: 8.5, period: 4.8, phase: 1.1, look: 'bossel', finale: 1 }],
    belts: [{ at: 4.12, len: 132, d: 0, w: 9, v: 7, wann: -1, look: 'wind' }, { at: 4.12, len: 132, d: 0, w: 9, v: -4, wann: 1, look: 'wind' }, { at: 7.62, len: 84, d: 0, w: 10, v: 6, look: 'wind' }],
    pads: [{ at: .4, d: -3 }, { at: 2.12, d: 0 }, { at: 3.9, d: 3 }, { at: 5.35, d: -3 }, { at: 6.5, d: 0 }, { at: 7.22, d: 0 }, { at: 9.15, d: 0 }, { at: 10.9, d: 3 }, { at: 12.6, d: -3 }, { at: 14.1, d: 3 }, { at: 15.15, d: 0 }, { at: 16.5, d: -4 }],
    boxes: [.7, 1.85, 3.3, 5.6, 6.75, 8.2, 9.55, 11.15, 12.85, 15.75],
    stacks: [{ at: 1.2, d: 4 }, { at: 3.7, d: -4 }, { at: 8.8, d: 4 }, { at: 12.2, d: 4 }, { at: 16.2, d: 4 }],
    oil: [{ at: .85, d: -4 }, { at: 6.25, d: 3 }, { at: 14.75, d: -3 }],
    abk: [{ at: 7.88, d: -5.6, to: 9.1, d2: -4 }],
  },
];
export const ARENEN = TRACKS.map((_, i) => i).filter(i => TRACKS[i].arena);
// Fahrplan der Bahnübergänge, Gezeiten und Böen. Alles hängt nur an der Rennzeit, deshalb ist es überall gleich.
export const TRAIN = { period: 9, warn: 2.4, speed: 24, len: 17, from: -31, half: 1.7 };
export const TIDE = { period: 12, rise: 5.6, high: 7.2, fall: 10.6, dry: 11.8, safe: 3.4 };
export const WIND = { period: 7, force: 8.5 };
// Jedes Bundesland ist ein Cup mit drei Strecken an beliebten Orten. Ein Eintrag ist die Kennung einer Strecke oder der Name eines Ortes, der noch kommt.
export const CUPS = [
  ['Hamburg', 'hamburg', 'hamburg2', 'hamburg3'], ['Berlin', 'berlin', 'berlin2', 'berlin3'],
  ['Bayern', 'bayern', 'bayern2', 'bayern3'], ['Nordrhein-Westfalen', 'nrw2', 'nrw', 'nrw3'],
  ['Sachsen', 'dresden', 'bastei', 'denkmal'], ['Hessen', 'frankfurt', 'saalburg', 'wilhelmshoehe'], ['Baden-Württemberg', 'heidelberg', 'schwarzwald', 'stuttgart'], ['Schleswig-Holstein', 'sylt', 'Holstentor Lübeck', 'Kieler Förde'], ['Niedersachsen', 'pilsum', 'heide', 'harz'], ['Bremen'], ['Mecklenburg-Vorpommern'], ['Brandenburg'], ['Rheinland-Pfalz'], ['Saarland'], ['Thüringen'], ['Sachsen-Anhalt'],
].map(([name, ...orte]) => ({ name, land: 'Deutschland', places: orte.map(o => { const t = TRACKS.findIndex(q => q.id === o); return { name: t < 0 ? o : TRACKS[t].ort, track: t >= 0 && !TRACKS[t].soon ? t : -1 }; }) })).map(c => ({ ...c, tracks: c.places.map(p => p.track).filter(t => t >= 0) }));
// Als ganzer Cup fahrbar, sobald alle drei Orte fertig sind. Einzelne fertige Orte gehen immer
export const cupReady = i => !!CUPS[i] && CUPS[i].tracks.length === 3;

const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const mod = (a, n) => ((a % n) + n) % n;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Strecken aus Geraden und Kurven: g(Länge, Höhe am Ende, halbe Breite am Ende), k(Winkel in Grad, rechts positiv, Radius, Höhe, Breite).
// Fehlende Höhen und Breiten werden weich dazwischen gelegt. "at" zählt hier in Abschnitten. Pläne zeichnet werkzeug/strecke.mjs
export function linie(weg) {
  const F = .5, L = weg.map(e => Math.round(e.l / F)), n = L.reduce((a, b) => a + b, 0), kr = new Float64Array(n), E = [0];
  let o = 0; weg.forEach((e, i) => { kr.fill((e.w || 0) / L[i], o, o + L[i]); E.push(o += L[i]); });
  // Übergänge in die Kurven glätten, dann Richtung und Ort aufsummieren
  const R = 10, dreh = new Float64Array(n); let sum = 0; for (let i = -R; i <= R; i++) sum += kr[mod(i, n)]; for (let i = 0; i < n; i++) { dreh[i] = sum / (2 * R + 1); sum += kr[(i + R + 1) % n] - kr[mod(i - R, n)]; }
  let a = 0, x = 0, z = 0; const X = [], Z = []; for (let i = 0; i < n; i++) { X.push(x); Z.push(z); const m = a + dreh[i] / 2; x += Math.cos(m) * F; z += Math.sin(m) * F; a += dreh[i]; }
  // Den kleinen Rest bis zum Startpunkt auf die ganze Runde verteilen
  const weich = (key, std) => {
    const K = []; weg.forEach((e, i) => { if (e[key] !== undefined) K.push([E[i + 1], e[key]]); }); if (!K.length) return () => std; const m = K.length; if (m === 1) return () => K[0][1];
    const h = i => (K[(i + 1) % m][0] - K[i][0] + n) % n || n, D = i => (K[(i + 1) % m][1] - K[i][1]) / h(i), S = K.map((_, i) => { const p = D(mod(i - 1, m)), q = D(i); return p * q <= 0 ? 0 : 2 * p * q / (p + q); });
    return i => { let j = 0; while (j < m && K[j][0] <= i) j++; j = mod(j - 1, m); const l = h(j), u = mod(i - K[j][0], n) / l, v = K[j][1], w = K[(j + 1) % m][1]; return v + (w - v) * u * u * (3 - 2 * u) + l * (S[j] * u * (1 - u) ** 2 - S[(j + 1) % m] * u * u * (1 - u)); };
  };
  const Y = weich('y', 0), B = weich('b', 8.5);
  return { raw: X.map((v, i) => [v - x * i / n, Z[i] - z * i / n, Y(i), B(i)]), E, rest: [x, z], dreh: a };
}
export function buildTrack(index) {
  const def = TRACKS[index], P = def.pts, n = P?.length, SUB = 60, bau = def.weg && linie(def.weg), raw = bau ? bau.raw : [];
  if (P) for (let i = 0; i < n; i++) for (let j = 0; j < SUB; j++) {
    const q = [P[mod(i - 1, n)], P[i], P[(i + 1) % n], P[(i + 2) % n]], t = j / SUB;
    raw.push([0, 1, 2, 3].map(c => cr(q[0][c], q[1][c], q[2][c], q[3][c], t)));
  }
  const acc = [0];
  for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i + 1) % raw.length]; acc.push(acc[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = acc[raw.length], N = Math.round(total / DS), step = total / N;
  const x = [], z = [], y = [], hw = [], tx = [], tz = [], k = [];
  for (let i = 0, j = 0; i < N; i++) {
    const s = i * step; while (acc[j + 1] < s) j++;
    const f = (s - acc[j]) / (acc[j + 1] - acc[j]), a = raw[j], b = raw[(j + 1) % raw.length];
    x.push(a[0] + (b[0] - a[0]) * f); z.push(a[1] + (b[1] - a[1]) * f); y.push(a[2] + (b[2] - a[2]) * f); hw.push((a[3] + (b[3] - a[3]) * f) * (def.wide ?? 1.3));   // Platz für 24 Karts
  }
  for (let i = 0; i < N; i++) { const a = mod(i - 1, N), b = (i + 1) % N, l = Math.hypot(x[b] - x[a], z[b] - z[a]); tx.push((x[b] - x[a]) / l); tz.push((z[b] - z[a]) / l); }
  for (let i = 0; i < N; i++) { const a = mod(i - 2, N), b = (i + 2) % N; k.push(((tx[b] - tx[a]) * -tz[i] + (tz[b] - tz[a]) * tx[i]) / (4 * step)); }   // rechts positiv
  const at = bau ? u => { const m = bau.E.length - 1, j = Math.floor(u) % m, q = acc[bau.E[j]]; return mod(q + (acc[bau.E[j + 1]] - q) * (u - Math.floor(u)), total); } : u => { const i = Math.floor(u); return mod(acc[i % n * SUB] + (acc[(i % n) * SUB + SUB] - acc[i % n * SUB]) * (u - i), total); };
  // Bodenwellen: h Meter hoch, alle l Meter eine, an den Enden flach
  for (const w of def.wellen || []) { const a = at(w.at), L = mod(at(w.to) - a, total), z = Math.max(1, Math.round(L / w.l)); for (let i = 0; i < N; i++) { const u = mod(i * step - a, total); if (u < L) y[i] += w.h * (1 - Math.cos(u / L * z * 2 * Math.PI)) / 2; } }
  // Steilkurven: h ist die Querneigung (rechts höher ist positiv), an beiden Enden läuft sie auf r Metern aus
  const q = new Array(N).fill(0); for (const w of def.neigung || []) { const a = at(w.at), L = mod(at(w.to) - a, total), R = w.r ?? 25; for (let i = 0; i < N; i++) { const u = mod(i * step - a, total); if (u < L) { const v = clamp(Math.min(u, L - u) / R, 0, 1); q[i] += w.h * v * v * (3 - 2 * v); } } }
  for (let i = 0; i < N; i++) y[i] += Math.abs(q[i]) * (hw[i] + def.shoulder);   // die Innenkante bleibt unten
  const T = { def, index, N, step, len: total, x, y, z, hw, tx, tz, k, q, shoulder: def.shoulder };
  T.ramps = (def.ramps || []).map(r => ({ s: at(r.at), len: r.len, h: r.h, from: r.from ?? -99, to: r.to ?? 99 }));
  T.pads = (def.pads || []).map(p => ({ s: at(p.at), d: p.d * 1.3, len: 6, w: 2.2 }));
  T.stacks = (def.stacks || []).map(p => ({ s: at(p.at), d: p.d * 1.3, r: 1.5 }));
  T.oil = (def.oil || []).map(p => ({ s: at(p.at), d: p.d * 1.3, r: 1.9 }));
  T.rollers = (def.rollers || []).map(p => ({ s: at(p.at), period: p.period, phase: p.phase, r: 1.5, amp: 10, look: p.look, finale: p.finale ? 1 : 0, pendel: p.look === 'pendel' ? 1 : 0 }));
  T.presses = (def.presses || []).map(p => ({ s: at(p.at), side: p.side, phase: p.phase, half: 3.2, ...(p.hub ? { h: p.hub } : {}) }));   // hub: kurzer Hammer im Stollen, so hoch hebt er
  T.trains = (def.trains || []).map(p => ({ s: at(p.at), phase: p.phase, look: p.look, ...(p.v ? { v: p.v, period: p.period } : {}) }));   // v und period: eigenes Tempo, zum Beispiel für die Schnuckenherde
  T.belts = (def.belts || []).map(p => ({ s: at(p.at), len: p.len, d: p.d, w: p.w ?? 3.4, v: p.v, finale: p.wann > 0 ? 1 : 0, vorher: p.wann < 0 ? 1 : 0, ...(p.look ? { look: p.look } : {}) }));   // wann: 1 nur in der letzten Runde, -1 nur davor
  T.felsen = (def.felsen || []).map(p => ({ s: at(p.at), d: p.d * 1.3, r: 2.6, phase: p.phase, finale: p.finale ? 1 : 0 }));
  T.geysire = (def.geysire || []).map(p => ({ s: at(p.at), d: p.d * 1.3, r: 2.4, phase: p.phase, finale: p.finale ? 1 : 0 }));
  T.inseln = (def.inseln || []).map(p => ({ s: at(p.at), d: p.d, r: p.r }));   // Verkehrsinseln: links oder rechts vorbei
  T.grate = (def.grate || []).map(p => ({ ...p, s: at(p.at), len: mod(at(p.to) - at(p.at), total) }));   // Trennwände: d ist die Mitte, w die halbe Dicke. Links und rechts davon führt je ein eigener Weg
  T.gears = (def.gears || []).map(p => ({ s: at(p.at), d: p.d, r: p.r, w: p.w }));
  T.tides = (def.tides || []).map(p => ({ s: at(p.at), len: p.len, phase: p.phase }));
  T.winds = (def.winds || []).map(p => ({ s: at(p.at), len: p.len, side: p.side, phase: p.phase }));
  // Abschnitte mit eigenem Belag oder Dach. under: unter Wasser, sonst Fahrt auf den Wellen. eis: Glatteis
  const span = z => { const s = at(z.at); return { ...z, s, len: mod(at(z.to) - s, total) }; };
  T.waters = (def.waters || []).map(span); T.eis = (def.eis || []).map(span); T.belag = (def.belag || []).map(span); T.raender = (def.raender || []).map(span); T.tunnels = (def.tunnels || []).map(z => ({ h: 7.5, ...span(z) }));
  // Brücken über die eigene Strecke. oben merkt sich, welche Punkte in der Luft liegen
  T.bruecken = (def.bruecken || []).map(span); T.oben = T.bruecken.length ? new Uint8Array(N) : null; for (const z of T.bruecken) for (let i = 0; i < N; i++) { const u = mod(i * step - z.s, total); if (u < z.len) T.oben[i] = 1; }
  // Kreuzung auf gleicher Höhe: [Abschnitt a, Abschnitt b] suchen den Schnittpunkt der eigenen Fahrbahn
  if (def.kreuz) { const [a, b] = def.kreuz.map(u => [Math.round(at(u) / step), Math.round(at(u + .999) / step)]); let m = 1e9; for (let i = a[0]; i < a[1]; i++) for (let j = b[0]; j < b[1]; j++) { const d = (x[i] - x[j]) ** 2 + (z[i] - z[j]) ** 2; if (d < m) { m = d; T.kreuz = [{ s: i * step, w: hw[j] }, { s: j * step, w: hw[i] }]; } } }
  T.gap = null;
  // Arena: freier Kreis in der Mitte und feste Plätze für die Lebkuchenherzen, drei Ringe gegeneinander versetzt
T.herzen = [];
  if (def.arena) { T.arena = true; T.innen = PLATZ_R - PLATZ_W - def.shoulder; T.aussen = PLATZ_R + PLATZ_W; T.herzen = [[19, 10], [0, 14], [-19, 18]].flatMap(([d, n], j) => Array.from({ length: n }, (_, i) => ({ s: (i + .25 + j * .5) / n * total, d }))); }
  if (def.gap) {
    const s0 = at(def.gap.at); T.gap = { s0, s1: s0 + def.gap.len, split: 1.5, grab: 9 };
    T.ramps.push({ s: s0 - def.gap.ramp.len, len: def.gap.ramp.len, h: def.gap.ramp.h, from: 2, to: 99 });
  }
  // Abkürzungen: eine goldene Schanze am Rand, die nur mit Schub trägt. finale: öffnet erst in der letzten Runde, dann für alle
  T.abk = (def.abk || []).map(a => { const s0 = at(a.at), s1 = at(a.to), d0 = a.d * 1.3, d1 = a.d2 * 1.3, p = place(T, s0, d0), q = place(T, s1, d1), weit = Math.hypot(q.x - p.x, q.z - p.z); return { s0, s1, d0, d1, finale: !!a.finale, x: p.x, y: p.y, z: p.z, x1: q.x, y1: q.y, z1: q.z, dauer: weit / 34, hoch: 4 + weit * .08 }; });
  T.boxes = [];
  for (const u of def.boxes) { if (u.d) { for (const d of u.d) T.boxes.push({ s: at(u.at), d }); continue; } const s = at(u), w = sample(T, s).hw; for (let i = 0; i < 7; i++) T.boxes.push({ s, d: (i - 3) * (w * .27) }); }
  for (const o of [...T.pads, ...T.stacks, ...T.oil, ...T.inseln, ...T.gears, ...T.felsen, ...T.geysire, ...T.boxes, ...T.herzen]) { const p = place(T, o.s, o.d); o.x = p.x; o.z = p.z; o.y = ground(T, o.s, o.d); }
  return T;
}

// Trennwand an der Stelle s: Mitte d und halbe Dicke w, vorn und hinten abgerundet. null, wo keine steht
export function gratAn(T, s) {
  for (const g of T.grate || []) { const u = mod(s - g.s, T.len); if (u > g.len) continue; const n = clamp(Math.min(u, g.len - u) / 9, 0, 1); return { g, u, d: g.d, w: g.w * Math.sqrt(1 - (1 - n) ** 2) }; } return null;
}
// Punkt, Richtung und Breite an Stelle s
export function sample(T, s) {
  const u = mod(s, T.len) / T.step, i = Math.floor(u) % T.N, j = (i + 1) % T.N, f = u - Math.floor(u);
  let tx = T.tx[i] + (T.tx[j] - T.tx[i]) * f, tz = T.tz[i] + (T.tz[j] - T.tz[i]) * f; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  return { x: T.x[i] + (T.x[j] - T.x[i]) * f, y: T.y[i] + (T.y[j] - T.y[i]) * f, z: T.z[i] + (T.z[j] - T.z[i]) * f, hw: T.hw[i] + (T.hw[j] - T.hw[i]) * f, tx, tz, k: T.k[i], q: T.q[i] + (T.q[j] - T.q[i]) * f };
}
export const hang = (T, p, d) => p.q ? p.q * clamp(d, -p.hw - T.shoulder - 1, p.hw + T.shoulder + 1) : 0;
export function place(T, s, d) { const p = sample(T, s); return { x: p.x - p.tz * d, y: p.y + hang(T, p, d), z: p.z + p.tx * d, yaw: Math.atan2(p.tx, p.tz) }; }

// Nächste Stelle auf der Strecke, gesucht nur in der Nähe der bisherigen
export function project(T, x, z, sOld) {
  let i = Math.round(mod(sOld, T.len) / T.step) % T.N;
  const D = j => (T.x[j] - x) ** 2 + (T.z[j] - z) ** 2;
  let best = D(i);
  for (let c = 0; c < 60; c++) {
    const a = (i + 1) % T.N, b = (i + T.N - 1) % T.N, da = D(a), db = D(b);
    if (da < best && da <= db) { best = da; i = a; } else if (db < best) { best = db; i = b; } else break;
  }
  const along = (x - T.x[i]) * T.tx[i] + (z - T.z[i]) * T.tz[i], d0 = (x - T.x[i]) * -T.tz[i] + (z - T.z[i]) * T.tx[i];
  const s = i * T.step + clamp(along / Math.max(.3, 1 - T.k[i] * d0), -T.step * .75, T.step * .75), p = sample(T, s);
  return { s: mod(s, T.len), d: (x - p.x) * -p.tz + (z - p.z) * p.tx, p };
}
export const VOID = -1000;
export const inGap = (T, s) => !!T.gap && mod(s - T.gap.s0, T.len) < T.gap.s1 - T.gap.s0;
export function ground(T, s, d, p = sample(T, s)) {
  if (inGap(T, s)) return VOID;
  let h = p.y + hang(T, p, d);
  for (const r of T.ramps) { const q = mod(s - r.s, T.len); if (q < r.len && d > r.from && d < r.to) h += r.h * (q / r.len); }
  return h;
}
// 0 = Presse oben, 1 = unten
export function pressDown(pr, t) {
  const c = mod(t + pr.phase, PRESS.period);
  if (c < PRESS.slam) return 0; if (c < PRESS.down) return (c - PRESS.slam) / (PRESS.down - PRESS.slam);
  if (c < PRESS.up) return 1; return 1 - (c - PRESS.up) / (PRESS.period - PRESS.up);
}
export const pressWarn = (pr, t) => { const c = mod(t + pr.phase, PRESS.period); return c > PRESS.warn && c < PRESS.up; };
export const pressHits = (pr, d) => pr.side === 0 || d * pr.side > -.4;
export const PENDEL = { hoch: 13, lang: 11.5 };
export const rollerD = (r, t) => { const c = mod(t + r.phase, r.period) / r.period; return r.pendel ? r.amp * Math.sin(c * 2 * Math.PI) : r.amp * (c < .5 ? 4 * c - 1 : 3 - 4 * c); };
// Spitze des Zuges quer zur Strecke in Metern. Der Zug fährt immer von links nach rechts
export const trainD = (tr, t) => TRAIN.from + (mod(t + tr.phase, tr.period ?? TRAIN.period) - TRAIN.warn) * (tr.v ?? TRAIN.speed);
export const trainWarn = (tr, t) => trainD(tr, t) - TRAIN.len < 13;
// Wasserstand 0 bis 1 und Stärke der Böe 0 bis 1
export function tideAt(td, t) { const c = mod(t + td.phase, TIDE.period); return c < TIDE.rise ? 0 : c < TIDE.high ? (c - TIDE.rise) / (TIDE.high - TIDE.rise) : c < TIDE.fall ? 1 : c < TIDE.dry ? 1 - (c - TIDE.fall) / (TIDE.dry - TIDE.fall) : 0; }
export const gust = (w, t) => clamp(Math.sin((t + w.phase) / WIND.period * 2 * Math.PI) * 1.6, 0, 1);
// Wellen auf Wasserabschnitten: Höhe über der ruhigen Oberfläche, am Anfang und Ende des Abschnitts flach
export const zone = (list, T, s) => { for (const z of list) if (mod(s - z.s, T.len) < z.len) return z; return null; };
export const waveH = (u, d, t) => .55 * Math.sin(u * .27 - t * 2.1 + d * .09) + .22 * Math.sin(u * .61 + d * .33 - t * 2.9);
export function surf(T, s, d, t) { const z = zone(T.waters, T, s); if (!z || z.under) return 0; const u = mod(s - z.s, T.len); return waveH(u, d, t) * clamp(Math.min(u, z.len - u) / 14, 0, 1); }
export const within = (T, z, s) => mod(s - z.s, T.len) < z.len;
