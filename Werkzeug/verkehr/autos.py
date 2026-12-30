# Baut die Fahrzeuge für den Verkehr auf den Strecken als Import/Verkehr.glb. Alles eigene Entwürfe aus gerundeten Kästen und Drehkörpern.
# Maße in Metern: x links, y oben, z vorn. Aufruf: python autos.py
import math, os, struct, json
HIER = os.path.dirname(os.path.abspath(__file__)); ZIEL = os.path.join(HIER, '..', '..', 'Import')
GLATT, METALL, LACK, LICHT, STOFF, HOLZ = 0, 8, 9, 13, 12, 3  # Muster der Welt-Materialien
def hexa(h): return tuple((h >> s & 255) / 255 for s in (16, 8, 0))
SCHWARZ, GLAS, GUMMI, CHROM = (.10, .10, .11), (.10, .14, .19), (.11, .11, .12), (.78, .8, .83)
class Netz:
    def __init__(s): s.p, s.n, s.k, s.c, s.i = [], [], [], [], []
    def dazu(s, P, T, farbe, k, form=None):
        if form: P = [form(*p) for p in P]
        N = {}; key = lambda p: (round(p[0], 4), round(p[1], 4), round(p[2], 4))
        for a, b, c in T:
            A, B, C = P[a], P[b], P[c]; u = [B[j] - A[j] for j in range(3)]; v = [C[j] - A[j] for j in range(3)]; q = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
            for x in (A, B, C): m = N.setdefault(key(x), [0, 0, 0]); m[0] += q[0]; m[1] += q[1]; m[2] += q[2]
        o = len(s.p) // 3
        for p in P:
            m = N.get(key(p), (0, 1, 0)); l = math.sqrt(sum(x * x for x in m)) or 1; s.p += p; s.n += [x / l for x in m]; s.k += (k, 0); s.c += (*farbe, 1)
        for t in T: s.i += [o + x for x in t]
    # Gerundeter Kasten um (x, y, z) mit halben Maßen
    def kasten(s, x, y, z, a, b, c, r, farbe, k=LACK, form=None, ecken=4):
        H = (a, b, c); r = min(r, a * .999, b * .999, c * .999); P, T = [], []
        def achse(h): e = [(h - r) + r * math.tan(i / ecken * math.pi / 4) for i in range(ecken + 1)]; m = 4 if ecken > 2 else 2 if h > .4 else 1; g = h - r; return [-q for q in reversed(e)] + [-g + 2 * g * j / m for j in range(1, m)] + e
        for w in range(3):
            u, v = (w + 1) % 3, (w + 2) % 3; U, V = achse(H[u]), achse(H[v])
            for e in (-1, 1):
                o = len(P)
                for vu in U:
                    for vv in V:
                        q = [0, 0, 0]; q[w] = e * H[w]; q[u] = vu; q[v] = vv; g = [max(-(H[j] - r), min(H[j] - r, q[j])) for j in range(3)]; d = [q[j] - g[j] for j in range(3)]; l = math.sqrt(sum(t * t for t in d)) or 1
                        P.append((x + g[0] + d[0] / l * r, y + g[1] + d[1] / l * r, z + g[2] + d[2] / l * r))
                n = len(V)
                for i in range(len(U) - 1):
                    for j in range(n - 1): A, B, C, D = o + i * n + j, o + (i + 1) * n + j, o + (i + 1) * n + j + 1, o + i * n + j + 1; T += [(A, B, C), (A, C, D)] if e > 0 else [(A, C, B), (A, D, C)]
        s.dazu(P, T, farbe, k, form)
    # Drehkörper um die Querachse (quer=True) oder die Längsachse. Profil: (Abstand entlang der Achse, Radius)
    def rad(s, x, y, z, profil, farbe, k=GLATT, quer=True, n=28, bogen=False):
        P, T = [], []; m = len(profil)
        for i in range(n):
            w = 2 * math.pi * i / n; co, si = math.cos(w), math.sin(w)
            for a, r in profil: P.append((x + a, y + co * r, z + si * r) if quer else (x + co * r, y + si * r, z + a))
        for i in range(n):
            if bogen and math.cos(2 * math.pi * (i + .5) / n) < .1: continue # Radlauf: nur oben
            for j in range(m - 1):
                A, B, C, D = i * m + j, i * m + j + 1, (i + 1) % n * m + j + 1, (i + 1) % n * m + j; T += [(A, C, B), (A, D, C)]
        s.dazu(P, T, farbe, k)
    def reifen(s, x, y, z, r, b):
        a = b / 2; e = 1 if x > 0 else -1; s.rad(x, y, z, [(-a, 0), (-a, r * .8), (-a * .75, r * .96), (-a * .3, r), (a * .3, r), (a * .75, r * .96), (a, r * .8), (a, 0)], GUMMI)
        s.rad(x + e * a * .72, y, z, [(-b * .22, 0), (-b * .22, r * .56), (b * .19, r * .56), (b * .21, r * .47), (b * .12, r * .4), (b * .15, r * .16), (b * .26, r * .12), (b * .26, 0)], CHROM, METALL)
        s.rad(x + e * (a + .004), y, z, [(-.006, r * .86), (.006, r * .84), (.006, r * .72), (-.006, r * .70)], (.24, .24, .26), GLATT)
        for i in range(5):
            w = 2 * math.pi * i / 5; s.kasten(x + e * (a * .72 + b * .16), y + math.cos(w) * r * .22, z + math.sin(w) * r * .22, .025, r * .045, r * .045, .01, (.3, .31, .33), METALL, None, 1)
            w += math.pi / 5; s.kasten(x + e * (a * .72 + b * .13), y + math.cos(w) * r * .33, z + math.sin(w) * r * .33, .02, r * .07, r * .07, .03, SCHWARZ, GLATT, None, 2)
def verjuengt(y0, y1, tx, tz, vor=0, mitte=0):  # nach oben schmaler, Fenster schräg
    def f(x, y, z): u = max(0, min(1, (y - y0) / (y1 - y0))); return (x * (1 + (tx - 1) * u), y, mitte + (z - mitte) * (1 + (tz - 1) * u) + vor * u)
    return f
