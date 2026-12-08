#!/usr/bin/env python3
"""PRINT / metamorph — original 36 s electronic picture score.

Deterministic procedural composition and synthesis; no sampled or downloaded audio.
Requires Python 3, NumPy, SciPy and FFmpeg. Run from any directory:
  python compose.py
Outputs score-events.json, print-metamorph-score.wav and signal-metrics.json.
All picture anchors live in WORLD_CUES. Output is 48 kHz stereo PCM24.
The source is an original composition, not a reconstruction of any reference track.
"""
from pathlib import Path
import json, math, re, subprocess, tempfile
import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
SR = 48000
DURATION = 36.0
N = round(SR * DURATION)
SEED = 271828
RNG = np.random.default_rng(SEED)
TARGET_I = -15.5
TARGET_TP = -1.85
EVENTS = []
WORLD_CUES = [
    (0.0, 'pressure'), (2.6, 'ink'), (4.5, 'chrome'),
    (6.5, 'lime'), (8.0, 'euler'), (9.8, 'coral'),
    (11.4, 'lacquer'), (13.4, 'fold'), (15.0, 'raster'),
    (17.0, 'bezier'), (19.0, 'x86_64'), (19.9, 'x86_32'),
    (20.8, 'aarch64'), (21.7, 'armv7'), (22.6, 'riscv'),
    (23.5, 'mips_spim'), (24.4, 'wat'), (28.4, 'reprises'),
    (32.2, 'output'), (34.4, 'tail'), (36.0, 'end')]
REPRISE_CUTS = [28.4, 29.08, 29.62, 30.08, 30.48, 30.82, 31.12, 31.4]


def world_at(t):
    return next(name for at, name in reversed(WORLD_CUES) if at <= t)


def ev(kind, t, dur, gain, note=None, pan=0.0, bus=None, **kw):
    e = {'instrument': kind, 'time': round(float(t), 6),
         'duration': round(float(dur), 6), 'gain': float(gain),
         'pan': float(pan), 'world': world_at(t),
         'bus': bus or ('bass' if kind == 'bass' else
                        'drums' if kind in ('kick', 'snare', 'hat', 'tick') else
                        'fx' if kind in ('pressure', 'sweep', 'impact', 'print_click') else 'tonal')}
    if note is not None:
        e['note'] = note
    e.update(kw)
    EVENTS.append(e)


def cue(t, kind='impact', gain=.21, pan=0.0, tone=0):
    ev(kind, t, .34 if kind == 'impact' else .13, gain, pan=pan, tone=tone)


def groove(start, end, root, energy=.7, mode='tight'):
    """Authored two-beat syncopation, restarted at a picture world boundary."""
    eight = .2
    bass_pattern = [0, None, 0, 7, 0, None, 10, 7]
    if mode == 'chop':
        bass_pattern = [0, 0, None, 12, 0, 7, None, 10]
    elif mode == 'metal':
        bass_pattern = [0, None, None, 7, 0, None, None, 10]
    elif mode == 'raster':
        bass_pattern = [0, None, 7, 0, None, 10, 7, 12]
    count = int(math.ceil((end - start) / eight))
    for k in range(count):
        t = start + k * eight
        if t >= end - .035:
            continue
        j = k % 8
        swing = .012 if j % 2 else 0
        if j in (0, 3, 4) or (mode == 'chop' and j == 7):
            ev('kick', t, .30, .40 * energy)
        if j in (2, 6):
            ev('snare', t, .19, .19 * energy, pan=-.03 if j == 2 else .03)
        if j % 2 or mode in ('chop', 'raster'):
            ev('hat', t + swing, .055, (.070 if j % 2 else .045) * energy,
               pan=-.26 if j % 2 else .26, shade=mode)
        offset = bass_pattern[j]
        if offset is not None:
            dur = min(.30 if j in (0, 4) else .15, end - t)
            ev('bass', t + .012, dur, .34 * energy, note=root + offset,
               grit=.36 if mode in ('chop', 'raster') else .23)
        if mode == 'raster' and j in (1, 4, 7):
            ev('tick', t + .1, .035, .055 * energy,
               note=81 + j, pan=(-.5 if j % 2 else .5))


