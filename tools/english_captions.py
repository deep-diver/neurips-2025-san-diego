"""Divide each recorded sentence into readable English captions.

Use the timing of matching words from an optional local voice-check pass.
The source text and the known sentence/chapter start times always take
precedence over recognition. Missing word offsets use interpolation.
"""
import json, difflib, re, math
from pathlib import Path

weak=set('a an the its these those their your my our this each one few several all many either more most how which whose some another very of with for to and or than by from in into against can could may would should will been is was were as are on only also up between about at when that what'.split())
lead=set('so but or and with when while because where then which to once after before how for from across using through into by as even if without whether'.split())
number=set('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion trillion point percent'.split())
def normal(s):
    return re.sub('[^a-z0-9]','',s.lower())
def words_timed(key,script):
    results=Path('tmp/check.en')/(str(key)+'.json')
    stamp=Path('tmp/speech.en')/(str(key)+'.json')
    if not results.exists() or not stamp.exists():return {}
    check=json.loads(results.read_text())
    if check['hash']!=json.loads(stamp.read_text())['hash']:return {}
    words=check['words']
    a=[normal(s) for s in script.split()]
    b=[normal(w[2]) for w in words]
    matcher=difflib.SequenceMatcher(None,a,b,autojunk=False)
    out={}
    if matcher.ratio()<.73:return out
    for i,j,n in matcher.get_matching_blocks():
        for k in range(n):
            start,end=words[j+k][:2]
            if end>start and end-start<1.52:out[i+k]=(start,end)
    return out

def sentence_boundaries(sentence,first,final,anchors,index):
    words=sentence.split()
    n=len(words)
    points=[first]+[None]*(n-1)+[final]
    for i in range(1,n):
        stamp=anchors.get(index+i)
        if not stamp:continue
        # When the decoder has spanned a pause, avoid introducing a whole
        # phrase in the silence before the first word.
        start,end=stamp
        start=max(start,end-.22-.073*len(words[i]))
        if first+.15<start<final-.21:points[i]=max(first,start-.058)
    # Retain only increasing anchors within this individual sentence.
    left=0
    for i in range(1,n+1):
        if points[i] is None:continue
        if points[i]<=points[left]+.045:
            points[i]=None
            continue
        if i-left>1:
            w=[len(s)+1.6 for s in words[left:i]]
            d=points[i]-points[left]
            for j in range(left+1,i):
                points[j]=points[left]+d*sum(w[:j-left])/sum(w)
        left=i
    if n==1 or len(sentence)<=60 and final-first<=4.86:return [(first,sentence)]
    costs=[0]+[math.inf]*n
    pred=[0]*(n+1)
    for j in range(1,n+1):
        boundary=0
        if j<n:
            l,r=normal(words[j-1]),normal(words[j])
            if words[j-1].endswith(','):boundary=-3.2
            else:
                if l in weak:boundary+=4.67
                if r in lead:boundary-=1.67
                if l in number and r in number:boundary+=7
                if l=='one' and r in number:boundary+=6
                if (l,r) in [('language','model'),('neural','network'),('machine','learning'),('training','data'),('reinforcement','learning')]:boundary+=5
        for i in range(j-1,-1,-1):
            count=len(' '.join(words[i:j]))
            if count>60:break
            dt=points[j]-points[i]
            if dt<=.02:continue
            penalty=3.9+((count-42)/13)**2+((dt-2.78)/1.36)**2
            penalty+=12*max(0,1.355-dt)**2+1.35*max(0,dt-3.6)**2
            penalty+=.245*max(0,count/dt-19.2)**2
            candidate=costs[i]+penalty+boundary
            if candidate<costs[j]:
                costs[j]=candidate
                pred[j]=i
    out=[]
    j=n
    while j>0:
        i=pred[j]
        out.insert(0,(points[i],' '.join(words[i:j])))
        j=i
    # A short word split at the end of a recognition window may move its
    # estimated time. Smooth such boundaries without crossing a sentence.
    for it in range(5):
        for i in range(1,len(out)):
            a,left=out[i-1]
            b,right=out[i]
            c=out[i+1][0] if i+1<len(out) else final
            lower=max(.85,len(left)/21.4)
            upper=max(.85,len(right)/21.4)
            if c-a<lower+upper:
                b=a+(c-a)*lower/(lower+upper)
            else:b=min(max(a+lower,b),c-upper)
            out[i]=(b,right)
    return out

def english_cues(key,guide):
    script=' '.join(guide['lines'])
    stamps=guide['sentences']
    anchors=words_timed(key,script)
    offset=0;index=0;out=[]
    for j,(first,sentence) in enumerate(stamps):
        final=stamps[j+1][0] if j+1<len(stamps) else guide['length']
        for s,part in sentence_boundaries(sentence,first,final,anchors,index):
            assert first<=s<final and script[offset:offset+len(part)]==part
            assert len(part)<=60 and (not out or s>out[-1][0]+.2)
            out.append([round(s,3),offset,len(part)])
            offset+=len(part)+1
        index+=len(sentence.split())
    assert offset==len(script)+1
    return out

if __name__=='__main__':
    import os,sys
    os.chdir(Path(__file__).resolve().parents[1])
    data=Path('static/data/guides.en.json')
    guides=json.loads(data.read_text())
    for k,g in guides.items():
        saved=json.loads(Path('tmp/speech.en/'+k+'.json').read_text())['meta']
        if saved['lines']==g['lines'] and saved['times']==g['times']:
            g['cues']=english_cues(k,saved)
        elif '--update' in sys.argv:raise ValueError('Outdated audio for '+k)
    if '--update' in sys.argv:
        assert len(guides)==87
        data.write_text(json.dumps(guides,ensure_ascii=False,separators=(',',':')))
    else:Path('tmp/captions-draft.json').write_text(json.dumps(guides))
    print(len(guides),'guides',sum(len(g['cues']) for g in guides.values()),'timed phrases')
