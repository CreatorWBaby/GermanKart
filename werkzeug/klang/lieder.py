"""Die Lieder von GermanKart. Alle Melodien sind eigene Kompositionen.

Aufruf: python3 lieder.py <lied> <zieldatei.ogg|mp3>, python3 lieder.py alle <ordner>, ohne Angaben: Liste der Lieder
"""
import sys
from band import *
from synth import echo


def takte(akk, n, takt=4):
    """Akkordfolge auf n Takte wiederholen"""
    l = max(a[0] + a[1] for a in akk)
    out = []
    k = 0
    while k * l < n * takt - 1e-6:
        out += [(a[0] + k * l, *a[1:]) for a in akk if a[0] + k * l < n * takt - 1e-6]
        k += 1
    return out


# ---------------------------------------------------------------- Hamburg: Hafen und Speicherstadt
def hamburg():
    """Shanty-Rock im Zwölfachteltakt: Akkordeon, Blechflöte, Geige, Mandoline, E-Gitarren, Männerchor"""
    L = Lied('hamburg', 126, 67, raster=1 / 3)
    m = lambda t: melodie(t, DUR, 12, 1 / 3)
    L.spur('trommel', 1, vol=1, raum=.10, trommel=True, streu=.004, fx=lambda x: eq(eq(druck(x, -16, 3, .006, .1), 'tief', 95, 4), 'hoch', 7000, 2))
    L.spur('klatsch', 0, vol=-9, raum=.35, trommel=True, breit=.4)
    L.spur('bass', 33, vol=1.5, raum=.02, streu=.004, fx=kette(lambda x: eq(x, 'glocke', 700, 3), saettigung(1.8), lambda x: druck(x, -18, 4)))
    L.spur('git_l', 25, vol=-7.5, pan=-.75, raum=.1, breit=-.6, fx=lambda x: eq(eq(x, 'hp', 160), 'hoch', 5000, 3))
    L.spur('git_r', 25, 8, vol=-8.5, pan=.75, raum=.1, breit=-.6, fx=lambda x: eq(eq(x, 'hp', 180), 'hoch', 5000, 2))
    L.spur('e_git', 27, vol=-6.5, raum=.08, breit=.6, fx=ampere(27, 4200))
    L.spur('mando', 25, 16, vol=-8, pan=.45, raum=.18, breit=-.5)
    L.spur('akko', 21, 18, vol=-1, pan=-.12, raum=.2, ausdruck=True, breit=-.3, fx=lambda x: eq(eq(x, 'glocke', 850, -4), 'glocke', 2600, 2.5))
    L.spur('akko2', 21, 17, vol=-8, pan=.3, raum=.2, ausdruck=True, breit=-.3)
    L.spur('floete', 78, 17, vol=-4.5, pan=.28, raum=.35, ausdruck=True, breit=-.4, fx=lambda x: eq(x, 'hoch', 7000, -3))
    L.spur('geige', 110, 17, vol=-4.5, pan=-.35, raum=.28, ausdruck=True, breit=-.4)
    L.spur('chor', 52, 17, vol=-7, raum=.45, ausdruck=True, breit=.5)
    L.spur('streich', 48, 17, vol=-9, raum=.4, ausdruck=True, breit=.4)
    L.spur('blech', 61, 17, vol=-7, pan=.1, raum=.3, ausdruck=True, breit=.2)
    L.spur('horn', 58, 17, vol=-5, raum=.6, ausdruck=True)
    L.spur('glocke', 14, 8, vol=-13, pan=.4, raum=.7)

    strophe = m("""5,:2 5, 1:2 1 3:2 2 1:2 5, | 6,:2 1 4:2 3 2:2 1 6,:2 - | 5,:2 5, 1:2 1 3:2 3 5:2 3 | 2:2 3 2:2 7, 5,:5 - |
                   5,:2 5, 1:2 1 3:2 2 1:2 5, | 6,:2 1 4:2 5 6:2 4 2:2 4 | 5:2 4 3:2 2 7,:2 2 5:2 2 | 1:3 3:2 2 1:5 - """)
    refrain = m("""5^:3 5:2 3 5:2 6 5:2 3 | 2^:3 2:2 3 2:5 5, | 6^:3 6:2 5 6:2 1' 6:2 5 | 4^:3 4:2 5 6:5 5 |
                   1'^:3 1':2 7 1':2 5 3:2 5 | 2'^:3 1':2 7 5:5 5 | 6:2 1' 6:2 4 5:2 7 5:2 2 | 1^:3 5,:2 5, 1:5 - """)
    gegen = m("""3':6 1':6 | 7:6 5:6 | 1':6 3':6 | 1':6 4':6 | 5':6 3':6 | 2':6 7:3 2':3 | 4':3 3':3 2':3 7:3 | 1':9 -:3 """)
    bruecke = m("""6:6 1':3 7:3 | 7:6 5:6 | 6:6 1':3 2':3 | 3':9 2':3 | 1':6 6:3 1':3 | 2':6 1':3 6:3 | 7:6 2':6 | 5:2 5 6:2 6 7:2 7 2':2 2' """)
    solo = m("""1' 7 1' 5 3 5 1' 7 1' 3' 2' 1' | 6 4 6 1' 6 1' 4' 3' 2' 1' 7 6 | 5 3 5 1' 5 1' 3' 1' 3' 5' 3' 1' | 2' 7 5 7 5 2 5:5 - |
                1' 7 1' 5 3 5 1' 7 1' 3' 2' 1' | 6 4 6 1' 6 1' 4' 5' 4' 2' 1' 6 | 7 5 7 2' 7 2' 5' 4' 2' 7 6 7 | 1'^:3 1' 7 6 5 3 2 1:2 - """)
    A, B = akkorde('I IV I V I IV V I'), akkorde('I V VIm IV I V IV,V I')
    C = akkorde('VIm IIIm IV I/III IV IIm V V7')
    beat = {'K': 'x....ox.....', 'S': '...x.....x..', 'H': 'x.ox.ox.ox.o'}
    voll = {'K': 'x....xx..o..', 'S': '...X.....X.-', 'R': 'x..x..x..x..', 'A': 'o.-o.-o.-o.-'}
    wirbel = {'K': 'x.....x.....', 'S': 'x.-x.-xooxxx', 'T': '.....x......', 'L': '........x...', 'C': '............'}
    schrumm = 'x.-u.-x.-u.-'

    def grund(t, n, akk, laut, muster, ende=True, crash=True):
        L.trommel('trommel', t, n, muster, 96 + laut * 6, wirbel if ende else None)
        if crash:
            L.spuren['trommel'].n(t, 1, 49, 104)
        L.bass('bass', t, akk, '1....51..5.a' if laut else '1.....5.....', 94 + laut * 5, laenge=.55)
        L.schlag('git_l', t, akk, schrumm, 50, 69, 78 + laut * 6, .3, 5, .014)
        L.schlag('git_r', t, akk, schrumm, 55, 76, 74 + laut * 6, .3, 5, .017)

    def strom(t, akk, muster='x..x..x..x..', l=.3):
        s = L.spuren['e_git']
        for a, d, root, _, bass in akk:
            g = (bass + L.key) % 12 + 36
            g += 12 if g < 40 else 0
            q = 0
            while q * L.raster < d - 1e-6:
                c = muster[int(round(a / L.raster + q)) % len(muster)]
                if c != '.':
                    for p in (g, g + 7, g + 12):
                        s.n(t + a + q * L.raster, l if c == 'x' else l * 3.1, p, 104 if c == 'x' else 112)
                q += 1

    # Vorspiel: Schiffshorn, Glocke, dann setzt die Band ein
    t = L.abschnitt('Vorspiel', 4)
    vor = akkorde('I I IV V')
    L.spuren['horn'].n(t, 5.6, 31, 100); L.spuren['horn'].n(t, 5.6, 43, 96)
    L.spuren['horn'].regler += [(t, 2, 40), (t + .6, 2, 118), (t + 4.6, 2, 110), (t + 5.6, 2, 30)]
    for b in (0, 1, 4, 5):
        L.spuren['glocke'].n(t + b, 2, 79, 92 if b % 4 == 0 else 74)
    L.schlag('git_l', t + 0, vor, schrumm, 50, 69, 80, .3, 5, .014)
    L.schlag('mando', t + 8, akkorde('IV V'), 'xoxxoxxoxxox', 67, 84, 80, .2, 3, .006)
    L.trommel('trommel', t, 2, {'P': 'o.....o.....', 'K': 'o...........'}, 80)
    L.trommel('trommel', t + 8, 2, {'K': 'x..x..x..x..', 'F': 'x.....x.....', 'P': 'o..o..o..o..'}, 96, wirbel)
    L.trommel('klatsch', t, 4, {'E': '...x.....x..'}, 84)
    L.bass('bass', t + 8, akkorde('IV V'), '1..1..1..1.a', 94, laenge=.3)
    L.singe('floete', t + 8, m("6 5 6 1' 6 5 4 5 6 1':3 | 2' 1' 7 5 7 2' 5'^:5 -"), 0, 92)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        grund(t, n, akk, 0, beat)
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('akko', t, mel, 0, 92)
        L.trommel('klatsch', t, n, {'A': 'o.-x.-o.-x.-'}, 66)
        L.zupfen('mando', t, akk, [0, 2, 1, 3, 2, 1], 67, 86, 70, 1 / 3, .25)
        if zwei:
            L.singe('geige', t, L.zweite(mel, akk, 1), 0, 82)
            L.flaeche('streich', t, akk, 55, 74, 62)
            L.singe('floete', t + 12, m("- - - - - - 5 6 7 2':2 7"), 0, 84)
        else:
            L.singe('floete', t + 12, m("- - - - - - 5' 4' 2' 7:2 5"), 0, 78)
        return t

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1, voll)
        L.trommel('klatsch', t, 8, {'E': '...x.....x..'}, 90)
        L.singe('akko', t, refrain, 0, 100)
        L.singe('geige', t, refrain, 0, 92)
        L.singe('akko2', t, L.zweite(refrain, B, -1), 0, 86)
        L.flaeche('chor', t, B, 55, 74, 84)
        strom(t, B, 'x....xx..x..' if not gross else 'x..x..x..x.x')
        L.zupfen('mando', t, B, [0, 1, 2, 3, 2, 1], 67, 88, 78, 1 / 3, .25)
        L.singe('floete' if not gross else 'blech', t, gegen, 0 if not gross else -1, 88)
        if gross:
            L.singe('floete', t, solo, 0, 86)
            L.flaeche('streich', t, B, 60, 81, 74)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    # Brücke: ruhiger, Halbtempo, der Männerchor trägt
    t = L.abschnitt('Brücke', 8)
    L.trommel('trommel', t, 8, {'K': 'x........o..', 'X': '......x.....', 'P': 'o..o..o..o..', 'F': '..........-.'}, 92, {'S': '-.--.-oooxxx', 'K': 'x..x..x..x..'})
    L.spuren['trommel'].n(t, 1, 57, 96)
    L.bass('bass', t, C, '1.....1....a', 92, laenge=1.7)
    L.schlag('git_l', t, C, 'x.....-..u..', 50, 69, 74, 1.4, 5, .03)
    L.zupfen('git_r', t, C, [0, 2, 3, 4, 3, 2], 50, 76, 74, 1 / 3, .6)
    L.flaeche('chor', t, C, 50, 69, 96, stimmen=4)
    L.flaeche('streich', t, C, 57, 76, 76)
    L.singe('akko', t, bruecke, 0, 90)
    L.singe('floete', t + 16, m("-:12 | - - - 6 1' 4' 6':3 4':3 | 5':6 7':6 | -:12"), -1, 80)

    # Solo: Flöte und Geige jagen sich
    t = L.abschnitt('Solo', 8)
    grund(t, 8, A, 1, voll)
    L.trommel('klatsch', t, 8, {'E': '...x.....x..'}, 92)
    L.singe('floete', t, [n for n in solo if n[0] < 16], 0, 98)
    L.singe('geige', t, [n for n in solo if n[0] >= 16], 0, 98)
    L.singe('floete', t, L.zweite([n for n in solo if n[0] >= 16], A, 1), 0, 82)
    L.schlag('akko2', t, A, '...x.....x..', 60, 76, 92, .22, 3, 0)
    L.spuren['akko2'].regler.append((t, 2, 104))
    strom(t, A, 'x.....x.....', .32)
    teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


