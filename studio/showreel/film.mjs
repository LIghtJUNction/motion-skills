/** 144 constructions of one abstract loop. The only text is one final URL. */
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {GlobalFonts} from '@napi-rs/canvas';
import {validatePlan} from '../../skills/motion-skills/scripts/production-plan.mjs';
import {shotAt} from '../../skills/fable-promo/scripts/match-cut.mjs';
import {drawText} from '../../skills/soft-type-reveals/scripts/type-motion.mjs';
import {LOOKS,lookById,drawLook} from './looks.mjs';
import {W,H,clamp,registrationLandmarks} from './core.mjs';

export const sourcePlan=JSON.parse(readFileSync(new URL('./plan.json',import.meta.url)));
const validation=validatePlan(sourcePlan);
if(!validation.valid)throw new Error(validation.errors.join('\n'));
export const defaultPlan={...sourcePlan,frameCount:Math.round(sourcePlan.video.duration*sourcePlan.video.fps)};
export const cutLandmarks=registrationLandmarks;
const fontFile=fileURLToPath(new URL('../../dist/showreel/fonts/SpaceGrotesk.ttf',import.meta.url));
if(existsSync(fontFile))GlobalFonts.registerFromPath(fontFile,'Showreel Sans');
const FONT=existsSync(fontFile)?'"Showreel Sans"':'"DejaVu Sans"';

function ending(ctx,t){
 const look=LOOKS.find(l=>l.family==='abstract-field-sculpture'&&l.variant===0);
 drawLook(ctx,look,{t:t*.12,u:.5,energy:0,time:81.6+t,index:144});
 drawText(ctx,sourcePlan.text[0].text,800,839,t,{start:.2,end:4.4,enter:.4,exit:0,offset:8,blur:0,size:40,weight:500,color:'#eaf0e7',align:'center',family:FONT});
}

export function render(ctx,seconds,width,height){
 const time=clamp(seconds,0,sourcePlan.video.duration-1/sourcePlan.video.fps);
 const found=shotAt(time,sourcePlan.shots);if(!found)throw new Error(`No shot at ${time}`);
 ctx.save();ctx.scale(width/W,height/H);
 if(found.shot.style==='ending')ending(ctx,found.localTime);
 else{
  const look=lookById.get(found.shot.look);if(!look)throw new Error(`Missing look ${found.shot.look}`);
  drawLook(ctx,look,{t:found.localTime,u:found.progress,energy:found.shot.phase/5,time,index:found.index});
 }
 ctx.restore();
}

// A separate silent montage samples all construction families. No copy or URL.
const heroShots=[];let heroEnd=0;
const heroLengths=[.5,.4,.25,.15,.1,.1];
const ordered=sourcePlan.shots.filter(s=>s.look).map(s=>lookById.get(s.look));
const chosen=[];const seenFamilies=new Set();
for(const look of ordered)if(look.family!=='hybrid'&&!seenFamilies.has(look.family)){chosen.push(look);seenFamilies.add(look.family);}
for(const look of [...ordered].reverse())if(!chosen.some(x=>x.id===look.id)&&chosen.length<48)chosen.push(look);
chosen.forEach((look,i)=>{const start=heroEnd;heroEnd=Math.round((heroEnd+heroLengths[Math.floor(i/8)])*100)/100;heroShots.push({id:look.id,start,end:heroEnd,look});});
export function renderHero(ctx,seconds,width,height){
 const time=((seconds%12)+12)%12;const found=shotAt(time,heroShots);
 if(!found)throw new Error(`No hero shot at ${time}`);
 ctx.save();ctx.scale(width/W,height/H);drawLook(ctx,found.shot.look,{t:found.localTime,u:found.progress,energy:found.index/47,time,index:found.index});ctx.restore();
}
