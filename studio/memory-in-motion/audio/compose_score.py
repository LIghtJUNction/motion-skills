#!/usr/bin/env python3
"""Original 40-second score: WORKING SET / RAM, VRAM and swap.

144 BPM, 24 bars, D minor with open ninths. All sounds synthesized here.
No samples, licensed recordings, voices, or network dependencies.
Requires Python, numpy, scipy, and ffmpeg for delivery measurement.
"""
from pathlib import Path
import json, math, re, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import write

ROOT = Path(__file__).resolve().parent
PLAN_PATH = ROOT.parent / 'plan.json'
PLAN = json.loads(PLAN_PATH.read_text())
SR, DURATION, BPM = 48000, float(PLAN['video']['duration']), float(PLAN['music']['bpm'])
BEATS_PER_BAR = int(PLAN['music']['beats_per_bar'])
BARS = int(PLAN['music']['bars'])
BEAT = 60.0 / BPM
BAR = BEATS_PER_BAR * BEAT
PLAN_EVENTS = {event['id']: float(event['at']) for event in PLAN['events']}

def at(event_id):
    return PLAN_EVENTS[event_id]

def bar_at(event_id):
    value = at(event_id) / BAR
    if not math.isclose(value, round(value), abs_tol=1e-6):
        raise ValueError(f'{event_id} must fall on a bar for this arrangement')
    return round(value)

RAM_BAR = bar_at('ram')
VRAM_BAR = bar_at('vram')
SWAP_BAR = bar_at('swap')
PRESSURE_BAR = bar_at('pressure')
RESOLUTION_BAR = bar_at('resolution')
LAST_CHORD_BAR = bar_at('last-chord')
N = round(DURATION * SR)
RNG = np.random.default_rng(4800144)
tracks = {name: np.zeros((N, 2), dtype=np.float64)
          for name in ['drums', 'bass', 'harmony', 'motif', 'fx']}
cues = []


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def filt(x, cutoff, typ='lowpass', order=2):
    return sosfilt(butter(order, cutoff, btype=typ, fs=SR, output='sos'), x,
                   axis=0)


def times(seconds):
    return np.arange(round(seconds * SR), dtype=np.float64) / SR


def fade(x, attack=0.003, release=0.015):
    n = len(x)
    a, r = min(n, round(attack * SR)), min(n, round(release * SR))
    if a:
        x[:a] *= np.sin(np.linspace(0, np.pi/2, a)) ** 2
    if r:
        x[-r:] *= np.cos(np.linspace(0, np.pi/2, r)) ** 2
    return x


def put(track, t, sound, gain=1.0, pan=0.0):
    start = round(t * SR)
    if start >= N or start + len(sound) <= 0:
        return
    if start < 0:
        sound = sound[-start:]
        start = 0
    sound = sound[:N-start]
    if sound.ndim == 1:
        angle = (pan+1) * np.pi/4
        signal = sound[:, None] * np.array([np.cos(angle), np.sin(angle)])
    else:
        signal = sound
    tracks[track][start:start+len(sound)] += signal * gain


def cue(cue_id, event_id, role, description, offset=0.0):
    # An audio cue points to a visual-plan event; it does not create a new clock.
    time = at(event_id) + offset
    cues.append({'id': cue_id, 'event': event_id, 'time': round(time, 6),
                 'role': role, 'description': description,
                 'intentional_offset': round(offset, 6)})


def kick(weight=1.0):
    t = times(.42)
    phase = 2*np.pi*(48*t + (126-48)*.027*(1-np.exp(-t/.027)))
    body = np.sin(phase) * np.exp(-t*10.7)
    transient = filt(RNG.normal(0,1,len(t)), 3800, 'highpass')
    transient *= .08*np.exp(-t*320)
    x = np.tanh(1.65*(body + transient))/1.65
    return fade(x*weight, .0007, .03)


