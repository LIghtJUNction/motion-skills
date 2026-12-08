#!/usr/bin/env python3
"""Render the authored macro study with Blender, then encode a silent MP4."""
import argparse
import ast
import json
from pathlib import Path
import shutil
import subprocess
import time


def read_timeline(scene):
    for node in ast.parse(scene.read_text()).body:
        if isinstance(node, ast.Assign) and any(
            isinstance(target, ast.Name) and target.id == 'TIMELINE'
            for target in node.targets
        ):
            return ast.literal_eval(node.value)
    raise ValueError('The scene must declare a literal TIMELINE.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', default='dist/macro-droplet')
    parser.add_argument('--width', type=int, default=720)
    parser.add_argument('--height', type=int, default=1280)
    parser.add_argument('--samples', type=int, default=16)
    parser.add_argument('--device', choices=['auto', 'cpu', 'cuda', 'optix'], default='auto')
    parser.add_argument('--no-denoise', action='store_true')
    args = parser.parse_args()
    if min(args.width, args.height, args.samples) <= 0 or args.width % 2 or args.height % 2:
        parser.error('Use positive sample count and positive even image dimensions.')
    for executable in ('blender', 'ffmpeg', 'ffprobe'):
        if not shutil.which(executable):
            parser.error(f'{executable} is required.')
    scene = Path(__file__).with_name('scene.py')
    clock = read_timeline(scene)
    fps, duration = clock['fps'], clock['duration']
    count = round(duration * fps)
    out = Path(args.output).resolve()
    frames = out / 'frames'
    frames.mkdir(parents=True, exist_ok=True)
    if any(frames.iterdir()):
        parser.error('Choose a fresh output directory; existing frames are preserved.')
    video = out / 'macro-droplet-study.mp4'
    plan = {
        'schema_version': 1,
        'video': {'width': args.width, 'height': args.height, 'fps': fps,
                  'duration': duration, 'audio': 'forbidden', 'codec': 'h264',
                  'pixel_format': 'yuv420p'},
        'shots': [{'id': 'observed-contact', 'start': 0, 'end': duration,
                   'purpose': 'Observe a local input followed by a persistent folded pigment structure.',
                   'focal_subject': 'A grounded droplet and the pigment entering at the capillary tip.',
                   'camera_reason': 'A fixed oblique view keeps contact and the evolving interior in the same frame.'}],
        'events': [{'id': key, 'at': clock[key], 'kind': key}
                   for key in ('needle_enter', 'contact', 'release', 'withdrawn', 'growth_end')],
        'sound_cues': [], 'text': [],
    }
    (out / 'plan.json').write_text(json.dumps(plan, indent=2) + '\n')
    started = time.monotonic()
    status = {'state': 'rendering', 'frames': count, 'fps': fps,
              'width': args.width, 'height': args.height, 'samples': args.samples,
              'evidence': 'Authored material approximation, not a calibrated fluid or chemical simulation.'}
    status_path = out / 'render-status.json'
    status_path.write_text(json.dumps(status, indent=2) + '\n')
    try:
        command = ['blender', '-b', '-t', '8', '--python', str(scene), '--',
                   '--output', str(frames / 'frame-{frame}.png'),
                   '--start', '1', '--end', str(count),
                   '--width', str(args.width), '--height', str(args.height),
                   '--samples', str(args.samples), '--device', args.device]
        if not args.no_denoise:
            command.append('--denoise')
        subprocess.run(command, check=True)
        status['state'] = 'encoding'
        status_path.write_text(json.dumps(status, indent=2) + '\n')
        subprocess.run([
            'ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-start_number', '1',
            '-i', str(frames / 'frame-%04d.png'), '-an', '-frames:v', str(count),
            '-vf', 'scale=out_color_matrix=bt709', '-c:v', 'libx264',
            '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p',
            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-movflags', '+faststart', str(video),
        ], check=True)
        probe = json.loads(subprocess.check_output([
            'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(video)
        ], text=True))
        picture = next(stream for stream in probe['streams'] if stream['codec_type'] == 'video')
        if int(picture['nb_frames']) != count or abs(float(picture['duration']) - duration) > 1 / fps:
            raise RuntimeError('Encoded timing differs from the scene timeline.')
        status.update(state='complete', seconds=round(time.monotonic() - started, 2),
                      file=str(video), bytes=video.stat().st_size)
    except Exception as error:
        status.update(state='failed', error=str(error))
        raise
    finally:
        status_path.write_text(json.dumps(status, indent=2) + '\n')
    print(json.dumps(status, indent=2), flush=True)


if __name__ == '__main__':
    main()
