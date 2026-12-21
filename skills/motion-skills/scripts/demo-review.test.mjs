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

test('explicit title deadline and first spoken subject are independent of other outcomes', () => {
  const n = {...notes(), listened:true, brief:{opening:{subject:'Tide', by:0, speakFirst:true,
    visibleText:'TIDE', firstVisible:0, firstLine:'T i d e, a port guide.'}}};
  assert.deepEqual(assess(film,n).revise,[]);
  const o = n.brief.opening;
  o.visibleText = 'Tides'; o.firstLine = 'Tidepool';
  assert.deepEqual(assess(film,n).revise,['opening title','first spoken line']);
  o.visibleText = 'TIDE'; o.firstVisible = .01; o.firstLine = 'Welcome to Tide';
  assert.deepEqual(assess(film,n).revise,['opening title','first spoken line']);
  o.firstVisible = 0; o.visibleText = 'Bay'; o.speakFirst = false;
  assert.deepEqual(assess(film,n).revise,['opening title']);
  o.firstVisible = null; o.speakFirst = true; o.firstLine = '';
  assert.ok(assess(film,n).pending.includes('opening picture not checked'));
  assert.ok(assess(film,n).pending.includes('first spoken line not checked'));
  assert.ok(assess({...film,audio:false},{...n,audio:false}).revise.includes('missing spoken opening'));
  o.by = -1; assert.throws(() => assess(film,n));
});
test('music is allowed during a narration break and touching intervals do not overlap', () => {
  const n = {...notes(), listened:true, brief:{noNarration:[[4,7]], speech:[[0,4],[7,18]]}};
  n.cues = [[.2,4,'Port'],[7,12,'Ferry']];
  assert.deepEqual(assess(film,n).revise,[]);
  n.brief.speech[0][1] = 4.01; n.cues[1][0] = 6.99;
  assert.deepEqual(assess(film,n).revise,['noNarration 1 speech overlap','noNarration 1 narration caption overlap']);
  delete n.brief.speech;
  assert.ok(assess(film,n).pending.includes('noNarration 1 check voice track'));
  for (const bad of [null,{}, {noNarrations:[]}, {noNarration:[]}, {noNarration:[[3,2]]},
    {noNarration:[[0,18]],speech:[[0,19]]}]) assert.throws(() => assess(film,{...n,brief:bad}));
});
