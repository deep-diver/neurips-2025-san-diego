"""Optional local QA for spoken English. No recording leaves this machine.
Use a separate Python environment with faster-whisper. Set FFMPEG or use PATH.
Recognition differences are review suggestions, never changes to the script.
"""
import json, subprocess, difflib, os, re, sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

root=Path(__file__).resolve().parents[1]
os.chdir(root)
model=None
cache=Path('tmp/check.en')
cache.mkdir(exist_ok=True,parents=True)
def tokens(text):
    return re.findall(r"[a-z0-9]+",text.lower().replace('’','').replace("'",""))
def check(stamp):
    global model
    data=json.loads(stamp.read_text())
    key=stamp.stem
    out=cache/(key+'.json')
    saved=json.loads(out.read_text()) if out.exists() else None
    if not saved or saved['hash']!=data['hash']:
        if model is None:
            model=WhisperModel('base.en',device='cpu',cpu_threads=3,compute_type='int8')
        audio=subprocess.check_output([os.environ.get('FFMPEG','ffmpeg'),'-loglevel','error','-i','static/audio/en/'+key+'.mp3','-ac','1','-ar','16000','-f','f32le','-'])
        track=np.frombuffer(audio,np.float32)
        result=model.transcribe(track,language='en',beam_size=3,word_timestamps=True,condition_on_previous_text=False)
        words=[[w.start,w.end,w.word] for s in result[0] for w in s.words]
        saved={'hash':data['hash'],'words':words}
        out.write_text(json.dumps(saved,ensure_ascii=False))
    a=tokens(' '.join(data['meta']['lines']))
    b=tokens(' '.join(w[2] for w in saved['words']))
    matcher=difflib.SequenceMatcher(None,a,b,autojunk=False)
    diffs=[' '.join(a[i:j])+' → '+' '.join(b[s:t]) for op,i,j,s,t in matcher.get_opcodes() if op!='equal']
    if diffs or '--all' in sys.argv:print(key,round(matcher.ratio(),3),' / '.join(diffs),flush=True)

if __name__=='__main__':
    for file in sorted(Path('tmp/speech.en').glob('*.json')):
        check(file)
