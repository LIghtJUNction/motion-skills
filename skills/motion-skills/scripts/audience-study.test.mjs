import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { study } from './audience-study.mjs';

const data = Array.from({length:300}, (_,i) => ({
  id: 'cut'+i, author:'name'+i, genre:i%2 ? 'studio' : 'road',
  feature:i%3 ? 'display' : 'practice', likes:2000, shares:i%2 ? 20 : 500,
  saves:(i%3 ? 40 : 1500) * (i%2 ? 1 : 2)
}));

test('separate public signals, suppress unsupported claims and leave out entire authors', () => {
  const result = study(data);
  assert.equal(result.status,'evaluated');
  assert.equal(result.authors,300);
  assert.equal(result.foldAuthors.reduce((x,y)=>x+y),300);
  assert.equal(result.metrics.likes.nextCheck,'none');
  assert.equal(result.metrics.savesPer100Likes.nextCheck,'genre+feature');
  assert.equal(result.metrics.sharesPer100Likes.nextCheck,'genre');
  assert.equal(result.metrics.sharesPer100Likes.onePlusFactors.length,0);
  const clones = data.map(r=>({...r, id:r.id+'b'}));
  const doubled = study([...data,...clones]);
  assert.deepEqual(result.foldAuthors,doubled.foldAuthors);
  assert.deepEqual(result.metrics,doubled.metrics);
  assert.deepEqual(result,study([...data].reverse()));
});

test('author-only cues cannot transfer to unseen authors', () => {
  const unique = data.map(r=>({...r,genre:r.author,feature:r.author}));
  const out = study(unique);
  for (const m of Object.values(out.metrics)) {
    assert.equal(m.logMAE.pooled,m.logMAE.feature);
    assert.equal(m.nextCheck,'none');
    assert.equal(m.genreCenters.length,0);
  }
});

test('retain zero saves, skip missing authors and disclose the denominator', () => {
  const small = study([{...data[0],likes:0},{...data[1],author:null},{...data[2],saves:0}]);
  assert.equal(small.status,'insufficient');
  assert.equal(small.eligible,1);
  assert.equal(small.missingAuthor,1);
  assert.equal(small.belowFloor,1);
  assert.equal(study(data,2001).eligible,0);
  assert.throws(()=>study(data,0));
  assert.throws(()=>study([data[0],data[0]]),/Duplicate/);
  for (const patch of [{author:''},{shares:null},{saves:-1},{likes:1.5},{source:'human'},{pick:'tie'}])
    assert.throws(()=>study([{...data[0],...patch}]));
});

test('CLI reads private rows without printing author keys or cut IDs', () => {
  const cli = fileURLToPath(new URL('./motion.mjs',import.meta.url));
  const out = execFileSync(process.execPath,[cli,'review','study','-','1000'],
    {input:JSON.stringify(data),encoding:'utf8'});
  assert.deepEqual(JSON.parse(out),study(data));
  assert.doesNotMatch(out,/name123|cut123/);
});

test('within-genre check counts each author and genre once per cue, including ties', () => {
  const paired = data.map((r,i) => ({...r,feature:'control',saves:100}));
  const more = paired.slice(0,10).map((r,i) => ({...r,id:r.id+'x',feature:'step',saves:i<6?101:i<9?99:100}));
  const rows = [...paired,...more,{...more[0],id:'extra'},{...more[0],id:'other',genre:'other'}];
  assert.deepEqual(study(rows).sameAuthorGenreSaves.find(r=>r.name==='step'),
    {name:'step',higher:6,lower:3,tied:1});
});

test('single-source caption coding and manual features cannot be mixed', () => {
  const captions = data.map(({feature,...r})=>({...r,
    caption:feature==='practice' ? '实用技巧 现场教你折纸' : '纸张展览'}));
  const tagged = study(captions);
  assert.equal(tagged.metrics.savesPer100Likes.nextCheck,'genre+feature');
  assert.ok(tagged.metrics.savesPer100Likes.onePlusFactors.some(r=>r.name==='实操'));
  assert.throws(()=>study([captions[0],data[1]]),/caption/);
  assert.throws(()=>study([{...data[0],caption:'hello'}]),/caption/);
});

test('compare detailed labels to one cue on identical held-out authors', () => {
  const rows = data.map((r,i) => ({...r, genre:'craft',
    feature:['实操','表演','情境'][i%3], saves:i%3 ? 20 : 900}));
  const collapsed = rows.map(r => ({...r,feature:r.feature==='实操' ? '实操' : '其余'}));
  const simple = study(collapsed).metrics.savesPer100Likes;
  assert.equal(simple.practiceCheck,undefined);
  const full = study(rows).metrics.savesPer100Likes;
  assert.equal(full.logMAE.binary,simple.logMAE.feature);
  assert.deepEqual(full.practiceCheck.binaryVsGenre,simple.featureVsGenre);
  assert.deepEqual(full.practiceCheck.binaryVsPooled,simple.combinedVsPooled);
  assert.equal(full.practiceCheck.binaryVsGenre.suggest,true);
  assert.equal(full.practiceCheck.detailVsBinary.suggest,false);
  const distinct = rows.map(r => r.feature==='情境' ? {...r,saves:220} : r);
  assert.equal(study(distinct).metrics.savesPer100Likes.practiceCheck.detailVsBinary.suggest,true);
  const filtered = rows.map(r => r.feature==='实操' ? {...r,likes:1} : r);
  assert.equal(study(filtered).metrics.savesPer100Likes.practiceCheck,undefined);
});

test('held-out genre diagnostics separate direction from error size and suppress small cells', () => {
  const rows = data.map((r,i) => ({...r,genre:'common',feature:'one',
    saves:i===0 ? 0 : i===1 ? 600 : 100}));
  // Each training fold has the same median. One author has two opposite errors.
  rows.push({...rows[0],id:'second',saves:200});
  for (let i=0;i<4;i++) rows.push({...rows[i],genre:'rare',id:'rare'+i,saves:100});
  const m = study(rows).metrics.savesPer100Likes;
  assert.equal(m.byGenre.length,1);
  const {name,authors,over,under,tied,logMAE} = m.byGenre[0];
  assert.deepEqual([name,authors,over,under,tied],['common',300,1,1,298]);
  const expected = (Math.log(11)/2 + Math.log(31/6))/300;
  assert.equal(logMAE.feature,Number(expected.toFixed(5)));
  assert.equal(logMAE.feature,logMAE.genre);
  assert.equal(logMAE.genre,logMAE.pooled);
  assert.doesNotMatch(JSON.stringify(m.byGenre),/name0|second|rare/);
});

test('genre error uses the same unseen authors and models as the overall comparison', () => {
  const rows = data.map((r,i) => ({...r,genre:'single',
    feature:['实操','other','live'][i%3],saves:i*7}));
  const m = study(rows).metrics.savesPer100Likes;
  assert.deepEqual(m.byGenre[0].logMAE,m.logMAE);
  assert.ok(Object.hasOwn(m.byGenre[0].logMAE,'binary'));
  const sparse = rows.map(r => ({...r,genre:r.author}));
  assert.deepEqual(study(sparse).metrics.savesPer100Likes.byGenre,[]);
});
