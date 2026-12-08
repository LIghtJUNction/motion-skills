#!/usr/bin/env python3
"""Specular Relay: an authored 30-second native optical sculpture film.

Run with Blender. A shared absolute clock drives geometry, camera and lights.
The production runner owns resume validation; --skip-existing is opt-in.
"""
import argparse
import json
import math
from pathlib import Path
import random
import sys

import bpy
import bmesh
from mathutils import Vector

FPS = 30
DURATION = 30
TAU = math.tau


def arguments():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output', type=Path, required=True)
    p.add_argument('--frames', default='1:900')
    p.add_argument('--width', type=int, default=1920)
    p.add_argument('--samples', type=int, default=64)
    p.add_argument('--plan', type=Path, default=Path(__file__).with_name('plan.json'))
    p.add_argument('--device', choices=['OPTIX', 'CUDA', 'CPU'], default='OPTIX')
    p.add_argument('--skip-existing', action='store_true')
    p.add_argument('--save-blend', action='store_true')
    args = p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    if args.width < 16 or args.samples < 1:
        p.error('width must be at least 16 and samples must be positive')
    numbers = []
    for item in args.frames.split(','):
        if ':' in item:
            a, b = map(int, item.split(':'))
            numbers.extend(range(a, b + 1))
        else:
            numbers.append(int(item))
    args.frame_numbers = sorted(set(numbers))
    if not args.frame_numbers or min(args.frame_numbers) < 1 or max(args.frame_numbers) > 900:
        p.error('frames must be selected from 1..900')
    return args


