"""Fit the English guide audio to the original text, then derive lip motion.

Use the final mono MP3, including compression and the pauses between clips.
The recognizer and intermediate phoneme labels stay in the build environment.
"""
import hashlib, json, os, re, struct, sys
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly
from scipy.ndimage import gaussian_filter1d
import soundfile as sf
from pocketsphinx import Decoder
from terms import spoken
from phrasing import motion, SR, smooth

os.chdir(Path(__file__).resolve().parents[1])
cache=Path('tmp/mouth.en')
cache.mkdir(parents=True,exist_ok=True)
# PocketSphinx dictionary supplements for technical terms in the guides.
extra={
 'autoencoder':'AO T OW EH N K OW D ER',
 'autoencoders':'AO T OW EH N K OW D ER Z',
 'classifier':'K L AE S AH F AY ER',
 'classifiers':'K L AE S AH F AY ER Z',
 'converges':'K AH N V ER JH IH Z',
 'convolutional':'K AA N V AH L UW SH AH N AH L',
 'encoder':'EH N K OW D ER',
 'encoders':'EH N K OW D ER Z',
 'flattens':'F L AE T AH N Z',
 'littlestone':'L IH T AH L S T OW N',
 'logarithmically':'L AA G ER IH DH M IH K L IY',
 'memorization':'M EH M ER AH Z EY SH AH N',
 "object's":'AA B JH EH K T S',
 "observer's":'AH B Z ER V ER Z',
 'optimizer':'AA P T AH M AY Z ER',
 'overfitting':'OW V ER F IH T IH NG',
 'pretrained':'P R IY T R EY N D',
 'reversibility':'R IH V ER S AH B IH L AH T IY',
 "rodent's":'R OW D AH N T S',
 'symmetries':'S IH M AH T R IY Z',
 'windowsill':'W IH N D OW S IH L'
}
def norm(s):
    return " ".join(re.findall("[a-z0-9']+",spoken(s).replace('’',"'").lower()))

def decoder(rate=100,explicit=False):
    d=Decoder(lm=None,frate=rate,fsgusefiller=not explicit,loglevel='FATAL')
    if explicit:d.add_word('sxgap','SIL',True)
    for word,phones in extra.items():
        if not d.lookup_word(word):
            d.add_word(word,phones,True)
    return d

def fit(d,pcm,words,first,rate=100,explicit=False):
    # PocketSphinx first aligns the word sequence, then its states.
    d.set_align_text(('sxgap '+words+' sxgap') if explicit else words)
    for k in range(2):
        if k:d.set_alignment()
        d.start_utt()
        d.process_raw(pcm,full_utt=True)
        d.end_utt()
    words_out=[]
    for w in d.get_alignment():
        if w.name in ('<sil>','<s>','</s>','[SPEECH]','[NOISE]','sxgap'):continue
        label=w.name.split('(')[0]
        phones=[[q.name,round(first+q.start/rate,4),round(first+(q.start+q.duration)/rate,4)] for q in w if q.name!='SIL']
        if not phones:continue
        if any(a[1]>=a[2] for a in phones):raise ValueError('short phone '+label)
        words_out.append([label,phones])
    if ' '.join(w[0] for w in words_out)!=words.replace(' sxgap ',' '):raise ValueError((words,[w[0] for w in words_out]))
    return words_out

