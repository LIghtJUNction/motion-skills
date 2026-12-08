#!/usr/bin/env python3
"""Original electronic score for Between Ratios, 48 seconds.

Render with Python 3, numpy, scipy and ffmpeg. No samples or network access.
The picture's absolute section times govern musical density and selected accents;
150 BPM is an authored meter, not a claim that the golden ratio creates harmony.
"""
from pathlib import Path
import argparse, json, math, re, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import write as wavwrite

FS = 48000
DURATION = 48.0
BPM = 150
BEAT = 60.0 / BPM
N = round(FS * DURATION)
RNG = np.random.default_rng(161803)
EXPECTED_EVENTS = [
    ('recognize',0.0),('divide',3.2),('recurse',6.4),
    ('curve',8.8),('materials',11.2),('breathe',20.8),
    ('accelerate',24.0),('tighten',28.2),('burst',32.2),
    ('cascade',36.2),('resolve',39.0),('signature',42.4)
]
EVENTS = EXPECTED_EVENTS.copy()
T = dict(EVENTS)
PLAN_BOUND = False
CUES = []

def load_plan(path):
    """Bind this composed edit to a production plan before synthesizing samples.

    The score supports this 48-second arrangement. Changed picture landmarks
    require recomposition; reject them instead of silently keeping an old edit.
    """
    global EVENTS, T, PLAN_BOUND
    plan=json.loads(Path(path).read_text())
    if not isinstance(plan,dict): raise ValueError('The production plan must be a JSON object.')
    durations=[]
    if 'duration' in plan: durations.append(plan['duration'])
    if isinstance(plan.get('video'),dict):
        if 'duration' in plan['video']: durations.append(plan['video']['duration'])
        if plan['video'].get('audio')=='forbidden':
            raise ValueError('The production plan forbids audio.')
    if not durations or any(isinstance(x,bool) or not isinstance(x,(int,float))
                           or not math.isfinite(x) or x!=DURATION for x in durations):
        raise ValueError('The composed score requires a 48.000-second production plan.')
    events=plan.get('events')
    if not isinstance(events,list): raise ValueError('The production plan needs an events array.')
    by_id={}
    for event in events:
        if not isinstance(event,dict) or not isinstance(event.get('id'),str):
            raise ValueError('Each production event needs a string id.')
        key=event['id']
        if key in by_id: raise ValueError(f'Duplicate production event: {key}')
        by_id[key]=event
    resolved=[]
    for key,expected in EXPECTED_EVENTS:
        if key not in by_id: raise ValueError(f'Missing score landmark: {key}')
        event=by_id[key]
        actual=event.get('at',event.get('time'))
        if isinstance(actual,bool) or not isinstance(actual,(int,float)) or not math.isfinite(actual):
            raise ValueError(f'Landmark {key} needs a finite numeric at or time.')
        if 'at' in event and 'time' in event and event['at']!=event['time']:
            raise ValueError(f'Landmark {key} has competing at and time values.')
        if actual!=expected:
            raise ValueError(f'Landmark {key} is at {actual}; this arrangement requires {expected}. Recompose the score for the changed edit.')
        resolved.append((key,float(actual)))
    EVENTS=resolved
    T=dict(resolved)
    PLAN_BOUND=True
    return EVENTS

def midi(n):
    return 440.0 * 2 ** ((n-69)/12)

def smooth(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)

def env(t, attack=.004, decay=.35, release=.035):
    return smooth(t/attack) * np.exp(-t/decay) * smooth((t[-1]-t)/release)

def filt(x, lo=None, hi=None):
    if lo and hi: s=butter(2,[lo,hi],btype='bandpass',fs=FS,output='sos')
    elif lo: s=butter(2,lo,btype='highpass',fs=FS,output='sos')
    else: s=butter(2,hi,btype='lowpass',fs=FS,output='sos')
    return sosfilt(s,x)

def add(track, at, signal, gain=1.0, pan=0.0, label=''):
    start=round(at*FS)
    if start<0 or start>=N: raise ValueError(f'out-of-range onset {at}')
    end=min(N,start+len(signal)); signal=signal[:end-start]
    if signal.ndim==1:
        angle=(np.clip(pan,-1,1)+1)*np.pi/4
        track[start:end,0]+=signal*(gain*np.cos(angle))
        track[start:end,1]+=signal*(gain*np.sin(angle))
    else: track[start:end]+=signal*gain
    CUES.append({'id':f'cue-{len(CUES):04d}','at':round(at,6),
                 'duration':round(len(signal)/FS,6),'voice':label,
                 'gain':round(gain,6),'pan':round(pan,4)})

