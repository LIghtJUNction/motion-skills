"""Produce the score, independent video ranges, and one continuous audio mix."""
import argparse, concurrent.futures, json, subprocess, sys, time
from pathlib import Path

ROOT=Path(__file__).resolve().parent

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--output',type=Path,default=ROOT/'output')
    ap.add_argument('--workers',type=int,default=4)
    ap.add_argument('--width',type=int,default=1080)
    ap.add_argument('--fps',type=int,default=60)
    args=ap.parse_args()
    out=args.output.resolve();out.mkdir(parents=True,exist_ok=True)
    parts=out/'parts';parts.mkdir(exist_ok=True)
    subprocess.run([sys.executable,str(ROOT/'score.py'),'--output',str(out)],check=True)
    # These boundaries partition the film exactly, and include every difficult
    # passage. They are export ranges; artistic cuts remain in plan.json.
    ranges=[(0,6.5),(6.5,13.5),(13.5,16),(16,19),(19,21),(21,23),(23,25.25),(25.25,27.5),(27.5,32)]
    started=time.monotonic()
    def work(item):
        i,(start,end)=item
        target=parts/f'{i:02d}.mp4'
        with (parts/f'{i:02d}.log').open('w') as log:
            subprocess.run([sys.executable,str(ROOT/'render.py'),'--out',str(target),'--start',str(start),'--end',str(end),'--width',str(args.width),'--fps',str(args.fps)],stdout=log,stderr=subprocess.STDOUT,check=True)
        return {'part':i,'start':start,'end':end,'elapsed':round(time.monotonic()-started,1)}
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1,args.workers)) as pool:
        for fut in concurrent.futures.as_completed([pool.submit(work,x) for x in enumerate(ranges)]):
            print(json.dumps(fut.result()),flush=True)
    concat=parts/'concat.txt'
    concat.write_text(''.join(f"file '{i:02d}.mp4'\n" for i in range(len(ranges))))
    final=out/'resonance-music.mp4'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(concat),'-i',str(out/'mix.wav'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-t','32','-movflags','+faststart',str(final)],check=True)
    print(json.dumps({'output':str(final),'bytes':final.stat().st_size,'elapsed':round(time.monotonic()-started,1)}),flush=True)

if __name__=='__main__':main()