def lichter(m, b, y, vorn, hinten, r=.17, hoch=1):
    for e in (-1, 1): m.kasten(e * b, y, vorn, r * 1.15, r * hoch, .07, .06, CHROM, METALL); m.kasten(e * b, y, vorn + .03, r * .9, r * .75 * hoch, .07, .06, (1, .95, .78), LICHT); m.kasten(e * b, y + .05, hinten, r * .9, r * .8, .06, .05, (1, .05, .03), LICHT)
def schild(m, vorn, hinten, y): 
    for z in (vorn, hinten): m.kasten(0, y, z, .36, .1, .03, .02, (.95, .95, .95), GLATT); m.kasten(.31, y, z + (.006 if z > 0 else -.006), .05, .09, .03, .01, (.05, .2, .65), GLATT)
# Kleinteile, die man beim Überholen sieht: Türfugen, Griffe, Wischer, Kühlergrill, Blinker, Auspuff, Antenne, Tankdeckel, Nummernschilder mit Zeichen
def zeichen(m, z, y):
    for i in range(6): m.kasten(-.24 + i * .085 + (.05 if i > 1 else 0), y, z, .024, .05, .006, .003, SCHWARZ, GLATT, None, 1)
def fein(m, b, L, gurt, unten, tueren, wischer, farbe, dach, grill=.42, gy=.8, form=None, sy=.56):
    K = SCHWARZ; ORANGE = (1, .5, .04); d = tuple(x * .45 for x in farbe)
    for e in (-1, 1):
        for z in tueren: m.kasten(e * b, (gurt + unten) / 2, z, .012, (gurt - unten) / 2, .014, .004, K, GLATT, form, 1)
        for z in tueren[:-1]: m.kasten(e * (b + .02), gurt - .1, z - .24, .03, .025, .1, .02, CHROM, METALL, None, 2); m.kasten(e * (b + .004), gurt - .1, z - .24, .012, .05, .13, .01, d, GLATT, None, 1)
        m.kasten(e * (b + .005), gurt + .01, (tueren[0] + tueren[-1]) / 2, .012, .018, (tueren[0] - tueren[-1]) / 2 + .3, .008, CHROM, METALL, None, 1)
        m.kasten(e * b * .92, gy - .13, L + .01, .09, .045, .04, .02, ORANGE, LICHT, None, 2); m.kasten(e * b * .92, gy - .13, -L + .0, .08, .045, .04, .02, ORANGE, LICHT, None, 2); m.kasten(e * b * .6, .36, -L - .08, .05, .05, .12, .04, CHROM, METALL, None, 3)
        for i in range(3): m.kasten(e * (b + .006), unten + .1 + i * .035, tueren[0] + .42, .01, .008, .1, .004, K, GLATT, None, 1)
    m.kasten(b + .008, gurt - .16, -L * .62, .012, .08, .08, .01, d, GLATT, None, 2)
    for i in range(6): m.kasten(0, gy - .075 + i * .03, L + .035, grill, .007, .02, .004, CHROM if i % 2 else K, METALL, None, 1)
    for x in (-grill, grill): m.kasten(x, gy, L + .035, .012, .1, .022, .006, CHROM, METALL, None, 1)
    m.kasten(0, gy, L + .06, .06, .06, .015, .012, CHROM, METALL, None, 2)
    for x in (-.32, .32): m.kasten(x, wischer[0], wischer[1], .012, .2, .012, .005, K, GLATT, lambda X, Y, Z, x=x: (X + (Y - wischer[0]) * .7, Y, Z - (Y - wischer[0]) * wischer[2]), 1)
    m.kasten(b * .5, dach + .3, -L * .2, .008, .32, .008, .004, K, GLATT, lambda X, Y, Z: (X, Y, Z - (Y - dach) * .4), 1)
    for z in (L + .165, -L - .165):
        for i in range(6): m.kasten(-.24 + i * .085 + (.05 if i > 1 else 0), sy, z, .024, .05, .006, .003, K, GLATT, None, 1)
    return m
INNEN = (.23, .28, .34); SITZ = (.17, .19, .23)
# Was man durch die Scheibe sieht: Fahrer, Lehnen, Lenkrad, dazu ein heller Spiegelstreifen und die Gummidichtung
def scheibe(m, y, z, b, h, neig, fahrer=True):
    F = lambda X, Y, Z: (X, Y, Z - (Y - y) * neig)
    for e in (-1, 1): m.kasten(e * b, y, z, .022, h, .02, .01, SCHWARZ, GLATT, F, 1); m.kasten(0, y + e * h, z, b, .022, .02, .01, SCHWARZ, GLATT, F, 1)
    def flach(cx, cy, rx, ry, c, dz, k=LACK):  # flache runde Form auf der Scheibe
        P = [F(cx, cy, z + dz)]; T = []
        for i in range(28): w = 2 * math.pi * i / 28; u, v = math.cos(w), math.sin(w); P.append(F(cx + rx * math.copysign(abs(u) ** .75, u), cy + ry * math.copysign(abs(v) ** .75, v), z + dz)); T.append((0, i + 1, (i + 1) % 28 + 1))
        m.dazu(P, T, c, k)
    for x in (-b * .48, b * .48): flach(x, y - h * .32, b * .25, h * .62, SITZ, .006); flach(x, y + h * .46, b * .13, h * .19, SITZ, .007)
    if fahrer:
        x = b * .48; R = min(b * .14, h * .36); flach(x, y - h * .62, b * .29, h * .36, (.2, .36, .52), .012); flach(x, y - h * .22, R * .4, R * .5, (.56, .38, .28), .013); flach(x, y + h * .12, R * .92, R * 1.1, (.70, .48, .36), .014)
        for e in (-1, 1): flach(x + e * R * .36, y + h * .16, R * .13, R * .19, (.08, .06, .06), .016)
        flach(x, y + h * .12 - R * .5, R * .34, R * .09, (.42, .16, .13), .016); flach(x, y + h * .12 + R * .82, R * 1.0, R * .46, (.14, .24, .42), .018); flach(x, y + h * .12 + R * .55, R * 1.12, R * .14, (.08, .13, .25), .020)
        for i in range(24): w = 2 * math.pi * i / 24; Y = y - h * .80 + math.sin(w) * h * .30; (Y > y - h * .97) and flach(x + math.cos(w) * b * .2, Y, .03, .03, SCHWARZ, .022)
        for e in (-1, 1): flach(x + e * b * .17, y - h * .62, R * .28, R * .28, (.70, .48, .36), .024)
    m.kasten(-b * .2, y, z - .002, b * .05, h * .92, .012, .01, (.36, .46, .56), LACK, lambda X, Y, Z: (X + (Y - y) * .55, Y, Z - (Y - y) * neig), 1); m.kasten(-b * .06, y, z - .002, b * .02, h * .92, .012, .01, (.36, .46, .56), LACK, lambda X, Y, Z: (X + (Y - y) * .55, Y, Z - (Y - y) * neig), 1)
    m.kasten(0, y + h * .84, z + .0, .11, .045, .03, .02, SCHWARZ, GLATT, F, 2)
