#!/usr/bin/env python3
"""Encode the complete Pocket Band frame sequence with its shared-clock score."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import wave


def run(command):
    subprocess.run(command, check=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--frames', type=Path, required=True)
    p.add_argument('--pattern', default='frame_%05d.png')
    p.add_argument('--start-number', type=int, default=0)
    p.add_argument('--timeline', type=Path, default=Path(__file__).with_name('timeline.json'))
    p.add_argument('--audio', type=Path, default=Path(__file__).with_name('audio')/'pocket-band.wav')
    p.add_argument('--output', type=Path, required=True)
    args = p.parse_args()
    plan = json.loads(args.timeline.read_text())
    fps, duration = plan['fps'], plan['duration']
    total = round(fps * duration)
    if abs(total / fps - duration) > 1e-9:
        raise ValueError('The timeline must end on a video frame boundary')
    missing = [str(args.frames/(args.pattern % f))
               for f in range(args.start_number, args.start_number+total)
               if not (args.frames/(args.pattern % f)).is_file()]
    if missing:
        raise ValueError(f'{len(missing)} frames missing; first: {missing[0]}')
    with wave.open(str(args.audio)) as w:
        audio_duration = w.getnframes()/w.getframerate()
        if abs(audio_duration-duration) > 1/w.getframerate():
            raise ValueError(f'Audio {audio_duration}s does not match picture {duration}s')
    args.output.parent.mkdir(parents=True,exist_ok=True)
    run(['ffmpeg','-hide_banner','-loglevel','warning','-y',
         '-framerate',str(fps),'-start_number',str(args.start_number),
         '-i',str(args.frames/args.pattern),'-i',str(args.audio),
         '-map','0:v:0','-map','1:a:0','-c:v','libx264','-crf','18',
         '-preset','slow','-vf','scale=out_color_matrix=bt709:out_range=tv',
         '-pix_fmt','yuv420p','-c:a','aac','-b:a','192k',
         '-ar','48000','-t',str(duration),'-movflags','+faststart',
         '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
         str(args.output)])
    raw=subprocess.check_output(['ffprobe','-v','error','-count_frames',
        '-show_entries','format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_frames,sample_rate,channels,duration',
        '-of','json',str(args.output)],text=True)
    probe=json.loads(raw)
    video=next(s for s in probe['streams'] if s['codec_type']=='video')
    audio=next(s for s in probe['streams'] if s['codec_type']=='audio')
    if int(video['nb_read_frames'])!=total:
        raise ValueError(f'Encoded {video["nb_read_frames"]} frames; expected {total}')
    if (video['width'],video['height'])!=(plan['width'],plan['height']):
        raise ValueError('Encoded dimensions differ from timeline')
    if abs(float(audio['duration'])-duration)>0.05:
        raise ValueError('Encoded audio tail is incomplete')
    run(['ffmpeg','-hide_banner','-v','error','-i',str(args.output),'-f','null','-'])
    args.output.with_suffix('.probe.json').write_text(json.dumps(probe,indent=2)+'\n')
    print(raw)


if __name__=='__main__':
    main()