# ---------------------------------------------------------------- Hamburg: Reeperbahn bei Nacht
def hamburg3():
    """Rock'n'Roll mit Bläsersatz: laufender Bass, Orgel, Saxofon, Gitarre mit Federhall, Klavier"""
    L = Lied('hamburg3', 164, 57, swing=.115, skala=MOLL, raster=.5)
    m = lambda t: melodie(t, MOLL)
    L.spur('trommel', 2, vol=.5, raum=.12, trommel=True, streu=.004, fx=lambda x: druck(x, -16, 3, .006, .1))
    L.spur('klatsch', 0, vol=-9, raum=.3, trommel=True, breit=.4)
    L.spur('bass', 32, vol=0, raum=.02, streu=.005, fx=kette(lambda x: eq(eq(x, 'glocke', 900, 4), 'tief', 90, 2), lambda x: druck(x, -18, 4)))
    L.spur('twang', 27, vol=-5.5, pan=-.45, raum=.4, breit=-.5, fx=kette(ampere(13, 5200, 3), lambda x: eq(x, 'hoch', 3500, 3)))
    L.spur('e_git', 27, vol=-7, raum=.08, breit=.6, fx=ampere(28, 4300))
    L.spur('solo_git', 27, vol=-1.5, pan=.1, raum=.3, breit=-.6, fx=ampere(30, 4600, 4))
    L.spur('orgel', 18, 17, vol=-6.5, pan=.4, raum=.15, ausdruck=True, fx=saettigung(1.6))
    L.spur('klavier', 1, vol=-7, pan=.3, raum=.12, breit=-.1, fx=lambda x: eq(eq(x, 'hp', 180), 'hoch', 4500, 3))
    L.spur('sax', 66, 17, vol=-.5, pan=-.08, raum=.2, ausdruck=True, breit=-.4, fx=kette(saettigung(1.5), lambda x: eq(x, 'glocke', 1800, 2.5)))
    L.spur('alt', 65, 17, vol=-6, pan=.35, raum=.22, ausdruck=True, breit=-.4)
    L.spur('bari', 67, 17, vol=-6, pan=-.4, raum=.15, ausdruck=True, breit=-.4)
    L.spur('trompete', 56, 17, vol=-5, pan=.18, raum=.28, ausdruck=True, breit=-.3)
    L.spur('blech', 61, 17, vol=-4.5, raum=.25, ausdruck=True, breit=.3)
    L.spur('oohs', 53, 17, vol=-9, raum=.4, ausdruck=True, breit=.4)

    strophe = m("""1^:2 5,* 7,* 1:2 3* 1* | 1^:2 5,* 7,* 1* 3* 4 3 | 6^:2 5 4:2 3:2 1 | 4:2 3 2:2 #7, 2 #7, |
                   5^:2 3* 4* 5:2 7* 5* | 6^:2 4* 1* 4:2 3 1 | 2* 2* 4 5:2 4 2 #7, | 1^* - 3 1:4 - """)
    refrain = m("""1'^:3 6 1' 3' 1':2 | 7^:3 4 7 2' 7:2 | 7^:3 5 3' 2' 7:2 | 1'^:3 5 3:3 - |
                   1'^:3 6 1' 3' 1':2 | 7:2 2':2 4':2 2' 7 | 2'^* 2'* #7 #7 5* 5* #7 5 | #7* - 2'* - ~5'^:3 - """)
    strophe2 = m("""1'^:2 5* 7* 1':2 7* 5* | 4 5* 4 3 1:2 5,* 7,* | 1^:2 4* 6* 1':2 6* 4* | 5:2 #7* 5* 2' #7 5:2 |
                    1'^:2 5* 7* 1':2 3'* 1'* | 4':2 3'* 1'* 6:2 4* 6* | 5* 5* #7 2':2 #7 5 4 | 3^* - 1 5,:2 1* 3* 5* """)
    solo2 = m("""5:2 3* 5* 7 5 3 1 | 1' 7 5 3 1:2 3* 5* | 6:2 4* 6* 1' 6 4 1 | #7,* 2* 5 #7 2':2 #7 5 |
                 1':2 7* 5* 3' 1' 7 5 | 1' 6 4 1' 3':2 1' 6 | #7* #7* 2' #7 5 4 2 #7, | 1:2 3* 5* 1':3 - """)
    gegen = m("""-:4 6:2 4:2 | -:4 4:2 2:2 | -:4 5:2 3:2 | -:4 1* 3* 5:2 | -:4 6:2 4:2 | -:4 4:2 7:2 | #7:4 5:4 | 5:4 #7:4 """)
    solo = m("""1' 3' 1' 7 5:2 4 5 | ~3':2 1' 7 5 4 3 1 | 4 6 1' 6 3':2 1' 6 | 2' 7 #7 5 4 2 #7, 2 |
                ~5':3 3' 4' 3' 1' 7 | 1'* 1'* 4':2 3' 1' 6 4 | 2' 4' 2' #7 5 #7 2' 4' | ~5'^:3 3' 1':3 - """)
    A = akkorde('Im Im bVI V7 Im IVm V7 Im')
    B = akkorde('bVI bVII bIII Im bVI bVII V7 V7')
    C = akkorde('Im bVII bVI V7 Im bVII bVI V7')
    beat = {'K': 'x..xx...', 'S': '..x...x.', 'R': 'x.xox.xo', 'P': '..o...o.'}
    voll = {'K': 'x..xx..o', 'S': '..X...X.', 'O': 'o.o.o.o.', 'R': 'x.xxx.xx'}
    fuell = {'K': 'x...x...', 'S': 'x.xxx.xx', 'T': '.x......', 'M': '...x....', 'L': '.....x..'}

    def gehbass(t, akk, v=98):
        """Laufender Bass in Vierteln: Akkordtöne, am Taktende ein Leitton zum nächsten Akkord"""
        s = L.spuren['bass']
        for i, (a, d, root, toene, bass) in enumerate(akk):
            tief = lambda x: 28 + ((x + L.key) % 12 - 4) % 12                 # tiefste Lage auf dem Kontrabass, ab E
            g = tief(bass)
            terz = toene[1] - toene[0]
            nxt = tief(akk[(i + 1) % len(akk)][4])
            weg = [g, g + terz, g + 7, nxt + (1 if nxt <= g + 7 else -1)] if i % 2 == 0 else [g, g + 12, g + 7, nxt + (-1 if nxt > g else 1)]
            for k in range(int(d)):
                s.n(t + a + k, .8, weg[k], v + (4 if k % 2 == 0 else 0) + L.r.randint(-4, 4))
                if L.r.random() < .22:
                    s.n(t + a + k + .5, .3, weg[k], v - 18)

    def grund(t, n, akk, laut, muster, wirbel=True):
        L.trommel('trommel', t, n, muster, 98 + laut * 5, fuell if wirbel else None)
        L.spuren['trommel'].n(t, 1, 49, 106)
        gehbass(t, akk, 96 + laut * 5)
        L.schlag('klavier', t, akk, '.xx.xx.x' if laut else '..x..x..', 60, 79, 78 + laut * 10, .25, 4, .004)

    def strom(t, akk, muster, l=.4):
        s = L.spuren['e_git']
        for a, d, root, _, bass in akk:
            g = (bass + L.key) % 12 + 36
            g += 12 if g < 40 else 0
            for q in range(int(d * 2)):
                c = muster[q % len(muster)]
                if c != '.':
                    sechs = c == 'o'                                      # Rock'n'Roll-Wechsel Quinte und Sexte
                    for p in (g, g + (9 if sechs else 7), g + 12)[:3 if c == 'X' else 2]:
                        s.n(t + a + q * .5, l * (3 if c == 'X' else 1), p, 106)

    def stoss(t, akk, muster, v=96):
        """Bläserstöße im ganzen Satz"""
        L.schlag('blech', t, akk, muster, 57, 76, v, .22, 4, 0)
        L.schlag('bari', t, akk, muster, 40, 52, v, .22, 1, 0)
        for k in ('blech', 'bari'):
            L.spuren[k].regler.append((t, 2, 112))

    t = L.abschnitt('Vorspiel', 4)
    vor = akkorde('Im Im bVI V7')
    L.trommel('trommel', t, 4, {'F': 'x.xx....', 'L': '....x.xx', 'P': '..x...x.', 'K': 'x...x...'}, 96, fuell)
    gehbass(t, vor)
    L.singe('twang', t, m("1, 5,* 7,* 1:2 7,* 5,* 3 | 1, 5,* 7,* 1:2 3 2 1 | 6,:2 1 3:2 4 3 1 | #7,:2 2 5,:4 -"), 0, 100)
    stoss(t + 8, akkorde('bVI V7'), 'x.....xx')

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        grund(t, n, akk, 0, beat, n == 8)
        mel = [x for x in (strophe2 if zwei == 2 else strophe) if x[0] < n * 4]
        L.singe('sax', t, mel, 0, 98)
        for a, _, root, toene, _ in akk:                                  # gezupfte Gitarre: Grundton, Terz, Quinte
            for q, p in ((0, root), (1.5, root), (2, toene[1]), (3, toene[2])):
                L.spuren['twang'].n(t + a + q, .4, L.key + p - 12 * (p > 6), 92 if q == 0 else 82)
        L.flaeche('orgel', t, akk, 57, 74, 66 if not zwei else 78)
        if zwei:
            L.singe('alt', t, L.zweite(mel, akk, 1), 0, 86)
            stoss(t, akk, '.......x........'[:16], 92)

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1, voll)
        L.trommel('klatsch', t, 8, {'E': '..x...x.', 'A': 'o-o-o-o-'}, 92)
        L.singe('sax', t, refrain, 0, 106)
        L.singe('alt', t, L.zweite(refrain, B, -1), 0, 96)
        L.singe('trompete', t, gegen if not gross else refrain, 1 if not gross else 0, 96)
        L.flaeche('orgel', t, B, 57, 76, 92)
        strom(t, B, 'xxooxxoo')
        L.flaeche('oohs', t, B, 60, 79, 84)
        if gross:
            stoss(t, B, '...x..x.', 100)

    teil_strophe(0); teil_strophe(1); teil_refrain(False); teil_strophe(2); teil_refrain(False)

    # Brücke: nur Bass, Toms, Orgel, dann bauen die Bläser auf
    t = L.abschnitt('Brücke', 8)
    L.trommel('trommel', t, 8, {'K': 'x...x...', 'F': 'x..x....', 'L': '....x.x.', 'P': '..x...x.'}, 94, {'S': 'xxxxxxxx', 'K': 'x.x.x.x.'})
    L.spuren['trommel'].n(t, 1, 57, 100)
    gehbass(t, C, 98)
    L.flaeche('orgel', t, C, 57, 76, 96)
    ruf = m("-:8 | 5* 5* 7:2 5* 4* 5:2 | -:8 | #7* #7* 2':2 #7 5:2 - | -:8 | 5* 5* 7:2 2' 4' 2':2 | -:8 | 5 5 #7 #7 2' 2' 4' 4'")
    L.singe('trompete', t, ruf, 0, 100); L.singe('alt', t, L.zweite(ruf, C, -1), 0, 92)
    L.singe('twang', t, m("1:2 5,* 1* 3:2 1:2 | -:8 | 1:2 6,* 1* 4:2 3:2 | -:8 | 1:2 5,* 1* 3:2 5:2 | -:8 | 1:2 6,* 1* 4:2 6:2 | -:8"), 0, 104)
    L.schlag('klavier', t, C[4:], 'x.xx.xx.', 60, 81, 86, .2, 4, .004)
    stoss(t, C[4:], '....x.x.', 94)

    for k in (0, 1):                                                      # erst das Saxofon, dann übertrumpft es die Gitarre
        t = L.abschnitt('Solo', 8)
        grund(t, 8, A, 1, voll)
        L.trommel('klatsch', t, 8, {'E': '..x...x.'}, 92)
        L.singe('solo_git' if k else 'sax', t, solo if k else solo2, 0, 104, legato=1.0 if k else .92)
        L.flaeche('orgel', t, A, 57, 74, 80)
        strom(t, A, 'xxooxxoo')
        stoss(t, A, 'x......xx.......', 98)
    teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


def powern(L, spur, t, akk, muster, l=.3, v=104):
    """Starke Quinten auf der E-Gitarre. x kurz, X lang, o mit Sexte (Rock'n'Roll)"""
    s = L.spuren[spur]
    for a, d, root, _, bass in akk:
        g = (bass + L.key) % 12 + 36
        g += 12 if g < 40 else 0
        for q in range(int(round(d / L.raster))):
            c = muster[int(round(a / L.raster + q)) % len(muster)]
            if c != '.':
                for p in (g, g + (9 if c == 'o' else 7), g + 12):
                    s.n(t + a + q * L.raster, l * (3 if c == 'X' else 1), p, v + (8 if c == 'X' else 0) + L.r.randint(-4, 4))


