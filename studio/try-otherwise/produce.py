#!/usr/bin/env python3
"""Render the original p5.js film, shared-event score, MP4, poster and GIF."""
from pathlib import Path
import argparse
import json
import subprocess
import sys

HERE = Path(__file__).resolve().parent

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=HERE.parents[1] / 'dist/try-otherwise')
    parser.add_argument('--browser', help='Chromium executable path')
    parser.add_argument('--p5', help='Local pinned p5.min.js instead of the npm dependency')
    parser.add_argument('--finish-only', action='store_true', help='Use already rendered picture.mp4 and score.wav')
    args = parser.parse_args()
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    plan = json.loads((HERE / 'plan.json').read_text())

    def run(command):
        subprocess.run([str(s) for s in command], check=True, cwd=HERE)

    if not args.finish_only:
        run([sys.executable, HERE / 'score.py', '--out', out, '--plan', HERE / 'plan.json', '--overwrite'])
        command = ['node', HERE / 'render.mjs', '--output', out, '--width', plan['video']['width'], '--fps', plan['video']['fps'], '--end', plan['video']['duration'], '--html']
        if args.browser:
            command.extend(['--browser', args.browser])
        if args.p5:
            command.extend(['--p5', args.p5])
        run(command)
    film = out / 'try-otherwise.mp4'
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', out / 'picture.mp4', '-i', out / 'score.wav', '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', plan['video']['duration'], '-movflags', '+faststart', film])
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', '16.8', '-i', film, '-frames:v', '1', '-q:v', '2', out / 'try-otherwise-poster.jpg'])
    # A short muted excerpt retains the deformation-to-representation handoff.
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', '7.2', '-t', '6.4', '-i', film, '-filter_complex', 'fps=16,scale=900:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle', '-loop', '0', out / 'try-otherwise-preview.gif'])
    print(json.dumps({'film': str(film), 'bytes': film.stat().st_size, 'gif': str(out / 'try-otherwise-preview.gif')}, ensure_ascii=False))

if __name__ == '__main__':
    main()
