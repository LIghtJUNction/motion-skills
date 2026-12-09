"""RESONANCE — authored musical objects, rendered from the score's event clock.

The material rendering is deliberately 2.5D: analytic relief textures and Skia
geometry, not captured footage or a claim of physical simulation.
"""
from __future__ import annotations
import json, math
from functools import lru_cache
from pathlib import Path
import numpy as np
import skia

ROOT = Path(__file__).resolve().parent
PLAN = json.loads((ROOT / 'plan.json').read_text())
W, H = PLAN['width'], PLAN['height']
CX, CY, R = (PLAN['anchor'][k] for k in ('x','y','radius'))
TAU = math.tau
CREAM = '#eee8d9'
INK = '#101318'
BLUE = '#2244df'
CORAL = '#e96a4c'

def clamp(x, lo=0., hi=1.): return max(lo,min(hi,x))
def smooth(x):
    x=clamp(x);return x*x*(3-2*x)
def color(s, a=1.):
    if isinstance(s,int): return s
    s=s.lstrip('#');return skia.ColorSetARGB(int(clamp(a)*255),int(s[:2],16),int(s[2:4],16),int(s[4:6],16))
def paint(s, a=1., stroke=0.):
    p=skia.Paint(AntiAlias=True,Color=color(s,a))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style);p.setStrokeWidth(stroke);p.setStrokeCap(skia.Paint.kRound_Cap)
    return p
def circle(c,x,y,r,col,a=1.,stroke=0.):c.drawCircle(x,y,max(.01,r),paint(col,a,stroke))
def oval(c,x,y,rx,ry,col,a=1.,stroke=0.):c.drawOval(skia.Rect.MakeXYWH(x-rx,y-ry,rx*2,ry*2),paint(col,a,stroke))
def line(c,x1,y1,x2,y2,col,width=1.,a=1.):c.drawLine(x1,y1,x2,y2,paint(col,a,width))
def polygon(c,pts,col,a=1.,stroke=0.):
    p=skia.Path();p.moveTo(*pts[0])
    for xy in pts[1:]:p.lineTo(*xy)
    if not stroke:p.close()
    c.drawPath(p,paint(col,a,stroke))
def path(c,pts,col,width=1,a=1,closed=False):
    p=skia.Path();p.moveTo(*pts[0])
    for xy in pts[1:]:p.lineTo(*xy)
    if closed:p.close()
    c.drawPath(p,paint(col,a,width))
def radial(c,x,y,r,colors,positions=None):
    p=paint('#ffffff');p.setShader(skia.GradientShader.MakeRadial((x,y),r,[color(z) for z in colors],positions))
    c.drawRect(skia.Rect.MakeWH(W,H),p)
def gradient(c,rect,colors,points=None,radius=0):
    x,y,w,h=rect
    p=paint('#ffffff');p.setShader(skia.GradientShader.MakeLinear(points or [(x,y),(x+w,y+h)],[color(z) for z in colors]))
    rr=skia.Rect.MakeXYWH(x,y,w,h)
    if radius:c.drawRoundRect(rr,radius,radius,p)
    else:c.drawRect(rr,p)
def shadow(c,x,y,rx,ry,alpha=.25,blur=25):
    p=paint('#000000',alpha);p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.BlurStyle.kNormal_BlurStyle,blur))
    c.drawOval(skia.Rect.MakeXYWH(x-rx,y-ry,rx*2,ry*2),p)
def image_at(c,img,x,y,w,h=None,alpha=1.):
    if h is None:h=w
    p=paint('#ffffff',alpha)
    c.drawImageRect(img,skia.Rect.MakeXYWH(x,y,w,h),skia.SamplingOptions(skia.FilterMode.kLinear),p)

