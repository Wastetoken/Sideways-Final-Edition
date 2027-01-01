from pathlib import Path
import runpy, os
from functools import partial
from http.server import ThreadingHTTPServer

root = Path(__file__).resolve().parent
Files = runpy.run_path(str(root / 'Start Sideways.py'))['Files']

class Preview(Files):
    def valid_origin(self):
        host = self.headers.get('Host', '')
        origin = self.headers.get('Origin', '')
        return super().valid_origin() or (host.endswith('.preview.chatgpt.site') and
                                          origin == 'https://' + host) or (
            bool(os.getenv('SIDEWAYS_PREVIEW_ORIGIN')) and origin == os.getenv('SIDEWAYS_PREVIEW_ORIGIN'))
    def do_GET(self):
        if self.path == '/':
            self.path = '/game'
        super().do_GET()

os.chdir(root / "mapmaker")
ThreadingHTTPServer(('0.0.0.0', 3000), partial(Preview, directory=str(root))).serve_forever()
