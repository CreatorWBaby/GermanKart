"""Kleines Tonstudio für die Musik von GermanKart.

Melodien und Akkorde stehen als Text in den Liedern (lieder.py). Dieses Modul macht daraus einzelne Spuren,
lässt sie von FluidSynth mit echten Instrumentaufnahmen spielen und mischt sie: Verstärker für E-Gitarren,
Klangregler, Kompressor, Raum, Lautheit. Heraus kommt eine Datei mit nahtloser Schleife.
"""
import os, random, subprocess, tempfile, zlib
from concurrent.futures import ThreadPoolExecutor
import mido
import numpy as np
from scipy import signal

SR = 48000
SF = os.environ.get('GK_SF', '/usr/share/sounds/sf2/MuseScore_General_Full.sf2')
DUR = [0, 2, 4, 5, 7, 9, 11]
MOLL = [0, 2, 3, 5, 7, 8, 10]


# ---------- Schreibweise ----------
def stufe(tok, skala):
    """'5', "1'", '7,', 'b3', '#4' -> Halbtöne über dem Grundton"""
    v = 0
    while tok[0] in 'b#':
        v += -1 if tok[0] == 'b' else 1
        tok = tok[1:]
    s = skala[int(tok[0]) - 1] + v
    return s + 12 * tok.count("'") - 12 * tok.count(',')


def melodie(text, skala=DUR, takt=8, einheit=.5):
    """Takte mit | getrennt. Ton:Länge in Achteln, - ist Pause, * kurz, ^ betont, ~ Vorschlag von unten.
    Im Dreiertakt hat ein Takt 12 Einheiten zu je einem Drittel Schlag."""
    out, t = [], 0.0
    for nr, bar in enumerate(b for b in text.replace('\n', ' ').split('|') if b.strip()):
        pos, laenge = 0.0, 1.0
        for tok in bar.split():
            name, _, l = tok.partition(':')
            laenge = float(l) if l else 1.0
            if name != '-':
                m = {'kurz': '*' in name, 'stark': '^' in name, 'vor': '~' in name}
                out.append([(t + pos) * einheit, laenge * einheit, stufe(name.strip('*^~'), skala), m])
            pos += laenge
        assert abs(pos - takt) < 1e-6, f'Takt {nr + 1} hat {pos} statt {takt} Achtel: {bar}'
        t += takt
    return out


AKK = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), 'sus4': (0, 5, 7), 'sus2': (0, 2, 7),
       'dim': (0, 3, 6), '6': (0, 4, 7, 9), '9': (0, 4, 7, 10, 14), 'm9': (0, 3, 7, 10, 14), 'add9': (0, 4, 7, 14), '5': (0, 7), 'aug': (0, 4, 8)}
ROEM = {'I': 0, 'II': 2, 'III': 4, 'IV': 5, 'V': 7, 'VI': 9, 'VII': 11, 'bIII': 3, 'bVI': 8, 'bVII': 10, 'bII': 1, '#IV': 6}


def akkorde(text, takt=4):
    """'I V/VII vim IV' je Takt, mehrere im Takt mit Komma: 'I,V'. Heraus: Liste (Start, Länge, Grundton, Töne, Bass)"""
    out = []
    for nr, bar in enumerate(text.replace('|', ' ').split()):
        teile = bar.split(',')
        l = takt / len(teile)
        for i, a in enumerate(teile):
            haupt, _, bass = a.partition('/')
            stufe_ = max((r for r in ROEM if haupt.startswith(r)), key=len)
            art = haupt[len(stufe_):]
            root = ROEM[stufe_]
            out.append((nr * takt + i * l, l, root, tuple((root + x) for x in AKK[art]), ROEM[bass] if bass else root))
    return out


# ---------- Spuren ----------
class Spur:
    def __init__(self, name, prog, bank=0, vol=0.0, pan=0.0, raum=.15, fx=None, trommel=False, ausdruck=False, streu=.006, breit=0.0, ton=None):
        self.__dict__.update(locals())
        self.noten, self.regler = [], []

    def n(self, t, l, p, v=90):
        self.noten.append((float(t), float(l), int(p), int(max(1, min(127, v)))))


