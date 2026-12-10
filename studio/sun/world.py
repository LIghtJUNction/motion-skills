"""The eye of the cape. An original coastal flight through a carved rock arch."""
import os
for s in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):
    os.environ[s]='1'
import math, random, sys, subprocess, time
import numpy as np
import skia
import cv2
cv2.setNumThreads(1)
from math import pi,sin,cos,exp,sqrt
W,H=1920,1080
R=random.Random(1842)
U=R.uniform
C=R.choice
rnd=R.random
def rgb(c):
    if type(c)==str:
        return tuple(bytes.fromhex(c.lstrip('#')))
    return c
def mix(a,b,t):
    return tuple(round(x+(y-x)*t) for x,y in zip(rgb(a),rgb(b)))
def shade(a,level):
    return tuple(max(0,min(255,round(x+level))) for x in rgb(a))
def cl(t):
    return min(1,max(0,t))
def S(t):
    t=cl(t)
    return t*t*(3-2*t)
def ramp(a,b,t):
    return S((t-a)/(b-a))
def new(w,h):
    global surface,c
    surface=skia.Surface(w,h)
    c=surface.getCanvas()
    c.clear(0)
def snap():
    return surface.makeImageSnapshot()
def col(k,a=1):
    return skia.Color(*rgb(k),int(cl(a)*255))
def brush(k,a=1,aa=True):
    return skia.Paint(Color=col(k,a),AntiAlias=aa)
def ellipse(x,y,w,h,k,a=1,aa=True):
    c.drawOval(skia.Rect.MakeLTRB(x-w,y-h,x+w,y+h),brush(k,a,aa))
def box(x,y,w,h,k,a=1):
    c.drawRect(skia.Rect.MakeXYWH(x,y,w,h),brush(k,a,False))
def path(points):
    p=skia.Path()
    p.addPoly(points,True)
    return p
def poly(points,k,a=1):
    c.drawPath(path(points),brush(k,a))
def line(x,y,u,v,sz,k,a=1):
    p=brush(k,a)
    p.setStrokeWidth(sz)
    c.drawLine(x,y,u,v,p)
def stroke(x,y,w,h,k,a=1,slope=0):
    # Loaded bristle with fracture on the tail
    poly([(x,y),(x+w*.2,y+h*.55+slope*.2),(x+w*.9,y+h*.7+slope*.9),(x+w,y+slope),(x+w*.37,y-h*.5+slope*.37),(x+w*.29,y-h*.3+slope*.29)],k,a)
def grad(x,y,w,h,stops):
    p=skia.Paint(Shader=skia.GradientShader.MakeLinear([(x,y),(x,y+h)],[col(v) for f,v in stops],[f for f,v in stops]))
    c.drawRect(skia.Rect.MakeXYWH(x,y,w,h),p)
def glow(x,y,r,k,a):
    p=skia.Paint(Shader=skia.GradientShader.MakeRadial((x,y),r,[col(k,a),col(k,a*.25),col(k,0)],[0,.5,1]))
    c.drawCircle(x,y,r,p)
def draw(im,x=0,y=0,s=1,sy=None,alpha=1,sharp=False):
    if alpha<=0:return
    if sy==None:sy=s
    c.drawImageRect(im,skia.Rect.MakeXYWH(x,y,im.width()*s,im.height()*sy),skia.SamplingOptions(skia.FilterMode.kNearest if sharp else skia.FilterMode.kLinear), skia.Paint(Alphaf=cl(alpha)))
def profile(xvals,values,x):
    return np.interp(x,xvals,values)
