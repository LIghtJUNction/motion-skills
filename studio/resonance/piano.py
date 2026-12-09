"""Authored 2.5D musical sculptures for RESONANCE.

All geometry is generated from musical key identities and one film clock.
This is a raster illustration with depth-buffered solids, not ray tracing.
"""
from __future__ import annotations

import math
import numpy as np
import skia

TAU = math.tau
WHITE_PCS = (0, 2, 4, 5, 7, 9, 11)
WHITE_MIDI = tuple(m for m in range(36, 108) if m % 12 in WHITE_PCS)
CX, CY = 540.0, 990.0
BLUE = (35, 66, 225)
CREAM = (244, 239, 221)
INK = (15, 18, 27)


def _ease(v):
    v = max(0.0, min(1.0, v))
    return v*v*(3.0-2.0*v)


def _mix(a, b, v):
    return tuple(x+(y-x)*v for x, y in zip(a, b))


def _color(rgb, alpha=255):
    return skia.ColorSetARGB(int(max(0, min(255, alpha))), *[int(max(0, min(255, x))) for x in rgb])


def _path(points):
    p = skia.Path()
    p.moveTo(*points[0])
    for xy in points[1:]:
        p.lineTo(*xy)
    p.close()
    return p


def _rotation(rx, ry, rz):
    sx,cx = math.sin(rx),math.cos(rx)
    sy,cy = math.sin(ry),math.cos(ry)
    sz,cz = math.sin(rz),math.cos(rz)
    return np.array(((cz,-sz,0),(sz,cz,0),(0,0,1))) @ np.array(((cy,0,sy),(0,1,0),(-sy,0,cy))) @ np.array(((1,0,0),(0,cx,-sx),(0,sx,cx)))


def _project(pts):
    p = np.asarray(pts, dtype=float)
    scale = 1600.0/(1600.0-p[:,2])
    return np.column_stack((CX+p[:,0]*scale, CY+p[:,1]*scale))


def _note_activity(events, t):
    out = {}
    for n in events.get('notes', []):
        age = t-float(n['time'])
        dur = float(n.get('duration', .2))
        if not 0 <= age < min(1.5, dur+.4):
            continue
        inst = str(n.get('instrument', ''))
        if 'pad' in inst or 'bass' in inst:
            continue
        vel = float(n.get('velocity', .8))
        if vel > 1:
            vel /= 127
        a = vel * math.exp(-age/.28)
        midi = int(n.get('midi', 62))
        out[midi] = max(a, out.get(midi,0))
    return out


def _energy(events, t, kind):
    value = 0.0
    items = events.get('hits',[]) if kind == 'bass' else events.get('notes',[])
    for n in items:
        age = t-float(n['time'])
        if 0 <= age < .8:
            label = str(n.get('instrument',''))
            if kind == 'bass' and not ('kick' in label or 'bass' in label):
                continue
            value = max(value, math.exp(-age/(.21 if kind=='bass' else .31))*float(n.get('velocity',.8)))
    return min(value,1.0)


def _face(faces, vertices, rgb, material='ivory', alpha=255):
    v = np.asarray(vertices, dtype=float)
    normal = np.cross(v[1]-v[0],v[2]-v[0])
    norm = np.linalg.norm(normal)
    if norm < 1e-8:
        return
    normal /= norm
    if normal[2] <= 0:
        return
    illumination = max(0.,float(normal @ np.array((-.31,-.58,.75))))
    shade = .58 + .42*illumination
    col = tuple(x*shade for x in rgb)
    faces.append((float(np.mean(v[:,2])), _project(v), col, material, alpha, v[:,2]))


def _key_solid(faces, a0, a1, inner, outer, z0, z1, thick, rot, color, black=False, lift=0.0):
    """A curved trapezoidal key with a front, back and explicit bevel edge."""
    angles = np.linspace(a0, a1, 4)
    center_angle=(a0+a1)*.5
    center_z=(z0+z1)*.5
    slope=(z1-z0)/max(1e-9,a1-a0)
    mid_radius=(inner+outer)*.5
    def point(r,a):
        z=center_z+slope*math.sin(a-center_angle)*r/mid_radius
        return (r*math.cos(a),r*math.sin(a),z+lift)
    top = np.array([point(outer,a) for a in angles] +
                   [point(inner,a) for a in angles[::-1]])
    bottom = top.copy(); bottom[:,2] -= thick
    top = top @ rot.T; bottom = bottom @ rot.T
    side_col = _mix(color, (28,34,55), .56 if black else .20)
    for j in range(len(top)):
        q=(j+1)%len(top)
        _face(faces,[bottom[j],bottom[q],top[q],top[j]],side_col,'side')
    _face(faces,top,color,'ebony' if black else 'ivory')


