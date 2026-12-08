import test from 'node:test';
import assert from 'node:assert/strict';
import { fitRect, handoffState, mapAnchor } from './handoff.mjs';

const options = { id: 'fragment-7', source: { x: 760, y: 245, width: 340, height: 200 }, destination: { x: 170, y: 155, width: 760, height: 410 }, start: 1.2, lift: 0.65, hold: 3.7, returnDuration: 0.65 };
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, `${a} differs from ${b}`);

test('fitted detail stays contained and undistorted in a different aspect region', () => {
  const r=fitRect(options.source, options.destination), d=options.destination;
  close(r.width/r.height, options.source.width/options.source.height);
  assert.ok(r.x>=d.x && r.y>=d.y && r.x+r.width<=d.x+d.width+1e-8 && r.y+r.height<=d.y+d.height+1e-8);
  close(r.x+r.width/2,d.x+d.width/2); close(r.y+r.height/2,d.y+d.height/2);
});
test('identity, aspect and normalized anchors survive the entire lift and return', () => {
  for(let i=0;i<=480;i++) {
    const state=handoffState(i/60,options), a=mapAnchor(state.rect,{u:.7,v:.23});
    assert.equal(state.id,options.id); close(state.rect.width/state.rect.height,1.7);
    close((a.x-state.rect.x)/state.rect.width,.7); close((a.y-state.rect.y)/state.rect.height,.23);
    assert.ok(state.progress>=0 && state.progress<=1);
  }
  assert.deepEqual(handoffState(0,options).rect,options.source);
  assert.deepEqual(handoffState(8,options).rect,options.source);
});
test('ordinary handoff has no position jump at ownership boundaries', () => {
  for(const t of [options.start,options.start+options.lift,options.start+options.lift+options.hold,options.start+options.lift+options.hold+options.returnDuration]) {
    const a=handoffState(t-1e-5,options).rect,b=handoffState(t+1e-5,options).rect;
    for(const key of Object.keys(a)) assert.ok(Math.abs(a[key]-b[key])<.001);
  }
  assert.equal(handoffState(1.5,options).annotationOpacity,0);
});
test('reduced motion uses only exact source or exact destination with the same detail interval', () => {
  const reduced={...options,reducedMotion:true};
  for(let i=0;i<=480;i++) {
    const r=handoffState(i/60,reduced);
    assert.ok(r.progress===0||r.progress===1);
    assert.equal(r.phase,handoffState(i/60,options).phase);
  }
});
test('invalid geometry, unknown identity and out-of-bounds anchors fail explicitly', () => {
  assert.throws(()=>handoffState(2,{...options,id:''}));
  assert.throws(()=>handoffState(2,{...options,lift:0}));
  assert.throws(()=>handoffState(2,{...options,source:{...options.source,width:0}}));
  assert.throws(()=>mapAnchor(options.source,{u:2,v:.5}));
  assert.throws(()=>handoffState(NaN,options));
});