@lru_cache(None)
def texture(kind, n=1050):
    """Original analytic materials. Grain is stationary in object coordinates."""
    q=(np.arange(n,dtype=np.float32)+.5)/(n/2)-1
    x,y=np.meshgrid(q,q);r=np.sqrt(x*x+y*y);a=np.arctan2(y,x)
    rng=np.random.default_rng({'vinyl':7,'speaker':11,'brass':18,'skin':24}.get(kind,31))
    noise=rng.normal(0,1,(n,n)).astype(np.float32)
    if kind=='vinyl':
        micro=2.5*np.sin(r*1700)+1.2*np.sin(r*3100)+noise*.7
        shine=(np.maximum(0,np.cos(a+.65))**28+np.maximum(0,np.cos(a-2.5))**32)*26
        shine*=.45+.55*np.sin(r*1.4)
        base=11+micro+shine
        rgb=np.stack([base*.87,base*.98,base*1.1],-1)
        outer=np.clip((r-.979)/.012,0,1)*16
        rgb+=outer[...,None]
    elif kind=='speaker':
        z=.15*np.exp(-(r/.28)**2)-.28*np.exp(-((r-.45)/.30)**2)+.10*np.exp(-((r-.9)/.08)**2)
        gy,gx=np.gradient(z);nx=-gx*n*.7;ny=-gy*n*.7
        length=np.sqrt(1+nx*nx+ny*ny)
        diffuse=np.clip((-.55*nx-.7*ny+.45)/length,0,1)
        rim=np.exp(-((r-.9)/.07)**2)
        center=np.exp(-(r/.22)**4)
        weave=(np.sin(x*1150)*np.sin(y*1000))*1.5*(1-center)
        base=14+diffuse*58+noise*.9+weave+rim*8
        rgb=np.stack([base*.88,base*.96,base*1.04],-1)
        rgb+=center[...,None]*np.stack([diffuse*11,diffuse*12,diffuse*13],-1)
    elif kind=='brass':
        grain=np.sin(r*1600)*3+np.sin(r*2670)*1.2+noise*1.3
        gloss=(np.cos(a+.2)**18)*70 + (np.cos(a-1.25)**28)*18
        radialTone=45+35*(1-r)+gloss+grain
        rgb=np.stack([radialTone*1.6+35,radialTone*1.22+16,radialTone*.63+5],-1)
        hammer=np.sin(x*145+np.sin(y*75)*2)*np.sin(y*130)*2
        rgb+=hammer[...,None]
    elif kind=='skin':
        base=209+noise*2.3+5*np.sin(x*2+y)-10*r*r
        fibers=np.sin(x*1120+y*450)*.6+np.sin(y*1300-x*100)*.7
        rgb=np.stack([base+15+fibers,base+10+fibers,base-3+fibers],-1)
    else:raise ValueError(kind)
    rgba=np.empty((n,n,4),np.uint8);rgba[:,:,:3]=np.clip(rgb,0,255).astype(np.uint8)
    rgba[:,:,3]=(np.clip((1-r)*n/2,0,1)*255).astype(np.uint8)
    return skia.Image.fromarray(rgba,colorType=skia.ColorType.kRGBA_8888_ColorType)

@lru_cache(None)
def grain(w=540,h=960):
    rng=np.random.default_rng(245)
    a=np.zeros((h,w,4),np.uint8)
    a[:,:,:3]=255
    a[:,:,3]=rng.integers(0,8,(h,w),dtype=np.uint8)
    return skia.Image.fromarray(a,colorType=skia.ColorType.kRGBA_8888_ColorType)

def envelope(events,t,kinds,decay=.22,notes=True):
    rows=events.get('notes' if notes else 'hits',[])
    total=0
    for e in rows:
        dt=t-e['time']
        if 0<=dt<decay*7 and e['instrument'] in kinds:
            total+=e.get('velocity',.7)*math.exp(-dt/decay)
    return min(total,1.4)

def nearest_note(events,t):
    rows=[e for e in events.get('notes',[]) if e['time']<=t and e['instrument'] in ('piano','pluck','lead','arp')]
    return rows[-1] if rows else None

def disc(c,kind,t,r=R,rotation=0):
    c.save();c.translate(CX,CY);c.rotate(rotation)
    image_at(c,texture(kind),-r,-r,r*2)
    c.restore()

