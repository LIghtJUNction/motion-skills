#!/usr/bin/env python3
"""Original understated dialogue score and Foley, driven by one shared edit plan.

Requires numpy, scipy and FFmpeg. Voices are loaded from the chosen takes.
Keys, bass, brushes, keyboard, cup and transition Foley are synthesized here;
they are not recordings of the visible objects or licensed jazz recordings.
audio_events.gain is an authored relative intensity; this mix calibrates it by 0.12.
"""
from pathlib import Path
import argparse,json,math,subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
ROOT=Path(__file__).resolve().parent
SR=48000
RNG=np.random.default_rng(440532)

def hz(m):return 440*2**((m-69)/12)
def sine(t,f):return np.sin(2*np.pi*f*t)
def edge(t,d,attack=.008,release=.11):return np.clip(t/attack,0,1)*np.clip((d-t)/release,0,1)
def keys(m,d=2.4):
 t=np.arange(round(d*SR))/SR;f=hz(m)
 # Soft electric-piano-like tine synthesis, avoiding a bright toy-box attack.
 x=.70*np.sin(2*np.pi*f*t+.65*np.exp(-2.6*t)*np.sin(2*np.pi*f*2*t))
 x+=.18*sine(t,2*f)*np.exp(-2.1*t)+.07*sine(t,3*f)*np.exp(-3.7*t)
 return x*np.exp(-1.7*t)*edge(t,d)
def bass(m,d=.80):
 t=np.arange(round(d*SR))/SR;f=hz(m)
 return (sine(t,f)+.26*sine(t,2*f)+.10*sine(t,3*f))*np.exp(-3*t)*edge(t,d,.012,.18)
def brush(d=.19):
 t=np.arange(round(d*SR))/SR;x=RNG.normal(0,1,len(t))
 x=sosfilt(butter(2,[1300,6500],fs=SR,btype='bandpass',output='sos'),x)
 return x*np.sin(np.pi*t/d)**1.6*.32

def keyboard():
 d=.075;t=np.arange(round(d*SR))/SR;x=RNG.normal(0,1,len(t))
 x=sosfilt(butter(2,[1100,5200],fs=SR,btype='bandpass',output='sos'),x)
 x=.72*x+.26*sine(t,1650)+.12*sine(t,2900)
 return x*np.exp(-70*t)*edge(t,d,.0004,.012)
def cup():
 d=.43;t=np.arange(round(d*SR))/SR;n=RNG.normal(0,1,len(t))
 n=sosfilt(butter(2,[450,4200],fs=SR,btype='bandpass',output='sos'),n)
 x=n*np.exp(-55*t)*.3
 for f,a,dec in [(1100,.25,19),(2270,.10,15),(3740,.045,27)]:x+=sine(t,f)*a*np.exp(-dec*t)
 return x*edge(t,d,.0008,.055)
def clock():
 d=.08;t=np.arange(round(d*SR))/SR
 return (sine(t,1700)+.22*sine(t,3200))*np.exp(-100*t)*edge(t,d,.0003,.012)
def page(d=.25):
 t=np.arange(round(d*SR))/SR;x=RNG.normal(0,1,len(t))
 x=sosfilt(butter(2,[450,3400],fs=SR,btype='bandpass',output='sos'),x)
 return x*np.sin(np.pi*t/d)**2*.22

def add(track,x,time,gain=1,pan=0):
 start=round(time*SR)
 if start<0:raise ValueError('Negative sound placement')
 n=min(len(x),len(track)-start)
 if n<=0:return
 a=(max(-1,min(1,pan))+1)*np.pi/4
 track[start:start+n,0]+=x[:n]*gain*np.cos(a)
 track[start:start+n,1]+=x[:n]*gain*np.sin(a)

def save(path,x):wavfile.write(path,SR,x.astype(np.float32))
def measure(path):
 r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(path),'-af','loudnorm=I=-16.5:TP=-1.5:LRA=8:print_format=json','-f','null','-'],check=True,text=True,capture_output=True)
 return json.loads(r.stderr[r.stderr.rfind('{'):r.stderr.rfind('}')+1])
def level(x):return 20*np.log10(max(float(np.sqrt(np.mean(x*x))),1e-12))

