#!/usr/bin/env node
/** Check the authored film's actual schedule, raster samples and text operations.
 * Pixel hashes detect duplicate output; they do not certify artistic diversity.
 */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {createCanvas} from '@napi-rs/canvas';
import {validatePlan,compilePlan} from '../skills/motion-skills/scripts/production-plan.mjs';
import {shotAt} from '../skills/fable-promo/scripts/match-cut.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(root,'dist/showreel/acceptance.json');
const start=performance.now();
const report={schema_version:1,scope:'Production acceptance of source schedule, actual sampled pixels and every scheduled text operation.',
 limits:['Pixel differences and construction metadata do not establish artistic originality or style quality.','This checker does not decode the final encoded media, listen to audio, or perform a real-time playback review.'],checks:{},failures:[]};
const expect=(condition,message)=>{if(!condition)report.failures.push(message);};
const sorted=x=>[...x].sort();
const equalSet=(a,b)=>JSON.stringify(sorted(new Set(a)))===JSON.stringify(sorted(new Set(b)));
const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<1e-7;
const json=async path=>JSON.parse(await readFile(resolve(root,path),'utf8'));
const hash=data=>createHash('sha256').update(data).digest('hex');
function pixelStats(data,width,height){
 let sum=0,squares=0,opaque=0,edges=0;
 for(let p=0;p<width*height;p++){const i=p*4,value=(data[i]+data[i+1]+data[i+2])/3;sum+=value;squares+=value*value;if(data[i+3]>250)opaque++;}
 for(let y=Math.floor(height*.12);y<height*.9;y++)for(let x=Math.floor(width*.25);x<width*.76;x++){
  const i=(y*width+x)*4,j=i+4;
  if(Math.abs(data[i]-data[j])+Math.abs(data[i+1]-data[j+1])+Math.abs(data[i+2]-data[j+2])>30)edges++;
 }
 const n=width*height,mean=sum/n;return{mean:Math.round(mean*100)/100,standard_deviation:Math.round(Math.sqrt(Math.max(0,squares/n-mean*mean))*100)/100,opaque_fraction:opaque/n,central_edges:edges};
}
function pixelDifference(a,b){let changed=0,total=0;for(let i=0;i<a.length;i+=4){const delta=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);total+=delta;if(delta>3)changed++;}return{changed_pixels:changed,mean_channel_difference:total/(a.length/4*3)};}

// Patch the actual context prototype so text on cached offscreen canvases is
// observed too. During exhaustive time evaluation, paint/path work is muted;
// scene logic, clocks, transforms, font metrics and text calls still execute.
const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
const proto=Object.getPrototypeOf(ctx),restores=[];
let paintMuted=false,phase='setup',textOps=[];
function patch(name,value){const d=Object.getOwnPropertyDescriptor(proto,name);if(!d||typeof d.value!=='function')return;restores.push([name,d]);Object.defineProperty(proto,name,{...d,value});}
for(const name of ['fillText','strokeText']){
 const original=proto[name];patch(name,function(text,x,y,...rest){
  const m=this.getTransform();const metrics=this.measureText(String(text));
  textOps.push({phase,method:name,text:String(text),alpha:this.globalAlpha,x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f,width:Math.abs(m.a)*metrics.width});
  if(!paintMuted)return original.call(this,text,x,y,...rest);
 });
}
for(const name of ['beginPath','closePath','moveTo','lineTo','bezierCurveTo','quadraticCurveTo','arc','arcTo','ellipse','rect','roundRect','clip','fill','stroke','fillRect','strokeRect','clearRect','drawImage','putImageData']){
 const original=proto[name];if(typeof original==='function')patch(name,function(...args){if(!paintMuted)return original.apply(this,args);});
}
function restore(){for(const [name,descriptor]of restores.reverse())Object.defineProperty(proto,name,descriptor);}

