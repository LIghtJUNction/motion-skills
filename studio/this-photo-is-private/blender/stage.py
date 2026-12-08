"""A small photographic stage around the authored Rain character.

Run inside Blender. The character remains the original deforming mesh and rig.
"""
import bpy
from mathutils import Vector


def material(name, color, roughness=.7):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = roughness
    return m


def look_at(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def area(name, location, target, energy, size, color):
    d = bpy.data.lights.new(name, 'AREA')
    d.energy, d.shape, d.size, d.color = energy, 'DISK', size, color
    # One broad key owns the visible shadows; fill/rim lights shape the face.
    d.use_shadow = name == 'Large warm key'
    d.use_shadow_jitter = False
    d.shadow_filter_radius = 3.0
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    o.location = location
    look_at(o, target)
    return o


def lightweight_character_materials():
    """Keep the artist's albedo maps with a small, predictable surface shader.

    The source shader networks target a GPU production workflow. These adapted
    shaders preserve the painted inputs without compiling those heavy networks
    on a software renderer. Geometry, UVs, weights and corrective shapes stay.
    """
    texture_map = {
        'MAT-rain.body': 'TEX-rain_body_diffuse.1001.png',
        'MAT-rain.hands': 'TEX-rain_hands_diffuse.png',
        'MAT-rain.hair': 'TEX-rain_hair_diffuse.png',
        'MAT-rain.eyes': 'TEX-rain_eyes.png.000',
        'MAT-rain.jeans': 'TEX-rain_jeans_diffuse.png',
    }
    for m in bpy.data.materials:
        if not m.name.startswith('MAT-rain.'):
            continue
        base = tuple(m.diffuse_color)
        m.use_nodes = True
        m.node_tree.nodes.clear()
        out = m.node_tree.nodes.new('ShaderNodeOutputMaterial')
        shader = m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
        shader.inputs['Base Color'].default_value = base
        shader.inputs['Roughness'].default_value = .58
        shader.inputs['Specular IOR Level'].default_value = .32
        m.node_tree.links.new(shader.outputs['BSDF'], out.inputs['Surface'])
        if m.name in texture_map:
            im = bpy.data.images.get(texture_map[m.name])
            if im and im.size[0]:
                tex = m.node_tree.nodes.new('ShaderNodeTexImage')
                tex.image = im
                m.node_tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
        if m.name in {'MAT-rain.body', 'MAT-rain.hands'}:
            shader.inputs['Roughness'].default_value = .48
            shader.inputs['Subsurface Weight'].default_value = .055
            shader.inputs['Subsurface Radius'].default_value = (1, .4, .2)
            shader.inputs['Subsurface Scale'].default_value = .04
        elif m.name == 'MAT-rain.hair':
            shader.inputs['Roughness'].default_value = .66
            shader.inputs['Specular IOR Level'].default_value = .16
            shader.inputs['Coat Weight'].default_value = 0
        elif m.name == 'MAT-rain.eyes':
            shader.inputs['Roughness'].default_value = .2
            shader.inputs['Coat Weight'].default_value = .4
        elif m.name == 'MAT-rain.top':
            shader.inputs['Base Color'].default_value = (.78, .76, .70, 1)
            shader.inputs['Roughness'].default_value = .84
        elif m.name == 'MAT-rain.teeth':
            shader.inputs['Base Color'].default_value = (.82, .82, .77, 1)
            shader.inputs['Roughness'].default_value = .3
        elif m.name == 'MAT-rain.eyedot':
            shader.inputs['Emission Color'].default_value = (1, 1, 1, 1)
            shader.inputs['Emission Strength'].default_value = .65
    # The opaque eye already has its iris and pupil. A second refractive shell
    # is unnecessary for this graphic treatment and far costlier in software.
    cornea = bpy.data.objects.get('GEO-rain-eye_cornea')
    if cornea:
        cornea.driver_remove('hide_render')
        cornea.hide_render = True


def setup_scene(width=960, height=1280, samples=12, subdivision=1):
    s = bpy.context.scene
    # The source carries production-size UDIM maps. Limit their in-memory render
    # copy to the resolution visible in this portrait, preserving original files.
    enum = bpy.context.preferences.system.bl_rna.properties['gl_texture_limit'].enum_items.keys()
    if 'CLAMP_1024' in enum:
        bpy.context.preferences.system.gl_texture_limit = 'CLAMP_1024'
    for im in bpy.data.images:
        if im.source not in {'FILE', 'TILED'}:
            continue
        w, h = im.size
        if w > 1024 or h > 1024:
            factor = 1024 / max(w, h)
            for tile in range(len(im.tiles) if im.source == 'TILED' else 1):
                im.scale(max(1, round(w*factor)), max(1, round(h*factor)), tile_index=tile)
    lightweight_character_materials()
    for obj in list(bpy.data.objects):
        if obj.type in {'CAMERA', 'LIGHT'}:
            bpy.data.objects.remove(obj, do_unlink=True)
        elif obj.name.startswith('WGT-'):
            obj.hide_render = True
    s.render.engine = 'BLENDER_EEVEE_NEXT'
    s.render.resolution_x, s.render.resolution_y = width, height
    s.render.resolution_percentage = 100
    s.render.film_transparent = False
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGB'
    s.render.image_settings.color_depth = '8'
    s.render.use_file_extension = True
    s.render.use_persistent_data = True
    s.render.use_simplify = True
    s.render.simplify_subdivision_render = subdivision
    s.eevee.taa_render_samples = samples
    s.eevee.use_raytracing = False
    s.eevee.use_fast_gi = False
    if '256' in s.eevee.bl_rna.properties['shadow_pool_size'].enum_items.keys():
        s.eevee.shadow_pool_size = '256'
    s.eevee.ray_tracing_options.trace_max_roughness = .05
    s.render.fps = 24
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = .25
    s.world = bpy.data.worlds.new('Soft studio atmosphere')
    s.world.use_nodes = True
    bg = s.world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (.73, .79, .85, 1)
    bg.inputs['Strength'].default_value = .22

    # A continuous cyclorama: the curved floor/wall seam never cuts the actor.
    profile = [(-5, 0), (.55, 0), (.75, .025), (.93, .10),
               (1.08, .25), (1.18, .43), (1.22, .65), (1.22, 4)]
    vertices = [(x, y, z - .006) for x in [-5, 5] for y, z in profile]
    n = len(profile)
    faces = [(i, i+1, i+1+n, i+n) for i in range(n-1)]
    mesh = bpy.data.meshes.new('Cyclorama mesh')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new('Quiet sage photographic backdrop', mesh)
    s.collection.objects.link(obj)
    mesh.materials.append(material('Backdrop sage', (.34, .49, .46), .88))
    for poly in mesh.polygons:
        poly.use_smooth = True
    sub = obj.modifiers.new('Backdrop curve', 'SUBSURF')
    sub.levels = 2
    sub.render_levels = 2

    area('Large warm key', (-2.4, -3.3, 4.0), (0, 0, 1.1), 400, 3.2, (1, .86, .73))
    area('Soft cool fill', (2.4, -1.5, 2.4), (0, 0, 1.25), 220, 3.0, (.78, .87, 1))
    area('Hair rim', (1.0, .9, 3.1), (0, 0, 1.25), 370, 2.2, (1, .84, .66))
    area('Eye catchlight', (-.5, -2.0, 2.3), (0, 0, 1.4), 25, .7, (1, 1, 1))

    camdata = bpy.data.cameras.new('Portrait camera')
    camera = bpy.data.objects.new('Portrait camera', camdata)
    s.collection.objects.link(camera)
    camera.location = (0, -3.15, 1.4)
    camdata.lens = 82
    camdata.sensor_width = 36
    camdata.sensor_fit = 'HORIZONTAL'
    camdata.clip_start = .03
    look_at(camera, (0, -.02, 1.08))
    s.camera = camera
    s.render.film_transparent = False

    rig = bpy.data.objects['RIG-rain']
    props = rig.pose.bones.get('Properties_Character_Rain')
    if props:
        props['Scarf'] = False
    bpy.context.view_layer.update()
    return s, rig, camera


def provisional_relaxed_pose(rig):
    """A temporary standing pose for material checks, replaced by body.py."""
    props = rig.pose.bones['Properties_IKFK']
    props['ik_spine'] = 0
    props['ik_fingers_left'] = 0
    props['ik_fingers_right'] = 0
    for side, sign in [('L', 1), ('R', -1)]:
        b = rig.pose.bones[f'IK-Hand_Parent.{side}']
        rest = b.bone.matrix_local
        rdir = rest.to_3x3() @ Vector((0, 1, 0))
        q = rdir.rotation_difference(Vector((sign*.12, -.08, -1)).normalized()) @ rest.to_quaternion()
        mat = q.to_matrix().to_4x4()
        mat.translation = (sign*.215, -.035, .895)
        b.matrix = mat
        p = rig.pose.bones[f'IK-Pole-Forearm.{side}']
        pm = p.matrix.copy()
        pm.translation = (sign*.56, -.09, 1.12)
        p.matrix = pm
    bpy.context.view_layer.update()
