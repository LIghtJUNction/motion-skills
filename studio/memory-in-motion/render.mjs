import {createCanvas} from '@napi-rs/canvas';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {render,rawPlan} from './scene.mjs';

const opts=Object.fromEntries(process.argv.slice(2).map(x=>{const j=x.indexOf('=');return j<0?[x.replace(/^--/,''),true]:[x.slice(0,j).replace(/^--/,''),x.slice(j+1)];}));
const root=dirname(fileURLToPath(import.meta.url));
const width=Number(opts.width??1920),height=Number(opts.height??1080),fps=Number(opts.fps??60),start=Number(opts.start??0),duration=Number(opts.duration??40);
const out=resolve(root,opts.out??'delivery/memory-vram-swap.mp4');
mkdirSync(dirname(out),{recursive:true});
const canvas=createCanvas(width,height),ctx=canvas.getContext('2d');
function draw(t){ctx.reset();render(ctx,t,width,height,rawPlan);}
if(opts.poster!==undefined){draw(Number(opts.poster));writeFileSync(out,canvas.toBuffer('image/png'));console.log('poster',out);process.exit(0);}
if(opts.sheet){
 const times=String(opts.sheet).split(',').map(Number),cols=Number(opts.cols??4),rows=Math.ceil(times.length/cols),tw=480,th=270;
 const sheet=createCanvas(cols*tw,rows*(th+30)),s=sheet.getContext('2d');s.fillStyle='#dcded7';s.fillRect(0,0,sheet.width,sheet.height);
 for(let i=0;i<times.length;i++){draw(times[i]);let x=i%cols*tw,y=Math.floor(i/cols)*(th+30);s.drawImage(canvas,x,y,tw,th);s.font='15px sans-serif';s.fillStyle='#121612';s.fillText(times[i].toFixed(3)+'s',x+12,y+th+21);}
 writeFileSync(out,sheet.toBuffer('image/png'));console.log('sheet',out);process.exit(0);
}
const audio=opts.audio===false||opts.silent?null:resolve(root,'audio/score.wav');
const args=['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',`${width}x${height}`,'-framerate',String(fps),'-i','pipe:0'];
if(audio)args.push('-ss',String(start),'-i',audio);
args.push('-map','0:v:0','-c:v','libx264','-preset',opts.preset??'medium','-crf',String(opts.crf??18),'-pix_fmt','yuv420p','-threads','4');
if(audio)args.push('-map','1:a:0','-c:a','aac','-b:a','256k');else args.push('-an');
args.push('-t',String(duration),'-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',out);
const p=spawn('ffmpeg',args,{stdio:['pipe','inherit','pipe']});let errors='';p.stderr.on('data',b=>errors+=b.toString());p.stdin.on('error',()=>{});
const done=new Promise(res=>p.on('close',res));const n=Math.round(fps*duration),wall=Date.now();
for(let i=0;i<n;i++){
 draw(start+i/fps);if(!p.stdin.write(canvas.data()))await once(p.stdin,'drain');
 if(i%Math.round(fps*2)===0)console.log(`${i}/${n} frames, ${(Date.now()-wall)/1000}s elapsed`);
}
p.stdin.end();const code=await done;if(code!==0)throw Error(errors);
console.log(`Saved ${out}; ${n} frames; ${(Date.now()-wall)/1000}s render time`);