def motif(start, notes=(62, 69, 72, 65, 62), spacing=.32,
          gain=.12, tone='glass', dur=.34):
    for k, note in enumerate(notes):
        ev('pluck', start + k * spacing, dur, gain * (1.0 if k in (0, 4) else .78),
           note=note, pan=[-.24, .25, -.08, .22, 0][k % 5], tone=tone)


def pad(t, dur, notes, gain=.08, color='warm'):
    ev('pad', t, dur, gain, note=notes, color=color)


def compose():
    # The five-note identity, D-A-C-F-D, appears in multiple timbres.
    # Pressure: a coherent rising texture with a last-moment vacuum, not a noise bed.
    ev('pressure', 0.0, 2.60, .27)
    pad(.05, 2.48, [38, 45, 50, 57], .085, 'dark')
    motif(.22, (50, 57, 60, 53, 50), .43, .048, 'muted', .29)
    for t, g in [(1.30,.035),(1.70,.04),(2.0,.045),(2.2,.052),(2.4,.06),(2.50,.065)]:
        ev('tick', t, .035, g, note=81, pan=-.30 if int(t*10)%2 else .30)

    # Paper: dry punch, tiny printing mechanism, direct motif.
    cue(2.60, gain=.27)
    ev('print_click', 2.60, .115, .19)
    groove(2.60, 4.50, 38, .88, 'tight')
    motif(2.80, gain=.105, spacing=.30, tone='dry', dur=.24)
    pad(2.60, 1.85, [50, 53, 57, 60], .062)
    for t in (3.06, 3.51, 3.96):
        ev('print_click', t, .07, .056, pan=.18)

    # Chrome: clean metallic resonances and a wide reflection gesture.
    cue(4.50, gain=.19, tone=1)
    groove(4.50, 6.50, 38, .69, 'metal')
    for k, note in enumerate((62,69,72,65,62)):
        ev('metal', 4.57+k*.36, .54, .085, note=note, pan=(-.6+k*.3))
    ev('sweep', 4.75, 1.20, .05, pan=-.5, direction=1)
    pad(4.55, 1.90, [50,57,60,64], .058, 'glass')

    # Lime: short envelopes, brighter subdivisions, springy bass.
    cue(6.50, gain=.23)
    groove(6.50, 8.0, 38, .96, 'chop')
    for k, note in enumerate((74,81,84,77,74,81)):
        ev('pluck', 6.50+k*.25, .16, .085, note=note,
           pan=(-.4 if k%2 else .4), tone='rubber')

    # Euler: audible negative space, one circular pitched gesture.
    cue(8.0, gain=.105, tone=2)
    pad(8.0, 1.80, [46,53,57,62], .105, 'glass')
    ev('bass', 8.03, 1.18, .20, note=34, grit=.05)
    motif(8.05, (62,65,69,72,74), .33, .115, 'glass', .44)
    ev('glide', 8.05, 1.60, .045, note=[62,74], pan=.55, curve='circle')
    ev('hat', 9.42, .06, .035, pan=-.2)

    # Coral: deliberate stuttering of an established harmonic identity.
    cue(9.80, gain=.24)
    groove(9.80, 11.40, 41, .95, 'chop')
    for k, note in enumerate((65,72,76,69,65,72,69,65)):
        ev('pluck', 9.80+k*.20, .12, .078, note=note,
           pan=(-.35 if k%2 else .35), tone='dry')
    pad(9.80, 1.60, [53,57,60,64], .045)

    # Lacquer: slightly warmer, more sustained low-mid body.
    cue(11.40, gain=.21, tone=3)
    groove(11.40, 13.40, 41, .84, 'tight')
    pad(11.40, 2.0, [53,57,60,64], .085)
    motif(11.60, (65,72,76,69,65), .32, .10, 'warm', .42)
    ev('glide', 12.75, .59, .055, note=[53,57], pan=.3, curve='smooth')

    # Fold: restrained foil/paper transients and one folding breath.
    cue(13.40, gain=.12, tone=2)
    ev('sweep', 13.40, 1.24, .09, direction=-1)
    pad(13.40, 1.60, [48,55,62,64], .07, 'dark')
    ev('bass', 13.42, .55, .22, note=36, grit=.08)
    for t, note, p in [(13.58,67,-.5),(14.02,74,.5),(14.48,72,0)]:
        ev('pluck', t, .32, .073, note=note, pan=p, tone='muted')
        ev('tick', t, .05, .038, note=91, pan=-p)

    # Raster: a sequenced image, precise but still tonal.
    cue(15.0, gain=.24, tone=1)
    groove(15.0, 17.0, 36, .92, 'raster')
    for k, note in enumerate((67,74,76,72,67,74,72,67,64,62)):
        ev('pluck', 15.0+k*.20, .13, .076, note=note,
           pan=-.55+k/9*1.1, tone='digital')
    pad(15.0, 2.0, [48,55,60,62], .048, 'glass')

    # Bezier: a continuous glide provides the opposite articulation to raster.
    cue(17.0, gain=.11, tone=2)
    pad(17.0, 2.0, [46,53,57,62], .10)
    ev('bass', 17.04, 1.25, .21, note=34, grit=.08)
    ev('glide', 17.05, 1.77, .105, note=[62,69], pan=-.4, curve='bezier')
    motif(17.12, (62,65,69,65,62), .35, .062, 'glass', .5)
    ev('sweep', 18.46, .49, .065, direction=1)

    # Six assembly worlds: .9-second phrases have a common contour but distinct registers.
    roots = [38,38,41,36,34,33]
    modes = ['dry','digital','warm','rubber','glass','metal']
    for arch, (at, root, mode) in enumerate(zip([19.0,19.9,20.8,21.7,22.6,23.5],roots,modes)):
        cue(at, gain=.20+arch*.006, tone=arch%4)
        ev('kick', at, .27, .40)
        ev('bass', at+.014, .32, .31, note=root, grit=.38)
        ev('kick', at+.45, .27, .29)
        ev('snare', at+.45, .17, .17, pan=.04)
        ev('bass', at+.465, .22, .25, note=root+7, grit=.42)
        for j in range(4):
            t=at+.1125+j*.225
            ev('hat',t,.05,.062,pan=-.25 if j%2 else .25)
            ev('pluck',t,.12,.068,note=root+24+[0,7,10,12][j],
               pan=-.35+j*.23,tone=mode)
        for j in (1,3,5):
            ev('tick',at+j*.1125,.028,.038,note=84+arch,pan=.5 if j%3 else -.5)
        if arch in (1,3,5):
            ev('snare',at+.7875,.085,.047,pan=-.2)
    # Dominant tension in the last architecture is brief and deliberately resolves to D.
    pad(23.5,.90,[45,52,57,61],.052,'dark')

    # WAT: module -> ordered bytes -> two arguments -> host call -> visible output.
    cue(24.4, gain=.15, tone=2)
    pad(24.4,3.80,[50,57,60,64],.088,'glass')
    ev('bass',24.43,.90,.25,note=38,grit=.08)
    ev('metal',24.54,.80,.07,note=62,pan=-.4)
    ev('metal',24.98,.62,.055,note=69,pan=.4)
    byte_values=['70','72','69','6e','74','0a']
    for j,note in enumerate([62,65,69,72,69,62]):
        ev('pluck',25.58+j*(1.45/6),.26,.102,note=note,
           pan=-.58+j*.232,tone='digital',byte=byte_values[j])
        ev('tick',25.58+j*(1.45/6),.028,.04,note=90,pan=-.58+j*.232)
    ev('pluck',25.58,.28,.085,note=57,pan=-.4,tone='dry',semantic='argument_0')
    ev('pluck',25.58,.28,.085,note=69,pan=.4,tone='dry',semantic='argument_6')
    ev('kick',27.03,.30,.35)
    ev('print_click',27.03,.12,.15,semantic='call_print')
    ev('bass',27.05,.94,.30,note=38,grit=.20)
    ev('pluck',27.89,.45,.13,note=74,pan=0,tone='glass',semantic='output_complete')
    ev('sweep',28.05,.30,.055,direction=1)

    # Reprises: established motif, increasingly short cells, no new musical idea.
    groove(28.4,32.2,38,1.0,'chop')
    seq=[62,69,72,65,62,69,72,77]
    tones=['dry','metal','rubber','glass','warm','digital','muted','glass']
    for k,(t,note,tone) in enumerate(zip(REPRISE_CUTS,seq,tones)):
        cue(t,gain=.17+(k/7)*.045,tone=k%4)
        ev('pluck',t+.015,.25 if k<5 else .18,.11,note=note,
           pan=(-.3 if k%2 else .3),tone=tone)
    for j in range(16):
        t=30.60+j*.10
        if t<32.18:
            ev('hat',t,.035,.030+j*.0012,pan=-.35 if j%2 else .35)
    pad(28.40,.90,[50,53,57,60],.055)
    pad(29.30,.90,[48,52,55,62],.055)
    pad(30.20,.90,[46,53,57,62],.060)
    pad(31.10,1.06,[45,52,57,61],.067)
    ev('sweep',31.85,.30,.070,direction=1)

    # Output: tonic release. Musical notes finish with the visible settle at 34.4.
    cue(32.20,gain=.26,tone=3)
    ev('kick',32.20,.36,.43)
    ev('print_click',32.20,.12,.17)
    ev('bass',32.22,1.55,.34,note=38,grit=.09)
    pad(32.20,3.74,[50,53,57,60,64],.115,'warm')
    motif(32.30,(74,81,77,69,74),.42,.125,'glass',.65)
    ev('metal',34.40,1.48,.050,note=86,pan=0,semantic='settled_output_tail')

    EVENTS.sort(key=lambda e:(e['time'],e['instrument']))
    return {'title':'PRINT / metamorph', 'duration_seconds':DURATION,
            'sample_rate':SR,'channels':2,'seed':SEED,
            'composition':'Original procedural electronic picture score; no borrowed samples.',
            'motif_midi':[62,69,72,65,62],
            'tonal_center':'D minor; D-A-C-F-D motif; brief A major dominant before output',
            'tempo_note':'150 BPM eighth-note language motifs; assembly phrases use .225 s subdivisions; picture cue accents are exact.',
            'world_cues':[{'time':t,'world':n} for t,n in WORLD_CUES],
            'reprise_accents':REPRISE_CUTS,
            'wat_visual_cues':{'module':24.4,'arguments_and_memory':25.58,'call':27.03,'output_complete':27.89},
            'picture_timing_revision':'Aligned to actual scene.mjs world and WAT phases, 2026-12-09',
            'loudness_target':{'integrated_lufs':TARGET_I,'true_peak_dbtp_max':TARGET_TP},
            'events':EVENTS}


