"""Die neue Streckenmusik: fröhlicher Arcade-Funk in Dur nach Eriks Vorlage vom 29.12.2026.

Feste Band für alle Strecken: Slap-Bass, trockenes Funk-Schlagzeug, helle Bläserstöße, leise Synthesizer. Jede Strecke
hat ein eigenes Tempo, ein eigenes Hauptinstrument und eigene Farben. Aufbau A-B-A-C zu je 16 Takten, ohne Vorspiel
und ohne Ausblenden. Alle Melodien sind eigene Kompositionen.

Aufruf: python3 kart.py <lied> <ordner> schreibt <lied>.wav (genau eine Schleife, fürs Spiel) und <lied>.mp3 (Hörprobe)
"""
import sys
from band import *
import synth
from synth import echo

VOR = 2                                                  # Takte Vorlauf: das Ende der Schleife klingt in den Anfang hinein


def slap(L, t, akk, muster, v=104, laenge=.2):
    """Slap-Bass: 1 Daumen auf dem Grundton, 5 Quinte, 6 Sexte, 7 kleine Septime, 8 gerissene Oktave, g stumm, a Leitton"""
    s, n = L.spuren['bass'], len(muster)
    for i, (a, d, root, toene, bass) in enumerate(akk):
        g = 28 + (bass + L.key - 28) % 12
        z = 28 + (akk[(i + 1) % len(akk)][4] + L.key - 28) % 12
        for q in range(int(round(d / L.raster))):
            c = muster[int(round(a / L.raster + q)) % n]
            if c == '.':
                continue
            c = '1' if q == 0 else c
            if c == 'g':
                s.n(t + a + q * L.raster, .06, g + 12, 46 + L.r.randint(-5, 5))
                continue
            p = z + (1 if g > z else -1) if c == 'a' else g + {'1': 0, '5': 7, '6': 9, '7': 10, '8': 12}[c]
            naechst = next((k for k in range(1, n) if muster[int(round(a / L.raster + q + k)) % n] != '.'), n)
            l = laenge * (1.7 if q == 0 else .8 if c == '8' else 1)
            s.n(t + a + q * L.raster, min(l, naechst * L.raster * .9), p, v + (8 if q == 0 else 5 if c == '8' else -4) + L.r.randint(-3, 3))


def band(name, bpm, ton, **k):
    """Die feste Besetzung. Hauptinstrument und Farben kommen je Strecke dazu"""
    L = Lied(name, bpm, ton, **k)
    L.spur('trommel', 1, vol=1.8, raum=.05, trommel=True, streu=.002, fx=lambda x: eq(eq(eq(druck(x, -18, 4, .005, .07), 'tief', 80, 3), 'glocke', 380, -1), 'hoch', 7000, 2))
    L.spur('klatsch', 0, vol=-9, raum=.18, trommel=True, breit=.4, streu=.003)
    L.spur('bass', 36, vol=.5, raum=.01, streu=.002, fx=kette(lambda x: eq(eq(eq(x, 'tief', 85, 3), 'glocke', 240, 3), 'glocke', 2300, 5), saettigung(1.5), lambda x: druck(x, -18, 4, .004, .08)))
    L.spur('funk', 28, 8, vol=-9, pan=-.6, raum=.06, breit=-.6, streu=.003, fx=lambda x: eq(eq(x, 'hp', 280), 'hoch', 4500, 3))
    hell = lambda x: eq(eq(eq(x, 'hp', 170), 'glocke', 2600, 3), 'hoch', 6000, 3)
    L.spur('blech', 61, 17, vol=-1, raum=.16, ausdruck=True, breit=.35, streu=.003, fx=hell)
    L.spur('trompeten', 56, 17, vol=-5, pan=.25, raum=.16, ausdruck=True, breit=-.2, streu=.003, fx=hell)
    L.spur('posaune', 57, 17, vol=-5, pan=-.25, raum=.12, ausdruck=True, breit=-.3, streu=.003)
    L.spur('synth', 0, vol=-11, raum=.2, ton=synth.flaeche, breit=.2, fx=lambda x: eq(x, 'hp', 260))
    L.spur('zupf', 0, vol=-12, pan=.35, raum=.15, ton=synth.zupf, fx=kette(lambda x: eq(x, 'hp', 350), echo(60 / bpm * .75, .35, .3)))
    return L


