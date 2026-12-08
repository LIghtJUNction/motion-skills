#!/usr/bin/env python3
"""Original electronic score for TRY OTHERWISE. No recordings or music samples.

Reproduce: python score.py --out /absolute/output/directory --plan ./plan.json
Existing score files are preserved unless --overwrite is supplied.
All events use presentation seconds; deterministic seed fixes procedural grains.
Stems remain pre-master float WAV files. score.wav is the normalized 24-bit mix.
Requires numpy, scipy and ffmpeg. Musical grid: 150 BPM, half-time interpretation.
"""
from pathlib import Path
import argparse, json, re, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

parser=argparse.ArgumentParser()
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--plan',type=Path,default=Path(__file__).with_name('plan.json'))
parser.add_argument('--overwrite',action='store_true',help='Replace the six named score outputs in --out.')
ARGS=parser.parse_args()
output_names=['score-music.wav','score-percussion.wav','score-material.wav',
              'score-premaster.wav','score.wav','score-report.json']
for name in output_names:
    path=ARGS.out/name
    if path.is_symlink() or (path.exists() and not path.is_file()):
        parser.error(f'Refusing non-regular output target: {path}')
existing=[name for name in output_names if (ARGS.out/name).exists()]
if existing and not ARGS.overwrite:
    parser.error('Output files already exist; choose another --out or use --overwrite: '+', '.join(existing))
PLAN=json.loads(ARGS.plan.read_text())
SR=48000
DURATION=float(PLAN['video']['duration'])
N=int(SR*DURATION)
SEED=1292026
plan_events={event['id']:float(event['at']) for event in PLAN['events']}
aliases={'rulebreak':'depart','warmth':'volume','unfold':'unfold','encoding':'encoding',
         'shear':'shear','organic':'bloom','representations':'panels','pullback':'pullback',
         'type':'word','resolve':'resolve'}
EVENTS={alias:plan_events[event_id] for alias,event_id in aliases.items()}
EVENTS.update(grid=0.0,end=DURATION)
W,U,C,S,O,P,B,Y,R=(EVENTS[k] for k in ['warmth','unfold','encoding','shear','organic','representations','pullback','type','resolve'])
rng=np.random.default_rng(SEED)
T=np.arange(N)/SR
stems={name:np.zeros((N,2),dtype=np.float64) for name in ['music','percussion','material']}
cues=[]

def hz(note): return 440*2**((note-69)/12)
def timebase(d): return np.arange(max(1,round(d*SR)))/SR

def filt(x,cut,kind='lowpass',order=3):
    return sosfilt(butter(order,cut,btype=kind,fs=SR,output='sos'),x,axis=0)

def envelope(t,attack,release):
    return np.minimum(1,t/max(attack,1/SR))**1.3*np.minimum(1,(t[-1]-t)/max(release,1/SR))**1.3

def put(stem,x,start,gain=1,pan=0,label=None):
    i=round(start*SR)
    if i<0 or i+len(x)>N+1: raise ValueError((label,start,len(x)/SR))
    x=x[:max(0,N-i)]
    if x.ndim==1:
        angle=(np.clip(pan,-1,1)+1)*np.pi/4
        x=x[:,None]*np.array([np.cos(angle),np.sin(angle)])[None,:]
    stems[stem][i:i+len(x)]+=x*gain
    if label:cues.append({'event':label,'start':start,'duration':len(x)/SR,'stem':stem,'gain':gain,'pan':float(pan)})

def tone(note,dur,brightness=1.0):
    t=timebase(dur);f=hz(note);s=np.zeros(len(t))
    # A struck, mildly inharmonic string/bell body with decaying high partials.
    for h in range(1,8):
        s+=(1/h**1.5)*np.sin(2*np.pi*f*(h+0.0018*h*h)*t+0.20*np.sin(2*np.pi*3.1*t))*np.exp(-t*(2.8+h*.65)/max(.4,brightness))
    s+=filt(rng.normal(0,.08,len(t)),[900,9000],'bandpass')*np.exp(-t*70)
    return s*envelope(t,.004,.12)*.55

def kick(dur=.38,pitch=54):
    t=timebase(dur);freq=pitch+83*np.exp(-t*40)
    ph=2*np.pi*np.cumsum(freq)/SR
    x=np.sin(ph)*np.exp(-t*13.8)+.13*np.sin(ph*2.03)*np.exp(-t*30)
    x+=filt(rng.normal(0,1,len(t)),[1400,6500],'bandpass')*.08*np.exp(-t*180)
    return np.tanh(x*1.4)*envelope(t,.001,.03)*.70

