from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json,re
root=Path(__file__).parent
routes=['index','about','spaces','events','projects','resources','journal','community','contact']
class Page(HTMLParser):
 def __init__(self,p):
  super().__init__();self.ids=set();self.links=[];self.h=0;self.forms=0;self.meta={};self.feed(p.read_text())
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if 'id' in a: assert a['id'] not in self.ids;self.ids.add(a['id'])
  if t=='h1':self.h+=1
  if t=='meta':self.meta[a.get('name','')]=a.get('content')
  if t=='form':self.forms+=1;assert a['action']=='https://github.com/TechBuddysCommunity/community/issues/new' and a['method']=='get'
  if t=='img':assert 'alt' in a
  if t=='textarea':assert a.get('maxlength')=='600' and 'required' in a
  for k in ('href','src','aria-controls'):
   if k in a:self.links.append(('#' if k=='aria-controls' else '')+a[k])
pages={r:Page(root/(r+'.html')) for r in routes}
for route,p in pages.items():
 assert p.h==1 and p.meta['robots']=='index,follow'
 for link in p.links:
  u=urlsplit(link)
  if u.scheme:continue
  dst=u.path.strip('/') or route
  if u.path in ('./','/'):dst='index'
  dst=dst.removesuffix('.html')
  if dst in pages:
   if u.fragment:assert u.fragment in pages[dst].ids,(route,link)
  else:assert (root/u.path).is_file(),(route,link)
assert sum(p.forms for p in pages.values())==6
assets=json.loads((root/'manifest.webmanifest').read_text())['icons']
for i in assets:assert (root/i['src']).is_file()
for name in re.findall(r"['\"]((?:mosaic-)?[\w.-]+\.(?:svg|webp|css|js|html|png|woff|webmanifest))['\"]",(root/'sw.js').read_text()):assert (root/name).is_file(),name
print('Nine public routes, six forms, links, anchors, manifest and offline assets passed')
