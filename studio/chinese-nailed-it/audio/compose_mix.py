#!/usr/bin/env python3
"""Reproducible original cartoon score, action Foley and voice-first mix.

Input ../timeline.json: shared dialogue, captions, duration and audio event plan.
Dialogue comes from render_dialogue.py outputs, never from a reference recording.
"""
from pathlib import Path
import json,math,subprocess,sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
ROOT=Path(__file__).resolve().parent
SR=48000
RNG=np.random.default_rng(44053)

def env(t,d,decay=8,attack=.004):
 return np.minimum(1,t/attack)*np.exp(-decay*t)*np.clip((d-t)/.03,0,1)
def hz(m):return 440*2**((m-69)/12)
def pluck(m,d=.6):
 t=np.arange(int(d*SR))/SR;f=hz(m);x=np.zeros_like(t)
 for n in range(1,11):
  x+=np.sin(2*np.pi*f*n*t+.18*n)*np.exp(-(5+n*.65)*t)/n**1.7
 return x*env(t,d,1,.001)
def mallet(m,d=1):
 t=np.arange(int(d*SR))/SR;f=hz(m)
 x=np.sin(2*np.pi*f*t)*np.exp(-5*t)+.32*np.sin(2*np.pi*f*2.756*t)*np.exp(-11*t)+.12*np.sin(2*np.pi*f*5.4*t)*np.exp(-20*t)
 return x*env(t,d,1,.002)
def wood(m=68,d=.12):
 t=np.arange(int(d*SR))/SR
 noise=RNG.normal(0,1,len(t));noise=sosfilt(butter(2,[1200,5000],fs=SR,btype='bandpass',output='sos'),noise)
 return (np.sin(2*np.pi*hz(m)*t)*.55+noise*.2)*env(t,d,42,.0006)
def swish(d=.24):
 t=np.arange(int(d*SR))/SR;n=RNG.normal(0,1,len(t))
 n=sosfilt(butter(2,[900,6500],fs=SR,btype='bandpass',output='sos'),n)
 return n*np.sin(np.pi*t/d)**2*.45
def boing(d=.42,start=210,end=90):
 t=np.arange(int(d*SR))/SR
 f=end+(start-end)*np.exp(-9*t)+25*np.sin(2*np.pi*11*t)*np.exp(-8*t)
 phase=2*np.pi*np.cumsum(f)/SR
 return (np.sin(phase)+.2*np.sin(phase*2)+.08*np.sin(phase*3))*env(t,d,9,.003)
def squeak(d=.30):
 t=np.arange(int(d*SR))/SR
 f=850+500*np.sin(np.pi*t/d)+120*np.sin(2*np.pi*18*t)
 p=2*np.pi*np.cumsum(f)/SR
 return (np.sin(p)+.12*np.sin(p*2))*np.sin(np.pi*t/d)**1.7*.24

def add(track,x,time,gain=1,pan=0):
 i=round(time*SR);n=min(len(x),len(track)-i)
 if n<=0 or i<0:return
 if track.ndim==1:track[i:i+n]+=x[:n]*gain;return
 # Constant-power stereo placement; mono compatibility retained.
 a=(pan+1)*np.pi/4
 track[i:i+n,0]+=x[:n]*gain*np.cos(a)
 track[i:i+n,1]+=x[:n]*gain*np.sin(a)

def save(path,x):
 wavfile.write(path,SR,np.round(np.clip(x,-1,1)*32767).astype(np.int16))

def stats(path):
 p=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(path),'-af','loudnorm=I=-16:TP=-1.2:LRA=7:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
 return json.loads(p.stderr[p.stderr.rfind('{'):p.stderr.rfind('}')+1])

