"""Baut alle Geräusche fürs Spiel: python3 effekte.py <ordner>

Viele kurze Klänge liegen hintereinander in wenigen Dateien. klang.json sagt, wo jeder steht:
name: [Anfang, Länge, Schleife 0/1] in Sekunden.
"""
import json
import sys
import numpy as np
import lieder
from band import SR, Lied, akkorde, melodie, mische, eq, druck, falten, raumklang, schreibe
from geraeusche import *

LUFT = .12                                                     # Abstand zwischen den Klängen, bei Schleifen gefüllt mit deren Fortsetzung


def schleife(x, l, blende=.09):
    """Macht aus einem längeren Stück eine Schleife: das Ende geht in das über, was vor dem Anfang lag"""
    n, b = int(l * SR), int(blende * SR)
    y = x[b:b + n].copy()
    w = np.linspace(0, 1, b)
    w = w if x.ndim == 1 else w[:, None]
    y[-b:] = y[-b:] * np.sqrt(1 - w) + x[:b] * np.sqrt(w)
    return y


def pegel(x, db):
    a = x[np.abs(x if x.ndim == 1 else x.max(1)) > 1e-3]
    return x * 10 ** (db / 20) / (np.sqrt((a ** 2).mean()) + 1e-9)


def spitze(x, v=.85):
    x = x / (np.max(np.abs(x)) + 1e-9)
    return np.tanh(x * 1.25) / np.tanh(1.25) * v


def aus(x, zeit=.02):
    n = int(zeit * SR)
    x = x.copy()
    x[-n:] *= np.linspace(1, 0, n) if x.ndim == 1 else np.linspace(1, 0, n)[:, None]
    return x


def zeit(l):
    return np.arange(int(l * SR)) / SR


# ---------- kurze Klänge ----------
def schlegel(f, l=.5, hell=1.0):
    """Marimbastab: Grundton und zwei weit entfernte Obertöne"""
    t = zeit(l)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / (.16 * (600 / f) ** .4)) + .32 * hell * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / .03) + .14 * hell * np.sin(2 * np.pi * f * 9.6 * t) * np.exp(-t / .008)
    return y + .12 * band(rauschen(len(t)), 800, 5000) * np.exp(-t / .004)


def glocke(f, l=1.0, d=.4):
    t = zeit(l)
    return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (d * k)) for m, a, k in ((1, 1, 1), (2.76, .5, .5), (5.4, .28, .25), (8.93, .14, .12)))


def folge(teile, l):
    """[(Zeit, Klang, Lautstärke)] übereinanderlegen"""
    y = np.zeros(int(l * SR))
    for a, x, v in teile:
        i = int(a * SR)
        x = x[:len(y) - i]
        y[i:i + len(x)] += x * v
    return aus(y)


def huepfer():
    t = zeit(.24)
    f = 190 + 330 * np.minimum(1, t / .1)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .055) + .35 * band(rauschen(len(t)), 700, 2600) * np.exp(-t / .03) + .5 * np.sin(2 * np.pi * 80 * t) * np.exp(-t / .03)


def wurf():
    """Etwas fliegt los: kurzes Ploppen und ein Zischen, das wegzieht"""
    t = zeit(.55)
    r = rauschen(len(t), .4)
    z = sum(band(r, f * .8, f * 1.25) * np.exp(-((np.log2((500 + 2600 * np.sin(np.pi * np.minimum(1, t / .4)) ** 1.2) / f)) / .5) ** 2) for f in (500, 900, 1600, 2600))
    return z * np.minimum(1, t / .03) * np.exp(-np.maximum(0, t - .12) / .11) * .7 + np.sin(2 * np.pi * np.cumsum(160 + 420 * np.minimum(1, t / .05)) / SR) * np.exp(-t / .035)


def presse():
    """Schwerer Aufschlag, alles scheppert, Putz rieselt"""
    t = zeit(1.5)
    y = np.sin(2 * np.pi * np.cumsum(34 + 120 * np.exp(-t / .045)) / SR) * np.exp(-t / .26) * 1.5 + tief(rauschen(len(t), .5), 700) * huelle(len(t), .001, .09) * 1.1
    for f in (173, 291, 467, 788, 1290, 2150):
        y += np.exp(-t / R.uniform(.08, .34)) * np.sin(2 * np.pi * f * t + f) * .16
    for _ in range(50):
        a = int((.12 + R.exponential(.28)) * SR)
        if a < len(t) - 900:
            u = np.arange(800) / SR
            y[a:a + 800] += R.uniform(.02, .12) * np.exp(-u / .003) * np.sin(2 * np.pi * R.uniform(700, 3800) * u)
    return y


