import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import cv2 as cv,skia as sk,numpy as np,subprocess,sys,ctypes as ct,time
from math import *
cv.setNumThreads(1)
from functools import lru_cache
W,H=1920,1080
B='08090e';K='17171a';O='ff5127';P='f5efdf';WHT='fffff7';Y='f9d746';C='3646e7'; L='becbee'
def sat(x): return min(1,max(0,x))
def S(x):x=sat(x);return x*x*(3-2*x)
def E(t,a,b):return S((t-a)/(b-a))
def q(x):x=sat(x);return x**3*(10-15*x+6*x*x)
def Q(t,a,b):return q((t-a)/(b-a))
def mix(a,b,s):return a+(b-a)*s
def col(a,b,s):return ''.join('%02x'%max(0,min(255,round(mix(x,y,s)))) for x,y in zip(bytes.fromhex(a),bytes.fromhex(b)))
@lru_cache(2000)
def hexcolor(c):return int('ff'+c,16)
def paint(c,a=1,w=0):
 p=sk.Paint(AntiAlias=True)
 if type(c)==str:p.setColor(hexcolor(c))
 else:p.setShader(c)
 p.setAlphaf(sat(a))
 if w:p.setStyle(sk.Paint.kStroke_Style);p.setStrokeWidth(w);p.setStrokeCap(sk.Paint.kRound_Cap);p.setStrokeJoin(sk.Paint.kRound_Join)
 return p
def grad(x,y,u,v,*cc):return sk.GradientShader.MakeLinear([(x,y),(u,v)],[hexcolor(k) for k in cc])
def radial(x,y,r,*cc):return sk.GradientShader.MakeRadial((x,y),r,[hexcolor(k) for k in cc])
def dot(x,y,r,c,a=1,w=0):
 if r>.01 and a>.001: d.drawCircle(x,y,r,paint(c,a,w))
def rec(x,y,w,h,c,a=1,r=0):
 if a>.001:d.drawRoundRect(sk.Rect.MakeXYWH(x,y,w,h),r,r,paint(c,a))
def path(pts,closed=False):
 z=sk.Path();z.moveTo(*pts[0])
 for xy in pts[1:]:z.lineTo(*xy)
 if closed:z.close()
 return z
def poly(pts,c,a=1,w=0):d.drawPath(path(pts,not w),paint(c,a,w))
def ln(x,y,u,v,c,w=1,a=1):d.drawLine(x,y,u,v,paint(c,a,w))
def tr(x=960,y=540,k=1,ang=0):
 d.save();d.translate(x,y);d.scale(k,k);d.rotate(ang)
def end():d.restore()
def screen(c):
 if type(c)==str:d.clear(hexcolor(c))
 else:rec(0,0,1920,1080,c)
fontpath=os.environ.get('SUN_FONT','/usr/share/fonts/opentype/urw-base35/NimbusSans-Bold.otf')
@lru_cache
def font(sz=400,name=fontpath):
 f=sk.Font(sk.Typeface.MakeFromFile(name),sz);f.setSubpixel(True);return f
def text(st,x,y,sz,co,a=1):
 f=font(sz);d.drawString(st,x-f.measureText(st)/2,y,f,paint(co,a))
@lru_cache
def word(s):
 f=font(400);out=[];x=0
 for ch,g,w in zip(s,f.textToGlyphs(s),f.getWidths(f.textToGlyphs(s))):
  if ch!=' ':
   z=f.getPath(g);bb=z.computeTightBounds()
   if ch=='i':
    z=sk.Path();z.addRect(sk.Rect.MakeLTRB(bb.left(),-212,bb.right(),0))
   out.append((x, ch,z,bb.centerX()))
  x+=w-(16 if ch!=' ' else 48)
 return [(a-x/2,b,c,m) for a,b,c,m in out]
def lettering(s,x,y,k,co,carry=0,phase=None,ink=None):
 tr(x,y,k)
 for j,(cx,ch,z,midx) in enumerate(word(s)):
  h=1 if phase is None else .03+.97*Q(phase-j*.038,0,.41)
  d.save();d.translate(cx,141);d.scale(1,h)
  d.drawPath(z,paint(co));d.drawPath(z,paint(co,1,3))
  if ch=='i' and ink:dot(midx,-270,35,ink)
  d.restore()
 end()
def init():
 global d,buf,surf
 buf=np.empty((1080,1920,4),np.uint8);surf=sk.Surface(buf,sk.kRGBA_8888_ColorType,sk.kOpaque_AlphaType);d=surf.getCanvas()
