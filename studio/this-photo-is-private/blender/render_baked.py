"""Render the packed, already-baked scene; compatible with Blender 4.3/5.x.

No model, speech, pose or animation is regenerated here. The same packed scene
can render on a GPU host without transferring the asset archive or frames back.
"""
import bpy
import sys
import json
import time
import argparse
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--output', required=True)
parser.add_argument('--frames', default='all')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
root = Path(args.output)
root.mkdir(parents=True, exist_ok=True)
folder = root/'frames'
folder.mkdir(exist_ok=True)
scene = bpy.context.scene
rig = bpy.data.objects['RIG-rain']
scene.render.use_sequencer = False
scene.frame_set(1)
invalid = [f.data_path for f in rig.animation_data.drivers if not f.driver.is_valid]
if invalid:
    raise RuntimeError('Invalid rig drivers: '+repr(invalid))

audio = [s for s in bpy.data.sounds if s.packed_file]
if len(audio) != 1:
    raise RuntimeError('Expected one packed final soundtrack, got '+str(len(audio)))
(root/'mix.wav').write_bytes(audio[0].packed_file.data)

audit = {
    'blender_version': bpy.app.version_string,
    'source_blend': Path(bpy.data.filepath).name,
    'resolution': [scene.render.resolution_x, scene.render.resolution_y],
    'fps': scene.render.fps,
    'frame_start': scene.frame_start,
    'frame_end': scene.frame_end,
    'rig_driver_count': len(rig.animation_data.drivers),
    'invalid_drivers': invalid,
    'packed_image_count': sum(bool(im.packed_file or im.packed_files) for im in bpy.data.images),
    'packed_sound_count': len(audio),
    'scene_attribution': scene.get('attribution'),
    'rig_fix_audit': json.loads(scene.get('rig_fix_audit', '{}')),
    'poses': [],
}
for frame in [1, 37, 116, 173, 259, 291, 326, 360]:
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    names = ['FK-Head','FK-Chest','IK-Hand.R','IK-Hand.L','FK-Index1.R','MSTR-Jaw','TGT-Eyes']
    audit['poses'].append({'frame':frame,'bones':{
        n:{'location':list(rig.pose.bones[n].location),
           'rotation_euler':list(rig.pose.bones[n].rotation_euler),
           'world_head':list(rig.matrix_world @ rig.pose.bones[n].head)}
        for n in names}})

frames = range(scene.frame_start, scene.frame_end+1) if args.frames=='all' else [int(x) for x in args.frames.split(',')]
elapsed = []
for frame in frames:
    image_path = folder/f'frame-{frame:04d}.png'
    if image_path.is_file():
        continue
    scene.frame_set(frame)
    scene.render.filepath = str(image_path)
    begin = time.monotonic()
    bpy.ops.render.render(write_still=True)
    elapsed.append(time.monotonic()-begin)
    print('FRAME_DONE',frame,round(elapsed[-1],3),flush=True)
    if len(elapsed)==1:
        import gpu
        audit['gpu_renderer'] = gpu.platform.renderer_get()
        audit['gpu_vendor'] = gpu.platform.vendor_get()
audit['new_frames_rendered'] = len(elapsed)
audit['render_seconds'] = sum(elapsed)
audit['frames_present'] = len(list(folder.glob('frame-*.png')))
(root/('render-audit.json' if args.frames=='all' else 'preview-audit.json')).write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n')
print('RENDER_COMPLETE',audit['frames_present'],flush=True)
