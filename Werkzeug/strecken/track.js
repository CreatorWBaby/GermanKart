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
    id: 'hamburg', name: 'Hamburg', ort: 'Hafen und Speicherstadt', info: 'Kran, Elbe und Speicher', tip: 'Links hebt dich der Kran über die Elbe, rechts springst du mit Schub. Danach geht es durch und über das Wasser!', shoulder: 4,
    pts: [[0, 0, 0, 9], [80, 0, 0, 9], [152, -10, 3, 8.5], [208, -50, 7, 8.5], [216, -118, 11, 8.5], [168, -170, 14, 9], [96, -186, 14, 10], [16, -194, 14, 10], [-60, -198, 13, 9], [-125, -200, 8, 9], [-185, -206, 0, 9], [-240, -212, -7, 10], [-295, -212, -8.5, 10], [-345, -216, -4.5, 11], [-400, -214, -2.5, 12], [-452, -190, -2.5, 12], [-474, -140, -1.6, 10], [-456, -84, 0, 8.5], [-405, -44, 0, 8.5], [-345, -34, 0, 8.5], [-280, -44, 0, 8.5], [-222, -30, 0, 8.5], [-165, -6, 0, 8.5], [-115, 0, 0, 8.5], [-60, 0, 0, 9]],
    waters: [{ at: 10.55, to: 12.95, under: 1 }, { at: 13.45, to: 15.75 }],
    tunnels: [{ at: 18.75, to: 20.1, style: 'speicher', h: 8 }, { at: 20.55, to: 21.5, style: 'speicher', h: 8 }],
    ramps: [{ at: 1.4, len: 8, h: 2 }],
    pads: [{ at: 0.6, d: -3 }, { at: 6.05, d: 5.5 }, { at: 11.6, d: 0 }, { at: 14.2, d: -5 }, { at: 19.6, d: 3 }],
    boxes: [1, 3.5, 5.25, 8.6, 12.2, 15, 17.3, 20.4, 22.6],
    gap: { at: 6.62, len: 30, ramp: { len: 10, h: 3.6 } },
    stacks: [{ at: 4.5, d: 4 }, { at: 16.8, d: -5 }, { at: 20.1, d: -4 }],
    oil: [{ at: 2.6, d: 3 }, { at: 21.1, d: 3 }],
  },
  {
    id: 'berlin', name: 'Berlin', ort: 'Brandenburger Tor und Spree', info: 'Brandenburger Tor und Museumsinsel', tip: 'Durch das Tor, um die Siegessäule und über die Spree. Die Schanze am Ufer bringt dich weit aufs Wasser!', shoulder: 4.5,
    pts: [[0, 0, 0, 9], [80, 0, 0, 9], [160, 2, 0, 9], [226, 34, 0, 9], [246, 100, 1, 8.5], [206, 156, 3, 8.5], [140, 150, 4, 8.5], [82, 126, 3, 8.5], [28, 160, 2, 8.5], [32, 228, 1.4, 9], [82, 274, 1, 9.5], [84, 338, -1.8, 11], [28, 372, -1.8, 12], [-42, 358, -1.8, 12], [-104, 322, -1.8, 12], [-172, 330, -1.8, 11], [-234, 302, -.3, 9], [-258, 238, 3.5, 8.5], [-228, 180, 7, 8.5], [-172, 150, 8, 8.5], [-146, 98, 5, 8.5], [-160, 42, 2, 8.5], [-116, 6, .4, 8.5], [-58, 0, 0, 9]],
    waters: [{ at: 10.9, to: 15.75 }],
    ramps: [{ at: 1.55, len: 9, h: 2.4 }, { at: 10.35, len: 9, h: 2.6 }, { at: 19.7, len: 8, h: 2.2, from: -5, to: 5 }],
    pads: [{ at: .35, d: -3 }, { at: 6.4, d: 0 }, { at: 12.5, d: 5 }, { at: 14.4, d: -5 }, { at: 18.3, d: 3 }],
    boxes: [1.15, 3.5, 5.4, 8.6, 12, 14, 16.4, 18.7, 21.4],
    stacks: [{ at: 4.6, d: 4.5 }, { at: 7.4, d: -4.5 }, { at: 13.5, d: 0 }, { at: 20.4, d: 4 }],
    oil: [{ at: 3.1, d: 3.5 }, { at: 9.3, d: -4 }, { at: 17.4, d: 3 }],
  },
  {
    id: 'bayern', name: 'Bayern', ort: 'Schloss Neuschwanstein', info: 'Festsaal, Marienbrücke und Alpsee', tip: 'In den Serpentinen lohnt sich Driften. Oben geht es durch den Festsaal und über die Marienbrücke, dann kreist du unter ihr hindurch.', shoulder: 4,
    weg: [g(120, 0, 9), k(-90, 32, 2, 8.5), g(44, 5), k(-90, 24, 7), g(66, 11), k(180, 21, 13, 8), g(72, 17), k(-180, 21, 19, 8), g(78, 23), k(180, 21, 25, 8), g(34, 26), k(-90, 22, 26, 8.5), g(76, 26, 9), k(-90, 26, 26, 8.5), g(168, 26), k(270, 27, 17, 8), g(62, 14, 8.5), k(90, 20, 12.4, 8), g(38, 11), k(-180, 21, 9.5, 8), g(38, 8.6), k(90, 20, 7.6), g(40, 6.4, 8.5), k(90, 26, 5), f(50, 4), k(-90, 30, 3), f(50, 1.4), k(-90, 50, 0, 9), g(80, 0, 9)],
    bruecken: [{ at: 14.55, to: 15.2, look: 'stein' }],
    tunnels: [{ at: 12.1, to: 12.9, style: 'schloss', h: 9.5 }],
    ramps: [{ at: 4.35, len: 9, h: 2.2 }, { at: 16.4, len: 9, h: 2.4 }, { at: 26.3, len: 8, h: 2 }],
    pads: [{ at: .4, d: 3 }, { at: 6.5, d: -3 }, { at: 12.93, d: 0 }, { at: 16.15, d: 0 }, { at: 24.4, d: 3 }, { at: 28.3, d: -4 }],
    boxes: [.75, 2.5, 4.6, 6.6, 8.3, 10.5, 12.5, 14.3, 16.7, 20.5, 24.6, 26.7, 28.5],
    stacks: [{ at: 4.7, d: -4 }, { at: 8.15, d: 4 }, { at: 14.25, d: 4 }, { at: 18.5, d: -4 }, { at: 26.6, d: -4 }],
    rollers: [{ at: 2.5, period: 5, phase: 0 }, { at: 6.7, period: 4.4, phase: 1 }, { at: 10.5, period: 4.8, phase: 2 }, { at: 20.8, period: 4.6, phase: 3 }],
    oil: [{ at: 1.5, d: 3 }, { at: 14.8, d: -3.5 }, { at: 22.5, d: -3 }, { at: 28.6, d: 3 }],
    abk: [{ at: 8.65, d: -5.6, to: 10.35, d2: -4 }, { at: 4.65, d: 5.6, to: 6.3, d2: 4, finale: 1 }],
  },
  {
    id: 'nrw', name: 'Nordrhein-Westfalen', ort: 'Zeche Zollverein', info: 'Förderturm, Kokerei und Stollen', tip: 'Im Stollen schlagen die Hämmer im Takt. Achte auf die Lichter!', shoulder: 4,
    weg: [{ ...g(260.8, 0, 9), frei: true }, k(90, 26, 0, 8.5), g(60, 0), k(90, 26), g(30), k(-90, 22, -2), g(60, -6), k(90, 22, -6), g(90, -6, 8.5), k(90, 40, -4), g(40, 0), k(-90, 26, 4), g(30, 6), k(90, 26, 4), { ...g(57.8, 1), frei: true }, k(90, 26, 0, 9)],
    tunnels: [{ at: 6.3, to: 8.8, style: 'stollen', h: 9 }],
    ramps: [{ at: 10.3, len: 9, h: 2.2 }],
    pads: [{ at: .45, d: 3 }, { at: 4.3, d: 0 }, { at: 9.4, d: -3 }, { at: 14.3, d: 0 }],
    boxes: [.6, 2.4, 4.6, 6.6, 8.5, 10.6, 12.4, 14.6],
    presses: [{ at: 8.2, side: -1, phase: 0 }, { at: 8.55, side: 1, phase: 2.3 }, { at: 12.6, side: 0, phase: 1.2 }],
    belts: [{ at: .55, len: 26, d: -5, v: 9 }, { at: .72, len: 26, d: 5, v: -6 }],
    stacks: [{ at: 2.6, d: -4 }, { at: 9.8, d: 4 }, { at: 14.7, d: -4 }],
    oil: [{ at: 4.7, d: 3 }, { at: 11.4, d: -3 }],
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
    id: 'heidelberg', name: 'Baden-Württemberg', ort: 'Heidelberger Schloss', info: 'Alte Brücke, Neckar und Schlossruine', tip: 'Über die Alte Brücke, durch den Neckar und hinauf zum Schloss. In der letzten Runde rollen dort die Weinfässer!', shoulder: 4,
    weg: [g(130, 0, 9), k(90, 30, 1.5, 8.5), g(75, 6.5), g(75, 2), k(90, 32, 1), g(90, 0, 9), k(45, 45, -1.5, 9.5), g(40, -2.5, 10), k(-45, 60, -2.5, 10), f(150.2, -2.5, 10), k(90, 45, -2.5, 10), f(142.1, 0, 9), k(90, 26, 3, 8.5), g(86, 9), k(-180, 22, 13, 8), g(86, 18, 8.5), k(180, 22, 22, 8), g(80, 26, 9), g(110, 28, 9), g(60, 27, 8.5), k(90, 30, 23, 8.5), g(44, 17), k(90, 26, 12), g(70, 7), k(-180, 24, 1, 8.5), g(50, 0, 9)],
    waters: [{ at: 7.1, to: 11.45 }],
    tunnels: [{ at: 19.12, to: 19.88, style: 'fass', h: 9 }],
    bruecken: [{ at: 2.05, to: 3.9, look: 'stein' }],
    ramps: [{ at: 5.84, len: 9, h: 2.2 }, { at: 21.3, len: 9, h: 2.4 }],
    pads: [{ at: .5, d: 3 }, { at: 3.7, d: -3 }, { at: 5.6, d: 0 }, { at: 9.3, d: -5 }, { at: 13.2, d: 3 }, { at: 17.55, d: -3 }, { at: 21.1, d: 0 }, { at: 23.4, d: 3 }],
    boxes: [.65, 2.9, 5.3, 8.5, 10.6, 11.7, 13.5, 15.6, 17.7, 19.5, 21.75, 23.55, 25.2],
    stacks: [{ at: 5.35, d: 4 }, { at: 13.75, d: -4 }, { at: 17.35, d: 4 }, { at: 23.65, d: -4 }],
    oil: [{ at: 3.35, d: 3 }, { at: 15.85, d: -3 }],
    rollers: [{ at: 18.2, period: 5, phase: 0 }, { at: 18.75, period: 4.6, phase: 1.5, finale: 1 }, { at: 19.5, period: 5.2, phase: 3, finale: 1 }, { at: 23.2, period: 4.8, phase: 2, finale: 1 }],
    abk: [{ at: 15.3, d: 5.6, to: 17.2, d2: -4 }],
  },
  {
    id: 'schwarzwald', name: 'Baden-Württemberg', ort: 'Schwarzwald und Titisee', info: 'Titisee, Uhrwerk und Viadukt', tip: 'Im Uhrwerk drehen dich die Zahnräder mit, und die Pendel schwingen quer über die Straße. Schlägt die letzte Runde, schwingen alle!', shoulder: 4,
    weg: [g(120, 0, 9), k(-90, 32, 0, 9), g(60, -2.5, 10), k(-60, 60, -2.5, 10), g(40, -2.5, 10), k(-70, 50, -2.5, 10), g(80, 0, 9), k(70, 40, 3, 8.5), k(-120, 32, 8, 8), g(140, 14, 8.5), k(90, 30, 17), g(60, 20), k(-180, 26, 23, 8.5), g(120, 24, 9.5), k(90, 28, 26, 8.5), g(50, 29), k(-90, 32, 31), f(138.7, 31, 9), k(-90, 34, 27, 8.5), f(143.9, 17), k(-90, 28, 15), g(150, 6), k(180, 25, 1, 8.5), g(40, 0, 9)],
    waters: [{ at: 2.6, to: 6.3 }],
    tunnels: [{ at: 13.3, to: 13.95, style: 'uhrwerk', h: 14 }],
    bruecken: [{ at: 17.05, to: 17.95, look: 'stein' }],
    ramps: [{ at: 2.2, len: 9, h: 2.2 }, { at: 19.3, len: 9, h: 2.4 }],
    pads: [{ at: .5, d: -3 }, { at: 2.05, d: 0 }, { at: 4.5, d: 5 }, { at: 9.2, d: 3 }, { at: 11.2, d: -3.5 }, { at: 17.2, d: 3 }, { at: 19.12, d: 0 }, { at: 21.3, d: -3 }],
    boxes: [.7, 2.9, 4.6, 6.7, 9.6, 11.65, 13.18, 15.5, 17.5, 19.8, 21.5, 23.3],
    stacks: [{ at: 9.4, d: -4 }, { at: 11.8, d: 4 }, { at: 21.7, d: 4 }],
    oil: [{ at: 9.8, d: 3 }, { at: 17.7, d: -3 }],
    gears: [{ at: 13.42, d: -3.6, r: 4.8, w: 1.2 }, { at: 13.6, d: 3.6, r: 4.8, w: -1.3 }, { at: 13.83, d: -3.2, r: 5, w: 1.3 }],
    rollers: [{ at: 13.51, period: 4.6, phase: 0, look: 'pendel' }, { at: 13.72, period: 4.2, phase: 1.4, look: 'pendel' }, { at: .82, period: 4.6, phase: 2, look: 'pendel', finale: 1 }, { at: 11.45, period: 4.4, phase: .6, look: 'pendel', finale: 1 }, { at: 21.1, period: 4.8, phase: 3, look: 'pendel', finale: 1 }],
    abk: [{ at: 11.32, d: -5.6, to: 13.06, d2: -4 }],
  },
  {
    id: 'stuttgart', name: 'Baden-Württemberg', ort: 'Stuttgarter Fernsehturm', info: 'Schlossplatz, Weinberge und Fernsehturm', tip: 'Durch die Weinberge hinauf und in der Spirale um den Fernsehturm. In der letzten Runde öffnet sich oben der Absprung ins Tal!', shoulder: 4,
    weg: [g(90, 0, 9.5), k(24, 80, 0, 9.5), k(-48, 80), k(24, 80, 0, 9.5), f(77.9, 0, 9.5), k(-90, 30, 1, 8.5), g(110, 3), k(-90, 30, 5), g(70, 9), k(180, 22, 13, 8), g(90, 18, 8.5), k(-180, 22, 22, 8), g(200, 27, 8.5), k(-270, 36, 38, 8.5), g(90, 38), k(-90, 32, 36), g(120, 28, 9), k(-90, 34, 23, 8.5), g(70, 17), k(60, 40, 13), k(-120, 40, 8), k(60, 40, 4), f(69.2, 0, 9), k(-90, 32, 0, 9)],
    bruecken: [{ at: 13.7, to: 14.6, look: 'stein' }],
    tunnels: [{ at: 18.35, to: 18.95, style: 'fels', h: 8.5 }],
    trains: [{ at: 10.5, phase: 1, look: 'zahnrad' }],
    ramps: [{ at: 6.5, len: 9, h: 2.2 }, { at: 16.5, len: 9, h: 2.4 }, { at: 22.4, len: 8, h: 2 }],
    pads: [{ at: .4, d: 3 }, { at: 3.2, d: -3 }, { at: 6.3, d: 0 }, { at: 8.4, d: -3 }, { at: 12.3, d: 3 }, { at: 16.3, d: 0 }, { at: 22.15, d: 3 }],
    boxes: [.7, 2.5, 4.6, 6.8, 8.6, 10.25, 12.2, 12.75, 14.75, 16.75, 18.6, 20.5, 22.75],
    stacks: [{ at: 1.5, d: 4 }, { at: 6.15, d: -4 }, { at: 12.5, d: -4 }, { at: 16.2, d: 4 }],
    oil: [{ at: 8.7, d: 3 }, { at: 12.9, d: 3 }, { at: 22.6, d: -3 }],
    rollers: [{ at: 12.62, period: 5, phase: 0 }],
    abk: [{ at: 14.72, d: -5.6, to: 18.1, d2: -3, finale: 1 }],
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
    id: 'hamburg2', name: 'Hamburg', ort: 'Landungsbrücken', info: 'Alter Elbtunnel und Werft', tip: 'Über die Elbe rutscht dein Kart, also früh einlenken. Zurück geht es tief unter dem Fluss durch den Elbtunnel.', shoulder: 4,
    pts: [[0, 0, 0, 9], [80, 0, 0, 9], [160, -2, 0, 9], [226, -30, 0, 9], [256, -86, -1.2, 10], [250, -146, -2.5, 12], [206, -190, -2.5, 12], [146, -186, -2.5, 12], [92, -204, -2.5, 12], [76, -256, -2.4, 11], [62, -312, -.4, 9], [20, -352, 1, 8.5], [-44, -362, 5, 8.5], [-108, -350, 8, 8.5], [-168, -362, 5, 8.5], [-226, -348, 0, 8.5], [-262, -300, -6.5, 8.5], [-256, -236, -13, 8.5], [-262, -170, -14.5, 8.5], [-252, -104, -12, 8.5], [-232, -44, -6, 8.5], [-186, -7, -.8, 8.5], [-122, 0, 0, 8.5], [-60, 0, 0, 9]],
    waters: [{ at: 4.35, to: 9.6 }],
    tunnels: [{ at: 15.75, to: 20.55, style: 'elbe', h: 7.6 }],
    ramps: [{ at: 1.5, len: 9, h: 2.4 }, { at: 13.35, len: 9, h: 2.6 }],
    pads: [{ at: .4, d: 3 }, { at: 7, d: 5 }, { at: 8.6, d: -5 }, { at: 12, d: 0 }, { at: 19.2, d: -3.5 }],
    boxes: [1.15, 3.2, 6, 8.1, 11.2, 14.6, 17.6, 19.8, 22.2],
    stacks: [{ at: 2.6, d: -4.5 }, { at: 6.6, d: 0 }, { at: 17, d: 4 }, { at: 18.6, d: -4 }],
    oil: [{ at: 11.7, d: 3.5 }, { at: 18.1, d: 3 }],
  },
  {
    id: 'hamburg3', name: 'Hamburg', ort: 'Reeperbahn bei Nacht', info: 'Lichter, Hamburger Dom und S-Bahn', tip: 'Im Bahnhof unter der Erde kreuzt ein Zug die Straße. Blinkt das Licht, brems lieber ab!', shoulder: 4.5,
    pts: [[0, 0, 0, 9], [90, 0, 0, 9], [180, -4, 0, 9], [240, -40, 1, 8.5], [246, -104, 3, 8.5], [198, -146, 5, 8.5], [130, -136, 5, 8.5], [76, -164, 4, 8.5], [70, -222, 2, 8.5], [24, -266, 0, 9], [-44, -266, -.3, 10], [-104, -232, -1.8, 11], [-156, -198, -1.8, 12], [-216, -202, -1.8, 11], [-268, -168, -.4, 9], [-290, -108, 0, 8.5], [-300, -50, -5, 8.5], [-268, -2, -10, 8.5], [-206, 8, -10.4, 9], [-146, 2, -5.8, 8.5], [-92, 0, -.8, 8.5], [-46, 0, 0, 9]],
    waters: [{ at: 10.75, to: 13.5 }],
    tunnels: [{ at: 15.75, to: 17.1, style: 'ubahn', h: 7.4 }, { at: 17.1, to: 18.35, style: 'halle', h: 9, name: 'Reeperbahn' }, { at: 18.35, to: 19.55, style: 'ubahn', h: 7.4 }],
    trains: [{ at: 18.6, phase: 0, look: 'metro' }],
    ramps: [{ at: 6.3, len: 9, h: 2.6 }, { at: 9.7, len: 8, h: 2.2, from: -5, to: 5 }],
    pads: [{ at: .45, d: -3 }, { at: 4.4, d: 0 }, { at: 12.4, d: 5 }, { at: 16.4, d: 3 }],
    boxes: [1.2, 3.5, 5.6, 8.4, 11.6, 14.4, 17.3, 19.7],
    stacks: [{ at: 2.5, d: 4.5 }, { at: 8, d: -4 }, { at: 15.2, d: 3.5 }],
    oil: [{ at: 7.3, d: 3 }, { at: 14.9, d: -3 }],
  },
  {
    id: 'berlin2', name: 'Berlin', ort: 'Alexanderplatz und U-Bahn', info: 'Fernsehturm, Weltzeituhr und U-Bahn', tip: 'Runter in die U-Bahn! Im Bahnhof kreuzt ein Zug die Straße, und die Bahnsteige sind enger, als sie aussehen.', shoulder: 4.5,
    pts: [[0, 0, 0, 9], [80, 0, 0, 9], [156, 6, 0, 9], [222, 40, 0, 9], [290, 60, 0, 9], [350, 34, 0, 9], [372, -28, 0, 9], [342, -86, -.2, 8.5], [284, -106, -4, 8.5], [222, -98, -8.6, 8.5], [160, -112, -10.2, 8.5], [96, -112, -10.4, 9], [32, -112, -10.4, 9], [-28, -138, -10.4, 8.5], [-92, -136, -10.4, 9], [-152, -108, -7.6, 8.5], [-208, -78, -2, 8.5], [-262, -42, 2, 8.5], [-274, 22, 4, 8.5], [-226, 64, 4, 8.5], [-164, 56, 2.5, 8.5], [-116, 14, .6, 8.5], [-60, 0, 0, 9]],
    tunnels: [{ at: 8.6, to: 10.6, style: 'ubahn', h: 7.4 }, { at: 10.6, to: 12.1, style: 'alex', h: 9, name: 'Alexanderplatz' }, { at: 12.1, to: 13.6, style: 'ubahn', h: 7.4 }, { at: 13.6, to: 14.5, style: 'kloster', h: 8.6, name: 'Klosterstraße' }, { at: 14.5, to: 15.5, style: 'ubahn', h: 7.4 }],
    trains: [{ at: 12.9, phase: 0, look: 'metro' }],
    ramps: [{ at: 2.6, len: 9, h: 2.4 }, { at: 18.45, len: 9, h: 2.6 }],
    pads: [{ at: .4, d: 3 }, { at: 4.7, d: 0 }, { at: 9.7, d: -3 }, { at: 15.7, d: 0 }, { at: 20.5, d: -4 }],
    boxes: [1.2, 3.6, 5.5, 7.5, 9.3, 11.3, 14, 16.4, 19.4, 21.4],
    stacks: [{ at: 4.2, d: -5 }, { at: 6.5, d: 4 }, { at: 11.8, d: 0 }, { at: 17.3, d: 4 }],
    oil: [{ at: 5.9, d: -3.5 }, { at: 10.2, d: 3 }, { at: 20, d: 3.5 }],
  },
  {
    id: 'berlin3', name: 'Berlin', ort: 'Olympiastadion und Grunewald', info: 'Stadion, Teufelsberg und Havel', tip: 'Vom Teufelsberg springst du hinunter zur Havel. Unter Wasser gibt es keine Bande, die dich bremst!', shoulder: 4,
    pts: [[0, 0, 0, 9], [80, 0, 0, 9], [160, -4, 0, 9], [232, -20, 0, 9], [288, -64, 1, 8.5], [296, -130, 4, 8.5], [258, -184, 8, 8.5], [262, -248, 12, 8.5], [300, -304, 15, 8.5], [276, -362, 16, 9], [212, -372, 14.5, 9], [152, -344, 10, 8.5], [92, -322, 4.5, 9], [30, -338, .4, 10], [-34, -358, -5.5, 10], [-98, -362, -8.4, 11], [-160, -346, -6, 10], [-218, -310, -.4, 9.5], [-244, -250, 2, 8.5], [-222, -190, 4, 8.5], [-244, -130, 3.4, 8.5], [-252, -66, 1.2, 8.5], [-206, -14, 0, 8.5], [-136, 0, 0, 9], [-68, 0, 0, 9]],
    waters: [{ at: 13.35, to: 16.7, under: 1 }],
    trains: [{ at: 21.35, phase: 2, look: 'sbahn' }],
    ramps: [{ at: 1.7, len: 9, h: 2.4 }, { at: 10.4, len: 10, h: 3 }, { at: 19.4, len: 8, h: 2.2 }],
    pads: [{ at: .4, d: -3 }, { at: 5.6, d: 3 }, { at: 8.5, d: 0 }, { at: 15, d: 0 }, { at: 17.7, d: -3 }, { at: 23.2, d: 4 }],
    boxes: [1.1, 3.4, 5.1, 7.4, 9.5, 12.3, 15.4, 18.4, 20.5, 23],
    stacks: [{ at: 4.4, d: 4 }, { at: 6.6, d: -4 }, { at: 12.8, d: 0 }, { at: 22.4, d: -4 }],
    oil: [{ at: 2.8, d: 4 }, { at: 7.8, d: -3 }, { at: 18.9, d: 3 }],
  },
  {
    id: 'bayern2', name: 'Bayern', ort: 'Volksfest in München', info: 'Festzelt, Altstadt und Eisbachwelle', tip: 'Enge Gassen, dann die Welle im Eisbach. Zum Schluss geht es über die Holzachterbahn mitten ins Festzelt!', shoulder: 4,
    weg: [g(120, 0, 9), k(90, 24, 0, 8.5), g(50, 0), k(-90, 19, 0, 8), g(26), k(90, 19), g(14), k(90, 19), g(26), k(-90, 19, 0, 8), g(24, 0, 8.5), k(50, 30), k(-100, 30), k(50, 30, 0, 8.5), g(20, -.3), k(90, 28, -2.2, 10), f(40, -2.3, 11.5), k(-40, 60, -2.3, 12), k(80, 60, -2.3, 12), k(-40, 60, -2.3, 12), k(90, 46, -.6, 10.5), k(90, 24, .4, 8.5), g(60, .6), k(-180, 21, .6, 8), g(120, .6, 8.5), k(90, 24, .6, 8), f(60, 6.5, 8), g(70, 11, 8), k(-270, 27, 1.2, 8), g(200, 0, 9)],
    bruecken: [{ at: 26.3, to: 28.9, look: 'holz' }],
    waters: [{ at: 16, to: 19.9 }],
    tunnels: [{ at: 29.42, to: 29.82, style: 'festzelt', h: 9 }],
    ramps: [{ at: 2.3, len: 9, h: 2.2 }, { at: 15.7, len: 9, h: 2.4 }, { at: 24.55, len: 9, h: 2.4 }],
    pads: [{ at: .5, d: -3 }, { at: 10.4, d: 0 }, { at: 16.5, d: -5 }, { at: 22.3, d: 0 }, { at: 24.3, d: 3 }, { at: 29.25, d: 3 }],
    boxes: [1.4, 2.7, 4.5, 8.5, 10.6, 14.5, 17.4, 19.5, 22.6, 24.75, 26.5, 29.45],
    stacks: [{ at: 4.5, d: 4 }, { at: 8.4, d: -4 }, { at: 14.3, d: 4 }, { at: 20.5, d: -4 }, { at: 24.9, d: 4 }],
    rollers: [{ at: 22.75, period: 5, phase: 0 }, { at: 29.65, period: 4.8, phase: 2 }],
    oil: [{ at: 6.5, d: -3 }, { at: 18.5, d: 3.5 }, { at: 25.3, d: -3 }],
    abk: [{ at: 22.55, d: -5.6, to: 24.2, d2: -4 }],
  },
  {
    id: 'bayern3', name: 'Bayern', ort: 'Zugspitze', info: 'Kehrtunnel, Eishöhle und Skischanze', tip: 'Auf blankem Eis rutscht dein Kart weiter, als du lenkst. Vom Gipfel springst du über die Schanze ins Tal!', shoulder: 4.5,
    weg: [g(110, 0, 9), k(-50, 50, 1, 9), k(100, 38, 3.6, 8.5), k(-140, 38, 7, 8.5), g(50, 8.6), k(-270, 28, 18.4, 8), g(82, 21.6, 8.5), k(-90, 30, 24), g(50, 27), k(-90, 30, 29), k(-40, 50, 30.4), k(80, 45, 32.6), k(-40, 50, 34), k(90, 24, 35.4, 8), g(16, 36), k(-90, 24, 37, 8.5), g(96, 38, 9), g(120, 26, 9.5), k(-90, 40, 23, 9), g(30, 21), k(-90, 20, 19.4, 8), g(26, 18.4), k(180, 21, 15.6, 8), g(26, 14.4), k(-90, 20, 13, 8), g(30, 11.4, 8.5), k(90, 24, 9), f(40, 7), k(-90, 24, 5), f(40, 2.4), k(-90, 44, 0, 9), g(135, 0, 9)],
    bruecken: [{ at: 5.7, to: 6.75, look: 'stein' }],
    tunnels: [{ at: 16.1, to: 16.9, style: 'eis', h: 9 }],
    eis: [{ at: 15, to: 17.5 }, { at: 19, to: 21 }, { at: 25, to: 27 }],
    trains: [{ at: 8.5, phase: 1, look: 'zahnrad' }],
    ramps: [{ at: 4.3, len: 9, h: 2.2 }, { at: 17.55, len: 13, h: 4 }, { at: 31.6, len: 8, h: 2 }],
    pads: [{ at: .4, d: 3 }, { at: 4.1, d: 0 }, { at: 10.5, d: -3 }, { at: 17.35, d: 0 }, { at: 24.3, d: -3 }, { at: 31.3, d: 4 }],
    boxes: [.7, 2.5, 4.55, 6.5, 8.3, 10.4, 12.5, 16.5, 18.3, 20.4, 23.5, 27.4, 29.5, 31.45],
    stacks: [{ at: 3.5, d: 4 }, { at: 8.8, d: -4 }, { at: 15.4, d: 4 }, { at: 25.4, d: -4 }, { at: 29.3, d: 4 }],
    oil: [{ at: 1.6, d: 3 }, { at: 12.6, d: -3 }, { at: 28.5, d: 3 }],
    abk: [{ at: 21.4, d: 5.6, to: 23.5, d2: 4, finale: 1 }],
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
    id: 'nrw2', name: 'Nordrhein-Westfalen', ort: 'Kölner Dom und Rhein', info: 'Rheinufer, Hohenzollernbrücke und Dom', tip: 'Zweimal über den Rhein und dann mitten durch den Dom!', shoulder: 4,
    weg: [{ ...g(102, 0, 9), frei: true }, k(90, 30, 1, 8.5), g(50, 8), g(150, 8, 9), k(90, 30, 4, 8.5), g(70, 1), k(90, 30, 3), g(150, 8, 9), k(-90, 28, 2, 8.5), g(80, 0), k(90, 28), g(90, 0, 8), k(90, 26, 0, 8.5), g(60), k(90, 24), { ...g(44.4), frei: true }, k(-90, 24, 0, 9)],
    tunnels: [{ at: 11.15, to: 11.9, style: 'dom', h: 11 }],
    ramps: [{ at: 5.45, len: 9, h: 2.2 }, { at: 13.3, len: 8, h: 2 }],
    pads: [{ at: .5, d: 3 }, { at: 3.1, d: -4 }, { at: 7.6, d: 4 }, { at: 12.4, d: 0 }],
    boxes: [.65, 2.6, 4.5, 6.5, 7.8, 9.5, 11.5, 13.5, 15.5],
    stacks: [{ at: 3.6, d: 4 }, { at: 7.3, d: -4 }, { at: 9.7, d: 4 }],
    oil: [{ at: 5.7, d: -3 }, { at: 13.7, d: 3 }],
    rollers: [{ at: 9.3, period: 4.6, phase: 0 }],
  },
  {
    id: 'nrw3', name: 'Nordrhein-Westfalen', ort: 'Drachenfels', info: 'Weinberge, Drachenburg und Zahnradbahn', tip: 'In Haarnadeln hinauf zur Ruine, durch die Drachenhöhle und dann mit Schwung ins Tal.', shoulder: 4,
    weg: [g(100, 0, 9), k(-90, 40, 2, 8.5), g(60, 5), k(180, 22, 9, 8), g(60, 12), k(-180, 22, 16, 8), g(80, 19), k(180, 22, 23, 8), g(50, 26), k(-180, 22, 30, 8), g(110, 33, 8.5), k(-90, 30, 34), { ...g(113.8, 34, 9), frei: true }, k(45, 40, 34, 8.5), k(-90, 40, 32), k(45, 40, 30), g(60, 25), k(-90, 30, 20, 8), k(40, 45, 16), k(-80, 45, 11), k(40, 45, 7), { ...g(33.9, 1, 9), frei: true }, k(-90, 30, 0, 9)],
    tunnels: [{ at: 14.0, to: 16.0, style: 'fels', h: 9 }],
    trains: [{ at: 10.55, phase: 1, look: 'zahnrad' }],
    ramps: [{ at: 12.55, len: 9, h: 2.2 }, { at: 21.5, len: 9, h: 2.4 }],
    pads: [{ at: .4, d: 3 }, { at: 6.4, d: -3 }, { at: 12.2, d: 0 }, { at: 21.2, d: 0 }],
    boxes: [.65, 2.5, 4.5, 6.5, 8.5, 10.35, 12.35, 16.4, 19.3, 21.3],
    stacks: [{ at: 4.6, d: -4 }, { at: 12.8, d: 4 }, { at: 21.7, d: -4 }],
    oil: [{ at: 1.5, d: 3 }, { at: 16.6, d: -3 }, { at: 21.15, d: 4 }],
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
  ['Sachsen', 'sachsen'], ['Hessen', 'frankfurt', 'saalburg', 'wilhelmshoehe'], ['Baden-Württemberg', 'heidelberg', 'schwarzwald', 'stuttgart'], ['Schleswig-Holstein', 'sh'], ['Niedersachsen'], ['Bremen'], ['Mecklenburg-Vorpommern'], ['Brandenburg'], ['Rheinland-Pfalz'], ['Saarland'], ['Thüringen'], ['Sachsen-Anhalt'],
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
  const T = { def, index, N, step, len: total, x, y, z, hw, tx, tz, k, shoulder: def.shoulder };
  T.ramps = (def.ramps || []).map(r => ({ s: at(r.at), len: r.len, h: r.h, from: r.from ?? -99, to: r.to ?? 99 }));
  T.pads = (def.pads || []).map(p => ({ s: at(p.at), d: p.d * 1.3, len: 6, w: 2.2 }));
  T.stacks = (def.stacks || []).map(p => ({ s: at(p.at), d: p.d * 1.3, r: 1.5 }));
  T.oil = (def.oil || []).map(p => ({ s: at(p.at), d: p.d * 1.3, r: 1.9 }));
  T.rollers = (def.rollers || []).map(p => ({ s: at(p.at), period: p.period, phase: p.phase, r: 1.5, amp: 10, look: p.look, finale: p.finale ? 1 : 0, pendel: p.look === 'pendel' ? 1 : 0 }));
  T.presses = (def.presses || []).map(p => ({ s: at(p.at), side: p.side, phase: p.phase, half: 3.2 }));
  T.trains = (def.trains || []).map(p => ({ s: at(p.at), phase: p.phase, look: p.look }));
  T.belts = (def.belts || []).map(p => ({ s: at(p.at), len: p.len, d: p.d, w: p.w ?? 3.4, v: p.v, finale: p.wann > 0 ? 1 : 0, vorher: p.wann < 0 ? 1 : 0 }));   // wann: 1 nur in der letzten Runde, -1 nur davor
  T.felsen = (def.felsen || []).map(p => ({ s: at(p.at), d: p.d * 1.3, r: 2.6, phase: p.phase, finale: p.finale ? 1 : 0 }));
  T.geysire = (def.geysire || []).map(p => ({ s: at(p.at), d: p.d * 1.3, r: 2.4, phase: p.phase, finale: p.finale ? 1 : 0 }));
  T.gears = (def.gears || []).map(p => ({ s: at(p.at), d: p.d, r: p.r, w: p.w }));
  T.tides = (def.tides || []).map(p => ({ s: at(p.at), len: p.len, phase: p.phase }));
  T.winds = (def.winds || []).map(p => ({ s: at(p.at), len: p.len, side: p.side, phase: p.phase }));
  // Abschnitte mit eigenem Belag oder Dach. under: unter Wasser, sonst Fahrt auf den Wellen. eis: Glatteis
  const span = z => { const s = at(z.at); return { ...z, s, len: mod(at(z.to) - s, total) }; };
  T.waters = (def.waters || []).map(span); T.eis = (def.eis || []).map(span); T.belag = (def.belag || []).map(span); T.raender = (def.raender || []).map(span); T.tunnels = (def.tunnels || []).map(z => ({ h: 7.5, ...span(z) }));
  // Brücken über die eigene Strecke. oben merkt sich, welche Punkte in der Luft liegen
  T.bruecken = (def.bruecken || []).map(span); T.oben = T.bruecken.length ? new Uint8Array(N) : null; for (const z of T.bruecken) for (let i = 0; i < N; i++) { const u = mod(i * step - z.s, total); if (u < z.len) T.oben[i] = 1; }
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
  for (const u of def.boxes) { const s = at(u), w = sample(T, s).hw; for (let i = 0; i < 7; i++) T.boxes.push({ s, d: (i - 3) * (w * .27) }); }
  for (const o of [...T.pads, ...T.stacks, ...T.oil, ...T.gears, ...T.felsen, ...T.geysire, ...T.boxes, ...T.herzen]) { const p = place(T, o.s, o.d); o.x = p.x; o.z = p.z; o.y = ground(T, o.s, o.d); }
  return T;
}

