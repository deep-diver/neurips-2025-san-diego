"""Check the public NeurIPS session pages and cache a small set of sample posters.
No app accounts, credentials, recording downloads or private requests.
"""
from pathlib import Path
import json, time, re, requests
from collections import Counter

BASE=Path(__file__).resolve().parents[1]
temp=BASE/'tmp'
rows=json.loads((temp/'data.json').read_text())['results']
poster=[x for x in rows if x['session'].startswith('San Diego Poster Session') and any(e['type']=='Poster' and e['visible'] for e in x['eventmedia'])]
oral=sorted([x for x in rows if x['event_type']=='San Diego Oral'],key=lambda x:(x['starttime'] or 'z',x['session']))
chosen={119372,116346,119944,118169,121672,116344,116802}
oral_names={x['name'] for x in oral}
front=sorted([x for x in poster if int(x['poster_position'][1:])//100 in (35,36,37,38) and x['session'].endswith('1')],key=lambda x:abs(int(x['poster_position'][1:])%100-10))
samples=sorted([x for x in poster if x['id'] in chosen],key=lambda x:x['id'])+front[:14]
for s in range(1,7):
 samples += [x for x in poster if x['session'].endswith(str(s)) and x['name'] in oral_names and x['id'] not in chosen][:4]
samples += [x for x in poster if x['name'] in oral_names]
samples += front[14:22]
targets=[]
for i in range(max(len(samples),len(oral))):
 if i<len(oral):
  a=oral[i];targets.append(('orals',a['id'],'/virtual/2025/loc/san-diego/oral/'+str(a['id']),'html'))
 if i<len(samples):
  a=samples[i];targets.append(('posters',a['id'],next(e['file'] for e in a['eventmedia'] if e['type']=='Poster' and e['visible']),'png'))
client=requests.Session()
client.headers['User-Agent']='NeurIPS-SD-Local-Viewer/1.0 (personal offline preview)'
limit=0
for group,id,url,ext in dict.fromkeys(targets):
 file=temp/group/f'{id}.{ext}'
 if file.is_file(): continue
 file.parent.mkdir(exist_ok=True,parents=True)
 if time.time()<limit: time.sleep(limit-time.time())
 try:
  r=client.get('https://neurips.cc'+url,timeout=45)
  if r.status_code in (403,429): print('Backoff',r.status_code,id,flush=True);break
  r.raise_for_status()
  if ext=='png': assert r.content[:4]==b'\x89PNG' or r.content[:3]==b'\xff\xd8\xff'
  else: assert 'NeurIPS' in r.text
  file.write_bytes(r.content)
  print(group,id,len(r.content),re.findall(rb"presentationId: ['\"](\d+)",r.content) if ext=='html' else '',flush=True)
 except Exception as exc: print('Error',id,str(exc)[:150],flush=True)
 limit=time.time()+10.2
