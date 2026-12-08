#!/usr/bin/env node
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {render,plan} from './scene.mjs';
const root=dirname(fileURLToPath(import.meta.url)), require=createRequire(import.meta.url);
let canvasModule;try{canvasModule=require('@napi-rs/canvas')}catch{canvasModule=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'', '@napi-rs/canvas'))}
const {createCanvas,GlobalFonts}=canvasModule;
const args=process.argv.slice(2);function option(name,fallback){const i=args.indexOf(name);return i<0?fallback:args[i+1]}
GlobalFonts.registerFromPath(process.env.CJK_FONT_PATH||'/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','Noto Sans CJK SC');
const width=Number(option('--width',plan.width)),height=Number(option('--height',plan.height)),fps=Number(option('--fps',plan.fps));
const out=resolve(option('--output',join(root,'chinese-nailed-it.mp4'))),still=option('--still',null),duration=Number(option('--duration',plan.duration));
await mkdir(dirname(out),{recursive:true});
const canvas=createCanvas(width,height),ctx=canvas.getContext('2d');
if(still!==null){render(ctx,Number(still),width,height);await writeFile(out,canvas.toBuffer('image/png'));console.log(JSON.stringify({output:out,time:Number(still),width,height}));process.exit(0)}
const ffargs=['-y','-hide_banner','-loglevel','warning','-f','rawvideo','-pixel_format','rgba','-video_size',`${width}x${height}`,'-framerate',String(fps),'-i','pipe:0','-i',option('--audio',join(root,'audio/mix.wav')),'-i',join(root,'captions.srt'),'-map','0:v','-map','1:a','-map','2:0','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-threads','4','-c:a','aac','-b:a','192k','-c:s','mov_text','-metadata:s:s:0','language=zho','-metadata','title=中文？拿捏！','-metadata','comment=Original cartoon comedy. Stock synthetic voices.','-t',String(duration),'-movflags','+faststart',out];
const ff=spawn('ffmpeg',ffargs,{stdio:['pipe','ignore','pipe']});let err='';ff.stderr.on('data',d=>{err+=d.toString()});let encoderError=null;ff.stdin.on('error',e=>{encoderError=e});
const done=new Promise(r=>ff.once('close',r));
for(let i=0;i<Math.ceil(duration*fps);i++){
 ctx.reset();render(ctx,i/fps,width,height);
 if(encoderError)throw encoderError;
 if(!ff.stdin.write(canvas.data()))await Promise.race([once(ff.stdin,'drain'),done]);
 if(i%(fps*5)===0)console.log(`Rendered ${(i/fps).toFixed(1)} / ${duration} s`);
}
ff.stdin.end();const code=await done;if(code!==0)throw new Error(err||`FFmpeg exited ${code}`);
console.log(JSON.stringify({output:out,duration,width,height,fps}));
