from sol import *
import sol
import math
@lru_cache(None)
def still(name,j):
 cap=cv.VideoCapture(name+'.mp4');cap.set(cv.CAP_PROP_POS_FRAMES,j)
 ok,im=cap.read();cap.release()
 assert ok,(name,j)
 if name=='machine':im=im[210:870,630:1290]
 if name=='craft' and j<165:im=im[90:990,100:1000]
 if name=='head' and j<100:im=im[0:1080,420:1500]
 return sk.Image.fromarray(cv.cvtColor(im,cv.COLOR_BGR2RGBA),colorType=sk.kRGBA_8888_ColorType)
def circlepics(img,rad):
 w=img.width();h=img.height();l=(w-h)/2
 z=sk.Path();z.addCircle(0,0,rad);d.save();d.clipPath(z,True)
 d.drawImageRect(img,sk.Rect.MakeXYWH(l,0,h,h),sk.Rect.MakeXYWH(-rad,-rad,2*rad,2*rad),sk.SamplingOptions(sk.CubicResampler.Mitchell()))
 d.restore()
def atlas(t):
 screen(B)
 # flat chronological atlas of suns, laid on a hexagonal lattice
 tx=t-74.66667
 zx=Q(t,74.8,76.58);m=Q(t,77.06,78.55);zz=Q(t,78.83,80.015)
 angle=(.57*sin(pi*zx*.70)+.26*sin(m*pi)-.46*m)*(1-zz)
 tilt=.77*sin(pi*zx*.76)*(1-m*.57)*(1-zz)
 sc=(1-.52*zx+.185*m+6.05*zz)
 points=[]
 for b in range(-6,7):
  for a in range(-7,8):
   px=465*(a+.5*b);py=465*.8660254*b
   dist=hypot(px,py)/465
   if dist>6.05:continue
   X=px-930*m;Y=py
   u=X*cos(angle)-Y*sin(angle);v=Y*cos(angle)+X*sin(angle)
   depth=3700/(3700+sin(tilt)*v*sc)
   k=sc*depth
   x=960+u*k;y=540+v*cos(tilt)*k
   if depth<0 or x< -330*k or y<-330*k or x>1920+330*k or y>1080+330*k:continue
   pts=(a,b)
   if dist<.5:key=-1
   elif pts==(2,0):key=3
   else:key=(a*7+4*b+2)%19
   points.append((y,x,k,dist,a,b,key))
 keys=[('head',132),('machine',115),('machine',260),('world',199),('world',372),('craft',69),('craft',306),('silk',69),('silk',280),('head',387),('craft',205),('head',189),('silk',355),('machine',57),('world',76),('world',268),('silk',163),('machine',411),('craft',107)]
 for y,x,k,dist,a,b,key in sorted(points):
  pop=E(tx,.24+.087*dist,.68+.087*dist)
  pulse=exp(-((tx-.43-.23*dist)/.18)**2)
  radius=173 if key==-1 else 172*pop+33*pulse
  if radius<1:continue
  selected=(a,b)==(2,0)
  tr(x,y,k);d.scale(1,cos(tilt))
  if key==-1:
   dot(0,0,173,O)
   for j in range(2):
    dot(0,0,174+140*E(tx,.05+j*.18,.78+j*.18),O,.56*(1-E(tx,.21+j*.18,.76+j*.18)),8)
  else:
   dot(0,0,radius,col('1d1d24',O,pulse))
   rh=E(tx,.55+.244*dist,1.05+.244*dist)
   if rh>0:circlepics(still(*keys[key]),radius*rh)
   dot(0,0,radius,'fffaf0',.22*pop,1.6)
   if selected:
    v=E(t,76.6,77.17)*E(t,79.56,78.94)
    dot(0,0,radius+28,O,v,8)
    for j in range(24):
     rr=j*pi/12;ln(212*cos(rr),212*sin(rr),224*cos(rr),224*sin(rr),P,3,v)
  end()
 return plate()
