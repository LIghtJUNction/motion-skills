import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {render,renderHero} from './film.mjs';
import {plan} from './plan.mjs';
const require=createRequire(import.meta.url);let Canvas;try{Canvas=require('@napi-rs/canvas');}catch{Canvas=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas'));}
const args=process.argv.slice(2),get=(k,d)=>{const i=args.indexOf('--'+k);return i<0?d:args[i+1];};
const width=+get('width',1920),height=+get('height',1080),fps=+get('fps',30),hero=args.includes('--hero'),draw=hero?renderHero:render;
const output=resolve(get('output','output/motion-skills-film.mp4'));mkdirSync(dirname(output),{recursive:true});
const canvas=Canvas.createCanvas(width,height),ctx=canvas.getContext('2d');
if(args.includes('--frames')){const times=JSON.parse(get('frames','[]'));for(const t of times){ctx.reset();draw(ctx,t,width,height);writeFileSync(output.replace(/\.png$/,`-${Number(t).toFixed(3)}.png`),canvas.toBuffer('image/png'));}console.log(`Rendered ${times.length} proof frames`);}
else{
 const start=+get('start',0),duration=+get('duration',hero?16:plan.duration),audio=get('audio',null);
 const a=['-hide_banner','-loglevel','warning','-y','-f','rawvideo','-pixel_format','rgba','-video_size',`${width}x${height}`,'-framerate',String(fps),'-i','pipe:0'];
 if(audio)a.push('-i',resolve(audio));a.push('-map','0:v:0','-c:v','libx264','-preset',get('preset','fast'),'-crf',get('crf','18'),'-pix_fmt','yuv420p','-threads','4');
 if(audio)a.push('-map','1:a:0','-c:a','aac','-b:a','192k');else a.push('-an');a.push('-t',String(duration),'-movflags','+faststart',output);
 const ff=spawn('ffmpeg',a,{stdio:['pipe','ignore','pipe']});let error='';ff.stderr.on('data',b=>error+=b.toString());ff.stdin.on('error',()=>{});const done=new Promise(r=>ff.on('close',r));
 const frames=Math.round(duration*fps),begin=Date.now();for(let i=0;i<frames;i++){ctx.reset();draw(ctx,start+i/fps,width,height);if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain');if(i%(fps*4)===0)console.log(`${i}/${frames} frames, ${((Date.now()-begin)/1000).toFixed(1)}s`);}ff.stdin.end();const code=await done;if(code)throw new Error(error);console.log(JSON.stringify({output,width,height,fps,duration,frames,seconds:(Date.now()-begin)/1000}));
}
