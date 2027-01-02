# Lässt Edge meer.html rechnen und legt T_Meer, T_Ringe und T_Schaumnetz in Import ab. Aufruf: meer_rechnen.py <Edge> <Arbeitsordner>
import sys, os, subprocess, json, base64, zlib, struct
H = os.path.dirname(os.path.abspath(__file__)); I = os.path.normpath(os.path.join(H, '..', '..', 'Import'))
t = subprocess.run([sys.argv[1], '--headless', '--disable-gpu', '--user-data-dir=' + os.path.join(sys.argv[2], 'edge2'), '--timeout=300000', '--dump-dom', 'file:///' + os.path.join(H, 'meer.html').replace('\\', '/')], capture_output=True).stdout.decode('utf8', 'replace')
d = json.loads(t[t.index('<pre id="o">ANFANG') + 18:t.rindex('ENDE</pre>')])
def png(n, b, h, bit, roh):
    z = b * 4 * bit // 8
    if bit == 16: a = bytearray(roh); a[0::2], a[1::2] = a[1::2], a[0::2]; roh = bytes(a)
    k = lambda a, x: struct.pack('>I', len(x)) + a + x + struct.pack('>I', zlib.crc32(a + x))
    open(os.path.join(I, n + '.png'), 'wb').write(b'\x89PNG\r\n\x1a\n' + k(b'IHDR', struct.pack('>IIBBBBB', b, h, bit, 6, 0, 0, 0)) + k(b'IDAT', zlib.compress(b''.join(b'\0' + roh[y * z:y * z + z] for y in range(h)), 6)) + k(b'IEND', b''))
png('T_Meer', 2048, 2048, 8, base64.b64decode(d['meer'])); png('T_Ringe', 512, 256, 16, base64.b64decode(d['ring'])); png('T_Schaumnetz', 1024, 1024, 8, base64.b64decode(d['schaum']))
w = {k: d[k] for k in ('hm', 'sm', 'rh', 'rd')}; json.dump(w, open(os.path.join(H, 'meer.json'), 'w')); print(w)
