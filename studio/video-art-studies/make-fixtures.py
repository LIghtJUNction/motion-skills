#!/usr/bin/env python3
"""Generate original procedural study inputs. These are not camera footage."""
import argparse
import json
from pathlib import Path
import subprocess
import numpy as np


def fabric_frame(t, width, height):
    y, x = np.mgrid[0:height, 0:width].astype(np.float32)
    u, v = x / width, y / height
    phase = u * 34 + .7 * np.sin(v * 5.5 - t * .64) + .27 * np.sin(v * 10.0 + t * .43)
    folds = .19 * np.cos(phase) + .042 * np.cos(phase * 2 + .6)
    slopes = -.19 * np.sin(phase) - .084 * np.sin(phase * 2 + .6)
    light = .63 + .44 * slopes + .30 * folds
    light += .035 * np.cos(v * 2.0) - .04 * u
    # Woven microtexture is attached to the deformed fabric, not fresh noise.
    weave = .006 * np.sin(x * 2.9 + phase) * np.cos(y * 3.0)
    hem = v > (.88 + .018 * np.sin(u * 10 + t * .6))
    light -= hem * .035
    light += weave
    tint = np.array([1.015, 1.006, .986], dtype=np.float32)
    rgb = light[..., None] * tint * 255
    return np.clip(rgb, 0, 255).astype(np.uint8)


def facade_frame(t, width, height):
    y, x = np.mgrid[0:height, 0:width].astype(np.float32)
    u, v = x / width, y / height
    col = np.floor(u * 9).astype(np.int32)
    row = np.floor(v * 4).astype(np.int32)
    lx, ly = (u * 9) % 1, (v * 4) % 1
    window = (lx > .15) & (lx < .83) & (ly > .17) & (ly < .82)
    concrete = np.empty((height, width, 3), dtype=np.float32)
    concrete[:] = [176, 173, 164]
    concrete += (np.sin(x * .51) * np.sin(y * .93) * .7)[..., None]
    reflection = .5 + .35 * np.sin(u * 8 + v * 3 - t * .27)
    glass = np.stack([54 + 36 * reflection, 72 + 36 * reflection, 82 + 39 * reflection], axis=-1)
    inner = window & (lx > .46) & (lx < .50)
    rgb = np.where(window[..., None], glass, concrete)
    rgb = np.where(inner[..., None], np.array([135, 136, 131]), rgb)
    # A broad diagonal soft shadow crosses the otherwise static repeating facade.
    shadow_edge = .22 + t * .085 + v * .15
    shade = .73 + .27 / (1 + np.exp(np.clip((u - shadow_edge) * -38, -50, 50)))
    rgb *= shade[..., None]
    # A narrow reflection passes across a few panes; geometry itself stays fixed.
    sheen = np.exp(-((u - (.05 + .10 * t) - .03 * v) / .038) ** 2)
    rgb += (sheen * window * 17)[..., None]
    return np.clip(rgb, 0, 255).astype(np.uint8)


def encode(path, generator, width, height, fps, seconds):
    command = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo',
               '-pix_fmt', 'rgb24', '-s', f'{width}x{height}', '-r', str(fps), '-i', '-',
               '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17',
               '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(path)]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    try:
        for i in range(round(fps * seconds)):
            process.stdin.write(generator(i / fps, width, height).tobytes())
        process.stdin.close()
        if process.wait() != 0:
            raise RuntimeError('ffmpeg fixture encoder failed')
    finally:
        if process.poll() is None:
            process.kill()
            process.wait()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output-dir', type=Path, required=True)
    parser.add_argument('--width', type=int, default=960)
    parser.add_argument('--height', type=int, default=540)
    parser.add_argument('--fps', type=int, default=24)
    parser.add_argument('--seconds', type=float, default=6)
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    for name, generator in [('fabric', fabric_frame), ('facade', facade_frame)]:
        encode(args.output_dir / f'{name}-input.mp4', generator, args.width, args.height, args.fps, args.seconds)
    metadata = {'source_type': 'original procedural fixtures, not camera footage',
                'construction': 'make-fixtures.py', 'seed': 'deterministic analytic construction',
                'duration_seconds': args.seconds, 'fps': args.fps,
                'dimensions': [args.width, args.height],
                'audio': 'none', 'external_media': 'none',
                'fixtures': {'fabric': 'gray woven cloth with slow deforming vertical folds',
                             'facade': 'repeating windows with moving sunlight, reflection and shadow'}}
    (args.output_dir / 'fixture-metadata.json').write_text(json.dumps(metadata, indent=2) + '\n')


if __name__ == '__main__':
    main()
