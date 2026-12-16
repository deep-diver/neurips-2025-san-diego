"""Prepare the openly available CC0 field recordings used in the walk."""
from pathlib import Path
import re, subprocess, sys
import numpy as np
from scipy import signal
import imageio_ffmpeg

ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
data = Path("tmp/sounds")
data.mkdir(exist_ok=True, parents=True)
dest = Path("static/audio")
authors = {254130:"clif_creates",254125:"clif_creates",586831:"speakingmusic",
           342156:"nathanaellentz",353877:"OldPueblo",
           468080:"Kinoton",272259:"sturmankin",495475:"DrDufus",677069:"xkeril"}
def download(src, target):
    if target.is_file():
        return
    partial=target.with_suffix(target.suffix+".partial")
    subprocess.run(["curl","-fsSL","--compressed","--connect-timeout","10","--max-time","300",src,"-o",partial],check=True)
    partial.rename(target)
def fetch(num):
    page = data/f"{num}.html"
    download(f"https://freesound.org/people/{authors[num]}/sounds/{num}/", page)
    doc = page.read_text()
    if "creativecommons.org/publicdomain/zero/" not in doc:
        raise ValueError(f"Missing CC0 license for {num}")
    src = re.search(rf"https://cdn\.freesound\.org/previews/\d+/{num}_\d+-hq\.mp3", doc)[0]
    path = data/f"{num}.mp3"
    download(src, path)
    return path
rate=44100
def source(num,channels=2):
    path=fetch(num)
    raw=subprocess.check_output([ffmpeg,"-loglevel","error","-i",path,"-ar",str(rate),"-ac",str(channels),"-f","f32le","-"])
    return np.frombuffer(raw,dtype="float32").reshape(-1,channels).copy()
if "--fetch" in sys.argv:
    for num in list(map(int,sys.argv[2:])) or authors:
        try:
            samples=source(num)
            print(num,"length",round(len(samples)/rate,1),"RMS",round(20*np.log10(np.mean(samples**2)**.5),2),flush=True)
        except Exception as err: print(num,str(err)[:160])
    sys.exit()

def trim(x,left,right):
    return x[int(left*rate):int(right*rate)]
def eq(samples,lo=65,hi=14300):
    b=signal.butter(3,[lo,hi],btype="bandpass",fs=rate,output="sos")
    return signal.sosfilt(b,samples,axis=0).astype("float32")
def record(file,x,loudness=-21,bitrate="128k"):
    gain=10**(loudness/20)/np.sqrt(np.mean(x*x))
    x=x*min(gain,.945/np.max(np.abs(x)))
    print(file,len(x)/rate,x.shape[1],round(20*np.log10(np.sqrt(np.mean(x*x))),1),flush=True)
    subprocess.run([ffmpeg,"-y","-loglevel","error","-f","f32le","-ar",str(rate),"-ac",str(x.shape[1]),"-i","-",
                   "-map_metadata","-1","-b:a",bitrate,dest/f"{file}.mp3"],input=x.astype("float32").tobytes(),check=True)
def ambience(file,num,left,right,cross=3,mono=False,edge=62,hi=13900):
    sample=trim(source(num,1 if mono else 2),left,right)
    sample=eq(sample,edge,hi)
    n=int(cross*rate)
    t=np.linspace(0,np.pi/2,n,dtype="float32")[:,None]
    tail=np.cos(t)*sample[-n:]+np.sin(t)*sample[:n]
    record(file,np.vstack([sample[n:-n],tail]),-22,"96k" if mono else "160k")
if __name__=="__main__" and "--water" in sys.argv:
    ambience("docks",342156,.45,49.1,3.5,True,89)
    ambience("halyards",254125,.95,59.1,4.1,False,136)
    ambience("swell",353877,39.4,98.6,4.2,False,87,9100)

# Each 450 ms slot has one footfall, including its early reflections. The
# transient sits 43 ms in from the edge to allow a click-free decay.
def footwear():
    atlas=[]
    for ident,times in [(272259,[4.51,5.28,6.04,6.85,9.1,9.81,11.17,11.91]),
                        (677069,[2.99,3.58,4.19,4.79,6.00,6.59,7.19,7.78])]:
        field=eq(source(ident,1),89,12500)
        n=round(.45*rate)
        fade=signal.windows.tukey(n,alpha=.083)[:,None]
        for when in times:
            i=round((when-.043)*rate)
            sample=field[i:i+n]*fade
            sample[int(.225*rate):]*=np.linspace(1,0,n-int(.225*rate))[:,None]
            sample/=max(np.abs(sample).max()/.9,np.sqrt(np.mean(sample*sample))/.083)
            atlas.append(sample)
    record("trainers",np.vstack(atlas),-19,"160k")
if __name__=="__main__" and "--feet" in sys.argv: footwear()
