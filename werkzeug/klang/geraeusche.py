"""Geräusche von GermanKart, komplett berechnet: Motoren, Reifen, Untergrund, Umgebung, Publikum und Items.

Motoren entstehen wie in echt: Jede Zündung ist ein Druckstoß, jeder ein wenig anders. Die Stöße laufen durch
ein Auspuffrohr mit Eigenklang, dazu kommen Ansaugen, Ventile und Fahrtwind.
"""
import numpy as np
from scipy import signal
from band import SR, eq, druck, falten, raumklang

R = np.random.default_rng(7)


def rauschen(n, farbe=0.0):
    """Rauschen, farbe 0 weiß, 1 rosa, 2 braun"""
    x = np.fft.rfft(R.standard_normal(n))
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 20)
    y = np.fft.irfft(x * (f / 1000) ** (-farbe / 2), n)
    return y / (y.std() + 1e-12)


def band(x, lo, hi, n=2):
    return signal.sosfilt(signal.butter(n, (lo, min(hi, SR * .49)), 'band', fs=SR, output='sos'), x)


def tief(x, f, n=2):
    return signal.sosfilt(signal.butter(n, f, 'low', fs=SR, output='sos'), x)


def hoch(x, f, n=2):
    return signal.sosfilt(signal.butter(n, f, 'high', fs=SR, output='sos'), x)


def glatt(x, zeit):
    """Weicher Verlauf"""
    n = max(1, int(zeit * SR))
    return signal.sosfiltfilt(signal.butter(1, min(.99, 1 / (np.pi * n) * 2), 'low', output='sos'), x)


def kurve(punkte, n):
    t, v = zip(*punkte)
    return np.interp(np.arange(n) / SR, t, v)


def huelle(n, an, ab):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(an, 1e-4)) * np.exp(-np.maximum(0, t - an) / ab)


def norm(x, pegel=.9):
    return x / (np.max(np.abs(x)) + 1e-9) * pegel


# ---------- Motoren ----------
# zuend: Zündungen je Umdrehung, un: Ungleichheit der Zylinder, rohr: Auspufflänge in Metern, dumpf: Schalldämpfer in Hz,
# rau: Anteil Luftrauschen, blech: Klappern, dreh: Leerlauf und Höchstdrehzahl
MOTOREN = {
    'knatter': dict(zuend=1, un=[1], rohr=.62, dumpf=3200, rau=.35, blech=.18, dreh=(1500, 7600), saett=2.6, tiefe=.7),            # Zweitakter wie am Mofa
    'boxer': dict(zuend=2, un=[1, .78, .94, .7], rohr=1.05, dumpf=2300, rau=.28, blech=.12, dreh=(900, 5200), saett=2.0, tiefe=1.0),   # luftgekühlt, tuckert
    'trecker': dict(zuend=1, un=[1, .9], rohr=1.7, dumpf=1500, rau=.3, blech=.35, dreh=(620, 2900), saett=2.4, tiefe=1.3),           # Diesel
    'acht': dict(zuend=4, un=[1, .7, .9, .62, 1, .8, .66, .95], rohr=1.35, dumpf=2600, rau=.25, blech=.06, dreh=(800, 5600), saett=2.2, tiefe=1.15),
    'strom': dict(zuend=0, dreh=(300, 9000), saett=1.2, tiefe=.5),                                                                # Elektromotor
}


