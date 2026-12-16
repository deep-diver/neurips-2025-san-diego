"""Render the locally written summaries with generic voices.
Run tools/audio.py for English or tools/audio.py --ko for Korean.
Keep the two sets of tracks, captions and articulation in separate directories.
"""
from pathlib import Path
import hashlib,json,subprocess,os,sys,time,re
import numpy as np
import soundfile as sf
from supertonic import TTS
import imageio_ffmpeg

root=Path(__file__).resolve().parents[1]
os.chdir(root)
voices=['F1','M1','F3','M2','F2']
english='--ko' not in sys.argv
lang='en' if english else 'ko'
suffix='.en' if english else ''
script=Path('content/guides'+suffix+'.txt')
path=Path('static/audio/en' if english else 'static/audio/talks');path.mkdir(exist_ok=True,parents=True)
cache=Path('tmp/speech'+suffix);cache.mkdir(exist_ok=True,parents=True)
def parse():
 rows={}
 for line in script.read_text().splitlines():
  if not line.strip() or line.startswith('#'):continue
  parts=line.split('|')
  if len(parts)!=5 or any(not x for x in parts):raise ValueError(line[:66])
  key,title,*lines=parts
  if key in rows:raise ValueError(key)
  rows[key]=(title,lines)
 return rows

from terms import spoken as english_reading

def spoken(line):
 return english_reading(line) if english else line

def build():
 tts=None
 rng=np.random.default_rng(2025)
 program=json.loads(Path('static/data/program.json').read_text())
 ids=[str(x['id']) for x in program['talks']]
 notes=parse()
 assert set(notes)<=set(ids)
 manifest={}
 for key in ids:
  if key not in notes:continue
  title,lines=notes[key]
  voice=voices[(ids.index(key)*7+2)%len(voices)]
  file=path/(key+'.mp3')
  stamp=cache/(key+'.json')
  h=hashlib.sha256((voice+'|'+title+'|'.join(lines)+('en-v1'+spoken('|'.join(lines)) if english else '')).encode()).hexdigest()
  if stamp.exists() and file.exists():
   saved=json.loads(stamp.read_text())
   if saved['hash']==h:
    manifest[key]=saved['meta'];continue
  if tts is None:tts=TTS(auto_download=True,intra_op_num_threads=5)
  style=tts.get_voice_style(voice_name=voice)
  clips=[];times=[];duration=0;sr=44100
  sentence_starts=[]
  for i,line in enumerate(lines):
   times.append(round(duration,3))
   sentences=re.split(r'(?<=[.!?])\s+',line) if english else [line]
   for si,sentence in enumerate(sentences):
    sentence_starts.append([round(duration,3),sentence])
    words=spoken(sentence)
    wav,model_seconds=tts.synthesize(words,voice_style=style,lang=lang,total_steps=12 if english else 10,speed=1.017 if english else 1.08,silence_duration=.235)
    sample_path=cache/'part.wav'
    tts.save_audio(wav.reshape(1,-1),str(sample_path))
    a,sr=sf.read(sample_path)
    assert .32<len(a)/sr<85 and np.isfinite(a).all(),(key,sentence)
    idx=np.flatnonzero(np.abs(a)>.008)
    a=a[max(0,idx[0]-int(sr*.14)):idx[-1]+int(sr*.22 if english else sr*.29)]
    a[:250]*=np.linspace(0,1,250)
    a[-250:]*=np.linspace(1,0,250)
    power=np.sqrt(np.mean(a**2))
    a*=min(.115/max(power,.00001),.96/np.max(abs(a)))
    silence=(.39 if i<2 else .72) if si==len(sentences)-1 else .168
    clips.extend([a,np.zeros(int(sr*silence))])
    duration=sum(map(len,clips))/sr
  master=np.concatenate(clips)
  sf.write(cache/'speech.wav',master,sr)
  tmp=cache/'output.mp3'
  subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-i',str(cache/'speech.wav'),'-af','highpass=f=68,acompressor=threshold=-17dB:ratio=2:attack=16:release=85:makeup=1.54,alimiter=limit=0.97','-ac','1','-b:a','80k','-metadata','title='+title,'-metadata',('artist=NeurIPS Walk • English paper guide (AI narration)' if english else 'artist=NeurIPS Walk • 한국어 연구 해설 (합성 음성)'),str(tmp)],check=True)
  tmp.replace(file)
  manifest[key]=dict(title=title,lines=lines,times=times,length=round(duration,3))
  if english:manifest[key]['sentences']=sentence_starts
  stamp.write_text(json.dumps(dict(hash=h,meta=manifest[key]),ensure_ascii=False))
  print(key,voice,round(duration,1),[round(len(c)/sr,1) for c in clips[::2]],flush=True)
 from phrasing import synchronize
 synchronize(manifest,lang)
 out=Path('static/data/guides'+suffix+'.json')
 out.write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')))
 print('Completed',len(manifest),'of',len(ids),'talk guides. Duration:',round(sum(m['length'] for m in manifest.values())/60,2),'min')
if __name__=='__main__':build()
