# Hörproben für den Spielstart: vier eigene Bass-Drops mit Wasser und Meeresrauschen. Alles gerechnet, keine Aufnahmen.
# Aufruf: python bassdrops.py <Zielordner> [1..19] [feste Spitze]   Der Einschlag liegt jeweils bei T0 Sekunden
import math, random, struct, sys, wave
R = 48000; D = 8.0; T0 = 2.0; N = int(D * R); P2 = 2 * math.pi
def c(f): return 1 - math.exp(-P2 * f / R)
def sm(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
class Bild: # linke und rechte Spur, dazu was in den Hallraum geht
    def __init__(s): s.L = [0.] * N; s.Q = [0.] * N; s.H = [0.] * N; s.J = [0.] * N
    def dazu(s, t0, d, f, pan=0, hall=.3):
        i0 = int((T0 + t0) * R); gl = math.cos((pan + 1) * math.pi / 4) * 1.414; gr = math.sin((pan + 1) * math.pi / 4) * 1.414
        for i in range(max(0, -i0), min(int(d * R), N - i0)):
            y = f(i / R); k = i0 + i; s.L[k] += y * gl; s.Q[k] += y * gr; s.H[k] += y * gl * hall; s.J[k] += y * gr * hall
# Meeresrauschen: drei Brandungswellen nacheinander, je lauter, desto heller, dazu feines Zischen des Schaums
def meer(b, laut, wellen, dumpf=lambda t: 1., seed=1, hall=.12):
    for seite in (0, 1):
        r = random.Random(seed * 10 + seite); z = [0.] * 6; X, Y = (b.L, b.H) if seite == 0 else (b.Q, b.J); k1 = k2 = 0; h = zz = 0
        for i in range(N):
            if i % 64 == 0:
                t = i / R - T0; h = .16
                for tw, auf, ab, g, pan in wellen:
                    x = t - tw - (.09 * pan if seite else -.09 * pan); h += g * (1 + (.35 * pan if seite else -.35 * pan)) * (math.exp(-(x / auf) ** 2) if x < 0 else math.exp(-x / ab))
                d = dumpf(t); k1 = c((320 + 2600 * min(1.3, h)) * d); k2 = c(70); zz = .11 * h * h * d * d; h *= laut * sm(-T0, -T0 + .5, t) * (1 - sm(D - T0 - 1.3, D - T0 - .05, t))
            n = r.uniform(-1, 1); z[0] += k1 * (n - z[0]); z[1] += k1 * (z[0] - z[1]); z[2] += k2 * (z[1] - z[2]); z[3] += .5 * (n - z[3]); y = h * (2.3 * (z[1] - z[2]) + zz * 3 * (n - z[3])); X[i] += y; Y[i] += y * hall
# Blase im Wasser: kurzer Ton, der beim Aufsteigen höher wird, das ist der typische Tropfenklang
def blase(f0, hoch, ab, g):
    ph = [0.]
    def f(t): ph[0] += f0 * (1 + hoch * (1 - math.exp(-t * 26))) / R; return g * math.sin(P2 * ph[0]) * math.exp(-t * ab) * min(1, t * 900)
    return f
def tropfen(b, g=1., t=0.):
    b.dazu(t, .32, blase(520, 1.35, 14, .62 * g), 0, 1.); b.dazu(t + .004, .1, blase(1450, .5, 42, .2 * g), 0, .8)
    for t0, f0, a, p in ((.19, 830, .24, -.4), (.34, 1120, .15, .45), (.52, 690, .13, -.1), (.78, 1380, .07, .55), (1.1, 980, .06, -.5)): b.dazu(t + t0, .22, blase(f0, 1., 24, a * g), p, 1.2)
# Aufspritzendes Wasser, dann viele kleine Tropfen, die zurückfallen
def gischt(b, g, ab=5., hell=.42, n=150, seed=5):
    for s, pan in ((1, -.75), (2, .75)):
        r = random.Random(seed * 7 + s); w = [0.] * 3
        def f(t): x = r.uniform(-1, 1); k = .035 + hell * math.exp(-t * 4); w[0] += k * (x - w[0]); w[1] += k * (w[0] - w[1]); w[2] += .018 * (w[1] - w[2]); return g * (w[1] - w[2]) * (.8 * math.exp(-t * ab) + .2 * math.exp(-t * 1.5)) * min(1, t * 90)
        b.dazu(.015, 3.4, f, pan, .35)
    r = random.Random(seed)
    for k in range(n):
        t0 = .25 + r.expovariate(1 / .5)
        if t0 < 3: b.dazu(t0, .05, blase(r.uniform(800, 3600), .7, r.uniform(60, 120), .07 * g * r.random() ** 1.5 * math.exp(-t0 * .5)), r.uniform(-.9, .9), .5)
# Der Schlag nach Eriks Vergleich: fällt in einer Viertelsekunde von 110 auf 50 Hz und rollt als breites, dunkles Grollen aus.
# Das Grollen sind viele tiefe Eigentöne mit eigener Stärke links und rechts
def schlag(b, g=1., tief=50., hub=60., roll=1., lang=1., weich=.07, seed=3, t0=0.):
    ph = [0.]
    def kern(t): ph[0] += (tief + hub * math.exp(-t * 9)) / R; return g * .72 * math.sin(P2 * ph[0]) * math.exp(-t * 2.3 / lang) * sm(0, weich, t)
    b.dazu(t0, 4.5, kern, 0, .05); r = random.Random(seed); i0 = int((T0 + t0) * R)
    for k in range(64):
        f = 24 * (260 / 24) ** ((k + r.random()) / 64); a = .15 * roll * g * (1 if f < 75 else (75 / f) ** 2.1) * (.75 if f < 32 else 1); ab = (.75 + f / 260) / lang; mitte = r.uniform(-1, 1); ph1 = r.random() * P2
        for X, ver in ((b.L, r.uniform(-1, 1)), (b.Q, r.uniform(-1, 1))): # Zeiger drehen statt Sinus rechnen, das ist viel schneller
            g1 = a * (.72 * mitte + .9 * ver); w = P2 * f / R; co = 2 * math.cos(w); q = ph1 + ver * .9; y1 = math.sin(q - w); y2 = math.sin(q - 2 * w); h = 0
            for i in range(N - i0):
                y = co * y1 - y2; y2 = y1; y1 = y
                if i % 32 == 0: t = i / R; h = g1 * math.exp(-t * ab) * sm(0, weich * 2, t)
                X[i0 + i] += y * h
# Tiefer Ton, der langsam in den Keller gleitet, mit Obertönen für kleine Boxen
def fall(b, g, von, auf, tempo, lang, t0=0.):
    ph = [0., 0.]
    def f(t): x = auf + (von - auf) * math.exp(-t * tempo); ph[0] += x / R; ph[1] += x * 1.005 / R; s = math.sin(P2 * ph[0]) + .35 * math.sin(P2 * ph[1]); h = 1 + 1.8 * math.exp(-t * 2); return g * math.tanh(s * h) / math.tanh(h) * min(1, t * 45) * math.exp(-t / lang) * min(1, (4.8 - t) * 1.2)
    b.dazu(t0, 4.8, f, 0, .06)
# Sog: Rauschen, das vor dem Einschlag anschwillt und kurz davor abreißt
def sog(b, d, g, pause=.07):
    for s, pan in ((1, -.6), (2, .6)):
        r = random.Random(40 + s); z = [0., 0.]
        def f(t): x = t / d; k = .006 + .15 * x ** 3; n = r.uniform(-1, 1); z[0] += k * (n - z[0]); z[1] += k * (z[0] - z[1]); return g * z[1] * x ** 2.4 * min(1, (d - t) * 50)
        b.dazu(-d - pause, d, f, pan, .25)
# Großer dunkler Raum aus acht Echoleitungen, danach auf gute Lautstärke bringen
def fertig(b, name, fest=0., halb=.75): # fest: gleiche Verstärkung für alle Proben, damit der lange Bass überall gleich klingt
    ds = [int(x * R) for x in (.0437, .0531, .0617, .0719, .0823, .0937, .1049, .1163)]; B = [[0.] * d for d in ds]; lp = [0.] * 8; fb = [.5 ** (d / R / halb) for d in ds]; pre = int(.022 * R)
    for i in range(N):
        o = [B[j][i % ds[j]] for j in range(8)]; s = sum(o) * .25; xl = b.H[i - pre] if i >= pre else 0; xr = b.J[i - pre] if i >= pre else 0
        for j in range(8): lp[j] += .30 * ((o[j] - s) * fb[j] - lp[j]); B[j][i % ds[j]] = lp[j] + (xl if j & 1 else xr) * .5
        b.L[i] += .55 * (o[0] + o[2] - o[4] + o[6]); b.Q[i] += .55 * (o[1] - o[3] + o[5] + o[7])
    m = max(max(map(abs, b.L)), max(map(abs, b.Q))); print('Spitze', round(m, 3)); k = 1.35 / (fest or m); e = .93 / math.tanh(1.35); n2 = int(.3 * R)
    L, Q = ([math.tanh(x * k) * e * min(1, (N - i) / n2) for i, x in enumerate(X)] for X in (b.L, b.Q))
    with wave.open(f'{ZIEL}/{name}.wav', 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes(b''.join(struct.pack('<hh', int(max(-1, min(1, x)) * 32767), int(max(-1, min(1, y)) * 32767)) for x, y in zip(L, Q)))
    print('fertig', name, flush=True)
def v1(): # so nah wie möglich am Vergleich, Meer und Tropfen leise darum herum
    b = Bild(); meer(b, .42, ((-1.3, .6, .7, .7, -.5), (.7, .5, 1.3, .8, .4), (3.3, .8, 1.2, .6, -.4)), seed=1); tropfen(b, .55); gischt(b, .55); schlag(b, 1.); fertig(b, 'Bass-Drop-1-Vergleich')
def v2(): # Tropfen in der Stille, dann fällt der Ton in die Tiefe
    b = Bild(); meer(b, .34, ((-1.5, .6, .4, .9, .5), (1.3, .8, 1.6, .9, -.4), (4.1, .9, 1.1, .6, .4)), seed=2); sog(b, .9, .9, .16); tropfen(b, 1.1); gischt(b, .5, 7); schlag(b, .55, roll=.7, seed=8, t0=.05); fall(b, .85, 105, 27, 1.25, 1.7, .05); fertig(b, 'Bass-Drop-2-Tiefer-Fall', halb=.95)
def v3(): # Die Brandung rollt heran und bricht genau auf dem Schlag
    b = Bild(); meer(b, .72, ((-.02, .85, .75, 1.35, .1), (1.5, .5, 1.5, .55, -.6), (3.9, .8, 1.1, .5, .6)), seed=3); sog(b, 1.6, .8, .0); gischt(b, 1.25, 2.8, .5, 260); tropfen(b, .35, .05); schlag(b, 1.15, 46, 75, 1.15, 1.15, .035, 12); fertig(b, 'Bass-Drop-3-Grosse-Welle')
def v4(): # Mit dem Schlag taucht man unter: alles wird dumpf, Blasen steigen auf, dann kommt das Meer zurück
    b = Bild(); meer(b, .46, ((-1.0, .7, .9, .85, -.4), (.4, .3, 2.4, .9, .2), (3.9, .7, 1.2, .62, -.3)), lambda t: 1 - .9 * sm(-.02, .12, t) + .9 * sm(2.2, 3.7, t), 4); tropfen(b, .8); gischt(b, .45, 9, .3, 30); schlag(b, 1., 41, 70, 1.25, 1.35, .05, 21); r = random.Random(9)
    for k in range(90): t0 = .25 + 2.6 * r.random() ** 1.3; b.dazu(t0, .16, blase(r.uniform(170, 620), r.uniform(.5, 1.2), r.uniform(18, 38), .17 * r.random() ** 1.3 * math.exp(-t0 * .4)), r.uniform(-.8, .8), .6)
    fertig(b, 'Bass-Drop-4-Unter-Wasser', halb=1.1)
# Langgezogener Bass: schwillt nach dem Bumm an, während DLSS aus dem Wasser kommt (Sekunde 0,95 bis 2,1 nach dem Einschlag), steht dann und klingt aus
def lang(b, g, von, auf, t0=.28, voll=2.1, ende=3.5, aus=1.3, farbe=1.):
    d = ende + aus - t0
    for s, pan in ((1, -.55), (2, .55)):
        ph = [0.] * 3; r = random.Random(60 + s); st = [r.random() for _ in ph]; z = [0., 0.]
        def f(t):
            u = t + t0; x = sm(t0, voll, u); w = von + (auf - von) * x; offen = farbe * (70 + 330 * x * x) * (1 - .6 * sm(ende, ende + aus, u)); k = c(offen); y = 0
            for j, v in enumerate((1, 1.0012, .9988)):
                ph[j] += w * v * (1 + .0005 * s) / R; q = P2 * (ph[j] + st[j] * .12); y += math.sin(q) + .55 * math.sin(2 * q) + .36 * math.sin(3 * q) + .24 * math.sin(4 * q) + .17 * math.sin(5 * q) + .12 * math.sin(6 * q)
            z[0] += k * (y - z[0]); z[1] += k * (z[0] - z[1]); return g * .42 * math.tanh(1.1 * z[1]) * (.10 + .90 * x) * min(1, t * 6) * (1 - sm(ende, ende + aus, u)) * (1 + .07 * math.sin(P2 * 3.1 * u + s))
        b.dazu(t0, d, f, pan, .10)
def szene(name, von, auf, farbe): # genau im Takt der Szene: Logo fällt früh, kurzer harter Bumm, Atempause, langer Bass
    global T0, D, N
    T0, D = .85, 6.2; N = int(D * R); b = Bild(); meer(b, .30, ((-.6, .5, .5, .7, -.3), (1.9, .8, 1.6, .9, .3)), seed=6); sog(b, .6, .6, .05)
    ph = [0.]
    def bumm(t): ph[0] += (48 + 120 * math.exp(-t * 26)) / R; return 1.55 * math.tanh(1.7 * math.sin(P2 * ph[0])) * math.exp(-t * 8.5) * min(1, t * 400)
    b.dazu(0, .9, bumm, 0, .12); schlag(b, .55, 48, 80, .9, .42, .012, 31); tropfen(b, .55, .01); gischt(b, .85, 5.5, .45, 130); lang(b, 1., von, auf, farbe=farbe); fertig(b, name, halb=.8)
def v5(): szene('Bass-Drop-5-Bumm-und-steigend', 33, 49, 1.1)
def v6(): szene('Bass-Drop-6-Bumm-und-tief', 52, 36.7, .8)
# Gleiche Szene wie Probe 5, der lange Bass bleibt unverändert, nur der Einschlag ist neu
def einschlag(name, drop, von=33, bis=49):
    global T0, D, N
    T0, D = .85, 6.2; N = int(D * R); b = Bild(); meer(b, .30, ((-.6, .5, .5, .7, -.3), (1.9, .8, 1.6, .9, .3)), seed=6); drop(b); lang(b, 1., von, bis, farbe=1.1); fertig(b, name, FEST, .8)
def d1(b): # Kino-Boom wie im Vergleich: kein Klicken, rund, breit, rollt unter den langen Bass
    sog(b, .7, .55, .10); schlag(b, 1.15, 50, 60, 1.25, .62, .045, 3); gischt(b, .55, 4.5, .30, 90); tropfen(b, .25, .02)
def d2(b): # Echter Platscher: flacher Aufschlag, dann schließt sich das Loch im Wasser mit einem tiefen Glucksen
    r = random.Random(77); z = [0., 0.]
    def klatsch(t): n = r.uniform(-1, 1); z[0] += .16 * (n - z[0]); z[1] += .012 * (z[0] - z[1]); return 2.3 * (z[0] - z[1]) * math.exp(-t * 26) * min(1, t * 1500)
    b.dazu(0, .3, klatsch, 0, .5); schlag(b, .8, 58, 45, .6, .36, .010, 12); gischt(b, 1.5, 3.6, .5, 260, 8)
    ph = [0.]
    def gluck(t): ph[0] += (62 + 95 * (1 - math.exp(-t * 7))) / R; return 1.05 * math.sin(P2 * ph[0]) * sm(0, .03, t) * math.exp(-t * 8.5)
    b.dazu(.20, .7, gluck, 0, .25)
    for k in range(26): t0 = .26 + .9 * r.random() ** 1.5; b.dazu(t0, .16, blase(r.uniform(190, 560), r.uniform(.5, 1.1), r.uniform(20, 36), .17 * r.random()), r.uniform(-.7, .7), .5)
def d3(b): # Sub-Drop: der Ton stürzt beim Eintauchen von oben in den Keller, mit weichem Anschlag
    sog(b, .8, .7, .03); ph = [0., 0.]
    def sturz(t): x = 27 + 118 * math.exp(-t * 4.6); ph[0] += x / R; ph[1] += x * 1.006 / R; h = 1 + 1.4 * math.exp(-t * 5); return 1.25 * math.tanh(h * (math.sin(P2 * ph[0]) + .25 * math.sin(P2 * ph[1]))) * sm(0, .02, t) * math.exp(-t * 2.5) * (1 - sm(1.0, 1.35, t))
    b.dazu(0, 1.35, sturz, 0, .10); schlag(b, .35, 50, 60, .9, .5, .04, 15); gischt(b, .75, 5, .42, 120); tropfen(b, .35, .01)
def d4(b): # Doppelschlag wie ein Herzschlag unter Wasser: erst der Aufprall, kurz danach der große dumpfe Boom mit Nachhall
    schlag(b, .55, 70, 90, .4, .22, .008, 41); gischt(b, .9, 7, .48, 120); tropfen(b, .5, 0.); schlag(b, 1.2, 43, 50, 1.3, .55, .03, 42, .21); ph = [0.]
    def dumpf(t): ph[0] += (38 + 46 * math.exp(-t * 12)) / R; return .75 * math.sin(P2 * ph[0]) * sm(0, .025, t) * math.exp(-t * 4)
    b.dazu(.21, 1.2, dumpf, 0, .35)
# Etwas fällt ins Wasser, ganz ohne Trommel: Der Klang besteht aus Luftblasen. Jede klingt nach ihrer Größe (3,26 / Radius in Metern = Hertz) und verstummt so schnell wie in echtem Wasser
def luftblase(b, t0, radius, g, pan, steigt=.1, hall=.3, an=.0006):
    f0 = 3.26 / radius; ab = .13 / radius + .0072 * radius ** -1.5; ph = [0.]
    def f(t): ph[0] += f0 * (1 + steigt * ab * t) / R; return g * math.sin(P2 * ph[0]) * math.exp(-ab * t) * min(1, t / an)
    b.dazu(t0, min(1.2, 6.5 / ab), f, pan, hall)
def platsch(ziel, gross, g, klatsch, loecher, blasen, dauer, tropfenzahl, nachhall, seed):
    b = Bild()
    r = random.Random(seed)
    for s, pan in ((1, -.35), (2, .35)): # Aufschlag: kurzes Klatschen der Oberfläche
        q = random.Random(seed * 3 + s); z = [0.] * 4; k2 = c(160 / gross)
        def f(t): k = c(700 + 5200 * math.exp(-t * 55)); z[0] += k * (q.uniform(-1, 1) - z[0]); z[1] += k * (z[0] - z[1]); z[2] += k2 * (z[1] - z[2]); return g * klatsch * (z[1] - z[2]) * math.exp(-t * 30 / gross) * min(1, t / .0012)
        b.dazu(0, .3, f, pan, .35)
    for t0, radius, a, steigt in loecher: luftblase(b, t0, radius, g * a, r.uniform(-.12, .12), steigt, .35, .006) # das Loch im Wasser schließt sich: tiefes Plumpsen
    for k in range(blasen): # die Krone: viele hundert Blasen, erst dicht, dann immer weniger
        t0 = .006 + r.expovariate(1 / dauer); radius = .0005 * (.012 * gross / .0005) ** (r.random() ** 1.7)
        if t0 < 3: luftblase(b, t0, radius, g * .30 * r.random() ** 2.2 * (radius / .003) ** .12 * math.exp(-t0 * .9), r.uniform(-.85, .85), r.uniform(0, .22), .3)
    gischt(b, g * 1.5 * gross ** .35, 6.5 / gross ** .55, .55, 0, seed) # feiner Sprühregen dazwischen
    for k in range(tropfenzahl): # hochgeschleuderte Tropfen fallen zurück, jeder macht einen kleinen Plitsch
        t0 = .30 * gross ** .5 + r.gammavariate(2.2, nachhall / 2.2)
        if t0 < 4: luftblase(b, t0, r.uniform(.0009, .0032), g * .24 * r.random() ** 2 * math.exp(-t0 * .45), r.uniform(-.95, .95), r.uniform(.05, .3), .5)
    m = 1.55 / max(max(map(abs, b.L)), max(map(abs, b.Q))) # jede Größe gleich laut
    for X, Y in ((ziel.L, b.L), (ziel.Q, b.Q), (ziel.H, b.H), (ziel.J, b.J)):
        for i in range(N): X[i] += Y[i] * m
def w1(): einschlag('Wasser-1-Kleiner-Platsch', lambda b: platsch(b, .8, 1.25, 1.3, ((.055, .0125, .85, .16), (.15, .0085, .28, .2)), 420, .11, 45, .55, 51))
def w2(): einschlag('Wasser-2-Schwerer-Platsch', lambda b: platsch(b, 1.6, 1.3, 2.0, ((.10, .0235, .95, .2), (.19, .0165, .42, .2), (.31, .0115, .22, .25)), 1100, .20, 110, .75, 52))
def w3(): einschlag('Wasser-3-Grosser-Brocken', lambda b: platsch(b, 2.8, 1.25, 2.6, ((.16, .043, .95, .22), (.27, .029, .5, .22), (.40, .019, .26, .25)), 2400, .34, 220, 1.0, 53))
# Echte Aufnahme: ein großer Stein fällt in ein Wasserbecken (CC0, siehe aufnahmen/QUELLEN.txt). Berührung bei 0,13 s der Datei, tempo unter 1 macht den Brocken größer
def aufnahme(b, tempo, g, hall, bass=0., ton=47): # bass hebt nur das Eintauchen an: die Tiefen der Aufnahme selbst und ein Ton darunter, der ihrer Lautstärke folgt
    import os
    w = wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'aufnahmen', 'platsch_bigsoundbank_1521.wav')); q = w.readframes(w.getnframes()); x = [int.from_bytes(q[i:i + 3], 'little', signed=True) / 8388608 for i in range(0, len(q), 3)]; n = len(x); lp = 0; kt = c(260); i0 = int((T0 - .13 / tempo) * R)
    breit = [(int(.0113 * R), .22, 1), (int(.0171 * R), .17, -1), (int(.0237 * R), .13, 1)] # frühe Rückwürfe links und rechts verschieden, so wird die Aufnahme breit
    def hol(k): p = k * tempo; j = int(p); return x[j] + (p - j) * (x[j + 1] - x[j]) if 0 <= j < n - 1 else 0.
    for k in range(min(N - i0, int(n / tempo))):
        y = hol(k); l = q2 = y
        for d, a, s in breit: z = hol(k - d) * a; l += z * s; q2 -= z * s
        aus = min(1, (n / tempo - k) / (.4 * R)); b.L[i0 + k] += l * g * aus; b.Q[i0 + k] += q2 * g * aus; b.H[i0 + k] += y * g * hall; b.J[i0 + k] += y * g * hall
    if bass:
        t1 = t2 = e = ph = 0.; kb = c(125)
        for k in range(int(1.1 * R)):
            t = k / R - .13 / tempo; y = hol(k); t1 += kb * (y - t1); t2 += kb * (t1 - t2); h = abs(t2); e += (h - e) * (.004 if h > e else .00022); w = sm(-.02, .03, t) * (1 - sm(.55, .9, t))
            ph += ton * (1 + 26 / 47 * math.exp(-max(0, t - .22) * 9)) / R; z = bass * w * g * (1.5 * t2 * ton / 47 + 2.1 * (47 / ton) ** .5 * e * math.sin(P2 * ph)); b.L[i0 + k] += z; b.Q[i0 + k] += z; b.H[i0 + k] += z * .08; b.J[i0 + k] += z * .08