# ---------------------------------------------------------------- Menü: das GermanKart-Thema
def menu():
    """Gute-Laune-Funk: Slap-Bass, Funkgitarre, Pfeifen, Klatschen, Bläsersatz und eine Melodie zum Mitsummen"""
    L = Lied('menu', 116, 65, swing=.03)
    m = lambda t: melodie(t)
    L.spur('trommel', 1, vol=.5, raum=.10, trommel=True, streu=.004, fx=lambda x: eq(eq(druck(x, -16, 3, .006, .1), 'tief', 90, 3), 'hoch', 7000, 2))
    L.spur('klatsch', 0, vol=-7, raum=.3, trommel=True, breit=.4)
    L.spur('bass', 36, vol=0, raum=.02, streu=.004, fx=kette(lambda x: eq(eq(x, 'glocke', 800, 2), 'tief', 85, 3), lambda x: druck(x, -18, 4)))
    L.spur('funk', 28, 8, vol=-8, pan=-.6, raum=.1, breit=-.6, fx=lambda x: eq(eq(x, 'hp', 220), 'hoch', 4500, 3))
    L.spur('git', 27, vol=-9, pan=.6, raum=.15, breit=-.6, fx=lambda x: eq(x, 'hp', 200))
    L.spur('orgel', 18, 17, vol=-10, pan=.3, raum=.15, ausdruck=True, fx=saettigung(1.5))
    L.spur('pfiff', 78, 17, vol=-3.5, pan=.05, raum=.32, ausdruck=True, breit=-.4)
    L.spur('marimba', 12, vol=-5, pan=-.25, raum=.2, breit=-.3)
    L.spur('blech', 61, 17, vol=-3.5, raum=.22, ausdruck=True, breit=.3)
    L.spur('trompete', 56, 17, vol=-2.5, pan=.12, raum=.25, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-6, pan=-.25, raum=.25, ausdruck=True, breit=-.4)
    L.spur('streich', 48, 17, vol=-8.5, raum=.35, ausdruck=True, breit=.4)
    L.spur('glocke', 9, vol=-10, pan=.3, raum=.4)
    L.spur('horn', 60, 17, vol=-5, pan=-.15, raum=.4, ausdruck=True)

    strophe = m("""3* 3* - 5 3* 2* 1:2 | - 5,* 1 2 3:2 - - | 4* 4* - 6 4* 3* 2:2 | - 6,* 1 2 4:2 3 2 | 3* 3* - 5 3* 2* 1:2 | - 5,* 1 2 3:2 5:2 | 4* 4* - 6 2':2 1' b7 | 7^:2 5* 5* ~2':3 - """)
    antwort = m("""-:4 - 5' 3' 1' | -:8 | -:4 - 4' 2' b7 | -:8 | -:4 - 5' 6' 5' | -:8 | -:4 - 2' 4' 6' | 5':4 -:4 """)
    refrain = m("""1 1 5^:2 3 5 6:2 | 5 3 2:2 7,:2 2:2 | 1 1 6^:2 5 6 1':2 | 6 5 4:2 1 4 6:2 | 5 5 1'^:2 5 6 1':2 | 2' 1' 7:2 5:2 2:2 | 4:2 6 5:2 7 2':2 | 1'^:4 - 5 6 7 """)
    gegen = m("""-:4 3':3 1' | 2':4 7:4 | -:4 1':3 6 | 1':4 4':4 | -:4 5':3 3' | 5':4 2':4 | 6:4 7:4 | 3':2 1':2 5:2 - - """)
    bruecke = m("""6:3 5 6:2 1':2 | 7:3 5 3:4 | 4:3 6 1':2 6:2 | 5:6 3:2 | 4:3 3 4:2 6:2 | 5:3 3 7:2 5:2 | 6:2 1':2 4':2 3':2 | 2'^:4 - 5 6 7 """)
    solo = m("""3' 1' 5 1' 3' 5' 3' 1' | 2' 1' b7 1' 5 3 1 3 | 4 6 1' 4' 6':2 4' 1' | 5' 4' 3' 2' 1' b7 5 b7 | 3'* 3'* 5' 3' 1' 3' 5' 1'' | 6':2 5' 3' 1':2 3' 5' | 6' 4' 2' 6 4' 2' 1' 6 | 7 2' 5' 7' 5':3 - """)
    A, B, C = akkorde('I I bVII IV I I bVII V'), akkorde('I V/VII VIm IV I V IV,V I'), akkorde('VIm IIIm IV I IIm IIIm IV V')
    beat = {'K': 'x..x..x.x.......', 'S': '....x..-....x..-', 'H': 'x-o-x-o-x-o-x-oo', 'O': '..............o.'}
    voll = {'K': 'x..x..x.x..x..o.', 'S': '....X..-....X.-o', 'O': '..o...o...o...o.', 'A': 'o-o-o-o-o-o-o-o-'}
    fuell = {'K': 'x..x..x.........', 'S': '....x..-x-xxxoxx', 'T': '..........x.....', 'L': '.............x..'}

    def grund(t, n, akk, laut, muster, ende=True):
        L.trommel('trommel', t, n, muster, 98 + laut * 5, fuell if ende else None)
        L.spuren['trommel'].n(t, 1, 49, 100)
        L.bass('bass', t, akk, '1..1..8.1.58.5.a' if laut else '1..1....1.8...5.', 98 + laut * 4, laenge=.3)
        L.schlag('funk', t, akk, 'x-.-x-ux.-x-.xu-' if laut else '..x-..xu..x-.-x.', 60, 77, 82 + laut * 4, .1, 4, .005)

    def stoss(t, akk, muster, v=96):
        L.schlag('blech', t, akk, muster, 58, 77, v, .2, 4, 0)
        L.spuren['blech'].regler.append((t, 2, 112))

    t = L.abschnitt('Vorspiel', 4)
    vor = akkorde('I bVII IV V')
    L.trommel('klatsch', t, 4, {'E': '....x.......x...', 'Q': 'o-o-o-o-o-o-o-o-'}, 92)
    L.trommel('trommel', t, 4, {'K': 'x...x...x...x...', 'H': '..o...o...o...o.'}, 92, fuell)
    L.bass('bass', t, vor, '1..1....1.8...5.', 98, laenge=.3)
    L.singe('pfiff', t, m("5:2 3* 5* 1':2 5:2 | 4:2 2* 4* b7:2 4:2 | 6:2 4* 6* 1':2 4':2 | 2' 1' 7 6 5:4"), 1, 92)
    L.schlag('funk', t, vor[2:], '..x-..xu..x-.-x.', 60, 77, 80, .1, 4, .005)
    stoss(t + 12, akkorde('V'), '........x..xx.x.', 100)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        grund(t, n, akk, 0, beat, n == 8)
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('marimba', t, mel, 1, 98)
        L.singe('pfiff', t, mel, 1, 88)
        L.trommel('klatsch', t, n, {'E': '....x.......x...'}, 88)
        L.flaeche('orgel', t, akk, 58, 75, 66)
        if zwei:
            L.singe('trompete', t, [x for x in antwort if x[0] < n * 4], 0, 88)
            L.zupfen('git', t, akk, [0, None, 2, 1, None, 3, 2, None], 60, 79, 74, .25, .2)
            stoss(t, akk, '......x.........................', 92)

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1, voll)
        L.trommel('klatsch', t, 8, {'E': '....x.......x.x.'}, 94)
        L.singe('trompete', t, refrain, 0, 104)
        L.singe('blech', t, refrain, 0, 96)
        L.singe('posaune', t, L.zweite(refrain, B, -1), 0, 92)
        L.singe('glocke', t, refrain, 1, 84)
        L.flaeche('streich', t, B, 60, 81, 84)
        L.singe('pfiff', t, gegen, 0, 90)
        L.schlag('git', t, B, 'x..x..x.x..x..x.', 55, 74, 80, .2, 4, .008)
        L.flaeche('orgel', t, B, 58, 77, 80)
        if gross:
            L.singe('marimba', t, solo[:0] + [x for x in m("5 3 1 3 5 3 1 3 | 5 2 7, 2 5 2 7, 2 | 6 3 1 3 6 3 1 3 | 6 4 1 4 6 4 1 4 | 5 3 1 3 5 3 1 3 | 5 2 7, 2 5 2 7, 2 | 6 4 1 4 7 5 2 5 | 5 3 1 3 5:4")], 1, 88)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    t = L.abschnitt('Brücke', 8)
    L.trommel('trommel', t, 8, {'K': 'x.......x.o.....', 'X': '....x.......x...', 'H': 'o-o-o-o-o-o-o-o-'}, 92, fuell)
    L.spuren['trommel'].n(t, 1, 57, 92)
    L.bass('bass', t, C, '1.....1.5.....a.', 92, laenge=.7)
    L.singe('horn', t, bruecke, 0, 94)
    L.singe('streich', t, bruecke, 1, 88)
    L.flaeche('orgel', t, C, 57, 74, 78)
    L.zupfen('git', t, C, [0, 1, 2, 3, 2, 1, 2, 1], 57, 77, 80, .25, .5)
    L.zupfen('marimba', t, C, [0, 2, 1, 3], 65, 84, 76, .5, .3)
    stoss(t + 28, akkorde('V'), '........x..xx.xx', 102)

    t = L.abschnitt('Solo', 8)
    grund(t, 8, A, 1, voll)
    L.trommel('klatsch', t, 8, {'E': '....x.......x...'}, 92)
    L.singe('pfiff', t, [x for x in solo if x[0] < 16], 0, 96)
    L.singe('trompete', t, [x for x in solo if x[0] >= 16], 0, 100)
    L.flaeche('orgel', t, A, 58, 75, 78)
    stoss(t, A, 'x.....x.........', 94)
    teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


# ---------------------------------------------------------------- Hamburg: Landungsbrücken und Alter Elbtunnel
def hamburg2():
    """Ska-Punk: Gitarre auf den Nachschlägen, Posaune und Trompete, im Tunnel wird es zum Dub mit viel Echo"""
    import synth
    L = Lied('hamburg2', 172, 62, raster=.5)
    m = lambda t: melodie(t)
    L.spur('trommel', 1, vol=.5, raum=.10, trommel=True, streu=.004, fx=lambda x: eq(druck(x, -16, 3, .006, .1), 'hoch', 7000, 2))
    L.spur('klatsch', 0, vol=-9, raum=.3, trommel=True, breit=.4)
    L.spur('bass', 34, vol=.5, raum=.02, streu=.004, fx=kette(lambda x: eq(x, 'glocke', 900, 4), saettigung(1.8), lambda x: druck(x, -18, 4)))
    L.spur('ska', 27, vol=-6, pan=-.55, raum=.14, breit=-.6, fx=lambda x: eq(eq(x, 'hp', 260), 'hoch', 4200, 4))
    L.spur('orgel', 18, 17, vol=-8, pan=.45, raum=.14, ausdruck=True, breit=-.3, fx=saettigung(1.6))
    L.spur('e_git', 27, vol=-6, raum=.08, breit=.6, fx=ampere(28, 4400))
    L.spur('trompete', 56, 17, vol=-2.5, pan=.2, raum=.22, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-2, pan=-.15, raum=.22, ausdruck=True, breit=-.4)
    L.spur('sax', 66, 17, vol=-4, pan=.05, raum=.2, ausdruck=True, breit=-.4, fx=saettigung(1.4))
    L.spur('akko', 21, 18, vol=-3.5, pan=.3, raum=.2, ausdruck=True, breit=-.3)
    L.spur('melodica', 22, 17, vol=-1.5, raum=.4, ausdruck=True, breit=-.3, fx=echo(60 / 172 * 1.5, .5, .5))
    L.spur('dub', 27, vol=-7, pan=-.3, raum=.4, breit=-.4, fx=kette(lambda x: eq(x, 'hp', 300), echo(60 / 172 * 1.5, .55, .6)))
    L.spur('oohs', 52, 17, vol=-9, raum=.4, ausdruck=True, breit=.5)

    strophe = m("""3 3* - 3 5 3 1:2 | - 5,* 1 3 2 1 6,:2 | 4 4* - 4 6 4 1:2 | - 6,* 1 4 3 2 1:2 | 3 3* - 3 5 3 5:2 | 6 5* - 3 1:2 3:2 | 2 2* - 4 6 5 4:2 | 5* 5* 5 6 7:2 - - """)
    refrain = m("""5^:2 5 6 5 3 1:2 | 2^:3 3 2:2 7,:2 | 1:2 1 2 3 5 6:2 | 5 6:2 4:2 1:3 | 5^:2 5 6 5 3 1':2 | 7^:3 1' 7:2 5:2 | 6 6 4 6 1'^:2 6 4 | 5^:2 3 1:2 - - - """)
    gegen = m("""-:4 5':2 3':2 | -:4 2':2 5':2 | -:4 6':2 3':2 | -:4 4':2 1':2 | -:4 3':2 5':2 | -:4 2':2 7:2 | -:4 4':2 6':2 | 5'* 5'* - 3'* 5'* 1''* - - """)
    dub = m("""1'^:3 7 6:2 5:2 | 6:4 - - 4 5 | 3:3 5 3:2 1:2 | 2:6 - - | 1'^:3 7 6:2 3':2 | 1':4 - - 4 6 | 2:2 4:2 6:2 1':2 | 7:3 5 2':4 """)
    solo = m("""1' 5 3 5 1' 3' 2' 1' | 6 4 6 1' 4' 3' 1' 6 | 5 3 5 1' 5' 3' 1' 5 | 7 5 7 2' 5':2 4' 2' | 3' 3'* - 3' 2' 1' 5 3 | 4 6 1' 4' 6':2 4' 1' | 7 2' 5' 4' 2' 7 5 7 | 1'* 5* 1'^:4 - - """)
    A, B = akkorde('I I IV IV I VIm IIm V'), akkorde('I V VIm IV I V IV I')
    C, S = akkorde('VIm IV I V VIm IV IIm V'), akkorde('I IV I V I IV V I')
    beat = {'K': 'x...x...', 'S': '..x...x.', 'H': 'xoxoxoxo'}
    voll = {'K': 'x..xx..x', 'S': '..X...X.', 'O': 'x.x.x.x.', 'C': '........'}
    fuell = {'K': 'x...x...', 'S': 'x.x.xxxx', 'T': '.x......', 'L': '...x....'}

    def grund(t, n, akk, laut, muster, ende=True):
        L.trommel('trommel', t, n, muster, 98 + laut * 5, fuell if ende else None)
        L.spuren['trommel'].n(t, 1, 49, 106)
        L.bass('bass', t, akk, '1.3.5.8.' if not laut else '11115555', 98 + laut * 3, laenge=.42)
        L.schlag('ska', t, akk, '.x.x.x.x', 60, 77, 92, .13, 4, .004)
        L.schlag('orgel', t, akk, '.x.x.x.x', 62, 79, 84, .16, 3, 0)
        L.spuren['orgel'].regler.append((t, 2, 104))

    def satz(t, akk, muster, v=98):
        for k, u, o in (('trompete', 67, 79), ('sax', 60, 70), ('posaune', 50, 62)):
            L.schlag(k, t, akk, muster, u, o, v, .2, 1, 0)
            L.spuren[k].regler.append((t, 2, 114))

    t = L.abschnitt('Vorspiel', 4)
    vor = akkorde('I IV V V')
    L.trommel('trommel', t, 4, {'S': 'x.xx.xx.', 'K': 'x...x...'}, 96, fuell)
    L.schlag('ska', t, vor, '.x.x.x.x', 60, 77, 92, .13, 4, .004)
    L.bass('bass', t, vor[2:], '11111111', 98, laenge=.42)
    L.singe('trompete', t, m("5* 5* - 5 1' 5 3':2 | 4'* 4'* - 4' 3' 1' 6:2 | 7* 7* - 2' 7 5 2':2 | 5':3 4' 2':2 7:2"), 0, 102)
    L.singe('posaune', t, L.zweite(m("5* 5* - 5 1' 5 3':2 | 4'* 4'* - 4' 3' 1' 6:2 | 7* 7* - 2' 7 5 2':2 | 5':3 4' 2':2 7:2"), vor, -1), 0, 98)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        grund(t, n, akk, 0, beat, n == 8)
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('posaune' if not zwei else 'akko', t, mel, 0, 100)
        if zwei:
            L.singe('sax', t, L.zweite(mel, akk, 1), 0, 88)
            satz(t, akk, '......x.........', 92)
        else:
            L.singe('akko', t, mel, 0, 74)
        L.trommel('klatsch', t, n, {'A': 'o-o-o-o-'}, 80)

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1, voll)
        powern(L, 'e_git', t, B, 'xxxxxxxx' if not gross else 'X..X..X.', .4)
        L.singe('trompete', t, refrain, 0, 106)
        L.singe('posaune', t, L.zweite(refrain, B, -1), 0, 100)
        L.singe('akko', t, refrain, 0, 92)
        L.flaeche('oohs', t, B, 60, 79, 88)
        L.singe('sax', t, gegen, -1, 90)
        L.trommel('klatsch', t, 8, {'E': '..x...x.'}, 92)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    t = L.abschnitt('Tunnel', 8)                                     # halbes Tempo, Echo überall
    L.trommel('trommel', t, 8, {'K': '....x...', 'X': '....x...', 'H': 'o-xoo-xo'}, 96, {'K': 'x...x...', 'S': 'x.x.xxxx', 'T': '....x...', 'L': '.....x..'})
    L.bass('bass', t, C, '1..1.5.8', 104, laenge=.8)
    L.schlag('dub', t, C, '..x.....', 60, 77, 96, .12, 4, .004)
    L.schlag('orgel', t, C, '-o.o-o.o', 60, 77, 78, .14, 3, 0)
    L.singe('melodica', t, dub, 0, 98)
    L.flaeche('oohs', t, C, 55, 74, 74)

    t = L.abschnitt('Solo', 8)
    grund(t, 8, S, 1, voll)
    L.singe('sax', t, [x for x in solo if x[0] < 16], 0, 106)
    L.singe('trompete', t, [x for x in solo if x[0] >= 16], 0, 104)
    powern(L, 'e_git', t, S, 'X.......', .5)
    satz(t, S[4:], 'x..x....', 92)
    teil_refrain(True); teil_strophe(True); teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


