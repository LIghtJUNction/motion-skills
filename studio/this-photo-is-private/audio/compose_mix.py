#!/usr/bin/env python3
"""Compose the original light score and Foley for the 3D portrait comedy.

The root timeline.json is the only edit clock. Chosen voice takes are decoded
without retiming or regeneration. Music and object Foley are procedural, not
recordings of a guitar, camera or clothing. This script does not perform listening.
"""
from pathlib import Path
import argparse,json,math,subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
ROOT=Path(__file__).resolve().parent
SR=48000
RNG=np.random.default_rng(405305)

def hz(m):return 440*2**((m-69)/12)
def edge(t,d,a=.004,r=.07):return np.clip(t/a,0,1)*np.clip((d-t)/r,0,1)
def pluck(m,d=1.15):
 t=np.arange(round(d*SR))/SR;f=hz(m)
 x=np.zeros_like(t)
 # Warm, lightly muted string partials; no mallet or music-box tone.
 for k in range(1,9):
  x+=np.sin(2*np.pi*f*k*t+.12*k)*np.exp(-(2.9+k*.70)*t)/k**1.8
 return x*edge(t,d,.003,.13)
def bass(m,d=.8):
 t=np.arange(round(d*SR))/SR;f=hz(m)
 x=np.sin(2*np.pi*f*t)+.28*np.sin(2*np.pi*f*2*t)+.09*np.sin(2*np.pi*f*3*t)
 return x*np.exp(-4.6*t)*edge(t,d,.009,.12)
def filtered_noise(d,lo,hi):
 t=np.arange(round(d*SR))/SR
 x=sosfilt(butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),RNG.normal(0,1,len(t)))
 return t,x

def brush(d=.14):
 t,x=filtered_noise(d,1300,4300)
 return x*np.sin(np.pi*t/d)**2*.28

def shutter():
 d=.095;t,x=filtered_noise(d,550,3100)
 burst=np.exp(-145*t)+.45*np.exp(-180*np.maximum(0,t-.043))*(t>=.043)
 mechanical=.36*np.sin(2*np.pi*840*t)+.16*np.sin(2*np.pi*1450*t)
 return (x*.52+mechanical)*burst*edge(t,d,.0006,.012)
def cloth(d=.36):
 t,x=filtered_noise(d,280,3700)
 return x*np.sin(np.pi*t/d)**1.7*(.66+.34*np.sin(2*np.pi*24*t))*.35
def sneeze_air(d=.11):
 t,x=filtered_noise(d,650,2400)
 return x*np.sin(np.pi*t/d)**1.5*.23

def add(track,x,at,gain=1,pan=0):
 i=round(at*SR)
 if i<0:raise ValueError('Negative cue placement')
 n=min(len(x),len(track)-i)
 if n<=0:return
 a=(max(-1,min(1,pan))+1)*np.pi/4
 track[i:i+n,0]+=x[:n]*gain*np.cos(a)
 track[i:i+n,1]+=x[:n]*gain*np.sin(a)
def decode(path):
 raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','f32le','-ar',str(SR),'-ac','1','pipe:1'])
 return np.frombuffer(raw,dtype='<f4').astype(np.float64)