def hz(note):
    return 440.0*2.0**((float(note)-69.0)/12.0)


def fade_env(n, attack=.004, release=.04):
    e=np.ones(n,dtype=np.float64)
    a=min(n,max(1,int(attack*SR))); r=min(n,max(1,int(release*SR)))
    e[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2
    e[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2
    return e


def filt(x, lo=None, hi=None, order=2):
    if lo and hi:
        sos=signal.butter(order,[lo,hi],btype='bandpass',fs=SR,output='sos')
    else:
        sos=signal.butter(order,lo or hi,btype='highpass' if lo else 'lowpass',fs=SR,output='sos')
    return signal.sosfilt(sos,x)


def synth(e):
    n=max(4,round(e['duration']*SR)); t=np.arange(n)/SR
    kind=e['instrument']; note=e.get('note',62)
    if kind=='kick':
        # Continuous integrated exponential pitch, short click, controlled sub tail.
        phase=2*np.pi*(46*t+114*.023*(1-np.exp(-t/.023)))
        env=(1-np.exp(-t/.0009))*np.exp(-t/.093)*fade_env(n,.0003,.035)
        body=np.sin(phase)*env
        click=filt(RNG.standard_normal(n),hi=9000,lo=1800)*np.exp(-t/.0035)
        return np.tanh(1.45*(body+.075*click))/1.45
    if kind=='snare':
        noise=filt(RNG.standard_normal(n),lo=1200,hi=7600)
        env=np.exp(-t/.045)*(1-np.exp(-t/.0015))
        clap=np.exp(-np.maximum(t-.008,0)/.035)*(t>=.008)
        body=(np.sin(2*np.pi*185*t)+.3*np.sin(2*np.pi*330*t))*np.exp(-t/.033)
        return (.72*noise*(env+.28*clap)+.30*body)*fade_env(n,.0008,.025)
    if kind=='hat':
        noise=filt(RNG.standard_normal(n),lo=5600,hi=13000)
        metal=np.sin(2*np.pi*8273*t)+.35*np.sin(2*np.pi*10091*t)
        return (noise*.85+metal*.08)*np.exp(-t/.012)*fade_env(n,.0004,.012)
    if kind=='tick':
        f=hz(note)
        noise=filt(RNG.standard_normal(n),lo=1700,hi=9000)
        return (.6*np.sin(2*np.pi*f*t)+.2*noise)*np.exp(-t/.007)*fade_env(n,.0003,.008)
    if kind=='bass':
        f=hz(note); grit=e.get('grit',.2)
        p=2*np.pi*f*(t+.0018*(1-np.exp(-t/.018)))
        sub=np.sin(p)
        harmonics=sum((np.sin(k*p)/(k**1.5))*np.exp(-k*.16) for k in range(2,13))
        timbre=sub*.81+harmonics*(.25+grit)
        timbre=np.tanh(timbre*(1.1+grit))/(1.1+grit)
        sustain=.72+.28*np.exp(-t/.038)
        return timbre*sustain*fade_env(n,.006,min(.07,e['duration']*.32))
    if kind=='pluck':
        f=hz(note); tone=e.get('tone','glass')
        p=2*np.pi*f*t
        if tone=='glass' or tone=='metal':
            x=np.sin(p+1.25*np.exp(-t/.065)*np.sin(p*2.0))+.18*np.sin(p*3)*np.exp(-t/.10)
        elif tone=='digital':
            x=np.sin(p)+.30*np.sin(2*p)+.12*np.sin(4*p)
            # Smoothly gated rather than sample-and-hold aliasing.
            x*=.75+.25*np.sin(2*np.pi*38*t)**2
        elif tone=='rubber':
            p=2*np.pi*f*(t+.004*(1-np.exp(-t/.028)))
            x=np.sin(p)+.28*np.sin(2*p)+.10*np.sin(3*p)
        elif tone=='dry':
            x=np.sin(p)+.25*np.sin(2*p)+.12*np.sin(3*p)
        elif tone=='muted':
            x=np.sin(p)+.07*np.sin(2*p)
        else:
            x=np.sin(p)+.24*np.sin(p*1.002)+.15*np.sin(2*p)
        decay=.15 if tone in ('dry','digital','rubber') else .28
        return x*np.exp(-t/decay)*fade_env(n,.003,.035)
    if kind=='metal':
        f=hz(note)
        x=sum(amp*np.sin(2*np.pi*f*r*t)*np.exp(-t/tau)
              for r,amp,tau in [(1,1,.40),(2.006,.30,.24),(2.762,.12,.17),(4.021,.07,.10)])
        return x*fade_env(n,.003,.07)
    if kind=='pad':
        notes=note; color=e.get('color','warm'); x=np.zeros(n)
        for k,m in enumerate(notes):
            f=hz(m)
            p=2*np.pi*f*t
            x+=np.sin(p+(.08*np.sin(2*np.pi*.19*t)))
            x+=.22*np.sin(p*1.0017+.5*k)
            x+=.08*np.sin(2*p)
        x/=max(1,len(notes))**.6
        trem=.96+.04*np.sin(2*np.pi*.45*t)
        return x*fade_env(n,min(.20,e['duration']*.18),min(.64,e['duration']*.45))*trem
    if kind=='glide':
        a,b=map(hz,note); u=t/max(e['duration'],1/SR)
        if e.get('curve')=='circle':
            s=.5-.5*np.cos(np.pi*u)
        else:
            s=u*u*(3-2*u)
        f=a*(b/a)**s
        phase=2*np.pi*np.cumsum(f)/SR
        x=np.sin(phase)+.13*np.sin(phase*2)
        return x*fade_env(n,.12,.24)*(.7+.3*np.sin(np.pi*u))
    if kind=='pressure':
        u=t/e['duration']
        phase=2*np.pi*np.cumsum(32+26*u*u)/SR
        tone=np.sin(phase)+.19*np.sin(phase*2)
        # Moving noise band: amplitude and cutoff rise, while the final 75 ms empties.
        noise=filt(RNG.standard_normal(n),lo=150,hi=3600)
        rough=.025+.11*u*u
        swell=np.sin(np.pi*.5*np.minimum(u/.97,1))**2
        x=(tone*.58+noise*rough)*swell
        return x*fade_env(n,.16,.075)
    if kind=='sweep':
        u=t/e['duration']; noise=filt(RNG.standard_normal(n),lo=700,hi=9000)
        env=np.sin(np.pi*u)**2
        ring=np.sin(2*np.pi*(700*t+1300*t*t/max(e['duration'],.01)))
        x=(noise*.70+ring*.035)*env
        return x*fade_env(n,.015,.025)
    if kind=='impact':
        tone=e.get('tone',0)
        p=2*np.pi*((65+tone*7)*t+88*.012*(1-np.exp(-t/.012)))
        low=np.sin(p)*np.exp(-t/.071)
        snap=filt(RNG.standard_normal(n),lo=1500,hi=8400)*np.exp(-t/.009)
        ring=np.sin(2*np.pi*(370+tone*113)*t)*np.exp(-t/.040)
        return (low*.70+snap*.18+ring*.15)*fade_env(n,.001,.03)
    if kind=='print_click':
        noise=filt(RNG.standard_normal(n),lo=900,hi=7000)
        env=np.exp(-t/.006)+.53*(t>=.016)*np.exp(-np.maximum(0,t-.016)/.010)
        body=np.sin(2*np.pi*430*t)*np.exp(-t/.014)
        return (noise*.52+body*.48)*env*fade_env(n,.0006,.018)
    raise ValueError(kind)


def pan_mono(x, pan):
    theta=(np.clip(pan,-1,1)+1)*np.pi/4
    return np.column_stack([x*np.cos(theta), x*np.sin(theta)])


def add_delay(dst,src,seconds,gain,swap=False):
    n=round(seconds*SR)
    if n<len(dst):
        dst[n:]+=src[:-n,::-1 if swap else 1]*gain


def render():
    buses={k:np.zeros((N,2),dtype=np.float64) for k in ('bass','drums','tonal','fx')}
    kick_times=[]
    for e in EVENTS:
        at=round(e['time']*SR)
        if at>=N: continue
        mono=synth(e)*e['gain']
        stereo=pan_mono(mono,e['pan'])
        # Only tonal materials receive width; bass and kick remain centred.
        count=min(len(stereo),N-at)
        buses[e['bus']][at:at+count]+=stereo[:count]
        if e['instrument']=='kick':kick_times.append(e['time'])
    # A small stereo room and two musical delay taps make the timbral worlds tangible.
    dry=buses['tonal'].copy()
    wet=np.zeros_like(dry)
    for delay,g,swap in [(0.043,.13,True),(.071,.095,False),(.113,.065,True),(.20,.085,True),(.40,.042,False)]:
        add_delay(wet,dry,delay,g,swap)
    sos=signal.butter(2,5500,btype='lowpass',fs=SR,output='sos')
    wet=signal.sosfilt(sos,wet,axis=0)
    buses['tonal']+=wet
    # Gentle envelope ducking clears the transient, rather than flattening the master.
    duck=np.ones(N)
    for t in kick_times:
        at=round(t*SR); n=min(round(.20*SR),N-at)
        dt=np.arange(n)/SR
        d=1-.38*np.exp(-dt/.054)
        duck[at:at+n]=np.minimum(duck[at:at+n],d)
    buses['bass']*=duck[:,None]
    buses['tonal']*=(.62+.38*duck[:,None])
    mix=buses['bass']+buses['drums']+buses['tonal']+buses['fx']
    mix=signal.sosfilt(signal.butter(2,25,btype='highpass',fs=SR,output='sos'),mix,axis=0)
    mix=signal.sosfilt(signal.butter(2,16000,btype='lowpass',fs=SR,output='sos'),mix,axis=0)
    # Soft transient saturation leaves the arrangement's large-scale dynamics intact.
    mix=np.tanh(mix*1.05)/1.05
    mix*=fade_env(N,.015,.14)[:,None]
    # Deterministic full-duration output with sensible premaster headroom.
    mix*=.70/max(np.max(np.abs(mix)),1e-12)
    return mix,buses


def ffmpeg_measure(path):
    p=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(path),'-af',
        f'loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=9:print_format=json',
        '-f','null','-'],capture_output=True,text=True,check=True)
    found=re.findall(r'\{\s*"input_i".*?\}',p.stderr,re.S)
    if not found:raise RuntimeError(p.stderr[-2000:])
    return json.loads(found[-1])