def cloud(x,y,r,warm):
    # Broken arcs at several scales, lit on the lower right
    for i in range(25):
        u=U(-1.6,1.6)
        f=1.2-.47*abs(u)+U(-.15,.15)
        px=x+r*u
        py=y+r*(-.52*f+U(-.21,.1)+.1*u)
        q=r*U(.2,.49)*f
        k=mix('e18780','ffbd86',warm+U(-.13,.1))
        ellipse(px,py,q*1.3,q,k,.83)
        stroke(px-q*1.3,py+q*.58,q*3,q*.23,'ffcc8d',.85,q*.14)
        ellipse(px-q*.22,py-q*.13,q*1.3,q,mix('845b83','f1a488',warm+U(-.1,.17)),.90)
        for _ in range(15):
            v=U(-1.1,1.1)
            stroke(px+q*v,py+U(-.85,.9)*q,q*U(.17,1.3),q*U(.04,.18),C(['ffd18e','e08a7a','ed9b80']),U(.05,.3),q*.04)
    for _ in range(100):
        px=x+r*U(-2.3,1.7)
        py=y+U(-.45,.18)*r+(px-x)*.04
        stroke(px,py,U(.13,1.1)*r,r*U(.01,.086),C(['ffbc88','ffc17e','f09079','ffe2ac']),U(.28,.9),r*.036)
def sky():
    new(2720,1100)
    grad(0,0,2720,1100,[(0,'094459'),(.23,'308798'),(.45,'efb988'),(.61,'ffda8d'),(.8,'f49675'),(1,'af5471')])
    for i in range(8200):
        x=U(-100,2720);y=U(0,880);w=U(16,240)
        stroke(x,y,w,U(1,14),C(['ffcb94','ff986a','127582','11516b','f5e8b1']),U(.013,.075),w*.036)
    for x,y,r,k in [(80,245,250,.19),(425,319,114,.45),(610,375,55,.8),(920,387,56,.88),(1670,190,54,.65),(2170,300,158,.6),(2530,235,116,.52),(1660,452,38,.8),(2200,530,60,.85),(440,558,113,.94),(188,946,298,.69),(2400,958,294,.58)]:
        cloud(x,y,r,k)
    for i in range(38):
        x=U(-200,2650);y=U(10,500)
        stroke(x,y,U(70,630),U(1,8),'ffdda8',U(.15,.72),U(2,19))
    return snap()
def mountain(w,h,knots,colors,detail=1):
    baseline,mid,light=colors
    new(w,h)
    xx=np.arange(0,w+5,4)
    yy=np.interp(xx,*zip(*knots))
    for n,amp in [(98,26),(38,11),(13,5),(6,3)]:
        xxx=np.arange(0,w+n*2,n)
        yy+=np.interp(xx,xxx,[U(-amp,amp)*detail for _ in xxx])
    p=path(list(zip(xx,yy))+[(w,h),(0,h)])
    c.save();c.clipPath(p,doAntiAlias=True)
    grad(0,0,w,h,[(0,baseline),(.54,baseline),(1,mid)])
    for _ in range(3600):
        i=R.randrange(len(xx));x=float(xx[i]);y=float(yy[i])
        q=U(5,62)
        d=U(-38,88)
        poly([(x,y-U(2,25)),(x+q,y-U(0,8)),(x+q*.6+d,y+U(17,128))], C([light,light,baseline,mid]),U(.06,.33))
    for i in range(2000):
        x=U(0,w);y=U(h-130,h)
        stroke(x,y,U(15,210),U(.6,6),C([light,mid]),U(.1,.6))
    c.restore()
    return snap()
def ocean():
    new(3020,600)
    grad(0,0,3020,600,[(0,'ffc482'),(.04,'f39b75'),(.14,'77a8a8'),(.34,'227c87'),(.64,'08556a'),(1,'0b344c')])
    for i in range(20500):
        x=U(-150,3050);y=600*rnd()**1.55
        z=.24+y/300
        stroke(x,y,U(8,130)*z,U(.7,4.5)*z,C(['206f87','103563','e8dc9f','47a5a0','ffac7c']),U(.035,.29))
    for i in range(350):
        x=U(0,3000);y=U(5,548)
        stroke(x,y,U(3,120),U(.6,2.2),'ffe4ab',U(.18,.76))
    return snap()
def reflection():
    new(1140,600)
    glow(570,15,400,'ffac52',.67)
    for i in range(1850):
        y=rnd()**1.7*560
        x=570+R.gauss(0,87+y*.29)
        w=U(8,99)*(.56+y/270)
        k=C(['ffe598','ffc16d','fff6bc','ff8136'])
        stroke(x-.5*w,y,w,U(1.2,5)*(.45+y/200),k,cl(.93-y/630)*U(.34,1))
    return snap()