def wood(c,base='#e5cfab'):
    c.clear(color(base))
    gradient(c,(0,0,W,H),['#ddc09a','#efdaba','#d8b991'],[(0,0),(W,H)])
    for i in range(130):
        x=(i/129)*W
        pts=[]
        for j in range(30):
            y=j/29*H
            xx=x+7*math.sin(y*.004+i*.13)+2*math.sin(y*.018+i*.33)
            pts.append((xx,y))
        path(c,pts,'#6a4c2d',.8,.035+(.02 if i%5==0 else 0))

def guitar(c,t,events):
    wood(c)
    # Macro view: the dark soundhole is the future record/speaker landmark.
    shadow(c,CX,CY+12,R+16,R+16,.22,20)
    circle(c,CX,CY,R+24,'#5a3824')
    for rr,col,sw in [(R+20,'#d6ad6d',5),(R+12,'#201b17',4),(R+6,'#b88246',5),(R,'#111316',6)]:circle(c,CX,CY,rr,col,1,sw)
    circle(c,CX,CY,R-4,'#0c1014')
    p=paint('#ffffff');p.setShader(skia.GradientShader.MakeRadial((CX-100,CY-130),R*1.5,[color('#232521'),color('#080a0e')]))
    c.drawCircle(CX,CY,R-6,p)
    # Rosewood bridge, deliberately mostly outside the circular focal subject.
    gradient(c,(322,1495,436,86),['#2d1f1a','#62412b','#2d1f1a'],radius=18)
    gradient(c,(362,1503,356,15),['#eed5b0','#a48d69'],radius=4)
    tension=envelope(events,t,('pluck','piano','lead','arp'),.50)
    for i in range(6):
        x=429+i*44
        pts=[]
        for j in range(180):
            y=140+j/179*1370
            amp=tension*(6-i*.55)*math.sin(math.pi*(y-140)/1370)
            xx=x+amp*math.sin((y-140)*(.012+i*.001)+t*(47+i*8))
            pts.append((xx,y))
        path(c,[(a+3,b+5) for a,b in pts],'#000000',3.3,.24)
        path(c,pts,'#75674a',3.9-i*.42,1)
        path(c,[(a-.7,b) for a,b in pts],'#f9efc9',1.5-i*.13,.95)
        circle(c,x,1542,7,'#101419');circle(c,x-1,1540,2.2,'#c9b486')
    # A small plectrum makes the initiating contact visible, then leaves.
    u=clamp((t-.24)/.55)
    if t<1.1:
        x=360+340*smooth(u);y=760+88*math.sin(u*math.pi)
        c.save();c.translate(x,y);c.rotate(-40+50*u)
        p=skia.Path();p.moveTo(-28,-30);p.cubicTo(0,-48,39,-18,32,0);p.cubicTo(20,36,0,57,-17,27);p.cubicTo(-33,5,-42,-19,-28,-30);p.close()
        sh=paint('#28160f',.24*(1-smooth((t-.8)/.3)));sh.setMaskFilter(skia.MaskFilter.MakeBlur(skia.BlurStyle.kNormal_BlurStyle,8));c.drawPath(p,sh)
        c.drawPath(p,paint(CORAL,1-smooth((t-.8)/.3)));c.restore()

