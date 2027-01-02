# Macht aus den Ergebnissen von spritzer.exe Bilder für Import und legt die Tropfen zu den Daten. Aufruf: spritzer_holen.py <Ordner der Ergebnisse>
import sys, os, zlib, struct, shutil
W = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
def png(n, b, h, roh):
    k = lambda a, x: struct.pack('>I', len(x)) + a + x + struct.pack('>I', zlib.crc32(a + x))
    open(os.path.join(W, 'Import', n + '.png'), 'wb').write(b'\x89PNG\r\n\x1a\n' + k(b'IHDR', struct.pack('>IIBBBBB', b, h, 8, 6, 0, 0, 0)) + k(b'IDAT', zlib.compress(b''.join(b'\0' + roh[y * b * 4:(y + 1) * b * 4] for y in range(h)), 6)) + k(b'IEND', b''))
png('T_Wurf', 2048, 2048, open(os.path.join(sys.argv[1], 'Wurf.raw'), 'rb').read()); png('T_Gischt', 4096, 4096, open(os.path.join(sys.argv[1], 'Gischt.raw'), 'rb').read())
shutil.copy(os.path.join(sys.argv[1], 'Spritzer.bin'), os.path.join(W, 'Content', 'Daten', 'Spritzer.bin')); print('ok')
