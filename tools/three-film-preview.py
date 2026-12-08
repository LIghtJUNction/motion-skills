#!/usr/bin/env python3
"""Create the short README GIF from the full Three.js film."""
import argparse
from pathlib import Path
import subprocess

p = argparse.ArgumentParser(description=__doc__)
p.add_argument('video', type=Path)
p.add_argument('output', type=Path)
args = p.parse_args()
args.output.parent.mkdir(parents=True, exist_ok=True)
shots = [(45, 47), (6.8, 8.3), (14.2, 15.7), (23.4, 25.4), (26.5, 28), (40.5, 42)]
filters = []
for i, (start, end) in enumerate(shots):
    filters.append(f'[0:v]trim=start={start}:end={end},setpts=PTS-STARTPTS[v{i}]')
filters.append(''.join(f'[v{i}]' for i in range(len(shots))) + f'concat=n={len(shots)}:v=1:a=0,fps=12,colorspace=ispace=bt709:irange=tv:iprimaries=bt709:itrc=bt709:space=bt709:range=pc:primaries=bt709:trc=iec61966-2-1:format=yuv444p,scale=900:-2:flags=lanczos:in_color_matrix=bt709:in_range=pc:out_range=pc,format=rgb24,split[a][b]')
filters.append('[a]palettegen=max_colors=96:stats_mode=diff[p]')
filters.append('[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle[out]')
subprocess.run(['ffmpeg', '-v', 'warning', '-y', '-i', str(args.video), '-filter_complex', ';'.join(filters), '-map', '[out]', '-loop', '0', str(args.output)], check=True)
print(f'{args.output}: {args.output.stat().st_size} bytes; 10-second looping preview')
