"""Deterministic sculptural product film. Blender 4.3+, no downloaded assets.

Geometry is an authored exterior approximation. Tethered separation is an
illustrative material treatment, not a depiction of the device's internals.
Run: blender -b -t 8 -P render.py -- --frames 1:255 --width 720 --samples 24
"""
import argparse
import json
import math
import os
import random
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector, Matrix

HERE=Path(__file__).resolve().parent
for helper_dir in (HERE, HERE.parents[1]/'skills/fiber-macro-worlds/scripts'):
    if (helper_dir/'tether_curves.py').exists():
        sys.path.insert(0,str(helper_dir));break
from tether_curves import tether_points

P = argparse.ArgumentParser()
P.add_argument('--frames', default='1:255')
P.add_argument('--width', type=int, default=1080)
P.add_argument('--samples', type=int, default=64)
P.add_argument('--engine', default='CYCLES')
P.add_argument('--device', choices=['CPU','CUDA','OPTIX'], default='CPU')
P.add_argument('--denoise', action='store_true')
P.add_argument('--output', default=str(Path(__file__).parent / 'frames'))
P.add_argument('--save-blend', default='')
ARGS = P.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
OUT = Path(ARGS.output)
OUT.mkdir(parents=True, exist_ok=True)
PLAN=json.loads((HERE/'plan.json').read_text())
FPS = PLAN['video']['fps']
TAU = math.tau
random.seed(6208)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = ARGS.engine
scene.render.resolution_x = ARGS.width
scene.render.resolution_y = round(ARGS.width * 16 / 9)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '8'
scene.render.fps = FPS
scene.render.film_transparent = False
scene.render.threads_mode = 'FIXED'
scene.render.threads = 8
if ARGS.engine == 'CYCLES':
    scene.cycles.device = 'CPU' if ARGS.device=='CPU' else 'GPU'
    if ARGS.device!='CPU':
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type=ARGS.device
        prefs.refresh_devices()
        for d in prefs.devices:d.use=d.type==ARGS.device
        if not any(d.use for d in prefs.devices):raise RuntimeError('Requested render device is unavailable')
    scene.cycles.samples = ARGS.samples
    scene.cycles.use_denoising = ARGS.denoise
    if ARGS.denoise:
        scene.cycles.denoiser='OPTIX' if ARGS.device=='OPTIX' else 'OPENIMAGEDENOISE'
    scene.cycles.adaptive_threshold = .055
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 3
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.use_light_tree = True
else:
    scene.eevee.taa_render_samples = ARGS.samples
scene.render.use_persistent_data = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0
scene.view_settings.gamma = 1

world = bpy.data.worlds.new('Neutral photographic environment')
world.use_nodes = True
scene.world = world
wn = world.node_tree.nodes
wn.clear()
wout = wn.new('ShaderNodeOutputWorld')
cam_bg = wn.new('ShaderNodeBackground')
cam_bg.inputs['Color'].default_value = (.60, .605, .62, 1)
cam_bg.inputs['Strength'].default_value = 1
env_bg = wn.new('ShaderNodeBackground')
env_bg.inputs['Color'].default_value = (.72, .75, .8, 1)
env_bg.inputs['Strength'].default_value = .26
lp = wn.new('ShaderNodeLightPath')
mix = wn.new('ShaderNodeMixShader')
world.node_tree.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0])
world.node_tree.links.new(env_bg.outputs[0], mix.inputs[1])
world.node_tree.links.new(cam_bg.outputs[0], mix.inputs[2])
world.node_tree.links.new(mix.outputs[0], wout.inputs[0])