def align(key,d,g):
    source=Path('static/audio/en/'+key+'.mp3')
    path=cache/(key+'.json')
    h=hashlib.sha256(source.read_bytes()+str(g['lines']).encode()+str(extra).encode()).hexdigest()
    if path.exists():
        saved=json.loads(path.read_text())
        if saved['hash']==h:return saved['words']
    original,sr=sf.read(source)
    samples=resample_poly(original,SR,sr)
    audio=np.rint(np.clip(samples,-.999,.999)*32767).astype('<i2')
    # The first cue of each sentence was stamped before synthesis.
    # This keeps the alignment reproducible from the shipped files alone.
    boundary={index:t for t,index,_ in g['cues']}
    chunks=[]
    at=0
    for sentence in re.split(r'(?<=[.!?])\s+', ' '.join(g['lines'])):
        chunks.append([boundary[at],sentence])
        at+=len(sentence)+1
    words=[]
    passes=[]
    for (start,s),(end,_) in zip(chunks,chunks[1:]+[[g['length'],'']]):
        pcm=audio[round(start*SR):round(end*SR)].tobytes()
        # The one-frame transition into leading silence can get included
        # in the Viterbi path. On those sentences fit explicit endpoint
        # silences and use a shorter frame stride if the delivery is fast.
        for rate,explicit in [(100,False),(125,True),(100,True),(160,True),(125,False),(160,False)]:
            try:
                if (rate,explicit) not in d:d[rate,explicit]=decoder(rate,explicit)
                section=fit(d[rate,explicit],pcm,norm(s),start,rate,explicit)
                words+=section
                passes.append([rate,explicit])
                break
            except (ValueError,RuntimeError):
                d.pop((rate,explicit),None)
        else:
            # Long enumerations can have several substantial pauses
            # within the clip. Allow a dedicated silence at each comma.
            clauses=' sxgap '.join(filter(None,map(norm,re.split(r'[,;:]',s))))
            for rate in [125,100,160]:
                try:
                    words.extend(fit(decoder(rate,True),pcm,clauses,start,rate,True))
                    passes.append([rate,'clause'])
                    break
                except (ValueError,RuntimeError):continue
            else:raise ValueError((start,end,s))
    assert ' '.join(w[0] for w in words)==norm(' '.join(g['lines']))
    path.write_text(json.dumps(dict(hash=h,words=words,passes=passes),separators=(',',':')))
    return words

def fit_all(guide):
    d={}
    aligned={}
    for key,g in guide.items():
        try:
            aligned[key]=align(key,d,g)
            print(key,len(aligned[key]),sum(len(w[1]) for w in aligned[key]),flush=True)
        except Exception as e:
            print('Error',key,e,flush=True)
            d={}
    assert len(aligned)==len(guide)
    return aligned

# Opening, rounding, closure, lower lip against teeth, tongue tip, lip width.
# The acoustic envelope supplies stress. The aligned sound constrains how
# open the mouth can get and steers the lip corners, jaw and tongue.
shapes={}
def shape(symbols,jaw,rounding=0,press=0,bite=0,tip=0,wide=0):
    for s in symbols.split():shapes[s]=(jaw,rounding,press,bite,tip,wide)
