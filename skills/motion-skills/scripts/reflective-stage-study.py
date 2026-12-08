#!/usr/bin/env python3
"""Render a neutral reflection study in Blender 4.3.

Run with Blender, not system Python. This is an optical diagnostic, not a
product-film template: author the real subject, camera and timing separately.
World-space geometry, millimetre-independent scene units, time in seconds.
No RGB channel offset or wavelength dispersion is simulated.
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


def arguments():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--shape", choices=("loop", "assembly"), default="loop")
    parser.add_argument("--duration", type=float, default=4)
    parser.add_argument("--fps", type=int, default=24)
    parser.add_argument("--width", type=int, default=640)
    parser.add_argument("--samples", type=int, default=128)
    parser.add_argument("--no-glare", action="store_true", help="Render the same geometry and light without the optical streak pass")
    parser.add_argument("--glare-strength", type=float, default=.15, help="Optical streak contribution from 0 to 1")
    parser.add_argument("--glare-threshold", type=float, default=3, help="Scene-linear HDR threshold")
    parser.add_argument("--frames", help="Comma-separated 1-based frames; omit to render all")
    parser.add_argument("--save-blend", action="store_true",
                        help="Save the final inspected scene state, without baked animation")
    args = parser.parse_args(argv)
    if not all(math.isfinite(value) for value in (args.duration, args.glare_strength, args.glare_threshold)):
        parser.error("duration and glare controls must be finite")
    if min(args.duration, args.fps, args.width, args.samples) <= 0:
        parser.error("duration, fps, width and samples must be positive")
    if not 0 <= args.glare_strength <= 1 or args.glare_threshold < 0:
        parser.error("glare strength must be 0..1 and threshold must be nonnegative")
    if round(args.duration * args.fps) < 1:
        parser.error("duration must contain at least one frame")
    return args


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def material(name, base, *, metallic=0, roughness=0.1, transmission=0):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    shader = result.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*base, 1)
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Transmission Weight'].default_value = transmission
    shader.inputs['IOR'].default_value = 1.46
    return result


def mesh_object(name, vertices, faces, surface):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(surface)
    return obj


def sculptural_loop(surface, root):
    # A continuous closed sweep; its curvature varies through the turn.
    vertices, faces = [], []
    rings, sides = 160, 24
    for i in range(rings):
        angle = 2 * math.pi * i / rings
        center = Vector((1.15 * math.cos(angle), .22 * math.sin(2 * angle),
                         1.08 * math.sin(angle)))
        outward = Vector((math.cos(angle), 0, math.sin(angle)))
        width = .17 + .035 * math.cos(3 * angle)
        for j in range(sides):
            phi = 2 * math.pi * j / sides
            vertex = center + width * math.cos(phi) * outward
            vertex += Vector((0, .24 * math.sin(phi), 0))
            vertices.append(tuple(vertex))
    for i in range(rings):
        for j in range(sides):
            faces.append((i * sides + j, ((i + 1) % rings) * sides + j,
                          ((i + 1) % rings) * sides + (j + 1) % sides,
                          i * sides + (j + 1) % sides))
    obj = mesh_object('continuous_metal_loop', vertices, faces, surface)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.parent = root


def rounded_box(name, position, scale, surface, root, bevel=.09):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new('edge_radius', 'BEVEL')
    mod.width = bevel
    mod.segments = 4
    obj.modifiers.new('weighted_normals', 'WEIGHTED_NORMAL')
    obj.data.materials.append(surface)
    obj.parent = root
    return obj


def offset_assembly(surface, glass, root):
    # An offset, open stack has different occlusion and highlight problems.
    rounded_box('upper_bar', (-.2, 0, .85), (2.15, .45, .35), surface, root)
    rounded_box('lower_bar', (.2, .15, -.85), (2.15, .45, .35), surface, root)
    rounded_box('left_link', (-.95, .07, 0), (.35, .48, 1.8), surface, root)
    rounded_box('right_link', (.95, .2, .1), (.35, .48, 1.4), surface, root)
    rounded_box('glass_insert', (.12, -.06, .12), (1.32, .3, .27), glass, root, .045)


def prism(name, position, scale, surface):
    # Closed wedge, not a transparent plane or a sprite.
    vertices = [(-.7, -.2, -.4), (.8, -.2, -.3), (.05, -.2, .7),
                (-.7, .2, -.4), (.8, .2, -.3), (.05, .2, .7)]
    faces = [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3),
             (1, 2, 5, 4), (2, 0, 3, 5)]
    obj = mesh_object(name, vertices, faces, surface)
    obj.location = position
    obj.scale = (scale,) * 3
    bevel = obj.modifiers.new('small_edge_radius', 'BEVEL')
    bevel.width = .025
    bevel.segments = 2
    obj.modifiers.new('weighted_normals', 'WEIGHTED_NORMAL')
    return obj


def reflection_card(name, position, target, power, width, height, color):
    light = bpy.data.lights.new(name, 'AREA')
    light.energy = power
    light.shape = 'RECTANGLE'
    light.size = width
    light.size_y = height
    light.color = color
    obj = bpy.data.objects.new(name, light)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    aim(obj, target)
    return obj


def setup(args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = args.samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = .015
    scene.cycles.adaptive_min_samples = min(args.samples, 32)
    # CPU builds may omit OpenImageDenoise; keep this portable optical proof
    # independent of that optional backend and report the actual setting.
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 8
    scene.cycles.transmission_bounces = 6
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 2
    scene.cycles.blur_glossy = .5
    scene.cycles.seed = 117
    scene.render.resolution_x = args.width
    scene.render.resolution_y = round(args.width * 9 / 16)
    scene.render.resolution_percentage = 100
    scene.render.fps = args.fps
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.color_depth = '8'
    scene.render.film_transparent = False
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -.35
    scene.world = bpy.data.worlds.new('dark_surround')
    scene.world.use_nodes = True
    # Use a real absorbing backdrop: primary and transmitted rays see the
    # same background, while the remaining studio surround supplies reflection.
    world_nodes = scene.world.node_tree.nodes
    surround = world_nodes['Background']
    surround.inputs['Color'].default_value = (.21, .23, .27, 1)
    surround.inputs['Strength'].default_value = .7
    absorbing = bpy.data.materials.new('absorbing_backdrop')
    absorbing.use_nodes = True
    absorbing.node_tree.nodes.clear()
    diffuse = absorbing.node_tree.nodes.new('ShaderNodeBsdfDiffuse')
    diffuse.inputs['Color'].default_value = (0, 0, 0, 1)
    material_output = absorbing.node_tree.nodes.new('ShaderNodeOutputMaterial')
    absorbing.node_tree.links.new(diffuse.outputs[0], material_output.inputs['Surface'])
    mesh_object('real_black_backdrop', [(-40, 4.5, -40), (40, 4.5, -40),
                                      (40, 4.5, 40), (-40, 4.5, 40)],
                [(0, 1, 2, 3)], absorbing)

    silver = material('opaque_silver', (.76, .81, .87), metallic=1, roughness=.11)
    glass = material('clear_solid_glass', (.94, .985, 1), roughness=.035, transmission=1)
    root = bpy.data.objects.new('subject_transform', None)
    bpy.context.collection.objects.link(root)
    if args.shape == 'loop':
        sculptural_loop(silver, root)
    else:
        offset_assembly(silver, glass, root)

    # Broad cards read curvature; a narrow card reads bevels. The unlit gaps
    # remain visible in the metal instead of surrounding it in constant white.
    reflection_card('broad_key', (-3.4, -3, 3.3), (0, 0, 0), 650, 2.8, 4, (1, .96, .88))
    reflection_card('slender_rim', (3.1, -.2, 1.2), (0, 0, 0), 450, .5, 3.5, (.72, .84, 1))
    reflection_card('upper_softbox', (.4, 1.4, 3.8), (0, 0, 0), 700, 2.8, .8, (1, .78, .43))
    reflection_card('front_softbox', (0, -5, .6), (0, 0, 0), 150, 1.7, 3, (1, 1, 1))

    bpy.ops.object.camera_add(location=(.3, -7.9, 2.3))
    camera = bpy.context.object
    aim(camera, (0, 0, .05))
    camera.data.lens = 50
    camera.data.dof.use_dof = True
    camera.data.dof.focus_object = root
    camera.data.dof.aperture_fstop = 5.6
    scene.camera = camera

    rng = random.Random(318)
    shards = []
    # Fixed positions include negative Y foreground and positive Y background.
    # Their silhouette stays outside the central evidence window in this study.
    layout = [(-2.2, -1.9, .9, .42), (2.3, -1.6, -.7, .5),
              (-2.8, -1, -1.2, .27), (2.4, 0, 1.2, .25),
              (-1.9, 1.3, -.8, .25), (1.9, 1.8, .75, .28),
              (-2.7, 2.1, 1.4, .18), (.8, 2.4, -1.8, .18),
              (-1.5, 2.8, 1.8, .16), (2.9, 2.6, -1.2, .2)]
    for index, (x, y, z, scale) in enumerate(layout):
        obj = prism(f'world_fragment_{index:02d}', (x, y, z), scale, glass)
        base = tuple(rng.uniform(0, 2 * math.pi) for _ in range(3))
        rate = rng.uniform(.12, .35)
        shards.append((obj, Vector((x, y, z)), base, rate))

    scene.use_nodes = True
    nodes = scene.node_tree.nodes
    nodes.clear()
    image = nodes.new('CompositorNodeRLayers')
    glare = nodes.new('CompositorNodeGlare')
    glare.glare_type = 'STREAKS'
    glare.quality = 'HIGH'
    glare.threshold = args.glare_threshold
    glare.streaks = 4
    glare.angle_offset = .35
    glare.fade = .85
    glare.mix = args.glare_strength - 1
    output = nodes.new('CompositorNodeComposite')
    scene.node_tree.links.new(image.outputs['Image'], glare.inputs['Image'])
    scene.node_tree.links.new(image.outputs['Image'] if args.no_glare else glare.outputs['Image'], output.inputs['Image'])
    return scene, root, shards


def set_time(root, shards, seconds, duration):
    phase = seconds / duration
    # A partial view change avoids pretending every subject needs a full turn.
    root.rotation_euler = (.12 + .08 * math.sin(phase * math.pi),
                           .12 * math.sin(phase * math.pi), -.6 + 1.2 * phase)
    for obj, center, base, rate in shards:
        obj.location = center + Vector((.07 * math.sin(seconds * .6 + base[0]),
                                        0, .05 * math.sin(seconds * .7 + base[2])))
        obj.rotation_euler = tuple(base[j] + seconds * rate * (1, .7, -.4)[j] for j in range(3))


def main():
    args = arguments()
    args.output.mkdir(parents=True, exist_ok=True)
    total = round(args.duration * args.fps)
    selected = [int(value) for value in args.frames.split(',')] if args.frames else list(range(1, total + 1))
    if not selected or any(frame < 1 or frame > total for frame in selected):
        raise SystemExit(f'Frame selection must be within 1..{total}')
    scene, root, shards = setup(args)
    scene.frame_end = total
    metadata = {
        'study': args.shape, 'blender': bpy.app.version_string,
        'engine': scene.render.engine, 'device': scene.cycles.device,
        'samples': scene.cycles.samples, 'resolution': [scene.render.resolution_x, scene.render.resolution_y],
        'denoising': scene.cycles.use_denoising,
        'adaptive_threshold': scene.cycles.adaptive_threshold,
        'adaptive_min_samples': scene.cycles.adaptive_min_samples,
        'indirect_clamp': scene.cycles.sample_clamp_indirect,
        'reflective_caustics': scene.cycles.caustics_reflective,
        'refractive_caustics': scene.cycles.caustics_refractive,
        'fps': args.fps, 'duration_seconds': args.duration,
        'rendered_frame_count': len(selected), 'frames': selected,
        'view_transform': scene.view_settings.view_transform,
        'spectral_dispersion': False, 'glare_source': 'occlusion-resolved HDR rendered image',
        'glare_enabled': not args.no_glare, 'glare_strength': args.glare_strength,
        'glare_threshold': args.glare_threshold,
        'background': 'real absorbing plane, shared by primary and transmitted rays',
        'purpose': 'neutral optical study, not a product-film template',
    }
    for frame in selected:
        seconds = (frame - 1) / args.fps
        scene.frame_set(frame)
        set_time(root, shards, seconds, args.duration)
        scene.render.filepath = str(args.output / f'frame-{frame:04d}.png')
        bpy.ops.render.render(write_still=True)
    if args.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=str(args.output / 'study.blend'))
    (args.output / 'render-report.json').write_text(json.dumps(metadata, indent=2) + '\n')
    print(json.dumps(metadata))


if __name__ == '__main__':
    main()