def pine(x,y,h,k,light=None):
    line(x,y,x,y-h, max(1,h*.034), k)
    for i in range(14):
        v=i/17
        yy=y-h*(1-v)
        w=h*(.038+.224*v)*U(.65,1.12)
        poly([(x,yy-h*.045),(x-w,yy+.118*h),(x,yy+.096*h),(x+w*.86,yy+.136*h)],k)
        if light and rnd()>.35:
            poly([(x,yy),(x-w,yy+.116*h),(x-w*.36,yy+h*.085)],light,U(.43,.9))
def hut(x,y,w,k='ffedd0'):
    h=w*.62
    box(x,y-h,w,h,k)
    poly([(x,y-h),(x+w*.36,y-h*1.59),(x+w,y-h*1.59),(x+w*1.09,y-h)],'b43c22')
    poly([(x+w*.41,y),(x+w*.41,y-h),(x+w*.61,y-h*1.43),(x+w,y-h),(x+w,y)],'966d57')
    poly([(x+w*.37,y-h),(x+w*.68,y-h*1.56),(x+w*1.06,y-h)],'e45a23')
    for j in [.09,.29,.51,.79]:box(x+w*j,y-h*.72,w*.089,h*.32,'123146')
    box(x+w*.65,y-h*.56,w*.116,h*.56,'1d3845')
def tower():
    # White enamel, lapis shadow, vermilion band and lantern
    off='ffedc0';a='08273b'; b='cd3820'
    poly([(679,555),(712,280),(788,280),(825,555)],'759d99')
    poly([(685,555),(712,280),(764,280),(767,555)],off)
    poly([(760,555),(764,280),(779,280),(783,555)],'e39d69')
    poly([(797,555),(780,280),(788,280),(825,555)],'294e60')
    for i in range(300):
        x=U(710,790);y=U(307,530)
        stroke(x,y,U(2,15),U(1,5),C(['9e4436','fff9d1','1d5666']),U(.04,.19))
    for y in [339,457]:
        q=(y-280)*.12
        poly([(712-q,y),(788+q,y),(794+q,y+43),(706-q,y+43)],'e84821')
        poly([(764,y),(788+q,y),(794+q,y+43),(768,y+43)],'87262a')
        line(712-q,y,762,y,3,'ff7b2e')
    for y in [323,409,444,521]:
        box(721,y-16,12,22,a);box(722,y-13,5,13,'ffb23c')
        box(782,y-13,7,17,a)
    for w,y,h,k in [(68,280,16,a),(54,298,9,'8b392a'),(47,223,57,a),(36,228,45,'ffc33b'),(45,211,12,a)]:
        box(750-w,y,w*2,h,k)
    for x in [719,738,765,783]:
        box(x,224,5,53,a)
    poly([(691,213),(744,178),(759,178),(807,213)],b)
    poly([(748,180),(757,178),(807,213),(765,213)],'641d28')
    line(696,211,802,211,5,a)
    line(750,183,750,126,5,a)
    poly([(750,126),(694,115),(678,126),(702,126),(715,133),(750,135)],'e34521')
    for x in range(681,823,17): line(x,259,x,280,2.7,a)
    line(680,259,820,259,3,a)
    glow(741,244,65,'ffba22',.95)
    ellipse(741,244,13,9,'fff6be')
