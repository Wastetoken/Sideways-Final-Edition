"""Start the complete Sideways game + Map Maker on the original local origin."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer
from urllib.parse import urlsplit
import json, sys, webbrowser, os

ROOT = Path(__file__).resolve().parent
MAKER = ROOT / 'mapmaker'
sys.path.insert(0, str(MAKER))
# Prevent littering the project with bytecode cache directories.
sys.dont_write_bytecode = True

class Files(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.wasm': 'application/wasm',
                      '.glb': 'model/gltf-binary', '.gz': 'application/gzip'}
    def translate_path(self, path):
        # Game stays /game/, Map Maker retains its existing root-relative URLs.
        # Re-use stdlib normalisation and traversal protection.
        local = Path(super().translate_path(path))
        relative = local.relative_to(ROOT)
        if relative.parts and relative.parts[0] == 'game':
            return str(local)
        return str(MAKER / relative)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/game':
            self.send_response(302)
            self.send_header('Location', '/game/')
            self.end_headers()
            return
        # Avoid caching source across future updates.
        for header in ('If-Modified-Since', 'If-None-Match'):
            if header in self.headers: del self.headers[header]
        super().do_GET()
    def valid_origin(self):
        return self.headers.get('Origin') == 'http://127.0.0.1:' + str(self.server.server_port)
    def do_POST(self):
        path = urlsplit(self.path).path
        if (path not in ('/lidar','/outlines','/streetdata') or
            not self.valid_origin() or
            self.headers.get('Content-Type','').split(';')[0] != 'application/json'):
            return self.send_error(403)
        try: size = int(self.headers.get('Content-Length', '0'))
        except ValueError: return self.send_error(400)
        if not 0 < size <= 3000000: return self.send_error(413)
        try:
            payload = json.loads(self.rfile.read(size))
            if path == '/streetdata':
                import streets
                result = streets.fetch(payload)
            elif path == '/outlines':
                import outlines
                result = outlines.fetch(payload)
            else:
                import cloud
                result = cloud.process(payload)
            body = json.dumps(result, allow_nan=False).encode()
        except Exception as exc:
            print('Map data service unavailable:',exc,flush=True)
            return self.send_error(503)
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

def main():
    required = ('game/index.html','game/src/main.js','game/src/warehouseMenu.js',
                'game/src/models/warehouse-garage-sideways.glb','mapmaker/index.html',
                'mapmaker/studio.js','mapmaker/vendor/engine.js')
    missing = [name for name in required if not (ROOT/name).is_file()]
    if missing:
        print('Incomplete folder: '+', '.join(missing))
        return 1
    # The original data services use paths relative to their source directory.
    os.chdir(MAKER)
    try:
        server=ThreadingHTTPServer(('127.0.0.1',8190),partial(Files,directory=str(ROOT)))
    except OSError:
        print('Port 8190 is in use. Close the old Sideways server first.')
        if sys.stdin.isatty(): input('Press Enter to exit.')
        return 1
    url='http://127.0.0.1:8190/game/'
    print('SIDEWAYS — '+url+'\nLeave this window open. Ctrl+C stops the server.',flush=True)
    if '--no-browser' not in sys.argv: Timer(.25,webbrowser.open,args=(url,)).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
    return 0

if __name__=='__main__': raise SystemExit(main())
