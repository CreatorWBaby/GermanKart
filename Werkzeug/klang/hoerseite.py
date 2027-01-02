# Baut aus Hörproben eine Seite zum Anhören und Vergleichen. Aufruf: python hoerseite.py <Ordner mit Proben> <Zielordner>
import sys, glob, wave, array, shutil, json, os
NEU = [('23', 'Regenbogenblitz', 'Harmonien von 1, Tempo und Bass von 16a. Meine Empfehlung.', 154), ('24', 'Neonregen', 'Startet ernster und wird heller, mit rollendem Bass.', 137), ('25', 'Laserblitz', 'Moll mit frechen, abgehackten Tönen, am nächsten an 16.', 154), ('26', 'Zuckerblitz', 'Fröhlich und hüpfend, mit viel Glitzer, nah an 1.', 137), ('27', 'Sternenjagd', 'Läufe fallen von oben herab, dazu eine knallige Trommel.', 154), ('28', 'Regenbogenbrücke', 'Doppelt so schnelle Läufe, die Melodie klettert bis zum Ende.', 137)]
ALT = [('1', 'Regenbogen-Rausch', 'Dein erster Favorit.', 137), ('16', 'Blitzlicht', 'Die schnelle Fassung.', 171), ('16a', 'Blitzlicht, etwas langsamer', 'Treibt noch, hetzt aber nicht mehr.', 154), ('16b', 'Blitzlicht, deutlich langsamer', 'So schnell wie Nummer 1.', 137)]
def probe(nr, name, text, takt):
    q = glob.glob(f'{sys.argv[1]}/Helm-{nr}-*.wav')[0]; shutil.copyfile(q, f'{sys.argv[2]}/klang/{nr}.wav'); a = array.array('h'); a.frombytes(wave.open(q).readframes(10 ** 9)); n = len(a) // 64
    b = [(sum(x * x for x in a[i * n:(i + 1) * n:7]) / (n / 7)) ** .5 for i in range(64)]; m = max(b); return dict(nr=nr, name=name, text=text, takt=takt, form=[round(100 * v / m) for v in b])
s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hoerseite.html'), encoding='utf8').read()
s = s.replace('/*DATEN*/[]', json.dumps([[probe(*p) for p in NEU], [probe(*p) for p in ALT]], ensure_ascii=False)); open(f'{sys.argv[2]}/index.html', 'w', encoding='utf8').write(s); print(len(s))