def motor(art, dreh, last):
    """dreh 0..1 zwischen Leerlauf und Höchstdrehzahl, last 0..1 Gas. Beide als Verlauf je Abtastwert"""
    m, n = MOTOREN[art], len(dreh)
    u = m['dreh'][0] + (m['dreh'][1] - m['dreh'][0]) * np.clip(dreh, 0, 1.25)
    if art == 'strom':
        ph = np.cumsum(u / 60) / SR
        y = np.zeros(n)
        for h, a in ((6, .5), (12, .32), (18, .1), (24, .2), (48, .1)):
            y += a * np.sin(2 * np.pi * h * ph + .4 * np.sin(2 * np.pi * ph)) * (.4 + .6 * last)
        traeger = 5200 + 900 * np.sin(np.cumsum(u) / SR * .002)
        y += .05 * np.sin(2 * np.pi * np.cumsum(traeger) / SR + 2 * np.sin(2 * np.pi * 6 * ph)) * last
        return y * .5 + tief(rauschen(n, 1), 900) * .06 * (.3 + dreh)
    u = u * (1 + .012 * glatt(rauschen(n), .05) / .2 * (1 - .6 * dreh))                 # der Leerlauf schwankt ein wenig
    ph = np.cumsum(u / 60 * m['zuend']) / SR
    k = np.floor(ph).astype(int)
    an = np.flatnonzero(np.diff(k, prepend=k[0]))
    un = np.array(m['un'])
    kraft = un[np.arange(len(an)) % len(un)] * (1 + .16 * R.standard_normal(len(an))) * (.42 + .58 * last[an])
    kraft = np.where((last[an] < .15) & (R.random(len(an)) < .07) & (dreh[an] > .4), kraft * 3.0, kraft)     # Knallen im Schubbetrieb
    stoss = np.zeros(n)
    versatz = np.clip(an + (R.standard_normal(len(an)) * SR / np.maximum(u[an] / 60 * m['zuend'], 1) * .012).astype(int), 0, n - 1)
    np.add.at(stoss, versatz, kraft)
    nk = int(.03 * SR)
    t = np.arange(nk) / SR
    druckstoss = (np.exp(-t / .0032) - np.exp(-t / .0006)) - .35 * np.exp(-((t - .009) / .003) ** 2)
    x = signal.fftconvolve(stoss, druckstoss)[:n]
    # Luft, die mit jedem Stoß durchs Rohr faucht
    fauch = signal.fftconvolve(stoss, np.exp(-t / .006))[:n]
    x += hoch(rauschen(n, .7), 500) * fauch * m['rau'] * (.4 + .9 * last)
    # Auspuffrohr: der Schall läuft hin und her, hohe Töne gehen schneller verloren
    d = int(2 * m['rohr'] / 343 * SR)
    a = np.zeros(d + 3)
    a[0], a[d], a[d + 1], a[d + 2] = 1, .17, .34, .17
    rohr = signal.lfilter([1], a, x)
    y = .55 * x + .75 * rohr
    y = tief(y, m['dumpf'], 1) + .22 * hoch(y, m['dumpf'])
    for f, q, g in ((95 * m['tiefe'] ** -1, 2.2, 1.1), (210, 3, .7), (430, 4, .55), (980, 5, .4)):       # Rahmen und Karosserie schwingen mit
        b, c = signal.iirpeak(f, q, fs=SR)
        y += g * signal.lfilter(b, c, x)
    # Ventile, Kette, Blech
    ph2 = ph * 2 % 1
    tick = np.zeros(n)
    tick[np.flatnonzero(np.diff(ph2, prepend=0) < -.5)] = 1
    tick = signal.fftconvolve(tick * (1 + .5 * R.standard_normal(n)), np.exp(-t / .0011) * np.sin(2 * np.pi * 3400 * t))[:n]
    y += m['blech'] * (tick + .3 * band(rauschen(n), 2200, 5200) * np.abs(tief(x, 80)))
    # Ansaugen: dumpfes Röhren unter Last
    y += .5 * last * band(np.maximum(0, x), 160, 620)
    y = y / (np.percentile(np.abs(y), 99.5) + 1e-9)
    y = np.tanh(y * m['saett'] * (.38 + .34 * last)) * (.5 + .5 * last ** .6)
    return eq(tief(hoch(y, 45), 7500, 1), 'glocke', 2600, -3)


# ---------- Reifen und Untergrund ----------
def drift(n, stufe=None):
    """Reifen quietschen: haften, rutschen, haften, dazu Gummiabrieb"""
    langsam, schnell = glatt(rauschen(n), .12), glatt(rauschen(n), .02)
    f = 760 + 75 * np.clip(langsam / langsam.std(), -2, 2) + 22 * np.clip(schnell / schnell.std(), -2, 2)
    y = np.zeros(n)
    for v, a in ((1, 1), (1.032, .7), (1.505, .45), (2.02, .35)):
        ph = np.cumsum(f * v * (1 + .012 * glatt(rauschen(n), .004) / .5)) / SR
        saege = 2 * (ph % 1) - 1
        y += a * saege
    y = band(y, 620, 3600) * (.65 + .35 * np.clip(glatt(rauschen(n), .012) / .3, -1, 1))
    return y * .32 + band(rauschen(n), 500, 2600) * .16


