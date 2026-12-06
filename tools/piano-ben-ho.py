"""Kết xuất bản piano gốc 'Gió ngang bờ cát' bằng mẫu Salamander của Alexander Holm."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import math, subprocess, tempfile, urllib.request
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RATE = 32000
BEAT = 60/76
# Ba câu tám ô nhịp. Dấu lặng cho dây đàn tắt giữa các câu đáp.
chords = [(50,57,62,66,69),(47,54,59,62,66),(43,55,59,62,69),(45,57,61,64,71),
          (54,57,61,64,69),(47,54,62,66,71),(43,55,59,62,66),(45,52,57,62,64)]
phrases = [
 [(0,74,1.3),(1.65,69,.6),(2.45,71,.38)],[(.15,73,.7),(1.2,69,1.35)],[(0,67,.8),(1.35,69,.5),(2.1,74,.78)],[(0,73,1.9)],
 [(.45,69,.55),(1.25,66,.62),(2.18,64,.55)],[(.22,66,.7),(1.5,69,1.12)],[(0,71,.95),(1.65,67,.65)],[(.3,64,1.9)]]
with tempfile.TemporaryDirectory() as td:
    def sample(note):
        names=['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B']
        name=names[note%12]+str(note//12-1)
        file=Path(td)/(name+'.mp3')
        urllib.request.urlretrieve('https://tonejs.github.io/audio/salamander/'+name+'.mp3',file)
        wave=subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-ar',str(RATE),'-ac','2','-f','f32le','-'])
        return note,np.frombuffer(wave,dtype='<f4').reshape((-1,2))
    samples=dict(ThreadPoolExecutor(3).map(sample,range(42,82,3)))
    end=24*3*BEAT+3
    mix=np.zeros((int(end*RATE),2),'float32')
    def strike(start,note,duration,velocity):
        key=min(samples,key=lambda k:abs(note-k));src=samples[key]
        length=min(int((duration+.46)*RATE),len(mix)-int(start*RATE))
        index=np.arange(length)*2**((note-key)/12);idx=index.astype(int)
        good=idx<len(src)-1;idx=idx[good];fraction=(index[good]-idx)[:,None]
        wave=(src[idx]*(1-fraction)+src[idx+1]*fraction)
        age=np.arange(len(idx))/RATE
        env=np.exp(-np.maximum(0,age-duration)*9)*np.minimum(1,age/.006)
        mix[int(start*RATE):int(start*RATE)+len(idx)]+=wave*env[:,None]*velocity
    for bar in range(24):
        series=bar//8; i=bar%8; chord=chords[i]; base=bar*3*BEAT+.05
        if bar==23: chord=(50,54,57,62,69)
        strike(base,chord[0],BEAT*2.5,.29)
        for n,j in enumerate([1,2,3,4]):
            if series==2 and n==1:continue
            strike(base+(.65+n*.48)*BEAT+.014*math.sin(bar+n),chord[j],BEAT*(1.63-n*.18),.19+n*.01)
        notes=phrases[i]
        if series==1: notes=[(at+(0.1 if j==1 else 0),key+(2 if j==0 and i in (2,4,6) else 0),length) for j,(at,key,length) in enumerate(notes)]
        if bar==23:notes=[(.25,66,.7),(1.35,62,1.5)]
        for at,key,length in notes: strike(base+at*BEAT,key,length*BEAT,.43+.04*math.sin(bar*.6+at))
    dry=mix.copy()
    for lag,gain in [(.048,.07),(.117,.042),(.202,.027)]:
        offset=int(lag*RATE);mix[offset:]+=dry[:-offset,::-1]*gain
    mix*=.82/max(.001,abs(mix).max())
    audio=ROOT/'public/music/gio-ngang-bo-cat.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','2','-i','pipe:0','-codec:a','libmp3lame','-q:a','4',str(audio)],input=mix.tobytes(),check=True)
