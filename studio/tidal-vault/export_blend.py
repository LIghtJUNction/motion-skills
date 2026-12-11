"""Turn the manta mesh samples into a self-contained Blender 4.3 model study.

blender -b --factory-startup --python-exit-code 1 -P export_blend.py -- manta.bin model.blend
"""
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

FPS = 24
PERIOD = FPS * 4
PAINT = "Bioluminescence"


def samples(path):
    with path.open("rb") as src:
        vertices, faces, count = map(int, np.fromfile(src, "<u4", 3))
        expected = 12 + 12 * vertices * (1 + count) + 16 * faces
        if path.stat().st_size != expected or min(vertices, faces, count) < 3:
            raise ValueError("Incomplete manta sample file")
        color = np.fromfile(src, "<f4", vertices * 3).reshape(-1, 3)
        triangles = np.fromfile(src, "<u4", faces * 3).reshape(-1, 3)
        slots = np.fromfile(src, "<u4", faces)
        xyz = np.fromfile(src, "<f4").reshape(count, vertices, 3)
    if triangles.max() >= vertices or slots.max() >= 5:
        raise ValueError("Invalid vertex or material index")
    if not (np.isfinite(xyz).all() and np.isfinite(color).all()):
        raise ValueError("Non-finite positions or radiance")
    poses = xyz[:, :, [0, 2, 1]].copy()
    # Each grid in the sample stream occupies a contiguous range of vertices
    # and faces. Orient each sheet after changing handedness. The open ends
    # of a tube can fool an automatic normal pass at its thinnest tip.
    end = np.maximum.accumulate(triangles.max(axis=1))
    splits = np.flatnonzero(end[:-1] < triangles[1:].min(axis=1)) + 1
    for island in np.split(triangles, splits):
        points = poses[0, island].astype(np.float64)
        points -= points.mean(axis=(0, 1))
        a, b, c = points.transpose(1, 0, 2)
        if (np.cross(b, c) * a).sum() < 0:
            island[:] = island[:, ::-1]
    # Grid poles (eyes, tail beads and dorsal tip) occupy consecutive
    # vertices. Weld only within an island and only across the full cycle.
    keep = np.r_[True, np.any(np.abs(np.diff(poses, axis=1)) > 1e-6, axis=(0, 2))]
    keep[triangles[splits].min(axis=1)] = True
    remapped = (keep.cumsum() - 1)[triangles]
    a, b, c = remapped.T
    valid = (a != b) & (b != c) & (a != c)
    print(f"{keep.sum():,} vertices, {valid.sum():,} faces, {count} phases",
          "material counts", np.bincount(slots[valid]))
    return color[keep], remapped[valid], slots[valid], poses[:, keep].copy()


def material(name, color, metallic, roughness, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1)
    shader = mat.node_tree.nodes["Principled BSDF"]
    for key, value in [("Base Color", mat.diffuse_color), ("Metallic", metallic),
                       ("Roughness", roughness), ("Coat Weight", 0.24),
                       ("Emission Color", mat.diffuse_color), ("Emission Strength", glow)]:
        shader.inputs[key].default_value = value
    return mat


def skin():
    mat = material("01  •  Pelagic nacre", (0.02, 0.1, 0.19), 0.25, 0.33, 0.9)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes["Principled BSDF"]
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = PAINT
    paint.location = -820, 250
    links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    excess = nodes.new("ShaderNodeVectorMath")
    excess.operation = "SUBTRACT"
    excess.inputs[1].default_value = (0.22, 0.22, 0.22)
    excess.location = -600, -40
    links.new(paint.outputs["Color"], excess.inputs[0])
    bright = nodes.new("ShaderNodeVectorMath")
    bright.operation = "MAXIMUM"
    bright.location = -390, -40
    links.new(excess.outputs[0], bright.inputs[0])
    links.new(bright.outputs[0], shader.inputs["Emission Color"])
    return mat


def paint_vertices(mesh, rgba):
    paint = mesh.color_attributes.new(name=PAINT, type="FLOAT_COLOR", domain="POINT")
    paint.data.foreach_set("color", rgba.ravel())
    mesh.color_attributes.active_color = paint


def model(group, colors, faces, slots, frames):
    mesh = bpy.data.meshes.new("Manta  /  sampled surface")
    mesh.from_pydata(frames[0].tolist(), [], faces.tolist())
    hero = bpy.data.objects.new("Manta  /  4 s loop", mesh)
    group.objects.link(hero)
    for mat in [
        skin(),
        material("02  •  Gold", (1, 0.54, 0.12), 0.89, 0.21, 0.12),
        material("03  •  Phosphor", (0.12, 0.84, 1), 0.12, 0.29, 3),
        material("04  •  Obsidian", (0.006, 0.016, 0.028), 0.14, 0.18),
        material("05  •  Iris", (0.16, 0.87, 1), 0.36, 0.12, 1.7),
    ]:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index", slots.astype(np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    # Show the five surfaces even in the default solid viewport.
    rgba = np.ones((len(colors), 4), dtype=np.float32)
    rgba[:, :3] = colors
    for i, mat in enumerate(mesh.materials):
        if i:
            rgba[faces[slots == i]] = mat.diffuse_color[:]
    paint_vertices(mesh, rgba)
    mesh.update()
    if mesh.validate():
        raise ValueError("Input mesh required repairs")

    # Guard samples supply matching Catmull-Rom tangents on both sides of the seam.
    hero.shape_key_add(name="Pre-roll", from_mix=False)
    keys = mesh.shape_keys
    keys.use_relative = False
    keys.key_blocks[0].data.foreach_set("co", frames[-1].ravel())
    for i in range(len(frames) + 2):
        label = f"Phase {i:02d}" if i < len(frames) else ("Loop start", "Post-roll")[i-len(frames)]
        key = hero.shape_key_add(name=label, from_mix=False)
        key.data.foreach_set("co", frames[i % len(frames)].ravel())
        key.interpolation = "KEY_CATMULL_ROM"
    for t, index in [(1, 1), (1 + PERIOD, len(frames) + 1)]:
        keys.eval_time = keys.key_blocks[index].frame
        keys.keyframe_insert("eval_time", frame=t)
    action = keys.animation_data.action
    action.name = "Wing cycle  /  96 frames"
    curve = action.fcurves[0]
    for point in curve.keyframe_points:
        point.interpolation = "LINEAR"
    curve.modifiers.new("CYCLES")
    return hero