# ---------------------------------------------------------------- Berlin: Brandenburger Tor und Spree
def berlin():
    """Elektro aus dem Klub: gerade Bassdrum, atmende Flächen, gezupfte Synthesizer, und ein Leierkasten mittendrin"""
    import synth
    L = Lied('berlin', 130, 57, skala=MOLL)
    m = lambda t: melodie(t, MOLL)
    pump = synth.pumpe(L, .72)
    L.spur('kick', 0, vol=1.5, raum=.0, ton=synth.maschine, streu=0)
    L.spur('takt', 0, vol=-1.5, raum=.10, ton=synth.maschine, streu=0, fx=lambda x: eq(x, 'hoch', 6000, 3))
    L.spur('perk', 25, vol=-9, raum=.18, trommel=True, breit=.3, streu=.002)
    L.spur('bass', 0, vol=-1, raum=.0, ton=synth.bass, fx=kette(synth.pumpe(L, .5, .4), lambda x: eq(x, 'tief', 90, 2)))
    L.spur('flaeche', 0, vol=-6.5, raum=.25, ton=synth.flaeche, breit=.3, fx=kette(lambda x: eq(x, 'hoch', 3000, 6), pump))
    L.spur('zupf', 0, vol=-5.5, raum=.2, ton=synth.zupf, fx=kette(lambda x: eq(x, 'hoch', 3500, 5), synth.echo(60 / 130 * .75, .5, .42), synth.pumpe(L, .35)))
    L.spur('leit', 0, vol=-1.5, raum=.22, ton=synth.leit, fx=kette(lambda x: eq(x, 'hoch', 3000, 6), synth.echo(60 / 130 * .75, .4, .2)))
    L.spur('leier', 20, 17, vol=-3, pan=.1, raum=.25, ausdruck=True, breit=-.2, fx=lambda x: eq(eq(x, 'hp', 300), 'glocke', 1800, 4))
    L.spur('marimba', 12, vol=-4.5, pan=-.2, raum=.25, breit=-.2, fx=synth.echo(60 / 130 * .75, .35, .25))
    L.spur('streich', 48, 17, vol=-8, raum=.35, ausdruck=True, breit=.4, fx=synth.pumpe(L, .4))
    L.spur('oohs', 53, 17, vol=-9, raum=.45, ausdruck=True, breit=.4)

    strophe = m("""1^ - 1 3 - 4 5:2 | - 5 4 3 1 - 7,:2 | 1^ - 1 3 - 6 5:2 | 4 - 4 3 2:2 7,:2 | 1^ - 1 3 - 4 5:2 | - 5 7 5 1':2 5:2 | 6^ - 6 5 3:2 1:2 | 2 - 4 2 7,:4 """)
    refrain = m("""1'^:3 5:3 3':2 | 1'^:3 6:3 3':2 | 7^:3 5:3 3':2 | 2'^:3 7:3 4' 2' | 1'^:3 5:3 5':2 | 4' 3' 1':2 6:2 1':2 | 3'^:3 1':3 7:2 | 2'^:2 2' 4' 2':2 7:2 """)
    unter = m("""5:4 3:4 | 6:4 1':4 | 5:4 7:4 | 4:4 2':4 | 5:4 1':4 | 6:4 4:4 | 7:4 5:4 | 4:2 7:2 2':4 """)
    leier = m("""1' 7 1':2 5:2 3:2 | 6 5 6:2 1':4 | 7 6 7:2 5:2 3:2 | 4 3 4:2 7:4 | 1' 7 1':2 3':2 5':2 | 4' 3' 1':2 6:4 | 7 1' 2':2 5:2 7:2 | 2' 1' 7 6 7:4 """)
    A, B = akkorde('Im Im bVI bVII Im Im bVI bVII'), akkorde('Im bVI bIII bVII Im bVI bIII bVII')

    def takt(t, n, stark, hut=True, wirbel=True):
        for b in range(n):
            for q in range(4):
                L.spuren['kick'].n(t + b * 4 + q, .3, 36, 104)
                if hut:
                    L.spuren['takt'].n(t + b * 4 + q + .5, .3, 46, 84 if stark else 66)
            if stark:
                for q in range(16):
                    if q % 4 != 2:
                        L.spuren['takt'].n(t + b * 4 + q * .25, .1, 42, 62 if q % 2 else 74)
            for q in (1, 3):
                L.spuren['takt'].n(t + b * 4 + q, .3, 39, 104)
            if stark and b % 2:
                L.spuren['takt'].n(t + b * 4 + 3.75, .3, 39, 70)
        if wirbel:
            for q in range(8):
                L.spuren['takt'].n(t + n * 4 - 2 + q * .25, .2, 38, 60 + q * 6)
        L.spuren['takt'].n(t, 1, 49, 92)

    def tiefe(t, akk, muster, v=100):
        for a, d, root, _, b in akk:
            g = 28 + ((b + L.key) % 12 - 4) % 12
            for q in range(int(d * 4)):
                c = muster[int(a * 4 + q) % len(muster)]
                if c != '.':
                    L.spuren['bass'].n(t + a + q * .25, .22 if c != 'l' else .42, g + {'x': 0, 'l': 0, '8': 12, '7': 10}[c], v)

    t = L.abschnitt('Vorspiel', 4)
    vor = akkorde('Im bVI bIII bVII')
    L.zupfen('zupf', t, vor, [0, 2, 3, 2, 1, 3, 2, 4], 57, 81, 92, .25, .2)
    takt(t, 4, False, False)
    L.spuren['takt'].n(t + 12, 4, 45, 84)
    tiefe(t + 8, akkorde('bIII bVII'), '..x...x...x...x.', 96)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        takt(t, n, zwei, True, n == 8)
        tiefe(t, akk, '..x...x...x..x8.' if not zwei else 'x.xx8.x.x.xx8.7.')
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('marimba', t, mel, 1, 102)
        L.singe('zupf', t, mel, 0, 88)
        L.flaeche('flaeche', t, akk, 57, 74, 70)
        L.trommel('perk', t, n, {'W': '..o.....o..o....', 'J': '......o.......oo'}, 84)
        if zwei:
            L.zupfen('zupf', t, akk, [0, 1, 2, 3, 2, 1, 3, 2], 69, 88, 66, .25, .2)
            L.flaeche('streich', t, akk, 60, 79, 78)

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        takt(t, 8, True)
        tiefe(t, B, 'x.x8x.x8x.x8x.x8' if not gross else 'x.xx8.xxx.xx8.x8')
        L.singe('leit', t, refrain, 0, 104)
        L.singe('leit', t, L.zweite(refrain, B, -1), 0, 74)
        L.flaeche('flaeche', t, B, 57, 77, 96, stimmen=5)
        L.zupfen('zupf', t, B, [0, 2, 1, 3, 2, 4, 3, 1], 69, 93, 80, .25, .2)
        L.flaeche('oohs', t, B, 60, 79, 86)
        L.trommel('perk', t, 8, {'W': '..o.....o..o....', 'G': '-.o.-.o.-.o.-.o.'}, 84)
        if gross:
            L.singe('streich', t, unter, 1, 92)
            L.singe('leier', t, refrain, 1, 78)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    t = L.abschnitt('Leierkasten', 8)                                # alles weg, nur der Leierkasten, dann baut es sich wieder auf
    L.singe('leier', t, leier, 1, 104)
    L.singe('leier', t, L.zweite(leier, B, -1), 1, 84)
    L.schlag('leier', t, B, '..x...x...x...x.', 57, 72, 78, .2, 3, 0)
    L.flaeche('flaeche', t, B[4:], 57, 74, 76)
    for b in range(4):
        L.spuren['kick'].n(t + b * 4, .3, 36, 92)
        L.spuren['takt'].n(t + b * 4 + 2, .3, 39, 78)
    for q in range(8):
        L.spuren['kick'].n(t + 16 + q, .3, 36, 98)
    for q in range(16):
        L.spuren['kick'].n(t + 24 + q * .5 if q < 8 else t + 28 + (q - 8) * .25, .2, 36, 88 + q)
    for q in range(32):
        L.spuren['takt'].n(t + 24 + q * .25, .2, 38, 44 + q * 2)
    L.spuren['takt'].n(t + 28, 4, 45, 100)
    L.zupfen('zupf', t, B[4:], [0, 2, 3, 2, 1, 3, 2, 4], 57, 81, 84, .25, .2)

    t = L.abschnitt('Solo', 8)
    takt(t, 8, True)
    tiefe(t, B, 'x.xx8.xxx.xx8.x8')
    L.singe('zupf', t, m("""1' 3' 5' 3' 1' 5 1' 3' | 6 1' 3' 6' 3' 1' 6 1' | 5 7 3' 5' 3' 7 5 7 | 4 7 2' 4' 7' 4' 2' 7 | 1' 5' 3' 1'' 5' 3' 5' 1'' | 6' 3' 1' 6 1' 3' 6' 1'' | 7' 5' 3' 7 3' 5' 7' 5' | 4' 2' 7 4 7 2' 4' 7' """), 0, 104)
    L.singe('leit', t, unter, 0, 84)
    L.flaeche('flaeche', t, B, 57, 77, 92, stimmen=5)
    teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