// Punkt, Richtung und Breite an Stelle s
export function sample(T, s) {
  const u = mod(s, T.len) / T.step, i = Math.floor(u) % T.N, j = (i + 1) % T.N, f = u - Math.floor(u);
  let tx = T.tx[i] + (T.tx[j] - T.tx[i]) * f, tz = T.tz[i] + (T.tz[j] - T.tz[i]) * f; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  return { x: T.x[i] + (T.x[j] - T.x[i]) * f, y: T.y[i] + (T.y[j] - T.y[i]) * f, z: T.z[i] + (T.z[j] - T.z[i]) * f, hw: T.hw[i] + (T.hw[j] - T.hw[i]) * f, tx, tz, k: T.k[i] };
}
export function place(T, s, d) { const p = sample(T, s); return { x: p.x - p.tz * d, y: p.y, z: p.z + p.tx * d, yaw: Math.atan2(p.tx, p.tz) }; }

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
  let h = p.y;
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
export const trainD = (tr, t) => TRAIN.from + (mod(t + tr.phase, TRAIN.period) - TRAIN.warn) * TRAIN.speed;
export const trainWarn = (tr, t) => trainD(tr, t) - TRAIN.len < 13;
// Wasserstand 0 bis 1 und Stärke der Böe 0 bis 1
export function tideAt(td, t) { const c = mod(t + td.phase, TIDE.period); return c < TIDE.rise ? 0 : c < TIDE.high ? (c - TIDE.rise) / (TIDE.high - TIDE.rise) : c < TIDE.fall ? 1 : c < TIDE.dry ? 1 - (c - TIDE.fall) / (TIDE.dry - TIDE.fall) : 0; }
export const gust = (w, t) => clamp(Math.sin((t + w.phase) / WIND.period * 2 * Math.PI) * 1.6, 0, 1);
// Wellen auf Wasserabschnitten: Höhe über der ruhigen Oberfläche, am Anfang und Ende des Abschnitts flach
export const zone = (list, T, s) => { for (const z of list) if (mod(s - z.s, T.len) < z.len) return z; return null; };
export const waveH = (u, d, t) => .55 * Math.sin(u * .27 - t * 2.1 + d * .09) + .22 * Math.sin(u * .61 + d * .33 - t * 2.9);
export function surf(T, s, d, t) { const z = zone(T.waters, T, s); if (!z || z.under) return 0; const u = mod(s - z.s, T.len); return waveH(u, d, t) * clamp(Math.min(u, z.len - u) / 14, 0, 1); }
export const within = (T, z, s) => mod(s - z.s, T.len) < z.len;
