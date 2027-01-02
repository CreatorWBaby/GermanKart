# Hörproben für das Driften. Jede Probe ist ein ganzer Drift: einlenken, halten, mit jeder Funkenstufe voller, loslassen mit Schub.
# Anders als früher singt hier kein gerechneter Ton, sondern Reibung: Rauschen regt schmale, zitternde Eigentöne des Gummis an.
# Aufruf: python driftproben.py <Ordner mit S_schub_drift3.wav> <Ziel> <1..3>
import array, math, random, struct, sys, wave
R = 48000; D = 6.5; N = int(D * R); A, E = .4, 4.9; P2 = 2 * math.pi
def sm(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def huelle(t, an=.05, aus=.16): return sm(A, A + an, t) * (1 - sm(E, E + aus, t))
def stufe(t): return sm(1.5, 1.7, t) + sm(2.7, 2.9, t) + sm(3.9, 4.1, t)
class Irr: # glatter Zufall zwischen etwa -1 und 1
    def __init__(s, r, hz): s.r, s.k, s.v, s.w, s.z = r, 1 - math.exp(-P2 * hz * 16 / R), 0, 0, 0; s.hz = max(1, int(R / 16 / hz / 3))
    def __call__(s, i):
        if i % s.hz == 0: s.z = s.r.uniform(-1, 1)
        s.v += s.k * (s.z - s.v); s.w += s.k * (s.v - s.w); return 1.6 * s.w
def reibung(seed, f0, guete, teile, g, zittern=.03, ruckeln=.5, tonhoehe=lambda t: 1., an=.05): # ein Reifen: Eigentöne f0 mal teile
    r = random.Random(seed); weit, eng, kraft, rau = Irr(r, .9), Irr(r, 14), Irr(r, 5), Irr(r, 38); X = [0.] * N; S = [[0., 0., 0., 0., 0.] for _ in teile]
    for i in range(int(A * R), int((E + .3) * R)):
        if i % 16 == 0:
            t = i / R; j = i // 16; h = g * huelle(t, an); f = f0 * tonhoehe(t) * (1 + .06 * weit(j) + zittern * eng(j)); h *= max(0, .75 + .55 * kraft(j)) * max(0, 1 - ruckeln + ruckeln * (1 + 1.3 * rau(j)))
            for s, (v, gg, q) in zip(S, teile): w = P2 * min(9500, f * v) / R; rr = math.exp(-w / (2 * guete * q)); s[2] = 2 * rr * math.cos(w); s[3] = rr * rr; s[4] = gg * (1 - rr * rr) ** .5 * 1.6
        n = r.gauss(0, 1); y = 0
        for s in S: z = s[2] * s[0] - s[3] * s[1] + n * s[4] * .06; s[1] = s[0]; s[0] = z; y += z
        X[i] = h * math.tanh(1.5 * y)
    return X
def schrubben(seed, tief, hoch, g, an=.04, heller=0., ruckeln=.3): # Gummi, das über Asphalt schrubbt: breites Rauschen zwischen tief und hoch
    r = random.Random(seed); u, rau = Irr(r, 6), Irr(r, 55); z = [0.] * 5; X = [0.] * N; h = k1 = k2 = 0
    for i in range(int(A * R), int((E + .4) * R)):
        if i % 16 == 0: t = i / R; j = i // 16; h = g * huelle(t, an, .28) * max(0, 1 + .3 * u(j)) * max(0, 1 + ruckeln * 2 * rau(j)); k1 = 1 - math.exp(-P2 * hoch * (1 + heller * stufe(t)) / R); k2 = 1 - math.exp(-P2 * tief / R)
        n = r.uniform(-1, 1); z[0] += k1 * (n - z[0]); z[1] += k1 * (z[0] - z[1]); z[2] += k2 * (z[1] - z[2]); z[3] += k2 * (z[1] - z[2] - z[3]); X[i] = h * (z[1] - z[2] - z[3])
    return X
def dazu(Z, X, g=1.): 
    for i in range(N): Z[i] += X[i] * g
def schreibe(name, L, Q, ordner, ziel):
    w = wave.open(f'{ordner}/S_schub_drift3.wav'); a = array.array('h'); a.frombytes(w.readframes(10 ** 8)); k = w.getnchannels(); i0 = int((E + .02) * R)
    d1, d2 = int(.031 * R), int(.043 * R); m = sorted(abs(x) for x in L + Q)[int(2 * N * .9995)]
    L = [.62 * math.tanh(x / m) for x in L]; Q = [.62 * math.tanh(x / m) for x in Q]
    for i in range(len(a) // k):
        if i0 + i < N: L[i0 + i] += a[i * k] / 32768 * .55; Q[i0 + i] += a[i * k] / 32768 * .55
    lp = lq = 0 # kurzer Widerhall von der Strecke
    for i in range(d2, N): lp += .25 * (Q[i - d1] - lp); lq += .25 * (L[i - d2] - lq); L[i] += .2 * lp; Q[i] += .2 * lq
    with wave.open(f'{ziel}/{name}.wav', 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes(b''.join(struct.pack('<hh', *(int(max(-1, min(1, x)) * 32000) for x in p)) for p in zip(L, Q)))
    print('fertig', name)
ordner, ziel, nr = sys.argv[1], sys.argv[2], int(sys.argv[3]); L = [0.] * N; Q = [0.] * N
if nr == 1: # weich: nur Gummi und Luft, kein Quietschen
    for X, s in ((L, 1), (Q, 2)): dazu(X, schrubben(s, 500, 2100, 2.6, heller=.22)); dazu(X, schrubben(s + 4, 90, 330, 2.6, ruckeln=.45)); dazu(X, schrubben(s + 8, 3200, 7500, .35, heller=.15)); dazu(X, reibung(s + 12, 330, 3.2, ((1, 1, 1), (2.2, .5, 1)), .30))
    name = 'Drift-1-Weich'
elif nr == 2: # echter Reifen: vier Reifen quietschen rau durcheinander, rutschen und greifen
    for k, (f, g, pan) in enumerate(((610, 1, -.5), (742, .9, .5), (905, .6, -.15), (1130, .42, .3))):
        x = reibung(20 + k, f, 17, ((1, 1, 1), (2.01, .5, .8), (3.03, .28, .6), (4.1, .12, .5)), g, .035, .55, lambda t: (.84 + .16 * sm(A, A + .18, t)) * (1 + .035 * stufe(t)) * (1 - .22 * sm(E, E + .2, t)), .03); dazu(L, x, .55 * (1 - pan)); dazu(Q, x, .55 * (1 + pan))
    for X, s in ((L, 1), (Q, 2)): dazu(X, schrubben(s, 380, 1900, 1.1)); dazu(X, schrubben(s + 4, 80, 300, 1.5, ruckeln=.45))
    name = 'Drift-2-Echter-Reifen'
else: # Arcade: satter Zug, der mit jeder Stufe höher und voller wird, das Quietschen nur als Würze
    for X, s in ((L, 1), (Q, 2)):
        dazu(X, schrubben(s, 260, 1300, 2.3, heller=.4)); dazu(X, schrubben(s + 4, 70, 260, 2.2, ruckeln=.25)); dazu(X, reibung(s + 30, 210, 9, ((1, 1, 1), (1.5, .6, 1), (2, .7, 1), (3, .4, 1), (4, .25, 1)), .55, .01, .15, lambda t: 1.26 ** stufe(t) * (1 + .03 * (t - A)), .15))
    for k, (f, pan) in enumerate(((690, -.4), (860, .4))): x = reibung(40 + k, f, 14, ((1, 1, 1), (2.02, .45, .8), (3.05, .2, .6)), .34, .03, .5); dazu(L, x, .5 * (1 - pan)); dazu(Q, x, .5 * (1 + pan))
    name = 'Drift-3-Arcade'
schreibe(name, L, Q, ordner, ziel)