# ---------------------------------------------------------------- Berlin: Alexanderplatz und U-Bahn
def berlin2():
    """Tanzorchester der Zwanziger auf Klubbeat: Klarinette, gestopfte Trompete, Banjo, Kontrabass, und im Tunnel rattern die Schienen"""
    import synth
    L = Lied('berlin2', 126, 60, swing=.13, skala=MOLL, raster=.5)
    m = lambda t: melodie(t, MOLL)
    L.spur('kick', 0, vol=.5, raum=.0, ton=synth.maschine, streu=0)
    L.spur('takt', 0, vol=-5, raum=.12, ton=synth.maschine, streu=0, fx=lambda x: eq(x, 'hoch', 7000, -3))
    L.spur('besen', 40, vol=-1, raum=.15, trommel=True, breit=.3, streu=.004, fx=lambda x: druck(x, -18, 3))
    L.spur('bass', 32, vol=.5, raum=.03, streu=.005, fx=kette(lambda x: eq(eq(x, 'glocke', 900, 4), 'tief', 90, 2), lambda x: druck(x, -18, 4)))
    L.spur('tief', 0, vol=-8, raum=.0, ton=synth.bass, fx=synth.pumpe(L, .5, .4))
    L.spur('banjo', 105, vol=-7.5, pan=-.45, raum=.12, breit=-.4, fx=lambda x: eq(eq(x, 'hp', 220), 'hoch', 5000, 2))
    L.spur('klavier', 1, vol=-6.5, pan=.35, raum=.14, breit=-.1, fx=lambda x: eq(eq(x, 'hp', 180), 'hoch', 4500, 3))
    L.spur('klari', 71, 17, vol=-.5, pan=.1, raum=.24, ausdruck=True, breit=-.4)
    L.spur('stopf', 59, 17, vol=-2.5, pan=-.18, raum=.26, ausdruck=True, breit=-.4, fx=lambda x: eq(x, 'glocke', 2400, 3))
    L.spur('trompete', 56, 17, vol=-3, pan=-.1, raum=.24, ausdruck=True, breit=-.3)
    L.spur('posaune', 57, 17, vol=-5, pan=-.35, raum=.22, ausdruck=True, breit=-.4)
    L.spur('sax', 66, 17, vol=-2.5, pan=.2, raum=.22, ausdruck=True, breit=-.4, fx=saettigung(1.4))
    L.spur('xylo', 13, vol=-7, pan=.4, raum=.22, breit=-.3)
    L.spur('geige', 40, 17, vol=-6.5, pan=-.3, raum=.3, ausdruck=True, breit=-.5)
    L.spur('flaeche', 0, vol=-12, raum=.25, ton=synth.flaeche, breit=.3, fx=kette(lambda x: eq(x, 'hoch', 3000, 4), synth.pumpe(L, .72)))

    strophe = m("""5* #4 5* 1' - 3' 1':2 | #7* #6 #7* 2' - 4' 2':2 | 3' 1' 5 3 5:2 1'* - | 2' 1' #7 6 5:4 |
                   6* 5 6* 1' - 4' 1':2 | 5* #4 5* 1' - 3' 1':2 | 6 1' 3' 1' 2' 1' #7 5 | 1'* 5* 3* 5* 1:2 - - """)
    refrain = m("""1'^:3 2' 3':2 5'* - | 4'^:3 3' 1':2 6* - | 3'^:3 4' 5':2 3'* - | 5'^:2 4' 2' #7:4 |
                   1'^:3 2' 3':2 5'* - | 6'^:3 5' 3':2 1'* - | 4' 3' 1' 4' 2' 1' #7 2' | 1'^* 1'* - 5 1':2 - - """)
    gegen = m("""3:4 5:4 | 6:4 1':4 | 7:4 5:4 | #7:4 5:2 4:2 | 3:4 5:4 | 1':4 6:4 | 6:4 #7:4 | 5:2 3:2 1:2 - - """)
    antwort = m("""-:4 - 5'* 5'* - | -:4 - 6'* 6'* - | -:4 - 5'* 5'* - | -:4 - 4' 2' #7 | -:4 - 5'* 5'* - | -:4 - 6'* 6'* - | -:8 | -:2 5'* 4'* 3':2 - - """)
    schiene = m("""1:3 3 5:4 | 4:3 3 1:4 | 4:3 6 1':4 | 6:3 5 4:4 | 3:3 5 1':4 | 7:3 5 3:4 | 4:2 6:2 1':2 4':2 | 2':3 1' #7:4 """)
    solo = m("""5 1' 3' 5' 3' 1' 5 #4 | 5 #7 2' 4' 2' #7 5 #4 | 3' 5' 3' 1' 5 1' 3' 5' | 4' 2' #7 5 4 5 #7 2' |
                4' 6' 4' 1' 6 1' 4' 6' | 5' 3' 1' 5 3 5 1' 3' | 6 1' 3' 6' 5' 4' 2' #7 | 1' 5 3 5 1'* - - - """)
    A, B = akkorde('Im V7 Im V7 IVm Im bVI,V7 Im'), akkorde('Im bVI bIII V7 Im bVI IVm,V7 Im')
    C = akkorde('Im IVm IVm bVI Im bIII IVm V7')

    def beat(t, n, stark, wirbel=True):
        for b in range(n):
            for q in range(4):
                L.spuren['kick'].n(t + b * 4 + q, .3, 36, 100)
                L.spuren['takt'].n(t + b * 4 + q + .5, .3, 46 if stark else 42, 78 if stark else 70)
            for q in (1, 3):
                L.spuren['takt'].n(t + b * 4 + q, .3, 39, 100 if stark else 84)
        if wirbel:
            for q in range(4):
                L.spuren['takt'].n(t + n * 4 - 2 + q * .5, .2, 38, 74 + q * 9)
        L.spuren['takt'].n(t, 1, 49, 88)
        L.trommel('besen', t, n, {'S': 'o.x-o.x-', 'R': 'x.xox.xo'} if not stark else {'S': '..x...xo', 'R': 'x.xox.xo', 'T': '.......-'}, 92)

    def grund(t, akk, stark):
        L.bass('bass', t, akk, '1.5.1.5a' if not stark else '1.3.5.8.', 102, laenge=.8)
        L.schlag('banjo', t, akk, '..x-..x-' if not stark else '.xx-.xx-', 60, 79, 88, .16, 4, .009)
        L.schlag('klavier', t, akk, '..x...x.', 60, 77, 82, .18, 4, .003)
        if stark:
            for a, d, _, _, b in akk:
                g = 28 + ((b + L.key) % 12 - 4) % 12
                for q in range(int(d)):
                    L.spuren['tief'].n(t + a + q + .5, .4, g, 96)

    # Vorspiel: knisternder Plattenspieler, dann der Klub
    t = L.abschnitt('Vorspiel', 4)
    vor = akkorde('Im bVI IVm,V7 Im')
    auftakt = m("""1'* 5* 3* 5* 1':2 3':2 | 6'^:3 5' 3':2 1'* - | 4' 3' 1' 4' 2' 1' #7 2' | 1'^:2 - - 5 #5 6 #7 """)
    L.singe('stopf', t, auftakt, 0, 100)
    L.schlag('klavier', t, vor, '..x...x.', 60, 77, 84, .18, 4, .003)
    L.bass('bass', t, vor, '1...5...', 96, laenge=.9)
    L.trommel('besen', t, 2, {'S': '..x...x.', 'R': 'o.o-o.o-'}, 84)
    for q in range(8):
        L.spuren['kick'].n(t + 8 + q, .3, 36, 84 + q * 2)
    for q in range(8):
        L.spuren['takt'].n(t + 12 + q * .5, .2, 38, 50 + q * 7)
    L.spuren['takt'].n(t + 12, 4, 45, 84)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        beat(t, n, False, n == 8)
        grund(t, akk, False)
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('klari', t, mel, 0, 98)
        if zwei:
            L.singe('stopf', t, L.zweite(mel, akk, -1), 0, 88)
            L.singe('xylo', t, mel, 1, 78, vib=False)
            L.flaeche('flaeche', t, akk, 60, 77, 66)
        else:
            L.schlag('posaune', t, akk, '......x.', 53, 65, 78, .2, 1, 0)
            L.spuren['posaune'].regler.append((t, 2, 104))

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        beat(t, 8, True)
        grund(t, B, True)
        L.singe('trompete', t, refrain, 0, 104)
        L.singe('klari', t, L.zweite(refrain, B, 1) if gross else refrain, 0, 94)
        L.singe('sax', t, L.zweite(refrain, B, -1), 0, 88)
        L.singe('posaune', t, gegen, -1, 96)
        L.flaeche('flaeche', t, B, 60, 79, 88, stimmen=5)
        L.singe('xylo', t, antwort, 0, 92, vib=False)
        if gross:
            L.singe('geige', t, refrain, 1, 84)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    t = L.abschnitt('U-Bahn', 8)                                     # die Räder schlagen über die Schienenstöße, darüber eine dunkle Klarinette
    for b in range(8):
        for q, v in ((0, 92), (.25, 78), (2, 88), (2.25, 74)):
            L.spuren['takt'].n(t + b * 4 + q, .2, 38, v - 22)
        L.spuren['kick'].n(t + b * 4, .3, 36, 92)
        L.spuren['kick'].n(t + b * 4 + 2, .3, 36, 84)
    L.trommel('besen', t, 8, {'S': '-o-o-o-o', 'R': '..o...o.'}, 90, {'S': 'x.xoxxxx', 'T': '....x...', 'L': '......x.'})
    L.bass('bass', t, C, '1..11..5', 104, laenge=.6)
    L.singe('klari', t, schiene, -1, 104)
    L.singe('geige', t + 16, [[a - 16, *r] for a, *r in L.zweite(schiene, C, 1) if a >= 16], 0, 84)
    L.schlag('klavier', t, C, '-..o-..o', 55, 72, 84, .2, 3, .003)
    L.zupfen('xylo', t + 16, akkorde('Im bIII IVm V7'), [0, 2, 1, 3], 72, 91, 74, .5, .2)
    L.spuren['takt'].n(t + 28, 4, 45, 100)

    t = L.abschnitt('Solo', 8)
    beat(t, 8, True)
    grund(t, A, True)
    L.singe('klari', t, [x for x in solo if x[0] < 16], 0, 108)
    L.singe('sax', t, [x for x in solo if x[0] >= 16], 0, 104)
    L.singe('klari', t + 16, [[a - 16, *r] for a, *r in L.zweite(solo, A, 1) if a >= 16], 0, 84)
    L.schlag('trompete', t, A, 'x..x....', 67, 77, 92, .2, 2, 0)
    L.schlag('posaune', t, A, 'x..x....', 53, 65, 92, .2, 1, 0)
    for s in ('trompete', 'posaune'):
        L.spuren[s].regler.append((t, 2, 108))
    teil_refrain(True); teil_strophe(True); teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


# ---------------------------------------------------------------- Berlin: Olympiastadion und Grunewald
def berlin3():
    """Stadionrock: große Trommeln, klatschende Ränge, Gitarren und Trompeten. Im Wald antworten sich zwei Hörner"""
    L = Lied('berlin3', 150, 62, raster=.5)
    m = lambda t: melodie(t)
    L.spur('trommel', 16, vol=1, raum=.16, trommel=True, streu=.004, fx=lambda x: eq(eq(druck(x, -16, 3.5, .006, .1), 'tief', 85, 3), 'hoch', 6000, 4))
    L.spur('klatsch', 0, vol=-4.5, raum=.5, trommel=True, breit=.6, streu=.012)
    L.spur('pauke', 47, vol=-5, raum=.4)
    L.spur('bass', 34, vol=.5, raum=.02, streu=.004, fx=kette(lambda x: eq(x, 'glocke', 900, 4), saettigung(2.2), lambda x: druck(x, -18, 4)))
    L.spur('git_l', 27, vol=-5, pan=-.8, raum=.06, breit=-.8, fx=ampere(28, 5000, 3))
    L.spur('git_r', 28, vol=-5, pan=.8, raum=.06, breit=-.8, fx=ampere(27, 4800, 3))
    L.spur('leit', 27, vol=-2, pan=.05, raum=.28, breit=-.6, fx=kette(ampere(30, 6000, 5), echo(60 / 150 * .75, .35, .16)))
    L.spur('trompete', 56, 17, vol=-2, pan=-.12, raum=.3, ausdruck=True, breit=-.4)
    L.spur('trompete2', 56, 17, vol=-5, pan=.25, raum=.3, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-5, pan=-.3, raum=.3, ausdruck=True, breit=-.4)
    L.spur('horn', 60, 17, vol=-1, pan=-.25, raum=.55, ausdruck=True)
    L.spur('horn2', 60, 17, vol=-2.5, pan=.3, raum=.6, ausdruck=True)
    L.spur('raenge', 53, 17, vol=-3.5, raum=.6, ausdruck=True, breit=.7)
    L.spur('chor', 52, 17, vol=-7, raum=.55, ausdruck=True, breit=.5)
    L.spur('pizz', 45, vol=-5, pan=.2, raum=.3, breit=.4)
    L.spur('floete', 73, 17, vol=-6, pan=.35, raum=.4, ausdruck=True, breit=-.3)
    L.spur('streich', 48, 17, vol=-9, raum=.4, ausdruck=True, breit=.4)

    strophe = m("""1^ 1* 3 5:2 3* 5* - | 5 5* 6 5 3:2 1:2 | 4^ 4* 6 1':2 6* 4* - | 5 3 1 2 3:2 5,:2 |
                   1^ 1* 3 5:2 1'* 5* - | 1' 7 6 5 6:2 3:2 | 4 4* 3 2 4:2 6* - | 5:2 5* 6* 7:2 - - """)
    refrain = m("""1'^:2 1'* 7 6:2 1'* - | 4'^:2 3' 1' 6:4 | 5^:2 5* 6 1':2 3'* - | 2'^:3 3' 2':4 |
                   1'^:2 1'* 7 6:2 3'* - | 4'^:2 3' 4' 1':4 | 2' 4' 6':2 5' 4' 2' 7 | 1'^:3 5 1':2 - - """)
    rufe = m("""6:4 5:2 3:2 | 4:4 6:4 | 5:4 3:4 | 2:4 5:4 | 6:4 5:2 3:2 | 4:4 6:4 | 6:4 7:4 | 1':6 - - """)
    gegen = m("""6:4 1':4 | 1':4 6:4 | 3':4 1':4 | 7:4 2':4 | 1':4 3':4 | 1':4 6:4 | 4':4 2':4 | 3':6 - - """)
    wald = m("""1:3 1 3:2 5:2 | 5:3 3 1:4 | 4:3 4 6:2 1':2 | 1':3 6 4:4 | 1:3 3 5:2 1':2 | 3':3 1' 6:4 | 4:2 6:2 5:2 4:2 | 5:6 - - """)
    echo_ = m("""-:8 | -:4 5:3 3 | -:8 | -:4 1':3 6 | -:8 | -:4 3':3 1' | 6:4 4:4 | 7:6 - - """)
    solo = m("""6 1' 3' 1' 6 1' 3' 5' | 4' 3' 1' 6 4 6 1' 4' | 3' 5' 3' 1' 5 1' 3' 5' | 2' 5' 2' 7 5 7 2' 5' |
                6 3' 1' 6 1' 3' 6' 3' | 4' 6' 4' 1' 6 1' 4' 6' | 6' 5' 4' 2' 7 2' 4' 5' | 3':2 1':2 5' - - - """)
    A, B = akkorde('I I IV I I VIm IIm V'), akkorde('VIm IV I V VIm IV IIm,V I')
    C = akkorde('I I IV IV I VIm IIm V7')
    beat = {'K': 'x..xx...', 'S': '..X...X.', 'H': 'xoxoxoxo'}
    voll = {'K': 'x.xxx.x.', 'S': '..X...X.', 'R': 'x.x.x.x.', 'O': '.-.-.-.-'}
    fuell = {'K': 'x...x...', 'S': 'x.xxx.xx', 'T': '.x......', 'L': '.....x..'}

    def grund(t, n, akk, laut, ende=True):
        L.trommel('trommel', t, n, voll if laut else beat, 100 + laut * 5, fuell if ende else None)
        L.spuren['trommel'].n(t, 1, 49, 108)
        L.bass('bass', t, akk, '11111111' if laut else '1.11..5a', 100 + laut * 3, laenge=.42)
        for s, mu in (('git_l', 'xxxxxxxx' if laut else 'X..x....'), ('git_r', 'X..X..X.' if laut else 'x..x..xx')):
            powern(L, s, t, akk, mu, .3)

    # Vorspiel: Pauken, die Ränge klatschen, Trompetenruf
    t = L.abschnitt('Vorspiel', 4)
    L.trommel('klatsch', t, 4, {'E': 'x.x.xxx.', 'A': '....o-o.'}, 104)
    L.trommel('trommel', t, 2, {'K': 'x.x.xxx.', 'F': 'x.x.....'}, 100)
    L.trommel('trommel', t + 8, 2, {'K': 'x.x.xxx.', 'F': 'x.x.xxx.', 'S': '....---.'}, 104, fuell)
    for b in range(4):
        L.spuren['pauke'].n(t + b * 4, 1, 38, 104); L.spuren['pauke'].n(t + b * 4 + 3, .5, 45, 88)
    ruf = m("5^* 5* 1':4 - 5 | 3'^:3 2' 1':4 | 4'^* 4'* 6':2 5' 4' 2':2 | 5'^:4 7 1' 2' 4'")
    vor = akkorde('I I IIm V')
    L.singe('trompete', t, ruf, 0, 106)
    L.singe('trompete2', t, L.zweite(ruf, vor, -1), 0, 96)
    L.bass('bass', t + 8, akkorde('IIm V'), '11111111', 98, laenge=.42)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        grund(t, n, akk, 0, n == 8)
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('leit', t, mel, 0, 98)
        L.trommel('klatsch', t, n, {'E': '..x...x.' if not zwei else '..x.xxx.'}, 88)
        if zwei:
            L.singe('trompete', t, mel, 0, 94)
            L.singe('trompete2', t, L.zweite(mel, akk, 1), 0, 86)
            L.flaeche('streich', t, akk, 57, 76, 74)
        else:
            L.singe('raenge', t + 12, m("- - - - 3' 3' - -"), -1, 96)

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1)
        L.singe('trompete', t, refrain, 0, 108)
        L.singe('trompete2', t, L.zweite(refrain, B, -1), 0, 98)
        L.singe('posaune', t, gegen, -1, 98)
        L.singe('raenge', t, refrain, 0, 104)
        L.singe('raenge', t, refrain, -1, 98)
        L.flaeche('chor', t, B, 57, 76, 92)
        L.trommel('klatsch', t, 8, {'E': '..x...x.', 'A': 'o-o-o-o-'}, 98)
        if gross:
            L.singe('leit', t, solo, 0, 92)
            L.flaeche('streich', t, B, 62, 81, 84)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    t = L.abschnitt('Grunewald', 8)                                  # die Band schweigt: zwei Hörner, Pizzicato, ein Vogel
    L.singe('horn', t, wald, 0, 102)
    L.singe('horn2', t, L.zweite(wald, C, -1), 0, 90)
    L.singe('floete', t, echo_, 1, 88)
    L.zupfen('pizz', t, C, [0, 2, 1, 2], 50, 69, 92, .5, .3)
    L.bass('pizz', t, C, '1...5...', 100, laenge=.6)
    L.flaeche('streich', t + 16, akkorde('I VIm IIm V7'), 57, 76, 84)
    L.trommel('trommel', t + 16, 4, {'K': 'x...x...', 'P': '..o...o.'}, 88, {'K': 'xxxxxxxx', 'S': '-.-.ooxx', 'F': 'x.x.x.x.'})
    L.trommel('klatsch', t + 16, 4, {'E': 'x.x.xxx.'}, 92)

    t = L.abschnitt('Solo', 8)
    grund(t, 8, B, 1)
    L.singe('leit', t, solo, 0, 110)
    L.singe('raenge', t, rufe, 0, 98)
    L.trommel('klatsch', t, 8, {'E': 'x.x.xxx.'}, 92)
    L.singe('posaune', t, L.zweite(rufe, B, -1), 0, 90)
    teil_refrain(True); teil_strophe(True); teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


