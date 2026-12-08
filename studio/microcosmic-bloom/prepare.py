#!/usr/bin/env python3
"""Extract source-registered colour fields for this film, without inventing motion."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter, label, binary_closing, binary_fill_holes

SHOTS = [
    dict(id='gold', start=7.0, end=15.1, center=[360, 620]),
    dict(id='fold', start=22.0, end=30.18, center=[365, 675]),
    dict(id='azure', start=37.0, end=44.84, center=[360, 620]),
    dict(id='bloom', start=49.0, end=56.9, center=[360, 625]),
]


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--input', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    p.add_argument('--size', type=int, default=160)
    args = p.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    size = args.size
    yy, xx = np.mgrid[-1:1:complex(size), -1:1:complex(size)]
    disk = np.clip((.91 - np.sqrt(xx * xx + yy * yy)) / .045, 0, 1)
    manifest = {'source_sha256': hashlib.sha256(args.input.read_bytes()).hexdigest(),
                'source_file': args.input.name, 'size': size, 'fps': 30, 'duration': 32,
                'art_duration': 24, 'shots': SHOTS,
                'geometry': 'Authored 2.5D interpretation of source colour fields; not recovered physical depth.'}
    for i, shot in enumerate(SHOTS):
        cx, cy = shot['center']
        duration = shot['end'] - shot['start']
        filt = (f'crop=320:320:{cx-160}:{cy-160},'
                f'setpts=(PTS-STARTPTS)*{6/duration:.12f},fps=30,scale={size}:{size}:flags=lanczos')
        data = subprocess.check_output(['ffmpeg', '-v', 'error', '-threads', '2', '-ss', str(shot['start']),
            '-t', str(duration), '-i', str(args.input), '-an', '-vf', filt, '-frames:v', '180',
            '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'])
        rgb = np.frombuffer(data, np.uint8).reshape(-1, size, size, 3).astype(np.float32) / 255
        if len(rgb) < 180:
            rgb = np.concatenate([rgb, np.repeat(rgb[-1:], 180-len(rgb), axis=0)])
        # Suppress source compression noise before deriving geometry. No temporal
        # buffer crosses a source cut; every film shot owns an independent field.
        rgb = gaussian_filter(rgb, sigma=(.65, .72, .72, 0))
        r, g, b = np.moveaxis(rgb, -1, 0)
        if i == 0:
            strength = np.minimum(np.maximum(r-b, 0), np.maximum(g-b, 0))
            mask = np.clip((strength-.075)/.22, 0, 1)
        elif i == 1:
            strength = np.maximum(b-r, r-g)
            mask = np.clip((strength-.07)/.25, 0, 1)
        else:
            strength = np.maximum(b-r, 0)
            mask = np.clip((strength-.045)/.24, 0, 1)
        mask = gaussian_filter(mask, sigma=(.7, .65, .65)) * disk
        for j, frame in enumerate(mask):
            regions, count = label(binary_closing(frame > .13, iterations=2))
            if count:
                sizes = np.bincount(regions.ravel()); sizes[0] = 0
                keep = sizes > max(30, sizes.max()*.07)
                support = gaussian_filter(binary_fill_holes(keep[regions]).astype(np.float32), .9)
                mask[j] *= support
        mask = gaussian_filter(mask, sigma=(.55, .8, .8))
        np.save(args.output / f'{shot["id"]}-rgb.npy', rgb.astype(np.float16))
        np.save(args.output / f'{shot["id"]}-mask.npy', mask.astype(np.float16))
        if i == 3:
            # Positions come from bright local structures in the real blue field.
            bright = rgb[..., 1] + .35 * rgb[..., 2]
            score = gaussian_filter(bright, sigma=(0, .5, .5)) - gaussian_filter(bright, sigma=(0, 3, 3))
            score = (score * mask)[-15:].mean(axis=0)
            peaks = (score == maximum_filter(score, size=7)) & (score > .03) & (mask[-15:].mean(axis=0) > .35)
            ys, xs = np.where(peaks)
            np.save(args.output / 'bubble-points.npy', np.stack([xs, ys], axis=1))
        print(json.dumps({'shot': shot['id'], 'frames': len(rgb), 'coverage': round(float(mask.max(axis=0).mean()), 4)}), flush=True)
    (args.output / 'source-map.json').write_text(json.dumps(manifest, indent=2)+'\n')


if __name__ == '__main__':
    main()
