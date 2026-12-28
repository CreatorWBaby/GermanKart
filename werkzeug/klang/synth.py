"""Elektronische Instrumente, die es in der Instrumentensammlung nicht gibt: Sägezahn-Flächen, Synthesizer-Bass,
gezupfte Synthesizer, Maschinentrommeln und Amboss. Alles berechnet, ohne fremde Aufnahmen."""
import numpy as np
from scipy import signal
from band import SR


def _saege(f, n, phase=0.0):
    """Sägezahn mit geglätteten Sprüngen, damit hohe Töne nicht klirren"""
    dt = f / SR
    p = (phase + np.arange(n) * dt) % 1.0
    y = 2 * p - 1
    a, b = p < dt, p > 1 - dt
    u = p[a] / dt
    y[a] -= 2 * u - u * u - 1
    u = (p[b] - 1) / dt
    y[b] -= u * u + 2 * u + 1
    return y


def _tief(x, f, ordnung=2):
    return signal.sosfilt(signal.butter(ordnung, min(f, SR * .45), fs=SR, output='sos'), x, axis=0)


def _huelle(n, an, laenge, aus):
    t = np.arange(n) / SR
    return np.clip(t / an, 0, 1) * np.where(t < laenge, 1, np.exp(-(t - laenge) / aus * 4))


def _filterfahrt(x, hell, dunkel, zeit):
    """Filter, der sich nach dem Anschlag schließt: überblendet zwischen drei festen Stellungen"""
    n = len(x)
    e = np.exp(-np.arange(n) / SR / zeit)
    mitte = np.sqrt(hell * dunkel)
    a, b, c = _tief(x, hell), _tief(x, mitte), _tief(x, dunkel)
    u = np.clip(e * 2, 0, 2)
    ga, gb, gc = np.clip(u - 1, 0, 1), 1 - np.abs(u - 1), np.clip(1 - u, 0, 1)
    if x.ndim > 1:
        ga, gb, gc = ga[:, None], gb[:, None], gc[:, None]
    return a * ga + b * gb + c * gc


def _breit(p, l, stimmen, streuung, saat):
    r = np.random.default_rng(saat)
    n = int((l + .35) * SR)
    x = np.zeros((n, 2))
    for i in range(stimmen):
        u = (i - (stimmen - 1) / 2) / max(1, (stimmen - 1) / 2)
        y = _saege(440 * 2 ** ((p - 69 + u * streuung) / 12), n, r.random())
        w = (u * .8 + 1) * np.pi / 4
        x += y[:, None] * np.array([np.cos(w), np.sin(w)]) * (1 if i != stimmen // 2 else 1.3)
    return x / stimmen


def flaeche(p, l, v):
    x = _breit(p, l, 7, .16, p * 7 + 1)
    return _tief(x, 4200) * _huelle(len(x), .012, l, .3)[:, None]


def leit(p, l, v):
    """Kräftige Hauptstimme: Sägezähne mit Oktave darunter"""
    x = _breit(p, l, 7, .13, p * 5 + 2) + .35 * _breit(p - 12, l, 3, .08, p)
    return _filterfahrt(x, 9000, 3600, .5) * _huelle(len(x), .004, l, .22)[:, None]


def bass(p, l, v):
    n = int((l + .1) * SR)
    f = 440 * 2 ** ((p - 69) / 12)
    x = _saege(f, n) + .7 * _saege(f * 1.006, n, .3) + 1.1 * np.sin(2 * np.pi * f * np.arange(n) / SR)
    x = _filterfahrt(x, 2400, 260, .13)
    return np.repeat((np.tanh(x * 1.4) * _huelle(n, .003, l, .06))[:, None], 2, 1)


def zupf(p, l, v):
    n = int(.6 * SR)
    f = 440 * 2 ** ((p - 69) / 12)
    x = _saege(f, n) * .7 + np.sign(np.sin(2 * np.pi * f * 1.004 * np.arange(n) / SR)) * .35 + .4 * _saege(f * 2.003, n, .4)
    x = _filterfahrt(x, 7000, 700, .09) * np.exp(-np.arange(n) / SR / .2) * np.clip(np.arange(n) / 60, 0, 1)
    return np.repeat(x[:, None], 2, 1)


def maschine(p, l, v):
    """Maschinentrommeln: 36 Bassdrum, 39 Klatschen, 42 und 46 Hi-Hat, 38 Snare, 49 Becken, 45 Anlauf"""
    r = np.random.default_rng(p)
    n = int({36: .42, 39: .32, 42: .07, 46: .3, 38: .26, 49: 2.2, 45: 1.9, 44: .05}.get(p, .2) * SR)
    t = np.arange(n) / SR
    rausch = r.standard_normal((n, 2))
    band = lambda lo, hi: signal.sosfilt(signal.butter(2, (lo, hi), 'band', fs=SR, output='sos'), rausch, axis=0)
    if p == 36:
        f = 47 + 150 * np.exp(-t / .022) + 26 * np.exp(-t / .09)
        y = np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .17)) + .35 * np.exp(-t / .003) * rausch[:, 0]
        return np.repeat((y * np.clip((n - np.arange(n)) / 900, 0, 1))[:, None], 2, 1)
    if p == 39:
        h = sum(np.where(t >= d, np.exp(-(t - d) / k), 0) for d, k in ((0, .006), (.011, .006), (.022, .008), (.031, .085)))
        return band(900, 3800) * h[:, None] * 1.5
    if p == 38:
        return band(1200, 9000) * np.exp(-t / .07)[:, None] * 1.1 + np.repeat((np.sin(2 * np.pi * (185 * t + 12 * np.exp(-t / .02) * t)) * np.exp(-t / .06))[:, None], 2, 1)
    if p == 45:                                                                   # Rauschen, das immer heller wird
        u = t / t[-1]
        a, b, c = band(300, 1200), band(1200, 4500), band(4500, 14000)
        return (a * (1 - u)[:, None] + b * np.sin(np.pi * u)[:, None] + c * (u ** 1.5)[:, None]) * (u ** 2)[:, None] * 1.4
    metall = sum(np.sign(np.sin(2 * np.pi * f * t + i)) for i, f in enumerate((2063, 3089, 4170, 5239, 6111, 8017))) / 6
    k = {42: .018, 44: .012, 46: .09, 49: .5}.get(p, .05)
    return signal.sosfilt(signal.butter(3, 7000, 'high', fs=SR, output='sos'), rausch * .8 + metall[:, None] * .7, axis=0) * np.exp(-t / k)[:, None]


