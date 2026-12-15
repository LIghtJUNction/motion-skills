"""A 20-bar groove study. Run next to timbres/ with NumPy and SciPy."""
from pathlib import Path
import sys
import wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from timbres import note

SR = 48000
TEMPO = [86,86,86,92, 102,106,110,112, 112,112,112,112, 82,82,86,98, 112,112,112,108, 84]
BAR = np.r_[.12, .12 + np.cumsum(240 / np.array(TEMPO))]
# Dm9, G13, Cmaj9, A7 altered. The second turn goes via Bb and G minor.
HARMONY = [(38,[53,57,60,64]), (31,[53,57,59,64]), (36,[52,55,59,62]), (33,[49,55,58,64]),
           (34,[53,57,60,62]), (31,[50,53,58,62]), (38,[53,57,60,64]), (33,[49,55,60,65])]
rng = np.random.default_rng(781)
tau = 2*np.pi


def noise(t, lo, hi):
    z = sosfilt(butter(2, (lo, hi), btype='bandpass', fs=SR, output='sos'), rng.normal(size=t.size))
    return z / np.std(z)


def drum(kind, v):
    t = np.arange(int(.55*SR)) / SR
    if kind == 'kick':
        phase = tau*(52*t - 1.95*np.expm1(-t/.017) - .44*np.expm1(-t/.003))
        y = np.tanh(1.65*np.sin(phase))*np.exp(-t/.092)
        y += .18*noise(t,1200,6400)*np.exp(-t/.006)
    elif kind == 'snare':
        f = rng.uniform(174,192)
        y = (.62*np.sin(tau*f*t + 2*(1-np.exp(-t/.012))) + .26*np.sin(tau*337*t))*np.exp(-t/.057)
        y += .39*noise(t,960,11400)*np.exp(-t/(.031+.033*v))
        for delay in [.009,.016,.026]:
            u = t-delay
            y += .16*noise(t,820,4500)*np.exp(-abs(u)/.007)
    elif kind == 'rim':
        y = (.53*np.sin(tau*490*t)+.43*np.sin(tau*832*t)+.34*noise(t,900,5200))*np.exp(-t/.014)
    else:
        y = noise(t,6100,15500)*np.exp(-t/(.087 if kind=='open' else .018))
    return y*v*np.minimum(1,t/.00065)*np.minimum(1,(t[-1]-t)/.04)


