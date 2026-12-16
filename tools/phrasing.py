"""Measure articulation and caption boundaries on the *final* MP3s.

One pair of bytes every 25 ms, indexed by presentation. The visitor can
seek, pause or change playback speed without restarting an animation loop.
Motion is acoustically estimated, not a transcription of a real speaker.
"""
import os, re, json, struct
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import resample_poly
import soundfile as sf

HZ=40
SR=16000
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0.,1.)
    return t*t*(3-2*t)

def motion(track,rate):
    audio=resample_poly(track,SR,rate)
    stride=SR//HZ
    def window(n):
        return np.lib.stride_tricks.sliding_window_view(np.pad(audio,n//2),n)[::stride]
    chunk=window(800)
    t=np.arange(len(chunk))/HZ
    f=np.fft.rfftfreq(1024,1/SR)
    bins=np.abs(np.fft.rfft(chunk*np.hanning(chunk.shape[1]),n=1024))**2
    def band(a,b):
        return bins[:,(f>=a)&(f<b)].sum(axis=1)
    rms=np.sqrt(np.mean(chunk**2,axis=1))
    db=20*np.log10(np.maximum(1e-6,rms))
    voice=band(111,1360)
    vowel=band(425,1090)
    low=band(175,470)
    high=band(1430,3130)
    noise=band(4020,7400)
    ref=np.percentile(db,92)
    gate=smooth(ref-29,ref-7,db)
    strength=smooth(ref-17,ref+3,db)
    voiced=voice/(voice+.335*noise+.00001)
    opening=vowel/(.0005+vowel+.67*low)
    aperture=gate*(.073+.758*strength+.133*opening)*(.449+.55*voiced)
    rounded=gate*smooth(.34,.94,low/(.0001+low+.7*vowel+3.39*high))
    def shape(values,sigma,lead):
        q=gaussian_filter1d(values,sigma)
        q=q/max(np.percentile(q,99.5),.511)
        return np.clip(np.interp(t+lead,t,q),0,1)
    curves=np.stack((shape(aperture,1.05,.035),shape(rounded,1.5,.056)),axis=1)
    curves[:1]=curves[-3:]=0
    return t,db,np.round(255*curves).astype('u1')

def clauses(line,limit=39):
    # Prefer syntactic breaks and avoid very short orphan words. Keep
    # decimal numbers and technical terms as written in the script.
    sentences=re.split(r'(?<=[.!?])\s+',line)
    parts=[]
    for sentence in sentences:
        while len(sentence)>limit:
            words=sentence.split(' ')
            def cost(s):
                preferred=s.endswith(',') and min(len(s),len(sentence)-len(s))>=13
                if limit>40:return abs(len(s)-min(len(sentence)/2,43))-(14 if preferred else 0)
                pause=s.endswith(('면','고','며','서','으로','지만','는데','에서','대해'))
                return abs(len(s)-min(len(sentence)/2,29))-(14 if preferred else 0)-(3 if pause else 0)
            options=[' '.join(words[:j]) for j in range(1,len(words)) if len(' '.join(words[:j]))<=limit]
            if not options:break
            before=min(options,key=cost)
            parts.append(before)
            sentence=sentence[len(before):].strip()
        parts.append(sentence)
    assert ' '.join(parts)==line
    return parts

def mark(g,t,db):
    # Fit the expected reading duration to local pauses in each chapter.
    # A broad dip is a better boundary than a single quiet audio sample.
    cues=[]
    gap=gaussian_filter1d(np.clip(db,-61,-10),1.95)
    script=' '.join(g['lines'])
    offset=0
    en='sentences' in g
    starts,lines=zip(*g.pop('sentences')) if en else (g['times'],g['lines'])
    for j,s in enumerate(lines):
        parts=clauses(s,60 if en else 39)
        start=starts[j]
        stop=starts[j+1] if j+1<len(starts) else g['length']
        silence=.72 if stop==g['length'] else (.39 if stop in g['times'] else .168)
        end=stop-silence
        weights=np.array([sum(.356 if c==' ' else 1. for c in p)+2*p.endswith(('.','?','!')) for p in parts])
        position=(np.cumsum(weights)-weights)/sum(weights)
        previous=start-1
        for i,p in enumerate(parts):
            if i==0:begin=start
            else:
                guess=start+(end-start)*position[i]
                spread=min(1.55,(end-start)*.134,(position[i]-position[i-1])*(end-start)*.526)
                if i+1<len(parts):spread=min(spread,(position[i+1]-position[i])*(end-start)*.526)
                region=np.flatnonzero((t>max(previous+.591,guess-spread))&(t<min(end-.578,guess+spread)))
                if not len(region):begin=guess
                else:
                    score=gap[region]+(19 if parts[i-1].endswith(('.','?','!')) else 34)*((t[region]-guess)/spread)**2
                    begin=t[region[np.argmin(score)]]
            assert previous<begin<end and script[offset:offset+len(p)]==p
            cues.append([round(float(begin),3),offset,len(p)])
            offset+=len(p)+1
            previous=begin
    assert offset==len(script)+1
    return cues

def synchronize(guide,lang='ko'):
    packet=bytearray(struct.pack('<II',HZ,len(guide)))
    program=json.loads(Path('static/data/program.json').read_text())
    ids=[str(t['id']) for t in program['talks']]
    for key,g in guide.items():
        # The same order as the five generic voice presets in audio.py.
        g['avatar']=[1,0,2,3,1][(ids.index(str(key))*7+2)%5]
        a,rate=sf.read('static/audio/'+('en' if lang=='en' else 'talks')+'/'+str(key)+'.mp3')
        assert abs(len(a)/rate-g['length'])<.01 and a.ndim==1
        t,db,curves=motion(a,rate)
        if lang=='en':
            from english_captions import english_cues
            g['cues']=english_cues(key,g)
            del g['sentences']
        else:
            g['cues']=mark(g,t,db)
        packet.extend(struct.pack('<II',int(key),len(curves)))
        packet.extend(curves.tobytes())
    Path('static/data/voices.en.bin' if lang=='en' else 'static/data/voices.bin').write_bytes(packet)
    print(len(guide),'talks',sum(len(g['cues']) for g in guide.values()),'timed phrases',len(packet),'bytes')

if __name__=='__main__':
    os.chdir(Path(__file__).resolve().parents[1])
    path=Path('static/data/guides.json')
    guide=json.loads(path.read_text())
    synchronize(guide)
    path.write_text(json.dumps(guide,ensure_ascii=False,separators=(',',':')))