field=None
cap=None
def piece(t):
 global cap
 f=199+round((t-80)*27)
 if cap is None:cap=cv.VideoCapture('world.mp4')
 if int(cap.get(cv.CAP_PROP_POS_FRAMES))!=f:cap.set(cv.CAP_PROP_POS_FRAMES,f)
 ok,x=cap.read();assert ok
 return cv.cvtColor(x,cv.COLOR_BGR2RGB)
def prism(t):
 global field
 if field is None:
  y,x=np.mgrid[-540:540,-960:960].astype('f')
  field=(np.arctan2(y,x),np.sqrt(x*x+y*y))
 theta,R=field;u=t-80
 s=Q(u,.08,.89)
 a=(u*.82+Q(u,1.35,2.5)*1.55+R*(.00124*sin(u*1.57)))
 v=1.1+1.8*Q(u,1,3.2)
 # rotate narrow slits around the camera axis; fold along azimuth
 loc=np.abs((theta+a+pi/7)%(2*pi/7)-pi/7)
 w=R*(.813+.21*cos(u*1.5))
 xx=960+(np.cos(theta)*R*.467)*(1-s)+s*(w*np.cos(loc)-228+48*np.sin(u*4))
 yy=540+np.sin(theta)*R*.467*(1-s)+s*(w*np.sin(loc)*v-63-177*np.sin(.6+1.48*u)+145*Q(u,1,2))
 # Blend resolved landscape with facets by transition through the sun
 src=piece(t)
 color=cv.remap(src,xx.astype("f"),yy.astype("f"),cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT101)
 put(color)
 dot(960,540,5+90*Q(u,0,.9)+82*Q(u,1.9,2.66)+988*Q(u,2.93,3.6),O)
 return plate()
@lru_cache(None)
def mask():
 screen(B)
 lettering('motion skills',960,535,.73,P)
 data=plate();alpha=(data[:,:,0]>100).astype('uint8')
 dt=cv.distanceTransform(alpha,cv.DIST_L2,5)-cv.distanceTransform(1-alpha,cv.DIST_L2,5)
 rng=np.random.default_rng(5555)
 grain=0
 for p in [160,80,40,20,10,5]:
  grain=grain+cv.resize(rng.normal(0,.11*p,(1080//p,1920//p)).astype('f'),(W,H),interpolation=cv.INTER_CUBIC)
 order=np.arange(W,dtype=np.float32)[None,:]+grain*2
 return dt,grain,order,alpha
def finish(t):
 u=t-83.5
 dt,noi,order,alpha=mask()
 # wet edge settles on the approved outlines
 head=45+2410*Q(u,-.07,1.89)
 mix1=np.clip((head-order)/425,0.,1.)
 wet=(1.-mix1)
 signed=dt+noi*wet*.95+wet*(141-304*wet)
 a=np.clip(.5+signed,0,1).astype('f')
 k=Q(u,.18,1.8)
 bg=col(O,P,Q(u,.06,1.31));fg=col('8e170e',B,k)
 screen(bg)
 bb=plate()
 aa=(a*255).astype(np.uint8)
 p=cv.cvtColor(aa,cv.COLOR_GRAY2RGBA)
 p[:,:,3]=aa
 p[:,:,:3]=list(bytes.fromhex(fg))
 d.drawImage(sk.Image.fromarray(p,colorType=sk.kRGBA_8888_ColorType),0,0)
 for j,(x,c,z,mn) in enumerate(word('motion skills')):
  if c!='i':continue
  xx=960+(x+mn)*.73
  y=535-129*.73
  l=Q(u,.75+.06*j,1.36+.06*j)
  dot(xx,y-93*(1-l),.73*35*l,O if j==3 else B)
 return plate()
def ending(t):
 if t<80:return atlas(t)
 if t<83.5:return prism(t)
 return finish(t)
if __name__=='__main__':
 init();d=sol.d
 if 'render' in sys.argv:render(ending,74+20/30,400,'end')
 else:sheet(ending,[74.67,75.3,75.9,76.36,77,77.66,78.55,79.33,79.97,80,80.45,80.93,81.35,81.96,82.6,83.15,83.57,84.22,84.63,85.78],'end-sheet')
