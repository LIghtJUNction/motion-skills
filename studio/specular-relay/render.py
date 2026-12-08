#!/usr/bin/env python3
"""Render Specular Relay with native Cycles, then encode its film and GIF excerpt."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess

HERE = Path(__file__).resolve().parent
SRGB_TO_VIDEO = 'format=gbrpf32le,zscale=pin=bt709:tin=iec61966-2-1:min=gbr:rin=full:p=bt709:t=bt709:m=bt709:r=limited,format=yuv420p'


def run(command):
    subprocess.run([str(value) for value in command], check=True)


def png_size(path):
    with path.open('rb') as stream:
        header = stream.read(24)
        stream.seek(-12, 2)
        tail = stream.read(12)
    if header[:8] != b'\x89PNG\r\n\x1a\n' or header[12:16] != b'IHDR' or tail[4:8] != b'IEND':
        raise RuntimeError(f'Incomplete PNG: {path}')
    return struct.unpack('>II', header[16:24])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--samples', type=int, default=64)
    parser.add_argument('--device', choices=['OPTIX', 'CUDA', 'CPU'], default='OPTIX')
    parser.add_argument('--gif-start', type=float, default=8.5)
    parser.add_argument('--gif-duration', type=float, default=8)
    args = parser.parse_args()
    if args.samples <= 0 or args.gif_start < 0 or args.gif_duration <= 0:
        parser.error('Samples and preview duration must be positive; preview start must be nonnegative.')
    output = args.output.resolve()
    frames = output / 'frames'
    frames.mkdir(parents=True, exist_ok=True)
    plan_path = HERE / 'plan.json'
    video = json.loads(plan_path.read_text())['video']
    total = round(video['duration'] * video['fps'])
    if args.gif_start + args.gif_duration > video['duration']:
        parser.error('The preview excerpt extends beyond the film.')
    version = subprocess.check_output(['blender', '--version'], text=True).splitlines()[0]
    contract = {
        'blender': version, 'engine': 'CYCLES', 'device': args.device,
        'samples': args.samples, 'video': video,
        'scene_sha256': hashlib.sha256((HERE / 'scene.py').read_bytes()).hexdigest(),
        'plan_sha256': hashlib.sha256(plan_path.read_bytes()).hexdigest(),
    }
    contract_path = output / 'render-contract.json'
    if contract_path.exists():
        if json.loads(contract_path.read_text()) != contract:
            raise RuntimeError('Render inputs changed. Use an empty output directory to preserve frame identity.')
    else:
        if any(frames.glob('*.png')):
            raise RuntimeError('Existing frames have no verified render contract.')
        contract_path.write_text(json.dumps(contract, indent=2) + '\n')
    expected = (video['width'], video['height'])
    existing = list(frames.glob('frame-*.png'))
    for path in existing:
        if png_size(path) != expected:
            raise RuntimeError(f'Frame size does not match the production plan: {path}')
    complete = all((frames / f'frame-{number:05d}.png').exists() for number in range(1, total + 1))
    if not complete:
        run(['blender', '--background', '--threads', '8', '--python-exit-code', '1',
             '--python', HERE / 'scene.py', '--', '--output', frames,
             '--frames', f'1:{total}', '--width', video['width'], '--samples', args.samples,
             '--device', args.device, '--plan', plan_path, '--skip-existing'])
    for number in range(1, total + 1):
        path = frames / f'frame-{number:05d}.png'
        if png_size(path) != expected:
            raise RuntimeError(f'Invalid final frame: {path}')
    run(['python3', HERE / 'score.py', '--output', output / 'audio', '--plan', plan_path])
    film = output / 'specular-relay.mp4'
    run(['ffmpeg', '-hide_banner', '-loglevel', 'warning', '-y', '-xerror', '-err_detect', 'explode',
         '-framerate', video['fps'], '-i', frames / 'frame-%05d.png', '-i', output / 'audio' / 'mix.wav',
         '-vf', SRGB_TO_VIDEO, '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
         '-color_range', 'tv', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
         '-c:a', 'aac', '-b:a', '192k', '-t', video['duration'], '-movflags', '+faststart', film])
    preview = output / 'specular-relay-preview.gif'
    run(['ffmpeg', '-hide_banner', '-loglevel', 'warning', '-y', '-ss', args.gif_start,
         '-t', args.gif_duration, '-i', film, '-filter_complex',
         'fps=10,scale=720:-1:flags=lanczos,split[v][p];[p]palettegen=max_colors=96:stats_mode=diff[pal];[v][pal]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle',
         '-an', '-loop', '0', preview])
    probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', film], text=True))
    if abs(float(probe['format']['duration']) - video['duration']) > .04:
        raise RuntimeError('Encoded duration differs from the production plan.')
    stream = next(item for item in probe['streams'] if item['codec_type'] == 'video')
    if (stream['width'], stream['height']) != expected or int(stream['nb_frames']) != total:
        raise RuntimeError('Encoded dimensions or frame count differ from the production plan.')
    run(['ffmpeg', '-hide_banner', '-v', 'error', '-xerror', '-i', film, '-f', 'null', '-'])
    run(['ffmpeg', '-hide_banner', '-v', 'error', '-xerror', '-i', preview, '-f', 'null', '-'])
    assets = [{'file': path.name, 'bytes': path.stat().st_size, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()} for path in [film, preview]]
    if preview.stat().st_size > 8 * 1024 * 1024:
        raise RuntimeError('The README preview exceeds its 8 MiB publication budget. Shorten the excerpt before publishing.')
    report = {'render': contract, 'frames': total, 'assets': assets,
              'preview': {'start': args.gif_start, 'duration': args.gif_duration, 'fps': 10, 'width': 720, 'colors': 96, 'dither': 'bayer scale 5', 'loop': 'deliberate excerpt cut'},
              'decode': 'passed', 'visual_review': 'pending', 'playback_review': 'pending', 'listening_review': 'pending'}
    (output / 'export-report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report))


if __name__ == '__main__':
    main()