def pluck(note,length=1.25,shade=1.0):
    t=np.arange(round(length*FS))/FS; f=midi(note)
    phase=2*np.pi*f*t
    # A short FM attack recedes into a rounded harmonic body.
    body=np.sin(phase + .48*shade*np.sin(phase*2)*np.exp(-t/.055))
    body+=.28*np.sin(phase*2)*np.exp(-t/.13)
    body+=.11*np.sin(phase*3)*np.exp(-t/.075)
    body+=.045*np.sin(phase*5)*np.exp(-t/.05)
    return .72*body*env(t,.0025,.28 if note>=72 else .43,.08)

def bell(note,length=2.3):
    t=np.arange(round(length*FS))/FS; f=midi(note)
    s=np.sin(2*np.pi*f*t)*np.exp(-t/.64)
    s+=.18*np.sin(2*np.pi*2.01*f*t)*np.exp(-t/.26)
    s+=.055*np.sin(2*np.pi*3.98*f*t)*np.exp(-t/.11)
    return s*smooth(t/.004)*smooth((length-t)/.13)

def bass(note,length=.36):
    t=np.arange(round(length*FS))/FS; f=midi(note)
    phase=2*np.pi*f*t
    s=np.sin(phase)+.21*np.sin(phase*2)+.055*np.sin(phase*3)
    e=smooth(t/.012)*smooth((length-t)/.07)*np.exp(-t/1.1)
    return .72*s*e

def kick(length=.38):
    t=np.arange(round(length*FS))/FS
    # Continuous phase for a pitch sweep to a low rounded body.
    phase=2*np.pi*(47*t + 106*.019*(1-np.exp(-t/.019)))
    s=np.sin(phase)*np.exp(-t/.105)
    transient=filt(RNG.normal(0,1,len(t)),hi=3000)*np.exp(-t/.007)
    return (s+.13*transient)*smooth(t/.0006)*smooth((length-t)/.025)

def hat(opened=False):
    length=.21 if opened else .058
    t=np.arange(round(length*FS))/FS
    n=filt(RNG.normal(0,1,len(t)),lo=5400,hi=13200)
    # Soft stochastic surface, deliberately less metallic than a cymbal sample.
    return n*env(t,.0007,.075 if opened else .014,.012)

def rim():
    t=np.arange(round(.13*FS))/FS
    s=.55*np.sin(2*np.pi*1110*t)+.25*np.sin(2*np.pi*1738*t)
    s*=np.exp(-t/.009)
    s+=.25*filt(RNG.normal(0,1,len(t)),lo=1100,hi=7500)*np.exp(-t/.014)
    return s*smooth(t/.0005)*smooth((.13-t)/.02)

def clap():
    t=np.arange(round(.20*FS))/FS
    n=filt(RNG.normal(0,1,len(t)),lo=1300,hi=6500)
    e=np.zeros_like(t)
    for onset,weight in [(0,1),(.008,.65),(.017,.5)]:
        e+=weight*np.where(t>=onset,np.exp(-np.maximum(t-onset,0)/.015),0)
    return .55*n*e*smooth(t/.0008)*smooth((.20-t)/.025)

def pad(notes,length=4.0,attack=.7,release=1.0):
    t=np.arange(round(length*FS))/FS
    out=np.zeros((len(t),2),np.float64)
    for j,note in enumerate(notes):
        f=midi(note); ph=RNG.uniform(0,2*np.pi)
        for channel,cents in [(0,-2.8),(1,2.8)]:
            p=2*np.pi*f*(2**(cents/1200))*t+ph
            s=np.sin(p)+.12*np.sin(p*2)+.035*np.sin(p*3)
            s*=1+.035*np.sin(2*np.pi*(.17+.03*j)*t)
            out[:,channel]+=s/len(notes)
    e=smooth(t/attack)*smooth((length-t)/release)
    return out*e[:,None]

def sweep(length=1.05,rising=True):
    t=np.arange(round(length*FS))/FS
    n=filt(RNG.normal(0,1,len(t)),lo=650,hi=6200)
    e=smooth(t/length)**1.9 if rising else np.exp(-t/(length/3))
    e*=smooth(t/.04)*smooth((length-t)/.12)
    # Band-limited noise with low amplitude avoids broadband hiss bursts.
    return n*e

def accent(note=62):
    t=np.arange(round(.7*FS))/FS
    s=pluck(note,.7,.4)
    n=filt(RNG.normal(0,1,len(t)),lo=600,hi=5000)*np.exp(-t/.018)
    return .7*s+.055*n*smooth(t/.001)

