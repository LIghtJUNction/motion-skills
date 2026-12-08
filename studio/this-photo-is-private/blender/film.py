"""Build and render a continuous, skinned character performance.

blender -b <original Rain blend> --disable-autoexec --python blender/film.py -- --preview 1.5,7.17
blender -b <original Rain blend> --disable-autoexec --python blender/film.py -- --bake
"""
import bpy
import sys
import json
import argparse
from pathlib import Path
from math import sin, pi
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).parent))
from stage import setup_scene, look_at
from body import apply_body, CONTROL_BONES as BODY_BONES
from face import apply_face, CONTROL_BONES as FACE_BONES
from rig_fixes import apply_known_rig_fixes

PLAN = json.loads((ROOT / 'timeline.json').read_text())
CUES = json.loads((ROOT / 'lipsync/visemes.json').read_text())
CLIPS = {clip['id']: clip for clip in CUES['clips']}


def smooth(x):
    x = max(0, min(1, x))
    return x*x*(3-2*x)


def curve(t, points):
    if t <= points[0][0]:
        return points[0][1]
    for (ta, a), (tb, b) in zip(points, points[1:]):
        if t <= tb:
            return a+(b-a)*smooth((t-ta)/(tb-ta))
    return points[-1][1]


def speech_controls(t):
    for line in PLAN['lines']:
        if not line['on_screen'] or not line['start'] <= t <= line['end']:
            continue
        samples = CLIPS[line['id']]['samples']
        index = (t-line['start']) * CUES['fps']
        lo = min(len(samples)-1, max(0, int(index)))
        hi = min(len(samples)-1, lo+1)
        u = max(0, min(1, index-lo))
        a, b = samples[lo]['controls'], samples[hi]['controls']
        return {key: a[key]*(1-u)+b[key]*u for key in a}
    return {}


def expression(t):
    smile = curve(t, [(0,.2),(.8,.5),(2.6,.5),(3.6,.82),(5.9,.8),
        (6.5,.05),(7.5,0),(8.4,.12),(9.4,.36),(11,.5),(12.7,.58),(15,.7)])
    blink = 0
    # The deliberate lack of blinks during the countdown is part of the joke.
    for center in [.38, 3.02, 9.02, 11.28, 14.18]:
        blink = max(blink, max(0, 1-abs(t-center)/.09))
    sneeze = curve(t, [(0,0),(6.3,0),(6.67,.35),(6.92,.65),
        (7.12,1),(7.66,1),(8.12,.18),(8.4,0),(15,0)])
    bl = max(blink, sneeze)
    br = max(blink, curve(t, [(0,0),(6.3,0),(6.67,.35),(6.92,.65),
        (7.12,1),(7.66,1),(8.0,.85),(8.28,.15),(8.5,0),(15,0)]))
    brow = curve(t, [(0,.08),(1.2,.15),(2.8,.02),(3.6,.16),(5.9,.2),
        (6.7,-.22),(7.25,-.35),(8.35,.26),(9.4,.18),(11,.08),(15,.03)])
    return smile, (bl, br), (brow, brow*.85)