def _keyboard(faces, rot, turns, height, t, activity, radius=285.0, width=136.0, phase=-math.pi/2, opacity=255):
    n=len(WHITE_MIDI)
    extent = TAU*turns
    for i,midi in enumerate(WHITE_MIDI):
        u0=(i+.035)/n; u1=(i+.965)/n
        a0=phase+extent*u0; a1=phase+extent*u1
        a=activity.get(midi,0.0)
        col=_mix(CREAM,(229,255,108),min(1,a*1.35))
        z0=height*(u0-.5)-a*10; z1=height*(u1-.5)-a*10
        _key_solid(faces,a0,a1,radius-width*.5,radius+width*.5,z0,z1,28,rot,col)
        if midi%12 in (0,2,5,7,9):
            # A black key crosses its authentic neighbouring white-key seam.
            bmidi=midi+1
            ub=(i+1)/n
            ua,uc=ub-.265/n,ub+.265/n
            ba=activity.get(bmidi,0.0)
            bc=_mix((25,30,43),(238,112,76),min(1,ba*1.4))
            _key_solid(faces,phase+extent*ua,phase+extent*uc,
                       radius-width*.5-1,radius+width*.14,
                       height*(ua-.5)+15-ba*7,height*(uc-.5)+15-ba*7,
                       17,rot,bc,True)


def _annulus(faces, rot, radius, width, thickness, color, t=0, amplitude=0, kind='metal', phase=0, alpha=255):
    count=144
    for i in range(count):
        a0=TAU*i/count; a1=TAU*(i+1)/count
        z0=amplitude*math.sin(a0*5+t*11+phase)
        z1=amplitude*math.sin(a1*5+t*11+phase)
        # The deliberately narrow acoustic ring visibly undulates with notes.
        verts=np.array(((radius*math.cos(a0),radius*math.sin(a0),z0),
                        (radius*math.cos(a1),radius*math.sin(a1),z1),
                        ((radius-width)*math.cos(a1),(radius-width)*math.sin(a1),z1),
                        ((radius-width)*math.cos(a0),(radius-width)*math.sin(a0),z0)))
        transformed=verts@rot.T
        col=_mix(color,(250,238,206),.13+.13*math.sin(a0*3+t))
        _face(faces,transformed,col,kind,alpha)
        verts2=verts.copy();verts2[:,2]-=thickness
        b=verts2@rot.T
        _face(faces,[b[0],b[1],transformed[1],transformed[0]],_mix(col,INK,.38),'side',alpha)


def _draw_faces(canvas, faces):
    """Rasterize with a depth buffer so overlapping piano keys remain solid."""
    image=np.zeros((1920,1080,4),dtype=np.uint8)
    depth=np.full((1920,1080),-np.inf,dtype=np.float32)
    faces.sort(key=lambda f:f[0])
    for z,xy,rgb,material,alpha,zs in faces:
        if alpha < 1:
            continue
        rgb=np.array(rgb,dtype=np.float32)
        if material=='ivory':
            rgb=rgb*.94+np.array((255,252,240))*.06
        elif material=='ebony':
            rgb=rgb*.95+np.array((100,125,170))*.05
        for j in range(1,len(xy)-1):
            vertices=xy[[0,j,j+1]]
            zz=zs[[0,j,j+1]]
            minx=max(0,int(math.floor(np.min(vertices[:,0]))))
            maxx=min(1080,int(math.ceil(np.max(vertices[:,0])))+1)
            miny=max(0,int(math.floor(np.min(vertices[:,1]))))
            maxy=min(1920,int(math.ceil(np.max(vertices[:,1])))+1)
            if minx>=maxx or miny>=maxy:
                continue
            (ax,ay),(bx,by),(cx,cy)=vertices
            denominator=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
            if abs(denominator)<1e-8:
                continue
            yy,xx=np.ogrid[miny:maxy,minx:maxx]
            xx=xx+.5;yy=yy+.5
            a=((by-cy)*(xx-cx)+(cx-bx)*(yy-cy))/denominator
            b=((cy-ay)*(xx-cx)+(ax-cx)*(yy-cy))/denominator
            c=1-a-b
            # Perspective-correct depth, preserving raised keys and crossings.
            q=a/(1600-zz[0])+b/(1600-zz[1])+c/(1600-zz[2])
            new_z=1600-1/np.maximum(q,1e-8)
            dview=depth[miny:maxy,minx:maxx]
            mask=(a>=-1e-7)&(b>=-1e-7)&(c>=-1e-7)&(new_z>dview)
            if not np.any(mask):
                continue
            iview=image[miny:maxy,minx:maxx]
            if alpha==255:
                iview[mask,:3]=np.clip(rgb,0,255).astype(np.uint8)
                iview[mask,3]=255
            else:
                aold=iview[mask,3].astype(np.float32)/255
                anew=alpha/255.
                afinal=anew+aold*(1-anew)
                result=(rgb*anew+iview[mask,:3]*(aold*(1-anew))[:,None])/np.maximum(afinal[:,None],1e-6)
                iview[mask,:3]=np.clip(result,0,255).astype(np.uint8)
                iview[mask,3]=(afinal*255).astype(np.uint8)
            dview[mask]=new_z[mask]
    canvas.drawImage(skia.Image.fromarray(image,colorType=skia.ColorType.kRGBA_8888_ColorType),0,0)


