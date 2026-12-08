#!/usr/bin/env python3
"""Validate and publish the authored Three.js film to a fixed GitHub Release."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent.parent
REPO = 'LIghtJUNction/motion-skills'
TAG = 'three-film-2026-12-08'
MEDIA = {'motion-skills-three.mp4': 'video/mp4', 'motion-skills-three-preview.gif': 'image/gif'}

def run(*args, **kwargs):
    result = subprocess.run(args, capture_output=True, text=True, **kwargs)
    if result.returncode:
        raise RuntimeError(f'{args[0]} exited {result.returncode}: {result.stderr[-4000:]}')
    return result.stdout

def api(*args):
    return json.loads(run('gh', 'api', *args))

def check_disposition():
    record = ROOT / 'studio/three-film/critique.json'
    if record.is_file():
        review = json.loads(record.read_text())
        if review.get('status') == 'rejected' or review.get('publication_eligible') is False:
            raise RuntimeError('This film is archived as a rejected negative example and is not eligible for promotional republication. See studio/three-film/critique.json.')

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--publish', action='store_true')
    p.add_argument('--check-disposition', action='store_true', help='Check editorial eligibility without rendering or publishing.')
    p.add_argument('--assets', default='dist/three-film')
    args = p.parse_args()
    check_disposition()
    if args.check_disposition:
        print('Film disposition permits the separately authorized publication workflow.')
        return
    if not args.publish:
        p.error('Pass --publish to execute the authorized publication.')
    if os.environ.get('GITHUB_REPOSITORY', REPO) != REPO:
        raise RuntimeError('Unexpected repository.')
    folder = (ROOT / args.assets).resolve()
    source = run('git', 'rev-parse', 'HEAD', cwd=ROOT).strip()
    video = folder / 'motion-skills-three.mp4'
    probe = json.loads(run('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(video)))
    vs = [s for s in probe['streams'] if s['codec_type'] == 'video']
    aus = [s for s in probe['streams'] if s['codec_type'] == 'audio']
    if len(vs) != 1 or len(aus) != 1:
        raise RuntimeError('Expected one picture stream and one soundtrack.')
    v, a = vs[0], aus[0]
    if (v['codec_name'], v['width'], v['height'], v['pix_fmt'], v['avg_frame_rate'], int(v['nb_frames'])) != ('h264', 1920, 1080, 'yuv420p', '30/1', 1440):
        raise RuntimeError('The film does not match its 1080p, 30 fps, 1440-frame delivery plan.')
    if abs(float(v['duration']) - 48) > .04 or a['codec_name'] != 'aac' or abs(float(a['duration']) - 48) > .08:
        raise RuntimeError('Picture or soundtrack duration differs from the plan.')
    spec = importlib.util.spec_from_file_location('gif_delivery', ROOT / 'skills/github-video-embed/scripts/video-embed.py')
    helper = importlib.util.module_from_spec(spec); spec.loader.exec_module(helper)
    gif = helper.inspect_gif(folder / 'motion-skills-three-preview.gif', 20 * 1024 * 1024)
    if not gif['infinite_loop']:
        raise RuntimeError('The README preview must loop.')
    assets = []
    for name, mime in MEDIA.items():
        f = folder / name
        run('ffmpeg', '-v', 'error', '-xerror', '-i', str(f), '-f', 'null', '-')
        assets.append({'name': name, 'size': f.stat().st_size, 'sha256': hashlib.sha256(f.read_bytes()).hexdigest(), 'content_type': mime})
    manifest = {'schema_version': 1, 'repository': REPO, 'release': TAG, 'source': source,
                'film': {'duration': 48, 'width': 1920, 'height': 1080, 'fps': 30, 'frames': 1440, 'renderer': 'Three.js 0.187.0', 'audio': 'original procedural stereo'}, 'assets': assets}
    manifest_path = folder / 'manifest.json'
    manifest_path.write_text(json.dumps(manifest, indent=2) + '\n')
    assets.append({'name': 'manifest.json', 'size': manifest_path.stat().st_size, 'sha256': hashlib.sha256(manifest_path.read_bytes()).hexdigest(), 'content_type': 'application/json'})
    found = subprocess.run(['gh', 'api', f'repos/{REPO}/releases/tags/{TAG}'], capture_output=True, text=True)
    if found.returncode:
        if '404' not in found.stderr:
            raise RuntimeError(found.stderr)
        notes = ('# A Curve Becomes a World — 曲线成境\n\n'
                 'A 48-second Three.js film for Motion Skills. One sampled stroke becomes a reflective ribbon, registered construction layers, a luminous fiber volume and a coordinated array.\n\n'
                 '- Full film: 1920×1080, 30 fps, H.264 with original stereo sound.\n'
                 '- README: 10-second, full-width looping GIF preview.\n'
                 '- New techniques: Parametric Curve Anatomy and Luminous Fiber Volumes.\n'
                 '- Geometry, lighting, camera and score are editable source; no reference footage or audio is copied.\n\n'
                 f'[Film source](https://github.com/{REPO}/tree/{source}/studio/three-film) · '
                 f'[Project](https://github.com/{REPO})\n')
        request = folder / 'release-request.json'
        request.write_text(json.dumps({'tag_name': TAG, 'target_commitish': source, 'name': 'A Curve Becomes a World — Three.js 3D Film', 'body': notes, 'draft': True, 'make_latest': 'false'}))
        release = api('--method', 'POST', f'repos/{REPO}/releases', '--input', str(request))
    else:
        release = json.loads(found.stdout)
        if release['draft']:
            if release.get('target_commitish') != source:
                raise RuntimeError('The draft belongs to another source commit.')
        else:
            ref = api(f'repos/{REPO}/git/ref/tags/{TAG}')['object']
            if ref['type'] != 'commit' or ref['sha'] != source:
                raise RuntimeError('The fixed release tag belongs to another source commit.')
    for item in assets:
        matches = [x for x in release['assets'] if x['name'] == item['name']]
        if not matches:
            endpoint = f'https://uploads.github.com/repos/{REPO}/releases/{release["id"]}/assets?name={item["name"]}'
            uploaded = api('--method', 'POST', endpoint, '-H', 'Content-Type: ' + item['content_type'], '--input', str(folder / item['name']))
        else:
            if len(matches) != 1:
                raise RuntimeError('Duplicate release asset name.')
            uploaded = matches[0]
        expected = 'sha256:' + item['sha256']
        if uploaded.get('digest') != expected or uploaded.get('size') != item['size'] or uploaded.get('state') != 'uploaded':
            raise RuntimeError('Release asset verification failed: ' + item['name'])
    if release['draft']:
        request = folder / 'release-publication.json';request.write_text(json.dumps({'draft': False, 'make_latest': 'false'}))
        release = api('--method', 'PATCH', f'repos/{REPO}/releases/{release["id"]}', '--input', str(request))
    release = api(f'repos/{REPO}/releases/{release["id"]}')
    receipt = {'url': release['html_url'], 'source': source, 'draft': release['draft'], 'assets': [{'name': x['name'], 'url': x['browser_download_url'], 'size': x['size'], 'digest': x.get('digest')} for x in release['assets']]}
    (folder / 'publication.json').write_text(json.dumps(receipt, indent=2) + '\n')
    print(json.dumps(receipt, indent=2))

if __name__ == '__main__':
    main()