def blitz():
    t = zeit(1.0)
    y = band(rauschen(len(t)), 1200, 11000) * np.exp(-t / .02) * .9 + np.sin(2 * np.pi * np.cumsum(60 + 300 * np.exp(-t / .02)) / SR) * np.exp(-t / .06) * .8       # Entladung
    for d in (0, .055):                                                                                                                                            # Verschluss
        k = np.maximum(0, t - d)
        y += (t >= d) * np.exp(-k / .006) * np.sin(2 * np.pi * 1850 * k) * .6
    k = np.maximum(0, t - .12)
    return y + (t > .12) * .16 * np.sin(2 * np.pi * np.cumsum(2600 + 5200 * np.minimum(1, k / .8)) / SR) * np.exp(-k / .5)


def kaefer():
    """Marienkäfer: vier Flügel surren, dazu ein freundliches Zirpen"""
    t = zeit(1.7)
    g = np.minimum(1, t / .12) * np.clip((1.7 - t) / .5, 0, 1)
    f = 172 + 26 * np.sin(2 * np.pi * 1.3 * t) + 30 * np.maximum(0, t - 1)
    ph = np.cumsum(f * (1 + .02 * np.sin(2 * np.pi * 31 * t))) / SR
    y = sum(np.sin(2 * np.pi * h * ph + h * h) / h ** .75 for h in range(1, 16)) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 23 * t))) * g * .4 + band(rauschen(len(t)), 1500, 6000) * (.5 + .5 * np.sin(2 * np.pi * f[0] * t)) * g * .12
    for a, f0 in ((.15, 1318), (.27, 1568), (.42, 2093)):
        k = np.maximum(0, t - a)
        y += (t > a) * np.exp(-k / .06) * np.sin(2 * np.pi * f0 * k + 1.5 * np.sin(2 * np.pi * 40 * k)) * .4
    return y


def platsch(l=1.5):
    t = zeit(l)
    n = len(t)
    y = np.sin(2 * np.pi * np.cumsum(60 + 160 * np.exp(-t / .05)) / SR) * np.exp(-t / .1) + band(rauschen(n), 350, 6500) * np.minimum(1, t / .01) * (np.exp(-t / .13) + .45 * np.exp(-((t - .33) / .16) ** 2))
    return y + blasen(n, 240) * np.exp(-((t - .4) / .35) ** 2) * .8


def klingel():
    """Fahrradklingel, zweimal"""
    y = np.zeros(int(1.3 * SR))
    for a in (0, .16):
        for k in range(5):
            x = glocke(2217, .9, .22) * (.5 + .5 * (k == 0))
            i = int((a + k * .021) * SR)
            y[i:i + len(x)] += x[:len(y) - i] * .5
    return y


def kichern():
    y = np.zeros(int(.85 * SR))
    for i in range(6):
        n = int(.085 * SR)
        u = np.linspace(0, 1, n)
        x = stimme(n, 620 * (1 + .16 * (i % 2) - .03 * i) * (1 + .12 * np.sin(np.pi * u)), 'e' if i % 2 else 'ä', .15) * np.sin(np.pi * u) ** .5
        a = int(i * .115 * SR)
        y[a:a + n] += x * (1 - i * .09)
    return y


def holz(f, l=.09):
    t = zeit(l)
    return np.exp(-t / .014) * np.sin(2 * np.pi * f * t) + .5 * np.exp(-t / .007) * np.sin(2 * np.pi * f * 2.42 * t) + .2 * rauschen(len(t)) * np.exp(-t / .002)


