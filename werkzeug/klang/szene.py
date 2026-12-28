"""Hörprobe: eine kurze Runde nur aus Geräuschen, ohne Musik. python3 szene.py ziel.mp3"""
import sys
import numpy as np
from geraeusche import *
from band import SR, eq, druck, falten, raumklang, begrenze, schreibe


def szene():
    D = 52
    n = D * SR
    mix, halle, tunnel = np.zeros((n, 2)), np.zeros((n, 2)), np.zeros((n, 2))
    t = np.arange(n) / SR

    def leg(x, a, laut=1.0, pan=0.0, hall=0.0, ziel=None):
        if x.ndim == 1:
            w = (pan + 1) * np.pi / 4
            x = np.stack([x * np.cos(w), x * np.sin(w)], 1) * 1.414
        i = int(a * SR)
        x = x[:n - i] * laut
        (mix if ziel is None else ziel)[i:i + len(x)] += x
        if hall:
            halle[i:i + len(x)] += x * hall

    # 0 bis 4 Startaufstellung, 4 Los, 9 bis 14 Drift mit drei Stufen, 14 Turbo, 17 bis 22 Pflaster, 22 bis 28 Tunnel,
    # 28 bis 32 Holzsteg, 33 Kiste, 35 bis 39 Wasser, 40 S-Bahn, 45 Treffer, 48 Ziel
    dreh = kurve([(0, .02), (.6, .3), (1, .05), (1.6, .38), (2.1, .06), (2.9, .45), (3.3, .2), (4, .35), (4.3, .28), (6.2, .82), (6.35, .58), (9, .9), (9.3, .8), (14, .74), (14.2, 1.02), (16, 1.12), (17, .9), (22, .88), (28, .92), (35, .9), (35.4, .62), (39, .66), (40.2, .88), (45, .93), (45.1, .5), (46, .1), (46.6, .3), (48.5, .8), (50, .6), (52, .05)], n)
    last = kurve([(0, .1), (.35, .9), (.7, .05), (1.35, .9), (1.7, .05), (2.5, 1), (3, .2), (3.9, .9), (6.2, 1), (6.27, .1), (6.4, 1), (9, 1), (9.2, .7), (14, .7), (14.1, 1), (16.5, 1), (17, .85), (34.9, .95), (35.2, .6), (39, .7), (40, 1), (45, 1), (45.05, 0), (46.3, 0), (46.6, 1), (49.5, 1), (49.7, .05), (52, 0)], n)
    m = motor('boxer', glatt(dreh, .03), np.clip(glatt(last, .02), 0, 1))
    tempo = np.clip(kurve([(0, 0), (4, 0), (7, .8), (9, .95), (14, .8), (15, 1.15), (17, 1), (35, 1), (35.5, .6), (39, .65), (41, 1), (45, 1), (45.4, .2), (46.4, .05), (49, .85), (52, .2)], n), 0, 1.3)
    innen = kurve([(0, 0), (21.8, 0), (22.1, 1), (27.9, 1), (28.2, 0), (52, 0)], n)
    leg(m, 0, .27)
    tunnel += np.stack([m, m], 1) * innen[:, None] * .22

    # Gegner: links knattert ein Zweitakter, rechts brummt ein Trecker, hinten ein Achtzylinder
    for art, pan, laut, dv, a0 in (('knatter', -.75, .13, .06, 4.05), ('trecker', .7, .16, -.05, 4.2), ('acht', -.3, .12, .02, 4.1)):
        g = np.clip(kurve([(0, 1), (4.2, 1), (6.5, 1.3), (9.5, .15), (12, 0), (52, 0)], n), 0, 2)
        d2 = np.interp(t - (a0 - 4), t, dreh) + dv
        l2 = np.interp(t - (a0 - 4) - .1, t, last)
        k = int(12.2 * SR)
        leg(motor(art, d2[:k], np.clip(l2[:k], 0, 1)) * g[:k], 0, laut, pan, .05)
    # Überholmanöver mit Elektro-Kart und Zweitakter
    k = 5 * SR
    leg(vorbei(motor('strom', np.full(k, .85), np.ones(k)), 2.5, 17, 2.4), 28.7, .5)
    leg(vorbei(motor('knatter', np.full(k, .8), np.ones(k)), 2.5, -15, 2.4, -1), 15.4, .4)

    fade = lambda a, b, r=.12: np.clip(np.minimum((t - a) / r, (b - t) / r), 0, 1)
    def boden(art, a, b, laut):
        i, j = int((a - .15) * SR), int(min(D, b + .15) * SR)
        x = rollen(art, j - i, tempo[i:j]) * fade(a, b)[i:j]
        leg(x, a - .15, laut)
        tunnel[i:j] += np.stack([x, x], 1) * innen[i:j, None] * laut
    boden('asphalt', 4.2, 17, .34); boden('pflaster', 17, 22, .32); boden('asphalt', 22, 28, .36); boden('holz', 28, 32.4, .27); boden('asphalt', 32.4, 35, .34)
    boden('wasser', 35, 39, .6); boden('asphalt', 39, 45.1, .34); boden('gras', 45.2, 47, .5); boden('asphalt', 47, 52, .3)
    # Drift
    i, j = 9 * SR, int(14.05 * SR)
    leg(drift(j - i) * fade(9, 14.05, .08)[i:j], 9, .72)
    for s, a, b in ((0, 9.9, 11.3), (1, 11.3, 12.7), (2, 12.7, 14.05)):
        leg(funken(int((b - a) * SR), s) * huelle(int((b - a) * SR), .02, 9), a, .85, .1, .05)
        leg(zuender(s), a, .55, 0, .15)
    leg(schub(1.9), 14.05, .85, 0, .08)
    wind = band(rauschen(n, .8), 250, 1700) * np.clip(tempo - .55, 0, 1) ** 1.3 * (.8 + .2 * np.sin(t * 2.1))
    leg(np.stack([wind, np.roll(wind, 900)], 1), 0, .15)

    # Startampel
    for k in range(3):
        leg(signalton(293.7, .22), 1 + k, .3, 0, .25)
    leg(signalton(587.3, .75), 4, .34, 0, .3); leg(signalton(440, .75), 4, .2, 0, .3)
    # Publikum am Start und im Ziel, fern dazwischen
    st = np.clip(kurve([(0, .25), (2.6, .35), (3.9, .6), (4.3, 1), (7, .7), (9.5, .1), (10, 0)], 10 * SR), 0, 1)
    p = publikum(10 * SR, st)
    leg(p * kurve([(0, 1), (5, 1), (7.5, .35), (10, 0)], 10 * SR)[:, None], 0, .85, 0, .3)
    st = np.clip(kurve([(0, .15), (3, .6), (4, 1), (8, .8)], 8 * SR), 0, 1)
    leg(publikum(8 * SR, st, 80) * kurve([(0, 0), (2.5, .4), (4.2, 1), (7, .9), (8, .3)], 8 * SR)[:, None], 44, .95, 0, .3)
    # Hafen
    leg(wellen(n), 0, .22)
    for a, pan, l in ((5.6, -.7, .2), (16.4, .6, .16), (30.2, .2, .22), (33.8, -.8, .14), (42.8, .7, .16)):
        leg(moewe(), a, l * 1.7, pan, .35)
    leg(schiffshorn(), 30.6, .3, .55, .8)
    leg(vorbei(bahn(6 * SR), 7, 19, 3, -1), 38.6, .62, 0, .12)
    # Tunnel: Leuchten huschen vorbei
    for a in np.arange(22.4, 27.8, .42):
        leg(vorbei(tief(rauschen(int(.4 * SR), 1), 700), 1.2, 26, .2), a, .10)
    leg(kiste(), 33, .8, 0, .12)
    leg(np.concatenate([band(rauschen(SR), 350, 6000) * huelle(SR, .004, .22) + blasen(SR, 260) * huelle(SR, .05, .5) * .8]), 35, .42, 0, .1)
    leg(treffer(), 45.05, .6, 0, .12)
    for k, f in enumerate((587.3, 740, 880, 1174.7)):
        leg(signalton(f, .1 if k < 3 else .7), 48 + k * .13, .22, 0, .4)

    x = mix + falten(halle, raumklang(1.8, .03)) + falten(tunnel, raumklang(2.6, .012, 5000, 5)) * .55
    x = druck(x, -16, 2, .01, .15)
    import pyloudnorm
    x = x * 10 ** ((-16 - pyloudnorm.Meter(SR).integrated_loudness(x)) / 20)
    e = np.clip((D - t) / 1.5, 0, 1)
    return begrenze(x) * e[:, None]


if __name__ == '__main__':
    schreibe(szene(), sys.argv[1], sys.argv[1].rsplit('.', 1)[1])