def look(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def studio(scene, group, floor):
    scene.world = bpy.data.worlds.new("Midnight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.013, 0.035, 0.081, 1)
    lens = bpy.data.cameras.new("Portrait")
    camera = bpy.data.objects.new("Camera  /  Three-quarter", lens)
    group.objects.link(camera)
    camera.location = (7.65, 19.51, 16.35)
    look(camera, (0, -1.5, -0.5))
    lens.lens = 44.8
    lens.shift_x, lens.shift_y = -0.0367, 0.0433
    scene.camera = camera
    for name, xyz, rgb, power, size in [
        ("Softbox", (-5, 6, 11), (0.75, 0.92, 1), 800, 9),
        ("Amber rim", (-6, -10, 4), (1, 0.48, 0.15), 1550, 6),
        ("Blue rim", (7, -4, 6), (0.2, 0.69, 1), 1250, 5),
        ("Fill", (1, 9, -2), (0.31, 0.82, 1), 450, 7),
    ]:
        lamp = bpy.data.lights.new(name, "AREA")
        lamp.color, lamp.energy, lamp.size = rgb, power, size
        obj = bpy.data.objects.new(name, lamp)
        group.objects.link(obj)
        obj.location = xyz
        look(obj, (0, 0, 0))

    bpy.ops.mesh.primitive_plane_add(size=350, location=(0, 0, floor))
    water = bpy.context.object
    water.name = "Still water"
    mat = material("Deep water", (0.004, 0.014, 0.027), 0.08, 0.4)
    water.data.materials.append(mat)
    mat.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0
    mat.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.12
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    coords = nodes.new("ShaderNodeTexCoord")
    coords.location = (-970, 120)
    noise = nodes.new("ShaderNodeTexNoise")
    noise.location = (-750, 120)
    noise.inputs["Scale"].default_value = 1.7
    noise.inputs["Detail"].default_value = 3
    bump = nodes.new("ShaderNodeBump")
    bump.location = (-450, 20)
    bump.inputs["Strength"].default_value = 0.32
    bump.inputs["Distance"].default_value = 0.09
    links.new(coords.outputs["Object"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], nodes["Principled BSDF"].inputs["Normal"])

    bpy.ops.mesh.primitive_torus_add(major_radius=6.8, minor_radius=0.025,
                                    major_segments=300, minor_segments=8,
                                    location=(0, -0.7, floor + 0.2))
    halo = bpy.context.object
    halo.name = "Light well"
    halo.data.materials.append(material("Aureole", (1, 0.48, 0.13), 0.5, 0.24, 2.6))
    for obj in [halo, water]:
        swatch = np.array(obj.active_material.diffuse_color, np.float32)
        paint_vertices(obj.data, np.tile(swatch, (len(obj.data.vertices), 1)))
        for owner in list(obj.users_collection):
            owner.objects.unlink(obj)
        group.objects.link(obj)


def main(source, destination):
    colors, faces, slots, frames = samples(source)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Tidal Vault  /  Manta study"
    scene.frame_start, scene.frame_end = 1, PERIOD
    scene.render.fps = FPS
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.resolution_percentage = 100
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 64
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = False
    scene.cycles.use_preview_denoising = False
    scene.cycles.sample_clamp_indirect = 5
    scene.view_settings.look = "AgX - Medium High Contrast"
    hero_group = bpy.data.collections.new("01  /  Manta")
    stage = bpy.data.collections.new("02  /  Studio")
    scene.collection.children.link(hero_group)
    scene.collection.children.link(stage)
    hero = model(hero_group, colors, faces, slots, frames)
    studio(scene, stage, float(frames[:, :, 2].min()) - 1.6)
    scene.frame_set(38)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = hero
    hero.select_set(True)
    for screen in bpy.data.screens:
        if screen.name != "Layout":
            continue
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.region_3d.view_perspective = "CAMERA"
                view.region_3d.view_distance = 21
                view.region_3d.view_camera_zoom = 16
                view.overlay.show_overlays = False
                view.shading.color_type = "VERTEX"
                view.shading.light = "STUDIO"
    bpy.ops.wm.save_as_mainfile(filepath=str(destination.resolve()), compress=True)


if __name__ == "__main__":
    main(*(Path(name) for name in sys.argv[sys.argv.index("--") + 1:]))
