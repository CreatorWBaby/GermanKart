# Schreibt nur die Datendateien einzelner Strecken nach Content/Daten (dieselbe Umrechnung wie in effekte.py, ohne Unreal). Aufruf: python daten.py Zollverein ...
import json, os, shutil, sys
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); Q = os.path.join(W, 'Import'); Z = os.path.join(W, 'Content', 'Daten')
for n in sys.argv[1:]:
    d = json.load(open(os.path.join(Q, n + '.json'), encoding='utf8')); t = d['thema']; s = {k: v for k, v in d['strecke'].items() if v not in (None, [])}; s.update(nacht=bool(t.get('night')), schnee=bool(t.get('snow')), pegel=t.get('water', -1e6))
    json.dump(s, open(os.path.join(Z, n + '.json'), 'w', encoding='utf8'), separators=(',', ':')); shutil.copy(os.path.join(Q, n + '_Bewegt.json'), Z); print(n, round(s['len']), 'm')