def snare(soft=False):
    t = times(.24)
    noise = filt(filt(RNG.normal(0,1,len(t)), 1050, 'highpass'), 8200)
    body = (np.sin(2*np.pi*188*t)+.34*np.sin(2*np.pi*327*t))
    body *= np.exp(-t*29)
    clap = np.exp(-t*41)
    for q, g in [(0.012,.36),(.026,.22)]:
        clap += np.where(t>=q, g*np.exp(-np.maximum(t-q,0)*55), 0)
    x = .31*body + .42*noise*clap
    if soft:
        x = filt(x, 5000)
    return fade(x, .001, .035)


def hat(opened=False):
    duration = .19 if opened else .055
    t = times(duration)
    n = RNG.normal(0,1,len(t))
    metallic = sum(np.sin(2*np.pi*f*t) for f in [7303,8817,11513,12809])/4
    n = filt(n*.8 + metallic*.25, 6700, 'highpass')
    return fade(n*np.exp(-t*(20 if opened else 85)),.001,.01)


def rim(pitch=1270):
    t=times(.072)
    x=(np.sin(2*np.pi*pitch*t)+.42*np.sin(2*np.pi*pitch*1.67*t))
    x*=np.exp(-t*90)
    return fade(x,.0005,.014)


def bass(midi, duration=.28, bright=.7):
    t=times(duration+.1)
    f=hz(midi)
    x = np.sin(2*np.pi*f*t)
    x += .19*np.sin(2*np.pi*f*2*t+.18)*bright
    x += .09*np.sin(2*np.pi*f*3*t+.33)*bright
    x = np.tanh(x*1.15)/1.15
    x *= np.minimum(1,t/.009) * np.exp(-t*2.5)
    r=round(.11*SR)
    x[-r:] *= np.cos(np.linspace(0,np.pi/2,r))**2
    return x


def pluck(midi, length=.72, glass=.30):
    t=times(length)
    f=hz(midi)
    bend=.0009*np.sin(2*np.pi*.7*t)
    a=2*np.pi*f*(t+bend*t)
    x=np.sin(a + glass*np.sin(a*2.002)*np.exp(-t*9))
    x+=.19*np.sin(a*2.001+.1)*np.exp(-t*7)
    x+=.07*np.sin(a*3.997)*np.exp(-t*12)
    x*=np.exp(-t*7.3)
    return fade(x,.004,.07)