def plate():
 surf.flushAndSubmit();return cv.cvtColor(buf,cv.COLOR_RGBA2RGB)
def put(arr):
 d.drawImage(sk.Image.fromarray(arr,colorType=sk.kRGB_888x_ColorType) if arr.shape[2]==4 else sk.Image.fromarray(cv.cvtColor(arr,cv.COLOR_RGB2RGBA),colorType=sk.kRGBA_8888_ColorType),0,0)
def letteri(s):
 return next(x+m for x,c,z,m in word(s) if c=='i')
def intro(t):
 # One press, two imprints
 if t<2:s='motion';k=1.31
 else:s='skills';k=1.65
 u=t if t<2 else t-2
 bg,fg=(P,B) if t<2 else (B,P)
 screen(bg)
 if t<.60:
  tr(960,540,1,90*Q(t,0,.56))
  for j in range(23):
   p=Q(t-j*.008,0,.40)
   x=(j-11)*(48+23*sin(pi*p))*(1-p)
   dot(x,0,(21+170*p)*(1-abs(j-11)*.036),col(O,B,abs(j-11)/11))
  dot(0,0,20+171*Q(t,0,.4),O)
  end()
  return
 if t<2:
  z=Q(t,.6,1.20);y=mix(540,501,z)
  phase=t-.6
  for j in range(5,0,-1):
   if phase<.7 and phase>.042*j:lettering(s,960, y+24*j*(1-z),k,col(O,P,j/6),phase=phase-.042*j)
  lettering(s,960,y,k,fg,phase=phase if phase<.8 else None)
  x=960+letteri(s)*k*z;yy=mix(540,y-129*k,z)-165*sin(pi*z)
  rr=mix(191,35*k,z)
  dot(x,yy,rr+4,bg);dot(x,yy,rr,O)
  if t>1.52:
   r=Q(t,1.52,2)
   d.save();z=sk.Path();z.addCircle(x,yy,46+1450*r);d.clipPath(z,True);screen(B)
   lettering('skills',960,501,1.65,P,ink=O)
   d.restore()
 else:
  # index dot detaches, its shadow reveals the next cut
  m=Q(t,2.38,3.28);j=Q(t,2.8,3.55)
  y=501;tx=960+letteri(s)*k
  x=mix(tx,960,m);yy=mix(y-129*k,540,m)-110*sin(pi*m)
  lettering(s,960,y,k,fg)
  dot(x,yy,58+510*j,O)
  if t>2.72:
   base=plate()
   # Halftone along a moving circle edge
   s0=22
   im=cv.resize(base,(88,50),interpolation=cv.INTER_AREA)
   screen(B)
   for row in range(50):
    for i in range(88):
     a=im[row,i]
     if a[0]<32:continue
     px=(i+.5)*W/88;py=(row+.5)*H/50
     dz=hypot(px-x,py-yy)
     ri=1-Q(t,2.8+dz/1900,3.28+dz/1900)
     dot(px,py,(3+7.5*ri)*int(a[0])/255*(1-Q(t,3.17,3.50)),O if a[1]<160 else P)
   dot(x,yy,58+505*j,O)
   if t<2.88:
    d.drawImage(sk.Image.fromarray(cv.cvtColor(base,cv.COLOR_RGB2RGBA),colorType=sk.kRGBA_8888_ColorType),0,0,sk.SamplingOptions(),paint(P,1-Q(t,2.72,2.88)))
def paper(t):
 # Folded radial book, alternating mountain and valley creases
 screen(B);u=t-3.5
 tr(960,540,1, -120*Q(u,.1,2.45)-u*9)
 n=44;wave=Q(u,0,.85);z=Q(u,1.23,2.28);near=Q(u,1.64,2.30)
 R=mix(563,490,wave)+(1-cos(2*pi*wave))*100-189*z
 R2=R*(1-.12*wave)
 h=44+90*wave+56*sin(pi*z)
 for j in range(n):
  a=j*tau/n;b=(j+1)*tau/n
  rin=1+158*wave
  def pt(l):
   th=l*tau/n;q=l%2
   r=mix(R,R2,q)
   p=(r*cos(th),r*sin(th)+q*h*.28*wave)
   return p
  def inside(l):
   th=l*tau/n-.79*wave
   return (rin*cos(th),rin*sin(th))
  c1=col('ff5425','b7240a' if j%2 else 'ffbc5d',wave*(.62+.36*cos(3*a+u*3)))
  c2=col('ff5127','f22a09' if j%2 else 'ff733b',wave)
  c3=col('ff5127','7b180a' if j%2 else 'ffdf84',wave)
  i0,i1=inside(j),inside(j+1);o0,o1=pt(j),pt(j+1)
  poly([i0,i1,o1,o0],grad(*i0,*o1,c3,c2,c1))
  ln(*i0,*o0,c1,1.15,.8)
  poly([i0,i1,o1],P if j%2 else B,wave*.13)
 dot(0,0,3+158*wave,O);dot(0,0,140*wave,B)
 dot(0,0,77*wave,O)
 end()
 if near>0:
  d.save();mask=sk.Path();mask.addCircle(960,540,near*1140);d.clipPath(mask,True)
  carousel(t);d.restore()
