#!/usr/bin/env python3
"""Microcosmic Bloom: source-derived colour membranes, relief and light.

Run in Blender. The input is prepare.py's local field directory. Every frame
samples its declared source time; geometry is an artistic interpretation.
"""
import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector


def arguments():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--data', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    p.add_argument('--frames', default='1:720')
    p.add_argument('--width', type=int, default=1920)
    p.add_argument('--samples', type=int, default=48)
    p.add_argument('--device', choices=['CPU', 'OPTIX', 'CUDA'], default='OPTIX')
    p.add_argument('--engine', choices=['CYCLES', 'BLENDER_EEVEE'], default='CYCLES')
    a = p.parse_args(sys.argv[sys.argv.index('--')+1:])
    a.frame_numbers = []
    for item in a.frames.split(','):
        if ':' in item:
            low, high = map(int, item.split(':'))
            a.frame_numbers.extend(range(low, high+1))
        else:
            a.frame_numbers.append(int(item))
    if min(a.frame_numbers) < 1 or max(a.frame_numbers) > 720:
        p.error('frames must be within 1..720')
    a.output.mkdir(parents=True, exist_ok=True)
    return a


def aim(obj, target=(0, 0, 0)):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z', 'Y').to_euler()


def smooth(x):
    x = max(0., min(1., x))
    return x*x*(3-2*x)


def material(name, colour, metal=.7, rough=.22, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*colour, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    p = nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*colour, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = .3
    p.inputs['Coat Roughness'].default_value = .16
    p.inputs['Emission Color'].default_value = (*colour, 1)
    p.inputs['Emission Strength'].default_value = emission
    return mat


def field_material(index):
    colours = [(0.74,.28,.025), (.025,.17,.44), (.012,.32,.42), (.012,.1,.48)]
    mat = material('Source membrane '+str(index), colours[index], .72 if index == 0 else .48, .23)
    tree = mat.node_tree
    p = tree.nodes.get('Principled BSDF')
    attr = tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'SourceColour'
    tree.links.new(attr.outputs['Color'], p.inputs['Base Color'])
    tree.links.new(attr.outputs['Alpha'], p.inputs['Alpha'])
    if index > 0:
        p.inputs['Transmission Weight'].default_value = .16
        p.inputs['IOR'].default_value = 1.32
        if 'Thin Film Thickness' in p.inputs:
            p.inputs['Thin Film Thickness'].default_value = 280 if index == 1 else 190
            p.inputs['Thin Film IOR'].default_value = 1.35
    tex = tree.nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value = 170
    tex.inputs['Detail'].default_value = 2
    bump = tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .17 if index == 0 else .09
    bump.inputs['Distance'].default_value = .014
    tree.links.new(tex.outputs['Fac'], bump.inputs['Height'])
    tree.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    return mat


def mesh_object(name, vertices, faces, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = True
    return obj


def light(name, location, energy, colour, size, target=(0,0,0), size_y=None):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy, data.color, data.shape = energy, colour, 'RECTANGLE'
    data.size, data.size_y = size, size if size_y is None else size_y
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    aim(obj, target)
    return obj


def scene_setup(args):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    sc = bpy.context.scene
    sc.render.engine = args.engine
    sc.cycles.samples = args.samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8
    sc.cycles.transparent_max_bounces = 12
    if args.device != 'CPU':
        pref = bpy.context.preferences.addons['cycles'].preferences
        pref.compute_device_type = args.device
        pref.get_devices()
        supported = [d for d in pref.devices if d.type == args.device]
        if not supported:
            raise RuntimeError('Requested GPU is unavailable: '+args.device)
        for d in pref.devices:
            d.use = d in supported
        sc.cycles.device = 'GPU'
    sc.render.resolution_x = args.width
    sc.render.resolution_y = round(args.width*9/16)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.fps = 30
    sc.render.film_transparent = False
    sc.world.color = (.005,.005,.005)
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.025,.035,.055,1)
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = .15
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = .3
    sc.render.use_persistent_data = True
    cam_data = bpy.data.cameras.new('Camera')
    cam = bpy.data.objects.new('Camera', cam_data)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    cam_data.lens = 48
    cam_data.dof.use_dof = False
    light('Large softbox', (-4,-5,6), 1700, (.76,.87,1), 5, size_y=2)
    light('Narrow reflected streak', (4,1,2), 2100, (.28,.6,1), 4, size_y=.35)
    light('Warm rim', (-3,2,-.7), 1800, (1,.43,.12), 3, size_y=.4)
    light('Top silk', (0,-1,5), 950, (1,.95,.84), 3, size_y=1)
    light('Front fill', (0,-7,.3), 380, (.68,.83,1), 5, size_y=4)
    return sc, cam


def build_fields(args):
    manifest = json.loads((args.data/'source-map.json').read_text())
    size = manifest['size']
    yy, xx = np.mgrid[-1:1:complex(size), -1:1:complex(size)]
    r = np.sqrt(xx*xx+yy*yy)
    objects = []
    for index, shot in enumerate(manifest['shots']):
        rgb = np.load(args.data/(shot['id']+'-rgb.npy'), mmap_mode='r')
        masks = np.load(args.data/(shot['id']+'-mask.npy'), mmap_mode='r')
        union = masks.max(axis=0) > .07
        faces = []
        for y in range(size-1):
            for x in range(size-1):
                if union[y:y+2,x:x+2].any():
                    if index == 2 and y % 5 == 0:
                        continue
                    k = y*size+x
                    faces.append((k,k+1,k+1+size,k+size))
        obj = mesh_object(shot['id'], np.stack([xx, np.zeros_like(xx), -yy], -1).reshape(-1,3), faces, field_material(index))
        obj.data.color_attributes.new(name='SourceColour', type='FLOAT_COLOR', domain='POINT')
        # Thin, physically lit borders belong to the same source-derived surface.
        solid = obj.modifiers.new('Membrane thickness', 'SOLIDIFY')
        solid.thickness = .009 if index != 0 else .016
        solid.offset = 0
        objects.append(dict(obj=obj, rgb=rgb, masks=masks, index=index, xx=xx, yy=yy, r=r))
    return objects


def update_field(f, frame, u):
    index, xx, yy, r = f['index'], f['xx'], f['yy'], f['r']
    mask = f['masks'][frame].astype(np.float32)
    rgb = f['rgb'][frame].astype(np.float32)
    h = np.sqrt(np.clip(1-(r/.96)**2, 0, 1))
    luma = rgb.mean(-1)
    # True pixel location and colour are stable IDs. The depth, curling and
    # lamellar separation below are authored expressive mappings, not estimates.
    x = xx * 2.7
    z = -yy * 2.7
    depth = -.55*h - .58*mask + .22*np.sin(yy*5+mask*2)*mask
    if index == 0:
        depth += .42*np.sin(xx*5-yy*2)*mask
        x += .20*mask*np.sin(yy*4)
        colour = np.stack([.72+.24*luma, .24+.40*luma, .018+.12*luma], -1)
    elif index == 1:
        depth += .65*np.sin(yy*4+xx*2)*mask
        red = np.clip((rgb[...,0]-rgb[...,2])/.3, 0, 1)
        colour = np.stack([.025+.65*red, .12+.26*(1-red)*luma, .24+.50*(1-red)*luma], -1)
    elif index == 2:
        band = np.floor(np.arange(len(xx))[:,None]/5)
        depth += .035*(band-16)*smooth(u/.7) + .48*np.sin(yy*4)*mask
        x += .16*np.sin(band*.32)*smooth(u/.7)
        colour = np.stack([.012+.08*luma, .24+.3*luma, .3+.5*luma], -1)
    else:
        depth += .60*np.sin(xx*3+yy*3)*mask
        colour = np.stack([.01+.10*luma, .09+.50*luma, .30+.55*luma], -1)
    vertices = np.stack([x, depth, z], -1).reshape(-1,3)
    alpha = np.clip((mask-.21)*3.5,0,1)
    alpha = alpha*alpha*(3-2*alpha)
    rgba = np.concatenate([colour, alpha[...,None]], -1).reshape(-1,4)
    for obj in [f['obj']]:
        obj.data.vertices.foreach_set('co', vertices.ravel())
        obj.data.color_attributes['SourceColour'].data.foreach_set('color', rgba.ravel())
        obj.data.update()
        obj.rotation_euler = (.08*math.sin(u*2), .08*math.sin(u*3), -.10+.20*u)
    return vertices, mask


def build_bubbles(args, field):
    points = np.load(args.data/'bubble-points.npy')
    result = []
    mat = material('Captured microbubbles', (.05,.20,.34), .12, .16, .04)
    p = mat.node_tree.nodes.get('Principled BSDF')
    p.inputs['Transmission Weight'].default_value = .75
    p.inputs['IOR'].default_value = 1.45
    for i, (x,y) in enumerate(points):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1)
        obj = bpy.context.object
        obj.name = 'Source bright point '+str(i)
        obj.parent = field['obj']
        obj.data.materials.append(mat)
        for face in obj.data.polygons:
            face.use_smooth = True
        result.append((obj, int(x), int(y)))
    return result


