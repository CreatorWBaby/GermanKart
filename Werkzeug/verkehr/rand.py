# Fahnen und Kurventafeln für den Streckenrand als Import/Rand.glb. Aufruf: python rand.py
import math
from autos import Netz, schreiben, stoff, SCHWARZ, CHROM, GLATT, METALL, STOFF
def fahne(art):
    m, t = Netz(), Netz(); H = 4.6
    m.kasten(0, .09, 0, .22, .09, .22, .05, SCHWARZ, GLATT); m.kasten(0, H / 2, 0, .035, H / 2, .035, .03, CHROM, METALL, None, 2)
    n = 26; w = lambda u: .98 * min(1, (u * 5) ** .5) * (1 - max(0, (u - .62) / .38) ** 2.2) + .02; b = 8; P, F = [], []; je = {}
    for e in (1, -1):
        for i in range(n + 1):
            u = i / n
            for j in range(b + 1): P.append((.03 + w(u) * j / b, .75 + u * (H - .8), .012 * e))
    for e in (0, 1):
        for i in range(n):
            for j in range(b):
                o = e * (n + 1) * (b + 1); A, B, C, D = o + i * (b + 1) + j, o + i * (b + 1) + j + 1, o + (i + 1) * (b + 1) + j + 1, o + (i + 1) * (b + 1) + j; u = (i + .5) / n; v = j / b
                hell = (abs(u - .30 - .16 * v) < .06 or abs(u - .46 - .16 * v) < .025) if art == 0 else ((int(u * 9) + int(v * 2)) % 2 and u < .34) if art == 1 else (u - .52) ** 2 * 14 + (v - .45) ** 2 * 1.4 < .22
                je.setdefault(bool(hell), []).extend([(A, B, C), (A, C, D)] if not e else [(A, C, B), (A, D, C)])
    for hell, T in je.items(): t.dazu(P, T, (.16, .16, .2) if hell else (1, 1, 1), STOFF)
    return [('welt_0', m), ('welt_4', t)]
def tafel(e):  # Pfeile zeigen für den Fahrer nach rechts (e=1) oder links (e=-1)
    m = Netz(); 
    for x in (-.95, .95): m.kasten(x, .75, -.09, .045, .75, .045, .03, CHROM, METALL, None, 2)
    m.kasten(0, 1.25, 0, 1.3, .48, .05, .05, (.96, .96, .96), GLATT)
    for i in (-1, 0, 1): m.kasten(i * .8, 1.25, .045, .19, .45, .02, .015, (.86, .05, .05), GLATT, lambda x, y, z: (x + e * (.24 - .62 * abs(y - 1.25)), y, z), 2)
    return [('welt_0', m)]
schreiben('Rand', 'Rand_', {'Fahne0': fahne(0), 'Fahne1': fahne(1), 'Fahne2': fahne(2), 'TafelR': tafel(1), 'TafelL': tafel(-1)}, [stoff('welt_0'), stoff('welt_4', 4, 1, 1, .8)])
