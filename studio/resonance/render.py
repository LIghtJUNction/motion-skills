"""Deterministic still or movie export; scene and score share plan.json."""
import argparse, json, math, subprocess, sys, time
from pathlib import Path
import skia
from scene import PLAN, W, H, render

ROOT=Path(__file__).resolve().parent

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--width',type=int,default=W)
    p.add_argument('--fps',type=int,default=PLAN['fps'])
    p.add_argument('--start',type=float,default=0)
    p.add_argument('--end',type=float,default=PLAN['duration'])
    p.add_argument('--still',type=float)
    p.add_argument('--audio',type=Path)
    p.add_argument('--crf',type=int,default=18)
    args=p.parse_args()
    events_path=ROOT/'score-events.json'
    events=json.loads(events_path.read_text()) if events_path.exists() else {'notes':[],'hits':[]}
    width=args.width;height=round(width*H/W/2)*2
    surface=skia.Surface(width,height);c=surface.getCanvas()
    def draw(t):
        c.save();c.scale(width/W,height/H);render(c,t,events);c.restore()
        return surface
    args.out.parent.mkdir(parents=True,exist_ok=True)
    if args.still is not None:
        draw(args.still).makeImageSnapshot().save(str(args.out),skia.kPNG)
        print(str(args.out));return
    count=round((args.end-args.start)*args.fps)
    command=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',f'{width}x{height}','-framerate',str(args.fps),'-i','pipe:0']
    if args.audio:
        command+=['-ss',str(args.start),'-i',str(args.audio),'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','256k']
    command+=['-c:v','libx264','-preset','medium','-crf',str(args.crf),'-pix_fmt','yuv420p','-threads','2','-t',str(count/args.fps),'-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',str(args.out)]
    proc=subprocess.Popen(command,stdin=subprocess.PIPE)
    began=time.time()
    try:
        for frame in range(count):
            draw(args.start+frame/args.fps)
            pixels=surface.toarray(colorType=skia.ColorType.kRGBA_8888_ColorType)
            proc.stdin.write(pixels.tobytes())
            if frame%max(1,args.fps*2)==0:
                print(json.dumps({'frame':frame,'total':count,'seconds':round(time.time()-began,1)}),flush=True)
        proc.stdin.close()
        if proc.wait()!=0:raise RuntimeError('FFmpeg export failed')
    except BaseException:
        if proc.poll() is None:proc.kill()
        raise
    print(json.dumps({'output':str(args.out),'frames':count,'duration':count/args.fps,'width':width,'height':height,'wall_seconds':round(time.time()-began,2)}),flush=True)

if __name__=='__main__':main()