def pad(notes, duration, brightness=1.0):
    t=times(duration)
    stereo=np.zeros((len(t),2))
    for j,midi in enumerate(notes):
        f=hz(midi)
        for channel, detune in [(0,-.0013),(1,.0015)]:
            phase=2*np.pi*f*(1+detune)*t
            tone=np.sin(phase+.04*np.sin(2*np.pi*.35*t))
            tone+=.23*np.sin(2*phase+.3)*brightness
            tone+=.10*np.sin(3*phase+.6)*brightness
            tone+=.05*np.sin(5*phase+1.2)*brightness
            stereo[:,channel]+=tone
    stereo/=len(notes)
    envelope=(1-np.exp(-t*12))*np.exp(-t*.19)
    r=min(round(.65*SR),len(t))
    envelope[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2
    return stereo*envelope[:,None]


def sweep(duration=.5, reverse=False, soft=False):
    t=times(duration)
    n=RNG.normal(0,1,len(t))
    n=filt(filt(n, 650, 'highpass'), 5500 if soft else 10500)
    env=np.sin(np.pi*np.minimum(t/duration,1))**2
    flutter=.7+.3*np.sin(2*np.pi*(19*t+13*t*t))
    x=n*env*flutter
    x=fade(x,.025,.07)
    return x[::-1] if reverse else x


def impact(midi=38, duration=.85):
    t=times(duration)
    x=np.sin(2*np.pi*hz(midi)*t)*np.exp(-t*9)
    x+=.2*np.sin(2*np.pi*hz(midi+12)*t)*np.exp(-t*15)
    x+=filt(RNG.normal(0,1,len(t)), 1400)*np.exp(-t*22)*.18
    return fade(x,.001,.12)


def tape_lag(duration=1.1):
    t=times(duration)
    # A glassy data texture descends, dwells, and returns. It is illustrative.
    phase=2*np.pi*(600*t - 210*t*t + 70*t**3)
    x=np.sin(phase)*.13 + np.sin(phase*1.497)*.08
    n=filt(RNG.normal(0,1,len(t)), 2300)
    flutter=.5+.5*np.sin(2*np.pi*(13*t+9*t*t))**8
    x=(x+n*.22)*flutter*np.sin(np.pi*t/duration)**2
    return fade(x,.03,.2)


def delay(track, spacing, wet, repetitions=3):
    original=tracks[track].copy()
    for k in range(1,repetitions+1):
        shift=round(spacing*k*SR)
        if shift>=N:break
        delayed=filt(original[:N-shift], 4900/(1+.25*k))
        if k%2:
            delayed=delayed[:,::-1]
        tracks[track][shift:]+=delayed*wet**k


# The film's shared plan owns section timing. Musical notes use its BPM grid.
sections=[
 ('origin','A single data tile reveals several material states.'),
 ('ram','Ordered short attacks and a responsive working-set groove.'),
 ('vram','Wide harmonies and simultaneous bright detail open the image.'),
 ('swap','Kick withdraws; delayed, filtered note responses carry waiting.'),
 ('pressure','The main groove returns with denser, controlled subdivisions.'),
 ('resolution','Layers withdraw and a final open chord completes its tail.')
]
for event_id, description in sections:
    cue('section-'+event_id,event_id,'section',description)

# Harmonic roots and voicings; held upper ninths preserve a coherent identity.
voicings=[([50,57,60,64,69],38),([46,53,57,60,65],34),
          ([48,55,59,62,67],36),([43,50,57,62,65],31)]
for bar in range(BARS):
    t0=bar*BAR
    chord_index=([0,0,1,1,2,3][(bar//2)%6])
    notes, root=voicings[chord_index]
    if bar>=RESOLUTION_BAR: notes,root=voicings[0]
    gain=.19 if bar<RAM_BAR else .17
    if VRAM_BAR<=bar<SWAP_BAR:gain=.27
    if SWAP_BAR<=bar<PRESSURE_BAR:gain=.14
    if PRESSURE_BAR<=bar<RESOLUTION_BAR:gain=.23
    if bar==RESOLUTION_BAR:gain=.29
    if bar==LAST_CHORD_BAR:
        put('harmony',t0,pad([50,57,60,64,69,74],DURATION-t0,.75),.32)
        continue
    put('harmony',t0,pad(notes,BAR+.6,.6 if SWAP_BAR<=bar<PRESSURE_BAR else 1),gain)
    if bar in [0,1,RESOLUTION_BAR] or SWAP_BAR<=bar<PRESSURE_BAR:
        # A restrained bass pulse leaves room for the conceptual slowdown.
        positions=[0,2.5] if bar not in [0,RESOLUTION_BAR] else [0]
        for b in positions:
            put('bass',t0+b*BEAT,bass(root,.52,.4),.25 if bar<RAM_BAR else .31)
    else:
        positions=[0,.75,1.5,2.75,3.5]
        if bar%2:positions=[0,1.25,2,3.25]
        for i,b in enumerate(positions):
            note=root + (12 if i==len(positions)-1 and bar%2 else 0)
            put('bass',t0+b*BEAT,bass(note,.22 if b%1 else .30),.36)

# Drums: a tight syncopated half-time backbeat with ghost notes, not 4/4 thumps.
for bar in range(BARS):
    t0=bar*BAR
    if bar<RAM_BAR:
        for b in ([0,2.75] if bar==0 else [0,1.5,3]):
            put('drums',t0+b*BEAT,rim(890+bar*210),.065,(-1)**bar*.25)
        if bar==1:
            for b in [2.5,3,3.5,3.75]:put('drums',t0+b*BEAT,hat(),.034)
        continue
    if SWAP_BAR<=bar<PRESSURE_BAR:
        for b in [0,1.5,2.75]:
            put('drums',t0+b*BEAT,rim(790),.040,(-1)**int(b*2)*.25)
        for b in [1,3]:put('drums',t0+b*BEAT,snare(True),.075)
        if bar==PRESSURE_BAR-1:
            for i,b in enumerate([2.5,2.75,3,3.25,3.5,3.75]):
                put('drums',t0+b*BEAT,hat(),.035+i*.008,(-1)**i*.2)
        continue
    if bar>=RESOLUTION_BAR:
        if bar==RESOLUTION_BAR:
            put('drums',t0,kick(),.49)
            put('drums',t0+2*BEAT,snare(True),.11)
            put('drums',t0+2.5*BEAT,hat(True),.045)
        continue
    kick_positions=[0,1.5,2.75] if bar%2==0 else [0,.75,2.5,3.5]
    if PRESSURE_BAR<=bar<RESOLUTION_BAR:kick_positions=[0,.75,1.75,2.5,3.25]
    for b in kick_positions:
        put('drums',t0+b*BEAT,kick(),.50 if b in [0,2.5] else .43)
    for b in [1,3]:
        put('drums',t0+b*BEAT,snare(),.34 if b==3 else .29)
    if bar%2:
        put('drums',t0+2.75*BEAT,snare(True),.052,-.19)
    for i,b in enumerate(np.arange(0,4,.5)):
        # Tiny alternate shifts lend the subdivisions a human-feeling swing.
        shift=.012 if i%2 else 0
        put('drums',t0+b*BEAT+shift,hat(opened=(i==7 and bar%2==1)),
            .040 if i%2 else .061,(-1)**i*.23)
    if bar in [5,9,11,18,20,21]:
        for i,b in enumerate([2.75,3.25,3.5,3.75]):
            put('drums',t0+b*BEAT,rim(1350+i*110),.028+i*.008,(-1)**i*.4)

# Original short motif: the same pitch identity changes articulation/placement.
motifs=[[(0,74),(.75,76),(1.5,69),(2.5,72),(3.25,77)],
        [(0,74),(1.25,81),(2,77),(2.75,76),(3.5,72)],
        [(.5,76),(1.5,79),(2.25,74),(3.25,72)],
        [(0,69),(.75,74),(1.75,77),(2.5,76),(3.5,74)]]
for bar in range(BARS):
    t0=bar*BAR
    if bar==0: sequence=[(.5,74),(2.75,69)]
    elif bar==1:sequence=[(0,72),(1.75,76),(3.5,74)]
    elif bar==LAST_CHORD_BAR:sequence=[(0,74)]
    elif bar==RESOLUTION_BAR:sequence=[(0,77),(1.5,76),(3,74)]
    else:sequence=motifs[(bar-2)%4]
    for i,(b,note) in enumerate(sequence):
        offset=0
        level=.13
        glass=.23
        duration=.70
        if VRAM_BAR<=bar<SWAP_BAR:level=.16;glass=.38
        if SWAP_BAR<=bar<PRESSURE_BAR:
            offset=(.18+.025*i) if bar<PRESSURE_BAR-1 else .22*(1-i/max(1,len(sequence)))
            level=.083;duration=1.15;glass=.12
        if bar>=RESOLUTION_BAR:level=.12;duration=1.2
        x=pluck(note,duration,glass)
        if SWAP_BAR<=bar<PRESSURE_BAR:x=filt(x,1800)
        put('motif',t0+b*BEAT+offset,x,level,math.sin(i*2.6+bar)*.37)
        if VRAM_BAR<=bar<SWAP_BAR and i in [0,3]:
            put('motif',t0+b*BEAT,pluck(note+12,.7,.08),.038,-.32)
        if PRESSURE_BAR<=bar<RESOLUTION_BAR and i==2:
            put('motif',t0+(b+.25)*BEAT,pluck(note+7,.28,.45),.057,.42)

# Illustrative action sounds resolve every semantic anchor from the visual plan.
put('fx',at('origin'),impact(38,.7),.30)
cue('tile-first-contact','origin','contact','One short, low tactile onset.')
for i,beat_offset in enumerate([1,2,3,5,7]):
    offset=beat_offset*BEAT
    put('fx',at('origin')+offset,rim(1800+i*120),.045,(-1)**i*.38)
    cue('tile-material-'+str(i),'origin','contact','A light material-switch tick.',offset)
for event_id in ['ram','vram','pressure','resolution']:
    put('fx',at(event_id),impact(50 if event_id=='vram' else 38,.9),.23)
for event_id, desc in [
    ('ram','Compact clipped landing, rapid working-set response.'),
    ('vram','A wide harmonic bloom as parallel strands become an image.'),
    ('pressure','Low impact marks the groove and busy working-set return.'),
    ('resolution','The score thins after one final contact.')]:
    cue('contact-'+event_id,event_id,'contact',desc)
anticipation=1.2*BEAT
put('fx',at('vram')-anticipation,sweep(anticipation,soft=True),.065,-.3)
cue('vram-anticipation','vram','anticipation','Filtered air anticipates the image opening.',-anticipation)
for j,beat_offset in enumerate([6,12,18]):
    offset=beat_offset*BEAT
    put('fx',at('vram')+offset,pluck(86+j*2,1.1,.1),.055,(-1)**j*.45)
    cue('vram-detail-'+str(j),'vram','response','Small harmonic detail in the widened image.',offset)
for j,(event_id,beat_offset) in enumerate([('swap',0),('swap',4),('retrieval',0),('swap',12)]):
    offset=beat_offset*BEAT
    put('fx',at(event_id)+offset,tape_lag(.9+(.1 if j<3 else 0)),.14,(-1)**j*.3)
    cue('swap-page-'+str(j),event_id,'response','A delayed glass/paper texture exposes storage latency.',offset)
# The selected page separates at retrieval; its short tactile anchor meets that frame.
put('fx',at('retrieval'),rim(1190),.052,-.16)
cue('retrieval','retrieval','contact','Selected page separates from the archive at the shared event.')
# The delayed page reaches the current target at catchup; this replaces the old free-running cue.
put('fx',at('catchup'),rim(1510),.064,.12)
put('fx',at('catchup'),impact(50,.30),.09)
cue('catchup','catchup','contact','The delayed page catches its target at the shared event.')
anticipation=1.64*BEAT
put('fx',at('pressure')-anticipation,sweep(anticipation,soft=True),.08,.25)
cue('pressure-anticipation','pressure','anticipation','A brief rise reaches the pressure cut.',-anticipation)
for j,beat_offset in enumerate([2,5,8,11,14,17]):
    offset=beat_offset*BEAT
    put('fx',at('pressure')+offset,rim(1650+j*40),.055,(-1)**j*.28)
    cue('pressure-detail-'+str(j),'pressure','contact','A restrained short accent in the high-density montage.',offset)
cue('last-chord','last-chord','tail','The final open ninth decays to the film ending.')

# Space is deliberately concentrated in harmony and motif; kick/sub stay centered.
delay('motif',BEAT*.75,.26,4)
delay('fx',BEAT*.5,.16,3)
for track in ['harmony','motif']:
    original=tracks[track].copy()
    for sec,level in [(.031,.055),(.053,.041),(.089,.029),(.137,.022)]:
        shift=round(sec*SR)
        tracks[track][shift:]+=filt(original[:-shift,::-1],4100)*level

# Short gain envelopes create room for the kick without a conspicuous pump.
duck=np.ones(N)
for bar in list(range(RAM_BAR,SWAP_BAR))+list(range(PRESSURE_BAR,RESOLUTION_BAR)):
    for b in [0,1.5,2.75]:
        start=round((bar*BAR+b*BEAT)*SR)
        t=times(.22)
        end=min(start+len(t),N)
        duck[start:end]*=1-.20*np.exp(-t[:end-start]*21)
for track in ['harmony','motif']: tracks[track]*=duck[:,None]

music=tracks['drums']+tracks['bass']+tracks['harmony']+tracks['motif']
effects=tracks['fx']
ending=np.ones(N)
end_start=round((DURATION-.82)*SR)
ending[end_start:]=np.cos(np.linspace(0,np.pi/2,N-end_start))**2
opening=np.ones(N);opening[:240]=np.linspace(0,1,240)
music*=ending[:,None]*opening[:,None]
effects*=ending[:,None]*opening[:,None]
mix=music+effects
# Remove subaudible DC/rumbly content; keep the body of the musical low end.
music=filt(music,25,'highpass')
effects=filt(effects,35,'highpass')
mix=music+effects


def wav(name, data):
    write(ROOT/name,SR,(np.clip(data,-1,1)*32767).astype(np.int16))


def measure(path):
    cmd=['ffmpeg','-hide_banner','-nostats','-i',str(path),'-af',
         'loudnorm=I=-15:TP=-1.4:LRA=9:print_format=json','-f','null','-']
    p=subprocess.run(cmd,capture_output=True,text=True,check=True)
    matches=re.findall(r'\{\s*"input_i".*?\}',p.stderr,re.S)
    return json.loads(matches[-1])


raw_peak=float(np.max(np.abs(mix)))
raw_gain=min(1.0,.86/max(raw_peak,1e-9))
wav('_measure.wav',mix*raw_gain)
initial=measure(ROOT/'_measure.wav')
target_gain_db=min(-15-float(initial['input_i']),-1.4-float(initial['input_tp']))
gain=raw_gain*10**(target_gain_db/20)
wav('music.wav',music*gain)
wav('sfx.wav',effects*gain)
wav('score.wav',mix*gain)
final=measure(ROOT/'score.wav')
(ROOT/'_measure.wav').unlink()
manifest={
 'title':'WORKING SET — original memory-film score',
 'duration':DURATION,'sample_rate':SR,'channels':2,'bpm':BPM,
 'beat_seconds':BEAT,'bar_seconds':BAR,'bars':BARS,
 'plan':'../plan.json','event_source':'plan.events',
 'license':'Original synthesized score and effects created for this film; no external samples.',
 'palette':['warm ninth-chord ensemble','rounded sub bass','soft glass pluck',
            'tight synthetic kick/snare','restrained metallic ticks','delayed storage texture'],
 'events':PLAN['events'],
 'cues':sorted(cues,key=lambda x:(x['time'],x['id'])),
 'stems':{'music':'music.wav','sfx':'sfx.wav','mix':'score.wav'},
 'mix':{'target_integrated_lufs':-15,'true_peak_ceiling_db':-1.4,
        'common_gain_db':round(20*math.log10(gain),4),'limiter':'none; common static gain preserves stem sum'},
 'review':{'signal_measurements':'performed','listening':'pending; audio perception unavailable in this worker',
           'picture_alignment':'events supplied to visual author; encoded-film review required'}
}
(ROOT/'cues.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
mono=np.mean(mix,axis=1)
stereo_rms=math.sqrt(float(np.mean(mix**2)))
mono_rms=math.sqrt(float(np.mean(mono**2)))
report={'score':final,'duration_seconds':DURATION,'samples':N,
        'sample_rate':SR,'channels':2,
        'sample_peak_dbfs':20*math.log10(max(float(np.max(np.abs(mix*gain))),1e-12)),
        'stereo_correlation':float(np.corrcoef(mix.T)[0,1]),
        'mono_fold_down_db_relative_to_stereo_rms':20*math.log10(mono_rms/stereo_rms),
        'first_sample':(mix[0]*gain).tolist(),'last_sample':(mix[-1]*gain).tolist(),
        'original_synthesis':True,
        'listening_status':'not performed; no listening capability available to this worker'}
(ROOT/'audio-report.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
