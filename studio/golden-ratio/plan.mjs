export const FPS = 30;
export const DURATION = 48;
const worlds = ['paper','ink','orbit','ribbon','relief','wire','type','halftone','tiles','weave','glass','sculpture','contours','aperture','swiss','folds'];
const shots = [];
let frame = 0;
function add(mode,frames,variant=0,purpose='Reveal another construction of the same proportion.') {
  const start=frame/FPS; frame+=frames;
  shots.push({id:`ratio-${String(shots.length+1).padStart(2,'0')}`,mode,variant,start,end:frame/FPS,frames,purpose});
}
add('title',96,0,'Introduce the exact ratio as constructed typography.');
add('division',96,0,'Divide a line so whole/large equals large/small.');
add('rectangles',72,0,'Turn the division into recursively similar rectangles.');
add('spiral',72,0,'Let radius grow by phi for each quarter-turn.');
for(let i=0;i<12;i++)add(worlds[i],24,0);
add('tableau',96,0,'Show multiple materials sharing one recursive layout.');
const orders=[['contours','folds','aperture','swiss','bars','sculpture'],['ink','pixels','type','weave','glass','arcs','ribbon','lens'],['halftone','folds','type','paper','glass','arcs','bars','orbit','wire','sculpture','ribbon','aperture'],['weave','glass','tiles','type','paper','arcs','orbit','pixels','wire','sculpture','ribbon','lens']];
for(let phase=0;phase<orders.length;phase++)for(const mode of orders[phase])add(mode,[21,15,10,7][phase],phase+1);
add('return',102,0,'Collapse the worlds back into a single divided line.');
add('end',168,0,'Resolve into Motion Skills with a stable readable destination.');
if(frame!==FPS*DURATION)throw new Error(`Unexpected duration: ${frame}`);
export const plan={schema_version:1,video:{width:1920,height:1080,fps:FPS,duration:DURATION,audio:'required',codec:'h264',pixel_format:'yuv420p'},title:'Between Ratios / 比例之间',duration:DURATION,fps:FPS,width:1920,height:1080,shots:shots.map(s=>({...s,primary:'fable-promo',supports:s.mode==='tableau'?['palette-led-montage']:s.mode==='ink'?['figure-ground-inversion']:[],focal_subject:'The golden division and its changing geometric representation',camera_reason:s.variant?'Inspect the construction at a new scale and crop.':'Hold the frame while the relationship changes.'})),
  concept:'A golden division becomes recursive space, then many materials, and returns to one relationship.',
  mathematicalModel:{phi:'(1 + sqrt(5)) / 2',split:'large = whole / phi',spiral:'radius(angle + pi/2) = phi * radius(angle)',goldenAngle:'2*pi / phi^2'},
  events:[{id:'recognize',time:0},{id:'divide',time:3.2},{id:'recurse',time:6.4},{id:'curve',time:8.8},{id:'materials',time:11.2},{id:'breathe',time:20.8},{id:'accelerate',time:24},{id:'tighten',time:28.2},{id:'burst',time:32.2},{id:'cascade',time:36.2},{id:'resolve',time:39},{id:'signature',time:42.4}].map(e=>({...e,at:e.time,kind:e.id})),
  sound_cues:[['divide',.7],['recurse',.7],['curve',.7],['breathe',2],['accelerate',.7],['resolve',1.5],['signature',2.5]].map(([id,duration])=>({id:`sound-${id}`,event:id,duration})),
  text:[{id:'ratio',text:'1.618',enter:0,readable_from:1.3,readable_until:3.2,exit:3.2,min_hold:1.8,bounds:{x:120,y:150,width:1400,height:380}},{id:'division',text:'A / B = 1.618',enter:3.2,readable_from:3.2,readable_until:6.4,exit:6.4,min_hold:3,bounds:{x:170,y:170,width:850,height:90}},{id:'brand',text:'MOTION SKILLS',enter:42.4,readable_from:43.2,readable_until:48,exit:48,min_hold:4,bounds:{x:140,y:210,width:1050,height:480}},{id:'destination',text:'LIghtJUNction/motion-skills',enter:42.4,readable_from:42.4,readable_until:48,exit:48,min_hold:4,bounds:{x:150,y:875,width:1150,height:80}}],
  typography:'Original geometric line glyphs authored as Canvas paths; no font binary required for principal titles.',
  referenceBoundary:'Reference informed continuous proportion-based movement; no source footage, clock composition, melody or scene order is used.'};
export function shotAt(t){const time=Math.max(0,Math.min(DURATION-1/FPS,t));const shot=shots.find(s=>time>=s.start&&time<s.end)||shots.at(-1);return {...shot,local:time-shot.start,progress:(time-shot.start)/(shot.end-shot.start)};}

if(process.argv[1]===new URL(import.meta.url).pathname){const {writeFileSync}=await import('node:fs');writeFileSync(new URL('./plan.json',import.meta.url),JSON.stringify(plan,null,2)+'\n');console.log(`${shots.length} shots, ${DURATION} seconds`);}
