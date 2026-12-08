"""Coiled Light: an authored macro sculpture rendered with Blender Cycles.

The mesh and attached crystal anchors share material coordinates. Geometry
Nodes instances faceted crystals; Cycles resolves lighting, occlusion and DOF.
Run with Blender 4.3+ or 5.x. Generated media and .blend files stay outside Git.
"""
import argparse
import json
import math
import os
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector, Matrix

P = argparse.ArgumentParser()
P.add_argument('--output', required=True)
P.add_argument('--frames', default='1:864')
P.add_argument('--width', type=int, default=1920)
P.add_argument('--samples', type=int, default=64)
P.add_argument('--device', choices=['CPU', 'CUDA', 'OPTIX'], default='OPTIX')
P.add_argument('--save-blend', default='')
P.add_argument('--format', choices=['PNG', 'JPEG'], default='PNG')
P.add_argument('--plan', default=str(Path(__file__).with_name('plan.json')))
ARGS = P.parse_args(sys.argv[sys.argv.index('--') + 1:])
OUT = Path(ARGS.output)
OUT.mkdir(parents=True, exist_ok=True)
PLAN=json.loads(Path(ARGS.plan).read_text())
FPS = PLAN['video']['fps']
TAU = math.tau
STAGE_SCALE = .12
RNG = np.random.default_rng(120912)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.resolution_x = ARGS.width
scene.render.resolution_y = round(ARGS.width * 9 / 16)
scene.render.resolution_percentage = 100
scene.render.fps = FPS
scene.render.image_settings.file_format = ARGS.format
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '8'
scene.render.image_settings.quality = 97
scene.render.threads_mode = 'FIXED'
scene.render.threads = 8
scene.render.use_persistent_data = True
scene.render.film_transparent = False
scene.cycles.samples = ARGS.samples
scene.cycles.use_denoising = True
scene.cycles.adaptive_threshold = .025
scene.cycles.adaptive_min_samples = min(16, ARGS.samples)
scene.cycles.max_bounces = 7
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 4
scene.cycles.transmission_bounces = 5
scene.cycles.use_light_tree = True
scene.cycles.seed = 810
scene.cycles.use_animated_seed = False
scene.cycles.device = 'CPU' if ARGS.device == 'CPU' else 'GPU'
if ARGS.device != 'CPU':
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = ARGS.device
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type == ARGS.device
    if not any(d.use for d in prefs.devices):
        raise RuntimeError('Requested Cycles device was not found')
scene.cycles.denoiser = 'OPTIX' if ARGS.device == 'OPTIX' else 'OPENIMAGEDENOISE'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -.55

world = bpy.data.worlds.new('Quiet photographic environment')
world.use_nodes = True
world.node_tree.nodes.get('Background').inputs['Color'].default_value = (.13, .15, .22, 1)
world.node_tree.nodes.get('Background').inputs['Strength'].default_value = .12
scene.world = world

root = bpy.data.objects.new('One continuously authored surface', None)
scene.collection.objects.link(root)
root.scale=(STAGE_SCALE,)*3

def point_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()

def area(name, loc, energy, color, size, target=(0,0,0), ratio=1):
    d = bpy.data.lights.new(name, 'AREA')
    d.energy = energy*STAGE_SCALE**2
    d.color = color
    d.shape = 'RECTANGLE'
    d.size = size*STAGE_SCALE
    d.size_y = size * ratio*STAGE_SCALE
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    o.location = Vector(loc)*STAGE_SCALE
    point_at(o, Vector(target)*STAGE_SCALE)
    return o

key = area('Large grazing softbox', (-3.5, 2.5, 4.8), 430, (.78,.83,1), 4.2, ratio=.8)
rim = area('Ribbon edge light', (2.8, -.5, 1.4), 480, (.72,.57,1), 3.6, ratio=.16)
fill = area('Soft frontal reflection', (1.2, 3.5, 5), 75, (1,.88,.75), 5)
back = area('Silver back rim', (-.8, -2.5, -1), 510, (.75,.85,1), 3, ratio=.4)