def funken(n, stufe):
    """Knistern und Sirren der Drift-Funken, höher mit jeder Stufe"""
    y = np.zeros(n)
    dichte = (30, 55, 90)[stufe]
    for _ in range(int(n / SR * dichte)):
        a = R.integers(0, n)
        l = min(n - a, int(.05 * SR))
        t = np.arange(l) / SR
        f = R.uniform(2600, 5200) * (1 + .22 * stufe)
        y[a:a + l] += R.uniform(.2, 1) * np.exp(-t / R.uniform(.004, .016)) * np.sin(2 * np.pi * f * t)
    t = np.arange(n) / SR
    g = (392, 523.25, 659.25)[stufe]
    sirr = sum(np.sin(2 * np.pi * g * k * t * (1 + .002 * np.sin(2 * np.pi * 9 * t + k))) / k for k in (1, 2, 3, 5)) * (.6 + .4 * np.sin(2 * np.pi * 22 * t))
    return y * .3 + sirr * .06


def zuender(stufe):
    """Neue Drift-Stufe: kurzer Funkenschlag mit Ton nach oben"""
    n = int(.45 * SR)
    t = np.arange(n) / SR
    g = (392, 523.25, 659.25)[stufe]
    y = sum(np.sin(2 * np.pi * g * v * t) * np.exp(-np.maximum(0, t - d) / .13) * (t > d) / (1 + i) for i, (v, d) in enumerate(((1, 0), (1.5, .05), (2, .1), (3, .1), (4.01, .1))))
    return y * .4 + band(rauschen(n), 3000, 9000) * huelle(n, .002, .05) * .4


def rollen(art, n, tempo):
    """Rollgeräusch je Untergrund. tempo 0..1 als Verlauf"""
    y = tief(rauschen(n, 1), 420) * .32 + band(rauschen(n, 1), 400, 1800) * .12
    y *= tempo
    weg = np.cumsum(tempo * 28) / SR                                                    # Meter
    def stoesse(abstand, streu, kern, laut=1.0):
        k = np.floor(weg / abstand)
        an = np.flatnonzero(np.diff(k, prepend=k[0]))
        z = np.zeros(n)
        an = np.clip(an + (R.standard_normal(len(an)) * streu * SR).astype(int), 0, n - 1)
        np.add.at(z, an, 1 + .5 * R.standard_normal(len(an)))
        return signal.fftconvolve(z, kern)[:n] * laut
    t = np.arange(int(.09 * SR)) / SR
    moden = lambda fs, ab: sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * t) for f, a, d in fs) * np.minimum(1, t / .0006) if ab else 0
    if art == 'pflaster':
        y += stoesse(.62, .002, moden([(82, 1, .02), (165, .7, .014), (390, .4, .007), (1150, .22, .003)], 1), .55) + band(rauschen(n), 900, 3200) * np.abs(stoesse(.31, .002, np.exp(-t / .006))) * .11
    if art == 'holz':
        y += stoesse(1.15, .001, moden([(118, 1, .035), (214, .8, .028), (371, .55, .02), (640, .3, .012), (1320, .16, .006)], 1), .8)
    if art == 'gras':
        y = tief(rauschen(n, 1), 300) * .3 * tempo + band(rauschen(n), 2600, 9000) * (.5 + .5 * np.clip(glatt(rauschen(n), .01) / .3, -1, 1)) * .16 * tempo + stoesse(.8, .012, moden([(64, 1, .03), (120, .5, .02)], 1), .5)
    if art == 'wasser':
        y = tief(rauschen(n, 1), 700) * .3 * tempo + band(rauschen(n), 700, 7000) * (.6 + .4 * np.clip(glatt(rauschen(n), .02) / .25, -1, 1)) * .3 * tempo + blasen(n, 70) * .5
    if art == 'metall':
        y += stoesse(.9, .001, moden([(233, 1, .05), (547, .7, .04), (1240, .45, .03), (2310, .3, .02)], 1), .35)
    return y


