import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { searchCommons } from '../skills/motion-skills/scripts/source.mjs';
import { resourceIndex } from './resource-index.mjs';
import { pictureClock } from '../skills/motion-skills/assets/umbra/clock.mjs';

function isolated(t) {
  const dir = mkdtempSync(join(tmpdir(), 'motion space & tools-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const root = join(dir, 'renamed');
  cpSync(fileURLToPath(new URL('../skills/motion-skills',import.meta.url)),root,{recursive:true});
  const cli = join(root, 'scripts/motion.mjs');
  const opts = {cwd:dir, encoding:'utf8', env:{...process.env, XDG_STATE_HOME:join(dir,'state')}};
  const run = (...args) => execFileSync(process.execPath,[cli,...args],opts);
  const fail = (...args) => {
    const result = spawnSync(process.execPath,[cli,...args],opts);
    assert.notEqual(result.status,0);
    return result.stderr;
  };
  return { dir,root,run,fail };
}

test('offline search finds Chinese terms, combinations, script names and misses', t => {
  const {run} = isolated(t);
  const ids = (...args) => JSON.parse(run('find',...args,'--json')).map(row=>row.id);
  assert.deepEqual(ids('滑杆变景', 'scene-control.mjs'), ['layered-mask-reveal']);
  assert.deepEqual(ids('昼夜切换', '分层抠像'), ['layered-mask-reveal']);
  assert.deepEqual(ids('蒙版卡点', 'mask-beats.mjs'), ['layered-mask-reveal']);
  assert.deepEqual(ids('分区显色', 'mask-beats.md'), ['layered-mask-reveal']);
  assert.deepEqual(ids('眼神戏', 'quiet-look.mjs'), ['elastic-character-performance']);
  assert.deepEqual(ids('沉默特写'), ['elastic-character-performance']);
  const actor = JSON.parse(run('show', 'elastic-character-performance', '--json'));
  assert.ok(actor.notes.includes('references/quiet-look.md'));
  assert.ok(actor.scripts.includes('scripts/quiet-look.mjs'));
  assert.deepEqual(ids('倒影'),['adaptive-video-art']);
  assert.deepEqual(ids('歌词海报'),['soft-type-reveals']);
  assert.deepEqual(ids('歌词字幕特效'),['soft-type-reveals']);
  assert.deepEqual(ids('艺术字幕'),['soft-type-reveals']);
  assert.deepEqual(ids('素材查重'),['adaptive-video-art']);
  assert.deepEqual(ids('真实风'),['adaptive-video-art']);
  assert.deepEqual(ids('lyric poster','type-motion.mjs'),['soft-type-reveals']);
  assert.deepEqual(ids('抽帧MV'),['adaptive-video-art']);
  assert.deepEqual(ids('定格拼贴','pose_strip.py'),['adaptive-video-art']);
  assert.deepEqual(ids('music_lanes.py','光场'),['abstract-field-sculpture']);
  assert.deepEqual(ids('film-that-does-not-exist'),[]);
  const card=JSON.parse(run('show','parametric-curve-anatomy','--json'));
  assert.ok(card.scripts.includes('scripts/folded-swarm.mjs'));
  assert.ok(card.assets.includes(card.preview));
  assert.equal(card.source,'bundled');
});

test('online source lookup keeps page order, provenance and planned status separate from offline find', async t => {
  const {run,fail}=isolated(t);
  const ids=term=>JSON.parse(run('find',term,'--json')).map(row=>row.id);
  for (const term of ['真实素材','文旅宣传片','声画蒙太奇','sound-led montage']) {
    assert.deepEqual(ids(term), ['adaptive-video-art']);
  }
  assert.match(fail('source','audio'),/Usage/);
  assert.match(fail('source','script','waves'),/Usage/);
  for (const term of ['https://example.org/ref','/local/file','~/clip','../private.mp4','C:\\local\\file']) {
    assert.match(fail('source','video',term),/public search terms/);
  }
  const page = (index,mediatype,extmetadata) => ({
    index, title: 'File:Test '+index,
    imageinfo: [{mediatype,descriptionurl:'page'+index,url:'original'+index,extmetadata}],
  });
  for (const [kind,type] of [['video','VIDEO'],['audio','AUDIO'],['image','BITMAP']]) {
    const result = await searchCommons(kind,['港口','A&B'],async url=>{
      assert.equal(url.origin,'https://commons.wikimedia.org');
      assert.equal(url.searchParams.get('gsrsearch'),'港口 A&B filetype:'+type.toLowerCase());
      assert.equal(url.searchParams.get('gsrnamespace'),'6');
      return Response.json({query:{pages:[
        page(2,type,{AttributionRequired:{value:'false'}}), {}, page(3,'DRAWING'),
        page(1,type,{Artist:{value:'<a>One &amp; Two</a>'},LicenseShortName:{value:'CC BY 4.0'}}),
      ]}});
    });
    const [first,second]=result.candidates;
    assert.deepEqual(result.candidates.map(p=>p.page),['page1','page2']);
    assert.equal(first.original,'original1');
    assert.equal(first.creator,'One & Two');
    assert.equal(first.license,'CC BY 4.0');
    assert.equal(second.license,null);
    assert.equal(first.attributionRequired,null);
    assert.equal(second.attributionRequired,false);
    assert.ok(result.candidates.every(p=>p.status==='planned'));
  }
});

test('footage shortlist favors fresh local shots and only records final originals', async t => {
  const {run, fail, dir} = isolated(t);
  const page = 'https://example.org/works/crossing';
  const defaults = {origin:'zh-TW', captured:'2024-02', overused:false};
  const assets = [
    {origin:'ja-JP', captured:'2024-12'},
    {origin:'zh-SG', captured:'2024-11'},
    {page}, {captured:'2024-02-15'},
    {captured:'2010', archiveReason:'Only record of the previous bridge.'},
    {overused:true, archiveReason:'Required date'},
    {captured:'1998', archiveReason:' '},
    {captured:'2024-02-30'}, {captured:null}, {overused:null},
    {page:page+'#detail'},
  ].map((fields,index) => {
    const path = 'clip-'+index;
    writeFileSync(join(dir,path),'source '+index);
    return {...defaults,path,...fields};
  });
  const manifest = (assets, options={}) => writeFileSync(join(dir,'cut.json'),
    JSON.stringify({audience:'zh-TW', since:'2024', assets, ...options}));
  const review = (mode='check') => JSON.parse(run('footage',mode,'cut.json'));
  manifest(assets);
  assert.match(fail('footage','record','cut.json'), /Nothing recorded/);
  const {candidates,blocked,recorded} = review();
  assert.equal(recorded,0);
  assert.deepEqual(candidates.map(c=>c.index), [3,2,1,0,4]);
  assert.deepEqual(blocked.map(c=>c.reasons), [
    ['overused'], ['archive-reason-required'], ['verify-capture-date'], ['verify-capture-date'],
    ['review-required'], ['duplicate'],
  ]);
  manifest(assets,{setting:'ja-JP'});
  assert.equal(review().candidates[0].index,0);
  manifest([assets[0],assets[4]],{setting:'zh-TW'});
  assert.equal(review().candidates[0].index,1);
  manifest(assets,{audience:'zh'});
  assert.equal(review().candidates[0].index,1);
  manifest([assets[2]]);
  assert.equal(review('record').recorded,1);
  writeFileSync(join(dir,'renamed.mov'),'source 2');
  manifest([{...defaults,path:'renamed.mov'},assets[10],assets[1]]);
  assert.deepEqual(review().blocked.map(c=>c.reasons), [['used'],['used']]);
  const keys = readFileSync(join(dir,'state/motion-skills/footage.keys'),'utf8');
  assert.match(keys,/^file:[a-f0-9]{64}\npage:[a-f0-9]{64}\n$/);
  writeFileSync(join(dir,'renamed','escape.json'),JSON.stringify({audience:'en',since:'2020',
    assets:[{...defaults,path:'../renamed.mov'}]}));
  assert.match(fail('footage','check','renamed/escape.json'), /inside the project/);

  const original = process.env.XDG_STATE_HOME;
  process.env.XDG_STATE_HOME = join(dir,'state');
  try {
    const found = await searchCommons('video',['ferry'],async url=>{
      assert.match(url.searchParams.get('iiextmetadatafilter'), /DateTimeOriginal/);
      const pages = [page, 'archive', 'undated', 'new'].map((descriptionurl,index)=>({
        index, imageinfo:[{descriptionurl,mediatype:'VIDEO',url:'file'+index,
          extmetadata:{DateTimeOriginal:{value:['2024-01-01','2002-03-19',null,'2023-08-19 12:44:00'][index]}}}],
      }));
      return Response.json({query:{pages}});
    });
    assert.deepEqual(found.candidates.map(c=>c.page), ['new','archive','undated']);
    assert.ok(found.candidates.every(c=>c.status==='planned'));
  } finally {
    if (original === undefined) delete process.env.XDG_STATE_HOME;
    else process.env.XDG_STATE_HOME = original;
  }
});

test('successful empty search differs from HTTP and API failures', async () => {
  const lookup=response=>searchCommons('audio',['quay'],async()=>response);
  assert.deepEqual((await lookup(Response.json({batchcomplete:true}))).candidates,[]);
  await assert.rejects(lookup(new Response(null,{status:429})),/HTTP 429/);
  await assert.rejects(lookup(Response.json({error:{info:'busy'}})),/busy/);
  await assert.rejects(lookup(Response.json({})),/Incomplete/);
});

test('all previews render into the board with local links and editable originals',t=>{
  const {run,dir,fail}=isolated(t);
  const rows=JSON.parse(run('find','--json'));
  run('board','index.html');
  const text=readFileSync(join(dir,'index.html'),'utf8');
  assert.equal(text.match(/<article /g).length,rows.length);
  assert.equal(text.match(/data:image\/svg\+xml/g).length,rows.length);
  assert.doesNotMatch(text,/\{\{TITLE\}\}|%7B%7BTITLE%7D%7D/i);
  for (const [,url] of text.matchAll(/href="(file:[^"]+)"/g)) {
    const file=fileURLToPath(url.replaceAll('&amp;','&'));
    assert.ok(file.startsWith(dir) && existsSync(file),file);
  }
  run('get','soft-type-reveals','type.svg');
  assert.match(readFileSync(join(dir,'type.svg'),'utf8'),/\{\{TITLE\}\}/);
  assert.match(fail('get','soft-type-reveals','type.svg'),/EEXIST/);
  assert.match(fail('get','soft-type-reveals','../SKILL.md','x'),/listed/);
  assert.match(fail('board','index.html'),/EEXIST/);
  assert.match(fail('get','missing','x'),/Unknown/);
});

test('portable examples write to fresh directories and respect resource integrity',t=>{
  const {run,fail,dir,root}=isolated(t);
  for(const [id,file] of [['score','score.mix.wav'],['vfx','5.ppm'],['foley','mix.wav']]){
    run('demo',id,id);
    assert.ok(readFileSync(join(dir,id,file)).length>100);
    assert.match(fail('demo',id,id),/EEXIST/);
  }
  writeFileSync(join(root,'resources/techniques/motion-soundtrack/assets/score.example.json'),'{}');
  assert.match(fail('demo','score','changed'),/manifest/);
  assert.ok(!existsSync(join(dir,'changed')));
});

test('score drives seekable picture controls through the last exposure',()=>{
  const low=Array(281).fill(.5);
  const clock=pictureClock({hz:10,duration:28,low,body:low,air:low,onset:low});
  const last=clock(27.999);
  assert.ok(clock(2.61).split(' ').map(Number).every(Number.isFinite));
  assert.equal(last,clock(27.999));
  assert.notEqual(clock(10),last);
});

test('the public index covers every registered resource',()=>{
  assert.equal(readFileSync(new URL('../docs/resources.md',import.meta.url),'utf8'), resourceIndex());
});
