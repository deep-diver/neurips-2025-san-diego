"""Build a small searchable index, and separate text files loaded only on demand.
Run from project root after downloading the official public program to tmp/data.json.
"""
import html,json,re,collections
from pathlib import Path
BASE=Path(__file__).resolve().parents[1]
TMP=BASE/'tmp'
DEST=BASE/'static'/'data'
DEST.mkdir(exist_ok=True,parents=True)
def write(name,x):
 (DEST/name).write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')))
def clean(v):return ' '.join(html.unescape(v or '').split())
def slides(x):
 return next((e['uri'] for e in x['eventmedia'] if e['type']=='PDF' and e['visible'] and e['uri'].startswith('/media/neurips-2025/Slides/')),None)
def research(x):
 return dict(id=x['id'],title=clean(x['name']),authors=' · '.join(clean(a['fullname']) for a in x['authors']))
def images(x):
 visible=any(e['type']=='Poster' and e['visible'] and e['file'].endswith(f"/{x['id']}.png") for e in x['eventmedia'])
 thumb=any(e.get('detailed_kind')=='thumb' and e['file'].endswith(f"/{x['id']}-thumb.png") for e in x['eventmedia'])
 return 2 if visible and thumb else int(visible)
rows=json.loads((TMP/'data.json').read_text())['results']
posters=sorted([x for x in rows if x['session'].startswith('San Diego Poster Session') and x['room_name']=='Exhibit Hall C,D,E' and x['visible']],key=lambda x:(x['session'],int(x['poster_position'][1:])))
orals=sorted([x for x in rows if x['event_type']=='San Diego Oral' and x['visible']],key=lambda x:(x['session'],x['starttime']))
awards=dict((int(b),clean(a)) for a,b in re.findall(r'<div>(Best Paper[^<]*)</div>.*?<a href="/virtual/2025/poster/(\d+)"',(TMP/'awards.html').read_text(),re.S))
assert len(awards)==7,awards
assert len(posters)==5630 and len(orals)==87
index=[]
talks=[]
sessions={}
abstracts=collections.defaultdict(dict)
matches={p['name']:p for p in posters}
for x in orals:
 # uid collides between tracks. The San Diego program uses unique titles.
 p=matches.get(x['name'])
 if p and p['id'] not in x['related_events_ids']:assert p['id']==121923
 if not p:assert x['id']==117680
 data=research(x)
 slot,track=x['session'].split(' ',2)[1:]
 data.update(session=int(slot[0]),room=slot[1],track=track,start=x['starttime'][11:16],end=x['endtime'][11:16],day=int(x['starttime'][8:10]),abstract=clean(x['abstract']))
 if p:
  data['poster']=p['id']
  p['talk']=x['id']
 if slides(x): data['slides']=slides(x)
 if p and p['id'] in awards:data['award']=awards[p['id']]
 file=TMP/'orals'/f"{x['id']}.html"
 if file.is_file():
  body=file.read_text()
  if v:=re.search("presentationId: ['\"](\\d+)",body):data['video']=int(v[1])
 talks.append(data)
for x in posters:
 data=research(x)
 data.update(session=int(x['session'][-1]),number=int(x['poster_position'][1:]),image=images(x),topic=clean(x['topic']).replace('->',' / '),kind='oral' if x.get('talk') else 'spotlight' if 'spotlight' in str(x['decision']).lower() else 'poster')
 if 'talk' in x:data['talk']=x['talk']
 if x['id'] in awards:data['award']=awards[x['id']]
 if slides(x):data['slides']=slides(x)
 if x['paper_url'] and x['paper_url'].startswith('https://openreview.net/forum?id='):
  data['review']=x['paper_url'].split('=')[-1]
 if x['sourceurl'].endswith('Datasets_and_Benchmarks_Track'):data['track']='Datasets & Benchmarks'
 elif x['sourceurl'].endswith('Position_Paper_Track'):data['track']='Position'
 elif not x['sourceurl'].endswith('Conference'):data['track']='Journal'
 if (DEST.parent/'posters'/f"{data['id']}.webp").exists():data['cached']=True
 sessions[data['session']]=dict(day=int(x['starttime'][8:10]),start=x['starttime'][11:16],end=x['endtime'][11:16])
 abstracts[x['id']//250][x['id']]=clean(x['abstract'])
 index.append(data)
assert len(set((x['session'],x['number']) for x in index))==len(index)
assert len(set(x['title'] for x in index))==len(index)
assert sum('poster' in t for t in talks)==86
write('program.json',dict(sessions=sessions,posters=index,talks=talks))
for k,texts in abstracts.items():write(f'text-{k}.json',texts)
print(len(index),'poster entries',sum(x['image']>0 for x in index),'images',sum('cached' in x for x in index),'local')
print(len(talks),'talks',sum('video' in x for x in talks),'verified video embeds')
print('Awards',awards)
