import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { blank, card, fit, pairs, review } from './audience-review.mjs';

const cut = () => ({
  ...blank(), cut: 'demo', context: 'museum', goal: 'replay', seconds: 8,
  picture: 'sample', expectation: 'Does it balance?',
  beats: [
    {role:'risk', at:4, observed:'Wide shot hides the base'},
    {role:'stay', at:0, observed:'The top tilts'},
    {role:'payoff', at:7, observed:'It stands upright'}
  ],
  hypotheses: { like:'Skill', save:'No future task', replay:'Inspect the pin' },
  keep:'Tilt', change:'Lower camera', measure:'Pin recall', revertIf:'No improvement'
});
const vote = (project, viewer, pick, first = 'baseline') => ({
  source:'human', context:'studio', feature:'hold reaction', project, viewer,
  goal:'save', first, pick
});
const set = ['a','b','c'].flatMap(project => [
  vote(project,'p','change'), vote(project,'q','change','change')
]);

test('portable CLI prints an empty card and the ballot has three matching questions', () => {
  const cli = fileURLToPath(new URL('./motion.mjs', import.meta.url));
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, [cli,'review','new'])), blank());
  const html = readFileSync(new URL('../references/blind-screen.html', import.meta.url), 'utf8');
  for (const goal of Object.keys(blank().hypotheses)) assert.ok(html.includes(goal + ':'));
  assert.throws(() => review(['card']));
});
test('sampled scopes remain pending and an explicit rejection survives', () => {
  const sample = card(cut());
  assert.equal(sample.status,'pending');
  assert.deepEqual(sample.pending,['playback','listening']);
  assert.deepEqual(sample.timeline.map(x=>x.at),[0,4,7]);
  assert.equal(card({...cut(),picture:'full',sound:'silent'}).status,'reviewed');
  assert.equal(card({...cut(),picture:'full',sound:'sample'}).status,'pending');
  const measured = card({...cut(),picture:'full',sound:'measured'});
  assert.equal(measured.status,'pending');
  assert.deepEqual(measured.pending,['listening']);
  assert.deepEqual(measured.coverage,{picture:'full',sound:'measured'});
  assert.deepEqual(card({...cut(),sound:'measured'}).pending,['playback','listening']);
  assert.equal(card({...cut(),rework:true}).status,'rework');
  assert.throws(() => card(blank()));
  assert.throws(() => card({...cut(), seconds:7}));
  assert.throws(() => card({...cut(), sound:'guessed'}));
  assert.throws(() => card({...cut(), beats:Array(3).fill(cut().beats[0])}));
});
test('record sparse observation gaps and bounded audio analysis without granting playback', () => {
  const report = card({...cut(), sampleTimes:[0,0.5,3,7.5], sound:'measured', audioMeasuredRange:[0,7.8]});
  assert.deepEqual(report.coverage.sampleTimes,[0,0.5,3,7.5]);
  assert.equal(report.coverage.largestUnobservedGap,4.5);
  assert.deepEqual(report.coverage.audioMeasuredRange,[0,7.8]);
  assert.deepEqual(report.pending,['playback','listening']);
  for (const sampleTimes of [[2,1],[1,1],[-1],[8],[NaN], '0,1']) {
    assert.throws(() => card({...cut(),sampleTimes}));
  }
  for (const audioMeasuredRange of [[0,9],[2,2],[-1,2],[0,NaN]]) {
    assert.throws(() => card({...cut(),sound:'measured',audioMeasuredRange}));
  }
  assert.throws(() => card({...cut(),audioMeasuredRange:[0,2]}));
  const full = {...cut(), picture:'full', sound:'full'};
  assert.deepEqual(card(full).pending,['sync']);
  assert.equal(card({...full,sync:'checked'}).status,'reviewed');
  assert.throws(() => card({...cut(),sync:'checked'}));
  assert.throws(() => card({...full,sync:'maybe'}));
});
test('reject duplicate, contradictory and non-human ballots', () => {
  assert.throws(() => fit([]));
  assert.throws(() => fit([...set,set[0]]),/Duplicate/);
  assert.throws(() => fit([...set,{...set[0],goal:'like',first:'change'}]),/Inconsistent/);
  for (const bad of [{source:'model'},{source:'platform'},{pick:'yes'},{viewer:''},{goal:'views'}])
    assert.throws(() => fit([{...set[0],...bad}]));
});
test('hold out entire projects and report baseline on the same decisions', () => {
  const [out] = fit(set);
  assert.equal(out.viewers,2);
  assert.equal(out.nextTest,'change');
  assert.deepEqual(out.heldOut,{hits:3,baselineHits:0,predicted:3,eligible:3});
  const [base] = fit(set.map(r=>({...r,pick:'baseline'})));
  assert.equal(base.heldOut.baselineHits,3);
  assert.equal(base.nextTest,'undecided');
  assert.equal(fit(set.slice(0,4))[0].heldOut.predicted,0);
  assert.equal(fit(set.filter(r=>r.first==='change'))[0].nextTest,'undecided');
  const many = Array.from({length:100},(_,i)=>vote('a','v'+i,'baseline'));
  assert.equal(fit([...set,...many])[0].heldOut.hits,0);
});
test('keep abstentions, position bias and separate audiences, features and goals', () => {
  const [one] = fit([set[0],vote('a','r','tie'),vote('a','q','neither','change')]);
  assert.equal(one.undecided,1);
  assert.equal(one.votes.neither,1);
  assert.equal(one.heldOut.eligible,0);
  assert.equal(fit(set.map(r=>({...r,pick:r.first})))[0].orderWarning,true);
  assert.equal(fit([...set,{...set[0],goal:'like'},{...set[0],feature:'pause'},
    {...set[0],context:'school',project:'d'}]).length,4);
});

test('public comparisons separate ratios, raw counts, abstentions and missing denominators', () => {
  const pair = {id:'one', reason:'Repeatable exercise', pick:'b',
    a:{likes:900,saves:240}, b:{likes:50,saves:62}};
  const out = pairs([pair, {...pair,id:'two',pick:'skip'},
    {...pair,id:'three',a:{likes:0,saves:3}}, {...pair,id:'four',a:{likes:100,saves:124}},
    {...pair,id:'five',b:{likes:100,saves:null}}]);
  assert.deepEqual(out.results.map(r=>r.ratio),['b','b','unknown','tie','unknown']);
  assert.equal(out.skipped,1);
  assert.equal(out.scored,1);
  assert.equal(out.ratioHits,1);
  assert.equal(out.sameSideHasMoreSaves,0);
  assert.deepEqual(out.versusMoreLikes,{scored:1,hits:1,baselineHits:0});
  assert.throws(() => pairs([pair,pair]));
  assert.throws(() => pairs([{...pair,b:{likes:-1,saves:8}}]));
  assert.throws(() => fit([pair]));
});
