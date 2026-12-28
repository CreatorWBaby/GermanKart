"""Die Lieder von GermanKart. Alle Melodien sind eigene Kompositionen.

Aufruf: python3 lieder.py <lied> <zieldatei.ogg|mp3>   oder ohne Angaben: Liste der Lieder
"""
import sys
from band import *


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
    L.schlag('klavier', t + 16, C[4:], 'x.xx.xx.', 60, 81, 86, .2, 4, .004)
    stoss(t + 16, C[4:], '....x.x.', 94)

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


LIEDER = {'hamburg': hamburg, 'hamburg3': hamburg3}

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(' '.join(LIEDER))
        sys.exit()
    lied = LIEDER[sys.argv[1]]()
    ton, info = mische(lied)
    ton, a, e = nahtlos(lied, ton)
    schreibe(ton, sys.argv[2], sys.argv[2].rsplit('.', 1)[1])
    print(sys.argv[1], [(n, round(lied.sek(t), 1)) for n, t, _ in lied.abschnitte], 'Schleife', round(a, 4), round(e, 4))
    print(info)