def stoss(L, t, akk, muster, v=100, l=.17, hoch=False):
    """Bläserstöße im Satz: Bläsersatz in der Mitte, Trompeten darüber, Posaune als Fundament"""
    o = 3 if hoch else 0
    L.schlag('blech', t, akk, muster, 60 + o, 78 + o, v, l, 4, 0)
    L.schlag('trompeten', t, akk, muster, 70 + o, 84 + o, v, l, 2, 0)
    L.schlag('posaune', t, akk, muster, 46, 58, v, l, 1, 0)
    for k in ('blech', 'trompeten', 'posaune'):
        L.spuren[k].regler.append((t, 2, 116))


def pruefe(name, mel, akk, laut=print):
    """Lange oder betonte Melodietöne, die sich mit dem Akkord reiben (kleine Sekunde über oder unter einem Akkordton)"""
    for t, l, p, m in mel:
        a = Lied.akkord_bei(akk, t)
        if (l >= 1 or t % 2 == 0) and not m['kurz'] and p % 12 not in {x % 12 for x in a[3]}:
            reibt = any((p - x) % 12 in (1, 11) for x in a[3])
            if reibt and l >= .75:
                laut(f'  Reibung {name}: Takt {int(t // 4) + 1}, Schlag {t % 4 + 1}, Ton {p}, Länge {l}')


def schliesse(L):
    """Hängt das Ende der Schleife vor den Anfang und den Anfang hinter das Ende. So läuft alles im Kreis"""
    a, e, n = L.loop, L.pos, VOR * L.takt
    for s in L.spuren.values():
        s.noten += [(t - (e - a), *r) for t, *r in s.noten if t >= e - n] + [(t + (e - a), *r) for t, *r in s.noten if t < a + n]
        s.regler += [(t - (e - a), *r) for t, *r in s.regler if t >= e - n] + [(t + (e - a), *r) for t, *r in s.regler if t < a + n]
    L.ende, L.pos = e, e + n
    return L