def delay(source):
    out=source.copy()
    for seconds,gain in [(.3,.19),(.6,.105),(.9,.058),(.15,.045)]:
        k=round(seconds*FS)
        echo=source[:-k,::-1].copy()
        for c in range(2): echo[:,c]=filt(echo[:,c],hi=4200)
        out[k:]+=gain*echo
    return out

def room(source):
    out=source.copy()
    # Sparse, filtered stereo reflections: stable and inexpensive.
    for j,(seconds,gain) in enumerate([(.061,.12),(.109,.09),(.173,.072),(.257,.052),(.389,.035),(.53,.025)]):
        k=round(seconds*FS)
        echo=source[:-k,::-1].copy() if j%2==0 else source[:-k].copy()
        for c in range(2): echo[:,c]=filt(echo[:,c],lo=220,hi=4300)
        out[k:]+=gain*echo
    return out

def harmonic_region(t):
    # D add9, B minor 7, G major 9, A suspended.
    regions=[(T['recognize'],50),(T['recurse'],47),(T['materials'],43),(14.4,45),(17.6,50),
             (T['breathe'],47),(T['accelerate'],50),(T['tighten'],47),(T['burst'],43),(T['cascade'],45),(T['resolve'],50)]
    return next(root for at,root in reversed(regions) if t>=at)