def write_float(path,x):wavfile.write(path,SR,x.astype(np.float32))
def db(x):return 20*np.log10(max(float(np.sqrt(np.mean(x*x))),1e-12))
def peak(x):return 20*np.log10(max(float(np.max(np.abs(x))),1e-12))
def measure(path):
 r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(path),'-af','loudnorm=I=-16.5:TP=-1.5:LRA=8:print_format=json','-f','null','-'],text=True,capture_output=True,check=True)
 return json.loads(r.stderr[r.stderr.rfind('{'):r.stderr.rfind('}')+1])
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--plan',type=Path,default=ROOT.parent/'timeline.json');args=parser.parse_args()
 plan=json.loads(args.plan.read_text());manifest=json.loads((ROOT/'dialogue-manifest.json').read_text())
 duration=float(plan['duration']);n=round(duration*SR)
 byid={str(x['id']):x for x in manifest['lines']};starts={str(x['id']):float(x['start']) for x in plan['lines']};events={x['id']:float(x['time']) for x in plan.get('events',[])}
 voice=np.zeros((n,2));music=np.zeros((n,2));effects=np.zeros((n,2));duck=np.ones(n)
 actual=[]
 for ident,at in starts.items():
  line=byid[ident];x=decode(ROOT/line['file']);end=at+len(x)/SR
  if at<0 or end>duration:raise ValueError(f'Voice {ident} exceeds the edit; do not truncate it')
  add(voice,x,at,1,0)
  # A tiny room tail keeps the voice close; the original take remains foreground.
  add(voice,x,at+.037,.012,-.16);add(voice,x,at+.061,.007,.16)
  a=max(0,round((at-.11)*SR));b=min(n,round((end+.15)*SR));duck[a:b]=np.minimum(duck[a:b],.32)
  actual.append({'id':ident,'start':at,'end':end,'decoded_duration':len(x)/SR})
 width=round(.09*SR);duck=np.convolve(np.pad(duck,(width//2,width-1-width//2),mode='edge'),np.ones(width)/width,mode='valid')
 # The compact score follows the dramatic sections, not each speech syllable.
 sections=[(.12,[55,59,62],43),(events.get('pose',3.2)-.10,[52,55,59],40),(events.get('embarrassed',8.2),[52,55,60],36),(events.get('cover-lens',11.1)+.18,[54,57,62],38)]
 for at,chord,root in sections:
  for j,note in enumerate(chord):add(music,pluck(note,1.8),at+j*.022,.045,-.34+j*.34)
  add(music,bass(root,1.0),at,.047,-.04)
  add(music,bass(root+7,.65),at+1.35,.026,.04)
  for j,note in enumerate(chord[1:]):add(music,pluck(note+12,.72),at+.78+j*.20,.019,.25-j*.5)
  add(music,brush(),at+1.25,.013,.24)
 melody=[(.26,67,.018),(.65,71,.014),(3.32,69,.015),(3.68,66,.012),(8.45,64,.012),(8.82,67,.013),(12.67,67,.015),(13.08,71,.013),(13.54,67,.016)]
 for at,note,gain in melody:
  if at<duration:add(music,pluck(note,.95),at,gain,.10)
 music*=2.65*duck[:,None]
 silence=plan.get('music_silence',[])
 for start,end in silence:
  a=max(0,round(start*SR));b=min(n,round(end*SR));f=round(.12*SR)
  music[max(0,a-f):a]*=np.linspace(1,0,min(f,a))[:,None];music[a:b]=0
  music[b:min(n,b+f)]*=np.linspace(0,1,min(f,n-b))[:,None]
 cue_report=[]
 for cue in plan.get('audio_events',[]):
  typ=cue['type'];at=float(cue['time']);pan=float(cue.get('pan',0));relative=float(cue.get('gain',.3))
  if typ=='shutter':x=shutter();gain=relative*.11
  elif typ=='cloth':x=cloth();gain=relative*.22
  else:raise ValueError(f'Unsupported event type {typ}')
  add(effects,x,at,gain,pan);cue_report.append({**cue,'applied_gain':gain,'duration':len(x)/SR,'synthesis':typ})
 # The chosen "阿嚏" take supplies the phonetic content. This short, low-level
 # noise layer adds only air, anchored to that take and well below its level.
 if '03' in starts:
  at=starts['03']+min(.32,byid['03']['duration']*.5)
  x=sneeze_air();add(effects,x,at,.015,-.06)
  cue_report.append({'type':'sneeze_air','time':at,'applied_gain':.015,'duration':len(x)/SR,'anchor':'line 03 + min(0.32, duration / 2)','source':'procedural non-vocal noise'})
 f=min(n,round(.65*SR));fade=np.ones(n);fade[-f:]=np.linspace(1,0,f)
 music*=fade[:,None];effects*=fade[:,None]
 write_float(ROOT/'voice.wav',voice);write_float(ROOT/'music.wav',music);write_float(ROOT/'effects.wav',effects)
 write_float(ROOT/'premaster.wav',voice+music+effects)
 pre=measure(ROOT/'premaster.wav')
 filt=f"loudnorm=I=-16.5:TP=-1.5:LRA=8:measured_I={pre['input_i']}:measured_TP={pre['input_tp']}:measured_LRA={pre['input_lra']}:measured_thresh={pre['input_thresh']}:offset={pre['target_offset']}:linear=true:print_format=json"
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(ROOT/'premaster.wav'),'-af',filt,'-ar',str(SR),'-c:a','pcm_s24le',str(ROOT/'mix.wav')],check=True)
 final=measure(ROOT/'mix.wav')
 # A bounded linear trim closes small integrated-level residuals only while
 # preserving the measured true-peak ceiling. It does not compress the pauses.
 correction=min(-16.5-float(final['input_i']),-1.5-float(final['input_tp']))
 if .15<abs(correction)<3:
  adjusted=ROOT/'mix-level.wav'
  subprocess.run(['ffmpeg','-v','error','-y','-i',str(ROOT/'mix.wav'),'-af',f'volume={correction:.5f}dB','-c:a','pcm_s24le',str(adjusted)],check=True)
  adjusted.replace(ROOT/'mix.wav');final=measure(ROOT/'mix.wav')
 balance=[]
 for line in actual:
  a=round(line['start']*SR);b=round(line['end']*SR);ml=db(music[a:b]);vl=db(voice[a:b]);el=db(effects[a:b])
  balance.append({'line':line['id'],'voice_rms_dbfs':round(vl,2),'music_rms_dbfs':round(ml,2),'effect_rms_dbfs':round(el,2),'voice_over_music_db':round(vl-ml,2) if ml>-120 else None,'voice_over_effects_db':round(vl-el,2) if el>-120 else None,'voice_peak_dbfs':round(peak(voice[a:b]),2),'effect_peak_dbfs':round(peak(effects[a:b]),2)})
 report={'title':plan['title'],'duration':duration,'sample_rate':SR,'channels':2,'shared_plan':args.plan.name,'chosen_voice_takes':actual,'voice_source':'Existing stock synthetic voice takes; no rerecording, retiming or identity cloning in this mix.','music_source':'Original procedural warm plucked strings, bass and soft brushes.','effects_source':'Original procedural shutter, cloth and low-level sneeze-air approximations. The sneeze phonetic content is the unchanged selected voice take.','music_silence':silence,'effect_cues':cue_report,'stem_balance':balance,'premaster_loudness':pre,'master_loudness':final,'listening_review':'not_performed','real_time_audiovisual_playback':'not_performed'}
 (ROOT/'mix-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'mix':str(ROOT/'mix.wav'),'duration':duration,'integrated_lufs':final['input_i'],'true_peak_dbtp':final['input_tp'],'lra':final['input_lra'],'stem_balance':balance},ensure_ascii=False))
if __name__=='__main__':main()