def mat(name, color, roughness=.3, metallic=0, noise=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    if noise:
        tex = m.node_tree.nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = 460
        tex.inputs['Detail'].default_value = 2
        bump = m.node_tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = noise
        bump.inputs['Distance'].default_value = .0015
        m.node_tree.links.new(tex.outputs['Fac'], bump.inputs['Height'])
        m.node_tree.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return m

resin = mat('Fine satin black polymer', (.005, .006, .008), .30, .05, .12)
resin.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.24
edge_resin = mat('Polished polymer edge', (.006, .007, .009), .235, .12, .10)
fiber_mat = mat('Graphite material tethers', (.022, .026, .031), .30, .25)
fine_mat = mat('Silver graphite secondary strands', (.08, .09, .105), .28, .42)
gold = mat('Brushed pale gold contact', (.67, .44, .18), .255, .82, .05)
silver = mat('Satin nickel connector', (.51, .56, .60), .24, .93, .035)
insulator = mat('Connector dark interior', (.003, .004, .006), .36, .05)
mark_mat = mat('Recessed charcoal contact mark', (.002, .003, .004), .58, 0)
mark_mat.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.08

root = bpy.data.objects.new('Product exterior', None)
scene.collection.objects.link(root)
front = bpy.data.objects.new('Tethered front shell', None)
scene.collection.objects.link(front)
front.parent = root
contact = bpy.data.objects.new('Contact lift', None)
scene.collection.objects.link(contact)
contact.parent = front
connector = bpy.data.objects.new('Connector shoulder', None)
scene.collection.objects.link(connector)
connector.parent = root
front_parts={}; back_parts={}
for part in ('upper','middle','lower'):
    for table,parent in ((front_parts,front),(back_parts,root)):
        ob=bpy.data.objects.new(('Front ' if table is front_parts else 'Rear ')+part,None)
        scene.collection.objects.link(ob);ob.parent=parent;table[part]=ob
contact.parent=front_parts['middle']

def attach(obj, material, parent=root):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    obj.parent = parent
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True
            p.material_index = 0
    return obj

def bevel(obj, amount=.025, segments=3):
    mod = obj.modifiers.new('Machined edge radius', 'BEVEL')
    mod.width = amount
    mod.segments = segments
    mod = obj.modifiers.new('Weighted corner normals', 'WEIGHTED_NORMAL')
    mod.keep_sharp = True
    return obj

def box(name, size, location, material, parent=root, radius=.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    o = bpy.context.object
    o.name = name
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    attach(o, material, parent)
    return bevel(o, radius, 4)

def cyl(name, radius, depth, loc, material, parent=root, bevel_width=.01):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=radius, depth=depth, location=loc)
    o=bpy.context.object
    o.name=name
    attach(o,material,parent)
    if bevel_width:
        bevel(o,bevel_width,3)
    return o

def hole(obj, x, y, radius):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=radius, depth=5, location=(x,y,0))
    cutter=bpy.context.object
    mod=obj.modifiers.new('Through aperture', 'BOOLEAN')
    mod.operation='DIFFERENCE'
    mod.object=cutter
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter,do_unlink=True)
    for p in obj.data.polygons:p.material_index=0

def rounded_polygon(vertices, radius=.12, n=9):
    result=[]
    for i,v in enumerate(vertices):
        a=Vector(vertices[i-1]); b=Vector(v); c=Vector(vertices[(i+1)%len(vertices)])
        aa=(a-b).normalized(); cc=(c-b).normalized()
        d=min(radius,(a-b).length*.35,(c-b).length*.35)
        p=b+aa*d; q=b+cc*d
        for j in range(n):
            t=j/(n-1)
            pt=(1-t)**2*p+2*(1-t)*t*b+t*t*q
            result.append((pt.x,pt.y))
    return result

outline = list(reversed(rounded_polygon([(-.90,2.0),(.90,2.0),(.90,-1.39),(.47,-1.39),(.44,-1.90),(-.44,-1.90),(-.47,-1.39),(-.90,-1.39)],.15,11)))

def clip_y(poly, lower, upper):
    for boundary,greater in ((lower,True),(upper,False)):
        result=[]
        for i,b in enumerate(poly):
            a=poly[i-1]
            ia=a[1]>=boundary if greater else a[1]<=boundary
            ib=b[1]>=boundary if greater else b[1]<=boundary
            if ia!=ib:
                u=(boundary-a[1])/(b[1]-a[1])
                result.append((lerp_scalar(a[0],b[0],u),boundary))
            if ib:result.append(b)
        poly=result
    return poly
def lerp_scalar(a,b,u):return a+(b-a)*u
def part_for(y):return 'upper' if y>.78 else ('lower' if y<-.64 else 'middle')

def slab(name, z, thickness, material, parent, poly):
    n=len(poly)
    vs=[(x,y,z-thickness/2) for x,y in poly]+[(x,y,z+thickness/2) for x,y in poly]
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    for i in range(n):
        j=(i+1)%n
        faces.append((i,j,n+j,n+i))
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],faces)
    me.update()
    o=bpy.data.objects.new(name,me)
    scene.collection.objects.link(o)
    hole(o,0,1.47,.198)
    attach(o,material,parent)
    bevel(o,.037,4)
    return o

partitioned_shells=[]
for part,lo,hi in [('upper',.78,2.1),('middle',-.64,.78),('lower',-2,-.64)]:
    poly=clip_y(outline,lo,hi)
    partitioned_shells.append(slab('Rear housing '+part,-.105,.16,resin,back_parts[part],poly))
    partitioned_shells.append(slab('Front housing '+part,.105,.16,resin,front_parts[part],poly))