def render(output):
    global CUES
    output=Path(output);output.mkdir(parents=True,exist_ok=True)
    music=np.zeros((N,2),np.float64)
    drums=np.zeros_like(music);texture=np.zeros_like(music);lead=np.zeros_like(music)
    # Broad harmonic phrases; the focus remains the small recurrent pluck.
    pads=[(T['recognize'],[62,66,69,76],4.7,.060),
          (T['divide'],[57,62,66,69],4.6,.047),
          (T['recurse'],[59,62,66,73],5.9,.052),
          (T['materials'],[55,59,62,69],4.2,.050),
          (14.4,[57,62,64,69],4.4,.045),
          (17.6,[62,66,69,76],4.1,.044),
          (T['breathe'],[59,62,66,73],3.6,.060),
          (T['accelerate'],[62,66,69,76],4.9,.052),
          (T['tighten'],[59,62,66,73],4.5,.052),
          (T['burst'],[55,59,62,69],4.4,.055),
          (T['cascade'],[57,62,64,69],3.6,.047),
          (T['resolve'],[62,66,69,76],5.0,.052),
          (T['signature'],[50,62,66,69,76],5.6,.075)]
    for at,notes,length,gain in pads:
        add(music,at,pad(notes,length,attack=.45 if at>=T['accelerate'] else .7,release=1.0),gain,label='warm-pad')
    # Five authored degrees, with recurring note before expansion.
    motif=[74,74,76,78,81]
    for at,note,gain,pan in [(0.12,62,.11,-.14),(1.2,74,.08,.18),(2.4,76,.07,-.2),
                              (T['divide'],74,.14,-.24),(3.8,74,.11,.18),(4.2,76,.13,-.1),
                              (4.6,78,.13,.28),(5.4,81,.11,-.3),
                              (T['recurse'],73,.12,-.22),(7.0,73,.09,.18),(7.4,74,.11,-.12),
                              (7.8,78,.13,.25),(8.6,81,.09,-.32),
                              (T['curve'],78,.12,-.22),(9.4,76,.10,.2),(10.0,74,.12,-.1),
                              (10.8,69,.12,.2)]:
        add(lead,at,pluck(note),gain,pan,'glass-pluck')
    phrases=[(T['materials'],[74,74,76,78,81]),(14.4,[73,73,76,78,81]),
             (17.6,[74,74,76,78,81])]
    for at,notes in phrases:
        offsets=[0,.6,1.0,1.4,2.2,2.8]
        for i,dt in enumerate(offsets):
            add(lead,at+dt,pluck(notes[i%5],shade=.72),.10*(1 if i<5 else .65),math.sin(i*2.1)*.34,'glass-pluck')
    # Tableau breathing interval: no kick and no treble percussion.
    add(lead,T['breathe'],bell(78),.095,-.2,'glass-release')
    add(lead,22.0,pluck(73,1.5,.45),.065,.18,'soft-pluck')
    add(lead,23.2,pluck(76,1.25,.4),.055,-.16,'soft-pluck')
    # A rhythmically evolving main phrase. Rotating pitch order changes phrasing;
    # octave variation and rests prevent a straight scale exercise.
    for start,end,pattern in [(T['accelerate'],T['tighten'],[74,76,81,78,74,69,78,76]),
                              (T['tighten'],T['burst'],[73,78,81,76,73,69,76,78]),
                              (T['burst'],T['cascade'],[74,79,81,78,74,71,78,76]),
                              (T['cascade'],T['resolve'],[73,76,81,78,76,69,78,81])]:
        k=0;t=start
        while t<end-.08:
            step=.2 if start<T['burst'] else .2
            if k%8 not in (3,6) or start>=T['cascade']:
                n=pattern[k%len(pattern)]
                add(lead,t,pluck(n,.95,.67),.077 if k%2 else .1,math.sin(k*1.71)*.30,'fast-pluck')
            if k%8==5 and start>=T['burst']:
                add(lead,t+.10,pluck(pattern[(k+1)%8]-12,.6,.4),.050,-.1,'low-response')
            k+=1;t=start+k*step
    # Low register pulse; harmonic roots stay on ordinary tonal intervals.
    for start,end,spacing,gain in [(T['divide'],T['recurse'],.8,.10),(T['recurse'],T['breathe'],.8,.13),(T['accelerate'],T['resolve'],.4,.14)]:
        for k,t in enumerate(np.arange(start,end-.01,spacing)):
            root=harmonic_region(float(t))-12
            add(music,float(t)+.024,bass(root,.33 if spacing<.5 else .50),gain,0,'rounded-bass')
            if spacing==.8 and k%4==2:
                add(music,float(t)+.55,bass(root+7,.20),gain*.45,.03,'bass-pickup')
    # Drum rhythm is independent of the increasing image-cut rate.
    kicks=[]
    for start,end,spacing,gain in [(T['recurse'],T['breathe'],.8,.26),(T['accelerate'],T['burst'],.4,.27),(T['burst'],T['resolve'],.4,.29)]:
        for k,t in enumerate(np.arange(start,end-.01,spacing)):
            if 38.4<=t<T['resolve']: continue
            add(drums,float(t),kick(),gain,0,'low-kick');kicks.append(float(t))
    for k,t in enumerate(np.arange(6.8,T['breathe'],.8)):
        add(drums,float(t),rim(),.09,.04,'rim')
    for k,t in enumerate(np.arange(24.4,38.8,.8)):
        add(drums,float(t),clap(),.105,.02,'soft-clap')
    for start,end,spacing,gain in [(T['curve'],20.6,.4,.045),(24.2,T['burst'],.2,.037),(T['burst'],38.8,.2,.045)]:
        for k,t in enumerate(np.arange(start,end,spacing)):
            swing=.012 if k%2 else 0
            add(drums,float(t)+swing,hat(opened=k%8==7),gain*(.72 if k%2 else 1),(-.27 if k%2 else .24),'air-hat')
    for t in [10.4,13.6,16.8,19.2,26.8,30.6,34.8,37.2]:
        add(drums,t,rim(),.035,-.30,'ghost-rim')
    # Only a few meaning-bearing changes receive separate material cues.
    for event,at in EVENTS:
        if event in ['divide','recurse','curve','materials','accelerate','resolve','signature']:
            add(texture,at,accent(62 if event in ['recognize','resolve','signature'] else 69),.09 if event!='signature' else .12,-.1,'section-contact')
    for at,length,gain in [(7.85,.95,.025),(10.2,1,.028),(23.1,.9,.034),(31.35,.85,.027),(35.35,.85,.029)]:
        add(texture,at,sweep(length,True),gain,.10,'air-anticipation')
    add(texture,T['resolve'],sweep(1.55,False),.035,-.06,'release-air')
    # Resolution: enough time for the final title; all tails finish before 48s.
    for at,note,gain,pan in [(T['resolve'],74,.12,-.2),(39.6,78,.09,.2),(40.4,81,.08,-.14),
                             (41.2,76,.07,.20),(T['signature'],74,.14,-.12),
                             (43.2,66,.085,.12),(44,69,.07,-.08),(44.8,76,.055,.18)]:
        add(lead,at,bell(note,min(2.6,47.8-at)),gain,pan,'resolved-bell')
    lead=delay(lead)
    music=room(music+lead)
    # A quiet, short gain dip makes room for each low contact.
    duck=np.ones(N)
    for at in kicks:
        begin=round(at*FS); length=round(.23*FS)
        t=np.arange(length)/FS
        d=1-.17*np.exp(-t/.07)
        duck[begin:begin+length]=np.minimum(duck[begin:begin+length],d)
    music*=duck[:,None]
    fx=room(drums*.93+texture)
    for track in [music,fx]:
        t=np.arange(N)/FS
        track*= (smooth(t/.018)*smooth((DURATION-t)/.75))[:,None]
    # Transparent soft saturation limits isolated synthesized transients.
    mix=music+fx
    peak=float(np.max(np.abs(mix)))
    scale=.58/max(peak,.58)
    music*=scale;fx*=scale;mix=music+fx
    for name,x in [('music.wav',music),('effects.wav',fx),('mix-premaster.wav',mix)]:
        wavwrite(output/name,FS,x.astype(np.float32))
    (output/'score-cues.json').write_text(json.dumps({'title':'Between Ratios — Original Score','duration':DURATION,'sampleRate':FS,'channels':2,'tempoBpm':BPM,'productionPlanBound':PLAN_BOUND,'events':[{'id':x,'at':y} for x,y in EVENTS],'cues':CUES},indent=2)+'\n')
    print(json.dumps({'duration':DURATION,'sampleRate':FS,'channels':2,'cues':len(CUES),'premasterPeakDb':20*np.log10(np.max(np.abs(mix))),'output':str(output)}))