def _background(canvas, t, mode):
    if mode=='resonator':
        base=(16,22,38); top=(34,42,59)
    else:
        base=(25,48,193); top=(49,80,239)
    p=skia.Paint()
    p.setShader(skia.GradientShader.MakeLinear([(0,0),(1080,1920)],[_color(top),_color(base)]))
    canvas.drawRect(skia.Rect.MakeWH(1080,1920),p)
    # A single broad pool grounds the floating instrument in a coherent stage.
    shadow = skia.Paint(AntiAlias=True,Color=_color((0,6,32),88))
    shadow.setMaskFilter(skia.MaskFilter.MakeBlur(skia.BlurStyle.kNormal_BlurStyle,58))
    sy=1480 if mode not in ('ring','suspension') else 1370
    canvas.drawOval(skia.Rect.MakeLTRB(240,sy-42,840,sy+50),shadow)


def render_piano(canvas, t, width, height, events, mode='ring'):
    """Draw onto a canvas already normalized to 1080×1920.

    Supported modes: ring (13.5–15.5), suspension (15.5–16),
    helix (19–23), resonator (23–27.5). No text or labels are rendered.
    """
    canvas.save()
    _background(canvas,t,mode)
    activity=_note_activity(events,t)
    faces=[]
    if mode in ('ring','suspension'):
        u=math.sin(math.pi*_ease((min(t,15.5)-13.5)/2))
        drift=0 if mode=='suspension' else .022*u*math.sin((t-13.5)*2.3)
        rot=_rotation(-.34*u,.16*u,-.11*u+drift)
        # During the rest, only a tiny physical residual remains.
        if mode=='suspension':
            age=t-15.5
            activity={k:v*(.35+.65*math.exp(-age/.3)) for k,v in _note_activity(events,15.5).items()}
            rot=_rotation(.0015*math.sin(age*24)*math.exp(-age/.25),0,0)
        _keyboard(faces,rot,1,0,t,activity,radius=285,width=138)
    elif mode=='helix':
        u=_ease((t-19)/2.7)
        rot=_rotation(.97*u,.26*u,-.10*u+.07*math.sin((t-19)*.7))
        turns=1+1.1*u
        height=850*u
        phase=-math.pi/2+.20*(t-19)
        _keyboard(faces,rot,turns,height,t,activity,radius=263+22*(1-u),width=138-3*u,phase=phase)
    elif mode=='resonator':
        local=t-23
        grow=_ease(local/.7)
        close=_ease((local-3.0)/1.35)
        pulse=_energy(events,t,'bass')
        melody=_energy(events,t,'melody')
        turns=2.1-1.1*grow
        height=850*(1-grow)
        rot=_rotation((.97-.42*grow)*(1-close),.26*(1-close),(-.07655*(1-grow)+.12*math.sin(local*.7))*(1-close))
        _keyboard(faces,rot,turns,height,t,activity,radius=263+22*grow,width=135+3*grow,phase=-math.pi/2+.8*(1-grow))
        # Two thin acoustical bands join the keyboard rather than replacing it.
        visibility=grow*(1-close)
        for j in range(2):
            rr=_rotation((1.18 if j==0 else -.92)*visibility,
                         (-.92 if j==0 else 1.13)*visibility,
                         (.4+local*.18)*(1-close))
            radius=335+10*pulse if j==0 else 298+7*melody
            radius=354+(radius-354)*(1-close)
            _annulus(faces,rr,radius,8+9*visibility,8,
                     (237,119,73) if j==0 else (223,242,131),
                     t,amplitude=5*melody*visibility,phase=j*1.7,
                     alpha=int(255*visibility))
            # Open parallel wires make the second ring a harp-like instrument.
            if j==1 and visibility>.01:
                for k in range(-8,9):
                    x=k*28.0
                    half=math.sqrt(max(0,(radius-17)**2-x*x))
                    samples=[]
                    for a in np.linspace(-1,1,28):
                        z=6*melody*math.sin((a+1)*math.pi*(2+(k%3)))*math.sin(t*14+k)
                        samples.append((x,half*a,z))
                    v=np.array(samples)@rr.T
                    pts=_project(v)
                    # Store narrow ribbons with the same depth sort as solids.
                    for a,b,za,zb in zip(pts[:-1],pts[1:],v[:-1,2],v[1:,2]):
                        delta=b-a
                        ln=max(1e-6,float(np.linalg.norm(delta)))
                        n=np.array((-delta[1],delta[0]))/ln*.85
                        xy=np.array((a-n,b-n,b+n,a+n))
                        faces.append((float((za+zb)/2),xy,(216,229,153),'wire',int(140*visibility),np.array((za,zb,zb,za))))
    else:
        canvas.restore()
        raise ValueError('Unknown piano scene mode: '+str(mode))
    _draw_faces(canvas,faces)
    canvas.restore()