# ---------------------------------------------------------------- Hamburg: Hafen und Speicherstadt
def hamburg():
    """Geschäftiger Hafen mit Shanty-Einschlag, 150 BPM, D-Dur, Akkordeon"""
    L = band('hamburg', 150, 62)
    m = melodie
    L.spur('akko', 21, 18, vol=1.2, pan=-.03, raum=.12, ausdruck=True, breit=-.3, streu=.003, fx=kette(lambda x: eq(eq(eq(x, 'hp', 140), 'glocke', 850, -2), 'glocke', 2700, 3), lambda x: druck(x, -18, 2.5)))
    L.spur('akko2', 21, 17, vol=-5.5, pan=-.35, raum=.14, ausdruck=True, breit=-.3)
    L.spur('floete', 78, 17, vol=-5, pan=.32, raum=.25, ausdruck=True, breit=-.4)
    L.spur('mando', 25, 16, vol=-9, pan=.55, raum=.12, breit=-.5, streu=.003, fx=lambda x: eq(x, 'hp', 250))
    L.spur('glocke', 14, 8, vol=-13, pan=.4, raum=.4)
    L.spur('horn', 58, 17, vol=-7, raum=.35, ausdruck=True)

    a = m("""3^* 3* - 5 3:2 1:2 | 4* 4* - 6 4:2 1:2 | 5* 5* - 1' 5:2 3:2 | 2:3 3 2:2 5,:2 |
             3^* 3* - 5 3:2 1:2 | 4* 4* - 6 1':2 6:2 | 5 6 7 2' 1' 7 6 5 | 1'^:2 5* 5* 1':2 -:2 |
             3^* 3* - 5 3:2 1:2 | 4* 4* - 6 4:2 1:2 | 5* 5* - 1' 5:2 3:2 | 2:3 3 2:2 5,:2 |
             6^:2 4 6 1':2 6:2 | 5:2 3 5 1':2 3':2 | 2' 1' 7 6 5 4 2 7, | 1^:2 5,* 5,* 1:2 -:2 """)
    b = m("""6^:3 5 6:2 1':2 | 7:3 6 5:2 2:2 | 3:2 5:2 1':2 7 5 | 1':3 7 6:2 3:2 |
             6^:3 5 6:2 1':2 | 2':3 1' 7:2 5:2 | 3'^:3 2' 3' 2' 1' 5 | 1':5 - 1' 2' |
             4'^:3 3' 1':2 6:2 | 2':3 1' 7:2 5:2 | 7:3 1' 7 5 3:2 | 1':3 2' 1' 6 5:2 |
             4:2 6:2 1':2 2':2 | 7 1' 2' 4' 3' 2' 7 5 | 1'^:2 5* 5* 1':2 3':2 | 2'* 2'* 1' 7 5:2 -:2 """)
    c = m("""6,* 6,* 1 3:2 2 1:2 | -:8 | 5* 5* 3 1:2 3 5:2 | -:8 | 6* 6* 1' 3':2 2' 1':2 | -:8 | 2 4 6 1' 4':2 2':2 | 7 1' 2' 4' 5':3 - |
             6:2 4* 6* 1':2 6:2 | 4':3 3' 1':2 6:2 | 5:2 3* 5* 1':2 5:2 | 3':3 2' 1':2 5:2 |
             b6:2 1':2 b3':4 | b7:2 2':2 4':4 | 5' 4' 2' 7 5' 4' 2' 7 | 5* 5* 6* 6* 7* 7* 2'* 2'* """)
    ruf = m("""-:8 | - 4 6 4 1':2 6:2 | -:8 | - 2 5 7 2':2 7:2 | -:8 | - 4' 3' 1' 6:2 4:2 | -:8 | -:8 """)
    gegen = m("""1':4 3':4 | 1':4 6:4 | 1':4 5:4 | 7:4 2':4 | 1':4 3':4 | 4':4 6':4 | 2':4 7:4 | 3' 5' 3' 1' 5':2 -:2 |
                 1':4 3':4 | 1':4 6:4 | 1':4 5:4 | 7:4 2':4 | 4':4 6:4 | 3':4 5':4 | 7:4 2':4 | 1' 3' 5' 3' 1':2 -:2 """)
    A = akkorde('I IV I V7 I IV V7 I I IV I V7 IV I V7 I')
    B = akkorde('IV V I VIm IV V I I7 IV V IIIm VIm7 IIm7 V7 I V7')
    C = akkorde('VIm IV I V VIm IV IIm7 V7 IV IV I I bVI bVII V7 V7')
    for n, x, h in (('A', a, A), ('B', b, B), ('C', c, C), ('Ruf', ruf, C), ('Gegen', gegen, A)):
        pruefe(n, x, h)

    beat = {'K': 'x..x..x...x.....', 'S': '....X..-.-..X..-', 'H': 'x-o-x-o-x-o-x-o-'}
    voll = {'K': 'x..x..x.x..x..x.', 'S': '....X..-....X.-o', 'O': '..o...o...o...o.', 'H': 'x...x...x...x...'}
    luft = {'K': 'x.....x...x.....', 'X': '....x.......x..o', 'H': 'x-xox-xox-xox-xo'}
    f1 = {'K': 'x..x..x.........', 'S': '....X...x-xxxoxX', 'H': 'x-o-x-o-........'}
    f2 = {'K': 'x...x...x...x...', 'S': 'x.xxx.xxxx......', 'T': '..........xx....', 'L': '............xx..', 'F': '..............xx'}
    L.pos = VOR * 4.0

    def acht(t, akk, k, muster, bass, funk, fuell, v=100):
        """Acht Takte Rhythmusgruppe ab Takt 8k"""
        h = [(x[0] - k * 32, *x[1:]) for x in akk if k * 32 <= x[0] < k * 32 + 32]
        t += k * 32
        L.trommel('trommel', t, 8, muster, v, fuell)
        L.spuren['trommel'].n(t, 1, 49 if k == 0 else 57, 104)
        slap(L, t, h, bass, v + 4)
        if funk:
            L.schlag('funk', t, h, funk, 62, 79, 84, .08, 4, .004)
        return t, h

    def teil_a(zwei):
        t = L.abschnitt('A2' if zwei else 'A1', 16)
        L.loop = t if L.loop is None else L.loop
        for k in (0, 1):
            u, h = acht(t, A, k, beat, '1..g8.1..g.8.58a', 'x-.-..ux.-x-..u-', f2 if k else f1)
            stoss(L, u, h, '................' '..........x..x..' if not (zwei or k) else '......x.........' '..........x..x..')
        L.singe('akko', t, a, 0, 104)
        L.trommel('klatsch', t, 16, {'A': 'o.-.x.-.o.-.x.-.'}, 80)
        L.schlag('mando', t, A, '..x-..x-..x-..xo', 67, 84, 84, .15, 3, .005)
        L.flaeche('synth', t, A, 60, 77, 74)
        if zwei:
            L.singe('akko2', t, L.zweite(a, A, -1), 0, 90)
            L.singe('floete', t, gegen, 0, 88)
            L.zupfen('zupf', t, A, [0, 2, 1, 3, 2, 1, 3, 2], 67, 88, 80, .25, .2)
            L.trommel('klatsch', t, 16, {'E': '....x.......x...'}, 88)

    teil_a(False)

    t = L.abschnitt('B', 16)                             # der große, singbare Teil
    for k in (0, 1):
        u, h = acht(t, B, k, voll, '1.8.1.8.1.8.158a', 'x.-x..x.-.x..x-u', f2 if k else f1, 104)
        stoss(L, u, h, 'x..x............' 'x..x......x.x...', 102)
    L.singe('akko', t, b, 0, 108)
    L.singe('akko2', t, L.zweite(b, B, -1), 0, 92)
    L.singe('floete', t, b, 1 if L.key < 60 else 0, 86)
    L.flaeche('synth', t, B, 62, 81, 92)
    L.zupfen('zupf', t, B, [0, 1, 2, 3, 2, 1], 67, 91, 86, .25, .2)
    L.schlag('mando', t, B, 'x.-xx.-xx.-xx.-x', 67, 84, 84, .15, 3, .005)
    L.trommel('klatsch', t, 16, {'E': '....x.......x...', 'A': 'o-x-o-x-o-x-o-x-'}, 90)

    teil_a(True)

    t = L.abschnitt('C', 16)                             # erst Luft und Slap-Bass, dann Anlauf zurück zum Anfang
    u, h = acht(t, C, 0, luft, '1.g8.g1.8.g17.8a', None, f1, 100)
    L.zupfen('zupf', u, h, [0, 2, 3, 1, 2, 3], 62, 86, 96, .25, .2)
    L.trommel('klatsch', u, 8, {'E': '....x.......x.x.', 'W': 'x..o..x...o.x...'}, 84)
    stoss(L, u + 24, h[6:], '............x.x.' 'x..x..x.........', 100)
    u, h = acht(t, C, 1, voll, '1.8.1.8.1.8.158a', 'x.-x..x.-.x..x-u', f2, 104)
    stoss(L, u, h[:4], 'x.....x.........' '..x...x.........', 100)
    stoss(L, u + 16, h[4:], 'x..x..x...x.x...', 106, hoch=True)
    L.flaeche('synth', u, h, 62, 81, 96)
    L.trommel('klatsch', u, 8, {'E': '....x.......x...', 'A': 'o-x-o-x-o-x-o-x-'}, 90)
    L.schlag('mando', u, h, 'x.-xx.-xx.-xx.-x', 67, 84, 84, .15, 3, .005)
    L.singe('akko', t, c, 0, 106)
    L.singe('akko2', u, [[x[0] - 32, *x[1:]] for x in L.zweite(c, C, -1) if x[0] >= 32], 0, 92)
    L.singe('floete', t, ruf, 0, 104)
    L.spuren['horn'].n(t, 3.2, 35, 100); L.spuren['horn'].n(t, 3.2, 47, 92)          # Schiffshorn
    L.spuren['horn'].regler += [(t, 2, 60), (t + .4, 2, 118), (t + 2.6, 2, 108), (t + 3.2, 2, 30)]
    for q in (0, 1, 16, 17):                             # Schiffsglocke, zwei Doppelschläge
        L.spuren['glocke'].n(t + q, 2, 78, 90)
    return schliesse(L)


LIEDER = {'hamburg': hamburg}


def baue(name, ordner):
    L = LIEDER[name]()
    x, info = mische(L, ziel=-14.0, rt=1.0)
    ia, ie, n = int(round(L.sek(L.loop) * SR)), int(round(L.sek(L.ende) * SR)), int(.02 * SR)
    w = np.linspace(0, 1, n)[:, None]
    x[ie - n:ie] = x[ie - n:ie] * (1 - w) + x[ia - n:ia] * w           # beide Stellen sind dieselbe Musik
    s = x[ia:ie]
    schreibe(s, f'{ordner}/{name}.wav', 'wav')
    probe = np.vstack([s, s[:int(L.sek(32) * SR)]])                     # Hörprobe: einmal ganz, dann läuft sie sichtbar weiter
    probe[-2 * SR:] *= np.linspace(1, 0, 2 * SR)[:, None]
    schreibe(probe, f'{ordner}/{name}.mp3', 'mp3')
    print(name, [(a, round(L.sek(t - L.loop), 1)) for a, t, _ in L.abschnitte], 'Schleife', round(len(s) / SR, 3), 's', info, flush=True)
    return L


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(' '.join(LIEDER))
    else:
        baue(sys.argv[1], sys.argv[2])
