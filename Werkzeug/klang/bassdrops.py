# Hörproben für den Spielstart: vier eigene Bass-Drops mit Wasser und Meeresrauschen. Alles gerechnet, keine Aufnahmen.
# Aufruf: python bassdrops.py <Zielordner> [1..6]   Der Einschlag liegt jeweils bei T0 Sekunden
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
def fertig(b, name, duck=0., halb=.75):
    ds = [int(x * R) for x in (.0437, .0531, .0617, .0719, .0823, .0937, .1049, .1163)]; B = [[0.] * d for d in ds]; lp = [0.] * 8; fb = [.5 ** (d / R / halb) for d in ds]; pre = int(.022 * R)
    for i in range(N):
        o = [B[j][i % ds[j]] for j in range(8)]; s = sum(o) * .25; xl = b.H[i - pre] if i >= pre else 0; xr = b.J[i - pre] if i >= pre else 0
        for j in range(8): lp[j] += .30 * ((o[j] - s) * fb[j] - lp[j]); B[j][i % ds[j]] = lp[j] + (xl if j & 1 else xr) * .5
        b.L[i] += .55 * (o[0] + o[2] - o[4] + o[6]); b.Q[i] += .55 * (o[1] - o[3] + o[5] + o[7])
    m = max(max(map(abs, b.L)), max(map(abs, b.Q))); k = 1.35 / m; e = .93 / math.tanh(1.35); n2 = int(.3 * R)
    L, Q = ([math.tanh(x * k) * e * min(1, (N - i) / n2) for i, x in enumerate(X)] for X in (b.L, b.Q))
    with wave.open(f'{ZIEL}/{name}.wav', 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes(b''.join(struct.pack('<hh', int(x * 32767), int(y * 32767)) for x, y in zip(L, Q)))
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
if __name__ == '__main__':
    ZIEL = sys.argv[1]; (v1, v2, v3, v4, v5, v6)[int(sys.argv[2]) - 1]()
