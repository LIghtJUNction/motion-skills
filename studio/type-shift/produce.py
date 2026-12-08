#!/usr/bin/env python3
"""Reproduce TYPE / SHIFT and its delivery derivatives outside source history."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent

def run(args, **kwargs):
    result = subprocess.run([str(x) for x in args], check=True, **kwargs)
    return result

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=HERE / '../../dist/type-shift')
    parser.add_argument('--browser', default=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'))
    parser.add_argument('--finish-only', action='store_true')
    args = parser.parse_args()
    out = args.out.resolve(); out.mkdir(parents=True, exist_ok=True)
    plan = json.loads((HERE / 'plan.json').read_text())
    if not args.finish_only:
        run(['node', HERE / 'render.mjs', '--browser', args.browser, '--out', out, '--html', '--check-repeat'])
        run([sys.executable, HERE / 'score.py', '--plan', HERE / 'plan.json', '--out', out / 'audio'])
    picture, score = out / 'type-shift-picture.mp4', out / 'audio/type-shift-score.wav'
    final = out / 'type-shift.mp4'
    if not picture.is_file() or not score.is_file():
        raise SystemExit('Picture and score are required before finishing.')
    # Additional encoded-audio headroom; verify the actual AAC below.
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', picture, '-i', score,
         '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-af', 'volume=-0.4dB',
         '-c:a', 'aac', '-b:a', '224k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', final])
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', '30.5', '-i', final,
         '-frames:v', '1', out / 'type-shift-poster.png'])
    # Seven intentional editorial excerpts; first and last are the same poster.
    intervals = [(30.5, 31.05), (6.05, 7.05), (10.2, 11.45), (15.7, 16.6),
                 (18.8, 19.65), (20.35, 21.2), (30.5, 31.5)]
    filters = [f'[0:v]fps=16,scale=800:-1:flags=lanczos,split={len(intervals)}' + ''.join(f'[in{i}]' for i in range(len(intervals)))]
    filters += [f'[in{i}]trim=start={a}:end={b},setpts=PTS-STARTPTS[v{i}]' for i, (a, b) in enumerate(intervals)]
    filters.append(''.join(f'[v{i}]' for i in range(len(intervals))) + f'concat=n={len(intervals)}:v=1:a=0,split[a][b]')
    filters.extend(['[a]palettegen=max_colors=128:stats_mode=diff[p]', '[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle[g]'])
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', final,
         '-filter_complex', ';'.join(filters), '-map', '[g]', '-loop', '0', out / 'type-shift-preview.gif'])
    probe = json.loads(run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', final], capture_output=True, text=True).stdout)
    video = next(x for x in probe['streams'] if x['codec_type'] == 'video')
    audio = next(x for x in probe['streams'] if x['codec_type'] == 'audio')
    expected = plan['video']
    assert (video['width'], video['height'], video['avg_frame_rate'], int(video['nb_frames'])) == (expected['width'], expected['height'], f"{expected['fps']}/1", round(expected['duration'] * expected['fps']))
    assert abs(float(probe['format']['duration']) - expected['duration']) < .04
    assert audio['codec_name'] == 'aac' and audio['sample_rate'] == '48000' and audio['channels'] == 2
    run(['ffmpeg', '-v', 'error', '-xerror', '-i', final, '-f', 'null', '-'])
    run(['ffmpeg', '-v', 'error', '-xerror', '-i', out / 'type-shift-preview.gif', '-f', 'null', '-'])
    measure = run(['ffmpeg', '-hide_banner', '-i', final, '-af', 'loudnorm=I=-16:TP=-2:LRA=8:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    loudness = json.JSONDecoder().raw_decode(measure[measure.rfind('{'):])[0]
    gif_probe = json.loads(run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', out / 'type-shift-preview.gif'], capture_output=True, text=True).stdout)
    assets = []
    for name in ['type-shift.mp4', 'type-shift-preview.gif', 'type-shift-poster.png', 'type-shift-live.html']:
        f = out / name
        assets.append({'name': name, 'bytes': f.stat().st_size, 'sha256': hashlib.sha256(f.read_bytes()).hexdigest()})
    report = {'video': video, 'audio': audio, 'loudness': {k: loudness[k] for k in ['input_i', 'input_tp', 'input_lra', 'input_thresh']},
              'preview': {'source_intervals': intervals, 'planned_duration': sum(b-a for a,b in intervals), 'fps': 16, 'width': 800,
                          'encoded_duration': float(gif_probe['format']['duration']), 'encoded_frames': int(gif_probe['streams'][0]['nb_frames']),
                          'seam': 'The poster matches at the loop seam; excerpt joins are intentional cuts.'},
              'assets': assets, 'decode': 'passed', 'playback': 'not reviewed', 'listening': 'not reviewed'}
    (out / 'delivery-report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'assets': assets, 'loudness': report['loudness']}, indent=2))

if __name__ == '__main__':
    main()