# ---------------------------------------------------------------- Bayern: Schloss Neuschwanstein
def bayern():
    """Volksmusik trifft Rockband: Tuba und Nachschlag, Klarinette, Trompeten in Terzen, Alphorn in der Brücke"""
    L = Lied('bayern', 138, 63, raster=.5)
    m = lambda t: melodie(t)
    L.spur('trommel', 1, vol=0, raum=.10, trommel=True, streu=.005, fx=lambda x: eq(druck(x, -16, 3, .006, .1), 'hoch', 7000, 2))
    L.spur('klatsch', 0, vol=-8, raum=.3, trommel=True, breit=.4)
    L.spur('tuba', 58, 17, vol=.5, raum=.08, ausdruck=True, breit=-.5, fx=lambda x: eq(eq(x, 'glocke', 500, 3), 'tief', 80, 2))
    L.spur('bass', 33, vol=-4, raum=.02, fx=lambda x: druck(x, -18, 4))
    L.spur('nach', 60, 17, vol=-8, pan=-.35, raum=.16, ausdruck=True, breit=-.2)
    L.spur('akko', 21, 18, vol=-5, pan=.4, raum=.16, ausdruck=True, breit=-.3)
    L.spur('git', 25, vol=-9, pan=-.6, raum=.1, breit=-.6, fx=lambda x: eq(eq(x, 'hp', 180), 'hoch', 5000, 3))
    L.spur('e_git', 27, vol=-7.5, raum=.08, breit=.6, fx=ampere(26, 4200))
    L.spur('klari', 71, 17, vol=-1.5, pan=.12, raum=.22, ausdruck=True, breit=-.4)
    L.spur('trompete', 56, 17, vol=-2.5, pan=-.1, raum=.22, ausdruck=True, breit=-.4)
    L.spur('trompete2', 56, 17, vol=-5, pan=.25, raum=.22, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-6, pan=-.3, raum=.22, ausdruck=True, breit=-.4)
    L.spur('alphorn', 60, 17, vol=-.5, raum=.65, ausdruck=True)
    L.spur('hackbrett', 15, vol=-7, pan=.35, raum=.25, breit=-.3)
    L.spur('glocken', 0, vol=-14, pan=-.3, raum=.4, trommel=True)
    L.spur('streich', 48, 17, vol=-9, raum=.4, ausdruck=True, breit=.4)

    strophe = m("""1^* 1* 3 2 1:2 5,:2 | 1* 1* 3 5 4:2 3:2 | 2^* 2* 4 3 2:2 7,:2 | 1 2 3 2 1:4 | 3^* 3* 5 4 3:2 1:2 | 4* 4* 6 5 4:2 1:2 | 5 4 3 2 1 7, 6, 7, | 1* 5,* 1* - 5:2 - - """)
    refrain = m("""5 1'^:2 3' 5':2 3':2 | 1' 3':2 1' 5:4 | 6 1'^:2 4' 6':2 4':2 | 1' 4':2 1' 6:4 | 7 2'^:2 4' 5':2 4':2 | 2' 4':2 2' 7:2 5:2 | 1'* 1'* 3'* 5'* 3':2 1':2 | 1'^:4 - 3 4 #4 """)
    alphorn = m("""1:2 5,:2 1:4 | 5:3 3 2:4 | 4:3 1 6:4 | 5:6 3:2 | 6:3 4 1':4 | 5:3 3 1:4 | 2:3 4 6:2 4:2 | 5:4 2:2 7,:2 """)
    solo = m("""1' 3' 5' 3' 1' 5 3 5 | 1' 2' 3' 4' 5' 3' 1' 5 | 7 2' 4' 2' 7 5 4 5 | 1' 7 1' 2' 3':2 1':2 | 3' 5' 3' 1' 5 1' 3' 5' | 6' 5' 4' 3' 4' 1' 6 1' | 2' 4' 7 2' 5 7 2 4 | 3 5 1':2 1'* - - - """)
    A, B = akkorde('I I V7 I I IV V7 I'), akkorde('I I IV IV V7 V7 I I')
    C = akkorde('I V/VII IV I IV I IIm V7')
    beat = {'K': 'x...x...', 'S': '..x...x.', 'H': 'xoxoxoxo', 'P': '..o...o.'}
    voll = {'K': 'x..xx...', 'S': '.oX..oX.', 'O': '..o...o.', 'R': 'xxxxxxxx'}
    fuell = {'K': 'x...x...', 'S': 'x.xxx.xx', 'C': '........', 'L': '...x....'}

    def grund(t, n, akk, laut, muster, ende=True):
        L.trommel('trommel', t, n, muster, 98 + laut * 5, fuell if ende else None)
        L.spuren['trommel'].n(t, 1, 49, 102)
        s = L.spuren['tuba']
        for i, (a, d, root, toene, b) in enumerate(akk):                       # Grundton und Quinte im Wechsel, am Ende ein Lauf
            g = 34 + ((b + L.key) % 12 - 10) % 12
            nxt = 34 + ((akk[(i + 1) % len(akk)][4] + L.key) % 12 - 10) % 12
            weg = [(0, g), (2, g - 5 if g - 5 >= 29 else g + 7)] if abs(nxt - g) < 5 or i % 2 == 0 else [(0, g), (1, g + (2 if nxt > g else -1)), (2, g + (4 if nxt > g else -3)), (3, nxt + (-1 if nxt > g else 2))]
            for q, p in weg:
                s.n(t + a + q, .8, p, 104)
                s.regler += [(t + a + q, 2, 116), (t + a + q + .7, 2, 86)]
                L.spuren['bass'].n(t + a + q, .8, p, 96)
        for k, u, o, v in (('nach', 58, 72, 88), ('akko', 63, 79, 88), ('git', 55, 74, 92)):
            L.schlag(k, t, akk, '..x...x.' if not laut else '..x..xx.', u, o, v, .26, 3, .003)
            if L.spuren[k].ausdruck:
                L.spuren[k].regler.append((t, 2, 104))

    t = L.abschnitt('Vorspiel', 4)
    vor = akkorde('I IV V7 V7')
    L.singe('alphorn', t, m("5,:2 1:2 3:2 5:2 | 6:3 5 4:2 1:2 | 2:3 4 5:4 | -:8"), 0, 100)
    L.trommel('glocken', t, 2, {'W': '..o..-.o', 'D': '.-..o..-'}, 80)
    L.trommel('trommel', t + 8, 2, {'S': 'xoxoxoxo', 'K': 'x...x...'}, 96, fuell)
    L.singe('klari', t + 8, m("5 #4 5 7 2' 7 2' 4' | 5'^:3 4' 2' 7 5 4"), 0, 100)
    L.schlag('git', t, vor[2:], 'x.x.x.x.', 55, 74, 88, .2, 4, .006)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        grund(t, n, akk, 0, beat, n == 8)
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('klari', t, mel, 1 if zwei else 0, 102)
        if zwei:
            L.singe('trompete', t, mel, 0, 92)
            L.singe('posaune', t, L.zweite(mel, akk, -1), 0, 86)
            powern(L, 'e_git', t, akk, 'X.......', .5, 96)
        L.zupfen('hackbrett', t, akk, [0, 2, 1, 3, 2, 3, 1, 2], 67, 87, 78 if zwei else 66, .25, .2)

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1, voll)
        L.trommel('klatsch', t, 8, {'E': '..x...x.', 'A': 'o-o-o-o-'}, 94)
        L.singe('trompete', t, refrain, 0, 106)
        L.singe('trompete2', t, L.zweite(refrain, B, -1), 0, 96)
        L.singe('klari', t, refrain, 0 if not gross else 1, 90 if not gross else 82)
        powern(L, 'e_git', t, B, 'x.xxx.xx' if gross else 'X..x..x.', .36)
        L.flaeche('streich', t, B, 60, 79, 84)
        L.flaeche('posaune', t, B, 50, 62, 80, stimmen=1)
        L.zupfen('hackbrett', t, B, [0, 1, 2, 3, 2, 1], 67, 91, 78, .25, .2)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    t = L.abschnitt('Alphorn', 8)                                    # Blick über die Berge
    L.trommel('trommel', t, 8, {'K': 'x.......', 'R': 'o.o.o.o.', 'X': '....x...'}, 88, fuell)
    L.trommel('glocken', t, 8, {'W': '..o..-.o', 'D': '.-..o..-'}, 78)
    L.singe('alphorn', t, alphorn, 0, 106)
    L.singe('nach', t, L.zweite(alphorn, C, -1), 0, 84)
    L.flaeche('streich', t, C, 55, 75, 92)
    L.bass('bass', t, C, '1.......', 90, laenge=3.4)
    L.zupfen('git', t, C, [0, 2, 3, 4, 3, 2, 4, 3], 51, 79, 80, .5, .9)
    L.singe('klari', t + 16, m("4' 5' 6':2 4':4 | 3' 4' 5':2 3':4 | 2' 3' 4':2 6':4 | 7 2' 4' 5' 7':4"), 0, 78)

    t = L.abschnitt('Solo', 8)
    grund(t, 8, A, 1, voll)
    L.trommel('klatsch', t, 8, {'E': '..x...x.'}, 92)
    L.singe('klari', t, solo, 0, 108)
    L.singe('trompete2', t + 16, [[a - 16, *r] for a, *r in L.zweite(solo, A, -1) if a >= 16], 0, 84)
    powern(L, 'e_git', t, A, 'X...X...', .5)
    teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