def tick(dur=.07,metal=1):
    t=timebase(dur);n=filt(rng.normal(0,1,len(t)),[2200,12000],'bandpass')
    r=.17*np.sin(2*np.pi*(3700*metal)*t)*np.exp(-t*95)
    return (n*.26*np.exp(-t*85)+r)*envelope(t,.001,.008)

def clap(dur=.24):
    t=timebase(dur);x=filt(rng.normal(0,1,len(t)),[850,9500],'bandpass')
    env=sum(np.exp(-np.maximum(t-o,0)*90)*(t>=o) for o in [0,.008,.019])*.22
    env+=np.exp(-t*24)*.12
    return x*env*envelope(t,.001,.025)

def bass(note,dur=.36):
    t=timebase(dur);f=hz(note)
    x=np.sin(2*np.pi*f*t)+.24*np.sin(2*np.pi*2*f*t)+.10*np.sin(2*np.pi*3*f*t)
    return np.tanh(x*1.25)*np.exp(-t*3.7)*envelope(t,.008,.055)*.23

def pad(notes,start,dur,gain=.11):
    t=timebase(dur);out=np.zeros((len(t),2))
    for j,n in enumerate(notes):
        for c in range(2):
            f=hz(n)*(1+(.00065 if c else -.00065))
            phase=2*np.pi*f*t + .018*np.sin(2*np.pi*(.12+j*.023)*t+j)
            a=(np.sin(phase)+.22*np.sin(phase*2+.3)+.08*np.sin(phase*3))* (1+.08*np.sin(2*np.pi*.17*t+j+c))
            out[:,c]+=a/(len(notes)**.65)
    out=filt(out,5000)
    env=envelope(t,min(.9,dur*.19),min(1.0,dur*.22))
    # Smooth shallow pulses leave the harmony continuous across cuts.
    pulse=.9+.1*np.cos(2*np.pi*(t+start)/.8)
    out*= (env*pulse)[:,None]
    put('music',out,start,gain,label='harmonic-field')

# Rigid order: dry near-center clock, one deliberately absent tick before rupture.
for i,t in enumerate(np.arange(.16,EVENTS['rulebreak']-.25,.4)):
    put('percussion',tick(.055,1),t,.37,0,label='grid-tick')
pad([50,57,62,69],.0,EVENTS['rulebreak']+.65,.026)
# Rupture: short resonant body and sprayed fragments, not a repeated transition swoosh.
put('material',tone(50,.75,.65),EVENTS['rulebreak'],.45,-.12,label='rulebreak-resonance')
put('material',kick(.30,46),EVENTS['rulebreak'],.38,label='rulebreak-contact')
for i in range(24):
    s=EVENTS['rulebreak']+.01+i*.017+rng.uniform(-.007,.007)
    put('material',tick(.035,float(rng.uniform(.75,1.35))),s,.21*(1-i/30),rng.uniform(-.8,.8),label=None)

# Harmonic exploration opens a dark minor color, becomes suspended, then brightens.
for notes,start,dur,g in [([50,57,60,64,69],W-.38,U-W+1.30,.095),
                         ([53,60,64,67,71],U-.20,C-U+1.30,.092),
                         ([48,55,62,67,69],C-.24,S-C+.90,.093),
                         ([46,53,60,65,69],S-.20,O-S+1.10,.080),
                         ([55,62,66,69,73],O-.25,P-O+1.25,.112),
                         ([57,64,67,71,74],P-.25,B-P+.95,.101),
                         ([50,57,62,66,69,76],Y-.30,DURATION-Y+.30,.105)]:
    pad(notes,start,dur,g)

# Authored groove: syncopation and omission, with a middle material-led passage.
for bar,start in enumerate(np.arange(W,B,1.6)):
    if S-.10<=start<O:continue
    for j,o in enumerate([0,.6,1.2] if bar%2==0 else [0,.8,1.4]):
        when=float(start+o)
        if when<B-.1:put('percussion',kick(),when,.50 if j==0 else .35,label='groove-kick')
    put('percussion',clap(),float(start+.8),.33,(-1)**bar*.12,label='half-time-clap')
    for j in range(8):
        if (bar+j)%5==0:continue
        when=float(start+.2*j+(.018 if j%2 else 0))
        if when<B-.12:put('percussion',tick(.045+(.025 if j%3==1 else 0),1+.02*(j-3)),when,.12+.075*(j%2),(-1)**j*.44)

