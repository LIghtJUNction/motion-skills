import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
from math import pi
rng=np.random.default_rng(5072)
sr=48000;duration=88;n=sr*duration
D=np.zeros((2,n),np.float32);M=np.zeros_like(D);FX=np.zeros_like(M);leak=np.zeros_like(M)
def tm(t):return np.arange(round(t*sr))/sr
def env(t,a,h,r):return np.minimum(1,t/a)*np.exp(-t/h)*np.minimum(1,np.maximum(0,(t[-1]-t)/r))
def hz(key):return 440*2**((key-69)/12)
def layer(at,x,vol,pan=0,dst=M,send=.1):
 i=round(at*sr);l=min(n-i,len(x))
 if l<1 or i<0:return
 s=x[:l]*vol
 for j,v in enumerate((1-pan,1+pan)):
  dst[j,i:i+l]+=s*v**.5
  if send:leak[j,i:i+l]+=s*(v**.5)*send
def bp(a,low,high):return sosfilt(butter(3,[low,high],fs=sr,btype='band',output='sos'),a)
def noise(t,lo,hi):
 x=bp(rng.standard_normal(len(t)),lo,hi);return x/(x.std()+1e-9)
def tone(at,key,dur,vol,pan=0,kind='bell',decay=0,send=.28):
 t=tm(dur);u=t*hz(key)*2*pi
 if kind=='bell':
  a=np.sin(u+1.32*np.sin(u*2.002)*np.exp(-14*t))+.19*np.sin(4.013*u)*np.exp(-6*t)+.16*np.sin(1.003*u)
  z=env(t,.003,decay or dur*.25,.05)*a
 if kind=='wood':
  z=env(t,.002,decay or .068,.04)*(np.sin(u-.55*np.exp(-t*55))+.25*np.sin(u*2.7)*np.exp(-t*22)+.07*noise(t,550,5300)*np.exp(-t*90))
 if kind=='pad':
  a=np.zeros_like(t)
  for j in [-2,-1,0,1,2]:
   phi=(1+.0025*j)*u+rng.uniform(-1,1)+.13*np.sin(9*t+j)
   a+=np.sin(phi)+.27*np.sin(2*phi+.07)+.155*np.sin(phi*3)+.09*np.sin(phi*4)
  z=a/4*np.sin(pi*t/dur)**.73
 if kind=='chip':
  z=(np.tanh(4*np.sin(u))*.72+.36*np.sin(.5*u))*env(t,.004,decay or .115,.019)
 if kind=='bass':
  z=(np.sin(u+.88*np.sin(u)*np.exp(-t*13))+.25*np.sin(u*2)+np.sin(3*u)*.12)*env(t,.009,decay or .36,.048)
 if kind=='key':
  z=(np.sin(u+.24*np.sin(2*u)*np.exp(-4*t))+.16*np.sin(3.001*u)+.12*np.sin(u*1.005)) *env(t,.009,decay or .55,.12)
 layer(at,z,vol,pan,M,send)
def kick(at,v):
 t=tm(.54)
 a=2*pi*(49*t+3.45*(1-np.exp(-44*t))+.51*(1-np.exp(-340*t)))
 z=(np.tanh(1.6*np.sin(a))*np.exp(-t*10)+.14*noise(t,1200,7200)*np.exp(-260*t))*np.minimum(t*2000,1)
 layer(at,z,v,0,D,.01)
def hat(at,v,dur=.067,p=0):
 t=tm(dur)
 a=noise(t,6900,14900)
 layer(at,a*env(t,.0016,dur*.21,.013),v,p,D,.054)
def sn(at,v):
 t=tm(.25);x=np.zeros_like(t)
 for j in [0,.009,.017]: x+=np.where(t>=j,np.exp(-(t-j)*(58 if j==0 else 24)),0)
 a=noise(t,1000,10000)*.37*x+.8*np.sin(2*pi*178*t-4*np.exp(-t*75))*np.exp(-t*26)
 layer(at,a*env(t,.001,.44,.01),v,.03,D,.14)
def wo(at,dur,v,low=180,hi=5000,p=0,rev=False):
 t=tm(dur)
 e=(np.sin(t*pi/dur)**1.65)
 z=noise(t,low,hi)*e
 if rev:z*=np.exp((t-dur)/(.24*dur))*2
 layer(at,z,v,p,FX,.31)
def arc(at,a,b,dur,v,p=0):
 t=tm(dur);ph=np.cumsum(np.exp(np.linspace(np.log(a),np.log(b),len(t))))*2*pi/sr
 layer(at,np.sin(ph+.22*np.sin(2*ph))*env(t,.006,dur*.52,.04),v,p,FX,.16)