try{
 const [plan,inspection,coverage,catalog]=await Promise.all([json('studio/showreel/plan.json'),json('studio/showreel/inspection-plan.json'),json('studio/showreel/coverage.json'),json('catalog.json')]);
 const [{LOOKS,baseLooks,hybridLooks},{render,renderHero,sourcePlan}]=await Promise.all([import('../studio/showreel/looks.mjs'),import('../studio/showreel/film.mjs')]);
 const validation=validatePlan(plan);expect(validation.valid,`Invalid production plan: ${validation.errors.join('; ')}`);
 const fps=plan.video.fps,frames=Math.round(plan.video.duration*fps),lookShots=plan.shots.filter(s=>s.look),ending=plan.shots.at(-1);
 expect(fps===30&&near(plan.video.duration,86)&&frames===2580,'The film must be exactly 86 seconds / 2580 frames at 30 fps.');
 expect(plan.video.width===1920&&plan.video.height===1080,'The delivery plan must be 1920×1080.');
 expect(LOOKS.length===144&&new Set(LOOKS.map(l=>l.id)).size===144,'The registry must contain 144 unique authored look IDs.');
 expect(baseLooks.length===135&&hybridLooks.length===9,'The registry must contain 135 family constructions and 9 authored combinations.');
 expect(lookShots.length===144&&new Set(lookShots.map(s=>s.look)).size===144&&equalSet(lookShots.map(s=>s.look),LOOKS.map(l=>l.id)),'Every authored look must be consumed exactly once in the film.');
 expect(plan.shots.length===145&&ending.style==='ending'&&!ending.look,'One closing shot must follow the 144 visual constructions.');
 const familyIds=[...new Set(baseLooks.map(l=>l.family))],visualIds=coverage.visual_skills,currentVisualIds=catalog.skills.filter(s=>s.kind==='visual').map(s=>s.id),globals=['fable-promo','palette-led-montage','soft-type-reveals'];
 expect(Array.isArray(visualIds)&&visualIds.every(id=>currentVisualIds.includes(id)),'Every visual skill recorded for the released film must remain available in the current catalog.');
 expect(familyIds.length===27&&visualIds.length===30&&equalSet([...familyIds,...globals],visualIds),'The 27 construction families and 3 global roles must cover all 30 visual skills recorded for this released film.');
 for(const family of familyIds){const group=baseLooks.filter(l=>l.family===family);expect(group.length===5&&new Set(group.map(l=>l.variant)).size===5,`Family ${family} needs five distinct variants.`);}
 for(const look of LOOKS){expect(typeof look.construction==='string'&&look.construction.trim().length>=24,`Look ${look.id} lacks an explicit construction description.`);expect(Array.isArray(look.skills)&&look.skills.length>0&&look.skills.every(id=>visualIds.includes(id)),`Look ${look.id} declares invalid visual skills.`);}
 expect(equalSet(plan.creative.selected_skills,visualIds)&&equalSet(coverage.visual_skills,visualIds),'Plan and coverage must record the same complete visual catalog for this released film.');
 expect(coverage.look_count===144&&equalSet(coverage.families.map(f=>f.id),familyIds)&&equalSet(Object.keys(coverage.global_roles),globals),'Coverage must describe all construction families and global roles.');
 expect(equalSet(coverage.families.flatMap(f=>f.looks.map(l=>l.id)),baseLooks.map(l=>l.id))&&equalSet(coverage.combinations.map(l=>l.id),hybridLooks.map(l=>l.id)),'Coverage must account for every exact authored look ID.');
 expect(JSON.stringify(sourcePlan)===JSON.stringify(plan),'The scene must load the same production plan inspected by this checker.');
 const expectedLengths=[36,27,18,12,6,3],counts=Array(6).fill(0);
 let previousEnd=0;
 for(let i=0;i<plan.shots.length;i++){
  const s=plan.shots[i],a=s.start*fps,b=s.end*fps;
  expect(near(a,Math.round(a))&&near(b,Math.round(b))&&near(s.start,previousEnd)&&b>a,`Shot ${s.id} is not a contiguous positive integer-frame interval.`);previousEnd=s.end;
  if(s.look){const stage=Math.floor(i/24);counts[stage]++;expect(s.phase===stage&&Math.round(b-a)===expectedLengths[stage]&&s.frames===expectedLengths[stage],`Shot ${s.id} violates the 36/27/18/12/6/3 frame acceleration schedule.`);}
 }
 expect(counts.every(n=>n===24)&&near(ending.start,81.6)&&near(ending.end,86),'Six stages must contain 24 looks each, followed by the 4.4-second closing interval.');
 expect(Array.isArray(plan.creative.phases)&&plan.creative.phases.length===6&&plan.creative.phases.every((p,i)=>p.looks===24&&p.frames_per_look===expectedLengths[i]&&near(p.start,lookShots[i*24].start)&&near(p.end,lookShots[i*24+23].end)),'Declared acceleration phases must match the actual shot intervals.');
 const address='github.com/LIghtJUNction/motion-skills';
 expect(plan.text.length===1&&plan.text[0].text===address&&plan.text[0].enter>=ending.start&&plan.text[0].readable_from>=plan.text[0].enter&&near(plan.text[0].readable_until,86)&&plan.text[0].readable_until-plan.text[0].readable_from>=3.6,'Only one final repository-address text interval is allowed, with a readable hold.');
 const ownership=new Map();let boundaryChecks=0;
 for(let f=0;f<frames;f++){const found=shotAt(f/fps,plan.shots);expect(Boolean(found),`Frame ${f} has no shot owner.`);if(found)ownership.set(found.shot.id,(ownership.get(found.shot.id)||0)+1);}
 for(let i=0;i<plan.shots.length;i++){const s=plan.shots[i],f=Math.round(s.start*fps);expect(shotAt(f/fps,plan.shots)?.shot.id===s.id,`Cut frame ${f} does not belong to incoming shot ${s.id}.`);if(i>0){expect(shotAt((f-1)/fps,plan.shots)?.shot.id===plan.shots[i-1].id,`Frame before ${s.id} has the wrong outgoing owner.`);boundaryChecks++;}expect(ownership.get(s.id)===Math.round((s.end-s.start)*fps),`Actual frame ownership count differs for ${s.id}.`);}
 const compiled=compilePlan(inspection),sampleFrames=new Set(compiled.samples.map(s=>s.frame));
 expect(compiled.samples.length<=512,'The generic inspection plan exceeds its 512-sample limit.');
 expect(inspection.shots.length===7&&inspection.shots.slice(0,6).every((s,i)=>near(s.start,lookShots[i*24].start)&&near(s.end,lookShots[i*24+23].end)),'The inspection partition must contain six real acceleration chapters and the ending.');
 for(const shot of plan.shots){const f=Math.round(shot.start*fps);expect(inspection.events.some(e=>near(e.at,shot.start)),`The inspection plan omits actual cut ${shot.id}.`);for(const sample of [Math.max(0,f-1),f,Math.min(frames-1,f+1)])expect(sampleFrames.has(sample),`The inspection plan omits frame ${sample} beside cut ${shot.id}.`);}
 report.checks.structure={looks:LOOKS.length,construction_families:familyIds.length,visual_skills:visualIds.length,stages:counts,frames_per_look:expectedLengths,duration:plan.video.duration,frames,cut_boundaries_checked:boundaryChecks,inspection_samples:compiled.samples.length};
 if(report.failures.length)throw new Error('Structural acceptance failed; raster checks were skipped.');

 const signatures=new Map(),pixels=[];
 for(let i=0;i<lookShots.length;i++){
  const s=lookShots[i],aFrame=Math.round(s.start*fps),n=Math.round((s.end-s.start)*fps),offsets=[Math.floor((n-1)*.18),Math.ceil((n-1)*.76)],images=[];
  for(let j=0;j<offsets.length;j++){
   const f=aFrame+offsets[j];phase=`look:${s.look}:frame:${f}`;textOps=[];render(ctx,f/fps,canvas.width,canvas.height);expect(textOps.length===0,`Text was drawn in construction ${s.look}.`);images.push(Buffer.from(ctx.getImageData(0,0,canvas.width,canvas.height).data));
  }
  const stats=pixelStats(images[1],canvas.width,canvas.height),difference=pixelDifference(images[0],images[1]),signature=hash(images[1]);
  expect(stats.opaque_fraction>.98&&stats.standard_deviation>3&&stats.central_edges>=24,`Construction ${s.look} is empty or insufficiently resolved in its raster sample (${JSON.stringify(stats)}).`);
  expect(difference.changed_pixels>=6&&difference.mean_channel_difference>.002,`Construction ${s.look} has no measurable motion between its scheduled sample frames (${JSON.stringify(difference)}).`);
  expect(!signatures.has(signature),`Construction ${s.look} exactly duplicates the raster sample of ${signatures.get(signature)}.`);signatures.set(signature,s.look);
  if(i%24===0){phase=`determinism:${s.look}`;textOps=[];render(ctx,(aFrame+offsets[1])/fps,canvas.width,canvas.height);expect(hash(Buffer.from(ctx.getImageData(0,0,canvas.width,canvas.height).data))===signature,`Repeated rendering changed ${s.look}.`);expect(textOps.length===0,`Repeated rendering introduced text in ${s.look}.`);}
  pixels.push({id:s.look,sample_frames:offsets.map(f=>f+aFrame),...stats,...difference,signature});
 }
 for(const time of [0,.5,2,4,7.2,9.2,10.4,11.9]){phase=`hero-pixels:${time}`;textOps=[];renderHero(ctx,time,canvas.width,canvas.height);const stats=pixelStats(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);expect(textOps.length===0,`The hero preview draws text at ${time}s.`);expect(stats.standard_deviation>3&&stats.central_edges>=24,`The hero preview is empty at ${time}s.`);}
 report.checks.raster={sample_width:canvas.width,sample_height:canvas.height,changed_pixel_rgb_sum_threshold:3,look_samples:pixels.length*2,exact_duplicate_signatures:144-signatures.size,minimum_changed_pixels:Math.min(...pixels.map(p=>p.changed_pixels)),minimum_mean_channel_difference:Math.min(...pixels.map(p=>p.mean_channel_difference)),minimum_subject_edges:Math.min(...pixels.map(p=>p.central_edges)),looks:pixels};

 paintMuted=true;textOps=[];
 const endingFrames=[],wrongText=[],frameCounts=new Map();
 for(let frame=0;frame<frames;frame++){
  phase=`film:${frame}`;const before=textOps.length;render(ctx,frame/fps,canvas.width,canvas.height);const ops=textOps.slice(before);
  if(ops.length){endingFrames.push(frame);frameCounts.set(frame,ops.length);if(frame/fps<ending.start||ops.some(o=>o.text!==address||o.method!=='fillText'))wrongText.push({frame,operations:ops});}
 }
 const finalOps=textOps.slice();textOps=[];
 for(let frame=0;frame<360;frame++){phase=`hero:${frame}`;renderHero(ctx,frame/30,canvas.width,canvas.height);}
 expect(wrongText.length===0,`The film emitted forbidden text operations: ${JSON.stringify(wrongText.slice(0,3))}`);
 expect(textOps.length===0,`The hero emitted ${textOps.length} text operations; it must be text-free at every scheduled 30 fps frame.`);
 expect(endingFrames.length>100&&endingFrames.every((f,i)=>i===0||f===endingFrames[i-1]+1)&&endingFrames.at(-1)===frames-1,'The address must appear once in one continuous final interval.');
 expect([...frameCounts.values()].every(n=>n===1),'The address must be rendered only once per visible closing frame.');
 expect(finalOps.every(o=>o.x-o.width/2>=0&&o.x+o.width/2<=canvas.width&&o.y>0&&o.y<canvas.height),'The final address exceeds horizontal or baseline bounds.');
 report.checks.text={film_frames_evaluated:frames,hero_frames_evaluated:360,mode:'Actual scene evaluation with raster paint/path calls muted after pixel sampling; text calls, clocks, transforms and font metrics remain active.',unexpected_film_text_operations:wrongText.length,hero_text_operations:textOps.length,visible_address_frames:endingFrames.length,first_address_frame:endingFrames[0],last_address_frame:endingFrames.at(-1),continuous_final_interval:endingFrames.length>100&&endingFrames.every((f,i)=>i===0||f===endingFrames[i-1]+1)&&endingFrames.at(-1)===frames-1,unique_text_values:sorted(new Set(finalOps.map(o=>o.text)))};
}catch(error){report.failures.push(String(error.message??error));}
finally{restore();report.passed=report.failures.length===0;report.elapsed_seconds=Math.round((performance.now()-start)/10)/100;await mkdir(dirname(out),{recursive:true});await writeFile(out,JSON.stringify(report,null,2)+'\n');}
if(!report.passed){console.error(report.failures.join('\n'));process.exitCode=1;}
else console.log(JSON.stringify({passed:true,looks:report.checks.structure.looks,visual_skills:report.checks.structure.visual_skills,cut_boundaries:report.checks.structure.cut_boundaries_checked,pixel_samples:report.checks.raster.look_samples,all_frame_text_checks:report.checks.text.film_frames_evaluated+report.checks.text.hero_frames_evaluated,elapsed_seconds:report.elapsed_seconds,report:'dist/showreel/acceptance.json'},null,2));