def symbol(x,y,r,j,t):
 if r<.5:return
 if j%6==0:
  dot(x,y,r,O)
 elif j%6==1:
  tr(x,y,1,t*49);dot(0,0,r,C);dot(.50*r,0,.67*r,P);end()
 elif j%6==2:
  tr(x,y,1,-t*24)
  for i in range(13):
   d.rotate(360/13);rec(-r*.11,-r,.22*r,r*1.12,K,1,.06*r)
  end()
 elif j%6==3:
  for i in range(7):dot(x,y,r*(1-i/7),C if i%2==0 else P)
 elif j%6==4:
  tr(x,y,1,t*67)
  for i in range(6):
   d.rotate(60);dot(0,.53*r,.48*r,O)
  dot(0,0,r*.36,P);end()
 else:
  tr(x,y,1,45);rec(-.78*r,-.78*r,1.56*r,1.56*r,B,r=.245*r);dot(0,0,r*.45,P);end()
def carousel(t):
 screen(P);u=t-6;f=mix(1,6,Q(t,6,8.30))+.048*sin(17*u)*E(u,2.22,2.31)*E(u,2.62,2.26);m=Q(u,2.48,3.18)
 active=int(f+.5);cel=floor(13*max(0,min(u,2.3)));candidates=[]
 for i in range(-2,10):
  offset=i-f
  a=exp(-offset**2*1.6);r=117+a*92
  if i!=6:r*=1-m
  else:r=mix(r,178,m)
  x=960+offset*468
  if r>1 and -300<x<2220:
   vv=E(u,-.4,.2)*E(u,2.51,2.23)
   pulse=exp(-9*abs(offset))*vv
   tr(x,540+55*(1-a)*vv)
   d.scale(1-.28*vv*(1-a),1+.075*pulse)
   symbol(0,0,r,i,t)
   end()
   if abs(offset)<2.5:candidates.append((i,x))
 # hand-drawn bracket on a fixed axis
 for n in range(4):
  tr(960,540,1,90*n)
  stroke=[(-254+sin(i*3+cel*22+n)*2.2,-170-i*8)for i in range(11)]+[(-253+i*8,-253+sin(i*3+cel+n)*2)for i in range(11)]
  poly(stroke,K,1-m,4);end()
 for i in range(6):
  dot(850+i*44,907,7 if i==active%6 else 4,O if i==active%6 else K,1-m)
 if m>0:
  d.save();z=sk.Path();z.addCircle(960,540,200+m*937);d.clipPath(z,True);screen(B);dot(960,540,178,O);d.restore()