intact_shells=[slab('Reassembled rear',-.105,.16,resin,root,outline),
               slab('Reassembled front',.105,.16,resin,front,outline)]

def tube_ring(name, outer, inner, depth, loc, material,parent=root):
    o=cyl(name,outer,depth,loc,material,parent,0)
    hole(o,loc[0],loc[1],inner)
    bevel(o,.007,3)
    return o

tube_ring('Warm metal aperture rim',.220,.197,.026,(0,1.47,.192),gold,front_parts['upper'])
tube_ring('Rear aperture rim',.211,.197,.018,(0,1.47,-.192),edge_resin,back_parts['upper'])
cyl('Circular touch electrode',.428,.035,(0,.025,.213),gold,contact,.013)
cyl('Contact undercut',.437,.022,(0,.025,.185),edge_resin,front_parts['middle'],.006)

# The mark is built from actual paths on the electrode rather than a texture.
def path(name, points, radius, material, parent=root, cyclic=False):
    cu=bpy.data.curves.new(name,'CURVE')
    cu.dimensions='3D'; cu.resolution_u=1; cu.bevel_depth=radius; cu.bevel_resolution=2
    sp=cu.splines.new('POLY'); sp.points.add(len(points)-1)
    for p,xyz in zip(sp.points,points): p.co=(*xyz,1)
    sp.use_cyclic_u=cyclic
    o=bpy.data.objects.new(name,cu); scene.collection.objects.link(o)
    attach(o,material,parent)
    return o

# A lower-case forked y silhouette, with a modestly slanted stem.
yp=[(-.145,.17),(-.07,.17),(.006,-.018),(.095,.17),(.173,.17),(-.045,-.277),(-.126,-.277),(-.04,-.103)]
me=bpy.data.meshes.new('Contact y silhouette')
me.from_pydata([(x,y+.025,.235) for x,y in yp],[],[tuple(range(len(yp)))])
logo=bpy.data.objects.new('Contact y',me);scene.collection.objects.link(logo);attach(logo,mark_mat,contact)
for k in range(3):
    rr=.045+k*.033
    pts=[(rr*math.sin(a),.276+rr*math.cos(a),.236) for a in [(-.72+1.44*j/24) for j in range(25)]]
    path('Contact NFC arc',pts,.009,mark_mat,contact)

# Extremely shallow machining lines provide the directional electrode reflection.
for i in range(-41,42):
    x=i*.01
    hh=math.sqrt(max(0,.415*.415-x*x))
    path('Contact brush line',[(x,.025-hh,.2345),(x,.025+hh,.2345)],.00065,gold,contact)

# Smooth capsule-shaped USB-C shell: explicitly model the thin metal wall.
def capsule_xz(width,height):
    r=height/2; straight=width/2-r;pts=[]
    for side in (1,-1):
        base=-math.pi/2 if side==1 else math.pi/2
        for j in range(33):
            a=base+math.pi*j/32
            pts.append((side*straight+r*math.cos(a),r*math.sin(a)-.012))
    return pts
outer= capsule_xz(.86,.30);inner=capsule_xz(.704,.178)
n=len(outer);vs=[]
for y,ring in [(-2.545,outer),(-2.545,inner),(-1.88,outer),(-1.88,inner)]:
    vs.extend((x,y,z) for x,z in ring)
faces=[]
for i in range(n):
    j=(i+1)%n
    faces.extend([(i,j,n+j,n+i),(i,2*n+i,2*n+j,j),(n+i,n+j,3*n+j,3*n+i),(2*n+i,3*n+i,3*n+j,2*n+j)])
me=bpy.data.meshes.new('USB-C capsule sleeve');me.from_pydata(vs,[],faces);me.update()
plug=bpy.data.objects.new('USB-C metal sleeve',me);scene.collection.objects.link(plug);attach(plug,silver,connector)
bevel(plug,.006,3)
box('Dark connector cavity',(.65,.32,.16),(0,-2.15,-.014),insulator,connector,.055)
box('USB-C central tongue',(.60,.31,.049),(0,-2.37,-.012),insulator,connector,.019)
for i in range(12):
    x=(i-5.5)*.045
    box('Recessed contact pin',(.022,.22,.009),(x,-2.378,.017),gold,connector,.003)

# Stable curve identities. Endpoints are evaluated through their owning transforms.
fibers=[];fiber_objects=[]
def fiber_bundle(name,anchors,radius,material):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=1
    cu.bevel_depth=radius;cu.bevel_resolution=1
    for a in anchors:
        sp=cu.splines.new('POLY');sp.points.add(20)
        fibers.append((sp,a))
    ob=bpy.data.objects.new(name,cu);scene.collection.objects.link(ob)
    attach(ob,material,root)
    fiber_objects.append(ob)
    return ob