# Straßenstaub und Schatten im unteren Bereich, damit der Lack nicht wie aus einem Guss wirkt
def staub(m, hoch=1.15):
    for i in range(len(m.p) // 3):
        if m.k[2 * i] == LICHT: continue
        y = m.p[3 * i + 1]; u = max(0, min(1, (y - .15) / (hoch - .15))); u = u * u * (3 - 2 * u); f = .60 + .40 * u
        for j in range(3): m.c[4 * i + j] = m.c[4 * i + j] * f + (.30, .25, .19)[j] * .12 * (1 - u)
    return m
def brezel(m, x, y, z, r, e, F=None):
    P = []
    for i in range(49):
        t = i / 48 * 2 * math.pi; P.append((math.sin(t) * .95 + .55 * math.sin(2 * t + 3.14159), -math.cos(t) * .62 + .30 * math.cos(3 * t)))
    for i, (u, v) in enumerate(P[:-1]):
        m.kasten(x, y + v * r, z + u * r, .03 * r / .3, .062 * r / .3, .062 * r / .3, .05 * r / .3, (.72, .38, .13), STOFF, F, 2)
def pkw(farbe, taxi=False, kombi=False):
    m = Netz(); L = 2.35 if not kombi else 2.45; dunkel = tuple(x * .55 for x in farbe)
    m.kasten(0, .78, 0, 1.14, .36, L, .26, farbe, form=lambda x, y, z: (x * (1 - .10 * max(0, abs(z) / L - .7) / .3), y - .10 * max(0, z / L - .3), z)); m.kasten(0, .47, 0, 1.09, .2, L - .12, .14, SCHWARZ, GLATT)
    hin = -.42 if not kombi else -.62; tz = .70 if not kombi else .80; F = verjuengt(1.05, 1.86, .80, tz, -.08 if kombi else -.05, hin); l = 1.32 if not kombi else 1.68
    m.kasten(0, 1.44, hin, 1.0, .42, l, .16, GLAS, LACK, F); m.kasten(0, 1.86, hin, .99, .07, l * .985, .065, farbe, LACK, F)
    for e in (-1, 1):
        for z in (hin + l - .07, hin + .05, hin - l + .1): m.kasten(e * .985, 1.46, z, .045, .42, .075, .03, farbe, LACK, F, 2)
        m.kasten(e * 1.19, 1.22, hin + l - .22, .12, .09, .07, .05, farbe); m.kasten(e * 1.145, .9, hin + .25, .02, .03, .13, .015, CHROM, METALL, None, 2); m.kasten(e * 1.13, .62, 0, .035, .05, L * .62, .03, dunkel, GLATT, None, 2)
        for z in (1.42, -1.42):
            m.reifen(e * 1.0, .46, z, .46, .36); m.rad(e * 1.0, .5, z, [(-.17, .47), (-.17, .57), (.17, .57), (.17, .47)], dunkel, GLATT, bogen=True)
    m.kasten(0, .56, L - .02, 1.02, .13, .13, .1, CHROM, METALL); m.kasten(0, .56, -L + .02, 1.02, .13, .13, .1, CHROM, METALL); m.kasten(0, .8, L - .03, .48, .09, .06, .04, SCHWARZ, GLATT)
    lichter(m, .80, .84, L - .07, -L + .03); schild(m, L + .12, -L - .12, .56)
    if taxi: m.kasten(0, 2.03, hin + .15, .42, .13, .12, .05, (1, .82, .15), LICHT); m.kasten(0, 1.94, hin + .15, .46, .03, .15, .02, SCHWARZ, GLATT)
    if kombi:
        for e in (-1, 1): m.kasten(e * .62, 2.0, hin - .1, .03, .03, 1.0, .02, CHROM, METALL, None, 2)
        m.kasten(0, 2.12, hin - .1, .55, .13, .6, .08, (.62, .36, .16), HOLZ); m.kasten(0, 2.12, hin - .1, .57, .14, .06, .04, (.25, .14, .08), GLATT)
    scheibe(m, 1.45, hin + l - .055, .74, .29, .95); d2 = tuple(x * .8 for x in farbe)
    for e in (-1, 1):
        m.kasten(e * 1.135, .72, 0, .025, .045, L * .56, .02, SCHWARZ, GLATT, None, 2); m.kasten(e * .55, 1.075, L * .72, .012, .012, .42, .006, d2, GLATT, lambda X, Y, Z: (X, Y - .10 * max(0, Z / L - .3), Z), 1)
        for z in (1.42, -1.42): m.kasten(e * 1.02, .33, z - .52, .13, .14, .012, .01, SCHWARZ, GLATT, None, 1)
        m.kasten(e * 1.215, 1.22, hin + l - .295, .085, .06, .012, .02, (.55, .65, .75), METALL, None, 2)
        for i in range(3): m.kasten(e * .80, .84, L - .01 + i * .008, .12 - i * .035, .09 - i * .028, .05, .03, (1, .95, .78) if i != 1 else CHROM, LICHT if i != 1 else METALL, None, 2)
    m.kasten(0, 1.13, -L + .30, .86, .012, .012, .005, SCHWARZ, GLATT, None, 1); m.kasten(0, .93, -L - .005, .2, .03, .03, .015, CHROM, METALL, None, 2); m.kasten(0, 1.94, hin + .25, .42, .012, .36, .01, GLAS, LACK, None, 2)
    for i in range(5): m.kasten(0, 1.30 + i * .09, hin - l + .02 + i * .063, .66, .006, .012, .004, (.45, .25, .18), GLATT, None, 1)
    return fein(m, 1.145, L - .02, 1.1, .5, [hin + 1.1, hin + .05, hin - .95], [1.32, hin + l + .12, .62], farbe, 1.93)
def transporter(farbe, streif, back=False):
    m = Netz(); L = 2.9; F = verjuengt(1.35, 2.75, .92, .90, -.16, -.2); m.kasten(0, .95, 0, 1.22, .48, L, .24, farbe); m.kasten(0, 1.95, -.32, 1.215, .82, L - .45, .24, farbe, LACK, F); m.kasten(0, .5, 0, 1.16, .2, L - .15, .12, SCHWARZ, GLATT)
    m.kasten(0, 1.98, 1.78, 1.06, .40, .40, .1, GLAS, LACK, verjuengt(1.35, 2.75, .92, .62, -.12, 1.4))
    for e in (-1, 1):
        m.kasten(e * 1.18, 1.95, 1.30, .05, .36, .42, .05, GLAS, LACK, F); m.kasten(e * 1.215, 1.28, -.5, .025, .13, L - .95, .02, streif, LACK, None, 2); m.kasten(e * 1.205, 1.85, -1.05, .02, .30, .85, .02, streif, LACK, F, 2); m.kasten(e * 1.38, 1.7, 1.9, .1, .2, .08, .05, SCHWARZ, GLATT)
        for z in (1.78, -1.75): m.reifen(e * 1.06, .5, z, .5, .38); m.rad(e * 1.06, .54, z, [(-.18, .51), (-.18, .62), (.18, .62), (.18, .51)], SCHWARZ, GLATT, bogen=True)
    m.kasten(0, .62, L, 1.1, .16, .13, .1, SCHWARZ, GLATT); m.kasten(0, .62, -L, 1.1, .16, .13, .1, SCHWARZ, GLATT); m.kasten(0, 1.02, L - .02, .55, .11, .06, .05, SCHWARZ, GLATT); lichter(m, .92, 1.05, L - .03, -L); schild(m, L + .13, -L - .13, .64)
    scheibe(m, 1.98, 2.165, .88, .33, .42); h = tuple(min(1, x * 1.12 + .03) for x in farbe); dk = tuple(x * .72 for x in farbe); H = -L + .27
    for e in (-1, 1):
        for i in range(5): m.kasten(e * 1.222, 2.3 + i * .07, -1.0, .022, .016, 1.45, .012, h if i % 2 else dk, LACK, F, 1)  # Sicken im Blech
        for z in (-2.05, -.02): m.kasten(e * 1.222, 1.9, z, .014, .62, .012, .004, SCHWARZ, GLATT, F, 1)
        m.kasten(e * 1.232, 1.47, -1.1, .02, .022, 1.0, .01, CHROM, METALL, None, 1); m.kasten(e * 1.222, .72, 0, .035, .07, 1.05, .03, SCHWARZ, GLATT, None, 2)
        m.kasten(e * 1.232, 1.85, -1.05, .012, .325, .88, .012, (.97, .93, .84), LACK, F, 2); m.kasten(e * 1.24, 1.85, -1.05, .012, .285, .83, .012, streif, LACK, F, 2)
        if back: brezel(m, e * 1.262, 1.86, -1.05, .23, e, F)
        else:  # Brief als Zeichen
            m.kasten(e * 1.254, 1.85, -1.05, .012, .2, .32, .02, (.97, .95, .9), GLATT, F, 2)
            for q in (-1, 1): m.kasten(e * 1.268, 1.9, -1.05, .006, .012, .17, .004, streif, GLATT, lambda X, Y, Z, q=q: F(X, Y + abs(Z + 1.05 - .17 * q) * .0 + (Z + 1.05) * q * .5 + .03, Z + q * .16), 1)
        m.kasten(e * 1.232, 1.95, 1.30, .012, .30, .035, .02, (.36, .46, .56), LACK, lambda X, Y, Z: F(X, Y, Z + (Y - 1.95) * .5), 1); m.kasten(e * 1.235, 1.88, 1.42, .010, .17, .1, .06, (.62, .43, .33), LACK, F, 3)
        m.kasten(e * 1.38, 1.7, 1.815, .08, .17, .012, .03, (.55, .65, .75), METALL, None, 2)
        for z in (1.78, -1.75): m.kasten(e * 1.08, .34, z - .6, .15, .17, .012, .01, SCHWARZ, GLATT, None, 1)
        for i in range(3): m.kasten(e * .92, 1.05, L + .04 + i * .008, .13 - i * .04, .1 - i * .03, .05, .03, (1, .95, .78) if i != 1 else CHROM, LICHT if i != 1 else METALL, None, 2)
        # Hecktüren: Fenster, Scharniere, Griff, hohe Rückleuchten
        m.kasten(e * .5, 2.02, H - .035, .36, .3, .03, .06, SCHWARZ, GLATT, F, 3); m.kasten(e * .5, 2.02, H - .05, .32, .26, .03, .05, GLAS, LACK, F, 3); m.kasten(e * .5, 2.02, H - .062, .03, .24, .024, .01, (.36, .46, .56), LACK, lambda X, Y, Z: F(X + (Y - 2.02) * .5, Y, Z), 1)
        for y in (1.55, 2.0, 2.45): m.kasten(e * 1.06, y, H - .03, .07, .035, .03, .015, CHROM, METALL, F, 1)
        m.kasten(e * 1.09, 1.3, -L + .06, .06, .28, .1, .03, (.85, .05, .04), LICHT, None, 2); m.kasten(e * .4, 1.72, H - .02, .3, .012, .03, .005, dk, LACK, F, 1)
        for z in (.9, -2.2): m.kasten(e * .98, 2.80, z, .035, .07, .035, .01, SCHWARZ, METALL, None, 1)
        m.kasten(e * .98, 2.88, -.65, .03, .03, 1.75, .02, CHROM, METALL, None, 2)
    m.kasten(0, 1.85, H - .025, .014, .85, .03, .005, SCHWARZ, GLATT, F, 1); m.kasten(.1, 1.55, H - .04, .05, .09, .03, .02, CHROM, METALL, F, 2); m.kasten(0, 2.62, H - .02, .3, .03, .05, .02, (1, .05, .03), LICHT, F, 2)
    for i in range(5): m.kasten(0, 2.88, .9 - i * .77, .98, .022, .022, .012, CHROM, METALL, None, 1)
    for i in range(5): m.kasten(0, 2.78, 1.0 - i * .75, .85, .012, .22, .01, dk, LACK, None, 1)  # Dachsicken
    if back:  # Brotkörbe auf dem Dach
        for z in (.35, -1.05):
            for i in range(3): m.kasten(0, 2.96 + i * .09, z, .74 + i * .03, .04, .52 + i * .03, .04, (.62, .38, .17) if i % 2 else (.74, .48, .23), HOLZ, None, 2)
            for i in range(5): m.kasten(-.52 + i * .26, 3.22, z, .1, .1, .42, .095, (.80, .48, .2), STOFF, None, 3); [m.kasten(-.52 + i * .26, 3.315, z - .24 + j * .16, .07, .012, .02, .008, (.95, .74, .42), STOFF, None, 1) for j in range(4)]
    else:  # Pakete mit Klebeband
        for x, z, a, b, c in ((-.35, .3, .45, .22, .4), (.5, .2, .3, .3, .32), (.2, -.9, .6, .26, .45), (-.55, -1.5, .3, .18, .3)):
            m.kasten(x, 2.9 + b, z, a, b, c, .02, (.72, .52, .32), GLATT, None, 2); m.kasten(x, 2.9 + b, z, .05, b + .006, c + .006, .01, (.9, .8, .6), GLATT, None, 1); m.kasten(x + a * .5, 2.9 + b * 2 + .004, z + c * .4, .1, .006, .07, .004, (.96, .96, .94), GLATT, None, 1)
    return fein(m, 1.222, L, 1.4, .6, [1.95, 1.0, -.9], [1.78, 2.32, .3], farbe, 2.75, .52, 1.02, None, .64)
def bus(farbe, unten):
    m = Netz(); L = 5.6; m.kasten(0, 1.0, 0, 1.45, .55, L, .22, unten); m.kasten(0, 2.62, 0, 1.45, .62, L, .24, farbe); m.kasten(0, 1.95, 0, 1.425, .75, L - .03, .2, GLAS); m.kasten(0, .48, 0, 1.38, .18, L - .15, .1, SCHWARZ, GLATT); m.kasten(0, 3.3, -.9, 1.0, .13, 2.4, .1, (.86, .87, .88), LACK)
    for e in (-1, 1):
        for i in range(8): m.kasten(e * 1.425, 1.95, -L + .45 + i * 1.5, .035, .62, .07, .03, farbe, LACK, None, 2)
        for z in (3.7, -3.2): m.reifen(e * 1.26, .56, z, .56, .42); m.rad(e * 1.26, .6, z, [(-.2, .57), (-.2, .69), (.2, .69), (.2, .57)], SCHWARZ, GLATT, bogen=True)
        m.kasten(e * 1.68, 2.15, L - .02, .1, .26, .1, .06, SCHWARZ, GLATT)
    m.kasten(0, 2.86, L - .02, .95, .17, .05, .03, SCHWARZ, GLATT); m.kasten(0, 2.86, L, .78, .09, .05, .02, (1, .62, .08), LICHT); m.kasten(0, 2.86, -L, .3, .12, .05, .02, (1, .62, .08), LICHT); lichter(m, 1.12, .92, L - .02, -L + .02, .19); schild(m, L + .04, -L - .04, .62)
    for e in (-1, 1):
        for z in (4.55, -.55):  # Türen mit Rahmen, Scheiben und Griffstangen
            m.kasten(e * 1.452, 1.75, z, .016, 1.12, .62, .02, SCHWARZ, GLATT, None, 2)
            for dz in (-.3, .3): m.kasten(e * 1.466, 1.95, z + dz, .014, .78, .24, .03, GLAS, LACK, None, 2); m.kasten(e * 1.49, 1.55, z + dz * .3, .012, .3, .012, .01, (1, .78, .18), METALL, None, 1)
        for i in range(9): m.kasten(e * 1.456, .72, -4.6 + i * 1.02, .012, .2, .012, .004, (.3, .3, .32), GLATT, None, 1)
        m.kasten(e * 1.456, 1.17, 0, .012, .02, L - .3, .008, CHROM, METALL, None, 1); m.kasten(e * .95, 1.24, L + .02, .1, .05, .03, .02, (1, .5, .04), LICHT, None, 2); m.kasten(e * .95, 1.24, -L - .02, .1, .05, .03, .02, (1, .5, .04), LICHT, None, 2)
        m.kasten(e * .5, 1.62, L + .03, .012, .42, .012, .005, SCHWARZ, GLATT, lambda X, Y, Z, e=e: (X + (Y - 1.3) * .5 * e, Y, Z), 1)
    for i in range(3): m.kasten(0, 3.42, -2.4 + i * 1.5, .62, .07, .5, .05, (.7, .72, .75), LACK, None, 2); m.rad(0, 3.5, -2.4 + i * 1.5, [(-.02, 0), (-.02, .02), (.02, .02), (.02, 0)], SCHWARZ)
    m.kasten(0, 2.0, L + .004, 1.26, .60, .02, .015, GLAS, LACK, None, 2); scheibe(m, 2.0, L + .024, 1.22, .56, .0); zeichen(m, L + .055, .62); zeichen(m, -L - .055, .62)
    B = {'H': (17, 17, 31, 17, 17), 'B': (30, 17, 30, 17, 30), 'F': (31, 16, 30, 16, 16), '7': (31, 1, 2, 4, 4), ' ': (0,) * 5}  # Zielanzeige
    for q, X, Z in ((1, .56, L + .052), (-1, -.24, -L - .052)):
        for i, z in enumerate('7 HBF' if q > 0 else '7'):
            for r in range(5):
                for c in range(5):
                    if B[z][r] >> (4 - c) & 1: m.kasten((X if q > 0 else X + .24) - q * (i * .235 + c * .036 - (0 if q > 0 else .07)), 2.92 - r * .032, Z, .016, .015, .004, .002, SCHWARZ, GLATT, None, 1)
    m.kasten(0, 2.02, -L - .01, 1.12, .46, .03, .08, GLAS, LACK, None, 3); m.kasten(0, 1.42, -L - .012, 1.0, .02, .03, .01, CHROM, METALL, None, 1); m.kasten(0, 2.62, -L - .012, .5, .03, .03, .02, (1, .05, .03), LICHT, None, 2)
    for x in (-.55, -.3): m.kasten(x, 2.02, -L - .03, .04, .42, .02, .01, (.36, .46, .56), LACK, lambda X, Y, Z: (X + (Y - 2.02) * .5, Y, Z), 1)
    m.kasten(0, 1.22, -L - .015, .95, .14, .03, .02, tuple(x * .8 for x in unten), LACK, None, 2)
    for e in (-1, 1):
        for i in range(7):  # Fahrgäste und Spiegelung in den Seitenscheiben, Klappfenster
            z = -L + 1.2 + i * 1.5; m.kasten(e * 1.432, 2.36, z, .012, .012, .66, .004, SCHWARZ, GLATT, None, 1); m.kasten(e * 1.43, 1.98, z + .3, .01, .56, .05, .01, (.36, .46, .56), LACK, lambda X, Y, Z: (X, Y, Z + (Y - 1.98) * .5), 1)
            c = ((.62, .43, .33), (.45, .29, .2), (.78, .58, .45))[i % 3]; g = ((.7, .25, .2), (.2, .45, .6), (.75, .6, .2), (.3, .55, .35))[i % 4]; m.kasten(e * 1.426, 1.86, z - .3, .012, .15, .12, .1, c, LACK, None, 3); m.kasten(e * 1.426, 1.47, z - .3, .012, .24, .22, .1, g, LACK, None, 3); m.kasten(e * 1.424, 1.97, z - .32, .015, .1, .13, .08, (.2, .13, .08), LACK, None, 3)
        for i in range(4): m.kasten(e * 1.455, 2.98 + i * .06, 0, .014, .012, L - .4, .006, tuple(x * .78 for x in farbe), LACK, None, 1)
        m.kasten(e * 1.05, 3.24, 0, .03, .03, L - .5, .02, CHROM, METALL, None, 1); m.kasten(e * 1.68, 2.15, L - .13, .08, .22, .012, .04, (.55, .65, .75), METALL, None, 2)
        for z in (3.7, -3.2): m.kasten(e * 1.28, .36, z - .7, .17, .18, .012, .01, SCHWARZ, GLATT, None, 1)
    for i in range(6): m.kasten(0, .85 + i * .055, -L - .02, .7, .012, .02, .005, SCHWARZ, GLATT, None, 1)
    return m
def laster(farbe, ladung):
    m = Netz(); L = 4.4; v = 3.35; m.kasten(0, .72, -.2, .62, .14, L - .3, .08, SCHWARZ, METALL); m.kasten(0, 1.25, v, 1.32, .55, 1.03, .24, farbe); m.kasten(0, 2.25, v - .06, 1.31, .72, .95, .22, farbe, LACK, verjuengt(1.6, 2.95, .93, .86, -.08, v)); m.kasten(0, 2.2, v + .72, 1.12, .38, .26, .08, GLAS, LACK, verjuengt(1.6, 2.95, .93, .8, -.1, v + .5))
    for e in (-1, 1):
        m.kasten(e * 1.29, 2.2, v + .1, .05, .32, .42, .05, GLAS, LACK, verjuengt(1.6, 2.95, .93, 1, 0, 0)); m.kasten(e * 1.5, 2.1, v + .8, .1, .28, .09, .05, SCHWARZ, GLATT)
        for z in (v - .05, -1.3, -2.6): m.reifen(e * 1.12, .58, z, .58, .44)
        m.kasten(e * 1.12, 1.26, v - .05, .26, .06, .72, .05, SCHWARZ, GLATT)
    m.kasten(0, .62, v + .98, 1.25, .2, .14, .1, SCHWARZ, GLATT); m.kasten(0, 1.25, v + 1.0, .7, .2, .06, .05, SCHWARZ, GLATT); lichter(m, 1.02, .98, v + 1.02, -L - .05, .18); schild(m, v + 1.13, -L - .08, .62); m.kasten(0, .72, -L, 1.2, .1, .08, .05, SCHWARZ, GLATT)
    for e in (-1, 1):  # Fahrerhaus und Rahmen: Türfuge, Griff, Tank, Auspuffrohr, Blinker, Seitenleuchten
        m.kasten(e * 1.325, 1.6, v - .42, .012, .75, .014, .004, SCHWARZ, GLATT, None, 1); m.kasten(e * 1.325, 1.6, v + .55, .012, .75, .014, .004, SCHWARZ, GLATT, None, 1); m.kasten(e * 1.34, 1.5, v - .25, .025, .03, .12, .02, CHROM, METALL, None, 2)
        m.kasten(e * 1.0, .68, .75, .22, .24, .62, .16, CHROM, METALL); m.kasten(e * 1.05, 2.9, v - 1.0, .06, .85, .06, .05, CHROM, METALL, None, 3); m.kasten(e * 1.12, .82, v + 1.0, .1, .05, .05, .02, (1, .5, .04), LICHT, None, 2)
        for i in range(4): m.kasten(e * .98, .86, -3.9 + i * 1.2, .03, .04, .06, .02, (1, .5, .04), LICHT, None, 2)
        for i in range(2): m.kasten(e * 1.2, .5 + i * .3, v + .05, .12, .025, .3, .02, (.35, .36, .38), METALL, None, 2)
        m.kasten(e * .4, 2.05, v + 1.0, .012, .3, .012, .005, SCHWARZ, GLATT, lambda X, Y, Z, e=e: (X + (Y - 1.8) * .6, Y, Z - (Y - 1.8) * .1), 1)
    for i in range(7): m.kasten(0, 1.08 + i * .055, v + 1.06, .66, .012, .02, .005, CHROM if i % 2 else SCHWARZ, METALL, None, 1)
    for i in range(5): m.kasten(-.6 + i * .3, 3.02, v + .3, .05, .04, .05, .02, (1, .62, .1), LICHT, None, 2)
    scheibe(m, 2.18, v + .985, 1.0, .32, .16); zeichen(m, v + 1.165, .62); zeichen(m, -L - .115, .62)
    for e in (-1, 1):
        for z in (-1.3, -2.6): m.rad(e * 1.12, .62, z, [(-.24, .62), (-.24, .68), (.24, .68), (.24, .62)], SCHWARZ, GLATT, bogen=True)
        m.kasten(e * 1.14, .42, -3.35, .24, .24, .014, .01, SCHWARZ, GLATT, None, 1); m.kasten(e * 1.5, 2.1, v + .705, .08, .24, .012, .03, (.55, .65, .75), METALL, None, 2)
        for i in range(3): m.kasten(e * 1.335, 1.0 + i * .05, v + .75, .012, .012, .2, .005, tuple(x * .6 for x in farbe), LACK, None, 1)
        m.kasten(e * 1.18, .72, -.55, .03, .16, .5, .02, (.6, .62, .65), METALL, None, 2)
    if ladung == 'fass':
        m.kasten(0, .98, -1.25, 1.3, .12, 3.1, .06, (.55, .33, .16), HOLZ)
        for z in (-3.3, -1.95, -.6, .75):
            for x in (-.64, .64):
                m.rad(x, 1.72, z, [(-.56, 0), (-.56, .47), (-.3, .57), (0, .6), (.3, .57), (.56, .47), (.56, 0)], (.62, .37, .17), HOLZ)
                for a in (-.36, .36): m.rad(x + a, 1.72, z, [(-.05, .54), (-.05, .6), (.05, .6), (.05, .54)], (.35, .36, .38), METALL)
    elif ladung == 'streu':
        m.kasten(0, 1.5, -1.3, 1.25, .6, 2.9, .12, farbe, LACK, verjuengt(.9, 2.1, 1.08, 1.04)); m.kasten(0, 2.1, -1.3, 1.2, .14, 2.8, .1, (.9, .93, .97), GLATT); m.kasten(0, 3.05, v - .1, .2, .1, .2, .08, (1, .5, .02), LICHT)
        m.kasten(0, .75, v + 1.65, 2.0, .58, .12, .1, (.95, .55, .05), LACK, lambda x, y, z: (x, y, z + .45 * ((y - .6) ** 2) - .22 * abs(x))); 
        for x in (-1.5, -.5, .5, 1.5): m.kasten(x, .95, v + 1.62, .14, .12, .13, .03, (.85, .06, .05), GLATT, lambda x, y, z: (x, y, z + .45 * ((y - .6) ** 2) - .22 * abs(x)))
        m.kasten(0, .7, v + 1.3, .5, .12, .35, .05, SCHWARZ, METALL)
    else:
        f = ladung; m.kasten(0, 2.12, -1.25, 1.36, 1.22, 3.12, .06, f, GLATT)
        for e in (-1, 1):
            for i in range(15): m.kasten(e * 1.36, 2.12, -4.1 + i * .407, .045, 1.08, .11, .03, tuple(x * .88 for x in f), GLATT, None, 2)
        for y in (.95, 3.3): [m.kasten(e * 1.375, y, -1.25, .03, .06, 3.1, .02, tuple(x * .62 for x in f), METALL, None, 2) for e in (-1, 1)]; m.kasten(0, y, -4.4, 1.36, .06, .04, .02, tuple(x * .62 for x in f), METALL, None, 2)
        m.kasten(0, 2.12, -4.385, .012, 1.16, .03, .005, SCHWARZ, GLATT, None, 1)
        for x in (-1.25, 1.25): [m.kasten(x, .98 + j * .76, -4.4, .1, .05, .04, .02, CHROM, METALL, None, 1) for j in range(4)]
        for i in range(8): m.kasten(0, 3.345, -4.0 + i * .78, 1.3, .02, .05, .01, tuple(x * .8 for x in f), GLATT, None, 1)
        for e in (-1, 1): m.kasten(e * 1.41, 2.3, -1.25, .012, .5, 1.5, .02, (.95, .93, .87), GLATT, None, 2); m.kasten(e * 1.425, 2.3, -1.25, .01, .42, 1.42, .02, tuple(x * .55 for x in f), GLATT, None, 2); [m.kasten(e * 1.44, 2.3, -2.15 + j * .6, .01, .26, .2 - .05 * (j % 2), .06, (.97, .8, .3) if j % 2 else (.95, .93, .87), GLATT, None, 3) for j in range(4)]
        for i in range(8): m.kasten(-1.05 + i * .3, .72, -4.49, .075, .09, .012, .005, (.9, .1, .06) if i % 2 else (.95, .95, .92), GLATT, None, 1)
        for x in (-.95, -.4, .4, .95): m.kasten(x, 2.12, -4.4, .035, 1.05, .045, .03, CHROM, METALL, None, 2)
    return m
def trecker(farbe):
    m = Netz(); m.kasten(0, 1.35, 1.15, .52, .42, 1.15, .18, farbe); m.kasten(0, .85, .6, .42, .28, 1.5, .1, SCHWARZ, METALL); m.kasten(0, 1.3, 2.28, .42, .32, .05, .04, SCHWARZ, GLATT); m.kasten(0, 2.35, -.65, .88, .62, .82, .1, GLAS, LACK); m.kasten(0, 3.0, -.65, .98, .09, .95, .08, farbe)
    for e in (-1, 1):
        for z in (.14, -1.42): m.kasten(e * .86, 2.3, z, .05, .66, .05, .03, SCHWARZ, GLATT, None, 2)
        m.reifen(e * 1.12, .98, -.85, .98, .52); m.reifen(e * .92, .56, 1.65, .56, .36); m.kasten(e * 1.1, 2.02, -.85, .3, .06, .85, .05, farbe, LACK, lambda x, y, z: (x, y - .35 * (z + .85) ** 2, z)); m.kasten(e * .3, 1.42, 2.3, .12, .12, .06, .05, (1, .95, .78), LICHT); m.kasten(e * 1.05, 1.75, -1.72, .1, .08, .05, .03, (1, .05, .03), LICHT)
    m.kasten(.36, 2.1, 1.3, .06, .45, .06, .05, SCHWARZ, METALL); scheibe(m, 2.35, .182, .74, .48, .0); m.kasten(0, 3.13, -.3, .12, .06, .12, .05, (1, .5, .02), LICHT)
    for e in (-1, 1):
        for i in range(6): m.kasten(e * .525, 1.3 + (i % 2) * .0 + .16, .55 + i * .2, .012, .15, .03, .01, SCHWARZ, GLATT, None, 1)
        m.kasten(e * .53, 1.64, 1.15, .012, .03, 1.0, .01, (.95, .92, .8), LACK, None, 1)
        for i in range(16): w = 2 * math.pi * i / 16; m.kasten(e * 1.12, .98 + math.cos(w) * .98, -.85 + math.sin(w) * .98, .25, .05, .05, .02, GUMMI, GLATT, None, 1)
    for i in range(7): m.kasten(0, 1.05 + i * .085, 2.34, .36, .014, .02, .006, CHROM, METALL, None, 1)
    m.kasten(0, .75, -2.2, .06, .06, .8, .04, SCHWARZ, METALL); m.kasten(0, 1.05, -4.1, 1.25, .1, 1.75, .06, (.55, .33, .16), HOLZ)
    for e in (-1, 1): m.reifen(e * 1.1, .5, -4.2, .5, .32); m.kasten(e * 1.24, 1.35, -4.1, .04, .25, 1.75, .03, (.6, .36, .18), HOLZ, None, 2)
    for x, y, z in ((-.6, 1.72, -3.3), (.6, 1.72, -3.3), (-.6, 1.72, -4.85), (.6, 1.72, -4.85), (0, 2.72, -4.1)): m.rad(x, y, z, [(-.55, 0), (-.55, .5), (-.45, .57), (.45, .57), (.55, .5), (.55, 0)], (.93, .77, .32), 7)
    m.kasten(0, 1.05, -5.88, .5, .08, .03, .02, (1, .05, .03), LICHT); m.p = [x + (1.75 if i % 3 == 2 else 0) for i, x in enumerate(m.p)]; return m
AUTOS = {
    'taxi': pkw(hexa(0xF1E6C4), taxi=True), 'rot': pkw(hexa(0xD8322B)), 'blau': pkw(hexa(0x2F78C9)), 'mint': pkw(hexa(0x7CCDB2)), 'kombi': pkw(hexa(0xE9A02C), kombi=True), 'gruen': pkw(hexa(0x3E8E46), kombi=True),
    'post': transporter(hexa(0xF4F2EC), hexa(0x1D8F8A)), 'baecker': transporter(hexa(0xF3C64B), hexa(0x8A4B22), True), 'bus': bus(hexa(0xF2F0EA), hexa(0xD33A32)), 'gelbbus': bus(hexa(0xF6C82E), hexa(0xF6C82E)),
    'laster': laster(hexa(0x2B6CB0), hexa(0xC8402F)), 'laster2': laster(hexa(0xE6E3DA), hexa(0x2F8F7F)), 'fass': laster(hexa(0x2E7D4F), 'fass'), 'streu': laster(hexa(0xF28A1C), 'streu'), 'trecker': trecker(hexa(0x3C9A3F)), 'trecker2': trecker(hexa(0xC73A2B)) }
def schreiben(datei, vor, dinge, stoffe):  # dinge: Name -> [(Material, Netz), ...]
    J = dict(asset=dict(version='2.0', generator='SpazzerX'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[dict(name=s['name']) for s in stoffe], accessors=[], bufferViews=[], buffers=[{}]); bin_ = bytearray(); NR = {s['name']: i for i, s in enumerate(stoffe)}
    def acc(w, art, typ, ziel, mehr=None):
        d = struct.pack('<%d%s' % (len(w), 'I' if typ == 5125 else 'f'), *w); n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[art]; J['bufferViews'].append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(d), target=ziel)); bin_.extend(d); J['accessors'].append(dict(bufferView=len(J['bufferViews']) - 1, componentType=typ, count=len(w) // n, type=art, **(mehr or {}))); return len(J['accessors']) - 1
    f32 = lambda a: struct.unpack('<f', struct.pack('<f', a))[0]
    for name, teile in dinge.items():
        prim = []
        for stoff, m in teile:
            lo = [f32(min(m.p[i::3])) for i in range(3)]; hi = [f32(max(m.p[i::3])) for i in range(3)]; n = len(m.p) // 3; print(name, stoff, len(m.i) // 3, [round(x, 2) for x in lo], [round(x, 2) for x in hi])
            prim.append(dict(material=NR[stoff], indices=acc(m.i, 'SCALAR', 5125, 34963), attributes=dict(POSITION=acc(m.p, 'VEC3', 5126, 34962, dict(min=lo, max=hi)), NORMAL=acc(m.n, 'VEC3', 5126, 34962), TEXCOORD_0=acc([0.0] * (2 * n), 'VEC2', 5126, 34962), TEXCOORD_1=acc(m.k, 'VEC2', 5126, 34962), COLOR_0=acc(m.c, 'VEC4', 5126, 34962))))
        J['meshes'].append(dict(name=vor + name, primitives=prim)); J['nodes'].append(dict(name=vor + name, mesh=len(J['meshes']) - 1)); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    J['buffers'][0]['byteLength'] = len(bin_); t = json.dumps(J).encode(); t += b' ' * (-len(t) % 4)
    with open(os.path.join(ZIEL, datei + '.glb'), 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(bin_)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(bin_), b'BIN\0') + bin_)
    json.dump(dict(materialien=stoffe), open(os.path.join(ZIEL, datei + '.json'), 'w'))
def stoff(name, bewegt=0, inst=0, beid=0, rau=.6): return dict(name=name, farbe=[1, 1, 1], art='welt', bewegt=bewegt, inst=inst, beidseitig=beid, deckkraft=1, rau=rau)
if __name__ == '__main__': schreiben('Verkehr', 'Auto_', {n: [('welt_0', staub(m))] for n, m in AUTOS.items()}, [stoff('welt_0')])
