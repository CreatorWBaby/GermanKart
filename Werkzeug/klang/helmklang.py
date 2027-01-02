# Hörproben für den Regenbogen-Helm, nur gerechnet, eigene Tonfolgen. Aufruf: python helmklang.py <Zielordner> <1 bis 30>, ab 25 die Proben 23 bis 28
# Der Helm wirkt 7 Sekunden: Einschalten bei 0 s, 16 Schläge zu 0,4375 s, danach fällt die Kraft ab
import math, random, struct, sys, wave
R = 48000; PI2 = 2 * math.pi; sin, exp, tanh = math.sin, math.exp, math.tanh; S = .4375; DAUER = 8.0; N = int(DAUER * R)
L, Q = [0.0] * N, [0.0] * N            # links, rechts
def hz(n): return 440 * 2 ** ((n - 69) / 12)
def misch(a, t0, laut=1, seite=0, echo=0, pumpe=0):   # seite -1 bis 1. echo: Anteil, im Wechsel links und rechts. pumpe: duckt sich auf jeden Schlag
    o = int(t0 * R); l, r = laut * math.sqrt((1 - seite) / 2) * 1.2, laut * math.sqrt((1 + seite) / 2) * 1.2
    for k in range(4 if echo else 1):
        g = echo ** k; v = o + int(k * S * .75 * R); x, y = (l, r) if k % 2 == 0 else (r, l); h = int(.011 * R) if seite == 0 else 0
        for i, s in enumerate(a):
            j = v + i
            if j >= N: break
            if pumpe: s *= 1 - pumpe * exp(-((j / R) % S) * 11)
            L[j] += s * g * x
            if j + h < N: Q[j + h] += s * g * y
def saege(f, d, zahl=3, breit=.006, auf=lambda u: 3000, guete=.7, an=.004, aus=.05, f2=None, rund=random.Random(1)):   # verstimmte Sägezähne durch einen wandernden Tiefpass
    n = int(d * R); ph = [rund.random() for _ in range(zahl)]; st = [1 + breit * (2 * i / max(1, zahl - 1) - 1) if zahl > 1 else 1 for i in range(zahl)]; a = []; l = b = 0; g = 0
    for i in range(n):
        u = i / n; x = 0
        if i % 32 == 0: g = 2 * sin(math.pi * min(.15, auf(u) / R)); c = (f if f2 is None else f * (f2 / f) ** u) / R
        for k in range(zahl):
            w = c * st[k]; p = ph[k] + w; p -= p >= 1; ph[k] = p; s = 2 * p - 1
            if p < w: q = p / w; s -= q + q - q * q - 1
            elif p > 1 - w: q = (p - 1) / w; s -= q * q + q + q + 1
            x += s
        h = x / zahl - l - guete * b; b += g * h; l += g * b; a.append(l * min(1, i / R / an) * min(1, (n - i) / R / aus))
    return a
def rausch(d, mitte, q=.5, an=.004, aus=.1, saat=5, hoch=False):
    z = random.Random(saat); n = int(d * R); l = b = 0; a = []; g = 0
    for i in range(n):
        if i % 32 == 0: g = 2 * sin(math.pi * min(.16, mitte(i / n) / R))
        h = z.uniform(-1, 1) - l - q * b; b += g * h; l += g * b; a.append((h if hoch else b) * min(1, i / R / an) * min(1, (n - i) / R / aus))
    return a
def sinus(d, f, an=.002, aus=.05, kling=None):
    p = 0; n = int(d * R); a = []
    for i in range(n): u = i / R; p += f(u) / R; a.append(sin(PI2 * p) * min(1, u / an) * min(1, (n - i) / R / aus) * (exp(-u / kling) if kling else 1))
    return a
def glas(f, kling=.3):
    n = int(kling * 5 * R); t = [(1, 1), (2.76, .45), (5.4, .2)]; return [sum(v * exp(-i / R / (kling / m)) * sin(PI2 * f * m * i / R) for m, v in t if f * m < 18000) * min(1, i / 60) for i in range(n)]
def hart(a, g): return [tanh(x * g) for x in a]
def trommel(t, laut=1): misch([tanh(1.6 * x) for x in sinus(.3, lambda u: 47 + 150 * exp(-u * 38), .001, .1, .13)], t, .75 * laut, 0.001); misch(rausch(.014, lambda u: 3500, .6, .0005, .01), t, .35 * laut, 0.001)
def klatsch(t, laut=1): misch([x * exp(-i / R * 17) for i, x in enumerate(rausch(.24, lambda u: 1900, .8, .0008, .08, 9))], t, .75 * laut, .001); misch(sinus(.12, lambda u: 185 + 60 * exp(-u * 40), .001, .05, .05), t, .45 * laut, .001)
def becken(t, laut=1, d=.045): misch(rausch(d, lambda u: 7600, .5, .0006, d * .8, int(t * 999), True), t, .11 * laut, .25)
def wumms(t, tief=38): misch([tanh(1.8 * x) for x in sinus(1.3, lambda u: tief + 110 * exp(-u * 9), .002, .6, .42)], t, .8, .001); misch(rausch(.9, lambda u: 5200 * (1 - u) ** 2 + 250, .6, .001, .7, 3), t, .55)
def schluss(t, n):                     # Kraft fällt ab
    misch(saege(hz(n), .75, 3, .01, lambda u: 4200 * (1 - u) ** 2 + 120, .5, .003, .3, hz(n - 24)), t, .4); misch(rausch(.8, lambda u: 5200 * (1 - u) ** 2 + 200, .4, .01, .5, 8), t, .3); misch(sinus(.6, lambda u: 60 + 90 * exp(-u * 8), .002, .3, .25), t, .6, .001)
def eins():                            # Regenbogen-Rausch: heller, schneller Synthesizer mit Funkeln
    wumms(0); misch(rausch(.5, lambda u: 700 + 7000 * u, .3, .02, .1), 0, .35)
    for i, n in enumerate((62, 66, 69, 73, 76, 78, 81, 85)): misch(glas(hz(n + 12), .22), i * S / 8, .16, (-1) ** i * .6, .35)
    akk = ((50, 57, 62, 66, 73), (47, 54, 62, 66, 69), (43, 55, 59, 66, 69), (45, 57, 61, 64, 71))
    for b, ak in enumerate(akk):
        t = b * 4 * S
        for n in ak[1:]: misch(saege(hz(n), 4 * S, 3, .008, lambda u: 1200 + 1100 * b + 2600 * u, .8, .01, .06), t, .1, 0, 0, .75)
        for i in range(16):
            d = S / 4
            if i % 4: misch(saege(hz(ak[0] - 12), d, 2, .005, lambda u: 1500 * exp(-u * 3) + 180, .6, .003, .02), t + i * d, .42, .001)
            n = ak[1:][(i * 3) % 4] + (24 if i % 8 in (3, 6) else 12); misch(saege(hz(n), d * .9, 2, .004, lambda u: 6500 * exp(-u * 2.5) + 500, .5, .002, .03), t + i * d, .13, .5 * sin(i * 1.9), .3)
        for i in range(4):
            trommel(t + i * S); becken(t + (i + .5) * S, 1.5, .09); becken(t + (i + .25) * S, .6); becken(t + (i + .75) * S, .6)
            if i % 2: klatsch(t + i * S, .8)
    schluss(16 * S, 74)
