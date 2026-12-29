# Nimmt die starren Kegelfiguren von den Tribünen aus Import/<Strecke>_Welt.glb und merkt sich ihre Plätze in Import/<Strecke>_Tribuene.json.
# karte.py setzt dort die beweglichen Zuschauer hin. Aufruf: python tribuene.py Hafen Spree ...
import json, struct, array, sys, os, mmap
IMP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'Import')
FORM = {'kopf': (97, .60, .60), 'haar': (120, .32, .64), 'rumpf': (126, 1.14, .64)}  # Ecken, Höhe, Breite
def lauf(o):
    ziel = os.path.join(IMP, o + '_Tribuene.json')
    if os.path.exists(ziel): print(o, 'schon erledigt'); return
    f = open(os.path.join(IMP, o + '_Welt.glb'), 'r+b'); b = mmap.mmap(f.fileno(), 0); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); base = 28 + n; A = g['accessors']; V = g['bufferViews']; plaetze = []; zahl = {k: 0 for k in FORM}
    def lage(i): a = A[i]; v = V[a['bufferView']]; return base + v.get('byteOffset', 0) + a.get('byteOffset', 0), a['count'], a['componentType']
    for m in g['meshes']:
        for p in m['primitives']:
            po, nv, _ = lage(p['attributes']['POSITION'])
            if nv < 20000: continue
            io, ni, art = lage(p['indices']); assert art == 5125; P = array.array('f'); P.frombytes(b[po:po + nv * 12]); I = array.array('I'); I.frombytes(b[io:io + ni * 4]); e = list(range(nv))
            for k in range(0, ni, 3):
                x = I[k]
                while e[x] != x: e[x] = e[e[x]]; x = e[x]
                for y in (I[k + 1], I[k + 2]):
                    while e[y] != y: e[y] = e[e[y]]; y = e[y]
                    if x < y: e[y] = x
                    elif y < x: e[x] = y; x = y
            z = [0] * nv
            for i in range(nv):
                r = i
                while e[r] != r: r = e[r]
                e[i] = r; z[r] += 1
            wahl = {r: [] for r in range(nv) if z[r] in (97, 120, 126)}
            for i in range(nv):
                if e[i] in wahl: wahl[e[i]].append(i)
            weg = set(); rumpf = []; kopf = []
            for r, l in wahl.items():
                xs = [P[3 * i] for i in l]; ys = [P[3 * i + 1] for i in l]; zs = [P[3 * i + 2] for i in l]; h = max(ys) - min(ys); w = max(max(xs) - min(xs), max(zs) - min(zs))
                for name, (c, hh, ww) in FORM.items():
                    if c == len(l) and abs(h - hh) < .03 and abs(w - ww) < .04: (rumpf if name == 'rumpf' else kopf).append((r, name, (max(xs) + min(xs)) / 2, min(ys), (max(zs) + min(zs)) / 2))
            for r, _, x, y, q in rumpf:
                teile = [k for k in kopf if abs(k[2] - x) < .12 and abs(k[4] - q) < .12 and .6 < k[3] - y < 1.9]
                if any(k[1] == 'kopf' for k in teile): plaetze.append([round(x, 3), round(y, 3), round(q, 3)]); weg.add(r); zahl['rumpf'] += 1; [(weg.add(k[0]), zahl.__setitem__(k[1], zahl[k[1]] + 1)) for k in teile]
            if weg:
                for k in range(0, ni, 3):
                    if e[I[k]] in weg: I[k + 1] = I[k + 2] = I[k]
                b[io:io + ni * 4] = I.tobytes()
    b.flush(); b.close(); json.dump(plaetze, open(ziel, 'w')); print(o, len(plaetze), zahl)
for o in sys.argv[1:]: lauf(o)