# Bass uses phrase roots; sustained space replaces pulse in the shear passage.
for j,start in enumerate(np.arange(W,B-.4,.8)):
    if S-.25<start<O:continue
    note=38 if start<U else 41 if start<C else 36 if start<S else 43 if start<P else 45
    put('music',bass(note+(12 if j%5==4 else 0),.43),float(start),.86,0,label='bass-note')
    if j%3==1 and start+.53<B:put('music',bass(note,.23),float(start+.53),.48)

# Broken rising motif. Notes recur with a different register and phrase rhythm.
phrases=[(W,[62,69,65,74,72],[.12,.73,1.06,1.93,2.52]),
         (U,[69,76,72,77],[.16,.74,1.33,1.89]),
         (C,[67,74,69,79,76,74],[.13,.52,1.13,1.55,2.19,2.64]),
         (O,[74,78,81,85,81],[.11,.75,1.25,1.86,2.25]),
         (P,[76,83,79,86],[.15,.72,1.27,1.93])]
for start,notes,offsets in phrases:
    for j,(note,o) in enumerate(zip(notes,offsets)):
        put('music',tone(note,1.15,1.2),start+o,.13 if note<80 else .105,(-1)**j*.33,label='plucked-phrase')

# A continuous flowing spectral material bridges the dense representation changes.
# Grains are newly synthesized, never cut from source audio.
for j,s in enumerate(np.arange(C-.1,B-.4,.065)):
    density=.30 if s<S else 1.0 if s<O-.1 else .58
    if rng.random()>density:continue
    d=float(rng.uniform(.07,.19)); t=timebase(d)
    note=int(rng.choice([62,65,69,72,74,77,81]))
    f=hz(note)*rng.uniform(.994,1.006)
    chirp=f*t + .12*np.sin(2*np.pi*7*t)
    x=(np.sin(2*np.pi*chirp)+.35*np.sin(2*np.pi*chirp*2.01))*np.sin(np.pi*t/d)**2
    put('material',x,float(s+rng.uniform(0,.02)),.026*density,float(np.sin(s*2.0)),label=None)
# Shear has a moving textured body and changing periodic teeth.
shear_duration=O-S+.2
t=timebase(shear_duration);nz=filt(rng.normal(0,1,len(t)),[700,10000],'bandpass')
carrier=(.55+.45*np.sin(2*np.pi*(26*t+15*t*t)))
env=np.sin(np.pi*np.minimum(t/shear_duration,1))**1.8
x=nz*carrier*env*.082
stereo=np.column_stack([x,(np.roll(x,139)*.75+x*.25)])
put('material',stereo,S-.4,.55,label='shear-preparation-and-release')
# Quiet pullback: breath narrows and dissipates, providing space for the final gesture.
breath_duration=Y-B-.05
t=timebase(breath_duration);b=filt(rng.normal(0,1,len(t)),[350,3800],'bandpass')
b*=np.sin(np.pi*t/breath_duration)**2*.018
put('material',b,B-.05,.65,0,label='pullback-breath')
# Bold type: one focused low-mid strike, then a wide resolved harmonic afterimage.
put('percussion',kick(.42,49),Y,.65,label='type-impact')
put('material',tone(62,1.1,.65),Y,.15,label='type-body')
for j,note in enumerate([62,69,74,78,81]):
    put('music',tone(note,DURATION-R-.02,2.1),R+j*.004,.12 if j<3 else .085,(j-2)*.24,label='resolution-strike')

# Short early reflections plus a sparse diffuse field retain transient definition.
def space(stereo,wet=.16,tail=1.2):
    irn=round(tail*SR);rt=np.arange(irn)/SR
    diffuse=rng.normal(0,1,irn)*np.exp(-rt*6/tail)
    diffuse=filt(diffuse,5500)*.0025
    diffuse[:round(.028*SR)]=0
    for delay,g in [(.037,.18),(.061,.13),(.089,.10),(.127,.07),(.173,.04)]:
        diffuse[round(delay*SR)]+=g
    result=stereo.copy()
    for c in range(2):
        kernel=diffuse if c==0 else np.roll(diffuse,223)
        result[:,c]+=fftconvolve(stereo[:,c],kernel)[:N]*wet
    return result
stems['music']=space(stems['music'],.52,1.5)
stems['material']=space(stems['material'],.35,.8)
stems['percussion']=space(stems['percussion'],.13,.4)
# A brief opening ramp and exactly the last 0.6 s fade; no premature global fade.
master_env=np.ones(N);lead=int(.015*SR);master_env[:lead]=np.linspace(0,1,lead)
end=int(.6*SR);master_env[-end:]=np.cos(np.linspace(0,np.pi/2,end))**1.3
for name in stems:
    stems[name]=filt(stems[name],25,'highpass',2)*master_env[:,None]