def scope(t):
 u=t-9
 v=Q(u,0,.85);freq=max(0,u-.38)
 split=Q(u,1.67,2.38)
 dots=Q(u,3.3,4.7)
 off=Q(u,3.97,5.3)
 screen(B)
 x=960-526*v
 rad=178-18*v
 # rolling signal from a clockwork wheel, two related harmonics
 for n in [2,1]:
  amp=min(1,split*2) if n==2 else 1
  y=540+(1 if n==2 else -1)*216*split
  if amp<.001:continue
  a=freq*pi*1.6*n
  c=O if n==1 else L
  def polar(ang,r=rad):return (x+cos(ang)*r,y-sin(ang)*r)
  def graph(z):return (x+rad+74+1030*z, y-rad*sin(a-5*pi*n*z))
  alive=amp*(1-off)
  dot(x,y,rad,c,(1-v)*alive)
  dot(x,y,rad,c,alive,2.5)
  for j in range(60):
   ang=j*tau/60
   ln(*polar(ang,rad+12),*polar(ang,rad+(26 if j%5==0 else 16)),P,2,alive*v*.86)
  ln(*polar(a),x,y,P,2,alive*v)
  ln(*polar(a),*graph(0),c,1.6,alive*v)
  ln(*graph(0),*graph(0),P,1,alive)
  dot(x,y,5,P,alive);dot(*polar(a),26,c,alive*v)
  dot(*graph(0),9,P,alive*v)
  for j in range(37):
   ln(x+rad+74+j*28,y,x+rad+74+j*28+5,y,P,1.4,alive*v*.48)
  if v>.01:
   for jj in range(4,0,-1):
    tail=sin(pi*min(1,v))*.15+split*(1-dots)
    if tail>0:poly([(X,Y+(y-Y)*jj*.115) for X,Y in [graph(v*j/260) for j in range(261)]],c,alive*tail*(1-jj*.175)*.5,2)
   poly([graph(v*j/359) for j in range(360)],c,alive*(1-dots*.96),7)
   for j in range(111):
    sx,sy=graph(j/110);k=j+111*(n-1)
    b=k*2.39996323+2*off+.07*t
    r=390*sqrt(k/222)
    X=mix(sx,960+r*cos(b),off);Y=mix(sy,540+r*sin(b),off)
    dot(X,Y,(6+4*sin(j*pi/110))*dots,c)
  if split>0:text('×1' if n==1 else '×2',142,y+12,39,P,alive*split)
def flow(t):
 u=t-14.25
 screen(B)
 h=Q(u,0,.65);v=Q(u,.12,2.65);finish=Q(u,2.65,3.65)
 # turn the two trace populations into the windings of a rotating torus
 tr(960,540,1+.42*sin(pi*v),-45*v)
 a=tau*(u*.25)
 for k in range(222):
  b=k*2.39996323+2+.07*t;radius=390*sqrt(k/222)
  group=k//111
  ang=k%111*tau/111+u*1.7
  r=(372-66*v)+102*cos(ang*3+a+group*pi)
  x=mix(radius*cos(b),cos(ang)*r,h);y=mix(radius*sin(b),r*sin(ang)*cos(u*1.15)+102*sin(ang*3+a+group*pi)*sin(u*1.15),h)
  c=L if group else O
  amp=sin(pi*v)
  if amp>0:
   for j in range(1,36):
    f=j/36
    theta=ang-f*amp*(.85+.7*v)
    rr=(372-66*v)+102*cos(theta*3+a+group*pi)+6*sin(j*3)
    X=mix(radius*cos(b),cos(theta)*rr,h);Y=mix(radius*sin(b),rr*sin(theta)*cos(u*1.15)+102*sin(theta*3+a+group*pi)*sin(u*1.15),h)
    dot(X,Y,(3.75-1.7*f)*amp,c,1-f*.83)
  r2=finish*155
  dot(mix(x,cos(ang)*r2,finish),mix(y,sin(ang)*r2,finish),(7.4+1.6*cos(ang*3))*(1-finish),c)
 end()
 dot(960,540,178.2*Q(u,2.77,3.55),O)
def start(t):
 if t<3.5:intro(t)
 elif t<5.8:paper(t)
 elif t<9:carousel(t)
 elif t<14.25:scope(t)
 else:flow(t)
 return plate()
def sheet(fn,ts,name,cols=4,w=404):
 out=[]
 for t in ts:
  a=cv.resize(fn(t),(w,round(w*9/16)),interpolation=cv.INTER_AREA);out.append(a)
 while len(out)%cols:out.append(out[-1])
 cv.imwrite(name+'.jpg',np.vstack([np.hstack(out[i:i+cols]) for i in range(0,len(out),cols)])[:,:,::-1],[1,91])
def render(fn,start,count,file):
 pipe=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-threads','2','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','30','-i','-','-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-vcodec','libx264','-crf','15','-preset','veryfast','-threads','3','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',file+'.mp4'],stdin=subprocess.PIPE)
 tt=time.time()
 for i in range(count):
  a=fn(i/30+start)
  pipe.stdin.write(a.tobytes())
  if not i%60:print(file,i,round(time.time()-tt,1),flush=True)
 pipe.stdin.close();assert pipe.wait()==0
if __name__=='__main__':
 init()
 if 'render' in sys.argv:render(start,0,540,'head')
 else:sheet(start,[0,.39,.75,1,1.35,1.7,2.3,2.86,3.24,3.7,4.36,5.2,6.15,7.55,8.45,9.5,10.6,11.2,12.6,13.8,14.25,14.95,15.75,16.5,17,17.4,17.65,17.95],'headtest')
