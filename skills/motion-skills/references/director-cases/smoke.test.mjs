import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kinds, sample, primitives, render } from './study.mjs';
test('a result never precedes its input; all samples finite and padding has a fixed support',()=>{
  for(let i=0;i<=240;i++) {
    const t=i/120;
    const c=sample('causal',t);
    if(c.lit) assert.equal(c.p,1);
    const f=sample('feedback',t);
    if(f.closed) assert.equal(f.p,1);
    const prediction=sample('prediction',t);
    if(prediction.x+16>280 && prediction.x-16<292) assert.ok(prediction.y-16>=220, 'drop clears the visible barrier');
    const r=sample('reaction',t);
    if(t<.72) assert.equal(r.compression,0);
    const pad=primitives(r)[2];
    assert.ok(Math.abs(pad[2]+pad[4]-220)<1e-9);
    for(const kind of kinds) for(const p of primitives(sample(kind,t)))
      for(const v of p.slice(1)) if(typeof v==='number') assert.ok(Number.isFinite(v));
  }
});
test('prediction includes an actual pause; reduced motion preserves final state',()=>{
  assert.deepEqual(sample('prediction',.6),sample('prediction',1));
  for(const k of kinds) assert.deepEqual(sample(k,0,true),sample(k,2));
  assert.throws(()=>sample('missing',1));
  assert.throws(()=>sample('causal',NaN));
});
test('documented CLI produces twelve independent static frames without fetching assets',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'director-cases-'));
  try {
    const path=join(dir,'study.svg');
    execFileSync(process.execPath,[fileURLToPath(new URL('./study.mjs',import.meta.url)),'--svg',path]);
    const text=await readFile(path,'utf8');
    assert.equal((text.match(/<g transform/g)||[]).length,12);
    assert.ok(!/https?:\/\/(?!www\.w3\.org)|<image|<script/.test(text));
  } finally { await rm(dir,{recursive:true,force:true}); }
});
test('repository Canvas entry contract balances transforms at every scene boundary',()=>{
  let depth=0, draws=0;
  const ctx={save(){depth++;},restore(){depth--;},scale(){},fillRect(){draws++;},beginPath(){},arc(){},fill(){draws++;}};
  for(const t of [0,1.99,2,3.99,4,5.99,6,7.99]) { render(ctx,t,640,360);assert.equal(depth,0); }
  assert.ok(draws>0);
});