def kuckuck():
    y = np.zeros(int(.95 * SR))
    for a, f, l in ((0, 784, .2), (.3, 622.3, .42)):
        t = zeit(l + .1)
        g = np.minimum(1, t / .02) * np.clip((l - t) / .07 + 1, 0, 1)
        x = (np.sin(2 * np.pi * f * t) + .22 * np.sin(4 * np.pi * f * t) + .08 * np.sin(6 * np.pi * f * t) + .12 * band(rauschen(len(t)), f * .8, f * 2.2)) * g
        i = int(a * SR)
        y[i:i + len(x)] += x[:len(y) - i]
    return y


def knall():
    """Die Kuckucksuhr platzt: Explosion, Glas, Federn und Zahnräder"""
    t = zeit(2.1)
    n = len(t)
    y = np.sin(2 * np.pi * np.cumsum(32 + 190 * np.exp(-t / .05)) / SR) * np.exp(-t / .3) * 1.5 + tief(rauschen(n, .8), 1500) * huelle(n, .002, .22) * 1.3 + band(rauschen(n), 2000, 9000) * huelle(n, .001, .05) * .7
    y += np.pad(glas(int(1.2 * SR), 26), (0, n))[:n] * .5
    for i in range(5):                                          # Federn springen heraus
        a = .12 + i * .13
        k = np.maximum(0, t - a)
        y += (t > a) * .3 * np.exp(-k / .13) * np.sin(2 * np.pi * np.cumsum(R.uniform(340, 900) * (1 + .5 * np.sin(2 * np.pi * R.uniform(9, 17) * k) * np.exp(-k / .2))) / SR)
    return y


def schwindel():
    t = zeit(1.1)
    f = 700 + 260 * np.sin(2 * np.pi * 3.1 * t) - 260 * t
    g = np.minimum(1, t / .03) * np.clip((1.1 - t) / .3, 0, 1)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR)) * g + .4 * folge([(i * .11, holz(900 + 90 * (i % 3)), 1) for i in range(8)], 1.1)


def papier():
    t = zeit(1.15)
    y = np.zeros(len(t))
    for i in range(12):
        a = i * .09 + R.uniform(0, .02)
        k = np.maximum(0, t - a)
        y += (t > a) * band(rauschen(len(t)), 1500 + 500 * (i % 3), 9000) * np.exp(-k / .025) * R.uniform(.4, 1)
    for a in (.05, .3):                                         # Trillerpfeife
        k = np.maximum(0, t - a)
        g = (t > a) * np.minimum(1, k / .01) * np.clip((.17 - k) / .02, 0, 1)
        y += g * np.sin(2 * np.pi * np.cumsum(2850 + 160 * np.sign(np.sin(2 * np.pi * 38 * k))) / SR) * .8
    return y


def stempel():
    t = zeit(.4)
    return np.sin(2 * np.pi * np.cumsum(70 + 160 * np.exp(-t / .015)) / SR) * np.exp(-t / .05) * 1.2 + tief(rauschen(len(t)), 1800) * np.exp(-t / .018) + .5 * holz(420, .4)


def rempler():
    t = zeit(.35)
    return np.sin(2 * np.pi * np.cumsum(90 + 130 * np.exp(-t / .02)) / SR) * np.exp(-t / .05) + tief(rauschen(len(t)), 1300) * np.exp(-t / .02) * .7 + sum(np.exp(-t / .035) * np.sin(2 * np.pi * f * t) * .14 for f in (320, 530, 910, 1480))


def schlurf():
    """Kaffee to go: ein Schluck, dann kurzes Aufatmen"""
    t = zeit(.5)
    f = 500 + 1500 * (t / .3) ** 1.5
    x = band(rauschen(len(t)), 500, 5000) * (.5 + .5 * np.sin(2 * np.pi * 47 * t)) * np.exp(-((t - .16) / .1) ** 2)
    return x + .5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((t - .27) / .045) ** 2) + blasen(len(t), 90) * .4 * (t < .3)


def schirm():
    t = zeit(.5)
    return tief(rauschen(len(t), .6), 1700) * np.minimum(1, t / .015) * np.exp(-t / .06) * 1.2 + .5 * holz(700, .5) + sum((t > a) * np.exp(-np.maximum(0, t - a) / .3) * np.sin(2 * np.pi * f * np.maximum(0, t - a)) * .2 for a, f in ((.05, 1046), (.1, 1568)))


