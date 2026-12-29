"""Die neue Streckenmusik: fröhlicher Arcade-Funk in Dur nach Eriks Vorlage vom 29.12.2026.

Feste Band für alle Strecken: Slap-Bass, trockenes Funk-Schlagzeug, helle Bläserstöße, leise Synthesizer. Jede Strecke
hat ein eigenes Tempo, ein eigenes Hauptinstrument und eigene Farben. Aufbau A-B-A-C zu je 16 Takten, ohne Vorspiel
und ohne Ausblenden. Alle Melodien sind eigene Kompositionen.

Aufruf: python3 kart.py <lied> <ordner> schreibt <lied>.wav (genau eine Schleife, fürs Spiel, so laut wie die übrige Musik) und <lied>.mp3 (Hörprobe)
"""
import sys
from band import *
import synth
from synth import echo
from lieder import powern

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


# ---------------------------------------------------------------- Gemeinsamer Aufbau der übrigen Strecken
GROOVE = {                                               # A leicht und federnd, B voll, C erst luftig; Bass, Funkgitarre, Bläser, Begleitfarbe, Klatschen
    'beat': {'K': 'x..x..x...x.....', 'S': '....X..-.-..X..-', 'H': 'x-o-x-o-x-o-x-o-'},
    'voll': {'K': 'x..x..x.x..x..x.', 'S': '....X..-....X.-o', 'O': '..o...o...o...o.', 'H': 'x...x...x...x...'},
    'luft': {'K': 'x.....x...x.....', 'X': '....x.......x..o', 'H': 'x-xox-xox-xox-xo'},
    'f1': {'K': 'x..x..x.........', 'S': '....X...x-xxxoxX', 'H': 'x-o-x-o-........'},
    'f2': {'K': 'x...x...x...x...', 'S': 'x.xxx.xxxx......', 'T': '..........xx....', 'L': '............xx..', 'F': '..............xx'},
    'bassA': '1..g8.1..g.8.58a', 'bassB': '1.8.1.8.1.8.158a', 'bassC': '1.g8.g1.8.g17.8a',
    'funkA': 'x-.-..ux.-x-..u-', 'funkB': 'x.-x..x.-.x..x-u',
    'stossA': '................' '..........x..x..', 'stossA2': '......x.........' '..........x..x..', 'stossB': 'x..x............' 'x..x......x.x...',
    'farbeA': '..x-..x-..x-..xo', 'farbeB': 'x.-xx.-xx.-xx.-x', 'farbeL': (67, 84, 3),
    'klatschA': {'A': 'o.-.x.-.o.-.x.-.'}, 'klatschB': {'E': '....x.......x...', 'A': 'o-x-o-x-o-x-o-x-'}, 'klatschC': {'E': '....x.......x.x.', 'W': 'x..o..x...o.x...'},
}


def formteile(kopf, ende1, ende2):
    return ' | '.join((kopf, ende1, kopf, ende2))


