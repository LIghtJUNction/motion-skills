"""Original music and Foley for UMBRA. 120 BPM, stereo, in seconds."""
import sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io.wavfile import write

rate = 48000
duration = 28
count = rate * duration
rng = np.random.default_rng(977)
music, drums, foley = (np.zeros((2,count)) for _ in range(3))
tau = 2*np.pi

def time(length):
    return np.arange(round(rate*length))/rate

def freq(note):
    return 440*2**((note-69)/12)

def ramp(t,start,end):
    u=np.clip((t-start)/(end-start),0,1)
    return u*u*(3-2*u)

def noise(t,lo,hi):
    sos=signal.butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos')
    x=signal.sosfilt(sos,rng.standard_normal(len(t)))
    return x / max(.001,x.std())

def add(bus,start,x,pan=0):
    i=round(rate*start)
    n=min(count-i,len(x))
    if n<=0:
        return
    angle=(1+pan)*np.pi/4
    bus[0,i:i+n]+=np.cos(angle)*x[:n]
    bus[1,i:i+n]+=np.sin(angle)*x[:n]

def string(note,at,length,gain,pan,attack=.47):
    t=time(length)
    env=ramp(t,0,attack)*ramp(t,length,length*.67)
    # Small detuning and independent bow noise give the chords stereo width.
    for voice in [-1,1]:
        cycle=freq(note)*t*(1+.00185*voice)
        phase=tau*cycle+.053*np.sin(t*27+note)+.09*np.sin(t*5+voice)
        partials=sum(np.sin(n*phase+rng.random()*tau)*(1+.21*np.sin(2.7*t+n))/(n**1.6)
                     for n in range(1,8))
        add(music,at,env*gain*(partials+.042*noise(t,430,3600)),pan+.27*voice)

def felt(note,at,gain,pan=0):
    f=freq(note)
    t=time(3.8)
    x=np.zeros_like(t)
    for n,w in enumerate([1,.51,.24,.18,.082,.058,.045,.025],1):
        phase=tau*f*n*t*np.sqrt(1+.00022*n*n)
        x+=w*(np.sin(phase)+.47*np.sin(phase*1.0019+.3))*np.exp(-t*(.92+.29*n))
    x+=.063*noise(t,450,6300)*np.exp(-53*t)
    x*=gain*ramp(t,0,.0036)*ramp(t,3.8,2.7)
    add(music,at,x,pan)
    add(music,at+.375,x*.21,-pan)
    add(music,at+.75,x*.095,pan)

def bass(note,at,length,gain):
    t=time(length)
    phase=tau*freq(note)*t+.35*(1-np.exp(-18*t))
    tone=np.sin(phase)+.25*np.sin(2*phase)+.088*np.sin(3*phase+.2)
    add(music,at,np.tanh(1.44*tone)*gain*ramp(t,0,.042)*ramp(t,length,length-.31))

def impact(at,gain,deep=False):
    t=time(2.5 if deep else .67)
    phase=tau*(t*(40 if deep else 48)+3.2*(1-np.exp(-34*t))+.31*(1-np.exp(-340*t)))
    weight=np.tanh(1.47*np.sin(phase))*np.exp(-(3.15 if deep else 9.4)*t)
    crack=noise(t,580,4800)*np.exp(-120*t)
    skin=np.sin(tau*(109*t+1.2*(1-np.exp(-24*t))))*np.exp(-16*t)
    add(drums,at,gain*(weight+.29*skin+.15*crack)*ramp(t,0,.0007))
    if deep:
        add(foley,at,gain*.23*noise(t,29,135)*np.exp(-2.65*t)*ramp(t,0,.08),-.15)

def snap(at,gain,pan):
    t=time(.44)
    grains=noise(t,850,8400)*(.5+.4*np.sin(177*t))*np.exp(-20*t)
    wood=np.sin(tau*(179*t+.64*(1-np.exp(-80*t))))*np.exp(-25*t)
    add(drums,at,gain*(grains+wood)*ramp(t,0,.0006),pan)

def wing(at,width,power,pan):
    t=time(width)
    x=noise(t,440,1900)*.48+noise(t,4800,12000)*.285+noise(t,104,411)
    rustle=np.maximum(0,np.cos(15*t/width+.37))**2
    add(foley,at,x*power*rustle*ramp(t,0,width*.23)*ramp(t,width,width*.31),pan)

def rush(at,width,gain,direction=1):
    t=time(width)
    for k in range(2):
        q=t/width
        pan=(2*k-1)*.76*direction
        env=np.exp(-((q-.5-k*.16)/.24)**2)*np.sin(np.pi*q)**2
        air=noise(t,160,720)*.47+noise(t,1600,6200)*.075+noise(t,34,125)*.72
        add(foley,at,gain*env*air,pan)