def blasen(n, dichte):
    """Wassertropfen und Blasen: kurze Töne, die nach oben gleiten"""
    y = np.zeros(n)
    for _ in range(int(n / SR * dichte)):
        a, r = R.integers(0, n), R.uniform(.8, 4.5)
        f = 3260 / r
        l = min(n - a, int(.03 * r * SR))
        t = np.arange(l) / SR
        y[a:a + l] += R.uniform(.1, 1) * np.exp(-t * (130 / r + 40)) * np.sin(2 * np.pi * f * t * (1 + t * R.uniform(0, 9)))
    return y


# ---------- Umgebung ----------
def moewe(l=.9):
    """Möwenruf: rauer Ton, der erst steigt und dann abfällt"""
    y = []
    for i in range(R.integers(3, 6)):
        n = int(R.uniform(.22, .42) * (1.5 if i == 0 else 1) * SR)
        t = np.linspace(0, 1, n)
        f = (980 + 620 * np.sin(np.pi * t ** .55) - 240 * t) * R.uniform(.95, 1.05)
        ph = np.cumsum(f) / SR
        z = sum(a * np.sin(2 * np.pi * h * ph + .7 * np.sin(2 * np.pi * 73 * t * n / SR)) for h, a in ((1, .5), (2, 1), (3, .7), (4, .35), (5, .2)))
        y += [z * np.sin(np.pi * t ** .7) ** .8 * (1 - .1 * i), np.zeros(int(R.uniform(.04, .12) * SR))]
    return band(np.concatenate(y), 700, 6500) * .3


def schiffshorn(l=3.4, f=87.3):
    n = int(l * SR)
    t = np.arange(n) / SR
    ph = np.cumsum(f * (1 - .03 * np.exp(-t / .12))) / SR
    y = sum(np.sin(2 * np.pi * h * ph + h) * g for h, g in zip(range(1, 24), (.5, .9, 1, .85, .8, .55, .5, .4, .3, .25, .2, .17, .14, .12, .1, .08, .07, .06, .05, .04, .03, .03, .02)))
    y += sum(np.sin(2 * np.pi * h * ph * 1.498 + h) / h for h in range(1, 14)) * .8
    y = np.tanh(y * .8) + band(rauschen(n), 200, 1400) * .05
    return y * np.minimum(1, t / .16) * np.clip((l - t) / .35, 0, 1) * .5


def wellen(n):
    y = np.zeros((n, 2))
    for k in (0, 1):
        g = np.clip(.45 + .55 * glatt(rauschen(n), .7) / (glatt(rauschen(n), .7).std() * 2 + 1e-9), .08, 1.4)
        y[:, k] = band(rauschen(n, 1), 180, 3800) * g * .25 + blasen(n, 9) * .18 * g
    return y


VOKAL = {'a': ((800, 1), (1250, .6), (2700, .25)), 'e': ((530, 1), (1850, .5), (2500, .3)), 'o': ((480, 1), (850, .6), (2500, .12)), 'u': ((330, 1), (750, .35), (2400, .06)), 'ä': ((700, 1), (1650, .6), (2600, .3))}


def stimme(n, f0, vok, rau=.25):
    """Eine Stimme: Stimmlippen als Impulse, der Mund als Resonanz"""
    ph = np.cumsum(f0 * (1 + .012 * glatt(rauschen(n), .02) / .3)) / SR
    q = np.maximum(0, np.sin(2 * np.pi * ph)) ** 3 - .25 + rauschen(n) * rau * .3
    y = np.zeros(n)
    for f, a in VOKAL[vok]:
        b, c = signal.iirpeak(f * R.uniform(.9, 1.13), 7, fs=SR)
        y += a * signal.lfilter(b, c, q)
    return y


