#!/usr/bin/env python3
"""Render the scene, synthesize its score and encode the delivery from one plan."""
import argparse
import json
import shutil
import subprocess
import sys
from fractions import Fraction
from pathlib import Path

HERE=Path(__file__).resolve().parent

def run(command):
    subprocess.run([str(part) for part in command],check=True)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--device',choices=['CPU','CUDA','OPTIX'],default='CPU')
    parser.add_argument('--denoise',action='store_true')
    parser.add_argument('--samples',type=int,default=128)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--reuse-frames',action='store_true',help='Encode an existing complete frame sequence.')
    args=parser.parse_args()
    plan=json.loads((HERE/'plan.json').read_text())
    video=plan['video'];fps=video['fps'];total=round(video['duration']*fps)
    output=args.output.resolve();output.mkdir(parents=True,exist_ok=True)
    frames=output/'frames'
    for executable in ('blender','ffmpeg','ffprobe'):
        if not shutil.which(executable):raise SystemExit(f'Missing required executable: {executable}')
    if not args.reuse_frames:
        command=['blender','--background','--threads','8','--python-exit-code','1',
                 '--python',HERE/'render.py','--','--frames',f'1:{total}',
                 '--width',video['width'],'--samples',args.samples,'--device',args.device,
                 '--output',frames]
        if args.denoise:command.append('--denoise')
        run(command)
    missing=[f for f in range(1,total+1) if not (frames/f'{f:04d}.png').is_file()]
    if missing:raise SystemExit(f'Incomplete rendered sequence; missing frames: {missing[:12]}')
    run([sys.executable,HERE/'soundtrack.py','--output',output])
    film=output/'yubikey-material-film.mp4'
    run(['ffmpeg','-y','-hide_banner','-loglevel','warning','-framerate',fps,'-start_number','1',
         '-i',frames/'%04d.png','-i',output/'soundtrack.wav','-frames:v',total,
         '-vf',f"curves=master='{plan['grade']['master_curve']}',scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
         '-c:v','libx264','-preset','slow','-crf','17','-profile:v','high',
         '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
         '-color_range','tv','-c:a','aac','-b:a','160k','-ar','48000',
         '-t',video['duration'],'-movflags','+faststart',
         '-metadata','title=YubiKey — Material / 01',film])
    probe=subprocess.run(['ffprobe','-v','error','-show_streams','-show_format',
                          '-of','json',str(film)],capture_output=True,text=True,check=True)
    (output/'encoded-streams.json').write_text(probe.stdout)
    encoded=json.loads(probe.stdout)
    picture=next((s for s in encoded['streams'] if s['codec_type']=='video'),None)
    sound=next((s for s in encoded['streams'] if s['codec_type']=='audio'),None)
    if not picture or not sound:raise SystemExit('Delivery must contain both video and audio streams')
    expected=(video['width'],video['height'],total,'h264','yuv420p')
    actual=(picture['width'],picture['height'],int(picture['nb_frames']),picture['codec_name'],picture['pix_fmt'])
    if actual!=expected:raise SystemExit(f'Encoded video contract mismatch: {actual} != {expected}')
    if Fraction(picture['avg_frame_rate'])!=Fraction(str(fps)):raise SystemExit('Encoded frame rate mismatch')
    if abs(float(encoded['format']['duration'])-video['duration'])>1/fps:raise SystemExit('Encoded duration mismatch')
    if sound['codec_name']!='aac' or sound['channels']!=2 or int(sound['sample_rate'])!=48000:
        raise SystemExit('Encoded audio contract mismatch')
    print(film)

if __name__=='__main__':main()