def knock(at,v,p=0,steel=False):
 t=tm(.44)
 z=noise(t,880,14000)*np.exp(-t*255)*.55
 for j,f in enumerate([790,1425,3710,5681,6140] if steel else [377,654,1055,2290,3328]):
  z+=np.sin(t*2*pi*f)*np.exp(-t*((19 if steel else 49)+j*7))/(j+1)
 layer(at,z*env(t,.0008,.52,.04),v,p,FX,.17)
# A plucked three-note figure, developed as a broken chord, bass and digital response.
chords=[(38,[50,57,60,65,76]),(34,[53,57,62,65,72]),(41,[53,60,64,69,72]),(36,[55,58,62,67,76]),(31,[50,53,58,65,69])]
for bar in range(44):
 at=bar*2
 ix=([0,1,2,3,0,1,2,3,0,0,1,4,1,3,2,3,0,1,2,3,4,1,3,0,3,0,0,4,1,3,2,0,1,3,0,1,2,3,0,1,4,3,0,0])[bar]
 root,notes=chords[ix]
 air=34<=at<44 or 62<=at<68
 dance=4<=at<18 or 20<=at<32 or 44<=at<50 or 56<=at<62 or 68<=at<84
 strength= .92 if dance else .58 if air else .41
 if at in [52,54,86]:continue
 for j,note in enumerate(notes):
  tone(at+.02*j,note,3.28 if air else 2.34,.052*strength*(1.24 if air else .92),-.68+j*.32,'pad',send=.28)
 if at in [0,2,6,10,14,18,20,24,28,32,34,36,38,40,44,46,50,56,58,60,62,66,70,74,78,82,84]:
  for j,k in enumerate(notes[1:]):
   tone(at+j*.013,k,1.48,.044 if not air else .078,pan=(-1)**j*.33,kind='key')
 if at>=84:
  tone(84,38,3,.21,kind='bass',decay=1.3);continue
 if at not in [0,32,50]:
  if dance:
   pat=[(.05,.53,0),(.725,.25,12),(.975,.36,0),(1.38,.22,7),(1.735,.22,12)] if bar%2 else [(.04,.36,0),(.395,.33,0),(.864,.48,7),(1.33,.32,12),(1.73,.29,0)]
  else:pat=[(.05,1.82,0)]
  for offset,dd,dk in pat:tone(at+offset,root+dk,dd,.176 if dance else .107,kind='bass',decay=.38 if dance else 1.3,send=.01)
 if dance and at!=60:
  beat=([0,.75,1,1.625] if bar%4==1 else [0,.875,1.25] if bar%4==0 else [0,.5,1,1.5])
  for j,t in enumerate(beat):kick(at+t,.43 if not j else .31)
  for j in range(8):
   if j%2 or j==6:
    hat(at+.25*j,.038 if j%2 else .017,.142 if j%2 and bar%4 else .06,(-1)**(j//2)*.37)
   if bar%3==2:hat(at+.25*j+.132,.018,.04,.47)
  for j in [.5,1.5]:sn(at+j,.17 if at<44 else .13)
  if bar%4==3:
   for j in range(3):knock(at+1.685+.076*j,.042+j*.021,.2*j-.3)
 if dance or air:
  times=[0,.255,.615,.88,1.245,1.5,1.748] if not air else [0,.75,1.5]
  pattern=[1,3,2,0,1,2,3] if bar%2 else [2,1,3,2,0,3,1]
  for j,o in enumerate(times):
   if bar%3==0 and j in [1,4]:continue
   kind='chip' if 44<=at<50 else ('key' if air else ('bell' if at<18 or at>=68 else 'wood'))
   note=notes[pattern[j]]+(12 if j in [1,4,6] or air else 0)
   tone(at+o,note,.78 if kind!='chip' else .20,(.048 if dance else .059)*(1 if j%2==0 else .78),.56*np.sin(j*4+bar),kind,send=.4)
for at in [0,8,24,34,56,68,76,84]:
 for j,(tim,key) in enumerate([(0,74),(.38,81),(.75,76),(1.48,72),(1.75,69),(2.25,67),(2.75,69)]):
  if at==84 and j>2:break
  kind='bell' if at!=56 else 'wood'
  tone(at+tim,key,1.25,.071 if at!=34 else .097,(-1)**j*.23,kind,send=.44)
# The press, iris folds, selector notches, quadrature sweep.
for j in range(12):tone(.022*j,53+[0,3,7,10,14][j%5]+12*(j//5),.12,.044,j/9-.55,'wood')
for at in [.5,1.5,2.75,5.5,9,14.5,18,32,34,42.5,50,55.5,59,62,65.5,70,74.5,80,84]:
 kick(at,.35);wo(at-.33,.41,.052,84,2600,.12,True)
for j in range(6):knock(.62+.043*j,.065,-.48+.17*j)
wo(2.6,1.03,.034,390,13900);arc(3.53,120,52,.58,.14)
for j in range(24):hat(3.55+j*.038,.042,.075,-.45+j/26)
for at in [6.58,6.89,7.15,7.406,7.718,8.15]:
 knock(at,.16);tone(at,79,.19,.046,.1,'wood')
arc(9.21,180,734,.53,.048,-.45)
for j in range(7):tone(10+j*.5,74+(j%2)*12,.24,.065,.4,'wood')
wo(13.22,2.6,.023,420,8000,.42);wo(16.3,1.69,.04,220,4300,-.36,True)
# metal and clock
for j in range(48):
 at=18+.0625*j
 if j%7 not in [3,6]:knock(at,.047+(j%4==0)*.057,np.sin(j*.62)*.63,True)
for at in [21.5,22,22.5,23.5,24,24.48,24.77,25.01,25.49,27.5,29.5,31.5]:
 knock(at,.153,.2,True);arc(at,223,61,.18,.16)
for j in range(52):
 if j%4!=3:knock(25.52+j*.112,.032*rng.uniform(.45,1.6),.54*np.cos(j*.61),True)
wo(20,2,.031,52,1600);wo(31.16,2.87,.057,64,3900,0,True)
# water, air and glass notes
for at in [34.1,36,37.71,39.9,42.5]:wo(at,2.27,.026,112,2800,rng.uniform(-.62,.59))
for j in range(33):tone(34.1+rng.random()*8, [81,84,86,89,93][j%5],.63,.017,rng.uniform(-.79,.79),'bell')
wo(42.35,1.96,.041,60,4000,-.05,True)
for at in [44.5,46.5,48.5]:
 for j,g in enumerate([65,69,72,79]):tone(at+j*.08,g,.15,.053,-.3+.2*j,'chip')
# Bird, soft impacts, two-sided flight and return to the solar wind.
for at in [50.5,51.12,51.5,52.36,52.52,53,53.25,53.75,54,55.5]:knock(at,.13,-.3)
arc(51.46,734,1380,.12,.055);arc(51.68,1040,844,.13,.05)
arc(52.5,235,78,.22,.14);arc(53,731,145,.31,.114);arc(54,152,906,.46,.145,.4)
arc(55.23,860,142,.24,.091,.45)
for j in range(7):wo(55.53+j*.466,.29,.045,180,5100,(-1)**j*.33)
wo(59.84,1.55,.055,210,5600);wo(61.86,4.49,.045,150,1900)
for j in range(30):tone(62.4+j*.175, [74,81,86,88,89,96,91][j%7],.85,.014,.74*np.sin(j*3.),'bell',send=.66)
for at in [65,69.5,71.5,72.95,75.1,77.5,79.67,81.5,83.35,84.51]:
 wo(at-.42,.72,.038,120,3800,.21)
for at in [75.5,76.25,77.5,78.25,79,79.5,81,82,82.5,83,83.25,83.5,84.5,85.25]:
 knock(at,.095,.04,at<79)
# A small asymmetric room and isolated offbeat echoes.
mix=np.zeros_like(M)
for ch in range(2):
 ti=tm(1.82)
 ir=bp(rng.standard_normal(len(ti)),270,8200)*np.exp(-4.1*ti)*np.minimum(1,ti*42)
 ir[:1100]=0;ir*=.93/np.linalg.norm(ir)
 reverb=fftconvolve(leak[ch],ir.astype(np.float32))[:n]
 m=M[ch]+reverb
 for j in range(1,4):
  delay=round(sr*(.375*j+.008*ch));m[delay:]+=(.43**j)*leak[(ch+j)%2,:-delay]
 mix[ch]=m+FX[ch]+D[ch]
mix[:,-sr:]*=np.linspace(1,0,sr)**2
mix=np.tanh(mix*1.48)*.9
print('peak',abs(mix).max(),'rms',np.sqrt(np.mean(mix**2)),'corr',np.corrcoef(mix[:,::10])[0,1])
wavfile.write('sun.wav',sr,(mix.T*32767).astype(np.int16))