def main():
 shared=json.loads((ROOT.parent/'timeline.json').read_text());timeline={**shared,**shared['audio']};manifest=json.loads((ROOT/'dialogue-manifest.json').read_text())
 duration=float(timeline['duration']);n=math.ceil(duration*SR)
 voice=np.zeros((n,2));music=np.zeros((n,2));effects=np.zeros((n,2));duck=np.ones(n)
 by_id={x['id']:x for x in manifest['lines']};starts={x['id']:float(x['start']) for x in timeline['lines']}
 # Conversation in the center. Slight room sends help avoid disembodied UI beeps.
 for item in timeline['lines']:
  line=by_id[item['id']];rate,x=wavfile.read(ROOT/line['file']);assert rate==SR
  x=x.astype(np.float64)/32768;start=float(item['start'])
  if start<0 or start+len(x)/SR>duration:raise ValueError(f"Voice {item['id']} exceeds the timeline")
  add(voice,x,start,1,0)
  a=max(0,int((start-.1)*SR));b=min(n,int((start+len(x)/SR+.1)*SR));duck[a:b]=np.minimum(duck[a:b],.24)
  for delay,gain in [(0.038,.035),(0.069,.018)]:add(voice,x,start+delay,gain,-.35 if delay<.05 else .35)
 # Gentle attack/release avoids audible music pumping.
 size=int(.07*SR);kernel=np.ones(size)/size
 duck=np.convolve(np.pad(duck,(size//2,size-1-size//2),mode='edge'),kernel,mode='valid')
 # Sparse original motif, no unchanging bed. Tick-and-answer lets delivery lead.
 motif=[(0,76),(.5,79),(1.5,81),(2.5,79),(3.5,76),(4.5,72),(6,74),(7,76)]
 beat=60/112
 for base in [0.10,4.8,9.6]:
  for pulse,note in motif:
   at=base+pulse*beat
   if at>=starts.get('05',13):continue
   add(music,pluck(note,.6),at,.028,(-.35 if pulse%2==0 else .35))
  add(music,pluck(48,.8),base,.035,-.12)
  add(music,pluck(55,.8),base+2*beat,.03,.12)
 # The challenge has little percussion and a rising register, tightly tied to words.
 challenge=starts['05']
 for j,word in enumerate(by_id['05']['word_boundaries']):
  if j%2==0:
   add(music,wood(68+j,.09),challenge+word['start'],.018,-.3+.6*(j%3)/2)
 for j in range(7):add(music,pluck([60,64,67,71,72,76,79][j],.4),challenge+j*.70,.018,-.25+.5*(j%2))
 # Hesitation is intentionally silent, leaving the performance exposed.
 # Recovery motif and final warm cadence happen after the spoken punchlines.
 for p,m in [(0,76),(.14,79),(.28,84)]:add(music,mallet(m,.5),starts['09']+p,.026,-.2+p*.7)
 last=starts['11']+by_id['11']['duration']+.12
 for j,m in enumerate([60,64,67,72]):add(music,mallet(m,1.9),last+j*.07,.033,-.30+.2*j)
 for j,m in enumerate([76,79,84]):add(music,mallet(m,1.5),30.72+j*.19,.022,.2-.2*j)
 # Default action events can be replaced with exact visual events in the timeline.
 events=timeline.get('events',[
  {'type':'pop','time':.2,'pan':-.45,'gain':.10},
  {'type':'sparkle','time':starts['01']+1.35,'pan':-.2,'gain':.035},
  {'type':'swish','time':starts['03']-.08,'pan':.25,'gain':.07},
  {'type':'pop','time':challenge+2.67,'pan':-.4,'gain':.065},
  {'type':'pop','time':challenge+3.33,'pan':.4,'gain':.075},
  {'type':'pop','time':challenge+5.13,'pan':.1,'gain':.065},
  {'type':'squeak','time':starts['07']+1.03,'pan':-.3,'gain':.20},
  {'type':'swish','time':starts['10']-.15,'pan':0,'gain':.13},
  {'type':'boing','time':starts['10']+.03,'pan':0,'gain':.13},
  {'type':'wood','time':starts['11']+by_id['11']['duration']+.12,'pan':.2,'gain':.10},
 ])
 for e in events:
  typ=e['type'];gain=float(e.get('gain',.08));pan=float(e.get('pan',0));at=float(e['time'])
  if typ=='pop':x=boing(.15,460,180)
  elif typ=='boing':x=boing()
  elif typ=='swish':x=swish()
  elif typ=='squeak':x=squeak()
  elif typ=='wood':x=wood(65)
  elif typ=='sparkle':
   for j,m in enumerate([84,88,91]):add(effects,mallet(m,.5),at+j*.09,gain,pan+.08*j)
   continue
  else:raise ValueError(typ)
  add(effects,x,at,gain,pan)
 music*=3.2*duck[:,None]
 for start,end in timeline.get('music_silence',[]):
  i=max(0,int(start*SR));j=min(n,int(end*SR));ramp=int(.02*SR)
  music[max(0,i-ramp):i]*=np.linspace(1,0,min(ramp,i))[:,None]
  music[i:j]=0
  music[j:min(n,j+ramp)]*=np.linspace(0,1,min(ramp,n-j))[:,None]
 # No sound beyond final fade. Dialogue is never time-stretched or clipped.
 fade=np.ones(n);end=int(.7*SR);fade[-end:]=np.linspace(1,0,end)
 music*=fade[:,None];effects*=fade[:,None]
 save(ROOT/'voice.wav',voice);save(ROOT/'music.wav',music);save(ROOT/'effects.wav',effects)
 premaster=voice+music+effects;save(ROOT/'premaster.wav',premaster)
 measured=stats(ROOT/'premaster.wav')
 filt=f"loudnorm=I=-16:TP=-1.2:LRA=7:measured_I={measured['input_i']}:measured_TP={measured['input_tp']}:measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}:offset={measured['target_offset']}:linear=true:print_format=json"
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(ROOT/'premaster.wav'),'-af',filt,'-ar',str(SR),'-c:a','pcm_s24le',str(ROOT/'mix.wav')],check=True)
 final=stats(ROOT/'mix.wav')
 report={'duration':duration,'sample_rate':SR,'channels':2,'music':'Original sparse plucked/mallet composition, synthesized by this script. No stock music or reference audio.','effects':'Original procedural rubber, wood, paper-air and sparkle interpretations.','voice':'Microsoft Edge service presets; original Chinese script; no identity cloning.','timeline':timeline,'premaster_loudness':measured,'master_loudness':final,'listening_review':'not_performed','clips':len(manifest['lines'])}
 (ROOT/'mix-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'master':str(ROOT/'mix.wav'),'duration':duration,'integrated_lufs':final['input_i'],'true_peak_db':final['input_tp'],'lra':final['input_lra']},ensure_ascii=False),flush=True)
if __name__=='__main__':main()
