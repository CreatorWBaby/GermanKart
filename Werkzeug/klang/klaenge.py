# Eigene Klänge für SPX Coins und alle Arten von Schub, nur gerechnet. Aufruf: python klaenge.py <Zielordner>
import math, random, struct, sys, wave
R = 48000; PI2 = 2 * math.pi; sin, exp = math.sin, math.exp
def feld(d): return [0.0] * int(d * R)
def glocke(a, t0, f, laut, kling=.35, teile=((1, 1), (2.76, .55), (5.4, .3), (8.93, .14), (.5, .12))):
    for v, g in teile:
        if f * v > 19000: continue
        k = kling / (.6 + v * .4); w = PI2 * f * v / R; o = int(t0 * R)
        for i in range(o, min(len(a), o + int(k * 7 * R))): u = (i - o) / R; a[i] += laut * g * min(1, u / .0012) * exp(-u / k) * sin(w * (i - o))
def ton(a, t0, d, f, laut, form='sinus', an=.01, aus=.08, vib=0):       # f: Funktion der Zeit 0..1
    p = 0
    for i in range(int(d * R)):
        u = i / R; j = int(t0 * R) + i
        if j >= len(a): break
        p += f(u / d) * (1 + vib * sin(PI2 * 7 * u)) / R; q = p % 1
        s = sin(PI2 * p) if form == 'sinus' else sum(sin(PI2 * p * n) / n for n in range(1, 8)) * .6 if form == 'saege' else (sin(PI2 * p) + sin(PI2 * p * 3) / 3 + sin(PI2 * p * 5) / 5)
        a[j] += laut * s * min(1, u / an) * min(1, (d - u) / aus)
def rauschen(a, t0, d, f, q, laut, an=.02, aus=.1, z=None):             # Rauschen durch ein wanderndes Bandfilter
    z = z or random.Random(7); l = b = 0
    for i in range(int(d * R)):
        u = i / R; j = int(t0 * R) + i
        if j >= len(a): break
        g = 2 * sin(math.pi * min(.16, f(u / d) / R)); h = z.uniform(-1, 1) - l - q * b; b += g * h; l += g * b
        a[j] += laut * b * min(1, u / an) * min(1, (d - u) / aus)