class Lied:
    def __init__(self, name, bpm, grundton, swing=0.0, takt=4, skala=DUR, seed=None, raster=.25):
        self.name, self.bpm, self.key, self.swing, self.takt, self.skala = name, bpm, grundton, swing, takt, skala
        self.raster, self.stz, self.loop = raster, int(round(takt / raster)), None
        self.spuren, self.pos, self.abschnitte = {}, 0.0, []
        self.r = random.Random(seed or zlib.crc32(name.encode()))

    def spur(self, name, *a, **k):
        self.spuren[name] = Spur(name, *a, **k)
        return self.spuren[name]

    def abschnitt(self, name, takte):
        """Beginnt einen neuen Abschnitt und liefert seinen Startschlag"""
        t = self.pos
        self.abschnitte.append((name, t, takte * self.takt))
        self.pos += takte * self.takt
        return t

    # ----- Stimmen -----
    def singe(self, spur, t0, mel, okt=0, v=92, versatz=0, legato=.94, vib=True, schluss=None):
        """Melodie mit Atem: betonte Zählzeiten lauter, lange Töne schwellen an, Vorschläge von unten"""
        s = self.spuren[spur]
        for i, (t, l, p, m) in enumerate(mel):
            pitch = self.key + p + versatz + 12 * okt
            zaehl = 6 if t % self.takt == 0 else 2 if t % 1 == 0 else -5
            vel = v + zaehl + (10 if m['stark'] else 0) + self.r.randint(-4, 4)
            lang = l * (.45 if m['kurz'] else legato)
            if m['vor']:
                s.n(t0 + t - .09, .1, pitch - (1 if self.r.random() < .5 else 2), vel - 14)
            s.n(t0 + t, lang, pitch, vel)
            if s.ausdruck:
                a = t0 + t
                spitze = min(1.0, .55 + l * .22)
                for k in range(7):
                    u = k / 6
                    g = (.72 + .28 * np.sin(np.pi * min(1, u * 1.15)) if l >= 1 else .92) * spitze + .1
                    s.regler.append((a + lang * u, 2, int(min(127, (v + zaehl) * 1.12 * min(1, g)))))
                if vib and l >= 1:
                    s.regler += [(a, 1, 0), (a + lang * .35, 1, 30), (a + lang * .6, 1, 62), (a + lang, 1, 0)]

    def zweite(self, mel, akk, richtung=-1):
        """Zweite Stimme: nächster Akkordton unter (oder über) der Melodie, mindestens eine kleine Terz entfernt"""
        out = []
        for t, l, p, m in mel:
            c = self.akkord_bei(akk, t)
            toene = {(x + 12 * o) for x in c[3] for o in range(-3, 4)}
            cand = [x for x in toene if 3 <= (x - p) * richtung <= 9]
            q = max(cand) if richtung < 0 and cand else min(cand) if cand else p + richtung * 12
            out.append([t, l, q, {**m, 'vor': False}])
        return out

    @staticmethod
    def akkord_bei(akk, t):
        for a in reversed(akk):
            if a[0] <= t + 1e-6:
                return a
        return akk[0]

    def lage(self, toene, unten, oben):
        """Akkordtöne in einen Tonraum legen"""
        return sorted(p for p in range(unten, oben + 1) if (p - self.key) % 12 in {x % 12 for x in toene})

    def flaeche(self, spur, t0, akk, unten, oben, v=70, luecke=.03, stimmen=4):
        """Liegende Akkorde mit weicher Stimmführung: Gemeinsame Töne bleiben liegen"""
        s, alt = self.spuren[spur], None
        for t, l, _, toene, _ in akk:
            lage = self.lage(toene, unten, oben)
            if alt is None or len(lage) <= stimmen:
                neu = lage[:stimmen]
            else:
                neu = sorted(min(lage, key=lambda x: (abs(x - a), x)) for a in alt)
                neu = sorted(set(neu))
                for x in lage:
                    if len(neu) >= stimmen:
                        break
                    if x not in neu:
                        neu.append(x)
            alt = sorted(neu)
            for p in alt:
                s.n(t0 + t, l - luecke, p, v + self.r.randint(-4, 4))
            if s.ausdruck:
                s.regler += [(t0 + t, 2, int(v * .8)), (t0 + t + l * .5, 2, int(v * 1.1)), (t0 + t + l * .95, 2, int(v * .85))]

    def schlag(self, spur, t0, akk, muster, unten, oben, v=84, laenge=.4, stimmen=4, streich=.012, stufen=None):
        """Akkorde nach Muster aus 16teln: x laut, o mittel, - leise, . Pause. Kleinbuchstabe u schlägt von oben nach unten"""
        s = self.spuren[spur]
        n = len(muster)
        for t, l, _, toene, _ in akk:
            lage = self.lage(toene, unten, oben)[:stimmen]
            q = 0
            while q * self.raster < l - 1e-6:
                c = muster[int(round(t / self.raster + q)) % n]
                if c != '.':
                    vv = {'x': v, 'o': v - 14, '-': v - 28, 'u': v - 10}[c]
                    for i, p in enumerate(reversed(lage) if c == 'u' else lage):
                        s.n(t0 + t + q * self.raster + i * streich, min(laenge, l - q * self.raster - .04), p, vv + self.r.randint(-5, 5))
                q += 1

    def bass(self, spur, t0, akk, muster, v=96, okt=-2, laenge=.42):
        """Muster aus 16teln: 1 Grundton, 5 Quinte, 8 Oktave, 3 Terz, a Leitton zum nächsten Akkord, . Pause"""
        s = self.spuren[spur]
        n = len(muster)
        for i, (t, l, root, toene, bass) in enumerate(akk):
            nxt = akk[(i + 1) % len(akk)][4]
            for q in range(int(round(l / self.raster))):
                c = muster[int(round(t / self.raster + q)) % n]
                if c == '.':
                    continue
                g = (bass + self.key) % 12 + 36 + 12 * (okt + 2)
                g = g - 12 if g > 45 + 12 * (okt + 2) else g
                if g < 28:
                    g += 12
                if q == 0 and c != '.':
                    p = g
                elif c == 'a':
                    z = (nxt + self.key) % 12 + 36 + 12 * (okt + 2)
                    z = min((z - 12, z, z + 12), key=lambda x: abs(x - g))
                    p = z + (1 if g > z else -1) if abs(z - g) != 1 else g
                else:
                    p = g + {'1': 0, '3': toene[1] - toene[0] if len(toene) > 2 else 0, '5': 7, '8': 12, '4': -5}[c]
                naechst = next((k for k in range(1, n) if muster[int(round(t / self.raster + q + k)) % n] != '.'), n)
                s.n(t0 + t + q * self.raster, min(laenge, naechst * self.raster * .95), p, v + (6 if abs(q * self.raster % 1) < .01 else -4) + self.r.randint(-3, 3))

    def zupfen(self, spur, t0, akk, folge, unten, oben, v=80, raster=.25, laenge=.3):
        """Zerlegte Akkorde: folge sind Nummern der Töne in der Lage"""
        s, k = self.spuren[spur], 0
        for t, l, _, toene, _ in akk:
            lage = self.lage(toene, unten, oben)
            for q in range(int(round(l / raster))):
                i = folge[k % len(folge)]
                k += 1
                if i is None:
                    continue
                s.n(t0 + t + q * raster, laenge, lage[i % len(lage)] + 12 * (i // len(lage)) * 0, v + (8 if q * raster % 1 == 0 else -4) + self.r.randint(-5, 5))

    TROM = {'K': 36, 'S': 38, 'X': 37, 'H': 42, 'P': 44, 'O': 46, 'C': 49, 'c': 57, 'R': 51, 'B': 53, 'T': 50, 'M': 47, 'L': 43, 'F': 41, 'A': 54, 'E': 39, 'W': 56, 'Q': 70, 'G': 82, 'Z': 55, 'J': 62, 'D': 63, 'N': 64}

    def trommel(self, spur, t0, takte, muster, v=100, wirbel=None):
        """muster: {'K': 'x...x...'} mit x laut, o mittel, - leise. wirbel ersetzt den letzten Takt"""
        s = self.spuren[spur]
        for b in range(takte):
            m = wirbel if wirbel and b == takte - 1 else muster
            for k, z in m.items():
                z = z[(b * self.stz) % len(z):][:self.stz] if len(z) > self.stz else z
                st = self.takt / len(z)
                for i, c in enumerate(z):
                    if c == '.':
                        continue
                    s.n(t0 + b * self.takt + i * st, .2, self.TROM[k], {'x': v, 'o': v - 18, '-': v - 48, 'X': v + 16}[c] + self.r.randint(-6, 6))

    # ----- Zeit -----
    def sek(self, t):
        g = np.floor(t)
        f = t - g
        if self.swing:                                   # 16tel oder Achtel hinken nach
            h = .5 + self.swing
            f = f / .5 * h if f < .5 else h + (f - .5) / .5 * (1 - h)
        return (g + f) * 60 / self.bpm

    def midi(self, s, weg, bis=None):
        m = mido.MidiFile(ticks_per_beat=960)
        tr = mido.MidiTrack()
        m.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=1000000))
        ch = 9 if s.trommel else 0
        ev = [(0, 0, mido.Message('control_change', channel=ch, control=0, value=s.bank if s.bank < 128 else 0)), (0, 1, mido.Message('program_change', channel=ch, program=s.prog)), (0, 2, mido.Message('control_change', channel=ch, control=7, value=110)), (0, 2, mido.Message('control_change', channel=ch, control=10, value=64)), (0, 2, mido.Message('control_change', channel=ch, control=2, value=100))]
        r = random.Random(zlib.crc32((self.name + s.name).encode()))
        for t, c, w in s.regler:
            ev.append((self.sek(t) + .2, 2, mido.Message('control_change', channel=ch, control=c, value=w)))
        for t, l, p, v in s.noten:
            a = max(0, self.sek(t) + .2 + r.gauss(0, s.streu))
            e = max(a + .03, self.sek(t + l) + .2)
            ev.append((a, 4, mido.Message('note_on', channel=ch, note=max(0, min(127, p)), velocity=v)))
            ev.append((e, 3, mido.Message('note_off', channel=ch, note=max(0, min(127, p)))))
        ev.sort(key=lambda x: (x[0], x[1]))
        z = 0
        for t, _, msg in ev:
            k = int(round(t * 960))
            tr.append(msg.copy(time=k - z))
            z = k
        m.save(weg)

    def spiele(self, s, laenge):
        if s.ton:                                        # berechnetes Instrument aus synth.py
            import synth
            return synth.spiele(s.ton, self, s, laenge)
        with tempfile.TemporaryDirectory() as d:
            self.midi(s, d + '/a.mid')
            subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.5', '-r', str(SR), '-O', 'float', '-T', 'raw', '-o', 'synth.dynamic-sample-loading=1', '-o', 'synth.polyphony=512', '-F', d + '/a.raw', SF, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            x = np.fromfile(d + '/a.raw', dtype=np.float32).reshape(-1, 2)[int(.2 * SR):]
        n = int(laenge * SR)
        return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n].astype(np.float64)