def cape():
    new(1500,1260)
    # Two full-depth rock walls, quarried light terraces, open center
    outline=[(74,885),(112,799),(226,790),(248,731),(285,718),(312,665),(426,645),(484,563),(619,550),(645,511),(778,507),(899,531),(1025,557),(1111,629),(1264,665),(1285,782),(1365,845),(1380,922),(1283,1020),(1056,1135),(941,1100),(907,1005),(936,877),(908,809),(860,747),(809,725),(767,702),(701,724),(656,728),(600,789),(565,878),(574,1006),(512,1108),(363,1083),(229,1030)]
    pts=[]
    for (x,y),(xx,yy) in zip(outline,outline[1:]+outline[:1]):
        n=int(math.hypot(xx-x,yy-y)/7)+1
        for i in range(n):
            pts.append((x+(xx-x)*i/n+U(-6,6),y+(yy-y)*i/n+U(-6,6)))
    c.save();c.clipPath(path(pts),doAntiAlias=True)
    grad(0,495,1500,650,[(0,'553654'),(.47,'323351'),(.7,'144259'),(1,'062337')])
    for i in range(450):
        x=U(100,1370)
        y=U(510,960)
        f=U(.25,1.1)
        if x<510 or (935<x<1100):k=C(['bc5b3c','774044','ed8743','984044','f7a15c'])
        else:k=C(['373450','26334a','313c53','13536a','663845'])
        if y>800 and rnd()>.26:k=C(['243349','155168','152d40','283850'])
        w=U(12,115)*f
        h=U(118,445)*f
        dr=U(-.35,.1)*h
        poly([(x,y),(x+w,y-w*.3),(x+w*.94+dr,y+h*.83),(x+dr,y+h)],k,U(.54,1))
        poly([(x,y),(x+w,y-w*.3),(x+w*.8,y+w*.26),(x-w*.1,y+w*.19)],shade(k,36),.83)
        for _ in range(9):
            d=U(.0,.7);u=x+U(0,w*.8)+dr*d; v=y+h*d
            z=U(.045,.26)
            line(u,v,u+dr*z,v+h*z,U(1,w*.13),shade(k,C([-26,28])),U(.28,.86))
    for i in range(2500):
        x=U(110,1380);y=U(533,1040);f=U(1,18)
        stroke(x,y,f,U(1,6),C(['032537','ff8e41','515372','0c6772']),U(.13,.59),-f*.25)
    c.restore()
    for k in range(22):
        x=U(420,1170)
        y=535+max(0,625-x)*.26+max(0,x-881)*.32
        pine(x,y,U(52,167),C(['173d42','193e3c','1b3940']),'478062')
    tower()
    hut(862,561,106)
    hut(618,570,82)
    for x,y in [(270,729),(374,690),(465,626),(568,578),(700,565),(809,574),(970,608),(1063,660),(1150,690),(1230,720)]:
        for j in range(42):
            px=x+U(-64,50)
            py=y+U(-25,23)
            r=U(10,45)
            k=C(['09504b','17644d','2a8153','163b3d','539248'])
            if px<540 or 790<px<1030:k=C(['aa9a34','cb9d26','f6b52b','51893f','35744a','0e5d4b'])
            ellipse(px,py,r,r*U(.33,.72),k)
            for i in range(12):
                stroke(px+U(-r,r),py+U(-r*.4,r*.4),U(1,18),U(1,6),shade(k,C([38,49,-41])),.84,U(-6,2))
    for i in range(50):
        x=U(175,1290)
        y=576+max(0,530-x)*.67+max(0,x-907)*.42
        if x<502 or x>1020:
            pine(x,y,U(21,112),C(['0c3438','0a4339','125244']),'67933c')
    for q in [(188,823,67),(388,747,42),(451,739,58),(1081,736,57),(1146,760,69)]:
        hut(*q)
    return snap()
def meadow(w):
    new(w,1260)
    ridge=[(0,594),(395,721),(687,756),(1130,1020),(1950,990),(2490,814),(3280,1010),(3940,1140),(w,1210)]
    def yof(x):
        return float(np.interp(x,*zip(*ridge)))+32*sin(x*.011)
    for i in range(121):
        x=U(-70,w)
        if 656<x<2050 or x>2960: continue
        h=U(72,333)
        if x<220 or 2440<x<2680:h*=1.56
        pine(x,yof(x)+48,h,C(['0d3d43','0d323c','0c2a33','165345']),'41866a')
    poly([(x,yof(x)) for x in range(0,w+8,8)]+[(w,1270),(0,1270)],'0c3940')
    for _ in range(8200):
        x=U(0,w);z=rnd()**1.6;y=yof(x)+z*360
        k=C(['32834d','549841','e2ab2a','80a132','caba4f']) if z<.16 else C(['145450','1d725b','074250','165a48','112e36'])
        s=U(13,80)
        stroke(x,y,s,U(5,28),k,U(.32,.87),-.29*s)
    for i in range(1650):
        x=U(0,w);d=U(25,280); y=yof(x)+d
        if sin(x/67)+sin(d/39)>1.05:continue
        r=U(5,17)*(.62+d/270)
        line(x-r,y+r*3,x,y,2,'767f27')
        k=C(['ffc33a','fc5225','e8431c','ffc33a','ffffa4'])
        ellipse(x,y,r,r*.64,k)
        ellipse(x-r/3,y-1,r*.42,r*.29,'6b3423')
        stroke(x-r*.7,y+r*.42,r*1.59,r*.59,shade(k,-29))
    return snap()
