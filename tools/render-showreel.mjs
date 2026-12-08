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
if(argv.has('--help')){console.log('node tools/render-showreel.mjs [--preview | --proof]\nDefault: 86s 1080p film, 144 looks, 12s GIF trailer and release manifest.');process.exit(0);}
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
  const {render,sourcePlan}=await import('../studio/showreel/film.mjs');
  await mkdir(resolve(out,'proof'),{recursive:true});
  for(let page=0;page<7;page++){
    const shots=sourcePlan.shots.slice(page*24,(page+1)*24);if(!shots.length)continue;
    const sheet=createCanvas(1600,Math.ceil(shots.length/4)*252),sc=sheet.getContext('2d');
    sc.fillStyle='#161e24';sc.fillRect(0,0,sheet.width,sheet.height);
    for(let i=0;i<shots.length;i++){
      const shot=shots[i],time=shot.start+(shot.end-shot.start)*.52;
      const canvas=createCanvas(1600,900),ctx=canvas.getContext('2d');render(ctx,time,1600,900);
      await writeFile(resolve(out,'proof',`${String(page*24+i).padStart(3,'0')}.png`),canvas.toBuffer('image/png'));
      const x=(i%4)*400,y=Math.floor(i/4)*252;
      sc.drawImage(canvas,x,y,400,225);sc.fillStyle='#e6ede9';sc.font='13px DejaVu Sans';sc.fillText(`${page*24+i+1}  ${shot.id}  ${time.toFixed(2)}s`,x+8,y+244);
    }
    await writeFile(resolve(out,'proof',`phase-${page+1}.png`),sheet.toBuffer('image/png'));
  }
  console.log('Saved all 144 constructions and the single closing address.');process.exit(0);
}

const plan=JSON.parse(await readFile('studio/showreel/plan.json','utf8'));
const inspectionPlan=JSON.parse(await readFile('studio/showreel/inspection-plan.json','utf8'));
if(JSON.stringify(plan.video)!==JSON.stringify(inspectionPlan.video))throw new Error('Inspection and production settings differ.');
await run(process.execPath,['tools/showreel-score.mjs','--plan','studio/showreel/plan.json','--output',resolve(out,'score.wav')]);
if(argv.has('--preview')){
  const ratio=.5;inspectionPlan.video.width=960;inspectionPlan.video.height=540;
  for(const text of inspectionPlan.text)for(const key of ['x','y','width','height'])text.bounds[key]*=ratio;
  const previewPlan=resolve(out,'preview-plan.json');await writeFile(previewPlan,JSON.stringify(inspectionPlan,null,2)+'\n');
  await run(process.execPath,['tools/render.mjs','--scene','studio/showreel/film.mjs','--plan',previewPlan,'--audio',resolve(out,'score.wav'),'--output',resolve(out,'preview.mp4'),'--force']);
  process.exit(0);
}

await run(process.execPath,['tools/render.mjs','--scene','studio/showreel/film.mjs','--plan','studio/showreel/inspection-plan.json','--audio',resolve(out,'score.wav'),'--output',resolve(out,'motion-skills-film.mp4'),'--force']);
await run(process.execPath,['tools/render.mjs','--scene','studio/showreel/hero.mjs','--duration','12','--width','1280','--height','720','--fps','20','--output',resolve(out,'hero-source.mp4'),'--force']);
await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',resolve(out,'hero-source.mp4'),'-filter_complex','fps=20,scale=1200:675:flags=lanczos,split[scene][colors];[colors]palettegen=stats_mode=diff:max_colors=128[palette];[scene][palette]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle','-loop','0',resolve(out,'motion-skills-film.gif')]);
const assets=[];
for(const name of ['motion-skills-film.mp4','motion-skills-film.gif']){const bytes=await readFile(resolve(out,name));assets.push({name,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
if(assets[1].size>20*1024*1024)throw new Error('Hero GIF exceeds 20 MiB; shorten or optimize the preview before publication.');
const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const manifest={schema_version:1,repository:'LIghtJUNction/motion-skills',release:plan.release,source,title:plan.title,video:plan.video,preview:{duration:12,width:1200,height:675,fps:20,looks:48,full_film:false},font:{name:'Space Grotesk',sha256:fontHash,license:'OFL-1.1'},techniques:plan.creative.selected_skills,looks:plan.creative.look_count,phases:plan.creative.phases,assets};
await writeFile(resolve(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const inspectionRoot=await mkdtemp(resolve(out,'review-'));
await run(process.execPath,['skills/motion-skills/scripts/inspect-delivery.mjs','--video',resolve(out,'motion-skills-film.mp4'),'--plan','studio/showreel/inspection-plan.json','--out',resolve(inspectionRoot,'inspection')]);
console.log(JSON.stringify({source,assets},null,2));