def material(name, color, metallic, roughness, micro=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    l = m.node_tree.links
    bs = n.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*color,1)
    bs.inputs['Metallic'].default_value = metallic
    bs.inputs['Roughness'].default_value = roughness
    bs.inputs['Coat Weight'].default_value = .25
    bs.inputs['Coat Roughness'].default_value = .22
    if micro:
        tex = n.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = 165
        tex.inputs['Detail'].default_value = 3.5
        tex.inputs['Roughness'].default_value = .76
        bump = n.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .27
        bump.inputs['Distance'].default_value = .009
        l.new(tex.outputs['Fac'], bump.inputs['Height'])
        l.new(bump.outputs['Normal'], bs.inputs['Normal'])
        coarse = n.new('ShaderNodeTexNoise')
        coarse.inputs['Scale'].default_value = 9
        coarse.inputs['Detail'].default_value = 3
        mix = n.new('ShaderNodeMapRange')
        mix.inputs['From Min'].default_value = 0
        mix.inputs['From Max'].default_value = 1
        mix.inputs['To Min'].default_value = .19
        mix.inputs['To Max'].default_value = .39
        l.new(coarse.outputs['Fac'], mix.inputs['Value'])
        l.new(mix.outputs['Result'], bs.inputs['Roughness'])
    return m

skin = material('Iridescent satin membrane', (.24,.018,.54), .16, .48, True)
skin.node_tree.nodes.get('Principled BSDF').inputs['Coat Weight'].default_value=.07
skin.node_tree.nodes.get('Map Range').inputs['To Min'].default_value=.38
skin.node_tree.nodes.get('Map Range').inputs['To Max'].default_value=.60
crystal = material('Frosted mineral facets', (.29,.18,.61), .15, .62)
crystal.node_tree.nodes.get('Principled BSDF').inputs['Coat Weight'].default_value=.04
pearl = material('Larger silver mineral grains', (.62,.63,.70), .55, .39)
filament = material('Light inside the fold', (.38,.06,.7), .4, .2)
filament_bs = filament.node_tree.nodes.get('Principled BSDF')
filament_bs.inputs['Emission Color'].default_value = (.48,.08,1,1)
filament_bs.inputs['Emission Strength'].default_value = 4

# The broad shape is a growing logarithmic scroll with asymmetric edge curls.
# The two surface coordinates are persistent IDs, not regenerated per frame.
def surface(u, v, opening, curl, phase):
    a = -.9 + TAU * (2.28 - .09*opening) * u
    r = .26 + 1.26 * u**1.06
    lobes = np.sin(3*a + .7)
    r *= 1 + .07*u**2*lobes
    r += .07 * opening * u**2 * (1 + .65*np.cos(3*a))
    # A rounded folded cross-section makes an occluded cavity rather than a
    # flat decorative ribbon. Its free outer margin unfolds into a membrane.
    cross = np.pi*v*.96
    minor = .10 + .16*u**1.08
    flare = np.clip((u-.75)/.25,0,1)**2
    minor *= 1 + flare*(.6+.9*opening)
    minor *= 1-.985*np.clip((u-.925)/.075,0,1)**2
    tip=np.clip(u/.035,0,1)
    minor *= .025+.975*tip*tip*(3-2*tip)
    r += minor*np.cos(cross)
    z = minor*np.sin(cross)*(.86+.22*u)
    z += .24*u + (.10+.18*opening)*u**2*np.sin(3*a+.8)
    z += .08*flare*np.sin(5*cross+2*a+phase)
    r += .065*flare*np.sin(4*cross+2*a+phase)
    z += .08*curl*u**3*np.sin(7*a+cross)
    return np.column_stack((r*np.cos(a), r*np.sin(a), z)).astype(np.float32)

NU, NV = 420, 112
U, V = np.meshgrid(np.linspace(0,1,NU), np.linspace(-1,1,NV), indexing='ij')
uv_u, uv_v = U.ravel(), V.ravel()
faces = [(i*NV+j, (i+1)*NV+j, (i+1)*NV+j+1, i*NV+j+1)
         for i in range(NU-1) for j in range(NV-1)]