def rakete():
    """Silvesterrakete: zündet, faucht und pfeift davon"""
    n = int(4.2 * SR)
    t = np.arange(n) / SR
    g = np.minimum(1, t / .06) * np.clip((4.2 - t) / .4, 0, 1)
    f = 1500 + 900 * np.minimum(1, t / .8) + 60 * np.sin(2 * np.pi * 7 * t)
    y = (band(rauschen(n, .5), 300, 3400) * .7 + tief(rauschen(n, 1), 240) * .7) * (1 + .35 * np.clip(glatt(rauschen(n), .005) / .4, -1, 1)) + np.sin(2 * np.pi * np.cumsum(f) / SR) * .16
    y[:len(zeit(1.5))] += schub(1.5)[:len(zeit(1.5))] * .5
    return y * g


def seil():
    """Das Abschleppseil surrt heraus und hakt ein"""
    t = zeit(.8)
    f = 260 + 700 * np.minimum(1, t / .35)
    y = band(rauschen(len(t)), 1200, 6000) * np.minimum(1, t / .02) * (t < .36) * (.5 + .5 * np.sign(np.sin(2 * np.pi * np.cumsum(f / 6) / SR))) * .7
    k = np.maximum(0, t - .36)
    return y + (t > .36) * (sum(np.exp(-k / d) * np.sin(2 * np.pi * f1 * k) * a for f1, a, d in ((880, .7, .12), (1370, .5, .09), (2690, .4, .06))) + .5 * np.exp(-k / .02) * np.sin(2 * np.pi * 120 * k))


def kehr(l=1.5):
    """Kehrmaschine schluckt ein Kart: Borsten rattern, der Sauger heult auf, dann ein Plopp im Behälter"""
    t = zeit(l)
    n = len(t)
    g = np.minimum(1, t / .06) * np.clip((l - t) / .45, 0, 1)
    borsten = band(rauschen(n), 900, 5200) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 13 * t)) ** 3) * .8
    f = 170 + 520 * np.exp(-((t - .62) / .24) ** 2)
    ph = np.cumsum(f) / SR
    sauger = sum(np.sin(2 * np.pi * h * ph) / h for h in range(1, 9)) * .22 + band(rauschen(n, .4), 260, 1500) * (.25 + .9 * np.exp(-((t - .6) / .2) ** 2))
    k = np.maximum(0, t - .74)
    plopp = (t > .74) * np.sin(2 * np.pi * np.cumsum(210 + 520 * np.exp(-k / .03)) / SR) * np.exp(-k / .07) * 1.5
    y = (borsten + sauger) * g + plopp
    for a, f0 in ((.8, 640), (.9, 910), (1.02, 540)):                                                                              # es klappert im Behälter
        k = np.maximum(0, t - a)
        y += (t > a) * np.exp(-k / .03) * np.sin(2 * np.pi * f0 * k) * .4
    return y


def fass():
    t = zeit(.7)
    y = sum(np.exp(-t / d) * np.sin(2 * np.pi * f * t) * a for f, a, d in ((98, 1, .14), (187, .7, .12), (331, .5, .1), (612, .35, .06), (1140, .2, .04)))
    return y + np.roll(y, int(.21 * SR)) * .45 * (t > .21) + .3 * band(rauschen(len(t)), 300, 1500) * np.exp(-t / .03)