def render():
    n = round((BAR[-1]+.65)*SR)
    dry = np.zeros((n,2))
    send = np.zeros(n)
    duck = np.ones(n)
    kit = np.zeros_like(dry)

    def place(at, y, level, pan=0, room=.15, drums=False):
        a = round(at*SR)
        y = y[:n-a]*level
        target = kit if drums else dry
        target[a:a+len(y)] += y[:,None]*np.sqrt([1-pan,1+pan])
        send[a:a+len(y)] += y*room

    for b,bpm in enumerate(TEMPO):
        step = 15/bpm
        root,keys = HARMONY[b%8 if b<16 else b-16 if b<20 else 0]
        slow = b<4 or 12<=b<16
        lift = 8<=b<12 or b>=16

        def clock(i):
            return BAR[b]+step*(i+(.085 if i%2==1 else 0))

        def play(voice,i,midi,length,v,level,pan=0,room=.17):
            y = note(voice,midi,length*step,v,SR,int(rng.integers(1000000)))
            place(clock(i)+rng.uniform(-.004,.004),y,level,pan,room)

        def hit(kind,i,v):
            at = clock(i) + (.011 if kind=='snare' else rng.uniform(-.004,.004))
            amp = dict(kick=.74,snare=.61,rim=.48,hat=.108,open=.105)[kind]
            place(at,drum(kind,v),amp,dict(hat=.31,open=.25,rim=-.2).get(kind,0),
                  .025 if kind=='kick' else .16,True)
            if kind=='kick':
                a=round(at*SR)
                u=np.arange(9600)/SR
                duck[a:a+len(u)] *= 1-.29*v*np.minimum(1,u/.002)*np.exp(-u/.074)

        if b==20:
            hit('kick',0,.79)
            play('velvet',0,38,6,.83,.82)
            for j,k in enumerate([50,57,60,64,65,69]):
                play('felt',j*.16,k,8,.66,.34,-.3+.1*j,.42)
            break
        stop = {3:13,7:14,11:11,15:14,19:12}.get(b,16)
        if b!=12:
            kicks = ([0,7,10],[0,6,11,14],[0,3,10],[0,6,9])[b%4] if not slow else [0,6,11]
            for j,i in enumerate(kicks):
                if i<stop: hit('kick',i,[.98,.72,.88,.61][j])
            for i in ([8] if slow else [4,12]):
                if i<stop: hit('rim' if b<3 or b==13 else 'snare',i,.88 if i==4 else .98)
            if not slow and b%2==0:
                hit('snare',7,.24)
                hit('snare',15,.29)
            for i in range(0,stop,2):
                if (slow and i%4==0) or (b%2 and i==8): continue
                hit('open' if i==14 and b%2==0 else 'hat',i,.57 if i%4 else .29)
            if lift and b%2==0:
                for i in [5,9,13,15]:hit('hat',i,rng.uniform(.17,.31))
            if b in (3,7,15,19):
                for i,v in zip([stop-3,stop-2,stop-1],[.32,.52,.86]): hit('snare',i,v)
        if b!=12:
            bass = [(0,root,4.8,.92),(6,root+12,1.3,.62),(10,root+7,2.2,.76)]
            if not slow:
                bass = [(0,root,2.8,.94),(3,root+12,1,.58),(6,root+7,1.4,.75),
                        (9 if b%2 else 10,root,2,.89),(14,root+12,1.23,.71)]
            for i,m,d,v in bass:
                if i<stop: play('velvet',i,m,min(stop-i,d),v,.92,0,.04)
        stabs = [(0,7.8,.62),(10,3,.48)] if slow else [(0,2.25,.62),(6,2.42,.57),(11,2.9,.69)]
        if b==12: stabs=[(0,12,.7)]
        for i,d,v in stabs:
            if i>=stop:continue
            for j,k in enumerate(keys):
                play('tine' if b!=12 else 'felt',i+.063*j,k,min(d,stop-i),v,.31,-.46+j*.21,.28)
        if not slow:
            for i in ([2,5,7,13] if b%2 else [2,7,11,14]):
                if i<stop:play('mute',i,keys[1],.74,.66,.38,.45,.08)
        # The hook leaves gaps for the snare. A shorter answer displaces the downbeat.
        motifs = [
            [(0,69,2.7),(3,72,.87),(4,74,4.7),(10,72,1.2),(12,69,2.6)],
            [(1,67,2.1),(4,64,3.9),(9,62,1.45),(11,64,1.05),(12,67,2.8)],
            [(0,71,3.9),(5,72,1.6),(7,67,4.4),(13,64,1.5)],
            [(0,65,2),(3,64,1),(4,61,4.2),(10,57,1.5)],
            [(0,65,2.6),(3,69,1),(4,72,4.2),(10,69,1.35),(12,65,2.4)],
            [(1,62,2),(4,65,2.8),(7,67,3.3),(11,69,1),(12,70,2.7)],
            [(0,69,5.2),(6,65,2.1),(9,64,1.7),(11,62,3.8)],
            [(0,61,3.2),(4,64,1.8),(7,67,1.6),(9,70,1.8)]]
        melody=motifs[b%8 if b<16 else b-16]
        if b==12:melody=[(0,65,5.4),(7,69,6.3)]
        if b==13:melody=[(0,70,4.5),(6,69,2.5),(9,67,5.4)]
        if b==19:melody=[(0,65,1.7),(2,64,1.5),(4,61,2.2),(7,64,1.3),(9,69,1.7)]
        for i,m,d in melody:
            if i>=stop:continue
            v=.84 if d>2 else .66
            play('felt',i,m,d,v,.49,.09,.26)
            if lift or b in (1,2,13,14):
                play('reed',i+.065,m-12,d,v,.26,-.13,.23)
            if lift and d>2:play('cedar',i+.08,m-12,d,.71,.26,.39)
    t=np.arange(2*SR)/SR
    mix=dry*duck[:,None]+kit
    for c in range(2):
        ir=noise(t,230,6200)*np.exp(-4.5*t)*np.clip((t-.017)*70,0,1)
        mix[:,c]+=.51*fftconvolve(send,ir/np.linalg.norm(ir))[:n]
    mix=sosfilt(butter(2,29,fs=SR,btype='highpass',output='sos'),mix,axis=0)
    mix[-SR:]*=np.linspace(1,0,SR)[:,None]
    return .91*np.tanh(mix*.765)


if __name__ == '__main__':
    with Path(sys.argv[1]).open('xb') as f, wave.open(f,'wb') as out:
        out.setparams((2,2,SR,0,'NONE',''))
        out.writeframes(np.rint(render()*32767).astype('<i2').tobytes())
