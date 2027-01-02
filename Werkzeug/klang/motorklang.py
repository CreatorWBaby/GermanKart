# Macht die Motorschleifen hörbar: Bisher lag fast alles unter 150 Hz und ging unter Musik und Fahrtwind verloren.
# Dazu kommen Obertöne, Auspuffrauschen im Takt der Zündung und mehr Mitten. Alle Filter laufen im Kreis, damit die Schleife nahtlos bleibt.
# Aufruf: motorklang.py <Ordner mit den alten S_*a.wav> <Zielordner>
import sys, os, wave, array, math, random
ARTEN = {'Motor': (3.2, .5, 1900), 'boxer': (2.8, .42, 1500), 'trecker': (3.6, .5, 1100), 'acht': (3.0, .6, 1300), 'strom': (1.3, .12, 3200)}  # Verzerrung, Rauschen, Mitte des Auspuffs in Hz
def kreis(x, f):  # Filter zweimal über die Schleife, nur der zweite Durchgang zählt: eingeschwungen
    f(x); return f(x)
def bi(b0, b1, b2, a1, a2):
    z = [0., 0.]
    def lauf(x):
        o = []; z1, z2 = z
        for v in x: y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; o.append(y)
        z[:] = z1, z2; return o
    return lauf
def hoch(f, r, q=.707): w = 2 * math.pi * f / r; c = math.cos(w); a = math.sin(w) / 2 / q; n = 1 + a; return bi((1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, -2 * c / n, (1 - a) / n)
def tief(f, r, q=.707): w = 2 * math.pi * f / r; c = math.cos(w); a = math.sin(w) / 2 / q; n = 1 + a; return bi((1 - c) / 2 / n, (1 - c) / n, (1 - c) / 2 / n, -2 * c / n, (1 - a) / n)
def glocke(f, r, q, db): A = 10 ** (db / 40); w = 2 * math.pi * f / r; c = math.cos(w); a = math.sin(w) / 2 / q; n = 1 + a / A; return bi((1 + a * A) / n, -2 * c / n, (1 - a * A) / n, -2 * c / n, (1 - a / A) / n)
def rms(x): return math.sqrt(sum(v * v for v in x) / len(x))
def band(x, r, lo, hi): return rms(kreis(kreis(x, hoch(lo, r)), tief(hi, r)))
def db(v): return round(20 * math.log10(max(v, 1e-9)), 1)
def mache(art, x, r, saat):
    drall, rausch, mitte = ARTEN[art]; x = kreis(x, hoch(55, r)); e = rms(x); x = [v / e for v in x]
    o = [math.tanh(drall * v * .8 + .25) for v in x]; m = sum(o) / len(o); o = [v - m for v in o]  # unsymmetrisch: auch gerade Obertöne
    o = kreis(kreis(o, glocke(420, r, .8, 7)), glocke(mitte, r, .7, 6)); o = kreis(o, glocke(95, r, .9, -5))
    h = kreis([max(0., v) for v in x], tief(260, r)); z = random.Random(saat); n = kreis(kreis([z.uniform(-1, 1) for _ in x], hoch(mitte * .5, r)), tief(min(mitte * 2, 7000), r)); n = [a * max(0., b) for a, b in zip(n, h)]
    f = rausch * rms(o) / rms(n); o = [a + f * b for a, b in zip(o, n)]; o = kreis(o, tief(7500 if art != 'strom' else 9500, r))
    e = rms(o); o = [math.tanh(v / e * .2 * 1.02) for v in o]; e = rms(o); return [v / e * .178 for v in o]  # -15 dB
if __name__ == '__main__':
    von, nach = sys.argv[1:3]; os.makedirs(nach, exist_ok=True)
    for art in ARTEN:
        for i in range(5):
            w = wave.open(f'{von}/S_{art}{i}a.wav'); r, k = w.getframerate(), w.getnchannels(); a = array.array('h'); a.frombytes(w.readframes(w.getnframes())); x = [v / 32768 for v in a[::k]]
            y = mache(art, x, r, i + 7); s = max(abs(v) for v in y); sprung = abs(y[0] - y[-1]); schritt = max(abs(y[j] - y[j - 1]) for j in range(1, len(y)))
            o = wave.open(f'{nach}/S_{art}{i}a.wav', 'w'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(r); o.writeframes(array.array('h', [int(max(-1, min(1, v)) * 32767) for v in y]).tobytes()); o.close()
            print(f'{art}{i}: 200-4000 Hz {db(band(x, r, 200, 4000))} -> {db(band(y, r, 200, 4000))} dB, unter 150 Hz {db(band(x, r, 20, 150))} -> {db(band(y, r, 20, 150))} dB, Spitze {s:.2f}, Naht {sprung:.3f} (größter Schritt {schritt:.3f})')
