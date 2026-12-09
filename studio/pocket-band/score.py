#!/usr/bin/env python3
"""Original Pocket Band score. Picture and sound consume timeline.json.

Requires Python 3 and NumPy. Writes editable stereo PCM stems and the mix.
No sampled/reference music or external audio assets are used.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import wave

import numpy as np

SR = 48000
TAU = np.pi * 2


def envelope(t, attack=0.003, decay=0.24, release=0.035):
    out = (1 - np.exp(-t / max(attack, 0.0001))) * np.exp(-t / decay)
    if len(t):
        out *= np.minimum(1, np.maximum(0, (t[-1] - t) / release))
    return out


def tone(midi, length=0.65, voice="wood", velocity=1.0):
    t = np.arange(round(length * SR)) / SR
    f = 440 * 2 ** ((midi - 69) / 12)
    if voice == "wood":
        # A soft fundamental and quickly decaying inharmonic overtones.
        out = np.sin(TAU*f*t)*np.exp(-t/0.27)
        out += 0.38*np.sin(TAU*f*3.997*t)*np.exp(-t/0.053)
        out += 0.14*np.sin(TAU*f*9.02*t)*np.exp(-t/0.017)
        out *= (1-np.exp(-t/0.0017))
    elif voice == "bass":
        out = (np.sin(TAU*f*t) + 0.27*np.sin(TAU*f*2*t)
               + 0.11*np.sin(TAU*f*3*t))*envelope(t, 0.006, 0.18)
    elif voice == "keys":
        out = (np.sin(TAU*f*t + 0.6*np.sin(TAU*f*2*t)*np.exp(-t/0.15))
               + 0.15*np.sin(TAU*f*3*t))*envelope(t, 0.008, 0.48)
    elif voice == "chime":
        out = (np.sin(TAU*f*t)+0.22*np.sin(TAU*f*2.006*t)
               +0.09*np.sin(TAU*f*4.01*t))*envelope(t, 0.002, 0.47)
    else:
        raise ValueError(voice)
    edge = np.minimum(1, np.maximum(0, (length-t)/0.035))
    return out * edge * velocity


def drum(kind, rng, length=None):
    length = length or {"kick":0.32, "clap":0.17, "hat":0.09, "click":0.055}[kind]
    t = np.arange(round(length * SR)) / SR
    noise = rng.standard_normal(len(t))
    high = np.concatenate(([0], np.diff(noise))) / 1.5
    if kind == "kick":
        # Integrated exponential frequency sweep; no phase discontinuity.
        phase = TAU*(46*t + 105*0.024*(1-np.exp(-t/0.024)))
        out = np.sin(phase)*np.exp(-t/0.085)
        out += high*0.045*np.exp(-t/0.006)
    elif kind == "clap":
        bands = np.zeros_like(noise)
        for delay, gain in [(0,0.8),(0.009,0.5),(0.019,0.7)]:
            a = np.maximum(0, t-delay)
            bands += (t>=delay)*np.exp(-a/0.021)*gain
        out = high*bands*0.30
        out += np.sin(TAU*184*t)*np.exp(-t/0.022)*0.09
    elif kind == "hat":
        out = high*np.exp(-t/0.017)*0.24
        out += np.sin(TAU*7670*t)*np.exp(-t/0.012)*0.03
    elif kind == "click":
        out = np.sin(TAU*(1450*t + 380*0.005*(1-np.exp(-t/0.005))))
        out = out*np.exp(-t/0.006)*0.23 + high*np.exp(-t/0.004)*0.08
    else:
        raise ValueError(kind)
    out *= np.minimum(1,t/0.0005)*np.minimum(1,np.maximum(0,(length-t)/0.012))
    return out


def write_wav(path, audio):
    a = np.clip(audio, -0.999, 0.999)
    data = np.rint(a * 32767).astype('<i2').tobytes()
    with wave.open(str(path), 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes(data)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--timeline',type=Path,default=Path(__file__).with_name('timeline.json'))
    parser.add_argument('--output',type=Path,default=Path(__file__).with_name('audio'))
    args=parser.parse_args()
    plan=json.loads(args.timeline.read_text())
    duration=plan['duration']
    event_by_id={e['id']:e for e in plan['events']}
    pause_start,pause_end=plan['silence'][0]
    depth_start,depth_end=plan['depth_transition']
    piano_start=next(e['time'] for e in plan['events'] if e['type']=='note')
    export_at=event_by_id['export-start']['time']
    n=round(duration*SR)
    stems={k:np.zeros((n,2),dtype=np.float64) for k in ['performance','drums','bass','harmony','foley']}
    cues=[]
    rng=np.random.default_rng(240)

    def put(stem, at, signal, gain=1.0, pan=0.0, event=None, purpose=None):
        start=round(at*SR)
        if start<0 or start+len(signal)>n:
            raise ValueError(f'Cue outside film: {at} + {len(signal)/SR}')
        angle=(pan+1)*np.pi/4
        s=signal*gain
        stems[stem][start:start+len(s),0] += s*np.cos(angle)
        stems[stem][start:start+len(s),1] += s*np.sin(angle)
        cues.append(dict(stem=stem,at=at,duration=len(s)/SR,event=event,purpose=purpose))

    # Every visible landing owns its exact musical attack.
    for event in plan['events']:
        t=event['time']; kind=event['type']; ident=event['id']
        if kind in ['kick','clap','hat']:
            put('performance',t,drum(kind,rng),0.58,pan=(event['pad'][0]/7-0.5)*0.42,event=ident,purpose='pad contact')
        elif kind=='note':
            pan=(event['pad'][0]/8-0.5)*0.7
            v=0.46 if t<depth_start else 0.49
            put('performance',t,tone(event['note']),v,pan,event=ident,purpose='note contact')
            # A restrained spatial reflection follows the same performed note.
            if t+0.78 < pause_start or t>=pause_end:
                put('harmony',t+0.1875,tone(event['note'],0.45),0.065,-pan,event=ident,purpose='short room reflection')
        elif kind=='play':
            put('foley',t,drum('click',rng),0.62,event=ident,purpose='play button contact')
            put('foley',t,tone(67,0.23,'chime'),0.10,event=ident,purpose='transport starts')
        elif kind=='export':
            put('foley',t,drum('click',rng),0.35,event=ident,purpose='export starts')
        elif kind=='complete':
            for i,note in enumerate([72,76,79,84]):
                put('foley',t+i*0.09,tone(note,1.1,'chime'),0.20,pan=(i-1.5)*0.12,event=ident,purpose='rendered file complete')

    # The programmed groove continues after the drum demonstration.
    # New layers enter with track growth; a shared silence mask stops every stem.
    groove_sections=[(4,piano_start-.25,0.14),(piano_start-.5,pause_start,0.36),
                     (pause_end,depth_end,0.34),(depth_end,export_at,0.47)]
    for section_start,section_end,level in groove_sections:
        for i,t in enumerate(np.arange(section_start,section_end,0.25)):
            t=float(t)
            beat=round((t-section_start)/0.25)
            # Avoid duplicating an actor-owned percussive contact.
            if t<piano_start-.5 and any(abs(t-e['time'])<0.001 for e in plan['events'] if e['type'] in ['kick','clap','hat']):
                continue
            if beat%4==0:
                put('drums',t,drum('kick',rng),level)
            if beat%4==2:
                put('drums',t,drum('clap',rng),level*0.65,pan=-0.13)
            put('drums',t,drum('hat',rng),level*(0.34 if beat%2 else 0.22),pan=0.23)

    # Warm C-major / A-minor / F-major / G-major support, composed for this melody.
    harmony_sections=[(piano_start,pause_start),(pause_end,export_at)]
    roots=[48,45,41,43]
    chords=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]]
    for start,end in harmony_sections:
        for i,t in enumerate(np.arange(start,end,0.5)):
            t=float(t)
            ci=(i//4)%4
            root=roots[ci]
            pitch=root+(12 if i%4==3 else (7 if i%4==2 else 0))
            if t>=export_at-1:
                pitch=48 if i%2 else 43
            put('bass',t,tone(pitch,0.40,'bass'),0.35 if start<pause_end else 0.40,pan=0.0)
            if i%4==0:
                for j,note in enumerate(chords[ci]):
                    put('harmony',t+j*0.018,tone(note,0.95,'keys'),0.075,pan=(j-1)*0.26)
            if t>=depth_end and i%2==1:
                # The 3D section opens the upper register without masking the landing.
                put('harmony',t+0.25,tone(chords[ci][i%3]+12,0.4,'keys'),0.085,pan=(-1 if i%4==1 else 1)*0.38)

    # A quiet, rising pair marks the depth change, then resolves into the groove.
    for i,midi in enumerate([60,64,67,72]):
        put('harmony',depth_start+i*0.5,tone(midi,0.75,'keys'),0.045,pan=(i-1.5)*0.18)
    # Export has its own resolution, with room for the completion cue and final pose.
    for midi in [48,60,64,67]:
        put('harmony',export_at,tone(midi,1.25,'keys'),0.10 if midi>50 else 0.17)

    # Intentional dramatic rest, faded at its boundaries to remove edit clicks.
    tt=np.arange(n)/SR
    mask=np.ones(n)
    for a,b in plan.get('silence',[]):
        down=np.clip((a-tt)/0.055,0,1)
        up=np.clip((tt-b)/0.005,0,1)
        mask*=np.where(tt<a,down,np.where(tt<b,0,up))
    mask*=np.clip((duration-0.15-tt)/0.5,0,1)
    for stem in stems:
        stems[stem]*=mask[:,None]
    mixed=sum(stems.values())
    peak=max(np.max(np.abs(mixed)),*(np.max(np.abs(x)) for x in stems.values()))
    scale=min(1,10**(-2/20)/max(peak,1e-12))
    args.output.mkdir(parents=True,exist_ok=True)
    for name,a in stems.items():
        write_wav(args.output/f'{name}.wav',a*scale)
    mixed*=scale
    write_wav(args.output/'pocket-band.wav',mixed)
    def db(x): return float(20*np.log10(max(float(x),1e-12)))
    report={
        'title':plan['title'],'duration':duration,'sample_rate':SR,'channels':2,
        'source':'original additive and noise synthesis; no reference audio reused',
        'timeline':'timeline.json','bpm':plan['bpm'],'cue_count':len(cues),
        'sample_peak_dbfs':db(np.max(np.abs(mixed))),
        'rms_dbfs':db(np.sqrt(np.mean(mixed*mixed))),
        'silence_rms':[{ 'interval':[a,b], 'dbfs':db(np.sqrt(np.mean(mixed[round((a+.1)*SR):round((b-.1)*SR)]**2)))} for a,b in plan.get('silence',[])],
        'review':{'signal':'rendered; peak and silence measured','listening':'not performed by this script'},
        'cues':cues,
    }
    (args.output/'score-report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:v for k,v in report.items() if k!='cues'},indent=2))


if __name__=='__main__':
    main()