shape('P B M',.014,press=1)
shape('F V',.292,bite=1)
shape('TH DH',.377,tip=1)
shape('L',.437,tip=.682,wide=.139)
shape('D T N',.311,tip=.456,wide=.227)
shape('S Z',.251,wide=.68)
shape('JH CH SH ZH',.354,.533)
shape('K G NG HH',.452)
shape('R',.455,.473)
shape('W',.314,.982)
shape('Y',.358,wide=.613)
shape('AA AE',.969,wide=.21)
shape('AH',.741)
shape('AO',.827,.533)
shape('AY',.929,wide=.208)
shape('AW',.943,.093)
shape('EH',.692,wide=.468)
shape('EY',.64,wide=.674)
shape('ER',.471,.349)
shape('IY',.408,wide=1)
shape('IH',.464,wide=.668)
shape('OW',.659,.82)
shape('OY',.727,.73)
shape('UH',.545,.641)
shape('UW',.391,.989)
drift=dict(AY='IH',AW='UW',EY='IY',OW='UW',OY='IH')
FPS=80
def animate(key,g,words):
    wave,rate=sf.read('static/audio/en/'+key+'.mp3')
    time,volume,acoustic=motion(wave,rate)
    samples=np.arange(int(np.ceil(g['length']*FPS))+1)/FPS
    loud=np.interp(samples,time,acoustic[:,0])/255
    activity=smooth(-49,-25,np.interp(samples+.018,time,volume))
    energy=np.maximum(smooth(.022,.27,loud),activity)
    goal=np.zeros((len(samples),6))
    seal=np.zeros(len(samples))
    consonants=[]
    for word,phones in words:
        for phoneme,a,b in phones:
            if phoneme not in shapes:raise ValueError((key,word,phoneme))
            start,stop=np.searchsorted(samples,[a,b])
            if stop<=start:continue
            values=np.array(shapes[phoneme])
            if phoneme in drift:
                t=smooth(.292,.869,(samples[start:stop]-a)/(b-a))
                goal[start:stop]=values+t[:,None]*(np.array(shapes[drift[phoneme]])-values)
            else:
                goal[start:stop]=values
            if phoneme in ('B','P','M'):
                # A plosive releases before its burst. Preserve the seal
                # even for very short adjacent syllables.
                end=max(a+.01,b-(.02 if phoneme!='M' else .011))
                close=smooth(a-.048,a-.005,samples)*(1.-smooth(end,end+.046,samples))
                seal=np.maximum(seal,close)
                consonants.append((a,b,phoneme))
    for i,(width,lead) in enumerate([(.026,.025),(.034,.045),(.015,.018),(.021,.019),(.022,.014),(.032,.034)]):
        y=gaussian_filter1d(goal[:,i],width*FPS)
        goal[:,i]=np.interp(samples+lead,samples,y)
    jaw,rounding,press,bite,tip,wide=goal.T
    # Silence in the file keeps the face neutral. A known closure may
    # begin before audible energy appears. Avoid a pop at chapter cuts.
    speaking=gaussian_filter1d(energy,.037*FPS)
    lip=smooth(.026,.584,speaking)
    stamp=np.maximum(press,seal)
    press[:]=np.clip(stamp*(.242+.758*smooth(.02,.375,speaking)),0,1)
    jaw[:]=(.565*jaw*(.633+.412*loud)+.448*loud)*lip
    jaw[:]=np.clip(jaw*(1-.961*press)*(1-.529*bite),0,1)
    acoustic_round=np.interp(samples,time,acoustic[:,1])/255
    rounding[:]=np.clip(.91*rounding+.21*acoustic_round,0,1)*lip*(1.-.828*press)
    wide[:]*=lip*(1.-.754*rounding)*(1.-.527*press)
    bite[:]*=lip
    tip[:]*=lip
    goal[:1]=goal[-4:]=0
    for end in g['times'][1:]:
        goal[(samples>=end-.219)&(samples<end-.076)]=0
    assert np.isfinite(goal).all() and goal.min()>=0 and goal.max()<=1.00001
    return np.round(goal*255).astype('u1'),consonants

def bake(guide,words):
    packet=bytearray(struct.pack('<II',FPS,len(guide)))
    peaks=[]
    total=closed=0
    diagnostics={}
    for key,g in guide.items():
        values,stops=animate(key,g,words[key])
        peaks.append(values.max(axis=0)/255.)
        packet.extend(struct.pack('<II',int(key),len(values)))
        packet.extend(values.tobytes())
        a=[]
        for first,last,sound in stops:
            lo=max(0,round((first-.008)*FPS))
            hi=max(lo+1,round((last-.012)*FPS))
            pose=values[lo:hi]
            amount=int(pose[:,2].max())
            total+=1
            if amount>173:closed+=1
            a.append([sound,first,last,amount])
        diagnostics[key]=a
    print(sum(len(w) for w in words.values()),'words',sum(len(q) for w in words.values() for _,q in w),'phones')
    print('Weakest peaks',np.min(peaks,axis=0),'sustained closures',closed,'of',total)
    assert closed>=total*.95
    Path('tmp/en-closures.json').write_text(json.dumps(diagnostics,separators=(',',':')))
    Path('static/data/articulation.en.bin').write_bytes(packet)
    print(len(guide),'guides at',FPS,'Hz,',len(packet),'bytes')

if __name__=='__main__':
    guide=json.loads(Path('static/data/guides.en.json').read_text())
    words=fit_all(guide)
    if '--align' not in sys.argv:bake(guide,words)