def main():
 parser=argparse.ArgumentParser()
 parser.add_argument('--plan',type=Path,default=ROOT.parent/'timeline.json')
 args=parser.parse_args()
 plan=json.loads(args.plan.read_text());manifest=json.loads((ROOT/'dialogue-manifest.json').read_text())
 duration=float(plan['duration']);n=round(duration*SR)
 starts={str(x['id']):float(x['start']) for x in plan['lines']}
 byid={x['id']:x for x in manifest['lines']}
 voice=np.zeros((n,2));music=np.zeros((n,2));effects=np.zeros((n,2));duck=np.ones(n)
 for ident,at in starts.items():
  item=byid[ident];sr,x=wavfile.read(ROOT/item['file'])
  if sr!=SR:raise ValueError(f'{ident}: unexpected sample rate')
  planned=next(line for line in plan['lines'] if str(line['id'])==ident)
  if abs(len(x)/SR-float(planned['duration']))>1/SR:
   raise ValueError(f'{ident}: take duration changed; run python3 build-timeline.py before mixing')
  x=x.astype(np.float64)/32768
  if at<0 or at+len(x)/SR>duration:raise ValueError(f'{ident}: speech exceeds edit')
  add(voice,x,at,1)
  add(voice,x,at+.041,.018,-.2);add(voice,x,at+.073,.011,.2)
  a=max(0,round((at-.10)*SR));b=min(n,round((at+len(x)/SR+.15)*SR));duck[a:b]=np.minimum(duck[a:b],.32)
 size=round(.10*SR);duck=np.convolve(np.pad(duck,(size//2,size-1-size//2),mode='edge'),np.ones(size)/size,mode='valid')
 beat=60/78;bar=4*beat
 chords=[[55,59,62,64],[52,55,59,60],[53,57,60,64],[53,57,59,64]]
 roots=[36,33,38,31]
 for b in range(math.ceil(duration/bar)):
  at=.12+b*bar;chord=chords[b%4];root=roots[b%4]
  for step,vel in [(0,1),(1.65,.47)]:
   for j,note in enumerate(chord):add(music,keys(note,2.5),at+step*beat+j*.011,.024*vel,-.45+.3*j)
  add(music,bass(root,.95),at,.035,-.04)
  add(music,bass(root+7,.65),at+2.25*beat,.024,.04)
  for step in [1,3]:add(music,brush(),at+step*beat,.013,.28 if step==1 else -.28)
  for step in [.55,1.55,2.55,3.55]:add(music,brush(.055),at+step*beat,.003,.23)
 music*=duck[:,None]
 # Let the final realization land in an actual musical gap.
 silence=plan.get('music_silence',[[starts['07']-.18,starts['09']+byid['09']['duration']+.43]])
 for a,b in silence:
  i=max(0,round(a*SR));j=min(n,round(b*SR));f=round(.16*SR)
  music[max(0,i-f):i]*=np.linspace(1,0,min(f,i))[:,None]
  music[i:j]=0
  music[j:min(n,j+f)]*=np.linspace(0,1,min(f,n-j))[:,None]
 # A quiet final chord changes the harmony after the payoff.
 final_at=starts['09']+byid['09']['duration']+.55
 for j,note in enumerate([55,59,62,64,69]):add(music,keys(note,2.7),final_at+j*.021,.013,-.40+.20*j)
 events=plan.get('audio_events',[
  {'type':'keyboard','time':.27,'gain':.42,'pan':-.2,'count':5},
  {'type':'cup','time':starts['02']-.38,'gain':.58,'pan':.25},
  {'type':'keyboard','time':starts['03']+byid['03']['duration']+.20,'gain':.275,'pan':-.2,'count':3},
  {'type':'clock','time':starts['08']-.9,'gain':.25,'pan':0},
 ])
 for e in events:
  typ=e['type'];at=float(e['time']);g=float(e.get('gain',.4))*.12;pan=float(e.get('pan',0))
  if typ=='keyboard':
   for j in range(int(e.get('count',4))):add(effects,keyboard(),at+j*.091+(j%3)*.017,g*(.78+.1*(j%3)),pan)
  elif typ=='cup':add(effects,cup(),at,g,pan)
  elif typ=='clock':add(effects,clock(),at,g,pan)
  elif typ=='page':add(effects,page(),at,g,pan)
  else:raise ValueError(f'Unknown sound event {typ}')
 fade=np.ones(n);f=min(n,round(.7*SR));fade[-f:]=np.linspace(1,0,f)
 music*=2.4*fade[:,None];effects*=fade[:,None]
 save(ROOT/'voice.wav',voice);save(ROOT/'music.wav',music);save(ROOT/'effects.wav',effects)
 mix=voice+music+effects;save(ROOT/'premaster.wav',mix)
 measured=measure(ROOT/'premaster.wav')
 filt=f"loudnorm=I=-16.5:TP=-1.5:LRA=8:measured_I={measured['input_i']}:measured_TP={measured['input_tp']}:measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}:offset={measured['target_offset']}:linear=true:print_format=json"
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(ROOT/'premaster.wav'),'-af',filt,'-ar',str(SR),'-c:a','pcm_s24le',str(ROOT/'mix.wav')],check=True)
 final=measure(ROOT/'mix.wav')
 balances=[]
 for ident,at in starts.items():
  a=round(at*SR);b=round((at+byid[ident]['duration'])*SR)
  balances.append({'line':ident,'voice_dbfs':round(level(voice[a:b]),2),'music_dbfs':round(level(music[a:b]),2),'voice_over_music_db':round(level(voice[a:b])-level(music[a:b]),2) if level(music[a:b])>-120 else None,'effects_dbfs':round(level(effects[a:b]),2)})
 report={'title':manifest['title'],'duration':duration,'sample_rate':SR,'channels':2,'voice_source':manifest['provider'],'music_source':'Original procedural electric-piano-like chords, bass and brushes; no reference music reused.','effects_source':'Procedural keyboard, ceramic cup and clock approximations; not live recordings.','shared_plan':str(args.plan.name),'music_silence':silence,'audio_events':events,'effect_gain_calibration':0.12,'master_loudness':final,'premaster_loudness':measured,'stem_balance':balances,'listening_review':'not_performed'}
 (ROOT/'mix-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'mix':str(ROOT/'mix.wav'),'duration':duration,'integrated_lufs':final['input_i'],'true_peak_dbtp':final['input_tp'],'lra':final['input_lra'],'voice_over_music_db':[x['voice_over_music_db'] for x in balances]},ensure_ascii=False))
if __name__=='__main__':main()