def zwei():                            # Stahlhelm: harte verzerrte Bässe, schwere Trommeln
    wumms(0, 33); misch(glas(415, .5), 0, .3, .2, .3); misch(glas(622, .4), 0, .2, -.3, .3)
    riff = ((0, 0, 2), (2, 0, 1), (3, 3, 2), (5, 0, 1), (6, 7, 2), (8, 5, 1), (9, 3, 2), (11, 1, 2), (13, 0, 1), (14, -2, 2)); z = (0, 0, 3, 1)
    for b in range(4):
        t = b * 4 * S
        for p, n, d in riff:
            for v, g in ((0, .5), (7, .3), (12, .26)): misch(hart(saege(hz(40 + n + z[b] + v), d * S / 4 * .92, 3, .009, lambda u: 3400 - 1900 * u, .45, .002, .02), 3.2), t + p * S / 4, g * .42, 0)
            misch(sinus(d * S / 4, lambda u: hz(28 + n + z[b]), .003, .03), t + p * S / 4, .34, .001)
        for p in (0, 3, 6, 9, 11): trommel(t + p * S / 4, 1.1)
        for p in (4, 12): klatsch(t + p * S / 4, 1.25)
        for p in range(0, 16, 2): becken(t + p * S / 4, 1.5, .07 if p % 4 else .14)
        if b % 2: misch(saege(hz(76), S * 1.6, 3, .012, lambda u: 5200, .4, .004, .2, hz(88)), t + 2.4 * S, .15, 0, .35)
    for i in range(6): klatsch(15 * S + i * S / 6, .5 + i * .12)
    schluss(16 * S, 64)
def drei():                            # Kraftfeld: ein Schild lädt auf, wummert im Takt und knistert
    wumms(0, 30); misch(saege(hz(33), .6, 3, .01, lambda u: 300 + 6000 * u, .25, .004, .1, hz(69)), 0, .4); misch(glas(1760, .5), .42, .22, .3, .45)
    for b, n in enumerate((33, 33, 29, 31)):
        t = b * 4 * S
        for v, g in ((0, .5), (12, .32), (19, .2)):
            schnell = (4, 4, 6, 8)[b]; misch(hart(saege(hz(n + v), 4 * S, 3, .007, lambda u, s=schnell: 220 + 2900 * (.5 - .5 * math.cos(PI2 * u * 4 * s / 2)) ** 2, .28, .01, .04), 1.7), t, g, 0)
        misch(sinus(4 * S, lambda u: hz(n), .01, .05), t, .32, .001); trommel(t); trommel(t + 2.5 * S, .8); klatsch(t + 2 * S, .7)
    z = random.Random(12)
    for i in range(7): a = rausch(.9, lambda u: 500 + 3800 * sin(math.pi * u) ** 2, .25, .3, .4, 20 + i); misch(a, .3 + i * .93, .42, (-1) ** i * .8)
    for i in range(46): misch(rausch(.012 + z.random() * .02, lambda u: 5200, .4, .0005, .01, 50 + i), .3 + z.random() * 6.6, .5 * z.random(), z.uniform(-.9, .9), .3)
    for i in range(14): misch(glas(hz((81, 88, 84, 93, 86, 91, 96)[i % 7]), .35), .875 + i * S, .1, (-1) ** i * .7, .45)
    schluss(16 * S, 69)
def auftakt(n):                        # gemeinsames Einschalten: Schlag, Luft nach oben, heller Lauf
    wumms(0); misch(rausch(.45, lambda u: 700 + 7000 * u, .3, .02, .08), 0, .3)
    for i, v in enumerate((0, 3, 7, 12, 15, 19, 24)): misch(glas(hz(n + v), .2), i * S / 8, .14, (-1) ** i * .6, .35)
def torschnare(t, laut=1):             # Trommel mit großem Hall, der hart abreißt
    a = rausch(.27, lambda u: 2300 - 700 * u, .9, .0008, .018, int(t * 997)); misch([x * (.55 + .45 * exp(-i / R * 30)) for i, x in enumerate(a)], t, .62 * laut); misch(sinus(.14, lambda u: 178 + 90 * exp(-u * 45), .001, .05, .07), t, .6 * laut, .001)
def melodie(noten, oktave, laut, auf, zahl=7, breit=.014, echo=.38, kurz=.92, guete=.5):   # (Beginn, Ton, Länge) in Sechzehnteln
    for i, (p, n, d) in enumerate(noten): misch(saege(hz(n + oktave), d * S / 4 * kurz, zahl, breit, auf, guete, .004, .04), p * S / 4, laut, .25 * (-1) ** i, echo, .45)
def vier():                            # Neonnacht: rollender Oktavbass, Tor-Hall auf der Trommel, warme Bläser aus dem Synthesizer
    auftakt(76)
    for b, (g, ak) in enumerate(((40, (64, 67, 71, 78)), (36, (64, 67, 71, 74)), (43, (62, 67, 71, 74)), (38, (62, 66, 69, 76)))):
        t = b * 4 * S
        for n in ak: misch(saege(hz(n), 4 * S, 4, .011, lambda u: 700 + 2300 * sin(math.pi * min(1, u * 1.3 + .1)), .7, .03, .09), t, .15, (n % 5 - 2) * .3, 0, .6)
        for i in range(16): misch(saege(hz(g + 12 * (i % 2) - 12 * (i % 4 == 0)), S / 4 * .9, 2, .006, lambda u: 2100 * exp(-u * 3.2) + 220, .42, .002, .015), t + i * S / 4, .62, .001)
        for i in range(4): trommel(t + i * S, 1.05); becken(t + (i + .5) * S, 1.6, .1)
        torschnare(t + S); torschnare(t + 3 * S)
    melodie(((2, 71, 2), (4, 76, 3), (7, 78, 1), (8, 79, 4), (12, 78, 2), (14, 76, 2), (16, 79, 3), (19, 76, 3), (22, 74, 2), (24, 76, 8), (34, 74, 2), (36, 79, 3), (39, 81, 1), (40, 83, 4), (44, 81, 2), (46, 79, 2), (48, 78, 3), (51, 81, 3), (54, 86, 2), (56, 85, 4), (60, 86, 4)), 0, .26, lambda u: 2600 + 2400 * exp(-u * 4), 3, .009, .4)
    for i in range(5): torschnare(15 * S + i * S / 5, .45 + .1 * i)
    schluss(16 * S, 76)
