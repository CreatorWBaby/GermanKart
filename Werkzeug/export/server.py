# Kleiner Server nur auf diesem PC: zeigt das alte Spiel an und nimmt exportierte Modelle entgegen.
import sys, os, http.server
ALT, HIER, ZIEL = sys.argv[1], os.path.dirname(os.path.abspath(__file__)), sys.argv[2]
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2'}
    def translate_path(self, path):
        p = path.split('?')[0]
        self.directory = HIER if p.startswith('/_export') else ALT
        return super().translate_path(p.replace('/_export', '', 1) if p.startswith('/_export') else p)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_POST(self):
        name = os.path.basename(self.path)
        data = self.rfile.read(int(self.headers['Content-Length']))
        with open(os.path.join(ZIEL, name), 'wb') as f: f.write(data)
        self.send_response(200); self.end_headers(); self.wfile.write(str(len(data)).encode())
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[3]) if len(sys.argv) > 3 else 8791), H).serve_forever()
