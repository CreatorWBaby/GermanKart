import re
p='D:/GermanKartStrecken/public/js/track.js'; t=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in t else '\n'; t=t.replace('\r\n','\n')
def neu(id,txt):
    global t
    a=t.index("  {\n    id: '%s',"%id); z=t.index("\n  },\n",a)+6; t=t[:a]+txt.strip('\n')+'\n'+t[z:]
neu('bayern',"""
  {
    id: 'bayern', name: 'Bayern', ort: 'Schloss Neuschwanstein', info: 'Drei Kehren, Festsaal und Schluchtbrücke', tip: 'Drei weite Kehren führen über Schotter hinauf zum Schloss: Drifte früh und lange! Auf dem Parkett im Festsaal rutscht es ein wenig, danach geht es über die Schlucht.', shoulder: 4, runden: 3, fassung: 2,
    weg: [g(170, 0, 10), k(-90, 50, 2, 10), g(50, 5, 10), k(-90, 30, 7.5, 10), g(100, 13, 9.5), k(180, 25, 16, 11), g(105, 21.5, 9.5), k(-180, 25, 24.5, 11), g(105, 30, 9.5), k(180, 25, 33, 11), g(34, 34, 10), g(36, 34, 12), g(70, 34, 12), g(120, 34, 9), k(90, 48, 32, 10), k(-40, 90, 29, 10.5), k(80, 90, 23, 10.5), k(-40, 90, 18, 10.5), g(70, 9, 10.5), k(40, 80, 5, 10), k(-40, 80, 2.5, 10), f(30, 1, 10), k(90, 70, 0, 10.5), f(200, 0, 10.5), k(90, 60, 0, 10), k(90, 60, 0, 10)],
    bruecken: [{ at: 13.04, to: 13.96, look: 'stein' }],
    tunnels: [{ at: 12.02, to: 12.98, style: 'schloss', h: 11 }],
    belag: [{ at: 2.02, to: 10.98, art: 'schotter' }, { at: 11, to: 11.98, art: 'platten' }, { at: 12, to: 13, art: 'parkett' }, { at: 14.4, to: 18.5, art: 'laub' }],
    ramps: [{ at: 4.45, len: 9, h: 2 }, { at: 8.45, len: 9, h: 2 }, { at: 18.25, len: 11, h: 3 }, { at: 23.3, len: 9, h: 2.2 }],
    pads: [{ at: .5, d: 4 }, { at: 2.6, d: -3 }, { at: 6.7, d: 3 }, { at: 10.5, d: 0 }, { at: 13.12, d: 0 }, { at: 16.5, d: -4 }, { at: 18.12, d: 0 }, { at: 23.6, d: 4 }, { at: 25.2, d: -3 }],
    boxes: [.8, 2.4, 4.75, 6.4, 8.75, 11.4, 13.6, 15.5, 17.5, 19.5, 22.5, 23.75, 25.5],
    stacks: [{ at: 4.2, d: -4 }, { at: 6.55, d: -4 }, { at: 8.2, d: 4 }, { at: 11.6, d: 6 }, { at: 11.6, d: -6 }, { at: 20.5, d: 4 }, { at: 24.5, d: -4 }],
    rollers: [{ at: 14.5, period: 5, phase: 0 }, { at: 16.2, period: 4.6, phase: 2 }, { at: 17.8, period: 4.8, phase: 1, finale: 1 }],
    oil: [{ at: 1.5, d: 3 }, { at: 13.8, d: -3.5 }, { at: 21.5, d: 3 }],
    abk: [{ at: 4.75, d: 5.8, to: 6.3, d2: 5 }, { at: 15.2, d: 6, to: 17.6, d2: 5, finale: 1 }],
  },
""")
neu('bayern2',"""
  {
    id: 'bayern2', name: 'Bayern', ort: 'Volksfest in München', info: 'Rennen auf der Holzachterbahn', tip: 'Heute fährst du auf den Holzbohlen der Achterbahn! In den Senken wirst du schnell, auf den Hügeln kannst du springen.', shoulder: 3.5, runden: 5, fassung: 2,
    weg: [g(110, 0, 10), k(90, 32, 1.5, 9.5), g(80, 8, 9), k(-270, 30, 16, 9), g(80, 15, 9), g(38, 8, 9), g(38, 14, 9), g(50, 14, 9), k(-90, 32, 15, 9), g(64, 3, 9.5), k(-180, 30, 1, 10), f(70, 0, 9.5), k(-90, 22, 0, 9.5), f(30, 0, 9.5), k(180, 22, 0, 10)],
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
""")
neu('bayern3',"""
  {
    id: 'bayern3', name: 'Bayern', ort: 'Zugspitze', info: 'Vom Gipfel die Skipiste hinab', tip: 'Du startest am Gipfel! Auf der breiten Piste bringt Windschatten am meisten, auf blankem Eis rutscht dein Kart weiter, als du lenkst. Hinauf ziehen dich die Schubfelder unter der Seilbahn.', shoulder: 4.5, runden: 2, fassung: 2,
    weg: [g(130, 88, 10.5), k(90, 55, 84, 11.5), g(90, 74, 14), k(-50, 110, 68, 15), k(100, 110, 57, 15), k(-50, 110, 51, 15), g(80, 42, 14), k(-55, 95, 36, 14), k(110, 95, 25, 14), k(-55, 95, 19, 14), g(130, 6, 14), k(90, 60, 3, 11), g(170, 0, 10), k(90, 60, 2, 10), g(50, 4, 9.5), k(-45, 60, 6, 9), k(90, 60, 10, 9), k(-45, 60, 13, 9), g(330, 62, 10.5), f(120, 82, 10), k(90, 45, 87, 10), f(60, 88, 10.5)],
    tunnels: [{ at: 15, to: 17.9, style: 'eis', h: 10 }],
    bruecken: [{ at: 18.4, to: 18.7, look: 'stein' }],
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
""")
open(p,'w',encoding='utf8',newline='').write(t.replace('\n',nl))