def a3(): einschlag('Echt-2-mehr-Bass', lambda b: aufnahme(b, .74, 1.5, .18, .8))
def a4(): einschlag('Echt-2-viel-Bass', lambda b: aufnahme(b, .74, 1.5, .18, 1.15))
def a5(): einschlag('Tiefer-1-nur-Eintauchen', lambda b: aufnahme(b, .74, 1.5, .18, 1.15, 37))
def a6(): einschlag('Tiefer-2-beide-Baesse', lambda b: aufnahme(b, .74, 1.5, .18, 1.15, 37), 28, 41)
def a1(): einschlag('Echt-1-Natur', lambda b: aufnahme(b, 1., 1.5, .10))
def a2(): einschlag('Echt-2-Groesser-und-tiefer', lambda b: aufnahme(b, .74, 1.5, .18))
def n1(): einschlag('Drop-A-Kino-Boom', d1)
def n2(): einschlag('Drop-B-Echter-Platscher', d2)
def n3(): einschlag('Drop-C-Sturz-in-die-Tiefe', d3)
def n4(): einschlag('Drop-D-Doppelschlag', d4)
if __name__ == '__main__':
    ZIEL = sys.argv[1]; FEST = float(sys.argv[3]) if len(sys.argv) > 3 else 0.; (v1, v2, v3, v4, v5, v6, n1, n2, n3, n4, w1, w2, w3, a1, a2, a3, a4, a5, a6)[int(sys.argv[2]) - 1]()