mesh = bpy.data.meshes.new('Continuous coiled membrane grid')
mesh.from_pydata(surface(uv_u,uv_v,.3,.4,0).tolist(), [], faces)
mesh.update()
obj = bpy.data.objects.new('Coiled membrane', mesh)
scene.collection.objects.link(obj)
obj.parent = root
obj.data.materials.append(skin)
for f in obj.data.polygons:
    f.use_smooth = True
sol = obj.modifiers.new('A thin physical edge', 'SOLIDIFY')
sol.thickness = .012
sol.offset = -1

def make_crystal_layer(name, count, material, large=False):
    u = RNG.random(count)**.7
    v = RNG.uniform(-1,1,count)
    density = (.06+.94*np.maximum(0,np.sin(15*u+7*v))**4)*(.25+.75*u) if large else np.ones(count)
    cluster = .55+.45*np.sin(17*u+8*v)*np.sin(8*u-11*v)
    keep = RNG.random(count) < density*cluster
    u, v = u[keep], v[keep]
    radii = RNG.uniform(.006,.016,len(u)) if large else RNG.uniform(.0015,.0045,len(u))
    radii *= .7+.6*u
    anchors = bpy.data.meshes.new(name+' anchors')
    anchors.from_pydata(surface(u,v,.3,.4,0).tolist(),[],[])
    ob = bpy.data.objects.new(name, anchors)
    scene.collection.objects.link(ob)
    ob.parent = root
    attr = anchors.attributes.new('mineral_radius','FLOAT','POINT')
    attr.data.foreach_set('value', radii.astype(np.float32))
    rot = anchors.attributes.new('mineral_rotation','FLOAT_VECTOR','POINT')
    rot.data.foreach_set('vector', RNG.uniform(0,TAU,(len(u),3)).astype(np.float32).ravel())
    ids = anchors.attributes.new('id','INT','POINT')
    ids.data.foreach_set('value',np.arange(len(u),dtype=np.int32))
    group = bpy.data.node_groups.new(name+' · attached Geometry Nodes', 'GeometryNodeTree')
    group.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    group.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    n, l = group.nodes, group.links
    gi, go = n.new('NodeGroupInput'), n.new('NodeGroupOutput')
    ico = n.new('GeometryNodeMeshIcoSphere')
    ico.inputs['Radius'].default_value = 1
    ico.inputs['Subdivisions'].default_value = 1 if large else 1
    setmat = n.new('GeometryNodeSetMaterial')
    setmat.inputs['Material'].default_value = material
    scale = n.new('GeometryNodeInputNamedAttribute')
    scale.data_type = 'FLOAT'
    scale.inputs['Name'].default_value = 'mineral_radius'
    rotation = n.new('GeometryNodeInputNamedAttribute')
    rotation.data_type = 'FLOAT_VECTOR'
    rotation.inputs['Name'].default_value = 'mineral_rotation'
    inst = n.new('GeometryNodeInstanceOnPoints')
    l.new(gi.outputs['Geometry'],inst.inputs['Points'])
    l.new(ico.outputs['Mesh'],setmat.inputs['Geometry'])
    l.new(setmat.outputs['Geometry'],inst.inputs['Instance'])
    l.new(scale.outputs['Attribute'],inst.inputs['Scale'])
    l.new(rotation.outputs['Attribute'],inst.inputs['Rotation'])
    l.new(inst.outputs['Instances'],go.inputs['Geometry'])
    gi.location=(-500,120); ico.location=(-500,-100); setmat.location=(-280,-100)
    scale.location=(-280,-310);rotation.location=(-280,-490)
    inst.location=(0,120);go.location=(240,120)
    mod = ob.modifiers.new('Stable mineral instances','NODES')
    mod.node_group = group
    return ob, u, v, radii

layers = [make_crystal_layer('Fine mineral layer', 100000, crystal),
          make_crystal_layer('Edge crystal clusters', 30000, pearl, True)]

def curve_object(name, coords, bevel, mat):
    d = bpy.data.curves.new(name,'CURVE')
    d.dimensions = '3D'
    d.resolution_u = 12
    d.bevel_depth = bevel
    d.bevel_resolution = 3
    s = d.splines.new('POLY')
    s.points.add(len(coords)-1)
    s.points.foreach_set('co', np.column_stack((coords,np.ones(len(coords)))).astype(np.float32).ravel())
    ob = bpy.data.objects.new(name,d)
    scene.collection.objects.link(ob)
    ob.parent = root
    ob.data.materials.append(mat)
    return ob