def tusch(name, bpm, text, akk, sieg):
    """Kurze Fanfare mit der Hausband"""
    L = Lied(name, bpm, 65)
    L.spur('trommel', 1, vol=0, raum=.2, trommel=True)
    L.spur('trompete', 56, 17, vol=0, raum=.3, ausdruck=True, pan=.15)
    L.spur('blech', 61, 17, vol=-1, raum=.3, ausdruck=True, breit=.3)
    L.spur('posaune', 57, 17, vol=-3, raum=.3, ausdruck=True, pan=-.25)
    L.spur('glocke', 9, vol=-7, raum=.4)
    L.spur('bass', 36, vol=-2, raum=.05)
    L.spur('streich', 48, 17, vol=-6, raum=.4, ausdruck=True, breit=.4)
    mel, a = melodie(text), akkorde(akk)
    n = len(akk.split())
    t = L.abschnitt('Tusch', n)
    L.singe('trompete', t, mel, 0, 108); L.singe('blech', t, mel, 0, 104)
    L.singe('posaune', t, L.zweite(mel, a, -1), 0, 98); L.singe('glocke', t, mel, 1, 92)
    L.bass('bass', t, a, '1...1.1.8...5...', 104, laenge=.35)
    L.flaeche('streich', t, a, 60, 80, 90)
    for x, l, p, m in mel:                                       # die Trommel spielt die Melodie mit
        L.spuren['trommel'].n(t + x, .2, 36 if x % 1 == 0 else 38, 96)
    L.spuren['trommel'].n(t, 1, 49, 104); L.spuren['trommel'].n(t + mel[-1][0], 2, 57 if sieg else 51, 112)
    if sieg:
        for q in range(8):
            L.spuren['trommel'].n(t + mel[-1][0] - 1 + q * .125, .1, 38, 70 + q * 5)
    x, _ = mische(L, -13, 1.6, nachlauf=2.2)
    e = np.clip((len(x) / SR - np.arange(len(x)) / SR) / 1.2, 0, 1)
    return x * e[:, None]


# ---------- Umgebung in Stereo ----------
def stereo(x, pan=0.0):
    w = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(w), x * np.sin(w)], 1) * 1.414


def streue(y, klang, n, laut, hall=None):
    """Einzelne Rufe zufällig verteilen. Was über das Ende ragt, beginnt wieder vorn, damit die Schleife stimmt"""
    for _ in range(n):
        x = stereo(klang(), R.uniform(-.9, .9)) * laut * R.uniform(.4, 1)
        idx = (R.integers(0, len(y)) + np.arange(len(x))) % len(y)
        np.add.at(y, idx, x)
    return y


def vogel():
    """Kleiner Singvogel: ein paar schnelle, geschwungene Pfiffe"""
    teile, a = [], 0
    f0 = R.uniform(2700, 4600)
    for _ in range(R.integers(2, 7)):
        l = R.uniform(.05, .16)
        t = zeit(l)
        u = t / l
        f = f0 * R.uniform(.85, 1.2) * (1 + R.uniform(-.25, .25) * u + .08 * np.sin(2 * np.pi * R.uniform(1, 3) * u))
        teile.append((a, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u) ** .7, R.uniform(.4, 1)))
        a += l + R.uniform(.02, .09)
    return folge(teile, a + .1)


def kuhglocke():
    f = R.uniform(480, 820)
    t = zeit(.7)
    x = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * m * t) for m, a, d in ((1, 1, .16), (1.51, .7, .12), (2.36, .4, .07), (3.8, .3, .04)))
    return folge([(0, x, .8), (R.uniform(.16, .3), x, .5)], 1.1)


def tropfen():
    t = zeit(.35)
    f = R.uniform(900, 1900)
    return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * t)) / SR) * np.exp(-t / .03)


def specht():
    """Schneller Wirbel auf hohlem Holz, der am Ende leiser wird"""
    k = R.integers(11, 17)
    return folge([(i * .047, holz(900, .09), .5 + .5 * np.sin(np.pi * (i + 2) / (k + 3))) for i in range(k)], k * .047 + .3)


def tramglocke():
    """Zwei schnelle Schläge auf die Glocke der Straßenbahn"""
    return folge([(i * .13, glocke(1320, .5, .35), 1 - .2 * i) for i in range(R.integers(2, 4))], 1.2)


