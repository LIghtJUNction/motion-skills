#!/usr/bin/env node
/** Build a complete edit and a bounded inspection partition of that same edit. */
import {readFile,writeFile} from 'node:fs/promises';
import {LOOKS,baseLooks,hybridLooks} from '../studio/showreel/looks.mjs';
import {validatePlan,compilePlan} from '../skills/motion-skills/scripts/production-plan.mjs';

const families=[
 'paper-fold-engineering','cinematic-point-cloud','clay-stop-motion','retro-broadcast-design',
 'fiber-macro-worlds','continuous-terrain-flight','painterly-scene-motion','mechanical-assembly-choreography',
 'scientific-macro-cinema','ink-fluid-type','pixel-world-cinema','fabric-light-sculpture',
 'archival-schematic','abstract-field-sculpture','miniature-diorama','field-flow-overlay',
 'chalk-drawn-motion','spatial-interface-motion','elastic-character-performance','layered-mask-reveal',
 'reactive-icon-field','semantic-atlas-camera','figure-ground-inversion','causal-scan-trace',
 'subject-registered-overlays','cursor-led-ui-demo','synchronized-comparison',
];
const globals=['fable-promo','palette-led-montage','soft-type-reveals'];
const catalog=JSON.parse(await readFile(new URL('../catalog.json',import.meta.url),'utf8'));
const visual=catalog.skills.filter(s=>s.kind==='visual').map(s=>s.id).sort();
if(JSON.stringify([...families,...globals].sort())!==JSON.stringify(visual))throw new Error('The edit must account for every current visual skill. Update its construction families before rendering.');
if(LOOKS.length!==144||baseLooks.length!==135||hybridLooks.length!==9)throw new Error('Expected 135 constructions and 9 authored combinations.');
for(const family of families){const rows=baseLooks.filter(l=>l.family===family);if(rows.length!==5||new Set(rows.map(l=>l.variant)).size!==5||rows.some(l=>!l.construction))throw new Error(`Incomplete construction family ${family}`);}
const baseOrder=[];
for(let round=0;round<5;round++)for(let i=0;i<families.length;i++){
 const index=round===0?i:(i*7+round*9)%27;
 const family=families[index],variant=(round+index*2)%5;
 baseOrder.push(baseLooks.find(l=>l.family===family&&l.variant===variant));
}
const order=[];baseOrder.forEach((look,i)=>{order.push(look);if((i+1)%15===0)order.push(hybridLooks[(i+1)/15-1]);});
if(new Set(order.map(l=>l.id)).size!==144)throw new Error('The edit repeats or omits an authored look.');
const fps=30,framesPerLook=[36,27,18,12,6,3];let frame=0;
const shots=order.map((look,index)=>{
 const phase=Math.floor(index/24),start=frame/fps;frame+=framesPerLook[phase];
 return{id:look.id,look:look.id,style:'construction',phase,start,end:frame/fps,frames:framesPerLook[phase],
  purpose:look.construction,focal_subject:'registered-organic-loop',camera_reason:'Preserve the same contour, center and apparent scale at every change of visual world.',
  primary:look.skills[0],supports:look.skills.slice(1),evidence:'Original authored illustration; all fields, controls, comparisons and maps are explicit visual models.'};
});
const endStart=frame/fps;frame+=132;
shots.push({id:'repository',style:'ending',start:endStart,end:frame/fps,purpose:'One readable repository address concludes the film.',focal_subject:'registered-organic-loop',camera_reason:'Hold the same contour while the address appears once.',primary:'soft-type-reveals',supports:[],evidence:'The address names this repository.'});
const events=shots.map((shot,i)=>({id:`cut-${i}`,at:shot.start,kind:shot.primary}));
const sound_cues=shots.map((shot,i)=>({id:`accent-${i}`,event:`cut-${i}`,offset:0,duration:Math.min(.3,shot.end-shot.start),voice:i===144?'resolve':shot.primary,gain:i===144?.12:.055+.025*(shot.phase/5),pan:Math.sin(i*2.39)*.36}));
const text=[{id:'repository-address',text:'github.com/LIghtJUNction/motion-skills',enter:endStart+.2,readable_from:endStart+.6,readable_until:frame/fps,exit:frame/fps,min_hold:3.6,bounds:{x:180,y:966,width:1560,height:84}}];
const phases=framesPerLook.map((n,i)=>({index:i,looks:24,frames_per_look:n,seconds_per_look:n/fps,start:shots[i*24].start,end:shots[i*24+23].end}));
const plan={schema_version:1,title:'One Form, Every Motion',release:'showreel-2026-12-08-v2',video:{width:1920,height:1080,fps,duration:frame/fps,audio:'required',codec:'h264',pixel_format:'yuv420p'},shots,events,sound_cues,text,
 creative:{concept:'The collection demonstrates the breadth of its entire visual vocabulary by constructing the same abstract loop in 144 materially different ways.',invariant:'One organic annular loop, shared outer and inner contours, center, scale and three stable crest landmarks.',evidence:'All pictures and sound are authored illustrations. No real interface capture, physical measurement, recorded footage or reference audio is presented.',look_count:144,construction_families:27,selected_skills:visual,phases,copy_policy:'The repository address appears in one continuous final interval; no other words, numbers, labels or title cards enter the picture.'}};
const check=validatePlan(plan);if(!check.valid)throw new Error(check.errors.join('\n'));
// Chapter partitions keep the generic inspector below its 512-sample budget.
// Every actual look cut remains an event, so both sides of every cut are sampled.
const inspection={...plan,title:plan.title+' — cut inspection',shots:[...phases.map(p=>({id:`phase-${p.index}`,start:p.start,end:p.end,purpose:`Inspect 24 successive constructions at ${p.frames_per_look} frames per look.`,focal_subject:'registered-organic-loop',camera_reason:'Review all cut events in this partition.'})),shots.at(-1)]};
const compiled=compilePlan(inspection);
const coverage={schema_version:1,title:plan.title,look_count:LOOKS.length,visual_skills:visual,global_roles:{'fable-promo':'Registered hard match cuts and six accelerating edit stages.','palette-led-montage':'Shared subject/background/accent roles across the authored material set.','soft-type-reveals':'One final readable address.'},families:families.map(id=>({id,looks:baseLooks.filter(l=>l.family===id).map(l=>({id:l.id,label:l.label,construction:l.construction}))})),combinations:hybridLooks.map(({id,skills,construction})=>({id,skills,construction})),workflow_roles:{'motion-skills':'Direction and composition.','github-video-embed':'Versioned full-width README GIF delivery.','create-motion-skill':'Authoring workflow; no new technique package is claimed by this film.'}};
await writeFile(new URL('../studio/showreel/plan.json',import.meta.url),JSON.stringify(plan,null,2)+'\n');
await writeFile(new URL('../studio/showreel/inspection-plan.json',import.meta.url),JSON.stringify(inspection,null,2)+'\n');
await writeFile(new URL('../studio/showreel/coverage.json',import.meta.url),JSON.stringify(coverage,null,2)+'\n');
console.log(JSON.stringify({duration:plan.video.duration,looks:144,visual_skills:visual.length,inspection_samples:compiled.samples.length,phases},null,2));
