"""Encode the rendered scene with the unchanged mix and timed captions."""
import argparse
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def ass_time(seconds):
    cs=round(seconds*100)
    return f'{cs//360000}:{cs//6000%60:02d}:{cs//100%60:02d}.{cs%100:02d}'

def write_captions(plan, destination):
    header = '''[Script Info]
ScriptType: v4.00+
PlayResX: 960
PlayResY: 1280
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Dialogue,Noto Sans CJK SC,54,&H00FFFFFF,&H00FFFFFF,&H70231E1A,&H90000000,0,0,0,0,100,100,0,0,1,1.8,1,2,55,55,112,1
Style: Title,Noto Sans CJK SC,64,&H00FFFFFF,&H00FFFFFF,&H80231E1A,&H90000000,-1,0,0,0,100,100,2,0,1,1.2,1,2,50,50,135,1
Style: Credit,Noto Sans CJK SC,24,&H10FFFFFF,&H00FFFFFF,&H80231E1A,&H90000000,0,0,0,0,100,100,0,0,1,1,0,2,30,30,42,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
    events = []
    for cue in plan['captions']:
        text=cue['text'].replace('\n','\\N')
        events.append(f"Dialogue: 0,{ass_time(cue['start'])},{ass_time(cue['end'])},Dialogue,,0,0,0,,{{\\fad(70,100)}}{text}")
    events.append('Dialogue: 1,0:00:13.20,0:00:14.80,Title,,0,0,0,,{\\fad(220,120)}这张不许发')
    events.append('Dialogue: 1,0:00:12.50,0:00:14.80,Credit,,0,0,0,,{\\fad(200,100)}Rain Rig (CC) Blender Foundation | studio.blender.org\\NCC BY 4.0 · Animation & shader adaptation')
    destination.write_text(header+'\n'.join(events)+'\n')

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--render-root',type=Path,default=ROOT)
    parser.add_argument('--output',type=Path,default=ROOT/'this-photo-is-private.mp4')
    parser.add_argument('--plan',type=Path,default=ROOT/'timeline.json')
    args=parser.parse_args()
    root=args.render_root.resolve()
    plan=json.loads(args.plan.read_text())
    subtitles=root/'film.ass'
    write_captions(plan,subtitles)
    filters="drawbox=color=white@0.28:t=fill:enable='between(t,7.3333,7.3749)',ass=film.ass,fade=t=out:st=14.8:d=0.2"
    args.output.parent.mkdir(parents=True,exist_ok=True)
    cmd=['ffmpeg','-y','-hide_banner','-loglevel','warning',
        '-framerate',str(plan['fps']),'-start_number','1','-i','frames/frame-%04d.png',
        '-i','mix.wav','-vf',filters,'-c:v','libx264','-preset','medium','-crf','18',
        '-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-ac','2',
        '-t',str(plan['duration']),'-movflags','+faststart',
        '-metadata','title='+plan['title'],
        '-metadata','comment=Rain Rig (CC) Blender Foundation | studio.blender.org | CC BY 4.0. Original animation and shader adaptation.',
        str(args.output.resolve())]
    subprocess.run(cmd,cwd=root,check=True)

if __name__=='__main__':
    main()
