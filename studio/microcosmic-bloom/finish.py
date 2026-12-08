#!/usr/bin/env python3
"""Append source-time-matched comparisons and the original score to the artwork."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from prepare import SHOTS


def decode(arguments):
    return subprocess.Popen(['ffmpeg','-v','error','-threads','2',*arguments,
        '-f','rawvideo','-pix_fmt','rgb24','pipe:1'], stdout=subprocess.PIPE)


def frame(pipe, size):
    count = size*size*3
    data = bytearray()
    while len(data) < count:
        chunk = pipe.stdout.read(count-len(data))
        if not chunk:
            raise RuntimeError('Decoder ended before the declared matched frame.')
        data.extend(chunk)
    return Image.frombytes('RGB', (size,size), bytes(data))


def digest(path):
    return hashlib.file_digest(path.open('rb'),'sha256').hexdigest()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source', type=Path, required=True)
    p.add_argument('--art', type=Path, required=True)
    p.add_argument('--audio', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    p.add_argument('--font', type=Path, default=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
    a = p.parse_args()
    if a.output.exists():
        p.error('Use a new output directory; finished media is never replaced.')
    a.output.mkdir(parents=True)
    meta = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(a.art)]))
    video = next(s for s in meta['streams'] if s['codec_type']=='video')
    if (video['width'],video['height'],video.get('r_frame_rate')) != (1920,1080,'30/1'):
        raise ValueError('Art picture must be 1920x1080 at 30 fps.')
    size = 880
    art = decode(['-i',str(a.art),'-an','-vf',
        'select=not(mod(n\\,3)),crop=1080:1080:420:0,scale=880:880:flags=lanczos',
        '-fps_mode','passthrough'])
    comparison = a.output/'comparison.mp4'
    enc = subprocess.Popen(['ffmpeg','-v','warning','-f','rawvideo','-pix_fmt','rgb24',
        '-s','1920x1080','-r','30','-i','pipe:0','-vf',
        'scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p',
        '-c:v','libx264','-preset','slow','-crf','16','-threads','4',
        '-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
        '-movflags','+faststart','-an',str(comparison)],stdin=subprocess.PIPE)
    font = ImageFont.truetype(str(a.font), 27)
    try:
        for shot_index, shot in enumerate(SHOTS):
            duration = shot['end']-shot['start']
            cx,cy = shot['center']
            filt = (f'crop=400:400:{cx-200}:{cy-200},setpts=(PTS-STARTPTS)*{6/duration:.12f},'
                'fps=30,select=not(mod(n\\,3)),scale=880:880:flags=lanczos')
            source = decode(['-ss',str(shot['start']),'-t',str(duration),'-i',str(a.source),
                '-an','-vf',filt,'-frames:v','60','-fps_mode','passthrough'])
            try:
                for j in range(60):
                    canvas = Image.new('RGB',(1920,1080),(3,6,9))
                    original = frame(source,size)
                    transformed = frame(art,size)
                    canvas.paste(original,(56,140))
                    canvas.paste(transformed,(984,140))
                    d = ImageDraw.Draw(canvas)
                    d.text((56,75),'ORIGINAL / DETAIL',font=font,fill=(206,214,222))
                    d.text((984,75),'ART / SAME MOMENT',font=font,fill=(206,214,222))
                    enc.stdin.write(canvas.tobytes())
                    if j == 40:
                        canvas.save(a.output/f'comparison-{shot["id"]}.jpg',quality=93)
            finally:
                source.stdout.close()
                if source.wait() != 0:
                    raise RuntimeError('Source decoder failed.')
        enc.stdin.close()
        if enc.wait() != 0 or art.wait() != 0:
            raise RuntimeError('Comparison encoding failed.')
    finally:
        for proc in [art, enc]:
            if proc.poll() is None:
                proc.terminate();proc.wait()
    concat = a.output/'concat.txt'
    def safe(path):
        return str(path.resolve()).replace("'", "'\\''")
    concat.write_text("file '"+safe(a.art)+"'\nfile '"+safe(comparison)+"'\n")
    final = a.output/'microcosmic-bloom.mp4'
    subprocess.run(['ffmpeg','-v','warning','-f','concat','-safe','0','-i',str(concat),
        '-i',str(a.audio),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac',
        '-b:a','224k','-t','32','-movflags','+faststart',str(final)],check=True)
    subprocess.run(['ffmpeg','-v','error','-i',str(final),'-f','null','-'],check=True)
    report = {'title':'Microcosmic Bloom','duration':32,'width':1920,'height':1080,'fps':30,
        'art_interval':[0,24],'comparison_interval':[24,32],
        'source_sha256':digest(a.source),'art_sha256':digest(a.art),'score_sha256':digest(a.audio),
        'output_sha256':digest(final),'output_bytes':final.stat().st_size,
        'comparison':{'source_crop_size':[400,400],'source_centers':[s['center'] for s in SHOTS],
            'frame_mapping':'Every third frame of each 180-frame art phase and the identically retimed source phase; 60 paired frames per phase.',
            'original_treatment':'Crop and Lanczos scale only. Art fields include their declared spatial and temporal smoothing.',
            'source_ranges':[[s['start'],s['end']] for s in SHOTS]},
        'full_decode':'passed','playback_review':'not performed','listening_review':'not performed'}
    (a.output/'delivery.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))


if __name__ == '__main__':
    main()
