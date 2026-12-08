#!/usr/bin/env python3
"""Assemble the authored Coiled Light picture, typography and Csound score.

The three-dimensional picture comes from Cycles. This finishing pass preserves
the shared plan's reading intervals and delivers H.264/AAC in Rec.709.
"""
import argparse
import json
from pathlib import Path
import subprocess
import urllib.request

HERE=Path(__file__).resolve().parent
FONT_URL='https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf'
# The picture input has already been converted from Blender JPEGs. Preserve
# its limited range while finishing, rather than applying a second full-range squeeze.
BT709_FINISH_FILTER=('scale=in_range=limited:out_range=limited:'
                     'in_color_matrix=bt709:out_color_matrix=bt709,format=yuv420p,'
                     'setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709')

def run(args):
    result=subprocess.run([str(x) for x in args],capture_output=True,text=True)
    if result.returncode:
        raise RuntimeError(result.stderr[-8000:])
    return result

def fonts(directory):
    directory.mkdir(parents=True,exist_ok=True)
    medium=directory/'SpaceGrotesk-Medium.ttf'
    semibold=directory/'SpaceGrotesk-SemiBold.ttf'
    if not medium.exists() or not semibold.exists():
        from fontTools.ttLib import TTFont
        from fontTools.varLib.instancer import instantiateVariableFont
        source=directory/'SpaceGrotesk.ttf'
        if not source.exists():urllib.request.urlretrieve(FONT_URL,source)
        for target,weight in ((medium,500),(semibold,600)):
            font=TTFont(str(source))
            instantiateVariableFont(font,{'wght':weight},inplace=True).save(str(target))
    return medium,semibold

def filter_text(plan,font_dir,work,at=None):
    medium,semibold=fonts(font_dir)
    filters=[]
    instant='t' if at is None else str(at)
    for item in plan['text']:
        enter,start,end,leave=(item[x] for x in ('enter','readable_from','readable_until','exit'))
        attack=max(start-enter,.0001)
        release=max(leave-end,.0001)
        alpha=f"max(0,min(1,min(({instant}-{enter})/{attack},({leave}-{instant})/{release})))"
        if end==plan['video']['duration']:
            alpha=f"max(0,min(1,({instant}-{enter})/{attack}))"
        parts=[(item['text'],100,900,62,medium)]
        if item['id']=='wordmark':
            parts=[('motion',120,330,184,semibold),('skills',120,517,184,semibold)]
        elif item['id']=='tagline':
            parts=[(item['text'],132,760,36,medium)]
        for index,(text,x,y,size,font) in enumerate(parts):
            textfile=work/f"{item['id']}-{index}.txt"
            textfile.write_text(text)
            shift=f"{y}+14*(1-max(0,min(1,({instant}-{enter})/{attack})))"
            filters.append(f"drawtext=fontfile='{font}':textfile='{textfile}':fontsize={size}:fontcolor=0xF4F1F8:x={x}:y='{shift}':alpha='{alpha}':shadowcolor=black@0.28:shadowx=0:shadowy=2")
    return ','.join(filters)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--video')
    p.add_argument('--audio')
    p.add_argument('--still')
    p.add_argument('--at',type=float,default=33.5)
    p.add_argument('--output',required=True)
    p.add_argument('--plan',default=str(HERE/'plan.json'))
    p.add_argument('--font-dir')
    args=p.parse_args()
    plan=json.loads(Path(args.plan).read_text())
    out=Path(args.output).resolve()
    out.parent.mkdir(parents=True,exist_ok=True)
    work=out.parent/'typography'
    work.mkdir(exist_ok=True)
    font_dir=Path(args.font_dir).resolve() if args.font_dir else work/'fonts'
    filters=filter_text(plan,font_dir,work,args.at if args.still else None)
    if not args.still:
        filters+=','+BT709_FINISH_FILTER
    filter_file=work/'finish.ffmpeg'
    filter_file.write_text(filters)
    command=['ffmpeg','-hide_banner','-loglevel','error','-y']
    if args.still:
        command+=['-i',args.still,'-filter_script:v',filter_file,'-frames:v','1',out]
    else:
        if not args.video or not args.audio:p.error('--video and --audio are required for the film')
        command+=['-i',args.video,'-i',args.audio,'-filter_script:v',filter_file,
                  '-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','slow',
                  '-crf','19','-pix_fmt','yuv420p','-r',str(plan['video']['fps']),
                  '-c:a','aac','-b:a','320k','-ar','48000','-ac','2',
                  '-color_range','tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
                  '-t',str(plan['video']['duration']),'-movflags','+faststart',out]
    run(command)
    print(json.dumps({'output':str(out),'bytes':out.stat().st_size,'typography':'Space Grotesk','mode':'poster' if args.still else 'film'}))

if __name__=='__main__':main()