def publikum(n, stimmung, leute=70):
    """Menge aus vielen Einzelstimmen, Klatschen und Pfiffen. stimmung 0..1 als Verlauf"""
    y = np.zeros((n, 2))
    for i in range(leute):
        a = 0
        frau = R.random() < .5
        s, c = np.sin((.1 + .8 * R.random()) * np.pi / 2), 0
        c = np.sqrt(1 - s * s)
        while a < n:
            l = min(n - a, int(R.uniform(.35, 1.3) * SR))
            m = stimmung[a]
            if R.random() < .16 + .8 * m and l > 2000:
                t = np.linspace(0, 1, l)
                f = (R.uniform(260, 460) if frau else R.uniform(140, 280)) * (1 + .5 * m) * (1 + R.uniform(-.1, .35) * np.sin(np.pi * t ** R.uniform(.5, 1.4)))
                z = stimme(l, f, R.choice(list('aaeoäu'))) * np.sin(np.pi * t) ** .6 * (.2 + m) * R.uniform(.3, 1)
                y[a:a + l, 0] += z * s
                y[a:a + l, 1] += z * c
            a += int(l * R.uniform(.7, 1.6))
    kl = np.zeros((n, 2))
    for i in range(leute):
        tempo, a = R.uniform(.2, .3), R.uniform(0, .4)
        s = R.uniform(.15, 1)
        while a < n / SR - .05:
            j = int(a * SR)
            if R.random() < stimmung[j]:
                kl[j, 0] += s * R.uniform(.4, 1); kl[min(n - 1, j + R.integers(0, 40)), 1] += (1.1 - s) * R.uniform(.4, 1)
            a += tempo * R.uniform(.92, 1.08)
    t = np.arange(int(.02 * SR)) / SR
    kern = np.exp(-t / .0035) * (np.sin(2 * np.pi * 1150 * t) + .7 * np.sin(2 * np.pi * 1900 * t) + .5 * R.standard_normal(len(t)))
    y = y * .5 + np.stack([signal.fftconvolve(kl[:, k], kern)[:n] for k in (0, 1)], 1) * .32
    for _ in range(int(n / SR * .9)):
        a = R.integers(0, max(1, n - SR))
        if R.random() < stimmung[a]:
            l = int(R.uniform(.25, .6) * SR)
            tt = np.linspace(0, 1, l)
            f = R.uniform(1900, 2700) * (1 + R.uniform(-.1, .35) * np.sin(np.pi * tt))
            z = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt) ** .5 * .16
            s = R.random()
            y[a:a + l, 0] += z * s; y[a:a + l, 1] += z * (1 - s)
    return y


def bahn(n):
    """S-Bahn: Fahrmotor, Rollen und Schienenstöße"""
    t = np.arange(n) / SR
    y = band(rauschen(n, 1), 90, 900) * .5 + band(rauschen(n), 1500, 4500) * .07
    for f, a in ((238, .10), (476, .07), (714, .05), (1190, .025)):
        y += a * np.sin(2 * np.pi * f * t + .3 * np.sin(2 * np.pi * 5 * t))
    z = np.zeros(n)
    for a in np.arange(0, n / SR, .74):
        for d, g in ((0, 1), (.095, .85), (.36, .9), (.455, .8)):
            j = int((a + d) * SR)
            if j < n:
                z[j] += g
    tt = np.arange(int(.12 * SR)) / SR
    y += signal.fftconvolve(z, np.exp(-tt / .018) * (np.sin(2 * np.pi * 92 * tt) + .5 * np.sin(2 * np.pi * 310 * tt) + .25 * np.sin(2 * np.pi * 1700 * tt)))[:n] * 1.3
    return y


# ---------- Bewegung im Raum ----------
def vorbei(x, abstand, tempo, mitte, seite=1):
    """Etwas fährt vorbei: Tonhöhe, Lautstärke und Richtung ändern sich. Mono rein, Stereo raus"""
    n = len(x)
    t = np.arange(n) / SR
    weg = (t - mitte) * tempo
    r = np.sqrt(weg ** 2 + abstand ** 2)
    y = np.interp(t - r / 343 + abstand / 343, t, x) * (abstand / r) ** 1.1
    w = (np.clip(weg / r, -1, 1) * .9 * seite + 1) * np.pi / 4
    fern = tief(y, 1400, 1)
    k = (abstand / r) ** .5
    y = y * k + fern * (1 - k)
    return np.stack([y * np.cos(w), y * np.sin(w)], 1) * 1.3