# ---------------------------------------------------------------- Volksfest: Zeltpolka
def bayern2():
    """Schnelle Polka im Bierzelt: Tuba und Nachschlag, Klarinettenläufe, Blech, Klatschen"""
    L = Lied('bayern2', 152, 58, raster=.5)
    m = melodie
    L.spur('trommel', 1, vol=0, raum=.10, trommel=True, streu=.005, fx=lambda x: eq(druck(x, -16, 3, .006, .1), 'hoch', 7000, 2))
    L.spur('klatsch', 0, vol=-7, raum=.3, trommel=True, breit=.4)
    L.spur('tuba', 58, 17, vol=.5, raum=.08, ausdruck=True, breit=-.5, fx=lambda x: eq(eq(x, 'glocke', 500, 3), 'tief', 80, 2))
    L.spur('bass', 33, vol=-4, raum=.02, fx=lambda x: druck(x, -18, 4))
    L.spur('nach', 60, 17, vol=-7, pan=-.35, raum=.16, ausdruck=True, breit=-.2)
    L.spur('akko', 21, 18, vol=-4, pan=.4, raum=.16, ausdruck=True, breit=-.3)
    L.spur('e_git', 27, vol=-8, raum=.08, breit=.6, fx=ampere(26, 4200))
    L.spur('klari', 71, 17, vol=-1.5, pan=.12, raum=.2, ausdruck=True, breit=-.4)
    L.spur('trompete', 56, 17, vol=-2.5, pan=-.1, raum=.2, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-5.5, pan=-.3, raum=.2, ausdruck=True, breit=-.4)
    L.spur('floete', 73, vol=-6, pan=.3, raum=.3, breit=-.3)
    L.spur('glocken', 0, vol=-13, pan=-.3, raum=.4, trommel=True)

    thema = m("""5 3 5 1' 3':2 1':2 | 2' 7 5 7 2':2 5:2 | 4' 2' 7 2' 4' 3' 2' 7 | 1' 3' 5' 3' 1':4 | 5 3 5 1' 3':2 5':2 | 4' 2' 4' 6' 5':2 4':2 | 3' 1' 6 1' 2' 4' 3' 2' | 1':2 5:2 1'^:4 """)
    jubel = m("""3':3 3' 3':2 1':2 | 5':6 3':2 | 4':3 4' 4':2 2':2 | 7:6 5:2 | 3':3 3' 3':2 5':2 | 6':4 4':4 | 5' 3' 1' 3' 2':2 7:2 | 1'^:2 - 5 1'^:4 """)
    lauf = m("""1' 7 1' 3' 5' 3' 1' 3' | 2' #1' 2' 4' 5' 4' 2' 7 | 7 #6 7 2' 4' 2' 7 5 | 1' 2' 3' 4' 5':2 3':2 | 6' 5' 4' 3' 4' 6' 4' 1' | 5' 4' 3' 2' 3' 5' 3' 1' | 2' 3' 4' 2' 7 2' 5 7 | 1' 5 3 5 1'^:4 """)
    A = akkorde('I V7 V7 I I IV V7 I')
    B = akkorde('I I IV V7 I IV V7 I')
    polka = {'K': 'x...x...', 'S': '..x...x.', 'H': 'xoxoxoxo'}
    voll = {'K': 'x..xx..x', 'S': '..X...X.', 'O': '..o...o.', 'R': 'xxxxxxxx'}
    fuell = {'K': 'x...x...', 'S': 'xxx.xxxx', 'C': '........', 'L': '...x...x'}

    def grund(t, n, akk, laut, muster, ende=True):
        L.trommel('trommel', t, n, muster, 100 + laut * 5, fuell if ende else None)
        L.spuren['trommel'].n(t, 1, 49, 102)
        s = L.spuren['tuba']
        for i, (a, d, root, toene, b) in enumerate(akk):
            g = 34 + ((b + L.key) % 12 - 10) % 12
            for q, p in ((0, g), (2, g - 5 if g - 5 >= 29 else g + 7)):
                s.n(t + a + q, .6, p, 106)
                s.regler += [(t + a + q, 2, 118), (t + a + q + .5, 2, 84)]
                L.spuren['bass'].n(t + a + q, .6, p, 96)
        for k, u, o, v in (('nach', 58, 72, 92), ('akko', 63, 79, 92)):
            L.schlag(k, t, akk, '.x.x.x.x' if laut else '..x...x.', u, o, v, .2, 3, .003)
            L.spuren[k].regler.append((t, 2, 104))

    t = L.abschnitt('Vorspiel', 4)
    vor = akkorde('I I V7 V7')
    L.singe('trompete', t, m("5:1 5 5:2 1':4 | 5:1 5 5:2 3':4 | 2' 4' 2' 7 5:4 | 7 2' 4' 5' 7':4"), 0, 104)
    L.trommel('trommel', t + 8, 2, {'S': 'xoxoxoxo', 'K': 'x...x...'}, 98, fuell)
    L.schlag('akko', t, vor, 'x...x...', 63, 79, 88, .3, 3, .004)

    def strophe(wer, zwei=False):
        t = L.abschnitt('Strophe', 8)
        L.loop = L.loop if L.loop is not None else t
        grund(t, 8, A, 0, polka)
        L.singe(wer, t, thema, 0, 104)
        if zwei:
            L.singe('posaune', t, L.zweite(thema, A, -1), 0, 90)
            L.singe('floete', t, thema, 1, 76)
            powern(L, 'e_git', t, A, 'X...x...', .4, 94)

    def refrain():
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1, voll)
        L.trommel('klatsch', t, 8, {'E': '..x...x.', 'A': 'o-o-o-o-'}, 96)
        L.singe('trompete', t, jubel, 0, 108)
        L.singe('posaune', t, L.zweite(jubel, B, -1), 0, 94)
        L.singe('klari', t, jubel, 0, 88)
        powern(L, 'e_git', t, B, 'x.xxx.xx', .36)

    strophe('klari'); refrain(); strophe('trompete', True)
    t = L.abschnitt('Klarinettenlauf', 8)
    grund(t, 8, A, 0, polka)
    L.trommel('glocken', t, 8, {'W': '..o..-.o', 'D': '.-..o..-'}, 76)
    L.singe('klari', t, lauf, 0, 108)
    refrain(); strophe('klari', True); refrain()
    L.ende = L.pos
    strophe('klari')
    return L


# ---------------------------------------------------------------- Zugspitze: Gipfelsturm
def bayern3():
    """Weite Bergluft: Hörner und Alphorn, Glöckchen, treibende Streicher und Rockschlagzeug"""
    L = Lied('bayern3', 144, 62, raster=.5)
    m = melodie
    L.spur('trommel', 1, vol=0, raum=.14, trommel=True, streu=.004, fx=lambda x: eq(druck(x, -16, 3, .006, .1), 'hoch', 7000, 2))
    L.spur('glocken', 0, vol=-12, pan=-.3, raum=.45, trommel=True)
    L.spur('bass', 33, vol=-2, raum=.03, fx=lambda x: druck(x, -18, 4))
    L.spur('e_git', 29, vol=-7, raum=.1, breit=.6, fx=ampere(26, 4400))
    L.spur('horn', 60, 17, vol=-.5, raum=.45, ausdruck=True, breit=-.4)
    L.spur('alphorn', 60, 17, vol=-1, raum=.65, ausdruck=True)
    L.spur('trompete', 56, 17, vol=-3, pan=-.1, raum=.28, ausdruck=True, breit=-.4)
    L.spur('streich', 48, 17, vol=-7, raum=.4, ausdruck=True, breit=.4)
    L.spur('celesta', 8, vol=-7, pan=.35, raum=.4, breit=-.3)
    L.spur('floete', 73, vol=-4, pan=.2, raum=.35, breit=-.3)

    ruf = m("""5,:2 1:2 5:4 | 3:3 2 1:2 5,:2 | 6,:2 2:2 6:4 | 5:6 - - """)
    held = m("""1':4 5:2 1':2 | 3':3 2' 1':4 | 6:4 4':2 6':2 | 5':6 3':2 | 4':4 2':2 4':2 | 3':3 1' 5:4 | 6:2 1':2 4':2 3':2 | 2':8 """)
    hoch = m("""5':3 5' 5':2 3':2 | 6':4 4':4 | 5':3 4' 3':2 1':2 | 2':6 5:2 | 5':3 5' 5':2 3':2 | 6':4 1'':4 | 7':3 6' 5':2 2':2 | 1':8 """)
    A = akkorde('I I IV I IIm I IV V7')
    B = akkorde('I IV I V I IV V I')
    rock = {'K': 'x.x.x.x.', 'S': '..x...x.', 'H': 'xxxxxxxx'}
    voll = {'K': 'x.xxx.x.', 'S': '..X...X.', 'O': 'o.o.o.o.'}
    fuell = {'K': 'x...x...', 'S': 'x.xxxxxx', 'C': '........', 'L': '..xx....'}

    def grund(t, n, akk, laut, muster):
        L.trommel('trommel', t, n, muster, 100 + laut * 6, fuell)
        L.spuren['trommel'].n(t, 1, 49, 104)
        L.bass('bass', t, akk, '1.5.1.5.' if not laut else '11511158', 100, laenge=.45)
        L.flaeche('streich', t, akk, 55, 76, 84 + laut * 8)

    t = L.abschnitt('Vorspiel', 4)
    L.singe('alphorn', t, ruf, 0, 104)
    L.trommel('glocken', t, 4, {'W': '..o..-.o', 'D': '.-..o..-'}, 80)
    L.trommel('trommel', t + 12, 1, {'S': 'xoxoxxxx', 'K': 'x...x...'}, 100, fuell)

    def aufstieg(wer):
        t = L.abschnitt('Strophe', 8)
        L.loop = L.loop if L.loop is not None else t
        grund(t, 8, A, 0, rock)
        L.singe(wer, t, held, 0, 102)
        L.zupfen('celesta', t, A, [0, 1, 2, 3, 2, 1], 72, 93, 70, .25, .3)
        powern(L, 'e_git', t, A, 'X.......', .5, 90)

    def gipfel():
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1, voll)
        L.singe('trompete', t, hoch, 0, 108)
        L.singe('horn', t, L.zweite(hoch, B, -1), 0, 94)
        L.singe('floete', t, hoch, 0, 80)
        powern(L, 'e_git', t, B, 'x.xxx.xx', .36)
        L.trommel('glocken', t, 8, {'W': '..o...o.'}, 74)

    aufstieg('horn'); gipfel(); aufstieg('trompete')
    t = L.abschnitt('Eisgrotte', 8)
    L.trommel('trommel', t, 8, {'K': 'x.......', 'R': 'o.o.o.o.', 'X': '....x...'}, 86, fuell)
    L.zupfen('celesta', t, A, [0, 2, 3, 4, 3, 2, 4, 3], 67, 91, 86, .25, .5)
    L.singe('floete', t, held, 0, 88)
    L.flaeche('streich', t, A, 55, 76, 80)
    L.bass('bass', t, A, '1.......', 88, laenge=3.4)
    gipfel(); aufstieg('horn'); gipfel()
    L.ende = L.pos
    aufstieg('horn')
    return L


# ---------------------------------------------------------------- NRW: Zeche Zollverein

def nrw():
    """Kohle und Stahl: schwere Gitarren, Hammerschläge auf Amboss, Orgel, und in der Brücke spielt die Bergmannskapelle"""
    import synth
    L = Lied('nrw', 142, 64, skala=MOLL, raster=.5)
    m = lambda t: melodie(t, MOLL)
    L.spur('trommel', 16, vol=1, raum=.14, trommel=True, streu=.004, fx=lambda x: eq(eq(druck(x, -16, 3.5, .006, .1), 'tief', 85, 3), 'hoch', 5000, 6))
    L.spur('amboss', 0, vol=-7, raum=.3, ton=synth.amboss, breit=.2)
    L.spur('dampf', 0, vol=-14, raum=.3, ton=synth.maschine)
    L.spur('bass', 34, vol=.5, raum=.02, streu=.004, fx=kette(lambda x: eq(x, 'glocke', 1000, 5), saettigung(2.6), lambda x: druck(x, -18, 4)))
    L.spur('git_l', 28, vol=-4.5, pan=-.8, raum=.05, breit=-.8, fx=ampere(32, 5200, 4))
    L.spur('git_r', 27, vol=-4.5, pan=.8, raum=.05, breit=-.8, fx=ampere(31, 5000, 4))
    L.spur('leit', 27, vol=-.5, pan=.05, raum=.28, breit=-.6, fx=kette(ampere(33, 6200, 5), echo(60 / 142 * .75, .35, .18)))
    L.spur('orgel', 18, 17, vol=-5, pan=-.2, raum=.18, ausdruck=True, fx=saettigung(2.2))
    L.spur('horn', 60, 17, vol=-4, pan=-.15, raum=.35, ausdruck=True)
    L.spur('trompete', 56, 17, vol=-3.5, pan=.2, raum=.35, ausdruck=True, breit=-.3)
    L.spur('posaune', 57, 17, vol=-5, pan=-.25, raum=.35, ausdruck=True, breit=-.3)
    L.spur('tuba', 58, 17, vol=-5, raum=.25, ausdruck=True, breit=-.4)
    L.spur('chor', 52, 17, vol=-8, raum=.5, ausdruck=True, breit=.5)
    L.spur('streich', 48, 17, vol=-9, raum=.4, ausdruck=True, breit=.4)

    strophe = m("""1^ 1* 3 1* 4 3 1:2 | - 1 7, 5,* 7,:2 1:2 | 3^ 3* 5 3* 7 5 3:2 | 4 4* 6 4* 1':2 6:2 | 1^ 1* 3 1* 5 4 3:2 | - 3 4 5 7:2 5:2 | 6^ 6* 1' 6* 5 3 1:2 | 5 4 2 #7, 5,:2 - - """)
    refrain = m("""3'^:3 1' 3':2 4':2 | 4'^:3 2' 4':2 2':2 | 5'^:3 3' 1':4 | - 5 7 1' 3':2 1':2 | 3'^:3 1' 3':2 6':2 | 4'^:3 2' 7:4 | 5'^:2 3':2 7:2 3':2 | 2'^:3 #7 5:2 - - """)
    choral = m("""5:4 3:2 5:2 | 4:4 2:4 | 3:4 1:2 3:2 | 1:6 1:2 | 7:4 5:2 3:2 | 4:4 6:2 1':2 | #7:4 5:2 2:2 | 2':6 - - """)
    solo = m("""1'^:2 3' 1' 7 5 7 1' | 3' 4' 3' 1' 7:2 5:2 | 3' 5' 3' 7 5 7 3' 5' | 6' 4' 1' 4' 6 1' 4':2 | ~5'^:2 3' 5' 1' 3' 5 1' | 7 1' 3' 4' 5':4 | 6' 5' 3' 1' 6 1' 3' 6' | ~5'^:3 2' #7 5 4 2 """)
    A, B = akkorde('Im Im bIII IVm Im Im bVI V7'), akkorde('bVI bVII Im Im bVI bVII bIII V')
    C = akkorde('bIII bVII Im bVI bIII IVm V V7')
    beat = {'K': 'x..xx.x.', 'S': '..x...x.', 'P': 'x.x.x.x.'}
    voll = {'K': 'xx.xx.xx', 'S': '..X...X.', 'O': 'x.x.x.x.', 'C': '........'}
    fuell = {'K': 'x.x.x.x.', 'S': 'x..x..xx', 'T': '.xx.....', 'L': '....xx..'}
    riff = [(0, 0), (.5, 0), (1.5, 0), (2, 3), (2.5, 0), (3, 5), (3.5, 3)]                    # tiefe Saite, dann kurze Antwort

    def riffe(t, akk):
        for a, d, root, toene, b in akk:
            g = (b + L.key) % 12 + 36
            g += 12 if g < 40 else 0
            for q, p in riff:
                for k in ('git_l', 'git_r'):
                    for w in ((g, g + 7) if p == 0 else (g + p, g + p + 7)):
                        L.spuren[k].n(t + a + q, .38 if p == 0 else .46, w, 110 if q in (0, 2, 3) else 96)
                L.spuren['bass'].n(t + a + q, .42, g - 12 + p if g - 12 + p >= 28 else g + p, 106)

    def hammer(t, n, muster, v=92):
        for b in range(n):
            for i, c in enumerate(muster):
                if c != '.':
                    L.spuren['amboss'].n(t + b * 4 + i * .5, .5, {'x': 76, 'o': 83, '-': 71}[c], v if c == 'x' else v - 14)

    def grund(t, n, muster, ende=True, v=102):
        L.trommel('trommel', t, n, muster, v, fuell if ende else None)
        L.spuren['trommel'].n(t, 1, 49, 110)

    t = L.abschnitt('Vorspiel', 4)
    L.spuren['dampf'].n(t, 4, 45, 96); L.spuren['dampf'].n(t + 4, 4, 45, 96)
    hammer(t, 4, 'x...o...', 100)
    vor = akkorde('Im Im bVI V')
    riffe(t, vor[2:])
    L.trommel('trommel', t + 8, 2, {'F': 'x..x..x.', 'K': 'x...x...'}, 100, fuell)
    L.flaeche('orgel', t, vor, 52, 71, 92)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        grund(t, n, beat, n == 8)
        riffe(t, akk)
        hammer(t, n, '..x...x.' if not zwei else '..x..ox.', 88)
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('orgel', t, mel, 1, 104)
        L.singe('horn', t, mel, 0, 96)
        if zwei:
            L.singe('trompete', t, mel, 0, 92)
            L.flaeche('streich', t, akk, 59, 78, 84)

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, voll, True, 106)
        for k in ('git_l', 'git_r'):
            powern(L, k, t, B, 'X..X..X.' if not gross else 'X.xx.xx.', .45, 108)
        L.bass('bass', t, B, '1.1111.a', 106, laenge=.42)
        L.singe('leit', t, refrain, 0, 106, legato=1.0)
        L.singe('trompete', t, refrain, 0, 98)
        L.singe('posaune', t, L.zweite(refrain, B, -1), 0, 94)
        L.flaeche('chor', t, B, 57, 76, 96)
        L.flaeche('orgel', t, B, 57, 76, 90)
        hammer(t, 8, 'x.......' if not gross else 'x..ox...', 96)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    t = L.abschnitt('Bergmannskapelle', 8)
    L.trommel('trommel', t, 8, {'F': 'x...x..o', 'S': '........'}, 90, {'S': 'oooooxxx', 'F': 'x.x.x.x.'})
    hammer(t, 8, '......o.', 74)
    L.singe('trompete', t, choral, 0, 96)
    L.singe('horn', t, L.zweite(choral, C, -1), 0, 94)
    L.flaeche('posaune', t, C, 47, 62, 90, stimmen=2)
    L.flaeche('tuba', t, C, 31, 42, 96, stimmen=1)
    L.flaeche('chor', t, C[4:], 55, 74, 88)
    L.flaeche('streich', t, C[4:], 57, 78, 88)

    t = L.abschnitt('Solo', 8)
    grund(t, 8, voll, True, 106)
    riffe(t, A)
    L.singe('leit', t, solo, 0, 110, legato=1.0)
    L.flaeche('orgel', t, A, 57, 74, 88)
    hammer(t, 8, '..x...x.', 92)
    teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