def turntable(c,t,events,reprise=False):
    wood(c,'#d9c6ae')
    # A cobalt deck, a black record and a polished mechanical tonearm.
    shadow(c,548,1040,482,510,.23,40)
    gradient(c,(64,471,952,1036),['#253fbd','#1b318e','#10266f'],radius=32)
    line(c,96,476,982,476,'#8496f4',2,.5)
    for x in [100,980]:
        for y in [509,1469]:
            circle(c,x,y,5,'#0a1749');line(c,x-2,y,x+2,y,'#7888b8',1)
    circle(c,CX,CY,R+14,'#070f22')
    circle(c,CX,CY,R+9,'#d0d5de')
    circle(c,CX,CY,R+4,'#333c51')
    rot=(t-3.5)*55
    disc(c,'vinyl',t,rotation=rot)
    c.save();c.translate(CX,CY);c.rotate(rot)
    circle(c,0,0,114,CORAL)
    circle(c,0,0,109,'#fa885f',1,1)
    circle(c,0,0,63,'#1b202b',.9,1)
    for j in range(12):
        a=j*TAU/12
        line(c,math.cos(a)*80,math.sin(a)*80,math.cos(a)*(82+(j%3)*5),math.sin(a)*(82+(j%3)*5),'#542b24',2,.9)
    # Abstract spindle label, no copied branding or editorial label.
    line(c,-43,-25,-43,19,'#2c1e1d',5);circle(c,-52,21,10,'#2c1e1d')
    c.restore()
    circle(c,CX,CY,8,'#bbccd5');circle(c,CX-1,CY-2,3,'#f5f6f6')
    # Tonearm approaches the groove with a contact at the shot entrance.
    settle=smooth((t-(17 if reprise else 3.5))/.28)
    needle=(826+10*(1-settle),CY-105)
    points=[(938,638),(938,730),(needle[0]+54,needle[1]-91),(needle[0],needle[1])]
    path(c,[(x+8,y+12) for x,y in points],'#000000',20,.32)
    path(c,points,'#151e32',21)
    path(c,points,'#bdc6c9',14)
    path(c,[(x-3,y-2) for x,y in points],'#f0f0e8',3,.75)
    circle(c,938,638,38,'#0a162d');circle(c,938,638,26,'#a6b3bc');circle(c,938,638,18,'#202c44');circle(c,930,631,5,'#edf2e9')
    c.save();c.translate(*needle);c.rotate(32)
    gradient(c,(-15,-42,31,63),['#151b25','#353a44'],radius=4)
    line(c,0,18,0,28,'#dadfdf',2)
    c.restore()
    # Single hardware switch establishes the scale of the deck.
    circle(c,134,1393,22,'#081c47');circle(c,134,1393,15,'#bdc5d4');circle(c,134,1389,4,'#f4ebd6')