def clamp(x, low=0., high=1.):
    return max(low, min(high, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def mix(a, b, x):
    return a + (b - a) * x


def vblend(a, b, x):
    return Vector(a).lerp(Vector(b), x)


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def empty(name):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    return obj


def surface(name, color, metallic=0, roughness=.12, transmission=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Roughness'].default_value = roughness
    p.inputs['Transmission Weight'].default_value = transmission
    p.inputs['IOR'].default_value = 1.46
    return m


def mesh(name, vertices, faces, material, smooth_faces=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(material)
    for polygon in data.polygons:
        polygon.use_smooth = smooth_faces
    return obj


def path_point(a):
    return Vector((1.42 * math.cos(a) + .14 * math.cos(2 * a),
                   .27 * math.sin(2 * a) + .08 * math.cos(3 * a),
                   1.32 * math.sin(a)))


def ribbon(name, start, end, material, root=None, center=None, closed=False):
    steps = max(18, round((end - start) / TAU * 192))
    sides = 16
    count = steps if closed else steps + 1
    center = Vector((0, 0, 0)) if center is None else Vector(center)
    vertices, faces = [], []
    for i in range(count):
        a = start + (end - start) * i / steps
        tangent = (path_point(a + .0001) - path_point(a - .0001)).normalized()
        radial = Vector((math.cos(a), 0, math.sin(a)))
        radial = (radial - tangent * tangent.dot(radial)).normalized()
        binormal = tangent.cross(radial).normalized()
        twist = .48 * math.sin(2 * a) + .16 * math.cos(3 * a)
        n = radial * math.cos(twist) + binormal * math.sin(twist)
        b = tangent.cross(n).normalized()
        width = .225 + .045 * math.sin(3 * a + .5)
        for j in range(sides):
            angle = j * TAU / sides
            # Rounded rectangular section preserves a broad face and a bevel.
            c, s = math.cos(angle), math.sin(angle)
            x = math.copysign(abs(c) ** .55, c)
            y = math.copysign(abs(s) ** .55, s)
            vertices.append(tuple(path_point(a) + n * (width * x) + b * (.125 * y) - center))
    for i in range(steps):
        ni = (i + 1) % count
        for j in range(sides):
            nj = (j + 1) % sides
            faces.append((i * sides + j, ni * sides + j, ni * sides + nj, i * sides + nj))
    if not closed:
        faces.append(tuple(range(sides - 1, -1, -1)))
        faces.append(tuple((count - 1) * sides + j for j in range(sides)))
    obj = mesh(name, vertices, faces, material, True)
    if not closed:
        obj.data.polygons[-1].use_smooth = False
        obj.data.polygons[-2].use_smooth = False
    obj.location = center
    obj.parent = root
    return obj


def crystal(name, material, scale=1):
    # A closed cut crystal with separate crown, girdle and pavilion.
    vertices, faces = [], []
    sides = 8
    for z, radius, offset in [(-.65, .08, .0), (-.16, .61, .0), (.18, .60, .0), (.55, .31, .0)]:
        for j in range(sides):
            a = TAU * j / sides + offset
            vertices.append((radius * math.cos(a), radius * math.sin(a), z))
    faces.append(tuple(range(sides - 1, -1, -1)))
    for ring in range(3):
        for j in range(sides):
            n = (j + 1) % sides
            faces.extend([(ring * sides + j, ring * sides + n, (ring + 1) * sides + n),
                          (ring * sides + j, (ring + 1) * sides + n, (ring + 1) * sides + j)])
    faces.append(tuple(3 * sides + j for j in range(sides)))
    obj = mesh(name, vertices, faces, material)
    bevel = obj.modifiers.new('polished_edge', 'BEVEL')
    bevel.width = .006
    bevel.segments = 2
    obj.modifiers.new('corner_normals', 'WEIGHTED_NORMAL')
    obj.scale = (scale,) * 3
    return obj


def light(name, location, target, power, size, color, height=None):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy = power
    data.shape = 'RECTANGLE'
    data.size = size
    data.size_y = size if height is None else height
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    aim(obj, target)
    return obj


def point_light(name, position, power, color):
    data = bpy.data.lights.new(name, 'POINT')
    data.energy = power
    data.shadow_soft_size = .025
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    return obj


def compositor(scene):
    modern = hasattr(scene, 'compositor_effects')
    if modern:
        tree = bpy.data.node_groups.new('specular_finish', 'CompositorNodeTree')
        tree.interface.new_socket(name='Image', in_out='INPUT', socket_type='NodeSocketColor')
        tree.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        effect = scene.compositor_effects.new(name='Optical finish')
        effect.node_group = tree
        effect.enable_for_render = True
    else:
        scene.use_nodes = True
        tree = scene.node_tree
    tree.nodes.clear()
    rendered = tree.nodes.new('NodeGroupInput' if modern else 'CompositorNodeRLayers')
    streaks = tree.nodes.new('CompositorNodeGlare')
    if hasattr(streaks, 'glare_type'):
        streaks.glare_type = 'STREAKS'
        streaks.quality = 'HIGH'
        streaks.threshold = 2.6
        streaks.streaks = 6
        streaks.angle_offset = .27
        streaks.fade = .84
        streaks.mix = -.70
        method = 'properties'
    else:
        controls = {'Type': 'Streaks', 'Quality': 'High', 'Threshold': 2.6,
                    'Strength': .30, 'Streaks': 6, 'Streaks Angle': .27,
                    'Iterations': 3, 'Fade': .84, 'Color Modulation': .12}
        for name, value in controls.items():
            socket = streaks.inputs.get(name)
            if socket is None:
                raise RuntimeError('Missing required Glare socket: ' + name)
            socket.default_value = value
        method = 'sockets'
    output = tree.nodes.new('NodeGroupOutput' if modern else 'CompositorNodeComposite')
    tree.links.new(rendered.outputs['Image'], streaks.inputs['Image'])
    tree.links.new(streaks.outputs['Image'], output.inputs['Image'])
    return method


def setup(args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    plan = json.loads(args.plan.read_text())
    if plan['video']['fps'] != FPS or plan['video']['duration'] != DURATION:
        raise ValueError('This authored film requires 30 fps and 30 seconds')
    event_times = {event['id']: float(event['at']) for event in plan['events']}
    times = [event_times[name] for name in ('edge-reveal', 'orbit-open', 'segment-release',
             'aperture-pass', 'facet-order', 'reassembly', 'settle', 'end')]
    if times[0] != 0 or times[-1] != DURATION or any(a >= b for a, b in zip(times, times[1:])):
        raise ValueError('The authored event order must span the complete film')
    scene.render.engine = 'CYCLES'
    actual_devices = []
    if args.device != 'CPU':
        pref = bpy.context.preferences.addons['cycles'].preferences
        pref.compute_device_type = args.device
        if hasattr(pref, 'refresh_devices'):
            pref.refresh_devices()
        else:
            pref.get_devices()
        for device in pref.devices:
            device.use = device.type == args.device
            if device.use:
                actual_devices.append(device.name)
        if not actual_devices:
            raise RuntimeError('Requested ' + args.device + ' device is unavailable; no CPU fallback')
        scene.cycles.device = 'GPU'
    else:
        scene.cycles.device = 'CPU'
        actual_devices = ['CPU']
    scene.cycles.samples = args.samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = .022
    scene.cycles.adaptive_min_samples = min(16, args.samples)
    scene.cycles.use_denoising = args.device == 'OPTIX'
    if args.device == 'OPTIX':
        scene.cycles.denoiser = 'OPTIX'
    scene.cycles.max_bounces = 10
    scene.cycles.transmission_bounces = 8
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 3
    scene.cycles.blur_glossy = .3
    scene.cycles.seed = 629
    scene.render.use_persistent_data = True
    scene.render.resolution_x = args.width
    scene.render.resolution_y = round(args.width * 9 / 16)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.color_depth = '8'
    scene.render.image_settings.compression = 30
    scene.render.fps = FPS
    scene.frame_end = FPS * DURATION
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -.65
    scene.world = bpy.data.worlds.new('reflection_studio')
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (.19, .205, .23, 1)
    bg.inputs['Strength'].default_value = .65
    black = surface('absorbing_black', (0, 0, 0), roughness=1)
    mesh('shared_physical_backdrop', [(-120, 55, -120), (120, 55, -120),
                                    (120, 55, 120), (-120, 55, 120)], [(0, 1, 2, 3)], black)
    silver = surface('bright_chrome', (.80, .84, .90), metallic=1, roughness=.085)
    satin = surface('satin_silver', (.57, .63, .72), metallic=1, roughness=.22)
    champagne = surface('champagne_edge', (.85, .76, .59), metallic=1, roughness=.095)
    glass = surface('solid_clear_glass', (.94, .985, 1.0), roughness=.025, transmission=1)
    blue_glass = surface('solid_ice_glass', (.78, .92, 1.0), roughness=.025, transmission=1)
    root = empty('ribbon_assembly')
    pieces = []
    for i in range(8):
        a = i * TAU / 8
        middle = a + TAU / 16
        center = path_point(middle)
        obj = ribbon('ribbon_segment_%02d' % i, a + .012, a + TAU / 8 - .012,
                     silver if i % 3 else satin, root, center)
        pieces.append((obj, center, middle))
    core = crystal('refractive_core', glass, .88)
    core.parent = root
    core.rotation_euler = (.7, .2, .4)
    tunnels = []
    for i in range(9):
        obj = ribbon('aperture_%02d' % i, 0, TAU,
                     glass if i % 3 == 1 else silver, closed=True)
        obj.location = (0, 3.8 + 3.2 * i, 0)
        obj.rotation_euler = (0, .18 * i, 0)
        obj.scale = (1.5 + .1 * math.sin(i),) * 3
        tunnels.append(obj)
    facets = []
    golden_angle = math.pi * (3 - math.sqrt(5))
    for i in range(26):
        z = 1 - 2 * (i + .5) / 26
        radius = math.sqrt(1 - z * z)
        unit = Vector((radius * math.cos(i * golden_angle),
                       radius * math.sin(i * golden_angle), z))
        obj = crystal('ordered_facet_%02d' % i, champagne if i % 7 == 0 else blue_glass, .38)
        facets.append((obj, unit, i * golden_angle))
    rng = random.Random(1281)
    fragments = []
    for i in range(24):
        a = rng.uniform(0, TAU)
        radius = rng.uniform(2.5, 4.8)
        pos = Vector((math.cos(a) * radius, rng.uniform(-2.3, 5.0), math.sin(a) * radius * .65))
        obj = crystal('ambient_prism_%02d' % i, glass if i % 6 else silver, rng.uniform(.09, .28))
        base_rotation = tuple(rng.uniform(0, TAU) for _ in range(3))
        fragments.append((obj, pos, base_rotation, rng.uniform(.1, .35)))
    keys = [
        light('broad_curve_key', (-4.0, -4.0, 5.5), (0, 0, 0), 1700, 3.3, (1, .95, .84), 6),
        light('cold_edge_strip', (4.3, .4, 1.2), (0, 0, 0), 1150, .28, (.14, .68, 1), 6.2),
        light('upper_reflection', (.2, 3.4, 4.6), (0, 0, 0), 1600, 3.6, (.88, .94, 1), .55),
        light('front_white_strip', (-1.5, -6, -.4), (0, 0, 0), 480, .22, (1, 1, 1), 5.2),
        light('lower_warm_strip', (3.8, -2.5, -3.1), (0, 0, 0), 760, 1.9, (1, .62, .27), .26),
        light('cyan_rim', (-3.6, .7, 1.2), (0, 0, 0), 320, .85, (.025, .72, 1), 5.2),
        light('magenta_rim', (3.6, -.4, -1.0), (0, 0, 0), 280, .60, (1, .035, .48), 4.6),
    ]
    facet_fill = light('facet_reflection_fill', (-1, -3.5, 2.3), (0, 0, 0),
                       70, 3.8, (.48, .75, 1), 4.0)
    pin_colors = [(.15, .70, 1), (1, .96, .85), (1, .08, .55), (.86, .95, 1)]
    sparkle = [point_light('moving_pin_%d' % i, (0, 0, 0), 110 + 20 * i,
                           pin_colors[i]) for i in range(4)]
    tunnel_lights = []
    for i in range(7):
        y = 3.8 + i * 4.1
        tunnel_lights.append(light('tunnel_strip_%d' % i, ((-1 if i % 2 else 1) * 3.5, y, 1.8),
                                   (0, y, 0), 400, .25, (.62, .84, 1) if i % 2 else (1, .86, .57), 4.0))
    camera_focus = empty('camera_focus')
    bpy.ops.object.camera_add(location=(2, -8, 2))
    camera = bpy.context.object
    camera.name = 'authored_camera'
    camera.data.lens = 52
    camera.data.clip_start = .04
    camera.data.clip_end = 180
    camera.data.dof.use_dof = True
    camera.data.dof.focus_object = camera_focus
    camera.data.dof.aperture_fstop = 7.1
    scene.camera = camera
    glare_method = compositor(scene)
    return locals()


def set_time(state, t):
    root, camera, focus = state['root'], state['camera'], state['camera_focus']
    pieces, core = state['pieces'], state['core']
    edge, orbit, separate, travel, facet, reassemble, settle, end = state['times']
    # The first arc reveals useful surfaces; later passages change relationships.
    if t < orbit:
        u = smooth((t - edge) / (orbit - edge))
        root.rotation_euler = (.12, mix(-.15, .18, u), mix(-.34, -.12, u))
        edge = root.rotation_euler.to_matrix() @ path_point(2.15)
        target = edge.lerp(Vector((0, 0, .04)), u)
        camera.location = vblend((-2.0, -2.5, 1.7), (2.15, -7.5, 1.8), u)
        camera.data.lens = mix(78, 46, u)
        opening = 0
    elif t < separate:
        u = (t - orbit) / (separate - orbit)
        camera.location = vblend((2.15, -7.5, 1.8), (-2.0, -7.1, .75), smooth(u))
        camera.data.lens = 46
        root.rotation_euler = (.12 + .09 * math.sin(u * math.pi), .18 + .42 * u, -.12 + .34 * u)
        target = Vector((0, 0, .04))
        opening = 0
    elif t < travel:
        u = (t - separate) / (travel - separate)
        opening = smooth(u)
        root.rotation_euler = (mix(.12, 0, opening), .60 + .18 * math.sin(u * math.pi), mix(.22, 0, opening))
        camera.location = vblend((-2.0, -7.1, .75), (0, -2.0, .08), smooth(u ** 1.5))
        camera.data.lens = mix(46, 32, smooth(u))
        target = Vector((0, 1.8 * smooth(u), .04))
    elif t < facet:
        u = (t - travel) / (facet - travel)
        opening = 1
        root.rotation_euler = (0, .60, 0)
        y = mix(-2.0, 18.0, smooth(u))
        camera.location = (.15 * math.sin(u * TAU), y, .08 + .16 * math.sin(u * math.pi))
        camera.data.lens = 32
        target = Vector((.12 * math.sin(u * TAU + .3), y + 8, .05))
    elif t < reassemble:
        u = (t - facet) / (reassemble - facet)
        opening = 1
        root.rotation_euler = (0, .60, 0)
        camera.location = vblend((1.6, -8.8, 1.2), (-.7, -7.2, .8), smooth(u))
        camera.data.lens = mix(52, 60, smooth(u))
        target = Vector((0, 0, .05))
    elif t < settle:
        u = (t - reassemble) / (settle - reassemble)
        # Start wholly outside the frustum, then join the continuous closing arc.
        opening = 1 - smooth(u) + .5 * (1 - smooth(u / .20))
        root.rotation_euler = (.12 * smooth(u), mix(.60, -.20, smooth(u)), mix(0, -.16, smooth(u)))
        camera.location = vblend((-.7, -7.2, .8), (1.3, -7.8, 1.25), smooth(u))
        camera.data.lens = mix(60, 48, smooth(u))
        target = Vector((0, 0, .05))
    else:
        u = (t - settle) / (end - settle)
        opening = 0
        root.rotation_euler = (.12, -.20 + .07 * smooth(u), -.16)
        camera.location = vblend((1.3, -7.8, 1.25), (.8, -8.1, 1.2), smooth(u))
        camera.data.lens = 48
        target = Vector((0, 0, .05))
    focus.location = target
    aim(camera, target)
    camera.data.dof.aperture_fstop = 8 if t < travel or t >= facet else 10
    for obj, center, a in pieces:
        obj.hide_render = facet <= t < reassemble
        outward = Vector((math.cos(a), 0, math.sin(a)))
        obj.location = center + outward * (1.45 * opening)
        obj.location.y += .38 * math.sin(a * 2) * opening
        obj.rotation_euler = (.16 * math.sin(a) * opening, .24 * opening, .2 * math.cos(a) * opening)
    core_clear_start = mix(separate, travel, .48)
    core_clear_end = mix(separate, travel, .9)
    core.hide_render = core_clear_end <= t < facet
    core.location = (0, 0, 3.2 * smooth((t - core_clear_start) / (core_clear_end - core_clear_start)) if t < facet else 0)
    core.rotation_euler = (.65 + .13 * math.sin(t * .7), .18 + t * .19, .4 + t * .13)
    core.scale = ((.88 if t < facet else .74),) * 3
    tunnel_reveal = mix(separate, travel, .30)
    for i, obj in enumerate(state['tunnels']):
        reveal_start = tunnel_reveal + i * .055
        reveal = smooth((t - reveal_start) / .78)
        obj.hide_render = not (reveal_start <= t < facet)
        obj.scale = ((1.5 + .1 * math.sin(i)) * max(.001, reveal),) * 3
        obj.location.y = 3.8 + 3.2 * i + 5 * (1 - reveal)
        obj.rotation_euler.y = .18 * i + .085 * (t - travel)
    for i, obj in enumerate(state['tunnel_lights']):
        reveal = smooth((t - tunnel_reveal - i * .055) / .78)
        obj.data.energy = 400 * reveal if t < facet else 0
    for obj, unit, phase in state['facets']:
        obj.hide_render = not (facet <= t < settle)
        if t < reassemble:
            u = smooth((t - facet) / (reassemble - facet))
            radial = mix(3.0, 1.15, u)
            angular = .42 * (1 - u)
            location = unit * radial
            location.x += angular * math.sin(phase + t * .55)
            location.z += angular * math.cos(phase + t * .4)
            obj.location = location
            obj.scale = (.44,) * 3
        else:
            u = smooth((t - reassemble) / (settle - reassemble))
            obj.location = unit * mix(1.15, 4.2, u)
            obj.scale = ((.44 * (1 - .85 * u)),) * 3
        obj.rotation_euler = (.35 + phase * .2, phase + t * .15, phase * .3 + t * .08)
    for i, (obj, position, rotation, rate) in enumerate(state['fragments']):
        obj.hide_render = travel <= t < facet
        obj.location = position + Vector((.14 * math.sin(t * .35 + i),
                                          .2 * math.sin(t * .21 + i),
                                          .12 * math.cos(t * .4 + i)))
        obj.rotation_euler = tuple(rotation[j] + t * rate * (1, .6, -.35)[j] for j in range(3))
    # The glints arise where these real pin lights meet visible polished facets.
    for i, obj in enumerate(state['sparkle']):
        a = t * (.43 + .06 * i) + i * TAU / 4
        obj.location = (3.6 * math.cos(a), -2.7 + 1.2 * math.sin(a), 3.0 * math.sin(a + .4))
        obj.data.energy = (110 + 20 * i) * (.75 + .25 * math.sin(t * 1.3 + i))
    # A reflection stripe moves across the object without washing the whole frame.
    state['keys'][3].location.x = -1.5 + 1.0 * math.sin(t * .5)
    aim(state['keys'][3], (0, 0, 0))
    # A large real source gives the cut glass legible faces during convergence.
    facet_fill_amount = 1 if facet <= t < reassemble else (1 - smooth((t - reassemble) / (settle - reassemble)) if reassemble <= t < settle else 0)
    state['facet_fill'].data.energy = 70 + 380 * facet_fill_amount
    bpy.context.view_layer.update()


def main():
    args = arguments()
    args.output.mkdir(parents=True, exist_ok=True)
    state = setup(args)
    scene = state['scene']
    rendered = []
    for number in args.frame_numbers:
        file = args.output / ('frame-%05d.png' % number)
        if args.skip_existing and file.exists():
            continue
        scene.frame_set(number)
        set_time(state, (number - 1) / FPS)
        scene.render.filepath = str(file)
        bpy.ops.render.render(write_still=True)
        rendered.append(number)
        print('SPECULAR_FRAME', number, flush=True)
    if args.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=str(args.output / 'specular-relay.blend'))
    report = {'film': 'Specular Relay', 'blender': bpy.app.version_string,
              'engine': scene.render.engine, 'requested_device': args.device,
              'render_device': scene.cycles.device, 'devices': state['actual_devices'],
              'samples': args.samples, 'denoising': scene.cycles.use_denoising,
              'width': scene.render.resolution_x, 'height': scene.render.resolution_y,
              'fps': FPS, 'duration_seconds': DURATION, 'film_frames': 900,
              'selected_frames': len(args.frame_numbers), 'rendered_frames': len(rendered),
              'compositor_api': state['glare_method'], 'spectral_dispersion': False,
              'color': 'AgX displayed sRGB PNG; convert transfer and matrix when encoding'}
    (args.output / 'render-report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report), flush=True)


if __name__ == '__main__':
    main()