# ---------- Klang ----------
def eq(x, art, f, g=0.0, q=.8):
    """Klangregler: glocke, tief, hoch, hp, lp"""
    if art in ('hp', 'lp'):
        return signal.sosfilt(signal.butter(2, f, 'high' if art == 'hp' else 'low', fs=SR, output='sos'), x, axis=0)
    A, w = 10 ** (g / 40), 2 * np.pi * f / SR
    al, c = np.sin(w) / (2 * q), np.cos(w)
    if art == 'glocke':
        b, a = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    else:
        k, s = 2 * np.sqrt(A) * al, 1 if art == 'tief' else -1
        b = [A * ((A + 1) - s * (A - 1) * c + k), s * 2 * A * ((A - 1) - s * (A + 1) * c), A * ((A + 1) - s * (A - 1) * c - k)]
        a = [(A + 1) + s * (A - 1) * c + k, -s * 2 * ((A - 1) + s * (A + 1) * c), (A + 1) + s * (A - 1) * c - k]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)


def druck(x, schwelle=-18, rate=3.0, an=.008, ab=.12, mach=0.0, weich=6):
    """Kompressor"""
    st = 48
    n = len(x) // st + 1
    p = np.pad(np.max(np.abs(x), axis=1), (0, n * st - len(x))).reshape(n, st).max(1)
    db = 20 * np.log10(p + 1e-6)
    u = np.clip((db - schwelle + weich / 2) / weich, 0, 1)
    ziel = -(1 - 1 / rate) * np.where(db > schwelle + weich / 2, db - schwelle, u * u * weich / 2)
    ka, kb, g, out = np.exp(-st / SR / an), np.exp(-st / SR / ab), 0.0, np.empty(n)
    for i, z in enumerate(ziel):
        k = ka if z < g else kb
        g = z + (g - z) * k
        out[i] = g
    gain = 10 ** (np.interp(np.arange(len(x)), np.arange(n) * st, out) / 20 + mach / 20)
    return x * gain[:, None]


