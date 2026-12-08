#!/usr/bin/env python3
"""Native material-edit studies. Run in a fresh Blender background process."""
from __future__ import annotations
import argparse
import importlib.util
import json
import math
from pathlib import Path
import random
import shutil
import sys
import time
import bpy
from mathutils import Vector


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--shot", choices=("optics", "label", "light", "shadow", "wrap"), required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--frames", help="Comma-separated 1-based frames; omit for complete shot")
    parser.add_argument("--width", type=int, default=960)
    parser.add_argument("--height", type=int, default=540)
    parser.add_argument("--fps", type=int, default=24)
    parser.add_argument("--duration", type=float, default=3.0)
    parser.add_argument("--samples", type=int, default=48)
    parser.add_argument("--threads", type=int, default=8)
    parser.add_argument("--font", type=Path)
    parser.add_argument("--helper", type=Path)
    parser.add_argument("--save-blend", action="store_true")
    parser.add_argument("--denoise", action="store_true", help="Require this Blender build's denoiser")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    if min(args.width, args.height, args.fps, args.samples, args.threads) <= 0 or args.duration <= 0:
        parser.error("dimensions, cadence, samples, threads and duration must be positive")
    return args


def load_helper(path=None):
    source = path or Path(__file__).resolve().parents[2] / "skills/spatial-interface-motion/scripts/editable_scene.py"
    spec = importlib.util.spec_from_file_location("editable_scene", source)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def font_path(requested):
    if requested:
        if not requested.is_file():
            raise FileNotFoundError(requested)
        return str(requested)
    candidates = (
        "/usr/share/fonts/truetype/open-sans/OpenSans-CondBold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf",
        "/usr/share/fonts/TTF/DejaVuSansCondensed-Bold.ttf",
    )
    return next((p for p in candidates if Path(p).is_file()), None)


