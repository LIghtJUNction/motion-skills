import {compileMaterialRemoval, removalEvents} from '../../skills/material-event-cinema/scripts/material-removal.mjs';

export const duration=16;
export const moments=Object.freeze({removeStart:2.4,removeEnd:7.2,insertStart:8.5,contact:10.7,traceStart:11.5,tailStart:14});
export const clamp=v=>Math.min(1,Math.max(0,v));
export const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const jitter=(a,b)=>{const n=Math.sin(a*12.9898+b*78.233)*43758.5453;return n-Math.floor(n)};
export const removalProgress=(x,y,z)=>clamp(.12+.62*((.44-y)/.88)+.22*(.5+.5*Math.sin(Math.atan2(z,x)*5+y*7)));
export function makeRemoval(){
 const samples=[];
 for(let row=0;row<21;row++)for(let col=0;col<64;col++){
  const a=2*Math.PI*(col+.15+.7*jitter(row,col))/64,y=-.44+.88*(row+.15+.7*jitter(col+5,row+9))/21;
  const position=[1.045*Math.cos(a),y,1.045*Math.sin(a)];
  samples.push({id:`waste-${row}-${col}`,position,retained:false,remove:removalProgress(...position),impulse:[.1*Math.cos(a),.12+.05*Math.sin(col*3),.1*Math.sin(a)]});
 }
 for(let row=0;row<8;row++)for(let col=0;col<48;col++){
  const a=2*Math.PI*(col+.15+.7*jitter(row+3,col))/48,r=.09+.955*(row+.15+.7*jitter(col,row+7))/8,position=[r*Math.cos(a),.44,r*Math.sin(a)];
  samples.push({id:`waste-top-${row}-${col}`,position,retained:false,remove:removalProgress(...position),impulse:[.11*Math.cos(a),.18,.11*Math.sin(a)]});
 }
 return compileMaterialRemoval({id:'surface-stock',start:moments.removeStart,duration:moments.removeEnd-moments.removeStart,samples,lifetime:1.25,fade:.55,acceleration:[0,-.32,0]});
}
export const removalPlan=makeRemoval();
export const materialEvents=removalEvents(removalPlan);
export const jointEvents=Object.freeze([{id:'hub-contact',time:moments.contact,role:'contact'}]);
