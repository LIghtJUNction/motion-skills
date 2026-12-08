#!/usr/bin/env python3
"""Author the declared process overview, then hand it to video-gif-preview."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, default=Path('dist/aperture/aperture.mp4'))
    parser.add_argument('--output', type=Path, default=Path('dist/aperture/aperture-preview.gif'))
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    plan = json.loads(Path(__file__).with_name('preview-plan.json').read_text())
    source = args.input.resolve()
    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    teaser = output.with_name('aperture-teaser.mp4')
    with tempfile.TemporaryDirectory(prefix='aperture-preview-', dir=output.parent) as folder:
        folder = Path(folder)
        clips = []
        for i, clip in enumerate(plan['clips']):
            path = folder / f'clip-{i:02d}.mp4'
            duration = (clip['end'] - clip['start']) / clip['speed']
            command = ['ffmpeg', '-v', 'error', '-y', '-ss', str(clip['start']),
                       '-t', str(clip['end'] - clip['start']), '-i', str(source),
                       '-an', '-vf', f"setpts=(PTS-STARTPTS)/{clip['speed']},fps={plan['fps']},scale={plan['width']}:-2:flags=lanczos",
                       '-frames:v', str(round(duration * plan['fps'])), '-c:v', 'libx264',
                       '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', str(path)]
            subprocess.run(command, check=True)
            clips.append(path)
        listing = folder / 'clips.txt'
        listing.write_text(''.join(f"file '{p.name}'\n" for p in clips))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '1',
                        '-i', str(listing), '-an', '-c:v', 'copy', '-movflags', '+faststart', str(teaser)], check=True)
    gif = plan['gif']
    command = [sys.executable, str(root / 'skills/video-gif-preview/scripts/video-gif-preview.py'),
               'convert', str(teaser), '--output', str(output), '--start', '0',
               '--duration', str(plan['duration']), '--width', str(gif.get('width', plan['width'])),
               '--fps', str(gif['fps']), '--palette', gif['palette'], '--colors', str(gif['colors']),
               '--dither', gif['dither'],
               '--background', gif['background'], '--loop', 'infinite', '--max-bytes', str(gif['maxBytes'])]
    if gif['dither'] == 'bayer':
        command.extend(['--bayer-scale', str(gif['bayerScale'])])
    subprocess.run(command, check=True)
    record = {'source': source.name, 'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
              'edit': plan, 'teaser': teaser.name, 'teaserSha256': hashlib.sha256(teaser.read_bytes()).hexdigest(),
              'gif': output.name, 'gifSha256': hashlib.sha256(output.read_bytes()).hexdigest(),
              'scope': 'Chronological accelerated montage; not an unaltered excerpt or seamless physical loop.'}
    output.with_name('preview-edit.json').write_text(json.dumps(record, indent=2) + '\n')

if __name__ == '__main__':
    main()