def raus(ziel, name, a, spitze):
    m = max(map(abs, a)) or 1; a = [math.tanh(1.25 * x / m) / math.tanh(1.25) * spitze for x in a]; n = int(.012 * R)
    for i in range(n): a[-1 - i] *= i / n
    with wave.open(f'{ziel}/S_{name}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes(struct.pack(f'<{len(a)}h', *(int(x * 32767) for x in a)))
    print(name, round(len(a) / R, 2), 's, RMS', round(math.sqrt(sum(x * x for x in a) / len(a)), 3))
def alle(ziel):
    # Münze: drei winzige Glöckchen kurz hintereinander, wie Kleingeld in der Hand. Mehrere Münzen in Folge klettern die Tonleiter hoch
    for n, f in enumerate((1865, 2093, 2349, 2794, 3136)):
        a = feld(.62); glocke(a, 0, f, .8, .1); glocke(a, .042, f * 1.5, .75, .13); glocke(a, .088, f * 1.25, 1, .2); rauschen(a, 0, .05, lambda u: 9000, .4, .12, .001, .04); raus(ziel, f'muenze{n}', a, .92)
    # Regenbogen-Pad: breiter Luftstoß nach oben mit einer Kette aus Glastönen
    a = feld(1.15); rauschen(a, 0, 1.05, lambda u: 500 + 5200 * u ** .7, .35, .5, .03, .6); ton(a, 0, .8, lambda u: 90 + 190 * u, .5, 'saege', .02, .5)
    for i, v in enumerate((1, 1.125, 1.333, 1.5, 1.687, 2, 2.25)): glocke(a, .03 + i * .055, 988 * v, .3, .16)
    raus(ziel, 'schub_pad', a, .9)
    # Drift: trockener Turbostoß. Jede Stufe tiefer, länger und mit mehr Krach
    for st, (d, tief, hell) in enumerate(((.5, 150, 1500), (.75, 115, 2300), (1.1, 80, 3300)), 1):
        a = feld(d + .1); rauschen(a, 0, d, lambda u: hell * (1 - u) ** 1.4 + 260, .5, .75, .004, d * .7); ton(a, 0, d * .8, lambda u: tief * (1 + 1.1 * exp(-u * 7)), .55 + st * .1, 'saege', .004, d * .6); z = random.Random(st)
        for i in range(st * 5): glocke(a, .02 + z.random() * d * .5, 1400 + z.random() * 2600, .06 + st * .02, .025)
        if st > 1: ton(a, .02, d * .7, lambda u: 420 * st * (1 + .9 * u), .16, 'saege', .02, d * .4)
        raus(ziel, f'schub_drift{st}', a, .7 + st * .08)
    # Bratwurst: brutzelt, dann schiebt eine tiefe Hupe an
    a = feld(1.3); z = random.Random(3); rauschen(a, 0, 1.2, lambda u: 5200 - 1500 * u, .7, .3, .01, .6)
    for i in range(46): rauschen(a, z.random() * .95, .012, lambda u: 6500, .3, .5 * z.random(), .001, .01, z)
    for v in (1, 1.26): ton(a, .05, .75, lambda u: 130 * v * (1 + .75 * min(1, u * 2.2)), .42, 'saege', .015, .35, .012)
    raus(ziel, 'schub_wurst', a, .9)
    # Kaffee: zwei Blubber, dann pfeift der Kessel kurz hoch
    a = feld(.85)
    for i, f in enumerate((300, 410, 360)): ton(a, i * .06, .07, lambda u: f * (1 + 1.3 * u), .6, 'sinus', .006, .03)
    ton(a, .17, .55, lambda u: 1250 + 1150 * u ** .5, .38, 'sinus', .03, .3, .015); ton(a, .17, .55, lambda u: 1870 + 1730 * u ** .5, .2, 'sinus', .03, .3, .015); rauschen(a, .15, .6, lambda u: 6000, .8, .3, .03, .4); raus(ziel, 'schub_kaffee', a, .8)
    # Traumstart: Motor heult auf, die Gänge greifen
    a = feld(1.35)
    for t0, d, u0, u1 in ((0, .3, 95, 240), (.27, .36, 150, 330), (.6, .65, 200, 460)): ton(a, t0, d, lambda u: u0 + (u1 - u0) * u, .6, 'saege', .01, .09); ton(a, t0, d, lambda u: (u0 + (u1 - u0) * u) * 1.505, .25, 'eckig', .01, .09); rauschen(a, t0, .09, lambda u: 1800, .5, .7, .002, .07)
    raus(ziel, 'schub_start', a, .9)
    # Sprungtrick: Feder schnalzt, darüber drei Sterne
    a = feld(.95); ton(a, 0, .5, lambda u: 210 + 430 * u + 70 * sin(u * 42) * (1 - u), .7, 'eckig', .004, .3); rauschen(a, .03, .6, lambda u: 1200 + 3800 * u, .4, .4, .03, .4)
    for i, f in enumerate((1568, 2349, 1976)): glocke(a, .09 + i * .08, f, .45, .18)
    raus(ziel, 'schub_trick', a, .88)
    # Abkürzung: langes Pfeifen durch die Luft, erst hinauf, dann hinab
    a = feld(1.7); bogen = lambda u: sin(math.pi * min(1, u * 1.02)); rauschen(a, 0, 1.65, lambda u: 500 + 3600 * bogen(u), .22, .6, .08, .7); ton(a, .05, 1.4, lambda u: 380 + 620 * bogen(u), .3, 'sinus', .1, .5, .01); ton(a, 0, .25, lambda u: 160 - 90 * u, .7, 'saege', .003, .15); raus(ziel, 'schub_flug', a, .88)
    # Abgesoffen: Motor stottert aus, der Anlasser orgelt, dann springt er wieder an
    a = feld(1.55); z = random.Random(11)
    for i, t0 in enumerate((0, .07, .155, .26, .39)): f0 = 118 - i * 13; ton(a, t0, .075 + i * .012, lambda u: f0 * (1.25 - .5 * u), .85 - i * .09, 'saege', .003, .05); rauschen(a, t0, .08, lambda u: 700 - 60 * i, .6, .6 - i * .07, .002, .06, z)
    for i in range(6): ton(a, .58 + i * .098, .075, lambda u: 88 + 34 * sin(math.pi * u), .5, 'eckig', .012, .03); ton(a, .58 + i * .098, .07, lambda u: 610 + 90 * u, .12, 'saege', .01, .03); rauschen(a, .58 + i * .098, .05, lambda u: 2400, .5, .2, .004, .03, z)
    ton(a, 1.17, .36, lambda u: 70 + 150 * u ** .5, .8, 'saege', .008, .2); rauschen(a, 1.17, .3, lambda u: 900 + 900 * u, .5, .45, .005, .2, z); raus(ziel, 'absauf', a, .88)
# Gewitter: erst grollt und knistert die Wolke, dann ein peitschender Schlag mit langem Nachrollen
def gewitter(ziel):
    a = feld(1.5); z = random.Random(5); rauschen(a, 0, 1.45, lambda u: 90 + 60 * sin(u * 9), .5, .9, .25, .3, z)
    for i in range(26): rauschen(a, .15 + z.random() ** .6 * 1.25, .018, lambda u: 5200, .35, .1 + .3 * z.random(), .001, .012, z)
    ton(a, .1, 1.35, lambda u: 140 + 520 * u * u, .16, 'saege', .3, .1, .02); raus(ziel, 'grollen', a, .6)
    a = feld(2.4); z = random.Random(8)
    for i in range(7): rauschen(a, i * .021 + z.random() * .012, .05, lambda u: 7600 - 5200 * u, .3, 1.5 - i * .12, .0008, .035, z)
    rauschen(a, .02, .5, lambda u: 2600 * (1 - u) ** 2 + 200, .35, 1.3, .002, .4, z); ton(a, .01, .5, lambda u: 120 * (1 - .65 * u), 1.1, 'saege', .003, .35)
    for i in range(5): rauschen(a, .22 + i * .3 + z.random() * .1, .75, lambda u: 210 - 110 * u, .4, .8 * .72 ** i, .1, .5, z)
    raus(ziel, 'donner', a, .95)
gewitter(sys.argv[1]) if 'gewitter' in sys.argv else alle(sys.argv[1])
