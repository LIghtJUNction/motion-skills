#!/usr/bin/env node
import {spawn} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(root,'dist/golden-ratio');mkdirSync(out,{recursive:true});
const run=(program,args)=>new Promise((yes,no)=>{const p=spawn(program,args,{cwd:root,stdio:'inherit'});p.on('error',no);p.on('close',n=>n===0?yes():no(new Error(`${program} exited ${n}`)));});
await run(process.execPath,['studio/golden-ratio/plan.mjs']);
await run(process.execPath,['skills/motion-skills/scripts/production-plan.mjs','studio/golden-ratio/plan.json']);
await run('python3',['studio/golden-ratio/score.py','--plan','studio/golden-ratio/plan.json','--output',out+'/audio']);
await run(process.execPath,['studio/golden-ratio/render.mjs','--audio',out+'/audio/mix.wav','--output',out+'/between-ratios.mp4']);
await run(process.execPath,['studio/golden-ratio/render.mjs','--hero','--width','960','--height','540','--output',out+'/hero-source.mp4']);
await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',out+'/hero-source.mp4','-filter_complex','fps=15,split[scene][colors];[colors]palettegen=stats_mode=diff:max_colors=96[palette];[scene][palette]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle','-loop','0',out+'/between-ratios-preview.gif']);
console.log('Rendered the 48-second sound film and the 12-second silent README preview.');
