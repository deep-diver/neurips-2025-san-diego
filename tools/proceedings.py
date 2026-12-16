"""Attach article links. Inputs are the official 2025 program (tmp/data.json)
and https://proceedings.neurips.cc/paper_files/paper/2025/vol38-main-conference
saved as tmp/figures/main.html. No article PDF is fetched.
"""
from collections import Counter
from pathlib import Path
import html,json,re,unicodedata
from urllib.parse import urlsplit

root=Path(__file__).resolve().parents[1]
source=root/'tmp'
catalog=root/'static/data/program.json'
program=json.loads(catalog.read_text())
events={x['id']:x for x in json.loads((source/'data.json').read_text())['results']}
# A small number of conference titles changed between the event and proceedings.
# These pairs were checked individually against the titles and author lists.
renamed=json.loads((root/'content/final-titles.json').read_text())
def norm(s):
 return ''.join(c for c in unicodedata.normalize('NFKD',s.casefold()) if c.isalnum())
entries=re.findall(r'<a title="paper title" href="/paper_files/paper/2025/hash/([a-f0-9]{32})-Abstract-(\w+)\.html">(.*?)</a>',(source/'figures/main.html').read_text(),re.S)
published={norm(html.unescape(n)):(h,track) for h,track,n in entries}
assert len(published)==len(entries)==5823
# These were listed as forthcoming in the program. Match to the published
# article (IMS, Annals of Statistics) or to the authors' public manuscript.
aos={122004:2583,122006:2570,122007:2566,122008:2556,122011:2533,122012:2527,122013:2526}
tracks={'Position':'Position_Paper_Track','Datasets & Benchmarks':'Datasets_and_Benchmarks_Track'}
def enrich(p):
 i=p['id']
 if p.get('track')=='Journal':
  urls=[e['uri'] for e in events[i]['eventmedia'] if e['type']=='URL' and e['visible'] and e['uri']]
  if urls:
   url=urls[0]
   assert urlsplit(url).scheme=='https' and urlsplit(url).netloc in ('jmlr.org','projecteuclid.org')
  elif i==122005:url='https://arxiv.org/abs/2309.02211'
  else:url='https://doi.org/10.1214/25-AOS'+str(aos[i])
  p['article']=url
  return
 if i==115472:
  # No exact match in Vol. 38. Retain the OpenReview submission instead.
  assert p['review']=='uih8cWS3JF' and norm(p['title']) not in published
  return
 alt=renamed.get(str(i))
 if alt:p['publishedAs']=alt
 key=norm(alt or p['title'])
 h,track=published[key]
 assert track==tracks.get(p.get('track'),'Conference')
 p['file']=h+'-Paper-'+track
posters={}
for p in program['posters']:
 enrich(p)
 posters[p['id']]=p
for t in program['talks']:
 if 'poster' in t:
  p=posters[t['poster']]
  assert p['title']==t['title']
  for key in ('file','article','publishedAs'):
   if key in p:t[key]=p[key]
 else:enrich(t)
for group in ('posters','talks'):
 data=program[group]
 urls=[p['file'] if 'file'in p else p['article'] if 'article'in p else p['review'] for p in data]
 assert len(urls)==len(set(urls))
 print(group,Counter(k for p in data for k in ('file','publishedAs','article') if k in p))
catalog.write_text(json.dumps(program,ensure_ascii=False,separators=(',',':')))
