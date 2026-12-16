import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { focus, parseBrief, routes, search, skills } from '../skills/motion-skills/scripts/astra.mjs';
import { sourceUrl } from '../skills/motion-skills/scripts/astra-files.mjs';

const root = fileURLToPath(new URL('../skills/motion-skills/', import.meta.url));
const ref = name => JSON.parse(readFileSync(join(root,'references/astra',name+'.json')));
const extras = ref('support-files');
const manifests = ref('city-files');
const city = skills.find(s=>s.id==='cinematic-blender-shots');
const sha = text => createHash('sha256').update(text).digest('hex');
const validHash = /^[0-9a-f]{64}$/;
const temp = t => {
  const path = mkdtempSync(join(tmpdir(),'astra test '));
  t.after(()=>rmSync(path,{recursive:true,force:true}));
  return path;
};

test('pins, evidence and links cover the portable catalog without duplicate skill files', () => {
  const byId = new Map(skills.map(s=>[s.id,s]));
  const byRepo = new Map(skills.map(s=>[s.repo,s]));
  assert.equal(skills.length,byId.size);
  assert.equal(skills.length,new Set(skills.map(s=>s.sha256)).size);
  assert.equal(byRepo.size,ref('sources').length);
  assert.equal(routes.length, new Set(routes.map(r=>r.id)).size);
  const guide = readFileSync(join(root,'references/astra-video.md'),'utf8');
  assert.ok(guide.includes(byRepo.size+' 个仓库的 '+skills.length+' 份技能说明'));
  for (const tag of ['doc63','repo63','astra','general']) {
    assert.ok(guide.includes('| `'+tag+'` | '+skills.filter(s=>s.signal===tag).length+' |'),tag);
  }
  for (const row of skills) {
    assert.match(row.id,/^[a-z0-9][a-z0-9/-]*$/);
    assert.match(row.sha256,validHash);
    assert.match(sourceUrl(row,row.path),/^https:\/\/github\.com\/.*\/SKILL\.md$/i);
    assert.ok(row.license && routes.some(r=>r.id===row.stage));
    assert.ok(['doc63','repo63','astra','general'].includes(row.signal));
    if (row.signal==='doc63') assert.ok(focus[row.id]?.length>10,row.id);
    if (row.signal==='repo63') {
      assert.match(row.mention,/^README/);
      assert.ok(extras[row.repo].some(([p])=>p===row.mention));
    }
  }
  for (const id of Object.keys(focus)) assert.ok(byId.has(id));
  for (const r of routes) {
    assert.ok(existsSync(join(root,'references',r.local)),r.local);
    assert.ok(r.start.length && r.do && r.check && skills.some(s=>s.stage===r.id));
    for (const id of [...r.start,...Object.keys(r.prefer || {})]) assert.ok(byId.has(id),id);
  }
  for (const [repo, rows] of Object.entries(extras)) {
    const source=byRepo.get(repo);
    assert.equal(new Set(rows.map(([p])=>p)).size,rows.length);
    for (const [p,h] of rows) {
      assert.match(sourceUrl(source,p,true),/^https:\/\/raw\.githubusercontent\.com\//);
      assert.match(h,validHash);
    }
  }
});

test('scopes distinguish mentions from general tools and exact city aliases work', () => {
  const n = signal => skills.filter(s=>s.signal===signal).length;
  assert.equal(search('','doc63').length,n('doc63'));
  assert.equal(search('6.3 Astra').length,n('doc63')+n('repo63'));
  assert.ok(search('blender').length>10);
  assert.ok(search('6.3 Astra Blender').some(s=>s.id==='gpt63-blender-render-rules'));
  assert.throws(()=>search('','official'),/scope/);
  for (const q of ['cinematic-city-blender','Cinematic City Blender','cinematic-blender-shots']) {
    assert.deepEqual(search(q).map(s=>s.id),[city.id]);
    assert.equal(search(q,'6.3').length,0);
  }
  assert.equal(search('城市航拍')[0].id,city.id);
  assert.equal(search('角色动捕')[0].id,'mov2rig');
  assert.equal(search('film-that-does-not-exist').length,0);
});

test('brief routing finds mixed scripts, multiple departments, the correct preset and local review', () => {
  const plan=parseBrief('用Blender做山村航拍，带原声和字幕');
  assert.deepEqual(plan.map(r=>r.stage),['city','blender','sound','captions']);
  assert.match(plan[0].project,/village$/);
  assert.equal(parseBrief('漫剧')[0].skills[0],'opentv-comic-drama');
  assert.equal(parseBrief('C4D')[0].skills[0],'cinema4d-mcp');
  assert.equal(parseBrief('歌词同步')[0].skills[0],'suno-mcp-lyric-video');
  assert.match(parseBrief('海港码头')[0].project,/harbour$/);
  assert.match(parseBrief('cinematic-city-blender')[0].project,/street$/);
  assert.ok(parseBrief('9:16 口播').some(r=>r.stage==='vertical'));
  assert.deepEqual(parseBrief('MV剪辑').map(r=>r.stage),['cut','sound']);
  assert.ok(parseBrief('角色动捕，绕拍').some(r=>r.skills.includes('mov2rig')));
  assert.ok(parseBrief('审片')[0].local.endsWith('audience-review.md'));
  assert.equal(parseBrief('astra:gpt63-blender-render-rules')[0].skills[0],'gpt63-blender-render-rules');
  assert.throws(()=>parseBrief('6.3 Astra'),/doc63/);
  assert.throws(()=>parseBrief('unrelated-unknown-xyz'),/astra find/);
});

test('project source sets include the dependencies of each scene and the village override', () => {
  assert.equal(city.license,'MIT');
  for (const [kind,items] of Object.entries(manifests)) {
    assert.equal(new Set(items.map(([n])=>n)).size,items.length);
    for (const [name,p,h] of items) {
      sourceUrl(city,p);
      sourceUrl(city,name);
      assert.match(h,validHash);
      assert.match(name,/(?:LICENSE|\.py|\.sh|\.md|\.json)$/);
    }
    if (kind==='common') continue;
    const paths=new Map([...manifests.common,...items].map(([n,p])=>[n,p]));
    for (const name of ['LICENSE','env.sh','assemble.sh','lib/shot.py','shot.json','look.json','matchmove/track.py',
      'assets/vehicles.py','matchmove/solve.py','matchmove/level.py']) assert.ok(paths.has(name),name);
    if (kind==='village') {
      assert.ok(paths.has('assets/people.py'));
      assert.match(paths.get('fx/steam.py'),/^examples\/village\//);
    }
    if (kind==='harbour') assert.ok(paths.has('assets/cranes.py'));
    if (kind==='street') assert.ok(paths.has('assets/example_block.py'));
  }
});

test('cache checks every read, enforces pinned network paths and fails closed on corruption', async t=>{
  const dir=temp(t);
  const old=process.env.XDG_CACHE_HOME;
  process.env.XDG_CACHE_HOME=dir;
  t.after(()=>{ if (old===undefined) delete process.env.XDG_CACHE_HOME; else process.env.XDG_CACHE_HOME=old; });
  const {readSource}=await import(pathToFileURL(join(root,'scripts/astra-files.mjs')).href+'?test');
  const sample='plain text 测试\n';
  const hash=sha(sample);
  for (const p of ['../x','/etc/file','a//b','a\\b','./unsafe']) assert.throws(()=>sourceUrl(city,p));
  assert.throws(()=>sourceUrl({...city,rev:'main'},'SKILL.md'));
  let requests=0;
  const request=async (url,opts)=>{
    ++requests;
    assert.equal(url,sourceUrl(city,city.path,true));
    assert.equal(opts.redirect,'error');
    return new Response(sample);
  };
  const get=offline=>readSource(city,city.path,hash,{offline,request});
  await assert.rejects(get(true),/Offline/);
  await assert.rejects(readSource(city,city.path,hash,{request:async()=>new Response('bad')}),/integrity/);
  await assert.rejects(readSource(city,city.path,hash,{request:async()=>new Response('x'.repeat(1048577))}),/Oversized/);
  assert.equal(await get(false),sample);
  assert.equal(await get(true),sample);
  assert.equal(requests,1);
  writeFileSync(join(dir,'motion-skills/astra',hash),'mutated');
  await assert.rejects(get(true), /integrity/);
  assert.equal(requests,1);
});

test('a relocated director preserves built-in lookup and constructs projects from offline fixtures', t=>{
  const dir=temp(t), home=join(dir,'director');
  cpSync(root,home,{recursive:true});
  const cli=join(home,'scripts/motion.mjs');
  const options={cwd:dir, encoding:'utf8',env:{...process.env,XDG_CACHE_HOME:dir}};
  const run=(...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args,'--json'],options));
  const fail=(...args)=>{
    const p=spawnSync(process.execPath,[cli,...args],options);
    assert.notEqual(p.status,0);
    return p.stderr;
  };
  assert.equal(run('find','倒影')[0].id,'adaptive-video-art');
  const result=run('find','cinematic-city-blender');
  assert.equal(result[0].id,'astra:'+city.id);
  assert.equal(run('show',result[0].id).repo,city.repo);
  assert.equal(run('astra','stats').documents,skills.length);
  assert.ok(run('astra','files',city.id).some(row=>row.path==='docs/02-matchmove.md'));
  assert.match(fail('astra','read',city.id,'../LICENSE','--offline'),/pinned path/);
  const dest=join(dir,'untouched');
  assert.match(fail('astra','city',dest,'wrong','--offline'),/street/);
  assert.match(fail('astra','city',dest,'street','--offline'),/Offline/);
  assert.ok(!existsSync(dest));
  // Tiny local bytes exercise the same adapter without redistributing upstream code.
  const cached=join(dir,'motion-skills/astra');
  mkdirSync(cached,{recursive:true});
  const fixture=structuredClone(manifests);
  for (const [kind,rows] of Object.entries(fixture)) for(const row of rows) {
    let body=kind+' '+row[0]+'\n';
    if (row[0]==='shot.json') body=JSON.stringify({fps:24,frames:240,modules:[{street:'example_block',harbour:'ship',village:'houses'}[kind]]});
    if (row[0]==='render_pass.py') body='eval(v_)';
    if (row[0]==='assemble.sh') body='"$BLENDER" -b ';
    row[2]=sha(body);
    writeFileSync(join(cached,row[2]),body);
  }
  writeFileSync(join(home,'references/astra/city-files.json'),JSON.stringify(fixture));
  for (const scene of ['street','harbour','village']) {
    const p=join(dir,scene);
    const v=run('astra','city',p,scene,'--offline');
    assert.equal(v.executed,false);
    assert.equal(v.scene,scene);
    assert.match(readFileSync(join(p,'assemble.sh'),'utf8'),/-noaudio/);
    assert.match(readFileSync(join(p,'render_pass.py'),'utf8'),/ast\.literal_eval/);
    if (scene==='street') {
      assert.deepEqual(v.modules,['avenue']);
      assert.ok(existsSync(join(p,'MOTION-SKILLS-LICENSE')));
      assert.ok(existsSync(join(p,'assets/avenue.py')));
    }
    if (scene==='village') assert.match(readFileSync(join(p,'fx/steam.py'),'utf8'),/^village/);
    assert.match(fail('astra','city',p,scene,'--offline'),/already exists/);
  }
});
