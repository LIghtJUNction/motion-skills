#!/usr/bin/env node
// Validate a private preproduction comparison. No files leave the machine.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const axes = ['premise','image','motion','voice','sound','edit'];
const norm = x => typeof x === 'string' ? x.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'') : '';
const need = (x,msg) => { if (!norm(x)) throw Error(msg); };
function check(plan){
  const {ideas, recent, pick, why, remaking, fixed = {}} = plan;
  if (!Array.isArray(ideas) || ideas.length < 6) throw Error('Need at least six ideas');
  if (!Array.isArray(recent) || typeof remaking !== 'boolean') throw Error('Declare recent and remaking');
  if (!recent.length) need(plan.historyGap,'Explain missing history');
  if (remaking && !recent.length) throw Error('Include rejected treatment first');
  for(const [key,reason] of Object.entries(fixed)){
    if (!axes.includes(key)) throw Error('Unknown constraint '+key);
    need(reason,'Cite the explicit user constraint');
  }
  const free = axes.filter(k=>!Object.hasOwn(fixed,k));
  if(!free.length) throw Error('No creative choices left for comparison');
  const ids = new Set();
  for (const [i,row] of [...ideas,...recent].entries()){
    for (const key of axes) need(row[key], 'Missing '+key+' at row '+i);
    if(i>=ideas.length) continue;
    need(row.id,'Missing idea id');
    if(ids.has(norm(row.id))) throw Error('Duplicate idea id');
    ids.add(norm(row.id));
    for(const other of [...ideas.slice(0,i),...recent]){
      const diff = free.filter(k=>norm(row[k])!==norm(other[k]));
      if(diff.length < Math.min(3,free.length)) throw Error('Too similar: '+row.id);
    }
  }
  const chosen = ideas.find(r=>r.id===pick);
  if(!chosen) throw Error('Select an idea by id');
  need(why,'Explain selection');
  if(remaking) for(const k of free) if(norm(chosen[k])===norm(recent[0][k])) throw Error('Repeated rejected '+k);
}
if(process.argv[2]==='--self-test'){
  const row = i=>Object.fromEntries(['id',...axes].map(k=>[k,k+i]));
  const p={ideas:Array.from({length:6},(_,i)=>row(i)),recent:[row(9)],remaking:true,pick:'id0',why:'test'};
  check(p);
  assert.throws(()=>check({...p,ideas:p.ideas.slice(1)}),/six/);
  assert.throws(()=>check({...p,ideas:[...p.ideas,{...row(1),id:'copy',image:'recolor'}]}),/similar/);
  assert.throws(()=>check({...p,recent:[{...row(9),voice:'voice0'}]}),/voice/);
  assert.throws(()=>check({...p,recent:[]}));
  assert.throws(()=>check({...p,pick:'missing'}));
  console.log('Divergence tests passed');
} else {
  check(JSON.parse(readFileSync(process.argv[2], 'utf8')));
  console.log('Structure passed. Review actual visual and audio differences before production.');
}