def fuenf():                           # Loveparade: breite Trance-Sägezähne, Bass auf der Zwei dazwischen, steigender Filter
    auftakt(69)
    for b, (g, ak) in enumerate(((33, (57, 60, 64, 69)), (29, (57, 60, 65, 69)), (36, (55, 60, 64, 67)), (31, (55, 59, 62, 67)))):
        t = b * 4 * S
        for i in range(4):
            trommel(t + i * S, 1.2); becken(t + (i + .5) * S, 2, .13)
            if i % 2: klatsch(t + i * S, .7)
            for k in (1, 2, 3): misch(hart(saege(hz(g + (12 if k == 2 else 0)), S / 4 * .95, 2, .005, lambda u: 1700 * exp(-u * 2.5) + 240, .5, .002, .015), 1.6), t + (i + k / 4) * S, .36 if k != 2 else .46, .001)
        for p in (0, 3, 6, 8, 11, 14):
            for n in ak: misch(saege(hz(n + 12), S / 4 * 1.7, 5, .017, lambda u, h=1500 + 1500 * b: h * exp(-u * 1.6) * 1.5 + 500, .6, .002, .05), t + p * S / 4, .15, (n % 3 - 1) * .5, .3, .4)
    melodie(((0, 76, 3), (3, 81, 3), (6, 84, 2), (8, 83, 3), (11, 81, 3), (14, 79, 2), (16, 81, 3), (19, 77, 3), (22, 76, 2), (24, 77, 6), (30, 79, 2), (32, 79, 3), (35, 84, 3), (38, 88, 2), (40, 86, 3), (43, 84, 3), (46, 83, 2), (48, 83, 3), (51, 86, 3), (54, 91, 2), (56, 88, 4), (60, 86, 4)), 0, .24, lambda u: 5200 - 1400 * u, 7, .016, .42)
    misch(rausch(3.5, lambda u: 500 + 7500 * u * u, .4, 2.6, .02, 31), 8 * S, .2); schluss(16 * S, 81)
def sechs():                           # Lagerhalle: Rave-Akkorde, gebrochener Takt und eine zwitschernde Säurelinie
    auftakt(72); lauf = (0, 0, 12, 0, 3, 0, 10, 12, 0, 15, 0, 7, 12, 0, 10, 3)
    for b, g in enumerate((36, 36, 39, 34)):
        t = b * 4 * S
        for i, n in enumerate(lauf): misch(hart(saege(hz(g + n), S / 4 * (1.02 if i % 4 == 2 else .8), 1, 0, lambda u, h=700 + 900 * b + 1500 * (i % 4 == 2): h * 1.7 * exp(-u * 3.4) + 230, .13, .002, .012), 2.4), t + i * S / 4, .34, .3 * sin(i + b), .18)
        for i in range(8): misch(sinus(S / 2 * .8, lambda u: hz(g - 12 if g > 35 else g), .004, .03), t + i * S / 2, .38, .001)
        for p in ((0, 6, 9, 14) if b % 2 else (0, 3, 6, 11)):
            for v in (0, 7, 10, 15, 19): misch(hart(saege(hz(g + 24 + v), S / 4 * 1.3, 5, .02, lambda u: 5600 * exp(-u * 1.8) + 400, .5, .002, .04), 1.3), t + p * S / 4, .13, (v % 3 - 1) * .6, .33)
        for p in (0, 2, 7, 10): trommel(t + p * S / 4, 1.15)
        for p, l in ((4, 1.1), (7, .3), (9, .35), (12, 1.1), (15, .4)): klatsch(t + p * S / 4, l)
        for p in range(16): becken(t + p * S / 4, 1.5 if p % 4 == 2 else .9, .11 if p % 4 == 2 else .04)
    misch(saege(hz(60), 2 * S, 7, .025, lambda u: 4200, .4, .01, .1, hz(84)), 14 * S, .3, 0, .3); schluss(16 * S, 72)
def fm(f, d, zahl, tiefe, kling, an=.002):    # Glocken und Klaviere, wie sie die Synthesizer damals über Frequenzmodulation bauten
    n = int(d * R); w = PI2 * f / R; return [sin(w * i + tiefe * exp(-i / R / kling * 2.2) * sin(w * zahl * i)) * exp(-i / R / kling) * min(1, i / R / an) * min(1, (n - i) / R / .03) for i in range(n)]
def puls(f, d, breite=.25, vib=0):     # Rechteckton aus der Spielhalle, vierfach abgetastet gegen Kratzen
    n = int(d * R); p = 0; a = []
    for i in range(n):
        u = i / R; w = f * (1 + vib * min(1, u * 5) * sin(PI2 * 6.5 * u)) / R / 4; s = 0
        for _ in range(4): p = (p + w) % 1; s += 1 if p < breite else -1
        a.append(s / 4 * min(1, i / 90) * min(1, (n - i) / 300))
    return a