def gegenstimme(akk, unten, oben):
    """Ruhige Gegenstimme in Halben aus Akkordtönen, die sich in kleinen Schritten bewegt"""
    out, alt, auf = [], (unten + oben) // 2, 1
    for a, d, _, toene, _ in akk:
        for q in range(int(d // 2)):
            c = [p for p in range(unten, oben + 1) if p % 12 in {x % 12 for x in toene} and p != alt]
            z = [p for p in c if (p - alt) * auf > 0] or c
            neu = min(z, key=lambda p: abs(p - alt))
            auf = -auf if neu >= oben - 2 or neu <= unten + 2 else auf
            out.append([a + 2.0 * q, 2.0, neu, {'kurz': False, 'stark': False, 'vor': False}])
            alt = neu
    return out


def strecke(name, bpm, ton, haupt, zwei, farbe, a, b, c, A, B, C, groove={}, okt=0, okt2=0, laut=0, extra=None, vorher=None, swing=0.0):
    """haupt, zwei, farbe: Instrumente (Hauptmelodie, Antworten und zweite Stimme, gezupfte oder geschlagene Begleitung)"""
    L, G = band(name, bpm, ton, swing=swing), {**GROOVE, **groove}
    if vorher:
        vorher(L)
    fein = lambda k: {'raum': .16, **k}
    L.spur('haupt', **fein(haupt)); L.spur('zwei', **fein(zwei)); L.spur('farbe', **{'streu': .003, **fein(farbe)})
    L.spur('unter', **fein({**haupt, 'vol': -6.5, 'pan': -.35}))
    a, b, c = melodie(formteile(*a)), melodie(formteile(*b)), melodie(c)
    A, B, C = akkorde(formteile(*A)), akkorde(formteile(*B)), akkorde(C)
    for n, x, h in (('A', a, A), ('B', b, B), ('C', c, C)):
        assert len(h) and h[-1][0] + h[-1][1] == 64 and x[-1][0] < 64, (name, n, h[-1])
        pruefe(name + ' ' + n, x, h)
    vib = haupt.get('ausdruck', False)
    u, o, st = G['farbeL']
    L.pos, orte = VOR * 4.0, {}

    def acht(t, akk, k, muster, bass, funk, fuell, v=100):
        h = [(x[0] - k * 32, *x[1:]) for x in akk if k * 32 <= x[0] < k * 32 + 32]
        t += k * 32
        L.trommel('trommel', t, 8, muster, v, fuell)
        L.spuren['trommel'].n(t, 1, 49 if k == 0 else 57, 104)
        slap(L, t, h, bass, v + 4)
        if funk:
            L.schlag('funk', t, h, funk, 62, 79, 84, .08, 4, .004)
        return t, h

    for teil in ('A1', 'B', 'A2', 'C'):
        t = orte[teil] = L.abschnitt(teil, 16)
        L.loop = t if L.loop is None else L.loop
        if teil[0] == 'A':
            zweit = teil == 'A2'
            for k in (0, 1):
                w, h = acht(t, A, k, G['beat'], G['bassA'], G['funkA'], G['f2'] if k else G['f1'])
                stoss(L, w, h, G['stossA2'] if zweit or k else G['stossA'])
            L.singe('haupt', t, a, okt, 104, vib=vib)
            L.trommel('klatsch', t, 16, G['klatschA'], 80)
            L.schlag('farbe', t, A, G['farbeA'], u, o, 84, .15, st, .005)
            L.flaeche('synth', t, A, 60, 77, 74)
            if zweit:
                L.singe('unter', t, L.zweite(a, A, -1), okt, 90, vib=vib)
                L.singe('zwei', t, gegenstimme(A, 7, 21), okt2, 74)
                L.zupfen('zupf', t, A, [0, 2, 1, 3, 2, 1, 3, 2], 67, 88, 80, .25, .2)
                L.trommel('klatsch', t, 16, {'E': '....x.......x...'}, 88)
        elif teil == 'B':
            for k in (0, 1):
                w, h = acht(t, B, k, G['voll'], G['bassB'], G['funkB'], G['f2'] if k else G['f1'], 104)
                stoss(L, w, h, G['stossB'], 102)
            L.singe('haupt', t, b, okt, 108, vib=vib)
            L.singe('unter', t, L.zweite(b, B, -1), okt, 92, vib=vib)
            L.singe('zwei', t, b, okt2, 86)
            L.flaeche('synth', t, B, 62, 81, 92)
            L.zupfen('zupf', t, B, [0, 1, 2, 3, 2, 1], 67, 91, 86, .25, .2)
            L.schlag('farbe', t, B, G['farbeB'], u, o, 84, .15, st, .005)
            L.trommel('klatsch', t, 16, G['klatschB'], 90)
        else:                                            # Frage und Antwort über Slap-Bass, dann Anlauf zurück zum Anfang
            w, h = acht(t, C, 0, G['luft'], G['bassC'], None, G['f1'])
            L.zupfen('zupf', w, h, [0, 2, 3, 1, 2, 3], 62, 86, 96, .25, .2)
            L.trommel('klatsch', w, 8, G['klatschC'], 84)
            stoss(L, w + 24, h[-2:], '............x.x.' 'x..x..x.........', 100)
            w, h = acht(t, C, 1, G['voll'], G['bassB'], G['funkB'], G['f2'], 104)
            stoss(L, w, [x for x in h if x[0] < 16], 'x.....x.........' '..x...x.........', 100)
            stoss(L, w, [x for x in h if x[0] >= 16], 'x..x..x...x.x...', 106, hoch=True)
            L.flaeche('synth', w, h, 62, 81, 96)
            L.trommel('klatsch', w, 8, G['klatschB'], 90)
            L.schlag('farbe', w, h, G['farbeB'], u, o, 84, .15, st, .005)
            L.singe('haupt', t, [x for x in c if x[0] >= 32 or int(x[0] // 4) % 2 == 0], okt, 106, vib=vib)
            L.singe('zwei', t, [x for x in c if x[0] < 32 and int(x[0] // 4) % 2], okt2, 108)
            L.singe('unter', w, [[x[0] - 32, *x[1:]] for x in L.zweite(c, C, -1) if x[0] >= 32], okt, 92, vib=vib)
    if extra:
        extra(L, orte, A, B, C)
    return schliesse(L)


holz = dict(bank=17, ausdruck=True, breit=-.4)           # Bläser und Streicher, die auf Ausdruck reagieren
glanz = lambda x: eq(eq(x, 'hp', 160), 'glocke', 2700, 3)


# ---------------------------------------------------------------- Hamburg: Landungsbrücken und Alter Elbtunnel
def hamburg2():
    """Anleger und hallender Tunnel, 156 BPM, Es-Dur, Trompete. Leichter Ska-Einschlag, im Tunnel antwortet das Echo"""
    def vorher(L):
        L.spur('tunnel', 56, 17, vol=-7, pan=.3, raum=.8, ausdruck=True, breit=-.2, fx=kette(glanz, echo(60 / 156 * 1.5, .55, .7, 2600)))

    def extra(L, o, A, B, C):
        L.singe('tunnel', o['C'], [x for x in melodie(c) if x[0] < 32], 0, 96)
    c = """6* 6* - 1' 6:2 -:2 | - 3* 5* 6 1':2 -:2 | 4* 4* - 6 4:2 -:2 | - 1'* 6* 4 6:2 -:2 | 5* 5* - 1' 5:2 -:2 | - 3'* 1'* 5 3:2 -:2 | 2* 2* - 5 2:2 -:2 | - 2 5 7 2':3 - |
           6:2 4 6 1':2 4':2 | 2':2 7 2' 5:2 7:2 | 1':2 5 1' 3':2 1':2 | 6:2 3 6 1':2 3':2 | 4':2 3' 1' 6:2 4:2 | 2':2 1' 7 5:2 2':2 | b7:2 2' 4' 2':2 b7:2 | 5 5 7 7 2' 2' 4' 2' """
    return strecke('hamburg2', 156, 63, dict(prog=56, vol=0, pan=-.05, fx=glanz, **holz), dict(prog=66, vol=-4, pan=.3, **holz), dict(prog=18, vol=-9, pan=.5, breit=-.2, fx=saettigung(1.5)),
        ("5* 5* 1':2 7 6 5:2 | 3:3 5 3:2 1:2 | 6* 6* 1':2 7 6 4:2 | 5:3 6 5:2 2:2", "5* 5* 1':2 7 6 5:2 | 3:2 5:2 1':2 2' 3' | 2':2 1' 6 4:2 6:2 | 5:2 7:2 2':3 -", "5* 5* 1':2 7 6 5:2 | 3:2 5:2 1':2 2' 3' | 4':2 2' 7 5:2 7:2 | 1'^:2 5* 5* 1':2 -:2"),
        ("3'^:4 2':2 1':2 | 7:2 1' 7 5:4 | 1'^:4 7:2 6:2 | 5:2 6 5 3:4", "4:2 5 6 1':2 6:2 | 5:2 3 5 1':2 3':2 | 2':3 3' 2':2 6:2 | 7:2 5 6 7:2 2':2", "4:2 5 6 1':2 4':2 | 3':2 1' 5 3:2 5:2 | 2' 3' 4' 2' 7:2 5:2 | 1':3 5 1':2 -:2"),
        c, ('I I IV V', 'I VIm IIm V', 'I VIm V7 I'), ('I V IV I', 'IV I IIm V', 'IV I V7 I'), 'VIm VIm IV IV I I V V IV V I VIm IV V bVII V',
        dict(beat={'K': 'x.......x.x.....', 'S': '....X..-....X..-', 'H': 'x.xox.xox.xox.xo'}, funkA='..x...x...x...x.', funkB='..x-..x-..x-..xu', farbeA='..x...x...x...x.', farbeB='..x...x...x...xx', farbeL=(58, 74, 3),
             bassA='1...5.8.1...5.8a', luft={'K': 'x.........x.....', 'X': '....x..-....x...', 'H': 'x...o.x.x...o.xo'}, bassC='1..g..8.1.g..58a', klatschC={'W': 'o.....x.....o...', 'Q': 'o-o-o-o-o-o-o-o-'}), okt2=-1, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Hamburg: Reeperbahn
def hamburg3():
    """Leuchtreklame und Rock'n'Roll, 168 BPM, A-Dur, E-Gitarre mit Klavier und Saxofon"""
    def vorher(L):
        L.spur('e_git', 27, vol=-9, raum=.05, breit=.6, fx=ampere(24, 4300))

    def extra(L, o, A, B, C):
        for k, h, m in (('A1', A, 'x.x.o.o.x.x.o.o.'), ('A2', A, 'x.x.o.o.x.x.o.o.'), ('B', B, 'x.x.o.o.x.x.o.ox')):
            powern(L, 'e_git', o[k], h, m, .2, 100)
        powern(L, 'e_git', o['C'], C, 'x.x...........x.', .2, 104)
    return strecke('hamburg3', 168, 57, dict(prog=27, vol=1, breit=-.6, fx=kette(ampere(26, 5200, 4), lambda x: eq(x, 'hp', 160))), dict(prog=66, vol=-3, pan=.25, fx=saettigung(1.5), **holz), dict(prog=1, vol=-6, pan=.4, breit=-.1, fx=lambda x: eq(eq(x, 'hp', 200), 'hoch', 4500, 3)),
        ("5:2 6 5 1':2 5:2 | 3 5 6 5 3:2 1:2 | 4:2 6 4 1':2 6:2 | 5 3 b3 3 1:4", "5:2 6 5 1':2 5:2 | 3 5 6 5 3:2 1:2 | 2 2 4 6 5 4 2:2 | 5:2 7 2' 5':2 -:2", "5:2 6 5 1':2 5:2 | 3 5 6 5 b7:2 5:2 | 4' 2' 7 5 4 2 7, 2 | 1:2 1* 1* 1:2 -:2"),
        ("1'^:3 6 1':2 6:2 | 5^:3 3 5:2 3:2 | 1'^:3 6 1':2 2':2 | 3':4 1':4", "1'^:3 6 1':2 6:2 | 5^:3 3 5:2 1':2 | 2':2 #1' 2' #4:2 6:2 | 5:2 7:2 2':2 4':2", "1'^:3 6 1':2 4':2 | 3':2 1' 5 6:2 5:2 | 4' 4' 2' 2' 7 7 5 5 | 1'^:2 b7 6 1':2 -:2"),
        """1* 1* b3 3 5:2 -:2 | - 5 6 b7 1':2 5:2 | 4* 4* 5 6 1':2 -:2 | - 1' b3' 1' 6:2 4:2 | 1'* 1'* b3' 3' 1':2 -:2 | - 3' 1' 6 5:2 3:2 | 2* 4* 5 7 2':2 -:2 | - 2' 4' 2' 7:2 5:2 |
           ~4'^:3 1' 4' 1' 6 1' | 4':2 3' 1' 6:2 4:2 | ~3'^:3 1' 3' 1' 5 1' | 3':2 1' 6 5:2 3:2 | b6 1' b3' 1' b6 1' b3' 1' | b7 2' 4' 2' b7 2' 4' 2' | 5' 4' 2' 7 5' 4' 2' 7 | 5* 5* 6* 6* 7* 7* 2'* 2'* """,
        ('I I IV I', 'I I V7 V', 'I I7 V7 I'), ('IV I IV I', 'IV I II7 V7', 'IV I V7 I'), 'I7 I7 IV7 IV7 I7 I7 V7 V7 IV IV I I bVI bVII V7 V7',
        dict(beat={'K': 'x...x.x.x...x...', 'S': '....X.......X...', 'H': 'x.o.x.o.x.o.x.o.'}, voll={'K': 'x...x.x.x.x.x...', 'S': '....X..-....X..o', 'O': 'o.o.o.o.o.o.o.o.'}, bassA='1.1.8.1.5.5.6.a.', bassB='1.8.1.8.5.8.6.8a', bassC='1.1.....8.g.1.8a', funkA='..x...x...x...x.', funkB='..x-..x-..x-..x-',
             farbeA='x.x.x.x.x.x.x.x.', farbeB='x.xxx.x.x.xxx.x.', farbeL=(64, 81, 3), stossB='x.....x.........' '..x...x...x.x...'), okt2=0, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Berlin: Brandenburger Tor
def berlin():
    """Große Parade an der Spree, 152 BPM, C-Dur, Bläsersatz mit Marschtrommel"""
    def vorher(L):
        L.spur('marsch', 48, vol=-9, raum=.2, trommel=True, breit=.3)
        L.spur('streich', 48, 17, vol=-10, raum=.3, ausdruck=True, breit=.4)

    def extra(L, o, A, B, C):
        for k in ('A1', 'A2', 'B'):
            L.trommel('marsch', o[k], 16, {'S': 'x..-x..-x.--x-xx' if k != 'B' else 'x.--x.--x-xxx-xx'}, 92)
        L.flaeche('streich', o['B'], B, 67, 86, 92); L.flaeche('streich', o['C'], C, 64, 83, 84)
    return strecke('berlin', 152, 60, dict(prog=61, vol=0, breit=0, fx=lambda x: eq(eq(eq(x, 'hp', 150), 'glocke', 2600, 3), 'hoch', 6000, 2), bank=17, ausdruck=True), dict(prog=72, vol=-7, pan=.3, **holz), dict(prog=60, vol=-7, pan=-.4, bank=0, breit=-.2),
        ("1:2 1* 1* 3:2 5:2 | 1':3 7 6:2 5:2 | 4:2 4* 4* 6:2 1':2 | 7:3 6 5:4", "1:2 1* 1* 3:2 5:2 | 1':3 2' 3':2 1':2 | 6:2 1' 6 4:2 2:2 | 5:2 6 7 2':2 -:2", "1:2 1* 1* 3:2 5:2 | 1':3 2' 3':2 1':2 | 4' 3' 2' 1' 7:2 2':2 | 1'^:2 5* 5* 1':2 -:2"),
        ("5:2 3':4 2':2 | 1':2 5:4 3:2 | 6:2 4':4 3':2 | 2':2 7:4 5:2", "5:2 3':4 2':2 | 1':2 6:4 1':2 | 2':2 6:2 4:2 6:2 | 5 6 7 1' 2':2 5:2", "5:2 3':4 5':2 | 4':2 1':4 6:2 | 5:2 2':2 7:2 2':2 | 1':4 1':2 -:2"),
        """6* 6* 6 5 4:2 1:2 | 5* 5* 5 4 3:2 1:2 | 1'* 1'* 1' 7 6:2 4:2 | 3'* 3'* 3' 2' 1':2 5:2 | 2' 2' - 6 4:2 2:2 | 1' 1' - 6 3:2 6:2 | #4 6 1' 6 2':2 1':2 | 7 5 7 2' 4':3 - |
           4':3 3' 1':2 6:2 | 2':3 1' 7:2 5:2 | 7:3 1' 7 5 3:2 | 1':3 2' 1' 6 3:2 | b6:2 1':2 b3':4 | b7:2 2':2 4':4 | 3':2 1' 5 3 5 1' 3' | 2'* 2'* 2' 7 5 5 6 7 """,
        ('I I IV V', 'I VIm IIm V', 'I VIm V7 I'), ('I VIm7 IV V', 'I VIm IIm V', 'I IV V I'), 'IV I IV I IIm VIm II7 V7 IV V IIIm VIm bVI bVII I V7',
        dict(beat={'K': 'x...x...x..xx...', 'S': '....X.......X...', 'H': 'x-o-x-o-x-o-x-o-'}, bassA='1..g5..8.1..5.8a', farbeA='..x...x...x...x.', farbeB='..x...x...x...x.', farbeL=(55, 70, 3)), okt2=1, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Berlin: Alexanderplatz
def berlin2():
    """U-Bahn und Elektro-Funk, 160 BPM, E-Dur, Synthesizer. Gerade Bassdrum, Maschinenklatschen und ratternde Schienen"""
    def vorher(L):
        L.spur('kick', 0, vol=-1, raum=0, ton=synth.maschine, streu=0)
        L.spur('takt', 0, vol=-8, raum=.1, ton=synth.maschine, streu=0)
        L.spur('schiene', 0, vol=-17, pan=-.3, raum=.3, trommel=True, breit=.5)
        L.spuren['zupf'].vol, L.spuren['synth'].vol = -9, -9

    def extra(L, o, A, B, C):
        for k in o:
            L.trommel('kick', o[k], 16, {'K': 'x...x...x...x...'}, 104)
            L.trommel('takt', o[k], 16, {'E': '....x.......x...', 'O': '..o...o...o...o.'}, 96)
        L.trommel('schiene', o['C'], 8, {'N': 'x.x.....x.x.....', 'W': '..-.......-.....'}, 92)
    return strecke('berlin2', 160, 64, dict(prog=0, vol=1.5, raum=.15, ton=synth.leit, fx=kette(lambda x: eq(x, 'hp', 200), echo(60 / 160 * .75, .3, .16))), dict(prog=0, vol=-4, pan=.25, raum=.2, ton=synth.zupf, fx=echo(60 / 160 * .75, .4, .35)), dict(prog=7, vol=-6, pan=-.45, breit=-.3, fx=lambda x: eq(eq(x, 'hp', 200), 'glocke', 1800, 3)),
        ("1' - 1' 5 - 1' 3':2 | 2'* 1'* 5:2 - 3 5:2 | b7 - b7 4 - b7 2':2 | 1'* 6* 4:2 - 4 6:2", "1' - 1' 5 - 1' 3':2 | 2'* 1'* 5:2 - 3 5:2 | 6 - 6 4 6 1' 2':2 | 7* 5* 2:2 - 5 7:2", "1' - 1' 5 - 1' 3':2 | 5'* 3'* 1':2 - 5 1':2 | 4' 3' 2' b7 2':2 4:2 | 1':2 5* 3* 1:2 -:2"),
        ("3':3 2' 1':2 5:2 | 6:3 5 6:4 | 1':3 7 1':2 6:2 | 5:3 6 5:2 2:2", "3':3 2' 1':2 5:2 | 6:3 5 6:2 1':2 | 4:2 6:2 1':2 4':2 | 2':6 -:2", "5':3 3' 1':2 5:2 | 6:3 1' 3':4 | 4':2 2':2 7:2 2':2 | 1':6 -:2"),
        """6* - 6* - 1' 6 3:2 | - 3 6 1' 3':2 1':2 | 4* - 4* - 6 4 1:2 | - 1 4 6 1':2 6:2 | 5* - 5* - 1' 5 3:2 | - 3 5 1' 3':2 5:2 | 2* - 2* - 5 2 7,:2 | - 2 5 7 2':3 - |
           6 4 6 1' 6 1' 4':2 | 7 5 7 2' 7 2' 5':2 | 1' 6 1' 3' 1' 3' 6:2 | 5 3 5 1' 5 1' 3':2 | 4' 1' 6 4 1':2 6:2 | 2' 7 5 2 7:2 5:2 | b7:2 2':2 4':2 2':2 | 7* 7* 2'* 2'* 4' 2' 7 5 """,
        ('I I bVII IV', 'I I IIm V', 'I I bVII I'), ('I VIm IV V', 'I VIm IV V', 'I VIm V7 I'), 'VIm VIm IV IV I I V V IV V VIm I IV V bVII V',
        dict(beat={'S': '....X..-.-..X..-', 'H': 'x-xox-xox-xox-xo'}, voll={'S': '....X..-....X.-o', 'O': '..o...o...o...o.', 'H': 'x-x-x-x-x-x-x-x-'}, bassA='1.g1.8g1.g8.1.8a', bassB='1.8g1.8.1g8.178a', farbeA='x..x..x..x..x-x.', farbeB='x..x..x..x..x-xx', farbeL=(56, 73, 4)), vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Berlin: Olympiastadion
def berlin3():
    """Jubelndes Stadion und Sprint durch den Wald, 164 BPM, B-Dur, Trompete mit Hörnern und klatschenden Rängen"""
    def vorher(L):
        L.spur('raenge', 0, vol=-7, raum=.45, trommel=True, breit=.6, streu=.012)
        L.spur('pauke', 47, vol=-9, raum=.2)

    def extra(L, o, A, B, C):
        for k in ('A1', 'A2'):                           # der Klatschrhythmus der Ränge
            L.trommel('raenge', o[k], 16, {'E': 'x...x...x.x.x...' '..x.x.x.x...x...'}, 100)
        L.trommel('raenge', o['B'], 16, {'E': '....X.......X.x.', 'F': 'x...........o...'}, 98)
        for k, h in (('B', B), ('C', C)):
            for a, d, root, _, _ in h:
                L.spuren['pauke'].n(o[k] + a, .8, 38 + (root + L.key - 38) % 12, 104)
    return strecke('berlin3', 164, 58, dict(prog=56, vol=0, pan=-.05, fx=glanz, **holz), dict(prog=60, vol=-3, pan=.25, raum=.3, bank=17, ausdruck=True, breit=-.2), dict(prog=18, vol=-8, pan=.45, breit=-.2, fx=saettigung(1.6)),
        ("5:2 5* 5* 6:2 5:2 | 1':4 5:2 -:2 | 4:2 4* 4* 5:2 4:2 | 6:4 4:2 -:2", "5:2 5* 5* 6:2 5:2 | 3':4 1':2 6:2 | 2':2 1' 6 4:2 6:2 | 5* 5* 7:2 2':2 -:2", "5:2 5* 5* 6:2 5:2 | 3':4 1':2 5:2 | 7* 7* 2' 7 5:2 7:2 | 1'* 1'* 5:2 1':2 -:2"),
        ("1':2 3':2 5':4 | 4':2 3' 2' 1':2 6:2 | 5:2 1':2 3':4 | 2':2 1' 2' 7:2 5:2", "1':2 3':2 5':4 | 4':2 3' 2' 1':2 4':2 | 3':2 1':2 6:2 1':2 | 2':6 -:2", "6:2 1':2 4':4 | 3':2 2' 1' 5:2 1':2 | 2':2 3' 4' 2':2 7:2 | 1':6 -:2"),
        """3 3 6 3 3 6 1':2 | 1' 6 4 6 1':2 -:2 | 3 3 5 3 3 5 1':2 | 7 5 2 5 7:2 -:2 | 6 6 1' 6 6 1' 3':2 | 4' 1' 6 1' 4':2 -:2 | 2 4 6 2 4 6 2':2 | 7 2' 5 7 2':2 -:2 |
           1':3 6 1':2 4':2 | 4':3 3' 1':2 6:2 | 5:3 3 5:2 1':2 | 3':3 1' 6:2 1':2 | b6:2 b6* 1'* b3':4 | b7:2 b7* 2'* 4':4 | 5':2 3':2 1':2 5:2 | 5* 5* 7* 7* 2'* 2'* 4'* 2'* """,
        ('I I IV IV', 'I VIm IIm V', 'I I V I'), ('I IV I V', 'I IV VIm V', 'IV I V7 I'), 'VIm IV I V VIm IV IIm V IV IV I VIm bVI bVII I V',
        dict(voll={'K': 'x..x..x.x...x.x.', 'S': '....X.......X..o', 'O': 'o...o...o...o...'}, luft={'K': 'x.....x.x.....x.', 'X': '....x.......x...', 'F': 'x..x..x.x..x..x.', 'H': '..o...o...o...o.'}, stossA='................' '..............x.', stossA2='..........x.x...' '..............x.', klatschA={'A': '..o...o...o...o.'},
             farbeA='x.....x.....x...', farbeB='x..x..x.x..x..x.', farbeL=(58, 74, 3)), okt2=0, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Bayern: Schloss Neuschwanstein
def bayern():
    """Märchenschloss in den Bergen, 148 BPM, A-Dur, Flöte mit Harfe und Celesta"""
    def vorher(L):
        L.spur('harfe', 46, vol=-8, pan=-.4, raum=.3, breit=.2)
        L.spur('streich', 48, 17, vol=-9, raum=.35, ausdruck=True, breit=.4)

    def extra(L, o, A, B, C):
        for k, h in (('A1', A), ('A2', A), ('C', C)):
            L.zupfen('harfe', o[k], h, [0, 1, 2, 3, 4, 3, 2, 1], 57, 81, 80, .5, .6)
        L.flaeche('streich', o['B'], B, 60, 79, 92); L.flaeche('streich', o['C'], C, 60, 79, 84)
        for k in o:                                      # Harfenlauf in jeden Abschnitt hinein
            for i, s in enumerate((0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19)):
                L.spuren['harfe'].n(o[k] + 62.5 + i * .125, .5, 57 + s, 70 + 2 * i)
    return strecke('bayern', 148, 69, dict(prog=73, vol=.5, pan=0, raum=.22, fx=lambda x: eq(x, 'glocke', 2800, 2), **holz), dict(prog=60, vol=-4, pan=-.2, raum=.3, bank=17, ausdruck=True, breit=-.2), dict(prog=8, vol=-8, pan=.4, raum=.25, breit=-.2),
        ("5:2 1' 2' 3':2 5':2 | 4' 3' 2' 1' 7:2 5:2 | 6:2 7 1' 2':2 4':2 | 3' 2' 1' 7 5:4", "5:2 1' 2' 3':2 5':2 | 6' 5' 4' 3' 1':2 6:2 | 2':2 3' 2' 1' 7 6 1' | 7:2 2':2 5':2 -:2", "5:2 1' 2' 3':2 5':2 | 6' 5' 4' 3' 1':2 4':2 | 3' 2' 1' 7 2':2 7:2 | 1':3 5 1':2 -:2"),
        ("3':4 1':2 3':2 | 5':3 4' 3':2 2':2 | 4':4 2':2 4':2 | 6':3 5' 4':2 3':2", "5':4 3':2 1':2 | 4':2 3' 2' 1':2 6:2 | 2':2 6:2 1':2 2':2 | 7:4 5:2 -:2", "5':4 1':2 3':2 | 6':2 5' 4' 1':2 4':2 | 3' 4' 3' 2' 7:2 2':2 | 1':6 -:2"),
        """1':3 7 6:4 | 7 5 7 2' 3':2 7:2 | 6:3 5 4:4 | 5 3 5 1' 5:4 | 4':3 3' 2':4 | 3' 1' 3' 1' 6:4 | 4 6 1' 4' 6':2 4':2 | 5' 4' 2' 7 5:3 - |
           b6:2 1':2 b3':2 1':2 | b7:2 2':2 4':2 2':2 | 5':3 3' 1' 3' 5':2 | 3':3 1' 5 1' 3':2 | 4' 2' 6 2' 4' 2' 6 2' | 6' 4' 2' 4' 6' 4' 2' 4' | 5' 4' 2' 7 5' 4' 2' 7 | 5 5 6 6 7 7 2' 2' """,
        ('I V IIm I', 'I IV IIm V', 'I IV V I'), ('I IIIm IIm IV', 'I IV IIm V', 'I IV V I'), 'VIm IIIm IV I IIm VIm IV V bVI bVII I I IIm IIm V7 V7',
        dict(farbeA='x...x...x...x...', farbeB='x.x.x.x.x.x.x.x.', farbeL=(76, 96, 2), klatschA={'A': 'o.-.x.-.o.-.x.-.'}), okt2=-1, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Bayern: Volksfest
def bayern2():
    """Volksfest mit Humtata, 158 BPM, F-Dur, Klarinette mit Tuba und Akkordeon"""
    def vorher(L):
        L.spur('tuba', 58, 17, vol=-4, raum=.08, ausdruck=True, breit=-.5)

    def extra(L, o, A, B, C):
        s = L.spuren['tuba']
        for k, h in (('A1', A), ('B', B), ('A2', A), ('C', C)):
            for a, d, root, _, b in h:
                g = 34 + (b + L.key - 34) % 12
                for q, p in ((0, g), (2, g - 5 if g >= 39 else g + 7)):
                    s.n(o[k] + a + q, .6, p, 104)
                    s.regler += [(o[k] + a + q, 2, 116), (o[k] + a + q + .5, 2, 80)]
    return strecke('bayern2', 158, 65, dict(prog=71, vol=.5, pan=.05, fx=lambda x: eq(eq(x, 'hp', 180), 'glocke', 2500, 3), **holz), dict(prog=57, vol=-4, pan=-.25, **holz), dict(prog=21, vol=-6, pan=.4, breit=-.3),
        ("5 #4 5 3' - 1' 5:2 | 6 #5 6 4' - 1' 6:2 | 7 #6 7 4' - 2' 7:2 | 1' 7 1' 3' 5:4", "5 #4 5 3' - 1' 5:2 | 6 #5 6 4' - 1' 6:2 | 2':2 1' 6 #4:2 6:2 | 5:2 7:2 2':2 -:2", "5 #4 5 3' - 1' 5:2 | 6 #5 6 4' - 1' 6:2 | 7 2' 4' 2' 7 5 6 7 | 1':2 5* 5* 1':2 -:2"),
        ("5':3 5' 5':2 3':2 | 1':4 5:2 1':2 | 4':3 4' 4':2 2':2 | 7:4 5:2 7:2", "2':3 2' 2':2 4':2 | 3':2 1':2 5:2 1':2 | 6:3 7 1':2 #4:2 | 5:6 -:2", "4':3 4' 6':2 4':2 | 3':3 3' 5':2 3':2 | 2' 3' 4' 2' 7:2 5:2 | 1':3 5 1':2 -:2"),
        """1' 7 1' 3' 5' 3' 1' 5 | 2' #1' 2' 4' 5' 4' 2' 7 | 7 #6 7 2' 4' 2' 7 5 | 1' 3' 5 1' 3:2 -:2 | 3' #2' 3' 5' 1'' 5' 3' 1' | 4' 3' 4' 6' 4' 1' 6:2 | #4 6 1' 2' #4' 2' 1' 6 | 7 2' 5 7 2':2 -:2 |
           1':3 1' 4':2 6:2 | 1':3 1' 6:2 4:2 | 5:3 5 1':2 3':2 | 6:2 #1' 3' 6':2 3':2 | 2':2 #4':2 6':2 #4':2 | 2' 1' 6 #4 6:2 1':2 | 7 2' 4' 2' 7 2' 4' 2' | 5* 5* 6* 6* 7* 7* 2'* 2'* """,
        ('I IV V7 I', 'I IV II7 V', 'I IV V7 I'), ('I I V7 V', 'V7 I II7 V', 'IV I V7 I'), 'I V7 V7 I I IV II7 V7 IV IV I VI7 II7 II7 V7 V7',
        dict(beat={'K': 'x.......x.......', 'S': '....X..-....X..-', 'H': 'x.o.x.o.x.o.x.o.'}, voll={'K': 'x.....x.x.....x.', 'S': '....X..-....X.-o', 'O': '..o...o...o...o.', 'H': 'x...x...x...x...'}, bassA='1..g8..g5..g8..a', bassB='1..g8.1.5..g8.8a', funkA='....x.......x...', funkB='....x.-.....x.-u',
             farbeA='....x.......x...', farbeB='..x.x.x...x.x.x.', farbeL=(60, 77, 4), klatschB={'E': '....x.......x...', 'A': 'o-o-o-o-o-o-o-o-', 'W': '..o...o...o...o.'}), okt2=-1, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Bayern: Zugspitze
def bayern3():
    """Eisiger Gipfel mit funkelnden Glocken, 166 BPM, E-Dur, Glockenspiel. Marimba verdoppelt es leise, damit es trägt"""
    def vorher(L):
        L.spur('schelle', 0, vol=-11, pan=-.2, raum=.3, trommel=True, breit=.4)
        L.spur('marimba', 12, vol=-1.5, pan=.1, raum=.15, breit=-.2)
        L.spuren['synth'].vol = -8.5

    def extra(L, o, A, B, C):
        for k in o:
            L.trommel('schelle', o[k], 16, {'A': 'x.o.x.o.x.o.x.o.'}, 92)
        for t, l, p, v in list(L.spuren['haupt'].noten):
            L.spuren['marimba'].n(t, l, p - 12, v)
    return strecke('bayern3', 166, 64, dict(prog=9, vol=1.5, pan=-.05, raum=.22, breit=-.3, fx=lambda x: eq(x, 'hoch', 4500, -6)), dict(prog=73, vol=-4, pan=.25, raum=.25, **holz), dict(prog=45, vol=-7, pan=-.4, raum=.2, breit=.1),
        ("1' 5 3 5 1' 5 3':2 | 2' 5 4 5 2' 5 4':2 | 3' 1' 5 1' 3' 1' 5':2 | 4':2 3' 1' 6:4", "1' 5 3 5 1' 5 3':2 | 2' 5 4 5 2' 5 4':2 | 3' 1' 6 1' 3':2 6:2 | 7 2' 5' 2' 7:2 -:2", "1' 5 3 5 1' 5 3':2 | 2' 5 4 5 2' 5 4':2 | 6 1' 4' 1' 7 2' 5' 2' | 1'^:2 5 3 1:2 -:2"),
        ("5:3 1' 3':4 | 2':3 1' 5:4 | 6:3 1' 4':4 | 3':3 2' 1':4", "5:3 1' 3':4 | 2':3 3' 5':4 | 4':2 3' 1' 6:2 4:2 | 5:2 7:2 2':4", "6:3 1' 4':4 | 5':3 3' 1':4 | 2':2 3' 4' 2':2 7:2 | 1':6 -:2"),
        """6 1' 3' 1' 6 1' 3':2 | 4 6 1' 6 4 6 1':2 | 3 5 1' 5 3 5 1':2 | 2 5 7 5 2':2 -:2 | 6 1' 3' 6' 3' 1' 6:2 | 4' 1' 6 1' 4':2 6':2 | 5' 3' 1' 3' 5':2 3':2 | 2' 7 5 7 2':2 -:2 |
           b6:2 1':2 b3':2 1':2 | b6' b3' 1' b3' b6':4 | b7:2 2':2 4':2 2':2 | b7' 4' 2' 4' b7':4 | 5':2 3' 1' 5:2 1':2 | 3':2 1' 5 3:2 5:2 | 7 2' 4' 2' 7 2' 4' 2' | 5' 4' 2' 7 5:2 -:2 """,
        ('I V7 I IV', 'I V7 VIm V', 'I V7 IV,V I'), ('I V IV I', 'I V IV V', 'IV I V7 I'), 'VIm IV I V VIm IV I V bVI bVI bVII bVII I I V7 V7',
        dict(beat={'K': 'x.....x...x.....', 'S': '....X.......X..-', 'H': 'x-o-x-o-x-o-x-o-'}, bassA='1..g8...1.g.8.8a', farbeA='x.x...x.x.x...x.', farbeB='x.x.x.x.x.x.x.x.', farbeL=(64, 81, 3), klatschA={'G': 'o-o-o-o-o-o-o-o-'}), okt=1, okt2=0, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Nordrhein-Westfalen: Dom und Rhein
def nrw():
    """Fröhlicher Karneval am Fluss, 154 BPM, C-Dur, Altsaxofon mit Samba-Trommeln"""
    def vorher(L):
        L.spur('samba', 0, vol=-7, pan=.15, raum=.15, trommel=True, breit=.4)

    def extra(L, o, A, B, C):
        for k in o:
            L.trommel('samba', o[k], 16, {'N': 'x..x..x...x.x...', 'J': '..o..o..o..o..oo', 'G': 'x-o-x-o-x-o-x-o-', 'W': 'x.x..x.x.xx.x.x.' if k in 'BC' else '................'}, 90)
        L.trommel('samba', o['C'], 8, {'F': 'x...x.x.x...x.xx'}, 96)
    return strecke('nrw', 154, 60, dict(prog=65, vol=.5, pan=-.03, fx=kette(saettigung(1.4), lambda x: eq(x, 'glocke', 2000, 2.5)), **holz), dict(prog=56, vol=-4.5, pan=.3, **holz), dict(prog=21, vol=-7, pan=-.45, breit=-.3),
        ("3:3 4 5:2 5:2 | 6:2 5:2 3:2 1:2 | 4:3 5 6:2 6:2 | 1':2 6:2 5:4", "3:3 4 5:2 5:2 | 6:2 5:2 1':2 5:2 | 6:2 1' 6 #4:2 2:2 | 5* 5* 6:2 7:2 -:2", "3:3 4 5:2 1':2 | 3':2 2':2 1':2 6:2 | 5:2 6 7 2':2 4':2 | 1'^* 1'* 5:2 1':2 -:2"),
        ("1':2 1' 2' 3':2 1':2 | 5:6 3:2 | 4:2 4 5 6:2 1':2 | 5:6 -:2", "1':2 1' 2' 3':2 1':2 | 6:6 1':2 | 2':2 2' 3' 4':2 2':2 | 7:4 5:4", "4':2 4' 3' 1':2 6:2 | 3':2 3' 2' 1':2 5:2 | 2':2 7 2' 4':2 7:2 | 1':6 -:2"),
        """- 4* 6* 1' - 6 4:2 | - 3* 5* 1' - 5 3:2 | - 2* 5* 7 - 5 2:2 | - 3* 5* 1' 3':2 -:2 | - 6* 1'* 4' - 1' 6:2 | - 5* 1'* 3' - 1' 5:2 | - 6* #4* 2 #4 6 1':2 | 7 2' 4' 2' 7:2 -:2 |
           6:2 6 1' 4':2 1':2 | 7:2 7 2' 4':2 2':2 | 1':2 5 1' 3':2 1':2 | 6:2 3 6 1':2 3':2 | 2' 2' 6 6 4 4 6 6 | 7 7 2' 2' 4' 4' 2' 2' | 5:2 7:2 2':2 4':2 | 4'* 2'* 7* 5* 2'* 7* 5* 2* """,
        ('I I IV IV,I', 'I I II7 V', 'I VIm V7 I'), ('I I IV I', 'I VIm IIm V', 'IV I V7 I'), 'IV I V I IV I II7 V7 IV V I VIm IIm V7 V7 V7',
        dict(beat={'K': 'x..xx..xx..xx..x', 'X': 'x..x..x...x.x...', 'S': '....X.......X..-', 'H': 'x-o-x-o-x-o-x-o-'}, bassA='1..58..58..15.8a', farbeA='..x...x...x...x.', farbeB='..xx..xx..xx..xx', farbeL=(60, 77, 4), klatschC={'E': '....x.......x.x.'}), okt2=0, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Nordrhein-Westfalen: Zeche Zollverein
def nrw2():
    """Zeche mit metallischem Schlagwerk, 162 BPM, H-Dur, verzerrter Synthesizer"""
    def vorher(L):
        L.spur('amboss', 0, vol=-10, pan=.2, raum=.2, ton=synth.amboss)
        L.spur('e_git', 27, vol=-7.5, raum=.05, breit=.6, fx=ampere(30, 4600, 3))
        L.spur('tief', 0, vol=-9, raum=0, ton=synth.bass)

    def extra(L, o, A, B, C):
        s = L.spuren['amboss']
        for k in o:
            for b in range(16):
                for q, p, v in ((1, 74, 92), (2.5, 81, 70), (3, 74, 96)) + (((3.5, 86, 76),) if b % 4 == 3 else ()):
                    s.n(o[k] + b * 4 + q, .3, p, v)
        for k, h, m in (('A1', A, 'x..x..x...x.....'), ('A2', A, 'x..x..x...x.....'), ('B', B, 'X.....x.X.....x.'), ('C', C, 'x.......x.......')):
            powern(L, 'e_git', o[k], h, m, .22, 102)
        for k, h in (('B', B), ('C', C)):
            for a, d, root, _, _ in h:
                for q in range(int(d * 2)):
                    L.spuren['tief'].n(o[k] + a + q * .5, .3, 35 + (root + L.key - 35) % 12, 96)
    zerr = kette(lambda x: eq(x, 'hp', 160), saettigung(5), lambda x: eq(eq(x, 'lp', 5600), 'glocke', 1500, 2), echo(60 / 162 * .75, .3, .14))
    return strecke('nrw2', 162, 59, dict(prog=0, vol=2.5, ton=synth.leit, fx=zerr, breit=-.3), dict(prog=61, vol=-5, pan=.2, bank=17, ausdruck=True, breit=-.1), dict(prog=7, vol=-8, pan=-.4, breit=-.3),
        ("1 1 1' 1 b7 1 5:2 | 1 1 1' 1 2':2 1':2 | 4 4 1' 4 6 4 1':2 | 5 4 2 7, 2:2 -:2", "1 1 1' 1 b7 1 5:2 | 1 1 1' 1 3':2 1':2 | b7:2 4 b7 2':2 4:2 | 5:2 5* 7* 2':2 -:2", "1 1 1' 1 b7 1 5:2 | 1 1 1' 1 3':2 1':2 | b7:2 2' b7 6:2 1':2 | 1':2 5* 3* 1:2 -:2"),
        ("5:2 1':3 2' 3':2 | 4':3 3' 1':4 | 2':2 b7:3 1' 2':2 | 3':3 2' 1':4", "5:2 1':3 2' 3':2 | 4':3 3' 1':2 6:2 | 2':2 4':2 2':2 b7:2 | 7:4 2':4", "6:2 4':3 3' 1':2 | 5:2 3':3 2' 1':2 | b7:2 2':2 7:2 2':2 | 1':6 -:2"),
        """6, - 6, 1 - 6, 3:2 | 3* 3* 1 6, 1:2 -:2 | 4 - 4 6 - 4 1':2 | 1'* 1'* 6 4 6:2 -:2 | 1 - 1 3 - 1 5:2 | 5* 5* 3 1 3:2 -:2 | 2 - 2 5 - 2 7:2 | 7* 7* 5 2 5:2 -:2 |
           b6:3 1' b3':4 | b3':2 1' b6 1':4 | b7:3 2' 4':4 | 4':2 2' b7 2':4 | 5:2 1' 5 3':2 1':2 | 5':2 3' 1' 5:2 1':2 | 7 7 2' 2' 4' 4' 2' 2' | 5 5 5 5 7 7 2' 2' """,
        ('I7 I IV V', 'I7 I bVII V', 'I7 I bVII,IV I'), ('I IV bVII I', 'I IV bVII V', 'IV I bVII,V I'), 'VIm VIm IV IV I I V V bVI bVI bVII bVII I I V7 V7',
        dict(beat={'K': 'x..x..x...x...x.', 'S': '....X.......X...', 'H': 'x.xox.xox.xox.xo'}, bassA='1..1g.1..g8.1.8a', farbeA='..x-..x-..x-..x-', farbeB='x.-xx.-xx.-xx.-x', farbeL=(56, 73, 4)), okt2=0, vorher=vorher, extra=extra)


# ---------------------------------------------------------------- Nordrhein-Westfalen: Drachenfels
def nrw3():
    """Abenteuer an der Drachenburg, 170 BPM, D-Dur mit mixolydischem Einschlag, Geige mit Hörnern und großen Trommeln"""
    def vorher(L):
        L.spur('taiko', 116, vol=-6, raum=.25, breit=.3)
        L.spur('streich', 48, 17, vol=-7, raum=.3, ausdruck=True, breit=.4)

    def extra(L, o, A, B, C):
        for k in o:
            for b in range(16):
                for q, v in ((0, 104), (1.5, 88), (3, 96)) + (((3.5, 90),) if b % 2 else ()):
                    L.spuren['taiko'].n(o[k] + b * 4 + q, .5, 48, v)
        for k, h in (('A1', A), ('A2', A), ('B', B), ('C', C)):
            L.schlag('streich', o[k], h, 'x-oox-oox-oox-oo', 55, 72, 90, .18, 3, 0)          # Galopp
            L.spuren['streich'].regler.append((o[k], 2, 104))
    return strecke('nrw3', 170, 62, dict(prog=40, vol=2, pan=-.05, raum=.18, fx=lambda x: eq(eq(x, 'hp', 170), 'glocke', 2600, 3), **holz), dict(prog=60, vol=-2.5, pan=.25, raum=.3, bank=17, ausdruck=True, breit=-.2), dict(prog=25, vol=-9, pan=.5, bank=16, breit=-.4),
        ("1:2 5 5 6 5 3 5 | 1':2 7 6 5:2 3:2 | b7:2 b7 1' 2' 1' b7 4 | 6 5 4 6 5:2 2:2", "1:2 5 5 6 5 3 5 | 1':2 2' 3' 1':2 5:2 | 6 1' 4' 1' 6 4 6 1' | 7:2 2':2 5:2 -:2", "1:2 5 5 6 5 3 5 | 1':2 2' 3' 5':2 3':2 | 4' 3' 2' b7 6 b7 2':2 | 1'^:2 5* 5* 1':2 -:2"),
        ("5':4 3':2 1':2 | 2':3 1' b7:4 | 1':3 6 4':4 | 3':3 2' 1':2 5:2", "5':4 3':2 1':2 | 2':3 1' b7:2 4':2 | 3':3 1' 6:2 1':2 | 2':2 7:2 5:4", "6:2 1':2 4':2 6':2 | 5':3 3' 1':2 5:2 | b7:2 2':2 4':2 2':2 | 1':6 -:2"),
        """6 6 3' 6 6 3' 1' 6 | 4' 1' 6 4 6:2 -:2 | 5 5 3' 5 5 3' 1' 5 | 2' 7 5 2 5:2 -:2 | 6 1' 3' 6' 3' 1' 3':2 | 4' 6' 4' 1' 6:2 -:2 | b7 2' 4' b7' 4' 2' 4':2 | 5' 2' 7 5 7:2 -:2 |
           1':3 b6 b3':4 | 2':3 b7 4':4 | 5':3 4' 3' 2' 1':2 | 5 1' 3' 1' 5':4 | b6 1' b3' b6' b3':2 1':2 | b7 2' 4' b7' 4':2 2':2 | 5' 4' 2' 7 5' 4' 2' 7 | 5* 5* 6* 6* 7* 7* 2'* 2'* """,
        ('I I bVII IV,V', 'I I IV V', 'I I bVII I'), ('I bVII IV I', 'I bVII VIm V', 'IV I bVII I'), 'VIm IV I V VIm IV bVII V bVI bVII I I bVI bVII V7 V7',
        dict(beat={'K': 'x.....x.x.....x.', 'S': '....X.......X..-', 'H': 'x-ox-ox-x-ox-oxo'}, bassA='1..18...1..18.8a', bassB='1.811.8.1.811.8a', farbeB='x.xxx.xxx.xxx.xx'), okt2=-1, vorher=vorher, extra=extra)


LIEDER = {'hamburg': hamburg, 'hamburg2': hamburg2, 'hamburg3': hamburg3, 'berlin': berlin, 'berlin2': berlin2, 'berlin3': berlin3, 'bayern': bayern, 'bayern2': bayern2, 'bayern3': bayern3, 'nrw': nrw, 'nrw2': nrw2, 'nrw3': nrw3}


def baue(name, ordner):
    L = LIEDER[name]()
    x, info = mische(L, ziel=-15.0, rt=1.0)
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