def pose(scene, rig, camera, t):
    apply_body(rig, t)
    smile, blink, brow = expression(t)
    controls = speech_controls(t)
    if not controls:
        # A held posing smile is not driven by the off-camera speech.
        grin = curve(t,[(0,0),(2.85,0),(3.45,1),(5.95,1),(6.35,0),
            (12.8,0),(13.8,.5),(15,.5)])
        controls = {'mouthOpen':.10*grin,'lipSpread':.34*grin}
    apply_face(rig, controls, smile=smile, blink=blink, brow=brow)
    # The camera keeps shoulders and hands readable, then moves closer to the
    # embarrassed appeal. Body performance remains present through the shot.
    camera.data.lens = curve(t, [(0,140),(.75,144),(2.8,144),(3.5,116),
        (6.3,116),(7.4,116),(8.5,138),(9.4,152),(11,152),(12,133),(15,138)])
    camera.location = (curve(t,[(0,0),(3.6,.025),(8.5,-.025),(12,0),(15,.02)]),
        curve(t,[(0,-3.15),(10.8,-3.15),(12.6,-2.95),(15,-2.95)]), 1.40)
    target_z = curve(t,[(0,1.27),(3.5,1.22),(6.8,1.22),(7.25,1.13),
        (8.4,1.27),(9.4,1.32),(11.2,1.32),(12.6,1.29),(15,1.30)])
    look_at(camera, (0, -.05, target_z-.065))
    # Aim the actual eye-target control at the photographer, with one shy glance.
    eye = rig.pose.bones['TGT-Eyes']
    # A stable rest orientation avoids accumulating the constrained parent
    # rotation when the same time is evaluated repeatedly during a bake.
    mat = eye.bone.matrix_local.copy()
    glance = curve(t,[(0,0),(7.8,0),(8.5,.16),(9.3,.03),(10.1,0),(15,0)])
    mat.translation = rig.matrix_world.inverted() @ (camera.location + Vector((glance, 0, .02)))
    eye.matrix = mat
    bpy.context.view_layer.update()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--preview', help='comma-separated times in seconds')
    parser.add_argument('--bake', action='store_true')
    parser.add_argument('--render', action='store_true')
    parser.add_argument('--width', type=int, default=PLAN['width'])
    parser.add_argument('--height', type=int, default=PLAN['height'])
    parser.add_argument('--samples', type=int, default=12)
    parser.add_argument('--subdivision', type=int, default=1)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    scene, rig, camera = setup_scene(args.width, args.height, args.samples, args.subdivision)
    fixes = apply_known_rig_fixes(rig)
    if fixes['after']['invalid_paths']:
        raise RuntimeError('Rig contains invalid drivers: '+repr(fixes['after']['invalid_paths']))
    rig.pose.bones['Properties_Face']['eye_target_parents'] = 0
    bpy.context.view_layer.update()
    scene.render.fps = PLAN['fps']
    scene.frame_start = 1
    scene.frame_end = round(PLAN['duration']*PLAN['fps'])
    # Preserve all 515 rig drivers and all corrective actions referenced by
    # constraints. animation_data_clear() would silently destroy the binding.
    if rig.animation_data:
        rig.animation_data.action = None
    if args.preview:
        folder = ROOT/'previews'
        folder.mkdir(exist_ok=True)
        for t in map(float, args.preview.split(',')):
            scene.frame_set(1+round(t*PLAN['fps']))
            pose(scene, rig, camera, t)
            scene.render.filepath = str(folder/f'film-{t:.3f}.png')
            bpy.ops.render.render(write_still=True)
            print(f'PREVIEW {t:.3f}', flush=True)
    if args.bake or args.render:
        bones = list(dict.fromkeys(list(BODY_BONES)+list(FACE_BONES)+['TGT-Eyes']))
        rig.animation_data_create()
        rig.animation_data.action = bpy.data.actions.new('ThisPhotoIsPrivate_Performance')
        for frame in range(scene.frame_start, scene.frame_end+1):
            scene.frame_set(frame)
            t = (frame-1)/PLAN['fps']
            pose(scene, rig, camera, t)
            for name in bones:
                bone = rig.pose.bones[name]
                for prop in ('location','rotation_euler','scale'):
                    bone.keyframe_insert(prop, frame=frame, group=name)
            for prop in ('location','rotation_euler'):
                camera.keyframe_insert(prop, frame=frame)
            camera.data.keyframe_insert('lens', frame=frame)
            if frame%48 == 1:
                print(f'BAKED {frame}/{scene.frame_end}', flush=True)
        for action in [rig.animation_data.action, camera.animation_data.action, camera.data.animation_data.action]:
            for fcurve in action.fcurves:
                for key in fcurve.keyframe_points:
                    key.interpolation = 'LINEAR'
        scene['attribution'] = 'Rain Rig (CC) Blender Foundation | studio.blender.org | CC BY 4.0'
        scene['adaptation'] = 'Original body acting, aligned Chinese speech, facial controls, portrait stage and adapted surface shaders for this film.'
        scene['duration_seconds'] = PLAN['duration']
        scene['source_asset'] = 'Rain v3.3 archive, rain_v3.2.blend'
        scene['rig_fix_audit'] = json.dumps(fixes, ensure_ascii=False)
        scene.frame_set(1)
        editor = scene.sequence_editor_create()
        editor.sequences.new_sound('Dialogue, music and effects', str(ROOT/'audio/mix.wav'), channel=1, frame_start=1)
        scene.render.use_sequencer = False
        bpy.ops.file.pack_all()
        scene['packed_media'] = True
        output = ROOT/'this-photo-is-private.blend'
        bpy.ops.wm.save_as_mainfile(filepath=str(output))
        print('SAVED', output, flush=True)
        if args.render:
            directory = ROOT/'frames'
            directory.mkdir(exist_ok=True)
            scene.render.filepath = str(directory/'frame-')
            bpy.ops.render.render(animation=True)


main()
