"""Read-only evaluation of the saved Blender 4.3 film; never saves the scene."""
import bpy
import hashlib
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN = json.loads((ROOT / 'timeline.json').read_text())
CUES = json.loads((ROOT / 'lipsync/visemes.json').read_text())
CLIPS = {c['id']: c for c in CUES['clips']}
scene = bpy.context.scene
rig = bpy.data.objects['RIG-rain']
blend_path = Path(bpy.data.filepath)


def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def controls_at(line, time):
    samples = CLIPS[line['id']]['samples']
    index = (time - line['start']) * CUES['fps']
    lo = min(len(samples) - 1, max(0, int(index)))
    hi = min(len(samples) - 1, lo + 1)
    weight = max(0, min(1, index - lo))
    a, b = samples[lo]['controls'], samples[hi]['controls']
    return {key: a[key] * (1 - weight) + b[key] * weight for key in a}


def vec(value):
    return [float(v) for v in value]


def driver_state():
    drivers = rig.animation_data.drivers if rig.animation_data else ()
    return {'total': len(drivers), 'valid': sum(f.driver.is_valid for f in drivers),
            'invalid': [f.data_path for f in drivers if not f.driver.is_valid]}


blend_sha_before = sha(blend_path)
mix_path = ROOT / 'audio/mix.wav'
mix_sha = sha(mix_path)
sounds = []
for sound in bpy.data.sounds:
    packed = sound.packed_file
    packed_sha = hashlib.sha256(bytes(packed.data)).hexdigest() if packed else None
    sounds.append({'name': sound.name, 'filepath': sound.filepath,
                   'packed_bytes': packed.size if packed else 0,
                   'packed_sha256': packed_sha, 'matches_mix_wav': packed_sha == mix_sha})
strips = []
if scene.sequence_editor:
    for strip in scene.sequence_editor.sequences_all:
        if strip.type == 'SOUND':
            strips.append({'name': strip.name, 'sound': strip.sound.name,
                           'frame_start': strip.frame_start,
                           'frame_final_start': strip.frame_final_start,
                           'frame_final_end': strip.frame_final_end,
                           'frame_offset_start': strip.frame_offset_start,
                           'frame_offset_end': strip.frame_offset_end,
                           'volume': strip.volume, 'mute': strip.mute})

fps = scene.render.fps / scene.render.fps_base
visible_lines = [line for line in PLAN['lines'] if line['on_screen']]
visible_frames = {
    frame: next((line for line in visible_lines
                 if line['start'] <= (frame - 1) / fps <= line['end']), None)
    for frame in range(scene.frame_start, scene.frame_end + 1)
}
visible_frames = {frame: line for frame, line in visible_frames.items() if line}
milestones = [1, 37, 85, 121, 166, 173, 197, 227, 253, 289, 307, 337, 360]
frames = sorted(set(visible_frames) | set(milestones))
bone_names = [
    'MSTR-Pelvis', 'FK-Spine', 'FK-Chest', 'FK-Head', 'IK-Hand.L', 'IK-Hand.R',
    'DEF-Hand.L', 'DEF-Hand.R', 'FK-Index1.L', 'FK-Index1.R',
    'MSTR-Jaw', 'MSTR-Mouth', 'MSTR-UpperLip', 'MSTR-LowerLip', 'TGT-Eyes',
]
missing_bones = [name for name in bone_names if name not in rig.pose.bones]
bone_names = [name for name in bone_names if name in rig.pose.bones]
motion_samples = {name: [] for name in bone_names}
mouth_rows = []
driver_observations = []
eye_parent_values = set()