def material(name, color, roughness=0.4, metal=0.0, transmission=0.0, ior=1.45,
             emission=0.0, bump=0.0, noise_scale=120, coat=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    node = mat.node_tree.nodes.get("Principled BSDF")
    node.inputs["Base Color"].default_value = (*color, 1)
    node.inputs["Metallic"].default_value = metal
    node.inputs["Roughness"].default_value = roughness
    node.inputs["Transmission Weight"].default_value = transmission
    node.inputs["IOR"].default_value = ior
    node.inputs["Coat Weight"].default_value = coat
    node.inputs["Coat Roughness"].default_value = 0.13
    if emission:
        node.inputs["Emission Color"].default_value = (*color, 1)
        node.inputs["Emission Strength"].default_value = emission
    if bump:
        tex = mat.node_tree.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = noise_scale
        tex.inputs["Detail"].default_value = 2
        tex.inputs["Roughness"].default_value = 0.65
        bump_node = mat.node_tree.nodes.new("ShaderNodeBump")
        bump_node.inputs["Strength"].default_value = 0.28
        bump_node.inputs["Distance"].default_value = bump
        mat.node_tree.links.new(tex.outputs["Fac"], bump_node.inputs["Height"])
        mat.node_tree.links.new(bump_node.outputs["Normal"], node.inputs["Normal"])
    return mat


def assign(obj, mat):
    obj.data.materials.append(mat)
    if obj.type == "MESH":
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    return obj


def empty(name, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    return obj


def cube(name, location, dimensions, mat, bevel=0, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    assign(obj, mat)
    if bevel:
        modifier = obj.modifiers.new("Rounded manufactured edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 5
        modifier = obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    if parent:
        E.parent_local(obj, parent)
    return obj


def cylinder(name, location, radius, depth, mat, parent=None, vertices=96):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location)
    obj = bpy.context.object
    obj.name = name
    assign(obj, mat)
    modifier = obj.modifiers.new("Edge roll", "BEVEL")
    modifier.width = min(0.025, depth * 0.2)
    modifier.segments = 3
    modifier = obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    if parent:
        E.parent_local(obj, parent)
    return obj


def sphere(name, location, scale, mat, parent=None, segments=48, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    assign(obj, mat)
    if parent:
        E.parent_local(obj, parent)
    return obj


def torus(name, location, major, minor, mat, parent=None):
    bpy.ops.mesh.primitive_torus_add(major_segments=96, minor_segments=20,
                                  location=location, major_radius=major, minor_radius=minor)
    obj = bpy.context.object
    obj.name = name
    assign(obj, mat)
    if parent:
        E.parent_local(obj, parent)
    return obj


def curve_tube(name, points, radius, mat, parent=None):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 16
    curve.bevel_depth = radius
    curve.bevel_resolution = 4
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for bp, point in zip(spline.bezier_points, points):
        bp.co = point
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    assign(obj, mat)
    if parent:
        E.parent_local(obj, parent)
    return obj


def lathe(name, profile, mat, parent=None, segments=96, caps=True):
    vertices = []
    for radius, z in profile:
        for i in range(segments):
            angle = 2 * math.pi * i / segments
            vertices.append((radius * math.sin(angle), -radius * math.cos(angle), z))
    faces = []
    for j in range(len(profile) - 1):
        for i in range(segments):
            a = j * segments + i
            b = j * segments + (i + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    if caps:
        faces.append(tuple(reversed(range(segments))))
        faces.append(tuple((len(profile) - 1) * segments + i for i in range(segments)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    assign(obj, mat)
    if parent:
        E.parent_local(obj, parent)
    return obj


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def area(name, location, target, color=(1, 1, 1), energy=500, size=4, size_y=None, parent=None):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    if size_y is None:
        data.shape = "DISK"
        data.size = size
    else:
        data.shape = "RECTANGLE"
        data.size = size
        data.size_y = size_y
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    aim(obj, target)
    if parent:
        E.parent_local(obj, parent)
    return obj


def camera(location, target, scale=5.2, lens=50):
    data = bpy.data.cameras.new("Locked study camera")
    obj = bpy.data.objects.new("Locked study camera", data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    aim(obj, target)
    data.type = "ORTHO"
    data.ortho_scale = scale
    data.lens = lens
    bpy.context.scene.camera = obj
    return obj


def world(color=(0.18, 0.20, 0.24), strength=0.2):
    data = bpy.data.worlds.new("Studio environment")
    data.use_nodes = True
    data.node_tree.nodes["Background"].inputs["Color"].default_value = (*color, 1)
    data.node_tree.nodes["Background"].inputs["Strength"].default_value = strength
    bpy.context.scene.world = data


def stage(args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = args.denoise
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.seed = 17
    scene.cycles.use_animated_seed = False
    scene.cycles.max_bounces = 10
    scene.cycles.transmission_bounces = 10
    scene.cycles.glossy_bounces = 5
    scene.cycles.diffuse_bounces = 3
    scene.cycles.transparent_max_bounces = 10
    scene.render.threads_mode = "FIXED"
    scene.render.threads = args.threads
    scene.render.resolution_x = args.width
    scene.render.resolution_y = args.height
    scene.render.resolution_percentage = 100
    scene.render.fps = args.fps
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.use_file_extension = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0
    scene.view_settings.gamma = 1
    scene.render.use_persistent_data = True
    return scene


def optics(args):
    world((0.05, 0.07, 0.12), 0.15)
    black = material("Obsidian stage", (0.003, 0.004, 0.006), 1.0)
    black.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    bpy.context.scene.cycles.caustics_reflective = False
    bpy.context.scene.cycles.caustics_refractive = False
    cube("Dark receiving floor", (0, 0, -0.12), (200, 200, 0.2), black)
    glass = material("Optical glass", (0.99, 0.995, 1), 0.012, transmission=1, ior=1.48)
    sculpture = sphere("Closed sculpted glass lens", (0, 0, 1.5), (1, 1, 1), glass, segments=128, rings=64)
    for vertex in sculpture.data.vertices:
        x, y, z = vertex.co
        waist = 0.78 + 0.18 * math.cos(z * math.pi * 1.3)
        vertex.co = (x * waist * 0.83 + 0.15 * math.sin(z * math.pi),
                     y * waist * 0.48, z * 1.30)
    pedestal = material("Polished graphite", (0.04, 0.05, 0.065), 0.14, metal=0.92)
    cylinder("Lens foot", (0, 0, 0.12), 0.57, 0.19, pedestal)
    for z, r in ((0.055, 0.61), (0.14, 0.58), (0.21, 0.52)):
        torus("Turned rim", (0, 0, z), r, 0.023, pedestal)
    ink = material("White editable type", (0.95, 0.97, 1), 0.5, emission=0.8)
    backdrop = empty("Text plane", (0, 0.78, 1.5))
    label = E.SurfaceText("Live optical text", "FORM", ink, E.planar_surface(),
                          width=None, height=1.05, font_path=FONT, parent=backdrop,
                          segment_length=0.11, align="CENTER")
    area("Broad left reflection", (-3, -3, 4.5), (0, 0, 1.5), energy=650, size=2.2, size_y=4)
    area("Narrow right reflection", (3, 1.0, 3.5), (0, 0, 1.5), (0.62, 0.78, 1), 700, 0.8, 3.2)
    area("Upper white strip", (0.3, -0.2, 5.6), (0, 0, 1), energy=350, size=3, size_y=0.5)
    camera((0.1, -10, 2.8), (0, 0.15, 1.45), 6.25)

    def update(seconds):
        t = seconds * 3 / args.duration
        text = "FORM" if t < 1.05 else "FLOW"
        dx = E.pose_at(t, [(0, -0.50), (0.4, -0.50), (1.0, 0.10), (1.5, 0.10),
                          (2.5, 0.62), (3, 0.62)])
        label.update(text=text, offset=(dx, 0))
        return {"text": text, "surface_offset": [dx, 0], "lens_position": list(sculpture.location)}
    return update


def label(args):
    world((0.39, 0.55, 0.72), 0.5)
    backdrop = material("Blue seamless", (0.12, 0.29, 0.50), 0.55)
    cube("Seamless backdrop", (0, 4, 2), (50, 0.2, 40), backdrop)
    body_mat = material("Brushed aluminium", (0.57, 0.61, 0.65), 0.28, metal=0.95, bump=0.002, noise_scale=220)
    body_mat.node_tree.nodes["Principled BSDF"].inputs["Anisotropic"].default_value = 0.45
    lid_mat = material("Bright aluminium rim", (0.67, 0.71, 0.75), 0.18, metal=0.98)
    ink = material("White cylinder ink", (0.94, 0.95, 0.92), 0.38)
    dark_ink = material("Blue cylinder ink", (0.008, 0.025, 0.05), 0.4)
    water = material("Condensation", (0.97, 0.99, 1), 0.035, transmission=1, ior=1.333)
    root = empty("Editable can", (0, 0, 0.36))
    root.rotation_euler = (0.05, -0.20, -0.07)
    profile = [(0.61, 0), (0.67, 0.035), (0.71, 0.10), (0.74, 0.22),
               (0.74, 2.72), (0.72, 2.85), (0.66, 2.98), (0.64, 3.04)]
    lathe("Can body", profile, body_mat, root)
    cylinder("Recessed lid", (0, 0, 3.04), 0.64, 0.045, lid_mat, root)
    torus("Rolled top seam", (0, 0, 3.07), 0.64, 0.032, lid_mat, root)
    torus("Rolled lower seam", (0, 0, 0.04), 0.66, 0.025, lid_mat, root)
    opening = sphere("Lid recess", (0, -0.19, 3.068), (0.16, 0.24, 0.012), dark_ink, root)
    tab = torus("Pull tab", (0, 0.10, 3.105), 0.14, 0.044, lid_mat, root)
    tab.scale = (0.72, 1.4, 0.28)
    cylinder("Tab rivet", (0, -0.025, 3.10), 0.045, 0.025, lid_mat, root)
    surface = E.cylinder_surface(0.742)
    label_text = E.SurfaceText("Editable can title", "MIST", ink, surface, width=None,
                              height=None, font_size=0.9750167169641945, align_y="BASELINE",
                              offset=(-0.45, 1.5620525618713375), font_path=FONT, parent=root,
                              segment_length=0.045, align="LEFT", bounds=(-2.32, 2.32, 0.24, 2.70))
    E.SurfaceText("Small label", "SPARKLING", dark_ink, surface, width=None, height=0.095,
                  offset=(0, 1.37), font_path=FONT, parent=root, segment_length=0.06)
    E.SurfaceText("Volume label", "330 ML", dark_ink, surface, width=None, height=0.09,
                  offset=(0, 0.47), font_path=FONT, parent=root, segment_length=0.06)
    randomizer = random.Random(1209)
    for i in range(90):
        angle = randomizer.uniform(-1.42, 1.42)
        z = randomizer.uniform(0.24, 2.78)
        radius = randomizer.uniform(0.013, 0.043)
        # Keep the main copy readable while retaining natural peripheral droplets.
        if abs(angle) < 0.82 and 1.45 < z < 2.20:
            continue
        drop = sphere("Condensation %03d" % i,
                      (0.748 * math.sin(angle), -0.748 * math.cos(angle), z),
                      (radius, radius * 0.48, radius * 1.3), water, root, segments=16, rings=8)
        drop.rotation_euler.z = angle
    area("Long softbox", (-3, -4, 5), (0, 0, 1.8), energy=850, size=2.5, size_y=5)
    area("White edge strip", (3, 0.4, 4.2), (0, 0, 1.8), energy=1000, size=0.7, size_y=4)
    area("Cool fill", (0, -4, 1.6), (0, 0, 1.7), (0.60, 0.77, 1), 130, 4)
    camera((2.8, -10, 4.8), (0, 0, 1.85), 6.15)

    def update(seconds):
        t = seconds * 3 / args.duration
        text = "MIST" if t < 0.75 else "MIS" if t < 0.95 else "MI" if t < 1.15 else "MIN" if t < 1.40 else "MINT"
        label_text.update(text=text)
        return {"text": text, "font_size": label_text.font_size, "anchor": "LEFT", "vertical_anchor": "BASELINE",
                "surface_offset": list(label_text.offset), "object_euler": list(root.rotation_euler)}
    return update




def light(args):
    world((0.15, 0.23, 0.40), 0.30)
    wall = material("Matte blue architecture", (0.016, 0.058, 0.14), 0.75, bump=0.004, noise_scale=110)
    floor = material("Honed blue stone", (0.06, 0.10, 0.15), 0.43, bump=0.012, noise_scale=8)
    blue = material("Deep blue woven wool", (0.045, 0.055, 0.16), 0.82, bump=0.009, noise_scale=220)
    steel = material("Satin stainless steel", (0.45, 0.51, 0.58), 0.22, metal=0.94)
    black = material("Chair feet", (0.009, 0.012, 0.017), 0.25, metal=0.75)
    orange = material("Orange enamel", (0.91, 0.24, 0.008), 0.22, emission=0.32, coat=0.4)
    bulb = material("Warm opal bulb", (1, 0.64, 0.22), 0.3, emission=4)
    cube("Floor", (0, 0, -0.10), (14, 12, 0.18), floor)
    cube("Rear wall", (0, 2.3, 2.0), (14, 0.2, 4.0), wall)
    cube("Left return", (-3.7, 0.2, 2), (0.2, 4.2, 4), wall)
    window = material("Cool window", (0.23, 0.52, 0.9), 0.4, emission=1.5)
    cube("Deep window recess", (-2.8, 2.15, 1.90), (0.68, 0.25, 1.45), black, 0.01)
    cube("Window daylight", (-2.8, 2.00, 1.90), (0.51, 0.04, 1.32), window)
    area("Window fill", (-2.8, 1.90, 1.95), (0, -0.3, 0.8), (0.35, 0.61, 1), 55, 1.2)
    area("Broad cool room fill", (0, -3.5, 4.3), (0, 0.7, 1.3), (0.48, 0.65, 1), 220, 5.0)
    cube("Seat cushion", (1.25, 0.70, 0.58), (1.35, 1.10, 0.30), blue, 0.16)
    back = cube("Chair back", (1.25, 1.10, 1.16), (1.35, 0.40, 1.20), blue, 0.18)
    back.rotation_euler.x = -0.10
    for x in (0.56, 1.94):
        cube("Round chair arm", (x, 0.64, 0.77), (0.31, 1.04, 0.70), blue, 0.14)
    for x in (0.73, 1.77):
        for y in (0.31, 1.03):
            cylinder("Chair foot", (x, y, 0.19), 0.045, 0.35, black)
    table = material("Powder coated side table", (0.025, 0.075, 0.15), 0.28)
    cylinder("Side table", (-1.38, 0.65, 0.43), 0.48, 0.86, table)
    book = material("Warm paper", (0.72, 0.60, 0.45), 0.68)
    obj = cube("Closed book", (-1.38, 0.65, 0.91), (0.42, 0.29, 0.065), book, 0.012)
    obj.rotation_euler.z = 0.16
    lamp = empty("Movable lamp assembly")
    cylinder("Lamp base", (0.62, 0.0, 0.055), 0.31, 0.11, steel, lamp)
    curve_tube("Lamp arc", [(0.62, 0, 0.08), (0.62, 0, 1.9), (0.49, 0, 2.42),
                            (0.03, 0, 2.64), (-0.50, 0, 2.45)], 0.018, steel, lamp)
    shade = lathe("Open enamel shade",
                  [(0.38, 2.18), (0.38, 2.27), (0.34, 2.41), (0.25, 2.52),
                   (0.13, 2.59), (0.025, 2.61)], orange, lamp, caps=False)
    shade.location.x = -0.5
    modifier = shade.modifiers.new("Enamel shell thickness", "SOLIDIFY")
    modifier.thickness = 0.018
    sphere("Visible lamp bulb", (-0.5, 0, 2.22), (0.12, 0.12, 0.09), bulb, lamp)
    data = bpy.data.lights.new("Lamp irradiance", "POINT")
    data.energy = 180
    data.color = (1.0, 0.49, 0.17)
    data.shadow_soft_size = 0.15
    source = bpy.data.objects.new("Lamp irradiance", data)
    bpy.context.collection.objects.link(source)
    E.parent_local(source, lamp, (-0.5, 0, 2.13))
    area("Downward lamp pool", (-0.5, 0, 2.12), (-0.5, 0, 0), (1.0, 0.53, 0.23),
         80, 0.35, parent=lamp)
    camera((4.6, -8.7, 3.9), (-0.1, 0.55, 1.25), 7.45)

    def update(seconds):
        t = seconds * 3 / args.duration
        x = E.pose_at(t, [(0, 0.45), (0.35, 0.45), (1.50, -1.25), (1.9, -1.25), (2.75, 0.30), (3, 0.30)])
        lamp.location.x = x
        return {"lamp_x": x, "light_local_position": list(source.location),
                "light_energy_watts": data.energy}
    return update


def flower(name, center, radius, petal_mat, seed_mat, green, parent, petals=7, rotation=0):
    root = empty(name, center)
    E.parent_local(root, parent)
    root.rotation_euler = (0.10, 0.18, rotation)
    for petal in range(petals):
        theta = 2 * math.pi * petal / petals
        radial = Vector((math.cos(theta), 0, math.sin(theta)))
        tangent = Vector((-math.sin(theta), 0, math.cos(theta)))

        def position(u, v, theta=theta, radial=radial, tangent=tangent):
            reach = radius * (0.08 + 0.98 * v)
            width = radius * 0.46 * math.sin(math.pi * v) ** 0.6
            point = radial * reach + tangent * (u * width)
            point.y = -0.045 - 0.10 * math.sin(math.pi * v) + 0.07 * v * v + 0.018 * math.sin(u * 9 + theta) * math.sin(math.pi * v)
            return point
        obj = E.make_surface_mesh(name + " petal %02d" % petal, E.parametric_surface(position),
                                  (-1, 1), (0.002, 0.998), (10, 16), petal_mat, root)
        solid = obj.modifiers.new("Petal thickness", "SOLIDIFY")
        solid.thickness = 0.004
    sphere(name + " center", (0, -0.085, 0), (radius * 0.22, 0.075, radius * 0.22), seed_mat, root)
    randomizer = random.Random(name)
    for i in range(30):
        theta = randomizer.uniform(0, 2 * math.pi)
        r = radius * randomizer.uniform(0.03, 0.19)
        sphere(name + " stamen", (r * math.cos(theta), -0.149, r * math.sin(theta)),
               (0.012, 0.009, 0.012), green, root, segments=8, rings=4)
    return root


def shadow(args):
    world((0.50, 0.41, 0.37), 0.20)
    wall = material("Warm plaster", (0.54, 0.34, 0.29), 0.86, bump=0.004, noise_scale=90)
    floor = material("Ivory tabletop", (0.75, 0.71, 0.59), 0.55, bump=0.003, noise_scale=130)
    cube("Wall receiver", (0, 2, 2.5), (20, 0.12, 5), wall)
    cube("Table receiver", (0, 0, -0.065), (20, 20, 0.12), floor)
    glass = material("Cobalt vase glass", (0.055, 0.18, 0.63), 0.06, transmission=1, ior=1.47)
    water = material("Clear water", (0.91, 0.98, 1), 0.015, transmission=1, ior=1.333)
    green = material("Green stems", (0.085, 0.17, 0.027), 0.54)
    cream = material("Ivory petals", (0.93, 0.84, 0.65), 0.48)
    vermilion = material("Orange petals", (0.80, 0.055, 0.008), 0.43)
    seed = material("Flower center", (0.11, 0.07, 0.007), 0.8)
    vase = empty("Movable vase and flowers")
    outer = lathe("Glass vessel",
                  [(0.30, 0.02), (0.39, 0.05), (0.44, 0.12), (0.44, 1.03),
                   (0.40, 1.17), (0.26, 1.28), (0.25, 1.52)], glass, vase, caps=False)
    solid = outer.modifiers.new("Glass wall thickness", "SOLIDIFY")
    solid.thickness = 0.035
    solid.offset = -1
    cylinder("Thick glass base", (0, 0, 0.05), 0.36, 0.08, glass, vase)
    torus("Glass lip", (0, 0, 1.52), 0.245, 0.023, glass, vase)
    cylinder("Water volume", (0, 0, 0.58), 0.399, 1.00, water, vase)
    stems = [
        ([(-0.15, 0.03, 0.13), (0.10, 0.05, 1.1), (-0.17, 0.02, 2.0), (-0.56, 0.02, 2.64)], (-0.56, 0.02, 2.64), 0.47, cream, -0.20),
        ([(0.14, 0.05, 0.12), (-0.06, -0.01, 1.2), (0.20, 0.06, 2.0), (0.56, 0.02, 2.87)], (0.56, 0.02, 2.87), 0.49, vermilion, 0.16),
    ]
    for index, (points, center, radius, mat, rotation) in enumerate(stems):
        curve_tube("Flower stem", points, 0.014, green, vase)
        flower("Flower %d" % index, center, radius, mat, seed, green, vase, 7, rotation)
    for i, side in enumerate((-1, 1)):
        start = Vector((side * 0.04, 0.10, 1.65 + i * 0.15))
        end = start + Vector((side * 0.65, 0.0, 0.35))
        curve_tube("Leaf stem", [start, (start + end) * 0.5 + Vector((0, 0.02, 0.12)), end], 0.008, green, vase)
        for j in range(5):
            origin = start.lerp(end, 0.2 + j * 0.14)
            for sign in (-1, 1):
                tip = origin + Vector((side * 0.15, 0.015, sign * 0.13))
                curve_tube("Fine leaf", [origin, (origin + tip) * 0.5 + Vector((0, 0, 0.035)), tip],
                           0.007, green, vase)
    area("Directional afternoon key", (-3.6, -4.2, 6.4), (0, 0.5, 1.2),
         (1.0, 0.83, 0.66), 1000, 0.48)
    area("Soft frontal bounce", (3, -4, 2.5), (0, 0, 1.5), (0.71, 0.79, 1), 55, 4)
    camera((2.6, -9.5, 4.3), (0, 0.40, 1.55), 7.25)

    def update(seconds):
        t = seconds * 3 / args.duration
        x = E.pose_at(t, [(0, -0.25), (0.35, -0.25), (1.45, 0.8), (1.85, 0.8), (2.8, -0.55), (3, -0.55)])
        vase.location.x = x
        return {"vase_x": x, "shadow_receivers": ["Wall receiver", "Table receiver"],
                "key_light_position": [-3.6, -4.2, 6.4]}
    return update


def wrap(args):
    world((0.72, 0.66, 0.56), 0.45)
    paper = material("Soft white pouch", (0.82, 0.81, 0.76), 0.39, bump=0.0015, noise_scale=180, coat=0.15)
    ink = material("Cobalt surface ink", (0.009, 0.026, 0.27), 0.43)
    floor = material("Warm neutral stage", (0.46, 0.40, 0.32), 0.7)
    cube("Pouch floor", (0, 0, -0.11), (200, 200, 0.2), floor)
    root = empty("Pouch geometry", (0, 0, -0.04))

    def position(u, v):
        taper = 1 - 0.09 * (v / 3.1) ** 5
        edge_envelope = 0.4 + 0.6 * math.sin(math.pi * (v - 0.06) / 3.0) ** 2
        folds = (0.065 * math.sin(8 * u + 1.2 * v)
                 + 0.032 * math.sin(19 * u - 3.7 * v)
                 + 0.014 * math.sin(43 * u + 6.1 * v)) * edge_envelope
        return (u * taper + 0.012 * math.sin(v * 7 + u * 2),
                -0.31 + folds, v + 0.018 * math.sin(5 * u + v) * math.sin(math.pi * v / 3.1))
    surface = E.parametric_surface(position)
    front = E.make_surface_mesh("Fixed front folds", surface, (-1.05, 1.05), (0.06, 3.10),
                                (120, 180), paper, root)

    def back_position(u, v):
        x, y, z = position(u, v)
        return (x, 0.28 - (y + 0.31) * 0.6, z)
    back = E.make_surface_mesh("Pouch rear", E.parametric_surface(back_position),
                               (-1.05, 1.05), (0.06, 3.10), (80, 120), paper, root)
    vertices, faces = [], []
    for boundary in ("left", "right", "bottom", "top"):
        start = len(vertices)
        for i in range(121):
            f = i / 120
            u = -1.05 if boundary == "left" else 1.05 if boundary == "right" else -1.05 + 2.10 * f
            v = 0.06 if boundary == "bottom" else 3.10 if boundary == "top" else 0.06 + 3.04 * f
            vertices.extend([position(u, v), back_position(u, v)])
        for i in range(120):
            a = start + 2 * i
            faces.append((a, a + 1, a + 3, a + 2))
    mesh = bpy.data.meshes.new("Pouch side gussets")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    sides = bpy.data.objects.new("Pouch side gussets", mesh)
    bpy.context.collection.objects.link(sides)
    E.parent_local(sides, root)
    assign(sides, paper)
    for v in (2.96, 3.03, 3.085):
        seam = E.make_surface_mesh("Sealed top rib", surface, (-1.04, 1.04), (v, v + 0.012),
                                  (120, 1), paper, root)
        for vertex in seam.data.vertices:
            vertex.co.y -= 0.007
    print_label = E.SurfaceText("Movable wrapped title", "SHIFT\nFORM", ink, surface,
                                width=1.66, height=None, offset=(0, 1.63), font_path=FONT,
                                parent=root, normal_offset=0.002, segment_length=0.025,
                                bounds=(-1.045, 1.045, 0.065, 3.095))
    E.SurfaceText("Small pouch copy", "MATERIAL STUDY", ink, surface, width=None, height=0.065,
                  offset=(0, 0.38), font_path=FONT, parent=root, segment_length=0.035,
                  normal_offset=0.002, bounds=(-1.045, 1.045, 0.065, 3.095))
    area("Large left softbox", (-4, -4, 6), (0, 0, 1.5), energy=800, size=3.2, size_y=4)
    area("Fold rake", (3.5, -1, 4.0), (0, 0, 1.5), (1.0, 0.93, 0.80), 600, 1.0, 3.5)
    camera((2.2, -10, 4.0), (0, 0, 1.55), 6.35)

    def update(seconds):
        t = seconds * 3 / args.duration
        offset = E.pose_at(t, [(0, (-0.12, 1.60)), (0.3, (-0.12, 1.60)),
                              (1.25, (0.29, 1.90)), (1.65, (0.29, 1.90)),
                              (2.75, (-0.24, 1.48)), (3, (-0.24, 1.48))])
        print_label.update(offset=offset)
        return {"text": print_label.text, "uv_offset_scene_units": list(offset),
                "surface_state": "fixed folds", "bounds": list(print_label.bounds)}
    return update


BUILDERS = {"optics": optics, "label": label, "light": light, "shadow": shadow, "wrap": wrap}


def main():
    global E, FONT
    args = arguments()
    E = load_helper(args.helper)
    FONT = font_path(args.font)
    args.output.mkdir(parents=True, exist_ok=True)
    scene = stage(args)
    update = BUILDERS[args.shot](args)
    count = max(1, round(args.duration * args.fps))
    frames = [int(f.strip()) for f in args.frames.split(",")] if args.frames else list(range(1, count + 1))
    if any(frame < 1 or frame > count for frame in frames):
        raise ValueError("selected frames must be inside the shot")
    if len(frames) != len(set(frames)):
        raise ValueError("selected frames must be unique")
    records = []
    # These fresh studies have no hidden animation and use a fixed Cycles seed.
    # Reuse only identical complete visual states rendered in this invocation.
    # Evaluate the scene for every requested frame, including copied holds.
    rendered_states = {}
    renderer_evaluations = 0
    reused_frames = 0
    started = time.monotonic()
    for frame in frames:
        seconds = (frame - 1) / args.fps
        scene.frame_set(frame)
        state = update(seconds)
        bpy.context.view_layer.update()
        output_path = args.output / ("frame-%04d.png" % frame)
        scene.render.filepath = str(output_path)
        state_key = json.dumps(state, sort_keys=True, separators=(",", ":"), allow_nan=False)
        reused = state_key in rendered_states
        if reused:
            source_frame, source_path = rendered_states[state_key]
            if source_path != output_path:
                shutil.copyfile(source_path, output_path)
            reused_frames += 1
        else:
            bpy.ops.render.render(write_still=True)
            source_frame = frame
            rendered_states[state_key] = (frame, output_path)
            renderer_evaluations += 1
        records.append({"frame": frame, "seconds": seconds, "state": state,
                        "source_frame": source_frame, "reused": reused})
    if args.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=str(args.output / (args.shot + ".blend")))
    report = {"shot": args.shot, "blender": bpy.app.version_string, "engine": scene.render.engine,
              "device": scene.cycles.device, "samples": args.samples, "denoising": args.denoise,
              "width": args.width, "height": args.height, "fps": args.fps, "duration": args.duration,
              "font": FONT or "Blender built-in font", "clock": "(frame - 1) / fps",
              "scene_kind": "authored procedural mechanism study", "elapsed_seconds": time.monotonic() - started,
              "output_frames": len(records), "renderer_evaluations": renderer_evaluations,
              "reused_frames": reused_frames, "frames": records}
    (args.output / "render-report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({"output": str(args.output), "output_frames": len(records),
                      "renderer_evaluations": renderer_evaluations, "reused_frames": reused_frames,
                      "elapsed_seconds": report["elapsed_seconds"]}))


if __name__ == "__main__":
    main()
