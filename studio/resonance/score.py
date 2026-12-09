#!/usr/bin/env python3
"""Original RESONANCE score. The film plan supplies all semantic anchors.

Pure procedural instruments: struck-string piano, electric pluck, soft
harmonic pad, sine/saw bass, and synthesized drum voices. No sample inputs.
Run: python score.py --output ../resonance-output
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt


ROOT = Path(__file__).resolve().parent
PLAN = json.loads((ROOT / "plan.json").read_text())
SR = int(PLAN["sample_rate"])
DURATION = float(PLAN["duration"])
N = round(SR * DURATION)
BEAT = 60.0 / float(PLAN["bpm"])
ANCHORS = {e["id"]: float(e["time"]) for e in PLAN["events"]}
REST_START, REST_END = map(float, PLAN["break"])
RNG = np.random.default_rng(1200912)
NOTES: list[dict] = []
HITS: list[dict] = []


def note(t, midi, duration=0.25, velocity=0.7, instrument="piano", pan=0.0):
    if REST_START <= t < REST_END:
        return
    NOTES.append(dict(time=round(float(t), 6), duration=float(duration),
                      midi=int(midi), velocity=float(velocity),
                      instrument=instrument, pan=float(pan)))


def hit(t, instrument, velocity=0.7, duration=0.2, pan=0.0):
    if REST_START <= t < REST_END:
        return
    HITS.append(dict(time=round(float(t), 6), duration=float(duration),
                     velocity=float(velocity), instrument=instrument,
                     pan=float(pan)))


def author_events():
    # A deliberately asymmetric, nine-note phrase, stated first as solo piano.
    phrase = [(0, 74, .55), (.75, 69, .3), (1.5, 72, .4),
              (2.25, 76, .45), (2.75, 65, .45), (3.5, 69, .4),
              (4.25, 72, .5), (5, 77, .35), (5.5, 76, .55)]
    for i, (dt, pitch, length) in enumerate(phrase):
        note(ANCHORS["first_pluck"] + dt, pitch, length,
             .78 if i in (0, 3, 7) else .63, "piano", -.17 + .04*(i % 7))

    # The first bass note coincides with the speaker's visible displacement.
    changes = [
        (3.5, 2.0, [50, 57, 60, 64, 65], 38),
        (5.5, 2.0, [46, 53, 57, 60, 62], 34),
        (7.5, 2.0, [48, 55, 57, 60, 64], 41),
        (9.5, 2.0, [48, 55, 58, 62, 64], 36),
        (11.5, 2.0, [50, 57, 60, 64, 65], 38),
        (13.5, 2.0, [45, 52, 55, 62, 64], 33),
        (16.0, 2.0, [50, 57, 60, 64, 65], 38),
        (18.0, 2.0, [46, 53, 57, 60, 62], 34),
        (20.0, 2.0, [48, 55, 57, 60, 64], 41),
        (22.0, 2.0, [48, 55, 58, 62, 64], 36),
        (24.0, 2.0, [50, 57, 60, 64, 65], 38),
        (26.0, 1.5, [46, 53, 57, 60, 64], 34),
    ]
    for ci, (t, span, chord, root) in enumerate(changes):
        for j, pitch in enumerate(chord):
            note(t, pitch, span-.16, .28 if t < 16 else .35,
                 "pad", -.52 + .26*j)
        if t >= 5.5:
            # Bass is syncopated against a stable four-quarter foundation.
            for k, (off, length, step) in enumerate([
                (0, .26, 0), (.75, .16, 0), (1.0, .23, 12), (1.625, .18, 7)]):
                tt = t + off
                if tt < 6.5 or tt >= t+span-.05:
                    continue
                note(tt, root+step, length, .77 if k == 0 else .60, "bass", 0)
        if 6.5 <= t < 13.5:
            for j, pitch in enumerate(chord[1:]):
                note(t+.26+j*.125, pitch+12, .23, .28, "pluck", -.3+.2*j)

    note(6.5, 38, .38, .88, "bass")

    # A two-bar answer, then a deliberately rising sequence at the keys reveal.
    answer = [(6.5,74,.45), (7.25,72,.25), (7.75,69,.5),
              (8.5,65,.3), (9.0,69,.3), (9.75,67,.4),
              (10.5,72,.55), (11.25,69,.2), (11.5,74,.4),
              (12.0,76,.2), (12.5,77,.25), (13.0,81,.3)]
    for i, (t,p,d) in enumerate(answer):
        note(t,p,d,.66 if i%3 == 0 else .53,"lead", -.12+.06*(i%5))

    keys = [62, 69, 72, 76, 77, 81, 84, 88]
    for i, pitch in enumerate(keys):
        note(ANCHORS["keys_entry"] + i*.25, pitch, .16, .54 + .06*(i%2),
             "arp", -.45 + i*.12)

    # The drop reprises the original contour, with a new last interval.
    drop_phrase = [(0,74,.4), (.375,69,.22), (.75,72,.28),
                   (1.5,76,.36), (2.0,77,.3), (2.375,76,.28),
                   (2.75,72,.28), (3.5,69,.42), (4,74,.32),
                   (4.5,81,.25), (5.0,79,.3), (5.75,76,.38),
                   (6.5,74,.52), (7.25,72,.2), (7.625,69,.25)]
    for i, (dt,p,d) in enumerate(drop_phrase):
        note(ANCHORS["drop"]+dt,p,d,.77 if i%4==0 else .64,
             "lead", -.12+.06*(i%5))

    # Separate helix notes are exposed in the event file for actual key motion.
    helix = [62,65,69,72,76,81,77,72, 65,69,72,76,81,84,79,76,
             60,64,67,72,76,79,84,79, 60,62,67,70,74,79,82,79]
    for i, pitch in enumerate(helix):
        t = ANCHORS["helix_entry"]+i*.125
        note(t,pitch,.105,.39 + .10*(i%4==0),"arp", -.58+1.16*(i%8)/7)

    # A wider final phrase; voices exit in layers rather than a hard stop.
    for i, (t,p,d) in enumerate([
        (24,74,.4),(24.5,69,.3),(25,72,.45),(25.75,76,.4),
        (26.5,77,.3),(27,76,.45),(27.5,74,.6)]):
        note(t,p,d,.70 if i%3==0 else .60,"piano",-.12+.04*(i%5))
        if t < 27:
            note(t,p+12,d*.7,.20,"pluck",.35)

    # Final Dm9 chord and a small echo of the opening. The tail gets four seconds.
    for j,p in enumerate([38,50,57,60,64,65,69]):
        note(ANCHORS["resolution"]+.018*j,p,1.7,.40 if j>0 else .43,
             "piano",-.38+.12*j)
    for t,p,d,v in [(28.5,74,.45,.55),(29.25,69,.3,.43),
                     (29.75,76,.4,.38),(30.25,74,.5,.38)]:
        note(t,p,d,v,"piano",-.06)

    # Dry, rounded drums. No impact is added merely because a cut exists.
    for t in np.arange(6.5,15.5,.5):
        hit(float(t),"kick",.78 if int(round(t*2))%4==1 else .66,.35)
    for t in np.arange(7.0,15.5,1.0):
        hit(float(t),"clap",.48,.21,.04)
    for i,t in enumerate(np.arange(6.75,15.5,.25)):
        swing = .019 if i%2 else 0
        hit(float(t+swing),"hat",.19 if i%2 else .29,.07,-.28 if i%2 else .26)
    for t in (9,9.75,10.5):
        hit(t,"tom",.62,.32,-.17)
    hit(ANCHORS["brass_entry"],"cymbal",.48,1.2,.23)
    hit(12.0,"open_hat",.31,.32,.32)
    hit(14.875,"rim",.28,.12,-.28)
    hit(15.125,"rim",.33,.12,.28)
    hit(15.375,"rim",.38,.12,0)

    for i,t in enumerate(np.arange(16,27.5,.5)):
        hit(float(t),"kick",.91 if i%4==0 else .78,.35)
    for t in np.arange(16.5,27.5,1.0):
        hit(float(t),"clap",.62,.22,.03)
    for i,t in enumerate(np.arange(16.25,27.5,.25)):
        hit(float(t+(.018 if i%2 else 0)),"hat",.23 if i%2 else .34,
            .07,-.34 if i%2 else .31)
    for t in (17.75,19.75,21.75,23.75,25.75):
        hit(t,"open_hat",.32,.25,.37)
    for t in (16,18.25,23,24):
        hit(t,"cymbal",.46 if t==16 else .31,1.2,.18)
    for t,p,v in [(22.625,-.25,.37),(22.875,.25,.45),(23,0,.55),
                    (26.875,-.2,.34),(27.125,.2,.31),(27.375,0,.29)]:
        hit(t,"tom",v,.3,p)
    # Selective transitions: one rising noise breath, one soft exhale.
    hit(14.5,"riser",.16,1.0,0)
    hit(27.5,"wash",.12,1.3,0)
    NOTES.sort(key=lambda n:(n["time"],n["instrument"],n["midi"]))
    HITS.sort(key=lambda n:(n["time"],n["instrument"]))


def band(signal, cutoff, kind="lowpass", order=2):
    return sosfilt(butter(order,cutoff,btype=kind,fs=SR,output="sos"),signal,axis=0)


def release_env(t, gate, attack, decay, sustain=.1, release=.25):
    env = (1-np.exp(-t/max(attack,.0001))) * (sustain+(1-sustain)*np.exp(-t/decay))
    after = np.maximum(t-gate,0)
    env *= np.exp(-after/max(release,.001))
    env[t>gate+release*5] = 0
    return env


def pitched(e):
    inst = e["instrument"]
    gate, vel = e["duration"], e["velocity"]
    tail = {"piano":2.0,"pluck":1.2,"arp":.7,"lead":.6,"pad":.8,"bass":.16}[inst]
    t = np.arange(round((gate+tail)*SR))/SR
    f = 440*2**((e["midi"]-69)/12)
    phase = 2*np.pi*f*t
    if inst == "piano":
        y = np.zeros_like(t)
        for k in range(1,14):
            ratio = k*np.sqrt(1+.000055*k*k)
            decay = (1.30 + 150/f)/(k**.63)
            a = (1/(k**1.38)) * (1 if k%2 else .72)
            y += a*np.sin(phase*ratio + .008*k*np.sin(2*np.pi*.61*t))*np.exp(-t/decay)
            if k < 5:
                y += .19*a*np.sin(phase*ratio*1.0011)*np.exp(-t/(decay*.91))
        noise = band(RNG.standard_normal(len(t)), [1400,5900],"bandpass")
        y = y*(1-np.exp(-t/.0014)) + noise*.045*np.exp(-t/.012)
        y *= np.exp(-np.maximum(t-gate,0)/.83)
        y *= .20*vel
    elif inst in ("pluck","arp"):
        # A soft FM tine, with a rapid brightness fall and a rounded body.
        bright = (1.55 if inst=="pluck" else 1.0)*np.exp(-t/.065)
        y = np.sin(phase + bright*np.sin(phase*2))
        y += .19*np.sin(phase*2.003)*np.exp(-t/.15)
        y += .07*np.sin(phase*4.001)*np.exp(-t/.055)
        y *= release_env(t,gate,.0018,.25,.03,.19)
        y *= (.17 if inst=="pluck" else .20)*vel
    elif inst == "lead":
        # A restrained, singing analog pluck, deliberately without a buzzy saw.
        y = .64*np.sin(phase + .65*np.exp(-t/.09)*np.sin(phase*2))
        for k,a in [(2,.20),(3,.09),(4,.045),(5,.018)]:
            y += a*np.sin(phase*k)*np.exp(-t/(.38/k))
        y += .12*np.sin(phase*1.0017 + .08*np.sin(2*np.pi*4.5*t))
        y *= release_env(t,gate,.0035,.38,.23,.21)
        y *= .29*vel
    elif inst == "bass":
        # The fundamental stays centered; octave and low harmonics read on phones.
        y = .76*np.sin(phase) + .25*np.sin(phase*2) + .13*np.sin(phase*3)
        y += .035*np.sin(phase*5)*np.exp(-t/.06)
        y *= release_env(t,gate,.005,.32,.55,.048)
        y = np.tanh(y*1.45)/1.45
        y *= .38*vel
    else:
        y = np.zeros_like(t)
        for detune in [-.0018,0,.0014]:
            y += (.51*np.sin(phase*(1+detune))
                  +.16*np.sin(phase*2*(1+detune))
                  +.055*np.sin(phase*3*(1+detune))) / 3
        y *= release_env(t,gate,.11,2.7,.70,.30)
        y *= .20*vel
    y *= np.minimum(1,np.maximum(0,(len(t)/SR-t)/.012))
    return y


def percussion(e):
    inst, vel = e["instrument"],e["velocity"]
    dur = e["duration"]
    t = np.arange(round((dur+.12)*SR))/SR
    noise = RNG.standard_normal(len(t))
    if inst=="kick":
        # Fast downward pitch sweep, then a clean low sinusoidal body.
        phase = 2*np.pi*(48*t + 92*.021*(1-np.exp(-t/.021)))
        y = np.sin(phase)*np.exp(-t/.102)*(1-np.exp(-t/.0008))
        click = band(noise,[1900,6200],"bandpass")*.10*np.exp(-t/.005)
        y = np.tanh(1.35*y)/1.35 + click
        y *= .55*vel
    elif inst=="clap":
        n = band(noise,[850,7600],"bandpass")
        env = np.zeros_like(t)
        for off,a in [(0,.70),(.011,.58),(.023,.83)]:
            u=np.maximum(t-off,0)
            env += a*np.exp(-u/.014)*(t>=off)
        env += .34*np.exp(-np.maximum(t-.029,0)/.064)*(t>=.029)
        y = .19*vel*n*env
        y += .038*vel*np.sin(2*np.pi*190*t)*np.exp(-t/.028)
    elif inst in ("hat","open_hat","cymbal"):
        metal = np.zeros_like(t)
        for f in [433,607,811,1097,1499,2137]:
            metal += np.sin(2*np.pi*f*t)*np.sin(2*np.pi*f*1.4147*t)
        n = band(noise,[6500,15000],"bandpass")
        metal = band(metal,[5100,14500],"bandpass")
        decay={"hat":.026,"open_hat":.11,"cymbal":.38}[inst]
        env = (1-np.exp(-t/.0007))*np.exp(-t/decay)
        y = (.63*n+.15*metal)*env*vel*(.14 if inst=="cymbal" else .13)
        if inst=="cymbal":
            y += band(noise,[1800,12000],"bandpass")*.045*vel*np.exp(-t/.19)
    elif inst=="tom":
        phase = 2*np.pi*(119*t+58*.018*(1-np.exp(-t/.018)))
        y = (np.sin(phase)+.17*np.sin(phase*1.49))*np.exp(-t/.092)
        y *= (1-np.exp(-t/.001))*.23*vel
    elif inst=="rim":
        y=(np.sin(2*np.pi*920*t)+.42*np.sin(2*np.pi*1731*t))*np.exp(-t/.015)
        y += band(noise,[1300,5800],"bandpass")*.15*np.exp(-t/.006)
        y *= .15*vel*(1-np.exp(-t/.0004))
    elif inst=="riser":
        n=band(noise,[1100,6800],"bandpass")
        u=np.clip(t/dur,0,1)
        y = n*vel*.11*np.sin(np.pi*u)**1.2*u
        y[t>=dur]=0
    else:
        y = band(noise,[950,6500],"bandpass")*np.exp(-t/.45)*vel*.09
        y *= (1-np.exp(-t/.09))
    y *= np.minimum(1,np.maximum(0,(len(t)/SR-t)/.008))
    return y


def deposit(dest, source, start, pan):
    i = round(start*SR)
    count = min(len(source),N-i)
    if count<=0:
        return
    angle=(float(pan)+1)*np.pi/4
    dest[i:i+count,0] += source[:count]*math.cos(angle)
    dest[i:i+count,1] += source[:count]*math.sin(angle)


def reverb(x, wet=.12):
    # Short diffused stereo room; deterministic, no sampled impulse response.
    irlen=round(1.35*SR)
    t=np.arange(irlen)/SR
    out=x.copy()
    for ch in range(2):
        ir=np.zeros(irlen)
        offsets=[.027,.043,.067,.089,.121,.169,.211,.283,.347,.439,.563,.719, .877,1.031]
        for k,off in enumerate(offsets):
            at=round((off+ch*.0037*(1 if k%2 else -1))*SR)
            ir[at]=(.68**(k/2.5))*(1 if k%3 else -.7)
        ir=band(ir,5800)
        diff=band(RNG.standard_normal(irlen),[900,6200],"bandpass")
        diff*=np.exp(-t/0.24)*(t>.045)*.0011
        ir+=diff
        out[:,ch] += fftconvolve(x[:,ch],ir,mode="full")[:N]*wet
    return out


def duck_curve():
    curve=np.ones(N)
    for e in HITS:
        if e["instrument"]!="kick": continue
        i=round(e["time"]*SR); count=min(round(.29*SR),N-i)
        u=np.arange(count)/SR
        curve[i:i+count] *= 1-.27*np.exp(-u/.091)
    return curve


def loudness(path):
    p=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(path),
        "-af","loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json","-f","null","-"],
        capture_output=True,text=True,check=True)
    blocks=re.findall(r'\{\s*"input_i".*?\}',p.stderr,re.S)
    if not blocks:
        raise RuntimeError("ffmpeg did not return loudness measurements")
    return json.loads(blocks[-1])


def pcm_write(path, signal):
    wavfile.write(str(path),SR,np.rint(np.clip(signal,-1,1)*32767).astype(np.int16))


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--output",type=Path,default=ROOT.parent/"resonance-output")
    args=ap.parse_args(); args.output.mkdir(parents=True,exist_ok=True)
    author_events()
    score={"duration":DURATION,"bpm":PLAN["bpm"],"sample_rate":SR,
        "tonal_center":PLAN["tonal_center"],"source":"original procedural synthesis; no samples",
        "notes":NOTES,"hits":HITS,
        "sections":[{"id":"solo","start":0,"end":3.5},
            {"id":"groove","start":3.5,"end":6.5},
            {"id":"build","start":6.5,"end":REST_START},
            {"id":"rest","start":REST_START,"end":REST_END},
            {"id":"drop","start":REST_END,"end":19},
            {"id":"helix","start":19,"end":23},
            {"id":"ensemble","start":23,"end":28},
            {"id":"coda","start":28,"end":DURATION}],
        "semantic_events":PLAN["events"]}
    (ROOT/"score-events.json").write_text(json.dumps(score,ensure_ascii=False,indent=2)+"\n")
    busses={k:np.zeros((N,2),dtype=np.float64) for k in ["melody","pad","bass","drums","effects"]}
    for e in NOTES:
        k="pad" if e["instrument"]=="pad" else "bass" if e["instrument"]=="bass" else "melody"
        deposit(busses[k],pitched(e),e["time"],e["pan"])
    for e in HITS:
        k="effects" if e["instrument"] in ("riser","wash") else "drums"
        deposit(busses[k],percussion(e),e["time"],e["pan"])
    busses["melody"]=reverb(busses["melody"],.12)
    busses["pad"]=reverb(busses["pad"],.18)
    # Sparse ping-pong delay contributes phrasing, not a hit at every image cut.
    melody=busses["melody"].copy()
    for delay,g in [(.375,.12),(.75,.045)]:
        d=round(delay*SR)
        busses["melody"][d:]+=band(melody[:-d,::-1],4100)*g
    curve=duck_curve()
    busses["pad"]*=curve[:,None]
    busses["melody"]*=(.84+.16*curve)[:,None]
    busses["bass"]*= (.79+.21*curve)[:,None]

    # Rest is authored silence, with a fast, click-free withdrawal of old tails.
    common=np.ones(N)
    a,b=round(REST_START*SR),round(REST_END*SR)
    ramp=round(.040*SR)
    common[a:a+ramp]=np.linspace(1,0,ramp)
    common[a+ramp:b]=0
    # Four-second release resolves completely before the encoded last frame.
    end0=round(31.0*SR);end1=round(31.94*SR)
    common[end0:end1]=np.cos(np.linspace(0,np.pi/2,end1-end0))**2
    common[end1:]=0
    for k in busses:
        busses[k]=band(busses[k],24,"highpass")*common[:,None]
    music=busses["melody"]+busses["pad"]+busses["bass"]+busses["drums"]
    effects=busses["effects"]
    raw=music+effects
    # Mild shared soft saturation prevents isolated attacks dominating gain.
    shaped=np.tanh(raw*1.35)/1.35
    ratio=np.divide(shaped,raw,out=np.ones_like(raw),where=np.abs(raw)>1e-12)
    music*=ratio; effects*=ratio
    probe=args.output/".score-level-probe.wav"
    pcm_write(probe,music+effects)
    before=loudness(probe)
    gain_db=min(-14.0-float(before["input_i"]), -1.65-float(before["input_tp"]))
    gain=10**(gain_db/20)
    music*=gain;effects*=gain
    pcm_write(args.output/"music.wav",music)
    pcm_write(args.output/"effects.wav",effects)
    pcm_write(args.output/"mix.wav",music+effects)
    probe.unlink()
    after=loudness(args.output/"mix.wav")
    mix=music+effects
    win=int(.1*SR)
    blocks=[float(np.sqrt(np.mean(mix[i:i+win]**2))) for i in range(0,N,win)]
    mono=np.mean(mix,axis=1)
    stereo_rms=float(np.sqrt(np.mean(mix**2)))
    mono_rms=float(np.sqrt(np.mean(mono**2)))
    rest_rms=float(np.sqrt(np.mean(mix[a+ramp:b]**2)))
    report={"name":"RESONANCE original score","duration_seconds":DURATION,
        "sample_rate":SR,"channels":2,"samples_per_channel":N,"pcm_bits":16,
        "tonal_center":PLAN["tonal_center"],"bpm":PLAN["bpm"],
        "notes":len(NOTES),"percussion_and_effect_events":len(HITS),
        "voices":sorted({e["instrument"] for e in NOTES}),
        "percussion":sorted({e["instrument"] for e in HITS}),
        "sample_peak_dbfs":20*math.log10(float(np.max(np.abs(mix)))),
        "integrated_lufs":float(after["input_i"]),"true_peak_dbtp":float(after["input_tp"]),
        "loudness_range_lu":float(after["input_lra"]),"master_gain_db":gain_db,
        "rest":{"from":REST_START,"to":REST_END,"withdrawal_seconds":.04,
            "new_events":sum(REST_START<=e["time"]<REST_END for e in NOTES+HITS),
            "quiet_part_rms":rest_rms},
        "last_50ms_peak":float(np.max(np.abs(mix[-round(.05*SR):]))),
        "mono_to_stereo_rms_db":20*math.log10(max(mono_rms,1e-15)/stereo_rms),
        "left_right_correlation":float(np.corrcoef(mix[:,0],mix[:,1])[0,1]),
        "rms_100ms":blocks,
        "origin":"All oscillators, deterministic noise, note choices, and arrangement authored for this film. No recordings, soundfonts, or reference audio.",
        "review":{"render":"performed","signal_measurements":"performed",
                  "event_alignment":"shared plan and emitted event data",
                  "full_listening":"not reviewed: no audio perception tool exposed",
                  "low_volume_listening":"not reviewed",
                  "mono_listening":"not reviewed; mono numerical balance measured"}}
    (args.output/"audio-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({k:report[k] for k in ["duration_seconds","notes","percussion_and_effect_events",
        "integrated_lufs","true_peak_dbtp","sample_peak_dbfs","loudness_range_lu",
        "last_50ms_peak","mono_to_stereo_rms_db"]},indent=2))


if __name__=="__main__":
    main()