def ampere(gain=26, hoehe=4300, mitte=2.5, breit=True):
    """Röhrenverstärker mit Lautsprecherbox. Links und rechts klingen leicht verschieden, wie zwei Gitarristen"""
    def f(x):
        out = []
        for k, seite in enumerate((x[:, :1], x[:, 1:])):
            y = eq(eq(seite, 'hp', 120), 'glocke', 750 + 90 * k, 5, .6)
            y = y / (np.percentile(np.abs(y), 99.5) + 1e-6)
            y = np.tanh(y * 10 ** (gain / 20) + .12) - np.tanh(.12)
            y = eq(y, 'hp', 70)
            y = np.tanh(y * 1.6)
            y = eq(eq(eq(eq(y, 'lp', hoehe - 300 * k), 'lp', hoehe + 900), 'glocke', 2500 + 250 * k, mitte, 1.1), 'glocke', 380, -3, .9)
            out.append(eq(y, 'glocke', 115, 2.5, 1))
        return np.hstack(out) * .22
    return f


def saettigung(k=2.0):
    return lambda x: np.tanh(x * k / (np.max(np.abs(x)) + 1e-6)) * (np.max(np.abs(x)) + 1e-6) / np.tanh(k)


def kette(*fs):
    def f(x):
        for g in fs:
            x = g(x)
        return x
    return f


