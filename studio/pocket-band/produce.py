#!/usr/bin/env python3
"""Render the original Pocket Band film using Blender, NumPy and FFmpeg.

All generated files go under the chosen output directory. Run from any cwd.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT=Path(__file__).resolve().parent


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output',type=Path,required=True)
    p.add_argument('--jobs',type=int,default=2)
    p.add_argument('--samples',type=int,default=8)
    p.add_argument('--engine',choices=['workbench','eevee'],default='workbench')
    args=p.parse_args()
    if not 1<=args.jobs<=4:
        p.error('--jobs must be between 1 and 4')
    for executable in ['blender','ffmpeg','ffprobe']:
        if not shutil.which(executable):
            p.error(f'{executable} is required')
    plan=json.loads((ROOT/'timeline.json').read_text())
    output=args.output.resolve()
    frames=output/'frames'
    frames.mkdir(parents=True,exist_ok=True)
    n=round(plan['duration']*plan['fps'])
    jobs=min(args.jobs,n)
    threads=max(1,min(os.cpu_count() or 1,8)//jobs)
    env={**os.environ,'LP_NUM_THREADS':str(threads)}
    print(f'{plan["title"]}: {n} frames, {jobs} render processes, {threads} threads each',flush=True)

    def render(part):
        start=1+n*part//jobs
        end=n*(part+1)//jobs
        cmd=['blender','--background','--factory-startup','--threads',str(threads),
             '--python-exit-code','1','--python',str(ROOT/'scene.py'),'--',
             '--start',str(start),'--end',str(end),'--width',str(plan['width']),
             '--height',str(plan['height']),'--samples',str(args.samples),
             '--engine',args.engine,'--out',str(frames)]
        log=output/f'render-{part+1}.log'
        with log.open('w') as f:
            subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT,check=True,env=env)
        print(f'Frames {start}–{end} complete',flush=True)

    subprocess.run([sys.executable,str(ROOT/'score.py'),'--output',str(output/'audio')],check=True)
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        list(pool.map(render,range(jobs)))
    subprocess.run([sys.executable,str(ROOT/'encode.py'),'--frames',str(frames),
        '--pattern','%04d.png','--start-number','1','--audio',str(output/'audio'/'pocket-band.wav'),
        '--output',str(output/'pocket-band.mp4')],check=True)


if __name__=='__main__':
    main()