def main():
    args = arguments()
    sc, cam = scene_setup(args)
    fields = build_fields(args)
    bubbles = build_bubbles(args, fields[-1])
    contract = {'renderer': bpy.app.version_string, 'engine': args.engine, 'device': args.device,
                'width': args.width, 'height': sc.render.resolution_y, 'fps': 30,
                'frames': args.frame_numbers, 'cycles_samples': args.samples,
                'scene_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                'source_map': json.loads((args.data/'source-map.json').read_text())}
    (args.output/'render.json').write_text(json.dumps(contract, indent=2)+'\n')
    for frame_number in args.frame_numbers:
        t = (frame_number-1)/30
        index = min(3, int(t//6))
        bpy.data.lights['Warm rim'].color = [(1,.43,.12),(.5,.24,.65),(.2,.7,1),(.12,.45,1)][index]
        local = min(179, (frame_number-1)%180)
        u = local/179
        for f in fields:
            for obj in [f['obj']]:
                obj.hide_render = f['index'] != index
        vertices, mask = update_field(fields[index], local, u)
        for obj,x,y in bubbles:
            obj.hide_render = index != 3
            if index == 3:
                pos = vertices[y*len(mask)+x]
                obj.location = (pos[0],pos[1]-.08,pos[2])
                growth = float(mask[y,x])
                size = .13*smooth((growth-.15)/.7)
                obj.hide_render = size < .003
                obj.scale = (size, size, size)
        angle = (-.22 + .54*u) if index != 2 else (.36-.66*u)
        radius = 14.0 - 1.6*math.sin(math.pi*u)
        cam.location = (math.sin(angle)*radius, -math.cos(angle)*radius, .5+.6*math.sin(u*math.pi))
        aim(cam, (.65 if index in [0,3] else .2, -.35, 0))
        sc.frame_set(frame_number)
        sc.render.filepath = str(args.output/f'{frame_number:04d}.png')
        bpy.ops.render.render(write_still=True)
        print(json.dumps({'frame':frame_number, 'shot':index, 'source_progress':u}), flush=True)


if __name__ == '__main__':
    main()
