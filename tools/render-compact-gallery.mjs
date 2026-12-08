#!/usr/bin/env node
// Render one compact, looping mosaic directly from the original scene exports.
import { createRequire } from 'node:module';
import { readFile, mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const m=JSON.parse(await readFile(join(root,'studio/gallery/manifest.json'),'utf8'));
const c=m.compact;
const out=resolve(process.argv[2]||join(root,'dist/gallery-compact'));
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const {width,height,fps,duration,colors,max_bytes,asset}=c;
if(m.panels.length!==13 || width%4 || height%4) throw new Error('The 4×4 mosaic requires a 2×2 lead tile and 12 small tiles.');
await mkdir(out,{recursive:true});
const canvas=createCanvas(width,height), ctx=canvas.getContext('2d');
const w=width/4,h=height/4,gap=2;
const positions=[[0,0,2,2],...Array.from({length:16},(_,i)=>[i%4,Math.floor(i/4),1,1]).filter(([x,y])=>x>=2||y>=2)];
const scenes=await Promise.all(m.panels.map(async (p,i)=>{
  const scene=(await import(pathToFileURL(join(root,'studio/gallery',p.module)).href))[p.export];
  const [x,y,cols,rows]=positions[i];
  const tile=createCanvas(w*cols-gap,h*rows-gap);
  return {scene,x:x*w+gap/2,y:y*h+gap/2,tile,tc:tile.getContext('2d')};
}));
const movie=join(out,'.mosaic.mkv'), palette=join(out,'.palette.png'), final=join(out,asset);
const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg';
const run=options=>execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...options],{stdio:['ignore','ignore','pipe']});
const frames=Math.round(duration*fps);
const proc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-framerate',String(fps),'-i','pipe:0','-an','-c:v','ffv1','-threads','2',movie],{stdio:['pipe','ignore','pipe']});
let error='',failed;
proc.stderr.on('data',b=>error=(error+b).slice(-8192));
proc.stdin.on('error',e=>failed=e);
const ended=new Promise(done=>{proc.once('close',done);proc.once('error',e=>{failed=e;done(-1);});});
try {
  for(let i=0;i<frames;i++){
    if(failed||proc.exitCode!==null) throw new Error(error||String(failed));
    ctx.reset();ctx.fillStyle='#101318';ctx.fillRect(0,0,width,height);
    for(const {scene,x,y,tile,tc} of scenes){
      tc.reset();tc.scale(tile.width/1200,tile.height/720);scene(tc,i/fps*m.duration/duration);
      ctx.drawImage(tile,x,y);
    }
    if(i===Math.round(frames/3)) await writeFile(join(out,'mosaic-preview.png'),canvas.toBuffer('image/png'));
    if(!proc.stdin.write(canvas.data())) await Promise.race([once(proc.stdin,'drain'),ended]);
  }
  proc.stdin.end();
  if(await ended!==0||failed)throw new Error(error||String(failed));
  run(['-i',movie,'-vf','palettegen=max_colors='+colors+':stats_mode=full','-frames:v','1','-threads','1',palette]);
  run(['-i',movie,'-i',palette,'-lavfi','paletteuse=dither=none:diff_mode=rectangle','-threads','2','-loop','0',final]);
  run(['-xerror','-i',final,'-f','null','-']);
  const size=(await stat(final)).size;
  if(size>max_bytes)throw new Error('Mosaic exceeds budget: '+size+' > '+max_bytes);
  const report={release:c.release,source:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),assets:[{name:asset,size,sha256:createHash('sha256').update(await readFile(final)).digest('hex'),width,height,frames,duration}]};
  await writeFile(join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
  console.log(asset+': '+size+' bytes, '+width+'×'+height+', '+frames+' frames');
} finally {proc.stdin.destroy();if(proc.exitCode===null)proc.kill('SIGTERM');await ended;await Promise.all([movie,palette].map(p=>rm(p,{force:true})))}