def raumklang(rt=1.5, vor=.02, hell=6500, seed=3):
    r = np.random.default_rng(seed)
    n = int(rt * 1.2 * SR)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for lo, hi, k in ((80, 400, .85), (400, 2000, 1.0), (2000, hell, .62)):
        s = signal.butter(2, (lo, hi), 'band', fs=SR, output='sos')
        ir += signal.sosfilt(s, r.standard_normal((n, 2)), axis=0) * np.exp(-6.9 * t / (rt * k))[:, None]
    ir[:int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR))[:, None]
    frueh = np.zeros_like(ir)
    for i in range(14):
        frueh[int((.006 + .058 * r.random()) * SR), i % 2] += (.9 - i * .05) * (1 if r.random() < .5 else -1)
    ir = ir / np.sqrt((ir ** 2).sum(0)) + frueh * .16
    return np.pad(ir, ((int(vor * SR), 0), (0, 0)))


def falten(x, ir):
    return np.stack([signal.fftconvolve(x[:, k], ir[:, k])[:len(x)] for k in (0, 1)], 1)


def begrenze(x, decke=-1.0):
    """Blickt voraus und hält die Spitzen unter der Decke"""
    d = 10 ** (decke / 20)
    x = np.tanh(x / d / 1.5) * d * 1.5 if np.max(np.abs(x)) > d * 1.6 else x
    st = 24
    n = len(x) // st + 1
    p = np.pad(np.max(np.abs(x), axis=1), (0, n * st - len(x))).reshape(n, st).max(1)
    g = np.minimum(1, d / (p + 1e-9))
    w = 8
    g = np.min(np.stack([np.roll(g, k) for k in range(-w, w + 1)]), 0)
    g = np.convolve(np.pad(g, w, mode='edge'), np.hanning(2 * w + 3)[1:-1] / np.hanning(2 * w + 3)[1:-1].sum(), 'valid')
    return x * np.interp(np.arange(len(x)), np.arange(n) * st + st / 2, g)[:, None]