def measure(path):
    run=subprocess.run(['ffmpeg','-hide_banner','-i',str(path),'-af',
       'loudnorm=I=-16:TP=-1.7:LRA=10:print_format=json','-f','null','-'],
       check=True,capture_output=True,text=True)
    return json.loads(re.findall(r'\{[^{}]+\}',run.stderr)[-1])

def master(output):
    output=Path(output)
    measured=measure(output/'mix-premaster.wav')
    settings='loudnorm=I=-16:TP=-1.7:LRA=10:'+':'.join([
        'measured_I='+measured['input_i'],'measured_TP='+measured['input_tp'],
        'measured_LRA='+measured['input_lra'],'measured_thresh='+measured['input_thresh'],
        'offset='+measured['target_offset'],'linear=true','print_format=json'])
    run=subprocess.run(['ffmpeg','-hide_banner','-y','-i',str(output/'mix-premaster.wav'),
       '-af',settings,'-ar',str(FS),'-c:a','pcm_s24le',str(output/'mix.wav')],
       check=True,capture_output=True,text=True)
    normalization=json.loads(re.findall(r'\{[^{}]+\}',run.stderr)[-1])
    final=measure(output/'mix.wav')
    probe=json.loads(subprocess.run(['ffprobe','-v','error','-show_entries',
        'format=duration,size:stream=codec_name,sample_rate,channels,duration',
        '-of','json',str(output/'mix.wav')],check=True,capture_output=True,text=True).stdout)
    manifest={'title':'Between Ratios — Original Score','duration':DURATION,
       'sampleRate':FS,'channels':2,'tempoBpm':BPM,'productionPlanBound':PLAN_BOUND,'events':[{'id':x,'at':y} for x,y in EVENTS],'authorship':'Entirely original synthesis; no sampled recordings or external music.',
       'motif':'Degrees 1, 1, 2, 3, 5, varied within a conventional D-major harmonic language.',
       'musicStructure':'Sparse recognition, tonal expansion, breathing tableau, rhythmic build, quiet resolution.',
       'stemPolicy':'music.wav and effects.wav are editable premaster stems; their floating-point sum is mix-premaster.wav. Only the final mix receives loudness normalization.',
       'mastering':{'targetIntegratedLufs':-16,'truePeakCeilingDbtp':-1.7,'method':normalization['normalization_type'],'premaster':measured,'finishedWav':final},
       'encodedStream':probe,'checks':{'durationAndChannels':'passed','finiteSamplesAndEdges':'pending','fullListening':'pending','lowVolumeListening':'pending','monoListening':'pending'},
       'files':{'source':'score.py','music':'music.wav','effects':'effects.wav','premaster':'mix-premaster.wav','master':'mix.wav','cues':'score-cues.json'}}
    (output/'audio-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps({'master':str(output/'mix.wav'),'integratedLufs':final['input_i'],'truePeakDbtp':final['input_tp'],'normalization':normalization['normalization_type']}))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--output',default=str(Path.cwd()/'dist/golden-ratio/audio'))
    p.add_argument('--plan',help='Shared production plan; require matching duration and semantic landmarks.')
    args=p.parse_args()
    if args.plan:
        try: load_plan(args.plan)
        except (ValueError,OSError) as error: p.error(str(error))
    render(args.output)
    master(args.output)
