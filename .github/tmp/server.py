import json
from http.server import *
W={('de','Feierabend'):'end of the workday',('en','train station'):'Bahnhof',('de','Zug'):'train'}
class H(BaseHTTPRequestHandler):
    def r(s,c,o):
        b=json.dumps(o).encode(); s.send_response(c); s.send_header('Content-Type','application/json'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b)
    def ok(s): return s.headers.get('Authorization')=='Bearer test'
    def do_GET(s): s.r(200,{'ok':True}) if s.ok() else s.r(401,{'error':'invalid_code'})
    def do_POST(s):
        q=json.loads(s.rfile.read(int(s.headers['Content-Length']))); print('SERVER',q,flush=True)
        s.r(200,{'translation':W.get((q['source'],q['text']),'?? '+q['text'])}) if s.ok() else s.r(401,{'error':'invalid_code'})
    def log_message(s,*a): pass
HTTPServer(('0.0.0.0',8787),H).serve_forever()