def mische(lied, ziel=-15.0, rt=1.5, solo=None, nachlauf=3.0):
    """Alle Spuren spielen, mischen und auf gleiche Lautheit bringen"""
    import pyloudnorm
    laenge = lied.sek(lied.pos) + nachlauf
    spuren = [s for s in lied.spuren.values() if s.noten and (not solo or s.name in solo)]
    with ThreadPoolExecutor(4) as ex:
        roh = list(ex.map(lambda s: lied.spiele(s, laenge), spuren))
    mix, hall, info = np.zeros((int(laenge * SR), 2)), np.zeros((int(laenge * SR), 2)), {}
    for s, x in zip(spuren, roh):
        if s.fx:
            x = s.fx(x)
        aktiv = x[np.max(np.abs(x), axis=1) > 1e-3]
        rms = np.sqrt((aktiv ** 2).mean()) if len(aktiv) else 1
        x = x * (.1 / (rms + 1e-9)) * 10 ** (s.vol / 20)          # jede Spur erst auf gleiche Lautheit, dann nach Mischplan
        m = x.mean(1, keepdims=True)
        x = m + (x - m) * (1 + s.breit) if s.breit >= 0 else m + (x - m) * (1 + s.breit)
        w = (s.pan + 1) * np.pi / 4
        x = x * np.array([np.cos(w), np.sin(w)]) * np.sqrt(2)
        mix += x
        hall += x * s.raum
        info[s.name] = round(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), 1)
    nass = eq(eq(falten(hall, raumklang(rt)), 'hp', 220), 'hoch', 6000, -3)
    x = eq(mix + nass, 'hp', 32)
    x = x / (np.percentile(np.abs(x), 99.9) + 1e-9) * .7
    x = druck(x, -14, 1.8, .02, .18)
    x = eq(eq(x, 'hoch', 9000, 1.5), 'tief', 90, 1.0)
    meter = pyloudnorm.Meter(SR)
    for _ in range(2):
        x = begrenze(x * 10 ** ((ziel - meter.integrated_loudness(x)) / 20))
    return x, info


def nahtlos(lied, x, blende=.08):
    """Der Anfang der Schleife steht am Ende noch einmal. Kurz überblenden, dann ist die Naht unhörbar.
    Liefert Ton, Schleifenanfang und Schleifenende in Sekunden"""
    versatz = lied.takt                                  # ein Takt nach dem Schleifenanfang, da klingt nichts mehr aus dem Vorspiel nach
    a, e = lied.sek(lied.loop + versatz), lied.sek(lied.ende + versatz)
    ia, ie, n = int(round(a * SR)), int(round(e * SR)), int(blende * SR)
    w = np.linspace(0, 1, n)[:, None]
    x = x.copy()
    x[ie - n:ie] = x[ie - n:ie] * np.sqrt(1 - w) + x[ia - n:ia] * np.sqrt(w)
    x[ie:ie + SR // 4] = x[ia:ia + SR // 4]
    return x[:ie + SR // 4], ia / SR, ie / SR


def schreibe(x, weg, art='ogg', q='5'):
    c = {'ogg': ['-c:a', 'libvorbis', '-q:a', q], 'mp3': ['-c:a', 'libmp3lame', '-b:a', '224k'], 'wav': ['-c:a', 'pcm_s16le']}[art]
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f64le', '-ar', str(SR), '-ac', str(1 if x.ndim == 1 else 2), '-i', '-', *c, weg], input=x.tobytes(), check=True)