def umgebung(art, l=16):
    n = int((l + .5) * SR)
    y = np.zeros((n, 2))
    zwei = lambda f: np.stack([f(), f()], 1)
    auf = lambda s, tiefe_: np.clip(1 + tiefe_ * glatt(rauschen(n), s) / (glatt(rauschen(n), s).std() + 1e-9), .1, 2.2)[:, None]
    if art == 'hafen':
        y += wellen(n) * .8 + zwei(lambda: band(rauschen(n, 1), 120, 700)) * .10
    elif art == 'stadt':
        y += zwei(lambda: band(rauschen(n, 1.4), 60, 900)) * .22 * auf(1.6, .4)
        for _ in range(4):
            x = vorbei(tief(rauschen(6 * SR, 1), 1100) + .4 * band(rauschen(6 * SR), 1200, 3800), 16, 14, 3, R.choice([-1, 1])) * .34
            np.add.at(y, (R.integers(0, n) + np.arange(len(x))) % n, x)
    elif art == 'nacht':
        y += zwei(lambda: band(rauschen(n, 1.4), 60, 700)) * .16 + publikum(n, np.full(n, .16), 46) * .5
        t = np.arange(n) / SR                                  # aus einer Tür dröhnt gedämpft ein Bass
        b = np.sin(2 * np.pi * 55 * t) * np.exp(-(t * 2 % 1) / .22) * .22
        y += np.stack([b, b * .6], 1)
    elif art == 'berge':
        y += zwei(lambda: band(rauschen(n, .8), 300, 2400)) * .05 * auf(1.2, .5)
        x = band(rauschen(n), 700, 5000) * .05 + blasen(n, 60) * .10
        y += stereo(x, -.5)
    elif art == 'zeche':
        t = np.arange(n) / SR
        b = sum(np.sin(2 * np.pi * f * t + f) * a for f, a in ((50, .22), (100, .16), (149.5, .09), (201, .05)))
        y += np.stack([b, b], 1) * .7 + zwei(lambda: band(rauschen(n, 1), 80, 1400)) * .12
    elif art == 'tunnel':
        t = np.arange(n) / SR
        y += zwei(lambda: band(rauschen(n, 1.5), 50, 420)) * .22
        b = .05 * np.sin(2 * np.pi * 100 * t) + .02 * np.sin(2 * np.pi * 300 * t)
        y += np.stack([b, b], 1)
    elif art == 'tauchen':
        y += zwei(lambda: tief(rauschen(n, 1.6), 260)) * .3 * auf(.8, .3) + zwei(lambda: blasen(n, 26)) * .16
    elif art == 'leute':
        y += publikum(n, np.full(n, .3), 80)
    elif art == 'jubel':
        y += publikum(n, np.full(n, .95), 100)
    elif art == 'wind':
        y += zwei(lambda: band(rauschen(n, .8), 250, 1700)) * .5
    elif art == 'kirmes':                                      # Stimmengewirr, dreimal kreischt es in der Achterbahn, darunter brummen die Fahrgeschäfte
        t = np.arange(n) / SR
        laut = .3 + sum(.55 * np.exp(-((t - a) / .9) ** 2) for a in (2.6, 7.4, 11.3))
        b = sum(np.sin(2 * np.pi * f * t + f) * a for f, a in ((62, .06), (93, .04)))
        y += publikum(n, laut, 90) + np.stack([b, b], 1) + zwei(lambda: band(rauschen(n, 1.4), 60, 600)) * .10
    elif art == 'wald':                                        # Wind in hohen Kiefern, sonst nur Vögel
        y += zwei(lambda: band(rauschen(n, .6), 900, 5200)) * .06 * auf(1.4, .6) + zwei(lambda: band(rauschen(n, 1), 200, 900)) * .06
    elif art == 'platz':                                       # Großer Platz am Abend: Brunnen, viele Leute, dahinter die Stadt
        y += zwei(lambda: band(rauschen(n, 1.4), 60, 800)) * .16 * auf(1.6, .3) + publikum(n, np.full(n, .2), 60) * .6
        y += stereo(band(rauschen(n), 900, 6500) * .035 + blasen(n, 90) * .07, .4)
    y = schleife(y, l, .4)
    if art == 'hafen':
        streue(y, moewe, 7, .32); streue(y, lambda: tief(schiffshorn(2.8, 98), 900), 1, .10)
    if art == 'stadt':
        streue(y, vogel, 12, .05); streue(y, lambda: tief(signalton(370, .16) + signalton(466, .16), 1600), 1, .07)
    if art == 'nacht':
        streue(y, lambda: tief(signalton(392, .2), 1600), 1, .06)
    if art == 'berge':
        streue(y, vogel, 26, .09); streue(y, kuhglocke, 9, .07)
    if art == 'wald':
        streue(y, vogel, 34, .10); streue(y, specht, 3, .09); streue(y, lambda: tief(kuckuck(), 2400), 2, .05)
    if art == 'platz':
        streue(y, tramglocke, 3, .07); streue(y, lambda: tief(signalton(370, .16) + signalton(466, .16), 1600), 1, .05)
    if art == 'zeche':
        import synth
        streue(y, lambda: tief(synth.amboss(74, 1, 90).mean(1), 2600), 5, .07)
        streue(y, lambda: band(rauschen(int(1.4 * SR)), 1800, 8000) * huelle(int(1.4 * SR), .1, .35), 2, .05)
    if art == 'tunnel':
        streue(y, tropfen, 14, .10)
    if art == 'kirmes':
        streue(y, lambda: folge([(i * .11, glocke(1568, .7, .2), 1) for i in range(4)], 1.3), 3, .07); streue(y, lambda: tief(signalton(440, .35) + signalton(554.4, .35), 2200), 2, .07)
    return y