# ---------- Items und Ereignisse ----------
def glas(n, scherben=46):
    y = np.zeros(n)
    for i in range(scherben):
        a = int(min(n - 100, R.exponential(.09) * SR))
        l = min(n - a, int(.35 * SR))
        t = np.arange(l) / SR
        f = R.uniform(2100, 9500)
        y[a:a + l] += R.uniform(.15, 1) * np.exp(-t / R.uniform(.008, .07)) * (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 1.58 * t))
    return y * .3


def kiste():
    """Item-Kiste: Glas springt, dann ein kleines Glockenspiel, das wie eine Frage offen endet"""
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    y = glas(n) + np.sin(2 * np.pi * np.cumsum(70 + 260 * np.exp(-t / .03)) / SR) * np.exp(-t / .07) * .9 + band(rauschen(n), 1500, 9000) * huelle(n, .001, .035) * .5
    for f, d in ((784, .05), (1174.7, .12), (1109, .2), (1568, .28)):
        k = np.maximum(0, t - d)
        y += (t > d) * np.exp(-k / .2) * (np.sin(2 * np.pi * f * k) + .35 * np.sin(2 * np.pi * f * 2.76 * k) * np.exp(-k / .05) + .2 * np.sin(2 * np.pi * f * 5.4 * k) * np.exp(-k / .02)) * .3
    return y


def schub(l=1.5):
    """Turbo: Fauchen, Druckwelle und Flamme"""
    n = int(l * SR)
    t = np.arange(n) / SR
    g = np.minimum(1, t / .02) * np.exp(-np.maximum(0, t - .35) / .35)
    y = np.sin(2 * np.pi * np.cumsum(48 + 90 * np.exp(-t / .08)) / SR) * np.exp(-t / .22) * 1.0
    r = rauschen(n, .6)
    mitte = 500 + 2600 * np.minimum(1, t / .25) * np.exp(-np.maximum(0, t - .3) / .7)
    z = np.zeros(n)                                                                    # Filter, der mit der Zeit wandert
    for f in (500, 900, 1500, 2300, 3300):
        z += band(r, f * .75, f * 1.33) * np.exp(-((np.log2(mitte / f)) / .55) ** 2)
    flattern = 1 + .5 * np.clip(glatt(rauschen(n), .006) / .4, -1, 1)
    y += (z * .55 + tief(r, 260) * .5) * g * flattern
    ph = np.cumsum(300 + 900 * np.minimum(1, t / .4)) / SR
    return y + .07 * g * sum(np.sin(2 * np.pi * h * ph) / h for h in (1, 2, 3, 4))


def treffer():
    n = int(.9 * SR)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * np.cumsum(55 + 210 * np.exp(-t / .035)) / SR) * np.exp(-t / .12) * 1.1 + tief(rauschen(n), 900) * huelle(n, .001, .05) * .7
    for f in (311, 498, 823, 1370, 2210):
        y += np.exp(-t / R.uniform(.04, .13)) * np.sin(2 * np.pi * f * t) * .22
    k = np.maximum(0, t - .12)                                                           # Feder, das Kart dreht sich
    y += (t > .12) * .3 * np.exp(-k / .25) * np.sin(2 * np.pi * np.cumsum(420 + 160 * np.sin(2 * np.pi * 11 * k) * np.exp(-k / .4)) / SR)
    return y


def signalton(f, l, glanz=1.0):
    """Startampel: warme Hupe statt Pieps"""
    n = int((l + .4) * SR)
    t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * f * v * h * t + h) * a / h ** .8 for v, a in ((1, 1), (1.004, .7), (.5, .5)) for h in range(1, 9)) * .3
    y += np.exp(-t / .12) * np.sin(2 * np.pi * f * 4 * t) * .4 * glanz
    return tief(y, 3800, 1) * np.minimum(1, t / .006) * np.exp(-np.maximum(0, t - l) / .07)