def sieben():                          # Sonnenfahrt: fröhliches Dur, Glockenläufe, Klavier auf den Zwischenschlägen
    auftakt(74)
    for b, (g, ak) in enumerate(((38, (62, 66, 69, 73)), (45, (61, 64, 69, 71)), (35, (62, 66, 69, 71)), (43, (62, 66, 67, 71)))):
        t = b * 4 * S
        for n in ak: misch(saege(hz(n), 4 * S, 5, .013, lambda u: 1300 + 2200 * u, .8, .02, .08), t, .12, (n % 5 - 2) * .35, 0, .7)
        for i in range(8): misch(hart(saege(hz(g if i % 4 != 3 else g + 12), S / 2 * .85, 2, .005, lambda u: 1900 * exp(-u * 2.6) + 200, .5, .002, .02), 1.3), t + i * S / 2, .55, .001)
        for i in range(16): misch(fm(hz(ak[(i * 3 + i // 8) % 4] + 12 * (1 + (i % 5 == 4))), .5, 3, 1.6, .16), t + i * S / 4, .17, .7 * sin(i * 2.1), .33)
        for p in (2, 6, 10, 13):
            for n in ak: misch(fm(hz(n + 12), .6, 1, 2.2, .24), t + p * S / 4, .15, (n % 3 - 1) * .3, .2)
        for i in range(4): trommel(t + i * S, 1.15); becken(t + (i + .5) * S, 1.9, .12)
        torschnare(t + S, .9); torschnare(t + 3 * S, .9)
    melodie(((0, 78, 3), (3, 81, 3), (6, 85, 2), (8, 86, 6), (14, 85, 2), (16, 83, 3), (19, 81, 3), (22, 76, 2), (24, 81, 6), (30, 83, 2), (32, 86, 3), (35, 85, 1), (36, 83, 4), (40, 81, 3), (43, 78, 3), (46, 81, 2), (48, 83, 3), (51, 86, 3), (54, 90, 2), (56, 88, 4), (60, 90, 4)), 0, .22, lambda u: 4300 - 1200 * u, 5, .012, .4)
    schluss(16 * S, 78)
def acht():                            # Nachtjagd: düster und schwer, verzerrter Galopp im Bass, Sirene im Hintergrund
    auftakt(71)
    for b, g in enumerate((35, 35, 31, 30)):
        t = b * 4 * S
        for i in range(16):
            if i % 4 == 1: continue
            misch(hart(saege(hz(g), S / 4 * .9, 3, .011, lambda u, h=1500 + 500 * b + 1400 * (i % 4 == 0): h * exp(-u * 1.7) + 200, .38, .002, .012), 3.4), t + i * S / 4, .3, 0)
            misch(sinus(S / 4 * .9, lambda u: hz(g), .002, .02), t + i * S / 4, .32, .001)
        for v in (24, 27 if b < 2 else 28, 31, 36): misch(hart(saege(hz(g + v), 4 * S, 5, .018, lambda u: 500 + 2900 * u * u, .5, .05, .05), 1.5), t, .12, (v % 4 - 1.5) * .45, 0, .8)
        for i in range(4): trommel(t + i * S, 1.3); becken(t + (i + .25) * S, .8); becken(t + (i + .5) * S, 1.4, .08); becken(t + (i + .75) * S, .8)
        torschnare(t + S, 1.15); torschnare(t + 3 * S, 1.15)
        for p, n in ((0, 0), (3, 7), (6, 3), (10, 2), (12, 8 if b % 2 else 5), (14, 7)): misch(fm(hz(g + 48 + n), .9, 3.5, 2.6, .3), t + p * S / 4, .2, .5 * (-1) ** p, .42)
    a = []; p = 0
    for i in range(int(8 * S * R)): u = i / R; p += hz(78) * 2 ** (.25 * sin(PI2 * u / (4 * S))) / R; a.append((2 * (p % 1) - 1) * min(1, u / 2) * min(1, (8 * S - u) / .1))
    l = 0
    for i, x in enumerate(a): l += .16 * (x - l); a[i] = l
    misch(a, 8 * S, .1, -.5, .4); schluss(16 * S, 71)
def neun():                            # Spielhalle: schnelle Rechteckläufe wie am Automaten, darunter ein fetter moderner Beat
    auftakt(72)
    for b, (g, ak) in enumerate(((36, (60, 64, 67)), (33, (60, 64, 69)), (41, (60, 65, 69)), (43, (62, 67, 71)))):
        t = b * 4 * S
        for i in range(32): misch(puls(hz(ak[i % 3] + 12 * (1 + (i // 3) % 2)), S / 8 * .95, .125 if i % 2 else .25), t + i * S / 8, .085, .6 * sin(i * .8), .25)
        for i in range(8):
            misch(hart(saege(hz(g + 12 * (i % 2)), S / 2 * .8, 2, .006, lambda u: 2500 * exp(-u * 2.4) + 220, .45, .002, .02), 1.8), t + i * S / 2, .44, .001); misch(puls(hz(g + 12 * (i % 2)), S / 2 * .7, .5), t + i * S / 2, .12, .001)
        for n in ak: misch(saege(hz(n), 4 * S, 4, .012, lambda u: 1000 + 1700 * u, .8, .02, .06), t, .1, (n % 3 - 1) * .5, 0, .75)
        for p in (0, 4, 7, 8, 12): trommel(t + p * S / 4, 1.1)
        for p in (4, 12): klatsch(t + p * S / 4, 1.05); torschnare(t + p * S / 4, .45)
        for p in range(2, 16, 4): becken(t + p * S / 4, 1.8, .1)
    for i, (p, n, d) in enumerate(((0, 79, 2), (2, 76, 1), (3, 79, 3), (6, 84, 4), (10, 83, 2), (12, 79, 4), (16, 81, 2), (18, 76, 1), (19, 81, 3), (22, 88, 4), (26, 86, 2), (28, 84, 4), (32, 89, 3), (35, 86, 3), (38, 84, 2), (40, 81, 3), (43, 84, 3), (46, 86, 2), (48, 91, 3), (51, 86, 3), (54, 83, 2), (56, 86, 2), (58, 88, 2), (60, 91, 4))): misch(puls(hz(n), d * S / 4 * .92, .5, .008), p * S / 4, .15, .15 * (-1) ** i, .36)
    for i, n in enumerate((84, 88, 91, 96)): misch(puls(hz(n), .07, .5), 15.5 * S + i * .055, .16, 0, .3)
    schluss(16 * S, 72)
# Geschwister von Nummer 1: gleiche Bauart (heller, schneller Lauf, treibender Beat, Funkeln), andere Harmonien, Läufe und Melodien
def rauschart(akkorde, lauf, bass, haken, klang=1, farbe=6500, doppelt=False, glanz=.16, offen=1.5):
    for b, (g, ak) in enumerate(akkorde):
        t = b * 4 * S
        for n in ak: misch(saege(hz(n), 4 * S, 4, .01, lambda u: 1300 + 900 * b + 2400 * u, .8, .01, .06), t, .1, (n % 5 - 2) * .3, 0, .75)
        for i, v in enumerate(bass):
            if v is not None: misch(hart(saege(hz(g + v), S / 4 * .95, 2, .005, lambda u: 1900 * exp(-u * 2.8) + 200, .55, .002, .015), 1.3), t + i * S / 4, .44, .001)
        k = doppelt if doppelt > 1 else 32 if doppelt else 16
        for i in range(k):
            o, h = divmod(lauf[i % len(lauf)], len(ak)); misch(saege(hz(ak[h] + 12 + 12 * o), 4 * S / k * .9, 2, .005, lambda u: farbe * exp(-u * 2.4) + 500, .5, .002, .025), t + i * 4 * S / k, .1 if doppelt else .125, .6 * sin(i * 1.9 + b), .3)
        for i in range(8): misch(glas(hz(ak[(i * 5 + b) % len(ak)] + 24 + 12 * (i % 3 == 2)), .2), t + (i + .5 * (i % 2)) * S / 2, glanz, .8 * (-1) ** i, .35)
        for i in range(4):
            trommel(t + i * S, 1.05); becken(t + (i + .5) * S, offen, .1); becken(t + (i + .25) * S, .65); becken(t + (i + .75) * S, .65)
            if i % 2: klatsch(t + i * S, .85)
    for i, (p, n, d) in enumerate(haken):
        for o, l in ((0, .19), (12, .07)): misch(saege(hz(n + o), d * S / 4 * .9, 5, .012, lambda u: 5600 - 1500 * u, .5, .003, .04), p * S / 4, l, .2 * (-1) ** i, .36, .4)
        if klang: misch(glas(hz(n + 12), .25), p * S / 4, .1, -.3 * (-1) ** i, .3)
    misch(rausch(2 * S, lambda u: 600 + 8000 * u, .35, 1.5 * S, .02, 41), (4 * len(akkorde) - 2) * S, .22)
def zehn():                            # Zuckerrausch: hüpfender Oktavbass, doppelt so schneller Lauf
    auftakt(76); rauschart(((40, (64, 68, 71, 76)), (45, (64, 69, 73, 76)), (37, (64, 68, 73, 76)), (47, (63, 66, 71, 75))), (0, 2, 4, 1, 3, 5, 2, 4, 6, 3, 5, 7, 4, 2, 3, 1), (0, None, 12, 0, None, 0, 12, None, 0, None, 12, 0, None, 12, 0, 12),
        ((0, 80, 2), (2, 83, 2), (5, 85, 1), (6, 83, 2), (10, 80, 1), (11, 83, 4), (16, 81, 2), (18, 85, 2), (21, 88, 1), (22, 85, 4), (28, 83, 3), (32, 80, 2), (34, 85, 2), (37, 87, 1), (38, 88, 5), (46, 87, 2), (48, 87, 2), (50, 90, 2), (53, 92, 1), (54, 90, 3), (58, 87, 2), (60, 95, 4)), 1, 7000, True); schluss(16 * S, 76)
def elf():                             # Sternenregen: Glasläufe rieseln herab, weiche breite Akkorde, schwebende Melodie
    auftakt(81); rauschart(((41, (65, 69, 72, 76)), (43, (67, 71, 74, 76)), (40, (64, 67, 71, 74)), (45, (64, 69, 72, 79))), (7, 5, 6, 4, 5, 3, 4, 2, 7, 6, 4, 3, 5, 2, 3, 1), (None, 0, 0, 12, None, 0, 0, 7, None, 0, 0, 12, None, 7, 12, 0),
        ((0, 84, 6), (6, 83, 2), (8, 79, 6), (14, 81, 2), (16, 83, 6), (22, 86, 2), (24, 88, 6), (30, 86, 2), (32, 83, 3), (35, 84, 3), (38, 86, 2), (40, 91, 6), (46, 88, 2), (48, 88, 3), (51, 84, 3), (54, 88, 2), (56, 93, 8)), 1, 5600, False, .3)
    for b in range(4):
        for i in range(10): misch(glas(hz((100, 98, 95, 93, 91, 88, 86, 83, 81, 79)[i]), .3), (b * 4 + 2) * S + i * S / 8, .13, .9 - i * .2, .3)
    schluss(16 * S, 81)
def zwoelf():                          # Turbobogen: jeder Takt springt eine Stufe höher, der Lauf klettert immer weiter
    auftakt(72); ak = [(36 + s, tuple(60 + s + v for v in (0, 4, 7, 11 if i % 2 else 12))) for i, s in enumerate((0, 2, 4, 7))]
    rauschart(ak, (0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 7), (0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 12, 7, 12),
        [(b * 16 + p, 72 + s + n, d) for b, s in enumerate((0, 2, 4, 7)) for p, n, d in (((0, 7, 3), (3, 12, 3), (6, 11, 2), (8, 7, 2), (10, 4, 2), (12, 9, 4)) if b % 2 == 0 else ((0, 4, 2), (2, 7, 2), (4, 11, 4), (8, 12, 3), (11, 14, 3), (14, 16, 2)))], 1, 7200, False, .17, 1.9); schluss(16 * S, 79)
# Nummer 1 selbst, weitergedacht. Akkorde von Nummer 1: D, h, G, A
EINS = ((38, (62, 66, 69, 74)), (35, (62, 66, 71, 74)), (43, (62, 67, 71, 74)), (45, (61, 64, 69, 73)))
def dreizehn():                        # Nummer 1 mit Ohrwurm: darüber eine helle Melodie
    eins(); melodie(((0, 78, 2), (2, 81, 2), (4, 86, 3), (7, 85, 1), (8, 81, 4), (12, 78, 2), (14, 81, 2), (16, 83, 3), (19, 81, 1), (20, 78, 4), (24, 74, 2), (26, 78, 2), (28, 83, 4), (32, 83, 2), (34, 86, 2), (36, 90, 3), (39, 88, 1), (40, 86, 4), (44, 83, 2), (46, 86, 2), (48, 88, 3), (51, 85, 1), (52, 81, 4), (56, 88, 2), (58, 90, 2), (60, 93, 4)), 0, .3, lambda u: 5400 - 1200 * u, 5, .012, .4)
def vierzehn():                        # Nummer 1 als Neunziger-Hymne: Klavier-Akkorde, springender Bass, gebrochener Takt dazu
    auftakt(74); rauschart(EINS, (0, 3, 2, 5, 1, 4, 3, 6, 2, 5, 4, 7, 3, 2, 1, 4), (0, None, 0, 12, None, 0, 12, None, 0, None, 0, 12, None, 12, 0, 12), ((32, 86, 3), (35, 83, 3), (38, 81, 2), (40, 83, 6), (46, 86, 2), (48, 88, 3), (51, 85, 3), (54, 81, 2), (56, 88, 8)), 1, 6500, False, .12, 2)
    for b, (g, ak) in enumerate(EINS):
        for p in (0, 3, 6, 10, 12, 14):
            for n in (*ak, ak[0] + 12): misch(fm(hz(n), .7, 1, 2.9, .26), b * 4 * S + p * S / 4, .2, (n % 3 - 1) * .35, .22)
        for p, l in ((3, .5), (7, .35), (10, .55), (15, .45)): klatsch(b * 4 * S + p * S / 4, l)
    schluss(16 * S, 78)
def fuenfzehn():                       # Nummer 1 mit Druck: dicker verzerrter Bass und breite Akkorde, in der Mitte kurz Luft, dann voll
    auftakt(74); rauschart(EINS, (0, 4, 2, 5, 3, 6, 4, 7), (0, 0, 12, 0, 0, 12, 0, 12, 0, 0, 12, 0, 12, 0, 12, 12), (), 0, 7500, False, .2, 1.8)
    for b, (g, ak) in enumerate(EINS):
        t = b * 4 * S
        for p, d in ((0, 3), (3, 3), (6, 4), (10, 2), (12, 4)):
            if b == 2 and p < 8: continue
            misch(hart(saege(hz(g), d * S / 4 * .9, 5, .016, lambda u: 3200 - 1700 * u, .4, .002, .02), 3), t + p * S / 4, .3, 0)
            for n in ak: misch(saege(hz(n + 12), d * S / 4 * .9, 7, .02, lambda u: 6200 - 2600 * u, .55, .003, .04), t + p * S / 4, .12, (n % 5 - 2) * .4, .25)
    for i in range(8): klatsch(9 * S + i * S / 8, .3 + .08 * i)
    wumms(10 * S, 36); schluss(16 * S, 74)
def tempo(schlaege):                   # andere Geschwindigkeit, die 7 Sekunden bleiben
    global S; S = 7 / schlaege
def sechzehn():                        # Blitzlicht: 171 Schläge je Minute, Moll, rasend schnell und fröhlich-wild
    tempo(20); auftakt(69); rauschart(((33, (57, 60, 64, 69)), (41, (60, 65, 69, 72)), (36, (60, 64, 67, 72)), (43, (59, 62, 67, 71)), (40, (59, 64, 68, 71))), (0, 2, 3, 4, 2, 3, 5, 6), (None, None, 0, 0, None, None, 0, 12) * 2,
        ((0, 76, 2), (2, 81, 2), (4, 84, 3), (7, 83, 1), (8, 81, 4), (12, 79, 2), (14, 81, 2), (16, 77, 4), (20, 84, 3), (23, 83, 1), (24, 81, 6), (32, 79, 2), (34, 84, 2), (36, 88, 3), (39, 86, 1), (40, 84, 4), (44, 83, 2), (46, 84, 2), (48, 86, 4), (52, 83, 3), (55, 81, 1), (56, 79, 6), (64, 80, 3), (67, 83, 3), (70, 88, 2), (72, 92, 8)), 1, 7000, False, .14, 2); schluss(20 * S, 81)
def siebzehn():                        # Wolkenflug: weite, schwebende Akkorde, der Lauf wandert von Ohr zu Ohr
    auftakt(77); rauschart(((41, (65, 69, 72, 79)), (38, (65, 69, 74, 77)), (46, (65, 70, 74, 77)), (48, (64, 67, 72, 79))), (0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 4, 3, 2), (0, None, None, 0, None, 0, None, None, 0, None, 0, None, 0, None, 12, None),
        ((4, 84, 4), (8, 81, 4), (12, 79, 4), (16, 81, 6), (22, 86, 2), (24, 84, 8), (32, 86, 4), (36, 89, 4), (40, 86, 4), (44, 82, 4), (48, 84, 6), (54, 88, 2), (56, 91, 8)), 1, 5200, False, .22)
    for i in range(7): misch(rausch(.9, lambda u: 700 + 3000 * sin(math.pi * u) ** 2, .3, .35, .4, 60 + i), i * .98, .2, .9 * (-1) ** i)
    schluss(16 * S, 77)
def achtzehn():                        # Glasdisco: Discobass in Oktaven, Gitarren-artige Synthesizer-Schläge, viel Glitzer
    auftakt(76); ak = ((40, (64, 67, 71, 74)), (45, (64, 67, 69, 73)), (38, (62, 66, 69, 73)), (47, (63, 66, 69, 71)))
    rauschart(ak, (3, 5, 4, 6, 5, 7, 4, 6), (0, None, 12, None) * 4, ((3, 79, 1), (4, 83, 2), (6, 86, 3), (11, 83, 1), (12, 81, 3), (19, 79, 1), (20, 81, 2), (22, 85, 3), (27, 81, 1), (28, 79, 3), (35, 78, 1), (36, 81, 2), (38, 85, 3), (43, 86, 1), (44, 90, 3), (51, 87, 1), (52, 90, 2), (54, 93, 3), (59, 90, 1), (60, 87, 4)), 1, 6000, False, .26, 2.6)
    for b, (g, a) in enumerate(ak):
        for p in (2, 3, 6, 9, 10, 13, 15):
            for n in a: misch(saege(hz(n + 12), S / 4 * .55, 2, .006, lambda u: 5200 * exp(-u * 3) + 700, .3, .001, .02), b * 4 * S + p * S / 4, .16, (n % 3 - 1) * .6, .2)
    schluss(16 * S, 76)
def neunzehn():                        # Feuerwerk: kurze Läufe schießen hoch und platzen in Funken
    auftakt(79); rauschart(((43, (62, 67, 71, 74)), (36, (64, 67, 72, 76)), (40, (64, 67, 71, 76)), (38, (62, 66, 69, 78))), (0, 1, 2, 3, 4, 5, 6, 7, 7, 5, 6, 4, 5, 3, 4, 2), (0, None, None, 12, None, None, 0, None, 0, None, None, 12, None, 0, 12, 12), ((0, 83, 3), (3, 86, 5), (16, 84, 3), (19, 88, 5), (32, 86, 3), (35, 91, 5), (48, 90, 3), (51, 93, 5), (60, 90, 4)), 1, 6800, False, .15)
    z = random.Random(4)
    for b in range(4):
        t = (b * 4 + 2) * S
        for i, n in enumerate((67, 71, 74, 79, 83, 86, 91)): misch(saege(hz(n + (5 if b == 1 else 0)), .07, 3, .01, lambda u: 6500, .5, .002, .02), t + i * S / 8, .2, -.6 + i * .2, .2)
        misch(rausch(.3, lambda u: 6500 - 3500 * u, .6, .001, .25, 70 + b), t + 7 * S / 8, .5)
        for i in range(14): misch(glas(hz(91 + z.choice((0, 3, 5, 7, 12))), .12), t + 7 * S / 8 + z.random() * S * 1.1, .12, z.uniform(-.9, .9), .2)
    schluss(16 * S, 79)
def zwanzig():                         # Zeitreise: Nummer 1 trifft Neonnacht, rollender Bass und Hall-Trommel unter hellen Läufen
    auftakt(74); rauschart(EINS, (0, 2, 4, 6, 3, 5, 7, 4), (0, 12, 0, 12) * 4, ((0, 81, 4), (4, 78, 2), (6, 81, 2), (8, 86, 6), (16, 86, 3), (19, 85, 1), (20, 83, 4), (24, 78, 6), (30, 81, 2), (32, 83, 4), (36, 86, 2), (38, 88, 2), (40, 90, 6), (48, 88, 3), (51, 90, 1), (52, 88, 4), (56, 85, 8)), 0, 5400, False, .12, 1.6)
    for i in range(1, 16, 2): torschnare(i * S, 1)
    for i in range(6): torschnare(15 * S + i * S / 6, .4 + .08 * i)
    schluss(16 * S, 78)
def einundzwanzig():                   # Hyperantrieb: 171 Schläge je Minute, steigt fünf Stufen, zum Schluss volle Kraft
    tempo(20); auftakt(72); st = (0, 2, 3, 5, 7); rauschart([(36 + s, (60 + s, 64 + s if s in (3, 5, 7) else 63 + s, 67 + s, 72 + s)) for s in st], (0, 3, 1, 4, 2, 5, 3, 6), (0, 0, 12, 0) * 4,
        [(b * 16 + p, 72 + s + n, d) for b, s in enumerate(st) for p, n, d in ((0, 7, 2), (2, 12, 2), (4, 7, 2), (6, 15 if s < 3 else 16, 4), (10, 14, 2), (12, 12, 4))], 1, 7400, True, .12, 2)
    misch(saege(hz(48), 20 * S, 3, .012, lambda u: 300 + 3800 * u * u, .35, .3, .05, hz(67)), 0, .14, 0, 0, .7); schluss(20 * S, 79)
def zweiundzwanzig():                  # Goldregen: Läufe in Dreiergruppen, dadurch wiegt sich der Takt
    auftakt(74); rauschart(((38, (62, 66, 69, 74)), (36, (60, 64, 67, 72)), (43, (62, 67, 71, 74)), (45, (61, 64, 69, 73))), (0, 1, 2, 3, 2, 1, 2, 3, 4, 5, 4, 3), (0, None, None, 0, None, None, 0, None, None, 0, None, 0, None, 12, 0, 12), ((0, 78, 3), (3, 81, 3), (6, 86, 6), (16, 79, 3), (19, 84, 3), (22, 88, 6), (32, 83, 3), (35, 86, 3), (38, 91, 6), (48, 85, 3), (51, 88, 3), (54, 93, 10)), 1, 6200, 24, .28)
    for i in range(48): misch(glas(hz((98, 102, 105, 110, 105, 102)[i % 6] - (2 if 12 <= i < 24 else 0)), .1), i * S / 3, .07, sin(i * .7) * .9, .2)
    schluss(16 * S, 74)
BLITZ = ((33, (57, 60, 64, 69)), (41, (60, 65, 69, 72)), (36, (60, 64, 67, 72)), (43, (59, 62, 67, 71)), (40, (59, 64, 68, 71)))
HAKEN = ((0, 76, 2), (2, 81, 2), (4, 84, 3), (7, 83, 1), (8, 81, 4), (12, 79, 2), (14, 81, 2), (16, 77, 4), (20, 84, 3), (23, 83, 1), (24, 81, 6), (32, 79, 2), (34, 84, 2), (36, 88, 3), (39, 86, 1), (40, 84, 4), (44, 83, 2), (46, 84, 2), (48, 86, 4), (52, 83, 3), (55, 81, 1), (56, 79, 6))
def blitz(schlaege, akkorde, ende):    # Nummer 16 in ruhigerem Tempo. Endet ein Takt auf halbem Weg, wird der Rest abgeschnitten
    tempo(schlaege); auftakt(69); rauschart(akkorde, (0, 2, 3, 4, 2, 3, 5, 6), (None, None, 0, 0, None, None, 0, 12) * 2, HAKEN[:-len(ende)] + ende if schlaege == 16 else HAKEN + ende, 1, 7000, False, .14, 2)
    o = int(schlaege * S * R)
    for i in range(o - 480, N): g = max(0, (o - i) / 480); L[i] *= g; Q[i] *= g
    if schlaege == 18: misch(rausch(2 * S, lambda u: 600 + 8000 * u, .35, 1.5 * S, .02, 41), 16 * S, .22)
    schluss(schlaege * S, 81)
def dreiundzwanzig(): blitz(18, BLITZ, ((64, 80, 2), (66, 83, 2), (68, 88, 4)))
def vierundzwanzig(): blitz(16, (*BLITZ[:3], BLITZ[4]), ((48, 80, 3), (51, 83, 3), (54, 86, 2), (56, 88, 8)))
# Geschwister von Nummer 1 und 16 (Eriks Favoriten): heller Lauf, Ohrwurm, treibender Beat, 137 oder 154 Schläge je Minute
VERSETZT = (None, None, 0, 0, None, None, 0, 12) * 2; ROLLT = (None, 0, 0, 12) * 4
def stueck(schlaege, akkorde, lauf, bass, haken, start, ende, farbe=6800, glanz=.15, offen=1.9, doppelt=False):
    tempo(schlaege); auftakt(start); rauschart(akkorde, lauf, bass, haken, 1, farbe, doppelt, glanz, offen); o = int(schlaege * S * R)
    for i in range(o - 480, N): g = max(0, (o - i) / 480); L[i] *= g; Q[i] *= g
    if schlaege == 18: misch(rausch(2 * S, lambda u: 600 + 8000 * u, .35, 1.5 * S, .02, 41), 16 * S, .22)
    schluss(schlaege * S, ende)
def neu1(): stueck(18, (*EINS, (38, (62, 66, 69, 74))), (0, 2, 3, 4, 2, 3, 5, 6), VERSETZT, ((0, 81, 2), (2, 86, 2), (4, 90, 3), (7, 88, 1), (8, 86, 4), (12, 85, 2), (14, 86, 2), (16, 83, 4), (20, 90, 3), (23, 88, 1), (24, 86, 6), (32, 86, 2), (34, 91, 2), (36, 90, 3), (39, 88, 1), (40, 86, 4), (44, 83, 2), (46, 86, 2), (48, 88, 4), (52, 85, 3), (55, 88, 1), (56, 93, 6), (64, 90, 2), (66, 93, 2), (68, 98, 4)), 74, 86)
def neu2(): stueck(16, ((35, (62, 66, 71, 74)), (43, (62, 67, 71, 74)), (38, (62, 66, 69, 74)), (45, (61, 64, 69, 76))), (0, 1, 3, 2, 4, 3, 5, 6, 4, 5, 3, 4, 2, 3, 1, 2), ROLLT, ((0, 78, 3), (3, 83, 3), (6, 86, 4), (10, 85, 2), (12, 83, 4), (16, 79, 3), (19, 83, 3), (22, 86, 4), (26, 88, 2), (28, 86, 4), (32, 81, 3), (35, 86, 3), (38, 90, 4), (42, 88, 2), (44, 86, 4), (48, 85, 3), (51, 88, 3), (54, 93, 10)), 71, 83, 6600, .2)
def neu3(): stueck(18, ((36, (60, 63, 67, 72)), (44, (60, 63, 68, 72)), (39, (58, 63, 67, 70)), (46, (62, 65, 70, 74)), (43, (59, 62, 67, 71))), (0, 4, 1, 5, 2, 6, 3, 5), VERSETZT, ((0, 79, 1), (1, 79, 1), (3, 84, 3), (6, 82, 2), (8, 79, 4), (12, 75, 2), (14, 79, 2), (16, 80, 1), (17, 80, 1), (19, 84, 3), (22, 87, 2), (24, 84, 6), (32, 82, 1), (33, 82, 1), (35, 87, 3), (38, 86, 2), (40, 82, 4), (44, 79, 2), (46, 82, 2), (48, 86, 3), (51, 89, 3), (54, 94, 2), (56, 89, 6), (64, 86, 2), (66, 91, 2), (68, 95, 4)), 72, 84, 7200, .12, 2)
def neu4(): stueck(16, ((40, (64, 68, 71, 76)), (47, (63, 66, 71, 75)), (37, (64, 68, 73, 76)), (45, (64, 69, 73, 76))), (0, 2, 4, 5, 6, 5, 4, 2), VERSETZT, ((0, 83, 2), (2, 80, 2), (4, 83, 2), (6, 88, 4), (10, 87, 2), (12, 83, 4), (16, 87, 2), (18, 83, 2), (20, 87, 2), (22, 90, 4), (26, 88, 2), (28, 87, 4), (32, 88, 2), (34, 85, 2), (36, 88, 2), (38, 92, 4), (42, 90, 2), (44, 88, 4), (48, 85, 2), (50, 88, 2), (52, 93, 3), (55, 92, 1), (56, 95, 8)), 76, 88, 7000, .22)
def neu5():
    stueck(18, ((40, (59, 64, 67, 71)), (36, (60, 64, 67, 72)), (43, (59, 62, 67, 74)), (38, (62, 66, 69, 74)), (47, (59, 63, 66, 71))), (7, 4, 6, 3, 5, 2, 4, 1), ROLLT, ((0, 83, 3), (3, 79, 1), (4, 83, 2), (6, 88, 6), (14, 86, 2), (16, 84, 3), (19, 79, 1), (20, 84, 2), (22, 91, 6), (30, 90, 2), (32, 86, 3), (35, 83, 1), (36, 86, 2), (38, 91, 6), (46, 93, 2), (48, 90, 3), (51, 86, 1), (52, 90, 2), (54, 93, 8), (64, 90, 2), (66, 95, 2), (68, 99, 4)), 76, 88, 6400, .24)
    for i in range(1, 18, 2): torschnare(i * S, .7)
def neu6(): stueck(16, ((38, (62, 66, 69, 74)), (43, (62, 67, 71, 74)), (40, (64, 68, 71, 76)), (45, (64, 69, 73, 76))), (0, 1, 2, 4, 3, 5, 4, 6, 5, 7, 6, 4, 5, 3, 4, 2), (0, None, 0, 12) * 4, ((0, 78, 2), (2, 81, 1), (3, 86, 3), (6, 90, 2), (8, 88, 3), (11, 86, 3), (14, 81, 2), (16, 79, 2), (18, 83, 1), (19, 86, 3), (22, 91, 2), (24, 90, 3), (27, 86, 3), (30, 83, 2), (32, 80, 2), (34, 83, 1), (35, 88, 3), (38, 92, 2), (40, 90, 3), (43, 88, 3), (46, 83, 2), (48, 81, 2), (50, 85, 1), (51, 88, 3), (54, 93, 10)), 74, 93, 7000, .16, 1.8, True)
if __name__ == '__main__':
    nr = int(sys.argv[2]); (eins, zwei, drei, vier, fuenf, sechs, sieben, acht, neun, zehn, elf, zwoelf, dreizehn, vierzehn, fuenfzehn, sechzehn, siebzehn, achtzehn, neunzehn, zwanzig, einundzwanzig, zweiundzwanzig, dreiundzwanzig, vierundzwanzig, neu1, neu2, neu3, neu4, neu5, neu6)[nr - 1]()
    def eff(): return math.sqrt(sum(x * x + y * y for x, y in zip(L, Q)) / 2 / N)
    g = .30 / eff()                     # gleich laut, damit der Vergleich fair ist
    for a in (L, Q):
        for i, x in enumerate(a): a[i] = .94 * tanh(x * g) * min(1, (N - i) / (.05 * R))
    name = ('Helm-1-Regenbogen-Rausch', 'Helm-2-Stahlhelm', 'Helm-3-Kraftfeld', 'Helm-4-Neonnacht', 'Helm-5-Trance', 'Helm-6-Rave', 'Helm-7-Sonnenfahrt', 'Helm-8-Nachtjagd', 'Helm-9-Spielhalle', 'Helm-10-Zuckerrausch', 'Helm-11-Sternenregen', 'Helm-12-Turbobogen', 'Helm-13-Eins-mit-Melodie', 'Helm-14-Eins-Neunziger', 'Helm-15-Eins-mit-Druck', 'Helm-16-Blitzlicht', 'Helm-17-Wolkenflug', 'Helm-18-Glasdisco', 'Helm-19-Feuerwerk', 'Helm-20-Zeitreise', 'Helm-21-Hyperantrieb', 'Helm-22-Goldregen', 'Helm-16a-Blitzlicht-etwas-langsamer', 'Helm-16b-Blitzlicht-deutlich-langsamer', 'Helm-23-Regenbogenblitz', 'Helm-24-Neonregen', 'Helm-25-Laserblitz', 'Helm-26-Zuckerblitz', 'Helm-27-Sternenjagd', 'Helm-28-Regenbogenbruecke')[nr - 1]
    with wave.open(f'{sys.argv[1]}/{name}.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes(struct.pack(f'<{2 * N}h', *(int(v * 32767) for p in zip(L, Q) for v in p)))
    print(name, 'Effektivwert', round(eff(), 3), 'Spitze', round(max(max(map(abs, L)), max(map(abs, Q))), 3), 'je Sekunde', [round(math.sqrt(sum(x * x for x in L[s * R:(s + 1) * R]) / R), 2) for s in range(8)])
