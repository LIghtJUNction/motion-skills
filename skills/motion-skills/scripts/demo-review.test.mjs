import test from 'node:test';
import assert from 'node:assert/strict';
import { assess, template } from './demo-review.mjs';

const film = { seconds: 18, sha256: 'd'.repeat(64), audio: true };
function notes() {
  return { ...template(film), viewer: 'First-time museum visitor', recall: 'One exhibit still needs a label.',
    cases: [{ problem: 'Which exhibit lacks a label?', at: 0, action: 'Scan the shelf', actionAt: 6.1,
      result: 'One empty position marked on the map', resultAt: 9, until: 18, source: 'fixture',
      limit: 'One prepared shelf', verdict: 'clear' }],
    subtraction: { at: 3, removed: 'Intro logo', effect: 'The missing label reads sooner', decision: 'Keep it out' } };
}
test('preserve unobserved scopes, even when every result was marked clear', () => {
  assert.equal(assess(film,notes()).pending.length,3);
  assert.equal(assess({...film,audio:false},{...notes(),audio:false}).pending.length,2);
  assert.equal(assess(film,{...notes(),listened:true,muted:true,normalPlayback:true}).status,'observations recorded');
});
test('bind observations to content and duration, including audio-only edits', () => {
  for (const change of [{sha256:'e'.repeat(64)},{seconds:19},{audio:false}])
    assert.throws(() => assess(film,{...notes(),...change}), /Cut changed/);
});
test('require observable, ordered, bounded evidence', () => {
  for (const change of [{at:-1},{until:19},{actionAt:10},{resultAt:18},{source:'guess'},{limit:'  '},{at:null},{verdict:'passed'}]){
    const n = notes(); Object.assign(n.cases[0],change);
    assert.throws(() => assess(film,n));
  }
  assert.throws(() => assess(film,{...notes(),subtraction:null}));
});
test('do not accept a repeated action as a result or cover a broken case with another one', () => {
  const n = notes();
  n.cases.push({...n.cases[0],result:'Scan the shelf!'});
  assert.deepEqual(assess(film,n).revise,['case 2']);
  n.cases[1] = {...n.cases[0],verdict:'broken'};
  assert.equal(assess(film,n).status,'rework');
});
test('subtitle pressure and illustrations are prompts for inspection, never an automatic rating', () => {
  const n = notes(); n.cases[0].source = 'illustration';
  n.cues = [[0,.4,'一站式体验'],[.2,4,'已找到空位']];
  assert.equal(assess(film,n).flags.length,4);
  n.cues.push([9,8,'bad range']);
  assert.throws(() => assess(film,n));
});
