#!/usr/bin/env node
'use strict';
// Original synthetic timing fixture; no samples, downloads or external packages.
const fs = require('node:fs');
const path = require('node:path');
const out = process.argv[2];
if (!out || process.argv.length !== 3) throw new Error('Usage: node sound-smoke.cjs NEW_OUTPUT_DIRECTORY');
const SR = 48000, SECONDS = 3, N = SR * SECONDS;
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const silence = n => [new Float64Array(n), new Float64Array(n)];
const wav = channels => {
  const n = channels[0].length, bytes = new Uint8Array(44 + n * 4), v = new DataView(bytes.buffer);
  const ascii = (at, s) => { for (let i = 0; i < s.length; i++) bytes[at+i] = s.charCodeAt(i); };
  ascii(0,'RIFF'); v.setUint32(4,bytes.length-8,true); ascii(8,'WAVEfmt ');
  v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,2,true);
  v.setUint32(24,SR,true); v.setUint32(28,SR*4,true); v.setUint16(32,4,true); v.setUint16(34,16,true);
  ascii(36,'data'); v.setUint32(40,n*4,true);
  for(let i=0;i<n;i++) for(let c=0;c<2;c++){
    const x=channels[c][i]; assert(Number.isFinite(x) && Math.abs(x)<1,'Over-range sample');
    v.setInt16(44+i*4+c*2,Math.round(x*32767),true);
  }
  return bytes;
};
let seed = 12345;
const noise = () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/2147483648-1; };
const latch = new Float64Array(Math.round(.12 * SR));
const definitions = [
  {id:'contact',at:.35,duration:.22,anchor:.004,pan:0,role:'effects'},
  {id:'confirm',at:1.4,duration:.12,anchor:.004,pan:0,role:'effects'},
  {id:'space',at:1.4,duration:.65,anchor:.024,pan:.25,role:'ambience'}
];
const mix=silence(N), files={}, stems={};
for(const d of definitions){
  const n=Math.round(d.duration*SR), src=silence(n), stem=silence(N);
  const start=Math.round((d.at-d.anchor)*SR);
  let surface=0, body=0;
  for(let i=0;i<n;i++){
    const t=i/SR, fade=Math.min(t/.004,1)*Math.min((n-1-i)/(SR*.012),1);
    let x;
    if(d.id==='space'){
      // The space reflects the same latch, with a progressively softer edge.
      x=0;
      for(const [delay,gain] of [[.024,.32],[.061,.18],[.109,.09]]){
        const index=i-Math.round(delay*SR);
        if(index>=0 && index<latch.length) x+=gain*latch[index];
      }
      body+=.14*(x-body);
      x=body*fade;
    } else {
      const tap=d.id==='contact';
      surface+=(tap ? .16 : .32)*(noise()-surface);
      body+=(tap ? .026 : .06)*(surface-body);
      x=fade*Math.exp(-t/(tap ? .035 : .026))*(tap ? .73*body+.14*surface : .36*(surface-body));
      if(!tap) latch[i]=x;
    }
    const a=(d.pan+1)*Math.PI/4;
    src[0][i]=x*Math.cos(a); src[1][i]=x*Math.sin(a);
    for(let c=0;c<2;c++){stem[c][start+i]=src[c][i];mix[c][start+i]+=src[c][i];}
  }
  files[d.id+'.wav']=wav(src); files[d.id+'.stem.wav']=wav(stem); stems[d.id]=stem;
}
let peak=0,sum=0;
for(let i=0;i<N;i++) for(let c=0;c<2;c++){
  peak=Math.max(peak,Math.abs(mix[c][i]));sum+=mix[c][i]**2;
  assert(Math.abs(mix[c][i]-definitions.reduce((s,d)=>s+stems[d.id][c][i],0))<1e-12,'Stem sum mismatch');
  if(i>=.8*SR && i<1.2*SR) assert(mix[c][i]===0,'Quiet interval contaminated');
}
assert(peak>0 && peak<.5,'Fixture headroom failed');
assert(mix[0][N-1]===0 && mix[1][N-1]===0,'Tail truncated');
files['mix.wav']=wav(mix);
const plan={schema_version:1,video:{width:640,height:360,fps:30,duration:SECONDS,audio:'required'},
 shots:[{id:'study',start:0,end:SECONDS,purpose:'Original synthetic contact and UI timing study',focal_subject:'Abstract latch',camera_reason:'Fixed contact view'}],
 events:definitions.map(d=>({id:d.id,at:d.at,kind:'contact'})),
 sound_cues:definitions.map(d=>({id:d.id,event:d.id,offset:0,asset_anchor:d.anchor,duration:d.duration})),text:[]};
const manifest={schema_version:1,sample_rate:SR,master_gain_db:0,
 sources:definitions.map(d=>({cue:d.id,path:d.id+'.wav',trim_start:0,gain_db:0,fade_in:0,fade_out:0}))};
const report={fixture:'original-synthetic-contact-ui-space',sample_rate:SR,seconds:SECONDS,
 raw_sample_peak_dbfs:20*Math.log10(peak),raw_rms_dbfs:20*Math.log10(Math.sqrt(sum/(N*2))),
 true_peak_dbtp:null,integrated_lufs:null,encoded_measurement:'not-performed',
 listening:'not-reviewed',quiet_interval:[.8,1.2],
 anchors:definitions.map(d=>({cue:d.id,designed_anchor_seconds:d.at,source_anchor_seconds:d.anchor,
 note:'Designed envelope landmark; perceptual attack requires listening'}))};
files['plan.json']=JSON.stringify(plan,null,2)+'\n';
files['mix.json']=JSON.stringify(manifest,null,2)+'\n';
files['report.json']=JSON.stringify(report,null,2)+'\n';
// All signal checks finish before any output. Preserve an existing output directory.
fs.mkdirSync(out);
for(const [name,data] of Object.entries(files)) fs.writeFileSync(path.join(out,name),data,{flag:'wx'});
process.stdout.write(JSON.stringify(report,null,2)+'\n');