def vignette():
    new(W,H)
    p=skia.Paint(Shader=skia.GradientShader.MakeRadial((W*.5,H*.46),1150,[col('122938',0),col('122938',.03),col('0f2132',.43)],[0,.64,1]))
    c.drawPaint(p)
    return snap()
def birds(t,x,y,scale=1,c1='33293b',n=8):
    for j in range(n):
        px=x+(j*53+sin(j*3)*32)*scale
        py=y+((j%4)*28-35*sin(j*13)-55*sin(t*1.3+j*.36))*scale
        q=scale*(8+j%4*4)
        d=q*(.25+.68*sin(t*9+j*27))
        for e in [-1,1]:
            poly([(px,py),(px+q*e*.53,py-d*.74-q*.12),(px+q*e*1.17,py-d),(px+q*e*.56,py-d*.6+q*.032),(px,py+.22*q)],c1)
def sail(x,y,r):
    poly([(x-r,y),(x+r,y),(x+r*.58,y+r*.25),(x-r*.63,y+r*.22)],'322c42')
    line(x,y,x,y-r*2.26,r*.043,'663636')
    poly([(x-r*.09,y-r*2.2),(x-r*.93,y-r*.16),(x-r*.06,y-r*.12)],'fff2b5')
    poly([(x+r*.08,y-r*1.8),(x+r*.78,y-r*.2),(x+r*.03,y-r*.11)],'f05625')
    stroke(x-r,y+r*.31,r*2.8,r*.06,'fddf85')
