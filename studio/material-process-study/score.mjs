import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {duration,moments,smooth,materialEvents,jointEvents} from './timing.mjs';

const out=resolve(process.argv[2]||'dist/material-process-study'),rate=48000,n=Math.round(duration*rate);
await mkdir(out,{recursive:true});
const music=new Float32Array(n*2),effects=new Float32Array(n*2),mix=new Float32Array(n*2);
const binSeconds=.05,bins=new Float64Array(Math.ceil(duration/binSeconds)+1);
for(const event of materialEvents)bins[Math.floor(event.at/binSeconds)]++;
const maxBin=Math.max(...bins),levels=bins.map((_,i)=>(bins[Math.max(0,i-1)]+bins[i]*2+bins[Math.min(bins.length-1,i+1)])/(4*maxBin));
let seed=12549,low=0;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**31-1};
for(let i=0;i<n;i++){
 const t=i/rate,noise=random();low+=.1*(noise-low);
 const f=t/binSeconds,j=Math.floor(f),density=levels[j]*(1-(f-j))+(levels[Math.min(j+1,levels.length-1)]||0)*(f-j);
 const grain=Math.sqrt(Math.max(0,density))*.055*(.7*low+.12*noise);
 const slide=smooth((t-moments.insertStart)/.3)*(1-smooth((t-moments.contact+.25)/.25))*.023*low;
 let contact=0;
 for(const e of jointEvents){const age=t-e.time;if(age>=0&&age<.7)contact+=.11*(Math.sin(2*Math.PI*740*age)*Math.exp(-age*29)+.42*Math.sin(2*Math.PI*1630*age)*Math.exp(-age*48)+.35*Math.sin(2*Math.PI*160*age)*Math.exp(-age*12));}
 const envelope=smooth(t/1.4)*(1-smooth((t-moments.tailStart)/(duration-moments.tailStart)));
 const frequencies=[196,246.9417,293.6648];
 for(let ch=0;ch<2;ch++){
  let chord=0;for(let k=0;k<frequencies.length;k++){const phase=2*Math.PI*frequencies[k]*t+ch*.12*(k+1);chord+=Math.sin(phase)*(.011/(1+k*.6))*(.91+.09*Math.sin(.9*t+k));}
  music[i*2+ch]=chord*envelope;
  effects[i*2+ch]=grain*(ch?.92:1)+slide+contact;
  mix[i*2+ch]=music[i*2+ch]+effects[i*2+ch];
 }
}
function peak(samples){let p=0;for(const value of samples)p=Math.max(p,Math.abs(value));return p}
const gain=Math.min(4,.66/peak(mix));
function wav(samples){
 const data=Buffer.alloc(44+samples.length*2);data.write('RIFF');data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(2,22);data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*4,28);data.writeUInt16LE(4,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(samples.length*2,40);
 for(let i=0;i<samples.length;i++)data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,samples[i]*gain))*32767),44+i*2);return data;
}
for(const [name,data] of [['music.wav',music],['material.wav',effects],['score.wav',mix]])await writeFile(join(out,name),wav(data));
const report={duration,sampleRate:rate,channels:2,origin:'Original deterministic synthesis; no reference audio used',speech:false,materialEvents:materialEvents.length,contactEvents:jointEvents,mixGain:gain,peakDbFS:20*Math.log10(peak(mix)*gain),listening:'not-reviewed',script: fileURLToPath(import.meta.url).split('/').at(-1)};
await writeFile(join(out,'score.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
