import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {render,renderHero,plan} from './film.mjs';
const require=createRequire(import.meta.url);let Canvas;
try{Canvas=require('@napi-rs/canvas')}catch(e){if(!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES)throw e;Canvas=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas'));}
const args=process.argv.slice(2),get=(k,d)=>{const i=args.indexOf('--'+k);return i<0?d:args[i+1]};
const w=+get('width',1920),h=+get('height',1080),fps=+get('fps',30),hero=args.includes('--hero'),draw=hero?renderHero:render;
const output=resolve(get('output','dist/golden-ratio/between-ratios.mp4'));mkdirSync(dirname(output),{recursive:true});
const canvas=Canvas.createCanvas(w,h),ctx=canvas.getContext('2d');
if(args.includes('--proof')){
 const sample=plan.shots.map(s=>({id:s.id,time:(s.start+s.end)/2,mode:s.mode}));
 const sw=1600,cw=400,ch=245,sheet=Canvas.createCanvas(sw,Math.ceil(sample.length/4)*ch),sc=sheet.getContext('2d');sc.fillStyle='#eee9df';sc.fillRect(0,0,sw,sheet.height);
 for(const [i,s]of sample.entries()){ctx.reset();render(ctx,s.time,w,h);const x=i%4*cw,y=Math.floor(i/4)*ch;sc.drawImage(canvas,x,y,cw,225);sc.fillStyle='#151917';sc.font='14px DejaVu Sans';sc.fillText(`${s.id} ${s.mode} ${s.time.toFixed(2)}s`,x+10,y+241);writeFileSync(join(dirname(output),`${s.id}.png`),canvas.toBuffer('image/png'));}writeFileSync(output,sheet.toBuffer('image/png'));console.log(JSON.stringify({proofFrames:sample.length,output}));
}else if(args.includes('--frames')){for(const t of JSON.parse(get('frames','[]'))){ctx.reset();draw(ctx,t,w,h);writeFileSync(output.replace(/\.png$/,`-${Number(t).toFixed(3)}.png`),canvas.toBuffer('image/png'));}console.log('Frames rendered');}
else{
 const start=+get('start',0),duration=+get('duration',hero?12:plan.duration),audio=get('audio',null);
 const a=['-hide_banner','-loglevel','warning','-y','-f','rawvideo','-pixel_format','rgba','-video_size',`${w}x${h}`,'-framerate',String(fps),'-i','pipe:0'];if(audio)a.push('-i',resolve(audio));a.push('-map','0:v:0','-c:v','libx264','-preset',get('preset','fast'),'-crf',get('crf','19'),'-pix_fmt','yuv420p','-threads','4');if(audio)a.push('-map','1:a:0','-c:a','aac','-b:a','192k');else a.push('-an');a.push('-t',String(duration),'-movflags','+faststart',output);
 const ff=spawn('ffmpeg',a,{stdio:['pipe','ignore','pipe']});let error='';ff.stderr.on('data',b=>error+=b);ff.stdin.on('error',()=>{});const done=new Promise(r=>ff.on('close',r));const frames=Math.round(duration*fps),begin=Date.now();
 for(let i=0;i<frames;i++){ctx.reset();draw(ctx,start+i/fps,w,h);if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain');if(i%(fps*4)===0)console.log(`${i}/${frames} frames, ${((Date.now()-begin)/1000).toFixed(1)}s`);}ff.stdin.end();const code=await done;if(code)throw new Error(error);console.log(JSON.stringify({output,width:w,height:h,fps,duration,frames,seconds:(Date.now()-begin)/1000}));
}