# ---------- Dateien ----------
def sammeln(klaenge, breit):
    """Hängt Klänge aneinander. Schleifen bekommen vorn und hinten etwas Fortsetzung, damit die Verkleinerung die Naht nicht hörbar macht"""
    l = int(LUFT * SR)
    leer = np.zeros((l, 2)) if breit else np.zeros(l)
    teile, liste, pos = [leer], {}, l
    for name, x, rund in klaenge:
        x = stereo(x) / 1.414 if breit and x.ndim == 1 else x
        davor, danach = (x[-l:], x[:l]) if rund else (leer, leer)
        teile += [davor, x, danach]
        liste[name] = [round((pos + l) / SR, 5), round(len(x) / SR, 5), int(rund)]
        pos += len(x) + 2 * l
    return np.concatenate(teile), liste


def motoren():
    out = []
    for art in MOTOREN:
        for i, d in enumerate((0, .25, .5, .75, 1.0)):
            for last in (0, 1):
                l = 1.3
                n = int((l + .3) * SR)
                x = motor(art, np.full(n, d), np.full(n, float(last)))
                out.append((f'{art}{i}{"ab"[last]}', pegel(schleife(x, l), -21 + 3 * last), True))
    return out


def funkeln():
    """Achievement: aufsteigende Glocken, danach ein heller Dreiklang mit Glitzern"""
    teile = [(i * .075, glocke(f, 1.4, .34), .7) for i, f in enumerate((659.3, 784, 987.8, 1318.5))]
    teile += [(.34, glocke(f, 1.9, .8), .8) for f in (784, 987.8, 1318.5, 1568)]
    teile += [(.42 + .055 * i, glocke(f, .5, .12), .16) for i, f in enumerate((2637, 3136, 3951, 3136, 4186, 3951, 5274, 4186))]
    return folge(teile, 2.3)


def herz():
    """Lebkuchenherz eingesammelt: ein kurzer Biss und zwei helle Töne"""
    return folge([(0, schlegel(1046.5, .25, .8), 1), (.055, schlegel(1568, .34, .9), .9), (.06, glocke(3136, .4, .09), .25)], .5)


def herzweg():
    """Herzen verloren: drei Töne purzeln nach unten"""
    return folge([(i * .07, schlegel(f, .26, .4) + .4 * holz(f / 2, .26)[:len(schlegel(f, .26, .4))], 1) for i, f in enumerate((784, 622.3, 466.2, 349.2))], .7)


def gold(da=False):
    """Goldenes Herz: Glockenlauf nach oben. da: Es fällt gerade vom Himmel, der Lauf geht nach unten"""
    lauf = (1046.5, 1318.5, 1568, 2093, 2637, 3136)
    teile = [(i * .055, glocke(f, 1.2, .3), .7) for i, f in enumerate(reversed(lauf) if da else lauf)]
    return folge(teile + [(.34, glocke(f, 1.6, .6), .7) for f in ((784, 1046.5) if da else (1046.5, 1318.5, 1568, 2093))], 1.9)


