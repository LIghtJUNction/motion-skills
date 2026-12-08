#!/usr/bin/env node
/** Reproducible media export. Generated fonts, audio and media remain outside Git. */
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
process.chdir(root);
const out=resolve(root,'dist/showreel');
const font=resolve(out,'fonts/SpaceGrotesk.ttf');
const fontHash='acad6de1fc93436f5c0f1f4137751ef04f1aea3063e7036535970ffcfbd79f72';
const fontURL='https://raw.githubusercontent.com/google/fonts/2861cb7b12f90c0a294a12ed666e381e2211872f/ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf';
const argv=new Set(process.argv.slice(2));
for(const flag of argv)if(!['--preview','--proof','--help'].includes(flag))throw new Error(`Unknown flag: ${flag}`);
if(argv.has('--help')){console.log('node tools/render-showreel.mjs [--preview | --proof]\nDefault: 72s 1080p film, 12s GIF trailer and release manifest.');process.exit(0);}
await mkdir(dirname(font),{recursive:true});
let fontBytes;
try{fontBytes=await readFile(font);}catch{
  const response=await fetch(fontURL,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw new Error(`Typeface download failed: ${response.status}`);
  fontBytes=Buffer.from(await response.arrayBuffer());
}
if(createHash('sha256').update(fontBytes).digest('hex')!==fontHash)throw new Error('Space Grotesk font checksum changed; review the source before updating.');
await writeFile(font,fontBytes);
await writeFile(resolve(out,'fonts/SOURCE.txt'),`Space Grotesk, Florian Karsten. SIL Open Font License 1.1.\n${fontURL}\nSHA-256 ${fontHash}\nLicense: https://github.com/google/fonts/blob/main/ofl/spacegrotesk/OFL.txt\n`);
function run(command,args){return new Promise((resolvePromise,reject)=>{const child=spawn(command,args,{cwd:root,stdio:'inherit'});child.on('error',reject);child.on('close',code=>code===0?resolvePromise():reject(new Error(`${command} exited ${code}`)));});}

if(argv.has('--proof')){
  const {createCanvas}=await import('@napi-rs/canvas');
  const {render,defaultPlan}=await import('../studio/showreel/film.mjs');
  const times=[1.8,6.6,11.4,14.4,17.4,19.8,22.2,24,25.8,28.8,32.4,34.5,36,37.8,39,40.8,43.5,45.6,49.8,54,58.8,65.4,69];
  const sheet=createCanvas(1600,Math.ceil(times.length/4)*260),sc=sheet.getContext('2d');
  sc.fillStyle='#ecece8';sc.fillRect(0,0,sheet.width,sheet.height);
  await mkdir(resolve(out,'proof'),{recursive:true});
  for(let i=0;i<times.length;i++){
    const canvas=createCanvas(1600,900),ctx=canvas.getContext('2d');
    render(ctx,times[i],1600,900,defaultPlan);
    await writeFile(resolve(out,'proof',`${times[i].toFixed(2)}.png`),canvas.toBuffer('image/png'));
    const x=(i%4)*400,y=Math.floor(i/4)*260;
    sc.drawImage(canvas,x,y,400,225);sc.fillStyle='#26302a';sc.font='18px DejaVu Sans';sc.fillText(`${times[i].toFixed(1)}s`,x+12,y+249);
  }
  await writeFile(resolve(out,'proof/contact-sheet.png'),sheet.toBuffer('image/png'));console.log('Saved source-frame proof sheet.');process.exit(0);
}

const plan=JSON.parse(await readFile('studio/showreel/plan.json','utf8'));
await run(process.execPath,['tools/showreel-score.mjs','--plan','studio/showreel/plan.json','--output',resolve(out,'score.wav')]);
if(argv.has('--preview')){
  const ratio=.5;plan.video.width=960;plan.video.height=540;plan.video.fps=24;
  for(const text of plan.text)for(const key of ['x','y','width','height'])text.bounds[key]*=ratio;
  const previewPlan=resolve(out,'preview-plan.json');await writeFile(previewPlan,JSON.stringify(plan,null,2)+'\n');
  await run(process.execPath,['tools/render.mjs','--scene','studio/showreel/film.mjs','--plan',previewPlan,'--audio',resolve(out,'score.wav'),'--output',resolve(out,'preview.mp4'),'--force']);
  process.exit(0);
}

await run(process.execPath,['tools/render.mjs','--scene','studio/showreel/film.mjs','--plan','studio/showreel/plan.json','--audio',resolve(out,'score.wav'),'--output',resolve(out,'motion-skills-film.mp4'),'--force']);
await run(process.execPath,['tools/render.mjs','--scene','studio/showreel/hero.mjs','--duration','12','--width','1280','--height','720','--fps','18','--output',resolve(out,'hero-source.mp4'),'--force']);
await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',resolve(out,'hero-source.mp4'),'-filter_complex','fps=18,scale=1200:675:flags=lanczos,split[scene][colors];[colors]palettegen=stats_mode=diff:max_colors=128[palette];[scene][palette]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle','-loop','0',resolve(out,'motion-skills-film.gif')]);
const assets=[];
for(const name of ['motion-skills-film.mp4','motion-skills-film.gif']){const bytes=await readFile(resolve(out,name));assets.push({name,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
if(assets[1].size>20*1024*1024)throw new Error('Hero GIF exceeds 20 MiB; shorten or optimize the preview before publication.');
const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const manifest={schema_version:1,repository:'LIghtJUNction/motion-skills',release:'showreel-2026-12-08-v1',source,title:plan.title,video:plan.video,preview:{duration:12,width:1200,height:675,fps:18,full_film:false},font:{name:'Space Grotesk',sha256:fontHash,license:'OFL-1.1'},techniques:plan.creative.selected_skills,assets};
await writeFile(resolve(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const inspectionRoot=await mkdtemp(resolve(out,'review-'));
await run(process.execPath,['skills/motion-skills/scripts/inspect-delivery.mjs','--video',resolve(out,'motion-skills-film.mp4'),'--plan','studio/showreel/plan.json','--out',resolve(inspectionRoot,'inspection')]);
console.log(JSON.stringify({source,assets},null,2));