@lru_cache(None)
def perforation():
    surf=skia.Surface(W,H);c=surf.getCanvas();c.clear(color('#111820'))
    for y in range(-14,H+14,22):
        for x in range(-12,W+12,22):
            off=11 if (y//22)%2 else 0
            circle(c,x+off,y,4.1,'#050a0f')
            line(c,x+off-2,y+4,x+off+2,y+4,'#24313c',1,.4)
    return surf.makeImageSnapshot()

def speaker(c,t,events,drop=False):
    c.clear(color('#101820'))
    image_at(c,perforation(),0,0,W,H)
    # Large low-frequency body motion comes from the actual kick/bass events.
    pulse=envelope(events,t,('kick',),.16,False)+.45*envelope(events,t,('bass',),.22)
    radialPaint=paint('#ffffff');radialPaint.setShader(skia.GradientShader.MakeRadial((CX,CY),850,[color('#000000',0),color('#020b17',.8)]))
    c.drawRect(skia.Rect.MakeWH(W,H),radialPaint)
    shadow(c,CX,CY+28,R+26,R+26,.7,32)
    circle(c,CX,CY,R+20,'#05090d')
    p=paint('#ffffff');p.setShader(skia.GradientShader.MakeSweep(CX,CY,[color(z) for z in ['#73818b','#18232c','#05090e','#556472','#a7b4bc','#18212b','#73818b']]))
    c.drawCircle(CX,CY,R+11,p)
    circle(c,CX,CY,R-3,'#080c12')
    disc(c,'speaker',t,r=R-9+pulse*8.5)
    for rr in [R-26,R-36,R-48]:circle(c,CX,CY,rr,'#040a11',.7,2)
    circle(c,CX,CY,(R-82)*(1+pulse*.018),'#78838c',.1,2)
    # The dust cap remains a distinct, centered convex form as the cone moves.
    cap_radius=96*(1+pulse*.035)
    cap_y=CY+3*pulse
    cap=paint('#ffffff')
    cap.setShader(skia.GradientShader.MakeRadial((CX-31,cap_y-38),cap_radius*1.62,[color('#54616b'),color('#202a33'),color('#080f17')],[0,.47,1]))
    c.drawCircle(CX,cap_y,cap_radius,cap)
    circle(c,CX,cap_y,cap_radius,'#87959e',.23,1.5)
    for j in range(8):
        a=(j+.5)*TAU/8;x=CX+math.cos(a)*(R+4);y=CY+math.sin(a)*(R+4)
        circle(c,x,y,8,'#040a10');line(c,x-3,y-2,x+3,y+2,'#6b7784',1.8)
    # Ambient reflected blue changes continuously, with no full-screen flashing.
    for j in range(3):
        rr=R+30+j*12
        oval(c,CX,CY,rr,rr,'#315e8a',(.08+.08*pulse)/(j+1),1.3)

def drum(c,t,events):
    radial(c,340,650,1600,['#ecebe1','#d1d8d6'])
    shadow(c,CX+16,CY+35,R+39,R+39,.29,32)
    circle(c,CX,CY,R+21,'#7e9496')
    p=paint('#ffffff');p.setShader(skia.GradientShader.MakeSweep(CX,CY,[color(z) for z in ['#ecf1ef','#718087','#14282f','#d5dfdd','#f2f1e8','#677f85','#ecf1ef']]))
    c.drawCircle(CX,CY,R+15,p)
    disc(c,'skin',t,r=R-3)
    circle(c,CX,CY,R-4,'#67716b',1,2)
    circle(c,CX,CY,R-18,'#948b70',.45,1)
    pulse=envelope(events,t,('kick','clap','rim','tom'),.23,False)
    for j in range(10):
        a=j*TAU/10+.1;x=CX+math.cos(a)*(R+21);y=CY+math.sin(a)*(R+21)
        c.save();c.translate(x,y);c.rotate(a*180/math.pi)
        gradient(c,(-11,-16,30,32),['#526770','#ecf2f0','#53656b'],radius=4)
        circle(c,0,0,5,'#38484c');line(c,-2,-2,2,2,'#cad6d5',1.5);c.restore()
    hits=[e for e in events.get('hits',[]) if e['instrument'] in ('kick','clap','rim','tom') and 0<=t-e['time']<.8]
    c.save();clip=skia.Path();clip.addCircle(CX,CY,R-21);c.clipPath(clip,doAntiAlias=True)
    for e in hits:
        dt=t-e['time'];rr=dt*660
        shadow(c,CX-38,CY+13,45+dt*120,37+dt*100,.10*math.exp(-dt*9),15)
        for k in range(3):
            rad=rr-k*20
            if rad>0:
                circle(c,CX-38,CY+13,rad,'#506e72',.20*math.exp(-dt*3)/(k+1),2.1)
                circle(c,CX-38,CY+14,rad+2,'#ffffff',.27*math.exp(-dt*3)/(k+1),2.2)
    c.restore()
    # A real playing gesture: stick tip reaches the head at drum attacks.
    recent=[e for e in events.get('hits',[]) if e['instrument'] in ('clap','rim','tom') and -.15<t-e['time']<.35]
    dt=min([abs(t-e['time']) for e in recent],default=.32)
    tip=(CX-38+18*dt,CY+13-180*min(dt/.3,1))
    pts=[tip,(1088,520)]
    path(c,[(x+12,y+15) for x,y in pts],'#172d34',22,.15)
    path(c,pts,'#a57f46',18)
    path(c,[(x-3,y-2) for x,y in pts],'#ebcc92',10)
    oval(c,*tip,12,18,'#d5b578')

def cymbal(c,t,events,reprise=False):
    gradient(c,(0,0,W,H),['#172a2b','#2d4d49','#0c2229'])
    # The swept reflection rotates with the cymbal, not with the screen.
    pulse=envelope(events,t,('cymbal','hat','crash'),.20,False)
    wobble=math.sin(t*38)*pulse*.012
    shadow(c,CX+25,CY+85,R+30,R*.94,.55,42)
    c.save();c.translate(CX,CY);c.scale(1,1+wobble);c.translate(-CX,-CY)
    disc(c,'brass',t,rotation=(t-11)*16)
    circle(c,CX,CY,R-4,'#e6ba6e',.8,2)
    for rr in [R-12,R-18,R-23,64,70]:circle(c,CX,CY,rr,'#4f361d',.22,1)
    p=paint('#ffffff');p.setShader(skia.GradientShader.MakeRadial((CX-22,CY-30),98,[color('#f4d39b'),color('#af7838'),color('#443522')],[0,.62,1]))
    c.drawCircle(CX,CY,73,p)
    circle(c,CX,CY,19,'#263131');circle(c,CX,CY,11,'#0b171b');circle(c,CX-3,CY-4,4,'#728c8d')
    c.restore()
    # A withdrawn stick remains a spatial cue, not a repeated transition effect.
    if not reprise:
        u=clamp((t-11)/.4);x=150-60*u;y=690-70*u
        line(c,-80,360,x,y,'#b99564',16,.6)

def notation(c,t,events):
    c.clear(color('#efeadd'))
    for i in range(5):
        y=CY-128+i*64
        line(c,60,y,1020,y,'#4b5048',2.2,.42)
    pulse=envelope(events,t,('piano','pluck','lead','arp'),.18)
    # A monumental note is the circle that has persisted through the objects.
    rr=R*(1+.006*pulse)
    circle(c,CX,CY,rr,INK)
    stemx=CX+R-17
    line(c,stemx,CY,stemx,454,INK,31)
    p=skia.Path();p.moveTo(stemx,460);p.cubicTo(stemx+164,488,stemx+118,647,stemx+37,687)
    c.drawPath(p,paint(INK,1,29))

@lru_cache(None)
def title_fonts():
    candidates=[('/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc','cn'),('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','en')]
    fonts={}
    for filename,key in candidates:
        tf=skia.Typeface.MakeFromFile(filename) if Path(filename).is_file() else skia.Typeface.MakeFromName('serif' if key=='cn' else 'sans-serif',skia.FontStyle())
        fonts[key]=tf
    return fonts

def title(c,text,y,size,key,a=1,spacing=0):
    font=skia.Font(title_fonts()[key],size);font.setEdging(skia.Font.Edging.kSubpixelAntiAlias)
    if not spacing:
        width=font.measureText(text);c.drawString(text,(W-width)/2,y,font,paint(INK,a))
    else:
        widths=[font.measureText(ch) for ch in text];x=(W-sum(widths)-spacing*(len(text)-1))/2
        for ch,wd in zip(text,widths):c.drawString(ch,x,y,font,paint(INK,a));x+=wd+spacing

def resolve(c,t,events):
    c.clear(color('#eee8d9'))
    u=smooth((t-27.5)/1.1);r=R*(1-u)+96*u;y=CY-205*u
    # Final circle becomes the notehead; no unexplained logo replacement.
    pulse=envelope(events,t,('piano','pluck','lead','arp'),.45)
    circle(c,CX,y,r*(1+.008*pulse),INK)
    stem=235*smooth((t-27.7)/.7)
    line(c,CX+r-7,y,CX+r-7,y-stem,INK,15*u+.1)
    a=smooth((t-28.3)/.7)
    title(c,'共振',1310,145,'cn',a,18)
    title(c,'RESONANCE',1420,47,'en',a,11)

def get_shot(t):
    return next((s for s in PLAN['shots'] if s['start']<=t<s['end']),PLAN['shots'][-1])

def render(c,t,events):
    shot=get_shot(t)['id']
    if shot=='pluck':guitar(c,t,events)
    elif shot in ('vinyl','vinyl_reprise'):turntable(c,t,events,shot.endswith('reprise'))
    elif shot in ('speaker','speaker_drop'):speaker(c,t,events,shot.endswith('drop'))
    elif shot=='drum':drum(c,t,events)
    elif shot in ('cymbal','cymbal_reprise'):cymbal(c,t,events,shot.endswith('reprise'))
    elif shot=='notation':notation(c,t,events)
    elif shot in ('piano','suspension','piano_helix','resonator'):
        from piano import render_piano
        mode={'piano':'ring','piano_helix':'helix'}.get(shot,shot)
        render_piano(c,t,W,H,events,mode=mode)
    elif shot=='resolve':resolve(c,t,events)
    # Subtle screen-space film grain unifies these independently authored worlds.
    image_at(c,grain(),0,0,W,H,.20)