def normalise(source,dest):
    first=ffmpeg_measure(source)
    af=(f'loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=9:'
        f'measured_I={first["input_i"]}:measured_TP={first["input_tp"]}:'
        f'measured_LRA={first["input_lra"]}:measured_thresh={first["input_thresh"]}:'
        f'offset={first["target_offset"]}:linear=true:print_format=json')
    p=subprocess.run(['ffmpeg','-hide_banner','-nostats','-y','-i',str(source),'-af',af,
        '-ar',str(SR),'-ac','2','-c:a','pcm_s24le',str(dest)],capture_output=True,text=True,check=True)
    rendered=ffmpeg_measure(dest)
    return first,rendered,p.stderr


def metrics(path,premaster_measure,final_measure):
    sr,x=wavfile.read(path)
    if x.dtype.kind in 'iu':
        x=x.astype(np.float64)/2147483648.0 # PCM24 decoded by SciPy in int32 containers.
    else:x=x.astype(np.float64)
    peak=np.max(np.abs(x)); rms=np.sqrt(np.mean(x*x));
    over=signal.resample_poly(x,4,1,axis=0)
    tp=np.max(np.abs(over)); del over
    win=round(.4*SR); sec=[]
    for start in np.arange(0,DURATION,.4):
        z=x[round(start*SR):round(start*SR)+win]
        sec.append({'time':round(float(start),2),'rms_dbfs':round(float(20*np.log10(np.sqrt(np.mean(z*z))+1e-15)),3)})
    out={'file':path.name,'duration_seconds':len(x)/sr,'sample_rate':sr,'channels':x.shape[1],
        'sample_format':'24-bit signed PCM stereo WAV',
        'integrated_lufs':float(final_measure['input_i']),
        'true_peak_dbtp_ffmpeg':float(final_measure['input_tp']),
        'true_peak_dbtp_scipy_4x':float(20*np.log10(tp+1e-15)),
        'loudness_range_lu':float(final_measure['input_lra']),
        'sample_peak_dbfs':float(20*np.log10(peak+1e-15)),
        'rms_dbfs':float(20*np.log10(rms+1e-15)),
        'crest_factor_db':float(20*np.log10(peak/(rms+1e-15))),
        'clipped_samples':int(np.sum(np.abs(x)>=1)),
        'nan_or_infinite_samples':int(np.sum(~np.isfinite(x))),
        'channel_correlation':float(np.corrcoef(x.T)[0,1]),
        'dc_offset_per_channel':np.mean(x,axis=0).tolist(),
        'first_sample':x[0].tolist(),'last_sample':x[-1].tolist(),
        'premaster_loudness_measurement':premaster_measure,
        'final_loudness_measurement':final_measure,
        'event_count':len(EVENTS),
        'analysis_scope':'Signal inspection only. No playback or listening evaluation has been performed.',
        'rms_400ms':sec}
    (HERE/'signal-metrics.json').write_text(json.dumps(out,indent=2)+'\n')
    return out


def main():
    score=compose()
    (HERE/'score-events.json').write_text(json.dumps(score,indent=2)+'\n')
    mix,buses=render()
    dest=HERE/'print-metamorph-score.wav'
    with tempfile.TemporaryDirectory(prefix='print-score-',dir=HERE) as temp:
        pre=Path(temp)/'premaster.wav'
        wavfile.write(pre,SR,mix.astype(np.float32))
        a,b,log=normalise(pre,dest)
    report=metrics(dest,a,b)
    # Required objective gates; this does not substitute for listening.
    if not(-16.0<=report['integrated_lufs']<=-15.0):
        raise RuntimeError(f'Loudness outside requested range: {report["integrated_lufs"]}')
    if report['true_peak_dbtp_ffmpeg']>=-1.5:
        raise RuntimeError(f'True peak exceeds requested ceiling: {report["true_peak_dbtp_ffmpeg"]}')
    if report['clipped_samples'] or report['nan_or_infinite_samples']:
        raise RuntimeError('Invalid signal samples')
    print(json.dumps({k:v for k,v in report.items() if k not in ('rms_400ms','premaster_loudness_measurement','final_loudness_measurement')},indent=2))

if __name__=='__main__':
    main()
