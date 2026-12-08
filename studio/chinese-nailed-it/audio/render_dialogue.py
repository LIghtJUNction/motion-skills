#!/usr/bin/env python3
"""Render short character takes with service word timing and measured mouth envelope.

Install edge-tts, numpy, scipy; ffmpeg must be on PATH. EDGE_TTS_VENDOR may point
to an already installed dependency directory. All voices are service presets.
"""
import asyncio,hashlib,json,os,subprocess,sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
if os.getenv('EDGE_TTS_VENDOR'): sys.path.insert(0,os.environ['EDGE_TTS_VENDOR'])
import edge_tts
import edge_tts.communicate as ec
if os.getenv('SSL_CERT_FILE'): ec.SSL_CTX.load_verify_locations(cafile=os.environ['SSL_CERT_FILE'])
ROOT=Path(__file__).resolve().parent
SR=48000

def decode(path):
 raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','f32le','-ar',str(SR),'-ac','1','pipe:1'])
 return np.frombuffer(raw,dtype='<f4').copy()

async def render(line,sem):
 out=ROOT/'phrases';out.mkdir(exist_ok=True)
 rawpath=out/f"{line['id']}.mp3";wordpath=out/f"{line['id']}-provider.json"
 request={k:line[k] for k in ['text','voice','rate','pitch']}
 request_hash=hashlib.sha256(json.dumps(request,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
 requestpath=out/f"{line['id']}-request.json"
 cache_matches=requestpath.exists() and json.loads(requestpath.read_text()).get('sha256')==request_hash
 async with sem:
  if not cache_matches or not rawpath.exists() or rawpath.stat().st_size<1000 or not wordpath.exists():
   talk=edge_tts.Communicate(line['text'],line['voice'],rate=line['rate'],pitch=line['pitch'],boundary='WordBoundary',proxy=os.getenv('HTTPS_PROXY'),connect_timeout=15,receive_timeout=35,max_retries=1)
   metadata=[]
   with rawpath.open('wb') as f:
    async for chunk in talk.stream():
     if chunk['type']=='audio':f.write(chunk['data'])
     else:metadata.append(chunk)
   wordpath.write_text(json.dumps(metadata,ensure_ascii=False,indent=2)+'\n')
   requestpath.write_text(json.dumps({'request':request,'sha256':request_hash},ensure_ascii=False,indent=2)+'\n')
  metadata=json.loads(wordpath.read_text())
 x=decode(rawpath)
 valid=np.flatnonzero(np.abs(x)>max(float(np.max(np.abs(x)))*.006,.0001))
 # Keep 40ms before first measured sample, plus 140ms release, never trim phonemes.
 first=max(0,int(valid[0])-int(.040*SR)) if len(valid) else 0
 last=min(len(x),int(valid[-1])+int(.14*SR)) if len(valid) else len(x)
 x=x[first:last]
 # Match active speech levels across takes, rather than amplifying short pauses.
 win=int(.020*SR); rms=np.array([np.sqrt(np.mean(x[n:n+win]**2)) for n in range(0,len(x),win)])
 active=rms[rms>max(rms.max()*.07,0.001)]
 meanrms=float(np.sqrt(np.mean(active**2))) if len(active) else .1
 gain=min(10**(-21/20)/max(meanrms,1e-8),.80/max(float(np.max(np.abs(x))),1e-8))
 x*=gain
 path=out/f"{line['id']}.wav";wavfile.write(path,SR,np.round(np.clip(x,-1,1)*32767).astype(np.int16))
 words=[{'text':m['text'],'start':round(max(0,m['offset']/1e7-first/SR),5),'end':round(max(0,(m['offset']+m['duration'])/1e7-first/SR),5),'source':'provider_word_boundary'} for m in metadata if m['type']=='WordBoundary']
 frames=[]
 for n in range(int(np.ceil(len(x)/SR*60))):
  z=x[max(0,int((n/60-.012)*SR)):min(len(x),int((n/60+.022)*SR))]
  amp=float(np.sqrt(np.mean(z*z))) if len(z) else 0
  frames.append(round(min(1,(amp/max(meanrms*gain*.8,0.01))**.72),4))
 rec=dict(line,file=f'phrases/{line["id"]}.wav',raw_file=f'phrases/{line["id"]}.mp3',duration=round(len(x)/SR,6),raw_duration=round(len(decode(rawpath))/SR,6),trim_start=round(first/SR,6),gain_db=round(20*np.log10(gain),3),word_boundaries=words,mouth_envelope={'fps':60,'values':frames,'method':'RMS envelope only; not phonetic lip sync'},sample_rate=SR,peak_dbfs=round(20*np.log10(max(float(np.max(np.abs(x))),1e-8)),3),listening_review='not_performed',style_control='Punctuation and supported rate/pitch only; intent is direction, not an engine style guarantee')
 (out/f"{line['id']}.json").write_text(json.dumps(rec,ensure_ascii=False,indent=2)+'\n')
 print(line['id'],rec['duration'],line['speaker'],line['text'],flush=True)
 return rec
async def main():
 plan=json.loads((ROOT/'voice-lines.json').read_text());sem=asyncio.Semaphore(3)
 lines=await asyncio.gather(*(render(line,sem) for line in plan['lines']))
 manifest={**plan,'engine':f'edge-tts {edge_tts.__version__}','total_speech_duration':round(sum(x['duration'] for x in lines),6),'lines':lines,'qa':{'decoded':True,'word_timing':'service metadata shifted by measured leading trim','mouth_envelope':'audio amplitude, no claimed phoneme alignment','listening_review':'not_performed','reference_audio_reused':False,'voice_cloning':False}}
 (ROOT/'dialogue-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 print('TOTAL',manifest['total_speech_duration'],flush=True)
asyncio.run(main())