def amboss(p, l, v):
    """Hammer auf Stahl: Teiltöne, die nicht zusammenpassen, dazu der dumpfe Schlag"""
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    f0 = 440 * 2 ** ((p - 69) / 12)
    r = np.random.default_rng(p)
    x = np.zeros((n, 2))
    for i, (m, a, d) in enumerate(((1, 1, .5), (1.503, .6, .33), (2.71, .8, .42), (4.13, .55, .22), (5.44, .5, .16), (7.9, .35, .09), (10.3, .25, .05))):
        w = (r.uniform(-.7, .7) + 1) * np.pi / 4
        x += (a * np.sin(2 * np.pi * f0 * m * t + i) * np.exp(-t / d))[:, None] * np.array([np.cos(w), np.sin(w)])
    return x + (r.standard_normal((n, 2)) * np.exp(-t / .004)[:, None]) * .8 + np.repeat((np.sin(2 * np.pi * 120 * t) * np.exp(-t / .05))[:, None], 2, 1) * 1.2


def spiele(ton, lied, spur, laenge):
    """Setzt die Töne einer Spur zusammen. Gleiche Töne werden nur einmal berechnet"""
    aus, lager = np.zeros((int((laenge + 3) * SR), 2)), {}
    for t, l, p, v in spur.noten:
        a, d = lied.sek(t), round(float(lied.sek(t + l) - lied.sek(t)), 3)
        x = lager.get((p, d))
        if x is None:
            x = lager[(p, d)] = ton(p, d, v)
        i = int(a * SR)
        aus[i:i + len(x)] += x[:max(0, len(aus) - i)] * (v / 100) ** 1.4
    return aus[:int(laenge * SR)]


def pumpe(lied, tiefe=.65, erholung=.55):
    """Alles duckt sich unter der Bassdrum weg, das typische Atmen elektronischer Musik"""
    def f(x):
        b = 60 / lied.bpm
        u = (np.arange(len(x)) / SR % b) / b
        return x * (1 - tiefe * np.clip(1 - u / erholung, 0, 1) ** 1.6)[:, None]
    return f


def echo(sek, wieder=.45, anteil=.4, hell=3200):
    """Echo, das zwischen links und rechts springt und dabei dunkler wird"""
    def f(x):
        n, y, e = int(sek * SR), x.copy(), x * anteil
        for _ in range(6):
            e = _tief(np.vstack([np.zeros((n, 2)), e[:-n]])[:, ::-1], hell)
            y += e
            e = e * wieder
        return y
    return f