def perimeter_at(t):
    # Resample by arc length so the strand density remains even through shoulders.
    distances=[0]
    for i in range(len(outline)):
        a=Vector(outline[i]);b=Vector(outline[(i+1)%len(outline)])
        distances.append(distances[-1]+(b-a).length)
    d=(t%1)*distances[-1]
    for i in range(len(outline)):
        if d<=distances[i+1]:
            w=(d-distances[i])/max(1e-9,distances[i+1]-distances[i])
            x=outline[i][0]*(1-w)+outline[(i+1)%len(outline)][0]*w
            y=outline[i][1]*(1-w)+outline[(i+1)%len(outline)][1]*w
            return x,y

anchors=[]
for i in range(400):
    x,y=perimeter_at(i/400)
    anchors.append({'a':(x*.987,y,-.025),'b':(x*.987,y,.025),'owner':'front','phase':i*.11,'bow':.055+.045*math.sin(i*.037),'kind':'edge'})
fiber_bundle('Outer shell continuity / 400 filaments',anchors,.0014,fiber_mat)

anchors=[]
for i in range(150):
    a=i/150*TAU
    x=.198*math.cos(a);y=1.47+.198*math.sin(a)
    anchors.append({'a':(x,y,-.024),'b':(x,y,.026),'owner':'front','phase':a*3,'bow':.018,'kind':'hole'})
fiber_bundle('Keyring aperture inner continuity',anchors,.00135,fine_mat)

anchors=[]
for i in range(180):
    a=i/180*TAU
    x=.422*math.cos(a);y=.025+.422*math.sin(a)
    anchors.append({'a':(x,y,.196),'b':(x,y,.205),'owner':'contact','phase':a*2,'bow':.027,'kind':'contact'})
fiber_bundle('Touch surface continuity',anchors,.00135,gold)

# A second sparse veil traverses the open volume; ordered folds, no random hair.
anchors=[]
for row in range(3):
    for i in range(65):
        y=-1.28+i/64*3.15
        x=(-.71+row*.71)
        if x*x+(y-1.47)**2 < .25**2: continue
        anchors.append({'a':(x,y,-.027),'b':(x,y,.028),'owner':'front','phase':i*.036+row,'bow':.035,'kind':'inner'})
fiber_bundle('Interior abstract material veil',anchors,.0010,fine_mat)

# Across the two authored separation cuts, connect unlike solid regions.
# The open gaps expose the pale environment through a spatial strand veil.
anchors=[]
for cut_y,part_a,part_b in ((.78,'middle','upper'),(-.64,'lower','middle')):
    for row in range(4):
        for i in range(82):
            q=i/81
            x=-.86+1.72*q+.003*math.sin(i*2.1)
            z=-.16+row*.105
            anchors.append({'a':(x,cut_y-.008,z),'b':(x+.014*math.sin(i*.24),cut_y+.008,z),
                            'owner':'seam','part_a':part_a,'part_b':part_b,'is_front':row>1,
                            'phase':i*.087+row*.4,'bow':.035+.018*math.sin(q*5),'kind':'seam'})
fiber_bundle('Cross seam material ligaments',anchors,.00135,fiber_mat)

def point_at(o, p, track='-Z', up='Y'):
    o.rotation_euler=(Vector(p)-o.location).to_track_quat(track,up).to_euler()

def area(name,loc,power,size,color=(1,1,1),shape='DISK',size_y=None):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape=shape;data.size=size;data.color=color
    if shape=='RECTANGLE':data.size_y=size_y or size
    o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=loc;point_at(o,(0,0,0))
    return o

area('Large white softbox',(-4,3,7),800,5,(.96,.98,1),'RECTANGLE',7)
area('Narrow sculpting strip',(4,-1,4),520,1.3,(1,.96,.90),'RECTANGLE',6)
area('Rear grazing strip',(-1,3,-4),650,4,(.90,.94,1),'RECTANGLE',5)
area('Upper card',(0,7,3),420,3,(1,1,1),'RECTANGLE',4)

cam_data=bpy.data.cameras.new('Macro lens')
cam=bpy.data.objects.new('Macro lens',cam_data);scene.collection.objects.link(cam)
scene.camera=cam
cam_data.lens=95
cam_data.sensor_width=36
cam_data.sensor_fit='HORIZONTAL'
cam_data.clip_start=.01;cam_data.clip_end=200
cam_data.dof.use_dof=True
cam_data.dof.aperture_blades=8

def smooth(x):
    x=max(0,min(1,x));return x*x*(3-2*x)
