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
  const opts = {cwd:dir, encoding:'utf8'};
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
  assert.deepEqual(ids('倒影'),['adaptive-video-art']);
  assert.deepEqual(ids('歌词海报'),['soft-type-reveals']);
  assert.deepEqual(ids('歌词字幕特效'),['soft-type-reveals']);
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
