from pathlib import Path
from html.parser import HTMLParser
import re,subprocess,sys
from urllib.parse import urlparse
d=Path('dist')
class Check(HTMLParser):
 def handle_starttag(self, tag, attrs):
  a=dict(attrs)
  if 'id' in a:
   assert a['id'] not in ids,(f,a['id'])
   ids.add(a['id'])
  link=a.get('href') or a.get('src')
  if not link:return
  u=urlparse(link)
  if u.scheme:
   assert u.scheme=='https',link
   return
  path=d/u.path if u.path else f
  assert path.exists(),(f,link)
  if u.fragment:assert 'id="'+u.fragment+'"' in path.read_text(),(f,link)
for f in d.glob('*.html'):
 if f.name.startswith('check-'): continue
 ids=set()
 html=f.read_text()
 Check().feed(html)
 assert html.count('<h1 ')==1,f
 assert html.count('aria-current="page"')==1,f
 assert all('href="'+p+'.html"' in html for p in ['projects','home','tools','training','connect','experience','certifications']),f
for f in d.rglob('*'):
 if not f.is_file():continue
 assert f.suffix!='.pdf',f
 if f.suffix in ('.html','.js','.css','.yaml'):
  data=f.read_text()
  assert not re.search(r'(?i)résumé|resume\.pdf|mailto:|tel:|@gmail|(?<![0-9])[6-9][0-9]{4}[ -]?[0-9]{5}(?![0-9])',data),f
  if f.suffix=='.js':subprocess.run(['node','--check',str(f)],check=True)
  if f.suffix=='.css':
   for url in re.findall(r'url\(([^)]+)\)',data):assert (d/url).exists(),url
assert len(list(d.glob('labs/*.zip')))==20
docs=list(d.glob('tool-*.html'))
assert len(docs)==25
for guide in docs:
 html=guide.read_text()
 for heading in ('What it does','Why it matters','Practical example','What to look for','Related projects'):
  assert heading in html,(guide,heading)
 assert guide.name in (d/'tools.html').read_text()
assert (d/'projects.html').read_text().count('data-new="1"')==10
assert (d/'projects.html').read_text().count('<article class="work-card"')==24
assert sum('id="walkthrough"' in path.read_text() for path in d.glob('*.html'))==24
print('All page links, navigation, scripts, icons and privacy checks passed.')
