# Gleicht Fahrhöhe und Wasserfläche an: Wo das Kart schwimmt, sinkt die Straße sanft auf den Wasserspiegel, die Wellenfläche hat genau diese Höhe,
# läuft unter die Straßenkanten und fällt am Rand unter das ruhige Wasser. Ändert Import/<Strecke>_Welt.glb, Import/<Strecke>.json und Content/Daten/<Strecke>.json, je Strecke nur einmal.
import json, struct, array, sys, os, mmap
HIER = os.path.dirname(os.path.abspath(__file__)); IMP = os.path.join(HIER, '..', '..', 'Import'); DAT = os.path.join(HIER, '..', '..', 'Content', 'Daten')
def weich(x): x = min(1., max(0., x)); return x * x * (3 - 2 * x)
def lauf(o):
    ij = os.path.join(IMP, o + '.json'); D = json.load(open(ij, encoding='utf8')); s = D['strecke']
    if s.get('ufer'): print(o, 'schon erledigt'); return
    y, st, n = s['y'], s['step'], s['n']; alt = list(y); pegel = D['thema']['water']
    def hoch(q): f = (q / st) % n; i = int(f); return alt[i] + (alt[(i + 1) % n] - alt[i]) * (f - i)
    W = [w for w in s['waters'] if not w.get('under')]; assert len(W) == 1; w = W[0]; a, l = w['s'], w['len']
    f = open(os.path.join(IMP, o + '_Welt.glb'), 'r+b'); b = mmap.mmap(f.fileno(), 0); k = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + k]); base = 28 + k; zahl = [0, 0]
    def lage(i): c = g['accessors'][i]; v = g['bufferViews'][c['bufferView']]; return base + v.get('byteOffset', 0) + c.get('byteOffset', 0), c['count']
    art = {m['name']: m for m in D['materialien']}
    # Die Straße führt als Rampe ins Wasser: geschwommen wird erst dort, wo sie wirklich aufhört
    i0, i1 = int(a / st), int((a + l) / st) + 1; da = set(); js = range(i0 - 6, i1 + 7)
    for m in g['meshes']:
        for p in m['primitives']:
            if art.get(g['materials'][p['material']]['name'], {}).get('art') != 'strasse': continue
            q, c = lage(p['attributes']['POSITION']); P = array.array('f'); P.frombytes(b[q:q + c * 12])
            for z in range(0, len(P), 3):
                if min((P[z] - s['x'][j % n]) ** 2 + (P[z + 2] - s['z'][j % n]) ** 2 for j in (i0, (i0 + i1) // 2, i1)) > (l / 2) ** 2 + 900: continue
                j = min(js, key=lambda j: (P[z] - s['x'][j % n]) ** 2 + (P[z + 2] - s['z'][j % n]) ** 2)
                if (P[z] - s['x'][j % n]) ** 2 + (P[z + 2] - s['z'][j % n]) ** 2 < 320: da.add(j)
    mitte = (i0 + i1) // 2; tief = any(u.get('under') for u in s['waters']); j0 = max(j for j in da if j < mitte); j1 = min(j for j in da if j > mitte)
    if tief:
        while alt[j0] < pegel + .1: j0 += 1
    a0, a, l = a, j0 * st, (j1 - j0) * st; w['s'], w['len'] = a, l
    # ruhiges Wasser unter die Straße davor und dahinter legen, außer sie kommt aus einer Fahrt unter Wasser
    if not any(u.get('under') for u in s['waters']): pegel = min(pegel, min(hoch(a + q) for q in [-k for k in range(41)] + [l + k for k in range(41)]) - .15)
    ziel = pegel + .1; e0, e1 = hoch(a), hoch(a + l); weg0 = 12
    def H(u): return ziel + (e0 - ziel) * (1 - weich(u / weg0)) + (e1 - ziel) * (1 - weich((l - u) / 12))
    for i in range(n):
        u = i * st - a
        if 0 < u < l: y[i] = round(H(u), 4)
    breit = max(s['hw']) + s['shoulder']
    for m in g['meshes']:
        for p in m['primitives']:
            mt = art.get(g['materials'][p['material']]['name'], {})
            if mt.get('art') != 'wasser': continue
            q, c = lage(p['attributes']['POSITION']); P = array.array('f'); P.frombytes(b[q:q + c * 12])
            if mt['welle']:
                r, _ = lage(p['attributes']['TEXCOORD_0']); T = array.array('f'); T.frombytes(b[r:r + c * 8])
                for i in range(c):
                    d = abs(T[2 * i]); u = T[2 * i + 1] = T[2 * i + 1] + a0 - a; h = H(u) if 0 <= u <= l else min(H(0), hoch(a + u)) if tief and u < 0 else H(0 if u < 0 else l) - .03 - .25 * max(0, max(-u, u - l) - 1.2); rand = weich((d - breit - .5) / 7); P[3 * i + 1] = h - .01 + (pegel - .35 - h) * rand
                    zahl[1] += 1
            else:
                for i in range(c): P[3 * i + 1] = pegel
                zahl[0] += c
            b[q:q + c * 12] = P.tobytes()
            if mt['welle']: b[r:r + c * 8] = T.tobytes()
    b.flush(); b.close(); f.close(); D['thema']['water'] = pegel; s['ufer'] = 1
    if any(u.get('under') for u in s['waters']):
        for u in s['waters']:
            if u.get('under') and 0 < a - u['s'] - u['len'] < 60: u['len'] = a - u['s'] # bis zum Auftauchen bleibt es unter Wasser
    json.dump(D, open(ij, 'w', encoding='utf8'), ensure_ascii=False)
    dp = os.path.join(DAT, o + '.json'); E = json.load(open(dp, encoding='utf8')); E['y'] = y; E['waters'] = s['waters']; E['pegel'] = pegel; json.dump(E, open(dp, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    sprung = max(abs(y[(i + 1) % n] - y[i]) for i in range(n) if -3 < i * st - a < l + 3); print(o, 'Pegel', round(pegel, 2), 'Ecken', zahl, 'steilster Schritt', round(sprung, 3), 'Ränder', round(e0, 2), round(e1, 2))
for o in sys.argv[1:]: lauf(o)