def kurze():
    E = lambda name, x, v=.85: (name, spitze(aus(x), v), False)
    n = lambda l: int(l * SR)
    out = [E('move', schlegel(784, .22, .6), .5), E('ok', folge([(0, schlegel(784), 1), (.07, schlegel(1174.7), 1)], .6), .6), E('back', folge([(0, schlegel(784), 1), (.07, schlegel(523.3), 1)], .6), .55),
           E('count', signalton(293.7, .22)), E('go', signalton(587.3, .75)[:n(1.1)] + .6 * signalton(440, .75)[:n(1.1)]),
           E('hop', huepfer(), .7), E('boost', schub(1.5)), E('box', kiste()), E('use', wurf(), .75), E('schluck', schlurf(), .7), E('schirm', schirm(), .7), E('rakete', rakete()), E('seil', seil(), .75), E('fass', fass(), .8),
           E('item', folge([(i * .06, glocke(f, .8, .25), 1) for i, f in enumerate((784, 987.8, 1174.7, 1568))], 1.1), .6),
           E('hit', treffer()), E('slam', presse()), E('flash', blitz()), E('bug', kaefer(), .6), E('splash', platsch()), E('lap', klingel(), .5), E('zwerg', kichern(), .6), E('knall', knall()), E('gib', kuckuck(), .75),
           E('tick', holz(1500), .7), E('tack', holz(1130), .7), E('wirr', schwindel(), .6), E('zettel', papier(), .6), E('stempel', stempel()), E('erfolg', funkeln(), .62), E('rempler', rempler(), .8),
           E('up', folge([(0, schlegel(880, .3), 1), (.06, schlegel(1318.5, .4), 1)], .5), .5), E('down', folge([(0, schlegel(880, .3), 1), (.06, schlegel(659.3, .4), 1)], .5), .45)]
    out += [E(f'charge{i + 1}', zuender(i), .65) for i in range(3)]
    out += [E(f'schritt{i}', holz(560 + 130 * i, .08), .5) for i in range(3)]
    out += [E(f'roul{i}', schlegel(f, .16, .8), .5) for i, f in enumerate((784, 880, 1046.5, 1174.7, 1318.5))]
    x = [('drift', drift(n(3.4)), 3), ('funken1', funken(n(2.4), 0), 2), ('funken2', funken(n(2.4), 1), 2), ('funken3', funken(n(2.4), 2), 2)]
    x += [(a, rollen(a, n(3.4), np.full(n(3.4), .85)), 3) for a in ('asphalt', 'pflaster', 'holz', 'gras', 'wasser')]
    return out + [(name, pegel(schleife(y, l, .2), -20), True) for name, y, l in x] + [E('kehr', kehr()), E('piep', signalton(1245, .26, .5), .5),
                                                                                                E('herz', herz(), .6), E('herzweg', herzweg(), .7), E('gold', gold(), .75), E('goldda', gold(True), .6)]


if __name__ == '__main__':
    ziel, liste = sys.argv[1], {}
    fanfaren = [('win', tusch('sieg', 138, "1* 1* 5:2 3* 5* 1':2 | 6* 6* 2':2 7* 2'* 4':2 | 5'^:6 - -", 'I IV,V I', True), False), ('end', tusch('schluss', 112, '5:2 3* 5* 4:2 2:2 | 3^:6 - -', 'I,V I', False), False),
                ('ehrung', tusch('ehrung', 124, "5* 5* 1':3 3'* 2'* 1'* | 6:2 1':2 4':3 1'* | 2'* 2'* 5':2 4'* 3'* 2':2 | 1'^:6 - -", 'I IV V I', True), False),
                ('last', tusch('letzte', 168, "5* 5* 5* 1':2 5* 1'* 3'* | 5'^:5 - - -", 'I,V I', True), False)]
    raum = [(a, pegel(umgebung(a, 9 if a == 'jubel' else 14), -24 if a not in ('jubel', 'leute') else -20), True) for a in ('hafen', 'stadt', 'nacht', 'berge', 'zeche', 'tunnel', 'tauchen', 'leute', 'jubel', 'wind', 'kirmes', 'wald', 'platz')]
    for datei, klaenge, breit in (('motoren', motoren(), False), ('effekte', kurze(), False), ('umgebung', raum, True), ('fanfaren', fanfaren, True)):
        x, l = sammeln(klaenge, breit)
        x = np.clip(x, -.99, .99)
        schreibe(x, f'{ziel}/{datei}.ogg', 'ogg', '4' if breit else '5')
        liste[datei] = l
        print(datei, len(l), 'Klänge', round(len(x) / SR, 1), 's', flush=True)
    with open(f'{ziel}/klang.json', 'w') as f:
        json.dump(liste, f, separators=(',', ':'))