line_u = np.linspace(.002,.96,1300)
light_line = curve_object('A filament follows the inner fold', surface(line_u,np.full(len(line_u),-.82),.3,.4,0), .004, filament)

# Real luminous geometry inside the cavity; the outer skin remains reflective.
ring_a = np.linspace(0,TAU,220)
core_u=np.linspace(.001,.17,420)
core_ring = curve_object('Recessed cavity light', surface(core_u,np.full(len(core_u),-.70),.3,.4,0), .014,filament)
core_ring.hide_render=True

# A lit throat is a real occluded cavity, not an independent graphic circle.
throat_v,throat_a=np.meshgrid(np.linspace(0,1,52),np.linspace(0,TAU,220),indexing='ij')
throat_radius=.10+.14*throat_v+.022*np.sin(throat_v*np.pi)
throat_z=-.22+.27*throat_v
throat_xyz=np.column_stack((throat_radius.ravel()*np.cos(throat_a.ravel()),throat_radius.ravel()*np.sin(throat_a.ravel()),throat_z.ravel()))
throat_faces=[(i*220+j,(i+1)*220+j,(i+1)*220+j+1,i*220+j+1) for i in range(51) for j in range(219)]
throat_mesh=bpy.data.meshes.new('Deep rolled throat')
throat_mesh.from_pydata(throat_xyz.tolist(),[],throat_faces)
throat=bpy.data.objects.new('Continuous dark inner wall',throat_mesh)
scene.collection.objects.link(throat)
throat.parent=root
throat.data.materials.append(skin)
for poly in throat.data.polygons:poly.use_smooth=True
arc_a=np.linspace(-.4,3.85,180)
throat_light=curve_object('Light behind the rolled throat',np.column_stack((.105*np.cos(arc_a),.105*np.sin(arc_a),np.full(len(arc_a),-.20))),.012,filament)

# Interleaved folded leaves share a construction law and acquire different
# scale, depth and orientation. Their offsets expose a three-lobed silhouette.
leaves=[]
for i,(angle,scale,depth) in enumerate(((2.03,.94,-.15),(4.24,1.02,.13))):
    leaf=bpy.data.objects.new('Interleaved material leaf '+str(i+2),None)
    scene.collection.objects.link(leaf)
    leaf.parent=root
    leaf.rotation_euler=(.05*(-1 if i else 1),.07,angle)
    leaf.scale=(scale,scale,.82)
    leaf.location.z=depth
    for source in [obj,*[item[0] for item in layers],light_line]:
        duplicate=source.copy()
        scene.collection.objects.link(duplicate)
        duplicate.parent=leaf
    leaves.append((leaf,angle,scale,depth))

# A physical studio background, softly lit by a broad pool, creates depth.
bgmat = bpy.data.materials.new('Ink backdrop')
bgmat.use_nodes=True
bgn=bgmat.node_tree.nodes
bgn.clear()
bge=bgn.new('ShaderNodeEmission')
bge.inputs['Color'].default_value=(.002,.0005,.006,1)
bge.inputs['Strength'].default_value=1
bgo=bgn.new('ShaderNodeOutputMaterial')
bgmat.node_tree.links.new(bge.outputs[0],bgo.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=200*STAGE_SCALE,location=(0,0,-3.5*STAGE_SCALE))
bg=bpy.context.object
bg.name='Seamless background'
bg.data.materials.append(bgmat)
pool = area('Background pool',(0,0,-1.8),65,(.35,.07,.8),6,target=(0,0,-3.5))

camera_data=bpy.data.cameras.new('Macro cinema camera')
camera=bpy.data.objects.new('Macro cinema camera',camera_data)
scene.collection.objects.link(camera)
scene.camera=camera
camera_data.lens=66
camera_data.sensor_width=36
camera_data.clip_start=.001
camera_data.clip_end=250
camera_data.dof.use_dof=True
camera_data.dof.aperture_fstop=3.1
camera_data.dof.aperture_blades=9
focus=bpy.data.objects.new('Tracked material focus',None)
scene.collection.objects.link(focus)
camera_data.dof.focus_object=focus

