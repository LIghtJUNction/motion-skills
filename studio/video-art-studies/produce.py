#!/usr/bin/env python3
"""Reproduce two silent studies and an explicitly labelled comparison film."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
RUNTIME = REPO / 'skills/adaptive-video-art/scripts/render-video.py'


def decode(path, width, height):
    result = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(path),
                             '-vf', f'scale={width}:{height}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                            capture_output=True, check=True)
    return np.frombuffer(result.stdout, dtype=np.uint8).reshape(-1, height, width, 3)


def font(size, serif=False):
    name = 'DejaVuSerif.ttf' if serif else 'DejaVuSans.ttf'
    try:
        return ImageFont.truetype(name, size)
    except OSError:
        return ImageFont.load_default(size=size)


def measure_and_contact(output):
    metrics = {}
    contact = Image.new('RGB', (1440, 600), '#101010')
    draw = ImageDraw.Draw(contact)
    for row, name in enumerate(['fabric', 'facade']):
        frames = decode(output / f'{name}-input.mp4', 480, 270)
        gray = frames.astype(np.float32).mean(axis=3)
        dx = np.abs(np.diff(gray, axis=2)).mean()
        dy = np.abs(np.diff(gray, axis=1)).mean()
        metrics[name] = {'frames': len(frames), 'luminance_p05': float(np.percentile(gray, 5)),
                         'luminance_p95': float(np.percentile(gray, 95)),
                         'mean_frame_difference': float(np.abs(np.diff(gray, axis=0)).mean()),
                         'x_gradient_mean': float(dx), 'y_gradient_mean': float(dy),
                         'x_y_gradient_ratio': float(dx / (dy + 1e-9))}
        for col, index in enumerate([0, 72, 143]):
            x, y = col * 480, row * 300
            contact.paste(Image.fromarray(frames[index]), (x, y))
            draw.text((x + 8, y + 276), f'{name} / {index / 24:.3f} s / procedural fixture', fill='white')
    (output / 'source-measurements.json').write_text(json.dumps(metrics, indent=2) + '\n')
    contact.save(output / 'input-contact.jpg', quality=92)


def compose(output):
    width, height, fps = 1280, 720, 24
    target = output / 'adaptive-video-art-studies.mp4'
    command = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
               '-s', f'{width}x{height}', '-r', str(fps), '-i', '-', '-an', '-c:v', 'libx264',
               '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(target)]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    chapters = [('fabric', 'Fold becomes line.', 'Luminance -> engraved curves',
                 ['Source light shapes each line.', 'Each point moves with it.'], '#0b1116', '#e9e2d1', '#82928f'),
                ('facade', 'Time becomes space.', 'History -> architectural panels',
                 ['One view. Three moments.', 'The shadows keep their time.'], '#eee7d6', '#242e2b', '#60716a')]
    try:
        for chapter, (name, title, method, notes, bg, fg, muted) in enumerate(chapters):
            inputs = decode(output / f'{name}-input.mp4', 288, 162)
            results = decode(output / f'{name}-art.mp4', 840, 472)
            for frame in range(168):
                source_index = min(143, max(0, frame - 12))
                canvas = Image.new('RGB', (width, height), bg)
                draw = ImageDraw.Draw(canvas)
                draw.text((52, 37), 'MOTION SKILLS    /    ADAPTIVE VIDEO ART', font=font(14), fill=muted)
                draw.text((50, 75), title, font=font(55, True), fill=fg)
                draw.text((52, 160), f'0{chapter + 1}   {method}', font=font(17), fill=fg)
                draw.text((52, 247), 'INPUT / ORIGINAL PROCEDURAL FIXTURE', font=font(12), fill=muted)
                canvas.paste(Image.fromarray(inputs[source_index]), (52, 274))
                draw.text((52, 463), notes[0], font=font(17), fill=fg)
                draw.text((52, 490), notes[1], font=font(17), fill=fg)
                draw.text((388, 180), 'CUSTOM OUTPUT', font=font(12), fill=muted)
                canvas.paste(Image.fromarray(results[source_index]), (388, 207))
                draw.text((52, 619), 'Original procedural inputs · Silent study', font=font(12), fill=muted)
                process.stdin.write(np.asarray(canvas).tobytes())
                if frame == 84:
                    canvas.save(output / f'{name}-comparison.jpg', quality=94)
        process.stdin.close()
        if process.wait() != 0:
            raise RuntimeError('comparison encoder failed')
    finally:
        if process.poll() is None:
            process.kill()
            process.wait()
    images = decode(target, 640, 360)
    sheet = Image.new('RGB', (1920, 800), '#111111')
    draw = ImageDraw.Draw(sheet)
    for n, t in enumerate([1, 3.5, 6, 8, 10.5, 13]):
        x, y = (n % 3) * 640, (n // 3) * 400
        sheet.paste(Image.fromarray(images[round(t * fps)]), (x, y))
        draw.text((x + 10, y + 370), f'Encoded comparison / {t:.1f} s', fill='white')
    sheet.save(output / 'comparison-contact.jpg', quality=92)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
                    '-i', str(output / 'fabric-art.mp4'), '-i', str(output / 'facade-art.mp4'),
                    '-filter_complex', '[0:v:0][1:v:0]concat=n=2:v=1:a=0[v]', '-map', '[v]',
                    '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                    str(output / 'adaptive-video-art-output.mp4')], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output-dir', type=Path, required=True)
    parser.add_argument('--compose-only', action='store_true', help='Reuse already rendered fixtures and outputs')
    args = parser.parse_args()
    output = args.output_dir.expanduser().resolve()
    output.mkdir(parents=True, exist_ok=True)
    if not args.compose_only:
        for name in ['fabric', 'facade']:
            if (output / f'{name}-art.mp4').exists():
                raise SystemExit('Choose a fresh output directory, or use --compose-only.')
        subprocess.run([sys.executable, str(HERE / 'make-fixtures.py'), '--output-dir', str(output)], check=True)
        measure_and_contact(output)
        for name, recipe in [('fabric', 'fabric-engraving.py'), ('facade', 'facade-timeslice.py')]:
            subprocess.run([sys.executable, str(RUNTIME), str(output / f'{name}-input.mp4'),
                            '--recipe', str(HERE / recipe), '--output', str(output / f'{name}-art.mp4'),
                            '--fps', '24', '--width', '960', '--height', '540', '--duration', '6',
                            '--seed', '17', '--audio', 'omit'], check=True)
    compose(output)
    print(output / 'adaptive-video-art-studies.mp4')


if __name__ == '__main__':
    main()