# ---------------------------------------------------------------- Arena: Kirmesplatz
def kirmes():
    """Galopp mit Drehorgel, Pfeifen, Xylofon und Blaskapelle. In der Mitte geht es kurz durch die Geisterbahn"""
    L = Lied('kirmes', 156, 60, raster=.5)
    m = lambda t: melodie(t)
    L.spur('trommel', 1, vol=0, raum=.10, trommel=True, streu=.004, fx=lambda x: eq(druck(x, -16, 3, .006, .1), 'hoch', 7000, 2))
    L.spur('klatsch', 0, vol=-8, raum=.3, trommel=True, breit=.4)
    L.spur('tuba', 58, 17, vol=.5, raum=.08, ausdruck=True, breit=-.4, fx=lambda x: eq(eq(x, 'glocke', 500, 3), 'tief', 80, 2))
    L.spur('bass', 33, vol=-3, raum=.02, fx=lambda x: druck(x, -18, 4))
    L.spur('orgel', 20, vol=-3.5, pan=-.12, raum=.18, breit=-.4, fx=lambda x: eq(eq(x, 'hp', 170), 'glocke', 2400, 2.5))
    L.spur('orgel2', 20, vol=-8, pan=.35, raum=.2, breit=-.4, fx=lambda x: eq(x, 'hp', 170))
    L.spur('pfeife', 82, vol=-9.5, pan=.2, raum=.25, breit=-.4, fx=lambda x: eq(x, 'hoch', 6500, -4))
    L.spur('akko', 21, 18, vol=-6, pan=.45, raum=.16, ausdruck=True, breit=-.3)
    L.spur('banjo', 105, vol=-8, pan=-.5, raum=.12, breit=-.5)
    L.spur('xylo', 13, vol=-4, pan=.3, raum=.22, breit=-.3)
    L.spur('glocke', 9, vol=-9, pan=-.3, raum=.35, breit=-.3)
    L.spur('trompete', 56, 17, vol=-3, pan=-.15, raum=.22, ausdruck=True, breit=-.4)
    L.spur('trompete2', 56, 17, vol=-6, pan=.22, raum=.22, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-5.5, pan=-.35, raum=.22, ausdruck=True, breit=-.4)
    L.spur('e_git', 27, vol=-9, raum=.08, breit=.6, fx=ampere(26, 4200))
    L.spur('streich', 48, 17, vol=-10, raum=.4, ausdruck=True, breit=.4)
    L.spur('chor', 52, 17, vol=-9, raum=.55, ausdruck=True, breit=.5)

    strophe = m("""1* 3* 5* 3* 6:2 5:2 | 1'* 7* 6* 5* 3:4 | 4* 6* 1'* 6* 2':2 1':2 | 5* #4* 5* 6* 5:4 | 2* 4* 5* 7* 2':2 7:2 | 1'* 5* 3* 5* 1':4 | 2'* 2'* 1'* 7* 6* #4* 2:2 | 5* 6* 7* 2'* 5'* - - - """)
    refrain = m("""5'^:3 3' 1':2 5:2 | 6:2 1':2 4'^:4 | 5':2 4' 3' 2':2 7:2 | 1':2 3':2 5'^:4 | 6'^:3 5' 3':2 1':2 | 4':3 3' 2':2 6:2 | 5:2 7:2 2':2 5':2 | 1'^:4 - 5 6 7 """)
    geist = m("""6:3 3 1:2 3:2 | 6 7 1' 7 6:4 | #5:3 7 2':4 | 1' 7 6 #5 6:4 | 4':3 2' 6:2 2':2 | 3':3 1' 6:4 | 7 #5 3 #5 7 2' 7 #5 | 5:2 7:2 2' 4' 7:2 """)
    solo = m("""1' 5 3 5 1' 3' 1' 5 | 1' 7 6 5 6 7 1' 3' | 4' 1' 6 1' 4' 6' 4' 1' | 5' 3' 1' 3' 5' #4' 5' 3' | 2' 7 5 7 2' 4' 2' 7 | 3' 1' 5 1' 3' 5' 3' 1' | 6' #4' 2' #4' 6' 5' #4' 2' | 5' 4' 3' 2' 7 5 6 7 """)
    A, B = akkorde('I I IV I V7 I II7 V7'), akkorde('I IV V I VIm IIm V7 I')
    C = akkorde('VIm VIm III7 VIm IIm VIm III7 V7')
    beat = {'K': 'x...x...', 'S': '..x...x.', 'H': 'xoxoxoxo', 'P': '..o...o.'}
    voll = {'K': 'x..xx.x.', 'S': '.oX..oXo', 'O': '..o...o.', 'R': 'xxxxxxxx'}
    fuell = {'K': 'x...x...', 'S': 'xoxxxoxx', 'C': '........', 'L': '...x..x.'}

    def grund(t, n, akk, laut, muster, ende=True):
        L.trommel('trommel', t, n, muster, 98 + laut * 5, fuell if ende else None)
        L.spuren['trommel'].n(t, 1, 49, 102)
        s = L.spuren['tuba']
        for i, (a, d, root, toene, b) in enumerate(akk):                       # Grundton und Quinte im Wechsel, vor einem Akkordwechsel ein Lauf
            g = 34 + ((b + L.key) % 12 - 10) % 12
            nxt = 34 + ((akk[(i + 1) % len(akk)][4] + L.key) % 12 - 10) % 12
            weg = [(0, g), (1, g + 7 if g < 36 else g - 5), (2, g), (3, nxt + (-1 if nxt >= g else 2))] if i % 2 else [(0, g), (2, g - 5 if g - 5 >= 29 else g + 7)]
            for q, p in weg:
                s.n(t + a + q, .7, p, 104)
                s.regler += [(t + a + q, 2, 116), (t + a + q + .6, 2, 86)]
                L.spuren['bass'].n(t + a + q, .7, p, 96)
        for k, u, o, v in (('akko', 60, 77, 88), ('banjo', 57, 76, 92)):
            L.schlag(k, t, akk, '..x...x.' if not laut else '..x..xx.', u, o, v, .24, 3, .003)
            if L.spuren[k].ausdruck:
                L.spuren[k].regler.append((t, 2, 104))

    t = L.abschnitt('Vorspiel', 4)                                             # Ausrufer und Trommelwirbel
    vor = akkorde('I IV V7 V7')
    L.trommel('trommel', t, 4, {'S': 'xoxoxoxo', 'K': 'x...x...'}, 94, fuell)
    L.singe('trompete', t, m("5* 5* 1':2 3':4 | 4'* 4'* 6':2 4':4 | 5'* 4'* 3'* 2'* 7:2 2':2 | 5':4 - - - -"), 0, 104)
    L.singe('orgel', t + 12, m("- - - - 5 6 7 2'"), 0, 100)
    L.flaeche('posaune', t, vor, 48, 64, 88, stimmen=2)
    L.zupfen('xylo', t + 8, vor[2:], [0, 1, 2, 3, 2, 1], 72, 91, 80, .25, .2)

    def teil_strophe(zwei, n=8):
        t = L.abschnitt('Strophe', n)
        akk = takte(A, n)
        L.loop = L.loop if L.loop is not None else t
        grund(t, n, akk, 0, beat, n == 8)
        mel = [x for x in strophe if x[0] < n * 4]
        L.singe('orgel', t, mel, 0, 104, vib=False)
        L.singe('pfeife', t, mel, 1, 84, vib=False)
        if zwei:
            L.singe('trompete', t, mel, 0, 92)
            L.singe('orgel2', t, L.zweite(mel, akk, -1), 0, 90, vib=False)
            powern(L, 'e_git', t, akk, 'X..X....', .4, 94)
        L.zupfen('glocke', t, akk, [0, 2, 1, 3, 2, 3, 1, 2], 72, 91, 76 if zwei else 62, .25, .2)

    def teil_refrain(gross):
        t = L.abschnitt('Refrain', 8)
        grund(t, 8, B, 1, voll)
        L.trommel('klatsch', t, 8, {'E': '..x...x.', 'A': 'o-o-o-o-'}, 94)
        L.singe('trompete', t, refrain, 0, 106)
        L.singe('trompete2', t, L.zweite(refrain, B, -1), 0, 96)
        L.singe('orgel', t, refrain, 0, 100 if gross else 90, vib=False)
        L.singe('pfeife', t, refrain, 1, 90 if gross else 78, vib=False)
        powern(L, 'e_git', t, B, 'x.xxx.xx' if gross else 'X..x..x.', .36)
        L.flaeche('streich', t, B, 60, 79, 84)
        L.flaeche('posaune', t, B, 50, 62, 82, stimmen=1)
        L.zupfen('xylo', t, B, [0, 1, 2, 3, 2, 1], 72, 96, 80, .25, .2)

    teil_strophe(False); teil_refrain(False); teil_strophe(True); teil_refrain(False)

    t = L.abschnitt('Geisterbahn', 8)                                          # Moll, Chor und Celesta
    L.trommel('trommel', t, 8, {'K': 'x...x...', 'X': '....x...', 'R': 'o.o.o.o.', 'P': '.-.-.-.-'}, 90, fuell)
    L.singe('orgel', t, geist, 0, 104)
    L.singe('glocke', t, geist, 1, 88, vib=False)
    L.singe('posaune', t + 16, m("4:3 2 4:4 | 3:3 1 3:4 | 3:4 #5:4 | 5:2 4:2 2:2 7,:2"), 0, 88)
    L.flaeche('chor', t, C, 55, 74, 96)
    L.bass('bass', t, C, '1.1.5.1.', 94, laenge=.4)
    L.schlag('orgel2', t, C, '..x...x.', 60, 77, 78, .2, 3, .003)

    t = L.abschnitt('Solo', 8)
    grund(t, 8, A, 1, voll)
    L.trommel('klatsch', t, 8, {'E': '..x...x.'}, 92)
    L.singe('xylo', t, solo, 0, 112, vib=False)
    L.singe('pfeife', t + 16, [[a - 16, *r] for a, *r in solo if a >= 16], 0, 84, vib=False)
    L.flaeche('streich', t, A, 60, 76, 80)
    powern(L, 'e_git', t, A, 'X...X...', .5)
    teil_refrain(True)
    L.ende = L.pos
    teil_strophe(False, 2)
    return L


LIEDER = {'menu': menu, 'hamburg': hamburg, 'hamburg2': hamburg2, 'hamburg3': hamburg3, 'berlin': berlin, 'berlin2': berlin2, 'berlin3': berlin3, 'bayern': bayern, 'bayern2': bayern2, 'bayern3': bayern3, 'nrw': nrw, 'kirmes': kirmes}

def baue(name, ziel):
    """Mischt ein Lied, schreibt es und liefert Schleifenanfang und Schleifenende in Sekunden"""
    lied = LIEDER[name]()
    ton, info = mische(lied)
    ton, a, e = nahtlos(lied, ton)
    schreibe(ton, ziel, ziel.rsplit('.', 1)[1])
    print(name, [(n, round(lied.sek(t), 1)) for n, t, _ in lied.abschnitte], 'Schleife', round(a, 4), round(e, 4), info, flush=True)
    return name, [round(a, 6), round(e, 6)]


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(' '.join(LIEDER), '\nAlle fürs Spiel: python3 lieder.py alle <ordner>')
    elif sys.argv[1] == 'alle':
        import json
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(3) as ex:
            schleifen = dict(ex.map(baue, LIEDER, [f'{sys.argv[2]}/{n}.ogg' for n in LIEDER]))
        with open(f'{sys.argv[2]}/lieder.json', 'w') as f:
            json.dump(schleifen, f, indent=1)
    else:
        baue(sys.argv[1], sys.argv[2])
