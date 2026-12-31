# Fällt auf der Fahrbahn ein Lot durch Import/<Strecke>_Welt.glb und nennt Flächen, die knapp über der Straße liegen (Gelände, das durch die Fahrbahn stößt),
# und Stellen ohne Fahrbahn. Aufruf: python lot.py Zollverein [von bis]   (Meter vor der Weitung)
import json, struct, sys, os, mmap, array, math
IMP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'Import'); n = sys.argv[1]
S = json.load(open(os.path.join(IMP, n + '.json'), encoding='utf8'))['strecke']; von, bis = (float(sys.argv[2]), float(sys.argv[3])) if len(sys.argv) > 3 else (0, S['len'])
punkte = [(i * S['step'], d) for i in range(S['n']) for d in (-.7, -.35, 0, .35, .7) if von <= i * S['step'] <= bis]; orte = []
for s, f in punkte:
    i = round(s / S['step']) % S['n']; d = f * S['hw'][i]; orte.append((S['x'][i] - S['tz'][i] * d, S['y'][i], S['z'][i] + S['tx'][i] * d, s, d))
netz = {}
for k, o in enumerate(orte): netz.setdefault((int(o[0] // 4), int(o[2] // 4)), []).append(k)
treffer = [[] for _ in orte]
f = open(os.path.join(IMP, n + '_Welt.glb'), 'rb'); b = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ); L = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + L]); base = 28 + L; A = g['accessors']; V = g['bufferViews']
lage = lambda i: (base + V[A[i]['bufferView']].get('byteOffset', 0) + A[i].get('byteOffset', 0), A[i]['count'], A[i]['componentType'])
ver = {}
for kn in g['nodes']:
    if 'mesh' in kn: ver[kn['mesh']] = kn.get('translation', [0, 0, 0])
for mi, m in enumerate(g['meshes']):
    tx, ty, tz = ver.get(mi, [0, 0, 0])
    for p in m['primitives']:
        o, c, _ = lage(p['attributes']['POSITION']); P = array.array('f'); P.frombytes(b[o:o + c * 12]); o, c, art = lage(p['indices']); I = array.array('I' if art == 5125 else 'H'); I.frombytes(b[o:o + c * I.itemsize]); name = g['materials'][p['material']]['name']
        for q in range(0, len(I), 3):
            a, e, h = I[q] * 3, I[q + 1] * 3, I[q + 2] * 3; x = (P[a] + tx, P[e] + tx, P[h] + tx); z = (P[a + 2] + tz, P[e + 2] + tz, P[h + 2] + tz); D = (z[1] - z[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (z[0] - z[2])
            if abs(D) < 1e-6: continue
            for cx in range(int(min(x) // 4), int(max(x) // 4) + 1):
                for cz in range(int(min(z) // 4), int(max(z) // 4) + 1):
                    for k in netz.get((cx, cz), ()):
                        X, Y, Z = orte[k][:3]; u = ((z[1] - z[2]) * (X - x[2]) + (x[2] - x[1]) * (Z - z[2])) / D; v = ((z[2] - z[0]) * (X - x[2]) + (x[0] - x[2]) * (Z - z[2])) / D
                        if u < 0 or v < 0 or u + v > 1: continue
                        y = u * P[a + 1] + v * P[e + 1] + (1 - u - v) * P[h + 1] + ty - Y
                        if -3 < y < 6: treffer[k].append((round(y, 2), name, 'oben' if D > 0 else 'unten'))
frei = 0; letzt = None
for k, o in enumerate(orte):
    t = sorted(treffer[k]); bahn = any(-.6 < y < .6 for y, *_ in t); drauf = [q for q in t if .12 < q[0] < 5 and q[1].startswith('welt')]
    if not bahn or drauf: frei += 1; (frei < 40) and print(f's {o[3]:.0f} d {o[4]:.1f}', '' if bahn else 'KEINE FAHRBAHN', t[:6])
print(n, 'Punkte', len(orte), 'auffällig', frei)