def smooth(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)

def mix(a,b,t):
    return np.asarray(a)*(1-t)+np.asarray(b)*t

# Camera coordinates are authored for each distinct morphological phase.
PHASES = [
    # start, end, opening0, opening1, camera0, camera1, target0, target1, tint, rotation
    (0,5,.05,.30,(.12,-.22,2.55),(.10,-.16,3.1),(.025,.03,.02),(.03,.04,.04),(.23,.012,.56),-.28),
    (5,10,.30,.95,(.85,-1.1,10.6),(1.2,-.9,12.8),(0,0,.0),(0,0,0),(.26,.018,.57),.04),
    (10,16,.95,.55,(-3.3,-2.2,4.4),(-3.7,-1.9,5.9),(-.20,.08,.10),(-.12,.03,.10),(.58,.27,.035),.24),
    (16,22,.55,1.35,(3.5,1.8,6.4),(.65,.35,11.6),(.05,.10,.08),(0,0,0),(.015,.16,.66),-.16),
    (22,27,1.35,1.9,(-1.2,.8,12.2),(-.6,.55,13.8),(0,0,0),(0,0,0),(.13,.35,.012),.18),
    (27,31,1.9,.38,(.5,-1.0,12.4),(.8,-.6,10.9),(0,0,0),(0,0,0),(.26,.025,.60),-.08),
    (31,36,.38,.43,(.8,-.6,13.8),(.8,-.6,14.2),(-1.55,0,0),(-1.55,0,0),(.30,.035,.61),.05),
]
if len(PHASES)!=len(PLAN['shots']):
    raise ValueError('The shot plan does not match the authored scene phases')
PHASES=[(shot['start'],shot['end'],*phase[2:]) for shot,phase in zip(PLAN['shots'],PHASES)]
EVENTS={event['id']:event['at'] for event in PLAN['events']}

