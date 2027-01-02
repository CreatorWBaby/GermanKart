"""Die neue Streckenmusik nach Eriks Vorgaben vom 29.12.2026: fröhlich, in Dur, viel Energie, eingängig, ohne Gesang.

Jede Strecke hat ihren eigenen Stil mit eigener Besetzung, eigenem Rhythmus und eigener Form: Funk, Ska und Dub, Rock 'n' Roll,
Marsch, Elektro-House, Stadionrock, Walzer, Blaskapelle, Drum and Bass, Samba, Industrial-Metal, keltische Gigue, Barock,
Elektro-Swing, Synthwave, Disco, römisches Filmepos, Klavier mit Wasserspielen,
Dixieland, Wildwest, Orgel-Breakbeat, Folk-Pop, Chiptune, Mittelalter-Hip-Hop, Shanty,
Salsa, Big-Band-Swing mit Glöckchen, Jazzrock.
Kein Vorspiel, kein Ausblenden, nahtlose Schleife. Alle Melodien sind eigene Kompositionen.

Aufruf: python3 kart.py <lied> <ordner> schreibt <lied>.wav (genau eine Schleife, fürs Spiel) und <lied>.mp3 (Hörprobe)
"""
import sys
from band import *
import synth
from synth import echo
from lieder import powern, takte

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


# ---------------------------------------------------------------- Werkzeug für die übrigen Strecken
# Jede Strecke ist ein eigener Musikstil: eigene Besetzung, eigener Takt, eigene Form. Gemeinsam ist nur dieses Werkzeug.
RAUM = {}                                                # Nachhall je Lied in Sekunden, sonst 1.0
aus = dict(bank=17, ausdruck=True, breit=-.4)            # Bläser und Streicher, die auf Ausdruck reagieren
TRIO = lambda t: melodie(t, DUR, 12, 1 / 3)              # Zwölfachteltakt
SECH = lambda t: melodie(t, DUR, 16, .25)                # Takte aus Sechzehnteln
WALZ = lambda t: melodie(t, DUR, 6, .5)                  # Dreivierteltakt aus Achteln
heller = lambda f, g: (lambda x: eq(x, 'glocke', f, g))


def neu(name, bpm, ton, raum=1.0, **k):
    RAUM[name] = raum
    L = Lied(name, bpm, ton, **k)
    L.pos = VOR * float(L.takt)
    return L


def teil(L, name, n):
    t = L.abschnitt(name, n)
    L.loop = t if L.loop is None else L.loop
    return t


def tief(L, p, ab):
    """Tiefste Lage des Tons ab einer Untergrenze"""
    return ab + (p + L.key - ab) % 12


def gehbass(L, spur, t, akk, v=100, ab=28):
    """Laufender Bass in Vierteln mit Leitton zum nächsten Akkord"""
    s = L.spuren[spur]
    for i, (a, d, root, toene, b) in enumerate(akk):
        g, z, terz = tief(L, b, ab), tief(L, akk[(i + 1) % len(akk)][4], ab), toene[1] - toene[0]
        weg = [g, g + terz, g + 7, z + (1 if z <= g + 7 else -1)] if i % 2 == 0 else [g, g + 12, g + 9, z + (-1 if z > g else 1)]
        for k in range(int(d)):
            s.n(t + a + k, .82, weg[k], v + (4 if k % 2 == 0 else 0) + L.r.randint(-4, 4))


def humta(L, t, akk, bass, nach, muster, ab=34, v=104):
    """Bass auf der Eins und Drei, wechselt zwischen Grundton und Quinte; darüber der Nachschlag"""
    s = L.spuren[bass]
    for a, d, root, _, b in akk:
        g = tief(L, b, ab)
        for q in range(0, int(d), 2):
            s.n(t + a + q, .7, g if q % 4 == 0 else (g - 5 if g - 5 >= ab - 5 else g + 7), v)
            s.regler += [(t + a + q, 2, 118), (t + a + q + .5, 2, 82)]
    for n, u, o, vv in nach:
        L.schlag(n, t, akk, muster, u, o, vv, .22, 3, .003)
        L.spuren[n].regler.append((t, 2, 106))


