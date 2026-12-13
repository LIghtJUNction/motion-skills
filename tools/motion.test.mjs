import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  assert.deepEqual(ids('倒影'),['adaptive-video-art']);
  assert.deepEqual(ids('歌词海报'),['soft-type-reveals']);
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