def makepix():
    # A separate world drawn directly on a 384 x 216 grid.
    new(800,280)
    grad(0,0,800,280,[(0,'393466'),(.19,'9c4f84'),(.36,'ef7067'),(.53,'ffc761'),(.54,'ff9266'),(.72,'9c4d78'),(1,'342c5d')])
    for _ in range(110):
        x=R.randrange(800);y=R.randrange(84)
        box(x,y,1,1,C(['ffb475','f9dbab','ffc396']))
    for _ in range(42):
        x=R.randrange(800);y=R.randrange(10,135)
        if 140<x<620 and y>60 and x<365:continue
        for j in range(12):
            dx=R.randrange(-40,40)
            h=R.randrange(1,5);w=R.randrange(5,31)
            y1=y-int((43-abs(dx))*(.1+rnd()*.2))
            box(x+dx,y1,w,y-y1,mix('c24f81','fe9761',y/143))
            box(x+dx,y1,w,h,'db6277')
        box(x-45,y,96,2,'ffa36a')
        box(x+4,y+4,70,1,'ffbf7a')
    for i in range(1500):
        y=R.randrange(151,276)
        box(R.randrange(800),y,R.randrange(2,19),1,C(['fc7757','ffcd69','5b3c6c','563569']),.49)
    bg=snap()
    ranges=[]
    for k,(ink,rim) in enumerate([('b55370','fc8660'),('633567','b65771'),('332c54','905178'),('16273c','4f395c')]):
        new(1000,280)
        base=[150,157,175,201][k]
        knots=[(0,75),(90,94),(132,62),(211,125),(293,145),(359,117),(438,83),(474,108),(534,53),(672,142),(818,85),(999,107)]
        levels=[round(np.interp(x,*zip(*knots))) for x in range(1000)]
        for n,q in [(18,15),(7,5),(3,3),(1,1)]:
            xs=np.arange(0,1030,n)
            levels+=np.interp(np.arange(1000),xs,[U(-q,q) for _ in xs])
        for x in range(1000):
            y=min(base-1,round(levels[x])+[0,13,43,54][k])
            if k>=2 and y>base-7:
                continue
            box(x,y,1,base-y,ink)
            if levels[x]>levels[min(x+2,999)] and k<2:
                for j in range(R.randint(3,24)):
                    box(x-j,y+j,1,1,rim,.48)
            if k>=2:
                for z in range(6):
                    if sin(x*6+z*32)+cos(x/9+z*7)>z*.57-1:box(x,base+z,3,1,ink,.83)
                for j in range(R.randrange(1,6)):
                    box(x+R.randrange(-6,7),base+R.randrange(1,max(3,(base-y)//2)),R.randrange(2,8),1,ink,.55)
            if k>=1 and y<base-11 and rnd()<.32:
                b=R.randrange(3,6+(k**3))
                for z in range(b):
                    v=int((z%max(1,int(b/4))+z)*.13)
                    box(x-v,y-b+z,1+2*v,1,ink)
            if k==3 and y<base-13 and (x*982451653)%113<17 and cos(x/28)>.32:
                a=base-int(5+2*sin(x/23)+12*(1+sin(x/45)))
                if a>y+2:
                    box(x,a,2,1,'ffaa53')
                    box(x,a+2,1,1,'ffd16f')
                    box(x-2,base+6+int(3*cos(x*91)),5,1,'ff9b60',.45)
            if k==1 and y<=base-4 and rnd()<.08:
                box(x,y-4,4,5,ink)
                box(x+1,y-6,1,3,ink)
                box(x+1,y-2,1,1,'ffce73')
                box(x-1,y-3,1,2,'ff8d56')
        ranges.append(snap())
    return bg,ranges
def setup():
    global SKY,M1,M2,COAST,SEA,GLINT,CAPE,NEAR,VIG,PX,WAVE
    SKY=sky()
    M1=mountain(2480,650,[(0,314),(183,339),(359,418),(521,360),(871,557),(937,504),(1349,596),(1484,513),(1601,551),(1759,473),(1987,342),(2076,372),(2220,258),(2480,443)],['9f5763','e3926e','ffd287'])
    M2=mountain(2790,674,[(0,322),(176,408),(428,352),(782,570),(975,482),(1131,597),(1320,579),(1501,651),(1754,617),(1928,554),(2205,575),(2373,410),(2520,451),(2682,339),(2790,577)],['564867','a45f67','ee987a'],.74)
    COAST=mountain(3540,714,[(0,377),(164,475),(298,392),(482,465),(582,527),(786,527),(804,626),(1043,657),(1500,756),(1900,755),(2120,592),(2380,469),(2720,585),(2890,680),(3180,559),(3330,540),(3540,397)],['133a4d','257981','669896'],.51)
    SEA=ocean(); GLINT=reflection(); CAPE=cape(); NEAR=meadow(4880); VIG=vignette()
    PX=makepix()
    new(1510,200)
    for i in range(1800):
        x=U(40,1430);y=U(50,149)
        if 575<x<942: continue
        r=abs(y-100)
        stroke(x,y,U(3,83),U(1,5),C(['ffe5b3','44c2b2','bde3b3','e6efd3']) if y>94 else '15495c',U(.2,.89)*cl(1-r/52))
    WAVE=snap()
def pixels(t):
    new(384,216)
    v=max(0,t-8)
    x=192+37*sin((t-10)*.86)*ramp(10,11.5,t)*(1-ramp(13.3,15.72,t))
    y=108-31*ramp(9.3,11.95,t)+31*ramp(13,15.68,t)
    r=22+10*ramp(10,13,t)+2.56*ramp(13.1,15.4,t)
    bg,ranges=PX
    k=ramp(13.75,15.67,t)
    lift=123*ramp(13.43,15.5,t)
    draw(bg,-35-int(v*5),0,sharp=True)
    glow(x,y,r*2.18,'ff9e20',.65)
    for j in range(50):
        xx=x+sin(j*32.2+t*2.0)*(8+j*.6)
        box(round(xx),round(151+j),int((j%8)*.9+2),1,'ffdf68',.93)
    if k>0: box(0,0,384,216,'f5efdf',k)
    ellipse(round(x),round(y),r,r,'ff5127',aa=False)
    for j in range(6):
        box(round(x-r+2+sin(j*8+t*.56)*8),round(y+r*.51+j*3),int(r*2-3*j),1,'ffbb59',(1-k)*.88)
    shifts=[8,17,38,80]
    for q,im in enumerate(ranges):
        dx=max(0,t-9)*shifts[q]
        draw(im,-round(dx+50),round(lift*(1+q*.18)),alpha=1-ramp(14.67,15.49,t),sharp=True)
    f=ramp(10,11,t)*(1-ramp(13.5,14.2,t))
    if f>0:
        for q in range(8):
            xx=round(-40+126*(t-10.4)-q*23); yy=round(69+q*3+sin(t*1.8+q)*15)
            d=round(sin(t*11+q)*1.4)
            for sign in [-1,1]:
                for j in range(5):box(xx+j*sign,yy-round(d*j*.55),1,1,'2b2847',f)
    return snap()
def frame(t):
    px=pixels(t) if t>=8 else None
    new(W,H)
    cream='f5efdf'
    orange='ff5127'
    if t>=10.58:
        box(0,0,W,H,cream)
        draw(px,0,0,5,alpha=1-ramp(15.55,15.87,t),sharp=True)
        ellipse(960,540,172.8,172.8,orange,ramp(15.55,15.86,t))
        return snap()
    intro=ramp(0,1.86,t)
    close=ramp(-.45,5.48,t)
    mini=ramp(5.36,7.52,t)
    push=ramp(7.88,10.60,t)
    drop=ramp(7.26,8.94,t)
    sunx=960+286*intro-286*ramp(2.15,5.60,t)
    suny=540-238*intro-80*close+144*mini+174*drop
    radius=178.2-59*intro+36*close-44*mini
    sx=3400-2440*close+18*sin(t*1.39)*mini*(1-push)
    sc=(.59+.53*close-.593*mini)*exp(push*2.96)
    sy=821+71*close-87*mini+152*sc*drop-261*drop
    x0=sx-750*sc
    y0=sy-960*sc
    # Pull the entire scene down with the first camera tilt.
    tilt=(1-ramp(.13,1.88,t))*415
    box(0,0,W,H,'092b39')
    c.save();c.translate(0,tilt)
    draw(SKY,-135-398*close-18*t,-16*mini-tilt,sy=1+tilt/670)
    glow(sunx,suny-tilt,.65*H,'ffd459',.92)
    base=612+8*sin(t*1.42)
    sink=mini*990
    if mini<1:
        draw(M1,-40-452*close,base-622+sink)
        draw(M2,-60-705*close,base-623+sink*1.05)
    if mini<1:
        draw(SEA,-close*908,base+sink)
        draw(GLINT,sunx-565+22*sin(t*1.72),base+sink)
        for i in range(74):
            xx=sunx+sin(i*45.41)*(144+sin(i)*106)+15*sin(t+i)
            yy=base+sink+i*4.46+3*sin(i+t*2)
            stroke(xx,yy,10+26*(1+sin(i)),2+i*.045,'fff9ca',.38+.33*sin(t*7+i*1.22))
        draw(COAST,-80-1464*close,base-648+sink*1.16)
        for i in range(6):
            sail(771+470*i-1495*close+t*6,base+sink+63+71*(i%3)+3*sin(t*2+i),[12,31,14,45,26,13][i])
    c.restore()
    box(0,0,W,H,'092b39',1-ramp(.028,1.02,t))
    ellipse(sunx,suny,radius,radius,orange)
    if 1<t<6:
        birds(t,2131-507*(t-1),176+19*t,1.09,'212638',11)
    # The world beyond the arch emerges on a five-pixel grid.
    if px is not None:
        a=ramp(8.45,9.10,t)
        draw(px,0,0,5,alpha=a,sharp=True)
    # As altitude increases the sea resolves into the base of a miniature.

    if mini>0 and t<9.15:
        rad=sc*810+W*(1-ramp(.0,.54,mini))
        h=sc*158+150*(1-ramp(0,.67,mini))
        a=ramp(0,.14,mini)*(1-ramp(8.53,9.14,t))
        ellipse(sx,sy+sc*85,rad,h,'0f4359',a)
        ellipse(sx,sy+sc*43,rad,h,'176070',a)
        ellipse(sx,sy,rad,h,'ffdea7',a)
        c.save();p=skia.Path();p.addOval(skia.Rect.MakeLTRB(sx-rad*.994,sy-h*.983,sx+rad*.994,sy+h*.983))
        c.clipPath(p,doAntiAlias=True)
        draw(SEA,sx-rad,sy-h,2*rad/SEA.width(),2*h/SEA.height(),alpha=a)
        draw(GLINT,sx-rad*.43,sy-h,rad*.86/GLINT.width(),2*h/GLINT.height(),alpha=a)
        c.restore()
    c.save()
    c.clipRect(skia.Rect.MakeLTRB(0,0,W,sy+sc*2+tilt))
    draw(CAPE,x0,y0+tilt,sc)
    c.restore()
    draw(WAVE,sx-750*sc,sy-100*sc+tilt,sc,alpha=1-ramp(9,9.57,t))
    # A rotatory light sweeps out across the water.
    if t>3.51 and t<8.64:
        lum=(.21+.08*cos(t*4))*ramp(3.51,4.29,t)*(1-ramp(8.06,8.64,t))
        cx=sx-9*sc;cy=y0+245*sc
        span=sin((t-4.7)*2.42)*1204*sc
        if abs(span)>4:
            beam=skia.Paint(Shader=skia.GradientShader.MakeLinear([(cx,cy),(cx+span,cy)],[col('fff3a8',lum),col('fff1ba',0)]))
            c.drawPath(path([(cx,cy-6*sc),(cx+span,cy-94*sc),(cx+span,cy+224*sc),(cx,cy+7*sc)]),beam)
        glow(cx,cy,sc*(135+117*cos((t-4.7)*2.42)**10),'fff5a7',.92)
    if t<5.8 and t>0.02:
        draw(NEAR,-(405*t+106*t*t-8.0*t**3),tilt*1.66+64*cos(t*1.21)+240*ramp(3.3,5,t),alpha=ramp(.2,.97,t))
    if t>5.2 and t<10.58:
        birds(t,2130-603*(t-5.2),569+34*sin(t*1.8)+599*push,1.6+3.6*push,'122939',9)
    draw(VIG,alpha=ramp(.06,.58,t)*(1-ramp(6,7.6,t)))
    return snap()

if __name__=='__main__':
    start=time.monotonic()
    setup()
    if sys.argv[1:]:
        shots=[]
        for k in sys.argv[1:]:
            t=float(k)
            im=frame(t).toarray()[:,:,:3]
            cv2.imwrite('world-shot'+k+'.jpg',cv2.resize(im,(960,540),interpolation=cv2.INTER_AREA),[1,95])
            shots.append(cv2.resize(im,(512,288),interpolation=cv2.INTER_AREA))
        while len(shots)%3: shots.append(shots[-1])
        cv2.imwrite('world-check.jpg',np.vstack([np.hstack(shots[i:i+3]) for i in range(0,len(shots),3)]),[1,94])
    else:
        proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pixel_format','bgra','-video_size','1920x1080','-framerate','30','-i','pipe:0','-an','-c:v','libx264','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-threads','2','-movflags','+faststart','world.mp4'],stdin=subprocess.PIPE)
        for i in range(480):
            im=frame(i/30)
            proc.stdin.write(im.toarray())
            if i%60==0:print(i,time.monotonic()-start,flush=True)
        proc.stdin.close()
        assert proc.wait()==0
    print(time.monotonic()-start)
