/** A look is a construction, not a palette preset. Labels never enter the film. */
import * as tactile from './looks-tactile.mjs';
import * as digital from './looks-digital.mjs';
import * as worlds from './looks-worlds.mjs';
import {TAU,loopPath,loopPoint} from './core.mjs';

const packs=[tactile,digital,worlds];
export const baseLooks=packs.flatMap(p=>p.LOOKS);
const owners=new Map(packs.flatMap(pack=>pack.LOOKS.map(look=>[look.id,pack.draw])));
const pairSpecs=[
 ['woven-ceramic-cutaway','fiber-macro-worlds',2,'clay-stop-motion',3,'radial','A woven skin opens onto sculpted ceramic cells.'],
 ['paper-light-laminate','paper-fold-engineering',2,'spatial-interface-motion',2,'strips','Folded paper is laminated with luminous spatial layers.'],
 ['ink-circuit-inlay','ink-fluid-type',3,'pixel-world-cinema',1,'islands','Fluid ink surrounds a carved pixel circuit inlay.'],
 ['botanical-machine','mechanical-assembly-choreography',3,'miniature-diorama',1,'spiral','A mechanical frame encloses a miniature growing landscape.'],
 ['cloth-crystal-sections','fabric-light-sculpture',4,'scientific-macro-cinema',2,'wedges','Transmitted cloth light exposes crystalline cross-sections.'],
 ['terrain-constellation','continuous-terrain-flight',1,'cinematic-point-cloud',2,'slits','Survey slits reveal a coherent constellation beneath relief terrain.'],
 ['paint-scan-peel','painterly-scene-motion',2,'causal-scan-trace',3,'peel','A painted surface peels back to its generating scan.'],
 ['chalk-analog-aperture','chalk-drawn-motion',3,'retro-broadcast-design',2,'lens','A chalk construction contains a circular analog raster aperture.'],
 ['archive-field-lattice','archival-schematic',1,'abstract-field-sculpture',4,'checker','An archival lattice intersects an authored continuous field.'],
];
export const hybridLooks=pairSpecs.map(([id,a,av,b,bv,mask,construction],variant)=>{
 const first=baseLooks.find(l=>l.family===a&&l.variant===av),second=baseLooks.find(l=>l.family===b&&l.variant===bv);
 if(!first||!second)throw new Error(`Missing hybrid input ${id}`);
 return{id,family:'hybrid',variant,label:id.replaceAll('-',' '),construction,skills:[a,b,'layered-mask-reveal'],first:first.id,second:second.id,mask};
});
export const LOOKS=[...baseLooks,...hybridLooks];
export const lookById=new Map(LOOKS.map(l=>[l.id,l]));
if(lookById.size!==LOOKS.length)throw new Error('Duplicate authored look ID');

function cutMask(ctx,mode,u){
 ctx.beginPath();
 if(mode==='radial'){for(let i=0;i<6;i++){const a=i*TAU/6+.12;const p=loopPoint(a,0);ctx.moveTo(p[0]+75,p[1]);ctx.arc(p[0],p[1],75,0,TAU);}}
 if(mode==='strips'){for(let i=0;i<9;i++)ctx.rect(430+i*87,100,33+u*7,700);}
 if(mode==='islands'){for(let i=0;i<15;i++){const [x,y]=loopPoint(i*TAU/15,.12);ctx.rect(x-24,y-31,48,62);}}
 if(mode==='spiral'){for(let i=0;i<10;i++){const a=i*TAU/10;const p=loopPoint(a,-.35);ctx.moveTo(...p);ctx.lineTo(...loopPoint(a+.2,1.05));ctx.lineTo(...loopPoint(a+.42,1.05));ctx.lineTo(...loopPoint(a+.19,-.55));ctx.closePath();}}
 if(mode==='wedges'){for(let i=0;i<5;i++){const a=i*TAU/5;ctx.moveTo(800,450);ctx.arc(800,450,360,a,a+.54);ctx.closePath();}}
 if(mode==='slits'){for(let i=0;i<16;i++)ctx.rect(410,140+i*40,780,15);}
 if(mode==='peel'){ctx.moveTo(490,120);ctx.bezierCurveTo(1160,180,470,690,1120,780);ctx.lineTo(1250,780);ctx.lineTo(1250,120);ctx.closePath();}
 if(mode==='lens'){ctx.arc(870+Math.sin(u*Math.PI)*28,420,194,0,TAU);}
 if(mode==='checker'){for(let y=0;y<10;y++)for(let x=0;x<10;x++)if((x+y)%2===0)ctx.rect(450+x*70,100+y*70,70,70);}
 ctx.clip();
}
export function drawLook(ctx,look,clock){
 if(look.family!=='hybrid'){owners.get(look.id)(ctx,look,clock);return;}
 const first=lookById.get(look.first),second=lookById.get(look.second);
 owners.get(first.id)(ctx,first,clock);
 ctx.save();loopPath(ctx);ctx.clip();cutMask(ctx,look.mask,clock.u);owners.get(second.id)(ctx,second,clock);ctx.restore();
}
