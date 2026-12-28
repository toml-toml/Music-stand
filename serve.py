# Runs the app on this computer for trying changes:  python serve.py  then open http://localhost:8000 in Chrome.
# It leaves out sw.js on purpose, so a refresh always shows the latest edit instead of the saved offline copy.
import http.server, os
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] == '/sw.js': return self.send_error(404)
        super().do_GET()
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
os.chdir(os.path.dirname(os.path.abspath(__file__))); print('Open http://localhost:8000 in Chrome. Ctrl+C stops it.', flush=True)
http.server.ThreadingHTTPServer(('127.0.0.1', 8000), H).serve_forever()