for count, frame in enumerate(frames):
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated_rig = rig.evaluated_get(depsgraph)
    state = driver_state()
    driver_observations.append({'frame': frame, **state})
    eye_parent_values.add(int(rig.pose.bones['Properties_Face']['eye_target_parents']))
    for name in bone_names:
        bone = evaluated_rig.pose.bones[name]
        matrix = evaluated_rig.matrix_world @ bone.matrix
        motion_samples[name].append({'frame': frame,
            'location': vec(bone.location), 'rotation_euler': vec(bone.rotation_euler),
            'scale': vec(bone.scale), 'world_head': vec(matrix.translation),
            'world_quaternion': vec(matrix.to_quaternion())})
    if frame in visible_frames:
        line = visible_frames[frame]
        time = (frame - 1) / fps
        controls = controls_at(line, time)
        close = controls.get('lipClose', 0)
        opened = controls.get('mouthOpen', 0) * (1 - close)
        rounded = controls.get('lipRound', 0) * (1 - close)
        dental = controls.get('lowerLipUp', 0) * (1 - close)
        bones = evaluated_rig.pose.bones
        expected = {
            'jaw_x_radians': math.radians(18) * opened,
            'mouth_z_m': .0045 * rounded,
            'mouth_scale_x': 1 - .12 * rounded,
            'upper_lip_y_m': .0020 * opened - .0015 * close + .00645 * dental,
            'lower_lip_y_m': -.0015 * opened + .0030 * close + .0046 * dental,
            'lower_lip_z_m': .0030 * rounded - .0033 * dental,
        }
        actual = {
            'jaw_x_radians': bones['MSTR-Jaw'].rotation_euler.x,
            'mouth_z_m': bones['MSTR-Mouth'].location.z,
            'mouth_scale_x': bones['MSTR-Mouth'].scale.x,
            'upper_lip_y_m': bones['MSTR-UpperLip'].location.y,
            'lower_lip_y_m': bones['MSTR-LowerLip'].location.y,
            'lower_lip_z_m': bones['MSTR-LowerLip'].location.z,
        }
        local_time = time - line['start']
        phone = next((p for p in CLIPS[line['id']]['phone_intervals']
                      if p['start'] - 1e-9 <= local_time < p['end'] - 1e-9), None)
        mouth_rows.append({'blender_frame_1based': frame, 'mp4_frame_index_0based': frame - 1,
            'time_seconds': time, 'clip_id': line['id'], 'clip_time_seconds': local_time,
            'phone': phone['phone'] if phone else None,
            'category': phone['category'] if phone else None,
            'word': phone['word'] if phone else None,
            'controls': controls, 'expected': expected, 'actual': actual,
            'absolute_errors': {key: abs(actual[key] - expected[key]) for key in expected}})
    if count % 24 == 0:
        print('AUDIT_FRAME', frame, count + 1, '/', len(frames), flush=True)

motion = {}
for name, samples in motion_samples.items():
    spans = {}
    for field in ['location', 'rotation_euler', 'scale', 'world_head']:
        spans[field] = [max(s[field][i] for s in samples) - min(s[field][i] for s in samples)
                        for i in range(3)]
    signatures = {tuple(round(x, 6) for field in ['location', 'rotation_euler', 'scale']
                        for x in sample[field]) for sample in samples}
    motion[name] = {'sampled_frames': len(samples), 'unique_local_transforms_1e6': len(signatures),
                    'axis_spans': spans, 'milestone_samples': [s for s in samples if s['frame'] in milestones]}

max_errors = {key: max(row['absolute_errors'][key] for row in mouth_rows)
              for key in mouth_rows[0]['absolute_errors']}
summary_by_clip = {}
for line in visible_lines:
    rows = [r for r in mouth_rows if r['clip_id'] == line['id']]
    summary_by_clip[line['id']] = {'text': line['text'], 'checked_frames': len(rows),
        'first_frame': rows[0]['blender_frame_1based'], 'last_frame': rows[-1]['blender_frame_1based'],
        'max_jaw_error_radians': max(r['absolute_errors']['jaw_x_radians'] for r in rows)}

clip4 = next(line for line in visible_lines if line['id'] == '04')
phone_frame_ranges = []
for phone in CLIPS['04']['phone_intervals']:
    rows = [r for r in mouth_rows if r['clip_id'] == '04' and
            phone['start'] - 1e-9 <= r['clip_time_seconds'] < phone['end'] - 1e-9]
    phone_frame_ranges.append({'phone': phone['phone'], 'word': phone['word'],
        'category': phone['category'], 'global_start': clip4['start'] + phone['start'],
        'global_end': clip4['start'] + phone['end'],
        'blender_frames_1based': [r['blender_frame_1based'] for r in rows]})