def lerp(a,b,t):return a+(b-a)*t
def vlerp(a,b,t):return Vector(a).lerp(Vector(b),t)

SHOTS=PLAN['shots']

def state(t):
    sh=next((s for s in SHOTS if s['start']<=t<s['end']),SHOTS[-1])
    u=(t-sh['start'])/(sh['end']-sh['start'])
    if t<SHOTS[0]['end']: spread=lerp(.52,.82,smooth(t/SHOTS[0]['end']))
    elif t<SHOTS[4]['start']: spread=.82+.035*math.sin(t*1.1)
    elif t<SHOTS[5]['start']: spread=lerp(.82,0,smooth((t-SHOTS[4]['start'])/PLAN['motion']['closure_duration']))
    else: spread=0
    assembled=spread<=1e-7
    for ob in intact_shells:ob.hide_render=not assembled
    for ob in partitioned_shells+fiber_objects:ob.hide_render=assembled
    root.rotation_euler=(math.radians(8+2*math.sin(t*.65)),math.radians(-9+3*math.sin(t*.45)),math.radians(-24+3*math.sin(t*.42)))
    root.location=(0,0,.03*math.sin(t*.8))
    front.location=(.23*spread,.015*spread,spread*.95)
    front.rotation_euler=(math.radians(3*spread),math.radians(-8*spread),math.radians(2*spread))
    contact.location=(.015*spread,.005*spread,.18*spread)
    for part,dy,dx,angle in [('upper',.38,.025,-5),('middle',0,0,0),('lower',-.28,-.02,4)]:
        for table in (front_parts,back_parts):
            ob=table[part]
            ob.location=(dx*spread,dy*spread,0)
            ob.rotation_euler=(math.radians(angle*spread),0,math.radians(angle*.3*spread))
    connector.location=(-.02*spread,-.35*spread,0)
    bpy.context.view_layer.update()
    fm=front.matrix_local.copy()
    cm=fm@contact.matrix_local
    for sp,a in fibers:
        pa=Vector(a['a']);pb=Vector(a['b'])
        if a['owner']=='front':
            part=part_for(pb.y)
            pa=back_parts[part].matrix_local@pa
            pb=fm@front_parts[part].matrix_local@pb
        elif a['owner']=='contact':pa=fm@pa;pb=cm@pb
        else:
            table=front_parts if a['is_front'] else back_parts
            pa=table[a['part_a']].matrix_local@pa
            pb=table[a['part_b']].matrix_local@pb
            if a['is_front']:pa=fm@pa;pb=fm@pb
        sway=a['bow']*spread
        points=tether_points(pa,pb,
            bow=(sway*math.sin(a['phase']+.8),sway*math.cos(a['phase']*.8),.012*spread),
            ripple=(sway*.32,sway*.22,.008*spread),
            phase=a['phase'],seconds=t,frequency_hz=.047,segments=20)
        for p,pos in zip(sp.points,points):p.co=(*pos,1)
    target=Vector(sh['target'])
    if sh['id']=='touch':target=fm@Vector((.08+u*.06,-.12,.24))
    elif sh['id']=='aperture':target=Vector((.03,.89+spread*.1,.12+spread*.52))
    elif sh['id']=='tension':target=Vector((.54,lerp(-.51,-.30,u),.16+spread*.54))
    elif sh['id']=='connector':target+=connector.location
    direction=Vector(sh['direction'])
    direction.x+=.045*(u-.5)
    direction.y+=.035*(u-.5)
    direction.normalize()
    target_world=root.matrix_world@target
    direction_world=root.matrix_world.to_3x3()@direction
    distance=sh['distance']*(1-.025*(u-.5))
    cam.location=target_world+direction_world*distance
    point_at(cam,target_world)
    cam.rotation_euler.rotate_axis('Z',math.radians(4 if sh['id'] in ('touch','tension') else 0))
    cam_data.lens=sh['lens']
    cam_data.dof.focus_distance=distance
    cam_data.dof.aperture_fstop=sh['fstop']
    scene.frame_set(round(t*FPS)+1)
    return sh['id']

def frames(s):
    if ':' in s:
        a,b=s.split(':');return list(range(int(a),int(b)+1))
    return [int(f) for f in s.split(',')]

for f in frames(ARGS.frames):
    started=time.time();shot=state((f-1)/FPS)
    scene.render.filepath=str(OUT/f'{f:04d}.png')
    if ARGS.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=ARGS.save_blend)
    bpy.ops.render.render(write_still=True)
    print(json.dumps({'frame':f,'shot':shot,'seconds':round(time.time()-started,3)}),flush=True)
