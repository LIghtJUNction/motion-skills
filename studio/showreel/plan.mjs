import {writeFileSync} from 'node:fs';
const definitions=[
 ['trace',0,4,'A leading edge draws a line, then gives it width.','soft-type-reveals'],
 ['fold',4,8,'Width enables four connected hinges to create depth.','paper-fold-engineering'],
 ['ribbon',8,12,'The rigid surface yields to a travelling twist.','fabric-light-sculpture'],
 ['close',12,16,'The open strip bends until its ends create an aperture.','fable-promo'],
 ['polarity',16,19,'The new aperture reveals the boundary between inside and outside.','figure-ground-inversion'],
 ['slice',19,22,'The band separates into ordered parallel layers.','mechanical-assembly-choreography'],
 ['weave',22,25,'Separated layers cross alternately to make a connected woven surface.','mechanical-assembly-choreography'],
 ['threads',25,28,'The crossings release into individually traceable lines.','fable-promo'],
 ['triptych',28,32,'One movement is translated across three adjacent constructions.','palette-led-montage'],
 ['reunion',32,36,'The separated strokes reunite around one traversable opening.','mechanical-assembly-choreography'],
 ['release',36,39,'The opening unrolls into a writing baseline.','fable-promo'],
 ['signature',39,44,'The baseline gives the final Motion Skills wordmark a place to arrive.','soft-type-reveals']
];
export const sections=definitions.map(([id,start,end,purpose,primary])=>({id,start,end,purpose,primary}));
const splitFrames=[24,18,15,12,10,11,30];
const rapid=[];let frame=28*30;for(let i=0;i<splitFrames.length;i++){rapid.push({id:`triptych-${i+1}`,start:frame/30,end:(frame+splitFrames[i])/30,view:i});frame+=splitFrames[i];}
const shots=[];
for(const s of sections){
 const cuts=s.id==='triptych'?rapid:[{id:s.id,start:s.start,end:s.end}];
 for(const shot of cuts)shots.push({...s,...shot,section:s.id,focal_subject:'The same strip and its active vermilion edge',focal_id:'strip-01',camera_reason:['fold','ribbon'].includes(s.id)?'Reveal the depth created by the surface action.':'Hold the field while the subject changes.',evidence:'Original authored motion study; no physical manufacturing claim.',supports:[],entry:'Carry the leading edge or an explicit silhouette match.',exit:'Settle the action or carry its direction into the next shot.',reading_hold:s.id==='signature'?3.5:0});
}
const anchors=[['draw',.4],['width',2.5],['fold1',4.8],['fold2',5.5],['fold3',6.2],['fold4',6.9],['twist',9.2],['close',14.5],['polarity',17.2],['slice',20.3],['weave',23.5],['threads',26.5],['split',28],['rejoin',32],['release',36],['title',40.2]];
export const events=anchors.map(([id,at])=>({id,at,time:at,kind:id.replace(/\d+$/,'')}));
export const plan={schema_version:1,title:'一线成形 / From a Line',duration:44,video:{width:1920,height:1080,fps:30,duration:44,audio:'required',codec:'h264',pixel_format:'yuv420p'},sections,shots,events,sound_cues:events.map(e=>({id:`cue-${e.id}`,event:e.id,duration:e.id==='title'?2.2:.8})),text:[{id:'signature',text:'motion skills',enter:39.2,readable_from:40.5,readable_until:44,exit:44,min_hold:3.5,bounds:{x:280,y:390,width:1360,height:340}}],direction:{subject:'A strip learns to make space, then makes a mark.',palette:{paper:'#f3f0e8',ink:'#171819',subject:'#2146eb',active_edge:'#ef4c2d'},invariant:'A persistent active edge, plus exact silhouette matches at declared editorial cuts.',criteria:'Every retained action changes a visible relationship. A continuous subject crosses progressively faster material boundaries.',sound:'Original synthesized score from the shared timeline.',copy:['motion skills']}};
export function eventTime(id){const e=events.find(x=>x.id===id);if(!e)throw new Error(`Unknown event ${id}`);return e.at;}
export function shotAt(t){return shots.find(s=>t>=s.start&&t<s.end)||shots.at(-1);}
export function sectionAt(t){return sections.find(s=>t>=s.start&&t<s.end)||sections.at(-1);}
if(process.argv[1]===new URL(import.meta.url).pathname){writeFileSync(new URL('./plan.json',import.meta.url),JSON.stringify(plan,null,2)+'\n');console.log(`${shots.length} shots, ${sections.length} passages, 1320 frames, 44 seconds`);}
