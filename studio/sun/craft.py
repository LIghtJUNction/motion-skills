"""Sun bird / clay, chalk and analogue flight. Render from this directory.
Requires Python 3, numpy, opencv-python, skia-python, ffmpeg and a C++17 compiler.
g++ craft.cpp -O3 -std=c++17 -ffast-math -fPIC -shared -o craftshade.so
python craft.py render
"""
import os
os.environ['OMP_NUM_THREADS']='1'
os.environ['OPENBLAS_NUM_THREADS']='1'
from math import *
import numpy as np, cv2, ctypes as c
import subprocess, sys, time
cv2.setNumThreads(1)
H,W=1080,1920
ivory=(245,239,223)
dark=(8,9,14)
flame=(255,81,39)
rng=np.random.default_rng(2821)
noise=lambda size: cv2.resize(rng.standard_normal((round(H/size),round(W/size)),dtype=np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
fine=noise(1)
clay=noise(18)*.46+noise(8)*.28+noise(3.2)*.158+noise(48)*.29+noise(1.7)*.06
lib=c.CDLL('./craftshade.so')
ptr=lambda a: c.c_void_p(a.ctypes.data)
lib.init(ptr(clay),ptr(fine))
def vec(x,y): return np.array([x,y])
def rot(a): return np.array([[cos(a),-sin(a)],[sin(a),cos(a)]])
def unit(u):return min(1.,max(0.,u))
def sm(u):
 u=unit(u)
 return u*u*(3-2*u)
def slide(f,a,b):return sm((f-a)/(b-a))
def at(f,k):
 for v,w in zip(k,k[1:]):
  if f<=w[0]:
   u=slide(f,v[0],w[0])
   return np.array(v[1:])*(1-u)+np.array(w[1:])*u
 return np.array(k[-1][1:],float)
def bodyCurve(P,n):
 p=np.array(P)
 t=np.linspace(0,1,n)[:,None]
 return (1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*t**2*(1-t)*p[2]+t**3*p[3]
def pose(f):
 # Skull, tilt, bill spread, eye blink, shoulder abscissa
 x,y,a,m,blink,b=at(f,[
 (0,-490,420,.14,0,1,-420),(12,-409,422,.1,0,1,-350),
 (25,75,323,-.09,0,1,-72),(34,209,365,.06,0,1,43),
 (38,222,352,.03,0,.08,58),(41,231,347,.04,0,1,63),
 (49,203,258,.26,.003,1,84),(55,208,274,.25,.01,1,85),
 (62,144,315,.16,.08,1,55),(67,124,347,.04,.3,1,43),
 (73,180,360,-.05,.65,.74,73),(80,314,349,-.01,.563,1,135),
 (84,334,346,0,.51,1,182),(90,334,346,0,.341,.1,196),
 (95,334,346,0,.45,1,201),(100,337,337,-.015,.421,1,210),
 (108,297,395,.17,.416,1,194),(112,300,398,.18,.391,.19,193),
 (120,291,319,-.32,.455,1,172),(124,276,290,-.44,.64,1,165),
 (131,251,307,-.5,.048,1,134),(139,253,320,-.54,.04,1,120),
 (145,269,338,-.488,.18,1,130),(151,288,350,-.405,.62,1,158),
 (157,312,362,-.343,.49,.15,186),(161,318,380,-.329,.408,.83,190),
 (168,319,366,-.364,.438,1,191)])
 p=vec(x,y); R=rot(a)
 q=p+R@vec(306,14)
 if f<84:q=vec(640,360)
 if f<=84:rx,ry=115.2,115.2
 else:
  s=(.45-min(.52,m))
  rx,ry=118+120*s,244*m/sqrt(1+m*m)
  if f>=120:
   u=unit((f-120)/37)
   start=vec(291,319)+rot(-.32)@vec(306,14);end=vec(312,362)+rot(-.343)@vec(306,14)
   q=start*(1-u)+end*u+vec(426*u*(1-u),-448*u*(1-u))
   rx,ry=115-8*sin(pi*u),101+6*sin(pi*u)
   if f>=157:
    q=p+R@vec(306,14);rx,ry=117+120*s,244*m/sqrt(1+m*m)
 return p,R,a,m,blink,b,q,rx,ry
def drawclay(f):
 p,R,a,m,blink,b,q,rx,ry=pose(f)
 ell=[]
 def egg(P,x,y,z,r,col,t=0):
  ell.append([*P,x,y,z,r,t,col])
 def tube(points,width,z,col,depth=.88):
  for i,v in enumerate(points):
   k=i/(len(points)-1)
   w=width(k)
   egg(v,w,w,z(k) if callable(z) else z,max(w*depth,2),col)
 if f>=14:
  x,y=p
  egg(vec(b-67,718),266,198,64,111,1,-.22)
  # arched neck
  neck=bodyCurve([vec(b+35,618),vec(b+42,448),vec(x-169,y+45),p],83)
  tube(neck,lambda t:90-142*t+113*t*t,103,1)
  # folded wing and ridges
  egg(vec(b-113,710),227,151,155,65,2,-.45)
  for i in range(4):
   egg(vec(b-130-28*i,656+42*i),160-i*4,35,197,28,8 if i==0 else 2,-.53-i*.046)
  head=lambda x,y:p+R@vec(x,y)
  for i in range(3):
   n=bodyCurve([head(-34,-45+i*19),head(-97,-102+i*25),head(-169,-72+38*i),head(-220+23*i,-128+61*i+7*sin(f*.13+i))],60)
   tube(n,lambda u:24*(1-u**1.2)+2,97,2 if i==0 else 1)
  egg(p,110,94,116,89,1,a+.04)
  egg(head(-18,40),82,67,118,80,1,a)
  for s in [-1,1]:
   for k in np.linspace(0,1,160):
    w= (34 if s<0 else 23)*(1-k**1.22)+1.9
    egg(head(57+258*k,14+s*(m*(258*k-5)+w*sqrt(1+m*m)+2)),w,w,160-29*k,54*(1-k)+7,3 if s<0 else 6)
  egg(head(97,-6-38*m),12,4,210,3,6,a-atan(m))
  # clay eye
  center=head(8,-16)
  egg(center,42.2,43,196,23,1,a)
  eyeh=max(.03,blink)
  egg(center,35,35*eyeh,225,18,5,a)
  if blink>.22:
   egg(center,28,28*eyeh,236,14,4,a)
   gaze=(q-center)/np.linalg.norm(q-center)
   gaze[1]*=eyeh
   eye=center+gaze*13
   egg(eye,14.5,16*eyeh,248,10,6,a)
   egg(eye+R@vec(-4,-5*eyeh),4.1,4.1*eyeh,256,3,9,a)
  if blink<.5:egg(center,34,5.5,242,4,6,a)
  # Three engraved neck feather ridges
  for i in range(3):egg(head(-49+i*16,52+i*5),5,15,192,5,2,a+.64)
 egg(q,rx,ry,112,100,7)
 e=np.array(ell,np.float32); sh=np.zeros((H,W),np.float32)
 lib.build(ptr(e),len(e),ptr(sh))
 sm=cv2.resize(sh,(W//6,H//6),interpolation=cv2.INTER_AREA)
 near=cv2.resize(cv2.GaussianBlur(sm,(0,0),1.5),(W,H))
 blur=cv2.resize(cv2.GaussianBlur(sm,(0,0),5),(W,H))
 img=np.empty((H,W,3),np.uint8)
 lib.shade(ptr(img),ptr(blur),ptr(near),c.c_float(slide(f,2,15)),int(f)%17)
 return img
def write(n,a):cv2.imwrite(n,cv2.cvtColor(a,cv2.COLOR_RGB2BGR))
def sheet(name,imgs,n=3,w=480):
 h=round(w*9/16);imgs=[cv2.resize(i,(w,h),interpolation=cv2.INTER_AREA) for i in imgs]
 while len(imgs)%n:imgs.append(np.zeros_like(imgs[0]))
 out=np.concatenate([np.concatenate(imgs[i:i+n],axis=1) for i in range(0,len(imgs),n)],axis=0)
 write(name,out)
if __name__=="__main__" and 'clay' in sys.argv:
 start=time.monotonic()
 sheet('craft_clay.jpg',[drawclay(i) for i in [0,15,24,34,49,66,73,84,90,100,112,120,138,151,161]])
 write('craft_still.png',drawclay(97))
 print(time.monotonic()-start)

import skia
C=skia.Color
COAL=(14,23,37)
BLUE=(39,74,149)
SKY=(113,173,214)
GOLD=(255,185,32)
MILK=(255,247,219)
def drawLine(P,color,w=3,loop=False,fill=None):
 path=skia.Path()
 path.moveTo(*P[0])
 for p in P[1:]:path.lineTo(*p)
 if loop:path.close()
 if fill is not None:can.drawPath(path,skia.Paint(Color=C(*fill),AntiAlias=True))
 if color and w>0:can.drawPath(path,skia.Paint(Color=C(*color),StrokeWidth=w,Style=skia.Paint.kStroke_Style,StrokeCap=skia.Paint.kRound_Cap,StrokeJoin=skia.Paint.kRound_Join,AntiAlias=True))
def bez(P,n=18):
 v=[]
 for i in range(0,len(P)-1,3):v.extend(bodyCurve(P[i:i+4],n).tolist())
 return np.array(v)
def oval(p,rx,ry,fill,col=None,w=3):
 rect=skia.Rect.MakeXYWH(p[0]-rx,p[1]-ry,2*rx,2*ry)
 if fill:can.drawOval(rect,skia.Paint(Color=C(*fill),AntiAlias=True))
 if col:can.drawOval(rect,skia.Paint(Color=C(*col),AntiAlias=True,StrokeWidth=w,Style=skia.Paint.kStroke_Style))
def localpoint(p,a=0,s=1):
 can.save();can.translate(*p);can.rotate(a*180/pi);can.scale(s,s)
def wcurve(points,c,w=4,fill=None):
 drawLine(bez(points),c,w,fill is not None,fill)
def inkwings(phase,far,colors,shape=False):
 bg,main,hi,sec=colors
 if far:
  main,hi=sec,main
  if not shape:hi=SKY
 flap=cos(phase)
 broken=cos(phase-.82)
 tilt=sin(phase)
 leading=vec(145,-219*flap-44)
 tip=vec((-110 if far else -230)+88*tilt,-236*broken-248*flap-18)
 ctrl=vec(266,-265*flap-74)
 if far:
  tip+=vec(145,-15)
  leading+=vec(15,0)
 start=vec(132,36)
 edge=bez([start,vec(195,21),ctrl,leading,leading+vec(-28,8),tip+vec(100,119*broken),tip])
 outer=np.array([tip,
                  tip+vec(-155+105*tilt,86*broken),
                  vec(-229,-72*flap-66*broken-6),
                  vec(-174,44)])
 E=bodyCurve(outer,8)
 line=edge.tolist()
 for i in range(7):
  q=E[i]; end=E[i+1]; dr=end-q
  split=vec(86,-31)-q
  line.extend(bez([q,q+split*(.47-.048*i),end+split*.09,end]).tolist())
 line.extend(bez([E[-1],vec(-74,91),vec(123,114),start]).tolist())
 drawLine(line,hi,6,True,main)
 if not shape:
  for i in range(1,7):
   q=E[i]
   dr=vec(106,-19)-q
   wcurve([q,q+dr*.23,q+dr*.60+vec(12,cos(phase)*23),q+dr*.76],bg,5)
  for j in range(3):
   u=.32+j*.12
   row=E[1:]*(1-u)+vec(100.,-18.)*u
   for q in row:
    dv=(vec(118,-25)-q)*.16
    drawLine([q,q+dv],hi,4-j*.4)
  wcurve([vec(147,20),vec(187,-50*flap),leading+vec(-9,9),leading+vec(-48,18)],hi,3)

def skbird(f,offset=(0,0),trail=None):
 # Scene in head coordinates, then independent shoulder and skull rotation
 u=slide(f,168,211); theta=(f-182)*pi/15
 offset=np.array(offset)
 amplitude=u
 bx=-131-344*u
 by=330-222*u+30*cos(theta+.4)*u
 spd=slide(f,275,319)
 tz=max(0,f-275)/40
 P=at(f,[(165,319,366),(177,300,401),(188,435,285),(207,699,312),(227,742,338),(245,705,287),(260,699,333),(275,673,325),(289,692,345),(300,816,224),(319,1490,310),(337,2602,145)])
 P+=vec(6*sin(theta+.4)*u,20*cos(theta-1)*u)
 ang=-.364+.282*u+.046*sin(theta+.6)*u+.53*slide(f,286,304)-.59*slide(f,304,323)
 sc=1-.41*u+.052*sin((f-210)*.052)*u
 if f>284:sc+=.17*slide(f,286,307)
 P+=offset
 shape=trail is not None
 bg,main,hi,sec=COAL,(26,46,97),MILK,BLUE
 wingblue=(42,89,190)
 if shape:main=hi=sec=wingblue=bg=trail
 localpoint(P,s=sc)
 tail=vec(bx,by)
 localpoint(tail)
 can.rotate(-10)
 if f>=174:
  for i in range(4):
   d=(i-1.5)*23
   point=vec(-529+i*34,-68+d*2.32+45*sin(theta-.64+i*.27))
   wcurve([vec(-50,d),vec(-239,d-40),point+vec(76,64),point,point+vec(26,77),vec(-210,d+52),vec(-80,d+14)],hi,5,main)
 if f>169:
  k=slide(f,170,200)
  for i in range(2):
   start=vec(-71+86*i,95)
   mid=start+vec(-47-164*k,204-131*k)
   end=mid+vec(-251*k-47,259*(1-k)+61+32*sin(theta+i+.2))
   drawLine([start,mid,end],hi,9)
   for j in range(3):
    drawLine([end,end+vec(-55,12*j-5)],hi,5)
 if f>171:
  localpoint(vec(-12,-30))
  inkwings(-1.38+(theta+.28+1.38)*slide(f,171,182),True,(bg,main,hi,sec),shape)
  can.restore()
 # body
 wcurve([vec(232,0),vec(259,-174),vec(-164,-156),vec(-307,-16),vec(-42,209),vec(202,144),vec(232,0)],hi,6,main)
 can.restore()
 # neck curving fluidly
 # normals measured perpendicular to the centreline, even while the neck unfolds
 A=tail+vec(41,-65)
 D=vec(0.,0.)
 B=tail+vec(43+152*u,-244+119*u)
 E=vec(-169,45-65*u+13*cos(theta)*u)
 center=bodyCurve([A,B,E,D],45)
 dv=np.gradient(center,axis=0)
 unitnormal=np.column_stack((dv[:,1],-dv[:,0]))/np.linalg.norm(dv,axis=1)[:,None]
 width=71-21*np.sin(np.linspace(0,pi,45))
 delta=unitnormal*width[:,None]
 neck=np.vstack((center+delta,(center-delta)[::-1]))
 drawLine(neck,None,0,True,main)
 drawLine(center+delta,hi,5)
 drawLine(center-delta,hi,5)
 if not shape:
  for i in range(3):
   drawLine((center+delta*(.65-i*.3))[4:39],sec if i>0 else SKY,3)
 localpoint(tail)
 can.rotate(-10)
 localpoint(vec(-53,12))
 inkwings(-1.38+(theta+1.38)*slide(f,171,182),False,(bg,wingblue,hi,sec),shape)
 can.restore();can.restore()
 # head and beak
 can.rotate(ang*180/pi)
 for i in range(3):
  q=vec(-220+i*19,-115+i*48+18*cos(theta-.5*i))
  t=vec(-49,-58+31*i)
  wcurve([t,t+vec(-67,-62),q+vec(62,58),q,q+vec(38,77),t+vec(-50,31),t+vec(0,34)],hi,5,main)
 oval(vec(-4,2),109,97,main,hi,6)
 open=.436+slide(f,283,294)*.36-slide(f,295,312)*.762
 for k in [-1,1]:
  y=14+k*258*open
  p0=vec(70,14+2*k)
  apex=vec(327,y)
  drawLine([p0,vec(72,14+67*k),apex,p0],hi,5,True,main)
  if not shape:
   drawLine([vec(84,14+45*k),vec(200,14+(130*open+24)*k)],SKY,4)
 if not shape:
  blink=1-.89*slide(f,195,198)+.89*slide(f,198,201)
  oval(vec(8,-16),36,36*blink,GOLD)
  oval(vec(8,-16),29,29*blink,MILK)
  oval(vec(20,-14),15,16*blink,COAL)
  oval(vec(16,-18),4.8,5*blink,MILK)
  for i in range(3):drawLine([vec(-58+16*i,53+4*i),vec(-45+16*i,35+4*i)],SKY,4)
 can.restore()
 return P+(rot(ang)@vec(306,14))*sc,sc
def drawink(f):
 global can
 img=np.zeros((H,W,4),np.uint8)
 surface=skia.Surface(img,colorType=skia.ColorType.kRGBA_8888_ColorType)
 can=surface.getCanvas()
 can.scale(1.5,1.5)
 retro=slide(f,253,270)
 flat=1-slide(f,323,349)
 back=tuple(round(a*(1-retro)+b*retro) for a,b in zip(COAL,dark))
 can.clear(C(*back))
 if retro<1:
  for i in range(28):
   x=(973*i-6*f)%1570-115
   y=(i*395)%765
   speedColor=tuple(round(a*(1-retro)+b*retro) for a,b in zip((35,54,80),dark))
   drawLine([(x,y),(x+89+i%10*9,y-2)],speedColor,3)
 if 178<=f<=266:
  # Cut loose pastel curves, dragged downwind
  factor=slide(f,178,194)*(1-slide(f,245,266))
  for j in range(5):
   loc=vec((j*823-16*(f-186)+530)%2200-355,[575,116,638,63,490][j])
   localpoint(loc,s=[.78,.53,.72,1.03,.45][j])
   can.rotate(-5)
   for i in range(3):
    guide=bez([vec(-370+i*60,49-i*12),vec(-124,34-i*5),vec(54,80-i*12),vec(48-i*13,-3),
            vec(45-i*14,-78+i*13),vec(-92+i*22,-54+i*17),vec(-42+i*9,-11)])
    tone=tuple(round(x*factor+y*(1-factor)) for x,y in zip([(66,123,184),(37,75,129),(80,131,170)][i],back))
    drawLine(guide,tone,[5,3,4][i])
   can.restore()
 if f>=252 and f<340:
  cols=[(46,54,199),(50,140,235),(62,195,188),(242,203,55),(250,108,34),(211,38,59)]
  for i,color in enumerate(cols):
   n=6-i
   skbird(f,offset=(-n*retro*(36+13*sin(f*.22)),n*retro*19*cos(f*.17)),trail=color)
 if f<340:
  q,s=skbird(f,trail=None if f<266 else MILK)
 else:q,s=vec(640,360),1
 if f>=283:
  k=slide(f,283,301)
  q=q*(1-k)+k*vec(943,412) if f<301 else at(f,[(301,943,412),(317,727,348),(330,640,360)])
  s=.575+.425*slide(f,283,325)
 # chalk solar rays
 if f<205:
  u=slide(f,165,172);v=slide(f,175,205)
  for i in range(-4,5):
   n=vec(cos(i*.33),sin(i*.33)); r=143+63*v
   drawLine([q+n*r*s,q+n*(r+(40+i%2*19)*u*(1-v))*s],GOLD,6*s*(1-v))
 if f>281 and f<329:
  for i,color in enumerate([(39,49,197),(54,134,214),(61,183,177),(237,186,67)]):
   d=(4-i)*(slide(f,283,301)-slide(f,308,329))
   oval(q+vec(-34*d,0),115.2*s,115.2*s,color)
 oval(q,115.2*s,115.2*s,flame)
 if f<263:
  # gestural cross hatch and highlights
  localpoint(q,s=s)
  for j in range(8):
   a=1.52+j*.26
   p=vec(cos(a),sin(a))*99
   drawLine([p,p+vec(-sin(a),cos(a))*18],(255,158,59),5)
  can.restore()
 source=img[:,:,:3].copy()
 out=np.empty_like(source)
 lib.chalk(ptr(source),ptr(out),int(f)%13,c.c_float(retro*flat),c.c_float(flat))
 return out
if __name__=="__main__" and "ink" in sys.argv:
 sheet('craft_ink.jpg',[drawink(i) for i in [165,171,186,193,204,210,217,225,233,245,255,262,268,276,283,290,297,303,307,312,317,325,332,354]],n=4,w=400)
def first():
 a=np.empty((H,W,3),np.uint8)
 a[:]=ivory
 cv2.circle(a,(960*16,540*16),round(115.2*1.5*16),flame,-1,cv2.LINE_AA,4)
 return a
def animate():
 ff=subprocess.Popen(['ffmpeg','-hide_banner','-v','warning','-y','-filter_threads','1','-f','rawvideo','-vcodec','rawvideo','-pixel_format','rgb24','-s','1920x1080','-r','30','-i','-','-an','-c:v','libx264','-threads','2','-crf','15','-x264-params','lookahead_threads=1','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','craft.mp4'],stdin=subprocess.PIPE)
 start=time.monotonic()
 last=-1
 tone=first()
 imgs=[]
 for i in range(360):
  if i<165:
   # clay on twos, single exposures for contact and toss
   f=i if 110<=i<=124 or 148<=i<=159 else i//2*2
  elif i<255:f=165+floor(2.5*floor((i-165)*.4))
  else:f=min(i,349)
  if f!=last:
   a=drawclay(f) if i<165 else drawink(f)
   if i<=12:a=cv2.addWeighted(tone,1-slide(f,1,12),a,slide(f,1,12),0)
   last=f
  ff.stdin.write(a)
  if i in [0,22,36,51,67,76,84,90,96,110,120,139,151,164,165,182,195,213,225,246,259,271,283,297,305,312,319,327,335,359]:
   imgs.append(cv2.resize(a,(448,252),interpolation=cv2.INTER_AREA))
  if i%60==0:print(i,round(time.monotonic()-start,2),flush=True)
 ff.stdin.close(); ret=ff.wait()
 print("done",ret,round(time.monotonic()-start,2),flush=True)
 sheet('craft_contact.jpg',imgs,n=5,w=384)
if __name__=="__main__" and 'render' in sys.argv:animate()