def loudness(path):
    cmd=['ffmpeg','-hide_banner','-nostdin','-i',str(path),'-af','loudnorm=I=-14:TP=-1.8:LRA=9:print_format=json','-f','null','-']
    p=subprocess.run(cmd,capture_output=True,text=True,check=True)
    matches=re.findall(r'\{\s*"input_i".*?\}',p.stderr,re.S)
    if not matches:raise RuntimeError(p.stderr[-2000:])
    return json.loads(matches[-1])


def main():
    args=ARGS
    args.out.mkdir(parents=True,exist_ok=True)
    mix=sum(stems.values())
    # Gentle authored bus saturation before the meter, not a hard clip.
    mix=np.tanh(mix*1.10)/1.10
    peak=float(np.max(np.abs(mix)))
    if peak>.92:mix*=.92/peak
    for name,data in stems.items():wavfile.write(args.out/f'score-{name}.wav',SR,data.astype(np.float32))
    premaster=args.out/'score-premaster.wav';wavfile.write(premaster,SR,mix.astype(np.float32))
    first=loudness(premaster)
    af=('loudnorm=I=-14:TP=-1.8:LRA=9:linear=true:'
        f'measured_I={first["input_i"]}:measured_TP={first["input_tp"]}:'
        f'measured_LRA={first["input_lra"]}:measured_thresh={first["input_thresh"]}:'
        f'offset={first["target_offset"]}:print_format=json')
    target=args.out/'score.wav'
    p=subprocess.run(['ffmpeg','-y','-hide_banner','-nostdin','-loglevel','info','-i',str(premaster),'-af',af,'-ar',str(SR),'-c:a','pcm_s24le',str(target)],capture_output=True,text=True,check=True)
    second=loudness(target)
    rate,data=wavfile.read(target)
    floats=data.astype(np.float64)/(2**31 if data.dtype==np.int32 else 2**15)
    sections=[]
    for start,end,name in [(0,EVENTS['rulebreak'],'rigid'),(EVENTS['rulebreak'],W,'rupture'),(W,C,'warm-groove'),(C,S,'encodings'),(S,O,'shear'),(O,B,'organic'),(B,Y,'pullback'),(Y,R,'type'),(R,DURATION,'resolved-tail')]:
        a=floats[int(start*SR):int(end*SR)]
        sections.append({'name':name,'start':start,'end':end,'rms_dbfs':float(20*np.log10(np.sqrt(np.mean(a*a))+1e-12)),'sample_peak_dbfs':float(20*np.log10(np.max(np.abs(a))+1e-12))})
    report={'title':'TRY OTHERWISE — original procedural score','duration':len(data)/rate,'sample_rate':rate,'channels':data.shape[1],
            'originality':'All tones, transients, noise and grains synthesized in this source; no sampled music or reference audio.',
            'seed':SEED,'plan':str(args.plan),'events':plan_events,'picture_fps':PLAN['video']['fps'],
            'timing_basis':'Presentation seconds from the shared plan; audio is placed at 48 kHz sample precision without frame quantization.',
            'tempo_bpm':150,'musical_reading':'half-time; evolving syncopation',
            'tools':['Python','NumPy','SciPy','FFmpeg two-pass loudnorm'],
            'target':{'integrated_lufs':-14,'true_peak_dbtp':-1.8},'premaster_measurement':first,'final_measurement':second,
            'sample_peak_dbfs':float(20*np.log10(np.max(np.abs(floats))+1e-12)),
            'stereo_correlation':float(np.corrcoef(floats.T)[0,1]),
            'mono_rms_dbfs':float(20*np.log10(np.sqrt(np.mean(np.mean(floats,axis=1)**2))+1e-12)),
            'sections':sections,'cues':cues,
            'review':{'signal_measurement':'performed','complete_listening':'not-reviewed','small_speaker_listening':'not-reviewed','picture_alignment_playback':'not-reviewed'},
            'stem_note':'Three float WAV stems are pre-master and sum before bus saturation/normalization; score.py reproduces the mastering stage.'}
    (args.out/'score-report.json').write_text(json.dumps(report,indent=2))
    print(json.dumps({k:report[k] for k in ['duration','sample_rate','channels','final_measurement','sample_peak_dbfs','stereo_correlation','sections']},indent=2))
    if not -15<=float(second['input_i'])<=-13:raise RuntimeError('Integrated loudness outside project target')
    if float(second['input_tp'])>-1.5:raise RuntimeError('True peak outside project target')

if __name__=='__main__':main()
