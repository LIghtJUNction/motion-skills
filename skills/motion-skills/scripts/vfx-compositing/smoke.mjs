import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { frame, pixel, state } from './scene.mjs';
const out=resolve(process.argv[2] || '/tmp/motion-vfx-smoke');
await mkdir(out,{recursive:true});
assert.deepEqual(pixel(106,90,.8),[63,79,82]); // actual overlap: foreground wins
assert.notDeepEqual(pixel(160,90,1.6),[22,29,35]);
assert.deepEqual(frame(1.7),frame(1.7)); // stable seek, no random regeneration
assert.equal(state(2-1e-6).x,state(2).x); // cut registration
assert.equal(state(2-1e-6).radius,state(2).radius);
assert.deepEqual(pixel(184,90,1.96),[22,29,35]); // particles released fully
assert.throws(()=>frame(NaN),RangeError);
for (const [i,t] of [0,.8,1.7,1.96,2,2.9].entries()) {
  const rgba=frame(t), rgb=Buffer.alloc(320*180*3);
  for(let p=0;p<320*180;p++) for(let c=0;c<3;c++) rgb[p*3+c]=rgba[p*4+c];
  await writeFile(resolve(out,`${i}.ppm`),Buffer.concat([Buffer.from('P6\n320 180\n255\n'),rgb]));
}
console.log(`PASS: occlusion, deterministic seek, cut anchor, particle release; six PPM frames: ${out}`);
