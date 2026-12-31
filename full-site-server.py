from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
import os
os.chdir(Path(__file__).parent)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  u=urlsplit(self.path)
  if u.path.endswith('.html') and u.path!='/404.html' and Path(u.path[1:]).is_file():
   dest='/' if u.path=='/index.html' else u.path[:-5]
   self.send_response(308);self.send_header('Location',dest+('?' +u.query if u.query else ''));self.end_headers();return
  if u.path!='/' and '.' not in u.path and Path(u.path[1:]+'.html').is_file():
   self.path=u.path+'.html'
  return super().do_GET()
ThreadingHTTPServer(('127.0.0.1',8080),Handler).serve_forever()