recommended = []
for category, word in [('bilabial_closure', None), ('rounded_vowel', None),
                        ('rounded_front_vowel', None), ('labiodental', None), ('open_vowel', '发')]:
    phone = next(p for p in CLIPS['04']['phone_intervals']
                 if p['category'] == category and (word is None or p['word'] == word))
    rows = [r for r in mouth_rows if r['clip_id'] == '04' and
            phone['start'] - 1e-9 <= r['clip_time_seconds'] < phone['end'] - 1e-9]
    center = (phone['start'] + phone['end']) / 2
    best = min(rows, key=lambda r: (sum(abs(r['controls'][k] - phone['controls'][k])
                                  for k in phone['controls']), abs(r['clip_time_seconds'] - center)))
    recommended.append(best)

blend_sha_after = sha(blend_path)
checks = {
    'packed_audio_byte_identical_to_mix_wav': any(s['matches_mix_wav'] for s in sounds),
    'audio_starts_at_frame_1_without_trim': any(s['frame_start'] == 1 and
        s['frame_final_start'] == 1 and s['frame_offset_start'] == 0 and not s['mute'] for s in strips),
    'fps_matches_plan': fps == PLAN['fps'],
    'all_visible_dialogue_frames_checked': len(mouth_rows) == len(visible_frames),
    'jaw_matches_expected_within_1e7_radian': max_errors['jaw_x_radians'] < 1e-7,
    'other_mouth_channels_match_within_1e6': all(v < 1e-6 for v in max_errors.values()),
    'all_515_rig_drivers_valid_on_sampled_frames': all(s['total'] == s['valid'] == 515 for s in driver_observations),
    'eye_target_parent_root_on_all_sampled_frames': eye_parent_values == {0},
    'body_hand_and_mouth_controls_change': all(motion[n]['unique_local_transforms_1e6'] > 1
        for n in ['MSTR-Pelvis', 'FK-Head', 'IK-Hand.L', 'IK-Hand.R', 'MSTR-Jaw', 'MSTR-LowerLip']),
    'source_blend_unchanged': blend_sha_before == blend_sha_after,
}
report = {
    'status': 'pass' if all(checks.values()) else 'needs_review',
    'method': 'Offline technical audit of the saved bake using Blender frame_set and evaluated pose bones; no render or audio listening.',
    'limitations': ['No auditory listening review was performed.',
        'This confirms timing-to-bone transfer, not perceptual or phonetic correctness of every authored viseme.',
        'MP4 frame indices assume the exported video preserves the 24 fps frame sequence beginning with Blender frame 1.'],
    'blender_version': bpy.app.version_string, 'source_blend': str(blend_path),
    'source_blend_sha256': blend_sha_before,
    'timeline_sha256': sha(ROOT / 'timeline.json'), 'visemes_sha256': sha(ROOT / 'lipsync/visemes.json'),
    'audio': {'mix_wav_sha256': mix_sha, 'mix_wav_bytes': mix_path.stat().st_size,
              'sounds': sounds, 'strips': strips, 'render_use_sequencer': scene.render.use_sequencer},
    'fps': fps, 'cue_fps': CUES['fps'], 'frame_start': scene.frame_start, 'frame_end': scene.frame_end,
    'all_sampled_frames': frames, 'visible_dialogue_frames_checked': len(mouth_rows),
    'checks': checks, 'per_clip': summary_by_clip, 'maximum_channel_errors': max_errors,
    'rig_drivers': {'initial_and_final': [driver_observations[0], driver_observations[-1]],
                    'invalid_on_any_sample': [s for s in driver_observations if s['invalid']]},
    'eye_target_parent_values': sorted(eye_parent_values),
    'bone_motion': motion, 'motion_metric_note': 'Constraint-driven DEF-Hand bones keep constant local channels while their evaluated world transforms move; world_head spans demonstrate this motion.', 'missing_optional_motion_bones': missing_bones,
    'clip04_phone_frames': phone_frame_ranges, 'recommended_mp4_extracts': recommended,
    'all_visible_dialogue_samples': mouth_rows,
    'asset_file_saved_or_modified': False,
}
(ROOT / 'blender/final-bake-audit.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print('FINAL_BAKE_AUDIT', json.dumps({'status': report['status'], 'checks': checks,
    'max_errors': max_errors, 'per_clip': summary_by_clip,
    'recommended': [{'frame': r['blender_frame_1based'], 'n': r['mp4_frame_index_0based'],
                      't': r['time_seconds'], 'phone': r['phone'], 'category': r['category']}
                     for r in recommended]}, ensure_ascii=False, indent=2), flush=True)