def update(t):
    row=next((p for p in PHASES if p[0]<=t<p[1]),PHASES[-1])
    a,b,o0,o1,c0,c1,f0,f1,tint,rot=row
    q=(t-a)/(b-a)
    e=smooth(q)
    opening=o0+(o1-o0)*e
    curl=.3+.65*smooth((t-3)/22)
    phase=.12*t
    xyz=surface(uv_u,uv_v,opening,curl,phase)
    mesh.vertices.foreach_set('co',xyz.ravel())
    mesh.update()
    for li,(ob,u,v,radii) in enumerate(layers):
        pos=surface(u,v,opening,curl,phase)
        growth=.22+.78*np.clip((t-EVENTS['first-unfold']-2*u)/1.5,0,1) if li else np.ones(len(u))
        # Offset along the actual surface normal. Anchors retain the same u/v.
        du=surface(u+.0002,v,opening,curl,phase)-pos
        dv=surface(u,v+.0002,opening,curl,phase)-pos
        normal=np.cross(du,dv)
        normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-10)
        pos+=normal*(radii*growth)[:,None]*.42
        ob.data.vertices.foreach_set('co',pos.ravel())
        rotations=np.column_stack((np.zeros(len(u)),np.arccos(np.clip(normal[:,2],-1,1)),np.arctan2(normal[:,1],normal[:,0]))).astype(np.float32)
        ob.data.attributes['mineral_rotation'].data.foreach_set('vector',rotations.ravel())
        ob.data.attributes['mineral_radius'].data.foreach_set('value',(radii*growth).astype(np.float32))
        ob.data.update()
    coords=surface(line_u,np.full(len(line_u),-.82),opening,curl,phase)
    light_line.data.splines[0].points.foreach_set('co',np.column_stack((coords,np.ones(len(coords)))).astype(np.float32).ravel())
    core_coords=surface(core_u,np.full(len(core_u),-.70),opening,curl,phase)
    core_ring.data.splines[0].points.foreach_set('co',np.column_stack((core_coords,np.ones(len(core_coords)))).astype(np.float32).ravel())
    root.rotation_euler=(.10*math.sin(t*.12),.12*math.cos(t*.11),rot+.16*e)
    for i,(leaf,angle,scale,depth) in enumerate(leaves):
        assembly=math.sin(math.pi*smooth((t-EVENTS['assembly-accelerates'])/(EVENTS['hero-resolves']-EVENTS['assembly-accelerates']))) if EVENTS['assembly-accelerates']<=t<EVENTS['hero-resolves'] else 0
        leaf.rotation_euler.z=angle+(.09*opening+.56*assembly)*(-1 if i else 1)
        spread=1+.045*opening
        leaf.scale=(scale*spread,scale*spread,.82)
        leaf.location.z=depth+(.04*opening+.32*assembly)*(-1 if i else 1)
    root.location=(0,0,0)
    camera.location=tuple(mix(c0,c1,e)*STAGE_SCALE)
    target=mix(f0,f1,e)*STAGE_SCALE
    point_at(camera,target)
    if t>=EVENTS['hero-resolves']:
        forward=(Vector(target)-camera.location).normalized()
        right=forward.cross(Vector((0,1,0))).normalized()
        up=right.cross(forward)
        camera.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()
    bpy.context.view_layer.update()
    focal_local=surface(np.array([.105 if t<5 else .46]),np.array([.45]),opening,curl,phase)[0]
    focus.location=root.matrix_world@Vector(focal_local)
    camera_data.dof.aperture_fstop=3.0 if t<5 else (3.4 if t<10 else 2.8 if t<16 else 3.6)
    skin.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*tint,1)
    skin.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.82 if EVENTS['crystal-arrival']<=t<EVENTS['cool-layers'] else .24
    skin.node_tree.nodes.get('Map Range').inputs['To Min'].default_value=.24 if EVENTS['crystal-arrival']<=t<EVENTS['cool-layers'] else .38
    skin.node_tree.nodes.get('Map Range').inputs['To Max'].default_value=.40 if EVENTS['crystal-arrival']<=t<EVENTS['cool-layers'] else .60
    crystal.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*mix(tint,(.56,.58,.68),.22),1)
    rim.data.color=tuple(mix(tint,(1,1,1),.52))
    pool.data.color=tuple(mix(tint,(.25,.25,.25),.12))
    filament_bs.inputs['Emission Color'].default_value=(*mix(tint,(.7,.8,1),.32),1)
    filament_bs.inputs['Emission Strength'].default_value=2.5+3*smooth((t-EVENTS['cool-layers'])/5)
    light_line.data.bevel_depth=.0015+.0045*smooth((t-EVENTS['cool-layers'])/6)
    scene.frame_set(round(t*FPS)+1)

def frame_list(spec):
    if ':' in spec:
        p=[int(x) for x in spec.split(':')]
        return range(p[0],p[1]+1,p[2] if len(p)>2 else 1)
    return [int(x) for x in spec.split(',')]

receipt={'renderer':bpy.app.version_string,'engine':'Cycles','device':ARGS.device,
         'samples':ARGS.samples,'resolution':[scene.render.resolution_x,scene.render.resolution_y],
         'fps':FPS,'surface_vertices':len(mesh.vertices),
         'crystal_instances':3*sum(len(x[1]) for x in layers),'frames':[]}
requested=list(frame_list(ARGS.frames))
critical={1,round(PLAN['video']['duration']*FPS)}
for shot in PLAN['shots']:
    critical.update((round(shot['start']*FPS)+1,round((shot['start']+shot['end'])*.5*FPS)+1))
for caption in PLAN['text']:
    critical.add(round(caption['readable_from']*FPS)+1)
requested.sort(key=lambda f:(f not in critical,f))
for f in requested:
    ext='png' if ARGS.format=='PNG' else 'jpg'
    filename=OUT/f'{f:05d}.{ext}'
    if filename.exists():
        continue
    started=time.time()
    update((f-1)/FPS)
    if ARGS.save_blend and not Path(ARGS.save_blend).exists():
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(ARGS.save_blend).resolve()))
    scene.render.filepath=str(filename)
    bpy.ops.render.render(write_still=True)
    receipt['frames'].append({'frame':f,'seconds':round(time.time()-started,3)})
    (OUT/'render-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
    print('COILED_LIGHT_FRAME',f,round(time.time()-started,3),flush=True)