def gegenstimme(akk, unten, oben, schritt=2.0):
    """Ruhige Gegenstimme aus Akkordtönen, die sich in kleinen Schritten bewegt"""
    out, alt, auf = [], (unten + oben) // 2, 1
    for a, d, _, toene, _ in akk:
        for q in range(max(1, int(d // schritt))):
            c = [p for p in range(unten, oben + 1) if p % 12 in {x % 12 for x in toene} and p != alt]
            z = [p for p in c if (p - alt) * auf > 0] or c
            neu_ = min(z, key=lambda p: abs(p - alt))
            auf = -auf if neu_ >= oben - 2 or neu_ <= unten + 2 else auf
            out.append([a + schritt * q, min(schritt, d), neu_, {'kurz': False, 'stark': False, 'vor': False}])
            alt = neu_
    return out


def ab(mel, von, bis=1e9):
    """Ausschnitt einer Melodie oder Akkordfolge, beginnt wieder bei null"""
    return [[x[0] - von, *x[1:]] for x in mel if von <= x[0] < bis]


# ---------------------------------------------------------------- Hamburg: Landungsbrücken und Alter Elbtunnel
def hamburg2():
    """SKA UND DUB, 150 BPM, Es-Dur. Orgel und Gitarre auf den Nachschlägen, Bläsertrio; im Tunnel wird es zum Dub in halbem Tempo"""
    L = neu('hamburg2', 150, 63, 1.3)
    L.spur('trommel', 8, vol=0, raum=.12, trommel=True, streu=.004, fx=lambda x: druck(x, -18, 3))
    L.spur('rim', 8, vol=-5, raum=.4, trommel=True, fx=echo(60 / 150 * 1.5, .55, .5, 2600))
    L.spur('bass', 32, vol=1.5, raum=.02, fx=kette(lambda x: eq(eq(x, 'tief', 90, 4), 'glocke', 800, 3), lambda x: druck(x, -18, 4)))
    L.spur('skank', 28, vol=-3.5, pan=-.5, raum=.12, breit=-.5, fx=lambda x: eq(eq(x, 'hp', 260), 'hoch', 4000, 4))
    L.spur('orgel', 18, vol=-4, pan=.45, raum=.1, breit=-.2, fx=saettigung(1.6))
    L.spur('trompete', 56, 17, vol=0, pan=.1, raum=.18, ausdruck=True, breit=-.4, fx=heller(2600, 3))
    L.spur('sax', 66, 17, vol=-4, pan=-.25, raum=.18, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-3, pan=.3, raum=.18, ausdruck=True, breit=-.4)
    L.spur('melodika', 22, 17, vol=0, raum=.4, ausdruck=True, breit=-.4, fx=echo(60 / 150 * 1.5, .5, .5, 2800))
    m = melodie
    a = m("5* 5* 1':2 7 6 5:2 | 3:3 5 3:2 1:2 | 6* 6* 1':2 7 6 4:2 | 5:3 6 5:2 2:2 | 5* 5* 1':2 7 6 5:2 | 3:2 5:2 1':2 2' 3' | 4':2 2' 7 5:2 7:2 | 1'^:2 5* 5* 1':2 -:2")
    b = m("3'^:4 2':2 1':2 | 7:2 1' 7 5:4 | 1'^:4 7:2 6:2 | 5:2 6 5 3:4 | 4:2 5 6 1':2 4':2 | 3':2 1' 5 3:2 5:2 | 2' 3' 4' 2' 7:2 5:2 | 1':3 5 1':2 -:2")
    dub = m("6:3 1' 3':4 | -:8 | 2':3 1' 6:4 | -:8 | 5:3 1' 3':4 | -:8 | 2':3 7 5:4 | -:8 | 6:3 1' 3':2 6':2 | -:8 | 4':3 3' 1':4 | -:8 | 3':3 1' 5:4 | -:8 | 2' 2' - 2' 4':4 | 5':8")
    A, B = akkorde('I I IV V I VIm V7 I'), akkorde('I V IV I IV I V7 I')
    D = akkorde('VIm VIm IV IV I I V V VIm VIm IV IV I I V7 V7')

    def ska(t, akk, laut):
        L.trommel('trommel', t, 8, {'K': '....x.......x...' if not laut else 'x...x...x...x...', 'X' if not laut else 'S': '....x.......x..-', 'H': 'o.x.o.x.o.x.o.x.' if not laut else '..x...x...x...x.', 'O': '................' if not laut else '......o.......o.'}, 100, {'S': 'x..x..x.x.x.xxxx', 'K': 'x...x...x...x...'})
        L.spuren['trommel'].n(t, 1, 49, 96)
        gehbass(L, 'bass', t, akk, 104)
        L.schlag('skank', t, akk, '..x...x...x...x.', 63, 79, 98, .1, 4, .004)
        L.schlag('orgel', t, akk, '..x-..x-..x-..x-', 58, 74, 90, .12, 3, 0)

    def blaeser(t, mel, akk, satz, v=104):
        L.singe('trompete', t, mel, 0, v)
        if satz:
            z = L.zweite(mel, akk, -1)
            L.singe('sax', t, z, 0, v - 8); L.singe('posaune', t, L.zweite(z, akk, -1), 0, v - 6)
        else:
            L.singe('posaune', t, mel, -1, v - 12)
    for i, (n, mel, akk, laut) in enumerate((('A', a, A, 0), ('A', a, A, 0), ('B', b, B, 1), ('A', a, A, 1), ('B', b, B, 1))):
        t = teil(L, n, 8)
        ska(t, akk, laut); blaeser(t, mel, akk, i != 0)
    t = teil(L, 'Tunnel', 16)
    L.trommel('trommel', t, 15, {'K': 'x.........x.....' '..........x.....', 'H': 'x...o...x...o.-.'}, 104)
    L.trommel('rim', t, 15, {'X': '........x.......' '........x.....o.'}, 104)
    L.bass('bass', t, D, '1.....1...5.8...' '1.....8.....5.a.', 112, laenge=.8)
    L.schlag('orgel', t, D, '....x.-.....x.-.', 58, 74, 84, .14, 3, 0)
    L.schlag('skank', t, D, '....x.......x...', 63, 79, 84, .1, 4, .004)
    L.singe('melodika', t, dub, 0, 104)
    L.trommel('trommel', t + 60, 1, {'S': 'x.x.x.x.xxxxxxxx', 'K': 'x...x...x...x...'}, 104)
    return schliesse(L)


# ---------------------------------------------------------------- Hamburg: Reeperbahn
def hamburg3():
    """ROCK 'N' ROLL, 178 BPM, A-Dur, geswingt. Zwölftaktiger Blues mit Kontrabass, Boogie-Klavier, Twang-Gitarre und Saxofon"""
    L = neu('hamburg3', 178, 57, .8, swing=.15, raster=.5)
    L.spur('trommel', 32, vol=0, raum=.14, trommel=True, streu=.004, fx=lambda x: druck(x, -18, 3))
    L.spur('bass', 32, vol=2, raum=.03, streu=.004, fx=kette(lambda x: eq(eq(x, 'glocke', 1100, 6), 'tief', 95, 3), lambda x: druck(x, -18, 4)))
    L.spur('klavier', 1, vol=-3, pan=.35, raum=.12, breit=-.1, fx=lambda x: eq(eq(x, 'hp', 160), 'hoch', 4000, 4))
    L.spur('rhythmus', 26, vol=-7, pan=-.5, raum=.08, breit=-.5, fx=ampere(12, 5000, 2))
    L.spur('twang', 27, vol=1, pan=-.08, raum=.3, breit=-.6, fx=kette(ampere(17, 5600, 4), echo(.115, .2, .35)))
    L.spur('sax', 66, 17, vol=1, pan=.08, raum=.18, ausdruck=True, breit=-.4, fx=kette(saettigung(2), heller(1800, 3)))
    L.spur('bari', 67, 17, vol=-4, pan=-.3, raum=.12, ausdruck=True, breit=-.4)
    m = melodie
    kopf = m("""5 6 1'* - 3' 1' 6 5 | 1':3 5 6:2 5:2 | 5 6 1'* - 3' 1' 6 5 | b7:3 5 3:2 1:2 | 6 1' b3'* - 4' b3' 1' 6 | 1':3 6 4:2 6:2 | 5 6 1'* - 3' 1' 6 5 | 1':4 5:2 3:2 |
                2' 2' 7 5 2':2 7:2 | 1' 1' 6 4 1':2 6:2 | 1'* 5 6 b7 1':2 1'* - | 5* - 7* - 2':2 -:2""")
    br = m("6:3 1' 4':4 | 4' 3' 1' 6 1':4 | 5:3 1' 3':4 | 3' b3' 1' 6 5:4 | #4:2 6:2 1':2 2':2 | #4':4 2':4 | 2' 2' 4' 4' 2' 2' 7 7 | 5* 5* 7* 7* 2'* 2'* 4':2")
    pia = m("""~3':2 1' 3' 5' 3' 1' 5 | ~3':2 1' 3' 5' 3' 1' 5 | 3' 5' 3' 1' 3' 1' 6 5 | b7 1' b7 5 3:2 -:2 | ~6':2 4' 6' 1'' 6' 4' 1' | 6' 4' 1' 6 4:2 -:2 | ~3':2 1' 3' 5' 3' 1' 5 | 3' b3' 1' 6 5:2 -:2 |
               7 2' 4' 2' 7 2' 5' 4' | 6 1' 4' 1' 6 1' b3' 1' | 1' 5 6 b7 1' b7 6 5 | 7 5 2 5 7:2 -:2""")
    git = m("""~5':3 5' ~5':3 5' | ~5' 3' 1' 6 1':4 | ~5':3 5' 6' 5' 3' 1' | 3' b3' 1' 6 5:4 | 4' 4' b3' 1' 4' 4' b3' 1' | 4' b3' 1' 6 1':4 | ~5':3 5' ~5':3 5' | 5' 3' 1' 5 3':4 |
               ~2':2 4' 2' 7 2' 4':2 | ~1':2 4' 1' 6 1' 4':2 | 3' b3' 1' 6 5 6 1' 3' | 2'* - 4'* - 5':2 -:2""")
    BL, BR = akkorde('I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7'), akkorde('IV IV I I II7 II7 V7 V7')

    def rock(t, n, akk, laut, stop=0):
        """stop: so viele Takte nur ein Schlag auf der Eins"""
        rest = [x for x in akk if x[0] >= stop * 4]
        for b in range(stop):
            for p in (36, 38, 49):
                L.spuren['trommel'].n(t + b * 4, .3, p, 104)
            L.spuren['bass'].n(t + b * 4, .5, tief(L, akk[b][4], 28), 108)
            L.schlag('bari', t, [akk[b]], 'x.......', 45, 58, 104, .3, 1, 0)
        L.trommel('trommel', t + stop * 4, n - stop, {'K': 'x...x...', 'S': '..X...X.', 'R': 'x.xxx.xx', 'P': '..o...o.'} if not laut else {'K': 'x.x.x.x.', 'S': '..X..oX.', 'O': 'x.x.x.x.'}, 100 + laut * 4, {'S': 'xxxxxxXX', 'K': 'x.x.x.x.'})
        L.spuren['trommel'].n(t + stop * 4, 1, 49, 100)
        gehbass(L, 'bass', t, rest, 106)
        s = L.spuren['rhythmus']                          # Quinte und Sexte im Wechsel
        for a, d, root, _, b in rest:
            g = tief(L, b, 40)
            for q in range(8):
                for p in (g, g + (9 if q % 4 in (2, 3) else 7)):
                    s.n(t + a + q * .5, .3, p, 100 - (q % 2) * 14)
    for n, wer, mel, laut in (('Kopf Gitarre', 'twang', kopf, 0), ('Kopf Saxofon', 'sax', kopf, 1)):
        t = teil(L, n, 12)
        rock(t, 12, BL, laut)
        L.singe(wer, t, mel, 0, 106, vib=wer == 'sax')
        L.schlag('klavier', t, BL, '.x.xx.x.' if laut else '..x...x.', 64, 81, 92, .2, 4, .003)
        if laut:
            L.schlag('bari', t, BL, 'x..x....', 40, 52, 96, .25, 1, 0)
    t = teil(L, 'Brücke', 8)
    rock(t, 8, BR, 0)
    L.singe('sax', t, br, 0, 106); L.singe('twang', t, L.zweite(br, BR, -1), 0, 88, vib=False)
    L.schlag('klavier', t, BR, 'xxxxxxxx', 69, 84, 88, .2, 3, .003)
    t = teil(L, 'Klavier', 12)
    rock(t, 12, BL, 0, stop=4)
    L.singe('klavier', t, pia, 1, 112, vib=False); L.singe('klavier', t, pia, 0, 96, vib=False)
    t = teil(L, 'Gitarre', 12)
    rock(t, 12, BL, 1)
    L.singe('twang', t, git, 0, 110, vib=False)
    L.schlag('klavier', t, BL, 'x.xxx.xx', 64, 81, 90, .2, 4, .003); L.schlag('bari', t, BL, 'x..x....', 40, 52, 96, .25, 1, 0)
    t = teil(L, 'Kopf alle', 12)
    rock(t, 12, BL, 1)
    L.singe('sax', t, kopf, 0, 108); L.singe('twang', t, L.zweite(kopf, BL, 1), 0, 100, vib=False)
    L.singe('klavier', t, kopf, 1, 96, vib=False)
    return schliesse(L)


# ---------------------------------------------------------------- Berlin: Brandenburger Tor
def berlin():
    """ORCHESTERMARSCH, 122 BPM, C-Dur. Trompeten, Hörner, Pauken, Wirbeltrommel und Pikkolo, im Trio singen die Streicher in F-Dur"""
    L = neu('berlin', 122, 60, 2.0)
    L.spur('marsch', 48, vol=1, raum=.3, trommel=True, breit=.2)
    L.spur('becken', 48, vol=-8, raum=.4, trommel=True, breit=.4)
    L.spur('pauke', 47, vol=-4, raum=.35)
    L.spur('trompete', 56, 17, vol=1.5, pan=.1, raum=.35, ausdruck=True, breit=-.1, fx=heller(2700, 3))
    L.spur('trompete2', 56, 17, vol=-3.5, pan=.35, raum=.35, ausdruck=True, breit=-.3)
    L.spur('horn', 60, 17, vol=-2, pan=-.35, raum=.45, ausdruck=True)
    L.spur('posaune', 57, 17, vol=-3, pan=.2, raum=.35, ausdruck=True)
    L.spur('tuba', 58, 17, vol=-1, raum=.25, ausdruck=True, breit=-.4)
    L.spur('nach', 60, 17, vol=-7, pan=-.4, raum=.3, ausdruck=True)
    L.spur('pikkolo', 72, 17, vol=-5, pan=-.15, raum=.4, ausdruck=True, breit=-.4)
    L.spur('geigen', 48, 17, vol=0, raum=.45, ausdruck=True, breit=.4)
    L.spur('lyra', 9, vol=-12, pan=-.3, raum=.35)
    m = melodie
    a = m("""1:2 1* 1* 3:2 5:2 | 1':3 7 6:2 5:2 | 4:2 4* 4* 6:2 1':2 | 7:3 6 5:4 | 1:2 1* 1* 3:2 5:2 | 1':3 2' 3':2 1':2 | 6:2 1' 6 4:2 2:2 | 5:2 6 7 2':2 -:2 |
             1:2 1* 1* 3:2 5:2 | 1':3 7 6:2 5:2 | 4:2 4* 4* 6:2 1':2 | 7:3 6 5:4 | 1:2 1* 1* 3:2 5:2 | 1':3 2' 3':2 1':2 | 4' 3' 2' 1' 7:2 2':2 | 1'^:2 5* 5* 1':2 -:2""")
    trio = m("""3:3 4 5:4 | 6:2 5:2 4:2 3:2 | 2:3 3 4:4 | 5:2 4:2 3:2 2:2 | 3:3 4 5:4 | 1':2 7:2 6:2 5:2 | #4:2 5 6 2:2 #4:2 | 5:6 5:2 |
                3:3 4 5:4 | 6:2 5:2 4:2 3:2 | 2:3 3 4:2 6:2 | 7:2 6:2 5:2 7:2 | 1':4 5:2 1':2 | 6:2 1':2 4':2 1':2 | 7:2 6:2 5:2 2:2 | 1:6 -:2""")
    lauf = m("""1' 2' 3' 4' 5':2 5'* 5'* | 6' 5' 4' 3' 4':2 -:2 | 4' 5' 6' 5' 4':2 4'* 4'* | 5' 4' 3' 2' 3':2 -:2 | 1' 2' 3' 4' 5':2 5'* 5'* | 6' 5' 6' 7' 1'':2 -:2 | 6' 4' 2' 4' 6' 4' 2' 4' | 7 2' 5' 2' 7:2 -:2""")
    A = akkorde('I I IV V I VIm IIm V I I IV V I VIm V7 I')
    T = akkorde('I IV V7 I I VIm II7 V7 I IV IIm V I IV V7 I')

    def marsch(t, akk, laut, n=16):
        L.trommel('marsch', t, n, {'S': 'x..-x.--x..-x-xx' '..--x.--x..-x---' if laut else '....o..-....o---', 'K': 'x.......x.......'}, 100 if laut else 84, {'S': 'x-x-x---xxxxxxxx', 'K': 'x...x...x...x...'})
        L.trommel('becken', t, n, {'C': 'x...............' '................' if laut else '................', 'Z': '....o.......o...' if laut else '................'}, 96)
        humta(L, t, akk, 'tuba', (('nach', 55, 70, 100),), '..x...x...x...x.', 36)
        for i, x in enumerate(akk):
            if laut or i % 4 == 0:
                L.spuren['pauke'].n(t + x[0], .8, tief(L, x[4], 38), 108)
                if i % 4 == 3:
                    for q in range(8):
                        L.spuren['pauke'].n(t + x[0] + 2 + q * .25, .25, tief(L, x[4], 38), 70 + 5 * q)
    for zweit in (0, 1):
        t = teil(L, 'Marsch', 16)
        marsch(t, A, 1)
        L.singe('trompete', t, a, 0, 106); L.singe('trompete2', t, L.zweite(a, A, -1), 0, 98)
        L.singe('horn', t, gegenstimme(A, -5, 9), 0, 96)
        L.singe('posaune', t, a if zweit else gegenstimme(A, -12, 0, 4.0), -1 if zweit else 0, 98)
        L.flaeche('geigen', t, A, 67, 84, 70)
        if zweit:                                        # Pikkolo läuft darüber
            L.singe('pikkolo', t, lauf, 1, 98); L.singe('pikkolo', t + 32, lauf, 1, 98)
            L.singe('lyra', t, a, 1, 96, vib=False)
    L.key += 5
    t = teil(L, 'Trio', 16)
    marsch(t, T, 0)
    L.singe('geigen', t, trio, 0, 108); L.singe('geigen', t, trio, 1, 92)
    L.singe('horn', t, L.zweite(trio, T, -1), 0, 94)
    L.singe('pikkolo', t + 32, gegenstimme(ab(T, 32), 12, 24, 1.0), 1, 76)
    L.key -= 5
    return schliesse(L)


# ---------------------------------------------------------------- Berlin: Alexanderplatz
def berlin2():
    """ELEKTRO-HOUSE, 128 BPM, E-Dur. Nur Synthesizer und Maschinentrommeln: Riff, Aufbau mit Anlauf, dann der große Einsatz"""
    L = neu('berlin2', 128, 64, .9)
    P = lambda t, e=.5: synth.pumpe(L, t, e)
    L.spur('kick', 0, vol=2.5, raum=0, ton=synth.maschine, streu=0)
    L.spur('takt', 0, vol=-3.5, raum=.12, ton=synth.maschine, streu=0)
    L.spur('anlauf', 0, vol=-6, raum=.2, ton=synth.maschine, streu=0)
    L.spur('bass', 0, vol=1, raum=0, ton=synth.bass, streu=0, fx=kette(saettigung(2), P(.75)))
    L.spur('riff', 0, vol=-1, pan=.1, raum=.15, ton=synth.zupf, streu=0, fx=echo(60 / 128 * .75, .45, .4))
    L.spur('akkorde', 0, vol=-2, raum=.2, ton=synth.flaeche, streu=0, breit=.3, fx=P(.8))
    L.spur('lead', 0, vol=.3, raum=.18, ton=synth.leit, streu=0, fx=kette(echo(60 / 128 * .75, .35, .22), P(.45)))
    L.spur('schiene', 0, vol=-14, pan=-.3, raum=.3, trommel=True, breit=.5)
    riff = SECH("1:2 5:2 1':2 5 3 - 5:2 1':2 - 7:2 | 1:2 5:2 1':2 5 3 - 5:2 3':2 - 2':2 | b7,:2 4:2 b7:2 4 2 - 4:2 b7:2 - 6:2 | 4:2 1':2 4 6 1':2 - 6:2 4':2 - 1':2")
    drop = SECH("""5:3 5:3 1':2 - 7:2 5:2 3:3 | 6:3 6:3 1':2 - 3':2 1':2 6:3 | 6:3 6:3 1':2 - 4':2 3':2 1':3 | 2':3 7:3 5:2 - 7:2 2':2 5:3 |
                   5:3 5:3 1':2 - 7:2 5:2 3:3 | 6:3 6:3 1':2 - 3':2 1':2 6:3 | 4':3 4':3 3':2 - 1':2 6:2 1':3 | 2':3 2':3 5':2 - 4':2 2':2 7:3""")
    weit = SECH("3':8 5:4 1':4 | 1':8 6:8 | 4':8 1':4 3':4 | 2':8 7:8 | 3':8 5':4 3':4 | 1':8 3':8 | 4':8 6':8 | 5':16")
    R, D = akkorde('I I bVII IV'), akkorde('I VIm IV V')

    def beat(t, n, voll):
        L.trommel('kick', t, n, {'K': 'x...x...x...x...'}, 108)
        L.trommel('takt', t, n, {'E': '....x.......x...', 'O': '..x...x...x...x.', 'H': 'o-.oo-.oo-.oo-.o' if voll else '................'}, 100)
        L.spuren['takt'].n(t, 1, 49, 100)
    t = teil(L, 'Riff', 16)
    beat(t, 16, 0)
    r = takte(R, 16)
    L.bass('bass', t, r, '..1...1...1.8.1.', 104, laenge=.2)
    for k in range(4):
        L.singe('riff', t + k * 16, riff, 0, 104, vib=False)
    L.schlag('akkorde', t + 32, takte(R, 8), 'x..x..x.....x...', 59, 76, 96, .22, 4, 0)
    L.trommel('schiene', t + 32, 8, {'N': 'x.x.....x.x.....', 'W': '..-.......-.....'}, 92)
    t = teil(L, 'Aufbau', 8)
    d8 = takte(D, 8)
    L.flaeche('akkorde', t, d8, 57, 76, 100)
    L.singe('riff', t, weit, 0, 108, vib=False)
    L.trommel('takt', t, 4, {'E': '....x.......x...'}, 84)
    for k, z in enumerate(('x...x...x...x...', 'x...x...x...x...', 'x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxx....')):
        L.trommel('takt', t + 16 + k * 4, 1, {'S': z}, 78 + 8 * k)
    L.spuren['anlauf'].n(t + 32 - 1.9 / 60 * 128, 1, 45, 108)
    for k in (0, 1):
        t = teil(L, 'Einsatz', 8)
        beat(t, 8, 1)
        L.singe('lead', t, drop, 0, 108, vib=False)
        L.schlag('akkorde', t, d8, 'x..x..x...x.x..x', 59, 78, 104, .2, 4, 0)
        L.bass('bass', t, d8, '1.11..1.11.1..8.', 106, laenge=.18)
        if k:
            L.zupfen('riff', t, d8, [0, 2, 1, 3, 2, 4], 64, 90, 92, .25, .15)
            L.singe('lead', t, L.zweite(drop, d8, -1), 0, 84, vib=False)
    t = teil(L, 'Ausklang', 8)
    beat(t, 8, 1)
    L.bass('bass', t, takte(R, 8), '1..1..1...1.8.1.', 104, laenge=.2)
    L.singe('lead', t, weit, 0, 92, vib=False)
    L.singe('riff', t, riff, 0, 100, vib=False); L.singe('riff', t + 16, riff, 0, 100, vib=False)
    return schliesse(L)


# ---------------------------------------------------------------- Berlin: Olympiastadion
def berlin3():
    """STADIONROCK, 138 BPM, B-Dur. Zwei verzerrte Gitarren, große Trommeln, Stadionorgel und klatschende Ränge"""
    L = neu('berlin3', 138, 58, 1.5)
    L.spur('trommel', 16, vol=1.5, raum=.22, trommel=True, streu=.004, fx=lambda x: eq(eq(druck(x, -18, 4, .006, .1), 'tief', 80, 3), 'hoch', 6000, 3))
    L.spur('raenge', 0, vol=-4, raum=.6, trommel=True, breit=.6, streu=.014)
    L.spur('bass', 34, vol=0, raum=.02, fx=kette(heller(900, 4), saettigung(2.4), lambda x: druck(x, -18, 4)))
    L.spur('git_l', 29, vol=-3.5, pan=-.8, raum=.06, breit=-.8, fx=ampere(28, 4700, 3))
    L.spur('git_r', 27, vol=-3.5, pan=.8, raum=.06, breit=-.8, fx=ampere(29, 4500, 3))
    L.spur('solo', 27, vol=1.5, pan=-.06, raum=.3, breit=-.6, fx=kette(ampere(32, 5600, 5), echo(60 / 138 * .75, .35, .2)))
    L.spur('solo2', 27, vol=-3, pan=.3, raum=.3, breit=-.6, fx=ampere(31, 5400, 4))
    L.spur('trompete', 56, 17, vol=-1, raum=.35, ausdruck=True, breit=0)
    L.spur('orgel', 16, vol=0, pan=.05, raum=.45, breit=-.1, fx=saettigung(1.8))
    m = melodie
    a = m("""5:2 5* 5* 6:2 5:2 | 1':4 5:2 -:2 | 4:2 4* 4* 5:2 4:2 | 6:4 4:2 -:2 | 5:2 5* 5* 6:2 5:2 | 3':4 1':2 6:2 | 2':2 1' 6 4:2 6:2 | 5* 5* 7:2 2':2 -:2""")
    b = m("1':2 3':2 5':4 | 4':2 3' 2' 1':2 6:2 | 5:2 1':2 3':4 | 2':2 1' 2' 7:2 5:2 | 6:2 1':2 4':4 | 3':2 2' 1' 5:2 1':2 | 2':2 3' 4' 2':2 7:2 | 1':6 -:2")
    org = m("1 3 5:2 1 3 5:2 | 1 3 5 1' 5:2 -:2 | 1 4 6:2 1 4 6:2 | 1 4 6 1' 6:2 -:2 | 3 5 1':2 3 5 1':2 | 4 6 1':2 4 6 1':2 | 5* 5* 6* 6* 7* 7* 2'* 2'* | 5':4 -:4")
    A, B, C = akkorde('I I IV IV I VIm IIm V'), akkorde('I IV I V IV I V7 I'), akkorde('I I IV IV I IV V V')

    def rock(t, n, akk, chor):
        L.trommel('trommel', t, n, {'K': 'x...x.x.x.x.x...' if chor else 'x.x...x.x.......', 'S': '....X.......X...', 'O' if chor else 'H': 'x...x...x...x...' if chor else 'x.x.x.x.x.x.x.x.'}, 104, {'K': 'x...x...x...x...', 'S': '....X...x.x.....', 'T': '..........x.x...', 'L': '............xx..', 'F': '..............xx'})
        L.spuren['trommel'].n(t, 1, 49, 110)
        L.bass('bass', t, akk, '1.1.1.1.1.1.1.1.', 104, laenge=.4)
        for g in ('git_l', 'git_r'):
            powern(L, g, t, akk, 'X.....X.....X...' if chor else 'x.x.x.x.x.x.x.x.', .28 if chor else .18, 106 if chor else 98)
    for i, (n, mel, akk, chor) in enumerate((('Strophe', a, A, 0), ('Strophe', a, A, 0), ('Refrain', b, B, 1), ('Strophe', a, A, 0), ('Refrain', b, B, 1))):
        t = teil(L, n, 8)
        rock(t, 8, akk, chor)
        L.singe('solo', t, mel, 1 if chor == 0 and i else 0, 108, vib=False, legato=1.0)
        if i:
            L.singe('solo2', t, L.zweite(mel, akk, -1), 1 if chor == 0 else 0, 100, vib=False, legato=1.0)
        if chor:
            L.singe('trompete', t, mel, 0, 104)
            L.trommel('raenge', t, 8, {'E': '....X.......X...'}, 100)
        else:
            L.flaeche('orgel', t, akk, 58, 74, 56)
    t = teil(L, 'Ränge', 8)                                # nur Trommeln, Klatschen und die Stadionorgel
    L.trommel('trommel', t, 8, {'K': 'x..x..x.x...x...', 'F': 'x..x..x.x...x...', 'S': '................'}, 108, {'S': 'x.x.x.x.xxxxxxxx', 'K': 'x...x...x...x...'})
    L.trommel('raenge', t, 8, {'E': '....X.X.....X.X.'}, 108)
    L.singe('orgel', t, org, 0, 112, vib=False); L.singe('orgel', t, org, 1, 96, vib=False)
    for g in ('git_l', 'git_r'):
        powern(L, g, t + 16, ab(C, 16), 'X...............', .9, 104)
    L.bass('bass', t, C, '1..1..1.1.......', 104, laenge=.3)
    t = teil(L, 'Refrain', 8)
    rock(t, 8, B, 1)
    L.singe('solo', t, b, 0, 110, vib=False, legato=1.0); L.singe('solo2', t, L.zweite(b, B, -1), 0, 100, vib=False, legato=1.0); L.singe('trompete', t, b, 0, 106)
    L.singe('orgel', t, b, 1, 84, vib=False); L.trommel('raenge', t, 8, {'E': '....X.......X...'}, 104)
    return schliesse(L)


# ---------------------------------------------------------------- Bayern: Schloss Neuschwanstein
def bayern():
    """MÄRCHENWALZER im Dreivierteltakt, 190 BPM, A-Dur. Flöte, Harfe, Celesta und Streicher, dazu ein Hornthema in D-Dur"""
    L = neu('bayern', 190, 69, 2.2, takt=3, raster=.5)
    L.spur('schlag', 48, vol=-9, raum=.4, trommel=True, breit=.3)
    L.spur('pauke', 47, vol=-7, raum=.4)
    L.spur('bass', 43, 17, vol=-3, raum=.2, ausdruck=True, breit=-.3)
    L.spur('zupfbass', 45, vol=-2, raum=.2)
    L.spur('nach', 45, vol=-3, pan=-.3, raum=.25, breit=.2)
    L.spur('harfe', 46, vol=-4, pan=.4, raum=.35, breit=.1)
    L.spur('celesta', 8, vol=-6, pan=-.35, raum=.35)
    L.spur('floete', 73, 17, vol=2, raum=.35, ausdruck=True, breit=-.4, fx=heller(2800, 2))
    L.spur('oboe', 68, 17, vol=-4, pan=.2, raum=.35, ausdruck=True, breit=-.4)
    L.spur('geigen', 48, 17, vol=0, raum=.45, ausdruck=True, breit=.4)
    L.spur('celli', 42, 17, vol=-4, pan=.2, raum=.35, ausdruck=True, breit=0)
    L.spur('horn', 60, 17, vol=2, pan=-.1, raum=.55, ausdruck=True, breit=.2)
    a = WALZ("""5:2 1':2 3':2 | 5':4 3':2 | 4':4 2':2 | 7:6 | 5:2 7:2 2':2 | 4':4 2':2 | 3':4 1':2 | 5:6 | 5:2 1':2 3':2 | 5':4 3':2 | 6':4 4':2 | 1':6 | 2':2 4':2 3' 2' | 7:4 5:2 | 1':6 | -:6""")
    b = WALZ("""6:2 1':2 3':2 | 6':6 | 5':4 3':2 | 7:6 | 6:2 1':2 4':2 | 6':4 4':2 | 5':4 3':2 | 1':6 | 2':2 4':2 6':2 | 6':2 5':2 4':2 | 3':2 5':2 1'':2 | 6':6 | #4':4 2':2 | 6':2 #4':2 2':2 | 5':6 | 4':2 2':2 7:2""")
    h = WALZ("""1:6 | 5:6 | 6:4 5:2 | 3:6 | 4:6 | 1':4 6:2 | 5:6 | 5:4 5:2 | 1:6 | 5:6 | 1':4 7:2 | 5:6 | 6:4 1':2 | 6:4 4:2 | #4:2 6:2 2':2 | 1':2 6:2 #4:2""")
    A, B = akkorde('I I V7 V7 V7 V7 I I I I IV IV IIm V7 I I', 3), akkorde('VIm VIm IIIm IIIm IV IV I I IIm IIm I VIm II7 II7 V7 V7', 3)
    H = akkorde('I I IV I IV IV V V7 I I VIm IIIm IV IV II7 II7', 3)

    def walzer(t, akk, laut):
        n = len(akk)
        for i, (a_, d, root, _, bs) in enumerate(akk):
            g = tief(L, bs + (7 if i % 2 and akk[i - 1][4] == bs else 0), 33)
            L.spuren['zupfbass'].n(t + a_, .9, g, 108)
            if laut:
                L.spuren['bass'].n(t + a_, 1.6, g, 96); L.spuren['bass'].regler += [(t + a_, 2, 110), (t + a_ + 1.5, 2, 70)]
                L.spuren['pauke'].n(t + a_, .8, tief(L, bs, 40), 92)
        L.schlag('nach', t, akk, '..x.x.', 57, 73, 96, .3, 3, .004)
        L.trommel('schlag', t, n, {'S': '..-.-.' '..-.--', 'K': 'x.....'} if laut else {'Z': '......', 'S': '......'}, 92)
        for i in range(n):
            L.spuren['schlag'].n(t + i * 3, .4, 81, 70)
            if laut:
                for q in (1, 2):
                    L.spuren['schlag'].n(t + i * 3 + q, .3, 54, 62)
    for i, (n, mel, akk, laut) in enumerate((('Walzer', a, A, 0), ('Walzer', a, A, 1), ('Mittelteil', b, B, 0), ('Walzer', a, A, 1), ('Hornthema', h, H, 1), ('Mittelteil', b, B, 1))):
        horn = n == 'Hornthema'
        L.key += 5 if horn else 0
        t = teil(L, n, 16)
        walzer(t, akk, laut)
        if horn:                                         # Hörner und Celli breit, Celesta und Harfe rauschen darüber
            L.singe('horn', t, mel, -1 if L.key > 72 else 0, 110); L.singe('celli', t, mel, -1, 98)
            L.singe('geigen', t, gegenstimme(akk, 3, 17, 3.0), 0, 92)
            L.zupfen('harfe', t, akk, [0, 1, 2, 3, 4, 5], 62, 93, 92, .5, .6)
            L.zupfen('celesta', t, akk, [5, 4, 3, 2, 1, 0], 74, 98, 90, .5, .4)
        else:
            L.singe('geigen' if i == 3 else 'floete', t, mel, 0, 104)
            L.zupfen('harfe', t, akk, [0, 1, 2, 3, 2, 1], 57, 81, 82, .5, .6)
            if i:
                L.singe('oboe', t, L.zweite(mel, akk, -1), 0, 88)
                L.singe('geigen' if i != 3 else 'floete', t, gegenstimme(akk, -5, 10, 3.0) if i != 3 else mel, 0 if i != 3 else 1, 84)
            L.singe('celesta', t, [x for x in mel if x[0] % 3 == 0], 1, 88, vib=False)
        L.key -= 5 if horn else 0
        for k, s in enumerate((0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19)):       # Harfenlauf in den nächsten Teil
            L.spuren['harfe'].n(t + 45 + k * .25, .6, 57 + s, 78 + 2 * k)
    return schliesse(L)


# ---------------------------------------------------------------- Bayern: Volksfest
def bayern2():
    """BLASKAPELLE, schnelle Polka, 162 BPM, F-Dur. Tuba, Flügelhörner, Klarinetten und Ziehharmonika, mit Trio in B-Dur. Ganz ohne Strom"""
    L = neu('bayern2', 162, 65, .9)
    L.spur('trommel', 0, vol=0, raum=.15, trommel=True, streu=.007)
    L.spur('tuba', 58, 17, vol=2, raum=.12, ausdruck=True, breit=-.5, fx=lambda x: eq(eq(x, 'glocke', 500, 3), 'tief', 85, 3))
    L.spur('nach', 60, 17, vol=-3, pan=-.4, raum=.16, ausdruck=True, breit=-.2)
    L.spur('quetsche', 21, 8, vol=-3, pan=.45, raum=.14, breit=-.3)
    L.spur('klari', 71, 17, vol=0, pan=.1, raum=.18, ausdruck=True, breit=-.4, fx=heller(2500, 3))
    L.spur('klari2', 71, 17, vol=-4, pan=.35, raum=.18, ausdruck=True, breit=-.4)
    L.spur('fluegel', 56, 17, vol=0, pan=-.12, raum=.2, ausdruck=True, breit=-.3, fx=lambda x: eq(x, 'hoch', 3500, -3))
    L.spur('fluegel2', 56, 17, vol=-4, pan=-.35, raum=.2, ausdruck=True, breit=-.3, fx=lambda x: eq(x, 'hoch', 3500, -3))
    L.spur('tenor', 57, 17, vol=0, pan=.15, raum=.22, ausdruck=True, breit=-.3)
    m = melodie
    a = m("5 #4 5 3' - 1' 5:2 | 6 #5 6 4' - 1' 6:2 | 7 #6 7 4' - 2' 7:2 | 1' 7 1' 3' 5:4 | 5 #4 5 3' - 1' 5:2 | 6 #5 6 4' - 1' 6:2 | 7 2' 4' 2' 7 5 6 7 | 1':2 5* 5* 1':2 -:2")
    b = m("5':3 5' 5':2 3':2 | 1':4 5:2 1':2 | 4':3 4' 4':2 2':2 | 7:4 5:2 7:2 | 4':3 4' 6':2 4':2 | 3':3 3' 5':2 3':2 | 2' 3' 4' 2' 7:2 5:2 | 1':3 5 1':2 -:2")
    trio = m("""3:4 5:2 3:2 | 1':6 5:2 | 6:4 1':2 6:2 | 5:8 | 4:4 6:2 4:2 | 2':6 1':2 | 7:4 6:2 7:2 | 5:8 | 3:4 5:2 3:2 | 1':6 3':2 | 2':4 1':2 6:2 | 4:8 | 4:2 6:2 1':2 6:2 | 5:2 1':2 3':2 1':2 | 2':2 7:2 5:2 7:2 | 1':6 -:2""")
    lauf = m("""1' 3' 5' 3' 1' 3' 5' 3' | 1' 3' 5' 3' 1':2 -:2 | 1' 4' 6' 4' 1' 4' 6' 4' | 1' 3' 5' 3' 1':2 -:2 | 2' 4' 6' 4' 2' 4' 6' 4' | 2' 4' 6' 4' 2':2 -:2 | 7 2' 5' 2' 7 2' 5' 2' | 7 2' 5' 4' 2':2 -:2""")
    A, B = akkorde('I IV V7 I I IV V7 I'), akkorde('I I V7 V IV I V7 I')
    T = akkorde('I I IV I IIm IIm V V7 I I7 IV IV IV I V7 I')

    def polka(t, akk, laut):
        L.trommel('trommel', t, len(akk), {'K': 'x.......x.......', 'S': '....x..-....x.--' if laut else '....o.......o...', 'C': '................' '................', 'P': '....o.......o...'}, 98, {'K': 'x.......x.......', 'S': 'x-x-x-x-xxxxx...'})
        if laut:
            L.trommel('trommel', t, len(akk), {'Z': '....x.......x...'}, 84)
        humta(L, t, akk, 'tuba', (('nach', 57, 72, 104), ('quetsche', 62, 79, 92)), '....x.......x...' if not laut else '..x...x...x...x.', 31)
    for i, (n, mel, akk, laut) in enumerate((('Polka', a, A, 0), ('Polka', a, A, 0), ('Refrain', b, B, 1), ('Refrain', b, B, 1), ('Polka', a, A, 1))):
        t = teil(L, n, 8)
        polka(t, akk, laut)
        if n == 'Polka':
            L.singe('klari', t, mel, 0, 108)
            if i:
                L.singe('klari2', t, L.zweite(mel, akk, -1), 0, 98)
        else:
            L.singe('fluegel', t, mel, -1, 108); L.singe('fluegel2', t, L.zweite(mel, akk, -1), -1, 102)
            L.singe('tenor', t, gegenstimme(akk, -10, 5), 0, 92)
            if i == 3:
                L.singe('klari', t, mel, 0, 98)
    L.key -= 7                                             # Trio in B-Dur: Tenorhorn singt, Klarinette perlt
    t = teil(L, 'Trio', 16)
    polka(t, T, 0)
    L.singe('tenor', t, trio, 0, 110); L.singe('fluegel2', t, L.zweite(trio, T, 1), 0, 88)
    L.singe('klari', t, lauf, 1, 84); L.singe('klari', t + 32, ab(lauf, 0, 8), 1, 84)
    L.key += 7
    t = teil(L, 'Refrain', 8)
    polka(t, B, 1)
    L.singe('fluegel', t, b, -1, 110); L.singe('fluegel2', t, L.zweite(b, B, -1), -1, 102); L.singe('klari', t, b, 0, 100); L.singe('tenor', t, b, -1, 98)
    return schliesse(L)


# ---------------------------------------------------------------- Bayern: Zugspitze
def bayern3():
    """DRUM AND BASS mit Eisglocken, 174 BPM, E-Dur. Weite Flächen, gebrochener Beat, tiefer Bass und eine lange, schwebende Melodie"""
    L = neu('bayern3', 174, 64, 2.4)
    L.spur('beat', 1, vol=1, raum=.08, trommel=True, streu=.002, fx=lambda x: eq(eq(eq(druck(x, -20, 5, .004, .06), 'tief', 85, 3), 'glocke', 200, 2), 'hoch', 7000, 3))
    L.spur('tief', 38, vol=1.5, raum=0, ton=synth.bass, fx=lambda x: eq(eq(x, 'lp', 900), 'tief', 80, 3))
    L.spur('flaeche', 0, vol=-1.5, raum=.5, ton=synth.flaeche, breit=.4, fx=lambda x: eq(eq(x, 'hp', 200), 'lp', 5000))
    L.spur('eis', 9, vol=-5, pan=.2, raum=.5, breit=.1, fx=kette(lambda x: eq(x, 'hoch', 5000, -5), echo(60 / 174 * .75, .5, .45, 4500)))
    L.spur('vibra', 11, vol=2, pan=-.05, raum=.4, breit=.1)
    L.spur('celesta', 8, vol=-2, pan=-.15, raum=.45, breit=-.2)
    L.spur('floete', 75, 17, vol=0, pan=.05, raum=.5, ausdruck=True, breit=-.3)
    L.spur('streich', 48, 17, vol=-3, raum=.5, ausdruck=True, breit=.4)
    m = melodie
    a = m("""5:4 3':4 | 2':2 1':6 | 7:4 2':4 | 1':2 7:2 5:4 | 6:4 3':4 | 2':2 1':6 | 6:4 4':4 | 3':2 2':2 1':4 | 5:4 3':4 | 2':2 1':6 | 7:4 2':4 | 1':2 7:2 5:4 | 6:4 3':4 | 2':2 1':6 | 6:2 1':2 4':2 6':2 | 5':2 4':2 2':4""")
    b = m("""4':6 3':2 | 2':4 5':4 | 3':6 2':2 | 1':8 | 4':6 5':2 | 5':4 4':4 | 3':8 | 5:4 1':4 | 4':6 3':2 | 2':4 5':4 | 3':6 2':2 | 1':8 | 4':2 6':2 1'':4 | 7':4 5':4 | 1'':8 | -:8""")
    A = akkorde('Iadd9 Iadd9 V V VIm7 VIm7 IVadd9 IVadd9 Iadd9 Iadd9 V V VIm7 VIm7 IVadd9 V')
    B = akkorde('IV V VIm VIm IV V I I IV V VIm VIm IV V I I')

    def beat(t, n, voll):
        L.trommel('beat', t, n, {'K': 'x.........x.....' 'x..x......x.....', 'S': '....X..-.-..X..-' '....X..-.-..X.-.', 'R' if voll else 'H': 'x.x.x.x.x.x.x.x.', 'O': '..............o.' if voll else '................'}, 104, {'K': 'x.........x.....', 'S': '....X..x.x.xX.xx'})
        L.spuren['beat'].n(t, 1, 49, 100)

    def grund(t, akk, voll):
        beat(t, len(akk), voll)
        for a_, d, root, _, bs in akk:                    # langer Grundton, der am Taktende kurz wegspringt
            g = tief(L, bs, 28)
            L.spuren['tief'].n(t + a_, 2.3 if voll else 3.2, g, 110)
            if voll:
                L.spuren['tief'].n(t + a_ + 2.5, .4, g + 12, 100); L.spuren['tief'].n(t + a_ + 3.25, .6, g, 108)
        L.flaeche('flaeche', t, akk, 55, 76, 90)
        L.zupfen('eis', t, akk, [0, 3, 1, 4, 2, 5, 3, 1], 76, 100, 88, .5 if not voll else .25, .2)
    t = teil(L, 'Aufstieg', 16)
    grund(t, A, 0)
    L.singe('vibra', t, a, 0, 112, vib=False); L.singe('celesta', t, a, 1, 96, vib=False)
    for k in (0, 1):
        t = teil(L, 'Gipfel', 16)
        grund(t, B, 1)
        L.singe('floete', t, b, 0, 108); L.singe('streich', t, b, 0 if not k else -1, 92); L.singe('celesta', t, b, 0, 100, vib=False)
        if k:
            L.singe('vibra', t, L.zweite(b, B, -1), 0, 100, vib=False)
            continue
        t = teil(L, 'Stille', 8)                          # Schlagzeug weg, nur Glocken und Fläche, dann Wirbel
        L.flaeche('flaeche', t, ab(A, 0, 32), 55, 76, 100); L.flaeche('streich', t, ab(A, 0, 32), 64, 83, 80)
        L.zupfen('eis', t, ab(A, 0, 32), [0, 2, 4, 5, 3, 1], 76, 100, 100, .5, .4)
        L.singe('vibra', t, ab(a, 0, 32), 0, 108, vib=False)
        for i, z in enumerate(('x...x...x...x...', 'x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxxxxxx')):
            L.trommel('beat', t + 20 + i * 4, 1, {'S': z}, 66 + 14 * i)
    return schliesse(L)


# ---------------------------------------------------------------- Nordrhein-Westfalen: Dom und Rhein
def nrw():
    """KARNEVALS-SAMBA, 118 BPM in Sechzehnteln, C-Dur. Altsaxofon, Klavier-Montuno, Trompeten und eine ganze Trommelgruppe"""
    L = neu('nrw', 118, 60, 1.0)
    L.spur('surdo', 116, vol=1, raum=.12, breit=-.3, fx=lambda x: eq(x, 'tief', 90, 3))
    L.spur('samba', 0, vol=-1, pan=.1, raum=.12, trommel=True, breit=.4, streu=.005)
    L.spur('shaker', 0, vol=-7, pan=-.2, raum=.1, trommel=True, breit=.4)
    L.spur('bass', 33, vol=1, raum=.02, fx=lambda x: druck(x, -18, 4))
    L.spur('klavier', 0, vol=-1.5, pan=-.35, raum=.12, breit=-.2, fx=lambda x: eq(eq(x, 'hp', 180), 'hoch', 4500, 3))
    L.spur('gitarre', 24, vol=-4, pan=.5, raum=.12, breit=-.4)
    L.spur('sax', 65, 17, vol=.5, raum=.18, ausdruck=True, breit=-.4, fx=kette(saettigung(1.4), heller(2000, 3)))
    L.spur('trompeten', 56, 17, vol=-1, pan=.25, raum=.2, ausdruck=True, breit=-.1, fx=heller(2600, 3))
    L.spur('posaune', 57, 17, vol=-3, pan=-.2, raum=.2, ausdruck=True, breit=-.3)
    a = SECH("""5:2 5 6:2 5 3:2 - 5:2 1':2 5:3 | 3:2 3 5:2 3 1:2 - 3:2 5:2 3:3 | 4:2 4 6:2 4 2:2 - 4:2 6:2 1':3 | 7:2 6 5:2 4 2:2 - 5:2 7:2 2':3 |
                3':2 2' 1':2 5 6:2 - 5:2 1':2 3':3 | #1':2 3' 6:2 #1' 3':2 - 5':2 3':2 #1':3 | 4':2 3' 2':2 1' 6:2 - 2':2 1':2 6:3 | 7:2 2' 5:2 7 1':2 - 1':2 1':2 -:3""")
    b = SECH("6:6 1':2 4':8 | 3':6 2':2 1':8 | 2':4 4':4 6:4 2':4 | 7:8 5:4 6:2 7:2 | 1':6 4':2 6':8 | 5':6 3':2 1':8 | 2':4 4':4 7:4 2':4 | 1':12 -:4")
    ruf = SECH("5'* 5'* - 5'* - 3'* - 5' -:8 | -:8 5* 5* - 5* - 6* - 7* | 4'* 4'* - 4'* - 2'* - 4' -:8 | -:8 5* 5* - 7* - 2'* - 4'* | 5'* 5'* - 5'* - 3'* - 5' -:8 | 6'* 6'* - 6'* - 4'* - 6' -:8 | 5' - 5' 5' - 4' - 4' 2' - 2' 2' - 7 - 7 | 5'^:4 -:12")
    A, B = akkorde('I I IIm V7 I VI7 IIm V7,I'), akkorde('IV I IIm V7 IV I V7 I')
    C = akkorde('I V7 IIm V7 I IV V7 V7')

    def samba(t, akk, voll):
        n = len({int(x[0] // 4) for x in akk})
        for i in range(n):
            for q, p, v in ((0, 45, 84), (1, 40, 112), (2, 45, 84), (3, 40, 116), (3.75, 45, 80)):
                L.spuren['surdo'].n(t + i * 4 + q, .8, p, v)
        L.trommel('samba', t, n, {'X': 'x.x..x.x.x.xx.x.', 'S': '-.-o-.-o-.-o-.oo', 'N': '..x..x....x..x..', 'W': 'x..x..x...x.x...' if voll else '................', 'J': '......xx......xx'}, 96, {'S': 'x.xx.xx.x.xxxxxx', 'N': 'x..x..x.x..x..x.'})
        L.trommel('shaker', t, n, {'G': 'x-oxx-oxx-oxx-ox', 'A': '..x...x...x...x.' if voll else '................'}, 92)
        L.spuren['samba'].n(t, 1, 49, 92)

    def begleit(t, akk, voll):
        samba(t, akk, voll)
        L.bass('bass', t, akk, '1..51..51..51..a', 104, laenge=.3)
        L.schlag('gitarre', t, akk, 'x.x..x.x.x..x.x.', 55, 72, 90, .18, 4, .006)
        s = L.spuren['klavier']                           # Montuno in Oktaven
        for a_, d, root, toene, _ in akk:
            lage = L.lage(toene, 64, 80)[:4]
            for q in range(int(d * 4)):
                c = '0.21.2.10.21.21.'[(int(a_ * 4) + q) % 16]
                if c != '.':
                    for o in (0, 12):
                        s.n(t + a_ + q * .25, .2, lage[int(c) % len(lage)] - 12 + o, 96 + L.r.randint(-5, 5))
    for i, (n, mel, akk, voll) in enumerate((('Samba', a, A, 0), ('Samba', a, A, 1), ('Schunkeln', b, B, 1), ('Trommelzug', ruf, C, 1), ('Samba', a, A, 1), ('Schunkeln', b, B, 1))):
        t = teil(L, n, 8)
        if n == 'Trommelzug':                             # die Trommelgruppe zieht vorbei, Trompeten rufen
            samba(t, akk, 1)
            L.trommel('samba', t, 8, {'S': 'x-xx-xx-x-xx-xx-', 'D': 'x..x..x.....x.x.', 'W': 'x.x..x.x.xx.x.x.'}, 104)
            L.singe('trompeten', t, mel, 0, 108); L.singe('posaune', t, L.zweite(mel, akk, -1), 0, 104)
            continue
        begleit(t, akk, voll)
        L.singe('sax', t, mel, 0, 108)
        if n == 'Schunkeln':
            L.singe('trompeten', t, mel, 0, 94); L.singe('posaune', t, L.zweite(mel, akk, -1), 0, 98)
        elif i:
            L.schlag('trompeten', t, akk, '................' '..........x.xx..', 67, 82, 100, .15, 3, 0); L.spuren['trompeten'].regler.append((t, 2, 112))
            L.singe('posaune', t, gegenstimme(akk, -8, 5), 0, 90)
    return schliesse(L)


# ---------------------------------------------------------------- Nordrhein-Westfalen: Zeche Zollverein
def nrw2():
    """INDUSTRIAL-METAL, 108 BPM, schwer und stampfend, H-Dur. Tiefe Gitarrenwand, Amboss, Dampf und verzerrter Synthesizer"""
    L = neu('nrw2', 108, 59, 1.3)
    L.spur('trommel', 16, vol=2, raum=.2, trommel=True, streu=.003, fx=lambda x: eq(eq(druck(x, -20, 5, .005, .1), 'tief', 75, 4), 'hoch', 5000, 4))
    L.spur('kick', 0, vol=-2, raum=0, ton=synth.maschine, streu=0)
    L.spur('amboss', 0, vol=-2, pan=.15, raum=.35, ton=synth.amboss, breit=.3)
    L.spur('dampf', 0, vol=-12, pan=-.4, raum=.3, ton=synth.maschine)
    L.spur('bass', 34, vol=1, raum=.02, fx=kette(heller(1000, 5), saettigung(3.5), lambda x: druck(x, -18, 5)))
    L.spur('git_l', 30, vol=-1.5, pan=-.85, raum=.04, breit=-.8, fx=ampere(34, 4900, 4))
    L.spur('git_r', 29, vol=-1.5, pan=.85, raum=.04, breit=-.8, fx=ampere(34, 4700, 4))
    zerr = kette(lambda x: eq(x, 'hp', 170), saettigung(7), lambda x: eq(eq(x, 'lp', 5200), 'glocke', 1400, 3), echo(60 / 108 * .75, .3, .16))
    L.spur('lead', 0, vol=.8, raum=.2, ton=synth.leit, breit=-.3, fx=zerr)
    L.spur('chor', 50, vol=-5, raum=.4, breit=.4)
    a = SECH("""5:4 1':4 b7:2 5:2 4 5:3 | 3:4 5:4 4:2 3:2 1:4 | 4:4 b7:4 2':2 b7:2 6 b7:3 | 1':8 6:4 4:4 | 5:4 1':4 b7:2 5:2 4 5:3 | 3:4 5:4 1':2 2':2 3':4 | 4':4 2':4 b7:4 2':4 | 2':8 7:8""")
    b = SECH("1':6 b3':2 1':4 b6:4 | 2':6 4':2 2':4 b7:4 | 3':8 1':4 5:4 | 1':12 -:4 | b3':6 1':2 b3':8 | 4':6 2':2 4':8 | 5':8 3':8 | 2':8 5':8")
    A, B = akkorde('I I bVII IV I I bVII V'), akkorde('bVI bVII I I bVI bVII I V')
    riff = 'x.xx..x.x.xx.x..'

    def wand(t, akk, muster, l=.13):
        for g, d in (('git_l', 0), ('git_r', 0)):
            s = L.spuren[g]
            for a_, dd, root, _, bs in akk:
                p0 = tief(L, bs, 35)
                for q in range(int(dd * 4)):
                    c = muster[q % len(muster)]
                    if c != '.':
                        for p in (p0, p0 + 7, p0 + 12):
                            s.n(t + a_ + q * .25, l if c == 'x' else 1.8, p, 112 if c == 'X' or q == 0 else 100)
        L.bass('bass', t, akk, muster.replace('x', '1').replace('X', '1'), 108, laenge=.16 if 'X' not in muster else 1.6)

    def maschine(t, n, chor):
        L.trommel('trommel', t, n, {'K': 'x.xx..x.x.xx....' if not chor else 'x.....x.x.....x.', 'S': '....X.......X...', 'O' if chor else 'H': 'x...x...x...x...' if chor else 'x.x.x.x.x.x.x.x.'}, 106, {'K': 'x.xx..x.x...x...', 'S': '....X...x.xxX.X.', 'F': '..............xx'})
        L.trommel('kick', t, n, {'K': 'x.......x.......'}, 104)
        L.spuren['trommel'].n(t, 1, 49, 110)
        for i in range(n):
            for q, p, v in ((1, 69, 104), (3, 69, 108), (3.5, 76, 84)):
                L.spuren['amboss'].n(t + i * 4 + q, .3, p, v)
            if i % 4 == 3:
                L.spuren['dampf'].n(t + i * 4 + 1, 1, 45, 100)
    for n, mel, akk, chor in (('Schicht', a, A, 0), ('Schicht', a, A, 0), ('Förderturm', b, B, 1), ('Schmiede', None, A, 0), ('Schicht', a, A, 0), ('Förderturm', b, B, 1)):
        t = teil(L, n, 8)
        if mel is None:                                   # nur Hämmer, Trommeln und die Gitarren im Wechsel
            for i in range(8):
                for q, p, v in ((0, 62, 112), (.75, 69, 90), (1.5, 74, 100), (2, 62, 108), (2.5, 81, 84), (3, 69, 108), (3.25, 74, 84), (3.5, 76, 96), (3.75, 81, 80)):
                    L.spuren['amboss'].n(t + i * 4 + q, .3, p, v)
            L.trommel('trommel', t, 8, {'K': 'x...x...x...x...', 'F': '..x...x.x..x..x.', 'S': '................'}, 104, {'S': 'x.x.x.x.xxxxxxxx', 'K': 'x...x...x...x...'})
            L.trommel('kick', t, 8, {'K': 'x...x...x...x...'}, 104)
            for i in range(1, 8, 2):
                wand(t, [akk[i]], riff)
            continue
        maschine(t, 8, chor)
        wand(t, akk, riff if not chor else 'X.......X.......', .13)
        L.singe('lead', t, mel, 0, 108, vib=False)
        if chor:
            L.flaeche('chor', t, akk, 59, 78, 96)
            L.singe('lead', t, L.zweite(mel, akk, -1), 0, 84, vib=False)
    return schliesse(L)


# ---------------------------------------------------------------- Nordrhein-Westfalen: Drachenfels
def nrw3():
    """KELTISCHES ABENTEUER im Zwölfachteltakt, 134 BPM, D-Dur. Geige und Dudelsack tanzen eine Gigue über Taiko-Trommeln, dann reiten die Hörner los"""
    L = neu('nrw3', 134, 62, 1.9, raster=1 / 3)
    L.spur('taiko', 116, vol=2, raum=.3, breit=.3, fx=lambda x: eq(x, 'tief', 80, 3))
    L.spur('rahmen', 48, vol=-5, raum=.25, trommel=True, breit=.3)
    L.spur('laute', 25, 16, vol=-2.5, pan=-.45, raum=.15, breit=-.4)
    L.spur('gitarre', 25, vol=-4, pan=.5, raum=.12, breit=-.5)
    L.spur('bass', 43, 17, vol=0, raum=.2, ausdruck=True, breit=-.3)
    L.spur('geige', 110, 17, vol=.5, pan=-.08, raum=.25, ausdruck=True, breit=-.4)
    L.spur('sack', 109, vol=-2, pan=.2, raum=.25, breit=-.3)
    L.spur('floete', 78, 17, vol=-3, pan=.3, raum=.35, ausdruck=True, breit=-.4)
    L.spur('horn', 60, 17, vol=2.5, pan=-.1, raum=.5, ausdruck=True, breit=.2)
    L.spur('posaune', 57, 17, vol=-2, pan=.2, raum=.4, ausdruck=True)
    L.spur('streich', 48, 17, vol=0, raum=.35, ausdruck=True, breit=.4)
    a = TRIO("""1 3 5 1':2 5 6 5 3 5:3 | b7 6 4 2:2 4 b7 2' 1' b7:3 | 1 3 5 1':2 2' 3' 2' 1' 5:3 | 6 1' 4' 1':2 6 5 7 2' 5:3 | 1 3 5 1':2 5 6 5 3 5:3 | b7 2' 4' 2':2 b7 1' b7 6 4:3 | 6 4 6 1':2 6 4' 3' 2' 1':3 | 7 2' 5 7:2 2' 1':3 1':3""")
    b = TRIO("5':6 3':3 1':3 | 2':9 b7:3 | 1':6 6:3 4':3 | 3':9 1':3 | 3':6 1':3 6:3 | 4':6 6:3 1':3 | 2':6 4':3 2':3 | 2':6 7:3 5:3 | 5':6 3':3 1':3 | 2':9 b7:3 | 1':6 6:3 4':3 | 3':9 1':3 | 6:3 1':3 4':6 | 5':3 4':3 2':6 | 1':12 | 1':6 -:6")
    c = TRIO("1:3 1 3 5 6 5 3 5:3 | 4:3 4 6 1' 6 5 4 6:3 | 1':3 1' 3' 1' 5 6 1' 5:3 | b7:2 6 4:2 6 5:3 2:3 | 1:3 1 3 5 6 5 3 5:3 | 4:3 4 6 1' 6 5 4 6:3 | b7 1' 2' b7:2 4 2 4 b7 2':3 | 7 7 7 2' 2' 2' 5' 4' 2' 7:3")
    A = akkorde('I bVII I IV,V I bVII IV V,I')
    B = akkorde('I bVII IV I VIm IV bVII V I bVII IV I IV V I I')
    C = akkorde('I IV I bVII,V I IV bVII V')

    def trommeln(t, n, laut):
        for i in range(n):
            for q, p, v in ((0, 43, 112), (1, 50, 84), (5 / 3, 50, 88), (2, 43, 106), (3, 50, 96), (10 / 3, 50, 84), (11 / 3, 47, 92)) if laut else ((0, 43, 104), (2, 43, 92), (11 / 3, 50, 78)):
                L.spuren['taiko'].n(t + i * 4 + q, .5, p, v)
        L.trommel('rahmen', t, n, {'S': 'o--o--o--o--' if not laut else 'x--x--x-ox-o', 'A': '...x.....x..'}, 92)
        if laut:
            L.spuren['rahmen'].n(t, 1, 49, 100)

    def bass(t, akk, laut):
        for a_, d, root, _, bs in akk:
            for q in range(int(d // 2)):
                L.spuren['bass'].n(t + a_ + q * 2, 1.7, tief(L, bs, 33), 104 if laut else 92)
            L.spuren['bass'].regler += [(t + a_, 2, 112), (t + a_ + d - .2, 2, 84)]
    for i, (n, mel, akk) in enumerate((('Gigue', a, A), ('Gigue', a, A), ('Ritt', b, B), ('Drache', c, C), ('Gigue', a, A), ('Ritt', ab(b, 32), ab(B, 32)))):
        t, takt_ = teil(L, n, 16 if len(akk) == 16 else 8), 16 if len(akk) == 16 else 8
        trommeln(t, takt_, i > 0)
        bass(t, akk, i > 0)
        if n == 'Gigue':
            L.singe('geige', t, mel, 0, 108)
            L.schlag('laute', t, akk, 'x-ox-ox-ox-o', 62, 81, 96, .2, 3, .005); L.schlag('gitarre', t, akk, 'x..u.-x..u.-', 50, 69, 88, .3, 5, .012)
            if i:
                L.singe('floete', t, mel, 1, 92); L.schlag('streich', t, akk, 'x.ox.ox.ox.o', 55, 72, 92, .2, 3, 0); L.spuren['streich'].regler.append((t, 2, 104))
            if i == 4:
                L.singe('sack', t, mel, 0, 96, vib=False)
        elif n == 'Ritt':
            L.singe('horn', t, mel, -1, 110); L.singe('horn', t, mel, 0, 92); L.singe('posaune', t, L.zweite(mel, akk, -1), -1, 98)
            L.schlag('streich', t, akk, 'x.xx.xx.xx.x', 55, 76, 100, .22, 4, 0); L.spuren['streich'].regler.append((t, 2, 112))
            L.zupfen('geige', t, akk, [0, 1, 2, 3, 2, 1], 69, 88, 84, 1 / 3, .3); L.spuren['geige'].regler.append((t, 2, 84))
            L.schlag('gitarre', t, akk, 'x..x.-x..x.-', 50, 69, 88, .3, 5, .012)
        else:                                            # Dudelsack mit Liegetönen
            L.singe('sack', t, mel, 0, 110, vib=False)
            for p in (38, 45):
                L.spuren['sack'].n(t, 31.8, p, 84)
            L.schlag('streich', t, akk, 'x.....x.....', 50, 67, 100, .5, 4, 0); L.spuren['streich'].regler.append((t, 2, 110))
    return schliesse(L)


# ---------------------------------------------------------------- Baden-Württemberg: Heidelberger Schloss
def bw():
    """BAROCKKONZERT mit Schwung, 132 BPM, G-Dur. Cembalo, Blockflöte und flinke Streicher, strahlende Trompeten, in der Mitte ein Kanon"""
    L = neu('bw', 132, 67, 1.7)
    L.spur('trommel', 40, vol=-2, raum=.2, trommel=True, breit=.2, streu=.004)
    L.spur('schelle', 0, vol=-9, pan=.3, raum=.3, trommel=True)
    L.spur('pauke', 47, vol=-5, raum=.35)
    L.spur('bass', 43, 17, vol=-1, raum=.15, ausdruck=True, breit=-.4)
    L.spur('cello', 42, 17, vol=-1, pan=.3, raum=.25, ausdruck=True, breit=-.2)
    L.spur('cembalo', 6, vol=-1.5, pan=-.35, raum=.2, breit=0, fx=lambda x: eq(x, 'hoch', 6000, -3))
    L.spur('streich', 48, 17, vol=-3, raum=.35, ausdruck=True, breit=.4)
    L.spur('geige', 40, 17, vol=0, pan=-.2, raum=.25, ausdruck=True, breit=-.3)
    L.spur('blockfloete', 74, 17, vol=1, pan=.15, raum=.3, ausdruck=True, breit=-.4)
    L.spur('oboe', 68, 17, vol=-2, pan=.35, raum=.3, ausdruck=True, breit=-.4)
    L.spur('trompete', 56, 17, vol=1, pan=.05, raum=.4, ausdruck=True, breit=-.2, fx=heller(2700, 3))
    a = SECH("""5:2 1' 2' 3':2 1':2 5:2 3' 4' 5':2 3':2 | 4' 3' 2' 1' 7:2 2':2 5:2 7 1' 2':2 5:2 | 3' 2' 1' 7 6:2 1':2 3:2 6 7 1':2 3':2 | 2' 1' 7 6 5:2 7:2 3:2 5 6 7:4 |
                6 7 1' 6 4':2 3' 2' 1':2 6:2 4:2 6:2 | 5 1' 3' 1' 5':2 4' 3' 2' 1' 7 6 5:4 | #4 6 2' 6 1':2 7 6 7 5 7 2' 5':4 | 4' 3' 2' 1' 7 6 5 7 1':2 5:2 1':4""")
    b = SECH("1':8 3':4 6':4 | 4':8 2':8 | 7:4 2':4 5':4 4':4 | 3':8 1':8 | 6:4 1':4 4':4 3':4 | 2':8 6:8 | 7:4 2':4 4':4 2':4 | 1':12 -:4")
    thema = SECH("1 5 5 4 3 2 1 2 3:2 1:2 5:4 | 6:2 4 5 6:2 2:2 5:2 3 4 5:4")
    schluss = SECH("5 7 2' 7 5 7 2' 7 4' 2' 7 5 4:4 | 5 7 2' 4' 5' 4' 2' 7 5':2 4':2 2':2 7:2")
    A, B, C = akkorde('I V VIm IIIm IV I II7,V V7,I'), akkorde('VIm IIm V I IV IIm V7 I'), akkorde('I IIm,I V VIm,V I IIm,I V7 V7')

    def continuo(t, akk, voll):
        for a_, d, root, toene, bs in akk:                # laufende Achtel im Bass
            g = tief(L, bs, 38)
            for q in range(int(d * 2)):
                p = g + (0, 7, 12, 7, 0, toene[1] - toene[0], 7, 12)[q % 8]
                for n in ('bass', 'cello'):
                    L.spuren[n].n(t + a_ + q * .5, .36, p - (12 if n == 'bass' and p > 45 else 0), 100 if q % 2 == 0 else 86)
            for n in ('bass', 'cello'):
                L.spuren[n].regler.append((t + a_, 2, 108))
        L.zupfen('cembalo', t, akk, [0, 2, 1, 3, 2, 4, 3, 1], 62, 86, 96, .25, .24)
        L.schlag('cembalo', t, akk, 'x...x...x...x...', 50, 66, 88, .4, 3, .012)
        if voll:
            L.trommel('trommel', t, 8, {'K': 'x...x...x...x...', 'S': '....x..-....x.--', 'R': 'x.x.x.x.x.x.x.x.'}, 96, {'K': 'x...x...x...x...', 'S': 'x.--x.--xxxxxxxx'})
            for a_, d, *_, bs in akk:
                L.spuren['pauke'].n(t + a_, .7, tief(L, bs, 40), 100)
        L.trommel('schelle', t, 8, {'A': 'x.o.x.o.x.o.x.oo'}, 92)
    for i, (n, mel, akk) in enumerate((('Tanz', a, A), ('Tanz', a, A), ('Trompeten', b, B), ('Tanz', a, A), ('Kanon', None, C), ('Trompeten', b, B))):
        t = teil(L, n, 8)
        if n == 'Kanon':                                  # das Thema wandert durch die Stimmen, dann laufen alle gemeinsam hinauf
            L.trommel('schelle', t, 8, {'A': 'x...x...x...x...'}, 92)
            L.schlag('cembalo', t, akk, 'x.x.x.x.x.x.x.x.', 62, 79, 92, .2, 3, .008)
            L.singe('cello', t, thema, -1, 110); L.singe('geige', t + 8, thema, 0, 106, versatz=-5); L.singe('oboe', t + 8, thema, 0, 92, versatz=-5)
            L.singe('blockfloete', t + 16, thema, 1, 108); L.singe('cello', t + 16, gegenstimme(ab(C, 16, 24), -17, -3, 1.0), 0, 98)
            for s, o in (('geige', 0), ('blockfloete', 1), ('streich', 0), ('oboe', 0)):
                L.singe(s, t + 24, schluss, o, 106)
            L.trommel('trommel', t + 24, 2, {'S': '-.-.-.-.o.o.o.o.' 'x.x.x.x.xxxxxxxx', 'K': 'x...x...x...x...'}, 100)
            for q in range(16):
                L.spuren['pauke'].n(t + 28 + q * .25, .25, 38, 72 + 2 * q)
            continue
        continuo(t, akk, i > 0)
        if n == 'Tanz':
            L.singe('blockfloete' if i != 1 else 'geige', t, mel, 1 if i != 1 else 0, 108)
            L.schlag('streich', t, akk, '..x...x...x...x.' if i == 0 else 'x.xxx.xxx.xxx.xx', 60, 77, 92, .14, 3, 0); L.spuren['streich'].regler.append((t, 2, 104))
            if i:
                L.singe('oboe', t, gegenstimme(akk, 0, 14, 2.0), 0, 92)
            if i == 3:
                L.singe('geige', t, mel, 0, 100)
        else:
            L.singe('trompete', t, mel, -1, 108); L.singe('oboe', t, mel, 0, 96)
            L.zupfen('geige', t, akk, [0, 1, 2, 3, 4, 3, 2, 1], 67, 91, 88, .25, .22); L.spuren['geige'].regler.append((t, 2, 96))
            L.flaeche('streich', t, akk, 60, 79, 88)
    return schliesse(L)


# ---------------------------------------------------------------- Baden-Württemberg: Titisee im Schwarzwald
def bw2():
    """ELEKTRO-SWING im Uhrwerk, gefühlt 120 BPM, B-Dur. Ticktack aus Holzblöcken, gestopfte Trompete, Klarinette, und der Kuckuck ruft dazwischen"""
    L = neu('bw2', 240, 58, .8, swing=.14, raster=.5)
    L.spur('kick', 0, vol=2, raum=0, ton=synth.maschine, streu=0)
    L.spur('takt', 0, vol=-5, raum=.1, ton=synth.maschine, streu=0)
    L.spur('uhr', 0, vol=-3, pan=-.1, raum=.18, trommel=True, breit=.5, streu=0)
    L.spur('bass', 32, vol=1.5, raum=.02, fx=kette(lambda x: eq(eq(x, 'glocke', 900, 4), 'tief', 90, 3), lambda x: druck(x, -18, 4)))
    L.spur('klavier', 3, vol=-3, pan=.4, raum=.1, breit=-.1, fx=lambda x: eq(x, 'hp', 220))
    L.spur('banjo', 105, vol=-8, pan=-.5, raum=.1, breit=-.4)
    L.spur('zupf', 45, vol=-4, pan=-.3, raum=.2)
    L.spur('stopf', 59, 17, vol=2, pan=-.05, raum=.16, ausdruck=True, breit=-.4, fx=heller(1900, 3))
    L.spur('klari', 71, 17, vol=1.5, pan=.2, raum=.18, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-5, pan=-.25, raum=.15, ausdruck=True, breit=-.4)
    L.spur('kuckuck', 79, 17, vol=1, pan=.25, raum=.45, ausdruck=True, breit=-.3)
    L.spur('spieluhr', 10, vol=-5, pan=.3, raum=.3)
    L.spur('glocke', 14, vol=-9, raum=.6)
    m = melodie
    kopf = "5 - 6 5 3:2 5:2 | - 5 6 1' - 6 5:2 | 6 - 1' 6 #1':2 3':2 | - 3' #1' 6 5:2 3:2 | "
    a = m(kopf + "4 - 6 4 2:2 4:2 | - 5 7 2' 4':2 2':2 | 3' - 1' 6 5:2 3:2 | 2 4 5 7 2':2 -:2 | " + kopf + "4 - 6 1' 2':2 4':2 | - 4' 3' 2' 7:2 5:2 | 1' - 5 3 1':2 1'* - | -:8")
    b = m("""4':2 3' 1' 6:4 | 6:3 1' 4':4 | 5:3 1' 3':4 | 3':2 1' 6 5:4 | 4:3 6 2':4 | 2':2 1' 6 4:4 | 7:3 2' 4':4 | 5':2 4' 2' 7:4 |
             6:3 1' 4':4 | 4' 4' 3' 1' 6:4 | 5:3 1' 3':4 | 3' 3' 2' 1' 6:4 | #4:2 6:2 1':2 2':2 | 4':2 2':2 7:2 5:2 | 1':4 5:2 6:2 | 1':2 -:6""")
    ruf = m("3':2 1':2 3':2 1':2")                       # Kuckuck: fallende Terz
    A, B = akkorde('I6 I6 VI7 VI7 IIm7 V7 I6 V7 I6 I6 VI7 VI7 IIm7 V7 I6 I6'), akkorde('IV6 IV6 I6 I6 IIm7 IIm7 V7 V7 IV6 IV6 I6 VIm7 II7 V7 I6 I6')
    C = akkorde('I6 I6 IV6 IV6 IIm7 IIm7 V7 V7')

    def uhr(t, n, v=100):
        for i in range(n * 4):
            L.spuren['uhr'].n(t + i, .1, 76 if i % 2 == 0 else 77, v if i % 2 == 0 else v - 10)
            if i % 4 == 3:
                L.spuren['uhr'].n(t + i + .5, .1, 77, v - 34)

    def swing(t, n, akk, voll):
        uhr(t, n)
        L.trommel('kick', t, n, {'K': 'x...x...'}, 108)
        L.trommel('takt', t, n, {'E': '....x...', 'H': '..x...x.', 'O': '......o.' if voll else '........', 'S': '........' '......-x' if voll else '........'}, 98)
        gehbass(L, 'bass', t, akk, 106)
        L.schlag('klavier', t, akk, '..x...x.' if not voll else '..x..xx.', 62, 78, 96, .16, 4, .003)
    for i, (n, voll) in enumerate((('Uhrwerk', 0), ('Uhrwerk', 1), ('Tanzboden', 1), ('Kuckuck', 0), ('Uhrwerk', 1), ('Tanzboden', 1))):
        t = teil(L, n, 8 if n == 'Kuckuck' else 16)
        if n == 'Kuckuck':                                # alles steht still, nur die Uhr tickt und schlägt, dann wieder los
            uhr(t, 8, 108)
            for q in (0, 8, 16):
                L.spuren['glocke'].n(t + q, 6, 58, 100); L.singe('kuckuck', t + q + 4, ruf, 0, 112)
            L.zupfen('zupf', t, C, [0, 1, 2, 3], 58, 77, 100, 1.0, .3)
            L.zupfen('spieluhr', t, C, [0, 2, 1, 3, 2, 4, 3, 5], 70, 94, 92, .5, .4)
            L.trommel('takt', t + 24, 2, {'S': 'x.x.x.x.' 'xxxxxxxx'}, 96)
            continue
        akk = A if n == 'Uhrwerk' else B
        swing(t, 16, akk, voll)
        if n == 'Uhrwerk':
            L.singe('stopf' if i != 1 else 'klari', t, a, 0, 108)
            if i == 4:
                L.singe('klari', t, L.zweite(a, A, 1), 0, 98)
            if i:
                L.schlag('banjo', t, akk, 'x.x.x.xx', 58, 76, 90, .15, 3, .004)
                L.singe('posaune', t, gegenstimme(akk, -12, 2, 4.0), 0, 92)
            L.singe('kuckuck', t + 60, ruf, 0, 112)
            L.zupfen('zupf', t, akk, [0, 2, 1, 3], 58, 77, 88, 1.0, .25)
        else:
            L.singe('klari', t, b, 0, 108); L.singe('stopf', t, L.zweite(b, B, -1), 0, 100); L.singe('posaune', t, L.zweite(b, B, -1), -1, 96)
            L.singe('spieluhr', t, b, 1, 88, vib=False)
            L.schlag('banjo', t, akk, 'x.xxx.xx', 58, 76, 92, .15, 3, .004)
    return schliesse(L)


# ---------------------------------------------------------------- Baden-Württemberg: Stuttgarter Fernsehturm
def bw3():
    """SYNTHWAVE, 118 BPM, Des-Dur. Nachtfahrt im Klang der Achtziger: pulsierender Bass, große Hallsnare, Synthesizerbläser und Gitarrensolo.
    Das Motiv lang, kurz, kurz, kurz, lang funkt vom Sendeturm"""
    L = neu('bw3', 118, 61, 2.2)
    L.spur('trommel', 24, vol=0, raum=.06, trommel=True, streu=.001, fx=lambda x: eq(druck(x, -18, 4, .005, .08), 'tief', 75, 3))
    L.spur('snare', 16, vol=-3, raum=.75, trommel=True, streu=.001, breit=.3)
    L.spur('toms', 24, vol=-6, raum=.5, trommel=True, breit=.7, streu=.001)
    L.spur('bass', 0, vol=1, raum=0, ton=synth.bass, streu=0, fx=lambda x: eq(x, 'lp', 2600))
    L.spur('flaeche', 0, vol=-3, raum=.4, ton=synth.flaeche, breit=.4, fx=lambda x: eq(eq(x, 'hp', 180), 'lp', 3600))
    L.spur('perlen', 0, vol=-5, pan=.35, raum=.25, ton=synth.zupf, streu=0, fx=echo(60 / 118 * .75, .5, .45))
    L.spur('lead', 81, 17, vol=0, raum=.3, ausdruck=True, breit=0, fx=kette(lambda x: eq(x, 'lp', 5000), echo(60 / 118 * .75, .4, .28)))
    L.spur('blaeser', 62, 17, vol=0, raum=.3, ausdruck=True, breit=.2)
    L.spur('klavier', 5, vol=-4, pan=-.35, raum=.3, breit=.1)
    L.spur('gitarre', 27, vol=1, pan=-.05, raum=.4, breit=-.5, fx=kette(ampere(32, 5400, 5), echo(60 / 118 * .75, .4, .3)))
    L.spur('funk', 80, 8, vol=-4, pan=.2, raum=.4, fx=echo(60 / 118 * .75, .5, .5))
    a = SECH("""5:4 5 5 5 - 1':4 7:4 | 7:4 7 7 7 - 2':4 5:4 | 1':4 1' 1' 1' - 3':4 1':4 | 6:6 1':2 4':4 3':4 | 5:4 5 5 5 - 3':4 1':4 | 2':4 2' 2' 2' - 5':4 2':4 | 4':4 3':4 1':4 6:4 | 7:4 2':4 5:8""")
    halb = "3':12 1':4 | 4':8 1':4 6:4 | 5':12 3':4 | 2':8 7:4 2':4 | 3':8 6':8 | 4':8 6':8 | "
    b = SECH(halb + "5':12 4':4 | 2':8 7:8 | " + halb + "5':8 7':8 | 1'':12 -:4")
    solo = SECH("""6 1' 4' 1' 6 1' 4' 6' 4':4 1':4 | 7 2' 5' 2' 7 2' 5' 7' 5':4 2':4 | 5:3 7:3 3':2 2':4 7:4 | 6:3 1':3 3':2 6':8 | 4' 3' 1' 6 4':4 6' 4' 1' 6 4':4 | 5' 4' 2' 7 5':4 7' 5' 2' 7 5':4 | b7:4 2':4 4':8 | 5':8 2' 4' 2' 7 5:4""")
    A, B, C = akkorde('I V/VII VIm IV I V IV V'), akkorde('VIm IV I V VIm IV V V VIm IV I V VIm IV V I'), akkorde('IV V IIIm VIm IV V bVII V')
    funk = SECH("5':4 5' 5' 5' - 5':4 -:4")

    def nacht(t, akk, voll):
        n = len(akk)
        L.trommel('trommel', t, n, {'K': 'x.......x.x.....' if not voll else 'x.....x.x.x.....', 'H': 'x.x.x.x.x.x.x.x.' if not voll else 'x-x-x-x-x-x-x-x-', 'O': '................' if not voll else '..o...o...o...o.'}, 104)
        L.trommel('snare', t, n, {'S': '....X.......X...'}, 108)
        L.trommel('toms', t + (n - 1) * 4, 1, {'T': '........xx......', 'M': '..........xx....', 'L': '............xx..', 'F': '..............xx'}, 110)
        L.spuren['trommel'].n(t, 1, 49, 104)
        L.bass('bass', t, akk, '1.1.1.1.1.1.8.1.' if not voll else '1.118.111.118.11', 106, laenge=.2)
        L.flaeche('flaeche', t, akk, 56, 75, 92)
    for i, n in enumerate(('Fahrt', 'Fahrt', 'Skyline', 'Fahrt', 'Solo', 'Finale')):
        akk = {'Fahrt': A, 'Skyline': B, 'Solo': C, 'Finale': ab(B, 32)}[n]
        t = teil(L, n, len(akk))
        nacht(t, akk, n != 'Fahrt')
        if n == 'Fahrt':
            L.singe('lead' if i != 1 else 'blaeser', t, a, 0, 106)
            L.zupfen('perlen', t, akk, [0, 1, 2, 3, 2, 1, 3, 2], 61, 85, 92, .25, .18)
            if i:
                L.singe('klavier', t, gegenstimme(akk, 0, 16, 1.0), 0, 96, vib=False)
            if i == 3:
                L.singe('blaeser', t, L.zweite(a, A, -1), 0, 96)
        elif n == 'Solo':
            L.singe('gitarre', t, solo, 0, 110, vib=False, legato=1.0)
            for q in (0, 8, 16, 24):
                L.singe('funk', t + q, funk, 0, 100, vib=False)
        else:
            mel = b if n == 'Skyline' else ab(b, 32)
            L.singe('blaeser', t, mel, 0, 110); L.singe('lead', t, mel, 0, 92); L.singe('blaeser', t, L.zweite(mel, akk, -1), 0, 92)
            L.zupfen('perlen', t, akk, [0, 2, 1, 3, 2, 4, 3, 5], 61, 92, 96, .25, .18)
            if n == 'Finale':
                L.singe('gitarre', t, mel, 0, 100, vib=False, legato=1.0)
    return schliesse(L)


# ---------------------------------------------------------------- Hessen: Frankfurter Skyline
def he():
    """DISCO, 124 BPM, F-Dur. Rauschende Streicher, springender Oktavbass, Hi-Hat auf den Nachschlägen, E-Piano und Bläser"""
    L = neu('he', 124, 65, 1.2)
    L.spur('trommel', 0, vol=1.5, raum=.06, trommel=True, streu=.002, fx=lambda x: eq(eq(druck(x, -18, 4, .005, .08), 'tief', 75, 3), 'hoch', 7000, 2))
    L.spur('congas', 0, vol=-7, pan=-.35, raum=.15, trommel=True, breit=.3)
    L.spur('klatsch', 0, vol=-7, raum=.3, trommel=True, breit=.4)
    L.spur('bass', 33, vol=1.5, raum=.01, fx=kette(lambda x: eq(eq(x, 'tief', 85, 3), 'glocke', 1100, 4), lambda x: druck(x, -18, 4)))
    L.spur('gitarre', 28, 8, vol=-6, pan=.55, raum=.08, breit=-.5, streu=.003, fx=lambda x: eq(eq(x, 'hp', 300), 'glocke', 1600, 5))
    L.spur('epiano', 4, vol=-2, pan=-.3, raum=.15, breit=.2)
    L.spur('streich', 48, 21, vol=.5, raum=.4, ausdruck=True, breit=.3)
    L.spur('streich2', 48, 17, vol=-3, raum=.35, ausdruck=True, breit=.4)
    L.spur('blech', 61, 17, vol=1.5, raum=.2, ausdruck=True, breit=.2, fx=lambda x: eq(x, 'hoch', 5000, 3))
    L.spur('vibra', 11, vol=1, pan=.15, raum=.3, breit=-.1)
    a = SECH("""6:3 1':3 4':4 3':2 1':4 | 2':3 1' 7:2 5:2 7:4 2':4 | 3':3 3' 2' 1':3 5:4 -:4 | 3:2 5:2 6:2 1':4 3':2 5':4 | 4':3 4' 3' 1':3 6:4 4:4 | 5:2 7:2 2':2 4':4 3':2 2':4 | 5':6 3':2 1':8 | #1':4 3':4 6':2 5':2 3':2 #1':2""")
    b = SECH("""6' - - 6' - - 5':2 4':4 1':4 | 5' - - 5' - - 4':2 2':4 7:4 | 5' - - 5' - - 3':2 7:4 5:4 | 3' - - 3' - - 2':2 1':8 | 6' - - 6' - - 5':2 4':4 6':4 | 7' - - 7' - - 6':2 5':8 | 1'':6 5':2 3':4 5':4 | 1'':4 -:12""")
    c = SECH("""2' 4' 6' 4' 1':2 6 1' 4':4 -:4 | 7 2' 4' 2' 6:2 5 7 2':4 -:4 | 5 7 3' 7 5:2 3 5 1':4 -:4 | 6 1' 3' 1' 6:2 5 3 5:4 -:4 | 2' 4' 6' 4' 1'':2 6' 4' 6':4 4':4 | 7 2' 4' 6' 5':2 4' 2' 7:4 5:4 | 3' 5' 3' 1' 5' 3' 1' 5 3':4 1':4 | 6:4 #1':4 3':4 5':4""")
    A, B, C = akkorde('IIm9 V9 Imaj7 VIm7 IIm9 V9 Imaj7 VI7'), akkorde('IVmaj7 V IIIm7 VIm7 IVmaj7 V Iadd9 I6'), akkorde('IIm9 V9 Imaj7 VIm7 IIm9 V9 Imaj7 VI7')

    def disco(t, akk, voll):
        L.trommel('trommel', t, 8, {'K': 'x...x...x...x...', 'S': '....x.......x...' if not voll else '....X.......X..-', 'O': '..x...x...x...x.', 'H': 'x-.-x-.-x-.-x-.-'}, 102, {'K': 'x...x...x...x...', 'S': '....X.......XxXx', 'O': '..x...x...x.....', 'T': '..........xx....'})
        L.spuren['trommel'].n(t, 1, 49, 100)
        L.trommel('congas', t, 8, {'J': '..x..x....x..x..', 'N': 'x.....x.x.....xx', 'A': 'o-x-o-x-o-x-o-x-' if voll else '................'}, 92)
        L.bass('bass', t, akk, '1.8.1.8.1.8.158a', 106, laenge=.2)
        L.schlag('gitarre', t, akk, 'x-u-..x-x-u-.xu-', 62, 79, 94, .07, 4, .004)
    for i, (n, akk) in enumerate((('Skyline', A), ('Skyline', A), ('Refrain', B), ('Skyline', A), ('Nachtlicht', C), ('Refrain', B))):
        t = teil(L, n, 8)
        if n == 'Nachtlicht':                             # Congas, Bass und E-Piano allein, das Vibrafon spielt
            L.trommel('trommel', t, 8, {'K': 'x...x...x...x...', 'P': '..x...x...x...x.'}, 98, {'K': 'x...x...x...x...', 'S': 'x.x.x.x.xxxxxxxx'})
            L.trommel('congas', t, 8, {'J': 'x.x..x.x..x..x.x', 'N': '.x..x...xx..x...', 'W': 'x...x.x...x.x...'}, 104)
            L.trommel('klatsch', t, 8, {'E': '....x.......x...'}, 96)
            L.bass('bass', t, akk, '1..1..8..1..5.8a', 108, laenge=.24)
            L.schlag('epiano', t, akk, 'x..x......x..x..', 58, 77, 92, .35, 5, .006)
            L.singe('vibra', t, c, 0, 112, vib=False)
            L.flaeche('streich2', t + 16, ab(akk, 16), 65, 86, 84)
            continue
        disco(t, akk, i > 0)
        if n == 'Skyline':
            L.singe('streich', t, a, 0, 108); L.schlag('epiano', t, akk, 'x..x..x...x..x..', 56, 74, 90, .3, 5, .005)
            if i:
                L.singe('streich2', t, gegenstimme(akk, -7, 7), 0, 92); L.trommel('klatsch', t, 8, {'E': '....x.......x...'}, 92)
                L.schlag('blech', t, akk, '................' '..........x..x..', 62, 80, 104, .15, 4, 0); L.spuren['blech'].regler.append((t, 2, 114))
            if i == 3:
                L.singe('vibra', t, a, 0, 96, vib=False)
        else:
            L.singe('blech', t, b, -1, 110); L.singe('streich', t, b, 0, 100); L.trommel('klatsch', t, 8, {'E': '....x.......x...'}, 100)
            L.flaeche('epiano', t, akk, 56, 75, 92)
            for k in range(4):                            # Streicherläufe nach oben in jeden zweiten Takt
                for q, s in enumerate((0, 2, 4, 5, 7, 9, 11, 12)):
                    L.spuren['streich2'].n(t + 6 + k * 8 + q * .25, .24, 65 + s, 88 + 2 * q)
            L.spuren['streich2'].regler.append((t, 2, 112))
    return schliesse(L)


# ---------------------------------------------------------------- Hessen: Saalburg
def he2():
    """RÖMISCHES FILMEPOS im Fünfvierteltakt, 172 BPM, D-Dur. Hörner und Tuben der Legion, Trommeln, Schilde und treibende Streicher"""
    L = neu('he2', 172, 62, 2.6, takt=5, raster=.5)
    L.spur('taiko', 116, vol=2, raum=.35, breit=.4, fx=lambda x: eq(x, 'tief', 75, 3))
    L.spur('marsch', 48, vol=-1, raum=.35, trommel=True, breit=.3)
    L.spur('schilde', 0, vol=-5, pan=.2, raum=.45, ton=synth.amboss)
    L.spur('bass', 43, 17, vol=0, raum=.25, ausdruck=True, breit=-.2)
    L.spur('celli', 42, 17, vol=0, pan=.25, raum=.25, ausdruck=True, breit=0)
    L.spur('streich', 48, 17, vol=-1, raum=.35, ausdruck=True, breit=.4)
    L.spur('horn', 60, 17, vol=2, pan=-.15, raum=.5, ausdruck=True, breit=.2)
    L.spur('trompete', 56, 17, vol=0, pan=.15, raum=.45, ausdruck=True, breit=-.1, fx=heller(2500, 3))
    L.spur('posaune', 57, 17, vol=-2, pan=.2, raum=.4, ausdruck=True)
    L.spur('tuba', 58, 17, vol=-3, raum=.3, ausdruck=True)
    L.spur('leier', 46, vol=-3, pan=-.35, raum=.35)
    L.spur('rohr', 68, 17, vol=2, pan=.3, raum=.4, ausdruck=True, breit=-.4)
    F = lambda t: melodie(t, DUR, 10, .5)
    kopf = "1:2 1 1 5:2 6:2 5:2 | 4:2 4 4 b7:2 6:2 4:2 | 1':2 1' 1' 5:2 6:2 3:2 | 6:6 4:4 | 1:2 1 1 5:2 6:2 5:2 | b7:2 b7 b7 2':2 1':2 b7:2 | "
    a, a2 = F(kopf + "1':2 6:2 4:2 6:2 1':2 | 2':6 5:4"), F(kopf + "4':3 2' b7:2 2':2 4':2 | 1':6 5:4")
    b = F("""3':6 1':4 | 4':6 1':4 | 5':6 3':4 | 2':10 | 3':6 6':4 | 4':6 6':4 | 4':4 2':2 b7:4 | 2':6 7:4 | 3':6 1':4 | 4':6 1':4 | 5':6 3':4 | 2':10 | 6':6 4':4 | 4':6 2':4 | 3':6 5':4 | 1':10""")
    ruf = F("5 5 5:4 1:4 | -:10 | b7 b7 b7:4 4:4 | -:10 | 1' 1' 1':4 6:4 | -:10 | 2' 2' 2':2 2' 2' 2':4 | 5':6 5:4")
    A, A2 = akkorde('I bVII I IV I bVII IV V', 5), akkorde('I bVII I IV I bVII bVII I', 5)
    B, C = akkorde('VIm IV I V VIm IV bVII V VIm IV I V IV bVII I I', 5), akkorde('I I bVII bVII IV IV V V', 5)

    def legion(t, n, voll):
        for i in range(n):
            for q, p, v in ((0, 41, 114), (1, 50, 84), (1.5, 50, 92), (3, 41, 108), (4, 47, 98)) + (((2, 50, 86), (3.5, 50, 84), (4.5, 47, 96)) if voll else ()):
                L.spuren['taiko'].n(t + i * 5 + q, .6, p, v)
            for q, p in ((3, 62), (4, 62)):               # Schwert auf Schild
                L.spuren['schilde'].n(t + i * 5 + q, .3, p, 96 if voll else 76)
        L.trommel('marsch', t, n, {'S': 'x--x--x-x-' 'x--x--x-xx' if voll else 'o-----o-o-', 'K': 'x.....x...'}, 100)
        L.spuren['marsch'].n(t, 2, 49, 108)

    def treiben(t, akk, voll):
        for a_, d, _, _, bs in akk:
            g = tief(L, bs, 38)
            for q in (0, 1, 1.5, 2, 3, 3.5, 4, 4.5) if voll else (0, 1.5, 3, 4):
                L.spuren['celli'].n(t + a_ + q, .38, g, 104 if q in (0, 3) else 90)
            for q, l in ((0, 2.7), (3, 1.8)):
                L.spuren['bass'].n(t + a_ + q, l, g - 12 if g - 12 >= 28 else g, 104)
            for n in ('celli', 'bass'):
                L.spuren[n].regler.append((t + a_, 2, 112))
        L.schlag('streich', t, akk, 'x.oxo.x.xo' if voll else 'x..x..x.x.', 57, 74, 98, .2, 3, 0); L.spuren['streich'].regler.append((t, 2, 108))
    for i, (n, mel, akk) in enumerate((('Legion', a, A), ('Legion', a2, A2), ('Triumph', b, B), ('Lager', ruf, C), ('Legion', a2, A2), ('Triumph', b, B))):
        t, takte_ = teil(L, n, len(akk)), len(akk)
        if n == 'Lager':                                  # Lagerfeuer: Leier und Rohrflöte, ferne Hornrufe, dann rücken die Trommeln an
            L.zupfen('leier', t, akk, [0, 2, 3, 1, 4], 57, 81, 100, .5, .5)
            L.singe('horn', t, ruf, 0, 104)
            L.singe('rohr', t, F("-:10 | 1' 2' 3':2 2' 1' 5:4 | -:10 | 2' 4' 2':2 1' b7 4:4 | -:10 | 4' 3' 1':2 6 1' 4':4 | -:10 | -:10"), 0, 108)
            L.trommel('marsch', t + 30, 2, {'S': 'o-o-o-x-x-' 'xxxxxxxxxx'}, 100)
            for q in range(10):
                L.spuren['taiko'].n(t + 30 + q, .6, 41, 80 + 3 * q)
            continue
        legion(t, takte_, i > 0); treiben(t, akk, i > 0)
        if n == 'Legion':
            L.singe('horn', t, mel, 0, 110); L.singe('posaune', t, mel, -1, 98)
            if i:
                L.singe('trompete', t, L.zweite(mel, akk, 1), 0, 98)
            L.flaeche('tuba', t, akk, 34, 45, 92, stimmen=1)
        else:
            L.singe('trompete', t, mel, -1, 108); L.singe('horn', t, mel, -1, 106); L.singe('posaune', t, L.zweite(mel, akk, -1), -1, 100)
            L.singe('streich', t, mel, 0, 92); L.flaeche('tuba', t, akk, 34, 45, 100, stimmen=1)
            L.zupfen('leier', t, akk, [0, 1, 2, 3, 4], 62, 86, 88, .5, .4)
    return schliesse(L)


# ---------------------------------------------------------------- Hessen: Wilhelmshöhe
def he3():
    """KLAVIER UND WASSERSPIELE, 138 BPM, Fis-Dur. Perlendes Klavier, Marimba im Muster drei, drei, zwei, Harfe und weite Streicher"""
    L = neu('he3', 138, 66, 1.8)
    L.spur('trommel', 0, vol=1, raum=.12, trommel=True, streu=.003, fx=lambda x: druck(x, -18, 3))
    L.spur('perk', 0, vol=-9, pan=.2, raum=.2, trommel=True, breit=.4)
    L.spur('toms', 116, vol=-4, raum=.3, breit=.3)
    L.spur('bass', 35, vol=0, raum=.04, fx=lambda x: druck(x, -18, 3))
    L.spur('klavier', 0, vol=.8, raum=.22, breit=.1, fx=lambda x: eq(x, 'hoch', 4500, 2))
    L.spur('tropfen', 0, vol=-5, pan=-.2, raum=.35, breit=.1)
    L.spur('marimba', 12, vol=-1, pan=.35, raum=.2, breit=-.1)
    L.spur('harfe', 46, vol=-4, pan=-.4, raum=.35)
    L.spur('streich', 48, 17, vol=0, raum=.45, ausdruck=True, breit=.4)
    L.spur('celli', 42, 17, vol=-3, pan=.2, raum=.35, ausdruck=True, breit=0)
    m = melodie
    kopf = "5':3 3':3 1':2 | 2':3 7:3 5:2 | 1':3 3':3 6':2 | 5':3 4':3 1':2 | "
    a = m(kopf + "5':3 3':3 1':2 | 2':3 5':3 7':2 | 6':3 5':3 4':2 | 5':2 4':2 2':2 7:2 | " + kopf + "3':3 1':3 6:2 | 4':3 3' 1':4 | 2':2 4':2 5':2 7':2 | 1'':6 -:2")
    b = m("""6:4 1':4 | 2':6 5:2 | 7:4 2':4 | 1':6 3':2 | 4':4 3':2 1':2 | 2':4 5':4 | 3':8 | 5':6 -:2 | 6:4 1':4 | 2':6 5:2 | 7:4 2':4 | 1':6 3':2 | 4':4 6':4 | 7':4 5':4 | 1'':8 | -:8""")
    A = akkorde('Iadd9 V/VII VIm7 IVadd9 Iadd9 V/VII IV V Iadd9 V/VII VIm7 IVadd9 VIm7 IV V I')
    B, C = akkorde('IV V IIIm VIm IV V I I IV V IIIm VIm IV V I I'), akkorde('bVI bVI bVII bVII I I V V')

    def grund(t, akk, voll):
        n = len(akk)
        L.trommel('trommel', t, n, {'K': 'x..x..x.x..x..x.' if voll else 'x.....x.x.......', 'X' if not voll else 'S': '....x.......x..-', 'R' if voll else 'P': '..x...x...x...x.'}, 96, {'K': 'x..x..x.x..x..x.', 'S': '....x...x.xxx.xx'})
        L.trommel('perk', t, n, {'G': 'x-o-x-o-x-o-x-o-', 'A': '................' if not voll else '....x.......x...'}, 92)
        L.spuren['trommel'].n(t, 2, 49, 88)
        L.bass('bass', t, akk, '1.....1.....5...' if not voll else '1.....1.1.....5.', 104, laenge=.7)
        L.schlag('marimba', t, akk, 'x..x..x.x..x..x.', 54, 73, 98, .2, 3, 0)

    def kaskade(t, akk, spuren, unten=60, oben=97, v=90):
        """Wasser fällt: Akkordtöne laufen in Sechzehnteln von oben nach unten"""
        for a_, d, _, toene, _ in akk:
            lage = L.lage(toene, unten, oben)[::-1]
            for q in range(int(d * 4)):
                L.spuren[spuren[q % len(spuren)]].n(t + a_ + q * .25, .5, lage[q % len(lage)], v - q + L.r.randint(-4, 4))
    for i, (n, akk) in enumerate((('Quelle', A), ('Kaskade', B), ('Wasserfall', C), ('Quelle', A), ('Kaskade', B))):
        t = teil(L, n, len(akk))
        if n == 'Wasserfall':
            kaskade(t, C, ('klavier', 'harfe'), 54, 102, 104)
            L.flaeche('streich', t, C, 58, 78, 100); L.flaeche('celli', t, C, 42, 54, 100, stimmen=1)
            for q in range(32):
                L.spuren['toms'].n(t + 16 + q * .5, .4, 43 if q % 3 == 0 else 50, 66 + q)
            L.trommel('trommel', t + 28, 1, {'S': 'o-o-x-x-xxxxxxxx'}, 96)
            continue
        grund(t, akk, i > 0)
        if n == 'Quelle':
            L.singe('klavier', t, a, 0, 114, vib=False); L.singe('klavier', t, a, -1, 90, vib=False)
            L.zupfen('tropfen', t, akk, [3, 1, 2, 0, 4, 2, 3, 1], 66, 90, 78, .25, .3)
            if i:
                L.singe('streich', t, gegenstimme(akk, -5, 12, 4.0), 0, 98); L.singe('harfe', t, a, 0, 98, vib=False)
        else:
            L.singe('streich', t, b, 0, 108); L.singe('celli', t, b, -1, 96); L.singe('klavier', t, b, 0, 104, vib=False)
            kaskade(t, akk, ('tropfen', 'harfe'), 66, 97, 96)
    return schliesse(L)


# ---------------------------------------------------------------- Sachsen: Dresden, Frauenkirche und Elbufer
def sn():
    """DIXIELAND, 208 BPM, B-Dur, geswingt. Kapelle auf dem Raddampfer: Trompete, Klarinette, Posaune, Banjo, Sousafon und Waschbrett"""
    L = neu('sn', 208, 58, .9, swing=.13, raster=.5)
    L.spur('trommel', 32, vol=-2, raum=.14, trommel=True, streu=.005)
    L.spur('brett', 0, vol=-8, pan=.3, raum=.1, trommel=True, streu=.006)
    L.spur('sousa', 58, 17, vol=1.5, raum=.08, ausdruck=True, breit=-.5, fx=lambda x: eq(eq(x, 'tief', 85, 3), 'glocke', 500, 3))
    L.spur('banjo', 105, vol=-1.5, pan=-.45, raum=.1, breit=-.4, streu=.006)
    L.spur('klavier', 3, vol=-7, pan=.45, raum=.1, breit=-.1)
    L.spur('trompete', 56, 17, vol=1, pan=0, raum=.16, ausdruck=True, breit=-.4, streu=.01, fx=heller(2400, 2))
    L.spur('klari', 71, 17, vol=-1, pan=.35, raum=.16, ausdruck=True, breit=-.4, streu=.01)
    L.spur('posaune', 57, 17, vol=-1, pan=-.3, raum=.16, ausdruck=True, breit=-.4, streu=.012)
    m = melodie
    kopf = "5:3 3 5:2 1':2 | #1':3 6 3':4 | 2':2 1' 2' 1':2 6:2 | #4:3 6 2':4 | 4':2 3' 4' 2':2 7:2 | 5:3 7 4':4 | "
    a, a2 = m(kopf + "3':2 1':2 5:2 3:2 | 2:2 4:2 7:2 2':2"), m(kopf + "3':2 1':2 2':2 7:2 | 1'^:4 -:4")
    b = m("3':6 2':2 | 7:2 #5:2 3:4 | #1':6 3':2 | 5':2 3':2 #1':4 | 2':6 1':2 | 6:2 #4:2 2:4 | 7:2 2':2 4':2 2':2 | 5':4 -:4")
    k = m("3' 5' 3' 1' 5 1' 3' 5' | 6' 5' 3' #1' 6:2 -:2 | #4' 6' #4' 2' 6 2' #4' 6' | 1'' 6' #4' 2' 1':2 -:2 | 2' 4' 7' 4' 2' 7 2' 4' | 5' 4' 2' 7 5:2 -:2 | 1' 3' 5' 3' 6' 5' 3' 1' | 2' 7 5 4 5:2 -:2")
    p = m("~1':3 6 5:4 | ~#1':3 6 5:2 3:2 | ~2':2 6:2 #4:2 6:2 | ~1':3 6 #4:4 | 7:2 2':2 4':2 2':2 | ~7:3 5 2:4 | 3:2 5:2 6:2 1':2 | 7:2 5:2 -:4")
    A, A2, B = akkorde('I6 VI7 II7 II7 V7 V7 I6 V7'), akkorde('I6 VI7 II7 II7 V7 V7 I6,V7 I6'), akkorde('III7 III7 VI7 VI7 II7 II7 V7 V7')

    def kapelle(t, akk, voll, stop=False):
        if stop:                                          # Band schlägt nur die Eins, der Solist füllt die Lücke
            for a_, d, root, _, bs in akk:
                L.spuren['sousa'].n(t + a_, .5, tief(L, bs, 29), 112); L.spuren['sousa'].regler.append((t + a_, 2, 116))
                for x in (36, 38):
                    L.spuren['trommel'].n(t + a_, .2, x, 96)
            L.schlag('banjo', t, akk, 'x.......', 57, 74, 104, .2, 4, .004)
            L.trommel('brett', t, len(akk), {'X': '..o...o.'}, 90)
            return
        L.trommel('trommel', t, 8, {'K': 'x...x...', 'S': '..o...o.' if not voll else '..x..-x-', 'R': 'x.xxx.xx' if voll else '........', 'P': '..x...x.'}, 96, {'K': 'x...x...', 'S': 'xxx.xx.x', 'C': '......x.'})
        L.trommel('brett', t, 8, {'H': 'x-xox-xo', 'W': '......o.' '........'}, 90)
        humta(L, t, akk, 'sousa', (('klavier', 62, 78, 92),), '..x...x.', 29, 108)
        L.schlag('banjo', t, akk, 'x.x-x.x-' if not voll else 'x-xxx-xx', 57, 74, 98, .16, 4, .004)
    for i, (n, mel, akk) in enumerate((('A', a, A), ('A', a2, A2), ('B', b, B), ('A', a2, A2), ('Klarinette', k, A), ('Posaune', p, A), ('A', a, A), ('A', a2, A2), ('B', b, B), ('A', a2, A2))):
        t = teil(L, n, 8)
        if n in ('Klarinette', 'Posaune'):
            kapelle(t, akk, 0, stop=n == 'Klarinette')
            L.singe('klari' if n == 'Klarinette' else 'posaune', t, mel, 0 if n == 'Klarinette' else -1, 114)
            continue
        kapelle(t, akk, i > 5)
        L.singe('trompete', t, mel, 0, 108)
        if i:                                             # alle umspielen gleichzeitig die Melodie
            L.zupfen('klari', t, akk, [0, 1, 2, 3, 4, 3, 2, 1, 2, 4, 3, 1] if i % 2 else [4, 3, 2, 1, 0, 1, 2, 3], 65, 86, 96, .5, .4)
            L.spuren['klari'].regler.append((t, 2, 104))
            g = gegenstimme(akk, -12, 0)
            for x in g[::2]:
                x[3]['vor'] = True
            L.singe('posaune', t, g, 0, 102)
    return schliesse(L)


# ---------------------------------------------------------------- Sachsen: Bastei
def sn2():
    """WILDWEST, 150 BPM, A-Dur. Galopp durch die Felsen: Westerngitarre, Pfeifen, Mundharmonika, Banjo, Fiedel und zwei Trompeten"""
    L = neu('sn2', 150, 57, 1.7)
    L.spur('trommel', 0, vol=-1, raum=.2, trommel=True, streu=.004)
    L.spur('hufe', 0, vol=-6, pan=-.2, raum=.25, trommel=True, breit=.3)
    L.spur('peitsche', 0, vol=-10, pan=.3, raum=.6, ton=synth.maschine)
    L.spur('pauke', 47, vol=-5, raum=.35)
    L.spur('bass', 34, vol=0, raum=.03, fx=lambda x: druck(x, -18, 4))
    L.spur('gitarre', 25, vol=-1, pan=-.5, raum=.12, breit=-.5, streu=.004, fx=lambda x: eq(eq(x, 'hp', 130), 'hoch', 5000, 2))
    L.spur('zwoelf', 25, 8, vol=-4, pan=.5, raum=.15, breit=-.5, streu=.005)
    L.spur('twang', 27, vol=1.5, pan=-.05, raum=.5, breit=-.5, fx=kette(ampere(10, 5200, 3), echo(.16, .3, .35)))
    L.spur('pfiff', 78, 17, vol=0, pan=.1, raum=.5, ausdruck=True, breit=-.4)
    L.spur('mund', 22, 17, vol=0, pan=.15, raum=.35, ausdruck=True, breit=-.4)
    L.spur('banjo', 105, vol=-2, pan=.35, raum=.12, breit=-.4)
    L.spur('fiedel', 110, 17, vol=1, pan=-.1, raum=.2, ausdruck=True, breit=-.4)
    L.spur('trompete', 56, 17, vol=0, pan=-.15, raum=.35, ausdruck=True, breit=-.3)
    L.spur('trompete2', 56, 17, vol=-2, pan=.25, raum=.35, ausdruck=True, breit=-.3)
    L.spur('streich', 48, 17, vol=-2, raum=.4, ausdruck=True, breit=.4)
    L.spur('glocke', 14, vol=-10, raum=.6)
    m = melodie
    a = m("""5:2 1':2 2':2 3':2 | 5':3 3' 1':4 | 4':3 2' b7:4 | b7 1' 2' 4' 2':4 | 6:2 1':2 4':2 3':2 | 1':3 6 4:4 | 5:2 1':2 3':2 1':2 | 2':6 -:2 |
             5:2 1':2 2':2 3':2 | 5':3 3' 1':4 | 4':3 2' b7:4 | b7 1' 2' 4' 2':4 | 6:2 1':2 4':2 6':2 | 5':3 3' 1':4 | 2':2 4' 2' 7:2 5:2 | 1':6 -:2""")
    b = m("""6:2 6* 6* 1':2 3':2 | 4':6 3':2 | 5':4 3':2 1':2 | 2':8 | 6:2 6* 6* 1':2 3':2 | 6':6 4':2 | #4':4 2':2 6:2 | 2':4 5':4 |
             6':4 4':2 1':2 | 5':4 2':2 7:2 | 5':2 3':2 7:4 | 3':6 1':2 | 4':4 3':2 1':2 | 2':3 3' 4':2 2':2 | 1':8 | -:8""")
    c = SECH("""1' 2' 3' 5' 3' 2' 1' 5 6 1' 5 6 1':4 | 4' 3' 4' 6' 4' 3' 1' 6 4 6 1' 6 4':4 | 3' 5' 3' 1' 5 1' 3' 5' 6' 5' 3' 1' 5':4 | 2' 4' 2' 7 5 7 2' 4' 5' 4' 2' 7 2':4 |
                1' 2' 3' 5' 3' 2' 1' 5 6 1' 5 6 1':4 | 4' 3' 4' 6' 4' 3' 1' 6 4 6 1' 6 4':4 | 7 2' 4' 2' 7 5 7 2' 4' 5' 4' 2' 7:4 | 1' 3' 5' 3' 1' 5 3 5 1':4 1':4""")
    A = akkorde('I I bVII bVII IV IV I V I I bVII bVII IV I V I')
    B, C = akkorde('VIm IV I V VIm IV II7 V IV V IIIm VIm IV V I I'), akkorde('I IV I V I IV V7 I')

    def ritt(t, akk, voll):
        n = len(akk)
        L.trommel('hufe', t, n, {'W': '................', 'X': 'x.xxx.xxx.xxx.xx', 'A': '....x.......x...'}, 96)
        L.trommel('trommel', t, n, {'K': 'x.......x.......' if not voll else 'x...x...x...x...', 'S': 'o.ooo.ooo.ooo.oo' if not voll else 'o.xxo.xxo.xxo.xx'}, 90, {'K': 'x...x...x...x...', 'S': 'x.xxx.xxxxxxxxxx'})
        L.bass('bass', t, akk, '1.......5.......' if not voll else '1...1...5...5.a.', 106, laenge=.6)
        L.schlag('gitarre', t, akk, 'x.oux.oux.oux.ou', 45, 66, 96, .16, 5, .007)
        for a_, d, *_, bs in akk[::2]:
            L.spuren['pauke'].n(t + a_, .8, tief(L, bs, 38), 104)
    for i, (n, akk) in enumerate((('Aufbruch', A), ('Galopp', A), ('Aussicht', B), ('Lagerfest', C), ('Galopp', A))):
        t = teil(L, n, len(akk))
        if n == 'Lagerfest':                              # Fiedel und Banjo spielen zum Tanz auf
            L.trommel('trommel', t, 8, {'K': 'x...x...x...x...', 'S': '..x...x...x...x.', 'E': '....x.......x...'}, 100, {'K': 'x...x...x...x...', 'S': 'x.xxx.xxxxxxxxxx'})
            L.bass('bass', t, akk, '1...5...1...5...', 108, laenge=.3)
            L.singe('fiedel', t, c, 0, 110, vib=False)
            L.zupfen('banjo', t, akk, [0, 2, 3, 1, 2, 3, 0, 3], 57, 76, 100, .25, .2)
            L.schlag('gitarre', t, akk, '..x...x...x...x.', 50, 69, 96, .14, 5, .006)
            continue
        ritt(t, akk, i > 0)
        if n == 'Aussicht':
            L.singe('trompete', t, b, 0, 108); L.singe('trompete2', t, L.zweite(b, B, -1), 0, 102)
            L.flaeche('streich', t, B, 57, 76, 100); L.singe('twang', t, b, -1, 96, vib=False)
            L.schlag('zwoelf', t, B, 'x.oxx.oxx.oxx.ox', 57, 76, 90, .2, 5, .008)
            for q in (0, 32):
                L.spuren['glocke'].n(t + q, 6, 69, 100)
            continue
        L.singe('pfiff' if i == 0 else 'twang', t, ab(a, 0, 32), 1 if i == 0 else 0, 108, vib=i == 0)
        L.singe('twang', t + 32, ab(a, 32), 0, 110, vib=False)
        if i:
            L.singe('mund', t, L.zweite(a, A, 1), 0, 96); L.zupfen('banjo', t, akk, [0, 2, 3, 1, 2, 3, 0, 3], 57, 76, 92, .25, .2)
            L.flaeche('streich', t, akk, 57, 76, 80)
        if i == 4:
            L.singe('trompete', t + 32, ab(a, 32), 0, 102)
        for q in range(0, 64, 16):
            L.spuren['peitsche'].n(t + q + 14, .3, 39, 104)
    return schliesse(L)


# ---------------------------------------------------------------- Sachsen: Völkerschlachtdenkmal in Leipzig
def sn3():
    """ORGEL-BREAKBEAT, 144 BPM, C-Dur. Große Kirchenorgel, Chor, gehackte Streicher und Posaunen über einem Breakbeat, in der Mitte ein Choral mit Glocken"""
    L = neu('sn3', 144, 60, 2.6)
    L.spur('trommel', 16, vol=4.5, raum=.12, trommel=True, streu=.002, fx=lambda x: eq(eq(druck(x, -18, 4, .004, .07), 'tief', 75, 2), 'hoch', 5000, 4))
    L.spur('pauke', 47, vol=-5, raum=.45)
    L.spur('glocke', 14, 8, vol=-4, pan=.2, raum=.6)
    L.spur('bass', 38, vol=1, raum=.02, fx=lambda x: druck(x, -18, 5))
    L.spur('streich_l', 48, vol=1, pan=-.6, raum=.2, breit=-.3)
    L.spur('streich_r', 45, vol=1, pan=.6, raum=.2, breit=-.3)
    L.spur('orgel', 19, vol=2, raum=.55, breit=.2)
    L.spur('pedal', 19, vol=-3, raum=.4)
    L.spur('chor', 52, vol=1.5, raum=.5, breit=.3)
    L.spur('posaune', 57, vol=0, pan=.25, raum=.3, breit=-.3)
    L.spur('streich', 48, 17, vol=-2, raum=.45, ausdruck=True, breit=.4)
    a = SECH("""1' 5 3 5 1' 3' 5' 3' 1' 5 3 5 1':4 | 1' b6 b3 b6 1' b3' b6' b3' 1' b6 b3 b6 1':4 | 2' b7 4 b7 2' 4' b7' 4' 2' b7 4 b7 2':4 | 3' 1' 5 1' 3' 5' 1'' 5' 3' 1' 5 1' 3':4 |
                4' 1' 6 1' 4' 6' 1'' 6' 4' 1' 6 1' 4':4 | 3' 1' 5 1' 3' 5' 1'' 5' 3' 1' 5 1' 3':4 | 2' b7 4 b7 2' 4' b7' 4' 2' b7 4 b7 2':4 | 2' 7 5 7 2' 4' 5' 4' 2' 7 5 7 2':4""")
    b = melodie("""5:4 1':4 | 2':6 7:2 | 1':4 3':4 | 4':6 3':2 | 5':4 3':4 | 2':6 5:2 | 6:4 1':4 | 2':8 | 5:4 1':4 | 2':6 5':2 | 6':4 5':2 3':2 | 4':6 6':2 | 5':4 3':2 1':2 | 2':4 4':2 2':2 | 1':8 | -:4 5:2 7:2""")
    choral = melodie("1':4 b3':4 | 2':4 4':4 | 5':8 | 3':8 | b6':4 b3':4 | 4':4 2':4 | 5':8 | 7':8")
    A, B, C = akkorde('I bVI bVII I IV I bVII V'), akkorde('I V/VII VIm IV I V IV V I V/VII VIm IV I V I V'), akkorde('bVI bVII I I bVI bVII V V')

    def sturm(t, akk, hymne):
        n = len(akk)
        L.trommel('trommel', t, n, {'K': 'x.x.......x..x..' if not hymne else 'x.x...x...x..x..', 'S': '....X..o.o..X..o', 'R' if not hymne else 'O': 'x...x...x...x...'}, 102, {'K': 'xxxxxxxxxxxxxxxx', 'S': '....X.....x.x.xx', 'T': 'x.......x.......'})
        L.spuren['trommel'].n(t, 1, 49, 110); L.spuren['trommel'].n(t + n * 2, 1, 57, 104)
        L.bass('bass', t, akk, '1..1..1...a.1.5.', 106, laenge=.3)
        for g in ('streich_l', 'streich_r'):
            powern(L, g, t, akk, 'x..x..x...x.x...' if not hymne else 'x.x.x.x.x.x.x.x.', .16, 102)
    for i, (n, akk) in enumerate((('Orgel', A), ('Hymne', B), ('Orgel', A), ('Choral', C), ('Chor', A), ('Hymne', B))):
        t = teil(L, n, len(akk))
        if n == 'Choral':                                 # halbes Tempo unter der Kuppel
            L.singe('orgel', t, choral, 0, 116, vib=False); L.flaeche('orgel', t, C, 48, 72, 96); L.flaeche('pedal', t, C, 36, 47, 110, stimmen=1)
            L.flaeche('streich', t, C, 60, 79, 96)
            for a_, d, *_, bs in C:
                L.spuren['pauke'].n(t + a_, 1.5, tief(L, bs, 38), 112); L.spuren['glocke'].n(t + a_, 4, tief(L, bs, 60), 104)
            L.trommel('trommel', t, 8, {'K': 'x...............', 'S': '........X.......'}, 104, {'K': 'xxxxxxxxxxxxxxxx', 'S': 'x...x...x.x.xxxx'})
            continue
        sturm(t, akk, n == 'Hymne')
        if n == 'Orgel':
            L.singe('orgel', t, a, 0, 110, vib=False); L.flaeche('pedal', t, akk, 36, 47, 108, stimmen=1)
            if i:
                L.singe('chor', t, a, 0, 92, vib=False)
        elif n == 'Chor':
            L.singe('chor', t, a, 0, 108, vib=False); L.singe('posaune', t, L.zweite(a, A, -1), 0, 104, vib=False); L.flaeche('orgel', t, akk, 55, 74, 80)
        else:
            L.singe('chor', t, b, 0, 110, vib=False, legato=1.0); L.singe('posaune', t, L.zweite(b, B, -1), 0, 104, vib=False, legato=1.0)
            L.flaeche('orgel', t, akk, 55, 76, 100); L.flaeche('pedal', t, akk, 36, 47, 104, stimmen=1); L.singe('streich', t, b, 0, 96)
    return schliesse(L)


# ---------------------------------------------------------------- Niedersachsen: Lüneburger Heide
def ni():
    """FOLK-POP, 112 BPM, G-Dur. Sommertag in der blühenden Heide: Ukulele, Mandoline, Akkordeon, Glockenspiel, Stampfen und Klatschen, dazu Schafglocken"""
    L = neu('ni', 112, 55, 1.0, swing=.04, raster=.25)
    L.spur('stampf', 48, vol=3, raum=.15, trommel=True, fx=lambda x: eq(x, 'tief', 80, 4))
    L.spur('klatsch', 0, vol=-1, raum=.25, trommel=True, breit=.5, streu=.012)
    L.spur('schellen', 0, vol=-9, pan=.3, raum=.12, trommel=True)
    L.spur('schaf', 0, vol=-13, pan=-.6, raum=.5, trommel=True)
    L.spur('bass', 32, vol=5, raum=.05, fx=lambda x: eq(x, 'tief', 90, 2))
    L.spur('ukulele', 24, 8, vol=0, pan=-.4, raum=.08, breit=-.5)
    L.spur('gitarre', 25, vol=-3, pan=.45, raum=.1, breit=-.5)
    L.spur('mandoline', 25, 16, vol=.5, pan=.12, raum=.18, breit=-.4)
    L.spur('akkordeon', 21, vol=0, pan=-.1, raum=.15, breit=-.2)
    L.spur('glocken', 9, vol=-5, pan=.25, raum=.35)
    L.spur('cello', 42, 17, vol=-2, pan=-.2, raum=.25, ausdruck=True, breit=-.4)
    m = melodie
    a = m("3':2 5':2 3' 2' 1':2 | 2':3 3' 2':2 7:2 | 1':2 3':2 1' 7 6:2 | 4':3 3' 1':4 | 3':2 5':2 3' 2' 1':2 | 2':3 3' 5':4 | 6':2 5' 4' 3':2 4':2 | 2':6 -:2")
    b = m("6:2 1' 1' 4':2 3' 4' | 5':4 2':4 | 3':2 3' 4' 5':2 3':2 | 1':6 -:2 | 6:2 1' 1' 4':2 5' 6' | 5':4 4':2 2':2 | 1':8 | 7:2 1':2 2':4")
    c = m("1' 5 1' 3' 5':2 -:2 | 1' 6 1' 4' 6':2 -:2 | 5' 3' 1' 3' 5':2 -:2 | 2' 7 2' 4' 5':2 -:2 | 3' 1' 3' 5' 1'':2 -:2 | 6' 4' 1' 4' 6':2 -:2 | 5' 4' 2' 4' 7:2 2':2 | 1':4 -:4")
    A, B, C = akkorde('I V VIm IV I V IV V'), akkorde('IV V I VIm IV V I V'), akkorde('I IV I V I IV V I')
    for i, (n, mel, akk) in enumerate((('A', a, A), ('A', a, A), ('B', b, B), ('Weide', c, C), ('A', a, A), ('B', b, B))):
        t = teil(L, n, 8)
        voll = i in (1, 2, 4, 5)
        L.trommel('stampf', t, 8, {'K': 'x.......x.x.....' if voll else 'x.......x.......', 'L': '..............o.' if voll else '................'}, 104, {'K': 'x...x...x...x...', 'L': '........x.xxx.xx'})
        L.trommel('klatsch', t, 8, {'E': '....x.......x...' if n != 'Weide' else '....x..x....x.x.'}, 100)
        if n != 'Weide':
            L.trommel('schellen', t, 8, {'A': 'o.-.x.-.o.-.x.-.'}, 88)
            L.schlag('gitarre', t, akk, 'x...x.uox.u.x.uo', 47, 67, 86, .3, 5, .01)
        L.trommel('schaf', t, 8, {'W': '..o.............' + '..........o..-..'}, 70)
        L.bass('bass', t, akk, '1.....1.5.....a.' if voll else '1.......5.......', 104, laenge=.6)
        L.schlag('ukulele', t, akk, 'x.x.x.uxu.x.u.xu' if voll else 'x...x.u..ux.x.u.', 60, 76, 96, .2, 4, .009)
        if n == 'Weide':                                  # Mandoline fragt, Glockenspiel antwortet eine Oktave höher
            L.singe('mandoline', t, c, 0, 108, vib=False)
            L.singe('glocken', t + 1.5, [x for x in c if x[0] % 4 < 1.5 and x[0] < 28], 1, 92, vib=False)
            L.flaeche('akkordeon', t, akk, 55, 71, 70)
            continue
        L.singe('akkordeon' if n == 'B' or i == 1 else 'mandoline', t, mel, 0, 106, vib=False)
        if voll:
            L.singe('mandoline' if n == 'B' or i == 1 else 'akkordeon', t, L.zweite(mel, akk, -1), 0, 94, vib=False)
            L.singe('glocken', t, [x for x in mel if x[1] >= 1], 1, 84, vib=False)
            L.singe('cello', t, gegenstimme(akk, -12, 0), 0, 94)
    return schliesse(L)


# ---------------------------------------------------------------- Niedersachsen: Rammelsberg im Harz
def _welle(form):
    """Klang alter Spielhallengeräte: puls (Rechteck mit schmaler Lücke), dreieck (Bass), beide mit harter Hüllkurve"""
    def f(p, l, v):
        n = int((l + .03) * SR); t = np.arange(n) / SR; fr = 440 * 2 ** ((p - 69) / 12)
        ph = 2 * np.pi * (fr * t + (.0022 * fr / 5.5 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - .18) * 6, 0, 1) if form != 'dreieck' else 0))
        x, breite = np.zeros(n), .25 if form == 'puls' else .5
        for k in range(1, max(2, min(48, int(16000 / fr)))):   # Obertöne einzeln, damit nichts klirrt
            if form == 'dreieck':
                x += (np.sin(k * ph) * (-1) ** (k // 2) / k ** 2) if k % 2 else 0
            else:
                x += np.sin(np.pi * k * breite) / k * np.cos(k * ph)
        h = np.clip(t / .002, 0, 1) * np.clip((l + .02 - t) / .02, 0, 1) * (1 if form == 'dreieck' else .55 + .45 * np.exp(-t / .12))
        return np.repeat((x * h)[:, None], 2, 1)
    return f


def ni2():
    """CHIPTUNE, 158 BPM, Es-Dur. Lorenfahrt durch das Bergwerk wie an einem alten Spielautomaten: Rechteckwellen, schnelle Akkordbrechungen, Hammer auf Stahl"""
    L = neu('ni2', 158, 63, .8)
    L.spur('kick', 0, vol=3.5, raum=0, ton=synth.maschine, streu=0)
    L.spur('takt', 0, vol=-3, raum=.05, ton=synth.maschine, streu=0)
    L.spur('hammer', 0, vol=-9, pan=.35, raum=.6, ton=synth.amboss, streu=0)
    L.spur('bass', 0, vol=5, raum=0, ton=_welle('dreieck'), streu=0, fx=saettigung(1.8))
    L.spur('lead', 0, vol=-.5, raum=.08, ton=_welle('puls'), streu=0, fx=kette(lambda x: eq(x, 'lp', 7000), echo(60 / 158 * .75, .3, .25)))
    L.spur('lead2', 0, vol=-4, pan=.4, raum=.08, ton=_welle('rechteck'), streu=0, fx=lambda x: eq(x, 'lp', 5000))
    L.spur('perlen', 0, vol=-6, pan=-.4, raum=.1, ton=_welle('rechteck'), streu=0, fx=lambda x: eq(x, 'lp', 4500))
    a = SECH("""1' 5 1' 3' 5':2 3':2 1':2 3':2 5':4 | 6 3 6 1' 3':2 1':2 6:2 1':2 3':4 | 4' 1' 4' 6' 1'':2 6':2 4':2 6':2 1'':4 | 7' 5' 2' 5' 7':2 5':2 2':4 5:4 |
                1' 5 1' 3' 5':2 3':2 1':2 3':2 5':4 | 6 3 6 1' 3':2 1':2 6:2 1':2 3':4 | b6' b3' 1' b3' b6':2 1'':2 b6':4 b3':4 | b7':2 4':2 2':4 7':2 5':2 2':4""")
    b = SECH("6':6 5':2 4':4 1':4 | 5':6 4':2 2':4 7:4 | 3':6 5':2 7':4 5':4 | 6':8 3':8 | 4':6 5':2 6':4 1'':4 | 7':6 6':2 5':4 2':4 | 1'':12 5':4 | 3':4 5':4 1'':8")
    c = SECH("""1:2 1 3 5:2 3:2 1:2 5,:2 1:4 | b7,:2 b7, 2 4:2 2:2 b7,:2 4,:2 b7,:4 | 4:2 4 6 1':2 6:2 4:2 1:2 4:4 | 1:2 1 3 5:2 1':2 5:2 3:2 1:4 |
                1:2 1 3 5:2 3:2 1:2 5,:2 1:4 | b7,:2 b7, 2 4:2 2:2 b7,:2 4,:2 b7,:4 | b6,:2 b6, 1 b3:2 b6:2 b3:2 1:2 b6,:4 | 5,:2 7, 2 5:2 7:2 2' 7 5 2 5:4""")
    A, B, C = akkorde('I VIm IV V I VIm bVI bVII,V'), akkorde('IV V IIIm VIm IV V I I'), akkorde('I bVII IV I I bVII bVI V')
    for i, (n, mel, akk) in enumerate((('A', a, A), ('A', a, A), ('B', b, B), ('Stollen', c, C), ('Stollen', c, C), ('A', a, A), ('B', b, B))):
        t = teil(L, n, 8)
        k, h, d = L.spuren['kick'], L.spuren['takt'], L.spuren['hammer']
        for q in range(32):                               # galoppierende Räder
            if n != 'Stollen' or q % 2 == 0:
                k.n(t + q, .2, 36, 112)
            if q % 2:
                h.n(t + q, .2, 38, 112)
            for u in ((.5,) if n == 'B' else (.25, .5, .75)):
                h.n(t + q + u, .05, 42, 88 if u == .5 else 62)
        for u in (.25, .5, .75):
            h.n(t + 31 + u, .2, 38, 90)
        h.n(t, 1, 49, 90)
        for bar in range(8):                              # Hammerschläge in der Tonart
            x = Lied.akkord_bei(akk, bar * 4)[4]
            for q in ((1, 1.5, 3) if n == 'Stollen' else (3,)):
                d.n(t + bar * 4 + q, .3, tief(L, x, 72), 104)
        L.bass('bass', t, akk, '1.118.111.118.1a' if n != 'Stollen' else '1...1...1...1.a.', 110, laenge=.2)
        if n == 'Stollen':
            L.singe('lead', t, c, 0, 104, vib=False, legato=.7)
            if i == 4:                                    # Echo aus der Tiefe des Bergs, zwei Sechzehntel später
                L.singe('lead2', t, L.zweite(c, C, 1), 0, 100, vib=False, legato=.5)
                L.zupfen('perlen', t, akk, [0, 1, 2, 3, 4, 5, 4, 3], 70, 94, 88, .125, .1)
            continue
        L.singe('lead', t, mel, 0, 108, vib=False, legato=.85)
        L.zupfen('perlen', t, akk, [0, 1, 2], 63, 74, 92, .125, .1)
        if i:
            L.singe('lead2', t, L.zweite(mel, akk, -1), 0, 100, vib=False, legato=.8)
    return schliesse(L)


# ---------------------------------------------------------------- Niedersachsen: Hameln
def ni3():
    """MITTELALTER-HIP-HOP, 98 BPM, F-Dur. Der Rattenfänger spielt Blockflöte über einem dicken Beat, die Ratten huschen als gezupfte Geigen und Fagott hinterher"""
    L = neu('ni3', 98, 65, 1.2, swing=0)
    L.spur('trommel', 25, vol=7.5, raum=.06, trommel=True, streu=.002, fx=lambda x: eq(druck(x, -18, 4, .005, .08), 'tief', 60, 4))
    L.spur('hut', 0, vol=-5, pan=.2, raum=.04, trommel=True, streu=.004)
    L.spur('rahmen', 48, vol=-6, pan=-.2, raum=.3, trommel=True)
    L.spur('bass', 38, vol=6, raum=0, fx=lambda x: eq(eq(x, 'lp', 900), 'tief', 70, 4))
    L.spur('floete', 74, 17, vol=.5, pan=.05, raum=.3, ausdruck=True, breit=-.4)
    L.spur('floete2', 74, 17, vol=-3, pan=.4, raum=.3, ausdruck=True, breit=-.4)
    L.spur('zupfgeige', 45, vol=0, pan=-.3, raum=.2, breit=-.1)
    L.spur('fagott', 70, 17, vol=0, pan=-.15, raum=.15, ausdruck=True, breit=-.4)
    L.spur('laute', 24, vol=-1, pan=.45, raum=.15, breit=-.4)
    L.spur('leier', 20, vol=-7, pan=-.1, raum=.2)
    L.spur('horn', 60, 17, vol=0, pan=-.1, raum=.4, ausdruck=True)
    L.spur('streich', 48, 17, vol=-2, raum=.35, ausdruck=True, breit=.4)
    a = SECH("""5' 5' 3' 5' 6':2 5':2 3' 4' 3' 1' 2':2 1':2 | 2' 2' b7 2' 4':2 2':2 b7 1' 2' 4' 3':2 2':2 | 1' 1' 6 1' 4':2 6':2 5' 4' 3' 4' 1':4 | 2' 3' 2' 7 5:2 7:2 2' 4' 3' 2' 5':4 |
                5' 5' 3' 5' 6':2 5':2 3' 4' 3' 1' 2':2 1':2 | 1' 1' 6 1' 3':2 1':2 6 7 1' 3' 2':2 1':2 | 4' 6' 4' 1' 6:2 4':2 2' 4' 2' 7 5:4 | 1':2 3':2 5' 3' 2' 3' 1':4 -:4""")
    b = SECH("3':6 1':2 6:4 1':4 | 4':6 3':2 1':8 | 5':6 3':2 1':4 3':4 | 2':12 -:4 | 3':6 1':2 6:4 3':4 | 4':6 5':2 6':8 | 5':4 4':4 2':4 7:4 | 1':12 -:4")
    c = SECH("""1 3 5 3 1 3 5 3 6 5 3 5 1':2 -:2 | b7, 2 4 2 b7, 2 4 2 5 4 2 4 b7:2 -:2 | 4 6 1' 6 4 6 1' 6 2' 1' 6 1' 4':2 -:2 | 5 7 2' 7 5 7 2' 7 4' 2' 7 2' 5:2 -:2 |
                1 3 5 3 1 3 5 3 6 5 3 5 1':2 -:2 | b7, 2 4 2 b7, 2 4 2 5 4 2 4 b7:2 -:2 | 4:2 6:2 1':2 4':2 5:2 7:2 2':2 4':2 | 1':2 5:2 3:2 5:2 1:4 -:4""")
    A, B, C = akkorde('I bVII IV V I VIm IV,V I'), akkorde('VIm IV I V VIm IV V I'), akkorde('I bVII IV V I bVII IV,V I')
    for i, (n, mel, akk) in enumerate((('Flöte', a, A), ('Flöte', a, A), ('Zug', b, B), ('Ratten', c, C), ('Flöte', a, A))):
        t = teil(L, n, 8)
        L.trommel('trommel', t, 8, {'K': 'x..x..x...x.....' + 'x..x......xx..x.', 'S': '....X.......X..-'}, 108, {'K': 'x..x..x...x.....', 'S': '....X.......X.xx'})
        L.trommel('hut', t, 8, {'H': 'x-x-x-xox-x-xoxo' if n != 'Zug' else 'x...x...x...x...'}, 92)
        L.bass('bass', t, akk, '1..1..1...1.....' + '1..1......15..a.', 112, laenge=.7)
        if n != 'Ratten':
            L.trommel('rahmen', t, 8, {'L': 'x.....x.....o.o.', 'A': '....x.......x...'}, 92)
            L.schlag('laute', t, akk, 'x..x..x.x..x..u.', 53, 72, 92, .25, 4, .01)
        if n == 'Flöte':
            L.singe('floete', t, a, 0, 108, vib=False, legato=.85)
            L.flaeche('leier', t, akk, 53, 65, 80, stimmen=2)
            if i:
                L.zupfen('zupfgeige', t, akk, [0, 2, 1, 3, 2, 4, 3, 1], 60, 79, 92, .25, .15)
                L.singe('floete2', t, L.zweite(a, A, -1), 0, 98, vib=False, legato=.8)
            if i == 4:
                L.flaeche('streich', t, akk, 60, 79, 92); L.singe('horn', t, gegenstimme(akk, -12, 2), 0, 100)
        elif n == 'Zug':                                  # die ganze Stadt zieht hinterher
            L.singe('horn', t, b, -1, 110); L.singe('floete', t, b, 0, 98)
            L.flaeche('streich', t, akk, 57, 77, 98); L.zupfen('zupfgeige', t, akk, [0, 1, 2, 3, 2, 1], 60, 79, 84, .25, .15)
        else:
            L.singe('zupfgeige', t, c, 0, 108, vib=False); L.singe('fagott', t, c, -1, 106, vib=False, legato=.5)
            L.singe('floete', t, [x for x in L.zweite(c, C, 1) if x[0] % 4 >= 3], 0, 100, vib=False)
    return schliesse(L)


# ---------------------------------------------------------------- Niedersachsen: Leuchtturm Pilsum
def ni4():
    """SHANTY, 160 BPM, A-Dur, geschaukelt. Windiger Vormittag hinterm Deich: Akkordeon und Tin Whistle rufen, tiefe Bläser antworten wie eine Mannschaft, dazu Stampfen, Klatschen und Löffel"""
    L = neu('ni4', 160, 57, .6, raster=.5, swing=.14)
    L.spur('trommel', 40, vol=1, raum=.08, trommel=True, streu=.003, fx=lambda x: druck(x, -18, 4, .004, .08))
    L.spur('stampf', 48, vol=4.5, raum=.2, trommel=True, breit=.3, fx=lambda x: eq(x, 'tief', 80, 4))
    L.spur('bass', 32, vol=6, raum=.04)
    L.spur('gitarre', 25, vol=2.5, pan=-.5, raum=.08, breit=-.5)
    L.spur('loeffel', 0, vol=0, pan=.5, raum=.08, trommel=True, streu=.004)
    L.spur('zieh', 23, vol=1, pan=.5, raum=.08, breit=-.3)
    L.spur('akkordeon', 21, vol=1, pan=-.12, raum=.12, breit=-.2)
    L.spur('pfeife', 78, 17, vol=1.5, pan=.15, raum=.25, ausdruck=True, breit=-.4, fx=lambda x: eq(x, 'lp', 7000))
    L.spur('geige', 110, 17, vol=-1, pan=.35, raum=.18, ausdruck=True, breit=-.4)
    L.spur('posaune', 57, 17, vol=-1, pan=-.3, raum=.2, ausdruck=True, breit=-.4)
    L.spur('horn', 60, 17, vol=-3, pan=.3, raum=.25, ausdruck=True, breit=-.3)
    L.spur('glocke', 14, vol=-10, pan=.4, raum=.6)
    m = melodie
    ruf = "5:2 1':2 1' 2' 3':2 | 5':2 3' 2' 1':2 5:2 | "
    a = m(ruf + "6:2 1':2 4':2 3' 2' | 1':4 5:4 | 5:2 1':2 1' 2' 3':2 | 4':2 3' 2' 1':2 6:2 | 7:2 2':2 5':2 4' 3' | 2':6 -:2 | " + ruf + "6:2 1':2 4':2 6':2 | 5':2 3' 2' 1':2 3':2 | 4':2 4' 3' 2':2 1':2 | 7:2 2':2 5':2 4':2 | 1':4 5:4 | 1':6 -:2")
    b = m("6':4 4':2 6':2 | 5':3 3' 1':4 | 2':2 3' 4' 5':2 4':2 | 3':6 1':2 | 6':4 4':2 6':2 | 5':3 3' 1':4 | 2':2 4' 3' 2':2 7:2 | 1':6 -:2")
    c = m("""1' 3' 5' 3' 6' 5' 3' 1' | 2' 4' 6' 4' 5' 4' 2' 7 | 1' 3' 5' 3' 6' 5' 3' 5' | 4' 6' 4' 1' 6 1' 4':2 | 1' 3' 5' 3' 6' 5' 3' 1' | 2' 4' 5' 4' 2' 7 5 7 | 1' 6 4 6 1' 4' 6' 4' | 5' 4' 2' 7 1':2 -:2""")
    A, B, C = akkorde('I I IV I I IV V V I I IV I IV V I I'), akkorde('IV I V I IV I V I'), akkorde('I V I IV I V IV V,I')
    for i, (n, mel, akk) in enumerate((('Ruf', a, A), ('Refrain', b, B), ('Refrain', b, B), ('Tanz', c, C), ('Tanz', c, C), ('Ruf', a, A), ('Refrain', b, B), ('Refrain', b, B))):
        nt = len(akk)
        t = teil(L, n, nt)
        rest = [x for x in akk if n != 'Ruf' or x[0] % 16 >= 8]     # beim Ruf schweigt die Mannschaft
        for x in rest[::2] if n == 'Ruf' else []:
            L.trommel('trommel', t + x[0], 2, {'K': 'x...x...', 'S': '..x...x.', 'P': '..x...x.'}, 100)
        if n == 'Refrain' or i == 4:
            L.trommel('trommel', t, nt, {'K': 'x...x...', 'S': '-.x--.x-', 'R': 'x.xxx.xx'}, 102, {'K': 'x...x...', 'S': 'x.xxxxxx', 'C': '......x.'})
        L.trommel('stampf', t, nt, {'L': 'x...x...', 'K': 'x...x...', 'E': '..x...x.' if n != 'Ruf' else '......x.'}, 106)
        if n != 'Ruf':
            L.trommel('loeffel', t, nt, {'X': 'x.xxx.xx' if n == 'Tanz' else '..x...xx'}, 92)
        L.bass('bass', t, rest, '1...5...' if n != 'Refrain' else '1...5..a', 108, laenge=.8)
        L.schlag('gitarre', t, rest, 'x.xux.xu', 45, 66, 96, .2, 5, .007)
        if n != 'Ruf':
            L.schlag('zieh', t, akk, '..x...x.', 57, 74, 94, .16, 3, .002)
        L.spuren['glocke'].n(t, 5, 69, 96)
        if n == 'Ruf':                                    # zwei Takte Ruf, zwei Takte Antwort der Mannschaft
            for q in range(0, nt * 4, 16):
                L.singe('akkordeon', t + q, ab(a, q, q + 16), 0, 110, vib=False)
                L.singe('pfeife', t + q, ab(a, q, q + 8), 1, 100, vib=False)
                w = ab(a, q + 8, q + 16)
                L.singe('posaune', t + q + 8, w, -1 if i == 0 else 0, 112); L.singe('horn', t + q + 8, w, 0, 108)
        elif n == 'Refrain':
            L.singe('akkordeon', t, b, 0, 110, vib=False); L.singe('geige', t, b, 0, 104)
            L.singe('horn', t, L.zweite(b, B, -1), 0, 106); L.singe('posaune', t, gegenstimme(B, -12, 0), 0, 106)
            if i in (2, 7):
                L.singe('pfeife', t, b, 1, 96, vib=False)
        else:
            L.singe('pfeife', t, c, 1, 106, vib=False, legato=.85)
            L.flaeche('akkordeon', t, akk, 52, 69, 76)
            if i == 4:
                L.singe('geige', t, c, 0, 106, vib=False, legato=.85)
    return schliesse(L)


# ---------------------------------------------------------------- Schleswig-Holstein: Sylt und Wattenmeer
def sh():
    """SALSA, 106 BPM (gefühlt doppelt), B-Dur. Strandfest: Klavier im Montuno, Trompeten und Posaunen, Congas, Timbales, Claves und Querflöte"""
    L = neu('sh', 106, 58, 1.0)
    L.spur('conga', 0, vol=2, pan=-.3, raum=.1, trommel=True, breit=.4)
    L.spur('timbal', 0, vol=-1, pan=.3, raum=.15, trommel=True, breit=.2)
    L.spur('clave', 0, vol=-7, pan=.45, raum=.2, trommel=True)
    L.spur('rassel', 0, vol=-8, pan=-.45, raum=.06, trommel=True, streu=.005)
    L.spur('kick', 16, vol=0, raum=.05, trommel=True)
    L.spur('bass', 33, vol=6, raum=.03, fx=lambda x: eq(druck(x, -18, 4), 'tief', 90, 3))
    L.spur('klavier', 0, vol=1, pan=-.25, raum=.12, breit=.2, fx=heller(2800, 3))
    L.spur('trompete', 56, 17, vol=2, pan=.1, raum=.2, ausdruck=True, breit=-.3)
    L.spur('trompete2', 56, 17, vol=0, pan=.35, raum=.2, ausdruck=True, breit=-.3)
    L.spur('posaune', 57, 17, vol=0, pan=-.35, raum=.2, ausdruck=True, breit=-.3)
    L.spur('floete', 73, 17, vol=1, pan=-.05, raum=.25, ausdruck=True, breit=-.4)
    L.spur('geige', 48, 17, vol=-3, raum=.3, ausdruck=True, breit=.3)
    a = SECH("""5:3 1':3 3':2 5' 3' 5':2 3':4 | 4':3 6':3 4':2 1':2 4' 3' 1':4 | 2':3 4':3 7:2 2':2 4' 2' 5':4 | 3':3 5':3 3':2 1':4 -:4 |
                5:3 1':3 3':2 5' 3' 5':2 3':4 | #1':3 3':3 5':2 3':2 #1' 3' 6:4 | 4':3 2':3 6:2 7:2 2' 4' 5':4 | 3':2 1':2 -:2 5:2 1':4 -:4""")
    b = SECH("6':4 4':4 1':8 | 5':4 2':4 7:8 | 5':4 3':4 7:8 | 3':4 1':4 6:8 | 4':6 2':2 6':8 | 5':6 4':2 2':8 | 3':12 5':4 | 1':8 -:8")
    c = SECH(" | ".join(["5':2 - 5' - 5' 3':2 5':2 3':2 1':4 | 6':2 - 6' - 6' 4':2 6':2 4':2 1':4 | 5':2 - 5' - 5' 4':2 5':2 4':2 2':4 | 3':2 - 3' - 3' 5':2 3':2 1':2 5:4"] * 2))
    A, B, C = akkorde('I6 IV6 V7 I6 I6 VI7 IIm7,V7 I6'), akkorde('IV6 V7 IIIm7 VIm7 IIm7 V7 I6 I6'), akkorde('I6 IV6 V7 I6 I6 IV6 V7 I6')
    for i, (n, mel, akk) in enumerate((('Lied', a, A), ('Lied', a, A), ('Brise', b, B), ('Mambo', c, C), ('Mambo', c, C), ('Lied', a, A))):
        t = teil(L, n, 8)
        L.trommel('conga', t, 8, {'J': 'x.-.x.-.x.-.x.-.', 'D': '..o...xx..o...xx', 'N': '............x.xx'}, 96)
        L.trommel('timbal', t, 8, {'W': 'x.x.xx.xx.x.xx.x' if i not in (0, 2) else 'x...x...x...x...', 'X': '....x.......x...'}, 88, {'T': 'x.xxx.xx........', 'M': '........x.xxxxxx', 'W': 'x...x...x...x...'})
        L.trommel('clave', t, 8, {'X': 'x..x..x...x.x...'}, 104)
        L.trommel('rassel', t, 8, {'Q': 'xoxoxoxoxoxoxoxo'}, 84)
        L.trommel('kick', t, 8, {'K': 'x...x...x...x...' if 'Mambo' == n else 'x.......x.......', 'C' if i > 2 else 'P': 'x' + '.' * 15 + '.' * 112}, 100)
        L.bass('bass', t, akk, '1..5..8.1..5..a.', 108, laenge=.6)
        for v, (u, o) in ((96, (58, 74)), (84, (70, 86))):    # Montuno in Oktaven
            L.zupfen('klavier', t, akk, [0, 2, 1, None, 2, 1, None, 2, None, 1, 2, None, 1, 2, 0, 2], u, o, v, .25, .2)
        if n == 'Brise':
            L.singe('floete', t, b, 1, 108); L.flaeche('geige', t, akk, 58, 77, 86)
            L.schlag('posaune', t, akk, '..........x.x...', 50, 66, 104, .2, 3, .003); L.spuren['posaune'].regler.append((t, 2, 112))
        elif n == 'Mambo':                                # Posaunen legen das Riff, Trompeten antworten darüber
            L.singe('posaune', t, c, -1, 112, vib=False, legato=.7)
            L.singe('trompete', t, c if i == 4 else [x for x in c if x[0] % 8 >= 4], 0, 112, vib=False, legato=.7)
            L.singe('trompete2', t, L.zweite(c if i == 4 else [x for x in c if x[0] % 8 >= 4], C, -1), 0, 106, vib=False, legato=.7)
            if i == 3:
                L.zupfen('floete', t, [x for x in akk if x[0] % 8 < 4], [0, 1, 2, 3, 4, 3, 2, 3], 70, 90, 100, .25, .2); L.spuren['floete'].regler.append((t, 2, 112))
        else:
            L.singe('trompete', t, a, 0, 110)
            if i:
                L.singe('trompete2', t, L.zweite(a, A, -1), 0, 104); L.singe('posaune', t, gegenstimme(A, -12, 2), 0, 84)
            if i == 5:
                L.singe('floete', t, a, 1, 98)
    return schliesse(L)


# ---------------------------------------------------------------- Schleswig-Holstein: Holstentor Lübeck
def sh2():
    """BIG-BAND-SWING MIT GLÖCKCHEN, 192 BPM, Es-Dur. Winterabend in der Marzipanfabrik: Saxophonsatz, freche Trompetenstöße, laufender Bass, Vibraphon, Glockenspiel und Schellen"""
    L = neu('sh2', 192, 63, 1.1, swing=.15, raster=.5)
    L.spur('trommel', 32, vol=4, raum=.14, trommel=True, streu=.004)
    L.spur('schellen', 0, vol=1, pan=.25, raum=.15, trommel=True)
    L.spur('bass', 32, vol=5, raum=.05, fx=lambda x: eq(eq(x, 'tief', 90, 3), 'glocke', 900, 3))
    L.spur('klavier', 0, vol=-3, pan=-.4, raum=.1)
    L.spur('gitarre', 26, vol=-4, pan=.45, raum=.06, breit=-.5)
    for k, (prog, p) in enumerate(((65, -.2), (66, -.4), (67, .1))):
        L.spur(f'sax{k}', prog, 17, vol=(2, -1, -1)[k], pan=p, raum=.15, ausdruck=True, breit=-.4)
    L.spur('blech', 61, 17, vol=2, pan=.15, raum=.22, ausdruck=True)
    L.spur('posaune', 57, 17, vol=0, pan=-.15, raum=.2, ausdruck=True, breit=-.3)
    L.spur('vibra', 11, vol=3, pan=.2, raum=.25, breit=-.2)
    L.spur('glocken', 9, vol=3, pan=.35, raum=.35)
    m = melodie
    a = m("5:2 6 1':3 3':2 | #1' 3' - #1' - 6 3:2 | 4':2 3' 2':3 6:2 | 7 2' - 4' - 2' 7:2 | 5:2 6 1':3 3':2 | 5':2 3' #1':3 6:2 | 2' 4' 6' 4' 5' 4' 2' 7 | 1':3 5 1'*:2 -:2")
    b = m("6':4 4':2 1':2 | b6':4 4':2 1':2 | 5':6 3':2 | #1':2 3':2 5':4 | #4':4 6':2 #4':2 | 2':8 | 4':2 2':2 7:2 2':2 | 5':4 -:4")
    c = m("1' 3' 5' 6' 5' 3' 1' 5 | #1' 3' 5' 6' 5' 3' #1' 6 | 2' 4' 6' 1'' 6' 4' 2' 6 | 7 2' 4' 5' 4' 2' 7 5 | 1' 3' 5' 6' 5' 3' 1' 5 | #1' 3' 5' 6' 5' 3' #1' 6 | 2' 4' 6' 4' 7 2' 5' 4' | 1':2 5':2 1'':2 -:2")
    A, B = akkorde('I6 VI7 IIm7 V7 I6 VI7 IIm7,V7 I6'), akkorde('IV6 IVm I6 VI7 II7 II7 V7 V7')
    for i, (n, mel, akk) in enumerate((('Lied', a, A), ('Lied', a, A), ('Mitte', b, B), ('Lied', a, A), ('Glöckchen', c, A), ('Glöckchen', c, A), ('Mitte', b, B), ('Lied', a, A), ('Lied', a, A))):
        t = teil(L, n, 8)
        voll = i in (3, 6, 7, 8)
        L.trommel('trommel', t, 8, {'K': 'x.-.x.-.', 'R': 'x.xxx.xx', 'P': '..x...x.', 'S': '..o..-o.' if voll else '.......-'}, 102, {'K': 'x...x...', 'S': 'x.xx.xxx', 'C': '......x.'})
        L.trommel('schellen', t, 8, {'A': 'x.x.x.x.'}, 90)
        gehbass(L, 'bass', t, akk, 108)
        L.schlag('gitarre', t, akk, 'x.x.x.x.', 51, 67, 84, .14, 4, .004)
        L.schlag('klavier', t, akk, '...x..x.' if i % 2 else 'x..x....', 58, 75, 92, .2, 4, .002)
        if n == 'Glöckchen':
            L.singe('vibra', t, c, 0, 108, vib=False)
            if i == 5:
                L.singe('glocken', t, c, 1, 96, vib=False); L.flaeche('sax1', t, akk, 51, 66, 58, stimmen=2)
            L.schlag('blech', t, akk, '.......x' + 'x.......' if i == 4 else '...x..x.' + '........', 60, 80, 114, .16, 4, .002); L.spuren['blech'].regler.append((t, 2, 116))
            continue
        zw = L.zweite(mel, akk, -1)
        L.singe('sax0', t, mel, 0, 110); L.singe('sax1', t, zw, 0, 104); L.singe('sax2', t, mel, -1, 104)
        if i:                                             # Blech ruft in die Lücken
            L.schlag('blech', t, akk, '...x.x..' + '......xx' if n == 'Lied' else '....x..x', 60, 80, 114, .16, 4, .002); L.spuren['blech'].regler.append((t, 2, 116))
            L.singe('posaune', t, gegenstimme(akk, -12, 0), 0, 104)
        if voll:
            L.singe('glocken', t, mel, 1, 92, vib=False)
    return schliesse(L)


# ---------------------------------------------------------------- Schleswig-Holstein: Kieler Förde
def sh3():
    """JAZZROCK, 154 BPM, D-Dur. Volle Segel in der Mittagssonne: singender Synthesizer, elektrische Geige, E-Gitarren, Slap-Bass, helle Bläserstöße, E-Piano und treibendes Schlagzeug"""
    L = neu('sh3', 154, 62, 1.1)
    L.spur('trommel', 16, vol=7, raum=.12, trommel=True, streu=.002, fx=lambda x: eq(druck(x, -18, 4, .004, .08), 'hoch', 6000, 3))
    L.spur('bass', 36, vol=5, raum=.02, fx=lambda x: druck(x, -18, 5))
    L.spur('piano', 5, vol=-1, pan=-.3, raum=.15, breit=.3)
    L.spur('hack', 27, vol=-3, pan=.5, raum=.08, breit=-.5)
    L.spur('strom', 30, vol=-1, pan=-.6, raum=.04, breit=-.7, fx=ampere(26, 5000, 3))
    L.spur('lead', 80, 17, vol=1, pan=0, raum=.25, ausdruck=True, breit=-.3, fx=kette(lambda x: eq(x, 'lp', 5200), echo(60 / 154 * .75, .35, .25)))
    L.spur('geige', 40, 17, vol=2, pan=.1, raum=.25, ausdruck=True, breit=-.4, fx=kette(heller(2600, 4), saettigung(2)))
    L.spur('gitarre', 27, vol=1.5, pan=-.05, raum=.3, breit=-.6, fx=kette(ampere(31, 5600, 5), echo(60 / 154 * .75, .35, .25)))
    L.spur('blech', 61, 17, vol=1, pan=.15, raum=.18, ausdruck=True)
    L.spur('weich', 50, vol=-6, raum=.35, breit=.4)
    a = SECH("""6':3 5':3 3':2 5':4 3':2 1':2 | 5':3 4':3 2':2 5':6 -:2 | 5':3 3':3 7:2 3':4 5':2 3':2 | 3':3 1':3 6:2 1':6 -:2 |
                6':3 5':3 3':2 5':4 6':2 1'':2 | 7':3 5':3 2':2 5':6 7':2 | 1'':3 5':3 3':2 1':4 3':4 | 2':4 4':4 5':6 -:2""")
    b = SECH("3':4 5':8 3':2 1':2 | 2':4 5':8 4':2 2':2 | 1':4 3':8 1':2 6:2 | 7:4 2':8 5':4 | 4':4 6':8 4':2 1':2 | 3':4 5':8 3':2 5':2 | 6':6 4':2 2':4 6':4 | 5':12 -:4")
    c = SECH("""4' 6' 1'' 6' 4' 1' 4' 6' 5':4 4':4 | 5' 7' 2'' 7' 5' 2' 5' 7' 5':4 2':4 | 6' 5' 3' 1' 3' 5' 6' 5' 3':4 1':4 | 5' 3' 1' 5 1' 3' 5' 3' 5':8 |
                4':2 6':2 1'':4 6' 5' 4' 3' 1':4 | 5':2 7':2 2'':4 7' 5' 4' 2' 7:4 | 6' 1'' 6' 5' 3' 5' 3' 1' 6 1' 3' 5' 6':4 | 2' 4' 5' 7' 5':4 4' 2' 7 2' 5:4""")
    A, B, C = akkorde('IVmaj7 V IIIm7 VIm7 IVmaj7 V I V'), akkorde('I V/VII VIm7 V IVmaj7 I/III IIm7 V'), akkorde('IVmaj7 V VIm7 I IVmaj7 V VIm7 V')
    for i, (n, mel, akk) in enumerate((('Segel', a, A), ('Segel', a, A), ('Weite', b, B), ('Fähre', c, C), ('Fähre', c, C), ('Weite', b, B), ('Segel', a, A))):
        t = teil(L, n, 8)
        L.trommel('trommel', t, 8, {'K': 'x..x..x...x.....' if n != 'Weite' else 'x.....x.x.x.....', 'S': '....X..-.-..X..-', 'H' if n != 'Weite' else 'R': 'x-x-x-x-x-x-x-x-' if n != 'Weite' else 'x.x.x.x.x.x.x.x.'}, 104, {'K': 'x..x..x.x.......', 'S': '....X...x.xx....', 'T': '............xx..', 'L': '..............xx'})
        L.spuren['trommel'].n(t, 1, 49, 106)
        slap(L, t, akk, '1.g8..1.g1.8.5.a' if n != 'Weite' else '1...1..81...5.8a', 108)
        L.schlag('piano', t, akk, 'x..x..x...x.x...', 57, 77, 92, .22, 4, .003)
        L.schlag('hack', t, akk, '..x-..x-..x-..xo', 60, 77, 86, .08, 4, .003)
        L.schlag('blech', t, akk, ('x..x............' + '..........x.x...') if n != 'Weite' else '............x.x.', 59, 79, 114, .16, 4, .002); L.spuren['blech'].regler.append((t, 2, 116))
        powern(L, 'strom', t, akk, 'x..x..x...x.x...' if n != 'Weite' else 'x.......x.......', .16 if n != 'Weite' else .9, 100)
        if n == 'Segel':
            L.singe('lead', t, a, 0, 108)
            if i:
                L.singe('geige', t, L.zweite(a, A, -1), 0, 102); L.flaeche('weich', t, akk, 57, 77, 74)
        elif n == 'Weite':
            L.singe('geige', t, b, 0, 110); L.flaeche('weich', t, akk, 57, 77, 84)
            if i == 5:
                L.singe('lead', t, b, 0, 100)
        else:
            L.singe('gitarre' if i == 3 else 'lead', t, c, 0, 110, vib=i == 4)
            if i == 4:
                L.singe('gitarre', t, L.zweite(c, C, -1), 0, 104, vib=False)
    return schliesse(L)


# ---------------------------------------------------------------- Startmenü: drei Vorschläge im Synthesizerklang der Neunziger
SMOLL = lambda t: melodie(t, MOLL, 16, .25)               # Takte aus Sechzehnteln in Moll


def m1():
    """SYNTHWAVE, 100 BPM, a-Moll. Nachts durch die Neonstadt: rollender Bass, Hallsnare, warme Hauptstimme, funkelnde Läufe"""
    L = neu('m1', 100, 57, 2.2)
    P = synth.pumpe(L, .55, .6)
    L.spur('kick', 0, vol=5, raum=0, ton=synth.maschine, streu=0)
    L.spur('snare', 16, vol=3, raum=.7, trommel=True, streu=.001, breit=.3)
    L.spur('takt', 0, vol=5, pan=.2, raum=.08, ton=synth.maschine, streu=0)
    L.spur('toms', 24, vol=-3, raum=.5, trommel=True, breit=.7, streu=.001)
    L.spur('bass', 0, vol=5, raum=0, ton=synth.bass, streu=0, fx=kette(lambda x: eq(x, 'lp', 2200), saettigung(1.8), P))
    L.spur('flaeche', 0, vol=-1, raum=.45, ton=synth.flaeche, streu=0, breit=.4, fx=kette(lambda x: eq(x, 'lp', 3000), P))
    L.spur('perlen', 0, vol=-3, pan=.35, raum=.3, ton=synth.zupf, streu=0, fx=echo(60 / 100 * .75, .5, .45))
    L.spur('lead', 0, vol=1, raum=.3, ton=synth.leit, streu=0, fx=kette(lambda x: eq(x, 'lp', 4200), echo(60 / 100 * .75, .4, .3)))
    L.spur('glas', 5, vol=-2, pan=-.35, raum=.4, breit=.1, fx=echo(60 / 100 * .5, .4, .3))
    a = SMOLL("""5:6 1':2 3':4 2':2 1':2 | 1':6 6:2 3':8 | 5':6 4':2 3':4 2':4 | 2':6 7:2 4':4 2':4 |
                 5:6 1':2 3':4 5':4 | 6':6 5':2 3':8 | 4':4 6':4 1'':4 6':4 | 5':8 2':4 #7:4""")
    b = SMOLL("3':4 1':4 6:4 1':4 | 2':4 4':4 2':8 | 5':8 3':4 1':4 | 5:12 -:4 | 3':4 1':4 6':4 5':4 | 4':4 2':4 7':8 | 5':8 3':8 | 2':8 #7:8")
    A, B = akkorde('Im bVI bIII bVII Im bVI IVm V'), akkorde('bVI bVII Im Im bVI bVII bIII V')
    for i, (n, mel, akk) in enumerate((('Einfahrt', None, A), ('Nacht', a, A), ('Neon', b, B), ('Tunnel', None, A), ('Nacht', a, A), ('Neon', b, B))):
        t = teil(L, n, 8)
        L.bass('bass', t, akk, '1.11.111.1111.11' if n != 'Neon' else '1.118.111.118.11', 108, laenge=.22)
        L.flaeche('flaeche', t, akk, 52, 72, 92)
        L.zupfen('perlen', t, akk, [0, 2, 1, 3, 2, 4, 3, 1] if n != 'Neon' else [4, 3, 2, 1], 64, 88, 92 if mel is None else 80, .25, .2)
        for q in range(32):
            if n != 'Tunnel' or q % 4 == 0:
                L.spuren['kick'].n(t + q, .2, 36, 112)
            L.spuren['takt'].n(t + q + .5, .05, 42, 92); L.spuren['takt'].n(t + q + .25, .05, 42, 60); L.spuren['takt'].n(t + q + .75, .05, 42, 60)
        if n != 'Einfahrt':
            L.trommel('snare', t, 8, {'S': '....X.......X...' if n != 'Tunnel' else '........X.......'}, 104)
        L.trommel('toms', t + 28, 1, {'T': '........xx......', 'M': '..........xx....', 'L': '............xxxx'}, 104)
        if mel:
            L.singe('lead', t, mel, 0, 108, vib=False, legato=1.0)
            if i > 3:
                L.singe('glas', t, L.zweite(mel, akk, -1), 1, 96, vib=False)
        else:                                             # Glasklavier deutet das Thema an
            L.singe('glas', t, [x for x in a if x[1] >= 1], 0 if i == 0 else 1, 100, vib=False)
    return schliesse(L)


def m2():
    """TRANCE, 136 BPM, h-Moll. Breite helle Synthesizer, laufende Akkordbrechungen, Bass zwischen den Schlägen, zwei große Steigerungen"""
    L = neu('m2', 136, 59, 1.8)
    P = lambda t: synth.pumpe(L, t, .6)
    L.spur('kick', 0, vol=5, raum=0, ton=synth.maschine, streu=0)
    L.spur('takt', 0, vol=-2, raum=.1, ton=synth.maschine, streu=0)
    L.spur('anlauf', 0, vol=-7, raum=.3, ton=synth.maschine, streu=0)
    L.spur('bass', 0, vol=5, raum=0, ton=synth.bass, streu=0, fx=lambda x: eq(x, 'lp', 1800))
    L.spur('perlen', 0, vol=0, pan=.15, raum=.25, ton=synth.zupf, streu=0, fx=kette(echo(60 / 136 * .75, .5, .4), P(.5)))
    L.spur('flaeche', 0, vol=-1, raum=.5, ton=synth.flaeche, streu=0, breit=.4, fx=P(.75))
    L.spur('lead', 0, vol=1, raum=.3, ton=synth.leit, streu=0, breit=.2, fx=kette(echo(60 / 136 * .75, .45, .3), P(.4)))
    hook = SMOLL("""5':3 5':3 3':2 4':3 3':3 2':2 | 3':3 3':3 1':2 2':3 1':3 6:2 | 5':3 5':3 3':2 7':3 5':3 4':2 | 4':3 4':3 2':2 7:3 2':3 4':2 |
                    5':3 5':3 3':2 4':3 3':3 2':2 | 3':3 3':3 1':2 6':3 5':3 3':2 | 5':3 5':3 3':2 7':3 5':3 4':2 | 4':3 2':3 7:2 2':8""")
    weit = SMOLL("5':12 3':4 | 6':8 5':4 3':4 | 7':12 5':4 | 4':8 2':8 | 5':12 1'':4 | 6':8 3':8 | 7':8 5':8 | 4':8 7':8")
    A = akkorde('Im bVI bIII bVII Im bVI bIII bVII')
    for i, n in enumerate(('Lauf', 'Aufbau', 'Höhe', 'Höhe', 'Wolken', 'Aufbau', 'Höhe', 'Höhe')):
        t = teil(L, n, 8)
        k, h = L.spuren['kick'], L.spuren['takt']
        for q in range(32):
            if n in ('Lauf', 'Höhe') or (n == 'Aufbau' and q < 28):
                k.n(t + q, .2, 36, 112)
            if n != 'Wolken':
                h.n(t + q + .5, .2, 46, 92)
                if n == 'Höhe' and q % 2:
                    h.n(t + q, .2, 39, 104)
                for u in (.25, .75):
                    h.n(t + q + u, .05, 42, 66)
        if n == 'Aufbau':                                 # Wirbel wird doppelt so schnell
            for q in range(16):
                h.n(t + 16 + q * .5, .1, 38, 56 + q * 2)
            for q in range(32):
                h.n(t + 24 + q * .25, .1, 38, 70 + q)
            L.spuren['anlauf'].n(t + 28, 1.9, 45, 110)
        if n != 'Wolken':
            L.bass('bass', t, A, '..1...1...1...1.' if n != 'Höhe' else '.111.111.111.118', 108, laenge=.2)
        L.zupfen('perlen', t, A, [0, 1, 2, 3, 1, 2, 3, 4] if n != 'Höhe' else [4, 2, 3, 1], 62, 90, 96 if n != 'Höhe' else 84, .25, .2)
        if n != 'Lauf':
            L.flaeche('flaeche', t, A, 54, 74, 92)
        if n == 'Höhe':
            L.spuren['takt'].n(t, 2, 49, 100)
            L.singe('lead', t, hook, 0, 108, vib=False, legato=.8)
            if i in (3, 7):
                L.singe('lead', t, L.zweite(hook, A, -1), 0, 88, vib=False, legato=.8)
        elif n == 'Wolken':
            L.singe('lead', t, weit, -1, 104, vib=False, legato=1.0)
    return schliesse(L)


def m3():
    """PIANO-RAVE, 130 BPM, d-Moll mit hellem Durakkord. Hüpfendes Klavier, gebrochener Takt, tiefer Synthesizerbass und ein freches Riff"""
    L = neu('m3', 130, 62, 1.0)
    P = lambda t: synth.pumpe(L, t, .5)
    L.spur('kick', 0, vol=4, raum=0, ton=synth.maschine, streu=0)
    L.spur('bruch', 16, vol=3, raum=.1, trommel=True, streu=.002, fx=lambda x: eq(druck(x, -18, 5, .003, .06), 'hoch', 5000, 3))
    L.spur('takt', 0, vol=3, raum=.1, ton=synth.maschine, streu=0)
    L.spur('bass', 0, vol=6, raum=0, ton=synth.bass, streu=0, fx=kette(saettigung(2), lambda x: eq(x, 'tief', 70, 3)))
    L.spur('klavier', 1, vol=2, pan=-.1, raum=.2, breit=.3, fx=kette(heller(3000, 4), lambda x: druck(x, -18, 4)))
    L.spur('riff', 0, vol=2, raum=.15, ton=synth.leit, streu=0, fx=kette(echo(60 / 130 * .75, .35, .25), P(.3)))
    L.spur('weich', 0, vol=-4, raum=.4, ton=synth.flaeche, streu=0, breit=.4, fx=P(.6))
    L.spur('glocken', 0, vol=-4, pan=.35, raum=.3, ton=synth.zupf, streu=0, fx=echo(60 / 130 * .75, .5, .4))
    r = SMOLL("""1':2 1' 3' - 1':2 5 7:2 1':2 3':2 4':2 | 3':2 3' 5' - 3':2 7 1':2 3':2 5':2 7':2 | 4':2 4' 2' - 4':2 7 2':2 4':2 5':2 4':2 | 4':2 4' #6' - 4':2 1' 4':2 #6':2 1'':2 #6':2 |
                 1':2 1' 3' - 1':2 5 7:2 1':2 3':2 4':2 | 3':2 3' 5' - 3':2 7 1':2 3':2 5':2 7':2 | 4':2 4' 2' - 4':2 7 2':2 4':2 5':2 7':2 | #6':4 4':4 1':4 -:4""")
    w = SMOLL("5':8 3':4 1':4 | 3':8 5':8 | 4':8 2':4 7:4 | 1':12 -:4 | 5':8 7':4 5':4 | 3':8 7':8 | 4':8 5':4 4':4 | #6':12 -:4")
    A = akkorde('Im bIII bVII IV Im bIII bVII IV')
    for i, n in enumerate(('Klavier', 'Riff', 'Riff', 'Sterne', 'Klavier', 'Riff', 'Riff')):
        t = teil(L, n, 8)
        L.trommel('bruch', t, 8, {'K': 'x.x.......x..x..', 'S': '....X..o.o..X..o', 'H': 'x.x.x.x.x.x.x.x.'} if n != 'Sterne' else {'S': '....o.......o...', 'H': 'x.x.x.x.x.x.x.x.'}, 102, {'K': 'x.x...x...x.....', 'S': '....X..x.xx.x.xx'})
        for q in range(32):
            if n == 'Riff' or (n == 'Klavier' and q % 2 == 0):
                L.spuren['kick'].n(t + q, .2, 36, 110)
            if n == 'Riff':
                L.spuren['takt'].n(t + q + .5, .2, 46, 92)
        L.spuren['takt'].n(t, 2, 49, 96)
        L.bass('bass', t, A, '1..1..1...1.1...' if n != 'Sterne' else '1...............', 108, laenge=.3 if n != 'Sterne' else 3.5)
        L.schlag('klavier', t, A, 'x..x..x.x..x..x.' if n != 'Sterne' else 'x.......x.......', 57, 79, 108 if n != 'Riff' else 92, .2 if n != 'Sterne' else 1.8, 5, .003)
        if n == 'Riff':
            L.singe('riff', t, r, 0, 106, vib=False, legato=.75)
            if i in (2, 6):
                L.singe('glocken', t, w, 0, 96, vib=False); L.flaeche('weich', t, A, 57, 77, 84)
        elif n == 'Sterne':
            L.singe('glocken', t, w, 0, 106, vib=False); L.flaeche('weich', t, A, 57, 77, 92)
            L.zupfen('glocken', t, A, [0, 2, 1, 3], 69, 93, 66, .25, .2)
    return schliesse(L)


def m4():
    """REGENBOGEN-SYNTH, 138 BPM, D-Dur. Schnell und hell: durchlaufende Sechzehntel, treibender Beat, rollender Bass, hohes Funkeln und eine strahlende Hauptstimme"""
    L = neu('m4', 138, 62, 1.5)
    P = lambda t: synth.pumpe(L, t, .55)
    L.spur('kick', 0, vol=6, raum=0, ton=synth.maschine, streu=0)
    L.spur('takt', 0, vol=3, raum=.12, ton=synth.maschine, streu=0)
    L.spur('anlauf', 0, vol=-8, raum=.3, ton=synth.maschine, streu=0)
    L.spur('snare', 16, vol=0, raum=.45, trommel=True, streu=.001, breit=.3)
    L.spur('bass', 0, vol=6, raum=0, ton=synth.bass, streu=0, fx=kette(saettigung(2), P(.6)))
    L.spur('lauf', 0, vol=0, pan=-.15, raum=.2, ton=synth.zupf, streu=0, fx=kette(echo(60 / 138 * .75, .4, .35, 6000), P(.35)))
    L.spur('funkeln', 9, vol=-3, pan=.35, raum=.5, fx=echo(60 / 138 * .75, .55, .5, 9000))
    L.spur('flaeche', 0, vol=-2, raum=.4, ton=synth.flaeche, streu=0, breit=.4, fx=P(.7))
    L.spur('lead', 0, vol=2, raum=.25, ton=synth.leit, streu=0, breit=.2, fx=kette(echo(60 / 138 * .75, .4, .28, 5000), P(.3)))
    a = SECH("""3':3 6':3 5':2 3':2 1' 3' 5':4 | 4':3 1'':3 6':2 4':2 1' 4' 6':4 | 5':3 1'':3 7':2 5':2 3' 5' 1'':4 | 2':3 5':3 7':2 5':2 4' 2' 5':4 |
                3':3 6':3 5':2 3':2 1' 3' 5':4 | 4':3 1'':3 6':2 4':2 6':2 1'':4 | 1'':3 5':3 3':2 5':4 3':4 | 2':4 4':4 5':8""")
    b = SECH("6':8 4':4 1':4 | 5':8 2':8 | 3':6 5':2 1'':8 | 6':12 5':4 | 4':8 6':4 1'':4 | 7':8 5':8 | 1'':16 | -:8 5':4 3':4")
    A, B = akkorde('VIm IV I V VIm IV I V'), akkorde('IV V I VIm IV V I I')
    for i, (n, mel, akk) in enumerate((('Start', None, A), ('Regenbogen', a, A), ('Himmel', b, B), ('Regenbogen', a, A), ('Funken', None, B), ('Regenbogen', a, A), ('Himmel', b, B), ('Regenbogen', a, A))):
        t = teil(L, n, 8)
        k, h = L.spuren['kick'], L.spuren['takt']
        for q in range(32):
            if n != 'Funken' or 16 <= q < 28:
                k.n(t + q, .2, 36, 112)
            h.n(t + q + .5, .2, 46, 96)
            for u in (0, .25, .75):
                h.n(t + q + u, .05, 42, 70)
            if q % 2 and n != 'Funken':
                h.n(t + q, .2, 39, 100)
        if mel:
            L.trommel('snare', t, 8, {'S': '....x.......x...'}, 104, {'S': '....x...x.x.xxxx'})
            h.n(t, 2, 49, 100)
        if n == 'Funken':
            for q in range(16):
                h.n(t + 28 + q * .25, .1, 38, 70 + 2 * q)
            L.spuren['anlauf'].n(t + 28, 1.9, 45, 110)
        L.bass('bass', t, akk, '1.11811.1.118.11' if n != 'Funken' else '1.......1.......', 108, laenge=.2)
        L.zupfen('lauf', t, akk, [0, 2, 4, 2, 1, 3, 5, 3] if mel is None else [0, 1, 2, 3, 4, 3, 2, 1], 62, 86, 100 if mel is None else 84, .25, .2)
        L.zupfen('funkeln', t, akk, [5, None, None, 3, None, None, 4, None, None, 6, None, None, 2, None, 4, None], 81, 105, 96, .25, .3)
        if n != 'Start':
            L.flaeche('flaeche', t, akk, 57, 78, 92)
        if mel:
            L.singe('lead', t, mel, 0, 108, vib=False, legato=.85 if n == 'Regenbogen' else 1.0)
            if i > 4:
                L.singe('lead', t, L.zweite(mel, akk, -1), 0, 86, vib=False, legato=.85)
    return schliesse(L)


RAUSCH = 9.5                                             # Pegel des Helmklangs im Menülied


def rausch(p, l, v):
    """Halber Takt Nummer p aus dem Helmklang, mit winziger Blende an den Schnittstellen"""
    import wave
    w = wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regenbogen_rausch.wav'))
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768
    halb, n = 2 * 60 / 137 * SR, int(.002 * SR)
    a, e = int(round(p * halb)), int(round((p + 1) * halb))
    y = x[a:e + n].copy()
    y[-n:] *= np.linspace(1, 0, n)[:, None]
    if p:
        y[:n] *= np.linspace(0, 1, n)[:, None]
    return y


def m5():
    """REGENBOGEN-RAUSCH, LANGE FASSUNG FÜRS MENÜ, 137 BPM, D-Dur. Der Helmklang selbst (regenbogen_rausch.wav, vier Takte) ist der Kern.
    Darüber kommt eine eigene Melodie; Mittelteil und Atempause spielen nachgebaute Klänge in gleicher Art"""
    L = neu('m5', 137, 62, 1.3)
    P = lambda t: synth.pumpe(L, t, .55)
    takt = 60 / 137
    L.spur('kick', 0, vol=8, raum=0, ton=synth.maschine, streu=0)
    L.spur('takt', 0, vol=3, raum=.1, ton=synth.maschine, streu=0)
    L.spur('klatsch', 0, vol=0, raum=.3, ton=synth.maschine, streu=0)
    L.spur('anlauf', 0, vol=-8, raum=.3, ton=synth.maschine, streu=0)
    L.spur('bass', 0, vol=8, raum=0, ton=synth.bass, streu=0, fx=kette(saettigung(1.8), lambda x: eq(x, 'lp', 2600)))
    L.spur('fall', 0, vol=0, pan=-.1, raum=.2, ton=synth.zupf, streu=0, fx=kette(echo(takt * .75, .35, .3, 7000), P(.3)))
    L.spur('fall2', 0, vol=-5, pan=.4, raum=.35, ton=synth.zupf, streu=0, fx=lambda x: eq(x, 'hp', 900))
    L.spur('funkeln', 9, vol=-4, pan=.3, raum=.5, fx=echo(takt * .75, .55, .5, 11000))
    L.spur('flaeche', 0, vol=-3, raum=.35, ton=synth.flaeche, streu=0, breit=.4, fx=kette(lambda x: eq(x, 'hp', 220), P(.75)))
    L.spur('lead', 0, vol=1.5, raum=.22, ton=synth.leit, streu=0, breit=.2, fx=kette(lambda x: eq(x, 'hoch', 5000, 3), echo(takt * .75, .4, .25, 7000), P(.25)))
    L.spur('rausch', 0, vol=RAUSCH, raum=0, ton=rausch, streu=0)
    a = SECH("""3':3 5':3 1'':4 7':2 5':4 | 6':3 5':3 3':4 1':2 3':4 | 4':3 6':3 1'':4 6':2 5':4 | 5':3 4':3 2':6 5:2 1':2 |
                3':3 5':3 1'':4 2'':2 1'':4 | 1'':3 7':3 6':4 5':2 3':4 | 4':3 6':3 1'':6 6':2 1'':2 | 7':3 5':3 2':4 5':2 7':4""")
    b = SECH("1'':8 6':4 4':4 | 7':8 5':8 | 1'':6 7':2 6':4 3':4 | 5':12 3':4 | 4':4 6':4 1'':8 | 7':4 2'':4 7':8 | 1'':16 | 2'':4 7':4 5':8")
    A, B = akkorde('Imaj7 VIm7 IVmaj7 V Imaj7 VIm7 IVmaj7 V'), akkorde('IVmaj7 V VIm7 Imaj7 IVmaj7 V Imaj7 V')
    for i, (n, mel, akk) in enumerate((('Rausch', None, A), ('Regenbogen', a, A), ('Himmel', b, B), ('Regenbogen', a, A), ('Atem', None, B), ('Rausch', None, A), ('Regenbogen', a, A),
                                       ('Himmel', b, B), ('Regenbogen', a, A))):
        t = teil(L, n, 8)
        if mel:
            L.singe('lead', t, mel, 0, 108, vib=False, legato=.85 if n == 'Regenbogen' else 1.0)
            if i > 5:
                L.singe('lead', t, L.zweite(mel, akk, -1), 0, 84, vib=False, legato=.85)
        if mel or i == 5:
            L.zupfen('funkeln', t, akk, [4, None, None, 2, None, None, 5, None, None, 3, None, None, 1, None, 4, None], 85, 109, 98, .25, .3)
        if n in ('Rausch', 'Regenbogen'):                 # das Original, zweimal vier Takte; der Einschalteffekt nur am Anfang
            for x in range(16):
                L.spuren['rausch'].n(t + 2 * x, 2, 0 if x == 0 else 1 if x == 8 else x % 8, 100)
            if mel:
                L.flaeche('flaeche', t, akk, 57, 78, 92)
            continue
        k, h = L.spuren['kick'], L.spuren['takt']
        for q in range(32):
            if n != 'Atem' or 16 <= q < 28:
                k.n(t + q, .2, 36, 114)
            h.n(t + q + .5, .2, 46, 104)
            for u in (.25, .75):
                h.n(t + q + u, .05, 42, 74)
            if q % 2 and n != 'Atem':
                L.spuren['klatsch'].n(t + q, .2, 39, 106); L.spuren['klatsch'].n(t + q, .2, 38, 84)
        h.n(t, 2, 49, 104)
        if n == 'Atem':
            for q in range(16):
                L.spuren['klatsch'].n(t + 28 + q * .25, .1, 38, 70 + 2 * q)
            L.spuren['anlauf'].n(t + 28, 1.9, 45, 110)
            L.bass('bass', t, akk, '1...............', 104, laenge=3.4)
        else:
            s = L.spuren['bass']                          # drei Sechzehntel zwischen den Bassdrums, letzter Ton springt manchmal
            for a_, d, _, _, bs in akk:
                g = tief(L, bs, 31)
                for q in range(int(d)):
                    for w, u in enumerate((.25, .5, .75)):
                        s.n(t + a_ + q + u, .2, g + (12 if q == 3 and w == 2 else 0), 110 - 4 * (w == 1))
        lage = 69 if n != 'Himmel' else 66                # fallende Läufe
        L.zupfen('fall', t, akk, [3, 2, 1, 0] if i % 2 else [4, 3, 2, 1, 3, 2, 1, 0], lage, lage + 19, 104 if mel is None else 86, .25, .2)
        L.zupfen('fall2', t, akk, [None, 3, None, 1, None, 2, None, 0], 81, 97, 96, .25, .2)
        L.flaeche('flaeche', t, akk, 57, 78, 92)
    return schliesse(L)


LIEDER = {'hamburg': hamburg, 'hamburg2': hamburg2, 'hamburg3': hamburg3, 'berlin': berlin, 'berlin2': berlin2, 'berlin3': berlin3, 'bayern': bayern, 'bayern2': bayern2, 'bayern3': bayern3, 'nrw': nrw, 'nrw2': nrw2, 'nrw3': nrw3, 'bw': bw, 'bw2': bw2, 'bw3': bw3, 'he': he, 'he2': he2, 'he3': he3, 'sn': sn, 'sn2': sn2, 'sn3': sn3, 'ni': ni, 'ni2': ni2, 'ni3': ni3, 'ni4': ni4,
          'sh': sh, 'sh2': sh2, 'sh3': sh3,
          'm1': m1, 'm2': m2, 'm3': m3, 'm4': m4, 'm5': m5}


BAND = (30, 80, 160, 320, 640, 1250, 2500, 5000, 10000, 18000)
ZIEL = (-8.7, -6.1, -8.2, -9.0, -9.5, -10.7, -13.9, -18.6, -24.0)     # übliche Verteilung der Energie auf diese Bereiche in dB


KLANG = {'m5': (.6, 6, (-4, -6, -11, -14, -15, -16, -18, -17, -17))}   # eigenes Klangziel (Helmklang) statt des allgemeinen: Stärke, Grenze, Ziel


def abstimmen(s, staerke=.35, grenze=2.5, ziel=None):
    """Rückt den Klang sanft an eine warme, ausgewogene Verteilung. Rechnet im Kreis, die Schleife bleibt also nahtlos"""
    f, p = signal.welch(s.mean(1), SR, nperseg=8192)
    ist = np.array([10 * np.log10(p[(f >= a) & (f < b)].sum() / p.sum() + 1e-9) for a, b in zip(BAND, BAND[1:])])
    g = np.clip((np.array(ziel or ZIEL) - ist) * staerke, -grenze, grenze)
    mitte = np.log2([np.sqrt(a * b) for a, b in zip(BAND, BAND[1:])])
    F = np.fft.rfftfreq(len(s), 1 / SR)
    k = 10 ** (np.interp(np.log2(np.maximum(F, 20)), mitte, g) / 20)
    return np.fft.irfft(np.fft.rfft(s, axis=0) * k[:, None], len(s), axis=0)


def meistern(s, ziel=-15.0, klang=()):
    """Klang abstimmen, Lautheit setzen, Spitzen begrenzen; mit Rand gerechnet, damit Anfang und Ende zusammenpassen"""
    import pyloudnorm
    s, rand = abstimmen(s, *klang), SR
    x = np.vstack([s[-rand:], s, s[:rand]])
    for _ in range(3):
        x = begrenze(x * 10 ** ((ziel - pyloudnorm.Meter(SR).integrated_loudness(x)) / 20))
    return x[rand:-rand]


def baue(name, ordner):
    L = LIEDER[name]()
    x, info = mische(L, ziel=-15.0, rt=RAUM.get(name, 1.0))
    ia, ie, n = int(round(L.sek(L.loop) * SR)), int(round(L.sek(L.ende) * SR)), int(.02 * SR)
    w = np.linspace(0, 1, n)[:, None]
    x[ie - n:ie] = x[ie - n:ie] * (1 - w) + x[ia - n:ia] * w           # beide Stellen sind dieselbe Musik
    s = meistern(x[ia:ie], klang=KLANG.get(name, ()))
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