def write_mix(folder):
    # An added ninth remains when the harmony changes beneath it.
    progression=[
        (0,30,[49,57,61,68],4.9,.044),
        (3.58,26,[50,57,61,64],3.13,.056),
        (5.9,33,[52,57,61,71],2.8,.047),
        (7.9,28,[52,56,59,66],2.8,.05),
        (9.9,26,[50,57,61,64],2.75,.056),
        (11.78,25,[49,56,59,65],1.89,.047),
        (15.67,26,[50,57,61,64,69],3.09,.075),
        (17.82,28,[52,59,64,68],3,.063),
        (19.76,30,[49,57,61,68,73],3.19,.071),
        (21.78,33,[52,57,61,69,71],3.01,.066),
        (23.82,26,[50,57,61,64],3.96,.043)]
    for at,key,chord,length,g in progression:
        bass(key,at,length*.86,g*2.75)
        for j,n in enumerate(chord):
            string(n,at+.019*j,length,g*(1-.067*j),(-1)**j*.37)
    for at,n,g,p in [
        (.12,73,.125,-.26),(.88,80,.062,.34),(1.51,76,.076,-.14),
        (2.72,69,.102,.21),(3.72,73,.108,-.39),(4.49,76,.062,.29),(5.36,68,.057,.18),
        (13.21,73,.072,-.19),(14.72,80,.022,.35),
        (24.16,69,.094,-.21),(24.92,73,.079,.32),(26.02,81,.075,.05)]:
        felt(n,at,g,p)
    for bar,notes in enumerate([[61,68,76,73,69,64],[59,66,76,71,68,64],[57,64,73,69,66,61],[56,65,71]]):
        for j,n in enumerate(notes):
            felt(n,6+2*bar+[0,.25,.625,1,1.25,1.75][j],.056-.004*j,.43*np.sin(j*1.89))
    for bar,notes in enumerate([[81,76,73,69],[80,76,71,68],[85,80,76,73],[81,80,76,73]]):
        for j,n in enumerate(notes):
            at=16+2*bar+[.0,.75,1.125,1.5][j]
            felt(n,at,.115-.014*j,(-1)**j*.22)
            string(n-12,at,.88,.044,(-1)**j*.46,.089)
    for t,g in [(0,.42),(3.6,.36),(5.97,.77),(9.99,.69),(13.12,.46),(15.96,1),
                (17.99,.56),(20,.95),(22,.76),(23.99,.62),(25.95,.43)]:
        impact(t,g*.45,True)
    for t in [6.76,7.49,8,8.75,9.35,10.75,11.5,12,12.37,12.62,12.81,
              16.74,17.48,18.74,19.49,19.76,20.74,21.48,22.72,23.36]:
        impact(t,.26+.095*rng.random())
    for t in [7,9,11,12.5,17,19,21,23]:
        snap(t,.235,-.1)
        snap(t+.022,.103,.41)
    for start,beats in [(6,27),(16,32)]:
        for i in range(beats):
            t=time(.098)
            envelope=np.exp(-t*(55+42*rng.random()))*ramp(t,0,.0015)
            add(drums,start+.25*i+.003*rng.random(),noise(t,6100,12900)*envelope*(.017+.026*(i%2)),.48*np.sin(i))
    for args in [(1.82,1.31,.088),(4.52,2.3,.18),(7.88,1.33,.21,-1),(9,1.24,.142),
                 (11.91,1.4,.14),(15.11,1.58,.21,-1),(16.13,2.1,.13),(18.65,2.2,.131,-1),
                 (21.8,1.61,.105),(22.98,1.84,.186,-1),(24.87,1.48,.093)]:
        rush(*args)
    for args in [(.37,.43,.052,-.5),(2.96,.68,.065,.31),(4.21,.55,.047,-.27),
                 (5.01,.69,.089,.3),(5.79,.42,.082,-.23),(8.46,.52,.15,.62),
                 (20.43,.52,.089,-.47),(21.61,.71,.076,.38),(26.12,.4,.054,-.07)]:
        wing(*args)
    for _ in range(84):
        wing(rng.uniform(6,12.4),rng.uniform(.09,.31),rng.uniform(.009,.037),rng.uniform(-1,1))
    # Stereo room, with a separate late tail on each side.
    t=time(2.1)
    for channel in range(2):
        ir=noise(t,180,6900)*np.exp(-3*t)*ramp(t,.017,.063)
        ir/=np.linalg.norm(ir)
        send=music[channel]+.51*drums[channel]+.37*foley[channel]
        music[channel]+=.235*signal.fftconvolve(send,ir)[:count]
    master=music+drums+foley
    t=time(duration)
    master*=ramp(t,0,.038)*ramp(t,duration,26.35)
    master=signal.sosfilt(signal.butter(2,25,btype='highpass',fs=rate,output='sos'),master,axis=1)
    master=np.tanh(1.73*master)
    master*=.837/np.max(abs(master))
    write(folder/'music.wav',rate,(master.T*32767).astype('int16'))

if __name__ == '__main__':
    write_mix(Path(sys.argv[1]))
